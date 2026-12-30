const Neon=require('../neon-brick-breaker/rebound');

function table(level=1,height=600){
  let seed=1234;
  const s=Neon.create(height,()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),level);
  for(const tile of s.bricks)Object.assign(tile,{type:'',shield:false,armored:false});
  Neon.launch(s);
  return s;
}
function strike(s,n=0,changes={}){
  const tile=s.bricks.at(-n-1);
  Object.assign(tile,changes);
  Object.assign(s.balls[0],{x:tile.x,y:tile.y+tile.h/2+s.radius+.2,dx:0,dy:-1});
  Neon.tick(s);
  return tile;
}
function waitWithBall(s,seconds){
  const b=s.balls[0],p=b.pace;
  Object.assign(b,{x:450,y:s.py-75,pace:0});
  for(let i=0;i<Math.ceil(seconds/Neon.step);i++)Neon.tick(s);
  b.pace=p;
}
function strikeGate(s){
  const g=s.gates[0];
  Object.assign(s.balls[0],{x:g.x,y:g.y-g.h/2-s.radius-.02,dx:0,dy:1});
  Neon.tick(s);
}
function drain(s){
  for(const b of s.balls)Object.assign(b,{x:60,y:s.h+s.radius+2,dx:0,dy:1});
  Neon.tick(s);
}

