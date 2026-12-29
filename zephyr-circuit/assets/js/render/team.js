/* A single copy of each animated racer follows its spot in the field through
   the paddock and all three rounds. A missing asset keeps the procedural kart. */
import { loopClip } from '../../../../src/rig-time.js';
import * as T from 'three';
import { GLTFLoader } from '../../../../src/vendor/three/loaders/GLTFLoader.js';

const pilots = new Map(), loader = new GLTFLoader();
const chassisScale = 1 / 225;
let shadowMap;
function contactPatch() {
  if (!shadowMap) {
    const canvas = document.createElement('canvas');
    canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d');
    const gradient=ctx.createRadialGradient(48,48,0,48,48,47);
    gradient.addColorStop(0, '#15122ef0');
    gradient.addColorStop(.59, '#110b22c0');
    gradient.addColorStop(.83, '#120d243c');
    gradient.addColorStop(1, '#10082500');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,96,96);
    shadowMap=new T.CanvasTexture(canvas);
    shadowMap.colorSpace=T.SRGBColorSpace;
  }
  const shade=new T.Mesh(new T.PlaneGeometry(4.7,5.6),
    new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.78}));
  shade.name='contact-shadow';
  shade.rotation.x=-Math.PI/2;
  shade.position.y=.072;
  shade.renderOrder=-1;
  return shade;
}

async function loadRacer(id) {
  const data=await loader.loadAsync(new URL('../../models/'+id+'.glb',import.meta.url).href);
  const model=data.scene;
  model.name='Sky team · '+id;
  model.scale.setScalar(chassisScale);
  model.position.y=338*chassisScale;
  model.rotation.y=Math.PI;
  model.updateMatrixWorld(true);
  model.traverse(o=>{
    if(!o.isMesh)return;
    o.geometry.__shared=true;
    o.castShadow=true;
    // Local-space bounds include the animated crest and the steering lock.
    // Without these, all eight skins were drawn even behind the camera.
    o.computeBoundingSphere();
    o.boundingSphere.radius*=1.2;
    o.frustumCulled=true;
    const m=o.material;
    if(m.name==='Luminous glass') {
      m.metalness=.04;
      m.color.multiplyScalar(1.65);
      m.roughness=.18;
      m.toneMapped=false;
    } else {
      m.metalness=.27;
      m.roughness=.22;
      m.color.multiplyScalar(1.12);
    }
  });
  const mixer=new T.AnimationMixer(model);
  mixer.clipAction(loopClip(data.animations[0])).play();
  const bone=name=>model.getObjectByName(name);
  const wheels=['FrontLeft','FrontRight','BackLeft','BackRight'].map(name=>({
    spin:bone(name),strut:bone('Strut'+name)
  }));
  const pilot=bone('Pilot'),helmet=bone('Helmet'),handle=bone('Handlebars');
  let clock=0;
  return {model,animate(dt,speed,slip,spin,menu){
    clock+=dt*(menu ? .62:.54+speed*.86);
    mixer.setTime(clock);
    // World distance sets tire RPM. The authored action keeps lift, pilot
    // sway, helmet motion, fabrics and the suspension linked as one pose.
    for(let i=0;i<4;i++){
      const {strut,spin:wheel}=wheels[i];
      wheel.rotation.set(menu?0:-spin*(i<2?1.14:.91),0,0);
      strut.rotation.set(0,0,i<2?(menu ? .07:T.MathUtils.clamp(slip*.6,-.47,.47)):0);
    }
    if(!menu) {
      pilot.rotateY(T.MathUtils.clamp(-slip*.31,-.26,.26));
      helmet.rotateZ(T.MathUtils.clamp(slip*.23,-.18,.18));
      handle.rotateY(T.MathUtils.clamp(slip*.55,-.29,.29));
    }
  }};
}

export function assemble(root,id) {
  const state=root.userData;
  state.basic=root.children.filter(c=>!state.sparks.includes(c)&&c!==state.flame);
  state.shade=contactPatch();
  root.add(state.shade);
  if(!pilots.has(id))pilots.set(id,loadRacer(id).catch(()=>null));
  pilots.get(id).then(racer=>{
    if(!racer||!root.parent)return;
    root.add(racer.model);
    state.racer=racer;
    for(const o of state.basic)o.visible=false;
  });
}

export function drive(state,kart,dt,speed){
  const racer=state.racer;
  state.shade.visible=!kart.falling && (!kart._proj || kart.y-kart._proj.surfaceY<.4);
  if(!racer)return;
  racer.animate(dt,speed,kart.slip,state.spin,false);
}

