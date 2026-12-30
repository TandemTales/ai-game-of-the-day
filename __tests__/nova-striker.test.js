const N=require('../nova-striker/sortie');
const ports=require('../nova-striker/ports');
function seeded(number=1){
  return ()=>((number=(number*1664525+1013904223)>>>0)/4294967296);
}
function start(name=''){
  const s=N.create(name,seeded());
  s.events.length=0;
  return s;
}
function advance(s,n=1,input={}){
  for(let j=0;j<n;j++)N.tick(s,input);
}
function attack(s,dx=0){
  s.shots.push({x:s.player.x+s.ux*dx,y:s.player.y,t:0,r:6,
    vx:0,vy:0,kind:'pulse',alive:true,good:false});
}
function pickup(s,item){
  const {x,y}=s.player;
  s.drops.push({item,x,y,t:0,vx:0,vy:0});
}
function target(s,kind,y=156){
  const e=s.enemies.find(v=>v.name===kind);
  s.enemies=[e];
  e.x=e.mid=s.player.x;
  e.y=y;
  e.phase=0;
  e.wait=1000;
  return e;
}

describe('Nova Striker patrols and equipment',()=>{
  test('every combatant has both an armed pose and a practice encounter',()=>{
    for(const [name,f] of Object.entries(N.fleet)){
      const s=start(name);
      const e=name==='striker'?s.player:s.enemies.find(e=>e.name===name);
      expect(e.name).toBe(name);
      expect(s.wave).toBe(f.wave);
      expect(s.drill).toBe(name);
      expect(s.ghost).toBe(name==='striker');
      expect(ports[name]).toHaveLength(12);
      for(let j=24;j<36;j++){
        for(let p=0;p<ports[name][j-24].length;p++){
          const c=N.port(s,e,p,j);
          expect(Math.abs(e.x-c.x)).toBeLessThan(f.size*.5);
          expect(Math.abs(e.y-c.y)).toBeLessThan(f.size*.5);
        }
      }
    }
  });
  test('four bosses and four distinct skies span fifteen waves',()=>{
    const s=start();
    for(let i=1;i<=15;i++){
      N.setupWave(s,i);
      expect(s.wave).toBe(i);
      expect(s.enemies.find(e=>e.boss)?.name).toBe(N.bosses[i]);
      const ev=s.events.at(-1);
      expect(ev.wave).toBe(i);
      expect(ev.roster).toContain('striker');
      for(const e of s.enemies)expect(ev.roster).toContain(e.name);
    }
    expect([1,5,9,13,15].map(n=>N.region(n)[0])).toEqual(['orbit','rift','veil','corona','corona']);
  });
  test('first pair of takedowns guarantees the wing guns',()=>{
    const s=start();
    for(let i=0;i<2;i++){
      const e=s.enemies[0];
      e.y=122;e.hp=.5;
      s.shots.push({x:e.x+44*Math.sin(e.phase),y:117,vx:0,vy:0,t:0,good:true,
         alive:true,r:3,damage:1,kind:'bolt'});
      advance(s);
    }
    expect(s.kills).toBe(2);
    expect(s.score).toBe(200);
    expect(s.drops.map(d=>d.item)).toEqual(['twin']);
  });
  test.each([[900,600],[390,734],[844,379]])('the two bolts converge on the sight at %i x %i',(w,h)=>{
    const s=start();
    N.setupWave(s,5);
    N.setView(s,w,h);
    s.power.twin=1;
    const e=target(s,'lance',331);
    // Center the enemy when the bolts arrive, about 0.25 seconds in.
    e.phase=-.723*.25;
    advance(s);
    expect(s.shots).toHaveLength(2);
    expect(Math.abs(s.shots[0].x-s.player.x)).toBeGreaterThan(19*s.ux);
    advance(s,38);
    expect(e.full-e.hp).toBeCloseTo(1.44);
  });
  test('a capsule never increases a weapon past its cap',()=>{
    const s=start();
    for(const key of N.upgrades){
      s.power[key]=N.items[key][1];
      pickup(s,key);
    }
    advance(s);
    expect(s.player.shield).toBe(true);
    expect(s.score).toBe(5*200);
    expect(s.power).toEqual({fire:5,twin:1,missile:2,laser:2,spread:1,electro:1});
  });
  test('a shield and the grace period protect against a swarm, not the next wave of shots',()=>{
    const s=start();
    pickup(s,'shield');
    advance(s);
    attack(s);attack(s);
    advance(s,30);
    expect(s.player.lives).toBe(5);
    expect(s.player.shield).toBe(false);
    advance(s,138);
    expect(s.player.lives).toBe(4);
    expect(s.events.filter(e=>e.kind==='hit')).toHaveLength(1);
  });
  test('the white core is vulnerable but the wings are safe after rotation',()=>{
    const s=start();
    for(const [w,h] of [[1366,756],[360,688],[768,453]]){
      N.setView(s,w,h);
      s.shots=[];
      attack(s,14);
      const lives=s.player.lives;
      advance(s);
      expect(s.player.lives).toBe(lives);
      attack(s,-12);
      advance(s);
      expect(s.player.lives).toBe(lives-1);
      s.player.guard=0;
    }
  });
  test('shootable explosives break before they can hit the hull',()=>{
    const s=start();
    for(const kind of ['bomb','meteor']){
      attack(s);
      s.shots.at(-1).kind=kind;
      s.shots.push({...s.shots.at(-1),kind:'bolt',damage:1,good:true});
      advance(s);
      expect(s.player.lives).toBe(5);
      expect(s.shots.some(b=>b.kind===kind)).toBe(false);
    }
  });
  test('escorts disappear on a boss kill without generating farmable rewards',()=>{
    const s=start('oracle');
    const boss=s.enemies[0];
    boss.age=4;boss.hp=.1;
    const scout={...boss,escort:true,name:'brood',hp:1,boss:false};
    s.enemies.push(scout);
    s.beams.push({x:341,y:513,r:150,left:.11,power:3,hit:new Set(),good:true});
    advance(s);
    expect(s.score).toBe(N.fleet.oracle.points);
    expect(s.enemies).toHaveLength(0);
    expect(s.kills).toBe(1);
    expect(s.drops).toHaveLength(0);
    advance(s,150);
    expect(s.over).toBe('won');
  });
  test('a returning ship warns before throwing a meteor',()=>{
    const s=start();
    s.clock=4;
    target(s,'brood',642).mid=173;
    advance(s);
    expect(s.warnings).toHaveLength(1);
    expect(s.shots.some(b=>b.kind==='meteor')).toBe(false);
    advance(s,81);
    expect(s.warnings).toHaveLength(0);
    expect(s.shots.some(b=>b.kind==='meteor')).toBe(true);
  });
  test('the final boss fires into the marked lane even when you move',()=>{
    const s=start('empress');
    const boss=s.enemies[0];
    boss.age=3;boss.count=2;boss.wait=0;
    advance(s);
    const lane=boss.aim;
    expect(boss.pattern).toBe('beam');
    advance(s,56,{left:true});
    expect(s.beams.some(b=>!b.good)).toBe(false);
    advance(s,8);
    const beam=s.beams.find(b=>!b.good);
    expect(beam.x).toEqual(lane);
    expect(Math.abs(beam.x-N.port(s,boss,0).x)).toBeLessThan(6);
    expect(s.player.lives).toBe(5);
    s.player.x=lane;
    advance(s);
    expect(s.player.lives).toBe(4);
  });
  test('the breather waits for a final pickup, then the next wave starts',()=>{
    const s=start();
    s.enemies=[];
    s.drops.push({x:450,y:45,item:'twin',vx:0,vy:120,t:0});
    advance(s,195);
    expect(s.wave).toBe(1);
    expect(s.clear).toBeGreaterThan(0);
    expect(s.shots).toEqual([]);
    advance(s,315);
    expect(s.wave).toBe(2);
    expect(s.power.twin).toBe(1);
  });
  test('the campaign and practice have independent last waves',()=>{
    for(const drill of ['brood','striker','']){
      const s=start(drill);
      s.enemies=[];
      advance(s,142);
      if(drill==='brood'){
        expect(s.over).toBe('won');
      }else{
        expect(s.over).toBe('');
        expect(s.wave).toBe(2);
        N.setupWave(s,15);
        s.enemies=[];
        advance(s,135);
        expect(s.over).toBe('won');
        expect(s.wave).toBe(15);
      }
    }
  });
  test('steering, drops, and weapons freeze on the lethal hit',()=>{
    const s=start();
    s.player.lives=1;
    attack(s);
    pickup(s,'life');
    advance(s);
    expect(s.over).toBe('lost');
    expect(s.player.lives).toBe(0);
    const before=JSON.stringify(s);
    advance(s,500,{left:true});
    expect(JSON.stringify(s)).toBe(before);
    expect(s.events.filter(e=>e.kind==='end')).toHaveLength(1);
  });
});
