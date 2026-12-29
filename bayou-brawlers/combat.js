'use strict';

// This classic script shares the stage's fixed 60 Hz clock. Every delayed hit
// carries its fighter so that a recruit uses their own cards and health pool.
const BAYOU_SPIRITS = new Set(['chainedSpirit', 'vengefulGhost', 'curiousSpirit', 'silentOne',
  'lurkerInTheHalls', 'arrogance', 'malice', 'disgust', 'revulsion', 'ladyWorthington']);
const BAYOU_DEMONS = new Set(['lesserDemon', 'skulkingDemon', 'succubus']);
const isSpirit = e => BAYOU_SPIRITS.has(e.type) || isEnemyPhasing(e);
const reachesSpirit = p => hasUpgrade(p, 'spirit-mastery') ||
  hasUpgrade(p, 'ghost-hunters-aim') || hasUpgrade(p, 'demon-slayer');
const canStrike = (p, e) => e.hp > 0 && !e.untargetable && !(e.invulnFrames > 0)
  && (!isEnemyPhasing(e) || reachesSpirit(p)) && canPlayerAffectEnemy(e);
const liveParty = () => [state.player, ...state.companions].filter(p => p && p.hp > 0);

function learnTechnique(player, card) {
  if (!player || !card || player.level < (card.requiresLevel || 1)) return false;
  if (!card.repeatable && hasUpgrade(player, card.id)) return false;
  if (card.id === 'dancers-step' && getPlayerDodgeChance(player) >= .5) return false;
  if (!player.isCompanion) player.choices.push({level:player.level, id:card.id});
  player.selectedUpgrades.add(card.id);
  player.upgradeRanks[card.id] = getUpgradeRank(player, card.id) + 1;
  if (card.id === 'reinforced-plating' || card.id === 'thick-hide') {
    const bonus = Math.round(player.maxHp * .2);
    player.maxHp += bonus;
    healPlayer(bonus, player);
  }
  return true;
}

function defenseMultiplier(p, hazard) {
  let factor = 1;
  if (hazard && (hasUpgrade(p, 'permafrost-boots') || hasUpgrade(p, 'float-step') ||
      hasUpgrade(p, 'thornproof-gloves'))) factor *= .65;
  if (hasUpgrade(p, 'steel-sheriff')) factor *= .8;
  if (p.sentryTimer > 0 && hasUpgrade(p, 'gyro-stabilizers')) factor *= .6;
  if (p.veilTimer > 0) factor *= .55;
  if (p.overchargeTimer > 0) factor *= .4;
  if ((p.stun > 0 || p.nervesTimer > 0) && hasUpgrade(p, 'possum-nerves')) factor *= .55;
  if (p.hp < p.maxHp / 2 && hasUpgrade(p, 'cold-blooded')) factor *= .65;
  if (p.block || p.shieldTimer > 0) factor *= .45;
  if (p.charData.id === 'shunky-rooster' && hasLevel(p, 5)) factor *= .9;
  return factor;
}

function onBrawlerHit(p, damage) {
  if (hasUpgrade(p, 'power-dynamo')) addPower(p, Math.min(12, damage * .8));
  if (hasUpgrade(p, 'ice-in-the-veins')) {
    for (const e of state.enemies) {
      const frozen = e.statuses?.FREEZE;
      if (frozen?.duration > 0) frozen.duration = Math.min(480, frozen.duration + 60);
    }
  }
  p.hurtPose = 10;
}

function damageCompanion(p, amount, source = null, hazard = false) {
  if (!p || p.hp <= 0 || isPlayerInvulnerable(p)) return;
  if (Math.random() < getPlayerDodgeChance(p)) {
    spawnDodgedText(p);
    return;
  }
  let damage = (amount + getEnemySpecialDamageBonus(source)) * ENEMY_DAMAGE_MULTIPLIER;
  if (source?.statuses?.WEAKEN) damage *= 1 - source.statuses.WEAKEN.magnitude;
  damage *= defenseMultiplier(p, hazard);
  p.hp = Math.max(0, p.hp - damage);
  p.animationSignals.hurt = true;
  onBrawlerHit(p, damage);
  maybeTriggerEmergencyVenting(p);
  if (p.hp <= 0) playPlayerSfx(p, 'killed');
}

function movementMultiplier(p, dx) {
  let factor = p.flowTimer > 0 ? 1.35 : 1;
  if (p.frenzyTimer > 0 && hasUpgrade(p, 'predator-rush')) factor *= 1.35;
  if (dx && hasUpgrade(p, 'gator-lunge') && state.enemies.some(e =>
      e.hp > 0 && dx * (e.x - p.x) > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= 350)) factor *= 1.22;
  return factor;
}

