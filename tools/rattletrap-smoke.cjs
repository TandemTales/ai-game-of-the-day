const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname,'..'), id = 'rattletrap-express';
const out = path.join(root,'node_modules/.cache/rattletrap-express');
fs.mkdirSync(out,{recursive:true});
const errors = [], calls = [];
let rejectRank = false;
const server = http.createServer((req,res) => {
  const url = new URL(req.url,'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    let data = '';
    req.on('data', part => data += part);
    req.on('end', () => {
      const input = data ? JSON.parse(data) : Object.fromEntries(url.searchParams);
      calls.push([req.method,url.pathname,input]);
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(rejectRank ? {} :
        {ok:true,gameId:input.gameId,score:Number(input.score),rank:4}));
    });
    return;
  }
  const file = path.resolve(root,'.'+url.pathname);
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'};
  res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
// Delay the full-size sheets without changing any game code. The launch
// preview must be drawable while they are pending. Then simulate a broken
// preview in a clean context and check that the normal files still arrive.
async function openingArt(browser,base){
  for(const missing of [false,true]){
    const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    p.on('pageerror',e=>errors.push(String(e)));
    let release;
    const hold=new Promise(resolve=>{release=resolve;});
    const url=base+'/'+id+'/index.html';
    const art=base+'/'+id+'/assets/art/';
    await p.route(art+'*.webp',async route=>{
      const name=route.request().url().slice(art.length);
      if(missing && name==='departure.webp')return route.fulfill({contentType:'image/webp',body:'invalid'});
      if(!missing && ['junction.webp','pip.webp'].includes(name))await hold;
      await route.continue();
    });
    try{
      await p.goto(url,{waitUntil:'domcontentloaded'});
      if(!missing){
        await p.waitForFunction(()=>RX.gallery.ready('pip')?.width===346 && RX.gallery.ready('junction')?.width===398);
        const icons=await p.evaluate(()=>['plush','passes canvas'].map(id=>{
          const node=document.querySelector('#'+id),c=node.getContext('2d');
          return c.getImageData(0,0,node.width,node.height).data.some((n,i)=>i%4===3 && n>100);
        }));
        assert.deepEqual(icons,[true,true]);
        await p.screenshot({path:path.join(out,'preview.png')});
      }
      release();
      await p.waitForFunction(()=>RX.gallery.ready('pip')?.width===1725 &&
        RX.gallery.ready('junction')?.width===1983 && RX.gallery.ready('wilds')?.width===1536);
      await p.waitForLoadState('load');
      assert.deepEqual(errors,[]);
    }finally{release();await p.close();}
  }
  console.log('Opening preview, full-size replacement and missing-preview recovery passed');
}
async function run() {
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = await chromium.launch({headless:true,executablePath:process.env.ARCADE_BROWSER||(fs.existsSync(edge)?edge:undefined)});
  const base = 'http://127.0.0.1:'+server.address().port;
  try {
    if(!process.argv.includes('--catalog-only'))await openingArt(browser,base);
    if(process.argv.includes('--loading-only'))return;
    if (!process.argv.includes('--catalog-only')) for (const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]]) {
      const touch = width < 1000;
      const p = await browser.newPage({viewport:{width,height}, hasTouch:touch});
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(String(e)));
      p.on('console',m=>{if (['warning','error'].includes(m.type())) errors.push(m.text());});
      p.on('request',r=>{if(!r.url().startsWith(base+'/') && !/^(file:|data:)/.test(r.url())) errors.push(r.url());});
      // Drive the real controls with a manual frame clock so captures and taps
      // land on the same simulation step regardless of screenshot latency.
      await p.addInitScript(()=>{
        let callback,now=100;
        window.requestAnimationFrame=f=>{ callback=f; return 1; };
        window.advance=(n=1)=>{for(let i=0;i<n;i++)callback(now+=1000/60);};
      });
      const url=base+'/'+id+'/index.html';
      async function load(file=url) {
        await p.goto(file);
        await p.evaluate(()=>{
          const step=RX.step;
          RX.step=(s,k)=>{step(s,k);window.rider=s;};
          advance(3);
        });
      }
      const tick=n=>p.evaluate(n=>advance(n),n);
      const until=x=>p.evaluate(x=>{
        for(let i=0;i<550 && rider.x<x && !rider.done;i++)advance();
        if(rider.x<x)throw Error('Missed '+x+' at '+JSON.stringify(rider));
      },x);
      const read=selector=>p.locator(selector).textContent();
      const click=selector=>touch?p.tap(selector):p.click(selector);
      const session=await p.context().newCDPSession(p);
      const active=new Map();
      async function key(name,down) {
        const k={roll:'Shift',jump:'Space',right:'ArrowRight',left:'ArrowLeft'}[name];
        if(!touch)return down?p.keyboard.down(k):p.keyboard.up(k);
        const b=await p.locator('[data-key="'+name+'"]').boundingBox();
        assert.ok(b.y>=0 && b.y+b.height<=height+1,'touch control off screen '+width+' '+JSON.stringify(b));
        if(down)active.set(name,{id:{roll:1,jump:2,right:3,left:4}[name],x:b.x+b.width/2,y:b.y+b.height/2});
        const points=down?[...active.values()]:[active.get(name)];
        await session.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:points});
        if(!down)active.delete(name);
      }
      async function jump(){await key('jump',true);await tick(3);await key('jump',false);}
      async function shot(name){
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' overflow');
        // The 8 MP PNG transfer can take longer than the input timeout.
        // Only the screenshot gets extra time. The game clock is stopped.
        await p.screenshot({path:path.join(out,width+'-'+name+'.png'),timeout:width===3840?20000:5000});
      }
      await load();
      await shot('start');
      await key('roll',true);await until(780);await shot('smash');
      await until(1320);await shot('launch');
      await until(2635);await shot('strip');await until(2730);await jump();await tick(68);await key('roll',false);
      assert.equal(await read('#score'),'1000');
      await shot('finish');
      await click('#go');await tick(3);
      await key('roll',true);
      for(const x of [505,1150,1790,2440]){
        await until(x);await jump();
        if(x===1790){await tick(21);await shot('baggage');}
      }
      await until(2890);await key('roll',false);await tick(25);
      assert.equal(await read('#score'),'2000');
      await click('#go');await tick(3);
      await key('roll',true);await until(530);await shot('loft');await jump();
      await until(625);await key('roll',false);await until(745);await key('roll',true);
      await until(830);await shot('dive');await until(1700);await shot('rail');await jump();
      await tick(62);await key('roll',false);
      assert.equal(await read('#score'),'3000');
      await click('#go');await tick(3);
      await key('roll',true);await until(480);await jump();
      await until(735);await key('roll',false);await until(850);await key('roll',true);
      await until(914);await shot('spring');await until(1130);await shot('crest');await until(1220);await shot('drums');
      await until(1840);await shot('cart');await tick(50);await key('roll',false);
      assert.equal(await read('#score'),'4000');
      await tick(100);await shot('reunion');
      assert.ok(await p.isVisible('#reunion'));
      await click('#go');await tick(3);
      assert.equal(await read('#region'),'Pickaxe Mesa');
      await key('roll',true);await until(690);await shot('brace');
      await jump();await tick(2);await shot('kick');await tick(26);await shot('bank');
      await until(1580);await shot('washout');await jump();
      await until(1960);await shot('hang');await jump();await tick(33);await shot('high');
      await tick(30);await until(1950);await shot('spike');await jump();
      await tick(69);await key('roll',false);
      assert.equal(await read('#score'),'5000');
      await click('#go');await tick(3);
      await key('roll',true);await until(445);await shot('split');await jump();
      await until(700);await shot('coal');await until(955);await shot('shelf');
      await until(1115);await shot('guide');
      await until(1910);await shot('wheel');await jump();
      await until(2650);await shot('escape');await jump();await tick(65);
      await key('roll',false);assert.equal(await read('#score'),'6000');
      await click('#go');await tick(3);
      await key('roll',true);await until(455);await shot('skips');await jump();
      await until(955);await shot('pivot');await until(1090);await shot('tilt');await jump();
      await until(1300);await shot('gizmo');await until(1560);await shot('tip');
      await until(1950);await shot('ramp');await until(2220);await shot('soar');
      await tick(58);await key('roll',false);
      assert.equal(await read('#score'),'7000');
      await click('#go');await tick(3);
      await key('roll',true);await until(495);await shot('quarry');await jump();
      await until(955);await shot('bucket');await until(1050);await jump();
      await until(1185);await shot('break');await until(1330);await shot('daylight');
      await until(1760);await shot('sunny');await jump();await tick(65);await key('roll',false);
      assert.equal(await read('#score'),'8000');
      await tick(100);await shot('mesa');
      assert.match(await p.getAttribute('#reunion','aria-label'),/Pickaxe Mesa reunion · 4 of 4/);
      await click('#go');await tick(3);
      assert.equal(await read('#region'),'Honeycomb Heights');
      await key('roll',true);await until(625);await shot('honey-contact');await jump();
      await tick(20);await shot('honey-spring');
      await until(1190);await shot('honey-thorns');await jump();
      await until(1750);await jump();await tick(20);await shot('nectar');
      await tick(58);await key('roll',false);
      assert.equal(await read('#score'),'9000');
      await click('#go');await tick(3);
      await key('roll',true);await until(282);await shot('wax-skim');
      await until(925);await jump();await until(1765);await shot('wax-exit');await jump();
      await tick(70);await key('roll',false);
      assert.equal(await read('#score'),'10000');
      async function heightsStage(stage,retry=false) {
        const [first,second] = await p.evaluate(stage=>{
          const t=RX.tracks[stage-1], drop=t.platforms.find(p=>p.kind==='hivedrop');
          return [t.strips[0][0]+15,
            drop?drop.x+drop.strip[0]+15:t.strips[1][0]+15];
        },stage);
        await key('roll',true);
        if(stage===12 || !retry){
          await until(first);
          if(!retry)await shot(stage===11?'beetle-takeoff':'hive-takeoff');
          await jump();
        }
        if(!retry){
          await until(stage===11?1320:1530);await shot(stage===11?'beetle-rise':'hive-release');
        }
        await until(second);
        if(!retry)await shot(stage===11?'beetle-shelf':'lowered-hive');
        await jump();
        if(!retry){
          await until(stage===11?2130:2110);await shot(stage===11?'beetle-carriage':'hive-train');
        }
        await tick(105);await key('roll',false);
        assert.equal(await p.evaluate(()=>RX.points(rider)),retry?850:1000,
          'Stage '+stage+' final state: '+await p.evaluate(()=>JSON.stringify(rider)));
        if(!retry)assert.equal(await read('#score'),String(stage*1000));
      }
      await click('#go');await tick(3);
      await heightsStage(11);
      await click('#go');await tick(3);
      await heightsStage(12);
      await tick(100);await shot('heights-reunion');
      assert.match(await p.getAttribute('#reunion','aria-label'),/Honeycomb Heights reunion · 4 of 4/);
      const waitRider=condition=>p.evaluate(condition=>{
        const matches={
          hookStrip: r => {
            const t=RX.tracks[r.index], support=t.platforms[r.ground];
            const strip=support?.strip ? RX.left(support,r.time)+support.strip[0] :
              r.ground===0?t.strips[0][0]:r.ground===t.checkpoint[2]?t.strips[1][0]:Infinity;
            return r.x>=strip+15;
          },
          dive: r => r.x>=RX.tracks[r.index].wind.left && !r.grace && r.ground===-1,
          checkpoint: r => r.checkpoint,
          sled: r => r.ground===RX.tracks[r.index].sled.on,
          sledFork: r => r.sledFork,
          sledJump: r => r.sledFork && r.sledX>=RX.tracks[r.index].sled.jumpX,
          inverted: r => r.inverted,
          brake1: r => r.hits[0] && r.ground===1,
          brake2: r => r.hits[1] && r.ground===2,
          brake3: r => r.hits[2] && r.ground===3,
          brakeLeftJump: r => r.ground===1 && r.x<=980 && r.vx<-330,
          brakeRightJump: r => r.ground===2 && r.x>=715 && r.vx>330,
          vent1: r => r.hits[1],
          vent2: r => r.hits[2],
          done: r => r.done
        };
        const matchesRider=matches[condition];
        for(let i=0;i<450 && !matchesRider(rider) && !rider.done && !rider.falls;i++)advance();
        if(!matchesRider(rider))throw Error('Missed '+condition+' at '+JSON.stringify(rider));
      },condition);
      async function hookRoute(jumps, captures=false){
        for(let i=0;i<jumps;i++){
          await waitRider('hookStrip');
          if(captures && i===0)await shot('hook-takeoff');
          if(captures && i===1)await shot('hook-deck');
          if(captures && i===4)await shot('hook-exit');
          await jump();
        }
      }
      async function gustRoute(captures=false){
        await until(640);
        if(captures)await shot('gust-entry');
        await key('roll',false);
        await waitRider('dive');
        await key('roll',true);
        await tick(4);
        assert.ok(await p.evaluate(()=>rider.dive));
        if(captures)await shot('gust-dive');
      }
      async function trestleRoute(retry=false,captures=false){
        if(!retry){
          await until(495);
          if(captures)await shot('trestle-takeoff');
          await jump();
          await until(895);
          if(captures)await shot('trestle-drums');
        }
        await until(1755);await jump();
        if(captures){await until(2015);await shot('trestle-rivet');}
      }
      async function handcarRoute(retry=false,captures=false){
        if(!retry){
          await until(615);
          if(captures)await shot('handcar-guide');
          await jump();
        }
        await until(1635);
        if(captures)await shot('handcar-high-route');
        await jump();await until(2200);
        assert.ok(await p.evaluate(()=>rider.pointsWon));
        if(captures)await shot('handcar-points');
        await until(2470);await jump();
      }
      await click('#go');await tick(3);
      assert.equal(await read('#region'),'Highwire Pass');
      await key('roll',true);await hookRoute(5,true);
      await waitRider('done');await key('roll',false);
      assert.equal(await read('#score'),'13000');
      await click('#go');await tick(3);
      await key('roll',true);await gustRoute(true);
      await waitRider('inverted');await until(1360);await shot('ceiling-ride');
      await until(1850);await shot('ceiling-exit');
      await waitRider('done');await key('roll',false);
      assert.equal(await read('#score'),'14000');
      await click('#go');await tick(3);
      await key('roll',true);await trestleRoute(false,true);
      await waitRider('done');await key('roll',false);
      assert.equal(await read('#score'),'15000');
      await click('#go');await tick(3);
      await key('roll',true);await handcarRoute(false,true);
      await waitRider('done');await key('roll',false);
      assert.equal(await read('#score'),'16000');
      assert.match(await p.locator('#reunion').getAttribute('aria-label'),/Highwire Pass.*4 of 4/);
      await tick(100);await shot('highwire-reunion');
      async function summitRoute(retry=false,captures=false){
        if(!retry){
          await until(665);
          if(captures)await shot('summit-shadow');
          await jump();
        }
        await until(1735);
        if(captures)await shot('summit-bend');
        await jump();
        if(captures){await tick(23);await shot('summit-boarding');}
      }
      async function snowRoute(captures=false){
        await until(665);if(captures)await shot('snow-takeoff');await jump();
        await waitRider('sled');if(captures)await shot('snow-board');
        await key('roll',false);await key('right',true);
        await waitRider('sledFork');if(captures)await shot('snow-fork');
        await key('right',false);
        await waitRider('sledJump');if(captures)await shot('snow-exit');
        await jump();
      }
      await click('#go');await tick(3);
      assert.equal(await read('#region'),'Redline Summit');
      await key('roll',true);await summitRoute(false,true);
      await waitRider('done');await key('roll',false);
      assert.equal(await read('#score'),'17000');
      await click('#go');await tick(3);
      await key('roll',true);await snowRoute(true);
      await waitRider('done');
      assert.equal(await read('#score'),'18000');
      async function boilerRoute(retry=false,captures=false){
        if(!retry){
          await until(530);if(captures)await shot('boiler-hatch');await jump();
          await until(625);await key('roll',false);await until(745);
          await key('roll',true);await waitRider('checkpoint');
          if(captures)await shot('boiler-lower');
        }
        await until(1220);await jump();
        await waitRider('vent1');if(captures)await shot('boiler-vent1');
        await waitRider('vent2');if(captures)await shot('boiler-vent2');
      }
      async function brakeRoute(retry=false,captures=false){
        if(!retry){
          await until(650);if(captures)await shot('engine-approach');
          await jump();await waitRider('brake1');if(captures)await shot('engine-brake1');
        }
        await key('left',true);await waitRider('brakeLeftJump');await jump();
        await waitRider('brake2');if(captures)await shot('engine-brake2');
        await key('left',false);await key('right',true);
        await waitRider('brakeRightJump');await jump();await waitRider('brake3');
        if(captures)await shot('engine-brake3');
        await until(1450);if(captures)await shot('engine-stopped');
        await waitRider('done');await key('right',false);
      }
      await click('#go');await tick(3);
      await key('roll',true);await boilerRoute(false,true);await waitRider('done');await key('roll',false);
      assert.equal(await read('#score'),'19000');
      await click('#go');await tick(3);
      await key('roll',true);await brakeRoute(false,true);await key('roll',false);
      assert.equal(await read('#score'),'20000');
      assert.match(await read('#result'),/Safe at Summit Station/);
      assert.match(await read('#summary'),/20\/20 toys home/);
      assert.match(await p.locator('#reunion').getAttribute('aria-label'),/20 of 20 toys returned/);
      await tick(100);await shot('station-ending');
      await click('#go');await shot('map');
      await click('#map .close');
      await load();assert.equal(await read('#score'),'20000');
      assert.equal(await read('#num'),'20');
      await click('#route');assert.ok(await p.isVisible('#passengers'));
      assert.ok(await p.isVisible('#mesa'));
      assert.ok(await p.isVisible('#heights'));
      assert.ok(await p.isVisible('#highwire'));
      assert.ok(await p.isVisible('#summit'));
      assert.match(await p.locator('#summit').getAttribute('aria-label'),/20 of 20 toys returned/);
      assert.ok(await p.isVisible('#honey-move'));
      await click('#routes button:nth-of-type(3)');await tick(3);
      await key('roll',true);await until(530);await jump();
      await until(625);await key('roll',false);await until(745);await key('roll',true);
      await until(1570);await shot('shortcut');await jump();await tick(50);await shot('roof');
      assert.equal(await p.evaluate(()=>rider.ground),2);
      await tick(96);await key('roll',false);
      assert.ok(await p.evaluate(()=>rider.done&&RX.points(rider)===1000));
      if(width===390 || width===1440){
        for(const stage of [19,20]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          await key('roll',true);
          if(stage===19){
            await until(530);await jump();await until(625);await key('roll',false);await until(745);await key('roll',true);
          }else {await until(650);await jump();}
          await waitRider('checkpoint');await key('roll',false);await load();
          assert.ok(await p.evaluate(()=>rider.checkpoint && rider.x===RX.tracks[rider.index].checkpoint[0] && rider.chain===0));
          await key('roll',true);
          if(stage===19){await boilerRoute(true);await waitRider('done');}
          else await brakeRoute(true);
          await key('roll',false);
          assert.equal(await p.evaluate(()=>RX.points(rider)),850);
          assert.equal(await read('#score'),'20000');
        }
        for(const stage of [17,18]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          await key('roll',true);
          if(stage===17){await until(665);await jump();}
          await waitRider('checkpoint');await key('roll',false);await load();
          assert.ok(await p.evaluate(()=>rider.checkpoint && rider.x===RX.tracks[rider.index].checkpoint[0] && rider.chain===0));
          await key('roll',true);
          if(stage===17)await summitRoute(true);else await snowRoute();
          await waitRider('done');if(stage===17)await key('roll',false);
          assert.equal(await p.evaluate(()=>RX.points(rider)),850);
          assert.equal(await read('#score'),'20000');
        }
        for(const [stage,first,replay] of [[15,495,trestleRoute],[16,615,handcarRoute]]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          await key('roll',true);await until(first);await jump();
          await waitRider('checkpoint');await key('roll',false);await load();
          assert.ok(await p.evaluate(()=>{
            const t=RX.tracks[rider.index];
            return rider.checkpoint && rider.x===t.checkpoint[0] && rider.chain===0 && !rider.pointsWon;
          }));
          await key('roll',true);await replay(true);
          await waitRider('done');await key('roll',false);
          assert.equal(await p.evaluate(()=>RX.points(rider)),850);
          assert.equal(await read('#score'),'20000');
        }
        for(const stage of [13,14]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          await key('roll',true);
          if(stage===13)await hookRoute(3);
          else await gustRoute();
          await waitRider('checkpoint');await key('roll',false);await load();
          assert.ok(await p.evaluate(()=>{
            const t=RX.tracks[rider.index];
            return rider.checkpoint && rider.x===t.checkpoint[0] && rider.chain===0 && !rider.inverted;
          }));
          await key('roll',true);
          if(stage===13)await hookRoute(2);
          await waitRider('done');await key('roll',false);
          assert.equal(await p.evaluate(()=>RX.points(rider)),850);
          assert.equal(await read('#score'),'20000');
        }
        for(const stage of [11,12]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          const [takeoff,save]=await p.evaluate(stage=>{
            const t=RX.tracks[stage-1];return [t.strips[0][0]+15,t.checkpoint[0]];
          },stage);
          await key('roll',true);
          if(stage===11){await until(takeoff);await jump();}
          await p.evaluate(()=>{
            for(let i=0;i<220&&!rider.checkpoint&&!rider.done;i++)advance();
            if(!rider.checkpoint)throw Error('No Heights checkpoint at '+JSON.stringify(rider));
          });
          await key('roll',false);await load();
          assert.ok(await p.evaluate(x=>rider.checkpoint && rider.x===x && rider.chain===0,save));
          await heightsStage(stage,true);
          assert.equal(await read('#score'),'20000');
        }
        for(const [stage,mark,save] of [[9,625,1150],[10,925,1175]]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          await key('roll',true);await until(mark);await jump();
          await until(stage===9?1160:1420);await key('roll',false);await load();
          assert.ok(await p.evaluate(x=>rider.checkpoint && rider.x===x && rider.chain===0,save));
          await key('roll',true);
          if(stage===9){await until(1190);await jump();}
          await until(stage===9?1750:1765);await jump();await tick(85);await key('roll',false);
          assert.equal(await p.evaluate(()=>RX.points(rider)),850);
          assert.equal(await read('#score'),'20000');
        }
        await click('#route');await click('#routes button:nth-of-type(5)');await tick(3);
        await key('roll',true);await until(690);await jump();
        await until(1360);await shot('honey-shortcut');await jump();
        await tick(3);await jump();
        await until(1880);await shot('honey-roof');
        assert.equal(await p.evaluate(()=>RX.tracks[4].platforms[rider.ground].kind),'honeyroof');
        await jump();await tick(85);await key('roll',false);
        assert.ok(await p.evaluate(()=>rider.done && rider.toy));
        assert.equal(await read('#score'),'20000');
        for(const [stage,steps,save,score] of [[7,[455,1090],1760,600],[8,[495,1050],1470,850]]){
          await click('#route');await click('#routes button:nth-of-type('+stage+')');await tick(3);
          await key('roll',true);
          for(const x of steps){await until(x);await jump();}
          await until(save+10);await key('roll',false);await load();
          assert.ok(await p.evaluate(x=>rider.checkpoint && rider.x===x && rider.chain===0,save));
          await key('roll',true);
          if(stage===8){await until(1760);await jump();}
          await tick(120);await key('roll',false);
          assert.equal(await p.evaluate(()=>RX.points(rider)),score);
          assert.equal(await read('#score'),'20000');
        }
        await click('#route');await click('#routes button:nth-of-type(6)');await tick(3);
        await key('roll',true);await until(790);await shot('low');await jump();
        await until(1400);await key('roll',false);await tick(55);
        assert.ok(await p.evaluate(()=>rider.falls===1 && rider.checkpoint && !rider.wheelSpeed));
        await load();assert.ok(await p.evaluate(()=>rider.x===1330 && rider.checkpoint));
        await key('roll',true);await until(1910);await jump();await until(2650);await jump();
        await tick(66);await key('roll',false);
        assert.ok(await p.evaluate(()=>rider.done && RX.points(rider)===600));
        assert.equal(await read('#score'),'20000');
      }
      await click('#route');await click('#routes button:nth-of-type(2)');await tick(3);
      assert.equal(await read('#num'),'02');
      if(width===1440){
        await click('#sound');await key('roll',true);await until(505);await jump();
        await until(1150);await jump();await until(1600);await key('roll',false);
        await click('#pause');await tick(10);assert.equal(await read('#cue'),'Paused');
        await load();assert.ok(await p.evaluate(()=>rider.checkpoint && rider.x>1400));
        await p.keyboard.press('r');await tick(3);
        assert.ok(await p.evaluate(()=>!rider.checkpoint && rider.x<200));
        rejectRank=true;
        await click('#rank');await p.getByText(/Rank unavailable/).waitFor();
        assert.equal(await p.isVisible('#submit'),false);
        await click('#board .close');rejectRank=false;
        await click('#rank');await p.fill('#name','Pip');await click('#submit button');
        await p.getByText(/Score posted/).waitFor();
        assert.deepEqual(calls.map(c=>c[0]),['GET','GET','POST']);
        assert.deepEqual(calls.slice(1),[['GET','/api/leaderboard/rank',{gameId:id,score:'20000'}],
          ['POST','/api/leaderboard/submit',{gameId:id,score:20000,name:'Pip'}]]);
        await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
        await load(pathToFileURL(path.join(root,id,'index.html')).href);
        assert.match(await read('#stored'),/without saves/);
        await key('roll',true);await until(3220);await key('roll',false);await jump();await tick(65);
        assert.equal(await read('#score'),'750');
      }
      await p.close();
      console.log(width,'passed');
    }
    assert.deepEqual(errors,[]);
    if (process.argv.includes('--catalog') || process.argv.includes('--catalog-only')) {
      const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await page.goto(base+'/index.html');
      for(const selector of ['.featured','li[data-id="'+id+'"]','li[data-id="turntide-links"]']) {
        const game = selector.includes('turntide')?'turntide-links':id;
        const el = page.locator(selector);
        assert.equal(await el.locator('.rate[data-id="'+game+'"] button').count(),5);
        assert.ok(await el.locator('a[href="leaderboard.html?gameId='+game+'"]').count());
        assert.ok(await el.locator('a[href="'+game+'/index.html"]').count());
      }
      await page.locator('.feature-visual img').evaluate(img=>img.decode());
      await page.locator('.featured').screenshot({path:path.join(out,'feature.png')});
      await page.tap('.featured .play-btn');
      await page.waitForSelector('#scene');
      await page.keyboard.down('Shift');
      await page.waitForFunction(()=>document.querySelector('#cue').textContent==='Jump now!',null,{timeout:15000});
      await page.keyboard.press('Space');
      await page.waitForSelector('#overlay:not([hidden])',{timeout:4000});
      await page.keyboard.up('Shift');
      assert.equal(await page.locator('#score').textContent(),'1000');
      console.log('Catalog feature, Play, art, rating, leaderboard links and real-time first stage passed');
      // Resume a two-stage preview save and play from visible cues on a live clock.
      await page.evaluate(()=>localStorage.setItem('rattletrap-express-v1',
        JSON.stringify({index:1,cards:[{best:1000},{best:1000}]})));
      await page.reload();
      await page.tap('#route');await page.tap('#routes button:nth-of-type(3)');
      const cue=text=>page.waitForFunction(text=>document.querySelector('#cue').textContent.startsWith(text),
        text,{timeout:6000});
      for (const stage of [3,4]){
        await page.keyboard.down('Shift');
        await cue('Jump');
        await page.keyboard.press('Space');
        await cue('Release Roll');
        await page.keyboard.up('Shift');
        await cue('Roll now!');
        await page.keyboard.down('Shift');
        if(stage===3){await cue('Jump now!');await page.keyboard.press('Space');}
        await page.waitForSelector('#overlay:not([hidden])',{timeout:6000});
        await page.keyboard.up('Shift');
        assert.equal(await page.locator('#score').textContent(),String(stage*1000));
        if(stage===3)await page.tap('#go');
      }
      console.log('Live-clock Junction dive cues and 4,000 after preview save upgrade passed');
      for(const prompts of [['Tap Jump','Jump now!','Tap Jump','Jump now!'],
        ['Jump now for Coal','Jump now!','Jump now!'],
        ['Jump now!','Jump now!'],['Jump now!','Jump now!','Jump now!'],
        ['Tap Jump','Tap Jump','Jump now for Nectar!'],['Jump now!','Jump now!'],
        ['Jump now! Aim for the first beetle','Jump now! Aim for the last beetle'],
        ['Jump now! Land on the hive','Jump now for Pollen!'],
        ['Jump now! Catch the hook','Jump now! Leave the hook','Jump now! Leave the hook',
          'Jump now! Catch the hook','Jump now! Leave the hook']]){
        await page.tap('#go');
        await page.keyboard.down('Shift');
        for(const prompt of prompts){
          try{
            await cue(prompt);
          }catch(error){
            const stage=await page.locator('#num').textContent();
            const shown=await page.locator('#cue').textContent();
            throw Error('Stage '+stage+' waited for '+prompt+' and showed '+shown,{cause:error});
          }
          await page.keyboard.press('Space');
          await page.waitForFunction(text=>!document.querySelector('#cue').textContent.startsWith(text),prompt);
        }
        await page.waitForSelector('#overlay:not([hidden])',{timeout:5000});
        await page.keyboard.up('Shift');
      }
      await page.tap('#go');await page.keyboard.down('Shift');
      await cue('Release Roll');await page.keyboard.up('Shift');
      await cue('Roll now!');await page.keyboard.down('Shift');
      await page.waitForSelector('#overlay:not([hidden])',{timeout:6000});
      await page.keyboard.up('Shift');
      assert.equal(await page.locator('#score').textContent(),'14000');
      for(const [stage,jumps] of [[15,2],[16,3]]){
        await page.tap('#go');await page.keyboard.down('Shift');
        for(let j=0;j<jumps;j++){
          await cue('Jump now!');
          await page.keyboard.press('Space');
          await page.waitForFunction(()=>!document.querySelector('#cue').textContent.startsWith('Jump now!'));
        }
        await page.waitForSelector('#overlay:not([hidden])',{timeout:8000});
        await page.keyboard.up('Shift');
        assert.equal(await page.locator('#score').textContent(),String(stage*1000));
      }
      await page.tap('#go');await page.keyboard.down('Shift');
      await cue('Jump now! Cross the snow gap');await page.keyboard.press('Space');
      await cue('Jump now! Board at the low bend');await page.keyboard.press('Space');
      await page.waitForSelector('#overlay:not([hidden])',{timeout:6000});await page.keyboard.up('Shift');
      assert.equal(await page.locator('#score').textContent(),'17000');
      await page.tap('#go');await page.keyboard.down('Shift');
      await cue('Jump now! Catch the loose roof');await page.keyboard.press('Space');
      await cue('Hold RIGHT');await page.keyboard.up('Shift');await page.keyboard.down('ArrowRight');
      await cue('Jump now! Clear the fork');await page.keyboard.press('Space');await page.keyboard.up('ArrowRight');
      await page.waitForSelector('#overlay:not([hidden])',{timeout:6000});await page.keyboard.up('Shift');
      assert.equal(await page.locator('#score').textContent(),'18000');
      await page.tap('#go');await page.keyboard.down('Shift');
      await cue('Jump now! Dive through the false floor');await page.keyboard.press('Space');
      await cue('Release Roll');await page.keyboard.up('Shift');
      await cue('Roll now!');await page.keyboard.down('Shift');
      await cue('Jump now! Catch the first vent');await page.keyboard.press('Space');
      await page.waitForSelector('#overlay:not([hidden])',{timeout:8000});await page.keyboard.up('Shift');
      assert.equal(await page.locator('#score').textContent(),'19000');
      await page.tap('#go');await page.keyboard.down('Shift');
      await cue('Jump now! Land on brake 1');await page.keyboard.press('Space');
      await cue('Brake 1/3');await page.keyboard.down('ArrowLeft');
      await cue('Jump now! Keep LEFT');await page.keyboard.press('Space');
      await cue('Brake 2/3');await page.keyboard.up('ArrowLeft');await page.keyboard.down('ArrowRight');
      await cue('Jump now! Keep RIGHT');await page.keyboard.press('Space');
      await page.waitForSelector('#overlay:not([hidden])',{timeout:8000});
      await page.keyboard.up('ArrowRight');await page.keyboard.up('Shift');
      assert.equal(await page.locator('#score').textContent(),'20000');
      assert.match(await page.locator('#result').textContent(),/Safe at Summit Station/);
      console.log('Live-clock tour passed with 20,000 and the station ending');
    }
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e,errors);process.exitCode=1;}).finally(()=>server.close()));
