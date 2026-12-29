(function (global) {
  'use strict';
  var TL = global.TL = global.TL || {}, W = 33, H = 25;
  var charts = ['The Quiet Reach', 'Copper Shoals', 'The Split Current', 'Blackwater Sound', 'The Last Anchorage'];
  function index(x, y) { return y * W + x; }
  function random(s) { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; }
  function board(s) {
    s.cells = Array(W * H).fill(0);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++)
      if (!x || !y || x === W - 1 || y === H - 1) s.cells[index(x, y)] = 1;
    s.player = { x: 0, y: 12 }; s.anchor = { x: 0, y: 12 }; s.trail = [];
    // Each chart starts with its own safe approach. Keep the original
    // random sequence for the training chart, then spread out the squalls.
    var weather = [
      [[21,6,8,12]],
      [[5,5,8,3],[18,4,10,6]],
      [[6,5,4,15],[22,5,6,15]],
      [[6,5,5,6],[22,6,6,6],[13,16,8,4]],
      [[4,15,6,5],[15,4,6,6],[23,13,6,7]]
    ][s.stage];
    s.enemies = weather.map(function (bounds) {
      var angle = random(s) * Math.PI * 2, speed = 2.7 + s.stage * 0.4;
      return { x: bounds[0] + random(s) * bounds[2], y: bounds[1] + random(s) * bounds[3],
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed };
    });
    var lights = [
      [[7,6],[9,18],[17,10],[25,5],[26,19]],
      [[5,12],[13,4],[18,17],[25,13],[9,19]],
      [[5,10],[13,19],[16,6],[22,14],[28,4]],
      [[6,17],[14,12],[18,4],[24,19],[28,13]],
      [[5,6],[12,15],[17,20],[21,10],[27,5]]
    ];
    s.buoys = lights[s.stage].map(function (p) { return { x: p[0], y: p[1] }; });
    s.claim = null; s.fault = null;
    s.time = 90; s.freeze = 0; s.invulnerable = 0; s.ratio = 0; s.clear = false;
    s.last = 'Leave the shore. Reconnect to claim water.'; s.event = 'ready'; s.serial++;
  }
  function newGame(seed) {
    var s = { seed: (seed === undefined ? 731 : seed) >>> 0, score: 0, lives: 3, stage: 0,
      charges: 1, rescued: 0, over: false, won: false, serial: 0 };
    board(s); return s;
  }
  function touching(s, p) {
    return s.enemies.some(function (e) { return Math.hypot(p.x - e.x, p.y - e.y) < 0.8; });
  }
  function hit(s, point, crossed) {
    if (s.over || s.clear) return false;
    // Protection saves a life. The exposed cable must still retract, or
    // the next fill can erase the only source of open water on a chart.
    var safe = s.invulnerable > 0;
    // Save where the cable actually broke, even far behind the boat.
    // The old polyline is detached before the next launch.
    s.fault = { x: point.x, y: point.y, line: [s.anchor].concat(s.trail) };
    s.trail = []; s.player = { x: s.anchor.x, y: s.anchor.y };
    if (!safe) { s.lives--; s.invulnerable = 0.8; }
    s.last = safe ? 'Cable reeled in. You kept your life.' :
      crossed ? 'You crossed your cable. Retrace to reel it in.' : 'A storm cut the cable. Try a shorter loop.';
    s.event = safe ? 'reel' : 'hit'; s.serial++;
    if (s.lives <= 0) { s.over = true; s.last = 'Out of cables.'; }
    return true;
  }
  function capture(s) {
    var seen = Array(W * H).fill(false), queue = [], head = 0;
    s.trail.forEach(function (p) { s.cells[index(p.x, p.y)] = 1; });
    s.enemies.forEach(function (e) {
      var k = index(Math.round(e.x), Math.round(e.y));
      if (!s.cells[k] && !seen[k]) { seen[k] = true; queue.push(k); }
    });
    while (head < queue.length) {
      var k = queue[head++], x = k % W, y = Math.floor(k / W);
      [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach(function (p) {
        if (p[0] < 0 || p[0] >= W || p[1] < 0 || p[1] >= H) return;
        var n = index(p[0], p[1]);
        if (!seen[n] && !s.cells[n]) { seen[n] = true; queue.push(n); }
      });
    }
    var gained = s.trail.length, claimed = 0, rescued = 0;
    for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) {
      var cell = index(x, y);
      if (!s.cells[cell] && !seen[cell]) { s.cells[cell] = 1; gained++; }
      if (s.cells[cell]) claimed++;
    }
    s.buoys.forEach(function (b) {
      if (!b.saved && s.cells[index(b.x, b.y)]) { b.saved = true; rescued++; }
    });
    s.rescued += rescued; s.charges = Math.min(3, s.charges + rescued);
    var points = gained * 10 + rescued * 250;
    s.score += points; s.ratio = claimed / ((W - 2) * (H - 2));
    s.claim = { cells: gained, rescued: rescued, points: points, bonus: 0 };
    s.trail = []; s.last = '+' + points + (rescued ? ' · ' + rescued + (rescued === 1 ? ' buoy' : ' buoys') : ' · Cable secured');
    s.event = 'capture'; s.serial++;
    if (s.ratio >= 0.6) {
      s.clear = true; s.claim.bonus = Math.ceil(s.time) * 20 + (s.stage + 1) * 500; s.score += s.claim.bonus;
      s.last = 'Safe passage secured.'; s.event = 'clear';
      if (s.stage === charts.length - 1) { s.won = true; s.over = true; }
    }
  }
  function move(s, dx, dy) {
    if (s.over || s.clear || !Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) !== 1) return false;
    var x = s.player.x + dx, y = s.player.y + dy;
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    var n = index(x, y), tail = s.trail[s.trail.length - 2] || s.anchor;
    if (s.trail.length && tail.x === x && tail.y === y) {
      s.trail.pop(); s.player = { x: x, y: y }; return true;
    }
    if (!s.cells[n]) {
      if (s.trail.some(function (p) { return p.x === x && p.y === y; })) { hit(s, { x: x, y: y }, true); return false; }
      if (!s.trail.length) s.anchor = { x: s.player.x, y: s.player.y };
      // A cable may never seal a storm inside a claimed cell.
      if (touching(s, { x: x, y: y })) { hit(s, { x: x, y: y }); return false; }
      s.trail.push({ x: x, y: y });
    } else if (s.trail.length) {
      var cut = s.trail.find(function (p) { return touching(s, p); });
      if (cut) { hit(s, cut); return false; }
      capture(s);
    }
    s.player = { x: x, y: y }; return true;
  }
  function pulse(s) {
    if (s.over || s.clear || s.charges <= 0 || s.freeze > 0) return false;
    s.charges--; s.freeze = 2.5; s.event = 'pulse'; s.serial++;
    s.last = 'Storm held · 2.5 seconds'; return true;
  }
  function tick(s, dt) {
    if (s.over || s.clear || !Number.isFinite(dt) || dt <= 0) return;
    dt = Math.min(dt, 0.05);
    s.time = Math.max(0, s.time - dt); s.invulnerable = Math.max(0, s.invulnerable - dt);
    var held = Math.min(dt, s.freeze); s.freeze -= held;
    if (!s.time) { s.over = true; s.fault = null; s.last = 'The tide closed in.'; s.event = 'hit'; s.serial++; return; }
    dt -= held;
    if (dt <= 0) return;
    function blocked(x, y) { return x < 1 || x > W - 2 || y < 1 || y > H - 2 || s.cells[index(Math.round(x), Math.round(y))]; }
    s.enemies.forEach(function (e) {
      var nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
      if (blocked(nx, e.y)) e.vx *= -1; else e.x = nx;
      if (blocked(e.x, ny)) e.vy *= -1; else e.y = ny;
      var cut = s.trail.find(function (p) { return Math.hypot(p.x - e.x, p.y - e.y) < 0.8; });
      if (cut) hit(s, cut);
    });
  }
  function practice(stage, seed) {
    if (!Number.isInteger(stage) || stage < 0 || stage >= charts.length) return null;
    // Advance exactly the same seeded sequence used by normal voyages.
    var s = newGame(seed);
    while (s.stage < stage) { s.stage++; board(s); }
    s.practice = true;
    return s;
  }
  function next(s) {
    if (!s.clear || s.over || s.practice) return false;
    s.stage++; board(s); return true;
  }
  TL.Logic = { W: W, H: H, charts: charts, index: index, newGame: newGame,
    move: move, tick: tick, pulse: pulse, next: next, practice: practice };
})(window);
