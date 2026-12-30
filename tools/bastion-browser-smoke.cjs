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
const output=path.join(root,'.wrangler',process.env.ARCHIVE||'bastion-'+mode);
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
  await p.goto(base+'/bastion-builder/?models='+models);
  if(issues.length)throw Error(issues[0]);
  await p.waitForFunction(()=>typeof sculptures!=='undefined'&&typeof start==='function'&&images.courtyard.naturalWidth);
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
  await tap('#armoryBtn');
  await p.waitForFunction(m=>viewer.dataset.source===(m==='live'?'live':'cycles'),mode);
  await tap('[data-id="reaper"]');
  await p.waitForTimeout(390);
  await shot(p,key+'-study');
  await tap('#turn');
  await tap('#right');
  await p.keyboard.press('Escape');
  await tap('#lesson');
  await p.waitForFunction(()=>running);
  const checkBoard=()=>fit('#game,#hud,#tools button,.controls button,#seal,header a,#toolbar,#timer');
  const place=async()=>{
    const {x,y}=await p.evaluate(()=>{
      const [x,y,w,h]=plan[placementHistory.length];
      const b=canvas.getBoundingClientRect();
      return {x:b.left+(vertical?ROWS-y-h/2:x+w/2)*tile,y:b.top+(vertical?x+w/2:y+h/2)*tile};
    });
    await p.touchscreen.tap(x,y);
  };
  await checkBoard();
  await shot(p,key+'-guide');
  for(let i=0;i<10;i++){
    await place();
    assert.equal(await p.evaluate(()=>placementHistory.length),i+1);
    if(i===3||i===8){
      await tap('#undoBtn');await place();
      assert.equal(await p.evaluate(()=>placementHistory.length),i+1);
    }
    if(w===390&&(i===4||i===7)){
      const portrait=i===7;
      await p.setViewportSize(portrait?{width:w,height:h}:{width:h,height:w});
      await p.waitForFunction(v=>vertical===v&&vertical===(playfield.clientHeight>playfield.clientWidth),portrait);
    }
  }
  await checkBoard();
  assert.deepEqual(await p.evaluate(()=>[state.bricks,walls.length,cannons.length,isKeepEnclosed(),...cannons.map(c=>c.enclosed)]),[16,32,2,true,true,true]);
  await shot(p,key+'-fort');
  await tap('#finishTurnBtn');
  await tap('#pauseBtn');
  const time=await p.evaluate(()=>state.time);
  await p.waitForTimeout(138);
  assert.equal(await p.evaluate(()=>state.time),time);
  await tap('#next');
  await tap('#speed');
  await p.waitForFunction(()=>ships.length>=2);
  await checkBoard();
  await shot(p,key+'-first');
  await p.evaluate(()=>{
    running=false;
    const basic=ships[0];
    ships.length=0;
    for(const [x,y,shipType,vx] of [[3,3,'basic',1],[17,10,'dreadnought',-1],[4,11,'airship',1],
        [17,4,'boss',-1],[9,1.55,'airship',1],[12,12.5,'basic',-1]]){
      ships.push({...basic,...gridToPx(x,y),shipType,vx,isBoss:shipType==='boss',serial:x,hp:86,maxHp:100});
    }
    state.wave=4;state.remaining=ships.length;
    for(const [x,y] of [[7,4],[12,4],[7,9],[12,9]])placeCannon(x,y);
    checkFort();
    for(let i=0;i<3;i++)burnCell(6-i,7-i);
    for(const wall of walls)if(wall.gx===6)wall.hp=16;
    updateHUD();
    draw();
  });
  await p.waitForTimeout(200);
  await p.evaluate(()=>draw());
  await shot(p,key+'-battle');
  await p.evaluate(()=>gameOver());
  await p.waitForSelector('#postScore input');
  await shot(p,key+'-result');
  await p.fill('#postScore input','Test! 123');
  await tap('#postScore button');
  await p.waitForFunction(()=>document.querySelector('#postScore span').textContent.includes('Try again'));
  await tap('#postScore button');
  await p.waitForFunction(()=>document.querySelector('#scores').href.includes('highlightRank=5'));
  assert.equal(sent.at(-1).gameId,'bastion-builder');
  assert.equal(sent.at(-1).name,'Test! 123');
  await tap('#next');
  assert.deepEqual(await p.evaluate(()=>[state.wave,state.keepHP,walls.length,cannons.length,state.kills,state.bricks]),[1,500,0,0,0,60]);
  await p.close();
  console.log('OK',mode,key);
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
        img.src='assets/armory/'+name+'/'+key+'.webp';
        await img.decode();
        return img;
      };
      const [spin,act,field]=await Promise.all(['spin','motion','field'].map(asset));
      const columns=name==='gun'?9:name==='keep'?6:8;
      for(const [kind,image,poses,cols] of [['spin',spin,[0,9,18,28],6],
          ['motion',act,[0,7,12,21],6],['field',field,name==='gun'?[1,19,37,63]:name==='keep'?[0,5,13,19]:[0,19,28,38],columns]]){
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
  assert.ok(stats.length===72&&stats.every(x=>x.overlap>.96&&x.error<44));
  await p.close();
}


