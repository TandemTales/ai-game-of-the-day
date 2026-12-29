const bayou = require('./bayou-session.cjs');

// Each probe returns a measurable benefit, positive for damage delivered,
// distance gained or seconds saved. Run the identical scenario without the card
// and with the card chosen through the game's normal level-up handler.
const quick = t => t.hit(false);
const heavy = t => t.hit(true);
const faster = ({g,p}) => -g.attackCooldown(p,false);
const reach = ({g,p}) => g.attackStats(p,false).range;
const hazard = ({g,p}) => 1 - g.defenseMultiplier(p,true) * g.getEnvironmentalHazardSlowMultiplier(p);
const repel = ({hit,e}) => { hit(true); return e.x; };
const recover = ({g,p}) => { g.applyStun(p,130); return -p.stun; };
const stun = ({hit,e}) => { hit(true); return e.stun; };
const moreLife = ({p}) => p.maxHp;
const armor = ({g,p}) => 1-g.defenseMultiplier(p,false);
const afterKill = ({p,kill}) => { p.hp=25; kill(); return p.hp; };
const superRange = ({cast}) => cast('shock',true).radius;
const rush = ({p,cast}) => { cast('shock',true); return p.tempestTimer; };
const feint = ({p,cast}) => { cast('shock'); return p.invincibleTimer; };
const morale = ({p,charm,g}) => { charm(); g.tickTechniques(p); return p.power; };
const poison = ({g,p,e}) => {
  g.applyStatus(e,'POISON',90,1,{owner:p});
  g.frames(30,()=>g.updateEnemyStatuses(e));
  return 1000-e.hp;
};
const checks = {
  'cold-barrel': ({hit,e}) => { hit(); return e.statuses.SLOW.magnitude; },
  'long-freeze-tube': ({g,p}) => { g.state.enemies=[]; const target=g.place(405); g.doAttack(p,false); return 1000-target.hp; },
  'snap-frost': ({g,e,hit}) => { g.applyStatus(e,'SLOW',60,.4); return hit(); },
  'deep-chill-blast': ({e,hit}) => { hit(true); return e.statuses.SLOW.duration; },
  'cryo-knockback': repel,
  icebreaker: ({g,e,hit}) => { g.applyStatus(e,'FREEZE',60,1); return hit(true); },
  'wider-cryo-patch': ({cast}) => cast('frost-patch').radius,
  'black-ice': ({cast,g,e}) => {g.pulseFrost(cast('frost-patch')); return e.statuses.SLOW.magnitude;},
  'lingering-chill': ({cast}) => cast('frost-patch').timer,
  whiteout: superRange,
  'hard-freeze': ({e,cast}) => {cast('frost-patch',true); return e.statuses.FREEZE.duration;},
  'spirit-lock': ({g,cast}) => { const ghost=g.place(193,'vengefulGhost'); cast('frost-patch',true); return 1000-ghost.hp; },
  'cold-reservoir': ({g,e,p}) => { g.applyStatus(e,'FREEZE',60,1,{owner:p}); return p.power; },
  'ghost-hunters-aim': ({e,hit}) => { e.type='vengefulGhost'; return hit(); },
  'permafrost-boots': hazard,
  'shatter-shock': ({g,e,kill}) => {
    const near=g.place(129); g.applyStatus(e,'FREEZE',90,1); kill(); g.frames(9,g.updateEffects); return 1000-near.hp;
  },
  'ice-in-the-veins': ({g,e,hurt}) => {g.applyStatus(e,'FREEZE',60,1); hurt(); return e.statuses.FREEZE.duration;},

  'irritating-pollen': ({hit,g,e}) => { g.math.random=()=>.99; hit(); return e.statuses.SLOW?.duration || 0; },
  'glitter-burst': ({g,e,p,hit}) => { e.x=p.x+500; return hit(); },
  'sweet-sting': quick,
  'blinding-dust': ({e,hit}) => { hit(true); return e.bewitchingPresenceTimer || 0; },
  'fairy-flurry': heavy,
  'twinkling-blowback': repel,
  'deeper-enchantment': ({charm,e}) => {charm(); return e.statuses.CHARM.duration;},
  'mass-suggestion': ({g,cast}) => {const extra=g.place(141); cast(); return extra.statuses.CHARM?.duration || 0;},
  'helpful-friends': ({g,charm,e}) => {
    charm();e.range=200; const foe=g.place(102);
    g.frames(7,g.updateEnemies); return 1000-foe.hp;
  },
  'pixie-dominion-plus':superRange,
  'royal-command': ({g,cast}) => {
    for(let i=0;i<6;i++) g.place(109+12*i); cast('shock',true);
    return g.state.enemies.filter(foe=>foe.statuses.CHARM).length;
  },
  'cruel-kindness': ({g,charm,e}) => {
    charm(); e.statuses.CHARM.duration=1; g.updateEnemyStatuses(e); return e.stun;
  },
  'dust-collector':({g,charm,e,p}) => {charm(); g.triggerDustCollectorPowerGain(e);return p.power;},
  'bewitching-presence':({g,e}) => { e.cooldown=0;g.updateEnemies(16);return e.bewitchingPresenceTimer; },
  'float-step':hazard,
  'sparkle-bloom':({g,kill})=>{const near=g.place(112);kill();return near.stun;},
  'long-glamour':({g,p,charm})=>{charm();return Number(g.isPlayerInvulnerable(p));},
  'perfect-glamour':morale,

  'staggering-blast':({e,hit})=>{hit();return e.stun;},
  'momentum-multiplier':faster,
  'penetrating-beam':quick,
  shockwave:({g,hit})=>{const near=g.place(137);hit(true);g.frames(24,g.updateEffects);return 1000-near.hp;},
  'smashing-beam':repel,
  'core-boost':({p,g,hit})=>{hit(true);g.applyStun(p,90);return -p.stun;},
  'focused-chest-ray':({e,pulse})=>{pulse('beam');return 1000-e.hp;},
  'broad-chest-ray':({cast})=>cast('beam').radius,
  'overheated-core':({e,pulse})=>{pulse('beam');return e.statuses.BURN?.duration || 0;},
  'meltdown-sweep':({g,cast})=>{cast('beam',true);return Math.max(...g.state.effects.map(f=>f.timer));},
  'armor-overcharge':t=>{t.cast('beam',true);return armor(t);},
  'scorched-ground':({g,cast})=>{cast('beam',true);return g.state.effects.filter(f=>f.type==='scorched-ground-fire').length;},
  'reinforced-plating':moreLife,
  'power-dynamo':({p,hurt})=>{hurt();return p.power;},
  'heavy-frame':({g,p})=>{g.applyPlayerPush(p,6,0,6);return -p.pushX;},
  'emergency-venting':({p,hurt})=>{p.hp=40;hurt();return p.emergencyVentingCooldown;},
  'mechanized-momentum':({hit,p,g})=>{hit();return g.getMechanizedMomentumBonusPct(p);},

  'long-lash':reach,
  'barbed-snap':({e,hit})=>{hit();return e.statuses.BLEED?.duration || 0;},
  'hunters-precision':quick,
  'cruel-crack':stun,
  'hook-lash':t=>-repel(t),
  'execution-stroke':({e,hit})=>{e.hp=250;return hit(true);},
  'deeper-shadows':({e,pulse})=>{pulse('root');return e.statuses.ROOT.duration;},
  'hungry-dark':({e,pulse,g})=>{pulse('root');g.frames(32,()=>g.updateEnemyStatuses(e));return 1000-e.hp;},
  'shared-pain':({g,pulse})=>{const near=g.place(131);pulse('root');return near.statuses.WEAKEN?.duration || 0;},
  'night-carnival-extended':({cast})=>cast('root',true).timer,
  'black-halo':({cast})=>cast('root',true).radius,
  'soul-drain':({p,pulse})=>{p.hp=41;pulse('root',true);return p.hp;},
  'demon-slayer':({e,hit})=>{e.type='lesserDemon';return hit();},
  'sadists-grace':afterKill,
  'dancers-step':({g,p})=>g.getPlayerDodgeChance(p),
  veilwalker:t=>{t.cast('root');return armor(t);},
  'whip-mastery':({kill,g})=>{kill();return g.state.player.xp;},

  'rapid-strikes':faster,
  'extended-reach':reach,
  'flow-state':({g,p,hit})=>{p.comboHits=2;hit();return g.movementMultiplier(p,1);},
  'sweeping-staff':({g,p})=>g.attackStats(p,true).range,
  knockdown:stun,
  'counter-staff':({hit,p})=>{p.hp=40;hit(true);return p.hp;},
  'longer-feint':feint,
  'sharp-recovery':recover,
  'feint-mastery':({e,pulse})=>{pulse('shock');return e.statuses.WEAKEN?.magnitude || 0;},
  'bayou-tempest-extended':rush,
  'tornado-staff':({g,p,cast})=>{cast('shock',true);return g.attackStats(p,false).range;},
  'relentless-advance':({g,p,cast})=>{cast('shock',true);return 1-g.getEnvironmentalHazardSlowMultiplier(p);},
  'spirit-mastery':({e,hit})=>{e.phaseRushFrames=20;return hit();},
  'possum-nerves':t=>{t.g.applyStun(t.p,90);return armor(t);},
  'mischief-energy':({p,hit})=>{p.comboHits=5;hit();return p.power;},
  uncatchable:feint,
  'master-of-the-bayou-path':({g,p})=>1-g.getEnvironmentalHazardSlowMultiplier(p),

  'faster-draw':faster,
  'hardened-rounds':quick,
  'steady-aim':({g,p})=>{g.doAttack(p,false);return g.state.projectiles[0].life;},
  'piercing-shot':({g,hit})=>{const next=g.place(149);g.math.random=()=>.9;hit(true);return 1000-next.hp;},
  'concussive-round':repel,
  'hot-chamber':heavy,
  'extended-sentry':({p,cast})=>{cast();return p.sentryTimer;},
  'suppressive-fire':({p,g,e,cast})=>{cast();p.sentryTimer=19;g.tickTechniques(p);g.frames(12,g.updateProjectiles);return e.stun;},
  'gyro-stabilizers':t=>{t.cast();return armor(t);},
  'bullet-storm-max':({p,g,cast})=>{cast('shock',true);g.frames(36,()=>g.tickTechniques(p));return g.state.projectiles.length;},
  'targeting-upgrade':({p,g,e,cast})=>{
    cast('shock',true);p.sentryTimer=37;g.tickTechniques(p);const shot=g.state.projectiles[0];
    e.y+=50;g.updateProjectiles();return shot.vy;
  },
  'shrapnel-protocol':({g,p})=>{g.doAttack(p,true);g.frames(4,g.updateProjectiles);return g.state.projectiles.filter(q=>q.shrapnel).length;},
  'auto-loader':t=>{t.g.attackCooldown(t.p,true);return faster(t);},
  'ricochet-logic':({g,p})=>g.ricochetChance(p),
  'power-recycler':({p,kill})=>{kill();return p.power;},
  'steel-sheriff':armor,
  'quick-reboot':recover,

  'toxic-blend':({e,hit})=>{hit();return e.statuses.POISON.duration;},
  'wider-scatter':({p,e,hit})=>{e.x=p.x+282;return hit();},
  'corrosive-dust':({p,g,e,hit})=>{g.applyStatus(e,'POISON',65,2,{owner:p});return hit(true);},
  'volatile-seeds':({p,e,hit})=>{e.x=p.x+345;return hit(true);},
  'thorn-charge':({e,hit})=>{hit(true);return e.statuses.POISON.magnitude;},
  'botanical-recoil':repel,
  'deep-roots':({e,pulse})=>{pulse('root-poison');return e.statuses.ROOT.duration;},
  'spreading-vines':({cast})=>cast('root-poison').radius,
  'toxic-bind':({e,pulse})=>{pulse('root-poison');return e.statuses.POISON.magnitude;},
  'floral-cascade':({cast})=>cast('root-poison',true).timer,
  'carnivorous-bloom':({e,pulse})=>{pulse('root-poison',true);return 1000-e.hp;},
  'garden-of-thorns':({g,cast})=>{cast('root-poison',true);return g.state.hazards.length;},
  'compound-formula':poison,
  'field-research':({g,p,e,kill})=>{g.applyStatus(e,'POISON',68,1,{owner:p});kill();return p.power;},
  'thornproof-gloves':hazard,
  'chain-reaction-spores':({g,e,p,kill})=>{
    const nearby=g.place(135);g.applyStatus(e,'POISON',90,2,{owner:p});kill();return nearby.statuses.POISON?.duration || 0;
  },
  'wild-growth':t=>{t.p.hp=40;poison(t);return t.p.hp;},

  'powerful-bite':quick,
  lockjaw:({e,hit})=>{hit();return e.stun;},
  'blood-scent':({e,hit})=>{e.hp=500;return hit();},
  'bone-crunch':stun,
  'ripping-jaws':({e,hit})=>{hit(true);return e.statuses.BLEED?.duration || 0;},
  'savage-chomp':repel,
  'long-roll':({cast})=>cast('shock').timer,
  'crushing-spin':({cast})=>cast('shock').radius,
  'mauling-grip':({e,pulse})=>{pulse('shock');return 1000-e.hp;},
  'mauling-frenzy':({p,g,cast})=>{cast('shock',true);return Number(g.isPlayerInvulnerable(p));},
  'predator-rush':({p,cast})=>{cast('shock',true);return p.frenzyTimer;},
  'ravenous-recovery':({p,hit})=>{p.hp=50;p.frenzyTimer=44;hit(true);return p.hp;},
  'thick-hide':moreLife,
  'swamp-hunger':afterKill,
  'gator-lunge':({g,p})=>g.movementMultiplier(p,1),
  'territorial-beast':({e,g,p})=>{e.isBoss=true;return g.getTerritorialBeastDamageMultiplier(p);},
  'cold-blooded':t=>{t.p.hp=32;return armor(t);}
};

