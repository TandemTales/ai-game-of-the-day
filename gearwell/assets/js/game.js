(function (global) {
  'use strict';
  var GW = global.GW, L = GW.Logic, A = GW.Audio;
  var canvas = document.getElementById('board'), panel = document.getElementById('panel');
  var title = document.getElementById('panel-title'), copy = document.getElementById('panel-copy');
  var startButton = document.getElementById('start'), scoreEl = document.getElementById('score');
  var linesEl = document.getElementById('lines'), levelEl = document.getElementById('level');
  var notice = document.getElementById('notice'), rewindButton = document.getElementById('rewind');
  var bankStatus = document.getElementById('bank-status');
  var state = L.newGame(), mode = 'title', last = performance.now(), noticeAt = 0, submitted = false;
  var pauseButton = document.getElementById('pause'), muteButton = document.getElementById('mute');
  var timekeeper = document.getElementById('timekeeper');
  var reduce = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var reactions = { idle: [0, 24], clear: [24, 16], rewind: [40, 16], rest: [56, 12] };
  var clip = 'idle', clipStart = 0, lastPose = -1, holds = [];

  function animate(name) { clip = name; clipStart = performance.now(); }
  function showPose(now) {
    if (!timekeeper.style) return;
    var clock = Math.max(0, now - clipStart);
    var pose = Math.floor(clock * (clip === 'idle' ? .006 : .012));
    if (pose >= reactions[clip][1] && clip !== 'idle' && clip !== 'rest') {
      animate('idle'); pose = 0;
    }
    var seq = reactions[clip];
    var index = reduce ? 0 : seq[0] + (clip === 'rest' ? Math.min(pose, 6) : pose % seq[1]);
    if (lastPose === index) return;
    lastPose = index;
    timekeeper.style.backgroundPosition = (index % 8 * 100 / 7) + '% ' + (Math.floor(index / 8) * 100 / 8) + '%';
  }
  function changeMode(next) {
    mode = next;
    holds.forEach(function (release) { release(); });
    panel.hidden = mode === 'playing';
    if (panel.hidden && canvas.focus) canvas.focus({ preventScroll: true });
    panel.classList.toggle('intro', mode === 'title');
    pauseButton.hidden = mode !== 'playing';
    if (timekeeper.parentNode) {
      document.getElementById(panel.hidden ? 'perch' : 'roost').appendChild(timekeeper);
    }
    animate(mode === 'end' || mode === 'paused' ? 'rest' : 'idle');
    last = performance.now();
    hud();
  }
  function pause() {
    if (mode === 'paused') { changeMode('playing'); return; }
    if (mode !== 'playing') return;
    title.textContent = 'Paused';
    copy.textContent = 'Clear a row with a gold gear to earn a cog. Three cogs let you replay the last piece.';
    startButton.textContent = 'RESUME';
    changeMode('paused');
  }
  function syncSound() {
    var muted = A.isMuted && A.isMuted();
    muteButton.textContent = muted ? '♪̸' : '♪';
    muteButton.setAttribute('aria-pressed', muted ? 'true' : 'false');
  }
  muteButton.addEventListener('click', function () { A.toggle(); syncSound(); muteButton.blur(); });
  pauseButton.addEventListener('click', pause);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && mode === 'playing') pause();
  });
  global.addEventListener('blur', function () { holds.forEach(function (release) { release(); }); });
  syncSound();

  function resizeCanvas() {
    var rect = canvas.getBoundingClientRect(), ratio = global.devicePixelRatio || 1;
    var width = Math.max(1, Math.round(rect.width * ratio));
    var height = Math.max(1, Math.round(rect.height * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width; canvas.height = height;
    }
  }
  if (global.ResizeObserver) new global.ResizeObserver(resizeCanvas).observe(canvas);
  global.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  function hud() {
    scoreEl.textContent = state.score.toLocaleString();
    linesEl.textContent = state.lines; levelEl.textContent = state.level;
    rewindButton.disabled = mode !== 'playing' || state.cogs < 3 || !state.history;
    var canRewind = mode === 'playing' && !rewindButton.disabled;
    bankStatus.textContent = canRewind ? state.cogs + ' COGS' : state.cogs + ' / 3 COGS';
    bankStatus.classList.toggle('ready', canRewind);
    rewindButton.setAttribute('aria-label', canRewind ? 'Rewind last lock, spend three cogs' : 'Rewind needs three cogs and a locked piece');
    var status = state.last === 'LOCKED' ? 'Clear gears · earn rewinds' :
      state.last === 'LAST LOCK REWOUND' ? 'REWOUND · PLACE IT AGAIN' :
      state.last === 'READY' ? '3 cogs = 1 rewind' : state.last;
    if (notice.textContent !== status) notice.textContent = status;
  }
  function start() {
    state = L.newGame(); submitted = false;
    state.last = 'CLEAR GOLD GEARS'; noticeAt = performance.now(); changeMode('playing');
  }
  startButton.addEventListener('click', function () { if (mode === 'paused') pause(); else start(); });
  function end() {
    if (mode !== 'playing') return;
    title.textContent = 'Well full';
    copy.textContent = state.score.toLocaleString() + ' points · ' + state.lines +
      (state.lines === 1 ? ' line cleared · level ' : ' lines cleared · level ') + state.level + '.';
    startButton.textContent = 'PLAY AGAIN'; changeMode('end'); submit();
  }
  function act(action) {
    if (mode !== 'playing') return;
    var oldHistory = state.history, oldLines = state.lines, worked = false;
    if (action === 'left') worked = L.move(state, -1, 0);
    else if (action === 'right') worked = L.move(state, 1, 0);
    else if (action === 'rotate') worked = L.rotate(state);
    else if (action === 'down') { worked = L.move(state, 0, 1); if (worked) state.score++; else { L.lock(state); worked = true; } }
    else if (action === 'drop') { L.hardDrop(state); worked = true; }
    else if (action === 'rewind') worked = L.rewind(state);
    if (worked) {
      if (action === 'rotate') A.rotate();
      else if (action === 'rewind') { A.rewind(); animate('rewind'); }
      else if (state.history !== oldHistory) A.lock();
      else A.move();
      if (state.lines > oldLines) { A.clear(); animate('clear'); }
      if (action === 'rewind' || state.history !== oldHistory) noticeAt = performance.now();
      hud();
    }
    if (state.over) end();
  }
  document.addEventListener('keydown', function (e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((key === 'Enter' || key === ' ') && /^(A|BUTTON)$/.test(e.target.tagName)) return;
    if (key === 'p' || key === 'Escape') {
      if (!e.repeat) pause();
      return;
    }
    if (mode !== 'playing') {
      if (key === 'Enter' || (key === ' ' && mode === 'title')) {
        e.preventDefault();
        if (!e.repeat) { if (mode === 'paused') pause(); else start(); }
      }
      return;
    }
    var action = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
      ArrowDown: 'down', s: 'down', ArrowUp: 'rotate', w: 'rotate', x: 'rotate',
      ' ': 'drop', Enter: 'drop', u: 'rewind' }[key];
    if (!action) return;
    e.preventDefault();
    if (!(e.repeat && (action === 'rotate' || action === 'drop' || action === 'rewind'))) act(action);
  });
  document.querySelectorAll('[data-action]').forEach(function (button) {
    var timer = null, action = button.getAttribute('data-action');
    function stop() { if (timer) clearInterval(timer); timer = null; button.classList.remove('pressed'); }
    holds.push(stop);
    button.addEventListener('click', function (e) { if (e.detail === 0) act(action); });
    button.addEventListener('pointerdown', function (e) {
      if (mode !== 'playing' || timer || e.button !== 0) return;
      canvas.focus({ preventScroll: true });
      e.preventDefault(); button.setPointerCapture(e.pointerId); button.classList.add('pressed');
      act(action);
      if (mode === 'playing' && (action === 'left' || action === 'right' || action === 'down'))
        timer = setInterval(function () { act(action); }, 115);
    });
    button.addEventListener('pointerup', stop); button.addEventListener('pointercancel', stop);
    button.addEventListener('lostpointercapture', stop);
  });
  async function submit() {
    if (submitted || state.score <= 0 || global.location.protocol === 'file:') return;
    submitted = true;
    var run = state;
    try {
      var response = await fetch('/api/leaderboard/rank?gameId=gearwell&score=' + state.score);
      if (!response.ok) return;
      var rank = Number((await response.json()).rank);
      if (state !== run || !Number.isFinite(rank) || rank < 1 || rank > 20) return;
      var name = global.prompt('Top 20! Rank #' + rank + '. Name for the leaderboard?');
      if (name === null) return;
      name = String(name).trim().replace(/[^\w \-'.!]/g, '').slice(0, 20);
      if (!name) return;
      await fetch('/api/leaderboard/submit', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId: 'gearwell', name: name, score: run.score }) });
    } catch (e) { /* Offline play continues. */ }
  }
  function frame(now) {
    var dt = Math.min(.1, (now - last) / 1000); last = now;
    if (mode === 'playing') {
      var oldHistory = state.history, oldLines = state.lines;
      L.tick(state, dt);
      if (state.history !== oldHistory) {
        A.lock(); if (state.lines > oldLines) { A.clear(); animate('clear'); }
        noticeAt = now;
        hud();
      }
      if (state.over) end();
    }
    if (mode === 'playing') GW.Render.draw(canvas, state, (now - noticeAt) / 1000);
    showPose(now);
    global.requestAnimationFrame(frame);
  }
  changeMode('title'); global.requestAnimationFrame(frame);
  GW.Game = { start: start, pause: pause, act: act, getState: function () { return state; }, getMode: function () { return mode; } };
})(window);
