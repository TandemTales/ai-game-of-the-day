'use strict';

const $=id=>document.getElementById(id);
const canvas=$('game'),ctx=canvas.getContext('2d'),playfield=$('playfield');
const shell=$('match'),toolbar=$('toolbar'),seal=$('seal');
const undoBtn=$('undoBtn'),finishTurnBtn=$('finishTurnBtn'),muteBtn=$('muteBtn');
const currentPreviewCanvas=$('currentPreview'),currentPreviewCtx=currentPreviewCanvas.getContext('2d');
const results=scoreEntry($('postScore'),'bastion-builder',$('scores'));
const TAU=2*Math.PI;
let gameOverHandled=false,vertical=false,keyboard=false,holding=null;
let speed=1,last=0,dt=0,noticeUntil=-1,lesson=false;
const images={};
const artReady=Promise.all(['courtyard','sky-harbor'].map(name=>{
  const image=new Image();
  image.src='assets/'+name+'.webp';
  images[name]=image;
  return image.decode().catch(()=>{});
}));
const SOUNDTRACK_FILES = [
  'assets/BB_soundtrack01.mp3',
  'assets/BB_soundtrack02.mp3',
  'assets/BB_soundtrack03.mp3'
].filter(src => src.toLowerCase().includes('soundtrack') && src.toLowerCase().endsWith('.mp3'));

let soundtrackQueue = [];
let soundtrackAudio = null;
let soundtrackInitialized = false;
let soundtrackMuted=false;
try{soundtrackMuted=localStorage.getItem('bastion.mute')==='1';}catch{}
const skipped=new Set();

function shuffleSoundtrackQueue(){
  for(let i = soundtrackQueue.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [soundtrackQueue[i], soundtrackQueue[j]] = [soundtrackQueue[j], soundtrackQueue[i]];
  }
}

function refillSoundtrackQueue(){
  soundtrackQueue = SOUNDTRACK_FILES.filter(src=>!skipped.has(src));
  shuffleSoundtrackQueue();
}

function playNextSoundtrack(){
  if(!soundtrackAudio || SOUNDTRACK_FILES.length === 0) return;
  if(soundtrackQueue.length === 0){
    refillSoundtrackQueue();
  }
  const nextTrack = soundtrackQueue.shift();
  if(!nextTrack) return;
  soundtrackAudio.dataset.track=nextTrack;
  soundtrackAudio.src = nextTrack;
  soundtrackAudio.currentTime = 0;
  if(soundtrackMuted)return;
  const playPromise = soundtrackAudio.play();
  if(playPromise && typeof playPromise.catch === 'function'){
    playPromise.catch(()=>{});
  }
}

function ensureSoundtrack(){
  if(soundtrackInitialized || SOUNDTRACK_FILES.length === 0) return;
  soundtrackInitialized = true;
  soundtrackAudio = new Audio();
  soundtrackAudio.loop = false;
  soundtrackAudio.muted = soundtrackMuted;
  soundtrackAudio.addEventListener('ended', playNextSoundtrack);
  soundtrackAudio.addEventListener('error',()=>{
    skipped.add(soundtrackAudio.dataset.track);
    playNextSoundtrack();
  });
  refillSoundtrackQueue();
  playNextSoundtrack();
}

function updateMuteButton(){
  if(!muteBtn) return;
  muteBtn.textContent = soundtrackMuted ? 'Sound off' : 'Sound on';
  muteBtn.setAttribute('aria-pressed', soundtrackMuted ? 'true' : 'false');
}

function setSoundtrackMuted(muted){
  soundtrackMuted = muted;
  try{localStorage.setItem('bastion.mute',muted?'1':'0');}catch{}
  if(soundtrackAudio){
    soundtrackAudio.muted = soundtrackMuted;
    if(soundtrackMuted){
      soundtrackAudio.pause();
    }
  }
  updateMuteButton();
}

if(muteBtn){
  muteBtn.addEventListener('click', (e)=>{
    e.stopPropagation();
    const nextState = !soundtrackMuted;
    setSoundtrackMuted(nextState);
    if(!nextState && soundtrackAudio){
      const playPromise = soundtrackAudio.play();
      if(playPromise && typeof playPromise.catch === 'function'){
        playPromise.catch(()=>{});
      }
    }
  });
}
updateMuteButton();

const COLS=21,ROWS=15;
let tile=32,pixelRatio=1;
// Game state
const KEEP_MAX_HP = 500;
let running = false;
const state = {
  bricks: 60,
  keepHP: KEEP_MAX_HP,
  wave: 1,
  time: 0,
  phase: 'build', // 'build' | 'battle'
  kills: 0,
  placedWalls: 0,
};

const walls = []; // {gx, gy, hp}
const cannons = []; // {gx, gy, cd, enclosed?}
const ships = []; // {x,y,vx,vy,spd,hp,maxHp,cd}
const bullets = []; // {x,y,vx,vy,spd,dmg,owner}
const placementHistory = []; // stack of actions to support Undo during build
const burnedCells = new Set(); // 'gx,gy' cells that remain on fire for the run

// Fast occupancy lookup grid so placement checks stay snappy even with many walls
let occupancy = createOccupancyGrid();

// Enclosed area mask (computed at end of build phase)
let enclosedMask = null; // Array[ROWS][COLS] of booleans

// Polyomino pieces for wall placement (1-4 bricks)
const PIECES = [
  [[0,0]],
  [[0,0],[1,0]],
  [[0,0],[1,0],[0,1]],
  [[0,0],[1,0],[2,0]],
  [[0,0],[1,0],[2,0],[3,0]],
  [[0,0],[1,0],[2,0],[2,1]],
  [[0,0],[1,0],[1,1],[2,1]],
  [[0,0],[1,0],[2,0],[1,1]],
  [[0,0],[0,1],[1,0],[1,1]],
  [[0,0],[1,0],[2,0],[0,1]],
  [[0,1],[1,1],[1,0],[2,0]]
];
let currentPiece = null;
let nextPiece = null;
let hoverCell = null;
// Track precise pointer position (in canvas pixels) for better cannon anchoring
let hoverX = null, hoverY = null;

// Determine if a placement is currently possible at the hover/anchor position
function canPlaceAtHover(){
  if (!hoverCell) return false;
  if (selectedTool==='patch') return canPatch(hoverCell.gx,hoverCell.gy);
  if (selectedTool === 'wall'){
    if (!currentPiece) return false;
    const anchor = centeredAnchorForPiece(currentPiece, hoverCell.gx, hoverCell.gy);
    return canPlacePiece(anchor.gx, anchor.gy, currentPiece);
  } else if (selectedTool === 'cannon'){
    const anchor = bestCannonAnchorForPointer();
    return canPlaceCannon(anchor.gx, anchor.gy);
  }
  return false;
}

function genPiece(bricks){
  if(bricks<=0) return null;
  const affordable = PIECES.filter(piece=>piece.length<=bricks);
  return affordable[Math.floor(Math.random()*affordable.length)].map(p=>p.slice());
}


function drawCurrentPreview(){
  const ink=currentPreviewCtx,side=currentPreviewCanvas.width;
  ink.clearRect(0,0,side,side);
  $('cost').textContent=currentPiece?currentPiece.length:'–';
  if(!currentPiece)return;
  const preview=vertical?rotatePiece(currentPiece):currentPiece;
  const bounds=pieceBounds(preview),s=side/Math.max(2,bounds.w,bounds.h);
  const ox=(side-s*bounds.w)*.5,oy=(side-s*bounds.h)*.5;
  const cell=wallTexture(15);
  for(const [x,y] of preview)ink.drawImage(cell,ox+x*s,oy+y*s,s,s);
}
function advancePiece(){
  currentPiece = nextPiece && nextPiece.length<=state.bricks ? nextPiece : genPiece(state.bricks);
  nextPiece = genPiece(state.bricks);
  drawCurrentPreview();
}

function initPieces(){
  currentPiece = genPiece(state.bricks);
  nextPiece = genPiece(state.bricks);
  drawCurrentPreview();
}

const BASE_BUILD_TIME = 30; // seconds per build phase (waves 2+)
const BASE_FIRST_BUILD_TIME = 110; // target 120s on desktop (adds extra PC time)
const MAX_WAVES = 8;
// Mobile time scaling: triple phase durations on mobile only
const IS_MOBILE = (
  typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad|iPod|Windows Phone|webOS|BlackBerry|Opera Mini|IEMobile/i.test(navigator.userAgent)
) || (
  typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches
);
const TIME_FACTOR = IS_MOBILE ? 3 : 1;
const EXTRA_PC_BUILD_TIME = IS_MOBILE ? 0 : 10; // add 10s per placement phase on desktop
const BUILD_TIME = BASE_BUILD_TIME + EXTRA_PC_BUILD_TIME;
const FIRST_BUILD_TIME = BASE_FIRST_BUILD_TIME + EXTRA_PC_BUILD_TIME;

// Enemy rate-of-fire tuning (lower than 1 => faster, >1 => slower)
// Increase the multiplier to slow enemy barrages; higher means longer cooldowns.
const ENEMY_FIRE_RATE_MULT = 0.3 * 1.25; // 25% slower volleys across all ships
const ENEMY_SHIP_TYPES = {
  basic: {
    id: 'basic',
    hpMultiplier: 1,
    speedMultiplier: 1,
    fireCdMultiplier: 1,
  },
  airship: {
    id: 'airship',
    hpMultiplier: 0.5,
    speedMultiplier: 2,
    fireCdMultiplier: 2,
  },
  dreadnought: {
    id: 'dreadnought',
    hpMultiplier: 1.5,
    speedMultiplier: 0.75,
    fireCdMultiplier: 1 / 1.5,
  },
  boss: {
    id: 'boss',
    hpMultiplier: 5,
    speedMultiplier: 1.5,
    fireCdMultiplier: 0.5,
    isBoss: true,
    fireballRateMultiplier: 1.5
  }
};

