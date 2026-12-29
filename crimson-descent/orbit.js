import { loopClip } from '../src/rig-time.js';
import * as T from 'three';
import { GLTFLoader } from '../src/vendor/three/loaders/GLTFLoader.js';
import { clone } from '../src/vendor/three/utils/SkeletonUtils.js';

// Camera space is orthographic. The front edge of each ledge is also the
// collision plane, so depth never changes the distance to a landing pad.
function buildCliffs(){
  const verts=[],colors=[],stone=[],shades=[],uv=[];
  function facet(a,b,c,r){
    for(const [x,y,z] of [a,b,c]){
      stone.push(x,-y,z);uv.push(x/192,1-y/164);
      shades.push(r*.78,r*.9,r);
    }
  }
  const palette=new Map();
  function tri(a,b,c,hex){
    if(!palette.has(hex))palette.set(hex,new T.Color(hex).toArray());
    const rgb=palette.get(hex);
    for(const [x,y,z] of [a,b,c]){verts.push(x,-y,z);colors.push(...rgb);}
  }
  function quad(a,b,c,d,hex){
    tri(a,d,b,hex);tri(b,d,c,hex);
  }
  function slab(x,y,z,w,h,tint){
    quad([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],tint);
  }
  function beam(x,y,z,w,h,tint){
    slab(x,y,z,w,h,tint);
    slab(x,y+h-1,z+.2,w,1,0x241729);
    slab(x,y,z+.2,w,.8,0xf5af6d);
  }
  const n=32;
  for(let row=0;row<WORLD_HEIGHT/n;row++)for(let col=0;col<WORLD_WIDTH/n;col++){
    const tile=sampleTile(col,row);
    if(tile!==TILES.WALL && tile!==TILES.PAD)continue;
    const x=col*n,y=row*n,below=sampleTile(col,row+1);
    const open=(i,j)=>![TILES.WALL,TILES.PAD].includes(sampleTile(i,j));
    const top=open(col,row-1), left=open(col-1,row),right=open(col+1,row);
    let seed=1296+col*13067+row*3571;
    const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    rng();rng();
    const aperture=tile===TILES.PAD;
    if(aperture){
      slab(x,y,-5,n,n,0x182438);
      beam(x,y,-2,n,7,0x157896);
      slab(x,y,-1,n,2.3,0x5efcff);
      slab(x+1,y+9,-3,30,18,0x365064);
      slab(x+3,y+10,-2,26,14,0x1c2741);
      for(const j of [0,1,2,3]){
        const a=x+6+j*5;
        quad([a,y+12,0],[a+3,y+12,0],[a+1,y+21,0],[a-2,y+21,0],0x62edff);
      }
      beam(x,y+27,0,n,5,0x3e4356);
      continue;
    }
    // A continuous dark core behind the fractured faces prevents seams
    // when the camera scrolls by subpixel increments.
    slab(x,y,-16,n+.1,n+.1,0x352030);
    const a=[x,y,-4],b=[x+n,y,-4],c=[x+n,y+n,-4],d=[x,y+n,-4];
    const e=[x+7+rng()*18,y+8+rng()*16,-3+rng()*3];
    const r=.84+.05*rng();
    facet(a,e,b,top?1:r);
    facet(b,e,c,r*.97);
    facet(c,e,d,open(col,row+1)?.61:r);
    facet(d,e,a,r);
    if(top){
      slab(x,y,8,n,1.7,0xff9953);
      quad([x,y+1,9],[x+n,y+1,9],[x+27,y+2+rng()*2,9],[x+2,y+3,9],0xba5233);
      slab(x+y%3+1,y+.4,10,8+rng()*16,1,0xffd187);
      if(col%3===1 && (left || right || rng()>.25)){
        beam(x+2,y+5,10,27,6.5,0x553442);
        slab(x+6,y+6.5,11,11,1.9,0x24182a);
        slab(x+21,y+6.5,11,4,2,0xffdd8a);
      }
    }
    if(left)slab(x,y,9,1.2,n,0xd06549);
    if(right)slab(x+n-2,y,9,2,n,0x703142);
    if(below!==TILES.WALL && below!==TILES.PAD){
      slab(x,y+30,10,n,2,0x371b33);
      if(col%3===0){
        beam(x+3,y+23,12,26,8,0x4d2e3e);
        for(let j=0;j<3;j++)slab(x+6+j*7,y+25,13,5,2.6,0xff8d40);
      }
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts.concat(stone),3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors.concat(shades),3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(new Array(verts.length/3*2).fill(0).concat(uv),2));
  geometry.addGroup(0,verts.length/3,0);
  geometry.addGroup(verts.length/3,stone.length/3,1);
  geometry.computeVertexNormals();
  return geometry;
}

async function orbit(){
  const surface=document.getElementById('space');
  const settings={alpha:true,antialias:true};
  if(!surface.getContext('webgl2',settings))return;
  const renderer=new T.WebGLRenderer({canvas:surface,...settings});
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=1.1;
  const scene=new T.Scene();
  const lens=new T.OrthographicCamera(-1,1,1,-1,1,3200);
  const loader=new GLTFLoader();
  const models={};
  await Promise.all(['lander','crew','saucer'].map(async id=>{
    const model=await loader.loadAsync('assets/'+id+'.glb');
    model.scene.traverse(part=>{
      if(!part.isMesh)return;
      part.frustumCulled=false;
      const material=part.material;
      if(material.name==='Luminous glass'){
        material.color.multiplyScalar(1.25);
        material.roughness=.17;
      }else if(material.name==='Canopy'){
        material.transparent=true;
        material.depthWrite=false;
        material.opacity=.32;
        material.side=T.FrontSide;
      }else{
        material.metalness=.26;
        material.roughness=.27;
      }
    });
    models[id]=model;
  }));
  scene.add(new T.HemisphereLight(0xfff6ec,0xffaf99,1.41));
  for(const [power,color,x,y,z] of [[2.82,0xfff1ca,-6,7,4],[1.31,0xc7e4ff,6,3,3],
      [2.7,0xff9840,5,1,-3],[1.39,0xffae78,-1,-4,2]]){
    const lamp=new T.DirectionalLight(color,power);
    lamp.position.set(x,y,z);scene.add(lamp);
  }
  const pool={lander:[],crew:[],saucer:[]};
  const sizes={lander:784,crew:822,saucer:379};
  function create(id){
    const source=models[id];
    const model=clone(source.scene);
    const base=new T.Group();
    base.add(model);
    scene.add(base);
    const mixer=new T.AnimationMixer(model);
    mixer.clipAction(loopClip(source.animations[0])).play();
    const part={model,base,mixer};
    pool[id].push(part);
    return part;
  }
  const gun=new T.Group();
  const box=new T.BoxGeometry();
  function block(color,x,y,w,h,angle=0){
    const p=new T.Mesh(box,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.31}));
    p.position.set(x,y,26);p.scale.set(w,h,7);p.rotation.z=angle;gun.add(p);
  }
  block(0x453554,-5,-4,7,14,-.27);
  block(0x945aea,0,3,23,10);
  block(0xffe091,9,3,5,6);
  block(0xd4fbff,0,8,7,3);
  scene.add(gun);
  const rock=await new T.TextureLoader().loadAsync('./assets/canyons.webp');
  rock.wrapS=rock.wrapT=T.MirroredRepeatWrapping;
  rock.colorSpace=T.SRGBColorSpace;
  const terrain=new T.Mesh(new T.BufferGeometry(),[
    new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),
    new T.MeshLambertMaterial({map:rock,vertexColors:true,side:T.DoubleSide})]);
  scene.add(terrain);
  let version=-1;

  function paint(time,figures,intro){
    if(surface.width!==canvas.width || surface.height!==canvas.height) renderer.setSize(canvas.width,canvas.height,false);
    const w=camera.width,h=camera.height;
    const x=intro ? 0 : camera.x, y=intro ? 0 : camera.y;
    lens.left=-w/2;lens.right=w/2;lens.top=h/2;lens.bottom=-h/2;
    lens.position.set(x+w/2,-y-h/2,1600);
    lens.updateProjectionMatrix();
    if(!intro && version!==levelVersion){
      terrain.geometry.dispose();
      terrain.geometry=buildCliffs();
      version=levelVersion;
    }
    terrain.visible=!intro;
    gun.visible=!intro && !!weaponLocation && !weapon.hasGun;
    if(gun.visible){
      gun.position.set(weaponLocation.x,-weaponLocation.y+Math.sin(time*3)*2,0);
      gun.rotation.z=.15*Math.cos(time*2);
    }
    const count={lander:0,crew:0,saucer:0};
    for(const list of Object.values(pool))for(const part of list)part.base.visible=false;
    for(const fig of figures){
      const i=count[fig.id]++;
      const {model,mixer,base}=pool[fig.id][i]||create(fig.id);
      base.visible=true;
      base.position.set(fig.x,-fig.y,fig.id==='lander'?110:55);
      base.rotation.z=-fig.angle;
      base.scale.setScalar(fig.h/sizes[fig.id]);
      model.rotation.set(.035,Math.PI+fig.yaw,0,'YXZ');
      mixer.setTime(time*(fig.id==='saucer'?.49:.84)+i*.37);
    }
    renderer.render(scene,lens);
  }
  function show(){surface.hidden=false;window.descentView=paint;}
  surface.addEventListener('webglcontextlost',()=>{surface.hidden=true;window.descentView=null;});
  surface.addEventListener('webglcontextrestored',show);
  show();
}

orbit().catch(error=>console.warn('Using illustrated flight view',error));
