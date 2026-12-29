// Play from the rendered controls on the browser's real display clock.
// No save files, simulation access, manual frame advance or course coordinates.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const file=pathToFileURL(process.env.RATTLETRAP_FILE||path.join(root,'rattletrap-express/index.html')).href;
const out=path.join(root,'node_modules/.cache/rattletrap-live');
const hunt=process.argv.includes('--bonus');
const [lag=90,cpu=1]=process.argv.slice(2).filter(arg=>arg!=='--bonus').map(Number);
const tag=lag+'ms-'+cpu+'x'+(hunt?'-bonus':'');
const percentile=(values,q)=>+values.slice().sort((a,b)=>a-b)[Math.floor(q*values.length)].toFixed(2);
async function tour(browser){
  const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,
    deviceScaleFactor:3,isMobile:true});
  page.setDefaultTimeout(18000);
  const cdp=await page.context().newCDPSession(page),held=new Map(),errors=[],log=[];
  if(cpu!==1)await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('requestfailed',r=>errors.push(r.url().slice(-72)));
  page.on('request',r=>{if(!/^(file|data):/.test(r.url()))errors.push(r.url().slice(0,100));});
  const buttons={};
  let stage=0,active=false,steering=false,chain=Promise.resolve();
  async function touch(key,down){
    if(held.has(key)===down)return;
    if(down)held.set(key,buttons[key]);
    const touchPoints=down?[...held.values()]:[held.get(key)];
    await cdp.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints});
    if(!down)held.delete(key);
  }
  function enqueue(action,delay=lag){
    const from=stage;
    setTimeout(()=>{
      if(!active||stage!==from)return;
      chain=chain.then(async()=>{
        if(!active||stage!==from)return;
        if(action==='jump'){
          await touch('jump',true);
          if(steering)await touch('right',false);
          enqueue('lift',48);
        }else if(action==='lift')await touch('jump',false);
        else if(action==='roll'||action==='release')await touch('roll',action==='roll');
        else if(action==='steer'){
          steering=true;
          await touch('right',true);
          await touch('roll',false);
        }else if(action==='left'||action==='right'){
          await touch(action==='left'?'right':'left',false);
          await touch(action,true);
        }
      }).catch(e=>errors.push(e.message));
    },delay);
  }
  await page.exposeFunction('cabSignal',(action,text)=>{
    if(!active)return;
    log.push([stage,action,text]);
    if(action)enqueue(text.startsWith('Hold RIGHT')?'steer':action);
  });
  await page.addInitScript(hunt=>{
    const raf=window.requestAnimationFrame.bind(window);
    window.framesSeen=[];
    let lastText='',lastAction='';
    window.requestAnimationFrame=callback=>raf(time=>{
      if(callback.name!=='frame')return callback(time);
      const start=performance.now();
      callback(time);
      const end=performance.now();
      const pad=document.getElementById('pad'),text=document.getElementById('cue').textContent;
      const action=!hunt && pad.classList.contains('bonus')?'':pad.dataset.prompt;
      if(window.onCourse)window.framesSeen.push([time,end-start,action,text,document.getElementById('elapsed').textContent]);
      if(lastText!==text||lastAction!==action){
        window.cabSignal(action!==lastAction?action:'',text);
        lastText=text;lastAction=action;
      }
    });
  },hunt);
  await page.goto(file);
  await page.tap('#sound');
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'true');
  const passed=[];
  try{
    for(stage=1;stage<=20;stage++){
      if(stage>1)await page.tap('#go');
      await page.waitForSelector('#overlay',{state:'hidden'});
      steering=false;
      for(const [i,key] of ['roll','jump','right','left'].entries()){
        const b=await page.locator('[data-key="'+key+'"]').boundingBox();
        assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=321&&b.y+b.height<=569);
        buttons[key]={id:i+1,x:b.x+b.width/2,y:b.y+b.height/2};
      }
      await page.evaluate(()=>{window.onCourse=true;window.framesSeen=[];});
      active=true;
      await touch('roll',true);
      await page.waitForSelector('#overlay:not([hidden])');
      active=false;
      await chain;
      for(const key of [...held.keys()])await touch(key,false);
      const stats=await page.evaluate(()=>{
        window.onCourse=false;
        return {frames:window.framesSeen,score:Number(document.getElementById('score').textContent),
          tickets:document.getElementById('ticketCount').textContent,
          elapsed:document.getElementById('elapsed').textContent,overflow:document.documentElement.scrollWidth>innerWidth};
      });
      const {frames,score,elapsed,overflow}=stats;
      const gaps=frames.slice(1).map(([t],i)=>t-frames[i][0]);
      const result={stage,score,elapsed,tickets:stats.tickets,n:gaps.length,p95:percentile(gaps,.95),
        peak:+Math.max(...gaps).toFixed(2),above34:gaps.filter(t=>t>34).length,
        callback95:percentile(frames.map(f=>f[1]),.95),
        longGaps:gaps.flatMap((ms,i)=>ms>34?[{
          at:frames[i][4],ms:+ms.toFixed(1),during:frames[i][3],after:frames[i+1][3],
          callbackMs:+frames[i][1].toFixed(1)
        }]:[])};
      passed.push(result);
      console.log(stage,score,elapsed,'frame interval p95',result.p95,'ms, peak',result.peak,'ms');
      assert.equal(overflow,false);
      assert.equal(score,1000*stage);
      if(hunt)assert.equal(stats.tickets,'3/3','stage '+stage+' must earn a stamp');
      assert.deepEqual(errors,[]);
    }
    assert.equal(await page.locator('#result').textContent(),'Safe at Summit Station!');
    assert.match(await page.locator('#summary').textContent(),/20\/20 toys home/);
    await page.waitForTimeout(1700);
  }finally{
    active=false;
    fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify({lag,cpu,hunt,passed,log,errors},null,2));
    await page.screenshot({path:path.join(out,tag+'.png')});
    if(passed.length<20)console.log('Last visible prompts',log.slice(-12));
  }
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser=await chromium.launch({headless:true,executablePath:process.env.ARCADE_BROWSER||(fs.existsSync(edge)?edge:undefined)});
  try{await tour(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