const STAGE_DEFINITIONS = [
  // Stage 1
  { waves: [ { basic: 4 }, { basic: 4 } ] },
  // Stage 2
  { waves: [ { basic: 3, airship: 2 }, { basic: 4, airship: 3 } ] },
  // Stage 3
  { waves: [ { basic: 4, airship: 2, dreadnought: 2 }, { basic: 5, airship: 3, dreadnought: 3 } ] },
  // Stage 4 - boss returns after the second wave
  { waves: [ { basic: 4, airship: 4, dreadnought: 4 }, { basic: 4, airship: 4, dreadnought: 4 } ], boss: true },
  // Stage 5
  { waves: [ { basic: 5, airship: 3, dreadnought: 3 }, { basic: 5, airship: 4, dreadnought: 4 } ] },
  // Stage 6
  { waves: [ { basic: 6, airship: 5, dreadnought: 5 }, { basic: 7, airship: 5, dreadnought: 5 } ] },
  // Stage 7
  { waves: [ { basic: 7, airship: 6, dreadnought: 6 }, { basic: 8, airship: 6, dreadnought: 6 } ] },
  // Stage 8 - final boss arrives with the fleet
  { waves: [ { basic: 8, airship: 7, dreadnought: 7 }, { basic: 9, airship: 8, dreadnought: 8 } ], boss: true }
];

const KEEP_SIZE = 3; // 3x3 center keep
let keepRect = { x: Math.floor(COLS/2) - 1, y: Math.floor(ROWS/2) - 1, w: KEEP_SIZE, h: KEEP_SIZE };

let selectedTool='wall';
function selectTool(type){
  selectedTool=type;
  for(const b of $('tools').querySelectorAll('.tool')){
    const yes=b.dataset.type===type;
    b.classList.toggle('selected',yes);
    b.setAttribute('aria-pressed',String(yes));
  }
  if(running)instructions();
}
function updateUndoBtnState(){
  undoBtn.disabled=state.phase!=='build'||!placementHistory.length;
}
function notify(message){
  $('notice').hidden=false;
  $('notice').textContent=message;
  noticeUntil=state.time+2;
}
function hideNotice(){
  noticeUntil=-1;
  $('notice').hidden=true;
}
function defend(){
  if(!running||state.phase!=='build'||spawning)return;
  if(!isKeepEnclosed()){
    breachUntil=state.time+6;
    seal.textContent='Close the red breach';
    notify('Follow the red line to the gap');
    return;
  }
  if(!cannons.some(c=>c.enclosed)){
    notify('Enclose at least one cannon before defending');
    return;
  }
  if(studying()){
    notify('Build both cannons to finish the lesson');
    return;
  }
  buildTimer=0;
  startBattle();
}
function undoLast(){
  if(!running || state.phase !== 'build' || placementHistory.length === 0) return;
  const act = placementHistory.pop();
  if(act.type === 'wall'){
    for(const cell of act.cells){
      const idx = walls.findIndex(w=>w.gx===cell.gx && w.gy===cell.gy);
      if(idx>=0){
        walls.splice(idx,1);
        setOccupiedCell(cell.gx, cell.gy, false);
      }
    }
    if (act.burned) burnCell(act.cells[0].gx,act.cells[0].gy);
    state.bricks += act.cost;
    state.placedWalls = Math.max(0, state.placedWalls - act.cells.length);
  } else if(act.type === 'cannon'){
    const idx = cannons.findIndex(c=>c.gx===act.gx && c.gy===act.gy);
    if(idx>=0){
      cannons.splice(idx,1);
      markCannonFootprint(act.gx, act.gy, false);
    }
    state.bricks += 6;
  }
  // Restore piece queue
  checkFort();
  currentPiece = act.prevCurrentPiece ? act.prevCurrentPiece.map(p=>p.slice()) : null;
  nextPiece = act.prevNextPiece ? act.prevNextPiece.map(p=>p.slice()) : null;
  if(studying())showStep();
  hideNotice();
  drawCurrentPreview();
  updateHUD();
  draw();
  updateUndoBtnState();
}



const plan=[
  // Complete all four corners with eight straight wall pieces.
  [6,3,4,1],[10,3,4,1],[14,3,1,4],[14,7,1,4],
  [11,11,4,1],[7,11,4,1],[6,8,1,4],[6,4,1,4],[7,6,2,2],[12,7,2,2]
];
function studying(){
  return lesson&&state.wave===1&&state.phase==='build'&&placementHistory.length<plan.length;
}
function showStep(){
  if(!studying())return;
  const [gx,gy,w,h]=plan[placementHistory.length];
  if(w===2)selectTool('cannon');
  else {
    currentPiece=[0,1,2,3].map(i=>w===4?[i,0]:[0,i]);
    selectTool('wall');
    drawCurrentPreview();
  }
  if(keyboard)updateHover((gx+w/2)*tile,(gy+h/2)*tile);
}
function onPlan(gx,gy){
  if(!studying())return false;
  const [x,y,w,h]=plan[placementHistory.length];
  return gx>=x&&gy>=y&&gx<x+w&&gy<y+h;
}
function instructions(){
  const label=$('keys');
  if(state.phase==='battle'){
    label.textContent=state.wave%4?'Your guns fire automatically':'Flagship wave · Watch for fire';
  }else if(studying()){
    const i=placementHistory.length;
    label.textContent=(i>=8?'Place a cannon on the gold target':i===7?
      'Seal the last corner':i>=2?'Fill the bright gold blocks':'Tap the gold blocks to build');
  }else if(lesson&&state.wave===1&&placementHistory.length===plan.length){
    label.textContent='Choose Defend to meet the fleet.';
  }else if(state.wave===2&&lesson&&placementHistory.length===0)label.textContent='Free build · Patch gaps and add more guns';
  else if(selectedTool==='patch')label.textContent='Fill a gap or clear a fire';
  else if(selectedTool==='cannon')label.textContent='Place inside the walls · 2 × 2';
  else if(state.wave===1&&walls.length===0)label.textContent='Build a ring with room for two cannons';
  else if(isKeepEnclosed()&&!cannons.some(c=>c.enclosed))label.textContent='Add a cannon inside your walls';
  else if(!state.bricks)label.textContent='No bricks left · Undo or defend';
  else label.textContent=IS_MOBILE?'Drag to aim · Lift to place':'Click to place · R rotates · Z undoes';
  $('rotateBtn').disabled=studying()||!currentPiece;
  for(const button of $('tools').children)button.disabled=studying()&&button.dataset.type!==selectedTool;
}
function updateHUD(){
  const building=state.phase==='build';
  function value(id,text){
    const el=$(id);
    if(el.textContent!==String(text))el.textContent=text;
  }
  value('bricks',state.bricks);
  value('keep',state.keepHP);
  value('wave',Math.min(MAX_WAVES,state.wave)+'/'+MAX_WAVES);
  value('score',computeScore().toLocaleString('en-US'));
  value('phase',studying()?'Lesson':building?'Build':'Defend');
  value('timer',building?(studying()?(placementHistory.length+1)+'/10':formatTime(buildTimer)):state.remaining+' left');
  $('timer').classList.toggle('urgent',building&&!studying()&&buildTimer<10);
  if(!building){
    const ready=cannons.filter(c=>c.enclosed).length;
    value('seal',(ready===1?'1 cannon':ready+' cannons')+' firing');
  }
  if(noticeUntil>0&&state.time>=noticeUntil)hideNotice();
  if(breachUntil>0&&state.time>=breachUntil)checkFort();
}
function buttons(){
  const fight=state.phase==='battle';
  toolbar.classList.toggle('fighting',fight);
  $('battle').hidden=!fight;
  $('tools').hidden=finishTurnBtn.parentElement.hidden=fight;
  instructions();
  updateUndoBtnState();
  resize();
}
function resize(){
  if(shell.hidden)return;
  const availW=playfield.clientWidth-14;
  const availH=playfield.clientHeight-14;
  const oldTile=tile,wasVertical=vertical;
  vertical=availH>availW;
  tile=Math.max(6,Math.floor(Math.min(availW/(vertical?ROWS:COLS),availH/(vertical?COLS:ROWS))));
  if(tile!==oldTile){
    const f=tile/oldTile;
    for(const obj of [...ships,...bullets]){
      obj.x*=f;obj.y*=f;
      if(obj.orbitRadius)obj.orbitRadius*=f;
      if(obj.distanceLeft)obj.distanceLeft*=f;
    }
  }
  if(tile!==oldTile||wasVertical!==vertical)holding=hoverCell=null;
  pixelRatio=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  const w=(vertical?ROWS:COLS)*tile,h=(vertical?COLS:ROWS)*tile;
  canvas.style.width=w+'px';
  canvas.style.height=h+'px';
  canvas.width=Math.round(w*pixelRatio);
  canvas.height=Math.round(h*pixelRatio);
  drawCurrentPreview();
  draw();
}
function gridToPx(gx, gy){ return { x: gx*tile + tile/2, y: gy*tile + tile/2 }; }
function worldToGrid(x,y){ return { gx: Math.floor(x/tile), gy: Math.floor(y/tile) }; }

