import * as T from 'three';

export const elevation=Math.PI*.25;
const aspect=Math.sin(elevation),tau=Math.PI*2;
// Lights share a few colors with the fireflies, facets and the veining on
// leaves, so every realm has a distinct time of day and optical temperature.
export const palette=[
  {rim:0x7ce6ee,edge:0xffbc65,leaf:[0x144755,0x33785a,0x79a742,0xc9cd55],
    rock:[0x344949,0x72715a,0xaaa577],wood:0x65452e,bloom:0xff8b89,light:0xb8fc97},
  {rim:0xffb640,edge:0xff8544,leaf:[0x255237,0x61812d,0xd16a21,0xfcc344],
    rock:[0x4d4250,0x8d7662,0xd2bc89],wood:0x55302a,bloom:0xf64f1a,light:0xffda5d},
  {rim:0xc49aff,edge:0x5beaff,leaf:[0x20284f,0x284f81,0x7839af,0xee74e0],
    rock:[0x33355a,0x7868b2,0xdb86dc],wood:0x55366f,bloom:0xfc8dd0,light:0x8fffff},
  {rim:0xff553c,edge:0xfa7f38,leaf:[0x232037,0x531f46,0xa3244a,0xed5a2c],
    rock:[0x241e31,0x53314d,0xb44138],wood:0x4c1720,bloom:0xff6818,light:0xff8b21},
  {rim:0x8adaff,edge:0x92b8ff,leaf:[0x183148,0x215476,0x468b99,0xc2eaf0],
    rock:[0x2c3758,0x546982,0xb9d6de],wood:0x392e42,bloom:0xffcf70,light:0x89f1ff}
];
const orb=new T.SphereGeometry(1,8,6),stone=new T.DodecahedronGeometry(1,0);
const canopy=new T.IcosahedronGeometry(1,1);
const stem=new T.CylinderGeometry(.69,1,1,7),spike=new T.ConeGeometry(1,1,6);
const leaf=new T.BufferGeometry();
leaf.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, -1,.42,.25, 0,.49,.46, 1,.42,.25, 0,1,.86
],3));
leaf.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);
leaf.computeVertexNormals();
const foliage=new T.MeshLambertMaterial({side:T.DoubleSide});
const matte=new T.MeshLambertMaterial();
const luminescent=new T.MeshBasicMaterial();
const crystal=new T.OctahedronGeometry(1,0);

// Curve each painted leaf cluster forward a little. Sharing one material per
// sheet keeps the understory, crowns and all the mineral faces inexpensive.
let loaded=0;
export const artRevision=()=>loaded;
const sheets=['canopy','wilds'].map(name=>{
  const texture=new T.TextureLoader().load('./assets/art/'+name+'.webp',()=>loaded++);
  texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map:texture,alphaTest:.48,alphaToCoverage:true});
});
const cards=Array.from({length:4},(_,i)=>{
  const geo=new T.PlaneGeometry(1,1,6,6);
  const {uv,position}=geo.attributes;
  for(let j=0;j<uv.count;j++){
    const x=uv.getX(j),y=uv.getY(j);
    uv.setXY(j,(x*.994+.003+(i%2))*.5,(y*.994+.003+(i<2?1:0))*.5);
    position.setZ(j,.095*Math.sin(Math.PI*x)*Math.sin(Math.PI*y));
  }
  return geo;
});

function planter(group){
  // Batch each botanical shape across the whole board. Rotation is ordered
  // so a single blade can be fanned and bent around a common stem.
  const batches=new Map(),dummy=new T.Object3D();
  const plant=(geo,tint,x,y,z,w,h,d,turn=0,tilt=0,lean=0,material=matte)=>{
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(tilt,turn,lean,'YXZ');
    dummy.updateMatrix();
    if(!batches.has(material))batches.set(material,new Map());
    const geometry=batches.get(material);
    if(!geometry.has(geo))geometry.set(geo,[]);
    geometry.get(geo).push([dummy.matrix.clone(),new T.Color(tint)]);
  };
  function finish(){
    for(const [material,geometry] of batches){
      for(const [geo,rows] of geometry){
        const batch=new T.InstancedMesh(geo,material,rows.length);
        rows.forEach(([matrix,color],i)=>{
          batch.setMatrixAt(i,matrix);
          batch.setColorAt(i,color);
        });
        group.add(batch);
      }
    }
    batches.clear();
  }
  return {plant,finish};
}

