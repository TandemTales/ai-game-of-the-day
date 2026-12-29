(function (global) {
  'use strict';
  const PL = global.PL, L = PL.Logic, A = PL.Audio, R = PL.Render, C = PL.Conductor;
  const $ = id => document.getElementById(id);
  const concert = $('concert'), canvas = $('loom'), book = $('book'), main = $('stage');
  const chapters = ['The Orrery', 'Sea of Glass', 'Evening Garden', 'Dawn Chorus'];
  const roman = ['I','II','III','IV'];
  const keys = ['d','f','j','k'];
  const bestKey = 'pulse-loom.best.v1';
  const text = (node, value) => {
    if (node.textContent !== String(value)) node.textContent = value;
  };
  function read(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }
  function store(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Session settings still work. */ }
  }
  let personal = Math.max(0, Number(read(bestKey, 0)) || 0);
  let muted = read('pulse-loom.mute','no') === 'yes';
  let offset = Math.max(-200,Math.min(200,Number(read('pulse-loom.offset',0)) || 0));
  let needsPaint = false, generation = 0, previousStamp = performance.now(), dialogPage = '', suspended = false;
  let run = L.newRun();
  const noMotion = global.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = {
    mode:'title', started:0, delay:0,
    reduced:read('pulse-loom.still',noMotion?'yes':'no') === 'yes'
  };
  function clearLights() {
    Object.assign(state, {
      time:run.cue * L.BEAT, section:run.section, raw:run.cue * L.BEAT, submitted:false,
      pulses:[-5,-5,-5,-5], flashes:[-5,-5,-5,-5], flashUntil:-5, flashBase:-1,
      flashLane:-1, judge:'', judgeAt:-5, judgeLane:-1, judgeBase:0
    });
    text($('feedback'),'');
  }
  function setMode(mode) {
    const performing = ['playing','paused','starting','countdown'].includes(mode);
    state.mode = mode;
    concert.dataset.mode = mode;
    concert.classList.toggle('performing',performing);
    concert.classList.toggle('rehearsal',performing && run.practice);
    $('stage').hidden = !performing;
    $('panel').hidden = mode !== 'title';
    $('finale').hidden = mode !== 'end';
    $('turn').hidden = mode !== 'title';
    $('pause').hidden = !performing;
    $('count').hidden = mode !== 'countdown' && mode !== 'starting';
    $('alert').hidden = mode !== 'playing';
    if (mode === 'starting') text($('count'),'✦');
  }
  function fit() {
    C.fit();
    if (!main.hidden) { R.fit(canvas); needsPaint = true; }
  }
  function volume(value) {
    muted = !!value;
    A.mute(muted);
    $('mute').setAttribute('aria-pressed',String(muted));
    $('mute').setAttribute('aria-label',muted ? 'Enable sound' : 'Mute sound');
    $('mute').title = (muted ? 'Enable sound' : 'Mute sound') + ' (M)';
    $('mute').querySelector('use').setAttribute('href',muted ? '#silent' : '#sound');
  }
  function toggle() {
    volume(!muted);
    if (!muted && state.mode === 'playing') A.unlock();
    store('pulse-loom.mute',muted?'yes':'no');
  }

  const sparks = Array.from({length:10}, () => $('boost').appendChild(document.createElement('i')));
  let lastCombo = -1, previousProgress = -1;
  function hud() {
    const time = state.time;
    const section = state.section;
    text($('section'),roman[section]);
    text($('movement-title'),chapters[section]);
    $('practice-flag').hidden = !run.practice;
    text($('score'),run.score.toLocaleString('en-US'));
    if (lastCombo !== run.combo) {
      lastCombo = run.combo;
      text($('combo'),run.combo);
      text($('multiplier'),'×' + L.multiplier(run.combo+1));
      const count = run.combo >= 30 ? 10 : run.combo%10;
      sparks.forEach((star,i) => star.classList.toggle('lit',i<count));
    }
    const progress = Math.min(1, Math.max(0,(time/L.BEAT-run.cue)/(run.end-run.cue)));
    const percent = Math.floor(progress*100);
    if (percent !== previousProgress) {
      $('track').setAttribute('aria-valuenow',String(percent));
      previousProgress = percent;
    }
    $('played').style.transform = 'scaleX('+progress+')';
    const left = Math.max(0,Math.ceil(run.end*L.BEAT - time));
    text($('clock'),Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));
    const status = A.status();
    $('alert').hidden = muted || status === 'ready' || state.mode !== 'playing';
    if (!$('alert').hidden) {
      $('alert').disabled = status !== 'blocked';
      text($('alert'),status === 'blocked' ? 'Tap for sound' : 'No audio');
    }
  }

  // The Web Audio clock owns the score when present. A monotonic fallback
  // keeps timing and silent rehearsal usable without an AudioContext.
  function readClock() {
    const stamp = performance.now();
    const audio = A.clock();
    if (audio !== null) state.started = stamp - audio*1000;
    return audio ?? (stamp-state.started)/1000;
  }
  function currentTime(when) {
    const raw = readClock();
    let elapsed = 0;
    // Recover the key's timestamp after a busy paint without rolling back
    // judgments that have already been processed.
    if (when > 0) elapsed = Math.min(.125,Math.max(0,(performance.now()-when)/1000));
    return Math.max(state.time, raw - state.delay - elapsed);
  }
  function advance(time) {
    const before = run.misses;
    L.advance(run,time);
    state.time = time;
    state.section = L.sectionAt(run,time);
    if (run.misses !== before) {
      A.miss();
      judge('MISS',run.lastMiss.lane,run.lastMiss.base);
    }
  }
  function judge(word,lane,base) {
    state.judge = word;
    state.judgeAt = state.time;
    state.judgeLane = lane;
    state.judgeBase = base;
    text($('feedback'),word);
  }
  function hit(lane,stamp) {
    if (state.mode !== 'playing' || !Number.isInteger(lane) || lane < 0 || lane > 3) return;
    if (!muted && A.status()==='blocked') A.unlock();
    const time = currentTime(stamp);
    advance(time);
    state.pulses[lane] = time;
    const before = run.stray;
    const result = L.tap(run,lane,time);
    if (result) {
      A.hit(lane,result === 'PERFECT',run.lastNote.beat);
      state.flashLane = lane;
      state.flashBase = run.lastNote.base;
      state.flashUntil = time+.27;
      state.flashes[lane] = time;
      judge(result,lane,run.lastNote.base);
    } else if (run.stray > before) {
      judge('OFF BEAT',lane,(lane+4-state.section)%4);
    }
    hud();
    return result;
  }
  function clearFocus() {
    if (book.open) book.close();
    dialogPage = '';
    document.activeElement?.blur();
  }
  async function start(section, resume) {
    if (state.mode === 'starting') return;
    const serial = ++generation;
    clearFocus();
    if (!resume) {
      run = L.newRun(section);
      clearLights();
      $('post').hidden = true;
      $('send').disabled = false;
      $('player').value = '';
      C.prepare(run.section);
    }
    lastCombo = -1;
    previousProgress = -1;
    setMode('starting');
    C.reset();
    R.fit(canvas);
    hud();
    const point = resume ? state.time+state.delay : run.cue*L.BEAT;
    const lead = await A.begin({time:point, beat:L.BEAT, end:run.end, countdown:resume?3:0});
    if (serial !== generation) return;
    state.started = performance.now()+(lead-point)*1000;
    if (!resume) state.delay = A.latency()+offset/1000;
    state.raw = point-lead;
    if (!resume) state.time = state.raw-state.delay;
    setMode(resume?'countdown':'playing');
    if (resume) text($('count'),'3');
    if (document.hidden || suspended) pause();
    hud();
  }
  function play(section) { return start(section,false); }
  function pause() {
    if (!['playing','countdown','starting'].includes(state.mode)) return;
    if (state.mode === 'playing') advance(currentTime());
    ++generation;
    A.stop();
    setMode('paused');
    needsPaint = true;
    hud();
    text($('pause-caption'), (run.practice?'Rehearsal · ':'')+chapters[state.section]+
      '  ·  '+run.score.toLocaleString('en-US')+' points');
    show('break');
  }
  function resume() {
    if (state.mode === 'paused' && !document.hidden) {
      suspended = false;
      start(undefined,true);
    }
  }
  function title() {
    ++generation;
    A.stop();
    clearFocus();
    run = L.newRun();
    clearLights();
    setMode('title');
    $('record').hidden = !personal;
    if (personal) text($('record'),'Best  ·  '+personal.toLocaleString('en-US'));
    C.reset();
  }

  function eligible(ticket) {
    return run === ticket && !ticket.practice && state.mode === 'end';
  }
  async function checkRank(ticket) {
    if (!eligible(ticket) || ticket.score <= 0 || location.protocol === 'file:') return;
    const status = $('result-status');
    text(status,'Checking leaderboard…');
    try {
      const response = await fetch('/api/leaderboard/rank?gameId=pulse-loom&score='+ticket.score,
        {cache:'no-store',signal:AbortSignal.timeout?.(6500)});
      if (!response.ok) throw new Error();
      const rank = Number((await response.json()).rank);
      if (!eligible(ticket)) return;
      if (!Number.isInteger(rank) || rank < 1) throw new Error();
      ticket.rank = rank;
      text(status,rank <= 20 ? 'Top 20  ·  Rank #'+rank : 'Rank #'+rank);
      $('post').hidden = rank > 20;
    } catch {
      if (eligible(ticket)) text(status,'Leaderboard unavailable.');
    }
  }
  $('post').addEventListener('submit',async event => {
    event.preventDefault();
    const ticket = run, status = $('result-status');
    if (!eligible(ticket) || !ticket.rank || ticket.rank > 20 || state.submitted ||
        ticket.score <= 0 || location.protocol === 'file:') return;
    const name = $('player').value.replace(/[^\w \-'.!]/g,'').slice(0,20).trim();
    if (!name) {
      text(status,'Choose a name with letters or numbers.');
      $('player').focus();
      return;
    }
    state.submitted = true;
    $('send').disabled = true;
    text(status,'Posting score…');
    try {
      const response = await fetch('/api/leaderboard/submit',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({gameId:'pulse-loom',name,score:ticket.score})
      });
      if (!response.ok) throw new Error();
      if (eligible(ticket)) {
        $('post').hidden = true;
        text(status,'Score posted for '+name);
        $('again').focus();
      }
    } catch {
      if (eligible(ticket)) {
        $('send').disabled = false;
        state.submitted = false;
        text(status,'Could not post. Try again.');
      }
    }
  });

  function finish() {
    setMode('end');
    clearFocus();
    C.reset();
    const record = !run.practice && run.score > personal;
    if (record) {
      personal = run.score;
      store(bestKey,personal);
    }
    const clean = !run.misses && !run.stray;
    text($('bow'),run.practice?'Rehearsal  ·  '+chapters[run.section]:'Curtain call');
    text($('encore'),clean && run.perfect===run.notes.length?'Perfect performance':
      clean?'Full combo':run.practice?'Movement complete':'Song complete');
    text($('points'),run.score.toLocaleString('en-US'));
    text($('new-record'),record?'New personal best':run.practice?'Practice points':'Points');
    text($('perfect'),run.perfect);
    text($('good'),run.hits-run.perfect);
    text($('missed'),run.misses);
    text($('best'),run.bestCombo);
    const late = run.notes.filter(n=>n.delta>L.PERFECT).length;
    const early = run.hits-run.perfect-late;
    const advice = run.stray > 0 ? run.stray+' extra '+(run.stray===1?'tap':'taps')+' · Play one lane at a time.' :
      late > Math.max(3,2*early) ? 'Most good hits were late. Try a little earlier.' :
      early > Math.max(3,2*late) ? 'Most good hits were early. Wait for the line.' :
      run.misses ? 'Watch the lane when the colors shift.' :
      run.perfect===run.hits ? 'Every note landed on time.' : 'One unbroken thread through all '+run.hits+' notes.';
    text($('tips'),advice);
    text($('result-status'),run.practice?'Unranked rehearsal':'');
    $('post').hidden = true;
    text($('again').querySelector('span'),run.practice?'Rehearse again':'Play again');
    checkRank(run);
  }

  function show(page) {
    dialogPage = page;
    const names = {guide:'How to play',selection:'Rehearse',break:'Intermission'};
    for (const name in names) $(name).hidden = page!==name;
    text($('chapter'),names[page]);
    if (!book.open) book.showModal();
    book.scrollTop = 0;
    if (page==='break') $('resume').focus();
    else book.querySelector('.close').focus();
  }
  function close() {
    if (dialogPage==='break') resume();
    else if (state.mode==='paused') show('break');
    else { book.close(); dialogPage = ''; }
  }
  book.addEventListener('cancel',event => { event.preventDefault(); close(); });
  book.querySelectorAll('[data-close]').forEach(element=>element.addEventListener('click',close));
  $('help-btn').onclick = $('review').onclick = () => show('guide');
  $('offset').value = String(offset);
  text($('shift'),offset+' ms');
  $('offset').oninput = () => {
    offset = Number($('offset').value);
    text($('shift'),(offset>0?'+':'')+offset+' ms');
    store('pulse-loom.offset',offset);
  };
  $('quiet').checked = state.reduced;
  $('quiet').onchange = () => {
    state.reduced = $('quiet').checked;
    C.reduced(state.reduced);
    store('pulse-loom.still',state.reduced?'yes':'no');
  };
  $('practice').onclick = () => show('selection');
  $('selection').querySelectorAll('button').forEach(button=>{
    button.onclick = () => play(Number(button.dataset.act));
  });
  $('start').onclick = () => play();
  $('again').onclick = $('restart').onclick = () => play(run.practice?run.section:undefined);
  $('leave').onclick = $('home').onclick = title;
  $('mute').onclick = toggle;
  $('resume').onclick = resume;
  $('alert').onclick = () => A.unlock();
  $('pause').onclick = pause;

  document.addEventListener('keydown',event=>{
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing ||
        event.target.closest?.('input,textarea,[contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (key==='m') {
      if (!event.repeat) toggle();
      return;
    }
    if (book.open) {
      if (key==='escape') {
        event.preventDefault();
        if (!event.repeat) close();
      } else if (dialogPage==='break' && key==='p' && !event.repeat) resume();
      return;
    }
    const lane = keys.indexOf(key);
    if (state.mode==='playing' && lane!==-1) {
      event.preventDefault();
      if (!event.repeat) hit(lane,event.timeStamp);
      return;
    }
    if (key==='p' || key==='escape') {
      // Do not let the same Escape dispatch a native cancel on the dialog
      // that this event just opened.
      event.preventDefault();
      if (!event.repeat) pause();
      return;
    }
    if (event.target.closest?.('button,a')) return;
    if ((key==='enter' || key===' ') && !event.repeat) {
      if (state.mode==='title') { event.preventDefault(); play(); }
      else if (state.mode==='end') { event.preventDefault(); $('again').click(); }
    }
  });
  canvas.addEventListener('pointerdown',event=>{
    if (event.button!==0) return;
    event.preventDefault();
    hit(R.laneAt(canvas,event.clientX,event.clientY),event.timeStamp);
  });
  $('keyboard').querySelectorAll('button').forEach((button,i)=>{
    button.onclick = e=>hit(i,e.timeStamp);
  });
  global.addEventListener('resize',fit);
  document.addEventListener('visibilitychange',()=>{
    suspended = document.hidden;
    if (suspended) pause();
  });
  global.addEventListener('pagehide',pause);
  global.addEventListener('blur',()=>{ if (!book.open) pause(); });

  function frame(stamp) {
    const dt = stamp - previousStamp;
    previousStamp = stamp;
    const active = state.mode==='playing' || state.mode==='countdown';
    if (active) {
      const raw = readClock();
      state.raw = raw;
      A.schedule(raw,L.BEAT);
      if (state.mode==='countdown') {
        const remaining = state.time + state.delay - raw;
        if (remaining>0) text($('count'),Math.min(3,Math.ceil(remaining/L.BEAT)));
        else setMode('playing');
      }
      if (state.mode==='playing') {
        advance(Math.max(state.time,raw-state.delay));
        if (!run.practice && (state.section+1)*32-state.time/L.BEAT<13) C.prepare(state.section);
        hud();
        if (run.ended) finish();
      }
    }
    if (!main.hidden && (active || needsPaint || state.mode==='starting')) {
      R.draw(canvas,run,state.time,state,dt);
      needsPaint = false;
    }
    C.draw(state,stamp,dt);
    requestAnimationFrame(frame);
  }
  C.init(state.reduced);
  volume(muted);
  title();
  requestAnimationFrame(frame);
  PL.Game = {getRun:()=>run, getState:()=>state, play, hit, pause, resume, title};
})(window);