const g = bayou();
const cards = Object.entries(g.cards).flatMap(([key,list])=>list.map(card=>[card.id,key,card]));
const simulate = (key,card,enabled,recruit=false) => {
  g.math.random=()=>.01;
  const lead=g.lead(recruit ? 'old-man-croc' : key);
  const p = recruit ? g.createPlayer(g.characters.find(c=>c.id===key)) : lead;
  if (recruit) {
    Object.assign(p,{x:lead.x,y:lead.y,level:8,isCompanion:true});
    lead.x-=260;
    g.state.companions.push(p);
  }
  const place = g.place;
  g.place=(dx, ...args)=>place(dx+p.x-lead.x,...args);
  try {
    const e = g.place(72);
    if (enabled) g.applyChosenUpgrade(p,card);
    const hit=(heavy=false)=>{
      const before=e.hp;
      g.doAttack(p,heavy,false);
      if (key==='rustbucket') g.frames(18,g.updateProjectiles);
      if (key==='shunky-rooster') g.frames(12,g.updateEffects);
      return before-e.hp;
    };
    const cast=(type,big=false)=>{
      g.castCharacterAbility(p,big);
      return g.state.effects.find(f=>f.type===type);
    };
    const pulse=(type,big=false)=>{
      const effect=cast(type,big);
      effect.timer=0;
      g.pulseZone(effect);
    };
    return checks[card.id]({g,p,e,hit,cast,pulse,
      charm:()=>g.applyStatus(e,'CHARM',360,1,{owner:p}),
      hurt:()=>recruit ? g.damageCompanion(p,8,e) : g.damagePlayer(8,e),
      kill:()=>g.damageEnemy(e,2000,0,{owner:p})
    });
  } finally { g.place=place; }
};