function onDefeat(p, e) {
  if (!p || p.hp <= 0) return;
  if (hasUpgrade(p, 'power-recycler')) addPower(p, 5);
  if (hasUpgrade(p, 'field-research') && e.statuses?.POISON?.duration > 0) addPower(p, 6);
  if (hasUpgrade(p, 'swamp-hunger')) healPlayer(p.maxHp * .04, p);
  if (hasUpgrade(p, 'sadists-grace') && Math.random() < .4) healPlayer(p.maxHp * .06, p);
}

function recordHits(p, count) {
  if (count <= 0) return;
  const was = p.comboHits;
  p.comboHits += count;
  p.comboTimer = hasUpgrade(p, 'spirit-mastery') ? 210 : 120;
  if (hasUpgrade(p, 'mischief-energy') && p.comboHits >= 5) addPower(p, count * 2);
  if (p !== state.player) return;
  for (const [goal, power, xp] of [[10, 5, 20], [20, 10, 45]]) {
    if (was < goal && p.comboHits >= goal) {
      addPower(p, power);
      addXp(p, xp);
    }
  }
}

function attackStats(p, heavy) {
  const has = id => hasUpgrade(p, id);
  const tuning = getCharacterTuning(p);
  let damage = p.attackPower * (heavy ? tuning.heavy * getHeavyDamageMultiplier(p) :
    tuning.light * getBasicDamageMultiplier(p));
  let range = tuning.range + (heavy ? 60 : 40);
  let bonusPush = 0;
  let bonusStun = 0;
  let targets = heavy ? 2 : 1;
  let speed = 1;
  let spread = 1;
  if (heavy) {
    if (has('fairy-flurry') || has('hot-chamber')) damage *= 1.35;
    if (has('cryo-knockback') || has('twinkling-blowback') || has('botanical-recoil')) bonusPush += 26;
    if (has('savage-chomp') || has('concussive-round')) bonusPush += 48;
    if (has('smashing-beam')) bonusPush += 18;
    if (has('cruel-crack') || has('bone-crunch')) bonusStun += 50;
    if (has('sweeping-staff')) { range += 40; targets++; }
    if (has('knockdown')) { bonusPush += 33; bonusStun += 40; }
    if (has('volatile-seeds')) spread = 1.5;
  } else {
    if (has('penetrating-beam') || has('hunters-precision') || has('hardened-rounds') ||
        has('powerful-bite')) damage *= 1.3;
    if (has('long-lash') || has('extended-reach')) range += 36;
    if (has('staggering-blast') || has('lockjaw')) bonusStun += 24;
    if (has('momentum-multiplier') || has('rapid-strikes') || has('faster-draw')) speed = .75;
    if (has('glitter-burst') || has('wider-scatter')) spread = 1.4;
    if (has('flow-state')) targets++;
    if (p.loaderTimer > 0) speed *= .6;
  }
  // A spray or dust cloud should always reach a pair of nearby foes.
  if (['billy-boxby', 'green-fairy', 'scarlett-glumpkin'].includes(p.charData.id)) targets++;
  if (has('master-of-the-bayou-path')) targets++;
  if (p.tempestTimer > 0 && has('tornado-staff')) { range += 80; targets += 2; }
  return { damage, range, bonusPush, bonusStun, targets, speed, spread };
}

function strikeMultiplier(p, e, heavy) {
  const has = id => hasUpgrade(p, id);
  let multiplier = 1;
  if (heavy) {
    if (has('icebreaker') && e.statuses?.FREEZE) multiplier *= 2;
    if (has('corrosive-dust') && e.statuses?.POISON) multiplier *= 1.6;
    if (has('execution-stroke') && e.hp <= e.maxHp * .35) multiplier *= 1.8;
  } else {
    if (has('snap-frost') && (e.statuses?.SLOW || e.statuses?.FREEZE)) multiplier *= 1.5;
    if (has('sweet-sting') && !isCharmed(e)) multiplier *= 1.35;
  }
  if (has('blood-scent') && e.hp < e.maxHp) multiplier *= 1.28;
  return multiplier;
}

function attackCooldown(p, heavy, air = false) {
  const id = p.charData.id;
  const baseFrames = id === 'shunky-rooster' ? (heavy ? 76 : 43) :
    heavy ? getHeavyAttackCooldownFrames(id, air, !!p.isCompanion) :
    getBasicAttackCooldownFrames(id, !!p.isCompanion);
  let frames = baseFrames * attackStats(p, heavy).speed;
  if (heavy && hasUpgrade(p, 'auto-loader')) {
    p.loaderTimer = 180;
    frames *= .78;
  }
  return Math.max(9, Math.round(frames));
}