/* The rotatable plinth borrows the actual kart from the grid. No separate
   context, duplicate copy of the animation rig or race simulation. */
export class Paddock {
  constructor(stage) {
    this.stage=stage;
    const scene=this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-5,5,5,-5,.1,140);
    this.camera.position.set(0,4.6,15);
    this.camera.lookAt(0,1.2,0);
    scene.background=new T.Color(0x479cd9);
    new T.TextureLoader().load(new URL('../../art/gullwing.webp',import.meta.url).href,map=>{
      map.colorSpace=T.SRGBColorSpace;
      map.wrapS=T.ClampToEdgeWrapping;
      scene.background=map;
    });
    scene.add(new T.HemisphereLight(0xfff5f1,0xc7c5e4,1.42));
    const key=new T.DirectionalLight(0xfff2d6,2.25);
    key.position.set(-4,6,4);scene.add(key);
    const rim=new T.DirectionalLight(0xffdec6,2.3);
    rim.position.set(4,3,-6);scene.add(rim);
    const fill=new T.DirectionalLight(0xcef5ff,1.05);
    fill.position.set(4,1,2);scene.add(fill);
    const deck=(r,h,y,mat)=>{
      const obj=new T.Mesh(new T.CylinderGeometry(r,r,h,96),mat);
      obj.position.y=y;
      scene.add(obj);
      return obj;
    };
    deck(3.15,1.8,-1.29,new T.MeshStandardMaterial({color:0x1c2945,metalness:.52}));
    deck(3.25,.12,-.4,new T.MeshStandardMaterial({color:0xffb051,metalness:.4}));
    deck(3.24,.3,-.2,new T.MeshStandardMaterial({color:0x364c70}));
    deck(3.22,.07,-.04,new T.MeshStandardMaterial({color:0xfff1cb,roughness:.42}));
    this.rim=new T.Mesh(new T.TorusGeometry(2.87,.032,8,104),new T.MeshBasicMaterial({color:0xff6622}));
    this.rim.rotation.x=-Math.PI/2;
    scene.add(this.rim);
    const transform=new T.Object3D();
    const block=new T.BoxGeometry(.042,.01,.136);
    const ink=new T.MeshBasicMaterial({color:0x4c6388});
    const markers=new T.InstancedMesh(block,ink,64);
    for(let i=0;i<64;i++){
      const angle=Math.PI*i/32;
      transform.rotation.y=angle;
      transform.position.set(3.05*Math.sin(angle),0,3.05*Math.cos(angle));
      transform.updateMatrix();
      markers.setMatrixAt(i,transform.matrix);
    }
    scene.add(markers);
    this.angle=-.67;
  }
  render(karts,ui,time,dt){
    const {camera,scene,stage}=this;
    const kart=karts.find(k=>k.userData.id===ui.racer)||karts[karts.length-1];
    if(this.kart!==kart) {
      if(this.kart)this.release();
      this.kart=kart;
      scene.add(kart);
      this.angle=-.85;
      this.rim.material.color.setHex(window.ZC.Race.ROSTER.find(o=>o.id===kart.userData.id).colour);
    }
    const state=kart.userData;
    kart.position.set(0,0,0);
    this.angle+=((ui.turn||0)-.6+.115*Math.sin(time*.83)-this.angle)*(1-Math.exp(-10*dt));
    kart.rotation.set(0,this.angle,0);
    state.shade.visible=true;
    if(state.racer)state.racer.animate(dt,0,0,0,true);
    const area=ui.display.getBoundingClientRect(),w=innerWidth,h=innerHeight;
    const scale=Math.max(.001,Math.min(area.width/5.02,area.height/4.29));
    const x=area.x+area.width*.5,y=area.y+area.height*.5;
    camera.left=-x/scale;camera.right=(w-x)/scale;
    camera.top=y/scale;camera.bottom=(y-h)/scale;
    camera.updateProjectionMatrix();
    scene.environment=stage.scene.environment;
    if(scene.background.isTexture){
      const map=scene.background, fit=w/h/(map.image.width/map.image.height);
      map.repeat.set(Math.min(fit,1),Math.min(1/fit,1));
      map.offset.set((1-map.repeat.x)*.7,(1-map.repeat.y)*.45);
    }
    stage.renderer.render(scene,camera);
  }
  release(){
    if(!this.kart)return;
    this.stage.scene.add(this.kart);
    this.kart=null;
  }
}
