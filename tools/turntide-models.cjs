// Compare the WebGL skin, rig and camera against the Blender contact sheets.
// Called by turntide-browser-smoke.cjs --models. Pass --all for every pose.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const all=process.argv.includes('--all');
const preview=process.argv.includes('--preview');
const turns=length=>Array.from({length},(_,i)=>i);
function samples(name){
  const bird=name==='tilly',boat=name==='peregrine',views=[];
  const add=(kind,t=0,angle)=>views.push({name,kind,t,angle});
  if(bird||boat)add('hero');
  if(!bird)for(const i of all?turns(24):[0,5,16])add('deck',i);
  else for(const j of [0,1,2])for(const i of all?turns(16):[0,6,9,14])
    for(const k of all?turns(25):[0,8,11])add('club',j*25+k,i*Math.PI/8);
  const full=bird?152:boat?48:24;
  for(const i of all?turns(full):bird?[0,10,46,65,82,88,112,136]:[0,10,18])add('run',i);
  for(const i of preview?[0,8]:turns(bird||boat?36:24))add('turn',i);
  return views;
}

module.exports=async function compareModels(browser,url,out){
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const checks=[],errors=[];
  page.on('pageerror',err=>errors.push(String(err)));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  fs.mkdirSync(out,{recursive:true});
  try{
    for(const key of ['game','clubhouse'])await page.route('**/assets/js/'+key+'.js',
      route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.goto(url+'/turntide-links/index.html?view=3d');
    for(const name of ['tilly','peregrine','post','orchard','mill','flats','station','chapel',
      'paddle','buoy','lighter','pontoon','raft']){
      const views=samples(name);
      const ok=await page.evaluate(name=>TL.Stage.prepare(name),name);
      assert.ok(ok,'No WebGL model '+name);
      for(const view of views){
        const {kind,t,angle}=view;
        const label=[name,kind,t,angle].filter(v=>v!==undefined).join('-');
        const save=kind==='hero'||(kind==='run'&&[0,65,88,112,136].includes(t))||
          (kind==='deck'&&!t)||(kind==='turn'&&[0,8].includes(t));
        if(preview&&!save)continue;
        const sample=await page.evaluate(async({view,save})=>{
          const {source,image,paint}=TL.Stage;
          const {name,kind,t,angle}=view;
          const shot=source(name,kind,t,angle),{w,h,key}=shot;
          for(let j=0;j<1500&&!image(key);j++)await new Promise(r=>setTimeout(r,10));
          const surface=(a=w,b=h)=>{
            const canvas=document.createElement('canvas');canvas.width=a;canvas.height=b;
            return canvas.getContext('2d',{willReadFrequently:true});
          };
          const live=surface(),film=surface();
          const driver=paint(live,shot,w/2,h/2,w,h);
          const sourceType=paint(film,shot,w/2,h/2,w,h,true);
          const L=live.getImageData(0,0,w,h).data,F=film.getImageData(0,0,w,h).data;
          let common=0,either=0,edge=0,error=0,count=0,light=0;
          for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const i=4*(y*w+x)+3;
            if(L[i]>=123&&F[i]>=123)common++;
            if(L[i]>=123||F[i]>=123)either++;
            if(L[i]>31&&Math.min(x,y,w-x-1,h-y-1)<1)edge++;
            if(L[i]>=240&&F[i]>=240)for(let k=1;k<4;k++){
              const delta=L[i-k]-F[i-k];
              error+=Math.abs(delta);count++;light+=delta;
            }
          }
          let pair;
          if(save){
            const c=surface(2*w,h);
            c.fillStyle='#99d5d0';c.fillRect(0,0,w*2,h);
            c.drawImage(film.canvas,0,0);
            c.drawImage(live.canvas,w,0);
            pair=c.canvas.toDataURL('image/jpeg',.95).split(',')[1];
          }
          return {driver,sourceType,edge,overlap:common/either,rgb:error/count,light:light/count,pair};
        },{view,save});
        const {pair,...metrics}=sample;
        if(pair)fs.writeFileSync(path.join(out,label+'.jpg'),Buffer.from(pair,'base64'));
        checks.push({label,...metrics});
      }
      const set=checks.filter(x=>x.label.startsWith(name+'-'));
      console.log(name,set.length,Math.min(...set.map(x=>x.overlap)).toFixed(4),
        Math.max(...set.map(x=>x.rgb)).toFixed(2),
        (set.reduce((s,v)=>s+v.light,0)/set.length).toFixed(2));
      await page.evaluate(()=>TL.Stage.prune([]));
    }
    fs.writeFileSync(path.join(out,'comparisons.json'),JSON.stringify(checks,null,2));
    assert.deepEqual(errors,[]);
    const bad=checks.filter(m=>m.driver!=='mesh'||m.sourceType!=='film'||m.edge||
      !(m.overlap>.97&&m.rgb<32));
    assert.equal(bad.length,0,JSON.stringify(bad.slice(0,9)));
  }finally{await page.close();}
};
