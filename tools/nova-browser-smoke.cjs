// Serve the repo locally at BASE_URL. API requests stay inside these fixtures.
// --materials compares the same poses in WebGL and the offline Cycles sheets.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const base=process.env.BASE_URL;
const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2);
const mode=args.includes('--models')?'live':'off';
const output=path.join(root,'.wrangler',process.env.ARCHIVE||'nova-'+mode);
fs.mkdirSync(output,{recursive:true});
const sizes=[[1366,820],[390,844],[320,568],[844,390],[568,320],[768,1024],[1024,768],[1536,864],[1920,1080]];
const issues=[],sent=[];
async function game(browser,w,h,models=mode){
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<900,hasTouch:w<900});
  p.setDefaultTimeout(14000);
  p.on('pageerror',e=>issues.push(e.stack));
  p.on('response',r=>{if(r.status()>=400&&r.status()!==503)issues.push(r.url()+' '+r.status());});
  await p.route('**/*',r=>{
    const url=r.request().url();
    if(!url.startsWith(base+'/'))return r.abort();
    if(url.includes('/api/leaderboard/submit')){
      sent.push(r.request().postDataJSON());
      return r.fulfill({status:sent.length%2?503:200,json:{rank:5,ok:true}});
    }
    if(url.includes('/api/'))return r.fulfill({json:{rank:4}});
    return r.continue();
  });
  await p.goto(base+'/nova-striker/?models='+models);
  if(issues.length)throw Error(issues[0]);
  await p.waitForFunction(()=>typeof sculptures!=='undefined'&&document.getElementById('cover').querySelector('img').naturalWidth);
  return p;
}
async function shot(p,key){
  if(args.includes('--shots'))await p.screenshot({path:path.join(output,key+'.png')});
}
async function layout(browser,w,h){
  const p=await game(browser,w,h);
  const prefix=w+'x'+h;
  const capture=key=>shot(p,prefix+'-'+key);
  const click=sel=>p.locator(sel).click();
  await p.evaluate(()=>document.fonts.ready);
  await capture('title');
  await click('#help');
  await capture('manual');
  await p.keyboard.press('Escape');
  await click('#audioIcon');
  assert.equal(await p.locator('#audioIcon').getAttribute('aria-pressed'),'false');
  await click('#hangarButton');
  await p.waitForSelector('#viewer[data-source="'+(mode==='live'?'live':'cycles')+'"]');
  assert.equal(await p.locator('#roster button').count(),9);
  await capture('hangar');
  await click('#roster button:last-child');
  await p.waitForFunction(expected=>document.getElementById('viewer').dataset.source===expected&&
    (expected==='cycles'||sculptures.ready('empress')),mode==='live'?'live':'cycles');
  await click('#right');
  await p.waitForTimeout(100);
  await capture('spin');
  await click('#turn');
  await p.waitForTimeout(210);
  await capture('empress');
  await click('#drill');
  // Pick the burst mode on entry to exercise its marked beam on every run.
  await p.evaluate(()=>{nova.state.random=()=>.5;});
  await p.waitForFunction(()=>nova.state?.clock>2.21);
  assert.equal(await p.evaluate(()=>nova.state.wave),15);
  await capture('queen');
  await p.waitForFunction(()=>nova.state.enemies[0].pattern==='beam'&&nova.state.enemies[0].fire>.51);
  await capture('warning');
  await p.waitForFunction(()=>nova.state.beams.some(b=>!b.good));
  await capture('ray');
  await click('#pause');
  const snapshot=()=>p.evaluate(()=>JSON.stringify(nova.state));
  const frozen=await snapshot();
  await capture('paused');
  await click('#helpWhilePaused');
  await click('#closeHelp');
  assert.equal(await snapshot(),frozen);
  await p.keyboard.press('p');
  await p.waitForFunction(()=>!nova.paused);
  await p.evaluate(()=>{nova.state.player.lives=1;nova.state.player.guard=0;
    nova.state.shots.push({...nova.state.player,kind:'pulse',r:6,t:0,vx:0,vy:0,alive:true,good:false});});
  await p.waitForFunction(()=>!nova.running);
  assert.equal(await p.locator('#postScore').isVisible(),false);
  await click('#return');
  await click('#back');
  await click('#overlay');
  await p.keyboard.down('ArrowLeft');
  await p.waitForFunction(()=>nova.state.player.x<230);
  await p.keyboard.up('ArrowLeft');
  const box=await p.locator('#game').boundingBox();
  const point=[Math.round(box.x+box.width*.79),Math.round(box.y+box.height*.56)];
  if(w<900)await p.touchscreen.tap(...point);
  else await p.mouse.move(...point);
  await p.waitForFunction(()=>nova.state.player.x>640);
  if(await p.locator('#track').isVisible()){
    const slider=await p.locator('#controlSlider').boundingBox();
    await p.touchscreen.tap(slider.x+slider.width*.28,slider.y+slider.height*.5);
    await p.waitForFunction(()=>nova.state.player.x<322);
  }
  await p.waitForFunction(()=>nova.state.clock>2.4);
  await capture('first');
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await p.waitForFunction(()=>nova.paused);
  await click('#resume');
  await p.evaluate(()=>{NOVA.setupWave(nova.state,11);nova.state.player.guard=15;nova.state.power.twin=1;});
  await p.waitForFunction(()=>nova.state.clock>3.21);
  await capture('squad');
  await p.evaluate(()=>{
    const s=nova.state;
    s.player.guard=0;s.player.lives=1;s.score=12190;
    s.shots.push({...s.player,kind:'pulse',r:6,t:0,vx:0,vy:0,alive:true,good:false});
  });
  await p.waitForSelector('#postScore input:visible');
  await capture('result');
  const stopped=await snapshot();
  await p.locator('#postScore input').fill('Pilot Map');
  await p.locator('#postScore input').press('Enter');
  await p.waitForFunction(()=>document.getElementById('postScore').textContent.includes('Try again'));
  await click('#postScore button');
  await p.waitForFunction(()=>document.getElementById('postScore').textContent.includes('#5'));
  assert.deepEqual(sent.at(-1),{gameId:'nova-striker',name:'Pilot Map',score:12190});
  assert.equal(await snapshot(),stopped);
  await click('#resume');
  await p.waitForFunction(()=>nova.running&&!nova.paused&&nova.state.wave===1&&nova.state.score===0);
  console.log(mode,prefix,'OK',await p.evaluate(()=>({source:document.documentElement.dataset.sculptures,
          cache:sculptures.cached()})));
  if(issues.length)throw Error(issues[0]);
  await p.close();
}
async function materials(browser){
  const p=await game(browser,1024,700,'live');
  await p.evaluate(()=>sculptures.stage());
  await p.waitForFunction(()=>sculptures.roster.every(sculptures.ready));
  const stats=await p.evaluate(async()=>{
    const set=[];
    const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
    c.width=c.height=310;
    for(const name of sculptures.roster){
      const asset=async key=>{
        const img=new Image();
        img.src='assets/fleet/'+name+'/'+key+'.webp';
        await img.decode();
        return img;
      };
      const [spin,act,field]=await Promise.all(['spin','motion','field'].map(asset));
      const columns=6;
      for(const [kind,image,poses,cols] of [['spin',spin,[0,9,18,28],6],
          ['motion',act,[0,7,12,21,29,31],6],['field',field,[0,5,13,19,29,33],columns]]){
        for(const i of poses){
          const width=image.width/cols;
          g.clearRect(0,0,310,310);
          g.drawImage(image,width*(i%cols),Math.floor(i/cols)*width,width,width,0,0,310,310);
          const a=g.getImageData(0,0,310,310).data;
          g.clearRect(0,0,310,310);
          sculptures.begin();
          const id=sculptures.draw(g,name,kind,i,0,0,310,Math.PI*i/18);
          if(id!=='live')throw Error('Missing live pose for '+name);
          const b=g.getImageData(0,0,310,310).data;
          let area=0,both=0,error=0;
          for(let k=0;k<a.length;k+=4){
            if(a[k+3]<98&&b[k+3]<98)continue;
            area++;
            if(a[k+3]<98||b[k+3]<98)continue;
            both++;
            for(let j=0;j<3;j++)error+=Math.abs(a[k+j]-b[k+j]);
          }
          set.push({name,kind,i,overlap:both/area,error:error/(3*both)});
        }
      }
    }
    return set;
  });
  fs.writeFileSync(path.join(output,'materials.json'),JSON.stringify(stats,null,2));
  console.log('Least overlap',stats.sort((a,b)=>a.overlap-b.overlap).slice(0,4));
  console.log('Greatest error',stats.sort((a,b)=>b.error-a.error).slice(0,4));
  assert.ok(stats.length===144&&stats.every(x=>x.overlap>.96&&x.error<44));
  await p.close();
}


