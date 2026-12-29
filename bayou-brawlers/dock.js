// The boathouse, pause menu and controls all own input at different times.
// Clear held actions on every transition including a browser focus change.
const atDock = id => document.getElementById(id);
const held = new Map();
const binds = {arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',
  w:'up',a:'left',s:'down',d:'right',j:'fast',k:'power',l:'special',' ':'jump',shift:'block'};
function clearActions() {
  held.clear();
  Object.keys(input).forEach(k => { input[k]=false; });
  atDock('directionPad').classList.remove('active');
  atDock('directionKnob').style.transform = 'translate(-50%,-50%)';
  document.querySelectorAll('.pad-btn').forEach(b=>b.classList.remove('held'));
}
function inputState(key, action) {
  const old=held.get(key);
  if (action) {
    held.set(key,action);
    input[action]=true;
    registerPlayerStunBreakPress(state.player);
  } else if (old) {
    held.delete(key);
    input[old]=Array.from(held.values()).includes(old);
  } else return;
  document.querySelector('[data-input="'+(action||old)+'"]')?.classList.toggle('held',input[action||old]);
}

function isManuallyPaused() {
  return atDock('pauseOverlay').classList.contains('show');
}
function pauseRun(show) {
  if (!state.running || state.loading || state.currentLevelUp || atDock('characterSheetOverlay').classList.contains('show')) return;
  clearActions();
  state.paused=show;
  state.lastTime=performance.now();
  state.frameAccumulator=0;
  atDock('pauseOverlay').classList.toggle('show',show);
  atDock('pauseBtn').setAttribute('aria-pressed',String(show));
  if (show) {
    soundtrackState.audio.pause();
    sfxState.pools.forEach(pool=>pool.forEach(sound=>sound.pause()));
    atDock('pauseDetails').textContent = [state.player.name, levels[state.levelIndex].name, atDock('objective').textContent].join(' · ');
    atDock('quitExplain').hidden=true;
    atDock('quitBtn').textContent=checkpoint ? 'Return to boathouse' : 'Change brawler';
    atDock('saveNote').hidden=!checkpoint;
    if (checkpoint) atDock('saveNote').textContent=checkpointOnDisk ?
      'Saved on this device at the start of stage '+(checkpoint.stage+1)+'.' :
      'Storage unavailable. You can continue stage '+(checkpoint.stage+1)+' only while this tab remains open.';
    atDock('practiceBtn').hidden=state.cheats.invincible;
    atDock('practiceBtn').textContent='Practice mode';
    atDock('practiceExplain').hidden=true;
    atDock('skipBtn').hidden=!state.cheats.invincible || state.levelIndex+1>=CAMPAIGN_STAGE_LIMIT;
    atDock('resumeBtn').focus();
  } else {
    atDock('resumeBtn').blur();
    soundtrackState.audio.play().catch(()=>{});
  }
}

function returnToDock() {
  state.running=state.gameOver=state.victory=state.paused=false;
  state.cheats.invincible=state.cheats.lockScoreToZero=false;
  state.enemies=[];
  state.companions=[];
  state.scarlettBrambleDrone=state.player=null;
  clearActions();
  soundtrackState.audio.pause();
  sfxState.pools.forEach(pool=>pool.forEach(sound=>sound.pause()));
  document.querySelectorAll('.overlay,.boss-popup').forEach(el=>el.classList.remove('show'));
  atDock('notificationStack').replaceChildren();
  atDock('pauseBtn').setAttribute('aria-pressed','false');
  document.body.classList.add('choosing');
  atDock('startOverlay').classList.add('show');
  startSelectionController.show();
}

