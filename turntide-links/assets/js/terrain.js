// Miniature links. Chart-space y is foreshortened, so a marked contact at
// (x,y) is always directly above the matching pixel in the fairway texture.
import * as T from 'three';

const {sin:S, cos:C, placement} = window.TL.Sound;
const W=720, H=450, sea=-27, TAU=2*Math.PI;
const site=(x,y,h=0)=>new T.Vector3(x,h,y/S);
const center=(p,q,t=.5)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
const apart=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const inside=([x,y],r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
const colour=(v,k=1)=>new T.Color(v).multiplyScalar(k);
function picker(seed){
  const rnd=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  return {rnd,pick:list=>list[Math.floor(rnd(0,list.length))]};
}

// Union of the same patches Links.surface samples. Cancel shared cell edges
// and walk the perimeter, including the cut through the orchard's spillways.
export function contours({land,chutes=[]}){
  const boxes=[...land,...chutes];
  const stops=(a,b)=>[...new Set(boxes.flatMap(r=>[r[a],r[a]+r[b]]))].sort((u,v)=>u-v);
  const xs=stops('x','w'),ys=stops('y','h'),edges=new Map();
  const link=(p,q)=>{
    if(!edges.delete(q+';'+p))edges.set(p+';'+q,[p,q]);
  };
  for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
    const a=xs[i-1],b=xs[i],c=ys[j-1],d=ys[j],mid=[(a+b)/2,(c+d)/2];
    if(!land.some(r=>inside(mid,r))||chutes.some(r=>inside(mid,r)))continue;
    link([a,c],[b,c]);link([b,c],[b,d]);link([b,d],[a,d]);link([a,d],[a,c]);
  }
  const next=new Map([...edges.values()].map(([p,q])=>[String(p),q]));
  const rings=[];
  while(next.size){
    const start=next.values().next().value,loop=[];
    let p=start;
    do{
      const q=next.get(String(p));
      loop.push(p);
      next.delete(String(p));
      p=q;
    }while(String(p)!==String(start));
    rings.push(loop.filter((_,i)=>{
      const p=loop[(i+loop.length-1)%loop.length],q=loop[(i+1)%loop.length];
      return p[0]!==q[0]&&p[1]!==q[1];
    }));
  }
  return rings;
}

function fillet(loop,radius=3.2){
  const rim=[];
  for(let i=0,n=loop.length;i<n;i++){
    const p=loop[i],prev=loop[(i+n-1)%n],next=loop[(i+1)%n];
    const r=Math.min(radius,apart(p,prev)*.45,apart(p,next)*.45);
    const a=center(p,prev,r/apart(p,prev)),b=center(p,next,r/apart(p,next));
    for(const t of [0,.26,.5,.74,1])rim.push(center(center(a,p,t),center(p,b,t),t));
  }
  return rim;
}
function pathOf(loops){
  const path=new Path2D();
  for(const [p,...rest] of loops){
    path.moveTo(...p);
    for(const q of rest)path.lineTo(...q);
    path.closePath();
  }
  return path;
}

function sheet(density){
  const canvas=document.createElement('canvas');
  canvas.width=W*density; canvas.height=H*density;
  const c=canvas.getContext('2d');
  c.scale(density,density);
  c.lineJoin='round';c.lineCap='round';
  return c;
}
function paper(ctx){
  const map=new T.CanvasTexture(ctx.canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}
function spot(ctx,x,y,a,b,col){
  ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,TAU);ctx.fill();
}
function mist(ctx,x,y,r,col){
  const f=ctx.createRadialGradient(x,y,0,x,y,r);
  f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00');
  ctx.fillStyle=f;ctx.fillRect(x-r,y-r,r*2,r*2);
}
function rule(ctx,path,col,w){
  ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke(path);
}
function slab(ctx,x,y,w,h,r,col){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=col;ctx.fill();
}
const palettes=[
  // Fairway in sun and shade, sea in deep water and over the shelf, warm gorse.
  ['#b0e64d','#58b338','#055797','#18ded1','#ffbe19'],
  ['#cdeb50','#70b534','#124e89','#38eae4','#fc5142'],
  ['#e0e853','#81b13f','#155187','#28cdcf','#ff9032'],
  ['#a7ef70','#43b365','#006aa1','#52f6d9','#f88da6'],
  ['#bbdf54','#51aa4d','#284b91','#29c9c5','#ffba36']
];

