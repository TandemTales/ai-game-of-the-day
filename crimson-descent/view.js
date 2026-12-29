// The flight computer and the WebGL camera share the same world coordinates.
// If WebGL or a model request fails, the prerendered figures remain playable.
const stills = {};
for (const id of ['lander','saucer','crew']) {
  const img = new Image();
  img.src='assets/'+id+'.webp';
  stills[id]=img;
}

const flashes=[];
function burst(x,y,tint) {
  flashes.push({x,y,tint,start:animationTime});
}

function glow(x,y,r,tint,c=ctx) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,tint+'b2');
  g.addColorStop(1,tint+'00');
  c.fillStyle=g;
  c.fillRect(x-r,y-r,r*2,r*2);
}

function jet(x,y,angle,h,now){
  const ctx=jets;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.translate(0,h*.447);
  ctx.globalCompositeOperation='screen';
  const length=h*(.38+.04*Math.sin(now*37)+.03*Math.sin(now*64));
  glow(0,h*.08,h*.26,'#ff6a19',ctx);
  const flame=ctx.createLinearGradient(0,0,0,length);
  flame.addColorStop(0,'#8dfbff');
  flame.addColorStop(.21,'#ffffda');
  flame.addColorStop(.48,'#ffa635');
  flame.addColorStop(1,'#ff462000');
  ctx.fillStyle=flame;
  for(const width of [.117,.075]){
    ctx.beginPath();
    ctx.globalAlpha=width<.1?.62:.84;
    ctx.moveTo(-h*width,0);
    ctx.quadraticCurveTo(-h*width,length*.46,0,length);
    ctx.quadraticCurveTo(h*width,length*.46,h*width,0);
    ctx.fill();
  }
  for(let i=0;i<11;i++){
    const a=(i*.317+now*1.76)%1;
    ctx.globalAlpha=1-a;
    ctx.fillStyle='#ffbb52';
    ctx.fillRect(Math.sin(i*2.83)*(.06+a*.13)*h,(a*.65+.02)*h,h*.008,h*.024);
  }
  ctx.restore();
}

function visible(x,y,r=48) {
  return x>=camera.x-r && x<camera.x+camera.width+r &&
    y>=camera.y-r && y<camera.y+camera.height+r;
}

