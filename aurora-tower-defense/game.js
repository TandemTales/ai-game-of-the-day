'use strict';

const $=id=>document.getElementById(id);
const canvas=$('game'),ctx=canvas.getContext('2d');
const game=$('match'),playfield=$('playfield'),toolbar=$('toolbar');
const soundToggleBtn=$('soundToggle');
const results=scoreEntry($('postScore'),'aurora-tower-defense',$('scores'));
const COLS=12,ROWS=8,WAVES_PER_LEVEL=10;
const regions=['Star Meadow','Copper Vale','Frost Lake'];
const backdrop=['meadow','maple','snow'];
const ink={basic:'#ffd46a',slow:'#7dffff',pierce:'#ff76d7'};
let tile=48,vertical=false,pixelRatio=1;
let speed=1,last=0,dt=0;
let selectedTower='basic',preview=null,keyboard=false;
const TAU=Math.PI*2;
const images={};
function load(key,file=key+'.webp'){
  if(images[key])return;
  const img=new Image();
  img.onload=()=>{images[key]=img;terrainKey='';if(!game.hidden)draw();};
  img.src='assets/'+file;
}
// Path definitions (grid points)
const MAPS = [
  // Level 1
  [ {x:0,y:2}, {x:11,y:2}, {x:11,y:5}, {x:1,y:5}, {x:1,y:7}, {x:11,y:7} ],
  // Level 2 - new longer layout for easier defense
  [ {x:0,y:3}, {x:4,y:3}, {x:4,y:1}, {x:8,y:1}, {x:8,y:6}, {x:2,y:6}, {x:2,y:7}, {x:11,y:7} ],
  // Level 3 - zigzag with mid-map detour
  [ {x:0,y:4}, {x:3,y:4}, {x:3,y:2}, {x:9,y:2}, {x:9,y:5}, {x:5,y:5}, {x:5,y:7}, {x:11,y:7} ]
];
let path = MAPS[0];
function chooseMap(level){
  path = MAPS[(level-1) % MAPS.length];
}

const SOUNDTRACK_FALLBACKS = [
  'assets/ATD_soundtrack001.mp3',
  'assets/ATD_soundtrack002.mp3',
  'assets/ATD_soundtrack003.mp3',
  'assets/ATD_soundtrack004.mp3',
].map(src => new URL(src, window.location.href).href);

