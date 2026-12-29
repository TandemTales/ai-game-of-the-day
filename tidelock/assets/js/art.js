(function(TL){
  'use strict';
  const water=['deeps','copper','narrows','blackwater','anchorage'];
  const images=new Map(),pending=new Set(),failed=new Set();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const target=new URLSearchParams(location.search).get('actor');
  const forced=target==='mesh';
  const mod=(a,n)=>((a%n)+n)%n;
  const TAU=Math.PI*2;
  const slow={gannet:0,bell:0};
  const sheet={
    gannet:{run:[768,480,1004,.987,.252],deck:[144,144,1036,Math.PI,1.285],turn:[552,352,1030,0,.226]},
    bell:{run:[320,500,782,.328,.168],deck:[96,144,790,.2,.226],turn:[288,448,783,0,.154]}
  };
  let live=null,testing=true;
  function image(key){
    if(!images.has(key)){
      const img=new Image();
      img.decoding='async';
      img.onerror=()=>failed.add(key);
      img.src='assets/art/'+key+'.webp';
      images.set(key,img);
    }
    const img=images.get(key);
    return img.complete&&img.naturalWidth>0?img:null;
  }
  function prepare(name){
    pending.add(name);
    live?.prepare(name);
    image(name+'hero');
  }
  function deck(stage,playing=true){
    image(water[stage]);
    for(const k of ['gannetdeck','belldeck','squall','lagoon'])image(k);
    if(playing)prepare('bell');
  }
  function drop(name){
    for(const k of ['turn','run0','run1','run2'])images.delete(name+k);
  }
  function ready(name){
    return !!live?.ready(name);
  }
  async function enable(){
    if(location.protocol==='file:'||target==='film'||!HTMLScriptElement.supports?.('importmap'))return;
    if(!forced&&navigator.connection?.saveData)return;
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:!forced});
    if(!gl)return;
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    if(!forced&&info&&/llvmpipe|swiftshader|warp|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))){
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    const {shipyard}=await import('./launch.js');
    live=shipyard(canvas,gl,()=>{live=null});
    for(const name of pending)live.prepare(name);
  }
  prepare('gannet');
  image('wake');deck(0,false);
  const start=()=>enable().catch(()=>{}).finally(()=>{testing=false});
  if(window.requestIdleCallback)requestIdleCallback(start,{timeout:600});
  else setTimeout(start,100);

  function cell(c,img,n,w,h,columns,x,y,W,H){
    c.drawImage(img,(n%columns)*w,Math.floor(n/columns)*h,w,h,x-W*.5,y-H*.5,W,H);
  }
  function draw(c,name,view,t,x,y,w,yaw,tilt){
    const [sw,sh,span,a,e]=sheet[name][view];
    const h=w*sh/sw;
    const f=mod(t*24,96);
    const small=view==='deck';
    if(live&&(forced||!small||slow[name]<5)){
      try{
        const before=performance.now();
        // Expand the viewing volume for the free orbit without changing scale.
        const scale=view==='turn'?1.18:1;
        // Blender auto-fits the longer image dimension. Three uses the width.
        const horizontal=span*Math.min(1,sw/sh);
        if(live.draw(c,name,f+1,yaw??a,tilt??e,horizontal*scale,x,y,w*scale,h*scale,small)){
          if(small)slow[name]=Math.max(0,slow[name]+(performance.now()-before>9?1:-.2));
          return 'mesh';
        }
      }catch{live=null}
    }
    const hero=!small&&image(name+'hero');
    if(view==='run'){
      if(t!==0&&!testing&&!navigator.connection?.saveData){
        const i=Math.floor(f/2),key=Math.floor(i/16);
        const full=image(name+'run'+key);
        if(full){
          if(i%16>4)image(name+'run'+((key+1)%3));
          cell(c,full,i%16,sw,sh,4,x,y,w,h);
          return 'film';
        }
      }
    }else{
      const img=image(name+view);
      if(img){
        const i=small?Math.floor(f/4):mod(Math.round((yaw||0)*36/TAU),36);
        cell(c,img,i,sw,sh,6,x,y,w,h);
        return 'film';
      }
    }
    if(hero){
      const W=view==='turn'?w*sheet[name].run[2]/span:w;
      c.drawImage(hero,x-W/2,y-W*hero.height/hero.width/2,W,W*hero.height/hero.width);
      return 'still';
    }
    return '';
  }
  function fit(canvas,max=1.8){
    const d=Math.min(max,devicePixelRatio||1);
    const box=canvas.getBoundingClientRect();
    const w=Math.max(1,Math.round(box.width*d)),h=Math.max(1,Math.round(box.height*d));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    return canvas.getContext('2d');
  }
  TL.Art={water,ready,prepare,deck,reduced,drop,image,fit,draw,failed,mod,TAU};
})(window.TL);
