const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const directory = path.resolve(__dirname,'../midnight-menagerie');
const html = fs.readFileSync(path.join(directory,'index.html'),'utf8');
const source = html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('/* boot */'));

// Use the real turn engine. Presentation, delayed result screens and the
// discard picker are exercised separately in tools/arcade-browser.cjs.
function manor(seed = 87) {
  const noop = ()=>{};
  const node = {addEventListener:noop,style:{},classList:{remove:noop,add:noop}};
  const context = vm.createContext({
    document:{getElementById:()=>node,querySelector:()=>null},
    window:{matchMedia:()=>({matches:true}),addEventListener:noop},
    localStorage:{getItem:()=>null,removeItem:noop},
    setTimeout:(cb,ms)=>{if(ms<500)cb();},clearTimeout:noop,
    seed
  });
  return vm.runInContext(source + `
    Math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    Sound.muted = true;
    function dummy(){}
    renderCombat = mountArena = renderTopbar = playBriar = banner = saveRun =
      toast = floatText = spark = showRewards = dummy;
    promptDiscard = async () => { if (G.cb.hand.length) discardCard(G.cb.hand[0]); };
    newRun();
    ({G, CARDS, ENCOUNTERS, ENEMIES, PETS, TREATS, NODE_ICONS, startCombat,
      endTurn, playCard, cardText, canPlayCard, makeCard, livingEnemies,
      newRun, nextEnemyMove, intentDetails, damageEnemy, damagePlayer, executeEnemyMove, addStatus,
      cardCost, cardName, cval, cdef, previewDamage, previewBlock, gainPet, gainCoins,
      shuffle, pick, healPlayer, combatVictory, useTreat, upgradeRandomCards, randomPet,
      randomCardsForReward, generateMap, availableNodeKeys, getStat, attackDamage})
  `, context);
}

test('each card, enemy, pet, treat and room references a real illustration',()=>{
  const m=manor();
  const css=fs.readFileSync(path.join(directory,'assets/sigils.css'),'utf8');
  for (const id of [...Object.keys(m.CARDS), ...Object.keys(m.ENEMIES), ...Object.keys(m.PETS),
      ...Object.keys(m.TREATS), ...Object.values(m.NODE_ICONS),'coins','deck']) {
    expect(css).toContain('[data-id="'+id+'"]');
  }
  for(const [,sheet] of css.matchAll(/url\(([^)]+)\)/g)){
    expect(fs.existsSync(path.join(directory,'assets',sheet))).toBe(true);
  }
});

test('all 71 cards resolve with valid costs and values in base and upgraded form',async()=>{
  const m=manor();
  expect(Object.keys(m.CARDS)).toHaveLength(71);
  for(const def of Object.values(m.CARDS))for(const up of [false,true]){
    m.newRun();
    m.startCombat('fight',['graverat','wickwisp']);
    const cb=m.G.cb, card=m.makeCard(def.id);
    card.up=up;
    cb.hand.push(card);
    expect(m.cardText(card,true)).not.toMatch(/undefined|NaN|\{|\?/);
    expect(m.canPlayCard(card)).toBe(!def.unplayable);
    if(!m.canPlayCard(card)) continue;
    await m.playCard(card,def.target==='enemy'?cb.enemies[0]:null);
    expect(cb.hand).not.toContain(card);
    expect(cb.busy).toBe(false);
    expect(cb.energy).toBeGreaterThanOrEqual(0);
    expect(cb.block).toBeGreaterThanOrEqual(0);
    expect(cb.enemies.every(e=>Number.isFinite(e.hp)&&e.hp>=0)).toBe(true);
  }
});

test('all 31 enemies have valid telegraphs and moves across a long fight', async()=>{
  const m=manor();
  expect(Object.keys(m.ENEMIES)).toHaveLength(31);
  for(const id in m.ENEMIES){
    m.newRun();
    m.startCombat('fight',[id]);
    const e=m.G.cb.enemies[0];
    for(const move in m.ENEMIES[id].moves){
      expect(m.intentDetails({...e,move})).not.toMatch(/undefined|NaN/);
    }
    for(let turn=0;turn<24;turn++){
      m.G.run.hp=m.G.run.hpMax=1000;
      expect(m.ENEMIES[id].moves[e.move]).toBeDefined();
      await m.executeEnemyMove(e);
      expect(Number.isFinite(m.G.run.hp)).toBe(true);
      m.nextEnemyMove(e);
    }
  }
});

test('no generated floor has a reachable dead end before the boss',()=>{
  const m=manor();
  for (let sample=0;sample<64;sample++) {
    m.newRun();
    const nodes=m.G.run.map.nodes;
    let frontier=m.availableNodeKeys();
    for(let r=0;r<14;r++){
      const next=new Set();
      for(const key of frontier) {
        for(const n of nodes[key].next) {
          if(nodes[n].r!==r+1 || !nodes[n].prev.includes(key)) throw Error('Unlinked room '+key);
          next.add(n);
        }
        if(!nodes[key].next.length) throw Error('Unreachable boss from '+key);
      }
      frontier=[...next];
    }
    expect(frontier.map(k=>nodes[k].type)).toEqual(['boss']);
  }
});

test('a defeated attacker cannot finish a multi-hit attack through thorns',async()=>{
  const m=manor();
  m.startCombat('boss',['belfrybeast','graverat']);
  const e=m.G.cb.enemies[0];
  e.move='swarm';e.hp=1;
  m.addStatus('player','thorns',1);
  await m.executeEnemyMove(e);
  expect(e.hp).toBe(0);
  expect(m.G.run.hp).toBe(56);
});

test('X-cost attacks require energy, and defeated targets only count actual damage',async()=>{
  const m=manor();
  m.startCombat('fight',['graverat']);
  m.G.cb.energy=0;
  expect(m.canPlayCard(m.makeCard('pawflurry'))).toBe(false);
  const e=m.G.cb.enemies[0],hp=e.hp;
  expect(m.damageEnemy(e,9999)).toBe(hp);
  expect(m.G.run.stats.dmgDealt).toBe(hp);
});