function bindBrawlControls() {
  const guide=atDock('handbook');
  function help() {
    if (state.loading || state.currentLevelUp || state.gameOver) return;
    if (state.running && !state.paused) pauseRun(true);
    guide.showModal();
  }
  atDock('helpBtn').onclick=atDock('pauseHelp').onclick=help;
  atDock('closeGuide').onclick=()=>guide.close();
  atDock('pauseBtn').onclick=()=>pauseRun(true);
  atDock('resumeBtn').onclick=()=>pauseRun(false);
  atDock('quitBtn').onclick=()=>{
    if (checkpoint || !atDock('quitExplain').hidden) return returnToDock();
    atDock('quitExplain').hidden=false;
    atDock('quitBtn').textContent='End this run';
  };
  atDock('practiceBtn').onclick=()=>{
    if (atDock('practiceExplain').hidden) {
      atDock('practiceExplain').hidden=false;
      atDock('practiceBtn').textContent='Start unranked practice';
      return;
    }
    enterPracticeMode();
    pauseRun(false);
  };
  atDock('skipBtn').onclick=()=>{
    if (!state.cheats.invincible || state.levelIndex+1>=CAMPAIGN_STAGE_LIMIT) return;
    pauseRun(false);
    advanceStage();
  };
  function hide() {
    clearActions();
    if (state.running && !state.paused && !state.loading) pauseRun(true);
  }
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{if (document.hidden) hide();});

  window.addEventListener('keydown',event=>{
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || guide.open || atDock('restartPrompt').open || state.loading) return;
    const key=event.key.toLowerCase(), binding=binds[key], start=atDock('startOverlay').classList.contains('show');
    const step=binding==='left'||binding==='up' ? -1 : binding==='right'||binding==='down' ? 1 : 0;
    const onButton=event.target.closest?.('button,a,select');
    if (start) {
      if (event.target.tagName==='SELECT') return;
      if (event.target.id==='turntable' && step) startSelectionController.turn(step);
      else if (step) startSelectionController.moveSelection(step);
      else if (key==='enter' && !event.repeat && (!onButton || onButton.closest('#characterGrid')))
        startSelectionController.confirmSelection();
      else return;
      event.preventDefault();
      return;
    }
    if (companionSelectionController) {
      if (step) companionSelectionController.moveSelection(step);
      else if (key==='enter' && !event.repeat) companionSelectionController.confirmSelection();
      else return;
      event.preventDefault();
      return;
    }
    if (!state.running) return;
    if (state.currentLevelUp) {
      if (!event.repeat) handleLevelUpNavigationInput(event);
      return;
    }
    if (atDock('characterSheetOverlay').classList.contains('show')) {
      if (!event.repeat && (key==='escape'||key==='c')) toggleCharacterSheet(false);
      return;
    }
    if (key==='escape' || key==='p') {
      event.preventDefault();
      if (!event.repeat) pauseRun(!isManuallyPaused());
      return;
    }
    if (state.paused) return;
    if (!event.repeat && key==='c') {
      toggleCharacterSheet(true);
      return;
    }
    if (binding) {
      event.preventDefault();
      if (!event.repeat) inputState(event.code || key,binding);
    }
  });
  window.addEventListener('keyup',e=>inputState(e.code || e.key.toLowerCase()));
  document.querySelectorAll('[data-input]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{
      if (!state.running || state.paused || state.loading || event.button!==0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      inputState(event.pointerId,button.dataset.input);
    });
    for (const type of ['pointercancel','lostpointercapture','pointerup']) {
      button.addEventListener(type,event=>inputState(event.pointerId));
    }
  });
}

function updateObjective() {
  const l=levels[state.levelIndex], practice=state.cheats.invincible;
  const label=(practice?'Practice · ':'')+(state.levelIndex+1)+' / '+CAMPAIGN_STAGE_LIMIT+' · '+l.name;
  const objective=state.player?.confusionTimer>0 ? 'Controls reversed' : state.bossActive ? l.boss.name : state.waveActive
    ? 'Wave '+(state.waveIndex+1)+' / '+REGULAR_WAVE_COUNT : state.stageClear
      ? 'Stage clear' : state.nextWaveToSpawn>=TOTAL_WAVE_COUNT ? 'Defeat the remaining foes' : 'Move right →';
  if (atDock('chapterName').textContent!==label) atDock('chapterName').textContent=label;
  if (atDock('objective').textContent!==objective) atDock('objective').textContent=objective;
}

