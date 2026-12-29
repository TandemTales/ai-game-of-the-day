// The boathouse uses the original skinned models. Play one interval of the
// shared action timeline and allow an unrestricted orbit around the cast.
import { playFrames } from '../src/rig-time.js';
import * as T from 'three';
import { order, sizes } from './framing.js';
import { GLTFLoader } from '../src/vendor/three/loaders/GLTFLoader.js';

const animation = {
  idle:[1,48], walk:[49,72], quick:[73,88], heavy:[89,112], special:[113,144],
  hurt:[145,156], block:[157,176], air:[177,200], death:[201,232], win:[233,264]
};
function dispose(model) {
  if (!model) return;
  model.scene.traverse(object => {
    if (!object.isMesh) return;
    object.skeleton?.dispose();
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(m => m.dispose());
  });
}

export function showcase(holder, fallback) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,10);
  const loader = new GLTFLoader();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const orbit = new T.Group();
  const surface=document.createElement('canvas');
  const context=surface.getContext('webgl2',{alpha:true,antialias:true});
  if (!context) throw Error('WebGL unavailable');
  const renderer = new T.WebGLRenderer({canvas:surface,context,antialias:true,alpha:true});
  renderer.setClearColor(0,0);
  const lamp = new T.DirectionalLight(0xffdda2,3.25);
  lamp.position.set(-4,6,5);
  const rim = new T.DirectionalLight(0x75d7ff,4.1);
  rim.position.set(6,3,-5);
  const kicker = new T.DirectionalLight(0xfca24c,2.9);
  kicker.position.set(-6,1,-6);
  scene.add(orbit, new T.HemisphereLight(0xfff3ec,0x9587c0,2.12),lamp,rim,kicker);
  holder.append(surface);
  let lens, current, mixer, samplePose, serial=0, yaw, pitch, drag, still, frame, start, previous, req;
  let selected='', clip='idle', clipStart=0, needsUpdate=true;
  function release() {
    cancelAnimationFrame(req);
    if (current) {
      orbit.remove(current.scene);
      mixer.stopAllAction();
      mixer.uncacheRoot(current.scene);
      dispose(current);
      current=mixer=samplePose=null;
      renderer.renderLists.dispose();
    }
    serial++;
    surface.hidden=true;
    holder.classList.remove('three');
  }
  async function pick(id) {
    release();
    const ticket=serial;
    selected=id;
    lens=null;
    drag=null;
    let model;
    try {
      model=await loader.loadAsync('assets/models/'+id+'.glb');
      if (ticket!==serial) return dispose(model);
      if (!model.animations.length || renderer.getContext().isContextLost()) throw Error();
      current=model;
      model.scene.traverse(m=>{ if (m.isMesh) m.frustumCulled=false; });
      model.scene.scale.setScalar(1/816);
      model.scene.position.y=416/816;
      mixer=new T.AnimationMixer(model.scene);
      samplePose=playFrames(mixer,model.animations[0]);
      orbit.add(model.scene);
      start=performance.now();
      yaw=Math.PI+.35;
      pitch=.115;
      clip='idle';
      clipStart=previous=0;
      frame=1;
      still=false;
      needsUpdate=true;
      tick(start);
    } catch {
      if (ticket!==serial) return;
      if (current) release();
      else dispose(model);
      fallback(id);
    }
  }

  function tick(now) {
    if (!current) return;
    req=requestAnimationFrame(tick);
    const width=holder.clientWidth, height=holder.clientHeight;
    if (!width || !height || document.hidden) return;
    const stop=reduce.matches && clip==='idle';
    const device=Math.min(2,devicePixelRatio||1,864/height,1100/width);
    const w=Math.round(width*device), h=Math.round(height*device);
    if (surface.width!==w || surface.height!==h) {
      renderer.setSize(w,h,false);
      needsUpdate=true;
    }
    if (!needsUpdate && (stop || now-previous < 1000/32)) return;
    previous=now;
    needsUpdate=false;
    const t=Math.max(0,now-start)*.001;
    if (!stop) {
      const [first,last]=animation[clip];
      const n=Math.max(0,now-clipStart)*.024;
      if (clip==='idle') frame=1+(24*t)%47;
      else if (n >= last-first) { clip='idle'; frame=1; }
      else frame=first+n;
    }
    orbit.rotation.y=yaw+(still || stop ? 0 : .135*Math.sin(t*.67));
    samplePose(frame);
    // The widest pose is often a staff tip or a wing rather than the body.
    // Use the full sweep of this action for a stable frame at every yaw.
    const sample=sizes[selected][Math.max(0,order.indexOf(clip))];
    const [breadth,ceiling,floor]=sample;
    const margin=Math.max(0,Math.abs(Math.sin(pitch))-Math.sin(.115))*breadth/200;
    const top=Math.max(1.063,ceiling/100+margin), bottom=Math.min(-.086,floor/100-margin);
    const needed=Math.max(top-bottom+.083,(breadth/100+.105)*h/w);
    const center=(bottom+.092*needed+needed*.5-.09);
    const amount=clip==='idle' ? .21 : .55;
    const span=lens ? Math.max(needed-.012,T.MathUtils.lerp(lens.span,needed,amount)) : needed;
    const mid=lens ? T.MathUtils.clamp(T.MathUtils.lerp(lens.mid,center,amount),
      top+.028-span/2,bottom-.028+span/2) : T.MathUtils.clamp(center,top+.028-span/2,bottom-.028+span/2);
    lens={span,mid};
    holder.style.setProperty('--anchor',((.5-mid/span)*100).toFixed(1)+'%');
    const focus=mid/Math.cos(pitch);
    camera.left=-span*w/h/2;
    camera.right=-camera.left;
    camera.top=span/2;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    camera.position.set(0,focus+3*Math.sin(pitch),3*Math.cos(pitch));
    camera.lookAt(0,focus,0);
    renderer.render(scene,camera);
    surface.hidden=false;
    holder.classList.add('three');
  }
  holder.addEventListener('pointerdown',e=>{
    if (!current || e.button!==0) return;
    still=true;
    drag={x:e.clientX,y:e.clientY,a:yaw,b:pitch,id:e.pointerId};
    holder.setPointerCapture(e.pointerId);
  });
  holder.addEventListener('pointermove',e=>{
    if (!drag || drag.id!==e.pointerId) return;
    yaw=drag.a+(e.clientX-drag.x)*.014;
    pitch=T.MathUtils.clamp(drag.b-(e.clientY-drag.y)*.005,-.32,.75);
    needsUpdate=true;
  });
  holder.addEventListener('lostpointercapture',()=>{drag=null;});
  surface.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    release();
    fallback(selected,true);
  });
  return {
    pick, release,
    action(id) {
      if (!current || !animation[id]) return false;
      clip=id;
      clipStart=performance.now();
      needsUpdate=true;
      return true;
    },
    turn(delta) {
      if (!current) return;
      yaw+=delta*Math.PI/4;
      still=needsUpdate=true;
    }
  };
}
