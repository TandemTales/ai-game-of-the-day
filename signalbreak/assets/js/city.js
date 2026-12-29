import { playFrames } from '../../../src/rig-time.js';
import * as T from 'three';
import { GLTFLoader } from '../../../src/vendor/three/loaders/GLTFLoader.js';
import { clone } from '../../../src/vendor/three/utils/SkeletonUtils.js';
import { district, rise, surfaces } from './district.js';

// Preserve the complete canvas game on devices without WebGL 2. These layers
// take over only after the team, patrols and all animation tracks are ready.
const city=document.getElementById('city'), effects=document.getElementById('motion');
const art=effects.getContext('2d');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const tau=Math.PI*2;
const clamp=x=>Math.min(1,Math.max(0,x));
const colors={nia:'#ffd477',sol:'#97ffe1',rook:'#aacfff',ivo:'#ff9f62',patrol:'#ff635c'};
const names=Object.keys(colors);
const phase={idle:[1,49],move:[49,73],work:[73,97],attack:[97,121],watch:[121,145],hit:[145,161]};
const clock=()=>performance.now()*.001;

function light(scene,exhibition=false) {
  scene.add(new T.HemisphereLight(0xdeeeff,0x86799b,exhibition?1.96:1.54));
  for(const [tint,power,x,y,z] of [
    [0xffead0,exhibition?3.24:2.31,4,9,7],
    [0x63d6ff,exhibition?1.74:2.34,2,4,-9],
    [0xffb56b,1.92,-7,2,2]
  ]){
    const source=new T.DirectionalLight(tint,power);
    source.position.set(x,y,z);
    if (!exhibition&&x===4) {
      source.castShadow=true;
      source.shadow.mapSize.set(1024,1024);
      Object.assign(source.shadow.camera,{left:-19,right:19,bottom:-16,top:16,near:.6,far:61});
      source.shadow.camera.updateProjectionMatrix();
      source.shadow.normalBias=.032;
      source.shadow.bias=-.00016;
      source.shadow.radius=2;
      source.target.position.set(10,0,7);
      source.position.multiplyScalar(2.5).add(source.target.position);
      scene.add(source.target);
    }
    scene.add(source);
  }
}
const shade=document.createElement('canvas');
shade.width=shade.height=128;
const brush=shade.getContext('2d');
const gradient=brush.createRadialGradient(64,64,2,64,64,64);
gradient.addColorStop(0,'#030816f7');
gradient.addColorStop(.5,'#020615a9');
gradient.addColorStop(1,'#03081600');
brush.fillStyle=gradient;
brush.fillRect(0,0,128,128);
const contact=new T.Mesh(new T.PlaneGeometry(.92,.72).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
function member(model) {
  const root=clone(model.scene);
  const mixer=new T.AnimationMixer(root);
  const pose=playFrames(mixer,model.animations[0]);
  const body=new T.Group();
  root.scale.setScalar(1/860);
  root.position.y=.501;
  const shadow=contact.clone();shadow.position.y=.008;
  body.add(root,shadow);
  root.traverse(o=>{if(o.isMesh)o.frustumCulled=false;});
  return {body,mixer,pose};
}

// The field guide borrows the board renderer while orders are paused. It
// never needs an extra WebGL context and always shows the actual game mesh.
function fieldGuide(renderer,models) {
  const scene=new T.Scene(), figures=new Map();
  light(scene,true);
  const camera=new T.OrthographicCamera(-.514,.514,.66,-.66,.01,50);
  const dialog=document.getElementById('guide'), canvas=document.getElementById('inspection');
  const ctx=canvas.getContext('2d');
  const mat=new T.MeshStandardMaterial({color:0x456479,roughness:.4,metalness:.5});
  const stand=new T.Mesh(new T.CylinderGeometry(.423,.445,.065,64),mat);
  stand.position.y=-.033;
  scene.add(stand);
  const halo=new T.Mesh(new T.TorusGeometry(.388,.004,8,64),new T.MeshBasicMaterial());
  halo.rotation.x=Math.PI/2; halo.position.y=.003; scene.add(halo);
  const poses=dialog.querySelectorAll('button[data-pose]');
  let active,angle,gesture,held,pitch,previous,startTime;
  function start(id) {
    if (active) active.body.visible=false;
    if(!figures.has(id)) {
      const fig=member(models.get(id));
      figures.set(id,fig);
      scene.add(fig.body);
    }
    active=figures.get(id);
    active.body.visible=true;
    angle=Math.PI+.38;
    pitch=.117;
    held=false;
    halo.material.color.set(colors[id]);
    pose('idle');
    previous=0;
    if(!dialog.open)dialog.showModal();
    dialog.classList.add('three');
  }
  function pose(name) {
    gesture=name;
    startTime=clock();
    poses.forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.pose)));
  }
  poses.forEach(b=>b.addEventListener('click',()=>pose(b.dataset.pose)));
  dialog.addEventListener('close',()=>{
    active=null;
    document.getElementById('map').dispatchEvent(new Event('refresh'));
  });
  let drag;
  canvas.addEventListener('pointerdown',e=>{
    held=true;
    drag=[e.clientX,e.clientY,angle,pitch];
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    angle=drag[2]+(e.clientX-drag[0])*.016;
    pitch=Math.min(.86,Math.max(-.05,drag[3]-(e.clientY-drag[1])*.005));
    previous=0;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  canvas.addEventListener('keydown',e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    held=true;
    angle+=(e.key==='ArrowLeft'?-1:1)*Math.PI/4;
    previous=0;
  });
  function tick(now) {
    if (!active||!dialog.open||now-previous<1/32)return;
    if(!held&&!reduce.matches&&previous)angle+=Math.min(.05,now-previous)*.38;
    previous=now;
    const [from,to]=phase[gesture];
    const frame=reduce.matches&&gesture==='idle'?1:from+(now-startTime)*24%(to-from);
    active.pose(frame);
    active.body.rotation.y=angle;
    camera.position.set(0,.46+3*Math.sin(pitch),3*Math.cos(pitch));
    camera.lookAt(0,.46,0);
    if(city.width!==canvas.width||city.height!==canvas.height)renderer.setSize(canvas.width,canvas.height,false);
    renderer.clear();
    renderer.render(scene,camera);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(city,0,0);
  }
  return {start,tick};
}

