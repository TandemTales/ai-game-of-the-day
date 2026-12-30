// Cameras and lights correspond to tools/blender/starforge_cells.py.
const sculptures=turntable({
  roster:['striker','brood','bomber','lance','weaver','crown','lancer','oracle','empress'],
  folder:'fleet',base:'assets/',prefix:'',
  exposure:-.82,rate:.012,motionFrames:36,
  environment:{ambient:[.095,.101,.134],disks:[
    [-.63,-.62,1.476,68,0xffeacc],[.93,-.61,.89,33,0xffe1c2],
    [.07,-1.36,.18,13,0xffebdb],[.48,1.11,1.45,118,0xfff4db],
    [-1,.6,.71,38,0xb6caff],[.08,.38,1.47,27,0xfff8e4],
    [-.91,.49,.234,32,0xffd5ac],[1.12,.4,.29,40,0xebdeff],
    [-.16,-.6,-.84,9.4,0xffcda8],[.25,.97,-.48,16.7,0xffd99b]
  ]},
  heading:name=>name==='striker'?Math.PI-.54:.6,
  columns:()=>6,
  view(name,kind,i,angle){
    const span={brood:654,bomber:645,lance:556,weaver:695,striker:687}[name]||682;
    const combat={striker:566,weaver:567,brood:559,lance:544,bomber:542}[name]||582;
    const size=combat===582?286:name==='striker'?162:138;
    const yaw=name==='striker'?Math.PI-.54:.6;
    const pitch=name==='striker'?.89:.985;
    if(kind==='spin')return [1,angle,pitch,span,0];
    if(kind==='motion')return [1+i*2,yaw,pitch,span,0];
    return [1+i*2,0,1.561,combat,0,size];
  },
  enamel(o){
    if(!o.isMesh)return;
    o.frustumCulled=false;
    for(const m of [].concat(o.material)){
      const glow={'Luminous glass':1.54,Corona:1,Crystal:.7}[m.name];
      if(!glow)continue;
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity=glow;
      m.onBeforeCompile=shader=>{
        const include='#include <emissivemap_fragment>';
        shader.fragmentShader=shader.fragmentShader.replace(include,include+'\ntotalEmissiveRadiance*=diffuseColor.rgb;');
      };
    }
  }
});
