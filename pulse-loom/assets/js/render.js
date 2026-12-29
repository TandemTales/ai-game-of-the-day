// Four strings seen from the foot of the loom. The same projection is used
// for brass, jewels, travel time, rotation boundaries and pointer input.
(function (PL) {
  'use strict';
  const R = PL.Render = {}, L = PL.Logic, TAU = 2*Math.PI;
  const keys = ['D','F','J','K'];
  const colors = [
    ['#ffbd50','#fff5ab','#f78b29','#66240b','#28130f'],
    ['#ff65a0','#ffe1ef','#e63581','#831541','#300d27'],
    ['#53e7fe','#d6ffff','#1cb8e4','#0b4b80','#061a38'],
    ['#c294ff','#ffe1ff','#a363ff','#512696','#230e43']
  ];
  const clamp = (n,a=0,b=1) => Math.min(b,Math.max(a,n));
  const lerp = (a,b,t) => a+(b-a)*t;
  const stamps = [], beads = [];
  let v, plate, scale = 1;

  function layout(canvas) {
    const w = Math.max(1,canvas.clientWidth), h = Math.max(1,canvas.clientHeight);
    // Static brasswork at native scale. Cap total raster work at large sizes.
    const ratio = Math.min(Math.max(1.16,devicePixelRatio), 2.5, Math.sqrt(1550000/(w*h))) * scale;
    canvas.width = Math.round(w*ratio);
    canvas.height = Math.round(h*ratio);
    const u = Math.min(w/588,h/630);
    const top = Math.min(h*.18, Math.max(.117*h, 46));
    const line = h*.803;
    const stride = (line-top);
    const unit = w*.89/4;
    const far = clamp(.658+(w/h-.9)*.1,.61,.74);
    const lane = q => unit*lerp(far,1,clamp(q));
    const x = (i,q) => w*.5+lane(q)*(i-1.5);
    const y = q => top+q*stride;
    const travel = seconds => {
      const a = seconds/L.APPROACH;
      return a < 0 ? 1-a*1.23 : (1-a)/(1+.23*a);
    };
    const keyY = h*.925;
    const glyph = Math.min(unit*.252, h*.051);
    v = {w,h,u,top,unit,keyY,line,stride,far,x,y,lane,travel,glyph,rx:canvas.width/w,ry:canvas.height/h};
    plate = document.createElement('canvas');
    plate.width = canvas.width; plate.height = canvas.height;
    const g = plate.getContext('2d');
    g.setTransform(v.rx,0,0,v.ry,0,0);
    engrave(g);
    return v;
  }
  R.fit = layout;
  R.view = canvas => v || layout(canvas);
  R.laneAt = function (canvas, clientX, clientY) {
    const b = canvas.getBoundingClientRect();
    const view = R.view(canvas);
    if (!b.width || !b.height) return -1;
    const x = (clientX-b.left)*view.w/b.width, y = (clientY-b.top)*view.h/b.height;
    if (y < view.top*.66 || y >= view.h || x < 0 || x >= view.w) return -1;
    const q = (y-view.top)/view.stride;
    const f = (x-view.w*.5)/view.lane(q)+2;
    return f < -.38 || f > 4.38 ? -1 : clamp(Math.floor(f),0,3);
  };

  function path(g,points,closed=false) {
    g.beginPath();
    for (let i = 0; i < points.length; ++i) {
      const p = points[i];
      if (!i) g.moveTo(...p);
      else if (p.length===4) g.quadraticCurveTo(...p);
      else if (p.length===6) g.bezierCurveTo(...p);
      else g.lineTo(...p);
    }
    if (closed) g.closePath();
  }
  function stroke(g,points,color,width=1) {
    path(g,points);
    g.strokeStyle=color; g.lineWidth=width; g.stroke();
  }
  function polygon(g,points,fill,color,width=1) {
    path(g,points,true);
    g.fillStyle=fill; g.fill();
    if (color) { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
  }
  function disc(g,x,y,r,fill,color,width=1) {
    g.beginPath();
    g.arc(x,y,r,0,TAU);
    if (fill) { g.fillStyle=fill; g.fill(); }
    if (color) { g.strokeStyle=color; g.lineWidth=width; g.stroke(); }
  }
  function linear(g,a,b,c,d,colors) {
    const fill=g.createLinearGradient(a,b,c,d);
    colors.forEach((col,i)=>fill.addColorStop(i/(colors.length-1),col));
    return fill;
  }
  function radial(g,x,y,r,colors) {
    const fill=g.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((col,i)=>fill.addColorStop(i/(colors.length-1),col));
    return fill;
  }
  function star(g,x,y,r,color,wide=.55) {
    polygon(g,[[x,y-r],[x+r*.13,y-r*.2],[x+r*wide,y],[x+r*.13,y+r*.2],
      [x,y+r],[x-r*.13,y+r*.2],[x-r*wide,y],[x-r*.13,y-r*.2]],color);
  }
  function ring(g,x,y,r,color,width) { disc(g,x,y,r,null,color,width); }
  function metal(g,x,y,h) {
    return linear(g,x,y-h,x,y+h,['#ffedd0','#fff19b','#ac611f','#73391c','#f6cb6f','#f4993e','#7b3715']);
  }
  function stone(g,x,y,r,c) {
    disc(g,x,y,r,radial(g,x-r*.32,y-r*.39,r*1.4,[c[1],c[0],c[2],c[3]]),'#fff1ad',r*.17);
    disc(g,x-r*.36,y-r*.42,.19*r,'#fffde2');
  }

  function sign(g,i,r,color) {
    g.save();
    g.scale(r,r);
    if (i===0) {
      star(g,0,0,1,color,.86);
      g.rotate(Math.PI/4);
      star(g,0,0,.62,color,.96);
    } else if (i===1) {
      polygon(g,[[0,-.98],[.74,0],[0,.98],[-.74,0]],color);
      polygon(g,[[0,-.43],[.32,0],[0,.43],[-.32,0]],'#661238');
    } else if (i===2) {
      g.rotate(.54);
      g.fillStyle=color;
      g.beginPath();
      g.moveTo(.42,-.81);
      g.bezierCurveTo(-1.16,-.81,-1.28,1.06,.45,.74);
      g.bezierCurveTo(-.17,.48,-.35,-.35,.42,-.81);
      g.fill();
      star(g,.46,-.17,.4,color,.8);
    } else {
      for(let j=0;j<4;j++){
        g.rotate(TAU/4);
        polygon(g,[[0,-.07],[-.4,-.64,0,-1],[.4,-.64,0,-.07]],color);
      }
      disc(g,0,0,.17,color);
    }
    g.restore();
  }
  function jewel(index) {
    // Faceted enamel in a stepped brass bezel. The same silhouette appears
    // in a smaller setting above the key pad at the foot of the string.
    const canvas=document.createElement('canvas');
    canvas.width=420; canvas.height=264;
    const g=canvas.getContext('2d'), c=colors[index];
    g.translate(210,132);
    g.lineJoin='round';
    disc(g,0,0,128,radial(g,0,0,128,[c[0]+'ad',c[0]+'62',c[2]+'00']));
    const gilt=metal(g,0,0,72);
    const tip = index===1 ? 166 : 160;
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      const edge=[[25,-40],[tip-48,-36],[tip,-4],[tip,7],[tip-48,41],[25,44]];
      polygon(g,edge,gilt,'#221025',9);
      polygon(g,edge,gilt,'#ffeeb4',4);
      polygon(g,[[48,-30],[tip-50,-28],[tip-10,1],[tip-50,30],[48,32]],
        linear(g,0,-30,0,30,[c[0],c[2],c[3]]),c[1],3);
      polygon(g,[[tip-52,-27],[tip-12,1],[tip-49,30],[tip-75,0]],c[0]+'77');
      polygon(g,[[56,-30],[tip-50,-30],[tip-13,0],[tip-74,-6],[56,-11]],'#ffffff8c');
      stroke(g,[[65,1],[tip-37,1]],'#fff4d9',5);
      star(g,tip-48,1,18,'#fff8c8',.72);
      g.restore();
    }
    const sides=[12,4,8,6][index];
    const facet=(i,sz)=>{
      const a=i*TAU/sides;
      return [Math.sin(a)*sz,-Math.cos(a)*sz];
    };
    const cut=(sz,col,stroke,w)=>polygon(g,Array.from({length:sides},(_,i)=>facet(i,sz)),col,stroke,w);
    cut(83,'#100f23','#150d25',9);
    cut(78,gilt,'#ffe5ac',5);
    cut(66,c[2],c[3],4);
    for (let i=0;i<sides;i++) {
      polygon(g,[facet(i,63),facet(i+1,63),[0,0]],i%2?c[1]:c[0]);
      polygon(g,[facet(i,63),facet(i+.5,42),[0,0]],i%2?c[0]:c[2]);
    }
    cut(sides===4?50:47,radial(g,0,-23,74,[c[3],c[4],c[3]]),c[1],3.6);
    sign(g,index,sides===4?34:38,'#fffce7');
    star(g,...facet(sides===4?0:-1,71),19,'white');
    const bead=document.createElement('canvas');
    bead.width=bead.height=132;
    const b=bead.getContext('2d');
    disc(b,66,66,66,radial(b,66,66,66,['#ffffff',c[1]+'d0',c[0]+'73',c[2]+'40',c[2]+'00']));
    beads[index]=bead;
    stamps[index]=canvas;
  }
  colors.forEach((_,i)=>jewel(i));

  function rosette(g,cx,cy,r) {
    g.save();
    g.translate(cx,cy); g.scale(r,r);
    g.lineJoin='round';
    const gold=metal(g,0,0,1);
    disc(g,0,0,1.16,'#100c24',gold,.12);
    ring(g,0,0,.97,'#f1be65',.05);
    for(let i=0;i<10;i++){
      g.rotate(TAU/10);
      polygon(g,[[0,.24],[-.14,.61],[0,.93],[.14,.61]],gold);
      disc(g,0,1.05,.054,'#fff4c6');
    }
    stone(g,0,0,.31,colors[0]);
    g.restore();
  }

  function engrave(g) {
    const {w,h,u,top,line,x,y,unit,lane,glyph,keyY}=v;
    g.lineJoin='round'; g.lineCap='round';
    const gold=metal(g,0,top-4*u,14*u), copper='#af7142';
    function plane(l,r,start=top,end=line) {
      return [[x(l,0),start],[x(r,0),start],[x(r,1),end],[x(l,1),end]];
    }
    const bottom=keyY+glyph*1.21;
    // Lacquered key bed and deeply shaded central silk.
    polygon(g,plane(-.5,3.5),linear(g,0,top,0,line,['#130e23f7','#110b27ed','#12112eeb','#120d24f0','#180f2af6']),'#301c32',9*u);
    for(let i=0;i<4;i++){
      const [a,b]=[x(i,0),x(i,1)];
      polygon(g,plane(i-.5,i+.5), i%2 ? '#715aa20f' : '#debdcd06');
      for(const j of [-1,1]){
        stroke(g,[[a+lane(0)*.429*j,top],[b+unit*.429*j,line]],'#f6d3ba29',u);
        for(let s=0;s<4;s++) {
          const t=s*.25, t1=t+.125, t2=t+.25;
          stroke(g,[[x(i+j*.43,t),y(t)],[x(i+j*.16,t1),y(t1),x(i+j*.43,t2),y(t2)]],'#bb90bf22',.94*u);
          star(g,x(i+j*.295,t1),y(t1),5.5*u,'#dcbfa844');
        }
      }
      for(let j=1;j<55;j++){
        const q=((j*.618+i*.341)%1);
        const xx=x(i+.392*Math.sin(j*31.4+i*711+j*j*3),q);
        const yy=y(q);
        if (j%9===0) star(g,xx,yy,3.9*u,'#dfdcff54');
        else disc(g,xx,yy,(.3+j%5*.22)*u,'#ffe5ee6b');
      }
    }
    // Dividers, inlaid brass and the curled guards on either side.
    for(let i=0;i<5;i++){
      const a=x(i-.5,0), b=x(i-.5,1);
      const rail=[[a,top],[b,line]];
      const outer=i===0||i===4;
      const gilt=linear(g,a,top,b,line,['#c6824f','#ffe1a7','#9f6837','#eea858','#ffefa9']);
      stroke(g,rail,'#160e21',u*(outer?15:6));
      stroke(g,rail,gilt,u*(outer?9:1.2));
      if(!outer)continue;
      const side=i===0?-1:1;
      const bend=(q,d)=>[lerp(a,b,q)+d*side*u,y(q)];
      stroke(g,[bend(0,1),bend(1,1)],'#462331',5*u);
      stroke(g,[bend(0,1),bend(1,1)],gilt,1.45*u);
      stroke(g,[bend(0,9),bend(1,9)],gilt,1.5*u);
      for (const q of [.12,.38,.64,.9]) {
        const d=26-14*q;
        const start=bend(q-.091,8), end=bend(q+.07,7);
        stroke(g,[start,[...bend(q-.04,d),...bend(q+.04,d+6),...end]],gilt,1.66*u);
        stroke(g,[bend(q-.072,2),[...bend(q+.039,d+9),...end]],gilt,1.1*u);
        star(g,...bend(q,4),11*u,'#ffe5ac');
        disc(g,...bend(q,.41*d+8),2.36*u,'#fce5aa');
      }
    }
    const edge=unit*2;
    const a=w*.5-edge,b=w*.5+edge;
    const wood=linear(g,0,line,0,bottom,['#1e0d23','#501e37','#34142f','#180a20','#241124']);
    polygon(g,[[a,line],[b,line],[b,bottom-glyph*.66],[b,bottom,b-glyph,bottom],
      [a+glyph,bottom],[a,bottom,a,bottom-glyph*.66]],wood,metal(g,0,keyY,bottom-keyY),3*u);
    stroke(g,[[a+u*8,line],[a+u*8,bottom-7*u,x(0,1),bottom-7*u],[x(3,1),bottom-7*u],
      [b-8*u,bottom-7*u,b-8*u,line]],'#e3914a95',u*1.2);
    for(let i=0;i<4;i++){
      const cx=x(i,1),r=glyph;
      for(const s of [-1,1]){
        const dx=unit*s*.43;
        stroke(g,[[cx+r*.61*s,keyY-r*.55],[cx+dx*.86,keyY-r*.91,cx+dx*.82,keyY-r*.32,cx+dx,keyY],
          [cx+dx*.75,keyY+r*.17,cx+dx*.76,keyY+r*.82,cx+r*.61*s,keyY+r*.52]],'#b6764d',u*1.34);
        star(g,cx+dx*.79,keyY,r*.18,'#fdd083');
      }
      disc(g,cx,keyY,r*1.15,'#120b21',metal(g,cx,keyY,r),4*u);
      ring(g,cx,keyY,r*1.02,'#ffe1a4',1.35*u);
    }
    // Spool ends and crown.
    const x0=x(-.5,0),x1=x(3.5,0);
    stroke(g,[[x0,top],[x1,top]],'#251426',19*u);
    stroke(g,[[x0,top],[x1,top]],gold,12*u);
    stroke(g,[[x0,top+1.4*u],[x1,top+1.4*u]],'#86461e',2*u);
    for (const side of [-1,1]) {
      const cx=side<0 ? x0 : x1;
      for(const offset of [0,7]){
        stroke(g,[[cx+side*41*u,top+6*u],[cx+side*21*u,top+offset*u,cx+side*19*u,top-32*u,cx,top],
          [cx-side*14*u,top-23*u,cx-side*44*u,top-15*u,cx-side*63*u,top-6*u]],gold,u*1.74);
      }
      star(g,cx+side*43*u,top+6*u,9*u,'#fcdd9b');
      rosette(g,cx,top,u*13.8);
      rosette(g,side<0?a:b,line,u*12.5);
    }
    for(let i=0;i<4;i++){
      const cx=x(i,0);
      disc(g,cx,top,10.3*u,'#160d21',gold,3*u);
    }
  }

  function runThreads(g, section, begin, finish, state, time) {
    if (finish-begin < .0001) return;
    const {u,x,y,top,line,unit}=v;
    for(let i=0;i<4;i++){
      const ca=x(i,begin), cb=x(i,finish), ya=y(begin), yb=y(finish);
      const base=(i+4-section)%4;
      const c=colors[base];
      const age=time-state.flashes[i];
      const bright=clamp(1-age/.36);
      const tension = state.reduced ? 0 : bright * bright * Math.sin(age * 79) * u * 11;
      const pts=[[ca,ya],[ca+tension,lerp(ya,yb,.29),cb-tension,lerp(ya,yb,.68),cb,yb]];
      stroke(g,pts,c[0]+'12',u*10);
      stroke(g,pts,c[0]+'38',u*4);
      stroke(g,pts,c[0]+'b8',Math.max(1,u*1.42));
      if (begin === 0) stone(g,ca,top,6.3*u,c);
      if (finish === 1) {
        const r=unit*.5;
        g.save();
        g.globalAlpha=.26+bright*.5;
        polygon(g,[[x(i-.49,.63),y(.63)],[x(i+.49,.63),y(.63)],[cb+r,line],[cb-r,line]],
          linear(g,cb,y(.63),cb,line,[c[2]+'00',c[0]+'b9']));
        g.restore();
        if (bright) {
          g.save();
          g.globalAlpha = bright;
          stroke(g,pts,c[1],u*2.4);
          if (!state.reduced) {
            const q = Math.max(begin, bright);
            glowAt(g,base,x(i,q),y(q),12*u,1.5);
          }
          g.restore();
        }
      }
    }
  }
  function glowAt(g,i,x,y,r,stretch=1) {
    g.drawImage(beads[i],x-r*stretch,y-r,2*r*stretch,2*r);
  }
  function label(g,text,x,y,fill,size,weight=700,serif=false) {
    g.font=weight+' '+size+'px '+(serif?'Georgia,serif':'Outfit,Arial,sans-serif');
    g.textAlign='center';
    g.textBaseline='middle';
    g.lineJoin='round';
    g.lineWidth=Math.max(1,size*.159);
    g.strokeStyle='#0b061bc9';
    g.strokeText(text,x,y);
    g.fillStyle=fill;
    g.fillText(text,x,y);
  }
  function grid(g,run,time,state) {
    const section=state.section;
    const {u,x,y,travel}=v;
    const beat=time/L.BEAT;
    const next=(section+1)*32;
    const steps=next-beat;
    const ahead = section<3 && !run.practice && steps*L.BEAT < L.APPROACH;
    const change = ahead ? travel(steps*L.BEAT) : 0;
    // Let the new colors descend WITH the first note of the movement.
    // The keys below only change color as that note reaches the line.
    if (ahead) runThreads(g, section+1, 0, change, state, time);
    runThreads(g, section, change, 1, state, time);
    for(let n=Math.ceil(beat); n < Math.min(run.end,beat+L.APPROACH/L.BEAT);n++){
      const q=travel((n-beat)*L.BEAT);
      const bar=n%4===0;
      const left=x(-.5,q), right=x(3.5,q);
      if (bar && n===next && ahead) {
        stroke(g,[[left,y(q)],[right,y(q)]],'#ffc76857',u*2);
        star(g,left,y(q),u*12,'#ffefcc');
        star(g,right,y(q),u*12,'#ffefcc');
      } else {
        stroke(g,[[left,y(q)],[right,y(q)]],bar?'#ffdea239':'#a0d6ff20',bar?1.5*u:u);
        for (const e of [left,right]) disc(g,e,y(q),u*(bar?3.1:1.8),'#fff0bf');
      }
    }
  }
  function keyboard(g,section,time,state,pulse) {
    const {u,x,line,keyY,glyph}=v;
    const a=x(-.5,1),b=x(3.5,1),r=glyph;
    for(let i=0;i<4;i++) {
      const j=(4+i-section)%4,c=colors[j],cx=x(i,1);
      const lit=clamp(1-(time-state.pulses[i])/.185);
      const miss=state.judgeLane===i && (state.judge==='MISS'||state.judge==='OFF BEAT') ? clamp(1-(time-state.judgeAt)/.24) : 0;
      const good=clamp(1-(time-state.flashes[i])/.38);
      const tint=miss ? '#ff705a' : c[0];
      disc(g,cx,keyY,r*.97,c[4]);
      ring(g,cx,keyY,r*.93,tint,u*(2.6+lit*1.1));
      g.save();
      g.globalAlpha=lit;
      disc(g,cx,keyY,r*.91,tint);
      g.restore();
      label(g,keys[i],cx,keyY+u*.8,lit>.53?'#fffef1':c[1],r*.97);
      const lower=keyY-r*1.07;
      stroke(g,[[cx-7*u,line],[cx,lower],[cx+7*u,line]],metal(g,cx,line,r),4*u);
      disc(g,cx,line,u*14,'#1b1022','#ffce71',u*2.23);
      g.save();
      g.globalAlpha = .46 + .22*pulse + .32*good;
      glowAt(g,j,cx,line,30*u,1.22);
      g.restore();
      ring(g,cx,line,u*(15+pulse*3),tint,1.41*u);
    }
    const stripe=[[a,line],[b,line]];
    stroke(g,stripe,'#ffbc3926',14*u);
    stroke(g,stripe,'#ffc15055',8*u);
    stroke(g,stripe,'#fca943',5*u);
    stroke(g,stripe,'#fff6ca',2*u);
    for (let i=0;i<4;i++){
      const j=(4+i-section)%4;
      const cx=x(i,1);
      disc(g,cx,line,10.6*u,colors[j][4],colors[j][0],1.82*u);
      g.save();
      g.translate(cx,line);
      sign(g,j,8*u,colors[j][1]);
      g.restore();
    }
    for(const cx of [a,b]) star(g,cx,line,18*u,'#ffedb0');
  }

  function gem(g,n,time) {
    const {u,travel,y,x,lane,line,top,stride}=v;
    const until=n.time-time;
    if (until>L.APPROACH+.02 || n.status || until < -L.WINDOW-1e-8) return;
    const q=travel(until), cx=x(n.lane,q);
    // Ease into the small forgiving region just below the line. A late
    // jewel remains visible without covering the letter on its key.
    const cy=q<=1 ? y(q) : line+u*28*clamp(-until/L.WINDOW);
    const width=Math.min(lane(q)*.81, stride*.205*(.7+.3*clamp(q)));
    const height=width*264/420;
    const c=colors[n.base];
    const length=Math.min(stride*.21, .83*width);
    const trailStart=Math.max(top,cy-length);
    const tx=x(n.lane,(trailStart-top)/stride);
    const shine=linear(g,cx,trailStart-1,cx,cy,[c[2]+'00',c[2]+'50',c[1]+'f2']);
    if (q<.055) g.globalAlpha=clamp(.35+q*13);
    if (q>1) g.globalAlpha=1-.43*(-until/L.WINDOW);
    const tip=width*.21;
    polygon(g,[[tx-tip*.75,trailStart],[tx+tip*.75,trailStart],[cx+tip,cy],[cx-tip,cy]],shine);
    stroke(g,[[tx,trailStart],[cx,cy]],shine,2.5*u);
    for(const s of [-1,1]){
      const dx=s*tip*.64;
      stroke(g,[[tx+dx*.87,trailStart],[cx+dx,cy]],shine,1.34*u);
    }
    g.drawImage(stamps[n.base],cx-width/2,cy-height/2,width,height);
    g.globalAlpha=1;
  }

  function feedback(g,run,time,state) {
    const {u,x,w,top,line,unit}=v;
    const beat=time/L.BEAT;
    const steps=(state.section+1)*32-beat;
    const next=state.section<3 && !run.practice && steps<=3 && steps>0;
    const intro=run.notes[0].beat-beat;
    const age=time-state.judgeAt;
    const y=top*.366;
    const size=clamp(25*u,14,top*.43);
    const good=state.judge==='GOOD'||state.judge==='PERFECT';
    const color=good?(state.judge==='PERFECT'?'#fff0a3':'#8bf6ff'):'#ff9c93';
    if (next) {
      const span=Math.min(w*.145,85*u);
      label(g,'COLORS  →  '+Math.ceil(steps),w*.5,y,'#ffdfa1',size*.86);
      for (const s of [-1,1]) {
        const cx=w*.5+s*span*1.55;
        colors.forEach((_,i)=>{
          const j=(i+7-state.section)%4;
          stone(g,cx+span*(i-1.5)*.234,y,span*.074,colors[j]);
        });
      }
    } else if (intro > .35 && !run.hits) {
      label(g,'GET READY   '+clamp(Math.ceil(intro),1,4),w*.5,y,'#ffdd97',size*.88);
    } else if (beat>=run.end-.18) {
      label(g,'FINALE',w*.5,y,'#ffedca',size);
    } else if (age<.67) {
      const detail=state.judge==='GOOD' ? (run.lastNote.delta<0?'   ·   EARLY':'   ·   LATE') : '';
      label(g,state.judge+detail,w*.5,y,color,size*(detail ? .78 : 1));
    } else {
      for(let i=0;i<4;i++) {
        const hot = Math.floor(beat)%4===i, cx=w*.5+(i-1.5)*size*1.28;
        if(hot)glowAt(g,0,cx,y,size*.86);
        star(g,cx,y,size*(hot ? .44 : .31),hot?'#fff7c0':'#d19c61',.79);
      }
    }
    if (age>=.48 || age<0 || state.judgeLane<0) return;
    const lane=state.judgeLane, cx=x(lane,1);
    const t=age/.48;
    const base=state.judgeBase;
    const c=colors[base];
    g.save();
    g.globalAlpha=clamp((1-t)*1.7);
    if (next || !good || state.judge==='GOOD') {
      const text=state.judge==='GOOD' ? (run.lastNote.delta<0?'EARLY':'LATE') : state.judge;
      label(g,text,cx,line-47*u-(state.reduced?0:t*12*u),color,clamp(unit*.123,10,21*u+3));
    }
    if (!state.reduced && good) {
      g.globalCompositeOperation='lighter';
      g.globalAlpha=1-t;
      glowAt(g,base,cx,line,(52+t*48)*u,1.65);
      ring(g,cx,line,(16+Math.sqrt(t)*53)*u,c[0],u*(1-t)*4+.1);
      for (let j=0;j<19;j++) {
        const a=j*TAU*.618;
        const spread=u*(7+((j*37)%59+18)*(1-(1-t)**3));
        const px=cx+Math.sin(a)*spread;
        const py=line+Math.cos(a)*spread+u*t*(t*90-112);
        star(g,px,py,u*(3+j%6)*(1-.71*t),j%3?c[0]:c[1],.8);
      }
    }
    g.restore();
  }

  let late=0;
  R.draw = function (canvas, run, time, state, delta) {
    const g=canvas.getContext('2d');
    if (!v) layout(canvas);
    if (state.mode==='playing' && scale>.57) {
      late=delta>33?late+1:Math.max(0,late-.25);
      if (late>24) { scale*=.75; late=0; layout(canvas); }
    }
    const {rx,ry}=v;
    g.setTransform(1,0,0,1,0,0);
    g.clearRect(0,0,canvas.width,canvas.height);
    g.drawImage(plate,0,0);
    g.setTransform(rx,0,0,ry,0,0);
    const pulse=state.reduced ? .32 : Math.exp(-6*(time/L.BEAT-Math.floor(time/L.BEAT)));
    grid(g,run,time,state);
    keyboard(g,state.section,time,state,pulse);
    for (let i=run.cursor; i<run.notes.length; i++) {
      if (run.notes[i].time>time+L.APPROACH+.02) break;
      gem(g,run.notes[i],time);
    }
    feedback(g,run,time,state);
  };
})(window.PL);
