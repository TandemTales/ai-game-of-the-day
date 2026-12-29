// Fixed film strips. One row per compass bearing, centred on each rig origin.
const sharp = require('sharp');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'../..');
const out = path.join(root,'paradox-vault/assets/poses');
fs.mkdirSync(out,{recursive:true});

async function pack(name) {
  if (!['fox','sentinel'].includes(name)) throw new Error('Unknown actor');
  const fox=name==='fox',n=fox?240:136, rows=fox?8:16, cols=fox?16:4;
  const dir=path.join(root,'.wrangler/cells',name);
  await sharp(path.join(dir,'portrait.png')).webp({quality:94,alphaQuality:96})
    .toFile(path.join(out,name+'-portrait.webp'));
  const frames=[];
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const input=path.join(dir,row+'-'+col+'.png');
    const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width!==n||info.height!==n)throw Error('Wrong scale '+input);
    let solid=0;
    for(let y=0,i=3;y<n;y++)for(let x=0;x<n;x++,i+=4){
      if(data[i]<10) continue;
      solid++;
      if(Math.min(x,y,n-1-x,n-1-y)<2)throw Error('Clipped pose '+input);
    }
    if(solid<n)throw Error('Empty pose '+input);
    frames.push({input,left:col*n,top:row*n});
  }
  const info=await sharp({create:{width:n*cols,height:rows*n,channels:4,background:'#00000000'}})
    .composite(frames).webp({quality:90,alphaQuality:95,effort:5,smartSubsample:true})
    .toFile(path.join(out,name+'.webp'));
  console.log(name,rows*cols,info.size);
}

(async()=>{ for(const name of process.argv.slice(2))await pack(name); })();