test('every upgrade has a gameplay probe',()=>{
  expect(cards).toHaveLength(137);
  expect(cards.map(([id])=>id).sort()).toEqual(Object.keys(checks).sort());
});

test.each(cards)('%s changes its combat outcome for %s',(id,key,card)=>{
  const before=simulate(key,card,false);
  expect(simulate(key,card,true)).toBeGreaterThan(before);
});

test.each(cards)('%s belongs to the recruit when %s is the partner',(id,key,card)=>{
  const before=simulate(key,card,false,true);
  expect(simulate(key,card,true,true)).toBeGreaterThan(before);
});

test.each(['old-man-croc','possumatli','grimma-the-feared'])('%s has no gap or left/right range discrepancy', key=>{
  const g=bayou();
  for (const heavy of [true,false]) {
    const targets=[];
    for (const sign of [-1,1]) {
      const range=[];
      for(let i=0;i<215;i++) {
        const p=g.lead(key);
        p.attackFacing=p.facing=sign;
        const victim=g.place(i*sign);
        g.doAttack(p,heavy,false);
        if (victim.hp<1000) range.push(i);
      }
      expect(range.length).toBeGreaterThan(90);
      expect(range.length).toBeLessThan(214);
      expect(range.at(-1)).toBe(range.length-1);
      targets.push(range);
    }
    expect(targets[0]).toEqual(targets[1]);
  }
});

