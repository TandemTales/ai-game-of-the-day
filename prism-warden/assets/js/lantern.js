// Reusable orthographic camera for the abbey turntable and world-space actors.
// The lighting faces the room, independent of which way Sera aims her mirror.
import * as T from 'three';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../../src/vendor/three/utils/SkeletonUtils.js';

export function open(holder,force,notify) {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if (!context) return;
  const info=context.getExtension('WEBGL_debug_renderer_info');
  const software=!!(info&&/swiftshader|llvmpipe|software|WARP/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL)));
  const engine=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  engine.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.1,12);
  const loader=new GLTFLoader(),data={},pool={},requests={};
  const sun=(color,power,x,y,z)=>{
    const lamp=new T.DirectionalLight(color,power);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  };
  scene.add(new T.HemisphereLight(0xfff7ed,0xffdbc0,1.8));
  sun(0xfff1d5,3.35,-4,5,5);
  sun(0xd9faff,1.5,5,3,3);
  sun(0xffd69a,4.3,5,5,-4);
  sun(0x9deaff,2.1,-5,3,-5);

  function load(name) {
    if (requests[name]) return;
    requests[name]=loader.loadAsync('assets/models/'+name+'.glb').then(model=>{
      if (!model.animations.length) return;
      model.scene.traverse(obj=>{
        if (!obj.isMesh) return;
        obj.frustumCulled=false;
        for (const surface of [].concat(obj.material)) {
          // Globe, beacon, guard and eye lights are different vertex tints.
          if (surface.name.startsWith('Luminous')) {
            surface.emissive.set(0xffffff);
            surface.emissiveIntensity=.68;
            surface.onBeforeCompile=shader=>{
              shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
            };
          }
        }
      });
      pool[name]=[];
      data[name]=model;
      notify();
    }).catch(()=>{ /* A Cycles portrait and pose sheet exist for every actor. */ });
  }
  function cast(name,index,x,y,span,yaw,pitch,frame) {
    if (!data[name]) { load(name);return false; }
    let item=pool[name][index];
    if (!item) {
      const actor=clone(data[name].scene),root=new T.Group();
      root.add(actor);
      scene.add(root);
      const mixer=new T.AnimationMixer(actor);
      mixer.clipAction(data[name].animations[0]).play();
      item=pool[name][index]={root,mixer};
    }
    item.root.visible=true;
    item.root.position.set(x,y,0).applyQuaternion(camera.quaternion);
    item.root.rotation.set(pitch,Math.PI+yaw,0,'XYZ');
    item.root.scale.setScalar(1/span);
    item.mixer.setTime(frame/24);
    return true;
  }
  function reset(width,height,pitch,view) {
    if (canvas.width!==width || canvas.height!==height) engine.setSize(width,height,false);
    for (const name in pool) for (const slot of pool[name]) slot.root.visible=false;
    camera.top=view/2;
    camera.bottom=-camera.top;
    camera.right=camera.top*width/height;
    camera.left=-camera.right;
    camera.position.set(0,5*Math.sin(pitch),5*Math.cos(pitch));
    camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
  }

  let ready=true,exhibiting=false,slow=0,offline=software&&!force;
  function leave() {
    if (!exhibiting) return;
    exhibiting=false;
    canvas.remove();
    holder.classList.remove('model-live');
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault(); ready=false; leave();notify();});
  canvas.addEventListener('webglcontextrestored',()=>{ ready=true;notify(); });
  function portrait(name,yaw,pitch,frame,span) {
    if (!ready) return false;
    if (!data[name]) {load(name);return false;}
    const max=software?558:1536;
    const n=Math.min(max,Math.ceil(holder.clientHeight*Math.min(2,devicePixelRatio)));
    reset(n,n,pitch,1);
    cast(name,0,0,0,span,yaw,0,frame);
    engine.render(scene,camera);
    if (!exhibiting) holder.append(canvas);
    exhibiting=true;
    holder.classList.add('model-live');
    return true;
  }
  const output=new Map();
  function battle(actors,scale,elapsed) {
    leave();
    output.clear();
    if (!ready || offline || !actors.size) return output;
    if (elapsed>36) slow++; else slow=Math.max(0,slow-1);
    if (!force&&slow>46) { offline=true;return output; }
    const cols=Math.ceil(Math.sqrt(actors.size)),rows=Math.ceil(actors.size/cols);
    const tile=Math.max(128,Math.min(336,32*Math.ceil(scale*5.8)));
    reset(cols*tile,rows*tile,.49,rows);
    const counts={};
    for (const [actor,p] of actors) {
      const i=output.size%cols,j=Math.floor(output.size/cols);
      const n=counts[p.key]||0;
      const cfg=PW.film[p.key];
      if (cast(p.key,n,i+.5-cols*.5,rows*.5-j-.5,cfg.span,p.turn,(cfg.pitch??.49)-.49,p.frame)) {
        output.set(actor,[canvas,i*tile,j*tile,tile,tile]);
        counts[p.key]=n+1;
      }
    }
    if (output.size) engine.render(scene,camera);
    return output;
  }
  return {battle,portrait,software,leave,get live(){return ready&&!offline;}};
}