test('the sweep catches a high-speed shot across both faces',()=>{
  const hit=Neon.cast(23,170,0,-404,16,55,15);
  expect(hit.nx).toBe(0);
  expect(hit.ny).toBe(1);
  expect(hit.t).toBeCloseTo(139/404);
  const right=Neon.cast(101,0,-520,0,16,55,15);
  expect(right.nx).toBe(1);
  expect(right.t).toBeCloseTo(30/520);
});
test('corner grazes follow the circle while near misses and separating contacts are free',()=>{
  const hit=Neon.cast(100,27,-100,0,16,55,15);
  expect(hit.ny).toBeCloseTo(.75);
  expect(hit.nx).toBeCloseTo(Math.sqrt(1-.75**2));
  expect(Neon.cast(72,31,-12,-.01,16,55,15)).toBeUndefined();
  expect(Neon.cast(70,0,17,-9,16,55,15)).toBeUndefined();
});
test('armor is a separate impact, never spent again while exiting the brick',()=>{
  const s=table();
  const t=strike(s,2,{shield:true,armored:true});
  expect(s.score).toBe(20);expect(t.shield).toBe(false);
  for(let i=0;i<7;i++)Neon.tick(s);
  expect(t.alive).toBe(true);expect(s.combo).toBe(0);
  strike(s,2);
  expect(t.alive).toBe(false);expect(s.score).toBe(95);
});
test('combo decay cannot steal the last two seconds of a wide paddle',()=>{
  const s=table();
  for(let i=0;i<3;i++)strike(s,i);
  expect(s.buff.getRemainingTime()).toBe(8);
  waitWithBall(s,6.2);
  expect(s.combo).toBe(0);expect(Neon.span(s)).toBeCloseTo(300);
  strike(s,3);
  expect(s.buff.getRemainingTime()).toBeCloseTo(1.8,1);
  waitWithBall(s,2.3);
  expect(Neon.span(s)).toBeCloseTo(200);
});
test('fast breaks light the corners, then a full-width return wall',()=>{
  const s=table();
  for(let i=0;i<5;i++)strike(s,i);
  expect(s.buff.getRemainingTime()).toBe(12);
  expect(Neon.shieldLength(s)).toBe(225);
  for(let i=5;i<10;i++)strike(s,i);
  expect(Neon.shieldLength(s)).toBe(900/2);
  Object.assign(s.balls[0],{x:55,y:s.wallY-s.radius-1,dy:1,dx:0});
  Neon.tick(s);
  expect(s.balls[0].dy).toBeLessThan(0);
  waitWithBall(s,2.1);
  expect(Neon.shieldLength(s)).toBe(0);
});
test('a red hit creates two moving halves and a half grants the magnet',()=>{
  const s=table();
  for(const b of s.bricks.slice(0,7))b.alive=false;
  const before=s.balls[0].pace;
  strikeGate(s);
  expect(s.gates.map(g=>g.dir)).toEqual([-1,1]);
  expect(s.balls[0].pace).toBeCloseTo(before*1.2);
  strikeGate(s);
  expect(s.gates).toHaveLength(1);
  expect(s.magnet).toBe(15);
  Object.assign(s.balls[0],{y:300,x:185,dy:1,dx:0});
  Neon.tick(s);expect(s.balls[0].dx).toBeGreaterThan(0);
  waitWithBall(s,15.01);
  expect(s.magnet).toBe(0);
});
test('green hits only give one life. The last crystal clears even with a moving target left',()=>{
  const s=table();s.gateAge=4.01;
  strikeGate(s);
  expect(s.lives).toBe(4);expect(s.gates).toHaveLength(0);
  const other=table();
  strikeGate(other);
  for(const tile of other.bricks.slice(0,-1))tile.alive=false;
  strike(other);
  expect(other.gates.length).toBe(2);
  expect(other.status).toBe('cleared');
  expect(other.score).toBe(300);
  Neon.launch(other);
  expect([other.level,other.lives,other.score,other.status]).toEqual([2,3,300,'ready']);
});
test('portal exit is in open space, cannot repeatedly trigger, and respects the recovery ramp',()=>{
  const s=table(2);
  const t=strike(s,2,{type:'portal'});
  const b=s.balls[0];
  expect(t.alive).toBe(true);expect(t.type).toBe('');
  expect(s.score).toBe(35);expect(b.dy).toBeLessThan(0);
  expect(b.y-s.radius).toBeGreaterThan(Neon.rack(s));
  expect(Neon.speed(s,b)).toBeCloseTo(480*.9);
  waitWithBall(s,2.51);
  expect(Neon.speed(s,b)).toBeCloseTo(480*.95,0);
  waitWithBall(s,1.52);expect(Neon.speed(s,b)).toBeCloseTo(480);
  strike(s,2);expect(t.alive).toBe(false);
});
test('a portal refuses a reserved space that became occupied by a ball',()=>{
  const s=table(2);
  const b=s.bricks[0];b.type='portal';
  s.bricks[4].alive=false;
  s.teleportIn=.325;
  Neon.tick(s);
  expect(b.next?.cell).toBe(4);
  Object.assign(s.balls[0],{x:b.next.x,y:b.next.y,dx:0,dy:1,pace:0});
  s.teleportIn=.002;
  Neon.tick(s);
  expect(b.cell).toBe(0);expect(b.next).toBe(null);
});
test('the phase timer never creates an overlap while crossing a crystal',()=>{
  const s=table(3);
  const b=s.bricks.at(-1);
  Object.assign(b,{type:'phase',phase:1.499,solid:false});
  Object.assign(s.balls[0],{x:b.x,y:b.y,dy:1,dx:0});
  Neon.tick(s);
  expect(b.solid).toBe(false);
  for(let i=0;i<16;i++)Neon.tick(s);
  expect(b.alive&&b.solid).toBe(true);
});
test('ghost contacts affect the playable width. A reverse changes keyboard and pointer direction',()=>{
  const s=table(3);
  strike(s,0,{type:'ghost'});
  expect(Neon.span(s)).toBe(100);
  strike(s,1,{type:'reverse'});
  Neon.tick(s,{axis:1});expect(s.paddle.x).toBeLessThan(450);
  Neon.tick(s,{x:50});expect(s.paddle.x).toBeGreaterThan(450);
  waitWithBall(s,2.05);expect(s.ghost).toBe(0);
  expect(s.reverse).toBeGreaterThan(0);
  waitWithBall(s,1);expect(s.reverse).toBe(0);
});
test('a bomb releases a multiball neighbor only once and a drain costs one life',()=>{
  const s=table();
  s.rng=()=>.14;
  s.bricks.at(-2).type='multi';
  strike(s,0,{type:'bomb'});
  expect(s.balls).toHaveLength(2);
  expect(s.hits).toBe(4);
  expect(s.score).toBe(125);
  const b=s.balls[1];
  b.y=s.h+45;b.dy=1;Neon.tick(s);
  expect(s.balls).toHaveLength(1);expect(s.lives).toBe(3);
  drain(s);expect(s.status).toBe('ready');expect(s.lives).toBe(2);
  expect(s.hits).toBe(4);expect(s.buff.isActive()).toBe(false);
  Neon.launch(s);drain(s);Neon.launch(s);drain(s);
  expect(s.status).toBe('over');
});
test('a life or level awaits a real serve without advancing the game clocks',()=>{
  const s=Neon.create();
  for(let i=0;i<450;i++)Neon.tick(s,{axis:1});
  expect(s.time).toBe(0);expect(s.clock).toBe(0);expect(s.gateAge).toBe(0);
  expect(s.balls[0].x).toBe(s.paddle.x);expect(s.balls[0].x).toBe(800);
  Neon.launch(s);Neon.tick(s);expect(s.time).toBeGreaterThan(0);
});
test('rotation preserves the ball relative to both rack and paddle, and leaves a fair return',()=>{
  const s=table(8);
  const b=s.balls[0];
  const y=g=>Neon.rack(g)+(g.py-g.radius-Neon.rack(g))*.85;
  Object.assign(b,{x:450,y:y(s),dy:1,dx:0});
  Neon.resize(s,1550);
  expect(b.y).toBeCloseTo(y(s));expect(s.paddle.width).toBeCloseTo(220);
  Neon.resize(s,600);expect(b.y).toBeCloseTo(y(s));
  for(let i=0;i<10;i++)Neon.tick(s);
  expect(b.dy).toBeLessThan(0);
});
test('late racks keep collision space and use all seals without stacking them',()=>{
  for(let level=19;level<=25;level++){
    const s=Neon.create(600,()=>.31,level);
    const types=new Set(s.bricks.map(t=>t.type));
    expect(types.size).toBeGreaterThanOrEqual(7);
    expect(s.bricks.length).toBe((4+(level-1)%4)*7);
    for(const h of [600,710,1200,1650]){
      Neon.resize(s,h);
      s.pulse=1.5;
      for(const tile of s.bricks)expect(Neon.wall(s,tile.y)).toBe(0);
      expect(Neon.rack(s)+2*s.radius+50).toBeLessThan(s.py);
    }
  }
});
