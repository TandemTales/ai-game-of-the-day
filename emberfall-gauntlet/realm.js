// Orthographic adventure figures and an inspectable camp portrait share one
// context. All input, contact, projectiles and tell timing stay in world units.
import * as T from 'three';
import { GLTFLoader } from '../src/vendor/three/loaders/GLTFLoader.js';
import { lights, soft, shadowPlane, figure, camera } from './cast.js';
import { angles, span } from './poses.js';
import { garden, elevation, palette, artRevision } from './garden.js';

const surface=document.getElementById('realm');
const holder=document.getElementById('showcase');
const stage=document.querySelector('.stage');
const still=document.getElementById('portrait');
const hint=document.querySelector('.orbit');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const aspect=Math.sin(elevation);
const pi=Math.PI;
const kind={goblin:'thorn',orc:'cleaver',imp:'cinder',goatXp:'goat',goatHeart:'goat',
  babyBeholder:'sun',muck:'bog',hillGiant:'oak',evilFairy:'queen',abomination:'kraken',
  hungerDemon:'maw',beholder:'sun',tentacle:'tendril'};
const bosses=[['bog'],['oak'],['queen','kraken'],['maw'],['sun']];
const playing=()=>document.body.hasAttribute('data-playing');
const now=()=>performance.now()/1000;
const loader=new GLTFLoader(),loading=new Map(),models=new Map();
function load(id){
  if(!loading.has(id)){
    loading.set(id,loader.loadAsync('./assets/models/'+id+'.glb').then(model=>{
      models.set(id,model);
      return model;
    }).catch(()=>{
      // The canvas draws an animated sprite until the model is available.
      loading.delete(id);
    }));
  }
  return loading.get(id);
}

const ink=new T.MeshStandardMaterial({color:0x772876,roughness:.57});
const dots=new T.MeshStandardMaterial({color:0xff7072,emissive:0x6e1010});
const section=new T.SphereGeometry(1,10,8);
function tentacle(){
  const body=new T.Group(),rig=new T.Group(),links=[];
  let base=rig;
  for(let i=0;i<8;i++){
    const link=new T.Group();
    const radius=.115*(1-.092*i);
    link.position.y=i?.116:0;
    const ball=new T.Mesh(section,ink);
    ball.scale.set(radius,.129,radius);
    const eye=new T.Mesh(section,dots);
    eye.scale.setScalar(radius*.45);
    eye.position.z=-radius;
    link.add(ball,eye);
    base.add(link);
    base=link;
    links.push(link);
  }
  body.add(rig);
  return {body,rig,pose(frame){
    links.forEach((link,i)=>{
      link.rotation.x=.21*Math.sin(i*.71+frame*.12)-i*.021;
      link.rotation.z=.12*Math.sin(i*.5-frame*.18);
    });
  }};
}
function studio(renderer,prepare){
  const scene=new T.Scene(),camera3=new T.OrthographicCamera(-1,1,1,-1,.01,12);
  lights(scene,true);
  const figures=new Map();
  let active,id,drag,previous=0,held=false,angle=pi+.32,pitch=.113,epoch=0;
  function show(next){
    id=next;
    drag=null;
    active=null;
    still.hidden=false;
    hint.hidden=true;
    surface.hidden=true;
    load(id).then(model=>{
      if(!model||playing()||next!==id||renderer.getContext().isContextLost())return;
      scene.remove(...Array.from(figures.values(),f=>f.body));
      if(!figures.has(id))figures.set(id,figure(id,models.get(id)));
      active=figures.get(id);
      scene.add(active.body);
      holder.appendChild(surface);
      epoch=now();
      angle=pi+.32;pitch=.113;held=false;previous=0;
      [id,'thorn','cleaver','cinder'].forEach(prepare);
    });
  }
  holder.addEventListener('pointerdown',e=>{
    if(!active)return;
    held=true;drag=[e.clientX,e.clientY,angle,pitch];
    holder.setPointerCapture(e.pointerId);
  });
  holder.addEventListener('pointermove',e=>{
    if(!drag)return;
    angle=drag[2]+(e.clientX-drag[0])*.014;
    pitch=T.MathUtils.clamp(drag[3]-(e.clientY-drag[1])*.004,-.16,.68);
    previous=0;
  });
  holder.addEventListener('lostpointercapture',()=>{drag=null;});
  holder.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();held=true;
    angle+=(e.key==='ArrowLeft'?-1:1)*pi/4;
    previous=0;
  });
  function tick(){
    if(!active||playing()||!holder.clientWidth||document.hidden)return;
    const t=now()-epoch;
    if(t-previous<1/32&&previous)return;
    const zoom=Math.min(devicePixelRatio||1,2,925/holder.clientHeight);
    const w=Math.round(holder.clientWidth*zoom),h=Math.round(holder.clientHeight*zoom);
    if(w<1||h<1)return;
    if(surface.width!==w||surface.height!==h)renderer.setSize(w,h,false);
    else if(reduce.matches&&previous)return;
    previous=t;
    active.body.rotation.y=held||reduce.matches?angle:angle+.18*Math.sin(t*.57);
    const period=t%11;
    const gesture=period>=5&&period<6.33&&!held;
    active.pose(reduce.matches?1:gesture?137+24*(period-5):1+(24*t)%48);
    const span=Math.max(1.112,1.04*h/w);
    camera(camera3,span*w/h,span,0,.472,0,pitch,4);
    renderer.render(scene,camera3);
    still.hidden=true;surface.hidden=false;hint.hidden=false;
  }
  return {show,tick};
}

