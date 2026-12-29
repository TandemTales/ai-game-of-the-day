const fs = require('fs');
const path = require('path');
const vm = require('vm');
const routes = require('../tools/turntide-routes.cjs');
const context = vm.createContext({ window: {} });
for (const moduleName of ['course', 'links', 'caddie', 'journal']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../turntide-links/assets/js', moduleName + '.js'), 'utf8'), context);
}
const { holes, Links, Journal, Caddie } = context.window.TL;
const narrows = holes.slice(16);
test('a completed hole gives an ace precedence and names the gross score against par', () => {
  const parSix = { par: 6 };
  expect(Links.holeResult(parSix, 1)).toBe('Hole in one');
  expect(Array.from({ length: 9 }, (_, i) => Links.holeResult(parSix, i + 2))).toEqual([
    '4 under par', 'Albatross', 'Eagle', 'Birdie', 'Par', 'Bogey', 'Double bogey', 'Triple bogey', '4 over par'
  ]);
});
function play(hole, start, route) {
  let current = start;
  const events = [];
  for (const [club, angle, power, spin] of route) {
    expect(current.holed).toBe(false);
    const shot = Links.shoot(hole, current, { club, angle, power, spin });
    const last = shot.frames[shot.frames.length - 1];
    expect(last).toMatchObject({ x: shot.state.x, y: shot.state.y, level: shot.state.level, z: 0 });
    expect(shot.frames.flatMap(frame => frame.cues || [])).toEqual(shot.events);
    events.push(...shot.events);
    current = shot.state;
  }
  return { current, events };
}
test.each([
  [1, 0, 'bell', 'bank'], [2, 0, 'dune', 'lip'], [3, 0, 'raftLow', 'ride'], [3, 1, 'raftHigh', 'paddle'],
  [4, 0, 'lowQuay', 'quay'], [4, 1, 'highQuay', 'quay'], [4, 0, 'lowSand', 'sandbar'], [4, 1, 'drainSand', 'sandbar']
])('hole %i at level %i can finish via %s', (id, level, route, objective) => {
  const hole = holes[id - 1];
  const attempt = () => play(hole, Links.start(hole, level), routes[route]);
  const first = attempt();
  expect(first).toEqual(attempt());
  expect(first.current).toMatchObject({ holed: true, strokes: routes[route].length, ...hole.cup });
  if (id === 4) expect(first.current.passage).toBe(objective);
  else expect(first.events).toContain(objective);
});
test('a putt cannot clear the dune and flying directly to the fourth cup cannot chart a crossing', () => {
  const lip = holes[1], ferry = holes[3];
  expect(Links.shoot(lip, Links.start(lip), { club: 'putt', angle: 0, power: 95 }).state.qualified).toBe(false);
  for (const [level, angle, power] of [[0, -3, 98], [1, 3, 81]]) {
    const shot = Links.shoot(ferry, Links.start(ferry, level), { club: 'chip', angle, power });
    expect(shot.state).toMatchObject({ holed: false, qualified: false });
  }
});
test('water costs a penalty and returns to the playable previous lie', () => {
  const start = Links.start(holes[0]);
  const shot = Links.shoot(holes[0], start, { club: 'putt', angle: 180, power: 95 });
  expect(shot.events).toContain('splash');
  expect(shot.state).toMatchObject({ x: start.x, y: start.y, strokes: 2 });
  expect(start.strokes).toBe(0);
});

