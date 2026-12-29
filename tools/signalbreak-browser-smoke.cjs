const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
const {nextOrder}=require('./signalbreak-route.cjs');
const root=path.resolve(__dirname,'..'),out=path.resolve(process.env.SIGNALBREAK_SMOKE_OUT||path.join(root,'node_modules/.cache/signalbreak/browser-smoke'));fs.mkdirSync(out,{recursive:true});
const api=[],results=[];
const crypto=require('crypto'),sources=['signalbreak/index.html','signalbreak/assets/css/game.css',...['missions','logic','campaign','render','audio','game','city','district'].map(f=>'signalbreak/assets/js/'+f+'.js')];
const sourceSnapshot=()=>sources.map(file=>({file,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,file))).digest('hex')}));
const initialSources=sourceSnapshot();
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/')){const item={method:req.method,url:url.pathname+url.search};if(url.pathname.startsWith('/api/leaderboard/'))api.push(item);let body='';req.on('data',d=>body+=d);req.on('end',()=>{if(body)item.body=JSON.parse(body);res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({rank:1,success:true}));});return;}
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end();}res.writeHead(200,{'content-type':({'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
async function tile(page,x,y,touch=false){
  await page.locator('#map').scrollIntoViewIfNeeded();
  await page.waitForTimeout(120);
  const locate=()=>page.evaluate(({x,y})=>{
    const c=document.querySelector('#map'),r=c.getBoundingClientRect(),s=SB.Game.getState(),v=SB.Game.getView(),d=Math.min(devicePixelRatio,2);
    const P=SB.Render.projection(c.width,c.height,s,{...v,panX:v.panX*d,panY:v.panY*d}),p=P.point(x,y,SB.Logic.height(s,x,y));
    return {x:r.x+p.x*r.width/c.width,y:r.y+p.y*r.height/c.height,inside:p.x>4&&p.x<c.width-4&&p.y>4&&p.y<c.height-4};
  },{x,y});
  let p=await locate();
  if(!p.inside){
    await page.locator('#center').click();
    await page.waitForTimeout(140);
    p=await locate();
  }
  await page.evaluate(p=>{window.lastTap={p,rect:document.querySelector('#map').getBoundingClientRect().toJSON(),target:document.elementFromPoint(p.x,p.y)?.id};},p);
  if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
}
async function plan(page,options){return page.evaluate(({source,options})=>Function('return ('+source+')')()(SB,SB.Game.getState(),options),{source:nextOrder.toString(),options});}
async function drive(page,touch=false,options={}){
  const actions=[];let circuit='';
  const suffix=options.delayLastExitUntil?'-late':options.exposedReplay?'-exposed':options.cleanShutdown?'-clean':options.directArchive?'-direct':options.useSiding?'-siding':options.southRelay?'-south':options.breachService?'-service':options.sequentialEscort?'-sequential':'';
  const corridor=await page.evaluate(()=>!!SB.Game.getState().evacuation);
  const crossings=[];
  for(let i=0;i<350&&await page.evaluate(()=>SB.Game.getState().phase==='player');i++){
    let p=await plan(page,options);
    if(options.delayLastExitUntil && p.kind==='extract' && await page.evaluate(turn=>{
      const s=SB.Game.getState();
      return s.turn<turn && s.squad.filter(u=>u.extracted).length===3;
    },options.delayLastExitUntil)) p={kind:'end'};
    actions.push(p);
    if(p.kind==='end'){
      if(touch)await page.locator('#end-turn').tap();else await page.locator('#end-turn').click();
      if(corridor){
        const status=await page.evaluate(()=>SB.Logic.evacuationStatus(SB.Game.getState()));
        const steps=status.groups.map(group=>group.step);
        const previous=crossings.at(-1)||steps.map(()=>0);
        if(steps.some((step,index)=>step!==previous[index])){
          crossings.push(steps);
          await page.locator('.map-wrap').screenshot({path:path.join(out,'safe-corridor'+suffix+'-crossing-'+steps.join('-')+'.png')});
        }
      }
      continue;
    }
    if(touch)await page.locator(`[data-unit="${p.actorId}"]`).tap();
    else{const idx=await page.evaluate(id=>SB.Game.getState().squad.findIndex(u=>u.id===id),p.actorId);await page.keyboard.press(String(idx+1));}
    if(p.kind==='move'&&await page.evaluate(({actorId,x,y})=>{
      const s=SB.Game.getState();return s.id==='signalbreak'&&!!SB.Logic.circuitAt(s,x,y)&&SB.Logic.preview(s,actorId,'hack',x,y).legal;
    },p)){
      await tile(page,p.x,p.y,touch);
      assert.equal(await page.evaluate(()=>SB.Game.getPreview().kind),'hack','default tap offers the breaker');
      await page.locator('#cancel').click();
    }
    const action=page.locator(`[data-action="${p.kind}"]`);
    if(touch)await action.tap();else await action.click();
    if(['move','attack','heal','hack'].includes(p.kind))await tile(page,p.x,p.y,touch);
    const shown=await page.evaluate(()=>SB.Game.getPreview());assert(shown&&shown.legal&&shown.kind===p.kind&&shown.x===p.x&&shown.y===p.y,JSON.stringify({wanted:p,shown}));
    if(touch)await page.locator('#confirm').tap();else await page.locator('#confirm').click();
    if(shown.breachLiftPreview){
      const selected=await page.evaluate(()=>{const s=SB.Game.getState(),u=SB.Logic.unit(s,SB.Game.getView().selected);return{x:u.x,y:u.y};});
      await page.keyboard.press('ArrowRight');
      const keyboard=await page.evaluate(()=>SB.Game.getPreview());
      assert.equal(keyboard.x,selected.x+1,'keyboard cursor follows the lift rider');
      assert.equal(keyboard.y,selected.y);
      await page.keyboard.press('Escape');
    }
    const current=await page.evaluate(()=>{const s=SB.Game.getState(),relay=SB.Logic.relaySiegeStatus(s);return{id:s.id,key:JSON.stringify([s.circuits||s.network,s.keyPair,relay&&!relay.secured?relay.approaches.map(a=>a.operatorId):null,s.lift?.position])};});
    if(current.key!==circuit){circuit=current.key;await page.locator('.map-wrap').screenshot({path:path.join(out,current.id+suffix+'-circuit-'+i+'.png')});}
  }
  const final=await page.evaluate(()=>({id:SB.Game.getState().id,phase:SB.Game.getState().phase,score:SB.Game.getState().score,turn:SB.Game.getState().turn,rescued:SB.Game.getState().rescued,extracted:SB.Game.getState().squad.filter(u=>u.extracted).length}));
  assert.equal(final.phase,'won');assert.equal(final.extracted,4);assert.equal(final.rescued,true);
  if(corridor)assert(await page.evaluate(()=>SB.Logic.evacuationStatus(SB.Game.getState()).done));
  await page.locator('.map-wrap').screenshot({path:path.join(out,final.id+suffix+'-won.png')});return{final,actions,crossings};
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';const browser=await chromium.launch({headless:true,executablePath:process.env.ARCADE_BROWSER||(fs.existsSync(edge)?edge:undefined),args:process.env.ARCADE_CANVAS_ONLY?['--disable-webgl']:['--enable-unsafe-swiftshader']});
  try{
    for(const[width,height]of[[320,568],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:true}),errors=[],external=[];
      page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))errors.push(m.text());});page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
      await page.goto(url+'/signalbreak/index.html');assert.deepEqual(errors,[],'boot console');await page.waitForFunction(()=>window.SB&&SB.Game);await page.screenshot({path:path.join(out,`${width}x${height}-title.png`)});
      assert(await page.evaluate(()=>!document.querySelector('#operation-picker').open&&document.querySelector('#map').getBoundingClientRect().top<innerHeight),'map starts in viewport '+width);
      assert(await page.evaluate(()=>{const a=document.querySelector('.map-wrap').getBoundingClientRect(),b=document.querySelector('#start').getBoundingClientRect();return b.top>=a.top&&b.bottom<=a.bottom&&b.left>=a.left&&b.right<=a.right;}),'title CTA fits '+width);
      await page.locator('#start').click();assert.equal(await page.evaluate(()=>SB.Game.getMode()),'playing');
      await page.keyboard.press('ArrowRight');const before=await page.evaluate(()=>({...SB.Game.getState().squad[0]}));
      assert(await page.evaluate(()=>SB.Game.getPreview().legal));assert.equal(await page.evaluate(()=>SB.Game.getState().squad[0].x),before.x,'preview does not move');
      await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>SB.Game.getState().squad[0].x),before.x+1);
      await page.locator('[data-unit="rook"]').tap();assert.equal(await page.evaluate(()=>SB.Game.getView().selected),'rook');
      await tile(page,3,6,true);assert(await page.evaluate(()=>SB.Game.getPreview()&&SB.Game.getPreview().legal),'native touch preview '+width+' '+JSON.stringify(await page.evaluate(()=>({lastTap,mode:SB.Game.getMode(),rect:document.querySelector('#map').getBoundingClientRect().toJSON()}))));await page.locator('#cancel').tap();assert.equal(await page.evaluate(()=>SB.Game.getPreview()),null);
      await tile(page,3,6,true);await page.locator('#confirm').tap();assert.equal(await page.evaluate(()=>SB.Game.getState().squad[2].x),3,'native touch move/confirm');
      await page.locator('#zoom-in').tap();assert(await page.evaluate(()=>SB.Game.getView().zoom>1));
      await page.locator('#zoom-out').tap();await page.locator('#end-turn').tap();assert.equal(await page.evaluate(()=>SB.Game.getState().turn),2);
      await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,`${width}x${height}-play.png`)});
      assert(await page.locator('.campaign').isHidden() && await page.locator('.preparation').isHidden());
      await page.locator('#pause').click();assert.equal(await page.evaluate(()=>SB.Game.getMode()),'paused');
      assert(await page.locator('.campaign').isVisible() && await page.locator('.preparation').isVisible());
      await page.locator('#start').click();
      const metrics=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,mode:SB.Game.getMode(),controls:[...document.querySelectorAll('.actions button,.confirmation button,.unit,.map-tools button')].map(b=>{const r=b.getBoundingClientRect();return{w:r.width,h:r.height};})}));assert.equal(metrics.overflow,false);metrics.controls.forEach(b=>assert(b.w>=44&&b.h>=44,'44px controls'));
      assert.deepEqual(errors,[]);assert.deepEqual(external,[]);results.push({viewport:[width,height],...metrics,errors,external});await page.close();
    }
    const page=await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true}),errors=[],dialogs=[],campaignRuns=[];
    page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))errors.push(m.text());});
    page.on('dialog',d=>{dialogs.push(d.message());d.accept('Signal QA');});
    // Delay the finale rank until the player opens another operation.
    let rankHeld=null;await page.route('**/api/leaderboard/rank?**',route=>{rankHeld=route;},{times:1});
    await page.goto(url+'/signalbreak/index.html');
    const operationIds=await page.evaluate(()=>SB.Missions.operations.map(m=>m.id));
    const fieldMedals=['First light','Prison break','Clinic lifeline','Rear guard',
      'Twin approaches','Full lift','Ward keeper','Clear frequency'];
    for(const [index,id]of operationIds.entries()){
      assert.equal(await page.evaluate(()=>SB.Game.getState().id),id);
      if(index===0){await page.locator('#prep-summary').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>SB.Game.getMode()),'title');assert(await page.locator('.preparation').evaluate(e=>e.open));await page.locator('#prep-summary').click();}
      if(index===1){
        await page.locator('#prep-summary').click();await page.locator('[data-gear="nia"]').selectOption('armor');
        assert.equal(await page.evaluate(()=>SB.Game.getState().squad[0].gear),'armor');await page.reload();assert.equal(await page.locator('[data-gear="nia"]').inputValue(),'armor');
        await page.locator('#prep-summary').click();await page.locator('[data-gear="nia"]').selectOption('standard');await page.locator('#prep-summary').click();
      }
      await page.locator('.map-wrap').screenshot({path:path.join(out,id+'-briefing.png')});await page.locator('#start').click();
      assert(await page.locator('[data-gear="nia"]').isDisabled());
      if(index<fieldMedals.length){
        assert.equal(await page.locator('#field-medal').innerText(),fieldMedals[index]);
        assert.match(await page.locator('#field-progress').innerText(),/turn 1\//i);
        assert(await page.locator('#field-mastery').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('#map').getBoundingClientRect().top+1));
      }else assert.equal(await page.locator('#field-mastery').isVisible(),false);
      const run=await drive(page,index===1||index===3||index>=4,{clearFrequency:id==='antenna-rain'});campaignRuns.push(run);
      if(index<fieldMedals.length){
        assert((await page.locator('#copy').innerText()).includes(fieldMedals[index]+' mastery +600.'));
        assert.match(await page.locator('#mastery-goal').innerText(),/SAVED MEDAL/);
      }
      if(id==='safe-corridor'){
        assert.match(await page.locator('#copy').innerText(),/Dark-feed mastery \+600/);
        assert.match(await page.locator('#mastery-goal').innerText(),/MASTERY EARNED/);
      }
      if(index===1)assert((await page.locator('#tip').innerText()).includes('registrar names the clinic'));
      if(id!=='signalbreak'){assert.equal(rankHeld,null);assert.equal(api.length,0);}
      else {
        assert.match(await page.locator('#title').innerText(),/The city answers/);
        assert.match(await page.locator('#copy').innerText(),/Campaign best/);
        const story=await page.locator('#tip').innerText();
        const score=campaignRuns.reduce((sum,run)=>sum+run.final.score,0);
        assert.equal(await page.locator('#next-operation').isVisible(),false);
        assert.match(rankHeld.request().url(),new RegExp('gameId=signalbreak-campaign&score='+score+'$'));
        await page.locator('#operation-picker summary').first().click();
        await page.locator('[data-mission="live-wire"]').click();
        await Promise.all([page.waitForResponse(r=>r.url().endsWith('/leaderboard/submit')),rankHeld.continue()]);
        assert.equal(api.length,2);assert.equal(api[0].method,'GET');assert.equal(api[1].method,'POST');
        assert.equal(api[1].body.score,score);assert.equal(api[1].body.gameId,'signalbreak-campaign');
        assert(dialogs[0].startsWith('Signalbreak campaign'));
        await page.reload();await page.locator('#operation-picker summary').first().click();
        await page.locator('#ending summary').click();assert.equal(await page.locator('#ending-copy').innerText(),story);
        await page.locator('#operation-picker summary').click();
        await page.locator('[data-mission="signalbreak"]').click();
      }
      await page.waitForFunction(n=>window.SB&&localStorage.getItem(SB.Campaign.key)&&Object.keys(JSON.parse(localStorage.getItem(SB.Campaign.key)).results).length===n,index+1);
      await page.waitForTimeout(100);await page.reload();
      assert.equal(await page.evaluate(()=>SB.Game.getMode()),'title');
      const data=await page.evaluate(()=>JSON.parse(localStorage.getItem(SB.Campaign.key)));assert(data.results[id]);
      if(index<fieldMedals.length){
        assert.equal(data.results[id].mastery,true);
        assert.match(await page.locator(`[data-mission="${id}"]`).textContent(),/MASTERY/);
      }
      if(id==='safe-corridor'){
        assert.equal(data.results[id].mastery,true);
        assert.match(await page.locator('[data-mission="safe-corridor"]').textContent(),/MASTERY/);
      }
      if(index+1<operationIds.length)assert.equal(await page.evaluate(()=>SB.Game.getState().id),operationIds[index+1]);
    }
    assert.equal(api.length,2,'first leaderboard submission requires all twenty clears');
    const campaignStorage=await page.context().storageState();
    const trained=await page.evaluate(()=>JSON.parse(localStorage.getItem(SB.Campaign.key)));assert.equal(trained.roster.nia.xp,operationIds.length);
    fs.writeFileSync(path.join(out,'earned-campaign.json'),JSON.stringify({campaignRuns,trained,dialogs,api},null,2));
    const replay=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage});
    await replay.goto(url+'/signalbreak/index.html');
    await replay.locator('#operation-picker summary').first().tap();
    await replay.locator('[data-mission="live-wire"]').tap();
    await replay.locator('#start').tap();
    const lateRun=await drive(replay,true,{delayLastExitUntil:9});
    assert.equal(lateRun.final.turn,9);
    assert.match(await replay.locator('#copy').innerText(),/First light missed/);
    assert((await replay.locator('#copy').innerText()).includes('Turn 8 deadline passed. Campaign best:'));
    assert.doesNotMatch(await replay.locator('#copy').innerText(),/mastery \+600/);
    await replay.reload();
    const savedOpening=await replay.evaluate(()=>JSON.parse(localStorage.getItem(SB.Campaign.key)).results['live-wire']);
    assert.deepEqual(savedOpening,trained.results['live-wire']);
    assert.match(await replay.locator('[data-mission="live-wire"]').textContent(),/MASTERY/);
    assert.equal(api.length,2);
    fs.writeFileSync(path.join(out,'switchyard-late-replay.json'),JSON.stringify({lateRun,savedOpening},null,2));
    await replay.locator('#operation-picker summary').tap();
    await replay.locator('[data-mission="antenna-rain"]').tap();
    await replay.locator('#start').tap();
    const exposedRun=await drive(replay,true,{exposedReplay:true});
    assert.match(await replay.locator('#copy').innerText(),/Clear frequency missed\./);
    assert(await replay.evaluate(()=>SB.Game.getState().laneHit));
    await replay.reload();
    const savedAntenna=await replay.evaluate(()=>JSON.parse(localStorage.getItem(SB.Campaign.key)).results['antenna-rain']);
    assert.deepEqual(savedAntenna,trained.results['antenna-rain']);
    assert.match(await replay.locator('[data-mission="antenna-rain"]').textContent(),/MASTERY/);
    assert.equal(api.length,2);
    fs.writeFileSync(path.join(out,'antenna-exposed-replay.json'),JSON.stringify({exposedRun,savedAntenna},null,2));
    await replay.close();
    const archive=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage});
    await archive.goto(url+'/signalbreak/index.html');await archive.locator('#operation-picker summary').tap();await archive.locator('[data-mission="paper-trail"]').tap();await archive.locator('#start').tap();
    const callsBeforePurge=api.length,endingBefore=await archive.locator('#ending-copy').textContent();
    for(let turn=1;turn<=9;turn++)await archive.locator('#end-turn').tap();
    assert.equal(await archive.locator('#title').innerText(),'Archive purged.');
    assert.match(await archive.locator('#tip').innerText(),/deadline expired before the evidence was copied/);
    assert.equal(api.length,callsBeforePurge);await archive.locator('.map-wrap').screenshot({path:path.join(out,'paper-trail-purged-phone.png')});
    await archive.locator('#start').tap();assert.equal(await archive.evaluate(()=>SB.Logic.archiveStatus(SB.Game.getState()).remaining),9);
    archive.on('dialog',d=>d.dismiss());
    await drive(archive,true,{directArchive:true});
    assert(await archive.evaluate(()=>SB.Campaign.support(JSON.parse(localStorage.getItem(SB.Campaign.key))).archive));
    await archive.locator('#operation-picker summary').tap();await archive.locator('[data-mission="signalbreak"]').tap();
    assert.match(await archive.locator('#district-report').textContent(),/sentry stood down/i);
    assert.equal(await archive.locator('#ending-copy').textContent(),endingBefore);
    await archive.locator('#start').tap();
    const cleanFinale=await drive(archive,true,{cleanShutdown:true});
    assert.match(await archive.locator('#copy').innerText(),/Clean shutdown mastery \+600/);
    assert.notEqual(await archive.locator('#tip').innerText(),endingBefore);
    fs.writeFileSync(path.join(out,'clean-shutdown.json'),JSON.stringify(cleanFinale,null,2));
    await archive.reload();assert.equal(await archive.evaluate(()=>JSON.parse(localStorage.getItem(SB.Campaign.key)).results.signalbreak.mastery),true);
    await archive.close();
    const convoy=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage});
    const convoyErrors=[];
    convoy.on('pageerror',e=>convoyErrors.push(String(e)));convoy.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))convoyErrors.push(m.text());});
    convoy.on('dialog',d=>d.dismiss());
    await convoy.goto(url+'/signalbreak/index.html');await convoy.locator('#operation-picker summary').tap();await convoy.locator('[data-mission="stolen-convoy"]').tap();await convoy.locator('#start').tap();
    const beforeEscape=api.length;
    const startConvoy=await convoy.evaluate(()=>SB.Logic.convoyStatus(SB.Game.getState()));
    for(let turn=1;turn<=startConvoy.departureTurn;turn++)await convoy.locator('#end-turn').tap();
    assert.equal(await convoy.locator('#title').innerText(),'Convoy escaped.');
    assert.match(await convoy.locator('#tip').innerText(),/civilian manifests are gone/);
    assert.equal(api.length,beforeEscape);
    await convoy.locator('.map-wrap').screenshot({path:path.join(out,'stolen-convoy-escaped-phone.png')});
    await convoy.locator('#start').tap();
    assert.deepEqual(await convoy.evaluate(()=>SB.Logic.convoyStatus(SB.Game.getState())),startConvoy);
    const sidingRun=await drive(convoy,true,{useSiding:true});
    const sidingStatus=await convoy.evaluate(()=>SB.Logic.convoyStatus(SB.Game.getState()));
    assert.equal(sidingStatus.stoppedBy,'convoy-siding');assert.equal(sidingStatus.secured,true);
    assert.deepEqual(convoyErrors,[]);await convoy.close();
    const relay=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage});
    const relayErrors=[];
    relay.on('pageerror',e=>relayErrors.push(String(e)));relay.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))relayErrors.push(m.text());});
    relay.on('dialog',d=>d.dismiss());
    await relay.goto(url+'/signalbreak/index.html');await relay.locator('#operation-picker summary').tap();await relay.locator('[data-mission="outer-relay"]').tap();await relay.locator('#start').tap();
    assert.equal(await relay.evaluate(()=>SB.Game.getState().id),'outer-relay');
    const southRelayRun=await drive(relay,true,{southRelay:true});
    const siegeStatus=await relay.evaluate(()=>SB.Logic.relaySiegeStatus(SB.Game.getState()));
    assert.equal(siegeStatus.secured,true);
    assert.deepEqual(siegeStatus.approaches.map(a=>a.controlled),[false,true]);
    assert.match(await relay.locator('#network-status').innerText(),/North gallery feed: OPTIONAL/);
    assert.match(await relay.locator('#tip').innerText(),/Vertical Breach/);
    // This loss fixture is separate from the two legal live-AI routes.
    await relay.locator('#start').tap();
    const beforeTeamLoss=api.length;
    await relay.evaluate(()=>SB.Game.getState().squad.slice(1).forEach(u=>u.hp=0));
    await relay.locator('#end-turn').tap();
    assert.equal(await relay.locator('#title').innerText(),'Relay team lost.');
    assert.match(await relay.locator('#tip').innerText(),/two living engineers/);
    assert.equal(api.length,beforeTeamLoss);
    assert.deepEqual(relayErrors,[]);await relay.close();
    const breach=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage}),breachErrors=[];
    breach.on('pageerror',e=>breachErrors.push(String(e)));breach.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))breachErrors.push(m.text());});
    breach.on('dialog',d=>d.dismiss());
    await breach.goto(url+'/signalbreak/index.html');await breach.locator('#operation-picker summary').tap();await breach.locator('[data-mission="vertical-breach"]').tap();
    assert.match(await breach.locator('#network-status').innerText(),/OPTIONAL/);await breach.locator('#start').tap();
    const serviceRun=await drive(breach,true,{breachService:true});
    const breachState=await breach.evaluate(()=>{const s=SB.Game.getState();return {lift:SB.Logic.liftStatus(s),service:s.circuits.find(c=>c.id==='breach-service').controlled};});
    assert.equal(breachState.lift.position,2);assert.equal(breachState.lift.delivered,true);assert.equal(breachState.service,true);
    assert.match(await breach.locator('#tip').innerText(),/Next: Safe Corridor/);
    assert.deepEqual(breachErrors,[]);await breach.close();
    const corridor=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage});
    const corridorErrors=[];
    corridor.on('pageerror',e=>corridorErrors.push(String(e)));corridor.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))corridorErrors.push(m.text());});
    corridor.on('dialog',d=>d.dismiss());
    await corridor.goto(url+'/signalbreak/index.html');await corridor.locator('#operation-picker summary').tap();
    await corridor.locator('[data-mission="safe-corridor"]').tap();await corridor.locator('#start').tap();
    const corridorReplay=await drive(corridor,true,{streetFeed:true,sequentialEscort:true});
    assert(await corridor.evaluate(()=>SB.Logic.turretAllied(SB.Game.getState())));
    assert.doesNotMatch(await corridor.locator('#copy').innerText(),/Dark-feed mastery/);
    assert.match(await corridor.locator('#mastery-goal').innerText(),/MASTERY EARNED/);
    assert.match(await corridor.locator('#tip').innerText(),/Next: Signalbreak\./);
    assert.equal(await corridor.locator('#next-operation').innerText(),'NEXT / Signalbreak');
    await corridor.locator('#start').tap();
    // Inject only this loss fixture, after a complete legal replay and a fresh deployment.
    const beforeEvacLoss=api.length;
    await corridor.evaluate(()=>{const s=SB.Game.getState();s.score=500;s.squad.forEach(u=>u.hp=0);});
    await corridor.locator('#end-turn').tap();assert.equal(await corridor.locator('#title').innerText(),'Signal lost.');
    await corridor.locator('#start').tap();assert(await corridor.evaluate(()=>SB.Logic.evacuationStatus(SB.Game.getState()).groups.every(g=>g.step===0)));
    assert.equal(api.length,beforeEvacLoss);assert.deepEqual(corridorErrors,[]);await corridor.close();
    fs.writeFileSync(path.join(out,'safe-corridor-replay.json'),JSON.stringify(corridorReplay,null,2));
    // Treatment fixture: represent a saved mission-boundary injury explicitly.
    const recovery=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,storageState:campaignStorage});
    await recovery.goto(url+'/signalbreak/index.html');await recovery.evaluate(()=>{const c=JSON.parse(localStorage.getItem(SB.Campaign.key));c.roster.nia.injury=2;localStorage.setItem(SB.Campaign.key,JSON.stringify(c));});await recovery.reload();
    await recovery.locator('#prep-summary').tap();const beforeRecovery=await recovery.evaluate(()=>({hp:SB.Game.getState().squad[0].maxHp,c:JSON.parse(localStorage.getItem(SB.Campaign.key))}));
    await recovery.locator('[data-treat="nia"]').tap();const afterRecovery=await recovery.evaluate(()=>({hp:SB.Game.getState().squad[0].maxHp,c:JSON.parse(localStorage.getItem(SB.Campaign.key))}));
    assert.equal(afterRecovery.hp,beforeRecovery.hp+4);assert.equal(afterRecovery.c.supplies,beforeRecovery.c.supplies-1);assert.equal(afterRecovery.c.roster.nia.injury,0);
    await recovery.locator('.preparation').screenshot({path:path.join(out,'squad-preparation-phone.png')});assert.equal(await recovery.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await recovery.close();
    // Six-size new-mission sweep with earned unlocks. No tactical state injection.
    const newMissionSweeps=[];
    for(const[width,height]of[[320,568],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]])for(const id of operationIds.slice(1)){
      const p=await browser.newPage({viewport:{width,height},hasTouch:true,storageState:campaignStorage}),logs=[],external=[];
      p.on('pageerror',e=>logs.push(String(e)));p.on('console',m=>{if(['warning','error'].includes(m.type())&&!m.text().includes('GPU stall due to ReadPixels'))logs.push(m.text());});p.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
      await p.goto(url+'/signalbreak/index.html');await p.locator('#operation-picker summary').tap();await p.locator(`[data-mission="${id}"]`).click();assert.equal(await p.locator('#operation-picker').evaluate(e=>e.open),false);await p.locator('.map-wrap').screenshot({path:path.join(out,`${id}-${width}x${height}-title.png`)});
      await p.locator('#start').scrollIntoViewIfNeeded();assert(await p.locator('#start').isVisible(),'briefing CTA reachable by scrolling');await p.locator('#start').click();const move=await p.evaluate(()=>{const s=SB.Game.getState(),u=s.squad[0];return [[1,0],[0,-1],[-1,0],[0,1]].map(([dx,dy])=>SB.Logic.preview(s,u.id,'move',u.x+dx,u.y+dy)).find(p=>p.legal);});assert(move,'reachable adjacent touch target '+id);await tile(p,move.x,move.y,true);assert(await p.evaluate(()=>SB.Game.getPreview()?.legal));await p.locator('#confirm').tap();
      const raised=await p.evaluate(()=>SB.Game.getState().heights[0]||SB.Game.getState().node);await p.locator('[data-action="attack"]').tap();await tile(p,raised.x,raised.y,true);
      const picked=await p.evaluate(()=>SB.Game.getPreview());assert.equal(picked.x,raised.x);assert.equal(picked.y,raised.y);await p.locator('#cancel').tap();
      const mastery=await p.evaluate(()=>SB.Game.getState().mastery);
      assert((await p.locator('#mastery-goal').innerText()).includes(mastery));
      await p.locator('.map-wrap').screenshot({path:path.join(out,`${id}-${width}x${height}-play.png`)});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(logs,[]);assert.deepEqual(external,[]);newMissionSweeps.push({id,width,height,logs,external});await p.close();
    }
    await page.locator('#start').click();assert.equal(await page.evaluate(()=>SB.Game.getState().score),0);
    // Loss fixture remains separate from legal-input, live-AI victories.
    await page.evaluate(()=>SB.Game.getState().squad.forEach(u=>u.hp=0));await page.locator('#end-turn').click();assert.equal(await page.evaluate(()=>SB.Game.getState().phase),'lost');
    assert.deepEqual(errors,[]);await page.close();
    const unavailable=await browser.newPage();await unavailable.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable');}}));await unavailable.goto(url+'/signalbreak/index.html');assert(await unavailable.locator('#save-warning').isVisible());await unavailable.locator('#operation-picker summary').click();assert((await unavailable.locator('#save-status').innerText()).startsWith('Saving unavailable'));await unavailable.locator('#operation-picker summary').click();await unavailable.locator('#start').click();assert.equal(await unavailable.evaluate(()=>SB.Game.getMode()),'playing');await unavailable.close();
    const offline=await browser.newPage();await offline.goto('file:///'+path.join(root,'signalbreak/index.html').replace(/\\/g,'/'));await offline.locator('#start').click();assert.equal(await offline.evaluate(()=>SB.Game.getMode()),'playing');await offline.close();
    const retina=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});await retina.goto(url+'/signalbreak/index.html');await retina.locator('#start').click();assert(await retina.evaluate(()=>{const c=document.querySelector('#map'),r=c.getBoundingClientRect();return c.width===Math.round(r.width*2)&&c.height===Math.round(r.height*2);}));await retina.screenshot({path:path.join(out,'dpr2-phone.png')});await retina.close();
    const catalog=await browser.newPage({viewport:{width:1440,height:1000}});await catalog.route('**/*',route=>route.request().url().startsWith(url)?route.continue():route.fulfill({status:204}));await catalog.goto(url+'/index.html');
    // The featured slot rotates. Verify the persistent Signalbreak listing.
    const entry=catalog.locator('.game-card[data-id="signalbreak"]');
    assert.equal(await entry.locator('.card-art').getAttribute('href'),'signalbreak/index.html');
    assert.equal(await entry.locator('.rate').getAttribute('data-id'),'signalbreak');
    assert.equal(await entry.locator('.text-link').getAttribute('href'),'leaderboard.html?gameId=signalbreak');
    assert.match(await catalog.locator('.game-card[data-id="signalbreak"] .game-description').innerText(),/20 operations/);
    assert.equal(await catalog.locator('#games .game-card').count(),16);
    assert.equal(await catalog.locator('a[href*="tidelock"]').count(),0);
    assert.equal(await catalog.locator('#games .game-card[data-id="gearwell"]').count(),1);
    await entry.scrollIntoViewIfNeeded();
    await entry.locator('.card-art img').evaluate(i=>i.decode());
    assert(await entry.locator('.card-art img').evaluate(i=>i.complete&&i.naturalWidth>0));
    await entry.screenshot({path:path.join(out,'catalog-card.png')});await catalog.close();
    const board=await browser.newPage();
    const boardResponse=board.waitForResponse(r=>r.url().includes('/api/leaderboard/signalbreak-campaign?'));
    await board.goto(url+'/leaderboard.html?gameId=signalbreak');await boardResponse;
    assert.equal(await board.locator('#gameTitle').innerText(),'Signalbreak · Campaign');
    assert.equal(await board.locator('#playBtn').getAttribute('href'),'signalbreak/index.html');await board.close();
    assert.deepEqual(sourceSnapshot(),initialSources,'runtime sources must remain unchanged throughout browser verification');
    fs.writeFileSync(path.join(out,'source-manifest.json'),JSON.stringify({at:new Date().toISOString(),sources:initialSources},null,2));
    fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({results,newMissionSweeps,api,campaignRuns,sidingRun,southRelayRun,serviceRun,dialogs,checks:'real keyboard/touch preview-confirm-cancel, raised tile picking, native-touch operations, '+campaignRuns.length+' legal-input live-AI campaign victories, alternate convoy/relay/breach routes, terminal loss and retry, earned unlock/save/reload, denied storage, delayed rank snapshot, file boot, DPR2'},null,2));console.log(JSON.stringify({viewports:results.length,newMissionViewports:newMissionSweeps.length,campaign:campaignRuns.map(r=>({...r.final,actions:r.actions.length})),siding:{...sidingRun.final,actions:sidingRun.actions.length},southRelay:{...southRelayRun.final,actions:southRelayRun.actions.length},service:{...serviceRun.final,actions:serviceRun.actions.length},checks:'PASS'}));
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
