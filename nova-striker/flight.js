import { loopClip } from '../src/rig-time.js';
import * as T from 'three';
import { GLTFLoader } from '../src/vendor/three/loaders/GLTFLoader.js';
import { clone } from '../src/vendor/three/utils/SkeletonUtils.js';

// X and Y are still measured in the simulation's 900 × 600 plane. Keep
// projectiles on top so a banked wing can never obscure incoming fire.
async function createFlightView() {
  const canvas = document.querySelector('#flight');
  if (!canvas.getContext('webgl2', {alpha:true, antialias:true})) return;
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true });
  renderer.setSize(1080,720,false);
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.13;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-450,450,300,-300,1,2500);
  camera.position.z = 1100;
  const loader = new GLTFLoader();
  const [fighter, scarab] = await Promise.all(['striker','brood'].map(
    id => loader.loadAsync('./assets/'+id+'.glb')));
  scene.add(new T.HemisphereLight(0xe6f4ff,0x9badff,1.65));
  function key(tint, power, ...xyz) {
    const l = new T.DirectionalLight(tint,power);
    l.position.set(...xyz);
    scene.add(l);
  }
  key(0xffe9cc,3.25,-4,5,4);
  key(0x72cbff,3.1,4,-1,1);
  key(0xff9d62,1.65,2,-3,-1);

  // Pool the articulated miniatures per hull class. Skeletons and clips are
  // independent. Shared geometry and palette materials stay on the GPU.
  const pools = new Map(), surfaces = new Map();
  const colors = { F:0xffffff, B:0xffbf6b, S:0x71bbff, W:0xfb9fff,
    X1:0xcaffcd, X2:0xffcb8b, X3:0x91e3ff, X4:0xe0acff };
  const spike = new T.ConeGeometry(1,1,6);
  const barrel = new T.CylinderGeometry(.64,1,1,10);
  const gold = new T.MeshStandardMaterial({color:0xed9752,metalness:.35});
  const armor = new T.MeshStandardMaterial({color:0x377874,metalness:.3});
  const core = new T.MeshBasicMaterial({color:0x6cfaff});
  function miniature(type) {
    const model = type === 'pilot' ? fighter : scarab;
    const mesh = clone(model.scene);
    mesh.traverse(obj => {
      if (!obj.isMesh) return;
      const lit = obj.material.name === 'Luminous glass';
      const id = type + lit;
      if (!surfaces.has(id)) {
        const mat = obj.material.clone();
        if (lit) {
          mat.color.setScalar(1.75);
          mat.roughness = .17;
        } else if (colors[type]) {
          mat.color.set(colors[type]).multiplyScalar(1.5);
        }
        surfaces.set(id,mat);
      }
      obj.material = surfaces.get(id);
      obj.frustumCulled = false;
    });
    const root = new T.Group();
    root.add(mesh);
    mesh.rotation.x = Math.PI/2; // Blender +Y is the nose of the interceptor
    const mixer = new T.AnimationMixer(mesh);
    mixer.clipAction(loopClip(model.animations[0])).play();
    const boss = type.startsWith('X');
    function mount(shape,mat,x,y,z,w,h,angle) {
      const part = new T.Mesh(shape,mat);
      part.position.set(x,y,z);
      part.scale.set(w,h,w);
      part.rotation.z = angle;
      root.add(part);
    }
    for (const s of [-1,1]) {
      if (type === 'S' || type === 'W') {
        mount(spike,armor,s*102,50,-6,54,322,s*(type==='S' ? .36 : 1.22));
        mount(spike,gold,s*89,80,-4,30,299,s*(type==='S' ? .36 : 1.22));
      }
      if (type === 'B' || boss) {
        const count = boss ? Number(type[1])+1 : 1;
        for (let j=0; j<count; j++) {
          const a = .42+j*.54;
          const x = s*161*Math.sin(a), y = 151*Math.cos(a);
          mount(barrel,armor,x,y,10,35,198,-s*a);
          mount(j%2 ? barrel : spike,gold,x*1.27,y*1.27,10,19,154,-s*a);
        }
        if (boss) {
          mount(barrel,armor,s*91,-100,28,32,204,s*.21);
          mount(barrel,gold,s*109,-175,28,15,121,s*.21);
          mount(barrel,core,s*118,-232,28,14,21,s*.21);
        }
      }
    }
    scene.add(root);
    return { root, mixer };
  }
  function use(type) {
    if (!pools.has(type)) pools.set(type,{members:[],used:0});
    const p = pools.get(type);
    if (p.used === p.members.length) p.members.push(miniature(type));
    const ship = p.members[p.used++];
    ship.root.visible = true;
    return ship;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Tapered blue engine wash. The muzzle glows are parented to the hull,
  // sharing its hangar rotation and the turn bank, independent of hit testing.
  const flame = new T.ConeGeometry(1,1,12);
  const jet = new T.MeshBasicMaterial({color:0x32bbff,transparent:true,opacity:.64,
    blending:T.AdditiveBlending,depthWrite:false});
  const motors = new T.Group();
  for (const x of [-43,43]) {
    for (const [radius,length,mat] of [[15,104,jet],[8,62,core]]) {
      const cone = new T.Mesh(flame,mat);
      cone.position.set(x,-226-length/2,0);
      cone.scale.set(radius,-length,radius);
      motors.add(cone);
    }
  }
  let bank = 0, lastX = 450, clock = 0;
  function paint(dt,player,visible,foes,intro) {
    clock += dt;
    for (const pool of pools.values()) {
      for (const {root} of pool.members) root.visible = false;
      pool.used = 0;
    }
    const motion = reduced.matches ? 0 : 1;
    if (intro || visible) {
      const {root,mixer} = use('pilot');
      if (!motors.parent) root.add(motors);
      motors.visible = intro;
      motors.scale.y = 1+motion*.02*Math.sin(clock*13);
      if (intro) {
        root.scale.setScalar(.76);
        root.position.set(214,12+motion*9*Math.sin(clock*1.2),0);
        root.rotation.set(-.68,.32+motion*.38*Math.sin(clock*.67),.52,'ZXY');
      } else {
        const target = T.MathUtils.clamp((player.x-lastX)*.00085/Math.max(.008,dt),-.67,.67);
        bank = T.MathUtils.damp(bank,target,9,dt);
        root.position.set(player.x-450,300-player.y,160);
        root.scale.setScalar(.12);
        root.rotation.set(.22,motion*bank,-motion*bank*.23,'ZXY');
      }
      lastX = player.x;
      mixer.update(dt*motion*(intro ? .55 : 1.5));
    }
    if (!intro) for (const e of foes) {
      if (e.hp<=0 || e.y < -e.h*.7 || e.y>600+e.h*.7) continue;
      const {root,mixer} = use(e.type);
      const phase = e.t*e.pat.freq;
      const hull = e.boss ? 540 : 466;
      root.position.set(e.x-450,300-e.y,0);
      root.scale.set(e.w/hull*(e.type==='S' ? .68 : 1),e.h/hull,e.w/hull);
      root.rotation.set(-.18,.32*motion*Math.sin(phase),.11*motion*Math.sin(phase),'ZXY');
      mixer.setTime(motion*e.t*(e.boss ? .67 : 1));
    }
    renderer.render(scene,camera);
  }

  function enable() {
    window.novaView = paint;
    canvas.hidden = false;
  }
  canvas.addEventListener('webglcontextlost', () => { canvas.hidden=true; window.novaView=null; });
  canvas.addEventListener('webglcontextrestored',enable);
  enable();
}

// The Canvas game boots independently, including from offline file URLs.
createFlightView().catch(error => console.warn('Using illustrated ships',error));
