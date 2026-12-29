// Bake the low-cost combat path from the packed rigs, with the browser game's
// exact lighting, framing and camera. Run after pack.cjs with Playwright and sharp.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const sharp=require('sharp');
const base=path.resolve(__dirname,'../..');
const project=path.join(base,'emberfall-gauntlet');
const out=path.join(project,'assets/poses');
fs.mkdirSync(out,{recursive:true});

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ARCADE_BROWSER,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    page.on('pageerror',e=>console.error(e));
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      const contentType=url.pathname.endsWith('.js')?'text/javascript':'model/gltf-binary';
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:
        '<script type="importmap">{"imports":{"three":"/zephyr-circuit/assets/js/vendor/three.module.min.js"}}</script>'});
      const file=path.resolve(base,'.'+url.pathname);
      if(!file.startsWith(base+path.sep)||!fs.existsSync(file))return route.abort();
      return route.fulfill({contentType,path:file});
    });
    await page.goto('http://localhost/');
    await page.evaluate(async()=>{
      const T=await import('three');
      const {figure,lights,camera}=await import('/emberfall-gauntlet/cast.js');
      const {GLTFLoader}=await import('/src/vendor/three/loaders/GLTFLoader.js');
      const {cells,angles,span}=await import('/emberfall-gauntlet/poses.js');
      const loader=new GLTFLoader();
      const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,40);
      lights(scene,false);
      const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
      renderer.setClearColor(0,0);
      renderer.autoClear=false;
      const aspect=Math.SQRT1_2;
      window.bake=async(id,n)=>{
        const model=await loader.loadAsync('/emberfall-gauntlet/assets/models/'+id+'.glb');
        const f=figure(id,model);
        // Shadows, bounce and flight are kept live in the game.
        scene.add(f.rig);
        camera(cam,span(id),span(id),0,.278/aspect,0,Math.PI*.25,5);
        renderer.setSize(angles(id)*n,cells.length*n,false);
        renderer.clear();
        for(let j=0;j<cells.length;j++){
          f.pose(cells[j]);
          for(let i=0;i<angles(id);i++){
            const a=i*Math.PI*2/angles(id);
            f.rig.rotation.y=-Math.PI/2-Math.atan2(Math.sin(a)/aspect,Math.cos(a));
            renderer.setViewport(n*i,n*(cells.length-1-j),n,n);
            renderer.render(scene,cam);
          }
        }
        scene.remove(f.rig);
        f.rig.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();o.skeleton?.dispose();}});
        return renderer.domElement.toDataURL().split(',')[1];
      };
    });
    const files=process.argv.length>2?process.argv.slice(2):fs.readdirSync(path.join(project,'assets/models')).map(n=>n.split('.')[0]);
    for(const id of files){
      const size=['fighter','rogue','wizard'].includes(id)?196:['cinder','thorn','goat'].includes(id)?124:id==='cleaver'?168:242;
      const png=Buffer.from(await page.evaluate(([id,n])=>window.bake(id,n),[id,size]),'base64');
      const img=sharp(png);
      const {data,info}=await img.ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject:true});
      let overlap=0;
      for(let y=0,j=0;y<info.height;y++){
        for(let x=0;x<info.width;x++,j++){
          if(data[j]>64&&(!((x+1)%size)||!(x%size)||!(y%size)||!((y+1)%size)))overlap++;
        }
      }
      const result=await sharp(png).webp({quality:85,alphaQuality:89}).toFile(path.join(out,id+'.webp'));
      console.log(id,result.width,result.height,result.size,'boundary pixels',overlap);
      if(overlap)process.exitCode=1;
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
