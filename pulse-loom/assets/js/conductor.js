(function (PL) {
  'use strict';
  const F = PL.film, $ = id => document.getElementById(id);
  const figure = $('figure'), cells = $('cells'), thread = $('thread'), dust = $('dust');
  const flat = cells.getContext('2d'), ink = thread.getContext('2d'), air = dust.getContext('2d');
  const scenery = Array.from($('scenery').children);
  const turn = $('turn'), label = $('turn-label');
  const tau = Math.PI * 2, palette = ['#ffbd53','#ff539e','#52ecff','#c68bff'];
  const mod = (x, n) => (x % n + n) % n;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const preference = new URLSearchParams(location.search).get('actor');
  const force = preference === 'mesh';
  let live, slow = 0, lastDraw = -999, previous = '', lastDust = -100;
  let holderSize = 1, width = 1, height = 1, reduced, current = 0;
  let angle = 0, dragging = null, moved = false, active = false, pending = false, still = false;
  const pages = {};
  cells.width = F.width;
  cells.height = F.height;
  function fit() {
    const scale = Math.min(2.25, devicePixelRatio || 1);
    const h = clamp(Math.round(figure.clientHeight * scale / 3) * 3, 60, 1620);
    thread.height = h;
    thread.width = h * 2 / 3;
    holderSize = Math.max(1, figure.clientWidth);
    // Distant motes are deliberately painted at a lower spatial resolution.
    const density = Math.min(1.3, scale, 1420 / innerWidth);
    dust.width = width = Math.round(innerWidth * density);
    dust.height = height = Math.round(innerHeight * density);
    lastDraw = lastDust = -999;
    previous = '';
  }
  function ready(img) {
    return img?.complete && img.naturalWidth > 0;
  }
  function load(id) {
    if (pages[id]) return pages[id];
    const img = new Image();
    img.decoding = 'async';
    img.src = 'assets/poses/' + id + '.webp';
    pages[id] = img;
    img.decode().then(() => { previous = ''; }).catch(() => {});
    return img;
  }
  function film() {
    if (live || pending || reduced || pages['beat-0']) return;
    // Start with the sharp single-frame portrait. On slow connections do not
    // try to dance until the entire eight-beat phrase is ready.
    for (let page = 0; page < F.frames / F.perPage; ++page) load('beat-' + page);
  }
  function lose() {
    live?.dispose();
    live = null;
    figure.classList.remove('live');
    previous = '';
    film();
  }
  async function mount() {
    if (location.protocol !== 'file:' && preference !== 'film' &&
        (force || !navigator.connection?.saveData)) {
      pending = true;
      try {
        const {open} = await import('./balcony.js');
        live = await open(figure, F, force, lose);
        if (live) previous = '';
      } catch { /* Films and the standalone portrait are local assets. */ }
      pending = false;
    }
    film();
  }
  function showPage(id, index) {
    const img = load(id);
    if (!ready(img)) return false;
    const key = id + ':' + index;
    if (key !== previous) {
      flat.clearRect(0, 0, F.width, F.height);
      flat.drawImage(img, index % F.columns * F.width, Math.floor(index / F.columns) * F.height,
        F.width, F.height, 0, 0, F.width, F.height);
      previous = key;
    }
    return true;
  }
  function rotate(value) {
    angle = mod(Math.round(value), F.turns);
    active = !!angle;
    if (!live && active) load('turn');
    const tip = active ? 'Tap to reset' : 'Drag to turn';
    if (tip !== label.textContent) label.textContent = tip;
    lastDraw = -999;
  }
  turn.addEventListener('pointerdown', event => {
    if (event.button || !event.isPrimary) return;
    event.preventDefault();
    turn.setPointerCapture(event.pointerId);
    dragging = {x:event.clientX, angle, id:event.pointerId};
    moved = false;
    if (!live) load('turn');
  });
  turn.addEventListener('pointermove', event => {
    if (event.pointerId !== dragging?.id) return;
    const gap = event.clientX - dragging.x;
    if (Math.abs(gap) > 4) moved = true;
    if (moved) rotate(dragging.angle + gap * F.turns / holderSize);
  });
  turn.addEventListener('pointerup', event => {
    if (event.pointerId !== dragging?.id) return;
    if (!moved) rotate(active ? 0 : F.turns / 4);
    dragging = null;
  });
  turn.addEventListener('lostpointercapture', () => { dragging = null; });
  turn.addEventListener('dblclick', () => rotate(0));
  turn.addEventListener('click', e => {
    if (e.detail === 0) rotate(active ? 0 : F.turns / 4);
  });
  turn.addEventListener('keydown', e => {
    if (!['ArrowLeft','ArrowRight','Home'].includes(e.key)) return;
    e.preventDefault();
    rotate(e.key === 'Home' ? 0 : angle + (e.key === 'ArrowRight' ? 1 : -1));
  });

  function setScene(index) {
    const img = scenery[index];
    if (!img.hasAttribute('src')) img.src = img.dataset.src;
    if (!ready(img) || index === current) return;
    img.classList.add('on');
    scenery[current].classList.remove('on');
    current = index;
    $('concert').dataset.section = String(index);
    lastDust = -999;
  }
  function prepare(index) {
    for (const i of [index,index+1]) {
      const img = scenery[i];
      if (!img || img.hasAttribute('src')) continue;
      img.src = img.dataset.src;
      img.decode().catch(() => {});
    }
  }

  function glow(color) {
    const c = document.createElement('canvas');
    c.width = c.height = 72;
    const g = c.getContext('2d');
    const gradient = g.createRadialGradient(36,36,0,36,36,36);
    for (const [at,tint] of [[0,'#ffffff'],[.066,'#fff4dc'],[.19,color],[.44,color+'68'],[1,color+'00']])
      gradient.addColorStop(at,tint);
    g.fillStyle = gradient;
    g.fillRect(0,0,72,72);
    return c;
  }
  const pearls = palette.map(glow);
  const pollen = Array.from({length:112}, (_, i) => ({
    x:mod(i * .61803,1), y:mod(Math.sin(.313*i) * .618 + i * .45176,1),
    t:i*6.72, speed:.44+(i%8)*.24, power:.29+mod(i*1.78,.86)
  }));
  function shimmer(t, pulse) {
    air.clearRect(0,0,width,height);
    air.globalCompositeOperation = 'lighter';
    const size = clamp(height * .00186,1,3.6);
    // Faint moving stage light over the painted proscenium.
    for (let i = 0; i < 3; i++) {
      const x = width * (.71 + i * .061), end = x + (.078*Math.sin(t*.29+i)-.29+i*.061)*width;
      const light = air.createLinearGradient(x,0,end,height*.89);
      const hue = palette[[2,2,1,0][current]];
      light.addColorStop(0,'#fff3d712');
      light.addColorStop(.37,hue+'14');
      light.addColorStop(1,hue+'00');
      air.globalAlpha = .59 + pulse*.22;
      air.fillStyle = light;
      air.beginPath();
      air.moveTo(x,0);
      air.lineTo(x+width*.023,0);
      air.lineTo(end+width*.19,height*.9);
      air.lineTo(end,height*.9);
      air.fill();
    }
    for (const p of pollen) {
      const x = (p.x+.024*Math.sin(.5*t+p.t))*width;
      const y = mod(p.y-t*.012*p.speed,1)*height;
      const a = .5+.5*Math.sin(t*p.speed+p.t);
      const r = size * (.5 + a) * p.power;
      air.globalAlpha = a*.86;
      air.drawImage(pearls[[0,2,1,0][current]],x-r*4,y-r*4,r*8,r*8);
      if (a > .86 && p.power > .9) {
        air.fillStyle = '#ffeda8';
        air.fillRect(x-r*.14,y-r*2.8,r*.28,r*5.6);
        air.fillRect(x-r*2,y-r*.14,r*4,r*.28);
      }
    }
    air.globalAlpha = 1;
    air.globalCompositeOperation = 'source-over';
  }
  const tip = (k, f, yaw) => {
    const a = F.tips[Math.floor(f)], b = F.tips[(Math.floor(f)+1)%F.frames], m = f%1;
    const value = j => a[3*k+j] + (b[3*k+j]-a[3*k+j])*m;
    const x = value(0)*Math.cos(yaw) + value(2)*Math.sin(yaw);
    return [x,value(1)];
  };
  // The endpoints come from the same skinning matrices that animate the
  // conductor. The catenaries lift and vibrate when their lane is struck.
  function strings(frame,yaw,t,state) {
    const size = thread.height / F.span;
    ink.setTransform(1,0,0,1,0,0);
    ink.clearRect(0,0,thread.width,thread.height);
    ink.setTransform(size,0,0,size,thread.width/2,thread.height/2);
    ink.lineCap = 'round';
    ink.globalCompositeOperation = 'lighter';
    const front = Math.cos(yaw) >= 0;
    const depth = front ? '1' : '-1';
    if (thread.style.zIndex !== depth) thread.style.zIndex = depth;
    const flare = state.flashUntil - state.time;
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = tip(i,frame,yaw), [bx, by] = tip(7-i,frame,yaw);
      const hit = state.flashBase === i && !reduced ? clamp(flare/.27,0,1) : 0;
      const hue = palette[i];
      const span = Math.hypot(bx-ax,by-ay);
      const slack = Math.sqrt(Math.max(8000,(646-14*i)**2 - span*span))*.36;
      const sag = slack + Math.sin(t*1.37+i*.95)*24 + i*9;
      const position = u => {
        const tension = 4*u*(1-u);
        return [
          ax + (bx-ax)*u + tension * (Math.sin(t*1.8+i)*20*Math.cos(yaw) + Math.sin(yaw)*(59+20*i)*(1.32-u*.59)),
          ay + (by-ay)*u + tension*(sag + (4 + 19*Math.abs(Math.cos(yaw)))*Math.cos(u*5.4+t*1.82+i*2.31) +
            hit*(18*Math.sin(u*32-hit*12)-31))
        ];
      };
      ink.beginPath();
      ink.moveTo(ax,ay);
      for (let j = 1; j <= 52; j++) ink.lineTo(...position(j/52));
      for (const [w,a,color] of [[21,.046,hue],[10,.13,hue],[4.7,.32,hue],[2.05,.92,hue],[.72,.93,'#ffffef']]) {
        ink.lineWidth = (w + .24) * (1 + hit*.54);
        ink.globalAlpha = Math.min(1,a+(a*.87*hit));
        ink.strokeStyle = color;
        ink.stroke();
      }
      for (let j=0; j<12; j++) {
        const u = mod(j*.167 + t*(i%2 ? -.17 : .14),1);
        const [x,y] = position(u);
        const n = Math.sin(u*22+t*5.3+j*2);
        const r = (j === 0 ? 30 : 4.3+Math.cos(u*19+t*3.6)*2) * (1+.85*hit);
        ink.globalAlpha = j ? .46 + .42*n : .88;
        ink.drawImage(pearls[i],x-r/2,y-r/2+(j?n*4.6:0),r,r);
      }
      const radius = 15 + 9*hit;
      ink.globalAlpha = .88;
      for (const [x,y] of [[ax,ay],[bx,by]]) ink.drawImage(pearls[i],x-radius,y-radius,2*radius,2*radius);
    }
    ink.globalAlpha = 1;
    ink.globalCompositeOperation = 'source-over';
  }

  function setup(value) {
    reduced = !!value;
    $('concert').classList.toggle('reduced', reduced);
    fit();
  }
  function draw(state, now, delta) {
    setScene(state.section);
    const performing = state.mode === 'playing';
    const paused = ['paused','countdown','starting'].includes(state.mode);
    const time = performing || paused ? state.time : now * .001;
    const t = reduced ? 0 : time;
    const freeze = paused || reduced;
    if (freeze && still && now >= lastDraw && lastDraw >= 0 && !dragging && previous) return;
    if (now - lastDust > 47 && (!freeze || lastDust < 0)) {
      shimmer(t,.5+.5*Math.cos(t / PL.Logic.BEAT * tau));
      lastDust = now;
    }
    if (performing && live && !force) {
      slow = delta > 32 ? slow + 1 : Math.max(0,slow-1);
      if (slow > 11) lose();
    }
    const interval = live && !performing ? 16 : (performing ? 31 : 23);
    if (now - lastDraw < interval && previous && !dragging && !freeze) return;
    lastDraw = now;
    still = freeze;
    const inspecting = active || !!dragging;
    let f = inspecting || reduced ? 0 : mod(t / PL.Logic.BEAT * 12, F.frames);
    let yaw = inspecting ? angle * tau / F.turns : .092 * Math.sin(f * tau / F.frames);
    if (live) {
      try {
        live.show(f,yaw,!reduced && performing ? clamp((state.flashUntil-state.time)/.27,0,1) : 0,
          palette[state.flashBase] || '#ffffff');
        figure.classList.add('live');
        previous = 'model';
      } catch { lose(); }
    }
    if (!live) {
      let covered = false;
      if (inspecting && angle) covered = showPage('turn', angle);
      else if (!inspecting && !reduced) {
        film();
        const complete = [0,1,2,3].every(i => ready(pages['beat-'+i]));
        if (complete) {
          f = Math.round(f)%F.frames;
          yaw = .092 * Math.sin(f*tau / F.frames);
          covered = showPage('beat-'+Math.floor(f/F.perPage), f%F.perPage);
        }
      }
      if (!covered) {
        f = yaw = 0;
        previous = 'portrait';
      }
      figure.classList.toggle('film', covered);
    }
    strings(f,yaw,t,state);
  }
  PL.Conductor = {
    draw, fit, prepare, init(value) { setup(value); mount(); },
    reduced(value) { setup(value); film(); },
    reset() { dragging = null; rotate(0); slow = 0; fit(); }
  };
})(window.PL);