function turf(hole,rings,zone,density){
  const {rnd,pick}=picker(2972+hole.id);
  const c=sheet(density),path=pathOf(rings);
  const [light,shade]=palettes[zone];
  const lawn=c.createLinearGradient(120,110,490,335);
  lawn.addColorStop(0,light);lawn.addColorStop(1,shade);
  c.fillStyle=lawn;c.fillRect(0,0,W,H);
  for(let i=0;i<162;i++)mist(c,rnd(50,640),rnd(90,356),rnd(15,68),
    pick(['#ffe52b4a','#187f3722','#b8e04749','#62c63549']));
  c.save();
  c.translate(333,280);c.rotate(.42+Math.sin(hole.id)*.16);
  for(let i=-15;i<=15;i+=2){
    c.fillStyle='#fffda421';c.fillRect(i*29,-500,29,1000);
    c.fillStyle='#39842226';c.fillRect((i+1)*29,-500,29,1000);
    c.fillStyle='#fffa8f12';c.fillRect(-500,i*29,1000,29);
  }
  c.restore();
  // Apron and collar follow the exact cup, including narrow coastal greens.
  if(!hole.hoist){
    const {x,y}=hole.cup;
    c.save();c.translate(x,y);c.rotate(-.2);
    const radius=hole.id===20?33:49;
    const disc=(s,col)=>spot(c,0,0,radius*s,.74*radius*s,col);
    disc(1.15,'#1b8e3766');disc(1.1,'#53ac38');disc(1.05,'#b4e747');
    disc(1,'#82d547');
    for(let k=.95;k>.1;k-=.121)disc(k,(k*8|0)%2?'#97df4f':'#a7e951');
    mist(c,-15,-10,radius,'#f5fb6049');c.restore();
  }
  for(const {x,y,w,h,kind} of hole.land){
    if(kind==='quay'){
      const path=new Path2D();path.rect(x,y,w,h);c.save();c.clip(path);
      c.fillStyle='#906b4d';c.fill(path);
      const height=h/Math.round(h/11);
      for(let iy=0;iy<h-.1;iy+=height)for(let a=-21+((iy/height)%2)*10;a<w;a+=21){
        const u=x+a,v=y+iy;
        slab(c,u+.33,v+.4,20.1,height-.8,1.54,'#e0bc83');
        slab(c,u+.39,v+.46,19.82,height-1.4,1.3,'#fff4c2');
        slab(c,u+1.12,v+1.1,19.2,height-1.96,1.15,pick(['#f0ce9d','#f4d9a2','#e0bd95','#ecd39f']));
        for(let i=0;i<4;i++)spot(c,u+rnd(2,18),v+rnd(2,8),rnd(.13,.52),rnd(.2,.48),'#82654350');
      }
      c.restore();
    }
    if(kind==='sand'){
      // Respect patch priority where a turf rectangle cuts back into the sand.
      const n=hole.land.findIndex(p=>p.x===x&&p.y===y&&p.kind===kind);
      const patch=[hole.land[n],...hole.land.slice(n+1)];
      const cut=contours({land:patch.slice(0,1),chutes:patch.slice(1)});
      const shape=pathOf(cut.map(loop=>fillet(loop,2.2)));
      c.save();c.clip(shape);c.fillStyle='#ffda85';c.fill(shape);
      rule(c,shape,'#ecad55',12);rule(c,shape,'#ae783f',5.5);rule(c,shape,'#ead155',2.4);
      for(let n=1;n<40;n++){
        c.lineWidth=.6;c.strokeStyle='#fff4b294';c.beginPath();
        c.ellipse(x+w*.54,y+h*.43,n*4,n*5,-.16,0,TAU);c.stroke();
      }
      for(let j=0;j<w*h*.082;j++)spot(c,x+rnd(0,w),y+rnd(0,h),rnd(.17,1.05),rnd(.2,.58),
        pick(['#fffaceb0','#fff4b1bf','#98633670','#bf6e3966']));
      c.restore();
    }
  }
  rule(c,path,'#12602a18',22);
  rule(c,path,'#155f2934',13);
  rule(c,path,'#427823a0',6);
  rule(c,path,'#f1fe7891',3.4);
  for(let i=0;i<60000;i++){
    const x=rnd(50,670),y=rnd(80,380),size=rnd(.12,.81);
    c.fillStyle=pick(['#0f773359','#0b6e273d','#eafaad79','#ffffaf65']);
    c.fillRect(x,y,size,rnd(.19,.95));
  }
  return paper(c);
}

