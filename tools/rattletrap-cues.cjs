// Repeatable response sweeps with the game's fixed-step solver and the same
// cue text shown under the playfield. This is a timing test, not human data.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
function game(){
  const window={};
  for(const file of ['tracks','logic','advice']){
    const source=fs.readFileSync(path.join(__dirname,'../rattletrap-express/assets/js',file+'.js'),'utf8');
    vm.runInNewContext(source,{window});
  }
  return window.RX;
}
function player(delay){
  let last,release=0,steering=false;
  const commands=[],keys={roll:true};
  return (signal,now)=>{
    const prompt=signal.text;
    let task;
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
function follow(R,index,delay,wait=0){
  const s=R.start(index),input=player(delay);
  for(let j=0;j<wait;j++)R.step(s,{});
  for(let j=0;j<1800&&!s.done&&!s.falls;j++)R.step(s,input(R.signal(s),j));
  return s;
}
if(require.main===module){
  const R=game(),stages=R.tracks.map((_,i)=>i);
  const all=process.argv.includes('--phases');
  const phases=all?Array.from({length:16},(_,i)=>23*i):[0];
  console.log('delay_ms    full_score    finish    attempts');
  for(const ticks of (all?[0,6,12,16,20,24,28,30,32,34,36]:Array.from({length:22},(_,i)=>i*2))){
    const misses=[],late=[];
    for(const wait of phases)for(const index of stages){
      const s=follow(R,index,()=>ticks,wait);
      if(!s.done)misses.push(index+1);
      if(R.points(s)!==1000)late.push(index+1);
    }
    const n=stages.length*phases.length;
    console.log(Math.round(1000*ticks*R.dt),n-late.length,n-misses.length,n,
      misses.length?'missed stages '+[...new Set(misses)].join(','):'');
    // Check the standard tour as well as the edges where timing can fail.
    if(ticks<=24)assert.deepEqual(misses,[]);
    if(!all && ticks<=30)assert.deepEqual(late,[]);
  }
}
module.exports={game,player,follow};
