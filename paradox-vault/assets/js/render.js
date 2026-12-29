/* Paradox Vault • composite the orthographic museum, device cues,
   animated actors, glass and local lighting in puzzle coordinates. */
(function (global) {
  'use strict';
  const PV = global.PV, T = PV.TILE;
  const M = PV.Museum, depth = M.depth, tau = Math.PI * 2;
  const R = PV.Render = {};
  const view = R.view = { w: 0, h: 0, dpr: 1 };
  const cam = R.camera = { x: 0, y: 0, scale: 1, shake: 0, shakeX: 0, shakeY: 0 };
  const reduce = {get matches(){return PV.quality.reduced;}};
  let main, mctx, staticRoom = null, active = null, menu = false;
  const casting = new Map();
  let stage;
  function loadActors() {
    if (!/^https?:$/.test(location.protocol) || !('WebGL2RenderingContext' in global)) return;
    import('./clockwork.js').then(m => {
      stage = m.open();
      R.stage = stage;
    }).catch(() => { /* file, WebGL or dynamic import unavailable. Use the Cycles poses. */ });
  }
  R.init = function (canvas) {
    main = canvas;
    mctx = main.getContext('2d', {alpha:false});
    R.resize();
    global.addEventListener('resize',R.resize);
    if (global.visualViewport) global.visualViewport.addEventListener('resize',R.resize);
    loadActors();
  };

  R.resize = function () {
    if (!main) return;
    const rect = main.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || innerWidth));
    const h = Math.max(1, Math.round(rect.height || innerHeight));
    const pixels = [1220000,2150000,3700000][PV.quality.tier];
    const dpr = Math.min(PV.dpr(),Math.sqrt(pixels/(w*h)));
    if (w===view.w && h===view.h && dpr===view.dpr) return;
    Object.assign(view,{w,h,dpr});
    main.width=Math.round(w*dpr);
    main.height=Math.round(h*dpr);
    staticRoom=null;
    menu=false;
    PV.emit('render:resize',{w,h,dpr});
  };

  R.frameCamera = function (world,dt) {
    const b = vaultBounds(world.vault), f = R.viewport();
    // Never chase the player or animate through a crop. Respect all HUD
    // insets, including the narrow landscape case and the wall emitters.
    const shell = Math.min(f.w / b.sw, f.h / (b.sh * depth));
    const tight = Math.min(f.w / b.pw, f.h / (b.ph * depth));
    const bias = f.w < 520 || f.h < 310 ? .64 : .11;
    cam.scale = Math.min(3.5, PV.lerp(shell,tight,bias));
    cam.x = b.cx;
    cam.y = b.cy - 5;
    cam.shake = Math.max(0,cam.shake - dt*2.8);
    const mag = reduce.matches ? 0 : cam.shake*cam.shake*7;
    const t = PV.now() * .001;
    cam.shakeX = Math.sin(t*47.3)*mag;
    cam.shakeY = Math.cos(t*53.1)*mag;
  };
  R.shake = value => {cam.shake=Math.max(cam.shake,Math.min(value,1));};
  /* The two rectangles the camera cares about, in world px, cached per vault.
       play  — bounding box of everything the player can stand on or must see.
               Cropping any of this is a gameplay bug and never happens.
       shell — the same box plus the solid wall ring around it. Nice to see, but
               half a wall tile of it may be sacrificed to fill the screen. */
  var boundsCache = null, boundsKey = '';
  function vaultBounds(v) {
    var key = v.index + ':' + v.id;
    if (boundsCache && boundsKey === key) return boundsCache;
    var x0 = v.w, y0 = v.h, x1 = 0, y1 = 0;      // playable
    var sx0 = v.w, sy0 = v.h, sx1 = 0, sy1 = 0;  // non-void
    for (var y = 0; y < v.h; y++) {
      for (var x = 0; x < v.w; x++) {
        var t = v.grid[y * v.w + x];
        if (t.isVoid) continue;
        if (x < sx0) sx0 = x; if (x + 1 > sx1) sx1 = x + 1;
        if (y < sy0) sy0 = y; if (y + 1 > sy1) sy1 = y + 1;
        if (t.solid) continue;
        if (x < x0) x0 = x; if (x + 1 > x1) x1 = x + 1;
        if (y < y0) y0 = y; if (y + 1 > y1) y1 = y + 1;
      }
    }
    if (x1 <= x0) { x0 = 0; x1 = v.w; y0 = 0; y1 = v.h; }
    if (sx1 <= sx0) { sx0 = 0; sx1 = v.w; sy0 = 0; sy1 = v.h; }
    /* a third of a tile of breathing room so an actor hugging a wall is never
       flush against the screen edge */
    var m = 0.34;
    boundsCache = {
      px: (x0 - m) * T, py: (y0 - m) * T,
      pw: (x1 - x0 + m * 2) * T, ph: (y1 - y0 + m * 2) * T,
      sx: (sx0 - 0.4) * T, sy: (sy0 - 0.4) * T,
      sw: (sx1 - sx0 + 0.8) * T, sh: (sy1 - sy0 + 0.8) * T,
      cx: (x0 + x1) * 0.5 * T, cy: (y0 + y1) * 0.5 * T
    };
    boundsKey = key;
    return boundsCache;
  }
  R.vaultBounds = vaultBounds;
  /* ------------------------------------------------------------------
     Safe insets — CSS px of the viewport that permanent HUD chrome covers.
     ui.js owns the HUD and is the only thing that knows how tall the top bar
     or the touch-control cluster actually is, so it declares them here and the
     camera frames the room into what is left. Defaults to zero, so the render
     layer is correct on its own if ui.js never calls this.
     ------------------------------------------------------------------ */
  var insets = R.insets = { top: 0, right: 0, bottom: 0, left: 0 };
  R.setInsets = function (top, right, bottom, left) {
    insets.top = Math.max(0, top || 0);
    insets.right = Math.max(0, right || 0);
    insets.bottom = Math.max(0, bottom || 0);
    insets.left = Math.max(0, left || 0);
  };

  /* The rectangle the world is framed into, in CSS px. Never collapses below a
     usable size even if the HUD claims more room than exists. */
  R.viewport = function () {
    var w = view.w - insets.left - insets.right;
    var h = view.h - insets.top - insets.bottom;
    var minW = view.w * 0.34, minH = view.h * 0.34;
    if (w < minW) w = minW;
    if (h < minH) h = minH;
    return {
      w: w, h: h,
      cx: insets.left + (view.w - insets.left - insets.right) / 2,
      cy: insets.top + (view.h - insets.top - insets.bottom) / 2
    };
  };


  R.screenToWorld = function (sx,sy) {
    const {cx,cy}=R.viewport();
    return {x:(sx-cx)/cam.scale+cam.x+cam.shakeX, y:(sy-cy)/(cam.scale*depth)+cam.y+cam.shakeY};
  };
  R.applyWorldTransform = function (g) {
    const {cx,cy}=R.viewport(), s=cam.scale, d=view.dpr;
    g.setTransform(s*d,0,0,s*d*depth,(cx-(cam.x+cam.shakeX)*s)*d,(cy-(cam.y+cam.shakeY)*s*depth)*d);
  };
  R.invalidate = function () {staticRoom=null; boundsCache=null;};
  R.idle = function () {
    if (!menu) {
      mctx.resetTransform();
      mctx.clearRect(0,0,main.width,main.height);
      active=null;
      staticRoom=null;
      menu=true;
    }
    stage?.lobby();
  };
  R.draw = function (world,dt,hud) {
    const g=mctx;
    if (active !== world) {
      active=world; menu=false;
      staticRoom=null;
    }
    if (!staticRoom) staticRoom=M.build(world,cam.scale*view.dpr);
    stage?.leave();
    const time=world.tick*PV.FIXED_DT;
    g.resetTransform();
    const b=staticRoom, f=R.viewport(), s=cam.scale, d=view.dpr;
    const mural=M.mural(world.vault.index);
    const key=[f.cx,f.cy,s,!!mural].join('/');
    const bleed=32;
    if (b.stamp!==key) {
      // One opaque surface at the selected resolution protects very large
      // screens from doing three transparent full-screen blends per frame.
      const {canvas,ctx}=PV.makeCanvas(main.width+bleed*2,main.height+bleed*2,{alpha:false});
      const w=canvas.width,h=canvas.height;
      ctx.fillStyle='#101730';ctx.fillRect(0,0,w,h);
      if (mural) {
        const a=Math.max(w/mural.width,h/mural.height);
        ctx.drawImage(mural,(w-a*mural.width)/2,(h-a*mural.height)/2,mural.width*a,mural.height*a);
        const shadow=ctx.createLinearGradient(0,0,0,h);
        shadow.addColorStop(0,'#08142659');shadow.addColorStop(1,'#03071691');
        ctx.fillStyle=shadow;ctx.fillRect(0,0,w,h);
      }
      ctx.drawImage(b.surface,bleed+d*(f.cx+(b.x-cam.x)*s),bleed+d*(f.cy+(b.y-cam.y)*s*depth),b.w*d*s,b.h*d*s*depth);
      b.stamp=key;b.flat=canvas;
    }
    g.drawImage(b.flat,-bleed-Math.round(s*d*cam.shakeX),-bleed-Math.round(s*d*depth*cam.shakeY));
    R.applyWorldTransform(g);
    PV.Particles?.draw(g,'ground');
    drawExit(g,world,time);
    drawDevices(g,world,time);
    drawVisionCones(g,world,time);
    for (const m of world.mirrors) if(m.rail) {
      const x=m.rail[0]*T, y=m.y*T, width=(m.rail[1]-m.rail[0])*T;
      g.save();
      panel(g,x-13,y-17,width+26,34,'#15132c','#efba65');
      g.fillStyle='#996aaa';
      g.fillRect(x,y-9,width,3);g.fillRect(x,y+6,width,3);
      for(let i=0;i<=2;i++)arc(g,x+width*i/2,y,10,'#f9ebd7',2);
      g.restore();
    }
    drawLasers(g,world,time);
    drawMirrors(g,world,time);
    drawActors(g,world,time);
    PV.Particles?.draw(g,'air');
    g.resetTransform();
    g.globalCompositeOperation='source-over';
    g.globalAlpha=1;
    if (world.phase==='playing') {
      const alarm=Math.max(world.alert,PV.clamp(1-hud.secondsLeft/4,0,1)*.7);
      if(alarm>.08){
        const alpha=alarm*(reduce.matches ? .35:.34+.14*Math.sin(time*6));
        const h=main.height, w=main.width;
        const grd=g.createLinearGradient(0,0,0,h);
        grd.addColorStop(0,PV.rgba('#ff5e61',alpha));
        grd.addColorStop(.21,'#fb484500'); grd.addColorStop(.8,'#fb484500');
        grd.addColorStop(1,PV.rgba('#ff5e61',alpha));
        g.fillStyle=grd;
        g.fillRect(0,0,w,h*.21);
        g.fillRect(0,h*.8,w,h*.2);
      }
      if (world.rewindFx>.05&&!reduce.matches) {
        const amt=world.rewindFx, w=main.width, h=main.height;
        g.save();g.globalAlpha=amt;
        g.strokeStyle='#aefdf9ab';g.lineWidth=2*view.dpr;
        for(let i=0;i<3;i++){
          const r=Math.max(w,h)*(.09+.88*(1-amt)+i*.047);
          g.beginPath();g.arc(w/2,h/2,r,0,tau);g.stroke();
        }
        g.restore();
      }
      if (PV.Input.stick.active) drawStick(g);
    }
  };
  function pool(g,x,y,r,color,a) {
    const bloom=g.createRadialGradient(x,y,0,x,y,r);
    bloom.addColorStop(0,PV.rgba(color,a));
    bloom.addColorStop(.51,PV.rgba(color,a*.36));
    bloom.addColorStop(1,PV.rgba(color,0));
    g.fillStyle=bloom;
    g.fillRect(x-r,y-r,r*2,r*2);
  }
  function label(g,text,x,y,size,color) {
    g.font='800 '+size+'px system-ui, sans-serif';
    g.textAlign='center';
    g.textBaseline='middle';
    g.strokeStyle='#030c1c';
    g.lineWidth=4;g.lineJoin='round';
    g.strokeText(text,x,y);
    g.fillStyle=color;
    g.fillText(text,x,y);
  }
  function arc(g,x,y,r,c,width=2,pct=1) {
    g.beginPath();g.arc(x,y,r,-Math.PI*.5,-Math.PI*.5+pct*tau);
    g.strokeStyle=c;g.lineWidth=width;g.stroke();
  }
  function panel(g,x,y,w,h,c,edge,r=6) {
    roundRect(g,x,y,w,h,r);g.fillStyle=c;g.fill();
    if(edge){g.lineWidth=2;g.strokeStyle=edge;g.stroke();}
  }
  function drawExit(g,w,t) {
    if(!w.exit)return;
    const e=w.exit, x=e.x*T, y=e.y*T, width=e.w*T, height=e.h*T;
    const active=!!w.player.carrying;
    g.save();g.translate(x,y);
    const light=active?'#fff7be':'#f5c973';
    const face=g.createLinearGradient(0,0,width,height);
    face.addColorStop(0,active?'#bd742a':'#715031');
    face.addColorStop(.5,'#41282d');face.addColorStop(1,active?'#a15721':'#5a4024');
    if(active) pool(g,width/2,height/2,width*1.25,'#ffce53',.85);
    panel(g,0,0,width,height,'#271d2a',light,10);
    panel(g,5,5,width-10,height-10,face,'#e7a452',6);
    for(let i=0;i<4;i++) {
      const a=i%2?width-10:10,b=i>=2?height-10:10;
      g.save();g.translate(a,b);g.scale(i%2?-1:1,i>=2?-1:1);
      g.fillStyle=light;g.fillRect(-1,-1,19,4);g.fillRect(-1,-1,4,19);
      g.restore();
    }
    g.translate(width/2,height/2);
    for(let i=0;i<2;i++) {
      const dy=-height*.21+i*height*.127+(reduce.matches?0:Math.sin(4*t)*2);
      g.beginPath();g.moveTo(-width*.19,dy+12);g.lineTo(0,dy);g.lineTo(width*.19,dy+12);
      g.lineWidth=6;g.lineJoin='round';g.strokeStyle=light;g.stroke();
    }
    label(g,'EXIT',0,height*.20,Math.min(27,width*.25),light);
    g.restore();
  }

  const wiring = {a:'#61f8ff', b:'#ffb2ef', c:'#ffd37c'};
  function drawDevices(g,w,t) {
    g.save();
    drawVents(g,w,t);
    for(const v of w.vents) if(v.on) {
      g.save();g.translate(v.x*T,v.y*T);g.rotate(Math.atan2(v.dy,v.dx)+Math.PI/2);
      for(let j=0;j<3;j++){
        const a=(j/3+t*.58)%1;
        g.strokeStyle=PV.rgba('#a1e7fa',1-a);g.lineWidth=3;
        g.beginPath();g.moveTo(-13,-5-a*75);g.lineTo(0,-15-a*75);g.lineTo(13,-5-a*75);g.stroke();
      }
      g.restore();
    }
    drawDoors(g,w,t);
    for(const d of w.doors) {
      const x=(d.x+(d.axis==='h'?d.span/2:.5))*T;
      const y=(d.y+(d.axis==='v'?d.span/2:.5))*T;
      const bits=d.sig.match(/[a-z]+/ig) || [];
      const c=d.open?'#65ffbf':'#ffc69b';
      g.save();g.translate(x,y);
      if(!d.open) {
        panel(g,-15*bits.length-6,-17,30*bits.length+12,34,'#11131f',c,8);
        bits.forEach((part,k) => {
          const x=(k-(bits.length-1)/2)*30;
          const on=!!w.signals[part]!==d.sig.includes('!'+part);
          label(g,on?'✓':(d.sig.includes('!'+part)?'−':'')+part.toUpperCase(),x,0,22,on?'#70ffbb':wiring[part]||'#ffffff');
        });
      } else {
        for(const tl of d.tiles) {
          const a=tl.x*T-x,b=tl.y*T-y;
          g.fillStyle='#6afbd151';g.fillRect(a+2,b+2,T-4,T-4);
          g.fillStyle=c;
          for(const pos of [3,57]) {
            if(d.axis==='v') g.fillRect(a+3,b+pos,58,4);
            else g.fillRect(a+pos,b+3,4,58);
          }
        }
      }
      g.restore();
    }
    for(const p of w.plates) {
      const x=p.x*T,y=p.y*T,r=p.r*T;
      const c=p.on?'#60ffbf':wiring[p.sig]||'#bbdbff';
      g.save();g.translate(x,y);
      pool(g,0,0,r*1.75,c,p.on ? .95:.36);
      panel(g,-r,-r,r*2,r*2,'#0a111e','#ba8f52',9);
      const s=r*(p.on ? .72:.82);
      const face=g.createLinearGradient(-s,-s,s,s);
      face.addColorStop(0,PV.rgba(c,.64));face.addColorStop(.4,'#193149');face.addColorStop(1,'#101429');
      panel(g,-s,-s,s*2,s*2,face,c,6);
      label(g,p.sig.toUpperCase(),0,1,32,c);
      for(const k of [-1,1]) {
        g.fillStyle=c;g.fillRect(-16,k*r-2,32,4);
      }
      g.restore();
    }
    for(const d of w.terminals) {
      const c=d.on?'#74ffbb':wiring[d.sig]||'#92eeff';
      g.save();g.translate(d.x*T,d.y*T);
      pool(g,0,0,56,c,d.busy ? .7:.36);
      panel(g,-31,-30,62,54,'#121329','#edba69',8);
      panel(g,-25,-24,50,36,'#163546',c,5);
      label(g,d.sig.toUpperCase(),0,-5,29,c);
      for(let j=0;j<6;j++) {
        g.fillStyle=c;g.fillRect(-22+j*8,16,5,3);
      }
      panel(g,-27,27,54,8,'#090f1e','#b8976e',4);
      if(d.progress>0) {
        g.fillStyle=c;g.fillRect(-26,28,52*d.progress/d.hold,6);
        arc(g,0,0,44,c,4,d.progress/d.hold);
      }
      g.restore();
    }
    drawReceivers(g,w,t);
    for(const d of w.receivers) {
      const x=d.x*T,y=d.y*T,c=d.on?'#61fffa':'#db9eff';
      pool(g,x,y,58,c,d.on ? .85:.42);
      arc(g,x,y,28,c,3);arc(g,x,y,32,'#fffbe280',1);
      label(g,d.sig.toUpperCase(),x,y+1,25,c);
    }
    g.restore();
  }

  function laserClock(g,l) {
    if (!l.blink) {
      if(l.sig)label(g,l.sig.replace('!','−').toUpperCase(),0,-22,18,'#ffe4cf');
      return;
    }
    const [on,off,phase]=l.blink;
    const cursor=(l.time+phase)%(on+off);
    const pct=cursor<on?1-cursor/on:1-(cursor-on)/off;
    arc(g,0,0,24,'#141421',7);
    arc(g,0,0,24,l.on?'#ff7387':'#73ffd5',4,pct);
  }
  function drawReceivers(g, world, time) {
    for (var i = 0; i < world.receivers.length; i++) {
      var r = world.receivers[i];
      var x = r.x * T, y = r.y * T;
      g.save(); g.translate(x, y);
      g.fillStyle = 'rgba(10,14,22,0.85)';
      g.beginPath(); g.arc(0, 0, T * 0.34, 0, PV.TAU); g.fill();
      g.strokeStyle = 'rgba(155,108,255,0.8)'; g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, T * 0.34, 0, PV.TAU); g.stroke();
      g.restore();
    }
  }

  function drawVents(g, world, time) {
    for (var i = 0; i < world.vents.length; i++) {
      var v = world.vents[i];
      g.save();
      g.translate(v.x * T, v.y * T);
      g.fillStyle = 'rgba(0,0,0,0.6)';
      roundRect(g, -T * 0.42, -T * 0.42, T * 0.84, T * 0.84, 4); g.fill();
      g.strokeStyle = 'rgba(140,160,190,0.5)'; g.lineWidth = 2;
      for (var s = -2; s <= 2; s++) {
        g.beginPath(); g.moveTo(-T * 0.34, s * T * 0.15); g.lineTo(T * 0.34, s * T * 0.15); g.stroke();
      }
      g.restore();
    }
  }

  function drawDoors(g, world, time) {
    for (var i = 0; i < world.doors.length; i++) {
      var d = world.doors[i];
      var a = d.anim;
      for (var k = 0; k < d.tiles.length; k++) {
        var tl = d.tiles[k];
        var x = tl.x * T, y = tl.y * T;
        g.save();
        /* frame */
        g.fillStyle = 'rgba(6,9,14,0.9)';
        g.fillRect(x, y, T, T);
        g.strokeStyle = 'rgba(201,162,39,0.55)';
        g.lineWidth = 3;
        g.strokeRect(x + 1.5, y + 1.5, T - 3, T - 3);
        /* two sliding leaves */
        var travel = (T / 2) * a;
        var horiz = d.axis === 'h';
        g.save();
        g.beginPath(); g.rect(x, y, T, T); g.clip();
        for (var s = 0; s < 2; s++) {
          var off = (s === 0 ? -1 : 1) * travel;
          var lx = horiz ? x : x + off;
          var ly = horiz ? y + off : y;
          var lw = horiz ? T : T / 2;
          var lh = horiz ? T / 2 : T;
          if (horiz) { ly = y + (s === 0 ? -travel : T / 2 + travel); }
          else { lx = x + (s === 0 ? -travel : T / 2 + travel); ly = y; }
          var grd = g.createLinearGradient(lx, ly, lx + lw, ly + lh);
          grd.addColorStop(0, '#3b4351'); grd.addColorStop(0.5, '#20262f'); grd.addColorStop(1, '#171c24');
          g.fillStyle = grd;
          g.fillRect(lx, ly, lw, lh);
          g.fillStyle = 'rgba(201,162,39,0.5)';
          if (horiz) g.fillRect(lx, s === 0 ? ly + lh - 3 : ly, lw, 3);
          else g.fillRect(s === 0 ? lx + lw - 3 : lx, ly, 3, lh);
          /* engraved deco chevron */
          g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2;
          g.beginPath();
          if (horiz) { g.moveTo(lx + T * 0.25, ly + lh * 0.5); g.lineTo(lx + T * 0.5, ly + lh * 0.25); g.lineTo(lx + T * 0.75, ly + lh * 0.5); }
          else { g.moveTo(lx + lw * 0.5, ly + T * 0.25); g.lineTo(lx + lw * 0.25, ly + T * 0.5); g.lineTo(lx + lw * 0.5, ly + T * 0.75); }
          g.stroke();
        }
        g.restore();
        g.restore();
      }
    }
  }

  /* ------------------------------------------------------------------
     Lasers & mirrors
     ------------------------------------------------------------------ */
  function drawLasers(g, world, time) {
    g.save();
    for (var i = 0; i < world.lasers.length; i++) {
      var L = world.lasers[i];
      /* emitter housing */
      var ex = (L.x + 0.5) * T, ey = (L.y + 0.5) * T;
      g.save(); g.translate(ex, ey);
      laserClock(g,L);
      g.fillStyle = '#1a1f28';
      roundRect(g, -T * 0.28, -T * 0.28, T * 0.56, T * 0.56, 5); g.fill();
      g.strokeStyle = 'rgba(190,205,230,0.35)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = L.on ? L.beamKind === 'soft' ? '#dbafff' : '#ff5c72' : '#60f8b7';
      g.beginPath(); g.arc(L.dx * T * 0.2, L.dy * T * 0.2, T * 0.11, 0, PV.TAU); g.fill();
      g.restore();

      if (!L.on || !L.path.length) {
        if (L.preview.length) {
          const [on,off,phase]=L.blink;
          const left=on+off-(L.time+phase)%(on+off);
          g.save();
          g.setLineDash([9,8]);g.lineWidth=3;
          g.strokeStyle=left<.35?'#ffc471':'#77ffdfa8';
          g.beginPath();
          for(const seg of L.preview) {
            g.moveTo(seg.x1*T,seg.y1*T);g.lineTo(seg.x2*T,seg.y2*T);
          }
          g.stroke();g.restore();
        }
        continue;
      }
      var hot = L.beamKind === 'soft' ? '#b98cff' : '#ff506b';
      var core = L.beamKind === 'soft' ? '#eadcff' : '#fff0f2';

      /* outer bloom pass */
      g.globalCompositeOperation = 'lighter';
      for (var pass = 0; pass < 3; pass++) {
        var wdt = [T * 0.36, T * 0.16, T * 0.05][pass];
        var alpha = [0.16, 0.32, 0.95][pass];
        g.strokeStyle = pass === 2 ? core : PV.rgba(hot, alpha);
        if (pass === 2) g.globalAlpha = 0.95; else g.globalAlpha = 1;
        g.lineWidth = wdt;
        g.lineCap = 'round';
        g.beginPath();
        for (var s = 0; s < L.path.length; s++) {
          var seg = L.path[s];
          g.moveTo(seg.x1 * T, seg.y1 * T);
          g.lineTo(seg.x2 * T, seg.y2 * T);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
      /* travelling energy pips */
      for (var s2 = 0; s2 < L.path.length; s2++) {
        var sg = L.path[s2];
        var len = PV.dist(sg.x1, sg.y1, sg.x2, sg.y2);
        var n = Math.max(1, Math.floor(len * 1.2));
        for (var q = 0; q < n; q++) {
          var tq = ((q / n) + (time * 0.55)) % 1;
          var px = PV.lerp(sg.x1, sg.x2, tq) * T, py = PV.lerp(sg.y1, sg.y2, tq) * T;
          g.fillStyle = PV.rgba(core, 0.55);
          g.beginPath(); g.arc(px, py, T * 0.045, 0, PV.TAU); g.fill();
        }
      }
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }

  function drawMirrors(g, world, time) {
    for (var i = 0; i < world.mirrors.length; i++) {
      var m = world.mirrors[i];
      var x = m.x * T, y = m.y * T, r = m.radius * T;
      g.save();
      g.translate(x, y);
      /* shadow */
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.beginPath(); g.ellipse(2, r * 0.5, r * 1.05, r * 0.5, 0, 0, PV.TAU); g.fill();
      /* brass frame */
      g.rotate(m.ori === '/' ? -Math.PI / 4 : Math.PI / 4);
      var grd = g.createLinearGradient(-r, 0, r, 0);
      grd.addColorStop(0, '#8a6f1c'); grd.addColorStop(0.45, '#e8c964'); grd.addColorStop(1, '#6b5514');
      g.fillStyle = grd;
      roundRect(g, -r * 1.25, -r * 0.30, r * 2.5, r * 0.60, r * 0.18); g.fill();
      /* mirror face */
      var mg = g.createLinearGradient(-r, -r * 0.2, r, r * 0.2);
      mg.addColorStop(0, '#d8f3ff'); mg.addColorStop(0.4, '#7fb6cc'); mg.addColorStop(0.6, '#e9fbff'); mg.addColorStop(1, '#5f8ea3');
      g.fillStyle = mg;
      roundRect(g, -r * 1.12, -r * 0.16, r * 2.24, r * 0.32, r * 0.10); g.fill();
      /* specular sweep */
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.15 * Math.sin(time * 1.7 + i)) + ')';
      roundRect(g, -r * 1.12, -r * 0.16, r * 0.7, r * 0.32, r * 0.1); g.fill();
      g.restore();

    }
  }
  function contactShadow(g, x, y, r, a) {
    g.save();
    var grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(0,0,0,' + a + ')');
    grd.addColorStop(0.6, 'rgba(0,0,0,' + a * 0.45 + ')');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(x, y, r, r * 0.52, 0, 0, PV.TAU); g.fill();
    g.restore();
  }

  const layers = [];
  const echoSurface=PV.makeCanvas(240,240);
  const projections=new Map();
  function projectEcho(source,shot,color,t,live) {
    const key=shot.row+'/'+shot.col+'/'+color;
    // Multiple echoes frequently replay the same pose. Copying one
    // mutable canvas to the stage for each can force a flush per echo.
    if(!live && projections.has(key))return projections.get(key);
    const n=live?240:192;
    const base=live?echoSurface:PV.makeCanvas(n,n);
    const c=base.ctx;
    if(live)c.clearRect(0,0,n,n);
    c.drawImage(...source,0,0,n,n);
    c.globalCompositeOperation='source-atop';
    c.fillStyle=PV.rgba(color,.64);c.fillRect(0,0,n,n);
    c.fillStyle='#05266388';
    for(let j=live?Math.floor(t*24)%10:shot.col%8;j<n;j+=n/24)c.fillRect(0,j,n,2);
    c.globalCompositeOperation='source-over';
    if(!live) {
      if(projections.size>=40)projections.delete(projections.keys().next().value);
      projections.set(key,base.canvas);
    }
    return base.canvas;
  }
  function pose(item,time) {
    const sentry=item.t==='sentry';
    const key=sentry?'sentinel':'fox';
    const turns=sentry?16:8;
    const heading=sentry?item.dirAngle:item.facing;
    const turn=Math.PI/2-heading;
    const row=(Math.round(turn/tau*turns)+turns*2)%turns;
    const running=!sentry && PV.len(item.vx,item.vy)>.12;
    let frame=(time%2)*24;
    let col=Math.floor(frame/12);
    if(item.dashT>0) {
      const lunge=PV.clamp(1-item.dashT/.16,0,1);
      frame=66+lunge*8; col=12+Math.min(3,Math.floor(lunge*4));
    } else if(running) {
      const step=item.gait/tau%1;
      frame=49+step*16; col=4+Math.floor(step*8);
    }
    const n=sentry?136:240;
    return {key,turn,frame,n,col,row};
  }
  function drawActors(g,w,time) {
    layers.length=0;
    for(const echo of w.echoes) if (echo.active) layers.push(echo);
    for(const s of w.sentries) layers.push(s);
    for(const r of w.relics) if(!r.held&&!r.banked) layers.push(r);
    if(w.player.alive) layers.push(w.player);
    layers.sort((a,b)=>a.y-b.y);
    casting.clear();
    for(const obj of layers) {
      if(obj.t==='relic') continue;
      casting.set(obj,pose(obj,time));
    }
    const live=stage?.actors(casting,cam.scale*view.dpr);
    for(const item of layers) {
      const x=item.x*T, y=item.y*T;
      g.save();g.translate(x,y);
      if(item.t==='relic')treasure(g,item,time);
      else figure(g,item,casting.get(item),live,time);
      g.restore();
    }
  }
  function treasure(g,item,t) {
    const r=item.heavy?1.21:1;
    g.scale(r,r);
    pool(g,0,0,62,'#070f25',.82);
    panel(g,-23,-10,46,26,'#15162b','#c99651');
    panel(g,-26,-10,52,14,'#2e1831','#fff1a0');
    g.fillStyle='#ffd563';g.fillRect(-10,9,20,3);
    const y=-22+(reduce.matches?0:4*Math.sin(t*3.4+item.id));
    pool(g,0,y,65,'#ffc354',.68);
    M.relic(g,item,0,y,69);
    for(let i=0;i<4;i++) {
      const q=i*1.82+t*.34,s=2+1.6*Math.sin(t*4+i*2);
      const x=Math.cos(q)*36,v=y+Math.sin(q)*29;
      g.fillStyle='#ffefad';g.fillRect(x-s,v-.7,2*s,1.4);g.fillRect(x-.7,v-s*1.4,1.4,s*2.8);
    }
  }
  function figure(g,obj,shot,live,t) {
    const sentry=shot.key==='sentinel', echo=obj.isEcho;
    const color=sentry?'#ff5863':echo?(obj.desync>.45?'#dc96ff':'#59faff'):'#fff5a7';
    contactShadow(g,0,3,T*(sentry ? .55:.48),.85);
    const focus=(!echo&&!sentry);
    if (focus) {
      pool(g,0,0,T*.77,'#b9eafa',.32);
      arc(g,0,0,21,'#071023',6);
      arc(g,0,0,21,color,2.6);
      if(obj.dashCd>0)arc(g,0,0,26,'#aefbff',3,1-obj.dashCd/.85);
      // Facing fin lives on the actual collision plane.
      g.save();g.rotate(obj.facing);
      g.fillStyle='#fdf7b6';g.strokeStyle='#0a1630';g.lineWidth=2;
      g.beginPath();g.moveTo(33,0);g.lineTo(21,-8);g.lineTo(21,8);g.closePath();g.stroke();g.fill();
      g.restore();
    } else if (echo) {
      pool(g,0,0,41,color,.58);
      arc(g,0,0,19,color,2);
    }
    // Keep a single, legible elevation for all actors, with their feet
    // registered to the origin in the movement plane at every bearing.
    g.scale(1,1/depth);
    let source=live?.get(obj);
    if(!source) {
      const im=M.film(shot.key);
      if(im) source=[im,shot.col*shot.n,shot.row*shot.n,shot.n,shot.n];
    }
    const d=(sentry?1.10:cam.scale<.5?2.04:1.78)*T;
    const middle=sentry?(-.31*T+Math.sin(4*t)*2):-(490/1390)*Math.cos(.5)*d;
    if (source) {
      if (echo) {
        source=[projectEcho(source,shot,color,t,live?.has(obj))];
        g.globalAlpha=.84;
      }
      if(obj.dashT>0&&!reduce.matches) {
        g.save();
        for(let j=3;j>=1;j--) {
          g.globalAlpha=.4-j*.09;
          g.drawImage(...source,-d/2-j*obj.vx*1.15,middle-d/2-j*obj.vy*depth*1.15,d,d);
        }
        g.restore();
      }
      g.drawImage(...source,-d/2,middle-d/2,d,d);
      g.globalAlpha=1;
    } else {
      g.fillStyle='#172744';g.beginPath();g.arc(0,middle,17,0,tau);g.fill();
      arc(g,0,middle,17,color,4);
    }
    if(sentry) {
      const v=obj.dirAngle;
      pool(g,Math.cos(v)*18,middle+Math.sin(v)*12,16,'#ff1e32',.7);
      if(obj.suspicion>.06) {
        arc(g,0,middle,33,'#190f19',6);
        arc(g,0,middle,33,'#ff6659',4,obj.suspicion);
      }
    } else if(focus&&obj.carrying) {
      pool(g,17,middle+3,30,'#ffce52',.8);
      M.relic(g,obj.carrying,17,middle+3,35);
    }
  }
  function drawVisionCones(g, world, time) {
    g.save();
    g.globalCompositeOperation = 'source-over';
    for (var i = 0; i < world.sentries.length; i++) {
      var s = world.sentries[i];
      var x = s.x * T, y = s.y * T;
      var sight = s.cone.range * (world.player.carrying ? 1.25 : 1);
      var range = sight * T;
      var a0 = s.dirAngle - s.cone.angle, a1 = s.dirAngle + s.cone.angle;
      var col = s.suspicion > 0.5 ? [255, 90, 70] : (s.suspicion > 0.12 ? [255, 190, 90] : [255, 152, 85]);
      var base = 0.21 + s.suspicion * 0.16;

      /* raycast the silhouette so the cone respects walls */
      g.beginPath();
      g.moveTo(x, y);
      var STEPS = 34;
      for (var k = 0; k <= STEPS; k++) {
        var a = PV.lerp(a0, a1, k / STEPS);
        var u = Math.cos(a), v = Math.sin(a);
        var d = PV.clearDistance(world,s.x,s.y,u,v,sight);
        g.lineTo(x + u * d * T, y + v * d * T);
      }
      g.closePath();
      var grd = g.createRadialGradient(x, y, 0, x, y, range);
      grd.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (base * 2.4) + ')');
      grd.addColorStop(0.55, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + base + ')');
      grd.addColorStop(1, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0)');
      g.fillStyle = grd;
      g.fill();

      g.strokeStyle = s.suspicion > .5 ? '#ff645fce' : '#ffbd6a96';
      g.lineWidth = 2; g.stroke();
      g.save();g.setLineDash([4,5]);arc(g,x,y,1.5*T,'#ff9b6875',1.6);g.restore();

      /* sweeping scan line inside the cone */
      var sweep = a0 + (a1 - a0) * (0.5 + 0.5 * Math.sin(time * 1.9 + i * 2.1));
      var sd = PV.clearDistance(world,s.x,s.y,Math.cos(sweep),Math.sin(sweep),sight);
      g.strokeStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (0.10 + s.suspicion * 0.25) + ')';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(sweep) * sd * T, y + Math.sin(sweep) * sd * T); g.stroke();
    }
    g.restore();
  }

  function drawStick(ctx) {
    var s = PV.Input.stick;
    var d = view.dpr;
    var cx = s.cx * d, cy = s.cy * d, R0 = s.radius * d;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,215,110,0.30)';
    ctx.lineWidth = 2 * d;
    ctx.beginPath(); ctx.arc(cx, cy, R0, 0, PV.TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,215,110,0.06)';
    ctx.beginPath(); ctx.arc(cx, cy, R0, 0, PV.TAU); ctx.fill();
    var kx = cx + s.dx * d, ky = cy + s.dy * d;
    var kg = ctx.createRadialGradient(kx, ky, 0, kx, ky, R0 * 0.42);
    kg.addColorStop(0, 'rgba(255,235,180,0.55)');
    kg.addColorStop(1, 'rgba(255,215,110,0.05)');
    ctx.fillStyle = kg;
    ctx.beginPath(); ctx.arc(kx, ky, R0 * 0.42, 0, PV.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,0.6)';
    ctx.lineWidth = 2 * d;
    ctx.beginPath(); ctx.arc(kx, ky, R0 * 0.42, 0, PV.TAU); ctx.stroke();
    ctx.restore();
  }

  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  R.roundRect = roundRect;

})(window);