describe('shot distances and contacts', () => {
  test('the practice range measures level turf while the actual putt follows the bank', () => {
    const tee = Links.start(holes[0]);
    const shot = Links.shoot(holes[0], tee, {club:'putt', angle:-41, power:54});
    expect(shot.flatPuttRange).toBeCloseTo(216);
    expect(shot.impacts.map(p => p.kind)).toEqual(['bank']);
    expect(shot.roll).toBeGreaterThan(Math.hypot(shot.state.x - tee.x, shot.state.y - tee.y));
    expect(shot.roll).toBeLessThan(shot.flatPuttRange);
  });
  test('sand contact is measured before the chip rolls to turf', () => {
    const hole = holes[1];
    const shot = Links.shoot(hole, Links.start(hole), {club:'chip', angle:-7, power:60});
    expect(shot.impacts[0]).toMatchObject({...shot.touchdown, kind:'sand'});
    expect(Links.surface(hole, shot.state, shot.state.level)).toBe('turf');
  });
  test.each([[65,'splash'],[91,'turf']])('a %i percent skip records both contacts on the correct water and shore frames', (power, lastKind) => {
    const hole = holes[13], tee = Links.start(hole);
    const shot = Links.shoot(hole, tee, {club:'skip', angle:0, power});
    const [bounce, last] = shot.impacts;
    expect(bounce).toMatchObject({...shot.touchdown, kind:'skipBounce'});
    expect(shot.frames[bounce.frameIndex].cues).toContain('skipBounce');
    expect(last.kind).toBe(lastKind);
    expect(last.frameIndex).toBeGreaterThan(bounce.frameIndex);
    expect(last.frameIndex).toBeLessThan(shot.frames.length);
    if (lastKind === 'splash') {
      expect(shot.frames[last.frameIndex]).toMatchObject({x:last.x, y:last.y});
      expect(shot.state).toMatchObject({x:tee.x, y:tee.y, strokes:2});
    }
  });
  test('the dune chip reads the actual run across sand and grass, including the earned check', () => {
    const hole = holes[1], lie = {...Links.start(hole), backspinUnlocked:true};
    const stroke = {club:'chip', angle:-7, power:60};
    const plain = Links.shoot(hole, lie, stroke);
    const checked = Links.shoot(hole, lie, {...stroke, spin:'back'});
    expect(plain.touchdown).toEqual(checked.touchdown);
    for (const shot of [plain, checked]) {
      expect(shot.rollout.points[0]).toEqual(shot.touchdown);
      expect(shot.rollout.points.at(-1)).toEqual({x:shot.state.x, y:shot.state.y});
      expect(shot.rollout.downhill).toBe(true);
    }
    expect(plain.rollout.endKind).toBe('turf');
    expect(checked.rollout.endKind).toBe('sand');
    expect(plain.rollout.distance).toBeGreaterThan(checked.rollout.distance);
  });
  test('the chute trace ends at the splash while a checked chip holds the green', () => {
    const hole = holes[6], tee = Links.start(hole);
    const stroke = {club:'chip', angle:157, power:59};
    const miss = Links.shoot(hole, tee, stroke);
    const held = Links.shoot(hole, tee, {...stroke, spin:'back'});
    expect(miss.touchdown).toEqual(held.touchdown);
    expect(miss.state).toMatchObject({...hole.tee, strokes:2});
    expect(miss.impacts.at(-1)).toMatchObject({...miss.rollout.points.at(-1), kind:'splash'});
    expect(miss.rollout).toMatchObject({endKind:'splash', downhill:false});
    expect(held.state).toMatchObject({qualified:true, strokes:1});
    expect(held.rollout.distance).toBeLessThan(5);
    expect(held.rollout.endKind).toBe('turf');
    const direct = Links.shoot(hole, tee, {club:'chip', angle:155, power:40});
    expect(direct.events).toContain('chute');
    expect(direct.rollout).toBeUndefined();
  });
  test('a chip that brushes the lip in flight starts its trace at ground contact', () => {
    const hole = holes[1], tee = Links.start(hole);
    const shot = Links.shoot(hole, tee, {club:'chip', angle:0, power:36});
    expect(shot.impacts.map(contact => contact.kind)).toEqual(['rail','turf']);
    expect(shot.impacts[1]).toMatchObject(shot.rollout.points[0]);
    expect(shot.rollout.points[0]).toEqual(shot.touchdown);
    expect(shot.rollout.downhill).toBe(false);
  });
  test('a ground bank counts the change of direction and a holed chip ends at the cup', () => {
    const hole = holes[1], tee = Links.start(hole);
    const bank = Links.shoot(hole, tee, {club:'chip', angle:0, power:32});
    expect(bank.impacts.map(contact => contact.kind)).toEqual(['turf','rail']);
    expect(bank.rollout.distance).toBeGreaterThan(Math.hypot(bank.state.x - bank.touchdown.x, bank.state.y - bank.touchdown.y));
    const holed = Links.shoot(hole, tee, {club:'chip', angle:0, power:90});
    expect(holed.rollout.endKind).toBe('cup');
    expect(holed.rollout.points.at(-1)).toEqual(hole.cup);
    expect(Links.shoot(hole, tee, {club:'putt', angle:0, power:32}).rollout).toBeUndefined();
  });
  test('a skip can touch the far green before its penalty and keep that second touch on reload', () => {
    const hole = holes[13], tee = Links.start(hole);
    const result = Links.shoot(hole, tee, {club:'skip', angle:-10, power:77});
    expect(result.impacts.map(point => point.kind)).toEqual(['skipBounce','turf','splash']);
    expect(result.state).toMatchObject({...hole.tee, qualified:false, strokes:2});
    const [first, landing, splash] = result.impacts;
    const journal = Journal.restore(null);
    for (const earlier of holes.slice(0, 13)) journal.cards[earlier.id] = {points:1250, leastStrokes:earlier.par, stamp:true};
    Journal.enter(journal, 14);
    const record = {club:'skip', penalty:true, firstKind:first.kind, carry:Math.hypot(first.x-tee.x,first.y-tee.y),
      secondTouch:{x:landing.x,y:landing.y,kind:landing.kind}, contact:{x:splash.x,y:splash.y,kind:splash.kind}};
    Journal.settle(journal, hole, result.state, record);
    expect(Journal.restore(JSON.parse(JSON.stringify(journal))).lastStroke).toEqual(record);
    delete journal.lastStroke.secondTouch;
    expect(Journal.restore(journal).lastStroke).toEqual(journal.lastStroke);
  });
  test('the last stroke survives a settled reload and clears when taking a new tee', () => {
    const journal = Journal.restore(null);
    const tee = journal.lie;
    const shot = Links.shoot(holes[0], tee, {club:'putt', angle:180, power:95});
    const {x,y,kind} = shot.impacts[0];
    const record = {club:'putt', penalty:true, roll:shot.roll, contact:{x,y,kind}};
    Journal.settle(journal, holes[0], shot.state, record);
    const restored = Journal.restore(JSON.parse(JSON.stringify(journal)));
    expect(restored.lastStroke).toEqual(record);
    expect(Journal.enter(restored, 1)).toBe(true);
    expect(restored.lastStroke).toBeUndefined();
  });
});