function shuffleArray(arr){
  const copy = arr.slice();
  for(let i = copy.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const sfxManager = (() => {
  const BASE_PATH = 'assets/';
  const SFX_VOLUME = .57;
  const files = {
    enter: {
      bug: 'ATD_sfx_enemy_bug_enter.wav',
      runner: 'ATD_sfx_enemy_runner_enter.wav',
      armored: 'ATD_sfx_enemy_armored_enter.wav',
      brute: 'ATD_sfx_enemy_heavy_enter.wav',
    },
    death: {
      bug: 'ATD_sfx_enemy_bug_killed.wav',
      runner: 'ATD_sfx_enemy_runner_killed.wav',
      armored: 'ATD_sfx_enemy_bug_killed.wav',
      brute: 'ATD_sfx_enemy_heavy_killed.wav',
    },
    leak: 'ATD_sfx_damaged.wav',
  };
  let muted = false;

  function playFile(name){
    if(muted || !name) return;
    const audio = new Audio(BASE_PATH + name);
    audio.volume = SFX_VOLUME;
    audio.play().catch(()=>{});
  }

  return {
    playEnter(type){ playFile(files.enter[type] || null); },
    playDeath(type){ playFile(files.death[type] || null); },
    playLeak(){ playFile(files.leak); },
    setMuted(flag){ muted = !!flag; },
    isMuted(){ return muted; },
  };
})();

const soundtrackManager = (() => {
  const audio = new Audio();
  audio.loop = false;
  audio.preload = 'auto';
  audio.volume = 0.4;
  let tracks = SOUNDTRACK_FALLBACKS.slice();
  let queue = [];
  let lastTrack = null;
  let unlocked = false;

  let muted = false;
  let paused = false;

  function ensureQueue(){
    if(!tracks.length) return;
    if(queue.length === 0){
      queue = shuffleArray(tracks);
      if(queue.length > 1 && queue[0] === lastTrack){
        const first = queue.shift();
        queue.push(first);
      }
    }
  }

  function playNext(){
    if(!tracks.length) return;
    ensureQueue();
    const next = queue.shift();
    if(!next) return;
    lastTrack = next;
    audio.src = next;
    audio.currentTime = 0;
    if(!muted && !paused){
      audio.play().catch(()=>{});
    }
  }

  audio.addEventListener('ended', playNext);
  audio.addEventListener('error',()=>{
    tracks=tracks.filter(x=>x!==lastTrack);
    queue=[];
    playNext();
  });

  return {
    begin(){
      paused=false;
      if(unlocked){
        if(audio.paused && tracks.length && !muted && !paused){
          audio.play().catch(()=>{});
        }
        return;
      }
      unlocked = true;
      if(tracks.length){
        queue = [];
        playNext();
      }

    },
    pause(){ paused=true; audio.pause(); },
    resume(){ paused=false; if(unlocked && audio.paused && !muted && !paused){ audio.play().catch(()=>{}); } },
    setMuted(flag){
      muted = !!flag;
      audio.muted = muted;
      if(muted){
        audio.pause();
      } else if(unlocked && audio.paused && !paused){
        audio.play().catch(()=>{});
      }
    },
    isMuted(){ return muted; }
  };
})();

const SOUND_PREF_KEY = 'auroraTowerDefense.muted';
function loadSoundPref(){
  try {
    return localStorage.getItem(SOUND_PREF_KEY) === '1';
  } catch {
    return false;
  }
}

function saveSoundPref(value){
  try {
    if(value){
      localStorage.setItem(SOUND_PREF_KEY, '1');
    } else {
      localStorage.removeItem(SOUND_PREF_KEY);
    }
  } catch {}
}

function updateSoundToggleUI(isMuted){
  if(!soundToggleBtn) return;
  const muted = !!isMuted;
  soundToggleBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  soundToggleBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  const label = soundToggleBtn.querySelector('.sound-label');
  if(label){ label.textContent = muted ? 'Sound off' : 'Sound on'; }
}

let initialMuted = loadSoundPref();
soundtrackManager.setMuted(initialMuted);
sfxManager.setMuted(initialMuted);
updateSoundToggleUI(initialMuted);

if(soundToggleBtn){
  soundToggleBtn.addEventListener('click', ()=>{
    const next = !soundtrackManager.isMuted();
    soundtrackManager.setMuted(next);
    sfxManager.setMuted(next);
    saveSoundPref(next);
    updateSoundToggleUI(next);
  });
}

function lerp(a,b,t){ return a+(b-a)*t; }
function gridToPx(gx, gy){ return { x: gx*tile + tile/2, y: gy*tile + tile/2 }; }

// Game state
let running = false;
const state = {
  level: 1,
  coins: 85,
  lives: 20,
  wave: 1,
  time: 0,
  kills: 0,
  leaks: 0,
};

const towers = []; // {gx, gy, type, cd, lvl}
const bullets = []; // {x,y,vx,vy,spd, dmg, slow, slowDur, targetId, bonus}
let enemies = []; // {id, x,y, seg, t, spd, hp, maxHp, slow, slowTimer}
let nextEnemyId = 1;
let coreFlashTimer = 0;

const TOWER_CONF = {
  basic: { range: 2.6, rof: 0.8, dmg: 16, spd: 420, cost: 25 },
  slow:  { range: 2.2, rof: 1.2, dmg: 8,  spd: 380, slow: 0.55, slowDur: 1.4, cost: 35 },
  pierce:{ range: 2.4, rof: 0.6, dmg: 32, spd: 450, cost: 50, bonus: { armored: 24 } },
};

function towerStats(t){
  const base = TOWER_CONF[t.type];
  const lvl = t.lvl || 1;
  const dmg = base.dmg * (1 + 0.5*(lvl-1));
  const range = base.range * (1 + 0.15*(lvl-1));
  const rof = base.rof * (1 + 0.15*(lvl-1));
  return { ...base, dmg, range, rof };
}

const INITIAL_WAVE_SPEED = 50;
const WAVE_SPEED_INCREMENT = 3;
const MAX_WAVE_SPEED = 130;
const ENEMY_CONF={hp:36,hpInc:12};
const CORE_FLASH_DURATION = 0.35;

const ENEMY_TYPES={
  bug:{spdMul:1,hpMul:1},
  runner:{spdMul:1.8,hpMul:.6},
  brute:{spdMul:.6,hpMul:4},
  armored:{spdMul:.8,hpMul:2.2}
};
const notes={
  gate:['Portal','The swarm appears here and follows the arrows. The first wave waits until you build or send it yourself.'],
  core:['Core','Stop the swarm before it gets here. Even a heavy brute costs only one core point.'],
  basic:['Sun','A versatile first build. Hits chilled beetles for 35% more damage. Place it next to Frost at a bend.'],
  slow:['Frost','Chills a group for 1.4 seconds. Beetles move 45% slower and become vulnerable to Sun and Pierce.'],
  pierce:['Pierce','Deals 24 extra damage against armor. A hit on a chilled beetle splinters to a neighbor for 45%, 60% or 75% damage by tier.'],
  bug:['Scout','The first arrivals. Keep the trail under fire at more than one bend.'],
  runner:['Runner','Fast but fragile. A Frost tower at the entrance keeps a pack from outrunning your sentinels.'],
  brute:['Brute','The daisy hides a stone shell. Layer several upgraded towers along its route.'],
  armored:['Armored','Crystal armor soaks up ordinary fire. Pierce towers deal an extra 24 damage per hit.']
};
function chooseFigure(type){
  sculptures.inspect(type);
  for(const b of $('specimens').children)b.setAttribute('aria-pressed',String(b.dataset.id===type));
  $('figure').textContent=notes[type][0];
  $('description').textContent=notes[type][1];
  const tower=TOWER_CONF[type];
  const landmark=!tower&&!ENEMY_TYPES[type];
  $('category').textContent=landmark?'Landmark':tower?'Tower  ·  '+tower.cost+' coins':'Swarm';
  const values=attr=>[1,2,3].map(lvl=>Number(towerStats({type,lvl})[attr].toFixed(2))).join(' / ');
  const rows=landmark?[['Defenses','20 points'],['Waves','10 per map']]:tower?[
    ['Tier','I  /  II  /  III'],['Damage',values('dmg')],['Shots per sec',values('rof')],['Range',values('range')]
  ]:[['Speed',ENEMY_TYPES[type].spdMul+'×'],['Health',ENEMY_TYPES[type].hpMul+'×']];
  $('details').replaceChildren();
  for(const [label,value] of rows){
    const key=document.createElement('dt'),data=document.createElement('dd');
    key.textContent=label;data.textContent=value;$('details').append(key,data);
  }
}
for(const name of sculptures.roster){
  const button=document.createElement('button'),image=new Image();
  button.dataset.id=name;
  image.alt='';
  image.src='assets/scouts/'+name+'/portrait.webp';
  button.append(image,notes[name][0]);
  button.onclick=()=>chooseFigure(name);
  $('specimens').append(button);
}
let returnToPlay=false;
function openPanel(id){
  if(running){
    returnToPlay=true;
    running=false;
    preview=null;
    soundtrackManager.pause();
    draw();
  }
  if(id==='enemyRef')chooseFigure(selectedTower);
  $(id).showModal();
}
function closePanel(dialog){
  dialog.close();
  if(returnToPlay){
    returnToPlay=false;
    resume();
  }
}
for(const dialog of [$('howTo'),$('enemyRef')]){
  dialog.addEventListener('cancel',e=>{e.preventDefault();closePanel(dialog);});
  dialog.querySelectorAll('.close,.close-guide').forEach(el=>el.onclick=()=>closePanel(dialog));
}
$('browse').onclick=()=>{$('howTo').close();openPanel('enemyRef');};
$('enemyRefBtn').onclick=()=>openPanel('enemyRef');
$('howToBtn').onclick=()=>openPanel('howTo');

let feedbackTime=0;
function feedback(text){
  feedbackTime=state.time;
  $('message').textContent=text;
}
function choose(type){
  selectedTower=type;
  if(type==='basic')feedback('Sun · All-round damage for 25 coins.');
  if(type==='slow')feedback('Frost · Slows enemies by 45% for 1.4 s.');
  if(type==='pierce')feedback('Pierce · +24 damage against armor.');
  updateHUD();
}
toolbar.onclick=e=>{
  const button=e.target.closest('.tool');
  if(button)choose(button.dataset.type);
};

// World travel stays in the original twelve-column coordinates. Turn the
// camera a quarter turn on tall screens and invert that transform for input.
function screen(x,y){return vertical?{x:ROWS*tile-y,y:x}:{x,y};}
function board(gx,gy){return screen((gx+.5)*tile,(gy+.5)*tile);}
function resize(){
  if(game.hidden)return;
  const w=playfield.clientWidth-15,h=playfield.clientHeight-15;
  const previous=tile;
  vertical=Math.min(w/ROWS,h/COLS)>Math.min(w/COLS,h/ROWS);
  const cols=vertical?ROWS:COLS,rows=vertical?COLS:ROWS;
  tile=Math.max(10,Math.floor(Math.min(w/cols,h/rows,145)));
  if(previous!==tile){
    for(const unit of [...enemies,...bullets,...bursts]){
      unit.x*=tile/previous;unit.y*=tile/previous;
    }
  }
  pixelRatio=Math.min(2.5,Math.max(1,window.devicePixelRatio||1),1920/(COLS*tile));
  canvas.style.width=cols*tile+'px';canvas.style.height=rows*tile+'px';
  canvas.width=Math.round(cols*tile*pixelRatio);canvas.height=Math.round(rows*tile*pixelRatio);
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  terrainKey='';
  preview=null;
  draw();
}

function segToPx(seg){
  const a = gridToPx(path[seg].x, path[seg].y), b = gridToPx(path[seg+1].x, path[seg+1].y);
  return { ax:a.x, ay:a.y, bx:b.x, by:b.y };
}

function segmentDirection(seg){
  if(seg < 0 || seg >= path.length - 1) return null;
  const a = path[seg];
  const b = path[seg + 1];
  if(b.x > a.x) return 'right';
  if(b.x < a.x) return 'left';
  if(b.y > a.y) return 'down';
  if(b.y < a.y) return 'up';
  return null;
}

function addEnemy(type='bug'){
  const waveNumber = state.wave;
  const level = state.level;
  const hardWave = waveNumber >= 9;
  const baseSpd = Math.min(
    INITIAL_WAVE_SPEED + (waveNumber-1)*WAVE_SPEED_INCREMENT + (level-1)*3,
    MAX_WAVE_SPEED
  ) * (hardWave ? 1.1 : 1);
  // Ease into the armoured vanguard on waves seven and eight. The
  // last two waves already bring a larger and faster formation.
  const surge=waveNumber<7?1:hardWave?1.13:1.1;
  const baseHp=(ENEMY_CONF.hp+(waveNumber-1)*ENEMY_CONF.hpInc+(level-1)*25)*surge*(level===3?1.18:1);
  const conf = ENEMY_TYPES[type] || ENEMY_TYPES.bug;
  const hp = baseHp * conf.hpMul;
  const start = gridToPx(path[0].x, path[0].y);
  const initialDir = segmentDirection(0) || 'down';
  enemies.push({
    id: nextEnemyId++,
    type,
    x: start.x,
    y: start.y,
    seg: 0,
    t: 0,
    spd: baseSpd * conf.spdMul,
    hp,
    maxHp: hp,
    slow: 1,
    slowTimer: 0,
    dir: initialDir,
    travel:0,
    reserve:0,
    flash:0,
  });
  sfxManager.playEnter(type);
}

function spawnWave(){
  const waveNumber = state.wave;
  const level = state.level;
  const hardWave = waveNumber >= 9;
  // Easier Wave 1, progressively harder later (quadratic term)
  let count = 4 + Math.floor(((level-1)*2 + waveNumber)*1.2) + Math.floor((waveNumber-1)*(waveNumber-1)*0.3);
  if(hardWave) count = Math.floor(count * 1.35);
  // Track outstanding spawns so we don't advance the wave before enemies actually appear
  pendingSpawns = count;
  const baseInterval = Math.max(250, 700 - (waveNumber-1)*40 + (level-1)*120);
  spawnInterval = (hardWave ? Math.max(180,baseInterval*.75) : baseInterval)/1000;
  spawnDelay = spawnInterval;
}
let spawnInterval = 0, spawnDelay = 0;
function advanceSpawn(){
    if (!pendingSpawns) return;
    spawnDelay -= dt;
    if (spawnDelay > 0) return;
    spawnDelay += spawnInterval;
    const level = state.level, waveNumber = state.wave, hardWave = waveNumber >= 9;
    const r = Math.random();
    let type = 'bug';
    if(level > 1 && r < (hardWave ? 0.2 : 0.15)) type = 'brute';
    else if(hardWave && r < 0.45) type = 'armored';
    else if(hardWave && r < 0.65) type = 'runner';
    else if(waveNumber + (level-1)*WAVES_PER_LEVEL > 8 && r < 0.2) type = 'armored';
    else if(waveNumber + (level-1)*WAVES_PER_LEVEL > 4 && r < 0.5) type = 'runner';
    addEnemy(type);
    pendingSpawns--;
}

function freeLand(gx,gy){
  // Occupied grass tiles can be upgraded. Road tiles remain impassable.
  if(gx<0||gy<0||gx>=COLS||gy>=ROWS) return false;
  for(let i=0;i<path.length-1;i++){
    const a = path[i], b = path[i+1];
    if(a.y===b.y && gy===a.y && gx>=Math.min(a.x,b.x) && gx<=Math.max(a.x,b.x)) return false;
    if(a.x===b.x && gx===a.x && gy>=Math.min(a.y,b.y) && gy<=Math.max(a.y,b.y)) return false;
  }

  return true;
}

function atPointer(e){
  const r=canvas.getBoundingClientRect();
  const x=Math.floor((e.clientX-r.left)/tile),y=Math.floor((e.clientY-r.top)/tile);
  return vertical?{gx:y,gy:ROWS-1-x}:{gx:x,gy:y};
}
const at=(gx,gy)=>towers.find(t=>t.gx===gx&&t.gy===gy);
function quote(gx,gy){
  const item=at(gx,gy),type=item?.type||selectedTower;
  const price=TOWER_CONF[type].cost*(item?.lvl||1);
  const prompt=item?.lvl>=3?'Tier III · Fully upgraded':
    (item?'Tier '+(item.lvl===1?'II':'III'):'Build')+' · '+price+' coins';
  return {item,type,price,prompt};
}
function build(gx,gy){
  if(!running)return;
  if(!freeLand(gx,gy))return feedback('Keep the trail clear. Build beside it.');
  const {item,type,price}=quote(gx,gy);
  if(item?.lvl>=3)return feedback('Tier III · Fully upgraded.');
  if(state.coins<price)return feedback('Need '+(price-state.coins)+' more coins for this '+(item?'upgrade.':'tower.'));
  state.coins-=price;
  if(item){
    item.lvl++;
    item.flash=.31;
  }else{
    towers.push({gx,gy,type,lvl:1,cooldown:0,flash:.31,cast:-1});
  }
  const p=gridToPx(gx,gy);
  burst(p,ink[type],.48,11);
  feedback(at(gx,gy).lvl===3?'Tier III · Fully upgraded.':'Tap again to upgrade for '+quote(gx,gy).price+' coins.');
  updateHUD();
}
canvas.addEventListener('pointermove',event=>{
  if(!running||event.pointerType==='touch')return;
  keyboard=false;
  preview=atPointer(event);
});
canvas.addEventListener('pointerleave',()=>{if(!keyboard)preview=null;});
canvas.addEventListener('click',event=>{
  if(!running)return;
  const {gx,gy}=event.detail?atPointer(event):preview||{gx:2,gy:3};
  build(gx,gy);
  if(event.pointerType==='touch')preview=null;
});
function sendWave(){
  if(!running||spawning||enemies.length)return;
  waveTimer=0;
  updateWaves();
  updateHUD();
}
$('launch').onclick=sendWave;
$('speed').onclick=()=>{
  speed=speed===2?1:2;
  $('speed').textContent=speed+'×';
  $('speed').setAttribute('aria-pressed',String(speed===2));
};
$('pause').onclick=pause;
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||$('enemyRef').open||$('howTo').open||e.target.tagName==='INPUT')return;
  if(e.code==='KeyP'||e.key==='Escape'){
    if(running||panel==='pause'){
      e.preventDefault();
      if(!e.repeat)(running?pause:resume)();
    }
    return;
  }
  if(!running)return;
  const digit=Number(e.key);
  if(digit>=1&&digit<=3){choose(sculptures.roster[digit-1]);return;}
  if(e.code==='Space'){
    if(e.target.closest('button,a'))return;
    e.preventDefault();
    if(!e.repeat)sendWave();
    return;
  }
  if(e.key==='Enter'&&e.target===canvas){
    e.preventDefault();
    if(preview&&!e.repeat)build(preview.gx,preview.gy);
    return;
  }
  const motion={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(!motion)return;
  e.preventDefault();
  const [dx,dy]=motion;
  const {gx,gy}=preview||{gx:2,gy:3};
  preview={gx:Math.max(0,Math.min(COLS-1,gx+(vertical?dy:dx))),
    gy:Math.max(0,Math.min(ROWS-1,gy+(vertical?-dx:dy)))};
  keyboard=true;
  canvas.focus({preventScroll:true});
  feedback(freeLand(preview.gx,preview.gy)?quote(preview.gx,preview.gy).prompt:'Trail · Keep clear');
});

