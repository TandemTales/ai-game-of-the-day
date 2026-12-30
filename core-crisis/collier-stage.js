// The game and the title share a WebGL context. An orthographic camera
// maps the Blender tread, recoil and jet nozzles into 2D game coordinates.
import * as T from 'three';
import {GLTFLoader} from '../src/vendor/three/loaders/GLTFLoader.js';
import {playFrames} from '../src/rig-time.js';
import {lighting} from '../src/studio-lights.js';

export async function loadRunner(canvas,context,lost) {
  const {scene:runner,animations}=await new GLTFLoader().loadAsync('assets/models/collier.glb');
  const pose=playFrames(new T.AnimationMixer(runner),animations[0]);
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  const scene=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,5800);
  scene.environment=lighting({
    ambient:[.174,.143,.14],
    disks:[
      [.581,-.91,1,70,0xfff2e1],[-.94,-.74,.6,33,0xfff4ea],
      [.3,-1.21,.19,20,0xfff5ef],[.3,1.22,.74,46,0xffefd9],[-.16,-.5,-.73,7,0xffcda1]
    ]
  });
  scene.environmentIntensity=2**(-.44);
  runner.traverse(obj=>{
    if(!obj.isMesh)return;
    obj.frustumCulled=false;
    for(const m of [].concat(obj.material)){
      if(m.name==='Luminous glass'){
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity=.17;
        m.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
            #include <emissivemap_fragment>
            // The green beacon has an ebonite edge at grazing angles.
            if(diffuseColor.g>diffuseColor.r*1.7 && diffuseColor.b<.8) {
              float rim = smoothstep(.53,.68,abs(normal.z));
              totalEmissiveRadiance*=diffuseColor.rgb*rim*2.1;
              diffuseColor.rgb=mix(vec3(.025,.019,.018),diffuseColor.rgb,rim);
            } else {
              totalEmissiveRadiance*=diffuseColor.rgb;
            }
          `);
        };
      }
    }
  });
  scene.add(runner);
  renderer.setClearColor(0,0);
  const focus=new T.Vector3();
  // Keep the last pose across a pause even when the WebGL backbuffer clears.
  const copy=document.createElement('canvas').getContext('2d');
  let previous,live=true;
  function release(){
    if(!live)return;
    live=false;
    runner.traverse(o=>{
      if(o.isMesh){
        for(const m of [].concat(o.material))m.dispose();
        o.geometry.dispose();
        o.skeleton?.dispose();
      }
    });
    scene.environment.dispose();
    renderer.dispose();
    lost();
  }
  canvas.addEventListener('webglcontextlost',release,{once:true});
  return (ctx,spec,x,y,w,h)=>{
    if(!live||context.isContextLost())return false;
    const {frame,angle,elevation,span,up}=spec;
    const W=up?224:Math.min(896,Math.round(w));
    const H=up?224:Math.min(1280,Math.round(h));
    const key=[W,H,angle,frame,up].join('/');
    if(previous!==key){
      if(canvas.width!==W||canvas.height!==H){
        renderer.setSize(W,H,false);
        copy.canvas.width=W;copy.canvas.height=H;
        copy.globalCompositeOperation='copy';
      }
      view.top=span/2;view.bottom=-view.top;
      view.right=span*w/h/2;view.left=-view.right;
      focus.set(0,up,0);
      view.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),
        Math.cos(angle)*Math.cos(elevation)).multiplyScalar(2400).add(focus);
      view.lookAt(focus);view.updateProjectionMatrix();
      pose(frame);
      try{
        renderer.render(scene,view);
        copy.drawImage(canvas,0,0);
        previous=key;
      }catch{release();return false;}
    }
    ctx.drawImage(copy.canvas,x,y,w,h);
    return true;
  };
}
