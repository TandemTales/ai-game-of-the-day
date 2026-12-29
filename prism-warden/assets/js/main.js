/* Lead-owned browser integration; simulation is fixed-step and DOM-free. */
(() => {
'use strict';
const $ = id => document.getElementById(id), canvas=$('scene'), ctx=canvas.getContext('2d',{alpha:false});
let state=PW.create(), width=1,height=1,dpr=1,last=0,acc=0,paused=false,lastStatus='';
const resetPads=[], keys=new Set(), input={mx:0,my:0,ax:1,ay:0,reflect:false,slash:false,dash:false,place:false,burst:false,polarity:false};
let mouse=null,mouseMirror=false,touchMove={x:0,y:0},touchMirror=false,touchAimed=false;
let sound=false, savedCampaign=null, saveFailed=false, savedRegion='', repaint=true;
try { savedCampaign=PW.Save.read(localStorage); } catch {}
function saveCampaign(){try{saveFailed=!PW.Save.write(state,localStorage);}catch{saveFailed=true;}savedRegion=state.regionId;updateSaveStatus();}
function updateSaveStatus(){const el=$('saveStatus');el.textContent=saveFailed?'Saving is unavailable in this browser. Keep this tab open to retain progress.':(state.status==='cleared'||state.status==='won')?'Beacon secured on this device.':savedCampaign?'Saved voyage ready. Unfinished regions resume at their starting checkpoint.':'Progress saves at region boundaries on this device.';}
function equipmentPanel(mode){const choices=mode==='cleared'&&PW.equipmentChoices?PW.equipmentChoices(state):[];const group=$('equipmentChoices'),options=$('equipmentOptions');group.hidden=!choices.length;options.replaceChildren();const selected=(state.equipment||{})[state.regionId];for(const choice of choices){const button=document.createElement('button');button.type='button';button.dataset.equipment=choice.id;button.setAttribute('aria-pressed',String(selected===choice.id));button.disabled=!!selected;const name=document.createElement('strong'),description=document.createElement('span');name.textContent=choice.name;description.textContent=choice.description;button.append(name,description);button.onclick=()=>{if(PW.chooseEquipment(state,choice.id)){saveCampaign();showPanel('cleared');}};options.appendChild(button);}$('begin').disabled=choices.length>0&&!selected;}


function restorationPanel(mode){
 const choices=mode==='cleared'&&PW.restorationChoices?PW.restorationChoices(state):[];
 const group=$('restorationChoices'),options=$('restorationOptions');group.hidden=!choices.length;options.replaceChildren();
 const selected=state.flags['restoration-choice'];
 for(const choice of choices){const button=document.createElement('button');button.type='button';button.dataset.restoration=choice.id;button.setAttribute('aria-pressed',String(selected===choice.id));button.disabled=!!selected;
 const name=document.createElement('strong'),description=document.createElement('span');name.textContent=choice.name;description.textContent=choice.description;button.append(name,description);
 button.onclick=()=>{if(PW.chooseRestoration(state,choice.id)){saveCampaign();showPanel('cleared');}};options.appendChild(button);}
 if(choices.length&&!selected)$('begin').disabled=true;
}
function restorationEnding(){return state.flags['restoration-choice']==='channels'?'The light remains in the crossings. Ferries return along the paths Sera made permanent.':state.flags['restoration-choice']==='beacons'?'The focused beacons stay bright. Ilex guides the returning fleet while Nacre tends their living light.':'';}

const isTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',isTouch);
Object.defineProperty(PW,'game',{get:()=>state});
function mountRouteStrip(){const strip=$('routeStrip');if(!strip||!Array.isArray(PW.REGIONS))return;strip.replaceChildren();PW.REGIONS.forEach((region,index)=>{if(index){const arrow=document.createElement('span');arrow.className='routeArrow';arrow.textContent='→';strip.appendChild(arrow);}const stop=document.createElement('span');if(region.id===(state.regionId||'tidal-abbey')){stop.className='current';stop.setAttribute('aria-current','step');}stop.textContent=String(region.number).padStart(2,'0')+' '+region.name;strip.appendChild(stop);});}
function soundReady(){if(sound)PW.Audio.enable(true);}
function setSound(on) {
  sound=on;
  for(const id of ['sound','title-sound','portSound']) {
    const button=$(id);
    if(id!=='sound')button.textContent=on?'Sound on':'Sound off';
    button.setAttribute('aria-pressed',String(on));
    button.setAttribute('aria-label',on?'Mute sound':'Enable sound');
  }
  PW.Audio.enable(sound&&!paused);
  if(sound&&!paused)PW.Audio.cue('ui');
}
$('sound').onclick=$('portSound').onclick=()=>setSound(!sound);
function syncView() {
  const closer=PW.view(state,width,height).close;
  $('zoom').setAttribute('aria-pressed',String(closer));
  $('zoom').setAttribute('aria-label',closer?'View whole room':'Follow Sera');
  $('zoom').title=(closer?'View whole room':'Follow Sera')+' (V)';
}
function zoom() {
  PW.follow=!PW.view(state,width,height).close;
  mouse=null;
  syncView();
}
$('zoom').onclick=zoom;
function clearInput(){
  resetPads.forEach(reset=>reset());
  keys.clear();mouseMirror=touchMirror=touchAimed=false;mouse=null;
  touchMove={x:0,y:0};
  input.mx=input.my=0;
  input.ax=state.player.aimX;input.ay=state.player.aimY;
  input.reflect=input.slash=input.dash=input.place=input.burst=input.polarity=false;
  $('moveKnob').style.transform=$('aimKnob').style.transform='';
}
// Only the room surface scales. The HUD stays at display resolution and
// screenToWorld() keeps using the canvas bounds in CSS pixels.
const detail={factor:1,frames:0,total:0,fast:0,hold:0};
function pace(dt) {
  if(detail.hold>0){detail.hold-=dt;return;}
  detail.frames++;
  detail.total+=Math.min(dt,.085);
  if(detail.frames<14||detail.total<.8)return;
  const mean=detail.total/detail.frames;
  detail.frames=detail.total=0;
  const previous=detail.factor;
  const pixels=canvas.width*canvas.height;
  // Wait for sustained load. A shader compilation or a single room
  // transition should not reduce detail for the rest of the run.
  if(mean>.035&&pixels>2200000){
    detail.fast=0;
    detail.factor=Math.max(.5,previous*Math.max(Math.sqrt(1950000/pixels),Math.min(.85,Math.sqrt(.026/mean))));
  } else if(mean<.018){
    if(++detail.fast>=10){
      detail.factor=Math.min(1,previous*1.13);
      detail.fast=0;
    }
  } else detail.fast=0;
  if(detail.factor!==previous){
    detail.hold=1.2;
    resize();
  }
}
function resize(){
  const r=canvas.getBoundingClientRect();
  if(Math.abs(r.width-width)>.1*width){
    Object.assign(detail,{factor:1,frames:0,total:0,fast:0,hold:.55});
  }
  const density=detail.factor*Math.min(devicePixelRatio||1,2,4096/Math.max(1,r.width),4096/Math.max(1,r.height));
  if(Math.abs(width-r.width)<.01&&Math.abs(height-r.height)<.01&&dpr===density&&canvas.width!==300)return;
  repaint=true;
  const oldLayout=resize.sideLayout;
  width=Math.max(1,r.width);height=Math.max(1,r.height);
  resize.sideLayout=matchMedia('(max-height:480px) and (min-aspect-ratio:10/9)').matches;
  if(oldLayout!==resize.sideLayout)PW.follow=undefined;
  dpr=density;
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  // Cooldowns and boss gauges may change the arena height while a player
  // is still holding the mirror. Leave their pointer capture intact.
  syncView();
}
new ResizeObserver(resize).observe($('arena'));
window.addEventListener('resize',resize);
const PANEL={
ready:{kicker:"A KEEPER'S FIRST LIGHT",title:'The sea took the sun.<br>Bring it back.',text:()=>'Ilex is trapped beyond the abbey gate. Step into the gold beam, raise your mirror and aim north at the sun seal. Return the guardian’s fire to break its armor, then carry the light through the drowned abbey.',button:'Enter the abbey <span>→</span>'},
pause:{kicker:()=>region().name+' · Paused',title:()=>state.room?.name||'A moment of stillness',button:'Resume <span>→</span>'},
cleared:{kicker:()=>region().name.toUpperCase()+' RESTORED',title:()=>'The '+region().name+'<br>burns again.',text:()=>regionDone()+' Score '+Math.floor(state.score)+'. '+discoveries()+' Your health and discoveries carry over.',button:()=>'Continue to '+nextRegionName()+' <span>→</span>'},
won:{kicker:()=>region().number===5?'THE CHANNELS ARE SAFE':region().name.toUpperCase()+' RESTORED',title:()=>region().number===5?'A keeper’s dawn.':'Every built beacon burns.',text:()=>region().number===5?('Ilex and Nacre escape the eclipse engine. '+restorationEnding()+' '+(state.flags['pickup:keeper-archive']?'Nacre’s archive record guides the final light into a steady channel.':'The keepers turn the fifth lens toward a gentler dawn.')+' Final score '+Math.floor(state.score).toLocaleString('en-US')+'.'):regionDone()+' Score '+Math.floor(state.score)+'. '+discoveries()+' Regions beyond the '+region().name+' are still being built.',button:()=>region().number===5?'Begin a new voyage <span>↻</span>':'Play again <span>↻</span>'},
lost:{kicker:'THE LIGHT FALTERED',title:'Rise with the tide.',text:()=>lossAdvice()+' Score '+Math.floor(state.score)+'. Retry starts this room again at full health. Restart Region rolls back this region’s score and discoveries.',button:'Retry room <span>↻</span>'}};
const LOSS={
  escort:'Ilex fell in the crossfire. Stand between her and the turrets and return their shots.',
  water:'The water dragged you under. Watch the tide and move between dry stones before it rises.',
  lob:'A seed burst at your feet. Leave the landing ring, then circle behind the mortar to strike.',
  charge:'The Root Hart ran you down. Bait it toward a timber dam and sidestep once it locks on.',
  ring:'A shockwave caught you. Dodge through the ring or keep your distance.',
  contact:'You were caught at close range. Dodge past the attack, then strike when the armor opens.',
  glass:'Both molten and frozen glass can hurt you. Avoid the striped surfaces marked with a warning sign.',
  void:'You fell into a star gulf. Cross only on a lit path. Refill at a light well before you set out.',
  shot:'Face incoming shots with Mirror. A returned shot can expose armor for your sword.'
};
function lossAdvice(){if(state.escort&&state.escort.hp<=0)return state.escort.name==='Cooling Cart'?'The cooling cart broke down. Stand between the turrets and the cart. Return their shots to jam them.':LOSS.escort;return LOSS[state.lastHurt]||LOSS.shot;}
function region(){return (PW.regionById&&PW.regionById(state.regionId||'tidal-abbey'))||{id:'tidal-abbey',number:1,name:'Tidal Abbey'};}
function nextRegionName(){const n=state.next&&state.next.room&&PW.ROOMS&&PW.ROOMS[state.next.room],r=n&&PW.regionById&&PW.regionById(n.region);return r?r.name:'the next region';}
function regionDone(){return {'tidal-abbey':'The Bell Diver sinks and the abbey beacon answers across the water.','verdant-aqueduct':'The Root Hart falls and the aqueduct runs clear to the sea.'}[region().id]||({'glass-kiln':'The Glass Weaver falls. Ilex traces a signal to the Night Observatory.','night-observatory':'The Star Twins fall silent. Ilex locates Nacre beneath the Drowned Crown.'}[region().id]||'The beacon answers.');}
function discoveries(){
  const list=region().discoveries.filter(d=>!d.required&&!d.bonus);
  const found=list.filter(d=>state.flags[d.flag]).length;
  const miss=list.find(d=>!state.flags[d.flag]&&d.hint);
  return found+' of '+list.length+' '+region().name+' discoveries found.'+
    (miss?' '+miss.hint.charAt(0).toUpperCase()+miss.hint.slice(1)+'.':'');
}
function logbook(mode) {
  const log=$('logbook'), complete=mode==='won';
  log.open=false;
  log.hidden=!complete&&mode!=='pause'&&mode!=='cleared';
  if(log.hidden)return;
  const flags=state.flags, list=PW.DISCOVERY_CONTRACT;
  const earned=list.filter(item=>flags[item.flag]).length;
  $('findCount').textContent=earned+' / '+list.length+' discoveries';
  const body=$('findLog');
  body.replaceChildren();
  for(const region of PW.REGIONS) {
    if(!complete&&region.number>PW.regionById(state.regionId).number)break;
    const header=document.createElement('h2');
    header.textContent=region.name;
    body.append(header);
    for(const d of region.discoveries.filter(d=>!d.required)) {
      const entry=list.find(item=>item.flag===d.flag);
      const found=!!flags[d.flag];
      const row=document.createElement('p');
      row.className=found?'collected':'missing';
      const name=document.createElement('strong');
      name.textContent=found||complete ? (entry?entry.label:d.label) : d.bonus?'Hidden bonus':'Undiscovered';
      row.append(name);
      if(found||complete) {
        const hint=found?(entry?entry.effect:'One extra heart for the rest of the voyage.'):d.hint.charAt(0).toUpperCase()+d.hint.slice(1)+'.';
        row.append(document.createTextNode(hint));
      }
      body.append(row);
    }
  }
}
function equippedAdvice(){
  const catalog=PW.equipmentCatalog();
  return Object.entries(state.equipment||{}).map(([stage,id])=>
    (catalog[stage]||[]).find(choice=>choice.id===id)).filter(Boolean);
}
function loadout() {
  const details=$('panelText');
  const commands=document.createElement('span');
  commands.className='controls-copy';
  const help=[];
  if(isTouch) {
    help.push('Drag Move to walk. Hold and drag Mirror to block or return fire. Tap Slash to strike or turn a mirror.');
  } else {
    help.push('Move with WASD and aim with the mouse. Hold Shift or the right button to reflect. Click or press J to strike or turn a mirror. Dodge with Space. Shift and the arrows aim without a mouse.');
  }
  if(state.player?.prism)help.push((isTouch?'Prism':'Q')+' places the prism ahead or lifts one nearby. A red cross marks blocked ground.');
  if(state.flags['stored-light'])help.push((isTouch?'Burst':'R')+' spends stored light to reveal star paths or expose shades. Refill at a well or catch a beam with Mirror.');
  if(state.flags['polarity-unlocked'])help.push((isTouch?'The Mirror control at the top':'F')+' switches mirror polarity to match a lens.');
  help.push((isTouch?'Tap the magnifier':'Press V')+' to switch between Sera and the full room.');
  for(const hint of help) {
    const row=document.createElement('span');
    row.textContent=hint;
    commands.append(row);
  }
  details.replaceChildren(commands);
  const gear=document.createElement('span');
  gear.className='loadout';
  for(const choice of equippedAdvice()) {
    const row=document.createElement('span');
    row.dataset.equipment=choice.id;
    const title=document.createElement('strong');
    title.textContent=choice.name;
    row.append(title,document.createTextNode(choice.description));
    gear.append(row);
  }
  if(gear.childElementCount)details.append(gear);
  $('roomGoal').textContent=state.objective||'';
  const hint=roomHint();
  $('roomHint').textContent=state.regionId==='drowned-crown'&&state.flags['restoration-choice']==='channels'&&state.starPaths?.some(p=>!p.alignTo)?
    'The restored channels keep this crossing open. Follow the lit path.':hint;
  const msg=state.message;
  $('roomNotice').textContent=msg&&msg!==hint&&msg!==state.room?.intro?msg:'';
}
function roomLabel(){const r=state.room||{};return (r.name||'The Silent Courtyard').toUpperCase();}
const val=v=>typeof v==='function'?v():v;
function showPanel(mode){
  repaint=true;
  const cfg=PANEL[mode],ready=mode==='ready',pause=mode==='pause',lost=mode==='lost';
  const overlay=$('overlay');
  const panel=overlay.querySelector('.panel');
  const scrolled=mode==='cleared'&&overlay.dataset.mode==='cleared'&&!overlay.hidden;
  const scroll=scrolled?panel.scrollTop:0;
  overlay.hidden=false;
  $('briefing').hidden=!ready;
  $('roomGuide').hidden=!pause;
  $('dawn').hidden=mode!=='won'||region().number!==5;
  $('restart').hidden=!(pause||lost);
  $('port').hidden=ready;
  $('portSound').hidden=!pause;
  $('restart').textContent='Restart '+region().name;
  $('scoreForm').hidden=ready||pause;
  document.querySelector('.resultLink').hidden=ready||pause;
  $('panelKicker').textContent=val(cfg.kicker);
  $('panelTitle').innerHTML=val(cfg.title);
  if(pause)loadout();
  else $('panelText').textContent=cfg.text();
  $('begin').innerHTML=val(cfg.button);
  $('newVoyage').hidden=!(ready&&savedCampaign);
  if(ready&&savedCampaign){
    const status=savedCampaign.status;
    $('panelText').textContent=status==='won'?'Both keepers reached safety. Open your saved ending or begin a new voyage.':
      status==='cleared'?'This beacon is secured. Continue from your equipment choice.':
      'Continue from this region’s checkpoint with your secured score, discoveries and equipment.';
    $('begin').textContent=status==='won'?'View saved ending':'Continue saved voyage';
    $('briefing').hidden=true;
  }
  equipmentPanel(mode);
  restorationPanel(mode);
  updateSaveStatus();
  $('scopeNote').textContent=scopeNote();
  mountRouteStrip();
  logbook(mode);
  PW.Sculpt.show(mode,savedCampaign);
  panel.scrollTop=scroll;
  const active=panel.querySelector('fieldset:not([hidden]) button:not(:disabled)')||$('begin');
  active.focus({preventScroll:true});
  if(scrolled)active.scrollIntoView({block:'nearest'});
}
function scopeNote(){return 'Five beacons. One coast to restore.';}
function start(mode){
  resetScoreForm();
  if(mode===true)mode='retry';
  if(mode==='saved'&&savedCampaign){state=savedCampaign;savedCampaign=null;paused=false;acc=0;clearInput();lastStatus=state.status;savedRegion=state.regionId;if(['cleared','won'].includes(state.status)){showPanel(state.status);return;}state.status='playing';}
  else if(mode==='retry'&&PW.retryRoom&&state.status==='lost')PW.retryRoom(state);
  else if(mode==='continue'&&PW.continueRegion&&state.status==='cleared'){if(PW.equipmentChoices&&PW.equipmentChoices(state).length&&!(state.equipment||{})[state.regionId])return;if(state.regionId==='night-observatory'&&!state.flags['restoration-choice'])return;PW.continueRegion(state);}
  else if(mode==='region'&&PW.restartRegion)PW.restartRegion(state);
  else {state=PW.create();savedCampaign=null;}
  state.status='playing';paused=false;lastStatus='playing';acc=0;clearInput();saveCampaign();$('overlay').hidden=true;PW.Sculpt.leave();canvas.focus({preventScroll:true});if(sound){PW.Audio.enable(true);PW.Audio.cue('begin');}
}
PW.start=start;
function pause(){
  if(state.status!=='playing'||paused)return;
  paused=true;
  clearInput();
  if(sound)PW.Audio.enable(false);
  showPanel('pause');
}
function resume(){
  paused=false;
  acc=0;
  clearInput();
  $('overlay').hidden=true;
  PW.Sculpt.leave();
  canvas.focus({preventScroll:true});
  soundReady();
}
$('begin').onclick=()=>paused?resume():start(state.status==='lost'?'retry':state.status==='cleared'?'continue':savedCampaign?'saved':'new');$('newVoyage').onclick=()=>start('new');$('restart').onclick=()=>start('region');$('pause').onclick=()=>paused?resume():pause();
window.addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    pause();
    if(sound)PW.Audio.enable(false);
  } else {
    repaint=true;
    if(!paused)soundReady();
  }
});
$('advice').onclick=pause;
$('port').onclick=()=>{
  resetScoreForm();
  // Resuming uses the game's region checkpoint. A browser that declined
  // storage retains the live run in memory until this tab closes.
  let entry;
  try{entry=PW.Save.read(localStorage);}catch{}
  if(paused||state.status==='won'||state.status==='cleared')savedCampaign=entry||state;
  else savedCampaign=entry;
  paused=false;
  acc=0;
  clearInput();
  state=PW.create();
  soundReady();
  showPanel('ready');
};
window.addEventListener('keydown',e=>{
  if(e.target instanceof HTMLInputElement||e.ctrlKey||e.metaKey||e.altKey)return;
  if(state.status==='ready'){
    if(e.key==='Escape'&&!$('briefing').hidden)$('guideToggle').click();
    return;
  }
  if(e.key==='Escape'){
    if(!e.repeat)(paused?resume:pause)();
    return;
  }
  if(state.status!=='playing'||paused)return;
  if(e.key===' '&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return;
  const key=e.key.toLowerCase();
  if(!['arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','v','j','q','r','f','w','a','s','d'].includes(key))return;
  e.preventDefault();
  keys.add(key);
  if(key.startsWith('arrow'))mouse=null;
  if(e.repeat)return;
  const press={' ':'dash',j:'slash',q:'place',r:'burst',f:'polarity'}[key];
  if(press)input[press]=true;
  if(key==='v')zoom();
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
canvas.addEventListener('contextmenu',e=>e.preventDefault());
function pointTo(x,y) {
  const w=PW.screenToWorld(state,width,height,x,y);
  const dx=w.x-state.player.x,dy=w.y-state.player.y,len=Math.hypot(dx,dy);
  if(len>1){input.ax=dx/len;input.ay=dy/len;}
}
function mouseAt(e) {
  const r=canvas.getBoundingClientRect();
  mouse={x:e.clientX-r.left,y:e.clientY-r.top};
}
canvas.addEventListener('pointermove',e=>{
  const captured=canvas.hasPointerCapture(e.pointerId);
  if(e.pointerType==='mouse'||captured)mouseAt(e);
  // Once a mouse button is down, further button transitions arrive as
  // pointermove. Preserve the held mirror while a second press throws a blade.
  if(captured&&e.pointerType==='mouse'&&!paused&&state.status==='playing'){
    mouseMirror=!!(e.buttons&2);
    if(e.button===0&&(e.buttons&1))input.slash=true;
  }
});
canvas.addEventListener('pointerdown',e=>{
  if(paused||state.status!=='playing'||(e.pointerType==='mouse'&&e.button!==0&&e.button!==2))return;
  e.preventDefault();
  canvas.focus({preventScroll:true});
  mouseAt(e);
  if(e.pointerType==='touch')touchAimed=true;
  if(e.button===2||e.pointerType!=='mouse')mouseMirror=true;
  else if(e.button===0)input.slash=true;
  canvas.setPointerCapture(e.pointerId);
  soundReady();
});
function release(e){
  mouseMirror=false;
  if(e.pointerType!=='mouse')mouse=null;
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,release);

function pad(id,knob,move) {
  const el=$(id);
  let pointer=null,origin;
  function reset() {
    const id=pointer;
    pointer=null;
    if(id!==null&&el.hasPointerCapture(id))el.releasePointerCapture(id);
    $(knob).style.transform='';
    el.classList.remove('pressed');
    if(move)touchMove={x:0,y:0};
    else touchMirror=false;
  }
  resetPads.push(reset);
  function update(e) {
    if(pointer!==e.pointerId)return;
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y,len=Math.hypot(dx,dy),max=28;
    $(knob).style.transform='translate('+dx/(len||1)*Math.min(len,max)+'px,'+dy/(len||1)*Math.min(len,max)+'px)';
    if(move)touchMove={x:len>5?dx/Math.max(max,len):0,y:len>5?dy/Math.max(max,len):0};
    else if(len>5){input.ax=dx/len;input.ay=dy/len;touchAimed=true;}
  }
  el.addEventListener('pointerdown',e=>{
    if(paused||state.status!=='playing'||pointer!==null)return;
    e.preventDefault();pointer=e.pointerId;
    const r=el.getBoundingClientRect();
    const centre={x:r.x+r.width/2,y:r.y+r.height/2};
    origin=Math.hypot(e.clientX-centre.x,e.clientY-centre.y)>r.width*.3?centre:{x:e.clientX,y:e.clientY};
    el.classList.add('pressed');
    el.setPointerCapture(pointer);mouse=null;
    if(!move)touchMirror=true;
    else if(!touchMirror)touchAimed=false;
    soundReady();update(e);
  });
  el.addEventListener('pointermove',update);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,e=>{if(pointer===e.pointerId)reset();});
}
pad('movePad','moveKnob',true);
pad('mirrorPad','aimKnob',false);
for(const [id,key]of[['slash','slash'],['dash','dash'],['prism','place'],['burst','burst'],['polarity','polarity']]) {
  function press(e) {
    if(paused||state.status!=='playing'||$(id).disabled)return;
    e.preventDefault();
    input[key]=true;
    soundReady();
  }
  $(id).addEventListener('pointerdown',press);
  $(id).addEventListener('click',e=>{if(!e.detail)press(e);});
}

function readAim() {
  const held=key=>keys.has(key)?1:0;
  const dx=held('d')-held('a'),dy=held('s')-held('w');
  const ax=held('arrowright')-held('arrowleft'),ay=held('arrowdown')-held('arrowup');
  input.reflect=touchMirror||mouseMirror||keys.has('shift')||keys.has('e');
  // Unmodified arrows still move. With WASD or Shift they aim independently.
  const arrowWalk=!input.reflect&&!dx&&!dy;
  input.mx=touchMove.x+dx+(arrowWalk?ax:0);
  input.my=touchMove.y+dy+(arrowWalk?ay:0);
  input.steady=touchMirror?touchAimed:!!(ax||ay);
  if(touchMirror)return;
  if(ax||ay){input.ax=ax;input.ay=ay;}
  else if(mouse)pointTo(mouse.x,mouse.y);
  else if(!input.reflect&&(!touchAimed||dx||dy)&&(input.mx||input.my)){input.ax=input.mx;input.ay=input.my;}
}
let scoreVersion=0;
function resetScoreForm() {
  scoreVersion++;
  $('scoreStatus').textContent='';
  $('scoreForm').querySelector('button').disabled=false;
}
$('scoreForm').onsubmit=async e=>{
  e.preventDefault();
  const button=e.target.querySelector('button');
  if(button.disabled||!['won','lost','cleared'].includes(state.status))return;
  const score=Math.max(0,Math.floor(state.score)),version=scoreVersion;
  const name=$('callsign').value.trim().slice(0,20)||'Sera';
  button.disabled=true;
  $('scoreStatus').textContent='Posting…';
  try{
    const rank=await fetch('/api/leaderboard/rank?gameId=prism-warden&score='+score);
    if(!rank.ok)throw Error('rank');
    await rank.json();
    if(version!==scoreVersion)return;
    const response=await fetch('/api/leaderboard/submit',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({gameId:'prism-warden',score,name})});
    if(!response.ok)throw Error('submit');
    const data=await response.json();
    if(version===scoreVersion)$('scoreStatus').textContent=data.rank?'Posted · Rank #'+data.rank:'Score posted.';
  }catch{
    if(version!==scoreVersion)return;
    $('scoreStatus').textContent='Leaderboard unavailable. Your score is still here.';
    button.disabled=false;
  }
};
function setText(id,v){const el=$(id);if(el.textContent!==v)el.textContent=v;}function setHTML(id,v){const el=$(id);if(el.dataset.v!==v){el.dataset.v=v;el.innerHTML=v;}}
function updateMeters(p){
  const tide=state.tide,cycle=state.thermal;
  $('tideState').hidden=!tide?.active;
  if(tide?.active) {
    const urgent=tide.warning>0;
    $('tideState').className=urgent?'warm':'cool';
    setText('tideState',(urgent?(tide.high?'Ebbing':'Rising'):(tide.high?'High tide':'Low tide'))+' · '+Math.max(0,tide.next).toFixed(1)+'s');
  }
  const thermal=cycle?.flipIn>0&&(state.regionId==='glass-kiln'||state.roomId==='galleries')&&state.roomId!=='quench';
  $('thermalState').hidden=!thermal;
  if(thermal){
    $('thermalState').className=cycle.hot?'warm':'cool';
    setText('thermalState',(cycle.hot?'Heat':'Frost')+' · flips in '+cycle.flipIn.toFixed(1)+'s');
  }
  const bossNames={hart:'Root Hart',diver:'Bell Diver',crown:'Eclipse Keeper'};
  const boss=state.enemies.find(e=>bossNames[e.type]&&e.hp>0&&e.phase!=='dormant');
  const bar=$('boss');
  bar.hidden=!boss;
  if(boss){
    const label=bossNames[boss.type];
    if(bar.firstElementChild.textContent!==label)bar.firstElementChild.textContent=label;
    bar.classList.toggle('open',boss.exposed>0);
    bar.querySelector('em').style.width=(boss.hp/boss.maxHp*100)+'%';
    bar.setAttribute('aria-label',label+' '+boss.hp+' / '+boss.maxHp);
  }
  const hasLight=!!state.flags['stored-light'];
  document.body.classList.toggle('has-light',hasLight);
  $('burst').disabled=!hasLight||p.lightCharge<1;
  setText('burst',p.lightCharge>=1?'Burst':'Light '+Math.floor((p.lightCharge||0)*100)+'%');
  setText('lightState',hasLight?(state.burstTime>0?'Path · '+state.burstTime.toFixed(1)+'s':p.lightCharge>=1?'Burst ready':'Light '+Math.floor((p.lightCharge||0)*100)+'%'):'');
  document.body.classList.toggle('has-prism',!!p.prism);
  const plan=PW.prismGuide(state);
  const placed=plan?.placed.length||0,capacity=plan?.capacity||1;
  setText('prismState',p.prism?'Prism '+placed+'/'+capacity+' placed':'');
  const label=plan?.action==='Recall'||plan?.action==='Lift'?plan.action:'Prism';
  setText('prism',label+(capacity===2?' '+placed+'/2':''));
  $('prism').dataset.state=plan?.action||'';
  $('prism').setAttribute('aria-label',label==='Prism'?'Place or lift a prism':label+' prism');
  const returning=state.equipment?.['verdant-aqueduct']==='returning-blade';
  const anchor=state.equipment?.['verdant-aqueduct']==='heavy-strike';
  setText('slash',returning&&p.reflecting?(state.blade?'In flight':'Throw'):anchor?'Heavy':'Slash');
  $('dash').disabled=p.dashCooldown>0;
  $('slash').disabled=p.slashCooldown>0||!!(p.reflecting&&state.blade);
}
const fieldNotes={
  sluice:'Cross the shallows at low tide. Aim west from the island.',
  sanctuary:'Slash the lectern mirror. Rest inside the lit circle to heal.',
  shutters:'Walk beside Ilex. Face the turrets and return their shots.',
  'bell-tower':'Follow both rays from the prism. Slash the mirrors to turn them.',
  beacon:'Dodge through the shockwave. Return a bell, then strike.',
  spillway:'Cut through the northwest thorns. Keep moving on the sinking roots.',
  roots:'Point the prism east along the trench. Cut any thorns in the beam.',
  channels:'Follow the receding water. Slash the soft side of each mortar.',
  quay:'To keep the south route dry, light the sluice eye and pull the dam seal first.',
  ferry:'The prism holds the thorns back. Keep it in the gap to hold the grille open.',
  reservoir:'Stand in front of a timber dam. Dodge aside once the Hart locks on.',
  furnace:'Avoid striped glass, even when blue. Reflect a shot to open the Watch’s armor.',
  bridge:'Slash to turn the mirror. Dodge across when the stripes turn to arrows.',
  rail:'Stay between the cart and incoming fire. Return shots to jam the turrets.',
  foundry:'Slash to rotate the mirrors. Match the lock color if you turn a ray yourself.',
  weaver:'Reflect the bright center shard. Step in and slash the open core.',
  quench:'Cut a round with Glass Edge or reflect a shot into a turret to unlock the valve.',
  stars:'Burst at the west bank and follow the bend north. Refill on the island.',
  'obs-shutters':'Slash the mirrors to turn them. Each seal stays lit once charged.',
  shade:'Step across a vertical ray. Turn and strike as the shade follows you.',
  telescope:'Return a sniper shot before each crossing. Stay near Ilex on the bridge.',
  twins:'Release a burst on the link, slash a twin and refill at a light well.',
  'obs-chart':'Refill at the wells. Burst from the bank to reveal the bends.',
  'shade-vault':'Both seals need constant light. Walk through the gate to free the keeper.',
  descent:'Burst to reveal the crossing. The chart and keeper open an upper route.',
  galleries:'Rotate each mirror toward its seal. Wait for the matching shutter to lift.',
  circuit:'Follow the switchback at low tide. Shelter behind the rising stones.',
  archive:'Burst to cross the gulf. The record opens a refuge in the next room.',
  lighthouse:'Cross to the island. Turn the lighthouse east with a slash.',
  crown:'Face the cannon to return its shot into the Keeper. Slash the exposed shell.'
};
function fieldHint() {
  const {roomId:id,flags,player:p,beacon}=state;
  if(id==='cloister')return roomHint();
  if(flags['restoration-choice']==='channels'){
    if(id==='descent')return 'Your channels hold the bridge open. Cross and slash the mirror to turn it.';
    if(id==='archive')return 'Your bridge stays lit. Cross to the record and return by the same route.';
  }
  if(id==='crown'){
    const keeper=state.enemies.find(e=>e.type==='crown'&&e.hp>0);
    if(keeper?.exposed>0)return 'Close the distance and slash the open shell.';
    if(keeper?.stage===2)return 'Turn both circuit mirrors. Both beams must stay on as the floor shifts.';
    if(keeper?.stage===3)return p.lightCharge>=1?
      'Stay near the Keeper. Burst as the eclipse builds, then strike.':
      'Refill at a well so you can interrupt the eclipse with a burst.';
    if(!keeper&&!flags['nacre-freed'])return 'Walk into the open cage in the northeast corner to free Nacre.';
    if(!keeper&&!flags['ilex-evacuated'])return 'Meet Ilex in the southwest. Stay beside her to the east landing.';
  }
  if(beacon?.lit)return 'Walk into the lit beacon to secure your progress.';
  if(id==='spillway'&&p.prism)return p.prism==='placed'?
    'Slash to rotate the prism. Keep its beam on the seal as you cross.':
    'Stand beside the beam. Aim east and '+(isTouch?'tap Prism':'press Q')+' to place the prism in it.';
  if(id==='quay'&&flags.valve)return state.rescue?.freed?
    'Go east to the reservoir or south to search the ferry landing.':
    'Cross the skiff to the north. Keep moving until you reach the sandbar.';
  if(id==='ferry'&&flags.lens)return 'Dash across the long root for an extra heart or leave by the east pier.';
  if(id==='reservoir'&&flags.lens)return 'Focus the west beam on the Hart to stun it, then close in and slash.';
  if(id==='quench'&&flags['quench-release'])return flags['quench-valve']?
    'The turrets are quiet. The east spur leads to the bridge.':
    'Slash beside the valve wheel on the east wall to drain the gallery.';
  if(id==='stars'&&p.x>420)return flags['stars-crossed']?'The east lock is open.':
    'Use Burst and follow the path south. Slash the bell on the far bank.';
  if(id==='telescope'&&p.x>425)return 'Slash the telescope to point east. Return the east sniper’s next shot.';
  return fieldNotes[id]||roomHint();
}
function roomHint() {
  const room=state.room||{};
  if(state.roomId==='cloister'){
    const gate=state.receivers.find(r=>r.id==='gate');
    if(!gate?.active) {
      if(state.player?.reflecting&&state.beams.some(b=>b.kind==='reflected'))return isTouch?
        'Aim the mint beam at the gold sun. Keep it there until the ring fills.':
        'Aim the reflected beam at the north seal. Hold still until the ring fills.';
      return isTouch?'Walk into the beam. Drag Mirror toward the gold seal.':
        'Walk into the beam. Hold Shift and aim at the gold seal to the north.';
    }
    const sentinel=state.enemies.find(e=>e.type==='sentinel'&&e.hp>0);
    if(sentinel)return sentinel.exposed>0?'The armor is open. Get close and slash now.':
      'Face the Bell Sentinel with Mirror. Return a shot, then close in and slash.';
    if(!state.rescue?.freed)return 'Walk beside Ilex in the northeast corner to free her.';
    return 'Leave through the open east gate to reach the Sluice Court.';
  }
  return room.hint||room.intro||room.message||'Return incoming fire with the mirror. Slash when armor opens.';
}
function ui(){
  const p=state.player,rg=region(),room=state.room||{};
  $('polarity').hidden=!state.flags['polarity-unlocked'];
  const cold=state.flags.polarity==='cold';
  setText('polarity',(cold?'Cold':'Hot')+(isTouch?'':' · F'));
  $('polarity').dataset.mode=cold?'cold':'hot';
  $('polarity').setAttribute('aria-label','Mirror is '+(cold?'cold':'hot')+'. Switch to '+(cold?'hot':'cold')+'.');
  setText('health',p.hp+' / '+p.maxHp);
  $('hpbar').firstElementChild.style.width=100*Math.max(0,p.hp)/p.maxHp+'%';
  $('hud').classList.toggle('wounded',p.hp<=2);
  setText('score',String(Math.floor(state.score)).padStart(5,'0'));
  setText('dashState',p.dashCooldown>0?'Dodge '+p.dashCooldown.toFixed(1)+'s':'Dodge ready');
  const outcome={won:'The channels are safe',cleared:'Beacon lit',lost:'Sera has fallen'}[state.status];
  setText('objective',outcome||state.objective||'Restore the sun gate');
  setHTML('chapter','<span class="rname">'+rg.name+' · </span>'+(room.challenge||'Discovery'));
  setText('location',roomLabel());
  updateMeters(p);

  const notice=state.status==='playing'?state.message||'':'';
  const hint=fieldHint();
  const opening=room.intro&&notice.startsWith(room.intro);
  setText('message',opening?'':notice);
  setText('touchHint',hint);
}
function frame(t) {
  const elapsed=Math.min(.1,(t-(last||t))/1000);
  last=t;
  if(state.status==='ready'){
    PW.Sculpt.lobby(t);
    requestAnimationFrame(frame);
    return;
  }
  if(state.status==='playing'&&!paused){
    pace(elapsed);
    acc+=elapsed;
    while(acc>=1/60&&state.status==='playing'){
      readAim();
      PW.step(state,input,1/60);
      input.slash=input.dash=input.place=input.burst=input.polarity=false;
      acc-=1/60;
    }
    if(state.status!==lastStatus){
      lastStatus=state.status;
      clearInput();
      if(['won','cleared'].includes(state.status))saveCampaign();
      if(['won','lost','cleared'].includes(state.status))showPanel(state.status);
    }
  }
  if(state.regionId!==savedRegion&&state.status==='playing')saveCampaign();
  // Freeze the room behind its modal. A resize needs a fresh frame but
  // opening a book or spending time on a choice should cost no more draws.
  if(repaint||(state.status==='playing'&&!paused)){
    if(!paused)PW.Audio.update(state,elapsed);
    PW.draw(ctx,state,width,height,dpr);
    ui();
    repaint=false;
  }
  requestAnimationFrame(frame);
}
resize();mountRouteStrip();showPanel('ready');requestAnimationFrame(frame);
})();
