(() => {
  'use strict';
  const TL = window.TL;
  const levelOf = value => value === 1 ? 1 : 0;
  const isDock = value => value === 'north' || value === 'south';
  const contactKinds = new Set(['turf','sand','quay','stone','deck','current','race','water','beam','bank','rail','splash','skipBounce','nest','cup']);
  const deckActions = new Set(['tip','emptyLower','emptyUpper','underBeam','rideUpper','rideLower',
    'strikeBeam','green','board','level','water']);
  const flatsRoutes = new Set(['paddle','causewayCross','skipAcross','dogleg']);
  function savedContact(point) {
    if (point && contactKinds.has(point.kind) && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      return { x:point.x, y:point.y, kind:point.kind };
    }
  }
  function restoreStroke(stroke) {
    if (!stroke || !['putt', 'chip', 'skip'].includes(stroke.club)) return;
    const record = { club: stroke.club, penalty: stroke.penalty === true };
    if (deckActions.has(stroke.deckAction)) {
      record.deckAction = stroke.deckAction;
      if (Number.isFinite(stroke.deckTravel) && stroke.deckTravel >= 0) record.deckTravel = stroke.deckTravel;
    }
    if ((stroke.club === 'putt' || stroke.club === 'chip') && Number.isFinite(stroke.roll) && stroke.roll >= 0) record.roll = stroke.roll;
    const point = savedContact(stroke.contact);
    if (point) record.contact = point;
    if (contactKinds.has(stroke.firstKind) && Number.isFinite(stroke.carry) && stroke.carry >= 0) {
      record.firstKind = stroke.firstKind;
      record.carry = stroke.carry;
      if (stroke.firstKind === 'skipBounce') {
        const second = savedContact(stroke.secondTouch);
        if (second) record.secondTouch = second;
      }
    }
    if (flatsRoutes.has(stroke.flatsRoute)) record.flatsRoute = stroke.flatsRoute;
    return record;
  }
  const newJournal = () => ({
    version: 1, holeId: 1, lie: TL.Links.start(TL.holes[0], 0),
    cards: {}, entries: { 1: 0 }, posted: 0, sound: false
  });
  function unlocked(journal) {
    return TL.holes.find(hole => !journal.cards[hole.id])?.id || TL.holes[TL.holes.length - 1].id;
  }
  function total(journal) {
    return Object.values(journal.cards).reduce((sum, card) => sum + card.points, 0);
  }
  function enter(journal, id) {
    const hole = TL.holes.find(item => item.id === id);
    if (!hole || id > unlocked(journal)) return false;
    journal.holeId = id;
    delete journal.lastStroke;
    journal.lie = TL.Links.start(hole, levelOf(journal.entries[id]), journal.pilotDock);
    if (journal.cards[12]) journal.lie.backspinUnlocked = true;
    if (journal.cards[16]) journal.lie.skipUnlocked = true;
    return true;
  }
  function settle(journal, hole, lie, stroke) {
    journal.lie = lie;
    if (stroke) journal.lastStroke = stroke;
    else delete journal.lastStroke;
    if (!lie.holed) return;
    const points = TL.Links.points(hole, lie);
    const old = journal.cards[hole.id];
    journal.cards[hole.id] = {
      points: Math.max(old?.points || 0, points),
      leastStrokes: Math.min(old?.leastStrokes || Infinity, lie.strokes),
      stamp: !!(old?.stamp || lie.marked)
    };
    if (hole.id === 12) lie.backspinUnlocked = true;
    if (hole.id === 16) lie.skipUnlocked = true;
    if (hole.pilotDocks && isDock(lie.dock)) journal.pilotDock = lie.dock;
    if (hole.staircase && isDock(lie.dock)) {
      journal.homecomings = [...new Set([...(journal.homecomings || []), lie.dock])];
      journal.lastHomecoming = lie.dock;
    }
    const next = TL.holes.find(item => item.id === hole.id + 1);
    if (next) journal.entries[next.id] = next.id % 4 === 1 ? 0 : lie.level;
  }
  function restore(raw) {
    const journal = newJournal();
    if (!raw || raw.version !== 1) return journal;
    journal.sound = raw.sound === true;
    for (const hole of TL.holes) {
      journal.entries[hole.id] = levelOf(raw.entries?.[hole.id]);
      const card = raw.cards?.[hole.id];
      if (!card || !Number.isSafeInteger(card.points) || card.points <= 0 ||
          !Number.isSafeInteger(card.leastStrokes) || card.leastStrokes < 1) break;
      journal.cards[hole.id] = { points: card.points, leastStrokes: card.leastStrokes, stamp: card.stamp === true };
    }
    journal.posted = Number.isSafeInteger(raw.posted) && raw.posted >= 0 && raw.posted <= total(journal) ? raw.posted : 0;
    if (journal.cards[19] && isDock(raw.pilotDock)) journal.pilotDock = raw.pilotDock;
    if (journal.cards[20] && Array.isArray(raw.homecomings)) {
      journal.homecomings = [...new Set(raw.homecomings.filter(isDock))];
      if (journal.homecomings.includes(raw.lastHomecoming)) journal.lastHomecoming = raw.lastHomecoming;
    }
    if (!enter(journal, raw.holeId)) return journal;
    const lie = raw.lie;
    if (lie && Number.isFinite(lie.x) && lie.x >= 0 && lie.x <= 720 &&
        Number.isFinite(lie.y) && lie.y >= 0 && lie.y <= 450 &&
        Number.isSafeInteger(lie.strokes) && lie.strokes >= 0 && (lie.level === 0 || lie.level === 1)) {
      journal.lie = { ...journal.lie, x: lie.x, y: lie.y, strokes: lie.strokes, level: lie.level,
        qualified: lie.qualified === true, marked: lie.marked === true, holed: lie.holed === true && !!journal.cards[raw.holeId] };
      if (lie.strokes && raw.lastStroke) journal.lastStroke = restoreStroke(raw.lastStroke);
      if (['quay', 'sandbar', 'skim'].includes(lie.passage)) journal.lie.passage = lie.passage;
      if (TL.holes[raw.holeId - 1].islet && typeof lie.poolFed === 'boolean') {
        journal.lie.poolFed = lie.poolFed && lie.level === 1;
      }
      if (raw.holeId === 10 && typeof lie.raceReversed === 'boolean') journal.lie.raceReversed = lie.raceReversed && lie.level === 1;
      if (raw.holeId === 11 && typeof lie.rodeBeam === 'boolean') journal.lie.rodeBeam = lie.rodeBeam;
      for (const [id, flag] of [[13, 'onCauseway'], [15, 'rodeRaft'], [16, 'rangBuoy']]) {
        if (raw.holeId === id && typeof lie[flag] === 'boolean') journal.lie[flag] = lie[flag];
      }
      const hole = TL.holes[raw.holeId - 1];
      if (hole.splitLocks && Number.isInteger(lie.splitStage) && lie.splitStage >= 0 && lie.splitStage <= 2) {
        journal.lie.splitStage = lie.splitStage;
      }
      if (hole.staircase && Number.isInteger(lie.stairStage) && lie.stairStage >= 0 && lie.stairStage <= 3) {
        journal.lie.stairStage = lie.stairStage;
      }
      if (hole.staircase) journal.lie.qualified = journal.lie.stairStage === hole.staircase.length;
      if ((hole.pilotDocks || hole.staircase) && isDock(lie.dock)) journal.lie.dock = lie.dock;
      for (const [applies, flag] of [[hole.splitLocks, 'onSplitBridge'], [hole.tipDeck, 'tipped'], [hole.pilotDocks, 'dockGate']]) {
        if (applies && typeof lie[flag] === 'boolean') journal.lie[flag] = lie[flag];
      }
      if (journal.cards[12]) journal.lie.backspinUnlocked = true;
      if (journal.cards[16]) journal.lie.skipUnlocked = true;
    }
    return journal;
  }
  TL.Journal = { restore, unlocked, total, enter, settle };
})();