// Quick and heavy consume one recovery. Magic has its own recharge. A held
// quick button stays quick, and it never masks a newly pressed special.
function handleAttacks() {
  const p = state.player;
  if (!p || p.actionLock > 0 || p.stun > 0 || p.block) return;
  const direction = input.left ? -1 : input.right ? 1 : p.attackFacing;
  if (input.special && p.specialCooldown <= 0 && hasLevel(p, 3) && p.power >= SPECIAL_COST) {
    const superReady = hasLevel(p, 5) && p.power >= p.maxPower && p.superPellets >= SUPER_PELLETS_REQUIRED;
    p.attackFacing = p.facing = direction;
    p.specialCooldown = p.specialCooldownMax = superReady ? 360 : 210;
    p.actionLock = superReady ? 32 : 23;
    p.animationSignals.special = true;
    addPower(p, -(superReady ? SUPER_COST : SPECIAL_COST));
    if (superReady) {
      p.superPellets = 0;
      updateSuperOrbHud(p);
    }
    playPlayerSfx(p, 'attackSpecial');
    castCharacterAbility(p, superReady);
    return;
  }
  if (!(input.power || input.fast) || p.attackCooldown > 0) return;
  const heavy = !!input.power;
  p.attackFacing = p.facing = direction;
  const recovery = attackCooldown(p, heavy, p.z > 0);
  p.attackCooldown = p.powerCooldown = p.attackCooldownMax = p.powerCooldownMax = recovery;
  p.animationSignals.attack = true;
  playPlayerSfx(p, heavy ? 'attackHeavy' : 'attackFast');
  doAttack(p, heavy, p.z > 0);
  if (heavy) state.shake = Math.max(state.shake, 4);
}

function inSwing(p, e, heavy, range) {
  // Determine depth once at the feet. Comparing the screen heights again
  // makes a swing miss a boss on the uphill side of the same lane.
  if (!sameLane(p, e, (heavy ? 12 : 0) + (e.isBoss ? 16 : 0))) return false;
  const body = getEnemyHitbox(e);
  const left = p.facing < 0 ? p.x - range : p.x;
  return (left < body.x + body.width && left + range > body.x) || playerBodyOverlap(p,e);
}

function swingCandidates(p, test, count) {
  return state.enemies.filter(e => canStrike(p, e) && test(e)).map(e => {
    const forward = (e.x - p.x) * p.facing;
    return { e, rank: Math.hypot(forward, e.y - p.y) + (forward < 0 ? 4096 : 0) };
  }).sort((a, b) => a.rank - b.rank).slice(0, count).map(o => o.e);
}

