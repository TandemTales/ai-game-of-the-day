/* The chart uses the same 720 × 450 coordinates as the keeper's rules. */
(() => {
  'use strict';
  const TL = window.TL = window.TL || {};
  const W = 720, H = 450, TAU = Math.PI * 2;
  const impactFrames = 23;
  const ink = '#243f36', cream = '#ffedbc', brass = '#e9b957';

  function polygon(ctx, color, points, edge, weight = 1) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) ctx.moveTo(points[i], points[i + 1]);
      else ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke(); }
  }
  function line(ctx, color, points, width = 1, dash = []) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function oval(ctx, x, y, rx, ry, fill, edge, weight = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.lineWidth = weight; ctx.strokeStyle = edge; ctx.stroke(); }
  }
  function noise(seed) {
    let n = seed;
    return () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function rects(rectangles, grow = 0, yOffset = 0) {
    const path = new Path2D();
    for (const r of rectangles) {
      if (r.w + grow * 2 > 0 && r.h + grow * 2 > 0) {
        path.rect(r.x - grow, r.y - grow + yOffset, r.w + grow * 2, r.h + grow * 2);
      }
    }
    return path;
  }
  function wash(ctx, path, color) { ctx.fillStyle = color; ctx.fill(path); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  const {Stage, Sound} = TL;
  const {sin:S,cos:C,placement} = Sound;
  const swings={putt:0,chip:1,skip:2};
  let clock=0;
  function halo(ctx,x,y,w,h,ink){
    ctx.save();
    ctx.translate(x,y);ctx.scale(w,h);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,ink);g.addColorStop(.48,ink);g.addColorStop(1,ink.slice(0,7)+'00');
    oval(ctx,0,0,1,1,g);ctx.restore();
  }

  function structure(ctx,lot){
    const {name,x,y,scale}=lot;
    const shot=Stage.source(name,'deck',clock*6);
    Stage.prepare(name);
    const width=scale*shot.span;
    const center=y-shot.base*C*scale;
    const r=width*(name==='chapel' ? .238 : .31);
    ctx.save();
    ctx.translate(x+5,y+2);
    ctx.rotate(.32);
    halo(ctx,r*.34,0,r*1.32,.76*r,'#26491665');
    halo(ctx,1,-2,r,r*.7,'#16301791');
    ctx.restore();
    return Stage.paint(ctx,shot,x,center,width);
  }
  function skyGlints(ctx,hole){
    const random=noise(185+hole.id);
    for(let i=0;i<93;i++){
      const x=127+random()*445;
      const y=i<60?396+random()*53:random()*62;
      const k=Math.pow(.5+.5*Math.sin(clock*2.7+random()*TAU),4)*random();
      if(k<.13)continue;
      const r=.56+k*1.9;
      line(ctx,'#cffbffe8',[x-r,y,x+r,y],r*.49);
      if(k>.49){
        halo(ctx,x,y,r*2.9,r*2.9,'#fffce635');
        line(ctx,'#fff8d8',[x,y-.91*r,x,y+.91*r],r*.4);
      }
    }
  }
  function ferry(ctx,x,y,width,dir=1){
    Stage.prepare('peregrine');
    const shot=Stage.source('peregrine','deck',clock*6);
    ctx.save();
    ctx.translate(x,y);ctx.scale(dir*width/130,width/130);
    const f=clock*4, swell=Math.sin(f*.51);
    ctx.translate(0,1.24*swell);
    ctx.rotate(-.012*Math.cos(f*.51));
    halo(ctx,3,16,71,15,'#063e39ac');
    halo(ctx,0,14,67,12,'#062539bf');
    for(let side of [1,-1]){
      for(let j=0;j<4;j++){
        ctx.beginPath();
        ctx.moveTo(53,12.1);
        const end=-46-j*11-(f*3.1)%11;
        ctx.quadraticCurveTo(18,12+side*20,end,12+side*(12+j*2.1)+Math.sin(f+j));
        ctx.strokeStyle=j===0?'#f5ffffde':'#b6fff68c';ctx.lineWidth=j===0?1.83:.83;ctx.stroke();
      }
      for(let j=0;j<26;j++){
        const t=((j*.618+clock*.51)%1);
        const u=8-t*90;
        const v=12+side*(10+5*Math.sin(j)*t);
        oval(ctx,u,v,.58+Math.cos(j)**2,.74,'#eaffffab');
      }
    }
    const driver=Stage.paint(ctx,shot,0,0,130);
    // A thin line at the actual waterline and a fan of spray just behind
    // the paddle keep the hull set into the sound as the wheel turns.
    for(let j=0;j<23;j++){
      const t=(j/23+clock*.82)%1;
      oval(ctx,-12-t*68,18+8*Math.sin(t*2.6)+Math.cos(j)*2.9,1+t,.78,'#bfffffc1');
    }
    for(let j=0;j<5;j++){
      const t=(j*.2+clock*.37)%1;
      halo(ctx,-4-20*t,-17-25*t,2+6*t,3+7*t,'#f2f5ed'+
        Math.floor(78*(1-t)).toString(16).padStart(2,'0'));
    }
    ctx.restore();
    return driver;
  }

  function player(ctx,state,view,scale,cup){
    Stage.prepare('tilly');
    if(state.holed||view.swing>=25)return;
    // Aim in the horizontal plane, undoing chart foreshortening. The
    // offline camera is quantised to 16 headings. Reproject its own
    // contact point rather than letting angular error move the ball.
    const heading=view.angle*Math.PI/180;
    const azimuth=Math.atan2(Math.sin(heading)/S,Math.cos(heading));
    const p=swings[view.club]*25+Math.min(24,view.swing||0);
    const shot=Stage.source('tilly','club',p,azimuth);
    const a=Stage.ready('tilly')?azimuth:Math.round(azimuth*16/TAU)*TAU/16;
    const s=.138+.019*(scale-1);
    const x=state.x-s*(30*Math.cos(a)-211.4*Math.sin(a));
    const y=state.y-s*(S*(30*Math.sin(a)+211.4*Math.cos(a))+228*C);
    const shadeY=y+245.26*C*s;
    ctx.save();
    if(view.swing>17)ctx.globalAlpha=Math.max(0,(25-view.swing)/8);
    if(Math.hypot(cup.x-x,cup.y-y)<187*s)ctx.globalAlpha*=.54;
    halo(ctx,x+6,shadeY+2,153*s,83*s,'#254a31a1');
    for(const sign of [-1,1]){
      halo(ctx,x+sign*49*Math.cos(a)*s,shadeY+sign*49*Math.sin(a)*S*s,57*s,39*s,'#26250c8a');
    }
    const driver=Stage.paint(ctx,shot,x,y,s*shot.span);
    ctx.restore();
    return driver;
  }

  // A minimal survey remains playable during first paint, even with
  // unavailable textures. Exact rails, hazard patches and water boundaries.
  function chartPlan(ctx,hole){
    ctx.fillStyle='#066d86';ctx.fillRect(0,0,W,H);
    for(const r of [...hole.land,...(hole.chutes||[]),...hole.rails]){
      const ink={turf:'#91ce40',quay:'#edc994',sand:'#ffda75',bank:'#ec9a1b',lip:'#af7829',
        wall:'#ae5c27',wheel:'#844229',water:'#066d86'};
      ctx.fillStyle=ink[r.kind];ctx.fillRect(r.x,r.y,r.w,r.h);
    }
  }
  function voyage(ctx,hole,state,view,canvas){
    clock=Stage.motion.matches?0:(view.time??performance.now())/1000;
    const {lot,chapel}=placement(hole);
    const backing=Stage.plate(ctx,hole,clock);
    if(!backing)chartPlan(ctx,hole);
    if(backing!==canvas.dataset.terrain)canvas.dataset.terrain=backing||'chart';
    skyGlints(ctx,hole);
    structure(ctx,lot);
    if(chapel)structure(ctx,chapel);
    if(!hole.staircase){
      // A channel across the foot of the chart. Fade at the rocky
      // headlands rather than driving through the shore at each side.
      const phase=(clock/37+.46+hole.id*.039)%1;
      const x=148+phase*426;
      ctx.save();
      ctx.globalAlpha=Stage.motion.matches?1:Math.min(1,9*phase,9*(1-phase));
      ferry(ctx,Stage.motion.matches?387:x,410+3*Math.sin(phase*5),114);
      ctx.restore();
    }
    if(hole.slope)duneFace(ctx,hole.slope);
    if(hole.doglegGate)ternhookCut(ctx,hole);
    if(hole.nest)rookery(ctx,hole);
    if(hole.spinGreen||hole.ramp)orchardFeatures(ctx,hole);
    if(hole.wheel)wheelFrame(ctx,hole);
  }
  const duneArrows=[[-.20,-.28],[.13,.24]];
  function duneFace(ctx,slope) {
    const {x,y,w,h,dx,dy} = slope;
    ctx.save(); ctx.clip(rects([slope]));
    ctx.translate(x+w/2,y+h/2);
    ctx.rotate(Math.atan2(dy,dx));
    // Light catches the western shoulder, then grazes progressively wider folds.
    // Translucent relief keeps the sand-to-grass boundary visible under the grade.
    const light=ctx.createLinearGradient(-w*.56,0,w*.52,0);
    light.addColorStop(0,'#fff2b986');light.addColorStop(.16,'#f0cb7859');
    light.addColorStop(.43,'#9e784a36');light.addColorStop(.78,'#576d493b');light.addColorStop(1,'#5d795214');
    ctx.fillStyle=light;ctx.fillRect(-w,-h,w*2,h*2);
    for(const t of [.10,.19,.32,.49,.70,.93]) {
      const base=(t-.5)*w;
      const curve=v=>base + 5*Math.sin(v*.042+t) + 2*Math.sin(v*.095-t);
      const crest=[], foot=[];
      for(let v=-h;v<=h;v+=4) {
        const u=curve(v);
        crest.push(u,v);
        foot.unshift(u+2.5+t*3+1.8*Math.cos(v*.07),v);
      }
      polygon(ctx,'#766c4333',[...crest,...foot]);
      line(ctx,'#fff0ad9c',crest,1.65);
    }
    // Paired feathered arrows are the chart's downhill symbol. Leave the
    // middle unobstructed for the physical first contact and its runout.
    for (const [sx,sy] of duneArrows) {
      const u=w*sx,v=h*sy;
      const shaft=[u-10,v,u+10,v], barb=[u+3,v-5.3,u+11,v,u+3,v+5.3];
      for(const stroke of [shaft,barb]) {
        line(ctx,'#f6e8b0',stroke,4.9);
        line(ctx,'#44503a',stroke,2.7);
      }
    }
    ctx.restore();
  }

  function sandy(ctx,r) {
    ctx.save();ctx.clip(rects([r]));
    const fill=ctx.createLinearGradient(r.x,r.y,r.x+14,r.y+r.h);
    fill.addColorStop(0,'#ecc271');fill.addColorStop(.12,'#ffe39a');
    fill.addColorStop(.72,'#ffdf9a');fill.addColorStop(1,'#e5ad58');
    ctx.fillStyle=fill;ctx.fillRect(r.x,r.y,r.w,r.h);
    const random=noise(Math.round(r.x+r.y)*8);
    for(let i=0;i<r.w*r.h/25;i++){
      const x=r.x+random()*r.w, y=r.y+random()*r.h;
      line(ctx,i%3?'#b2672245':'#fff6d0b9',[x,y,x+1.8,y-.5]);
    }
    for(let i=0;i<4;i++){
      line(ctx,'#e9954e49',[r.x,r.y+r.h*.2+i*3,r.x+r.w*.35,r.y+r.h*.16+i*3,r.x+r.w,r.y+r.h*.24+i*3]);
    }
    ctx.restore();
  }
  function stone(ctx,r) {
    ctx.save();ctx.clip(rects([r]));
    ctx.fillStyle='#7b603d';ctx.fillRect(r.x,r.y,r.w,r.h);
    const random=noise(Math.round(r.x+r.y)*13);
    const n=Math.max(2,Math.round(r.h/12)),h=r.h/n,w=r.w/Math.max(2,Math.round(r.w/21));
    for(let i=0;i<n;i++){
      const y=r.y+h*i;
      for(let x=r.x-(i%2)*.5*w;x<r.x+r.w;x+=w){
        const paint=ctx.createLinearGradient(x,y,x+.1*w,y+h);
        paint.addColorStop(0,'#fff6c8');paint.addColorStop(.22,'#ffedbd');
        paint.addColorStop(.81,random()>.46?'#f5d9a4':'#e9ce95');paint.addColorStop(1,'#b58552');
        ctx.beginPath();ctx.roundRect(x+.24,y+.24,w-.48,h-.48,1.63);ctx.fillStyle=paint;ctx.fill();
        line(ctx,'#fffbdcde',[x+1,y+1,x+w-1,y+1],1.04);
        for(let j=0;j<6;j++){
          const a=x+random()*w,b=y+random()*h;
          oval(ctx,a,b,.43,.54,j%2?'#ad86516e':'#fff8e6');
        }
      }
    }
    ctx.restore();
  }

  function orchardFeatures(ctx, hole) {
    if (hole.ramp) {
      const {x,y,w,h} = hole.ramp;
      stone(ctx,hole.ramp);
      const shadow = ctx.createLinearGradient(x,y,x+w,y);
      shadow.addColorStop(0,'#61523d6b'); shadow.addColorStop(1,'#ffdf9a92');
      wash(ctx,rects([hole.ramp]),shadow);
      for (const edge of [y+2,y+h-3]) {
        line(ctx,'#514f41',[x,edge,x+w,edge],4);
        line(ctx,'#e0bc82',[x,edge-1,x+w,edge-1],2);
      }
      // The engraved path follows the stone trough as it bends to the high lip.
      const cy = y+h*.56, ey = y+h*.25;
      ctx.beginPath(); ctx.moveTo(x+5,cy);
      ctx.bezierCurveTo(x+w*.55,cy,x+w*.7,cy,x+w-8,ey);
      ctx.strokeStyle='#665943'; ctx.lineWidth=4; ctx.stroke();
      ctx.strokeStyle='#f4d48e'; ctx.lineWidth=2; ctx.stroke();
      for (const t of [.23,.56,.87]) {
        const xx=x+w*t, yy=cy-(cy-ey)*Math.pow(t,3);
        line(ctx,ink,[xx-4,yy-4,xx+2,yy,xx-3,yy+4],4.5);
        line(ctx,cream,[xx-4,yy-4,xx+2,yy,xx-3,yy+4],2);
      }
    }
    if (hole.spinGreen) {
      const g=hole.spinGreen;
      wash(ctx,rects([g]),'#bace85');
      ctx.save(); ctx.clip(rects([g]));
      for(let y=g.y+2;y<g.y+g.h-2;y+=13) {
        ctx.fillStyle='#9db879';ctx.fillRect(g.x+2,y,g.w-4,6.5);
      }
      ctx.strokeStyle='#506b46';ctx.lineWidth=2.5;ctx.strokeRect(g.x+1,g.y+1,g.w-2,g.h-2);
      ctx.restore();
      for(const sx of [-1,1]) for(const sy of [-1,1]) {
        const x=sx===1 ? g.x+3 : g.x+g.w-3, y=sy===1 ? g.y+3 : g.y+g.h-3;
        line(ctx,'#50693f',[x+sx*8,y,x,y,x,y+sy*9],3.2);
        line(ctx,'#fff0b7',[x+sx*8,y,x,y,x,y+sy*9],1.4);
      }
      for (const c of hole.chutes) {
        const {x,y,w,h} = c;
        ctx.save(); ctx.clip(rects([c]));
        const current=ctx.createLinearGradient(x,y,x+w,y);
        current.addColorStop(0,'#223f47');current.addColorStop(.27,'#33666d');
        current.addColorStop(.62,'#579799');current.addColorStop(1,'#275665');
        wash(ctx,rects([c]),current);
        // Water issues from the black throat of the headwall and fans out.
        const mid=x+w/2;
        polygon(ctx,'#364b49',[x+2,y+1,x+w-2,y+1,x+w-2,y+12,mid+7,y+8,mid-7,y+8,x+2,y+12]);
        polygon(ctx,'#1f3e45',[x+7,y+10,x+9,y+6,mid-3,y+3,mid+6,y+4,x+w-8,y+7,x+w-6,y+10]);
        for(let i=0;i<5;i++) {
          const xx=x+7+i*(w-14)/4;
          const offset=(xx-mid)*.32;
          line(ctx,'#9bc8bc',[mid+offset,y+9,xx,y+23,xx+offset*.6,y+34+i%3*5],i%2?1.1:2.3);
        }
        for(let yy=y+37,i=0; yy<y+h; yy+=11,i++) {
          const xx=x+8+(i*11)%(w-17);
          line(ctx,'#c6e2cfb8',[xx+1,yy,xx-.8,yy+5,xx,yy+9],1.6);
        }
        for(const xx of [x+1,x+w-2]) {
          line(ctx,'#59594b',[xx,y,xx,y+h],5);
          line(ctx,'#ccbd91',[xx-1,y,xx-1,y+h],1.7);
          for(let yy=y+12;yy<y+h;yy+=17) line(ctx,'#394a43',[xx-1.5,yy,xx+1.8,yy-.5],1.2);
        }
        // White water breaks across the sill. Its edge is inside the water bounds.
        for(let i=0;i<9;i++) {
          const xx=x+4+(w-8)*i/8, yy=y+h-4+Math.sin(i*2)*2;
          oval(ctx,xx,yy,3.6,1.8,'#cadec5');
          line(ctx,'#b8ded1',[xx-1,yy-2,xx-.5,yy-6-i%3*2],1.25);
        }
        ctx.restore();
      }
    }
  }

  function lighterBerth(ctx,x,y,w,h) {
    // Short rope returns join the end pairs. Keep the open water visible between them.
    for(const px of [x-5,x+w+5]) {
      const side=px<x ? 1 : -1;
      const back=y-4, front=y+h+4;
      line(ctx,'#2c4542',[px,back-5,px+side*2,(back+front)/2,px,front-5],3.2);
      line(ctx,'#d4b579',[px,back-5,px+side*2,(back+front)/2,px,front-5],1.5);
      for(const py of [back,front]) {
        oval(ctx,px+1,py+2,8,3,null,'#bbd0b395',1.6);
        line(ctx,'#273a35',[px,py,px,py-14],8.5);
        line(ctx,'#916849',[px-1,py-1,px-1,py-12],5.7);
        line(ctx,'#ffe1a5',[px,py-9,px,py-12],7);
        oval(ctx,px,py-14,4.2,2,'#e4c692','#3d4638',1);
      }
    }
  }

  function landing(ctx,name,d,level) {
    const {w,h}=d;
    const x=d.x+d.dx*level, y=d.y+d.dy*level;
    const cx=x+w/2, cy=y+h/2;
    Stage.prepare(name);
    const flags=name!=='pontoon';
    const shot=Stage.source(name,'deck',clock*6);
    const beam=flags?223:231;
    const width=shot.span*w/664;
    const height=shot.span*h/(beam*S);
    const lip=h*(name==='lighter'?.34:name==='raft'?.104:.258);
    // The deck's centre follows the ball throughout the tide transfer.
    // Foam, shadows and the hull can move below it without moving the lie.
    const front=y+h+lip-1;
    halo(ctx,cx+3,cy+lip,w*.69,h*.88,'#0b4a439f');
    halo(ctx,cx,front-3,w*.63,h*.41,'#002c36b5');
    for(let i=0;i<15;i++){
      const f=(i*.617+clock*.077)%1;
      const u=x+w*(.08+f*.84), v=front+1.03*Math.sin(f*10+clock*3+i*8);
      line(ctx,i%3?'#d7fffec5':'#78ead199',[u-1.2,v,u+3,v-.3],1.39);
    }
    const driver=Stage.paint(ctx,shot,cx,cy,width,height);
    if(!driver){
      ctx.fillStyle='#984f2a';ctx.fillRect(x,y+2,w,h+3);
      ctx.fillStyle='#f7bb6a';ctx.fillRect(x,y,w,h);
      ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.strokeRect(x,y,w,h);
    }
    // Brass corner plates mark the four exact limits of the flat surface.
    // The sheer of the barge, lashings and life rings are all cosmetic.
    for(const a of [-1,1])for(const b of [-1,1]){
      const u=cx+w*.5*a,v=cy+h*.5*b;
      const angle=[u-a*9,v,u,v,u,v-b*7];
      line(ctx,'#452e2499',angle,3.08);line(ctx,'#ffe9ab',angle,1.38);
    }
  }
  function movingCraft(ctx,hole,level) {
    const d=hole.deck;
    const cx=d.x+d.w/2,cy=d.y+d.h/2;
    const type=hole.reedRaft?'raft':hole.barge?'lighter':'pontoon';
    for(const stop of [0,1]){
      const x=d.x+stop*d.dx, y=d.y+stop*d.dy;
      if(hole.barge||hole.beam)lighterBerth(ctx,x,y,d.w,d.h);
      if(hole.reedRaft){
        oval(ctx,x+d.w/2,y+d.h/2,d.w*.42,d.h*.33,null,'#d1efcf',1.4);
        for(const side of [-1,1])depthPole(ctx,x+d.w/2+side*(d.w/2+2),y+d.h*(.5+side*.27),false);
      }
      const alpha=Math.min(1,Math.abs(stop-level)*1.5);
      if(!alpha)continue;
      ctx.save();ctx.globalAlpha*=alpha;
      const edge=[x,y,x+d.w,y,x+d.w,y+d.h,x,y+d.h,x,y];
      line(ctx,'#08434855',edge,2.88,[5,5]);
      line(ctx,'#fff3c1a1',edge,1.33,[5,5]);
      ctx.restore();
    }
    const route=[cx,cy,cx+d.dx,cy+d.dy];
    line(ctx,'#163235cf',route,3.31,[5,6]);
    line(ctx,'#ffe0a1eb',route,1.66,[5,6]);
    landing(ctx,type,d,level);
  }

  function tidalIslet(ctx,r,level) {
    const {x,y,w,h} = r;
    // The opposite pool takes the water lost by the islet. Buoys delimit the
    // pool without depicting a solid crossing across this part of the canal.
    const poolX=x+11, poolY=y-122, poolW=w-20, poolH=63;
    ctx.save();
    const pool=ctx.createLinearGradient(poolX,poolY,poolX,poolY+poolH);
    pool.addColorStop(0,'#789a858f'); pool.addColorStop(1,'#a6b5986e');
    ctx.fillStyle=pool; ctx.fillRect(poolX,poolY,poolW,poolH);
    ctx.globalAlpha=level;
    ctx.fillStyle='#285c60be'; ctx.fillRect(poolX,poolY,poolW,poolH);
    ctx.globalAlpha=1;
    for(let i=0;i<6;i++) {
      const xx=poolX+8+i*22, yy=poolY+11+i*13%(poolH-18)-level*3;
      line(ctx,'#bed4bb9c',[xx,yy,xx+7,yy-1,xx+14,yy+1],1.4);
    }
    for(const edgeY of [poolY,poolY+poolH]) {
      line(ctx,'#364c468c',[poolX,edgeY,poolX+poolW*.5,edgeY+2,poolX+poolW,edgeY],1.5);
      for(const px of [poolX,poolX+poolW*.5,poolX+poolW]) {
        oval(ctx,px,edgeY,3.6,2.5,'#d2b584',ink,.9);
      }
    }
    // A banded gauge leaves only the upper marks showing at full tide.
    const gx=poolX+12, gy=poolY+poolH-12;
    const waterline=gy-level*10;
    line(ctx,'#464e40',[gx,waterline,gx,gy-22],5.5);
    line(ctx,'#e2ceb0',[gx,waterline,gx,gy-21],3.4);
    for(let yy=gy-19;yy<waterline;yy+=6) line(ctx,'#ad4e3b',[gx,yy,gx,Math.min(waterline,yy+2)],3.5);
    oval(ctx,gx,waterline+1,7,1.5,null,'#bed5c0bd',1);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha=1-level;
    wash(ctx,rects([r]),'#8ca38145');
    ctx.strokeStyle='#d1d5a5a8'; ctx.lineWidth=1.6; ctx.setLineDash([4,6]);
    ctx.strokeRect(x+1,y+1,w-2,h-2);
    ctx.setLineDash([]);
    for(let i=0;i<8;i++) {
      const xx=x+9+i*(w-22)/8, yy=y+9+(i*13)%(h-17);
      line(ctx,'#d0dfbda6',[xx,yy,xx+5,yy-1,xx+9,yy],1.1);
    }
    ctx.globalAlpha=level;
    ctx.fillStyle='#645e4d'; ctx.fillRect(x,y+3,w,h);
    const silt=ctx.createLinearGradient(x,y,x,y+h);
    silt.addColorStop(0,'#e2cc91'); silt.addColorStop(.35,'#b7bd77'); silt.addColorStop(1,'#af9c68');
    wash(ctx,rects([r]),silt);
    ctx.strokeStyle='#bfaf79'; ctx.lineWidth=2; ctx.strokeRect(x+1,y+1,w-2,h-2);
    ctx.save(); ctx.clip(rects([r]));
    for(let i=0;i<11;i++) {
      const xx=x+i*w/9, yy=y+9+(i*17)%(h-13);
      line(ctx,'#827e584c',[xx-16,yy+2,xx,yy,xx+12,yy+1,xx+24,yy-1],1.3);
    }
    ctx.restore(); ctx.globalAlpha=1;
    for(const px of [x+3,x+w-4]) {
      const py=y+h-1;
      oval(ctx,px+1,py+1,6,2.4,'#234e4a5e');
      line(ctx,'#514c40',[px,py+1,px,py-11],3.6);
      line(ctx,'#eecc90',[px,py-7,px,py-11],2.7);
      line(ctx,'#bd583c',[px,py-4,px,py-6],2.7);
    }
    ctx.restore();
  }
  function wheelFrame(ctx,hole) {
    const {x,y,w,h}=hole.wheel;
    const rails=hole.rails.filter(rail=>rail.kind==='wheel');
    const top=Math.min(...rails.map(rail=>rail.y));
    const bottom=Math.max(...rails.map(rail=>rail.y+rail.h));
    const cx=x+w*.5,cy=(top+bottom)/2,rx=18,ry=(bottom-top)/2;
    // One broad iron rim and one axle. The cutaway aligns the missing
    // paddle with the playable opening, so the running surface stays visible.
    ctx.save();
    const solids=new Path2D();
    solids.rect(cx-rx-12,top-8,rx*2+24,y-top+8);
    solids.rect(cx-rx-12,y+h,rx*2+24,bottom-y-h+8);
    ctx.clip(solids);
    oval(ctx,cx+4,cy,rx,ry,'#40504b','#474337',3);
    oval(ctx,cx,cy,rx,ry,'#b08356','#393f39',2.8);
    oval(ctx,cx,cy,rx-4,ry-5,'#4d6057','#e1b578',1.6);
    const axleY=y+h+9;
    for(let i=0;i<12;i++) {
      const a=i*TAU/12,ex=cx+(rx-3)*Math.cos(a),ey=cy+(ry-3)*Math.sin(a);
      line(ctx,'#503f33',[cx,axleY,ex,ey],4.4);
      line(ctx,'#c89963',[cx-1,axleY-1,ex-1,ey-1],2.7);
      line(ctx,'#d2a576',[ex-1,ey,ex+6,ey+2],3.2);
    }
    oval(ctx,cx,axleY,6.5,6,'#d1a367','#3b423b',2);
    oval(ctx,cx,axleY,2.5,2.3,'#5c5442');
    ctx.restore();
    // The far rim is above the track. A dotted edge marks its projection.
    line(ctx,'#f2e0ac9c',[cx+rx,y,cx+rx+1,cy,cx+rx,y+h],1.3,[2,3]);
    for(const nose of [y-2,y+h+2]) {
      line(ctx,'#443f37',[cx-rx,nose,cx+rx+4,nose],5.2);
      line(ctx,'#f8cf8c',[cx-rx+1,nose-1,cx+rx+3,nose-1],2.1,[5,4]);
    }
    const middle=y+h/2;
    // Painted approach chevrons leave a full ball-width of open green at the throat.
    for(const xx of [x-9,x+w+9]) {
      line(ctx,'#4e6045',[xx-4,middle-6,xx+3,middle,xx-4,middle+6],4.2);
      line(ctx,'#fff3b9',[xx-4,middle-6,xx+3,middle,xx-4,middle+6],2.1);
    }
  }

  function millrace(ctx,r,level) {
    const {x,y,w,h,outlet}=r, cy=y+h/2;
    const flow=level>=.5 ? 1 : -1;
    ctx.save();ctx.clip(rects([r]));
    const depth=ctx.createLinearGradient(0,y,0,y+h);
    depth.addColorStop(0,'#354e55');depth.addColorStop(.25,'#507e84');
    depth.addColorStop(.65,'#629295');depth.addColorStop(1,'#395a60');
    wash(ctx,rects([r]),depth);
    for(let i=0;i<5;i++) {
      const yy=y+9+i*(h-18)/4;
      ctx.beginPath();ctx.moveTo(x,yy);
      ctx.bezierCurveTo(x+w*.30,yy+7-i*2,x+w*.66,yy-5+i*2,x+w,yy);
      ctx.strokeStyle=i%2 ? '#b7cdbe97' : '#b7cdbe55';
      ctx.lineWidth=i%2 ? 2 : 1;ctx.stroke();
    }
    for(const t of [.19,.49,.8]) {
      const cx=x+w*t;
      ctx.save();ctx.translate(cx,cy);ctx.scale(flow,1);
      line(ctx,'#365659',[-12,0,12,0],4.3);
      line(ctx,'#365659',[4,-8,13,0,4,8],5.4);
      line(ctx,cream,[-12,0,12,0],2.4);
      line(ctx,cream,[4,-8,13,0,4,8],3);
      ctx.restore();
    }
    ctx.restore();
    const spillX=r.spill.x, sill=y+h;
    for(const yy of [y,y+h]) {
      const runs=flow<0 && yy===sill ? [[x-2,spillX-12],[spillX+12,x+w+2]] : [[x-2,x+w+2]];
      for(const [left,right] of runs) {
        line(ctx,'#383f3f',[left,yy,right,yy],6);
        line(ctx,'#b28b61',[left,yy-1,right,yy-1],3.2);
        for(let xx=left+3;xx<right-5;xx+=27) line(ctx,'#e4c08a',[xx,yy-2,xx+5,yy-2],2.2);
      }
    }
    if(flow<0) {
      // The west current turns beneath the inlet into a spillway in the south
      // wall. The stream leaves the timber flume and drops below the fairway.
      ctx.beginPath();ctx.moveTo(spillX+20,cy-4);
      ctx.bezierCurveTo(spillX+2,cy-4,spillX-9,cy-2,spillX-9,sill);
      ctx.lineTo(spillX+10,sill);
      ctx.bezierCurveTo(spillX+7,cy+10,spillX+9,cy+6,spillX+20,cy+5);
      ctx.fillStyle='#7fa7a0';ctx.fill();
      line(ctx,'#d6e5ca',[spillX+12,cy+1,spillX+4,cy+4,spillX,cy+11,spillX,cy+21],2.4);
      line(ctx,cream,[spillX-5,cy+16,spillX,cy+22,spillX+5,cy+16],2.8);
      const plunge=r.spill.y;
      oval(ctx,spillX,plunge+1,20,7,'#345b62','#95bdb4',1.4);
      polygon(ctx,'#53838b',[spillX-11,sill-1,spillX+11,sill-1,spillX+15,plunge-2,spillX+9,plunge+2,spillX-12,plunge+1,spillX-15,plunge-2],'#385b61',1.5);
      for(const dx of [-8,-3,3,8]) line(ctx,'#c5e0d6',[spillX+dx,sill-1,spillX+dx,sill+6,spillX+dx*1.4,plunge-3],2.5);
      for(let i=0;i<7;i++) {
        const xx=spillX-12+i*4,yy=plunge+(i%3)-1;
        oval(ctx,xx,yy,4.4,2.6,'#e8edd7');
      }
      line(ctx,'#c3dad0',[spillX-15,plunge+5,spillX-4,plunge+8,spillX+8,plunge+8,spillX+17,plunge+5],1.7);
      oval(ctx,outlet.x,outlet.y,8,5,null,'#776d54',1.6);
    } else {
      // Two timber fenders funnel the return onto a dry, brass-lined catch.
      for(const side of [-1,1]) {
        const yy=outlet.y+side*7;
        line(ctx,'#4d5145',[x+w,yy+side*5,outlet.x-7,yy],3.8);
        line(ctx,'#d9b778',[x+w+1,yy+side*5-1,outlet.x-7,yy-1],1.8);
      }
      oval(ctx,outlet.x,outlet.y,11,7.5,'#b69761','#485448',2);
      oval(ctx,outlet.x,outlet.y,8,5,'#b0c283','#f5dc9b',2.1);
    }
  }

  function headstock(ctx,hole) {
    const {x,y,w,h,height}=hole.beam;
    // Four wet piers support the overhead transmission housing. The lower
    // sill is the clearance height for the ball and its deck.
    ctx.fillStyle='#203e4157';ctx.fillRect(x,y,w,h);
    for(const foot of [y,y+h]) {
      for(const xx of [x+1,x+w-1]) {
        oval(ctx,xx+2,foot+1,6,2.8,'#233f3f77');
        line(ctx,ink,[xx,foot,xx,foot-height],6.3);
        line(ctx,'#d3a26d',[xx-1,foot-2,xx-1,foot-height],2.6);
      }
    }
    overheadTimbers(ctx,hole.beam);
  }
  function overheadTimbers(ctx,{x,y,w,h,height}) {
    const back=y-height, front=y+h-height;
    for(const xx of [x+1,x+w-1]) {
      line(ctx,'#443e37',[xx,back,xx,front],5.6);
      line(ctx,'#ce9d68',[xx-1,back,xx-1,front],2.3);
    }
    const roof=y-54, brow=y+h-54;
    // A boarded housing encloses the mill shaft above the low sill. Its top
    // and front cover the projected height of even a full chip at the span.
    const boards=ctx.createLinearGradient(0,brow,0,front);
    boards.addColorStop(0,'#b08858');boards.addColorStop(.28,'#a1764b');boards.addColorStop(1,'#705239');
    polygon(ctx,boards,[x,brow,x+w,brow,x+w,front,x,front],ink,1.8);
    for(let yy=brow+8;yy<front;yy+=8) {
      line(ctx,'#6c4f3c',[x+1,yy,x+w-1,yy],1.7);
      line(ctx,'#c09a68',[x+1,yy+1.5,x+w-1,yy+1.5],1);
    }
    // The low pitch catches light against the shadowed tongue-and-groove face.
    polygon(ctx,'#75827b',[x-3,roof,x+w+3,roof,x+w+4,brow,x-4,brow],ink,1.9);
    for(let xx=x+6;xx<x+w;xx+=12) {
      line(ctx,'#acafa0',[xx,roof+1,xx,brow-1],2);
      line(ctx,'#586865',[xx+2,roof+2,xx+2,brow-1],1);
    }
    line(ctx,'#dfbe87',[x-3,roof-1,x+w+3,roof-1],2);
    for(const ends of [[x+3,front-3,x+w*.5,brow+5],[x+w*.5,brow+5,x+w-3,front-3]]) {
      line(ctx,'#4b463e',ends,5.2);line(ctx,'#d1a678',ends,2.8);
    }
    for(const yy of [brow,front]) {
      polygon(ctx,'#885934',[x-5,yy-4,x+w+5,yy-4,x+w+5,yy+3,x-5,yy+3],ink,1.7);
      line(ctx,'#efc58b',[x-5,yy-4,x+w+5,yy-4],2.1);
      for(let xx=x+4;xx<x+w;xx+=13) line(ctx,'#ffe5a8',[xx,yy+1,xx+4,yy-2],2.6);
    }
  }

  function hoistWorks(ctx,hole,level) {
    const h=hole.hoist, r=h.platform, cx=r.x+r.w/2;
    const top=r.y+h.dy-12, lowY=r.y+h.dy, carY=r.y+(1-level)*h.dy;
    // The stationary guides connect the empty berth to the moving carrier.
    for(const x of [r.x-7,r.x+r.w+7]) {
      oval(ctx,x,r.y+r.h,8,3.8,'#24474880');
      line(ctx,'#303f40',[x,top+2,x,r.y+r.h],5.2);
      line(ctx,'#c39364',[x-1,top+2,x-1,r.y+r.h],2);
      for(const y of [lowY+3,lowY+r.h-3,r.y+3,r.y+r.h-3]) {
        line(ctx,'#fff0ba',[x-3,y,x+4,y],2.7);
      }
    }
    line(ctx,'#344446',[r.x-12,top+1,r.x+r.w+13,top+1],6);
    line(ctx,'#d0a274',[r.x-12,top-1,r.x+r.w+13,top-1],2.5);
    for(const x of [r.x+8,r.x+r.w-8]) {
      line(ctx,'#233c40',[x,top,x,carY+5],3);
      line(ctx,'#e1bd88',[x-.4,top,x-.4,carY+4],1.2);
      oval(ctx,x,top,4,4,'#b18e64','#34423f',1.5);
    }
    // The counterweight climbs its rail as the cup descends to the west pier.
    const weightX=r.x+r.w+19, weightY=top+19+(1-level)*h.dy*-1;
    line(ctx,'#c0ad87',[r.x+r.w-8,top,weightX,top,weightX,weightY],1.8);
    polygon(ctx,'#495458',[weightX-5,weightY,weightX+5,weightY,weightX+7,weightY+16,weightX-6,weightY+16],ink,1.7);
    line(ctx,'#dfbc87',[weightX-4,weightY+6,weightX+5,weightY+6],2.5);
    ctx.fillStyle='#30494755';ctx.fillRect(r.x+3,carY+6+(1-level)*7,r.w,r.h);
    const plate=ctx.createLinearGradient(0,carY,0,carY+r.h);
    plate.addColorStop(0,'#e1c185');plate.addColorStop(1,'#b99b6d');
    ctx.fillStyle=plate;ctx.fillRect(r.x,carY,r.w,r.h);
    ctx.lineWidth=2.5;ctx.strokeStyle=ink;ctx.strokeRect(r.x,carY,r.w,r.h);
    for(let yy=carY+6;yy<carY+r.h-2;yy+=9) line(ctx,'#927855',[r.x+2,yy,r.x+r.w-2,yy],1.15);
    for(const yy of [carY+2,carY+r.h-3]) {
      line(ctx,'#62695f',[r.x,yy,r.x+r.w,yy],4.5);
      for(let xx=r.x+4;xx<r.x+r.w;xx+=17) oval(ctx,xx,yy,1.5,1.3,'#f0c89a');
    }
    oval(ctx,cx,carY+r.h*.5,21,13,'#8b9b78','#65735d',1.6);
  }

  function depthPole(ctx,x,y,raised) {
    const height=raised?26:9;
    oval(ctx,x,y+1,5,2.5,'#35596580');
    line(ctx,'#29464b',[x,y,x,y-height],5);
    line(ctx,raised?'#f8e5b4':'#b1b9ab',[x-.3,y-1,x-.3,y-height],3.3);
    for(let d=3;d<height-1;d+=8) line(ctx,raised?'#a44535':'#566d70',[x,y-d,x,y-d-2.5],3.5);
    if(raised) polygon(ctx,'#d36748',[x-4,y-height,x,y-height-5,x+4,y-height],'#654a40');
  }

  function soundingPlate(ctx,anchorX,anchorY,side,label,scale,deep,contacts,labels) {
    ctx.save();ctx.font='700 12px Outfit, system-ui';
    const w=ctx.measureText(label).width/2+7;
    const y=anchorY+side*(6+10*scale);
    // The plaque sits outside the playing surface. Slide it along its edge
    // when a direct splash, the ball or a carried landing would cover the type.
    // Reserve the full expanding wake at a predicted splash so the plaque
    // can stay in the same place from aiming until the water settles.
    const offsets=[0,w+13,-w-13,w+33,-w-33];
    const x=offsets.map(offset=>anchorX+offset*scale).find(cx=>contacts.every(p=>{
      if(!p) return true;
      const splash=p.kind==='splash';
      return Math.abs(p.y-y)>(splash?38:20)*scale || Math.abs(p.x-cx)>(w+(splash?30:10))*scale;
    }));
    if(x===undefined) {ctx.restore();return;}
    labels.push({x:x-w*scale,y:y-10*scale,w:2*w*scale,h:20*scale});
    line(ctx,'#dae3cd',[anchorX,anchorY,x,y],3*scale);
    line(ctx,'#375b5d',[anchorX,anchorY,x,y],1.2*scale);
    ctx.translate(x,y);ctx.scale(scale,scale);ctx.textAlign='center';ctx.textBaseline='middle';
    const face=deep?'#294e59':'#fff1c9', edge=deep?'#d7e2d3':'#365951';
    polygon(ctx,face,[-w+3,-9,w-3,-9,w,-6,w,6,w-3,9,-w+3,9,-w,6,-w,-6],edge,1.3);
    ctx.fillStyle=edge;ctx.fillText(label,0,.8);ctx.restore();
  }

  function soundingStones(ctx,lanes,level,scale,contacts,labels) {
    for (const [index,r] of lanes.entries()) {
      const exposure=index===0?1-level:level;
      const raised=exposure>=.5;
      ctx.save();ctx.clip(rects([r]));
      const depth=ctx.createLinearGradient(0,r.y,0,r.y+r.h);
      depth.addColorStop(0,'#547b84');depth.addColorStop(.55,'#3a6372');depth.addColorStop(1,'#587e88');
      wash(ctx,rects([r]),depth);
      ctx.save();ctx.globalAlpha=.08+.92*exposure;
      for(let j=0;j<2;j++) {
        const y=r.y+j*20;
        for(let x=r.x-(j%2)*18;x<r.x+r.w;x+=39) {
          const v=Math.floor((x-r.x+90)/39)%3;
          polygon(ctx,'#647775',[x+1,y+5,x+36,y+3,x+37,y+16,x+32,y+20,x+4,y+19]);
          polygon(ctx,['#d3ccaa','#c8c8a9','#e0d5ad'][v],
            [x+2,y+4,x+9,y+1,x+33,y+2,x+37,y+6,x+34,y+15,x+5,y+16,x+1,y+12],'#788c7e',1);
          line(ctx,'#f2e8c2',[x+3,y+5,x+10,y+2,x+30,y+3],1.8);
          if(v===1) line(ctx,'#9da78e',[x+28,y+3,x+23,y+6,x+21,y+7],1);
        }
      }
      ctx.restore();
      // Water glints cross the drowned masonry uninterrupted. Only the short
      // broken glints between stones remain as the lane comes into reach.
      ctx.globalAlpha=1-exposure*.76;
      for(let i=0;i<14;i++) {
        const x=r.x+(i*59)%Math.floor(r.w), y=r.y+4+(i*23)%31;
        line(ctx,'#a7c4c4',[x-5,y+1,x+2,y-1,x+8,y,x+13,y],1.5);
      }
      ctx.restore();
      for (const y of [r.y+1,r.y+r.h-1]) {
        for(const x of [r.x+8,r.x+r.w-8]) depthPole(ctx,x,y,raised);
        if(raised) {
          const toward=y<r.y+r.h/2?1:-1;
          for(const x of [r.x+r.w*.32,r.x+r.w*.67]) {
            line(ctx,'#566f68',[x-5,y+toward*4,x+5,y+toward*4],2.6);
          }
        }
      }
      const sign=index===0?1:-1, edge=index===0?r.y+r.h:r.y;
      soundingPlate(ctx,r.x+r.w/2,edge,sign,raised?'Open lane':'Deep',scale,!raised,contacts,labels);
    }
  }

  function ternhookCut(ctx,hole) {
    const s=hole.shallow;
    const glow=ctx.createLinearGradient(s.x,s.y,s.x+s.w,s.y+s.h);
    glow.addColorStop(0,'#a6c4af');glow.addColorStop(.52,'#dfd7ac');glow.addColorStop(1,'#92bdb0');
    wash(ctx,rects([s]),glow);
    ctx.save();ctx.clip(rects([s]));
    for(let j=-1;j<9;j++) {
      const crest=[],shadow=[];
      for(let i=-5;i<=s.w+6;i+=5) {
        const x=s.x+i,y=s.y+j*15+6*Math.sin(i*.047+j*.63)-i*.081;
        crest.push(x,y);shadow.push(x,y+2.4);
      }
      line(ctx,'#829e8b99',shadow,2.8);line(ctx,'#f8edc9c2',crest,1.8);
    }
    for(let i=0;i<62;i++) {
      const x=s.x+(i*47)%s.w,y=s.y+(i*23)%s.h;
      oval(ctx,x,y,1.1+(i%3)*.5,.75,i%4?'#718d836b':'#fff4c9');
    }
    ctx.restore();
    // A low buoy line follows the deep outer edge of the playable shallows.
    for(const y of [s.y+1,s.y+s.h-1]) {
      line(ctx,'#315a60',[s.x+2,y,s.x+s.w-2,y],2.4,[7,4]);
      for(const x of [s.x+4,s.x+s.w/2,s.x+s.w-4]) {
        oval(ctx,x,y+2,5.7,1.8,'#395e6773');
        polygon(ctx,'#d1864f',[x-4,y,x-2,y-5,x+1,y-7,x+4,y-2,x+4,y+1,x,y+3], '#365860',1.2);
        line(ctx,'#fff1ca',[x-2,y-2,x+2,y-2],1.9);
      }
    }
    const gate=hole.doglegGate, x=gate.x+gate.w/2, middle=gate.y+gate.h/2;
    line(ctx,'#637348',[x,gate.y+2,x,gate.y+gate.h-2],2,[5,4]);
    for(const y of [gate.y+4,gate.y+gate.h-4]) depthPole(ctx,x,y,true);
    line(ctx,'#4a634c',[x+3,middle-5,x+9,middle,x+3,middle+5],2);
  }

  function rookery(ctx,hole) {
    const r=hole.nest;
    const right=r.x+r.w, bottom=r.y+r.h;
    const rim=[r.x,r.y,right,r.y,right,bottom,r.x,bottom,r.x,r.y];
    // This whole rectangle is closed, even in flight. Its marker stays legible
    // as a single shape when the phone scales the nesting spit to 32 pixels.
    ctx.save();ctx.clip(rects([r]));
    ctx.fillStyle='#a36f5c';ctx.fillRect(r.x,r.y,r.w,r.h);
    for(let x=r.x-r.h;x<right;x+=14) {
      line(ctx,'#c69576',[x,bottom,x+r.h,r.y],3);
    }
    ctx.restore();
    const cx=r.x+r.w*.39,cy=r.y+r.h*.72;
    oval(ctx,cx,cy,14,6,'#634d41');
    for(let i=0;i<13;i++) {
      const a=i*TAU/13, x=cx+Math.cos(a)*10,y=cy+Math.sin(a)*4;
      line(ctx,i%2?'#bc956b':'#e0c997',[x-3,y+1,x+3,y-1],1.9);
    }
    for(const [dx,dy] of [[-5,-1],[0,-4],[4,0]]) oval(ctx,cx+dx,cy+dy,3,2.6,'#fff0c9','#75604b',1);
    // An Arctic tern banks over the eggs, with swept wings and a forked tail.
    ctx.save();ctx.translate(r.x+r.w*.62,r.y+r.h*.37);
    polygon(ctx,'#d9e6df',[-4,2,-12,-11,-17,-18,-8,-15,4,-6,7,-1],'#3f5255',1.7);
    polygon(ctx,'#fff4db',[-12,5,-24,8,-15,1,-20,-1,-7,-2,0,-4,10,-3,15,-1,10,3,0,5],'#3f5255',1.7);
    polygon(ctx,'#f7f1df',[-2,2,5,4,0,12,-11,18,-5,9],'#435658',1.6);
    polygon(ctx,'#374548',[6,-3,10,-4,15,-1,10,0,6,-1]);
    polygon(ctx,'#d65b36',[13,-1,23,0,14,2]);
    ctx.restore();
    line(ctx,'#423d3d',rim,6);
    line(ctx,'#ffedbd',rim,3.6);
    line(ctx,'#b34436',rim,3.5,[8,6]);
    for(const x of [r.x,right]) {
      line(ctx,'#483e3a',[x,bottom+1,x,bottom-11],3.4);
      polygon(ctx,'#ef7756',[x,bottom-11,x+9,bottom-10,x+4,bottom-4,x,bottom-5],'#593e38',1.3);
      line(ctx,'#ffefc2',[x+1,bottom-9,x+5,bottom-8],1.8);
    }
  }

  function bellCurrent(ctx,hole,level) {
    const r=hole.crossCurrent;
    const a=r.outlets[0],b=r.outlets[1];
    const dest={x:a.x+(b.x-a.x)*level,y:a.y+(b.y-a.y)*level};
    const mx=r.x+r.w*.57,my=r.y+r.h*.5;
    const theta=Math.atan2(dest.y-my,dest.x-mx);
    // The green patch is the only water that catches a shot.
    ctx.save();ctx.clip(rects([r]));
    const band=ctx.createLinearGradient(r.x,r.y+r.h,r.x+r.w,r.y);
    band.addColorStop(0,'#0fb988aa');band.addColorStop(.48,'#05c1adcc');band.addColorStop(1,'#15ffbebd');
    wash(ctx,rects([r]),band);
    ctx.translate(mx,my);ctx.rotate(theta);
    for(let j=-5;j<=5;j++){
      const v=j*11.5;
      for(let i=0;i<4;i++){
        const u=((i*43+clock*24+111+j*23)%172)-90;
        const y=v+1.6*Math.sin(u*.23+clock*2+j);
        line(ctx,j%2?'#d7ffebb6':'#00efdcc4',[u,y,u+6,y-1.2,u+21,y-.63,u+27,y-2.41],1.4);
        oval(ctx,u+30,y-2.35,.92,.8,'#deffff');
      }
    }
    for(const x of [-18,1,19]){
      const arrow=[x-4,-6,x+3,0,x-4,6];
      line(ctx,'#085361',arrow,5.8);line(ctx,'#fffee1',arrow,3.27);
    }
    ctx.restore();
    ctx.lineWidth=2;ctx.strokeStyle='#9fffead6';ctx.strokeRect(r.x,r.y,r.w,r.h);
    const endX=r.x+r.w, endY=my+(endX-mx)*Math.tan(theta);
    line(ctx,'#f1fdcb',[endX,endY,dest.x,dest.y],1.75,[5,5]);
    for(const f of [.25,.65]) {
      const x=endX+(dest.x-endX)*f,y=endY+(dest.y-endY)*f;
      oval(ctx,x,y+2,5,2.4,'#1d6175','#c0f1e4',.67);
      oval(ctx,x,y,3,2.55,'#ffffce','#d13a19',1.34);
    }
    oval(ctx,dest.x,dest.y,10,6,null,'#834a20',2);
    const x=r.berth.x+r.berth.w+14,y=a.y+5;
    const scale=.107;
    Stage.prepare('buoy');
    const shot=Stage.source('buoy','deck',clock*6);
    halo(ctx,x,y+1,27,16,'#065261ba');
    oval(ctx,x,y,17.5,11.5,null,'#beffed',1.69);
    if(!Stage.paint(ctx,shot,x,y-shot.base*C*scale+Math.cos(clock*3)*.74,shot.span*scale)){
      oval(ctx,x,y-4,13,11,'#f83520','#fff3cd',3);
    }
  }

  function harborPlate(ctx,x,y,mark,active) {
    ctx.save();ctx.translate(x,y);
    halo(ctx,1.8,2,16,17,'#133832ba');
    const brass=ctx.createLinearGradient(0,-11,0,11);
    brass.addColorStop(0,'#fff6a7');brass.addColorStop(.47,'#ffc54e');
    brass.addColorStop(.63,'#9c4c0b');brass.addColorStop(1,'#ffca56');
    oval(ctx,0,0,11.31,11.31,brass,'#472e14',1.38);
    oval(ctx,0,.11,8.99,8.99,active?'#006356':'#fff2cd','#815022',.94);
    ctx.font='900 13.5px Outfit, system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle=active?'#ffffd4':'#14353c';ctx.fillText(mark,0,.36);
    ctx.restore();
  }
  function dockLever(ctx,p,worked) {
    Stage.prepare('paddle');
    const {x,y}=p, scale=.086;
    const shot=Stage.source('paddle','deck',Number(worked)*12);
    const dark=worked?'#004838':'#7a2715';
    // A contact radius of 13 chart units in the simulation. Keep the hit area
    // centred on the spindle even when the handle is tipped over.
    halo(ctx,x+3,y+2,22,13,'#0f3427a0');
    oval(ctx,x,y,13,13,dark,'#18332c',1.26);
    oval(ctx,x,y,12.53,12.53,null,worked?'#52ffcf':'#ffed8d',1.74);
    const center=y-shot.base*C*scale;
    if(!Stage.paint(ctx,shot,x,center,shot.span*scale)){
      ctx.save();ctx.translate(x,y);ctx.rotate(worked?.62:-.53);
      polygon(ctx,'#e93821',[-4,4,-5,-15,5,-15,4,4],ink,1.8);
      line(ctx,cream,[-3,-11,3,-11],3);oval(ctx,0,1,2,2,brass);ctx.restore();
    }
  }
  function sillBridge(ctx,r,raised,opposing) {
    const {x,y,w,h}=r;
    if(raised) {
      stone(ctx,r);
      for(const edge of [y+2,y+h-2]) {
        line(ctx,'#4b5055',[x,edge,x+w,edge],5);
        line(ctx,'#e3c689',[x,edge-1,x+w,edge-1],2);
      }
      for(let dx=18;dx<w-5;dx+=28) line(ctx,'#f9e0a3',[x+dx-4,y+h*.5-4,x+dx+2,y+h*.5,x+dx-4,y+h*.5+4],2);
    } else {
      wash(ctx,rects([r]),'#233f5a69');
      for(let dx=6;dx<w-4;dx+=13) line(ctx,'#97aaa690',[x+dx,y+6,x+dx+5,y+h-5],1.3);
      line(ctx,'#b6c7b6',[x,y+h*.5,x+w,y+h*.5],1.5,[3,6]);
    }
    for(const px of [x+3,x+w-3]) {
      const sy=opposing?y+h:y;
      line(ctx,'#424d53',[px,sy+2,px,sy-12],4);
      line(ctx,cream,[px,sy-4,px,sy-9],2.8);
      oval(ctx,px,sy-14,3.2,3.2,raised?'#ffe4a1':'#b26554','#46474c',1);
    }
  }
  function careeningDeck(ctx,hole,tilt) {
    const d=hole.tipDeck, {x,y,w,h}=d, toe=d.runout;
    // Keep the playable footprint fixed. The slipping cradle lifts its west side.
    const lift=tilt*13;
    polygon(ctx,'#34474c',[x-2,y+3,x+w,y+3,x+w+2,y+h+5,x+2,y+h+7]);
    polygon(ctx,'#625447',[x,y+h-lift,x+w,y+h,x+w,y+h+4,x,y+h+5]);
    const plank=ctx.createLinearGradient(x,y,x+w,y+h);
    plank.addColorStop(0,'#dfbd89');plank.addColorStop(.7,'#c39d69');plank.addColorStop(1,'#aa8060');
    polygon(ctx,plank,[x,y-lift,x+w,y,x+w,y+h,x,y+h-lift], '#594f48',2);
    for(let i=1;i<11;i++) {
      const dx=w*i/11,step=lift*(1-i/11);
      line(ctx,'#806851',[x+dx,y-step+1,x+dx,y+h-step-1],1.7);
      line(ctx,'#e6ca94',[x+dx+1,y-step+1,x+dx+1,y+h-step-1],1);
    }
    // An iron hinge and a painted run aimed at the toe show the downhill direction.
    for(const yy of [y+4,y+h-4]) {
      line(ctx,'#775f50',[x+4,yy-lift,x+w-3,yy],2.5);
      for(let i=0;i<5;i++) oval(ctx,x+8+i*(w-16)/4,yy-lift*(1-i*.25),1.8,1.5,'#504b49');
    }
    const slope=Math.atan2(toe.y-y-.35*h,toe.x-x-.30*w);
    for(let i=0;i<3;i++) {
      ctx.save();ctx.translate(x+w*(.32+i*.18),y+h*(.39+i*.14)-lift*(.68-i*.18));
      ctx.rotate(slope);
      line(ctx,'#785844',[-4,-4,1,0,-4,4],4.8);line(ctx,'#fce6ac',[-4,-4,1,0,-4,4],2.4);ctx.restore();
    }
    // Flush striped toe plate at the exact runout. Its outside iron shoe stays
    // visible even while the ball occupies the centre on a small screen.
    polygon(ctx,'#694f3c',[toe.x-13,toe.y-7,toe.x+12,toe.y-7,toe.x+15,toe.y+7,toe.x-10,toe.y+7],ink,1.5);
    for(let i=-1;i<2;i++) line(ctx,'#f5e2a4',[toe.x+i*7-3,toe.y-5,toe.x+i*7+2,toe.y+5],3.8);
    line(ctx,'#3d4845',[toe.x-9,toe.y+9,toe.x+16,toe.y+9,toe.x+16,toe.y-6],3.8);
    // A capstan and a slackened mooring outside the west edge.
    const postX=x-13,postY=y+h+6;
    oval(ctx,postX,postY,5.5,3,'#584f50','#373f46',1);
    line(ctx,'#4b4642',[postX,postY-2,x-7,postY-5+tilt*7,x+3,y+h-4-lift],2.7);
    line(ctx,'#ddca98',[postX,postY-3,x-7,postY-6+tilt*7,x+3,y+h-5-lift],1.2);
  }
  function pilotBerth(ctx,r,drained) {
    if(drained) {
      stone(ctx,r);
      ctx.save();ctx.clip(rects([r]));
      for(let i=0;i<4;i++) line(ctx,'#745f55',[r.x,r.y+6+i*5,r.x+r.w,r.y+6+i*5],1.4);
      ctx.restore();
    } else {
      wash(ctx,rects([r]),'#58798490');
      for(let y=r.y+7;y<r.y+r.h-3;y+=9) {
        line(ctx,'#a3b4b097',[r.x+3,y,r.x+r.w*.4,y+1,r.x+r.w-3,y-1],1.1);
      }
    }
    line(ctx,drained?'#edd7a9':'#9aa6a3',[r.x,r.y,r.x+r.w,r.y,r.x+r.w,r.y+r.h,r.x,r.y+r.h,r.x,r.y],drained?2.5:1.4,drained?[]:[4,3]);
    for(const x of [r.x+2,r.x+r.w-2]) depthPole(ctx,x,r.y+r.h-1,drained);
  }
  function pilotsFork(ctx,hole,state) {
    for(const [side,dock] of Object.entries(hole.pilotDocks)) {
      const open=state.dock===side, north=side==='north';
      pilotBerth(ctx,dock.berth,open);
      dockLever(ctx,dock.paddle,open);
      harborPlate(ctx,dock.paddle.x+23,dock.paddle.y-15,north?'N':'S',open);
      harborPlate(ctx,dock.berth.x+dock.berth.w-6,dock.berth.y-13,north?'N':'S',open);
      if(dock.gate) {
        const g=dock.gate,cx=g.x+g.w*.5;
        line(ctx,'#514e50',[cx,g.y+3,cx,g.y+g.h-3],3.8);
        line(ctx,'#f1d99f',[cx,g.y+3,cx,g.y+g.h-3],2.8,[5,4]);
        for(const y of [g.y+2,g.y+g.h-2])depthPole(ctx,cx,y,true);
      }
    }
  }
  function homewardStair(ctx,hole,state,ferryStep,labels) {
    const dock=state.dock==='south'?'south':'north';
    const stage=Math.floor(ferryStep);
    for(const [side,tee] of Object.entries(hole.channelTees)) {
      harborPlate(ctx,tee.x-26,tee.y-16,side==='south'?'S':'N',side===dock);
    }
    for(const [i,r] of hole.staircase.entries()) {
      const open=stage>i, active=stage===i;
      const cx=r.x+r.w*.5, base=r.y+r.h+8;
      halo(ctx,cx,base-7,r.w*.79,26,'#123b4799');
      for(let side of [-1,1]){
        for(let j=0;j<5;j++){
          const t=(j*.2+clock*.27)%1;
          const x=cx+side*(17+t*(r.w*.5-17)),y=base+1.4*Math.sin(t*TAU);
          line(ctx,'#bbffffb9',[x-2,y,x+3.4,y+.2],1.38);
        }
      }
      // Carved masonry in front of the lock. The mitre gates open
      // below the playing surface, in the same order as the ferry.
      polygon(ctx,'#613a28',[r.x,base-10,r.x+r.w,base-10,r.x+r.w-3,base,r.x+3,base]);
      for(let k=0;k<8;k++){
        const x=r.x+2+k*(r.w-4)/8;
        ctx.fillStyle=k%2?'#ab7952':'#895835';
        ctx.fillRect(x,base-7,(r.w-4)/8-1,6);
      }
      stone(ctx,r);
      for(const sign of [-1,1]){
        const hinge=cx+sign*20;
        const leaf=[hinge,base,open?hinge-sign*4:cx,base+(open?15:7)];
        line(ctx,'#173335',leaf,7);
        line(ctx,'#b8582d',leaf,5);
        line(ctx,'#ffc962',leaf,1.55);
        oval(ctx,hinge,base,3.9,3.41,'#c2752b','#603124',1.27);
        oval(ctx,hinge,base-.7,2.46,1.97,'#ffdc65');
      }
      if(active) {
        const border=[r.x+2,r.y+2,r.x+r.w-2,r.y+2,r.x+r.w-2,r.y+r.h-2,r.x+2,r.y+r.h-2,r.x+2,r.y+2];
        line(ctx,'#714214',border,6.2);
        line(ctx,'#ffb916',border,4.48);line(ctx,'#fff5bc',border,2);
      }
      // All three numbered signs are clear of their own landing area.
      // Only the next one flies a swallowtail.
      const px=cx+(i===0?16:-11),py=r.y-22;
      line(ctx,'#532f18',[px,r.y+1,px,py-1],4.11);
      line(ctx,'#ffc147',[px-.55,r.y,px-.55,py-1],1.96);
      if(active){
        const sway=Math.sin(clock*4)*1.85;
        polygon(ctx,'#ffc22e',[px,py-9,px+30,py-8+sway,px+22,py,px+31,py+10+sway,px,py+8],'#7d451a',1.9);
        line(ctx,'#fff3ac',[px,py-8,px+27,py-7+sway],1.46);
      }
      labels.push({x:px-14,y:py-15,w:active?47:28,h:35});
      harborPlate(ctx,px,py,open?'✓':String(i+1),active||open);
    }
    // Take the northern boat around the outside of Fishmarket Steps. The
    // inside passage beside the first landing is narrower than its hull.
    const departure=dock==='south'?
      [[97,372],[170,374],[211,366],[224,336],[234,290]]:
      [[99,234],[63,237],[39,253],[39,366],[90,377],[178,377],[211,366],[224,336],[234,290]];
    const legs=[
      departure,
      [[234,290],[279,288],[285,363],[320,367],[367,367]],
      [[367,367],[452,371],[458,334],[457,273],[489,251]],
      [[489,251],[536,253],[563,282],[612,283]]
    ];
    const index=Math.min(3,stage),path=legs[index],t=(ferryStep-index)*(path.length-1);
    const j=Math.min(Math.floor(t),path.length-2),f=t-j;
    const [ax,ay]=path[j], [bx,by]=path[j+1];
    const bxNow=ax+(bx-ax)*f,byNow=ay+(by-ay)*f;
    ferry(ctx,bxNow,byNow,52,bx<ax?-1:1);
    if(ferryStep>=4) {
      line(ctx,'#5d5051',[605,277,608,262,614,250],2.6);
      line(ctx,cream,[605,276,608,261,614,249],1.2);
      line(ctx,'#514453',[571,135,590,140,611,139,633,128],1.5);
      for(const [x,y,color] of [[578,137,'#d37052'],[591,140,cream],[604,139,'#588f8a'],[617,136,'#d58b58'],[627,131,cream]]) {
        polygon(ctx,color,[x-3,y,x+4,y-1,x+1,y+6], '#705c5b',.8);
      }
    }
  }
  function narrowsWorks(ctx,hole,state,ball,labels) {
    if(hole.splitLocks) {
      const stage=ball?.splitStage??state.splitStage??0;
      hole.splitBridges.forEach((r,i)=>{
        sillBridge(ctx,r,i<stage,i===1);
        dockLever(ctx,hole.splitLocks[i],i<stage);
        harborPlate(ctx,hole.splitLocks[i].x-25,hole.splitLocks[i].y-20,String(i+1),i<=stage);
      });
    } else if(hole.tipDeck) {
      careeningDeck(ctx,hole,ball?.deckTilt??(state.tipped?1:0));
    } else if(hole.pilotDocks) {
      pilotsFork(ctx,hole,ball?.dock?ball:state);
    } else if(hole.staircase) {
      homewardStair(ctx,hole,state,ball?.ferryStep??(state.holed?4:state.stairStage||0),labels);
    }
  }
  function deckForecast(ctx,hole,motion,scale,labels) {
    const {from,to,aboard}=motion;
    const color=aboard?'#175553':'#68543c', paper='#fff1c9';
    const upper=motion.kind==='lift' && motion.toLevel===1;
    const deck=hole.tipDeck || hole.deck, offset=motion.kind==='lift'?deck.dy*motion.toLevel:0;
    const edgeY=deck.y+offset+(upper?0:deck.h), direction=upper?-1:1;
    const label=motion.kind==='tip'?'Striped toe':(upper?'Upper berth':'Lower berth')+(aboard?'':' · empty');
    const labelY=edgeY+direction*20*scale;
    line(ctx,paper,[to.x,to.y+direction*6*scale,to.x,labelY],3.3*scale);
    line(ctx,color,[to.x,to.y+direction*6*scale,to.x,labelY],1.6*scale);
    ctx.save();ctx.translate(to.x,labelY);ctx.scale(scale,scale);
    ctx.font='700 12px Outfit, system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
    const plaque=ctx.measureText(label).width/2+6;
    labels.push({x:to.x-plaque*scale,y:labelY-10*scale,w:2*plaque*scale,h:20*scale});
    polygon(ctx,'#fff0c9',[-plaque,-9,plaque,-9,plaque,9,-plaque,9],color,1.6);
    ctx.fillStyle=color;ctx.fillText(label,0,.7);ctx.restore();
    if(motion.kind==='lift') {
      const d=hole.deck, x=d.x+d.dx*motion.toLevel, y=d.y+d.dy*motion.toLevel;
      const outline=[x,y,x+d.w,y,x+d.w,y+d.h,x,y+d.h,x,y];
      line(ctx,color,outline,3*scale,[7*scale,4*scale]);
      line(ctx,paper,outline,1.2*scale,[7*scale,4*scale]);
    }
    const route=[from.x,from.y,to.x,to.y];
    line(ctx,paper,route,4*scale);
    line(ctx,color,route,2.1*scale,aboard?[]:[5*scale,3*scale]);
    if(Math.hypot(to.x-from.x,to.y-from.y)>12*scale) {
      ctx.save();ctx.translate(from.x+(to.x-from.x)*.69,from.y+(to.y-from.y)*.69);
      ctx.rotate(Math.atan2(to.y-from.y,to.x-from.x));ctx.scale(scale,scale);
      const arrow=[-5,-4,1,0,-5,4];
      line(ctx,paper,arrow,4.6);line(ctx,color,arrow,2.7);ctx.restore();
    }
    if(aboard) {
      ctx.save();ctx.translate(to.x,to.y);ctx.scale(scale,scale);
      oval(ctx,0,0,3.1,3.1,'#fff4cd',color,1.8);
      for(const side of [-1,1]) {
        const bracket=[side*4,-6,side*8,-6,side*8,5,side*4,5];
        line(ctx,paper,bracket,4.5);line(ctx,color,bracket,2.5);
      }
      ctx.restore();
    }
  }
  function lockworks(ctx,hole,level,motion,scale,contacts,labels) {
    if(hole.causeway) soundingStones(ctx,hole.causeway.lanes,level,scale,contacts,labels);
    if(hole.shallow) {
      const s=hole.shallow;
      soundingPlate(ctx,s.x+s.w/2,s.y-5,-1,'One skip',scale,false,contacts,labels);
    }
    if(hole.crossCurrent) bellCurrent(ctx,hole,level);
    if(hole.race) millrace(ctx,hole.race,level);
    if(hole.hoist) hoistWorks(ctx,hole,level);
    if (hole.islet) tidalIslet(ctx,hole.islet,level);
    if (hole.sandbar) {
      const s = hole.sandbar;
      if (level < 1) {
        ctx.save(); ctx.globalAlpha = 1-level; sandy(ctx,s); ctx.restore();
      }
      if (level > 0) {
        ctx.save(); ctx.globalAlpha=level;
        wash(ctx,rects([s]),'#c4d7ad34');
        line(ctx,'#b3d4b093',[s.x,s.y+s.h,s.x+s.w,s.y+s.h],1,[5,5]);
        ctx.restore();
      }
    }
    if(hole.deck) movingCraft(ctx,hole,level);
    if(motion) deckForecast(ctx,hole,motion,scale,labels);
    if(hole.beam) headstock(ctx,hole);
    if(hole.paddle) dockLever(ctx,hole.paddle,level);
    if (Number.isFinite(hole.passageX)) {
      const x=hole.passageX;
      const lanes=hole.land.filter(r=>r.kind==='quay' && r.x<x && r.x+r.w>x);
      if(hole.sandbar && level<.5) lanes.push(hole.sandbar);
      for(const lane of lanes){
        const top=lane.y+5,bottom=lane.y+lane.h-5,mid=(top+bottom)/2;
        line(ctx,'#304d42',[x,top,x,bottom],2,[3,4]);
        for(const y of [top,bottom]){
          oval(ctx,x,y,4,2.6,'#e8c676',ink,1.2);
          line(ctx,cream,[x-1.3,y-.5,x+1.3,y-.5],1);
        }
        // Inlaid arrows indicate the eastbound crossing without suggesting a rail.
        line(ctx,'#f3e5b6',[x+4,mid-3,x+8,mid,x+4,mid+3],3);
        line(ctx,ink,[x+4,mid-3,x+8,mid,x+4,mid+3],1.5);
      }
    }
  }
  function pin(ctx,cup,id,open) {
    const {x,y}=cup;
    const wave=Math.sin(clock*4)*2.1;
    ctx.save();
    ctx.translate(x,y);
    halo(ctx,2,2,13,7,'#1838086c');
    oval(ctx,0,0,8.5,5.8,open?'#072719':'#fdaf27',open?'#fffde3':'#93522b',1.6);
    if(!open){
      oval(ctx,0,-.7,7.9,4.25,'#ffcf53','#724017',1.1);
      line(ctx,'#ffed8e',[-6,0,1,-2,6,-1],1.55);
      for(const k of [-5,5])oval(ctx,k,.6,1.06,.84,'#945312');
    }
    line(ctx,'#2838205c',[0,0,25,12],2.4);
    line(ctx,'#302e29',[0,-1,0,-38],3.2);
    line(ctx,'#fff8df',[-.66,-2,-.66,-38],1.4);
    for(let j=0;j<3;j++)line(ctx,'#b92d21',[-.45,-5-j*6,-.45,-7.5-j*6],1.8);
    const corners=[0,-37,10,-39,20,-37,27,-37+wave,24,-21+wave,18,-21,8,-23,0,-21];
    const colour=ctx.createLinearGradient(0,-29,26,-29);
    for(const [stop,ink] of [[0,'#c71417'],[.31,'#ff5032'],[.68,'#e6121b'],[1,'#af0b11']])
      colour.addColorStop(stop,ink);
    polygon(ctx,colour,corners,'#55181b',1.4);
    line(ctx,'#ffc18e',[1,-36,10,-38,21,-36,26,-36+wave],1.04);
    ctx.fillStyle='#fffcee';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='900 11px Outfit, system-ui';ctx.fillText(String(id),11,-29);
    oval(ctx,0,-39.2,2.56,2.56,'#f8af20','#803626',.79);
    oval(ctx,-.7,-40,.94,.93,'#fff5b2');
    ctx.restore();
  }
  function stamp(ctx,p,earned) {
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.15);
    halo(ctx,2,3,14,10,'#44380d63');
    if(!earned)halo(ctx,0,0,16+Math.cos(clock*4)*2,16+Math.cos(clock*4)*2,'#fff99688');
    const outer=earned?'#276842':'#833908';
    const points=[];
    for(let i=0;i<8;i++){
      const a=TAU*i/8+TAU/16;points.push(Math.cos(a)*10,Math.sin(a)*10);
    }
    ctx.translate(0,2);polygon(ctx,outer,points,outer,1.6);ctx.translate(0,-2);
    const metal=ctx.createLinearGradient(-4,-9,4,9);
    for(const [t,s] of [[0,'#fff2aa'],[.4,'#ffdc55'],[.71,'#f39815'],[1,'#ffdb38']])
      metal.addColorStop(t,s);
    polygon(ctx,earned?'#b5e68a':metal,points,outer,1.4);
    oval(ctx,0,0,7.3,7.3,null,earned?'#2e774c':'#fffdbe',1);
    if(earned)line(ctx,'#225935',[-4,0,-1,3,4,-4],2.2);
    else {
      polygon(ctx,'#a3490d',[0,-6,1.7,-1.6,5.4,0,1.4,1.7,0,6,-1.6,1.5,-5.8,0,-1.4,-1.6]);
      const shine=Math.sin(clock*3)*.5+.5;
      ctx.globalAlpha=shine;
      line(ctx,'#fff9de',[-10,-5,-4,-5],1.6);
      line(ctx,'#fff9de',[-7,-9,-7,-1],1.6);
    }
    ctx.restore();
  }
  function bankTarget(ctx,point,state,scale,label,wheel) {
    // Pin the bell above the rail. The small ring stays on the actual contact,
    // including a strike against either end of the rail.
    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.scale(scale,scale);
    const top = Math.max(-40, 16-point.y/scale);
    polygon(ctx,ink,[-6,top+9,0,-5,6,top+9],cream,1.4);
    if (Math.hypot(point.x-state.x,point.y-state.y)<10*scale) {
      // A ball resting against the rail can cover a first-tick contact dot.
      oval(ctx,0,0,10,10,null,ink,4);
      oval(ctx,0,0,10,10,null,'#ffce62',2);
    } else {
      oval(ctx,0,0,6,6,ink,cream,1.6);
      oval(ctx,0,0,3,3,'#ffce62');
    }
    ctx.translate(0,top);
    if (label) {
      // The sea to the right stays clear even at the east end of this rail.
      ctx.font='700 16px Outfit, system-ui';
      const end=ctx.measureText(label).width+26;
      polygon(ctx,ink,[6,-12,end-4,-12,end,-8,end,8,end-4,12,6,12],cream,1.5);
      ctx.textAlign='left';
      ctx.textBaseline='middle';
      ctx.fillStyle='#fff5d9';
      ctx.fillText(label,18,.7);
    }
    oval(ctx,0,0,14,14,ink,ink,2);
    oval(ctx,0,0,13,13,null,cream,1.6);
    if(wheel) {
      for(let i=0;i<4;i++) {
        line(ctx,cream,[-10,0,10,0],1.55);
        ctx.rotate(Math.PI/4);
      }
      oval(ctx,0,0,7.7,7.7,null,'#ffce62',2);
      oval(ctx,0,0,3,3,'#ffce62',ink,1);
      ctx.restore();
      return;
    }
    oval(ctx,0,7,2,2,cream);
    polygon(ctx,'#ffce62',[-7,4,-5,1,-4,-4,-2,-6,2,-6,4,-4,5,1,7,4]);
    line(ctx,cream,[0,-8,0,-6],2);
    line(ctx,cream,[-6,4,6,4],1.6);
    for (const side of [-1,1]) line(ctx,cream,[7*side,-6,9*side,-3,9*side,0],1.6);
    ctx.restore();
  }
  function aim(ctx,hole,state,view,scale) {
    const {guide,bankContact,touchdown}=view;
    if(!guide?.length)return;
    const lines=[];
    for(const p of guide) lines.push(p.x,p.y-(p.z||0));
    const target=bankContact||touchdown;
    if(target)lines.push(target.x,target.y-(target.z||0));
    if(lines.length<4)return;
    ctx.save();
    const unit = Math.min(1.68,scale);
    // Project the airborne part of the real trajectory. Its quiet shadow
    // is the straight line underneath, especially useful over a raised lip.
    if(touchdown && view.club==='chip' && view.power>25) {
      line(ctx,'#1937386b',[state.x,state.y,touchdown.x,touchdown.y],2*unit,[1*unit,4*unit]);
    }
    const track=bankContact?'#142b27':'#122c2bc4';
    line(ctx,track,lines,3.8*unit);
    ctx.lineDashOffset=-clock*13*unit;
    line(ctx,'#fff3c0',lines,2.1*unit,[5.3*unit,5.8*unit]);
    ctx.restore();
    if(bankContact) bankTarget(ctx,bankContact,state,scale,view.bankLabel,hole.wheel);
    else if(!touchdown) {
      const n=lines.length;
      oval(ctx,lines[n-2],lines[n-1],3.4*unit,3.4*unit,'#f7e6a6',ink,1.3*unit);
    }
  }
  function shotTrail(ctx, samples, scale, opacity) {
    if (!samples || samples.length < 2) return;
    ctx.save();
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i-1], b = samples[i];
      // A penalty drop starts a new lie. Leave daylight across that jump.
      const step = Math.hypot(b.x-a.x,b.y-a.y);
      if (step < .12 || step > 18) continue;
      const strength = i / (samples.length-1);
      const flight = (a.z || 0) + (b.z || 0) > 1;
      const segment = [a.x,a.y-(a.z || 0),b.x,b.y-(b.z || 0)];
      const weight = (.55 + 1.7 * strength) * scale;
      ctx.globalAlpha = opacity * strength * (flight ? .76 : .52);
      line(ctx, '#284a46', segment, weight + 1.25 * scale);
      line(ctx, flight ? '#fff5cc' : '#ead393', segment, weight);
    }
    ctx.restore();
  }

  function impactMark(ctx, impact, scale) {
    const life = impact.age / impactFrames;
    if (life < 0 || life >= 1) return;
    const {kind} = impact;
    ctx.save();
    ctx.translate(impact.x,impact.y-(impact.z||0));
    ctx.scale(scale,scale);
    ctx.globalAlpha = Math.min(1,(1-life)*1.8);
    const radius = 5 + Math.sqrt(life)*15;
    if (kind === 'splash') {
      // The ball punches a dark hollow, then the walls fall into two widening
      // rings. A successful shallow skip only leaves the small surface kiss.
      const wake = 7 + Math.sqrt(life)*20;
      oval(ctx,0,0,wake,wake*.42,null,'#244f53',3);
      oval(ctx,0,0,wake,wake*.42,null,'#edf3d9',1.7);
      const hollow = 8 * (1-life) + 1;
      oval(ctx,0,0,hollow,hollow*.45,'#244f53','#bfdcc2',1.5);
      const crown = Math.max(0,1-impact.age/16);
      if (crown > 0) {
        const rim = 6 + (1-crown)*11;
        const height = (10+13*Math.sin(Math.PI*crown))*crown;
        polygon(ctx,'#b7dfcc',[-rim,0,-rim-3,-height*.8,-rim*.52,-height*.37,
          -rim*.36,-height,0,-height*.33,rim*.44,-height*1.09,rim*.6,-height*.34,
          rim+3,-height*.72,rim,0,rim*.44,2,-rim*.45,2],'#2b5958',1.1);
        line(ctx,'#fff5d9',[-rim-3,-height*.8,-rim*.52,-height*.37,-rim*.36,-height,
          0,-height*.33,rim*.44,-height*1.09,rim*.6,-height*.34,rim+3,-height*.72],1.4);
      }
    } else if (['water','shallow','skipBounce','current','race'].includes(kind)) {
      oval(ctx,0,0,radius,radius*.45,null,'#285650',3.2);
      oval(ctx,0,0,radius,radius*.45,null,'#f0eed1',1.6);
      for (const side of [-1,1]) {
        const spray = -6 - Math.sin(life*Math.PI)*10 + life*8;
        oval(ctx,side*(radius*.62+1),spray,1.4,2.3,'#fff9df','#3d665f',.7);
      }
    } else {
      const soft = kind==='turf' || kind==='sand';
      const color = kind==='turf' ? '#668346' : kind==='sand' ? '#eac780' :
        kind==='deck' ? '#d5a867' : '#ffdf91';
      const hop = Math.sin(life * Math.PI);
      for (const [dx,dy] of [[-1,-.36],[-.45,-.95],[.48,-.8],[.96,-.35]]) {
        const x = dx * radius, y = dy * (8 + 8*hop) + (soft ? life*5 : 0);
        if (soft) {
          polygon(ctx,color,[x-2,y,x+dx*2,y-2.7,x+2,y+1],ink,.75);
        } else {
          const spark = [x,y,x+dx*4,y+dy*4];
          line(ctx,ink,spark,3.4);
          line(ctx,color,spark,1.8);
        }
      }
    }
    ctx.restore();
  }

  function contactCross(ctx, point, obstacles, scale) {
    // Keep all four corners centred on the physical contact. Moving the cross
    // across the edge of a narrow green would indicate the wrong surface.
    const nearSymbol = obstacles.some(p => p && Math.hypot(point.x-p.x, point.y-p.y) < 23*scale);
    const inner = nearSymbol ? 4.8*scale : 0;
    const outer = (nearSymbol ? 9.4 : 4.8)*scale;
    for (const dx of [-1,1]) {
      for (const dy of [-1,1]) {
        const stroke = [point.x+dx*inner,point.y+dy*inner,point.x+dx*outer,point.y+dy*outer];
        line(ctx,'#fff1ca',stroke,4.2*scale);
        line(ctx,'#8e3927',stroke,2.1*scale);
      }
    }
  }

  function golfBall(ctx,ball,scale) {
    const z=ball.z||0;
    const ground = Math.max(.22,1-z*.009);
    ctx.save();ctx.globalAlpha=ground;
    oval(ctx,ball.x+1.3,ball.y+2,(6.3+z*.018)*scale,3.5*scale,'#21392eb3');
    ctx.restore();
    const y=ball.y-z;
    const sphere=ctx.createRadialGradient(ball.x-1.7*scale,y-2.2*scale,.3,ball.x,y,5.4*scale);
    sphere.addColorStop(0,'#fffff4');sphere.addColorStop(.6,'#fffadf');sphere.addColorStop(1,'#acc3a9');
    oval(ctx,ball.x,y,5.3*scale,5.3*scale,sphere,'#334d3c',1.3*scale);
  }

  function touchdownMark(ctx,point,chartWidth) {
    // Keep a visible open centre for a stamp or cup at the landing coordinates.
    const radius=Math.max(13,7*W/chartWidth);
    const width=Math.max(2,1.2*W/chartWidth);
    ctx.save(); ctx.translate(point.x,point.y);
    oval(ctx,0,0,radius,radius*.78,null,'#273e42',width*2);
    ctx.setLineDash([radius*.46,radius*.34]);
    oval(ctx,0,0,radius,radius*.78,null,'#fff4ce',width);
    ctx.restore();
  }

  function chartExit(start,x,y) {
    if(x>=0 && x<=W && y>=0 && y<=H) return null;
    // Point to the edge the shot crosses, even when it leaves at a corner.
    const dx=x-start.x, dy=y-start.y;
    const tx=dx>0?(W-start.x)/dx:dx<0?-start.x/dx:Infinity;
    const ty=dy>0?(H-start.y)/dy:dy<0?-start.y/dy:Infinity;
    const t=Math.min(tx,ty), distance=Math.hypot(dx,dy);
    return {x:start.x+t*dx,y:start.y+t*dy,ux:dx/distance,uy:dy/distance};
  }

  function exitArrow(ctx,exit,scale,fill='#224d49') {
    const margin=3*scale, {ux,uy}=exit;
    const x=Math.max(margin,Math.min(W-margin,exit.x)),y=Math.max(margin,Math.min(H-margin,exit.y));
    const bx=x-8*scale*ux,by=y-8*scale*uy;
    polygon(ctx,fill,[x,y,bx-4*scale*uy,by+4*scale*ux,
      bx+4*scale*uy,by-4*scale*ux],'#fff4ce',1.5*scale);
    return [bx,by];
  }

  function carryYardage(ctx,view,state,hole,cup,scale,labels) {
    const hit=view.touchdown;
    const hitY=hit.kind==='beam' ? hit.y-(hit.z??hole.beam.height) : hit.y;
    const exit=chartExit(state,hit.x,hitY);
    const x=exit?.x??hit.x, y=exit?.y??hitY;
    ctx.save();
    ctx.font='700 '+14*scale+'px Outfit, system-ui';
    const text=exit ? view.carryLabel+' · off chart' : 'Carry '+view.carryLabel;
    // On the flats a chip can touch turf and splash within the same marker.
    // Keep both contacts at their real positions and name the outcome at the landing.
    const waterNote=view.club==='chip' && (hole.causeway || hole.shallow) && view.landingSplash
      ? (hit.kind==='splash' ? 'Direct splash' : 'Rolls into water') : '';
    const shallow=hole.shallow;
    // Eastward chips from the west bank can keep one line of sight across the
    // cut. Reserve the water above its sign so a changing forecast stays there.
    const acrossCut=!exit && hole.doglegGate && shallow && view.club==='chip' && state.x<shallow.x &&
      Math.abs(state.y-shallow.y-shallow.h/2)<=shallow.h*.2 && Math.cos(view.angle*Math.PI/180)>.976;
    const w=Math.max(ctx.measureText(text).width,ctx.measureText(acrossCut?'Rolls into water':waterNote).width)+12*scale;
    const h=(waterNote?37:20)*scale, margin=3*scale;
    const clearance=19*scale;
    const obstacles=labels.concat(hole.rails, {x:cup.x-8,y:cup.y-34,w:28,h:42});
    if(hole.doglegGate) {
      const gate=hole.doglegGate;
      // The painted pole above the gate reaches 27 units beyond its playable bounds.
      obstacles.push({x:gate.x,y:gate.y-32,w:gate.w,h:gate.h+37});
    }
    for(const point of [state,hole.stamp,hole.paddle,view.lastContact,view.waterLanding,view.landingSplash,
      view.deckMotion?.to, ...(view.rollout?.points || [])]) {
      if(point) obstacles.push({x:point.x-11*scale,y:point.y-11*scale,w:22*scale,h:22*scale});
    }
    if(hole.slope) {
      const s=hole.slope, a=Math.atan2(s.dy,s.dx);
      for(const [sx,sy] of duneArrows) {
        const cx=s.x+s.w/2+sx*s.w*Math.cos(a)-sy*s.h*Math.sin(a);
        const cy=s.y+s.h/2+sx*s.w*Math.sin(a)+sy*s.h*Math.cos(a);
        obstacles.push({x:cx-12,y:cy-7,w:24,h:14});
      }
    }
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
    let best, cost=Infinity;
    if(acrossCut) {
      const top=shallow.y-Math.max(66,16+22*scale)-37*scale;
      const box={x:clamp(x-w/2,margin,W-w-margin),y:top,w,h};
      const endX=clamp(x,box.x,box.x+w), endY=box.y+h;
      best={box,endX,endY,length:Math.hypot(endX-x,endY-y)};
    }
    // Prefer a short leader perpendicular to the usual east-west shot line.
    // Keep the printed range clear of marks that describe what follows contact.
    else for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1]]) {
      const box={x:clamp(x+dx*(clearance+w/2)-w/2,margin,W-w-margin),
        y:clamp(y+dy*(clearance+h/2)-h/2,margin,H-h-margin),w,h};
      const endX=clamp(x,box.x,box.x+w), endY=clamp(y,box.y,box.y+h);
      const length=Math.hypot(endX-x,endY-y);
      const overlaps=obstacles.filter(r=>overlap(box,r)).length;
      const alignment=exit ? (exit.ux*(endX-x)+exit.uy*(endY-y))/(length||1) : 0;
      const score=overlaps*1000+(length<clearance-.1?300:0)+alignment*clearance+
        (hole.slope && overlap(box,hole.slope)?8:0)+length;
      if(score<cost) {best={box,endX,endY,length};cost=score;}
    }
    const {box,endX,endY,length}=best;
    const ux=(endX-x)/(length||1), uy=(endY-y)/(length||1);
    const ring=Math.min(length,hit.kind==='beam'?8*scale:Math.max(13,9*scale));
    let leader=[x+ux*ring,y+uy*ring,endX,endY];
    if(exit) leader=[...exitArrow(ctx,exit,scale),endX,endY];
    const panel=waterNote?'#9b290f':'#003b39';
    const clearSign=acrossCut && labels.length;
    if(clearSign) {
      // The leader can pass behind the painted shoal plaque as the ball's
      // projected landing moves, leaving both the face and the contact clear.
      ctx.save();
      const mask=new Path2D();
      mask.rect(0,0,W,H);
      for(const label of labels) {
        const gap=2*scale;
        mask.rect(label.x-gap,label.y-gap,label.w+2*gap,label.h+2*gap);
      }
      ctx.clip(mask,'evenodd');
    }
    line(ctx,'#fff4ce',leader,3.8*scale);line(ctx,panel,leader,1.8*scale);
    if(clearSign) ctx.restore();
    ctx.beginPath();ctx.roundRect(box.x,box.y,w,h,6*scale);
    ctx.strokeStyle='#2c241692';ctx.lineWidth=3.47*scale;ctx.stroke();
    const enamel=ctx.createLinearGradient(0,box.y,0,box.y+h);
    enamel.addColorStop(0,waterNote?'#de5a23':'#03675b');enamel.addColorStop(.72,panel);
    ctx.fillStyle=enamel;ctx.fill();
    ctx.strokeStyle='#ffedbc';ctx.lineWidth=1.49*scale;ctx.stroke();
    ctx.fillStyle='#fff5d9';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,box.x+w/2,box.y+10.7*scale);
    if(waterNote) ctx.fillText(waterNote,box.x+w/2,box.y+27*scale);
    ctx.restore();
  }

  function wetForecast(ctx,point,scale) {
    ctx.save();ctx.translate(point.x,point.y);ctx.scale(scale,scale);
    const splash=[-6,-4,-2.5,-1,0,-6,2.5,-1,6,-4];
    line(ctx,'#fff1c9',splash,4.5);line(ctx,'#923d29',splash,2);
    oval(ctx,0,0,2.2,1.6,'#923d29','#fff1c9',1);
    ctx.restore();
  }

  function skipForecast(ctx,bounce,landing,scale,stamp,cup) {
    // The dotted line is the second flight's plan view. A carried shot can
    // still roll off the bank, so keep its landing separate from a later splash.
    const dx=landing.x-bounce.x,dy=landing.y-bounce.y,length=Math.hypot(dx,dy);
    const gap=9*scale;
    if(length>gap*2) {
      const route=[bounce.x+dx*gap/length,bounce.y+dy*gap/length,
        landing.x-dx*gap/length,landing.y-dy*gap/length];
      line(ctx,'#fff3cd',route,3.7*scale);
      line(ctx,'#27565a',route,2*scale,[3*scale,3*scale]);
    }
    skipLanding(ctx,landing,scale,stamp,cup);
  }

  function skipLanding(ctx,landing,scale,stamp,cup) {
    if(landing.kind==='splash') {
      wetForecast(ctx,landing,scale);
    } else {
      ctx.save();ctx.translate(landing.x,landing.y);ctx.scale(scale,scale);
      // A full-power skip can touch down on the stamp itself. Keep the
      // diamond outside the brass seal while both remain centred on the lie.
      const onSymbol=[stamp,cup].some(p=>p && Math.hypot(p.x-landing.x,p.y-landing.y)<15);
      const radius=onSymbol ? Math.max(8,18/scale) : 6;
      const diamond=[0,-radius,radius+1,0,0,radius,-radius-1,0,0,-radius];
      line(ctx,'#fff3cd',diamond,4.4);line(ctx,'#24564e',diamond,2.2);
      if(!onSymbol) oval(ctx,0,0,1.7,1.7,'#24564e','#fff3cd',.9);
      ctx.restore();
    }
  }

  function beamForecast(ctx,point,height,scale) {
    const top=point.y-(point.z??height);
    line(ctx,'#492f29',[point.x,point.y,point.x,top],3.3*scale);
    line(ctx,'#ffe1a6',[point.x,point.y,point.x,top],1.5*scale,[3.5*scale,2.5*scale]);
    ctx.save();ctx.translate(point.x,top);ctx.scale(scale,scale);
    polygon(ctx,'#ad4a32',[-6,-4,-2,-2,0,-7,2,-2,6,-4,4,0,7,3,2,3,0,6,-2,3,-7,3,-4,0],'#fff1c9',1.8);
    ctx.restore();
  }

  function groundForecast(ctx,rollout,scale) {
    const samples=rollout.points, end=samples[samples.length-1];
    const wet=rollout.endKind==='splash';
    const color=wet?'#923d29':'#204e4a';
    if(samples.length>1) {
      const track=[];
      for(const point of samples) track.push(point.x,point.y);
      line(ctx,'#fff1c9',track,4.5*scale);
      line(ctx,color,track,2.3*scale);
    }
    if(wet) {
      wetForecast(ctx,end,scale);
      return;
    }
    ctx.save();ctx.translate(end.x,end.y);ctx.scale(scale,scale);
    if(rollout.distance<8*scale) {
      // A checked chip can run less than one device pixel. Keep its stop
      // inside the landing ring, without inventing a visible travel distance.
      oval(ctx,0,0,3.15,3.15,color,'#fff1c9',1.55);
    } else {
      const previous=samples[samples.length-2];
      ctx.rotate(Math.atan2(end.y-previous.y,end.x-previous.x));
      const arrow=[-5,-3.6,0,0,-5,3.6];
      line(ctx,'#fff1c9',arrow,4.2);line(ctx,color,arrow,2.4);
    }
    ctx.restore();
  }
  TL.draw = function draw(canvas,hole,state,view) {
    const box = canvas.getBoundingClientRect();
    if(box.width<1||box.height<1)return;
    const ratio = Math.min(window.devicePixelRatio||1,2);
    const width = Math.max(1,Math.round(box.width*ratio));
    const height = Math.max(1,Math.round(box.height*ratio));
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;canvas.height=height;
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(width/W,0,0,height/H,0,0);
    ctx.lineJoin='round';ctx.lineCap='round';
    voyage(ctx,hole,state,view,canvas);
    const level=Number.isFinite(view.level)?view.level:state.level;
    const markScale=Math.max(1,Math.min(2.4,.78*W/Math.max(1,box.width)));
    const ball = view.ball || state;
    const splash = view.moving && view.impact?.kind === 'splash' &&
      Math.hypot(ball.x-view.impact.x,ball.y-view.impact.y) <= 3 ? view.impact : null;
    const labels=[];
    if(hole.island==='Homecoming Narrows') narrowsWorks(ctx,hole,state,view.ball,labels);
    const visibleImpact=view.impact?.age<impactFrames ? view.impact : null;
    lockworks(ctx,hole,level,!view.moving && !state.holed && view.deckMotion,markScale,
      [view.touchdown,view.waterLanding,view.landingSplash,view.flightTarget,visibleImpact,view.lastContact,state],labels);
    const cup=TL.Links.cupAt ? TL.Links.cupAt(hole,level) : hole.cup;
    const driver=player(ctx,state,view,markScale,cup)||'idle';
    if(canvas.dataset.keeper!==driver)canvas.dataset.keeper=driver;
    // Keep the next landing visible until the ball reaches it. The impact
    // animation takes its place at contact, including the second hop of a skip.
    if(view.flightTarget) {
      const target=view.flightTarget;
      const targetY=target.kind==='beam' ? target.y-(target.z??hole.beam.height) : target.y;
      const exit=chartExit(view.afterBounce ? view.impact : state,target.x,targetY);
      ctx.save();
      ctx.globalAlpha=.85;
      if(exit) exitArrow(ctx,exit,markScale);
      else if(view.afterBounce) skipLanding(ctx,target,markScale,hole.stamp,cup);
      else if(target.kind==='beam') beamForecast(ctx,target,hole.beam.height,markScale);
      else {
        touchdownMark(ctx,target,Math.max(1,box.width));
        if(target.kind==='splash') wetForecast(ctx,target,markScale);
      }
      ctx.restore();
    } else if(splash) {
      const exit=chartExit(view.exitFrom || state,splash.x,splash.y);
      if(exit) exitArrow(ctx,exit,markScale,'#923d29');
    }
    if(!view.moving&&!state.holed)aim(ctx,hole,state,view,markScale);
    if(view.touchdown && !view.moving && !state.holed) {
      if(view.carryLabel) carryYardage(ctx,view,state,hole,cup,markScale,labels);
      if(view.touchdown.kind==='beam') beamForecast(ctx,view.touchdown,hole.beam.height,markScale);
      else touchdownMark(ctx,view.touchdown,Math.max(1,box.width));
      if(view.touchdown.kind==='skipBounce' && view.waterLanding) {
        skipForecast(ctx,view.touchdown,view.waterLanding,markScale,hole.stamp,cup);
      }
    }
    if(view.lastContact && !view.moving) contactCross(ctx,view.lastContact,[state,cup,hole.stamp,view.touchdown],markScale);
    if(hole.stamp)stamp(ctx,hole.stamp,state.marked);
    pin(ctx,cup,hole.id,(state.qualified && (!hole.hoist || level===1)) || state.holed);
    if(!view.moving && !state.holed && view.club==='chip' && (hole.slope || hole.spinGreen)) {
      if(view.rollout) groundForecast(ctx,view.rollout,markScale);
      else if(view.landingSplash) wetForecast(ctx,view.landingSplash,markScale);
    }
    if((hole.beam || hole.tipDeck) && view.landingSplash && !view.moving && !state.holed) {
      wetForecast(ctx,view.landingSplash,markScale);
    }
    if((hole.causeway || hole.shallow) && view.landingSplash && view.waterLanding?.kind!=='splash' && !view.moving && !state.holed) {
      wetForecast(ctx,view.landingSplash,markScale);
    }
    if(view.moving) {
      shotTrail(ctx,view.trail,markScale,splash ? Math.max(0,1-splash.age/8) : 1);
      if(view.impact && !splash) impactMark(ctx,view.impact,markScale);
    }
    if(splash) {
      if(splash.age < 6) {
        ctx.save();
        // The near edge of the water occludes the descending lower hemisphere.
        ctx.beginPath();ctx.rect(0,0,W,ball.y+2*markScale);ctx.clip();
        golfBall(ctx,{...ball,z:-splash.age*1.4*markScale},markScale);
        ctx.restore();
      }
      impactMark(ctx,splash,markScale);
    } else if(!state.holed || view.moving) {
      golfBall(ctx,ball,markScale);
      const b=hole.beam;
      if(b && view.moving && ball.level>0 && ball.level<1 && ball.x>=b.x-6*markScale &&
          ball.x<=b.x+b.w+6*markScale && ball.y<=b.y+b.h && ball.y>=b.y-b.height-6*markScale) {
        // Let the housing pass in front of the ball. The short dashed rim
        // keeps its position legible while the keeper follows it underneath.
        ctx.save();ctx.beginPath();ctx.arc(ball.x,ball.y,6.5*markScale,0,TAU);ctx.clip();
        ctx.globalAlpha=.52;overheadTimbers(ctx,b);ctx.restore();
        ctx.save();ctx.setLineDash([3.5*markScale,3.5*markScale]);
        oval(ctx,ball.x,ball.y,5.6*markScale,5.6*markScale,null,'#314e45',2.7*markScale);
        oval(ctx,ball.x,ball.y,5.6*markScale,5.6*markScale,null,'#fff3c9',1.3*markScale);
        ctx.restore();
      }
    }
  };
})();
