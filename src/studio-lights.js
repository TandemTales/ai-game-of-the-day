import * as T from 'three';

export function lighting({ambient,disks}){
  // Radiance and solid angle of the area lights in the Blender studio,
  // reducing ground bounce where the rigs would block it. Blender's Z is up.
  const w=256,h=128,data=new Float32Array(w*h*4);
  const lights=disks.map(([x,y,z,power,ink])=>{
    const normal=new T.Vector3(x,z,-y);
    const edge=1/Math.sqrt(1+(.33/normal.length())**2);
    const colour=new T.Color(ink).multiplyScalar(power/(4.1*(Math.PI*.33)**2));
    return {normal:normal.normalize(),edge,colour};
  });
  const direction=new T.Vector3(),rgb=new T.Color();
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=((i+.5)/w-.5)*2*Math.PI,b=((j+.5)/h-.5)*Math.PI;
    direction.set(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));
    rgb.setRGB(...ambient);
    for(const light of lights)if(light.normal.dot(direction)>=light.edge)rgb.add(light.colour);
    data.set([rgb.r,rgb.g,rgb.b,1],(j*w+i)*4);
  }
  const texture=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  texture.mapping=T.EquirectangularReflectionMapping;
  texture.needsUpdate=true;
  return texture;
}
