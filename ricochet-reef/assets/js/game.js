(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const {levels,regions}=Reefs;
  const id='ricochet-reef', key=id+'-v1';
  const board=$('#table'), panel=$('#panel'), entry=scoreEntry($('#entry'),id,$('#board'));
  const fmt=n=>n.toLocaleString('en-US');
  const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
  const art=kind=>'<i class="sprite '+kind+'" aria-hidden="true"></i>';

  let saved;
  try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
  const data={
    best:levels.map((_,i)=>{
      const n=saved?.best?.[i];
      return Number.isSafeInteger(n) && n>0 && n<1000000?n:0;
    }),
    stars:levels.map((_,i)=>saved?.stars?.[i]===true),
    slow:saved?.slow===true,
    reduced:saved?.reduced ?? matchMedia('(prefers-reduced-motion:reduce)').matches,
    sound:saved?.sound!==false
  };
  function save() {
    try { localStorage.setItem(key,JSON.stringify(data)); } catch {}
  }
  const sum=()=>data.best.reduce((a,b)=>a+b,0);
  const next=()=>data.best.indexOf(0);
  let s=null,index=-1,angle=0,elapsed=0,drag=null,turn=0,turnAge=0,fine=false;
  let resultDelay=0,toastTime=0,shown='',simTime=0,guideFrom='';
  let music,context,track='';
  const themes=['tide','grove','crown'];
  const clips={};
  async function loadClip(file) {
    const response=await fetch('assets/audio/'+file+'.mp3');
    if (!response.ok) throw Error('Audio unavailable');
    return context.decodeAudioData(await response.arrayBuffer());
  }
  async function soundtrack() {
    const file=themes[Math.max(0,Math.floor(index/5))];
    if (!context || !data.sound || file===track) return;
    track=file;
    try {
      const buffer=await loadClip(file);
      if (track!==file) return;
      if (music) {
        music.volume.setTargetAtTime(0,context.currentTime,.09);
        music.source.stop(context.currentTime+.5);
      }
      music=play(buffer,0,1,true);
      syncMusic();
    } catch { if (track===file) track=''; }
  }
  function audioStart() {
    if (!data.sound) return;
    try {
      if (!context) {
        context=new AudioContext();
        for (const file of ['launch','plop','pop','puff','pearl','clear']) {
          loadClip(file).then(buffer=>clips[file]=buffer).catch(()=>{});
        }
      }
      if (context.state==='suspended') context.resume().catch(()=>{});
      soundtrack();
    } catch {}
  }
  function play(file,volume=.55,pitch=1,loop=false) {
    const buffer=loop?file:clips[file];
    if (!buffer || (!loop && !data.sound)) return;
    const source=context.createBufferSource(), gain=context.createGain();
    source.buffer=buffer;
    source.loop=loop;
    source.playbackRate.value=pitch;
    gain.gain.value=volume;
    source.connect(gain).connect(context.destination);
    source.start();
    return {source,volume:gain.gain};
  }
  function syncMusic() {
    if (music) music.volume.setTargetAtTime(panel.open ? .095 : .26,context.currentTime,.07);
  }
  function sound() {
    data.sound=!data.sound;
    if (data.sound) { audioStart(); play('plop'); }
    else if (context) context.suspend().catch(()=>{});
    prefs();save();
  }
  function prefs() {
    $('#sound').setAttribute('aria-pressed',data.sound);
    $('#sound use').setAttribute('href',data.sound?'#loud':'#mute');
    $('#pace').textContent=data.slow?'Slow · On':'Slow · Off';
    $('#pace').setAttribute('aria-pressed',data.slow);
    for (const [name,flag,label] of [['slow',data.slow,'Slow motion'],['motion',data.reduced,'Reduced effects']]) {
      $('#'+name).setAttribute('aria-pressed',flag);
      $('#'+name).textContent=label+(flag?' · On':' · Off');
    }
  }
  function pace() { data.slow=!data.slow; prefs(); save(); }
  function controlsOff() { drag=null; turn=0; fine=false; turnAge=0; }
  function foreground(playing) {
    document.body.classList.toggle('playing',playing);
    $('#home').hidden=playing;
    $('#arcade').hidden=playing;
    for (const selector of ['#map','#game','.brand','#pause']) $(selector).hidden=!playing;
  }
  function background(region) {
    document.body.dataset.world=region;
    const base='url("art/'+regions[region].art;
    $('#ocean').style.setProperty('--landscape',base+'.webp")');
    $('#ocean').style.setProperty('--portrait',base+'-tall.webp")');
  }
  function title() {
    close();
    s=null; index=-1; resultDelay=0;
    foreground(false);background(0);soundtrack();
    $('#start span').textContent=next()===0?'Play':next()===-1?'Replay':'Continue';
    $('#record').hidden=!sum();
    $('#record').textContent='Reef score  '+fmt(sum())+'   ·   '+data.stars.filter(Boolean).length+'/15 stars';
    Sea.reset(data.reduced);
    $('#start').focus({preventScroll:true});
  }
  function start(i) {
    close();
    index=i;
    audioStart();
    s=Table.make(levels[i]);
    angle=s.angle;
    resultDelay=elapsed=toastTime=0;
    foreground(true);
    const region=Math.floor(i/5);
    background(region);
    $('#region').textContent=(i+1)+' / 15 · '+regions[region].name;
    $('#level').textContent=s.level.name;
    $('#callout').hidden=true;
    $('#dots').innerHTML=data.best.map((v,j)=>'<span class="'+(j===i?'here':v?'done':'')+'"></span>').join('');
    $('.boss').hidden=!s.level.king;
    hud();
    Sea.reset(data.reduced);
    board.focus({preventScroll:true});
    Sea.draw(s,angle,simTime,0);
    play('plop',.35,1.24);
  }
  function hud() {
    $('#score').textContent=fmt(s.score);
    $('#shots').textContent=s.shots;
    $('#fish').textContent=s.saved+'/'+s.fish;
    $('#star').classList.toggle('won',s.star);
    $('#star').setAttribute('aria-label',s.star?'Starfish collected':'Starfish remaining');
    if (s.level.king) $('#hp').textContent='×'+s.items.find(o=>o.kind==='king').hp;
    const aiming=s.phase==='aim', puffing=s.phase==='swim' && s.puff;
    $('#action').textContent=aiming?'Launch':puffing?'Puff!':s.phase==='swim'?'Glide':s.phase==='clear'?'Clear!':'Retry';
    $('#action').disabled=!aiming && !puffing;
    $('#action').classList.toggle('ready',puffing);
    $('#cw').disabled=$('#ccw').disabled=!aiming;
    const message=aiming?(s.stung?'Puff before touching an urchin to clear it.':s.level.tip):
      puffing?'Tap anywhere in the pool to puff now!':
      s.phase==='swim'?'Keep bouncing! Your puff refills next shot.':
      s.phase==='clear'?'School rescued!':'Out of shots';
    if ($('#tip').textContent!==message) $('#tip').textContent=message;
  }
  function toast(message) {
    $('#callout').hidden=false;
    $('#callout').textContent=message;
    toastTime=1;
  }
  function handleEvents() {
    if (!s.events.length) return;
    let pop=false,explosion=false;
    for (const e of s.events) {
      Sea.effect(e);
      if (e.type==='fire') play('launch',.48,1.45);
      if (e.type==='wave' && !explosion) {
        play('puff',.53,e.radius===Table.PUFF?1.4:.98);
        explosion=true;
      }
      if (e.type==='bank') play('plop',e.kind==='wall' ? .27 : .53,e.kind==='gate'?1.75:e.kind==='shell'?1.38:.88);
      if (e.type==='hit' && !pop) {
        play(e.kind==='star'||e.kind==='pearl'?'pearl':'pop',.68,.85+e.mult*.105);
        pop=true;
      }
      if (e.type==='sting') { toast('Stung!'); play('plop',.85,.51); }
      if (e.type==='settle') {
        angle=s.angle;
        if (s.phase==='clear' || s.phase==='empty') {
          resultDelay=.78;
          if (s.phase==='clear') {
            if (s.bonus) toast('Spare shots  +'+fmt(s.bonus));
            s.record=s.score>data.best[index];
            s.improved=s.record && data.best[index]>0;
            data.best[index]=Math.max(data.best[index],s.score);
            if (s.star) data.stars[index]=true;
            save();
            play('clear',.73);
          } else play('plop',.64,.63);
        } else if (!s.stung && s.chain>=4) toast(s.chain+'-hit combo!');
      }
    }
    s.events.length=0;
    hud();
  }
  function action() {
    if (!s || panel.open || resultDelay) return;
    audioStart();
    controlsOff();
    $('#callout').hidden=true;
    if (s.phase==='aim') { elapsed=0; Table.fire(s,angle); }
    else Table.burst(s);
    handleEvents();
  }
  function close() {
    controlsOff();
    shown='';
    if (panel.open) panel.close();
    entry.reset();
    syncMusic();
  }
  function open(type,kicker,heading,badge='') {
    controlsOff();
    shown=type;
    $('#kicker').textContent=kicker;
    $('#heading').textContent=heading;
    $('#badge').innerHTML=badge?art(badge):'';
    $('#victory').hidden=true;
    $('#dismiss').hidden=type==='summary';
    $('#exit').hidden=!s || type==='guide';
    for (const name of ['chart','guide','summary','options']) $('#'+name).hidden=type!==name;
    $('#choices').replaceChildren();
    panel.classList.toggle('chart',type==='chart');
    if (!panel.open) panel.showModal();
    panel.scrollTop=0;
    syncMusic();
  }
  function choose(label,fn,primary=true,symbol='') {
    const button=document.createElement('button');
    button.className=primary?'primary':'secondary';
    if (symbol) button.innerHTML=icon(symbol);
    button.append(label);
    button.onclick=fn;
    $('#choices').append(button);
    if (primary) button.focus({preventScroll:true});
  }
  function resume() {
    close();
    if (s) board.focus({preventScroll:true});
  }
  function pause() {
    if (!s || resultDelay || shown==='summary') return;
    open('options','Reef '+(index+1)+' · '+s.level.name,'Paused');
    choose('Resume',resume,true,'play');
    choose('How to play',help,false);
  }
  function help() {
    if (resultDelay) return;
    guideFrom=shown;
    open('guide','Ricochet Reef','How to play');
    choose('Got it',dismiss);
  }
  function dismiss() {
    if (shown==='summary') return;
    if (shown==='guide' && guideFrom==='options') return pause();
    if (s && (s.phase==='clear' || s.phase==='empty')) return title();
    resume();
  }
  function chart() {
    if (resultDelay) return;
    entry.reset();
    const stars=data.stars.filter(Boolean).length;
    open('chart','Reef score · '+fmt(sum())+'  /  '+stars+(stars===1?' star':' stars'),'Reef map');
    const list=$('#chart');
    list.replaceChildren();
    regions.forEach((region,i)=>{
      const section=document.createElement('section');
      section.innerHTML='<h3>'+region.name+'</h3><div class="islands"></div>';
      for (let j=i*5;j<i*5+5;j++) {
        const b=document.createElement('button');
        b.disabled=j>0 && !data.best[j-1];
        b.className=data.best[j]?'played':b.disabled?'':'next';
        b.title=levels[j].name;
        const description=b.disabled?'Locked':data.best[j]?fmt(data.best[j]):'Play';
        b.setAttribute('aria-label','Reef '+(j+1)+', '+levels[j].name+', '+description+(data.stars[j]?', star collected':''));
        b.innerHTML=(j+1)+'<small>'+description+'</small>'+(data.stars[j]?art('sun'):'');
        b.onclick=()=>start(j);
        section.lastElementChild.append(b);
      }
      list.append(section);
    });
    choose(s && s.phase!=='clear' && s.phase!=='empty'?'Resume':'Back',dismiss);
  }
  function results() {
    const clear=s.phase==='clear', finale=clear && index===levels.length-1;
    const name=s.level.name;
    open('summary','Reef '+(index+1)+' · '+name,
      finale?'The reef is free!':clear?s.level.king?'King Ink retreats!':'School rescued!':'Out of shots',
      finale?'':clear?s.star?'sun':'puff':'spike');
    if (finale) {
      $('#victory').src='assets/art/victory.webp';
      $('#victory').hidden=false;
      $('#kicker').textContent='15 reefs cleared · '+data.stars.filter(Boolean).length+' / 15 stars';
    }
    const missing=s.fish-s.saved, king=s.items.find(o=>!o.gone && o.kind==='king');
    $('#outcome').textContent=clear?
      [s.improved?'New best!':'',s.bestChain+'-hit combo',s.star?'Starfish found':'',s.bonus?'+'+s.bonus+' spare shot bonus':''].filter(Boolean).join(' · '):
      [missing?missing+' fish left':'',king?king.hp+' more '+(king.hp===1?'hit':'hits')+' on King Ink':'','Retry for free'].filter(Boolean).join(' · ');
    $('#earned').innerHTML='This reef<b>'+fmt(s.score)+'</b>';
    $('#combined').innerHTML='Best total<b>'+fmt(sum())+'</b>';
    if (s.record) entry.offer(sum());
    if (clear && !finale) choose('Next reef',()=>start(index+1),true,'play');
    else if (finale) choose('Reef map',chart,true,'route');
    choose('Retry',()=>start(index),!clear,'again');
    if (!clear) choose('Reef map',chart,false,'route');
  }

  $('#arcade').addEventListener('click',()=>context?.suspend());
  $('#start').onclick=()=>start(Math.max(0,next()));
  $('#pause').onclick=pause;
  $('#map').onclick=$('#open-map').onclick=chart;
  $('#help').onclick=$('#how').onclick=help;
  $('#sound').onclick=sound;
  $('#action').onclick=action;
  $('#restart').onclick=()=>{ if (!resultDelay) start(index); };
  $('#slow').onclick=$('#pace').onclick=pace;
  $('#motion').onclick=()=>{
    data.reduced=!data.reduced;
    prefs(); save(); Sea.reset(data.reduced);
  };
  $('#dismiss').onclick=dismiss;
  $('#exit').onclick=title;
  panel.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  function point(e) {
    const [x,y]=Sea.fromClient(e.clientX,e.clientY);
    if (Math.hypot(x-s.x,y-s.y)<13) return false;
    angle=Math.atan2(y-s.y,x-s.x);
    return true;
  }
  board.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0 || resultDelay || panel.open) return;
    e.preventDefault();
    board.focus({preventScroll:true});
    audioStart();
    if (s.phase==='swim') return action();
    turn=0;
    drag=e.pointerId;
    board.setPointerCapture(drag);
    point(e);
  });
  board.addEventListener('pointermove',e=>{
    if (!s || panel.open || s.phase!=='aim' || !e.isPrimary) return;
    if (drag===e.pointerId || (e.pointerType==='mouse' && !e.buttons && !turn)) point(e);
  });
  board.addEventListener('pointerup',e=>{
    if (drag!==e.pointerId || !s) return;
    drag=null;
    const rect=board.getBoundingClientRect();
    if (e.clientX>=rect.left && e.clientX<=rect.right && e.clientY>=rect.top && e.clientY<=rect.bottom && point(e)) action();
  });
  board.addEventListener('lostpointercapture',()=>drag=null);
  board.addEventListener('contextmenu',e=>e.preventDefault());
  function steer(dir) {
    if (!s || s.phase!=='aim' || panel.open) return;
    turn=dir;turnAge=0;angle+=dir*(fine ? .003 : .022);
  }
  for (const [button,dir] of [[$('#ccw'),-1],[$('#cw'),1]]) {
    button.onpointerdown=e=>{
      if (e.button!==0) return;
      button.setPointerCapture(e.pointerId);
      steer(dir);
    };
    button.onlostpointercapture=()=>turn=0;
    button.onclick=e=>{ if (!e.detail) { steer(dir); turn=0; } };
  }
  window.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,form')) return;
    const k=e.key.toLowerCase();
    if (panel.open) {
      if (k==='p' && shown==='options' && !e.repeat) resume();
      return;
    }
    if (k==='m' && !e.repeat) return sound();
    if (!s) return;
    if (k==='shift') fine=true;
    if (k==='escape' && drag!==null) { drag=null; return; }
    if (k==='escape' || k==='p') { if (!e.repeat) pause(); return; }
    if (k==='r' && !e.repeat && !resultDelay) return start(index);
    if (k==='arrowleft'||k==='arrowright'||k==='a'||k==='d') {
      e.preventDefault();fine=e.shiftKey;
      if (!e.repeat) steer(k==='arrowleft'||k==='a'?-1:1);
    }
    if ((k===' ' || k==='enter') && !e.target.closest('button,a')) {
      e.preventDefault();if (!e.repeat) action();
    }
  });
  window.addEventListener('keyup',e=>{
    const k=e.key.toLowerCase();
    if (k==='shift') fine=false;
    if (['arrowleft','arrowright','a','d'].includes(k)) turn=0;
  });
  window.addEventListener('blur',controlsOff);
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) {
      context?.suspend().catch(()=>{});
      if (s && !panel.open) pause();
    } else if (data.sound && context) context.resume().catch(()=>{});
  });
  window.addEventListener('resize',()=>{drag=null; Sea.resize();});
  document.fonts.ready.then(Sea.resize);

  let then=0;
  function frame(ms) {
    const dt=Math.max(0,Math.min((ms-then)/1000,.08));
    then=ms;
    if (!panel.open) {
      simTime+=dt;
      Sea.ambient(simTime,!s);
      if (s) {
        if (turn && s.phase==='aim') {
          turnAge+=dt;
          if (turnAge>.16) angle+=turn*dt*(fine ? .22 : turnAge>.7 ? 2.35 : 1.08);
        }
        if (toastTime>0 && (toastTime-=dt)<=0) $('#callout').hidden=true;
        if (resultDelay>0) {
          resultDelay=Math.max(0,resultDelay-dt);
          if (!resultDelay) results();
        }
        if (s.phase==='swim') {
          elapsed+=dt*Table.HZ*(data.slow ? .48 : 1)*(Table.danger(s) ? .36 : 1);
          while (elapsed>=1 && s.phase==='swim') {
            Table.tick(s);
            elapsed--;
          }
          handleEvents();
        }
        Sea.draw(s,angle,simTime,dt);
      }
    }
    requestAnimationFrame(frame);
  }
  prefs();
  title();
  requestAnimationFrame(frame);
})();