function updateHUD(){
  const left=pendingSpawns+enemies.length;
  const prep=!spawning&&enemies.length===0;
  const launch=prep?(!towers.length&&state.wave===1?'Send wave':'Send · '+Math.max(0,Math.ceil(waveTimer))+'s'):
    left+' left';
  const labels={coins:state.coins,lives:state.lives,level:'Map '+state.level,region:regions[state.level-1],
    wave:Math.min(10,state.wave)+' / 10',score:computeScore(),launch};
  for(const [id,value] of Object.entries(labels)){
    const el=$(id);
    if(el.textContent!==String(value))el.textContent=String(value);
  }
  $('launch').disabled=!prep;
  for(const el of toolbar.children){
    const chosen=el.dataset.type===selectedTower;
    el.classList.toggle('expensive',Number(el.dataset.cost)>state.coins);
    el.classList.toggle('selected',chosen);
    if(el.getAttribute('aria-pressed')!==String(chosen))el.setAttribute('aria-pressed',String(chosen));
  }
  if(!keyboard&&state.time-feedbackTime>5){
    const focus=preview&&freeLand(preview.gx,preview.gy)?quote(preview.gx,preview.gy):null;
    const tip=focus?notes[focus.type][0]+' · '+focus.prompt:
      !towers.length?'Build beside the trail to begin.':state.wave>8?'Final waves · Pierce breaks armor.':'Tap a tower to upgrade it.';
    if($('message').textContent!==tip)$('message').textContent=tip;
  }
}
// Reserve damage in flight. Without this, a whole firing line wastes its
// volley on the same nearly defeated scout while the runners slip past.
const bursts=[];
function burst(unit,tint,duration,n){
  if(sculptures.still.matches)return;
  bursts.push({x:unit.x,y:unit.y,start:state.time,duration,tint,n});
}
function aimAndShoot(){
  for(const t of towers){
    const conf=towerStats(t);
    t.flash=Math.max(0,t.flash-dt);
    if(t.cast>=0){t.cast+=dt;if(t.cast>=.64)t.cast=-1;}
    t.cooldown=Math.max(0,t.cooldown-dt);
    if(t.cooldown>0)continue;
    const p=gridToPx(t.gx,t.gy);
    let target=null,priority=-Infinity;
    for(const e of enemies){
      if(e.reached||e.hp<=e.reserve)continue;
      if(Math.hypot(e.x-p.x,e.y-p.y)>conf.range*tile)continue;
      const bonus=conf.bonus?.[e.type]||0;
      const weight=e.seg+e.t+(bonus?1.15:0)-(conf.slow&&e.slowTimer>.34?1.3:0);
      if(weight>priority){target=e;priority=weight;}
    }
    if(!target){
      if(t.cast>=0&&t.cast<.2)t.cast=-1;
      continue;
    }
    if(t.cast<0)t.cast=0;
    if(t.cast<.2)continue;
    const solar=t.type==='basic'&&target.slow<1;
    const dmg=conf.dmg*(solar?1.35:1)+(conf.bonus?.[target.type]||0);
    target.reserve+=dmg;
    bullets.push({...p,type:t.type,target,dmg,spd:conf.spd,
      slow:conf.slow,slowDur:conf.slowDur,
      radius:.55+.16*t.lvl,carry:.3+.15*t.lvl,base:conf.dmg,solar,
      vx:0,vy:0,dist:Math.max(1,Math.hypot(target.x-p.x,target.y-p.y)/tile),u:0});
    t.cooldown=1/conf.rof-.2;
    // At the highest frost tier the next wind-up can start early.
    t.cast=.201;
  }
}
function moveBullets(){
  for(let i=bullets.length-1;i>=0;i--){
    const b=bullets[i],e=b.target;
    if(e.hp<=0||e.reached){bullets.splice(i,1);continue;}
    const dx=e.x-b.x,dy=e.y-b.y;
    const dist=Math.hypot(dx,dy);
    const step=b.spd*dt*tile/48;
    if(dist<=step+.12*tile){
      e.reserve=Math.max(0,e.reserve-b.dmg);
      e.hp-=b.dmg;
      e.flash=.118;
      if(b.slow){
        e.slow=Math.min(e.slow,b.slow);
        e.slowTimer=Math.max(e.slowTimer,b.slowDur);
      }
      // Frost chills a group. A Pierce shot hitting a chilled target
      // splinters once. Skip enemies already covered by other shots.
      if(b.type==='slow'){
        burst(e,'#6dffff',.4,9);
        for(const neighbor of enemies){
          if(neighbor===e||neighbor.hp<=0||Math.hypot(neighbor.x-e.x,neighbor.y-e.y)>tile*b.radius)continue;
          neighbor.slow=Math.min(neighbor.slow,b.slow);
          neighbor.slowTimer=Math.max(neighbor.slowTimer,b.slowDur);
        }
      }
      if(b.type==='pierce'&&e.slow<1&&!b.chain){
        let next=null,distance=tile*1.6;
        for(const neighbor of enemies){
          if(neighbor===e||neighbor.hp<=neighbor.reserve)continue;
          const gap=Math.hypot(neighbor.x-e.x,neighbor.y-e.y);
          if(gap<distance){next=neighbor;distance=gap;}
        }
        if(next){
          const dmg=(b.base+(next.type==='armored'?24:0))*b.carry;
          next.reserve+=dmg;
          bullets.push({...b,x:e.x,y:e.y,target:next,dmg,chain:true,u:1});
        }
      }
      burst(e,b.solar?'#ffef9a':ink[b.type],e.hp<=0?.39:.19,e.hp<=0?12:5);
      bullets.splice(i,1);
    }else{
      b.vx=dx/dist;b.vy=dy/dist;
      b.x+=step*b.vx;b.y+=step*b.vy;
      b.u=Math.min(1,b.u+step/(tile*b.dist));
    }
  }
}

