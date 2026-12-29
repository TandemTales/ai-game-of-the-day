const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const routes = require('./turntide-routes.cjs');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'node_modules/.cache/turntide-links/browser');
const api = [];
const errors = [];
const ext = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript',
  '.webp':'image/webp', '.woff2':'font/woff2', '.glb':'model/gltf-binary' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/leaderboard/')) {
    let data = '';
    req.on('data', part => { data += part; });
    req.on('end', () => {
      api.push({ path: url.pathname, method: req.method, query: Object.fromEntries(url.searchParams), body: data ? JSON.parse(data) : null });
      res.writeHead(200, { 'Content-Type':'application/json' }).end(JSON.stringify({ ok: true, rank: 1 }));
    });
    return;
  }
  const file = path.resolve(root, '.' + url.pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': ext[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
function observe(page) {
  page.on('pageerror', err => errors.push(String(err)));
  page.on('console', msg => { if (['warning','error'].includes(msg.type())) errors.push(msg.text()); });
  page.on('request', req => { if (!/^(http:\/\/127\.0\.0\.1|file:|data:)/.test(req.url())) errors.push(req.url()); });
}
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('turntide-links-tour-v1')));
async function startGolf(page, size) {
  await page.waitForFunction(() => document.getElementById('tilly').dataset.driver &&
    document.getElementById('steamer').dataset.driver);
  assert(await page.locator('#play-tour').isVisible());
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (size) {
    await page.screenshot({ path: path.join(out, 'title-' + size + '.png') });
    await page.click('#open-guide');
    await page.waitForFunction(() => document.getElementById('demonstrate').dataset.driver);
    await page.click('[data-demo="1"]');
    assert.match(await page.locator('#lesson').innerText(), /chip clears gaps/);
    await page.click('[data-demo="2"]');
    assert.match(await page.locator('#lesson').innerText(), /shallow water/);
    await page.keyboard.press('Escape');
    assert(await page.locator('#guide').isHidden());
    await page.click('#clubhouse');
    await page.waitForFunction(() => document.getElementById('model').dataset.driver === 'film');
    assert.equal(await page.locator('#pieces option').count(), 13);
    assert(await page.locator('#gallery').evaluate(el => el.scrollWidth <= el.clientWidth));
    const choices = await page.locator('#pieces option').evaluateAll(opts => opts.map(o => o.value));
    for (const name of size === '390x844' ? choices : ['tilly']) {
      await page.selectOption('#pieces',name);
      await page.waitForFunction(id => {
        const model = document.getElementById('model');
        return model.dataset.name === id && model.dataset.driver === 'film';
      },name);
      await page.locator('#model').press('ArrowRight');
      assert.equal(await page.locator('#rotate').getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('#motion').getAttribute('aria-pressed'),'false');
      await page.click('#rotate');
    }
    await page.click('#gallery .dismiss');
  }
  await page.click('#play-tour');
  await page.waitForFunction(() => {
    const {keeper,terrain} = document.getElementById('chart').dataset;
    return keeper === 'film' && terrain === 'film';
  });
  assert.equal((await saved(page)).lie.strokes, 0);
}
async function checkTourPosition(page, island, id) {
  console.log('Charting',id,island);
  assert.equal(await page.locator('#hole-number').textContent(),
    island + ' · Hole ' + String(id).padStart(2, '0') + ' of 20');
}
async function checkScore(page, strokes, note = '') {
  assert.equal(await page.locator('#chart-strokes').innerText(), strokes + (strokes === 1 ? ' stroke' : ' strokes'));
  assert.equal(await page.locator('#strokes').textContent(), String(strokes));
  assert.equal(await page.locator('#score-note').isVisible(), Boolean(note));
  if (note) assert.equal(await page.locator('#score-note').innerText(), note);
}
async function aimStroke(page, route, touch, options = {}) {
  const [club, angle, power, spin] = route;
  const aim = await page.evaluate(({ angle }) => {
    const saved = JSON.parse(localStorage.getItem('turntide-links-tour-v1'));
    const lie = saved ? saved.lie : TL.Links.start(TL.holes[0], 0);
    const r = angle * Math.PI / 180;
    const dx = Math.cos(r), dy = Math.sin(r);
    const roomX = dx > 0 ? (715 - lie.x) / dx : (5 - lie.x) / dx;
    const roomY = dy > 0 ? (445 - lie.y) / dy : (5 - lie.y) / dy;
    const distance = Math.min(Math.abs(roomX), Math.abs(roomY));
    return { x: lie.x + distance * dx, y: lie.y + distance * dy };
  }, { angle });
  const canvas = page.locator('#chart');
  await canvas.scrollIntoViewIfNeeded();
  const bounds = await canvas.boundingBox();
  const x = bounds.x + aim.x / 720 * bounds.width;
  const y = bounds.y + aim.y / 450 * bounds.height;
  if (touch) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  const action = async selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  await action('#' + club);
  const spinControl = page.locator('#backspin');
  if (club === 'chip' && await spinControl.isVisible() &&
      (await spinControl.getAttribute('aria-pressed') === 'true') !== (spin === 'back')) {
    await action('#backspin');
  }
  const slider = page.locator('#power');
  await slider.focus();
  await slider.press('Home');
  if (options.keyboard) {
    for (let i = 1; i < power; i++) await slider.press('ArrowRight');
  } else {
    await slider.fill(String(power));
  }
  assert.equal(await slider.inputValue(), String(power));
}
async function playStroke(page, route, touch, options = {}) {
  await aimStroke(page, route, touch, options);
  if (options.keyboard) { await page.locator('#chart').focus(); await page.keyboard.press('Space'); }
  else if (touch) await page.locator('#strike').tap();
  else await page.locator('#strike').click();
  if (options.rotate) {
    const originalSize = page.viewportSize();
    await page.setViewportSize({width:844, height:390});
    await page.waitForFunction(() => document.querySelector('.controls #power'));
    assert(await page.locator('#strike').isDisabled(), 'Rotated during the outgoing stroke');
    assert.match(await page.locator('#strength').textContent(), /21 yd to sand/);
    assert(await page.locator('#ground-read').isHidden());
    assert(await page.locator('#carry-key').isHidden());
    await page.setViewportSize(originalSize);
  }
  if (options.reload) await page.reload();
  await page.waitForFunction(() => !document.getElementById('strike').disabled || !document.getElementById('result-panel').hidden);
  return saved(page);
}
async function checkPhonePower(page, route, expectedSurface) {
  const originalSize = page.viewportSize();
  await page.setViewportSize({ width:320, height:568 });
  await aimStroke(page, route, true);
  const slider = page.locator('#power');
  // Approach from the desk below the chart, with the range close to the top.
  await slider.evaluate(el => {
    el.blur();
    window.scrollBy(0, el.getBoundingClientRect().top - 60);
  });
  const box = await slider.boundingBox();
  const touch = await page.context().newCDPSession(page);
  const y = Math.round(box.y + box.height / 2);
  // Native dragging follows the centre of the thumb, between the two
  // inner ends of the track. Exercise it with real touch events.
  const inset = await slider.evaluate(el => 1 + parseFloat(getComputedStyle(el).getPropertyValue('--ball-size')) / 2);
  for (const [index, fraction] of [.4, .8, (route[2]-1) / 99].entries()) {
    await touch.send('Input.dispatchTouchEvent', {
      type:index === 0 ? 'touchStart' : 'touchMove',
      touchPoints:[{x:Math.floor(box.x + inset + (box.width-2*inset) * fraction), y}]
    });
    const track = await slider.boundingBox();
    const chart = await page.locator('#chart').boundingBox();
    assert(Math.abs(track.y - box.y) <= 1, 'Track stays beneath the finger throughout a drag');
    assert(chart.y >= -1 && chart.y + chart.height <= 569, 'Entire plotted shot visible during drag');
  }
  await touch.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
  await touch.detach();
  assert.match(await page.locator('#strength').textContent(), expectedSurface);
  const power = Number(await slider.inputValue());
  assert(Math.abs(power - route[2]) <= 1, `Touch expected ${route[2]}%, got ${power}%`);
  assert(await page.evaluate(() => {
    const chart = document.getElementById('chart').getBoundingClientRect();
    const slider = document.getElementById('power').getBoundingClientRect();
    return chart.top >= -1 && chart.bottom <= innerHeight && slider.top >= 0 && slider.bottom <= innerHeight;
  }), 'Chart and power range visible together on the small phone');
  const step = power === 100 ? -1 : 1;
  await slider.press(step > 0 ? 'ArrowRight' : 'ArrowLeft');
  assert.equal(Number(await slider.inputValue()), power + step);
  await page.tap(step > 0 ? '#power-less' : '#power-more');
  assert.equal(Number(await slider.inputValue()), power);
  await page.tap(step > 0 ? '#power-more' : '#power-less');
  assert.equal(Number(await slider.inputValue()), power + step);
  await page.setViewportSize(originalSize);
}
async function checkFlatsForecast(page, tee, route, expected, outcome) {
  await page.evaluate(data => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(data)), tee);
  await page.reload();
  await aimStroke(page, route, true);
  const forecast = await page.locator('#ground-read').textContent();
  assert.match(forecast, expected);
  if (route[0] === 'skip') {
    await page.evaluate(() => {
      const draw = TL.draw;
      window.flightTargets = {};
      TL.draw = (canvas, hole, state, view) => {
        if (view.moving) {
          const phase = view.afterBounce ? 'second' : view.impact ? 'landed' : 'first';
          const target = view.flightTarget;
          window.flightTargets[phase] = target ? {x:target.x, y:target.y, kind:target.kind} : null;
        }
        draw(canvas, hole, state, view);
      };
    });
  }
  const journal = await playStroke(page, route, true);
  if (route[0] === 'skip') {
    const targets = await page.evaluate(() => window.flightTargets);
    assert.equal(targets.first.kind, journal.lastStroke.firstKind);
    assert.deepEqual(targets.second, journal.lastStroke.secondTouch);
    assert.equal(targets.landed, null);
  }
  assert.equal(journal.lastStroke.penalty, outcome.penalty);
  if (outcome.firstKind) assert.equal(journal.lastStroke.firstKind, outcome.firstKind);
  assert.equal(journal.lie.qualified, outcome.open);
  const receipt = await page.locator('#last-shot').textContent();
  assert(receipt.includes(forecast), receipt);
  await page.reload();
  assert.equal(await page.locator('#last-shot').textContent(), receipt);
  return journal;
}
async function checkTernhookChipPower(page, tee) {
  const originalSize = page.viewportSize();
  await page.setViewportSize({ width:320, height:568 });
  for (const level of [0, 1]) {
    await page.evaluate(journal => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(journal)),
      {...tee, lie:{...tee.lie, level}});
    await page.reload();
    await aimStroke(page, ['chip',0,28], true);
    const marks = await page.evaluate(() => {
      const canvas = document.getElementById('chart');
      const bounds = canvas.getBoundingClientRect();
      const ctx = canvas.getContext('2d');
      const slider = document.getElementById('power');
      const {fillText} = ctx;
      let carry, warning;
      ctx.fillText = function(text,x,y,...rest) {
        if (text.startsWith('Carry ')) {
          const point = this.getTransform().transformPoint({x,y});
          carry = [point.x * bounds.width / canvas.width, point.y * bounds.height / canvas.height];
        }
        if (text === 'Direct splash' || text === 'Rolls into water') warning = text;
        return fillText.call(this,text,x,y,...rest);
      };
      try {
        return [29,30,34,35,59,60,71,72].map(power => {
          carry = warning = null;
          slider.value = power;
          slider.dispatchEvent(new Event('input', {bubbles:true}));
          return {power,carry,warning};
        });
      } finally {
        ctx.fillText = fillText;
      }
    });
    assert.deepEqual(marks.map(mark => mark.warning),
      [null,'Rolls into water','Rolls into water','Direct splash','Direct splash','Direct splash','Direct splash',null]);
    for (let i = 0; i < marks.length; i += 2) {
      const [before,after] = marks.slice(i,i+2);
      assert(before.carry && after.carry, 'Carry readout appears on both sides of each power step');
      assert(Math.hypot(after.carry[0]-before.carry[0],after.carry[1]-before.carry[1]) < 30,
        `Carry readout jumps across the chart at ${before.power} to ${after.power}% (tide ${level})`);
    }
  }
  await page.setViewportSize(originalSize);
}
async function checkContextLoss(browser, base) {
  const page=await browser.newPage({viewport:{width:1260,height:800}});
  const problems=[];
  page.on('pageerror',err=>problems.push(String(err)));
  page.on('console',m=>{if (m.type()==='error') problems.push(m.text());});
  try {
    await page.addInitScript(()=>{
      const getContext=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(...args) {
        const ctx=getContext.apply(this,args);
        if (args[0]==='webgl2' && ctx) window.linksContext=ctx;
        return ctx;
      };
    });
    const link=base+'/turntide-links/index.html?view=3d';
    const waitForDriver=(id,kind)=>page.waitForFunction(({id,kind})=>
      document.getElementById(id).dataset.driver===kind,{id,kind});
    const waitForChart=kind=>page.waitForFunction(kind=>{
      const {terrain,keeper}=document.getElementById('chart').dataset;
      return terrain===kind && keeper===kind && !document.getElementById('strike').disabled;
    },kind);
    await page.goto(link);
    await waitForDriver('tilly','mesh');
    await waitForDriver('steamer','mesh');
    await page.click('#play-tour');
    await waitForChart('mesh');
    await page.screenshot({path:path.join(out,'live-course.png')});
    const settled=await page.evaluate(()=>{
      const gl=window.linksContext;
      const loss=gl.getExtension('WEBGL_lose_context');
      const button=document.getElementById('strike');
      button.click();
      if(!button.disabled || !loss)throw Error('No active stroke or loss extension');
      loss.loseContext();
      return JSON.parse(localStorage.getItem('turntide-links-tour-v1')).lie;
    });
    assert(settled.qualified && settled.strokes===1);
    await waitForChart('film');
    assert.deepEqual((await saved(page)).lie,settled);
    await page.screenshot({path:path.join(out,'recovered-course.png')});
    await page.click('#collection');
    await waitForDriver('model','film');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#gallery',{state:'hidden'});
    await page.locator('#power').fill('66');
    await page.locator('#chart').press('Space');
    await page.waitForSelector('#result-panel',{state:'visible'});
    assert((await saved(page)).lie.holed);
    await page.click('#advance');
    await waitForChart('film');
    assert.equal((await saved(page)).holeId,2);
    await page.reload();
    await waitForChart('mesh');
    assert.deepEqual(problems,[]);
    console.log('PASS: live title, 3D course, graphics loss during the backswing, saved lie, film gallery, second stroke, next hole and WebGL reload.');
  } finally { await page.close(); }
}
async function run() {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: process.env.ARCADE_BROWSER ||
      (fs.existsSync(edge) ? edge : undefined), args: ['--enable-unsafe-swiftshader'] });
    const rootURL = 'http://127.0.0.1:' + server.address().port;
    if (process.argv.includes('--context-loss')) {
      await checkContextLoss(browser,rootURL);
      return;
    }
    if (process.argv.includes('--models')) {
      await require('./turntide-models.cjs')(browser,rootURL,path.join(out,'models'));
    }
    const url = rootURL + '/turntide-links/index.html?view=art';
    const sizes = [[320,568],[390,844],[844,390],[768,1024],[1440,900],[3840,2160]];
    for (const [width,height] of sizes) {
      const page = await browser.newPage({ viewport: { width,height }, hasTouch: width < 1000 });
      observe(page);
      await page.goto(url);
      await startGolf(page, width + 'x' + height);
      console.log('Playing first hole at '+width+'x'+height);
      await checkScore(page, 0);
      assert.equal(await page.locator('#water-readout').innerText(), 'Hits rail');
      if (width === 320 || width === 390) {
        for (const selector of ['#chart-view', '#power', '#brief', '#strike']) {
          assert(await page.locator(selector).evaluate(el => {
            const r = el.getBoundingClientRect();
            return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight;
          }), selector + ' in view before any scrolling at ' + width);
        }
      }
      await page.screenshot({ path: path.join(out, width + 'x' + height + '.png') });
      // Cross the first bank threshold, then change club and aim without shooting.
      const bankRead = page.locator('#water-readout');
      await page.evaluate(() => {
        const draw = TL.draw;
        TL.draw = (canvas, hole, lie, view) => {
          window.bankYards = view.bankLabel;
          draw(canvas, hole, lie, view);
        };
      });
      await page.locator('#left').click();
      await page.locator('#tee-reset').click();
      assert.equal(await page.locator('#power').inputValue(), '54');
      await page.locator('#power').fill('46');
      assert.equal(await bankRead.innerText(), 'Add power');
      assert.equal(await page.evaluate(() => window.bankYards), '');
      await page.locator('#power').press('ArrowRight');
      assert.equal(await bankRead.innerText(), 'Hits rail');
      assert.equal(await page.evaluate(() => window.bankYards), '19 yd');
      await page.locator('#chip').click();
      assert.equal(await bankRead.innerText(), 'Putt needed');
      assert.equal(await page.locator('label[for="power"]').innerText(), width <= 740 ? 'Chip power' : 'Power');
      await aimStroke(page, ['putt', 0, 54], width < 1000);
      assert.equal(await bankRead.innerText(), 'Misses rail');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#book summary').click();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#book summary').click();
      assert.match(await page.locator('#flag-range').textContent(), /41 yd to cup/);
      assert.match(await page.locator('#strength').textContent(), /22 yd on flat turf/);
      const bank = await playStroke(page, routes.bell[0], width < 1000);
      await checkScore(page, 1);
      assert.equal(bank.lastStroke.contact.kind, 'bank');
      assert.equal(await bankRead.innerText(), 'Cup open');
      assert.match(await page.locator('#last-shot').textContent(), /Last putt · 21 yd rolled/);
      assert(await page.locator('#last-contact-key').isVisible());
      assert(await page.locator('#chart-view').evaluate(view => {
        const rect = view.getBoundingClientRect();
        return rect.top >= -1 && rect.bottom <= innerHeight + 1;
      }), 'Heading and chart visible after stroke at ' + width);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({path:path.join(out, 'shot-read-' + width + 'x' + height + '.png')});
      await page.reload();
      await checkScore(page, 1);
      assert.equal(await bankRead.innerText(), 'Cup open');
      assert.match(await page.locator('#last-shot').textContent(), /21 yd rolled/);
      for (const stroke of routes.bell.slice(1)) await playStroke(page, stroke, width < 1000);
      await checkScore(page, 3, 'Birdie');
      assert(await page.locator('#result-best').isHidden());
      await page.locator('#book summary').click();
      await page.locator('#replay').click();
      await checkScore(page, 0);
      await playStroke(page, ['putt', 180, 95], width < 1000);
      await checkScore(page, 2, 'Last shot +1 penalty');
      await page.screenshot({path:path.join(out, 'score-penalty-' + width + 'x' + height + '.png')});
      await page.reload();
      await checkScore(page, 2, 'Last shot +1 penalty');
      await playStroke(page, routes.bell[0], width < 1000);
      await checkScore(page, 3);
      for (const stroke of routes.bell.slice(1)) await playStroke(page, stroke, width < 1000);
      await checkScore(page, 5, 'Bogey');
      assert.match(await page.locator('#result-copy').innerText(), /Bogey · 5 strokes/);
      assert.match(await page.locator('#result-best').innerText(), /Fewest strokes · 3 \(Birdie\).*Highest score · 1,350 points/);
      assert.match(await page.locator('#cards li').first().textContent(), /best 3 strokes \(Birdie\)/);
      await page.reload();
      assert.equal(await page.locator('#chart').getAttribute('aria-disabled'), 'true');
      assert.match(await page.locator('#chart').getAttribute('aria-label'), /Bogey, 5 strokes.*Next tee · The Dune Lip/);
      assert.equal(await page.locator('#notice').textContent(), 'Completed scorecard restored.');
      await page.close();
    }
    const recovery = await browser.newPage({ viewport: { width:320, height:568 }, hasTouch:true });
    observe(recovery);
    await recovery.goto(url);
    await startGolf(recovery);
    await recovery.locator('#power').fill('46');
    await recovery.locator('#strike').tap();
    await recovery.waitForFunction(() => !document.getElementById('strike').disabled);
    const recoveryAim = await recovery.locator('#bearing').textContent();
    assert.equal(await recovery.locator('#water-readout').innerText(), 'Hits rail');
    await recovery.reload();
    assert.equal(await recovery.locator('#bearing').textContent(), recoveryAim);
    await recovery.locator('#power').fill('4');
    await recovery.locator('#strike').tap();
    await recovery.waitForFunction(() => !document.getElementById('strike').disabled);
    assert.equal((await saved(recovery)).lie.qualified, true);
    await recovery.close();
    const page = await browser.newPage({ viewport: { width:390, height:844 }, hasTouch: true });
    observe(page);
    await page.goto(url);
    await startGolf(page);
    await page.locator('#chart').focus();
    const angle = await page.locator('#bearing').textContent();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await page.locator('#bearing').textContent(), angle);
    const order = ['bell','dune','raftLow','highQuay'];
    let journal;
    for (const [i, name] of order.entries()) {
      await checkTourPosition(page, 'Gull Post', i + 1);
      if (name === 'dune') {
        await checkPhonePower(page, ['chip',-7,60], /yd to sand/);
        await page.evaluate(() => {
          const draw = TL.draw;
          const ctx = document.getElementById('chart').getContext('2d');
          const fillText = ctx.fillText;
          let yardage;
          ctx.fillText = function(text, ...args) {
            if (/\byd\b/.test(text)) yardage = text;
            return fillText.call(this, text, ...args);
          };
          TL.draw = (canvas, hole, state, view) => {
            yardage = '';
            draw(canvas, hole, state, view);
            window.duneAim = {first:view.touchdown, splash:view.landingSplash, rollout:view.rollout, yardage};
          };
        });
        await aimStroke(page, ['chip',29,50], true);
        const glance = await page.evaluate(() => window.duneAim);
        assert.equal(glance.first.kind, 'rail');
        assert.equal(glance.splash.kind, 'splash');
        assert(glance.splash.y > glance.first.y && !glance.rollout);
        await aimStroke(page, ['chip',180,100], true);
        assert.match(await page.evaluate(() => window.duneAim.yardage), /35 yd.*off chart/i);
        await aimStroke(page, routes.dune[0], true);
        assert.match(await page.evaluate(() => window.duneAim.yardage), /21 yd/);
        assert.match(await page.locator('#ground-read').textContent(), /3 yd roll to turf.*slope/i);
        await page.locator('#putt').tap();
        assert.equal(await page.evaluate(() => window.duneAim.yardage), '');
        assert(await page.locator('#ground-read').isHidden());
      }
      if (i === 2) {
        const original = await saved(page);
        await page.evaluate(() => {
          const draw = TL.draw;
          window.sawHeldSplash = false;
          TL.draw = (canvas, hole, state, view) => {
            draw(canvas, hole, state, view);
            const hit = view.impact;
            if (hit?.kind === 'splash' && hit.age >= 4 && hit.age < 18 &&
                view.ball.x === hit.x && view.ball.y === hit.y) window.sawHeldSplash = true;
          };
        });
        const miss = await playStroke(page, ['putt', -6, 54], true);
        assert.equal(miss.lie.strokes, 2);
        assert.equal(miss.lie.level, 1);
        assert.equal(miss.lastStroke.contact.kind, 'splash');
        assert(await page.evaluate(() => window.sawHeldSplash), 'Show the splash before resetting the ball and raising the water');
        await page.evaluate(tee => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(tee)), original);
        await page.reload();
      }
      for (const [j, stroke] of routes[name].entries()) {
        const openingChip = name === 'dune' && j === 0;
        journal = await playStroke(page, stroke, true, { reload: i === 0 && j === 0, keyboard: openingChip, rotate: openingChip });
        if (name === 'dune' && j === 0) {
          await page.reload();
          assert.match(await page.locator('#last-shot').textContent(), /sand.*3 yd rolled.*turf/i);
          assert.match(await page.locator('#brief').textContent(), /Cup open.*putt to the flag/);
        }
        if (i === 2 && j === 0) {
          assert.equal(journal.lie.level,1);
          assert(journal.lie.marked);
          assert.match(await page.locator('#notice').textContent(), /Pontoon carried/);
          await page.screenshot({ path: path.join(out, 'pontoon-ride.png') });
        }
      }
      assert(journal.lie.holed && journal.lie.marked, 'completion and stamp ' + name + ': ' + JSON.stringify(journal.lie));
      if (i < 3) {
        await page.locator('#advance').tap();
        await page.reload();
      }
    }
    assert.equal(journal.lie.passage, 'quay');
    assert.equal(await page.locator('#total').textContent(), '5,600');
    await page.locator('#book summary').tap();
    await page.locator('#keeper').fill('Gull QA');
    await page.locator('#post').tap();
    await page.waitForFunction(() => document.getElementById('board-message').textContent.includes('Score posted'));
    assert.deepEqual(api.map(item => [item.method,item.path]), [['GET','/api/leaderboard/rank'],['POST','/api/leaderboard/submit']]);
    assert.deepEqual(api[0].query, { gameId:'turntide-links',score:'5600' });
    assert.deepEqual(api[1].body, { gameId:'turntide-links',score:5600,name:'Gull QA' });
    await page.locator('#book').screenshot({ path: path.join(out,'scorecard.png') });
    await page.locator('#hole-picker').selectOption('4');
    await page.locator('#replay').tap();
    for (const stroke of routes.drainSand) journal = await playStroke(page, stroke, true);
    assert(journal.lie.holed && journal.lie.passage === 'sandbar');
    await page.reload();
    assert.equal((await saved(page)).cards[4].leastStrokes, 2);
    assert.equal(await page.locator('#total').textContent(), '5,600');
    // A journal written by the four-hole build has no entry for a fifth tee.
    await page.evaluate(() => {
      const key = 'turntide-links-tour-v1';
      const legacy = JSON.parse(localStorage.getItem(key));
      delete legacy.entries[5];
      localStorage.setItem(key, JSON.stringify(legacy));
    });
    await page.reload();
    await page.locator('#advance').tap();
    const orchard = ['windfall', 'bargeLow', 'spillways', 'sluiceHigh'];
    for (const [i, name] of orchard.entries()) {
      const id = i + 5;
      await checkTourPosition(page, 'Orchard Steps', id);
      const tee = await saved(page);
      assert.equal(tee.holeId, id);
      assert.equal(tee.lie.level, i < 2 ? 0 : 1);
      fs.writeFileSync(path.join(out, 'tee-' + id + '.json'), JSON.stringify(tee));
      if (id === 7) await aimStroke(page, ['chip',157,59], true);
      for (const [width,height] of sizes) {
        await page.setViewportSize({ width,height });
        await page.evaluate(() => window.scrollTo(0,0));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.screenshot({ path: path.join(out, 'orchard-' + id + '-' + width + 'x' + height + '.png') });
        if (id === 7) {
          assert.match(await page.locator('#ground-read').textContent(), /3 yd roll into the spillway/);
          assert.match(await page.locator('#carry-key').textContent(), width <= 740 ? /First contact/ : /yd to turf.*3 yd roll into the spillway/);
          await page.locator('#backspin').tap();
          assert.match(await page.locator('#ground-read').textContent(), /<1 yd roll.*holds the catch green/);
          await page.locator('.play-layout').screenshot({path:path.join(out, 'catch-green-' + width + 'x' + height + '.png')});
          await page.locator('#backspin').tap();
        }
      }
      await page.setViewportSize({width:390, height:844});
      if (id === 7) {
        const missed = await playStroke(page, ['chip',157,59], true);
        assert.deepEqual([missed.lastStroke.contact.kind, missed.lie.strokes], ['splash',2]);
        await page.reload();
        assert.match(await page.locator('#last-shot').textContent(), /3 yd rolled.*Penalty drop/);
        await aimStroke(page, ['chip',155,40], true);
        assert.match(await page.locator('#ground-read').textContent(), /Lands in the spillway/);
        await playStroke(page, ['chip',157,57], true);
        assert.match(await page.locator('#notice').textContent(), /either bank.*backspin/);
        await page.reload();
        assert.match(await page.locator('#brief').textContent(), /either bank.*backspin/);
        await playStroke(page, ['chip',0,6,'back'], true);
        await playStroke(page, ['chip',145,48,'back'], true);
        assert.match(await page.locator('#brief').textContent(), /From this bank/);
        const recovered = await playStroke(page, ['chip',335,47,'back'], true);
        assert(recovered.lie.qualified, 'A checked return from the west bank opens the cup');
        await page.evaluate(original => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(original)), tee);
        await page.reload();
      }
      for (const [j, stroke] of routes[name].entries()) {
        journal = await playStroke(page, stroke, true);
        if (!journal.lie.holed) {
          await page.reload();
          assert.deepEqual((await saved(page)).lie, journal.lie);
        }
        if ((id === 6 && j === 1) || (id === 7 && j === 0) || (id === 8 && journal.lie.poolFed && !journal.lie.holed)) {
          await page.locator('.chart-panel').screenshot({ path: path.join(out, 'orchard-action-' + id + '-' + j + '.png') });
        }
      }
      assert(journal.lie.holed && journal.lie.marked, name + ' ' + JSON.stringify(journal.lie));
      assert.equal(journal.cards[id].leastStrokes, routes[name].length);
      if (id < 8) await page.locator('#advance').tap();
    }
    await page.locator('#book summary').tap();
    assert.match(await page.locator('#passage').textContent(), /Gull Post and Orchard Steps are open/);
    assert.equal(await page.locator('#book-count').textContent(), '8 / 20 holes');
    const score = Object.values(journal.cards).reduce((sum, card) => sum + card.points, 0);
    await page.locator('#keeper').fill('Orchard QA');
    await page.locator('#post').tap();
    await page.waitForFunction(() => document.getElementById('board-message').textContent.includes('Score posted'));
    assert.deepEqual(api.slice(2).map(item => item.method), ['GET','POST']);
    assert.deepEqual(api[2].query, { gameId:'turntide-links',score:String(score) });
    assert.deepEqual(api[3].body, { gameId:'turntide-links',score,name:'Orchard QA' });
    await page.locator('#book').screenshot({ path: path.join(out, 'orchard-scorecard.png') });
    await page.locator('#hole-picker').selectOption('6');
    await page.locator('#replay').tap();
    for (const [i, name] of ['bargeDrain', 'spillways', 'sluiceLow'].entries()) {
      assert.equal((await saved(page)).lie.level, 0);
      for (const stroke of routes[name]) journal = await playStroke(page, stroke, true);
      assert(journal.lie.holed && journal.lie.marked, 'low-tide replay of ' + name);
      assert.equal(journal.lie.strokes, routes[name].length);
      if (i === 0) assert.equal(journal.cards[6].points, 1350);
      if (i < 2) await page.locator('#advance').tap();
    }
    await page.reload();
    assert.equal((await saved(page)).cards[8].points, 1450);
    assert.equal(await page.locator('#total').textContent(), '11,100');
    // The eight-hole release saved no entry for Mill. Advance from its result panel.
    await page.evaluate(() => {
      const key = 'turntide-links-tour-v1';
      const legacy = JSON.parse(localStorage.getItem(key));
      delete legacy.entries[9];
      localStorage.setItem(key, JSON.stringify(legacy));
    });
    await page.reload();
    await page.locator('#advance').tap();
    const mill = ['wheel', 'raceLow', 'beamHigh', 'hoistHigh'];
    for (const [i, name] of mill.entries()) {
      const id = i + 9;
      await checkTourPosition(page, 'Tinwhistle Mill', id);
      const tee = await saved(page);
      assert.equal(tee.holeId, id);
      assert.equal(tee.lie.level, i < 2 ? 0 : 1);
      fs.writeFileSync(path.join(out, 'tee-' + id + '.json'), JSON.stringify(tee));
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        await page.evaluate(() => window.scrollTo(0,0));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.screenshot({path: path.join(out, 'mill-' + id + '-' + width + 'x' + height + '.png')});
      }
      await page.setViewportSize({width:390,height:844});
      for (const [j, stroke] of routes[name].entries()) {
        let deckForecast;
        if (id === 11 && j < 2) {
          await aimStroke(page, stroke, true);
          deckForecast = await page.locator('#deck-key').textContent();
          assert.match(deckForecast, j === 0 ? /empty deck to lower berth/i : /under beam to upper berth.*18 yd/i);
          if (j === 1) {
            for (const [width,height] of sizes) {
              await page.setViewportSize({width,height});
              await page.locator('#chart').scrollIntoViewIfNeeded();
              assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
              await page.screenshot({path:path.join(out, 'headstock-ride-' + width + 'x' + height + '.png')});
            }
            await page.setViewportSize({width:390,height:844});
          }
        }
        journal = await playStroke(page, stroke, true);
        await page.locator('.chart-panel').screenshot({path: path.join(out, 'mill-action-' + id + '-' + j + '.png')});
        await page.reload();
        assert.deepEqual((await saved(page)).lie, journal.lie);
        if (deckForecast) assert((await page.locator('#last-shot').textContent()).includes(deckForecast));
      }
      assert(journal.lie.holed && journal.lie.marked, name + ' ' + JSON.stringify(journal.lie));
      assert.equal(journal.cards[id].leastStrokes, routes[name].length);
      if (id < 12) await page.locator('#advance').tap();
    }
    const oldMillJournal = await saved(page);
    delete oldMillJournal.entries[13];
    await page.locator('#book summary').tap();
    assert.equal(await page.locator('#book-count').textContent(), '12 / 20 holes');
    assert.match(await page.locator('#passage').textContent(), /fitted your wedge/);
    const millTotal = Object.values(journal.cards).reduce((sum, card) => sum + card.points, 0);
    assert.equal(millTotal, 16600);
    await page.locator('#keeper').fill('Mill QA');
    await page.locator('#post').tap();
    await page.waitForFunction(() => document.getElementById('board-message').textContent.includes('Score posted'));
    assert.deepEqual(api.slice(4).map(item => item.method), ['GET','POST']);
    assert.deepEqual(api[4].query, {gameId:'turntide-links',score:String(millTotal)});
    assert.deepEqual(api[5].body, {gameId:'turntide-links',score:millTotal,name:'Mill QA'});
    await page.locator('#book').screenshot({path: path.join(out, 'mill-scorecard.png')});
    await page.locator('#hole-picker').selectOption('1');
    await page.locator('#replay').tap();
    await page.reload();
    journal = await playStroke(page, ['chip',0,30,'back'], true);
    assert(journal.lie.backspinUnlocked);
    assert(Math.abs(journal.lie.x - 256.3) < 1, 'earned wedge checked the rollout on Gull Post');
    assert.equal(journal.cards[12].stamp, true);
    await page.locator('#book summary').tap();
    await page.locator('#hole-picker').selectOption('10');
    await page.locator('#replay').tap();
    journal = await playStroke(page, ['putt',-23,35], true);
    assert.equal(journal.lie.strokes, 2);
    assert.equal(journal.lie.qualified, false);
    assert.match(await page.locator('#notice').textContent(), /outgoing race swept/);
    await page.screenshot({path:path.join(out,'mill-low-outfall.png')});
    journal = await playStroke(page, ['putt',-37,21], true);
    assert(journal.lie.raceReversed);
    journal = await playStroke(page, ['putt',0,55], true);
    assert(journal.lie.qualified);
    assert.equal(await page.locator('#total').textContent(), '16,600');
    await page.evaluate(old => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(old)), oldMillJournal);
    await page.reload();
    assert.equal(await page.locator('#book-count').textContent(), '12 / 20 holes');
    await page.locator('#advance').tap();
    const flatsRoutes = [['poleLow', 'poleHigh'], ['glassSkip', 'glassSkip'], ['reedLow', 'reedHigh'], ['buoyLow', 'buoyHigh']];
    for (const [i, byTide] of flatsRoutes.entries()) {
      const id = i + 13;
      await checkTourPosition(page, 'Glassbird Flats', id);
      const tee = await saved(page);
      const route = routes[byTide[tee.lie.level]];
      assert.equal(tee.holeId, id);
      assert.equal(await page.locator('#skip').isVisible(), id >= 14);
      fs.writeFileSync(path.join(out, 'tee-' + id + '.json'), JSON.stringify(tee));
      if (id === 13 || id === 14) {
        const clean = {penalty:false, open:false}, wet = {penalty:true, open:false};
        if (id === 13) {
          const aligned = await checkFlatsForecast(page, tee, route[0], /West bank/, clean);
          const partial = await checkFlatsForecast(page, aligned, ['putt',0,30], /Partway across/, clean);
          await checkFlatsForecast(page, partial, ['putt',0,54], /Stone crossing/, {penalty:false, open:true});
          await checkFlatsForecast(page, tee, ['chip',0,94], /West entry needed/, clean);
          assert.match(await page.locator('#brief').textContent(), /west bank with a chip/);
          assert.equal(await page.locator('#chip').getAttribute('aria-pressed'), 'true');
        } else {
          await checkPhonePower(page, ['skip',0,65], /yd to shallow water/);
          await checkTernhookChipPower(page, tee);
          await checkFlatsForecast(page, tee, ['chip',0,34], /Rolls into shallow water/, {...wet, firstKind:'turf'});
          await checkFlatsForecast(page, tee, ['chip',0,55], /Lands in shallow water/, {...wet, firstKind:'splash'});
          await checkFlatsForecast(page, tee, ['skip',0,65], /Second touch sinks in the shallows/, wet);
          assert.equal(await page.locator('#skip').getAttribute('aria-pressed'), 'true');
          await checkFlatsForecast(page, tee, ['skip',-10,77], /far green · Rolls into deep water/, wet);
          await checkFlatsForecast(page, tee, ['skip',11,87], /Second touch on turf · Cup sealed/, clean);
          await checkFlatsForecast(page, tee, route[0], /Second touch on far green · Skip across/, {penalty:false, open:true});
        }
        await page.evaluate(data => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(data)), tee);
        await page.reload();
      }
      for (const [width,height] of sizes) {
        await page.setViewportSize({width,height});
        await page.evaluate(() => window.scrollTo(0,0));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.screenshot({path: path.join(out, 'flats-' + id + '-' + width + 'x' + height + '.png')});
      }
      await page.setViewportSize({width:390,height:844});
      for (const [j, stroke] of route.entries()) {
        journal = await playStroke(page, stroke, true);
        await page.locator('.chart-panel').screenshot({path: path.join(out, 'flats-action-' + id + '-' + j + '.png')});
        await page.reload();
        assert.deepEqual((await saved(page)).lie, journal.lie);
      }
      assert(journal.lie.holed && journal.lie.marked, 'Flats hole ' + id + ' ' + JSON.stringify(journal.lie));
      assert.equal(journal.cards[id].leastStrokes, route.length);
      if (id < 16) await page.locator('#advance').tap();
    }
    await page.locator('#book summary').tap();
    assert.equal(await page.locator('#book-count').textContent(), '16 / 20 holes');
    assert.match(await page.locator('#passage').textContent(), /skip club/);
    const flatsTotal = Object.values(journal.cards).reduce((sum, card) => sum + card.points, 0);
    assert.equal(flatsTotal, 22100);
    assert.equal(await page.locator('#total').textContent(), flatsTotal.toLocaleString('en-US'));
    await page.locator('#keeper').fill('Flats QA');
    await page.locator('#post').tap();
    await page.waitForFunction(() => document.getElementById('board-message').textContent.includes('Score posted'));
    assert.deepEqual(api.slice(6).map(item => item.method), ['GET','POST']);
    assert.deepEqual(api[6].query, {gameId:'turntide-links',score:String(flatsTotal)});
    assert.deepEqual(api[7].body, {gameId:'turntide-links',score:flatsTotal,name:'Flats QA'});
    const oldFlatsJournal = await saved(page);
    delete oldFlatsJournal.entries[17];
    await page.locator('#book').screenshot({path: path.join(out, 'flats-scorecard.png')});
    await page.locator('#hole-picker').selectOption('4');
    await page.locator('#replay').tap();
    await page.reload();
    assert(await page.locator('#skip').isVisible());
    for (const stroke of routes.ferrySkip) journal = await playStroke(page, stroke, true);
    assert(journal.lie.skipUnlocked && journal.lie.holed && journal.lie.passage === 'skim');
    assert.equal(journal.cards[4].leastStrokes, 2);
    await page.evaluate(old => localStorage.setItem('turntide-links-tour-v1', JSON.stringify(old)), oldFlatsJournal);
    await page.reload();
    await page.locator('#advance').tap();
    async function playNarrows(id, route, suffix) {
      await checkTourPosition(page, 'Homecoming Narrows', id);
      const tee = await saved(page);
      assert.equal(tee.holeId, id);
      if (!suffix) {
        fs.writeFileSync(path.join(out, 'tee-' + id + '.json'), JSON.stringify(tee));
        for (const [width,height] of sizes) {
          await page.setViewportSize({width,height});
          await page.evaluate(() => window.scrollTo(0,0));
          assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await page.screenshot({path:path.join(out, 'narrows-' + id + '-' + width + 'x' + height + '.png')});
        }
      }
      await page.setViewportSize({width:390,height:844});
      for (const [j, stroke] of routes[route].entries()) {
        let tipForecast;
        if (id === 18 && j === 1) {
          await aimStroke(page, ['putt',12,75], true);
          assert.match(await page.locator('#deck-key').textContent(), /deck stays level.*water penalty/i);
          await aimStroke(page, stroke, true);
          tipForecast = await page.locator('#deck-key').textContent();
          assert.match(tipForecast, /striped toe.*yd down deck/i);
        }
        const soundCheck = id === 20 && !suffix && j === routes[route].length - 1;
        if (soundCheck) {
          await page.locator('#sound').tap();
          await page.evaluate(() => {
            const play = TL.Audio.play;
            window.heardCues = [];
            TL.Audio.play = (cue, island) => { window.heardCues.push(cue); play(cue, island); };
          });
        }
        journal = await playStroke(page, stroke, true);
        if (soundCheck) assert(await page.evaluate(() => window.heardCues.includes('ferryHome')));
        await page.locator('.chart-panel').screenshot({path:path.join(out, 'narrows-action-' + id + (suffix || '') + '-' + j + '.png')});
        await page.reload();
        assert.deepEqual((await saved(page)).lie, journal.lie);
        if (tipForecast) assert((await page.locator('#last-shot').textContent()).includes(tipForecast));
      }
      assert(journal.lie.holed && journal.lie.marked, route + ' ' + JSON.stringify(journal.lie));
      assert.equal(journal.lie.strokes, routes[route].length);
    }
    for (const [i, route] of ['split', 'careen', 'lanternDock', 'homeNorth'].entries()) {
      await playNarrows(17 + i, route);
      await page.locator('#advance').tap();
    }
    assert.equal(await page.locator('#result-title').textContent(), 'The ferry is home');
    assert.match(await page.locator('#passage').textContent(), /came home from Lantern Dock/);
    assert.equal(await page.locator('#book-count').textContent(), '20 / 20 holes');
    const tourTotal = flatsTotal + 3 * 1250 + 1450;
    assert.equal(await page.locator('#total').textContent(), tourTotal.toLocaleString('en-US'));
    await page.locator('#keeper').fill('Narrows QA');
    await page.locator('#post').tap();
    await page.waitForFunction(() => document.getElementById('board-message').textContent.includes('Score posted'));
    assert.deepEqual(api.slice(8).map(item => item.method), ['GET','POST']);
    assert.deepEqual(api[8].query, {gameId:'turntide-links',score:String(tourTotal)});
    assert.deepEqual(api[9].body, {gameId:'turntide-links',score:tourTotal,name:'Narrows QA'});
    await page.locator('#book').screenshot({path:path.join(out, 'narrows-scorecard.png')});
    await page.locator('#hole-picker').selectOption('19');
    await page.locator('#replay').tap();
    await playNarrows(19, 'marketSteps', '-south');
    await page.locator('#advance').tap();
    assert.equal((await saved(page)).lie.dock, 'south');
    await playNarrows(20, 'homeSouth', '-south');
    await page.locator('#advance').tap();
    assert.match(await page.locator('#passage').textContent(), /came home from Fishmarket Steps/);
    assert.match(await page.locator('#next-islands').textContent(), /Both pilot approaches/);
    assert.equal(await page.locator('#total').textContent(), tourTotal.toLocaleString('en-US'));
    assert(await page.locator('#post').isDisabled());
    await page.close();
    const offline = await browser.newPage();
    observe(offline);
    await offline.goto(pathToFileURL(path.join(root,'turntide-links/index.html')).href);
    await startGolf(offline);
    for (const stroke of routes.bell) journal = await playStroke(offline, stroke, false);
    assert(journal.lie.holed);
    assert(await offline.locator('#post').isDisabled());
    assert.deepEqual(errors, []);
    console.log('PASS: twenty stamped touch holes, both ferry homecomings, legacy journal transitions, settled reloads, six sizes, file play, earned club replays and local rank/submit at 5600, ' + score + ', ' + millTotal + ', ' + flatsTotal + ' and ' + tourTotal + '.');
    console.log(out);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(err => { console.error(err); process.exitCode = 1; });
