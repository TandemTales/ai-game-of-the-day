const fs = require('fs');
const vm = require('vm');
const path = require('path');

function logic() {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'pulse-loom', 'assets', 'js', 'logic.js'), 'utf8'), context);
  return context.window.PL.Logic;
}

test('chart is deterministic, ordered, finite, and rotates every eight bars', () => {
  const L = logic();
  expect(L.chart()).toEqual(L.chart());
  const notes = L.chart();
  expect(notes.length).toBeGreaterThan(60);
  expect(notes.every((n, i) => n.lane >= 0 && n.lane < 4 &&
    n.time === n.beat * L.BEAT && (i === 0 || n.time > notes[i - 1].time))).toBe(true);
  expect(L.laneFor(0, 31)).toBe(0);
  expect(L.laneFor(0, 32)).toBe(1);
  expect(L.laneFor(0, 64)).toBe(2);
  expect(L.laneFor(0, 96)).toBe(3);
});

test('movements build rhythmic density without simultaneous touch inputs', () => {
  const L = logic(), notes = L.chart();
  const counts = [0, 1, 2, 3].map(section => notes.filter(n =>
    Math.floor(n.beat / 32) === section).length);
  expect(counts).toEqual([14, 32, 32, 48]);
  expect(notes[0].beat).toBe(4);
  expect(notes.every((n, i) => i === 0 || n.beat - notes[i - 1].beat >= .5)).toBe(true);
  expect(notes.some(n => n.beat % 1 === .5)).toBe(true);
});

test('timing judgment, miss, combo, and replay are coherent', () => {
  const L = logic(), run = L.newRun(), first = run.notes[0];
  expect(L.tap(run, first.lane, first.time)).toBe('PERFECT');
  expect(run.score).toBe(100);
  expect(L.tap(run, first.lane, first.time)).toBe(null);
  L.advance(run, run.notes[1].time + L.WINDOW + .01);
  expect(run.misses).toBeGreaterThan(0);
  expect(run.combo).toBe(0);
  expect(L.newRun().score).toBe(0);
});

test('every note can be reached at its scheduled time', () => {
  const L = logic(), run = L.newRun();
  run.notes.forEach(n => { expect(L.tap(run, n.lane, n.time)).toBe('PERFECT'); });
  expect(run.hits).toBe(run.notes.length);
  expect(run.misses).toBe(0);
  L.advance(run, L.TOTAL_BEATS * L.BEAT + 1.01);
  expect(run.ended).toBe(true);
  expect(run.score).toBeGreaterThan(0);
});

test('audio clock schedules the opening beat before a delayed frame and does not duplicate it', async () => {
  const starts = [];
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const source = kind => ({ frequency: param(), gain: param(), connect() {},
    start(when) { starts.push({ kind, when }); }, stop() {} });
  const clock = { currentTime: 10, state: 'running', sampleRate: 1000, destination: {},
    createGain: () => source('gain'), createDynamicsCompressor: () => ({
      threshold: param(), ratio: param(), connect() {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(180) }),
    createOscillator: () => source('oscillator'), createBufferSource: () => source('noise'),
    createBiquadFilter: () => ({ frequency: param(), connect() {} }) };
  const context = { window: { AudioContext: function () { return clock; } } };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'pulse-loom', 'assets', 'js', 'audio.js'), 'utf8'), context);
  const A = context.window.PL.Audio, L = logic();
  const lead = await A.begin();
  expect(lead).toBeGreaterThan(0);
  const opening = starts.filter(s => Math.abs(s.when - (10 + lead)) < 0.0001).length;
  expect(opening).toBeGreaterThan(0);
  A.schedule(-lead, L.BEAT);
  expect(starts.filter(s => Math.abs(s.when - (10 + lead)) < 0.0001)).toHaveLength(opening);
  clock.currentTime = 10 + L.BEAT;
  A.schedule(L.BEAT - lead, L.BEAT);
  expect(starts.some(s => Math.abs(s.when - (10 + lead + L.BEAT)) < 0.0001)).toBe(true);
});

test('audio reports unavailable when the browser has no AudioContext', async () => {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'pulse-loom', 'assets', 'js', 'audio.js'), 'utf8'), context);
  const A = context.window.PL.Audio;
  expect(await A.begin()).toBe(0);
  expect(A.status()).toBe('unavailable');
});
test('rehearsals keep the song clock and lane assignments of each original movement', () => {
  const L = logic(), chart = L.chart();
  const earned = [];
  for (let i = 0; i < 4; ++i) {
    const r = L.newRun(i);
    expect(r.practice).toBe(true);
    expect(r.notes).toEqual(chart.filter(n => Math.floor(n.beat / 32) === i));
    expect(L.sectionAt(r, r.cue * L.BEAT)).toBe(i);
    expect(r.notes[0].beat - r.cue).toBe(4);
    for (const note of r.notes) expect(L.tap(r, note.lane, note.time)).toBe('PERFECT');
    L.advance(r, r.end * L.BEAT + 1.01);
    expect(r.ended).toBe(true);
    expect(r.combo).toBe(r.notes.length);
    earned.push(r.score);
  }
  expect(earned).toEqual([1800, 6800, 6800, 13200]);
  expect(L.newRun().practice).toBe(false);
});