describe.each([0, 1])('Homecoming Narrows at incoming tide %i', level => {
  test.each([
    [17, 'split', 'splitCross', null], [18, 'careen', 'deckTip', null],
    [19, 'lanternDock', 'drainNorth', null], [19, 'marketSteps', 'pilotGate', null],
    [20, 'homeNorth', 'ferryHome', 'north'], [20, 'homeSouth', 'ferryHome', 'south']
  ])('hole %i files a stamped card via %s', (id, route, cue, dock) => {
    const hole = narrows[id - 17];
    const tee = Links.start(hole, level, dock);
    if (dock) expect(tee).toMatchObject(hole.channelTees[dock]);
    const result = play(hole, tee, routes[route]);
    expect(result).toEqual(play(hole, tee, routes[route]));
    expect(result.events).toContain(cue);
    expect(result.current).toMatchObject({holed:true, marked:true, strokes:routes[route].length, ...hole.cup});
  });
});

test('the split crossing can span strokes and an early flight misses the lock sequence', () => {
  const hole = narrows[0], tee = Links.start(hole);
  expect(play(hole, tee, [['chip', -14, 67, 'back']]).current).toMatchObject({splitStage:0, qualified:false});
  const aligned = play(hole, tee, routes.split.slice(0, 2)).current;
  const onBridge = play(hole, aligned, [['putt', 0, 24]]).current;
  expect(onBridge).toMatchObject({splitStage:2, onSplitBridge:true, qualified:false});
  expect(play(hole, onBridge, [['putt', 0, 18]]).current.qualified).toBe(true);
});

test('overrunning the drying cleat returns the ball to the deck for another attempt', () => {
  const hole = narrows[1];
  const aboard = play(hole, Links.start(hole, 1), routes.careen.slice(0, 1)).current;
  const missed = play(hole, aboard, [['putt', 12, 75]]);
  expect(missed.events).toContain('splash');
  expect(missed.current).toMatchObject({x:aboard.x, y:aboard.y, level:1});
  expect(missed.current.tipped).toBeFalsy();
  expect(play(hole, missed.current, routes.careen.slice(1)).current.holed).toBe(true);
});

test('the south berth keeps the cup sealed until the market gate is played', () => {
  const hole = narrows[2];
  const tee = {...Links.start(hole), backspinUnlocked:true};
  const shortcut = play(hole, tee, [['putt', 53.1, 22], ['chip', 7, 61, 'back']]);
  expect(shortcut.current).toMatchObject({dock:'south', qualified:false, strokes:2});
});

test('a skipped landing leaves the ferry behind and a chip at the final cup still needs a putt', () => {
  const hole = narrows[3], tee = {...Links.start(hole), backspinUnlocked:true};
  expect(play(hole, tee, [['chip', 28.9, 81, 'back']]).current.stairStage).toBe(0);
  const third = play(hole, tee, routes.homeNorth.slice(0, 3)).current;
  const besideCup = play(hole, third, [['chip', -9, 31]]).current;
  expect(besideCup).toMatchObject({stairStage:3, qualified:true, holed:false});
  expect(Math.hypot(besideCup.x - hole.cup.x, besideCup.y - hole.cup.y)).toBeLessThan(10);
  expect(play(hole, besideCup, [['putt', 0, 1]]).current.holed).toBe(true);
  const flagGreen = play(hole, third, [['chip', -21, 28]]).current;
  expect(flagGreen.y).toBeLessThan(hole.homeQuay.y);
  expect(play(hole, flagGreen, [['putt', 46, 7]]).current.holed).toBe(true);
});

const orchard = holes.slice(4, 8);
test.each([
  [5, 0, 'windfall', 'ramp'], [5, 1, 'windfall', 'ramp'],
  [6, 0, 'bargeLow', 'barge'], [6, 1, 'bargeHigh', 'barge'],
  [7, 0, 'spillways', 'spinStop'], [7, 1, 'spillways', 'spinStop'],
  [8, 0, 'sluiceLow', 'isletPutt'], [8, 1, 'sluiceHigh', 'isletPutt']
])('Orchard hole %i at tide %i earns its stamp via %s', (id, level, route, objective) => {
  const hole = orchard[id - 5];
  const attempt = () => play(hole, Links.start(hole, level), routes[route]);
  const result = attempt();
  expect(result).toEqual(attempt());
  expect(result.events).toContain(objective);
  expect(result.current).toMatchObject({ holed: true, marked: true, strokes: routes[route].length, ...hole.cup });
});
test('a short ramp climb rolls back to its foot for another attempt', () => {
  const ramp = orchard[0];
  const first = Links.shoot(ramp, Links.start(ramp), { club: 'putt', angle: 3, power: 40 });
  expect(first.events).toContain('rampReturn');
  expect(first.state).toMatchObject({ strokes: 1, qualified: false });
  expect(first.state.x).toBeLessThan(ramp.ramp.x);
  expect(Links.shoot(ramp, first.state, { club: 'putt', angle: 0, power: 75 }).state.qualified).toBe(true);
});

