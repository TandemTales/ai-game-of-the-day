(function (R) {
  'use strict';
  const dt = R.dt = 1/120, gravity=1540;
  const clamp = (v,a,b) => Math.max(a, Math.min(b,v));
  const move = (v,target,n) => v + clamp(target-v,-n,n);
  const validScore = n => [600,750,850,1000].includes(n);
  const sampleStep=6, maxSamples=20*90;
  const validTicks=ticks=>Number.isSafeInteger(ticks) && ticks>0 && ticks<120*86400;
  function record(saved){
    const best=validTicks(saved?.best)?saved.best:0;
    const split=best && validTicks(saved.split) && saved.split<best ? saved.split : 0;
    const trail=saved?.trail;
    // A personal ghost is a short list of poses, never inputs to the solver.
    const valid=best && Array.isArray(trail) && trail.length<=maxSamples &&
      trail.length===Math.ceil(best/sampleStep) && trail.every(point=>
        Array.isArray(point) && point.length===3 &&
        point.every(Number.isInteger) && point[0]>=0 && point[0]<4000 &&
        point[1]>=-300 && point[1]<=600 && Math.abs(point[2])===1);
    return {stamp:saved?.stamp===true,best,split,trail:valid?trail:[]};
  }
  R.seconds=ticks=>(ticks*dt).toFixed(2)+' s';
  R.ticketCount=mask=>(mask&1)+((mask>>1)&1)+((mask>>2)&1);
  R.ghostAt=function(run,tick){
    if(!tick || tick>run.best || !run.trail.length)return null;
    const f=(tick-1)/sampleStep, a=run.trail[Math.floor(f)], b=run.trail[Math.ceil(f)]||a;
    const k=f-Math.floor(f);
    return {x:a[0]+(b[0]-a[0])*k,y:a[1]+(b[1]-a[1])*k,face:a[2]};
  };
  R.journal = function (data) {
    let unlocked = true;
    const cards = R.tracks.map((_,i) => {
      const c = data?.cards?.[i];
      const best = unlocked && validScore(c?.best) ? c.best : 0;
      unlocked = best > 0;
      return { best, toy:!!best && (best>=850 || c.toy===true),
        chain:!!best && (best===750 || best===1000 || c.chain===true) };
    });
    const i = data?.index;
    const index = Number.isInteger(i) && i>0 && i<cards.length && cards[i-1].best ? i : 0;
    // Region clears also unlock moves in journals created before those moves existed.
    const runs=cards.map((card,i)=>record(card.best?data?.runs?.[i]:null));
    return { index, cards, runs, checkpoint:data?.checkpoint===true,
      showGhost:data?.showGhost===true, signals:data?.signals!==false, through:data?.through===true,
      speed:[50,75].includes(data?.speed)?data.speed:100,
      kickUnlocked:!!cards[3].best, honeyUnlocked:!!cards[7].best };
  };
  R.total = book => book.cards.reduce((n,c)=>n+c.best,0);
  R.stamps = (book,region) => book.runs.filter((run,i)=>
    run.stamp && (region===undefined || Math.floor(i/4)===region)).length;
  R.start = function (index=0, checkpoint=false, kickUnlocked=false, honeyUnlocked=false) {
    const track = R.tracks[index];
    const [x,y,ground] = checkpoint ? track.checkpoint : [track.start,R.surface(track.platforms[0],track.start),0];
    const {race,sled}=track, roof=sled&&track.platforms[sled.on];
    const savedMarks=track.checkpoint[3];
    const hits=track.impacts.map((item,i)=>checkpoint &&
      (savedMarks===undefined ? R.propX(track,item,0)<x : i<savedMarks));
    const brakes=track.impacts.filter(item=>item.kind==='pedal').length;
    return { index, x,y,ground,checkpoint,time:0,vx:0,vy:0,angle:0,face:1,
      ticks:0, split:0, trail:[], fromSave:checkpoint, tickets:0, wing:false,
      rolling:false,dive:false,jumpHeld:false,rollHeld:false,buffer:0,grace:0,edgeKind:null,
      kickUnlocked:kickUnlocked||index>=4,braced:false,kicking:false,
      honeyUnlocked:honeyUnlocked||index>=8,stuck:null,stickyFlight:false,draggingWax:false,
      tips:checkpoint?[1,1]:[0,0], bucketJump:false,
      hiveReleasedAt:null,hiveRidden:false,gustDive:false,windLift:false,inverted:false,
      crumbleAt:track.platforms.some(p=>p.crumble) ? track.platforms.map(()=>null) : [],
      rivalX:race ? (checkpoint ? Math.max(race.start,x-160) : race.start) : null,
      raceStarted:false,pointsWon:false,
      sledX:roof?.x??null,sledY:roof?.y??null,
      sledSteer:0,sledActive:false,sledFork:false,sledFlight:false,
      wheelX:track.wheel?x-160:null,wheelSpeed:0,
      engineSpeed:brakes ? track.impacts.filter((item,i)=>item.kind==='pedal'&&!hits[i]).length/brakes : null,
      engineTravel:0,hits,
      chain:0,toy:false,done:false,events:[],falls:0 };
  };
  R.trestleFallen = (s,i,time=s.time) => (s.crumbleAt[i]??Infinity)<=time;
  R.points = s => s.done ? 600 + (s.toy?250:0) + (s.chain===3?150:0) : 0;
  R.file = function (book,s) {
    if (!s.done || s.index!==book.index) return;
    const c = book.cards[s.index];
    c.best = Math.max(c.best,R.points(s));
    c.toy ||= s.toy;
    c.chain ||= s.chain===3;
    const run=book.runs[s.index];
    run.stamp ||= s.tickets===7;
    if(!s.fromSave && !s.falls && validTicks(s.ticks) && (!run.best || s.ticks<run.best)){
      run.best=s.ticks;
      run.split=s.split;
      run.trail=s.ticks<=sampleStep*maxSamples?s.trail:[];
    }
    if(s.index===3)book.kickUnlocked=true;
    if(s.index===7)book.honeyUnlocked=true;
    book.checkpoint = false;
  };
  function emit(s,kind,x=s.x,y=s.y) { s.events.push({kind,x,y,chain:s.chain}); }
  function retry(s,kind) {
    const fresh=R.start(s.index,s.checkpoint,s.kickUnlocked,s.honeyUnlocked);
    fresh.falls=s.falls+1;
    // A complete ticket strip survives a fall. Never combine partial strips.
    if(s.tickets===7)fresh.tickets=7;
    Object.assign(s,fresh);
    emit(s,kind);
  }
  function hit(s,i,item,x,y,chainEligible=true) {
    if (s.hits[i]) return;
    s.hits[i]=true;
    if (chainEligible && s.chain===i) s.chain++;
    emit(s,item.kind,x,y);
  }
  function collectTickets(s,t){
    if(!t.tickets || s.tickets===7 || s.x<t.tickets[0][0]-70 || s.x>t.tickets[2][0]+70)return;
    const line=R.ticketLine(t,s);
    for(let i=0;i<3;i++){
      const bit=1<<i, [x,y]=line[i];
      if(s.tickets&bit || Math.abs(x-s.x)>70)continue;
      // Let the trailing wing catch Pip's shell. Keep the front edge of
      // the first ticket fixed so the cue never arrives before the launch.
      const reach=i===0?(s.x>x?22:0):14;
      const dx=Math.max(0,Math.abs(s.x-x)-reach);
      if(Math.hypot(dx,s.y+(s.inverted?25:-25)-y)>(i===0?48:49))continue;
      s.tickets|=bit;
      if(i===0 && s.ground<0 && !s.dive && !s.inverted)s.wing=true;
      s.events.push({kind:'ticket',x,y,chain:s.chain,count:R.ticketCount(s.tickets)});
    }
  }
  function wingSpeed(s,t) {
    const [x,y]=t.tickets[2];
    const flight=(x-s.x)/Math.max(410,s.vx);
    let lift=Math.max(115-s.vy,530);
    if(flight>=.175 && s.vx>0){
      // Solve the vertical step y += (vy + gravity*dt)*dt for the final
      // ticket at rolling speed. The lower part of its pickup radius gives
      // a band of good arcs. Preserve the normal lift inside that band.
      const centre=(s.y-25-y)/flight+.5*gravity*(flight+dt);
      lift=clamp(lift,centre-41/flight,centre-10/flight);
    }
    const headroom=s.index===8?102:s.index===19?76:0;
    const limit=Math.sqrt(2*gravity*Math.max(0,s.y+headroom-68));
    return Math.min(limit,clamp(lift,380,740));
  }
  function rebound(s,p) {
    // Reflect the approach vector about the tilted head, then add the spring kick.
    const [[x,y],[u,v]]=p.points, slope=(v-y)/(u-x);
    const normal=(s.vy-slope*s.vx)/(1+slope*slope);
    s.vx=clamp(s.vx+2*normal*slope,330,465);
    s.vy=-clamp(2*normal-s.vy,695,790);
    s.face=1; s.ground=-1; s.dive=false; s.grace=s.buffer=0;
  }
  function kick(s,t) {
    const i=t.impacts.findIndex(item=>item.kind==='kick' && R.propX(t,item,s.time)===s.x);
    if(i>=0)hit(s,i,t.impacts[i],s.x+26,s.y-25);
    else emit(s,'kick',s.x+26,s.y-25);
    s.ground=-1; s.face=-1; s.vx=-240; s.vy=-836;
    s.buffer=s.grace=0; s.dive=s.braced=false; s.kicking=true;
  }
  function springFromHoney(s,t) {
    const i=t.impacts.findIndex(item=>item.kind==='honey' && R.propX(t,item,s.time)===s.x);
    if(i>=0 && !s.hits[i])hit(s,i,t.impacts[i],s.x,s.y-22);
    else emit(s,'honey',s.x,s.y-22);
    s.face=1; s.vx=s.rolling?460:420; s.vy=-880;
    s.stickyFlight=true; s.stuck=null; s.buffer=0;
  }
  function inHatch(s,t,panel){
    const floor=t.impacts[panel];
    return Math.abs(s.x-R.propX(t,floor,s.time))<=floor.w/2;
  }
  // Collision and the airborne shadow must agree about missing planks,
  // moving roofs and locked shortcuts. The shadow looks straight down
  // at the current time and never predicts a successful jump.
  function deckUnder(s,t,p,i,panel){
    if(p.crumble && R.trestleFallen(s,i))return false;
    if(p.kind==='sled' && s.sledX>=t.sled.endX)return false;
    if(p.kind==='roof' && !s.kickUnlocked || p.kind==='honeyroof' && !s.honeyUnlocked)return false;
    const left=R.left(p,s.time,s);
    if(s.x<left || s.x>left+p.w)return false;
    return !(p.kind==='loft' && s.hits[panel] && inHatch(s,t,panel));
  }
  R.below=function(s){
    const t=R.tracks[s.index],panel=t.impacts.findIndex(item=>item.kind==='floor');
    let deck=null;
    for(const [i,p] of t.platforms.entries()){
      if(!deckUnder(s,t,p,i,panel))continue;
      const y=R.surface(p,s.x,s);
      if(y>=s.y && (!deck || y<deck.y))deck={i,p,y};
    }
    return deck;
  };
  function simulate(s,keys) {
    s.events.length=0;
    if (s.done) return;
    const t = R.tracks[s.index], plats=t.platforms, prevTime=s.time;
    const {wind,inversion,race,sled}=t;
    const panel=t.impacts.findIndex(item=>item.kind==='floor');
    const overPanel=()=>inHatch(s,t,panel);
    const direction = (keys.right?1:0)-(keys.left?1:0);
    const roll = !!keys.roll;
    if(s.ticks || roll || direction || keys.jump)s.ticks++;
    s.time+=dt;
    if(s.engineSpeed!==null)s.engineTravel+=s.engineSpeed*dt;
    const waitingDeck=plats[s.ground];
    // A starting deck holds until the rider acts. Later decks arm on landing.
    if(waitingDeck?.crumble && s.crumbleAt[s.ground]===null && (roll || direction || keys.jump))
      s.crumbleAt[s.ground]=prevTime+waitingDeck.crumble;
    s.crumbleAt.forEach((deadline,i)=>{
      if(deadline!==null && prevTime<deadline && deadline<=s.time){
        const p=plats[i];
        emit(s,'crumble',p.x+p.w/2,p.y);
        if(s.ground===i)s.ground=-1;
      }
    });
    const oldGround=plats[s.ground], x0=s.x, y0=s.y;
    const ridingSled=oldGround?.kind==='sled';
    const previousSledX=s.sledX, previousSledY=s.sledY;
    if(sled && s.sledActive){
      const roof=plats[sled.on];
      if(s.sledFork)s.sledSteer=move(s.sledSteer,1,dt*2.5);
      else if(ridingSled && direction)s.sledSteer=move(s.sledSteer,direction,dt*2.5);
      s.sledX+=sled.speed*dt;
      const progress=clamp((s.sledX-roof.x)/(sled.endX-roof.x),0,1);
      const runout=Math.max(0,s.sledX-sled.endX);
      s.sledY=roof.y+progress*sled.drop-s.sledSteer*sled.steer+runout*runout/220;
      if(!s.sledFork && s.sledX>=sled.forkX){
        if(!ridingSled || s.sledSteer<.5){retry(s,'sledMiss');return;}
        s.sledFork=true;
        const i=t.impacts.findIndex(item=>item.kind==='sledfork');
        hit(s,i,t.impacts[i],s.x+s.sledX-previousSledX,s.sledY);
      }
    }
    s.draggingWax=!!oldGround && !!t.wax?.some(([x,w,y])=>oldGround.y===y && x0>=x && x0<x+w);
    if(oldGround?.kind==='hivedrop' && s.hiveReleasedAt!==null && s.time-s.hiveReleasedAt>=.5)
      s.hiveRidden=true;
    // Rotate each skip around its axle over 0.22s. Keep the rider on the deck.
    for (const p of plats) if(p.kind==='skip' && s.hits[p.mark])
      s.tips[p.mark]=Math.min(1,s.tips[p.mark]+dt/.22);
    const inGust=wind && !oldGround && x0>=wind.left && x0<wind.right && y0<wind.bottom;
    const pressed=keys.jump && !s.jumpHeld;
    if (pressed) s.buffer=.13;
    else s.buffer=Math.max(0,s.buffer-dt);
    s.jumpHeld=!!keys.jump;
    if(s.stuck){
      s.rolling=s.rollHeld=roll;
      if(!roll && s.chain<3)s.chain=0;
      if(s.buffer)springFromHoney(s,t);
      return;
    }
    // A wall catches the shell. Keep the chain while Roll stays held, but
    // require a second press so the takeoff jump never spends the kick.
    if(s.braced){
      s.rolling=s.rollHeld=roll;
      if(!roll && s.chain<3)s.chain=0;
      if(s.buffer)kick(s,t);
      return;
    }
    s.grace=oldGround ? .095 : Math.max(0,s.grace-dt);
    if(oldGround)s.edgeKind=oldGround.kind;
    if (oldGround) {
      s.x+=ridingSled?s.sledX-previousSledX:R.left(oldGround,s.time)-R.left(oldGround,prevTime);
      s.dive=false;
    } else if (roll && !s.rollHeld && !s.grace && !s.kicking && !s.stickyFlight && !s.sledFlight && !s.inverted) {
      s.vy=880; s.dive=true; emit(s,'dive');
      s.gustDive=!!inGust;
    }
    s.rollHeld=roll;
    s.rolling=roll || s.dive;
    // Tap again after catching the winged ticket. Never spend a held Jump,
    // steal an edge jump or redirect a dive, wall launch or scripted ride.
    if(s.buffer && s.wing && !s.grace && !s.dive && !s.kicking && !s.stickyFlight &&
        !s.windLift && !s.inverted && !ridingSled && !inGust){
      s.wing=false;
      s.buffer=0;
      s.vy=-wingSpeed(s,t);
      emit(s,'wing',s.x,s.y-12);
    }
    const shortcut=s.kickUnlocked && oldGround && s.buffer && t.faces?.find(f=>
      f.optional && s.y===f.bottom && s.x>=f.x-f.before && s.x<=f.x+f.after);
    if(shortcut) {
      s.x=shortcut.x;
      kick(s,t);
      return;
    }
    if (direction && !s.kicking && !ridingSled) s.face=direction;
    if (ridingSled) {
      // While steering, the roof carries Pip at its speed without relative drift.
      s.vx=sled.speed;
      s.y=s.sledY;
    } else if (s.kicking) {
      // The bank has a fixed arc, independent of held run and roll inputs.
      s.vx=-240;
    } else if (s.rolling) {
      const slope=(oldGround?.points || oldGround?.kind==='skip') ? R.surface(oldGround,s.x+1,s)-R.surface(oldGround,s.x,s) : 0;
      const target=(direction||s.face)*460;
      if (s.vx*target<0 || Math.abs(s.vx)<460) s.vx=move(s.vx,target,(oldGround?1000:450)*dt);
      s.vx=clamp(s.vx+slope*1050*dt,-610,610);
    } else {
      s.vx=move(s.vx,direction*305,(oldGround ? 2450 : direction ? 820 : 300)*dt);
    }
    // A safe lesson rebound carries Pip to the next deck even if Roll is released.
    if(s.stickyFlight)s.vx=Math.max(s.vx,420);
    // Carry the sliding roof's launch momentum through the exit gap.
    if(s.sledFlight){s.vx=Math.max(s.vx,460);s.face=1;}
    if(s.draggingWax){
      s.vx=clamp(s.vx,-135,135);
      if(s.chain<3)s.chain=0;
    }
    const honeyShortcut=s.honeyUnlocked && oldGround && s.buffer && t.honeyFaces?.find(f=>
      f.optional && s.y===f.bottom && s.x>=f.x-f.before && s.x<=f.x+f.after);
    if (s.buffer && s.grace && !s.dive && !honeyShortcut) {
      if(ridingSled){
        if(!s.sledFork){retry(s,'sledMiss');return;}
        s.vx=500; s.face=1; s.sledFlight=true;
      }
      // An edge-grace jump retains the surface that supplied that grace.
      s.bucketJump=s.edgeKind==='bucket';
      s.vy=-720; s.ground=-1; s.grace=s.buffer=0; emit(s,'jump');
    }
    if (inGust && !s.dive) {
      // The baffle stalls the rider in the draft, with room to release and dive.
      s.vx=move(s.vx,direction<0 ? -165 : 165,2200*dt);
      s.vy=clamp((wind.bottom-44-s.y)*8,-140,140);
    }
    if(ridingSled && s.ground===sled.on && s.sledX>=sled.endX){retry(s,'sledMiss');return;}
    if(!ridingSled || s.ground<0)s.x=clamp(s.x+s.vx*dt,35,t.end);
    if (inGust && !s.dive && s.x>=wind.right) {
      s.x=wind.right-1; s.vx=0;
    }
    // The bridge ends at a stop block. Keep a missed dive on the retry side.
    if (panel>=0 && !s.hits[panel] && s.x>plats[0].x+plats[0].w-35) {
      s.x=plats[0].x+plats[0].w-35; s.vx=0;
    }
    if (s.x===35 || s.x===t.end) s.vx=0;
    const honey=honeyShortcut || (s.honeyUnlocked && t.honeyFaces?.find(f=>
      !f.optional && x0<f.x && s.x>=f.x && s.y>f.top && s.y<=f.bottom));
    if(honey){
      s.wing=false;
      s.x=honey.x; s.vx=s.vy=s.grace=s.buffer=0; s.ground=-1;
      s.dive=false; s.stickyFlight=false; s.stuck=honey;
      emit(s,'stick',s.x,s.y-22);
      return;
    }
    const wall=t.faces?.find(f=>!f.optional && x0<=f.x && s.x>=f.x &&
      s.y>f.top && s.y<=f.bottom);
    if(wall){
      s.wing=false;
      s.x=wall.x; s.vx=s.vy=s.grace=0; s.ground=-1;
      s.dive=false; s.braced=true;
      if(s.buffer)kick(s,t);
      return;
    }
    // At the engine a curled reversal sustains the sequence between brake pedals.
    if (s.chain<3 && s.chain && Math.abs(s.vx)<60 && !(s.engineSpeed!==null && s.rolling)) s.chain=0;
    if (s.rolling && (!ridingSled || s.ground<0)) s.angle+=s.vx*dt/25;
    if (s.ground!==-1) {
      const left=R.left(oldGround,s.time,s);
      if (s.x<left || s.x>left+oldGround.w) {
        s.ground=-1;
        if (oldGround.launch && (oldGround.kind!=='ramp' || R.rampReady(s)) && s.x>left+oldGround.w && s.rolling) {
          s.vy=-630; s.vx=Math.max(s.vx,505); s.grace=0; emit(s,'launch');
        }
      } else s.y=R.surface(oldGround,s.x,s);
    }
    if (inversion) {
      const inRail=s.x>=inversion.left && s.x<inversion.right;
      if ((!inRail || !roll) && s.inverted) s.inverted=false;
      if (!inRail || !roll) s.windLift=false;
      if (oldGround && s.ground!==-1 && inRail && roll && s.vx>0) {
        // Reach the underside with enough upward speed to cross into the rail.
        s.windLift=true;
        s.vy=-Math.sqrt(2*gravity*(s.y-inversion.y)+560**2);
        s.ground=-1; s.grace=s.buffer=0;
        emit(s,'windlift');
      }
    }
    if (s.ground===-1 && !s.inverted) {
      s.vy+=gravity*dt; s.y+=s.vy*dt;
      if (s.windLift && s.y<=inversion.y) {
        s.y=inversion.y; s.vy=0; s.windLift=false; s.inverted=true;
        emit(s,'windland');
      }
    }
    if (s.ground===-1 && !s.inverted) {
      let top=Infinity;
      plats.forEach((p,i)=>{
        const movingTop=p.kind==='beetle'||p.kind==='hivedrop'||p.kind==='vent';
        if (s.vy<0 && !movingTop) return;
        if(!deckUnder(s,t,p,i,panel))return;
        const sy=R.surface(p,s.x,s);
        const previousTop=p.kind==='sled'?previousSledY:movingTop?R.surface(p,s.x,s,prevTime):sy;
        if (y0<=previousTop+.1 && s.y>=sy && sy<top) {top=sy; s.ground=i;}
      });
      if (s.ground!==-1) {
        const p=plats[s.ground];
        s.wing=false;
        s.y=top;
        if(p.crumble && s.crumbleAt[s.ground]===null)s.crumbleAt[s.ground]=s.time+p.crumble;
        s.bucketJump=false;
        s.stickyFlight=s.sledFlight=false;
        if(p.kind==='skip' && (s.x<p.x+p.w/2)===(p.tilt<0)){
          hit(s,p.mark,t.impacts[p.mark],s.x,top);
        }
        if(p.kind==='bucket'){
          const i=t.impacts.findIndex(item=>item.kind==='catch');
          hit(s,i,t.impacts[i],s.x,top);
        }
        if(p.kind==='sled' && !s.sledActive){
          s.sledActive=true;
          s.vx=sled.speed; s.face=1;
          const i=t.impacts.findIndex(item=>item.kind==='sledcatch');
          hit(s,i,t.impacts[i],s.x,top);
        }
        if(p.kind==='hook' && s.rolling){
          const i=t.impacts.findIndex(item=>item.kind==='hook' && item.on===s.ground);
          if(i>=0)hit(s,i,t.impacts[i],s.x,top);
        }
        // A brake only presses when Pip comes down onto its marked landing zone.
        const pedal=t.impacts.findIndex(item=>item.kind==='pedal' && item.on===s.ground);
        if(pedal>=0 && !s.hits[pedal] && s.hits.slice(0,pedal).every(Boolean)){
          const mark=t.impacts[pedal], x=R.propX(t,mark,s.time,s);
          if(mark.w===undefined || Math.abs(s.x-x)<=mark.w/2){
            hit(s,pedal,mark,s.x,top,s.rolling);
            s.engineSpeed=t.impacts.filter((item,i)=>item.kind==='pedal'&&!s.hits[i]).length /
              t.impacts.filter(item=>item.kind==='pedal').length;
          }
        }
        if(s.kicking){
          s.kicking=false; s.face=1; s.vx=roll?390:0;
        }
        if (p.kind==='spring') {
          const i=t.impacts.findIndex(item=>item.on===s.ground);
          hit(s,i,t.impacts[i],s.x,top);
          rebound(s,p);
        } else if ((p.kind==='beetle'||p.kind==='vent') && s.rolling) {
          const i=t.impacts.findIndex(item=>item.on===s.ground && item.kind===p.kind);
          if(i>=0 && !s.hits[i])hit(s,i,t.impacts[i],s.x,top);
          else emit(s,p.kind,s.x,top);
          s.vx=Math.max(s.vx,p.kick??460); s.vy=-(p.boost??720); s.face=1;
          s.ground=-1; s.dive=false; s.grace=s.buffer=0;
        } else {
          if (s.vy>280 && !(p.kind==='loft' && s.dive && overPanel())) emit(s,'land',s.x,top);
          s.vy=0;
        }
      }
    }
    t.impacts.forEach((item,i)=>{
      if (['spring','kick','tip','catch','honey','beetle','hook','sledcatch','sledfork','vent','pedal'].includes(item.kind)) return;
      if (item.kind==='gustgate') {
        if (s.dive && y0<wind.bottom && s.y>=wind.bottom &&
            (s.gustDive || (s.x>=wind.left && s.x<wind.right))) {
          s.vx=Math.max(s.vx,310);
          s.face=1;
          hit(s,i,item,s.x,wind.bottom);
          s.gustDive=false;
        }
        return;
      }
      if (item.kind==='windplate') {
        const x=R.propX(t,item,s.time);
        if (s.inverted && x0<x && s.x>=x) hit(s,i,item,x,inversion.y);
        return;
      }
      if (item.kind==='skylight') {
        const under=Math.abs(s.x-R.propX(t,item,s.time))<=item.w/2;
        if(!s.hits[i] && under && s.vy<0 && y0-46>=item.y && s.y-46<=item.y){
          if(s.bucketJump && s.rolling)hit(s,i,item,s.x,item.y);
          else {s.y=item.y+46; s.vy=0;}
        }
        return;
      }
      if (item.kind==='floor') {
        if (s.ground===item.on && overPanel() && (s.dive||s.hits[i])) {
          hit(s,i,item,s.x,s.y);
          s.ground=-1; s.grace=0; s.vy=s.dive?880:0;
        }
        return;
      }
      if (s.hits[i] && item.kind!=='drum' && item.kind!=='waxdrum') return;
      const x=R.propX(t,item,s.time), y=R.surface(plats[item.on],x,s);
      if(item.kind==='waxdrum'){
        if(Math.abs(s.x-x)<42 && s.ground===item.on && s.rolling && s.vx>0){
          hit(s,i,item,x,y-10);
          s.vy=-455; s.vx=535; s.ground=-1; s.grace=0;
        }
        return;
      }
      if (item.kind==='drum') {
        if (Math.abs(s.x-x)<42 && s.ground===item.on && s.rolling && s.vx>0) {
          hit(s,i,item,x,y);
          s.vy=-640; s.vx=Math.max(490,s.vx); s.ground=-1; s.grace=0;
        }
        return;
      }
      if (Math.abs(s.x-x)>43 || s.y<=y-item.h || s.y>y+18) return;
      if (s.rolling) {
        hit(s,i,item,x,y-26);
        if(item.kind==='waxplug' && s.hiveReleasedAt===null &&
          t.impacts.every((plug,j)=>plug.kind!=='waxplug'||s.hits[j])){
          s.hiveReleasedAt=s.time;
          emit(s,'hivedrop',x,y);
        }
      } else { s.x=x+(x0<x?-44:44); s.vx=0; }
    });
    if (s.ground!==-1) s.dive=s.gustDive=false;
    if(s.inverted||s.dive)s.wing=false;
    collectTickets(s,t);
    if (!s.toy) {
      const [x,y]=R.toyPosition(t,s);
      if(Math.hypot(s.x-x,s.y+(s.inverted?25:-25)-y)<44) {
        s.toy=true; emit(s,'toy');
      }
    }
    const open=t.impacts.every((item,i)=>!['tip','skylight'].includes(item.kind)||s.hits[i]);
    const savedMarks=t.checkpoint[3];
    const canSave=savedMarks===undefined || s.hits.slice(0,savedMarks).every(Boolean);
    if (open && canSave && !s.checkpoint && s.ground===t.checkpoint[2] && s.x>=t.checkpoint[0] &&
      t.impacts.every((item,i)=>item.kind!=='waxplug'||s.hits[i]||R.propX(t,item,0)>=t.checkpoint[0])) {
      s.checkpoint=true;s.split=s.ticks;emit(s,'save');
    }
    // Wait for the player to move after a restart. The wheel runs on a
    // separate guide through the gaps. Losing the race above it also counts.
    if(t.wheel){
      if(s.vx || s.wheelSpeed)s.wheelSpeed=Math.min(t.wheel.speed,s.wheelSpeed+800*dt);
      s.wheelX+=dt*s.wheelSpeed;
    }
    const caught=t.wheel && (s.wheelX>=s.x ||
      Math.hypot(s.x-s.wheelX,s.y-25-t.wheel.y)<t.wheel.radius+24);
    const pricked=t.thorns?.some(([x,w,top])=>s.x>=x && s.x<x+w && s.y>=top);
    const missedHive=s.ground===plats.length-1 && !s.hiveRidden &&
      plats.some(p=>p.kind==='hivedrop');
    let raceLost=false, missedPoints=false;
    if(race){
      s.raceStarted ||= s.x!==x0 || s.y!==y0;
      if(!s.pointsWon && s.ground===race.on && s.x>=race.points){
        s.pointsWon=true;
        emit(s,'points',race.points,s.y);
      }
      if(s.raceStarted)s.rivalX=Math.min(race.points,s.rivalX+race.speed*dt);
      raceLost=s.raceStarted && !s.pointsWon && s.rivalX===race.points;
      missedPoints=!s.pointsWon && s.ground===plats.length-1;
    }
    const missedSled=sled && s.ground===plats.length-1 && !s.sledFork;
    const missedBrakes=s.ground===plats.length-1 && s.engineSpeed>0;
    const missedBoiler=s.ground===plats.length-1 && panel>=0 && !s.hits[panel] &&
      t.platforms.some(p=>p.kind==='vent');
    if (s.y>590 || caught || pricked || missedHive || raceLost || missedPoints || missedSled || missedBrakes || missedBoiler) {
      retry(s,missedBrakes?'brakeMiss':missedBoiler?'boilerMiss':raceLost?'raceLost':missedPoints?'missedPoints':missedSled||s.sledActive?'sledMiss':
        caught?'caught':missedHive?'hivemiss':'fall');
      return;
    }
    if (open && s.ground===plats.length-1) {
      const roof=R.left(plats[s.ground],s.time);
      const goal=plats[s.ground];
      if (goal.kind==='train' || goal.kind==='station' ||
          (goal.kind==='cart' && Math.abs(s.x-roof-goal.lever)<38) ||
          (goal.kind==='mail' && Math.abs(s.x-roof-280)<83 && Math.abs(s.vx)<45 && !s.rolling)) {
        s.done=true; emit(s,'finish');
      }
    }
  };
  // Sample every exit path, including time spent braced or clinging. Keep
  // recording out of the physics so a ghost cannot affect collision checks.
  R.step=function(s,keys){
    if(s.done)return;
    simulate(s,keys);
    if(!s.fromSave && !s.falls && (s.ticks-1)%sampleStep===0 && s.trail.length<maxSamples)
      s.trail.push([Math.round(s.x),Math.round(s.y),s.face]);
  };
})(window.RX);