// The action timeline is authored at 24 fps. Use simulation time so that
// stepping past the pause menu cannot skip the wind-up or the shield impact.
function gameFrame(g,e){
  const t=g.elapsed;
  if(e===g.P){
    if(g.victory)return 137+(t*24)%32;
    if(e.hitFlash>.1)return 121+Math.max(0,.25-e.hitFlash)*64;
    if(g.SHIELD.active)return 97+23*(g.SHIELD.t/g.SHIELD.dur);
    if(g.hero!=='wizard'){
      if(e.atkT>0)return 81+12*(1-e.atkT/g.sweep);
      if(e.autoT<.26&&t>.26)return 93+4*(e.autoT-g.sweep)/(.26-g.sweep);
      if(g.cooldown-e.autoT<.125)return 73+8*(1-(g.cooldown-e.autoT)/.125);
    }
    if(e.vx||e.vy)return 49+(t*32)%24;
    return 1+(t*24)%48;
  }
  if(e.slam)return 73+Math.min(23,e.slam.t*13/e.slam.tele+Math.max(0,e.slam.t-e.slam.tele)*25);
  if(e.pulse>0||e.pauseAfterAttack>0)return 79+(e.t*24)%15;
  if(e.sleepT>0||e.freezeT>0)return 128;
  if(t-e.hurtAt<.24)return 121+(t-e.hurtAt)*63;
  if(e.kind==='tentacle')return e.t*24;
  if(Math.hypot(e.x-g.P.x,e.y-g.P.y)<e.w*.55+26)return 73+(e.t*34)%24;
  if(e.vx||e.vy)return 49+((e.t*21+e.w*.2)%24);
  return 1+e.t*24%48;
}

