const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'node_modules/.cache/tidelock/browser-smoke');
fs.mkdirSync(out, { recursive: true });
const api = [], results = [];
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const item = { method: req.method, url: url.pathname + url.search }; api.push(item);
    let body = ''; req.on('data', d => body += d); req.on('end', () => {
      if (body) item.body = JSON.parse(body);
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ rank: 1, ok: true }));
    }); return;
  }
  const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': ({ '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2':'font/woff2','.webp':'image/webp','.glb':'model/gltf-binary' })[path.extname(file)] || 'application/octet-stream' }); res.end(data);
  });
});
async function snapshot(page) {
  return page.evaluate(() => ({ mode: TL.Game.getMode(), player: { ...TL.Game.getState().player },
    score: TL.Game.getState().score, time: TL.Game.getState().time,
    overflow: document.documentElement.scrollWidth > innerWidth,
    controls: [...document.querySelectorAll('.deck button')].map(b => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y }; }) }));
}
async function hold(page, key, duration) {
  await page.keyboard.down(key); await page.waitForTimeout(duration); await page.keyboard.up(key);
}
// Compare exported skinning and projection with the authored Cycles views.
// Freeze the presentation loop alone so each reference is sampled at pose 1.
async function compareModels(browser,url) {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[],checks=[];
  page.on('pageerror',e=>errors.push(e.message));
  try {
    await page.route('**/assets/js/game.js',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.goto(url+'/tidelock/index.html?actor=mesh');
    await page.evaluate(()=>TL.Art.prepare('bell'));
    await page.waitForFunction(()=>TL.Art.ready('gannet')&&TL.Art.ready('bell'));
    for(const actor of ['gannet','bell']){
      const boat=actor==='gannet';
      const views=boat?[['run',768,480],['deck',144,144],['turn',552,352]]:
        [['run',320,500],['deck',96,144],['turn',288,448]];
      for(const [view,w,h] of views){
        const key=actor+(view==='run'?'run0':view);
        await page.waitForFunction(key=>!!TL.Art.image(key),key);
        for(let n=0;n<(view==='turn'?36:1);n++){
          const sample=await page.evaluate(({actor,view,w,h,n,key})=>{
            function surface(){
              const canvas=document.createElement('canvas');
              canvas.width=w;canvas.height=h;return canvas.getContext('2d');
            }
            const live=surface(),film=surface();
            const angle=view==='turn'?n*Math.PI/18:undefined;
            // The deck is drawn in grid units, unlike the two larger views.
            const units=view==='deck'?w/2:1;
            live.scale(units,units);
            const driver=TL.Art.draw(live,actor,view,0,w/(2*units),h/(2*units),w/units,angle);
            film.drawImage(TL.Art.image(key),w*(n%6),h*Math.floor(n/6),w,h,0,0,w,h);
            const rgba=ctx=>ctx.getImageData(0,0,w,h).data;
            const L=rgba(live),F=rgba(film);
            let common=0,either=0,edge=0,diff=0,count=0;
            for(let y=0;y<h;y++)for(let x=0;x<w;x++){
              const i=4*(y*w+x)+3;
              if(L[i]>=123&&F[i]>=123)common++;
              if(L[i]>=123||F[i]>=123)either++;
              if(L[i]>24&&Math.min(x,y,w-x-1,h-y-1)<2)edge++;
              if(L[i]>=245&&F[i]>=245)for(let k=1;k<4;k++){
                diff+=Math.abs(L[i-k]-F[i-k]);count++;
              }
            }
            return {driver,overlap:common/either,edge,rgbError:diff/count};
          },{actor,view,w,h,n,key});
          const label=actor+' '+view+' '+n;
          assert.equal(sample.driver,'mesh',label);
          assert.equal(sample.edge,0,'clipped '+label);
          assert(sample.overlap>.97,'projection drift on '+label);
          assert(sample.rgbError<32,'lighting or material shift on '+label);
          checks.push({actor,view,n,...sample});
        }
      }
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,'models.json'),JSON.stringify(checks,null,2));
    console.log({views:checks.length,minimumOverlap:Math.min(...checks.map(c=>c.overlap)),
      maxColourError:Math.max(...checks.map(c=>c.rgbError))});
  } finally {await page.close()}
}