test('the wasp winds up once and latches onto the same target for its first tick',()=>{
  const g=bayou();
  const lead=g.lead('old-man-croc');
  const ally=g.createCompanion(g.characters[0],0,5);
  Object.assign(ally,{x:lead.x+112,y:lead.y});
  g.state.companions.push(ally);
  const wasp=g.place(127,'stingy');
  wasp.cooldown=0;
  const initial=ally.hp;
  g.frames(15,g.updateEnemies);
  expect(ally.hp).toBe(initial);
  expect(wasp.windup).toBe(1);
  g.updateEnemies(16);
  expect(ally.hp).toBeCloseTo(initial-wasp.damage*.3*.75);
  expect(wasp.attachTargetFrames).toBe(150);
  lead.x=wasp.x;
  ally.x+=24;
  g.frames(15,g.updateEnemies);
  expect(ally.hp).toBeCloseTo(initial-wasp.damage*.75*.75);
  expect(wasp.x).toBeCloseTo(ally.x+wasp.attachOffsetX);
  expect(lead.hp).toBe(lead.maxHp);
  ally.block=true;
  g.updateEnemies(16);
  expect(wasp.attachTargetFrames).toBe(0);
  expect(wasp.heldTarget).toBeNull();
});

test('the wasp cannot latch onto a guarding hero',()=>{
  const g=bayou();
  const lead=g.lead('old-man-croc');
  const wasp=g.place(10,'stingy');
  wasp.cooldown=0;
  g.updateEnemies(16);
  lead.block=true;
  g.frames(20,g.updateEnemies);
  expect(lead.hp).toBe(lead.maxHp);
  expect(wasp.attachTargetFrames).toBe(0);
});