const mill = holes.slice(8, 12);
const flats = holes.slice(12, 16);
test.each([
  [13, 0, 'poleLow', 'causewayCross'], [13, 1, 'poleHigh', 'causewayCross'],
  [14, 0, 'glassSkip', 'skipAcross'], [14, 1, 'glassSkip', 'skipAcross'],
  [14, 0, 'glassDogleg', 'dogleg'], [14, 1, 'glassDogleg', 'dogleg'],
  [15, 0, 'reedLow', 'raftApproach'], [15, 1, 'reedHigh', 'raftApproach'],
  [16, 0, 'buoyLow', 'leeReturn'], [16, 1, 'buoyHigh', 'leeReturn']
])('Flats hole %i at tide %i earns its stamp via %s', (id, tide, route, cue) => {
  const hole = flats[id - 13];
  const attempt = () => play(hole, Links.start(hole, tide), routes[route]);
  const result = attempt();
  expect(result).toEqual(attempt());
  expect(result.events).toContain(cue);
  expect(result.current).toMatchObject({holed:true, marked:true, strokes:routes[route].length, ...hole.cup});
});

test('a short skip splashes and the one-bounce shot takes the shallow shortcut', () => {
  const hole = flats[1], tee = Links.start(hole);
  const short = Links.shoot(hole, tee, {club:'skip', angle:0, power:55});
  expect(short.events).toContain('splash');
  expect(short.state).toMatchObject({...hole.tee, qualified:false, strokes:2});
  const carry = Links.shoot(hole, tee, {club:'skip', angle:0, power:94});
  expect(carry.events).toEqual(expect.arrayContaining(['skipBounce', 'skipAcross']));
  const bounce = carry.frames.find(f => f.cues?.includes('skipBounce'));
  expect(bounce).toMatchObject({...carry.touchdown, z:0});
  expect(carry.state.x).toBeGreaterThan(hole.shallow.x + hole.shallow.w);
});

test('a flight through the nesting ropes returns the ball to its previous lie', () => {
  const hole = flats[2], tee = Links.start(hole);
  const flight = Links.shoot(hole, tee, {club:'chip', angle:-10, power:95});
  expect(flight.frames.find(f => f.cues?.includes('nest')).z).toBeGreaterThan(0);
  expect(flight.state).toMatchObject({...hole.tee, qualified:false, strokes:2});
  expect(play(hole, flight.state, routes.reedLow).current).toMatchObject({holed:true, strokes:5});
});

test('reaching the lee green before ringing the bell leaves its cup sealed', () => {
  const hole = flats[3], tee = Links.start(hole);
  const direct = Links.shoot(hole, tee, {club:'chip', angle:67, power:36});
  expect(direct.state.y).toBeGreaterThan(hole.leeGreen.y);
  expect(direct.state).toMatchObject({qualified:false, holed:false, strokes:1});
});

test('a player can reposition on the bell berth and play back to the lee green', () => {
  const hole = flats[3];
  const atBell = play(hole, Links.start(hole), [['putt', 0, 50], ['putt', 30, 8]]).current;
  expect(atBell).toMatchObject({rangBuoy:true, qualified:false});
  const approach = Links.shoot(hole, atBell, {club:'chip', angle:140, power:75});
  expect(approach.events).toContain('leeReturn');
  expect(approach.state.qualified).toBe(true);
});

test('the ball can leave the reed raft for shore, then board again after a reload', () => {
  const hole = flats[2];
  const cards = Object.fromEntries(holes.slice(0, 14).map(item =>
    [item.id, {points:1250, leastStrokes:item.par, stamp:true}]));
  const west = play(hole, Links.start(hole), [['chip', -5, 38], ['chip', 155, 55]]).current;
  const resumed = Journal.restore({version:1, holeId:15, cards, lie:west}).lie;
  expect(resumed.rodeRaft).toBe(true);
  expect(Links.onDeck(hole, resumed)).toBe(false);
  const returned = Links.shoot(hole, resumed, {club:'chip', angle:-32, power:53});
  expect(returned.events).toContain('raftDrift');
  expect(Links.onDeck(hole, returned.state)).toBe(true);
});

test('crossing the sounding stones can span two putts but must begin on the west bank', () => {
  const hole = flats[0], approach = {...Links.start(hole), x:195, y:270};
  const first = Links.shoot(hole, approach, {club:'putt', angle:0, power:30}).state;
  expect(first).toMatchObject({onCauseway:true, qualified:false});
  const cards = Object.fromEntries(holes.slice(0, 12).map(item =>
    [item.id, {points:1250, leastStrokes:item.par, stamp:true}]));
  const resumed = Journal.restore({version:1, holeId:13, cards, lie:first}).lie;
  const finish = {club:'putt', angle:0, power:54};
  expect(Links.shoot(hole, resumed, finish).state.qualified).toBe(true);
  expect(Links.shoot(hole, {...first, onCauseway:false}, finish).state.qualified).toBe(false);
  expect(Links.shoot(hole, first, {...finish, club:'chip'}).state.qualified).toBe(false);
});

test('the earned iron crosses the flooded Gull Post sandbar only after a bounce from the west', () => {
  const hole = holes[3], tee = Links.start(hole, 1);
  const stroke = {club:'skip', angle:12, power:82};
  const locked = Links.shoot(hole, tee, stroke);
  expect(locked.state).toMatchObject({...tee, strokes:2});
  const earned = {...tee, skipUnlocked:true};
  expect(play(hole, earned, routes.ferrySkip).current).toMatchObject({passage:'skim', holed:true, strokes:2});
  const short = Links.shoot(hole, earned, {...stroke, power:59});
  expect(short.events).toContain('skipBounce');
  expect(short.state.qualified).toBe(false);
  expect(Links.shoot(hole, {...earned, x:250}, stroke).state.qualified).toBe(false);
});

