const fs=require('node:fs');
const path=require('node:path');
const T=require('../ricochet-reef/assets/js/table.js');
const {levels,regions}=require('../ricochet-reef/assets/js/reefs.js');

// A real shot sequence per reef. Angles are degrees, times are 120 Hz ticks.
// -1 leaves the puff to the end of the shot. No state edits or extra shots.
const runs=[
  {shots:[[197.5,170]], score:5800},
  {shots:[[185.5,140],[298.5,-1]], score:6950},
  {shots:[[-15.5,-1],[137.5,-1]], score:6475},
  {shots:[[238.5,185],[290,-1]], score:7200},
  {shots:[[-22.5,65],[24,155]], score:8025},
  {shots:[[71,-1]], score:9300},
  {shots:[[28,125],[95.5,-1]], score:8575},
  {shots:[[298,-1],[156,35]], score:8050},
  {shots:[[-114.5,-1],[292.5,95]], score:10300},
  {shots:[[-24,215],[150,170]], score:11275},
  {shots:[[24,65]], score:8200},
  {shots:[[116.5,230],[52.5,185],[154,200]], score:8925},
  {shots:[[-143,20]], score:11550},
  {shots:[[49,-1],[8,-1],[-154.5,-1]], score:11650},
  {shots:[[9.5,50],[155.5,95],[191,-1],[45,185]], score:12875}
];
function shoot(s,degrees,when=-1) {
  expect(T.fire(s,degrees*Math.PI/180)).toBe(true);
  while(s.phase==='swim'){
    if (s.tick===when) expect(T.burst(s)).toBe(true);
    T.tick(s);
    if (s.tick>500) throw Error('Shot did not settle');
  }
}
test.each(levels.map((level,i)=>[level.name,i]))('%s has a clear with the starfish',(_,i)=>{
  const s=T.make(levels[i]);
  for (const [angle,tick] of runs[i].shots) shoot(s,angle,tick);
  expect(s.phase).toBe('clear');
  expect(s.star).toBe(true);
  expect(s.score).toBe(runs[i].score);
  expect(s.saved).toBe(s.fish);
  expect(s.bonus).toBe(s.shots*300);
  expect(s.items.some(o=>!o.gone && o.kind==='king')).toBe(false);
  expect(T.fire(s,0)).toBe(false);
  expect(T.burst(s)).toBe(false);
});
test('all aim lines match actual resting positions and the guide leaves no side effects',()=>{
  for (const l of levels){
    for (let i=0;i<32;i++){
      const s=T.make(l),a=i*Math.PI/16;
      const before=JSON.stringify(s);
      const path=T.predict(s,a);
      expect(JSON.stringify(s)).toBe(before);
      T.fire(s,a);
      while(s.phase==='swim') T.tick(s);
      expect(path.at(-1)).toEqual({x:s.x,y:s.y,jump:expect.any(Boolean),stop:s.stung});
      expect(s.mult).toBeLessThanOrEqual(6);
      expect(s.tick).toBeLessThan(500);
      expect(s.x).toBeGreaterThanOrEqual(T.R);
      expect(s.x).toBeLessThanOrEqual(T.W-T.R);
      expect(s.y).toBeGreaterThanOrEqual(T.R);
      expect(s.y).toBeLessThanOrEqual(T.H-T.R);
    }
  }
});
test('there is one burst per launch. A well timed burst frees the entire second school',()=>{
  const s=T.make(levels[1]);
  expect(T.burst(s)).toBe(false);
  expect(T.fire(s,0)).toBe(true);
  expect(T.fire(s,1)).toBe(false);
  while(s.tick<100) T.tick(s);
  expect(T.burst(s)).toBe(true);
  expect(T.burst(s)).toBe(false);
  while(s.phase==='swim') T.tick(s);
  expect(s.phase).toBe('clear');
  expect(s.shots).toBe(2);
});
test('touching an urchin ends the shot, bursting in time preserves the route',()=>{
  const hit=T.make(levels[3]), dodge=T.make(levels[3]);
  shoot(hit,0);shoot(dodge,0,40);
  expect(hit.stung).toBe(true);
  expect(hit.events.some(e=>e.type==='wave')).toBe(false);
  expect(dodge.events.some(e=>e.kind==='spike' && e.type==='hit')).toBe(true);
  expect(dodge.tick).toBeGreaterThan(hit.tick);
});
test('the reflex window opens only on a collision course within puff reach',()=>{
  const s=T.make(levels[3]);
  T.fire(s,0);
  expect(T.danger(s)).toBe(false);
  while (s.tick<40) T.tick(s);
  expect(T.danger(s)).toBe(true);
  T.burst(s);
  expect(T.danger(s)).toBe(false);
});
test('ice must be hit twice and cannot be cracked again in the same contact',()=>{
  const board={start:[100,300],shots:1,fish:[[100,100]],ice:[[330,300]],star:[700,550]};
  const s=T.make(board);
  T.fire(s,0);
  while(s.tick<50) T.tick(s);
  expect(s.saved).toBe(0);
  expect(s.items[1].kind).toBe('fish');
  T.burst(s);
  expect(s.saved).toBe(1);
  while(s.phase==='swim') T.tick(s);
  expect(s.phase).toBe('empty');
  expect(s.bonus).toBe(0);
  expect(T.fire(s,0)).toBe(false);
});
test('layout, assets and arcade links are consistent',()=>{
  expect(levels.length).toBe(15);
  expect(runs).toHaveLength(levels.length);
  const read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
  const index=read('index.html');
  expect(index).toMatch(/class="game-card" [^>]*data-id="ricochet-reef"/);
  expect(index.match(/class="rate" data-id="ricochet-reef"/g).length).toBeGreaterThanOrEqual(1);
  expect(read('leaderboard.html')).toMatch(/'ricochet-reef': .*url: 'ricochet-reef\/index.html'/);
  for(const file of ['cover','sprites','logo','victory',...regions.flatMap(r=>[r.art,r.art+'-tall'])]){
    expect(fs.statSync(path.resolve(__dirname,'../ricochet-reef/assets/art',file+'.webp')).size).toBeGreaterThan(1000);
  }
  for(const level of levels){
    const s=T.make(level);
    for(const a of s.items) {
      for(const b of s.items.slice(a.id+1)) expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeGreaterThan(a.r+b.r);
    }
  }
});