test('off-beat strikes cannot rack up a combo and key bounce cannot score twice', () => {
  const L = logic(), exact = L.newRun(), mash = L.newRun();
  for (const n of exact.notes) {
    L.tap(exact, n.lane, n.time);
    L.tap(exact, n.lane, n.time + .012);
    for (let lane = 0; lane < 4; lane++) L.tap(mash, lane, n.time + lane * .004);
  }
  expect(exact.score).toBe(44400);
  expect(exact.perfect).toBe(126);
  expect(exact.stray).toBe(0);
  expect(mash.bestCombo).toBeLessThan(2);
  expect(mash.score).toBeLessThan(exact.score / 10);
  expect(mash.stray).toBeGreaterThan(126);
  expect(L.multiplier(10)).toBe(1);
  expect(L.multiplier(11)).toBe(2);
  expect(L.multiplier(31)).toBe(4);
  expect(L.multiplier(126)).toBe(4);
});

test('window endpoints are inclusive even in the last bar, and dead air is free', () => {
  const L = logic();
  for (const sign of [-1, 1]) for (const gap of [L.PERFECT, L.WINDOW]) {
    const r = L.newRun();
    const last = r.notes[r.notes.length - 1];
    L.tap(r, 0, 0);
    expect(L.tap(r, last.lane, last.time + sign * gap)).toBe(gap === L.PERFECT ? 'PERFECT' : 'GOOD');
    L.tap(r, 3, last.time + .55);
    expect(r.stray).toBe(0);
    expect(r.hits).toBe(1);
  }
  const r = L.newRun();
  for (const args of [[0, NaN], [0, Infinity], [-1, 15], [2.3, 55], [null, 70]])
    expect(L.tap(r, ...args)).toBeNull();
  expect(r).toEqual(L.newRun());
});

test('a frame stall cannot carry a stale combo past a missed beat', () => {
  const L = logic(), run = L.newRun();
  for (const n of run.notes.slice(0, 10)) L.tap(run, n.lane, n.time);
  const twelfth = run.notes[11];
  expect(L.tap(run, twelfth.lane, twelfth.time)).toBe('PERFECT');
  expect(run.misses).toBe(1);
  expect(run.score).toBe(1100);
  expect(run.combo).toBe(1);
  L.advance(run, 99);
  expect(run.misses + run.hits).toBe(126);
  expect(L.tap(run, 0, 42)).toBeNull();
  expect(run.score).toBe(1100);
});

test('the last movement permits a late note after an early hit one lane over', () => {
  const L = logic(), r = L.newRun(3);
  const [a, b] = r.notes;
  expect(a.lane).not.toBe(b.lane);
  expect(L.tap(r, b.lane, b.time - .17)).toBe('GOOD');
  expect(L.tap(r, a.lane, a.time + .17)).toBe('GOOD');
  L.advance(r, b.time + .2);
  expect(r.misses).toBe(0);
  expect(r.hits).toBe(2);
});
test('pause drops queued sounds, rehearsal has a hard stop and the count-in resumes on phase', async () => {
  const starts = [], stops = [], gains = [];
  const param = () => ({value:0, setValueAtTime() {}, exponentialRampToValueAtTime() {}});
  const voice = () => ({frequency:param(), gain:param(), connect() {},
    start(at) { starts.push(at); }, stop(at) { stops.push(at); }});
  const clock = {state:'running', currentTime:15, sampleRate:2000, destination:{},
    baseLatency:.007, outputLatency:.019,
    createGain() { const node = voice(); gains.push(node); return node; },
    createDynamicsCompressor: () => ({threshold:param(), ratio:param(), connect() {}}),
    createBuffer: () => ({getChannelData: () => new Float32Array(360)}),
    createOscillator:voice, createBufferSource:voice, createBiquadFilter:voice};
  const context = {window:{AudioContext:function() { return clock; }}};
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'pulse-loom', 'assets', 'js', 'audio.js'), 'utf8'), context);
  const L = logic(), A = context.window.PL.Audio, b = L.BEAT;
  A.mute(true);
  const lead = await A.begin();
  expect(A.clock()).toBeCloseTo(-lead);
  expect(A.latency()).toBeCloseTo(.032);
  expect(gains[0].gain.value).toBe(0);
  A.mute(false);
  expect(gains[0].gain.value).toBeCloseTo(.72);
  clock.currentTime += lead + b * .79;
  A.schedule(A.clock(), b);
  A.stop();
  expect(A.clock()).toBeNull();
  expect(stops.filter(at => at === clock.currentTime)).toHaveLength(starts.length);
  starts.length = 0;
  const point = b * 30.74;
  const count = await A.begin({time:point, beat:b, end:32, countdown:3});
  expect(count).toBeCloseTo(b * 3);
  expect(starts).toHaveLength(3);
  clock.currentTime += count;
  expect(A.clock()).toBeCloseTo(point);
  A.schedule(A.clock(), b);
  expect(starts[3]).toBeCloseTo(clock.currentTime + b * .26);
  const before = starts.length;
  clock.currentTime += b;
  A.schedule(A.clock(), b);
  expect(starts).toHaveLength(before);
  const late = A.begin();
  A.stop();
  await late;
  expect(A.clock()).toBeNull();
});
