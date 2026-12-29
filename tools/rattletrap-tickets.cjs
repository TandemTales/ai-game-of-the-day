// Keyboard and simultaneous CDP touch passes through the optional aerial
// routes. No save injection or state mutation. The browser receives only
// button events and a repeatable display clock.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {game}=require('./rattletrap-cues.cjs');
const R=game(),root=path.resolve(__dirname,'..');
const out=path.join(root,'node_modules/.cache/rattletrap-tickets');
const file=pathToFileURL(process.env.RATTLETRAP_FILE||path.join(root,'rattletrap-express/index.html')).href;
const marks=[
  [2730],[505,1150,1790,2440],[530,1700],[480],[],[445,1910,2650],
  [265,1090],[495,1050,1760],[150,1750],[925,1765],[260,1675],[920,1870],
  [],[225],[495,1755],[615,1635,2470],[665,1735],[],[530,1220],[]
];
// Produce a movie of held inputs in advance. The actual browser may not
// consult this simulation to correct a miss.
function movie(i,delay=20){
  const s=R.start(i),t=R.tracks[i],frames=[];
  let first=null,until=0,photo;
  for(let tick=0;tick<1400&&!s.done&&!s.falls;tick+=2){
    const {x,ground:g}=s;
    let jump=marks[i].some(a=>x>=a && x<a+20),roll=true,left=false,right=false;
    if(i===1)roll=x<2890;
    if(i===2||i===18)roll=x<625||x>=745;
    if(i===3)roll=x<735||x>=850;
    if(i===4){
      jump=s.braced||g===2&&x>=1580||g===3&&x>=1950;
      if(s.hits[0]&&x>=1110&&x<1215)roll=false;
    }
    if(i===8 && s.stuck)jump=!s.jumpHeld;
    if(i===12){
      const p=t.platforms[g];
      const start=p?.strip?R.left(p,s.time)+p.strip[0]:g===0?395:g===3?2115:Infinity;
      jump=x>=start+15 && x<start+35;
    }
    if(i===13)roll=x<640||x>=665&&!s.grace||s.hits[0]||s.dive;
    if(i===17){
      right=g===1;
      jump=g===0&&x>=665||g===1&&s.sledX>=1700;
    }
    if(i===19){
      left=s.hits[0]&&!s.hits[1];right=!left;
      jump=g===0&&x>=650||g===1&&s.vx<-330&&x<=980||g===2&&s.vx>330&&x>=715;
    }
    if(s.wing && first===null)first=tick;
    if(first!==null && tick-first===delay)until=tick+8;
    const keys={roll,jump:!!jump||tick<until,left,right};
    const last=frames.at(-1);
    if(last && Object.keys(keys).every(k=>last.keys[k]===keys[k]))last.n++;
    else frames.push({keys,n:1});
    R.step(s,keys);R.step(s,keys);
    // Pick the stills during rehearsal. Leave the actual browser inputs
    // unchanged and inspect the rider over each newly painted crossing.
    if(i===4 && s.hits[1] && s.kicking)photo??={tick:tick+46,name:'river'};
    if(i===17 && s.sledFork)photo??={tick:tick+10,name:'ice'};
  }
  assert.deepEqual([s.tickets,R.points(s),s.falls],[7,1000,0],'aerial route '+(i+1));
  return {frames,ticks:s.ticks,photo};
}
module.exports={movie};
async function run(browser,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,
    reducedMotion:touch?'reduce':'no-preference'});
  const errors=[],held=new Map(),session=await page.context().newCDPSession(page);
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('requestfailed',r=>errors.push('failed '+r.url()));
  page.on('request',r=>{if(!/^(file:|data:)/.test(r.url()))errors.push(r.url());});
  await page.addInitScript(()=>{
    let callback,now=100;
    window.requestAnimationFrame=f=>{callback=f;return 1;};
    window.advance=n=>{for(let i=0;i<n;i++)callback(now+=1000/60+1e-7);};
  });
  const click=selector=>touch?page.tap(selector):page.click(selector);
  async function close(id){
    await page.evaluate(id=>{
      window.closedPanel=new Promise(resolve=>{
        document.querySelector(id).addEventListener('close',()=>resolve(true),{once:true});
      });
    },id);
    await click(id+' .close');
    await page.evaluate(()=>window.closedPanel);
  }
  const step=n=>page.evaluate(n=>advance(n),n);
  const journal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('rattletrap-express-v1')));
  const shot=async name=>{
    await page.evaluate(async()=>{
      await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})));
    });
    const layout=await page.evaluate(()=>{
      const issues=[];
      if(document.documentElement.scrollWidth>innerWidth)issues.push('document overflows');
      for(const node of document.querySelectorAll('dialog[open],#overlay:not([hidden])')){
        if(node.scrollWidth>node.clientWidth+1)issues.push(node.id+' overflows');
      }
      const title=document.querySelector('#title').getBoundingClientRect();
      const stats=document.querySelector('.stats').getBoundingClientRect();
      if(title.right>stats.left+2)issues.push('HUD overlaps');
      return issues;
    });
    assert.deepEqual(layout,[],name+' layout');
    await page.screenshot({path:path.join(out,width+'-'+name+'.png')});
  };
  async function key(name,down){
    const names={roll:'Shift',jump:'Space',right:'ArrowRight',left:'ArrowLeft'};
    if(!touch){
      if(down)held.set(name,true);else held.delete(name);
      await page.keyboard[down?'down':'up'](names[name]);return;
    }
    if(down){
      const b=await page.locator('[data-key="'+name+'"]').boundingBox();
      assert.ok(b.y>=0 && b.y+b.height<=height+1 && b.x>=0 && b.x+b.width<=width+1,name+' offscreen');
      held.set(name,{id:{roll:1,jump:2,right:3,left:4}[name],x:b.x+b.width/2,y:b.y+b.height/2});
    }
    const touchPoints=down?[...held.values()]:[held.get(name)];
    await session.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints});
    if(!down)held.delete(name);
  }
  async function set(keys={}){
    for(const k of ['roll','jump','left','right'])if(!!keys[k]!==held.has(k))await key(k,keys[k]);
  }
  async function pauseControl(selector){
    if(!touch)return page.keyboard.press('p');
    if(!held.size)return click(selector);
    const box=await page.locator(selector).boundingBox();
    const second={id:5,x:box.x+box.width/2,y:box.y+box.height/2};
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...held.values(),second]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[second]});
  }
  await page.goto(file);
  if(process.argv.includes('--nonstop')){
    // Watch only visible HUD state for this tour. In particular, Roll is
    // up at the mail sack and must be pressed anew between stages 2 and 3.
    const speed=touch?50:100;
    const read=()=>page.evaluate(()=>{
      const text=id=>document.getElementById(id).textContent;
      const down=[...document.querySelectorAll('[data-key].down')].map(b=>b.dataset.key);
      return {stage:+text('num'),points:+text('score'),strip:text('ticketCount'),
        clear:!document.getElementById('overlay').hidden,clock:text('elapsed'),down};
    });
    await step(1);await click('#route');await click('#through');
    await page.selectOption('#speed',String(speed));
    await click('#routes button:first-of-type');await step(1);
    const stops=[];
    for(let i=0;i<20;i++){
      let skip=0;
      if(i%4===0){
        if(i){await set();await click('#go');await step(1);}
      }else{
        if(i===2)assert.ok(!held.has('roll'));
        await set({roll:held.has('roll')});await step(28);
        // Roll alone may cross the cut, even when other fingers are down.
        await set({roll:true,jump:true,left:true});await step(41);
        const next=await read();
        assert.equal(next.stage,i+1);
        assert.deepEqual(next.down,['roll'],'controls carried to stage '+(i+1));
        assert.doesNotMatch(next.clock,/0\.00 s$/);
        skip=1; // The first frame has already rolled.
      }
      for(const {keys,n} of movie(i).frames){
        await set(keys);await step(n*100/speed-skip);skip=0;
      }
      const result=await read();
      assert.deepEqual([result.stage,result.points,result.strip,result.clear],
        [i+1,(i+1)*1000,'3/3',i%4===3],'Nonstop arrival '+(i+1));
      if(result.clear){
        stops.push(result.stage);await step(90);
        assert.equal((await read()).stage,i+1);
        assert.ok(await page.locator('#reunion').isVisible());
      }
    }
    await set();
    assert.deepEqual(stops,[4,8,12,16,20]);assert.deepEqual(errors,[]);
    assert.match(await page.textContent('#stamp'),/Golden Pip/);
    console.log(width,touch?'touch':'keyboard',speed+'% Nonstop, 15 transfers, five reunions, 20,000 and Golden Pip');
    await page.close();return;
  }
  await page.evaluate(()=>{
    const step=RX.step;
    RX.step=(s,k)=>{step(s,k);window.rider=s;};
    const at=RX.ghostAt;
    window.ghostSamples=0;
    RX.ghostAt=(run,t)=>{const p=at(run,t);if(p)ghostSamples++;return p;};
  });
  await step(1);
  if(!touch){
    // Space operates a Tab-selected button. Once movement starts it must
    // jump instead, including when running without Shift.
    await page.keyboard.press('Tab');
    if(!await page.locator('#sound:focus').count())await page.keyboard.press('Tab');
    assert.equal(await page.locator('#sound:focus').count(),1);
    await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');await step(1);
    assert.equal(await page.locator('#sound:focus').count(),1);
    assert.equal(await page.evaluate(()=>rider.ticks),0);
    await page.keyboard.press('Space');
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    await set({right:true});await step(20);await page.keyboard.press('Space');await step(4);
    assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
    assert.equal(await page.evaluate(()=>rider.ground),-1);
    await set();await click('#sound');await click('#retry');await step(1);
  }
  if(process.argv.includes('--rescue')){
    // Take the low route, file the partial postcard and use its recovery
    // links after a reload. There is no journal injection in this test.
    await set({roll:true});await step(368);await set({jump:true});await step(65);await set();
    assert.equal(await page.textContent('#score'),'750');
    assert.equal(await page.textContent('#ticketCount'),'1/3');
    for(const i of [1,2,3]){
      await click('#go');await step(1);
      for(const {keys,n} of movie(i).frames){await set(keys);await step(n);}
      await set();
    }
    await step(96);
    assert.match(await page.getAttribute('#reunion','aria-label'),/3 of 4 toys returned/);
    await shot('lost');
    await page.reload();await step(1);await click('#route');
    await click('#jumpTo button:last-child');
    assert.match(await page.textContent('#lost'),/Rescue Teddy/);
    assert.match(await page.textContent('#missing'),/Catch the caboose/);
    await shot('hunt');
    await click('#missing');await step(1);
    assert.equal(await page.textContent('#num'),'01');
    await click('#route');await click('#lost');await step(1);
    assert.equal(await page.textContent('#num'),'01');
    for(const {keys,n} of movie(0).frames){await set(keys);await step(n);}
    await set();
    assert.match(await page.textContent('#stamp'),/Region pin earned/);
    assert.equal(await page.textContent('#score'),'4000');
    await click('#route');await click('#jumpTo button:last-child');
    assert.match(await page.getAttribute('#passengers','aria-label'),/4 of 4 toys returned/);
    assert.ok(await page.isHidden('#lost')&&await page.isHidden('#missing'));
    assert.equal((await journal()).cards[4].best,0);
    assert.ok(await page.isEnabled('#routes button:nth-of-type(5)'));
    assert.deepEqual(errors,[]);
    console.log(width,'Teddy missing, reload, ticket and rescue links, replay, 4,000 and Junction pin');
    await page.close();return;
  }
  await click('#guide');await shot('help');await close('#help');
  await click('#sound');
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true');
  await click('#route');await shot('empty');await close('#map');
  // A thumb staying on Roll must survive a second finger pausing the ride.
  // Letting go while paused or focusing another window must end the hold.
  for(const mode of ['hold','release','blur']){
    await click('#retry');await step(1);await set({roll:true});await step(48);
    const before=await page.evaluate(()=>[rider.ticks,rider.x,rider.vx]);
    assert.equal(before[0],96);
    if(mode==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    else await pauseControl('#pause');
    if(mode==='release')await set();
    await step(36);
    assert.equal(await page.locator('#overlay').isVisible(),true);
    assert.deepEqual(await page.evaluate(()=>[rider.ticks,rider.x,rider.vx]),before);
    await pauseControl('#go');await step(46);
    assert.equal(await page.locator('#overlay').isVisible(),false);
    assert.deepEqual(await page.evaluate(()=>[rider.rollHeld,rider.hits[0]]),[mode==='hold',mode==='hold']);
    await set();
  }
  await click('#retry');
  for(let i=0;i<20;i++){
    const tour=movie(i);
    if(i)await click('#go');
    await step(1);
    let predicted=0;
    for(const {n,keys} of tour.frames){
      await set(keys);
      const before=tour.photo?(tour.photo.tick-predicted)/2:0;
      if(before>0 && before<=n){
        await step(before);
        await shot(tour.photo.name);
        if(n>before)await step(n-before);
      }else await step(n);
      predicted+=n*2;
      if(predicted>tour.ticks+1)throw Error('Bad duration');
    }
    await set();
    const state=await page.evaluate(()=>[rider.index,rider.ticks,rider.tickets,rider.falls,rider.done,RX.points(rider)]);
    assert.deepEqual(state,[i,tour.ticks,7,0,true,1000],width+' stage '+(i+1)+' '+state);
    const book=await journal();
    assert.equal(book.runs[i].best,tour.ticks);
    assert.equal(book.runs[i].stamp,true);
    assert.equal(book.cards[i].best,1000);
    assert.equal(book.runs[i].trail.length,Math.ceil(tour.ticks/6));
    if(i%4===3){
      assert.equal(await page.locator('#award').isVisible(),true);
      await page.evaluate(async()=>{
        const img=new Image();img.src=RX.gallery.src('badges');await img.decode();
      });
      await step(100);
      await shot('pin-'+(i+1));
    }else if(i===0){
      assert.equal(await page.locator('#punches canvas.caught').count(),3);
      await shot('first');
    }
  }
  assert.equal(await page.locator('#score').textContent(),'20000');
  assert.match(await page.locator('#stamp').textContent(),/Golden Pip/);
  await click('#rank');
  assert.match(await page.locator('#message').textContent(),/20000 points saved here/);
  assert.equal(await page.locator('#submit').isVisible(),false);
  await shot('score');
  await close('#board');
  await click('#go');await shot('map');
  assert.equal(await page.locator('#pins canvas').count(),6);
  assert.equal(await page.locator('#missing').isVisible(),false);
  assert.equal(await page.locator('#routes button:disabled').count(),0);
  assert.equal(await page.locator('#routes button .vista').count(),20);
  await click('#jumpTo button:last-child');await shot('collection');
  await page.locator('#map').evaluate(el=>{el.scrollTop=0;});
  await click('#ghost');await click('#through');await page.selectOption('#speed','50');
  await click('#routes button:first-of-type');
  await step(1);await set({right:true});await step(105);await set();
  assert.equal(await page.evaluate(()=>rider.ticks),105);
  assert.ok(await page.evaluate(()=>ghostSamples)>30);
  await shot('ghost');
  await click('#pause');await step(30);await shot('pause');
  assert.equal(await page.locator('#rest').isVisible(),true);
  assert.equal(await page.evaluate(()=>rider.ticks),105);
  assert.equal(await page.inputValue('#pauseSpeed'),'50');
  await click('#go');await step(1);await step(10);
  assert.equal(await page.evaluate(()=>rider.ticks),115);
  await click('#pause');await page.selectOption('#pauseSpeed','75');
  await step(60);
  assert.equal(await page.evaluate(()=>rider.ticks),115);
  await click('#go');await step(1);await step(20);
  assert.equal(await page.evaluate(()=>rider.ticks),145);
  await click('#route');
  assert.equal(await page.inputValue('#speed'),'75');
  await page.selectOption('#speed','50');await close('#map');
  await page.reload();
  const saved=await journal();
  assert.ok(saved.showGhost&&saved.through&&saved.speed===50);
  assert.ok(saved.runs.every(run=>run.stamp&&run.trail.length));
  assert.equal(saved.index,0);
  await page.evaluate(()=>{
    const step=RX.step;
    RX.step=(s,k)=>{step(s,k);window.rider=s;};
  });
  await step(1);await set({roll:true});
  await step(598);await set({roll:true,jump:true});await step(9);
  await set({roll:true});await step(142);
  assert.ok(await page.evaluate(()=>rider.done));
  assert.equal(await page.locator('#overlay').isVisible(),false);
  await step(70);
  assert.equal(await page.evaluate(()=>rider.index),1);
  assert.ok(await page.evaluate(()=>rider.rolling));
  await set();await shot('nonstop');
  // Holding Roll without jumping repeats the first baggage-car miss.
  // Offer slower play once, without changing the player's chosen speed.
  await click('#pause');await page.selectOption('#pauseSpeed','100');await click('#again');
  await step(1);await set({roll:true});await step(114);
  assert.equal(await page.evaluate(()=>rider.falls),1);
  assert.equal(await page.textContent('#callout'),'Jump at the edge!');
  await step(110);
  assert.equal(await page.evaluate(()=>rider.falls),2);
  assert.equal(await page.textContent('#callout'),'Pause Ⅱ to slow the ride');
  assert.equal((await journal()).speed,100);
  await shot('speed-hint');
  await step(108);
  assert.equal(await page.evaluate(()=>rider.falls),3);
  assert.equal(await page.textContent('#callout'),'Jump at the edge!');
  await set();await click('#pause');await page.selectOption('#pauseSpeed','50');await click('#again');
  await step(1);await set({roll:true});await step(448);await set();
  assert.equal(await page.evaluate(()=>rider.falls),2);
  assert.equal(await page.textContent('#callout'),'Jump at the edge!');
  assert.equal((await journal()).speed,50);
  assert.deepEqual(errors,[]);
  console.log(width,touch?'touch, reduced motion':'keyboard','20 stamps, six pins, 20,000, reload, race, 50%, 75%, held and released inputs on pause, blur, nonstop and retry hints passed');
  await page.close();
}
if(require.main===module){
  const {chromium}=require('playwright');
  fs.mkdirSync(out,{recursive:true});
  (async()=>{
    const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
    const browser=await chromium.launch({headless:true,executablePath:process.env.ARCADE_BROWSER||(fs.existsSync(edge)?edge:undefined)});
    try{
      const width=process.argv.slice(2).find(arg=>!['--nonstop','--rescue'].includes(arg));
      if(width&&!['390','1366'].includes(width))throw Error('Expected width 390 or 1366');
      for(const [w,h,t] of [[390,844,true],[1366,768,false]]){
        if(!width||Number(width)===w)await run(browser,w,h,t);
      }
    }finally{await browser.close();}
  })().catch(e=>{console.error(e);process.exitCode=1;});
}