function moveEnemies(){
  for(const e of enemies){
    if(e.hp<=0)continue;
    e.flash=Math.max(0,e.flash-dt);
    if(e.slowTimer>0){ e.slowTimer -= dt; if(e.slowTimer<=0) e.slow = 1; }
    const prevX = e.x;
    const prevY = e.y;
    let remaining = e.spd * e.slow * dt * tile/48;
    while(remaining>0 && !e.reached){
      if(e.seg >= path.length-1){
        e.reached = true;
        break;
      }
      const dir = segmentDirection(e.seg);
      if(dir)e.dir=dir;
      const s = segToPx(e.seg);
      const dx = s.bx - s.ax, dy = s.by - s.ay; const length = Math.hypot(dx,dy)||1;
      const dist = length * (1 - e.t);
      if(remaining >= dist){
        e.x = s.bx; e.y = s.by;
        remaining -= dist;
        e.seg++; e.t = 0;
        if(e.seg >= path.length-1){ e.reached = true; }
      } else {
        e.t += remaining/length;
        e.x = s.ax + dx*e.t; e.y = s.ay + dy*e.t;
        remaining = 0;
      }
    }
    e.travel+=Math.hypot(e.x-prevX,e.y-prevY)/tile;
    // fail-safe for any stray enemies leaving bounds
    if(e.x<-40||e.y<-40||e.x>COLS*tile+40||e.y>ROWS*tile+40){ e.reached = true; }
  }
  // resolve reached and dead enemies
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.reached){
      sfxManager.playLeak();
      coreFlashTimer = CORE_FLASH_DURATION;
      state.lives -= 1;
      state.leaks += 1;
      enemies.splice(i,1);
      if(state.lives<=0) return gameOver();
    }
    else if(e.hp<=0){ sfxManager.playDeath(e.type); state.coins += 10; state.kills += 1; enemies.splice(i,1); }
  }
}

