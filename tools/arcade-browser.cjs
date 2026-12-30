// Usage: node tools/arcade-browser.cjs [game-id ...] with Playwright available.
// Serve only local files, stub scores and keep unfocused tabs from stealing input.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname,'..');
const mime = {html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',
  svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',glb:'model/gltf-binary',
  wav:'audio/wav',mp3:'audio/mpeg',woff2:'font/woff2'};
const server = http.createServer((req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({ok:true,entries:[],rank:25}));
    return;
  }
  const name = url.pathname.endsWith('/') ? url.pathname+'index.html' : url.pathname;
  const file = path.resolve(root,'.'+decodeURIComponent(name));
  if (!file.startsWith(root+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
const games = {
  async 'turntide-links'(p,phone) {
    const press=sel=>phone?p.tap(sel):p.click(sel);
    const journal=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('turntide-links-tour-v1')));
    await p.waitForFunction(()=>document.getElementById('tilly').dataset.driver);
    await press('#title-sound');
    assert((await journal()).sound);
    await press('#open-guide');
    await press('[data-demo="2"]');
    assert.match(await p.textContent('#lesson'),/shallow/);
    await press('#guide .dismiss');
    await press('#clubhouse');
    await p.waitForFunction(()=>['film','mesh'].includes(document.getElementById('model').dataset.driver));
    await press('#next-piece');
    assert.equal(await p.inputValue('#pieces'),'peregrine');
    await press('#rotate');
    await p.locator('#model').press('ArrowLeft');
    assert.equal(await p.getAttribute('#motion','aria-pressed'),'false');
    await press('#gallery .dismiss');
    if(phone)await press('#play-tour');
    else await p.locator('#play-tour').press('Enter');
    await p.waitForFunction(()=>{
      const c=document.getElementById('chart');
      return ['mesh','film'].includes(c.dataset.keeper)&&['mesh','film'].includes(c.dataset.terrain);
    });
    const opening=await p.textContent('#bearing');
    await p.locator('#chart').press('Shift+ArrowLeft');
    const fine=Number.parseFloat(await p.textContent('#bearing'));
    assert(Math.abs(Number.parseFloat(opening)-fine-.25)<.09);
    await press('#tee-reset');
    assert.equal(await p.textContent('#bearing'),opening);
    assert.equal(await p.textContent('#water-readout'),'Hits rail');
    await press('#strike');
    assert((await journal()).lie.qualified);
    assert(await p.isDisabled('#title-screen'));
    await p.waitForFunction(()=>!document.getElementById('strike').disabled);
    await press('#title-screen');
    assert.match(await p.textContent('#play-tour'),/Continue/);
    await press('#play-tour');
    assert.equal(await p.textContent('#chart-strokes'),'1 stroke');
    await p.reload();
    assert.equal(await p.isVisible('#play-tour'),false);
    assert.equal(await p.textContent('#chart-strokes'),'1 stroke');
    await press('#my-card');
    assert(await p.isVisible('#replay'));
    await press('#replay');
    assert.equal((await journal()).lie.strokes,0);
    await press('#right');
    await p.locator('#power').fill('100');
    await press('#collection');
    await press('#gallery .dismiss');
    assert.equal(await p.inputValue('#power'),'100');
  },
  async 'tidelock'(p,phone) {
    const press=sel=>phone?p.tap(sel):p.click(sel);
    const wait=mode=>p.waitForFunction(mode=>TL.Game.getMode()===mode,mode);
    const state=()=>p.evaluate(()=>TL.Game.getState());
    await p.waitForFunction(()=>!!document.getElementById('harbour').dataset.driver);
    await press('#guide');
    assert(await p.isVisible('#lesson'));
    await press('#instructions .done');
    await press('#yard');
    for(const actor of ['gannet','bell']){
      await press('[data-model="'+actor+'"]');
      await p.waitForFunction(name=>{
        const canvas=document.getElementById('model');
        return canvas.dataset.actor===name&&canvas.dataset.driver;
      },actor);
      await press('#perform');
      assert.equal(await p.textContent('#perform'),'Play');
      await press('#port');
      await p.waitForFunction(name=>TL.Art.ready(name)||TL.Art.image(name+'turn'),actor);
      await p.keyboard.press('ArrowRight');
      await p.keyboard.press('Home');
      assert.equal(await p.textContent('#perform'),'Pause');
    }
    await press('#workshop .close');
    await press('#charts');
    assert.equal(await p.locator('#routes button:disabled').count(),4);
    await press('#routes button:first-child');
    await wait('playing');
    assert.equal((await state()).practice,true);
    await p.waitForFunction(()=>!!document.getElementById('chart-canvas').dataset.driver);
    await press('#sound');
    await p.keyboard.press('Space');
    assert((await state()).freeze>0);
    await p.keyboard.press('d');
    assert.equal((await state()).player.x,1);
    await p.keyboard.press('a');
    assert.equal((await state()).trail.length,0);
    await press('#pause');
    await press('#helpAgain');
    await press('#instructions .close');
    await wait('paused');
    const time=(await state()).time;
    await p.waitForTimeout(180);
    assert.equal((await state()).time,time);
    await press('#start');
    // Closing next to home yields a real two-square claim. Use the
    // clock fixture only to check the practice end screen.
    for(const key of ['d','s','a'])await p.keyboard.press(key);
    assert.equal((await state()).score,20);
    await p.evaluate(()=>{TL.Game.getState().time=.01});
    await wait('end');
    assert.equal(await p.isVisible('#rank'),false);
    assert.equal(await p.textContent('#best'),'0');
    await press('#start');
    assert.equal((await state()).practice,true);
    assert.equal((await state()).score,0);
    await p.keyboard.press('Escape');
    await press('#return');
    await wait('paused');
    await press('#return');
    await wait('title');
    await press('#start');
    await wait('playing');
    assert.equal(!!(await state()).practice,false);
    assert.deepEqual(await p.evaluate(()=>[...TL.Art.failed]),[]);
  },
  async 'rattletrap-express'(p,phone) {
    const press=sel=>phone?p.tap(sel):p.click(sel);
    await p.waitForFunction(()=>!!document.getElementById('scene').dataset.driver);
    if(!phone){
      await p.keyboard.press('Tab');
      await p.keyboard.press('Tab');
      assert.equal(await p.evaluate(()=>document.activeElement.id),'sound');
      await p.keyboard.press('Space');
      assert.equal(await p.getAttribute('#sound','aria-pressed'),'true','Native keyboard activation');
      await p.keyboard.press('Space');
    }
    await p.evaluate(()=>{
      const step=RX.step;
      window.jumpCount=0;
      RX.step=(s,keys)=>{
        step(s,keys);
        if(s.events.some(e=>e.kind==='jump'))window.jumpCount++;
      };
    });
    assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>/full\d+\.webp/.test(r.name))),false);
    await press('#shed');
    for(const actor of ['pip','roller','engine']){
      await press('button[data-actor="'+actor+'"]');
      await p.waitForFunction(key=>{
        const el=document.getElementById('turntable');
        return el.dataset.driver&&el.dataset.actor===key;
      },actor);
      await press('#turnRight');
      await press('#perform');
      assert.equal(await p.textContent('#perform'),'Pause');
      await p.waitForFunction(key=>RX.troupe.ready(key)||performance.getEntriesByType('resource')
        .some(r=>r.name.endsWith('/'+key+'full'+(key==='pip'?158:1)+'.webp')),actor);
      await press('#perform');
    }
    await press('#models .close');
    await p.keyboard.press('Space');
    await p.waitForFunction(()=>window.jumpCount===1);
    assert.equal(await p.isVisible('#models'),false,'First Space must jump after a pointer click');
    await press('#retry');
    await p.keyboard.press('Space');
    await p.waitForFunction(()=>window.jumpCount===2);
    await press('#retry');
    if(phone){
      await p.setViewportSize({width:568,height:320});
      await press('#pause');
      await press('#layover [data-open=guide]');
      await press('#help .close');
      assert.equal(await p.textContent('#cue'),'Paused');
      await press('#go');
    }
    await p.keyboard.down('Shift');
    await p.waitForFunction(()=>document.getElementById('scene').dataset.actor==='roller');
    await p.keyboard.up('Shift');
  },
  async 'pulse-loom'(p,phone) {
    const press=sel=>phone?p.tap(sel):p.click(sel);
    const wait=mode=>p.waitForFunction(mode=>PL.Game.getState().mode===mode,mode);
    await wait('title');
    if(!phone) {
      const drift=await p.evaluate(async()=>{
        const T=await import('three');
        const {GLTFLoader}=await import('../src/vendor/three/loaders/GLTFLoader.js');
        const {poseTime}=await import('./assets/js/balcony.js');
        const {scene,animations:[clip]}=await new GLTFLoader().loadAsync('assets/models/maestro.glb');
        const mixer=new T.AnimationMixer(scene);
        mixer.clipAction(clip).play();
        const {tips,frames}=PL.film, timeAt=poseTime(clip,frames);
        const marker=(i,f)=>new T.Vector3().fromArray(tips[f],i*3).negate();
        // Bind eight fingertips and the lifted foot to the first pose.
        // Predict the following poses from skinning alone and check the actual
        // Blender attachment points. The exported first key is offset by 1/24s.
        mixer.setTime(0);
        scene.updateMatrixWorld(true);
        const anchors=Array.from({length:9},(_,i)=>{
          const name=i===8?'Ankle1':'Finger'+(i<4?'-1':'1')+String(1+i%4);
          const bone=scene.getObjectByName(name);
          return {bone,local:bone.worldToLocal(marker(i,0))};
        });
        let worst=0;
        for(let f=0;f<frames;f++){
          mixer.setTime(timeAt(f));
          scene.updateMatrixWorld(true);
          anchors.forEach(({bone,local},i)=>{
            worst=Math.max(worst,bone.localToWorld(local.clone()).distanceTo(marker(i,f)));
          });
        }
        return worst;
      });
      assert.ok(drift<.02,'Maestro pose drift of '+drift+' model units');
    }
    await press('#help-btn');
    await press('#quiet');
    await press('#guide [data-close]');
    await press('#mute');
    assert.equal(await p.getAttribute('#mute','aria-pressed'),'true');
    await press('#practice');
    await press('[data-act="3"]');
    await wait('playing');
    assert.deepEqual(await p.evaluate(()=>[PL.Game.getRun().notes.length,PL.Game.getRun().practice]),[48,true]);
    const centers=await p.evaluate(()=>{
      const canvas=document.getElementById('loom');
      const rect=canvas.getBoundingClientRect(),v=PL.Render.view(canvas),lanes=[];
      for(let i=0;i<4;i++){
        for(const q of [0,.132,.46,.88,1,1.12]){
          const x=rect.left+v.x(i,q),y=rect.top+v.y(q);
          if(PL.Render.laneAt(canvas,x,y)!==i)throw Error('Offset lane at '+i+' / '+q);
        }
        lanes.push([rect.left+v.x(i,1),rect.top+v.keyY]);
      }
      return lanes;
    });
    if(phone)await press('#pause');else await p.keyboard.press('Escape');
    await wait('paused');
    const stopped=await p.evaluate(()=>PL.Game.getState().time);
    await p.waitForTimeout(190);
    assert.equal(await p.evaluate(()=>PL.Game.getState().time),stopped);
    await press('#review');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#resume');
    if(phone)await press('#resume');else await p.keyboard.press('p');
    await wait('countdown');
    assert.equal(await p.evaluate(()=>PL.Game.getState().time),stopped);
    await wait('playing');
    await p.keyboard.press('p');
    await press('#leave');
    await wait('title');
    await press('#start');
    await wait('playing');
    assert.equal(await p.evaluate(()=>PL.Game.getRun().practice),false);
    await p.waitForFunction(()=>PL.Game.getState().time>=PL.Game.getRun().notes[0].time-.045);
    if(phone)await p.touchscreen.tap(...centers[1]);else await p.keyboard.press('f');
    assert.equal(await p.evaluate(()=>PL.Game.getRun().hits),1);
    await press('#pause');
    await press('#restart');
    await wait('playing');
    assert.deepEqual(await p.evaluate(()=>[PL.Game.getRun().score,PL.Game.getState().flashLane]),[0,-1]);
  },
  async 'prism-warden'(p,phone) {
    const press=sel=>phone?p.tap(sel):p.click(sel);
    const wait=status=>p.waitForFunction(status=>PW.game.status===status,status);
    const at=async(sel,id)=>{
      const {x,y,width,height}=await p.locator(sel).boundingBox();
      return {id,x:x+width/2,y:y+height/2};
    };
    await p.waitForSelector('#overlay[data-mode="ready"]');
    assert.ok(await p.evaluate(()=>document.getElementById('app').inert));
    await press('#nextFigure');
    assert.notEqual(await p.locator('#figureTitle').textContent(),'Sera');
    await press('#previousFigure');
    await press('#figureMove');
    if(!phone) {
      await p.focus('#figurine');
      const yaw=await p.locator('#figurine').getAttribute('aria-valuenow');
      await p.keyboard.press('ArrowRight');
      await p.waitForFunction(v=>document.getElementById('figurine').getAttribute('aria-valuenow')!==v,yaw);
    }
    await press('#guideToggle');
    await p.waitForSelector('#briefing');
    await p.keyboard.press('Escape');
    await p.waitForSelector('#briefing',{state:'hidden'});
    await press('#begin');
    await wait('playing');
    await p.waitForFunction(()=>PW.game.time>.15);
    const zoom=await p.locator('#zoom').getAttribute('aria-pressed');
    if(phone)await press('#zoom');
    else await p.keyboard.press('v');
    assert.notEqual(await p.locator('#zoom').getAttribute('aria-pressed'),zoom);

    // Use a real two-button chord or simultaneous touch contacts. The blade
    // upgrade is a fixture so the test can stay in the opening room.
    const x0=await p.evaluate(()=>{
      PW.game.equipment['verdant-aqueduct']='returning-blade';
      PW.game.player.invulnerable=20;
      return PW.game.player.x;
    });
    if(phone) {
      const c=await p.context().newCDPSession(p);
      const touch=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
      const move=await at('#movePad',1),mirror=await at('#mirrorPad',2);
      await touch('touchStart',[move]);
      move.x+=30;
      await touch('touchMove',[move]);
      await p.waitForFunction(x=>PW.game.player.x>x+8,x0);
      await touch('touchStart',[move,mirror]);
      mirror.y-=32;
      await touch('touchMove',[move,mirror]);
      await p.waitForFunction(()=>PW.game.player.reflecting&&PW.game.player.aimY<-.9);
      const slash=await at('#slash',3);
      await touch('touchStart',[move,mirror,slash]);
      await p.waitForFunction(()=>PW.game.blade&&PW.game.blade.vy<0);
      await touch('touchEnd',[]);
      await p.waitForFunction(()=>!PW.game.player.reflecting);
      await press('#dash');
    } else {
      await p.keyboard.down('d');
      await p.waitForFunction(x=>PW.game.player.x>x+8,x0);
      await p.keyboard.up('d');
      await p.keyboard.down('Shift');
      await p.keyboard.down('ArrowUp');
      await p.waitForFunction(()=>PW.game.player.reflecting&&PW.game.player.aimY<-.95);
      await p.keyboard.up('ArrowUp');
      await p.keyboard.up('Shift');
      const aim=await at('#scene',0);
      await p.mouse.move(aim.x+66,aim.y-116);
      await p.mouse.down({button:'right'});
      await p.waitForFunction(()=>PW.game.player.reflecting);
      await p.mouse.down();
      await p.waitForFunction(()=>!!PW.game.blade);
      await p.mouse.up();
      assert.ok(await p.evaluate(()=>PW.game.player.reflecting));
      await p.mouse.up({button:'right'});
      await p.waitForFunction(()=>!PW.game.player.reflecting);
      await p.keyboard.press('Space');
    }
    await p.waitForFunction(()=>PW.game.player.dashCooldown>0);
    await p.evaluate(()=>{
      const draw=PW.draw;
      window.roomDraws=0;
      PW.draw=(...a)=>{window.roomDraws++;draw(...a);};
    });
    await press('#advice');
    await p.waitForSelector('#overlay[data-mode="pause"]');
    assert.match(await p.locator('#panelText').innerText(),/Returning Blade/);
    await press('#logbook summary');
    assert.equal(await p.locator('#findLog h2').count(),1);
    await p.waitForTimeout(150);
    const frozen=()=>p.evaluate(()=>[PW.game.time,roomDraws]);
    const still=await frozen();
    await p.waitForTimeout(180);
    assert.deepEqual(await frozen(),still);
    await press('#port');
    await p.waitForSelector('#overlay[data-mode="ready"]');
    assert.match(await p.locator('#begin').innerText(),/continue saved voyage/i);
    await press('#begin');
    await wait('playing');
    assert.ok(await p.evaluate(()=>!document.getElementById('app').inert));

    // A few degrees off the distant seal represents about two thumb pixels.
    // Confirm it can be charged with the physical controls and no mouse.
    await p.evaluate(phone=>{
      Object.assign(PW.game.player,{x:phone?190:528,y:340,invulnerable:10});
    },phone);
    if(phone) {
      const c=await p.context().newCDPSession(p);
      const mirror=await at('#mirrorPad',2);
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[mirror]});
      mirror.x+=25;mirror.y-=13;
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[mirror]});
      await p.waitForFunction(()=>PW.game.receivers[0].active);
      await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      await p.keyboard.down('Shift');
      await p.keyboard.down('ArrowUp');
      await p.waitForFunction(()=>PW.game.receivers[0].active);
      await p.keyboard.up('ArrowUp');
      await p.keyboard.up('Shift');
    }
    await p.waitForFunction(()=>!PW.game.player.reflecting);

    const loss=async score=>{
      await p.evaluate(score=>{
        const s=PW.game;
        s.player.hp=1; s.player.invulnerable=0; s.player.dashTime=0; s.score=score;
        s.shots.push({id:999,x:s.player.x+20,y:s.player.y,vx:-300,vy:0,friendly:false,life:3,r:7});
      },score);
      await wait('lost');
      await p.waitForSelector('#overlay[data-mode="lost"]');
    };
    // Suspend the mocked rank lookup across retry. A late response must
    // never submit the previous score into a new game.
    const submissions=[];
    let deliver;
    const gate=new Promise(resolve=>{deliver=resolve;});
    await p.route('**/api/leaderboard/**',async r=>{
      if(r.request().method()==='POST') submissions.push(r.request().postDataJSON());
      else await gate;
      return r.fulfill({json:{ok:true,rank:7}});
    });
    await loss(385);
    const rank=p.waitForRequest('**/api/leaderboard/rank?**');
    await press('#scoreForm button');
    await rank;
    await press('#begin');
    await wait('playing');
    deliver();
    await p.waitForTimeout(120);
    assert.equal(submissions.length,0);
    await loss(925);
    await p.fill('#callsign','Lumen');
    await press('#scoreForm button');
    await p.waitForFunction(()=>document.querySelector('#scoreStatus').textContent.includes('#7'));
    assert.deepEqual(submissions,[{name:'Lumen',score:925,gameId:'prism-warden'}]);
    await press('#port');
    await press('#newVoyage');
    await wait('playing');
    assert.equal(await p.evaluate(()=>PW.game.score),0);
  },
  async 'paradox-vault'(p,phone) {
    const press=s=>phone?p.tap(s):p.click(s);
    const button=async(name,root='.pv-screen.is-on')=>{
      const btn=p.locator(root).getByRole('button',{name,exact:true});
      await (phone?btn.tap():btn.click());
    };
    const wait=s=>p.waitForFunction(state=>PV.Game.state.phase===state,s);
    await p.waitForSelector('.pv-screen--title.is-on');
    if (!phone) {
      await p.waitForSelector('#pv-model.in-3d');
      const model=p.locator('#pv-model');
      await model.focus();
      const old=await model.getAttribute('aria-valuenow');
      await p.keyboard.press('ArrowRight');
      await p.waitForFunction(v=>document.querySelector('#pv-model').getAttribute('aria-valuenow')!==v,old);
      await press('#pv-cast-swap');
      await p.waitForSelector('#pv-model.in-3d[aria-label*="sentry"]');
    }
    await button('New Heist');
    await button('Begin');
    await wait('playing');
    await p.waitForFunction(()=>PV.Game.world.tick>8);
    if (phone) {
      const c=await p.context().newCDPSession(p);
      const touch=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
      const stick={id:1,x:75,y:720};
      const d=await p.locator('.pv-tbtn--dash').boundingBox();
      const dash={id:2,x:d.x+d.width/2,y:d.y+d.height/2};
      await touch('touchStart',[stick]);
      stick.x+=52;
      await touch('touchMove',[stick]);
      await p.waitForFunction(()=>PV.Input.axis.x>.5);
      await touch('touchStart',[stick,dash]);
      await p.waitForFunction(()=>PV.Game.world.player.dashCd>0);
      await touch('touchEnd',[]);
      await press('.pv-tbtn--rewind');
      await p.waitForFunction(()=>PV.Game.world.echoes.length===1);
      await press('.pv-console__pause');
    } else {
      const before=await p.evaluate(()=>PV.UI.settings.muted);
      await p.keyboard.press('m');
      await p.waitForFunction(b=>PV.UI.settings.muted!==b,before);
      await p.keyboard.down('d');
      await p.waitForFunction(()=>PV.Game.world.player.x>PV.Game.world.vault.spawn.x+.15);
      await p.keyboard.press('Escape');
      await p.keyboard.up('d');
    }
    await wait('paused');
    const tick=await p.evaluate(()=>PV.Game.world.tick);
    await button('Settings');
    await p.keyboard.press('p');
    await p.waitForSelector('.pv-modalwrap.is-on');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.pv-modalwrap.is-on',{state:'hidden'});
    await button('How to Play');
    await p.keyboard.press('p');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.pv-screen--pause.is-on');
    assert.equal(await p.evaluate(()=>PV.Game.world.tick),tick);
    await button('Resume');
    await p.waitForFunction(t=>PV.Game.world.tick>t+3,tick);
    assert.equal(await p.evaluate(()=>PV.Input.axis.x),0);
    const {drive,solutions}=require('../paradox-vault/tools/routes.cjs');
    await p.addScriptTag({content:'window.solve = '+drive.toString()+';'});
    const score=await p.evaluate(route=>{
      PV.Game.restartVault();
      PV.Game.beginPlay();
      return window.solve(PV,route).score;
    },solutions[0]);
    await wait('clear');
    const ledger=[];
    await p.route('**/api/leaderboard/**',route=>{
      if(route.request().method()==='POST') ledger.push(route.request().postDataJSON());
      return route.fulfill({json:{ok:true,rank:4}});
    });
    await button('Submit Score');
    await p.waitForSelector('.pv-modalwrap.is-on .pv-input');
    await p.keyboard.press('Escape');
    await button('Submit Score');
    await p.fill('.pv-modalwrap.is-on .pv-input','Rook 73');
    await button('Submit','.pv-modalwrap.is-on');
    await p.waitForSelector('.pv-screen--clear .pv-submit[data-state=ok]');
    assert.deepEqual(ledger,[{gameId:'paradox-vault',name:'Rook 73',score}]);
    await button('Title Screen');
    await button('New Heist');
    await button('Cancel','.pv-modalwrap.is-on');
    await p.reload({waitUntil:'domcontentloaded'});
    await button('Continue');
    await wait('brief');
    assert.deepEqual(await p.evaluate(()=>[PV.Game.state.vaultIndex,PV.Game.state.runScore]),[1,score]);
  },
  async 'bayou-brawlers'(p,phone) {
    const press=s=>phone?p.tap(s):p.click(s);
    const play=()=>p.waitForFunction(()=>state.running && !state.loading);
    await p.waitForFunction(()=>state.ready);
    await press('#helpBtn');
    await press('#closeGuide');
    await press('#galleryTab');
    await p.selectOption('#chapter','9');
    assert.equal(await p.locator('#encounters button').count(),5);
    await p.waitForSelector('#turntable.three,#turntable.flat');
    await press('#returnToCrew');
    await press('[title="Shunky Rooster"]');
    await press('#characterDetail [data-motion=heavy]');
    await press('#startBtn');
    await play();
    assert.equal(await p.evaluate(()=>state.player.charData.id),'shunky-rooster');
    if (phone) {
      // Start firing first, then steer with the other thumb.
      const session=await p.context().newCDPSession(p);
      const pt=async(s,id,f=.5)=>{
        const b=await p.locator(s).boundingBox();
        return {id,x:b.x+f*b.width,y:b.y+b.height/2};
      };
      const fire=await pt('[data-input=fast]',1), right=await pt('#directionPad',2,.84);
      const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await touch('touchStart',[fire]);
      await touch('touchStart',[fire,right]);
      await p.waitForFunction(()=>input.fast && input.right && state.player.x>90);
      await touch('touchEnd',[]);
      await p.waitForFunction(()=>!input.fast && !input.right);
      await press('#pauseBtn');
    } else {
      await p.keyboard.down('Shift');
      await p.waitForFunction(()=>state.player.block);
      await p.keyboard.press('p');
      await p.keyboard.up('Shift');
    }
    await p.waitForSelector('#pauseOverlay.show');
    const ticks=await p.evaluate(()=>state.ticks);
    await press('#pauseHelp');
    await press('#closeGuide');
    assert.equal(await p.evaluate(()=>state.ticks),ticks);
    await press('#resumeBtn');
    if(phone) await press('#characterSheetTrigger');else await p.keyboard.press('c');
    await p.waitForSelector('#characterSheetOverlay.show');
    if(phone)await press('#closeCharacterSheetBtn');else await p.keyboard.press('Escape');
    await p.evaluate(()=>addXp(state.player,xpToNext(1)));
    await p.waitForFunction(()=>state.currentLevelUp && performance.now()>=state.currentLevelUp.unlockAt);
    assert.equal(await p.locator('.levelup-choice').count(),3);
    if (phone) await press('.levelup-choice:first-child');
    else {await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');}
    await p.waitForFunction(()=>!state.paused && state.player.choices.length===1);
    await p.evaluate(()=>{state.levelIndex=4;addScore(1920);return advanceStage();});
    await p.waitForSelector('#companionOverlay.show');
    await press('#companionGrid button:first-child');
    await play();
    await p.reload({waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>state.ready);
    await press('#startBtn');
    await press('#keepRun');
    await press('#continueBtn');
    await play();
    assert.deepEqual(await p.evaluate(()=>[state.levelIndex,state.player.level,state.player.choices.length,
      state.companions[0].charData.id,state.score]),[5,2,1,'billy-boxby',1920]);
    await press('#pauseBtn');
    await press('#practiceBtn');
    assert.equal(await p.evaluate(()=>state.cheats.invincible),false);
    await press('#practiceBtn');
    await press('#pauseBtn');
    await press('#skipBtn');
    await p.waitForFunction(()=>state.levelIndex===6&&!state.loading);
    assert.deepEqual(await p.evaluate(()=>[state.cheats.lockScoreToZero,state.score,checkpoint]),[true,0,null]);
    await p.evaluate(()=>endGame(true));
    assert.equal(await p.isVisible('#messageBtn'),false);
    await press('#playAgain');
    assert.equal(await p.isVisible('#startBtn'),true);
    assert.equal(await p.isVisible('#continueBtn'),false);
  },
  async 'emberfall-gauntlet'(p,phone) {
    const press=s=>phone?p.tap(s):p.click(s);
    await p.waitForSelector('#startBtn:enabled');
    await press('#manualBtn');
    assert(await p.isVisible('#manual'));
    await press('#manual button');
    await press('[data-class=rogue]');
    await p.waitForFunction(()=>document.getElementById('portrait').hidden);
    await p.locator('#showcase').focus();
    await p.keyboard.press('ArrowRight');
    await press('[data-diff=brutal]');
    assert.equal(await p.evaluate(()=>DIFF.scoreMult),2);
    await press('[data-diff=normal]');
    await press('#startBtn');
    await p.waitForFunction(()=>running && document.getElementById('realm').dataset.graphics);
    await p.mouse.move(195,260);
    await p.mouse.down();await p.mouse.move(263,260,{steps:3});
    await p.waitForFunction(()=>P.x>523);
    await p.mouse.up();
    await p.waitForFunction(()=>drag.id===null);
    await press('#btnPause');
    const stopped=await p.evaluate(()=>elapsed);
    await press('#showStats');
    await press('#statsClose');
    assert(await p.isVisible('#pauseMenu'));
    assert.equal(await p.evaluate(()=>elapsed),stopped);
    await press('#resume');
    await p.evaluate(()=>{XP.value=7;maybeOpenShop();});
    assert.equal(await p.locator('#shopChoices .card').count(),3);
    if(phone)await p.tap('#shopChoices .card:first-child');else await p.keyboard.press('2');
    await p.waitForFunction(()=>!paused && SHOP.idx===1);
    await p.evaluate(()=>{window.dispatchEvent(new Event('blur'));});
    assert(await p.isVisible('#pauseMenu'));
    await press('#leave');
    assert(await p.isVisible('#gameOver'));
    await press('#againBtn');
    await press('[data-class=wizard]');
    await press('#startBtn');
    assert(await p.evaluate(()=>running&&stage===0&&XP.level===1&&UPGR.orbs===1&&P.hp===3&&SCORE.value===0));
  },
  async 'signalbreak'(p,phone) {
    await p.waitForFunction(()=>!!window.SB?.City);
    const press=selector=>phone?p.tap(selector):p.click(selector);
    await press('[data-unit="nia"]');
    assert(await p.isVisible('#inspection'));
    await press('[data-pose="move"]');
    await press('#guide button[aria-label="Close"]');
    await press('#start');
    assert(await p.isVisible('#city'));
    await p.waitForFunction(()=>document.querySelector('#city').width===document.querySelector('#map').width);
    const point=async(x,y)=>p.evaluate(([x,y])=>{
      const c=document.querySelector('#map'),r=c.getBoundingClientRect(),s=SB.Game.getState(),v=SB.Game.getView(),d=Math.min(2,devicePixelRatio);
      const projection=SB.Render.projection(c.width,c.height,s,{...v,panX:v.panX*d,panY:v.panY*d});
      const pt=projection.point(x,y,SB.Logic.height(s,x,y));
      return [r.x+pt.x*r.width/c.width,r.y+pt.y*r.height/c.height];
    },[x,y]);
    const tapCell=async(x,y)=>phone?p.touchscreen.tap(...await point(x,y)):p.mouse.click(...await point(x,y));
    await tapCell(5,5);
    const read=()=>p.evaluate(()=>SB.Game.getPreview());
    const route=await read();
    assert(route.legal&&route.cost===1&&route.path.length===5);
    await press('#pause');
    assert.equal(await p.evaluate(()=>SB.Game.getMode()),'paused');
    await press('#start');
    assert.deepEqual(await read(),route);
    await press('#confirm');
    assert.equal(await p.evaluate(()=>SB.Game.getState().squad[0].x),5);
    await press('[data-action="hack"]');
    const hack=await read();
    assert(hack.legal&&hack.x===6&&hack.y===6);
    await press('#confirm');
    assert(await p.evaluate(()=>SB.Game.getState().network));
    await press('#end-turn');
    assert.equal(await p.evaluate(()=>SB.Game.getState().turn),2);
    await press('#center');
    assert.equal(await p.evaluate(()=>SB.Game.getView().zoom),1);
    // Only the injuries are a fixture. Select, preview and confirm are real.
    await p.evaluate(()=>{SB.Game.getState().squad[2].hp-=4;});
    await press('[data-unit="sol"]');
    if(phone)await press('[data-action="heal"]');else await p.keyboard.press('a');
    const aid=await read();
    assert(aid.legal&&aid.targetId==='rook');
    if(phone)await press('#confirm');else await p.keyboard.press('Enter');
    assert.equal(await p.evaluate(()=>SB.Game.getState().squad[2].hp),9);
    await press('#manual');
    assert(await p.isVisible('#instructions'));
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>SB.Game.getMode()),'playing');
  },
  async 'midnight-menagerie'(p,phone) {
    const press=selector=>phone?p.tap(selector):p.click(selector);
    const resume=async()=>{await p.reload({waitUntil:'domcontentloaded'});await press('#continueBtn');};
    await press('#newRunBtn');
    await press('.map-node.available');
    await p.waitForSelector('#hand .card');
    assert.equal(await p.locator('#hand .card').count(),5);
    const opening=await p.evaluate(()=>JSON.stringify(G.cb));
    await resume();
    assert.equal(await p.evaluate(()=>JSON.stringify(G.cb)),opening,'Restore the original encounter');
    await p.evaluate(()=>{
      G.run.pets.push('biscuit');
      startCombat('fight',['sheetsneak','graverat']);
      G.cb.hand=[makeCard('jab'),makeCard('hide'),makeCard('sniffout')];
      renderCombat();
    });
    assert.equal(await p.locator('#pBlockBadge').innerText(),'5');
    const hp=await p.evaluate(()=>G.cb.enemies[0].hp);
    await press('#hand [data-card="jab"]');
    await press('#enemyRow .targetable');
    assert.deepEqual(await p.evaluate(()=>[G.cb.energy,G.cb.enemies[0].hp]),[2,hp-6]);
    await resume();
    assert.deepEqual(await p.evaluate(()=>[G.cb.energy,G.cb.enemies[0].hp]),[2,hp-6]);
    await press('#hand [data-card="sniffout"]');
    if(phone)await press('#hand .sel');
    await p.waitForSelector('#modal.visible');
    await p.keyboard.press('Escape');
    assert.ok(await p.locator('#modal.visible').count(),'Discard must resolve');
    await press('#modal .card');
    await p.waitForFunction(()=>!G.cb.busy);
    await p.evaluate(()=>{
      G.cb.hand=[makeCard('hideseek')];G.cb.energy=3;
      G.cb.block=0;
      G.cb.enemies.forEach(e=>{e.move=Object.keys(ENEMIES[e.id].moves).find(k=>ENEMIES[e.id].moves[k].type==='attack');});
      renderCombat();
    });
    const incoming=await p.evaluate(()=>G.cb.enemies.reduce((n,e)=>n+(ENEMIES[e.id].moves[e.move].hits||1),0));
    await press('#hand .card');
    if(phone)await press('#hand .sel');
    await press('#endTurnBtn');
    await p.waitForFunction(()=>G.cb.turn===2&&!G.cb.busy);
    assert.equal(await p.evaluate(()=>G.run.hp),60-incoming,'Ghostly limits each hit until next turn');
    await p.evaluate(()=>{
      G.run.pos=Object.keys(G.run.map.nodes).find(k=>G.run.map.nodes[k].type==='boss');
      G.run.floor=15;
      startCombat('boss',['gluttonoven']);
      G.cb.enemies[0].hp=4;
      G.cb.hand=[makeCard('moonfang')];
      G.run.hp=30;renderCombat();saveRun();
    });
    await resume();
    assert.equal(await p.evaluate(()=>G.cb.kind),'boss');
    await press('#hand .card');
    if(phone)await press('#hand .sel');
    await p.waitForSelector('#screen-reward.active');
    assert.equal(await p.evaluate(()=>G.run.hp),38,'Killing blow heal and Scout both apply');
    await press('.reward-item');
    const coins=await p.evaluate(()=>G.run.coins);
    await resume();
    assert.ok(await p.locator('#screen-reward.active .taken').count());
    assert.equal(await p.evaluate(()=>G.run.coins),coins);
    await press('#rewardDoneBtn');
    assert.deepEqual(await p.evaluate(()=>[G.run.act,G.run.floor]),[2,0]);
    await press('#menuBtn');
    await press('button:has-text("Save and return")');
    await press('#continueBtn');
    assert.equal(await p.evaluate(()=>G.screen),'map');
  },
  async 'gearwell'(p,phone) {
    const press=sel=>phone?p.tap(sel):p.click(sel);
    await press('#mute');
    assert.equal(await p.locator('#mute').getAttribute('aria-pressed'),'true');
    await press('#start');
    await p.waitForFunction(()=>GW.Game.getState().elapsed>0);
    if (phone) await press('[data-action="drop"]'); else await p.keyboard.press('Space');
    assert.equal(await p.evaluate(()=>GW.Game.getState().serial),2);
    await press('#pause');
    const snapshot=await p.evaluate(()=>JSON.stringify(GW.Game.getState()));
    await p.keyboard.press('Space');
    await p.waitForTimeout(250);
    assert.equal(await p.evaluate(()=>GW.Game.getMode()),'paused');
    assert.equal(await p.evaluate(()=>JSON.stringify(GW.Game.getState())),snapshot);
    await press('#start');
    await p.waitForFunction(()=>GW.Game.getMode()==='playing');
    const piece=await p.evaluate(()=>GW.Game.getState().piece);
    await p.keyboard.press('ArrowLeft');
    assert.equal(await p.evaluate(()=>GW.Game.getState().piece.x),piece.x-1);
    for (let i=0;i<24;i++) await p.keyboard.press('Space');
    assert.equal(await p.evaluate(()=>GW.Game.getMode()),'end');
    await press('#start');
    assert.equal(await p.evaluate(()=>GW.Game.getState().score),0);
    assert.equal(await p.evaluate(()=>GW.Game.getState().serial),1);
  },
  async 'stormhook'(p,phone) {
    const press = sel=>phone?p.tap(sel):p.click(sel);
    await press('.sh-card--title .sh-btn--go');
    await p.waitForFunction(()=>SH.Game.world?.p.onGround);
    assert.equal(await p.evaluate(()=>SH.Poses.tips.length),24);
    const {x,y} = await p.evaluate(()=>SH.Input.aim);
    const cdp = await p.context().newCDPSession(p);
    const touch = (type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    if (phone) await touch('touchStart',[{x,y}]);
    else {await p.mouse.move(x,y);await p.mouse.down();}
    await p.waitForFunction(()=>SH.Game.world.hook.attached);
    if (phone) await touch('touchMove',[{x,y:y-45}]);
    else await p.keyboard.down('w');
    await p.waitForFunction(()=>SH.Input.reel<0);
    if (phone) await touch('touchEnd',[]);
    else {await p.keyboard.up('w');await p.mouse.up();}
    await p.waitForFunction(()=>!SH.Game.world.hook.attached);
    await press('.sh-pause');
    const t=await p.evaluate(()=>SH.Game.world.time);
    await p.waitForTimeout(180);
    assert.equal(await p.evaluate(()=>SH.Game.world.time),t);
    await press('.sh-card--paused .sh-btn--go');
    // Check banking through retries without depending on precise swing timing.
    await p.evaluate(()=>{
      SH.Game.startRun(0);
      const w=SH.Game.world;
      w.p.x=w.cores[0].x; w.p.y=w.cores[0].y;
    });
    await p.waitForFunction(()=>SH.Game.world.cores_taken===1);
    const bank=await p.evaluate(()=>SH.Game.state.runScore);
    assert.ok(bank>0);
    await p.evaluate(()=>SH.Game.restartLevel());
    assert.deepEqual(await p.evaluate(()=>{
      const {world:w,state:s}=SH.Game;
      return [w.cores[0].taken,w.cores_taken,s.coresTotal,s.runScore,s.levelScore];
    }),[true,1,1,bank,bank]);
    await p.evaluate(()=>SH.Game.startRun(0));
    assert.equal(await p.evaluate(()=>SH.Game.world.cores[0].taken),false);
  },
  async 'zephyr-circuit'(p,phone) {
    p.setDefaultTimeout(55000);
    const press=s=>phone?p.tap(s):p.click(s);
    await p.waitForFunction(()=>window.ZCRender?.grid.length===8 && ZCRender.grid.every(m=>m.userData.racer));
    assert.equal(await p.locator('.zc-driver-icon').count(),8);
    const id=phone?'thistle':'cobalt';
    await press('[data-id="'+id+'"]');
    assert.equal(await p.evaluate(()=>ZC.UI.racer),id);
    await press('.zc-enter');
    await p.waitForFunction(()=>ZC.Race.state.phase==='countdown' && ZC.Race.state.countdown<3);
    assert.deepEqual(await p.evaluate(()=>[ZC.Race.state.player.id,ZC.Race.state.player.raceTime]),[id,0]);
    if(phone)await press('.zc-pause');
    else await p.keyboard.press('Escape');
    await p.waitForSelector('.zc-timeout');
    const seconds=await p.evaluate(()=>ZC.Race.state.countdown);
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(()=>ZC.Race.state.countdown),seconds);
    await press('.zc-timeout .zc-primary');
    if(!phone)await p.keyboard.down('ArrowUp');
    await p.evaluate(()=>{ZC.Race.state.countdown=.08;});
    await p.waitForFunction(()=>ZC.Race.state.player.speed>2);
    if(!phone)await p.keyboard.up('ArrowUp');
    assert.equal(await p.evaluate(()=>ZCRender.grid.every(m=>m.userData.racer?.model.parent===m)),true);
    if(phone){
      assert.equal(await p.evaluate(()=>{
        const b=document.querySelector('.zc-item').getBoundingClientRect();
        return b.right<innerWidth*.54 && b.bottom<innerHeight*.3;
      }),true);
    }
    await p.evaluate(()=>ZC.Race.load(1,ZC.Race.state.cupOpts));
    await p.waitForFunction(()=>ZCRender.stage.panorama.visible && ZC.Race.state.track.id==='thermal-spire');
    await press('.zc-grid .zc-primary');
    assert.equal(await p.evaluate(()=>ZC.Race.state.player.id),id);
    await p.evaluate(()=>ZC.Race.load(2,ZC.Race.state.cupOpts));
    await p.waitForFunction(()=>ZCRender.stage.panorama.visible && ZC.Race.state.track.id==='cirrus-run');
  },
  async 'ironwake'(p,phone) {
    p.setDefaultTimeout(45000);
    const press=s=>phone?p.tap(s):p.click(s);
    await p.waitForFunction(()=>window.IW?.runtime);
    await press('#start');
    await p.waitForSelector('#scene[data-pilot=tug]');
    await press('[data-action=punch]');
    await p.waitForFunction(()=>IW.runtime.state.time>.35);
    await p.evaluate(()=>{
      const s=IW.runtime.state;
      Object.keys(s).forEach(k=>delete s[k]);
      Object.assign(s,IW.createCampaignState(4));
      IW.start(s);
      s.stage=2;
      s.enemies=s.enemies.filter(v=>v.type==='boss');
      Object.assign(s.player,{x:9,z:-33,angle:Math.PI});
    });
    await p.waitForSelector('#scene[data-sovereign=rigged]');
    await p.evaluate(()=>{IW.runtime.state.time=1;});
    await p.waitForSelector('#reactor:not(.exposed)');
    await p.evaluate(()=>{IW.runtime.state.time=8.05;});
    await p.waitForSelector('#reactor.exposed');
    const [x,y]=await p.evaluate(()=>{
      const {renderer,state}=IW.runtime, b=state.enemies[0];
      const hits=[];
      for(let u=2;u<48;u++) for(let v=9;v<43;v++){
        const x=u*innerWidth/50,y=v*innerHeight/50,q=renderer.pick(x,y,true);
        if(q?.x===b.x && q.z===b.z && document.elementFromPoint(x,y).id==='scene') hits.push([x,y]);
      }
      return hits[Math.floor(hits.length/2)] || [];
    });
    assert.ok(x && y,'No targetable part of the Sovereign visible');
    if(phone){
      await p.touchscreen.tap(x,y);
      await press('[data-action=fire]');
    } else await p.mouse.click(x,y);
    await p.waitForFunction(()=>IW.runtime.state.enemies.some(e=>e.type==='boss' && e.hp<e.maxHp));
    await p.waitForFunction(()=>document.querySelector('#bossHealth').value<1);
  },
  async 'lumen-pinnacle'(p,phone) {
    const press=s=>phone?p.tap(s):p.click(s);
    await p.waitForFunction(()=>LP.state && (LP.paint3d || !document.querySelector('#cabinet').getContext('webgl2')));
    if (phone) await press('#startButton');
    else await p.keyboard.press('Space');
    await p.waitForFunction(()=>LP.state.time>0 && LP.state.balls[0].y<700);
    if (phone) {
      const session=await p.context().newCDPSession(p);
      const touchPoints=await p.evaluate(()=>['leftFlipper','rightFlipper'].map((key,id)=>{
        const b=document.getElementById(key).getBoundingClientRect();
        return {id,x:b.x+b.width/2,y:b.y+b.height/2};
      }));
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
      await p.waitForFunction(()=>LP.state.flippers.left>.3 && LP.state.flippers.right>.3);
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    } else {
      await p.keyboard.down('ArrowLeft');
      await p.waitForFunction(()=>LP.state.flippers.left>.3 && !LP.state.flippers.right);
      await p.keyboard.up('ArrowLeft');
    }
    await p.waitForFunction(()=>LP.state.flippers.left===0 && LP.state.flippers.right===0);
    await press('#pause');
    const time=await p.evaluate(()=>LP.state.time);
    await p.waitForTimeout(180);
    assert.equal(await p.evaluate(()=>LP.state.time),time);
    await press('#resumeButton');
    await p.waitForFunction(t=>LP.state.time>t,time);
    await p.evaluate(()=>{LP.state.ballsRemaining=1; LP.state.balls[0].y=1150;});
    await p.waitForSelector('#gameOverCard',{state:'visible'});
    await p.fill('#playerName','');
    await p.keyboard.type('Ada D');
    assert.equal(await p.inputValue('#playerName'),'Ada D');
    assert.equal(await p.evaluate(()=>LP.state.status),'over');
    await p.keyboard.press('Enter');
    await p.waitForFunction(()=>document.querySelector('#scoreResult').innerText.includes('#25'));
    await press('#replayButton');
    assert.equal(await p.evaluate(()=>LP.state.ballsRemaining),3);
  },
  async 'crimson-descent'(p,phone) {
    const press=s=>phone?p.tap(s):p.click(s);
    await p.waitForFunction(()=>ready && window.descentView);
    await press('#launch');
    await p.waitForFunction(()=>state.phase==='playing');
    await press('#mapBtn');
    const frozen=await p.evaluate(()=>state.time);
    await p.waitForTimeout(100);
    assert.equal(await p.evaluate(()=>state.time),frozen);
    await press('#chart [data-close]');
    await p.keyboard.down('Space');
    await p.waitForFunction(()=>lander.thrusting);
    await p.keyboard.up('Space');
    assert.deepEqual(await p.evaluate(()=>{
      Object.assign(lander,{x:400,y:301,vx:0,vy:-10,fuel:22});
      const underside=!attemptLanding()&&checkWallCollision()&&lander.fuel===22;
      Object.assign(lander,{x:351,y:263,vx:6,vy:1});
      const side=!attemptLanding()&&checkWallCollision()&&lander.y===263;
      Object.assign(lander,{x:400,y:241,vx:0,vy:18,fuel:22});
      const landed=attemptLanding();
      Object.assign(lander,weaponLocation);
      handleGunPickup();
      lander.y-=38;lander.vy=-8;
      return [underside,side,landed,lander.fuel,weapon.hasGun,weapon.ammo];
    }),[true,true,true,100,true,50]);
    await p.keyboard.down('f');
    await p.waitForFunction(()=>weapon.ammo<50);
    await p.keyboard.up('f');
    await press('#howToBtn');
    const stateSnap=await p.evaluate(()=>[state.time,lander.y,projectiles.length]);
    await p.waitForTimeout(170);
    assert.deepEqual(await p.evaluate(()=>[state.time,lander.y,projectiles.length]),stateSnap);
    await p.keyboard.press('Escape');
    for(const n of [1,2]){
      assert.equal(await p.evaluate(()=>state.phase),'playing');
      const result=await p.evaluate(()=>{
        const count=hostages.length;
        state.levelStartTime=2;
        Object.assign(lander,exit);
        const locked=!attemptExit();
        for(const h of hostages){lander.x=h.x;lander.y=h.y-30;handleHostageRescue();}
        Object.assign(lander,exit);
        const rescue=state.rescueScore;
        const complete=attemptExit();
        return [count,locked,rescue,complete];
      });
      assert.deepEqual(result,n===1?[4,true,1000,true]:[9,true,2250,true]);
      if(n===1) await p.waitForFunction(()=>state.currentLevel===2 && state.phase==='playing' && weapon.hasGun);
    }
    assert.equal(await p.evaluate(()=>state.totalScore>=6250 && state.phase==='landed'),true);
    await press('#playAgainBtn');
    await p.waitForFunction(()=>state.phase==='playing' && state.currentLevel===1);
    assert.deepEqual(await p.evaluate(()=>[weapon.hasGun,state.totalScore,hostages.length]),[false,0,4]);
    await p.evaluate(()=>{Object.assign(lander,{x:400,y:241,vx:0,vy:65});attemptLanding();});
    assert.deepEqual(await p.evaluate(()=>[state.phase,state.totalScore]),['crashed',0]);
  },
  async 'neon-brick-breaker'(p,phone) {
    const press=s=>phone?p.tap(s):p.click(s);
    await p.waitForSelector('#play');
    await p.keyboard.press('p');
    assert.equal(await p.evaluate(()=>arcade.paused),false);
    await press('#play');
    if(phone)await press('#serve');
    else await p.keyboard.press('Space');
    await p.waitForFunction(()=>arcade.state.clock>.12);
    await press('#pause');
    const snapshot=()=>p.evaluate(()=>{
      const s=arcade.state;
      return [s.clock,s.paddle.x,s.balls[0].y,s.magnet,s.gateAge];
    });
    const frozen=await snapshot();
    await p.mouse.move(40,340);
    await p.waitForTimeout(200);
    assert.deepEqual(await snapshot(),frozen);
    await press('#resume');
    if(await p.isVisible('#serve'))await press('#serve');
    await p.waitForFunction(t=>arcade.state.clock>t,frozen[0]);
    await p.evaluate(()=>{const s=arcade.state;Neon.launch(s);s.lives=3;s.balls=[];});
    await p.waitForSelector('#serve');
    assert.equal(await p.textContent('#lives'),'2');
    await press('#serve');
    await p.evaluate(()=>{arcade.state.bricks.forEach(b=>b.alive=false);});
    await press('#resume');
    assert.equal(await p.textContent('#level'),'02');
    await press('#serve');
    await p.evaluate(()=>{const s=arcade.state;s.lives=1;s.balls=[];});
    await p.waitForSelector('#curtain');
    await p.keyboard.press('ArrowLeft');
    await press('#resume');
    assert.deepEqual(await p.evaluate(()=>{
      const s=arcade.state;return [s.level,s.lives,s.score,s.status];
    }),[1,3,0,'ready']);
    await p.setViewportSize({width:812,height:375});
    await p.waitForTimeout(160);
    assert.equal(await p.evaluate(()=>['game','readout','ticker'].every(id=>{
      const r=document.getElementById(id).getBoundingClientRect();
      return r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1;
    })),true);
  },
  async 'bastion-builder'(p,phone) {
    const press = s=>phone ? p.tap(s) : p.click(s);
    await press('#overlay');
    await p.waitForFunction(()=>running);
    await press('#finishTurnBtn');
    assert.equal(await p.evaluate(()=>breachUntil>state.time && running && breach.length>0),true);
    await press('#howToBtn');
    const time = await p.evaluate(()=>buildTimer);
    await p.waitForTimeout(150);
    assert.equal(await p.evaluate(()=>buildTimer),time);
    await press('#howTo .tap');
    await p.waitForFunction(t=>buildTimer<t,time);
    await press('[data-type="patch"]');
    await p.evaluate(()=>burnCell(3,3));
    const pt = await p.evaluate(()=>{
      const {x,y}=canvas.getBoundingClientRect();
      return {x:x+(vertical?ROWS-3.5:3.5)*tile,y:y+3.5*tile};
    });
    if(phone)await p.touchscreen.tap(pt.x,pt.y);
    else await p.mouse.click(pt.x,pt.y);
    assert.deepEqual(await p.evaluate(()=>[state.bricks,hasWallAt(3,3),isCellBurned(3,3)]),[58,true,false]);
    await press('#undoBtn');
    assert.deepEqual(await p.evaluate(()=>[state.bricks,hasWallAt(3,3),isCellBurned(3,3)]),[60,false,true]);
    assert.deepEqual(await p.evaluate(()=>{
      for(let x=6;x<=14;x++)for(let y=3;y<=11;y++){
        if ((x===6||x===14||y===3||y===11) && (x!==6 || y!==3)){
          currentPiece=[[0,0]];placeWall(x,y);
        }
      }
      checkFort();
      const open=!isKeepEnclosed();
      placeWall(6,3);placeCannon(7,4);placeCannon(15,4);checkFort();
      return [open,isKeepEnclosed(),...cannons.map(c=>c.enclosed)];
    }),[true,true,true,false]);
    await press('#finishTurnBtn');
    await p.waitForFunction(()=>state.phase==='battle');
    await press('#howToBtn');
    const fleet = await p.evaluate(()=>ships.length);
    await p.waitForTimeout(1100);
    assert.equal(await p.evaluate(()=>ships.length),fleet);
    await p.keyboard.press('Escape');
    await p.waitForFunction(n=>ships.length>n,fleet);
  },
  async 'aurora-tower-defense'(p,phone) {
    const press = async (selector,options={})=>phone?p.tap(selector,options):p.click(selector,options);
    await press('#overlay');
    await p.waitForFunction(()=>running);
    assert.equal(await p.evaluate(()=>vertical),phone);
    const at = async (x,y)=>{
      const position=await p.evaluate(([x,y])=>board(x,y),[x,y]);
      await press('#game',{position});
    };
    await at(2,2); // trail
    assert.equal(await p.evaluate(()=>towers.length),0);
    await at(2,3);
    await at(2,3);
    assert.deepEqual(await p.evaluate(()=>[towers.length,towers[0].lvl,state.coins]),[1,2,35]);
    await press('[data-type="slow"]');
    await at(4,3);
    await at(4,3);
    assert.equal(await p.textContent('#coins'),'0');
    await press('#launch');
    await p.waitForFunction(()=>spawning);
    await press('#speed');
    assert.equal(await p.evaluate(()=>speed),2);
    await press('#speed');
    await press('#howToBtn');
    const pending = await p.evaluate(()=>pendingSpawns);
    await p.waitForTimeout(950);
    assert.equal(await p.evaluate(()=>pendingSpawns),pending);
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>enemies.length>0);
    await p.setViewportSize({width:812,height:375});
    assert.equal(await p.evaluate(()=>enemies.every(e=>Math.abs(e.y/tile-2.5)<.01)),true);
    await p.evaluate(()=>{
      for(let i=0;i<1800 && state.wave===1;i++) {dt=1/60;aimAndShoot();moveBullets();moveEnemies();updateWaves();}
    });
    assert.equal(await p.evaluate(()=>state.wave),2);
  },
  async 'core-crisis'(p,phone) {
    await p.click('#startBtn');
    if (phone) {
      await p.tap('#jump');
      await p.tap('#jump');
      await p.tap('#dive');
    } else {
      await p.keyboard.press('ArrowUp');
      await p.keyboard.press('Space');
    }
    await p.click('#pauseBtn');
    assert.equal(await p.textContent('#pauseBtn'),'Resume');
    await p.click('#pauseBtn');
    assert.equal(await p.textContent('#pauseBtn'),'Pause');
  },
  async 'nova-striker'(p,phone) {
    assert.equal(await p.locator('#sortie').isVisible(),false);
    if (phone) {
      await p.tap('#overlay');
    } else {
      await p.click('#audioIcon');
      assert.equal(await p.evaluate(()=>nova.running),false);
      await p.keyboard.press('p');
      assert.equal(await p.evaluate(()=>nova.paused),false);
      await p.locator('#overlay').focus();
      await p.keyboard.press('Space');
    }
    await p.waitForFunction(()=>nova.running && !nova.paused);
    await p.waitForFunction(()=>document.documentElement.dataset.sculptures);
    if (phone) await p.waitForFunction(()=>document.documentElement.dataset.sculptures==='cycles');
    else await p.waitForFunction(()=>sculptures.ready('striker')&&sculptures.cached()>0);
    await p.click('#pause');
    const pos = await p.evaluate(()=>nova.state.enemies[0].y);
    await p.waitForTimeout(220);
    assert.equal(await p.evaluate(()=>nova.state.enemies[0].y),pos);
    await p.click('#resume');
    await p.waitForFunction(y=>nova.state.enemies[0].y>y,pos);
    for (const wave of [4,8,12,14,15]) {
      await p.evaluate(n=>{NOVA.setupWave(nova.state,n);},wave);
      if (!phone) await p.waitForFunction(()=>nova.state.enemies.every(e=>sculptures.ready(e.name)));
      await p.waitForFunction(()=>nova.state.enemies[0].y>20);
      assert.equal(await p.evaluate(()=>nova.state.wave),wave);
    }
  },
};
async function check(browser,id,phone) {
  const p = await browser.newPage({viewport:phone ? {width:390,height:844} : {width:1366,height:820},
    isMobile:phone,hasTouch:phone});
  const issues = [];
  p.on('pageerror',err=>issues.push(err.stack));
  p.on('response',res=>{if (res.status()>=400) issues.push(res.url());});
  p.setDefaultTimeout(15000);
  const base = 'http://127.0.0.1:'+server.address().port;
  await p.route('**/*',route=>{
    const url = route.request().url();
    if (!url.startsWith(base) || phone && id==='nova-striker' && url.endsWith('.glb')) return route.abort();
    return route.continue();
  });
  try {
    await p.goto(base+'/'+id+'/index.html'+(id==='nova-striker'?'?models=live':''),{waitUntil:'domcontentloaded'});
    await p.waitForTimeout(600);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Horizontal overflow');
    await games[id](p,phone);
    assert.deepEqual(issues,[]);
    console.log(id,phone?'phone':'desktop','OK');
  } catch (err) {
    console.error(id,phone?'phone':'desktop',issues,err);
    process.exitCode = 1;
  } finally { await p.close(); }
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:process.env.ARCADE_BROWSER,
    args:['--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const ids = process.argv.slice(2);
    for (const id of ids.length ? ids : Object.keys(games)) {
      for (const phone of [false,true]) await check(browser,id,phone);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