// Small elements share geometry and a single matrix/colour buffer per shape.
// No external texture, RNG state or additional scene graph node per leaf.
function blocks(scene){
  const library={
    rock:new T.DodecahedronGeometry(1,0),
    bud:new T.IcosahedronGeometry(1,1),
    cone:new T.CylinderGeometry(.06,1,1,12),
    pipe:new T.CylinderGeometry(1,1,1,12),
    cap:new T.CylinderGeometry(.69,1,1,10),
    cube:new T.BoxGeometry(1,1,1)
  };
  const sets={},transform=new T.Object3D();
  const stamp=(kind,x,y,z,w,d,h,ink,yaw=0,pitch=0,roll=0)=>{
    if(!Number.isFinite(x+y+z+w+h+d+yaw+pitch+roll))throw new Error('Invalid '+kind+' transform');
    transform.position.set(x,z,y/S);
    transform.rotation.set(pitch,yaw,roll,'YXZ');
    transform.scale.set(w,h,d);
    transform.updateMatrix();
    (sets[kind]??=[]).push([transform.matrix.clone(),ink]);
  };
  function finish(){
    const material=new T.MeshLambertMaterial();
    for(const [key,list] of Object.entries(sets)){
      const batch=new T.InstancedMesh(library[key],material,list.length);
      list.forEach(([matrix,ink],i)=>{
        batch.setMatrixAt(i,matrix);
        batch.setColorAt(i,ink.isColor?ink:colour(ink));
      });
      batch.name=key;batch.castShadow=batch.receiveShadow=true;
      scene.add(batch);
    }
  }
  return {stamp,finish};
}

function flat(scene,rings,map){
  const points=[],texcoords=[];
  for(const loop of rings){
    const plain=loop.map(([x,y])=>new T.Vector2(x,y));
    const triangles=T.ShapeUtils.triangulateShape(plain,[]);
    for(const [a,b,c] of triangles)for(const ix of [a,c,b]){
      const [x,y]=loop[ix];
      points.push(x,0,y/S);
      texcoords.push(x/W,1-y/H);
    }
  }
  const top=new T.BufferGeometry();
  top.setAttribute('position',new T.Float32BufferAttribute(points,3));
  top.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2));
  top.computeVertexNormals();
  const floor=new T.Mesh(top,new T.MeshLambertMaterial({map}));
  floor.receiveShadow=floor.castShadow=true;
  scene.add(floor);
}

