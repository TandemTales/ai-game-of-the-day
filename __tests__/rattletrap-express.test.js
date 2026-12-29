const fs=require('fs'), path=require('path'), vm=require('vm');
const window={};
for (const file of ['tracks','logic','advice']) {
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
const loft=(j=530,d=745,k=1700)=>s=>({roll:s.x<625||s.x>=d,jump:s.x>=j&&s.x<j+25||s.x>=k});
const drums=(j=480,d=850)=>s=>({roll:s.x<735||s.x>=d,jump:s.x>=j&&s.x<j+25});
const route1=s=>({roll:true,jump:s.x>2730});
const route2=s=>({roll:s.x<2890,jump:[505,1150,1790,2440].some(x=>s.x>=x&&s.x<x+25)});
test('hill builds speed, smashes, launches, rebounds and jumps to Teddy and the moving roof',()=>{
  const run=play(0,route1);
  expect(run.events).toEqual(['wall','launch','ticket','land','crate','drum','land','save','jump','toy','land','finish']);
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
test('the loft requires a fresh dive over straw, with a retry from a standstill',()=>{
  const hold=play(2,s=>({roll:true,jump:s.x>=530}),false,420);
  expect(hold.s.ground).toBe(0);
  expect(hold.s.hits).toEqual([true,false,false]);
  let wait=0;
  const r=play(2,s=>{
    if(!s.hits[1] && s.x>=810 && wait++<65)return {jump:wait===48};
    return {roll:true,jump:s.x>=1700};
  });
  expect(r.events).toContain('floor');
  expect(R.points(r.s)).toBe(850);
  expect(r.s.falls).toBe(0);
});
test('dive pierces only the panel, continues to the lower rail, and saves below',()=>{
  const r=play(2,loft());
  expect(r.events).toEqual(['crate','jump','dive','floor','land','save','crate','jump','ticket','toy','land','finish']);
  expect(play(2,loft())).toEqual(r);
  const retry=play(2,loft(),true);
  expect(retry.events).not.toContain('floor');
  expect(retry.s.chain).toBe(0);
  expect(R.points(retry.s)).toBe(850);
  const missed=play(2,loft(530,745,2000),false,610);
  expect(missed.s.checkpoint).toBe(true);
  expect(missed.s.falls).toBeGreaterThan(0);
});
test('the hay and rail strips have continuous rolling mastery routes',()=>{
  for(let j=470;j<=610;j+=5)expect(R.points(play(2,loft(j)).s)).toBe(1000);
  for(let k=1660;k<=1750;k+=5)expect(R.points(play(2,loft(530,745,k)).s)).toBe(1000);
});
test('drum launches lead to the lever, a stronger dive earns Scout',()=>{
  const r=play(3,drums());
  expect(r.events).toEqual(['save','jump','ticket','dive','spring','toy','spring','spring','land','finish']);
  expect(play(3,drums())).toEqual(r);
  const cart=R.tracks[3].platforms[r.s.ground];
  expect(Math.abs(r.s.x-R.left(cart,r.s.time)-cart.lever)).toBeLessThan(38);
  expect(R.points(play(3,s=>({roll:true,jump:s.x>=480})).s)).toBe(750);
  for(let j=435;j<=545;j+=5){
    for(const checkpoint of [false,true]){
      const {s}=play(3,drums(j),checkpoint);
      expect(R.points(s)).toBe(1000);
      expect(s.falls).toBe(0);
    }
  }
});
test('the safety path permits a jump to a later drum without credit for skipped impacts',()=>{
  const r=play(3,s=>({roll:true,jump:s.x>=1000}));
  expect(r.s.falls).toBe(0);
  expect(r.s.hits).toEqual([false,true,true]);
  expect(R.points(r.s)).toBe(600);
});
test('Junction rescues persist across replay and a two-stage preview save upgrades',()=>{
  const book=R.journal({index:1,cards:[{best:1000},{best:1000}]});
  expect(book.cards[2].best).toBe(0);
  book.index=2; R.file(book,play(2,loft()).s);
  book.index=3; R.file(book,play(3,drums()).s);
  book.index=0; R.file(book,play(0,s=>({roll:true,jump:s.x>=3495})).s);
  const restored=R.journal(JSON.parse(JSON.stringify(book)));
  expect(R.total(restored)).toBe(4000);
  expect(restored.cards.slice(0,4).every(c=>c.toy&&c.chain)).toBe(true);
});

const washout=(gap=1580,exit=1950)=>s=>({roll:true,
  jump:s.braced||s.ground===2&&s.x>=gap||s.ground===3&&s.x>=exit});
test('holding Jump will not kick automatically. The safe lesson waits for a new press',()=>{
  const {s}=play(4,()=>({roll:true,jump:true}),false,600);
  expect(s.braced).toBe(true);
  expect(s.hits[0]).toBe(false);
  R.step(s,{roll:true});R.step(s,{roll:true,jump:true});
  expect(s.kicking).toBe(true);
  expect(s.vx).toBeLessThan(0);
  expect(s.chain).toBe(1);
});
test('bank up twice, cross the washout, deliver Spike and board from both green strips',()=>{
  for(let x=1540;x<=1640;x+=5){
    const r=play(4,washout(x,x+360));
    expect(r.events).toEqual(['kick','land','ticket','land','save','crate','jump','kick','land','jump','toy','land','finish']);
    expect(R.points(r.s)).toBe(1000);
  }
  expect(play(4,washout())).toEqual(play(4,washout()));
});
test('missing the canyon restarts on solid ground without carrying the chain',()=>{
  const missed=play(4,s=>({roll:true,jump:s.braced}),false,650).s;
  expect(missed.falls).toBe(1);
  expect(missed.checkpoint).toBe(true);
  expect(missed.ground).toBe(2);
  const retry=play(4,washout(),true);
  expect(R.points(retry.s)).toBe(850);
  expect(retry.s.chain).toBe(0);
});
test('a four-stage journal opens the hayloft roof while retaining the original green route',()=>{
  const cards=Array.from({length:4},()=>({best:1000}));
  const book=R.journal({index:2,cards});
  expect(book.kickUnlocked).toBe(true);
  expect(R.journal({cards:cards.slice(0,3)}).kickUnlocked).toBe(false);
  expect(R.journal({cards:[null,null,null,cards[3]],kickUnlocked:true}).kickUnlocked).toBe(false);
  for(const jump of [1540,1650,1660,1750]){
    const s=R.start(2,false,book.kickUnlocked);
    let roof=false;
    for(let i=0;i<850&&!s.done;i++){
      const keys=loft(530,745,Infinity)(s);
      R.step(s,{roll:keys.roll,jump:keys.jump||s.ground===1&&s.x>=jump});
      roof ||= s.ground===2;
    }
    expect(roof).toBe(jump<1660);
    expect(R.points(s)).toBe(1000);
  }
});

const chase=(fork=445,pit=1910,train=2650)=>s=>({roll:true,
  jump:[fork,pit,train].some(x=>s.x>=x&&s.x<x+22)});
test('split tunnel offers a high rescue and a low sprint, both earning the three hits',()=>{
  for(const fork of [400,525,775,840]){
    for(const pit of [1870,2005]){
      for(const train of [2610,2690]){
        const r=play(5,chase(fork,pit,train));
        expect(R.points(r.s)).toBe(fork<600?1000:750);
        expect(r.s.chain).toBe(3);
        expect(r.s.falls).toBe(0);
      }
    }
  }
  expect(play(5,chase())).toEqual(play(5,chase()));
});
test('the wheel waits on spawn, catches a slowing rider and resets behind the checkpoint',()=>{
  const s=R.start(5);
  for(let i=0;i<900;i++)R.step(s,{});
  expect(s.wheelSpeed).toBe(0);
  const before=play(5,()=>({right:true}),false,240);
  expect(before.events).toContain('caught');
  expect(before.s.checkpoint).toBe(false);
  const after=play(5,s=>s.x<1400?chase()(s):{},false,394);
  expect(after.events).toContain('caught');
  expect(after.s.checkpoint).toBe(true);
  expect(after.s.toy).toBe(false);
  expect(after.s.chain).toBe(0);
  expect(after.s.wheelSpeed).toBe(0);
  expect(after.s.wheelX).toBeLessThan(after.s.x);
  expect(play(5,()=>({roll:true}),false,320).events).toContain('fall');
  const retry=play(5,chase(),true);
  expect(R.points(retry.s)).toBe(600);
  expect(retry.s.falls).toBe(0);
});
test('Junction to Mesa to replay keeps six independent scores and the wall kick',()=>{
  const book=R.journal({cards:Array(4).fill({best:1000}),index:4});
  R.file(book,play(4,washout()).s);
  book.index=5;
  R.file(book,play(5,chase()).s);
  R.file(book,play(5,chase(810)).s);
  book.index=0;
  const restored=R.journal(JSON.parse(JSON.stringify(book)));
  expect(restored.kickUnlocked).toBe(true);
  expect(R.total(restored)).toBe(6000);
  expect(restored.cards[5].toy).toBe(true);
});

const green=(...marks)=>s=>({roll:true,jump:marks.some(x=>s.x>=x&&s.x<x+18)});
test('either edge of each green strip tips opposite halves, raises the rail and launches',()=>{
  for(const a of [395,530])for(const b of [1050,1155]){
    const {s,events}=play(6,green(a,b));
    expect(events.filter(e=>e==='tip')).toHaveLength(2);
    expect(events).toContain('launch');
    expect(s.tips).toEqual([1,1]);
    expect(s.falls).toBe(0);
    expect(R.points(s)).toBe(1000);
  }
  expect(R.points(play(6,green(455,1190)).s)).toBe(750);
  expect(play(6,green(455,1090))).toEqual(play(6,green(455,1090)));
});
test('the deck rotates under Pip, without changing a second run or the authored terrain',()=>{
  const s=R.start(6), other=R.start(6), deck=R.tracks[6].platforms[1];
  while(s.x<935 && !s.falls)R.step(s,green(455)(s));
  expect(s.tips[0]).toBeGreaterThan(0);
  expect(s.tips[0]).toBeLessThan(1);
  expect(s.y).toBe(R.surface(deck,s.x,s));
  expect(s.y).toBeGreaterThan(deck.y);
  expect(R.surface(deck,s.x,other)).toBe(deck.y);
});
test('missing either gold half keeps the ramp down. Only two correct landings save it',()=>{
  for(const [a,b] of [[580,1100],[420,975]]){
    const {s,events}=play(6,green(a,b),false,680);
    expect(events).toContain('fall');
    expect(events).not.toContain('launch');
    expect(s.checkpoint).toBe(false);
    expect(s.tips).toEqual([0,0]);
  }
  // A jump from the locked rail used to strand Pip on an inactive train.
  const bypass=play(6,green(580,1100,2135),false,730);
  expect(bypass.events).toContain('fall');
  expect(bypass.s.done).toBe(false);
  const retry=play(6,green(),true);
  expect(retry.events).toContain('launch');
  expect(R.points(retry.s)).toBe(600);
});
test('catch a moving bucket, break the boards from below and reach Sunny across bucket phases',()=>{
  for(const delay of [0,55,110,165,220,275])for(const a of [455,565])
    for(const b of [1010,1105])for(const c of [1710,1845]){
      const {s,events}=play(7,(s,i)=>i<delay?{}:green(a,b,c)(s));
      expect(events.filter(e=>['crate','catch','skylight'].includes(e))).toEqual(['crate','catch','skylight']);
      expect(s.falls).toBe(0);
      expect(R.points(s)).toBe(1000);
    }
  expect(play(7,green(495,1050,1760))).toEqual(play(7,green(495,1050,1760)));
});
test('missing the bucket or rolling off it never saves a shortcut through the boards',()=>{
  for(const route of [green(),green(495)]){
    const {s,events}=play(7,route,false,410);
    expect(events).toContain('fall');
    expect(events).not.toContain('skylight');
    expect(s.checkpoint).toBe(false);
  }
  expect(R.points(play(7,green(1760),true).s)).toBe(850);
  expect(R.points(play(7,green(495,1050,1900)).s)).toBe(750);
});
test('jumping uncurled bumps the boards and cannot file a finish',()=>{
  const {s,events}=play(7,s=>({...green(495,1050)(s),roll:s.x<1050}),false,410);
  expect(events).toContain('catch');
  expect(events).not.toContain('skylight');
  expect(events).toContain('fall');
  expect(s.checkpoint).toBe(false);
});
test('six-stage saves upgrade and both reunion groups survive replay, even with a missed toy',()=>{
  const book=R.journal({cards:Array(6).fill({best:1000}),index:6});
  R.file(book,play(6,green(455,1090)).s);
  book.index=7;
  R.file(book,play(7,green(495,1050,1900)).s);
  expect(book.cards[7]).toEqual({best:750,toy:false,chain:true});
  R.file(book,play(7,green(1760),true).s);
  const restored=R.journal(JSON.parse(JSON.stringify(book)));
  expect(restored.cards.slice(0,8).every(c=>c.toy && c.chain)).toBe(true);
  expect(R.total(restored)).toBe(7850);
  expect(restored.index).toBe(7);
});

const honeyCourse=(target=1750)=>s=>({
  roll:true,
  jump:s.stuck ? !s.jumpHeld : s.ground===2 && s.x>=target
});
test('the opening honey wall catches Pip safely until a fresh Jump, then both rebounds reach the train',()=>{
  const held=play(8,()=>({roll:true,jump:true}),false,500);
  expect(held.s.stuck).toBe(R.tracks[8].honeyFaces[0]);
  expect(held.s.falls).toBe(0);
  expect(held.events).not.toContain('honey');
  const release=play(8,s=>({roll:s.x<625,jump:!!s.stuck}),false,500);
  expect(release.s.ground).toBe(1);
  expect(release.s.falls).toBe(0);
  for(const x of [1715,1750,1780]){
    const {s,events}=play(8,honeyCourse(x));
    expect(events.filter(e=>e==='honey')).toHaveLength(2);
    expect(R.points(s)).toBe(1000);
  }
  expect(R.points(play(8,honeyCourse(),true).s)).toBe(850);
  const missed=play(8,honeyCourse(Infinity),true);
  expect(missed.events).toContain('fall');
  expect(missed.s.checkpoint).toBe(true);
});

test('an eight-stage save unlocks the opt-in honey shortcut on the Mesa without changing earlier bests',()=>{
  const cards=Array(8).fill({best:1000});
  const book=R.journal({cards,index:4});
  expect(book.honeyUnlocked).toBe(true);
  expect(R.journal({cards:cards.slice(0,7),honeyUnlocked:true}).honeyUnlocked).toBe(false);
  const s=R.start(4,true,book.kickUnlocked,book.honeyUnlocked);
  let shortcut=false;
  for(let i=0;i<650&&!s.done;i++){
    R.step(s,{roll:true,jump:s.stuck ? !s.jumpHeld :
      s.ground===2 && s.x>=1350 && s.x<1370 ||
      R.tracks[4].platforms[s.ground]?.kind==='honeyroof' && s.x>=1880});
    shortcut ||= R.tracks[4].platforms[s.ground]?.kind==='honeyroof';
  }
  expect(shortcut).toBe(true);
  expect(s.done).toBe(true);
  R.file(book,s);
  expect(R.total(R.journal(book))).toBe(8000);
});

test('three wax drum skims carry a full chain, while a sticky crossing slows an uncurled runner',()=>{
  const {s,events}=play(9,green(925,1765));
  expect(events.filter(e=>e==='waxdrum')).toHaveLength(3);
  expect(R.points(s)).toBe(1000);
  expect(R.points(play(9,green(1765),true).s)).toBe(850);
  const sticky=R.start(9);
  let crossed=false;
  for(let i=0;i<500;i++){
    R.step(sticky,{right:true});
    if(sticky.draggingWax){
      expect(sticky.vx).toBeLessThanOrEqual(135);
      crossed=true;
      break;
    }
  }
  expect(crossed).toBe(true);
  expect(sticky.chain).toBe(0);
  expect(play(9,green(1765)).events).toContain('fall');
});

const beetleCourse=R.tracks[10], hiveCourse=R.tracks[11];
const beetleTakeoffs=beetleCourse.strips.map(([x])=>x+15);
const dropDeck=hiveCourse.platforms.find(p=>p.kind==='hivedrop');
const hiveTakeoffs=[hiveCourse.strips[0][0]+15,dropDeck.x+dropDeck.strip[0]+15];

test('rolling contacts climb three beetles and board the hanging carriage across movement phases',()=>{
  for(const delay of [0,55,110,165,220,275]){
    const run=play(10,(s,i)=>i<delay?{}:green(...beetleTakeoffs)(s));
    expect(run.events.filter(kind=>kind==='beetle')).toHaveLength(3);
    expect(run.s.falls).toBe(0);
    expect(R.points(run.s)).toBe(1000);
  }
  expect(R.points(play(10,green(beetleTakeoffs[1]),true).s)).toBe(850);
  expect(play(10,green()).events).toContain('fall');
});

test('a rising beetle carries an uncurled landing without awarding a chain hit',()=>{
  const s=R.start(10), beetle=beetleCourse.platforms[1];
  s.time=1.3;
  s.x=R.left(beetle,s.time)+50;
  s.y=R.surface(beetle,s.x,s)-.1;
  s.ground=-1;
  s.vy=-17;
  R.step(s,{});
  expect(s.ground).toBe(1);
  expect(s.hits[0]).toBe(false);
  R.step(s,{});
  expect(s.y).toBe(R.surface(beetle,s.x,s));
});

test('three wax plugs release the hive and the platform must be ridden before boarding',()=>{
  const run=play(11,green(...hiveTakeoffs)), untouched=R.start(11);
  expect(run.events.filter(kind=>kind==='waxplug')).toHaveLength(3);
  expect(run.events.filter(kind=>kind==='hivedrop')).toHaveLength(1);
  expect(run.s.hiveRidden).toBe(true);
  expect(R.surface(dropDeck,dropDeck.x,run.s)).toBe(dropDeck.y+dropDeck.drop);
  expect(R.surface(dropDeck,dropDeck.x,untouched)).toBe(dropDeck.y);
  expect(run.s.falls).toBe(0);
  expect(R.points(run.s)).toBe(1000);
  expect(R.points(play(11,green(...hiveTakeoffs),true).s)).toBe(850);
});

test('skipping the third plug or leaving the released hive early retries from the saved deck',()=>{
  for(const [earlyJump,releases] of [[1370,false],[1570,true]]){
    const s=R.start(11), events=[];
    const input=green(hiveTakeoffs[0],earlyJump,hiveTakeoffs[1]);
    for(let i=0;i<880 && !s.falls && !s.done;i++){
      R.step(s,input(s));
      events.push(...s.events.map(event=>event.kind));
    }
    expect(events.includes('hivedrop')).toBe(releases);
    expect(events).toContain('hivemiss');
    expect(s.done).toBe(false);
    expect(s.checkpoint).toBe(true);
  }
});

test('an old ten-stage journal resumes and files both Heights rescues independently',()=>{
  const book=R.journal({index:9,cards:Array(10).fill({best:1000})});
  expect(book.cards.slice(10,12).map(c=>c.best)).toEqual([0,0]);
  expect(book.kickUnlocked && book.honeyUnlocked).toBe(true);
  book.index=10;
  R.file(book,play(10,green(...beetleTakeoffs)).s);
  book.index=11;
  R.file(book,play(11,green(...hiveTakeoffs)).s);
  const reload=R.journal(JSON.parse(JSON.stringify(book)));
  expect(reload.index).toBe(11);
  expect(reload.cards.slice(0,12).every(c=>c.toy && c.chain)).toBe(true);
  expect(R.total(reload)).toBe(12000);
});

const hooks=R.tracks[12], pass=R.tracks[13];

function crossHooks(s,offset=15) {
  const support=hooks.platforms[s.ground];
  const strip=support?.strip
    ? R.left(support,s.time)+support.strip[0]
    : s.ground===0 ? hooks.strips[0][0] : s.ground===hooks.checkpoint[2] ? hooks.strips[1][0] : Infinity;
  return {roll:true,jump:s.x>=strip+offset && s.x<strip+offset+16};
}

function pastGust(s) {
  const startDeck=pass.platforms[0];
  const release=startDeck.x+startDeck.w+20;
  return {roll:s.x>=pass.wind.right || s.hits[0] || s.dive || s.x<release || s.x>=pass.wind.left && !s.grace};
}

test('freight hooks have moving takeoff strips, optional contact stamps and a fixed retry deck',()=>{
  for(const offset of [5,20,35]){
    for(const delay of [0,53,106,159,212,265]){
      const run=play(12,(s,i)=>i<delay?{}:crossHooks(s,offset));
      expect(run.events.filter(kind=>kind==='hook')).toHaveLength(3);
      expect(run.events.filter(kind=>kind==='jump')).toHaveLength(5);
      expect(run.s.falls).toBe(0);
      expect(R.points(run.s)).toBe(1000);
      expect(R.points(play(12,(s,i)=>i<delay?{}:crossHooks(s,offset),true).s)).toBe(850);
    }
  }
  const miss=play(12,()=>({roll:true}),false,300);
  expect(miss.events).toContain('fall');
  expect(miss.s.checkpoint).toBe(false);
});

test('walking onto a freight hook carries Pip without credit for a curled landing',()=>{
  const s=R.start(12), hook=hooks.platforms[1];
  s.time=1.2;
  s.x=R.left(hook,s.time)+90;
  s.y=hook.y-1;
  s.vy=150;
  s.ground=-1;
  R.step(s,{});
  expect(s.ground).toBe(1);
  expect(s.hits[0]).toBe(false);
  const offset=s.x-R.left(hook,s.time);
  R.step(s,{});
  expect(s.x-R.left(hook,s.time)).toBeCloseTo(offset);
});

test('the gust dive and continuous ceiling ride return Tug and complete the three marks',()=>{
  const run=play(13,pastGust);
  expect(run.events.filter(kind=>['gustgate','windlift','windland','windplate'].includes(kind)))
    .toEqual(['gustgate','windlift','windland','windplate','windplate']);
  expect(run.s.falls).toBe(0);
  expect(R.points(run.s)).toBe(1000);
  expect(R.points(play(13,pastGust,true).s)).toBe(850);
});

test('a missed dive waits at the gust baffle and a fresh press can still finish the chain',()=>{
  const s=R.start(13);
  for(let i=0;i<460;i++)R.step(s,{roll:true});
  expect(s.x).toBeGreaterThanOrEqual(pass.wind.right-1);
  expect(s.x).toBeLessThan(pass.wind.right);
  expect(s.y).toBeLessThan(pass.wind.bottom);
  expect(s.checkpoint || s.hits[0]).toBe(false);
  R.step(s,{});
  for(let i=0;i<680 && !s.done;i++)R.step(s,{roll:true});
  expect(s.falls).toBe(0);
  expect(R.points(s)).toBe(1000);
  const noToy=play(13,rider=>({roll:rider.x<pass.inversion.right}),true);
  expect(R.points(noToy.s)).toBe(600);
});

test('leaving the inverted rail over open air resets at the saved lower deck',()=>{
  const s=R.start(13,true);
  for(let i=0;i<350 && (!s.inverted || s.x<1450);i++)R.step(s,pastGust(s));
  expect(s.inverted).toBe(true);
  expect(s.y).toBe(pass.inversion.y);
  for(let i=0;i<130 && !s.falls;i++)R.step(s,{});
  expect(s.falls).toBe(1);
  expect(s.inverted || s.windLift).toBe(false);
  expect(s.x).toBe(pass.checkpoint[0]);
  expect(s.checkpoint).toBe(true);
});

test('a 12-stage journal keeps the Heights reunion and files both Highwire stages separately',()=>{
  const book=R.journal({index:11,cards:Array(12).fill({best:1000})});
  expect(book.cards.slice(12,14).map(c=>c.best)).toEqual([0,0]);
  expect(book.cards.slice(8,12).every(c=>c.toy)).toBe(true);
  book.index=12;
  R.file(book,play(12,s=>crossHooks(s)).s);
  book.index=13;
  R.file(book,play(13,pastGust).s);
  const reload=R.journal(JSON.parse(JSON.stringify(book)));
  expect(reload.index).toBe(13);
  expect(reload.cards.slice(0,14).every(c=>c.toy && c.chain)).toBe(true);
  expect(R.total(reload)).toBe(14000);
});

test('the trestle waits for input, falls away and rearms after a missed crossing',()=>{
  const s=R.start(14), events=[];
  for(let i=0;i<240;i++)R.step(s,{});
  expect(s.ground).toBe(0);
  expect(s.crumbleAt[0]).toBeNull();
  R.step(s,{roll:true});
  for(let i=0;i<360&&!s.falls;i++){
    R.step(s,{});
    events.push(...s.events.map(e=>e.kind));
  }
  expect(events).toEqual(['crumble','fall']);
  expect(s.crumbleAt[0]).toBeNull();
  expect(s.ground).toBe(0);
});

test('the falling trestle links three springs and saves on the fixed shelf',()=>{
  for(const first of [455,495,535]){
    for(const last of [1750,1805,1864]){
      const run=play(14,green(first,last));
      expect(run.events.filter(kind=>kind==='spring'||kind==='save'))
        .toEqual(['spring','spring','save','spring']);
      expect(run.events.filter(kind=>kind==='crumble')).toHaveLength(2);
      expect(run.s.falls).toBe(0);
      expect(R.points(run.s)).toBe(1000);
    }
  }
  expect(R.points(play(14,green(1755),true).s)).toBe(850);
  expect(R.points(play(14,green(495,1700)).s)).toBe(750);
});

test('winning the upper points beats the handcar and finishing can skip the toy',()=>{
  for(const [first,second,last] of [[580,1600,2425],[615,1635,2470],[650,1665,2505]]){
    const run=play(15,green(first,second,last));
    expect(run.events.filter(kind=>['points','raceLost','missedPoints'].includes(kind))).toEqual(['points']);
    expect(run.s.falls).toBe(0);
    expect(run.s.pointsWon).toBe(true);
    expect(R.points(run.s)).toBe(1000);
  }
  expect(R.points(play(15,green(1635,2470),true).s)).toBe(850);
  expect(R.points(play(15,green(615,1635,2570)).s)).toBe(750);
});

test('losing the handcar race preserves the checkpoint and waits for another attempt',()=>{
  const s=R.start(15,true), track=R.tracks[15], rivalStart=track.checkpoint[0]-160;
  for(let i=0;i<420;i++)R.step(s,{});
  expect(s.rivalX).toBe(rivalStart);
  R.step(s,{roll:true});
  for(let i=0;i<500 && !s.falls;i++)R.step(s,{});
  expect(s.events.map(e=>e.kind)).toEqual(['raceLost']);
  expect(s.checkpoint).toBe(true);
  expect(s.x).toBe(track.checkpoint[0]);
  expect(s.rivalX).toBe(rivalStart);
  expect(s.pointsWon).toBe(false);
  for(let i=0;i<500&&!s.done;i++)R.step(s,green(1635,2470)(s));
  expect(R.points(s)).toBe(850);
  expect(s.falls).toBe(1);
});

test('an old fourteen-stage journal retains all rescues and adds both Highwire finishes',()=>{
  const book=R.journal({index:13,cards:Array(14).fill({best:1000})});
  expect(book.cards.slice(14,16).map(c=>c.best)).toEqual([0,0]);
  book.index=14;
  R.file(book,play(14,green(495,1755)).s);
  book.index=15;
  R.file(book,play(15,green(615,1635,2470)).s);
  const latest=R.journal(JSON.parse(JSON.stringify(book)));
  expect(latest.index).toBe(15);
  expect(latest.cards.slice(0,16).every(c=>c.toy && c.chain)).toBe(true);
  expect(R.total(latest)).toBe(16000);
});


test('Redline low bend has a full mastery route across each marked takeoff and a safe retry',()=>{
  for(const first of [620,665,715])for(const last of [1690,1735,1785]){
    const run=play(16,green(first,last));
    expect(run.events.filter(kind=>kind==='jump'||kind==='save')).toEqual(['jump','save','jump']);
    expect(run.s.falls).toBe(0);
    expect(R.points(run.s)).toBe(1000);
  }
  for(const last of [1690,1735,1785])expect(R.points(play(16,green(last),true).s)).toBe(850);
});

function snowRoute(board=665,exit=1700,steer='right'){
  return s=>({roll:true,[steer]:s.ground===1,
    jump:(s.ground===0 && s.x>=board) || (s.ground===1 && s.sledX>=exit)});
}

test('the detached roof waits for boarding and carries Pip through the steered chute',()=>{
  const track=R.tracks[17], idle=R.start(17);
  for(let i=0;i<240;i++)R.step(idle,{});
  expect(idle.sledX).toBe(track.platforms[1].x);
  expect(idle.sledY).toBe(track.platforms[1].y);
  expect(idle.sledActive).toBe(false);
  const run=play(17,snowRoute());
  expect(run.events.filter(kind=>['crate','save','sledcatch','sledfork','jump','toy','finish'].includes(kind)))
    .toEqual(['crate','save','jump','sledcatch','sledfork','jump','toy','finish']);
  expect(run.s.falls).toBe(0);
  expect(R.points(run.s)).toBe(1000);
  expect(R.points(play(17,snowRoute(),true).s)).toBe(850);
});

test('touch can release Roll while steering and leap with Jump alone',()=>{
  const input=s=>s.ground===0 ? {roll:true,jump:s.x>=665} : s.ground===1 ?
    {right:!s.sledFork,jump:s.sledFork && s.sledX>=1700} : {roll:!s.sledActive};
  expect(R.points(play(17,input).s)).toBe(1000);
  expect(R.points(play(17,input,true).s)).toBe(850);
});

test('a wrong snow fork or premature jump returns to the saved approach',()=>{
  for(const input of [snowRoute(665,1700,'left'),snowRoute(665,1390)]){
    const s=R.start(17),events=[];
    for(let i=0;i<900&&!s.falls&&!s.done;i++){
      R.step(s,input(s));events.push(...s.events.map(e=>e.kind));
    }
    expect(events).toContain('sledMiss');
    expect(s.done).toBe(false);
    expect(s.checkpoint).toBe(true);
    expect(s.x).toBe(R.tracks[17].checkpoint[0]);
    expect(s.sledActive).toBe(false);
    expect(s.sledFork).toBe(false);
    for(let i=0;i<900&&!s.done;i++)R.step(s,snowRoute()(s));
    expect(R.points(s)).toBe(850);
  }
});

test('a sixteen-stage journal preserves old reunions and files the two snow stages separately',()=>{
  const book=R.journal({index:15,cards:Array(16).fill({best:1000})});
  expect(book.cards.slice(16,18).map(c=>c.best)).toEqual([0,0]);
  book.index=16;R.file(book,play(16,green(665,1735)).s);
  book.index=17;R.file(book,play(17,snowRoute()).s);
  const restored=R.journal(JSON.parse(JSON.stringify(book)));
  expect(restored.cards.slice(0,18).every(c=>c.toy && c.chain)).toBe(true);
  expect(restored.index).toBe(17);
  expect(R.total(restored)).toBe(18000);
});

function boilerRoute(s){
  return {roll:s.hits[0]||s.x<625||s.x>=745,
    jump:s.ground===0&&s.x>=530||s.ground===1&&s.x>=1220};
}
function brakeRoute(s){
  const left=s.hits[0]&&!s.hits[1];
  return {roll:true,left,right:!left,
    jump:s.ground===0&&s.x>=650||s.ground===1&&s.vx<-330&&s.x<=980||
      s.ground===2&&s.vx>330&&s.x>=715};
}

test('the boiler hatch must be punched and both vent platforms carry the mastery climb',()=>{
  const run=play(18,boilerRoute);
  expect(run.events.filter(kind=>['floor','save','vent','toy','finish'].includes(kind)))
    .toEqual(['floor','save','vent','vent','toy','finish']);
  expect(run.s.falls).toBe(0);
  expect(R.points(run.s)).toBe(1000);
  const retry=play(18,boilerRoute,true);
  expect(retry.s.falls).toBe(0);
  expect(R.points(retry.s)).toBe(850);
  const missed=play(18,()=>({roll:true}),false,400);
  expect(missed.s.hits[0]).toBe(false);
  expect(missed.s.done).toBe(false);
});

test('the brake switchbacks require three ordered landings and bring the engine to a stop',()=>{
  const s=R.start(19), speeds=[], hits=[];
  for(let i=0;i<1800&&!s.done;i++){
    R.step(s,brakeRoute(s));
    if(s.events.some(e=>e.kind==='pedal')){speeds.push(s.engineSpeed);hits.push(s.x);}
  }
  expect(speeds).toEqual([2/3,1/3,0]);
  expect(hits[1]).toBeLessThan(hits[0]);
  expect(hits[2]).toBeGreaterThan(hits[1]);
  expect(s.falls).toBe(0);
  expect(R.points(s)).toBe(1000);
  const retry=R.start(19,true);
  expect(retry.hits).toEqual([true,false,false]);
  expect(retry.engineSpeed).toBe(2/3);
  expect(retry.chain).toBe(0);
  expect(R.points(play(19,brakeRoute,true).s)).toBe(850);
});

test('landing on the last brake or station before the others cannot finish the tour',()=>{
  const s=R.start(19), t=R.tracks[19];
  const p=t.platforms[3];
  Object.assign(s,{x:p.x+p.w/2,y:p.y-1,vy:180,ground:-1});
  R.step(s,{roll:true});
  expect(s.hits).toEqual([false,false,false]);
  expect(s.engineSpeed).toBe(1);
  const goal=t.platforms.at(-1);
  Object.assign(s,{x:goal.x+100,y:goal.y-1,vy:180,ground:-1});
  R.step(s,{roll:true});
  expect(s.events.map(e=>e.kind)).toContain('brakeMiss');
  expect(s.done).toBe(false);
});

test('old journals can finish the full campaign and retain all toys and best scores across replays',()=>{
  const book=R.journal({index:17,cards:Array(18).fill({best:1000})});
  expect(book.cards.slice(18).map(c=>c.best)).toEqual([0,0]);
  book.index=18;R.file(book,play(18,boilerRoute).s);
  book.index=19;R.file(book,play(19,brakeRoute).s);
  const complete=R.journal(JSON.parse(JSON.stringify(book)));
  expect(complete.cards).toHaveLength(20);
  expect(complete.cards.every(c=>c.toy&&c.chain)).toBe(true);
  expect(R.total(complete)).toBe(20000);
  R.file(complete,play(19,brakeRoute,true).s);
  expect(R.total(complete)).toBe(20000);
});


test('both finale toys can be left behind without blocking the required route',()=>{
  let afterVent=0;
  const boiler=play(18,s=>{
    if(!s.hits[2])return boilerRoute(s);
    afterVent++;
    return {roll:afterVent<=20||afterVent>32,right:afterVent>32};
  });
  const brakes=play(19,s=>{
    const keys=brakeRoute(s);
    return {...keys,jump:keys.jump||s.ground===3&&s.x>=1250};
  });
  for(const run of [boiler,brakes]){
    expect(run.s.falls).toBe(0);
    expect(run.s.toy).toBe(false);
    expect(R.points(run.s)).toBe(750);
  }
});

// Full-input witnesses for the optional aerial routes. A delay is measured
// from the catch, in simulation steps, independent of the display rate.
function flyingLine(index,delay) {
  const early={6:265,8:150,10:260,13:225}[index];
  const routes=[route1,route2,loft(),drums(),washout(),chase(),green(1090),
    green(495,1050,1760),honeyCourse(),green(925,1765),green(1675),green(920,1870),
    s=>crossHooks(s),pastGust,green(495,1755),green(615,1635,2470),green(665,1735),
    snowRoute(),boilerRoute,brakeRoute];
  let air=0;
  return s=>{
    const keys=routes[index](s);
    if(index===2 && s.x>1720)keys.jump=false; // lift the last held Jump before the aerial tap
    if(early && s.x>=early && s.x<early+16)keys.jump=true;
    if(index===4 && s.hits[0] && s.x>=1110 && s.x<1215)keys.roll=false;
    if(s.wing && air++===delay)keys.jump=true;
    return keys;
  };
}
test.each(R.tracks.map((t,i)=>[i,t.name]))('tickets, toy and chain in one pass on %i %s',(i)=>{
  for(const delay of [16,21,24]){
    const {s,events}=play(i,flyingLine(i,delay));
    expect(events.filter(kind=>kind==='wing')).toHaveLength(1);
    expect(events.filter(kind=>kind==='ticket')).toHaveLength(3);
    expect(s.tickets).toBe(7);
    expect(s.falls).toBe(0);
    expect(R.points(s)).toBe(1000);
  }
});
test('a held jump cannot spend the ticket and an expired ticket cannot grant another jump',()=>{
  const {s,events}=play(1,s=>({roll:true,jump:s.x>=505}),false,258);
  expect(events).toContain('ticket');
  expect(events).not.toContain('wing');
  expect(s.wing).toBe(false);
  expect(s.ground).toBe(1);
});
test('timer starts on input, a ghost interpolates the recorded run, partial attempts never replace it',()=>{
  const state=R.start();
  for(let i=0;i<100;i++)R.step(state,{});
  expect(state.ticks).toBe(0);
  expect(state.trail).toHaveLength(0);
  const book=R.journal(), first=play(0,flyingLine(0,21)).s;
  R.file(book,first);
  const run=book.runs[0];
  expect(run.best).toBe(first.ticks);
  expect(run.stamp).toBe(true);
  expect(run.split).toBeGreaterThan(0);
  expect(R.ghostAt(run,4).x).toBe((run.trail[0][0]+run.trail[1][0])/2);
  expect(R.ghostAt(run,run.best+1)).toBeNull();
  const reload=R.journal(JSON.parse(JSON.stringify(book)));
  expect(reload.runs).toEqual(book.runs);
  R.file(reload,play(0,route1,true).s);
  expect(reload.runs[0]).toEqual(run);
  expect(R.total(reload)).toBe(1000);
  expect(R.journal({cards:book.cards,runs:[{...run,trail:[[1,2,3]]}]}).runs[0].trail).toEqual([]);
  expect(R.journal({runs:book.runs}).runs[0].best).toBe(0);
});
test('a fall preserves a completed strip but clears a partial strip and disqualifies the time',()=>{
  for(const delay of [null,21]){
    const control=delay===null?route2:flyingLine(1,delay);
    const {s}=play(1,s=>s.checkpoint?{roll:true}:control(s),false,565);
    expect(s.falls).toBeGreaterThan(0);
    expect(s.tickets).toBe(delay===null?0:7);
    expect(s.wing).toBe(false);
    const b=R.journal({index:1,cards:[{best:600}]});
    for(let j=0;j<800 && !s.done;j++)R.step(s,route2(s));
    expect(s.done).toBe(true);
    R.file(b,s);
    expect(b.runs[1].best).toBe(0);
    expect(b.runs[1].stamp).toBe(delay!==null);
  }
});
test('the optional jump light is off until the nose of a gold strip, then yields to the main route',()=>{
  for(const [i,t] of R.tracks.entries()){
    if(!t.gold)continue;
    const s=R.start(i);
    s.x=t.gold[0]-1;
    expect(R.signal(s).action).toBe('');
    s.x++;
    expect(R.signal(s)).toMatchObject({action:'jump',bonus:true});
    expect(R.signal(s,true)).toMatchObject({action:'',bonus:false});
    s.x=t.gold[1];
    expect(R.signal(s).bonus).toBe(false);
  }
});
test('a tap just before the winged ticket fires exactly once and cannot redirect a dive',()=>{
  for(const dive of [false,true]){
    const s=R.start(1),[x,y]=R.tracks[1].tickets[0];
    Object.assign(s,{x:x-53,y:y+25,vx:460,ground:-1,rollHeld:true});
    const flight=[];
    for(let j=0;j<12;j++){
      R.step(s,{jump:j===0,roll:!dive||j!==1});
      flight.push(...s.events.map(e=>e.kind));
    }
    expect(flight.filter(k=>k==='wing')).toHaveLength(dive?0:1);
    expect(flight).toContain('ticket');
    expect(s.wing).toBe(false);
    expect(s.dive).toBe(dive);
  }
});
test('the wing cue asks for release before lighting a fresh jump',()=>{
  const s=R.start(1);
  for(let k=0;k<220&&!s.wing;k++)R.step(s,{roll:true,jump:s.x>=505});
  expect(s.wing).toBe(true);
  expect(R.signal(s)).toEqual({text:'Let go of Jump · Tap again!',action:'',bonus:true});
  R.step(s,{roll:true});
  expect(R.signal(s)).toMatchObject({action:'jump',bonus:true});
  R.step(s,{roll:true,jump:true});
  expect(s.events.map(e=>e.kind)).toContain('wing');
  expect(R.signal(s).bonus).toBe(false);
});
test('the wing changes only lift and cannot steer Pip or collect tickets at a distance',()=>{
  const make=()=>{
    const s=R.start(0);
    for(let tick=0;tick<400&&!s.wing;tick++)R.step(s,{roll:true});
    expect(s.wing).toBe(true);
    return s;
  };
  const high=make(),low=make();
  R.step(high,{roll:true,jump:true});R.step(low,{roll:true});
  expect(high.vx).toBe(low.vx);
  expect(high.x).toBe(low.x);
  expect(high.vy).toBeLessThan(low.vy);
  expect(high.tickets).toBe(1);
  for(let tick=0;tick<22;tick++){
    R.step(high,{left:true});R.step(low,{left:true});
    expect(high.x).toBe(low.x);
  }
  for(let tick=0;tick<80;tick++)R.step(high,{left:true});
  expect(high.tickets).not.toBe(7);
});
test('the steam carries the first two tickets and catches at their displayed heights',()=>{
  const t=R.tracks[18],vent=t.platforms[t.ticketVent];
  const base=JSON.stringify(t.tickets);
  for(const sign of [1,-1]){
    const s=R.start(18,true);
    s.time=Math.PI*(sign===1?.5:1.5)/vent.rate;
    const line=R.ticketLine(t,s);
    expect(line[0][1]).toBeCloseTo(t.tickets[0][1]+sign*1.5*vent.lift);
    expect(line[1][1]).toBeCloseTo(t.tickets[1][1]+sign*.5*vent.lift);
    expect(line[2]).toEqual(t.tickets[2]);
    // Stand 35 units towards the displaced edge, beyond a static pickup.
    Object.assign(s,{x:line[0][0],y:line[0][1]+25+sign*35,ground:-1});
    R.step(s,{});
    expect(s.tickets).toBe(1);
    const event=s.events.find(e=>e.kind==='ticket');
    expect(event.y).toBeCloseTo(R.ticketLine(t,s)[0][1]);
  }
  expect(JSON.stringify(t.tickets)).toBe(base);
});
test('Cinder floats on the second vent and the rescue uses the displayed center',()=>{
  const t=R.tracks[18],vent=t.platforms[t.toyVent];
  const base=t.pickup.slice();
  for(const sign of [1,-1]){
    const s=R.start(18,true);
    s.time=(Math.PI*(sign===1?.5:1.5)-vent.phase)/vent.rate;
    const [x,y]=R.toyPosition(t,s);
    expect(x).toBe(base[0]);
    expect(y).toBeCloseTo(base[1]+sign*1.25*vent.lift);
    // A static pickup would fail the first catch and award the second.
    for(const [delta,found] of [[36,true],[-48,false]]){
      const run=R.start(18,true);
      Object.assign(run,{time:s.time,x,y:y+25+sign*delta,ground:-1});
      R.step(run,{});
      expect(run.toy).toBe(found);
    }
  }
  expect(t.pickup).toEqual(base);
  for(const other of R.tracks.filter(track=>track!==t)){
    expect(R.toyPosition(other,{time:2})).toBe(other.pickup);
  }
});
test('edge grace preserves a bucket takeoff for breaking the skylight',()=>{
  const s=R.start(7),bucket=R.tracks[7].platforms[1];
  Object.assign(s,{x:bucket.x+bucket.w-1,y:bucket.y,ground:1,rollHeld:true,vx:460});
  R.step(s,{roll:true});
  expect(s.ground).toBe(-1);
  R.step(s,{roll:true,jump:true});
  expect(s.bucketJump).toBe(true);
  for(let i=0;i<40;i++)R.step(s,{roll:true});
  expect(s.hits[2]).toBe(true);
});
test('a rider at the front of the sled is told to jump after steering, before overshooting Flurry',()=>{
  const s=R.start(17),t=R.tracks[17];
  Object.assign(s,{ground:t.sled.on,sledX:t.sled.jumpX-43,x:t.sled.frontJump});
  expect(R.signal(s).action).toBe('right');
  s.sledSteer=1;s.sledFork=true;
  expect(R.signal(s).action).toBe('jump');
  s.x-=50;
  expect(R.signal(s).action).toBe('');
  s.sledX=t.sled.jumpX;
  expect(R.signal(s).action).toBe('jump');
});
test('an older book gets safe defaults while valid pace and personal preferences round trip',()=>{
  const old=R.journal({cards:[{best:850}],speed:0,through:1,showGhost:'yes'});
  expect(old).toMatchObject({speed:100,through:false,showGhost:false});
  expect(old.runs[0]).toEqual({stamp:false,best:0,split:0,trail:[]});
  for(const speed of [50,75,100]){
    const loaded=R.journal({...old,speed,through:true,showGhost:true});
    expect(loaded).toMatchObject({speed,through:true,showGhost:true});
    expect(R.total(loaded)).toBe(850);
  }
});

function artwork(createImageBitmap,preview=false){
  const root=path.join(__dirname,'../rattletrap-express');
  const window={RX:{tracks:R.tracks}};
  const document={getElementById:id=>preview&&id==='departure'?{}:null};
  const requested=[];
  class Image {
    addEventListener(event,fn){if(event==='load')this.listener=fn;}
    set src(relative){
      requested.push(relative);
      this.complete=fs.existsSync(path.join(root,relative));
      this.naturalWidth=this.complete?1:0;
      if(this.complete){this.listener?.();this.onload?.();}
      else this.onerror?.();
    }
  }
  vm.runInNewContext(fs.readFileSync(path.join(root,'assets/js/illustration.js'),'utf8'),
    {window,document,Image,createImageBitmap});
  return {gallery:window.RX.gallery,requested};
}
test('each panorama and required sprite sheet resolves locally and scenes outside the current region can be revisited',()=>{
  const {gallery,requested}=artwork();
  expect(new Set(gallery.scenes).size).toBe(R.tracks.length);
  for(const i of [...R.tracks.keys(),0]){
    gallery.prepare(i);
    gallery.approach(i);
    expect(gallery.ready(gallery.scenes[i])).toBeTruthy();
  }
  for(const src of requested)expect(fs.existsSync(path.join(__dirname,'../rattletrap-express',src))).toBe(true);
  expect(requested.filter(name=>name.endsWith('/crossings.webp'))).toHaveLength(1);
  expect(requested.filter(name=>name.endsWith('/suspension.webp'))).toHaveLength(1);
  expect(requested).not.toContain('assets/art/departure.webp');
  expect(gallery.ready('unavailable')).toBeNull();
});
test('the opening sheet starts first and the full-size and reunion paintings replace their images when decoded',async()=>{
  const bitmap=jest.fn(img=>Promise.resolve({source:img}));
  const {gallery,requested}=artwork(bitmap,true);
  gallery.prepare(0);
  expect(requested[0]).toBe('assets/art/departure.webp');
  expect(requested).toContain('assets/art/crossing.webp');
  expect(requested).not.toContain('assets/art/crossings.webp');
  expect(requested).not.toContain('assets/art/suspension.webp');
  const pip=gallery.ready('pip',true);
  await Promise.resolve();
  expect(gallery.ready('pip').source).toBe(pip);
  for(const [stage,name] of [[3,'postcards'],[4,'crossings'],[10,'suspension'],[19,'arrival']]){
    gallery.prepare(stage);
    expect(requested).toContain('assets/art/'+name+'.webp');
    const source=gallery.ready(name);
    await Promise.resolve();
    expect(gallery.ready(name).source).toBe(source);
  }
});
test('drawing a sign can use the image immediately and survives a rejected bitmap decode',async()=>{
  for(const ok of [true,false]){
    const texture={};
    const {gallery}=artwork(()=>ok?Promise.resolve(texture):Promise.reject(Error('unsupported bitmap')));
    const ctx={drawImage:jest.fn()};
    const source=gallery.ready('hardware');
    expect(gallery.sprite(ctx,'greenPlate',3,4,105,34)).toBe(true);
    expect(ctx.drawImage.mock.calls[0][0]).toBe(source);
    await Promise.resolve();
    gallery.sprite(ctx,'greenPlate',3,4,105,34);
    expect(ctx.drawImage.mock.calls[1][0]).toBe(ok?texture:source);
    expect(ctx.drawImage.mock.calls[1].slice(-4)).toEqual([3,4,105,34]);
  }
});

test('an airborne shadow follows the real train and skips opened floors and locked roofs',()=>{
  const hay=R.start(2);
  Object.assign(hay,{x:900,y:180,ground:-1});
  expect(R.below(hay)).toMatchObject({i:0,y:245});
  hay.hits[1]=true;
  expect(R.below(hay)).toMatchObject({i:1,y:452});
  hay.x=1500;
  expect(R.below(hay).i).toBe(1);
  hay.kickUnlocked=true;
  expect(R.below(hay).i).toBe(2);
  hay.y=267;
  expect(R.below(hay).i).toBe(1);
  const cars=R.start(1), coach=R.tracks[1].platforms[1];
  for(let j=1;j<19;j++){
    cars.time=j*.23;cars.y=113;cars.ground=-1;
    const left=R.left(coach,cars.time,cars);
    cars.x=left-1;expect(R.below(cars)).toBe(null);
    cars.x=left+1;expect(R.below(cars).i).toBe(1);
  }
});
test('foot shadows vanish as supports drop out and never change the run',()=>{
  const bridge=R.start(14);
  bridge.y=270;
  bridge.crumbleAt[0]=.2;
  expect(R.below(bridge).i).toBe(0);
  bridge.time=.2;
  expect(R.below(bridge)).toBe(null);
  const sled=R.start(17);
  Object.assign(sled,{x:1022,y:256});
  expect(R.below(sled).i).toBe(1);
  sled.x=sled.sledX=R.tracks[17].sled.endX;
  expect(R.below(sled)).toBe(null);
  const rider=R.start(0), control=R.start(0);
  for(let i=0;i<1000&&!control.done;i++){
    R.below(rider);
    R.step(rider,route1(rider));R.step(control,route1(control));
  }
  expect(rider).toEqual(control);
  expect(R.points(rider)).toBe(1000);
});
test('signs beside the rider are available on old saves and can be switched off',()=>{
  expect(R.journal().signals).toBe(true);
  expect(R.journal({signals:false}).signals).toBe(false);
  expect(R.journal({signals:0}).signals).toBe(true);
});
