(function(TL){
  'use strict';
  const A=TL.Art,L=TL.Logic;
  const {W,H,index}=L,{sin,cos,PI}=Math,{TAU,mod}=A;
  const charts=new WeakMap();
  const rand=i=>mod(Math.sin(137.183*i)*46123.71,1);
  const clamp=v=>Math.min(1,Math.max(0,v));
  function dot(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
  }
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function ring(c,x,y,r,tone,w=.05,arc=1){
    c.strokeStyle=tone;c.lineWidth=w;c.beginPath();
    c.arc(x,y,r,-PI/2,TAU*arc-PI/2);c.stroke();
  }
  function sparkle(c,x,y,r,tone){
    c.fillStyle=tone;c.beginPath();
    c.moveTo(x,y-r);c.lineTo(x+.17*r,y-.21*r);c.lineTo(x+r*.71,y);
    c.lineTo(x+.17*r,y+r*.21);c.lineTo(x,y+r);c.lineTo(x-.17*r,y+r*.21);
    c.lineTo(x-r*.71,y);c.lineTo(x-.17*r,y-.21*r);c.fill();
  }
  function stripe(c,x,y,x1,y1,tone,w=.055){
    c.strokeStyle=tone;c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
  }
  // Bake the relief, waves at the edges and grid only after a capture or
  // resize. Coordinates here and in the simulation denote whole cells.
  function sea(c,s,water,lagoon){
    const tint=['#095375','#035349','#183977','#181d4b','#164a77'][s.stage];
    c.fillStyle=tint;c.fillRect(0,0,W,H);
    if(water)c.drawImage(water,0,0,W,H);
    const gradient=c.createLinearGradient(W/2,0,W/2,H);
    gradient.addColorStop(0,'#0009140d');gradient.addColorStop(.6,'#00112d21');gradient.addColorStop(1,'#010e2d2e');
    c.fillStyle=gradient;c.fillRect(0,0,W,H);
    const safe=new Path2D(),edge=new Path2D(),tips=[];
    for(let y=0;y<H;y++){
      let start=-1;
      for(let x=0;x<W;x++){
        const k=index(x,y);
        if(s.cells[k]){
          if(start<0)start=x;
          if(x>0&&!s.cells[k-1]){edge.moveTo(x,y);edge.lineTo(x,y+1);tips.push([x,y,0,1])}
          if(x<W-1&&!s.cells[k+1]){edge.moveTo(x+1,y);edge.lineTo(x+1,y+1);tips.push([x+1,y,0,1])}
          if(y>0&&!s.cells[k-W]){edge.moveTo(x,y);edge.lineTo(x+1,y);tips.push([x,y,1,0])}
          if(y<H-1&&!s.cells[k+W]){edge.moveTo(x,y+1);edge.lineTo(x+1,y+1);tips.push([x,y+1,1,0])}
        }else if(start>=0){safe.rect(start,y,x-start,1);start=-1}
      }
      if(start>=0)safe.rect(start,y,W-start,1);
    }
    c.lineCap=c.lineJoin='round';
    for(const [ink,width] of [['#0010294a',.76],['#06203ec4',.442],['#083444',.229]]){
      c.strokeStyle=ink;c.lineWidth=width;c.stroke(edge);
    }
    c.save();c.clip(safe);
    if(lagoon)c.drawImage(lagoon,0,0,W,H);
    else{c.fillStyle='#4cd4ce';c.fillRect(0,0,W,H)}
    c.fillStyle=['#6cefd855','#feda723f','#bbedff8e','#98acf57d','#d4fb9942'][s.stage];
    c.fillRect(0,0,W,H);
    // Touches of chart engraving on a secured area. Never place a marker
    // over a live hazard or beneath the actual line the player is laying.
    for(let y=3;y<H-2;y+=5)for(let x=4;x<W-2;x+=6){
      const k=index(x,y);
      if(!s.cells[k]||!s.cells[k-1]||!s.cells[k+1]||!s.cells[k-W]||!s.cells[k+W])continue;
      const u=x+.5,v=y+.5;
      ring(c,u,v,.46,'#04606e4b',.041);
      for(let n=0;n<8;n++){
        const a=n*PI/4,r=n%2?.36:.62;
        stripe(c,u+cos(a)*.18,v+sin(a)*.18,u+cos(a)*r,v+sin(a)*r,'#07446a47',.032);
      }
      sparkle(c,u,v,.36,'#ffeeabcc');
    }
    c.restore();
    c.lineWidth=.16;c.strokeStyle='#d3f8e1';c.stroke(edge);
    c.lineWidth=.069;c.strokeStyle='#fff6c9';c.stroke(edge);
    for(let i=0;i<tips.length;i++){
      const [x,y,du,dv]=tips[i];
      for(let j=0;j<9;j++){
        const d=rand(i*22+j),f=(rand(i*23+j+2)-.5)*.25;
        dot(c,x+d*du+f*dv,y+d*dv+f*du,.031+rand(i*19+j)*.044,'#ffffeddb');
      }
    }
    c.lineCap='butt';
    const thin=Math.max(.018,18/c.canvas.width);
    for(let i=1;i<W;i++)stripe(c,i,0,i,H,i%4?'#d0fffe21':'#d0fffe33',thin);
    for(let i=1;i<H;i++)stripe(c,0,i,W,i,i%4?'#d0fffe21':'#d0fffe33',thin);
    for(let i=2;i<W;i+=2)for(let j=2;j<H;j+=2){
      const r=i%4===0&&j%4===0?.079:.033;
      dot(c,i,j,r,'#e1f8ff57');
    }
    c.strokeStyle='#3d5d637d';c.lineWidth=.12;c.strokeRect(.01,.01,W-.02,H-.02);
    for(let i=0;i<W;i++)for(const y of [0,H]){
      stripe(c,i+.5,y,i+.5,y+(y?-1:1)*(i%4?.16:.29),'#1644559e',.052);
    }
    for(let j=0;j<H;j++)for(const x of [0,W]){
      stripe(c,x,j+.5,x+(x?-1:1)*(j%4?.16:.29),j+.5,'#1644559e',.052);
    }
  }
  function base(canvas,s){
    let v=charts.get(canvas);
    if(!v||v.cells!==s.cells){
      v={cells:s.cells,image:v?.image||document.createElement('canvas'),direction:PI/2,prior:s.player,
        since:-99,events:[],puffs:[],stamp:-1,serial:s.serial,saved:[]};
      charts.set(canvas,v);
    }
    const water=A.image(A.water[s.stage]),lagoon=A.image('lagoon');
    if(v.ratio!==s.ratio||v.width!==canvas.width||v.height!==canvas.height||v.water!==water||v.lagoon!==lagoon){
      v.width=v.image.width=canvas.width;
      v.height=v.image.height=canvas.height;
      const c=v.image.getContext('2d');
      c.scale(v.width/W,v.height/H);
      sea(c,s,water,lagoon);
      v.ratio=s.ratio;v.water=water;v.lagoon=lagoon;
    }
    return v;
  }
  function glints(c,t){
    for(let i=1;i<175;i++){
      const x=rand(32*i)*W+.15*sin(t*.87+i*11),y=rand(53*i)*H+.08*cos(t*1.13+i*28);
      const q=sin(i*27+t*(.95+.97*rand(i)));
      if(q<.34)continue;
      c.globalAlpha=clamp((q-.34)*1.04);
      stripe(c,x,y,x+q*(.02+.217*rand(i+11)),y-.035,'#c9ffff',.031);
      if(i%7===0&&q>.69)sparkle(c,x,y,.43*(q-.688),'#fffcdc');
    }
    c.globalAlpha=1;
    // Two shoals swim on different arcs under the transparent grid.
    for(let j=0;j<2;j++){
      const d=j*2-1;
      for(let i=0;i<11;i++){
        const q=t*1.41+i*.291;
        const x=mod(t*.614+d*i*.154+rand(i+9)*1.67,46)-5;
        const y=(j?17:6)+cos(t*.23+j+rand(i)*.19)*3.2+cos(i)*.49+sin(q)*.16;
        stripe(c,j?x:W-x,y,(j?x:W-x)+d*.162,y+.054*cos(q),'#b0ebf553',.048);
      }
    }
  }
  function marker(c,x,y,t,spent=false,phaseShift=0){
    c.save();c.translate(x,y);
    if(spent){
      dot(c,0,0,.281,'#0a6070d5');sparkle(c,0,0,.226,'#fff4ad');
    }else{
      const phase=.5+.5*sin((t+phaseShift)*3.71);
      glow(c,0,0,1.094,'#ffb01485');
      ring(c,0,.067,.649+.047*phase,'#fff3a1bb',.048);
      dot(c,0,.08,.54,'#1e3047b4');
      const driver=A.draw(c,'bell','deck',t,0,-.093+.055*phase,1.08);
      if(!driver){
        dot(c,0,0,.43,'#fcae26');sparkle(c,0,0,.37,'#fffbca');
      }
      sparkle(c,.025,-.531+.04*phase,.103+.21*phase,'#fffbc3');
      if(phase>.65)sparkle(c,.35,-.38,(phase-.62)*.49,'#ffee7c');
    }
    c.restore();
  }
  function storm(c,x,y,e,t,frozen,drift=1){
    const swirl=A.image('squall'),held=frozen>0,q=held?0:t;
    c.save();c.translate(x,y);
    const angle=Math.atan2(e.vy,e.vx);
    if(!held){
      c.save();c.rotate(angle);
      for(let i=1;i<5;i++){
        const k=mod(q*1.81+i*.25,1);
        lineTail(c,-.54-k*.63,.11*sin(q*4+i),1-k);
      }
      // A small chevron shows heading independently of the spiral.
      c.fillStyle='#fff5c2';c.beginPath();c.moveTo(1.14,0);c.lineTo(.88,.17);
      c.lineTo(.936,0);c.lineTo(.88,-.17);c.fill();
      c.restore();
    }
    glow(c,0,0,1.41,held?'#41f7ffad':'#ff4a32e8');
    dot(c,0,0,.73,held?'#6b367b':'#e9262f');
    c.save();c.rotate(q*2.42+drift);
    if(swirl)c.drawImage(swirl,-.876,-.876,1.752,1.752);
    else{
      for(let i=0;i<4;i++){
        c.rotate(PI/2);c.lineWidth=.13;c.strokeStyle='#ffbea3';
        c.beginPath();c.arc(.087,.129,.514,-PI*.2,PI*.58);c.stroke();
      }
      dot(c,0,0,.16,'#540d20');
    }
    c.restore();
    if(held){
      dot(c,0,0,.81,'#3a9eff73');ring(c,0,0,.82,'#0f1c38',.12);
      ring(c,0,0,.82,'#8dfeff',.106,frozen/2.5);
      for(let i=0;i<6;i++){
        c.rotate(PI/3);stripe(c,0,0,0,.55,'#caffff',.065);
        stripe(c,0,.31,.13,.437,'#fff',.05);stripe(c,0,.31,-.13,.437,'#fff',.05);
      }
    }else ring(c,0,0,.8,'#ffe5cc9c',.036);
    c.restore();
  }
  function lineTail(c,x,y,a){
    c.globalAlpha=a;stripe(c,x,y,x-.33,y*.74,'#ff8d9966',.13);
    c.globalAlpha=1;
  }

  function cable(c,s,t){
    if(!s.trail.length)return;
    const ax=s.anchor.x+.5,ay=s.anchor.y+.5;
    c.lineCap=c.lineJoin='round';
    const line=new Path2D();
    line.moveTo(ax,ay);
    for(const p of s.trail)line.lineTo(p.x+.5,p.y+.5);
    c.strokeStyle='#00223dd3';c.lineWidth=.39;c.stroke(line);
    c.strokeStyle='#ff9418';c.lineWidth=.264;c.stroke(line);
    c.strokeStyle='#fff6aa';c.lineWidth=.133;c.stroke(line);
    c.setLineDash([.085,.23]);c.lineDashOffset=-mod(t*1.6,.315);
    c.lineWidth=.161;c.strokeStyle='#ffbc28';c.stroke(line);
    c.setLineDash([]);
    dot(c,ax,ay,.315,'#214559');dot(c,ax,ay,.24,'#ffb811');dot(c,ax,ay,.134,'#fffadd');
  }
  function vessel(c,x,y,angle,t,blink,launch=0){
    const scale=c.canvas.width>=648?2.11:c.canvas.width<80?2.85:2.54;
    c.save();c.translate(x,y);c.rotate(angle);
    if(blink>0)c.globalAlpha=.56+.44*Math.abs(cos(t*18));
    if(launch>0){
      ring(c,0,0,.71+launch*.63,'#fffccb96',.065);
      glow(c,0,0,1.1,'#fff38685');
    }
    // The crosshairs mark the boat's one playable grid square, even when
    // the bow extends into the neighbouring cell on a small phone.
    for(let k=0;k<4;k++){
      c.rotate(PI*.5);
      stripe(c,.48,.455,.26,.455,'#08294c',.167);
      stripe(c,.455,.48,.455,.26,'#08294c',.167);
      stripe(c,.48,.455,.26,.455,'#fff7c2',.095);
      stripe(c,.455,.48,.455,.26,'#fff7c2',.095);
    }
    c.fillStyle='#03274399';c.beginPath();c.ellipse(.042,.094,.46,scale*.43,0,0,TAU);c.fill();
    const driver=A.draw(c,'gannet','deck',t,0,0,scale);
    if(!driver){
      c.fillStyle='#df3126';c.strokeStyle='#fff3b1';c.lineWidth=.09;
      c.beginPath();c.moveTo(0,-.72);c.lineTo(-.29,-.21);c.lineTo(-.26,.52);
      c.lineTo(.26,.52);c.lineTo(.29,-.21);c.closePath();c.fill();c.stroke();
      dot(c,0,-.04,.18,'#d1fcff');
    }
    c.restore();
    return driver;
  }
  function effects(s,v,t){
    const old=v.prior,p=s.player;
    let moved=old.x!==p.x||old.y!==p.y;
    if(v.serial!==s.serial){
      v.serial=s.serial;
      const fault=(s.event==='hit'||s.event==='reel')&&s.fault;
      const point=fault||old;
      v.events.push({type:s.event,time:t,x:point.x+.5,y:point.y+.5,line:fault?.line});
      if(s.event==='hit'||s.event==='reel'){
        moved=false;
      }
      for(let i=0;i<s.buoys.length;i++){
        const b=s.buoys[i];
        if(b.saved&&!v.saved[i]){
          v.saved[i]=true;
          v.events.push({type:'buoy',time:t,x:b.x+.5,y:b.y+.5});
        }
      }
    }
    if(moved){
      v.direction=Math.atan2(p.x-old.x,old.y-p.y);
      v.since=t;v.puffs.push({x:old.x+.5,y:old.y+.5,t});
    }
    v.prior=p;
    v.puffs=v.puffs.filter(u=>t-u.t<.45);
    v.events=v.events.filter(e=>t-e.time<1.06);
  }
  function events(c,v,t){
    for(const e of v.events){
      const f=t-e.time;
      if(e.type==='pulse'){
        c.globalAlpha=clamp(1-f*1.66);
        ring(c,e.x,e.y,.67+f*56,'#daffff',.25);
      }else if(e.type==='hit'||e.type==='reel'){
        if(e.line&&f<.46){
          // Only the broken cable turns red. Stop at the old anchor so that
          // a new launch is never coloured as part of a previous collision.
          c.globalAlpha=(1-clamp(f/.46))*.85;
          c.beginPath();
          for(const p of e.line)c.lineTo(p.x+.5,p.y+.5);
          c.strokeStyle='#6b183b';c.lineWidth=.27;c.stroke();
          c.setLineDash([.23,.15]);
          c.lineDashOffset=2*f;c.strokeStyle='#ff876e';c.lineWidth=.16;c.stroke();
          c.setLineDash([]);
        }
        c.globalAlpha=1-clamp(1.42*f);
        ring(c,e.x,e.y,.19+f*2.46,'#ffc095',.115);
        for(const [tone,size] of [['#741935',.257],['#fffbce',.116]]){
          for(const d of [-1,1])stripe(c,e.x-.31,e.y-d*.31,e.x+.31,e.y+d*.31,tone,size);
        }
        for(let i=0;i<14;i++){
          const a=i*TAU/14,k=(1+rand(i))*2*f;
          stripe(c,e.x+k*cos(a),e.y+k*sin(a),e.x+(k+.24)*cos(a),e.y+(k+.24)*sin(a),'#ff635d',.118);
        }
      }else if(e.type==='buoy'){
        c.globalAlpha=clamp((1-f)*2);
        for(let i=0;i<9;i++){
          const a=i*TAU/9,k=(1.36+rand(i))*f;
          sparkle(c,e.x+k*cos(a),e.y+k*sin(a),.235*clamp(1-f),'#fffaac');
        }
        c.font='900 .68px Outfit, sans-serif';c.lineWidth=.125;
        c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff3a7';c.strokeStyle='#063c4c';
        c.strokeText('+250',e.x,e.y-f*1.08);c.fillText('+250',e.x,e.y-f*1.08);
      }
      c.globalAlpha=1;
    }
  }
  function draw(canvas,s,t){
    const c=canvas.getContext('2d'),v=base(canvas,s);
    c.drawImage(v.image,0,0);
    c.save();c.scale(v.width/W,v.height/H);c.lineCap=c.lineJoin='round';
    const still=A.reduced.matches;
    effects(s,v,t);
    const clock=still?0:t;
    if(!still)glints(c,t);
    for(const b of s.buoys)marker(c,b.x+.5,b.y+.5,clock,b.saved,b.y*.119);
    if(!still)for(const p of v.puffs){
      const q=clamp((t-p.t)/.45);
      c.globalAlpha=.51*(1-q);
      ring(c,p.x,p.y,.14+q*.46,'#fffcef',.085);c.globalAlpha=1;
    }
    cable(c,s,clock);
    for(const [i,e] of s.enemies.entries())storm(c,e.x+.5,e.y+.5,e,clock,s.freeze,i);
    let surface=c,x=s.player.x+.5,y=s.player.y+.5;
    const pilot=canvas.parentElement?.querySelector('#pilot');
    if(pilot){
      // An overlay lets the mast, stern and bow overhang the bright rim.
      // Keep the crosshair centred on the playable square, including corners.
      const width=Math.round(canvas.width*4/W);
      if(pilot.width!==width)pilot.width=pilot.height=width;
      pilot.style.left=x*100/W+'%';pilot.style.top=y*100/H+'%';
      surface=pilot.getContext('2d');
      surface.setTransform(width/4,0,0,width/4,0,0);
      surface.lineCap='round';surface.clearRect(0,0,4,4);
      x=y=2;
      const signal=document.getElementById('signal');
      signal.hidden=v.since>=0||s.trail.length>0||s.over||s.clear;
    }
    const player=vessel(surface,x,y,v.direction,clock,s.invulnerable,
      !still&&v.since<0?.5+.5*sin(t*4):0);
    if(player&&canvas.dataset.driver!==player)canvas.dataset.driver=player;
    if(!still)events(c,v,t);
    c.restore();
  }

  function lesson(canvas,t){
    const c=canvas.getContext('2d'),step=A.reduced.matches?3.88:mod(t,5.42);
    const y=Math.min(8,Math.max(0,Math.floor((step-.7)*3.48)));
    const fixed=y===8;
    c.save();c.scale(canvas.width/14,canvas.height/9);
    c.lineJoin=c.lineCap='round';
    const water=A.image('deeps'),lagoon=A.image('lagoon');
    c.fillStyle='#056185';c.fillRect(0,0,14,9);
    if(water)c.drawImage(water,0,0,14,9);
    const x=fixed?9:1;
    c.save();c.beginPath();c.rect(0,0,14,9);c.rect(x,1,13-x,7);
    c.clip('evenodd');c.fillStyle='#70ded6';c.fillRect(0,0,14,9);
    if(lagoon)c.drawImage(lagoon,0,0,14,9);
    c.restore();c.lineWidth=.117;c.strokeStyle='#ffefc2';c.strokeRect(x,1,13-x,7);
    marker(c,4,4,t,fixed);
    if(y>0&&!fixed)cable(c,{anchor:{x:8,y:0},trail:[{x:8,y}]},t);
    storm(c,11,4.5+.91*sin(t*2),{vx:0,vy:cos(t*2)},t,0);
    c.save();c.translate(8.5,Math.max(.81,Math.min(8.19,y+.5)));c.scale(.75,.75);
    vessel(c,0,0,PI,t,0);c.restore();
    if(fixed){
      c.fillStyle='#082b45';c.font='900 1.13px Outfit, sans-serif';c.textAlign='center';
      c.fillText('66% safe',4.33,5.73);
    }
    c.restore();
  }
  TL.Render={draw,lesson};
})(window.TL);