function drawStill(id,x,y,height,angle=0) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const img=stills[id];
  if(img.complete && img.naturalWidth){
    const h=height*(id==='saucer'?1.35:1.10);
    const w=h*img.width/img.height;
    ctx.drawImage(img,-w/2,-h/2,w,h);
  } else {
    ctx.fillStyle={lander:'#ffac41',crew:'#fff6d9',saucer:'#ff805a'}[id];
    ctx.beginPath();ctx.ellipse(0,0,height*(id==='saucer'?.58:.29),height*.46,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#097b94';ctx.beginPath();ctx.arc(0,-height*.2,height*.16,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

function flatTerrain(){
  const x0=Math.max(0,Math.floor(camera.x/TILE_SIZE)),y0=Math.max(0,Math.floor(camera.y/TILE_SIZE));
  for(let j=y0;j<Math.min(GRID_SIZE,y0+Math.ceil(camera.height/TILE_SIZE)+2);j++){
    for(let i=x0;i<Math.min(GRID_SIZE,x0+Math.ceil(camera.width/TILE_SIZE)+2);i++){
      const t=sampleTile(i,j),x=i*TILE_SIZE,y=j*TILE_SIZE;
      if(t!==TILES.WALL && t!==TILES.PAD)continue;
      const top=t===TILES.PAD || sampleTile(i,j-1)!==TILES.WALL;
      ctx.fillStyle=t===TILES.PAD?'#125578':'#392333';ctx.fillRect(x,y,32.4,32.4);
      ctx.fillStyle=t===TILES.PAD?'#66faff':top?'#ed8054':'#704041';
      ctx.fillRect(x,y,32,top?4:1);
      ctx.fillStyle=t===TILES.PAD?'#54f7fc':'#84403b';
      ctx.beginPath();ctx.moveTo(x+1,y+5);ctx.lineTo(x+30,y+5);
      ctx.lineTo(x+19,y+13);ctx.lineTo(x+1,y+22);ctx.fill();
      ctx.fillStyle='#582f3a';ctx.fillRect(x+22,y+15,7,13);
    }
  }
  if(weaponLocation && !weapon.hasGun){
    const {x,y}=weaponLocation;
    ctx.fillStyle='#dca5ff';ctx.fillRect(x-14,y-7,28,8);ctx.fillRect(x-9,y,8,9);
  }
  for (const h of hostages) if(!h.rescued && visible(h.x,h.y)) drawStill('crew',h.x,h.y,29);
  for(const e of enemies) if(visible(e.x,e.y)) drawStill('saucer',e.x,e.y,25);
  drawStill('lander',lander.x,lander.y,32,lander.rotation);
}

function label(x,y,text,tint){
  ctx.save();
  const size=Math.max(9,12*camera.width/stage.clientWidth);
  ctx.font='800 '+size+'px Outfit, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(text).width+size;
  x=clamp(x,camera.x+w*.5+3,camera.x+camera.width-w*.5-3);
  ctx.fillStyle='#160e29e6';ctx.beginPath();
  ctx.roundRect(x-w/2,y-size*.75,w,size*1.5,size*.4);ctx.fill();
  ctx.fillStyle=tint;ctx.fillText(text,x,y+.5);ctx.restore();
}

function objectives(t) {
  let target=null,nearest=Infinity;
  const done=areAllHostagesRescued();
  for(const h of hostages){
    if(h.rescued) continue;
    const d=Math.hypot(h.x-lander.x,h.y-lander.y);
    if(d<nearest) {nearest=d;target=h;}
    if (visible(h.x,h.y)){
      const y=h.y-25+Math.sin(t*4)*2;
      glow(h.x,y,13,'#ffb31b');
      ctx.lineWidth=1.5;ctx.strokeStyle='#632538';ctx.fillStyle='#ffdf56';
      ctx.beginPath();ctx.moveTo(h.x-6,y-3);ctx.lineTo(h.x,y+3);
      ctx.lineTo(h.x+6,y-3);ctx.closePath();ctx.fill();ctx.stroke();
    }
  }
  if(done) target=exit;
  if(weaponLocation && !weapon.hasGun && visible(weaponLocation.x,weaponLocation.y,0)){
    const {x,y}=weaponLocation;
    glow(x,y,24,'#bf55ff');
    label(x,y-23,'BLASTER','#efbdff');
  }
  if(exit && visible(exit.x,exit.y,0)){
    const {x,y}=exit;
    ctx.save();
    ctx.strokeStyle=done?'#4ff9b7':'#a69bba';
    ctx.lineWidth=2.6;
    if(!done)ctx.setLineDash([3,4]);
    ctx.beginPath();ctx.arc(x,y,13+Math.sin(t*3)*1.2,0,Math.PI*2);ctx.stroke();
    ctx.restore();
    if(done)glow(x,y,20,'#5dffc9');
    label(x-8,y-25,done?'EXIT':'LOCKED',done?'#86ffd1':'#efe2ff');
  }
  if(target){
    const dx=target.x-lander.x,dy=target.y-lander.y;
    if(Math.hypot(dx,dy)>70 && !visible(target.x,target.y,-24)){
      const a=Math.atan2(dy,dx);
      const x=lander.x+Math.cos(a)*43,y=lander.y+Math.sin(a)*43;
      ctx.save();ctx.translate(x,y);ctx.rotate(a);
      ctx.lineWidth=1.4;ctx.strokeStyle='#3d1431';ctx.fillStyle=done?'#55ffbd':'#ffe275';
      ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-6,7);ctx.lineTo(-3,0);ctx.lineTo(-6,-7);
      ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
  }
}

function drawMap(){
  const map=document.getElementById('map');
  const g=map.getContext('2d');
  document.getElementById('sector').textContent='Sector '+state.currentLevel;
  const w=WORLD_WIDTH/TILE_SIZE,h=WORLD_HEIGHT/TILE_SIZE;
  const cell=1024/(w+2);
  map.height=Math.ceil(cell*(h+2));
  g.translate(cell,cell);
  g.fillStyle='#120e20';g.fillRect(-cell,-cell,map.width,map.height);
  function dot(point,r,c,shape){
    const x=point.x*cell/TILE_SIZE,y=point.y*cell/TILE_SIZE;
    g.save();g.translate(x,y);g.fillStyle=c;g.beginPath();
    if(shape==='triangle'){
      g.rotate(lander.rotation);
      g.moveTo(0,-r);g.lineTo(-r*.86,r*.76);g.lineTo(r*.86,r*.76);g.closePath();
    }else if(shape==='diamond'){
      g.rotate(Math.PI/4);g.rect(-r*.75,-r*.75,r*1.5,r*1.5);
    }else g.arc(0,0,r,0,2*Math.PI);
    g.fill();g.restore();
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const tile=sampleTile(i,j);
    if(tile===TILES.WALL||tile===TILES.PAD){
      g.fillStyle=tile===TILES.WALL?'#86414a':'#66faff';
      g.fillRect(i*cell,j*cell,cell+.5,cell+.5);
    }
  }
  const radius=Math.max(6,cell*.43);
  for(const point of hostages)if(!point.rescued)dot(point,radius,'#ffd262');
  for(const point of enemies)dot(point,radius*.66,'#ff405d');
  if(!weapon.hasGun && weaponLocation)dot(weaponLocation,radius,'#e49bff','diamond');
  if(exit){dot(exit,radius*1.35,'#6bffbd');dot(exit,radius*.6,'#150f22');}
  dot(lander,radius*1.45,'#fff','triangle');
}

function draw(){
  const t=animationTime;
  const {width:w,height:h}=camera;
  ctx.clearRect(0,0,w,h);
  jets.clearRect(0,0,w,h);
  const intro=state.phase==='intro' || (state.phase==='loading' && startScreen.classList.contains('show'));
  const portrait=w/h<.9;
  if(intro){
    const size=portrait?Math.min(h*.32,w*.65):Math.min(h*.6,w*.34);
    const x=w*(portrait?.5:.717),y=h*(portrait?.264:.478)+size*.025*Math.sin(t*2);
    const angle=.15+.056*Math.sin(t*1.37);
    const figures=[
      {id:'lander',x,y,h:size,angle,yaw:Math.sin(t*.75)*.47-.17},
      {id:'saucer',x:x+size*(portrait?.48:.52),y:y-size*.213,h:size*.206,angle:-.14,yaw:.36},
      {id:'crew',x:x-size*.49,y:y+size*.225,h:size*.246,angle:-.39,yaw:.3}
    ];
    if(window.descentView) window.descentView(t,figures,true);
    else for(const fig of figures) drawStill(fig.id,fig.x,fig.y,fig.h,fig.angle);
    jet(x,y,angle,size,t);
    return;
  }
  if(!ready)return;
  stage.style.setProperty('--sky-x', (4-8*lander.x/WORLD_WIDTH)+'%');
  stage.style.setProperty('--sky-y', (3-6*lander.y/WORLD_HEIGHT)+'%');
  const figures=[{id:'lander',x:lander.x,y:lander.y,h:32,angle:lander.rotation,yaw:Math.sin(lander.rotation)*.56}];
  for(const o of hostages)if(!o.rescued && visible(o.x,o.y))figures.push(
    {id:'crew',x:o.x,y:o.y,h:30,angle:0,yaw:.38*Math.sin(t+o.x)});
  for(const o of enemies)if(visible(o.x,o.y))figures.push(
    {id:'saucer',x:o.x,y:o.y,h:25,angle:.072*Math.sin(t*3+o.x),yaw:-.42});
  if(window.descentView)window.descentView(t,figures,false);
  ctx.save();
  ctx.translate(-camera.x,-camera.y);
  if(!window.descentView)flatTerrain();
  if(lander.thrusting)jet(lander.x-camera.x,lander.y-camera.y,lander.rotation,32,t);
  objectives(t);
  for(const shots of [enemyProjectiles,projectiles]){
    const tint=shots===projectiles?'#7efffc':'#ff3d30';
    for(const shot of shots){
      if(!visible(shot.x,shot.y))continue;
      const norm=Math.hypot(shot.vx,shot.vy)||1;
      const {x,y}=shot;
      glow(x,y,15,tint);
      ctx.save();
      ctx.lineWidth=5;ctx.lineCap='round';ctx.strokeStyle=tint;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-12*shot.vx/norm,y-12*shot.vy/norm);ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle='#fff0bb';ctx.stroke();ctx.restore();
    }
  }
  for(let i=flashes.length-1;i>=0;i--){
    const f=flashes[i],age=(t-f.start)*2;
    if(age>=1){flashes.splice(i,1);continue;}
    ctx.save();ctx.globalAlpha=1-age;ctx.fillStyle=f.tint;
    glow(f.x,f.y,16+age*34,f.tint);
    for(let j=0;j<18;j++){
      const a=j*2.4,d=(24+(j%5)*4)*age;
      ctx.fillRect(f.x+d*Math.cos(a),f.y+d*Math.sin(a)+age*age*10,2.4,2.4);
    }
    ctx.restore();
  }
  ctx.restore();
}