function doAttack(p, heavy, air) {
  const id = p.charData.id;
  const stats = attackStats(p, heavy);
  const { damage, range, bonusPush, bonusStun, targets } = stats;
  const finisher = !heavy && !air && hasLevel(p, 6) && p.comboHits >= 3;
  p.attackPose = heavy ? 'heavy' : 'quick';
  p.attackPoseTimer = p.attackPoseDuration = heavy ? 23 : 15;
  let landed = 0;
  const hit = (e, amount, stun, push, direction = p.facing) => {
    const dealt = damageEnemy(e, amount * strikeMultiplier(p, e, heavy), stun + bonusStun, { owner:p });
    if (!(dealt > 0)) return;
    landed++;
    if (p.frenzyTimer > 0 && hasUpgrade(p, 'ravenous-recovery')) healPlayer(dealt * .16, p);
    if (e.hp <= 0) return;
    if (heavy && hasUpgrade(p, 'hook-lash')) e.x += (p.x - e.x) * .56;
    else e.x += direction * (push + bonusPush);
    applyCharacterOnHitStatus(p, e, heavy);
  };

  if (id === 'billy-boxby') {
    const length = heavy ? 420 : (hasUpgrade(p, 'long-freeze-tube') ? 436 : 336);
    const spread = heavy ? .66 : .57;
    const x = p.x + p.facing * 16;
    const y = p.y - 44;
    const victims = swingCandidates(p, e => {
      if (playerBodyOverlap(p, e)) return true;
      const body = getEnemyHitbox(e);
      const dx = (body.x + body.width / 2 - x) * p.facing;
      const dy = Math.max(0, body.y - y, y - body.y - body.height);
      return dx >= 0 && dx <= length && dy <= 4 + dx * spread;
    }, targets);
    for (const e of victims) hit(e, damage, heavy ? 24 : 16, heavy ? 20 : 12);
    // The cone catches rounds already in flight at the instant of the blast.
    // This gives the ice gunner an active counter to the ranged formations.
    if (state.projectiles.length) state.projectiles = state.projectiles.filter(shot => {
      if (shot.friendly || shot.hazard || shot.life <= 0) return true;
      const dx = (shot.x-x)*p.facing;
      if (dx < 0 || dx > length || Math.abs(shot.y-y) > 5 + dx*spread) return true;
      spawnShatterShockBurst(shot.x,shot.y+18,6);
      return false;
    });
    const timer = heavy ? 16 : 12;
    state.effects.push({ x, y, timer, maxTimer:timer, type:'flash-cone', facing:p.facing, length, spread, icy:true });
  } else if (id === 'shunky-rooster') {
    const duration = heavy ? 60 : 36;
    const origin = getShunkyLaserOrigin(p);
    if (heavy && hasUpgrade(p, 'core-boost')) p.coreTimer = duration;
    state.effects.push({ type:'shunky-laser', x:origin.x, y:origin.y, facing:p.facing,
      heavy, hitboxWidth:heavy ? 72 : 48, visualWidth:heavy ? 86 : 22,
      length: Math.max(canvas.width + 260, 1280), timer:duration, maxTimer:duration,
      damage:damage * (heavy ? .45 : .62), stun:(heavy ? 12 : 8) + bonusStun,
      push:6 + bonusPush, owner:p });
  } else if (id === 'rustbucket') {
    // Point-blank fire used to do a free melee hit *and* launch the same round.
    spawnPlayerAttackProjectile(p, heavy, getCharacterTuning(p));
    state.effects.push({ x:p.x+p.facing*22, y:p.y-44, timer:14, type:'projectile-muzzle',
      color: heavy ? '#fff2a8' : '#ffd27a' });
  } else if (id === 'green-fairy' || id === 'scarlett-glumpkin') {
    const radius = (heavy ? 90 : 72) * (id === 'green-fairy' ? 6 : 3) * stats.spread;
    const victims = swingCandidates(p, e => Math.hypot(e.x-p.x, e.y-p.y) <= radius, targets);
    // Unspent pollen concentrates on a lone target, including bosses.
    const concentration = victims.length === 1 ? 1.2 : 1;
    for (const e of victims) {
      hit(e, damage * concentration * (finisher ? 1.45 : 1.05), heavy ? 13 : 8, heavy ? 10 : 6, Math.sign(e.x-p.x) || p.facing);
      state.effects.push({type:'pollen-trail', x:p.x, y:p.y-64, target:e, timer:16,
        maxTimer:16, color:id === 'green-fairy' ? '#ddff50' : '#ff7890'});
    }
    for (let i=0; i<10; i++) state.effects.push({
      x:p.x+rand(-48,48), y:p.y-24+rand(-30,20), timer:10+rand(0,10),
      type:'sprinkle', color:id === 'green-fairy' ? '#d8ff80' : '#ff90af'
    });
  } else {
    const victims = swingCandidates(p, e => inSwing(p,e,heavy,range),targets);
    for (const e of victims) {
      hit(e, damage * (heavy ? 1.7 : finisher ? 2.1 : 1.5), heavy ? 34 : finisher ? 40 : 22,
        heavy ? (hasLevel(p,4) ? 46 : 34) : finisher ? 38 : 26);
    }
    if (landed && heavy && hasUpgrade(p, 'counter-staff')) healPlayer(p.maxHp * .035,p);
    if (landed) spawnImpactBurst(p.x + p.facing * 46, p.y-58, {
      strength:heavy ? 2.1 : 1.5, baseAngle:p.facing >= 0 ? 0 : Math.PI
    });
    state.effects.push({type:'swing', x:p.x, y:p.y-47-p.z, direction:p.facing, radius:range,
      timer:heavy ? 16 : 11, maxTimer:heavy ? 16 : 11, heavy, id });
  }
  recordHits(p, landed);
}

