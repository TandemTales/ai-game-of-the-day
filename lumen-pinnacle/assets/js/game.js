(function (root) {
  'use strict';

  var LP = root.LP = root.LP || {};
  var TAU = Math.PI * 2;
  var WIDTH = 720;
  var HEIGHT = 1080;
  var MIN_X = 68;
  var MAX_X = WIDTH - 68;
  var MIN_Y = 78;
  var DRAIN_Y = HEIGHT + 28;
  var GRAVITY = 760;
  var FIXED_DT = 1 / 60;

  LP.WIDTH = WIDTH;
  LP.HEIGHT = HEIGHT;
  LP.GAME_ID = 'lumen-pinnacle';

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function distance(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function formatScore(score) { return String(Math.max(0, Math.floor(score))).padStart(6, '0'); }
  function nextRandom(state) {
    state.seed = (Math.imul(1664525, state.seed) + 1013904223) >>> 0;
    return state.seed / 4294967296;
  }

  function makeBall(x, y, vx, vy, bonus) {
    return { x: x, y: y, vx: vx, vy: vy, r: 12, active: true, bonus: !!bonus, hitCooldown: 0, flipCooldown: 0, drained:false };
  }

  function createState(seed) {
    return {
      seed: (seed == null ? 0x1a7e5eed : seed) >>> 0,
      status: 'ready',
      time: 0,
      score: 0,
      multiplier: 1,
      ballsRemaining: 3,
      targets: [false, false, false],
      balls: [makeBall(617, 708, 0, 0, false)],
      flippers: { left: 0, right: 0 },
      strokes: { left: 0, right: 0 },
      strikes: [0,0,0],
      input: { left: false, right: false },
      respawnTimer: 0,
      multiballTimer: 0,
      laneCooldown: [0, 0],
      comboTimer: 0,
      combo: 0,
      flash: 0,
      shake: 0,
      event: { text: 'TABLE READY', ttl: 0, color: '#65f6ee' },
      particles: [],
      trail: [],
      audioEvents: []
    };
  }
  LP.createState = createState;
  LP.formatScore = formatScore;

  function emit(state, text, color) {
    state.event.text = text;
    state.event.ttl = 1.3;
    state.event.color = color || '#65f6ee';
  }
  function cue(state, name) { state.audioEvents.push(name); }
  function burst(state, x, y, color, count, power) {
    for (var i = 0; i < count; i += 1) {
      var angle = nextRandom(state) * TAU;
      var speed = (power || 130) * (0.35 + nextRandom(state) * 0.8);
      state.particles.push({ x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: .45 + nextRandom(state) * .55, max: 1, color: color, size: 2 + nextRandom(state) * 4 });
    }
  }
  function score(state, points, label, color, x, y) {
    var total = Math.round(points * state.multiplier);
    state.score += total;
    state.combo += 1;
    state.comboTimer = 2.6;
    state.flash = Math.min(1, state.flash + .25);
    emit(state, label + '  +' + total, color);
    if (x != null) burst(state, x, y, color || '#65f6ee', 8, 120);
  }
  LP.scoreFor = function (base, multiplier) { return Math.round(base * Math.max(1, multiplier)); };

  function launch(state) {
    var main = state.balls[0];
    // Right-hand launch chute clears the end of the prism bank.
    main.x = 617;
    main.y = 708;
    main.vx = [-60, -35, -15][state.ballsRemaining - 1];
    main.vy = -1060;
    main.drained = false;
    main.hitCooldown = main.flipCooldown = 0;
    state.trail.length = 0;
    main.active = true;
    main.bonus = false;
    state.respawnTimer = 0;
    cue(state, 'launch');
  }
  function start(state) {
    if (state.status === 'playing') return false;
    Object.assign(state, createState(state.seed));
    state.status = 'playing';
    emit(state, 'MAKE IT GLOW', '#65f6ee');
    launch(state);
    return true;
  }
  LP.start = start;
  LP.launch = launch;

  function flipperPose(side, value) {
    var left = side === 'left';
    var pivot = { x: left ? 204 : 516, y: 906 };
    var rest = left ? 0.38 : Math.PI - 0.38;
    var raised = left ? -0.35 : Math.PI + 0.35;
    var angle = rest + (raised - rest) * clamp(value, 0, 1);
    return { pivot: pivot, tip: { x: pivot.x + Math.cos(angle) * 126, y: pivot.y + Math.sin(angle) * 126 }, angle: angle };
  }
  LP.flipperPose = flipperPose;

  function reflectBall(ball, nx, ny, boost) {
    var dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) {
      ball.vx -= 2 * dot * nx;
      ball.vy -= 2 * dot * ny;
    }
    ball.vx *= boost || 1.02;
    ball.vy *= boost || 1.02;
  }

  var bumpers = [
    { x: 224, y: 292, r: 51, color: '#65f6ee' },
    { x: 496, y: 292, r: 51, color: '#ff6cb9' },
    { x: 360, y: 424, r: 57, color: '#9b7bff' }
  ];
  var targets = [
    { x: 135, y: 568, w: 126, h: 25, color: '#65f6ee' },
    { x: 297, y: 540, w: 126, h: 25, color: '#ffc86b' },
    { x: 459, y: 568, w: 126, h: 25, color: '#ff6cb9' }
  ];
  LP.bumpers = bumpers;
  LP.targets = targets;

  function collideBumper(state, ball, bumper) {
    var dx = ball.x - bumper.x;
    var dy = ball.y - bumper.y;
    var d = Math.hypot(dx, dy);
    var limit = bumper.r + ball.r;
    if (d >= limit || d === 0) return false;
    var nx = dx / d;
    var ny = dy / d;
    ball.x = bumper.x + nx * (limit + 1);
    ball.y = bumper.y + ny * (limit + 1);
    if (ball.vx*nx + ball.vy*ny >= 0) return false;
    if (ball.hitCooldown > 0) { reflectBall(ball,nx,ny,.92); return true; }
    state.strikes[bumpers.indexOf(bumper)] = 1;
    reflectBall(ball, nx, ny, 1.09);
    ball.vx += nx * 110;
    ball.vy += ny * 110;
    ball.hitCooldown = .08;
    score(state, 100, 'BUMPER', bumper.color, bumper.x, bumper.y);
    cue(state, 'bumper');
    burst(state, bumper.x + nx * bumper.r, bumper.y + ny * bumper.r, bumper.color, 12, 180);
    state.shake = Math.min(1, state.shake + .25);
    return true;
  }

  function collideTarget(state, ball, target, index) {
    if (state.targets[index] || state.multiballTimer>0) return false;
    var cx = clamp(ball.x, target.x, target.x + target.w);
    var cy = clamp(ball.y, target.y, target.y + target.h);
    var dx = ball.x - cx;
    var dy = ball.y - cy;
    if (dx * dx + dy * dy > ball.r * ball.r) return false;
    if (Math.abs(dx) > Math.abs(dy)) {
      ball.vx = Math.sign(dx || ball.vx) * Math.abs(ball.vx || 300) * 1.04;
      ball.x = cx + Math.sign(dx || 1) * (ball.r + 1);
    } else {
      ball.vy = Math.sign(dy || ball.vy) * Math.abs(ball.vy || 300) * 1.04;
      ball.y = cy + Math.sign(dy || 1) * (ball.r + 1);
    }
    ball.hitCooldown = .09;
    if (!state.targets[index]) {
      state.targets[index] = true;
      score(state, 250, 'PRISM ' + (index + 1), target.color, target.x + target.w / 2, target.y);
      cue(state, 'target');
      if (state.targets[0] && state.targets[1] && state.targets[2]) {
        state.targets = [false, false, false];
        state.multiplier = clamp(state.multiplier + 1, 1, 5);
        state.multiballTimer = 10;
        if (state.balls.length < 3) state.balls.push(makeBall(345, 316, 300, 245, true));
        if (state.balls.length < 3) state.balls.push(makeBall(375, 333, -300, 210, true));
        score(state, 1800, 'PINNACLE MULTIBALL', '#ffc86b', 360, 380);
        cue(state, 'multiball');
        burst(state, 360, 380, '#ffc86b', 40, 260);
        state.shake = 1;
      }
    }
    return true;
  }

  // Each segment is also drawn by the WebGL and Canvas renderers.
  var rails = [
    [65, 158, 151, 75, 6], [655, 158, 569, 75, 6],
    [65, 708, 104, 815, 9], [104, 815, 204, 906, 9],
    [655, 708, 616, 815, 9], [616, 815, 516, 906, 9]
  ];
  LP.rails = rails;
  function segment(ball, ax, ay, bx, by, width) {
    var dx = bx - ax, dy = by - ay;
    var t = clamp(((ball.x - ax) * dx + (ball.y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    var x = ax + t * dx, y = ay + t * dy;
    var d = Math.hypot(ball.x - x, ball.y - y);
    if (d > ball.r + width) return null;
    var nx = d > .001 ? (ball.x - x) / d : 0;
    var ny = d > .001 ? (ball.y - y) / d : -1;
    ball.x = x + nx * (ball.r + width + .01);
    ball.y = y + ny * (ball.r + width + .01);
    return { nx: nx, ny: ny, t: t, speed: nx * ball.vx + ny * ball.vy };
  }

  function collideRails(state, ball) {
    if (ball.y > 187 && ball.y < 670) return;
    for (var i = 0; i < rails.length; i++) {
      var r = rails[i];
      var p = segment(ball, r[0], r[1], r[2], r[3], r[4]);
      if (!p || p.speed >= 0) continue;
      var restitution = i < 2 ? .94 : .55;
      ball.vx -= p.nx * (1 + restitution) * p.speed;
      ball.vy -= p.ny * (1 + restitution) * p.speed;
      if (p.speed < -160) cue(state, 'wall');
    }
  }

  function collideFlipper(state, ball, side) {
    if (ball.y < 812 || ball.y > 994) return;
    var pose = flipperPose(side, state.flippers[side]);
    var p = segment(ball, pose.pivot.x, pose.pivot.y, pose.tip.x, pose.tip.y, 13);
    if (!p) return;
    // Only the powered part of the stroke accelerates the ball.
    var rising = state.input[side] && state.strokes[side] > 0;
    if (rising && ball.flipCooldown <= 0 && p.ny < .22) {
      var aim = side === 'left' ? 1 : -1;
      var energy = 795 + 400 * p.t;
      ball.vx = aim * (460 - p.t * 690) + ball.vx * .27;
      ball.vy = -energy;
      ball.flipCooldown = .16;
      score(state, 25, side.toUpperCase() + ' FLIP', '#d8e2f4', ball.x, ball.y);
      cue(state, 'flipper');
    } else if (p.speed < 0) {
      ball.vx -= 1.32 * p.nx * p.speed;
      ball.vy -= 1.32 * p.ny * p.speed;
    }
  }

  function drain(state, index) {
    var ball = state.balls[index];
    if (ball.bonus) {
      state.balls.splice(index, 1);
      return;
    }
    if (ball.drained) return;
    ball.drained = true;
    // In multiball, keep playing the last surviving orb.
    if (state.balls.length>1) {
      state.balls.shift();
      state.balls[0].bonus=false;
      return;
    }
    state.multiballTimer=0;
    state.ballsRemaining -= 1;
    ball.active = false;
    if (state.ballsRemaining <= 0) {
      state.status = 'over';
      state.multiballTimer = 0;
      state.balls = [ball];
      emit(state, 'TABLE DRAINED', '#ff6cb9');
      cue(state, 'drain');
      burst(state, ball.x, HEIGHT - 78, '#ff6cb9', 24, 210);
      return;
    }
    state.respawnTimer = .8;
    emit(state, 'BALL ' + state.ballsRemaining + ' / RELAUNCH', '#ffc86b');
    cue(state, 'drain');
    burst(state, ball.x, HEIGHT - 78, '#ff6cb9', 18, 150);
  }

  function updateBall(state, ball, dt) {
    if (!ball.active) return;
    ball.flipCooldown = Math.max(0,ball.flipCooldown-dt);
    ball.hitCooldown = Math.max(0, ball.hitCooldown - dt);
    ball.vy += GRAVITY * dt;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x < MIN_X + ball.r) { ball.x = MIN_X + ball.r; ball.vx = Math.abs(ball.vx) * 1.01; cue(state, 'wall'); }
    if (ball.x > MAX_X - ball.r) { ball.x = MAX_X - ball.r; ball.vx = -Math.abs(ball.vx) * 1.01; cue(state, 'wall'); }
    if (ball.y < MIN_Y + ball.r) { ball.y = MIN_Y + ball.r; ball.vy = Math.abs(ball.vy) * 1.01; cue(state, 'wall'); }
    collideRails(state,ball);
    bumpers.forEach(function (bumper) { collideBumper(state, ball, bumper); });
    targets.forEach(function (target, index) { collideTarget(state, ball, target, index); });
    collideFlipper(state, ball, 'left');
    collideFlipper(state, ball, 'right');
    var speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 1440) {ball.vx*=1440/speed;ball.vy*=1440/speed;}
    if (ball.y < 250 && ball.x < 135 && state.laneCooldown[0] <= 0) {
      state.laneCooldown[0] = 1.2;
      score(state, 150, 'LEFT LANE', '#65f6ee', 110, 180);
      cue(state, 'lane');
    }
    if (ball.y < 250 && ball.x > 585 && state.laneCooldown[1] <= 0) {
      state.laneCooldown[1] = 1.2;
      score(state, 150, 'RIGHT LANE', '#ff6cb9', 610, 180);
      cue(state, 'lane');
    }
    if (ball.y > DRAIN_Y) ball.active = false;
  }

  function step(state, input, dt) {
    if (!state || state.status !== 'playing') return state;
    dt = clamp(Number(dt) || FIXED_DT, 0, .05);
    input = input || state.input;
    state.time += dt;
    state.strikes = state.strikes.map(function (v) { return Math.max(0,v-dt*4); });
    var steps = Math.max(1,Math.ceil(dt*180));
    var slice = dt/steps;
    ['left','right'].forEach(function (side) {
      if (input[side] && !state.input[side]) state.strokes[side] = .14;
      state.input[side] = !!input[side];
    });
    state.laneCooldown[0] = Math.max(0, state.laneCooldown[0] - dt);
    state.laneCooldown[1] = Math.max(0, state.laneCooldown[1] - dt);
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 0;
    state.event.ttl = Math.max(0, state.event.ttl - dt);
    state.flash = Math.max(0, state.flash - dt * 1.6);
    state.shake = Math.max(0, state.shake - dt * 2.5);
    if (state.multiballTimer > 0) {
      state.multiballTimer = state.balls.length<=1 ? 0 : Math.max(0, state.multiballTimer - dt);
      if (state.multiballTimer === 0) state.balls = state.balls.filter(function (ball) { return !ball.bonus; });
    }
    if (!state.balls[0].active && state.ballsRemaining > 0) {
      state.respawnTimer -= dt;
      if (state.respawnTimer <= 0) launch(state);
    }
    for (var sub=0;sub<steps && state.status==='playing';sub++) {
      ['left','right'].forEach(function (side) {
        state.strokes[side]=Math.max(0,state.strokes[side]-slice);
        var direction = state.input[side] ? 1 : -1;
        state.flippers[side]=clamp(state.flippers[side]+direction*slice*11,0,1);
      });
      for (var i = state.balls.length - 1; i >= 0; i -= 1) {
        var ball = state.balls[i];
        if (ball.active) updateBall(state, ball, slice);
        if (!ball.active && !ball.drained && ball.y>DRAIN_Y-20) drain(state, i);
      }
    }
    state.particles = state.particles.filter(function (particle) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= .97;
      particle.vy = particle.vy * .97 + 100 * dt;
      return particle.life > 0;
    });
    var main = state.balls[0];
    if (main && main.active && (state.trail.length === 0 || distance(main.x, main.y, state.trail[state.trail.length - 1].x, state.trail[state.trail.length - 1].y) > 8)) {
      state.trail.push({ x: main.x, y: main.y, life: 1 });
      if (state.trail.length > 18) state.trail.shift();
    }
    state.trail.forEach(function (point) { point.life -= dt * 1.8; });
    state.trail = state.trail.filter(function (point) { return point.life > 0; });
    return state;
  }
  LP.step = step;

  function drawRoundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function glowCircle(ctx, x, y, radius, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.shadowBlur = radius * .9;
    ctx.shadowColor = color;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill();
    ctx.restore();
  }

  var atlas, moth;
  var still = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function render(state, ctx, time) {
    if (!ctx) return;
    ctx.clearRect(0,0,WIDTH,HEIGHT);
    if (LP.paint3d) LP.paint3d(state,time || state.time);
    else drawIllustrated(state,ctx);
    ctx.save();
    if (!still) {
      // The fast trailing sparks sit just behind the ball.
      state.trail.forEach(function (point, index) {
        glowCircle(ctx, point.x, point.y, 2 + index * .22, '#8beaff', point.life * .42);
      });
      state.particles.forEach(function (p) {
        glowCircle(ctx,p.x,p.y,p.size,p.color,clamp(p.life / p.max,0,1));
      });
    }
    for (var i=0;i<3;i++) {
      var b = bumpers[i], t = targets[i];
      if (state.strikes[i]>0) {
        ctx.strokeStyle=b.color; ctx.lineWidth=5;
        ctx.globalAlpha=state.strikes[i];
        ctx.beginPath();
        ctx.arc(b.x,b.y,b.r+(1-state.strikes[i])*40,0,TAU);
        ctx.stroke(); ctx.globalAlpha=1;
      }
      if (state.targets[i] || state.multiballTimer>0) glowCircle(ctx,t.x+t.w/2,t.y+t.h/2,15,t.color,.35);
    }
    state.balls.forEach(function (ball) {
      if (!ball.active) return;
      var light = ball.bonus ? '#ffce69' : '#d7fffc';
      ctx.globalAlpha=.94;
      ctx.shadowColor=light; ctx.shadowBlur=16; ctx.strokeStyle=light; ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(ball.x,ball.y,13,0,TAU); ctx.stroke();
    });
    ctx.restore();
  }

  function drawIllustrated(state,ctx) {
    ctx.save();
    ctx.fillStyle='#0d0f2e';
    ctx.fillRect(0,0,WIDTH,HEIGHT);
    if (atlas && atlas.complete && atlas.naturalWidth) {
      ctx.globalAlpha=.8; ctx.drawImage(atlas,0,0,WIDTH,HEIGHT); ctx.globalAlpha=1;
    }
    if (moth && moth.complete && moth.naturalWidth) ctx.drawImage(moth,242,16,236,236);
    ctx.lineCap='round';
    rails.concat([[59,153,59,708,9],[661,153,661,708,9],[149,69,571,69,9]]).forEach(function (r) {
      ctx.beginPath(); ctx.moveTo(r[0],r[1]); ctx.lineTo(r[2],r[3]);
      ctx.strokeStyle='#98531b'; ctx.lineWidth=r[4]*2+5; ctx.stroke();
      ctx.strokeStyle='#ffcd66'; ctx.lineWidth=r[4]*2; ctx.stroke();
      ctx.strokeStyle='#2a1f45'; ctx.lineWidth=r[4]*1.4; ctx.stroke();
      ctx.strokeStyle='#fff2b7'; ctx.lineWidth=r[4]*.5; ctx.stroke();
    });
    // Bumpers.
    bumpers.forEach(function (bumper, index) {
      var pulse = 1 + Math.sin(state.time * 4 + index * 1.7) * .04;
      ctx.save(); ctx.translate(bumper.x, bumper.y); ctx.scale(pulse, pulse);
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, bumper.r + 10, 0, TAU); ctx.stroke();
      ctx.strokeStyle = bumper.color; ctx.lineWidth = 4; ctx.shadowBlur = 18; ctx.shadowColor = bumper.color; ctx.beginPath(); ctx.arc(0, 0, bumper.r, 0, TAU); ctx.stroke();
      ctx.fillStyle = 'rgba(11,14,35,.92)'; ctx.beginPath(); ctx.arc(0, 0, bumper.r - 8, 0, TAU); ctx.fill();
      glowCircle(ctx, 0, 0, 11, bumper.color, .88);
      ctx.fillStyle = '#f4f8ff'; ctx.font = '700 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(index === 2 ? 'CORE' : 'ORB', 0, 4);
      ctx.restore();
    });
    targets.forEach(function (t,i) {
      var lit=state.targets[i] || state.multiballTimer>0;
      drawRoundRect(ctx,t.x,t.y,t.w,t.h,6);
      ctx.fillStyle=lit ? '#1d1d36' : t.color; ctx.fill();
      ctx.strokeStyle=lit ? t.color : '#ffcf79'; ctx.lineWidth=lit ? 2 : 5; ctx.stroke();
      ctx.font='bold 18px Outfit'; ctx.textAlign='center';
      ctx.fillStyle=lit ? t.color : '#27193d';
      ctx.fillText(lit ? '◆  ◆  ◆' : '◇  ◈  ◇',t.x+t.w/2,t.y+18);
    });
    // Flippers.
    ['left', 'right'].forEach(function (side) {
      var pose = flipperPose(side, state.flippers[side]);
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(4,6,15,.9)'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(pose.pivot.x, pose.pivot.y); ctx.lineTo(pose.tip.x, pose.tip.y); ctx.stroke();
      ctx.strokeStyle = side === 'left' ? '#65f6ee' : '#ff6cb9'; ctx.lineWidth = 24; ctx.shadowBlur = 16; ctx.shadowColor = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(pose.pivot.x, pose.pivot.y); ctx.lineTo(pose.tip.x, pose.tip.y); ctx.stroke();
      ctx.strokeStyle = '#eaf5ff'; ctx.globalAlpha = .55; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(pose.pivot.x + 4, pose.pivot.y - 3); ctx.lineTo(pose.tip.x - (side === 'left' ? 8 : -8), pose.tip.y - 3); ctx.stroke();
      ctx.restore();
      glowCircle(ctx, pose.pivot.x, pose.pivot.y, 17, side === 'left' ? '#65f6ee' : '#ff6cb9', .8);
      glowCircle(ctx, pose.pivot.x, pose.pivot.y, 7, '#f4f8ff', .8);
    });
    // Balls.
    state.balls.forEach(function (ball) {
      if (!ball.active) return;
      glowCircle(ctx, ball.x, ball.y, ball.r + 7, ball.bonus ? '#ffc86b' : '#e6ffff', .18);
      var ballGradient = ctx.createRadialGradient(ball.x - 4, ball.y - 5, 1, ball.x, ball.y, ball.r);
      ballGradient.addColorStop(0, '#ffffff'); ballGradient.addColorStop(.35, ball.bonus ? '#ffc86b' : '#d9ffff'); ballGradient.addColorStop(1, ball.bonus ? '#ff8e5b' : '#5bcbd4');
      ctx.fillStyle = ballGradient; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, TAU); ctx.fill();
      ctx.strokeStyle = ball.bonus ? '#ffc86b' : '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.restore();
  }
  LP.render = render;

  function createAudio() {
    var AudioContext = root.AudioContext || root.webkitAudioContext;
    if (!AudioContext) return function () {};
    var context;
    return function (name) {
      try {
        context = context || new AudioContext();
        if (context.state === 'suspended') context.resume();
        var frequencies = { launch: 220, bumper: 430, target: 660, flipper: 170, lane: 520, multiball: 880, drain: 90, wall: 260 };
        var oscillator = context.createOscillator(); var gain = context.createGain();
        oscillator.type = name === 'multiball' ? 'sine' : 'triangle'; oscillator.frequency.value = frequencies[name] || 300;
        gain.gain.setValueAtTime(.0001, context.currentTime); gain.gain.exponentialRampToValueAtTime(name === 'drain' ? .06 : .035, context.currentTime + .008); gain.gain.exponentialRampToValueAtTime(.0001, context.currentTime + (name === 'multiball' ? .34 : .12));
        oscillator.connect(gain); gain.connect(context.destination); oscillator.start(); oscillator.stop(context.currentTime + .36);
      } catch (error) { /* Audio is an enhancement; gameplay remains usable. */ }
    };
  }

  function submitScore(scoreValue, name, resultNode) {
    var cleanName = String(name || 'PLAYER').trim().slice(0, 20) || 'PLAYER';
    var rankUrl = '/api/leaderboard/rank?gameId=' + encodeURIComponent(LP.GAME_ID) + '&score=' + encodeURIComponent(Math.floor(scoreValue));
    return fetch(rankUrl).then(function (rankResponse) {
      if (!rankResponse.ok) throw new Error('rank unavailable');
      return rankResponse.json();
    }).then(function (rank) {
      return fetch('/api/leaderboard/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gameId: LP.GAME_ID, score: Math.floor(scoreValue), name: cleanName }) }).then(function (submitResponse) {
        if (!submitResponse.ok) throw new Error('submit unavailable');
        return submitResponse.json().then(function (submitted) { return { rank: submitted.rank || rank.rank }; });
      });
    }).then(function (response) {
      if (resultNode) resultNode.textContent = response.rank ? 'POSTED — RANK #' + response.rank : 'SCORE POSTED';
      return response;
    }).catch(function () {
      if (resultNode) resultNode.textContent = 'Leaderboard offline. Retry when connected.';
      return { offline: true };
    });
  }
  LP.submitScore = submitScore;

  function boot() {
    var doc = root.document;
    function el(id) { return doc.getElementById(id); }
    var canvas = el('gameCanvas');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    atlas = new Image(); atlas.src='assets/art/atlas.webp';
    moth = new Image(); moth.src='assets/art/moth.webp';
    var state = LP.state = createState();
    var input = {left:false,right:false}, holds = new Map();
    var audio = createAudio(), muted=false;
    var last = performance.now(), accumulator = 0, idleTime = 0;
    var rev=0, previousMode='';
    var submit = el('scoreForm').querySelector('button');
    function set(id,text) {
      var node=el(id);
      if (node.textContent!==String(text)) node.textContent=text;
    }
    function updateHud() {
      set('scoreValue',formatScore(state.score));
      set('multiplierValue','×'+state.multiplier);
      set('ballsValue',state.ballsRemaining);
      var multi=state.multiballTimer>0;
      var lit=multi ? 3 : state.targets.filter(Boolean).length;
      set('bankValue',lit+'/3');
      state.targets.forEach(function (on, i) { el('prism'+i).classList.toggle('lit',multi || on); });
      var message=state.event.ttl>0 ? state.event.text : 'LIGHT THE PRISMS';
      if (multi) message='MULTIBALL · '+Math.ceil(state.multiballTimer)+'s';
      else if (state.status==='ready') message='TABLE READY';
      else if (state.status==='paused') message='PAUSED';
      else if (state.status==='over') message='RUN COMPLETE';
      else if (state.balls[0].y>805 && Math.hypot(state.balls[0].vx,state.balls[0].vy)<35 && (input.left||input.right)) message='RELEASE TO ROLL';
      set('statusText',message);
      if (previousMode===state.status) return;
      previousMode=state.status;
      el('startCard').hidden=state.status!=='ready';
      el('pauseCard').hidden=state.status!=='paused';
      el('gameOverCard').hidden=state.status!=='over';
      el('screenOverlay').hidden=state.status==='playing';
      el('pause').disabled=state.status!=='playing' && state.status!=='paused';
      set('pause',state.status==='paused' ? 'Resume' : 'Pause');
      if (state.status==='over') {
        clearInput();
        set('finalScore',formatScore(state.score));
      }
    }
    function refreshInput() {
      ['left','right'].forEach(function (side) {
        var down=Array.from(holds.values()).includes(side);
        if (down && !input[side] && !muted) audio('flipper');
        input[side]=down;
        el(side+'Flipper').classList.toggle('pressed',down);
      });
    }
    function clearInput() { holds.clear(); refreshInput(); }
    function begin() {
      if (state.status!=='ready' && state.status!=='over') return;
      rev++; clearInput();
      set('scoreResult',''); submit.disabled=false;
      start(state); updateHud();
      last=performance.now(); accumulator=0;
    }
    function pause() {
      if (state.status==='playing') state.status='paused';
      else if (state.status==='paused') state.status='playing';
      else return;
      clearInput(); updateHud();
      last=performance.now(); accumulator=0;
    }
    function suspend() { if (state.status==='playing') pause(); }
    root.addEventListener('blur',suspend);
    doc.addEventListener('visibilitychange',function () { if (doc.hidden) suspend(); });
    function release(id) { if (holds.delete(id)) refreshInput(); }
    function bindPointer(button,side) {
      button.addEventListener('pointerdown',function (event) {
        if (state.status!=='playing') return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        var box=canvas.getBoundingClientRect();
        holds.set(event.pointerId,side || (event.clientX<box.left+box.width*.5 ? 'left' : 'right'));
        refreshInput();
      });
      ['pointerup','pointercancel','lostpointercapture'].forEach(function (type) {
        button.addEventListener(type,function (event) { release(event.pointerId); });
      });
    }
    bindPointer(el('leftFlipper'),'left');
    bindPointer(el('rightFlipper'),'right');
    bindPointer(canvas);
    el('startButton').addEventListener('click',begin);
    el('replayButton').addEventListener('click',begin);
    el('pause').addEventListener('click',pause);
    el('resumeButton').addEventListener('click',pause);
    el('audio').addEventListener('click',function () {
      muted=!muted;
      set('audio',muted ? 'Sound' : 'Mute');
    });
    el('scoreForm').addEventListener('submit',function (event) {
      event.preventDefault();
      if (state.status!=='over' || submit.disabled) return;
      submit.disabled=true;
      set('scoreResult','Posting…');
      var run=rev, result=doc.createElement('span');
      submitScore(state.score,el('playerName').value,result).then(function (reply) {
        if (run!==rev) return;
        set('scoreResult',result.textContent);
        submit.disabled=!reply.offline;
      });
    });
    var keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
    doc.addEventListener('keydown',function (event) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input,textarea')) return;
      if (keys[event.code] && state.status==='playing') {
        event.preventDefault();
        if (!event.repeat) { holds.set(event.code,keys[event.code]); refreshInput(); }
      } else if (event.code==='KeyP' || event.code==='Escape') {
        event.preventDefault(); if (!event.repeat) pause();
      } else if ((event.code==='Space' || event.code==='Enter') && !event.target.closest('button,a')) {
        event.preventDefault();
        if (!event.repeat) { if (state.status==='paused') pause(); else begin(); }
      }
    });
    doc.addEventListener('keyup',function (event) { release(event.code); });
    function frame(now) {
      var elapsed = clamp((now-last)/1000,0,.1); last=now;
      if (state.status==='ready' && !still) idleTime+=elapsed;
      if (state.status==='playing') {
        accumulator+=elapsed;
        while (accumulator>=FIXED_DT) {
          step(state,input,FIXED_DT);
          accumulator-=FIXED_DT;
        }
      }
      while (state.audioEvents.length) {
        var cue=state.audioEvents.shift();
        if (!muted) audio(cue);
      }
      render(state,ctx,state.time+idleTime);
      updateHud();
      root.requestAnimationFrame(frame);
    }
    updateHud(); root.requestAnimationFrame(frame);
  }
  LP.boot = boot;
  if (root.document) root.addEventListener('load', boot);
}(typeof window !== 'undefined' ? window : globalThis));