// Optional real-time campaign check on the local server. Drive only
// browser controls and synchronize to observations of the moving boat.
// No game clock overrides, teleports, sleeps in the page or parked storms.
async function voyage(browser,url,touch) {
  const device=touch?'touch':'keys';
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1366,height:820},
    hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1});
  const errors=[],report=[],base=api.length;
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith(url+'/'))errors.push(r.url())});
  const session=await page.context().newCDPSession(page);
  const read=()=>page.evaluate(()=>{
    const s=TL.Game.getState();
    return {mode:TL.Game.getMode(),stage:s.stage+1,x:s.player.x,y:s.player.y,
      time:+s.time.toFixed(3),score:s.score,lives:s.lives,rescued:s.rescued,charges:s.charges,
      safe:Math.floor(100*s.ratio),won:s.won,event:s.event};
  });
  const shot=label=>page.screenshot({path:path.join(out,device+'-'+label+'.png')});
  const wait=seconds=>page.waitForFunction(t=>90-TL.Game.getState().time>=t||TL.Game.getMode()!=='playing',seconds);
  const press=button=>touch?page.tap(button):page.click(button);
  const positions={};
  const dispatch=(d,on)=>touch?
    session.send('Input.dispatchTouchEvent',{type:on?'touchStart':'touchEnd',touchPoints:on?[positions[d]]:[]}):
    page.keyboard[on?'down':'up']('Arrow'+d[0].toUpperCase()+d.slice(1));
  async function move(axis,to) {
    const from=await read(),start=from[axis];
    if(start===to)return;
    const sign=Math.sign(to-start),direction=axis==='x'?(sign>0?'right':'left'):(sign>0?'down':'up');
    await dispatch(direction,true);
    await page.waitForFunction(({axis,to,sign,lives})=>{
      const s=TL.Game.getState();
      return sign*(s.player[axis]-to)>=0||s.lives<lives||TL.Game.getMode()!=='playing';
    },{axis,to,sign,lives:from.lives},{timeout:6000});
    await dispatch(direction,false);
    const end=await read();
    assert.equal(end[axis],to,device+' '+direction+' to '+to+' '+JSON.stringify(end));
    assert.equal(end.lives,3,'undamaged cable locker');
  }
  try {
    await page.goto(url+'/tidelock/index.html');
    await page.waitForFunction(()=>!!TL.Art.image('gannetdeck')&&!!TL.Art.image('belldeck'));
    await page.evaluate(()=>document.fonts.ready);
    for(const [index,[outward,back,lull,first=0]] of [[8,21,0],[6,17,0],[22,9,0,2.25],[6,19,5.75],[8,19,10.5]].entries()){
      if(touch)await press('#start');
      else await page.keyboard.press('Enter');
      await page.waitForFunction(()=>TL.Game.getMode()==='playing');
      if(touch&&index===0)for(const direction of ['left','right','up','down','pulse']){
        const b=await page.locator(direction==='pulse'?'#pulse':'[data-dir="'+direction+'"]').boundingBox();
        positions[direction]={x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)};
      }
      const launch=await read();
      assert.equal(launch.stage,index+1);
      await move('y',0);
      let elapsed=11*.085+.22+first;
      for(const [target,delay,y] of [[outward,0,24],[back,lull,0]]){
        elapsed+=delay;
        await wait(elapsed);
        const old=await read();
        const count=Math.abs(old.x-target);
        await move('x',target);
        elapsed+=.085*(count-1)+.235;
        await wait(elapsed);
        if(touch){await dispatch('pulse',true);await dispatch('pulse',false)}
        else await page.keyboard.press('Space');
        assert(await page.evaluate(()=>TL.Game.getState().freeze>2),'pulse before casting');
        elapsed+=.081;await wait(elapsed);
        await move('y',y);
        elapsed+=.085*23+.235;
        const cast=await read();report.push(cast);
        if(y){
          assert.equal(cast.mode,'playing');
          if(lull)await shot('chart-'+(index+1));
        }else{
          assert.equal(cast.mode,index===4?'end':'clear');
          assert(cast.safe>=60);assert(cast.score>launch.score);
          await shot('clear-'+(index+1));
        }
      }
    }
    const last=await read();
    assert(last.won);
    await page.waitForSelector('#submit:not([hidden])');
    assert.equal(api.length,base+1,'qualifying voyage only checks rank');
    assert.equal(api[base].method,'GET');
    await press('#return');await press('#charts');
    assert.equal(await page.locator('#routes button:enabled').count(),5);
    await shot('complete');
    await page.reload();await press('#charts');
    assert.equal(await page.locator('#routes button:enabled').count(),5);
    await press('#routes button:last-child');
    const practice=await read();
    assert.equal(practice.stage,5);assert.equal(practice.score,0);
    assert.equal(await page.evaluate(()=>TL.Game.getState().practice),true);
    assert.deepEqual(errors,[]);
    console.log(device,last);
    fs.writeFileSync(path.join(out,device+'-voyage.json'),JSON.stringify({report,api:api.slice(base),errors},null,2));
  } catch(error) {
    console.error(device,'trace',report,await read(),errors);
    await shot('failure');
    throw error;
  } finally {await page.close()}
}

