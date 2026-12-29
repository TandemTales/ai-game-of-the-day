// Pack the Cycles exposures beside the application. No runtime dependency.
// node tools/blender/bayou-atlas.cjs billy grimma ...
const path=require('node:path');
const fs=require('node:fs');
const sharp=require('sharp');
const base=path.resolve(__dirname,'../..');
const source=path.join(base,'.wrangler/cells'),out=path.join(base,'bayou-brawlers/assets/poses');
fs.mkdirSync(out,{recursive:true});

async function frame(file,n,foot) {
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==n||info.height!==n)throw Error('Stale dimensions '+file);
  let left=n,top=n,right=0,bottom=0;
  for(let y=0,i=3;y<n;y++){
    for(let x=0;x<n;x++,i+=4) {
      if(data[i]<9) continue;
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
  }
  if(right<left||bottom<top)throw Error('Empty frame '+file);
  if(left<2||top<2||right>n-3||bottom>n-3)throw Error('Pose touched border '+file);
  left-=2;top-=2;
  const width=right-left+3,height=bottom-top+3;
  const input=await sharp(data,{raw:{width:n,height:n,channels:4}})
    .extract({left,top,width,height}).raw().toBuffer();
  return {input,width,height,dx:left-n/2,dy:Math.round(top-foot)};
}

function arrange(boxes,width){
  const bands=[],placed=[];
  for(const box of boxes) {
    if(box.width+4>width)return null;
    const {height:h,width:w}=box;
    let band=bands.find(b=>b.used+w+4<=width);
    if(!band){
      band={y:bands.length?bands.at(-1).y+bands.at(-1).h+4:0,h,used:0};
      bands.push(band);
    }
    placed.push({...box,left:band.used+2,top:band.y+2});
    band.used+=w+4;
  }
  const w=Math.max(...bands.map(b=>b.used)),h=bands.at(-1).y+bands.at(-1).h+4;
  return {placed,width:w,height:h,cost:w*h+Math.abs(w-h)*37};
}

async function pack(id){
  const folder=path.join(source,id);
  const {cells,size:n,unit,foot}=JSON.parse(fs.readFileSync(path.join(folder,'frames.json')));
  const boxes=[],index={};
  for(const [tag,numbers] of Object.entries(cells)){
    index[tag]=[];
    for(const f of numbers){
      const next=await frame(path.join(folder,f+'.png'),n,foot);
      boxes.push({...next,tag,i:index[tag].length});
      index[tag].push(null);
    }
  }
  boxes.sort((a,b)=>b.height-a.height || b.width-a.width);
  let page=null;
  for(let w=768;w<=4096;w+=16) {
    const attempt=arrange(boxes,w);
    if(attempt&&attempt.height<=4096&&(!page||attempt.cost<page.cost))page=attempt;
  }
  if(!page)throw Error('Atlas exceeds 4096 for '+id);
  const {width,height}=page;
  const shots=page.placed.map(({tag,i,left,top,width,height,input,dx,dy})=>{
    index[tag][i]=[left,top,width,height,dx,dy];
    return {input,left,top,raw:{width,height,channels:4}};
  });
  const info=await sharp({create:{width,height,channels:4,background:{r:0,g:0,b:0,alpha:0}}})
    .composite(shots).webp({quality:87,alphaQuality:91,effort:5,smartSubsample:true})
    .toFile(path.join(out,id+'.webp'));
  fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify({unit,poses:index})+'\n');
  console.log(id,shots.length,'poses',info.width+'x'+info.height,info.size+' bytes');
}

(async()=>{
  for(const name of process.argv.slice(2)){
    try{await pack(name);}
    catch(e){console.error(e);process.exitCode=1;}
  }
})();
