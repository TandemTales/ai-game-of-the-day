import * as THREE from './vendor/three.module.min.js';
import { loadLifter } from './lifter.js';
import { createDistrict } from './district.js';
import { loadSovereign } from './sovereign.js';

// Rendering is a projection of IW state. No collision or gameplay lives here.
export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const pixelLimit=()=>Math.min(devicePixelRatio||1,1.6,Math.sqrt(3_700_000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
  let pixelRatio=pixelLimit(), slow=0, fast=0;
  renderer.setPixelRatio(pixelRatio);
  function adaptResolution(dt){
    if(dt<=0)return;
    slow=dt>.048 ? slow+1 : Math.max(0,slow-1);
    fast=dt<.024 ? fast+1 : 0;
    if(slow<5 && fast<145)return;
    // Keep text and controls at native CSS resolution even on slow GPUs.
    const ceiling=pixelLimit();
    const target=slow>=5 ? Math.max(Math.min(.64,ceiling*.68),pixelRatio*.77) : Math.min(ceiling,pixelRatio*1.12);
    if(Math.abs(target-pixelRatio)>.012){
      pixelRatio=target;
      renderer.setPixelRatio(pixelRatio);
    }
    slow=fast=0;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#16262e');
  scene.fog = new THREE.FogExp2('#26393e', 0.009);
  const camera = new THREE.PerspectiveCamera(43, 1, .2, 790);
  camera.position.set(0, 28, 35);
  const ambient = new THREE.HemisphereLight(0xb4e8ef, 0x3b2623, 2.5); scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffd3a2, 4.1); sun.position.set(-28, 43, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left:-52,right:52,top:43,bottom:-43,near:1,far:130 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0x66cbe9, 1.1); fill.position.set(18, 9, -23); scene.add(fill);
  const materials = [], geometries = [], textures = [];
  // A restrained procedural dusk gradient gives the fortress skyline a
  // readable horizon and warm atmospheric separation without fetched art.
  const skyCanvas=document.createElement('canvas');skyCanvas.width=512;skyCanvas.height=256;
  const skyCtx=skyCanvas.getContext('2d'),skyGradient=skyCtx.createLinearGradient(0,0,0,256);
  skyGradient.addColorStop(0,'#121b2a');skyGradient.addColorStop(.48,'#273143');skyGradient.addColorStop(.78,'#69514d');skyGradient.addColorStop(1,'#363d47');
  skyCtx.fillStyle=skyGradient;skyCtx.fillRect(0,0,512,256);
  const horizonGlow=skyCtx.createRadialGradient(256,196,8,256,196,210);
  horizonGlow.addColorStop(0,'rgba(255,177,111,.27)');horizonGlow.addColorStop(1,'rgba(255,177,111,0)');
  skyCtx.fillStyle=horizonGlow;skyCtx.fillRect(0,0,512,256);
  for(let i=0;i<13;i++){const y=112+i*7;skyCtx.fillStyle=`rgba(177,190,197,${.012+(i%3)*.006})`;skyCtx.fillRect((i*71)%190,y,240+(i%4)*34,1+(i%2));}
  const fortressSky=new THREE.CanvasTexture(skyCanvas);fortressSky.colorSpace=THREE.SRGBColorSpace;textures.push(fortressSky);
  const fortressRimLight=new THREE.PointLight(0xffa66d,340,135,2);fortressRimLight.visible=false;scene.add(fortressRimLight);
  // Opposed beacon pools give the fortress facade a readable cool/warm light
  // story instead of leaving the authored skyline in one flat dusk value.
  const fortressCoolBeacon=new THREE.PointLight(0x39c8e5,92,105,2);fortressCoolBeacon.visible=false;scene.add(fortressCoolBeacon);
  const fortressWarmBeacon=new THREE.PointLight(0xff8748,118,112,2);fortressWarmBeacon.visible=false;scene.add(fortressWarmBeacon);
  const fortressFogColor=new THREE.Color('#252e47'),fortressBossFogColor=new THREE.Color('#253754');
  const mat = (color, roughness=.8, metalness=.25, emissive=0, extra={}) => {
    const m = new THREE.MeshStandardMaterial({color,roughness,metalness,emissive,...extra}); materials.push(m); return m;
  };
  const M = {
    ground:mat('#202d30'),groundPanel:mat('#2c3b3c'),road:mat('#121c20'),roadEdge:mat('#9aa8a0'),curb:mat('#70817e'),concrete:mat('#647574'),concreteDark:mat('#435353'),dark:mat('#101b22'),
    steel:mat('#647477',.4,.75),steelLight:mat('#a5b3aa',.36,.7),black:mat('#18232a',.5,.7),orange:mat('#d2702b',.5,.65),orangeLight:mat('#ffc46d',.4,.5),rust:mat('#7a3e2c',.65,.45),
    cyan:mat('#5af5eb',.3,.4,'#20a9ac'),red:mat('#ff6550',.5,.3,'#e5260a'),yellow:mat('#f2c667'),roadMark:mat('#e7c566'),
    glass:mat('#163b49',.22,.78,'#08202b'),window:mat('#efca80',.4,.5,'#ba742a'),enemy:mat('#925447',.55,.6),
    white:mat('#d2dcd5'),rubble:mat('#46534f'),rubbleDark:mat('#303d3d'),smoke:mat('#465452',1,0,0,{transparent:true,opacity:.56,depthWrite:false}),
    flash:mat('#fff0b2',.3,.1,'#ffae20'),warning:mat('#ffbf52',.4,.1,'#d98015',{transparent:true,opacity:.65,depthWrite:false}),warningDark:mat('#553b2c',.7,.2,'#2d1810'),
  };
  const district=createDistrict(scene,renderer,materials,textures,geometries);
  M.glass.map=district.glaze;
  M.glass.color.set('#5893b8');
  M.glass.emissive.set('#0b2439');
  M.glass.emissiveMap=district.glaze;
  M.window.map=M.window.emissiveMap=district.light;
  M.window.emissive.set('#ffd395');M.window.emissiveIntensity=1.4;
  M.orangeLight.emissive.set('#d2510c');
  M.orange.color.set('#ff812a');
  M.orange.metalness=.4;
  M.red.emissiveIntensity=1.55;
  M.enemy.color.set('#b55343');
  M.enemy.metalness=.4;
  M.rubble.map=M.rubbleDark.map=district.wall;
  M.rubble.color.set('#9499a0');M.rubbleDark.color.set('#697589');
  function makeFortressSurface(style){
    const size=512,colorCanvas=document.createElement('canvas'),glowCanvas=document.createElement('canvas');
    colorCanvas.width=colorCanvas.height=glowCanvas.width=glowCanvas.height=size;
    const ctx=colorCanvas.getContext('2d'),glow=glowCanvas.getContext('2d'),facade=style==='facade',ground=style==='ground';
    const base=facade?'#444d53':ground?'#343b40':'#252e34';
    const grad=ctx.createLinearGradient(0,0,size,size);grad.addColorStop(0,facade?'#59646a':ground?'#424a4c':'#303a40');grad.addColorStop(.55,base);grad.addColorStop(1,facade?'#343e44':ground?'#30373c':'#1e282e');
    ctx.fillStyle=grad;ctx.fillRect(0,0,size,size);glow.fillStyle='#000';glow.fillRect(0,0,size,size);
    let seed=style==='facade'?941:style==='ground'?1741:2819;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const cell=facade?64:128;
    for(let y=0;y<size;y+=cell)for(let x=0;x<size;x+=cell){
      const shade=rand()*.08;
      ctx.fillStyle=`rgba(176,194,194,${.025+shade})`;ctx.fillRect(x+3,y+3,cell-6,cell-6);
      ctx.fillStyle='rgba(5,12,17,.28)';ctx.fillRect(x,y,cell,2);ctx.fillRect(x,y,2,cell);
      ctx.fillStyle='rgba(176,192,193,.12)';ctx.fillRect(x+3,y+cell-4,cell-6,1);ctx.fillRect(x+cell-4,y+3,1,cell-6);
      for(const [bx,by]of[[8,8],[cell-9,8],[8,cell-9],[cell-9,cell-9]]){
        ctx.fillStyle='rgba(10,17,21,.48)';ctx.beginPath();ctx.arc(x+bx,y+by,2.3,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='rgba(183,198,194,.22)';ctx.fillRect(x+bx-1,y+by-1,1,1);
      }
      if(facade){
        const panelTone=rand();
        ctx.fillStyle=panelTone>.55?'rgba(137,158,163,.12)':'rgba(6,13,18,.2)';ctx.fillRect(x+5,y+5,cell-10,cell-10);
        ctx.fillStyle='rgba(4,10,15,.62)';ctx.fillRect(x+8,y+8,cell-16,cell-16);
        ctx.fillStyle='rgba(176,194,194,.32)';ctx.fillRect(x+8,y+8,cell-16,1);ctx.fillRect(x+8,y+8,1,cell-16);
        ctx.fillStyle='rgba(0,0,0,.58)';ctx.fillRect(x+8,y+9,cell-16,1);ctx.fillRect(x+9,y+8,1,cell-16);
        // Repeating armored mullions make each 64px unit read as one deep
        // structural bay at gameplay scale, with an inset paired window bank.
        ctx.fillStyle='rgba(147,168,170,.24)';ctx.fillRect(x+3,y+2,2,cell-4);ctx.fillRect(x+cell-5,y+2,2,cell-4);
        ctx.fillStyle='rgba(7,14,19,.5)';ctx.fillRect(x+5,y+3,1,cell-6);ctx.fillRect(x+cell-6,y+3,1,cell-6);
        if(y%128===0){ctx.fillStyle='rgba(182,195,192,.24)';ctx.fillRect(x+5,y+2,cell-10,2);ctx.fillStyle='rgba(5,11,16,.58)';ctx.fillRect(x+5,y+4,cell-10,2);}
        for(const wx of [x+13,x+38]){
          const wy=y+23,ww=13,wh=16,light=rand();
          ctx.fillStyle='rgba(0,0,0,.78)';ctx.fillRect(wx-2,wy-3,ww+4,wh+6);
          ctx.fillStyle='rgba(162,180,179,.42)';ctx.fillRect(wx-1,wy-2,ww+2,wh+3);
          ctx.fillStyle='#14232b';ctx.fillRect(wx,wy,ww,wh);
          ctx.fillStyle='rgba(155,178,181,.28)';ctx.fillRect(wx+1,wy+1,ww-2,1);
          if(light<.39){
            ctx.fillStyle='#e9aa61';ctx.fillRect(wx+2,wy+2,ww-4,wh-4);
            ctx.fillStyle='rgba(255,222,160,.68)';ctx.fillRect(wx+2,wy+2,ww-4,2);
            glow.fillStyle='#a75e2b';glow.fillRect(wx+2,wy+2,ww-4,wh-4);
          }else if(light<.57){
            ctx.fillStyle='#55c9ca';ctx.fillRect(wx+2,wy+2,ww-4,wh-4);
            ctx.fillStyle='rgba(188,255,242,.62)';ctx.fillRect(wx+2,wy+2,ww-4,2);
            glow.fillStyle='#247b82';glow.fillRect(wx+2,wy+2,ww-4,wh-4);
          }else if(light<.73){
            ctx.fillStyle='#263b42';ctx.fillRect(wx+2,wy+2,ww-4,wh-4);
          }
          ctx.fillStyle='rgba(7,14,19,.72)';ctx.fillRect(wx+Math.floor(ww/2),wy,1,wh);
        }
        if(rand()>.78){
          const ventY=y+45;ctx.fillStyle='rgba(4,10,15,.74)';ctx.fillRect(x+17,ventY,30,7);
          for(let slat=0;slat<4;slat++){ctx.fillStyle=slat%2?'rgba(139,161,162,.28)':'rgba(6,13,18,.78)';ctx.fillRect(x+19,ventY+1+slat*1.3,26,1);}
        }
      }else if(!ground){
        const ventY=y+cell-18;ctx.fillStyle='rgba(7,14,19,.42)';ctx.fillRect(x+14,ventY,cell-28,7);
        for(let slat=0;slat<5;slat++){ctx.fillStyle='rgba(172,190,193,.28)';ctx.fillRect(x+17,ventY+slat,cell-34,1);}
      }
    }
    // Sparse weather streaks and concrete flecks add scale without visual noise.
    for(let i=0;i<950;i++){
      const x=Math.floor(rand()*size),y=Math.floor(rand()*size),len=1+Math.floor(rand()*(facade?19:9));
      ctx.fillStyle=rand()>.5?'rgba(196,204,193,.045)':'rgba(8,15,20,.075)';ctx.fillRect(x,y,facade?1:len,facade?len:1);
    }
    if(style==='road'){
      glow.fillStyle='rgba(71,223,219,.72)';glow.fillRect(42,0,3,size);glow.fillRect(size-45,0,3,size);
      glow.fillStyle='rgba(255,185,91,.9)';for(let y=20;y<size;y+=88)glow.fillRect(size/2-2,y,4,39);
      for(const x of [78,size-82])for(let y=28;y<size;y+=128){
        ctx.fillStyle='rgba(12,19,24,.52)';ctx.fillRect(x-10,y,20,44);
        for(let k=0;k<7;k++){ctx.fillStyle='rgba(152,171,171,.26)';ctx.fillRect(x-7,y+4+k*5,14,1);}
      }
    }
    const map=new THREE.CanvasTexture(colorCanvas),emissiveMap=new THREE.CanvasTexture(glowCanvas);
    for(const tex of [map,emissiveMap]){tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.push(tex);}
    return{map,emissiveMap};
  }
  const fortressFacadeTexture=new THREE.TextureLoader().load(new URL('../images/fortress-facade-generated.png',import.meta.url).href,texture=>{
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());texture.needsUpdate=true;
  });
  fortressFacadeTexture.colorSpace=THREE.SRGBColorSpace;fortressFacadeTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());textures.push(fortressFacadeTexture);
  const fortressGroundSurface=makeFortressSurface('ground'),fortressRoadSurface=makeFortressSurface('road');
  const fortressFacadeMaterial=mat('#fff',.78,.22,'#18232b',{map:fortressFacadeTexture,emissiveIntensity:.2});
  // The receding skyline needs to retain its authored window/recess detail
  // through campaign fog; a restrained texture-matched emissive lift keeps
  // those surfaces legible without washing out the central gate.
  const fortressCitadelFacadeMaterial=mat('#d7d6cf',.82,.18,'#806044',{map:fortressFacadeTexture,emissiveMap:fortressFacadeTexture,emissiveIntensity:.2,fog:false});
  const fortressSkylineFacadeMaterial=new THREE.MeshBasicMaterial({map:fortressFacadeTexture,color:'#fff',toneMapped:true,fog:false});materials.push(fortressSkylineFacadeMaterial);
  for(const surface of [fortressGroundSurface,fortressRoadSurface]) {
    for(const texture of [surface.map,surface.emissiveMap]){
      texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
      texture.repeat.setScalar(surface===fortressGroundSurface?16:3);
    }
  }
  const fortressGroundMaterial=mat('#ccd8ff',.67,.34,0,{map:fortressGroundSurface.map,bumpMap:fortressGroundSurface.map,bumpScale:.05});
  const fortressRoadMaterial=mat('#fff',.76,.42,'#10191d',{map:fortressRoadSurface.map,emissiveMap:fortressRoadSurface.emissiveMap,emissiveIntensity:.72});
  const boxGeo = new THREE.BoxGeometry(1,1,1); geometries.push(boxGeo);
  const sphereGeo = new THREE.IcosahedronGeometry(1,0); geometries.push(sphereGeo);
  const cylGeo = new THREE.CylinderGeometry(1,1,1,8); geometries.push(cylGeo);
  const siloGeo = new THREE.CylinderGeometry(1,1,1,12); geometries.push(siloGeo);
  const capGeo = new THREE.CylinderGeometry(.15,.9,1,8); geometries.push(capGeo);
  const torusGeo = new THREE.TorusGeometry(1,.1,6,16); geometries.push(torusGeo);
  const mesh = (geo,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,parent=scene) => {
    const q=new THREE.Mesh(geo,m); q.position.set(x,y,z); q.scale.set(sx,sy,sz); q.castShadow=true;q.receiveShadow=true;parent.add(q);return q;
  };
  const box=(m,x,y,z,sx,sy,sz,parent)=>mesh(boxGeo,m,x,y,z,sx,sy,sz,parent);
  const group=(parent=scene)=>{const g=new THREE.Group();parent.add(g);return g;};
  const instanceBoxes=(parent,m,specs)=>{
    if(!specs.length)return null;
    const instances=new THREE.InstancedMesh(boxGeo,m,specs.length),dummy=new THREE.Object3D();
    specs.forEach((s,i)=>{dummy.position.set(s.x,s.y,s.z);dummy.rotation.set(0,s.ry||0,s.rz||0);dummy.scale.set(s.sx,s.sy,s.sz);dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix);});
    instances.instanceMatrix.needsUpdate=true;instances.castShadow=false;instances.receiveShadow=false;instances.computeBoundingSphere();parent.add(instances);return instances;
  };
  const pipe=(m,x,y,z,r,length,axis='y',parent=scene)=>{const q=mesh(cylGeo,m,x,y,z,r,length,r,parent);if(axis==='x')q.rotation.z=Math.PI/2;else if(axis==='z')q.rotation.x=Math.PI/2;return q;};
  const beam=(m,x,y,z,sx,sy,sz,rotation=0,parent=scene)=>{const q=box(m,x,y,z,sx,sy,sz,parent);q.rotation.y=rotation;return q;};
  function label(text,color='#e7d8b5',background=null) {
    const c=document.createElement('canvas'); c.width=512;c.height=128;const ctx=c.getContext('2d');
    if(background){ctx.fillStyle=background;ctx.fillRect(0,0,512,128);}ctx.fillStyle=color;ctx.font='bold 70px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,68);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);
    const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide});materials.push(m);return m;
  }
  const planeGeo = new THREE.PlaneGeometry(1,1); geometries.push(planeGeo);
  // Stream the articulated siege engine only when its chapter loads.
  let walker=null, walkerRequested=false, bossTarget=null;
  const eyeRegion=new THREE.Sphere(new THREE.Vector3(),6.1);
  const bodyRegion=new THREE.Sphere(new THREE.Vector3(),10);
  function requestWalker(){
    if (walkerRequested) return;
    walkerRequested=true;
    loadSovereign().then(asset=>{
      if (disposed) {asset.dispose();return;}
      walker=asset;
      district.beacon(asset.eye,0,0,0,175,0);
      const glow=asset.eye.children.at(-1);
      glow.material=glow.material.clone();
      walker.glow=glow;
      canvas.dataset.sovereign='rigged';
    }).catch(()=>{canvas.dataset.sovereign='standard';});
  }
  const fortressBackdropAspect=1774/887;
  const fortressBackdropTexture=new THREE.TextureLoader().load(new URL('../images/engine-basin.webp',import.meta.url).href,texture=>{texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;});
  fortressBackdropTexture.colorSpace=THREE.SRGBColorSpace;fortressBackdropTexture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());textures.push(fortressBackdropTexture);
  const fortressBackdropMaterial=new THREE.MeshBasicMaterial({map:fortressBackdropTexture,color:'#cfdbee',transparent:false,opacity:1,depthTest:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:true,fog:false});materials.push(fortressBackdropMaterial);
  function flatText(text,x,z,w=10){const q=mesh(planeGeo,label(text,'#88938b'),x,.025,z,w,w/4,1);q.rotation.x=-Math.PI/2;q.castShadow=false;return q;}
  const legacyStart=scene.children.length;
  box(M.ground,0,-.45,0,150,.8,130);
  for(const x of [-37.5,-22.5,-7.5,7.5,22.5,37.5])for(const z of [-20,0,20])box(M.groundPanel,x,-.025,z,13.5,.035,6.4);
  box(M.road,0,-.015,-6,110,.12,8.8);
  box(M.road,0,-.008,15,110,.1,7);
  for(const x of [-30,-15,0,15,30])box(M.road,x,-.01,1,6,.11,58);
  for(let x=-51;x<54;x+=5){box(M.roadMark,x,.055,-6,2.3,.035,.11);box(M.curb,x,.09,-10.7,4.8,.2,.18);box(M.curb,x,.09,-1.3,4.8,.2,.18);}
  for(const x of [-45,-30,-15,0,15,30,45]){beam(M.roadEdge,x,.065,-10.35,3.8,.045,.14);beam(M.roadEdge,x,.065,-1.65,3.8,.045,.14);}
  for(const x of [-22,-7,8,23])for(const z of [-19,-13,5,11])beam(M.roadMark,x,.045,z,.18,.025,2.4);
  for(const x of [-30,-15,0,15,30])for(let z=9;z<13;z+=.65)box(M.curb,x,.06,z,4,.03,.25);
  flatText('SECTOR 07',1,22,14);flatText('TRANSIT',-19,-6,8);flatText('KEEP CLEAR',19,15,11);flatText('CONVOY ROUTE',-33,-6,11);
  // Remote industrial scenery frames the arena without hiding combat lanes.
  for(let i=0;i<25;i++){
    const x=-63+i*5.2,h=7+((i*31)%17),z=-38-(i%3)*6,accent=i%3===0?M.orange:i%3===1?M.cyan:M.steel;
    box(i%2?M.dark:M.concreteDark,x,h/2,z,3.8,h,5.8);
    box(M.steel,x,h+.2,z,4.1,.3,6.1);
    box(M.black,x,h*.54,z-3.02,3.2,.18,.12);
    for(let j=2;j<h;j+=3){box(i%4===0?M.glass:M.dark,x,j,z+2.93,3,.45,.07);box(accent,x-1.4,j+.2,z-2.94,.18,.2,.08);}
    for(const side of [-1,1])box(M.steel,x+side*1.65,h*.52,z-2.98,.12,h*.9,.12);
    if(i%4===0){pipe(M.steel,x,h+2,z,.4,4);pipe(accent,x+.55,h+1.3,z,.11,3.4,'z');}
    if(i%5===2){box(M.orange,x,h*.72,z+3.05,1.7,.12,.09);box(M.yellow,x,h*.72+.18,z+3.05,.5,.05,.1);}
  }
  for(const x of [-44,44]){
    box(M.concrete,x,1.1,4,1.1,2.2,68);
    for(let z=-26;z<31;z+=5)box(M.yellow,x,2.28,z,1.2,.1,1.8);
    box(M.steel,x,10,-23,.6,20,.6);box(M.orange,x-5,19,-23,15,.6,.7);
    box(M.black,x-11,14,-23,.12,10,.12);box(M.orange,x-11,9,-23,1,.8,1);
  }
  // Low service crates and light masts placed beyond the useful play space.
  for(let i=0;i<12;i++){
    const x=-37+(i%6)*14,z=i<6?30:-28;
    box(i%2?M.orange:M.steel,x,.7,z,2.8,1.4,1.4);
    for(let j=0;j<4;j++)box(M.black,x-1+j*.65,.7,z+.73,.08,1.2,.03);
    box(M.black,x+3,3,z,.12,6,.12);box(M.window,x+3,6,z-.4,1,.16,.8);box(M.cyan,x+3,6.6,z-.4,.3,.08,.3);
  }
  function makeRefineryYard(x,z,scale=1){
    const g=group();g.position.set(x,0,z);
    box(M.concreteDark,0,.18,0,13*scale,.36,6.4*scale,g);
    box(M.steel,0,.4,-3.05*scale,13.3*scale,.1,.18,g);
    for(const [dx,h]of[[-4.5,4.6],[-1.5,6.2],[1.7,5.3],[4.4,3.8]]){
      mesh(siloGeo,dx%2?M.steelLight:M.concrete,dx*scale,h*scale*.5,0,.85*scale,h*scale,.85*scale,g);
      mesh(capGeo,M.dark,dx*scale,(h+.65)*scale,0,.9*scale,.75*scale,.9*scale,g);
      mesh(torusGeo,M.orange,dx*scale,h*scale*.55,0,.88*scale,.88*scale,.88*scale,g);
      pipe(M.cyan,dx*scale,.8*scale,0,.08*scale,(h-1)*scale,'y',g);
    }
    pipe(M.orange,0,2.2*scale,-1.1*scale,.13*scale,9*scale,'x',g);
    pipe(M.steel,0,3.35*scale,1.25*scale,.1*scale,9*scale,'x',g);
    for(const dx of [-5.5,5.5]){pipe(M.steel,dx*scale,2.3*scale,-1.1*scale,.08*scale,3*scale,'y',g);box(M.yellow,dx*scale,3.85*scale,-1.1*scale,.8*scale,.08,.18*scale,g);}
    for(const dx of [-5.6,5.6]){box(M.steel,dx*scale,3.1*scale,0, .18*scale,6.2*scale,.18*scale,g);beam(M.orange,0,5.9*scale,0,11.5*scale,.18*scale,.18*scale,0,g);}
    for(let dx=-4.8;dx<=4.8;dx+=1.6)box(M.black,dx*scale,5.7*scale,0,.07*scale,.8*scale,.07*scale,g);
    const sign=mesh(planeGeo,label('NORTH YARD','#ffe2a5','#26373a'),0,4.4*scale,-3.18*scale,7*scale,.72*scale,1,g);sign.castShadow=false;
    return g;
  }
  function makeTransitGantry(x,z,span=10){
    const g=group();g.position.set(x,0,z);
    for(const side of [-1,1]){box(M.steel,side*span*.5,3.2,0,.5,6.4,.5,g);box(M.orange,side*span*.5,6.25,0,.8,.18,1.1,g);}
    beam(M.steel,0,6.2,0,span,.45,.45,0,g);beam(M.orange,0,5.85,0,span*.82,.16,.18,0,g);
    for(let i=-4;i<=4;i+=2)box(i%4?M.black:M.yellow,i,5.98,0,.2,.28,.62,g);
    for(const side of [-1,1]){beam(M.steel,side*span*.25,4.5,0,span*.5,.16,.16,side<0?-.45:.45,g);}
    const sign=mesh(planeGeo,label('TRANSIT / 07','#ffe2a5','#24383b'),0,4.8,-.56,5.8,.6,1,g);sign.castShadow=false;
    return g;
  }
  makeRefineryYard(-27,23,.9);
  makeRefineryYard(29,25,.72);
  makeTransitGantry(-29,15,9);
  makeTransitGantry(28,15,9);
  const legacyWorld=new THREE.Group();
  for(const child of scene.children.slice(legacyStart))legacyWorld.add(child);
  scene.add(legacyWorld);
  const buildings=new Map(),enemies=new Map(),shots=new Map(),effects=new Map();
  const hostileLabel=label('CONVOY','#ffc195'),escortLabel=label('ESCORT','#ffa191'),ripLabel=label('RIP GUN','#ffe392');
  for(const m of [hostileLabel,escortLabel,ripLabel])m.depthTest=false;
  const towerGuideLabel=label('PUNCH TOWER','#fff0bd','#6b361e'),fallGuideLabel=label('FALL LINE','#fff0bd','#6b361e');
  for(const m of [towerGuideLabel,fallGuideLabel])m.depthTest=false;
  const markerRed=new THREE.MeshBasicMaterial({color:0xff795e,depthTest:false,depthWrite:false}),markerBg=new THREE.MeshBasicMaterial({color:0x18232a,depthTest:false,depthWrite:false});materials.push(markerRed,markerBg);
  function addMarker(v,e){v.marker=group();v.marker.renderOrder=10;v.markerLabel=mesh(planeGeo,e.type==='tank'?hostileLabel:escortLabel,0,0,0,2.7,.65,1,v.marker);v.markerLabel.renderOrder=11;v.markerLabel.castShadow=false;const bg=mesh(planeGeo,markerBg,0,-.4,0,1.9,.12,1,v.marker);bg.renderOrder=11;bg.castShadow=false;v.hpBar=mesh(planeGeo,markerRed,0,-.4,.01,1.9,.075,1,v.marker);v.hpBar.renderOrder=12;v.hpBar.castShadow=false;}
  function makeMech(enemy=false){
    const g=group(),paint=enemy?M.enemy:M.orange,legs=[];
    for(const side of [-1,1]){
      const leg=group(g);leg.position.set(side*.62,0,0);legs.push(leg);
      box(M.black,0,.31,.22,.77,.55,1.4,leg);box(paint,0,.64,.02,.64,.6,.87,leg);
      box(M.steel,0,1.11,-.04,.31,.65,.34,leg);box(paint,0,1.47,-.04,.67,.55,.7,leg);
      mesh(cylGeo,M.black,0,1.6,-.03,.26,.72,.26,leg).rotation.z=Math.PI/2;
      box(M.steel,side*.26,1.03,-.26,.09,.92,.09,leg);
    }
    box(M.black,0,1.83,0,1.32,.51,.84,g);
    const torso=group(g);torso.position.y=2.1;
    box(paint,0,.39,0,1.48,1.03,1.01,torso);box(M.black,0,.59,.52,1.03,.6,.13,torso);
    box(enemy?M.red:M.cyan,0,.65,.61,.87,.19,.06,torso);
    box(M.steel,0,.88,.11,.97,.15,1.05,torso);
    for(const side of [-1,1]){
      box(paint,side*1.02,.5,0,.65,.74,1.03,torso);box(M.black,side*1.03,-.1,.1,.32,.62,.42,torso);
      if(side>0)box(paint,side*1.05,-.35,.35,.58,.6,.67,torso);
      box(M.yellow,side*1.03,.84,.18,.43,.07,.37,torso);
      for(let i=0;i<3;i++)box(M.dark,side*.43,.24+i*.17,-.53,.45,.06,.06,torso);
      mesh(cylGeo,M.black,side*.51,.86,-.43,.15,.8,.15,torso);
    }
    const fist=group(torso);fist.position.set(-1.05,-.35,.35);box(M.steel,0,0,0,.68,.64,.83,fist);box(paint,0,0,-.38,.74,.68,.24,fist);for(let j=0;j<3;j++)box(M.orangeLight,-.22+j*.22,0,.44,.12,.36,.1,fist);
    const cannon=group(torso);cannon.position.set(1.06,-.21,.63);
    box(M.black,0,0,.48,.41,.39,1.36,cannon);box(M.steel,0,0,1.1,.54,.48,.42,cannon);
    box(M.dark,0,0,1.325,.32,.25,.04,cannon);
    const muzzle=mesh(sphereGeo,M.flash,0,0,1.7,.32,.32,.65,cannon);muzzle.visible=false;
    const core=box(enemy?M.red:M.cyan,0,.3,-.565,.45,.5,.05,torso);
    const ringGeo=new THREE.RingGeometry(1.15,1.27,40);geometries.push(ringGeo);
    const ring=mesh(ringGeo,enemy?M.red:M.cyan,0,.05,0);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
    return {g,torso,legs,cannon,muzzle,core,ring,fist};
  }
  const player=makeMech();
  player.ring.name='player-ring';
  const silhouetteMaterial=new THREE.MeshBasicMaterial({color:'#65ffe7',transparent:true,opacity:.38,depthTest:false,depthWrite:false});materials.push(silhouetteMaterial);
  const silhouette=player.g.clone(true),playerParts=[],ghostParts=[];player.g.traverse(v=>playerParts.push(v));silhouette.traverse(v=>{ghostParts.push(v);if(v.isMesh){v.material=silhouetteMaterial;v.renderOrder=25;v.castShadow=false;v.receiveShadow=false;}});scene.add(silhouette);
  let lifter=null, disposed=false;
  loadLifter().then(rig=>{
    if (disposed) { rig.dispose(); return; }
    lifter=rig;
    for (const part of playerParts) if (part.isMesh) part.visible=false;
    // The old low-poly form casts no shadow but stays available as a
    // through-building silhouette with the same color as the location ring.
    scene.add(rig.root);
    canvas.dataset.pilot='tug';
  }).catch(()=>{canvas.dataset.pilot='standard';});
  const steam=group(player.g);
  for(let i=0;i<5;i++)mesh(sphereGeo,M.smoke,0,0,0,.4,.4,.4,steam);
  function makeTank(){
    const g=group();
    const tracks=group(g);tracks.name='tank-tracks';
    for(const side of [-1,1]){
      box(M.black,0,.44,side*.85,2.8,.7,.5,tracks);
      for(let j=-1;j<=1;j+=.4)box(M.steel,j,.48,side*1.11,.14,.47,.05,tracks);
      box(M.orangeLight,side*1.04,.78,0,.12,.12,.9,g);
    }
    box(M.enemy,0,.82,0,2.5,.65,1.72,g);box(M.steel,0,1.06,0,2.28,.13,1.51,g);box(M.rust,0,.72,-.9,1.15,.16,.08,g);
    const turret=group(g);box(M.enemy,0,1.37,0,1.2,.58,1.25,turret);
    box(M.black,0,1.43,1.2,.25,.24,1.8,turret);box(M.steel,0,1.43,2.05,.38,.32,.27,turret);
    box(M.red,0,1.27,.64,.55,.12,.05,turret);box(M.yellow,0,1.69,-.54,.7,.08,.08,turret);
    box(M.black,-.36,1.93,-.28,.035,1.1,.035,turret);
    return{g,turret};
  }
  function makeHunter(){
    const g=group(),legs=[],legFrame=group(g);legFrame.name='hunter-legs';
    // A low, forward stalk and two ground hammers distinguish the close-range unit.
    for(const side of [-1,1]){
      const leg=group(legFrame);leg.position.x=side*.61;legs.push(leg);
      box(M.black,0,.18,.08,.48,.34,1.12,leg);
      const shin=box(M.steel,0,.6,-.16,.22,.9,.24,leg);shin.rotation.x=-.5;
      pipe(M.black,0,1.02,-.4,.23,.56,'x',leg);
      const thigh=box(M.enemy,0,1.28,-.2,.42,.68,.43,leg);thigh.rotation.x=.6;
      box(M.orangeLight,side*.23,.52,.16,.06,.56,.14,leg);
    }
    const torso=group(g);torso.position.y=1.7;
    const armor=box(M.enemy,0,.08,0,.98,.67,.76,torso);armor.rotation.x=.24;
    box(M.black,0,.22,.39,.8,.3,.24,torso);box(M.red,0,.24,.53,.6,.09,.04,torso);
    for(const side of [-1,1]){
      const fin=box(M.steel,side*.42,.51,-.3,.15,.8,.48,torso);fin.rotation.x=-.35;
      pipe(M.black,side*.35,.12,-.46,.14,.64,'y',torso);
    }
    const arms=group(torso);arms.name='hunter-arms';
    for(const side of [-1,1]){
      pipe(M.black,side*.64,.06,.02,.2,.32,'x',arms);
      const arm=box(M.enemy,side*.92,-.20,.13,.34,.78,.45,arms);arm.rotation.x=-.22;
      pipe(M.steel,side*.92,-.50,.25,.11,.65,'y',arms);
      box(M.steelLight,side*.92,-.85,.25,.43,.33,.50,arms);
      box(M.orangeLight,side*.92,-.97,.25,.43,.09,.50,arms);
    }
    const chargeLane=group(g);chargeLane.name='hunter-charge-lane';chargeLane.visible=false;
    const lane=box(M.warning,0,.10,5.85,4.8,.04,16.5,chargeLane);lane.castShadow=false;
    for(const side of [-1,1]){const edge=box(M.orangeLight,side*2.4,.13,5.85,.12,.04,16.5,chargeLane);edge.castShadow=false;}
    const tip=box(M.orangeLight,0,.13,14.1,4.8,.04,.18,chargeLane);tip.castShadow=false;
    return{g,torso,legs,arms,chargeLane};
  }
  function makeArtillery(){
    const g=group(),braces=group(g);braces.name='artillery-braces';
    box(M.black,0,.31,0,1.6,.48,1.65,g);box(M.steel,0,.59,0,1.25,.26,1.35,g);
    for(const side of [-1,1])for(const front of [-1,1]){
      const brace=box(M.enemy,side*.58,.31,front*.49,.22,.28,.78,braces);brace.rotation.y=side*front*.63;
      box(M.black,side*.84,.13,front*.60,.32,.22,.42,braces);
      pipe(M.steel,side*.59,.43,front*.43,.08,.42,'y',braces);
    }
    pipe(M.black,0,.91,0,.61,.65,'y',g);pipe(M.steel,0,1.15,0,.57,.16,'y',g);
    const turret=group(g),weapon=group(turret);weapon.name='weapon';
    box(M.enemy,0,1.45,-.06,1.03,.56,.9,turret);
    for(const side of [-1,1]){
      box(M.dark,side*.58,1.52,-.25,.32,.74,.7,turret);
      for(let i=0;i<3;i++)box(M.yellow,side*.755,1.32+i*.2,-.24,.025,.09,.5,turret);
    }
    // The steep split barrel reads as indirect fire and stays within the base footprint.
    weapon.position.set(0,1.65,.03);weapon.rotation.x=-1.03;
    const rails=group(weapon);rails.name='artillery-rails';
    for(const side of [-1,1]){
      box(M.steel,side*.28,0,.7,.19,.3,2.32,rails);
      box(M.dark,side*.28,.02,.67,.11,.12,2.4,rails);
      box(M.orangeLight,side*.28,.18,.65,.09,.05,1.95,rails);
    }
    box(M.black,0,-.04,-.36,.85,.53,.62,weapon);
    box(M.steel,0,-.14,1.7,.78,.13,.19,rails);
    box(M.red,0,.19,-.1,.22,.05,.25,weapon);
    return{g,turret,weapon,rails,braces};
  }
  function makeFortress(){
    const g=group(),turret=group(g),legs=[];
    const sovereignArmor=mat('#81999d',.43,.3,'#1b292d');
    const dormantCoreMaterial=mat('#ff9b48',.3,.24,'#c94e18');
    // Diagonal front/rear stances make all four articulated load paths visible
    // from the encounter camera instead of stacking them into a gate-like pair.
    for(const [side,x,z] of [[-1,21,15],[1,21,15],[-1,17,-17],[1,17,-17]]){
      const leg=group(g),index=legs.length;leg.position.set(side*x,0,z);
      const shoulder=box(sovereignArmor,side*15.8,10.7,z*.72,9.2,4.7,6.6,g);shoulder.rotation.z=-side*.12;
      box(M.steelLight,side*16.3,11.6,z*.82,5.1,.38,5.7,g);
      const mount=box(M.steel,side*(x-2.1),8.65,z,6.3,1.65,4.4,g);mount.rotation.z=-side*.08;
      box(M.black,side*(x-1.8),8.55,z,4.4,1.95,3.4,g);
      const hip=group(leg);hip.position.y=12.8;
      box(M.black,0,0,0,5.1,1.45,5.1,hip);
      box(sovereignArmor,0,-1.95,0,4.15,3.65,4.05,hip);
      box(M.steelLight,0,-3.35,.22,3.05,.9,3.05,hip);
      for(const out of [-1,1])pipe(M.orange,out*1.42,-2.15,.15,.2,2.35,'y',hip);
      box(M.black,0,-4.7,-.22,2.55,3.35,2.6,hip);
      box(M.steelLight,side*.95,-4.65,.04,.42,2.6,2.72,hip);
      const knee=group(leg);knee.position.set(side*.34,6.2,0);
      pipe(M.black,0,0,0,.98,4.5,'x',knee);
      mesh(sphereGeo,M.steelLight,0,0,.05,1.88,1.68,1.82,knee);
      mesh(sphereGeo,M.orangeLight,0,0,1.03,.82,.8,.58,knee);
      box(M.black,0,.05,1.48,1.9,.28,.24,knee);
      const shin=group(knee);shin.position.set(side*.45,-.58,0);
      mesh(capGeo,M.steelLight,0,-1.48,.12,1.85,4.05,1.82,shin);
      box(M.black,0,-1.9,.74,1.48,3.05,.72,shin);
      for(const out of [-1,1]){
        pipe(M.orange,out*1.02,-1.6,1.01,.2,2.9,'y',shin);
        beam(M.dark,out*1.18,-1.45,-.25,.38,3.05,.36,out*-.12,shin);
      }
      const ankle=group(leg);ankle.position.set(side*.72,1.45,0);
      mesh(sphereGeo,M.black,0,0,.1,1.86,1.08,1.82,ankle);
      mesh(sphereGeo,M.orangeLight,0,0,1.03,.82,.72,.78,ankle);
      const foot=group(leg);foot.position.set(side*.95,.82,0);foot.rotation.y=(z<0?Math.PI:0)+side*.16;
      box(M.black,0,0,.5,7.2,1.55,8.2,foot);
      box(M.steelLight,0,.8,1.02,6.25,.18,6.1,foot);
      box(M.orange,0,.86,3.55,5.2,.22,1.35,foot);
      for(const out of [-1,1])box(M.orangeLight,out*2.5,.92,3.55,.34,.24,1.55,foot);
      leg.userData={hip,knee,shin,ankle,foot,index};legs.push(leg);
    }
    // A layered, forward-thrusting hull: dark undercarriage, rust armor and
    // pale service plates provide scale breaks and distinct material reads.
    box(M.black,0,10.9,0,20,3.5,21,g);
    box(M.dark,0,12.55,0,22,.72,18,g);
    box(sovereignArmor,0,14.8,-.4,19,4.5,16,g);
    box(M.steel,0,17.12,-1,16,.72,14,g);
    const prow=box(sovereignArmor,0,13.3,7.5,16,3.6,8,g);prow.rotation.x=-.1;
    box(M.black,0,10.9,9.7,13,1.1,6,g);
    box(M.steelLight,0,10.15,11.5,12,.18,2,g);
    for(const side of [-1,1]){
      const cheek=box(M.steel,side*9.4,15.4,5.1,3.2,5.9,9,g);cheek.rotation.z=side*-.18;
      box(M.orange,side*9.15,15.3,9.67,2.65,.22,1.4,g);
      for(let y=12;y<=18;y+=2)box(M.yellow,side*10.6,y,5.5,.14,.32,4.7,g);
    }
    // The command tower rises off-centre; the lower starboard gun shelf and
    // port exhaust stack deliberately keep the profile unequal.
    box(M.dark,-2.8,19.8,-2.3,11,3.8,9,g);
    box(sovereignArmor,-4.2,22.65,-2.4,9,3.1,7.8,g);
    box(M.steel,-4.2,24.35,-2.4,7.8,.4,6.5,g);
    box(M.black,-4.2,26.1,-2.6,6.2,3,5.4,g);
    box(M.glass,-4.2,26.1,.28,4.5,1.25,.16,g);
    box(M.red,-4.2,27.1,.4,3.8,.16,.12,g);
    box(M.orange,-9.5,20, -.4,3.4,5.8,5.6,g);
    for(const z of [-2,1.1])pipe(M.black,-9.4,24.1,z,.72,5.2,'y',g);
    for(const z of [-2,1.1])pipe(M.orange,-9.4,25.3,z,.18,2.5,'y',g);
    // An offset battery sits low on the right shoulder, aimed past the prow.
    box(sovereignArmor,9.2,19.7,-1.2,7.8,5.8,10,g);
    box(M.steel,9.2,22.55,-1.2,8.1,.35,9.1,g);
    for(const dx of [-1.55,0,1.55]){
      pipe(M.black,9.2+dx,20.7,7.15,.52,10.4,'z',turret);
      pipe(M.steel,9.2+dx,20.7,12.1,.63,1.3,'z',turret);
      pipe(M.orange,9.2+dx,20.7,4.7,.11,.5,'z',turret);
    }
    for(const side of [-1,1]){
      box(M.steel,side*8.2,21.3,-8.5,2.6,5.6,4.5,g);
      for(let i=0;i<4;i++)box(M.orangeLight,side*8.2,20.1+i*.75,-6.16,1.15,.12,.12,g);
      pipe(M.black,side*11.5,19.6,-6.2,.62,8,'y',g);
    }
    // Front-facing heat exchanger and shield core give the approach a clear
    // target; the existing phase animation still owns its color and pulse.
    box(M.black,0,14.6,13.1,5.8,5.8,1.5,g);
    box(M.red,0,14.6,13.92,4.2,4.25,.22,g);
    for(let i=-2;i<=2;i++)box(M.steel,i*.78,14.55,14.12,.14,3.75,.16,g);
    for(const side of [-1,1]){
      const guard=box(M.enemy,side*3.6,14.6,13.35,2.25,6.1,2.2,g);guard.rotation.z=side*.13;
      box(M.orange,side*3.55,14.6,14.52,.25,4.3,.12,g);
    }
    const core=mesh(sphereGeo,M.cyan,0,14.6,14.7,1.3,1.3,.72,g);
    const haloMaterial=new THREE.MeshBasicMaterial({color:0xff6550,transparent:true,opacity:.38,depthTest:false,depthWrite:false});materials.push(haloMaterial);
    const halo=mesh(torusGeo,haloMaterial,0,14.6,15.95,1.85,1.85,1,g);halo.castShadow=false;halo.renderOrder=16;
    // Hazard bands, cooling vents and underslung pipes break up the armor slabs.
    for(let i=-8;i<=8;i+=2){box(i%4?M.steel:M.orange,i,18.2,8.35,.9,.16,.18,g);box(M.black,i,12.9,-10.2,.75,.24,3.1,g);}
    for(const side of [-1,1])for(const z of [-7,7]){
      pipe(M.black,side*10.5,11.1,z,.3,6.8,'x',g);
      pipe(M.orange,side*10.5,11.1,z,.13,6.5,'x',g);
    }
    // The lower-detail 3D walker remains playable while the model streams.
    const groundShadow=mesh(discGeo,sovereignShadowMaterial,0,.035,0,31,15,1,g);groundShadow.rotation.x=-Math.PI/2;groundShadow.castShadow=false;groundShadow.receiveShadow=false;
    return {g,turret,legs,core,halo,dormantCoreMaterial,groundShadow};
  }
  function makeBuilding(b){
    const root=group(),pivot=group(root);root.position.set(b.x,0,b.z);
    const h=b.h,w=b.w,d=b.d;
    if(b.kind==='train'){
      box(M.black,0,.65,0,w,1.3,d,pivot);box(M.rust,0,2.5,0,w-1,3,d-.4,pivot);box(M.steel,0,4.1,0,w,.3,d+.2,pivot);
      for(const side of [-1,1])for(const x of [-4,-2,2,4]){const wheel=mesh(cylGeo,M.black,x,.8,side*2.5,.8,.3,.8,pivot);wheel.rotation.x=Math.PI/2;box(M.cyan,x,2.8,side*2.32,1.1,.6,.1,pivot);box(M.steel,x,2.8,side*2.4,.1,.8,.1,pivot);}
      box(M.yellow,0,1.3,2.4,w-1,.2,.15,pivot);box(M.steel,0,1,-2.8,w,1,.2,pivot);
      const beacon=mesh(sphereGeo,M.cyan,-4,4.5,0,.2,.2,.2,pivot),damage=group(pivot),rubble=group(root);damage.visible=false;rubble.visible=false;
      return{root,pivot,rubble,damage,beacon,w,d,h};
    }
    const isTower=String(b.id).startsWith('tower');
    const bodyMat=mat(b.color||(isTower?'#718498':'#88979a'),.52,.39,0,{map:district.wall,bumpMap:district.wall,bumpScale:.06});
    bodyMat.color.multiplyScalar(2.05);
    box(bodyMat,0,h*.5,0,w,h,d,pivot);
    box(M.concreteDark,0,.44,0,w+.08,.88,d+.08,pivot);
    box(M.steelLight,0,.94,0,w+.16,.12,d+.16,pivot);
    box(M.steel,0,h+.12,0,w+.5,.26,d+.5,pivot);
    box(M.black,0,h+.65,0,w*.64,1.08,d*.64,pivot);
    box(isTower?M.orange:M.cyan,0,h*.37,d*.5+.035,w*.68,.1,.07,pivot);
    box(M.black,0,h*.39,d*.5+.045,w*.72,.035,.05,pivot);
    box(isTower?M.cyan:M.orange,0,h*.68,d*.5+.035,w*.42,.08,.07,pivot);
    box(M.steel,-w*.42,h*.5,-d*.5-.035,.16,h*.78,.08,pivot);
    for(let y=1.45;y<h-.5;y+=2.35)box(isTower?M.orange:M.steel,-w*.42,y,-d*.5-.055,.23,.11,.1,pivot);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      box(M.steel,sx*w*.46,h*.5,sz*d*.46,.3,h,.3,pivot);
      box(M.yellow,sx*w*.461,1.25,sz*d*.47,.4,1.6,.4,pivot);
      for(let k=0;k<4;k++)box(M.dark,sx*w*.462,.63+k*.4,sz*d*.475,.42,.13,.42,pivot);
    }
    const roofUnit=group(pivot);
    box(M.dark,-w*.2,h+1.18,-d*.08,.88,.55,.78,roofUnit);
    box(M.steelLight,-w*.2,h+1.48,-d*.08,1.05,.08,.94,roofUnit);
    for(const sx of [-1,1])box(M.orange,sx*w*.28,h+1.05,d*.08,.16,.75,.16,roofUnit);
    pipe(M.black,w*.27,h+1.25,-d*.12,.11,1.4,'y',roofUnit);
    pipe(M.cyan,w*.27,h+1.95,-d*.12,.17,.24,'y',roofUnit);
    if(isTower){
      beam(M.steel,-w*.25,h+1.78,0,1.8,.09,.09,0,roofUnit);
      beam(M.steel,w*.25,h+2.1,0,1.15,.08,.08,0,roofUnit);
      pipe(M.orange,0,h+2.1,0,.06,1.25,'y',roofUnit);
    }
    if(b.kind==='reactor'){
      for(const x of [-w*.25,w*.25]){pipe(M.steel,x,h+2,0,1.1,4,'y',roofUnit);mesh(torusGeo,M.orange,x,h+3,0,1.2,1.2,1.2,roofUnit).rotation.x=Math.PI/2;pipe(M.cyan,x,h+2.1,1.15,.09,3,'y',roofUnit);}
      for(const x of [-w*.42,w*.42])pipe(M.orange,x,h*.55,d*.5+.3,.25,h*.85,'y',pivot);
    }else if(b.kind==='desert'){
      const roof=box(M.rust,0,h+.7,0,w+1,.3,d+1,roofUnit);roof.rotation.z=.12;
      for(let x=-w/2+.5;x<w/2;x+=.8)box(M.steel,x,h*.5,d*.5+.1,.08,h*.85,.15,pivot);
      box(M.orange,0,1.5,d*.5+.2,w*.65,2.4,.3,pivot);
    }else if(b.kind==='flood'){
      for(const side of [-1,1]){box(M.steel,side*w*.55,h*.7,0,1.1,.2,d+1,pivot);box(M.cyan,side*w*.58,h*.7+.5,0,.1,1,d+1,pivot);}
      pipe(M.rust,-w*.4,h*.5,d*.55,.15,h,'y',pivot);
      box(M.cyan,0,.4,d*.52,w,.08,.06,pivot);
    }else if(b.kind==='fortress'){
      for(let z=-2;z<=2;z+=2)box(M.steel,0,h+.5,z,w+1,1,.6,pivot);
      for(const side of [-1,1]){const armor=box(M.enemy,side*w*.45,h*.5,0,1,h,d+1,pivot);armor.rotation.z=side*.12;}
    }
    const beaconPole=pipe(M.dark,0,h+1.63,d*.18,.055,.8,'y',pivot);
    const beacon=mesh(sphereGeo,isTower?M.orangeLight:M.yellow,0,h+2.08,d*.18,.18,.18,.18,pivot);beacon.castShadow=false;
    // Instanced windows: hundreds of facade panes without hundreds of draw calls.
    const panes=[];const lit=[];
    for(let y=2.2;y<h-.5;y+=1.6){
      for(let x=-w*.5+.7;x<w*.5-.3;x+=.9)for(const sign of [-1,1]){
        const a={x,y,z:sign*(d*.5+.025),sx:.56,sy:.83,sz:.04};(((Math.round(y*10+x*5)+sign)%5)===0?lit:panes).push(a);
      }
      for(let z=-d*.5+.7;z<d*.5-.3;z+=.9)for(const sign of [-1,1]){
        const a={x:sign*(w*.5+.025),y,z,sx:.04,sy:.83,sz:.56};(((Math.round(y*10+z*5)+sign)%5)===0?lit:panes).push(a);
      }
      box(M.black,0,y+.59,0,w+.09,.09,d+.09,pivot);
    }
    const dummy=new THREE.Object3D();
    for(const [arr,m]of [[panes,M.glass],[lit,M.window]])if(arr.length){
      const inst=new THREE.InstancedMesh(boxGeo,m,arr.length);
      arr.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.sx,v.sy,v.sz);dummy.rotation.set(0,0,0);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);});pivot.add(inst);
    }
    const sign=mesh(planeGeo,label((isTower?'T-':'D-')+String(b.id).slice(-1).toUpperCase(),'#f4dfae','#283a40'),0,h*.7,d*.5+.08,Math.min(w*.75,3.8),1,1,pivot);sign.castShadow=false;
    // Ground-floor shutters and maintenance lights give a sense of scale.
    const strips=[], posts=[], frames=[];
    for (const sign of [-1,1]) {
      const z=sign*(d*.5+.12);
      frames.push({x:0,y:.8,z,sx:w*.55,sy:1.6,sz:.13});
      for (let j=0;j<6;j++) strips.push({x:0,y:.14+j*.22,z:z+sign*.08,sx:w*.51,sy:.09,sz:.08});
      for (const s of [-1,1]) {
        posts.push({x:s*w*.314,y:.9,z,sx:.16,sy:1.8,sz:.3});
        const ox=s*(w*.5-.13);
        frames.push({x:ox,y:h*.55,z,sx:.16,sy:h*.85,sz:.24});
        for (let k=0;k<3;k++) strips.push({x:ox,y:h*.68+k*.24,z:z+sign*.13,sx:.19,sy:.1,sz:.12});
      }
      const light=box(isTower?M.orangeLight:M.cyan,0,1.68,z+sign*.1,w*.5,.12,.16,pivot);
      light.castShadow=false;
      district.beacon(pivot,0,1.68,z+sign*.2,2.6,isTower?0:1);
      district.reflection(pivot,0,z+sign*1.4,w,5,isTower?0:1);
    }
    instanceBoxes(pivot,M.black,frames);
    instanceBoxes(pivot,M.steel,strips);
    instanceBoxes(pivot,isTower?M.yellow:M.steelLight,posts);
    district.beacon(pivot,0,h+2.08,d*.18,2.3,0);
    const damage=box(M.warning,0,.18,0,w+.35,.2,d+.35,pivot);damage.visible=false;
    const rubble=group(root);rubble.visible=false;
    box(M.rubbleDark,0,d*.23,h*.5,w,d*.46,h,rubble);
    for(let i=0;i<12;i++){
      const a=i*2.399,s=.72+(i%3)*.42,rx=((i%3)-1)*w*.3,rz=(Math.floor(i/3)+.5)*h/4;
      const q=mesh(boxGeo,i%3?M.rubble:(i%2?M.steel:M.rubbleDark),rx,d*.45+(i%4)*.22,rz,s,1+(i%3)*.26,h/5,rubble);q.rotation.set(i*.05,a*.04,i*.08);
    }
    return{root,pivot,rubble,damage,beacon,beaconPole,w,d,h};
  }
  const aimRingGeo=new THREE.RingGeometry(.68,.78,40);geometries.push(aimRingGeo);
  const aim=mesh(aimRingGeo,M.cyan,0,.06,0);aim.rotation.x=-Math.PI/2;aim.castShadow=false;
  const preview=new THREE.ArrowHelper(new THREE.Vector3(0,0,-1),new THREE.Vector3(),8,0xffc65c,1.8,.9);scene.add(preview);preview.visible=false;
  const fallFootprint=box(M.warning,0,.035,0,1,.035,1);fallFootprint.castShadow=false;fallFootprint.visible=false;
  const fallLane=group();fallLane.visible=false;
  for(let i=0;i<9;i++){
    const strip=box(i%2?M.warning:M.warningDark,0,.06,(i+.5)/9,1,.045,.085,fallLane);strip.castShadow=false;
  }
  const fallLaneEdgeA=box(M.warning, -.5,.055,.5,.035,.04,1,fallLane);fallLaneEdgeA.castShadow=false;
  const fallLaneEdgeB=box(M.warning, .5,.055,.5,.035,.04,1,fallLane);fallLaneEdgeB.castShadow=false;
  const towerGuide=group();
  const towerGuideRing=mesh(aimRingGeo,M.warning,0,.08,0,1.55,1.55,1,towerGuide);towerGuideRing.rotation.x=-Math.PI/2;towerGuideRing.castShadow=false;
  const towerGuideBeam=mesh(cylGeo,M.warning,0,1,0,.12,1,.12,towerGuide);towerGuideBeam.castShadow=false;
  const towerGuideText=group(towerGuide);
  const towerGuideBillboard=mesh(planeGeo,towerGuideLabel,0,1,0,3.7,.58,1,towerGuideText);towerGuideBillboard.renderOrder=14;towerGuideBillboard.castShadow=false;
  const fallGuideBillboard=mesh(planeGeo,fallGuideLabel,0,1,0,3.2,.58,1,towerGuideText);fallGuideBillboard.renderOrder=14;fallGuideBillboard.castShadow=false;fallGuideBillboard.visible=false;
  towerGuide.visible=false;
  function makeEffect(type){
    const kind=type||'impact',g=group();g.userData.effectType=kind;
    if(kind==='collapse'||kind==='dust'){
      for(let i=0;i<9;i++)mesh(sphereGeo,i%3===0?M.concreteDark:i%3===1?M.rubble:M.smoke,0,0,0,1,1,1,g);
      const ring=mesh(aimRingGeo,M.warning,0,.08,0,1,1,1,g);ring.rotation.x=-Math.PI/2;ring.userData.effectPart='ring';ring.castShadow=false;
    }else if(kind==='explosion'||kind==='impact'||kind==='punch'||kind==='hit'||kind==='rip'){
      for(let i=0;i<7;i++)mesh(sphereGeo,i<2?M.flash:i<4?M.orange:i===4?M.warning:M.smoke,0,0,0,1,1,1,g);
      const ring=mesh(aimRingGeo,kind==='punch'?M.cyan:M.warning,0,.08,0,1,1,1,g);ring.rotation.x=-Math.PI/2;ring.userData.effectPart='ring';ring.castShadow=false;
    }else{
      for(let i=0;i<4;i++)mesh(sphereGeo,i<2?M.flash:M.orange,0,0,0,1,1,1,g);
    }
    return g;
  }
  const world=group(),landmarks=new Map(),strikeMeshes=new Map();
  const fortressEncounterClutter=[];
  const objectiveMaterial=new THREE.MeshBasicMaterial({color:0xffcc70,transparent:true,opacity:.6,depthWrite:false});materials.push(objectiveMaterial);
  const dangerMaterial=new THREE.MeshBasicMaterial({color:0xff4232,transparent:true,opacity:.35,depthWrite:false});materials.push(dangerMaterial);
  const waterMaterial=mat('#18717d',.16,.65,0,{transparent:true,opacity:.75});
  const fireMaterial=mat('#e05b16',.8,.1,'#a52d05',{transparent:true,opacity:.8});
  const discGeo=new THREE.CircleGeometry(1,48);geometries.push(discGeo);
  const sovereignShadowMaterial=new THREE.MeshBasicMaterial({color:0x05090c,transparent:true,opacity:.24,depthTest:true,depthWrite:false});materials.push(sovereignShadowMaterial);
  const sovereignPhaseHaloMaterial=new THREE.MeshBasicMaterial({color:0xff6550,transparent:true,opacity:.25,depthTest:true,depthWrite:false});materials.push(sovereignPhaseHaloMaterial);
  const zoneRingGeo=new THREE.RingGeometry(.98,1,64);geometries.push(zoneRingGeo);
  const labels={boss:label('SOVEREIGN','#ffb598'),artillery:label('ARTILLERY','#ffae80'),hunter:label('HUNTER','#ff8271')};
  Object.values(labels).forEach(m=>m.depthTest=false);
  const assetBase={materials:materials.length,textures:textures.length,geometries:geometries.length};
  let worldState=null,finaleGate=null,finaleGateOpen=0,fortressCitadel=null,fortressBackdrop=null;
  function resetWorld(state){
    for(const map of [buildings,enemies,shots,effects,landmarks,strikeMeshes]){for(const v of map.values()){scene.remove(v.root||v.g||v);if(v.marker)scene.remove(v.marker);if(v.ring)scene.remove(v.ring);}map.clear();}
    world.clear();fortressEncounterClutter.length=0;finaleGate=null;finaleGateOpen=0;fortressCitadel=null;fortressBackdrop=null;
    for(const m of materials.splice(assetBase.materials))m.dispose();for(const t of textures.splice(assetBase.textures))t.dispose();for(const g of geometries.splice(assetBase.geometries))g.dispose();
    legacyWorld.visible=!state.campaign;if(!state.campaign)return;
    const biome=state.biome,size=state.bounds.maxX;
    if(biome==='fortress')requestWalker();
    const palette={harbor:['#243d46','#24383e','#759dae'],flood:['#243d53','#263e48','#8dbae0'],desert:['#a67c60','#766250','#ffdc9d'],reactor:['#281c29','#39323b','#ffa366'],fortress:['#292739','#303441','#baa8df']}[biome];
    scene.background=biome==='fortress'?fortressSky:new THREE.Color(palette[0]);
    scene.fog.color.set(biome==='fortress'?'#403d4a':palette[0]);scene.fog.density=biome==='fortress'?.005: .004;M.ground.color.set(biome==='fortress'?'#34343d':palette[1]);
    ambient.intensity=biome==='fortress'?1.7:2.5;sun.intensity=biome==='fortress'?5.1:4.1;fill.intensity=biome==='fortress'?1.35:1.1;
    sun.color.set({harbor:'#ffbe7a',flood:'#9dccff',reactor:'#ff9351',desert:'#ffeaba',fortress:'#ffd0a0'}[biome]);
    ambient.color.set(biome==='reactor'?'#a2a2d2':biome==='desert'?'#ffe1ce':'#aed5ff');
    ambient.groundColor.set(biome==='desert'?'#945342':'#4c475e');
    if(biome!=='fortress') {
      scene.fog.density=biome==='flood'?.009:.0065;
      scene.fog.color.set({harbor:'#365376',flood:'#4894bc',reactor:'#623440',desert:'#d08c51'}[biome]);
      ambient.intensity=1.48;
      sun.intensity=biome==='harbor'?3.65:3.35;
      fill.intensity=1.3;
    }
    const terrain=district.setup(biome,size);
    box(biome==='fortress'?fortressGroundMaterial:terrain,0,-.45,0,size*2+70,.8,size*2+70,world);
    const roadSpacing=biome==='flood'?42:32;
    if(biome!=='desert'&&biome!=='fortress') {
      const crossings=[], rivets=[];
      for(let x=-size;x<=size;x+=roadSpacing) {
        box(district.road,x,-.008,0,9,.1,size*2,world).castShadow=false;
        box(district.road,0,-.017,x,9,.1,size*2,world).rotation.y=Math.PI/2;
        for(let z=-size;z<=size;z+=roadSpacing){
          for (let j=-3;j<=3;j++)for(const sign of [-1,1]) {
            crossings.push({x:x+j*.94,y:.056,z:z+sign*5.6,sx:.46,sy:.018,sz:1.42});
          }
          for(const s of [-1,1])for(const u of [-1,1]) {
            rivets.push({x:x+s*4.72,y:.045,z:z+u*4.72,sx:.29,sy:.16,sz:.29});
          }
        }
      }
      instanceBoxes(world,M.roadEdge,crossings);
      instanceBoxes(world,M.orangeLight,rivets);
    } else for(const x of [-64,64]){
      box(biome==='desert'?district.road:M.road,x,-.01,0,12,.1,size*2,world);
      for(let z=-size;z<size;z+=10)box(M.roadMark,x,.052,z,.15,.03,3,world);
    }
    for(const [i,o]of state.objectives.entries()){
      box(district.platform,o.x,-.03,o.z,26,.1,24,world).castShadow=false;
      for(let x=-12;x<=12;x+=3)box(M.yellow,o.x+x,.05,o.z+12,1.5,.04,.2,world);
      const q=mesh(planeGeo,label(['WEST APPROACH','CONTROL SECTOR','ENGINE BASIN','NORTH EXIT'][i],'#b8b9a2'),o.x,.07,o.z+10,17,4,1,world);q.rotation.x=-Math.PI/2;q.castShadow=false;
      if(biome==='reactor'){for(const side of [-1,1]){pipe(M.steel,o.x+side*14,6,o.z,.3,25,'z',world);pipe(M.orange,o.x+side*14,7,o.z,.2,25,'z',world);}}
    }
    if(biome==='desert')for(let i=0;i<55;i++){const x=-size+(i*41)%(size*2),z=-size+(i*59)%(size*2);const q=box(M.roadEdge,x,.04,z,4+(i%5),.03,.09,world);q.rotation.y=i*.7;}
    // Huge silhouettes live outside the traversable district, leaving fair collision lanes.
    for(let i=0;i<40;i++){
      const a=i/40*Math.PI*2, rx=Math.cos(a), rz=Math.sin(a);
      // A circular skyline intruded into the corners of the square map.
      // Leave the camera-facing edge open and keep the skyline beyond the quay.
      if(rz>Math.abs(rx)||biome==='fortress')continue;
      const r=(size+27)/Math.max(Math.abs(rx),Math.abs(rz));
      const x=rx*r,z=rz*r,h=12+(i*17)%31;
      if(biome==='desert') {const q=mesh(sphereGeo,i%2?M.concreteDark:M.rust,x,h*.35,z,10,h,9,world);q.rotation.y=i;}
      else {box(i%3?M.dark:M.concreteDark,x,h/2,z,9,h,10,world);box(biome==='reactor'?M.orange:M.cyan,x,h*.7,z+5.1,7,.7,.15,world);
        if(i%3===0){pipe(M.steel,x,h+5,z,.65,10,'y',world);mesh(sphereGeo,M.smoke,x,h+14,z,4,6,4,world);}}
    }
    if(biome==='fortress'){
      const portraitBackdrop=camera.aspect<.75,backdropWidth=portraitBackdrop?220:440,backdropHeight=backdropWidth/fortressBackdropAspect;
      fortressBackdrop=mesh(planeGeo,fortressBackdropMaterial,0,backdropHeight*.5+(portraitBackdrop?14:0),portraitBackdrop?-300:-420,backdropWidth,backdropHeight,1,world);
      fortressBackdrop.castShadow=false;fortressBackdrop.receiveShadow=false;fortressBackdrop.renderOrder=-1;
      // A layered citadel closes the distant horizon so the approach reads as
      // a route through a defended megastructure, not an empty arena plane.
      const citadel=group(world);fortressCitadel=citadel;citadel.position.z=-143;
      box(fortressFacadeMaterial,0,18,0,54,36,31,citadel);
      box(M.steel,0,37,0,68,4,37,citadel);
      box(fortressFacadeMaterial,0,42,0,44,7,29,citadel);
      for (const y of [35,42,52]) {
        const span=y<40?54:y<50?41:28;
        const offset=y<40?19:y<50?15:11;
        for (const s of [-1,1]){
          const x=span*.32*s;
          box(M.window,x,y,offset,span*.21,.48,.2,citadel);
          district.beacon(citadel,x,y,offset+.16,7);
        }
      }
      box(fortressFacadeMaterial,0,51,-1,28,11,21,citadel);
      box(M.steel,0,58,-1,19,3,17,citadel);
      box(M.black,0,66,-2,10,13,10,citadel);
      box(M.orange,0,74,-2,1.1,4,.8,citadel);
      // A recessed transit breach breaks the citadel's broad center face into
      // a deep portal, projecting buttresses, and a segmented powered seal.
      box(M.black,0,18,15.72,24,34,.32,citadel);
      box(M.dark,0,18,16.02,21.8,32,.42,citadel);
      for(const side of [-1,1]){
        box(M.concreteDark,side*11.6,18,19.35,2.25,33,7.1,citadel);
        box(M.steel,side*11.6,18,23.05,.56,31,1.1,citadel);
        box(M.cyan,side*11.6,18,23.68,.18,28,.12,citadel);
        const buttress=group(citadel);buttress.position.x=side*15.2;
        box(M.dark,0,21,19.4,5.1,42,9.2,buttress);
        box(M.steel,0,21,24.15,3.3,39,1.15,buttress);
        box(M.concreteDark,side*.35,21,24.78,2.1,36,.28,buttress);
        for(const y of [5,14,23,32,40]){
          box(M.orangeLight,0,y,24.94,1.7,.2,.12,buttress);
          box(M.black,side*2.5,y,24.35,.42,.88,.34,buttress);
        }
        box(M.steel,side*13.2,37.2,19.6,5.2,2.2,8.7,citadel);
      }
      box(M.concreteDark,0,35.2,19.3,25.4,3.1,7.2,citadel);
      box(M.steel,0,36.9,22.8,23.6,.62,1.2,citadel);
      box(M.concreteDark,0,1.4,19.3,25.4,2.8,7.2,citadel);
      // Layered door leaves sit behind the returns; cyan cores and amber
      // cross-seams mark the seal without flooding the distant focal point.
      for(let i=0;i<7;i++){
        const y=4.1+i*4.05,doorMat=i%3===0?M.enemy:i%3===1?M.dark:M.concreteDark;
        box(doorMat,0,y,16.37,19.3,3.55,.34,citadel);
        box(M.steel,0,y+1.63,16.58,19.3,.13,.14,citadel);
        box(M.warning,0,y+1.85,16.69,18.2,.12,.11,citadel);
        box(M.cyan,0,y,16.76,.22,2.9,.12,citadel);
        for(const side of [-1,1])box(M.orangeLight,side*8.65,y,16.75,.24,2.4,.12,citadel);
      }
      for(const side of [-1,1]){
        box(fortressCitadelFacadeMaterial,side*40,20,-4,25,40,27,citadel);
        box(M.steel,side*40,41,-4,31,4,32,citadel);
        box(M.dark,side*40,46,-4,18,6,21,citadel);
        for(const fin of [-1,1]){
          box(M.black,side*40+fin*8,25,-4,2.2,50,3.2,citadel);
          box(M.orange,side*40+fin*8,25,9.65,.34,42,.12,citadel);
        }
        for(const y of [12,22,32])box(M.cyan,side*40,y,9.62,10,.34,.1,citadel);
      }
      // Layered skyline masses sit behind the portal at three clear depths;
      // the open center keeps the gate and walker leg silhouette unobstructed.
      const skyline=[
        {x:-39,z:-28,w:12,d:10,h:68,offset:-2},
        {x:41,z:-34,w:13,d:11,h:72,offset:2.1},
        {x:-60,z:-56,w:15,d:12,h:78,offset:-2.7},
        {x:62,z:-51,w:14,d:12,h:82,offset:2.4},
        // Nearer flanking towers add a second readable skyline layer on
        // portrait screens; their inner edges stay beyond the gate frame.
        {x:-39,z:62,w:10,d:9,h:46,offset:2.2,detailed:true},
        {x:39,z:56,w:11,d:10,h:54,offset:-2.4,detailed:true},
        {x:-51,z:44,w:13,d:11,h:64,offset:3.1,detailed:true},
        {x:51,z:39,w:12,d:10,h:49,offset:-2.8,detailed:true},
        {x:-82,z:-91,w:17,d:14,h:94,offset:3.2},
        {x:84,z:-103,w:16,d:13,h:86,offset:-2.8},
      ];
      const skylineFootings=[],skylineShells=[],skylineDetailedShells=[],skylineDecks=[],skylineUppers=[],skylineCrowns=[],skylineBeacons=[],skylineRails=[];
      const skylineWindows=[],skylineCyan=[],skylineBands=[];
      for(const [index,tower]of skyline.entries()){
        const{x,z,w,d,h,offset}=tower,front=z+d*.5+.12,upperX=x+offset;
        skylineFootings.push({x,y:1.2,z,sx:w*1.22,sy:2.4,sz:d*1.2});
        const shell={x,y:h*.39,z,sx:w,sy:h*.78,sz:d,rz:index%2?.018:-.018};
        if(index<4||tower.detailed)skylineDetailedShells.push(shell);else skylineShells.push(shell);
        skylineDecks.push({x,y:h*.79,z,sx:w*1.09,sy:.8,sz:d*1.09});
        skylineUppers.push({x:upperX,y:h*.83,z:z-1,sx:w*.68,sy:h*.36,sz:d*.82});
        skylineCrowns.push({x:upperX,y:h*1.035,z:z-1.3,sx:w*.43,sy:2.2,sz:d*.58});
        skylineDecks.push({x:upperX,y:h*1.16,z:z-1.3,sx:w*.5,sy:.72,sz:d*.68});
        skylineBeacons.push({x:upperX+offset*.22,y:h*1.23,z:z-1.3,sx:1.1,sy:.48,sz:1.1});
        for(const side of [-1,1]){
          skylineRails.push({x:x+side*w*.46,y:h*.53,z:front,sx:.32,sy:h*.84,sz:.28});
          skylineCyan.push({x:x+side*w*.35,y:h*.67,z:front+.2,sx:.34,sy:h*.24,sz:.16});
        }
        const rows=Math.max(3,Math.floor(h/11));
        for(let row=0;row<rows;row++)for(const col of [-1,1]){
          const wy=5+row*9.1,wx=x+col*w*.22;
          skylineWindows.push({x:wx,y:wy,z:front+.2,sx:w*.23,sy:1.05,sz:.12});
          if((row+index)%3===0)skylineCyan.push({x:wx,y:wy+1.28,z:front+.22,sx:w*.16,sy:.2,sz:.14});
        }
        for(const bandY of [h*.31,h*.61]){
          skylineCyan.push({x,y:bandY,z:front+.22,sx:w*.82,sy:.42,sz:.16});
          skylineBands.push({x,y:bandY+1.1,z:front+.24,sx:w*.72,sy:.32,sz:.14});
        }
      }
      instanceBoxes(citadel,M.black,skylineFootings);
      instanceBoxes(citadel,fortressSkylineFacadeMaterial,skylineShells);
      instanceBoxes(citadel,fortressSkylineFacadeMaterial,skylineDetailedShells);
      instanceBoxes(citadel,M.steel,skylineDecks);
      instanceBoxes(citadel,fortressCitadelFacadeMaterial,skylineUppers);
      instanceBoxes(citadel,M.black,skylineCrowns);
      instanceBoxes(citadel,M.orangeLight,skylineBeacons);
      instanceBoxes(citadel,M.steel,skylineRails);
      instanceBoxes(citadel,M.window,skylineWindows);
      instanceBoxes(citadel,M.cyan,skylineCyan);
      instanceBoxes(citadel,M.window,skylineBands);
      // Two short elevated links create a layered industrial skyline while
      // leaving a visible gap over the monumental central portal.
      for(const bridge of [{x:-58,z:-42,y:43,w:26},{x:59,z:-57,y:50,w:29}]){
        const {x,z,y,w}=bridge;
        box(M.dark,x,y,z,w,3.4,5.2,citadel);
        box(M.steel,x,y+1.9,z+2.7,w+1,.58,.8,citadel);
        box(M.glass,x,y,z+2.68,w*.68,1.22,.16,citadel);
        box(M.black,x,y-2,z,w*.76,.5,6.2,citadel);
        for(const side of [-1,1]){
          box(M.steel,x+side*w*.39,y-3.6,z,1.1,7.2,1.3,citadel);
          box(M.cyan,x+side*w*.39,y,z+3.24,.16,1.8,.12,citadel);
        }
      }
      // Repeated side bastions create foreground, middle-distance and skyline
      // layers while leaving the full central combat lane unobstructed.
      for(const side of [-1,1])for(const [i,z]of [-31,-63,-96].entries()){
        const x=side*(28+i*5),h=28+(i%2)*9;
        const bastion=group(world);fortressEncounterClutter.push(bastion);
        box(fortressFacadeMaterial,x,h*.5,z,12,h,11,bastion);
        box(M.steel,x,h+.45,z,14,.8,13,bastion);
        box(M.enemy,x,h*.63,z+5.56,8,h*.42,.18,bastion);
        box(M.black,x,h*.37,z+5.68,9,.34,.16,bastion);
        for(let y=4;y<h-2;y+=5){
          box(y%2?M.orange:M.steel,x-4.5,y,z+5.72,.22,.56,.13,bastion);
          box(M.cyan,x+4.4,y+1,z+5.72,.18,.32,.12,bastion);
        }
        for(const fin of [-1,1])box(M.steel, x+fin*5.25,h*.55,z, .34,h*.88,11.35,bastion);
        box(M.orangeLight,x,h+1.15,z+5.8,2.2,.14,.16,bastion);
      }
      // Luminous, low service rails and broad armor slabs ground the skyline
      // in the same approach plane without adding gameplay collision.
      for(const side of [-1,1]){
        box(M.black,side*21,.08,-58,9,.24,91,world);
        box(M.orange,side*21,.22,-58,.18,.12,91,world);
        for(let z=-96;z<=-20;z+=12){
          box(M.concreteDark,side*21,.12,z,8,.16,9.5,world);
          box(M.steel,side*21,.23,z+4.35,7.3,.08,.18,world);
          for(const dx of [-2.8,2.8])box(M.orangeLight,side*21+dx,.3,z+4.35,.3,.12,.22,world);
        }
      }
      // A final defense line gives the long approach a readable destination.
      // It is presentation-only: the campaign collision map remains authoritative.
      const gateFrame=group(world);
      box(fortressRoadMaterial,0,-.12,-39,36,.18,88,world);
      for(const side of [-1,1]){
        box(M.roadEdge,side*15,.015,-39,.24,.04,86,world);
        for(let z=-78;z<=0;z+=8)box(M.orangeLight,side*15,.055,z,.34,.05,1.8,world);
        box(M.dark,side*23,17,-51,6,34,8,gateFrame);
        box(M.steel,side*23,34.5,-51,9,1.2,11,gateFrame);
        pipe(M.orange,side*23,19,-46.7,.32,22,'y',gateFrame);
        for(const y of [8,18,28])box(M.yellow,side*23,y,-46.55,6.5,.16,.18,gateFrame);
      }
      box(M.steel,0,36,-51,48,3,8,gateFrame);
      box(M.black,0,38,-51,39,.35,7.4,gateFrame);
      box(M.orangeLight,0,38.25,-46.95,24,.24,.2,gateFrame);
      const doors=[];
      for(const side of [-1,1]){
        const door=group(gateFrame);door.position.set(side*7,0,-50.4);
        box(M.enemy,0,11,0,8,22,2.2,door);
        box(M.dark,0,11,1.16,6.9,20,.3,door);
        for(let y=2;y<=20;y+=3)box(M.steel,y%2?-.9:.9,y,1.34,5.4,.14,.08,door);
        box(M.warning,0,11,1.42,.32,15,.08,door);
        doors.push({group:door,side});
      }
      const seal=box(M.warning,0,11,-49.12,13.4,20,.24,gateFrame);
      const breach=box(M.cyan,0,35.1,-46.7,13,.28,.2,gateFrame);breach.visible=false;
      // A broad engine apron and paired service ribs anchor the Sovereign in the basin.
      box(fortressRoadMaterial,0,-.08,-66,64,.12,42,world);
      for(const side of [-1,1]){
        pipe(M.steel,side*27,2,-66,1.2,54,'z',world);
        for(const z of [-86,-78,-70,-62,-54,-46]){
          box(M.black,side*27,.89,z,3.1,1.75,2.4,world);
          box(M.orangeLight,side*25.44,1.06,z,.16,.45,2.29,world);
          box(M.steel,side*27,3.25,z,2.8,.33,2.5,world);
          district.beacon(world,side*25.38,1.18,z,4.8);
          district.reflection(world,side*24.3,z,7,8);
        }
      }
      // A broken service tower and its severed high crossarm frame the final
      // run without closing the broad central lane or changing collision.
      const fallenTower=group(world);fortressEncounterClutter.push(fallenTower);fallenTower.position.set(-29,0,-25);fallenTower.rotation.z=-.12;
      box(M.concreteDark,0,13,0,6.2,26,8,fallenTower);
      box(M.dark,0,13,4.1,4.8,22,.35,fallenTower);
      for(let y=3;y<24;y+=4){box(M.steel,-3.15,y,0,.34,.4,8.6,fallenTower);box(M.orange,3.16,y,0,.22,.5,8.6,fallenTower);}
      beam(M.steel,-6.8,25,-.2,18,1.1,1.3,-.08,fallenTower);
      beam(M.black,-10.2,27,0,12,.5,.5,.16,fallenTower);
      // The opposing mast is lower and torn open, keeping the approach unequal.
      const tornMast=group(world);fortressEncounterClutter.push(tornMast);tornMast.position.set(29,0,-14);tornMast.rotation.z=.09;
      box(M.dark,0,9.5,0,4.2,19,5.4,tornMast);
      box(M.steel,0,19.2,0,7.2,1.1,7,tornMast);
      box(M.concreteDark,-2.2,22,0,2.2,7,4.4,tornMast).rotation.z=-.3;
      pipe(M.orange,1.65,11.5,2.8,.24,15,'y',tornMast);
      beam(M.steel,-3.8,20.5,0,9,.8,.8,.22,tornMast);
      finaleGate={doors,seal,breach,frame:gateFrame};
    }
    if(biome==='harbor'||biome==='flood'){
      box(waterMaterial,-size-18,-.1,0,24,.2,size*2+20,world);
      for(const z of [-70,0,70]){box(M.steel,-size-10,13,z,.8,26,.8,world);box(M.orange,-size-5,26,z,32,1,1,world);box(M.black,-size+8,20,z,.15,12,.15,world);}
    }
    if(biome==='desert')for(let x=-size;x<size;x+=6){box(M.black,x,.02,55,.8,.08,12,world);for(const z of [51,59])box(M.steel,x,.12,z,6,.16,.2,world);}
    if(biome==='reactor')for(const x of [-size-9,size+9]){pipe(M.steel,x,14,0,10,28,'y',world);pipe(M.orange,x,29,0,11,2,'y',world);mesh(sphereGeo,M.smoke,x,39,0,7,10,7,world);}
    for(const h of state.hazards){const q=mesh(discGeo,h.type==='water'?waterMaterial:fireMaterial,h.x,.07,h.z,h.radius,h.radius,1,world);q.rotation.x=-Math.PI/2;q.castShadow=false;
      const ring=mesh(zoneRingGeo,h.type==='water'?M.cyan:M.orange,h.x,.1,h.z,h.radius,h.radius,1,world);ring.rotation.x=-Math.PI/2;ring.castShadow=false;}
    for(const o of state.objectives){const g=group();g.position.set(o.x,0,o.z);const ring=mesh(zoneRingGeo,M.yellow,0,.15,0,6,6,1,g);ring.rotation.x=-Math.PI/2;ring.castShadow=false;
      const beam=mesh(cylGeo,objectiveMaterial,0,9,0,.3,18,.3,g);beam.castShadow=false;landmarks.set(o.id,g);}
    for(const c of state.pickups){const g=group();g.position.set(c.x,0,c.z);box(M.dark,0,.75,0,2.6,1.5,2,g);box(c.type==='repair'?M.cyan:c.type==='intel'?M.white:M.yellow,0,1.6,0,2.1,.2,1.7,g);
      if(c.type==='relay'){box(M.steel,0,2.6,0,.3,3.5,.3,g);box(M.yellow,0,4.2,0,2.8,.25,.25,g);const ring=mesh(zoneRingGeo,M.yellow,0,.15,0,6,6,1,g);ring.rotation.x=-Math.PI/2;ring.castShadow=false;}
      const symbol=mesh(planeGeo,label(c.type==='repair'?'+ REPAIR':c.type==='intel'?'ARCHIVE':c.type==='relay'?'RELAY / HOLD F':'CAPACITOR'),0,c.type==='relay'?5:3,0,c.type==='relay'?8:5,1.25,1,g);symbol.castShadow=false;g.userData.symbol=symbol;landmarks.set(c.id,g);}
  }
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),ground=new THREE.Plane(new THREE.Vector3(0,1,0),0),pickPoint=new THREE.Vector3();
  let width=0,height=0,lastX=0,lastZ=0,initialized=false,bossFrameBlend=0;
  function resize(){const r=canvas.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();}
  function pick(clientX,clientY,aimAtHull=false){
    const r=canvas.getBoundingClientRect();
    pointer.set((clientX-r.left)/r.width*2-1,-((clientY-r.top)/r.height)*2+1);
    ray.setFromCamera(pointer,camera);
    // Only direct pointer aim can select the elevated hull. Movement, shot
    // vectors and the virtual stick still use the unmodified ground plane.
    if (bossTarget && aimAtHull && (ray.ray.intersectsSphere(eyeRegion)||ray.ray.intersectsSphere(bodyRegion))) {
      return {x:bossTarget.x,z:bossTarget.z};
    }
    return ray.ray.intersectPlane(ground,pickPoint)?{x:pickPoint.x,z:pickPoint.z}:null;
  }
  function project(x,z){if(typeof x==='object'){z=x.z;x=x.x;}const v=new THREE.Vector3(x,0,z).project(camera);const r=canvas.getBoundingClientRect();return{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};}
  // Tactical information lives in CSS pixels, so a tower cannot hide a threat's
  // identity and portrait cameras do not reduce weapon names to unreadable specks.
  // Insert before the command deck: panels/controls keep their existing stacking.
  const tactical=document.createElement('div');tactical.dataset.iwTacticalLayer='';
  tactical.setAttribute('aria-hidden','true');
  tactical.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;';
  canvas.after(tactical);
  const markerNodes=new Map(),hudNodes=['header','#hud','#orders','#radar','#radio','#controls'].map(s=>canvas.parentElement.querySelector(s)).filter(Boolean);
  const mapPanel=canvas.parentElement.querySelector('#mapPanel');
  const bossDeckNodes=['#orders','#radio'].map(s=>canvas.parentElement.querySelector(s)).filter(Boolean);
  const bossDeckVisibility=bossDeckNodes.map(el=>el.style.visibility);
  const radar=canvas.parentElement.querySelector('#radar'),radarPresentation=radar?{transform:radar.style.transform,transformOrigin:radar.style.transformOrigin,opacity:radar.style.opacity}:null;
  let hudRects=[],hudReadAt=-Infinity,bossHudSuppressed=false;
  function setBossHudSuppressed(suppressed){
    if(suppressed===bossHudSuppressed)return;
    bossHudSuppressed=suppressed;
    bossDeckNodes.forEach((el,i)=>{el.style.visibility=suppressed?'hidden':bossDeckVisibility[i];});
    if(radar&&radarPresentation){radar.style.transform=suppressed?'scale(.82)':radarPresentation.transform;radar.style.transformOrigin=suppressed?'top right':radarPresentation.transformOrigin;radar.style.opacity=suppressed?'.78':radarPresentation.opacity;}
    hudReadAt=-Infinity;
  }
  const markerPoint=new THREE.Vector3(),sight=new THREE.Ray(),sightBox=new THREE.Box3(),sightHit=new THREE.Vector3();
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  function tacticalProjection(x,y,z){
    markerPoint.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
    // Camera-space depth distinguishes behind-camera targets from distant
    // targets beyond the far clip plane. Clamp the divisor at the camera plane
    // so a waypoint can never acquire NaN/Infinity CSS coordinates.
    const behind=markerPoint.z>=0,depth=Math.max(.001,Math.abs(markerPoint.z));
    return{x:(markerPoint.x*camera.projectionMatrix.elements[0]/depth+1)*width/2,y:(1-markerPoint.y*camera.projectionMatrix.elements[5]/depth)*height/2,behind};
  }
  function hiddenByTower(state,x,y,z){
    markerPoint.set(x,y,z);const distance=camera.position.distanceTo(markerPoint);
    sight.set(camera.position,markerPoint.sub(camera.position).normalize());
    return state.buildings.some(b=>{
      if(b.status!=='standing')return false;
      sightBox.min.set(b.x-b.w/2,0,b.z-b.d/2);sightBox.max.set(b.x+b.w/2,b.h,b.z+b.d/2);
      return sight.intersectBox(sightBox,sightHit)&&camera.position.distanceTo(sightHit)<distance-.5;
    });
  }
  function drawTactical(state){
    tactical.hidden=state.status!=='playing'||!!(mapPanel&&!mapPanel.hidden);
    if(tactical.hidden)return;
    const now=performance.now(),canvasRect=canvas.getBoundingClientRect();
    // One batched layout read; never one HUD query per target.
    if(now-hudReadAt>150){
      hudReadAt=now;hudRects=[];
      for(const el of hudNodes){
        if(el.hidden||(!el.textContent.trim()&&el.id==='radio'))continue;
        const r=el.getBoundingClientRect();if(r.width&&r.height)hudRects.push({x:r.left-canvasRect.left-5,y:r.top-canvasRect.top-5,w:r.width+10,h:r.height+10});
      }
    }
    const p=state.player,mech=tacticalProjection(p.x,2,p.z),narrow=width<600||height<500,labelW=narrow?110:132,labelH=39;
    const reserved=[...hudRects,{x:mech.x-24,y:mech.y-38,w:48,h:70}],used=new Set();
    const active=state.campaign&&state.objectives[state.stage];
    const candidates=[];
    if(active&&!active.done)candidates.push({entity:active,kind:'objective',distance:Math.hypot(active.x-p.x,active.z-p.z)});
    const relay=state.campaign&&state.pickups.find(c=>c.type==='relay'&&!c.locked&&!c.taken&&Math.hypot(c.x-p.x,c.z-p.z)<24);
    if(relay)candidates.push({entity:relay,kind:'relay',distance:Math.hypot(relay.x-p.x,relay.z-p.z)});
    const nearby=state.enemies.filter(e=>!e.escaped&&(e.alive||(e.disabled&&!e.weaponTaken))).map(e=>({entity:e,kind:e.disabled?'salvage':'threat',distance:Math.hypot(e.x-p.x,e.z-p.z)})).filter(c=>c.distance<=(c.kind==='salvage'?28:48));
    nearby.sort((a,b)=>a.distance-b.distance);
    const salvage=nearby.filter(c=>c.kind==='salvage'),threats=nearby.filter(c=>c.kind==='threat');
    threats.sort((a,b)=>Number(!!active?.targets?.includes(b.entity.id))-Number(!!active?.targets?.includes(a.entity.id))||a.distance-b.distance);
    const readySalvage=salvage.find(c=>c.distance<=(state.campaign?7:4.5));
    // One immediately usable weapon may lead; old wrecks can never consume all
    // the threat slots. Mission defenders take priority over unrelated patrols.
    const prioritized=[...(readySalvage?[readySalvage]:[]),...threats,...salvage.filter(c=>c!==readySalvage)];
    candidates.push(...prioritized.slice(0,narrow?4:6));
    const sovereignShot=bossFrameBlend>.55&&state.biome==='fortress'&&state.stage===2;
    for(const c of candidates){
      // The objective deck and minimap already name this fight. Clear duplicate
      // floating tags from the walker silhouette during the wide shot.
      if(sovereignShot&&(c.kind==='objective'||(c.kind==='threat'&&c.entity.type==='boss')))continue;
      const e=c.entity,isRelay=c.kind==='relay',isObjective=c.kind==='objective'||isRelay,key=(isRelay?'relay:':isObjective?'objective:':'enemy:')+e.id;
      // Keep the tag above the role's silhouette, especially the elevated long gun.
      const anchor=tacticalProjection(e.x,isObjective?.4:({boss:12,artillery:3.8,escort:3.6,hunter:2.9,tank:2.5}[e.type]||2),e.z);
      const offscreen=anchor.behind||anchor.x<12||anchor.x>width-12||anchor.y<12||anchor.y>height-12;
      const occluded=hiddenByTower(state,e.x,isObjective?.4:2,e.z);
      // Objective gets first choice of free space; other labels are sorted by
      // proximity. Tethers preserve exact location when labels must move aside.
      const clampX=x=>Math.max(8,Math.min(width-labelW-8,x)),clampY=y=>Math.max(48,Math.min(height-labelH-12,y));
      const start={x:clampX(anchor.x-labelW/2),y:clampY(anchor.y-labelH-12)};
      const placements=[start];
      for(const dy of [0,-46,46,-92,92,-138,138])for(const dx of [-labelW-8,labelW+8,0])placements.push({x:clampX(start.x+dx),y:clampY(start.y+dy)});
      let place=placements.find(q=>!reserved.some(r=>overlap({...q,w:labelW,h:labelH},r)));
      if(!place&&(isObjective||c.kind==='threat')){
        let best=Infinity;
        // Search panel/label boundaries instead of every screen pixel. This
        // also finds space above bottom controls for threats behind the camera.
        const xs=new Set([8,width-labelW-8,start.x]),ys=new Set([48,height-labelH-12,start.y]);
        for(const r of reserved){xs.add(clampX(r.x-labelW-6));xs.add(clampX(r.x+r.w+6));ys.add(clampY(r.y-labelH-6));ys.add(clampY(r.y+r.h+6));}
        for(const y of ys)for(const x of xs){
          const d=(x-start.x)**2+(y-start.y)**2;
          if(d<best&&!reserved.some(r=>overlap({x,y,w:labelW,h:labelH},r))){place={x,y};best=d;}
        }
      }
      if(!place)continue;
      const markerBox={...place,w:labelW+4,h:labelH+4};
      used.add(key);reserved.push(markerBox);
      let node=markerNodes.get(key);
      if(!node){
        const el=document.createElement('div'),name=document.createElement('b'),detail=document.createElement('div'),bar=document.createElement('div'),link=document.createElement('div');
        el.dataset.iwMarker=isRelay?'relay':isObjective?'objective':'enemy';el.dataset.id=e.id;
        el.style.cssText='position:absolute;padding:4px 6px;background:#06121eef;border-left:2px solid;box-shadow:0 1px 5px #0008;font:700 11px/14px Arial,sans-serif;white-space:nowrap;';
        name.style.cssText='display:block;overflow:hidden;text-overflow:ellipsis;font-size:11px;';
        detail.style.cssText='font-size:10px;font-weight:400;line-height:13px;';
        bar.style.cssText='position:absolute;bottom:0;left:0;height:2px;background:currentColor;';
        link.style.cssText='position:absolute;height:1px;transform-origin:0 50%;opacity:.8;';
        el.append(name,detail,bar);tactical.append(link,el);node={el,name,detail,bar,link};markerNodes.set(key,node);
      }
      const hunterPhase=e.alive&&e.type==='hunter'?e.hunterAttack?.phase:null;
      const color=isObjective?'#ffd58a':c.kind==='salvage'||hunterPhase==='recover'?'#7df1df':hunterPhase?'#ffd078':'#ffab98';
      const distance=Math.ceil(c.distance),ripReach=state.campaign?7:4.5;
      const role=({tank:'TANK',escort:'ESCORT',hunter:'HUNTER',artillery:'ARTILLERY',boss:'SOVEREIGN'}[e.type]||'HOSTILE');
      const weapon=e.type==='artillery'?'RAIL':'HEAVY';
      const name=isRelay?'BATTERY RELAY':isObjective?'OBJECTIVE '+(state.stage+1):c.kind==='salvage'?role+' OFF':role;
      let detail=isRelay?(c.distance<=6?'HOLD · '+e.progress.toFixed(1)+'/5s':distance+' m · OPTIONAL'):isObjective?distance+' m':c.kind==='salvage'?(c.distance<=ripReach?'RIP ':'')+weapon+' '+distance+'m':(occluded?'OBSCURED · ':'')+distance+' m',direction='';
      if(hunterPhase)detail=({windup:'DODGE SIDEWAYS',rush:'CHARGING',recover:'RECOVERING · HIT'}[hunterPhase]||detail);
      if(offscreen){const angle=Math.atan2(anchor.y-height/2,anchor.x-width/2),arrows=['→','↘','↓','↙','←','↖','↑','↗'];direction=arrows[(Math.round(angle/(Math.PI/4))+8)%8];detail=direction+' '+detail;}
      const urgent=offscreen&&c.kind==='threat',edgeCue=offscreen&&(isObjective||c.kind==='threat'),displayName=urgent?direction+' '+name:name;
      if(node.name.textContent!==displayName)node.name.textContent=displayName;if(node.detail.textContent!==detail)node.detail.textContent=detail;
      node.el.hidden=false;Object.assign(node.el.dataset,{kind:c.kind,occluded:String(!!occluded),offscreen:String(offscreen),distance:String(distance)});
      node.el.title=isRelay?'BATTERY RELAY • OPTIONAL SABOTAGE':isObjective?e.title:c.kind==='salvage'?name+' DISABLED • '+(e.type==='artillery'?'RAILGUN':'HEAVY GUN'):name;node.el.dataset.disabled=String(c.kind==='salvage');node.el.style.color=color;node.el.style.borderLeftWidth=edgeCue?'4px':'2px';node.el.style.background=edgeCue?'#0d1c29f5':'#06121eef';node.name.style.fontSize=urgent?'13px':'11px';node.el.style.width=labelW+'px';node.el.style.height=labelH+'px';node.el.style.transform=`translate(${Math.round(place.x)}px,${Math.round(place.y)}px)`;
      node.bar.hidden=c.kind!=='threat'&&!isRelay;node.bar.style.width=(Math.max(0,Math.min(1,isRelay?e.progress/e.duration:e.hp/e.maxHp))*100)+'%';
      // Do not draw a line through the cockpit or a panel; edge arrows still
      // communicate direction when the true anchor is outside the battlefield.
      const from={x:place.x+labelW/2,y:place.y+labelH},lineX=anchor.x-from.x,lineY=anchor.y-from.y;
      const crossesRect=r=>{
        let low=0,high=1;
        for(const [origin,delta,min,max]of [[from.x,lineX,r.x-2,r.x+r.w+2],[from.y,lineY,r.y-2,r.y+r.h+2]]){
          if(Math.abs(delta)<.001){if(origin<min||origin>max)return false;continue;}
          const a=(min-origin)/delta,b=(max-origin)/delta;low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));if(low>high)return false;
        }
        return high>=0&&low<=1;
      };
      node.link.hidden=offscreen||reserved.slice(0,hudRects.length+1).some(crossesRect);
      node.box=markerBox;node.crossesRect=crossesRect;
      node.link.style.background=color;node.link.style.width=Math.hypot(lineX,lineY)+'px';node.link.style.transform=`translate(${from.x}px,${from.y}px) rotate(${Math.atan2(lineY,lineX)}rad)`;
    }
    for(const [key,node]of markerNodes){
      if(!used.has(key)){node.el.remove();node.link.remove();markerNodes.delete(key);}
      else if(reserved.some(r=>r!==node.box&&node.crossesRect(r)))node.link.hidden=true;
    }
  }
  function render(state,dt=.016){
    if(!width||canvas.clientWidth!==width||canvas.clientHeight!==height)resize();
    if(state.status==='playing')adaptResolution(dt);
    if(worldState!==state.buildings){worldState=state.buildings;resetWorld(state);initialized=false;}
    const p=state.player,t=state.time||0;
    player.g.position.set(p.x,0,p.z);player.torso.rotation.y=p.angle||0;
    const speed=initialized?Math.min(1,Math.hypot(p.x-lastX,p.z-lastZ)/Math.max(.001,dt)/4):0;
    player.g.rotation.y=0;
    player.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(t*10+i*Math.PI)*.32*speed;leg.position.y=Math.abs(Math.sin(t*10+i*Math.PI))*.14*speed;});
    player.torso.position.y=2.1+Math.sin(t*20)*.035*speed;
    const punch=(p.punchCooldown||0)>0?Math.max(0,Math.min(1,(1.05-p.punchCooldown)/.32)):0;player.fist.position.z=.35+Math.sin(punch*Math.PI)*1.8;player.fist.rotation.x=-Math.sin(punch*Math.PI)*.35;
    player.cannon.scale.set(p.weapon==='heavy'?1.3:1,p.weapon==='heavy'?1.3:1,p.weapon==='heavy'?1.22:1);
    player.muzzle.visible=!lifter && (p.fireCooldown||0)>(p.weapon==='heavy'?.1:.22);player.muzzle.scale.setScalar(.2+((t*197)%1)*.3);
    player.core.material=p.overheated?M.red:M.cyan;
    player.ring.visible=state.status!=='ready';
    player.ring.position.set(p.x,.05,p.z);
    steam.visible=!!p.venting||p.overheated;steam.children.forEach((v,i)=>{const phase=(t*1.2+i*.2)%1;v.position.set(Math.sin(i*2.4)*phase*.7,2.5+phase*2,-.4);v.scale.setScalar(.12+phase*.65);});
    // Fixed world north makes WASD and the touch stick predictable.
    const camDistance=state.campaign?(camera.aspect<.75?54:44):(camera.aspect<.75?32:34);
    const cx=state.campaign?p.x+Math.sin(p.angle)*4:p.x*.78,cz=state.campaign?p.z+Math.cos(p.angle)*4:p.z*.68;
    const normalLook=new THREE.Vector3(cx,0,cz-5.5),normalPos=new THREE.Vector3(cx,camDistance*.78,cz+camDistance*.87);
    const sovereign=state.campaign&&state.biome==='fortress'&&state.stage===2?state.enemies.find(e=>e.type==='boss'&&e.alive):null;
    const bossGap=sovereign?Math.hypot(sovereign.x-p.x,sovereign.z-p.z):Infinity;
    // The boss spawns over 100 m from the second pylon, so frame for the whole
    // boss objective instead of waiting for a proximity threshold that misses
    // its authored opening view.
    const frameEligible=!!sovereign;
    bossFrameBlend+=(Number(frameEligible)-bossFrameBlend)*(1-Math.exp(-dt*2.5));
    if(state.biome==='fortress'){
      scene.fog.color.copy(fortressFogColor).lerp(fortressBossFogColor,bossFrameBlend);
      scene.fog.density=.005+.002*bossFrameBlend;
      fortressCoolBeacon.visible=fortressWarmBeacon.visible=true;
      fortressCoolBeacon.position.set(cx-34,18,cz-38);
      fortressWarmBeacon.position.set(cx+32,22,cz-51);
      if(fortressCitadel){const widthDepth=1-.12*bossFrameBlend;fortressCitadel.scale.set(widthDepth,1-.22*bossFrameBlend,widthDepth);}

    }else fortressCoolBeacon.visible=fortressWarmBeacon.visible=false;
    // Open the non-colliding approach setpieces for the boss shot; the distant
    // citadel stays in view while the walker and its lane get a clean silhouette.
    fortressEncounterClutter.forEach(piece=>{piece.visible=!(frameEligible&&bossFrameBlend>.45);});
    // Scale only rendered geometry while the encounter camera is active; the
    // campaign player radius and all simulation measurements remain untouched.
    player.g.scale.setScalar(1+(camera.aspect<.75?1.55:1.35)*bossFrameBlend);
    const sovereignShot=bossFrameBlend>.55&&state.biome==='fortress'&&state.stage===2;
    setBossHudSuppressed(sovereignShot);
    const compactLandscape=height<500&&camera.aspect>1.5;
    // The encounter should hold the full route when the walker is distant, but
    // tighten into a readable boss-and-player composition as the fight closes.
    const frameMinimum=compactLandscape?100:camera.aspect<.75?106:74;
    const frameDistance=Math.max(frameMinimum,68+(sovereign?bossGap:0)*.3);
    const focusX=sovereign?p.x*.42+sovereign.x*.58:cx,focusZ=sovereign?p.z*.42+sovereign.z*.58:cz-5.5;
    const focusY=sovereign?28:compactLandscape?18:camera.aspect<.75&&width<350?19.5:18;
    const azimuth=camera.aspect<.75?.38:.68; // Keep the phone shot aligned to the route; open the landscape angle to reveal all four legs.
    const framedPos=new THREE.Vector3(focusX+Math.sin(azimuth)*frameDistance,focusY+frameDistance*.4,focusZ+Math.cos(azimuth)*frameDistance);
    const cameraTarget=normalPos.lerp(framedPos,bossFrameBlend),lookTarget=normalLook.clone().lerp(new THREE.Vector3(focusX,focusY,focusZ),bossFrameBlend);
    const desiredFov=43+(camera.aspect<.75?16:7)*bossFrameBlend;
    if(Math.abs(camera.fov-desiredFov)>.01){camera.fov=desiredFov;camera.updateProjectionMatrix();}
    if(!initialized)camera.position.copy(cameraTarget);else camera.position.lerp(cameraTarget,1-Math.exp(-dt*5));
    camera.lookAt(lookTarget);
    if(fortressBackdrop) {
      // Anchor the distant skyline to the shot bearing and extend it well
      // below the yard so a low angle cannot reveal the bottom of the paint.
      const yaw=Math.atan2(camera.position.x-lookTarget.x,camera.position.z-lookTarget.z);
      const width=Math.max(705,camera.aspect*435);
      fortressBackdrop.scale.set(width,width/fortressBackdropAspect,1);
      fortressBackdrop.position.set(lookTarget.x-288*Math.sin(yaw),-52,lookTarget.z-288*Math.cos(yaw));
      fortressBackdrop.rotation.y=yaw;
    }
    if(finaleGate){
      const target=state.biome==='fortress'&&state.stage>=2?1:0;
      finaleGateOpen+=(target-finaleGateOpen)*(1-Math.exp(-dt*4));
      for(const door of finaleGate.doors)door.group.position.x=door.side*(7+12*finaleGateOpen);
      finaleGate.frame.position.y=-44*finaleGateOpen;
      finaleGate.seal.visible=finaleGateOpen<.92;
      finaleGate.breach.visible=finaleGateOpen>=.92;
    }
    if(state.campaign){
      sun.position.set(cx-36,state.biome==='fortress'?27:43,cz+14);sun.target.position.set(cx,0,cz);
      const liveBoss=state.campaign&&state.biome==='fortress'&&state.stage===2?state.enemies.find(e=>e.type==='boss'&&e.alive):null;
      fortressRimLight.visible=!!liveBoss;
      if(liveBoss)fortressRimLight.position.set(liveBoss.x-21,30,liveBoss.z-27);
    }else fortressRimLight.visible=false;
    const dx=p.x-camera.position.x,dz=p.z-camera.position.z,rayLength=dx*dx+dz*dz;
    silhouette.visible=state.buildings.some(b=>{const u=((b.x-camera.position.x)*dx+(b.z-camera.position.z)*dz)/rayLength;if(u<=0||u>=1)return false;return IW.inFootprint({x:camera.position.x+dx*u,z:camera.position.z+dz*u},b,.8,camera.position.y+(2-camera.position.y)*u);});
    for(let i=0;i<playerParts.length;i++){ghostParts[i].position.copy(playerParts[i].position);ghostParts[i].quaternion.copy(playerParts[i].quaternion);ghostParts[i].scale.copy(playerParts[i].scale);if(i)ghostParts[i].visible=playerParts[i].visible || !!(lifter && playerParts[i].isMesh && playerParts[i]!==player.muzzle);}
    if(lifter) lifter.update(state,p.x-lastX,p.z-lastZ,speed,player.g.scale.x);
    lastX=p.x;lastZ=p.z;initialized=true;
    let nearest=null,nearDist=Infinity,falling=null;
    for(const b of state.buildings){
      let v=buildings.get(b.id);if(!v){v=makeBuilding(b);buildings.set(b.id,v);}
      // Clear the two basin towers from the Sovereign's near-leg sightline.
      // Their render roots slide outward during the boss shot; authored
      // building coordinates and all collision/aim queries remain unchanged.
      const basinLegBlocker=state.biome==='fortress'&&state.stage===2&&String(b.id).startsWith('tower-4-')&&Math.abs(b.z+43)<1&&Math.abs(Math.abs(b.x)-22)<2;
      let bossCorridor=false,clearSide=1;
      if(sovereign){
        const dx=sovereign.x-p.x,dz=sovereign.z-p.z,len2=Math.max(1,dx*dx+dz*dz);
        const laneT=Math.max(-.15,Math.min(1.15,((b.x-p.x)*dx+(b.z-p.z)*dz)/len2));
        const laneX=p.x+dx*laneT,laneZ=p.z+dz*laneT;
        bossCorridor=laneT>-.1&&laneT<1.1&&Math.hypot(b.x-laneX,b.z-laneZ)<27;
        const hash=[...String(b.id)].reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
        clearSide=Math.sign(b.x-laneX)||(hash%2?1:-1);
      }
      const bossSightBlocker=!!sovereign&&Math.hypot(b.x-sovereign.x,b.z-sovereign.z)<52&&Math.abs(b.x-sovereign.x)<42;
      v.root.position.x=b.x+clearSide*(basinLegBlocker?18:bossSightBlocker?52:bossCorridor?48:0)*bossFrameBlend;
      v.root.visible=Math.hypot(b.x-p.x,b.z-p.z)<90;
      v.pivot.visible=b.status!=='rubble';v.rubble.visible=b.status==='rubble';v.rubble.rotation.y=Math.atan2(b.fallX||0,b.fallZ||-1);
      v.damage.visible=b.hp<b.maxHp&&b.status==='standing';v.damage.scale.y=.2+(1-b.hp/b.maxHp)*.7;
      v.beacon.visible=b.status!=='rubble'&&(String(b.id).startsWith('tower')||b.hp<b.maxHp);v.beacon.scale.setScalar(.75+.25*(.5+.5*Math.sin(t*7)));
      if(b.status==='falling'){
        const dir=new THREE.Vector3(b.fallX||0,0,b.fallZ||-1).normalize();
        const a=new THREE.Vector3(dir.z,0,-dir.x);v.pivot.quaternion.setFromAxisAngle(a,Math.min(1,b.fallProgress||0)*Math.PI*.5);
        v.pivot.position.y=.08;
      }else v.pivot.quaternion.identity();
      if(b.status==='standing'&&!b.indestructible){
        const d=Math.hypot(b.x-p.x,b.z-p.z);const aimdx=Math.sin(p.angle||0),aimdz=Math.cos(p.angle||0);
        const alignment=((b.x-p.x)*aimdx+(b.z-p.z)*aimdz)/Math.max(.01,d);
        if(d<23&&alignment>.93&&d<nearDist){nearest=b;nearDist=d;}
      }else if(b.status==='falling'&&!falling) falling=b;
    }
    const guide=nearest||falling;
    preview.visible=!!nearest;fallFootprint.visible=!!guide;fallLane.visible=!!guide;towerGuide.visible=!!guide;
    if(guide){
      const dx=nearest?nearest.x-p.x:guide.fallX,dz=nearest?nearest.z-p.z:guide.fallZ,len=Math.hypot(dx,dz)||1;const dir=new THREE.Vector3(dx/len,0,dz/len);
      if(nearest){preview.position.set(nearest.x,.22,nearest.z);preview.setDirection(dir);preview.setLength(nearest.h,1.7,1);}
      fallFootprint.position.set(guide.x+dir.x*guide.h*.5,.045,guide.z+dir.z*guide.h*.5);
      fallFootprint.scale.set(Math.min(guide.w,guide.d)*.7,.035,guide.h);fallFootprint.rotation.y=Math.atan2(dir.x,dir.z);
      fallLane.position.set(guide.x,.02,guide.z);fallLane.rotation.y=Math.atan2(dir.x,dir.z);fallLane.scale.set(Math.min(guide.w,guide.d)*.78,1,guide.h);
      towerGuide.position.set(guide.x,0,guide.z);towerGuideRing.scale.setScalar(guide.status==='falling'?1.8:1.2);
      towerGuideBeam.position.y=Math.max(2.5,guide.h*.24);towerGuideBeam.scale.y=Math.max(5,guide.h*.48);
      towerGuideText.position.y=Math.min(Math.max(guide.h*.52,3.5),6.5);towerGuideText.quaternion.copy(camera.quaternion);
      towerGuideBillboard.visible=guide.status==='standing';fallGuideBillboard.visible=guide.status==='falling';
    }
    aim.position.set(p.x+Math.sin(p.angle||0)*8,.06,p.z+Math.cos(p.angle||0)*8);
    const enemyIds=new Set(state.enemies.map(e=>e.id));
    for(const[id,v]of enemies)if(!enemyIds.has(id)){scene.remove(v.g,v.marker);if(v.ring)scene.remove(v.ring);enemies.delete(id);}
    bossTarget=null;
    for(const e of state.enemies){
      let v=enemies.get(e.id);
      if(v&&v.g.userData.enemyType!==e.type){scene.remove(v.g,v.marker);if(v.ring)scene.remove(v.ring);enemies.delete(e.id);v=null;}
      if(!v){
        v=e.type==='boss'?makeFortress():e.type==='hunter'?makeHunter():e.type==='escort'?makeMech(true):e.type==='artillery'?makeArtillery():makeTank();
        v.g.name='enemy:'+e.id;v.g.userData.enemyType=e.type;if(v.cannon)v.cannon.name='weapon';if(v.ring)v.ring.name='enemy-ring:'+e.id;addMarker(v,e);enemies.set(e.id,v);
      }
      v.g.position.set(e.x,0,e.z);v.g.visible=!e.escaped&&((e.type==='boss'&&state.stage===2)||Math.hypot(e.x-p.x,e.z-p.z)<95);
      v.g.rotation.set(0,0,0);
      v.marker.position.set(e.x,e.type==='boss'?17:e.type==='tank'?2.9:4.1,e.z);v.marker.quaternion.copy(camera.quaternion);v.marker.visible=false;v.markerLabel.material=e.disabled?ripLabel:labels[e.type]||(e.type==='tank'?hostileLabel:escortLabel);v.hpBar.scale.x=1.9*Math.max(0,e.hp/e.maxHp);v.hpBar.position.x=-(1-e.hp/e.maxHp)*.95;
      // Animate an attack only while its actual source-tagged strike exists. An idle
      // cooldown is not a windup, and shells remain dangerous after the gun is destroyed.
      const strike=e.alive&&(state.strikes||[]).find(s=>s.sourceId===e.id&&s.life>0&&s.maxLife>0);
      const attack=strike?Math.sin(Math.PI*Math.max(0,Math.min(1,(1-strike.life/strike.maxLife)/.65))):0;
      if(e.type==='escort'){
        v.torso.rotation.y=e.angle||0;v.g.rotation.z=e.disabled?.25:0;
        v.torso.position.y=e.disabled?1.7:2.1;v.cannon.visible=!e.weaponTaken;
        v.ring.visible=e.disabled&&!e.weaponTaken;v.ring.material=M.yellow;
        v.ring.position.set(e.x,.05,e.z);
      }else if(e.type==='hunter'){
        v.g.rotation.y=e.angle||0;
        const charge=e.alive&&e.hunterAttack,phase=charge?.phase;
        v.chargeLane.visible=phase==='windup'||phase==='rush';
        if(charge){
          v.chargeLane.rotation.y=Math.atan2(charge.dx,charge.dz)-v.g.rotation.y;
          const travel=18*(phase==='rush'?Math.max(0,charge.remaining):.65),radius=e.radius+p.radius;
          v.chargeLane.children.forEach((part,i)=>{part.position.z=i===3?travel+radius:travel/2;part.scale.z=i===3?.18:travel+radius*2;if(i===1||i===2)part.position.x=(i===1?-1:1)*radius;else part.scale.x=radius*2;});
        }
        const moving=e.alive&&v.lastX!==undefined&&Math.hypot(e.x-v.lastX,e.z-v.lastZ)>.0001;
        v.legs.forEach((leg,i)=>{leg.rotation.x=moving?Math.sin(t*12+i*Math.PI)*.32:0;});
        const brace=phase==='windup'?.8:phase==='rush'?1:phase==='recover'?.5:attack;
        v.torso.position.y=1.7-brace*.28;v.torso.rotation.x=brace*.24;
        v.arms.position.y=-brace*.22;v.arms.rotation.x=-brace*.3;
      }else if(e.type==='artillery'){
        v.g.rotation.z=e.disabled?.18:0;v.turret.rotation.y=e.angle||0;v.weapon.visible=!e.weaponTaken;
        v.rails.position.z=-attack*.42;
      }else if(e.type==='boss'){
        if(walker){
          if(walker.root.parent!==v.g)v.g.add(walker.root);
          for(const child of v.g.children)child.visible=child===walker.root||child===v.groundShadow;
          walker.update(e,t,attack,state.stage===2);
          walker.glow.material.color.set(e.exposed?0x37edff:0xff851e);
          walker.glow.scale.setScalar((e.exposed?348:268)+attack*90);
        }else{
          v.core.material=e.exposed?M.cyan:v.dormantCoreMaterial;
          v.halo.material.color.set(e.exposed?0x5af5eb:0xffaa62);
          v.halo.visible=e.alive;
          v.halo.scale.setScalar((e.exposed?1.45:1.18)+Math.sin(t*(e.exposed?5:2.5))*.08);
        }
      }
      else{v.g.rotation.y=Math.PI*.5;v.turret.rotation.y=(e.angle||0)-Math.PI*.5;}
      if(!e.alive&&!e.disabled){v.g.scale.set(e.type==='boss'?1:1.14,.32,e.type==='boss'?1:1.14);v.g.rotation.z=.16;}
      else if(e.type==='boss'){
        const bossScale=walker ? 1 : camera.aspect<.75 ? 1.2 : 1.5;
        v.g.scale.setScalar(bossScale);
        if (state.stage===2 && e.alive) {
          bossTarget=e;
          bodyRegion.center.set(e.x,walker?27:18,e.z);
          if (walker) walker.eye.getWorldPosition(eyeRegion.center);
          else eyeRegion.center.copy(bodyRegion.center);
        }
      }
      else v.g.scale.set(1,1,1);
      v.lastX=e.x;v.lastZ=e.z;
    }
    const currentShots=new Set();for(const s of state.projectiles){currentShots.add(s.id);let v=shots.get(s.id);if(!v){v=mesh(sphereGeo,s.owner==='player'?M.flash:M.red,0,0,0,.14,.14,.7);shots.set(s.id,v);}v.position.set(s.x,s.y||1.3,s.z);v.rotation.y=Math.atan2(s.vx||0,s.vz||1);}
    for(const[id,v]of shots)if(!currentShots.has(id)){scene.remove(v);shots.delete(id);}
    const currentEffects=new Set();for(const e of state.effects){
      currentEffects.add(e.id);let v=effects.get(e.id);if(!v){v=makeEffect(e.type);effects.set(e.id,v);}
      const a=1-e.life/(e.maxLife||1),pulse=Math.sin(Math.min(1,a)*Math.PI),kind=v.userData.effectType;
      v.position.set(e.x,0,e.z);v.rotation.y=e.angle||0;
      v.children.forEach((q,i)=>{
        if(q.userData.effectPart==='ring'){q.position.set(0,.08,0);q.scale.setScalar((kind==='collapse'||kind==='dust'?1.4:1.2)*(.35+a));q.rotation.z=a*2.5;return;}
        const angle=i*2.399+(kind==='collapse'?a*.8:0),spread=kind==='collapse'||kind==='dust'?a*(i%3+1)*.72:a*(i%3+1)*.5;
        q.position.set(Math.sin(angle)*spread,.32+a*(kind==='dust'||kind==='collapse'?2.6:2),Math.cos(angle)*spread);
        q.scale.setScalar(Math.max(.035,(i<2?1.5:1)*pulse*(kind==='collapse'||kind==='dust'?1.1:.9)));
        q.rotation.y=a*3+i*.4;
      });
    }
    for(const[id,v]of effects)if(!currentEffects.has(id)){scene.remove(v);effects.delete(id);}
    if(state.campaign){
      for(const o of state.objectives){const v=landmarks.get(o.id);v.visible=!o.done&&state.objectives[state.stage]===o;v.children[0].rotation.z=t*.2;}
      for(const c of state.pickups){const v=landmarks.get(c.id);v.visible=!c.taken&&!c.locked&&Math.hypot(c.x-p.x,c.z-p.z)<65;v.userData.symbol.quaternion.copy(camera.quaternion);}
      const active=new Set();for(const strike of state.strikes){active.add(strike.id);let v=strikeMeshes.get(strike.id);if(!v){v=group();const d=mesh(discGeo,dangerMaterial,0,.12,0,1,1,1,v);d.rotation.x=-Math.PI/2;d.castShadow=false;const r=mesh(torusGeo,M.red,0,.15,0);r.rotation.x=-Math.PI/2;r.castShadow=false;v.add(r);strikeMeshes.set(strike.id,v);}v.position.set(strike.x,0,strike.z);v.scale.setScalar(strike.radius);v.children[1].scale.setScalar(.25+.75*(1-strike.life/strike.maxLife));}
      for(const[id,v]of strikeMeshes)if(!active.has(id)){scene.remove(v);strikeMeshes.delete(id);}
    }
    district.animate(state);
    renderer.render(scene,camera);
    // render() has updated matrixWorld, including the current camera pose.
    drawTactical(state);
  }
  function dispose(){disposed=true;lifter?.dispose();walker?.glow.material.dispose();walker?.dispose();tactical.remove();markerNodes.clear();renderer.dispose();for(const x of geometries)x.dispose();for(const x of materials)x.dispose();for(const x of textures)x.dispose();buildings.clear();enemies.clear();shots.clear();effects.clear();}
  resize();
  return{render,resize,pick,project,dispose};
}

