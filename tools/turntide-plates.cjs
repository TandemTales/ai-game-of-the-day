// Render the same scene for file://, low-power browsers and context loss.
// With Playwright and sharp installed, serve the repo at BASE_URL then run
// node tools/turntide-plates.cjs [output-dir] [hole-number ...]
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const sharp=require('sharp');
const [, ,out='turntide-links/assets/art', ...ids]=process.argv;
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({
    executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']
  });
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('console',msg=>{
      if(msg.text().includes('GPU stall due to ReadPixels'))return;
      if(msg.type()==='error')errors.push(msg.text());
      if(msg.type()==='warning')console.log(msg.text().slice(0,321));
    });
    await page.route('**/assets/js/game.js',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.goto(process.env.BASE_URL+'/turntide-links/index.html');
    const count=await page.evaluate(async()=>{
      const T=await import('three');
      const {modelCourse,contours}=await import('./assets/js/terrain.js');
      const renderer=new T.WebGLRenderer({antialias:true});
      renderer.setSize(2160,1350);
      window.plate=id=>{
        const hole=TL.holes[id-1];
        const loops=contours(hole);
        const area=loops.reduce((sum,ring)=>sum+ring.reduce((area,[x,y],i)=>{
          const [u,v]=ring[(i+1)%ring.length];
          return area+.5*(x*v-u*y);
        },0),0);
        // Compare every cell before rounding the bevel at each corner.
        const mask=new Uint8Array(720*450);
        for(const ring of loops)for(let i=0;i<ring.length;i++){
          const [x,y]=ring[i],[u,v]=ring[(i+1)%ring.length];
          if(x!==u)continue;
          for(let j=Math.min(y,v);j<Math.max(y,v);j++)mask[j*720+x]^=1;
        }
        let pixels=0,inside=0;
        for(let y=.5;y<450;y++)for(let x=.5;x<720;x++){
          const covers=r=>x>=r.x&&y>=r.y&&x<r.x+r.w&&y<r.y+r.h;
          inside^=mask[Math.floor(y)*720+Math.floor(x)];
          const land=hole.land.some(covers)&&!hole.chutes?.some(covers);
          if(land!==!!inside)throw new Error('Boundary '+id+' at '+[x,y]);
          if(land)pixels++;
        }
        if(area!==pixels)throw new Error('Shoreline mismatch '+id+' '+area+' vs '+pixels);
        const start=performance.now();
        const course=modelCourse(hole);
        const built=performance.now();
        course.paint(renderer);
        const png=renderer.domElement.toDataURL().split(',')[1];
        const {triangles,calls}=renderer.info.render;
        course.dispose();
        return {png,area,triangles,calls,build:Math.round(built-start),frame:Math.round(performance.now()-built)};
      };
      return TL.holes.length;
    });
    for(const id of ids.length?ids.map(Number):Array.from({length:count},(_,i)=>i+1)){
      const {png,...stats}=await page.evaluate(id=>window.plate(id),id);
      if(errors.length)throw Error(errors.join('\n'));
      const info=await sharp(Buffer.from(png,'base64')).webp({quality:91,smartSubsample:true})
        .toFile(path.join(out,'course'+id+'.webp'));
      console.log(id,JSON.stringify(stats),info.size);
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