// The software path retains the same 3D scene, drawing the static terrain
// once into a scrollable backing canvas. The actors use a pose atlas made
// with the same lights and skeleton clips, plus live hover, aim and hit FX.
const sheets=new Map();
const ready=img=>!!img?.complete&&img.naturalWidth>0;
function loadSheet(id){
  if(sheets.has(id))return;
  const image=new Image();
  image.onerror=()=>sheets.delete(id);
  image.src='assets/poses/'+id+'.webp';
  sheets.set(id,image);
}
function actorId(g,e){return e===g.P?g.hero:kind[e.bossType||e.kind];}
function actorSize(g,e){
  return e===g.P?78:e.kind==='boss'?e.h*1.19:
    e.kind==='orc'?e.h*1.07:e.kind==='tentacle'?e.h*1.53:e.h*1.38;
}
function facing(g,e){
  if(e===g.P)return e.atkT>0?e.swingAim:e.aimDir;
  if(e.fireCast)return Math.atan2(e.fireCast.ny,e.fireCast.nx);
  if(e.slam||e.kind==='tentacle')return e.facing||0;
  if(e.vx||e.vy)return Math.atan2(e.vy,e.vx);
  return Math.atan2(g.P.y-e.y,g.P.x-e.x);
}
function floatHeight(id,e){
  const airborne=id==='cinder'||id==='sun'||id==='queen'||id==='maw';
  return airborne ? .11+.045*Math.sin(e.t*5) : 0;
}
function poseRow(f){
  if(f>=137)return 15;
  if(f>=121)return 14;
  if(f>=97)return 13;
  if(f>=73)return f<79?9:f<85?10:f<90?11:12;
  if(f>=49)return 3+(Math.round((f-49)/4)%6);
  return Math.round((f-1)/16)%3;
}
function atlasRenderer(renderer){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
  const {rim,edge}=lights(scene,false);
  const cache=document.createElement('canvas');
  const baked=cache.getContext('2d',{alpha:false});
  const density=1.75;
  cache.width=cache.height=1024*density;
  let layout,revision=0,current;
  const layer={
    has(e){return ready(sheets.get(actorId(current,e)));},
    draw(e){
      const g=current,id=actorId(g,e),img=sheets.get(id);
      if(!ready(img))return;
      const {ctx}=g,size=actorSize(g,e);
      const angle=facing(g,e),n=angles(id);
      const col=(Math.round(angle*n/(pi*2))+n)%n;
      const row=poseRow(gameFrame(g,e)),cell=img.naturalWidth/n;
      const side=size*span(id);
      ctx.drawImage(shade,e.x-size*.49,e.y+size*.08,size*.98,size*.39);
      ctx.save();
      ctx.translate(e.x,e.y-size*floatHeight(id,e)*aspect);
      if(e.sleepT>0)ctx.rotate(.36);
      if(e===g.P && e.iT>0)ctx.globalAlpha=.72+.27*Math.cos(g.elapsed*20);
      ctx.drawImage(img,col*cell,row*cell,cell,cell,-side*.5,-side*.5,side,side);
      ctx.restore();
    }
  };
  // Keep the soft contact shadow dark even when the terrain is sunlit.
  const shade=document.createElement('canvas');
  shade.width=shade.height=96;
  const brush=shade.getContext('2d');
  brush.drawImage(soft.image,0,0);
  brush.globalCompositeOperation='source-in';brush.fillStyle='#08041dcc';brush.fillRect(0,0,96,96);
  return g=>{
    surface.hidden=true;
    if(!ready(sheets.get(g.hero))||!ready(g.map))return false;
    if(layout!==g.colliders||revision!==artRevision()){
      layout=g.colliders;
      revision=artRevision();
      const board=garden(scene,g,soft,shadowPlane);
      rim.color.set(palette[g.stage].rim);
      edge.color.set(palette[g.stage].edge);
      renderer.setSize(cache.width,cache.height,false);
      camera(cam,1024,1024,512,0,512/aspect,elevation,2200);
      board.tick(g,true);
      renderer.render(scene,cam);
      baked.drawImage(surface,0,0);
      board.dispose();
    }
    const {ctx}=g;
    ctx.fillStyle='#121525';ctx.fillRect(g.camera.x,g.camera.y,g.width,g.height);
    ctx.drawImage(cache,0,0,1024,1024);
    current=g;
    return layer;
  };
}

