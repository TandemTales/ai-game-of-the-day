// One WebGL context for the course, tee, title and clubhouse. The CPU
// fallback uses these same cameras in tools/blender/links_cells.py.
import * as T from 'three';
import {GLTFLoader} from '../../../src/vendor/three/loaders/GLTFLoader.js';
import {playFrames} from '../../../src/rig-time.js';
import {modelCourse} from './terrain.js';

const studio={
  tilly:{
    ambient:[.132,.113,.109],exposure:-.64,
    disks:[
      [-.82,-.72,1.11,77,0xfff2e1],[.87,-.62,.85,42,0xfff4ea],
      [.3,-1.21,.19,32,0xfff5ef],[.3,1.22,.74,62,0xffefd9],[-.16,-.5,-.73,7.8,0xffcda1]
    ]
  },
  peregrine:{
    ambient:[.144,.133,.127],exposure:-.52,
    disks:[
      [-.82,.72,1.27,79,0xffedde],[.88,.72,1,70,0xfff2da],
      [.96,-.51,.28,37,0xffedd9],[-.64,-.86,.78,68,0xfff7ee],
      [.13,-.11,1.56,42,0xbadfff],[.34,.95,-.49,5.6,0xffe6ca],[-.56,-.64,-.36,2,0xfbe1bb]
    ]
  },
  dock:{
    ambient:[.151,.14,.138],exposure:-.59,
    disks:[
      [-.92,-.84,1.22,82,0xfff1dc],[.88,-.81,.82,44,0xfff7ee],
      [.27,-1.29,.25,31,0xfff8ed],[.21,1.17,.83,77,0xfff7ea],
      [-1,.22,.29,27,0xffefcd],[-.22,-.57,-.78,18,0xffd0af]
    ]
  },
  village:{
    ambient:[.108,.097,.106],exposure:-.55,
    disks:[
      [-.92,-.84,1.22,82,0xfff1dc],[.55,-.94,.86,27,0xfff7ee],
      [.28,-1.25,.20,32,0xfff8ed],[-.01,1.146,.73,68,0xfff7ea],
      [-.94,.08,.24,32,0xffefcd],[-.22,-.57,-.78,12,0xffd0af]
    ]
  }
};
studio.post={...studio.village,exposure:-.694,disks:studio.village.disks.map((disk,i)=>
  i===2?[.18,-1.24,.25,20,0xfff8ed]:i===5?[-.22,.21,-.78,8,0xffd0af]:disk)};

for(const id of ['buoy','paddle','lighter','pontoon','raft'])studio[id]=studio.dock;

function lighting({ambient,disks}){
  // Radiance and solid angle of the area lights in the Blender studio,
  // reducing ground bounce where the rigs would block it. Blender's Z is up.
  const w=256,h=128,data=new Float32Array(w*h*4);
  const lights=disks.map(([x,y,z,power,ink])=>{
    const normal=new T.Vector3(x,z,-y);
    const edge=1/Math.sqrt(1+(.33/normal.length())**2);
    const colour=new T.Color(ink).multiplyScalar(power/(4.1*(Math.PI*.33)**2));
    return {normal:normal.normalize(),edge,colour};
  });
  const direction=new T.Vector3(),rgb=new T.Color();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=((i+.5)/w-.5)*2*Math.PI,b=((j+.5)/h-.5)*Math.PI;
    direction.set(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));
    rgb.setRGB(...ambient);
    for(const light of lights)if(light.normal.dot(direction)>=light.edge)rgb.add(light.colour);
    data.set([rgb.r,rgb.g,rgb.b,1],(j*w+i)*4);
  }
  const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  texture.mapping=T.EquirectangularReflectionMapping;
  texture.needsUpdate=true;
  return texture;
}

