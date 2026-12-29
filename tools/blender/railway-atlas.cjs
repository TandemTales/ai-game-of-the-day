// Film and turntable exports. Run after railway_cells.py.
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const name=process.argv[2];
const source=path.join(root,'.wrangler/cells',name);
const dest=path.join(root,'rattletrap-express/assets/art');
fs.mkdirSync(dest,{recursive:true});

async function check(file,w,h) {
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==w||info.height!==h)throw Error('Wrong frame size in '+file);
  let solid=0;
  for(let i=3,y=0;y<h;++y) for(let x=0;x<w;++x,i+=4) {
    if(data[i]<10)continue;
    solid++;
    if(Math.min(x,w-1-x,y,h-1-y)<2)throw Error('Clipped frame '+file+' at '+x+', '+y);
  }
  if(solid<w*h*.068)throw Error('Empty frame '+file);
  return file;
}

async function pack(tag,key,first,count,width,height,columns) {
  const frames=[];
  for(let i=0;i<count;i++) {
    const file=path.join(source,tag+'-'+(first+i)+'.png');
    const input=await check(file,width,height);
    frames.push({input,left:i%columns*width,top:Math.floor(i/columns)*height});
  }
  const info=await sharp({create:{width:width*columns,height:height*Math.ceil(count/columns),
    channels:4,background:'#00000000'}}).composite(frames)
    .webp({quality:91,alphaQuality:94,smartSubsample:true,effort:5})
    .toFile(path.join(dest,key+'.webp'));
  console.log(key,count,info.size);
}


async function portrait(width,height) {
  const file=await check(path.join(source,'portrait.png'),width,height);
  await sharp(file).webp({quality:96,alphaQuality:97,smartSubsample:true})
    .toFile(path.join(dest,name+'hero.webp'));
}

async function film() {
  if(process.argv.includes('--close')){
    // One sheet per action, divided again for studies with many
    // frames. Stay within 4096 px on either axis on mobile GPUs.
    const config={
      pip:[[1,26,50,67,96,109,126,142,158,191],632,584,6],
      roller:[[1,50,91],448,448,7],
      engine:[[1,37],768,480,5]
    };
    const [marks,width,height,cols]=config[name];
    for(let i=1;i<marks.length;i++){
      const start=marks[i-1],n=marks[i]-start;
      const columns=name==='pip'&&n<=25?5:cols;
      await pack('full',name+'full'+start,start,n,width,height,columns);
    }
    return;
  }
  if(name==='pip'){
    await portrait(980,850);
    await pack('pose','pipmotion',1,190,256,240,16);
    await pack('turn','pipturn',0,36,384,324,6);
  }else if(name==='roller'){
    await portrait(800,800);
    await pack('pose','rollermotion',1,90,192,192,10);
    await pack('turn','rollerturn',0,36,336,336,6);
  }else if(name==='engine'){
    await portrait(1170,740);
    await pack('pose','enginemotion',1,36,468,220,6);
    await pack('turn','engineturn',0,36,492,292,6);
  }else throw Error('Choose pip, roller or engine');
}
film().catch(error=>{console.error(error);process.exitCode=1;});
