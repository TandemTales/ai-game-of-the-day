// Frame numbers are authored on the 24 fps Blender timeline. Film and
// skinned models share projections, aim and contact frames throughout.
(() => {
  'use strict';
  const TL=window.TL;
  const {mooring,elevation}=TL.Sound;
  const tau=2*Math.PI;
  const pictures=new Map(),jobs=new Map();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const choice=new URLSearchParams(location.search).get('view');
  const changed=()=>window.dispatchEvent(new Event('turntide-paint'));
  let studio,boot,plateId;
  const wrap=(v,n)=>(v%n+n)%n;

  function image(name){
    if(pictures.has(name)){
      const item=pictures.get(name);
      if(item.complete&&item.naturalWidth)return item;
      return;
    }
    // Keep just a small working set. In particular, loading the club shop
    // should not leave a whole tour of 3x textures resident in phone memory.
    const pic=new Image();
    pic.decoding='async';
    if(name.startsWith('course'))for(const key of pictures.keys()){
      if(key.startsWith('course'))pictures.delete(key);
    }
    pictures.set(name,pic);
    pic.onload=changed;
    pic.src='assets/art/'+name+'.webp';
  }
  function prune(keep){
    for(const key of pictures.keys()){
      if(!keep.some(prefix=>key.startsWith(prefix)))pictures.delete(key);
    }
  }
  function source(name,kind,t=0,azimuth){
    const bird=name==='tilly',boat=name==='peregrine';
    const [base,deck,wide]=mooring[name]||[];
    let key=name+kind,cols=6,w,h,n=0,angle,frame=1,e,span,aim;
    switch(kind){
      case 'hero':
        cols=1;
        [w,h,angle,e,span]=bird?[728,1040,.484,.084,552]:[1408,836,1.042,.241,1156];
        break;
      case 'turn':{
        const count=bird||boat?36:24;
        n=wrap(Math.round(t),count);
        [w,h,e,span]=bird?[352,512,.138,564]:boat?[608,368,.224,1158]:[400,400,.241,wide];
        angle=azimuth??t*tau/count;
        if(name==='paddle')frame=25;
        break;
      }
      case 'run':
        if(bird){
          const j=Math.min(151,Math.floor(t));
          cols=4;n=j%16;key+=Math.floor(j/16);
          [w,h,e,span]=[448,560,.084,627];
          angle=t<80 ? .484 : -.58;
          aim=t<80?[0,29,0]:[36,29,21];
          frame=t<32?1+t*3:101+52*Math.floor((t-32)/24)+2*((t-32)%24);
          if(t>=80)frame=209+56*Math.floor((t-80)/24)+2*((t-80)%24);
        }else if(boat){
          const j=wrap(Math.floor(t),48);
          cols=4;n=j%16;key+=Math.floor(j/16);
          [w,h,angle,e,span]=[768,456,1.042,.241,1156];
          frame=1+2*wrap(t,48);
        }else{
          n=wrap(Math.floor(t),24);
          [w,h,angle,e,span]=[480,480,.523,.241,wide];
          frame=1+4*wrap(t,name==='station'?288:24);
        }
        break;
      case 'deck':
        n=wrap(Math.floor(t),24);
        [w,h,angle,e,span]=boat?[272,160,Math.PI/2,.555,1152]:
          [192,192,({chapel:0,paddle:.92,buoy:.2,lighter:0,pontoon:0,raft:0})[name]??.48,elevation,deck];
        frame=1+4*wrap(t,name==='station'?288:24);
        break;
      case 'club':{
        const swing=Math.floor(t/25),phase=t%25;
        const direction=wrap(Math.round(azimuth*16/tau),16);
        [w,h,e,span]=[128,128,elevation,775];
        angle=azimuth;frame=209+swing*56+2*phase;
        cols=20;n=direction*25+Math.round(phase);key+=swing;
        break;
      }
      default:throw new Error('Unknown model view '+kind);
    }
    return {name,key,w,h,n,cols,base,frame,angle,elevation:e,span,aim};
  }

  function start(){
    return boot??=(async()=>{
      const force=choice==='3d';
      if(location.protocol==='file:'||choice==='art'||(!force&&
        (navigator.deviceMemory<4||navigator.connection?.saveData)))return false;
      try{
        const canvas=document.createElement('canvas');
        const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,failIfMajorPerformanceCaveat:!force});
        if(!gl)return false;
        const ext=gl.getExtension('WEBGL_debug_renderer_info');
        const device=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
        if(!force&&/swiftshader|llvmpipe|software|warp/i.test(device))return false;
        const {linksStudio}=await import('./studio.js');
        studio=linksStudio(canvas,gl,()=>{
          studio=null;plateId=null;changed();
        });
        return true;
      }catch{return false;}
    })();
  }
  function prepare(name){
    if(!jobs.has(name))jobs.set(name,start().then(()=>studio?.prepare(name)).then(ok=>{
      if(ok)changed();
      return !!ok;
    }));
    return jobs.get(name);
  }
  function ready(name){return !!studio?.ready(name);}
  function paint(ctx,shot,x,y,w,h=w*shot.h/shot.w,film=false){
    const {name,key,w:sw,h:sh,cols,n}=shot;
    if(!film&&ready(name)){
      try{
        if(studio.draw(ctx,name,shot,x,y,w,h))return 'mesh';
      }catch{studio?.release();}
    }
    const photo=image(key);
    if(!photo)return;
    ctx.drawImage(photo,(n%cols)*sw,Math.floor(n/cols)*sh,sw,sh,x-w/2,y-h/2,w,h);
    return 'film';
  }
  function plate(ctx,hole,t){
    if(studio&&(!motion.matches||choice==='3d')){
      if(plateId!==hole.id){
        // A stroke is never held up for mesh construction.
        plateId=hole.id;
        const build=()=>{
          if(!studio||plateId!==hole.id)return;
          try{studio.prepareCourse(hole);changed();}
          catch{studio?.release();}
        };
        if(window.requestIdleCallback)requestIdleCallback(build,{timeout:780});
        else setTimeout(build,0);
      }
      try{if(studio.drawCourse(ctx,hole,t))return 'mesh';}
      catch{studio?.release();}
    }
    const field=image('course'+hole.id);
    if(field){ctx.drawImage(field,0,0,720,450);return 'film';}
  }
  TL.Stage={image,prune,source,prepare,ready,start,paint,plate,motion,
    get live(){return !!studio;}};
})();
