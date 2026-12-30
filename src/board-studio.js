// Shared orthographic light stage for arcade models and their rotating previews.
// The canvas is copied into the board's pose cache after rendering.
import * as T from 'three';
import {GLTFLoader} from './vendor/three/loaders/GLTFLoader.js';
import {playFrames} from './rig-time.js';
import {lighting} from './studio-lights.js';

export function studio(canvas,context,lost,{exposure,prefix,enamel,environment,beforeFrame,base='assets/models/'}){
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  const scene=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,5100);
  scene.environment=lighting(environment||{ambient:[.116,.124,.184],disks:[
    [-.63,-.729,1.465,72,0xfffcec],[.966,-.71,1.04,33,0xe4efff],
    [.3,-1.09,.29,16,0xf0eaff],[.46,1.1,1.42,119,0xdef5ff],
    [-1,.6,.71,36,0x86d2ff],[.08,.38,1.47,37,0xefffff],
    [-.91,.49,.234,43,0xd7e3ff],[1.12,.4,.29,52,0xdbcfff],
    [-.16,-.6,-.84,5.4,0xbaa4ff]
  ]});
  scene.environmentIntensity=2**exposure;
  renderer.setClearColor(0,0);
  const loader=new GLTFLoader(),focus=new T.Vector3();
  const pending=new Set(),rigs=new Map();
  let live=true,active;
  function release(){
    if(!live)return;
    live=false;
    for(const {model} of rigs.values())model.traverse(o=>{
      if(o.isMesh){o.geometry.dispose();o.skeleton?.dispose();[].concat(o.material).forEach(m=>m.dispose());}
    });
    rigs.clear();
    scene.environment.dispose();renderer.dispose();
    lost();
  }
  canvas.addEventListener('webglcontextlost',release,{once:true});

  function request(name){
    if(!live||pending.has(name))return;
    pending.add(name);
    loader.load(base+prefix+name+'.glb',({scene:model,animations})=>{
      if(!live)return;
      model.traverse(o=>enamel(o,name));
      const pose=playFrames(new T.AnimationMixer(model),animations[0]);
      rigs.set(name,{model,pose});
    },undefined,release);
  }
  function render(name,frame,angle,elev,span,up,size,height=size,variant=0){
    if(!live||context.isContextLost())return;
    const rig=rigs.get(name);
    if(!rig){request(name);return;}
    if(rig!==active){
      if(active)scene.remove(active.model);
      scene.add(rig.model);
      active=rig;
    }
    if(canvas.width!==size||canvas.height!==height)renderer.setSize(size,height,false);
    view.right=span/2;
    view.left=-view.right;
    view.top=view.right*height/size;
    view.bottom=-view.top;
    focus.set(0,up,0);
    view.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),
      Math.cos(angle)*Math.cos(elev)).multiplyScalar(2400).add(focus);
    view.lookAt(focus);
    view.updateProjectionMatrix();
    rig.pose(frame);
    beforeFrame?.(name,frame,variant);
    try{renderer.render(scene,view);return canvas;}
    catch{release();}
  }
  return {render,request,ready:name=>rigs.has(name)};
}