test('a refreshing poison still ticks on the thirtieth frame and caps at five stacks',()=>{
  const g=bayou();
  const lead=g.lead('scarlett-glumpkin',10);
  const e=g.place();
  for(let i=0;i<30;i++){
    g.applyStatus(e,'POISON',90,2,{owner:lead});
    g.updateEnemyStatuses(e);
    if (i<29) expect(e.hp).toBe(1000);
  }
  expect(e.hp).toBeLessThan(1000);
  expect(e.statuses.POISON.stacks).toBe(5);
  e.isBoss=true;
  expect(g.applyStatus(e,'CHARM',60)).toBe(false);
  expect(g.applyStatus(e,'ROOT',60)).toBe(false);
  expect(g.applyStatus(e,'FREEZE',60)).toBe(false);
  expect(g.applyStatus(e,'BURN',120)).toBe(true);
  expect(e.statuses.BURN.duration).toBe(60);
});

test('dodge has a real cap and the card retires at 50%',()=>{
  const g=bayou();
  const p=g.lead('grimma-the-feared',5);
  for(let i=0;i<3;i++) expect(g.learn(p,'dancers-step')).toBe(true);
  expect(g.getPlayerDodgeChance(p)).toBeCloseTo(.5);
  expect(g.getEligibleUpgradeChoices(p).map(c=>c.id)).not.toContain('dancers-step');
  expect(g.learn(p,'dancers-step')).toBe(false);
});

