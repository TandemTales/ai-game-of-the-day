(function (B) {
  'use strict';
  const $ = id => document.getElementById(id);
  const key = 'the-fifth-bell-v1', gameId = 'the-fifth-bell';
  const descriptions = ['Neither player visible', 'Blue coat only', 'Amber coat only', 'Both players visible'];
  let raw, timer, audio = false;
  try { raw = JSON.parse(localStorage.getItem(key)); } catch (_) {}
  const book = B.restore(raw);
  let s = book.scene;
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(book));
      $('saved').textContent = 'Saved here · ' + book.best.filter(Boolean).length + ' of 20 cases solved';
    } catch (_) { $('saved').textContent = 'Storage unavailable · Playing in memory'; }
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    $('play').textContent = '▶ Play';
  }
  function select(id, value) {
    Array.from($(id).children).forEach((btn, i) => btn.setAttribute('aria-pressed', i === value));
  }
  function draw() {
    const f = B.frame(s);
    $('stage').innerHTML = B.stage(f);
    $('caption').textContent = s.seats[s.view] + ' · ' + descriptions[f.mask] + (s.tracing ? ' (tracing on)' : '');
    $('cue').textContent = (f.beat + 1) + ' · ' + B.beats[f.beat] + (f.swap ? ' · Swap' : '');
    $('scrub').value = s.beat;
    $('scrub').setAttribute('aria-valuetext', $('cue').textContent);
    $('prev').disabled = !s.beat;
    $('next').disabled = s.beat === 3;
    s.seats.forEach((name,i) => $('seats').children[i].querySelector('span').textContent = name);
    $('placeLabel').textContent = 'Put in seat ' + (s.view + 1);
    $('trace').checked = s.tracing;
    select('seats',s.view);
    select('people',B.names.indexOf(s.seats[s.view]));
    select('tree',s.tree);
    select('swap',s.swap - 1);
    select('answer',s.answer);
    selectNav();
    $('best').textContent = 'Case best ' + book.best[s.index];
    $('score').textContent = 'Total ' + B.total(book);
    $('submit').disabled = !B.total(book);
    save();
  }
  function selectNav() {
    $('case1').disabled = !book.best[0];
    for (let i=0;i<2;i++) $('case'+i).setAttribute('aria-pressed', i === s.index);
  }
  function clear() {
    $('feedback').textContent = '';
    $('continue').hidden = true;
  }
  function open(index) {
    stop(); clear();
    if (index !== s.index) book.scene = s = B.fresh(index);
    const info = B.cases[index];
    $('number').textContent = 'Investigation 0' + (index+1) + ' / 20';
    $('title').textContent = info.title;
    for (const field of ['task','brief','question']) $(field).textContent = info[field];
    $('clues').innerHTML = info.clues.map(([who,what]) => '<p><b>'+who+'</b>'+what+'</p>').join('');
    $('placement').hidden = !!index;
    $('change').hidden = $('timeline').hidden = !index;
    $('extra').open = s.answer !== -1;
    draw();
  }
  function choose(id, apply, edit = true) {
    Array.from($(id).children).forEach((btn, i) => btn.onclick = () => {
      stop();
      if (edit) clear();
      apply(i); draw();
      if (id === 'swap') B.ring(s.beat);
    });
  }
  choose('seats', i => s.view = i, false);
  choose('people', i => B.seat(s, B.names[i]));
  choose('tree', i => { s.tree = i; s.beat = s.swap; });
  choose('swap', i => s.beat = s.swap = i + 1);
  choose('answer', i => s.answer = s.answer === i ? -1 : i);
  $('trace').onchange = () => { clear(); s.tracing = $('trace').checked; draw(); };
  for (const i of [0,1]) $('case'+i).onclick = () => open(i);
  $('continue').onclick = () => { open(1); $('case1').focus(); window.scrollTo(0,0); };
  function jump(n) {
    s.beat = Math.min(3,Math.max(0,n));
    draw(); B.ring(s.beat);
  }
  $('prev').onclick = () => { stop(); jump(s.beat-1); };
  $('next').onclick = () => { stop(); jump(s.beat+1); };
  $('scrub').oninput = () => { stop(); jump(Number($('scrub').value)); };
  $('play').onclick = () => {
    if (timer) return stop();
    jump(0);
    $('play').textContent = 'Ⅱ Pause';
    timer = setInterval(() => { jump(s.beat+1); if (s.beat===3) stop(); }, 1100);
  };
  document.addEventListener('keydown', e => {
    if (e.target.matches('input') || $('rank').closest('dialog').open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const d = e.key === 'ArrowLeft' ? -1 : 1;
      if (s.index) { stop(); jump(s.beat+d); }
      else $('seats').children[(s.view+3+d)%3].click();
    }
  });
  $('sound').onclick = () => {
    audio = B.sound(!audio);
    $('sound').setAttribute('aria-pressed', audio);
    $('sound').textContent = audio ? 'Sound on' : 'Sound off';
    if (audio) B.ring(s.beat);
  };
  $('prove').onclick = () => {
    stop(); clear();
    const result = B.file(book);
    let text;
    if (!result.ok) {
      s.view = result.view; s.beat = result.beat;
      text = 'Seat ' + (s.view+1) + ' · ' + B.beats[s.beat] + '. ' + result.message;
    } else {
      B.ring(4);
      text = result.points + ' points. ' + B.cases[s.index].solved;
      if (!result.witness) text += ' Revisit the dresser’s question for 250 points.';
      if (s.index) text += ' End of this preview. Case 03 is in development.';
      else $('continue').hidden = false;
    }
    draw();
    $('feedback').textContent = text;
    $('feedback').focus({preventScroll:true});
    $('feedback').scrollIntoView({block:'nearest'});
    if (!$('continue').hidden) $('continue').scrollIntoView({block:'nearest'});
  };
  const dialog = document.querySelector('dialog');
  let ticket;
  $('close').onclick = () => dialog.close();
  dialog.onclose = () => { ticket = null; };
  $('submit').onclick = async () => {
    stop();
    const request = ticket = { gameId, score:B.total(book) };
    $('post').hidden = true;
    $('rankText').textContent = 'Checking ' + request.score + ' points…';
    dialog.showModal();
    if (location.protocol === 'file:') {
      $('rankText').textContent = 'Your local score is ' + request.score + '. Online posting requires the arcade site.';
      return;
    }
    try {
      const r = await fetch('/api/leaderboard/rank?gameId='+gameId+'&score='+request.score);
      if (!r.ok) throw Error();
      const rank = await r.json();
      if (ticket !== request) return;
      if (!Number.isInteger(rank.rank) || rank.rank < 1 || rank.gameId !== gameId || rank.score !== request.score) throw Error();
      $('rankText').textContent = request.score + ' points · Estimated rank ' + rank.rank;
      request.ready = true;
      $('post').hidden = false;
    } catch (_) {
      if (ticket === request) $('rankText').textContent = 'Ranking unavailable. Your score stays here.';
    }
  };
  $('post').onsubmit = async e => {
    e.preventDefault();
    const request = ticket;
    const name = $('name').value.replace(/[^\w \-'.!]/g,'').trim();
    if (!name) { $('rankText').textContent = 'Use a stage name with letters or numbers.'; return; }
    if (!request?.ready || request.score !== B.total(book)) return;
    request.ready = false;
    $('post').hidden = true;
    $('rankText').textContent = 'Posting…';
    try {
      const r = await fetch('/api/leaderboard/submit', {method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({name,gameId,score:request.score})});
      if (!r.ok || !(await r.json()).ok) throw Error();
      if (ticket === request) $('rankText').textContent = 'Score posted · ' + request.score + ' points';
    } catch (_) {
      if (ticket === request) $('rankText').textContent = 'Could not confirm posting. Check the leaderboard.';
    }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  open(s.index);
})(window.Bell);