// One field note for every original sculpt outside the playable crew.
// Stage membership and boss names come straight from the encounter data.
const fieldNotes = {
  daphodilus: 'Dives beneath the mud. Move away when the water starts to bubble.',
  'choking-blossom':'Grabs and holds a fighter at close range. Keep it at the end of your reach.',
  bayouBriar:'Throws seed bombs ahead of you. Change direction after the throw.',
  'mud-monster':'Splits into smaller bodies. Watch for slippery trails and finish each fragment.',
  hiredGun:'Fires a fan of three shots. Block or move above the spray.',
  quakes:'Sends a shockwave through the ground. Jump as the ring reaches your feet.',
  sidewinder:'Circles the crew and deals rapid hits up close. Step out of the barrage.',
  sweetykins:'Charges across the street and follows with a series of blows. Dodge across the lane.',
  riverDweller:'Pulls you into biting range. Block when the current catches you.',
  stingy:'Latches on and stings repeatedly. Jump or block to shake it off.',
  automatick:'Fires a fan of three shots. Look for a gap between them.',
  theSlais:'Lunges in a straight line. Sidestep and strike while she recovers.',
  tickles:'Swarm attacks come in rapid succession. Hold block until they stop.',
  vengefulGhost:'Phases through fighters. Save heavy strikes until it becomes solid.',
  chainedSpirit:'Chains a fighter to the spot. Guard against the follow-up.',
  curiousSpirit:'Its gaze steals power. Spend your special before the meter drains.',
  ladyWorthington:'Fires from across the room. Cross the lanes between volleys to close the distance.',
  lurkerInTheHalls:'Blinks behind you. Turn and strike when it reappears.',
  silentOne:'Darkens the edges of the room. Keep an eye on the ground near your feet.',
  bulwarkBernie:'Braces behind a golden shield. Wait for it to drop before spending a heavy hit.',
  mrNibbles:'A close-range bruiser with a long reach. Move out during the windup.',
  malice:'Hits harder as its health falls. Finish it before it can retaliate.',
  revulsion:'Pushes the crew away. Close the gap after the pulse passes.',
  disgust:'Spits a pool of slime. Stay off the stain to avoid damage and slowing.',
  arrogance:'Raises a shield that absorbs damage. Keep hitting to break it.',
  mirrorMaster:'Calls up shadow copies of your fighter. Hit the original while he emerges from the glass.',
  shapeshifter:'Steals the form and strength of an ally. Look for a violet tint on the copy.',
  tattooRat:'Scurries in short bursts. Time a quick strike as it closes in.',
  tattooSnake:'Spits venom that pools on the floor. Leave a clear path behind you.',
  tattooTiger:'Commits to a pounce. Move across its path to make it overshoot.',
  sentroid:'Fires down the red lane. Step out of the stripe or jump over the beam.',
  kingOfThieves:'Borrows power from living tattoos. Each beast you defeat weakens him.',
  lesserDemon:'Ignites the space around it. Back away while it burns.',
  skulkingDemon:'Steps through the shadows and attacks from behind. Guard your back.',
  succubus:'Steals health with a draining kiss. Keep your distance or interrupt her.',
  zombie:'Climbs back up once after defeat. Stay nearby to finish the job.',
  lodicrust:'Calls lesser demons through a portal. Walk against its pull to stay clear.',
  origamiCrane:'Fans out a volley of little paper blades. Avoid the spray.',
  origamiToad:'Leaps into a slam. Move clear of its landing and the shockwave.',
  origamiDragon:'Breathes fire at the orange wedge. Get behind it and avoid the burning ground.',
  origamiMaster:'Prefers to fight from a distance. Dodge the paper shots, then press in.',
  bambo:'A mechanical bruiser. Keep clear of the scythe during the windup.',
  telematron:'Blinks to a turquoise target. Leave the circle before it flashes.',
  tinkeringTom:'The last guardian of Gatorglass. Dodge the heavy swing and watch for incoming machines.',
  scarlettBrambleDrone:'Scarlett’s companion. Her special summons it or restores health to a surviving drone.'
};