// Wave management
let waveTimer = 0; let spawning = false; let pendingSpawns = 0;
function updateWaves(){
  if(spawning){
    advanceSpawn();
    if(enemies.length===0 && pendingSpawns===0){
      spawning = false; state.wave++;
      if(state.wave > WAVES_PER_LEVEL){ nextLevel(); return; }
      waveTimer = 4;
    }
  } else if(enemies.length===0){
    if(state.wave > WAVES_PER_LEVEL) return;
    if(!towers.length&&state.wave===1&&waveTimer>0)return;
    waveTimer -= dt;
    if(waveTimer<=0){ spawning = true; spawnWave(); }
  }
}

const terrain=document.createElement('canvas');
let terrainKey='';
function bakeTerrain(){
  terrain.width=canvas.width;
  terrain.height=canvas.height;
  const g=terrain.getContext('2d');
  g.scale(pixelRatio*tile,pixelRatio*tile);
  if(vertical){g.translate(ROWS,0);g.rotate(Math.PI/2);}
  const floor=images[backdrop[state.level-1]];
  if(floor)g.drawImage(floor,0,0,COLS,ROWS);
  else{g.fillStyle='#235454';g.fillRect(0,0,COLS,ROWS);}
  if(state.level===3){g.fillStyle='#15357531';g.fillRect(0,0,COLS,ROWS);}
  const shade=g.createRadialGradient(6,4,1.5,6,4,7.6);
  shade.addColorStop(0,'#061b2a00');shade.addColorStop(1,'#04152a5b');
  g.fillStyle=shade;g.fillRect(0,0,COLS,ROWS);
  const trail=new Path2D();
  for(const [i,p] of path.entries()){
    if(i)trail.lineTo(p.x+.5,p.y+.5);
    else trail.moveTo(p.x+.5,p.y+.5);
  }
  g.lineJoin=g.lineCap='round';
  const winter=state.level===3;
  // Masonry, metal binding, then stagger the stone texture on each part
  // of the path. A contrasting rim separates even adjacent switchbacks.
  g.save();g.translate(0,.045);
  g.strokeStyle='#020d21a8';g.lineWidth=1.025;g.stroke(trail);
  g.restore();
  for(const [w,color] of [[1.018,'#132039'],[.961,winter?'#c6faff':'#ffdd93'],
      [.912,winter?'#5fcde6':'#ad7646'],[.867,'#362739']]){
    g.lineWidth=w;g.strokeStyle=color;g.stroke(trail);
  }
  g.save();
  const paving=images.paving;
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    if(freeLand(x,y)){
      g.lineWidth=.017;
      g.strokeStyle=winter?'#102e625a':'#c3e9ff52';
      g.beginPath();g.roundRect(x+.054,y+.053,.892,.894,.101);g.stroke();
      g.fillStyle=winter?'#0f347c20':'#c3e9ff25';
      g.fillRect(x+.48,y+.48,.04,.04);
    }
  }
  g.restore();
  if(paving){
    const source=document.createElement('canvas');
    source.width=source.height=paving.naturalHeight-6;
    const c=source.getContext('2d');
    c.drawImage(paving,winter?3:source.width+9,3,source.width,source.height,0,0,source.width,source.height);
    const pattern=g.createPattern(source,'repeat');
    pattern.setTransform(new DOMMatrix().scale(2.07/source.width,2.07/source.height));
    g.strokeStyle=pattern;
    g.lineWidth=.824;g.stroke(trail);
    g.lineWidth=.83;g.strokeStyle=winter?'#0b164033':'#542f2930';g.stroke(trail);
  }
  for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],x=b.x-a.x,y=b.y-a.y;
    const r=Math.abs(x+y);
    g.save();g.translate(a.x+.5,a.y+.5);g.rotate(Math.atan2(y,x));
    for(let j=1;j<r;j++){
      const k=r>4?3:2;
      if((j-1)%k!==0)continue;
      g.save();g.translate(j,0);g.beginPath();
      g.moveTo(-.112,-.166);g.lineTo(.104,0);g.lineTo(-.112,.166);
      g.strokeStyle='#18142e83';g.lineWidth=.106;g.stroke();
      g.lineWidth=.052;g.strokeStyle='#ffeac6c2';g.stroke();
      g.restore();
    }
    g.restore();
  }
}
function halo(x,y,r,color,strength){
  ctx.save();
  ctx.globalAlpha=strength;
  ctx.globalCompositeOperation='lighter';
  const grad=ctx.createRadialGradient(x,y,.001,x,y,r);
  grad.addColorStop(0,color);
  grad.addColorStop(1,color+'00');
  ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.restore();
}
function oval(x,y,w,h,color,line=0){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);
  if(line){ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke();}
  else{ctx.fillStyle=color;ctx.fill();}
}
function arrow(x,y,w,color){
  ctx.beginPath();ctx.moveTo(x,y-w);ctx.lineTo(x+w*.76,y);ctx.lineTo(x,y+w);ctx.lineTo(x-w*.76,y);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
}
function background(){
  const key=[vertical,state.level,tile].join('/');
  if(terrainKey!==key){bakeTerrain();terrainKey=key;}
  ctx.drawImage(terrain,0,0,canvas.width/pixelRatio,canvas.height/pixelRatio);
  if(!preview||!running)return;
  const {gx,gy}=preview;
  const p=board(gx,gy);
  if(!freeLand(gx,gy)){
    if(keyboard)oval(p.x,p.y,tile*.39,tile*.39,'#ff9b9a',2);
    return;
  }
  const {item,type,price}=quote(gx,gy);
  const conf=item?towerStats(item):TOWER_CONF[selectedTower];
  const color=state.coins<price&&item?.lvl!==3?'#ffa9a4':ink[type];
  ctx.fillStyle=color+'59';
  ctx.fillRect(p.x-.5*tile,p.y-.5*tile,tile,tile);
  const r=conf.range*tile;
  oval(p.x,p.y,r,r,color+'14');oval(p.x,p.y,r,r,'#082438bc',3.2);oval(p.x,p.y,r,r,color,1.5);
  if(item&&item.lvl<3){
    const grow=towerStats({...item,lvl:item.lvl+1}).range*tile;
    ctx.setLineDash([5,5]);oval(p.x,p.y,grow,grow,color+'b9',1.44);ctx.setLineDash([]);
  }
}

