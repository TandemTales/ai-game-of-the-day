const fs = require('fs');
const path = require('path');
const vm = require('vm');
function load() {
  const window = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../tidelock/assets/js/logic.js'), 'utf8'), { window, Math, Number, Array });
  return window.TL.Logic;
}
function walk(L, s, dx, dy, n) { for (let i = 0; i < n; i++) L.move(s, dx, dy); }
function park(s, x = 28, y = 12) { s.enemies.forEach(e => { e.x = x; e.y = y; e.vx = 0; e.vy = 0; }); }
function split(L, s, x) {
  walk(L, s, 0, -1, s.player.y);
  walk(L, s, Math.sign(x - s.player.x), 0, Math.abs(x - s.player.x));
  walk(L, s, 0, 1, L.H - 1);
}
test('seeded charts and live simulation are reproducible', () => {
  const L = load(), a = L.newGame(23), b = L.newGame(23);
  for (let i = 0; i < 200; i++) { L.tick(a, 0.02); L.tick(b, 0.02); }
  expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  expect(JSON.stringify(a.enemies)).not.toBe(JSON.stringify(L.newGame(24).enemies));
});
test('safe boundaries constrain movement and invalid diagonal input', () => {
  const L = load(), s = L.newGame();
  expect(L.move(s, -1, 0)).toBe(false); expect(L.move(s, 1, 1)).toBe(false);
  walk(L, s, 0, -1, 100); expect(s.player).toEqual({ x: 0, y: 0 }); expect(s.trail).toHaveLength(0);
});
test('reconnection fills only storm-free water and rescues buoys exactly once', () => {
  const L = load(), s = L.newGame(); park(s); split(L, s, 12);
  expect(s.cells[L.index(7, 6)]).toBe(1); expect(s.cells[L.index(28, 12)]).toBe(0);
  expect(s.rescued).toBe(2); expect(s.charges).toBe(3); expect(s.trail).toHaveLength(0);
  expect(s.ratio).toBeCloseTo(12 / 31); expect(s.score).toBe(12 * 23 * 10 + 500);
  const score = s.score; walk(L, s, -1, 0, 5); expect(s.score).toBe(score);
});
test('flood fill preserves both regions when storms occupy both sides', () => {
  const L = load(), s = L.newGame(); s.enemies = [{ x: 5, y: 5, vx: 0, vy: 0 }, { x: 27, y: 17, vx: 0, vy: 0 }];
  split(L, s, 16); expect(s.cells[L.index(5, 5)]).toBe(0); expect(s.cells[L.index(27, 17)]).toBe(0);
  expect(s.ratio).toBeCloseTo(1 / 31);
});
test('cable can retract, while crossing itself loses a cable and respawns safely', () => {
  const L = load(), s = L.newGame(); park(s);
  walk(L, s, 1, 0, 3); L.move(s, -1, 0); expect(s.trail).toHaveLength(2);
  L.move(s, 0, 1); L.move(s, 1, 0); L.move(s, 0, -1); L.move(s, -1, 0);
  expect(s.lives).toBe(2); expect(s.trail).toHaveLength(0); expect(s.player).toEqual({ x: 0, y: 12 });
});
test('a live storm cuts exposed cable, never claimed land', () => {
  const L = load(), s = L.newGame(); park(s);
  walk(L, s, 1, 0, 5); Object.assign(s.enemies[0], { x: 3, y: 12 }); L.tick(s, 0.02);
  expect(s.lives).toBe(2); expect(s.trail).toHaveLength(0);
  for (let i = 0; i < 60; i++) L.tick(s, 0.02);
  expect(s.lives).toBe(2);
});
test('pulse consumes a charge, freezes motion and expires while clock continues', () => {
  const L = load(), s = L.newGame(), before = JSON.stringify(s.enemies);
  expect(L.pulse(s)).toBe(true); expect(L.pulse(s)).toBe(false);
  for (let i = 0; i < 50; i++) L.tick(s, 0.02);
  expect(JSON.stringify(s.enemies)).toBe(before); expect(s.time).toBeCloseTo(89);
  for (let i = 0; i < 100; i++) L.tick(s, 0.02);
  expect(s.freeze).toBe(0); expect(s.charges).toBe(0); expect(JSON.stringify(s.enemies)).not.toBe(before);
});
test('all five charts have a legal capture path; score carries into final victory', () => {
  const L = load(), s = L.newGame(); let score = 0;
  for (let stage = 0; stage < 5; stage++) {
    park(s); split(L, s, 22); expect(s.clear).toBe(true); expect(s.ratio).toBeGreaterThanOrEqual(0.6);
    expect(s.score).toBeGreaterThan(score); score = s.score;
    if (stage < 4) { expect(L.next(s)).toBe(true); expect(s.stage).toBe(stage + 1); expect(s.ratio).toBe(0); }
  }
  expect(s.over).toBe(true); expect(s.won).toBe(true); expect(L.next(s)).toBe(false);
  const frozen = JSON.stringify(s); L.move(s, 1, 0); L.tick(s, 0.05); expect(JSON.stringify(s)).toBe(frozen);
});
test('timer loss and zero cables end play; fresh run resets all progress', () => {
  const L = load(), s = L.newGame(); s.time = 0.01; L.tick(s, 0.02);
  expect(s.over).toBe(true); expect(s.won).toBe(false);
  const b = L.newGame(); park(b, 1, 12); b.lives = 1; L.move(b, 1, 0);
  expect(b.over).toBe(true); expect(b.lives).toBe(0);
  expect(L.newGame().score).toBe(0); expect(L.newGame().charges).toBe(1);
});
test('storms stay out of claimed cells during long seeded runs', () => {
  const L = load();
  for (let seed = 1; seed <= 8; seed++) {
    const s = L.newGame(seed); park(s); split(L, s, 12);
    s.enemies.forEach(e => { e.vx = -3.7; e.vy = 2.9; });
    for (let i = 0; i < 1500; i++) {
      L.tick(s, 0.05); s.enemies.forEach(e => expect(s.cells[L.index(Math.round(e.x), Math.round(e.y))]).toBe(0));
    }
  }
});

