const arcade=(()=>{
  const $=id=>document.getElementById(id);
  const touch=matchMedia('(pointer:coarse)');
  const cabinet=$('cabinet'),table=$('arena'),canvas=$('game'),context=canvas.getContext('2d');
  const keys=new Set(),input={};
  const poster=scoreEntry($('entry'),'neon-brick-breaker',$('ranks'));
  const slider=$('mobile-slider'),buttons=document.querySelectorAll('.mute');
  let screen='home',paused=false,inGame=false,state;
  let effects=[],notice,prev='',time=0,last=0,carry=0,drag;
  const roster={
    kitsune:['Kitsune','Fox paddle','The wings spread to extend the rail. The mask recoils on a catch.'],
    comet:['Comet','Sun comet','The crest follows the spinning glass while the gold belt turns against it.'],
    stone:['Crystal','Prism crystal','A core of amethyst under the glass. Each hit that breaks the crystal sends ten pieces spinning.'],
    gate:['Gate','Lantern gate','Catch the green glow for an extra life. The red gate breaks into two magnet targets.']
  };
  const music=new Audio();
  music.preload='none';music.volume=.26;
  const playlist=['01','02','04'];
  let track=0,muted=false,lastClip=0;
  const voices=new Set();
  try{muted=localStorage.getItem('neon-muted')==='1';}catch{}
  function soundControls(){
    for(const button of buttons){
      button.setAttribute('aria-pressed',String(muted));
      button.setAttribute('aria-label',muted?'Unmute sound':'Mute sound');
      button.title=(muted?'Unmute':'Mute')+' (M)';
      button.querySelector('use').setAttribute('href',muted?'#silent':'#speaker');
    }
    if(muted||screen!=='play'||paused||state?.status==='over'||document.hidden){
      music.pause();
      for(const clip of voices)clip.pause();
      voices.clear();
    }else{
      if(!music.getAttribute('src'))music.src='assets/NBB_soundtrack'+playlist[track]+'.mp3';
      music.play().catch(()=>{});
    }
  }
  function mute(){
    muted=!muted;
    try{localStorage.setItem('neon-muted',muted?'1':'0');}catch{}
    soundControls();
  }
  music.onended=()=>{
    track=(track+1)%playlist.length;
    music.src='assets/NBB_soundtrack'+playlist[track]+'.mp3';
    soundControls();
  };
  for(const button of buttons)button.onclick=mute;
  function sound(index){
    if(muted||document.hidden||lastClip>performance.now()-122)return;
    lastClip=performance.now();
    const clip=new Audio('assets/NBB_sfx_combo'+String(1+(index%40)).padStart(2,'0')+'.wav');
    clip.volume=.23;
    if(voices.size>=4){
      const old=voices.values().next().value;
      old.pause();voices.delete(old);
    }
    voices.add(clip);
    clip.onended=clip.onerror=()=>voices.delete(clip);
    clip.play().catch(()=>voices.delete(clip));
  }

  function inspect(name){
    const [,title,caption]=roster[name];
    $('gallery').dataset.model=name;
    $('modelName').textContent=title;
    $('caption').textContent=caption;
    for(const btn of $('roster').children)btn.setAttribute('aria-pressed',String(btn.dataset.name===name));
    sculptures.inspect(name);
  }
  for(const name of sculptures.roster){
    const button=document.createElement('button');
    button.dataset.name=name;
    const img=new Image();
    img.src='assets/collection/'+name+'/portrait.webp';img.alt='';
    button.append(img,roster[name][0]);
    button.onclick=()=>inspect(name);
    $('roster').append(button);
  }
  Night.guide($('key'));
  function manual(page){
    for(const button of document.querySelectorAll('[data-page]')){
      button.setAttribute('aria-selected',String(button.dataset.page===page));
      button.onclick=()=>manual(button.dataset.page);
    }
    for(const body of document.querySelectorAll('[data-body]'))body.hidden=body.dataset.body!==page;
    $('manual').scrollTop=0;
  }
  function resetInput(){
    drag=null;sliding=false;keys.clear();input.x=undefined;input.axis=0;
    carry=last=0;
  }
  function size(){
    if(screen!=='play')return;
    const run=$('run'),style=getComputedStyle(run);
    const w=run.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const extra=['readout','ticker','pad'].reduce((total,id)=>total+$(id).getBoundingClientRect().height,0);
    const h=run.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-extra;
    const wide=Math.max(1,Math.floor(Math.min(w,h*1.5)));
    const high=Math.max(1,Math.floor(Math.min(h,wide*1650/900)));
    cabinet.style.width=wide+'px';
    cabinet.style.height=(high+extra)+'px';
    const scale=Math.min(3,devicePixelRatio||1,2688/wide,3200/high);
    canvas.width=Math.round(wide*scale);canvas.height=Math.round(high*scale);
    if(state){
      Neon.resize(state,900*high/wide);
      table.style.setProperty('--serve',(Neon.rack(state)+state.py-36)*50/state.h+'%');
      paint();
    }
  }
  function show(name){
    resetInput();screen=name;
    if(name==='play')prev='';
    document.body.dataset.screen=name;
    for(const id of ['home','manual','gallery'])$(id).hidden=name!==id;
    document.querySelector('nav').hidden=name==='play';
    $('arcade').hidden=name!=='home';
    $('back').hidden=name==='home';
    $('scores').hidden=inGame;
    $('run').hidden=name!=='play';
    $('curtain').hidden=true;
    if(name==='gallery'){
      inspect('kitsune');
      $('gallery').scrollTop=0;
    }
    if(name==='manual'){
      $('understood').querySelector('span').textContent=inGame?'Resume':'Play';
      manual('return');
    }
    size();soundControls();
  }
  function home(){
    paused=false;inGame=false;prev='';state=null;effects=[];notice=null;time=0;
    document.documentElement.style.removeProperty('--art');
    poster.reset();
    show('home');
  }
  function play(){
    poster.reset();
    state=Neon.create();paused=false;inGame=true;prev='';effects=[];notice=null;time=0;
    sculptures.stage();
    show('play');
    refresh();
  }
  function pause(value){
    if(screen!=='play'||!['playing','ready'].includes(state.status))return;
    resetInput();paused=value;
    refresh();soundControls();
  }
  function back(){
    if(!inGame)return home();
    show('play');refresh();
  }
  function action(){
    if(screen==='home')return play();
    if(screen!=='play')return;
    if(paused)return pause(false);
    if(state.status==='over')return play();
    if(state.status==='playing')return;
    if(state.status==='cleared'){
      effects=[];notice=null;
      resetInput();
    }
    Neon.launch(state);
    refresh();size();soundControls();
  }
  function refresh(){
    const s=state,status=paused?'pause':s.status;
    if(prev===status)return;
    prev=status;
    const ready=status==='ready';
    const over=status==='over',done=status==='cleared';
    $('serve').hidden=!ready;
    $('curtain').hidden=ready||status==='playing';
    $('run').inert=!$('curtain').hidden;
    document.documentElement.style.setProperty('--art','url('+new URL('assets/'+s.theme[1]+'.webp',document.baseURI).href+')');
    document.documentElement.style.setProperty('--tall','url('+new URL('assets/'+s.theme[1]+'-tall.webp',document.baseURI).href+')');
    if(ready){
      const title=s.reason==='lost'?'Life lost':s.theme[0];
      $('serve').querySelector('b').textContent=title;
      $('serve').querySelector('span').textContent=touch.matches?'Tap to serve':'Click or press Space to serve';
      $('news').removeAttribute('data-style');
      $('news').textContent=touch.matches?'Slide below to move':'Move with the mouse, arrows or A / D';
      if($('pad').offsetHeight===0&&touch.matches)$('news').textContent='Drag on the table to move';
      table.style.setProperty('--serve',(Neon.rack(s)+s.py-36)*50/s.h+'%');
      notice=null;
      const img=new Image();
      img.src='assets/'+Neon.themes[s.level%Neon.themes.length][1]+(innerWidth<=innerHeight?'-tall':'')+'.webp';
    }
    if(!ready&&status!=='playing'){
      resetInput();
      $('place').textContent=s.theme[0]+'  ·  Level '+s.level;
      $('heading').textContent=over?'Game over':done?'Level clear':'Paused';
      const remaining=s.bricks.length-s.breaks;
      $('result').textContent=over?s.score.toLocaleString()+' points · Best combo '+s.bestRun:
        done?'+200 bonus · '+s.score.toLocaleString()+' points':
        remaining+' crystal'+(remaining===1?'':'s')+' left · '+s.score.toLocaleString()+' points';
      $('rules').hidden=over||done;
      $('ranks').hidden=!over;
      $('leave').textContent=over?'Home':'End run';
      $('resume').querySelector('span').textContent=over?'Play again':done?'Next level':'Resume';
      if(over){
        poster.offer(s.score);
        soundControls();
      }
    }
  }
  $('help').onclick=$('rules').onclick=()=>show('manual');
  $('back').onclick=back;
  $('understood').onclick=()=>{
    if(!inGame)return play();
    show('play');
    pause(false);
  };
  $('play').onclick=play;
  $('showcase').onclick=()=>show('gallery');
  $('pause').onclick=()=>pause(true);
  $('resume').onclick=$('serve').onclick=action;
  $('leave').onclick=home;

  function live(){return screen==='play'&&!paused&&['ready','playing'].includes(state.status);}
  const xAt=e=>{
    const rect=table.getBoundingClientRect();
    return Neon.clamp((e.clientX-rect.left)/rect.width*900,0,900);
  };
  table.addEventListener('pointerdown',e=>{
    if(!live()||e.button!==0||!e.isPrimary||e.target.closest('button'))return;
    drag={id:e.pointerId,start:e.clientX};
    table.setPointerCapture(e.pointerId);
    if(state.status==='playing')input.x=xAt(e);
  });
  table.addEventListener('pointermove',e=>{
    if(!live()||!e.isPrimary||e.target.closest('button'))return;
    if(drag&&Math.abs(e.clientX-drag.start)>5)drag.moved=true;
    if(e.pointerType==='mouse'||drag?.moved)input.x=xAt(e);
  });
  table.addEventListener('pointerup',e=>{
    if(!live()||drag?.id!==e.pointerId)return;
    if(!drag.moved&&state.status==='ready')action();
    drag=null;
  });
  table.onlostpointercapture=()=>{drag=null;};
  let sliding=false;
  slider.onpointerdown=()=>{sliding=true;};
  slider.onpointerup=slider.onpointercancel=()=>{sliding=false;};
  slider.oninput=()=>{if(live())input.x=Number(slider.value);};
  const left=['ArrowLeft','KeyA'],right=['ArrowRight','KeyD'];
  function axis(){
    input.axis=Number(right.some(k=>keys.has(k)))-Number(left.some(k=>keys.has(k)));
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.target.closest('input:not([type=range])'))return;
    const key=e.code;
    if(e.key==='Escape'){
      if(e.repeat)return;
      if(screen==='manual'||screen==='gallery')back();
      else if(screen==='play')pause(!paused);
    }
    if(key==='KeyP'&&!e.repeat)pause(!paused);
    if(key==='KeyM'&&!e.repeat)mute();
    if(live()&&(left.includes(key)||right.includes(key))){
      e.preventDefault();keys.add(key);axis();input.x=undefined;
    }
    if(key==='Space'||key==='Enter'){
      if(e.target.matches('button:focus-visible,a:focus-visible')&&(key==='Enter'||screen!=='play'))return;
      e.preventDefault();if(!e.repeat)action();
    }
  });
  window.addEventListener('keyup',e=>{keys.delete(e.code);axis();});
  window.addEventListener('blur',()=>{
    resetInput();
    if(live()&&state.status==='playing')pause(true);
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&live()&&state.status==='playing')pause(true);
    soundControls();
  });
  window.addEventListener('resize',size);


  function consume(){
    const s=state;
    for(const e of s.events){
      if(e.type==='notice'){
        if(!notice||notice.end<s.clock||e.style!=='trick'||notice.style==='trick'){
          notice={title:e.title+(e.amount?'  +'+e.amount:''),style:e.style,end:s.clock+1.38};
        }
      }else{
        e.age=0;
        e.life=e.type==='burst'?.36:e.type==='warp'?.29:e.type==='bank'?.13:.25;
        effects.push(e);
        if(e.type==='burst'||e.type==='spark'||e.type==='crack')sound(s.hits);
      }
    }
    s.events.length=0;
  }
  function text(id,value){
    if($(id).textContent!==String(value))$(id).textContent=value;
  }
  function readout(){
    const s=state;
    text('score',s.score.toLocaleString());text('level',String(s.level).padStart(2,'0'));
    $('chain').style.setProperty('--meter',Math.round(s.chain*9)+'%');
    text('combo',s.combo);text('lives',s.lives);
    const flags=[];
    if(s.reverse)flags.push('Reverse '+Math.ceil(s.reverse));
    if(s.ghost)flags.push('Center '+Math.ceil(s.ghost));
    if(s.magnet)flags.push('Magnet '+Math.ceil(s.magnet));
    if(s.buff.isActive())flags.push('Wide '+Math.ceil(s.buff.getRemainingTime()));
    text('power',flags.join('  ·  '));
    if(s.status==='playing'){
      if(notice&&notice.end<=s.clock)notice=null;
      const title=notice?.title||(s.reverse?'Controls reversed':s.ghost?'Catch in the center':
        s.pulse?'Moving walls':s.gates[0]?.split?'Hit a magnet for auto-catch':
        s.gates.length?Neon.green(s)?'Green gate · Extra life':'Red gate · Speed boost':
        s.theme[0]+'  ·  '+(s.bricks.length-s.breaks)+' left');
      text('news',title);
      const style=notice?.style||(s.reverse||s.ghost?'bad':'good');
      if($('news').dataset.style!==style)$('news').dataset.style=style;
    }
    if(!sliding)slider.value=s.reverse?900-s.paddle.x:s.paddle.x;
  }
  function paint(){
    readout();
    Night.draw(context,state,sculptures.still.matches?0:time,effects);
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(screen==='gallery'){
      sculptures.present(now);return;
    }
    if(!live())return;
    const dt=last?Math.min(.085,(now-last)/1000):0;
    last=now;carry+=dt;time+=dt;
    if(effects.length)effects=effects.filter(e=>(e.age+=dt)<e.life);
    while(carry>=Neon.step){
      carry-=Neon.step;
      Neon.tick(state,input);
      if(state.events.length)consume();
      if(state.status!==prev){
        refresh();
        if(!live())break;
      }
    }
    paint();
  }
  home();
  sculptures.stage();
  requestAnimationFrame(frame);
  return {get state(){return state;},get paused(){return paused;},get screen(){return screen;}};
})();