function rockFace(scene,stamp,rand,ring,rocks,landing=false){
  const {rnd,pick}=rand;
  const cliff=[],tint=[];
  const rockInk=['#eed48f','#edbc79','#dac399','#ffd486','#c1905f','#e6a966','#ba9177'];
  function quad(p,q,r,s,c){
    for(const a of [p,q,r,r,s,p]){
      cliff.push(a.x,a.y,a.z);
      tint.push(c.r,c.g,c.b);
    }
  }
  for(let i=0;i<ring.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length];
    const length=apart(p,q),dx=(q[1]-p[1])/length,dy=(p[0]-q[0])/length;
    const ledge=(v,w,z)=>site(v[0]+w*dx,v[1]+w*dy,z);
    const count=Math.max(1,Math.round(length/14));
    // Root mat, ochre sandstone, a shadow break, then a darker tidal band.
    const strata=[[0,0],[-1.7,.39],[-3.7,.25],[-5.6,0],[-13,.42],[-14,.12],[-22,.6],[-32,1]];
    for(let j=0;j<count;j++){
      const a=center(p,q,j/count),b=center(p,q,(j+1)/count);
      const colors=['#88c932','#498c27','#87522c','#e4a464','#885631','#dea464','#936f62'];
      for(let k=0;k<strata.length-1;k++){
        const [u,v]=strata[k],[t,w]=strata[k+1];
        quad(ledge(a,v,u),ledge(b,v,u),ledge(b,w,t),ledge(a,w,t),colour(colors[k],rnd(.91,1.08)));
      }
      const span=length/count;if(span<4.4)continue;
      const yaw=Math.atan2(dy*S,dx)+Math.PI/2;
      for(let stratum=0;stratum<2;stratum++){
        const [x,y]=center(a,b,rnd(.37,.63));
        const size=rnd(.85,1.09);
        stamp('rock',x,y,stratum?-18.8:-10.6,(span*.78),rnd(2.4,5.4),
          (stratum?7.4:5.2)*size,colour(pick(rockInk),stratum ? .87 : 1.12),yaw,rnd(-.12,.12),rnd(-.12,.12));
      }
      if(rnd()<.28){
        const [x,y]=center(a,b);
        const size=rnd(2,9),step=rnd(2,8);
        const xx=x+dx*step,yy=y+dy*step,h=rnd(4,10);
        stamp('rock',xx,yy,sea+1,size,size*rnd(.76,1.19),h,pick(rocks),rnd(0,4),rnd(-.23,.23),rnd(-.36,.36));
        if(rnd()<.38)stamp('rock',xx+2.3,yy+5,sea+1,size*.67,size*.51,h*.56,pick(rocks),rnd(0,4));
      }
    }
    if(!landing && length>6){
      // Salt-tolerant clumps grow out from the cliff edge. Keep tops down
      // on the putting surface so a ball on the last blade stays visible.
      if(dy>.1||Math.abs(dx)>.61){
        for(let t=rnd(3,21);t<length;t+=rnd(9,37)){
          const [x,y]=center(p,q,t/length);
          const ink=pick(['#37782b','#347333','#4a9225','#729a23']);
          for(let k=0;k<7;k++){
            const a=rnd(-5,5),b=rnd(.38,1.97),h=rnd(.88,4.16);
            const u=x+dy*a+dx*b,v=y-dx*a+dy*b;
            stamp('rock',u,v,-3+h*.42,h,h*.95,h*1.63,colour(ink,rnd(.86,1.3)),a);
            if(rnd()<.6){
              const petal=pick(['#fffcec','#ffbe19','#ffeb41','#fff192']);
              stamp('rock',u,v,h*.64+.98,.96,.96,1.04,petal,a);
            }
          }
        }
      }
      for(let t=rnd(3,11);t<length;t+=rnd(2.4,11)){
        const [x,y]=center(p,q,t/length),h=rnd(1.15,2.82);
        stamp('cone',x-dx*.8,y-dy*.8,h*.34,.43,.55,h,pick(['#74bf2a','#ddf051','#abc83c']),
          0,rnd(-.4,.4),rnd(-.6,.6));
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(cliff,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  geo.computeVertexNormals();
  const wall=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  wall.receiveShadow=wall.castShadow=true;scene.add(wall);
}

function birch(garden,x,y,size,ripe=false){
  const {stamp,rnd,pick}=garden;
  const ink=ripe?['#ffa635','#f9b52a','#ff6327','#ffde34']:['#77c226','#6aba27','#9dce24','#adc428'];
  stamp('cap',x,y,size*.28,size*.083,size*.08,size*.66,'#8a4832',0,-.037,.03);
  for(let i=0;i<7;i++){
    const a=i*2.4,r=rnd(.17,.31)*size,dist=(i%3)*.11*size;
    const u=x+dist*Math.sin(a),v=y+dist*S*Math.cos(a),h=(.94-.072*i)*size;
    stamp('bud',u,v,h,r,r,r*.97,colour(pick(ink),1.01-i*.08),a,.14,.45);
    for(let j=0;j<4;j++){
      const t=TAU*j/4+a,px=u+.78*r*Math.cos(t),py=v+.78*r*S*Math.sin(t);
      stamp('rock',px,py,h+r*.18,r*.49,r*.59,r*.59,colour(pick(ink),1.05-i*.08),t);
      if(i%2 && ripe===false && garden.zone===1){
        stamp('bud',px,py+r*S*.4,h,r*.22,r*.2,r*.23,'#ff3a19',a);
      }
    }
  }
}
function fir(garden,x,y,h){
  const {stamp,rnd}=garden,tilt=rnd(-.09,.09);
  stamp('cap',x,y,h*.18,h*.055,h*.055,h*.36,'#724132');
  for(let i=0;i<4;i++){
    const r=(.232-.032*i)*h,d=h*(.178+i*.166);
    stamp('cone',x-d*tilt,y,d+h*.181,r,r,h*.421,
      colour(['#065c4b','#007654','#249b52','#78c546'][i],rnd(.85,1.12)),i,.02,tilt);
  }
}

function cottage({stamp},x,y,scale,a,tiles){
  const local=(kind,col,u,v,z,w,d,h,pitch=0)=>{
    stamp(kind,x+(Math.cos(a)*u+Math.sin(a)*v)*scale,
      y+S*(-Math.sin(a)*u+Math.cos(a)*v)*scale,z*scale,w*scale,d*scale,h*scale,col,a,pitch);
  };
  local('cube','#edd2ae',0,0,8.3,28,18,17);
  local('cube','#906356',0,0,1.3,28.4,18.6,2.6);
  for(const sign of [-1,1]){
    local('cube',tiles,0,sign*5.41,19.8,33,14,2.5,sign*.619);
    for(let i=0;i<4;i++)local('cube',colour(tiles,1.16),0,sign*(2.14+2.67*i),23.8-i*1.91,33.3,1.1,.78,sign*.62);
  }
  local('pipe','#fecc98',-9,-2,24,2.15,2.15,8);
  local('pipe','#984435',-9,-2,28,2.5,2.5,2);
  local('cube','#276261',5,9.3,6,5,.6,12);
  for(const side of [-1,1]){
    local('cube','#bf5025',side*13.6,9.3,8.5,1.5,1.3,16.9);
    local('cube','#fcf5c2',side*12.2,9.4,8.5,1.1,1.3,15.4);
    local('cube','#ead6af',0,side*9.3,14.5,28,1.44,2.6);
    local('cube','#fcf5cc',0,side*10.41,15.45,32,1.06,2.3);
  }
  local('cube','#ca7d4d',5,11.1,1.2,8,4.5,2.5);
  local('cube','#f1ce8a',5,13.8,.7,8,3,1.3);
  local('cube','#fdffdc',4,10,8,1.3,.8,3.4);
  local('cube','#fdffdc',6,10,8,1.3,.8,3.4);
  for(const px of [-10,-4]){
    local('cube','#fffbeb',px,9.3,9,5,.86,7);
    local('cube','#0c4e50',px,9.8,9,3,.86,5);
    local('cube','#ffc978',px,10.4,9,3.5,.45,1);
    local('cube','#bd5028',px,10.72,5.5,4.9,2.1,1.75);
    for(const off of [-1,1])local('rock','#ffc60d',px+off,11.4,6.7,1.04,1,1.15);
  }
}


// The low islands have curved paths, rough grass and stone ribbons leading
// to the cottages. Texture bounds are local to each islet.
function heath(garden,x,y,w,d,role,ring,tint){
  const {rnd,pick}=picker(3000+x*4+y*5+garden.zone);
  const c=document.createElement('canvas');c.width=576;c.height=408;
  const ctx=c.getContext('2d');
  const left=x-w*1.2,up=y-d*1.2,sx=c.width/(w*2.4),sy=c.height/(d*2.4);
  ctx.scale(sx,sy);ctx.translate(-left,-up);
  ctx.fillStyle=tint;ctx.fillRect(left,up,w*2.4,d*2.4);
  const path=pathOf([ring]);
  rule(ctx,path,'#266c2760',19);rule(ctx,path,'#153c2475',5.5);
  for(let i=0;i<114;i++){
    mist(ctx,x+rnd(-w,w),y+rnd(-d,d),rnd(4,16),pick(['#fff54269','#2e7f2b7d','#9fe44083']));
  }
  for(let j=0;j<15;j++){
    const t=j*TAU/15;
    mist(ctx,x+w*.85*Math.cos(t),y+d*.85*Math.sin(t),13,'#20441c7c');
  }
  if(role==='pier'){
    const trail=new Path2D();
    trail.moveTo(x-w*.33,y+d*.04);
    trail.bezierCurveTo(x-w*.43,y+d*.72,x,y+d*.37,x,y+d*.91);
    rule(ctx,trail,'#78472c7d',12);rule(ctx,trail,'#efbb71',9.5);rule(ctx,trail,'#ffe0a990',7);
    for(const s of [-1,1])mist(ctx,x+w*s*.82,y-3,24,'#17352080');
  }else if(role==='town'){
    const street=new Path2D();
    street.moveTo(x-w*.6,y+d*.16);street.bezierCurveTo(x-w*.42,y+d*.56,x+w*.33,y+d*.68,x+w*.66,y+d*.28);
    rule(ctx,street,'#64422db0',11);rule(ctx,street,'#edd38a',9.8);
    for(const u of [x-w*.37,x+w*.22])mist(ctx,u,y+d*.28,25,'#153828bf');
  }
  for(let i=0;i<6100;i++){
    const a=rnd(-w,w),b=rnd(-d,d);
    spot(ctx,x+a,y+b,rnd(.17,.68),rnd(.21,.74),pick(['#ffef8679','#18472554','#4475247e','#ffe9b67d']));
  }
  const points=ring.map(([X,Y])=>new T.Vector2(X,Y));
  const ground=new T.ShapeGeometry(new T.Shape(points));
  const {position,uv}=ground.attributes;
  for(let i=0;i<position.count;i++)
    uv.setXY(i,(position.getX(i)-left)/(2.4*w),1-(position.getY(i)-up)/(2.4*d));
  ground.rotateX(Math.PI/2);ground.scale(1,1,1/S);
  const top=new T.Mesh(ground,new T.MeshLambertMaterial({map:paper(ctx),side:T.DoubleSide}));
  top.castShadow=top.receiveShadow=true;
  garden.scene.add(top);
}

function cove(garden,x,y,w,d,role){
  const {rnd,pick,stamp,zone,scene,rocks,rings}=garden,ring=[];
  const tints=['#8fcb33','#91b92c','#bec22e','#9ed26a','#80be29'];
  const stampPoint=role==='pier';
  for(let j=0;j<28;j++){
    const t=j*TAU/28,r=rnd(.924,1.118);
    ring.push([x+Math.cos(t)*w*r,y+Math.sin(t)*d*r]);
  }
  rings.push(ring);
  rockFace(scene,stamp,garden,ring,rocks,true);
  heath(garden,x,y,w,d,role,ring,tints[zone]);
  // Borders of thyme, thrift, willow and yellow gorse. The pier stays
  // low over the front steps so the animated parts are never occluded.
  for(let j=0;j<30;j++){
    const a=j*2.4,r=rnd(.87,1),u=x+w*r*Math.cos(a),v=y+d*r*Math.sin(a);
    if(stampPoint&&Math.abs(u-x)<10&&v>y)continue;
    const sz=rnd(3,8),ink=pick(['#8db535','#80bb2f','#539420','#6e9f27','#478d39']);
    stamp('bud',u,v,1,sz,sz*.86,sz*.68,ink,a);
    for(let k=0;k<(j%4?5:1);k++){
      const p=rnd(0,TAU),b=rnd(.36,.87)*sz,rad=rnd(.64,1.7);
      stamp('rock',u+b*Math.cos(p),v+.68*b*Math.sin(p),sz*.66+1.26,
        rad,rad,rad,pick([palettes[zone][4],'#ffe84d','#fffc9f','#fff9d3']),p);
    }
  }
  if(stampPoint){
    const entry=y+d*.83;
    for(let k=0;k<9;k++)stamp('cube',x,entry+k*2.6,1-k*.25,14,2.92,2.2,k%3?'#edbb74':'#d29154');
    for(const t of [-7,7])for(let k=0;k<3;k++){
      stamp('pipe',x+t,entry+k*10,-13,1.37,1.37,36,'#7d4b33');
      stamp('pipe',x+t,entry+k*10,5,1.53,1.53,1.35,'#ffe0a5');
    }
    for(const sign of [-1,1]){
      const X=x+sign*w*.774;
      (zone===1||zone===2?birch:fir)(garden,X,y-8,rnd(37,53));
      (zone===2?birch:fir)(garden,X+sign*12,y+4,rnd(22,36),true);
    }
    return;
  }
  for(let k=0;k<17;k++){
    const u=x+rnd(-.87,.83)*w,v=y+rnd(-.82,.82)*d;
    if(role==='town'&&Math.abs(x-u)<w*.64&&v>y-d*.29)continue;
    const h=rnd(21,49)*(role==='fringe'?1.32:1);
    if(zone===3||zone===1||rnd()<.28)birch(garden,u,v,h*.89,zone===2&&rnd()<.8);
    else fir(garden,u,v,h);
  }
  if(role==='town'){
    const tile=zone===3?'#098580':zone===2?'#7c2933':'#df4926';
    cottage(garden,x-w*.37,y+d*.13,1.14,-.54,tile);
    cottage(garden,x+w*.22,y+d*.33,.84,.29,'#227080');
    // White posts follow the contours of the croft gardens.
    for(let k=-11;k<=11;k++){
      if(Math.abs(k-4)<2)continue;
      const a=k*.086,b=.79+.045*Math.sin(4*a);
      const X=x+w*b*Math.sin(a),Y=y+d*b*Math.cos(a);
      stamp('pipe',X,Y,3.32,.84,.84,7.3,'#fff3cd');
      stamp('cone',X,Y,7.4,1,1,1.9,'#fff5d4');
      for(const h of [2.4,5.1])stamp('cube',X,Y,h,8,.71,1.12,'#e7cd8c',a*.64);
    }
  }
}

// Store a compact distance-to-coast field. Moving the sampling position
// underneath the surf makes the wavelets turn with each inlet.
function tide(scene,rings,zone,resolution,rand){
  const c=sheet(resolution);
  c.fillStyle='#000';c.fillRect(0,0,W,H);
  c.translate(0,-sea*C);
  const path=pathOf(rings);
  for(let i=64;i>=1;i--){
    const v=Math.floor(229*(1-i/67)**1.84);
    rule(c,path,'rgb('+v+','+v+','+v+')',i*2);
  }
  c.fillStyle='white';c.fill(path);
  const tex=paper(c);tex.colorSpace=T.NoColorSpace;
  const base=new T.MeshLambertMaterial({map:tex});
  const clock={value:rand.rnd(0,100)},[,,deep,lagoon]=palettes[zone];
  base.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      tick:clock,
      trench:{value:colour(deep).convertLinearToSRGB()},
      cove:{value:colour(lagoon).convertLinearToSRGB()}
    });
    shader.fragmentShader= /* glsl */ `
      uniform float tick;
      uniform vec3 trench;
      uniform vec3 cove;
      float rand2d(vec2 p) {
        vec3 g=fract(p.xyx*vec3(.1437,.1208,.1071));
        g+=dot(g,g.yzx+33.33);
        return fract((g.x+g.z)*g.y);
      }
      float noise2d(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(rand2d(i),rand2d(i+vec2(1,0)),f.x),
          mix(rand2d(i+vec2(0,1)),rand2d(i+1.),f.x),f.y);
      }
      float turbulence(vec2 p) {
        mat2 spin=mat2(1.4,-1.4,1.4,1.4);
        return .54*noise2d(p)+.28*noise2d(spin*p)+.18*noise2d(spin*spin*p);
      }
      vec3 soundWater(vec2 uv,sampler2D shore) {
        vec2 p=uv*vec2(720.,450.);
        float tone=turbulence(p*.024);
        vec2 drift=vec2(tick*.7,tick*.58);
        vec2 flutter=vec2(turbulence(p*.11+drift),turbulence(p*.14-drift));
        vec2 offset=(flutter-.5)*vec2(.011,.018);
        float coast=texture2D(shore,uv+offset).r;
        float shelf=texture2D(shore,uv+offset*3.).r;
        vec2 w=p*vec2(.088,.31)+flutter*1.1;
        float s=sin(p.x*.084+sin(.036*p.y)+tick*.58);
        float ridges=noise2d(w+vec2(.29*s,tick*.49));
        float sheen=noise2d(w*1.81-drift);
        float light=turbulence(p*.012+6.);
        float shallows=clamp(.055+coast*.67+shelf*.44+tone*.42+(light-.52)*.7,0.,1.);
        vec3 ink=mix(trench,cove,shallows);
        vec2 a=uv-vec2(.44,.56);
        ink*=1.1-.45*dot(a,a);
        ink+=vec3(.127,.098,.083)*(ridges-.5)+vec3(.06,.11,.09)*(sheen-.5);
        // A pair of lapping fronts, sunlight through the shallows, whitecaps.
        float thread=abs(sin(p.y*.74+2.4*flutter.x+2.2*s+tick*1.3));
        ink+=vec3(.25,.29,.21)*shelf*smoothstep(.81,1.,thread)*smoothstep(.26,.7,sheen);
        float surge=coast+.081*sin(tick*1.81+tone*9.)+.095*(sheen-.5);
        float line=1.-smoothstep(.005,.051,abs(surge-.68));
        float foam=1.-smoothstep(.003,.026,abs(surge-.43));
        float white=.26*foam+.67*line+.78*smoothstep(.741,.92,surge);
        ink=mix(ink,vec3(.86,1.,.96),white);
        float sun=1.-smoothstep(.0,.53,abs(uv.x-.28+.085*uv.y));
        float flecks=noise2d(w*vec2(2.9,1.94)+drift*1.64);
        float spark=smoothstep(.793,.95,.32*ridges+.23*sheen+.45*flecks+.084*sun);
        ink+=vec3(.98,1.,.91)*(spark*(.32+.87*sun));
        return pow(max(vec3(0.),ink),vec3(2.2));
      }
    `+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= soundWater(vMapUv,map);');
  };
  const seaPlane=new T.Mesh(new T.PlaneGeometry(W,H/S),base);
  seaPlane.rotation.x=-Math.PI/2;
  seaPlane.position.copy(site(W*.5,H*.5+C*sea,sea));
  seaPlane.receiveShadow=true;scene.add(seaPlane);
  return clock;
}

