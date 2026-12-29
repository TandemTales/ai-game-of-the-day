import { playFrames } from '../../../src/rig-time.js';
import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';

const modelUrl=new URL('../models/sovereign.glb',import.meta.url).href;
export async function loadSovereign() {
  const {scene,animations}=await new GLTFLoader().loadAsync(modelUrl);
  const root=new T.Group();
  root.name='sovereign-armature';
  root.add(scene);
  const size=.059;
  scene.scale.setScalar(size);
  scene.position.y=373*size;
  const mixer=new T.AnimationMixer(scene);
  const pose=playFrames(mixer,animations[0]);
  const turrets=['Port','Starboard'].map(name=>scene.getObjectByName(name));
  const eye=new T.Object3D();
  eye.position.set(0,201,-23);
  scene.getObjectByName('Hull').add(eye);
  const lamp=new T.PointLight(0xff761a,110,13,2);
  lamp.position.set(0,65,0);
  eye.add(lamp);
  const hot=new T.Color('#ff7402'),cool=new T.Color('#0affef');
  const bezel=new T.Mesh(new T.TorusGeometry(47,3,6,36),new T.MeshBasicMaterial({color:hot,toneMapped:false,fog:false}));
  bezel.rotation.x=Math.PI/2;
  bezel.position.y=-14;
  eye.add(bezel);
  const aperture=new T.Mesh(new T.CircleGeometry(17,32),new T.MeshBasicMaterial({color:'#fff8bf',toneMapped:false,fog:false,side:T.DoubleSide}));
  aperture.rotation.x=-Math.PI/2;
  eye.add(aperture);
  let glass;
  scene.traverse(part=>{
    if(!part.isMesh)return;
    part.frustumCulled=false;
    part.castShadow=true;
    part.receiveShadow=true;
    const mat=part.material;
    if(mat.name==='Luminous glass'){
      glass=mat;
      glass.vertexColors=false;
      glass.toneMapped=false;
      glass.fog=false;
    }else{
      mat.roughness=.39;
      mat.metalness=.34;
      mat.color.multiplyScalar(1.43);
    }
  });
  let last=-1, heading=0;
  function update(enemy,t,attack,active){
    const dt=Math.min(.15,Math.max(0,t-last));
    if(last<0 || last>t) heading=0;
    last=t;
    // The 40-frame stride is baked as a diagonal gait. Flex the shoulder
    // joints on actual siege attacks, never from a speculative cooldown.
    pose(active && enemy.alive ? 5+(t*11)%40 : 1);
    const yaw=enemy.angle-heading;
    if(active && enemy.alive) heading+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*(1-Math.exp(-dt*.83));
    scene.rotation.y=Math.PI+heading;
    for(const [i,gun] of turrets.entries()) {
      gun.rotation.x=attack*.33;
      gun.rotation.z=(i===0?-1:1)*(.26+.1*attack);
      gun.position.y=18-attack*18;
    }
    const color=enemy.exposed?cool:hot;
    glass.color.setScalar(.015);
    glass.emissive.copy(color);
    glass.emissiveIntensity=!active?.28:enemy.exposed?1.18+Math.sin(t*6)*.2:1+attack*.62;
    bezel.material.color.copy(color);
    aperture.material.color.set(enemy.exposed?0xdeffff:0xffde62);
    aperture.scale.setScalar(enemy.exposed?1.2+.12*Math.sin(t*6):.82+.18*attack);
    lamp.color.copy(color);
    lamp.intensity=!active?0:enemy.exposed?265:142+attack*148;
  }
  function dispose() {
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    scene.traverse(part=>{
      if (!part.isMesh) return;
      part.geometry.dispose();
      part.material.dispose();
      part.skeleton?.dispose();
    });
  }
  return {root,update,dispose,eye};
}