function landmark(node,name){
  const {x,y}=board(node.x,node.y);
  const w=tile*(name==='gate'?1.37:1.43);
  const color=name==='gate'?'#f75cec':'#44efff';
  const pulse=sculptures.still.matches?0:state.time;
  oval(x,y+tile*.252,tile*.44,tile*.156,'#07053188');
  halo(x,y,tile*.65,color,.39);
  sculptures.draw(ctx,name,'field',Math.floor(pulse*18)%48,x-w/2,y-w/2-tile*.021,w);
  halo(x,y-tile*.13,tile*.27,color,.215+.076*Math.sin(5*pulse));
  if(name==='core'&&coreFlashTimer>0)halo(x,y,tile*1.22,'#ff4148',coreFlashTimer*2);
}
function towerFigure(t,x,y){
  const w=(1.33+.052*(t.lvl-1))*tile;
  const cast=t.cast>=0;
  const frame=cast?24+Math.min(23,Math.floor(t.cast*37.5)):
    sculptures.still.matches?0:Math.floor((state.time*14+t.gx*2+t.gy)%24);
  const heroY=y-.036*tile;
  const base=y+tile*.293;
  const tint=ink[t.type];
  oval(x+tile*.052,base,tile*.403,tile*.139,'#010d268e');
  if(t.lvl>=2)oval(x,base,tile*.411,tile*.153,tint,.038*tile);
  sculptures.draw(ctx,t.type,'field',frame,x-w/2,heroY-w/2,w);
  const glow=cast?Math.max(0,1-Math.abs(t.cast-.24)*4):0;
  halo(x,y-.328*tile,tile*(.29+.18*glow),tint,.15+.51*glow);
  if(t.flash>0&&!sculptures.still.matches)halo(x,y,tile*.54,tint,t.flash*1.76);
  if(t.lvl>1){
    const count=t.lvl;
    const s=Math.max(2.65,tile*.067);
    const by=y+.34*tile;
    const bw=s*(count-.1);
    ctx.fillStyle='#101933';
    ctx.beginPath();ctx.roundRect(x-bw,by-1.3*s,2*bw,2.6*s,.7*s);ctx.fill();
    for(let j=0;j<count;j++){
      const bx=x+(j-(count-1)*.5)*s*1.72;
      arrow(bx,by,s,'#fff7d6');
      arrow(bx,by,s*.71,tint);
    }
  }
}
const directions={down:0,right:1,up:2,left:3};
function enemyFigure(e,x,y){
  const w=tile*({bug:1.079,runner:1.081,armored:1.17,brute:1.36}[e.type]);
  const bearing=(directions[e.dir]+(vertical?3:0))%4;
  // Sample the stride by travel, so a frozen scout takes smaller steps.
  const frame=24*bearing+Math.floor(e.travel*(e.type==='brute'?46:53))%24;
  const high=y-w*.046;
  oval(x+.026*w,y+.178*w,.304*w,.113*w,'#09142698');
  if(e.slow<1)halo(x,y,w*.49,'#92fcff',.65);
  sculptures.draw(ctx,e.type,'field',frame,x-w/2,high-w/2,w);
  if(e.flash>0)halo(x,high,w*.34,'#fff8cc',Math.min(.62,e.flash*5));
  if(e.slow<1)oval(x,y+.138*w,.342*w,.129*w,'#95ffff',tile*.029);
}
function hpBar(e,x,y){
  if(e.hp>=e.maxHp&&e.slow===1)return;
  const w=Math.max(12,tile*.527),h=Math.max(3.4,tile*.066);
  const t=Math.max(0,e.hp/e.maxHp);
  const Y=y-(e.type==='brute'?.518:.415)*tile;
  ctx.fillStyle='#0a122d';
  ctx.beginPath();ctx.roundRect(x-w/2-1,Y-1,w+2,h+2,2.1);ctx.fill();
  ctx.fillStyle=e.slow<1?'#74fcff':t<.27?'#ff9986':'#97f3a0';
  ctx.fillRect(x-w/2,Y,w*t,h);
}
function shots(){
  ctx.lineCap='round';
  for(const b of bullets){
    const p=screen(b.x,b.y);
    const h=tile*(.32-.29*b.u+.286*Math.sin(Math.PI*b.u));
    const vx=vertical?-b.vy:b.vx,vy=vertical?b.vx:b.vy;
    const x=p.x,y=p.y-h;
    halo(x,y,tile*(b.solar||b.chain?.39:.26),ink[b.type],.73);
    ctx.beginPath();
    ctx.moveTo(x,y);ctx.lineTo(x-vx*tile*.252,y-vy*tile*.252);
    ctx.lineWidth=tile*.114;ctx.strokeStyle=ink[b.type];ctx.stroke();
    ctx.lineWidth=tile*(b.solar||b.chain?.063:.045);ctx.strokeStyle=b.chain?'#c2faff':'#fff9d8';ctx.stroke();
    oval(x,y,tile*.065,tile*.065,'#ffffff');
  }
  for(const effect of bursts){
    const p=screen(effect.x,effect.y),u=(state.time-effect.start)/effect.duration;
    ctx.globalAlpha=1-u;
    const size=tile*(.048*(1-u));
    for(let i=0;i<effect.n;i++){
      const a=i*2.399963;
      const r=tile*(.18+.041*i)*Math.sin(Math.PI*u*.58);
      arrow(p.x+r*Math.cos(a),p.y+r*Math.sin(a)-tile*.28*u,size,effect.tint);
    }
    ctx.globalAlpha=1;
  }
}
function draw(){
  if(game.hidden)return;
  sculptures.begin();
  background();
  const scene=[];
  for(const t of towers)scene.push({...board(t.gx,t.gy),t});
  for(const e of enemies)scene.push({...screen(e.x,e.y),e});
  landmark(path[0],'gate');
  landmark(path.at(-1),'core');
  scene.sort((a,b)=>a.y-b.y||a.x-b.x);
  for(const {x,y,t,e} of scene){
    if(t)towerFigure(t,x,y);
    else enemyFigure(e,x,y);
  }
  for(const {x,y,e} of scene)if(e)hpBar(e,x,y);
  shots();
}

