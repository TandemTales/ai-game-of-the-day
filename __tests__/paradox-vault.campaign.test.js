/* Exercise the production loop, rewind, save and scoring code in game.js. */
const {loadPV}=require('./paradox-vault.harness');
const {drive,solutions}=require('../paradox-vault/tools/routes.cjs');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync(require.resolve('../paradox-vault/assets/js/game.js'),'utf8');
function heist(vault) {
  const {PV,window,sandbox}=loadPV({search:vault?'?vault='+vault+'&auto=1':''});
  const noop=()=>{};
  PV.Render={init:noop,invalidate:noop,shake:noop,resize:noop};
  PV.Museum={prepare:noop};
  window.setTimeout=fn=>fn();
  window.requestAnimationFrame=noop;
  vm.runInContext(code,sandbox,{filename:'game.js'});
  return PV;
}
function ticks(PV,n,dt=PV.FIXED_DT) {
  for(let i=0;i<n;i++){
    PV.Input.update();PV.Loop._update(dt);PV.Input.lateUpdate();
  }
}
test('all ten vaults can be cleared in one run using only the stick, action and rewind',()=>{
  const PV=heist(), g=PV.Game;
  g.newRun();
  let score=0, total=0, loops=0;
  for(let i=0;i<solutions.length;i++){
    expect(g.state.vaultIndex).toBe(i);
    g.beginPlay();
    const result=drive(PV,solutions[i]);
    expect(g.world.relics.every(r=>r.banked)).toBe(true);
    expect(result.desyncs).toBe(0);
    expect(result.score).toBeGreaterThan(score);
    total+=g.world.relics.length;
    score=result.score;
    loops+=result.echoes+1;
    ticks(PV,80);
    expect(g.state.runScore).toBe(score);
    const save=PV.store.get('save');
    expect(save).toMatchObject({vaultIndex:i+1,runScore:score,stats:{totalLoops:loops}});
    g.quitToTitle();
    expect(g.world).toBeNull();
    g.continueRun();
    expect(g.state.runScore).toBe(score);
    expect(g.state.phase).toBe('brief');
  }
  expect(total).toBe(16);
  expect(g.state.vault.name).toContain('Lockdown 1');
  g.retireRun();
  expect(PV.store.get('best')).toBe(score);
  expect(g.hasSave()).toBe(false);
},30000);

test.each([1,2,3,4,5,6,21])('Lockdown %i still leaves time to cross with the haul',cycle=>{
  for(let i=3;i<10;i++){
    const vault=11+(cycle-1)*7+i-3;
    const PV=heist(vault);
    // The patrol meets the last return corridor at a different time on
    // these two floors. Wait an extra 400 ms or cross 100 ms earlier.
    const route=solutions[i].map(t=>vault===17&&t===1?1.4:vault===23&&t===2.1?2:t);
    const result=drive(PV,route);
    expect(result.desyncs).toBe(0);
    expect(PV.Game.world.caught).toBe(0);
    expect(PV.Game.world.relics.every(r=>r.banked)).toBe(true);
  }
},30000);

test('a shared vault cannot replace a checkpoint or submit a personal best',()=>{
  const PV=heist(2);
  const saved={v:1,vaultIndex:7,runScore:8888};
  PV.store.set('save',saved);
  PV.store.set('best',400);
  drive(PV,solutions[1]);
  PV.Game.retireRun();
  expect(PV.store.get('save')).toEqual(saved);
  expect(PV.store.get('best')).toBe(400);
  PV.Game.quitToTitle();
  PV.Game.continueRun();
  expect(PV.Game.practice).toBe(false);
  expect(PV.Game.state.vaultIndex).toBe(7);
  expect(PV.Game.state.runScore).toBe(8888);
});
test('malformed legacy saves cannot break the brief or load a nonnumeric score',()=>{
  const PV=heist();
  for(const s of [{v:1,vaultIndex:1.2,runScore:450},{v:1,vaultIndex:1,runScore:'25'},{v:9,vaultIndex:3,runScore:1}]){
    PV.store.set('save',s);
    expect(PV.Game.hasSave()).toBe(false);
    PV.Game.continueRun();
    expect(PV.Game.state.vaultIndex).toBe(0);
    expect(PV.Game.state.runScore).toBe(0);
  }
});
test('very short taps survive a frame faster than the simulation, and blur releases the stick',()=>{
  const PV=heist(1),g=PV.Game;
  PV.Input.virtual('right',true);
  PV.Input.virtual('dash',true);
  PV.Input.virtual('dash',false);
  ticks(PV,1,PV.FIXED_DT*.4);
  ticks(PV,1);
  expect(g.world.player.dashCd).toBeGreaterThan(0);
  PV.emit('input:blur');
  const tick=g.world.tick;
  ticks(PV,120);
  expect(g.world.tick).toBe(tick);
  expect(g.state.phase).toBe('paused');
  g.resume();
  ticks(PV,1);
  expect(PV.Input.axis.x).toBe(0);
});
test('early or empty manual rewinds are ignored and an empty clock ends the run',()=>{
  const PV=heist(1),g=PV.Game;
  g.rewind();
  expect(g.world.echoes).toHaveLength(0);
  for(let i=0;i<g.state.echoesMax;i++){
    ticks(PV,10);
    g.rewind();
    expect(g.world.echoes).toHaveLength(i+1);
    expect(g.world.echoes[i].rec.hold).toBeNull();
  }
  ticks(PV,15);
  g.rewind();
  expect(g.state.phase).toBe('playing');
  expect(g.state.echoesLeft).toBe(0);
  ticks(PV,g.world.loopTicks);
  expect(g.state.phase).toBe('gameover');
});
