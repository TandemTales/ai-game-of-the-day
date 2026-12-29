// Animated exhibits and a small, reusable 3D render surface for the heist.
// Only imported on HTTP(S). The classic scripts and Cycles film strips work
// from disk as well as when WebGL or hardware acceleration is unavailable.
import { playFrames } from '../../../src/rig-time.js';
import * as T from 'three';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../../src/vendor/three/utils/SkeletonUtils.js';

const reduce={get matches(){return window.PV.quality.reduced;}};
const setting=new URL(location.href).searchParams.get('mesh');
const TAU=2*Math.PI;
const sizes={fox:1390,sentinel:600};
const portraits={fox:1050,sentinel:550};
export function open() {
  if(setting==='0')return;
  const holder=document.getElementById('pv-model');
  const picker=document.getElementById('pv-cast-swap');
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context||!holder||!picker)return;
  const gpu=context.getExtension('WEBGL_debug_renderer_info');
  const software=gpu && /SwiftShader|llvmpipe|software|WARP/i.test(context.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(), loader=new GLTFLoader();
  const lens=new T.OrthographicCamera(-.5,.5,.5,-.5,.01,15);
  function light(hex,power,x,y,z) {
    const sun=new T.DirectionalLight(hex,power);
    sun.position.set(x,y,z);
    scene.add(sun);
  }
  scene.add(new T.HemisphereLight(0xfff2e9,0xa79bc8,1.95));
  light(0xffedc8,3.4,-5,6,4);
  light(0xbadfff,1.55,5,3,3);
  light(0xfb9638,4.2,4,4,-4);
  light(0x93f3ff,2.63,-4,2,-4);
  const models={}, requests={}, pool={fox:[],sentinel:[]};
  function load(id) {
    if(requests[id])return;
    requests[id]=loader.loadAsync('assets/models/'+id+'.glb').then(data=>{
      if(!data.animations.length)return;
      data.scene.traverse(obj=>{
        if(!obj.isMesh)return;
        obj.frustumCulled=false;
        for(const mat of [].concat(obj.material)){
          if(mat.name.startsWith('Luminous')) {
            mat.emissive.set(0xffffff);
            mat.emissiveIntensity=.45;
            mat.onBeforeCompile=shader=>{
              shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;');
            };
          }
        }
      });
      models[id]=data;
    }).catch(()=>{ /* The local strip is already loaded. */ });
  }
  function place(id,index,x,y,span,turn,frame) {
    if(!models[id]){load(id);return false;}
    let obj=pool[id][index];
    if (!obj) {
      const actor=clone(models[id].scene);
      const mixer=new T.AnimationMixer(actor);
      const pose=playFrames(mixer,models[id].animations[0]);
      const pivot=new T.Group();
      pivot.add(actor);
      scene.add(pivot);
      obj=pool[id][index]={pivot,pose};
    }
    const {pivot,pose}=obj;
    pivot.visible=true;
    pivot.position.copy(new T.Vector3(x,y,0).applyQuaternion(lens.quaternion));
    pivot.scale.setScalar(1/span);
    pivot.rotation.y=Math.PI+turn;
    // The board and portrait clocks start at zero. Blender's frames start at one.
    pose(frame+1);
    return true;
  }
  function viewport(width,height,pitch,scale) {
    if(canvas.width!==width || canvas.height!==height)renderer.setSize(width,height,false);
    for(const id in pool)for(const o of pool[id])o.pivot.visible=false;
    lens.top=scale/2; lens.bottom=-lens.top;
    lens.right=lens.top*width/height;lens.left=-lens.right;
    lens.position.set(0,Math.sin(pitch)*5,Math.cos(pitch)*5);
    lens.lookAt(0,0,0);
    lens.updateProjectionMatrix();
  }
  const output=new Map();
  let ready=true,playing=false,heavy=0,disabled=software&&setting!=='1';
  function actors(cast,scale) {
    if(!ready||disabled||(!window.PV.quality.tier&&setting!=='1'))return;
    if(!models.fox){load('fox');return;}
    const cols=Math.ceil(Math.sqrt(cast.size)),rows=Math.ceil(cast.size/cols);
    const n=Math.min(240, Math.max(80,32*Math.ceil(5*scale)));
    output.clear();
    if(!cols)return;
    viewport(n*cols,n*rows,.50,rows);
    const count={fox:0,sentinel:0};
    for(const [actor,pose] of cast){
      const a=output.size%cols, b=Math.floor(output.size/cols);
      if(place(pose.key,count[pose.key]++,a+.5-cols/2,rows/2-b-.5,sizes[pose.key],pose.turn,pose.frame))
        output.set(actor,[canvas,a*n,b*n,n,n]);
    }
    renderer.render(scene,lens);
    if(window.PV.Loop.msAvg>32)heavy++;
    else heavy=Math.max(0,heavy-1);
    if(heavy>60&&setting!=='1')disabled=true;
    return output;
  }

  let yaw=-.48,pitch=.08,drag,id='fox',last=0,dirty=true;
  function freeze(){
    ready=false;playing=false;drag=null;
    holder.classList.remove('in-3d');canvas.remove();
    holder.removeAttribute('tabindex');
    holder.style.backgroundImage='url(assets/poses/'+id+'-portrait.webp)';
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();freeze();});
  canvas.addEventListener('webglcontextrestored',()=>{ready=true;dirty=true;});
  function reset() {
    pitch=.08;yaw=id==='fox'?-.48:.42;
    dirty=true;
  }
  picker.addEventListener('click',()=>{
    id=id==='fox'?'sentinel':'fox';
    holder.classList.remove('in-3d');
    holder.style.backgroundImage='url(assets/poses/'+id+'-portrait.webp)';
    holder.style.setProperty('--lift',id==='fox'?'0%':'-17%');
    picker.textContent=id==='fox'?'Inspect sentry':'Inspect thief';
    holder.setAttribute('aria-label','Rotate the '+(id==='fox'?'thief':'sentry'));
    reset();
  });
  holder.addEventListener('pointerdown',e=>{
    if(!ready||drag||e.button!==0)return;
    e.preventDefault();
    drag={x:e.clientX,y:e.clientY,yaw,pitch,id:e.pointerId};
    holder.setPointerCapture(e.pointerId);
  });
  holder.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    yaw=drag.yaw+(e.clientX-drag.x)*TAU/Math.max(240,holder.clientWidth);
    pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.007,-.22,1.08);
    dirty=true;
  });
  holder.addEventListener('lostpointercapture',()=>{drag=null;});
  holder.addEventListener('dblclick',reset);
  holder.addEventListener('keydown',e=>{
    if(e.key==='Home')reset();
    else if(e.key==='ArrowLeft')yaw-=Math.PI/8;
    else if(e.key==='ArrowRight')yaw+=Math.PI/8;
    else return;
    e.preventDefault();e.stopPropagation();dirty=true;
  });
  window.addEventListener('resize',()=>{dirty=true;});
  function lobby() {
    if(!ready||window.PV.UI.screen()!=='title'||!holder.clientHeight)return;
    if(!models[id]){load(id);return;}
    const now=performance.now();
    if(!dirty&&(reduce.matches||now-last<(software?94:24)))return;
    last=now;dirty=false;
    if(!playing)holder.append(canvas);
    playing=true;
    const pixels=holder.clientHeight*Math.min(devicePixelRatio,2);
    const n=Math.min(software?480:1344,Math.ceil(pixels));
    const t=reduce.matches?0:now*.001;
    const turn=yaw+(drag||reduce.matches?0:Math.sin(t*.57)*.115);
    viewport(n,n,pitch,1);
    place(id,0,0,0,portraits[id],turn,t*24%48);
    renderer.render(scene,lens);
    holder.classList.add('in-3d');
    holder.setAttribute('tabindex','0');
    holder.setAttribute('aria-valuenow',String((Math.round(yaw*360/TAU)%360+360)%360));
    picker.hidden=false;
  }
  function leave() {
    if(!playing)return;
    holder.classList.remove('in-3d');canvas.remove();
    playing=false;
    drag=null;dirty=true;
  }
  return {actors,lobby,leave, software, get live(){return ready&&!disabled;}};
}
