// Live skinned models share the cameras and marker frames in railway_cells.py.
// One small transparent rendering surface is used for the track and the shop.
import * as T from 'three';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';
import { playFrames } from '../../../src/rig-time.js';

function reflections(){
  // Long windows in a dark timber shed. Keep a warm horizon in the brass
  // even while the inspection camera is looking into the shade.
  const w=256,h=128,texels=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4,v=y/h;
    const light=v>.53&&v<.78&&(x%27<12||x>200&&x<240);
    const roof=.27*Math.exp(-(((v-.9)/.043)**2));
    const glow=.14*Math.exp(-(((v-.18)/.075)**2));
    const k=.046+roof+glow;
    texels[i+3]=255;
    texels[i]=light?255:255*(k+.063);
    texels[i+1]=light?230:255*(k+.036);
    texels[i+2]=light?197:255*(k+(v>.55?.102:.02));
  }
  const tex=new T.DataTexture(texels,w,h,T.RGBAFormat);
  tex.mapping=T.EquirectangularReflectionMapping;
  tex.magFilter=tex.minFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

function tune(material){
  if(material.name.startsWith('Luminous')){
    material.emissive.setHex(0xffffff);
    material.emissiveIntensity=1.06;
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
    };
  }
  if(material.name==='Fur'){
    material.roughness=.88;
    material.color.setRGB(.93,.94,.985);
    material.envMapIntensity=.58;
  }
  if(material.name==='Twill')material.roughness=.64;
  if(material.name==='Enamel')material.roughness=.36;
  if(material.name==='Hem'||material.name==='Brass')material.roughness=.29;
}

// Imports, shader creation and model loading may fail independently. A lost
// context returns every actor to its Cycles frames on the very next draw.
export function booth(canvas,gl,lost){
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene();
  const env=reflections();
  scene.environment=env;
  scene.environmentIntensity=.83;
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,8000);
  const lamp=(tone,strength,x,y,z)=>{
    const light=new T.DirectionalLight(tone,strength);
    light.position.set(x,y,z);
    scene.add(light);
    return light;
  };
  scene.add(new T.HemisphereLight(0xfff4eb,0xffdaae,.78));
  lamp(0xfff1dd,2.46,-4,5,-3.3);
  lamp(0xffedde,1.31,4.2,2,-5);
  lamp(0xffdd99,2.73,3,4.5,4);
  lamp(0xbedfff,1.97,-3,1.9,4);
  const windowLight=lamp(0xffebcf,.63,0,0,-1);
  const actors=new Map();
  const loader=new GLTFLoader();
  let valid=true;
  function prepare(name){
    if(!valid||actors.has(name))return;
    actors.set(name,null);
    loader.loadAsync('assets/models/'+name+'.glb').then(({scene:model,animations})=>{
      if(!valid)return;
      model.traverse(o=>{
        if(!o.isMesh)return;
        o.frustumCulled=false;
        for(const m of [].concat(o.material))tune(m);
      });
      const mixer=new T.AnimationMixer(model);
      const pose=playFrames(mixer,animations[0]);
      model.visible=false;
      scene.add(model);
      actors.set(name,{model,pose});
    }).catch(()=>actors.set(name,null));
  }
  canvas.addEventListener('webglcontextlost',()=>{
    valid=false;
    env.dispose();
    renderer.dispose();
    actors.clear();
    lost();
  },{once:true});
  function draw(c,name,frame,yaw,tilt,span,x,y,w,h,large){
    const actor=actors.get(name);
    if(!valid||!actor||gl.isContextLost())return false;
    const W=large?Math.min(1420,Math.max(720,c.canvas.width)):512;
    const H=large?Math.min(1160,Math.max(620,c.canvas.height)):352;
    if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
    const k=Math.min(W/w,H/h,large?2:name==='engine'?1.15:2.4);
    const px=Math.max(1,Math.floor(w*k)),py=Math.max(1,Math.floor(h*k));
    const hh=span*h/w;
    camera.left=-span*.5;camera.right=span*.5;
    camera.bottom=-hh*.5;camera.top=hh*.5;
    camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt));
    windowLight.position.copy(camera.position);
    camera.position.multiplyScalar(2400);
    camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
    actor.pose(frame);
    actor.model.visible=true;
    try{
      renderer.setViewport(0,0,px,py);
      renderer.render(scene,camera);
      c.drawImage(canvas,0,H-py,px,py,x,y,w,h);
    }finally{actor.model.visible=false;}
    return true;
  }
  return {prepare,draw,has:name=>!!actors.get(name)};
}