test('recruiting each of the eight companions preserves lead health and buys exactly the planned loadout',()=>{
  const g=bayou();
  const lead=g.lead('green-fairy');
  lead.hp=14;
  for(const char of g.characters) {
    const recruit=g.createCompanion(char,0,5);
    expect([...recruit.selectedUpgrades]).toEqual(g.plans[char.id].slice(0,5));
    expect(recruit.level).toBe(6);
    expect(recruit.hp).toBeCloseTo(recruit.maxHp);
    expect(lead.hp).toBe(14);
  }
});

test('quick can repeat and magic recharge does not stop basic attacks',()=>{
  const g=bayou();
  const p=g.lead('grimma-the-feared');
  g.input.fast=true;
  g.frames(45,dt=>{g.updatePlayer(dt);g.handleAttacks();});
  expect(p.attackPose).toBe('quick');
  p.power=p.maxPower;
  g.input.special=true;
  g.handleAttacks();
  expect(p.attackPose).toBe('special');
  g.input.special=false;
  g.frames(26,dt=>{g.updatePlayer(dt);g.handleAttacks();});
  expect(p.attackPose).toBe('quick');
  expect(p.specialCooldown).toBeGreaterThan(150);
  expect(p.attackCooldown).toBeLessThan(20);
});

// Timing, lanes, end-of-run state and the stage save.
test('a laser stops at the first body on frame one, follows aim and pulses every twelve ticks',()=>{
  const g=bayou(), p=g.lead('shunky-rooster',1);
  const left=g.place(-100), right=g.place(100), far=g.place(280);
  g.doAttack(p,true,false);
  const ray=g.state.effects.find(f=>f.type==='shunky-laser');
  g.updateEffects();
  expect(ray.stop).toBe(right);
  expect(right.hp).toBeLessThan(1000);
  expect(far.hp).toBe(1000);
  p.facing=-1;
  g.frames(11,g.updateEffects);
  expect(ray.stop).toBe(left);
  expect(left.hp).toBe(1000);
  g.updateEffects();
  expect(left.hp).toBeLessThan(1000);
  p.hp=0;
  g.updateEffects();
  expect(g.state.effects).not.toContain(ray);
});

test.each(['billy-boxby','green-fairy','scarlett-glumpkin'])('%s quick hits the two nearest victims', id=>{
  const g=bayou(), p=g.lead(id,1);
  const far=g.place(200), close=g.place(85), mid=g.place(135);
  g.doAttack(p,false,false);
  expect(close.hp).toBeLessThan(1000);
  expect(mid.hp).toBeLessThan(1000);
  expect(far.hp).toBe(1000);
});

test('only incoming enemy fire inside a frost cone turns to ice',()=>{
  const g=bayou(), p=g.lead('billy-boxby');
  const shot={x:p.x+160,y:p.y-24,life:100,vx:-5};
  const safe=[{...shot,friendly:true},{...shot,hazard:true},{...shot,x:p.x-150},
    {...shot,x:p.x+440},{...shot,y:p.y-184}];
  g.state.projectiles=[shot,...safe];
  g.doAttack(p,false,false);
  expect(g.state.projectiles).toEqual(safe);
  expect(g.state.effects.filter(e=>e.type==='ice-shard')).toHaveLength(6);
});

test('overlapping rounds from one Hired Gun volley cause a single hit',()=>{
  const g=bayou(), p=g.lead('billy-boxby');
  g.place(120);
  g.run('ENEMY_SPECIALS.hiredGun.fire({enemy:state.enemies[0],player:state.player,body:getEnemyHitbox(state.enemies[0])})');
  const shots=g.state.projectiles;
  expect(shots).toHaveLength(3);
  expect(new Set(shots.map(s=>s.vy)).size).toBe(3);
  const body=g.getPlayerHitbox(p);
  shots.forEach(s=>Object.assign(s,{x:p.x,y:body.y+body.height/2}));
  const before=p.hp;
  g.updateProjectiles();
  expect(p.hp).toBeCloseTo(before-shots[0].damage*g.run('ENEMY_DAMAGE_MULTIPLIER'));
  expect(g.state.projectiles).toHaveLength(0);
});

