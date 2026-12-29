/* Road finishes, foliage and the marshal boards that mark each approach. */
import * as T from 'three';

const maps=new Map();
function tile(name) {
  if(!maps.has(name)){
    const map=new T.TextureLoader().loadAsync(new URL('../../art/'+name+'.webp',import.meta.url).href)
      .then(tex=>{
        tex.colorSpace=T.SRGBColorSpace;
        tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
        tex.anisotropy=4;
        return tex;
      }).catch(()=>null);
    maps.set(name,map);
  }
  return maps.get(name);
}
export function finishSurface(mesh,kind) {
  const g=mesh.geometry,p=g.attributes.position, c=g.attributes.color;
  const road=kind==='road',gravel=kind==='shoulder';
  const uvs=[];
  const repeat=road?7:gravel?3:11;
  for(let i=0;i<p.count;i++)uvs.push(p.getX(i)/repeat,p.getZ(i)/repeat);
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  tile(road||gravel?'pitlane':'verge').then(tex=>{
    if(!tex)return;
    for(let i=0;i<c.count;i++){
      let r=c.getX(i),v=c.getY(i),b=c.getZ(i);
      if(road){
        // Just over half a stop of warm, low-angle reflection on the aggregate.
        const t=1.44+(v-.16)*2;
        c.setXYZ(i,t*1.03,t*.97,t);
      } else if(gravel){
        c.setXYZ(i,r*8.5,v*6,b*4.2);
      } else {
        // Warm green groundcover. Dark rock faces lie below the verge.
        const grassy=v>r*1.13;
        c.setXYZ(i,grassy ? .82+v:.9+r,grassy ? .84+v:v*.8+.33,grassy?1.15:.8+b);
      }
    }
    c.needsUpdate=true;
    mesh.material.map=tex;
    mesh.material.needsUpdate=true;
  });
  return mesh;
}

