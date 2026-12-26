(function(R){
  'use strict';
  let ctx, bus, noise, enabled=false, beat=0, timer=0;
  const voices=new Set();
  const peak=.46;
  function envelope(source,duration,volume,delay,attack,filter){
    const time=ctx.currentTime+delay, end=time+duration;
    const gain=ctx.createGain(), voice={source,gain,filter};
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(volume,time+Math.min(attack,duration*.4));
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    if(filter)source.connect(filter).connect(gain);
    else source.connect(gain);
    gain.connect(bus);
    voices.add(voice);
    source.onended=()=>{
      source.disconnect();
      gain.disconnect();
      if(filter)filter.disconnect();
      voices.delete(voice);
    };
    source.start(time);
    source.stop(end+.018);
  }
  function tone(f,to,duration,volume,wave='triangle',delay=0){
    if(!enabled)return;
    const t=ctx.currentTime+delay, osc=ctx.createOscillator();
    osc.type=wave;
    osc.frequency.setValueAtTime(f,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(osc,duration,volume,delay,.009);
  }
  // A repeatable bed of noise makes contact cues read as materials.
  function texture(f,to,duration,volume,delay=0,type='bandpass',q=1.1){
    if(!enabled)return;
    const t=ctx.currentTime+delay, source=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    source.buffer=noise;
    filter.type=type;
    filter.Q.value=q;
    filter.frequency.setValueAtTime(f,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(source,duration,volume,delay,.004,filter);
  }
  function setup(){
    ctx=new AudioContext();
    bus=ctx.createGain();
    bus.gain.value=0;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-12;
    limiter.knee.value=12;
    limiter.ratio.value=5;
    limiter.attack.value=.004;
    limiter.release.value=.12;
    bus.connect(limiter).connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const data=noise.getChannelData(0);
    let seed=2947;
    for(let i=0;i<data.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      data[i]=seed/2147483648-1;
    }
  }
  function fadeOut(param,time){
    if(param.cancelAndHoldAtTime){
      param.cancelAndHoldAtTime(time);
      param.linearRampToValueAtTime(0,time+.008);
    }else{
      param.cancelScheduledValues(time);
      param.setValueAtTime(0,time);
    }
  }
  R.sound=function(on){
    if(!on){
      enabled=false;
      if(bus){
        const t=ctx.currentTime;
        // Silence pending echoes as well as voices already playing.
        fadeOut(bus.gain,t);
        voices.forEach(voice=>{
          fadeOut(voice.gain.gain,t);
          voice.source.stop(t+.010);
        });
      }
      return false;
    }
    if(!window.AudioContext)return false;
    try {
      if(!ctx)setup();
      if(ctx.state==='closed')setup();
      ctx.resume().catch(()=>{});
      enabled=true;
      beat=timer=0;
      const t=ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(0,t);
      bus.gain.linearRampToValueAtTime(peak,t+.018);
      tone(392,466,.17,.19,'sine');
      tone(587,784,.27,.16,'triangle',.12);
      return true;
    }catch(_){
      enabled=false;
      return false;
    }
  };
  function wood(duration=.19){
    tone(155,63,duration,.24);
    texture(2400,680,duration,.29);
    texture(3900,1700,.09,.18,.04);
  }
  function metal(f=720){
    tone(170,67,.17,.21);
    tone(f,f*.83,.23,.19,'sine');
    tone(f*1.51,f*1.39,.13,.13,'sine',.005);
    texture(4200,1600,.08,.18);
  }
  function rubber(f=170,to=620){
    tone(f,to,.22,.28,'sine');
    tone(f*2,to*1.4,.14,.08,'triangle',.019);
  }
  function reward(kind){
    if(kind==='toy'){
      tone(784,880,.19,.23,'sine');
      tone(1175,1047,.28,.16,'triangle',.09);
    }else{
      // Warm train whistle and a resolving, layered station chord.
      tone(392,394,.52,.24,'triangle');
      tone(523,523,.5,.18,'sine',.08);
      tone(659,660,.43,.21,'triangle',.15);
      tone(784,784,.4,.24,'sine',.24);
      texture(1100,650,.34,.10,.06);
    }
  }
  R.note=function(event){
    if(!enabled)return;
    const kind=event.kind, n=[220,330,440,660][event.chain]||220;
    if(kind==='ticket'){
      const ring=740+event.count*195;
      tone(ring*1.06,ring,.22,.16,'sine');
      tone(ring*2.02,ring*2,.095,.06,'sine');
      texture(4500,3000,.047,.09);
      return;
    }
    if(kind==='wing'){
      texture(780,3710,.23,.17);
      tone(354,930,.19,.17,'sine');
      return;
    }
    const marked=['wall','crate','drum','floor','spring','kick','tip','catch','skylight','honey','waxdrum','beetle','waxplug','hook','gustgate','windplate','sledcatch','sledfork','vent','pedal'];
    if(marked.includes(kind)){
      switch(kind){
      case 'wall':
      case 'crate': wood(); break;
      case 'floor':
      case 'skylight':
        wood(.24);
        texture(4600,800,.19,.24,.085);
        tone(138,42,.22,.26,'triangle',.06);
        break;
      case 'drum':
        tone(235,110,.19,.29);
        texture(680,270,.12,.21);
        break;
      case 'tip':
      case 'catch': metal(n*2.4); break;
      case 'kick': rubber(155,760); break;
      case 'honey':
        rubber(230,700);
        texture(1000,260,.19,.12,.035);
        break;
      case 'waxdrum':
      case 'waxplug':
        tone(255,115,.14,.28);
        texture(1600,430,.14,.25);
        break;
      case 'beetle': rubber(190,n*1.5); break;
      case 'hook':
      case 'windplate': metal(890); break;
      case 'gustgate':
        texture(1400,240,.28,.26);
        tone(554,160,.21,.20,'sine');
        break;
      case 'sledcatch':
        tone(180,72,.22,.24);
        texture(1700,760,.30,.23);
        break;
      case 'sledfork':
        metal(480);
        tone(590,880,.23,.18,'sine',.05);
        break;
      case 'vent':
        texture(1200,2750,.36,.29);
        tone(130,430,.33,.23);
        break;
      case 'pedal':
        metal(570);
        tone(115,44,.23,.30);
        texture(520,140,.26,.18,.055);
        break;
      case 'spring': rubber(n*.5,n*1.5); break;
      }
      tone(n*2,n*2,.28,.19,'triangle',.06);
      if(event.chain===3)tone(n*3,n*3,.24,.13,'sine',.11);
    }else if(kind==='finish'||kind==='toy')reward(kind);
    else if(kind==='jump')tone(245,420,.17,.17,'triangle');
    else if(kind==='launch'||kind==='windlift'){
      rubber(175,580);
      texture(780,1950,.22,.13);
    }else if(kind==='windland')tone(795,490,.14,.19,'triangle');
    else if(kind==='hivedrop'||kind==='crumble'){
      texture(970,260,.30,.25);
      tone(118,42,.4,.26);
      texture(1800,800,.16,.15,.12);
    }else if(kind==='points'){
      metal(740);
      tone(587,880,.34,.18,'triangle',.05);
    }else if(['raceLost','sledMiss','brakeMiss','boilerMiss','missedPoints','hivemiss','caught','fall'].includes(kind)){
      tone(262,174,.26,.19,'triangle');
      tone(147,89,.24,.21,'sine',.12);
    }else if(kind==='save'){
      tone(523,523,.17,.13,'sine');
      tone(698,698,.19,.13,'triangle',.10);
    }else if(kind==='stick'){
      tone(340,125,.13,.18);
      texture(1100,360,.14,.12);
    }else if(kind==='land'){
      tone(112,53,.12,.19);
      texture(1350,430,.09,.15);
    }else if(kind==='dive'){
      tone(350,79,.15,.21);
      texture(800,1750,.17,.19);
    }
  };
  R.rhythm=function(dt,s){
    if(!enabled||s.done)return;
    const speed=Math.abs(s.vx);
    if(speed<50){timer=0;return;}
    timer-=dt;
    if(timer>0)return;
    const pace=Math.min(1,speed/600), grounded=s.ground>=0, rolling=s.rolling;
    timer=.32-.14*pace;
    const step=beat++%8;
    const f=[110,138.59,164.81,123.47,110,123.47,164.81,146.83][step];
    // Rail pulse follows momentum; airborne beats leave room for jump cues.
    const force=(grounded?1:.48)*(.42+.58*pace);
    tone(f,f,.14,.13*force,'triangle');
    if(grounded){
      tone(76,44,.09,.14*force,'sine');
      texture(1900,1100,.065,.16*force*(rolling?1:.57));
      if(step%2===1)texture(2800,2100,.045,.10*force,.065);
      if(s.wheelSpeed)tone(61,41,.16,.18*force,'triangle',.025);
    }
  };
})(window.RX);
