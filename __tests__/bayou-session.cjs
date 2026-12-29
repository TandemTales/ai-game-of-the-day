// Exercise the actual classic scripts without loading images, music or the network.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const file = name => fs.readFileSync(path.join(__dirname,'../bayou-brawlers',name),'utf8');
const html = file('index.html');
const source = html.split('<script>').find(s => s.includes("const canvas = document.getElementById('game')"))
  .split('</script>')[0].replace(/\n +init\(\);\s*$/, '');
const script = new vm.Script(file('dock.js')+'\n'+file('props.js')+'\n'+file('scenery.js')+'\n'+file('combat.js')+'\n'+file('checkpoint.js')+'\n'+source, {filename:'bayou-game.js'});

function bayou(random = () => .98) {
  const noop = () => {};
  const node = {
    width:960,height:540,style:{setProperty:noop},classList:{contains:()=>false,toggle:noop,add:noop,remove:noop},
    dataset:{},addEventListener:noop,appendChild:noop,getContext:()=>({}),setAttribute:noop
  };
  const math = Object.create(Math);
  math.random = random;
  const context = vm.createContext({console, Math:math, GAME_ID:'bayou-brawlers', performance, URLSearchParams, Audio:class {addEventListener() {} pause() {} play() {return Promise.resolve();}},Image:class {},
    window:{setTimeout:noop,addEventListener:noop,location:{search:''}},setTimeout:noop,requestAnimationFrame:noop,
    localStorage:{getItem:()=>null,setItem:noop},document:{
      addEventListener:noop,createElement:()=>({...node}),getElementById:()=>({...node}),
      querySelector:()=>null,querySelectorAll:()=>[],documentElement:node,body:node
    }
  });
  script.runInContext(context);
  const run = js => vm.runInContext(js,context);
  const g = run(`(() => {
    playPlayerSfx = playEnemySfx = spawnImpactBurst = showNotification = () => {};
    return {state,characters,levels,input, enemyTypes, cards:CHARACTER_UPGRADES, plans:COMPANION_UPGRADE_PLANS,
      createPlayer, createCompanion, createEnemy, learnTechnique, getEligibleUpgradeChoices, applyChosenUpgrade,
      applyStatus, applyStun, addPower, updatePlayer, updateEnemies, updateCompanions, updateEffects,
      updateProjectiles, updateEnemyStatuses, doAttack, handleAttacks, attackStats, attackCooldown,
      castCharacterAbility, damageEnemy, damagePlayer, damageCompanion, recordHits, onDefeat, tickTechniques,
      strikeMultiplier, defenseMultiplier, movementMultiplier, getPlayerDodgeChance,
      getEnvironmentalHazardSlowMultiplier, applyPlayerPush, getTerritorialBeastDamageMultiplier,
      getMechanizedMomentumBonusPct, isPlayerInvulnerable, canStrike, getEnemyHitbox, getPlayerHitbox,
      triggerDustCollectorPowerGain, applyCharacterOnHitStatus, getUpgradeRank, getBasicDamageMultiplier,
      spawnPlayerAttackProjectile, ricochetChance, projectileImpact, homeShot, pulseZone, pulseFrost,
      learn: (player,id) => {
        const card=CHARACTER_UPGRADES[player.charData.id].find(item=>item.id === id);
        if (!card) throw new Error('Unexpected upgrade '+id);
        return learnTechnique(player,card);
      }
    };
  })()`);
  g.run=run;
  g.math=math;
  g.lead=(key,level=8)=>{
    const p = g.createPlayer(g.characters.find(c=>c.id===key));
    Object.assign(p,{x:360,y:408,level});
    Object.assign(g.state,{player:p,running:true,levelIndex:0,levelWidth:3400,levelHeight:540,
      enemies:[],effects:[],projectiles:[],hazards:[],pickups:[],companions:[],scarlettBrambleDrone:null});
    return p;
  };
  g.place=(dx=75,kind='hiredGun',hp=1000,dy=0)=>{
    const p=g.state.player;
    const enemy=g.createEnemy(kind,p.x+dx,p.y+dy,false,{});
    Object.assign(enemy,{hp,maxHp:hp,invulnFrames:0,spawnFadeFrames:0,specialCooldown:600});
    g.state.enemies.push(enemy);
    return enemy;
  };
  g.frames=(n,callback)=>{ for(let i=0;i<n;i++) callback(1000/60); };
  return g;
}
module.exports=bayou;
