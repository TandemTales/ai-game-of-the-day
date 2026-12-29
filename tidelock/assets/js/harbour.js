(function(TL){
  'use strict';
  const A=TL.Art;
  const {TAU,mod}=A;
  const {sin,cos}=Math;
  const byId=id=>document.getElementById(id);
  const sea=byId('harbour'),yard=byId('workshop'),model=byId('model');
  const plate=document.createElement('canvas');
  const upright=matchMedia('(max-aspect-ratio:11/10)');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rand=i=>mod(Math.sin(i*72.173)*47499.91,1);
  function line(c,x,y,x1,y1,color,w=1){
    c.strokeStyle=color;c.lineWidth=w;
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
  }
  function oval(c,x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
  }
  function shine(c,x,y,r,rgb,a){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+rgb+','+a+')');g.addColorStop(1,'rgba('+rgb+',0)');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  // Camera-space projections of the near edge at the waterline and the far
  // end of the transom. Interpolate within each station, in drawing units.
  const keel=[[-641,106],[-435,130],[-386,145],[-282,166],[-153,189],[-39,208],
    [51,221],[145,227],[200,228],[258,226],[330,220],[421,216]];
  function height(x,t){
    for(let i=1;i<keel.length;i++){
      const [u,v]=keel[i-1],[r,h]=keel[i];
      if(x<=r)return v+(h-v)*(x-u)/(r-u)+sin(t*5+x*.042)*3.25+sin(x*.139+t*6)*1.6;
    }
    return 216;
  }
  function spray(c,t){
    const taper=x=>clamp((x+611)/213,0,1)*clamp((407-x)/82,0,1);
    const wave=x=>height(x,t)+1.8*sin(t*4.5+x*.19)+2.2*sin(8*t+x*.073);
    const wake=A.image('wake');
    if(wake){
      for(const [x,dy,w,h,a,k] of [[-365,21,311,109,.197,1],[38,9,547,115,.164,.93],
          [359,1,532,142,.041,1],[222,25,442,86,-.028,.65]]){
        c.save();c.translate(x+4*sin(t*5+x),height(x,t)+dy);
        c.rotate(a+.005*cos(t*4+x));c.scale(-1,1);c.globalAlpha=k;
        c.drawImage(wake,-1,-h*.566+sin(t*3+x)*2,w,h);c.restore();
      }
    }
    c.save();if(wake)c.globalAlpha=.3;
    for(const [color,d,size] of [['#20adbd90',14,15],['#70e8e7ba',6,11],['#e4fff9',0,2.8]]){
      c.beginPath();c.fillStyle=color;
      for(let x=-612;x<=406;x+=4)c.lineTo(x,wave(x)+(d-size)*taper(x));
      for(let x=406;x>=-612;x-=4)c.lineTo(x,wave(x)+(d+size*(.88+.31*cos(x*.064+t)))*taper(x));
      c.fill();
    }
    c.restore();
    for(let i=1;i<203;i++){
      const q=mod(rand(i)+t*(.13+.085*rand(i+400)),1),x=400-q*1064;
      const f=.25+Math.abs(2*q-1),k=rand(i+29);
      const y=wave(x)+(rand(i+300)-.13)*44*f+2*sin(6*q+5*t+i*11);
      const l=(2+24*k)*f;
      c.globalAlpha=(wake?.63:1)*taper(x)*(.23+rand(i+154)*.77);
      c.fillStyle=i%6===0?'#95ddef':'#fff9e4';
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+l*.62,y-3*k,x+2*l,y-2*k);
      c.quadraticCurveTo(x+l*1.24,y+3.8*f,x-3,y+1.6);c.fill();
    }
    for(const sign of [-1,1]){
      for(let i=1;i<=95;i++){
        const u=mod(rand(34*i)+t*(.86+rand(i)*.34),1);
        const q=4*u*(1-u),z=rand(i+300)**2;
        const x=(sign===1?310:-419)+sign*(11+u*(31+95*rand(i+206)));
        const y=height(x,t)-q*(6+45*z)+21*u+4*sin(t*11+i);
        const a=rand(11*i)+.2;
        c.globalAlpha=Math.min(1,q*1.56)*(.55+.4*a);
        line(c,x,y,x+sign*2.4*a,y+6*a*(2*u-1),i%4?'#fffcec':'#95e3ef',(.85+1.22*a)*(1.5-z));
      }
    }
    c.globalAlpha=1;
  }
  function foam(c,x,y,w,r,t){
    c.save();c.translate(x,y);c.scale(w/1004,w/1004);c.rotate(r);
    const shadow=c.createRadialGradient(0,0,1,0,0,470);
    shadow.addColorStop(0,'#011939cf');shadow.addColorStop(.82,'#03223892');shadow.addColorStop(1,'#09253600');
    c.save();c.translate(-64,194);c.rotate(.123);c.scale(1,.192);
    c.fillStyle=shadow;c.fillRect(-470,-470,940,940);c.restore();
    // Ghosting is strongest near the boot stripe, then dissolves into
    // offset slivers of moving water with increasing distance.
    const b=plate.height;
    for(let i=0;i<45;i++){
      const dy=i*3.16;
      const sh=(2+rand(241+i)*4.31)*b/627;
      c.globalAlpha=.5*(1-i/45)**1.62;
      c.drawImage(plate,0,b*(.812-i*.009),plate.width,sh,-492+17*sin(t*4+i*.52)+8*sin(i*38.2+t*3),215+dy,990,sh*689/b);
    }
    c.globalAlpha=1;
    const g=c.createLinearGradient(-623,0,423,0);
    g.addColorStop(0,'#6ee5cf00');g.addColorStop(.24,'#25e2d354');g.addColorStop(.77,'#4ec9f346');g.addColorStop(1,'#37f7ed00');
    c.fillStyle=g;c.globalAlpha=.44;
    c.beginPath();
    for(let a=-630;a<=407;a+=6)c.lineTo(a,height(a,t)+9*sin(a*.055+4*t)+13*sin(a*.018+t)+32);
    for(let a=407;a>=-630;a-=6)c.lineTo(a,height(a,t)-7);
    c.fill();c.globalAlpha=1;
    c.save();
    c.beginPath();c.moveTo(-540,-430);c.lineTo(533,-430);
    for(let a=533;a>=-540;a-=5)c.lineTo(a,height(a,t)+1);
    c.closePath();c.clip();
    c.drawImage(plate,-502,-313.75,1004,627.5);
    c.restore();
    c.lineCap='round';
    spray(c,t);
    c.restore();
  }
  function daylight(c,w,h,t){
    const size=Math.max(w/1672,h/941);
    const x=w*.82+(1472-1672*.82)*size,y=h*.43+(89-941*.43)*size;
    if(!upright.matches){
      shine(c,x,y,w*.062,'255,206,74',.45+.26*sin(t*2.3));
      const fax=sin(t*1.26);
      if(fax>0){
        c.save();c.translate(x,y);c.rotate(.058*sin(t*2.52));
        const g=c.createLinearGradient(-w*.35,0,0,0);
        g.addColorStop(0,'#ffdd7700');g.addColorStop(1,'#fff8b266');
        c.fillStyle=g;c.globalAlpha=fax*.85;c.beginPath();c.moveTo(0,-6);
        c.lineTo(-w*.35,-h*.092);c.lineTo(-w*.35,h*.092);c.lineTo(0,6);c.fill();c.restore();
      }
    }
    c.save();c.lineCap='round';
    for(let i=1;i<127;i++){
      const z=rand(i+101),x=(.28+.74*rand(5*i))*w+sin(t*1.63+i)*14;
      const y=h*(.54+.44*z)+h*.007*sin(i+t*1.3);
      c.globalAlpha=Math.max(0,sin(t*2.8+i*87))**3*(.41+.23*z);
      line(c,x,y,x+(.001+rand(i+231)*.016)*w,y-1.2,i%4?'#ffe29b':'#cfecff',.91+z*2.74);
    }
    c.restore();
  }
  function harbour(t){
    const c=A.fit(sea,Math.min(2,2340/innerWidth));
    const {width:w,height:h}=sea;
    const mobile=upright.matches;
    const span=mobile?Math.min(w*1.04,h*.679):Math.min(w*(innerWidth<=712?.556:.595),h*1.04);
    const x=mobile?w*.51:w*(innerWidth<=712?.757:.732),y=mobile?h*.58:h*.57;
    const angle=sin(t*1.58)*.019;
    const pw=clamp(Math.round(span/8)*8,392,1464),ph=pw*5/8;
    if(plate.width!==pw||plate.height!==ph){plate.width=pw;plate.height=ph}
    const ctx=plate.getContext('2d');
    ctx.clearRect(0,0,pw,ph);
    const driver=A.draw(ctx,'gannet','run',t,pw*.5,ph*.5,pw);
    c.clearRect(0,0,w,h);
    daylight(c,w,h,t);
    if(!driver)return;
    sea.dataset.driver=driver;
    const bob=span*.0064*sin(t*2.09);
    c.save();c.translate(x-span*.242,y-span*.11+bob);
    for(let i=0;i<8;i++){
      const u=mod(i*.125+t*.33,1),r=(.005+.031*u)*span;
      c.globalAlpha=.21*(1-u)**1.8;
      oval(c,-u*u*span*.24,-u*span*.147+span*.009*sin(u*13+i),r,r*.84,i%3?'#ffe4ba':'#ffefd8');
    }
    c.restore();
    foam(c,x,y+bob,span,angle,t);
  }

  let name='gannet',az=.987,tilt=.252,run=false,turned=false,drag=null,timer=0;
  function play(value){
    run=value;
    byId('perform').textContent=run?'Pause':'Play';
    if(run&&!A.ready(name))turned=false;
  }
  function choose(key){
    if(key!==name)A.drop(name);
    name=key;timer=0;drag=null;turned=false;
    const boat=key==='gannet';
    az=boat?.987:.328;tilt=boat?.252:.168;
    byId('modelName').textContent=boat?'Gannet':'Bell buoy';
    byId('modelText').textContent=boat?'Watch the winch, the mast and the searchlight. Drag to turn.':'The clapper swings inside the bell. Enclose a buoy for a pulse.';
    for(const btn of yard.querySelectorAll('[data-model]'))btn.setAttribute('aria-pressed',String(btn.dataset.model===key));
    A.prepare(name);
    play(!A.reduced.matches);
  }
  function turn(dy,dh=0){
    az+=dy;turned=true;
    if(A.ready(name))tilt=clamp(tilt+dh,-.53,1.51);
    else play(false);
  }
  function examine(dt){
    if(run)timer+=dt;
    const c=A.fit(model,2),w=model.width,h=model.height;
    c.clearRect(0,0,w,h);c.save();
    const x=w*.5,y=h*.5;
    const vessel=name==='gannet';
    const width=vessel?Math.min(w*.98,h*1.49):Math.min(w*.94,h*.642);
    shine(c,x,y,h*.66,'59,191,192',.32);
    c.translate(x,y);c.scale(1,.174);c.lineWidth=1.55;
    c.strokeStyle='#f4d39350';
    const r=Math.min(w*.46,h*.65);
    for(const k of [.92,1]){
      c.beginPath();c.arc(0,h*2,r*k,0,TAU);c.stroke();
    }
    for(let i=0;i<72;i++){
      const a=i*TAU/72+az;
      line(c,r*(i%6?.986:.92)*sin(a),h*2+r*(i%6?.986:.92)*cos(a),
        r*sin(a),h*2+r*cos(a),'#ffe7a966',i%6?2:5);
    }
    c.restore();
    const orbit=turned&&A.ready(name);
    const driver=A.draw(c,name,turned?'turn':'run',timer,x,y,width*(orbit&&vessel?.705:1),az,tilt);
    if(!driver){
      c.fillStyle='#daecca';c.font='18px Outfit';c.textAlign='center';c.fillText('Preparing model…',x,y);
      return;
    }
    model.dataset.driver=driver;
    model.dataset.actor=name;
  }
  function open(){
    choose('gannet');
    yard.showModal();model.focus({preventScroll:true});
  }
  byId('yard').onclick=open;
  yard.addEventListener('close',()=>{
    drag=null;play(false);A.drop('bell');
  });
  for(const btn of yard.querySelectorAll('[data-model]'))btn.onclick=()=>choose(btn.dataset.model);
  byId('port').onclick=()=>turn(-TAU/18);
  byId('starboard').onclick=()=>turn(TAU/18);
  byId('perform').onclick=()=>play(!run);
  model.onpointerdown=e=>{
    if(e.button!==0||drag)return;
    model.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  model.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    turn((drag.x-e.clientX)*.014,(e.clientY-drag.y)*.007);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  model.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null};
  yard.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
      turn((e.code==='ArrowLeft'?-1:1)*TAU/36);
      e.preventDefault();
    }else if(e.code==='Home'){e.preventDefault();choose(name)}
    else if(e.target===model&&e.code==='Space'){e.preventDefault();if(!e.repeat)play(!run)}
  };
  TL.Harbour={harbour,examine,open};
})(window.TL);
