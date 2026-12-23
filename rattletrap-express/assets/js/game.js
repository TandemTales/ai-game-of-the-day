(function(R){
  'use strict';
  const $=id=>document.getElementById(id), gameId='rattletrap-express', key=gameId+'-v1';
  let raw;
  try { raw=JSON.parse(localStorage.getItem(key)); } catch (_) {}
  const book=R.journal(raw), render=R.renderer($('scene'));
  let s=R.start(book.index,book.checkpoint,book.kickUnlocked,book.honeyUnlocked), paused=false, sound=false, modal=false;
  let last=0, carry=0, toast=0, endingAge=0;
  const keyboard=new Set(), pointers=new Map(), taps=new Set();
  const buttons=[...document.querySelectorAll('[data-key]')];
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
  function message(text){
    $('callout').textContent=text;$('callout').hidden=false;toast=.88;
  }
  function cue(){
    if(s.done)return 'Stage clear  ★  '+R.points(s)+' points';
    if(paused)return 'Paused';
    if(s.stuck)return 'Tap Jump to spring off the honey ↗';
    if(s.stickyFlight)return 'Keep Roll held · Land on the ledge →';
    if(s.braced)return 'Tap Jump to kick off the wall ↖';
    if(s.kicking)return 'Hold Roll to run right on landing →';
    if(s.index===0){
      if(s.ground===3)return s.x<2970?'Lower path · Run right to the train':'Jump up onto the carriage!';
      if(!s.hits[0])return 'Hold ROLL to smash the station wall →';
      if(s.x<2050)return 'Keep rolling through the crate and drum!';
      if(s.x<2635)return 'Jump from the green strip for Teddy →';
      if(s.ground===2)return 'Jump now!';
      return 'Catch the red caboose!';
    }
    if(s.index===2){
      if(!s.hits[1]){
        if(s.dive)return 'Punch through the hay!';
        if(s.ground<0){
          if(s.rollHeld)return s.x<580?'Keep rolling to the hay':'Release Roll, then press it over hay';
          return s.x<680?'Wait for the hay…':'Roll now! Dive through the hay ↓';
        }
        if(s.x>=720 && s.x<=1080)return 'Release Roll · Jump, then tap Roll ↓';
        if(s.x>1080)return 'Go left to the hay and dive ←';
        if(s.x>=470)return 'Jump from green!';
        return 'Roll to green · Jump, then tap Roll ↓';
      }
      if(s.ground===2)return 'Roll off the roof for Peep →';
      const face=R.tracks[2].faces[0];
      if(s.kickUnlocked && s.ground===1 && s.x>=face.x-face.before && s.x<=face.x+face.after)return 'Jump for the roof shortcut ↖';
      if(s.x<1660)return 'Hold Roll through the crate →';
      return s.ground===1?'Jump now!':'Catch the train →';
    }
    if(s.index===3){
      if(s.ground===5){
        const cart=R.tracks[s.index].platforms[s.ground];
        return s.x<R.left(cart,s.time)+cart.lever?'Reach the lever →':'← Reach the lever';
      }
      if(s.ground===1)return 'Jump up under a drum to try again';
      if(s.ground===0)return s.x<435?'Roll · Jump from green to drum 1':'Jump now!';
      if(!s.hits.some(Boolean) && s.x<1036){
        if(s.dive)return 'Bounce high for Scout!';
        if(s.rollHeld)return s.x<645?'Keep rolling toward drum 1':'Release Roll to set up a dive';
        return s.x<760?'Wait for drum 1…':'Roll now! Dive for Scout ↓';
      }
      return s.hits[2]?'Reach the lever to free the cart →':'Hold Roll to climb the drums →';
    }
    if(s.index===4){
      if(s.ground===0)return 'Hold Roll to reach the striped wall →';
      if(R.tracks[4].platforms[s.ground]?.kind==='honeyroof')return s.x>=1880?'Jump now for Spike ↗':'Roll to the roof edge →';
      if(s.ground===3)return s.x>=1900?'Jump now!':'Roll to green for Spike →';
      if(s.honeyUnlocked && s.ground===2 && s.x<=1422)return s.x>=1328?'Jump for the honey shortcut ↗':'Optional honey shortcut ahead →';
      if(s.ground===2)return s.x>=1540?'Jump now!':'Roll to green · Jump to the wall →';
      if(s.ground===1||s.x<1160)return 'Roll down to the crate →';
      return s.x<1960?'Keep rolling to grab the wall →':'Land on the train →';
    }
    if(s.index===5){
      if(s.ground===0){
        if(s.x<400)return 'Hold Roll! First green goes high →';
        if(s.x<=525)return 'Jump now for Coal ↗';
        return s.x<775?'Low road · Jump at green →':'Jump now!';
      }
      if(s.ground===1)return 'Hold Roll off the shelf →';
      if(s.ground<0)return s.x>2700?'Land on the train →':'Keep rolling →';
      if((s.ground===2 && s.x>=1870) || (s.ground===3 && s.x>=2610))return 'Jump now!';
      return 'Outrun the wheel · Jump at green →';
    }
    if(s.index===6){
      if(s.ground===0)return s.x>=395?'Jump now! Aim for the left half':'Roll to green · Land on the left half';
      if(!s.hits[0] && s.x>=1000)return 'Jump onto the left half of skip 1 ←';
      if(s.ground===1)return s.x>=1050?'Jump now! Aim for the right half':'Roll to green · Land on the right half';
      if(!s.hits[1] && s.ground>=2)return 'Jump onto the right half of skip 2';
      if(s.hits[1])return s.x>2140?'Catch the train →':'Ramp up! Hold Roll to launch →';
      return s.hits[0]?'Land on the right half →':'Land on the left half →';
    }
    if(s.index===7){
      if(s.ground===0)return s.x>=455?'Jump now! Catch the bucket':'Hold Roll · Jump at green for the bucket';
      if(s.ground===1)return s.x>=1010?'Jump now! Keep Roll held to smash ↑':'Hold Roll · Jump at green to break out ↑';
      if(s.ground===2)return s.x>=1710?'Jump now!':'Roll to green for Sunny →';
      return s.hits[2] && s.x>1710?'Catch the train →':'Keep Roll held →';
    }
    if(s.index===8){
      if(s.ground===2)return s.x>=1715?'Jump now for Nectar!':'Roll to green for Nectar →';
      if(s.x>=1840)return 'Land on the train →';
      return s.ground<0?'Keep Roll held →':'Hold Roll to stick to the honey →';
    }
    if(s.index===9){
      if(s.draggingWax)return 'Sticky patch · Hold Roll to keep moving →';
      if((s.ground===0 && s.x>=905) || (s.ground===1 && s.x>=1760))return 'Jump now!';
      if(s.ground<0 && s.x>=1830)return 'Land on the train →';
      return s.ground<0?'Hold Roll through the skim →':'Hold Roll over the wax drums →';
    }
    if(s.index===10){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Aim for the first beetle':'Roll to green for the first beetle →';
      if(s.ground===t.checkpoint[2])return s.x>=t.strips[1][0]?'Jump now! Aim for the last beetle':'Roll to green for the last beetle →';
      if(support?.kind==='beetle')return 'Hold Roll to bounce from the beetle →';
      return s.hits[2]?'Land on the hanging carriage →':'Hold Roll to bounce on the beetles →';
    }
    if(s.index===11){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Land on the hive':'Roll through the wax plugs →';
      if(support?.kind==='hivedrop'){
        if(s.hiveReleasedAt===null)return 'Roll through the last wax plug →';
        if(!s.hiveRidden)return 'Ride the hive down to green →';
        return s.x>=R.left(support,s.time)+support.strip[0]?'Jump now for Pollen!':'Roll to green for Pollen →';
      }
      return s.hiveReleasedAt===null?'Hold Roll · Land on the hive →':'Land on the train →';
    }
    if(s.index===12){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      if(support?.kind==='hook'){
        const green=R.left(support,s.time)+support.strip[0];
        return s.x>=green?'Jump now! Leave the hook':'Hold Roll to green on the hook →';
      }
      if(s.ground>=0){
        const green=t.strips[s.ground===0?0:1][0];
        return s.x>=green?'Jump now! Catch the hook':'Roll to green for the next hook →';
      }
      return s.hits[2]?'Aim for the train below →':'Hold Roll to land on the hook →';
    }
    if(s.index===13){
      const t=R.tracks[s.index], edge=t.platforms[0].x+t.platforms[0].w;
      if(s.inverted)return 'Keep Roll held · Ride the ceiling →';
      if(s.windLift)return 'Keep Roll held · Ride the updraft ↑';
      if(s.x>=t.inversion.right)return 'Hold Roll · Drop onto the train →';
      if(s.ground>0)return 'Hold Roll into the updraft →';
      if(s.dive)return 'Stay tucked under the gust →';
      if(s.ground===0)return 'Roll off the lip · Get ready to dive →';
      if(s.rollHeld)return s.x<edge+18?'Roll off the lip →':'Release Roll to set up a dive';
      return !s.grace && s.x>=t.wind.left?'Roll now! Dive below the gust ↓':'Wait for the drop…';
    }
    if(s.index===14 || s.index===15){
      const t=R.tracks[s.index], support=t.platforms[s.ground];
      const strip=support && t.strips.find(([x,y])=>y===support.y && x>=support.x && x<support.x+support.w);
      if(strip && s.x>=strip[0])return 'Jump now!';
      if(s.index===14){
        if(strip || s.ground===t.checkpoint[2])return 'Hold Roll · Jump at green →';
        return s.hits[2]?'Land on the train →':'Stay curled through the drum bounces →';
      }
      if(s.ground===t.race.on && !s.pointsWon)return 'Roll to the switch →';
      if(s.pointsWon)return strip?'Points set · Jump at green →':'Points set · Land on the train →';
      if(strip)return s.ground===0?'Roll to race · Jump at green →':'Jump to the high track →';
      return s.x<t.strips[1][0]?'Land on the next deck →':'Land on the high track →';
    }
    if(s.index===16){
      const t=R.tracks[s.index];
      if(s.ground===0 || s.ground===1){
        const green=t.strips[s.ground][0];
        if(s.x>=green)return s.ground===0?'Jump now! Cross the snow gap':'Jump now! Board at the low bend';
        return s.ground===0?'Hold Roll · Follow the train’s shadow →':'Roll to green at the low bend →';
      }
      return s.x<t.strips[1][0]?'Land on the snowy track →':'Land on the train →';
    }
    if(s.index===17){
      const t=R.tracks[s.index], sled=t.sled;
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Catch the loose roof':'Hold Roll · Jump at green to the roof';
      if(s.ground===sled.on){
        if(s.sledFork && s.sledX>=sled.jumpX)return 'Jump now! Clear the fork →';
        if(s.sledSteer<.5)return 'Hold RIGHT to steer into the green chute →';
        return s.sledFork?'Ride to the green exit →':'Keep right · Follow the green chute →';
      }
      return s.sledFork?'Land on the train →':'Land on the loose roof →';
    }
    if(s.index===18){
      const t=R.tracks[s.index];
      if(!s.hits[0]){
        if(s.dive)return 'Punch through the false floor ↓';
        if(s.ground<0){
          if(s.rollHeld)return 'Release Roll to set up a dive';
          return s.x<700||s.grace?'Wait over the hatch…':'Roll now! Dive through the floor ↓';
        }
        if(s.x>1080)return 'Turn left to the hatch and dive ←';
        return s.x>=t.strips[0][0]?'Jump now! Dive through the false floor':'Roll to green · Jump toward the hatch';
      }
      if(s.ground===t.checkpoint[2])return s.x>=t.strips[1][0]?'Jump now! Catch the first vent':'Hold Roll · Jump to the first vent →';
      return s.hits[2]?'Land on the engine car →':'Hold Roll · Bounce on the vent platforms →';
    }
    if(s.index===19){
      const t=R.tracks[s.index], brakes=s.hits.filter(Boolean).length;
      if(s.ground===0)return s.x>=t.strips[0][0]?'Jump now! Land on brake 1':'Hold Roll · Jump at green to brake 1';
      if(s.ground===1 && brakes===1){
        return s.x<=1035 && s.vx<=-300?'Jump now! Keep LEFT to brake 2':'Brake 1/3 · Hold LEFT and Roll ←';
      }
      if(s.ground===2 && brakes===2){
        return s.x>=665 && s.vx>=300?'Jump now! Keep RIGHT to brake 3':'Brake 2/3 · Hold RIGHT and Roll →';
      }
      if(brakes===3)return 'All brakes down · Roll right to the station →';
      return 'Land on brake '+(brakes+1)+' ↓';
    }
    if(s.ground===4){
      const distance=s.x-R.left(R.tracks[1].platforms[4],s.time)-280;
      if(!s.rolling && Math.abs(s.vx)<45)return distance>0?'Walk left to the mail sack ←':'Walk right to the mail sack →';
      return 'Release Roll · Stop on the mail sack';
    }
    if(s.x>2510)return 'Let go to brake on the mail sack!';
    if(s.ground===-1)return 'Land on the next car →';
    const p=R.tracks[1].platforms[s.ground];
    if(s.x>R.left(p,s.time)+p.w-170)return 'Jump now!';
    return 'Roll through crates · Jump the gaps →';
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
    label('score',R.total(book));label('count',book.cards.filter(c=>c.best).length+'/20');
    label('cue',cue());
    const progress=s.index===19?s.hits.filter(Boolean).length/3:s.x/t.end;
    $('progress').style.width=(s.done?100:Math.min(99,progress*100))+'%';
    $('rank').disabled=!R.total(book);
    $('pause').disabled=s.done;
    $('pause').textContent=paused?'▶':'Ⅱ';
    $('pause').setAttribute('aria-label',paused?'Resume':'Pause');
  }
  function start(i){
    if(!R.tracks[i] || (i && !book.cards[i-1].best))return;
    book.index=i;book.checkpoint=false;
    s=R.start(i,false,book.kickUnlocked,book.honeyUnlocked);render.clear();resetKeys();toast=0;endingAge=0;carry=0;paused=false;last=0;
    $('overlay').hidden=true;$('callout').hidden=true;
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
        render.reunion(picture,book,first);
        picture.setAttribute('aria-label',R.tracks[first].region+' reunion · '+rescues(first)+' of 4 toys returned');
      }
    }
  }
  const rescues=(first=0)=>book.cards.slice(first,first+4).filter(c=>c.toy).length;
  const totalRescues=()=>book.cards.filter(c=>c.toy).length;
  function overlay(){
    $('overlay').hidden=!(paused||s.done);
    if($('overlay').hidden)return;
    const next=s.index+1<R.tracks.length;
    label('stamp',paused?R.tracks[s.index].region:R.points(s)+' points · Best '+book.cards[s.index].best);
    const titles=['Aboard the caboose!','Mail delivered!','Under the bridge!','Cart uncoupled!','Across the washout!','Outran the wheel!','Ramp raised!','Out of the quarry!','Above the thorns!','Through the wax!','Aboard the hanging carriage!','Out of the hive!',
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
    if(!paused && s.index%4===3)portrait('reunion',s.index-3,s.index===19?endingAge:3);
    else $('reunion').hidden=true;
    label('result',paused?'Taking a breather':titles[s.index]);
    label('summary',paused?'Hold Roll to speed up. Release to brake.':
      (s.toy?R.tracks[s.index].toy+' rescued! ':'Toy missed. ')+(s.chain===3?'Full chain! ':'Chain '+s.chain+'/3. ')+
      hints[s.index]);
    label('again',paused?'Restart':'Replay');
    label('go',paused?'Resume':next?'Next stage →':'Stage select');
    $('callout').hidden=true;
  }
  function pause(value){
    if(s.done||modal)return;
    resetKeys();paused=value;carry=0;last=0;hud();overlay();
  }
  function event(e){
    R.note(e);
    if(['wall','crate','drum','floor','spring','toy','land','finish','kick','tip','catch','skylight','stick','honey','waxdrum','beetle','waxplug','hook','gustgate','windland','windplate','sledcatch','sledfork','vent','pedal'].includes(e.kind) || (s.index===6 && e.kind==='launch'))render.burst(e);
    if(e.kind==='toy')message(R.tracks[s.index].toy+' found!');
    if(e.kind==='save'){book.checkpoint=true;save();}
    if(e.kind==='caught'){render.clear();message('Caught! Hold Roll to race again');}
    if(e.kind==='raceLost'){render.clear();message('Handcar won · Try the high track');}
    if(e.kind==='missedPoints'){render.clear();message('Reach the points on the high track first');}
    if(e.kind==='points')message('Points switched!');
    if(e.kind==='sledMiss'){render.clear();message('Retry · Steer RIGHT, jump at green');}
    if(e.kind==='sledfork')message('Green chute!');
    if(e.kind==='pedal')message(s.engineSpeed===0?'Engine stopped!':'Brake '+s.hits.filter(Boolean).length+' of 3!');
    if(e.kind==='brakeMiss'){render.clear();message('Land on all three brake pedals in order');}
    if(e.kind==='boilerMiss'){render.clear();message('Dive through the hatch and climb both vents');}
    if(e.kind==='hivemiss'){render.clear();message('Ride the released hive before jumping');}
    if(e.kind==='fall'){render.clear();message(s.checkpoint?'Checkpoint · Try again!':s.index===13?'Try again · Dive below the gust':s.index>=6?'Try again · Jump at green':'Jump at the edge!');}
    if(e.kind==='finish'){R.file(book,s);save();resetKeys();overlay();}
  }
  function frame(now){
    const dt=last?Math.min(.075,(now-last)/1000):0;last=now;
    if(!paused&&!modal){
      if(!s.done){
        carry+=dt;
        const keys=input();
        while(carry>=R.dt && !s.done){
          R.step(s,keys);
          for(const e of s.events)event(e);
          carry-=R.dt;
          if(taps.size){taps.clear();highlight();}
        }
        R.rhythm(dt,s);hud();
      }
      if(toast>0 && (toast-=dt)<=0)$('callout').hidden=true;
      render.draw(s,dt);
      if(s.done && s.index===19 && endingAge<1.5){
        endingAge+=dt;
        render.station($('reunion'),book,endingAge);
      }
    }
    requestAnimationFrame(frame);
  }
  buttons.forEach(b=>{
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=e=>{
      e.preventDefault();
      if(s.done||paused||modal)return;
      b.setPointerCapture(e.pointerId);
      const k=b.dataset.key;
      pointers.set(e.pointerId,k);taps.add(k);highlight();
    };
    b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
      pointers.delete(e.pointerId);highlight();
    };
  });
  window.addEventListener('keydown',e=>{
    if(modal||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='KeyR'&&!e.repeat){start(s.index);return;}
    if((e.code==='KeyP'||e.code==='Escape')&&!e.repeat){pause(!paused);return;}
    if(!codes[e.code]||s.done||paused)return;
    e.preventDefault();
    if(!e.repeat){keyboard.add(e.code);taps.add(codes[e.code]);highlight();}
  });
  window.addEventListener('keyup',e=>{keyboard.delete(e.code);highlight();});
  window.addEventListener('blur',()=>{if(s.time>0&&!s.done&&!modal&&(s.ground===-1||Math.abs(s.vx)>0))pause(true);resetKeys();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});
  window.addEventListener('resize',()=>render.draw(s,0));
  $('sound').onclick=()=>{
    sound=R.sound(!sound);
    $('sound').setAttribute('aria-pressed',sound);
    label('sound',sound?'Sound on':'Sound off');
  };
  $('retry').onclick=$('again').onclick=()=>start(s.index);
  $('pause').onclick=()=>pause(!paused);
  $('go').onclick=()=>{
    if(paused)pause(false);
    else if(s.index+1<R.tracks.length)start(s.index+1);
    else $('route').click();
  };
  let ticket;
  for(const d of document.querySelectorAll('dialog')){
    d.querySelector('.close').onclick=()=>d.close();
    d.onclose=()=>{modal=false;ticket=null;last=0;};
  }
  function open(id){resetKeys();modal=true;$(id).showModal();}
  $('route').onclick=()=>{
    $('routes').replaceChildren();
    $('move').hidden=!book.kickUnlocked;
    $('honey-move').hidden=!book.honeyUnlocked;
    label('available',R.tracks.length);
    R.tracks.forEach((t,i)=>{
      if(t.region!==R.tracks[i-1]?.region){
        const heading=document.createElement('h3');
        heading.textContent=t.region;
        $('routes').appendChild(heading);
      }
      const b=document.createElement('button'), card=book.cards[i];
      b.disabled=i>0&&!book.cards[i-1].best;
      b.textContent=(i+1)+' · '+t.name+(b.disabled?' · Locked':card.best?' · '+card.best:'')+
        (card.toy?' · Toy':'')+(card.chain?' · Chain':'');
      // The native close event arrives on a later frame. Accept the first key immediately.
      b.onclick=()=>{$('map').close();modal=false;start(i);};
      $('routes').appendChild(b);
    });
    portrait('passengers');
    portrait('mesa',4);
    portrait('heights',8);
    portrait('highwire',12);
    portrait('summit',16);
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
