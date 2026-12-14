const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const root = path.resolve(__dirname,'..'), id = 'the-fifth-bell';
const out = path.join(root,'node_modules/.cache/fifth-bell');
fs.mkdirSync(out,{recursive:true});
const errors = [], calls = [];
let rejectRank = false;
const server = http.createServer((req,res) => {
  const url = new URL(req.url,'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    let data = '';
    req.on('data', part => data += part);
    req.on('end', () => {
      const input = data ? JSON.parse(data) : Object.fromEntries(url.searchParams);
      calls.push([req.method,url.pathname,input]);
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(rejectRank ? {} :
        {ok:true,gameId:input.gameId,score:Number(input.score),rank:4}));
    });
    return;
  }
  const file = path.resolve(root,'.'+url.pathname);
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  const mime = {'.js':'text/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml'};
  res.writeHead(200,{'Content-Type':mime[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
async function run() {
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = await chromium.launch({headless:true,executablePath:fs.existsSync(edge)?edge:undefined});
  const base = 'http://127.0.0.1:'+server.address().port;
  try {
    for (const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]]) {
      const touch = width < 1000;
      const p = await browser.newPage({viewport:{width,height}, hasTouch:touch});
      p.setDefaultTimeout(5000);
      p.on('pageerror',e=>errors.push(String(e)));
      p.on('console',m=>{if (['warning','error'].includes(m.type())) errors.push(m.text());});
      p.on('request',r=>{if(!r.url().startsWith(base+'/') && !/^(file:|data:)/.test(r.url())) errors.push(r.url());});
      const press = selector => touch ? p.tap(selector) : p.click(selector);
      const pick = (group,n) => press('#'+group+' button:nth-child('+n+')');
      const read = selector => p.locator(selector).textContent();
      async function shot(name) {
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),width+' overflow '+name);
        await p.screenshot({path:path.join(out,width+'-'+name+'.png'),fullPage:true});
      }
      await p.goto(base+'/'+id+'/index.html');
      await shot('start');
      assert.equal(await p.isDisabled('#case1'),true);
      await press('#prove');
      assert.match(await read('#feedback'),/aisle/);
      await pick('seats',1);
      await pick('people',1);
      await pick('seats',2);
      await pick('people',2);
      await press('summary');
      await pick('answer',3);
      await press('#prove');
      assert.equal(await read('#score'),'Total 1000');
      await press('#continue');
      await press('#prove');
      assert.match(await read('#feedback'),/Iris/);
      await pick('tree',1);
      assert.match(await read('#caption'),/Neither/);
      await pick('seats',3);
      assert.match(await read('#caption'),/Both/);
      await press('summary'); await pick('answer',3);
      await press('#prove');
      assert.equal(await read('#score'),'Total 2000');
      await pick('swap',2); await pick('tree',2); await pick('seats',1);
      await p.reload();
      assert.match(await read('#caption'),/Neither/);
      assert.match(await read('#cue'),/Second crossing/);
      await shot('exchange');
      await pick('answer',4);
      await press('#prove');
      assert.match(await read('#feedback'),/1000 points/);
      await shot('proof');
      await press('#trace'); await press('#prove');
      assert.match(await read('#feedback'),/850 points/);
      assert.equal(await read('#score'),'Total 2000');
      if (width===1440) {
        await press('#sound');
        await press('#play');
        await p.waitForFunction(()=>document.querySelector('#cue').textContent.includes('Bow'));
        await press('#sound');
        await p.locator('#prev').focus(); await p.keyboard.press('ArrowLeft');
        assert.match(await read('#cue'),/Second crossing/);
        rejectRank = true;
        await press('#submit'); await p.getByText(/Ranking unavailable/).waitFor();
        assert.equal(await p.isVisible('#post'),false);
        await press('#close'); rejectRank = false;
        await press('#submit'); await p.fill('#name','Jo');
        await press('#post button'); await p.getByText(/Score posted/).waitFor();
        assert.deepEqual(calls.map(c=>c[0]),['GET','GET','POST']);
        assert.deepEqual(calls.slice(1),[['GET','/api/leaderboard/rank',{gameId:id,score:'2000'}],
          ['POST','/api/leaderboard/submit',{gameId:id,score:2000,name:'Jo'}]]);
        await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
        await p.goto(pathToFileURL(path.join(root,id,'index.html')).href);
        assert.match(await read('#saved'),/in memory/);
        await pick('seats',1); await pick('people',1); await pick('seats',2); await pick('people',2);
        await p.locator('#prove').focus(); await p.keyboard.press('Enter');
        assert.equal(await read('#score'),'Total 750');
        await press('#submit'); assert.match(await read('#rankText'),/local score/);
      }
      await p.close();
      console.log(width, 'passed');
    }
    assert.deepEqual(errors,[]);
    if (process.argv.includes('--catalog')) {
      const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await page.goto(base+'/index.html');
      for(const selector of ['.featured','li[data-id="'+id+'"]','li[data-id="turntide-links"]']) {
        const game = selector.includes('turntide')?'turntide-links':id;
        const el = page.locator(selector);
        assert.equal(await el.locator('.rate[data-id="'+game+'"] button').count(),5);
        assert.ok(await el.locator('a[href="leaderboard.html?gameId='+game+'"]').count());
        assert.ok(await el.locator('a[href="'+game+'/index.html"]').count());
      }
      await page.locator('.feature-visual img').evaluate(img=>img.decode());
      await page.tap('.featured .play-btn');
      await page.waitForSelector('#stage svg');
      console.log('Catalog feature, Play, art, rating and leaderboard links passed');
    }
  } finally {await browser.close();}
}
server.listen(0,'127.0.0.1',()=>run().catch(e=>{console.error(e,errors);process.exitCode=1;}).finally(()=>server.close()));