function finishes(object,name){
  if(!object.isMesh)return;
  object.frustumCulled=false;
  for(const material of [].concat(object.material)){
    if(material.name.startsWith('Luminous')){
      material.emissive.setHex(0xffffff);
      material.emissiveIntensity=({post:1.52,tilly:.143,peregrine:.47})[name]??.64;
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
      };
    }
    if(!studio[name]&&!material.name.startsWith('Luminous')){
      material.onBeforeCompile=shader=>{
        // Daylight off the front quay brightens limewash and window
        // surrounds without adding another specular lobe to the roof tiles.
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          vec3 facing = inverseTransformDirection(normal,viewMatrix);
          float skyMask = max(0.,facing.z);
          reflectedLight.indirectDiffuse += material.diffuseColor *
            (vec3(.43,.36,.3)*skyMask*skyMask);
        `);
      };
    }
    if(material.map)material.map.anisotropy=4;
    if(material.name==='Brass')material.roughness=name==='tilly' ? .245 : .37;
    if(material.name==='Glass')material.envMapIntensity=.57;
    if(material.name==='Enamel')material.roughness=.43;
    if(material.name==='Masonry')material.roughness=.68;
    if(material.name==='Glaze')material.roughness=(name==='flats') ? .55 : .47;
    if(material.name==='Plating')material.color.setRGB(1.035,1,.96);
    if(material.name==='Shell')material.color.setRGB(1.5,1.31,1.23);
    if(material.name==='Rubber')material.envMapIntensity=.68;
    if(name==='peregrine'&&material.name==='Lacquer')material.color.setRGB(1.25,1.16,1.09);
    if(name==='mill'&&material.name==='Masonry')material.envMapIntensity=.82;
    if(['orchard','chapel'].includes(name)&&material.name==='Masonry')material.envMapIntensity=1.04;
    if(name==='post'&&material.name==='Enamel')material.roughness=.48;
    if(name==='raft')material.color.setRGB(1.28,1.23,1.08);
    if(name==='lighter'&&material.name==='Varnish')material.color.setRGB(1.12,1.1,1.04);
    if(name==='tilly'&&material.name==='Satin')material.envMapIntensity=.81;
  }
}

function layer(width,height){
  const tile=document.createElement('canvas');
  tile.width=width;tile.height=height;
  return tile.getContext('2d');
}
export function linksStudio(canvas,context,lost){
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  const scene=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,.1,6800);
  const loader=new GLTFLoader(),cache=new Map(),lights=new Map();
  const focus=new T.Vector3();
  const limit=Math.min(2160,renderer.capabilities.maxTextureSize);
  renderer.setClearColor(0,0);
  renderer.setScissorTest(true);
  let active=true,course;
  function release(){
    if(!active)return;
    active=false;
    course?.board.dispose();
    for(const light of lights.values())light.dispose();
    scene.traverse(child=>{
      if(!child.isMesh)return;
      child.geometry.dispose();
      for(const mat of [].concat(child.material)){mat.map?.dispose();mat.dispose();}
      child.skeleton?.dispose();
    });
    scene.clear();
    cache.clear();renderer.dispose();lost();
  }
  canvas.addEventListener('webglcontextlost',release,{once:true});
  function fit(w,h){
    if(canvas.width<w||canvas.height<h){
      renderer.setSize(Math.max(canvas.width,w),Math.max(canvas.height,h),false);
    }
    renderer.setViewport(0,0,w,h);
    renderer.setScissor(0,0,w,h);
  }
  function capture(layer,w,h){
    if(layer.canvas.width!==w)layer.canvas.width=w;
    if(layer.canvas.height!==h)layer.canvas.height=h;
    layer.globalCompositeOperation='copy';
    layer.drawImage(canvas,0,canvas.height-h,w,h,0,0,w,h);
  }
  async function load(name){
    const {scene:model,animations}=await loader.loadAsync('assets/models/'+name+'.glb');
    if(!active)return;
    model.traverse(child=>finishes(child,name));
    const pose=playFrames(new T.AnimationMixer(model),animations[0]);
    const rig=studio[name]??studio.village;
    if(!lights.has(rig))lights.set(rig,lighting(rig));
    model.visible=false;scene.add(model);
    const actor={model,pose,rig,film:layer(1,1)};
    Object.assign(cache.get(name),actor);
    return true;
  }
  function prepare(name){
    if(!active)return;
    if(!cache.has(name))cache.set(name,{pending:load(name).catch(()=>false)});
    return cache.get(name).pending;
  }
  const ready=name=>!!cache.get(name)?.model;
  function draw(ctx,name,camera,x,y,w,h){
    if(!active||context.isContextLost()||!ready(name))return false;
    const actor=cache.get(name);
    const {angle,elevation,frame,span,aim=[0,0,0]}=camera;
    const m=ctx.getTransform();
    const detail=Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))*(w<190?1.52:1.12);
    const scale=Math.min(limit/w,Math.min(1480,limit)/h,detail);
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
    const key=[W,H,frame,span,angle,elevation,...aim].join('/');
    if(key!==actor.key){
      fit(W,H);
      const {model,pose,rig,film}=actor;
      scene.environment=lights.get(rig);
      scene.environmentIntensity=2**rig.exposure;
      const radius=span*.5/Math.max(camera.w,camera.h);
      view.left=-camera.w*radius;view.right=camera.w*radius;
      view.bottom=-camera.h*radius;view.top=camera.h*radius;
      focus.set(...aim);
      view.position.set(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),
        (name==='peregrine'?-1:1)*Math.cos(angle)*Math.cos(elevation));
      view.position.multiplyScalar(2400).add(focus);
      view.lookAt(focus);view.updateProjectionMatrix();
      pose(frame);model.visible=true;
      try{
        renderer.render(scene,view);
        capture(film,W,H);
        actor.key=key;
      }finally{model.visible=false;}
    }
    ctx.drawImage(actor.film.canvas,x-w/2,y-h/2,w,h);
    return true;
  }
  function prepareCourse(hole){
    if(!active||context.isContextLost())return false;
    if(course?.hole===hole)return true;
    course?.board.dispose();
    course={hole,board:modelCourse(hole),time:-1,paint:layer(1,1)};
    return true;
  }
  function drawCourse(ctx,hole,t){
    if(!active||context.isContextLost()||course?.hole!==hole)return false;
    const w=Math.min(limit,Math.max(896,ctx.canvas.width)),h=Math.round(w*.625);
    if(course.paint.canvas.width!==w||Math.abs(course.time-t)>1/20){
      fit(w,h);
      course.board.paint(renderer,t);
      capture(course.paint,w,h);
      course.time=t;
    }
    ctx.drawImage(course.paint.canvas,0,0,720,450);
    return true;
  }
  return {prepare,ready,draw,prepareCourse,drawCourse,release};
}
