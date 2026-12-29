'use strict';

// Save only a stage entrance, never a partially looted fight. Replaying that
// stage also restores its starting score, health and consumables together.
let checkpoint = null;
let checkpointOnDisk = false;

function saveProgress() {
  const p = state.player;
  if (!p || p.hp <= 0 || state.cheats.lockScoreToZero || state.levelIndex < 1) return;
  const stats = fighter => ({
    id:fighter.charData.id, hp:fighter.hp, power:fighter.power,
    pellets:fighter.superPellets, recharge:fighter.specialCooldown,
    recovery:fighter.specialCooldownMax, venting:fighter.emergencyVentingCooldown
  });
  const partner = state.companions[0];
  const drone = state.scarlettBrambleDrone;
  checkpoint = {
    version:1, stage:state.levelIndex, score:state.score,
    leader:{ ...stats(p), level:p.level, xp:p.xp, choices:p.choices.slice() },
    partner:partner ? stats(partner) : null,
    drone:drone?.hp > 0 ? { hp:drone.hp, level:drone.level, xp:drone.xp,
      evolved:drone.type === 'scarlettViciousVercosus' } : null
  };
  try {
    localStorage.setItem(SAVE_SLOT_KEY, JSON.stringify(checkpoint));
    checkpointOnDisk = true;
  } catch {
    checkpointOnDisk = false;
  }
}

function clearProgress() {
  checkpoint = null;
  checkpointOnDisk = false;
  try { localStorage.removeItem(SAVE_SLOT_KEY); } catch { /* Optional storage. */ }
}

function loadProgress() {
  let data;
  try { data = JSON.parse(localStorage.getItem(SAVE_SLOT_KEY)); }
  catch { return null; }
  const inRange = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  const validFighter = f => characters.some(c=>c.id === f?.id) && inRange(f.hp,0,5000) &&
    inRange(f.power,0,1000) && Number.isInteger(f.pellets) && inRange(f.pellets,0,SUPER_PELLETS_REQUIRED) &&
    [f.recharge, f.recovery, f.venting].every(v=>inRange(v,0,36000));
  if (data?.version !== 1 || !Number.isInteger(data.stage) || !inRange(data.stage,1,CAMPAIGN_STAGE_LIMIT-1) ||
      !inRange(data.score,0,10000000)) return null;
  const {leader:p, partner, drone} = data;
  if (!validFighter(p) || !p.hp || !Number.isInteger(p.level) || !inRange(p.level,1,MAX_LEVEL) ||
      !inRange(p.xp,0,xpToNext(p.level)) || !Array.isArray(p.choices) || p.choices.length >= p.level) return null;
  const pool = CHARACTER_UPGRADES[p.id];
  let last = 1;
  for (const step of p.choices) {
    const card = pool.find(c=>c.id === step?.id);
    if (!card || !Number.isInteger(step.level) ||
        !inRange(step.level, Math.max(last,card.requiresLevel || 2),p.level)) return null;
    last = step.level;
  }
  // On entering stage six the picker may still be open.
  const recruitment = Math.min(...COMPANION_RECRUIT_STAGE_INDEXES);
  if (partner ? data.stage < recruitment || !validFighter(partner) || partner.id === p.id :
      data.stage > recruitment) return null;
  if (drone && (![p.id,partner?.id].includes('scarlett-glumpkin') ||
      !Number.isInteger(drone.level) || !inRange(drone.level,1,SCARLETT_DRONE_MAX_STAGE) ||
      !inRange(drone.hp,0,5000) || !inRange(drone.xp,0,10000000))) return null;
  return data;
}

function restoreProgress(data) {
  // Use the same stat gains and card effects as normal play. In particular,
  // a max-health card's place in the order affects subsequent level bonuses.
  const apply = (fighter,saved) => {
    fighter.hp = clamp(saved.hp,0,fighter.maxHp);
    fighter.power = clamp(saved.power,0,fighter.maxPower);
    fighter.superPellets = saved.pellets;
    fighter.specialCooldown = saved.recharge;
    fighter.specialCooldownMax = saved.recovery;
    fighter.emergencyVentingCooldown = saved.venting;
    return fighter;
  };
  const {leader, partner, drone} = data;
  const p = state.player;
  const pool = CHARACTER_UPGRADES[leader.id];
  for (let i=2; i<=leader.level; i++) {
    p.level = i;
    applyAutoLevelGains(p,i);
    for (const step of leader.choices) {
      if (step.level === i) learnTechnique(p,pool.find(c=>c.id === step.id));
    }
  }
  p.xp = leader.xp;
  apply(p,leader);
  if (partner) {
    const ally = createCompanion(characters.find(c=>c.id===partner.id),0,data.stage);
    state.companions.push(apply(ally,partner));
  }
  if (drone) {
    const owner = [p,...state.companions].find(f=>f.charData.id==='scarlett-glumpkin');
    const ally = createScarlettBrambleDrone(owner,drone.evolved);
    scaleScarlettBrambleDroneForLevel(ally,drone.level);
    ally.hp = clamp(drone.hp,0,ally.maxHp);
    ally.xp = drone.xp;
    state.scarlettBrambleDrone = ally;
  }
}
