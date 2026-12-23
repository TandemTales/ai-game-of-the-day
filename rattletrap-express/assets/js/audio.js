(function(R){
  'use strict';
  let ctx, bus, enabled=false, beat=0, timer=0;
  function tone(f,to,duration,volume,wave='triangle',delay=0){
    if(!enabled)return;
    const t=ctx.currentTime+delay, osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(bus);osc.start(t);osc.stop(t+duration+.02);
  }
  R.sound=function(on){
    if(!window.AudioContext)return false;
    if(!ctx){ctx=new AudioContext();bus=ctx.createGain();bus.connect(ctx.destination);}
    enabled=on;
    bus.gain.value=on ? .35 : 0;
    if(on){ctx.resume().catch(()=>{});tone(550,700,.4,.25,'sine');tone(690,872,.4,.16,'sine');}
    return enabled;
  };
  R.note=function(event){
    const kind=event.kind;
    if(['wall','crate','drum','floor','spring','kick','tip','catch','skylight','honey','waxdrum','beetle','waxplug','hook','gustgate','windplate','sledcatch','sledfork','vent','pedal'].includes(kind)){
      const n=[220,330,440,660][event.chain];
      if(kind==='tip'||kind==='catch'){
        tone(124,58,.21,.4,'triangle');
        tone(n*3,n*2,.26,.19,'sine',.045);
      }else if(kind==='skylight'){
        for(let i=0;i<4;i++)tone(300+i*93,65,.13,.19,'sawtooth',i*.028);
      }else if(kind==='kick')tone(175,790,.18,.43,'triangle');
      else if(kind==='honey')tone(210,780,.24,.43,'sine');
      else if(kind==='waxdrum')tone(246,140,.16,.45,'triangle');
      else if(kind==='beetle')tone(180,n*1.5,.19,.44,'sine');
      else if(kind==='hook'){
        tone(265,148,.17,.38,'triangle');
        tone(930,624,.15,.23,'sine',.025);
      }else if(kind==='gustgate')tone(554,160,.24,.35,'sine');
      else if(kind==='windplate')tone(420,835,.21,.32,'triangle');
      else if(kind==='sledcatch'){
        tone(180,72,.22,.36,'triangle');
        tone(720,390,.32,.15,'sine',.06);
      }else if(kind==='sledfork')tone(480,880,.24,.38,'triangle');
      else if(kind==='vent'){
        tone(130,430,.36,.32,'triangle');tone(740,340,.22,.16,'sine');
      }else if(kind==='pedal'){
        tone(164,56,.28,.43,'square');tone(523+n*.5,415,.31,.28,'triangle',.06);
      }
      else if(kind==='waxplug'){
        tone(290,120,.16,.42,'triangle');
        tone(540,210,.11,.22,'square',.033);
      }
      else if(kind==='spring')tone(n*.5,n*1.5,.21,.53,'sine');
      else tone(150,37,.24,.55,'sawtooth');
      if(kind==='floor')tone(97,28,.28,.34,'square',.06);
      tone(n,n,.35,.48,'triangle',.04);
    }else if(kind==='finish'||kind==='toy'){
      [523,659,784,1047].slice(0,kind==='toy'?2:4).forEach((n,i)=>tone(n,n,.35,.42,'triangle',i*.09));
    }else if(kind==='jump'||kind==='launch')tone(230,615,.24,.32);
    else if(kind==='windlift')tone(175,580,.31,.30,'sine');
    else if(kind==='windland')tone(795,490,.14,.26,'triangle');
    else if(kind==='hivedrop')tone(115,43,.54,.38,'triangle');
    else if(kind==='crumble'){
      tone(196,63,.24,.36,'sawtooth');
      tone(143,36,.27,.30,'triangle',.09);
    }else if(kind==='points'){
      tone(235,98,.13,.40,'square');
      tone(587,880,.34,.29,'triangle',.05);
    }else if(kind==='raceLost'||kind==='sledMiss'||kind==='brakeMiss'||kind==='boilerMiss')tone(294,110,.30,.35,'triangle');
    else if(kind==='caught')tone(118,28,.44,.38,'sawtooth');
    else if(kind==='stick')tone(340,125,.13,.32);
    else if(kind==='fall')tone(290,82,.36,.32);
    else if(kind==='land'||kind==='dive')tone(102,43,.14,.31);
  };
  R.rhythm=function(dt,s){
    if(!enabled||Math.abs(s.vx)<50)return;
    timer-=dt;
    if(timer<=0){
      timer=.27-Math.min(.09,Math.abs(s.vx)*.00015);
      const f=[110,165,110,185,110,196,165,147][beat++%8];
      if(s.wheelSpeed)tone(68,36,.17,.18,'sawtooth',.06);
      tone(f,f,.19,.24);tone(85,41,.08,.18,'square');
    }
  };
})(window.RX);