function createOccupancyGrid(){
  return Array.from({ length: ROWS }, ()=>Array(COLS).fill(false));
}
function resetOccupancy(){
  occupancy = createOccupancyGrid();
  for(const w of walls){
    if(w.gx>=0 && w.gx<COLS && w.gy>=0 && w.gy<ROWS){
      occupancy[w.gy][w.gx] = true;
    }
  }
  for(const c of cannons){
    markCannonFootprint(c.gx, c.gy, true);
  }
}
function setOccupiedCell(gx, gy, value){
  if(gy<0 || gy>=ROWS || gx<0 || gx>=COLS) return;
  occupancy[gy][gx] = value;
}
function markCannonFootprint(gx, gy, value){
  for(let dy=0; dy<2; dy++){
    for(let dx=0; dx<2; dx++){
      setOccupiedCell(gx+dx, gy+dy, value);
    }
  }
}
function burnCell(gx, gy, opts = {}){
  if(gx<0 || gy<0 || gx>=COLS || gy>=ROWS) return;
  const { enforceSpacing = false } = opts;
  if(enforceSpacing){
    const placement = findSpacedBurnCell(gx, gy);
    if(!placement) return;
    gx = placement.gx;
    gy = placement.gy;
  }
  burnedCells.add(`${gx},${gy}`);
}

