(function(R){
  'use strict';
  // Camera dimensions and timeline ranges match the Cycles sheets from
  // railway_cells.py. One scale stays with the actor through pose changes.
  const views={
    pip:{full:[632,584,944,1.13,.085],starts:[1,26,50,67,96,109,126,142,158],motion:[256,240,944,1.42,.014],turn:[384,324,856,0,.1],hero:[980,850,788,.96,.14],last:190,cols:16},
    roller:{full:[448,448,580,.84,.056],starts:[1,50],motion:[192,192,548,.967,.044],turn:[336,336,574,0,.1],hero:[800,800,534,.76,.049],last:90,cols:10},
    engine:{full:[768,480,1340,1.123,.154],starts:[1],motion:[468,220,1368,Math.PI/2,.002],turn:[492,292,1444,0,.115],hero:[1170,740,1296,.929,.189],last:145,cols:6}
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const preference=new URLSearchParams(location.search).get('actor');
  const mod=(a,n)=>((a%n)+n)%n;
  const TAU=Math.PI*2;
  const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
  const pending=new Set();
  let live=null,slow=0,filmOnly=false;

  function warm(name){
    pending.add(name);
    live?.prepare(name);
    R.gallery.ready(name+'motion');
  }
  function enter(index){
    warm('pip');warm('roller');
    if(index===16||index===19)warm('engine');
  }
  async function start(){
    // The portable document has no preload tag and embeds the pose sheets.
    // Opening index.html from disk also keeps all requests on disk.
    if(!document.getElementById('departure')||location.protocol==='file:'||preference==='film'||
        !window.HTMLScriptElement.supports?.('importmap'))return;
    const forced=preference==='mesh';
    if(!forced&&navigator.connection?.saveData)return;
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:!forced});
    if(!gl)return;
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    if(!forced&&info&&/swiftshader|llvmpipe|software|warp/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))){
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    const {booth}=await import('./mechanism.js');
    live=booth(canvas,gl,()=>{live=null;});
    for(const name of pending)live.prepare(name);
  }
  // Keep large meshes and Three off the critical path to the first jump.
  if(window.requestIdleCallback)requestIdleCallback(()=>start().catch(()=>{}),{timeout:650});
  else setTimeout(()=>start().catch(()=>{}),120);

  // These larger sheets belong only to a single inspection. A change of
  // action or leaving the Roundhouse releases the decoded frames.
  const studies=new Set();
  function release(){
    for(const key of studies)R.gallery.drop(key);
    studies.clear();
  }
  function film(c,name,view,frame,yaw,x,y,w,h){
    const config=views[name],spec=config[view];
    let key=name+view,col=0,row=0,offset=0;
    const n=mod(Math.round(frame)-1,name==='engine'?36:config.last);
    if(view==='full'){
      let first=1;
      for(const start of config.starts)if(start<=n+1)first=start;
      key+=first;
      studies.add(key);
      offset=n+1-first;
    }else if(view==='motion'){
      col=n%config.cols;
      row=Math.floor(n/config.cols);
    }else if(view==='turn'){
      const n=mod(Math.round(yaw*36/TAU),36);
      col=n%6;row=Math.floor(n/6);
    }
    const img=R.gallery.ready(key);
    if(!img)return false;
    if(view==='full'){
      const columns=img.width/spec[0];
      col=offset%columns;row=Math.floor(offset/columns);
    }
    c.drawImage(img,col*spec[0],row*spec[1],spec[0],spec[1],x,y,w,h);
    return true;
  }
  function draw(c,name,view,frame,scale,x,y,yaw,e,large=false){
    const config=views[name],spec=config[view];
    const span=spec[2],w=scale*span,h=w*spec[1]/spec[0];
    const angle=yaw??spec[3],tilt=e??spec[4];
    const dx=x-w/2,dy=y-h/2;
    frame=clamp(frame,1,config.last);
    if(live&&(large||!filmOnly)){
      const before=performance.now();
      try{
        // Allow room for a raised hand, a sideways scarf or a long
        // coupling even at oblique camera angles.
        const a=large?scale*(name==='engine'?1472:name==='roller'?594:1000):w;
        const b=large?a*(name==='engine'?.69:1):h;
        if(live.draw(c,name,frame,angle,tilt,a/scale,x-a/2,y-b/2,a,b,large)){
          if(large&&studies.size)release();
          if(!large&&preference!=='mesh'){
            slow=Math.max(0,slow+(performance.now()-before>14?1:-.23));
            if(slow>5)filmOnly=true;
          }
          return 'mesh';
        }
      }catch{live=null;}
    }
    if(film(c,name,view,frame,angle,dx,dy,w,h))return 'film';
    if(view==='full'){
      // Keep the playback clock running while the study streams in.
      const [fw,fh,width]=config.motion;
      const a=width*scale,b=a*fh/fw;
      if(film(c,name,'motion',frame,angle,x-a/2,y-b/2,a,b))return 'film';
    }
    return '';
  }

  function scarf(c,clock,speed){
    const reach=59+clamp(speed/23,0,29);
    for(let layer=1;layer>=0;layer--){
      const lane=layer*7-11,points=[];
      const length=reach-11*layer;
      for(let j=0;j<=22;j++){
        const f=j/22,bend=Math.sin(f*7-clock*22+layer*1.5)*f;
        points.push([-14-(length-14)*f,lane-4*Math.sin(Math.PI*f)+6*bend+5*f*layer,7-layer-3*f*f]);
      }
      const g=c.createLinearGradient(-20,-18,-length,4);
      g.addColorStop(0,layer?'#7d061a':'#9d1226');
      g.addColorStop(.55,layer?'#bb1022':'#f42528');
      g.addColorStop(1,layer?'#901221':'#c31320');
      c.fillStyle=g;c.strokeStyle='#6b1422';c.lineWidth=1.33;
      c.beginPath();for(const [x,y,r] of points)c.lineTo(x,y-r);
      const [x,y]=points[22];c.lineTo(x+3.2,y);
      for(let j=22;j>=0;j--){const [x,y,r]=points[j];c.lineTo(x,y+r);}
      c.closePath();c.fill();c.stroke();
      c.beginPath();c.strokeStyle=layer?'#ed4633':'#ff9664';c.lineWidth=1.47;
      for(const [x,y,r] of points)c.lineTo(x,y-r+1.47);
      c.stroke();
    }
  }
  function makePilot(){
    let actor,previous=0,ground=true,collect=-10,land=-10;
    let locked=false,phase=0,turns=0,prior=0,run=0;
    function mark(kind,clock){
      if(kind==='ticket'||kind==='wing')collect=clock;
    }
    function roll(s,t,dt){
      const angle=s.angle*s.face;
      const fast=s.dive||Math.abs(s.vx)>504;
      if(reduced.matches)return s.dive?49:1;
      if(s.dive&&!locked){locked=true;phase=1;turns=angle/TAU;}
      if(fast&&!locked){locked=true;phase=0;turns=0;}
      if(!locked)return phase>0?90-16*(phase=Math.max(0,phase-dt*7)):1+mod(24*t,32);
      if(phase<1){
        phase=Math.min(1,phase+dt*7.9);
        return 34+phase*15;
      }
      const old=turns;
      turns+=(s.angle-prior)*s.face/TAU;
      if(!fast&&(Math.abs(s.vx)<100||Math.floor(old)!==Math.floor(turns))){
        locked=false;
        return 74;
      }
      return 50+24*mod(turns,1);
    }
    function ride(c,s,t,size,slope,stretch){
      const speed=Math.abs(s.vx),air=s.ground===-1,wall=s.braced||s.stuck;
      if(s!==actor||s.time<previous){
        actor=s;previous=s.time;ground=!air;land=-10;collect=-10;
        locked=false;phase=turns=run=0;prior=s.angle;
      }
      const dt=clamp(s.time-previous,0,.09);
      previous=s.time;
      const still=reduced.matches;
      if(still)t=0;
      if(!ground&&!air)land=t;
      ground=!air;
      const sphere=!wall&&(s.dive||(s.rolling&&(!air||s.inverted||s.windLift)));
      if(!sphere){phase=turns=0;locked=false;}
      let name='pip',frame=1,scale=.141,dx=0,dy=-277.25*scale;
      c.save();
      c.translate(s.x,s.y);
      c.scale((wall?1:s.face)*size,(s.inverted?-1:1)*size);
      if(!air)c.rotate(Math.atan(slope)*s.face);
      if(wall){
        frame=109+mod(t*24,16);
        scale=.131;
        // The paw stays 275 units ahead of the rig on all 17 keys.
        // Teal bumpers stand proud of the wall. Honey coats its edge.
        dx=(s.stuck?3:30)/size-275*scale;
        dy=-402*scale;
      }else if(sphere){
        name='roller';
        frame=roll(s,t,dt);
        scale=.147;
        c.translate(0,-228*scale*stretch);
        dy=0;
        if(s.dive)c.rotate(.88);
        else if(s.windLift)c.rotate(-.71);
        c.scale(1/stretch,stretch);
      }else if(air){
        const arc=clamp((s.vy+840)/1720);
        const grab=t-collect;
        frame=!still&&grab>=0&&grab<.31?126+15*grab/.31:67+arc*28;
        c.translate(0,-34*stretch);
        if(!still)c.rotate(clamp(s.vy*.00026,-.192,.244));
        c.scale(1/stretch,stretch);
        dy=0;
      }else if(!still&&speed>318){
        frame=96+mod(t*28,12);
      }else if(!still&&speed>22){
        run+=speed*dt/128;
        frame=50+16*mod(run,1);
      }else if(!still){
        const k=mod(t,11);
        frame=t-land<.4?142+15*(t-land)/.4:k>8.8&&k<10.4?158+(k-8.8)*20:1+mod(t*24,48);
      }
      prior=s.angle;
      if(sphere&&(R.gallery.ready('rollermotion')||live?.has('roller')))scarf(c,t,speed);
      // A short, soft edge separates the actual silhouette (including the
      // waving scarf and whiskers) from bright clouds and detailed gantries.
      const pixels=c.canvas.height/540;
      c.save();
      c.shadowOffsetY=2.8*pixels;
      c.shadowBlur=5.4*pixels;
      c.shadowColor=s.index>=12?'#0b1430d4':'#35122ac9';
      const method=draw(c,name,'motion',frame,scale,dx,dy);
      c.restore();
      if(method){
        const data=c.canvas.dataset;
        if(data.driver!==method)data.driver=method;
        if(data.actor!==name)data.actor=name;
        if(s.stuck){
          c.fillStyle='#ffb908a0';
          c.beginPath();c.ellipse(0,dy+4,3.6,12,0,0,TAU);c.fill();
          c.fillStyle='#fff4ae';c.beginPath();c.ellipse(-.88,dy-1,1.21,4.2,0,0,TAU);c.fill();
        }
        if(sphere&&speed>182&&!still){
          const m=clamp(speed/460);
          c.lineWidth=1.74;
          for(let i=0;i<3;i++){
            const a=s.angle*s.face+TAU*i/3;
            c.beginPath();c.strokeStyle=i?'#ffcf8699':'#fffcccce';
            c.arc(0,0,34+i*1.26,a-m*(.77-i*.16),a);c.stroke();
          }
        }
      }
      c.restore();
      return !!method;
    }
    return {mark,ride};
  }
  function engine(c,travel,x,floor,width){
    const f=1+mod(reduced.matches?0:travel*36/TAU,144);
    const k=width/1275;
    return draw(c,'engine','motion',f,k,x+642*k,floor-274*k);
  }
  R.troupe={makePilot,engine,views,draw,enter,warm,release,ready:name=>live?.has(name)||false};
})(window.RX);
