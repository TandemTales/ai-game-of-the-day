(() => {
  'use strict';

  const TL = window.TL = window.TL || {};
  const DT = 1 / 120;
  const BALL_RADIUS = 2.5;
  const RAIL_BOUNCE = 0.83;
  const TURF_DRAG = 540;
  const inside = (point, box) => point.x >= box.x && point.x <= box.x + box.w &&
    point.y >= box.y && point.y <= box.y + box.h;
  const near = (point, target, radius) => target &&
    Math.hypot(point.x - target.x, point.y - target.y) <= radius;

  function deckAt(hole, level) {
    const deck = hole.deck;
    return deck && { ...deck, x: deck.x + level * deck.dx, y: deck.y + level * deck.dy };
  }

  function onDeck(hole, lie) {
    const deck = hole.tipDeck || deckAt(hole, lie.level);
    return !!deck && inside(lie, deck);
  }

  function onBellBerth(hole, lie) {
    return !!hole.crossCurrent && inside(lie, hole.crossCurrent.berth);
  }

  function cupAt(hole, level) {
    if (!hole.hoist) return hole.cup;
    return { x: hole.cup.x + (1 - level) * hole.hoist.dx,
      y: hole.cup.y + (1 - level) * hole.hoist.dy };
  }

  function canSkip(hole, lie) {
    return lie.skipUnlocked === true || (hole.id >= 14 && hole.id <= 16);
  }

  function shallowWater(hole, point, level) {
    if (hole.shallow && inside(point, hole.shallow)) return true;
    // The pilot already knows this sandbar from crossing it at low tide.
    return level === 1 && hole.sandbar && inside(point, hole.sandbar);
  }

  function surface(hole, point, level) {
    const deck = hole.tipDeck || deckAt(hole, level);
    if (deck && inside(point, deck)) return 'deck';
    if (hole.splitBridges?.some((bridge, i) => i < point.splitStage && inside(point, bridge))) return 'quay';
    const berth = hole.pilotDocks?.[point.dock]?.berth;
    if (berth && inside(point, berth)) return 'quay';
    if (hole.staircase?.some(landing => inside(point, landing))) return 'quay';
    if (hole.causeway && inside(point, hole.causeway.lanes[level])) return 'stone';
    if (hole.crossCurrent && inside(point, hole.crossCurrent)) return 'current';
    if (hole.race && inside(point, hole.race)) return 'race';
    if (hole.hoist && level === 1 && inside(point, hole.hoist.platform)) return hole.hoist.platform.kind;
    if (hole.chutes?.some(chute => inside(point, chute))) return 'water';
    if (level === 1 && hole.islet && inside(point, hole.islet)) return 'turf';
    if (level === 0 && hole.sandbar && inside(point, hole.sandbar)) return 'sand';
    // Later patches of land are drawn on top of the island base.
    for (let i = hole.land.length - 1; i >= 0; i--) {
      if (inside(point, hole.land[i])) return hole.land[i].kind;
    }
    return 'water';
  }

  function start(hole, level = 0, dock = 'north') {
    const tide = level === 1 ? 1 : 0;
    const deck = hole.teeOnDeck && hole.deck;
    const approach = dock === 'south' ? 'south' : 'north';
    const tee = hole.channelTees ? hole.channelTees[approach] : hole.tee;
    return {
      x: tee.x + (deck ? tide * deck.dx : 0),
      y: tee.y + (deck ? tide * deck.dy : 0),
      level: tide, strokes: 0, marked: false, qualified: false, holed: false,
      ...(hole.splitLocks ? { splitStage: 0 } : {}),
      ...(hole.staircase ? { dock: approach, stairStage: 0 } : {})
    };
  }

  function points(hole, state) {
    if (!state.holed) return 0;
    return Math.max(100, 1000 + (hole.par - state.strokes) * 100) + (state.marked ? 250 : 0);
  }

  const resultsByDifference = {
    '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par',
    1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey'
  };
  function holeResult(hole, strokes) {
    if (strokes === 1) return 'Hole in one';
    const difference = strokes - hole.par;
    return resultsByDifference[difference] ||
      Math.abs(difference) + (difference < 0 ? ' under par' : ' over par');
  }

  // Find the first face crossed, including diagonal approaches at a corner.
  function entryFace(last, next, box) {
    const dx = next.x - last.x;
    const dy = next.y - last.y;
    const edgeX = dx >= 0 ? box.x : box.x + box.w;
    const edgeY = dy >= 0 ? box.y : box.y + box.h;
    const tx = dx ? (edgeX - last.x) / dx : -Infinity;
    const ty = dy ? (edgeY - last.y) / dy : -Infinity;
    return tx >= ty ? { axis: 'x', edge: edgeX, sign: Math.sign(dx) } :
      { axis: 'y', edge: edgeY, sign: Math.sign(dy) };
  }

  function leftOpposite(point, box, face) {
    if (face.axis === 'x') return face.sign > 0 ? point.x > box.x + box.w : point.x < box.x;
    return face.sign > 0 ? point.y > box.y + box.h : point.y < box.y;
  }

  function traceRoll(rollout, point) {
    const last = rollout.points[rollout.points.length - 1];
    const step = Math.hypot(point.x - last.x, point.y - last.y);
    if (!step) return;
    rollout.distance += step;
    rollout.points.push({ x: point.x, y: point.y });
  }

  function shoot(hole, lie, shot) {
    const state = { ...lie };
    const frames = [];
    const events = [];
    const impacts = [];
    // Keep the physical point even when the next displayed frame is a drop or a moving deck.
    const impact = (kind, z) => {
      const point = { frameIndex: frames.length, x: state.x, y: state.y, kind };
      if (z !== undefined) point.z = z;
      impacts.push(point);
    };
    let pendingCues = [];
    const note = cue => {
      if (!events.includes(cue)) events.push(cue);
      if (!pendingCues.includes(cue)) pendingCues.push(cue);
    };
    const frame = (x, y, z, level, motion) => {
      const sample = { x, y, z, level };
      if (hole.splitLocks) sample.splitStage = state.splitStage || 0;
      if (hole.tipDeck) sample.deckTilt = state.tipped ? 1 : 0;
      if (state.dock) sample.dock = state.dock;
      if (hole.staircase) sample.ferryStep = state.holed ? 4 : state.stairStage;
      if (motion) Object.assign(sample, motion);
      if (pendingCues.length) sample.cues = pendingCues;
      frames.push(sample);
      pendingCues = [];
    };
    const carryOnCurrent = end => {
      const distance = Math.hypot(end.x - state.x, end.y - state.y);
      const samples = Math.max(2, Math.ceil(distance / 4));
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        frame(state.x + (end.x - state.x) * t, state.y + (end.y - state.y) * t, 0, state.level);
      }
      state.x = end.x;
      state.y = end.y;
    };
    if (!lie.holed) note('swing');
    frame(state.x, state.y, 0, state.level);
    if (lie.holed) return { state, frames, events, impacts };

    const power = Math.max(1, Math.min(100, Number(shot.power) || 1)) / 100;
    const angle = (Number(shot.angle) || 0) * Math.PI / 180;
    const chip = shot.club === 'chip';
    const skip = shot.club === 'skip' && canSkip(hole, lie);
    const putt = !chip && !skip;
    const backspin = chip && shot.spin === 'back' && (lie.backspinUnlocked === true || hole.spinGreen || hole.islet);
    const approachToBarge = chip && hole.barge && lie.level === 1 && surface(hole, lie, lie.level) !== 'deck';
    const launchFromLift = chip && hole.beam && lie.rodeBeam && lie.level === 1 && surface(hole, lie, 1) === 'deck';
    const cup = cupAt(hole, lie.level);
    const isletPutt = hole.islet && putt && lie.level === 1 && lie.poolFed && inside(lie, hole.islet);
    const flatPuttRange = 400 * power;
    const speed = skip ? 520 * Math.sqrt(power) : chip ? 450 * Math.sqrt(power) : Math.sqrt(2 * TURF_DRAG * flatPuttRange);
    let vx = speed * Math.cos(angle);
    let vy = speed * Math.sin(angle);
    let flying = chip || skip;
    let touchdown = null;
    let rollout;
    let deckMotion;
    let roll = 0;
    let flightStart = 0;
    let airTime = (skip ? 0.36 : 0.78) * Math.sqrt(power);
    let apex = (skip ? 12 : 54) * power;
    let bounced = false;
    const lane = hole.causeway?.lanes[lie.level];
    let onCauseway = putt && lane && lie.onCauseway && inside(lie, lane);
    const fromRaft = hole.reedRaft && lie.rodeRaft && onDeck(hole, lie);
    const fromBuoy = lie.rangBuoy && onBellBerth(hole, lie);
    const fromTipDeck = hole.tipDeck && onDeck(hole, lie);
    const lastBridge = hole.splitBridges?.[1];
    let crossingSplit = putt && lastBridge && lie.onSplitBridge && inside(lie, lastBridge);
    const homePutt = !hole.staircase || (putt && lie.stairStage === 3);
    let dryingCleat = false;
    const rails = hole.rails.map(rail => ({
      rail, face: null,
      box: { x: rail.x - BALL_RADIUS, y: rail.y - BALL_RADIUS,
        w: rail.w + BALL_RADIUS * 2, h: rail.h + BALL_RADIUS * 2 }
    }));
    let transfer = false;
    let onPaddle = near(state, hole.paddle, 13);
    let lost = false;
    let rampEntry = null;
    let landedOnBarge = false;
    let passingSpoke = false;
    state.strokes++;

    // At full power a tick travels less than the diameter of a cup. The same
    // steps feed the preview, live animation, saved result and route tests.
    for (let tick = 1; tick <= 600; tick++) {
      const last = { x: state.x, y: state.y };
      state.x += vx * DT;
      state.y += vy * DT;
      const phase = Math.min(1, (tick - flightStart) * DT / airTime);
      let z = flying ? 4 * apex * phase * (1 - phase) : 0;

      for (const obstacle of rails) {
        const { rail, box } = obstacle;
        if (!inside(state, box)) {
          if (rail.kind === 'lip' && obstacle.face && leftOpposite(state, box, obstacle.face)) {
            // Skirting an end or landing against the face is not a carry.
            const across = rail.h >= rail.w ? 'x' : 'y';
            if (obstacle.face.axis === across) {
              note('lip');
              if (hole.id === 2) state.qualified = true;
            }
          }
          obstacle.face = null;
          continue;
        }
        if (!obstacle.face) obstacle.face = entryFace(last, state, box);
        if (z > rail.height) continue;
        const face = obstacle.face;
        state[face.axis] = face.edge - face.sign * 0.05;
        if (face.axis === 'x') vx *= -RAIL_BOUNCE;
        else vy *= -RAIL_BOUNCE;
        obstacle.face = null;
        if (rail.kind === 'bank' && putt) {
          impact('bank');
          note('bank');
          if (hole.id === 1) state.qualified = true;
        } else {
          impact('rail');
          note('rail');
        }
      }

      // A putt can bank, then ride a deck or be picked up for a penalty.
      // Count the distance the ball actually rolls under the stroke.
      if (putt) roll += Math.hypot(state.x - last.x, state.y - last.y);
      if (rollout) traceRoll(rollout, state);
      if (putt && hole.splitLocks && state.splitStage < hole.splitLocks.length &&
          near(state, hole.splitLocks[state.splitStage], 13)) {
        state.splitStage++;
        state.level = 1 - state.level;
        note(state.splitStage === 1 ? 'splitWest' : 'splitEast');
      }
      if (putt && hole.pilotDocks) {
        for (const channel of ['north', 'south']) {
          if (state.dock === channel || !near(state, hole.pilotDocks[channel].paddle, 13)) continue;
          state.dock = channel;
          state.level = channel === 'north' ? 0 : 1;
          delete state.dockGate;
          state.qualified = false;
          note(channel === 'north' ? 'drainNorth' : 'drainSouth');
        }
        if (state.dock === 'south' && !state.dockGate && inside(state, hole.pilotDocks.south.gate)) {
          state.dockGate = true;
        }
      }
      const ground = surface(hole, state, state.level);
      if (hole.nest && inside(state, hole.nest)) {
        lost = true;
        impact('nest');
        note('nest');
        frame(state.x, state.y, z, state.level);
        break;
      }
      if (flying && hole.beam && inside(state, hole.beam) && z >= hole.beam.height) {
        // A lofted ball strikes the overhead timber and drops. A putt fits below it.
        note('beamHit');
        impact('beam', z);
        // Show the overhead strike and fall before a water impact at the same map point.
        for (let i = 0; i < 14; i++) {
          const fall = Math.max(0, (i - 4) / 9);
          frame(state.x, state.y, z * (1 - fall * fall), state.level);
        }
        flying = false;
        z = 0;
        touchdown = { x: state.x, y: state.y };
        vx *= 0.12;
        vy *= 0.12;
      } else if (flying && phase === 1) {
        if (!touchdown) {
          touchdown = { x: state.x, y: state.y };
        }
        if (skip && !bounced && ground === 'water' && shallowWater(hole, state, state.level)) {
          bounced = true;
          impact('skipBounce');
          note('skipBounce');
          frame(state.x, state.y, 0, state.level);
          flightStart = tick;
          airTime = 0.35 * Math.sqrt(power);
          apex = 8 * power;
          vx *= 0.8;
          vy *= 0.8;
          continue;
        }
        if (!['water', 'current', 'race'].includes(ground)) {
          impact(ground);
          // The two terrain lessons trace only ground travel, starting after flight.
          if (chip && (hole.slope || hole.spinGreen)) {
            rollout = { points: [touchdown], distance: 0, downhill: false };
          }
        }
        flying = false;
        const retainedSpeed = backspin ? 0.17 : skip ? 0.45 : 0.55;
        vx *= retainedSpeed;
        vy *= retainedSpeed;
      }
      if (!flying && ground === 'current') {
        impact('current');
        note('crossCurrent');
        carryOnCurrent(hole.crossCurrent.outlets[state.level]);
        state.rangBuoy = true;
        note('bellBuoy');
        break;
      }
      if (!flying && ground === 'race') {
        impact('race');
        const race = hole.race;
        const returning = state.level === 1;
        const path = returning ? [race.outlet] : [
          { x: race.spill.x, y: race.y + race.h / 2 }, race.spill
        ];
        note(returning ? 'raceReturn' : 'raceOut');
        if (chip && !events.includes('land')) note('land');
        for (const end of path) carryOnCurrent(end);
        if (returning) {
          if (lie.raceReversed) state.qualified = true;
        } else {
          lost = true;
          impact('splash');
          note('splash');
          frame(state.x, state.y, 0, state.level);
        }
        break;
      }
      if (!flying && ground === 'water') {
        lost = true;
        impact('splash');
        if (hole.chutes?.some(chute => inside(state, chute))) note('chute');
        note('splash');
        frame(state.x, state.y, 0, state.level);
        break;
      }
      if ((chip || skip) && !flying && !events.includes('land')) {
        note('land');
        note(ground);
        landedOnBarge = approachToBarge && ground === 'deck';
        if (launchFromLift && state.x > hole.deck.x + hole.deck.dx + hole.deck.w && !events.includes('beamHit')) {
          state.qualified = true;
          note('deckLaunch');
        }
      }
      if (lane && putt) {
        if (last.x < lane.x && inside(state, lane)) onCauseway = true;
        if (onCauseway && !inside(state, lane)) {
          if (inside(last, lane) && state.x > lane.x + lane.w && ground !== 'water') {
            state.qualified = true;
            note('causewayCross');
          }
          onCauseway = false;
        }
      }
      if (lastBridge && state.splitStage === 2 && putt) {
        if (last.x < lastBridge.x && inside(state, lastBridge)) crossingSplit = true;
        if (crossingSplit && !inside(state, lastBridge)) {
          if (state.x > lastBridge.x + lastBridge.w && ground !== 'water') {
            state.qualified = true;
            note('splitCross');
          }
          crossingSplit = false;
        }
      }
      if (!flying && !state.qualified) {
        if (bounced && hole.shallow && lie.x < hole.shallow.x && inside(state, hole.farGreen)) {
          state.qualified = true;
          note('skipAcross');
        } else if (putt && hole.doglegGate && last.x < hole.doglegGate.x && inside(state, hole.doglegGate)) {
          state.qualified = true;
          note('dogleg');
        } else if (chip && fromRaft && inside(state, hole.farGreen)) {
          state.qualified = true;
          note('raftApproach');
        } else if (fromBuoy && inside(state, hole.leeGreen)) {
          state.qualified = true;
          note('leeReturn');
        }
      }
      if (hole.wheel && putt && events.includes('bank')) {
        const gap = hole.wheel;
        const inLane = state.y >= gap.y && state.y <= gap.y + gap.h;
        if (last.x < gap.x && state.x >= gap.x && inLane) passingSpoke = true;
        if (!inLane || state.x < gap.x) passingSpoke = false;
        if (passingSpoke && state.x >= gap.x + gap.w) {
          passingSpoke = false;
          state.qualified = true;
          note('spoke');
        }
      }
      const ramp = hole.ramp;
      if (ramp && !flying) {
        if (!rampEntry && last.x < ramp.x && inside(state, ramp) &&
            entryFace(last, state, ramp).axis === 'x') {
          rampEntry = { x: ramp.x, y: state.y };
          const heading = Math.atan2(ramp.y + ramp.h * 0.25 - state.y, ramp.x + ramp.w - state.x);
          const rolling = Math.hypot(vx, vy);
          vx = rolling * Math.cos(heading);
          vy = rolling * Math.sin(heading);
        }
        if (rampEntry && state.x >= ramp.x + ramp.w) {
          // The carved lip turns the outgoing ball uphill on the middle terrace.
          const rolling = Math.hypot(vx, vy);
          vx = rolling / Math.hypot(1, 0.3);
          vy = -0.3 * vx;
          state.qualified = true;
          note('ramp');
          rampEntry = null;
        }
      }
      if (isletPutt && !state.qualified && inside(last, hole.islet) &&
          state.x > hole.islet.x + hole.islet.w && ground === 'quay') {
        state.qualified = true;
        note('isletPutt');
      }
      const touchingPaddle = z <= 8 && near(state, hole.paddle, 13);
      if (fromTipDeck && putt && !lie.tipped && touchingPaddle) dryingCleat = true;
      if (!hole.tipDeck && touchingPaddle && !onPaddle && !transfer) {
        transfer = true;
        note('paddle');
        if (hole.id === 3) state.qualified = true;
      }
      onPaddle = touchingPaddle;
      if (!state.marked && z <= 9 && near(state, hole.stamp, 14)) {
        state.marked = true;
        note('stamp');
      }
      if (!flying && last.x < hole.passageX && state.x >= hole.passageX) {
        const onSandbar = state.level === 0 && inside(state, hole.sandbar);
        if (ground === 'quay' || onSandbar) {
          state.passage = onSandbar ? 'sandbar' : 'quay';
          state.qualified = true;
          note('passage');
        }
      }
      if (!flying && bounced && hole.sandbar && state.level === 1 && !state.qualified &&
          lie.x < hole.sandbar.x && state.x > hole.sandbar.x + hole.sandbar.w) {
        state.passage = 'skim';
        state.qualified = true;
        note('passage');
      }
      if (!flying && near(state, cup, 10) && state.qualified && homePutt && Math.hypot(vx, vy) <= 200) {
        if (putt) roll += Math.hypot(cup.x - state.x, cup.y - state.y);
        if (rollout) traceRoll(rollout, cup);
        state.x = cup.x;
        state.y = cup.y;
        state.holed = true;
        impact('cup');
        note('cup');
        break;
      }
      if (tick % 2 === 0) frame(state.x, state.y, z, state.level);
      if (flying) continue;

      if (hole.slope && inside(state, hole.slope)) {
        if (rollout) rollout.downhill = true;
        const length = Math.hypot(hole.slope.dx, hole.slope.dy) || 1;
        vx += 105 * DT * hole.slope.dx / length;
        vy += 105 * DT * hole.slope.dy / length;
      }
      const rolling = Math.hypot(vx, vy);
      const drag = rampEntry ? 680 : ground === 'sand' ? 900 : ground === 'quay' ? 500 : TURF_DRAG;
      if (rolling <= drag * DT) break;
      const fraction = 1 - drag * DT / rolling;
      vx *= fraction;
      vy *= fraction;
    }

    // The sluice finishes transferring water after the ball comes to rest.
    // Even a failed stroke can shift the pontoon under the previous lie.
    if (rollout) rollout.endKind = lost ? 'splash' : state.holed ? 'cup' : surface(hole, state, state.level);
    if (lost) {
      state.x = lie.x;
      state.y = lie.y;
      state.strokes++;
      if (hole.ramp || hole.islet || hole.wheel || hole.beam || hole.island === 'Glassbird Flats') state.qualified = lie.qualified;
      if (state.passage === 'skim' && !lie.qualified) {
        delete state.passage;
        state.qualified = false;
      }
      if (hole.splitLocks) state.qualified = lie.qualified;
      if (hole.pilotDocks) {
        // The sluice can change on a miss. Drop safely if it flooded the old lie.
        if (state.dock !== lie.dock || !lie.dockGate) delete state.dockGate;
        if (surface(hole, state, state.level) === 'water') {
          state.x = hole.tee.x;
          state.y = hole.tee.y;
        }
      }
    } else if (rampEntry) {
      // An underhit climb runs back to the western foot, ready for another try.
      const footX = rampEntry.x - BALL_RADIUS;
      roll += Math.hypot(footX - state.x, rampEntry.y - state.y);
      for (let i = 1; i <= 30; i++) {
        const t = (i / 30) ** 2;
        frame(state.x + (footX - state.x) * t, state.y + (rampEntry.y - state.y) * t, 0, state.level);
      }
      state.x = footX;
      state.y = rampEntry.y;
      note('rampReturn');
    } else if (landedOnBarge && !transfer && surface(hole, state, state.level) === 'deck') {
      state.qualified = true;
      note('barge');
    } else if (hole.spinGreen && backspin && !inside(lie, hole.spinGreen) && inside(state, hole.spinGreen)) {
      state.qualified = true;
      note('spinStop');
    }
    if (lane && !lost) {
      if (onCauseway && !transfer) state.onCauseway = true;
      else delete state.onCauseway;
    }
    if (lastBridge && !lost) {
      if (crossingSplit) state.onSplitBridge = true;
      else delete state.onSplitBridge;
    }
    if (dryingCleat && !lost && onDeck(hole, state)) {
      const toe = hole.tipDeck.runout;
      deckMotion = {
        kind: 'tip', fromLevel: state.level, toLevel: 0, aboard: true,
        from: { x: state.x, y: state.y }, to: { x: toe.x, y: toe.y }
      };
      note('deckTip');
      for (let i = 0; i <= 36; i++) {
        const t = i / 36;
        frame(state.x + (toe.x - state.x) * t * t, state.y + (toe.y - state.y) * t * t,
          0, state.level * (1 - t), { deckTilt: t });
      }
      state.level = 0;
      state.tipped = true;
      state.x = toe.x;
      state.y = toe.y;
    } else if (fromTipDeck && lie.tipped && chip && !lost && inside(state, hole.farGreen) && !lie.qualified) {
      state.qualified = true;
      note('tipApproach');
    }
    const pilotBerth = hole.pilotDocks?.[state.dock]?.berth;
    if (!lost && state.dockGate && !lie.dockGate) note('pilotGate');
    if (pilotBerth && !lost && !state.qualified && inside(state, pilotBerth) &&
        (state.dock === 'north' || state.dockGate)) {
      state.qualified = true;
      note('pilotBerth');
    }
    if (hole.staircase && !lost) {
      const step = lie.stairStage;
      const landing = hole.staircase[step];
      if (landing && inside(state, landing) && !inside(lie, landing)) {
        state.stairStage = step + 1;
        state.level = 1 - state.level;
        state.qualified = state.stairStage === hole.staircase.length;
        note('stair' + state.stairStage);
      }
      if (state.holed) note('ferryHome');
      if (state.stairStage !== step || state.holed) {
        const arrival = state.holed ? 4 : state.stairStage;
        for (let i = 0; i <= 42; i++) {
          const t = i / 42;
          frame(state.x, state.y, 0, lie.level + (state.level - lie.level) * t,
            { ferryStep: step + (arrival - step) * t });
        }
      }
    }
    if (hole.reedRaft && !lost && !fromRaft && onDeck(hole, state)) {
      state.rodeRaft = true;
      transfer = true;
      note('raftDrift');
    }
    if (transfer) {
      const oldLevel = state.level;
      const newLevel = 1 - oldLevel;
      const deck = deckAt(hole, oldLevel);
      const aboard = !state.holed && deck && inside(state, deck);
      if (aboard) note('ride');
      const dx = aboard ? (newLevel - oldLevel) * deck.dx : 0;
      const dy = aboard ? (newLevel - oldLevel) * deck.dy : 0;
      if (hole.beam && deck) {
        // A recovered ball can ride after a splash. An empty deck travels between its berth centers.
        const from = aboard ? { x: state.x, y: state.y } : { x: deck.x + deck.w / 2, y: deck.y + deck.h / 2 };
        deckMotion = {
          kind: 'lift', fromLevel: oldLevel, toLevel: newLevel, aboard, from,
          to: { x: from.x + (newLevel - oldLevel) * deck.dx, y: from.y + (newLevel - oldLevel) * deck.dy }
        };
      }
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const moving = { x: state.x + dx * t, y: state.y + dy * t };
        if (hole.beam && aboard && !lost && newLevel === 1 && inside(moving, hole.beam) && !state.rodeBeam) {
          state.rodeBeam = true;
          note('beamRide');
        }
        if (aboard && !lost && !state.marked && near(moving, hole.stamp, 14)) {
          state.marked = true;
          note('stamp');
        }
        frame(moving.x, moving.y, 0, oldLevel + (newLevel - oldLevel) * t);
      }
      state.level = newLevel;
      if (hole.islet) {
        state.poolFed = newLevel === 1;
        if (state.poolFed) note('poolFed');
      }
      if (hole.race) {
        state.raceReversed = newLevel === 1;
        if (state.raceReversed) note('raceReversed');
      }
      if (hole.hoist) {
        state.qualified = newLevel === 1 || state.holed;
        note(newLevel === 1 ? 'hoistUp' : 'hoistDown');
        if (state.holed) Object.assign(state, cupAt(hole, newLevel));
      }
      state.x += dx;
      state.y += dy;
      if (!state.holed && surface(hole, state, newLevel) === 'water') {
        impact('splash');
        note('splash');
        if (!lost) state.strokes++;
        const previousDeck = deck && inside(lie, deck);
        const previous = previousDeck
          ? { x: lie.x + (newLevel - oldLevel) * deck.dx, y: lie.y + (newLevel - oldLevel) * deck.dy }
          : lie;
        const drop = surface(hole, previous, newLevel) === 'water' ? start(hole, newLevel) : previous;
        state.x = drop.x;
        state.y = drop.y;
      }
    }
    frame(state.x, state.y, 0, state.level);
    return { state, frames, events, touchdown, impacts, flatPuttRange, roll, rollout, deckMotion };
  }

  TL.Links = { start, shoot, points, holeResult, cupAt, canSkip, onDeck, onBellBerth, surface, BALL_RADIUS, RAIL_BOUNCE };
})();
