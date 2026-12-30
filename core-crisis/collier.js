// Keep the downhill runner playable from disk, on older devices and after
// GPU context loss. Every atlas cell comes from the numbered Blender pose.
const collier=(()=>{
  const base='assets/collier/';
  const files=new Map();
  const surface=document.getElementById('collier'),portrait=surface.getContext('2d');
  const title=document.getElementById('startScreen');
  const root=document.documentElement;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mode=new URLSearchParams(location.search).get('models');
  const TAU=2*Math.PI;
  const first=[105,133,161,189,217,245,273,301,329,357,385];
  let draw3D,started=false,lastTitle='';
  function asset(key){
    if(!files.has(key)){
      const image=new Image();
      image.decoding='async';
      image.src=base+key+'.webp';
      files.set(key,image);
    }
    return files.get(key);
  }
  function fallback(){
    draw3D=null;
    lastTitle='';
    root.dataset.runner='cycles';
    if(started)loadMoves();
    else asset('idle');
  }
  async function prepare(){
    if(mode==='off'||location.protocol==='file:')return fallback();
    try{
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true,
        powerPreference:'low-power',failIfMajorPerformanceCaveat:mode!=='live'});
      if(!context||(mode!=='live'&&/SwiftShader|llvmpipe/i.test(
        context.getParameter(context.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||context.RENDERER))))return fallback();
      const {loadRunner}=await import('./collier-stage.js');
      draw3D=await loadRunner(canvas,context,fallback);
      lastTitle='';
      root.dataset.runner='live';
    }catch{fallback();}
  }
  function loadMoves(){
    for(let i=0;i<first.length;i++)asset('act'+i);
  }
  function cell(ctx,name,i,x,y,w,h,width,height){
    const img=asset(name);
    if(!img.naturalWidth)return false;
    ctx.drawImage(img,(i%6)*width,Math.floor(i/6)*height,width,height,x,y,w,h);
    return true;
  }
  const origin=performance.now();
  let wave=-Infinity,drag,angle=-.454,released=-Infinity;
  const wrap=a=>a-TAU*Math.round(a/TAU);
  function turn(dx){
    angle=wrap(angle+dx);
    if(!draw3D)asset('turn');
    released=performance.now();
  }
  function greet(){
    if(!draw3D)asset('wave');
    released=-Infinity;
    wave=performance.now();
  }
  surface.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,moved:false};
    surface.setPointerCapture(drag.id);
    e.preventDefault();
    if(!draw3D)asset('turn');
  });
  surface.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>3||drag.moved){
      turn(dx*TAU/(surface.clientWidth*1.3));
      drag.moved=true;
      drag.x=e.clientX;
    }
  });
  surface.addEventListener('lostpointercapture',()=>{
    if(drag&&!drag.moved)greet();
    drag=null;
  });
  surface.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowLeft'?-.22:.22);
    else if(e.key==='Enter'||e.key===' '){if(!e.repeat)greet();}
    else return;
    e.stopPropagation();
    e.preventDefault();
  });
  function lobby(now){
    if(started)return;
    requestAnimationFrame(lobby);
    if(title.classList.contains('hidden'))return;
    const age=now-wave;
    const turning=drag?.moved||now-released<1900;
    let kind=turning?'turn':age<2000?'wave':'idle';
    if(!turning)angle=-.454;
    let k=turning?(Math.round(angle/TAU*36)+36)%36:kind==='wave'?Math.max(0,age)*.012:
      reduced.matches?0:(Math.max(0,now-origin)*.012)%24;
    const w=Math.max(336,Math.min(896,Math.round(surface.clientWidth*devicePixelRatio)));
    const h=Math.round(w*664/464);
    const index=Math.floor(k);
    const spec={angle,elevation:.065,span:552,up:0,
      frame:turning?1:(kind==='wave'?53:1)+(draw3D?Math.floor(k*2):index*2)};
    const key=[w,kind,draw3D?spec.frame:index,draw3D?angle:'',root.dataset.runner].join('/');
    if(lastTitle===key)return;
    if(surface.width!==w){surface.width=w;surface.height=h;}
    portrait.globalCompositeOperation='copy';
    if(draw3D?.(portrait,spec,0,0,w,h)||cell(portrait,kind,index,0,0,w,h,
      turning?344:464,turning?496:664)){
      lastTitle=key;
      surface.classList.add('awake');
    }else if(!surface.classList.contains('awake')&&asset('collierhero').naturalWidth){
      portrait.drawImage(asset('collierhero'),0,0,w,h);
    }
  }
  const ready=Promise.all(['act0','act2'].map(key=>asset(key).decode().catch(()=>{})));
  prepare();
  requestAnimationFrame(lobby);

  function start(){
    if(started)return;
    started=true;
    if(!draw3D)loadMoves();
    for(const label of ['idle','wave','turn','collierhero'])files.delete(label);
  }

  // Leg travel is 600 units per cycle. The belt moves along the local
  // depth axis, so project that distance onto the camera's right vector.
  const scale=.225,angleGame=-1.075,elevation=.034;
  const stride=-600*scale*Math.sin(angleGame);
  const size=690*scale;
  function draw(ctx,P,{time,dist,gun,jet,dive,grace,shield}){
    const hurt=!shield&&grace>1.6;
    const glide=P.glide&&!dive&&!P.onGround;
    const act=hurt?8:P.onGround?(gun?1:0):dive?(gun?9:6):jet?(gun?5:4):glide?(gun?10:7):gun?3:2;
    let frame=time*24%24;
    if(act<2)frame=dist/stride%1*24;
    if(act===2||act===3)frame=Math.min(23,Math.max(0,(P.vy+700)*23/1100));
    if(hurt)frame=Math.min(23,Math.max(0,(2-grace)*60));
    const at={angle:angleGame,elevation,span:690,up:79,frame:first[act]+frame};
    const x=P.x-size/2,y=P.y+34-(205+79)*scale-size/2;
    ctx.save();
    if(grace>0&&!shield&&!hurt)ctx.globalAlpha=.68+.28*Math.cos(time*32);
    if(jet&&!hurt)exhaust(ctx,P,time);
    const i=Math.floor(frame);
    const visible=draw3D?.(ctx,at,x,y,size,size)||cell(ctx,'act'+act,i,x,y,size,size,224,224)||
      cell(ctx,'act0',i,x,y,size,size,224,224);
    ctx.restore();
    return visible;
  }
  function exhaust(ctx,P,time){
    // Follow the two bores as the backpack pitches during thrust.
    const pitch=(27+3.62*Math.sin(time*TAU))*Math.PI/180;
    const d=-75*Math.cos(pitch)-55*Math.sin(pitch);
    const z=-62+75*Math.sin(pitch)-55*Math.cos(pitch);
    for(const side of [1,-1]){
      const f=side*32.68;
      const x=P.x+scale*(f*Math.cos(angleGame)-d*Math.sin(angleGame));
      const y=P.y+34+scale*(-205-z*Math.cos(elevation)+Math.sin(elevation)*
        (f*Math.sin(angleGame)+d*Math.cos(angleGame)));
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(pitch*.9);
      ctx.globalCompositeOperation='lighter';
      const height=26+5*Math.sin(time*48+side*2);
      const tail=ctx.createLinearGradient(0,0,0,height);
      tail.addColorStop(0,'#fff9ea');tail.addColorStop(.22,'#ffbd48');
      tail.addColorStop(.57,'#ff4624c0');tail.addColorStop(1,'#f3410a00');
      ctx.fillStyle=tail;
      ctx.beginPath();ctx.moveTo(-5,-2);ctx.quadraticCurveTo(-4,height*.72,0,height);
      ctx.quadraticCurveTo(4,height*.72,5,-2);ctx.fill();
      ctx.restore();
    }
  }
  return {ready,start,draw};
})();
