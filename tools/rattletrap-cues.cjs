// Repeatable response sweeps with the game's fixed-step solver and the same
// cue text shown under the playfield. This is a timing test, not human data.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
function game(){
  const window={};
  const scope=vm.createContext({window});
  for(const file of ['tracks','logic','advice']){
    const source=fs.readFileSync(path.join(__dirname,'../rattletrap-express/assets/js',file+'.js'),'utf8');
    vm.runInContext(source,scope);
  }
  return window.RX;
}
function player(delay,hunt=false){
  let last,release=0,steering=false;
  const commands=[],keys={roll:true};
  return (signal,now)=>{
    const prompt=signal.text;
    let task;
    if(hunt && signal.bonus && /^(Jump now for tickets|Bonus · Tap Jump|Tap Jump for the high tickets)/.test(prompt))task='jump';
    if(!signal.bonus && /^(Jump now|Jump from green!|Tap Jump|Jump up onto)/.test(prompt))task='jump';
    if(prompt.startsWith('Release Roll'))task='release';
    if(prompt.startsWith('Roll now!'))task='roll';
    if(prompt.startsWith('Brake 1/3'))task='left';
    if(prompt.startsWith('Brake 2/3'))task='right';
    if(prompt.startsWith('Hold RIGHT'))task='steer';
    if(task && task!==last)commands.push({task,when:now+delay()});
    last=task;
    if(release && now>=release)keys.jump=false;
    if(commands.length && commands[0].when<=now){
      const {task}=commands.shift();
      if(task==='jump'){
        keys.jump=true;release=now+8;
        if(steering)keys.right=false;
      }
      if(task==='release')keys.roll=false;
      if(task==='roll')keys.roll=true;
      if(task==='left'){keys.left=true;keys.right=false;}
      if(task==='right'){keys.left=false;keys.right=true;}
      if(task==='steer'){keys.roll=false;keys.right=steering=true;}
    }
    return keys;
  };
}
function follow(R,index,delay,wait=0,hunt=false){
  const s=R.start(index);
  for(let j=0;j<wait;j++)R.step(s,{});
  return play(R,s,delay,hunt);
}
function play(R,s,delay,hunt){
  const input=player(delay,hunt);
  for(let j=0;j<1800&&!s.done&&!s.falls;j++)R.step(s,input(R.signal(s),j));
  return s;
}
function boiler(R){
  // Rates 1.6 and 1.9 rad/s complete 16 and 19 strokes in 20π seconds.
  // Share the idle lead-in, then give each input sequence its own state.
  let seed=8751;
  const vary=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return 12+Math.floor(19*seed/2**32);
  };
  for(const [first,last] of [[0,31],[32,55]])for(const hunt of [false,true]){
    const idle=R.start(18);
    let tick=0,attempts=0;
    for(let phase=0;phase<128;phase++){
      const start=Math.floor(20*Math.PI*phase/(128*R.dt));
      while(tick<start){R.step(idle,{});tick++;}
      for(let delay=first;delay<=last;delay++){
        const s=play(R,structuredClone(idle),delay>=31?vary:()=>delay,hunt);
        assert.ok(s.done && !s.falls && R.points(s)===1000 && (s.tickets===7)===hunt,
          JSON.stringify({hunt,phase,delay,toy:s.toy,tickets:s.tickets,falls:s.falls}));
        attempts++;
      }
    }
    console.log('Boiler backdraft',hunt?'aerial':'ordinary',attempts,'full scores, correct stamps');
  }
}
function variable(R){
  let seed=4177;
  console.log('range_ms    route    finish    full_score    stamped    attempts');
  for(const [min,max,hunt] of [[16,24,false],[12,30,false],[16,24,true],[12,30,true]]){
    const delay=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return min+Math.floor((max-min+1)*seed/2**32);
    };
    let finish=0,perfect=0,stamped=0;
    const n=32*R.tracks.length;
    for(let i=0;i<R.tracks.length;i++)for(let k=0;k<32;k++){
      const s=follow(R,i,delay,k*23,hunt);
      if(s.done)finish++;
      if(R.points(s)===1000)perfect++;
      if(s.done && s.tickets===7)stamped++;
    }
    console.log([min,max].map(t=>Math.round(1000*t*R.dt)).join('–'),hunt?'aerial':'ordinary',finish,perfect,stamped,n);
    assert.equal(perfect,n);
    assert.equal(stamped,hunt?n:0);
  }
}
if(require.main===module){
  const R=game(),stages=R.tracks.map((_,i)=>i);
  if(process.argv.includes('--boiler'))return boiler(R);
  if(process.argv.includes('--vary'))return variable(R);
  const all=process.argv.includes('--phases'),hunt=process.argv.includes('--bonus');
  const phases=all?Array.from({length:16},(_,i)=>23*i):[0];
  console.log('delay_ms    '+(hunt?'full_score_and_stamp':'full_score')+'    finish    attempts');
  for(const ticks of (all?[0,6,12,16,20,24,28,30,32,34,36]:Array.from({length:22},(_,i)=>i*2))){
    const misses=[],late=[],stamps=[];
    for(const wait of phases)for(const index of stages){
      const s=follow(R,index,()=>ticks,wait,hunt);
      if(!s.done)misses.push(index+1);
      if(s.tickets===7)stamps.push(index+1);
      if(R.points(s)!==1000||hunt&&s.tickets!==7)late.push(index+1);
    }
    const n=stages.length*phases.length;
    console.log(Math.round(1000*ticks*R.dt),n-late.length,n-misses.length,n,
      misses.length?'missed stages '+[...new Set(misses)].join(','):'',
      hunt&&late.length?'missed mastery '+[...new Set(late)].join(','):'');
    // Check the standard tour as well as the edges where timing can fail.
    if(ticks<=30){
      assert.deepEqual(misses,[]);
      assert.equal(stamps.length,hunt?n:0);
      assert.deepEqual(late,[]);
    }
  }
}
module.exports={game,player,follow};
