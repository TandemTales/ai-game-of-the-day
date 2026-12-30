// Orthographic projections must match tools/blender/aurora_cells.py.
const sculptures=turntable({
  roster:['basic','slow','pierce','bug','runner','brute','armored','gate','core'],
  folder:'scouts',
  prefix:'aurora-',
  exposure:-.53,
  heading:()=>-.326,
  columns:name=>['bug','runner','brute','armored'].includes(name)?12:8,
  view(name,kind,i,angle){
    const gate=name==='core'||name==='gate';
    const tower=['basic','slow','pierce'].includes(name)||gate;
    const board=kind==='field',action=kind==='motion';
    const angles=[0,-1.367,Math.PI,1.367];
    const frame=board?(tower?1+i:26+i%24):action?(gate?1+2*i:(tower?25:26)+i):1;
    const yaw=board?(tower?-.168:angles[Math.floor(i/24)]):action?-.326:angle;
    return [frame,yaw,board?.598:.158,
      board?(gate?534:tower?493:492):(gate?492:tower?452:436),gate?139:tower?165:135,148];
  },
  enamel(o,name){
    if(!o.isMesh)return;
    o.frustumCulled=false;
    for(const m of [].concat(o.material)){
      const focus=m.name==='Quartz';
      const sun=focus&&name==='basic';
      if(!focus&&m.name!=='Luminous glass'&&m.name!=='Aperture')continue;
      // Cycles illuminates the painted quartz from within. In the merged
      // skins "Quartz" is the colour ramp, "Aperture" the one-sided spiral.
      m.emissive.setHex(0xffffff);
      m.emissiveIntensity=focus?({armored:1.57,core:.51,basic:.81,pierce:1.74,slow:1.76}[name]||.42):
        m.name==='Aperture'?.71:.42;
      m.customProgramCacheKey=()=>sun?'daystar':'gem';
      m.onBeforeCompile=shader=>{
        const body=sun?`
          vec3 n = normalize(normal);
          float flares = sin(16.3*n.x + 4.4*sin(7.5*n.y) + 3.5*n.z) *
            cos(18.2*n.y + 3.7*sin(8.*n.z) + 2.1*n.x);
          float f = .49+.38*flares+.12*n.y;
          totalEmissiveRadiance*=mix(vec3(1.,.18,.006),vec3(1.,1.,.265),f);
        `:'totalEmissiveRadiance*=diffuseColor.rgb;';
        shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n'+body);
      };
    }
  }
});