function rail({stamp,rnd},r){
  const {kind,x,y,w,h}=r,u=x+w/2,v=y+h/2;
  if(kind==='bank'){
    // The front of the polished brass rail is the collision face. Preserve
    // its y coordinate even though the rail has depth and a raised ridge.
    stamp('cube',u,v,3.9,w,h/S,7.8,'#824020');
    stamp('cube',u,y+1.8,8.1,w,3.4,1.8,'#ffb71a');
    stamp('cube',u,y+h-.9,3,w,2.2,5.7,'#ff9412');
    stamp('cube',u,y+h-2.2,7.92,w,3.51,1.61,'#ffdd32');
    for(let j=0;j<=Math.floor(w/12);j++){
      const xx=x+3+(w-6)*j/Math.floor(w/12);
      stamp('pipe',xx,v,8.6,1.37,1.37,1.25,'#ffe576');
    }
    for(const xx of [x+4,x+w-4]){
      stamp('pipe',xx,v,5.2,4.6,4.6,11.4,'#d07729');
      stamp('bud',xx,v,11,3.85,3.85,3.93,'#ffc026');
    }
  }else if(kind==='wall'){
    const marble='#e5b47e';
    stamp('cube',u,v,.38,w,h/S,.8,marble);
    for(const xx of [x+.92,x+w-.92])stamp('cube',xx,v,1.35,1.84,h/S,2.7,'#9a5b37');
    for(const yy of [y+.9,y+h-.9])stamp('cube',u,yy,1.45,w,2.07,2.8,'#9a5b37');
    for(const xx of [x+2,x+w-2])for(const yy of [y+2,y+h-2]){
      stamp('pipe',xx,yy,1.87,2.4,2.4,4.2,'#cd7323');stamp('bud',xx,yy,4.6,2.37,2.37,2,'#ffd754');
    }
    for(let i=0;i<5;i++)stamp('cube',u,y+h-5-i*4.1,.9+i*.75,24,4.1/S,1.81,'#ffe0ad');
  }else if(kind==='lip'){
    stamp('cube',u,v,2.74,w,h/S,5.48,'#d99445');
    for(let yy=y+3;yy<y+h;yy+=4.5){
      stamp('rock',x+7,yy,4.5,8.8,5.96,rnd(5,6.5),'#ffde8b',0,.14,-.13);
    }
  }
}

