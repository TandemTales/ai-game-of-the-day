// node tools/core-crisis-browser-smoke.cjs [--models] [--shots]
// Use actual game physics and input with deterministic boss encounters.
// Inject the fixture through Playwright only. All scores stay in the test.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const origin='http://127.0.0.1:8123';
const live=process.argv.includes('--models');
const capture=process.argv.includes('--shots');
const hook=`
  window.mineTest={
    update,reset,die,key,P,platforms,
    advance(n){for(let i=0;i<n;i++)update(1/60);},
    info(){
      return {heat,time,dist,paused,jetActive,jetFuel,hasGun,grace:hitGrace,dead,
        active:running,triples:P.jumps,ground:P.onGround,vy:P.vy,y:P.y,
        state:boss?.state,hp:boss?.hp,engine:document.documentElement.dataset.runner};
    },
    deck(){platforms.push({x:260,y:359,w:194,h:30,img:IMG.platformShort});
      Object.assign(P,{y:308,onGround:false,vy:250});},
    stock(){hasJetpack=hasGlider=hasGun=true;jetFuel=JET_FUEL_MAX;},
    equip(){guns.push({x:203,y:450,w:44,h:44,t:0,img:IMG.gun});},
    ammo(){return guns.length;},
    shot(dx=0,dy=0){
      const p=target(boss);
      pshots.push({x:p.x+dx,y:p.y+dy,w:12,h:12,vx:0,vy:0,t:0});
    },
    load(level,state,elapsed,y=450,options={}){
      reset();
      difficulty=level;bossNextTime=0;update(1/60);
      const crane=level===2;
      Object.assign(boss,{state,x:crane?329:803,y:crane?CRANE_Y:288,animT:elapsed,
        vulnerable:['laser','post','recover'].includes(state),timer:1,cooldown:1},options);
      P.y=y;P.onGround=y===GROUND_Y;
      bossHud.classList.remove('hidden');
      bossLabel.textContent=bossStatus(boss);
    },
    end(){score=127;time=56;heat=HEAT_MAX;update(1/60);}
  };
`;
async function play(browser,width,height){
  const phone=width<960;
  const p=await browser.newPage({viewport:{width,height},hasTouch:phone,isMobile:phone});
  const issues=[],submissions=[];
  let attempts=0;
  const prefix=path.join(root,'.wrangler/core-tests/',width+'-'+(live?'live':'film')+'-');
  const shot=async tag=>{
    if(!capture)return;
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    await p.screenshot({path:prefix+tag+'.png'});
  };
  p.on('pageerror',e=>issues.push(e.stack));
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/submit'))issues.push(r.url());});
  p.setDefaultTimeout(12000);
  await p.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==origin)return route.abort();
    if(url.pathname==='/api/leaderboard/rank')return route.fulfill({json:{rank:8}});
    if(url.pathname==='/api/leaderboard/submit'){
      if(++attempts===1)return route.fulfill({status:503,body:'offline'});
      submissions.push(req.postDataJSON());
      return route.fulfill({json:{rank:9,ok:true}});
    }
    const file=path.resolve(root,'.'+url.pathname);
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404});
    if(req.isNavigationRequest()){
      const body=fs.readFileSync(file,'utf8')
        .replace('function drawPlayer(){',hook+'\nfunction drawPlayer(){')
        .replace('if (running && !dead && !paused) update(delta);','');
      return route.fulfill({body,contentType:'text/html; charset=utf-8'});
    }
    return route.fulfill({path:file});
  });
  const step=async n=>p.evaluate(count=>{mineTest.advance(count);return mineTest.info();},n);
  const current=()=>step(0);
  const load=(...args)=>p.evaluate(args=>mineTest.load(...args),args);
  const tap=sel=>phone?p.tap(sel):p.click(sel);
  const jumpTarget=width>height?'#game':'#jump';
  const jump=()=>phone?p.tap(jumpTarget):p.keyboard.press('Space');
  await p.goto(origin+'/core-crisis/index.html?models='+(live?'live':'off'));
  await p.waitForFunction(()=>window.mineTest&&!document.getElementById('startBtn').disabled
    &&document.documentElement.dataset.runner&&document.querySelector('#collier.awake'));
  assert.equal((await current()).engine,live?'live':'cycles');
  await shot('title');
  await tap('#collier');
  assert(!(await current()).active);
  await tap('#startBtn');
  await step(2);
  await tap('#pauseBtn');assert((await current()).paused);
  await tap('#pauseBtn');assert(!(await current()).paused);
  await jump();
  assert((await step(1)).vy<0,'jump after a pointer resume');
  await jump();
  assert.equal((await step(1)).triples,2);
  await p.evaluate(()=>mineTest.stock());
  const down=await p.locator(jumpTarget).boundingBox();
  if(phone)await p.mouse.move(down.x+down.width*.5,down.y+down.height*.5);
  if(phone)await p.mouse.down();else await p.keyboard.down('Space');
  const jet=await step(3);
  assert(jet.jetActive);
  await shot('jet');
  if(phone)await p.mouse.up();else await p.keyboard.up('Space');
  assert(!(await step(1)).jetActive);
  await p.evaluate(()=>{mineTest.reset();mineTest.deck();});
  let status=await step(1);
  assert(status.ground&&status.y===310,'treads rest on top');
  await shot('landing');
  status=await step(32);assert(!status.ground&&status.y>310,'step off a ledge');
  await jump();assert((await step(1)).vy<0);

  await load(1,'telegraph',0,288);
  assert.equal((await step(15)).grace,0);
  await shot('laser-warning');
  await load(1,'laser',0,288);
  assert((await step(1)).grace>1);
  await load(1,'laser',0,450);
  assert.equal((await step(1)).grace,0);
  await shot('laser');
  await load(1,'laser',0,126,{lane:0,y:126});
  assert((await step(1)).grace>1);
  await load(1,'laser',0,51,{lane:0,y:126});
  assert.equal((await step(1)).grace,0);
  await load(1,'entry',0);
  await step(20);
  assert((await p.evaluate(()=>mineTest.ammo()))>0);
  await p.evaluate(()=>mineTest.equip());
  assert((await step(1)).hasGun);
  await load(2,'attackLow',0);
  await shot('low-warning');
  assert.equal((await step(38)).grace,0);
  assert((await step(18)).grace>1,'waited in the low attack');
  await load(2,'attackLow',.89);
  await shot('low');
  await load(2,'attackLow',0);
  await step(34);
  await jump();
  assert.equal((await step(35)).grace,0,'jump over low grab');
  await load(2,'attackHigh',.89,239);
  assert((await step(1)).grace>1,'airborne in high attack');
  await load(2,'attackHigh',.89);
  assert.equal((await step(1)).grace,0,'safe on the belt');
  await shot('high');
  await load(2,'charge',0,450,{x:281,dir:-1,passes:2});
  assert((await step(3)).grace>1);
  await load(2,'charge',0,190,{x:281,dir:-1,passes:2});
  assert.equal((await step(3)).grace,0);
  await load(3,'clawStrike',0,450,{x:190,y:324});
  assert((await step(1)).grace>1);
  await load(3,'clawStrike',0,210,{x:190,y:324});
  assert.equal((await step(1)).grace,0);
  await shot('strike');
  for(let i=1;i<=3;i++){
    await load(i,i===2?'recover':'post',0);
    const full=(await current()).hp;
    await p.evaluate(()=>mineTest.shot());
    assert.equal((await step(1)).hp,full-4,'weak spot '+i);
    await p.evaluate(level=>mineTest.shot(level===2?52:83),i);
    assert.equal((await step(1)).hp,full-6,'body '+i);
    await load(i,'idle',0);
    await p.evaluate(()=>mineTest.shot());
    assert.equal((await step(1)).hp,full,'guarded '+i);
    await shot('stage'+i);
  }
  await p.evaluate(()=>{mineTest.reset();mineTest.end();});
  await p.waitForSelector('#postScore input');
  await shot('end');
  await p.fill('#postScore input','Bot 12');
  await tap('#postScore button');
  await p.waitForFunction(()=>document.querySelector('#postScore').textContent.includes('Try again'));
  await tap('#postScore button');
  await p.waitForFunction(()=>document.querySelector('#postScore').textContent.includes('posted'));
  assert.deepEqual(submissions,[{gameId:'core-crisis',name:'Bot 12',score:127}]);
  assert.match(await p.getAttribute('#lbBtn','href'),/highlightRank=9/);
  await tap('#againBtn');
  assert((await current()).active&&!(await current()).dead);
  assert(!(await p.isVisible('#postScore')));
  assert.deepEqual(issues,[]);
  console.log(width,height,(await current()).engine,'jump, ledge, jet, laser, claws, charge, armour, rank, retry OK');
  await p.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    for(const [w,h] of [[1366,768],[390,844],[320,568],[844,390]])await play(browser,w,h);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
