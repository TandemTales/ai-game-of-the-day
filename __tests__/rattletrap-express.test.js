const fs=require('fs'), path=require('path'), vm=require('vm');
const window={};
for (const file of ['tracks','logic']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../rattletrap-express/assets/js',file+'.js'),'utf8'),{window});
}
const R=window.RX;
function play(index,input,checkpoint=false,limit=1600) {
  const s=R.start(index,checkpoint), events=[];
  for(let i=0;i<limit&&!s.done;i++) {
    R.step(s,input(s,i));
    for(const e of s.events) events.push(e.kind);
  }
  return {s,events};
}
const route1=s=>({roll:true,jump:s.x>2730});
const route2=s=>({roll:s.x<2890,jump:[505,1150,1790,2440].some(x=>s.x>=x&&s.x<x+25)});
test('hill builds speed, smashes, launches, rebounds and jumps to Teddy and the moving roof',()=>{
  const run=play(0,route1);
  expect(run.events).toEqual(['wall','launch','land','crate','drum','land','save','jump','toy','land','finish']);
  expect(R.points(run.s)).toBe(1000);
  expect(run.s.ground).toBe(4);
  expect(play(0,route1)).toEqual(run);
  expect(play(0,route1,false,160).s.vx).toBeGreaterThan(500);
});
test('walking into the wall stops Pip, roll can break out from rest',()=>{
  const {s}=play(0,()=>({right:true}),false,400);
  expect(s.x).toBeLessThan(710);
  expect(s.hits[0]).toBe(false);
  for(let i=0;i<10;i++) R.step(s,{roll:true});
  expect(s.hits[0]).toBe(true);
});
test('missing the lip allows a low road recovery and the toy is optional',()=>{
  const r=play(0,s=>({right:true,roll:s.x>=650&&s.x<930,jump:s.x>3210}));
  expect(r.events).not.toContain('launch');
  expect(R.points(r.s)).toBe(600);
  const full=play(0,s=>({roll:s.x<3210,jump:s.x>3200}));
  expect(R.points(full.s)).toBe(750);
});
test('a stop between hits breaks the chain even if the player collects the toy',()=>{
  let wait=46;
  const run=play(0,s=>s.x>800 && wait-->0 ? {} : route1(s));
  expect(run.s.hits.every(Boolean)).toBe(true);
  expect(R.points(run.s)).toBe(850);
});
test('the baggage run requires four jumps, three impacts and braking on the sack',()=>{
  const r=play(1,route2);
  expect(r.events.filter(e=>e==='jump')).toHaveLength(4);
  expect(R.points(r.s)).toBe(1000);
  expect(r.s.falls).toBe(0);
  expect(r.s.rolling).toBe(false);
  expect(play(1,()=>({roll:true}),false,300).s.falls).toBeGreaterThan(0);
});
test('checkpoint restarts have safe support and do not grant a free chain',()=>{
  for(const [i,route] of [route1,route2].entries()){
    const r=play(i,route,true);
    expect(r.s.falls).toBe(0);
    expect(r.s.done).toBe(true);
    expect(r.s.chain).toBe(0);
  }
});
test('jump buffer, coyote time, dive and carriage carry',()=>{
  const {s}=play(1,s=>({roll:true}),false,151);
  expect(s.ground).toBe(-1);
  R.step(s,{jump:true});
  expect(s.vy).toBeLessThan(0);
  R.step(s,{roll:true});
  expect(s.vy).toBeGreaterThan(800);
  const waiting=R.start(1,true), x=waiting.x;
  for(let i=0;i<100;i++) R.step(waiting,{});
  expect(waiting.x-x).toBeCloseTo(-35*Math.sin(100*R.dt*1.8));
  const jump=R.start(0);
  R.step(jump,{jump:true});
  for(let i=0;i<106;i++) R.step(jump,{});
  for(let i=0;i<10;i++) R.step(jump,{jump:true});
  expect(jump.vy).toBeLessThan(0);
});
test('an invalid journal cannot unlock baggage. Replays preserve best single run and individual stamps',()=>{
  const b=R.journal({index:1,cards:[{best:20000},{best:600}]});
  expect(b.index).toBe(0);
  expect(R.total(b)).toBe(0);
  R.file(b,play(0,s=>({roll:s.x<3210,jump:s.x>3200})).s);
  R.file(b,play(0,route1,true).s);
  expect(b.cards[0]).toEqual({best:850,toy:true,chain:true});
  R.file(b,play(0,route1).s);
  b.index=1;
  R.file(b,play(1,route2).s);
  expect(R.total(R.journal(JSON.parse(JSON.stringify(b))))).toBe(2000);
});
test('the last foot of the recovery route always lies beneath the moving caboose',()=>{
  const t=R.tracks[0], p=t.platforms[4];
  expect(t.end).toBeLessThan(p.x+p.w-Math.abs(p.swing));
  const {s}=play(0,s=>({roll:true,jump:s.x>=t.end}));
  expect(s.done).toBe(true);
  expect(s.ground).toBe(4);
});
test('the marked first jump works from both ends of the takeoff strip at rolling speed',()=>{
  for(let x=2635;x<=2810;x+=5){
    const {s}=play(0,s=>({roll:true,jump:s.x>=x}));
    expect(R.points(s)).toBe(1000);
  }
});
