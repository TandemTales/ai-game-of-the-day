/* Turntide Links • the clubhouse and the first tee. */
(() => {
  'use strict';
  const {Stage}=window.TL;
  const $=id=>document.getElementById(id);
  const front=$('sound-view'),shell=document.querySelector('.shell');
  const gallery=$('gallery'),guide=$('guide');
  const model=$('model'),demo=$('demonstrate');
  const turn=$('rotate'),motion=$('motion'),actions=$('actions'),list=$('pieces');
  const tau=Math.PI*2;
  const pieces=[
    ['tilly','Tilly','Wave','The island champion. Compare the short putt, the lofted chip and the low swing that skips across the shallows.'],
    ['peregrine','Peregrine','Full steam','The little paddle steamer has a job again. Get her through three locks on the final green.'],
    ['post','Gull Post','Beacon','A brass lantern turns behind the glass. The lighthouse marks the first four holes.'],
    ['chapel','Bellhouse','Ring the bell','On the opening hole the bell rings when a putt meets the brass rail. Watch for the bell above the door.'],
    ['paddle','Tide paddle','Shift the tide','Roll through the centre of a striped paddle to work the locks. Flying high over it won’t turn it.'],
    ['pontoon','Pilot’s pontoon','Life rings','Carry your ball across the channel. Stop on the planks in the same shot that changes the tide.'],
    ['orchard','Orchard Steps','Wind vane','Follow the weather vane to the orchard. The apple harvest goes down to the lower pool by boat.'],
    ['lighter','Cider barge','Unload','A brass crane serves three crates of apples. On the sixth hole, float the barge up and chip aboard.'],
    ['mill','Tinwhistle Mill','Waterwheel','Look for the timber spokes. Bank your ball through the gap on the mill’s first hole.'],
    ['flats','Glassbird pavilion','Sea breeze','A tern keeps watch from the roof. A flock of them nests on the spit at Warden’s Raft.'],
    ['raft','Reed ferry','Pennant','Seven bundles of reeds, two striped lashings and an oar. Land on this raft to drift across the flats.'],
    ['buoy','Bell buoy','Ring at sea','The cross-current takes your ball to this bell. Its clapper swings inside a rocking brass cage.'],
    ['station','Harbour clock','Clockwork','The clock keeps time for both routes home. Lantern Dock is the shorter of the two.']
  ];
  const lessons=[
    'A putt rolls along the ground. Use the dashed line to set direction and bank off a rail.',
    'A chip clears gaps. The ring shows first contact. The ball keeps rolling, so leave room or add backspin when available.',
    'The skip club arrives at Glassbird Flats. Bounce once on shallow water. Check both landing marks before you swing.'
  ];
  const tillyActions=['At ease','Wave','Celebrate','Putt','Chip','Skip'];
  const turnCount=id=>id==='tilly'||id==='peregrine'?36:24;
  const wrap=(i,n)=>(i%n+n)%n;
  function actionShot(id,index,time){
    if(id==='tilly')return Stage.source(id,'run',index?
      32+(index-1)*24+(time*12)%24 : (time*8)%32);
    const speed=id==='peregrine'?12:6;
    return Stage.source(id,'run',time*speed);
  }
  function surface(canvas,cap=1550) {
    const rect=canvas.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return;
    const ratio=Math.min(devicePixelRatio||1,2.5,cap/Math.max(rect.width,rect.height));
    const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingQuality='high';
    return {ctx,w,h};
  }
  function shadow(ctx,x,y,w,h,colour='#130e03b0'){
    ctx.save();ctx.translate(x,y);ctx.scale(w,h);
    const ink=ctx.createRadialGradient(0,0,0,0,0,1);
    ink.addColorStop(0,colour);ink.addColorStop(.38,colour);ink.addColorStop(1,colour.slice(0,7)+'00');
    ctx.fillStyle=ink;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function mark(ctx,value){
    if(value&&value!==ctx.canvas.dataset.driver)ctx.canvas.dataset.driver=value;
  }

  function shine(ctx,x,y,r){
    ctx.save();ctx.translate(x,y);ctx.scale(r,r);
    shadow(ctx,0,0,1.8,1.8,'#fff5b53a');
    ctx.fillStyle='#fffce9';
    ctx.beginPath();ctx.moveTo(-1,0);
    for(let j=0;j<4;j++){
      ctx.quadraticCurveTo(-.11,-.11,0,-1);
      ctx.rotate(Math.PI/2);
    }
    ctx.fill();ctx.restore();
  }

  // In the title panorama the steamer runs in the open channel. Deck,
  // wheel and cabin lights share the same 24 fps clock as the clubhouse.
  function greeting(time) {
    const calm=Stage.motion.matches;
    const phase=calm?0:(time+2.72)%10;
    const wave=phase>=4&&phase<6;
    const local=phase<6?phase:phase-6;
    const pose=actionShot('tilly',wave?1:0,wave?local-4:local);
    const ship=actionShot('peregrine',0,time);
    const field=surface($('sea'),1670);
    if(!field)return;
    const {ctx,w,h}=field;
    ctx.clearRect(0,0,w,h);
    const portrait=w/h<=1.1;
    for(let i=0;i<26;i++){
      const x=((i*17)%31)/31*.36+.015;
      const y=portrait?.456+(i*13%17)/17*.137:.557+(i*13%17)/17*.19;
      const f=Math.sin(time*1.98+i*2.7);
      if(f<.28)continue;
      shine(ctx,x*w,y*h,f*f*h*(.0022+(i%7)*.0011));
    }
    const trip=surface($('steamer'),976);
    if(trip){
      const {ctx,w,h}=trip,tide=time*1.8;
      ctx.clearRect(0,0,w,h);
      const width=Math.min(w*.96,h*1.78);
      const height=width*ship.h/ship.w;
      const x=w*(.5+.046*Math.sin(time*.45)), y=h*.491+height*.018*Math.sin(tide);
      const line=y+height*.344;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(.017*Math.sin(tide-.8));
      shadow(ctx,0,line-y,width*.47,h*.079,'#004345a8');
      for(let i=0;i<41;i++){
        const u=(i*.614+time*.36)%1;
        const px=width*(.35-u*.82),py=line-y+h*(.018*Math.sin(u*4+i)+.016);
        ctx.fillStyle=i%2?'#bbffe98f':'#f9ffffce';
        ctx.beginPath();ctx.ellipse(px,py,1+u*.042*w,.45+h*.0041,.037*Math.sin(i+tide),0,tau);ctx.fill();
      }
      ctx.beginPath();ctx.rect(-w,-h,w*2,h+line-y+2);ctx.clip();
      const driver=Stage.paint(ctx,ship,0,0,width,height)||
        Stage.paint(ctx,Stage.source('peregrine','hero'),0,0,width,height);
      mark(ctx,driver);
      ctx.restore();
      for(let i=0;i<18;i++){
        const u=(time*.77+i/18)%1;
        ctx.fillStyle=i%3?'#dcfff0ba':'#fffceee3';
        ctx.beginPath();
        ctx.ellipse(x-width*(u*.51-.085),line+Math.sin(i+tide)*h*.015,width*(.004+u*.023),h*.0054,.034*Math.sin(i),0,tau);
        ctx.fill();
      }
      for(let i=0;i<6;i++){
        const u=(time*.43+i/6)%1;
        ctx.globalAlpha=.81*(1-u);
        shadow(ctx,x-width*(.071+u*.26),y-height*(.188+u*.256),width*(.03+u*.094),height*(.03+u*.122),'#fffdf6aa');
      }
      ctx.globalAlpha=1;
    }
    const perch=surface($('tilly'));
    if(!perch)return;
    const {ctx:pen,w:wide,h:tall}=perch;
    pen.clearRect(0,0,wide,tall);
    const frame=Math.min(tall*.989,wide*1.257);
    const base=tall*.938;
    const px=wide*.49,py=base-frame*.442;
    shadow(pen,px+frame*.047,base,frame*.333,frame*.05,'#385415c2');
    shadow(pen,px-.015*frame,base,frame*.184,frame*.028,'#30250ca6');
    const actor=Stage.paint(pen,pose,px,py,frame*.8,frame)||
      Stage.paint(pen,Stage.source('tilly','hero'),px,py+frame*29/627,frame*552/627*.7,frame*552/627);
    mark(pen,actor);
  }
  let sceneTime=0,activityTime=0,example=0,index=0;
  let showing='action',playing=true,angle=0,grip;
  function showShot(ctx,shot,time,x,y,span) {
    const t=(time*12)%24;
    // The same contact point as the iron in links.py. Travel begins
    // when the face crosses the equator of the ball on frame 225/281/337.
    const d=211.4-21,theta=-.58,dx=30-36;
    const right=dx*Math.cos(theta)-d*Math.sin(theta);
    const depth=dx*Math.sin(theta)+d*Math.cos(theta);
    const down=257*Math.cos(.084)+depth*Math.sin(.084);
    const startX=x+span*right/627, startY=y+span*down/627;
    const u=Math.max(t-8,0)/12;
    let lift=0;
    if(shot===1)lift=.37*u*(1-u*.5);
    if(shot===2){
      const hop=(u%.43)/.43;
      lift=.218*hop*(1-hop);
    }
    if(u>.95)return;
    const r=span*17/627;
    const px=startX+u*.58*span;
    const py=startY-span*lift+u*.032*span;
    ctx.save();ctx.globalAlpha=Math.min(1,5*(.95-u));
    shadow(ctx,px,startY+r+u*.032*span,r*1.66,r*.54);
    const ball=ctx.createRadialGradient(px-r*.36,py-r*.42,.4,px,py,r*1.05);
    ball.addColorStop(0,'#fffffe');ball.addColorStop(.56,'#fff9e4');ball.addColorStop(1,'#b19872');
    ctx.fillStyle=ball;ctx.beginPath();ctx.arc(px,py,r,0,tau);ctx.fill();
    ctx.restore();
  }
  function counter(canvas,id,shot,swing,time){
    const field=surface(canvas,1650);
    if(!field)return;
    const {ctx,w,h}=field;
    const spun=shot.key.endsWith('turn');
    const flight=swing!==undefined;
    const bird=id==='tilly',boat=id==='peregrine';
    const foot={lighter:.173,pontoon:.157,raft:.109,peregrine:.365,paddle:.418}[id]??.433;
    const low=foot<.3;
    const widthLimit=w*(bird?.97:boat?.946:low?1.018:.871);
    const heightLimit=h*(bird?(spun?.863:.946):boat?.975:low?1.29:.867);
    const height=Math.min(heightLimit,widthLimit*shot.h/shot.w);
    const width=height*shot.w/shot.h;
    const base=h*(canvas===demo?.886:.818);
    const x=w*.5+(flight?width*.023:0);
    const y=base-foot*height;
    const side=spun?Math.abs(Math.cos(shot.angle)):1;
    const radius=bird?.31:boat?.24+.22*(spun?1-side:1):low?.25+side*.21:({post:.24,station:.27}[id]||.35);
    ctx.clearRect(0,0,w,h);
    shadow(ctx,w*.5,base-h*.014,width*(radius+.081),h*(low?.072:.059),'#411702b2');
    shadow(ctx,w*.5,base-h*.015,width*radius,h*.041,'#260800d3');
    const driver=Stage.paint(ctx,shot,x,y,width,height);
    mark(ctx,driver);
    if(driver&&flight)showShot(ctx,swing,time,x,y,height);
  }
  function drawRoom(){
    if(guide.open){
      const t=Stage.motion.matches?0:activityTime;
      counter(demo,'tilly',actionShot('tilly',example+3,t),example,t);
    }else{
      const id=pieces[index][0];
      const cue=Number(actions.value);
      const shot=showing==='turn'?Stage.source(id,'turn',angle*turnCount(id)/tau,angle):
        actionShot(id,cue,activityTime);
      const swing=id==='tilly'&&cue>=3&&showing!=='turn'?cue-3:undefined;
      counter(model,id,shot,swing,activityTime);
    }
  }
  const keepGame=['course','tillyclub','peregrinedeck','paddledeck','buoydeck',
    'pontoondeck','raftdeck','lighterdeck',...window.TL.Sound.landmarkNames.map(n=>n+'deck'),'chapeldeck'];
  const keepTitle=['tillyhero','peregrinehero','tillyrun0','tillyrun1','tillyrun2','tillyrun3','peregrinerun'];
  function prime(id,action) {
    // Warm the next sheets before the first frame boundary. Release other
    // action sheets when switching models on a phone.
    Stage.prune([...keepGame,...(front.hidden?[]:keepTitle),id+'turn',id+'run']);
    Stage.prepare(id);
    if(Stage.ready(id))return;
    const first=actionShot(id,action,0);
    Stage.image(first.key);
    if(id==='tilly'||id==='peregrine'){
      for(const t of [1.48,1.97,2.74])Stage.image(actionShot(id,action,t).key);
    }
  }
  let frame=0,previous;
  function tick(t) {
    frame=0;
    const active=guide.open||gallery.open;
    if(document.hidden||(!active&&front.hidden)){previous=undefined;return;}
    const dt=previous===undefined?0:Math.min(.094,Math.max(0,(t-previous)/1000));
    const move=gallery.open?playing:!Stage.motion.matches;
    const rate=Stage.live?30:18;
    if(previous===undefined||dt>=1/rate){
      previous=t;
      if(!active){
        if(move)sceneTime+=dt;
        greeting(sceneTime);
      }else{
        if(move&&showing==='turn'&&gallery.open)angle=wrap(angle+dt*.71,tau);
        else if(move)activityTime+=dt;
        drawRoom();
      }
    }
    if(move)frame=requestAnimationFrame(tick);
  }
  function wake(){
    previous=undefined;
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function sync(){
    turn.setAttribute('aria-pressed',String(showing==='turn'));
    motion.setAttribute('aria-pressed',String(playing));
    motion.querySelector('span').textContent=playing?'Pause':'Play';
    motion.querySelector('use').setAttribute('href',playing?'#icon-pause':'#icon-play');
    wake();
  }
  function perform(){
    showing='action';
    activityTime=0;
    playing=!Stage.motion.matches;
    prime(pieces[index][0],Number(actions.value));
    sync();
  }
  function choose(n) {
    index=wrap(n,pieces.length);
    const [id,name,event,note]=pieces[index];
    $('piece-count').textContent=(index+1)+' / '+pieces.length;
    list.value=id;
    model.dataset.name=id;
    model.dataset.driver='loading';
    $('description').textContent=note;
    actions.replaceChildren();
    const choices=id==='tilly'?tillyActions:[event];
    choices.forEach((name,j)=>actions.add(new Option(name,j)));
    actions.value=id==='tilly'?'1':'0';
    model.setAttribute('aria-label',name+'. Drag or use the left and right arrows to turn. Press Space for play or pause.');
    grip=undefined;
    angle=actionShot(id,0,0).angle;
    perform();
  }
  function changeLesson(i){
    for(const el of document.querySelectorAll('[data-demo]'))el.setAttribute('aria-pressed',String(i===Number(el.dataset.demo)));
    example=i;
    activityTime=0;
    $('lesson').textContent=lessons[i];
    prime('tilly',i+3);
    wake();
  }
  function connect({journal,startRound,busy,toggle}) {
    const session='turntide-links-round';
    const launch=$('play-tour');
    function picture(){
      const inProgress=journal.lie.strokes>0||journal.holeId>1||Object.keys(journal.cards).length;
      launch.querySelector('span').textContent=inProgress?
        'Continue · '+String(journal.holeId).padStart(2,'0'):'Play tour';
      const quiet=Stage.motion.matches;
      for(const id of ['tilly','peregrine']){
        Stage.image(id+'hero');
        Stage.prepare(id);
      }
      if(!quiet){
        prime('tilly',0);
        prime('peregrine',0);
        Stage.image('tillyrun2');Stage.image('tillyrun3');
      }
      wake();
    }
    function play(focus=true){
      try{sessionStorage.setItem(session,'1');}catch{}
      front.hidden=true;
      shell.hidden=false;
      Stage.prune(keepGame);
      startRound(focus);
      if(focus){
        const target=journal.lie.holed?$('advance'):$('chart');
        target.focus({preventScroll:true});
        window.scrollTo({top:0,behavior:'instant'});
      }
    }
    function mainMenu(){
      if(busy())return;
      try{sessionStorage.removeItem(session);}catch{}
      front.hidden=false;
      shell.hidden=true;
      picture();
      launch.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
    function showGuide(){
      if(busy())return;
      guide.showModal();
      guide.querySelector('article').scrollTop=0;
      changeLesson(0);
    }
    function visit(){
      if(busy())return;
      gallery.showModal();
      choose(index);
    }
    $('title-screen').onclick=mainMenu;
    launch.onclick=()=>play();
    $('title-sound').onclick=toggle;
    $('field-guide').onclick=$('open-guide').onclick=showGuide;
    $('collection').onclick=$('clubhouse').onclick=visit;
    $('my-card').onclick=()=>{
      $('book').open=true;
      $('book').scrollIntoView({block:'start',behavior:'instant'});
      $('hole-picker').focus({preventScroll:true});
    };
    for(const room of [gallery,guide]){
      room.querySelector('.dismiss').onclick=()=>room.close();
      room.addEventListener('click',event=>{
        if(event.target!==room)return;
        const box=room.getBoundingClientRect();
        const {clientX:x,clientY:y}=event;
        if(x<box.left||x>box.right||y<box.top||y>box.bottom)room.close();
      });
      room.addEventListener('close',()=>{
        grip=undefined;
        if(!front.hidden)picture();
        else Stage.prune(keepGame);
        window.dispatchEvent(new Event('turntide-paint'));
      });
    }
    for(const el of document.querySelectorAll('[data-demo]')){
      el.onclick=()=>changeLesson(Number(el.dataset.demo));
    }
    pieces.forEach(([id,label])=>list.add(new Option(label,id)));
    list.onchange=()=>choose(list.selectedIndex);
    $('previous-piece').onclick=()=>choose(index-1);
    $('next-piece').onclick=()=>choose(index+1);
    actions.onchange=perform;
    motion.onclick=()=>{playing=!playing;sync();};
    turn.onclick=()=>{
      if(showing==='turn')perform();
      else{
        showing='turn';playing=!Stage.motion.matches;
        sync();
      }
    };
    function inspect(a) {
      angle=wrap(a,tau);
      playing=false;
      showing='turn';
      sync();
    }
    model.onpointerdown=event=>{
      if(!event.isPrimary||event.button!==0)return;
      model.setPointerCapture(event.pointerId);
      grip={x:event.clientX,start:angle,span:Math.max(180,model.clientWidth*.91)};
      inspect(angle);
    };
    model.onpointermove=event=>{
      if(!grip||!model.hasPointerCapture(event.pointerId))return;
      inspect(grip.start-(event.clientX-grip.x)*tau/grip.span);
    };
    model.onlostpointercapture=()=>{grip=undefined;};
    model.onkeydown=event=>{
      if(event.key===' '){
        event.preventDefault();
        if(!event.repeat)motion.click();
      }else if(['ArrowLeft','ArrowRight'].includes(event.key)){
        event.preventDefault();
        inspect(angle+(event.key==='ArrowLeft'?-1:1)*tau/turnCount(list.value));
      }
    };
    document.addEventListener('keydown',event=>{
      if(event.defaultPrevented||event.repeat||event.altKey||event.ctrlKey||event.metaKey||
          gallery.open||guide.open)return;
      if(!front.hidden&&['Enter',' '].includes(event.key)&&event.target===document.body){
        event.preventDefault();play();
      }else if(front.hidden&&event.key==='Escape'&&!event.target.closest('input,select')){
        if($('book').open)$('book').open=false;
        else mainMenu();
      }
    });
    document.addEventListener('visibilitychange',wake);
    window.addEventListener('resize',wake);
    window.addEventListener('turntide-paint',wake);
    Stage.motion.addEventListener('change',()=>{
      if(gallery.open){playing=!Stage.motion.matches;sync();}
      else wake();
    });
    if(window.ResizeObserver){
      const watch=new ResizeObserver(wake);
      for(const c of [model,demo,$('tilly'),$('steamer')])watch.observe(c);
    }
    let restored=false;
    try{restored=sessionStorage.getItem(session)==='1';}catch{}
    if(restored)play(false);else picture();
  }
  window.TL.Clubhouse={connect};
})();
