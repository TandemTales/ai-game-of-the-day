/* Club and bearing suggestions. Never change a lie or the outcome of a swing. */
(() => {
  'use strict';
  const {Links} = window.TL;
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const center = box => ({x:box.x + box.w / 2, y:box.y + box.h / 2});
  const within = (p, box) => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
  function onFarStoneBank(hole, lie) {
    const lane = hole.causeway?.lanes[lie.level];
    return lane && lie.x > lane.x + lane.w;
  }
  function atSkipApproach(hole, lie) {
    return hole.shallow && lie.x < hole.shallow.x && lie.y >= hole.shallow.y && lie.y <= hole.shallow.y + hole.shallow.h;
  }
  function needsDryTurn(hole, lie) {
    return hole.doglegElbow && within(lie, hole.doglegElbow) && lie.y < hole.doglegGate.y && !within(lie, hole.farGreen);
  }
  function returnFromTernGreen(hole, lie) {
    return hole.doglegGate && lie.x >= hole.farGreen.x && lie.y < hole.doglegGate.y && !needsDryTurn(hole, lie);
  }
  function onCatchGreen(hole, point) {
    const green = hole.spinGreen;
    return green && point.x >= green.x && point.x <= green.x + green.w && point.y >= green.y && point.y <= green.y + green.h;
  }
  function beyondMarketGate(hole, lie) {
    return hole.pilotDocks && lie.dock === 'south' && !lie.dockGate &&
      lie.x >= hole.pilotDocks.south.berth.x;
  }
  function nextTarget(hole, lie) {
    if (lie.qualified) return Links.cupAt(hole,lie.level);
    if (hole.id === 1) return {x:298, y:106};
    if (hole.id === 3) return hole.paddle;
    if (hole.sandbar) {
      const quay = hole.land.find(r=>r.kind==='quay');
      // A flooded start leaves us just above the paddle. Heading straight
      // for the pin would trip it again and drown the low crossing.
      const lane = lie.level || lie.y < hole.paddle.y ? quay : hole.sandbar;
      const y=center(lane).y;
      if (lie.x >= hole.passageX) return {x:hole.passageX-44,y};
      if (Math.abs(lie.y-y)>lane.h/2+1) return {x:lane.x-19,y};
      return {x:lane.x+lane.w-18,y};
    }
    if (hole.ramp) return center(hole.ramp);
    if (hole.wheel) {
      const bank=hole.rails.find(r=>r.kind==='bank');
      const y=bank.y+bank.h+Links.BALL_RADIUS, gap=center(hole.wheel);
      const approach=Links.RAIL_BOUNCE*(lie.y-y), exit=gap.y-y;
      const x=lie.x+(gap.x-lie.x)*approach/(approach+exit);
      // Above the rail or too far east, leave room for the next bank.
      if (approach < 5 || x > bank.x+bank.w-1 || x < bank.x)
        return {x:hole.tee.x+26,y:hole.tee.y-12};
      return {x,y};
    }
    if (hole.barge && !lie.level) return hole.paddle;
    if (hole.barge) return {x:center(hole.deck).x+hole.deck.dx, y:center(hole.deck).y+hole.deck.dy};
    if (hole.islet && !lie.poolFed) return hole.paddle;
    if (hole.islet && !within(lie,hole.islet)) return center(hole.islet);
    if (hole.islet) return {x:hole.islet.x+hole.islet.w+27, y:hole.islet.y+hole.islet.h*.64};
    if (hole.race) return lie.raceReversed ? center(hole.race) : hole.paddle;
    if (hole.hoist) return hole.paddle;
    if (hole.beam) {
      if (lie.rodeBeam && lie.level) {
        if (Links.onDeck(hole, lie)) return Links.cupAt(hole,lie.level);
        const low = center(hole.deck);
        return {x:low.x + hole.deck.dx, y:low.y + hole.deck.dy};
      }
      return hole.paddle;
    }
    if (hole.spinGreen) return onCatchGreen(hole, lie) ? Links.cupAt(hole,lie.level) : center(hole.spinGreen);
    if (hole.splitLocks) {
      if (lie.splitStage < 2) return hole.splitLocks[lie.splitStage];
      const bridge = hole.splitBridges[1];
      const y = bridge.y + bridge.h / 2;
      return {x:lie.x < bridge.x && Math.abs(lie.y - y) > bridge.h / 2 ? bridge.x - 16 : bridge.x + bridge.w + 15, y};
    }
    if (hole.tipDeck) {
      if (!Links.onDeck(hole, lie)) return {x:hole.tipDeck.x + 30, y:hole.tipDeck.y + hole.tipDeck.h / 3};
      return lie.tipped ? center(hole.farGreen) : hole.paddle;
    }
    if (hole.pilotDocks) {
      if (!lie.dock) return hole.pilotDocks.north.paddle;
      const dock = hole.pilotDocks[lie.dock];
      if (beyondMarketGate(hole, lie)) return {x:dock.gate.x - 30, y:dock.gate.y + dock.gate.h / 2};
      return center(dock.gate && !lie.dockGate ? dock.gate : dock.berth);
    }
    if (hole.staircase) return center(hole.staircase[lie.stairStage] || hole.homeQuay);
    if (hole.causeway) {
      const lane = hole.causeway.lanes[lie.level];
      const y = lane.y + lane.h / 2;
      const needsEntry = lie.x >= lane.x && !lie.onCauseway;
      return { x: needsEntry || Math.abs(lie.y - y) > lane.h / 2 ? lane.x - 52 : lane.x + lane.w + 18, y };
    }
    if (atSkipApproach(hole, lie)) {
      return {x:hole.shallow.x + hole.shallow.w / 2, y:hole.tee.y};
    }
    if (hole.doglegGate) {
      const gate = hole.doglegGate;
      if (needsDryTurn(hole, lie)) return {x:center(hole.doglegElbow).x, y:center(gate).y};
      return {x:gate.x + (lie.x >= gate.x ? -24 : gate.w + 24), y:gate.y + gate.h / 2};
    }
    if (hole.reedRaft && !(lie.rodeRaft && Links.onDeck(hole, lie))) {
      const d = hole.deck;
      return {x:d.x + d.dx * lie.level + d.w / 2, y:d.y + d.dy * lie.level + d.h / 2};
    }
    if (hole.reedRaft && lie.y>hole.nest.y) {
      // Take a line just north of the ropes, even from the south berth.
      const green = center(hole.farGreen);
      const slope = (lie.y-hole.nest.y+6)/(hole.nest.x-lie.x);
      return {x:green.x,y:Math.min(green.y,lie.y-slope*(green.x-lie.x))};
    }
    if (hole.crossCurrent && !(lie.rangBuoy && Links.onBellBerth(hole, lie))) {
      return {x:hole.crossCurrent.x + hole.crossCurrent.w / 2, y:hole.tee.y};
    }
    return Links.cupAt(hole,lie.level);
  }
  function flatsClub(hole, lie) {
    if (lie.qualified) return;
    if (atSkipApproach(hole, lie)) return 'skip';
    if (onFarStoneBank(hole, lie) || returnFromTernGreen(hole, lie)) return 'chip';
    if (hole.causeway || hole.doglegGate) return 'putt';
  }
  function recommendedClub(hole, lie,previous) {
    if (lie.qualified) {
      // A short approach can still have water under it, particularly after
      // the hoist drops the cup. Use the same tide and flooded tiles as the ball.
      if (hole.staircase) return 'putt';
      if (hole.slope && lie.x<=hole.rails[0].x+hole.rails[0].w) return 'chip';
      const cup = Links.cupAt(hole,lie.level);
      const n = Math.ceil(distance(lie,cup)/3);
      const p = {...lie};
      for (let i=1;i<n;i++) {
        p.x=lie.x+(cup.x-lie.x)*i/n;
        p.y=lie.y+(cup.y-lie.y)*i/n;
        const kind=Links.surface(hole,p,lie.level);
        if (kind==='water' || kind==='race' || kind==='current') return 'chip';
      }
      return 'putt';
    }
    if (hole.id === 1 || hole.id === 3 || hole.ramp || hole.wheel || hole.splitLocks) return 'putt';
    if (hole.sandbar) return lie.x>=hole.passageX ? 'chip' : 'putt';
    if (hole.slope) return 'chip';
    if (hole.barge) return lie.level ? 'chip' : 'putt';
    if (hole.islet) return lie.poolFed && !within(lie,hole.islet) ? 'chip' : 'putt';
    if (hole.beam) return lie.level && (lie.rodeBeam || Links.onDeck(hole, lie)) ? 'chip' : 'putt';
    if (hole.tipDeck) return !Links.onDeck(hole, lie) || lie.tipped ? 'chip' : 'putt';
    if (hole.crossCurrent) return lie.rangBuoy ? 'chip' : 'putt';
    if (hole.pilotDocks) return lie.dock === 'north' || (lie.dock === 'south' && lie.dockGate) ? 'chip' : 'putt';
    if (hole.spinGreen || hole.reedRaft || hole.staircase) return 'chip';
    return flatsClub(hole, lie) || previous;
  }
  function read(hole,lie,previous='putt') {
    if (!lie.strokes && !lie.holed) return window.TL.opening(hole,lie);
    return {target:nextTarget(hole,lie),club:recommendedClub(hole,lie,previous)};
  }
  window.TL.Caddie = {read,within,onFarStoneBank,needsDryTurn,returnFromTernGreen,onCatchGreen,beyondMarketGate};
})();