(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = await chromium.launch({ headless: true, executablePath: process.env.ARCADE_BROWSER || (fs.existsSync(edge) ? edge : undefined), args: ['--enable-unsafe-swiftshader','--mute-audio'] });
  try {
    if(process.argv.includes('--models')){
      await compareModels(browser,url);return;
    }
    if(process.argv.includes('--voyage')){
      for(const touch of [false,true]){
        if(process.argv.includes(touch?'--keys':'--touch'))continue;
        await voyage(browser,url,touch);
      }
      return;
    }
    for (const [width, height] of [[320,568],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]]) {
      const page = await browser.newPage({ viewport: { width, height }, hasTouch: true });
      const errors = [], external = [];
      page.on('pageerror', e => errors.push(String(e)));
      page.on('console', m => { if (['warning','error'].includes(m.type())) errors.push(m.text()); });
      page.on('request', r => { if (!r.url().startsWith(url)) external.push(r.url()); });
      page.on('dialog', d => d.dismiss());
      await page.goto(url + '/tidelock/index.html');
      await page.waitForFunction(()=>!!document.querySelector('#harbour').dataset.driver);
      await page.screenshot({ path: path.join(out, `${width}x${height}-title.png`) });
      const panelFits = await page.evaluate(() => {
        const p = document.querySelector('.playfield').getBoundingClientRect(), b = document.querySelector('#start').getBoundingClientRect();
        return b.y >= p.y && b.bottom <= p.bottom && b.x >= p.x && b.right <= p.right;
      });
      assert(panelFits, 'title CTA fits the chart ' + width);
      await page.locator('#start').click();
      const before = await snapshot(page); assert.equal(before.mode, 'playing');
      await hold(page, 'ArrowRight', 260);
      let after = await snapshot(page); assert(after.player.x > before.player.x, 'real keyboard steering');
      const stopped = after.player.x; await page.waitForTimeout(200);
      assert.equal((await snapshot(page)).player.x, stopped, 'keyup stops movement');
      await page.locator('[data-dir="down"]').tap();
      assert((await snapshot(page)).player.y > after.player.y, 'native touch direction');
      await page.locator('#pulse').tap();
      assert(await page.evaluate(() => TL.Game.getState().freeze > 0), 'native touch pulse');
      await page.screenshot({ path: path.join(out, `${width}x${height}-play.png`) });
      await page.locator('#pause').click(); const paused = await snapshot(page);
      await page.waitForTimeout(180); assert.equal((await snapshot(page)).time, paused.time);
      await page.locator('#start').click(); assert.equal((await snapshot(page)).mode, 'playing');
      const m = await snapshot(page); assert.equal(m.overflow, false);
      assert(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1),'fits height '+width);
      m.controls.forEach(b => { assert(b.w >= 44 && b.h >= 44, '44px control target'); assert(b.x >= 0 && b.x + b.w <= width + 1); });
      assert.deepEqual(errors, []); assert.deepEqual(external, []);
      results.push({ viewport: [width, height], ...m, errors, external });
      await page.close();
    }
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, hasTouch: true });
    const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('dialog', d => d.accept('Chart QA'));
    await page.goto(url + '/tidelock/index.html'); await page.locator('#start').click();
    // Actual inputs secure the first area with moving, unmodified storms.
    await hold(page, 'ArrowUp', 1120); // reach northern shore
    await hold(page, 'ArrowRight', 1070); // safe-shore x~13
    await hold(page, 'ArrowDown', 2090); // first cable reconnects south
    assert(await page.evaluate(() => TL.Game.getState().score > 0), 'input-earned capture score');
    await page.screenshot({ path: path.join(out, 'input-capture.png') });
    // Topology/transition proof: freeze fixtures are explicitly separate from live input evidence.
    await page.evaluate(() => {
      const s = TL.Game.getState(), L = TL.Logic;
      s.enemies.forEach(e => { e.x = 29; e.y = 12; e.vx = 0; e.vy = 0; });
      function go(dx,dy,n) { for(let i=0;i<n;i++) L.move(s,dx,dy); }
      go(0,-1,s.player.y); go(1,0,22-s.player.x); go(0,1,24);
    });
    await page.waitForFunction(() => TL.Game.getMode() === 'clear');
    await page.screenshot({ path: path.join(out, 'chart-clear.png') });
    const earned = await page.evaluate(() => TL.Game.getState().score);
    await page.locator('#start').click(); assert.equal(await page.evaluate(() => TL.Game.getState().stage), 1);
    assert.equal(await page.evaluate(() => TL.Game.getState().score), earned);
    await page.evaluate(() => { TL.Game.getState().time = 0.01; });
    await page.waitForFunction(() => TL.Game.getMode() === 'end');
    await page.waitForFunction(() => document.getElementById('panel').hidden === false);
    await page.waitForSelector('#submit:not([hidden])');
    assert.equal(api.length,1,'Rank lookup never posts the score automatically');
    await page.fill('#captain','Chart QA');
    await page.screenshot({path:path.join(out,'gameover.png')});
    await page.click('#submit button');
    await page.waitForFunction(()=>document.getElementById('response').textContent.includes('Posted'));
    assert.equal(api[1].body.name,'Chart QA');
    assert.equal(api.length, 2); assert.equal(api[0].method, 'GET'); assert(api[0].url.includes('gameId=tidelock'));
    assert.equal(api[1].method, 'POST'); assert.equal(api[1].body.gameId, 'tidelock'); assert.equal(api[1].body.score, earned);
    await page.locator('#start').click(); assert.equal(await page.evaluate(() => TL.Game.getState().score), 0);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: path.join(out, 'resize.png') }); assert.equal((await snapshot(page)).overflow, false);
    assert.deepEqual(errors, []); await page.close();
    const offline = await browser.newPage(); await offline.goto('file:///' + path.join(root, 'tidelock/index.html').replace(/\\/g, '/'));
    await offline.locator('#start').click(); assert.equal(await offline.evaluate(() => TL.Game.getMode()), 'playing');
    await offline.close();
    const retina = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await retina.goto(url + '/tidelock/index.html'); await retina.locator('#start').click();
    assert(await retina.evaluate(() => {
      const c = document.getElementById('chart-canvas'), r = c.getBoundingClientRect();
      return c.width === Math.round(r.width * 2) && c.height === Math.round(r.height * 2);
    }), 'DPR2 backing matches CSS size');
    await retina.screenshot({ path: path.join(out, 'dpr2-phone.png') }); await retina.close();
    // Tidelock is retained as a playable local module but is unlisted on
    // the current arcade. Keep the catalog test tied to that routing policy.
    const rules=fs.readFileSync(path.join(root,'_redirects'),'utf8');
    const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
    if (/^\/tidelock\/\*\s+\/\s+302\s*$/m.test(rules)) {
      assert.doesNotMatch(index,/data-id="tidelock"/);
    } else {
      assert.match(index,/href="tidelock\/index\.html"/);
    }
    fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ results, api, checks: 'keyboard, native touch, release, pulse, pause, input capture, fixture chart advance/loss, replay, rank-before-submit, file boot' }, null, 2));
    console.log(JSON.stringify({ viewports: results.length, checks: 'PASS', api }, null, 2));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); server.close(); process.exitCode = 1; });