function applyCharacterOnHitStatus(p, enemy, heavy) {
  if (!canPlayerAffectEnemy(enemy) || enemy.hp <= 0) return;
  const has = id => hasUpgrade(p,id);
  const inflict = (name, frames, value) => applyStatus(enemy, name, frames, value, {owner:p});
  registerMechanizedMomentumHit(p, enemy);
  switch (p.charData.id) {
    case 'billy-boxby': {
      const ghost = isSpirit(enemy);
      const slowChance = heavy ? (ghost ? 1 : .75) : (ghost ? .8 : .4);
      if (Math.random() < slowChance) inflict('SLOW', heavy ? (has('deep-chill-blast') ? 300 : 180) : 150,
        heavy ? .4 : has('cold-barrel') ? .5 : .2);
      if (heavy && Math.random() < (ghost ? .6 : .25)) inflict('FREEZE',120,1);
      break;
    }
    case 'green-fairy':
      if (!heavy && (has('irritating-pollen') || Math.random() < .25)) inflict('SLOW',150,.25);
      if (heavy && Math.random() < .5) applyStun(enemy,72);
      if (heavy && has('blinding-dust') && Math.random() < .45) {
        enemy.bewitchingPresenceTimer = 102;
        enemy.windup = 0;
      }
      break;
    case 'grimma-the-feared':
      if (!heavy && has('barbed-snap')) inflict('BLEED',120,2);
      if (heavy && getEnemyTier(enemy) === 'small') enemy.x += (p.x-enemy.x) * .2;
      if (heavy && hasLevel(p,10)) healPlayer(p.maxHp*.04,p);
      break;
    case 'possumatli':
      if (!heavy && has('flow-state') && p.comboHits >= 2) {
        applyStun(enemy,43);
        p.flowTimer = 99;
      }
      break;
    case 'scarlett-glumpkin':
      inflict('POISON',heavy || has('toxic-blend') ? 360 : 240,
        heavy ? (has('thorn-charge') ? 4 : 2) : 1);
      break;
    case 'old-man-croc':
      if (heavy && hasLevel(p,7)) inflict('WEAKEN',300,.25);
      if (heavy && has('ripping-jaws')) inflict('BLEED',144,3);
      break;
  }
}

function castCharacterAbility(p, superCast) {
  const id = p.charData.id;
  const boost = p.specialEffectMultiplier || 1;
  const has = skill => hasUpgrade(p, skill);
  const zone = (type, radius, timer, damage, knockback, stun, extra) => {
    state.effects.push({ owner:p, type, x:p.x, y:p.y, radius, timer, maxTimer:timer, superCast,
      damage:damage * boost, knockback, stun, ...extra });
  };
  p.attackPose = 'special';
  p.attackPoseTimer = p.attackPoseDuration = superCast ? 32 : 23;
  if (superCast) {
    state.shake = 8;
    const wide = has('whiteout') || has('pixie-dominion-plus') || has('black-halo');
    zone('shock', 220 * boost * getAoeRangeMultiplier(id) * (wide ? 1.5 : 1),
       36, 30, 30, 70, {y:p.y-46, shrapnelSource:id === 'rustbucket' ? 'super-special' : null});
  }
  switch (id) {
    case 'green-fairy': {
      const range = superCast ? 540 * boost * (has('pixie-dominion-plus') ? 1.5 : 1) : 220;
      const count = superCast ? (hasLevel(p,9) ? 6 : 4) + (has('royal-command') ? 4 : 0) :
        (has('mass-suggestion') ? 3 : 1);
      const victims = swingCandidates(p, e => !e.isBoss && !isCharmed(e)
        && Math.hypot(e.x-p.x,e.y-p.y) <= range && (superCast || (e.x-p.x)*p.facing >= 0),count);
      for (const e of victims) {
        applyStatus(e,'CHARM',hasLevel(p,10) ? 900 : 360,1,{owner:p, superCast});
      }
      if (!victims.length) zone('shock',240,24,8,0,20,{x:p.x+p.facing*50,y:p.y-30});
      break;
    }
    case 'billy-boxby':
      zone('frost-patch', has('wider-cryo-patch') ? 152 : 96, has('lingering-chill') ? 420 : 240,
        hasLevel(p,7) ? 1 : 0, 0, 0);
      if (superCast) {
        for (const e of state.enemies) {
          if (!canStrike(p, e)) continue;
          const ghost = isSpirit(e);
          const extra = ghost ? (has('spirit-lock') ? 180 : 0) : (has('hard-freeze') ? 90 : 0);
          applyStatus(e,'SLOW',(hasLevel(p,9) ? 300 : 240) + extra,.6,{owner:p});
          applyStatus(e,'FREEZE',(hasLevel(p,9) ? 240 : 180) + extra,1,{owner:p});
          if (ghost && has('spirit-lock')) damageEnemy(e,32*boost,0,{owner:p});
        }
      }
      break;
    case 'rustbucket':
      p.sentryTimer = (superCast ? 600 : 300) + (has('extended-sentry') ? 162 : 0);
      p.sentrySuperTimer = superCast ? p.sentryTimer : 0;
      if (superCast) zone('shock',260*boost,30,24,25,40,{shrapnelSource:'super-special'});
      break;
    case 'shunky-rooster': {
      const beam = {x:p.x+p.facing*90,y:p.y-40,beamStyle:'shunky-special-oval'};
      zone('beam',has('broad-chest-ray') ? 290 : 210,48,10,30,40,beam);
      if (superCast) {
        const duration = (hasLevel(p,9) ? 80 : 60) + (has('meltdown-sweep') ? 48 : 0);
        zone('beam',320*boost,duration,3,28,24,beam);
        if (has('armor-overcharge')) p.overchargeTimer = duration;
        if (has('scorched-ground')) spawnScorchedGroundFires(p);
      }
      break;
    }
    case 'grimma-the-feared': {
      const duration = (hasLevel(p,9) ? 168 : 120) + (has('night-carnival-extended') ? 72 : 0);
      const radius = 170 * boost * (has('black-halo') ? 1.5 : 1);
      zone('root',superCast ? radius : 96,superCast ? duration : 40,superCast ? 2 : 8,0,superCast ? 8 : 42);
      if (has('veilwalker')) p.veilTimer = 168;
      break;
    }
    case 'scarlett-glumpkin': {
      if (!healScarlettBrambleDrone(.25)) summonScarlettBrambleDrone(p, superCast);
      const radius = (superCast ? 210 * boost : 120) * 3 * (has('spreading-vines') ? 1.4 : 1);
      const timer = superCast ? 100 + (has('floral-cascade') ? 18 : 0) : 44;
      zone('root-poison',radius,timer,superCast ? (has('carnivorous-bloom') ? 4 : 2) : 7,8,18,
        {x:p.x+p.facing*80});
      if (superCast && has('garden-of-thorns')) spawnGardenOfThornsPatches(p);
      break;
    }
    case 'possumatli':
      p.dashTimer = 26;
      p.invincibleTimer = 26 + (has('longer-feint') ? 44 : 0) + (has('uncatchable') ? 60 : 0);
      zone('shock',100,20,8,12,72,{follow:true, feint:true});
      if (superCast) p.tempestTimer = (hasLevel(p,9) ? 160 : 120) +
        (has('bayou-tempest-extended') ? 81 : 0) + (has('relentless-advance') ? 45 : 0);
      break;
    case 'old-man-croc':
      zone('shock',has('crushing-spin') ? 114 : 83,has('long-roll') ? 64 : 28,
        16 * (has('crushing-spin') ? 1.25 : 1) * (has('mauling-grip') ? 1.5 : 1),
        10,30,{x:p.x+p.facing*35,follow:true,roll:true});
      if (superCast) {
        p.frenzyTimer = (hasLevel(p,9) ? 170 : 132) + (has('predator-rush') ? 64 : 0);
        if (has('mauling-frenzy')) p.invincibleTimer = p.frenzyTimer;
      }
      break;
  }
}

