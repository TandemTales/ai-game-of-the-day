// Check and pack the Cycles cells from privateer_cells.py.
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const roster=['skiff','raider','lion','reaper','gun','keep'];
const args=process.argv.slice(2);
async function make(who){
  const name='harbor-'+who;
  const source=path.join(root,'.wrangler/cells',name);
  const dest=path.join(root,'bastion-builder/assets/armory',who);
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
    if(solid<w*h*.043)throw Error('Empty frame '+file);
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
      .webp({quality:90,alphaQuality:94,smartSubsample:true,effort:5})
      .toFile(path.join(dest,key+'.webp'));
    console.log(key,count,info.size);
  }


  async function portrait(width,height) {
    const file=await check(path.join(source,'portrait.png'),width,height);
    await sharp(file).webp({quality:96,alphaQuality:97,smartSubsample:true})
      .toFile(path.join(dest,'portrait.webp'));
  }

  await portrait(472,472);
  if(args.includes('--portraits'))return;
  if(!args.includes('--guide')){
    if(who==='gun')await pack('field','field',0,72,162,162,9);
    else if(who==='keep')await pack('field','field',0,24,224,224,6);
    else await pack('field','field',0,48,172,172,8);
  }
  if(!args.includes('--field')){
    await pack('spin','spin',0,36,348,348,6);
    await pack('motion','motion',0,24,362,362,6);
  }
}
async function film(){
  const selected=roster.filter(n=>args.includes(n));
  for(const name of selected.length?selected:roster)await make(name);
}
film().catch(error=>{console.error(error);process.exitCode=1;});
