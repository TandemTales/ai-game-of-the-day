// Film and turntable exports. Run after links_cells.py.
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const name=process.argv[2];
const source=path.join(root,'.wrangler/cells',name);
const dest=path.join(root,'turntide-links/assets/art');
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
  if(name==='tilly'){
    if(!process.argv.includes('--course')){
      await portrait(728,1040);
      await pack('turn','tillyturn',0,36,352,512,6);
      for(let i=0;i<10;i++){
        const first=16*i;
        await pack('full',name+'run'+i,first,Math.min(16,152-first),448,560,4);
      }
    }
    if(!process.argv.includes('--quick')){
      for(let i=0;i<3;i++)await pack('club',name+'club'+i,400*i,400,128,128,20);
    }
  } else if(name==='peregrine'){
    await portrait(1408,836);
    await pack('pose','peregrinedeck',0,24,272,160,6);
    await pack('turn','peregrineturn',0,36,608,368,6);
    for(let i=0;i<3;i++)await pack('full',name+'run'+i,16*i,16,768,456,4);
  } else {
    await pack('pose',name+'deck',0,24,192,192,6);
    await pack('turn',name+'turn',0,24,400,400,6);
    await pack('full',name+'run',0,24,480,480,6);
  }
}
film().catch(error=>{console.error(error);process.exitCode=1;});
