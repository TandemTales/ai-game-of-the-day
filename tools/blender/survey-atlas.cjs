// Film and turntable exports. Run after survey_cells.py.
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const name=process.argv[2];
const source=path.join(root,'.wrangler/cells',name);
const dest=path.join(root,'tidelock/assets/art');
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
  const ship=name==='gannet';
  if(!ship&&name!=='bell')throw Error('Use gannet or bell');
  if(ship){
    await portrait(1360,850);
    await pack('pose','gannetdeck',0,24,144,144,6);
    await pack('turn','gannetturn',0,36,552,352,6);
  }else{
    await portrait(544,850);
    await pack('pose','belldeck',0,24,96,144,6);
    await pack('turn','bellturn',0,36,288,448,6);
  }
  if(!process.argv.includes('--quick')){
    for(let i=0;i<3;i++)await pack('full',name+'run'+i,16*i,16,ship?768:320,ship?480:500,4);
  }
}
film().catch(error=>{console.error(error);process.exitCode=1;});
