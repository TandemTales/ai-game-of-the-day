// Board and armory turntable. Each projection has a Cycles version
// for offline play. Cache repeated poses across the board instead of
// keeping a skeleton, mixer, render target and materials per unit.
function turntable(options){
  const {roster,folder,columns,view,heading}=options;
  const root=document.documentElement;
  const mode=new URLSearchParams(location.search).get('models');
  const images=new Map(),queue=new Set(),frames=new Map();
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  let gpu,available=0,staged=[];
  function asset(name,key){
    const id=name+'/'+key;
    if(!images.has(id)){
      const img=new Image();
      img.decoding='async';
      img.src='assets/'+folder+'/'+id+'.webp';
      images.set(id,img);
    }
    return images.get(id);
  }
  function fallback(){
    gpu=null;
    frames.clear();
    root.dataset.sculptures='cycles';
    for(const name of staged)asset(name,'field');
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
      const {studio}=await import('./board-studio.js');
      gpu=studio(canvas,context,fallback,options);
      for(const name of queue)request(name);
      root.dataset.sculptures='live';
    }catch{fallback();}
  }
  function releaseSheets(except){
    // A 6x6 turntable of 512px cells takes 36 MiB decoded. Release the
    // previous exhibit's two sheets when moving on or starting a run.
    for(const key of images.keys()){
      if((key.endsWith('/spin')||key.endsWith('/motion'))&&!key.startsWith(except+'/'))images.delete(key);
    }
  }
  function stage(selection=roster){
    releaseSheets();
    // Only keep poses and sprite sheets from the current wave.
    for(const name of staged){
      if(selection.includes(name))continue;
      images.delete(name+'/field');
      for(const key of frames.keys())if(key.startsWith(name+'-'))frames.delete(key);
    }
    staged=selection;
    for(const name of selection){
      asset(name,'field');
      request(name);
    }
  }
  function begin(){available=2;}
  function picture(name,kind,i,angle){
    if(!gpu?.ready(name))return;
    const board=kind==='field';
    const key=name+'-'+i;
    if(board){
      if(frames.has(key))return frames.get(key);
      if(available--<1)return;
    }
    const [frame,yaw,pitch,span,z,res,height,variant]=view(name,kind,i,angle);
    const size=board?res:Math.min(780,Math.max(410,viewer.width));
    const img=gpu.render(name,frame,yaw,pitch,span,z,size,height,variant);
    if(!img)return;
    if(!board)return img;
    const cell=document.createElement('canvas');
    cell.width=size;
    cell.height=height||size;
    cell.getContext('2d').drawImage(img,0,0);
    frames.set(key,cell);
    return cell;
  }
  function draw(c,name,kind,i,x,y,w,angle=0){
    // For the long, narrow pieces in Neon, draw a centered strip
    // inside the same virtual square used by the 3D viewer.
    const cells=kind==='field'&&options.cells?.[name];
    const h=cells?w*cells[1]/cells[0]:w;
    const top=y+(w-h)/2;
    const img=picture(name,kind,i,angle);
    if(img){
      c.drawImage(img,x,top,w,h);
      return 'live';
    }
    const sheet=asset(name,kind);
    if(sheet.naturalWidth){
      const n=kind==='field'?columns(name):6;
      const dim=sheet.naturalWidth/n;
      const high=cells?cells[1]:dim;
      c.drawImage(sheet,(i%n)*dim,Math.floor(i/n)*high,dim,high,x,top,w,h);
      return 'cycles';
    }
    if(cells&&options.placeholder){
      options.placeholder(c,name,i,x+w/2,y+w/2,w);
      return 'proxy';
    }
    const card=asset(name,'portrait');
    if(card.naturalWidth)c.drawImage(card,x,y,w,w);
    return 'portrait';
  }
  const viewer=document.getElementById('viewer');
  const ink=viewer.getContext('2d');
  const turn=document.getElementById('turn');
  const note=document.getElementById('gesture');
  let shot='',motion=true,name,angle=0,stamp=0,held;
  const tau=2*Math.PI;
  function inspect(which){
    releaseSheets(which);
    name=which;
    request(name);
    if(!gpu?.ready(name))asset(name,'motion');
    shot='';
    angle=heading(name);stamp=performance.now();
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
    if(motion)shift(heading(name));
    else{motion=true;angle=heading(name);stamp=performance.now();label();}
  };
  document.getElementById('left').onclick=()=>rotate(Math.PI/6);
  document.getElementById('right').onclick=()=>rotate(-Math.PI/6);
  function present(time){
    const i=motion?Math.floor(Math.max(0,time-stamp)*(options.rate||.024))%(options.motionFrames||24):Math.round(angle*36/tau)%36;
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
}