function archipelago(scene,hole,resolution){
  const {stamp,finish}=blocks(scene),random=picker(hole.id*41853+12);
  const {rnd,pick}=random,{zone,lot}=placement(hole);
  const rings=contours(hole).map(loop=>fillet(loop));
  const rocks=['#8d8380','#988b72','#b9876a','#73605d','#b0ac8e'];
  const garden={scene,stamp,zone,rocks,rings,...random};
  flat(scene,rings,turf(hole,rings,zone,resolution));
  for(const ring of rings)rockFace(scene,stamp,random,ring,rocks);
  for(const r of hole.rails)rail(garden,r);
  const size=hole.id===12?1.45:hole.id===10 ? .91:1;
  cove(garden,lot.x,lot.y,(zone===1?81:69)*size,(zone===1||zone===2?55:43)*size,'pier');
  const right=lot.x<365;
  // Leave a visible channel near the higher tees on the north coast.
  const shore = [5,6,7,8,10,11,12,16].includes(hole.id);
  cove(garden,right?(shore?716:683):(shore?3:30),shore?11:22,shore?77:99,shore?39:47,'town');
  const low = [6,7,11,12,14,15,16,17,18,19,20].includes(hole.id);
  cove(garden,right?685:43,low?480:453,rnd(75,109),rnd(42,56),'fringe');
  cove(garden,right?14:709,low?450:421,84,rnd(37,52),'town');
  // Islets at the edge of the window frame the channel, leaving open water
  // at the bottom for the paddle steamer's approach.
  for(let k=0;k<5;k++){
    const x=[Math.abs(lot.x-360)<40?179:rnd(224,495),rnd(80,670),rnd(-15,22),rnd(697,738),rnd(105,631)][k];
    const y=[rnd(0,43),rnd(456,489),rnd(173,317),rnd(153,355),rnd(459,513)][k];
    const h=rnd(7,14);
    for(let i=0;i<10;i++){
      const u=x+rnd(-21,21),v=y+rnd(-12,12),r=rnd(.35,1.04);
      stamp('rock',u,v,sea+h*r*.4,r*h*1.17,r*h*.9,h*r,pick(rocks),i,.28,.1);
      if(rnd()<.37)stamp('bud',u,v,sea+h*r*1.28,h*r*.68,h*r*.71,h*r*.28,'#70ab56',i);
    }
  }
  finish();
  return tide(scene,rings,zone,resolution,random);
}

