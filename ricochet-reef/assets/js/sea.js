const Sea = (() => {
  const {W,H,R,PUFF} = Table;
  const tau=Math.PI*2;
  const canvas=document.querySelector('#table');
  const backdrop=document.querySelector('#water');
  const ctx=canvas.getContext('2d'), water=backdrop.getContext('2d');
  const atlas=new Image();
  atlas.src='assets/art/sprites.webp';
  // Source bounds, followed by the center of the collision shape in the sprite.
  const clips={
    hero:[8,72,408,314,.58,.53], puff:[425,43,403,354,.51,.5], fish:[873,68,367,310,.56,.52],
    spike:[21,444,373,360,.5,.5], star:[442,466,368,321,.5,.54], bomb:[890,420,341,395,.44,.63],
    pearl:[40,885,330,329,.5,.5], shell:[438,870,373,350,.5,.5], king:[835,839,402,390,.5,.51]
  };
  let tall=false, simple=false, w=W,h=H, lastWater=-1;
  let effects=[], trail=[], preview=[], lastAngle, lastState, lastShots, pulse=0;
  let homeBounds=null;
  const screen=(x,y)=>tall?[H-y,x]:[x,y];
  function fromClient(cx,cy) {
    const bounds=canvas.getBoundingClientRect();
    const u=(cx-bounds.left)/bounds.width*w, v=(cy-bounds.top)/bounds.height*h;
    return tall?[v,H-u]:[u,v];
  }
  function fit(c,logicalW,logicalH,scale) {
    const width=Math.round(logicalW*scale), height=Math.round(logicalH*scale);
    if (c.canvas.width!==width) c.canvas.width=width;
    if (c.canvas.height!==height) c.canvas.height=height;
    c.setTransform(width/logicalW,0,0,height/logicalH,0,0);
  }
  function resize() {
    tall=matchMedia('(max-aspect-ratio:1/1)').matches;
    w=tall?H:W;
    h=tall?W:H;
    fit(water,innerWidth,innerHeight,Math.min(devicePixelRatio,1.5,2100/innerWidth));
    if (canvas.clientWidth) fit(ctx,w,h,Math.min(2,Math.max(1,devicePixelRatio*canvas.clientWidth/w)));
    homeBounds=document.querySelector('h1').getBoundingClientRect();
    lastWater=-1;
  }
  function reset(reduce) {
    simple=reduce;
    effects=[];
    trail=[];
    lastState=null;
    pulse=0;
    resize();
  }
  function sprite(c,key,x,y,size,angle=0,flip=false) {
    if (!atlas.naturalWidth) return;
    const [a,b,width,height,u,v]=clips[key];
    const sh=size*height/width;
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    if (flip) c.scale(-1,1);
    c.drawImage(atlas,a,b,width,height,-size*u,-sh*v,size,sh);
    c.restore();
  }
  function circle(c,x,y,r,fill,stroke,line=1) {
    if (r<=0) return;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.lineWidth=line; c.strokeStyle=stroke; c.stroke(); }
  }
  function arc(c,x,y,r,start,end,color,width) {
    c.beginPath();
    c.arc(x,y,r,start,end);
    c.lineWidth=width;
    c.strokeStyle=color;
    c.lineCap='round';
    c.stroke();
  }
  function glow(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,color);
    g.addColorStop(1,color.slice(0,7)+'00');
    circle(c,x,y,r,g);
  }
  function glint(c,x,y,r,color='#fffde4') {
    c.beginPath();
    c.moveTo(x,y-r*1.5);
    for (const [a,b,f,g] of [[.08,-.1,1,0],[.08,.1,0,1.5],[-.08,.1,-1,0],[-.08,-.1,0,-1.5]])
      c.quadraticCurveTo(x+r*a,y+r*b,x+f*r,y+g*r);
    c.fillStyle=color;
    c.fill();
  }
  function bubble(c,x,y,r,t,fish=false) {
    const tint=c.createRadialGradient(x-r*.15,y-r*.2,r*.1,x,y,r);
    tint.addColorStop(0,'#5af0ff19');
    tint.addColorStop(.73,'#59e6ff36');
    tint.addColorStop(.95,'#98faff99');
    tint.addColorStop(1,'#e7fbffcc');
    const lw=Math.max(1,r*.055);
    circle(c,x,y,r,tint,'#bdfcff',lw);
    if (fish) sprite(c,'fish',x,y+1,r*1.48,.09*Math.sin(t*3+y),x>w*.55);
    arc(c,x,y,r*.84,3.62,4.46,'#ffffffed',lw*1.7);
    arc(c,x,y,r*.94,.46,1.5,'#ffb2f7d9',lw*1.6);
    arc(c,x,y,r*.94,4.87,5.8,'#ffdd88be',lw*1.24);
    circle(c,x-r*.68,y-r*.15,r*.075,'#fff');
  }
  function homeScene(t) {
    const c=water, vw=innerWidth,vh=innerHeight;
    const {left,top,right,width,height}=homeBounds;
    const scale=Math.min(vw/1350,vh/790,1.65);
    const phone=vw/vh<.85;
    const hero=phone? Math.min(vw*.34,vh*.18) : Math.min(scale*341, left*1.03);
    const x=phone?vw*.24:left*.51;
    const y=(phone?top-hero*.24:top+height*.72)+Math.sin(t*1.8)*hero*.025;
    c.save();
    c.translate(x,y);
    c.rotate(-.22);
    for (let i=0;i<3;i++) {
      c.beginPath();
      c.moveTo(-hero*.2,hero*(.03+i*.053));
      c.quadraticCurveTo(-hero*.6,hero*(.05+i*.055),-hero*1.4,hero*(1+i*.2));
      c.lineWidth=hero*[.11,.05,.02][i];
      c.strokeStyle=['#a0f8ff77','#fffde6df','#fffde6bd'][i];
      c.stroke();
    }
    c.restore();
    glow(c,x,y,hero*.65,'#9ef6ffee');
    sprite(c,'hero',x,y,hero,-.13+.06*Math.sin(t*1.7));
    const buddy=phone?hero*.29:hero*.31;
    const bx=phone?vw*.775:right+left*.48;
    const by=(phone?top-hero*.48:top+height*.44)+Math.sin(t*1.64+2)*buddy*.09;
    glow(c,bx,by,buddy*1.45,'#34edffbf');
    bubble(c,bx,by,buddy,t,true);
    glint(c,bx+buddy*.8,by-buddy*.6,buddy*(.1+.09*Math.cos(t*2.8)));
    if (!phone) {
      const oy=vh*.825+Math.cos(t*1.45)*8*scale;
      sprite(c,'king',vw*.813,oy,hero*.56,Math.sin(t)*.07+.12);
      sprite(c,'star',vw*.23,vh*.819+Math.sin(t)*7*scale,hero*.25,.25+.11*Math.sin(t));
      sprite(c,'pearl',vw*.755,vh*.683+Math.cos(t)*7*scale,hero*.105);
      sprite(c,'pearl',vw*.26,vh*.27+Math.sin(t)*7*scale,hero*.11);
    } else if (vh-top-height>315) {
      sprite(c,'king',vw*.84,vh*.895,hero*.78,.13+.08*Math.cos(t));
      sprite(c,'star',vw*.16,vh*.89,hero*.42,.4+.15*Math.sin(t));
    }
    glint(c,x+hero*.41,y-hero*.15,hero*(.045+.02*Math.cos(t*4)));
  }
  function ambient(now,home) {
    if (lastWater>=0 && (simple || now-lastWater<.033)) return;
    lastWater=now;
    const t=simple?0:now;
    const vw=innerWidth,vh=innerHeight;
    water.clearRect(0,0,vw,vh);
    for (let i=0;i<49;i++) {
      const x=vw*((i*.61803)%1)+Math.sin(i+t*.56)*13;
      const y=vh+30-((t*(6+i%7*3)+i*121)%(vh+70));
      const r=1+i%5;
      if (i%4===0) {
        water.globalAlpha=.32;
        bubble(water,x,y,r*2.65,t);
      } else {
        water.globalAlpha=.25+.18*Math.sin(i+t*2);
        circle(water,x,y,r*.64,'#d3fffd');
      }
    }
    water.globalAlpha=1;
    if (home && homeBounds?.width) homeScene(t);
  }
  function effect(e) {
    if (e.type==='fire') trail=[];
    if (e.type==='wave') {
      if (e.radius===PUFF) pulse=.34;
      effects.push({...e,age:0,max:.38});
    }
    if (e.type==='vanish') trail=[];
    if (e.type==='hit' || e.type==='sting' || e.type==='arrive' || e.type==='vanish') {
      const color=e.type==='sting'?'#ff668a': e.kind==='star'?'#ffd544':e.kind==='king'?'#ff95ec':'#acfffc';
      if (!simple) {
        const count=e.kind==='pearl'?4:13;
        for (let i=0;i<count;i++) {
          const a=tau*i/count;
          const v=50+Math.random()*170;
          effects.push({type:'spark',x:e.x,y:e.y,age:0,max:.26+Math.random()*.34,
            dx:Math.cos(a)*v,dy:Math.sin(a)*v,size:Math.random()*7+2,color,star:i%3===0});
        }
      }
      if (e.kind==='fish' && !simple) effects.push({...e,type:'swim',age:0,max:.94});
      if (e.type==='hit') effects.push({...e,color,age:0,max:.69});
    }
    if (e.type==='bank') effects.push({...e,age:0,max:.25});
  }
  function label(c,x,y,value,color,size) {
    c.font='900 '+size+'px Outfit, sans-serif';
    c.lineJoin='round';
    c.lineWidth=5;
    c.textAlign='center';
    c.textBaseline='middle';
    c.strokeStyle='#02172f';
    c.fillStyle=color;
    c.strokeText(value,x,y);
    c.fillText(value,x,y);
  }
  function drawEffects(dt) {
    for (const e of effects) {
      e.age+=dt;
      const u=Math.min(1,e.age/e.max);
      let [x,y]=screen(e.x,e.y);
      ctx.globalAlpha=Math.min(1,2*(1-u));
      if (e.type==='wave') {
        const r=e.radius*(1-(1-u)**3);
        const mine=e.radius===PUFF;
        circle(ctx,x,y,r,mine?'#95fcff2b':'#ffbb4726',mine?'#befff9':'#ffdf79',6-4*u);
        circle(ctx,x,y,r*.87,null,'#ffffffbd',2);
      } else if (e.type==='bank') {
        circle(ctx,x,y,18+35*u,null,e.kind==='shell'?'#f8ff7d':'#aeffff',4*(1-u));
      } else if (e.type==='swim') {
        const dir=x>w/2?1:-1;
        sprite(ctx,'fish',x+dir*195*u,y-185*u+10*Math.sin(17*u),55*(1-u*.43),-.6*dir,dir<0);
      } else if (e.type==='spark') {
        x+=e.dx*e.age; y+=e.dy*e.age-60*e.age*e.age;
        if (e.star) glint(ctx,x,y,e.size*(1-u),e.color);
        else circle(ctx,x,y,e.size*(1-u),'#ffffff55',e.color,1.7);
      } else if (e.type==='hit') {
        label(ctx,Math.max(45,Math.min(w-45,x)),Math.max(22,y-29-44*u),'+'+e.value,e.color,e.kind==='pearl'?21:29);
      }
    }
    effects=effects.filter(e=>e.age<e.max);
    ctx.globalAlpha=1;
  }
  function object(o,t,s) {
    const [x,y]=screen(o.x,o.y);
    const r=o.r, bob=Math.sin(t*2.4+o.id*2.3);
    switch(o.kind) {
      case 'fish': case 'ice':
        glow(ctx,x,y,65,'#20e3ddd4');
        bubble(ctx,x,y+bob*1.5,r,t,true);
        if (o.kind==='ice') {
          ctx.beginPath();
          for (let i=0;i<8;i++) ctx.lineTo(x+45*Math.cos(i*tau/8),y+45*Math.sin(i*tau/8));
          ctx.closePath();
          ctx.fillStyle='#99baff69';
          ctx.strokeStyle='#b3ceff';
          ctx.lineWidth=6;
          ctx.fill();ctx.stroke();
          ctx.strokeStyle='#fff';
          ctx.lineWidth=2;ctx.stroke();
          label(ctx,x,y+34,'2','#dcfbff',23);
        }
        break;
      case 'star':
        glow(ctx,x,y,58,'#ffe069ad');
        sprite(ctx,'star',x,y+bob*2,73,bob*.12);
        glint(ctx,x+21,y-22,6+bob*4);
        break;
      case 'pearl':
        glow(ctx,x,y,25,'#d0faff99');
        sprite(ctx,'pearl',x,y+bob*1.5,32);
        break;
      case 'bomb':
        glow(ctx,x,y,55,'#ff774c9c');
        sprite(ctx,'bomb',x,y,74,.05*bob);
        glint(ctx,x+26,y-43,6+Math.sin(t*8)*3,'#fff38a');
        break;
      case 'spike':
        glow(ctx,x,y,60,'#f532ab94');
        sprite(ctx,'spike',x,y,85,.045*bob);
        break;
      case 'king':
        glow(ctx,x,y,102,'#b54fc5c0');
        sprite(ctx,'king',x,y+bob*3,160,.045*bob);
        for (let i=0;i<s.level.king[2];i++)
          circle(ctx,x+(i-(s.level.king[2]-1)*.5)*22,y+61,9,i<o.hp?'#ffca41':'#391c59','#fff4ce',2.5);
        break;
      case 'shell':
        circle(ctx,x,y,r+2,'#032847','#bafffa',3);
        sprite(ctx,'shell',x,y,92,t*.42);
        for (let i=0;i<3;i++) arc(ctx,x,y,r+6,t*1.6+i*tau/3,t*1.6+i*tau/3+.55,o.boosted?'#5fc9e1':'#ffe977',4);
        break;
      case 'gate':
        glow(ctx,x,y,74,'#50ffffab');
        circle(ctx,x,y,48,'#3c329e','#082356',6);
        circle(ctx,x,y,46,null,'#8dfaff',4);
        for (let i=0;i<6;i++) {
          const a=t*2.4+i*tau/6;
          ctx.save();
          ctx.translate(x,y);ctx.rotate(a);
          const spin=ctx.createLinearGradient(0,0,44,0);
          spin.addColorStop(0,'#191044');
          spin.addColorStop(.65,i%2?'#52d8ff':'#bf87ff');
          spin.addColorStop(1,'#f2fffd');
          ctx.fillStyle=spin;
          ctx.beginPath();ctx.moveTo(-2,-4);
          ctx.bezierCurveTo(-4,-26,43,-34,44,0);
          ctx.bezierCurveTo(33,-14,9,-20,-2,-4);
          ctx.fill();ctx.restore();
        }
        glow(ctx,x,y,26,'#0b0837ff');
        circle(ctx,x,y,12,'#100c39');
        glint(ctx,x-32,y-33,6+2*bob);
        break;
    }
  }
  function guide(s,angle,t) {
    if (lastState!==s || lastAngle!==angle || lastShots!==s.shots) {
      preview=Table.predict(s,angle);
      lastAngle=angle;lastState=s;lastShots=s.shots;
    }
    const [x,y]=screen(s.x,s.y);
    const a=angle+(tall?Math.PI/2:0);
    const end=preview[preview.length-1];
    const [ex,ey]=screen(end.x,end.y);
    if (!end.stop) {
      ctx.setLineDash([6,10]);
      circle(ctx,ex,ey,PUFF,'#adfffc09','#adfffc56',2.5);
      ctx.setLineDash([]);
    }
    for (let i=0;i<preview.length;i++) {
      const o=preview[i], [px,py]=screen(o.x,o.y);
      const u=i/preview.length;
      const lit=(i-Math.floor(t*12))%8===0;
      circle(ctx,px,py,(lit?7:5)*(1-u*.44),u<.6?'#ffffe5':'#98f8ffbf','#003350ab',1.6);
    }
    if (end.stop) label(ctx,ex,ey,'×','#ff7a88',39);
    else circle(ctx,ex,ey,11,'#55eeff47','#d8fffd',3);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(44,-13);ctx.lineTo(73,0);ctx.lineTo(44,13);ctx.lineTo(50,0);ctx.closePath();
    ctx.strokeStyle='#142540';ctx.lineWidth=6;ctx.stroke();
    ctx.fillStyle='#ffdd41';ctx.fill();
    ctx.restore();
  }
  function draw(s,angle,time,dt) {
    const t=simple?0:time;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    ctx.lineCap='round';
    const [x,y]=screen(s.x,s.y);
    const live=s.phase==='swim';
    const a=(live?Math.atan2(s.dy,s.dx):angle)+(tall?Math.PI/2:0);
    if (s.phase==='aim') guide(s,angle,t);
    if (!simple && live && (!trail.length || Math.hypot(s.x-trail[trail.length-1].x,s.y-trail[trail.length-1].y)>6))
      trail.push({x:s.x,y:s.y,age:0});
    trail=trail.filter(k=>(k.age+=dt)<.23);
    for (const k of trail) {
      const [tx,ty]=screen(k.x,k.y);
      const f=1-k.age/.23;
      circle(ctx,tx,ty,20*f,'#85fffd32');
      circle(ctx,tx,ty,9*f,'#ffffdf55');
    }
    if (live && s.puff) {
      const urgent=Table.danger(s);
      circle(ctx,x,y,PUFF,urgent?'#ff933032':'#57ecff10',urgent?'#ffcb42':'#8fffffa1',urgent?6:2);
      arc(ctx,x,y,PUFF,-Math.PI/2,-Math.PI/2+tau*Math.min(1,s.left/Table.RANGE),'#c8fff9',4);
    }
    for (const o of s.items) if (!o.gone) object(o,t,s);
    pulse=Math.max(0,pulse-dt);
    const expanding=pulse>0;
    const size=expanding?84+Math.sin(Math.PI*pulse/.34)*44:86;
    glow(ctx,x,y,62,'#fff6aa95');
    if (s.phase==='aim') circle(ctx,x,y,R+14+Math.sin(t*4)*2,null,'#ffdf68ab',2);
    const flip=Math.cos(a)<0;
    const tilt=Math.asin(Math.sin(a))*(flip?-1:1);
    sprite(ctx,expanding?'puff':'hero',x,y,size,expanding?0:tilt*.72+.045*Math.sin(t*3),!expanding&&flip);
    drawEffects(dt);
    if (Table.danger(s)) label(ctx,Math.max(54,Math.min(w-54,x)),y<92?y+96:y-64,'Puff!','#ffde58',33);
    if (live && s.mult>1) {
      const mx=Math.max(37,Math.min(w-37,x)), my=y<h-82?y+55:y-55;
      const color=s.mult===6?'#ffe24f':'#e4ffff';
      ctx.beginPath();
      ctx.roundRect(mx-29,my-17,58,34,16);
      ctx.fillStyle='#021a3ae6';ctx.fill();
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
      label(ctx,mx,my,'×'+s.mult,color,26);
    }
    ctx.restore();
  }
  atlas.addEventListener('load',()=>lastWater=-1);
  return { resize,reset,fromClient,ambient,effect,draw };
})();