test('the boss can be struck from either side of a sloped bank',()=>{
  for(const offset of [-62,62]){
    const g=bayou(), p=g.lead('grimma-the-feared',1);
    const e=g.place(63,'lodicrust',1000,offset);
    e.isBoss=true;
    g.doAttack(p,true,false);
    expect(e.hp).toBeLessThan(1000);
  }
});

test('finishing the wave pulls in distant gumbo only once',()=>{
  const g=bayou(),p=g.lead('billy-boxby');
  p.hp=15;
  g.state.waveActive=true;
  g.run("spawnPickup(state.player.x-230,state.player.y);updatePickups()");
  expect(g.state.pickups[0].x).toBe(p.x-230);
  g.state.waveActive=false;
  g.run('for(let i=0;i<50;i++)updatePickups()');
  expect(g.state.pickups).toHaveLength(0);
  expect(p.hp).toBe(40);
  expect(g.state.score).toBe(40);
});

test('an attack resolving after death cannot revive the overlay or award points',()=>{
  const g=bayou(), p=g.lead('rustbucket');
  g.state.currentLevelUp={player:p,choices:[]};
  g.state.pendingLevelUps=[9,10];
  g.state.score=400;
  g.damagePlayer(5000);
  g.run('addXp(state.player,10000);addScore(500);endGame(true)');
  expect(g.state.currentLevelUp).toBeNull();
  expect(g.state.pendingLevelUps).toEqual([]);
  expect(g.state.score).toEqual(400);
  expect(g.state.gameOver).toBe(true);
  expect(g.state.victory).toBe(false);
});

function localSave(g) {
  g.run('localStorage={getItem:k=>localStorage[k],setItem:(k,v)=>localStorage[k]=v,removeItem:k=>delete localStorage[k]}');
}
test.each(bayou().characters.map(c=>c.id))('stage save restores the complete %s build in order',id=>{
  const g=bayou(),p=g.lead(id,1);
  localSave(g);
  g.state.score=72000.2;
  g.state.levelIndex=7;
  const partner=g.characters.find(c=>c.id!==id);
  const ally=g.createCompanion(partner,0,5);
  ally.hp-=11;
  g.state.companions=[ally];
  for(let level=2;level<=20;level++){
    p.level=level;
    g.run('applyAutoLevelGains(state.player,state.player.level)');
    const cards=g.getEligibleUpgradeChoices(p);
    if(cards.length) g.learnTechnique(p,cards[cards.length-1]);
  }
  Object.assign(p,{power:64,hp:p.maxHp-71,superPellets:2,specialCooldown:79,specialCooldownMax:210});
  if(id==='scarlett-glumpkin')g.run('state.scarlettBrambleDrone=createScarlettBrambleDrone(state.player,true); scaleScarlettBrambleDroneForLevel(state.scarlettBrambleDrone,2);state.scarlettBrambleDrone.hp-=9');
  const before=JSON.stringify(g.run('saveProgress();checkpoint'));
  p.hp=1;
  g.lead(id,1);
  g.state.levelIndex=7;
  g.run('restoreProgress(loadProgress());saveProgress()');
  expect(JSON.stringify(g.run('checkpoint'))).toBe(before);
  const restored=g.state.player;
  for(const stat of ['maxHp','maxPower','speed','basicDamageMultiplier','specialEffectMultiplier','knockbackResistanceMultiplier']){
    expect(restored[stat]).toBeCloseTo(p[stat]);
  }
  expect({...restored.upgradeRanks}).toEqual({...p.upgradeRanks});
  expect([...restored.selectedUpgrades]).toEqual([...p.selectedUpgrades]);
  expect(g.state.companions[0].hp).toBe(ally.hp);
});

