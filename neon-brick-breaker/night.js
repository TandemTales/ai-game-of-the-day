// A top-down light table. Sprites and live models share a single
// orthographic footprint. Draw effects behind the ball and its rim.
const Night=(()=>{
  const colors=['#12f4ff','#ff2db9','#ff9b16','#b761ff','#0cf5b2'];
  const tau=Math.PI*2;
  const glow=new Map(),seals=new Map();
  const glyphs={
    armor:  ['#ffdf97','Armor','Two hits to break.'],
    multi:  ['#fff4a3','Multiball','Releases a second ball.'],
    phase:  ['#9cefff','Phase','Only solid when bright.'],
    bomb:   ['#ff8958','Bomb','Can burst nearby bricks.'],
    portal: ['#9f99ff','Portal','Moves, then warps your ball on the first hit.'],
    charge: ['#ffdb45','Charge','Speeds up your ball by up to 5%.'],
    reverse:['#ff759e','Reverse','Reverses movement for 3 seconds.'],
    ghost:  ['#fbd2ff','Ghost','Only the center catches for 2 seconds.']
  };
  function c2(w,h){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    return canvas.getContext('2d');
  }
  function line(c,points,col,w){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.strokeStyle=col;c.lineWidth=w;c.stroke();
  }
  function fill(c,points,col){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.fillStyle=col;c.fill();
  }
  function sphere(c,x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function ring(c,x,y,r,col,w=1){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
  }
  function star(c,x,y,r,tone){
    fill(c,[[x,y-r],[x+r*.13,y-r*.17],[x+r*.66,y],[x+r*.13,y+r*.12],[x,y+r],
      [x-r*.13,y+r*.17],[x-r*.66,y],[x-r*.13,y-r*.12]],tone);
  }
  function halo(c,x,y,rx,ry,tone,strength){
    if(!glow.has(tone)){
      const target=c2(128,128);
      const radial=target.createRadialGradient(64,64,0,64,64,64);
      radial.addColorStop(0,tone);
      radial.addColorStop(.32,tone+'a7');
      radial.addColorStop(.66,tone+'35');
      radial.addColorStop(1,tone+'00');
      target.fillStyle=radial;target.fillRect(0,0,128,128);
      glow.set(tone,target.canvas);
    }
    const a=c.globalAlpha;
    c.globalAlpha=a*strength;
    c.drawImage(glow.get(tone),x-rx,y-ry,rx*2,ry*2);
    c.globalAlpha=a;
  }
  function label(c,text,x,y,px,color,w=600){
    c.fillStyle=color;c.font='900 '+px+'px Outfit,system-ui,sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,x,y,w);
  }
  function seal(type){
    if(seals.has(type))return seals.get(type);
    const c=c2(112,112);
    const tone=glyphs[type][0];
    c.scale(2,2);
    c.translate(28,28);c.lineJoin='round';c.lineCap='round';
    sphere(c,0,1,27,'#08041e');
    const bevel=c.createLinearGradient(-6,-25,5,24);
    for(const [p,ink] of [[0,'#ffffff'],[.17,tone],[.45,'#ffe7ce'],[.54,'#913b47'],
        [.77,tone],[1,'#fffed5']])bevel.addColorStop(p,ink);
    const face=c.createRadialGradient(2,16,1,0,0,25);
    face.addColorStop(0,tone+'8e');face.addColorStop(.79,'#210a3f');
    face.addColorStop(1,'#09031a');
    sphere(c,0,0,25,'#130729');
    ring(c,0,0,23.5,bevel,3.7);
    sphere(c,0,0,21,face);
    const tint=c.createLinearGradient(-4,-15,3,16);
    tint.addColorStop(0,'#fffdf1');tint.addColorStop(.27,tone);
    tint.addColorStop(.65,tone);tint.addColorStop(1,'#ffefd9');
    const dark='#170c2d';
    switch(type){
      case 'armor':
        fill(c,[[0,-16],[14,-11],[12,5],[7,12],[0,17],[-7,12],[-12,5],[-14,-11]],tint);
        fill(c,[[0,-10],[8,-7],[7,4],[0,11]],'#9b5317');
        break;
      case 'multi':
        for(const [x,y] of [[0,-9],[-9,6],[9,6]]){
          const metal=c.createRadialGradient(x-2,y-3,1,x,y,7.1);
          metal.addColorStop(0,'#fff');metal.addColorStop(.64,'#fff98b');metal.addColorStop(1,'#f6a33e');
          sphere(c,x,y,7.35,metal);
        }
        break;
      case 'bomb':
        line(c,[[-3,-9],[3,-15],[11,-13]],tint,3.8);
        sphere(c,-2,3,12,tint);sphere(c,-6,0,3.1,'#fffde9');
        star(c,12,-11,7,'#ffffff');
        break;
      case 'phase':
        c.fillStyle=tint;c.beginPath();c.arc(0,0,15,1.57,4.71);c.fill();
        ring(c,0,0,13,tint,3.8);break;
      case 'reverse':
        for(const sign of [1,-1]){
          c.save();c.scale(sign,sign);
          line(c,[[-11,-6],[12,-6],[5,-13]],tint,5.6);
          c.restore();
        }
        break;
      case 'ghost':
        c.fillStyle=tint;
        c.beginPath();c.arc(0,-3,13,Math.PI,2*Math.PI);
        c.lineTo(13,12);c.lineTo(7,8);c.lineTo(0,14);c.lineTo(-7,8);c.lineTo(-13,12);c.fill();
        sphere(c,-5,-3,2.8,dark);sphere(c,5,-3,2.8,dark);
        break;
      case 'portal':
        c.rotate(.37);c.scale(.72,1);
        ring(c,0,0,15,tint,5);sphere(c,0,0,6,'#fff4ff');break;
      case 'charge':
        fill(c,[[2,-17],[-13,3],[-3,3],[-7,18],[13,-5],[3,-5],[9,-17]],tint);
        break;
    }
    if(type==='portal'){c.scale(1/.72,1);c.rotate(-.37);}
    c.beginPath();c.arc(0,0,21,3.52,5.92);c.quadraticCurveTo(0,-13,-20,-8);
    c.fillStyle='#fff5ff35';c.fill();
    seals.set(type,c.canvas);
    return c.canvas;
  }
  function guide(host){
    for(const [type,[,name,note]] of Object.entries(glyphs)){
      const item=document.createElement('div');
      const p=document.createElement('p'),title=document.createElement('b');
      title.textContent=name;p.append(title,note);item.append(seal(type),p);
      host.append(item);
    }
  }

  function cut(c,x,y,w,h,d,fillColor,border,weight){
    c.beginPath();
    c.moveTo(x-w/2+d,y-h/2);c.lineTo(x+w/2-d,y-h/2);c.lineTo(x+w/2,y-h/2+d);
    c.lineTo(x+w/2,y+h/2-d);c.lineTo(x+w/2-d,y+h/2);c.lineTo(x-w/2+d,y+h/2);
    c.lineTo(x-w/2,y+h/2-d);c.lineTo(x-w/2,y-h/2+d);c.closePath();
    if(fillColor){c.fillStyle=fillColor;c.fill();}
    if(border){c.strokeStyle=border;c.lineWidth=weight;c.stroke();}
  }
  function crystal(c,b,time,tall){
    const {x,y,w,h}=b;
    const tint=colors[b.color];
    if(b.next){
      c.save();c.setLineDash([8,6]);
      cut(c,b.next.x,b.next.y,w,h,8,null,'#c9c2ff94',2.4);
      c.restore();
    }
    c.save();c.translate(x,y);
    if(!b.solid)c.globalAlpha=.23;
    halo(c,0,0,w*.82,h*1.15,tint,.24);
    cut(c,0,3.1,w,h,7,'#0d061dec');
    const size=w*1352/680;
    c.save();
    c.scale(1,h/(w*.26));
    sculptures.draw(c,'stone','field',b.color*13,-size/2,-size/2,size);
    c.restore();
    if(b.shield){
      const brass=c.createLinearGradient(0,-h/2,4,h/2);
      for(const [t,col] of [[0,'#fff5ad'],[.27,'#df791d'],[.42,'#ffdd69'],
          [.55,'#fffcca'],[.61,'#da6420'],[.83,'#f8a12e'],[1,'#ffe583']]){
        brass.addColorStop(t,col);
      }
      cut(c,0,0,w+3,h+4,h*.24,'#fa970612',brass,2.26+tall);
      // Matched, bright corner clamps stay visible with a second seal.
      for(const sign of [-1,1]){
        c.save();c.scale(sign,1);
        const r=w/2;
        fill(c,[[r-17,-h/2],[r-10,-h/2],[r,h*-.15],[r,h*.15],[r-10,h/2],[r-17,h/2],
                [r-8,0]],brass);
        line(c,[[r-17,-h*.48],[r-8,0],[r-17,h*.48]],'#5b132e',1.5);
        line(c,[[r-15,-h*.43],[r-7,0],[r-15,h*.43]],'#fff7bc',1.75);
        c.restore();
      }
    }
    if(b.crack){
      line(c,[[-22,-h*.47],[-10,-h*.16],[-15,1],[-3,h*.48]],'#170b399e',2.4);
      line(c,[[-12,-2],[3,0],[19,-h*.41]],'#fff9f2',1.46);
    }
    if(b.flash)cut(c,0,0,w,h,6,'#ffffff73');
    const mark=b.type||(b.shield?'armor':'');
    if(mark){
      const dim=h+3+tall*2;
      if(!b.solid)c.globalAlpha=.62;
      c.imageSmoothingQuality='high';
      c.drawImage(seal(mark),-dim/2,-dim/2,dim,dim);
    }
    if(b.type==='phase'&&b.solid&&b.phase<.75){
      line(c,[[-w*.37,h*.38],[-w*.37+w*.74*(1-b.phase/.75),h*.38]],'#fff6f5',2.2);
    }
    if(b.type==='bomb')star(c,11+tall*4,-10-tall*5,6+2*Math.sin(time*8),'#ffffb2');
    c.restore();
  }

  function lantern(c,s,g,t){
    c.save();c.translate(g.x,g.y);
    const good=Neon.green(s),hue=good?'#37ff9c':'#ff1c4d';
    const w=g.w,h=g.h;
    if(g.split){
      halo(c,0,1,w*.94,h*1.6,'#ff61ee',.55);
      const size=w*1352/680;
      sculptures.draw(c,'stone','field',39,-size/2,-size/2,size);
      // Prize halves are always bonuses. Keep the magnet mark visible
      // against both the horizontal light pipe and the life indicator.
      const u=h*.55;
      c.scale(u/15,u/15);
      sphere(c,0,0,17,'#190828');
      ring(c,0,0,16,'#ff83fb',1.75);
      c.lineWidth=5;c.strokeStyle='#ff6097';
      c.beginPath();c.moveTo(-7,-9);c.lineTo(-7,2);c.arc(0,2,7,Math.PI,0,true);c.lineTo(7,-9);c.stroke();
      c.fillStyle='#ccffff';c.fillRect(-10,-10,6,5);c.fillRect(4,-10,6,5);
    }else{
      halo(c,0,2,.64*w,h*1.23,hue,.61);
      const size=w*1540/1411;
      const index=Math.floor((s.gateAge-(good?4:s.gateAge>6.8?6.8:0))*12)%24+(good?24:0);
      sculptures.draw(c,'gate','field',index,-size/2,-size/2,size);
      label(c,good?'+1 LIFE':'SPEED +',0,.028*w,w*.081,good?'#ecfff1':'#fff7d9',w*.51);
      // The phase dial counts down beneath the woodwork. The sign
      // stays readable right through the last fraction of a second.
      const remain=(good?6.8-s.gateAge:s.gateAge<4?4-s.gateAge:11.6-s.gateAge);
      const part=remain/(good?2.8:4.8);
      const edge=w*.38;
      line(c,[[-edge,h*.67],[edge,h*.67]],'#421738',3.5);
      line(c,[[-edge,h*.67],[edge*(2*part-1),h*.67]],good?'#94ffcd':'#ff7498',3);
      if(remain<.65)star(c,edge*(2*part-1),h*.67,6+2*Math.cos(t*16),'#ffffee');
    }
    c.restore();
  }

  function rails(c,s){
    const bottom=Neon.rack(s);
    const length=Neon.shieldLength(s);
    for(const sign of [-1,1]){
      c.save();
      c.translate(sign<0?0:900,0);
      c.scale(-sign,1);
      const color=sign<0?'#ff4ee7':'#44e2ff';
      if(s.pulse){
        const points=[];
        for(let j=0;j<=56;j++){
          const y=bottom+(s.py-bottom)*j/56;
          points.push([Neon.wall(s,y),y]);
        }
        fill(c,points,'#140826d9');
        line(c,points,color+'29',16);
        line(c,points,color,4.6);
        line(c,points,'#fff2fb',1.4);
        for(let j=6;j<56;j+=6){
          const [x,y]=points[j];
          if(x>15){
            line(c,[[x-15,y-3],[x-11,y],[x-15,y+3]],color,2);
          }
        }
      }
      if(s.pulseIn<1.1&&s.pulse===0){
        const y=bottom+(s.py-bottom)*.51;
        for(let j=0;j<3;j++){
          const x=6+j*12+Math.sin(s.pulseIn*7)*2;
          line(c,[[x,y-8],[x+7,y],[x,y+8]],color,2.5);
        }
      }
      if(length>5){
        const y=s.wallY;
        cut(c,length/2,y+4,length,12,5,'#257fdb','#04caff',2.5);
        line(c,[[0,y],[length-4,y]],'#e4fffd',3.4);
      }
      c.restore();
    }
  }

  function paddle(c,s,t){
    const {x,width}=s.paddle,h=28+s.u*3;
    const w=200+s.u*20;
    const mid=s.py+h/2;
    const radius=Neon.span(s)/2;
    const tick=Math.floor(t*8)%16;
    const i=(s.spread>0&&s.spread<1)?22+Math.min(5,Math.round(s.spread*6)):
      s.kick>0?(s.spread===1?44:16)+Math.min(5,Math.floor((.31-s.kick)*19.5)):
      (s.spread===1?28:0)+tick;
    const size=w*2336/1464;
    c.imageSmoothingQuality='medium';
    halo(c,x,mid,width*.73,49,'#fe278b',.5);
    const draw=()=>sculptures.draw(c,'kitsune','field',i,x-size/2,mid-size/2,size);
    if(s.ghost){
      c.save();c.globalAlpha=.24;draw();c.restore();
      c.save();c.beginPath();c.rect(x-radius,mid-40,radius*2,80);c.clip();
      draw();c.restore();
      line(c,[[x-radius,s.py+3],[x+radius,s.py+3]],'#ffa1e1',3);
      for(const sign of [-1,1])line(c,[[x+radius*sign,s.py-3],[x+radius*sign,mid+13]],'#ffdafa',3);
    }else draw();
    c.imageSmoothingQuality='low';
    for(const sign of [-1,1]){
      const u=x+sign*(width/2-w*.22);
      halo(c,u,mid+h*.42,23,13,'#10edff',.85);
      if(s.magnet){
        for(let j=0;j<3;j++){
          const beat=(t*1.63+j/3)%1;
          c.save();c.globalAlpha=beat*.85;
          c.strokeStyle='#84ffff';c.lineWidth=2.4;
          c.beginPath();c.arc(u,s.py,18+32*(1-beat),-2.32,-.83);c.stroke();c.restore();
        }
      }
    }
  }

  function comet(c,s,b,t){
    const {x,y}=b;
    const r=s.radius;
    const size=2*r*467/412;
    if(!sculptures.still.matches){
      const wake=b.wake,tone=b.warp?'#c560ff':b.charged?'#2afaff':'#ff9d36';
      for(let i=wake.length-1;i>0;i--){
        const p=wake[i],q=wake[i-1];
        const k=1-i/wake.length;
        c.globalAlpha=k*.58;
        line(c,[[p.x,p.y],[q.x,q.y]],tone,Math.max(.5,r*k*1.22));
        c.globalAlpha=k*.95;
        line(c,[[p.x,p.y],[q.x,q.y]],'#fff3b2',Math.max(.4,r*k*.39));
      }
      c.globalAlpha=1;
    }
    halo(c,x,y,r*2.86,r*2.86,'#ff6309',.83);
    sphere(c,x,y,r+1.5,'#280b2b');
    ring(c,x,y,r+.24,'#fff995',1.86);
    const i=Math.floor(t*24+b.id*11)%48;
    sculptures.draw(c,'comet','field',i,x-size/2,y-size/2,size);
    star(c,x-.43*r,y-.52*r,r*.32,'#fff8e8');
  }

  function particles(c,s,list){
    for(const e of list){
      const u=e.age/e.life;
      if(u>=1)continue;
      c.save();c.translate(e.x,e.y);
      if(e.type==='burst'){
        const size=s.bw*1352/680;
        const scale=1-.58*u*u;
        c.globalAlpha=(e.splash?.71:.96)*(1-u*u);
        c.save();c.scale(scale,scale*s.bh/(s.bw*.26));
        const i=e.color*13+Math.min(12,1+Math.floor(u*13));
        sculptures.draw(c,'stone','field',i,-size/2,-size/2,size);c.restore();
        if(e.bomb)ring(c,0,0,7+126*(1-(1-u)**2),'#ffbd48',3.4*(1-u));
        if(e.age<.13)halo(c,0,0,68,45,'#fffdb5',.64*(1-e.age/.13));
      }else if(e.type==='lock'||e.type==='warp'){
        c.globalAlpha=1-u;
        ring(c,0,0,9+u*40,e.type==='warp'?'#d6a8ff':'#fff6bf',2.83);
      }
      const count=e.type==='burst'?10:e.type==='bank'?3:6;
      c.globalAlpha=1-u;
      for(let i=0;i<count;i++){
        const a=i*2.4+e.x;
        const r=(e.type==='bank'?20:32+i*4)*(1-(1-u)**3);
        const x=Math.sin(a)*r,y=Math.cos(a)*r*.74+u*u*19;
        star(c,x,y,(1-u)*(.86+i%5),i%3?'#fff4cf':e.tint||colors[e.color]||'#ffe18c');
      }
      c.restore();
    }
  }
  function draw(c,s,t,fx){
    sculptures.begin();
    c.setTransform(c.canvas.width/900,0,0,c.canvas.height/s.h,0,0);
    c.clearRect(0,0,900,s.h);
    c.lineCap='round';c.lineJoin='round';
    rails(c,s);
    for(const g of s.gates)lantern(c,s,g,t);
    for(const b of s.bricks)if(b.alive)crystal(c,b,t,s.u);
    if(s.status==='ready'){
      const {x,y,dx,dy}=s.balls[0];
      for(let i=0;i<5;i++){
        const d=s.radius+12+i*13;
        sphere(c,x+dx*d,y+dy*d,3.55-i*.33,'#fff8bb');
      }
    }
    if(!sculptures.still.matches)particles(c,s,fx);
    paddle(c,s,t);
    for(const b of s.balls)comet(c,s,b,t);
  }
  return {draw,guide};
})();