function findSpacedBurnCell(gx, gy){
  const maxRadius = Math.max(COLS, ROWS);
  for(let radius=0; radius<maxRadius; radius++){
    for(let dy=-radius; dy<=radius; dy++){
      for(let dx=-radius; dx<=radius; dx++){
        if(Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if(nx<0 || ny<0 || nx>=COLS || ny>=ROWS) continue;
        if(isCellBurned(nx, ny)) continue;
        let tooClose = false;
        for(const key of burnedCells){
          const [bxStr, byStr] = key.split(',');
          const bx = Number(bxStr), by = Number(byStr);
          if(Math.max(Math.abs(bx-nx), Math.abs(by-ny)) < 2){
            tooClose = true;
            break;
          }
        }
        if(!tooClose){
          return { gx: nx, gy: ny };
        }
      }
    }
  }
  return null;
}
function isCellBurned(gx, gy){
  if(gx<0 || gy<0 || gx>=COLS || gy>=ROWS) return false;
  return burnedCells.has(`${gx},${gy}`);
}
function clearBurnedCells(){ burnedCells.clear(); }

function inKeep(gx, gy){ return gx>=keepRect.x && gy>=keepRect.y && gx<keepRect.x+keepRect.w && gy<keepRect.y+keepRect.h; }
function inKeepRing(gx, gy){
  // 1-tile ring around the 3x3 keep: bounding box expanded by 1, excluding the keep itself
  const x0 = keepRect.x - 1, y0 = keepRect.y - 1;
  const x1 = keepRect.x + keepRect.w, y1 = keepRect.y + keepRect.h;
  if (gx < x0 || gy < y0 || gx > x1 || gy > y1) return false;
  return !inKeep(gx, gy);
}
function occupied(gx, gy){
  if (inKeep(gx,gy)) return true;
  if(isCellBurned(gx, gy)) return true;
  if(!occupancy || gy<0 || gy>=ROWS || gx<0 || gx>=COLS) return false;
  return occupancy[gy][gx];
}

// Check if there is a wall exactly at the given grid cell
function hasWallAt(gx, gy){
  for (const w of walls){ if (w.gx===gx && w.gy===gy) return true; }
  return false;
}

function rotatePiece(piece){
  const rotated = piece.map(([x,y])=>[-y,x]);
  let minX = Infinity, minY = Infinity;
  for(const [x,y] of rotated){ if(x<minX) minX=x; if(y<minY) minY=y; }
  return rotated.map(([x,y])=>[x-minX, y-minY]);
}

// Compute bounding box for a piece and a centered anchor for placement
function pieceBounds(piece){
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for(const [x,y] of piece){
    if(x<minX) minX=x; if(y<minY) minY=y;
    if(x>maxX) maxX=x; if(y>maxY) maxY=y;
  }
  return { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}
function centeredAnchorForPiece(piece, centerGX, centerGY){
  if(onPlan(centerGX,centerGY)){
    const [gx,gy]=plan[placementHistory.length];
    return {gx,gy};
  }
  const b = pieceBounds(piece);
  // Place the top-left so the piece's bounding-box center aligns to the hovered cell
  const gx = centerGX - Math.floor(b.w/2) - b.minX;
  const gy = centerGY - Math.floor(b.h/2) - b.minY;
  return { gx, gy };
}

function canPlacePiece(gx, gy, piece){
  if(state.bricks < piece.length) return false;
  for(const [dx,dy] of piece){
    const x = gx+dx, y = gy+dy;
    if(x<0||y<0||x>=COLS||y>=ROWS) return false;
    if(occupied(x,y)) return false;
  }
  return true;
}

function canPlaceCannon(gx, gy){
  const cost = 6;
  if (state.bricks < cost) return false;
  // Ensure 2x2 footprint is within bounds
  if (gx<0 || gy<0 || gx+1>=COLS || gy+1>=ROWS) return false;
  // Check all 4 cells for occupancy (includes keep overlap)
  for (let dx=0; dx<2; dx++){
    for (let dy=0; dy<2; dy++){
      if (occupied(gx+dx, gy+dy)) return false;
    }
  }
  return true;
}

// Choose the 2x2 cannon top-left so the cannon's CENTER is nearest to the pointer
function bestCannonAnchorForPointer(){
  if(hoverCell&&onPlan(hoverCell.gx,hoverCell.gy)){
    const [gx,gy]=plan[placementHistory.length];
    return {gx,gy};
  }
  // Fallback to hovered cell if we don't have precise pointer
  const fallback = hoverCell ? { gx: hoverCell.gx, gy: hoverCell.gy } : { gx: 0, gy: 0 };
  if (hoverX == null || hoverY == null || tile <= 0) return fallback;
  const cx = hoverX / tile; // desired center in grid units
  const cy = hoverY / tile;
  const centerGX = Math.round(cx);
  const centerGY = Math.round(cy);
  const clamp = (v, min, max)=> Math.max(min, Math.min(max, v));
  const gxMin = 0, gyMin = 0, gxMax = COLS - 2, gyMax = ROWS - 2;

  let best = { gx: fallback.gx, gy: fallback.gy, d2: Number.POSITIVE_INFINITY, valid: false };
  // Stay close to the pointer so an obstructed gun cannot jump over a wall.
  for (let r = 0; r <= 1; r++){
    for (let dy = -r; dy <= r; dy++){
      for (let dx = -r; dx <= r; dx++){
        const tlx = clamp(centerGX + dx - 1, gxMin, gxMax);
        const tly = clamp(centerGY + dy - 1, gyMin, gyMax);
        const ccx = tlx * tile + tile; // center pixel of 2x2 footprint
        const ccy = tly * tile + tile;
        const d2 = (ccx - hoverX) * (ccx - hoverX) + (ccy - hoverY) * (ccy - hoverY);
        const ok = d2<=tile*tile*1.86 && canPlaceCannon(tlx, tly);
        if (ok){
          if (!best.valid || d2 < best.d2){ best = { gx: tlx, gy: tly, d2, valid: true }; }
        } else if (!best.valid && d2 < best.d2){
          // keep closest even if invalid, as a visual fallback
          best = { gx: tlx, gy: tly, d2, valid: false };
        }
      }
    }
    if (best.valid) break; // stop early if we found a valid nearest
  }
  return { gx: best.gx, gy: best.gy };
}

function placeWall(gx, gy){
  if(!currentPiece) return false;
  if(!canPlacePiece(gx, gy, currentPiece)) return false;
  for(const [dx,dy] of currentPiece){
    const x = gx+dx, y = gy+dy;
    walls.push({ gx:x, gy:y, hp:60, placedAt: state.time });
    setOccupiedCell(x, y, true);
  }
  state.bricks -= currentPiece.length;
  state.placedWalls += currentPiece.length;
  return true;
}

function canPatch(gx,gy){
  return state.bricks>=2 && gx>=0 && gx<COLS && gy>=0 && gy<ROWS &&
    !inKeep(gx,gy) && !occupancy[gy][gx];
}

function placeCannon(gx, gy){
  const cost = 6;
  if (!canPlaceCannon(gx, gy)) return false;
  state.bricks-=cost;
  const angle=Math.atan2(gy+1-ROWS/2,gx+1-COLS/2);
  cannons.push({gx,gy,cd:0,enclosed:false,angle});
  markCannonFootprint(gx, gy, true);
  return true;
}

// Compute enclosed cells via flood fill from the map edges, treating ONLY walls as blockers
let breach = [], breachUntil = -1;
function checkFort(){
  computeEnclosedMask();
  const count = cannons.filter(c=>c.enclosed).length;
  const secure = isKeepEnclosed();
  seal.classList.toggle('secure',secure);
  seal.textContent = (secure ? 'Keep sealed' : 'Keep exposed')+' · '+count+'/'+cannons.length+' cannons ready';
  breachUntil=-1;
  instructions();
}
function computeEnclosedMask(){
  const parent = Array.from({length:ROWS},()=>Array(COLS).fill(null));
  // Initialize grids
  const blocked = Array.from({length: ROWS}, ()=>Array(COLS).fill(false));
  const reachable = Array.from({length: ROWS}, ()=>Array(COLS).fill(false));
  // Walls block
  for(const w of walls){ if(w.gx>=0 && w.gx<COLS && w.gy>=0 && w.gy<ROWS){ blocked[w.gy][w.gx] = true; } }
  // Keep and cannons do NOT block; they are treated as empty spaces for flood fill
  // Multi-source BFS from edges for non-blocked tiles
  const q = [];
  for(let x=0; x<COLS; x++){
    if(!blocked[0][x]){ reachable[0][x]=true; q.push([x,0]); }
    if(!blocked[ROWS-1][x]){ reachable[ROWS-1][x]=true; q.push([x,ROWS-1]); }
  }
  for(let y=0; y<ROWS; y++){
    if(!blocked[y][0]){ reachable[y][0]=true; q.push([0,y]); }
    if(!blocked[y][COLS-1]){ reachable[y][COLS-1]=true; q.push([COLS-1,y]); }
  }
  while(q.length){
    const [x,y] = q.shift();
    // 8-directional connectivity so diagonal gaps leak (not enclosed)
    const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    for(const [dx,dy] of dirs){
      const nx=x+dx, ny=y+dy;
      if(nx<0||ny<0||nx>=COLS||ny>=ROWS) continue;
      if(blocked[ny][nx] || reachable[ny][nx]) continue;
      parent[ny][nx]=[x,y];
      reachable[ny][nx] = true;
      q.push([nx,ny]);
    }
  }
  const enclosed = Array.from({length: ROWS}, ()=>Array(COLS).fill(false));
  for(let y=0; y<ROWS; y++){
    for(let x=0; x<COLS; x++){
      if(blocked[y][x]) continue; // walls not colored
      // Keep tiles are tinted too when enclosed to show area behind the castle
      if(!reachable[y][x]) enclosed[y][x] = true;
    }
  }
  enclosedMask = enclosed;
  breach = [];
  if (!isKeepEnclosed()){
    let step = [keepRect.x+1,keepRect.y+1];
    while(step) { breach.push(step); step=parent[step[1]][step[0]]; }
  }
  // mark cannons: require their full 2x2 footprint to be enclosed
  for(const c of cannons){
    let ok = true;
    for(let dy=0; dy<2; dy++){
      for(let dx=0; dx<2; dx++){
        const yy = c.gy+dy, xx = c.gx+dx;
        if(yy<0||yy>=ROWS||xx<0||xx>=COLS || !enclosedMask[yy][xx]){ ok=false; break; }
      }
      if(!ok) break;
    }
    c.enclosed = ok;
  }
}

function isKeepEnclosed(){
  if(!enclosedMask) return false;
  for(let y=keepRect.y; y<keepRect.y+keepRect.h; y++){
    for(let x=keepRect.x; x<keepRect.x+keepRect.w; x++){
      if(!enclosedMask[y][x]) return false;
    }
  }
  return true;
}

function drawEnclosedOverlay(){
  if(!enclosedMask) return;
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#6fffd6';
  for(let y=0; y<ROWS; y++){
    for(let x=0; x<COLS; x++){
      if(enclosedMask[y][x]){
        ctx.fillRect(x*tile, y*tile, tile, tile);
      }
    }
  }
  ctx.restore();
}


function updateHover(x,y){
  hoverX=x;hoverY=y;
  hoverCell=worldToGrid(x,y);
}
function acceptPiece(){
  if(!hoverCell)return;
  if(studying()&&!onPlan(hoverCell.gx,hoverCell.gy)){
    notify('Tap a gold square to follow the plan');
    return;
  }
  if(!canPlaceAtHover()){
    const cost=selectedTool==='cannon'?6:selectedTool==='patch'?2:currentPiece?.length||1;
    notify(cost>state.bricks?'You need '+cost+' bricks':isCellBurned(hoverCell.gx,hoverCell.gy)?
      'Use Patch to clear the fire':selectedTool==='cannon'?'Find four clear squares inside the walls':
      selectedTool==='wall'?'No room · Rotate or try Patch':'Choose an empty or burned square');
    return;
  }
  hideNotice();
  finalizePlacement();
}
function finalizePlacement(){
  if(!running || state.phase !== 'build' || !hoverCell) return;
  let placed = false;
  // Snapshot piece queue pre-placement for Undo
  const prevCur = currentPiece ? currentPiece.map(p=>p.slice()) : null;
  const prevNext = nextPiece ? nextPiece.map(p=>p.slice()) : null;
  if(selectedTool === 'wall'){
    if(!currentPiece) return;
    const anchor = centeredAnchorForPiece(currentPiece, hoverCell.gx, hoverCell.gy);
    // compute cells to record for undo before placing
    const cells = currentPiece.map(([dx,dy])=>({ gx: anchor.gx+dx, gy: anchor.gy+dy }));
    placed = placeWall(anchor.gx, anchor.gy);
    if(placed){
      placementHistory.push({ type:'wall', cells, cost: cells.length, prevCurrentPiece: prevCur, prevNextPiece: prevNext });
    }
  }
  else if(selectedTool==='patch'){
    const {gx,gy}=hoverCell;
    if (!canPatch(gx,gy)) return;
    const burned=burnedCells.delete(gx+','+gy);
    walls.push({gx,gy,hp:60,placedAt:state.time});
    setOccupiedCell(gx,gy,true);
    state.bricks-=2;
    state.placedWalls++;
    placementHistory.push({type:'wall',cells:[{gx,gy}],cost:2,burned,prevCurrentPiece:prevCur,prevNextPiece:prevNext});
    placed=true;
  }
  else {
    const anchor = bestCannonAnchorForPointer();
    placed = placeCannon(anchor.gx, anchor.gy);
    if(placed){
      placementHistory.push({ type:'cannon', gx: anchor.gx, gy: anchor.gy, prevCurrentPiece: prevCur, prevNextPiece: prevNext });
    }
  }
  if(placed){
    checkFort();
    if(selectedTool==='wall'){
      advancePiece();
    } else {
      if(currentPiece && currentPiece.length > state.bricks) currentPiece = genPiece(state.bricks);
      if(nextPiece && nextPiece.length > state.bricks){ nextPiece = genPiece(state.bricks); }
      drawCurrentPreview();
    }
    showStep();
    instructions();
    updateHUD();
    draw();
    updateUndoBtnState();
  }
}



function pick(tool){
  if(studying()||state.phase!=='build'||!running)return;
  selectTool(tool);
  hideNotice();
}
function rotateWall(){
  if(studying()||!currentPiece||!running||state.phase!=='build')return;
  selectTool('wall');
  currentPiece=rotatePiece(currentPiece);
  drawCurrentPreview();
}
function locate(e){
  const r=canvas.getBoundingClientRect(),x=e.clientX-r.x,y=e.clientY-r.y;
  if(x<0||y<0||x>=r.width||y>=r.height){hoverCell=null;return;}
  if(vertical)updateHover(y,ROWS*tile-x-.001);
  else updateHover(x,y);
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
  if(e.button===2){rotateWall();return;}
  if(!running||state.phase!=='build'||e.button!==0||!e.isPrimary)return;
  keyboard=false;
  canvas.setPointerCapture(e.pointerId);
  holding=e.pointerId;
  locate(e);
};
canvas.onpointermove=e=>{
  if(!e.isPrimary||!running||state.phase!=='build')return;
  if(holding===e.pointerId||e.pointerType==='mouse'){
    keyboard=false;
    locate(e);
  }
};
canvas.onpointerleave=()=>{if(holding===null&&!keyboard)hoverCell=null;};
canvas.onpointerup=e=>{
  if(e.pointerId!==holding)return;
  holding=null;
  locate(e);
  acceptPiece();
  if(e.pointerType!=='mouse')hoverCell=null;
};
canvas.onlostpointercapture=canvas.onpointercancel=e=>{
  if(e.pointerId===holding)holding=hoverCell=null;
};
$('tools').onclick=e=>{
  const button=e.target.closest('.tool');
  if(button)pick(button.dataset.type);
};
undoBtn.onclick=undoLast;
finishTurnBtn.onclick=defend;
$('rotateBtn').onclick=rotateWall;
function updateSpeed(value){
  speed=value;
  $('speed').textContent=speed+'× speed';
  $('speed').setAttribute('aria-pressed',speed===2);
}
$('speed').onclick=()=>updateSpeed(3-speed);
window.addEventListener('keydown',e=>{
  if(!running||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('dialog'))return;
  const key=e.key.toLowerCase();
  if(key==='escape'){e.preventDefault();pause();return;}
  if(state.phase!=='build')return;
  const m={arrowright:[1,0],arrowleft:[-1,0],arrowup:[0,-1],arrowdown:[0,1]}[key];
  if(m){
    e.preventDefault();
    canvas.focus({preventScroll:true});
    keyboard=true;
    const cell=hoverCell||{gx:10,gy:7};
    const x=cell.gx+(vertical?m[1]:m[0]);
    const y=cell.gy+(vertical?-m[0]:m[1]);
    updateHover((Math.max(0,Math.min(COLS-1,x))+.5)*tile,(Math.max(0,Math.min(ROWS-1,y))+.5)*tile);
    return;
  }
  if(e.repeat)return;
  if(key==='w')pick('wall');
  else if(key==='c')pick('cannon');
  else if(key==='p')pick('patch');
  else if(key==='z')undoLast();
  else if(key==='r')rotateWall();
  else if(!e.target.closest('button,a')){
    if(key==='enter'){e.preventDefault();acceptPiece();}
    else if(key===' '){e.preventDefault();defend();}
  }
});
function formatTime(t){
  const sec = Math.max(0, Math.ceil(t));
  const m = Math.floor(sec/60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2,'0')}`;
}



// The simulation stays 21 × 15. Rotate just the drawing and undo that
// rotation at the origin of each upright model, label and light.
function upright(x,y){
  ctx.save();ctx.translate(x,y);
  if(vertical)ctx.rotate(-Math.PI/2);
}
function field(name,frame,size,x=0,y=0){
  return sculptures.draw(ctx,name,'field',frame,x-size/2,y-size/2,size);
}
function shade(x,y,w,h,strength=.55){
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,.01,0,0,1);
  g.addColorStop(0,'rgba(32,13,8,'+strength+')');
  g.addColorStop(.56,'rgba(39,24,10,'+.71*strength+')');
  g.addColorStop(1,'#341b1700');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}
function flare(x,y,r,tint,amount){
  ctx.save();
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.max(0,Math.min(1,amount));
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#fff8cd');g.addColorStop(.22,tint);g.addColorStop(1,tint+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
const textures=new Map();
function wallTexture(exposed,hp=60){
  const damage=hp<=16?2:hp<=38?1:0;
  const key=exposed+damage*16;
  if(textures.has(key))return textures.get(key);
  const c=document.createElement('canvas');
  c.width=c.height=96;
  const g=c.getContext('2d');
  function block(x,y,w,h,colour){
    const r=Math.max(1,Math.min(5,h*.25));
    const grad=g.createLinearGradient(x,y,x+w*.35,y+h);
    for(const [i,col] of colour.entries())grad.addColorStop(i/(colour.length-1),col);
    g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=grad;g.fill();
    g.lineWidth=2;g.strokeStyle='#522d1c';g.stroke();
    g.save();g.clip();
    g.fillStyle='#fff0b68c';g.fillRect(x,y+1,w,3);
    g.fillStyle='#53181363';g.fillRect(x,y+h-5,w,5);
    g.restore();
  }
  const left=exposed&1?4:0,right=exposed&2?4:0,top=exposed&4?6:-6,bottom=exposed&8?25:6;
  g.fillStyle='#582f1e';g.fillRect(left,top,96-left-right,94-top);
  if(exposed&8){
    block(3,65,47,28,['#e39e4c','#95512b','#773822']);
    block(50,65,42,28,['#edb56d','#b97233','#8a4625']);
  }
  const w=96-left-right;
  const height=96-top-bottom;
  block(left,top,w,height,['#e0aa61','#d88b3c','#9b5827']);
  const row=height*.47;
  for(const [x,span] of [[left+2,w*.46],[left+w*.48,w*.5]]){
    block(x,top+3,span,row,['#fff0a9','#e7ad62','#d89953']);
  }
  block(left+2,top+row+3,w-4,height-row-6,['#ffe3a3','#efbc6e','#d59645']);
  if(exposed&4)block(left+5,top-2,w*.42,row+1,['#fff0be','#fed98d','#e4a250']);
  if(exposed&8)block(left+w*.56,top+row-3,w*.395,row+6,['#fff5bd','#ffc676','#bd773d']);
  if(damage){
    g.lineWidth=4+damage;g.strokeStyle='#592e1f';
    g.beginPath();g.moveTo(52,3);g.lineTo(29,24);g.lineTo(55,41);g.lineTo(40,54);
    if(damage===2){g.lineTo(48,61);g.lineTo(27,94);g.moveTo(54,40);g.lineTo(88,58);}
    g.stroke();
    g.fillStyle=damage===2?'#73231241':'#74290924';
    g.fillRect(0,0,96,96);
  }
  textures.set(key,c);
  return c;
}
function drawWalls(){
  const layout=new Set(walls.map(w=>w.gy*COLS+w.gx));
  const has=(x,y)=>x>=0&&y>=0&&x<COLS&&y<ROWS&&layout.has(x+y*COLS);
  const sides=vertical?[[0,1],[0,-1],[-1,0],[1,0]]:[[-1,0],[1,0],[0,-1],[0,1]];
  for(const {gx,gy,hp,placedAt} of walls){
    const age=state.time-(placedAt||0);
    const lift=sculptures.still.matches?0:Math.max(0,1-age*4);
    let edge=0;
    for(let k=0;k<4;k++)if(!has(gx+sides[k][0],gy+sides[k][1]))edge|=1<<k;
    const {x,y}=gridToPx(gx,gy);
    upright(x,y);
    if(edge&8){
      ctx.fillStyle='#351b136b';
      ctx.fillRect(-tile*.47,tile*.38,tile*.94,tile*.21);
    }
    if(lift>0){
      ctx.strokeStyle='rgba(255,225,135,'+lift+')';ctx.lineWidth=tile*.078;
      ctx.beginPath();ctx.arc(0,0,tile*(1.13-.71*lift),0,TAU);ctx.stroke();
      ctx.scale(1+.32*lift,1+.32*lift);ctx.translate(0,-tile*.19*lift);
    }
    ctx.drawImage(wallTexture(edge,hp),-tile/2,-tile/2,tile+.28,tile+.28);
    ctx.restore();
  }
}
function drawBackground(){
  const w=COLS*tile,h=ROWS*tile;
  if(images.courtyard.naturalWidth)ctx.drawImage(images.courtyard,0,0,w,h);
  ctx.fillStyle='#0a482b45';ctx.fillRect(0,0,w,h);
  if(state.phase==='build'){
    ctx.beginPath();
    for(let i=1;i<COLS;i++){ctx.moveTo(i*tile,0);ctx.lineTo(i*tile,h);}
    for(let i=1;i<ROWS;i++){ctx.moveTo(0,i*tile);ctx.lineTo(w,i*tile);}
    ctx.lineWidth=1;ctx.strokeStyle='#17342187';ctx.stroke();
    ctx.save();ctx.translate(.78,.78);
    ctx.strokeStyle='#faffb744';ctx.stroke();ctx.restore();
    if(studying())drawPlan();
    else if(state.wave===1&&!isKeepEnclosed()&&placementHistory.length<5){
      ctx.save();
      ctx.setLineDash([.28*tile,.15*tile]);
      ctx.lineWidth=1.8;ctx.strokeStyle='#fff1a999';
      ctx.strokeRect(6.5*tile,3.5*tile,8*tile,8*tile);
      ctx.restore();
    }
  }
  drawEnclosedOverlay();
  upright(w/2,h/2);
  shade(0,tile*.67,tile*2.21,tile*1.12,.84);
  field('keep',sculptures.still.matches?0:Math.floor(state.time*12)%24,4.06*tile,0,-.22*tile);
  if(state.keepHP<KEEP_MAX_HP||state.phase==='battle'){
    const pct=state.keepHP/KEEP_MAX_HP;
    const height=Math.max(4,tile*.142);
    ctx.fillStyle='#2e1a15';ctx.fillRect(-tile*1.45,1.32*tile,2.9*tile,height+2);
    ctx.fillStyle=pct>.48?'#60ffc0':'#ff8650';
    ctx.fillRect(-tile*1.45+1,1.32*tile+1,(2.9*tile-2)*pct,height);
  }
  if(state.hitAt!=null&&state.time-state.hitAt<.18)flare(0,0,2*tile,'#ff5123',.85-(state.time-state.hitAt)*4);
  ctx.restore();
}
function drawPlan(){
  const step=placementHistory.length;
  const [gx,gy,w,h]=plan[step];
  ctx.save();
  for(let i=step+1;i<plan.length;i++){
    const [x,y,a,b]=plan[i];
    ctx.fillStyle=i<8?'#0c333b44':'#0c424b66';
    ctx.fillRect(x*tile,y*tile,a*tile,b*tile);
    ctx.strokeStyle='#fffbe59e';
    ctx.setLineDash([tile*.21,tile*.15]);ctx.lineWidth=1.5;
    ctx.strokeRect(x*tile+1,y*tile+1,a*tile-2,b*tile-2);
  }
  ctx.setLineDash([]);
  ctx.fillStyle='#ffe86da9';ctx.fillRect(gx*tile,gy*tile,tile*w,tile*h);
  ctx.lineWidth=tile*.105;ctx.strokeStyle='#422618';ctx.strokeRect(gx*tile,gy*tile,tile*w,tile*h);
  ctx.strokeStyle='#ffefb0';ctx.strokeRect(gx*tile+2,gy*tile+2,tile*w-4,tile*h-4);
  const a=(gx+w/2)*tile,b=(gy+h/2)*tile;
  const pulse=sculptures.still.matches?.5:Math.cos(state.time*5)*.42+.5;
  flare(a,b,1.21*tile,'#ffce28',.55*pulse);
  upright(a,b);ctx.fillStyle='#673514';ctx.font='800 '+Math.max(11,tile*.56)+'px Outfit';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(step+1),0,0);
  ctx.restore();
  ctx.restore();
}


function drawBurned(){
  for(const key of burnedCells){
    const [x,y]=key.split(',').map(Number);
    if(inKeep(x,y))continue;
    upright((x+.5)*tile,(y+.5)*tile);
    ctx.fillStyle='#3e1e14c7';ctx.fillRect(-tile*.46,-tile*.46,tile*.92,tile*.92);
    const t=sculptures.still.matches?0:Math.sin(state.time*7.41+x*7+y*3);
    for(let i=0;i<3;i++){
      ctx.fillStyle=['#c62c16','#ff8e13','#ffec7d'][i];
      ctx.beginPath();
      const radius=tile*(.345-i*.093);
      ctx.moveTo(0,tile*.368);
      ctx.quadraticCurveTo(-radius*1.61,tile*.276,-radius*.49,-radius);
      ctx.quadraticCurveTo(radius*.22,.12*tile,radius*.73,-radius*1.6+t*tile*.153);
      ctx.quadraticCurveTo(radius*1.1,tile*.271,0,tile*.368);ctx.fill();
    }
    flare(0,.13*tile,tile*.74,'#ff7611',.63+t*.12);ctx.restore();
  }
}
function drawCannons(){
  for(const c of cannons){
    const a=c.angle+(vertical?Math.PI/2:0);
    // Compensate for foreshortening when choosing the 3D gun heading.
    const yaw=Math.atan2(-Math.cos(a)*Math.sin(.896),Math.sin(a));
    const i=(Math.round(yaw*72/TAU)+72)%72;
    upright((c.gx+1)*tile,(c.gy+1)*tile);
    shade(0,.36*tile,tile*1.32,tile*.813,.62);
    ctx.beginPath();ctx.arc(0,0,tile*.97,0,TAU);
    ctx.fillStyle='#472619b3';ctx.fill();
    ctx.lineWidth=tile*.092;ctx.strokeStyle=c.enclosed?'#77ffca':'#ff6442';ctx.stroke();
    const recoil=sculptures.still.matches?0:Math.max(0,1-((state.time-(c.shot??-1))*6.5));
    const vx=Math.cos(a),vy=Math.sin(a);
    field('gun',i,2.71*tile,-vx*tile*.22*recoil,(-vy*.22*recoil-.074)*tile);
    if(recoil)flare(vx*tile,(vy-.22)*tile,.79*tile,'#ffa532',recoil);
    ctx.restore();
  }
}
const airframes={basic:['raider',2.99],airship:['skiff',2.48],dreadnought:['lion',3.43],boss:['reaper',4.7]};
function drawShips(){
  const all=[...ships].sort((a,b)=>vertical?a.x-b.x:a.y-b.y);
  for(const s of all){
    const [name,w]=airframes[s.shipType];
    const size=w*tile;
    const showLeft=vertical?s.vy>0:s.vx<0;
    const frame=sculptures.still.matches?0:Math.floor(state.time*12+s.serial*7)%24;
    upright(s.x,s.y);
    shade(tile*.13,size*.387,size*.41,size*.098);
    field(name,frame+(showLeft?24:0),size);
    if(s.hp<s.maxHp||s.isBoss){
      const barW=size*.62,H=Math.max(3,tile*.093),offset=-.476*size;
      ctx.fillStyle='#271317';ctx.fillRect(-barW/2-1,offset-1,barW+2,H+2);
      ctx.fillStyle=s.isBoss?'#ffb65e':'#ff6954';ctx.fillRect(-barW/2,offset,barW*s.hp/s.maxHp,H);
    }
    ctx.restore();
  }
}
const bursts=[];
function impact(x,y,force,tint){
  if(sculptures.still.matches)return;
  bursts.push({x:x/tile,y:y/tile,t:state.time,force,tint});
}
function drawBursts(){
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i],q=(state.time-b.t)/(.235+.165*b.force);
    if(q>=1){bursts.splice(i,1);continue;}
    upright(b.x*tile,b.y*tile);
    const w=tile*b.force;
    flare(0,0,w*(q+1),b.tint,1-q);
    ctx.globalAlpha=1-q;
    ctx.lineWidth=Math.max(1.5,tile*.081);
    for(let k=0;k<11;k++){
      const t=k*2.391;
      const d=(1-(1-q)**2)*w*(.55+.125*(k%6));
      const x=d*Math.cos(t),y=d*Math.sin(t);
      ctx.beginPath();ctx.moveTo(.75*x,.75*y+q*q*tile);ctx.lineTo(x,y+q*q*tile);
      ctx.strokeStyle=k%2?b.tint:'#fff5bb';ctx.stroke();
    }
    ctx.restore();
  }
}
function drawBullets(){
  for(const b of bullets){
    const big=b.variant==='fireball',ally=b.owner==='cannon';
    const r=tile*(big?.39:ally?.151:.184);
    const hue=ally?'#ffe583':'#ff6a21';
    ctx.save();
    ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
    const g=ctx.createLinearGradient(-5*r,0,0,0);
    g.addColorStop(0,hue+'00');g.addColorStop(1,hue+'d9');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-r*5,0);ctx.lineTo(0,-r);ctx.lineTo(0,r);ctx.fill();
    ctx.fillStyle=big?'#ffb300':ally?'#4c3221':'#341320';
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.strokeStyle=hue;ctx.lineWidth=tile*.053;ctx.stroke();
    ctx.fillStyle=ally?'#ffeab5':'#ff9b71';ctx.beginPath();ctx.arc(-r*.33,-r*.3,r*.42,0,TAU);ctx.fill();
    if(big)flare(0,0,tile*.95,hue,.98);
    ctx.restore();
  }
}
function drawPreview(){
  if(state.phase!=='build'||!hoverCell)return;
  if(studying()&&!onPlan(hoverCell.gx,hoverCell.gy))return;
  const valid=canPlaceAtHover(),gun=selectedTool==='cannon';
  const piece=gun?[[0,0],[1,0],[0,1],[1,1]]:selectedTool==='wall'?currentPiece:[[0,0]];
  if(!piece)return;
  const anchor=gun?bestCannonAnchorForPointer():centeredAnchorForPiece(piece,hoverCell.gx,hoverCell.gy);
  for(const [dx,dy] of piece){
    const {x,y}=gridToPx(anchor.gx+dx,anchor.gy+dy);
    upright(x,y);
    if(!gun){
      ctx.globalAlpha=.8;
      ctx.drawImage(wallTexture(15),-tile*.5,-tile*.5,tile,tile);
      ctx.globalAlpha=1;
    }
    ctx.fillStyle=valid?'#24ffc548':'#ff473e80';
    ctx.strokeStyle=valid?'#85ffcf':'#ff583c';
    ctx.lineWidth=Math.max(1.7,tile*.087);
    ctx.fillRect(-tile*.5,-tile*.5,tile,tile);ctx.strokeRect(-tile*.46,-tile*.46,tile*.92,tile*.92);
    ctx.restore();
  }
  if(gun){
    upright((anchor.gx+1)*tile,(anchor.gy+1)*tile);
    ctx.globalAlpha=valid?.95:.56;field('gun',60,tile*2.63);
    ctx.restore();
  }
}
function draw(){
  if(shell.hidden)return;
  sculptures.begin();
  ctx.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(vertical){ctx.translate(ROWS*tile,0);ctx.rotate(Math.PI/2);}
  drawBackground();
  drawWalls();
  drawBurned();
  drawCannons();
  drawShips();
  drawBullets();
  drawBursts();
  drawPreview();
  if(state.phase==='build'&&state.time<breachUntil&&breach.length){
    ctx.save();ctx.beginPath();
    for(const [x,y] of breach)ctx.lineTo((x+.5)*tile,(y+.5)*tile);
    ctx.strokeStyle='#5c1118';ctx.lineWidth=tile*.25;ctx.stroke();
    ctx.setLineDash([tile*.32,tile*.16]);ctx.lineDashOffset=-state.time*tile;
    ctx.strokeStyle='#ff7559';ctx.lineWidth=tile*.16;ctx.stroke();
    ctx.restore();
  }
}

function spawnWave(){
  const stageIndex = Math.min(Math.max(0, state.wave - 1), STAGE_DEFINITIONS.length - 1);
  const stagePlan = STAGE_DEFINITIONS[stageIndex] || STAGE_DEFINITIONS[STAGE_DEFINITIONS.length - 1];
  const delay = Math.max(400, 1100 - state.wave * 120);
  const interWaveDelay = Math.max(1200, delay * 2);

  const spawnQueue = [];
  stagePlan.waves.forEach((wave, waveIdx) => {
    for (const [typeKey, count] of Object.entries(wave)) {
      const shipType = ENEMY_SHIP_TYPES[typeKey];
      if (!shipType || count <= 0) continue;
      for (let i = 0; i < count; i++) {
        spawnQueue.push({ type: typeKey });
      }
    }
    if (waveIdx < stagePlan.waves.length - 1) {
      spawnQueue.push({ pause: true, duration: interWaveDelay });
    }
  });
  if (stagePlan.boss) {
    spawnQueue.push({ type: 'boss' });
  }

  let queueIndex = 0;
  state.remaining=spawnQueue.filter(slot=>!slot.pause).length;

  function spawnShipOfType(type, spawn){
    const baseSpd = 28 + state.wave*6;
    const baseHp = 80 + state.wave*30;
    const spd = baseSpd * (type.speedMultiplier || 1);
    let hpMultiplier = type.hpMultiplier || 1;
    if(type.isBoss){
      const returns = STAGE_DEFINITIONS.slice(0,stageIndex).filter(stage=>stage.boss).length;
      hpMultiplier *= 1 + .5 * returns;
    } else {
      // Toughen up the standard fleet by 50%
      hpMultiplier *= 1.5;
    }
    const hp = Math.round(baseHp * hpMultiplier);
    const fireCdMultiplier = type.fireCdMultiplier || 1;
    const initialCd = (1.2 + Math.random()*1.2) * ENEMY_FIRE_RATE_MULT * fireCdMultiplier;
    const ship = {
      x: spawn.x,
      y: spawn.y,
      vx: spawn.vx,
      vy: spawn.vy,
      spd,
      hp,
      maxHp: hp,
      cd: initialCd,
      fireCdMultiplier,


      shipType: type.id,
      serial:queueIndex,
      mode: 'approach',
      orbitAngle: null,
      orbitDir: 0,
      orbitRadius: 0,
      lastTargetType: null
    };
    if(type.isBoss){
      ship.isBoss = true;
      ship.fireballRateMultiplier = type.fireballRateMultiplier || 1.5;
      ship.fireballCd = initialCd * ship.fireballRateMultiplier;
    }
    ships.push(ship);
    if(state.phase!=='battle'){ state.phase='battle'; updateHUD(); }
  }

  function computeSpawn(){
    const side = Math.floor(Math.random()*4);
    let x,y; const target = gridToPx(keepRect.x+(keepRect.w-1)/2, keepRect.y+(keepRect.h-1)/2);
    const pad = tile*0.5;
    if(side===0){ x = -pad; y = Math.random()*ROWS*tile; }
    else if(side===1){ x = COLS*tile+pad; y = Math.random()*ROWS*tile; }
    else if(side===2){ x = Math.random()*COLS*tile; y = -pad; }
    else { x = Math.random()*COLS*tile; y = ROWS*tile+pad; }
    const dx = target.x - x, dy = target.y - y; const d = Math.hypot(dx,dy)||1;
    return { x, y, vx: dx/d, vy: dy/d };
  }

  function spawnNext(){
    if(!spawning){
      spawnTimer=null;
      return;
    }
    if(queueIndex >= spawnQueue.length){
      spawnTimer=null;
      spawning=false;
      return;
    }
    const entry = spawnQueue[queueIndex++];
    if(entry.pause){
      spawnTimer = { step:spawnNext, left:entry.duration/1000 };
      return;
    }
    const type = ENEMY_SHIP_TYPES[entry.type] || ENEMY_SHIP_TYPES.basic;
    spawnShipOfType(type, computeSpawn());
    spawnTimer = { step:spawnNext, left:delay/1000 };
  }

  // Spawn first immediately so the battle phase starts as soon as enemies appear
  spawnNext();
}

function aimCannons(dt){
  if(!ships.length){
    for (const c of cannons) c.cd=Math.max(0,c.cd-dt);
    return;
  }
  // Resolve a volley together so an entire battery does not waste
  // its salvo on the same nearly defeated ship.
  const incoming = new Map();
  for(const c of cannons){
    c.cd = c.cd>0 ? c.cd-dt : 0;
    if(c.cd>0) continue;
    // Only cannons inside enclosed regions may fire
    if(!c.enclosed) continue;
    // target nearest ship; cannon center is middle of its 2x2 footprint
    const px = c.gx*tile + tile, py = c.gy*tile + tile;
    let best=null, bestD=Infinity;
    for(const s of ships){
      if ((incoming.get(s)||0)>=s.hp) continue;
      const d = Math.hypot(s.x-px, s.y-py);
      if(d<bestD){ best=s; bestD=d; }
    }
    if(best && bestD < tile*8){
      // Lead the shot by its flight time. Use the same circular path as
      // shipsAct for close targets so a fast orbit cannot evade forever.
      incoming.set(best,(incoming.get(best)||0)+34);
      const speed = 260, flight = bestD / (speed*tile/40);
      let x = best.x, y = best.y;
      if (best.mode==='orbit' && best.orbitRadius) {
        const turn = best.orbitDir*best.spd*.85*tile/40*flight/best.orbitRadius;
        const pivot = gridToPx(keepRect.x+1,keepRect.y+1);
        x = pivot.x + Math.cos(best.orbitAngle+turn)*best.orbitRadius;
        y = pivot.y + Math.sin(best.orbitAngle+turn)*best.orbitRadius;
      } else {
        const lead = best.spd*tile/40*flight;
        x += best.vx*lead; y += best.vy*lead;
      }
      c.shot=state.time;
      c.angle = Math.atan2(y-py,x-px);
      bullets.push({x:px,y:py,vx:Math.cos(c.angle),vy:Math.sin(c.angle),spd:speed,dmg:34,owner:'cannon'});
      // Preserve fractional frames when a battery fires continuously.
      c.cd = .4 + Math.min(0,c.cd);
    }
  }
}

function shipsAct(dt){
  const keepCenter = gridToPx(keepRect.x+(keepRect.w-1)/2, keepRect.y+(keepRect.h-1)/2);
  const orbitTriggerRadius = tile * 4.5;
  const keepFireRange = tile * 6.75;
  const wallPriorityRange = tile * 5.5;
  for(const s of ships){
    if(!s.mode) s.mode = 'approach';
    const { gx, gy } = worldToGrid(s.x, s.y);
    const overWall = hasWallAt(gx, gy);
    const keepDx = keepCenter.x - s.x;
    const keepDy = keepCenter.y - s.y;
    let keepDist = Math.hypot(keepDx, keepDy) || 1;

    if(s.mode !== 'orbit' && keepDist <= orbitTriggerRadius){
      s.mode = 'orbit';
      s.orbitRadius = Math.max(tile * 3.2, keepDist);
      s.orbitAngle = Math.atan2(s.y - keepCenter.y, s.x - keepCenter.x);
      const cross = s.vx * keepDy - s.vy * keepDx;
      s.orbitDir = cross >= 0 ? 1 : -1;
      if(!s.orbitDir) s.orbitDir = Math.random() < 0.5 ? 1 : -1;
    }

    if(s.mode === 'orbit'){
      const radius = s.orbitRadius || Math.max(tile * 3.2, keepDist);
      const tangentialSpeed = s.spd * 0.85 * tile/40;
      const angularStep = (tangentialSpeed / radius) * dt;
      s.orbitAngle = (s.orbitAngle ?? Math.atan2(s.y - keepCenter.y, s.x - keepCenter.x)) + angularStep * s.orbitDir;
      const cosA = Math.cos(s.orbitAngle);
      const sinA = Math.sin(s.orbitAngle);
      s.x = keepCenter.x + cosA * radius;
      s.y = keepCenter.y + sinA * radius;
      s.vx = -sinA * s.orbitDir;
      s.vy = cosA * s.orbitDir;
      keepDist = radius;
    } else {
      const dirLen = keepDist;
      s.vx = keepDx / dirLen;
      s.vy = keepDy / dirLen;
      const speedMul = overWall ? 0.25 : (keepDist <= orbitTriggerRadius ? 0.6 : 1);
      s.x += s.vx * s.spd * dt * speedMul * tile/40;
      s.y += s.vy * s.spd * dt * speedMul * tile/40;
      keepDist = Math.hypot(keepCenter.x - s.x, keepCenter.y - s.y) || keepDist;
    }

    s.cd -= dt;
    if(typeof s.fireballCd === 'number'){ s.fireballCd = Math.max(0, s.fireballCd - dt); }
    if(s.cd<=0){
      const canHitKeep = keepDist <= keepFireRange;
      let target = null;
      let td = Infinity;
      let nearestWall = null;
      let nearestWallDist = Infinity;
      for(const w of walls){
        const p = gridToPx(w.gx, w.gy);
        const d = Math.hypot(p.x - s.x, p.y - s.y);
        if(d < nearestWallDist){
          nearestWallDist = d;
          nearestWall = { x: p.x, y: p.y, type:'wall', ref:w };
        }
      }
      if(nearestWall){
        target = nearestWall;
        td = nearestWallDist;
      }
      if(canHitKeep){
        const keepTarget = { x: keepCenter.x, y: keepCenter.y, type:'keep' };
        const wantKeep = s.mode === 'orbit' && s.lastTargetType !== 'keep';
        if(!target){
          target = keepTarget;
          td = keepDist;
        } else if(wantKeep || keepDist <= td * 0.85 || td > wallPriorityRange){
          target = keepTarget;
          td = keepDist;
        }
      }

      const fireCdMul = s.fireCdMultiplier || 1;
      if(target && td < tile*9){
        s.lastTargetType = target.type;
        const dx = target.x - s.x;
        const dy = target.y - s.y;
        const L = Math.hypot(dx,dy) || 1;
        const vx = dx / L;
        const vy = dy / L;
        bullets.push({ x:s.x, y:s.y, vx, vy, spd: 220, dmg: 22, owner:'ship' });
        const nextCd = (1.6 + Math.random()*1.2) * ENEMY_FIRE_RATE_MULT * fireCdMul;
        s.cd = nextCd;
        if(s.isBoss && s.fireballCd<=0){
          bullets.push({ x:s.x, y:s.y, vx, vy, spd: 200, dmg: 26, owner:'ship', variant:'fireball', distanceLeft:td });
          const slowMul = s.fireballRateMultiplier || 1.5;
          s.fireballCd = nextCd * slowMul;
        }
      } else {
        s.cd = 0.5 * ENEMY_FIRE_RATE_MULT * fireCdMul;
      }
    }
  }
}

function moveBullets(dt){ for(const b of bullets){ b.x += b.vx*b.spd*dt*tile/40; b.y += b.vy*b.spd*dt*tile/40; } }

function handleCollisions(){
  // bullet vs ships / walls / keep
  const cannonHitRadius = tile * 0.625;
  for(const b of bullets){
    // out of bounds
    if(b.x < -40 || b.y < -40 || b.x > COLS*tile+40 || b.y > ROWS*tile+40){ b.dead=true; continue; }
    if(b.owner==='cannon'){
      for(const s of ships){ if(!s.dead && Math.hypot(s.x-b.x, s.y-b.y) < cannonHitRadius){ s.hp-=b.dmg;b.dead=true;
        impact(b.x,b.y,s.hp<=0?1.21:.38,'#ffb12f');
        if(s.hp<=0){s.dead=true;state.kills++;state.remaining--;}  break; } }
    } else { // ship bullet
      const isFireball = b.variant === 'fireball';
      // walls
      for(const w of walls){
        const p = gridToPx(w.gx, w.gy);
        if(Math.hypot(p.x-b.x, p.y-b.y) < tile*0.6){
          w.hp -= isFireball ? b.dmg * 2 : b.dmg;
          impact(p.x,p.y,w.hp<=0?.91:.4,'#ff7a26');
          if(isFireball) burnCell(w.gx, w.gy);
          b.dead=true;
          break;
        }
      }
      // cannons (fireball only)
      if(!b.dead && isFireball){
        for(let i=cannons.length-1;i>=0;i--){
          const c = cannons[i];
          const cx = (c.gx + 1) * tile;
          const cy = (c.gy + 1) * tile;
          if(Math.hypot(cx-b.x, cy-b.y) < tile){
            impact(cx,cy,1.24,'#ff5a29');
            cannons.splice(i,1);
            markCannonFootprint(c.gx, c.gy, false);
            for(let dy=0; dy<2; dy++){
              for(let dx=0; dx<2; dx++){
                burnCell(c.gx+dx, c.gy+dy);
              }
            }
            b.dead = true;
            break;
          }
        }
      }
      if(!b.dead){ // keep
        const kc = gridToPx(keepRect.x+(keepRect.w-1)/2, keepRect.y+(keepRect.h-1)/2);
        if(Math.hypot(kc.x-b.x, kc.y-b.y) < tile*1.2){
          state.hitAt=state.time;
          state.keepHP = Math.max(0, state.keepHP - b.dmg);
          if(isFireball){
            for(let dy=0; dy<keepRect.h; dy++){
              for(let dx=0; dx<keepRect.w; dx++){
                burnCell(keepRect.x+dx, keepRect.y+dy);
              }
            }
          }
          b.dead = true;
          if(state.keepHP<=0) gameOver('destroyed');
        }
      }
      // Missed fireballs travel to their target zone before igniting turf.
      if(isFireball && !b.dead && (b.distanceLeft-=b.spd*dt*tile/40)<=0){
        const { gx, gy } = worldToGrid(b.x, b.y);
        burnCell(gx, gy, { enforceSpacing: true });
        b.dead = true;
      }
    }
  }
  // cleanup
  for(let i=bullets.length-1;i>=0;i--){ if(bullets[i].dead) bullets.splice(i,1); }
  for(let i=walls.length-1;i>=0;i--){
    if(walls[i].hp<=0){
      const removed = walls.splice(i,1)[0];
      if(removed){ setOccupiedCell(removed.gx, removed.gy, false); }
    }
  }
  for(let i=ships.length-1;i>=0;i--){ if(ships[i].dead) ships.splice(i,1); }
}

// Phase control
let buildTimer = BUILD_TIME; let spawning = false; let waveDoneCheck=0; let spawnTimer = null;

function startBuild(){
  // Ensure any pending spawns are cancelled before starting build
  spawnTimer=null;
  spawning=false;
  state.phase = 'build';
  buildTimer = ((state.wave === 1) ? FIRST_BUILD_TIME : BUILD_TIME) * TIME_FACTOR;
  state.bricks = 60;
  selectTool('wall');
  initPieces();
  // reset enclosed markers
  enclosedMask = null;
  for(const c of cannons){ c.enclosed = false; }
  // clear undo history for the new build phase
  placementHistory.length = 0;
  resetOccupancy();
  hideNotice();
  showStep();
  checkFort();
  buttons();
  updateHUD();
  updateUndoBtnState();
}
function startBattle(){
  // Begin spawning; phase flips to 'battle' (Attack) on first enemy spawn
  spawnTimer=null;
  // Compute which cells (and cannons) are enclosed before battle
  computeEnclosedMask();
  // If the keep is not enclosed at the end of the build phase, end the game
  if(!isKeepEnclosed()){ gameOver('not_enclosed'); return; }
  if(!cannons.some(c=>c.enclosed)){gameOver('unarmed');return;}
  hideNotice();holding=hoverCell=null;
  spawning = true; spawnWave(); buttons();updateHUD();
  updateUndoBtnState();
}

function updatePhase(dt){
  if(state.phase==='build'){
    if(!studying())buildTimer -= dt;
    if(buildTimer<=0){ if(!spawning){ startBattle(); } }
  } else if(state.phase==='battle'){
    if (spawnTimer && (spawnTimer.left-=dt)<=0) spawnTimer.step();
    // Once the last round is spent, an unarmed fort cannot beat a live fleet.
    if((ships.length||state.remaining)&&!cannons.some(c=>c.enclosed)&&!bullets.some(b=>b.owner==='cannon')){
      gameOver('unarmed');return;
    }
    // When all ships killed, no bullets, and no more spawns, next wave
    waveDoneCheck += dt;
    if(waveDoneCheck>0.5){
      waveDoneCheck=0;
      if(!spawning && ships.length===0 && bullets.length===0){
        state.wave++;
        if(state.wave > MAX_WAVES){ victory(); return; }
        state.keepHP=Math.min(KEEP_MAX_HP,state.keepHP+24);
        startBuild();
      }
    }
  }
}

function computeScore(){
  const base = (state.wave-1) * 200 + state.kills * 15 + state.placedWalls;
  return Math.max(0, Math.floor(base + state.keepHP));
}



const manual={
  keep:['Sunstone','Keep','Protect all nine squares. Leave clear space for cannon batteries, then seal every wall corner to keep the pirates out.','500 health','Repairs 24 between waves'],
  gun:['Sun gun','Cannon','A green ring at the end of the build phase arms the cannon for this wave. Put one on each side of your keep.','6 bricks','34 damage every 0.4 seconds'],
  skiff:['Skiff','Scout','Fast and lightly armored. Overlap cannon ranges so it can’t slip between volleys.','2× speed','From wave 2'],
  raider:['Raider','Pirate ship','The striped fleet bombards nearby walls. Add a second wall outside your first to slow its approach.','Normal speed','From wave 1'],
  lion:['Lion','Dreadnought','Heavy armor and rapid broadsides. Keep several guns covering each side and watch for cracks in the stone.','1.5× hull','From wave 3'],
  reaper:['Reaper','Flagship','Fireballs destroy cannons and leave burning ground. Patch puts the fire out. The second flagship has 50% more health.','1.5× speed','Waves 4 and 8']
};
function chooseFigure(name){
  sculptures.inspect(name);
  for(const b of $('specimens').children)b.setAttribute('aria-pressed',String(b.dataset.id===name));
  const info=manual[name];
  $('figure').textContent=info[0];
  $('category').textContent=info[1];
  $('description').textContent=info[2];
  $('details').replaceChildren();
  for(const v of info.slice(3)){
    const d=document.createElement('dd');d.textContent=v;$('details').append(d);
  }
}
for(const id of sculptures.roster){
  const b=document.createElement('button'),image=new Image();
  b.dataset.id=id;
  image.alt='';
  image.src='assets/armory/'+id+'/portrait.webp';
  b.append(image,manual[id][0]);
  b.onclick=()=>chooseFigure(id);
  $('specimens').append(b);
}
let paused=false;
function freeze(){
  if(!running)return;
  paused=true;running=false;holding=hoverCell=null;
  soundtrackAudio?.pause();
}
function resume(){
  if(!paused||gameOverHandled)return;
  paused=false;running=true;
  last=performance.now();
  if(soundtrackAudio&&!soundtrackMuted)soundtrackAudio.play().catch(()=>{});
}
function openBook(dialog){
  freeze();
  if(dialog===$('enemyRef'))chooseFigure('raider');
  if(dialog===$('howTo'))dialog.querySelector('.tap').textContent=paused?'Resume':'Got it';
  dialog.showModal();
}
for(const panel of [$('howTo'),$('enemyRef')]){
  panel.addEventListener('cancel',e=>{e.preventDefault();panel.close();resume();});
  for(const button of panel.querySelectorAll('.close,.tap,.close-guide'))button.onclick=()=>{
    panel.close();resume();
  };
}
$('armoryBtn').onclick=()=>openBook($('enemyRef'));
$('howToBtn').onclick=()=>openBook($('howTo'));
$('browse').onclick=()=>{$('howTo').close();openBook($('enemyRef'));};
function showResult(title,summary){
  $('scores').hidden=paused;
  $('status').textContent='Wave '+Math.min(state.wave,MAX_WAVES)+' of 8  ·  '+computeScore().toLocaleString()+' points';
  $('result').textContent=title;
  $('summary').textContent=summary;
  $('next').textContent=paused?'Resume':'Play again';
  $('end').showModal();
}
function pause(){
  if(!running)return;
  freeze();
  showResult('Paused',state.phase==='build'?'The building timer is stopped.':'The battle is on hold.');
}
$('pauseBtn').onclick=pause;
$('end').addEventListener('cancel',e=>{
  e.preventDefault();
  if(paused){$('end').close();resume();}
});
$('next').onclick=()=>{
  $('end').close();
  if(paused)resume();
  else start(lesson);
};
$('quit').onclick=()=>{
  $('end').close();results.reset();
  running=paused=false;
  soundtrackAudio?.pause();
  shell.hidden=true;
  $('intro').hidden=false;
  document.body.classList.add('lobby');
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function finish(title,message){
  if(gameOverHandled)return;
  gameOverHandled=true;running=false;paused=false;
  soundtrackAudio?.pause();
  showResult(title,message);
  results.offer(computeScore());
}
function gameOver(reason='destroyed'){
  if(reason==='unarmed')finish('No active cannons','The fleet is still attacking. Enclose at least two cannons so you can fight back if one falls.');
  else if(reason==='not_enclosed')finish('Walls breached','Time ran out. Choose Defend while building to reveal a gap, then close it with Patch.');
  else finish('The keep fell','You brought down '+state.kills+' ships. Try another line of walls beyond the first.');
}
function victory(){finish('The bastion holds!',state.kills+' ships defeated. The harbor is safe.');}
function start(guided=false){
  if(running)return;
  shell.hidden=false;
  $('intro').hidden=true;
  document.body.classList.remove('lobby');
  sculptures.stage();
  if(soundtrackAudio&&!soundtrackMuted)soundtrackAudio.play().catch(()=>{});
  ensureSoundtrack();
  results.reset();
  lesson=guided;
  paused=gameOverHandled=spawning=keyboard=false;
  updateSpeed(1);
  spawnTimer=holding=hoverCell=null;
  waveDoneCheck=0;
  Object.assign(state,{bricks:60,keepHP:KEEP_MAX_HP,wave:1,kills:0,placedWalls:0,time:0,hitAt:null});
  walls.length=cannons.length=ships.length=bullets.length=bursts.length=placementHistory.length=0;
  clearBurnedCells();
  selectTool('wall');
  last=performance.now();
  running=true;
  startBuild();
}
$('overlay').onclick=()=>start(false);
$('lesson').onclick=()=>start(true);
function step(interval){
  dt=interval;
  state.time+=dt;
  if(state.phase==='battle'){
    aimCannons(dt);shipsAct(dt);moveBullets(dt);handleCollisions();
  }
  if(running)updatePhase(dt);
}
function loop(ts){
  if($('enemyRef').open)sculptures.present(ts);
  if(running){
    const elapsed=Math.max(0,Math.min(.1,(ts-last)/1000));
    last=ts;
    let remain=elapsed*(state.phase==='battle'?speed:1);
    while(remain>0&&running){
      const slice=Math.min(1/60,remain);
      const before=state.phase;
      step(slice);
      remain-=slice;
      if(state.phase!==before)break;
    }
    updateHUD();
    draw();
  }
  requestAnimationFrame(loop);
}
if('ResizeObserver' in window)new ResizeObserver(resize).observe(playfield);
window.addEventListener('resize',resize);
requestAnimationFrame(loop);