// Seeded campaigns using legal wall rotations, patches and cannon placements.
// Run combat without waiting for real time or opening scoring dialogs.
async function campaign(browser){
  const p=await game(browser,1366,820,'off');
  await p.click('#overlay');
  const trials=await p.evaluate(()=>{
    let seed=34;Math.random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
    finish=()=>{gameOverHandled=true;running=false;};
    buttons=()=>{};instructions=()=>{};impact=()=>{};
    draw=()=>{}; updateHUD=()=>{};updateUndoBtnState=()=>{};drawCurrentPreview=()=>{};
    const trials=[];
    const ring=r=>{
      const cells=[];
      for(let x=10-r;x<=10+r;x++) for(let y=7-r;y<=7+r;y++) if (Math.abs(x-10)===r||Math.abs(y-7)===r) cells.push([x,y]);
      return cells;
    };
    function build(r,force) {
      const edge=ring(r);
      const need=()=>edge.filter(([x,y])=>!hasWallAt(x,y));
      for(let i=0;i<60 && need().length;i++){
        let best={score:.5};
        for(let j=0;j<4 && currentPiece;j++){
          for (const [gx,gy] of need())for(const [dx,dy] of currentPiece){
            const x=gx-dx,y=gy-dy;
            if(!canPlacePiece(x,y,currentPiece)) continue;
            let score=0;
            for(const [u,v]of currentPiece){
              const d=Math.max(Math.abs(x+u-10),Math.abs(y+v-7));
              score+=d===r?1:(d>r?-.28:-.65);
            }
            if(score>best.score)best={x,y,score,piece:currentPiece};
          }
          currentPiece=rotatePiece(currentPiece);
        }
        if(best.piece){
          currentPiece=best.piece;placeWall(best.x,best.y);advancePiece();
        } else {
          if(state.bricks<2||!force)break;
          selectedTool='patch';
          const [gx,gy]=need()[0];hoverCell={gx,gy};
          if(!canPatch(gx,gy))break;
          finalizePlacement();
        }
      }
    }
    function guns(r,n=100){
      const cells=[];
      for(let x=11-r;x<9+r;x+=2)for(let y=8-r;y<6+r;y+=2)if (canPlaceCannon(x,y))cells.push([x,y]);
      cells.sort(([a,b],[c,d])=>Math.hypot(a-9,b-6)-Math.hypot(c-9,d-6));
      for (const [x,y] of cells.slice(0,n)) placeCannon(x,y);
    }
    for(let t=0;t<16;t++){
      Object.assign(state,{wave:1,keepHP:500,kills:0,time:0,placedWalls:0});
      walls.length=cannons.length=ships.length=bullets.length=0;
      clearBurnedCells();startBuild();gameOverHandled=false;running=true;
      const log=[];
      for(let wave=1;wave<=8 && running;wave++) {
        if(wave<=2){
          build(4,true);guns(4);
          if(wave===2)build(7,false);
        } else {
          if(wave===3)build(4,true);
          build(7,true);guns(7);
        }
        checkFort();
        let gunsReady=cannons.filter(c=>c.enclosed).length;
        startBattle();dt=t<8?1/60:1/31;
        let i=0;
        while (running && state.phase==='battle'&& i++<9000){
          state.time+=dt;aimCannons(dt);shipsAct(dt);moveBullets(dt);handleCollisions();if(running)updatePhase(dt);
        }
        log.push([gunsReady,state.keepHP].join('/'));
      }
      trials.push({waves:log.length,win:state.wave===9,health:state.keepHP,history:log});
    }

    running=false;return trials;
  });
  for(const trial of trials)console.log(trial.win?'Cleared':'Lost',trial.history.join(' '));
  assert.ok(trials.filter(t=>t.win).length>=12);
  await p.close();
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