// Exercise keyboard and pointer at two aspect ratios. Re-evaluate
// every 117 ms on keyboard and every 167 ms on pointer.
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function pilot(s,keys){
  const p=s.player;
  const drops=s.drops.filter(d=>d.y>122&&d.y<p.y+24).sort((a,b)=>b.y-a.y);
  let target=drops[0];
  if(!target){
    const merit=e=>{
      const term=e.boss?680:e.y<0?e.y:e.y*.76;
      return term-Math.abs(p.x-e.x)*.45+(e.name==='lance'?90:0);
    };
    target=s.enemies.filter(e=>e.y<p.y+15).sort((a,b)=>merit(b)-merit(a))[0];
  }
  let x=target?.x||p.x;
  if(target?.boss)x+=Math.sin((target.age+.14)*target.freq)*target.amp*2.4*.28;
  if(p.guard<.33){
    // Query each threat at the frames when it crosses the player's hull.
    // Keyboard movement takes time, while the pointer can jump between lanes.
    const risks=[];
    function crossing(b,vx,vy,w,h){
      if(vy<=0||b.y>p.y+h||b.y+vy*.35<p.y-h)return;
      const start=Math.max(1,Math.ceil(60*(p.y-h-b.y)/vy),Math.ceil(60*p.guard));
      const end=Math.min(21,Math.floor(60*(p.y+h-b.y)/vy));
      for(let t=start;t<=end;t++)risks.push({t,x:b.x+vx*t/60,w});
    }
    for(const b of s.shots)if(!b.good)crossing(b,b.vx,b.vy,24,24);
    for(const e of s.enemies)if(!e.boss){
      crossing(e,Math.sin((e.age+e.phase)*e.freq)*e.amp*2.4,e.vy,35,32);
    }
    for(const b of s.beams)if(!b.good)risks.push({t:1,x:b.x,w:22+b.r*s.ux});
    for(const e of s.enemies)if(e.pattern==='beam'&&e.fire>.5)
      risks.push({t:Math.ceil(60*(e.fire-.5)),x:e.aim,w:23+23*s.ux});
    if(!risks.length)return x;
    let best=Infinity,choice=p.x;
    const speed=keys?8*(1+s.wave*.04):900;
    for(let i=-2;i<=105;i++){
      const c=i===-2?p.x:i===-1?Math.max(27,Math.min(873,x)):27+8*i;
      const travel=Math.abs(c-p.x),move=Math.sign(c-p.x);
      let cost=travel*.16+Math.abs(c-x);
      for(const risk of risks){
        const then=p.x+move*Math.min(speed*risk.t,travel);
        const gap=Math.abs(then-risk.x)-risk.w;
        if(gap<0)cost+=(1-gap*.04)*5000/risk.t;
        if(cost>=best)break;
      }
      if(cost<best){best=cost;choice=c;}
    }
    x=choice;
  }
  return x;
}
function trial(seed,phone,keys){
  const N=require('../nova-striker/sortie');
  const s=N.create('',rng(seed));
  N.setView(s,...(phone?[390,740]:[1300,747]));
  let x=N.W/2;
  const seen=new Set();
  const edges=[];
  let lives=0,guards=0,hits=0;
  for(let t=0;t<600/N.DT&&!s.over;t++){
    if(t%(keys?7:10)===0)x=pilot(s,keys);
    const dx=x-s.player.x;
    N.tick(s,keys?{left:dx<-4,right:dx>4}:{target:x});
    for(const e of s.events){
      if(e.kind==='hit')hits++;
      if(e.kind==='break')guards++;
      if(e.kind==='collect'&&e.item==='life')lives++;
      if(e.kind==='clear')edges.push([s.wave,s.clock,s.score,s.player.lives]);
      if(e.kind==='muzzle')seen.add(e.ship);
    }
    s.events.length=0;
    if(t%Math.round(1/N.DT)===0){
      assert.ok(s.enemies.every(e=>Number.isFinite(e.x+e.y)));
      assert.ok(s.shots.every(b=>Number.isFinite(b.x+b.y)));
      assert.ok(s.shots.length<262);
    }
  }
  assert.ok(s.over,'Campaign did not finish');
  assert.equal(s.wave,edges.length+(s.over==='lost'&&!s.clear?1:0));
  return {keys,phone,seed,wave:s.wave,won:s.over==='won',time:s.time,score:s.score,hits,guards,lives,edges,
    threats:Array.from(seen)};
}
async function campaign(){
  const results=[];
  for(const keys of [false,true])for(const phone of [false,true]){
    const batch=Array.from({length:12},(_,i)=>trial(i+1,phone,keys));
    const wins=batch.filter(b=>b.won).length;
    console.log(keys?'keyboard':'pointer',phone?'portrait':'landscape',wins,'wins /',batch.length);
    assert.ok(wins>=3&&batch.every(b=>b.wave>=4));
    results.push(...batch);
  }
  const fired=new Set(results.flatMap(r=>r.threats));
  assert.equal(fired.size,8);
  fs.writeFileSync(path.join(output,'campaign.json'),JSON.stringify(results));
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    if(args.includes('--materials'))await materials(browser);
    else if(args.includes('--campaign'))await campaign(browser);
    else for(const size of sizes.slice(0,Number(process.env.COUNT)||sizes.length))await layout(browser,...size);
    assert.deepEqual(issues,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(issues,e);process.exitCode=1;});