async function build() {
  const gl=city.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl)return;
  const renderer=new T.WebGLRenderer({canvas:city,context:gl,alpha:true,antialias:true});
  renderer.autoClear=false;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const lighting=surfaces().catch(()=>{});
  const loader=new GLTFLoader(),models=new Map();
  const materials=new Map();
  await Promise.all(names.map(async id=>{
    const model=await loader.loadAsync('./assets/models/'+id+'.glb');
    if (!model.animations.length)throw Error('Missing animation');
    model.scene.traverse(o=>{
      if (!o.isMesh)return;
      const glow=o.material.name==='Luminous glass';
      if (!materials.has(glow))materials.set(glow,glow?
        new T.MeshBasicMaterial({vertexColors:true}):
        new T.MeshStandardMaterial({vertexColors:true,metalness:.095,roughness:.54}));
      o.material=materials.get(glow);
    });
    models.set(id,model);
  }));
  await lighting;
  const L=window.SB.Logic, guide=fieldGuide(renderer,models);
  const ground=new T.Scene(),actors=new T.Scene(),camera=new T.OrthographicCamera();
  light(ground);
  light(actors,true);
  const chart=document.createElement('canvas'),chartCtx=chart.getContext('2d');
  const mapPlane=new T.CanvasTexture(chart);
  mapPlane.generateMipmaps=false;
  mapPlane.colorSpace=T.SRGBColorSpace;
  mapPlane.minFilter=mapPlane.magFilter=T.LinearFilter;
  const flat=new T.OrthographicCamera(-1,1,1,-1,.01,10);
  flat.position.z=1;
  const deck=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
    map:mapPlane,transparent:true,depthTest:false,depthWrite:false
  }));
  const buffer=new T.WebGLRenderTarget(1,1,{samples:4,type:T.UnsignedByteType});
  buffer.texture.colorSpace=T.SRGBColorSpace;
  const base=new T.Mesh(deck.geometry,new T.MeshBasicMaterial({map:buffer.texture,transparent:true,depthTest:false,depthWrite:false}));
  const people=new Map();
  let layout,platform,P,state,view,started=0,fresh,serial,prior,order;
  let frameTime=0,dirty=false;
  const hits=[],team=[],notes=[];
  function before(s,p) {
    if(s!==state||reduce.matches)return;
    prior=new Map([...s.squad,...s.enemies].filter(L.living).map(a=>[a.id,{...a,z:L.height(s,a.x,a.y)}]));
    order=p&&{...p};
    started=clock();
  }
  function begin(canvas,s,next,projection) {
    const w=canvas.width,h=canvas.height;
    const scaled=w!==city.width||h!==city.height;
    P=projection;
    view=next;
    fresh=state!==s||serial!==s.serial;
    if(state!==s){
      // No ghosts or stale paths when replaying an operation.
      order=null;
      prior=null;
      started=0;
      notes.length=0;
    }
    state=s;
    serial=s.serial;
    if (fresh) {
      if(platform) {
        ground.remove(platform);
        platform.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
      }
      layout=district(s,L);
    }
    if (scaled)renderer.setSize(w,h,false);
    if (chart.width!==w||chart.height!==h) {
      buffer.setSize(w,h);
      chart.width=effects.width=w;
      chart.height=effects.height=h;
    }
    // Pin the orthographic camera to the same axes as the logical projection.
    const scale=P.a*Math.SQRT2;
    camera.left=-P.ox/scale; camera.right=(w-P.ox)/scale;
    camera.bottom=(P.oy-h)/scale; camera.top=P.oy/scale;
    camera.near=.05;camera.far=160;
    camera.position.set(46,46*Math.sqrt(2/3),46);camera.lookAt(0,0,0);
    camera.updateProjectionMatrix();
    people.forEach(figure=>{figure.body.visible=false;});
    team.length=0;
    dirty=true;
    return api;
  }
  function tile(...args){if(fresh)layout.cell(...args);}
  function consoleAt(...args){if(fresh)layout.consoleAt(...args);}
  function person(unit,ally,cover,dark) {
    const kind=ally?unit.id:'patrol';
    const id=unit.id;
    if(!people.has(id)) {
      const figure=member(models.get(kind));
      actors.add(figure.body);
      people.set(id,figure);
    }
    const figure=people.get(id);
    figure.body.visible=true;
    const scale=kind==='ivo'?1.31:ally?1.26:1.16;
    figure.body.scale.setScalar(scale);
    const previous=prior?.get(id),z=L.height(state,unit.x,unit.y);
    const path=order?.actorId===id&&order.path?.length?order.path:
      previous&&(previous.x!==unit.x||previous.y!==unit.y)?[previous,unit]:null;
    const duration=path?Math.min(.83,(path.length-1)*.142):0;
    if (fresh||!figure.facing) {
      if (previous&&path)figure.facing=direction(path[path.length-2],unit);
      else if (order?.actorId===id&&(unit.x!==order.x||unit.y!==order.y))figure.facing=direction(unit,order);
      else if (!previous)figure.facing=ally?-2.37:2.22;
    }
    team.push({unit,figure,z,ally,cover,dark,kind,scale,path,duration,previous});
  }
  function direction(a,b) {return Math.atan2(a.x-b.x,a.y-b.y);}
  function present() {
    if(fresh){
      platform=layout.finish();
      ground.add(platform);
      notes.length=0;
      prior?.forEach((u,id)=>{
        const updated=L.unit(state,id)||state.enemies.find(a=>a.id===id);
        if (!updated || updated.hp===u.hp)return;
        const delta=updated.hp-u.hp;
        notes.push({x:updated.x,y:updated.y,z:u.z,
          text:delta>0?'+'+delta:String(delta),ink:delta>0?'#a1ffb7':'#ff9886'});
      });
    }
    // Cache the deck in a single texture during camera or game-state changes.
    // A stationary board only re-renders the animated rigs each frame.
    renderer.setRenderTarget(buffer);
    renderer.shadowMap.needsUpdate=fresh;
    renderer.clear();
    renderer.render(ground,camera);
    renderer.setRenderTarget(null);
    mapPlane.needsUpdate=true;
  }

  function ellipse(x,y,w,h,ink,stroke=0) {
    art.beginPath();art.ellipse(x,y,w,h,0,0,tau);
    if(stroke){art.strokeStyle=ink;art.lineWidth=stroke;art.stroke();}
    else {art.fillStyle=ink;art.fill();}
  }
  const lights=new Map();
  function glow(x,y,r,ink,amount) {
    if (!lights.has(ink)) {
      const s=document.createElement('canvas');
      const c=s.getContext('2d');
      s.width=s.height=96;
      const g=c.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,ink+'fd');
      g.addColorStop(.23,ink+'81');
      g.addColorStop(1,ink+'00');
      c.fillStyle=g;c.fillRect(0,0,96,96);
      lights.set(ink,s);
    }
    art.globalCompositeOperation='lighter';
    art.globalAlpha=amount;
    art.drawImage(lights.get(ink),x-r,y-r,r*2,r*2);
    art.globalCompositeOperation='source-over';art.globalAlpha=1;
  }
  function drawSignals(a,now,d) {
    for(const {x,y,h,color,r} of layout.halos) {
      const q=P.point(x,y,h/rise);
      if(q.x>=-a&&q.y>=-a&&q.x<=city.width+a&&q.y<=city.height+a)
        glow(q.x,q.y,a*r,'#'+color.toString(16).padStart(6,'0'),.41+.085*Math.sin(now*4+x));
    }
    for(const {x,y,z,lamp,type,done} of layout.locators) {
      const p=P.point(x,y,z);
      const ink='#'+lamp.toString(16).padStart(6,'0');
      const lift=type==='hack'?.98:1.3;
      if (state.id==='live-wire'||type==='rescue'&&state.sequence<=4) {
        tag(p.x,p.y-a*lift-(d*9),type==='hack'?(done?'ONLINE':'HACK'):'RESCUE',ink,d);
      }
      if(!done){
        const pulse=reduce.matches?.25:(now*.86)%1;
        art.globalAlpha=1-pulse;
        ellipse(p.x,p.y,a*(.43+.63*pulse),P.b*(.43+.63*pulse),ink,.048*a);
        art.globalAlpha=1;
      }
    }
    if(state.id==='live-wire') {
      const p=P.point(15,10,0);
      tag(p.x,p.y-a*.62,'EXIT','#91ffe0',d);
    }
  }
  function tag(x,y,text,ink,d) {
    art.font='800 '+(10*d)+'px system-ui';
    art.textAlign='center';
    const w=art.measureText(text).width+10*d;
    art.fillStyle='#091727ef';art.fillRect(x-w*.5,y-d*9,w,d*17);
    art.fillStyle=ink;
    art.fillRect(x-5*d,y+8*d,d*10,d*1.6);
    art.fillText(text,x,y+3*d);
  }
  function putOnBoard(member,now,elapsed) {
    const {unit:u,figure,z,cover,kind,previous,path,duration}=member;
    let frame=reduce.matches?1:1+(now*24+u.x*2.16+u.y*4.13)%48;
    let x=u.x,y=u.y,currentZ=z,angle=figure.facing;
    if (path&&elapsed<duration) {
      const progress=clamp(elapsed/duration)*(path.length-1);
      const i=Math.min(path.length-2,Math.floor(progress));
      const from=path[i],to=path[i+1];
      const blend=progress-i;
      x=from.x+(to.x-from.x)*blend;
      y=from.y+(to.y-from.y)*blend;
      const z0=i===0&&previous?previous.z:L.height(state,from.x,from.y);
      currentZ=z0+(L.height(state,to.x,to.y)-z0)*blend;
      angle=direction(from,to);
      frame=49+(progress*.56%1)*24;
    } else if (order?.actorId===u.id&&elapsed<.78&&order.kind!=='move') {
      frame=(order.kind==='attack'?97:order.kind==='watch'?121:73)+elapsed*30.7;
    } else if(previous&&u.hp<previous.hp&&elapsed>=.34&&elapsed<.81) {
      frame=145+(elapsed-.34)*33;
    } else if(u.watch||cover)frame=132+Math.sin(now*3);
    const p=P.point(x,y,currentZ);
    member.p=p;
    if (p.x< -P.a||p.x>city.width+P.a||p.y< -P.a||p.y>city.height+P.a*2.5) {
      figure.body.visible=false;
      return;
    }
    figure.body.visible=true;
    figure.body.rotation.y=angle;
    figure.body.position.set(x,currentZ*rise+.012,y);
    figure.pose(frame);
    member.height=(frame>=128&&frame<=142?1.02:1.26)*member.scale;
    hits.push(member);
  }
  function indicate(m,now,d) {
    const {unit,ally,kind,p,cover}=m;
    const a=P.a,b=P.b,selected=unit.id===view.selected;
    const ink=colors[kind];
    const y=p.y-a*(m.height+.17);
    const barW=Math.min(1.18*a,Math.max(21*d,.88*a)),bh=Math.max(2*d,a*.087);
    if(selected) {
      const pulse=reduce.matches?0:Math.sin(now*5);
      ellipse(p.x,p.y,a*.885,b*.885,'#0b212b',.128*a);
      ellipse(p.x,p.y,a*.885,b*.885,'#91fbe9',.065*a);
      glow(p.x,p.y,a*.677,'#46ccbb',.109);
      const top=y-.49*a-pulse*.07*a;
      art.fillStyle='#b6ffeb';
      art.beginPath();art.moveTo(p.x-.16*a,top);art.lineTo(p.x+.16*a,top);art.lineTo(p.x,top+.143*a);
      art.fill();
    }
    if(ally||unit.hp<unit.maxHp||a>=18*d) {
      art.fillStyle='#04121ee8';art.fillRect(p.x-barW/2-d,y-d,barW+2*d,bh+2*d);
      art.fillStyle=ink;
      art.fillRect(p.x-barW/2,y,barW*(unit.hp/unit.maxHp),bh);
    }
    if(ally) {
      const r=Math.max(1.26*d,a*.053);
      for(let i=0;i<unit.ap;i++) {
        const x=p.x+(i-(unit.ap-1)/2)*r*3.3;
        ellipse(x,y-r*2.83,r+d,r+d,'#07121f');
        ellipse(x,y-r*2.83,r,r,'#b6ffef');
      }
      if(unit.watch||cover){
        art.fillStyle=unit.watch?'#ffcf73':'#adf5ff';
        art.fillRect(p.x-barW/2,y+bh+d,barW*.35,d*1.6);
      }
    }
    if(!ally)glow(p.x,p.y-a*m.height*.86,.36*a,'#ff493a',.25);
  }
  function tracers(now,elapsed,d) {
    const a=P.a;
    if(order&&elapsed<.72&&elapsed>=.27) {
      const fig=team.find(q=>q.unit.id===order.actorId);
      const dest=P.point(order.x,order.y,L.height(state,order.x,order.y));
      if(fig?.p&&order.kind!=='move'&&order.kind!=='watch'&&order.kind!=='extract'){
        const shot=order.kind==='attack', source=fig.p;
        const ink=shot?'#ffdfa6':order.kind==='heal'?'#9affb6':'#92ffee';
        const y=dest.y-a*(shot?.91:.58);
        const f=clamp((elapsed-.27)/.45);
        const dy=source.y-a*.94;
        if (shot) {
          art.globalAlpha=Math.max(0,1-2.4*f);
          art.beginPath();art.moveTo(source.x,dy);art.lineTo(dest.x,y);
          art.lineWidth=a*.15;art.strokeStyle='#ff8e3a';art.stroke();
          art.lineWidth=a*.055;art.strokeStyle=ink;art.stroke();
          glow(source.x,dy,a*.75,ink,art.globalAlpha);
        }
        glow(dest.x,y,a*.95,ink,.92*(1-f));
        for(let i=0;i<12;i++){
          const angle=i*tau/12;
          const speed=1+Math.sin(i*5)*.33;
          ellipse(dest.x+Math.cos(angle)*a*f*speed,y+(Math.sin(angle)-.36+f*.49)*a*f*speed,
            a*.052*(1-f),a*.052*(1-f),ink);
        }
      }
    }
    if(elapsed>.26&&elapsed<1.34){
      const f=(elapsed-.26)/1.08;
      art.globalAlpha=clamp((1-f)*3);
      for (const n of notes){
        const p=P.point(n.x,n.y,n.z);
        tag(p.x,p.y-(1.8+f)*a,n.text,n.ink,d*1.28);
      }
      art.globalAlpha=1;
    }
  }
  function tick(now) {
    const dialog=document.getElementById('guide');
    if(dialog.open)return guide.tick(now);
    if(!state||window.SB.Game.getMode()!=='playing')return;
    const elapsed=Math.max(0,now-started);
    if(!dirty&&now-frameTime<(elapsed<1.36?.019:reduce.matches?1:.052))return;
    frameTime=now;dirty=false;
    const a=P.a,d=Math.min(window.devicePixelRatio||1,2);
    const t=reduce.matches?0:now;
    art.clearRect(0,0,city.width,city.height);
    hits.length=0;
    team.forEach(m=>putOnBoard(m,t,elapsed));
    renderer.clear();
    renderer.render(base,flat);
    renderer.render(deck,flat);
    renderer.clearDepth();
    renderer.render(actors,camera);
    if(!reduce.matches) {
      const sheet=state.district==='Glass Archive',mist=state.district==='Vertical Market';
      art.lineWidth=.75*d;
      art.strokeStyle=sheet?'#ffdba546':mist?'#ff9d625b':'#b5f9ff38';
      art.beginPath();
      for(let i=0;i<Math.min(146,city.width/d*.143);i++){
        const h=city.height+24*d, speed=(mist?-.075:sheet?.097:.62)*(1+.25*Math.sin(i));
        const y=((i*.68871+t*speed)%1+1)%1*h;
        let x=((i*.45273+.034*Math.cos(t+i))%1)*(city.width+64*d)-28*d;
        if(!sheet&&!mist)x-=y*.09;
        art.moveTo(x,y);
        art.lineTo(x-(sheet?4:mist?1:1)*d,y+(mist?2:sheet?3.1:9)*d);
      }
      art.stroke();
    }
    drawSignals(a,t,d);
    hits.forEach(m=>indicate(m,t,d));
    tracers(now,elapsed,d);
  }
  function pick(px,py,tile,action) {
    if(!P||L.occupant(state,tile.x,tile.y))return tile;
    const t=P.point(tile.x,tile.y,L.height(state,tile.x,tile.y));
    if(Math.abs(px-t.x)/P.a+Math.abs(py-t.y)/P.b<.171)return tile;
    // Prefer a diamond's center for movement, but let heads and torsos be
    // clicked directly when picking a team member or hostile.
    if(action==='move'&&view.reachable[tile.x+','+tile.y]){
      const q=P.point(tile.x,tile.y,L.height(state,tile.x,tile.y));
      if(Math.abs(px-q.x)/P.a+Math.abs(py-q.y)/P.b<.44)return tile;
    }
    let best=1;
    for(const m of hits) {
      if(action==='attack'&&m.ally||action==='heal'&&!m.ally||!['move','attack','heal'].includes(action))continue;
      const dx=(px-m.p.x)/(.456*P.a),dy=(py-m.p.y)/(P.a*m.height);
      const r=dx*dx+((dy+.5)/.59)**2;
      if(r<best){best=r;tile={x:m.unit.x,y:m.unit.y};}
    }
    return tile;
  }
  const api={begin,tile,consoleAt,chartCtx,person,present,tick,before,pick,inspect:guide.start};
  city.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    window.SB.City=null;
    city.hidden=effects.hidden=true;
    document.getElementById('map').dispatchEvent(new Event('refresh'));
  });
  window.SB.City=api;
  city.hidden=effects.hidden=false;
  document.documentElement.classList.add('webgl');
  document.getElementById('map').dispatchEvent(new Event('refresh'));
}
function init() {build().catch(()=>{
  // render.js remains authoritative until this module signals readiness.
  city.hidden=effects.hidden=true;
});}
if(document.readyState==='loading'||!window.SB?.Game)window.addEventListener('DOMContentLoaded',init,{once:true});else init();