function pulseZone(effect) {
  const p = effect.owner || state.player;
  const has = id => hasUpgrade(p, id);
  if (effect.follow) {
    effect.x = p.x + (effect.roll ? 35*p.facing : 0);
    effect.y = p.y;
  }
  if (effect.timer % (effect.type === 'beam' ? 8 : 18)) return;
  const victims = state.enemies.filter(e => canStrike(p,e) &&
    Math.hypot(e.x-effect.x,e.y-effect.y) < effect.radius);
  for (const e of victims) {
    let amount = effect.damage;
    if (effect.type === 'beam' && victims.length === 1 && has('focused-chest-ray')) amount *= 1.65;
    const dealt = damageEnemy(e,amount,effect.stun || 0,{owner:p});
    if (effect.type === 'shock' && effect.shrapnelSource && p.charData.id === 'rustbucket') {
      spawnRustbucketShrapnelProjectiles(p,e.x,e.y-16,amount,{
        excludeEnemyUid:e.uid,shardCount:12,damageScale:.25,burstBottomY:e.y
      });
    }
    if (dealt > 0 && effect.superCast && effect.type === 'root' && has('soul-drain')) {
      healPlayer(dealt*.25,p);
    }
    if (e.hp <= 0) continue;
    e.x += Math.sign(e.x - effect.x) * (effect.knockback || 0);
    if (effect.feint && has('feint-mastery')) applyStatus(e,'WEAKEN',240,.35,{owner:p});
    if (effect.type === 'root' || effect.type === 'root-poison') {
      const extended = has('deeper-shadows') || has('deep-roots');
      applyStatus(e,'ROOT',extended ? 205 : 110,1,{owner:p});
      if (has('shared-pain')) {
        for (const other of state.enemies) {
          if (other !== e && canStrike(p,other) && Math.hypot(other.x-e.x,other.y-e.y)<140) {
            applyStatus(other,'WEAKEN',150,.24,{owner:p});
          }
        }
      }
      if (effect.type === 'root-poison') {
        applyStatus(e,'POISON',has('toxic-bind') ? 360 : 240,has('toxic-bind') ? 3 : 1,{owner:p});
      }
    }
    if (effect.type === 'beam' && has('overheated-core')) {
      applyStatus(e,'BURN',180,1,{owner:p,effectSource:'overheated-core'});
    }
  }
}

