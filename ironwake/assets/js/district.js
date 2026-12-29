import * as T from './vendor/three.module.min.js';

// Materials shared by all five districts. The repeat scale is in world metres.
export function createDistrict(scene,renderer,materials,textures,geometries) {
  const anisotropy=Math.min(6,renderer.capabilities.getMaxAnisotropy());
  function surface(texture,repeat=true) {
    texture.colorSpace=T.SRGBColorSpace;
    if (repeat) texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=anisotropy;
    textures.push(texture);
    return texture;
  }
  function paint(w,h,draw) {
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    return new T.CanvasTexture(c);
  }
  const loader=new T.TextureLoader();
  const quay=surface(loader.load(new URL('../images/quay.webp',import.meta.url).href));
  const sand=surface(loader.load(new URL('../images/salt.webp',import.meta.url).href));
  const sky=surface(loader.load(new URL('../images/shipyard.webp',import.meta.url).href),false);
  sky.mapping=T.EquirectangularReflectionMapping;
  scene.environment=sky;
  function standard(options) {
    const material=new T.MeshStandardMaterial(options);
    materials.push(material);
    return material;
  }
  const stone=standard({map:quay,bumpMap:quay,bumpScale:.052,metalness:.26,roughness:.49});
  const playa=standard({map:sand,bumpMap:sand,bumpScale:.045,metalness:.03,roughness:.93});
  const lot=surface(loader.load(new URL('../images/quay.webp',import.meta.url).href));
  lot.repeat.set(2,2);
  const platform=standard({map:lot,color:0xb1c8dd,roughness:.63,metalness:.32});
  let seed=47;
  function sample() { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }
  const tar=surface(paint(512,768,(c,w,h)=>{
    const gray=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
      const i=(y*w+x)*4;
      const tracks=12*Math.pow(Math.cos((x-16)/60),20)+6*Math.pow(Math.cos(x/21),14);
      const k=74+sample()*25+Math.sin(x*.3)*2-tracks;
      gray.data.set([k*.75,k*.9,k,255],i);
    }
    c.putImageData(gray,0,0);
    for(const x of [0,468]) {
      c.fillStyle='#172637';c.fillRect(x,0,44,h);
      c.fillStyle='#666a69';c.fillRect(x+6,0,31,h);
      for(let j=0;j<8;j++) {
        c.fillStyle='#1c2c38'; c.fillRect(x+5,j*96,33,5);
        if (j%3===1) {
          c.fillRect(x+5,j*96+20,33,55);
          c.fillStyle='#6e7d83';
          for(let k=0;k<8;k++)c.fillRect(x+9,j*96+23+6*k,25,2);
        }
      }
    }
    for(const x of [55,451]) {
      c.fillStyle='#b2ab88'; c.fillRect(x,0,5,h);
      c.fillStyle='#e4ae58'; c.fillRect(x-3,20,11,146);
    }
    c.fillStyle='#d19b578c';
    for(let j=0;j<4;j++) c.fillRect(w/2-3,j*192+29,6,83);
    for(let i=0;i<3200;i++) {
      c.fillStyle=i%3===0?'#08141d42':'#a8a29620';
      c.fillRect(Math.floor(sample()*w),Math.floor(sample()*h),1+sample()*3,.5+sample()*12);
    }
    c.strokeStyle='#0815254a'; c.lineWidth=3;
    for (const x of [84,103,193,304,320,416]) {
      c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+22,h*.35,x+40,h*.58,x,h);c.stroke();
    }
    c.fillStyle='#101b28';
    c.beginPath(); c.arc(174,378,21,0,Math.PI*2); c.fill();
    c.strokeStyle='#75868c'; c.lineWidth=3; c.stroke();
    for(let y=-10;y<16;y+=5){c.fillStyle='#394455';c.fillRect(160,y+378,28,2);}
  }));
  // Vary the wet surface continuously, independent of the painted lane markings.
  const slick=surface(paint(256,512,(c,w,h)=>{
    c.fillStyle='#ddd';c.fillRect(0,0,w,h);
    for (let i=0;i<90;i++) {
      c.save(); c.translate(w*sample(),h*sample());c.rotate(sample()*.68);c.scale(1,2.4);
      const r=3+sample()*37;
      const patch=c.createRadialGradient(0,0,r*.12,0,0,r);
      patch.addColorStop(0,'#323232d0');patch.addColorStop(1,'#27272700');
      c.fillStyle=patch;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
  }));
  slick.colorSpace=T.NoColorSpace;
  const road=standard({map:tar,roughnessMap:slick,roughness:.77,metalness:.31,bumpMap:tar,bumpScale:.026});
  const wall=surface(paint(256,384,(c,w,h)=>{
    c.fillStyle='#99a6b0';c.fillRect(0,0,w,h);
    for(let j=0;j<h;j+=96) {
      c.fillStyle='#5d6a7c'; c.fillRect(0,j,w,5);
      c.fillStyle='#c1c7cb'; c.fillRect(0,j+6,w,2);
      for(let x=0;x<w;x+=64) {
        c.fillStyle=sample()<.5?'#eae6df1a':'#1023332a';
        c.fillRect(x,j+8,63,86);
        c.fillStyle='#455665'; c.fillRect(x,j+8,2,88);
        c.fillStyle='#26374a'; c.fillRect(x+8,j+65,46,13);
        c.fillStyle='#a19685'; c.fillRect(x+9,j+66,42,2);
        for(let t=0;t<9;t++) c.fillRect(x+11+4*t,j+69,1,6);
      }
    }
    for(let i=0;i<360;i++) {
      c.fillStyle=i%2?'#0b192925':'#d2c8b815';
      c.fillRect(sample()*w,sample()*h,sample()*5,sample()*60);
    }
  }));
  function windowSurface(light) {
    return surface(paint(52,92,(c,w,h)=>{
      const g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,light?'#fff4dc':'#a5e5ff');g.addColorStop(1,light?'#ef993b':'#3e6485');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      c.fillStyle='#162638';c.fillRect(0,0,w,9);c.fillRect(0,h-7,w,7);
      c.fillRect(0,0,5,h);c.fillRect(w-5,0,5,h);
      c.fillRect(23,0,4,h);c.fillRect(0,29,w,4);
      c.fillStyle='#d7d4b5';c.fillRect(1,h-3,w,3);
    }));
  }
  const glaze=windowSurface(false),light=windowSurface(true);
  const halo=surface(paint(128,128,(c,w)=>{
    const g=c.createRadialGradient(64,64,0,64,64,w*.5);
    for(const [t,v] of [[0,1],[.05,.85],[.23,.32],[.58,.08],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+v+')');
    c.fillStyle=g;c.fillRect(0,0,w,w);
  }),false);
  const pool=surface(paint(128,256,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/4,0,w/2,h/4,w/2);
    g.addColorStop(0,'#ffefce');g.addColorStop(.24,'#ffe1b064');g.addColorStop(1,'#ffd88300');
    c.scale(1,2);c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<76;i++) {
      c.fillStyle='#16273975';c.fillRect(sample()*95,sample()*120,sample()*54,sample()*3);
    }
  }),false);
  const deck=new T.PlaneGeometry(1,1); geometries.push(deck);
  const lamps=['#ff8f23','#76f5ff','#ff633e'].map(color=>{
    const s=new T.SpriteMaterial({map:halo,color,transparent:true,opacity:.88,
      depthWrite:false,blending:T.AdditiveBlending});
    const p=new T.MeshBasicMaterial({map:pool,color,transparent:true,opacity:.76,
      depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1});
    materials.push(s,p);
    return {s,p};
  });
  function beacon(parent,x,y,z,r=2,index=0) {
    const spot=new T.Sprite(lamps[index].s);
    spot.position.set(x,y,z); spot.scale.set(r,r,1); parent.add(spot);
    return spot;
  }
  function reflection(parent,x,z,w,h,index=0) {
    const q=new T.Mesh(deck,lamps[index].p);
    q.position.set(x,.082,z);q.rotation.x=-Math.PI/2;q.scale.set(w,h,1);parent.add(q);
    return q;
  }
  function setup(biome,size) {
    const wet=biome==='harbor' || biome==='flood';
    const hot=biome==='reactor';
    const dry=biome==='desert';
    const full=size*2+70;
    sand.repeat.setScalar(full/20);
    quay.repeat.setScalar(full/17);
    tar.repeat.set(1,size*2/17);slick.repeat.set(1,size*2/22);
    stone.color.set(hot?'#ac847f':biome==='flood'?'#8fa8ce':'#adb7c2');
    road.roughness=wet?.77:.96; road.metalness=wet?.32:.11;
    stone.roughness=wet?.49:.73;
    platform.color.set(dry?'#dda671':hot?'#af867f':'#a8b7c8');
    scene.environmentIntensity=biome==='fortress'?.44:wet?1.32:.92;
    scene.environmentRotation.y=wet?.55:2.75;
    return dry ? playa : stone;
  }

  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const lineCount=renderer.domElement.clientWidth<700?365:945;
  const streaks=new Float32Array(lineCount*6);
  const rainGeo=new T.BufferGeometry();
  const attribute=new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage);
  rainGeo.setAttribute('position',attribute);
  const rainMat=new T.LineBasicMaterial({color:0xb6ddff,transparent:true,opacity:.24,depthWrite:false});
  const weather=new T.LineSegments(rainGeo,rainMat);
  weather.frustumCulled=false;scene.add(weather);
  const drops=Array.from({length:lineCount},()=>[sample()*75,sample()*36,sample()*78,.5+sample()*.7]);
  geometries.push(rainGeo);materials.push(rainMat);
  function animate(state) {
    const p=state.player,t=state.time||0;
    const flecks=state.biome==='reactor',wind=state.biome==='desert';
    weather.visible=!still && state.campaign && state.biome!=='fortress';
    if (!weather.visible) return;
    rainMat.color.set(flecks?'#ff8a3e':wind?'#ffe6a6':'#b8deff');
    rainMat.opacity=flecks?.71:wind?.3:state.biome==='flood'?.34:.2;
    for(let i=0;i<drops.length;i++) {
      const [u,v,w,q]=drops[i],k=i*6;
      const x=(u+375-p.x+(t*(wind?16:-4.2)*q)%75)%75-37.5+p.x;
      const y=(v+36+(flecks?1.8:wind?.6:-24)*t*q%36)%36;
      const z=(w+390-p.z)%78-39+p.z;
      streaks[k]=x;streaks[k+1]=y;streaks[k+2]=z;
      streaks[k+3]=x+(wind?.26:flecks?.04:-.19)*q;
      streaks[k+4]=y+(flecks?.15:wind?.07:-1.35)*q;streaks[k+5]=z;
    }
    attribute.needsUpdate=true;
  }
  return {glaze,light,wall,platform,road,setup,animate,reflection,beacon};
}
