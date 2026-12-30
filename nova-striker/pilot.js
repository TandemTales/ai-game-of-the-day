// Flight deck, input, saved audio preference, and optional leaderboard.
const nova=(function(N){
  const id=k=>document.getElementById(k);
  const {W,fleet,region,items,DT,clamp}=N;
  const scores=scoreEntry(id('postScore'),'nova-striker',id('scores'));
  const canvas=id('game'),slider=id('controlSlider'),manual=id('manual');
  const input={left:false,right:false,slow:false,target:null};
  const roster={},badges={};
  const muteKey='nova-striker:muted',sfx={},effects=[];
  const music=['01','02'].map(i=>{
    const song=new Audio();
    song.preload='none';
    song.src='assets/Game_Score_'+i+'.mp3';
    song.volume=.58;
    return song;
  });
  let track=0,muted=false;
  let s=null,paused=false,running=false,current='home',vessel='striker';
  let pointer=null,drag=false,hold=0,bank=0,prev=0,notice=0,returnTo;
  try{muted=localStorage.getItem(muteKey)==='1';}catch{}
  const names={collect:'player_upgrade',destroy:'alien_exploding_small',large:'alien_exploding_large',
    chain:'player_electricity',spark:'alien_hit',hit:'player_hit',fatal:'player_exploding',break:'player_shield'};
  function play(key){
    if(muted||!names[key])return;
    const now=performance.now();
    const gap={spark:155,destroy:109,chain:525}[key]||46;
    if(now<(sfx[key]||0))return;
    sfx[key]=now+gap;
    const fx=effects.find(node=>node.paused||node.ended);
    if(!fx&&effects.length>=10)return;
    const node=fx||new Audio();
    if(!fx)effects.push(node);
    node.src='assets/ns_sfx_'+names[key]+'.wav';
    node.volume=({spark:.28,chain:.28,destroy:.48,collect:.72})[key]||.74;
    node.play().catch(()=>{});
  }
  function audio(){
    const play=running&&!paused&&!muted&&!s?.over;
    if(play)music[track].play().catch(()=>{});
    else{
      music[track].pause();
      if(muted||paused||!running)for(const node of effects)node.pause();
    }
    id('audioIconImg').src=muted?'assets/muted.png':'assets/unmuted.png';
    id('audioIcon').setAttribute('aria-pressed',String(!muted));
    id('audioIcon').setAttribute('aria-label',muted?'Turn sound on':'Mute sound');
  }
  for(const song of music)song.onended=()=>{track=(track+1)%music.length;audio();};
  function toggleSound(){
    muted=!muted;
    try{localStorage.setItem(muteKey,muted?'1':'0');}catch{}
    audio();
  }
  function clearControls(){
    input.left=input.right=input.slow=false;
    input.target=pointer=null;
    drag=false;
  }
  function screen(key){
    current=document.body.dataset.screen=key;
    id('home').hidden=key!=='home';
    id('hangar').hidden=key!=='hangar';
    id('back').hidden=key!=='hangar';
    id('arcade').hidden=key!=='home';
    id('sortie').hidden=!['flight','report'].includes(key);
    id('sortie').inert=key!=='flight';
    id('interlude').hidden=key!=='report';
    clearControls();
    document.activeElement.blur?.();
  }
  function hideManual(){
    manual.hidden=true;
    for(const node of manual.parentElement.children)node.inert=node.id==='sortie'&&current!=='flight';
    returnTo?.focus({preventScroll:true});
  }
  function openManual(){
    returnTo=document.activeElement;
    for(const node of manual.parentElement.children)node.inert=node!==manual;
    manual.hidden=false;
    manual.scrollTop=0;
    id('closeHelp').focus({preventScroll:true});
  }
  function fillHangar(){
    for(const [key,f] of Object.entries(fleet)){
      const b=roster[key]=document.createElement('button');
      b.title=f.title;
      const image=document.createElement('img');
      image.alt=f.title;image.src='assets/fleet/'+key+'/portrait.webp';
      b.append(image);
      b.onclick=()=>choose(key);
      id('roster').append(b);
    }
    for(const [key,v] of Object.entries(items)){
      const div=document.createElement('div'),name=document.createElement('span');
      name.textContent=v[0];
      const picture=flight.icons[key].cloneNode();
      picture.alt='';
      div.append(picture,name);id('capsules').append(div);
      if(key==='life')continue;
      const label=badges[key]=document.createElement('b');
      label.title=v[0];label.hidden=true;label.style.color=v[2];
      const icon=picture.cloneNode();
      icon.alt=v[0];label.append(icon,document.createElement('span'));
      id('gear').append(label);
    }
  }
  function choose(name){
    vessel=name;
    sculptures.inspect(name);
    const f=fleet[name];
    id('designation').textContent=f.role+' · '+(name==='striker'?'Player ship':'Wave '+f.wave);
    id('ship').textContent=f.title;
    id('dossier').textContent=f.text;
    id('drill').textContent=name==='striker'?'Practice all waves':'Practice wave '+f.wave;
    for(const [key,b] of Object.entries(roster))b.setAttribute('aria-pressed',String(key===name));
  }
  function hangar(){
    screen('hangar');
    choose(vessel);
  }
  function home(){
    running=paused=false;
    s=null;
    scores.reset();
    flight.reset();
    sculptures.stage([]);
    screen('home');
    audio();
  }
  function start(drill=''){
    scores.reset();
    screen('flight');
    running=true;
    paused=false;
    hold=bank=notice=0;prev=performance.now();
    s=N.create(drill);
    id('notice').textContent='';
    id('mode').textContent=s.drill?'Practice':'Score';
    flight.reset();
    flight.fit(s);
    processEvents();
    flight.draw(s);
    gauges();
    audio();
  }
  function report(){
    screen('report');
    const lost=s.over==='lost',practice=!!s.drill;
    const name=practice?'Practice':'Mission';
    const total=s.score.toLocaleString();
    id('report').textContent=(practice?'Unranked · ':'')+'Wave '+s.wave+' / 15';
    id('message').textContent=paused?'Paused':name+(lost?' failed':' complete');
    id('summary').textContent=total+' points · '+s.kills+(s.kills===1?' ship down':' ships down');
    id('resume').textContent=paused?'Resume':'Fly again';
    id('return').textContent=practice?'Hangar':'Home';
    id('helpWhilePaused').hidden=!paused;
    if(!paused&&!practice&&s.score>0)scores.offer(s.score);
    id('interlude').scrollTop=0;
    id('resume').focus({preventScroll:true});
  }
  function pause(){
    if(!running||paused||s.over)return;
    paused=true;audio();report();
  }
  function resume(){
    if(!s||!manual.hidden)return;
    if(!paused){start(s.drill);return;}
    paused=false;screen('flight');
    prev=performance.now();
    bank=0;
    audio();
  }
  function leave(){
    const drill=s?.drill;
    home();
    if(drill)hangar();
  }
  function say(text,hue,time=1.28){
    notice=s.time+time;
    const tip=id('notice');
    tip.textContent=text;tip.style.color=hue;tip.style.opacity=1;
  }
  function processEvents(){
    for(const e of s.events){
      if(e.kind==='wave'){
        sculptures.stage(e.roster);
        id('waveLabel').textContent=(s.drill?'Practice · ':'')+'Wave '+s.wave;
        id('region').textContent=region(s.wave)[1];
        if(N.bosses[s.wave])id('bossName').textContent=fleet[N.bosses[s.wave]].title;
        notice=0;
      }else if(e.kind==='collect'){
        say(e.label,items[e.item]?.[2]||'#ffcb4a');
      }else if(e.kind==='break'){
        say('Shield spent','#7bdfff');
      }else if(e.kind==='hit'&&!e.fatal){
        say(s.ghost?'Hull hit':'−1 life','#ff8794');
      }else if(e.kind==='clear'){
        if(s.drops.length)say('Catch the capsules','#95ecff',1.54);
      }else if(e.kind==='end'){
        hold=.76;audio();
      }
      play(e.large?'large':e.fatal?'fatal':e.kind);
      flight.effect(e);
    }
    s.events.length=0;
  }
  function put(tag,text){
    const el=id(tag);
    if(el.textContent!==String(text))el.textContent=text;
  }
  function gauges(){
    put('score',s.score.toLocaleString());put('wave',s.wave);put('lives',s.ghost?'∞':s.player.lives);
    id('callout').hidden=s.clock>=1.33||!!s.over;
    if(s.clock<1.33)id('callout').style.opacity=clamp((1.33-s.clock)/.34,0,1);
    const boss=s.enemies.find(e=>e.boss);
    id('boss').hidden=!boss;
    if(boss)id('hull').firstElementChild.style.transform='scaleX('+(boss.hp/boss.full)+')';
    const tip=id('notice');
    tip.style.opacity=clamp((notice-s.time)/.3,0,1);
    if(notice>s.time){
      const left=s.player.x>W*.5;
      tip.style.left=left?'4%':'auto';
      tip.style.right=left?'auto':'4%';
    }
    for(const [key,b] of Object.entries(badges)){
      const level=key==='shield'?s.player.shield:s.power[key];
      b.hidden=!level;
      const value=items[key][1]>1?String(level):'';
      if(level&&value!==b.lastChild.textContent)b.lastChild.textContent=value;
    }
    const margin=34*s.ux;
    if(!drag)slider.value=Math.round(1000*(s.player.x-margin)/(W-2*margin));
  }
  function loop(t){
    const elapsed=clamp((t-prev)/1000,0,.083);
    prev=t;
    if(current==='hangar'&&manual.hidden)sculptures.present(t);
    else if(running&&!paused){
      if(s.over){
        flight.age(elapsed);
        hold-=elapsed;
        if(hold<=0){running=false;report();}
      }else{
        bank+=elapsed;
        while(bank>=DT&&!s.over){
          flight.age(DT);
          N.tick(s,input);
          processEvents();
          bank-=DT;
        }
      }
      flight.draw(s);
      gauges();
    }
    requestAnimationFrame(loop);
  }
  function steer(e){
    const bounds=canvas.getBoundingClientRect();
    input.target=W*clamp((e.clientX-bounds.left)/bounds.width,0,1);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(paused||!running||pointer!==null||e.button!==0)return;
    e.preventDefault();
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    steer(e);
  });
  canvas.addEventListener('pointermove',e=>{
    if(paused||!running||drag||input.left||input.right)return;
    if(e.pointerId===pointer||pointer===null&&e.pointerType==='mouse')steer(e);
  });
  canvas.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null;};
  slider.oninput=()=>{
    if(!running||paused)return;
    const margin=34*s.ux;
    input.target=margin+(W-2*margin)*Number(slider.value)/1000;
  };
  slider.onpointerdown=e=>{drag=true;slider.setPointerCapture(e.pointerId);};
  slider.onlostpointercapture=()=>{drag=false;};
  function key(e){
    if(e.metaKey||e.ctrlKey||e.altKey)return;
    const k=e.key.toLowerCase(),down=e.type==='keydown';
    if(!manual.hidden){
      if(down&&k==='escape')hideManual();
      return;
    }
    if(k==='m'&&down&&!e.repeat){toggleSound();return;}
    if(current==='hangar'){
      if(k==='escape'&&down)home();
      return;
    }
    if(current==='home'&&down&&!e.repeat&&e.target===document.body&&['enter',' '].includes(k)){
      e.preventDefault();start();return;
    }
    if(!running||s.over)return;
    if(['p','escape'].includes(k)&&down&&!e.repeat){
      e.preventDefault();
      if(paused)resume();else pause();
      return;
    }
    if(paused)return;
    const action={a:'left',arrowleft:'left',d:'right',arrowright:'right',shift:'slow'}[k];
    if(!action)return;
    e.preventDefault();
    if(down&&action!=='slow')input.target=null;
    input[action]=down;
  }
  id('pause').onclick=pause;
  id('resume').onclick=resume;
  id('return').onclick=leave;
  id('help').onclick=id('helpWhilePaused').onclick=openManual;
  id('closeHelp').onclick=hideManual;
  id('audioIcon').onclick=toggleSound;
  id('back').onclick=home;
  id('hangarButton').onclick=hangar;
  id('drill').onclick=()=>start(vessel);
  id('overlay').onclick=()=>start();
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  new ResizeObserver(()=>{
    if(s){flight.fit(s);flight.draw(s);}
  }).observe(canvas.parentNode);
  fillHangar();
  audio();
  requestAnimationFrame(loop);
  return {get state(){return s;},get paused(){return paused;},get running(){return running;}};
})(NOVA);
