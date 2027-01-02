// Node 24+, Playwright and Chromium. Override the executable with CHROMIUM.
// Serve this checkout on loopback. Run the real leaderboard Functions against
// an in-memory SQLite adapter. No scores, names or ratings go to the live site.
const path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const {DatabaseSync}=require('node:sqlite');
const root=path.resolve(__dirname,'..'),db=new DatabaseSync(':memory:');
const env={DB:{prepare(sql){
  const st=db.prepare(sql);
  let args=[];
  const params=()=>sql.includes('?1')?[Object.fromEntries(args.map((v,i)=>['?'+(i+1),v]))]:args;
  return {bind(...a){args=a;return this},run(){st.run(...params());return {success:true}},first(){return st.get(...params())},all(){return {results:st.all(...params())}}}
}}};
const server=http.createServer(async (req,res)=>{
  try{
    const u=new URL(req.url,'http://localhost');
    if (u.pathname.startsWith('/api/leaderboard/')){
      const id=u.pathname.split('/').pop();
      const file=['rank','submit'].includes(id)?id:'[id]';
      const fn=require(path.join(root,'functions/api/leaderboard/',file+'.ts'));
      const post=req.method==='POST'; let data='';
      for await (const part of req) data+=part;
      const request=new Request(u,{method:req.method,body:post?data:undefined});
      const result=await fn[post?'onRequestPost':'onRequestGet']({request,env,params:{id}});
      const body=await result.text();

      res.writeHead(result.status,{'Content-Type':'application/json'}).end(body);return;
    }
    if(u.pathname.startsWith('/api/'))return res.writeHead(200,{'Content-Type':'application/json'}).end('{"ok":true,"votes":0}');
    const file=path.resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
    const ext=path.extname(file).slice(1);
    res.setHeader('Content-Type',({js:'text/javascript',css:'text/css',html:'text/html',mp3:'audio/mpeg',webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml'})[ext]||'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  }catch(e){console.error(e);res.writeHead(500).end()}
});

// Browser integration test for the checkout with the production Functions on local SQLite.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const slug='ricochet-reef';
const errors=[];
(async()=>{
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
 for(const phone of [false,true]){
  const page=await browser.newPage({hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1366,height:768}});
  page.on('pageerror',err=>errors.push(err.message));
  page.on('response',r=>{if (r.status()>=400 && r.url().startsWith(base))errors.push(r.status()+' '+r.url())});
  page.setDefaultTimeout(9000);
  await page.route('https://**',r=>r.abort());
  await page.addInitScript(()=>{
    const original=AudioContext.prototype.decodeAudioData;
    window.decoded=[];
    AudioContext.prototype.decodeAudioData=function(...args){
      return original.apply(this,args).then(audio=>{window.decoded.push(audio.duration);return audio});
    };
  });
  const press=sel=>phone?page.tap(sel):page.click(sel);
  await page.goto(base);
  assert.equal(await page.innerText('#game-count'),(await page.locator('.game-card').count())+' games');
  const featured=(await page.getAttribute('.featured .rate','data-id'))===slug;
  await page.fill('#game-search','pufferfish');await press('[data-filter=puzzle]');
  assert.equal(await page.locator('.game-card:visible').count(),1);
  assert.equal(await page.getAttribute('.game-card:visible','data-id'),slug);
  await press(featured?'.featured .play-btn':'.game-card:visible .card-play');
  await page.waitForSelector('#start');
  await press('#how');
  await press('#choices button');
  await press('#open-map');
  assert.equal(await page.locator('.islands button:disabled').count(),14);
  await press('#dismiss');
  await press('#start');
  assert.equal(await page.textContent('#level'),'First Splash');
  if(phone){
    const box=await page.locator('#table').boundingBox();
    await page.touchscreen.tap(box.x+box.width*260/640,box.y+box.height*320/900);
  }else{
    await page.keyboard.press('Space');
    await page.waitForTimeout(280);
    await page.keyboard.press('p');await page.waitForSelector('dialog[open]');
    await press('#slow');assert.equal(await page.getAttribute('#pace','aria-pressed'),'true');
    await press('#slow');await press('#motion');await press('#motion');
    await press('#choices .secondary');await press('#choices .primary');
    assert.equal(await page.textContent('#heading'),'Paused');
    await page.keyboard.press('p');
  }

  await page.waitForSelector('#entry input');
  const score=Number((await page.textContent('#combined b')).replaceAll(',',''));
  assert(score>0);
  assert.equal(await page.textContent('#heading'),'School rescued!');
  assert.equal(await page.textContent('#earned b'),await page.textContent('#combined b'));

  if(!phone){
    await page.fill('#entry input','<$$>'); await press('#entry button');
    assert.match(await page.innerText('#entry'),/Enter a name/);
  }
  await page.fill('#entry input',phone?'Phone':'Player #1');
  await press('#entry button');
  await page.waitForFunction(()=>document.querySelector('#entry').innerText.includes('Score posted'));
  const rank=new URL(await page.locator('#board').evaluate(a=>a.href)).searchParams.get('highlightRank');
  assert.equal(rank,phone?'2':'1');
  const decoded=await page.evaluate(()=>window.decoded);

  assert.equal(decoded.length,7);
  await press('#board');
  await page.waitForSelector('tr.recent');
  assert.equal(await page.innerText('#gameTitle'),'Ricochet Reef');
  assert((await page.innerText('tr.recent')).includes(score));
  assert((await page.innerText('tr.recent')).includes(phone?'Phone':'Player 1'));

  await press('#playBtn');
  assert.equal(await page.innerText('#start span'),'Continue');
  await press('#open-map');await press('#dismiss');
  await press('#start');
  assert.equal(await page.innerText('#level'),'Bubble Bouquet');
  await press('#sound');
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false');
  await press('#pace');
  await press('#action');
  await page.waitForTimeout(1620);
  await press('#action');
  await page.waitForSelector('#entry input');
  assert.equal(await page.textContent('#heading'),'School rescued!');
  const total=Number((await page.textContent('#combined b')).replaceAll(',',''));
  assert.equal(total,score+Number((await page.textContent('#earned b')).replaceAll(',','')));
  await press('#choices .secondary');assert.equal(await page.innerText('#level'),'Bubble Bouquet');
  await page.reload();
  assert.equal(await page.getAttribute('#sound','aria-pressed'),'false');
  await press('#start');assert.equal(await page.innerText('#level'),'Spring Shells');
  // The posting option never gates a replay, even outside the top 20 or offline.
  for(const offline of [false,true]){
    await page.route('**/api/leaderboard/rank?**',r=>offline?r.abort():r.fulfill({json:{rank:21}}));
    await page.evaluate(()=>localStorage.clear());
    await page.reload();
    await press('#start');await press('#action');
    await page.waitForSelector('#panel[open]');
    assert(await page.isHidden('#entry'));
    await press('#choices .primary');
    assert.equal(await page.innerText('#level'),'Bubble Bouquet');
  }
  await page.close();
  console.log(phone?'Phone':'Desktop','OK',score,total);
 }
 assert.deepEqual(errors,[]);
 await browser.close();
 server.close();db.close();
})().catch(e=>{console.error(errors,e);process.exit(1)})
