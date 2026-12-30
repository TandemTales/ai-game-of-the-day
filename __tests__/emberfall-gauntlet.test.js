const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..','emberfall-gauntlet');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const begin=html.indexOf("const canvas = document.getElementById('game')");
const code=html.slice(begin,html.indexOf('</script>',begin)).replace(/preloadAssets\(\)\.catch\(.*\);/,'');

// Run the actual encounter and movement code with a fixed clock. The browser
// smoke test separately checks input, loading, UI and active renderers.
function gauntlet(seed=1){
  const noop=()=>{};
  const node={
    getContext:()=>({setTransform:noop}),width:960,height:540,
    addEventListener:noop,setAttribute:noop,style:{setProperty:noop},focus:noop,
    replaceChildren:noop,append:noop,appendChild:noop,hidden:false,
    classList:{toggle:noop,add:noop,remove:noop,contains:()=>false}
  };
  const c=vm.createContext({
    window:{addEventListener:noop,innerWidth:1340,innerHeight:780,matchMedia:()=>null},
    document:{getElementById:()=>node,querySelector:()=>null,querySelectorAll:()=>[],
      documentElement:node,body:{dataset:{}},createElement:()=>node},
    performance:{now:()=>0},Image:class {constructor(){this.width=128;this.height=128;}},
    Audio:class {addEventListener(){}},seed,console
  });
  vm.runInContext(code+`
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    muted=true;
    assetsReady=true;
    maybeSubmitLeaderboard=()=>{};
    const tick=(frames=1)=>{for(let i=0;i<frames;i++)step(STEP);};
    start();
  `,c);
  return js=>vm.runInContext(js,c);
}
test('every hero, minion and guardian has an animated skin and a matching atlas',()=>{
  for(const id of 'fighter rogue wizard thorn cinder cleaver goat bog oak queen kraken maw sun'.split(' ')){
    const model=fs.readFileSync(path.join(root,'assets/models',id+'.glb'));
    const data=JSON.parse(model.toString('utf8',20,20+model.readUInt32LE(12)));
    expect(data.skins[0].joints.length).toBeGreaterThan(5);
    expect(data.animations[0].channels.length).toBeGreaterThan(5);
    const atlas=fs.readFileSync(path.join(root,'assets/poses',id+'.webp'));
    expect(atlas.toString('ascii',8,12)).toBe('WEBP');
  }
});
test('random arenas leave a clear hero entrance, safe waves and reachable chests',()=>{
  const run=gauntlet(807);
  expect(run(`
    let violations=0;
    for(let i=0;i<50;i++){
      stage=i%5;
      loadStage();
      if(willCollideWithTerrain(P,P.x,P.y))violations++;
      for(const e of enemies){
        if(Math.hypot(P.x-e.x,P.y-e.y)<171.99||willCollideWithTerrain(e,e.x,e.y))violations++;
      }
      for(const chest of chests)if(willCollideWithTerrain(P,chest.x,chest.y))violations++;
      const guardian=spawnBoss();
      for(const e of guardian.nodes)if(Math.hypot(P.x-e.x,P.y-e.y)<244.99)violations++;
    }
    violations
  `)).toBe(0);
});
test.each(['fighter','rogue','wizard'])('%s holds the last drag direction while idle near an enemy',hero=>{
  const run=gauntlet();
  run(`
    setClass('${hero}');start();
    terrainColliders=[];
    enemies=[enemies[0]];
    Object.assign(enemies[0],{x:P.x+100,y:P.y,spd:0,freezeT:5});
    tick();
  `);
  expect(run('[P.dir,P.aimDir]')).toEqual([Math.PI/2,Math.PI/2]);
  run(`
    Object.assign(drag,{id:1,dx:0,dy:-1});
    tick();
    drag.id=null;
    P.autoT=AUTO.atkPeriod;
    tick(60);
  `);
  expect(run('[P.dir,P.aimDir]')).toEqual([-Math.PI/2,-Math.PI/2]);
  if(hero!=='wizard')expect(run('P.swingAim')).toBe(-Math.PI/2);
});
test('a due-east swing stays locked when the player turns mid-sweep',()=>{
  const run=gauntlet();
  run(`
    key.right=true;tick();key.right=false;
    const victim=enemies[0];
    enemies=[victim];
    Object.assign(victim,{hp:45,x:P.x+45,y:P.y,spd:0,freezeT:5});
    terrainColliders=[];
    P.autoT=AUTO.atkPeriod;
    tick();
  `);
  expect(run('P.swingAim')).toBe(0);
  run('key.up=true; tick(9);');
  expect(run('victim.hp')).toBe(run('45-UPGR.meleeDmg'));
  expect(run('P.swingAim')).toBe(0);
  expect(run('P.dir')).toBeCloseTo(-Math.PI/2);
});
function impEncounter(){
  const run=gauntlet();
  run(`
    terrainColliders=[];
    const imp=enemies[0];
    enemies=[imp];
    Object.assign(imp,{kind:'imp',x:P.x+220,y:P.y,spd:130,fireCooldown:0});
    CAM.x=P.x-VIEW_W/2; CAM.y=P.y-VIEW_H/2;
  `);
  return run;
}
test('red imps wind up, fire once and hit a stationary hero for one heart',()=>{
  const run=impEncounter();
  run('const hp=P.hp; tick(12)');
  expect(run('[imp.fireCast.nx,imp.vx,BOSS_PROJECTILES.length]')).toEqual([-1,0,0]);
  run('tick(20)');
  expect(run('BOSS_PROJECTILES')).toMatchObject([{source:'imp',vy:0}]);
  run('tick(60)');
  expect(run('[hp-P.hp,BOSS_PROJECTILES.length]')).toEqual([1,0]);
});
test('a sidestep during the windup dodges the locked shot',()=>{
  const run=impEncounter();
  run('const hp=P.hp; tick(5); key.up=true; tick(24); key.up=false; tick(65)');
  expect(run('[hp-P.hp,BOSS_PROJECTILES[0].vy]')).toEqual([0,0]);
});
test.each(["imp.variant='green'",'tick(8);imp.freezeT=2','tick(8);imp.sleepT=2'])('no imp fireball with %s',setup=>{
  const run=impEncounter();
  run(setup+';tick(75)');
  expect(run('imp.fireCast')).toBeFalsy();
  expect(run('BOSS_PROJECTILES')).toHaveLength(0);
});
test('last group lives through its wave, then a transformed goat cannot delay advancement',()=>{
  const run=gauntlet();
  run('enemies=[];SPAWN.count=WAVE_LIMIT-2;SPAWN.t=SPAWN.cd;tick()');
  expect(run('[SPAWN.wave,enemies.length]')).toEqual([1,2]);
  run("enemies[0].kind='goatHeart';enemies[1].hp=0;tick()");
  expect(run('[SPAWN.wave,SPAWN.count]')).toEqual([2,0]);
});
test('all five stage handoffs survive pauses, stop on victory and reset cleanly',()=>{
  const run=gauntlet();
  for(let i=0;i<5;i++){
    expect(run('stage')).toBe(i);
    run(`
      enemies=[];SPAWN.wave=2;updateWaveLimit();SPAWN.count=WAVE_LIMIT;
      tick();
      for(let n=0;boss && n<12;n++){
        for(const foe of enemies.slice())if(foe.kind==='boss'&&foe.hp>0)applyDamage(foe,1e5);
      }
      drops=[];
      paused=true;
    `);
    expect(run('awaitingStage')).toBe(true);
    const left=run('stageCountdown');
    run('tick(660)');
    expect(run('stageCountdown')).toBe(left);
    run('paused=false;tick(Math.ceil(stageCountdown*60)+2)');
  }
  expect(run('[running,gameOverHandled]')).toEqual([false,true]);
  run("setClass('wizard');start();");
  expect(run('[running,stage,UPGR.orbs,P.hp,SCORE.value,stageCountdown]')).toEqual([true,0,1,3,0,0]);
});
test('stacked XP choices each consume one milestone and interrupt the frame',()=>{
  const run=gauntlet();
  run(`
    let picks=0;
    openShop=()=>{picks++;SHOP.open=true;paused=true;};
    XP.value=15;dropXpGem(P.x,P.y);tick();
  `);
  expect(run('[picks,drops.length,paused,XP.level]')).toEqual([1,0,true,2]);
  run('closeShop()');
  expect(run('[picks,paused,XP.level]')).toEqual([2,true,3]);
  run('closeShop()');
  expect(run('[SHOP.idx,paused]')).toEqual([2,false]);
});
test('damage and healing respect fractional hearts and a capped boon cannot be rolled again',()=>{
  const run=gauntlet();
  run("P.hp=P.hpMax-.5;dropHeart(P.x,P.y);tick();");
  expect(run('P.hp')).toBe(run('P.hpMax'));
  expect(run(`
    UPGRADE_LEVELS.twin=4;
    Array.from({length:50},()=>rollShopOptions()).flat().some(o=>o.id==='twin')
  `)).toBe(false);
});
