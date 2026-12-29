import * as T from 'three';

// The rules engine describes levels in drawing units. A step moves the
// projected center by 0.55 half-tiles at a camera elevation of 30 degrees.
export const rise = .55 / Math.sqrt(1.5);

const palette = {
  Switchyard:          [0x34728a, 0x75edff, 0xffbd62, 0x80a9b3],
  'Vertical Market':   [0x684559, 0xff8272, 0xffca6c, 0xa5b791],
  Floodworks:          [0x236961, 0x76ffbd, 0xffc761, 0x90bebe],
  'Glass Archive':     [0x554279, 0xd7a9ff, 0xffd486, 0x9f9ccc],
  'Broadcast Citadel': [0x434c62, 0xff5b54, 0xffbc60, 0x92a6c6]
};
const ink = 0x132135, vent = 0x213143, bronze = 0xa6673d, copper = 0xd88c50;
const gloss = new T.MeshStandardMaterial({metalness:.34,roughness:.43});
const shine = new T.MeshBasicMaterial({toneMapped:false});
const cube = new T.BoxGeometry(1,1,1);
const cylinder = new T.CylinderGeometry(.5,.5,1,12);
const globe = new T.SphereGeometry(.5,10,7);
const pyramid = new T.CylinderGeometry(.07,.5,1,4);
const bevel = new T.Shape();
bevel.moveTo(-.44,-.49);
for (const point of [[.44,-.49],[.49,-.44],[.49,.44],[.44,.49],[-.44,.49],[-.49,.44],[-.49,-.44]])
  bevel.lineTo(...point);
bevel.closePath();
const panel = new T.ExtrudeGeometry(bevel,{
  bevelEnabled:true,depth:.82,bevelSegments:1,bevelThickness:.09,bevelSize:.01
}).center().rotateX(-Math.PI/2);
const plate=panel.clone();
const {position,uv,normal}=plate.attributes;
for(let i=0;i<uv.count;i++){
  uv.setXY(i,position.getX(i)+.5,Math.abs(normal.getY(i))>.65?.5-position.getZ(i):.5+position.getY(i));
}
const alloy=new T.MeshStandardMaterial({metalness:.29,roughness:.49});
export async function surfaces() {
  const texture=await new T.TextureLoader().loadAsync('./assets/art/deck.webp');
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  alloy.map=texture;
  alloy.bumpMap=texture;
  alloy.bumpScale=.036;
  alloy.needsUpdate=true;
}
const matrix = new T.Object3D();

