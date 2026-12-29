import { loopClip } from '../../../src/rig-time.js';
import * as T from 'three';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';

// Keep the simulation in table coordinates. Compensate for the projection of
// the playfield so that the painted guides match the contact points exactly.
async function buildTable(LP) {
  const canvas = document.getElementById('cabinet');
  const options = { antialias:true, alpha:false };
  const context = canvas.getContext('webgl2',options);
  if (!context) return;
  const renderer = new T.WebGLRenderer({canvas,context,...options});
  const [print, moth] = await Promise.all([
    new T.TextureLoader().loadAsync('assets/art/atlas.webp'),
    new GLTFLoader().loadAsync('assets/art/moth.glb')
  ]);
  print.colorSpace = T.SRGBColorSpace;
  const scene = new T.Scene();
  const lens = new T.OrthographicCamera(-360,360,540,-540,1,3000);
  lens.position.z = 1500;
  const board = new T.Group();
  board.rotation.x = -.26;
  board.scale.y = 1/Math.cos(board.rotation.x);
  scene.add(board);
  scene.add(new T.HemisphereLight(0xfff5ee,0xffbbae,1.1));
  for (const [color,power,x,y,z] of [
    [0xffe4b6,2.5,-4,7,7],[0x99d3ff,1.6,5,2,4],[0xff9d69,2,3,1,-3],[0xf0bdff,1,-1,-6,3]
  ]) {
    const light = new T.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }

  const box = new T.BoxGeometry();
  const disk = new T.CylinderGeometry(1,1,1,40).rotateX(Math.PI/2);
  const jewel = new T.OctahedronGeometry(1);
  const bulb = new T.SphereGeometry(1,14,10);
  const cap = new T.IcosahedronGeometry(1,1);
  const metal = (color,shininess=50)=>new T.MeshPhongMaterial({color,shininess,specular:0x745033});
  const lamp = color=>new T.MeshBasicMaterial({color});
  const gold = metal('#b66b26'), trim = metal('#ffc365'), black = metal('#100d22',125);
  const enamel = metal('#1d193f'), brass = metal('#69371d'), pearl = lamp('#fff7d6');
  black.specular.set(0x221942);
  enamel.specular.set(0x241750);
  const inlay = lamp('#ffda8d'), ink = lamp('#090624');
  const pulse = LP.targets.map(t=>lamp(t.color));
  const glints = LP.bumpers.map(b=>lamp(b.color));
  const fixed = new Map();
  function mesh(geo,mat,x,y,z,w,h,d,parent,angle=0) {
    const item = new T.Mesh(geo,mat);
    item.position.set(parent ? x : x-360, parent ? -y : 540-y, z);
    item.scale.set(w,h,d);
    item.rotation.z = -angle;
    if (parent) parent.add(item);
    else {
      const key = geo.uuid + mat.uuid;
      if (!fixed.has(key)) fixed.set(key,[]);
      fixed.get(key).push(item);
    }
    return item;
  }
  function anchor(x,y,z) {
    const g = new T.Group();
    g.position.set(x-360,540-y,z);
    board.add(g);
    return g;
  }
  // Draw repeated bulbs, rails, screws and castings in batches.
  function bake() {
    for (const parts of fixed.values()) {
      const group = new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
      parts.forEach((p,i)=>{ p.updateMatrix(); group.setMatrixAt(i,p.matrix); });
      board.add(group);
    }
    fixed.clear();
  }
  function line(x,y,u,v,w,h,z,mat,parent) {
    const a=Math.atan2(v-y,u-x);
    mesh(box,mat,(x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y),w,h,parent,a);
    for (const [cx,cy] of [[x,y],[u,v]]) mesh(disk,mat,cx,cy,z,w/2,w/2,h,parent);
  }
  const table = anchor(360,540,0);
  mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:print,color:0xd7d5eb}),0,0,0,720,1080,1,table);

  const chasers = Array.from({length:9},()=>lamp('#ad6849'));
  for (const [x,y,u,v,r] of [...LP.rails,[59,153,59,708,9],[661,153,661,708,9],[149,69,571,69,9]]) {
    line(x,y+6,u,v+6,r*2+9,3,3,ink);
    line(x,y,u,v,r*2+7,11,8,brass);
    line(x,y,u,v,r*2+3,6,15,gold);
    line(x,y,u,v,r*1.25,4,19,black);
    line(x,y,u,v,r*.54,2,22,inlay);
    for (const [cx,cy] of [[x,y],[u,v]]) {
      mesh(disk,gold,cx,cy,22,r+2,r+2,4);
      mesh(disk,black,cx,cy,25,r-1,r-1,3);
      mesh(bulb,pearl,cx,cy,27,r*.44,r*.44,r*.48);
    }
  }
  for (const k of [0,1]) {
    const mirror = x=>k ? 720-x : x;
    for (let i=0;i<24;i++) {
      const x=mirror(29), y=162+i*32;
      mesh(disk,black,x,y,4,8,8,5);
      mesh(disk,gold,x,y,7,6,6,3);
      mesh(bulb,chasers[i%9],x,y,11,4.7,4.7,4.7);
    }
    for (let i=0;i<3;i++) {
      const x=mirror(110), y=173+i*31;
      for (const side of [-1,1]) {
        line(x,y,x+side*10,y+12,8,2,3,ink);
        line(x,y,x+side*10,y+12,4,2,5,pulse[k*2]);
      }
    }
    // Enamel apron and pinstripes outside the ball return.
    for (const [x,y,u,v,w] of [[67,807,90,860,7],[89,860,188,951,7],[45,930,135,1016,4],[123,942,223,1034,2]]) {
      line(mirror(x),y,mirror(u),v,w+6,4,5,enamel);
      line(mirror(x),y,mirror(u),v,w,2,8,gold);
      line(mirror(x),y,mirror(u),v,w*.38,1,10,pearl);
    }
    for (let j=0;j<4;j++) {
      const xx=mirror(195+33*j), yy=1000+j*13;
      mesh(jewel,trim,xx,yy,9,10,15,7,null,k ? .3 : -.3);
      mesh(jewel,pulse[k*2],xx,yy,14,5,9,5,null,k ? .3 : -.3);
    }
  }
  const rings = new T.TorusGeometry(1,.075,8,44);
  const glass = LP.bumpers.map(({x,y,r,color},i)=>{
    mesh(disk,ink,x,y+7,4,r+6,r+6,5);
    mesh(disk,brass,x,y,10,r+3,r+3,14);
    mesh(disk,trim,x,y,18,r+1,r+1,5);
    mesh(disk,black,x,y,22,r-3,r-3,7);
    mesh(rings,glints[i],x,y,26,r-8,r-8,r-8);
    for (let j=0;j<12;j++) {
      const a=j*Math.PI/6;
      mesh(bulb,pearl,x+(r-8)*Math.sin(a),y+(r-8)*Math.cos(a),30,2.5,2.5,2.5);
    }
    mesh(disk,gold,x,y,22,r-13,r-13,10);
    mesh(disk,enamel,x,y,28,r-17,r-17,4);
    const cut=new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.1,
      specular:0xa0b6e0,shininess:21,flatShading:true});
    const dome=anchor(x,y,31);
    mesh(cap,cut,0,0,0,r-19,r-19,21,dome);
    mesh(jewel,pearl,0,0,21,4,13,3,dome);
    mesh(jewel,pearl,0,0,21,12,4,3,dome);
    return {dome,cut};
  });

  const prisms = LP.targets.map(({x,y,w,h},i)=>{
    x+=w/2; y+=h/2;
    mesh(box,ink,x,y,2,w+4,h+3,2);
    mesh(box,brass,x,y,4,w,h,3);
    mesh(box,black,x,y,6,w-5,h-5,3);
    for (const dx of [-35,0,35]) mesh(jewel,pulse[i],x+dx,y,9,10,7,3);
    const target = anchor(x,y,10);
    mesh(box,gold,0,0,5,w,h,10,target);
    mesh(box,enamel,0,0,11,w-5,h-5,6,target);
    mesh(box,pulse[i],0,0,15,w-12,h-11,4,target);
    for (let n=-3;n<=3;n++) mesh(jewel,n===0 ? pearl : trim,n*16,0,18,8,9,5,target);
    return target;
  });

  const flippers = ['left','right'].map((side,i)=>{
    const {pivot}=LP.flipperPose(side,0);
    const flipper=anchor(pivot.x,pivot.y,13);
    const light=pulse[i*2];
    line(0,0,126,0,30,12,0,black,flipper);
    line(0,0,126,0,27,10,7,gold,flipper);
    line(0,0,126,0,21,6,15,light,flipper);
    line(5,0,123,0,11,5,18,enamel,flipper);
    line(24,0,120,0,4,2,21,pearl,flipper);
    mesh(disk,trim,0,0,15,18,18,16,flipper);
    mesh(disk,black,0,0,24,13,13,4,flipper);
    mesh(cap,light,0,0,27,10,10,6,flipper);
    mesh(bulb,pearl,-3,-3,33,3,3,1,flipper);
    return {side,flipper};
  });

  const balls = [0,1,2].map(i=>{
    const ball = anchor(0,0,0);
    const silver = metal(i ? '#ffb949' : '#abddff',40);
    silver.specular.set('#ffffff');
    silver.emissive.set(i ? '#90550a' : '#12347a');
    mesh(disk,ink,2,5,6,14,13,1,ball);
    mesh(bulb,silver,0,0,20,12,12,12,ball);
    mesh(bulb,pearl,-3,-4,31,4,3,1,ball);
    mesh(rings,i ? pearl : lamp('#ffffff'),0,0,21,12.5,12.5,12.5,ball);
    return ball;
  });
  bake();
  const crown=anchor(360,135,8);
  moth.scene.rotation.y=Math.PI;
  moth.scene.scale.set(.264,.264,.065);
  moth.scene.traverse(part=>{
    if (part.isMesh) {
      part.frustumCulled=false;
      part.material.roughness=.24;
      part.material.metalness=.23;
    }
  });
  crown.add(moth.scene);
  const mixer=new T.AnimationMixer(moth.scene);
  moth.animations.forEach(clip=>mixer.clipAction(loopClip(clip)).play());
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let frame=-1, oldSize=0;
  const white=new T.Color('#fff9d9'), dark=new T.Color('#a24b34'), bright=new T.Color('#7cfff5');
  const colors=LP.bumpers.map(b=>new T.Color(b.color));
  function paint(state,t) {
    const size=Math.min(1440,Math.round(canvas.clientWidth*devicePixelRatio/2)*2);
    if (size>0 && size!==oldSize) {
      renderer.setSize(size,size*1.5,false);
      oldSize=size;
      frame=-1;
    }
    if (state.status!=='playing' && frame===t) return;
    frame=t;
    mixer.setTime(still ? .45 : t*.66);
    chasers.forEach((material,i)=>{
      let step=still ? .6 : Math.max(.12,Math.cos(t*5+i*Math.PI*2/9));
      material.color.copy(dark).lerp(state.multiballTimer>0 ? bright : white,step);
    });
    glass.forEach(({dome,cut},i)=>{
      const hit=state.strikes[i];
      dome.position.z=31-hit*14;
      dome.rotation.z=still ? 0 : .22*Math.sin(t+i);
      cut.emissiveIntensity=.1+hit;
      glints[i].color.copy(colors[i]).lerp(white,hit);
    });
    prisms.forEach((target,i)=>{ target.visible=!state.targets[i] && !state.multiballTimer; });
    flippers.forEach(({side,flipper})=>{ flipper.rotation.z=-LP.flipperPose(side,state.flippers[side]).angle; });
    balls.forEach((item,i)=>{
      const b=state.balls[i];
      item.visible=!!b?.active;
      if (item.visible) item.position.set(b.x-360,540-b.y-5,0);
    });
    renderer.render(scene,lens);
  }
  LP.paint3d=paint;
  canvas.addEventListener('webglcontextlost',()=>{ LP.paint3d=null; });
  canvas.addEventListener('webglcontextrestored',()=>{ frame=-1; LP.paint3d=paint; });
}

buildTable(window.LP).catch(error=>console.warn('Using the illustrated pinball table',error));
