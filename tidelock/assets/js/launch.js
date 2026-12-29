// Shared transparent rendering surface for both Blender rigs. The basis is
// (x,z,-y) after Blender's glTF export. See survey_cells.py for the cameras.
import * as T from 'three';
import {GLTFLoader} from '../../../src/vendor/three/loaders/GLTFLoader.js';
import {playFrames} from '../../../src/rig-time.js';

function studioLighting(){
  // Match the seven softboxes in survey.py and the glTF axis conversion.
  // Approximate each area light by a disk on a distant environment sphere.
  // Pull back the pair below the horizon to compensate for the absence
  // of self-shadowing on the reflected light under the hull.
  const w=256,h=128,data=new Float32Array(w*h*4);
  const lights=[
    [-.82,.72,1.27,81,0xffedde],[.88,.72,1,66,0xfff2da],
    [.96,-.51,.28,36,0xffedd9],[-.64,-.86,.78,68,0xfff7ee],
    [.13,-.11,1.56,42,0xbadfff],[.34,.95,-.49,5.43,0xffe6ca],
    [-.56,-.64,-.36,1.4,0xfbe1bb]
  ].map(([x,y,z,power,tint])=>{
    const normal=new T.Vector3(x,z,-y);
    const radius=.33;
    const edge=1/Math.sqrt(1+(radius/normal.length())**2);
    const rgb=new T.Color(tint).multiplyScalar(power/(4.1*(Math.PI*radius)**2));
    return {normal:normal.normalize(),edge,rgb};
  });
  const direction=new T.Vector3(),sample=new T.Color();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=((x+.5)/w-.5)*2*Math.PI,b=((y+.5)/h-.5)*Math.PI;
    direction.set(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));
    sample.setRGB(.11,.104,.12);
    for(const {normal,edge,rgb} of lights){
      if(normal.dot(direction)>=edge)sample.add(rgb);
    }
    data.set([sample.r,sample.g,sample.b,1],(y*w+x)*4);
  }
  const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  texture.mapping=T.EquirectangularReflectionMapping;
  texture.needsUpdate=true;
  return texture;
}

export function shipyard(canvas,context,lost){
  const scene=new T.Scene();
  const view=new T.OrthographicCamera(-1,1,1,-1,.1,6800);
  const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
  renderer.setClearColor(0,0);
  const environment=studioLighting();
  scene.environment=environment;
  const exposure=2**(-.52);
  const models=new Map(),loader=new GLTFLoader();
  let active=true;
  canvas.addEventListener('webglcontextlost',()=>{
    active=false;
    lost();
    models.clear();
    environment.dispose();
    renderer.dispose();
  },{once:true});
  const ready=name=>!!models.get(name);
  async function prepare(name){
    if(!active||models.has(name))return;
    models.set(name,null);
    try{
      const {scene:model,animations}=await loader.loadAsync('assets/models/'+name+'.glb');
      if(!active)return;
      model.traverse(object=>{
        if(!object.isMesh)return;
        object.frustumCulled=false;
        for(const mat of [].concat(object.material)){
          if(mat.name.startsWith('Luminous')){
            mat.emissive.setHex(0xffffff);
            mat.emissiveIntensity=name==='bell'?.305:.68;
            mat.onBeforeCompile=shader=>{
              shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb;');
            };
          }else if(mat.name==='Shell'&&name==='gannet')mat.color.setRGB(1.34,1.182,1.045);
          else if(mat.name==='Brass'){
            mat.roughness=name==='bell'?.435:.345;
            mat.color.setRGB(1.033,.964,.923);
          }else if(mat.name==='Lacquer')mat.roughness=name==='bell'?.458:.31;
          else if(mat.name==='Rubber')mat.envMapIntensity=.66;
          else if(mat.name==='Glass')mat.envMapIntensity=.51;
        }
      });
      const pose=playFrames(new T.AnimationMixer(model),animations[0]);
      scene.add(model);
      model.visible=false;
      models.set(name,{model,pose});
    }catch{models.set(name,null)}
  }
  function draw(c,name,frame,azimuth,elevation,span,x,y,w,h,small){
    const actor=models.get(name);
    if(!actor||!active||context.isContextLost())return false;
    const A=small?216:Math.min(1536,c.canvas.width);
    const B=small?216:Math.min(1230,c.canvas.height);
    if(canvas.width!==A||canvas.height!==B)renderer.setSize(A,B,false);
    // On the chart w and h are measured in cells. Resolve the projection
    // in backing pixels, including the current canvas scale and rotation.
    const basis=small?c.getTransform():null;
    const resolution=small?Math.max(Math.hypot(basis.a,basis.b),Math.hypot(basis.c,basis.d))*1.5:2;
    const k=Math.min(A/w,B/h,resolution);
    const W=Math.max(1,Math.floor(w*k)),H=Math.max(1,Math.floor(h*k));
    // One model draw per pose, regardless of the number of buoys. Each
    // buoy has its own phase for the wake and the light above the bell.
    let key;
    if(small){
      frame=Math.floor(frame);
      key=[frame,W,H,azimuth,elevation,span].join('/');
      if(key===actor.key){
        c.drawImage(actor.tile,x-w/2,y-h/2,w,h);
        return true;
      }
    }
    view.left=-span*.5;view.right=span*.5;
    view.bottom=-span*.5*h/w;view.top=-view.bottom;
    view.position.set(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),-Math.cos(azimuth)*Math.cos(elevation));
    view.position.multiplyScalar(2400);
    view.lookAt(0,0,0);view.updateProjectionMatrix();
    scene.environmentIntensity=exposure*(name==='bell'?.92:1);
    actor.pose(frame);
    actor.model.visible=true;
    try{
      renderer.setViewport(0,0,W,H);
      renderer.render(scene,view);
      if(small){
        const tile=actor.tile??=document.createElement('canvas');
        if(tile.width!==W||tile.height!==H){tile.width=W;tile.height=H}
        const ctx=tile.getContext('2d');
        ctx.clearRect(0,0,W,H);
        ctx.drawImage(canvas,0,B-H,W,H,0,0,W,H);
        actor.key=key;
        c.drawImage(tile,x-w/2,y-h/2,w,h);
      }else c.drawImage(canvas,0,B-H,W,H,x-w/2,y-h/2,w,h);
    }finally{actor.model.visible=false}
    return true;
  }
  return {draw,ready,prepare};
}
