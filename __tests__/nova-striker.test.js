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
  s.shots.push({x:s.player.x+dx,y:s.player.y,t:0,r:6,
    vx:0,vy:0,kind:'pulse',alive:true,good:false});
}
function pickup(s,item){
  const {x,y}=s.player;
  s.drops.push({item,x,y,t:0,vx:0,vy:0});
}
function target(s,kind,y=156){
  const e=s.enemies.find(v=>v.name===kind);
  s.enemies=[e];
  e.x=s.player.x;
  e.y=y;
  e.phase=0;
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
  test('each wave matches the original ship count and total health',()=>{
    const s=start();
    const totals=[[6,8],[6,9],[6,10],[1,37],[13,32],[14,39],[17,58],[1,180],
                  [21,74],[21,93],[21,93],[1,390],[21,114],[21,116],[1,750]];
    totals.forEach(([count,hp],i)=>{
      N.setupWave(s,i+1);
      expect(s.enemies).toHaveLength(count);
      expect(s.enemies.reduce((sum,e)=>sum+e.hp,0)).toBe(hp);
    });
  });
  test.each([[.005,'life'],[.04,'fire'],[.075,'shield'],[.09,null]])(
    'ordinary loot roll %f gives %s without guaranteed early upgrades',(roll,item)=>{
      const s=start();
      s.random=()=>roll;
      for(let i=0;i<2;i++){
        const e=s.enemies[0];
        e.y=122;
        s.shots.push({x:e.x,y:e.y,vx:0,vy:0,t:0,good:true,
          alive:true,r:3,damage:1,kind:'bolt'});
        advance(s);
      }
      expect(s.kills).toBe(2);
      expect(s.score).toBe(200);
      expect(s.drops.map(d=>d.item)).toEqual(item?[item,item]:[]);
    });
  test('normal shots need two hits to defeat a wave one fighter',()=>{
    const s=start();
    const e=target(s,'brood',210);
    e.vy=e.amp=0;
    advance(s,12);
    expect(s.shots).toHaveLength(0);
    advance(s,13);
    expect(s.shots[0].damage).toBe(.5);
    advance(s,10);
    expect(e.hp).toBe(.5);
    advance(s,13);
    expect(s.kills).toBe(1);
  });
  test.each([[900,600],[390,734],[844,379]])('the two bolts converge on the sight at %i x %i',(w,h)=>{
    const s=start();
    N.setupWave(s,5);
    N.setView(s,w,h);
    s.power.twin=1;
    const e=target(s,'lance',331);
    e.vy=e.amp=0;
    advance(s,13);
    expect(s.shots).toHaveLength(2);
    expect(Math.abs(s.shots[0].x-s.player.x)).toBeGreaterThan(18*s.ux);
    advance(s,12);
    expect(e.full-e.hp).toBe(1);
  });
  test('a capsule never increases a weapon past its cap',()=>{
    const s=start();
    for(const key of N.upgrades){
      s.power[key]=N.items[key][1];
      pickup(s,key);
    }
    advance(s);
    expect(s.player.shield).toBe(false);
    expect(s.score).toBe(0);
    expect(s.power).toEqual({fire:5,twin:1,missile:2,laser:2,spread:1,electro:1});
  });
  test('a shield absorbs one projectile and the hull guard starts on damage',()=>{
    const s=start();
    pickup(s,'shield');
    advance(s);
    attack(s);attack(s);
    advance(s);
    expect(s.player.lives).toBe(4);
    expect(s.player.shield).toBe(false);
    attack(s);
    advance(s);
    expect(s.player.lives).toBe(4);
    expect(s.events.filter(e=>e.kind==='hit')).toHaveLength(1);
  });
  test('simultaneous bullets resolve together without negative lives',()=>{
    const s=start();
    attack(s);attack(s);
    advance(s);
    expect(s.player.lives).toBe(3);
    s.player.guard=0;s.player.lives=1;
    attack(s);attack(s);
    advance(s);
    expect(s.over).toBe('lost');
    expect(s.player.lives).toBe(0);
  });
  test('the original player hull stays constant across rotation',()=>{
    const s=start();
    for(const [w,h] of [[1366,756],[360,688],[768,453]]){
      N.setView(s,w,h);
      s.shots=[];
      attack(s,19);
      const lives=s.player.lives;
      advance(s);
      expect(s.player.lives).toBe(lives);
      attack(s,-18);
      advance(s);
      expect(s.player.lives).toBe(lives-1);
      s.player.guard=0;
    }
  });
  test('meteors and bomber rounds must be dodged even when firing',()=>{
    for(const kind of ['bomb','meteor']){
      const s=start();
      attack(s);
      s.shots.at(-1).kind=kind;
      s.shots.push({...s.shots.at(-1),kind:'bolt',damage:1,good:true});
      advance(s);
      expect(s.player.lives).toBe(4);
    }
  });
  test('escorts outlive the boss and block wave completion without farmable points',()=>{
    const s=start('oracle');
    const boss=s.enemies[0];
    boss.y=160;boss.vy=0;boss.spawnT=3.5;
    advance(s);
    expect(s.enemies.filter(e=>e.escort)).toHaveLength(2);
    boss.hp=.1;
    s.beams.push({x:450,y:513,r:4,left:.11,power:3,hit:new Set(),good:true});
    advance(s);
    expect(s.score).toBe(N.fleet.oracle.points);
    expect(s.enemies).toHaveLength(2);
    expect(s.kills).toBe(1);
    expect(s.drops).toHaveLength(2);
    expect(s.clear).toBe(0);
    for(const e of s.enemies){e.y=60;e.hp=1;}
    s.beams.push({x:450,y:513,r:450,left:.11,power:3,hit:new Set(),good:true});
    advance(s);
    expect(s.score).toBe(N.fleet.oracle.points);
    expect(s.enemies).toHaveLength(0);
    advance(s,400);
    expect(s.over).toBe('won');
  });
  test('a returning ship warns before throwing a meteor',()=>{
    const s=start();
    s.clock=4;
    target(s,'brood',642).x=173;
    advance(s);
    expect(s.warnings).toHaveLength(1);
    expect(s.shots.some(b=>b.kind==='meteor')).toBe(false);
    advance(s,81);
    expect(s.warnings).toHaveLength(0);
    expect(s.shots.some(b=>b.kind==='meteor')).toBe(true);
  });
  test('the randomized final boss combines rotating rings with sustained spirals',()=>{
    const s=start('empress');
    s.random=()=>0;
    const boss=s.enemies[0];
    boss.y=160;boss.vy=0;
    advance(s,9);
    expect(boss.mode).toBe('spiral');
    expect(s.shots.filter(b=>!b.good)).toHaveLength(4);
    advance(s,74);
    expect(s.shots.filter(b=>Math.abs(Math.hypot(b.vx,b.vy)-204)<.01)).toHaveLength(10);
    expect(s.events.filter(e=>e.kind==='muzzle')).toHaveLength(10);
    s.random=()=>.9;
    advance(s,120);
    expect(boss.mode).toBe('escort');
  });
  test('the Empress can summon more than three pairs of five-HP escorts',()=>{
    const s=start('empress');
    const boss=s.enemies[0];
    boss.y=160;boss.vy=0;
    s.random=()=>.9;
    for(let j=0;j<10;j++){
      boss.spawnT=2.8;
      advance(s);
    }
    const escorts=s.enemies.filter(e=>e.escort);
    expect(escorts).toHaveLength(18);
    expect(escorts.every(e=>e.hp===5)).toBe(true);
  });
  test('the fourth aimed burst fires into the marked lane even when you move',()=>{
    const s=start('empress');
    const boss=s.enemies[0];
    s.random=()=>.5;
    boss.y=160;boss.vy=0;s.player.guard=3.1;
    advance(s,151);
    const lane=boss.aim;
    expect(boss.pattern).toBe('beam');
    advance(s,26,{left:true});
    expect(s.beams.some(b=>!b.good)).toBe(false);
    advance(s,4);
    const beam=s.beams.find(b=>!b.good);
    expect(beam.x).toEqual(lane);
    expect(Math.abs(beam.x-N.port(s,boss,0).x)).toBeLessThan(6);
    expect(s.player.lives).toBe(5);
    s.player.x=lane;s.player.guard=0;s.shots=[];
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
    s.drops[0].y=300;
    advance(s);
    expect(s.over).toBe('lost');
    expect(s.player.lives).toBe(0);
    const before=JSON.stringify(s);
    advance(s,500,{left:true});
    expect(JSON.stringify(s)).toBe(before);
    expect(s.events.filter(e=>e.kind==='end')).toHaveLength(1);
  });
});
