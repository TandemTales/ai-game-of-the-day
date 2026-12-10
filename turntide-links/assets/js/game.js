(() => {
  'use strict';
  const { holes, Links, Journal, Audio } = window.TL;
  const $ = id => document.getElementById(id);
  const number = value => String(value).padStart(2, '0');
  const strokeCount = count => count + (count === 1 ? ' stroke' : ' strokes');
  // The harbor chart uses ten world coordinates per yard at every screen size.
  const yards = distance => distance > 0 && distance < 5 ? '<1 yd' : Math.round(distance / 10) + ' yd';
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const surfaceName = { turf:'turf', sand:'sand', quay:'the quay', stone:'stone', deck:'the deck',
    current:'the current', race:'the millrace', water:'water', splash:'water', skipBounce:'shallow water',
    beam:'the beam', bank:'the bank rail', rail:'the rail', nest:'the nesting ropes', cup:'the cup' };
  const saveKey = 'turntide-links-tour-v1';
  let raw;
  try { raw = JSON.parse(arcadeGameStorage.getItem(saveKey)); } catch { /* Use a fresh journal. */ }
  const journal = Journal.restore(raw);
  let hole = holes.find(item => item.id === journal.holeId);
  let angle, power, club, guide, touchdown, rollout, landingSplash, waterLanding, deckMotion;
  let carryLabel = '', bankLabel = '', bankContact;
  let backspin = false;
  let anim = null;
  let posting = false;
  let readout = '';
  const chart = $('chart');
  const chartView = $('chart-view');
  const powerInput = $('power');
  const powerRow = powerInput.closest('.power-row');
  const powerLabel = powerRow.querySelector('label');
  const stackedDesk = window.matchMedia('(max-width: 740px)');
  let powerPointer = null;
  const fileMode = location.protocol === 'file:';
  if (!arcadeGameStorage.persistent) $('save-note').textContent = 'Device saves are off. This scorecard lasts for this visit.';
  Audio.setEnabled(journal.sound);

  function save() {
    try { arcadeGameStorage.setItem(saveKey, JSON.stringify(journal)); }
    catch { $('save-note').textContent = 'Storage unavailable. This scorecard lasts for this visit.'; }
  }
  function stroke() { return { angle, power, club, spin: club === 'chip' && backspin ? 'back' : 'none' }; }
  function frameChart(fallback) {
    const target = chartView.getBoundingClientRect().height <= window.innerHeight ? chartView : fallback;
    target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function placePowerControl() {
    clearPowerPreview();
    const focused = document.activeElement === powerInput;
    if (stackedDesk.matches) chartView.after(powerRow);
    else $('strike').before(powerRow);
    if (focused) powerInput.focus({ preventScroll: true });
  }
  function framePowerControl() {
    if (!stackedDesk.matches || powerPointer !== null) return;
    const height = window.visualViewport?.height ?? innerHeight;
    const viewportTop = window.visualViewport?.offsetTop ?? 0;
    const row = powerRow.getBoundingClientRect(), input = powerInput.getBoundingClientRect();
    const heading = chartView.getBoundingClientRect().top, canvas = chart.getBoundingClientRect().top;
    const top = row.bottom - heading <= height ? heading : canvas;
    const bottom = row.bottom - top <= height ? row.bottom : input.bottom;
    // At high zoom, keep the control reachable when the entire chart cannot fit.
    const first = bottom - top <= height ? top : input.top;
    const delta = first < viewportTop ? first - viewportTop : Math.max(0, bottom - viewportTop - height);
    if (delta) window.scrollBy({ top: delta, behavior: 'instant' });
  }
  function positionPowerPreview() {
    // When returning from below the chart, keep the native thumb under the finger.
    // The canvas retains its place in the page while its image follows the range.
    const height = chart.offsetHeight;
    const chartTop = chartView.getBoundingClientRect().bottom - height;
    const viewportTop = window.visualViewport?.offsetTop ?? 0;
    if (chartTop >= viewportTop) return;
    const row = powerRow.getBoundingClientRect();
    const above = row.top - viewportTop;
    const below = viewportTop + (window.visualViewport?.height ?? innerHeight) - row.bottom;
    const scale = Math.min(1, Math.max(above, below) / height);
    if (scale <= 0) return;
    const top = below > above ? row.bottom : row.top - height * scale;
    chart.style.setProperty('--power-offset', (top - chartTop) + 'px');
    chart.style.setProperty('--power-scale', scale);
    chart.classList.add('power-preview');
  }
  function clearPowerPreview() {
    powerPointer = null;
    chart.classList.remove('power-preview');
    chart.style.removeProperty('--power-offset');
    chart.style.removeProperty('--power-scale');
  }
  function islandName(item) { return item.island || 'Gull Post'; }
  function cupPosition() { return hole.hoist ? Links.cupAt(hole, journal.lie.level) : hole.cup; }
  const berthName = dock => dock === 'south' ? 'Fishmarket Steps' : 'Lantern Dock';
  const center = box => ({x:box.x + box.w / 2, y:box.y + box.h / 2});
  const within = (p, box) => p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
  const chartBounds = {x:0, y:0, w:720, h:450};
  function onFarStoneBank(lie) {
    const lane = hole.causeway?.lanes[lie.level];
    return lane && lie.x > lane.x + lane.w;
  }
  function atSkipApproach(lie) {
    return hole.shallow && lie.x < hole.shallow.x && lie.y >= hole.shallow.y && lie.y <= hole.shallow.y + hole.shallow.h;
  }
  function needsDryTurn(lie) {
    return hole.doglegElbow && within(lie, hole.doglegElbow) && lie.y < hole.doglegGate.y && !within(lie, hole.farGreen);
  }
  function returnFromTernGreen(lie) {
    return hole.doglegGate && lie.x >= hole.farGreen.x && lie.y < hole.doglegGate.y && !needsDryTurn(lie);
  }
  function onCatchGreen(point) {
    const green = hole.spinGreen;
    return green && point.x >= green.x && point.x <= green.x + green.w && point.y >= green.y && point.y <= green.y + green.h;
  }
  const catchRecovery = 'Cup sealed. Chip across a spillway to either bank, then chip back onto this green with backspin.';
  function beyondMarketGate(lie) {
    return hole.pilotDocks && lie.dock === 'south' && !lie.dockGate &&
      lie.x >= hole.pilotDocks.south.berth.x;
  }
  const marketRecovery = 'Chip back to the market quay, putt through its striped gate, then return to the south berth.';
  function redraw() {
    const state = anim ? anim.start : journal.lie;
    const ball = anim?.ball;
    const afterBounce = anim?.nextImpact === 1 && anim.result.impacts[0]?.kind === 'skipBounce';
    const flightTarget = anim && club !== 'putt' && (anim.nextImpact === 0 || afterBounce)
      ? anim.result.impacts[anim.nextImpact] : null;
    window.TL.draw(chart, hole, state, { ...stroke(), guide, touchdown: !anim && touchdown, carryLabel: anim ? '' : carryLabel,
      rollout: !anim && rollout, landingSplash: !anim && landingSplash, waterLanding: !anim && waterLanding,
      deckMotion: !anim && deckMotion, bankContact: !anim && bankContact, bankLabel: anim ? '' : bankLabel,
      lastContact: !anim && journal.lastStroke?.contact, ball, trail: anim?.trail, impact: anim?.impact, flightTarget, afterBounce,
      exitFrom: anim?.exitFrom, moving: !!anim, level: ball?.level ?? state.level });
  }
  function deckAction(start, result) {
    if (!(hole.beam || hole.tipDeck)) return;
    const { state, events, deckMotion: motion } = result;
    if (motion?.kind === 'tip') return 'tip';
    if (motion) {
      if (!motion.aboard) return motion.toLevel ? 'emptyUpper' : 'emptyLower';
      if (!motion.toLevel) return 'rideLower';
      return events.includes('beamRide') ? 'underBeam' : 'rideUpper';
    }
    if (events.includes('beamHit')) return 'strikeBeam';
    if (state.qualified && !start.qualified) return 'green';
    if (state.holed || start.qualified) return;
    if (events.includes('splash')) {
      if (hole.tipDeck && !start.tipped && Links.onDeck(hole, start)) return 'level';
      return 'water';
    }
    if (Links.onDeck(hole, state)) {
      if (!Links.onDeck(hole, start)) return 'board';
      if (hole.tipDeck && !state.tipped) return 'level';
    }
  }
  function deckRead(action, travel, penalty) {
    const labels = {
      tip:'Tips to the striped toe', emptyLower:'Empty deck to lower berth', emptyUpper:'Empty deck to upper berth',
      underBeam:'Under beam to upper berth', rideUpper:'Ball rides to upper berth', rideLower:'Ball rides to lower berth',
      strikeBeam:'Chip hits overhead beam', green:'Flag green · Cup opens', board:'Ball stays aboard',
      level:'Deck stays level', water:'Into water'
    };
    if (!action) return '';
    const parts = [];
    if (penalty && Number.isFinite(travel)) parts.push('Penalty drop');
    parts.push(labels[action]);
    if (Number.isFinite(travel)) parts.push(yards(travel) + (action === 'tip' ? ' down deck' : ' by deck'));
    else if (penalty && action !== 'water') parts.push('Water penalty');
    else if (action === 'water') parts.push('One penalty stroke');
    return parts.join(' · ');
  }
  function groundRead(preview) {
    if (!preview || club !== 'chip' || !(hole.slope || hole.spinGreen)) return '';
    const run = preview.rollout;
    if (!run) {
      if (!preview.events.includes('splash')) return '';
      return preview.events.includes('chute') ? 'Lands in the spillway' : 'Lands in water';
    }
    const travel = yards(run.distance) + ' roll';
    if (run.endKind === 'splash') {
      return travel + (preview.events.includes('chute') ? ' into the spillway' : ' into water');
    }
    if (run.endKind === 'cup') return travel + ' into the cup';
    const end = run.points[run.points.length - 1];
    if (onCatchGreen(end)) {
      return travel + ' · holds the catch green' + (preview.state.qualified ? '' : ' · cup stays sealed');
    }
    return travel + ' to ' + surfaceName[run.endKind] + (run.downhill ? ' · slope falls right' : '');
  }
  function flatsRead(lie, record) {
    if (!hole.causeway && !hole.shallow) return '';
    const parts = [];
    const splash = record.contact?.kind === 'splash' && record.contact;
    if (record.flatsRoute === 'paddle') parts.push(lie.level ? 'North lane opens' : 'South lane opens');
    if (record.firstKind === 'skipBounce' && !record.secondTouch) return ''; // Earlier journals kept only first and final contact.
    if (hole.shallow && record.secondTouch) {
      const landing = record.secondTouch;
      if (landing.kind === 'splash') {
        const depth = within(landing, hole.shallow) ? 'the shallows' : 'deep water';
        parts.push('Second touch sinks in ' + depth);
      } else {
        parts.push(within(landing, hole.farGreen) ? 'Second touch on far green' : 'Second touch on ' + surfaceName[landing.kind]);
      }
    }
    if (splash && record.secondTouch?.kind !== 'splash') {
      const depth = hole.shallow && within(splash, hole.shallow) ? 'shallow water' : 'deep water';
      const rolled = record.club === 'putt' || (record.firstKind && record.firstKind !== 'splash');
      parts.push((rolled ? 'Rolls into ' : 'Lands in ') + depth);
    }
    if (splash) return parts.join(' · ');
    if (lie.qualified) {
      if (record.flatsRoute === 'causewayCross') parts.push('Stone crossing · Cup open');
      if (record.flatsRoute === 'skipAcross') parts.push('Skip across · Cup open');
      if (record.flatsRoute === 'dogleg') parts.push('Dry gate crossed · Cup open');
    } else if (hole.causeway) {
      const lane = hole.causeway.lanes[lie.level];
      if (lie.onCauseway && within(lie, lane)) parts.push('Partway across · Putt east');
      else if (within(lie, lane) || lie.x >= lane.x + lane.w) parts.push('Cup sealed · West entry needed');
      else if (!parts.length) parts.push('West bank · Line up with the ' + (lie.level ? 'north' : 'south') + ' lane');
    } else if (record.secondTouch || lie.x >= hole.doglegGate.x + hole.doglegGate.w) {
      parts.push('Cup sealed · Dry gate needs a putt from the west');
    }
    return parts.join(' · ');
  }
  function flatsRecord(result) {
    if (!(hole.causeway || hole.shallow)) return {};
    const record = {};
    const route = result.events.find(event => ['paddle','causewayCross','skipAcross','dogleg'].includes(event));
    if (route) record.flatsRoute = route;
    const [first, second] = result.impacts;
    if (hole.shallow && first?.kind === 'skipBounce' && second) {
      const {x, y, kind} = second;
      record.secondTouch = {x, y, kind};
    }
    return record;
  }
  function updateAim() {
    angle = (angle % 360 + 360) % 360;
    $('bearing').value = Math.round(angle) + '°';
    $('power').value = power;
    $('putt').setAttribute('aria-pressed', String(club === 'putt'));
    $('chip').setAttribute('aria-pressed', String(club === 'chip'));
    $('skip').hidden = !Links.canSkip(hole, journal.lie);
    $('skip').setAttribute('aria-pressed', String(club === 'skip'));
    $('backspin').hidden = !(hole.spinGreen || hole.islet || journal.lie.backspinUnlocked);
    $('backspin').disabled = !!anim || journal.lie.holed || club !== 'chip';
    $('backspin').setAttribute('aria-pressed', String(club === 'chip' && backspin));
    $('backspin').textContent = club === 'chip' ? 'Backspin · ' + (backspin ? 'on' : 'off') : 'Backspin · chip only';
    // Teach the first bank up to contact. The player still has to judge the rebound.
    const preview = journal.lie.holed ? null : Links.shoot(hole, journal.lie, stroke());
    bankContact = hole.id === 1 && !journal.lie.qualified && club === 'putt' &&
      preview?.impacts.find(impact => impact.kind === 'bank');
    guide = preview ? preview.frames.slice(0, bankContact?.frameIndex ?? 13) : [];
    bankLabel = '';
    if (bankContact) {
      // A putt can glance off the bellhouse before reaching the rail.
      let travel = 0;
      for (let i = 0; i < bankContact.frameIndex; i++) travel += distance(guide[i], guide[i + 1] || bankContact);
      bankLabel = yards(travel);
    }
    const label = stackedDesk.matches && hole.id === 1 ? $(club).textContent + ' power' : 'Power';
    if (powerLabel.textContent !== label) powerLabel.textContent = label;
    if (hole.id === 1 && !journal.lie.qualified && preview) {
      // Only suggest more power if this bearing can actually ring the bell.
      const short = club === 'putt' && !bankContact && power < 100 &&
        Links.shoot(hole, journal.lie, { ...stroke(), power: 100 }).events.includes('bank');
      const hit = preview.events.includes('splash') ? 'Rail then water' : 'Hits rail';
      $('water-readout').textContent = club !== 'putt' ? 'Putt needed' :
        bankContact ? hit : short ? 'Add power' : 'Misses rail';
      // On a landscape phone the desk is visible before the key below the chart.
      if (!journal.lie.strokes) {
        readout = club !== 'putt' ? 'Choose Putt to ring the brass rail.' :
          bankContact && preview.events.includes('splash') ? 'Rail then water. Change aim or power.' :
          short ? 'Add power to reach the brass rail.' : 'Tap the brass rail. Putt to open the cup.';
        if ($('notice').textContent !== readout) $('notice').textContent = readout;
      }
    }
    touchdown = club !== 'putt' && preview?.impacts[0];
    rollout = preview?.rollout;
    deckMotion = preview?.deckMotion;
    const lastImpact = preview?.impacts[preview.impacts.length - 1];
    landingSplash = !rollout && lastImpact?.kind === 'splash' ? lastImpact : null;
    const flats = preview && flatsRecord(preview);
    waterLanding = flats?.secondTouch;
    carryLabel = touchdown ? yards(distance(journal.lie, touchdown)) : '';
    let range = '';
    if (preview && club === 'putt') range = yards(preview.flatPuttRange) + ' on flat turf';
    else if (touchdown) range = carryLabel + ' to ' + surfaceName[touchdown.kind];
    $('strength').value = range ? power + '% · ' + range : power + '%';
    $('carry-key').hidden = !touchdown;
    const water = preview && flatsRead(preview.state, {
      ...flats, contact:lastImpact, firstKind:touchdown?.kind, club
    });
    const ground = groundRead(preview);
    const deck = preview && deckRead(deckAction(journal.lie, preview),
      deckMotion?.aboard ? distance(deckMotion.from, deckMotion.to) : undefined, preview.events.includes('splash'));
    $('deck-key').textContent = deck || (!touchdown && water) || '';
    $('deck-key').hidden = !$('deck-key').textContent;
    $('carry-key').textContent = !stackedDesk.matches && touchdown && (ground || water) ? '◎ ' + range + ' · ' + (ground || water) : '◎ First contact';
    $('ground-read').value = ground || deck || water || '';
    $('ground-read').hidden = !$('ground-read').value;
    redraw();
  }
  function nextTarget() {
    const lie = journal.lie;
    if (lie.qualified) return cupPosition();
    if (hole.id === 1) return {x:298, y:106};
    if (hole.beam) {
      if (lie.rodeBeam && lie.level) {
        if (Links.onDeck(hole, lie)) return cupPosition();
        const low = center(hole.deck);
        return {x:low.x + hole.deck.dx, y:low.y + hole.deck.dy};
      }
      return hole.paddle;
    }
    if (hole.spinGreen) return onCatchGreen(lie) ? cupPosition() : center(hole.spinGreen);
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
      if (beyondMarketGate(lie)) return {x:dock.gate.x - 30, y:dock.gate.y + dock.gate.h / 2};
      return center(dock.gate && !lie.dockGate ? dock.gate : dock.berth);
    }
    if (hole.staircase) return center(hole.staircase[lie.stairStage] || hole.homeQuay);
    if (hole.causeway) {
      const lane = hole.causeway.lanes[lie.level];
      const y = lane.y + lane.h / 2;
      const needsEntry = lie.x >= lane.x && !lie.onCauseway;
      return { x: needsEntry || Math.abs(lie.y - y) > lane.h / 2 ? lane.x - 52 : lane.x + lane.w + 18, y };
    }
    if (atSkipApproach(lie)) {
      return {x:hole.shallow.x + hole.shallow.w / 2, y:hole.tee.y};
    }
    if (hole.doglegGate) {
      const gate = hole.doglegGate;
      if (needsDryTurn(lie)) return {x:center(hole.doglegElbow).x, y:center(gate).y};
      return {x:gate.x + (lie.x >= gate.x ? -24 : gate.w + 24), y:gate.y + gate.h / 2};
    }
    if (hole.reedRaft && !(lie.rodeRaft && Links.onDeck(hole, lie))) {
      const d = hole.deck;
      return {x:d.x + d.dx * lie.level + d.w / 2, y:d.y + d.dy * lie.level + d.h / 2};
    }
    if (hole.crossCurrent && !(lie.rangBuoy && Links.onBellBerth(hole, lie))) {
      return {x:hole.crossCurrent.x + hole.crossCurrent.w / 2, y:hole.tee.y};
    }
    return cupPosition();
  }
  function flatsClub(lie) {
    if (lie.qualified) return;
    if (atSkipApproach(lie)) return 'skip';
    if (onFarStoneBank(lie) || returnFromTernGreen(lie)) return 'chip';
    if (hole.causeway || hole.doglegGate) return 'putt';
  }
  function prepare() {
    const target = hole.id === 3 && !journal.lie.qualified ? hole.paddle : nextTarget();
    angle = Math.atan2(target.y - journal.lie.y, target.x - journal.lie.x) * 180 / Math.PI;
    power = 54;
    club = flatsClub(journal.lie) || ((hole.beam && !journal.lie.qualified && journal.lie.level && (journal.lie.rodeBeam || Links.onDeck(hole, journal.lie))) ||
      hole.spinGreen || hole.reedRaft || (hole.tipDeck && !journal.lie.qualified && (!Links.onDeck(hole, journal.lie) || journal.lie.tipped)) || (hole.staircase && !journal.lie.qualified) ||
      (hole.crossCurrent && journal.lie.rangBuoy && !journal.lie.qualified) ? 'chip' : 'putt');
    backspin = false;
    readout = journal.lie.holed ? 'Completed scorecard restored.' :
      !journal.lie.qualified && onCatchGreen(journal.lie) ? catchRecovery : 'Tap or drag on the chart to aim.';
    updateAim();
  }
  function renderBook() {
    $('sound').textContent = journal.sound ? 'Sound on' : 'Sound off';
    $('sound').setAttribute('aria-pressed', String(journal.sound));
    // The journal already holds the settled shot in case of reload. Reveal its card at the cup.
    if (anim) {
      $('post').disabled = true;
      return;
    }
    const count = Object.keys(journal.cards).length;
    $('book-count').textContent = count + ' / 20 holes';
    $('total').textContent = Journal.total(journal).toLocaleString();
    $('cards').replaceChildren();
    $('hole-picker').replaceChildren();
    let list;
    for (const item of holes) {
      if ((item.id - 1) % 4 === 0) {
        const heading = document.createElement('h2');
        heading.textContent = islandName(item) + ' scorecard';
        list = document.createElement('ol');
        list.start = item.id;
        $('cards').append(heading, list);
      }
      const card = journal.cards[item.id];
      const row = document.createElement('li');
      row.textContent = item.name + (card ? ' · ' + card.points.toLocaleString() + ' pts · best ' + strokeCount(card.leastStrokes) +
        ' (' + Links.holeResult(item, card.leastStrokes) + ')' + (card.stamp ? ' · stamped' : '') : ' · unscored');
      list.append(row);
      const option = new Option(number(item.id) + ' · ' + item.name, item.id);
      option.disabled = item.id > Journal.unlocked(journal);
      $('hole-picker').add(option);
    }
    $('hole-picker').value = hole.id;
    $('passage').textContent = journal.lastHomecoming ? 'The ferry came home from ' + berthName(journal.lastHomecoming) + '. The morning run now calls at all five islands.' :
      journal.pilotDock ? 'The pilot is waiting at ' + berthName(journal.pilotDock) + '. Play the three landings of The Homeward Stair to bring the ferry home.' :
      journal.cards[16] ? 'The bell buoy marks a safe landing at Glassbird Flats. The ferryman has given you the skip club. Take it back to an earlier tee to skim a crossing.' :
      journal.cards[12] ? 'Tinwhistle Mill landing is open. The millwright has fitted your wedge for backspin. Choose any earlier tee, select Chip and switch backspin on for a shorter rollout.' :
      journal.cards[8] ? 'Gull Post and Orchard Steps are open. The ferry can collect the apple harvest. For a quicker return to Pippin Sluice, finish the barge hole with the upper pool low, then play through Twin Spillways again.' :
      journal.cards[4] ? 'Gull Post landing is open. The ferry can call at its first island.' : 'Clear all four Gull Post holes to reopen the first landing.';
    $('next-islands').textContent = journal.homecomings?.length === 2 ? 'Both pilot approaches are charted.' :
      journal.lastHomecoming ? 'To chart the other homecoming, replay Pilot’s Fork, drain ' + berthName(journal.lastHomecoming === 'north' ? 'south' : 'north') + ' and sail through the Stair again.' : '';
    const score = Journal.total(journal);
    $('post').disabled = fileMode || !score || posting || score <= journal.posted;
    if (!posting) {
      $('board-message').textContent = fileMode ? 'Local scorecard. Online posting requires the hosted arcade.' :
        !score ? 'Hole out to enter a score.' : score <= journal.posted ? 'Your current best is on the board.' : '';
    }
  }
  function refresh() {
    const lie = anim ? anim.start : journal.lie;
    document.querySelector('.shell').dataset.hole = hole.id;
    const flag = Links.cupAt(hole, lie.level);
    $('flag-range').textContent = lie.holed ? '⚑ Holed' : '⚑ ' + yards(distance(lie, flag)) + ' to cup';
    $('carry-key').hidden = !!anim || !touchdown;
    $('deck-key').hidden = !!anim || !$('deck-key').textContent;
    $('ground-read').hidden = !!anim || !$('ground-read').value;
    const record = !anim && journal.lastStroke;
    $('last-contact-key').hidden = !record?.contact;
    $('last-shot').hidden = !record;
    if (record) {
      const parts = ['Last ' + record.club];
      if (record.firstKind) parts.push(surfaceName[record.firstKind] + ' at ' + yards(record.carry));
      if (Number.isFinite(record.roll)) parts.push(yards(record.roll) + ' rolled');
      if (record.deckAction) parts.push(deckRead(record.deckAction, record.deckTravel, record.penalty));
      const water = flatsRead(lie, record);
      if (water) parts.push(water);
      const surface = surfaceName[Links.surface(hole, lie, lie.level)];
      parts.push(lie.holed ? 'In the cup' : (record.penalty ? 'Penalty drop on ' : 'At rest on ') + surface);
      $('last-shot').textContent = parts.join(' · ');
    }
    $('hole-number').textContent = islandName(hole) + ' · Hole ' + number(hole.id) + ' of ' + holes.length;
    $('hole-name').textContent = hole.name;
    $('par').textContent = 'Par ' + hole.par;
    const counted = anim ? lie.strokes + 1 : lie.strokes;
    $('chart-strokes').textContent = strokeCount(counted);
    $('strokes').textContent = counted;
    const resultName = lie.holed ? Links.holeResult(hole, lie.strokes) : '';
    $('score-note').textContent = resultName || (record?.penalty ? 'Last shot +1 penalty' : '');
    $('score-note').hidden = !$('score-note').textContent;
    $('brief').textContent = hole.hint;
    if (hole.id === 1) {
      $('brief').textContent = lie.qualified ? 'Cup open. Play to the flag.' :
        'Tap the brass rail to aim. Putt against it to open the cup.';
    }
    if (hole.slope && lie.qualified) {
      const lip = hole.rails.find(rail => rail.kind === 'lip');
      $('brief').textContent = lip && lie.x <= lip.x + lip.w ? 'Cup open. Chip past the lip to get back to the flag side.' :
          'Cup open. Read the slope and putt to the flag.';
    }
    if (hole.spinGreen && lie.strokes && !lie.qualified) {
      $('brief').textContent = onCatchGreen(lie) ? catchRecovery :
        'From this bank, chip onto the green between the spillways with backspin. Bring the ball to rest there to open the cup.';
    }
    if (hole.sandbar && lie.skipUnlocked && lie.level && !lie.qualified) {
      $('brief').textContent = 'Play the high quay, drain the basin, or skip off the pale flooded sandbar from its west bank to reach the far shore.';
    }
    if (lie.passage === 'skim') $('brief').textContent = lie.holed ? 'Flooded sandbar passage filed in the pilot book.' : 'Flooded sandbar crossed. Cup open. Play to the flag.';
    if (hole.barge && lie.level === 1 && !lie.qualified) {
      $('brief').textContent = 'The fruit barge is afloat. Chip onto its deck and keep the ball aboard to open the cup.';
    } else if (hole.islet && lie.poolFed && !lie.qualified) {
      const s = hole.islet;
      const aboard = lie.x >= s.x && lie.x <= s.x + s.w && lie.y >= s.y && lie.y <= s.y + s.h;
      $('brief').textContent = aboard ? 'Putt east from this islet across the stone bridge to open the cup.' :
        'The lower islet is exposed. Land on it, then putt east across the stone bridge.';
    }
    if (hole.island === 'Tinwhistle Mill' && !lie.qualified) {
      if (hole.race && lie.raceReversed) $('brief').textContent = 'The race now runs inland. Roll or land in its channel to ride the water back onto the fairway.';
      else if (hole.race && lie.level) {
        const returnToPaddle = lie.x >= hole.race.x + hole.race.w ? 'Chip back to the striped paddle on the west bank.' : 'Hit the striped paddle on the west bank.';
        $('brief').textContent = 'The tide already runs inland. ' + returnToPaddle + ' Drain the pond, then refill it to reverse the race yourself.';
      }
      if (hole.beam) {
        const aboard = Links.onDeck(hole, lie);
        if (lie.rodeBeam && lie.level) {
          $('brief').textContent = aboard ? 'You rode under the beam. Chip from this raised deck onto the mill green.' :
            'Chip back aboard the raised deck, then chip from it onto the mill green.';
        } else if (lie.level) {
          $('brief').textContent = aboard ? 'The approach is still sealed. Chip back to the west quay. Lower the deck with the paddle, then ride under the beam on a clean stroke.' :
            'The lighter is at the upper berth. Strike the west paddle to bring it down, then ride beneath the beam.';
        }
      }
      if (hole.hoist && lie.level) $('brief').textContent = 'The cup arrived alongside on the last tide. Drain the pond with the paddle, then strike it again to power the hoist yourself.';
    }
    if (hole.reedRaft && lie.rodeRaft && !lie.qualified) {
      $('brief').textContent = Links.onDeck(hole, lie) ? 'From the reed raft, chip onto the flag green. Keep the flight clear of the nesting ropes.' :
        'The raft has drifted away. Chip back onto the lashed reeds, then play from the raft to the flag green.';
    }
    if (hole.causeway && !lie.qualified) {
      const lane = hole.causeway.lanes[lie.level];
      const side = lie.level ? 'north' : 'south';
      if (lie.onCauseway && within(lie, lane)) $('brief').textContent = 'Your crossing counts from here. Putt east along the ' + side + ' stones onto the far bank to open the cup.';
      else if (onFarStoneBank(lie)) $('brief').textContent = 'Return to the west bank with a chip across the water. Then putt east along the ' + side + ' stones to open the cup.';
      else if (within(lie, lane)) $('brief').textContent = 'Putt west along these stones to the bank. Then enter the ' + side + ' lane with a putt from the west and roll across to open the cup.';
      else $('brief').textContent = 'Line up west of the ' + side + ' stones and putt east along them. You can stop on the lane and finish with a second putt. The west paddle swaps the two lanes.';
    }
    if (hole.doglegGate && !lie.qualified && lie.y >= hole.doglegGate.y && lie.x < hole.doglegGate.x) {
      $('brief').textContent = 'Putt east through the striped gate on this dry bend to open the cup.';
    } else if (hole.doglegGate && !lie.qualified && lie.x >= hole.doglegGate.x) {
      $('brief').textContent = needsDryTurn(lie) ? 'Putt down to the corner of the dry bend. From the corner, play west past the striped gate and then putt east through it.' :
        returnFromTernGreen(lie) ? 'Cup sealed. Chip to the west side of the striped gate on the southern bend, then putt east through it.' :
        'Cup sealed. Follow the southern bend to the west side of the striped gate, then putt east through it.';
    }
    if (hole.crossCurrent && lie.rangBuoy && !lie.qualified) {
      $('brief').textContent = Links.onBellBerth(hole, lie) ? 'The bell has rung. Chip from its stone berth to the lee green around the southwest flag.' :
        'Catch the cross-current again to return to the bell berth, then chip southwest to the lee green.';
    }
    if (hole.island && lie.qualified) {
      $('brief').textContent = onCatchGreen(lie) ? 'Cup open. Carry the far spillway to reach the flag.' : 'Cup open. Play to the flag.';
    }
    if (hole.island === 'Homecoming Narrows') {
      if (hole.splitLocks) {
        $('water-readout').textContent = ['Both sills under water', 'West sill raised', 'Both sills raised'][lie.splitStage];
        if (lie.splitStage === 1) $('brief').textContent = 'The west sill is up. On the middle island, putt over the northern paddle to raise the east sill.';
        if (lie.splitStage === 2 && !lie.qualified) $('brief').textContent = 'Line up on the middle island and putt east across the raised sill. You can finish the crossing in a second putt.';
        if (lie.onSplitBridge) $('brief').textContent = 'Finish the crossing with a putt east from this sill onto the flag green.';
      } else if (hole.tipDeck) {
        $('water-readout').textContent = lie.tipped ? 'Mooring dry · Deck tipped' : 'Repair deck afloat';
        if (!lie.qualified && Links.onDeck(hole, lie)) $('brief').textContent = lie.tipped ? 'Chip from this deck onto the far green and stop on the turf to open the cup.' : 'Putt over the striped cleat and keep the ball aboard. The drying mooring will tip the deck.';
        if (!lie.qualified && lie.tipped && !Links.onDeck(hole, lie)) $('brief').textContent = 'Chip back aboard the tipped deck. From there, chip onto the flag green.';
      } else if (hole.pilotDocks) {
        $('water-readout').textContent = lie.dock ? berthName(lie.dock) + ' drained' : 'Both berths flooded';
        if (lie.dock && !lie.qualified) $('brief').textContent = lie.dock === 'south' && !lie.dockGate ?
          'Putt through the striped gate on the southern market quay before landing on the drained berth.' :
          'Stop on the exposed berth at ' + berthName(lie.dock) + ' to file the pilot’s route. Then play on to the flag.';
        if (beyondMarketGate(lie)) $('brief').textContent = marketRecovery;
      } else if (hole.staircase) {
        $('water-readout').textContent = berthName(lie.dock) + ' · ' + lie.stairStage + '/3 locks';
        $('brief').textContent = lie.stairStage === 3 ? 'The last lock is open. Putt to the flag on the home quay to bring the ferry alongside.' :
          'Stop on landing ' + (lie.stairStage + 1) + ' to lift the ferry. A shot over the landing leaves the boat waiting.';
      }
    } else if (hole.island === 'Orchard Steps') {
      $('water-readout').textContent = lie.level ? 'Upper full · Lower drained' : 'Upper low · Lower full';
      if (hole.barge) $('water-readout').textContent += lie.level ? ' · Barge afloat' : ' · Paddle floats barge';
      if (hole.islet) $('water-readout').textContent += lie.level ? ' · Island exposed' : ' · Paddle exposes island';
    } else if (hole.island === 'Glassbird Flats') {
      if (hole.causeway) $('water-readout').textContent = lie.level ? 'North lane passable · South deep' : 'South lane passable · North deep';
      if (hole.shallow) $('water-readout').textContent = 'Pale pool · One water bounce';
      if (hole.reedRaft) $('water-readout').textContent = lie.level ? 'Raft at northeast berth' : 'Raft at southwest berth';
      if (hole.crossCurrent) $('water-readout').textContent = 'Cross-current → bell berth';
    } else if (hole.island === 'Tinwhistle Mill') {
      $('water-readout').textContent = lie.level ? 'Millpond high' : 'Millpond low';
      if (hole.race) $('water-readout').textContent += lie.level ? ' · Race runs inland' : ' · Race runs out to sea';
      if (hole.beam) $('water-readout').textContent += lie.level ? ' · Deck at upper berth' : ' · Deck at lower berth';
      if (hole.hoist) $('water-readout').textContent += lie.level ? ' · Cup at the quay' : ' · Cup across the water';
    } else if (hole.id === 1) {
      if (anim) $('water-readout').textContent = 'In play';
      else if (lie.qualified) $('water-readout').textContent = lie.holed ? 'Cup filed' : 'Cup open';
    } else {
      $('water-readout').textContent = lie.level ? 'Inner high · Outer low' : 'Inner low · Outer high';
      if (hole.paddle) $('water-readout').textContent += lie.level ? ' → Paddle lowers inner' : ' → Paddle raises inner';
    }
    $('stamp').textContent = lie.marked ? 'Inked' : 'Open';
    $('cup-state').textContent = lie.holed ? 'Filed' : lie.qualified ? 'Open' : 'Sealed';
    if (lie.holed) {
      $('brief').textContent = hole.staircase ? 'The ferry is tied up at the home quay. All five island landings are open.' :
        'Hole complete. Next tee · ' + holes[hole.id].name + '.';
    }
    chart.setAttribute('aria-disabled', String(lie.holed));
    chart.setAttribute('aria-label', hole.name + '. ' + (lie.holed ? resultName + ', ' + strokeCount(counted) + '. ' + $('brief').textContent :
      $('brief').textContent + ' Tap to aim, or use arrows and Space.'));
    $('notice').textContent = readout;
    for (const id of ['putt','chip','skip','power','left','right','strike']) $(id).disabled = !!anim || lie.holed;
    $('backspin').disabled = !!anim || lie.holed || club !== 'chip';
    $('replay').disabled = !!anim;
    $('strike').hidden = lie.holed;
    $('result-panel').hidden = !lie.holed;
    if (lie.holed) {
      $('result-title').textContent = hole.staircase ? 'The ferry is home' : hole.id % 4 === 0 ? islandName(hole) + ' landing open' : 'Hole entered in the pilot book';
      const passages = { quay: 'high quay', sandbar: 'sandbar', skim: 'flooded sandbar' };
      const arrival = hole.staircase ? 'From ' + berthName(lie.dock) + ', through three locks to the home quay. ' : '';
      const points = Links.points(hole, lie);
      const best = journal.cards[hole.id];
      const otherBest = best.points > points || best.leastStrokes < lie.strokes;
      $('result-copy').textContent = arrival + (lie.passage ? 'Via the ' + passages[lie.passage] + '. ' : '') +
        resultName + ' · ' + strokeCount(lie.strokes) + ' · ' + points.toLocaleString() + ' points' + (lie.marked ? ' · pilot stamp' : '');
      $('result-best').hidden = !otherBest;
      $('result-best').textContent = otherBest ? 'Fewest strokes · ' + best.leastStrokes + ' (' + Links.holeResult(hole, best.leastStrokes) +
        '). Highest score · ' + best.points.toLocaleString() + ' points.' : '';
      $('advance').textContent = hole.id === holes.length ? 'Open tour scorecard' : 'Next · ' + holes[hole.id].name;
    }
    renderBook();
    redraw();
  }
  function enter(id) {
    if (anim || !Journal.enter(journal, id)) return;
    const previousIsland = islandName(hole);
    hole = holes.find(item => item.id === id);
    if (islandName(hole) !== previousIsland) {
      Audio.unlock();
      Audio.play('islandBell', islandName(hole));
    }
    save();
    prepare();
    refresh();
    chart.focus({ preventScroll: true });
    frameChart($('hole-number'));
  }
  function finish(animation) {
    anim = null;
    const events = animation.result.events;
    const notes = [];
    const narrowsNotes = {
      splitWest:'West sill raised.', splitEast:'East sill raised.', splitCross:'Both locks aligned. Cup open.',
      deckTip:'The deck tipped and rolled the ball to its toe.', tipApproach:'Landed from the repair deck. Cup open.',
      drainNorth:'Lantern Dock drained.', drainSouth:'Fishmarket Steps drained.', pilotGate:'Market gate crossed.',
      pilotBerth:'Pilot aboard. Cup open.', stair1:'The ferry rose through lock 1.', stair2:'The ferry rose through lock 2.',
      stair3:'The ferry cleared lock 3. Play the home-quay putt.', ferryHome:'The ferryman sounds the homecoming horn.'
    };
    for (const cue of events) if (narrowsNotes[cue]) notes.push(narrowsNotes[cue]);
    if (events.includes('bank')) notes.push(hole.wheel ? 'Bank struck.' : 'The bell rang. Cup open.');
    if (events.includes('lip')) notes.push('Dune lip cleared.');
    if (events.includes('raceReturn')) notes.push('The inland current returned your ball to the fairway.');
    if (events.includes('raceOut')) notes.push('The outgoing race swept the ball away.');
    if (events.includes('paddle')) {
      if (hole.islet || hole.barge) notes.push(journal.lie.level ? 'Upper pool filled.' : 'Upper pool drained.');
      else if (hole.causeway) notes.push(journal.lie.level ? 'The north lane is passable.' : 'The south lane is passable.');
      else if (hole.island === 'Tinwhistle Mill') notes.push(journal.lie.level ? 'Millpond raised.' : 'Millpond drained.');
      else notes.push(journal.lie.level ? 'Inner basin raised.' : 'Inner basin drained.');
    }
    if (events.includes('ride') && !hole.beam && !hole.reedRaft) notes.push(hole.barge ? 'Fruit barge carried your lie.' : 'Pontoon carried your lie.');
    if (events.includes('causewayCross') && journal.lie.qualified) notes.push('Across the sounding stones. Cup open.');
    if (events.includes('skipBounce')) notes.push('The iron skipped once off the shallows.');
    if (events.includes('skipAcross') && journal.lie.qualified) notes.push('Carried the far bank. Cup open.');
    if (events.includes('dogleg') && journal.lie.qualified) notes.push('Through the dry gate. Cup open.');
    if (events.includes('raftDrift')) notes.push('The reed raft carried the ball to its other berth.');
    if (events.includes('nest')) notes.push('Inside the nesting ropes. Play again from the previous lie with one penalty stroke.');
    if (events.includes('raftApproach') && journal.lie.qualified) notes.push('Landed clear of the nests. Cup open.');
    if (events.includes('bellBuoy')) notes.push('The cross-current carried the ball to the bell. Play back to the lee green.');
    if (events.includes('leeReturn') && journal.lie.qualified) notes.push('Returned to the sheltered green. Cup open.');
    if (events.includes('spoke') && journal.lie.qualified) notes.push('Banked through the open spoke. Cup open.');
    if (events.includes('raceReversed')) notes.push('The millrace now feeds the fairway.');
    if (events.includes('beamRide')) notes.push('Rode under the beam. Chip off the raised deck.');
    if (events.includes('beamHit')) notes.push('The low beam caught the chip.');
    if (hole.beam && !journal.lie.qualified && journal.lie.level && journal.lie.rodeBeam && !Links.onDeck(hole, journal.lie)) {
      notes.push('Chip back aboard the upper deck to play the approach.');
    }
    if (hole.beam && !journal.lie.qualified && journal.lie.level && journal.lie.rodeBeam && Links.onDeck(hole, journal.lie) && !events.includes('beamRide')) {
      notes.push('From this deck, chip onto the mill green.');
    }
    if (events.includes('deckLaunch') && journal.lie.qualified) notes.push('Landed from the raised deck. Cup open.');
    if (events.includes('hoistUp')) notes.push('The hoist brought the cup alongside.');
    if (events.includes('hoistDown')) notes.push('The cup has swung away from the quay.');
    if (events.includes('rampReturn')) notes.push('Rolled back to the foot. Try a stronger putt.');
    if (events.includes('ramp') && journal.lie.qualified) notes.push('Stone ramp climbed. Cup open.');
    if (events.includes('barge')) notes.push('Landed aboard the fruit barge. Cup open.');
    if (events.includes('spinStop')) notes.push('Held the green between the chutes. Cup open.');
    if (!journal.lie.qualified && onCatchGreen(journal.lie)) notes.push(catchRecovery);
    if (events.includes('poolFed')) notes.push('Lower island exposed. Play a putt from it.');
    if (events.includes('isletPutt') && journal.lie.qualified) notes.push('Island putt made. Cup open.');
    if (events.includes('splash') && !events.includes('nest')) {
      let miss = events.includes('chute') ? 'Into the spillway.' : 'Water.';
      if (events.includes('skipBounce') && hole.shallow) {
        const second = journal.lastStroke?.secondTouch;
        miss = second && second.kind !== 'splash' ? 'The skip landed on shore and rolled back into water. Leave room for the roll.' :
          second && within(second, hole.shallow)
          ? 'The second contact fell short of shore. Add power or take the dry bend.'
          : 'The skip missed the far green. Aim across the pale pool or take the dry bend.';
      }
      notes.push(miss + ' Recovery costs one extra stroke.');
    }
    if (events.includes('stamp')) notes.push('Pilot stamp inked.');
    if (journal.lie.passage && !animation.start.passage) notes.push('Ferry passage charted.');
    if (events.includes('cup')) notes.push('Holed out.');
    if (beyondMarketGate(journal.lie)) notes.push(marketRecovery);
    if (hole.staircase && journal.lie.stairStage === 3 && !journal.lie.holed) {
      if (events.includes('stair3')) club = 'putt';
      else if (club !== 'putt') notes.push('The ferry waits for a putt. Select Putt and roll the ball into the home cup.');
    }
    readout = notes.join(' ') || (journal.lie.qualified ? 'Cup open. Play to the flag.' :
      'Cup sealed. ' + hole.requirement + (hole.island === 'Homecoming Narrows' ? '.' : ' needed.'));
    const target = nextTarget();
    club = hole.id === 1 && !journal.lie.qualified ? 'putt' : flatsClub(journal.lie) || club;
    if (!journal.lie.holed) angle = Math.atan2(target.y - journal.lie.y, target.x - journal.lie.x) * 180 / Math.PI;
    updateAim();
    refresh();
  }
  function step(time) {
    if (!anim) return;
    const frames = anim.result.frames;
    const last = frames.length - 1;
    const clock = Math.max(0, Math.floor((time - anim.time) * 0.06));
    // Keep the impact on screen before returning a lost ball to its saved lie.
    const hold = anim.hold;
    const holding = hold && clock >= hold.frameIndex && clock < hold.frameIndex + 18;
    const pastHold = hold && clock >= hold.frameIndex + 18;
    const index = holding ? hold.frameIndex : Math.min(last, pastHold ? clock - 18 : clock);
    const current = frames[index];
    anim.ball = holding ? { ...current, x: hold.x, y: hold.y } : current;
    const trailStart = Math.max(0, index - 12, pastHold ? hold.frameIndex + 1 : 0);
    anim.trail = frames.slice(trailStart, index).concat(anim.ball);
    while (anim.nextImpact < anim.result.impacts.length && anim.result.impacts[anim.nextImpact].frameIndex <= index) {
      anim.recent = anim.result.impacts[anim.nextImpact++];
    }
    anim.impact = anim.recent && { ...anim.recent, age: (holding ? clock : index) - anim.recent.frameIndex
      + (pastHold && anim.recent.frameIndex <= hold.frameIndex ? 18 : 0) };
    while (anim.nextCue <= index) {
      const frame = anim.result.frames[anim.nextCue++];
      for (const cue of frame.cues || []) Audio.play(cue, islandName(hole));
    }
    redraw();
    if (holding || index < last) requestAnimationFrame(step);
    else finish(anim);
  }
  function shoot() {
    if (anim || journal.lie.holed) return;
    Audio.unlock();
    const start = journal.lie;
    const result = Links.shoot(hole, start, stroke());
    const contact = result.impacts[result.impacts.length - 1];
    const record = { club, penalty: result.state.strokes > start.strokes + 1, ...flatsRecord(result) };
    const action = deckAction(start, result);
    if (action) record.deckAction = action;
    if (result.deckMotion?.aboard) record.deckTravel = distance(result.deckMotion.from, result.deckMotion.to);
    if (contact) record.contact = { x: contact.x, y: contact.y, kind: contact.kind };
    const first = result.impacts[0];
    if (club === 'putt') record.roll = result.roll;
    else if (first) {
      record.carry = distance(start, first);
      record.firstKind = first.kind;
      if (result.rollout) record.roll = result.rollout.distance;
    }
    Journal.settle(journal, hole, result.state, record);
    save();
    const penaltyContact = contact?.kind === 'splash' || contact?.kind === 'nest';
    // A lost shot may have opened a sluice. Show the splash before its water-transfer frames.
    const quickCup = contact?.kind === 'cup' && result.frames.length - contact.frameIndex < 18;
    const hold = penaltyContact || quickCup ? contact : null;
    let exitFrom;
    if (contact?.kind === 'splash' && !within(contact, chartBounds)) {
      // Follow the actual exit segment, including a ball that banked or rolled into water.
      for (let i = contact.frameIndex; i >= 0; i--) {
        if (within(result.frames[i], chartBounds)) {
          exitFrom = result.frames[i];
          break;
        }
      }
    }
    anim = { start, result, ball: result.frames[0], time: performance.now(), nextCue: 0, nextImpact: 0, hold, exitFrom };
    readout = 'Ball in play…';
    refresh();
    frameChart(chart);
    requestAnimationFrame(step);
  }
  function aimAt(event) {
    if (anim || journal.lie.holed) return;
    const rect = chart.getBoundingClientRect();
    const x = (event.clientX - rect.left) * 720 / rect.width;
    const y = (event.clientY - rect.top) * 450 / rect.height;
    angle = Math.atan2(y - journal.lie.y, x - journal.lie.x) * 180 / Math.PI;
    updateAim();
  }
  chart.addEventListener('pointerdown', event => {
    if (journal.lie.holed || !event.isPrimary || event.button !== 0) return;
    chart.setPointerCapture(event.pointerId);
    aimAt(event);
  });
  chart.addEventListener('pointermove', event => { if (chart.hasPointerCapture(event.pointerId)) aimAt(event); });
  function turn(degrees) { angle += degrees; updateAim(); }
  $('left').onclick = () => turn(-2);
  $('right').onclick = () => turn(2);
  $('putt').onclick = () => { club = 'putt'; updateAim(); };
  $('chip').onclick = () => { club = 'chip'; updateAim(); };
  $('skip').onclick = () => { club = 'skip'; updateAim(); };
  $('backspin').onclick = () => { backspin = !backspin; updateAim(); };
  powerInput.oninput = () => {
    power = Number(powerInput.value);
    updateAim();
    if (powerPointer === null) framePowerControl();
    else positionPowerPreview();
  };
  powerInput.addEventListener('focus', framePowerControl);
  powerInput.addEventListener('pointerdown', event => {
    if (!stackedDesk.matches || !event.isPrimary || event.button !== 0) return;
    powerPointer = event.pointerId;
    positionPowerPreview();
  });
  window.addEventListener('pointerup', event => {
    if (event.pointerId !== powerPointer) return;
    clearPowerPreview();
    framePowerControl();
    redraw();
  });
  window.addEventListener('pointercancel', event => {
    if (event.pointerId === powerPointer) { clearPowerPreview(); redraw(); }
  });
  $('strike').onclick = shoot;
  document.addEventListener('keydown', event => {
    if (anim || journal.lie.holed || event.ctrlKey || event.altKey || event.metaKey ||
        event.target.closest('input,select,button,summary,a,textarea')) return;
    if (!['ArrowLeft','ArrowRight',' '].includes(event.key)) return;
    event.preventDefault();
    if (event.key === ' ') { if (!event.repeat) shoot(); }
    else turn(event.key === 'ArrowLeft' ? -2 : 2);
  });
  $('advance').onclick = () => {
    if (hole.id < holes.length) enter(hole.id + 1);
    else { $('book').open = true; $('book').scrollIntoView({ block: 'start' }); $('hole-picker').focus({ preventScroll: true }); }
  };
  $('replay').onclick = () => { $('book').open = false; enter(Number($('hole-picker').value)); };
  $('sound').onclick = () => {
    journal.sound = !journal.sound;
    Audio.setEnabled(journal.sound);
    Audio.unlock();
    if (journal.sound) Audio.play('islandBell', islandName(hole));
    save();
    renderBook();
  };
  $('score-form').onsubmit = async event => {
    event.preventDefault();
    const name = $('keeper').value.trim().replace(/[^\w '.!\-]/g, '').slice(0, 20);
    const score = Journal.total(journal);
    if (anim || posting || fileMode || !score || score <= journal.posted) return;
    if (!name) { $('board-message').textContent = 'Enter a keeper name using letters or numbers.'; return; }
    posting = true;
    $('post').disabled = true;
    $('board-message').textContent = 'Checking rank…';
    let message;
    try {
      const rankResponse = await fetch('/api/leaderboard/rank?gameId=turntide-links&score=' + score);
      if (!rankResponse.ok) throw new Error();
      const { rank } = await rankResponse.json();
      if (!Number.isInteger(rank) || rank < 1) throw new Error();
      if (rank > 20) message = 'Outside the top 20. Your local card is saved.';
      else {
        const res = await fetch('/api/leaderboard/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameId: 'turntide-links', score, name }) });
        if (!res.ok) throw new Error();
        const receipt = await res.json();
        if (!receipt.ok) throw new Error();
        journal.posted = Math.max(journal.posted, score);
        save();
        message = 'Score posted · rank ' + (receipt.rank || rank) + '.';
      }
    } catch { message = 'Board unavailable. Your local card is saved.'; }
    finally { posting = false; renderBook(); $('board-message').textContent = message; }
  };
  placePowerControl();
  stackedDesk.addEventListener('change', () => {
    placePowerControl();
    // The journal already contains the settled lie while the stroke is in flight.
    if (!anim) updateAim();
  });
  prepare();
  refresh();
  if (window.ResizeObserver) new ResizeObserver(redraw).observe(chart);
  else window.addEventListener('resize', redraw);
})();
