// Camera, coloring and timing match tools/blender/lanterns{,_cells}.py.
const sculptures=(()=>{
  const cells={kitsune:[816,112,4],gate:[448,100,6],comet:[128,128,8],stone:[376,216,5]};
  const gallery={kitsune:[.36,.31,1596],gate:[.31,.31,1540],comet:[.29,.29,467],stone:[.42,.37,768]};
  const exposure=-.87;
  const pass={value:0};
  const lamp={
    'Lit Lightbox':[.53,'005a31'],'Lit Illuminated edge':[2.6,'00fa66'],
    'Lit Filament':[3.1,'65ffc2'],'Lit Braid':[.91,'00854d'],'Lit Dusk':[.83,'106438']
  };
  // Blender's EASE ramp samples the view angle at the surface of the
  // sphere. Keep the bright core centered as the belt and crest spin.
  function linear(hex){
    return 'vec3('+hex.match(/../g).map(x=>{
      const a=parseInt(x,16)/255;
      return (a<=.04045?a/12.92:((a+.055)/1.055)**2.4).toFixed(6);
    }).join(',')+')';
  }
  const chart=[[0,'fffed3'],[.027,'ffcb1e'],[.12,'ff7308'],[.21,'f54a03'],[.252,'ff5403'],
    [.27,'fc4c07'],[.37,'ce3905'],[.48,'aa1c03'],[.6,'840e07'],[.79,'e12a03'],
    [.816,'fc4304'],[.886,'fec017'],[1,'fff6b9']];
  const solar='float t=1.0-abs(normal.z);vec3 core='+linear(chart[0][1])+';'+
    chart.slice(1).map(([x,c],i)=>'core=mix(core,'+linear(c)+',smoothstep('+
      chart[i][0].toFixed(3)+','+x.toFixed(3)+',t));').join('')+'diffuseColor.rgb=core;';
  const prism=`
    float r=diffuseColor.r,g=diffuseColor.g,b=diffuseColor.b;
    if(tone==1) diffuseColor.rgb=vec3(g+.1*b,r,.52*b+.28*r+.2*g);
    if(tone==2) diffuseColor.rgb=vec3(.92*b+.28*g,r+.31*g+.066*b,r);
    if(tone==3) diffuseColor.rgb=vec3(.51*g+.046*b+.49*r,.92*r+.047*g,.88*b+.29*g);
    if(tone==4) diffuseColor.rgb=vec3(r,1.12*g,.52*b+.33*r+.08*g);
  `;
  const paper=`
    if(tone==1) {
      vec3 c=diffuseColor.rgb;
      diffuseColor.rgb=vec3(c.g*1.46,.55*c.r+.97*c.g,.078*c.r+.495*c.g);
    }
  `;
  function enamel(o){
    if(!o.isMesh)return;
    o.frustumCulled=false;
    for(const m of [].concat(o.material)){
      const key=m.name;
      const glow=lamp[key]?.[0]??{
        'Lit Paper':2.52,'Luminous glass':2.58,'Lit Prism':1.425,'Lit Amethyst':.78,
        'Edge':.39,'Solar':1.79,'Cloisonné':.18,'Enamel':.21
      }[key];
      if(!glow)continue;
      m.customProgramCacheKey=()=>key;
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity=glow*2**exposure;
      const pigment=key==='Solar'?solar:key==='Lit Prism'?prism:key==='Lit Paper'?paper:
        lamp[key]?'if(tone==1) diffuseColor.rgb='+linear(lamp[key][1])+';':'';
      m.onBeforeCompile=shader=>{
        shader.uniforms.tone=pass;
        const include='#include <emissivemap_fragment>';
        shader.fragmentShader='uniform int tone;\n'+shader.fragmentShader.replace(include,
          include+'\n{'+pigment+'totalEmissiveRadiance*=diffuseColor.rgb;}');
      };
    }
  }
  function view(name,kind,i,angle){
    let [yaw,pitch,span]=gallery[name];
    if(kind==='spin')return [1,angle,pitch,span,0];
    let frame=1+i;
    if(kind==='motion'){
      if(name==='kitsune'){
        frame=i<12?1+4*i:i<24?49+2*(i-12):i<36?73+4*(i-24):i<42?121+2*(i-36):73-2*(i-42);
        const u=Math.max(0,Math.min(1,(frame-61)/12));
        span+=760*u*u*(3-2*u);
      }
      if(name==='gate')frame=1+2*i;
      if(name==='stone'){
        frame=i<24?1+2*i:49+i-24;
        span+=573*Math.sin(Math.max(0,1-Math.abs(frame-61)/12)*Math.PI/2);
      }
      return [frame,yaw,pitch,span,0];
    }
    const [w,h]=cells[name];
    if(name==='comet')return [frame,0,.05,467,0,w,h];
    if(name==='stone')return [49+i%13,0,.078,1352,0,w,h,Math.floor(i/13)];
    if(name==='gate')return [1+2*i,0,.044,1540,0,w,h];
    frame=i<16?1+i*3:i<28?49+2*(i-16):i<44?73+3*(i-28):121+2*(i-44);
    return [frame,0,.054,2336,0,w,h];
  }
  // Slow or interrupted model downloads must never hide the collision
  // surface. The loading silhouettes have the same footprint as a pose.
  function placeholder(c,name,i,x,y,w){
    const tone=['#10e4ff','#fa23b7','#ff993d','#bb6bff','#0ce9bd'];
    c.save();c.translate(x,y);
    c.lineWidth=1.8;c.strokeStyle='#fbebd4';
    if(name==='comet'){
      c.fillStyle='#ff9a17';c.beginPath();c.arc(0,0,w*.429,0,Math.PI*2);
    }else{
      let h;
      if(name==='kitsune'){
        w*=1464/2336;
        h=w*.14;
        const t=Math.max(0,Math.min(1,(i-22)/6));
        w*=1+.5*t*t*(3-2*t);
        c.fillStyle='#ff60b9';c.strokeStyle='#7dffff';
      }else if(name==='gate'){
        w*=1411/1540;h=w*.17;
        c.fillStyle=i<24?'#88112f':'#007554';
      }else{
        w*=680/1352;h=w*.26;
        c.fillStyle=tone[Math.floor(i/13)];
      }
      c.beginPath();c.roundRect(-w*.5,-h*.5,w,h,h*.2);
    }
    c.fill();c.stroke();c.restore();
  }
  return turntable({
    roster:['kitsune','comet','stone','gate'],prefix:'',folder:'collection',motionFrames:48,rate:.016,
    exposure,cells,view,enamel,placeholder,columns:name=>cells[name][2],heading:name=>gallery[name][0],
    beforeFrame(name,frame,variant){pass.value=name==='gate'?Number(frame>=50):variant;},
    environment:{ambient:[.182,.09,.236],disks:[
      [-.76,-.54,1.4,69,0xffe9de],[.93,-.68,.86,35,0xffd3ca],
      [.16,-1.21,.24,12,0xffebdd],[.66,.89,1.45,115,0xff8bbd],
      [-1,.4,.49,46,0x6856ff],[.11,.26,1.47,28,0x85deff],
      [-.91,-.56,.19,31,0xff8dde],[1.04,-.39,.33,27,0xbbffff],
      [-.14,-.7,-.94,19,0xed96b7],[.31,1.24,-.18,44,0xffe2cd]
    ]}
  });
})();