function pulseFrost(effect) {
  const p=effect.owner;
  const blackIce = hasUpgrade(p,'black-ice');
  for (const e of state.enemies) {
    if (!canStrike(p,e) || Math.hypot(e.x-effect.x,e.y-effect.y) >= effect.radius) continue;
    applyStatus(e,'SLOW',120,blackIce ? .8 : .6,{owner:p});
    if (blackIce) applyStatus(e,'CHILL',45,1,{owner:p});
    if (effect.damage > 0 && effect.timer % 30 === 0) damageEnemy(e,effect.damage,0,{owner:p});
  }
}

function applyStatus(enemy, type, duration, magnitude = 0, options = {}) {
  const p = options?.owner || state.player;
  if (!enemy || enemy.hp <= 0 || duration <= 0) return false;
  if (enemy.isBoss && ['CHARM','FREEZE','ROOT'].includes(type)) return false;
  let multiplier = getStatusDurationMultiplierForPlayer(p,type);
  if (p && hasLevel(p,10)) {
    if (type === 'SLOW' && p.charData.id === 'billy-boxby') multiplier = 1.5;
    if (type === 'CHARM' && p.charData.id === 'green-fairy') multiplier = 1;
  }
  let frames = Math.round(duration * multiplier);
  if (type === 'CHARM' && hasUpgrade(p,'deeper-enchantment')) frames += 600;
  if (enemy.isBoss || getEnemyTier(enemy) === 'elite') frames = Math.ceil(frames / 2);
  const effects = enemy.statuses ||= {};
  const prior = effects[type];
  const stack = type === 'POISON' && p?.charData.id === 'scarlett-glumpkin' && hasLevel(p,10);
  // Reapplication extends duration without postponing the next periodic tick.
  effects[type] = {
    owner:p, tick:prior?.tick || 0, duration:Math.max(frames, prior?.duration || 0),
    magnitude:Math.max(magnitude, prior?.magnitude || 0),
    stacks:stack ? Math.min(5, (prior?.stacks || 0)+1) : 1,
    effectSource:options?.effectSource || prior?.effectSource,
    superCast:options?.superCast || prior?.superCast || false
  };
  if (type === 'FREEZE' && !prior && hasUpgrade(p,'cold-reservoir')) {
    const gained = addPower(p,hasLevel(p,10) ? 10 : 6);
    if (gained > 0) spawnPowerPlusCluster(p,gained);
  }
  if (type === 'CHARM' || type === 'ROOT' || type === 'FREEZE') {
    enemy.windup = 0;
    enemy.attachTargetFrames = enemy.holdTargetFrames = 0;
    enemy.heldTarget = null;
    if (state.chokeHoldOwnerId === enemy.uid) state.chokeHoldOwnerId = null;
  }
  if (type === 'CHARM') {
    enemy.cooldown = 0;
    enemy.specialTelegraphFrames = 0;
    enemy.frenzyHitsRemaining = enemy.pounceFrames = enemy.phaseRushFrames = 0;
    if (hasUpgrade(p,'long-glamour')) p.invincibleTimer = Math.max(120, p.invincibleTimer || 0);
  }
  return true;
}

function updateEnemyStatuses(enemy) {
  if (!enemy.statuses) return;
  for (const [key, st] of Object.entries(enemy.statuses)) {
    const p=st.owner || state.player;
    st.tick++;
    if (canStrike(p,enemy)) {
      if (key === 'POISON' && st.tick % 30 === 0) {
        const damage = (2+st.magnitude) * (hasUpgrade(p,'compound-formula') ? 1.6 : 1)
          * (1+.35*((st.stacks || 1)-1));
        const dealt = damageEnemy(enemy,damage,0,{owner:p,source:'poison-tick'});
        if (dealt && hasUpgrade(p,'wild-growth') && Math.random() < .3) healPlayer(2,p);
      }
      if (key === 'BURN' && st.tick % 24 === 0) damageEnemy(enemy,3 + st.magnitude,0,{owner:p});
      if (key === 'BLEED' && st.tick % 24 === 0) damageEnemy(enemy,st.magnitude,0,{owner:p});
      if (key === 'ROOT' && st.tick % 30 === 0 && hasUpgrade(p,'hungry-dark')) {
        damageEnemy(enemy,5,0,{owner:p});
      }
    }
    if (--st.duration <= 0) {
      if (key === 'CHARM' && hasUpgrade(p,'cruel-kindness')) applyStun(enemy,110);
      delete enemy.statuses[key];
    }
    if (enemy.hp <= 0) return;
  }
}

