(function(global){
  'use strict';
  const TL=global.TL,L=TL.Logic,A=TL.Art,audio=TL.Audio;
  const $=id=>document.getElementById(id);
  const chart=$('chart-canvas'),panel=$('panel'),start=$('start'),form=$('submit');
  const yard=$('workshop'),guide=$('instructions'),log=$('log'),pulse=$('pulse');
  const directions={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
  const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
    ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down'};
  const held=new Map(),pointers=new Map();
  const pad=[...document.querySelectorAll('[data-dir]')];
  const text=(id,value)=>{const n=$(id);if(n.textContent!==String(value))n.textContent=value};
  const label=(el,value)=>{if(el.title!==value){el.setAttribute('aria-label',value);el.title=value}};
  const percent=s=>Math.floor(s.ratio*100)+'%';
  const format=n=>n.toLocaleString('en-US');
  const number=i=>String(i+1).padStart(2,'0');
  const reduced=A.reduced;
  let state=L.newGame(),mode='title',serial=0,repeat=0,clock=0,focusTime=0,last=performance.now();
  let drawAt=0,helm=null,hint=0,receipt=null,confirmLeave=false;
  function read(key,max){
    try{
      const v=Number(localStorage.getItem('tidelock.'+key));
      return Number.isInteger(v)&&v>=0&&v<=max?v:0;
    }catch{return 0}
  }
  function store(key,n){
    try{localStorage.setItem('tidelock.'+key,String(n))}catch{}
  }
  let best=read('best',100000),passed=read('passed',L.charts.length);
  function records(){
    text('progressText',passed?passed+' of 5 clear':'5 charts');
    text('record',best?'Best '+format(best):'High scores');
    if(location.protocol==='file:'){
      $('scores').removeAttribute('href');
      text('record',best?'Best '+format(best):'Local play');
    }
  }
  function clearInput(){
    held.clear();pointers.clear();helm=null;repeat=0;
    for(const b of pad)b.classList.remove('active');
  }
  function switchMode(next){
    mode=next;document.body.dataset.mode=mode;
    panel.hidden=mode==='playing';
    $('voyage').inert=mode!=='playing';
    $('pause').disabled=mode!=='playing';
    $('helpAgain').hidden=mode!=='paused';
    document.querySelector('.masthead').inert=!['title','playing'].includes(mode);
    clearInput();
    if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();
    last=performance.now();drawAt=0;focusTime=0;confirmLeave=false;
    if(mode!=='end')cancelRank();
  }
  function sound(){
    const enabled=!audio.muted();
    $('sound').title=enabled?'Sound on':'Sound off';
    $('sound').setAttribute('aria-pressed',String(enabled));
    $('sound').querySelector('use').setAttribute('href',enabled?'#i-sound':'#i-quiet');
  }
  function hud(){
    const s=state;
    text('score',format(s.score));text('claimed',percent(s));
    $('progress').style.transform='scaleX('+Math.min(1,s.ratio/.6)+')';
    text('lives',s.lives);
    for(const [i,node] of [...document.querySelectorAll('.knots i')].entries())node.classList.toggle('gone',i>=s.lives);
    text('time',Math.ceil(s.time));text('secondHand',Math.ceil(s.time)+'s');
    text('rescued',s.buoys.filter(b=>b.saved).length+' / 5');
    const inst=document.querySelector('.instrument');
    inst.style.setProperty('--tick',s.time*4+'deg');
    inst.classList.toggle('urgent',s.time<=15);
    text('chartNo',(s.practice?'Practice ':'Chart ')+number(s.stage)+' / 05');text('chart',L.charts[s.stage]);
    const active=s.freeze>0;
    text('pulseText',active?'Storms held':s.charges?'Freeze storms':'No pulses');
    text('charges',active?(Math.ceil(s.freeze*10)/10).toFixed(1)+'s left':s.charges?s.charges+(s.charges===1?' pulse':' pulses'):'Enclose a buoy');
    pulse.disabled=mode!=='playing'||!s.charges||active;
    pulse.classList.toggle('held',active);
    $('holdGauge').style.transform='scaleX('+(s.freeze/2.5)+')';
    let status=s.last;
    if(s.event==='ready')status=s.trail.length?'Return to pale water. Keep storms on one side.':
      s.stage>1?'Try a short crossing first. Save a pulse for the next.':'Leave the pale shore and reconnect to close a loop.';
    if(s.event==='capture')status='+'+format(s.claim.points)+' · '+(s.claim.rescued?
      s.claim.rescued+(s.claim.rescued===1?' buoy':' buoys'):'Cable secured');
    if(s.event==='pulse')status=active?'Storms still cut cable. The tide clock keeps running.':'Storms are moving again.';
    if(!active&&s.trail.length&&clock-hint>2.1){
      status=s.trail.length>2?'Reverse to reel in. Crossing your cable breaks it.':'Reconnect with the pale shore to claim safe water.';
    }else if(!active&&s.event==='capture'&&clock-hint>3.5){
      status=s.claim.cells<32?'Try to leave the storms together on one side.':'Seal another area. Buoys restore a storm pulse.';
    }
    text('notice',status);$('notice').dataset.event=s.event;
  }

  function cancelRank(){
    if(receipt)receipt.controller.abort();
    receipt=null;$('rank').hidden=true;form.hidden=true;
    $('captain').value='';form.querySelector('button').disabled=false;
  }
  function current(ticket){return receipt===ticket&&mode==='end'}
  async function request(ticket,url,options={}){
    const timeout=setTimeout(()=>ticket.controller.abort(),6500);
    try{
      const result=await fetch('/api/leaderboard/'+url,{...options,signal:ticket.controller.signal});
      if(!result.ok)throw Error('offline');
      return await result.json();
    }finally{clearTimeout(timeout)}
  }
  async function rank(){
    cancelRank();
    if(state.practice||state.score<1||location.protocol==='file:')return;
    const ticket={score:state.score,controller:new AbortController(),offered:false};
    receipt=ticket;
    $('rank').hidden=false;text('response','Checking high scores…');
    try{
      const r=await request(ticket,'rank?gameId=tidelock&score='+ticket.score);
      if(!current(ticket))return;
      if(!Number.isInteger(r.rank)||r.rank<1)throw Error('Bad rank');
      if(r.rank>20){$('rank').hidden=true;return}
      text('response','Top 20 · Post this voyage as #'+r.rank+'?');
      form.hidden=false;ticket.offered=true;
    }catch{if(current(ticket))text('response','High scores are offline.')}
  }
  form.onsubmit=async e=>{
    e.preventDefault();
    const ticket=receipt;
    if(!ticket?.offered||!current(ticket))return;
    const name=$('captain').value.replace(/[^\w \-'.!]/g,'').trim().slice(0,20);
    if(!/[a-z0-9]/i.test(name)){text('response','Enter a name with letters or numbers.');$('captain').focus();return}
    ticket.offered=false;
    form.querySelector('button').disabled=true;
    text('response','Posting score…');
    try{
      const r=await request(ticket,'submit',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({gameId:'tidelock',name,score:ticket.score})});
      if(!current(ticket))return;
      if(r.ok!==true&&r.success!==true)throw Error('Invalid response');
      form.hidden=true;
      text('response',Number.isInteger(r.rank)&&r.rank>0?'Posted · Rank #'+r.rank:'Score posted.');
    }catch{
      if(current(ticket)){form.hidden=true;text('response','Couldn’t confirm the score.')}
    }
  };

  function chartLog(){
    const holder=$('routes');holder.replaceChildren();
    for(const [i,name] of L.charts.entries()){
      const b=document.createElement('button');
      b.disabled=i>passed;
      b.style.backgroundImage='linear-gradient(90deg,#04162998,#04162960),url(assets/art/'+A.water[i]+'.webp)';
      b.innerHTML='<em>'+number(i)+'</em><strong>'+name+'</strong><small>'+(b.disabled?'Locked':i<passed?'Cleared · Practice':'Practice')+'</small>';
      b.onclick=()=>{log.close();launch(i)};
      holder.appendChild(b);
    }
    log.showModal();
  }
  function launch(practice){
    if(mode==='playing'||document.querySelector('dialog[open]'))return;
    audio.unlock();
    if(mode==='clear')L.next(state);
    else if(mode!=='paused'){
      state=Number.isInteger(practice)?L.practice(practice):state.practice&&mode==='end'?L.practice(state.stage):L.newGame();
      if(!state)state=L.newGame();
    }
    if(mode!=='paused'){clock=0;hint=0}
    serial=state.serial;switchMode('playing');
    A.drop('gannet');A.deck(state.stage);
    document.body.style.setProperty('--depth','url("'+new URL('assets/art/'+A.water[state.stage]+'.webp',document.baseURI).href+'")');
    hud();
    A.fit(chart,2);TL.Render.draw(chart,state,clock);
  }
  function finish(){
    const s=state;
    const final=s.over||s.practice;
    if(!s.practice){
      if(s.clear){passed=Math.max(passed,s.stage+1);store('passed',passed)}
      if(s.score>best){best=s.score;store('best',best)}
      records();
    }
    switchMode(final?'end':'clear');
    $('report').hidden=false;
    text('kicker',(s.practice?'Practice · ':'')+number(s.stage)+' / '+L.charts[s.stage]);
    text('title',s.clear?s.won&&!s.practice?'The coast is clear!':'Safe passage!':s.lives?'Time’s up':'Out of cables');
    text('copy',s.clear?percent(s)+' secured · +'+format(s.claim.bonus)+' passage bonus':percent(s)+' safe water · '+s.last);
    text('tip',s.practice?'Practice scores stay off the leaderboard.':final?(s.won?'All five charts secured.':'Enclose buoys to earn more storm pulses.'):
      'Next · '+L.charts[s.stage+1]+' · '+s.lives+(s.lives===1?' cable':' cables')+' left');
    text('total',format(s.score));text('salvage',s.rescued);text('best',format(best));
    start.querySelector('span').textContent=final?s.practice?'Practice again':'Sail again':'Next chart';
    $('return').lastChild.textContent='Harbour';
    if(final)rank();
    hud();
  }
  function home(){
    if((mode==='paused'||mode==='clear')&&!confirmLeave){
      confirmLeave=true;text('tip','End this voyage? Choose Leave to return to the harbour.');
      $('return').lastChild.textContent='Leave';return;
    }
    switchMode('title');
    start.querySelector('span').textContent='Set sail';
    state=L.newGame();serial=state.serial;A.prepare('gannet');records();
  }
  function pause(){
    if(document.querySelector('dialog[open]'))return;
    if(mode==='paused'){launch();return}
    if(mode!=='playing')return;
    switchMode('paused');
    $('report').hidden=true;
    text('kicker',number(state.stage)+' / '+L.charts[state.stage]);text('title','At anchor');
    text('copy','Your cable and the tide clock will wait.');
    text('tip','Secure 60% to clear the chart.');
    start.querySelector('span').textContent='Resume';
    $('return').lastChild.textContent='Harbour';hud();
  }

  function handleEvents(){
    if(state.serial!==serial){
      serial=state.serial;audio.play(state.event);hint=clock;
      if(state.event==='hit'||state.event==='reel')clearInput();
    }
    if(state.over||state.clear){finish();return true}
    return false;
  }
  function step(){
    if(!helm||mode!=='playing')return;
    L.move(state,...directions[helm]);
    handleEvents();
  }
  function steer(id,dir){
    if(mode!=='playing')return;
    if(held.get(id)===dir)return;
    held.delete(id);
    if(dir)held.set(id,dir);
    const next=Array.from(held.values()).pop()||null;
    if(next===helm)return;
    helm=next;repeat=0;
    for(const b of pad)b.classList.toggle('active',b.dataset.dir===helm);
    if(dir&&helm){if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur();audio.unlock();step()}
  }
  function freeze(){
    if(mode!=='playing')return;
    audio.unlock();L.pulse(state);handleEvents();hud();
  }
  function keyName(e){
    return keys[e.code]||keys[e.key]||keys['Key'+e.key.toUpperCase()];
  }
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented||
       document.querySelector('dialog[open]')||e.target.closest('input,textarea'))return;
    const name=keyName(e);
    const code=e.code||e.key;
    const key=e.key.toLowerCase();
    if(name&&mode==='playing'){
      e.preventDefault();if(!e.repeat)steer(code,name);
    }else if((key==='p'||key==='escape')&&(mode==='paused'||mode==='playing')){
      e.preventDefault();if(!e.repeat)pause();
    }else if((key===' '||key==='enter')&&!e.target.closest('button,a')){
      e.preventDefault();
      if(e.repeat)return;
      if(mode!=='playing')launch();
      else if(key===' ')freeze();
    }
  });
  document.addEventListener('keyup',e=>{if(keyName(e))steer(e.code||e.key,null)});
  function direction(x,y){
    return Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'up':'down';
  }
  function down(e){
    if(mode!=='playing'||e.button!==0)return;
    e.preventDefault();
    const b=e.currentTarget,id=e.pointerId;
    b.setPointerCapture(id);
    pointers.set(id,{x:e.clientX,y:e.clientY,moved:false});
    if(b!==chart)steer(id,b.dataset.dir);
  }
  function move(e){
    const id=e.pointerId,p=pointers.get(id);
    if(!p||mode!=='playing')return;
    if(e.currentTarget!==chart){
      const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-dir]');
      if(b)steer(id,b.dataset.dir);
      return;
    }
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(Math.max(Math.abs(dx),Math.abs(dy))<9)return;
    p.x=e.clientX;p.y=e.clientY;p.moved=true;
    steer(id,direction(dx,dy));
  }
  function up(e){
    const id=e.pointerId,p=pointers.get(id);
    if(!p)return;
    pointers.delete(id);
    if(e.type==='pointerup'&&e.currentTarget===chart&&!p.moved){
      const r=chart.getBoundingClientRect();
      const dx=(e.clientX-r.left)*L.W/r.width-state.player.x-.5;
      const dy=(e.clientY-r.top)*L.H/r.height-state.player.y-.5;
      if(Math.max(Math.abs(dx),Math.abs(dy))>.55)steer(id,direction(dx,dy));
    }
    steer(id,null);
  }
  for(const b of [...pad,chart]){
    b.addEventListener('pointerdown',down);
    b.addEventListener('pointermove',move);
    for(const ev of ['pointerup','lostpointercapture','pointercancel'])b.addEventListener(ev,up);
    b.addEventListener('contextmenu',e=>e.preventDefault());
    if(b!==chart)b.addEventListener('click',e=>{
      if(e.detail===0){steer('tap',b.dataset.dir);steer('tap',null)}
    });
  }
  function help(){
    if(mode==='playing')pause();
    guide.showModal();
    focusTime=0;
  }
  for(const btn of document.querySelectorAll('dialog .close,dialog .done'))btn.onclick=()=>btn.closest('dialog').close();
  for(const dialog of document.querySelectorAll('dialog')){
    dialog.addEventListener('close',()=>{
      if(document.activeElement?.matches('button')&&mode==='playing')document.activeElement.blur();
      drawAt=0;last=performance.now();
    });
  }
  $('guide').onclick=$('helpAgain').onclick=help;
  $('pause').onclick=pause;
  $('return').onclick=home;
  $('sound').onclick=e=>{audio.toggle();sound();if(e.detail)e.currentTarget.blur()};
  $('charts').onclick=chartLog;
  pulse.onclick=e=>{freeze();if(e.detail)e.currentTarget.blur()};
  start.onclick=()=>launch();
  function away(){
    clearInput();
    if(mode==='playing')pause();
  }
  global.addEventListener('blur',away);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)away()});
  function resize(){drawAt=0;last=performance.now();if(mode!=='title')A.fit(chart,2)}
  global.addEventListener('resize',resize);
  if(global.ResizeObserver)new ResizeObserver(resize).observe(chart);

  function frame(now){
    let dt=Math.max(0,Math.min(.2,(now-last)/1000));last=now;
    focusTime+=dt;
    if(guide.open){
      TL.Render.lesson($('lesson'),reduced.matches?0:focusTime);
    }else if(yard.open){
      TL.Harbour.examine(dt);
    }else if(mode==='title'&&!log.open&&now>=drawAt){
      TL.Harbour.harbour(reduced.matches?0:focusTime);
      drawAt=now+(reduced.matches?153:1000/34);
    }else if(mode==='playing'){
      while(mode==='playing'&&dt>1e-8){
        // Preserve the order of a storm movement and a crossing even on
        // slower displays. A direction always takes one step immediately.
        const d=Math.min(dt,.05,helm?.085-repeat:.05);
        dt-=d;clock+=d;
        L.tick(state,d);
        if(handleEvents())break;
        if(helm){
          repeat+=d;
          if(repeat>=.085-1e-8){repeat=0;step()}
        }
      }
      hud();
      TL.Render.draw(chart,state,clock);drawAt=now+240;
    }else if(mode!=='title'&&!log.open&&now>=drawAt){
      TL.Render.draw(chart,state,clock);drawAt=now+240;
    }
    global.requestAnimationFrame(frame);
  }
  TL.Game={start:()=>launch(),getState:()=>state,getMode:()=>mode};
  sound();records();switchMode('title');
  global.requestAnimationFrame(frame);
})(window);
