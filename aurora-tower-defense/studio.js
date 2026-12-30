// Aurora's playfield and field guide share a single orthographic studio.
// A piece already lit at a given orientation and frame can be drawn anywhere
// on the grid, so a crowd of scouts doesn't mean a crowd of skeletons.
import * as T from 'three';
import {GLTFLoader} from '../src/vendor/three/loaders/GLTFLoader.js';
import {playFrames} from '../src/rig-time.js';
import {lighting} from '../src/studio-lights.js';

export function studio(canvas,context,lost){
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  const scene=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,5100);
  scene.environment=lighting({ambient:[.116,.124,.184],disks:[
    [-.63,-.729,1.465,72,0xfffcec],[.966,-.71,1.04,33,0xe4efff],
    [.3,-1.09,.29,16,0xf0eaff],[.46,1.1,1.42,119,0xdef5ff],
    [-1,.6,.71,36,0x86d2ff],[.08,.38,1.47,37,0xefffff],
    [-.91,.49,.234,43,0xd7e3ff],[1.12,.4,.29,52,0xdbcfff],
    [-.16,-.6,-.84,5.4,0xbaa4ff]
  ]});
  scene.environmentIntensity=2**(-.53);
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

  function enamel(o,name){
    if(!o.isMesh)return;
    o.frustumCulled=false;
    for(const m of [].concat(o.material)){
      const focus=m.name==='Quartz';
      const sun=focus&&name==='basic';
      if(!focus&&m.name!=='Luminous glass'&&m.name!=='Aperture')continue;
      // Cycles illuminates the painted quartz from within. In the merged
      // skins "Quartz" is the colour ramp, "Aperture" the one-sided spiral.
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity=focus?({armored:1.57,core:.51,basic:.81,pierce:1.74,slow:1.76}[name]||.42):
        m.name==='Aperture'?.71:.42;
      m.customProgramCacheKey=()=>sun?'daystar':'gem';
      m.onBeforeCompile=shader=>{
        const body=sun?`
          vec3 n = normalize(normal);
          float flares = sin(16.3*n.x + 4.4*sin(7.5*n.y) + 3.5*n.z) *
            cos(18.2*n.y + 3.7*sin(8.*n.z) + 2.1*n.x);
          float f = .49+.38*flares+.12*n.y;
          totalEmissiveRadiance*=mix(vec3(1.,.18,.006),vec3(1.,1.,.265),f);
        `:'totalEmissiveRadiance*=diffuseColor.rgb;';
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n'+body);
      };
    }
  }
  function request(name){
    if(!live||pending.has(name))return;
    pending.add(name);
    loader.load('assets/models/aurora-'+name+'.glb',({scene:model,animations})=>{
      if(!live)return;
      model.traverse(o=>enamel(o,name));
      const pose=playFrames(new T.AnimationMixer(model),animations[0]);
      rigs.set(name,{model,pose});
    },undefined,release);
  }
  function render(name,frame,angle,elev,span,up,size){
    if(!live||context.isContextLost())return;
    const rig=rigs.get(name);
    if(!rig){request(name);return;}
    if(rig!==active){
      if(active)scene.remove(active.model);
      scene.add(rig.model);
      active=rig;
    }
    if(canvas.width!==size||canvas.height!==size)renderer.setSize(size,size,false);
    view.right=view.top=span/2;
    view.left=view.bottom=-view.top;
    focus.set(0,up,0);
    view.position.set(Math.sin(angle)*Math.cos(elev),Math.sin(elev),
      Math.cos(angle)*Math.cos(elev)).multiplyScalar(2400).add(focus);
    view.lookAt(focus);
    view.updateProjectionMatrix();
    rig.pose(frame);
    try{renderer.render(scene,view);return canvas;}
    catch{release();}
  }
  return {render,request,ready:name=>rigs.has(name)};
}
