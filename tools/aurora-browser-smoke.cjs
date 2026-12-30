// Serve the repository at BASE_URL with local score fixtures. Optional
// --models compares live WebGL with Cycles. --campaign plays every map.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const base=process.env.BASE_URL;
const root=path.resolve(__dirname,'..');
const args=process.argv.slice(2);
const mode=args.includes('--models')?'live':'off';
const output=path.join(root,'.wrangler',process.env.ARCHIVE||'aurora-'+mode);
fs.mkdirSync(output,{recursive:true});
const sizes=[[1366,820],[390,844],[320,568],[844,390],[568,320],[768,1024],[1024,768],[1536,864],[1920,1080]];
const issues=[],sent=[];
async function game(browser,w,h,models=mode){
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<900,hasTouch:true});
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
  await p.goto(base+'/aurora-tower-defense/?models='+models);
  if(issues.length)throw Error(issues[0]);
  await p.waitForFunction(()=>typeof sculptures!=='undefined'&&images.paving&&images.meadow);
  return p;
}
async function shot(p,key){
  if(args.includes('--shots'))await p.screenshot({path:path.join(output,key+'.png')});
}
async function layout(browser,w,h){
  const p=await game(browser,w,h);
  const tap=selector=>p.tap(selector);
  const key=w+'x'+h;
  async function fit(selector){
    const errors=await p.locator(selector).evaluateAll(items=>items.filter(el=>{
      const r=el.getBoundingClientRect();
      return r.width>0&&(r.x<-1||r.y<-1||r.right>innerWidth+1||r.bottom>innerHeight+1||
        el.scrollWidth>el.clientWidth+2);
    }).map(e=>[e.id||e.className,e.clientWidth,e.scrollWidth,e.getBoundingClientRect().bottom]));
    if(errors.length)issues.push([key,selector,errors]);
  }
  await shot(p,key+'-title');
  await fit('header button,header a,#intro,#intro>*');
  await tap('#enemyRefBtn');
  await p.waitForFunction(m=>viewer.dataset.source===(m==='live'?'live':'cycles'),mode);
  await tap('[data-id="armored"]');
  await p.waitForTimeout(380);
  await shot(p,key+'-study');
  await p.keyboard.press('Escape');
  await tap('#overlay');
  await p.waitForFunction(()=>running);
  assert.equal(await p.evaluate(()=>state.wave===1&&!spawning),true);
  const at=async(x,y)=>{
    const position=await p.evaluate(([x,y])=>{
      const {left,top}=canvas.getBoundingClientRect();
      return {x:left+(vertical?ROWS-.5-y:x+.5)*tile,y:top+(vertical?x+.5:y+.5)*tile};
    },[x,y]);
    await p.touchscreen.tap(position.x,position.y);
  };
  await at(9,2);
  assert.equal(await p.evaluate(()=>towers.length),0);
  await at(2,3);
  await tap('[data-type="slow"]');
  await at(3,4);
  await tap('[data-type="basic"]');
  await at(5,3);
  assert.deepEqual(await p.evaluate(()=>towers.map(t=>[t.gx,t.gy,t.type])),[[2,3,'basic'],[3,4,'slow'],[5,3,'basic']]);
  await tap('#launch');
  await tap('#pause');
  const frozen=await p.evaluate(()=>[state.time,pendingSpawns]);
  await p.waitForTimeout(250);
  assert.deepEqual(await p.evaluate(()=>[state.time,pendingSpawns]),frozen);
  await tap('#next');
  await tap('#speed');
  assert.equal(await p.evaluate(()=>speed),2);
  await p.waitForFunction(()=>enemies.length>=2);
  await fit('#match,.hud,.tool,.controls button,#message,#game');
  await shot(p,key+'-first');
  await p.evaluate(()=>{
    sfxManager.setMuted(true);
    pausedFixture();
    function pausedFixture(){
      state.coins=1500;
      for(const [gx,gy,type,level] of [[7,3,'pierce',3],[5,4,'slow',2],[8,6,'basic',3],
           [4,6,'pierce',2],[10,4,'slow',2],[10,3,'basic',3]]){
        choose(type);
        for(let i=0;i<level;i++)build(gx,gy);
      }
      pendingSpawns=0;
      spawning=true;
      state.wave=10;
      for(const [x,y,type,dir] of [[2,5,'bug','left'],[3.14,5,'armored','left'],[4.2,5,'runner','left'],[6.7,5,'brute','left'],
        [11,4,'bug','down'],[10.4,2,'runner','right'],[7.4,2,'armored','right'],[6,2,'brute','right'],
        [4.2,2,'runner','right'],[2.6,2,'armored','right']]){
        addEnemy(type);
        const e=enemies.at(-1);
        Object.assign(e,{...gridToPx(x,y),dir,travel:x*y,slow:type==='runner'?.55:1});
      }
      running=false;
      preview=null;
      updateHUD();draw();
    }
  });
  await p.waitForTimeout(300);
  await p.evaluate(()=>draw());
  await shot(p,key+'-battle');
  await p.evaluate(()=>{
    state.lives=0;gameOver();
  });
  await p.waitForSelector('#postScore input');
  await shot(p,key+'-result');
  await p.fill('#postScore input','Test! 123');
  await tap('#postScore button');
  await p.waitForFunction(()=>document.querySelector('#postScore span').textContent.includes('Try again'));
  await tap('#postScore button');
  await p.waitForFunction(()=>document.querySelector('#scores').href.includes('highlightRank=5'));
  assert.equal(sent.at(-1).gameId,'aurora-tower-defense');
  assert.equal(sent.at(-1).name,'Test! 123');
  await tap('#next');
  assert.deepEqual(await p.evaluate(()=>[state.wave,state.level,towers.length,state.kills,state.coins]),[1,1,0,0,85]);
  await p.close();
  console.log('OK',mode,key);
}


