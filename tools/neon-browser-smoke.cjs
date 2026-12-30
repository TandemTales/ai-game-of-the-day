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
const output=path.join(root,'.wrangler',process.env.ARCHIVE||'neon-'+mode);
fs.mkdirSync(output,{recursive:true});
const sizes=[[1366,820],[390,844],[320,568],[844,390],[568,320],[768,1024],[1024,768],[1536,864],[1920,1080]];
const issues=[],sent=[];
async function game(browser,w,h,models=mode){
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<900,hasTouch:w<900});
  p.setDefaultTimeout(26000);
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
  await p.goto(base+'/neon-brick-breaker/?models='+models);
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
  const click=s=>w<900?p.tap(s):p.click(s);
  const gameBefore=async()=>p.evaluate(()=>{
    const s=arcade.state;
    return [s.clock,s.balls[0]?.x,s.balls[0]?.y,s.gateAge,s.paddle.x,s.magnet,s.score];
  });
  const settle=()=>p.waitForTimeout(215);
  await p.evaluate(()=>document.fonts.ready);
  await settle();await capture('title');
  await click('#help');
  const checkGuide=async key=>{
    const bounds=await p.locator('#manual .paper').boundingBox();
    assert.ok(bounds.y>=0&&bounds.y+bounds.height<=h&&bounds.x>=0&&bounds.x+bounds.width<=w,
      prefix+' '+key+' '+JSON.stringify(bounds));
    await capture(key);
  };
  await settle();await checkGuide('manual');
  await click('[data-page="tiles"]');
  assert.equal(await p.locator('#key div').count(),8);
  await checkGuide('crystals');
  await click('[data-page="tricks"]');
  await checkGuide('tricks');
  await p.keyboard.press('Escape');
  await click('#mute-btn');
  assert.equal(await p.locator('#mute-btn').getAttribute('aria-pressed'),'true');
  await click('#showcase');
  for(const name of ['kitsune','gate','stone','comet']){
    await click('[data-name="'+name+'"]');
    await p.waitForFunction(([name,live])=>document.getElementById('gallery').dataset.model===name&&
      document.getElementById('viewer').dataset.source===(live?'live':'cycles')&&
      (!live||sculptures.ready(name)),[name,mode==='live']);
    await settle();await capture(name);
    await click('#right');
    await p.waitForFunction(()=>document.getElementById('turn').textContent==='Animate');
    await p.waitForSelector('#viewer[data-source="'+(mode==='live'?'live':'cycles')+'"]');
    if(name==='kitsune')await capture('spin');
    await click('#turn');
  }
  await click('#back');
  await click('#play');
  await p.waitForFunction(()=>arcade.state?.status==='ready');
  await settle();
  const boxes=await p.evaluate(()=>['cabinet','arena','game','serve','ticker','readout','pad'].map(id=>{
    const r=document.getElementById(id).getBoundingClientRect();
    return [id,r.x,r.y,r.right,r.bottom];
  }));
  for(const [id,x,y,r,b] of boxes){
    assert.ok(x>=-1&&y>=-1&&r<=w+1&&b<=h+1,prefix+' '+id+' '+JSON.stringify(boxes));
  }
  await capture('ready');
  if(w<900&&await p.locator('#pad').isVisible()){
    const bar=await p.locator('#mobile-slider').boundingBox();
    await p.touchscreen.tap(bar.x+bar.width*.16,bar.y+bar.height/2);
    await p.waitForFunction(()=>arcade.state.paddle.x<300);
  }else{
    await p.keyboard.down('a');await p.waitForFunction(()=>arcade.state.paddle.x<365);
    await p.keyboard.up('a');
  }
  await click('#serve');
  await p.waitForFunction(()=>arcade.state?.time>.23);
  await capture('play');
  await click('#pause');
  const snapshot=await gameBefore();
  await p.mouse.move(20,128);
  await p.keyboard.press('ArrowRight');
  await settle();await capture('pause');
  assert.deepEqual(await gameBefore(),snapshot);
  await click('#rules');
  await settle();
  await p.keyboard.press('Escape');
  await p.waitForSelector('#curtain');
  assert.deepEqual(await gameBefore(),snapshot);
  await click('#resume');
  if(await p.locator('#serve').isVisible())await click('#serve');
  await p.waitForFunction(t=>arcade.state.time>t,snapshot[0]);

  // Targeted transition fixtures. Never submit to a remote board.
  await p.evaluate(()=>{
    const s=arcade.state;
    if(s.status==='ready')Neon.launch(s);
    s.lives=3;s.balls=[];
  });
  await p.waitForFunction(()=>arcade.state.status==='ready'&&arcade.state.lives===2);
  await capture('lost');
  await click('#serve');
  for(let level=2;level<=5;level++){
    // Taking screenshots of a moving ball can include a natural drain
    // on slow software renderers. Begin each transition from live play.
    await p.evaluate(()=>{
      const s=arcade.state;
      if(s.status==='ready')Neon.launch(s);
      if(s.status!=='playing')throw Error('Unexpected state '+s.status);
      for(const b of s.bricks)b.alive=false;
    });
    await p.waitForSelector('#curtain');
    if(level===2){await settle();await capture('clear');}
    await click('#resume');
    await p.waitForFunction(n=>arcade.state.status==='ready'&&arcade.state.level===n,level);
    await click('#serve');
    await p.evaluate(()=>{arcade.state.lives=3;});
    await p.waitForFunction(()=>arcade.state.time>.23);
    await capture('level-'+level);
  }
  await p.evaluate(()=>{
    const s=arcade.state;
    if(s.status==='ready')Neon.launch(s);
    s.lives=1;s.balls=[];
  });
  await p.waitForSelector('#entry input');
  await settle();await capture('results');
  const score=await p.evaluate(()=>arcade.state.score);
  await p.fill('#entry input','Player Name');
  await click('#entry button');
  await p.waitForSelector('#entry :text("Try again")');
  await click('#entry button');
  await p.waitForSelector('#ranks[href*="highlightRank=5"]');
  assert.deepEqual(sent.at(-1),{gameId:'neon-brick-breaker',score,name:'Player Name'});
  await click('#resume');
  assert.deepEqual(await p.evaluate(()=>[arcade.state.level,arcade.state.lives,arcade.state.score]),[1,3,0]);
  await click('#serve');
  await p.setViewportSize({width:h,height:w});
  await p.waitForTimeout(320);
  const aspect=await p.evaluate(()=>{
    const r=document.getElementById('arena').getBoundingClientRect();
    return [arcade.state.h,r.height/r.width*900,r.bottom];
  });
  assert.ok(Math.abs(aspect[0]-aspect[1])<3&&aspect[2]<=w+1,prefix+' '+aspect.join(' '));
  await capture('rotate');
  await p.close();
  if(issues.length)throw Error(issues[0]);
  console.log(mode,prefix,'PASS');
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
        img.src='assets/collection/'+name+'/'+key+'.webp';
        await img.decode();
        return img;
      };
      const [spin,act,field]=await Promise.all(['spin','motion','field'].map(asset));
      const [cell,columns,count]={kitsune:[112,4,50],gate:[100,6,48],comet:[128,8,48],stone:[216,5,65]}[name];
      for(const [kind,image,poses,cols] of [['spin',spin,[0,9,18,28],6],
          ['motion',act,[0,7,12,21,29,31,36,40,45],6],['field',field,Array.from({length:count},(_,i)=>i),columns]]){
        for(const i of poses){
          const width=image.width/cols;
          g.clearRect(0,0,310,310);
          const h=kind==='field'?cell:width;
          const height=310*h/width;
          g.drawImage(image,width*(i%cols),Math.floor(i/cols)*h,width,h,0,155-height/2,310,height);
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
  assert.ok(stats.length===263&&stats.every(x=>x.overlap>.96&&x.error<44));
  await p.close();
}


function trial(seed,h,keys,maxLevel=8){
  const Neon=require('../neon-brick-breaker/rebound.js');
  let rng=seed;
  const roll=()=>((rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296);
  const s=Neon.create(h,roll);
  const stats=[],awards=new Set(),tricks=new Set(),kinds=new Set();
  let paddle=450,next=0,target=450,returns=0,lost=0,lastProgress=0,stalls=0;
  let input={};
  for(let step=0;step<120*1200;step++){
    if(s.status==='over')break;
    if(s.status==='cleared'){
      stats.push({level:s.level,time:s.time,score:s.score,returns,lost,stalls,lives:s.lives});
      if(s.level===maxLevel)break;
      returns=lost=stalls=lastProgress=0;
      Neon.launch(s);
    }
    if(s.status==='ready'){
      if(s.reason==='lost')lost++;
      for(const b of s.bricks)if(b.type)kinds.add(b.type);
      Neon.launch(s);
    }
    if(step%5===0){
      // React to visible motion, including a short lead on a descending
      // ball. No prediction of collisions with the rack or influence on RNG.
      const descending=s.balls.filter(b=>b.dy>0&&b.y<=s.py).sort((a,b)=>
        (s.py-a.y)/(a.dy*a.pace)-(s.py-b.y)/(b.dy*b.pace));
      const b=descending[0];
      if(b){
        const p=Neon.speed(s,b);
        const time=(s.py-s.radius-b.y)/Math.max(.01,b.dy*p);
        const ahead=b.x+Math.min(.16,time)*b.dx*p;
        if(b.id+10000*returns!==next){
          next=b.id+10000*returns;
          target=Math.sin((returns+next)*4.381+seed)*41;
        }
        const end=Neon.span(s)*.5;
        paddle=Neon.clamp(ahead+target,end,900-end);
      }
      const delta=paddle-s.paddle.x;
      const sign=s.reverse?-1:1;
      input=keys?{axis:Math.abs(delta)>17?Math.sign(delta)*sign:0}:{x:s.reverse?900-paddle:paddle};
    }
    Neon.tick(s,input);
    for(const e of s.events){
      if(e.type==='save')returns++;
      if(['burst','crack','warp'].includes(e.type))lastProgress=s.time;
      if(e.type==='notice')(e.style==='trick'?tricks:awards).add(e.title);
    }
    s.events.length=0;
    if(s.time-lastProgress>20){stalls++;lastProgress=s.time;}
    if(s.time>210)throw Error('Stalled rack '+JSON.stringify([seed,h,keys,s.level,s.hits,returns,stalls,s.bricks.filter(b=>b.alive).map(b=>b.cell)]));
    for(const b of s.balls){
      if(!(Number.isFinite(b.x+b.y+b.dx+b.dy)&&b.x>=s.radius-.001&&b.x<=900-s.radius+.001))
        throw Error('Escaped table at level '+s.level);
    }
  }
  return {seed,h,keys,level:s.level,score:s.score,duration:s.clock,stats,
    hits:s.hits,tricks:[...tricks],awards:[...awards],kinds:[...kinds]};
}
async function campaign(){
  const results=[];
  for(const h of [600,1540])for(const keys of [false,true]){
    const batch=Array.from({length:8},(_,i)=>trial(i+1,h,keys));
    console.log(h,keys?'keyboard':'pointer',batch.map(x=>x.stats.length));
    results.push(...batch);
  }
  console.log('Tricks',Array.from(new Set(results.flatMap(x=>x.tricks))));
  console.log('Special hits',Array.from(new Set(results.flatMap(x=>x.awards))));
  assert.equal(new Set(results.flatMap(x=>x.tricks)).size,6);
  assert.ok(results.filter(x=>x.stats.length===8).length>=24);
  assert.ok(results.every(x=>x.level>=4));
  fs.writeFileSync(path.join(output,'campaign.json'),JSON.stringify(results));
}
async function main(){
  const browser=await chromium.launch({executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    if(args.includes('--materials'))await materials(browser);
    else if(args.includes('--campaign'))await campaign(browser);
    else for(const size of sizes.slice(Number(process.env.OFFSET)||0).slice(0,Number(process.env.COUNT)||sizes.length))await layout(browser,...size);
    assert.deepEqual(issues,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(issues,e);process.exitCode=1;});
