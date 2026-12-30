// A 24-frame gait for each heading, plus charge, cast, and an interactive
// turntable. Every projection has a Cycles version for offline play.
const sculptures=(()=>{
  const roster=['basic','slow','pierce','bug','runner','brute','armored','gate','core'];
  const angles=[0,-1.367,Math.PI,1.367];
  const root=document.documentElement;
  const mode=new URLSearchParams(location.search).get('models');
  const images=new Map(),queue=new Set(),frames=new Map();
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const sizes={field:148,spin:310,motion:324};
  let gpu,available=0,staged=false;
  function asset(name,key){
    const id=name+'/'+key;
    if(!images.has(id)){
      const img=new Image();
      img.decoding='async';
      img.src='assets/scouts/'+id+'.webp';
      images.set(id,img);
    }
    return images.get(id);
  }
  function fallback(){
    gpu=null;
    frames.clear();
    root.dataset.sculptures='cycles';
    if(staged)for(const name of roster)asset(name,'field');
  }
  function request(name){
    queue.add(name);
    gpu?.request(name);
  }
  async function prepare(){
    if(mode==='off'||location.protocol==='file:')return fallback();
    try{
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:true,
        powerPreference:'low-power',failIfMajorPerformanceCaveat:mode!=='live'});
      if(!context||(mode!=='live'&&/SwiftShader|llvmpipe/i.test(
        context.getParameter(context.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||context.RENDERER))))return fallback();
      const {studio}=await import('./studio.js');
      gpu=studio(canvas,context,fallback);
      for(const name of queue)request(name);
      root.dataset.sculptures='live';
    }catch{fallback();}
  }
  function stage(){
    staged=true;
    for(const name of roster){
      asset(name,'field');
      request(name);
    }
  }
  function begin(){available=2;}
  function picture(name,kind,i,angle){
    if(!gpu?.ready(name))return;
    const gate=name==='core'||name==='gate';
    const tower=roster.indexOf(name)<3||gate;
    const board=kind==='field',action=kind==='motion';
    const key=name+'-'+i;
    if(board){
      if(frames.has(key))return frames.get(key);
      if(available--<1)return;
    }
    const frame=board?(tower?1+i:26+i%24):action?(gate?1+2*i:(tower?25:26)+i):1;
    const yaw=board?(tower?-.168:angles[Math.floor(i/24)]):action?-.326:angle;
    const size=board?sizes.field:Math.min(780,Math.max(410,viewer.width));
    const img=gpu.render(name,frame,yaw,board?.598:.158,
      board?(gate?534:tower?493:492):(gate?492:tower?452:436),gate?139:tower?165:135,size);
    if(!img)return;
    if(!board)return img;
    const cell=document.createElement('canvas');
    cell.width=cell.height=size;
    cell.getContext('2d').drawImage(img,0,0);
    frames.set(key,cell);
    return cell;
  }
  function draw(c,name,kind,i,x,y,w,angle=0){
    const img=picture(name,kind,i,angle);
    if(img){
      c.drawImage(img,x,y,w,w);
      return 'live';
    }
    const sheet=asset(name,kind);
    if(sheet.naturalWidth){
      const tower=roster.indexOf(name)<3||roster.indexOf(name)>6;
      const n=kind==='field'?(tower?8:12):6;
      const dim=sheet.naturalWidth/n;
      c.drawImage(sheet,(i%n)*dim,Math.floor(i/n)*dim,dim,dim,x,y,w,w);
      return 'cycles';
    }
    const card=asset(name,'portrait');
    if(card.naturalWidth)c.drawImage(card,x,y,w,w);
    return 'portrait';
  }
  const viewer=document.getElementById('viewer');
  const ink=viewer.getContext('2d');
  const turn=document.getElementById('turn');
  const note=document.getElementById('gesture');
  let shot='',motion=true,name,angle=-.326,stamp=0,held;
  const tau=2*Math.PI;
  function inspect(which){
    name=which;
    request(name);
    if(!gpu?.ready(name))asset(name,'motion');
    shot='';
    angle=-.326;stamp=performance.now();
    motion=!still.matches;
    held=null;
    label();
  }
  function label(){
    turn.textContent=motion?'Rotate':'Animate';
    note.textContent=motion?'Drag to rotate':'Drag or use the arrows';
  }
  function shift(a){
    motion=false;
    angle=(a%tau+tau)%tau;
    label();
  }
  function rotate(diff){shift(angle+diff);}
  viewer.onpointerdown=e=>{
    held={x:e.clientX,id:e.pointerId,angle};
    viewer.setPointerCapture(e.pointerId);
  };
  viewer.onpointermove=e=>{
    if(!held||held.id!==e.pointerId)return;
    shift(held.angle-(e.clientX-held.x)*tau/viewer.clientWidth);
  };
  viewer.onlostpointercapture=()=>{held=null;};
  viewer.onkeydown=e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      rotate((e.key==='ArrowLeft'?1:-1)*Math.PI/12);e.preventDefault();
    }
  };
  turn.onclick=()=>{
    if(motion)shift(-.326);
    else{motion=true;stamp=performance.now();label();}
  };
  document.getElementById('left').onclick=()=>rotate(Math.PI/6);
  document.getElementById('right').onclick=()=>rotate(-Math.PI/6);
  function present(time){
    const i=motion?Math.floor(Math.max(0,time-stamp)*.024)%24:Math.round(angle*36/tau)%36;
    const key=[name,motion?i:angle,motion,gpu?.ready(name)].join('/');
    if(shot===key)return;
    ink.clearRect(0,0,viewer.width,viewer.height);
    const source=draw(ink,name,motion?'motion':'spin',i,0,0,viewer.width,angle);
    if(source!=='portrait')shot=key;
    viewer.dataset.source=source;
  }
  for(const name of roster)asset(name,'portrait');
  prepare();
  return {stage,begin,draw,present,inspect,roster,still,ready:name=>!!gpu?.ready(name),cached:()=>frames.size};
})();
