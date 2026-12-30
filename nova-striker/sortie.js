// Nova Striker's campaign runs in fixed steps, independent of drawing,
// sound, and the availability of WebGL. Positions use a 900 x 600 field.
const NOVA=(function(ports){
  const W=900,H=600,DT=1/120,TAU=Math.PI*2;
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const bosses={4:'crown',8:'lancer',12:'oracle',15:'empress'};
  const regions=[
    ['orbit','Dawn orbit'],['rift','Eos Rift'],['veil','Azure Veil'],['corona','Corona']
  ];
  const region=n=>regions[Math.floor((n-1)/4)];
  // The body radius excludes empty space between the tips of long spines.
  const fleet={
    striker:{title:'Nova Striker',role:'Interceptor',wave:1,size:76,r:7,
      text:'Your cannons fire automatically. Pick up glowing capsules and keep enemy fire away from the white dot. Practice the full route with unlimited lives.'},
    brood:{title:'Scout',role:'Light fighter',wave:1,size:68,r:19,points:100,
      text:'Watch the small red light below the jewel. Slide out of its path when it flares. Ships that get past you return with a meteor.'},
    bomber:{title:'Bombard',role:'Heavy bomber',wave:1,size:84,r:25,points:250,
      text:'Two slow charges leave the shoulder pods before the central gun fires. Shoot the large orange charges to break them apart.'},
    lance:{title:'Lance',role:'Sniper',wave:5,size:79,r:15,points:350,
      text:'A pink sight line locks onto your position. Wait until the line holds still, then slide out of it before the shot.'},
    weaver:{title:'Silkwing',role:'Flanker',wave:2,size:76,r:20,points:180,
      text:'It banks across several lanes and fires a fan of three. Get ahead of its turn, then slip between the outer bolts.'},
    crown:{title:'Thornback',role:'Boss',wave:4,size:183,r:52,hp:58,points:1500,
      text:'Its cannon pairs converge on the center. Dodge the marked volley and shoot the red stone between attacks.'},
    lancer:{title:'Starburst',role:'Boss',wave:8,size:208,r:53,hp:192,points:2500,
      text:'Eight rotating batteries fire rings with generous gaps. Follow a gap and watch the nose for a second burst.'},
    oracle:{title:'Oracle',role:'Boss',wave:12,size:227,r:53,hp:339,points:4000,
      text:'Slip between the crescents, then cut through the escort ships. Chain lightning can jump from a scout to the queen.'},
    empress:{title:'Empress',role:'Final boss',wave:15,size:254,r:55,hp:531,points:7000,
      text:'Escape the amber beam lane before the mandibles close. Get back under her crystals between spirals, volleys and escorts.'}
  };
  const items={
    fire:['Rapid fire',5,'#ffca5e'],twin:['Twin shot',1,'#67deff'],spread:['Spread',1,'#79fbb4'],
    missile:['Homing',2,'#ff955e'],laser:['Laser',2,'#fda4ff'],electro:['Chain',1,'#70eeff'],
    shield:['Shield',1,'#81ceff'],life:['Extra life',8,'#ff99bf']
  };
  const upgrades=['fire','twin','spread','missile','laser','electro'];
  const practiceGear=['twin','fire','missile','spread','fire','electro','laser','fire','missile','laser','fire','fire'];
  const weaponLevel=[0,0,1,1,2,4,5,6,7,8,9,10,10,11,11,12];
  const targetWave=name=>fleet[name].wave;

  function create(drill='',random=Math.random){
    const s={
      random,drill,ghost:drill==='striker',score:0,kills:0,time:0,over:'',ux:1,uy:1,
      player:{x:450,y:540,name:'striker',lives:5,guard:0,shield:false,bank:0,
              rapid:0,laser:0,missile:0,flash:0,side:0},
      power:{fire:0,twin:0,spread:0,missile:0,laser:0,electro:0},events:[],
      salvage:0,defense:0,repairs:0,lastMeteor:-1,serial:0
    };
    const n=drill?targetWave(drill):1;
    for(let j=0;j<weaponLevel[n];j++)s.power[practiceGear[j]]++;
    setupWave(s,n);
    return s;
  }
  function setView(s,width,height){
    // Preserve travel times and steering across rotation. Uniform ship and
    // hit radii are projected to the two screen axes in the same metric.
    const ratio=Math.max(.01,height/width*W/H);
    s.ux=clamp(Math.sqrt(ratio),.95,1.68);
    s.uy=s.ux/ratio;
  }
  function effect(s,kind,o,extra={}){
    s.events.push({kind,x:o.x,y:o.y,...extra});
  }
  function add(s,name,x,y,phase,escort=false){
    const f=fleet[name],n=s.wave;
    const hp=f.hp||({brood:1+Math.floor((n-1)/2),bomber:3+Math.floor(n*.72),
                  lance:2+Math.floor((n-1)/2),weaver:2+Math.floor(n*.51)})[name];
    const e={name,x,y,mid:x,hp,full:hp,phase,escort,id:++s.serial,r:f.r,boss:!!f.hp,
      age:0,heat:0,fire:0,count:0,pattern:'',aim:0,summons:0,bank:0,wrapped:0,
      wait: .48+s.random()*1.12,vy:({brood:88+n*5,bomber:60+n*6,
        lance:62+4*n,weaver:72+n*5})[name]||136};
    if(escort)e.hp=e.full=Math.min(hp,3);
    s.enemies.push(e);
    return e;
  }
  function setupWave(s,n){
    s.wave=n;s.clock=0;s.clear=0;s.enemies=[];s.shots=[];s.beams=[];s.drops=[];
    s.warnings=[];s.lastMeteor=-1;
    s.player.rapid=0;
    if(bosses[n]){
      const boss=add(s,bosses[n],450,-143,0);
      boss.wait=.44;
    }else{
      const rows=2+Math.min(2,Math.floor((n-1)/3));
      const cols=2+Math.min(2,Math.floor((n-1)/5));
      const spread=cols===4?169:cols===3?195:203;
      const flip=n%2?1:-1;
      for(let r=0;r<rows;r++){
        const gap=(r%2?1:-1)*flip*49;
        for(let c=0;c<cols;c++){
          const x=450+(c-(cols-1)*.5)*spread+gap;
          add(s,'brood',x,-60-r*81-(c%2)*17,r*1.67+(c%2)*.28);
        }
      }
      for(let j=0;j<(n<5?1:2);j++){
        const side=flip*(j?-1:1);
        add(s,'bomber',450+side*(258+25*s.random()),-145-j*188,1.7*side);
      }
      if(n>=2){
        add(s,'weaver',450-flip*225,-238-32*rows,s.random()*TAU);
        if(n>8)add(s,'weaver',450+flip*164,-110-rows*97,s.random()*TAU);
      }
      if(n>=5){
        add(s,'lance',450-flip*(95+s.random()*147),-214-rows*61,s.random()*TAU);
        if(n>=11)add(s,'lance',450+flip*229,-260-rows*64,s.random()*TAU);
      }
    }
    effect(s,'wave',s.player,{wave:n,roster:[...new Set(['striker',...s.enemies.map(e=>e.name),
           ...(n>=12?['brood']:[])])]});
  }
  function finish(s,reason){
    if(s.over)return;
    s.over=reason;
    s.shots=[];s.drops=[];s.beams=[];s.warnings=[];
    effect(s,'end',s.player,{reason});
  }

  function upgrade(s,exclude=[]){
    const free=upgrades.filter(key=>s.power[key]+s.drops.filter(d=>d.item===key).length<items[key][1]&&
      !exclude.includes(key));
    if(!free.length)return reserve(s);
    if(!s.power.twin&&free.includes('twin'))return 'twin';
    if(!s.power.fire&&free.includes('fire'))return 'fire';
    if(!s.power.missile&&free.includes('missile'))return 'missile';
    return free[Math.floor(s.random()*free.length)];
  }
  function reserve(s){
    if(!s.player.shield&&!s.drops.some(d=>d.item==='shield'))return 'shield';
    return s.player.lives<5&&!s.ghost?'life':'bonus';
  }
  function drop(s,e,item,offset=0){
    s.drops.push({item,x:clamp(e.x+offset,44,W-44),y:clamp(e.y,42,s.player.y-91),
        t:0,vx:(s.random()-.5)*55,vy:105});
  }
  function loot(s,e){
    if(e.escort||e.name==='empress')return;
    if(e.boss){
      if(!s.drill||s.ghost){
        const first=upgrade(s);
        drop(s,e,first,-53);
        const other=upgrade(s,[first]);
        drop(s,e,other,53);
      }
      return;
    }
    // The first two takedowns guarantee a twin pickup. A dry spell or
    // redundant upgrade can't strand a pilot with the starting weapon.
    s.salvage++;s.defense++;
    const equipped=upgrades.reduce((n,k)=>n+s.power[k],0)+s.drops.filter(d=>upgrades.includes(d.item)).length;
    const missing=equipped<weaponLevel[s.wave+1];
    if(missing&&(s.salvage>=(s.wave<=3?2:s.wave<9?5:7)||s.random()<.043)){
      s.salvage=0;
      drop(s,e,upgrade(s));
    }else if(!s.ghost&&s.defense>=16&&s.random()<.295){
      s.defense=0;
      s.repairs++;
      drop(s,e,s.repairs%3===0&&s.player.lives<6?'life':reserve(s));
    }
  }
  function collect(s,d){
    const p=s.player;
    let k=d.item;
    if(k==='shield'&&p.shield||k==='life'&&p.lives>=8||s.power[k]>=items[k]?.[1])k=reserve(s);
    if(k==='shield')p.shield=true;
    else if(k==='life')p.lives++;
    else if(k==='bonus')s.score+=200;
    else{
      s.power[k]++;
      p.rapid=0;
      if(k==='laser'||k==='missile')p[k]=0;
    }
    const label=k==='bonus'?'+200':items[k][0]+(s.power[k]&&items[k][1]>1?' '+s.power[k]:'');
    effect(s,'collect',d,{item:k,label});
  }

  function pose(s,o){
    if(o===s.player){
      // The gun animation runs faster with rapid fire. Frames 24..35
      // include the kick of both muzzles and frame 0 is the same rest pose.
      if(!s.clear&&s.enemies.length){
        const cycle=.188*Math.pow(.85,s.power.fire);
        // Start on the first recoil pose and wrap through the rest seam.
        const phase=(1.5-clamp(o.rapid/cycle,0,1))%1;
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
  function distance(s,a,b){
    const dx=(a.x-b.x)/s.ux,dy=(a.y-b.y)/s.uy;
    return dx*dx+dy*dy;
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
      if(!e.escort){
        s.score+=fleet[e.name].points;
        s.kills++;
        loot(s,e);
      }
      effect(s,'destroy',e,{large:e.boss});
      if(e.boss){
        for(const escort of s.enemies)if(escort.escort&&escort.hp>0){
          escort.hp=0;
          effect(s,'destroy',escort);
        }
        s.warnings=[];s.shots=[];s.beams=[];
      }
    }else effect(s,'spark',point);
    if(s.power.electro&&!chain&&!s.over){
      const nearby=s.enemies.filter(v=>v!==e&&v.hp>0&&v.y>=0&&v.y<H&&
        Math.hypot(v.x-e.x,v.y-e.y)<179).sort((a,b)=>distance(s,e,a)-distance(s,e,b));
      for(const next of nearby.slice(0,2)){
        if(next.hp<=0)continue;
        effect(s,'chain',point,{tx:next.x,ty:next.y});
        damage(s,next,1,next,true);
      }
    }
  }
  function hurt(s){
    const p=s.player;
    if(s.over||p.guard>0)return;
    if(p.shield){
      p.shield=false;
      p.guard=1.04;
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
    const speed=input.slow?239:544+Math.min(135,s.wave*11);
    const axis=(input.right?1:0)-(input.left?1:0);
    if(axis)p.x+=axis*speed*DT;
    else if(Number.isFinite(input.target)){
      const amount=(input.slow?speed:1120)*DT;
      p.x+=clamp(input.target-p.x,-amount,amount);
    }
    p.x=clamp(p.x,34*s.ux,W-34*s.ux);
    p.bank+=(clamp((p.x-last)/(speed*DT),-1,1)-p.bank)*.1;
    p.guard=Math.max(0,p.guard-DT);
    p.flash=Math.max(0,p.flash-DT);
  }
  function fire(s){
    const p=s.player,q=s.power;
    if(s.clear||s.over)return;
    p.rapid-=DT;
    if(p.rapid<=0){
      p.rapid+=.188*Math.pow(.85,q.fire);
      p.flash=.059;
      p.side=1-p.side;
      for(const off of q.twin?[-1,1]:[0]){
        const origin=off?port(s,p,(off+1)/2):{x:p.x,y:p.y-29*s.uy};
        shot(s,origin,-Math.PI/2,776,'bolt',3.08,.72);
        // Meet at the sight line, then fly parallel. Wide wing mounts
        // used to straddle a small target when aimed directly at its center.
        if(off)s.shots[s.shots.length-1].lane=p.x+off*10*s.ux;
        if(q.spread){
          for(const j of [-1,1])shot(s,origin,-Math.PI/2+.156*j,760,'bolt',2.49,.43);
        }
      }
    }
    if(q.laser>0){
      p.laser-=DT;
      if(p.laser<=0){
        p.laser+=1.8;
        for(const j of q.twin?[-1,1]:[0])
          s.beams.push({x:p.x+12*j*s.ux,y:p.y-19*s.uy,r:q.laser===2?4.5:3,
            left:.23,power:q.laser===2?5:3,hit:new Set(),good:true});
      }
    }
    if(q.missile>0){
      p.missile-=DT;
      if(p.missile<=0){
        p.missile+=q.missile===2?.81:1.15;
        shot(s,port(s,p,p.side),-Math.PI/2,504,'missile',6,2.5);
      }
    }
  }
  function home(s,b){
    let best=null,d=Infinity;
    for(const e of s.enemies){
      if(e.hp<=0||e.y<e.r*s.uy||e.y>s.player.y)continue;
      const c=enemyCenter(s,e);
      const r=distance(s,c,b);
      if(r<d){best=c;d=r;}
    }
    if(!best)return;
    const desired=Math.atan2(best.y-b.y,best.x-b.x);
    const a=Math.atan2(b.vy,b.vx);
    const change=((desired-a+Math.PI*3)%TAU)-Math.PI;
    const limit=8.2*DT;
    const theta=a+clamp(change,-limit,limit);
    b.vx=Math.cos(theta)*504;
    b.vy=Math.sin(theta)*504;
  }

  function drift(s,e){
    e.age+=DT;
    e.heat=Math.max(0,e.heat-DT);
    if(e.boss){
      const t=e.age;
      const enter=clamp(t/1.93,0,1);
      const dx=(e.name==='empress'?143:181)*Math.sin(t*(.71+s.wave*.019))*enter;
      e.x=W/2+dx;
      e.y=-143+311*(1-(1-enter)**2)+10*Math.sin(t*1.4);
      return;
    }
    const amp={brood:44,bomber:71,lance:30,weaver:176}[e.name];
    const freq={brood:1.4,bomber:.93,lance:.723,weaver:1.95}[e.name];
    const a=e.phase+e.age*freq;
    e.x=clamp(e.mid+amp*Math.sin(a),36*s.ux,W-36*s.ux);
    e.y+=e.vy*DT;
    if(e.y<H+42)return;
    if(s.clock-s.lastMeteor>1.07){
      const from=clamp(e.x,32,W-32);
      const dx=s.player.x-from;
      s.warnings.push({x:from,y:-27,targetX:clamp(from+dx*.87+s.random()*74-37,33,W-33),
                       t:.65,kind:'meteor'});
      s.lastMeteor=s.clock;
    }
    e.wrapped++;
    e.y=-50;
    e.fire=0;e.wait=.48+s.random();
    e.mid=clamp(e.mid+s.random()*244-122,109,W-109);
  }
  function aim(s,e,c){
    const dx=e.aim-c.x,dy=s.player.y-c.y;
    return Math.PI/2-clamp(Math.atan2(dx,Math.max(10,dy)),-1.02,1.02);
  }
  function summon(s,e){
    if(e.summons>=3||s.enemies.filter(v=>v.escort&&v.hp>0).length>=4)return;
    e.summons++;
    for(const side of [-1,1]){
      const x=450+side*(234+85*s.random());
      add(s,'brood',x,-44,s.random()*TAU,true);
    }
  }
  function volley(s,e){
    const origin=i=>port(s,e,i,30);
    const count=e.count++;
    const aimed=(i,spread,v,r=6)=>{
      const c=origin(i);
      shot(s,c,aim(s,e,c)+spread,v,'pulse',r);
    };
    switch(e.name){
      case 'brood':
        aimed(0,0,257+s.wave*5);
        break;
      case 'bomber':
        for(let i=0;i<2;i++){
          const c=origin(i);
          shot(s,c,Math.PI/2+(i?-.117:.117),186,'bomb',11);
        }
        e.follow=.24;
        break;
      case 'lance':
        aimed(0,0,619,5.58);
        break;
      case 'weaver':
        for(let j=-1;j<=1;j++)shot(s,origin(j+1),Math.PI/2+j*.233,286,'pulse',5.61);
        break;
      case 'crown':
        // Aimed triple spread. Outer pair on alternating volleys.
        aimed(0,0,319);
        aimed(count%2?1:3,.125,312);
        aimed(count%2?2:4,-.125,312);
        break;
      case 'lancer':
        for(let i=0;i<16;i++){
          const theta=i*TAU/16+count*.154;
          const x=Math.cos(theta),y=Math.sin(theta);
          const pair=y<-.45?1:y<.24?3:y<.81?5:7;
          shot(s,origin(pair+(x>0?1:0)),theta,219,'orb',6);
        }
        if(count%2===1)e.follow=.26;
        break;
      case 'oracle':
        for(let j=-2;j<=2;j++){
          const i=j<0?(j===-2?3:1):j>0?(j===2?4:2):0;
          aimed(i,-j*.098,304+11*Math.abs(j));
        }
        if(count%3===1)summon(s,e);
        break;
      case 'empress':
        if(e.pattern==='beam'){
          const c=origin(0);
          s.beams.push({x:e.aim,y:c.y,r:23,good:false,left:.47});
        }else if(e.pattern==='spiral'){
          e.spiral=6;e.next=.01;
        }else{
          for(let i=-2;i<=2;i++)aimed(i===0?0:i<0?1:2,-i*.096,344);
          if(e.pattern==='escort')summon(s,e);
          else e.follow=.37;
        }
        if(count%2===0){
          for(let j=0;j<10;j++)shot(s,origin(5),j*TAU/10+count*.16,182,'orb',5.55);
        }
        break;
    }
    effect(s,'muzzle',e,{ship:e.name});
  }
  function attack(s,e){
    if(e.follow>0){
      e.follow-=DT;
      if(e.follow<=0&&e.y<s.player.y-99){
        const c=port(s,e,e.name==='bomber'?2:0);
        shot(s,c,aim(s,e,c),342,'pulse',6.2);
      }
    }
    if(e.spiral){
      e.next-=DT;
      if(e.next<=0){
        e.next+=.13;
        const base=e.count*.72+e.spiral*.33;
        for(let i=0;i<4;i++){
          const theta=base+i*TAU/4;
          shot(s,port(s,e,1+i),theta,212+i*24,'orb',5.12);
        }
        e.spiral--;
      }
    }
    if(e.fire>0){
      const prev=e.fire;
      e.fire=Math.max(0,e.fire-DT);
      if(prev>.5&&e.fire<=.5)volley(s,e);
    }
    const low=e.boss?1.87:0;
    if(e.age<low||e.y<35||e.y>s.player.y-151-e.vy*.5)return;
    e.wait-=DT;
    if(e.wait>0||e.fire>.001)return;
    e.fire=1;
    e.aim=s.player.x;
    e.pattern=e.name==='empress'?['spiral','burst','beam','escort','spiral','beam','burst'][e.count%7]:'';
    e.wait=({brood:2.89+1.74*s.random()-.073*s.wave,bomber:2.54,lance:2.11,
           weaver:1.58,crown:1.15,lancer:1.44,oracle:1.16,empress:1.31})[e.name];
    if(e.pattern==='beam'){
      // Lock the lane to the muzzle's forecast position when it fires.
      const t=e.age+.5;
      e.aim=W/2+143*Math.sin(t*(.71+s.wave*.019));
    }
  }
  function hazards(s){
    for(const w of s.warnings){
      w.t-=DT;
      if(w.t<=0)shot(s,w,Math.atan2(s.player.y-w.y,w.targetX-w.x),
                      284+s.wave*8,'meteor',13.5);
    }
    s.warnings=s.warnings.filter(w=>w.t>0);
  }
  function handleShots(s){
    for(const b of s.shots){
      if(b.kind==='missile')home(s,b);
      b.t+=DT;
      b.x+=b.vx*DT;
      if(b.lane!=null)b.x+=clamp(b.lane-b.x,-143*s.ux*DT,143*s.ux*DT);
      b.y+=b.vy*DT;
      if(b.y<-46||b.y>H+51||b.x<-46||b.x>W+46||b.t>6)b.alive=false;
    }
    const solids=s.shots.filter(b=>b.alive&&(b.kind==='meteor'||b.kind==='bomb'));
    for(const beam of s.beams){
      beam.left-=DT;
      if(beam.left<=0||!beam.good)continue;
      for(const e of s.enemies){
        if(e.hp<=0||e.y<e.r*s.uy||e.y>beam.y||beam.hit.has(e))continue;
        if(Math.abs(e.x-beam.x)<(e.r+beam.r)*s.ux){
          beam.hit.add(e);
          damage(s,e,beam.power,{x:beam.x,y:e.y});
        }
      }
      for(const b of solids)if(b.alive&&b.y<=beam.y&&Math.abs(b.x-beam.x)<(b.r+beam.r)*s.ux){
        b.alive=false;
        effect(s,'destroy',b);
      }
    }
    for(const b of s.shots){
      if(!b.alive||!b.good)continue;
      for(const rock of solids){
        if(rock.alive&&distance(s,b,rock)<(rock.r+b.r)**2){
          rock.alive=b.alive=false;
          effect(s,'destroy',rock);
          break;
        }
      }
      if(!b.alive)continue;
      for(const e of s.enemies){
        if(e.hp<=0||e.y<e.r*s.uy||e.y>H+20)continue;
        if(distance(s,enemyCenter(s,e),b)<(e.r+b.r)**2){
          b.alive=false;
          damage(s,e,b.damage,b);
          break;
        }
      }
    }
    s.beams=s.beams.filter(l=>l.left>0);
    s.shots=s.shots.filter(b=>b.alive);
  }
  function handleThreats(s){
    const p=s.player,r=fleet.striker.r;
    if(p.guard>0)return;
    for(const b of s.shots)if(!b.good&&distance(s,p,b)<(r+b.r)**2){
      b.alive=false;hurt(s);return;
    }
    for(const l of s.beams)if(!l.good&&Math.abs(p.x-l.x)<(r+l.r)*s.ux){
      hurt(s);return;
    }
    for(const e of s.enemies)if(!e.boss&&e.hp>0&&distance(s,p,enemyCenter(s,e))<(e.r+r)**2){
      e.hp=0;
      effect(s,'destroy',e);
      hurt(s);return;
    }
  }
  function salvage(s){
    const p=s.player;
    for(const d of s.drops){
      d.t+=DT;
      d.x+=DT*(d.vx+21*Math.sin(3*d.t));
      d.y+=DT*d.vy;
      d.vy=Math.min(d.vy+DT*39,197);
      const radius=28*s.ux;
      if(d.x<radius||d.x>W-radius){
        d.x=clamp(d.x,radius,W-radius);
        d.vx*=-.56;
      }
      if(distance(s,d,p)<43**2){
        d.collected=true;
        collect(s,d);
      }
    }
    s.drops=s.drops.filter(d=>!d.collected&&d.y<H+22);
  }
  function tick(s,input={}){
    if(s.over)return;
    s.time+=DT;s.clock+=DT;
    steer(s,input);
    if(!s.clear){
      for(const e of s.enemies)drift(s,e);
      fire(s);
      hazards(s);
      handleShots(s);
      s.enemies=s.enemies.filter(e=>e.hp>0);
      if(s.enemies.length)handleThreats(s);
      if(s.over)return;
      s.enemies=s.enemies.filter(e=>e.hp>0);
      if(!s.enemies.length){
        s.shots=[];s.beams=[];s.warnings=[];
        s.clear=DT;
        effect(s,'clear',s.player);
      }else{
        for(const e of s.enemies)attack(s,e);
      }
    }
    salvage(s);
    if(s.clear){
      if(s.drops.length)s.clear=DT;
      else s.clear+=DT;
      if(s.clear>=1.09){
        if(s.wave===15||s.drill&&!s.ghost)finish(s,'won');
        else setupWave(s,s.wave+1);
      }
    }
  }
  return {create,setView,setupWave,tick,pose,port,aim,enemyCenter,fleet,bosses,regions,region,items,
          upgrades,clamp,DT,W,H};
})(typeof module==='undefined'?novaPorts:require('./ports'));
if(typeof module!=='undefined')module.exports=NOVA;
