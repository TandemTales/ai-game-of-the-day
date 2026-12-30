// span, centre height, heading and pitch from privateer_cells.py
const lens={
  keep:[674,165,-.355,.399],
  gun:[658,205,-1.04,.225],
  skiff:[389,133,-1.096,.112],
  raider:[409,154,-1.096,.112],
  lion:[463,176,-1.096,.112],
  reaper:[512,198,-1.096,.112]
};
const sculptures=turntable({
  roster:Object.keys(lens),folder:'armory',prefix:'harbor-',
  exposure:-.716,rate:.012,heading:name=>lens[name][2],
  columns:name=>name==='gun'?9:name==='keep'?6:8,
  view(name,kind,i,angle){
    const [span,z,yaw,elev]=lens[name];
    if(kind==='spin')return [1,angle,elev,span,z];
    if(kind==='motion')return [1+i*2,yaw,elev,span,z];
    if(name==='gun')return [1,i*Math.PI/36,.896,688,z,162];
    if(name==='keep')return [1,0,.591,614,z,224];
    return [1+i%24*2,i<24?-1.199:1.199,.22,span,z,172];
  },
  enamel(o){
    if(!o.isMesh)return;
    o.frustumCulled=false;
    for(const m of [].concat(o.material)){
      if(m.name!=='Luminous glass')continue;
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity=.8;
      m.onBeforeCompile=shader=>{
        const include='#include <emissivemap_fragment>';
        shader.fragmentShader=shader.fragmentShader.replace(include,include+'\ntotalEmissiveRadiance*=diffuseColor.rgb;');
      };
    }
  }
});
