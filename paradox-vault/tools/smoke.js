// Paradox Vault — integration smoke test in a real browser.
//
//   node paradox-vault/tools/smoke.js [--url ...] [--vaults N]
//
// Serve the repo root first:
//   npx --yes http-server -p 8900 -c-1 --silent .
//
// Drive the actual campaign without teleporting the thief or overriding
// signals. Advance the fixed clock at full speed but keep transitions, the
// real renderer, saves, menus and audio in the browser. Use --shots DIR to
// capture the ten boards for visual review. Do not post to the leaderboard.
//
// Exits non-zero on failure so it can gate a release.
const { chromium } = require(process.env.PV_PLAYWRIGHT || 'playwright');

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf('--' + n); return i === -1 ? d : args[i + 1]; };
const url = flag('url', 'http://127.0.0.1:8900/paradox-vault/index.html?vault=1&auto=1');
const vaultCount = parseInt(flag('vaults', '10'), 10);

const {drive,solutions}=require('./routes.cjs');
const path=require('node:path');
const out=flag('shots','');
if(out)require('node:fs').mkdirSync(out,{recursive:true});

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.PV_CHROME || undefined,
    args: ['--enable-unsafe-swiftshader',
           '--autoplay-policy=no-user-gesture-required', '--mute-audio'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  await page.route(/https?:\/\/(www\.)?googletagmanager\.com\//, r => r.fulfill({status:200,body:''}));
  const issues = [];
  await page.route('**/api/leaderboard/**', route=>{
    issues.push('Practice made a leaderboard request');
    return route.fulfill({json:{rank:21}});
  });
  page.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    if (/GPU stall due to ReadPixels/.test(m.text())) return;
    issues.push(m.type().toUpperCase() + ': ' + m.text());
  });
  page.on('pageerror', (e) => issues.push('PAGEERROR: ' + (e && e.message)));

  const steps = [];
  const fail = (msg) => { steps.push({ ok: false, msg }); };
  const pass = (msg, extra) => { steps.push({ ok: true, msg, ...(extra || {}) }); };

  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(()=>window.PV?.Game?.world?.tick > 30);

  const booted = await page.evaluate(() => ({
    phase: PV.Game.state.phase,
    bakeMs: PV.Textures && PV.Textures.bakeMs,
    vault: PV.Game.state.vault && PV.Game.state.vault.name,
  }));
  booted.phase === 'playing'
    ? pass('boots to playing', { vault: booted.vault, bakeMs: booted.bakeMs })
    : fail('did not reach phase "playing" (got ' + booted.phase + ')');

  /* ---- the signature mechanic ---- */
  const rew = await page.evaluate(async () => {
    const before = { echoes: PV.Game.world.echoes.length, left: PV.Game.state.echoesLeft, loop: PV.Game.state.loopIndex };
    PV.Game.rewind();
    await new Promise((r) => setTimeout(r, 700));
    return { before, after: { echoes: PV.Game.world.echoes.length, left: PV.Game.state.echoesLeft, loop: PV.Game.state.loopIndex } };
  }).catch((e) => ({ error: String(e) }));

  if (rew.error) fail('rewind threw: ' + rew.error);
  else if (rew.after.echoes === rew.before.echoes + 1 &&
           rew.after.left === rew.before.left - 1 &&
           rew.after.loop === rew.before.loop + 1) {
    pass('rewind spawns exactly one echo and costs exactly one', rew);
  } else fail('rewind accounting wrong: ' + JSON.stringify(rew));

  await page.evaluate(() => {
    PV.Loop.stop();
    PV.Game.restartVault();
    PV.Game.beginPlay();
  });
  await page.addScriptTag({content:'window.drive = '+drive.toString()+';'});
  for(let i=0;i<vaultCount;i++){
    try {
      if(i) {
        await page.locator('.pv-screen--clear .pv-btn--primary').click({timeout:5000});
        await page.waitForFunction(()=>PV.Game.state.phase==='brief');
        await page.locator('.pv-screen--brief .pv-btn--primary').click({timeout:5000});
      }
      await page.evaluate(()=>{
        PV.Loop._update(PV.FIXED_DT);
        for(let n=0;n<4;n++)PV.Loop._render(1/60);
      });
      await page.waitForTimeout(out?800:160);
      await page.evaluate(()=>PV.Loop._render(1/60));
      if(out)await page.screenshot({path:path.join(out,'vault-'+(i+1)+'.png')});
      const result=await page.evaluate(route=>{
        const game=PV.Game, w=game.world;
        if(game.state.phase!=='playing')throw Error('Wrong phase '+game.state.phase);
        const answer=window.drive(PV,route);
        PV.Loop._render(1/60);
        return {...answer,name:w.vault.name,index:w.vault.index,relics:w.relics.length,
          banked:w.relics.filter(r=>r.banked).length,sentries:w.sentries.length,phase:game.state.phase};
      },solutions[i]);
      if(result.index!==i||result.phase!=='clear'||result.banked!==result.relics||result.desyncs)
        throw Error(JSON.stringify(result));
      pass('vault '+(i+1)+' "'+result.name+'" clear, '+result.echoes+' echoes, '+result.score+' total',result);
    } catch(e){
      fail('vault '+(i+1)+' failed: '+e.message);break;
    }
  }

  /* ---- the run can end ---- */
  const over = await page.evaluate(async () => {
    PV.Game.retireRun();
    await new Promise((r) => setTimeout(r, 500));
    return { phase: PV.Game.state.phase };
  }).catch((e) => ({ error: String(e && e.message || e) }));
  over.error ? fail('retireRun threw: ' + over.error)
             : (over.phase === 'gameover' ? pass('run ends cleanly') : fail('run did not reach gameover: ' + over.phase));

  /* ---- report ---- */
  for (const s of steps) {
    console.log((s.ok ? '  ok   ' : '  FAIL ') + s.msg +
      (s.vault ? '  [' + s.vault + ']' : '') +
      (s.relics !== undefined ? '  relics:' + s.relics + ' sentries:' + s.sentries : '') +
      (s.bakeMs !== undefined ? '  bakeMs:' + Math.round(s.bakeMs) : ''));
  }
  if (issues.length) {
    console.log('\nConsole issues:');
    for (const i of [...new Set(issues)]) console.log('  ' + i);
  }

  const failed = steps.filter((s) => !s.ok).length;
  console.log('\n' + (steps.length - failed) + '/' + steps.length + ' checks passed, ' +
              issues.length + ' console issue(s)');

  await browser.close();
  process.exit(failed || issues.length ? 1 : 0);
})();
