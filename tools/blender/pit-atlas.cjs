// Run after pit_bosses.py --cells.
const sharp=require('sharp');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
const name='pit';
const source=path.join(root,'.wrangler/models');
const dest=path.join(root,'core-crisis/assets/pit');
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
    const file=path.join(source,name+'-'+tag+'-'+(first+i)+'.png');
    const input=await check(file,width,height);
    frames.push({input,left:i%columns*width,top:Math.floor(i/columns)*height});
  }
  const info=await sharp({create:{width:width*columns,height:height*Math.ceil(count/columns),
    channels:4,background:'#00000000'}}).composite(frames)
    .webp({quality:91,alphaQuality:94,smartSubsample:true,effort:5})
    .toFile(path.join(dest,key+'.webp'));
  console.log(key,count,info.size);
}



async function film(){
  for(const [id,n] of [['watcher',32],['crawler',52],['foreman',56]]){
    await pack(id,id,0,n,368,368,8);
  }
  const paths=JSON.parse(fs.readFileSync(path.join(source,'pit-jaws.json'),'utf8'));
  if(paths.length!==2||paths.some(row=>row.length!==20))throw Error('Missing attack trace');
  const arrays=paths.map(row=>'  [\n    '+row.map(sample=>JSON.stringify(sample)).join(',\n    ')+'\n  ]');
  fs.writeFileSync(path.join(dest,'jaw-paths.js'),'// Generated from the two strikes in pit_bosses.py.\n'+
    '// Centre relative to the crane, width and height, in game pixels.\n'+
    'const pitStrikes=[\n'+arrays.join(',\n')+'\n];\n');
}
film().catch(e=>{console.error(e);process.exitCode=1;});
