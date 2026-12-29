// Offline player. Run after masquerade_cells.py. Frame UVs and hand
// positions use one orthographic projection shared with the live rig.
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const source=path.join(root,'.wrangler/cells/maestro');
const dest=path.join(root,'pulse-loom/assets/poses');
const layout=JSON.parse(fs.readFileSync(path.join(source,'anchors.json'),'utf8'));
const width=432,height=648,columns=6,perPage=24;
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

async function pack(tag,key,first,count) {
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

async function film() {
  if(layout.frames!==layout.tips.length||layout.tips.some(v=>v.length!==27||!v.every(Number.isFinite)))
    throw Error('Missing fingertip or toe');
  const data={width,height,columns,perPage,...layout};
  fs.writeFileSync(path.join(dest,'../js/poses.js'),
    '// From the animated bones of maestro.blend, via masquerade-atlas.cjs.\nPL.film = '+
    JSON.stringify(data).replaceAll('],[','],\n[')+';\n');
  const portrait=await check(path.join(source,'portrait.png'),width*7/3,height*7/3);
  await sharp(portrait).webp({quality:96,alphaQuality:97,smartSubsample:true})
    .toFile(path.join(dest,'portrait.webp'));
  if(process.argv.includes('--portrait'))return;
  for(let start=0;start<layout.frames;start+=perPage)
    await pack('beat','beat-'+(start/perPage),start,perPage);
  if(!process.argv.includes('--dance'))await pack('turn','turn',0,layout.turns);
}
film().catch(error=>{console.error(error);process.exitCode=1;});
