(function(R){
  'use strict';
  const $=id=>document.getElementById(id), gameId='rattletrap-express', key=gameId+'-v1';
  let raw;
  try { raw=JSON.parse(localStorage.getItem(key)); } catch (_) {}
  const book=R.journal(raw), render=R.renderer($('scene'));
  R.gallery.prepare(book.index);
  R.troupe?.enter(book.index);
  let s=R.start(book.index,book.checkpoint,book.kickUnlocked,book.honeyUnlocked), paused=false, sound=false, modal=null;
  let last=0, carry=0, toast=0, endingAge=0;
  let throughDelay=0,previousTime=0,stamped=false,award=-1;
  const links=[...$('links').querySelectorAll('i')];
  document.querySelectorAll('canvas[data-icon]').forEach(el=>R.gallery.icon(el,el.dataset.icon));
  const keyboard=new Set(), pointers=new Map(), taps=new Set();
  const buttons=[...document.querySelectorAll('[data-key]')];
  // Prepare the dashed rim before the first timing-critical release.
  for(const b of buttons){
    if(!['roll','jump'].includes(b.dataset.key))continue;
    const mark=document.createElement('canvas');
    mark.className='releaseMark';mark.width=288;mark.height=144;
    mark.setAttribute('aria-hidden','true');
    const brush=mark.getContext('2d',{willReadFrequently:true});
    brush.strokeStyle='#ffdf91';brush.lineWidth=6;brush.setLineDash([17,11]);
    brush.beginPath();brush.roundRect(3,3,282,138,69);brush.stroke();
    b.appendChild(mark);
  }
  const codes={KeyA:'left',KeyD:'right',ArrowLeft:'left',ArrowRight:'right',
    Space:'jump',ArrowUp:'jump',KeyW:'jump',ShiftLeft:'roll',ShiftRight:'roll'};
  function input(){
    const keys={};
    keyboard.forEach(k=>keys[codes[k]]=true);
    pointers.forEach(k=>keys[k]=true);
    taps.forEach(k=>keys[k]=true);
    return keys;
  }
  function highlight(){
    const keys=input();
    buttons.forEach(b=>b.classList.toggle('down',!!keys[b.dataset.key]));
  }
  function resetKeys(){
    keyboard.clear();pointers.clear();taps.clear();highlight();
  }
  function save(){
    try{
      localStorage.setItem(key,JSON.stringify(book));
      $('stored').textContent=book.checkpoint?'Checkpoint saved':'Progress saved locally';
    } catch (_){ $('stored').textContent='Playing without saves'; }
  }
  function message(text,duration=.88){
    $('callout').textContent=text;$('callout').hidden=false;toast=duration;
  }
  function retryHint(text){
    render.clear();
    // Give the specific recovery cue first. Suggest the speed selector
    // just once if the rider immediately runs into trouble again.
    if(s.falls===2 && book.speed===100)message('Pause Ⅱ to slow the ride',1.8);
    else message(text);
  }
  function label(id,value){
    const el=$(id);
    if(el.textContent!==String(value)) el.textContent=value;
  }
  function hud(){
    const t=R.tracks[s.index];
    label('region',t.region);
    label('num',String(s.index+1).padStart(2,'0'));label('title',t.name);
    label('chain',s.chain+'/3');label('toy',s.toy?'1/1':'0/1');
    links.forEach((link,i)=>link.classList.toggle('linked',s.chain>i));
    const rescued=$('rescue');
    if(rescued.dataset.toy!==t.toy || rescued.classList.contains('found')!==s.toy){
      R.gallery.icon($('plush'),t.toy,!s.toy);
      rescued.dataset.toy=t.toy;rescued.classList.toggle('found',s.toy);
      rescued.title=(s.toy?'Rescued ':'Look for ')+t.toy;
    }
    label('ticketCount',R.ticketCount(s.tickets)+'/3');
    $('passes').classList.toggle('stamped',s.tickets===7);
    label('elapsed',(book.speed<100?book.speed+'% · ':'')+(s.fromSave||s.falls?'Retry':R.seconds(s.ticks)));
    label('score',R.total(book));label('count',book.cards.filter(c=>c.best).length+'/20');
    const signal=R.signal(s,paused);
    label('cue',throughDelay>0?'Hold Roll for the next stage →':signal.text);
    $('pad').classList.toggle('bonus',signal.bonus);
    $('pad').classList.toggle('depart',!paused&&!s.index&&!s.hits[0]&&!s.rollHeld&&!s.done);
    if($('pad').dataset.prompt!==signal.action)$('pad').dataset.prompt=signal.action;
    const progress=s.index===19?s.hits.filter(Boolean).length/3:s.x/t.end;
    // A horizontal transform keeps the glowing rail out of layout as it fills.
    $('progress').style.transform='scaleX('+(s.done?1:Math.min(.99,Math.max(0,progress)))+')';
    $('rank').disabled=!R.total(book);
    $('pause').disabled=s.done;
    label('pause',paused?'▶':'Ⅱ');
    const action=paused?'Resume':'Pause';
    if($('pause').getAttribute('aria-label')!==action)$('pause').setAttribute('aria-label',action);
  }
  function start(i,keepRoll=false){
    if(!R.tracks[i] || (i && !book.cards[i-1].best))return;
    R.gallery.prepare(i);
    R.troupe?.enter(i);
    book.index=i;book.checkpoint=false;
    s=R.start(i,false,book.kickUnlocked,book.honeyUnlocked);render.clear();
    if(keepRoll){
      for(const k of keyboard)if(codes[k]!=='roll')keyboard.delete(k);
      for(const [id,key] of pointers)if(key!=='roll')pointers.delete(id);
      taps.clear();highlight();
    }else resetKeys();
    toast=endingAge=throughDelay=carry=last=0;paused=false;award=-1;
    $('overlay').hidden=true;$('callout').hidden=true;
    if(!keepRoll)showCab();
    save();hud();render.draw(s,0);
  }
  function portrait(id,first=0,elapsed=3){
    const picture=$(id);
    picture.hidden=!book.cards[first+3].best;
    if(!picture.hidden){
      if(first===16){
        render.station(picture,book,elapsed);
        picture.setAttribute('aria-label','Redline Summit station reunion · '+rescues(first)+' of 4 Summit toys returned · '+totalRescues()+' of 20 toys returned on the tour');
      }else{
        render.reunion(picture,book,first,elapsed);
        picture.setAttribute('aria-label',R.tracks[first].region+' reunion · '+rescues(first)+' of 4 toys returned');
      }
    }
  }
  const rescues=(first=0)=>book.cards.slice(first,first+4).filter(c=>c.toy).length;
  const totalRescues=()=>book.cards.filter(c=>c.toy).length;
  function showCab(){
    // The landscape footer scrolls below the game on a short phone.
    if($('cab').getBoundingClientRect().top<-1)$('cab').scrollIntoView({block:'start'});
  }
  function resultTime(){
    if(s.falls||s.fromSave)return 'Finished after a retry';
    const time=R.seconds(s.ticks);
    if(!previousTime)return 'New best  '+time;
    if(previousTime===s.ticks)return 'Matched best  '+time;
    const gap=R.seconds(Math.abs(previousTime-s.ticks));
    return time+' · '+gap+(previousTime>s.ticks?' faster':' behind');
  }
  function overlay(){
    $('overlay').hidden=!(paused||s.done);
    if($('overlay').hidden)return;
    const next=s.index+1<R.tracks.length;
    const best=book.cards[s.index].best;
    label('stamp',paused?R.tracks[s.index].region:
      R.points(s)+' points · '+(best>R.points(s)?'Best '+best:R.tracks[s.index].region));
    $('rest').hidden=!paused;
    $('award').hidden=paused || award<0;
    const reunion=!paused && s.index%4===3;
    $('practice').hidden=!paused;
    if(paused)$('pauseSpeed').value=book.speed;
    const run=book.runs[s.index];
    $('receipt').hidden=paused||reunion;
    if(!paused&&!reunion){
      R.gallery.icon($('prize'),R.tracks[s.index].toy,!s.toy);
      [...$('punches').children].forEach((canvas,i)=>{
        const caught=!!(s.tickets&(1<<i));
        R.gallery.icon(canvas,'ticket',!caught);
        canvas.classList.toggle('caught',caught);
      });
      label('clock',resultTime());
      label('runDetail',s.tickets===7?(stamped?'★ New ticket stamp!':'★ Ticket strip complete'):
        R.ticketCount(s.tickets)+'/3 tickets'+(run.stamp?' · Stamped':''));
    }
    const titles=['Aboard the caboose!','Mail delivered!','Through the hayloft!','Cart uncoupled!','Across the washout!','Outran the wheel!','Ramp raised!','Out of the quarry!','Above the thorns!','Through the wax!','Aboard the hanging carriage!','Out of the hive!',
      'Across the freight hooks!','Through the wind tunnel!','Over the trestle!','Points switched!','Aboard at the low bend!','Across the snow chute!','Through the boiler car!','Safe at Summit Station!'];
    const hints=['Jump the baggage cars next.','Next up, dive through the hay.','Climb the drums next.',
      rescues()+'/4 toys home. Wall kick unlocked!', 'Race the ore wheel next.', 'Tip the skips next.',
      'Catch the ore bucket next.',rescues(4)+'/4 Mesa toys home. Sticky rebound unlocked!',
      'Skim the wax drums next.', 'Bounce up the beetles next.', 'Break the wax plugs next.',
      rescues(8)+'/4 Heights toys home. Highwire Pass ahead.',
      'Dive under the gust next.', 'Cross the collapsing trestle next.',
      'Race the handcar to the points next.', rescues(12)+'/4 Highwire toys home. Redline Summit ahead.',
      'Steer the loose roof next.', 'The boiler car and engine are ahead.',
      'Land on all three engine brakes next.',totalRescues()+'/20 toys home. The campers are safe!'];
    if(reunion)portrait('reunion',s.index-3,endingAge);
    else $('reunion').hidden=true;
    label('result',paused?'Taking a breather':titles[s.index]);
    label('summary',paused?(s.wing?'Tap Jump again before landing to reach the high tickets.':cueForResume()):
      (s.toy?R.tracks[s.index].toy+' rescued! ':'Toy missed. ')+(s.chain===3?'Full chain! ':'Chain '+s.chain+'/3. ')+
      hints[s.index]);
    $('hint').hidden=reunion||(!paused&&(s.index>0||s.tickets===7));
    label('hint',paused?(s.wing?'Gold means an optional jump.':R.signal(s).text):'Replay tip · Jump in midair at the winged ticket.');
    if(award>=0 && !paused){
      R.gallery.icon($('award'),'pin'+award);
      label('stamp',R.points(s)+' points · '+(award===5?'Golden Pip earned!':'Region pin earned!'));
    }else if(reunion && stamped)label('stamp',R.points(s)+' points · ★ New ticket stamp!');
    label('again',paused?'Restart':'Replay');
    label('go',paused?'Resume':next?'Next stage →':'Stage select');
    $('callout').hidden=true;
  }
  function cueForResume(){
    return R.tracks[s.index].name+' · '+(s.checkpoint?'Checkpoint reached':'Stage '+(s.index+1));
  }
  function pause(value){
    if(s.done||modal)return;
    if(!value)showCab();
    // Pause discards pending taps. The normal keyup and pointerup
    // handlers still release controls while the simulation is stopped.
    taps.clear();highlight();paused=value;carry=0;last=0;hud();overlay();
  }
  function event(e){
    R.note(e);
    if(e.kind==='ticket'||e.kind==='wing')render.burst(e);
    if(e.kind==='ticket'&&e.count===3)message('★ All three tickets!');
    if(['wall','crate','drum','floor','spring','toy','land','finish','kick','tip','catch','skylight','stick','honey','waxdrum','beetle','waxplug','hook','gustgate','windland','windplate','sledcatch','sledfork','vent','pedal'].includes(e.kind) || (s.index===6 && e.kind==='launch'))render.burst(e);
    if(e.kind==='toy')message(R.tracks[s.index].toy+' found!');
    if(e.kind==='save'){
      book.checkpoint=true;save();
      const split=book.runs[s.index].split;
      if(book.showGhost && split && !s.falls && !s.fromSave){
        const gap=s.split-split;
        message(!gap?'Checkpoint · Tied':R.seconds(Math.abs(gap))+(gap<0?' ahead':' behind'));
      }
    }
    if(e.kind==='caught')retryHint('Caught! Hold Roll to race again');
    if(e.kind==='raceLost')retryHint('Handcar won · Try the high track');
    if(e.kind==='missedPoints')retryHint('Reach the points on the high track first');
    if(e.kind==='points')message('Points switched!');
    if(e.kind==='sledMiss')retryHint('Retry · Steer RIGHT, jump at green');
    if(e.kind==='sledfork')message('Green chute!');
    if(e.kind==='pedal')message(s.engineSpeed===0?'Engine stopped!':'Brake '+s.hits.filter(Boolean).length+' of 3!');
    if(e.kind==='brakeMiss')retryHint('Land on all three brake pedals in order');
    if(e.kind==='boilerMiss')retryHint('Dive through the hatch and climb both vents');
    if(e.kind==='hivemiss')retryHint('Ride the released hive before jumping');
    if(e.kind==='fall')retryHint(s.checkpoint?'Checkpoint · Try again!':s.index===13?'Try again · Dive below the gust':s.index>=6?'Try again · Jump at green':'Jump at the edge!');
    if(e.kind==='finish'){
      previousTime=book.runs[s.index].best;
      stamped=s.tickets===7&&!book.runs[s.index].stamp;
      R.file(book,s);save();
      const region=Math.floor(s.index/4);
      if(stamped && R.stamps(book,region)===4)award=R.stamps(book)===20?5:region;
      if(book.through && s.index%4!==3){
        throughDelay=1.15;
        R.gallery.prepare(s.index+1);
        const prize=award===5?'Golden Pip earned!':award>=0?'Region pin earned!':R.points(s)+' pts';
        message((stamped?'★  ':'')+prize+' · Next up, '+R.tracks[s.index+1].name);
      }else{resetKeys();overlay();}
    }
  }
  function frame(now){
    const real=last?Math.min(.075,(now-last)/1000):0;last=now;
    // Stretch the interval between fixed steps, keeping jump arcs and the
    // stored ghost on the same simulation clock at every ride speed.
    const dt=real*book.speed/100;
    if(!paused&&!modal){
      if(throughDelay>0 && (throughDelay-=real)<=0){
        start(s.index+1,true);last=now;
      }
      if(!s.done){
        carry+=dt;
        const keys=input();
        // Start the next painting when the player commits to the ride.
        if(!s.ticks && (keys.roll||keys.jump||keys.left||keys.right))R.gallery.approach(s.index);
        while(carry>=R.dt && !s.done){
          R.step(s,keys);
          for(const e of s.events)event(e);
          carry-=R.dt;
          if(taps.size){taps.clear();highlight();}
        }
        R.rhythm(dt,s);hud();
      }
      if(toast>0 && (toast-=real)<=0)$('callout').hidden=true;
      render.draw(s,dt,book.showGhost?book.runs[s.index]:null);
      if(s.done && s.index%4===3 && endingAge<1.5){
        endingAge+=real;
        if(s.index===19)render.station($('reunion'),book,endingAge);
        else render.reunion($('reunion'),book,s.index-3,endingAge);
      }
    }
    requestAnimationFrame(frame);
  }
  // The mail sack ends with Roll released. Accept a new hold during a
  // Nonstop transfer. start() drops taps and all other controls at the cut.
  const accepts=key=>!paused&&!modal&&(!s.done||(throughDelay>0&&key==='roll'));
  buttons.forEach(b=>{
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=e=>{
      e.preventDefault();
      if(!accepts(b.dataset.key))return;
      b.setPointerCapture(e.pointerId);
      const k=b.dataset.key;
      pointers.set(e.pointerId,k);taps.add(k);highlight();
    };
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
      pointers.delete(e.pointerId);highlight();
    };
  });
  // Chromium can switch a pointer-focused button to :focus-visible
  // on the next Space keydown. Clear pointer focus before showModal()
  // records its opener. Keep native Tab, keyboard and AT activation.
  document.addEventListener('click',e=>{
    if(e.detail&&!modal)e.target.closest('button:focus:not([data-key])')?.blur();
  },true);
  window.addEventListener('keydown',e=>{
    if(modal&&!modal.open)closed(modal);
    if(modal||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT')return;
    if(e.code==='Tab'){
      // Shift may be part of reverse focus navigation instead of a roll.
      keyboard.delete('ShiftLeft');keyboard.delete('ShiftRight');
      taps.delete('roll');highlight();
      return;
    }
    if(e.code==='Enter' && (paused||s.done) && !e.repeat && !throughDelay && !e.target.closest('button:focus-visible,a:focus-visible')){
      e.preventDefault();$('go').click();return;
    }
    if(e.code==='KeyR'&&!e.repeat){start(s.index);return;}
    if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){pause(!paused);return;}
    if(!codes[e.code])return;
    if(!accepts(codes[e.code])){
      // The map opener can still have focus. A Jump during a transfer
      // must not click that button on keyup or scroll the next stage away.
      if(throughDelay>0)e.preventDefault();
      return;
    }
    // When the player starts moving, Space should jump even if the last
    // click was Sound or Stages. Leave Tab, Shift+Tab and button activation
    // alone until an actual movement command takes over.
    const control=e.target.closest('button:not([data-key]),a');
    if(e.code==='Space' && control?.matches('button:focus-visible')){
      const held=input();
      if(!held.roll&&!held.left&&!held.right)return;
    }
    e.preventDefault();
    if(control && codes[e.code]!=='roll')control.blur();
    if(!e.repeat){keyboard.add(e.code);taps.add(codes[e.code]);highlight();}
  });
  window.addEventListener('keyup',e=>{
    // Shift on its own could still become Shift+Tab. Once released after
    // a roll, the next Space is a jump even on the low road, on foot.
    if(keyboard.delete(e.code) && codes[e.code]==='roll' && !paused && !modal)
      e.target.closest?.('button:not([data-key]),a')?.blur();
    highlight();
  });
  window.addEventListener('blur',()=>{if(s.time>0&&!s.done&&!modal&&(s.ground===-1||Math.abs(s.vx)>0))pause(true);resetKeys();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){resetKeys();pause(true);}});
  window.addEventListener('resize',()=>render.draw(s,0));
  for(const shortcut of document.querySelectorAll('#layover button')){
    shortcut.onclick=()=>$(shortcut.dataset.open).click();
  }
  $('sound').onclick=()=>{
    sound=R.sound(!sound);
    for(const id of ['sound','pauseSound']){
      $(id).setAttribute('aria-pressed',sound);
      label(id,sound?'Sound on':'Sound off');
    }
  };
  $('retry').onclick=$('again').onclick=()=>start(s.index);
  $('pause').onclick=()=>pause(!paused);
  // A second finger on Pause or Resume gets a touchend but may not
  // generate a click while the first finger holds Roll. Handle just that
  // contact, retaining native single taps, keyboard activation and drag-out.
  for(const button of [$('pause'),$('go'),$('again'),$('retry')]){
    let second=null;
    button.addEventListener('touchstart',e=>{
      second=e.touches.length>1?e.changedTouches[0].identifier:null;
    },{passive:true});
    button.addEventListener('touchcancel',()=>{second=null;});
    button.addEventListener('touchend',e=>{
      if(second===null)return;
      const finger=Array.from(e.changedTouches).find(t=>t.identifier===second);
      if(!finger)return;
      second=null;
      e.preventDefault();
      if(button.contains(document.elementFromPoint(finger.clientX,finger.clientY)))button.click();
    },{passive:false});
  }
  $('go').onclick=()=>{
    if(paused)pause(false);
    else if(s.index+1<R.tracks.length)start(s.index+1);
    else $('route').click();
  };
  let ticket;
  function closed(d){
    // A route selection already started its own clock. A queued close
    // must not drop its first input frame or interrupt a newer dialog.
    if(modal!==d || d.open)return;
    modal=null;ticket=null;last=0;
    showCab();
  }
  for(const d of document.querySelectorAll('dialog')){
    d.querySelector('.close').onclick=()=>{d.close();closed(d);};
    d.onclose=()=>closed(d);
  }
  function open(id){resetKeys();modal=$(id);modal.showModal();modal.scrollTop=0;}
  $('guide').onclick=()=>open('help');
  $('shed').onclick=()=>{open('models');R.roundhouse();};
  $('ghost').onchange=()=>{book.showGhost=$('ghost').checked;save();};
  $('signals').checked=render.signals=book.signals;
  $('signals').onchange=()=>{render.signals=book.signals=$('signals').checked;save();};
  $('through').onchange=()=>{book.through=$('through').checked;save();};
  for(const option of $('speed').options)$('pauseSpeed').add(option.cloneNode(true));
  $('speed').onchange=$('pauseSpeed').onchange=e=>{
    book.speed=Number(e.target.value);
    save();hud();
  };
  $('route').onclick=()=>{
    $('routes').replaceChildren();
    $('jumpTo').replaceChildren();
    $('ghost').checked=book.showGhost;$('through').checked=book.through;$('speed').value=book.speed;
    $('album').hidden=!book.cards[3].best;
    $('move').hidden=!book.kickUnlocked;
    $('honey-move').hidden=!book.honeyUnlocked;
    const rescued=totalRescues(),stamps=R.stamps(book);
    label('tally',rescued+(rescued===1?' toy':' toys')+' home  ·  '+
      stamps+(stamps===1?' stamp':' stamps')+'  ·  '+R.total(book)+' pts');
    const add=(el,tag,content,style)=>{
      const node=document.createElement(tag);
      node.textContent=content;if(style)node.className=style;el.appendChild(node);
      return node;
    };
    // The route sheet packs the twenty small vistas in four-stop rows.
    // The full-resolution level images stay out of the menu's working set.
    const panorama=(el,i)=>{
      const scene=add(el,'span','','vista');
      scene.setAttribute('aria-hidden','true');
      scene.style.backgroundPosition=((i%4)*100/3)+'% '+Math.floor(i/4)*25+'%';
    };
    R.tracks.forEach((t,i)=>{
      if(t.region!==R.tracks[i-1]?.region){
        const heading=add($('routes'),'h3','');
        panorama(heading,i);
        add(heading,'b',t.region);
        const count=R.stamps(book,i/4);
        const pin=add(heading,'canvas','');
        pin.width=pin.height=128;
        pin.setAttribute('aria-label',count+'/4 stamps');
        R.gallery.icon(pin,'pin'+(i/4),count<4);
        add(heading,'span',count+'/4','pinCount');
        const stop=add($('jumpTo'),'button',String(i+1).padStart(2,'0')+'–'+String(i+4).padStart(2,'0'));
        stop.title=t.region;
        stop.classList.toggle('current',i<=s.index&&s.index<i+4);
        stop.onclick=()=>heading.scrollIntoView({block:'start'});
      }
      const b=document.createElement('button'), card=book.cards[i],run=book.runs[i];
      b.disabled=i>0&&!book.cards[i-1].best;
      if(i===s.index)b.setAttribute('aria-current','step');
      add(b,'b',String(i+1).padStart(2,'0'),'number');
      panorama(b,i);
      const title=add(b,'span',t.name,'routeTitle');
      if(card.best)add(title,'small',card.best+' pts'+(run.best?'  ·  '+R.seconds(run.best):'')+(card.chain?'  ·  Chain':''));
      if(b.disabled){
        add(b,'span','','fitting lock').setAttribute('aria-hidden','true');
        add(b,'small','Locked');
      }
      else{
        const ticket=add(b,'canvas','');
        ticket.width=80;ticket.height=72;
        R.gallery.icon(ticket,run.stamp?'medal':'ticket',!run.stamp);
        ticket.setAttribute('aria-label',run.stamp?'Ticket stamp':'No stamp');
        const icon=add(b,'canvas','');
        icon.width=88;icon.height=88;
        R.gallery.icon(icon,t.toy,!card.toy);
        icon.setAttribute('aria-label',t.toy+(card.toy?' rescued':' missing'));
      }
      // The native close event arrives on a later frame. Accept the first key immediately.
      b.onclick=()=>{$('map').close();modal=null;start(i);};
      $('routes').appendChild(b);
    });
    portrait('passengers');
    portrait('mesa',4);
    portrait('heights',8);
    portrait('highwire',12);
    portrait('summit',16);
    if(book.cards[3].best){
      $('pins').replaceChildren();
      for(let i=0;i<=5;i++){
        const earned=i===5?stamps===20:R.stamps(book,i)===4;
        const pin=add($('pins'),'canvas','');
        pin.width=pin.height=212;
        pin.title=(i===5?'Golden Pip':R.tracks[i*4].region)+(earned?' · Earned':' · Missing');
        pin.setAttribute('aria-label',pin.title);
        R.gallery.icon(pin,'pin'+i,!earned);
      }
      label('collection',stamps===20?'All 20 stamped! Golden Pip is yours.':
        'Stamp all four stages in a region for its pin. All 20 earn Golden Pip.');
      function replay(id,i,goal){
        $(id).hidden=i<0;
        if(i<0)return;
        label(id,goal(R.tracks[i])+' →');
        $(id).onclick=()=>$('routes').querySelectorAll('button')[i].click();
      }
      replay('lost',book.cards.findIndex(c=>c.best&&!c.toy),t=>'Rescue '+t.toy+' in '+t.name);
      replay('missing',book.runs.findIndex((r,i)=>book.cards[i].best&&!r.stamp),t=>'Hunt tickets in '+t.name);
      const album=add($('jumpTo'),'button','Book');
      album.onclick=()=>$('album').scrollIntoView({block:'start'});
    }
    open('map');
  };
  $('rank').onclick=async()=>{
    const token=ticket={score:R.total(book)};
    $('submit').hidden=true;
    open('board');
    if(location.protocol==='file:'){
      label('message',token.score+' points saved here. Open the arcade site to post online.');return;
    }
    label('message','Checking rank…');
    try{
      const res=await fetch('/api/leaderboard/rank?gameId='+gameId+'&score='+token.score);
      if(!res.ok)throw Error();
      const info=await res.json();
      if(token!==ticket)return;
      if(info.gameId!==gameId||info.score!==token.score||!Number.isInteger(info.rank)||info.rank<1)throw Error();
      token.ready=true;
      label('message',token.score+' points · Estimated rank '+info.rank);
      $('submit').hidden=false;
    }catch(_){if(ticket===token)label('message','Rank unavailable. Your score stays here.');}
  };
  $('submit').onsubmit=async e=>{
    e.preventDefault();
    const token=ticket,name=$('name').value.replace(/[^\w \-'.!]/g,'').trim();
    if(!name){label('message','Choose a name with letters or numbers.');return;}
    if(!token?.ready||token.score!==R.total(book))return;
    token.ready=false;$('submit').hidden=true;
    label('message','Posting…');
    try{
      const res=await fetch('/api/leaderboard/submit',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({gameId,name,score:token.score})});
      if(!res.ok||!(await res.json()).ok)throw Error();
      if(ticket===token)label('message','Score posted · '+token.score+' points');
    }catch(_){if(ticket===token)label('message','Posting unconfirmed. Check the leaderboard.');}
  };
  save();hud();requestAnimationFrame(frame);
})(window.RX);