export function district(s,L) {
  const [enamel,neon,bulb,steel] = palette[s.district];
  const archive=s.district==='Glass Archive', market=s.district==='Vertical Market';
  const citadel=s.district==='Broadcast Citadel', water=s.district==='Floodworks';
  const lastX=s.width-1,lastY=s.height-1;
  const batches = new Map(), halos = [], locators = [];

  // Instances share one mesh per finish and primitive. Never add a light per
  // window or issue a draw call per tile. The skyline is static until a
  // circuit changes, a gate retracts, or a platform moves.
  function add(shape,lit,x,y,h,w,d,z,color,rx=0,ry=0,rz=0) {
    if (!batches.has(shape)) batches.set(shape,[[],[]]);
    matrix.position.set(x,h,y);
    matrix.rotation.set(rx,ry,rz);
    matrix.scale.set(w,z,d);
    matrix.updateMatrix();
    batches.get(shape)[+lit].push([matrix.matrix.clone(),color]);
  }
  const cubeAt=(...a)=>add(cube,false,...a);
  const tile=(...a)=>add(panel,false,...a);
  const light=(...a)=>add(cube,true,...a);
  const tube=(...a)=>add(cylinder,false,...a);
  const disk=(...a)=>add(cylinder,true,...a);
  function glow(x,y,h,color,r) {halos.push({x,y,h,color,r});}
  function foot(x,y,h,rx,ry,angle=0) {
    // Pools of contact darkness just under each prop.
    tube(x,y,h+.009,rx,ry,.014,ink,0,angle);
  }
  function beacon(x,y,h,color=bulb,r=.11) {
    tube(x,y,h+.07,r*1.48,r*1.48,.14,bronze);
    disk(x,y,h+.17,r,r,.14,color);
    tube(x,y,h+.25,r*1.29,r*1.29,.043,copper);
    glow(x,y,h+.19,color,.62);
  }
  function bracket(x,y,h,dx,dy) {
    // Protect the open cutaway edges with brass corner strips and grilles.
    const ax=(w,d)=>dx?[d,w]:[w,d];
    cubeAt(x+.505*dx,y+.505*dy,h-.185,...ax(.99,.075),.12,enamel);
    cubeAt(x+.534*dx,y+.534*dy,h-.128,...ax(.935,.05),.029,copper);
    cubeAt(x+.5*dx,y+.5*dy,h-.642,...ax(1,.05),.13,vent);
    cubeAt(x+.536*dx,y+.536*dy,h-.49,...ax(.88,.05),.3,ink);
    const k=dx?y:x;
    for (const p of [-.425,.425]) {
      cubeAt(x+dx*.55+dy*p,y+dy*.55+dx*p,h-.409,...ax(.09,.09),.57,steel);
    }
    if (k%3===0) {
      light(x+dx*.57,y+dy*.57,h-.43,...ax(.64,.04),.067,neon);
      glow(x+dx*.56,y+dy*.56,h-.43,neon,.42);
    } else {
      for (const p of [-.27,-.09,.09,.27])
        light(x+dx*.569+dy*p,y+dy*.569+dx*p,h-.44,...ax(.10,.032),.164,k%4===1?bulb:0x467385);
    }
    if (k%4===2) {
      cubeAt(x+dx*.56,y+dy*.56,h-.72,...ax(.52,.145),.59,vent);
      light(x+dx*.64,y+dy*.64,h-.74,...ax(.25,.015),.043,bulb);
    }
  }
  function wall(x,y,h) {
    const fore=x===lastX||y===lastY, back=x===0||y===0;
    const outer=fore||back, k=back?(x||y):x+y;
    const height=fore?.177:back?.45:(x===8?.599:.47);
    const top=h+height;
    tile(x,y,h+height*.5,.98,.98,height,back?vent:enamel);
    tile(x,y,top-.035,.98,.98,.07,steel);
    cubeAt(x,y,top+.008,.78,.78,.04,ink);
    tile(x,y,top+.035,.7,.7,.05,outer?enamel:steel);
    if (!fore) {
      cubeAt(x+.501,y,h+height*.39,.022,.8,height*.32,ink);
      cubeAt(x,y+.501,h+height*.39,.8,.022,height*.32,ink);
      light(x+.522,y,h+height*.44,.021,.36,.048,neon);
      light(x,y+.522,h+height*.44,.36,.021,.048,neon);
    }
    if (!outer) {
      for (let i=-1;i<=1;i++) cubeAt(x+.155*i,y,top+.064,.088,.55,.021,vent);
      if (archive) {
        for (let i=0;i<5;i++) cubeAt(x-.34+i*.17,y+.48,h+.24,.145,.055,.31,
          [0xb76c4d,0x483763,0x986941,0x6d465e,0x597896][i]);
      }
      if (market && (x+y)%4===0) {
        for (let i=-2;i<=2;i++) cubeAt(x+.18*i,y,top+.073,.18,1,.05,i%2?0xba4751:0xe7b787,.12);
      }
      return;
    }
    if (fore) {
      if (x===lastX) bracket(x,y,h,1,0);
      if (y===lastY) bracket(x,y,h,0,1);
      if ((x===lastX?y:x)%3===1) {
        disk(x,y,top+.065,.19,.19,.027,bulb);
        glow(x,y,top+.09,bulb,.32);
      }
      return;
    }
    const side=x===0;
    if (k%4===0) {
      const z=top+(k%8?1.02:1.45);
      tile(x,y,top+.31,.53,.53,.57,vent);
      for (const n of [-1,1]) {
        cubeAt(x+n*.278,y,top+.31,.041,.56,.57,bronze);
        light(x+n*.149,y+.278,top+.32,.064,.023,.39,bulb);
      }
      tile(x,y,top+.599,.68,.68,.105,steel);
      if (market) {
        tube(x,y,top+.99,.081,.081,.79,bronze);
        add(globe,true,x,y,top+1.12,.39,.39,.51,neon);
        for (const a of [-1,1])tube(x,y,top+1.12+a*.22,.24,.24,.057,ink);
        glow(x,y,top+1.2,neon,.84);
      } else if (archive) {
        tile(x,y,top+.95,.42,.42,.68,enamel);
        for (const d of [-.12,0,.12]) light(x+d,y+.216,top+.95,.063,.046,.52,neon);
        add(pyramid,false,x,y,top+1.46,.86,.86,.55,bronze);
        glow(x,y,top+.95,neon,.63);
      } else {
        tube(x,y,(z+top+.53)*.5,.25,.25,z-top-.53,enamel);
        for (const off of [.05,.19,.33]) tube(x,y,z-off,.32,.32,.072,copper);
        if (citadel) {
          tube(x,y,z+.32,.067,.067,.72,steel);
          for (let i=0;i<3;i++)cubeAt(x,y,z+.35+i*.14,.6-i*.11,.04,.045,steel);
        }
        beacon(x,y,z+(citadel?.67:0),neon,.176);
      }
    } else {
      for (const off of [-.18,.18]) {
        tube(x+(side?off:0),y+(side?0:off),top+.13,.167,.167,1,water?copper:bronze,
          side?Math.PI/2:0,0,side?0:Math.PI/2);
      }
      if (k%2===0) beacon(x,y,top+.19,bulb,.126);
    }
  }

  function barricade(x,y,h) {
    const medical=s.defense&&y===5&&(x===8||x===12);
    // Traversable cover runs round the near edges of the cell.
    for (let i=0;i<2;i++) {
      const cx=x+.38*i,cy=y+.38*(1-i);
      const ax=(w,d)=>i?[d,w]:[w,d];
      cubeAt(cx,cy,h+.13,...ax(.925,.172),.26,vent);
      cubeAt(cx,cy,h+.283,...ax(.944,.215),.088,medical?0xc5d6c3:steel);
      for(const a of [-.333,.333]) cubeAt(cx+(1-i)*a,cy+i*a,h+.176,...ax(.093,.208),.299,bronze);
      light(cx+.094*i,cy+.094*(1-i),h+.16,...ax(.46,.01),.058,medical?0xa1ffe6:0xefe2ad);
    }
    if(medical) {
      cubeAt(x,y,h+.018,.2,.5,.02,0xddfff3);
      cubeAt(x,y,h+.018,.5,.2,.02,0xddfff3);
    }
  }
  function gate(x,y,h) {
    const open=L.doorOpen(s,x,y);
    const side=L.tile(s,x,y-1)==='#'||L.tile(s,x,y+1)==='#';
    const ax=(w,d)=>side?[d,w]:[w,d];
    const lamp=open?0x7bffd4:0xffb554;
    for(const n of [-1,1]) {
      const cx=x+(side?0:n*.435),cy=y+(side?n*.435:0);
      cubeAt(cx,cy,h+.41,...ax(.131,.35),.821,steel);
      cubeAt(cx,cy,h+.76,...ax(.153,.38),.094,bronze);
      light(cx+(side?.179:0),cy+(side?0:.179),h+.39,...ax(.065,.04),.49,lamp);
      glow(cx,cy,h+.71,lamp,.34);
    }
    if (open) {
      cubeAt(x,y,h+.014,...ax(.91,.55),.018,enamel);
      light(x,y,h+.033,...ax(.85,.095),.021,lamp);
    } else {
      for(let j=0;j<6;j++)cubeAt(x,y,h+.064+.119*j,...ax(.83,.23),.108,j%2?bronze:copper);
      cubeAt(x,y,h+.433,...ax(.36,.299),.269,ink);
      light(x,y,h+.434,...ax(.231,.311),.13,lamp);
      glow(x,y,h+.434,lamp,.52);
    }
  }
  function consoleAt(x,y,z,on,locked) {
    const h=z*rise;
    const lamp=locked?0xff6a4a:on?0x68ffd4:0xffc255;
    foot(x,y,h,.95,.95);
    tube(x,y,h+.084,.786,.786,.151,ink);
    disk(x,y,h+.166,.753,.753,.037,lamp);
    tube(x,y,h+.24,.65,.65,.136,bronze);
    for(let i=0;i<6;i++){
      const t=i*Math.PI/3;
      tube(x+.253*Math.cos(t),y+.253*Math.sin(t),h+.316,.093,.093,.169,steel);
    }
    tube(x,y,h+.39,.487,.487,.199,enamel);
    disk(x,y,h+.51,.417,.417,.134,lamp);
    tube(x,y,h+.585,.475,.475,.051,bronze);
    disk(x,y,h+.618,.341,.341,.02,lamp);
    glow(x,y,h+.535,lamp,.965);
    locators.push({x,y,z,lamp,type:'hack',done:on});
  }
  function equipment(x,y,h,t,z) {
    if(t==='c')barricade(x,y,h);
    if(t==='d')gate(x,y,h);
    if(t==='e'){
      const c=0x7deed0;
      for (const k of [-1,1])light(x+k*.42,y,h+.009,.035,.8,.017,c);
      if(L.tile(s,x-1,y)!=='e' || L.tile(s,x+1,y)!=='e')glow(x,y,h+.09,c,.83);
    }
    if(x===s.turret.x&&y===s.turret.y) {
      const lamp=L.turretAllied(s)?0x7bfacd:0xff5a51;
      foot(x,y,h,.975,.975);
      tube(x,y,h+.083,.786,.786,.153,ink);
      tube(x,y,h+.21,.63,.63,.167,bronze);
      disk(x,y,h+.294,.605,.605,.044,lamp);
      tile(x,y,h+.505,.563,.623,.392,enamel);
      for(const dy of [-.166,.166]){
        tube(x+.347,y+dy,h+.54,.122,.122,.73,steel,0,0,Math.PI/2);
        tube(x+.663,y+dy,h+.54,.165,.165,.099,ink,0,0,Math.PI/2);
        disk(x+.712,y+dy,h+.54,.104,.104,.03,lamp,0,0,Math.PI/2);
      }
      light(x,y+.313,h+.52,.343,.034,.101,lamp);
      glow(x,y,h+.525,lamp,.796);
    }
    if(t==='r'&&!s.rescued) {
      foot(x,y,h,.953,.953);
      tile(x,y,h+.062,.736,.736,.119,steel);
      for(const a of [-.29,.29])for (const b of [-.29,.29]){
        tube(x+a,y+b,h+.4,.061,.061,.693,bronze);
        disk(x+a,y+b,h+.732,.079,.079,.061,bulb);
      }
      tile(x,y,h+.729,.63,.63,.033,enamel);
      light(x,y,h+.757,.349,.092,.034,bulb);
      light(x,y,h+.757,.092,.349,.034,bulb);
      tube(x,y,h+.345,.298,.298,.434,bulb);
      add(globe,false,x,y,h+.391,.31,.31,.324,copper);
      glow(x,y,h+.553,bulb,.89);
      locators.push({x,y,z,lamp:bulb,type:'rescue'});
    }
  }

  function cell(x,y,z,t,floor,shaft,platform) {
    const h=z*rise,k=(x*37+y*23+11)%19;
    if(shaft&&!platform) {
      cubeAt(x,y,-.348,.981,.981,.199,ink);
      return;
    }
    cubeAt(x,y,(h-.761)*.5,1,1,h+.592,vent);
    // Painted steel panels pick up a warm rim near power, cool bounce
    // from the street-facing edges and contact darkening below bulkheads.
    const tint=new T.Color(floor).multiplyScalar(3.77+Math.cos(x*.6+y*.86)*.52);
    if (x>0&&y>0&&x<lastX&&y<lastY) {
      let shade=1;
      if(L.tile(s,x-1,y)==='#'||L.tile(s,x,y-1)==='#')shade*=.69;
      if(L.tile(s,x+1,y)==='#'||L.tile(s,x,y+1)==='#')shade*=.84;
      if (L.tile(s,x,y)==='n') tint.lerp(new T.Color(0xe7a25d),.55);
      tint.multiplyScalar(shade);
    }
    add(plate,false,x,y,h-.099,.97,.97,.197,tint);
    if(t==='#')return wall(x,y,h);
    if (t==='s'||t==='w'||platform) return;
    if(k%5===0&&t==='.') {
      for(let j=-1;j<=1;j++)cubeAt(x-.23,y+j*.104,h+.004,.289,.044,.012,vent);
    } else if(k%3===1) {
      cubeAt(x,y-.395,h+.004,.873,.024,.009,enamel);
      for(const a of [-1,1])cubeAt(x+a*.395,y+.374,h+.006,.068,.048,.014,steel);
    }
    equipment(x,y,h,t,z);
  }
  function finish() {
    const group=new T.Group();
    for (const [shape,parts] of batches) {
      parts.forEach((data,i)=>{
        if(!data.length)return;
        const mesh=new T.InstancedMesh(shape,i?shine:shape===plate?alloy:gloss,data.length);
        mesh.castShadow=shape!==plate&&!i;
        mesh.receiveShadow=!i;
        for(let j=0;j<data.length;j++){
          mesh.setMatrixAt(j,data[j][0]);
          mesh.setColorAt(j,new T.Color(data[j][1]));
        }
        group.add(mesh);
      });
    }
    batches.clear();
    return group;
  }
  return {cell,consoleAt,finish,halos,locators};
}
