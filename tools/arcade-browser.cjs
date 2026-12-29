// Usage: node tools/arcade-browser.cjs [game-id ...] with Playwright available.
// Serve only local files, stub scores and keep unfocused tabs from stealing input.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname,'..');
const mime = {html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',glb:'model/gltf-binary',
  wav:'audio/wav',mp3:'audio/mpeg',woff2:'font/woff2'};
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,entries:[],rank:25}));
    return;
  }
  const name = url.pathname.endsWith('/') ? url.pathname+'index.html' : url.pathname;
  const file = path.resolve(root,'.'+decodeURIComponent(name));
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const games = {
  async 'aurora-tower-defense'(p,phone) {
    const press = async (selector,options={})=>phone?p.tap(selector,options):p.click(selector,options);
    await press('#overlay');
    await p.waitForFunction(()=>running);
    const tile = await p.evaluate(()=>canvas.getBoundingClientRect().width/12);
    const at = (x,y)=>press('#game',{position:{x:tile*(x+.5),y:tile*(y+.5)}});
    await at(2,2); // trail
    assert.equal(await p.evaluate(()=>towers.length),0);
    await at(2,3);
    await at(2,3);
    assert.deepEqual(await p.evaluate(()=>[towers.length,towers[0].lvl,state.coins]),[1,2,35]);
    await press('[data-type="slow"]');
    await at(4,3);
    await at(4,3);
    assert.equal(await p.textContent('#coins'),'0');
    await p.evaluate(()=>{waveTimer=0;});
    await p.waitForFunction(()=>spawning);
    await press('#howToBtn');
    const pending = await p.evaluate(()=>pendingSpawns);
    await p.waitForTimeout(950);
    assert.equal(await p.evaluate(()=>pendingSpawns),pending);
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>enemies.length>0);
    await p.setViewportSize({width:812,height:375});
    assert.equal(await p.evaluate(()=>enemies.every(e=>Math.abs(e.y/tile-2.5)<.01)),true);
    await p.evaluate(()=>{
      for(let i=0;i<1800 && state.wave===1;i++) {dt=1/60;aimAndShoot();moveBullets();moveEnemies();updateWaves();}
    });
    assert.equal(await p.evaluate(()=>state.wave),2);
  },
  async 'core-crisis'(p,phone) {
    await p.click('#startBtn');
    if (phone) {
      await p.tap('#jump');
      await p.tap('#jump');
      await p.tap('#dive');
    } else {
      await p.keyboard.press('ArrowUp');
      await p.keyboard.press('Space');
    }
    await p.click('#pauseBtn');
    assert.equal(await p.textContent('#pauseBtn'),'Resume');
    await p.click('#pauseBtn');
    assert.equal(await p.textContent('#pauseBtn'),'Pause');
  },
  async 'nova-striker'(p,phone) {
    if (phone) {
      assert.equal(await p.locator('#flight').isVisible(),false);
      await p.tap('#overlay');
    } else {
      await p.waitForFunction(()=>window.novaView);
      await p.click('#audioIcon');
      assert.equal(await p.evaluate(()=>running),false);
      await p.keyboard.press('p');
      assert.equal(await p.evaluate(()=>paused),false);
      await p.locator('#overlay').focus();
      await p.keyboard.press('Space');
    }
    await p.waitForFunction(()=>running && !paused);
    await p.click('#pause');
    const pos = await p.evaluate(()=>enemies[0].y);
    await p.waitForTimeout(220);
    assert.equal(await p.evaluate(()=>enemies[0].y),pos);
    await p.click('#overlay');
    await p.waitForFunction(y=>enemies[0].y>y,pos);
    for (const wave of [4,8,12,14,15]) {
      await p.evaluate(n=>{setupWave(n);enemies[0].y=155;},wave);
      await p.waitForTimeout(180);
      assert.equal(await p.evaluate(()=>wave),wave);
      if (!phone) assert.equal(await p.evaluate(()=>!!window.novaView),true);
    }
  },
};
async function check(browser,id,phone) {
  const p = await browser.newPage({viewport:phone ? {width:390,height:844} : {width:1366,height:820},
    isMobile:phone,hasTouch:phone});
  const issues = [];
  p.on('pageerror',err=>issues.push(err.stack));
  p.on('response',res=>{if (res.status()>=400) issues.push(res.url());});
  p.setDefaultTimeout(15000);
  const base = 'http://127.0.0.1:'+server.address().port;
  await p.route('**/*',route=>{
    const url = route.request().url();
    if (!url.startsWith(base) || phone && id==='nova-striker' && url.endsWith('.glb')) return route.abort();
    return route.continue();
  });
  try {
    await p.goto(base+'/'+id+'/index.html',{waitUntil:'domcontentloaded'});
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Horizontal overflow');
    await games[id](p,phone);
    assert.deepEqual(issues,[]);
    console.log(id,phone?'phone':'desktop','OK');
  } catch (err) {
    console.error(id,phone?'phone':'desktop',issues,err);
    process.exitCode = 1;
  } finally { await p.close(); }
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const ids = process.argv.slice(2);
    for (const id of ids.length ? ids : Object.keys(games)) {
      for (const phone of [false,true]) await check(browser,id,phone);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
