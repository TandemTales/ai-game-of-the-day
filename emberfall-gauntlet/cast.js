import { playFrames } from '../src/rig-time.js';
import * as T from 'three';
import { clone } from '../src/vendor/three/utils/SkeletonUtils.js';

const pi=Math.PI;
const floor={fighter:835,rogue:866,wizard:839,thorn:849,cleaver:828,cinder:793,goat:798,
  bog:739,oak:838,queen:844,kraken:792,maw:680,sun:756};
function lights(scene,hall){
  scene.add(new T.HemisphereLight(0xffede1,0x9a8ad0,hall?1.94:1.7));
  const rim=new T.DirectionalLight(0x72cfff,hall?3.4:2.02);
  rim.position.set(6,2.8,-7);
  const key=new T.DirectionalLight(0xffe6be,hall?3.13:2.64);
  key.position.set(-4,7,4);
  const edge=new T.DirectionalLight(0xff992d,hall?3.36:1.34);
  edge.position.set(-5,2,-6);
  scene.add(key,rim,edge);
  return {key,rim,edge};
}
function feather(){
  const c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d'),r=ctx.createRadialGradient(48,48,3,48,48,48);
  for(const [stop,alpha] of [[0,.94],[.38,.62],[.68,.29],[1,0]])r.addColorStop(stop,'rgba(255,255,255,'+alpha+')');
  ctx.fillStyle=r;ctx.fillRect(0,0,96,96);
  return new T.CanvasTexture(c);
}
const soft=feather();
const shadowPlane=new T.PlaneGeometry(1,1).rotateX(-pi/2);
const umbra=new T.MeshBasicMaterial({map:soft,color:0x09071a,transparent:true,opacity:.81,depthWrite:false});
function figure(id,model){
  const flesh=clone(model.scene);
  const mixer=new T.AnimationMixer(flesh);
  const pose=playFrames(mixer,model.animations[0]);
  const rig=new T.Group(),body=new T.Group();
  const shadow=new T.Mesh(shadowPlane,umbra);
  shadow.scale.set(.98,1,.55);
  shadow.position.y=.012;
  flesh.traverse(m=>{if(m.isMesh)m.frustumCulled=false;});
  const unit=1/(floor[id]-20);
  flesh.scale.setScalar(unit);
  flesh.position.y=(floor[id]-420)*unit;
  rig.add(flesh);
  body.add(shadow,rig);
  return {body,rig,pose};
}

function camera(cam,w,h,x,y,z,pitch,dist) {
  cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2;
  cam.updateProjectionMatrix();
  cam.position.set(x,y+dist*Math.sin(pitch),z+dist*Math.cos(pitch));
  cam.lookAt(x,y,z);
}

export { lights, soft, shadowPlane, figure, camera };
