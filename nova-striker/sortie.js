// Nova Striker's campaign runs in fixed steps, independent of drawing,
// sound, and the availability of WebGL. Positions use a 900 x 600 field.
const NOVA=(function(ports){
  const W=900,H=600,DT=1/60,TAU=Math.PI*2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const bosses={4:'crown',8:'lancer',12:'oracle',15:'empress'};
  const regions=[
    ['orbit','Dawn orbit'],['rift','Eos Rift'],['veil','Azure Veil'],['corona','Corona']
  ];
  const region=n=>regions[Math.floor((n-1)/4)];
  // Radii size the visual effects. Combat uses the original hull dimensions below.
  const fleet={
    striker:{title:'Nova Striker',role:'Interceptor',wave:1,size:76,r:7,
      text:'Your cannons fire automatically. Pick up glowing capsules and keep enemy fire away from the central hull. Practice the full route with unlimited lives.'},
    brood:{title:'Scout',role:'Light fighter',wave:1,size:68,r:19,points:100,
      text:'Slide between its red shots and keep an eye on the flanks. Ships that get past you return with a meteor.'},
    bomber:{title:'Bombard',role:'Heavy bomber',wave:1,size:84,r:25,points:250,
      text:'The central gun fires fast orange charges. Dodge them and keep firing at the bomber.'},
    lance:{title:'Lance',role:'Sniper',wave:5,size:79,r:15,points:350,
      text:'A pink sight line locks onto your position. Wait until the line holds still, then slide out of it before the shot.'},
    weaver:{title:'Silkwing',role:'Flanker',wave:1,size:76,r:20,points:180,
      text:'It banks across several lanes and fires a fan of three. Get ahead of its turn, then slip between the outer bolts.'},
    crown:{title:'Thornback',role:'Boss',wave:4,size:183,r:52,hp:37,points:1500,
      text:'Its three shots fan out toward you. Dodge the volley and shoot the red stone between attacks.'},
    lancer:{title:'Starburst',role:'Boss',wave:8,size:208,r:53,hp:180,points:2500,
      text:'The batteries fire rotating rings. Follow a gap and prepare for the next ring.'},
    oracle:{title:'Oracle',role:'Boss',wave:12,size:227,r:53,hp:390,points:4000,
      text:'Slip between the crescents, then cut through the escort ships. Chain lightning can jump from a scout to the queen.'},
    empress:{title:'Empress',role:'Final boss',wave:15,size:254,r:55,hp:750,points:7000,
      text:'Escape the amber beam lane before the mandibles close. Get back under her crystals between spirals, volleys and escorts.'}
  };
  const items={
    fire:['Rapid fire',5,'#ffca5e'],twin:['Twin shot',1,'#67deff'],spread:['Spread',1,'#79fbb4'],
    missile:['Homing',2,'#ff955e'],laser:['Laser',2,'#fda4ff'],electro:['Chain',1,'#70eeff'],
    shield:['Shield',1,'#81ceff'],life:['Extra life',Infinity,'#ff99bf']
  };
  const upgrades=['fire','twin','spread','missile','laser','electro'];
  const practiceGear=['twin','fire','missile','spread','fire','electro','laser','fire','missile','laser','fire','fire'];
  const weaponLevel=[0,0,1,1,2,4,5,6,7,8,9,10,10,11,11,12];
  const targetWave=name=>fleet[name].wave;

  function create(drill='',random=Math.random){
    const s={
      random,drill,ghost:drill==='striker',score:0,kills:0,time:0,over:'',ux:1,uy:1,
      player:{x:450,y:520,name:'striker',lives:5,guard:0,shield:false,bank:0,
              rapid:0,laser:0,missile:0,flash:0},
      power:{fire:0,twin:0,spread:0,missile:0,laser:0,electro:0},events:[],
      lastMeteor:-1,serial:0
    };
    const n=drill?targetWave(drill):1;
    for(let j=0;j<weaponLevel[n];j++)s.power[practiceGear[j]]++;
    setupWave(s,n);
    return s;
  }
  function setView(s,width,height){
    // Scale the artwork and gun ports without changing the campaign hitboxes.
    const ratio=Math.max(.01,height/width*W/H);
    s.ux=clamp(Math.sqrt(ratio),.95,1.68);
    s.uy=s.ux/ratio;
  }
  function effect(s,kind,o,extra={}){
    s.events.push({kind,x:o.x,y:o.y,...extra});
  }
  // Campaign distances, collision boxes and speeds use the original 900 x 600
  // field. The animated sprites can scale independently on narrow displays.
  const hulls={
    brood:[48,46],bomber:[56,54],lance:[40,44],weaver:[52,34],
    crown:[140,120],lancer:[160,135],oracle:[180,150],empress:[261,223]
  };
  function add(s,name,x,y,hp,amp,freq,vy,phase=0,escort=false){
    const f=fleet[name], [w,h]=hulls[name];
    const e={name,x,y,w,h,hp,full:hp,phase,amp,freq,vy:vy*60,escort,id:++s.serial,
      r:f.r,boss:!!f.hp,age:0,heat:0,fire:0,pattern:'',aim:0,
      fireT:0,spawnT:0,rotation:0,modeLeft:0,spiralT:0,burstT:0,salvoT:0,spin:0};
    s.enemies.push(e);
    return e;
  }
  function setupWave(s,n){
    s.wave=n;s.clock=0;s.clear=0;s.enemies=[];s.shots=[];s.beams=[];s.drops=[];
    s.warnings=[];s.arcs=[];s.lastMeteor=-1;
    if(bosses[n]){
      const name=bosses[n],idx=n===15?4:n/4;
      add(s,name,450,-160,fleet[name].hp,130,.5+idx*.1,(1.4-idx*.2)*2);
    }else{
      const rows=2+Math.min(2,Math.floor((n-1)/3));
      const cols=Math.round((6+Math.min(4,Math.floor((n-1)/2)))*.35);
      const tier=Math.floor((n-1)/3);
      for(let r=0;r<rows;r++){
        for(let c=0;c<cols;c++){
          add(s,'brood',450+(c-(cols-1)/2)*90,-120-r*70,1+tier,
              30+8*r,1.1+r*.15,1.4+n*.1,s.random()*TAU);
        }
      }
      const bombers=Math.round(Math.min(3+Math.floor(n/2),7)*.35);
      for(let j=0;j<bombers;j++){
        add(s,'bomber',s.random()*W,-300-j*120,2+Math.floor(n/2),60,.7,1+n*.12,s.random()*TAU);
      }
      if(n>=5)add(s,'lance',60+s.random()*(W-120),-350,2+tier,18,.7,.9+n*.09,s.random()*TAU);
      for(let j=0;j<(n>=6?2:1);j++){
        add(s,'weaver',60+s.random()*(W-120),-200-j*100,2+Math.floor(n/3),
            90,1.5,1.2+n*.10,s.random()*TAU);
      }
    }
    effect(s,'wave',s.player,{wave:n,roster:[...new Set(['striker',...s.enemies.map(e=>e.name),
           ...(n>=12?['brood']:[])])]});
  }
  function finish(s,reason){
    if(s.over)return;
    s.over=reason;
    s.shots=[];s.drops=[];s.beams=[];s.warnings=[];s.arcs=[];
    effect(s,'end',s.player,{reason});
  }

  function upgrade(s){
    const q=s.power,pool=['fire'];
    if(q.fire<3)pool.push('fire');
    if(q.missile<2)pool.push('missile');
    if(!q.electro)pool.push('electro');
    if(q.laser<2)pool.push('laser');
    if(!q.twin)pool.push('twin');
    if(!q.spread)pool.push('spread');
    return pool[Math.floor(s.random()*pool.length)];
  }
  function drop(s,e,item,offset=0){
    s.drops.push({item,x:e.x+offset,y:e.y,t:0,vx:(s.random()-.5)*72,vy:96});
  }
  function loot(s,e){
    if(e.boss&&e.name!=='empress'){
      for(const offset of [-18,18])drop(s,e,upgrade(s),offset);
      return;
    }
    const life=e.boss?.08:.01,weapon=e.boss?.25:.06;
    const shield=s.player.shield?0:e.boss?.10:.015;
    const r=s.random();
    if(r<life)drop(s,e,'life');
    else if(r<life+weapon)drop(s,e,upgrade(s));
    else if(r<life+weapon+shield)drop(s,e,'shield');
  }
  function collect(s,d){
    const p=s.player,k=d.item;
    if(k==='shield')p.shield=true;
    else if(k==='life')p.lives++;
    else{
      s.power[k]=Math.min(s.power[k]+1,items[k][1]);
      if(k==='fire')p.rapid=cooldown(s.power);
      if(k==='laser')p.laser=1.8;
    }
    const label=items[k][0]+(s.power[k]&&items[k][1]>1?' '+s.power[k]:'');
    effect(s,'collect',d,{item:k,label});
  }

  function cooldown(q){
    return .20*Math.pow(.85,q.fire);
  }
  function pose(s,o){
    if(o===s.player){
      // The gun animation runs faster with rapid fire. Frames 24..35
      // include the kick of both muzzles and frame 0 is the same rest pose.
      if(!s.clear&&s.enemies.length){
        const cycle=cooldown(s.power);
        // Start on the first recoil pose and wrap through the rest seam.
        const phase=(.5+clamp(o.rapid/cycle,0,1))%1;
        return 24+Math.floor(phase*12);
      }
      return Math.floor(s.time*12)%24;
    }
    if(o.fire>0)return 24+clamp(Math.floor((1-o.fire)*12+.001),0,11);
    return Math.floor(o.age*12+o.id*3)%24;
  }
  function port(s,o,i,frame=pose(s,o)){
    const [x,y]=ports[o.name][Math.max(0,frame-24)][i];
    const scale=fleet[o.name].size/1000;
    return {x:o.x+x*scale*s.ux,y:o.y+y*scale*s.uy};
  }
  function enemyCenter(s,e){
    // Long legs leave empty space nearer the bow. Aim at the thorax.
    const offset={oracle:-.136,empress:-.143,lancer:-.055,crown:-.055,lance:-.07,
                  brood:-.078,bomber:-.082,weaver:-.032}[e.name];
    return {x:e.x,y:e.y+offset*fleet[e.name].size*s.uy};
  }
  function damage(s,e,amount,point,chain=false){
    if(e.hp<=0||s.over)return;
    e.hp=Math.max(0,e.hp-amount);
    e.heat=.106;
    if(e.hp===0){
      // Reinforcements can return indefinitely. Keep them out of ranked scores.
      if(!e.escort){
        s.score+=fleet[e.name].points;
        s.kills++;
      }
      loot(s,e);
      effect(s,'destroy',e,{large:e.boss});
    }else effect(s,'spark',point);
    if(s.power.electro&&!chain){
      const nearby=s.enemies.filter(v=>v!==e&&v.hp>0&&v.y>=v.h/2&&
        Math.hypot(v.x-e.x,v.y-e.y)<=140)
        .sort((a,b)=>Math.hypot(a.x-point.x,a.y-point.y)-Math.hypot(b.x-point.x,b.y-point.y));
      for(const next of nearby.slice(0,2)){
        effect(s,'chain',point,{tx:next.x,ty:next.y});
        s.arcs.push({target:next,left:Math.hypot(next.x-point.x,next.y-point.y)/1200});
      }
    }
  }
  function hurt(s){
    const p=s.player;
    if(s.over)return;
    if(p.shield){
      p.shield=false;
      effect(s,'break',p);
    }else{
      if(!s.ghost)p.lives--;
      p.guard=2.5;
      effect(s,'hit',p,{fatal:p.lives===0});
      if(p.lives===0)finish(s,'lost');
    }
  }
  function shot(s,c,a,speed,kind,r,damage=0){
    s.shots.push({x:c.x,y:c.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,r,
      kind,damage,t:0,alive:true,good:damage>0});
  }
  function steer(s,input){
    const p=s.player;
    const last=p.x;
    const speed=input.slow?239:480*(1+s.wave*.04);
    const axis=(input.right?1:0)-(input.left?1:0);
    if(axis)p.x+=axis*speed*DT;
    else if(Number.isFinite(input.target)){
      p.x=input.slow?p.x+clamp(input.target-p.x,-speed*DT,speed*DT):input.target;
    }
    p.x=clamp(p.x,27,W-27);
    p.bank+=(clamp((p.x-last)/(speed*DT),-1,1)-p.bank)*.1;
    p.guard=Math.max(0,p.guard-DT);
    p.flash=Math.max(0,p.flash-DT);
  }
  function fire(s){
    const p=s.player,q=s.power;
    p.rapid+=DT;
    if(p.rapid>=cooldown(q)){
      p.rapid=0;
      p.flash=.059;
      for(const off of q.twin?[-1,1]:[0]){
        const origin=off?port(s,p,(off+1)/2):{x:p.x,y:p.y-34};
        for(const j of q.spread?[-1,0,1]:[0]){
          shot(s,origin,-Math.PI/2+.16*j,780,'bolt',j?2.49:3.08,.5);
          // Converge the animated wing guns onto the original firing lanes.
          if(off){
            const bolt=s.shots.at(-1);
            bolt.shift=p.x+off*10-origin.x;
            bolt.rise=origin.y-(p.y-34);
          }
        }
      }
    }
    if(q.laser>0){
      p.laser+=DT;
      if(p.laser>=1.8){
        p.laser=0;
        for(const j of q.twin?[-1,1]:[0])
          s.beams.push({x:p.x+10*j,y:p.y-36,r:q.laser===2?4:3,
            left:.24,power:q.laser===2?5:3,hit:new Set(),good:true});
      }
    }
    if(q.missile>0){
      p.missile+=DT;
      if(p.missile>=(q.missile===2?.8:1.2)){
        p.missile=0;
        shot(s,{x:p.x,y:p.y-36},-Math.PI/2,456,'missile',6,2);
      }
    }
  }
  function home(s,b){
    let best=null,d=Infinity;
    for(const e of s.enemies){
      if(e.hp<=0)continue;
      const r=(e.x-b.x)**2+(e.y-b.y)**2;
      if(r<d){best=e;d=r;}
    }
    if(!best)return;
    const desired=Math.atan2(best.y-b.y,best.x-b.x);
    const a=Math.atan2(b.vy,b.vx);
    const change=((desired-a+Math.PI*3)%TAU)-Math.PI;
    const theta=a+clamp(change,-6*DT,6*DT);
    b.vx=Math.cos(theta)*456;
    b.vy=Math.sin(theta)*456;
  }

  function drift(s,e){
    e.age+=DT;
    e.heat=Math.max(0,e.heat-DT);
    // Sway is a velocity, so the slowest bosses still cross the whole field.
    e.x=nextX(e,e.x,e.age);
    e.y+=e.vy*DT;
    if(e.boss){
      if(e.y>160)e.vy=0;
      return;
    }
    if(e.y<=H+e.h/2)return;
    if(s.clock-s.lastMeteor>=.5){
      const x=clamp(e.x+s.random()*80-40,30,W-30),y=-20;
      const a=Math.atan2(s.player.y-y,s.player.x-x)+(s.random()-.5)*.35;
      const speed=60*(6.2+Math.min(4,s.wave*.22));
      const vx=speed*Math.cos(a),vy=Math.max(192,speed*Math.sin(a));
      s.warnings.push({x,y,vx,vy,targetX:x+vx*(s.player.y-y)/vy,t:.15});
      s.lastMeteor=s.clock;
    }
    e.y=-e.h/2;
    e.fire=0;
  }
  function aim(s,e,c){
    return Math.PI/2-clamp(Math.atan2(e.aim-c.x,Math.max(10,s.player.y-c.y)),-Math.PI/4,Math.PI/4);
  }
  function summon(s,e){
    const final=e.name==='empress';
    if(s.enemies.filter(v=>v.escort&&v.hp>0).length>=(final?18:10))return;
    for(const side of [-1,1]){
      const offset=40+s.random()*(final?160:120);
      add(s,'brood',side<0?offset:W-offset,-80,1+Math.floor((s.wave-1)/3),
          final?28+s.random()*24:20+s.random()*30,final?1:.9,
          final?1.8+s.wave*.14:1.6+s.wave*.12,0,true);
    }
  }
  function muzzle(s,e){
    e.fire=Math.max(e.fire,.5);
    effect(s,'muzzle',e,{ship:e.name});
  }
  function fan(s,e,count,spacing,speed){
    const c={x:e.x,y:e.y+e.h*(count===7?.28:.3)};
    const base=Math.atan2(s.player.y-e.y,s.player.x-e.x);
    for(let i=-(count-1)/2;i<=(count-1)/2;i++){
      shot(s,c,base+i*spacing,speed+(e.name==='crown'&&i?12:0),'pulse',6);
    }
    muzzle(s,e);
  }
  function ring(s,e,count,speed){
    const c={x:e.x,y:e.y+e.h*.25};
    for(let i=0;i<count;i++)shot(s,c,e.rotation+i*TAU/count,speed,'orb',5.55);
    muzzle(s,e);
  }
  function empress(s,e){
    // The ring runs alongside a randomly chosen 3.2–5.4 second attack.
    // Each attack keeps its own timer between visits, including the escorts.
    if(e.modeLeft<=0){
      e.mode=['spiral','burst','escort'][Math.floor(s.random()*3)];
      e.modeLeft=3.2+s.random()*2.2;
      e.fireT=0;
      e.bursts=0;
    }
    e.modeLeft-=DT;
    e.rotation+=DT*.45;
    e.fireT+=DT;
    if(e.fireT>=1.35){
      e.fireT=0;
      ring(s,e,10,204);
    }
    if(e.mode==='spiral'){
      e.spiralT+=DT;
      if(e.spiralT>=.14){
        e.spiralT=0;
        e.spin+=.35;
        const c={x:e.x,y:e.y+e.h*.22};
        for(let i=0;i<4;i++)shot(s,c,e.spin+i*.28,324+i*36,'orb',5.12);
        muzzle(s,e);
      }
    }else if(e.mode==='burst'){
      e.burstT+=DT;
      // Replace the fourth fan with the marked beam. This leaves the initial
      // run of aimed shots intact and the beam fits even the shortest mode.
      const beam=e.bursts===3;
      if(beam&&e.burstT>=.25&&e.pattern!=='beam'){
        e.pattern='beam';e.fire=1;
        e.aim=forecastX(e,.75-e.burstT);
      }
      if(e.burstT>=.75){
        e.burstT=0;
        e.bursts++;
        if(beam){
          e.fire=.5;
          const c=port(s,e,0,30);
          s.beams.push({x:e.aim,y:c.y,r:23,good:false,left:.47});
          muzzle(s,e);
        }else fan(s,e,7,.09,444);
      }
    }else{
      e.salvoT+=DT;
      if(e.salvoT>=.6){
        e.salvoT=0;
        fan(s,e,5,.1,420);
      }
      e.spawnT+=DT;
      if(e.spawnT>=2.8){
        e.spawnT=0;
        summon(s,e);
      }
    }
  }
  function nextX(e,x,age){
    return clamp(x+Math.sin((age+e.phase)*e.freq)*e.amp*2.4*DT,e.w/2,W-e.w/2);
  }
  function forecastX(e,seconds){
    let x=e.x;
    for(let j=1;j<=Math.round(seconds/DT);j++){
      x=nextX(e,x,e.age+j*DT);
    }
    return x;
  }
  function attack(s,e){
    const prev=e.fire;
    e.fire=Math.max(0,e.fire-DT);
    if(e.pattern==='beam'&&e.fire<=.36)e.pattern='';
    if(e.y<e.h/2)return;
    if(e.name==='empress'){empress(s,e);return;}
    if(e.boss){
      e.fireT+=DT;
      e.rotation+=DT*.6;
      if(e.fireT>=(e.name==='lancer'?1.1:.9)){
        e.fireT=0;
        if(e.name==='lancer')ring(s,e,14,252);
        else if(e.name==='crown')fan(s,e,3,.18,420);
        else fan(s,e,5,.12,390);
      }
      if(e.name==='oracle'){
        e.spawnT+=DT;
        if(e.spawnT>=3.5){e.spawnT=0;summon(s,e);}
      }
      return;
    }
    if(e.name==='weaver'){
      e.fireT+=DT;
      if(e.fireT>=1.1){
        e.fireT=0;
        for(let j=-1;j<=1;j++)shot(s,port(s,e,j+1,30),Math.PI/2+j*.18,336,'pulse',5.61);
        muzzle(s,e);
      }
    }else if(e.name==='lance'){
      if(prev>.5&&e.fire<=.5){
        const c=port(s,e,0,30);
        shot(s,c,aim(s,e,c),630,'pulse',5.58);
        muzzle(s,e);
      }
      if(e.fire<=.5&&s.random()<.0022+s.wave*.00035){
        e.fire=1;e.aim=s.player.x;
      }
    }else{
      const bomb=e.name==='bomber';
      if(s.random()<(bomb?.006+s.wave*.0012:.004+s.wave*.0008)){
        const c=port(s,e,bomb?2:0,30);
        shot(s,c,Math.PI/2,420,bomb?'bomb':'pulse',bomb?11:6);
        s.shots.at(-1).vx=(s.player.x-e.x)*.36;
        muzzle(s,e);
      }
    }
  }
  function hazards(s){
    for(const w of s.warnings){
      w.t-=DT;
      if(w.t<=0)shot(s,w,Math.atan2(w.vy,w.vx),Math.hypot(w.vx,w.vy),'meteor',13.5);
    }
    s.warnings=s.warnings.filter(w=>w.t>0);
    for(const arc of s.arcs){
      arc.left-=DT;
      if(arc.left<=0)damage(s,arc.target,1,arc.target,true);
    }
    s.arcs=s.arcs.filter(a=>a.left>0&&a.target.hp>0);
  }
  function handleShots(s){
    for(const b of s.shots){
      if(b.kind==='missile')home(s,b);
      b.t+=DT;
      b.x+=b.vx*DT;
      if(b.rise){
        const rise=Math.min(b.rise,360*DT);
        b.y-=rise;b.rise-=rise;
      }
      if(b.shift){
        const move=clamp(b.shift,-143*s.ux*DT,143*s.ux*DT);
        b.x+=move;b.shift-=move;
      }
      b.y+=b.vy*DT;
      if(b.y<-40||b.y>H+40||b.x<-40||b.x>W+40||b.t>6)b.alive=false;
    }
    for(const beam of s.beams){
      beam.left-=DT;
      if(beam.left<=0||!beam.good)continue;
      for(const e of s.enemies){
        if(e.hp<=0||e.y+e.h/2<=-40||e.y-e.h/2>=beam.y||beam.hit.has(e))continue;
        if(Math.abs(e.x-beam.x)<e.w/2+beam.r){
          beam.hit.add(e);
          damage(s,e,beam.power,{x:beam.x,y:e.y});
        }
      }
    }
    for(const b of s.shots){
      if(!b.alive||!b.good)continue;
      for(const e of s.enemies){
        if(e.hp>0&&Math.abs(e.x-b.x)<e.w/2&&Math.abs(e.y-b.y)<e.h/2){
          b.alive=false;
          damage(s,e,b.damage,b);
          break;
        }
      }
    }
    s.beams=s.beams.filter(l=>l.left>0);
  }
  function handleThreats(s){
    const p=s.player;
    if(p.guard>0)return;
    const overlaps=(o,f)=>Math.abs(o.x-p.x)<54*f&&Math.abs(o.y-p.y)<60*f;
    // Resolve a whole volley together, as in the original 60 Hz collision
    // pass. The 2.5 s guard applies to subsequent frames and hazards.
    for(const b of s.shots)if(b.alive&&!b.good&&b.kind!=='meteor'&&overlaps(b,.35)){
      b.alive=false;
      hurt(s);
      if(s.over)return;
    }
    if(p.guard>0)return;
    for(const b of s.shots)if(b.alive&&b.kind==='meteor'&&overlaps(b,.4)){
      b.alive=false;
      hurt(s);
      if(p.guard>0)return;
    }
    for(const l of s.beams)if(!l.good&&Math.abs(p.x-l.x)<18.9+l.r*s.ux){
      hurt(s);return;
    }
    for(const e of s.enemies)if(!e.boss&&e.hp>0&&overlaps(e,.45)){
      e.hp=0;
      if(p.shield)loot(s,e);
      effect(s,'destroy',e);
      hurt(s);return;
    }
  }
  function salvage(s){
    const p=s.player;
    for(const d of s.drops){
      d.t+=DT;
      d.x+=DT*(d.vx+24*Math.sin(3*d.t));
      d.y+=DT*d.vy;
      d.vy=Math.min(d.vy+DT*36,192);
      if(d.item!=='shield'&&(d.x<25||d.x>W-25)){
        d.x=clamp(d.x,25,W-25);
        d.vx*=-.5;
      }
      if(Math.abs(d.x-p.x)<54*.45&&Math.abs(d.y-p.y)<60*.45){
        d.collected=true;
        collect(s,d);
      }
    }
    s.drops=s.drops.filter(d=>!d.collected&&d.y<H+50);
  }
  function tick(s,input={}){
    if(s.over)return;
    s.time+=DT;s.clock+=DT;
    steer(s,input);
    if(!s.clear)fire(s);
    for(const e of s.enemies)drift(s,e);
    hazards(s);
    salvage(s);
    handleShots(s);
    handleThreats(s);
    if(s.over)return;
    s.shots=s.shots.filter(b=>b.alive);
    s.enemies=s.enemies.filter(e=>e.hp>0);
    for(const e of s.enemies)attack(s,e);
    // Escorts and incoming fire remain dangerous after the boss goes down.
    if(!s.enemies.length){
      if(!s.clear)effect(s,'clear',s.player);
      s.clear=s.drops.some(d=>d.y>=0&&d.y<=H)?DT:s.clear+DT;
      if(s.clear>=2){
        if(s.wave===15||s.drill&&!s.ghost)finish(s,'won');
        else setupWave(s,s.wave+1);
      }
    }
  }
  return {create,setView,setupWave,tick,pose,port,aim,enemyCenter,fleet,bosses,regions,region,items,
          upgrades,clamp,DT,W,H};
})(typeof module==='undefined'?novaPorts:require('./ports'));
if(typeof module!=='undefined')module.exports=NOVA;