let panel='',checkpoint={kills:0,leaks:0,bank:0};
function computeScore(){
  const completed=(state.level-1)*WAVES_PER_LEVEL+Math.min(WAVES_PER_LEVEL,state.wave-1);
  return Math.max(0,completed*100+state.kills+checkpoint.bank+state.coins-state.leaks*10);
}
function resume(){
  if($('end').open)$('end').close();
  panel='';
  last=performance.now();
  running=true;
  soundtrackManager.resume();
  if(keyboard)canvas.focus({preventScroll:true});
}
function conclude(id,title,note,action){
  panel=id;
  running=false;
  preview=null;
  soundtrackManager.pause();
  $('status').textContent=regions[state.level-1]+'  ·  '+computeScore().toLocaleString()+' points';
  $('result').textContent=title;
  $('summary').textContent=note;
  $('next').textContent=action;
  $('scores').hidden=id==='pause'||id==='clear';
  $('quit').hidden=id==='pause'||id==='clear';
  $('end').showModal();
  $('next').focus();
  if(id==='loss'||id==='victory')results.offer(computeScore());
}
function victory(){
  conclude('victory','Aurora defended','All 30 waves held. '+state.kills+' beetles stopped across three maps.','Play again');
}
function gameOver(){
  conclude('loss','The core fell','Wave '+state.wave+' on map '+state.level+'. Retry from the beginning of this map.','Retry map');
}
function nextLevel(){
  if(state.level===MAPS.length)return victory();
  // Keep the completed map intact until the player chooses to advance.
  conclude('clear','Map secured',state.lives+' core points left. Build a fresh defense at '+regions[state.level]+'.','Start map '+(state.level+1));
}
function pause(){
  if(running)conclude('pause','Defense paused','Wave '+state.wave+' of 10  ·  '+state.lives+' core points left','Resume');
}
function home(){
  results.reset();
  $('end').close();
  panel='';
  game.hidden=true;
  $('intro').hidden=false;
  document.body.classList.add('lobby');
  $('overlay').focus();
}
function start(map=1,retry=false){
  if(running)return;
  if(!retry)checkpoint=map===1?{kills:0,leaks:0,bank:0}:
    {kills:state.kills,leaks:state.leaks,bank:checkpoint.bank+state.coins};
  results.reset();
  if($('end').open)$('end').close();
  panel='';
  document.body.classList.remove('lobby');
  $('intro').hidden=true;
  game.hidden=false;
  chooseMap(map);
  load(backdrop[map-1]);
  sculptures.stage();
  enemies.length=towers.length=bullets.length=bursts.length=0;
  Object.assign(state,{level:map,wave:1,time:0,lives:20,coins:85+(map-1)*40,
    kills:checkpoint.kills,leaks:checkpoint.leaks});
  selectedTower='basic';
  keyboard=false;
  speed=1;
  $('speed').textContent='1×';
  $('speed').setAttribute('aria-pressed','false');
  spawning=false;
  pendingSpawns=spawnDelay=coreFlashTimer=0;
  waveTimer=8;
  last=performance.now();
  running=true;
  feedback('Choose a tower. Build beside the trail.');
  soundtrackManager.begin();
  updateHUD();resize();
  canvas.focus({preventScroll:true});
}
$('overlay').onclick=()=>start();
$('next').onclick=()=>{
  if(panel==='pause')return resume();
  if(panel==='clear')return start(state.level+1);
  if(panel==='loss')return start(state.level,true);
  start();
};
$('quit').onclick=home;
$('end').addEventListener('cancel',event=>{
  event.preventDefault();
  if(panel==='pause')resume();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pause();
});
function tick(delta){
  dt=delta;
  state.time+=dt;
  aimAndShoot();
  moveBullets();
  moveEnemies();
  if(running)updateWaves();
  coreFlashTimer=Math.max(0,coreFlashTimer-dt);
  for(let i=bursts.length-1;i>=0;i--)if(state.time-bursts[i].start>bursts[i].duration)bursts.splice(i,1);
}
function loop(time){
  if($('enemyRef').open)sculptures.present(time);
  if(running){
    let elapsed=Math.max(0,Math.min(.09,(time-last)/1000))*speed;
    last=time;
    while(elapsed>0&&running){
      const delta=Math.min(1/60,elapsed);
      tick(delta);
      elapsed-=delta;
    }
    updateHUD();draw();
  }
  requestAnimationFrame(loop);
}
window.addEventListener('resize',resize);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(playfield);
load('meadow');
load('paving');
requestAnimationFrame(loop);