async function campaign(browser){
  const p=await game(browser,1366,820,'off');
  await p.click('#overlay');
  // Test with ordinary purchase rules, no forced kills, damage or health.
  // The starting line is two Sun towers and one Frost. On later maps
  // cover both sides of each hairpin with alternating tower types.
  const report=await p.evaluate(()=>{
    soundtrackManager.setMuted(true);
    sfxManager.setMuted(true);
    const plans=[
      [[2,3],[6,3],[4,4],[9,4],[8,3],[3,6],[7,6],[5,3],[9,6],[10,3],[2,6],[4,3],[5,6],[7,4],[8,6],[10,6],[6,4],[3,3],[9,3],[5,4]],
      [[6,2],[6,4],[5,3],[3,2],[7,5],[4,5],[5,5],[8,3],[7,3],[3,4],[5,2],[7,2],[6,5],[9,5],[9,2],[6,3],[3,5],[9,4],[2,4],[4,4]],
      [[4,3],[6,4],[7,3],[8,4],[8,6],[6,3],[5,3],[8,3],[4,4],[5,4],[6,6],[7,6],[7,4],[10,4],[4,5],[2,3],[8,1],[3,5],[10,6],[1,3]],
    ];
    const summary=[];
    const random=Math.random;
    for(let seed=1;seed<=8;seed++){
      let value=seed*300;
      Math.random=()=>((value=Math.imul(value,1664525)+1013904223>>>0)/4294967296);
      running=false;
      start();
      let total=0,attacks=0,builds=0,spent=0;
      const stages=[];
      for(let m=0;m<3;m++){
        let step=0,used=0,highest=0;
        const actions=[];
        const plan=plans[m];
        for(let offset=0;offset<plan.length;offset+=5){
          for(let l=1;l<=3;l++)for(let j=offset;j<offset+5;j++){
            const type=['basic','basic','slow','pierce','pierce'][j%5];
            actions.push({spot:plan[j],type,cost:TOWER_CONF[type].cost*Math.max(1,l-1)});
          }
        }
        const ledger=[];
        while(running&&step<60*540){
          if(!spawning&&enemies.length===0){
            ledger.push({wave:state.wave,lives:state.lives,coins:state.coins});
            while(actions.length&&state.coins>=actions[0].cost){
              const {spot:[gx,gy],type,cost}=actions.shift();
              if(!freeLand(gx,gy))continue;
              const budget=state.coins;
              selectedTower=type;build(gx,gy);
              if(budget-state.coins!==cost)throw Error('Upgrade cost mismatch');
              used+=cost;
              builds++;
            }
            waveTimer=0;
          }
          tick(1/60);
          attacks+=bullets.length;
          highest=Math.max(highest,enemies.length);
          if(enemies.some(e=>e.reserve<-.001||e.x<0||e.y<0))throw Error('Bad target');
          step++;
        }
        spent+=used;total+=step;
        stages.push({panel,ended:state.wave,lives:state.lives,used,highest,coins:state.coins,ledger});
        if(panel!=='clear')break;
        const pts=computeScore();
        $('next').click();
        if(computeScore()!==pts+state.coins)throw Error('Duplicate wave points');
      }
      summary.push({seed,secs:Math.round(total/60),panel,kills:state.kills,leaks:state.leaks,
        score:computeScore(),builds,spent,attacks,stages});
    }
    Math.random=random;
    if(panel==='victory'){
      $('next').click();
      if(state.wave!==1||state.level!==1||state.kills!==0||state.coins!==85||checkpoint.bank)throw Error('Replay state');
    }
    return summary;
  });
  fs.writeFileSync(path.join(output,'campaign.json'),JSON.stringify(report,null,2));
  console.table(report.map(r=>({seed:r.seed,seconds:r.secs,score:r.score,kills:r.kills,leaks:r.leaks,
    builds:r.builds,result:r.panel,hp:r.stages.map(m=>m.lives).join('/')})));
  assert.ok(report.every(r=>r.panel==='victory'&&r.kills+r.leaks===700));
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
        img.src='assets/scouts/'+name+'/'+key+'.webp';
        await img.decode();
        return img;
      };
      const [spin,act,field]=await Promise.all(['spin','motion','field'].map(asset));
      const bug=['bug','runner','armored','brute'].includes(name);
      for(const [kind,image,poses,cols] of [['spin',spin,[0,9,18,28],6],
          ['motion',act,[0,7,12,21],6],['field',field,bug?[0,31,51,80]:[3,16,25,39],bug?12:8]]){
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
  assert.ok(stats.length===108&&stats.every(x=>x.overlap>.96&&x.error<44));
  await p.close();
}