// Shared timed moves for the lead and recruited partner. Movement is resolved
// before the stage clamps positions against its authored obstacle mask.
function tickTechniques(p) {
  for (const key of ['attackPoseTimer','hurtPose','coreTimer','nervesTimer','loaderTimer',
    'overchargeTimer','veilTimer','invincibleTimer','flowTimer','emergencyVentingCooldown',
    'sentryTimer','sentrySuperTimer','mechanizedMomentumTimer']) {
    if (p[key] > 0) p[key]--;
  }
  if (!(p.mechanizedMomentumTimer > 0)) p.mechanizedMomentumStacks = 0;
  if (p.comboTimer > 0) p.comboTimer--;
  else if (p.comboHits) {
    const possum = p.charData.id === 'possumatli';
    p.comboHits = Math.max(0,p.comboHits-(possum && hasLevel(p,5) ? (hasLevel(p,10) ? .25 : .5) : 1));
  }
  if (hasUpgrade(p,'perfect-glamour') && state.enemies.some(e => e.hp > 0 && isCharmed(e))) {
    if (!(p.perfectGlamourPlusTimer > 0)) {
      healPlayer(2,p);
      addPower(p,2);
      spawnPerfectGlamourPlusCluster(p);
      p.perfectGlamourPlusTimer = 60;
    }
    p.perfectGlamourPlusTimer--;
  }
  const superShot = p.sentrySuperTimer > 0;
  const interval = superShot && hasUpgrade(p,'bullet-storm-max') ? 12 : 18;
  if (p.sentryTimer > 0 && p.sentryTimer % interval === 0) {
    const damage = (hasLevel(p,7) ? 9 : 7) * p.specialEffectMultiplier;
    if (superShot) {
      for (const e of state.enemies) {
        if (!canStrike(p,e)) continue;
        spawnProjectileTowardTarget(p,e,11,damage,true,'#ffe8aa',{
          attackKind:'super-special',tracking:hasUpgrade(p,'targeting-upgrade')
        });
      }
    } else {
      for (const sign of [-1,1]) spawnProjectile(p,11,damage,true,'#ffe8aa',{
        facing:sign,attackKind:'special'
      });
    }
  }
  if (p.dashTimer > 0) {
    p.x += p.facing * 6.5;
    p.dashTimer--;
  }
  if (p.tempestTimer > 0) {
    p.x += p.facing * 3.5;
    if (--p.tempestTimer % 9 === 0) doAttack(p,false,false);
  }
  if (p.frenzyTimer > 0) {
    p.x += p.facing * (hasUpgrade(p,'predator-rush') ? 5.5 : 4.2);
    if (--p.frenzyTimer % 8 === 0) doAttack(p,true,false);
  }
}

function ricochetChance(p) {
  if (!p || p.charData.id !== 'rustbucket') return 0;
  const passive = hasLevel(p,10) ? .45 : hasLevel(p,5) ? .25 : 0;
  return passive + (hasUpgrade(p,'ricochet-logic') ? RUSTBUCKET_RICOCHET_CHANCE : 0);
}

function projectileImpact(shot, e) {
  const p=shot.owner || state.player;
  const sentry=shot.attackKind === 'special' || shot.attackKind === 'super-special';
  const heavy=shot.attackKind === 'heavy';
  const dealt = damageEnemy(e,shot.damage * (shot.penetrationDamageMultiplier || 1),20,{owner:p});
  if (!dealt || shot.shrapnel) return;
  if (sentry && hasUpgrade(p,'suppressive-fire')) applyStun(e,44);
  if (heavy && e.hp > 0) {
    e.x += Math.sign(shot.vx) * ((hasLevel(p,4) ? 14 : 0) + attackStats(p,true).bonusPush);
  }
  if (!sentry) recordHits(p,1);
}

function homeShot(shot) {
  const p=shot.owner || state.player;
  let target = shot.trackingTarget;
  if (!target || !canStrike(p,target)) {
    target=state.enemies.filter(e => canStrike(p,e)).sort((a,b) =>
      Math.hypot(a.x-shot.x,a.y-shot.y) - Math.hypot(b.x-shot.x,b.y-shot.y))[0];
    shot.trackingTarget = target;
  }
  if (!target) return;
  const body=getEnemyHitbox(target);
  const dx=body.x+body.width/2-shot.x;
  const dy=body.y+body.height/2-shot.y;
  const speed=Math.hypot(shot.vx,shot.vy);
  const mult=speed/(Math.hypot(dx,dy) || 1);
  shot.vx=dx*mult;
  shot.vy=dy*mult;
}
