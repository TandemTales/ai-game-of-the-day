// Repack the map vistas and first-frame art from the full game WebPs.
// Requires FFmpeg with libwebp. By default keep the results in the cache
// so they can be checked before replacing either production file.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const {game}=require('./rattletrap-cues.cjs');
const root=path.resolve(__dirname,'..');
const art=path.join(root,'rattletrap-express/assets/art');
const save=process.argv.includes('--write')?art:path.join(root,'node_modules/.cache/rattletrap-sheets');
const RX=game();
vm.runInNewContext(fs.readFileSync(path.join(art,'../js/illustration.js'),'utf8'),{window:{RX}});
const {scenes,opening}=RX.gallery;
fs.mkdirSync(save,{recursive:true});

function pack(name,list,transform,cellW,cellH,quality,alpha=false){
  const filters=list.map((n,i)=>'['+i+':v]'+transform(n)+'[t'+i+']').join(';');
  const streams=list.map((_,i)=>'[t'+i+']').join('');
  const positions=list.map((_,i)=>(i%4*cellW)+'_'+(Math.floor(i/4)*cellH)).join('|');
  const stack='xstack=inputs='+list.length+':layout='+positions+(alpha?':fill=0x00000000,format=yuva420p':'');
  const target=path.join(save,name+'.webp');
  const result=spawnSync('ffmpeg',['-v','error','-y','-filter_complex_threads','3',
    ...list.flatMap(n=>['-threads','1','-i',path.join(art,n+'.webp')]),
    '-filter_complex',filters+';'+streams+stack+'[pack]','-map','[pack]','-frames:v','1',
    '-c:v','libwebp','-quality',String(quality),'-compression_level','5',target],
    {encoding:'utf8',windowsHide:true});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error(result.stderr);
  console.log(name,list.length,'pictures',fs.statSync(target).size,'bytes',
    fs.readFileSync(target).equals(fs.readFileSync(path.join(art,name+'.webp')))?'matches game':'review new export');
}
pack('stops',scenes,()=>'scale=400:160:flags=lanczos,setsar=1,format=yuv420p',400,160,89);
pack('departure',Object.keys(opening),name=>{
  const [w,h]=opening[name].map(n=>2*Math.ceil(n/10));
  return 'format=rgba,scale='+w+':'+h+':flags=lanczos,format=rgba';
},400,288,75,true);