test.each([
  [9, 0, 'wheel', 'spoke'], [9, 1, 'wheel', 'spoke'],
  [10, 0, 'raceLow', 'raceReturn'], [10, 1, 'raceHigh', 'raceReturn'],
  [11, 0, 'beamLow', 'deckLaunch'], [11, 1, 'beamHigh', 'deckLaunch'],
  [12, 0, 'hoistLow', 'hoistUp'], [12, 1, 'hoistHigh', 'hoistUp']
])('Mill hole %i at tide %i earns its stamp via %s', (id, level, route, cue) => {
  const hole = mill[id - 9];
  const attempt = () => play(hole, Links.start(hole, level), routes[route]);
  const result = attempt();
  expect(result).toEqual(attempt());
  expect(result.events).toContain(cue);
  expect(result.current).toMatchObject({holed: true, marked: true, strokes: routes[route].length, ...hole.cup});
});
test('Stillwheel requires a bank and a spoke crossing during the same putt', () => {
  const hole = mill[0];
  const bankOnly = Links.shoot(hole, Links.start(hole), {club:'putt', angle:-45, power:53});
  expect(bankOnly.events).toContain('bank');
  expect(bankOnly.state.qualified).toBe(false);
  const crossOnly = Links.shoot(hole, {...bankOnly.state, x:285, y:205}, {club:'putt', angle:0, power:40});
  expect(crossOnly.state.x).toBeGreaterThan(hole.wheel.x + hole.wheel.w);
  expect(crossOnly.state.qualified).toBe(false);
});
test('the race penalizes outflow and returns a ball on inflow; the far bank has a route back to the paddle', () => {
  const hole = mill[1], entry = {...Links.start(hole), x:230, y:213};
  const shot = {club:'putt', angle:0, power:28};
  const out = Links.shoot(hole, entry, shot);
  expect(out.events).toContain('raceOut');
  expect(out.frames.find(frame => frame.cues?.includes('splash'))).toMatchObject(hole.race.spill);
  expect(out.state).toMatchObject({...entry, strokes:2});
  const back = Links.shoot(hole, {...entry, level:1}, shot);
  expect(back.events).toContain('raceReturn');
  expect(back.state).toMatchObject({...hole.race.outlet, strokes:1, qualified:false});
  const recovered = play(hole, back.state, [['chip',173,78], ['putt',-99,4], ['putt',-35,24]]);
  expect(recovered.current).toMatchObject({...hole.race.outlet, strokes:4, qualified:true});
});
test('a high chip catches the headstock and a chip back to the original shore keeps the seal', () => {
  const hole = mill[2];
  const beam = Links.shoot(hole, Links.start(hole), {club:'chip', angle:-24, power:100});
  expect(beam.events).toEqual(expect.arrayContaining(['beamHit','splash']));
  const [strike, splash] = beam.impacts;
  expect(strike.z).toBeGreaterThanOrEqual(hole.beam.height);
  expect(beam.frames[strike.frameIndex]).toMatchObject({x:strike.x, y:strike.y, z:strike.z});
  expect(splash).toMatchObject({kind:'splash', x:strike.x, y:strike.y});
  expect(splash.frameIndex).toBeGreaterThan(strike.frameIndex);
  expect(beam.state).toMatchObject({...hole.tee, strokes:2, qualified:false});
  const back = Links.shoot(hole, {...Links.start(hole, 1), x:420, y:183, rodeBeam:true}, {club:'chip', angle:144, power:68});
  expect(back.events).toContain('land');
  expect(back.state.qualified).toBe(false);
});
test('the hoist moves the actual cup and an inherited docked cup still needs power', () => {
  const hole = mill[3];
  expect(Links.cupAt(hole, 0)).toEqual({x:508,y:93});
  expect(Links.cupAt(hole, 0.5)).toEqual({x:508,y:147});
  expect(Links.cupAt(hole, 1)).toEqual(hole.cup);
  const inherited = Links.shoot(hole, {...Links.start(hole, 1), x:488,y:200}, {club:'putt',angle:0,power:5});
  expect(inherited.state).toMatchObject({qualified:false,holed:false});
});

test('the empty lighter follows the berth centers while a rider retains its position on deck', () => {
  const hole = mill[2];
  const tee = Links.start(hole, 1);
  const empty = Links.shoot(hole, tee, {club:'putt', angle:-31, power:26});
  expect(empty.deckMotion).toEqual({kind:'lift', fromLevel:1, toLevel:0, aboard:false,
    from:{x:394, y:163}, to:{x:251, y:269}});
  expect(empty.state).not.toMatchObject(empty.deckMotion.to);
  const ride = Links.shoot(hole, empty.state, {club:'putt', angle:124, power:6});
  expect(ride.events).toContain('beamRide');
  expect(ride.deckMotion).toMatchObject({kind:'lift', fromLevel:0, toLevel:1, aboard:true});
  expect(ride.state).toMatchObject(ride.deckMotion.to);
  expect(ride.deckMotion.from.x + hole.deck.dx).toBeCloseTo(ride.state.x);
  expect(ride.deckMotion.from.y + hole.deck.dy).toBeCloseTo(ride.state.y);
  expect(ride.frames).toContainEqual(expect.objectContaining({...ride.deckMotion.from, z:0, level:0}));
});