test('bad or legacy saves are ignored and practice cannot produce a ranked save',()=>{
  const g=bayou();g.lead('possumatli',1);localSave(g);
  g.state.levelIndex=1;
  g.run('saveProgress()');
  expect(g.run('!!loadProgress()')).toBe(true);
  for(const edit of ['d.stage=10','d.stage=-1','d.score=-1','d.leader=null','d.leader.id="absent"',
    'd.leader.level=8;d.leader.choices=[{level:3,id:"__proto__"}]','d.partner={}','d.leader.hp=null']){
    g.run('(()=>{const d=JSON.parse(JSON.stringify(checkpoint));'+edit+';localStorage.setItem(SAVE_SLOT_KEY,JSON.stringify(d))})()');
    expect(g.run('loadProgress()')).toBeNull();
  }
  g.run('localStorage.setItem(SAVE_SLOT_KEY,"{");');
  expect(g.run('loadProgress()')).toBeNull();
  g.run('localStorage.setItem(SAVE_SLOT_KEY,JSON.stringify({level:3,xp:10}));');
  expect(g.run('loadProgress()')).toBeNull();
  g.run('enterPracticeMode();saveProgress()');
  expect(g.run('checkpoint')).toBeNull();
  expect(g.run('loadProgress()')).toBeNull();
});

test.each(['sentroid','origamiDragon','telematron'])('%s locks a dodgeable attack before the warning finishes',type=>{
  function tick(dodge) {
    const g=bayou(),p=g.lead('billy-boxby',1);
    const e=g.place(130,type);
    e.specialCooldown=0;
    g.run('updateEnemySpecial(state.enemies[0],state.player)');
    expect(e.lockOn).toBeTruthy();
    if(dodge){
      if(type==='telematron')p.x-=86;
      if(type==='sentroid'){p.y-=57;e.y=p.y;}
      if(type==='origamiDragon')p.x=e.x+74;
    }
    const t=e.specialTelegraphFrames;
    expect(t).toBeGreaterThan(30);
    for(let i=0;i<t;i++)g.run('updateEnemySpecial(state.enemies[0],state.player)');
    expect(e.lockOn).toBeNull();
    return p.maxHp-p.hp;
  }
  expect(tick(false)).toBeGreaterThan(0);
  expect(tick(true)).toBe(0);
});

test('all 44 stage traps use finite bounds and the floor radius matches the drawing',()=>{
  const g=bayou();g.lead('possumatli',1);
  let count=0;
  for(let i=1;i<=9;i++){
    g.state.levelIndex=i;g.state.hazards=[];
    g.run('spawnStageHazards()');
    for(const h of g.state.hazards){
      count++;
      expect(h.w*h.h).toBeGreaterThan(0);
      expect(Number.isFinite(h.x+h.y+h.timer)).toBe(true);
      if (h.sub==='pusher' || h.sub==='emitter') continue;
      g.state.enemies=[h];
      const inside=(delta,z=0)=>g.run('TrapArt.contains(state.enemies[0],{x:'+h.x+',y:'+(h.y+delta)+',z:'+z+'})');
      expect(inside(.55*h.radius)).toBe(true);
      expect(inside(.57*h.radius)).toBe(false);
      if (['roller','zone-pool','grabber'].includes(h.sub)) expect(inside(0,55)).toBe(false);
    }
  }
  expect(count).toBe(44);
});

test('holding right crosses the wisp even for the slowest fighter',()=>{
  const g=bayou(),p=g.lead('old-man-croc',1);
  g.state.levelIndex=3;
  g.run("spawnStageHazards();state.hazards=state.hazards.filter(h=>h.label==='Wisp possession')");
  const wisp=g.state.hazards[0];
  wisp.x=p.x+wisp.radius+20;
  wisp.y=p.y;
  g.input.right=true;
  let reversed=false;
  for(let f=0;f<320;f++){
    g.updatePlayer(1000/60);
    g.run('updateStageHazard(state.hazards[0],state.player)');
    if(p.confusionTimer>0)reversed=true;
  }
  expect(reversed).toBe(true);
  expect(p.confusionTimer).toBe(0);
  expect(p.x).toBeGreaterThan(wisp.x+wisp.radius);
});