async function mechanics(browser){
  const p=await game(browser,1280,780,'off');
  await p.click('#overlay');
  await p.evaluate(()=>{
    soundtrackManager.setMuted(true);
    sfxManager.setMuted(true);
    // The two neighboring Sun towers must reserve the last shot separately.
    build(2,3);build(1,3);
    addEnemy('bug');addEnemy('bug');
    for(const [i,e] of enemies.entries()){
      e.x=tile*(1.44+i*.15);e.t=(e.x/tile-.5)/11;e.hp=16;
    }
    dt=1/60;
    for(let i=0;i<15;i++)aimAndShoot();
    if(new Set(bullets.map(b=>b.target)).size!==2)throw Error('Overkill volley');
    // A runner rounding a corner remains a valid target until impact.
    towers.length=bullets.length=enemies.length=0;
    addEnemy('runner');
    const r=enemies[0];
    Object.assign(r,{x:11.46*tile,y:2.5*tile,t:10.96/11,spd:215});
    bullets.push({x:8.5*tile,y:2.5*tile,target:r,dmg:10,type:'basic',spd:420,u:0,dist:3});
    r.reserve=10;
    for(let i=0;i<36;i++){moveBullets();moveEnemies();}
    if(r.dir!=='down'||r.maxHp-r.hp!==10||bullets.length)throw Error('Corner miss');
    enemies.length=0;
    state.wave=11;
    state.kills=212;
    state.coins=260;
    nextLevel();
  });
  assert.equal(await p.evaluate(()=>computeScore()),1472);
  await p.tap('#next');
  await p.waitForFunction(()=>images.maple);
  await p.evaluate(()=>{
    addEnemy('runner');
    const e=enemies[0];
    e.x=4.5*tile;e.y=3.5*tile;e.seg=1;
    dt=1/60;moveEnemies();
    if(e.dir!=='up'||e.y>=3.5*tile)throw Error('Reverse segment');
    running=false;
    draw();
  });
  await shot(p,'map-two');
  await p.evaluate(()=>{
    state.kills+=30;state.coins+=200;state.lives=0;gameOver();
  });
  await p.tap('#next');
  assert.deepEqual(await p.evaluate(()=>[computeScore(),state.kills,state.coins,state.level,state.wave]),[1597,212,125,2,1]);
  await p.evaluate(()=>{state.wave=11;nextLevel();});
  await p.tap('#next');
  await p.waitForFunction(()=>images.snow);
  await shot(p,'map-three');
  await p.evaluate(()=>{state.wave=11;nextLevel();});
  await p.tap('#next');
  assert.deepEqual(await p.evaluate(()=>[state.wave,state.level,state.kills,computeScore()]),[1,1,0,85]);
  await p.close();
  console.log('Volley, route, score and replay checks passed');
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try{
    if(args.includes('--materials'))await materials(browser);
    else if(args.includes('--campaign')){await mechanics(browser);await campaign(browser);}
    else for(const size of sizes.slice(0,Number(process.env.COUNT)||sizes.length))await layout(browser,...size);
    assert.deepEqual(issues,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(issues,e);process.exitCode=1;});