export function garden(scene,g,soft,plane){
  const k=g.stage,p=palette[k],group=new T.Group();
  const map=new T.Texture(g.map);
  map.colorSpace=T.SRGBColorSpace;
  map.needsUpdate=true;
  const field=new T.MeshBasicMaterial({map});
  const floor=new T.Mesh(plane,field);
  floor.position.set(512,-.2,512/aspect);
  floor.scale.set(1024,1,1024/aspect);
  const shade=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,opacity:.69});
  const glow=new T.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.38});
  group.add(floor);
  scene.add(group);
  scene.background=new T.Color(p.rock[0]).multiplyScalar(.31);
  const {plant,finish}=planter(group);
  let seed=2049+113*k;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const between=(a,b)=>a+(b-a)*rand();
  function shadow(x,z,r,d=r*.91){
    plant(plane,0x0a0314,x,.18,z,r*3.56,1,d*3.86,0,0,0,shade);
    plant(plane,0x150e20,x+r*.42,.19,z-r*.64,r*2.95,1,4.15*d,-.59,0,0,shade);
  }
  function detail(index,x,y,z,w,h=w,tint=0xffffff,yaw=0,lean=0){
    const paper=sheets[index>>2];
    if(!paper.map.image)return;
    plant(cards[index%4],tint,x,y,z,w,h,(w+h)*.5,yaw,-elevation,lean,paper);
  }
  function rosette(x,z,r,mix=0){
    const turn=rand()*tau;
    for(let j=0;j<9;j++){
      const a=turn+j*2.4,s=r*between(.75,1.14);
      plant(leaf,p.leaf[Math.min(3,mix+Math.floor(j*.27))],x,0,z,s*.32,s*.82,s*.89,a,between(-.39,.22),0,foliage);
    }
  }
  function blossom(x,z,r,c=p.bloom){
    plant(stem,p.leaf[1],x,r*.48,z,r*.061,r,r*.054);
    for(let j=0;j<5;j++){
      plant(leaf,c,x,r*.84,z,r*.19,r*.32,r*.42,j*tau/5,.27,0,foliage);
    }
    plant(orb,p.light,x,r,z,r*.147,r*.11,r*.147,0,0,0,luminescent);
  }
  function toadstool(x,z,h){
    plant(stem,0xe9bc80,x,h*.45,z,h*.17,h,h*.17);
    plant(orb,0xffd592,x,h*.81,z,h*.48,h*.17,h*.48);
    plant(orb,k===2?0xc85dcd:0xdb3924,x,h,z,h*.56,h*.38,h*.53);
    for(let j=0;j<4;j++){
      const a=j*tau/4;
      plant(orb,0xffe5a6,x+Math.sin(a)*h*.33,h*1.269,z+Math.cos(a)*h*.34,h*.101,h*.067,h*.09,a,.39);
    }
  }
  function shard(x,z,r){
    const height=r*between(1.8,3.7);
    plant(crystal,p.rock[2],x,height*.32,z,r*.69,height*.8,r*.62,rand()*tau,.23,rand()*.35);
    plant(crystal,p.light,x-r*.16,height*.8,z+r*.23,r*.15,height*.36,r*.16,0,.19,-.21,luminescent);
    plant(plane,p.light,x,.49,z,r*6,1,r*6,0,0,0,glow);
  }
  function crag(x,z,r){
    plant(stone,p.rock[0],x,r*.33,z,r*1.12,r*.93,r*1.27,rand()*tau,.14,.08);
    plant(stone,p.rock[1],x-r*.09,r*.62,z-r*.12,r*1.02,r*.82,r*1.06,rand()*tau,.13);
    if(k===2||k===3||k===4){
      for(let j=0;j<4;j++)shard(x+.45*r*Math.cos(j*1.6),z+.4*r*Math.sin(j*1.6),r*between(.26,.72));
    }else{
      plant(stone,p.leaf[1],x-r*.2,r*1.18,z,r*.83,r*.33,r*.8,.15,.09,.17);
      rosette(x+r*.25,z+r*.55,r*.64,1);
    }
    for(let j=0;j<4;j++){
      const a=j*2.4;
      plant(stone,p.rock[j%2],x+r*.9*Math.cos(a),r*.22,z+r*Math.sin(a),r*.44,r*.58,r*.4,a,rand()*.26);
    }
    const tint=k===4?0xc6ecff:k===2?0xfbc5ff:k===1?0xffd39c:0xffffff;
    detail(k===3?6:k===2||k===4?5:2,x,r*1.19,z+r*.86,r*3.51,r*3.49,tint,between(-.16,.16),between(-.1,.1));
  }
  function tree(x,z,r){
    const wide=r*1.21;
    const height=r*1.49+14;
    plant(stem,p.wood,x,height*.46,z,r*.54,height,r*.52,.2,0,.157);
    detail(k===2?4:k===4?7:1,x,r*.59,z+r*.6,r*2.97,r*2.35);
    for(let j=0;j<6;j++){
      const a=j*tau/6;
      plant(spike,p.wood,x+r*.43*Math.sin(a),r*.25,z+r*.47*Math.cos(a),r*.17,r*1.14,r*.19,a,1.22);
      detail(k===4?7:1,x+r*.7*Math.sin(a),r*.43,z+r*.99*Math.cos(a),r*1.33,r*1.23,0xf8d9b9);
    }
    if(k===4){
      for(let j=0;j<4;j++){
        const w=r*(1.23-.18*j);
        plant(spike,p.leaf[j%2],x,r*(1.31+j*.6),z,w,r*1.68,w,.4*j);
        plant(spike,p.leaf[3],x,r*(1.57+j*.6),z,w*.89,r*1.52,w*.89,.4*j);
      }
      detail(7,x,height*1.52,z+r*.81,r*4.17,r*4.48);
      return;
    }
    for(let l=0;l<8;l++){
      const a=2.4*l;
      const off=l===7?0:wide*.51;
      const tx=x+Math.sin(a)*off,tz=z+Math.cos(a)*off;
      const y=height+(l===7?r*.56:r*between(-.24,.31));
      const rad=wide*between(.5,.76);
      plant(stem,p.wood,(tx+x)*.5,height*.73,(tz+z)*.5,r*.2,r*.99,r*.21,a,.61);
      plant(canopy,p.leaf[(l%3)?1:2],tx,y,tz,rad,rad*.85,rad,a,.27,.12);
      for(let j=0;j<7;j++){
        const turn=a+2.4*j,dx=Math.cos(turn)*rad*.52,dz=Math.sin(turn)*rad*.52;
        plant(stone,p.leaf[j<5?2:3],tx+dx,y+.53*rad,tz+dz,rad*.47,rad*.42,rad*.49,turn,rand()*.71);
      }
      const tint=k===1?[0xfd9e31,0xff6c29,0xffd686][l%3]:k===0?[0xbcf6ca,0x9ec395,0xffedb3][l%3]:0xf9e8ff;
      detail(k===2?4:0,tx,y+rad*.76,tz+rad*.84,rad*3.06,rad*2.97,tint,between(-.13,.13),between(-.21,.21));
      if(k===0||k===2){
        for(let j=0;j<6;j++){
          const b=a+j*tau/6,rx=tx+Math.sin(b)*rad*.84,rz=tz+Math.cos(b)*rad*.83;
          const length=between(.59,1.12)*rad;
          plant(leaf,p.leaf[j%2+1],rx,y+.2*rad,rz,.24*rad,-length,rad*.42,b,-.45,0,foliage);
          if(j%2===0)plant(crystal,p.light,rx,y-.65*length,rz+rad*.13,1.4,4,1.4,b,0,0,luminescent);
        }
      }
    }
  }
  const blockers=new Set();
  for(const {cx:x,cy,radius:r,object} of g.colliders){
    blockers.add(object);
    const z=cy/aspect;
    shadow(x,z,r*1.3);
    if(object.type.startsWith('tree'))tree(x,z,r);
    else if(object.type.startsWith('rock'))crag(x,z,r);
    else{
      for(let j=0;j<5;j++){
        const a=j*2.4;
        plant(canopy,p.leaf[j%2],x+r*.36*Math.cos(a),r*.45,z+r*.36*Math.sin(a),r*.68,r*.78,r*.72,a,.12);
        blossom(x+r*.59*Math.cos(a),z+r*.65*Math.sin(a),r*between(1.03,1.46));
      }
      if(k===3)shard(x,z,r*.6);
      const shape=k===3?6:k===4?7:k===2?4:rand()>.5?1:3;
      detail(shape,x,r,z+r*.72,r*3.52,r*3.33,k===1?0xffcd8e:0xffffff);
    }
    for(let j=0;j<6;j++){
      const a=j*2.4;
      const tx=x+r*Math.cos(a),tz=z+r*1.14*Math.sin(a);
      const h=Math.min(17,r*.51);
      if(j===2&&k<3)toadstool(tx,tz,h);
      else if(j%2===0)rosette(tx,tz,h);
      else plant(stone,p.rock[1],tx,2,tz,h*.63,h*.49,h*.71,a);
    }
  }
  for(const obj of g.scenery){
    if(blockers.has(obj))continue;
    const x=obj.x,z=obj.y/aspect;
    shadow(x,z,7);
    rosette(x,z,10,1);
    detail(k===2?4:k===4?7:k===3?6:3,x,11,z+8,34,33);
    for(let j=0;j<4;j++)blossom(x+between(-10,10),z+between(-9,9),between(8,15));
  }
  for(let i=0;i<90;i++){
    const x=rand()*1024,z=rand()*1024/aspect;
    if(i%6===0)blossom(x,z,between(5,9));
    else for(let j=0;j<4;j++){
      const h=between(4,12);
      plant(leaf,p.leaf[(i+j)%3],x,0,z,h*.12,h,h*.54,j*2.4,0,0,foliage);
    }
  }
  // The copper and inlaid stone edging is exactly the boundary of play.
  for(let i=0;i<64;i++){
    const d=i*16;
    for(const [x,z] of [[d,0],[d,1024],[0,d],[1024,d]]){
      const axis=(x===0||x===1024)?0:Math.PI/2;
      plant(stone,p.rock[0],x,1,z/aspect,6,7,18,axis,.22);
      if(i%4===0){
        plant(crystal,p.light,x,7,z/aspect,3,6,3,0,0,0,luminescent);
        plant(plane,p.light,x,1,z/aspect,34,1,34,0,0,0,glow);
      }else if(i%2)rosette(x,z/aspect,10);
    }
  }
  finish();
  const dustM=new T.MeshBasicMaterial({map:soft,color:p.light,transparent:true,opacity:.87,
    blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const dust=new T.InstancedMesh(plane,dustM,154);
  const motes=Array.from({length:dust.count},()=>[rand()*1024,rand()*1024/aspect,rand()*31,between(3,9)]);
  const dummy=new T.Object3D();
  group.add(dust);
  return {
    tick({elapsed},still){
      if(still&&dust.instanceMatrix.version)return;
      motes.forEach(([x,z,phi,r],i)=>{
        const a=phi+elapsed;
        dummy.position.set(x+Math.cos(a)*12,15+9*Math.sin(a),z+14*Math.cos(phi+a*.66));
        dummy.scale.setScalar(r*(.83+.65*Math.sin(a*1.9)));
        dummy.rotation.x=Math.PI/2-elevation;
        dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
      });
      dust.instanceMatrix.needsUpdate=true;
    },
    revision:loaded,
    dispose(){
      scene.remove(group);
      for(const part of group.children)if(part.isInstancedMesh)part.dispose();
      for(const resource of [map,field,shade,glow,dustM])resource.dispose();
    }
  };
}