function adventure(renderer){
  // Keep the hero legible when front foliage or an entire horde is in the
  // same patch of ground. Preserve self-occlusion within the model.
  const heroLayer=new T.Scene();
  const heroLights=lights(heroLayer,false);
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,5000);
  const {rim,edge}=lights(scene,false);
  const figures=new Map(),modelsInUse=new Set(),slots={};
  let board,layout;
  function portray(g,e){
    const isPlayer=e===g.P;
    const id=isPlayer?g.hero:kind[e.bossType||e.kind];
    if(!id||(!models.has(id)&&id!=='tendril'))return;
    const size=actorSize(g,e);
    const x=e.x, y=e.y;
    if(!isPlayer && (Math.abs(x-g.camera.x-g.width*.5)>g.width*.5+size ||
       Math.abs(y-g.camera.y-g.height*.5)>g.height*.5+size)){
      modelsInUse.add(e);
      return;
    }
    if(!figures.has(id))figures.set(id,[]);
    const pool=figures.get(id),index=slots[id]||0;
    slots[id]=index+1;
    if(!pool[index]){
      const actor=id==='tendril'?tentacle():figure(id,models.get(id));
      pool.push(actor);
      (isPlayer?heroLayer:scene).add(actor.body);
    }
    const {body,rig,pose}=pool[index];
    body.visible=true;
    modelsInUse.add(e);
    body.position.set(x,0,(y+size*.278)/aspect);
    body.scale.setScalar(size);
    const angle=facing(g,e);
    // +Y in Blender is -Z after export. Undo the projection of the floor
    // before orienting the sword. This preserves the on-screen attack angle.
    rig.rotation.y=-pi/2-Math.atan2(Math.sin(angle)/aspect,Math.cos(angle));
    rig.position.y=floatHeight(id,e);
    rig.rotation.z=e.sleepT>0?.41:0;
    pose(gameFrame(g,e));
  }
  return g=>{
    if(!models.has(g.hero)||!ready(g.map))return false;
    if(layout!==g.colliders || board?.revision!==artRevision()){
      board?.dispose();
      layout=g.colliders;
      board=garden(scene,g,soft,shadowPlane);
      heroLights.rim.color.set(palette[g.stage].rim);
      heroLights.edge.color.set(palette[g.stage].edge);
      rim.color.set(palette[g.stage].rim);
      edge.color.set(palette[g.stage].edge);
    }
    const scale=Math.min(devicePixelRatio||1,1.6,1600/Math.max(innerWidth,innerHeight));
    const w=Math.max(1,Math.round(innerWidth*scale)),h=Math.max(1,Math.round(innerHeight*scale));
    if(surface.width!==w||surface.height!==h)renderer.setSize(w,h,false);
    camera(cam,g.width,g.height,g.camera.x+g.width*.5,0,(g.camera.y+g.height*.5)/aspect,elevation,2200);
    board.tick(g,reduce.matches);
    for(const [key,group] of figures){
      slots[key]=0;
      for(const item of group)item.body.visible=false;
    }
    modelsInUse.clear();
    portray(g,g.P);
    for(const e of g.enemies)portray(g,e);
    renderer.render(scene,cam);
    renderer.autoClear=false;
    try{
      renderer.clearDepth();
      renderer.render(heroLayer,cam);
    }finally{renderer.autoClear=true;}
    surface.hidden=false;
    return modelsInUse;
  };
}
function connect(gl){
  const renderer=new T.WebGLRenderer({canvas:surface,context:gl,antialias:true,alpha:true});
  renderer.setClearColor(0,0);
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const software=info&&/swiftshader|llvmpipe|software|microsoft basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  const preference=new URLSearchParams(location.search).get('graphics');
  let cached=preference==='light'||(preference!=='full'&&software);
  const prepare=id=>cached?loadSheet(id):load(id);
  const camp=studio(renderer,prepare),paint=adventure(renderer);
  let atlas,previous=0,slow=0;
  let lost=false,failed=false;
  function fallback(){
    surface.hidden=true;
    still.hidden=false;
    hint.hidden=true;
  }
  surface.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    fallback();
  });
  surface.addEventListener('webglcontextrestored',()=>{
    lost=false;
    if(!playing())camp.show(document.querySelector('.class-btn.selected').dataset.class);
  });
  function frame(){
    if(!lost&&!failed&&!playing()){
      try{camp.tick();}
      catch(err){failed=true;fallback();console.warn('Portrait unavailable',err);}
    }
    if(!failed)requestAnimationFrame(frame);
  }
  window.Gauntlet={
    choose(id){if(!lost&&!failed)camp.show(id);},
    preload(index){
      if(lost||failed)return;
      surface.hidden=true;
      stage.prepend(surface);
      prepare(document.querySelector('.class-btn.selected').dataset.class);
      [...bosses[index],'thorn','cleaver','cinder','goat'].forEach(prepare);
    },
    paint(g){
      if(lost||failed)return false;
      try{
        if(surface.parentNode!==stage){
          stage.prepend(surface);
          surface.hidden=true;
          this.preload(g.stage);
        }
        const time=now();
        if(!cached && !preference && previous && !document.hidden){
          const delta=time-previous;
          slow=delta>.049 && delta<1.25 ? slow+1 : Math.max(0,slow-2);
          if(slow>=20){
            cached=true;
            this.preload(g.stage);
          }
        }
        previous=time;
        if(cached){
          atlas??=atlasRenderer(renderer);
          surface.dataset.graphics='light';
          return atlas(g);
        }
        surface.dataset.graphics='full';
        return paint(g);
      }catch(err){
        failed=true;
        fallback();
        console.warn('3D arena unavailable',err);
        return false;
      }
    }
  };
  if(!playing())window.Gauntlet.choose(document.querySelector('.class-btn.selected').dataset.class);
  frame();
}
if(location.protocol!=='file:'){
  const gl=surface.getContext('webgl2',{alpha:true,antialias:true});
  if(gl)connect(gl);
}
