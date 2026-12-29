/* Prism Warden simulation: data-driven room engine (Region 1 contract, Sep22).
 * Classic script on window.PW. Deterministic: no Math.random, no Date. */
(function (root) {
  'use strict';
  const PW = root.PW = root.PW || {};
  const EPS = 0.000001;
  const TAU = Math.PI * 2;
  const MAX_DEPTH = 8, MAX_SEGMENTS = 96;
  const LEASH = 220, WADE = .45, WADE_HURT = 1.4;
  const CHARGE_TIME = 1.2, DECAY_TIME = .65;
  const GLASS_GRACE = .75, GLASS_CADENCE = 1.6, GLASS_TELEGRAPH = .75;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const length = (x, y) => Math.hypot(x, y);
  const arr = v => Array.isArray(v) ? v : [];
  const num = (v, d) => Number.isFinite(v) ? v : d;
  const PRISM_DIRS = [[1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1], [-Math.SQRT1_2, Math.SQRT1_2],
    [-1, 0], [-Math.SQRT1_2, -Math.SQRT1_2], [0, -1], [Math.SQRT1_2, -Math.SQRT1_2]];
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const EQUIPMENT = {
    'tidal-abbey': [
      { id: 'mobile-reflection', name: 'Drift Mirror', description: 'Move at full speed while reflecting; keep the narrow guard arc.' },
      { id: 'wide-guard', name: 'Shell Guard', description: 'Catch shots across a wider front arc; raised movement stays slow.' }
    ],
    'verdant-aqueduct': [
      { id: 'returning-blade', name: 'Returning Blade', description: 'Hold MIRROR and press SLASH to throw through exposed armor. Catch its return before throwing again. Release Mirror for ordinary slashes and turning mirrors.' },
      { id: 'heavy-strike', name: 'Anchor Edge', description: 'Deal heavier damage at closer range, with slower recovery. Cannot throw.' }
    ],
    'glass-kiln': [
      { id: 'prism-recall', name: 'Recall Tether', description: 'Press PRISM to recall your placed prism from anywhere in the room. Carry one prism.' },
      { id: 'second-prism', name: 'Twin Satchel', description: 'Place two independent prisms. Press PRISM nearby to lift one; walk back to retrieve them.' }
    ],
    'night-observatory': [
      { id: 'burst-stun', name: 'Thunder Lens', description: 'BURST freezes nearby active enemies for two seconds. Star paths last six seconds.' },
      { id: 'lasting-bridge', name: 'Dawn Lens', description: 'BURST keeps star paths open for ten seconds, without the additional enemy stun.' }
    ]
  };
  function equipped(s, region, id) { return !!s.equipment && s.equipment[region] === id; }
  // Shared by input handling, animation and the player's aim guide.
  // Projection and guard use the incoming shot's angle of travel.
  const bladeTypes={
    steel:Object.freeze({reach:54,damage:2,duration:.22,recovery:.43}),
    anchor:Object.freeze({reach:40,damage:3,duration:.34,recovery:.72})
  };
  const guardDot=s=>equipped(s,'tidal-abbey','wide-guard')?-.25:.35;
  const bladeProfile=s=>equipped(s,'verdant-aqueduct','heavy-strike')?bladeTypes.anchor:bladeTypes.steel;
  const cutReach=70,slashDot=.1;
  PW.combat=Object.freeze({guardDot,bladeProfile,cutReach,slashDot});
  function equipmentChoices(s) {
    if (!s || s.status !== 'cleared' || !s.flags || !s.flags['beacon:' + s.regionId]) return [];
    return arr(EQUIPMENT[s.regionId]).map(choice => Object.assign({}, choice));
  }
  function chooseEquipment(s, id) {
    if (!equipmentChoices(s).some(choice => choice.id === id)) return false;
    if (!s.equipment || typeof s.equipment !== 'object' || Array.isArray(s.equipment)) s.equipment = {};
    if (s.equipment[s.regionId]) return s.equipment[s.regionId] === id;
    s.equipment[s.regionId] = id;
    return true;
  }
  const RESTORATION = [
    { id: 'channels', name: 'Restore the channels', description: 'Keep the Crown\u2019s burst-revealed star spans open permanently. Telescope-aligned bridges still need turning.' },
    { id: 'beacons', name: 'Strengthen the beacons', description: 'Recharge stored light twice as fast in the Crown and keep the Eclipse Keeper exposed 1.5 seconds longer.' }
  ];
  function restorationChoices(s) {
    return s && s.status === 'cleared' && s.regionId === 'night-observatory' && s.flags &&
      s.flags['beacon:night-observatory'] ? copy(RESTORATION) : [];
  }
  function chooseRestoration(s, id) {
    if (!restorationChoices(s).some(choice => choice.id === id)) return false;
    if (s.flags['restoration-choice']) return s.flags['restoration-choice'] === id;
    s.flags['restoration-choice'] = id;
    return true;
  }
  function restored(s, id) { return s.regionId === 'drowned-crown' && s.flags['restoration-choice'] === id; }

  // Slab intersection handles parallel rays, origins inside a wall, and corners.
  function raySegment(x, y, dx, dy, rects, max) {
    const magnitude = length(dx, dy);
    const limit = Number.isFinite(max) ? Math.max(0, max) : 1600;
    let distance = limit, hit = null;
    if (magnitude > EPS) {
      dx /= magnitude; dy /= magnitude;
      for (const rect of rects || []) {
        if (rect.open) continue;
        let near = -Infinity, far = Infinity, valid = true;
        for (const [origin, direction, low, high] of [
          [x, dx, rect.x, rect.x + rect.w], [y, dy, rect.y, rect.y + rect.h]
        ]) {
          if (Math.abs(direction) < EPS) {
            if (origin < low || origin > high) { valid = false; break; }
          } else {
            const a = (low - origin) / direction, b = (high - origin) / direction;
            near = Math.max(near, Math.min(a, b));
            far = Math.min(far, Math.max(a, b));
          }
        }
        if (valid && far >= Math.max(0, near) && Math.max(0, near) <= distance) {
          distance = Math.max(0, near); hit = rect;
        }
      }
    } else { dx = 0; dy = 0; distance = 0; }
    return { x: x + dx * distance, y: y + dy * distance, distance, rect: hit,
      x1: x, y1: y, x2: x + dx * distance, y2: y + dy * distance };
  }

  // ---------------------------------------------------------------- geometry
  function unit(dx, dy, fx, fy) {
    const m = length(dx, dy);
    return m > EPS ? [dx / m, dy / m] : [fx === undefined ? 1 : fx, fy || 0];
  }
  function overlapCircle(x, y, radius, wall) {
    return Math.hypot(x - clamp(x, wall.x, wall.x + wall.w),
      y - clamp(y, wall.y, wall.y + wall.h)) < radius - EPS;
  }
  function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function segmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, ll = dx * dx + dy * dy;
    const t = ll > EPS ? clamp(((px - x1) * dx + (py - y1) * dy) / ll, 0, 1) : 0;
    return Math.hypot(px - x1 - t * dx, py - y1 - t * dy);
  }
  function moveBody(p, vx, vy, dt, walls) {
    // Small axis-separated steps prevent a dash tunnelling through narrow walls.
    const steps = Math.max(1, Math.ceil(length(vx, vy) * dt / 5));
    for (let i = 0; i < steps; i++) {
      const nx = p.x + vx * dt / steps;
      if (!walls.some(w => overlapCircle(nx, p.y, p.r, w))) p.x = nx;
      const ny = p.y + vy * dt / steps;
      if (!walls.some(w => overlapCircle(p.x, ny, p.r, w))) p.y = ny;
    }
  }
  const rectOf = o => ({ x: num(o.x, 0), y: num(o.y, 0), w: num(o.w, 0), h: num(o.h, 0) });

  // ------------------------------------------------------- built-in fallback
  // Reproduces the September20 courtyard so the game works without PW.ROOMS.
  const FALLBACK_CLOISTER = {
    id: 'cloister', region: 'tidal-abbey', challenge: 'A1', name: 'Sunken Cloister',
    w: 1024, h: 768, intro: 'Raise your mirror in the sunlight. Aim at the north receiver.',
    spawn: { x: 190, y: 540 },
    walls: [
      { x: 24, y: 48, w: 24, h: 672 }, { x: 976, y: 48, w: 24, h: 672 },
      { x: 48, y: 48, w: 928, h: 32 }, { x: 48, y: 696, w: 928, h: 24 },
      { x: 700, y: 340, w: 24, h: 356 },
      { x: 325, y: 450, w: 90, h: 28 }, { x: 478, y: 210, w: 28, h: 66 }
    ],
    gates: [{ id: 'north-gate', x: 700, y: 80, w: 24, h: 260, opensWhen: { receivers: ['gate'] } }],
    emitters: [{ id: 'sun', x: 70, y: 340, dx: 1, dy: 0 }],
    receivers: [{ id: 'gate', x: 550, y: 115, r: 19, kind: 'seal' },
      { id: 'sanctuary', x: 280, y: 620, r: 22, kind: 'sanctuary' }],
    enemies: [{ type: 'sentinel', id: 'abbey-sentinel', x: 845, y: 245, hp: 6,
      wakeWhen: 'north-gate', wakeRadius: 300 }],
    rescue: { x: 914, y: 150, requires: ['abbey-sentinel'], completes: true },
    sanctuary: { x: 280, y: 620, r: 45, receiver: 'sanctuary' },
    objectives: { seal: 'Light the cloister seal', rescue: 'Free Ilex beyond the gate' }
  };

  function lookupDef(id) {
    let def = null;
    if (typeof PW.roomDef === 'function') { try { def = PW.roomDef(id) || null; } catch (e) { def = null; } }
    if (!def && PW.ROOMS && PW.ROOMS[id]) def = PW.ROOMS[id];
    if (!def && id === 'cloister') def = FALLBACK_CLOISTER;
    return def ? copy(def) : null;
  }
  function roomName(id) {
    const d = (PW.ROOMS && PW.ROOMS[id]) || (id === 'cloister' ? FALLBACK_CLOISTER : null);
    if (d && d.name) return d.name;
    for (const region of arr(PW.REGIONS)) {
      const room = arr(region.rooms).find(r => r.id === id);
      if (room) return room.name;
    }
    return id;
  }
  function regionInfo(id) {
    const r = typeof PW.regionById === 'function' ? PW.regionById(id) : null;
    return r || arr(PW.REGIONS).find(x => x.id === id) || null;
  }
  function regionName(id) {
    const r = regionInfo(id);
    return r && r.name ? r.name : id === 'tidal-abbey' ? 'Tidal Abbey' : String(id || 'region').replace(/-/g, ' ');
  }

  // ---------------------------------------------------------- room building
  function makeEnemy(d, i) {
    const type = d.type || 'sentinel', id = d.id || type + '-' + i;
    const e = { type, id, x: num(d.x, 512), y: num(d.y, 384), phase: 'dormant', timer: 0,
      exposed: 0, aimX: -1, aimY: 0, volley: 0, shotsLeft: 0, shotTimer: 0, lastSlash: -1,
      locked: false, submerged: false, disabledBy: d.disabledBy || null };
    if (type === 'turret') {
      return Object.assign(e, { r: num(d.r, 20), hp: 1, maxHp: 1, invulnerable: true,
        phase: 'idle', timer: Math.max(.5, num(d.delay, 1.6)),
        interval: Math.max(.6, num(d.interval, 2.4)),
        targets: ['player', 'escort', 'nearest'].includes(d.targets) ? d.targets : 'player',
        until: d.until || null, jammedOnce: false, sniper: !!d.sniper });
    }
    if (d.text) e.text = String(d.text);
    if (type === 'shade' || type === 'twin') {
      const hp = Math.max(1, num(d.hp, 6));
      return Object.assign(e, { r: num(d.r, type === 'shade' ? 25 : 28), hp, maxHp: hp,
        phase: type === 'shade' ? 'pursuit' : 'orbit', timer: Math.max(.8, num(d.delay, 1.6)),
        linked: d.linked || null, shielded: type === 'twin', shieldBreak: 0,
        lightCooldown: 0, homeX: e.x, homeY: e.y, orbit: num(d.orbit, i % 2 ? Math.PI : 0) });
    }
    if (type === 'diver') {
      const hp = Math.max(1, num(d.hp, 10));
      return Object.assign(e, { r: num(d.r, 30), hp, maxHp: hp, phase: 'submerged',
        submerged: true, timer: Math.max(.6, num(d.delay, 1.5)), rewardedCracks: [] });
    }
    if (type === 'mortar') {
      const hp = Math.max(1, num(d.hp, 2));
      const f = Array.isArray(d.facing) ? d.facing : [0, 1];
      const [fx, fy] = unit(num(f[0], 0), num(f[1], 1), 0, 1);
      return Object.assign(e, { r: num(d.r, 20), hp, maxHp: hp, phase: 'idle',
        facingX: fx, facingY: fy, timer: Math.max(0, num(d.delay, 1.0)),
        interval: Math.max(.8, num(d.interval, 2.8)), range: num(d.range, 560),
        aimX: fx, aimY: fy, clang: 0, flash: 0, lobs: 0 });
    }
    if (type === 'hart') {
      const hp = Math.max(1, num(d.hp, 8));
      return Object.assign(e, { r: num(d.r, 34), hp, maxHp: hp, phase: 'dormant',
        wakeRadius: num(d.wakeRadius, 420), aimDist: 0, lastImpact: null, stunned: false,
        charges: 0, flash: 0, side: 1, sideTimer: 0, laneWait: 0, sidestep: false,
        dazeKey: null, dazeX: 0, dazeY: 0 });
    }
    if (type === 'crown') {
      // The Keeper has three equal health thirds so every authored phase needs
      // one or more deliberate close strikes; all thresholds remain even.
      const hp = Math.max(6, Math.ceil(num(d.hp, 6) / 6) * 6);
      const ids = value => Array.from(new Set(arr(value).filter(v => typeof v === 'string' && v)));
      return Object.assign(e, { r: Math.max(24, num(d.r, 34)), hp, maxHp: hp,
        phase: 'guarded', stage: 1, exposed: 0, wakeRadius: Math.max(100, num(d.wakeRadius, 560)),
        artilleryIds: ids(d.artilleryIds), circuitIds: ids(d.circuitIds), floorIds: ids(d.floorIds),
        burstRadius: clamp(num(d.burstRadius, 260), 100, 420),
        rewardedCracks: [], flash: 0, attackPhase: 'idle', attackTimer: Math.max(0, num(d.delay, 1.4)),
        attackLocked: false, floorSignature: null, lastSlash: -1 });
    }
    const hp = Math.max(1, num(d.hp, 6));
    const patrol = arr(d.patrol).map(pt => Array.isArray(pt) ? [num(pt[0], e.x), num(pt[1], e.y)] : [num(pt.x, e.x), num(pt.y, e.y)]);
    return Object.assign(e, { type: 'sentinel', r: num(d.r, 27), hp, maxHp: hp,
      phase: patrol.length > 1 ? 'patrol' : 'dormant',
      wakeRadius: num(d.wakeRadius, 300), wakeWhen: d.wakeWhen || null,
      patrol, patrolIndex: 0, rewardedCracks: [] });
  }

  function buildRoom(def, id) {
    const w = num(def.w, 1024), h = num(def.h, 768);
    const room = {
      room: { id: def.id || id, name: def.name || roomName(id), challenge: def.challenge || null,
        region: def.region || 'tidal-abbey', w, h, intro: def.intro || '',
        objectives: def.objectives && typeof def.objectives === 'object' ? copy(def.objectives) : {},
        clearWhen: copy(def.clearWhen || def.clearsWhen || null) },
      spawn: def.spawn ? { x: num(def.spawn.x, w / 2), y: num(def.spawn.y, h / 2) } : { x: w / 2, y: h / 2 },
      roomTime: 0,
      darkness: !!def.darkness,
      voids: arr(def.voids).map((v, i) => Object.assign(rectOf(v), { id: v.id || 'void-' + i })),
      starPaths: arr(def.starPaths).map((v, i) => withCycle(Object.assign(rectOf(v), {
        id: v.id || 'star-' + i, when: copy(v.when) || 'always', alignTo: copy(v.alignTo || null),
        active: false, held: false }), v)),
      rechargePads: arr(def.rechargePads).map((v, i) => ({ id: v.id || 'recharge-' + i,
        x: num(v.x, 0), y: num(v.y, 0), r: Math.max(18, num(v.r, 40)) })),
      walls: arr(def.walls).map(rectOf),
      gates: arr(def.gates).map((g, i) => Object.assign(rectOf(g), { id: g.id || 'gate-' + i,
        open: !!g.open, opensWhen: copy(g.opensWhen || null), optional: !!g.optional,
        main: !!g.main, text: g.text || null, hold: !!g.hold, held: false, opened: !!g.open })),
      emitters: arr(def.emitters).map((e, i) => {
        const [dx, dy] = unit(num(e.dx, 1), num(e.dy, 0));
        return { id: e.id || 'emitter-' + i, x: num(e.x, 0), y: num(e.y, 0), dx, dy,
          polarity: ['hot', 'cold'].includes(e.polarity) ? e.polarity : null };
      }),
      receivers: arr(def.receivers).map((r, i) => {
        const fill = num(r.fill, 0) > 0 ? r.fill : 0;
        const kind = r.kind || (fill ? 'pump' : 'seal');
        const out = { id: r.id || 'receiver-' + i, x: num(r.x, 0), y: num(r.y, 0), r: num(r.r, 19), kind,
          charge: 0, active: false, lit: false,
          polarity: ['hot', 'cold'].includes(r.polarity) ? r.polarity : null,
          latch: fill ? true : r.latch !== undefined ? !!r.latch : kind !== 'bell' };
        if (fill) out.fill = fill;
        if (r.text) out.text = String(r.text);
        return out;
      }),
      mirrors: arr(def.mirrors).map((m, i) => {
        let dirs = arr(m.dirs).filter(d => Array.isArray(d) && length(num(d[0], 0), num(d[1], 0)) > EPS)
          .map(d => unit(d[0], d[1]));
        if (!dirs.length) dirs = [[1, 0]];
        return { id: m.id || 'mirror-' + i, x: num(m.x, 0), y: num(m.y, 0), r: num(m.r, 16),
          split: !!m.split, dirs, index: clamp(Math.floor(num(m.index, 0)), 0, dirs.length - 1), lit: false,
          polarity: ['hot', 'cold'].includes(m.polarity) ? m.polarity : null };
      }),
      water: arr(def.water).map((wt, i) => withCycle(Object.assign(rectOf(wt), { id: wt.id || 'water-' + i,
        when: copy(wt.when) || 'always', active: false }), wt)),
      breakwaters: arr(def.breakwaters).map((b, i) => withCycle(Object.assign(rectOf(b), { id: b.id || 'breakwater-' + i,
        when: copy(b.when) || 'high', risen: false, held: false }), b)),
      bridges: arr(def.bridges).map((b, i) => Object.assign(rectOf(b), { id: b.id || 'bridge-' + i,
        hold: Math.max(.1, num(b.hold, 1)), recover: Math.max(0, num(b.recover, 2.5)),
        load: 0, sunk: false, timer: 0, occupied: false })),
      growth: arr(def.growth).map((g, i) => Object.assign(rectOf(g), { id: g.id || 'growth-' + i,
        regrow: Math.max(0, num(g.regrow, 5)), alive: g.alive === undefined ? true : !!g.alive,
        timer: 0, held: false })),
      levers: arr(def.levers).map((l, i) => ({ id: l.id || 'lever-' + i, x: num(l.x, 0), y: num(l.y, 0),
        flag: l.flag || 'lever:' + (l.id || i), text: l.text || null, pulled: false })),
      dams: arr(def.dams).map((d, i) => {
        const hp = Math.max(1, Math.floor(num(d.hp, 2)));
        return Object.assign(rectOf(d), { id: d.id || 'dam-' + i, hp, maxHp: hp, broken: false, hit: 0 });
      }),
      shutters: arr(def.shutters).map((sh, i) => {
        const period = Math.max(.5, num(sh.period, 4));
        return Object.assign(rectOf(sh), { id: sh.id || 'shutter-' + i, period,
          openFor: clamp(num(sh.openFor, period / 2), 0, period), offset: num(sh.offset, 0),
          open: true, phase: 0, warning: 0, held: false, closesIn: 0, opensIn: 0 });
      }),
      thermalDef: def.thermal && Number.isFinite(def.thermal.period) && def.thermal.period > 0 ? {
        period: Math.max(.2, def.thermal.period),
        hotFor: clamp(num(def.thermal.hotFor, def.thermal.period / 2), 0, Math.max(.2, def.thermal.period)),
        offset: num(def.thermal.offset, 0)
      } : null,
      thermal: { hot: false, phase: 0, flipIn: 0 },
      glass: arr(def.glass).map((g, i) => Object.assign(rectOf(g), {
        id: g.id || 'glass-' + i,
        mode: ['hazard', 'bridge'].includes(g.mode) ? g.mode : 'solid',
        when: g.when === 'cold' ? 'cold' : 'hot',
        active: false, held: false, warning: 0, disabledBy: g.disabledBy || null
      })),
      tideDef: def.tide && Number.isFinite(def.tide.period) && def.tide.period > 0 ?
        { period: def.tide.period, offset: num(def.tide.offset, 0) } : null,
      tide: { active: false, level: 0, high: false, warning: 0, next: 0, period: 0 },
      enemies: arr(def.enemies).map(makeEnemy),
      escort: def.escort ? { x: num(def.escort.x, 0), y: num(def.escort.y, 0), r: num(def.escort.r, 13),
        hp: num(def.escort.hp, 4), maxHp: num(def.escort.hp, 4),
        path: arr(def.escort.path).map(pt => Array.isArray(pt) ? [num(pt[0], 0), num(pt[1], 0)] : [num(pt.x, 0), num(pt.y, 0)]),
        index: 0, arrived: false, waiting: null, invulnerable: 0, wade: 0, flag: def.escort.flag || null,
        name: def.escort.name || 'Ilex', text: def.escort.text || null,
        crossingChecks: arr(def.escort.crossingChecks).map(c => ({ index: c.index, enemy: c.enemy, text: c.text || null, passed: false })) } : null,
      escortExit: def.escortExit ? rectOf(def.escortExit) : null,
      pickups: arr(def.pickups).map((pk, i) => ({ id: pk.id || 'pickup-' + i, kind: pk.kind || 'chart',
        x: num(pk.x, 0), y: num(pk.y, 0), text: pk.text || '', taken: false })),
      exits: arr(def.exits).map(ex => Object.assign(rectOf(ex), { to: ex.to,
        toName: ex.label || roomName(ex.to),
        spawn: ex.spawn ? { x: num(ex.spawn.x, 0), y: num(ex.spawn.y, 0) } : null })),
      beacon: def.beacon ? { x: num(def.beacon.x, 0), y: num(def.beacon.y, 0),
        requires: arr(def.beacon.requires).slice(), lit: false, reached: false, text: def.beacon.text || null,
        next: def.beacon.next && def.beacon.next.room ? copy(def.beacon.next) : null } : null,
      rescue: def.rescue ? { x: num(def.rescue.x, 0), y: num(def.rescue.y, 0),
        requires: Array.isArray(def.rescue.requires) ? def.rescue.requires.slice() : null,
        freed: false, completes: !!def.rescue.completes, text: def.rescue.text || null,
        flag: def.rescue.flag || 'ilex', requiresFlag: def.rescue.requiresFlag || null } : null,
      sanctuaryZone: def.sanctuary ? { x: num(def.sanctuary.x, 0), y: num(def.sanctuary.y, 0),
        r: num(def.sanctuary.r, 45), receiver: def.sanctuary.receiver || null, active: !def.sanctuary.receiver } : null
    };
    if (room.rescue && !room.rescue.requires) {
      room.rescue.requires = room.enemies.filter(e => e.type !== 'turret').map(e => e.id);
    }
    return room;
  }
  function withCycle(rect, d) {
    if (rect.when === 'cycle') {
      rect.period = Math.max(.2, num(d.period, 4));
      rect.onFor = clamp(num(d.onFor, rect.period / 2), 0, rect.period);
      rect.offset = num(d.offset, 0);
      rect.flipIn = 0;
    }
    return rect;
  }
  const ROOM_KEYS = ['room', 'spawn', 'roomTime', 'walls', 'gates', 'emitters', 'receivers',
    'mirrors', 'water', 'breakwaters', 'shutters', 'tideDef', 'tide', 'enemies', 'escort',
    'escortExit', 'pickups', 'exits', 'beacon', 'rescue', 'sanctuaryZone',
    'bridges', 'growth', 'levers', 'dams', 'thermalDef', 'thermal', 'glass',
    'darkness', 'voids', 'starPaths', 'rechargePads',
    '_glassGrace', '_glassCooldown', '_glassContact'];
  const ARRAY_KEYS = ['bridges', 'growth', 'levers', 'dams', 'glass', 'voids', 'starPaths', 'rechargePads'];

  // ------------------------------------------------------------- utilities
  // Message priorities: 0 hint, 1 tactical, 2 story/reward/intro, 3 terminal (always shown).
  // A message never replaces an equal-or-higher one still inside its first MESSAGE_HOLD
  // seconds; it queues (short, deduped) and shows when the current one expires.
  const MESSAGE_HOLD = 1.6, QUEUE_MAX = 4, STALE_WAIT = 1.5;
  function showMessage(s, text, duration, priority) {
    s.message = text; s._messageTime = duration; s._messagePriority = priority; s._messageAge = 0;
  }
  function announce(s, text, duration, priority) {
    text = text || ''; duration = duration || 4; priority = priority || 0;
    if (!text) return;
    if (!Array.isArray(s._messageQueue)) s._messageQueue = [];
    const q = s._messageQueue;
    if (priority >= 3) { q.length = 0; showMessage(s, text, duration, priority); return; }
    if (text === s.message && s._messageTime > 0) {
      s._messageTime = Math.max(s._messageTime, duration);
      s._messagePriority = Math.max(s._messagePriority || 0, priority);
      return;
    }
    const current = s.message && s._messageTime > 0;
    const busy = (current && (s._messageAge || 0) < MESSAGE_HOLD && (s._messagePriority || 0) >= priority) ||
      (current && q.some(m => m.priority >= priority));
    if (!busy) { showMessage(s, text, duration, priority); return; }
    if (q.some(m => m.text === text)) return;
    q.push({ text, duration, priority, wait: 0 });
    if (q.length > QUEUE_MAX) {
      let drop = 0;
      for (let i = 1; i < q.length; i++) if (q[i].priority < q[drop].priority) drop = i;
      q.splice(drop, 1);
    }
  }
  function tickMessages(s, dt) {
    s._messageTime = Math.max(0, s._messageTime - dt);
    s._messageAge = (s._messageAge || 0) + dt;
    const q = Array.isArray(s._messageQueue) ? s._messageQueue : (s._messageQueue = []);
    for (const m of q) m.wait += dt;
    // Hints and tactical calls go stale quickly; story text waits its turn.
    for (let i = q.length - 1; i >= 0; i--) if (q[i].priority < 2 && q[i].wait > STALE_WAIT) q.splice(i, 1);
  }
  function nextMessage(s) {
    const q = Array.isArray(s._messageQueue) ? s._messageQueue : [];
    if (!q.length) return false;
    let best = 0;
    for (let i = 1; i < q.length; i++) if (q[i].priority > q[best].priority) best = i;
    const m = q.splice(best, 1)[0];
    showMessage(s, m.text, m.duration, m.priority);
    return true;
  }
  function roomMessage(s, text) {
    s._messageQueue = [];
    showMessage(s, text, 5, 2);
  }
  function spark(s, x, y, kind, count) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.3999632297 + s.time;
      s.particles.push({ x, y, vx: Math.cos(angle) * (30 + i * 6),
        vy: Math.sin(angle) * (30 + i * 6), life: .65, maxLife: .65, kind });
    }
    if (s.particles.length > 400) s.particles.splice(0, s.particles.length - 400);
  }
  function award(s, key, amount) {
    if (s.rewards[key]) return false;
    s.rewards[key] = true; s.score += amount; return true;
  }
  const rkey = (s, what, id) => what + ':' + s.roomId + ':' + id;
  function blockers(s) {
    // Solid to beams, shots and movement.
    return s.walls.concat(s.gates.filter(g => !g.open), s.shutters.filter(sh => !sh.open),
      s.breakwaters.filter(b => b.risen), arr(s.growth).filter(g => g.alive),
      arr(s.dams).filter(d => d.hp > 0), arr(s.glass).filter(g => g.mode === 'solid' && g.active));
  }
  function moveSolids(s, self) {
    const list = blockers(s);
    for (const m of s.mirrors) list.push({ x: m.x - m.r, y: m.y - m.r, w: m.r * 2, h: m.r * 2 });
    for (const e of s.enemies) {
      if (e === self) continue;
      if (e.type === 'turret' || (e.type === 'mortar' && !isDefeated(e))) {
        list.push({ x: e.x - e.r, y: e.y - e.r, w: e.r * 2, h: e.r * 2 });
      }
    }
    return list;
  }
  function placedPrism(s) { return s.mirrors.find(m => m.portable) || null; }
  function isDefeated(e) { return e.hp <= 0 || e.phase === 'defeated' || e.phase === 'silent'; }
  function defeatedId(s, id) {
    const e = s.enemies.find(en => en.id === id);
    return e ? isDefeated(e) : true; // unknown ids never soft-lock a room
  }
  function gateOpen(s, id) {
    const g = s.gates.find(gt => gt.id === id);
    return g ? g.open : !!s.flags['gate:' + id];
  }
  function conditionMet(s, c) {
    if (!c || typeof c !== 'object') return false;
    let any = false, ok = true;
    if (Array.isArray(c.receivers)) {
      any = true;
      ok = ok && c.receivers.every(id => {
        const r = s.receivers.find(rx => rx.id === id);
        return r ? r.active : !!s.flags['lit:' + id];
      });
    }
    if (Array.isArray(c.defeated)) { any = true; ok = ok && c.defeated.every(id => defeatedId(s, id)); }
    if (typeof c.flag === 'string') { any = true; ok = ok && !!s.flags[c.flag]; }
    if (Array.isArray(c.flags)) { any = true; ok = ok && c.flags.every(f => !!s.flags[f]); }
    if (typeof c.gate === 'string') { any = true; ok = ok && gateOpen(s, c.gate); }
    if (c.rescue) { any = true; ok = ok && !!(s.rescue && s.rescue.freed); }
    if (c.escort) { any = true; ok = ok && !!(s.escort && s.escort.arrived); }
    if (c.beacon) { any = true; ok = ok && !!(s.beacon && s.beacon.reached); }
    return any && ok;
  }
  function bodies(s) {
    const list = [s.player];
    if (s.escort && s.escort.hp > 0) list.push(s.escort);
    for (const e of s.enemies) {
      if (e.hp <= 0 || e.type === 'turret' || e.type === 'mortar') continue;
      if (e.type === 'diver' && (e.submerged || e.phase === 'submerged')) continue;
      list.push(e);
    }
    return list;
  }
  function occupants(s) {
    // Bodies plus the placed prism: nothing solid ever materialises on top of them.
    const list = bodies(s), m = placedPrism(s);
    if (m) list.push(m);
    return list;
  }
  function tideMatch(s, when, rect) {
    if (when === 'high') return s.tide.high;
    if (when === 'low') return !s.tide.high;
    if (when === 'cycle' && rect && rect.period > 0) {
      let ph = (s.roomTime + rect.offset) % rect.period; if (ph < 0) ph += rect.period;
      const on = ph < rect.onFor;
      rect.flipIn = on ? rect.onFor - ph : rect.period - ph;
      return on;
    }
    if (when && typeof when === 'object') {
      let ok = true;
      if (typeof when.flag === 'string') ok = ok && !!s.flags[when.flag];
      if (typeof when.notFlag === 'string') ok = ok && !s.flags[when.notFlag];
      return ok;
    }
    return true;
  }
  function onDryBridge(s, body) {
    return arr(s.bridges).some(b => !b.sunk && inRect(body.x, body.y, b));
  }
  function onGlassBridge(s, body) {
    return arr(s.glass).some(g => g.mode === 'bridge' && g.active && inRect(body.x, body.y, g));
  }
  function inWater(s, body) {
    return s.water.some(w => w.active && inRect(body.x, body.y, w)) && !onDryBridge(s, body) && !onGlassBridge(s, body) && !onStarPath(s, body);
  }
  function onStarPath(s, body) {
    return arr(s.starPaths).some(v => v.active && inRect(body.x, body.y, v));
  }
  function unsupportedVoid(s, body) {
    return arr(s.voids).some(v => inRect(body.x, body.y, v)) && !onStarPath(s, body);
  }
  function losClear(s, x1, y1, x2, y2) {
    const d = length(x2 - x1, y2 - y1);
    return d < EPS || !raySegment(x1, y1, x2 - x1, y2 - y1, blockers(s), d).rect;
  }
  function freeSpot(s, x, y, r) {
    const solids = moveSolids(s);
    const ok = (px, py) => px > r && py > r && px < s.room.w - r && py < s.room.h - r &&
      !solids.some(w => overlapCircle(px, py, r, w));
    if (ok(x, y)) return { x, y };
    for (let rad = 8; rad <= 160; rad += 8) {
      for (let k = 0; k < 16; k++) {
        const a = k * TAU / 16, px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
        if (ok(px, py)) return { x: px, y: py };
      }
    }
    return { x, y };
  }

  // ------------------------------------------------------------ environment
  function environment(s, dt) {
    dt = dt || 0;
    const td = s.tideDef, t = s.roomTime, tide = s.tide;
    const hd = s.thermalDef;
    if (hd) {
      let phaseTime = (t + hd.offset) % hd.period;
      if (phaseTime < 0) phaseTime += hd.period;
      const hot = phaseTime < hd.hotFor;
      s.thermal = { hot, phase: phaseTime / hd.period,
        flipIn: hd.hotFor <= 0 || hd.hotFor >= hd.period ? 0 : hot ? hd.hotFor - phaseTime : hd.period - phaseTime };
    } else s.thermal = { hot: false, phase: 0, flipIn: 0 };
    if (td) {
      let ph = ((t + td.offset) / td.period) % 1; if (ph < 0) ph += 1;
      tide.active = true; tide.period = td.period;
      tide.level = .5 - .5 * Math.cos(TAU * ph);
      tide.high = tide.level > .5;
      const next = ph < .25 ? .25 : ph < .75 ? .75 : 1.25;
      tide.next = (next - ph) * td.period;
      tide.warning = clamp(1 - tide.next / 1.5, 0, 1);
    } else {
      tide.active = false; tide.level = 0; tide.high = false; tide.warning = 0; tide.next = 0; tide.period = 0;
    }
    for (const w of s.water) w.active = tideMatch(s, w.when, w);
    const bs = occupants(s);
    for (const path of arr(s.starPaths)) {
      const mirror = path.alignTo && s.mirrors.find(m => m.id === path.alignTo.mirror);
      const wanted = (path.alignTo ? !!mirror && mirror.index === path.alignTo.index : s.burstTime > 0 || restored(s, 'channels')) && tideMatch(s, path.when, path);
      // A rotating telescope cannot retract a bridge under its passengers. Stored
      // light paths do expire: dry landing islands and safe rewind make this fair.
      path.held = !wanted && !!path.alignTo && path.active && bs.some(o => inRect(o.x, o.y, path));
      path.active = wanted || path.held;
    }
    for (const g of arr(s.glass)) {
      if (g.disabledBy && s.flags[g.disabledBy]) { g.active = false; g.held = false; g.warning = 0; continue; }
      const wantsActive = g.when === 'cold' ? !s.thermal.hot : s.thermal.hot;
      if (g.mode === 'solid' && wantsActive && !g.active) {
        // Glass never forms around a body or prism; it waits for a clear tile.
        g.held = bs.some(o => overlapCircle(o.x, o.y, o.r, g));
        g.active = !g.held;
      } else {
        g.active = wantsActive;
        g.held = false;
      }
      const nextActivates = g.when === 'hot' ? !s.thermal.hot : s.thermal.hot;
      const flipSoon = !g.active && nextActivates && s.thermal.flipIn > 0 && s.thermal.flipIn <= GLASS_TELEGRAPH;
      g.warning = g.mode === 'solid' && g.held ? 1 : flipSoon ? clamp(1 - s.thermal.flipIn / GLASS_TELEGRAPH, 0, 1) : 0;
    }
    for (const b of s.breakwaters) {
      if (!tideMatch(s, b.when, b)) { b.risen = false; b.held = false; continue; }
      if (b.risen) continue;
      // Stone never rises onto a body; it waits until the space is clear.
      b.held = bs.some(o => overlapCircle(o.x, o.y, o.r, b));
      if (!b.held) b.risen = true;
    }
    for (const sh of s.shutters) {
      let ph = (t + sh.offset) % sh.period; if (ph < 0) ph += sh.period;
      sh.phase = ph / sh.period;
      const wantOpen = ph < sh.openFor;
      sh.closesIn = wantOpen ? sh.openFor - ph : 0;
      sh.opensIn = wantOpen ? 0 : sh.period - ph;
      if (wantOpen) { sh.open = true; sh.held = false; }
      else if (sh.open) {
        // Never closes on a body: it stays open (held) until the doorway clears.
        sh.held = bs.some(o => overlapCircle(o.x, o.y, o.r, sh));
        if (!sh.held) sh.open = false;
      }
      sh.warning = sh.held ? 1 : sh.open ? clamp(1 - sh.closesIn / .75, 0, 1) : 0;
    }
    // Root bridges sag under any walking body, sink, then recover once left alone.
    const walkers = bs.filter(o => !o.portable);
    for (const br of arr(s.bridges)) {
      br.occupied = walkers.some(o => inRect(o.x, o.y, br));
      if (br.sunk) {
        if (br.occupied) br.timer = br.recover;
        else {
          br.timer = Math.max(0, br.timer - dt);
          if (br.timer <= 0) { br.sunk = false; br.load = 0; br.timer = 0; }
        }
      } else if (br.occupied) {
        br.load = clamp(br.load + dt / br.hold, 0, 1);
        if (br.load >= 1 - EPS) {
          br.load = 1; br.sunk = true; br.timer = br.recover;
          spark(s, br.x + br.w / 2, br.y + br.h / 2, 'water', 10);
          announce(s, 'A root bridge sinks! Never linger on the roots.', 2, 0);
        }
      } else br.load = clamp(br.load - dt / br.hold, 0, 1);
    }
    for (const d of arr(s.dams)) d.hit = Math.max(0, (d.hit || 0) - dt);
    // Cut brambles regrow when their timer ends, unless something stands in them.
    for (const g of arr(s.growth)) {
      if (g.alive) { g.held = false; continue; }
      if (g.regrow <= 0) { g.timer = 0; continue; }
      g.timer = Math.max(0, g.timer - dt);
      if (g.timer > 0) { g.held = false; continue; }
      g.held = bs.some(o => overlapCircle(o.x, o.y, o.r, g));
      if (!g.held) { g.alive = true; spark(s, g.x + g.w / 2, g.y + g.h / 2, 'growth', 6); }
    }
  }

  // ------------------------------------------------------------------ beams
  function trace(s, x, y, dx, dy, kind, depth, skipMirror, usedPlayer, solids, polarity) {
    if (depth > MAX_DEPTH || s.beams.length >= MAX_SEGMENTS) return;
    const wall = raySegment(x, y, dx, dy, solids, 1600);
    let best = wall.distance, mirror = null, player = false;
    for (const m of s.mirrors) {
      if (m === skipMirror) continue;
      const t = (m.x - x) * dx + (m.y - y) * dy;
      if (t <= EPS || t >= best) continue;
      if (Math.abs((m.x - x) * dy - (m.y - y) * dx) <= m.r) { best = t; mirror = m; }
    }
    const p = s.player;
    if (!usedPlayer && p.reflecting) {
      const t = (p.x - x) * dx + (p.y - y) * dy;
      if (t > 1 && t < best && Math.abs((p.x - x) * dy - (p.y - y) * dx) <= 18) {
        best = t; player = true; mirror = null;
      }
    }
    if (mirror) {
      s.beams.push({ x1: x, y1: y, x2: mirror.x, y2: mirror.y, kind, polarity });
      mirror.lit = true;
      const dirs = mirror.split ? mirror.dirs : [mirror.dirs[mirror.index]];
      for (const d of dirs) {
        trace(s, mirror.x, mirror.y, d[0], d[1], mirror.portable ? 'prism' : mirror.split ? 'split' : 'reflected',
          depth + 1, mirror, usedPlayer, solids, mirror.polarity || polarity);
      }
    } else if (player) {
      s.beams.push({ x1: x, y1: y, x2: x + dx * best, y2: y + dy * best, kind, polarity });
      trace(s, p.x, p.y, p.aimX, p.aimY, 'reflected', depth + 1, null, true, solids,
        s.flags['polarity-unlocked'] ? s.flags.polarity : polarity);
    } else {
      s.beams.push({ x1: x, y1: y, x2: wall.x, y2: wall.y, kind, polarity });
    }
  }

  // The 28px thumbstick gives the distant Abbey seals barely a pixel of
  // tolerance. Settle a near miss only while intercepting their direct ray.
  // The original direction stays under player control in the input layer.
  function steadyMirror(s) {
    if (s.roomId !== 'cloister' && s.roomId !== 'sluice') return;
    const p = s.player, r = s.receivers[0], source = s.emitters[0];
    if (!source || !r || r.active || r.kind !== 'seal') return;
    const dx = p.x - source.x, dy = p.y - source.y;
    if (source.dx * dx + source.dy * dy <= 1 || Math.abs(dx * source.dy - dy * source.dx) > 18) return;
    const [ax, ay] = unit(r.x - p.x, r.y - p.y);
    if (p.aimX * ax + p.aimY * ay < Math.cos(Math.PI / 30)) return;
    if (losClear(s,source.x,source.y,p.x,p.y) && losClear(s,p.x,p.y,r.x,r.y)) {
      p.aimX = ax; p.aimY = ay;
    }
  }

  function light(s, dt) {
    const solids = blockers(s), p = s.player;
    s.beams = [];
    for (const m of s.mirrors) m.lit = false;
    for (const em of s.emitters) trace(s, em.x, em.y, em.dx, em.dy, 'sun', 0, null, false, solids, em.polarity || null);
    for (const r of s.receivers) {
      r.lit = s.beams.some(b => b.kind !== 'sun' && (!r.polarity || r.polarity === b.polarity) &&
        segmentDistance(r.x, r.y, b.x1, b.y1, b.x2, b.y2) <= r.r);
      if (r.latch && r.active) continue;
      // Pumps fill over `fill` seconds of light and never drain.
      if (r.fill > 0) r.charge = clamp(r.charge + (r.lit ? dt / r.fill : 0), 0, 1);
      else r.charge = clamp(r.charge + (r.lit ? dt / CHARGE_TIME : -dt / DECAY_TIME), 0, 1);
      if (r.charge >= 1 - EPS) {
        r.charge = 1;
        if (!r.active) {
          r.active = true;
          spark(s, r.x, r.y, 'light', r.latch ? 18 : 8);
          if (r.latch) latched(s, r, p);
          else s.rings.push({ x: r.x, y: r.y, r: r.r, maxR: r.r + 50, speed: 120, life: 1, hostile: false, kind: 'bell' });
        }
      } else if (!r.latch) r.active = false;
    }
  }
  function latched(s, r, p) {
    s.flags['lit:' + r.id] = true;
    s.rings.push({ x: r.x, y: r.y, r: r.r, maxR: r.r + 70, speed: 140, life: 1, hostile: false, kind: 'light' });
    if (r.kind === 'sanctuary') {
      p.hp = p.maxHp;
      award(s, rkey(s, 'rx', r.id), 150);
      announce(s, r.text || 'Sanctuary restored. Its circle heals you when you retreat.', 6, 2);
    } else {
      award(s, rkey(s, 'rx', r.id), 250);
      announce(s, r.text || (r.kind === 'pump' ? 'The pump fills. Water surges down the channel.' : 'The seal drinks the light.'), 3, 2);
    }
  }

  function updateGates(s) {
    let bs = null;
    for (const g of s.gates) {
      if (g.hold) {
        // Hold gates follow their condition but never close on a body or the prism.
        const met = !!g.opensWhen && conditionMet(s, g.opensWhen);
        if (met) {
          g.held = false;
          if (g.open) continue;
          g.open = true; s.flags['gate:' + g.id] = true;
          for (let i = 0; i < 3; i++) spark(s, g.x + g.w / 2, g.y + g.h * (i + .5) / 3, 'light', 4);
          if (!g.opened) { g.opened = true; announce(s, g.text || 'A gate lifts while the light holds.', 4, 2); }
        } else if (g.open) {
          bs = bs || occupants(s);
          g.held = bs.some(o => overlapCircle(o.x, o.y, o.r, g));
          if (!g.held) { g.open = false; s.flags['gate:' + g.id] = false; }
        } else g.held = false;
        continue;
      }
      if (g.open || !g.opensWhen || !conditionMet(s, g.opensWhen)) continue;
      g.open = true; g.opened = true; s.flags['gate:' + g.id] = true;
      for (let i = 0; i < 3; i++) spark(s, g.x + g.w / 2, g.y + g.h * (i + .5) / 3, 'light', 6);
      announce(s, g.text || 'A gate grinds open.', 5, 2);
    }
  }

  // ------------------------------------------------------------------ damage
  function hurt(s, cause) {
    const p = s.player;
    if (p.invulnerable > 0 || p.dashTime > 0 || s.status !== 'playing') return false;
    p.hp--; s.hits++; p.invulnerable = 1.05;
    s.lastHurt=cause;
    spark(s, p.x, p.y, 'hurt', 10);
    if (p.hp <= 0) {
      p.hp = 0; s.status = 'lost'; p.reflecting = false;
      announce(s, 'The prism dims. Retry the room and read the telegraphs.', 8, 3);
    } else {
      announce(s, cause === 'water' ? 'Deep water drags at you. Find dry stone.' :
        cause === 'void' ? 'The dark gap returns you to the last safe landing.' :
        cause === 'glass' ? 'The glass flared. Leave the marked area before the next pulse.' :
        cause === 'ring' ? 'Shockwave! Dash through the ring or keep your distance.' :
          cause === 'lob' ? 'A seed bursts at your feet. Leave the landing ring or dash.' :
            cause === 'charge' ? 'The Root Hart tramples you. Sidestep its locked lane.' :
            cause === 'contact' ? 'Too close. Dodge out of reach before their next swing.' :
              'Face incoming shots with the mirror, or dash clear.', 2.3);
    }
    return true;
  }
  function hurtEscort(s) {
    const e = s.escort;
    if (!e || e.hp <= 0 || e.arrived || e.invulnerable > 0 || s.status !== 'playing') return false;
    e.hp--; e.invulnerable = 1.0;
    s.lastHurt='escort';
    spark(s, e.x, e.y, 'hurt', 8);
    if (e.hp <= 0) {
      e.hp = 0; s.status = 'lost'; s.player.reflecting = false;
      announce(s, e.name === 'Cooling Cart' ? 'The cooling cart broke down. Retry the room and guard the rail.' : e.name + ' has fallen. Retry the room and shield her from the fire.', 8, 3);
    } else announce(s, e.name + (e.name === 'Ilex' ? ' is hit! Stand between her and the turrets.' : ' is hit! Shield the cart from turret fire.'), 2.3, 0);
    return true;
  }
  function removeShots(s, owner) { s.shots = s.shots.filter(sh => sh.friendly || sh.owner !== owner); }
  function defeat(s, e) {
    e.hp = 0; e.phase = 'defeated'; e.exposed = 0; e.timer = 0; e.submerged = false;
    s.flags['defeated:' + e.id] = true;
    removeShots(s, e.id);
    s.rings = s.rings.filter(r => r.owner !== e.id);
    spark(s, e.x, e.y, 'light', 24);
    if (e.type === 'diver') {
      award(s, rkey(s, 'defeat', e.id), 800);
      if (s.beacon) s.beacon.lit = true;
      announce(s, e.text || 'The Bell Diver sinks for good. The beacon kindles — reach it.', 7, 2);
    } else if (e.type === 'hart') {
      award(s, rkey(s, 'defeat', e.id), 900);
      e.locked = false; e.stunned = false;
      if (s.beacon) s.beacon.lit = true;
      spark(s, e.x, e.y, 'growth', 20);
      announce(s, e.text || 'The Root Hart kneels into the moss. The beacon kindles — reach it.', 7, 2);
    } else if (e.type === 'crown') {
      award(s, rkey(s, 'defeat', e.id), 1400);
      if (s.beacon) s.beacon.lit = true;
      announce(s, e.text || 'The Eclipse Keeper falls. Free Nacre, bring Ilex to safety, then reach the final beacon.', 8, 2);
    } else if (e.type === 'mortar') {
      award(s, rkey(s, 'defeat', e.id), 200);
      s.lobs = arr(s.lobs).filter(l => l.owner !== e.id);
      announce(s, e.text || 'The seed mortar splits and falls silent.', 3, 2);
    } else if (e.type === 'shade' || e.type === 'twin') {
      e.shielded = false;
      award(s, rkey(s, 'defeat', e.id), e.type === 'shade' ? 500 : 600);
      announce(s, e.text || (e.type === 'shade' ? 'The pursuing shade dissolves. Its keeper can be freed.' :
        'A star twin falls. Its partner can no longer sustain the shield link.'), 5, 2);
    } else {
      award(s, rkey(s, 'defeat', e.id), 400);
      announce(s, e.text || 'The sentinel falls.', 5, 2);
    }
  }
  function exposeCrown(s, e, duration, opening) {
    if (restored(s, 'beacons')) duration += 1.5;
    e.exposed = duration; e.phase = 'exposed'; e.timer = duration; e.flash = .35;
    e.attackPhase = 'idle'; e.attackTimer = 1.25; e.attackLocked = false;
    spark(s, e.x, e.y, 'light', 18);
    announce(s, opening === 'circuits' ?
      'Both keeper circuits catch the changing floor. Strike the exposed core!' :
      'Returned artillery breaks the eclipse shell. Close in and strike!', duration, 1);
  }
  function releaseValve(s, method) {
    if (s.roomId !== 'quench' || s.flags['quench-valve'] || s.flags['quench-release']) return false;
    s.flags['quench-release'] = method;
    const valve=s.levers.find(l=>l.id==='quench-valve');
    if (valve) spark(s, valve.x, valve.y-18, 'light', 12);
    announce(s,(method==='cut'?'Round cut.':'Turret jammed.')+' The lock has released. Slash beside the valve to turn it.', 3, 3);
    return true;
  }
  function returnedHit(s, e, sourceOwner) {
    // A friendly (returned) shot touched enemy e. Returns true when it had an effect.
    if (isDefeated(e)) return false;
    if (e.type === 'shade') return false;
    if (e.type === 'twin') {
      const partner = s.enemies.find(other => other.id === e.linked && !isDefeated(other));
      if (partner || e.exposed > 0) return false;
      exposeNight(s, e, 3.4); s.returns++;
      award(s, rkey(s, 'crack', e.id + ':' + e.hp), 100);
      return true;
    }
    if (e.type === 'mortar') return false; // the bark plate simply eats returned shots
    if (e.type === 'hart') {
      if (e.phase === 'dormant' || e.exposed > 0 || e.phase === 'stagger') return false;
      e.phase = 'stagger'; e.timer = .8; e.locked = false; s.returns++;
      spark(s, e.x, e.y, 'light', 12);
      announce(s, 'The seed cracks against its antlers. The hart staggers.', 2, 0);
      return true;
    }
    if (e.type === 'crown') {
      if (e.stage !== 1 || e.exposed > 0) return false;
      const artillery = e.artilleryIds.length ? e.artilleryIds :
        s.enemies.filter(other => other.type === 'turret').map(other => other.id);
      if (!artillery.includes(sourceOwner)) return false;
      s.returns++;
      if (!e.rewardedCracks.includes(e.hp)) { e.rewardedCracks.push(e.hp); s.score += 100; }
      exposeCrown(s, e, 3.4, 'artillery');
      return true;
    }
    if (e.type === 'turret') {
      e.phase = 'jammed'; e.timer = 5; e.shotsLeft = 0; e.locked = false; s.returns++;
      if (!e.jammedOnce) { e.jammedOnce = true; award(s, rkey(s, 'jam', e.id), 50); }
      spark(s, e.x, e.y, 'light', 10);
      if (!releaseValve(s,'return')) announce(s, 'Turret jammed. Move while it sputters.', 2.5, 0);
      return true;
    }
    if (e.type === 'diver') {
      if (e.submerged || e.exposed > 0 || !['volley-telegraph', 'volley-recover', 'recoil'].includes(e.phase)) return false;
      const t = s.flags.chart ? 4.5 : 3;
      e.exposed = t; e.phase = 'exposed'; e.timer = t; e.shotsLeft = 0; s.returns++;
      if (!e.rewardedCracks.includes(e.hp)) { e.rewardedCracks.push(e.hp); s.score += 100; }
      spark(s, e.x, e.y, 'light', 14);
      announce(s, 'The bell cracks open! Strike it now.', t, 1);
      return true;
    }
    if (e.phase === 'dormant' || e.phase === 'patrol') return false;
    if (e.exposed > 0 || e.phase === 'lunge-windup' || e.phase === 'lunge') return false;
    e.exposed = 3.4; e.phase = 'exposed'; e.timer = 3.4; e.shotsLeft = 0; s.returns++;
    if (!e.rewardedCracks.includes(e.hp)) { e.rewardedCracks.push(e.hp); s.score += 100; }
    spark(s, e.x, e.y, 'light', 14);
    announce(s, 'Armor cracked! Close in and strike the exposed core.', 3.4, 1);
    return true;
  }
  function slashHit(s, e, damage) {
    damage = damage || bladeProfile(s).damage;
    // Heavy weapons never skip one of the Keeper's three authored phases.
    const floor = e.type === 'crown' && e.stage < 3 ? Math.ceil(e.maxHp * (3 - e.stage) / 3) : 0;
    e.hp = Math.max(floor, e.hp - damage);
    e.exposed = 0;
    spark(s, e.x, e.y, 'slash', 14);
    if (e.hp === 0) { defeat(s, e); return; }
    if (e.type === 'crown') {
      e.flash = .35; e.attackPhase = 'idle'; e.attackLocked = false;
      if (e.stage === 1 && e.hp <= e.maxHp * 2 / 3) {
        e.stage = 2; e.phase = 'sealed'; e.attackTimer = 1.1;
        e.floorSignature = crownFloorSignature(s, e);
        announce(s, 'The shell seals. Light both separate circuits as the floor changes.', 5, 1);
      } else if (e.stage === 2 && e.hp <= e.maxHp / 3) {
        e.stage = 3; e.phase = 'eclipse-windup'; e.timer = 1.35;
        announce(s, 'The Eclipse Keeper gathers a pulse. Interrupt its telegraph with stored light, then strike close.', 5, 1);
      } else if (e.stage === 3) {
        e.phase = 'eclipse-windup'; e.timer = 1.35;
        announce(s, 'The Keeper reforms its eclipse pulse. Burst through the telegraph for another opening.', 3, 0);
      } else e.phase = 'guarded';
      return;
    }
    if (e.type === 'diver') { e.phase = 'recoil'; e.timer = .7; return; }
    if (e.type === 'hart') { e.phase = 'recover'; e.timer = .6; e.stunned = false; e.locked = false; return; }
    if (e.type === 'shade' || e.type === 'twin') {
      e.phase = 'recover'; e.timer = 1.1; e.lightCooldown = 1.5; return;
    }
    beginLunge(s, e);
  }
  function beginLunge(s, e) {
    e.phase = 'lunge-windup'; e.timer = .9; e.exposed = 0;
    const dx = s.player.x - e.x, dy = s.player.y - e.y;
    const d = Math.max(EPS, length(dx, dy));
    e.aimX = dx / d; e.aimY = dy / d;
    announce(s, 'Red charge! Step aside or dash across its locked path.', 1.25, 1);
  }
  function fire(s, e, angle, speed, dist, kind, lateralOffset) {
    const ux = Math.cos(angle), uy = Math.sin(angle), lateral = Number.isFinite(lateralOffset) ? lateralOffset : 0;
    const shot = { id: s._nextShotId++, x: e.x - uy * lateral + ux * dist, y: e.y + ux * lateral + uy * dist,
      vx: ux * speed, vy: uy * speed, friendly: false, life: 5, r: 7, owner: e.id };
    if (kind) shot.kind = kind;
    s.shots.push(shot);
  }

  // ----------------------------------------------------------------- enemies
  function exposeNight(s, e, duration) {
    if (isDefeated(e)) return;
    e.exposed = Math.max(e.exposed, duration); e.phase = 'exposed'; e.timer = e.exposed;
    e.shieldBreak = Math.max(e.shieldBreak || 0, duration); e.shielded = false;
    spark(s, e.x, e.y, 'light', 10);
  }
  function burstInput(s) {
    const p = s.player;
    if (!s.flags['stored-light']) return;
    if (num(p.lightCharge, 0) < 1 - EPS) {
      announce(s, 'Recharge on a sun pad or catch a beam with your raised mirror.', 3, 0); return;
    }
    p.lightCharge = 0; s.burstTime = equipped(s, 'night-observatory', 'lasting-bridge') ? 10 : 6;
    s.burstOrigin = { x: p.x, y: p.y };
    s.rings.push({ x: p.x, y: p.y, r: 0, maxR: 150, speed: 400, life: 1, hostile: false, kind: 'burst' });
    const affected = new Set();
    let keeperInterrupted = false;
    for (const e of s.enemies) {
      if (isDefeated(e)) continue;
      if (equipped(s, 'night-observatory', 'burst-stun') &&
        !['dormant', 'patrol'].includes(e.phase) && !e.submerged &&
        length(e.x - p.x, e.y - p.y) <= 150 && losClear(s, p.x, p.y, e.x, e.y)) {
        e.burstStun = Math.max(num(e.burstStun, 0), 2);
        spark(s, e.x, e.y, 'light', 8);
      }
      if (e.type === 'crown' && e.stage === 3 && e.phase === 'eclipse-windup' &&
        length(e.x - p.x, e.y - p.y) <= e.burstRadius && losClear(s, p.x, p.y, e.x, e.y)) {
        e.phase = 'exposed'; e.exposed = restored(s, 'beacons') ? 4.9 : 3.4; e.timer = e.exposed; e.flash = .4;
        spark(s, e.x, e.y, 'light', 20);
        keeperInterrupted = true;
        continue;
      }
      if (!['shade', 'twin'].includes(e.type)) continue;
      const partner = e.type === 'twin' && s.enemies.find(other => other.id === e.linked && !isDefeated(other));
      const nearBody = length(e.x - p.x, e.y - p.y) <= 150 && losClear(s, p.x, p.y, e.x, e.y);
      // The connecting shield is itself a tactical target. Interrupt its middle
      // to open both twins instead of chasing one invulnerable orbiting body.
      const nearLink = partner && segmentDistance(p.x, p.y, e.x, e.y, partner.x, partner.y) <= 150 &&
        losClear(s, e.x, e.y, partner.x, partner.y) &&
        losClear(s, p.x, p.y, (e.x + partner.x) / 2, (e.y + partner.y) / 2);
      if (nearBody || nearLink) {
        affected.add(e);
        if (partner) affected.add(partner);
      }
    }
    for (const e of affected) exposeNight(s, e, 4);
    announce(s, keeperInterrupted ? 'Stored light interrupts the eclipse pulse. Close in and strike!' :
      affected.size ? 'Stored light breaks the shadow armor — close in and strike!' :
      'Star paths revealed for ' + (s.burstTime === 10 ? 'ten' : 'six') + ' seconds. Reach the next landing.', 3, 1);
  }
  function storedLight(s, dt) {
    const p = s.player;
    if (!s.flags['stored-light']) return;
    const pad = arr(s.rechargePads).some(v => length(p.x - v.x, p.y - v.y) <= v.r);
    const catching = p.reflecting && s.beams.some(b =>
      length(b.x2 - p.x, b.y2 - p.y) < 2 && length(b.x1 - p.x, b.y1 - p.y) > 2);
    p.lightCharging = !!(pad || catching);
    p.lightCharge = clamp(num(p.lightCharge, 0) + (p.lightCharging ? dt / (restored(s, 'beacons') ? 1 : 2) : 0), 0, 1);
    if (p.lightCharge >= 1 - EPS) p.lightCharge = 1;
  }
  function nightStep(s, e, dt) {
    const p = s.player;
    e.lightCooldown = Math.max(0, e.lightCooldown - dt);
    e.shieldBreak = Math.max(0, e.shieldBreak - dt);
    const partner = e.type === 'twin' && s.enemies.find(other => other.id === e.linked && !isDefeated(other));
    e.shielded = !!partner && e.shieldBreak <= 0;
    if (e.type === 'shade' && e.lightCooldown <= 0 && e.exposed <= 0 && s.beams.some(b => b.kind === 'split' &&
      segmentDistance(e.x, e.y, b.x1, b.y1, b.x2, b.y2) < e.r + 5)) exposeNight(s, e, 3);
    if (e.exposed > 0) {
      e.exposed = Math.max(0, e.exposed - dt); e.timer = e.exposed;
      if (!e.exposed) { e.phase = 'recover'; e.timer = .8; e.lightCooldown = 1.2; }
      return;
    }
    e.timer -= dt;
    if (e.phase === 'recover') {
      if (e.timer <= 0) { e.phase = e.type === 'shade' ? 'pursuit' : 'orbit'; e.timer = 1.8; }
      return;
    }
    if (e.type === 'shade') {
      const d = length(p.x - e.x, p.y - e.y), [ux, uy] = unit(p.x - e.x, p.y - e.y);
      if (e.phase === 'pursuit') {
        moveBody(e, ux * 104, uy * 104, dt, moveSolids(s, e));
        if (d < 185 && losClear(s, e.x, e.y, p.x, p.y)) {
          e.phase = 'windup'; e.timer = .85; e.aimX = ux; e.aimY = uy;
        }
      } else if (e.phase === 'windup' && e.timer <= 0) { e.phase = 'dash'; e.timer = .4; }
      else if (e.phase === 'dash') {
        moveBody(e, e.aimX * 390, e.aimY * 390, dt, moveSolids(s, e));
        if (e.timer <= 0) { e.phase = 'recover'; e.timer = 1; }
      }
      return;
    }
    if (e.phase === 'orbit') {
      e.orbit += dt * .65;
      const tx = e.homeX + Math.cos(e.orbit) * 54, ty = e.homeY + Math.sin(e.orbit) * 86;
      const [ux, uy] = unit(tx - e.x, ty - e.y);
      moveBody(e, ux * 64, uy * 64, dt, moveSolids(s, e));
      if (e.timer <= 0 && losClear(s, e.x, e.y, p.x, p.y)) {
        [e.aimX, e.aimY] = unit(p.x - e.x, p.y - e.y); e.phase = 'telegraph'; e.timer = .95;
      }
    } else if (e.phase === 'telegraph' && e.timer <= 0) {
      const angle = Math.atan2(e.aimY, e.aimX);
      for (const offset of partner ? [-.13, .13] : [-.2, 0, .2]) fire(s, e, angle + offset, 245, e.r + 10, 'star');
      e.phase = 'recover'; e.timer = .8;
    }
  }

  function sentinelStep(s, e, dt) {
    const p = s.player;
    const weaver = s.room && s.room.challenge === 'C5' && e.id === 'glass-weaver';
    if (e.exposed > 0) {
      e.exposed = Math.max(0, e.exposed - dt);
      e.timer = e.exposed;
      if (!e.exposed) beginLunge(s, e);
      return;
    }
    if (e.phase === 'dormant' || e.phase === 'patrol') {
      const d = length(p.x - e.x, p.y - e.y);
      if ((!e.wakeWhen || gateOpen(s, e.wakeWhen)) && d < e.wakeRadius && losClear(s, e.x, e.y, p.x, p.y)) {
        e.phase = 'recover'; e.timer = .75;
        announce(s, weaver ? 'The Glass Weaver wakes. Return its shards; find a gap in the glass-thread sweep.' :
          'The sentinel wakes. Mirror its bright shots back at it.', 3, 1);
      } else if (e.phase === 'patrol') {
        const [tx, ty] = e.patrol[e.patrolIndex % e.patrol.length];
        const dx = tx - e.x, dy = ty - e.y, dd = length(dx, dy);
        if (dd < 4) e.patrolIndex = (e.patrolIndex + 1) % e.patrol.length;
        else {
          const sp = Math.min(70, dd / dt);
          e.aimX = dx / dd; e.aimY = dy / dd;
          moveBody(e, e.aimX * sp, e.aimY * sp, dt, moveSolids(s));
        }
      }
      return;
    }
    e.timer -= dt;
    if (e.phase === 'lunge-windup') {
      if (e.timer <= 0) { e.phase = 'lunge'; e.timer = .34; }
      return;
    }
    if (e.phase === 'lunge') {
      moveBody(e, e.aimX * 450, e.aimY * 450, dt, moveSolids(s));
      if (e.timer <= 0) { e.phase = 'recover'; e.timer = 1.05; }
      return;
    }
    if (e.phase === 'recover' && e.timer <= 0) {
      const weave = weaver && e.volley % 2 === 1;
      e.phase = weave ? 'weave-telegraph' : 'telegraph'; e.timer = weave ? 1.25 : 1.05;
      const d = Math.max(EPS, length(p.x - e.x, p.y - e.y));
      e.aimX = (p.x - e.x) / d; e.aimY = (p.y - e.y) / d;
      if (weave) announce(s, 'The Weaver draws five parallel threads. Reflect the center shard or move through a gap.', 2.5, 1);
    } else if (e.phase === 'telegraph' && e.timer <= 0) {
      e.phase = 'attack'; e.timer = 1.45;
      e.shotsLeft = 3; e.shotTimer = 0; e.volley++;
    } else if (e.phase === 'weave-telegraph' && e.timer <= 0) {
      e.phase = 'weave-attack'; e.timer = 1.45;
      e.shotsLeft = 5; e.shotTimer = 0; e.volley++;
    } else if (e.phase === 'weave-recover' && e.timer <= 0) {
      e.phase = 'telegraph'; e.timer = 1.05;
      const d = Math.max(EPS, length(p.x - e.x, p.y - e.y));
      e.aimX = (p.x - e.x) / d; e.aimY = (p.y - e.y) / d;
    }
    if (e.phase === 'attack') {
      e.shotTimer -= dt;
      if (e.shotsLeft > 0 && e.shotTimer <= 0) {
        // The aim commits at the start of the full one-second telegraph.
        const offset = (3 - e.shotsLeft) * .055, side = e.volley % 2 ? 1 : -1;
        fire(s, e, Math.atan2(e.aimY, e.aimX) + offset * side, 245, 34);
        e.shotsLeft--; e.shotTimer += .18;
      }
      if (e.timer <= 0) beginLunge(s, e);
    } else if (e.phase === 'weave-attack') {
      e.shotTimer -= dt;
      if (e.shotsLeft > 0 && e.shotTimer <= 0) {
        // Five parallel shards make a traversable curtain; the center shard
        // follows the locked aim so a well-timed mirror can still expose the core.
        const index = 5 - e.shotsLeft, lateral = (index - 2) * 64;
        fire(s, e, Math.atan2(e.aimY, e.aimX), 285, 38, 'glass-thread', lateral);
        e.shotsLeft--; e.shotTimer += .17;
        if (e.shotsLeft === 0) { e.phase = 'weave-recover'; e.timer = .9; }
      }
    }
  }

  function turretTarget(s, e) {
    const esc = s.escort && s.escort.hp > 0 && !s.escort.arrived ? s.escort : null;
    if (e.targets === 'escort') return esc || s.player;
    if (e.targets === 'nearest' && esc) {
      return length(esc.x - e.x, esc.y - e.y) < length(s.player.x - e.x, s.player.y - e.y) ? esc : s.player;
    }
    return s.player;
  }
  function escortIntercept(s, e, delay) {
    const escort = s.escort;
    let target = { x: escort.x, y: escort.y };
    if (escort.waiting === 'defense') return target;
    // Follow the committed route rather than firing behind a walking escort.
    // Forecast only currently supported ground: rotating a bridge or breaking
    // the leash after aim locks is a deliberate way to upset the prediction.
    for (let pass = 0; pass < 2; pass++) {
      let travel = 120 * (delay + Math.max(0, length(target.x - e.x, target.y - e.y) - e.r - 10) / 410);
      target = { x: escort.x, y: escort.y };
      let index = escort.index;
      while (travel > EPS && index < escort.path.length) {
        const crossing = arr(escort.crossingChecks).find(c => c.index === index && !c.passed);
        const sniper = crossing && s.enemies.find(enemy => enemy.id === crossing.enemy);
        if (sniper && !isDefeated(sniper) && !(sniper.phase === 'jammed' && sniper.timer > 0)) break;
        const [tx, ty] = escort.path[index], dx = tx - target.x, dy = ty - target.y, d = length(dx, dy);
        if (d < EPS) { index++; continue; }
        const advance = Math.min(travel, d, 4), next = { x: target.x + dx / d * advance, y: target.y + dy / d * advance };
        if (unsupportedVoid(s, next) || raySegment(target.x, target.y, dx, dy, blockers(s), advance).rect) break;
        target = next; travel -= advance;
        if (advance >= d - EPS) index++;
      }
    }
    return target;
  }
  function turretStep(s, e, dt) {
    if (e.phase === 'silent') return;
    if ((e.disabledBy && s.flags[e.disabledBy]) || (e.until && gateOpen(s, e.until))) {
      e.phase = 'silent'; e.timer = 0; e.shotsLeft = 0; e.locked = false;
      removeShots(s, e.id); spark(s, e.x, e.y, 'light', 8);
      return;
    }
    e.timer -= dt;
    if (e.phase === 'jammed') {
      if (e.timer <= 0) { e.phase = 'idle'; e.timer = e.interval * .5; }
      return;
    }
    const tgt = turretTarget(s, e);
    const aim = () => {
      const [ux, uy] = unit(tgt.x - e.x, tgt.y - e.y, e.aimX, e.aimY);
      e.aimX = ux; e.aimY = uy;
    };
    if (e.phase === 'idle') {
      if (e.timer <= 0) {
        e.timer = 0;
        if (losClear(s, e.x, e.y, tgt.x, tgt.y)) {
          e.phase = 'telegraph'; e.timer = e.sniper ? 1.25 : 1.0; e.locked = false; aim();
        }
      }
      return;
    }
    if (e.phase === 'telegraph') {
      // Tracks for 0.6s, then locks for a readable final 0.4s.
      if (!e.locked) aim();
      const intercepting = e.sniper && tgt === s.escort;
      if (!e.locked && e.timer <= (intercepting ? .95 : .4)) {
        if (intercepting) {
          const intercept = escortIntercept(s, e, Math.max(0, e.timer));
          [e.aimX, e.aimY] = unit(intercept.x - e.x, intercept.y - e.y, e.aimX, e.aimY);
        }
        e.locked = true;
      }
      if (e.timer <= 0) { e.phase = 'volley'; e.shotsLeft = e.sniper ? 1 : 3; e.shotTimer = 0; e.volley++; e.timer = .6; }
      return;
    }
    if (e.phase === 'volley') {
      e.shotTimer -= dt;
      if (e.shotsLeft > 0 && e.shotTimer <= 0) {
        fire(s, e, Math.atan2(e.aimY, e.aimX), e.sniper ? 410 : 230, e.r + 10);
        e.shotsLeft--; e.shotTimer += .2;
      }
      if (e.shotsLeft === 0 && e.timer <= 0) { e.phase = 'idle'; e.timer = e.interval; e.locked = false; }
    }
  }

  function surfaceSpot(s, e) {
    const p = s.player, solids = moveSolids(s), r = e.r + 6;
    const base = length(e.x - p.x, e.y - p.y) > 1 ? Math.atan2(e.y - p.y, e.x - p.x) : Math.atan2(-p.aimY, -p.aimX);
    const ok = (x, y) => x > r + 30 && y > r + 30 && x < s.room.w - r - 30 && y < s.room.h - r - 30 &&
      !solids.some(w => overlapCircle(x, y, r, w)) &&
      !s.water.some(w => w.active && overlapCircle(x, y, r, w)) &&
      !s.breakwaters.some(b => overlapCircle(x, y, r, b)) &&
      !s.exits.some(x2 => overlapCircle(x, y, r + 20, x2)) &&
      (!s.beacon || length(x - s.beacon.x, y - s.beacon.y) > 60);
    for (const rad of [130, 165, 100, 200]) {
      for (let k = 0; k < 16; k++) {
        const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
        const x = p.x + Math.cos(a) * rad, y = p.y + Math.sin(a) * rad;
        if (ok(x, y)) return { x, y };
      }
    }
    return null;
  }
  function diverStep(s, e, dt) {
    const p = s.player;
    // Without an authored tide the diver keeps its own 11s rhythm (7s surfaced).
    const high = s.tide.active ? s.tide.high : (s.roomTime % 11) >= 7;
    const rising = s.tide.active ? (!s.tide.high && s.tide.next < 2.2) : ((s.roomTime % 11) >= 5);
    const dive = () => { e.phase = 'diving'; e.timer = .6; e.exposed = 0; e.locked = false; };
    if (e.phase === 'exposed') {
      e.exposed = Math.max(0, e.exposed - dt); e.timer = e.exposed;
      if (!e.exposed) { e.phase = 'volley-recover'; e.timer = .6; }
      return;
    }
    e.timer -= dt;
    if (e.phase === 'submerged') {
      e.submerged = true;
      const dx = p.x - e.x, dy = p.y - e.y, d = length(dx, dy);
      if (d > 60) { const sp = Math.min(95, (d - 60) / dt); e.x += dx / d * sp * dt; e.y += dy / d * sp * dt; }
      if (!high && !rising && e.timer <= 0) {
        const spot = surfaceSpot(s, e);
        if (spot) {
          e.x = spot.x; e.y = spot.y; e.phase = 'surfacing'; e.timer = .8;
          announce(s, 'The water boils — the Bell Diver rises!', 1.6, 1);
        } else e.timer = .25;
      }
      return;
    }
    if (e.phase === 'surfacing') {
      if (e.timer <= 0) {
        e.submerged = false; e.phase = 'volley-telegraph'; e.timer = 1.15; e.locked = false;
        s.rings.push({ x: e.x, y: e.y, r: e.r, maxR: 150, speed: 280, life: 1, hostile: true,
          owner: e.id, hitPlayer: false, hitEscort: false, kind: 'shockwave' });
        spark(s, e.x, e.y, 'water', 16);
      }
      return;
    }
    if (e.phase === 'diving') {
      if (e.timer <= 0) { e.phase = 'submerged'; e.submerged = true; e.timer = 1.0; }
      return;
    }
    if (high) { dive(); return; }
    if (e.phase === 'volley-telegraph') {
      if (!e.locked) {
        const [ux, uy] = unit(p.x - e.x, p.y - e.y, e.aimX, e.aimY);
        e.aimX = ux; e.aimY = uy;
      }
      if (e.timer <= .35) e.locked = true;
      if (e.timer <= 0) {
        const base = Math.atan2(e.aimY, e.aimX);
        for (let i = 0; i < 5; i++) fire(s, e, base + (i - 2) * .2, 220, e.r + 8);
        if (e.hp <= e.maxHp / 2) {
          for (let i = 0; i < 8; i++) fire(s, e, i * Math.PI / 4 + (e.volley % 2) * Math.PI / 8, 160, e.r + 8);
        }
        e.volley++; e.phase = 'volley-recover'; e.timer = 1.0; e.locked = false;
      }
      return;
    }
    if ((e.phase === 'volley-recover' || e.phase === 'recoil') && e.timer <= 0) {
      e.phase = 'volley-telegraph'; e.timer = .85; e.locked = false;
    }
  }

  function mortarStep(s, e, dt) {
    const p = s.player;
    e.clang = Math.max(0, e.clang - dt); e.flash = Math.max(0, e.flash - dt);
    const d = length(p.x - e.x, p.y - e.y);
    e.timer -= dt;
    if (e.phase === 'idle') {
      if (e.timer <= 0) {
        e.timer = 0;
        if (d <= e.range) {
          e.phase = 'telegraph'; e.timer = .5;
          const [ux, uy] = unit(p.x - e.x, p.y - e.y, e.facingX, e.facingY);
          e.aimX = ux; e.aimY = uy;
        }
      }
      return;
    }
    if (e.phase === 'telegraph') {
      const [ux, uy] = unit(p.x - e.x, p.y - e.y, e.aimX, e.aimY);
      e.aimX = ux; e.aimY = uy;
      if (e.timer <= 0) {
        // Seeds arc over cover and land where the warden stood at launch.
        s.lobs.push({ id: s._nextShotId++, x0: e.x, y0: e.y, tx: p.x, ty: p.y, x: e.x, y: e.y,
          t: 0, u: 0, z: 0, flight: 1.1, r: 46, owner: e.id });
        e.lobs++; e.phase = 'idle'; e.timer = e.interval;
      }
    }
  }
  function lobs(s, dt) {
    const p = s.player, esc = s.escort, keep = [];
    for (const lob of s.lobs) {
      lob.t += dt;
      const u = clamp(lob.t / lob.flight, 0, 1);
      lob.u = u; lob.x = lob.x0 + (lob.tx - lob.x0) * u; lob.y = lob.y0 + (lob.ty - lob.y0) * u;
      lob.z = 4 * 90 * u * (1 - u);
      if (u < 1) { keep.push(lob); continue; }
      spark(s, lob.tx, lob.ty, 'seed', 10);
      s.rings.push({ x: lob.tx, y: lob.ty, r: 8, maxR: lob.r, speed: 180, life: 1, hostile: false, kind: 'lob' });
      if (s.status !== 'playing') continue;
      if (length(p.x - lob.tx, p.y - lob.ty) <= lob.r + p.r) hurt(s, 'lob');
      if (esc && esc.hp > 0 && !esc.arrived && length(esc.x - lob.tx, esc.y - lob.ty) <= lob.r + esc.r) hurtEscort(s);
    }
    s.lobs = keep;
  }

  function hartSolids(s, e) {
    // Every solid the hart can strike, with intact dams tagged so a charge can tell them apart.
    const list = moveSolids(s, e).map(r => ({ rect: r, dam: null }));
    for (const d of s.dams) if (d.hp > 0) for (const it of list) if (it.rect === d) it.dam = d;
    return list;
  }
  const LANE_CLEAR = 120, SAME_SPOT = 48, LANE_WAIT = 2;
  const solidKey = r => Math.round(r.x) + ',' + Math.round(r.y) + ',' + Math.round(r.w) + ',' + Math.round(r.h);
  function laneProbe(s, e, ux, uy, max, solids, ox, oy) {
    // Sweeps the hart's full body (not a thin ray) so pillar corners count.
    const x0 = ox === undefined ? e.x : ox, y0 = oy === undefined ? e.y : oy;
    for (let d = 0; d <= max; d += 6) {
      const x = x0 + ux * d, y = y0 + uy * d;
      if (x < e.r || y < e.r || x > s.room.w - e.r || y > s.room.h - e.r) {
        return { dist: d, dam: null, key: 'bounds:' + (x < e.r ? 'w' : x > s.room.w - e.r ? 'e' : y < e.r ? 'n' : 's'), blocked: true };
      }
      const hits = solids.filter(it => overlapCircle(x, y, e.r, it.rect));
      if (hits.length) {
        const it = hits.find(h => h.dam) || hits[0];
        return { dist: d, dam: it.dam, key: solidKey(it.rect), blocked: true };
      }
    }
    return { dist: max, dam: null, key: null, blocked: false };
  }
  function hartUnstick(s, e) {
    const solids = moveSolids(s, e);
    const ok = (px, py) => px >= e.r && py >= e.r && px <= s.room.w - e.r && py <= s.room.h - e.r &&
      !solids.some(w => overlapCircle(px, py, e.r, w));
    if (ok(e.x, e.y)) return;
    for (let rad = 6; rad <= 240; rad += 6) {
      for (let k = 0; k < 16; k++) {
        const a = k * TAU / 16, px = e.x + Math.cos(a) * rad, py = e.y + Math.sin(a) * rad;
        if (ok(px, py)) { e.x = px; e.y = py; return; }
      }
    }
  }
  function hartImpact(s, e, hit) {
    const damLeft = () => s.dams.some(d => d.hp > 0);
    e.locked = false; e.charges++;
    s.rings.push({ x: e.x + e.aimX * e.r, y: e.y + e.aimY * e.r, r: 10, maxR: 90, speed: 260, life: 1,
      hostile: false, kind: 'impact' });
    if (hit && hit.dam) {
      const dam = hit.dam;
      e.dazeKey = null;
      dam.hp = Math.max(0, dam.hp - 1); dam.hit = .5;
      spark(s, e.x + e.aimX * e.r, e.y + e.aimY * e.r, 'wood', 14);
      e.lastImpact = 'dam';
      if (dam.hp === 0) {
        dam.broken = true; s.flags['dam:' + dam.id] = true;
        spark(s, dam.x + dam.w / 2, dam.y + dam.h / 2, 'water', 24);
      }
      const t = s.flags.lens ? 4.5 : 3.2;
      e.phase = 'stunned'; e.stunned = true; e.exposed = t; e.timer = t;
      announce(s, dam.hp === 0 ? 'The dam bursts! The hart reels — strike it now.' :
        'Antlers bite the timber. The hart is stunned — strike it now.', 3, 1);
    } else if (!damLeft()) {
      // No dam remains: stone must serve, so the fight can never soft-lock.
      e.lastImpact = 'solid';
      spark(s, e.x + e.aimX * e.r, e.y + e.aimY * e.r, 'spark', 10);
      e.phase = 'stunned'; e.stunned = true; e.exposed = 2.4; e.timer = 2.4;
      announce(s, 'The hart cracks its antlers on stone. Strike!', 2.4, 1);
    } else {
      e.lastImpact = 'solid';
      spark(s, e.x + e.aimX * e.r, e.y + e.aimY * e.r, 'spark', 8);
      e.phase = 'dazed'; e.timer = .9; e.exposed = 0;
      e.dazeKey = hit ? solidKey(hit.rect) : 'bounds:' + (e.x + e.aimX * 8 < e.r ? 'w' : e.x + e.aimX * 8 > s.room.w - e.r ? 'e' : e.y + e.aimY * 8 < e.r ? 'n' : 's');
      e.dazeX = e.x; e.dazeY = e.y;
      announce(s, 'Stone only dazes it. Bait the charge into a timber dam.', 2.2, 0);
    }
  }
  function hartStep(s, e, dt) {
    const p = s.player, half = e.hp <= e.maxHp / 2;
    e.flash = Math.max(0, e.flash - dt);
    e.lensCooldown = Math.max(0, num(e.lensCooldown, 0) - dt);
    const lensLit = s.flags.lens && e.lensCooldown <= 0 && e.exposed <= 0 &&
      s.beams.some(b => b.kind !== 'sun' && segmentDistance(e.x, e.y, b.x1, b.y1, b.x2, b.y2) <= e.r);
    e.lensCharge = clamp(num(e.lensCharge, 0) + (lensLit ? dt / 1.2 : -dt / .65), 0, 1);
    if (e.lensCharge >= 1 - EPS) {
      e.lensCharge = 0; e.lensCooldown = 7; e.phase = 'stunned'; e.stunned = true;
      e.exposed = 4.5; e.timer = 4.5; e.locked = false;
      spark(s, e.x, e.y, 'light', 18);
      announce(s, 'The Seed Lens opens the Hart\u2019s grain without breaking a dam. Close in and strike!', 4, 1);
      return;
    }
    const stalkTime = () => half ? 1.0 : 1.3;
    const toPlayer = () => unit(p.x - e.x, p.y - e.y, e.aimX, e.aimY);
    if (e.phase === 'dormant') {
      if (length(p.x - e.x, p.y - e.y) < e.wakeRadius) {
        e.phase = 'stalk'; e.timer = stalkTime();
        announce(s, 'The Root Hart lowers its antlers. Bait its charge into the timber dams.', 3.5, 1);
      }
      return;
    }
    hartUnstick(s, e);
    if (e.phase === 'stunned') {
      e.exposed = Math.max(0, e.exposed - dt); e.timer = e.exposed;
      if (!e.exposed) { e.phase = 'recover'; e.timer = .6; e.stunned = false; }
      return;
    }
    e.timer -= dt;
    const damLeft = s.dams.some(d => d.hp > 0);
    // A lane is bad when stone (not a dam) sits close ahead of the player contact point,
    // or when it is the very stone this hart just dazed itself on from this same spot.
    const badLane = (lane, reach) => lane.blocked && !lane.dam && (
      lane.dist < Math.min(e.sidestep ? LANE_CLEAR + 40 : LANE_CLEAR, reach) ||
      (damLeft && lane.key && lane.key === e.dazeKey && length(e.x - e.dazeX, e.y - e.dazeY) < SAME_SPOT));
    if (e.phase === 'stalk') {
      const [ux, uy] = toPlayer();
      e.aimX = ux; e.aimY = uy;
      const pd = length(p.x - e.x, p.y - e.y), reach = Math.max(0, pd - e.r - p.r);
      const solids = hartSolids(s, e);
      const lane = laneProbe(s, e, ux, uy, 540 * 1.3, solids);
      e.aimDist = lane.dist;
      const blocked = badLane(lane, reach) && e.laneWait < LANE_WAIT;
      e.sidestep = blocked;
      if (blocked) {
        // Step sideways toward whichever flank opens a clean lane to the warden.
        e.laneWait += dt;
        const px = -uy, py = ux;
        if (e.sideTimer <= 0) {
          const score = side => {
            const ox = e.x + px * side * SAME_SPOT, oy = e.y + py * side * SAME_SPOT;
            const [vx, vy] = unit(p.x - ox, p.y - oy, ux, uy);
            return laneProbe(s, e, vx, vy, LANE_CLEAR + 60, solids, ox, oy).dist;
          };
          const a = score(e.side), b = score(-e.side);
          if (b > a + EPS) e.side = -e.side;
          e.sideTimer = .5;
        }
        e.sideTimer -= dt;
        const bx = e.x, by = e.y;
        moveBody(e, px * e.side * 90, py * e.side * 90, dt, moveSolids(s, e));
        if (length(e.x - bx, e.y - by) < .5) { e.side = -e.side; e.sideTimer = .5; }
      } else {
        e.laneWait = badLane(lane, reach) ? e.laneWait : 0;
        if (pd > e.r + p.r + 12) moveBody(e, ux * 60, uy * 60, dt, moveSolids(s, e));
      }
      if (e.timer <= 0 && !blocked) { e.phase = 'aim'; e.timer = .9; e.locked = false; e.laneWait = 0; e.sidestep = false; }
      else if (e.timer < 0) e.timer = 0;
    } else if (e.phase === 'aim') {
      if (!e.locked) { const [ux, uy] = toPlayer(); e.aimX = ux; e.aimY = uy; }
      if (e.timer <= .35) e.locked = true;
      if (e.timer <= 0) {
        const lane = laneProbe(s, e, e.aimX, e.aimY, 540 * 1.3, hartSolids(s, e));
        // Never charge the same stone twice from the same spot, nor into stone at its nose.
        if (damLeft && lane.blocked && !lane.dam && (lane.dist < 24 ||
          (lane.key === e.dazeKey && length(e.x - e.dazeX, e.y - e.dazeY) < SAME_SPOT))) {
          e.phase = 'stalk'; e.timer = .5; e.locked = false; e.laneWait = 0; e.sideTimer = 0;
          e.dazeX = e.x; e.dazeY = e.y; e.dazeKey = lane.key;
        } else {
          e.phase = 'charge'; e.timer = 1.3; e.locked = true;
          announce(s, 'Charge!', .8, 0);
        }
      }
    } else if (e.phase === 'charge') {
      const solids = hartSolids(s, e);
      const dist = 540 * Math.min(dt, Math.max(0, e.timer + dt));
      const n = Math.max(1, Math.ceil(dist / 4));
      for (let i = 0; i < n; i++) {
        const nx = e.x + e.aimX * dist / n, ny = e.y + e.aimY * dist / n;
        const hits = solids.filter(it => overlapCircle(nx, ny, e.r, it.rect));
        const out = nx < e.r || ny < e.r || nx > s.room.w - e.r || ny > s.room.h - e.r;
        if (hits.length || out) { hartImpact(s, e, hits.find(it => it.dam) || hits[0] || null); return; }
        e.x = nx; e.y = ny;
      }
      if (e.timer <= 0) { e.phase = 'recover'; e.timer = .6; e.locked = false; e.lastImpact = null; }
    } else if (e.phase === 'dazed' || e.phase === 'stagger') {
      if (e.timer <= 0) { e.phase = 'stalk'; e.timer = stalkTime(); }
    } else if (e.phase === 'recover') {
      if (e.timer <= 0) {
        if (half) {
          const [ux, uy] = toPlayer();
          const base = Math.atan2(uy, ux);
          for (let i = 0; i < 5; i++) fire(s, e, base + (i - 2) * .2, 220, e.r + 8, 'seed');
          e.volley++;
        }
        e.phase = 'stalk'; e.timer = stalkTime();
      }
    } else { e.phase = 'stalk'; e.timer = stalkTime(); }
    if (e.phase === 'aim') e.aimDist = laneProbe(s, e, e.aimX, e.aimY, 540 * 1.3, hartSolids(s, e)).dist;
  }

  function crownFloorSignature(s, e) {
    const floors = e.floorIds.length ? s.breakwaters.filter(b => e.floorIds.includes(b.id)) :
      s.breakwaters.filter(b => b.when === 'cycle');
    return floors.map(b => b.id + ':' + (b.risen ? '1' : '0')).join('|');
  }
  function crownCircuitsReady(s, e) {
    return e.circuitIds.length >= 2 && e.circuitIds.every(id => {
      const receiver = s.receivers.find(r => r.id === id);
      return !!receiver && receiver.active;
    });
  }
  function crownStep(s, e, dt) {
    const p = s.player;
    e.flash = Math.max(0, e.flash - dt);

    if (e.stage === 2) {
      const signature = crownFloorSignature(s, e);
      if (e.floorSignature !== null && signature !== e.floorSignature && crownCircuitsReady(s, e) && e.exposed <= 0) {
        exposeCrown(s, e, 3.4, 'circuits');
      }
      e.floorSignature = signature;
    }

    if (e.exposed > 0) {
      e.exposed = Math.max(0, e.exposed - dt); e.timer = e.exposed;
      if (e.exposed <= 0) {
        if (e.stage === 1) e.phase = 'guarded';
        else if (e.stage === 2) e.phase = 'sealed';
        else { e.phase = 'eclipse-windup'; e.timer = 1.35; }
      }
      return;
    }

    if (e.stage === 3) {
      e.timer -= dt;
      if (e.phase === 'eclipse-windup' && e.timer <= 0) {
        s.rings.push({ x: e.x, y: e.y, r: e.r + 2, maxR: 324, speed: 210, life: 1,
          hostile: true, owner: e.id, hitPlayer: false, hitEscort: false, kind: 'eclipse' });
        e.phase = 'eclipse-recover'; e.timer = 1.25;
        spark(s, e.x, e.y, 'hurt', 16);
        announce(s, 'Eclipse pulse! Dash through the expanding wave or outrun its edge.', 1.8, 1);
      } else if (e.phase === 'eclipse-recover' && e.timer <= 0) {
        e.phase = 'eclipse-windup'; e.timer = 1.35;
      }
      return;
    }

    if (length(p.x - e.x, p.y - e.y) > e.wakeRadius) return;
    e.attackTimer -= dt;
    if (e.attackPhase === 'idle') {
      if (e.attackTimer <= 0) {
        const [ux, uy] = unit(p.x - e.x, p.y - e.y, e.aimX, e.aimY);
        e.aimX = ux; e.aimY = uy; e.attackPhase = 'telegraph'; e.attackTimer = 1.05; e.attackLocked = false;
        announce(s, 'The Eclipse Keeper sights a three-shot fan. Face the fire or leave its lane.', 2.3, 1);
      }
      return;
    }
    if (e.attackPhase === 'telegraph') {
      if (!e.attackLocked) {
        const [ux, uy] = unit(p.x - e.x, p.y - e.y, e.aimX, e.aimY);
        e.aimX = ux; e.aimY = uy;
        if (e.attackTimer <= .38) e.attackLocked = true;
      }
      if (e.attackTimer <= 0) {
        const base = Math.atan2(e.aimY, e.aimX);
        for (let i = -1; i <= 1; i++) fire(s, e, base + i * .2, 245, e.r + 9, 'eclipse-shot');
        e.attackPhase = 'recovery'; e.attackTimer = 1.55; e.attackLocked = false;
      }
      return;
    }
    if (e.attackPhase === 'recovery' && e.attackTimer <= 0) {
      e.attackPhase = 'idle'; e.attackTimer = 1.2;
    }
  }

  // ------------------------------------------------------------------ escort
  function escortStep(s, dt) {
    const e = s.escort;
    if (!e || e.hp <= 0) return;
    e.invulnerable = Math.max(0, e.invulnerable - dt);
    if (e.arrived) { e.waiting = null; return; }
    if (s.escortExit && inRect(e.x, e.y, s.escortExit)) { arrive(s); return; }
    if (e.index >= e.path.length) { arrive(s); return; }
    const [tx, ty] = e.path[e.index];
    const dx = tx - e.x, dy = ty - e.y, d = length(dx, dy);
    if (d < 3) { e.index++; return; }
    if (length(s.player.x - e.x, s.player.y - e.y) > LEASH) { e.waiting = 'leash'; return; }
    if (raySegment(e.x, e.y, dx, dy, blockers(s), d).rect) { e.waiting = 'blocked'; return; }
    const next = { x: e.x + dx / d * Math.min(d, 120 * dt + e.r), y: e.y + dy / d * Math.min(d, 120 * dt + e.r) };
    if (unsupportedVoid(s, next)) { e.waiting = 'bridge'; return; }
    const crossing = arr(e.crossingChecks).find(c => c.index === e.index && !c.passed);
    if (crossing) {
      const sniper = s.enemies.find(enemy => enemy.id === crossing.enemy);
      if (sniper && !isDefeated(sniper) && !(sniper.phase === 'jammed' && sniper.timer > 0)) {
        if (e.waiting !== 'defense') announce(s, crossing.text || 'Ilex waits on the bank. Return the covering sniper\u2019s shot, then guide her across while it is jammed.', 4, 1);
        e.waiting = 'defense'; return;
      }
      crossing.passed = true;
      announce(s, 'The sniper is jammed. Ilex commits to the crossing \u2014 stay close and keep the bridge aligned.', 3, 1);
    }
    e.waiting = null;
    const wading = inWater(s, e);
    const sp = Math.min(120 * (wading ? WADE : 1), d / dt);
    moveBody(e, dx / d * sp, dy / d * sp, dt, moveSolids(s));
    if (wading) {
      e.wade += dt;
      if (e.wade >= WADE_HURT) { e.wade -= WADE_HURT; hurtEscort(s); }
    } else e.wade = Math.max(0, e.wade - dt);
  }
  function arrive(s) {
    const e = s.escort;
    e.arrived = true; e.waiting = null;
    s.flags.escorted = true; s.flags['escort:' + s.roomId] = true;
    if (e.flag) s.flags[e.flag] = true;
    award(s, rkey(s, 'escort', 'ilex'), 300 + e.hp * 50);
    spark(s, e.x, e.y, 'light', 18);
    announce(s, e.text || (e.name === 'Ilex' ? 'Ilex is through. "I can hold the stair from here."' : e.name + ' is through.'), 5, 2);
  }

  // --------------------------------------------------------- room lifecycle
  function saveRoom(s) {
    if (!s.roomId) return;
    const data = {};
    for (const k of ROOM_KEYS) data[k] = s[k];
    s.roomStates[s.roomId] = data;
  }
  function calm(s) {
    // Re-entry resets transient combat phases so nothing ambushes a doorway.
    for (const e of s.enemies) {
      if (isDefeated(e)) continue;
      if (e.type === 'turret') {
        if (e.phase !== 'jammed') { e.phase = 'idle'; e.timer = Math.max(1.6, e.interval * .5); }
        e.shotsLeft = 0; e.locked = false;
      } else if (e.type === 'diver') {
        e.phase = 'submerged'; e.submerged = true; e.timer = 1.5; e.exposed = 0; e.locked = false;
      } else if (e.type === 'mortar') {
        e.phase = 'idle'; e.timer = Math.max(1.2, e.interval * .5); e.clang = 0; e.flash = 0;
      } else if (e.type === 'hart') {
        if (e.phase !== 'dormant') {
          e.phase = 'stalk'; e.timer = 1.3; e.exposed = 0; e.stunned = false; e.locked = false;
        }
      } else if (e.type === 'crown') {
        e.exposed = 0; e.attackPhase = 'idle'; e.attackTimer = 1.5; e.attackLocked = false;
        e.phase = e.stage === 3 ? 'eclipse-windup' : e.stage === 2 ? 'sealed' : 'guarded';
        if (e.stage === 3) e.timer = 1.35;
        e.floorSignature = null;
      } else if (e.type === 'shade' || e.type === 'twin') {
        e.phase = 'recover'; e.timer = 1.2; e.exposed = 0; e.shieldBreak = 0; e.lightCooldown = 0;
      } else if (e.phase !== 'dormant' && e.phase !== 'patrol') {
        e.phase = 'recover'; e.timer = 1.2; e.exposed = 0; e.shotsLeft = 0;
      }
    }
    if (s.escort) s.escort.invulnerable = 0;
  }
  function snapshot(s) {
    // The region checkpoint is kept beside (never inside) the room snapshot.
    s._entry = null;
    const region = s._regionEntry;
    s._regionEntry = null;
    const p = s.player, hp = p.hp, inv = p.invulnerable;
    p.hp = p.maxHp; p.invulnerable = 0;
    s._entry = JSON.stringify(s);
    p.hp = hp; p.invulnerable = inv;
    s._regionEntry = region === undefined ? null : region;
  }
  function returnPrism(s) {
    // A placed prism always travels back to the satchel when the warden leaves its room.
    const p = s.player;
    if (p.prism !== 'placed') return false;
    s.mirrors = s.mirrors.filter(m => !m.portable);
    p.prism = 'carried'; s.prismRoom = null;
    return true;
  }
  function enterRoom(s, id, spawn) {
    if (!s || !id) return false;
    const stored = s.roomStates[id];
    const def = stored ? null : lookupDef(id);
    if (!stored && !def) return false;
    let prismBack = false;
    if (s.roomId && s.roomId !== id) { prismBack = returnPrism(s); saveRoom(s); }
    const data = stored || buildRoom(def, id);
    delete s.roomStates[id];
    for (const k of ROOM_KEYS) s[k] = data[k];
    for (const k of ARRAY_KEYS) if (!Array.isArray(s[k])) s[k] = [];
    // Never restore a stray portable prism from a saved room.
    if (s.mirrors.some(m => m.portable) && s.prismRoom !== id) s.mirrors = s.mirrors.filter(m => !m.portable);
    s.roomId = id;
    s.regionId = s.room.region || s.regionId || 'tidal-abbey';
    if (['glass-kiln', 'night-observatory', 'drowned-crown'].includes(s.regionId)) {
      s.flags['polarity-unlocked'] = true;
      if (!['hot', 'cold'].includes(s.flags.polarity)) s.flags.polarity = 'hot';
    }
    ensureCleared(s, s.regionId);
    if (stored) calm(s);
    s.emitter = s.emitters[0] || null;
    const p = s.player;
    const want = spawn && Number.isFinite(spawn.x) && Number.isFinite(spawn.y) ? spawn : s.spawn;
    const spot = freeSpot(s, want.x, want.y, p.r);
    p.x = spot.x; p.y = spot.y;
    s.blade = null;
    s.burstTime = 0; s.burstOrigin = null; s._lastSafe = { x: p.x, y: p.y }; p.lightCharging = false;
    p.dashTime = 0; p.slashTime = 0; p.reflecting = false;
    s.shots = []; s.rings = []; s.particles = []; s.beams = []; s.lobs = [];
    s.lastHurt=null;
    s.transition = 1; s._exitArmed = false; s._wade = 0; s._sanctuaryCooldown = 0;
    s._glassGrace = 0; s._glassCooldown = 0; s._glassContact = false;
    if (!s.visited.includes(id)) s.visited.push(id);
    environment(s);
    light(s, 0);
    s.sanctuary = sanctuaryActive(s);
    s.objective = objective(s);
    roomMessage(s, prismBack ? (s.room.intro || s.room.name) + ' (The prism returns to your satchel.)' : s.room.intro || s.room.name);
    snapshot(s);
    return true;
  }
  function retryRoom(s) {
    if (!s || !s._entry) return s;
    const json = s._entry, data = JSON.parse(json), region = s._regionEntry || null;
    const equipment = copy(s.equipment || {});
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, data);
    s.equipment = Object.assign({}, s.equipment || {}, equipment);
    s._entry = json; s._regionEntry = region;
    s.status = 'playing';
    s.lastHurt=null;
    s.emitter = s.emitters[0] || null;
    s.transition = 1;
    roomMessage(s, s.room.intro || s.room.name);
    return s;
  }

  function authoredRegion(regionId) {
    if (regionId === 'tidal-abbey') return true;
    const rooms = PW.ROOMS && typeof PW.ROOMS === 'object' ? PW.ROOMS : {};
    return Object.keys(rooms).some(k => rooms[k] && rooms[k].region === regionId);
  }
  function ensureCleared(s, regionId) {
    const region = regionInfo(regionId);
    for (const c of region ? arr(region.challenges) : []) if (!(c.id in s.cleared)) s.cleared[c.id] = false;
  }
  function initialCleared() {
    // One key per challenge of every region that has authored rooms (see report: the
    // abbey pilot test compares cleared to exactly A1..A5 while Region 2 rooms are absent).
    const out = {};
    for (const region of arr(PW.REGIONS)) {
      if (!authoredRegion(region.id)) continue;
      for (const c of arr(region.challenges)) out[c.id] = false;
    }
    return out;
  }
  function checkpoint(s) {
    const entry = s._entry, region = s._regionEntry;
    s._entry = null; s._regionEntry = null;
    const json = JSON.stringify(s);
    s._entry = entry; s._regionEntry = region;
    return json;
  }
  function continueRegion(s) {
    if (!s || !s.next || !s.next.room) return s;
    const next = s.next;
    s.next = null;
    s.status = 'playing';
    s.player.hp = s.player.maxHp; s.player.invulnerable = 0;
    if (!enterRoom(s, next.room, next.spawn)) {
      s.next = next; s.status = 'cleared';
      announce(s, 'The way onward is not open yet.', 4, 3);
      return s;
    }
    s._regionEntry = checkpoint(s);
    return s;
  }
  function restartRegion(s) {
    if (!s) return s;
    const equipment = copy(s.equipment || {});
    const region = s._regionEntry || null;
    let data;
    if (region) { data = JSON.parse(region); }
    else { data = create(); }
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, data);
    s.equipment = Object.assign({}, s.equipment || {}, equipment);
    s._regionEntry = region;
    s.status = 'playing';
    s.lastHurt=null;
    s.emitter = s.emitters[0] || null;
    s.transition = 1;
    snapshot(s);
    roomMessage(s, s.room.intro || s.room.name);
    return s;
  }
  function create(opts) {
    opts = opts || {};
    const s = {
      status: 'ready', time: 0, score: 0, hits: 0, returns: 0,
      regionId: 'tidal-abbey', roomId: null, room: null,
      player: { x: 190, y: 540, r: 14, hp: 6, maxHp: 6, aimX: 1, aimY: 0,
        reflecting: false, slashTime: 0, slashCooldown: 0, dashTime: 0,
        dashCooldown: 0, invulnerable: 0, dashX: 1, dashY: 0, wading: false, prism: null,
        lightCharge: 0, lightCharging: false },
      burstTime: 0, burstOrigin: null, _burstHeld: false, _lastSafe: null,
      walls: [], gates: [], emitters: [], emitter: null, receivers: [], mirrors: [],
      water: [], breakwaters: [], shutters: [], tide: null, enemies: [], escort: null,
      thermalDef: null, thermal: { hot: false, phase: 0, flipIn: 0 }, glass: [],
      bridges: [], growth: [], levers: [], dams: [], lobs: [], next: null, prismRoom: null,
      escortExit: null, pickups: [], exits: [], beacon: null, rescue: null,
      sanctuaryZone: null, sanctuary: false,
      beams: [], shots: [], particles: [], rings: [],
      flags: {}, cleared: initialCleared(), visited: [], roomStates: {}, rewards: {}, equipment: {}, blade: null,
      objective: '', transition: 1, message: '',
      _slashHeld: false, _dashHeld: false, _slashSerial: 0, _nextShotId: 1,
      _sanctuaryCooldown: 0, _messageTime: 0, _exitArmed: false, _wade: 0, _entry: null,
      _placeHeld: false, _regionEntry: null, _messagePriority: 0, _messageAge: 0, _messageQueue: [],
      _glassGrace: 0, _glassCooldown: 0, _glassContact: false
    };
    if (!enterRoom(s, opts.room || 'cloister', opts.spawn)) enterRoom(s, 'cloister');
    return s;
  }

  // -------------------------------------------------------------- objectives
  function sanctuaryActive(s) {
    const z = s.sanctuaryZone;
    if (z) {
      if (z.receiver) {
        const r = s.receivers.find(rx => rx.id === z.receiver);
        z.active = r ? r.active : !!s.flags['lit:' + z.receiver];
      } else z.active = true;
      return z.active;
    }
    return s.receivers.some(r => r.kind === 'sanctuary' && r.active);
  }
  function objective(s) {
    const O = (s.room && s.room.objectives) || {};
    if (s.status === 'won') return O.won || (s.regionId === 'tidal-abbey' ? 'The abbey beacon burns again' :
      'The ' + regionName(s.regionId) + ' beacon burns again');
    if (s.status === 'cleared') return O.cleared || regionName(s.regionId) + ' restored · continue onward';
    const crown = s.enemies.find(e => e.type === 'crown');
    if (crown && !isDefeated(crown)) {
      if (crown.exposed > 0) return O.strike || 'Close in and strike the exposed Keeper';
      if (crown.stage === 1) return O.boss || 'Return artillery fire to break the eclipse shell';
      if (crown.stage === 2) return O.boss || 'Light both circuits as the floor changes';
      return O.boss || 'Burst during the eclipse telegraph, then strike close';
    }
    if (s.room.challenge === 'E5' && crown) {
      if (s.rescue && !s.rescue.freed) return O.rescue || 'Free Nacre';
      if (s.escort && !s.escort.arrived) return O.escort || 'Bring Ilex to safety';
      if (s.beacon && !s.beacon.reached) return O.beacon || 'Reach the final beacon';
    }
    const diver = s.enemies.find(e => e.type === 'diver' && !isDefeated(e));
    if (diver) return O.boss || (diver.submerged || diver.phase === 'diving' ?
      'Hold dry ground · watch the tide' : 'Return fire · expose armor');
    const hart = s.enemies.find(e => e.type === 'hart' && !isDefeated(e));
    if (hart) {
      if (hart.phase === 'dormant') return O.approach || O.boss || 'Approach the Root Hart';
      if (hart.exposed > 0) return O.strike || 'Strike the stunned hart';
      return O.boss || (s.dams.some(d => d.hp > 0) ? 'Bait its charge into a timber dam' : 'Bait its charge into stone');
    }
    if (s.beacon && !s.beacon.reached) {
      if (s.beacon.lit || s.beacon.requires.every(id => defeatedId(s, id))) return O.beacon || 'Reach the beacon';
      if (s.enemies.some(e => e.type === 'twin' && !isDefeated(e))) return O.fight || fightHint(s, s.beacon.requires);
    }
    if (s.escort && !s.escort.arrived && s.escort.hp > 0) return O.escort || 'Escort Ilex to safety';
    if (s.roomId === 'stars' && !s.flags['stars-crossed']) return O.route;
    if (s.roomId === 'lighthouse' && !gateOpen(s,'lighthouse-crown-lock')) return O.route;
    const gate = s.gates.find(g => !g.open && g.opensWhen && !g.optional);
    if (gate) {
      const c = gate.opensWhen;
      if (Array.isArray(c.receivers) && !c.receivers.every(id => { const r = s.receivers.find(x => x.id === id); return r ? r.active : s.flags['lit:' + id]; })) {
        const bells = c.receivers.filter(id => { const r = s.receivers.find(x => x.id === id); return r && r.kind === 'bell'; }).length;
        return O.seal || (bells > 1 ? 'Light both bells at once' : bells ? 'Ring the bell with light' : 'Light the seal');
      }
      if (Array.isArray(c.defeated) && !c.defeated.every(id => defeatedId(s, id))) return O.fight || fightHint(s, c.defeated);
    }
    if (s.rescue && !s.rescue.freed) {
      if (!s.rescue.requires.every(id => defeatedId(s, id))) return O.fight || fightHint(s, s.rescue.requires);
      if (s.rescue.requiresFlag && !s.flags[s.rescue.requiresFlag]) return O.route || (!s.room.challenge && O.seal) || 'Open a way to them';
      return O.rescue || (s.rescue.flag === 'ilex' ? 'Free Ilex' : 'Free the ' + s.rescue.flag);
    }
    if (gate) return O.gate || 'Find a way through';
    if (s.sanctuaryZone && !s.sanctuaryZone.active) return O.seal || 'Restore the sanctuary light';
    // Optional-room exits stay usable throughout; their HUD should describe the
    // remaining discovery before suggesting the return journey.
    const untaken = id => s.pickups.some(pk => pk.id === id && !pk.taken);
    if (s.roomId === 'ferry') {
      if (untaken('seed-lens')) return 'Cut the thorns · turn the prism west for the Seed Lens';
      if (untaken('ferry-heart')) return 'Dash east over the sinking root for the Ferry Heart';
    }
    if (s.roomId === 'obs-chart') return untaken('sky-chart') ? O.route : 'Return north to Moving Shutters';
    if (s.roomId === 'archive') return untaken('keeper-archive') ?
      (restored(s, 'channels') ? 'Follow the lit crossing to the Keeper Archive' : O.route) :
      'Return north to Rotating Galleries · east to the Switchback Shoal';
    if (s.roomId === 'quench') {
      const valve = s.levers.some(l => l.id === 'quench-valve' && !l.pulled), edge = untaken('kiln-edge');
      if (valve && s.flags['quench-release']) return 'Quench valve unlocked · slash beside the wheel';
      if (valve && edge) return O.route;
      if (valve) return 'Slash an incoming round or mirror one into a turret';
      if (edge) return 'Take the Glass Edge';
    }
    if (s.roomId === 'sanctuary') {
      const chart = untaken('keeper-chart'), heart = untaken('abbey-heart');
      if (chart && heart) return 'Take the keeper chart · collect the Tideglass heart from the lit reliquary';
      if (chart) return 'Take the keeper chart';
      if (heart) return 'Collect the Tideglass heart from the lit reliquary';
    }
    if (O.exit) return O.exit;
    const exit = s.exits.find(x => !s.visited.includes(x.to)) || s.exits[0];
    return exit ? 'Continue to ' + exit.toName : '';
  }
  function fightHint(s, ids) {
    const alive = s.enemies.filter(e => ids.includes(e.id) && !isDefeated(e));
    if (alive.some(e => e.type === 'crown')) return 'Return artillery fire · expose and strike the Keeper';
    if (alive.some(e => e.type === 'shade')) return 'Lure the shade into split light · strike while exposed';
    if (alive.some(e => e.type === 'twin')) return alive.some(e => e.exposed > 0) ? 'Strike an exposed star twin' :
      alive.some(e => e.linked && !defeatedId(s, e.linked)) ? 'Burst beside the shield link · strike a twin' : 'Return the lone twin’s fire · strike its core';
    if (alive.length && alive.every(e => e.type === 'mortar')) return 'Flank the mortars · strike behind the bark';
    return 'Return fire · expose armor';
  }
  function clearMet(s) {
    if (s.room.challenge === 'E5') return !!(s.beacon && s.beacon.reached);
    const c = s.room.clearWhen;
    if (c) return conditionMet(s, c);
    if (s.beacon) return s.beacon.lit || s.beacon.reached;
    const boss = s.enemies.find(e => e.type === 'diver' || e.type === 'hart' || e.type === 'crown');
    if (boss) return isDefeated(boss);
    if (s.escort) return s.escort.arrived;
    if (s.rescue) return s.rescue.freed;
    const main = s.gates.filter(g => g.main);
    const req = main.length ? main : s.gates.filter(g => !g.optional && g.opensWhen);
    return req.length > 0 && req.every(g => g.open);
  }
  function checkClear(s) {
    const ch = s.room.challenge;
    if (!ch || s.cleared[ch] === true || !clearMet(s)) return;
    s.cleared[ch] = true;
    award(s, 'clear:' + ch, 500);
    const info = typeof PW.challengeById === 'function' ? PW.challengeById(ch) : null;
    if (s.status === 'playing') announce(s, 'Challenge ' + ch + ' complete' + (info ? ': ' + info.title : '') + '.', 4, 2);
  }

  // -------------------------------------------------------------------- step
  function projectiles(s, dt, solids) {
    const p = s.player, esc = s.escort, remaining = [];
    for (const shot of s.shots.slice()) {
      if (s.status !== 'playing') break;
      shot.life -= dt;
      const distance = length(shot.vx, shot.vy) * dt;
      const end = raySegment(shot.x, shot.y, shot.vx, shot.vy, solids, distance);
      const nx = end.x, ny = end.y;
      let consumed = false;
      // The attachment cuts only the sword's forward arc and cannot reach through
      // walls. It destroys, never returns, a shot; there is no farming reward.
      if (!shot.friendly && s.flags['kiln-edge'] && p.slashTime > 0) {
        const dx = nx - p.x, dy = ny - p.y, d = length(dx, dy);
        if (d <= cutReach + shot.r && (dx * p.aimX + dy * p.aimY) / Math.max(EPS, d) > slashDot &&
          losClear(s, p.x, p.y, nx, ny)) {
          spark(s, nx, ny, 'slash', 8);
          releaseValve(s,'cut');
          continue;
        }
      }
      if (shot.friendly) {
        for (const e of s.enemies) {
          if (isDefeated(e) || (e.type === 'diver' && (e.submerged || e.phase === 'surfacing'))) continue;
          if (segmentDistance(e.x, e.y, shot.x, shot.y, nx, ny) <= e.r + shot.r) {
            returnedHit(s, e, shot.owner); consumed = true; break;
          }
        }
      } else if (segmentDistance(p.x, p.y, shot.x, shot.y, nx, ny) <= p.r + shot.r + (p.reflecting ? 9 : 0)) {
        const speed = Math.max(EPS, length(shot.vx, shot.vy));
        const facing = p.aimX * (-shot.vx / speed) + p.aimY * (-shot.vy / speed);
        if (p.reflecting && facing >= guardDot(s)) {
          shot.friendly = true; shot.vx = p.aimX * 390; shot.vy = p.aimY * 390;
          shot.x = p.x + p.aimX * 32; shot.y = p.y + p.aimY * 32;
          shot.life = 3;
          spark(s, shot.x, shot.y, 'light', 8);
          remaining.push(shot); continue;
        }
        hurt(s, 'shot'); consumed = true;
      } else if (esc && esc.hp > 0 && !esc.arrived &&
        segmentDistance(esc.x, esc.y, shot.x, shot.y, nx, ny) <= esc.r + shot.r) {
        hurtEscort(s); consumed = true;
      }
      if (!consumed && !end.rect && shot.life > 0) {
        shot.x = nx; shot.y = ny; remaining.push(shot);
      } else if (end.rect && !consumed) spark(s, nx, ny, shot.friendly ? 'light' : 'spark', 3);
    }
    if (s.status === 'playing') s.shots = remaining;
  }
  function rings(s, dt) {
    const p = s.player, esc = s.escort, keep = [];
    for (const ring of s.rings) {
      ring.r += ring.speed * dt;
      ring.life = clamp(1 - ring.r / ring.maxR, 0, 1);
      if (ring.hostile && s.status === 'playing') {
        if (!ring.hitPlayer && Math.abs(length(p.x - ring.x, p.y - ring.y) - ring.r) <= p.r + 8 &&
          losClear(s, ring.x, ring.y, p.x, p.y) && hurt(s, 'ring')) ring.hitPlayer = true;
        if (esc && !ring.hitEscort && esc.hp > 0 && !esc.arrived &&
          Math.abs(length(esc.x - ring.x, esc.y - ring.y) - ring.r) <= esc.r + 8 &&
          losClear(s, ring.x, ring.y, esc.x, esc.y) && hurtEscort(s)) ring.hitEscort = true;
      }
      if (ring.r < ring.maxR) keep.push(ring);
    }
    s.rings = keep;
  }
  function contactable(e) {
    if (isDefeated(e) || e.exposed > 0 || e.burstStun > 0 || e.type === 'turret') return false;
    if (e.type === 'diver') return ['volley-telegraph', 'volley-recover', 'recoil'].includes(e.phase);
    if (e.type === 'mortar') return false;
    if (e.type === 'hart') return e.phase === 'charge';
    if (e.type === 'shade') return e.phase === 'dash';
    if (e.type === 'twin') return e.phase === 'orbit';
    return true;
  }

  function glassHazards(s, dt) {
    s._glassCooldown = Math.max(0, num(s._glassCooldown, 0) - dt);
    const p = s.player;
    const touching = arr(s.glass).filter(g => g.mode === 'hazard' && g.active && overlapCircle(p.x, p.y, p.r, g));
    if (!touching.length) {
      s._glassContact = false;
      s._glassGrace = 0;
    } else {
      if (!s._glassContact) {
        s._glassContact = true;
        s._glassGrace = GLASS_GRACE;
        announce(s,touching[0].when==='cold'?'Freezing glass. Move off the blue hazard.':
          'Molten glass. Move off the red hazard.',2,1);
      } else s._glassGrace = Math.max(0, num(s._glassGrace, 0) - dt);
      if (s._glassGrace <= 0 && s._glassCooldown <= 0 && p.invulnerable <= 0 && p.dashTime <= 0) {
        if (hurt(s, 'glass')) s._glassCooldown = GLASS_CADENCE;
      }
    }
    for (const g of arr(s.glass)) {
      if (g.mode !== 'hazard' || !g.active || !touching.includes(g)) continue;
      const wait = s._glassGrace > 0 ? s._glassGrace : s._glassCooldown;
      g.warning = wait > 0 ? clamp(1 - wait / GLASS_TELEGRAPH, 0, 1) : 1;
    }
  }

  function step(s, input, dt) {
    if (!s || s.status !== 'playing') return s;
    input = input || {};
    dt = Number.isFinite(dt) ? clamp(dt, 0, 1 / 30) : 0;
    if (!dt) return s;
    s.time += dt; s.roomTime += dt;
    s.burstTime = Math.max(0, num(s.burstTime, 0) - dt);
    s.transition = Math.max(0, s.transition - dt / .6);
    const p = s.player;
    for (const key of ['slashTime', 'slashCooldown', 'dashTime', 'dashCooldown', 'invulnerable']) {
      p[key] = Math.max(0, p[key] - dt);
    }
    tickMessages(s, dt);
    if (input.polarity && !s._polarityHeld && s.flags['polarity-unlocked']) {
      s.flags.polarity = s.flags.polarity === 'cold' ? 'hot' : 'cold';
      spark(s, p.x, p.y, 'light', 6);
      announce(s, s.flags.polarity === 'hot' ? 'Hot lens: reflected light opens amber locks.' : 'Cold lens: reflected light opens blue locks.', 2, 0);
    }
    s._polarityHeld = !!input.polarity;
    const ax = Number.isFinite(input.ax) ? input.ax : 0, ay = Number.isFinite(input.ay) ? input.ay : 0;
    const aimLength = length(ax, ay);
    if (aimLength > .01) { p.aimX = ax / aimLength; p.aimY = ay / aimLength; }
    let mx = Number.isFinite(input.mx) ? input.mx : 0, my = Number.isFinite(input.my) ? input.my : 0;
    const moveLength = length(mx, my);
    if (moveLength > 1) { mx /= moveLength; my /= moveLength; }
    if (input.dash && !s._dashHeld && p.dashCooldown <= 0) {
      p.dashTime = .18; p.dashCooldown = 1.15;
      p.dashX = moveLength > .01 ? mx / Math.max(EPS, length(mx, my)) : p.aimX;
      p.dashY = moveLength > .01 ? my / Math.max(EPS, length(mx, my)) : p.aimY;
      p.invulnerable = Math.max(p.invulnerable, .24);
      spark(s, p.x, p.y, 'dash', 7);
    }
    p.reflecting = !!input.reflect && p.dashTime <= 0 && p.slashTime <= 0;
    let slashed = false;
    if (input.slash && !s._slashHeld && p.slashCooldown <= 0 && p.dashTime <= 0) {
      if (input.reflect && equipped(s, 'verdant-aqueduct', 'returning-blade')) {
        if (!s.blade) {
          s.blade = { x: p.x, y: p.y, vx: p.aimX * 430, vy: p.aimY * 430, phase: 'outbound', travel: 0, r: 9 };
          p.slashCooldown = .43;
          spark(s, p.x, p.y, 'slash', 6);
        }
      } else {
        const blade=bladeProfile(s);
        p.slashTime=blade.duration; p.slashCooldown=blade.recovery;
        p.reflecting = false; s._slashSerial++; slashed = true;
      }
    }
    const placing = !!input.place && !s._placeHeld;
    if (input.burst && !s._burstHeld) burstInput(s);
    s._burstHeld = !!input.burst;
    s._slashHeld = !!input.slash; s._dashHeld = !!input.dash; s._placeHeld = !!input.place;
    if (placing) placeInput(s);
    if (slashed) {
      slashWorld(s);
      // A slash turns the nearest rotatable mirror within reach.
      let best = null, bd = 70;
      for (const m of s.mirrors) {
        const d = length(m.x - p.x, m.y - p.y);
        if (!m.split && m.dirs.length > 1 && d <= bd) { best = m; bd = d; }
      }
      if (best) {
        best.index = (best.index + 1) % best.dirs.length;
        spark(s, best.x, best.y, 'light', 6);
        s.rings.push({ x: best.x, y: best.y, r: best.r, maxR: best.r + 26, speed: 110, life: 1, hostile: false, kind: 'mirror' });
      }
    }

    environment(s, dt);
    p.wading = inWater(s, p);
    const speed = (p.reflecting && !equipped(s, 'tidal-abbey', 'mobile-reflection') ? 108 : 190) * (p.wading ? WADE : 1);
    const dashSpeed = 520 * (p.wading ? .7 : 1);
    const oldX = p.x, oldY = p.y;
    moveBody(p, p.dashTime > 0 ? p.dashX * dashSpeed : mx * speed,
      p.dashTime > 0 ? p.dashY * dashSpeed : my * speed, dt, moveSolids(s));
    p.x = clamp(p.x, p.r, s.room.w - p.r); p.y = clamp(p.y, p.r, s.room.h - p.r);
    // Sampling the walk substeps prevents dashes jumping over an unlit gap.
    // A fall returns to permanent land, never to a vanished temporary path.
    const travel = length(p.x - oldX, p.y - oldY), samples = Math.max(1, Math.ceil(travel / 4));
    let fell = false;
    for (let sample = 0; sample <= samples && !fell; sample++) fell = unsupportedVoid(s, {
      x: oldX + (p.x - oldX) * sample / samples, y: oldY + (p.y - oldY) * sample / samples });
    if (fell) {
      const safe = s._lastSafe || s.spawn;
      p.x = safe.x; p.y = safe.y; p.dashTime = 0;
      hurt(s, 'void');
      announce(s, 'The star path fades. Burst before crossing and reach solid ground.', 3, 1);
    } else if (!arr(s.voids).some(v => overlapCircle(p.x, p.y, p.r + 2, v)) && !inWater(s, p)) {
      s._lastSafe = { x: p.x, y: p.y };
    }

    escortStep(s, dt);
    if (input.steady && p.reflecting && !input.slash && aimLength > .01) steadyMirror(s);
    light(s, dt);
    storedLight(s, dt);
    updateGates(s);
    for (const e of s.enemies) {
      if (s.status !== 'playing') break;
      if (isDefeated(e) && e.type !== 'turret') continue;
      if (e.burstStun > 0) { e.burstStun = Math.max(0, e.burstStun - dt); continue; }
      if (e.type === 'turret') turretStep(s, e, dt);
      else if (e.type === 'diver') diverStep(s, e, dt);
      else if (e.type === 'mortar') mortarStep(s, e, dt);
      else if (e.type === 'hart') hartStep(s, e, dt);
      else if (e.type === 'crown') crownStep(s, e, dt);
      else if (e.type === 'shade' || e.type === 'twin') nightStep(s, e, dt);
      else sentinelStep(s, e, dt);
    }
    projectiles(s, dt, blockers(s));
    bladeStep(s, dt);
    rings(s, dt);
    if (s.status === 'playing') lobs(s, dt);

    const walls = blockers(s);
    for (const e of s.enemies) {
      if (s.status !== 'playing') break;
      if (isDefeated(e) || e.type === 'turret') continue;
      const dx = e.x - p.x, dy = e.y - p.y, dist = length(dx, dy);
      if (e.type === 'mortar') {
        if (p.slashTime > 0 && e.lastSlash !== s._slashSerial && dist < e.r + bladeProfile(s).reach &&
          (dx * p.aimX + dy * p.aimY) / Math.max(EPS, dist) > slashDot &&
          !raySegment(p.x, p.y, dx, dy, walls, dist).rect) {
          e.lastSlash = s._slashSerial; mortarSlash(s, e);
        }
        continue;
      }
      if (e.exposed > 0 && p.slashTime > 0 && e.lastSlash !== s._slashSerial && dist < e.r + bladeProfile(s).reach &&
        (dx * p.aimX + dy * p.aimY) / Math.max(EPS, dist) > slashDot &&
        !raySegment(p.x, p.y, dx, dy, walls, dist).rect) {
        e.lastSlash = s._slashSerial; slashHit(s, e);
      }
      if (contactable(e) && dist < p.r + e.r) hurt(s, e.type === 'hart' ? 'charge' : 'contact');
      const esc = s.escort;
      if (esc && contactable(e) && esc.hp > 0 && !esc.arrived && length(e.x - esc.x, e.y - esc.y) < esc.r + e.r) hurtEscort(s);
    }
    if (s.status !== 'playing') return finish(s, dt);

    glassHazards(s, dt);
    if (s.status !== 'playing') return finish(s, dt);

    // Deep water drags and wounds the wader.
    if (p.wading) {
      s._wade += dt;
      if (s._wade >= WADE_HURT) { s._wade -= WADE_HURT; hurt(s, 'water'); }
    } else s._wade = Math.max(0, s._wade - dt);
    if (s.status !== 'playing') return finish(s, dt);

    s.sanctuary = sanctuaryActive(s);
    const zone = s.sanctuaryZone;
    if (zone && zone.active && length(p.x - zone.x, p.y - zone.y) < zone.r) {
      s._sanctuaryCooldown -= dt;
      if (s._sanctuaryCooldown <= 0 && p.hp < p.maxHp) {
        p.hp++; s._sanctuaryCooldown = 1; spark(s, p.x, p.y, 'heal', 6);
      }
    } else s._sanctuaryCooldown = Math.max(0, s._sanctuaryCooldown - dt);

    for (const pk of s.pickups) {
      if (pk.taken || length(p.x - pk.x, p.y - pk.y) > p.r + 20) continue;
      pk.taken = true; s.flags['pickup:' + pk.id] = true;
      spark(s, pk.x, pk.y, 'light', 12);
      if (pk.kind === 'prism') {
        if (!p.prism) p.prism = 'carried';
        s.flags.prism = true;
        award(s, rkey(s, 'pickup', pk.id), 150);
        announce(s, pk.text || 'A keeper’s prism. Press PRISM (Q) to set it down and bend the light; press again beside it to lift it.', 7, 2);
      } else if (pk.kind === 'stored-light') {
        s.flags['stored-light'] = true; p.lightCharge = 1;
        award(s, rkey(s, 'pickup', pk.id), 150);
        announce(s, pk.text || 'Stored light acquired. BURST (R) reveals star paths for six seconds. Recharge on sun pads or catch a beam.', 7, 2);
      } else if (pk.kind === 'heart') {
        p.maxHp++; p.hp = Math.min(p.maxHp, p.hp + 1);
        award(s, rkey(s, 'pickup', pk.id), 100);
        announce(s, pk.text || 'A keeper’s heart: +1 maximum health.', 5, 2);
      } else {
        s.flags[pk.kind] = true;
        award(s, rkey(s, 'pickup', pk.id), 150);
        announce(s, pk.text || (pk.kind === 'chart' ? 'The keeper chart marks the Bell Diver’s seams: it stays exposed longer.' : 'Found something.'), 6, 2);
      }
    }

    const rescue = s.rescue;
    if (rescue && !rescue.freed && rescue.requires.every(id => defeatedId(s, id)) &&
      (!rescue.requiresFlag || s.flags[rescue.requiresFlag]) &&
      length(p.x - rescue.x, p.y - rescue.y) < 42) {
      const rflag = rescue.flag || 'ilex';
      rescue.freed = true; s.flags[rflag] = true; s.flags['rescue:' + s.roomId] = true;
      award(s, rkey(s, 'rescue', rflag), 700 + p.hp * 50);
      spark(s, rescue.x, rescue.y, 'light', 25);
      if (rescue.completes) {
        s.status = 'won'; p.reflecting = false;
        announce(s, rescue.text || 'Ilex is free. The first beacon answers. Courtyard complete.', 8, 3);
      } else announce(s, rescue.text || 'Ilex is free. "The sluice court is next — I’ll follow your light."', 6, 2);
    }

    const beacon = s.beacon;
    if (beacon && !beacon.reached) {
      if (!beacon.lit && beacon.requires.every(id => defeatedId(s, id))) beacon.lit = true;
      if (beacon.lit && length(p.x - beacon.x, p.y - beacon.y) < 46) {
        beacon.reached = true; p.reflecting = false;
        // A beacon with `next` completes this region only; without it the game is won.
        s.status = beacon.next ? 'cleared' : 'won';
        if (beacon.next) s.next = copy(beacon.next);
        s.flags['beacon:' + s.regionId] = true;
        checkClear(s);
        award(s, 'beacon:' + s.regionId, 1000 + p.hp * 50);
        spark(s, beacon.x, beacon.y, 'light', 30);
        announce(s, beacon.text || (s.regionId === 'tidal-abbey' ?
          'The abbey beacon burns again. The Tidal Abbey is restored.' :
          'The ' + regionName(s.regionId) + ' beacon burns again. The ' + regionName(s.regionId) + ' is restored.'), 10, 3);
        if (s.status === 'won' && s.flags['restoration-choice']) {
          announce(s, s.flags['restoration-choice'] === 'channels' ?
            'Nacre and Ilex reach the coast. Sera\u2019s channels hold the star roads open, and the ferrymen return to every drowned shore.' :
            'Nacre and Ilex reach the coast. Sera\u2019s strengthened beacons stand watch, keeping the eclipse from claiming another keeper.', 12, 3);
        }
      }
    }

    if (s.status === 'playing') {
      const touching = s.exits.find(x => overlapCircle(p.x, p.y, p.r, x));
      if (!touching) s._exitArmed = true;
      else if (s._exitArmed && touching.to) {
        if (enterRoom(s, touching.to, touching.spawn)) return s;
        s._exitArmed = false;
        announce(s, 'That way is sealed for now.', 2, 0);
      }
    }
    checkClear(s);
    return finish(s, dt);
  }
  function finish(s, dt) {
    s.particles = s.particles.filter(particle => {
      particle.life -= dt;
      particle.x += (particle.vx || 0) * dt; particle.y += (particle.vy || 0) * dt;
      return particle.life > 0;
    });
    s.objective = objective(s);
    if (s._messageTime === 0 && s.status === 'playing' && !nextMessage(s)) s.message = '';
    return s;
  }

  // ------------------------------------------------------------ tools & slash
  function bladeStep(s, dt) {
    const blade = s.blade, p = s.player;
    if (!blade || s.status !== 'playing') return;
    if (blade.phase === 'returning') {
      // The unarmed returning blade follows its light tether through scenery.
      const d = length(p.x - blade.x, p.y - blade.y);
      if (d <= 22 + 500 * dt) { s.blade = null; spark(s, p.x, p.y, 'light', 4); return; }
      blade.x += (p.x - blade.x) / d * 500 * dt;
      blade.y += (p.y - blade.y) / d * 500 * dt;
      return;
    }
    const distance = Math.min(430 * dt, 320 - blade.travel);
    const end = raySegment(blade.x, blade.y, blade.vx, blade.vy, blockers(s), distance);
    const targets = s.enemies.filter(e => !isDefeated(e) && !(e.type === 'diver' && e.submerged) &&
      segmentDistance(e.x, e.y, blade.x, blade.y, end.x, end.y) <= e.r + blade.r)
      .sort((a, b) => length(a.x - blade.x, a.y - blade.y) - length(b.x - blade.x, b.y - blade.y));
    if (targets.length) {
      const e = targets[0];
      if (e.type === 'mortar') mortarSlash(s, e, blade, 1);
      else if (e.exposed > 0) slashHit(s, e, 2);
      else spark(s, e.x, e.y, 'spark', 6);
      blade.phase = 'returning';
    }
    blade.travel += length(end.x - blade.x, end.y - blade.y);
    blade.x = end.x; blade.y = end.y;
    if (end.rect || blade.travel >= 320 - EPS) blade.phase = 'returning';
  }
  function prismGuide(s) {
    const p=s.player;
    if(!p.prism)return null;
    const placed=s.mirrors.filter(m=>m.portable);
    const near=placed.slice().sort((a,b)=>length(a.x-p.x,a.y-p.y)-length(b.x-p.x,b.y-p.y))[0];
    const recall=equipped(s,'glass-kiln','prism-recall');
    const capacity=equipped(s,'glass-kiln','second-prism')?2:1;
    const plan={near,recall,capacity,placed};
    if(near&&(recall||length(near.x-p.x,near.y-p.y)<=80))
      return Object.assign(plan,{action:recall?'Recall':'Lift'});
    if(placed.length>=capacity)return Object.assign(plan,{action:'Return'});
    const x=p.x+p.aimX*34,y=p.y+p.aimY*34,r=14;
    const blocked=x<r||y<r||x>s.room.w-r||y>s.room.h-r||
      moveSolids(s).some(w=>overlapCircle(x,y,r,w))||
      s.water.some(w=>w.active&&inRect(x,y,w))||
      s.bridges.some(b=>overlapCircle(x,y,r,b))||
      arr(s.voids).some(b=>overlapCircle(x,y,r,b))||
      arr(s.starPaths).some(b=>overlapCircle(x,y,r,b))||
      bodies(s).some(o=>o!==p&&length(o.x-x,o.y-y)<o.r+r);
    const index=(Math.round(Math.atan2(p.aimY,p.aimX)/(Math.PI/4))+8)%8;
    return Object.assign(plan,{action:blocked?'Blocked':'Place',x,y,r,index});
  }
  PW.prismGuide=prismGuide;
  function placeInput(s) {
    const plan=prismGuide(s);
    if(!plan)return;
    const p=s.player,{near,recall,capacity,placed,action}=plan;
    if(action==='Lift'||action==='Recall') {
      s.mirrors = s.mirrors.filter(m => m !== near);
      p.prism = placed.length > 1 ? 'placed' : 'carried';
      s.prismRoom = placed.length > 1 ? s.roomId : null;
      spark(s, near.x, near.y, 'light', 8);
      announce(s, recall ? 'Prism recalled to your satchel.' : 'Prism lifted.', 1.5, 0);
      return;
    }
    if(action==='Blocked') {
      announce(s, 'The prism needs dry, open ground.', 2, 0);
      return;
    }
    if(action==='Place') {
      const {x,y,r,index}=plan;
      const id = placed.some(m => m.id === 'prism') ? 'prism-second' : 'prism';
      s.mirrors.push({ id, portable: true, x, y, r, split: false,
        dirs: PRISM_DIRS.map(d => d.slice()), index, lit: false });
      p.prism = 'placed'; s.prismRoom = s.roomId;
      spark(s, x, y, 'light', 10);
      s.rings.push({ x, y, r, maxR: r + 30, speed: 120, life: 1, hostile: false, kind: 'prism' });
      announce(s, capacity === 2 && placed.length === 0 ?
        'First prism set. Walk away and press PRISM to place the second; press nearby to lift one.' :
        'Prism set. Slash beside it to turn it; press PRISM beside it to lift it.', 3, 0);
      return;
    }
    announce(s, capacity === 2 ? 'Both prisms are set. Walk back to lift one.' : 'Walk back to lift the prism.', 2, 0);
  }
  function slashWorld(s) {
    const p = s.player;
    for (const g of s.growth) {
      if (!g.alive || !overlapCircle(p.x, p.y, 56, g)) continue;
      g.alive = false; g.timer = g.regrow; g.held = false;
      spark(s, g.x + g.w / 2, g.y + g.h / 2, 'growth', 12);
      announce(s, g.regrow > 0 ? 'Bramble cut. It will grow back.' : 'Bramble cut.', 1.6, 0);
    }
    for (const l of s.levers) {
      if (l.pulled || length(l.x - p.x, l.y - p.y) > 60) continue;
      if (l.id==='seal-lever' && (s.flags.valve || !gateOpen(s,'seal-grille'))) {
        announce(s, s.flags.valve ? 'The valve is open. The ferry route stays flooded.' :
          'Light the sluice eye to lift the grille.', 3, 2);
        continue;
      }
      if (l.id==='quench-valve' && !s.flags['quench-release'] && !s.flags[l.flag]) {
        announce(s,s.flags['kiln-edge'] ? 'Locked. Aim at an incoming round and slash to cut it.' :
          'Locked. Face a turret with Mirror and send a shot back into it.', 3, 2);
        continue;
      }
      l.pulled = true; s.flags[l.flag] = true; s.flags['lever:' + l.id] = true;
      award(s, rkey(s, 'lever', l.id), 50);
      spark(s, l.x, l.y, 'light', 10);
      announce(s, l.text || 'The lever drops with a clunk.', 4, 2);
    }
  }
  function mortarSlash(s, e, source, damage) {
    source = source || s.player;
    const [ux, uy] = unit(source.x - e.x, source.y - e.y, -e.facingX, -e.facingY);
    if (ux * e.facingX + uy * e.facingY < .3) {
      e.hp = Math.max(0, e.hp - (damage || (equipped(s, 'verdant-aqueduct', 'heavy-strike') ? 2 : 1))); e.flash = .35;
      spark(s, e.x, e.y, 'slash', 12);
      if (e.hp === 0) defeat(s, e);
      else announce(s, 'Through the soft bark! One more strike.', 1.6, 0);
    } else {
      e.clang = .35;
      spark(s, e.x + e.facingX * e.r, e.y + e.facingY * e.r, 'spark', 8);
      s.rings.push({ x: e.x + e.facingX * e.r, y: e.y + e.facingY * e.r, r: 6, maxR: 34, speed: 140,
        life: 1, hostile: false, kind: 'clang' });
      announce(s, 'Clang! The bark plate faces you. Strike from behind or the side.', 2, 0);
    }
  }

  PW.create = create;
  PW.step = step;
  PW.raySegment = raySegment;
  PW.enterRoom = enterRoom;
  PW.retryRoom = retryRoom;
  PW.continueRegion = continueRegion;
  PW.restartRegion = restartRegion;
  PW.equipmentChoices = equipmentChoices;
  PW.chooseEquipment = chooseEquipment;
  PW.restorationChoices = restorationChoices;
  PW.chooseRestoration = chooseRestoration;
  PW.equipmentCatalog = () => copy(EQUIPMENT);
  PW.announce = announce;
  PW.FALLBACK_CLOISTER = FALLBACK_CLOISTER;
})(typeof window !== 'undefined' ? window : globalThis);
