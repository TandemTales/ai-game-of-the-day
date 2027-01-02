// The aim guide and live shot advance the same deterministic table, including
// shell boosts, portal exits, bomb chains and hits on King Ink.
const Table = (() => {
  const W = 900, H = 640, R = 26, HZ = 120, PUFF = 142, BOMB = 174, RANGE = 1240;
  const radii = { fish:36, ice:40, star:30, pearl:15, bomb:32, shell:45, spike:38, king:63, gate:42 };
  const inside = (a,b,r) => (a.x-b.x)**2 + (a.y-b.y)**2 <= r*r;
  const target = o => o.kind === 'fish' || o.kind === 'ice';
  const points = {fish:200, star:300, pearl:25, spike:50, bomb:50, king:150, ice:50};

  function make(level) {
    const [x,y] = level.start;
    const items = [];
    function add(kind, list = []) {
      for (const [x,y,hp] of list) items.push({kind,x,y,hp:hp||1,r:radii[kind],id:items.length});
    }
    add('fish', level.fish);
    add('ice', level.ice);
    add('star', [level.star]);
    add('pearl', level.pearls);
    add('bomb', level.bombs);
    add('spike', level.spikes);
    add('gate', level.gates);
    add('shell', level.shells);
    if (level.king) add('king', [level.king]);
    return { level, items, x,y, phase:'aim', shots:level.shots, score:0, tick:0,
      angle:Math.atan2(level.fish[0][1]-y,level.fish[0][0]-x), fish:items.filter(target).length,
      saved:0, star:false, chain:0, bestChain:0, mult:1, events:[], bonus:0 };
  }
  function event(s,type,o=s,details={}) {
    if (!s.preview) s.events.push({type,x:o.x,y:o.y,...details});
  }
  function fire(s,angle) {
    if (s.phase !== 'aim' || !Number.isFinite(angle)) return false;
    s.phase='swim';
    s.angle=angle;
    s.dx=Math.cos(angle);
    s.dy=Math.sin(angle);
    s.left=RANGE;
    s.shots--;
    s.puff=true;
    s.mult=1;
    s.chain=0;
    s.tick=0;
    s.stung=false;
    s.inGate=false;
    for (const o of s.items) {
      o.boosted=false;
      o.touching=false;
    }
    event(s,'fire');
    return true;
  }
  function bank(s,o,kind) {
    s.mult=Math.min(6,s.mult+1);
    event(s,'bank',o,{kind,mult:s.mult});
  }
  function hit(s,o) {
    const kind=o.kind;
    if (o.gone || !points[kind]) return;
    if (kind==='ice') {
      o.kind='fish';
      o.r=radii.fish;
    } else {
      o.gone=--o.hp<=0;
      if (kind==='fish') s.saved++;
      if (kind==='star') s.star=true;
    }
    const value=points[kind]*s.mult;
    s.score+=value;
    s.chain++;
    s.bestChain=Math.max(s.chain,s.bestChain);
    event(s,'hit',o,{kind,value,mult:s.mult,chain:s.chain,id:o.id,gone:o.gone});
    s.mult=Math.min(6,s.mult+1);
    if (kind==='bomb') explode(s,o,BOMB);
  }
  function explode(s,origin,radius) {
    event(s,'wave',origin,{radius});
    // Chained bombs are separate impacts. An exploding bomb is already gone.
    for (const o of s.items) {
      if (!o.gone && inside(origin,o,radius + (o.kind==='king'?35:0))) hit(s,o);
    }
  }
  function burst(s) {
    if (s.phase!=='swim' || !s.puff) return false;
    s.puff=false;
    explode(s,s,PUFF);
    return true;
  }
  // Slow only the display clock as an urchin comes within reach. The fixed
  // stepping, trajectory and points stay identical to the guide and replays.
  function danger(s) {
    return s.phase==='swim' && s.puff && s.items.some(o=>{
      if (o.gone || o.kind!=='spike' || !inside(s,o,PUFF)) return false;
      const x=o.x-s.x, y=o.y-s.y;
      return x*s.dx+y*s.dy>0 && Math.abs(x*s.dy-y*s.dx)<o.r+R;
    });
  }
  function reflect(s,o) {
    const x=s.x-o.x, y=s.y-o.y;
    const d=Math.hypot(x,y);
    const nx=d ? x/d : -s.dx, ny=d ? y/d : -s.dy;
    s.x=o.x+nx*(o.r+R+0.01);
    s.y=o.y+ny*(o.r+R+0.01);
    const dot=nx*s.dx+ny*s.dy;
    if (dot<0) {
      s.dx-=2*dot*nx;
      s.dy-=2*dot*ny;
    }
    if (o.kind==='shell') {
      if (!o.boosted) s.left+=220;
      o.boosted=true;
      bank(s,s,'shell');
    } else hit(s,o);
  }
  function wall(s) {
    if (s.x<R || s.x>W-R) {
      s.x=s.x<R ? R*2-s.x : 2*(W-R)-s.x;
      s.dx*=-1;
      bank(s,s,'wall');
    }
    if (s.y<R || s.y>H-R) {
      s.y=s.y<R ? R*2-s.y : 2*(H-R)-s.y;
      s.dy*=-1;
      bank(s,s,'wall');
    }
  }
  function settle(s) {
    if (s.puff) burst(s);
    const king=s.items.find(o=>!o.gone && o.kind==='king');
    if (s.saved===s.fish && !king) {
      s.phase='clear';
      s.bonus=s.shots*300;
      s.score+=s.bonus;
    } else if (!s.shots) s.phase='empty';
    else {
      s.phase='aim';
      if (king && s.level.patrol) {
        const path=[s.level.king, ...s.level.patrol];
        const [x,y]=path[(s.level.shots-s.shots)%path.length];
        // Never land on the player, even if a shot stops on the next patrol spot.
        if (!inside(s,{x,y},king.r+R+8) && (king.x!==x || king.y!==y)) {
          event(s,'vanish',king);
          Object.assign(king,{x,y});
          event(s,'arrive',king);
        }
      }
      s.angle=Math.atan2(s.dy,s.dx);
    }
    event(s,'settle');
  }
  function tick(s) {
    if (s.phase!=='swim') return;
    s.tick++;
    const dist=Math.min(s.left,(370+Math.min(280,s.left*.65))/HZ);
    s.x+=s.dx*dist;
    s.y+=s.dy*dist;
    s.left-=dist;
    wall(s);
    let onGate=false;
    for (const o of s.items) {
      if (o.gone) continue;
      const radius=o.kind==='gate'?o.r : o.r+R;
      if (!inside(s,o,radius)) {
        o.touching=false;
        continue;
      }
      if (o.kind==='gate') {
        onGate=true;
        if (!s.inGate) {
          const exit=s.items.find(i=>i.kind==='gate' && i!==o);
          event(s,'vanish',s);
          s.x=exit.x;
          s.y=exit.y;
          s.inGate=true;
          bank(s,s,'gate');
          event(s,'arrive',s);
        }
      } else if (o.kind==='spike') {
        o.gone=true;
        s.stung=true;
        s.puff=false;
        s.left=0;
        event(s,'sting',o);
        break;
      } else if (o.kind==='shell' || o.kind==='king') {
        reflect(s,o);
      } else if (!o.touching) {
        hit(s,o);
        o.touching=true;
      }
    }
    s.inGate=onGate;
    if (s.left<=0) settle(s);
  }
  function predict(s,angle) {
    const copy={...s,preview:true,events:[],items:s.items.map(o=>({...o}))};
    if (!fire(copy,angle)) return [];
    const path=[];
    let x=copy.x,y=copy.y;
    while (copy.phase==='swim') {
      tick(copy);
      const jump=!inside(copy,{x,y},100);
      if (jump || copy.tick%5===0 || copy.phase!=='swim') path.push({x:copy.x,y:copy.y,jump});
      x=copy.x;
      y=copy.y;
    }
    path[path.length-1].stop=copy.stung;
    return path;
  }
  return { W,H,R,HZ,PUFF,BOMB,RANGE,make,fire,tick,burst,danger,predict };
})();
if (typeof module !== 'undefined') module.exports = Table;