test.each([0, 1])('a successful cleat putt tips to the toe even at incoming level %i', level => {
  const hole = narrows[1];
  const aboard = play(hole, Links.start(hole, level), routes.careen.slice(0, 1)).current;
  const overshoot = Links.shoot(hole, aboard, {club:'putt', angle:12, power:75});
  expect(overshoot.events).toContain('splash');
  expect(overshoot.deckMotion).toBeUndefined();
  const tip = Links.shoot(hole, aboard, {club:'putt', angle:12, power:7});
  expect(tip.deckMotion).toMatchObject({kind:'tip', fromLevel:level, toLevel:0, aboard:true, to:hole.tipDeck.runout});
  expect(tip.frames).toContainEqual(expect.objectContaining({...tip.deckMotion.from, deckTilt:0}));
  expect(tip.state).toMatchObject({...tip.deckMotion.to, tipped:true});
});

test('a penalty pickup can ride to the upper berth and keep the approach sealed', () => {
  const hole = mill[2];
  const aboard = play(hole, Links.start(hole), [['putt', -17, 20]]).current;
  const missed = Links.shoot(hole, aboard, {club:'putt', angle:-132, power:16});
  expect(missed.events).toEqual(expect.arrayContaining(['splash','ride']));
  expect(missed.events).not.toContain('beamRide');
  expect(missed.deckMotion).toMatchObject({from:{x:aboard.x, y:aboard.y}, aboard:true, toLevel:1});
  expect(missed.state).toMatchObject({...missed.deckMotion.to, qualified:false, strokes:3});
  const back = play(hole, missed.state, [['chip',157,43],['putt',19,7],['putt',96,1]]);
  expect(back.current).toMatchObject({rodeBeam:true, level:1});
});

test('an eight-hole journal resumes Mill after each stroke and earns backspin on the original tees', () => {
  // These cards and the last lie have the shape written by the eight-hole build.
  const cards = Object.fromEntries(holes.slice(0, 8).map(hole =>
    [hole.id, {points:1350, leastStrokes:hole.par - 1, stamp:true}]));
  let journal = Journal.restore({version:1, holeId:8, cards, posted:10800,
    lie:{...Links.start(holes[7], 1), ...holes[7].cup, holed:true, qualified:true, strokes:4, backspinUnlocked:true}});
  expect(journal.lie.backspinUnlocked).toBeUndefined();
  expect(Journal.unlocked(journal)).toBe(9);
  const names = ['wheel', 'raceLow', 'beamHigh', 'hoistHigh'];
  for (const [i, hole] of mill.entries()) {
    expect(Journal.enter(journal, hole.id)).toBe(true);
    expect(journal.lie.level).toBe(i < 2 ? 0 : 1);
    for (const [club,angle,power] of routes[names[i]]) {
      const {state} = Links.shoot(hole, journal.lie, {club,angle,power});
      Journal.settle(journal, hole, state);
      journal = Journal.restore(JSON.parse(JSON.stringify(journal)));
      expect(journal.lie).toEqual(state);
      expect(!!journal.lie.backspinUnlocked).toBe(hole.id === 12 && state.holed);
    }
    expect(journal.cards[hole.id].stamp).toBe(true);
  }
  expect(journal.cards).toMatchObject(cards);
  expect(journal.posted).toBe(10800);
  expect(Journal.enter(journal, 1)).toBe(true);
  const restored = Journal.restore(JSON.parse(JSON.stringify(journal)));
  const chip = {club:'chip', angle:0, power:30};
  const plain = Links.shoot(holes[0], restored.lie, chip);
  const checked = Links.shoot(holes[0], restored.lie, {...chip, spin:'back'});
  expect(plain.touchdown).toEqual(checked.touchdown);
  expect(plain.state.x - checked.state.x).toBeGreaterThan(12);
  expect(Journal.enter(journal, 13)).toBe(true);
  expect(journal.lie.level).toBe(0);
});

test('the twelve-card journal resumes every Flats stroke, keeps bests and earns the tour skip', () => {
  const cards = Object.fromEntries(holes.slice(0, 12).map(hole =>
    [hole.id, {points:1350, leastStrokes:hole.par - 1, stamp:true}]));
  let journal = Journal.restore({version:1, holeId:12, cards, posted:16200,
    lie:{...Links.start(holes[11], 1), ...holes[11].cup, holed:true, qualified:true, strokes:3, skipUnlocked:true}});
  expect(journal.lie.skipUnlocked).toBeUndefined();
  expect(Journal.unlocked(journal)).toBe(13);
  for (const [i, route] of ['poleLow', 'glassSkip', 'reedLow', 'buoyHigh'].entries()) {
    const hole = flats[i];
    expect(Journal.enter(journal, hole.id)).toBe(true);
    expect(journal.lie.level).toBe(i === 3 ? 1 : 0);
    for (const [club, angle, power] of routes[route]) {
      const {state} = Links.shoot(hole, journal.lie, {club, angle, power});
      Journal.settle(journal, hole, state);
      journal = Journal.restore(JSON.parse(JSON.stringify(journal)));
      expect(journal.lie).toEqual(state);
      expect(!!journal.lie.skipUnlocked).toBe(hole.id === 16 && state.holed);
    }
    expect(journal.cards[hole.id].stamp).toBe(true);
  }
  expect(journal.cards).toMatchObject(cards);
  expect(journal.posted).toBe(16200);
  expect(Journal.enter(journal, 4)).toBe(true);
  expect(Links.canSkip(holes[3], Journal.restore(journal).lie)).toBe(true);
  expect(Journal.enter(journal, 17)).toBe(true);
  expect(Journal.enter(journal, 18)).toBe(false);
});

