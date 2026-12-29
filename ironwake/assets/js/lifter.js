import * as T from './vendor/three.module.min.js';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';

// The Blender action includes four independently sampled movements. The axle
// faces the direction of travel while the cab, ram and gun follow the aim.
export async function loadLifter() {
  const data = await new GLTFLoader().loadAsync(new URL('../models/tug.glb',import.meta.url).href);
  const root = new T.Group();
  const model = data.scene;
  root.name = 'dockyard-lifter';
  root.add(model);
  const scale = .0066;
  model.scale.setScalar(scale);
  model.position.y = 313*scale;
  const axle = model.getObjectByName('Axle');
  const cannon = model.getObjectByName('Bore');
  let glass;
  model.traverse(part=>{
    if (!part.isMesh) return;
    part.frustumCulled = false;
    part.castShadow = true;
    part.receiveShadow = true;
    part.material.side=T.DoubleSide;
    const mat=part.material;
    if (mat.name==='Luminous glass') {
      glass=mat;
      mat.metalness=.06;
      mat.color.multiplyScalar(1.35);
    } else {
      mat.metalness=.23;
      mat.roughness=.44;
      mat.color.multiplyScalar(1.32);
    }
  });
  const tracks = [];
  for (const track of data.animations[0].tracks) {
    const bind = T.PropertyBinding.parseTrackName(track.name);
    const node = model.getObjectByName(bind.nodeName);
    const channel = /^(Ram|Sleeve)/.test(node.name) ? 'punch' : node===cannon ? 'fire' : 'walk';
    const destination=node[bind.propertyName], curve=track.createInterpolant();
    tracks.push({destination,channel,curve,rest:destination.clone().fromArray(curve.evaluate(0))});
  }
  const nozzle = new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xffeca1}));
  nozzle.position.set(0,318,-9);
  cannon.add(nozzle);
  const flash = new T.PointLight(0xffb354,0,7,2);
  flash.position.set(0,350,0);
  cannon.add(flash);
  const coolant = new T.PointLight(0x42f4ff,3,4,2);
  coolant.position.set(0,1.87,.85);
  root.add(coolant);
  let stride=0, heading=0, last=-1, gait=0;
  const hot = new T.Color(0xe42f09), cool = new T.Color(0x12a5ab);
  const sample={};
  function update(state,vx,vz,speed,scaleUp) {
    const p=state.player, t=state.time||0;
    const dt = Math.min(.1,Math.max(0,t-last));
    const aim = p.angle||0;
    if (last<0 || t<last) { heading=aim; gait=stride=0; }
    if (speed>.04) {
      const turn = Math.atan2(vx,vz)-heading;
      heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-18*dt));
    }
    last=t;
    const recoil = p.weapon==='rail' ? .85 : p.weapon==='heavy' ? .16 : .28;
    const firing = recoil-(p.fireCooldown||0);
    const hit = 1.05-(p.punchCooldown||0);
    const bolt = Math.max(0,1-firing/.1);
    stride=(stride+dt*speed*1.95)%1;
    gait+=(speed-gait)*(1-Math.exp(-18*dt));
    // GLTF time zero is frame 1 of the source at 24 frames/second.
    sample.walk=(4+stride*24)/24;
    sample.fire=(40+Math.min(8,Math.max(0,firing*32)))/24;
    sample.punch=(32+Math.min(8,Math.max(0,hit*25)))/24;
    for (const {destination,channel,curve,rest} of tracks) {
      destination.fromArray(curve.evaluate(sample[channel]));
      if (gait<1 && channel==='walk') {
        if (destination.isQuaternion) destination.slerp(rest,1-gait);
        else if (destination.isVector3) destination.lerp(rest,1-gait);
      }
    }
    axle.rotation.z=heading-aim;
    root.rotation.y=Math.PI+aim;
    root.scale.setScalar(scaleUp);
    root.position.set(p.x,0,p.z);
    const bore = p.weapon==='heavy' ? 1.28 : p.weapon==='rail' ? 1.13 : 1;
    cannon.scale.set(bore,p.weapon==='rail'?1.42:bore,bore);
    nozzle.visible=bolt>0;
    nozzle.scale.set(47*bolt,93*bolt,47*bolt);
    flash.intensity=33*bolt;
    glass.emissive.copy(p.overheated ? hot : cool);
    glass.emissiveIntensity=p.overheated ? .75+.3*Math.sin(t*15) : .4;
    coolant.color.copy(p.overheated ? hot : cool);
    coolant.intensity=p.overheated ? 7+2*Math.sin(t*15) : 4+.75*Math.sin(t*5);
  }
  function dispose() {
    root.traverse(part=>{
      if (!part.isMesh) return;
      part.geometry.dispose();
      part.material.dispose();
      if (part.skeleton) part.skeleton.dispose();
    });
  }
  return {root,update,dispose};
}