export function canopy(index,dusk) {
  const pine=index!==1;
  let geometry;
  if(pine) {
    // Three tiers with drooping branch tips and a tapered leader.
    geometry=new T.LatheGeometry([[0,-3.6],[3.6,-3.45],[2.25,-1.5],[3.15,-1.7],
      [1.68,.25],[2.55,.1],[1.17,2.12],[1.71,1.91],[.01,5]].map(([x,y])=>new T.Vector2(x,y)),12);
    geometry=geometry.toNonIndexed();
  } else geometry=new T.IcosahedronGeometry(3.55,1);
  const p=geometry.attributes.position,colors=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=p.getY(i);
    const a=Math.atan2(z,x),s=.94+.1*Math.cos(a*6)+.04*Math.sin(3*a+y);
    p.setXYZ(i,x*s,y+(pine ? .33:.5)*Math.cos(a*6)*s,z*s);
    const tint=new T.Color(dusk?0x492765:0x104e51).lerp(
      new T.Color(dusk?0xff85a6:index===2?0xffcf56:0xcbe447),Math.max(.02,Math.min(1,(y+3.95)*.105+.12*Math.sin(a*3+y))));
    colors.push(tint.r,tint.g,tint.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  return geometry;
}

const decals=new Map();
function graphic(id,w,h,paint){
  if(!decals.has(id)){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    paint(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);
    tex.anisotropy=4;
    tex.colorSpace=T.SRGBColorSpace;
    decals.set(id,tex);
  }
  return decals.get(id);
}

export function banner(gate,width,track) {
  const board=graphic(track.id,1536,168,(ctx,w,h)=>{
    const ink='#101c43',accent=track.theme==='dusk'?'#ffa0c9':track.theme==='noon'?'#ffe17c':'#67e4ef';
    ctx.fillStyle=ink;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=accent;ctx.lineWidth=10;ctx.strokeRect(5,5,w-10,h-10);
    ctx.fillStyle='#fff8de';
    for(let j=0;j<4;j++)for(let k=0;k<8;k++)if((k+j)%2===0){
      ctx.fillRect(14+k*35,14+j*35,35,35);
      ctx.fillRect(w-14-(k+1)*35,14+j*35,35,35);
    }
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='italic 1000 105px Bungee, Arial Black, sans-serif';
    ctx.fillText(track.name.toUpperCase(),w/2,h*.54,w*.55);
  });
  const mat=new T.MeshBasicMaterial({map:board});
  const face=new T.Mesh(new T.PlaneGeometry(2*width+2.6,2.65),mat);
  // A local -Z front lets the checkerboard read left to right from the grid.
  face.rotation.y=Math.PI;
  face.position.set(0,8.35,-.58);
  gate.add(face);
  const bars=new T.InstancedMesh(new T.BoxGeometry(1.33,.45,1.32),
    new T.MeshBasicMaterial({color:0xffd459}),12);
  for(let s=0;s<2;s++)for(let j=0;j<6;j++){
    bars.setMatrixAt(j+6*s,new T.Matrix4().makeTranslation((s?1:-1)*(width+1.7),1+j*1.25,0));
  }
  gate.add(bars);
}

function signage(direction) {
  const id=direction?'right':'left';
  const map=graphic(id,512,160,(ctx,w,h)=>{
    ctx.fillStyle='#11234c';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#fff4c4';
    ctx.fillRect(0,0,w,9);ctx.fillRect(0,h-9,w,9);
    if(!direction){ctx.translate(w,0);ctx.scale(-1,1);}
    for(let i=0;i<4;i++){
      const x=24+i*119;
      ctx.fillStyle='#ffc442';
      ctx.beginPath();ctx.moveTo(x,18);ctx.lineTo(x+60,18);ctx.lineTo(x+113,80);
      ctx.lineTo(x+60,142);ctx.lineTo(x,142);ctx.lineTo(x+50,80);ctx.fill();
    }
  });
  return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}

export function festival(track,info) {
  const group=new T.Group(),n=track.count;
  const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),scale=new T.Vector3(1,1,1);
  const axis=new T.Vector3(0,1,0);
  const bends=[[],[]],posts=[],flags=[];
  const forward=Math.max(4,Math.floor(n*23/track.length));
  let last=-100,previous=-60;
  for(let i=0;i<n;i++){
    const s=track.s[i],next=(i+forward)%n;
    const bend=track.tx[next]*track.rx[i]+track.tz[next]*track.rz[i];
    const hard=Math.abs(bend)>.19 && s-last>27 && Math.min(s,track.length-s)>21;
    const pennant=!hard && s-previous>35 && Math.min(s,track.length-s)>9;
    if(!(hard||pennant))continue;
    if(hard)last=s;
    previous=s;
    for(const side of [-1,1]){
      if(hard && side===Math.sign(bend))continue;
      const d=side*(track.halfWidth[i]+(hard?5.4:6.8));
      const x=track.px[i]+d*track.rx[i],y=track.py[i]+d*track.ry[i],z=track.pz[i]+d*track.rz[i];
      // Tilt the viewing plane toward the oncoming driver. Front faces
      // point against the tangent; a positive dot with right is a right turn.
      q.setFromAxisAngle(axis,Math.atan2(-track.tx[i],-track.tz[i])+side*.52);
      p.set(x,y+(hard?2.72:4.3),z);
      scale.set(1,1,1);
      if(hard)bends[bend>0?1:0].push(m.compose(p,q,scale).clone());
      else flags.push(m.compose(p,q,scale).clone());
      p.y=y+(hard?1.18:2.28);
      scale.y=hard?3.8:6.4;
      posts.push(m.compose(p,q,scale).clone());
    }
  }
  function instances(geometry,material,matrices) {
    if(!matrices.length)return;
    const o=new T.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((t,i)=>o.setMatrixAt(i,t));
    group.add(o);
    return o;
  }
  for(const side of [0,1])instances(new T.PlaneGeometry(6.8,2.13),signage(side),bends[side]);
  instances(new T.CylinderGeometry(.105,.145,1,6),new T.MeshLambertMaterial({color:0x313551}),posts);
  const flag=graphic('flag-'+track.theme,144,352,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#'+info.theme.accent.toString(16).padStart(6,'0'));
    grad.addColorStop(1,'#'+info.theme.trim.toString(16).padStart(6,'0'));
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#172653';
    for(let j=0;j<3;j++)for(let i=0;i<6;i++)
      if((i+j)%2)ctx.fillRect(i*24,h-24*(j+1),24,24);
    ctx.translate(72,143);ctx.rotate(-Math.PI/2);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='1000 60px Bungee, Arial Black, sans-serif';
    ctx.fillText('ZC',0,0);
    ctx.strokeStyle='#fffaf0';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(75,-36);ctx.lineTo(101,0);ctx.lineTo(75,36);ctx.stroke();
  });
  const sail=new T.PlaneGeometry(1.65,4.2,3,6);
  const a=sail.attributes.position;
  for(let i=0;i<a.count;i++){
    const y=a.getY(i),x=a.getX(i);
    a.setXYZ(i,x+.86,y-.2*x,.24*Math.sin(x*3+y*1.1));
  }
  instances(sail,new T.MeshBasicMaterial({map:flag,side:T.DoubleSide}),flags);
  group.name='marshals';
  return group;
}