test('fractional, nonnumeric and simultaneous directions never split a tile', () => {
  const L = load(), s = L.newGame(), original = JSON.stringify(s);
  for (const pair of [[.5,.5],[.75,-.25],['1',0],[1,undefined],[0,'-1'],[NaN,0],[0,0]])
    expect(L.move(s, ...pair)).toBe(false);
  expect(JSON.stringify(s)).toBe(original);
});

test('completely reeling in a cable earns no tiles, rescues or points', () => {
  const L = load(), s = L.newGame(); park(s);
  for (const distance of [1, 8, 16]) {
    walk(L,s,1,0,distance); walk(L,s,-1,0,distance);
    expect(s.trail).toHaveLength(0); expect(s.ratio).toBe(0); expect(s.score).toBe(0);
    expect(s.player).toEqual(s.anchor); expect(s.lives).toBe(3);
  }
});

test('a protected launch cannot make a storm disappear inside a short loop', () => {
  const L = load(), s = L.newGame(), e = s.enemies[0]; park(s,1);
  L.move(s,1,0);
  expect(s.lives).toBe(2); expect(s.invulnerable).toBeGreaterThan(0);
  Object.assign(e, { x: 1.91, vx: -4.2 });
  L.move(s,1,0); expect(s.trail).toHaveLength(1);
  L.tick(s,.05);
  expect(s.player).toEqual(s.anchor); expect(s.trail).toHaveLength(0);
  expect(s.lives).toBe(2); expect(s.event).toBe('reel');
  L.move(s,0,1); L.move(s,-1,0);
  expect(s.cells[L.index(Math.round(e.x),12)]).toBe(0); expect(s.clear).toBe(false);
  expect(s.ratio).toBe(0); expect(s.score).toBe(0);
});

test('closing and opening both check contact while a squall is frozen', () => {
  const L = load(), s = L.newGame(); park(s,1.6);
  L.pulse(s); expect(L.move(s,1,0)).toBe(false); expect(s.lives).toBe(2);
  park(s); L.move(s,1,0); L.move(s,0,1); park(s,1,12);
  expect(L.move(s,-1,0)).toBe(false);
  expect(s.ratio).toBe(0); expect(s.lives).toBe(2); expect(s.trail).toHaveLength(0);
});

test('the latest claim includes all the buoys and the exact passage bonus', () => {
  const L = load(), s = L.newGame(); park(s); split(L,s,12);
  expect(s.last).toContain('+' + s.score);
  expect(s.claim).toEqual({ cells: 276, points: 3260, rescued: 2, bonus: 0 });
  const before = s.score;
  split(L,s,22);
  expect(s.claim.bonus).toBe(2300);
  expect(s.score).toBe(before + s.claim.points + s.claim.bonus);
  L.next(s); expect(s.claim).toBeNull();
});

