// One animation clock, two render paths. The same frame numbers drive
// Blender, GLTFLoader and the Cycles cells used when GPU rendering is slow.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const gallery=[
    ['sera','Sera','Beacon keeper','Raise mirror'],
    ['abbot','Abbey Sentinel','Tidal Abbey','Swing bell'],
    ['turret','Sun Cannon','Tidal Abbey','Fire cannon'],
    ['diver','Bell Diver','Tidal Abbey','Open lens'],
    ['pod','Seed Mortar','Verdant Aqueduct','Launch seed'],
    ['hart','Root Hart','Verdant Aqueduct','Charge'],
    ['weaver','Glass Weaver','Glass Kiln','Cast glass'],
    ['twin','Star Twin','Night Observatory','Lift veil'],
    ['eclipse','Eclipse Engine','Drowned Crown','Change form'],
    ['ilex','Ilex','Keeper of the sluice','Run'],
    ['nacre','Nacre','Drowned Crown','Welcome'],
    ['cart','Cooling Cart','Glass Kiln','Roll out']
  ];
  const options=new URL(location.href).searchParams;
  const noModels=options.get('classic')==='1';
  const allow3d=!noModels&&options.get('mesh')!=='0'&&/^https?:$/.test(location.protocol);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=2*Math.PI;
  const holder=$('figurine'),flat=$('flat-portrait'),figure=$('collection');
  const paper=flat.getContext('2d');
  const textures={},actors=new Map();
  let renderer,liveFrames,lastPaint=0;
  function prime(id) {
    if (!textures[id]) {
      const image=new Image();
      textures[id]=image;
      image.onload=()=>{dirty=true;};
      image.src='assets/poses/'+id+'.webp';
    }
    return textures[id];
  }
  function strip(p) {
    const {key,turn,frame}=p;
    const image=prime(key);
    if (!image.complete || !image.naturalWidth) return;
    const {rows,tile,keys}=PW.film[key];
    let col=0;
    const idle=frame<50;
    for(let i=1;i<keys.length;i++) {
      if(idle&&keys[i]>=50)break;
      if(Math.abs(frame-keys[i])<Math.abs(frame-keys[col]))col=i;
    }
    const row=((Math.round(turn/tau*rows)%rows)+rows)%rows;
    return [image,col*tile,row*tile,tile,tile];
  }
  function fail() {
    renderer?.leave();
    renderer=undefined;
    liveFrames=undefined;
    dirty=true;
  }

  let turntable;
  function still(cfg,frame) {
    // Keep just the selected enlarged strip decoded. Fetch it only when
    // someone turns a figure or tries its move without a live renderer.
    if (!turntable) {
      turntable=new Image();
      turntable.onload=()=>{dirty=true;};
      turntable.src='assets/poses/'+id+'-turn.webp';
    }
    if (!turntable.complete || !turntable.naturalWidth) return;
    const tile=turntable.naturalWidth/6, keys=cfg.turns||[1,50,54,58];
    let r=0;
    if(id==='eclipse')r=form;
    else if (frame>=50) {
      r=1;
      for(let i=2;i<keys.length;i++){
        if(Math.abs(frame-keys[i])<Math.abs(frame-keys[r]))r=i;
      }
    }
    const col=(Math.round(yaw*12/tau)%12+12)%12;
    return [turntable,col%6*tile,(r*2+Math.floor(col/6))*tile,tile,tile];
  }
  let index=0,yaw=0,pitch=.06,id='sera',drag,dirty=true,last=0;
  let previewTime=-1,form=0,headline='The Drowned Beacons';
  function reset() {
    yaw=PW.film[id].angle;
    pitch=.06;
    dirty=true;
    drag=null;
  }
  function select(i) {
    index=(i+gallery.length)%gallery.length;
    const [key,title,caption,action]=gallery[index];
    id=key;
    turntable=undefined;
    previewTime=-1;
    form=0;
    $('figureTitle').textContent=title;
    $('figureCaption').textContent=caption;
    $('figureMove').textContent=action;
    holder.setAttribute('aria-label','Rotate '+title);
    renderer?.leave();
    holder.style.backgroundImage='url(assets/poses/'+id+'-portrait.webp)';
    figure.dataset.figure=id;
    flat.hidden=true;
    reset();
    prime(id);
  }
  $('previousFigure').onclick=()=>select(index-1);
  $('nextFigure').onclick=()=>select(index+1);
  $('figureMove').onclick=()=>{
    if (id==='eclipse') {
      form=(form+1)%3;
      $('figureCaption').textContent=['Sealed crown','Circuit keys','Final eclipse'][form];
    }
    previewTime=performance.now();
    dirty=true;
  };
  holder.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    e.preventDefault();
    holder.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId};
  };
  holder.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    yaw=drag.yaw+(e.clientX-drag.x)*tau/Math.max(245,holder.clientWidth*1.1);
    pitch=Math.max(-.16,Math.min(1.15,drag.pitch+(e.clientY-drag.y)*.006));
    dirty=true;
  };
  holder.onlostpointercapture=()=>{drag=null;};
  holder.ondblclick=reset;
  holder.onkeydown=e=>{
    if (e.key==='Home')reset();
    else if(e.key==='ArrowLeft')yaw-=Math.PI/8;
    else if(e.key==='ArrowRight')yaw+=Math.PI/8;
    else return;
    e.stopPropagation();e.preventDefault();dirty=true;
  };
  window.addEventListener('resize',()=>{dirty=true;});
  for(let i=0;i<31;i++) {
    const light=document.createElement('i');
    light.style.cssText='left:'+i*3.17+'%;top:'+((i*53)%90+7)+'%;animation-delay:-'+((i*59)%80)/7+'s;animation-duration:'+(6+i%7)+'s';
    $('dust').append(light);
  }
  select(0);
  if(allow3d)import('./lantern.js').then(mod=>{
    renderer=mod.open(holder,options.get('mesh')==='1',()=>{dirty=true;});
    dirty=true;
  }).catch(fail);

  function pose(now) {
    const seconds=(now-previewTime)/1000;
    const active=previewTime>=0&&seconds<2.15;
    const t=reduced.matches?0:now/1000;
    const cfg=PW.film[id];
    const stance=reduced.matches?1:1+(t*20)%48;
    const base=cfg.portrait;
    if(id==='eclipse')return [stance+form*51,base];
    if(!active)return [stance,base];
    const p=Math.min(1,Math.min(seconds*2,(2.15-seconds)*2));
    if(id==='sera')return [p>.65?71+.7*Math.sin(seconds*4):1,base];
    if(id==='ilex'||id==='cart')return [50+seconds*(id==='cart'?13:22)%15.96,base];
    if(id==='nacre')return [50+8*p,base];
    if(id==='hart')return [50+seconds*18%16,base*(1+.52*p)];
    return [50+Math.max(0,p)*8,base*(1+(id==='twin'?.22:.14)*p)];
  }
  function lobby(now) {
    if(!holder.clientHeight||document.hidden)return;
    const playing=previewTime>=0&&now-previewTime<2300;
    if(!dirty&&!playing&&(reduced.matches||now-last<(renderer?.software?138:32)))return;
    dirty=false;last=now;
    const [frame,span]=pose(now);
    const turn=yaw+(drag||reduced.matches?0:Math.sin(now*.00045)*.084);
    holder.setAttribute('aria-valuenow',String((Math.round(yaw*360/tau)%360+360)%360));
    try {
      if(renderer?.portrait(id,turn,pitch,frame,span)) {
        flat.hidden=true;
        return;
      }
    } catch {fail();}
    // Preserve the detailed still until a rotation or action is requested.
    const cfg=PW.film[id];
    if (!playing&&!form&&Math.abs(yaw-cfg.angle)<.09) {
      flat.hidden=true;
      return;
    }
    const enlarged=still(cfg,frame);
    const pic=enlarged||strip({key:id,turn,frame});
    if(!pic)return;
    const w=flat.width*Math.min(cfg.span*(enlarged?1.1:1)/Math.max(span,1),1.78);
    const off=(flat.width-w)/2;
    paper.clearRect(0,0,flat.width,flat.height);
    paper.drawImage(...pic,off,off,w,w);
    flat.hidden=false;
  }

  function guide(open) {
    $('guideToggle').setAttribute('aria-expanded',String(open));
    $('guideToggle').textContent=open?'Back':'How to play';
    $('briefing').hidden=!open;
    $('overlay').classList.toggle('guide-open',open);
    $('panelTitle').textContent=open?'Keeper’s guide':'Prism Warden';
    $('panelKicker').textContent=open?'First light':headline;
    document.querySelector('.panel').scrollTop=0;
  }
  $('guideToggle').onclick=()=>guide($('briefing').hidden);
  $('title-sound').onclick=()=>$('sound').click();
  function show(mode,save) {
    const overlay=$('overlay');
    overlay.dataset.mode=mode;
    overlay.classList.remove('guide-open');
    $('app').inert=true;
    if(mode!=='ready') {renderer?.leave();return;}
    headline=save?'Voyage saved · '+PW.regionById(save.regionId).name:'The Drowned Beacons';
    guide(false);
    if(!save) {
      $('panelText').textContent='Guide sunlight through a drowned abbey. Rescue Ilex and rekindle the five beacons along the coast.';
    }
  }
  function leave() {
    renderer?.leave();
    $('app').inert=false;
  }
  // The contact point is identical in both paths. Stride follows distance
  // travelled so blocking a wall or pausing never makes the legs slide.
  function keeper(s,p,phase,t) {
    const idle=1+(t*21)%47,run=phase>=0;
    const step=phase*16;
    let frame=run?50+Math.min(15,step):idle;
    let turn=Math.atan2(p.aimX,p.aimY);
    if (p.dashTime>0) {
      turn=Math.atan2(p.dashX,p.dashY);
      frame=97+8*(1-p.dashTime/.18);
    } else if (p.slashTime>0) {
      const duration=PW.combat.bladeProfile(s).duration;
      frame=87+8*(1-p.slashTime/duration);
    } else if (p.reflecting) frame=run?67+Math.min(15,step):71;
    return {key:'sera',turn,frame};
  }
  function guardian(s,e,t) {
    const phase=e.phase||'',timer=Math.max(0,e.timer||0);
    const target=(e.targets==='escort'&&s.escort)||s.player;
    const dx=(target?.x??e.x)-e.x,dy=(target?.y??e.y)-e.y;
    const focused=/windup|volley|telegraph|charge|aim|lunge|locked/.test(phase);
    const hasAim=(e.aimX||e.aimY)&&(e.type==='turret'||focused);
    let turn=hasAim?Math.atan2(e.aimX,e.aimY):Math.atan2(dx,dy);
    const beat=1+(t*23+Math.abs(e.x+e.y)%8)%47;
    const hit=phase==='jammed'||e.exposed>0||/stagger|recover|recoil|exposed/.test(phase);
    let frame=beat,key;
    if (e.type==='crown') {
      key='eclipse';turn=0;
      frame=beat+51*((e.stage||1)-1);
    } else if (e.type==='hart') {
      key='hart';
      if (phase==='charge') frame=50+(t*36)%15.8;
      else if(phase==='aim')frame=67+8*(1-Math.min(1,timer/.9));
      else if(hit||/stun|daze/.test(phase))frame=83+3*Math.sin(t*6);
      else if(phase==='stalk')frame=50+(t*12)%15.8;
    } else if (e.type==='diver') {
      key='diver';turn=0;
      if (/telegraph/.test(phase)) frame=50+8*(1-Math.min(1,timer));
      else if (hit) frame=58+4*Math.sin(t*4);
    } else {
      if (e.type==='turret') key='turret';
      else if (e.type==='mortar') {
        key='pod';
        turn=Math.atan2(e.facing?.[0]??e.facingX??0,e.facing?.[1]??e.facingY??1);
      } else if (e.type==='shade'||e.type==='twin') {
        key='twin';turn=Math.max(-.74,Math.min(.74,dx/160));
      } else if (e.type==='sentinel') key=e.id==='glass-weaver'?'weaver':'abbot';
      else return;
      if(phase==='dormant')turn=.38;
      if(hit)frame=73+2*Math.sin(t*4.3);
      else if(/telegraph|windup/.test(phase))frame=50+8*(1-Math.min(1,timer/(key==='pod'?.5:.9)));
      else if(focused)frame=58;
    }
    return {key,turn,frame};
  }
  const escortMotion=new WeakMap();
  function escortPose(o,t) {
    const cart=o.name==='Cooling Cart';
    const state=escortMotion.get(o)||{x:o.x,y:o.y,t,cycle:0,turn:cart?Math.PI/2:0,run:false};
    if(t!==state.t) {
      const dx=o.x-state.x,dy=o.y-state.y,dt=t-state.t;
      const distance=Math.hypot(dx,dy);
      state.run=dt>0&&dt<.45&&distance>.005&&distance<64;
      if(state.run) {
        state.turn=Math.atan2(dx,dy);
        const length=cart?tau*102*94/1050:56;
        state.cycle=(state.cycle+distance/length)%1;
      }
      Object.assign(state,{x:o.x,y:o.y,t});
    }
    escortMotion.set(o,state);
    // A paused or blocked cart stays on the same spoke instead of snapping
    // back to the resting phase on the frame it touches the stop.
    const frame=state.run||cart&&state.cycle>0?50+15.98*state.cycle:1+t*21%47;
    return {key:cart?'cart':'ilex',turn:state.turn,frame};
  }
  function captivePose(o,t) {
    const key=o.flag==='nacre-freed'?'nacre':o.flag==='shade-freed'?'twin':'ilex';
    return {key,turn:key==='twin'?.19:-.29,frame:o.freed&&key==='nacre'?58:1+t*18%47};
  }
  let clock=0;
  function begin(s,t,scale,stride) {
    if(noModels)return;
    const elapsed=(t-clock)*1000;
    clock=t;
    actors.clear();
    if(s.player)actors.set(s.player,keeper(s,s.player,stride(s.player,t,true),t));
    if(s.escort)actors.set(s.escort,escortPose(s.escort,t));
    if(s.rescue&&s.rescue.flag!=='ferrymen')actors.set(s.rescue,captivePose(s.rescue,t));
    for(const e of s.enemies||[]) {
      if(e.hp<=0&&e.type!=='turret'||e.phase==='defeated'||e.phase==='submerged')continue;
      const state=guardian(s,e,t);
      if(state)actors.set(e,state);
    }
    for(const {key} of actors.values())prime(key);
    try { liveFrames=renderer?.battle(actors,scale,elapsed); }
    catch {fail();}
  }
  function draw(ctx,actor,x,y,width,opacity=1) {
    const pose=actors.get(actor);
    if(!pose)return false;
    const pic=liveFrames?.get(actor)||strip(pose);
    if(!pic)return false;
    const alpha=ctx.globalAlpha;
    ctx.globalAlpha*=opacity;
    ctx.drawImage(...pic,x-width*.5,y-width*.5,width,width);
    ctx.globalAlpha=alpha;
    return true;
  }
  function classic(actor) {
    const pose=actors.get(actor);
    if(!pose)return true;
    // Keep the original sprite failover if a sheet could not be decoded.
    const image=prime(pose.key);
    return !liveFrames?.has(actor)&&image.complete&&!image.naturalWidth;
  }
  PW.Sculpt={lobby,show,leave,begin,draw,classic,get live(){return renderer?.live;},get loaded(){return !!renderer;}};
})();