test('an existing Flats journal saves both pilot approaches and preserves the best tour card', () => {
  const previous = Object.fromEntries(holes.slice(0, 16).map(hole => [hole.id, {points:1250, leastStrokes:hole.par, stamp:true}]));
  let journal = Journal.restore({version:1, holeId:16, cards:previous, posted:20000,
    lie:{...Links.start(holes[15], 1), ...holes[15].cup, holed:true, qualified:true, strokes:4}});
  function file(id, route) {
    expect(Journal.enter(journal, id)).toBe(true);
    const hole = holes[id - 1];
    if (id === 20) expect(journal.lie).toMatchObject(hole.channelTees[journal.pilotDock]);
    for (const [club, angle, power] of routes[route]) {
      const {state} = Links.shoot(hole, journal.lie, {club, angle, power});
      Journal.settle(journal, hole, state);
      journal = Journal.restore(JSON.parse(JSON.stringify(journal)));
      expect(journal.lie).toEqual(state);
    }
    expect(journal.lie).toMatchObject({holed:true, marked:true});
  }
  file(17, 'split');
  file(18, 'careen');
  file(19, 'lanternDock');
  expect(journal.lastHomecoming).toBeUndefined();
  file(20, 'homeNorth');
  const best = Journal.total(journal);
  expect(journal.lastHomecoming).toBe('north');
  file(19, 'marketSteps');
  expect(journal.lastHomecoming).toBe('north');
  expect(journal.homecomings).toEqual(['north']);
  file(20, 'homeSouth');
  expect(journal.lastHomecoming).toBe('south');
  expect(journal.homecomings).toEqual(['north', 'south']);
  expect(Journal.total(journal)).toBe(best);
  expect(journal.cards).toMatchObject(previous);
  expect(journal.posted).toBe(20000);
});

test('a saved finale lie with a missing lock count resumes with the ferry at the chosen dock', () => {
  const hole = holes[19];
  const cards = Object.fromEntries(holes.slice(0, 19).map(item => [item.id, {points:1250, leastStrokes:item.par, stamp:true}]));
  const journal = Journal.restore({version:1, holeId:20, pilotDock:'south', cards,
    lie:{...hole.channelTees.south, level:0, strokes:0, qualified:true}});
  expect(journal.lie).toMatchObject({dock:'south', stairStage:0, qualified:false});
  expect(play(hole, journal.lie, routes.homeSouth).current.holed).toBe(true);
});
test('a sunken barge cannot receive the chip that lands on its raised deck', () => {
  const hole = orchard[1], shot = { club: 'chip', angle: -25, power: 61 };
  expect(Links.shoot(hole, Links.start(hole, 0), shot).state).toMatchObject({ strokes: 2, qualified: false });
  expect(Links.shoot(hole, Links.start(hole, 1), shot).events).toContain('barge');
});
test('the same spillway approach rolls into the far chute without backspin', () => {
  const hole = orchard[2], shot = { club: 'chip', angle: 157, power: 58 };
  const plain = Links.shoot(hole, Links.start(hole), shot);
  expect(plain.events).toContain('chute');
  expect(plain.state).toMatchObject({ ...hole.tee, strokes: 2, qualified: false });
  expect(Links.shoot(hole, Links.start(hole), { ...shot, spin: 'back' }).events).toContain('spinStop');
});
test('an inherited full pool and an airborne shot from the exposed islet each leave the last cup sealed', () => {
  const hole = orchard[3];
  const lie = { ...Links.start(hole, 1), x: 344, y: 252 };
  const putt = { club: 'putt', angle: 5, power: 57 };
  expect(Links.shoot(hole, lie, putt).state.qualified).toBe(false);
  expect(Links.shoot(hole, { ...lie, poolFed: true }, { ...putt, club: 'chip' }).state.qualified).toBe(false);
});