function setupBoathouse(launch) {
  const grid=atDock('characterGrid'), detail=atDock('characterDetail');
  const holder=atDock('turntable'), still=atDock('heroStill'), flat=atDock('flatRig');
  const chapter=atDock('chapter'), encounters=atDock('encounters');
  const heroButtons=[], stages=levels.slice(0,CAMPAIGN_STAGE_LIMIT);
  let index=0, guide=false, group=[], foe=0, active, viewer, stopped=false, software=false;
  const missingModels=new Set();
  let name, previewToken=0;
  const select=(el,on)=>el.setAttribute('aria-pressed',String(on));
  const pretty=id=>({daphodilus:'Delving Daphodilus',scarlettBrambleDrone:'Bramble Drone',
    'choking-blossom':'Choking Blossom',lurkerInTheHalls:'Lurker in the Halls'}[id] ||
    id.replace(/[A-Z]/g,c=>' '+c).replace(/^./,c=>c.toUpperCase()));

  async function preview(id, motion='idle') {
    const token=++previewToken;
    const sheet=await BayouArt.preview(id);
    if (!sheet || token!==previewToken || stopped) return;
    const frames=sheet.poses[motion] || sheet.poses.idle;
    const brush=flat.getContext('2d');
    const start=performance.now(), span=Math.max(...frames.map(f=>Math.max(f[2],f[3])),sheet.unit);
    const size=430/span;
    const foot=256+sheet.unit*size*.5;
    function tick(now) {
      if (token!==previewToken || stopped) return;
      // RAF timestamps describe the start of the browser frame, which can
      // predate a decode that resolved during the same frame.
      const age=Math.max(0, now-start)*.016;
      const [sx,sy,w,h,ox,oy]=frames[Math.min(frames.length-1,Math.floor(age))];
      brush.clearRect(0,0,512,512);
      const anchor=Math.max(6-ox*size,Math.min(256,506-(ox+w)*size));
      brush.drawImage(sheet.image,sx,sy,w,h,anchor+ox*size,foot+oy*size,w*size,h*size);
      if (age<frames.length && motion!=='idle') requestAnimationFrame(tick);
      else if (motion!=='idle') setTimeout(()=>{ if (token===previewToken) preview(id); },160);
    }
    flat.hidden=false;
    still.hidden=true;
    tick(start);
  }
  function flatView(id, all=false) {
    if (all) software=true;
    else missingModels.add(id);
    if (stopped || id!==name) return;
    holder.style.removeProperty('--anchor');
    holder.classList.remove('three');
    holder.classList.add('flat');
    holder.removeAttribute('tabindex');
    holder.setAttribute('aria-label','Character portrait');
    atDock('rotateHint').textContent='Select a move to preview';
    if (guide) preview(active);
  }
  function display(id) {
    previewToken++;
    active=id;
    name=BayouArt.key(id);
    flat.hidden=true;
    holder.classList.remove('three');
    const useFlat=software || missingModels.has(name);
    holder.classList.toggle('flat',useFlat);
    still.hidden=guide;
    if (!guide) still.src='assets/art/'+name+'-hero.webp';
    if (useFlat) {
      viewer?.release();
      flatView(name);
    } else if (viewer) {
      holder.tabIndex=0;
      holder.setAttribute('aria-label','Drag or use left and right arrows to turn the model');
      atDock('rotateHint').textContent='Drag to turn';
      viewer.pick(name);
    }
  }
  function test(motion) {
    if (stopped) return;
    if (!viewer?.action(motion)) preview(active,motion);
  }
  function pick(which) {
    index=(which+characters.length)%characters.length;
    const c=characters[index];
    heroButtons.forEach((b,i)=>select(b,i===index));
    const stat=c.stats;
    detail.innerHTML=`
      <p class="role">${c.role}</p>
      <h2>${c.name}</h2>
      <div class="stat-line"><span><strong>${stat.durability}</strong> Health</span>
        <span><strong>${stat.speed.toFixed(1)}</strong> Speed</span>
        <span><strong>${stat.power.toFixed(2)}×</strong> Power</span></div>
      <div class="moves">
        <button data-motion="quick"><kbd>J</kbd><b>Quick</b><span>${c.moves.fast}</span></button>
        <button data-motion="heavy"><kbd>K</kbd><b>Heavy</b><span>${c.moves.power}</span></button>
        <button data-motion="special"><kbd>L</kbd><b>Lv. 3</b><span>${c.moves.special}</span></button>
      </div>`;
    display(c.id);
  }
  function inspect(i) {
    foe=(i+group.length)%group.length;
    const id=group[foe], l=stages[Number(chapter.value)];
    atDock('guideEntry').value=String(foe);
    const boss=l.boss.type===id;
    const label=boss ? l.boss.name : pretty(id);
    Array.from(encounters.children).forEach((el,j)=>select(el,j===foe));
    atDock('creatureInfo').innerHTML=`
      <p class="role">${boss?'Stage boss':id==='scarlettBrambleDrone'?'Companion':'Encounter'}</p>
      <h2>${label}</h2>
      <p>${fieldNotes[id]}</p>`;
    display(id);
  }
  function list() {
    const l=stages[Number(chapter.value)];
    group=BayouArt.roster(l);
    if (l.id==='swamp') group.splice(3,0,'scarlettBrambleDrone');
    encounters.replaceChildren(...group.map((id,j)=>{
      const b=document.createElement('button');
      b.textContent=l.boss.type===id?l.boss.name:pretty(id);
      b.onclick=()=>inspect(j);
      return b;
    }));
    atDock('guideEntry').replaceChildren(...Array.from(encounters.children,(b,j)=>new Option(b.textContent,j)));
    inspect(0);
  }
  function tab(next) {
    guide=next;
    select(atDock('rosterTab'),!guide);
    select(atDock('galleryTab'),guide);
    atDock('crew').hidden=guide;
    atDock('gallery').hidden=!guide;
    if (guide) list();
    else pick(index);
  }

  characters.forEach((c,i)=>{
    const b=document.createElement('button');
    b.className='portrait';
    b.innerHTML='<img src="'+c.portrait+'" alt="'+c.name+'" width="114" height="114">';
    b.onclick=()=>pick(i);
    b.title=c.name;
    heroButtons.push(b);
    grid.append(b);
  });
  chapter.replaceChildren(...stages.map((l,i)=>new Option((i+1)+' · '+l.name,i)));
  chapter.onchange=list;
  atDock('guideEntry').onchange=e=>inspect(Number(e.target.value));
  atDock('rosterTab').onclick=atDock('returnToCrew').onclick=()=>tab(false);
  atDock('galleryTab').onclick=()=>tab(true);
  atDock('turnLeft').onclick=()=>viewer?.turn(-1);
  atDock('turnRight').onclick=()=>viewer?.turn(1);
  const start=atDock('startBtn'), resume=atDock('continueBtn'), restart=atDock('restartPrompt');
  const startLabel=start.innerHTML;
  function showCrew() {
    resume.hidden=!checkpoint;
    start.className=checkpoint?'btn':'cta';
    if (checkpoint) {
      index=characters.findIndex(c=>c.id===checkpoint.leader.id);
      start.textContent='New run';
      resume.innerHTML='Continue · '+(checkpoint.stage+1)+'<small>'+characters[index].name+'</small>';
      resume.title='Continue at '+stages[checkpoint.stage].name;
    } else start.innerHTML=startLabel;
    tab(false);
  }
  resume.onclick=()=>{
    if (checkpoint) launch(characters.find(c=>c.id===checkpoint.leader.id),checkpoint);
  };
  start.onclick=()=>{
    if (!checkpoint) return launch(characters[index]);
    const saved=characters.find(c=>c.id===checkpoint.leader.id);
    atDock('restartDetails').textContent='Starting over as '+characters[index].name+
      ' will erase '+saved.name+'’s stage '+(checkpoint.stage+1)+' save and '+Math.floor(checkpoint.score)+' points.';
    restart.showModal();
    atDock('keepRun').focus();
  };
  atDock('keepRun').onclick=()=>restart.close();
  atDock('replaceRun').onclick=()=>{
    restart.close();
    launch(characters[index]);
  };
  atDock('startOverlay').addEventListener('click',e=>{
    const b=e.target.closest('[data-motion]');
    if (b) test(b.dataset.motion);
  });
  showCrew();
  import('./showcase.js').then(({showcase})=>{
    viewer=showcase(holder,flatView);
    if (!stopped) viewer.pick(name);
  }).catch(()=>flatView(name,true));
  return {
    moveSelection(step){ if (guide) inspect(foe+step); else pick(index+step); },
    confirmSelection(){
      if (guide) return;
      if (checkpoint?.leader.id===characters[index].id) resume.click();
      else start.click();
    },
    release(){ stopped=true; viewer?.release(); },
    show(){ stopped=false; showCrew(); },
    turn(step){viewer?.turn(step);}
  };
}
