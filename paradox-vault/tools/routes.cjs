// A route is a series of target coordinates and actions for an analog stick.
// The simulator uses the real fixed-step game loop. Never edit the grid,
// inventory, actors or signals to solve a room.
function drive(PV,route,log) {
  const {Game:G,Loop:clock,Input, FIXED_DT:dt} = PV;
  const w=G.world, p=w.player;
  let alarms=0,worst=0,frames=0;
  const coords=o=>[o.x.toFixed(2),o.y.toFixed(2)].join(',');
  function state(){
    return [w.vault.index+1,G.state.phase,'loop '+w.echoes.length,
      (w.tick*dt).toFixed(2)+'s',coords(p),'bag '+(p.carrying?.kind||'-'),
      'bank '+w.relics.filter(r=>r.banked).length,'locks '+w.doors.map(d=>d.open?1:0).join(''),
      'active '+Object.keys(w.signals).filter(k=>w.signals[k]).join(''),
      'alert '+w.alert.toFixed(2),'caught '+w.caught,
      ...w.mirrors.map(coords),...w.sentries.map(coords)].join(' | ');
  }
  function input(x=0,y=0,action=false,rewind=false){
    const stick=Input.stick;
    stick.active=true;stick.dx=x*stick.radius;stick.dy=y*stick.radius;
    Input.virtual('action',action);Input.virtual('rewind',rewind);
    Input.update();clock._update(dt);Input.lateUpdate();
    worst=Math.max(worst,w.alert);frames++;
    if(w.caught!==alarms) {
      alarms=w.caught;
      throw Error('Caught during '+JSON.stringify(current)+' after '+last+'\n'+state());
    }
  }
  let current,last;
  for(const step of route) {
    if(G.state.phase!=='playing')break;
    current=step;
    if(log)log(step,state());
    last=state();
    if(Array.isArray(step)){
      const [x,y,tolerance=.125]=step;
      let left=440;
      while(G.state.phase==='playing' && Math.hypot(x-p.x,y-p.y)>tolerance){
        if(!--left)throw Error('Blocked going to '+step+'\n'+state());
        const dx=x-p.x-p.vx*.066,dy=y-p.y-p.vy*.066;
        const mag=Math.max(.075,Math.hypot(dx,dy));
        input(dx/mag,dy/mag);
      }
    }else if(typeof step==='number'){
      for(let j=0;j<Math.round(step/dt)&&G.state.phase==='playing';j++)input();
    }else if(step==='rewind'||step==='link'){
      const action=step==='link';
      const before=w.echoes.length;
      const ticks=action?Math.ceil((w.terminals.find(a=>Math.hypot(a.x-p.x,a.y-p.y)<1.35).hold+.16)/dt):0;
      for(let j=0;j<ticks;j++)input(0,0,true);
      input(0,0,action,true);input();
      if(w.echoes.length!==before+1 || !w.echoes.at(-1).rec.hold)throw Error('No hold '+state());
    }else if(step==='open'){
      for(let i=0;i<750&&!w.doors.every(d=>d.open);i++)input();
      if(!w.doors.every(d=>d.open))throw Error('No gate '+state());
    }else if(typeof step==='string'&&step.startsWith('beam')){
      const [,index,margin]=step.split(' ');
      const l=w.lasers[Number(index)];
      const [on,off,offset]=l.blink;
      let left=600;
      while(left--){
        const phase=(l.time+offset)%(on+off);
        if(phase>on+.055 && phase<on+off-Number(margin))break;
        input();
      }
      if(left<0)throw Error('No opening '+step+' '+state());
    }
  }
  Input.stick.active=false;Input.stick.dx=Input.stick.dy=0;
  Input.virtual('action',false);Input.virtual('rewind',false);
  if(G.state.phase!=='clear')throw Error('Missed '+state());
  return {score:G.state.runScore,echoes:w.echoes.length,worst:+worst.toFixed(2),seconds:+(frames*dt).toFixed(2),desyncs:w.desyncs};
}
const solutions=[
  [[7.65,8.4],[7.5,5.5],[7.7,8.54],[13,9]],
  [[3.5,3.5],'rewind','open',[6,5.5],[8.9,5.5],[12,3.5],[9,5.5],[6,5.5],[2,9]],
  [[4,7.3],[3.5,2.5],'rewind',[14,7.4],[14.5,2.5],'rewind','open',[9,2],[9,8]],
  [[3.5,4.5],'beam 0 0.43',[7.5,4.5],'beam 1 0.43',[11.5,4.5],'beam 2 0.43',[14.5,4.5],'beam 3 0.43',[17.5,4],[16.45,4],'beam 3 0.48',[13.45,4],'beam 2 0.48',[9.45,4],'beam 1 0.48',[5.45,4],'beam 0 0.48',[2,3]],
  [[5.5,9.6],[2.5,3.5],'link',[13.5,9.6],[15.5,3.5],'link','open',[9.5,6.5],[9.5,10]],
  [[3.5,7.4],[3.5,4.5],[2,8],[3.5,4.5],[8,4.5],[15.5,3.5],[8,4.5],[4,4.5],[2,8]],
  [[5,8.5],[5,5.5],.22,[8.77,5.5],.22,'open',[8.5,6.6],[11,6.6],[11,5.5],[15.4,5.5],[16.5,6],[15.5,5.5],[13,5.5],[12,8.5],[2,9]],
  // The last three vaults combine the clock, earlier echoes and a patrol.
  [[6.5,8.56],'beam 0 0.42',[6.5,4.5],'rewind',
   [14.5,8.56],'beam 0 0.42',[14.5,4.5],'rewind',
   [6.5,8.56],'beam 0 0.42',[6.5,3.5],[6.5,6.77],'beam 0 0.93',[3.3,8.45],[2,6.45],[2,2],
   [3,6.6],'beam 0 0.52',[3,8.5],[14.5,8.5],'beam 0 0.45',[14.5,3.5],[14.5,6.72],'beam 0 0.58',[14.5,8.5],[3,8.5],'beam 0 0.52',[2,2],
   [10.5,1.55],[10.5,4],[10.5,1.5],[2,2]],
  [[8.5,7.4],'beam 1 0.43',[8.5,5.4],[2.5,3.5],'rewind',
   [11,7.6],2.1,[17,8],.2,'beam 1 0.53',[17.5,5.4],[18.5,3.5],'rewind',
   [5.5,8.5],[10,8.5],'open',[11.5,7.45],'beam 1 0.44',[11.5,3.5],[11.5,5.45],'beam 1 0.46',[11.5,7.5],[10,9]],
  [[4.69,8.53],.13,'beam 0 0.44',[4.5,4.5],'rewind',
   [16.3,8.57],.16,'beam 0 0.44',[16.5,5.5],[17.5,4.5],'rewind',[10.5,8.61],'link',
   [4.69,8.53],.13,'beam 0 0.44',[4.5,4.4],[5.5,3.5],[4.5,5],[4.5,6.5],'beam 0 0.48',[3,11],
   [16.3,8.57],.16,'beam 0 0.44',[16.5,5.5],[17.5,4.4],[16.5,3.5],[16.5,5.1],[16.5,6.5],'beam 0 0.48',[17.5,9.5],[3,11],
   [3,8.65],1,[11.55,9.55],.11,'beam 0 0.73',[11.5,4],[11.5,6.5],'beam 0 0.48',[11.5,9],[3,11]]
];
module.exports={drive,solutions};