test('a legacy scorecard unlocks Orchard, resumes every stroke and reopens both landings', () => {
  const cards = Object.fromEntries([1350, 1350, 1450, 1450].map((points, i) =>
    [i + 1, { points, stamp: true, leastStrokes: [3, 2, 2, 2][i] }]));
  let journal = Journal.restore({ version: 1, holeId: 4, entries: { 1: 0, 2: 0, 3: 0, 4: 1 }, cards, posted: 5600 });
  for (const [i, name] of ['windfall', 'bargeLow', 'spillways', 'sluiceHigh'].entries()) {
    const hole = orchard[i];
    expect(Journal.unlocked(journal)).toBe(hole.id);
    expect(Journal.enter(journal, hole.id)).toBe(true);
    expect(journal.lie.level).toBe(i < 2 ? 0 : 1);
    for (const [club, angle, power, spin] of routes[name]) {
      const { state } = Links.shoot(hole, journal.lie, { club, angle, power, spin });
      Journal.settle(journal, hole, state);
      journal = Journal.restore(JSON.parse(JSON.stringify(journal)));
      expect(journal.lie).toEqual(state);
    }
    expect(journal.cards[hole.id]).toMatchObject({ points: 1350, stamp: true });
  }
  expect(journal.cards).toMatchObject(cards);
  expect(journal.posted).toBe(5600);
  expect(Journal.total(journal)).toBe(11000);
  expect(Journal.enter(journal, 9)).toBe(true);
  expect(journal.lie.level).toBe(0);
  for (const [i, name] of ['bargeDrain', 'spillways', 'sluiceLow'].entries()) {
    const hole = holes[i + 5];
    expect(Journal.enter(journal, hole.id)).toBe(true);
    expect(journal.lie.level).toBe(0);
    const replay = play(hole, journal.lie, routes[name]);
    expect(replay.current).toMatchObject({ holed: true, marked: true });
    Journal.settle(journal, hole, replay.current);
    journal = Journal.restore(JSON.parse(JSON.stringify(journal)));
  }
  expect(journal.cards[6].points).toBe(1350);
  expect(journal.cards[8].points).toBe(1450);
  expect(Journal.total(journal)).toBe(11100);
});
test('floating tee, stamp and passage survive settled reloads and replay keeps the better card', () => {
  let journal = Journal.restore(null);
  const routeNames = ['bell', 'dune', 'raftLow', 'highQuay'];
  for (const hole of holes.slice(0, 4)) {
    expect(Journal.enter(journal, hole.id)).toBe(true);
    if (hole.id === 4) expect(journal.lie).toMatchObject({ x: 227, y: 203, level: 1 });
    for (const [club,angle,power] of routes[routeNames[hole.id - 1]]) {
      Journal.settle(journal, hole, Links.shoot(hole, journal.lie, { club, angle, power }).state);
      const restored = Journal.restore(JSON.parse(JSON.stringify(journal)));
      expect(restored.lie).toMatchObject(journal.lie);
      journal = restored;
    }
    expect(journal.cards[hole.id].stamp).toBe(true);
  }
  const sum = Journal.total(journal);
  expect(sum).toBe(5600);
  expect(journal.lie.passage).toBe('quay');
  Journal.enter(journal, 4);
  const worse = play(holes[3], journal.lie, routes.drainSand);
  Journal.settle(journal, holes[3], worse.current);
  expect(Journal.total(journal)).toBe(sum);
  expect(journal.cards[4]).toMatchObject({ stamp: true, leastStrokes: 2 });
});
test('score floor applies before the stamp bonus; invalid or locked saves return a playable tee', () => {
  expect(Links.points(holes[0], { strokes: 25, marked: true, holed: true })).toBe(350);
  expect(Links.points(holes[0], { strokes: 1, marked: true, holed: false })).toBe(0);
  const fresh = Journal.restore();
  expect(Journal.enter(fresh, 4)).toBe(false);
  expect(Journal.restore({ version: 88 })).toEqual(fresh);
  expect(Journal.restore({ version: 1, holeId: 4, lie: { x: -50, level: 1 } }).lie).toEqual(fresh.lie);
});

test.each(holes.map(hole=>[hole.id,hole.name,hole]))(
  '%i %s has a dry starting setup from either tide and entrance', (_,name,hole) => {
    for (const level of [0,1]) {
      for (const dock of hole.staircase ? ['north','south'] : ['north']) {
        const lie=Links.start(hole,level,dock);
        const {target,power,club,spin}=Caddie.read(hole,lie);
        const angle=Math.atan2(target.y-lie.y,target.x-lie.x)*180/Math.PI;
        expect(Number.isFinite(angle)).toBe(true);
        expect(power>=1 && power<=100).toBe(true);
        if (club==='skip') expect(Links.canSkip(hole,lie)).toBe(true);
        const result=Links.shoot(hole,lie,{angle,power,club,spin:spin?'back':'none'});
        expect(result.state).toMatchObject({strokes:1,holed:false,marked:hole.id===16});
        expect(Links.surface(hole,result.state,result.state.level)).not.toBe('water');
      }
    }
  });

// Start with the caddie’s bearing. A power-only adjustment has to be
// enough for a useful follow-up on either tide, without a penalty drop.
const approaches = [
  [68,'cup'], [38,'cup'], [52,'cup',74,'cup'], [56,'passage',63,'passage'],
  [48,'cup'], [45,'barge',59,'cup'], [63,'cup'], [44,'islet',19,'poolFed'],
  [50,'cup'], [56,'raceReturn',20,'raceReversed'], [51,'deckLaunch',4,'beamRide'], [28,'cup',24,'hoistUp'],
  [85,'causewayCross'], [37,'cup'], [41,'raftApproach',68,'raftApproach'], [88,'leeReturn'],
  [20,'splitEast'], [15,'deckTip'], [57,'pilotBerth'], [39,'stair2']
];
test.each(holes.map(h=>[h.id,h]))('hole %i offers a playable second shot', (id,hole) => {
  for (const level of [0,1]) for (const dock of hole.staircase ? ['north','south'] : ['north']) {
    const row = approaches[id-1];
    const [power,cue] = level && row.length>2 ? row.slice(2) : row;
    const lie = Links.start(hole,level,dock);
    let previous, spin;
    function stroke(state, strength) {
      const plan = Caddie.read(hole,state,previous);
      const angle = Math.atan2(plan.target.y-state.y,plan.target.x-state.x)*180/Math.PI;
      previous = plan.club;
      if (plan.spin) spin='back';
      return Links.shoot(hole,state,{angle,club:previous,power:strength ?? plan.power,spin});
    }
    const next=stroke(stroke(lie).state,power);
    expect(next.state.strokes).toBe(2);
    if (cue==='islet') expect(Caddie.within(next.state,hole.islet)).toBe(true);
    else expect(next.events).toContain(cue);
  }
});