function clear(scene){
  const resources=new Set();
  scene.traverse(item=>{
    if(item.isInstancedMesh)resources.add(item);
    if(item.isLight)resources.add(item);
    if(!item.isMesh)return;
    resources.add(item.geometry);resources.add(item.material);
    if(item.material.map)resources.add(item.material.map);
  });
  resources.forEach(item=>item.dispose());
  scene.clear();
}

export function modelCourse(hole,resolution=3){
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,1,2800);
  const target=site(W*.5,H*.5);
  camera.position.copy(target).add(new T.Vector3(0,S,C).multiplyScalar(1250));
  camera.lookAt(target);
  const clock=archipelago(scene,hole,resolution),start=clock.value;
  const sky=new T.HemisphereLight(0xe9f7ff,0x8bb4ce,1.35);
  scene.add(sky);
  const sunlight=new T.DirectionalLight(0xfff3d7,2.51);
  sunlight.position.copy(target).add(new T.Vector3(-340,516,-214));
  sunlight.target.position.copy(target);
  sunlight.castShadow=true;
  const shadow=sunlight.shadow;
  shadow.mapSize.set(2048,2048);
  Object.assign(shadow.camera,{left:-477,right:477,top:437,bottom:-437,near:95,far:1245});
  shadow.camera.updateProjectionMatrix();
  shadow.radius=4;shadow.bias=-.00027;shadow.normalBias=.34;
  scene.add(sunlight,sunlight.target);
  let first=true;
  return {
    scene,camera,
    paint(renderer,t=0){
      const {shadowMap}=renderer;
      shadowMap.enabled=true;
      shadowMap.type=T.PCFShadowMap;
      shadowMap.autoUpdate=false;
      if(first)shadowMap.needsUpdate=true;
      clock.value=start+t;
      renderer.render(scene,camera);
      first=false;
    },
    dispose(){clear(scene);}
  };
}
