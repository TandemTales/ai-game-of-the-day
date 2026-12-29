(function(global){
  'use strict';
  var SB=global.SB,L=SB.Logic,A=SB.Audio,canvas=document.getElementById('map'),panel=document.getElementById('panel');
  var C=SB.Campaign,storage=null;try{storage=global.localStorage;}catch(e){}
  var saved=C.load(storage),campaign=saved.campaign,saveAvailable=saved.available;
  var state=C.prepare(campaign,L.newGame(campaign.selected)),mode='title',action='move',contextualMove=true,preview=null,submitted=false,serial=state.serial;
  var view={selected:'nia',zoom:1,panX:0,panY:0,reachable:{},preview:null},projection=null,cursor={x:2,y:4};
  function el(id){return document.getElementById(id);}
  var dirty=true,lastDraw=0,actorsReady=false;
  var ids=['yard','market','water','archive','citadel'];
  var skills={
    nia:'Hack from two tiles away with a clear signal on the same level. Aim for the amber switch before crossing a hostile gate.',
    sol:'Spend one action and a medical kit to restore up to 4 HP. Treat yourself or an injured ally within reach.',
    rook:'Scout routes with the longest stride and firing range in the squad. Use high ground and low cover to watch an approach.',
    ivo:'Heavy armor and a powerful volley make Ivo a strong front line. Plan for a shorter stride between cover tiles.',
    patrol:'Hostile sentries advance between turns. Break their line of sight, set a reaction shot, or rewire a turret before crossing.'
  };
  function inspect(id) {
    var u=L.unit(state,id),guide=el('guide');
    el('guide-name').textContent=u?u.name:'Patrol';
    el('guide-role').textContent=u?u.role:'Occupying force';
    el('guide-skill').textContent=skills[id];
    el('portrait').src='assets/art/'+id+'-head.webp';
    guide.classList.remove('three');
    if(SB.City)SB.City.inspect(id);else if(!guide.open)guide.showModal();
    guide.dataset.member=id;
  }
  el('patrol-key').addEventListener('click',function(){inspect('patrol');});
  el('manual').addEventListener('click',function(){el('instructions').showModal();});
  function intel(open){
    document.body.classList.toggle('intel',open);
    el('intel').setAttribute('aria-expanded',String(open));
    el('intel').textContent=open?'Close report':'Objectives';
  }
  el('intel').addEventListener('click',function(){intel(!document.body.classList.contains('intel'));});
  document.querySelectorAll('.dispatch details').forEach(function(menu){
    menu.addEventListener('toggle',function(){
      if(menu.open)document.querySelectorAll('.dispatch details').forEach(function(other){if(other!==menu)other.open=false;});
    });
  });
  function persist(){saveAvailable=C.save(storage,campaign);}
  function operationMenu(){
    el('operations').innerHTML='';SB.Missions.operations.forEach(function(m,i){
      var b=document.createElement('button'),r=campaign.results[m.id];b.type='button';b.dataset.mission=m.id;
      b.textContent=String(i+1).padStart(2,'0')+' / '+m.title+(r?' · BEST '+r.score:'');
      if(r&&r.mastery)b.textContent+=' · MASTERY';
      b.disabled=!C.unlocked(campaign,m.id)||mode==='playing'||mode==='paused';
      b.setAttribute('aria-pressed',String(state.id===m.id));
      if(!C.unlocked(campaign,m.id))b.textContent+=' · LOCKED';
      b.addEventListener('click',function(){el('operation-picker').open=false;briefing(m.id);});el('operations').appendChild(b);
    });
    var ending=C.epilogue(campaign);
    el('ending').hidden=!ending;el('ending-copy').textContent=ending;
    el('save-warning').hidden=saveAvailable;
    el('save-status').textContent=saveAvailable?'Progress saved on this browser between operations. Mid-operation orders are not saved.':'Saving unavailable. Progress lasts only in this tab; mid-operation orders are not saved.';
  }
  function preparation(){
    var box=el('loadouts');box.innerHTML='';
    el('prep-summary').textContent='Prepare squad · '+campaign.supplies+' ✚';
    var total=SB.Missions.operations.length,campaignPoints=C.campaignScore(campaign);
    el('progress').textContent=Object.keys(campaign.results).length+' / '+total;
    el('scope-status').textContent=
      (campaignPoints===null?'Clear all 20 operations to rank the sum of your best scores.':'Campaign best: '+campaignPoints.toLocaleString()+' points across 20 operations.');
    state.squad.forEach(function(u){
      var row=document.createElement('div');row.className='loadout';
      var portrait=document.createElement('button');portrait.className='portrait';portrait.type='button';portrait.dataset.inspect=u.id;
      portrait.setAttribute('aria-label','Inspect '+u.name);portrait.style.setProperty('--unit',u.color);
      portrait.innerHTML='<img alt="" src="assets/art/'+u.id+'-head.webp">';
      portrait.addEventListener('click',function(){inspect(u.id);});row.appendChild(portrait);
      var label=document.createElement('label');label.htmlFor='gear-'+u.id;label.textContent=u.name+' / '+C.describe(campaign,u.id,state.id);row.appendChild(label);
      var select=document.createElement('select');select.id='gear-'+u.id;select.dataset.gear=u.id;select.disabled=mode!=='title';
      C.equipment.forEach(function(g){var o=document.createElement('option');o.value=g.id;o.textContent=g.label+' / '+g.description+(campaign.roster[u.id].xp<g.minXp?' / requires '+g.minXp+' XP':'');o.disabled=campaign.roster[u.id].xp<g.minXp;select.appendChild(o);});
      select.value=campaign.roster[u.id].gear;
      select.addEventListener('change',function(){if(mode==='title'&&C.equip(campaign,u.id,select.value)){persist();state=C.prepare(campaign,L.newGame(state.id));reachable();hud();}});row.appendChild(select);
      var heal=document.createElement('button');heal.type='button';heal.dataset.treat=u.id;heal.textContent='Treat injury / 1 supply';heal.disabled=mode!=='title'||!campaign.roster[u.id].injury||campaign.supplies<1;
      heal.addEventListener('click',function(){if(mode==='title'&&C.treat(campaign,u.id)){persist();state=C.prepare(campaign,L.newGame(state.id));hud();}});row.appendChild(heal);
      var stats=document.createElement('small');stats.textContent='Deploy: '+u.maxHp+' HP / '+u.stride+' move / '+u.range+' range / '+u.damage+' damage';row.appendChild(stats);box.appendChild(row);
    });
  }
  function missionHeader(){
    el('mission-label').textContent=state.district.toUpperCase()+' / OPERATION '+String(state.sequence||1).padStart(2,'0');
    el('mission-title').textContent=state.title;
  }
  function districtReport(){
    var report=el('district-report');
    report.hidden=!state.supportBriefing;
    report.textContent=state.supportBriefing||'';
  }
  function briefing(id){
    if(!C.unlocked(campaign,id))return;
    campaign.selected=id;persist();state=C.prepare(campaign,L.newGame(id));serial=state.serial;mode='title';preview=null;view.selected='nia';view.zoom=1;view.panX=0;view.panY=0;
    panel.hidden=false;el('kicker').textContent=state.district+' / Operation '+String(state.sequence||1).padStart(2,'0');
    el('title').textContent=state.title;el('copy').textContent=state.briefing;el('tip').textContent=state.radio;
    districtReport();el('start').textContent='DEPLOY SQUAD ↗';el('next-operation').hidden=true;missionHeader();reachable();hud();
  }
  function resize(){dirty=true;var r=canvas.getBoundingClientRect(),d=Math.min(global.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));}
  global.addEventListener('resize',resize);if(global.ResizeObserver)new global.ResizeObserver(resize).observe(canvas);resize();
  function selected(){return L.unit(state,view.selected);}
  function reachable(){
    view.reachable={};var u=selected();if(!u||!L.living(u)||mode!=='playing')return;
    for(var y=1;y<state.height-1;y++)for(var x=1;x<state.width-1;x++){
      if(Math.abs(x-u.x)+Math.abs(y-u.y)>u.stride*u.ap)continue;
      var p=L.preview(state,u.id,'move',x,y);if(p.legal)view.reachable[x+','+y]=p.cost;
    }
  }
  function hud(){
    dirty=true;document.body.dataset.mode=mode;
    document.body.dataset.district=ids[Math.floor(((state.sequence||1)-1)/4)];
    if(mode!=='playing')intel(false);
    // The briefing and pause screen retain the campaign record and loadouts.
    // During orders, give that vertical space to the map and field team.
    document.querySelector('.campaign').hidden=mode==='playing';
    document.querySelector('.preparation').hidden=mode==='playing';
    panel.classList.toggle('epilogue',mode==='end'&&state.id==='signalbreak'&&state.phase==='won');
    el('turn').textContent=String(state.turn).padStart(2,'0');el('score').textContent=state.score.toLocaleString();
    el('phase').textContent=mode==='playing'?'YOUR TURN':mode==='paused'?'PAUSED':state.phase==='won'?'EXTRACTED':mode==='title'?'AWAITING DEPLOY':'SIGNAL LOST';
    el('squad').innerHTML='';state.squad.forEach(function(u,i){
      var b=document.createElement('button');b.type='button';b.className='unit'+(u.id===view.selected?' selected':'');b.dataset.unit=u.id;
      b.style.setProperty('--unit',u.color);b.disabled=mode==='playing'&&!L.living(u);b.setAttribute('aria-pressed',String(u.id===view.selected));
      b.innerHTML='<img src="assets/art/'+u.id+'-head.webp" alt=""><span class="identity"><strong><i>'+(i+1)+'</i> '+u.name+'</strong><span class="role">'+u.role+'</span></span><span class="vitals">'+u.hp+'/'+u.maxHp+' HP<span>'+(u.extracted?'SAFE':u.hp<=0?'DOWN':u.watch?'WATCH':u.ap+' AP')+'</span></span>';
      b.classList.toggle('spent',mode==='playing'&&u.ap===0);
      b.addEventListener('click',function(){if(mode==='playing')select(u.id);else inspect(u.id);});el('squad').appendChild(b);
    });
    el('objective-list').innerHTML='';L.objectiveStatus(state).forEach(function(o){var p=document.createElement('p');p.textContent=(o.done?'✓ ':'○ ')+o.label;p.classList.toggle('done',o.done);el('objective-list').appendChild(p);});
    el('network-status').textContent=state.circuits?state.circuits.map(function(n,i){
      var alternate=state.relaySiege&&n.id!==state.relaySiege.core ||
        state.evacuation&&n.id==='street-feed' ||
        state.lift&&state.lift.kind==='breach'&&state.objectives.requiredCircuits.indexOf(n.id)===-1;
      return (i+1)+' / '+n.label+': '+(n.controlled?'DONE':alternate?'OPTIONAL':'PENDING');
    }).join(' · '):state.network?'ALLIED / DOOR OPEN':'HOSTILE / DOOR LOCKED';el('network-status').style.color=state.network?'#9be1d3':'';
    el('network-links').textContent=state.objectiveSummary||'Linked: security door · turret · lights';
    var record=campaign.results[state.id],medal=L.masteryName(state.id),attempt=L.masteryStatus(state);
    var goal=state.mastery||'Extract all four engineers in eight turns or fewer.';
    var label=record&&record.mastery?'MASTERY EARNED':'MASTERY';
    el('field-mastery').hidden=!attempt||mode!=='playing';
    if(attempt){
      if(record&&record.mastery)label='SAVED MEDAL';
      goal=medal+' (+600). '+goal;
      el('field-medal').textContent=medal+(attempt.eligible?'':' missed');
      el('field-progress').textContent=attempt.detail;
    }
    el('mastery-goal').textContent=label+' / '+goal;
    el('radio').textContent=state.log.slice(-2).join(' / ');
    var ready=state.squad.filter(function(u){return L.living(u)&&u.ap>0;});
    var prompt=selected().ap?selected().name+' · '+selected().ap+' AP. Choose a tile or an order.':ready.length?'Out of AP. Select '+ready[0].name+' or end turn.':'Orders complete. End turn to refresh the squad.';
    el('preview').classList.toggle('invalid',!!preview&&!preview.legal);
    el('end-turn').classList.toggle('ready',!ready.length);
    el('preview').textContent=preview?preview.reason:mode==='playing'?prompt:mode==='end'?'Operation ended. Select an unlocked operation above or replay.':mode==='paused'?'Operation paused. Resume when ready.':'Choose an unlocked operation, then deploy.';
    el('confirm').disabled=mode!=='playing'||!preview||!preview.legal;el('cancel').disabled=mode!=='playing'||!preview;
    el('end-turn').disabled=mode!=='playing';el('pause').disabled=mode==='title'||mode==='end';
    document.querySelectorAll('[data-action]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.action===action));b.disabled=mode!=='playing'||!L.living(selected())||selected().ap<1;});
    view.preview=preview;
    if(mode!=='playing'){operationMenu();preparation();}
    else document.querySelectorAll('[data-gear],[data-treat]').forEach(function(b){b.disabled=true;});
  }
  function select(id){if(mode!=='playing')return;intel(false);var u=L.unit(state,id);if(!u||!L.living(u))return;view.selected=id;cursor={x:u.x,y:u.y};view.panX=0;view.panY=0;preview=null;action='move';contextualMove=true;reachable();hud();}
  function setPreview(kind,x,y){
    if(mode!=='playing')return;
    preview=L.preview(state,view.selected,kind,x,y);cursor={x:x,y:y};
    if(projection&&view.zoom>1.2&&preview.legal){
      var q=projection.point(x,y,L.height(state,x,y)),d=Math.min(global.devicePixelRatio||1,2);
      var w=canvas.width,h=canvas.height;
      if(q.x<projection.a||q.x>w-projection.a||q.y<projection.a*1.6||q.y>h-projection.b){
        view.panX+=(w*.5-q.x)/d;view.panY+=(h*.55-q.y)/d;
      }
    }
    hud();
  }
  function chooseAction(kind){
    if(mode!=='playing')return;intel(false);var old=preview;action=kind;contextualMove=false;preview=null;var u=selected();
    if(kind==='watch'||kind==='extract')setPreview(kind,u.x,u.y);
    else if(kind==='hack'){
      var nodes=(state.circuits||[state.node]).filter(function(n){return !n.controlled;});
      if(state.lift){
        var dock=state.lift.stops[state.lift.position];
        var deck=state.lift.kind==='breach'&&L.liftAt(state,u.x,u.y)?u:dock;
        nodes=nodes.concat(state.lift.stops.map(function(stop){return stop.console;}),[{x:deck.x,y:deck.y}]);
      }
      nodes.sort(function(a,b){var pa=L.preview(state,u.id,'hack',a.x,a.y),pb=L.preview(state,u.id,'hack',b.x,b.y);return Number(pb.legal)-Number(pa.legal)+Math.sign(Math.abs(a.x-u.x)+Math.abs(a.y-u.y)-Math.abs(b.x-u.x)-Math.abs(b.y-u.y))*.1;});
      var node=nodes[0]||state.node;setPreview(kind,node.x,node.y);
    }
    else if(kind==='rescue')setPreview(kind,state.rescue.x,state.rescue.y);
    else if(kind==='attack'||kind==='heal'){
      var pool=kind==='attack'?state.enemies:state.squad;
      var candidates=pool.filter(function(t){return L.living(t)&&(kind==='attack'||t.hp<t.maxHp);}).map(function(t){
        return {unit:t,legal:L.preview(state,u.id,kind,t.x,t.y).legal,distance:Math.abs(t.x-u.x)+Math.abs(t.y-u.y)};
      });
      var legal=candidates.filter(function(t){return t.legal;});
      if(legal.length)candidates=legal;
      candidates.sort(function(a,b){return a.distance-b.distance;});
      var n=old&&kind===old.kind?candidates.findIndex(function(t){return t.unit.x===old.x&&t.unit.y===old.y;}):-1;
      var target=candidates.length?candidates[(n+1)%candidates.length].unit:u;
      setPreview(kind,target.x,target.y);
      if(!candidates.length&&kind==='attack')preview.reason='No hostile patrols remain.';
    }
    hud();
  }
  function clickTile(x,y){
    if(mode!=='playing')return;
    var u=state.squad.find(function(u){return L.living(u)&&u.x===x&&u.y===y;});
    if(u&&action==='move'){select(u.id);return;}
    var kind=action;
    if(action==='move'&&contextualMove){
      if(state.enemies.some(function(e){return L.living(e)&&e.x===x&&e.y===y;}))kind='attack';
      else if((L.circuitAt(state,x,y)||state.lift&&state.lift.stops.some(function(stop){return stop.console.x===x&&stop.console.y===y;})||x===state.node.x&&y===state.node.y)&&L.preview(state,view.selected,'hack',x,y).legal)kind='hack';
      else if(x===state.rescue.x&&y===state.rescue.y&&!state.rescued&&L.preview(state,view.selected,'rescue',x,y).legal)kind='rescue';
    }
    setPreview(kind,x,y);
  }
  async function submitCampaign(score){
    if(submitted||score===null||global.location.protocol==='file:')return;submitted=true;
    var submittedState=state;
    try{var response=await fetch('/api/leaderboard/rank?gameId=signalbreak-campaign&score='+score);if(!response.ok)return;
      var rank=Number((await response.json()).rank);if(!Number.isFinite(rank)||rank<1||rank>20)return;
      var name=global.prompt('Signalbreak campaign: '+score.toLocaleString()+' points, rank #'+rank+'. Name for the leaderboard?');if(name===null)return;
      name=String(name).trim().replace(/[^\w \-'.!]/g,'').slice(0,20);if(!name)return;
      await fetch('/api/leaderboard/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({gameId:'signalbreak-campaign',name:name,score:score})});
    }catch(e){if(state===submittedState)el('radio').textContent='Campaign score: '+score.toLocaleString()+'. Leaderboard offline.';}
  }
  function after(){
    if(state.serial!==serial){A.play(state.event);serial=state.serial;}
    preview=null;
    if(!L.living(selected())){var first=state.squad.find(L.living);if(first)view.selected=first.id;}
    if(state.phase==='won'||state.phase==='lost'){
      var previousTotal=C.campaignScore(campaign),recorded=state.phase==='won'&&C.complete(campaign,state);
      if(recorded)persist();
      var campaignTotal=recorded?C.campaignScore(campaign):null,finale=state.id==='signalbreak';
      mode='end';panel.hidden=false;el('district-report').hidden=true;el('kicker').textContent='Operation log / '+state.district;
      var archive=state.archive&&L.archiveStatus(state),purged=archive&&archive.purged;
      var keysFailed=state.keyPair&&state.keyPair.failed;
      var convoyEscaped=state.convoy&&L.convoyStatus(state).escaped;
      var relayFailed=state.relaySiege&&state.relaySiege.failed;
      el('title').textContent=state.phase==='won'?'Signal restored.':purged?'Archive purged.':keysFailed?'Vault sealed.':convoyEscaped?'Convoy escaped.':relayFailed?'Relay team lost.':'Signal lost.';
      el('copy').textContent=state.score.toLocaleString()+' operation points · turn '+state.turn+' · '+state.squad.filter(function(u){return u.extracted;}).length+'/4 engineers extracted.';
      if(state.masteryEarned)el('copy').textContent+=' '+L.masteryName(state.id)+' mastery +600.';
      else if(recorded){
        var attempt=L.masteryStatus(state);
        if(attempt)el('copy').textContent+=' '+L.masteryName(state.id)+' missed. '+attempt.detail+'.';
      }
      var index=SB.Missions.operations.findIndex(function(m){return m.id===state.id;}),next=SB.Missions.operations[index+1];
      el('tip').textContent=state.phase==='won'?(state.debrief||state.title+' complete.')+(next?' Next: '+next.title+'.':''):purged?'The deadline expired before the evidence was copied. Replay and take the short route or hack the purge breaker to buy more time.':keysFailed?'The two keys require two living engineers. Retry and keep an operator in each wing.':convoyEscaped?'The civilian manifests are gone. HACK the brake or siding control before its deadline on the next attempt.':relayFailed?'The relay requires two living engineers. On replay, keep one on a powered pad while another hacks the relay.':'Retry the operation. Take cover, focus fire and read each circuit before advancing.';
      if(finale&&keysFailed){
        el('title').textContent='Breakers offline.';
        el('tip').textContent='Keep two engineers alive. Position one at each breaker, then confirm both hacks in the same turn.';
      }
      if(finale&&recorded){
        el('kicker').textContent='EPILOGUE / BROADCAST CITADEL';
        el('title').textContent='The city answers.';
        el('tip').textContent=C.epilogue(campaign);
      }
      if(campaignTotal!==null)el('copy').textContent+=' Campaign best: '+campaignTotal.toLocaleString()+' points.';
      el('next-operation').hidden=state.phase!=='won'||!next;el('next-operation').textContent=next?'NEXT / '+next.title:'NEXT OPERATION';
      el('start').textContent='REPLAY OPERATION ↗';
      if(campaignTotal!==null&&(previousTotal===null||campaignTotal>previousTotal))submitCampaign(campaignTotal);
    }
    reachable();hud();
  }
  function confirm(){
    if(mode!=='playing'||!preview||!preview.legal)return;
    A.unlock();
    if(SB.City)SB.City.before(state,preview);
    if(L.commit(state,preview)){
      if(preview.lift&&state.lift.kind==='breach')cursor={x:selected().x,y:selected().y};
      action='move';contextualMove=true;cursor={x:selected().x,y:selected().y};
      after();
    }else{preview=null;hud();}
  }
  function endTurn(){if(mode!=='playing')return;A.unlock();if(SB.City)SB.City.before(state,null);L.endTurn(state);action='move';contextualMove=true;after();cursor={x:selected().x,y:selected().y};}
  function start(){
    A.unlock();
    var resume=mode==='paused';
    if(!resume){
      state=C.prepare(campaign,L.newGame(state.id));submitted=false;serial=state.serial;
      view.selected='nia';view.zoom=1;view.panX=0;view.panY=0;action='move';contextualMove=true;
      preview=null;cursor={x:selected().x,y:selected().y};
    }
    mode='playing';panel.hidden=true;
    document.querySelectorAll('.dispatch details').forEach(function(d){d.open=false;});
    el('pause').textContent='Briefing / pause';
    reachable();hud();el('start').blur();
    resize();
    if(!resume){
      var base=SB.Render.projection(canvas.width,canvas.height,state,view);
      var css=base.a/Math.min(global.devicePixelRatio||1,2);
      if(css<17)view.zoom=Math.min(3.65,20/css);
    }
  }
  function pause(){if(mode==='paused'){start();return;}if(mode!=='playing')return;mode='paused';panel.hidden=false;el('next-operation').hidden=true;el('kicker').textContent='FIELD BRIEFING / PAUSED';el('title').textContent=state.title;el('copy').textContent=state.briefing;el('tip').textContent=state.radio;districtReport();el('start').textContent='RESUME OPERATION ↗';el('pause').textContent='Resume';hud();}
  el('next-operation').addEventListener('click',function(){var i=SB.Missions.operations.findIndex(function(m){return m.id===state.id;});if(SB.Missions.operations[i+1])briefing(SB.Missions.operations[i+1].id);});
  el('start').addEventListener('click',start);el('confirm').addEventListener('click',confirm);el('end-turn').addEventListener('click',endTurn);
  el('cancel').addEventListener('click',cancel);el('pause').addEventListener('click',pause);
  document.querySelectorAll('[data-action]').forEach(function(b){b.addEventListener('click',function(){A.unlock();chooseAction(b.dataset.action);});});
  el('sound').addEventListener('click',function(e){A.unlock();var off=A.toggle();e.currentTarget.textContent=off?'Sound off':'Sound on';e.currentTarget.setAttribute('aria-pressed',String(off));});
  function zoomTo(amount,cx,cy) {
    if(mode!=='playing')return;
    var old=projection, d=Math.min(global.devicePixelRatio||1,2);
    view.zoom=Math.max(.73,Math.min(4.4,amount));
    view.panX=0;view.panY=0;
    if(old&&cx!==undefined){
      var next=SB.Render.projection(canvas.width,canvas.height,state,view);
      view.panX=(cx*d-next.ox-(cx*d-old.ox)*next.a/old.a)/d;
      view.panY=(cy*d-next.oy-(cy*d-old.oy)*next.a/old.a)/d;
    }
    dirty=true;
  }
  function zoom(delta){zoomTo(view.zoom+delta);}
  el('zoom-in').addEventListener('click',function(){zoom(.4);});
  el('zoom-out').addEventListener('click',function(){zoom(-.4);});
  el('center').addEventListener('click',function(){zoomTo(1);});
  canvas.addEventListener('wheel',function(e){
    if(mode!=='playing'||e.ctrlKey)return;
    var r=canvas.getBoundingClientRect();
    e.preventDefault();
    zoomTo(view.zoom*Math.exp(-Math.min(140,Math.max(-140,e.deltaY))*.0019),e.clientX-r.left,e.clientY-r.top);
  },{passive:false});
  var drag=null,points=new Map(),pinch=null;
  function gesture(){
    var list=Array.from(points.values()),a=list[0],b=list[1],r=canvas.getBoundingClientRect();
    return {width:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),x:(a.x+b.x)*.5-r.left,y:(a.y+b.y)*.5-r.top};
  }
  function clearPoint(e){
    points.delete(e.pointerId);
    if(points.size<2)pinch=null;
    if(!points.size)drag=null;
  }
  canvas.addEventListener('pointerdown',function(e){
    if(mode!=='playing'||e.button!==0)return;
    intel(false);
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(points.size===1)drag={x:e.clientX,y:e.clientY,panX:view.panX,panY:view.panY,moved:false};
    else{drag=null;pinch=gesture();}
  });
  canvas.addEventListener('pointermove',function(e){
    if(!points.has(e.pointerId))return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pinch){
      var next=gesture();
      zoomTo(view.zoom*next.width/pinch.width,pinch.x,pinch.y);
      view.panX+=next.x-pinch.x;view.panY+=next.y-pinch.y;pinch=next;return;
    }
    if(!drag)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>7)drag.moved=true;
    if(drag.moved){view.panX=drag.panX+dx;view.panY=drag.panY+dy;dirty=true;}
  });
  canvas.addEventListener('pointerup',function(e){
    var tap=drag&&!drag.moved&&points.has(e.pointerId);
    clearPoint(e);
    if(!tap||!projection||mode!=='playing')return;
    var r=canvas.getBoundingClientRect(),px=(e.clientX-r.left)*canvas.width/r.width,py=(e.clientY-r.top)*canvas.height/r.height;
    var tile=projection.inverse(px,py);
    if(SB.City&&!(action==='move'&&!contextualMove))tile=SB.City.pick(px,py,tile,action);
    clickTile(tile.x,tile.y);
  });
  canvas.addEventListener('pointercancel',clearPoint);
  canvas.addEventListener('lostpointercapture',clearPoint);
  function cancel(){preview=null;action='move';contextualMove=true;cursor={x:selected().x,y:selected().y};hud();}
  document.addEventListener('keydown',function(e){
    if(document.querySelector('dialog[open]'))return;
    if(e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT|SUMMARY|A)$/.test(e.target.tagName))return;
    var k=e.key.length===1?e.key.toLowerCase():e.key;
    if(mode!=='playing'){if(k==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();start();}else if((k==='Escape'||k==='p')&&mode==='paused'){e.preventDefault();start();}return;}
    if(e.repeat)return;
    if(/^[1-4]$/.test(k)){e.preventDefault();select(state.squad[Number(k)-1].id);return;}
    var directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(directions[k]){e.preventDefault();action='move';var d=directions[k];setPreview('move',Math.max(0,Math.min(state.width-1,cursor.x+d[0])),Math.max(0,Math.min(state.height-1,cursor.y+d[1])));return;}
    if(k==='Enter'){if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&!preview)return;e.preventDefault();confirm();}else if(k==='Escape'){e.preventDefault();intel(false);cancel();}
    else if(k==='e'){e.preventDefault();endTurn();}else if(k==='p'){e.preventDefault();pause();}
    else if(k==='+'||k==='='){e.preventDefault();zoom(.4);}else if(k==='-'){e.preventDefault();zoom(-.4);}
    else {var actions={m:'move',f:'attack',h:'hack',r:'rescue',a:'heal',o:'watch',x:'extract'};if(actions[k]){e.preventDefault();chooseAction(actions[k]);}}
  });
  document.addEventListener('visibilitychange',function(){if(document.hidden&&mode==='playing')pause();});
  SB.Game={start:start,getState:function(){return state;},getMode:function(){return mode;},getView:function(){return view;},getPreview:function(){return preview;}};
  canvas.addEventListener('refresh',function(){
    dirty=true;
    if(el('guide').open&&SB.City)inspect(el('guide').dataset.member);
  });
  function frame(now){
    var ready=!!SB.City;
    if(!document.hidden&&!el('guide').open&&mode==='playing'&&(dirty||!projection||ready!==actorsReady||!ready&&now-lastDraw>135)){
      projection=SB.Render.draw(canvas,state,view,now/1000);lastDraw=now;dirty=false;actorsReady=ready;
    }
    if(ready&&!document.hidden&&!el('instructions').open&&(mode==='playing'||el('guide').open))SB.City.tick(now/1000);
    global.requestAnimationFrame(frame);
  }
  briefing(campaign.selected);global.requestAnimationFrame(frame);
})(window);