test('all charts have independent stations and distinct open storm sectors', () => {
  const L = load(), s = L.newGame(), seen = new Set();
  for (let j = 0; j < 5; j++) {
    seen.add(JSON.stringify(s.buoys));
    for (const b of s.buoys) {
      expect(s.cells[L.index(b.x,b.y)]).toBe(0);
      expect(s.enemies.every(e => Math.hypot(e.x-b.x,e.y-b.y) > .8)).toBe(true);
    }
    if (j > 1) expect(new Set(s.enemies.map(e => e.x < 16)).size).toBe(2);
    park(s); split(L,s,22); L.next(s);
  }
  expect(seen.size).toBe(5);
});
test('practice replays the seeded voyage without advancing beyond the chosen chart', () => {
  const L=load();
  for (const seed of [0, 731, 1201, 0xffffffff]) {
    const voyage=L.newGame(seed);
    for (let i=0; i<L.charts.length; i++) {
      const s=L.practice(i,seed);
      expect(s.practice).toBe(true);
      expect(s.enemies).toEqual(voyage.enemies);
      expect(s.buoys).toEqual(voyage.buoys);
      expect(s.cells).toEqual(voyage.cells);
      expect([s.stage,s.charges,s.lives,s.time,s.score,s.rescued]).toEqual([i,1,3,90,0,0]);
      park(s); split(L,s,22);
      expect(s.clear).toBe(true);
      expect(L.next(s)).toBe(false);
      park(voyage); split(L,voyage,22);
      expect(L.next(voyage)).toBe(i<L.charts.length-1);
    }
  }
  for(const invalid of [-1, 5, 20, .5, null, true, undefined, NaN, '1'])
    expect(L.practice(invalid)).toBeNull();
});

test('a frame straddling the end of a pulse advances only the unfrozen fraction', () => {
  const L=load(),s=L.newGame(),e=s.enemies[0];
  const {x,y,vx,vy}=e;
  L.pulse(s);
  for(let i=0;i<49;i++)L.tick(s,.05);
  L.tick(s,.037);
  expect(s.freeze).toBeCloseTo(.013,9);
  expect(e.x).toBeCloseTo(x,9);
  L.tick(s,.041);
  expect(e.x).toBeCloseTo(x+vx*.028,9);
  expect(e.y).toBeCloseTo(y+vy*.028,9);
  expect(s.freeze).toBe(0);
  expect(s.time).toBeCloseTo(87.472,9);
  for(const dt of [-1,0,NaN,Infinity])L.tick(s,dt);
  expect(s.time).toBeCloseTo(87.472,9);
});
test.each([1/60,1/30,.03937])('two real crossings per chart win without parking any storms at step %p', dt => {
  const L=load(),s=L.newGame();
  function wait(seconds) {
    while(seconds>1e-8){ L.tick(s,Math.min(seconds,dt)); seconds-=dt; }
  }
  function leg(dx,dy,steps,gap=.235) {
    for(let i=0;i<steps;i++) {
      if(i)wait(.085);
      expect(L.move(s,dx,dy)).toBe(true);
    }
    wait(gap);
  }
  // Move along the top shore, run down a cable, slide along the
  // opposite shore and sail back up. The last two charts need a lull.
  const plans=[[8,21,0],[6,17,0],[22,9,0,2.25],[6,19,5.75],[8,19,10.5]];
  let expected=0,totalSaved=0;
  for(const [stage,[out,back,lull,first=0]] of plans.entries()) {
    expect(s.stage).toBe(stage);
    expect(s.enemies).toEqual(L.practice(stage).enemies);
    leg(0,-1,12,.22);
    for(const [target,delay,dy] of [[out,first,1],[back,lull,-1]]) {
      wait(delay);
      leg(Math.sign(target-s.player.x),0,Math.abs(target-s.player.x));
      expect(L.pulse(s)).toBe(true);
      wait(.081);
      leg(0,dy,24);
      expect(s.trail).toHaveLength(0);
      expect(s.lives).toBe(3);
      expect(s.clear).toBe(dy<0);
      const {points,cells,rescued,bonus}=s.claim;
      expect(points).toBe(cells*10+rescued*250);
      expect(bonus).toBe(s.clear?Math.ceil(s.time)*20+500*(stage+1):0);
      expected+=points+bonus;totalSaved+=rescued;
      expect(s.score).toBe(expected);expect(s.rescued).toBe(totalSaved);
      for(const e of s.enemies)expect(s.cells[L.index(Math.round(e.x),Math.round(e.y))]).toBe(0);
    }
    expect(s.ratio).toBeGreaterThanOrEqual(.6);
    expect(L.next(s)).toBe(stage<4);
  }
  expect(s.won).toBe(true);
  expect(s.over).toBe(true);
});
test('the tear follows the severed square, even when it is behind the pilot', () => {
  const L=load(),s=L.newGame();
  park(s);walk(L,s,1,0,11);
  L.move(s,0,-1);
  park(s,3,12);L.tick(s,.02);
  expect([s.fault.x,s.fault.y]).toEqual([3,12]);
  expect(s.fault.line).toHaveLength(13);
  expect(s.fault.line[0]).toEqual({x:0,y:12});
  expect(s.fault.line.at(-1)).toEqual({x:11,y:11});
  expect(s.player).toEqual(s.anchor);
  park(s);
  walk(L,s,1,0,4);
  L.move(s,0,-1);L.move(s,-1,0);L.move(s,0,1);
  expect(s.event).toBe('reel');
  expect([s.fault.x,s.fault.y]).toEqual([3,12]);
  expect(s.fault.line).toHaveLength(7);
  expect(s.lives).toBe(2);
  split(L,s,22);
  L.next(s);
  expect(s.fault).toBeNull();
});
