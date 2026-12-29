(function(R){
  'use strict';
  const $=id=>document.getElementById(id),models=$('models'),canvas=$('turntable');
  const c=canvas.getContext('2d'),troupe=R.troupe;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const list=[...models.querySelectorAll('[data-actor]')],tau=2*Math.PI;
  const items={
    pip:['Pip the driver',[
      ['Wave',158,190,22],['Look around',1,49,24],['Run',50,66,24],['Jump',67,95,22],
      ['Brake',96,108,18],['Wall kick',109,125,16],['Catch a ticket',126,141,19],['Land',142,157,16]
    ]],
    roller:['Roll & dive',[['Close visor',1,90,25],['Roll',50,74,27],['Peek out',1,33,22]]],
    engine:['Rattletrap Express',[['Full steam',1,145,46],['Slow motion',1,145,9]]]
  };
  let name='pip',yaw=0,tilt=0,frame=1,elapsed=0,playing=false,turning=false,pose=false;
  let previous=0,clock=0,handle=0,pointer=null,dirty=true;
  function play(on){
    playing=on;
    $('perform').textContent=on?'Pause':'Play';
    if(on)pose=true;
    dirty=true;
  }
  function turn(by,dy=0){
    if(!troupe.ready(name)){troupe.release();play(false);pose=false;frame=1;}
    yaw+=by;
    tilt=Math.min(.39,Math.max(-.094,tilt+dy));
    turning=dirty=true;
  }
  function choose(key){
    troupe.release();
    name=key;
    frame=1;elapsed=0;pose=turning=false;
    const view=troupe.views[name].hero;
    yaw=view[3];tilt=view[4];
    canvas.setAttribute('aria-label',items[name][0]+'. Drag or press left and right to turn. Home resets the view.');
    $('exhibit').textContent=items[name][0];
    const select=$('action');
    select.replaceChildren();
    items[name][1].forEach(([label],i)=>select.add(new Option(label,String(i))));
    list.forEach(b=>b.setAttribute('aria-pressed',b.dataset.actor===name));
    troupe.warm(name);
    play(false);
  }
  function action(){troupe.release();elapsed=0;play(true);}
  $('action').onchange=action;
  $('perform').onclick=()=>play(!playing);
  list.forEach(b=>b.onclick=()=>choose(b.dataset.actor));
  $('turnLeft').onclick=()=>turn(-tau/12);
  $('turnRight').onclick=()=>turn(tau/12);
  models.addEventListener('keydown',e=>{
    if(e.target.tagName==='SELECT'||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();turn((e.key==='ArrowLeft'?-1:1)*tau/36);
    }else if(e.key==='Home'){e.preventDefault();choose(name);}
    else if(e.target===canvas&&[' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)play(!playing);}
  });
  canvas.onpointerdown=e=>{
    if(pointer||e.button!==0)return;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return;
    turn((pointer.x-e.clientX)*tau/canvas.clientWidth,(e.clientY-pointer.y)/canvas.clientHeight);
    pointer.x=e.clientX;pointer.y=e.clientY;
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
    if(pointer?.id===e.pointerId)pointer=null;
  };
  function vignette(x,y,w,h,color){
    c.save();c.translate(x,y);c.scale(w,h);
    const grad=c.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,color);grad.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
  function stage(w,h){
    const img=R.gallery.ready('roundhouse');
    c.fillStyle='#0b2736';c.fillRect(0,0,w,h);
    if(img)c.drawImage(img,0,0,w,h);
    if(reduced.matches)return;
    for(let j=0;j<40;j++){
      const q=j*87.19,k=(q*.75+.057*clock)%1;
      const x=(.117+.21*k+Math.sin(q)*.049+(j%2?.003:-.052))*w;
      const y=(.248+j*.0175+Math.sin(q+clock*.51)*.066)*h;
      c.globalAlpha=.65*Math.sin(k*Math.PI);
      c.fillStyle=j%3?'#fff2be':'#ffc16d';
      c.beginPath();c.arc(j%2?x:w-x,y,h*(.0009+.0019*k),0,tau);c.fill();
    }
    c.globalAlpha=1;
  }
  function picture(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width||!height)return;
    const k=Math.min(2.4,Math.max(1.24,devicePixelRatio),1760/width);
    const w=Math.round(width*k),h=Math.round(height*k);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    stage(w,h);
    const shop=troupe.ready(name);
    const motion=pose&&!shop;
    const view=pose?'full':turning?'turn':'hero';
    const cam=troupe.views[name][view];
    const angle=motion?(name==='pip'&&(frame<50||frame>=158)?.815:cam[3]):yaw;
    const car=name==='engine',curl=name==='roller';
    const actorWidth=car?Math.max(888,1276*Math.abs(Math.sin(angle))+351*Math.abs(Math.cos(angle))):
      curl?492:pose?722:649;
    const factor=car?Math.min(.615*h/573,w*.784/actorWidth):
      Math.min((pose&&!curl?.637:.686)*h/(curl?460:563),w*.79/actorWidth);
    const floor=h*.825,x=w*.5;
    const level=car?274:curl?228:277;
    const shadow=car?Math.max(187,537*Math.abs(Math.sin(angle))+146*Math.abs(Math.cos(angle))):curl?137:212;
    const pitch=motion?cam[4]:tilt;
    const y=floor-level*factor*Math.cos(pitch);
    const depth=car?Math.abs(Math.cos(angle)*Math.sin(pitch))*factor:0;
    c.save();
    c.translate(x,floor);
    if(car)c.rotate(Math.atan2(Math.cos(angle)*Math.sin(pitch),Math.abs(Math.sin(angle))+.23)*Math.sign(Math.sin(angle)));
    vignette(0,0,shadow*factor*1.39,factor*63+depth*190,'#260f0de3');
    vignette(0,0,shadow*factor,factor*24+depth*140,'#1d0905ff');
    c.restore();
    const shown=troupe.draw(c,name,view,frame,factor,x,y,angle,pitch,true)||
      troupe.draw(c,name,'hero',1,factor,x,y,undefined,undefined,true);
    if(!shown){
      c.fillStyle='#ffe5ac';c.font='bold '+h*.054+'px Georgia';c.textAlign='center';
      c.fillText('Opening the doors…',x,h*.54);
    }
    if(canvas.dataset.driver!==shown)canvas.dataset.driver=shown;
    if(canvas.dataset.actor!==name)canvas.dataset.actor=name;
    dirty=!shown||!R.gallery.ready('roundhouse')||(!shop&&!motion&&turning&&!R.gallery.ready(name+'turn'));
  }
  function loop(time){
    if(!models.open)return;
    handle=requestAnimationFrame(loop);
    const dt=previous?Math.max(0,Math.min(.09,(time-previous)/1000)):0;
    if(!dirty&&!pointer&&dt<1/32)return;
    if(reduced.matches&&!dirty&&!playing&&!pointer)return;
    clock+=dt;previous=time;
    if(playing){
      const [,lo,hi,rate]=items[name][1][Number($('action').value)];
      elapsed+=dt;
      frame=lo+(elapsed*rate)%(hi-lo);
    }
    picture();
  }
  function stop(){
    troupe.release();
    cancelAnimationFrame(handle);
    handle=previous=0;pointer=null;
  }
  window.addEventListener('resize',()=>{dirty=true;});
  models.addEventListener('close',()=>{if(!models.open)stop();});
  R.roundhouse=()=>{
    stop();
    choose(name);
    for(const b of list){
      const key=b.dataset.actor;
      const thumbnail=()=>{
        const node=b.querySelector('canvas'),ctx=node.getContext('2d'),img=R.gallery.ready(key+'hero');
        if(!img)return;
        ctx.clearRect(0,0,node.width,node.height);
        const k=Math.min(node.width/img.width,node.height/img.height);
        ctx.drawImage(img,(node.width-k*img.width)/2,(node.height-k*img.height)/2,img.width*k,img.height*k);
      };
      if(R.gallery.painting(b.querySelector('canvas'),[key+'hero'],thumbnail))thumbnail();
    }
    handle=requestAnimationFrame(loop);
  };
})(window.RX);
