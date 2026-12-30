// Project the same fixed-step flight space into landscape and portrait.
// Use square units for artwork, even on the narrowest phone screens.
const flight=(function(N){
  const canvas=document.getElementById('game');
  const ctx=canvas.getContext('2d',{alpha:false});
  const {fleet,W,H,clamp,items}=N, tau=Math.PI*2;
  const still=sculptures.still;
  const icons={},regions={},lamps=new Map();
  const dust=[],rays=[],bursts=[];
  let span=0,height=0,flash=0,shake=0,scale=1;
  function image(path){
    const img=new Image();
    img.decoding='async';
    img.src='assets/'+path;
    return img;
  }
  for(const [id] of N.regions)regions[id]=image(id+'.webp');
  for(const key of Object.keys(items)){
    icons[key]=image('ns_'+(N.upgrades.includes(key)?'upgrade_':'')+key+'.svg');
  }
  const stone=image('ns_meteor.svg');
  function fit(s){
    const box=canvas.parentNode.getBoundingClientRect();
    const width=Math.max(2,Math.min(box.width,1.86*box.height)),h=Math.max(2,box.height);
    const dpr=Math.min(devicePixelRatio||1,2.5,2240/Math.max(width,h));
    canvas.style.width=width+'px';canvas.style.height=h+'px';
    const a=Math.round(width*dpr),b=Math.round(h*dpr);
    if(a!==canvas.width||b!==canvas.height){canvas.width=a;canvas.height=b;}
    N.setView(s,a,b);
    scale=a*s.ux/W;
    span=W/s.ux;
    height=H/s.uy;
  }
  const stars=Array.from({length:186},()=>({
    u:Math.random(),v:Math.random(),speed:4+Math.random()**2*89,
    light:Math.random()*tau,size:.46+1.15*Math.random()**2
  }));
  function halo(x,y,r,hue,opacity=1){
    if(r<=0||opacity<=0)return;
    if(!lamps.has(hue)){
      const stamp=document.createElement('canvas');
      stamp.width=stamp.height=112;
      const g=stamp.getContext('2d'),l=g.createRadialGradient(56,56,0,56,56,56);
      for(const [at,a] of [[0,'ff'],[.16,'bb'],[.35,'66'],[.62,'22'],[1,'00']])l.addColorStop(at,hue+a);
      g.fillStyle=l;g.fillRect(0,0,112,112);
      lamps.set(hue,stamp);
    }
    const saved=ctx.globalAlpha;
    ctx.globalAlpha*=opacity;
    ctx.drawImage(lamps.get(hue),x-r,y-r,r*2,r*2);
    ctx.globalAlpha=saved;
  }
  function line(x,y,x1,y1,color,thick){
    ctx.lineWidth=thick;
    ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke();
  }
  function disk(x,y,r,color,edge,width=1){
    if(r<=0)return;
    ctx.beginPath();ctx.arc(x,y,r,0,tau);
    if(color){ctx.fillStyle=color;ctx.fill();}
    if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke();}
  }
  function flashAt(x,y,r,hue){
    halo(x,y,r*2.4,hue,.84);
    line(x-r*1.03,y,x+r*1.03,y,'#fffbc7aa',1);
    disk(x,y,r*.36,'#fff9d5');
  }
  function backdrop(s){
    const [id]=N.region(s.wave),image=regions[id];
    const time=still.matches?0:s.time;
    ctx.fillStyle='#030a19';
    ctx.fillRect(0,0,span,height);
    if(image.naturalWidth){
      ctx.save();
      ctx.translate(span/2,height/2);
      let w=span,h=height;
      if(span<height){
        [w,h]=[height,span];
        ctx.rotate(-Math.PI/2);
      }
      const ratio=image.naturalWidth/image.naturalHeight;
      const a=Math.max(w,h*ratio)*1.047,b=a/ratio;
      const driftX=(a-w)*.27*Math.cos(time*.085),driftY=(b-h)*.25*Math.sin(time*.113);
      ctx.globalAlpha=.91;
      ctx.drawImage(image,-a/2+driftX,-b/2+driftY,a,b);
      ctx.restore();
    }
    ctx.fillStyle='#d9fbff';
    for(const star of stars){
      const y=(star.v*height+star.speed*time)%height,x=star.u*span;
      ctx.globalAlpha=.31+.18*Math.sin(time*3.8+star.light)+star.speed*.002;
      ctx.fillRect(x,y,star.size,star.size+star.speed*.017);
      if(star.speed>84)halo(x,y,5,'#59caff',.72);
    }
    ctx.globalAlpha=1;
  }
  function reset(){
    dust.length=rays.length=bursts.length=0;
    flash=shake=0;
  }
  function effect(e){
    const pos={x:e.x,y:e.y,t:0};
    if(e.kind==='chain'){
      const path=[];
      for(let j=0;j<=9;j++){
        const offset=()=>j===0||j===9?0:Math.random()*17-8.5;
        path.push([e.x+(e.tx-e.x)*j/9+offset(),e.y+(e.ty-e.y)*j/9+offset()]);
      }
      rays.push({...pos,path,d:.166});
      return;
    }
    const shock=e.kind==='hit',good=e.kind==='break'||e.kind==='collect';
    const weak=e.kind==='spark',huge=e.large||e.fatal;
    if(!(shock||good||weak||e.kind==='destroy'))return;
    if(shock||huge){
      flash=shock?.37:.136;
      shake=huge?.52:.26;
    }
    const hue=good?'#28e7ff':weak?'#febd54':shock?'#ff295b':'#ff720f';
    if(!weak)bursts.push({...pos,hue,d:huge?.94:.43,r:huge?164:good?50:70});
    const count=huge?94:weak?6:good?17:32;
    for(let i=0;i<count;i++){
      const a=Math.random()*tau,v=(.28+Math.random())*(huge?197:weak?115:135);
      dust.push({...pos,vx:Math.cos(a)*v,vy:Math.sin(a)*v,
        color:i%3===0?'#fff0ae':good?'#7dedff':i%3===1?'#ffd73e':hue,
        d:(.36+Math.random())*(huge?.88:weak?.17:.51),r:(.52+Math.random())*(weak?1.32:2.08)});
    }
    if(dust.length>530)dust.splice(0,dust.length-530);
  }
  function age(dt){
    for(const all of [dust,rays,bursts]){
      for(let i=all.length-1;i>=0;i--){
        const o=all[i];
        if((o.t+=dt)>=o.d)all.splice(i,1);
      }
    }
    flash=Math.max(0,flash-dt);shake=Math.max(0,shake-dt);
  }
  function effects(s){
    for(const o of rays){
      ctx.globalAlpha=1-o.t/o.d;
      ctx.beginPath();
      for(const [x,y] of o.path)ctx.lineTo(x/s.ux,y/s.uy);
      ctx.strokeStyle='#3083db99';ctx.lineWidth=10;ctx.stroke();
      ctx.strokeStyle='#62e7ff';ctx.lineWidth=4;ctx.stroke();
      ctx.strokeStyle='#ffffff';ctx.lineWidth=1.5;ctx.stroke();
    }
    for(const o of bursts){
      const t=o.t/o.d,x=o.x/s.ux,y=o.y/s.uy;
      ctx.globalAlpha=(1-t)**1.72;
      const r=o.r*Math.sqrt(t);
      halo(x,y,r*1.42+15,o.hue);
      disk(x,y,r,null,o.hue,3.5-3*t);
      disk(x,y,r*.86,null,'#ffe2a6',2-t);
      if(t<.49)flashAt(x,y,(.5-t)*o.r,o.hue);
    }
    for(const o of dust){
      ctx.globalAlpha=1-o.t/o.d;
      const x=o.x/s.ux+o.vx*o.t,y=o.y/s.uy+o.vy*o.t;
      line(x,y,x-o.vx*.043,y-o.vy*.043,o.color,o.r);
    }
    ctx.globalAlpha=1;
    if(flash&&!still.matches){
      ctx.fillStyle='rgba(255,65,40,'+(flash*.23)+')';
      ctx.fillRect(0,0,span,height);
    }
  }
  function projectile(s,b){
    const x=b.x/s.ux,y=b.y/s.uy,r=b.r;
    const a=Math.atan2(b.vy/s.uy,b.vx/s.ux);
    const dx=Math.cos(a),dy=Math.sin(a);
    if(b.good){
      const high=b.kind==='missile',size=high?12:r*3;
      const hue=high?'#b4ff71':'#38d9ff';
      halo(x,y,size*1.6,hue,high?.84:.6);
      line(x,y,x-dx*size*1.9,y-dy*size*1.9,high?'#79ff823b':'#2f8aff65',r*1.36);
      line(x,y,x-dx*size,y-dy*size,hue,r*1.5);
      line(x,y,x-dx*size*.7,y-dy*size*.7,'#edffff',r*.71);
      if(high){
        ctx.save();ctx.translate(x,y);ctx.rotate(a);
        ctx.fillStyle='#3d948e';
        ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-9,7);ctx.lineTo(-6,0);
        ctx.lineTo(-9,-7);ctx.closePath();ctx.fill();
        line(-4,0,4,0,'#f8ffdf',4);
        ctx.restore();
      }
      return;
    }
    if(b.kind==='bomb'||b.kind==='meteor'){
      const rock=b.kind==='meteor';
      halo(x-dx*9,y-dy*9,34,'#ff7929');
      halo(x-dx*17,y-dy*17,24,'#ff3a0a',.8);
      line(x-dx*24,y-dy*24,x,y,'#ffab27ba',9);
      disk(x,y,r,'#9e1915','#ffd491',1.6);
      if(rock&&stone.naturalWidth){
        ctx.save();ctx.translate(x,y);ctx.rotate(b.t*3);
        ctx.drawImage(stone,-r*1.93,-r*1.93,r*3.86,r*3.86);ctx.restore();
      }else{
        disk(x,y,r-2,'#4c1421','#ff8347',2);
        disk(x,y,4.82+Math.sin(b.t*18),'#ff973d','#ffeb87',1.5);
        disk(x-1.2,y-1,2.6,'#fffde1');
      }
      return;
    }
    const orb=b.kind==='orb';
    const hue=orb?'#ff2a96':'#ff2827';
    halo(x,y,r*3.8,hue,.96);
    line(x,y,x-dx*r*2.53,y-dy*r*2.53,hue+'97',r*1.4);
    disk(x,y,r,'#a3062c','#3c0414',2);
    disk(x,y,r*.91,hue,orb?'#ffa8d0':'#ffb676',1.45);
    disk(x,y,r*.54,'#fffee4');
  }
  function beam(s,b){
    const x=b.x/s.ux,y=b.y/s.uy,r=b.r,to=b.good?0:height;
    const hue=b.good?'#43e8ff':'#ff7014';
    const k=clamp(b.left*11,.04,1);
    ctx.globalAlpha=k;
    line(x,y,x,to,hue+'41',r*3.9);
    line(x,y,x,to,hue+'99',r*2.36);
    line(x,y,x,to,hue,r*2);
    line(x,y,x,to,b.good?'#f4ffff':'#fff496',r*1.37);
    if(!b.good){
      line(x,y,x,to,'#fff',r*.77);
      for(let j=0;j<9;j++)halo(x,(s.time*719+j*height/9)%(height-y)+y,40,'#fffdb5',.4);
    }
    flashAt(x,y,11+r*.71,hue);
    ctx.globalAlpha=1;
  }
  function warnings(s){
    for(const w of s.warnings){
      const x=w.x/s.ux,y=18,x1=w.targetX/s.ux;
      ctx.setLineDash([6,8]);
      line(x,y,x1,s.player.y/s.uy,'#ff975796',1.54);
      ctx.setLineDash([]);
      halo(x,y,26,'#ff6830');
      for(let j=0;j<2;j++){
        const h=y+j*7+(1-w.t)*9;
        line(x-8,h-4,x,h+2,'#ffe292',2.8);line(x+8,h-4,x,h+2,'#ffe292',2.8);
      }
    }
    for(const e of s.enemies){
      if(e.fire<=.5)continue;
      const c=N.port(s,e,0),x=c.x/s.ux,y=c.y/s.uy;
      if(e.pattern==='beam'){
        const g=e.aim/s.ux;
        const k=1-(e.fire-.5)*2;
        ctx.fillStyle='rgba(255,123,24,'+(.11+.23*k)+')';
        ctx.fillRect(g-23,y,46,height-y);
        for(const j of [-1,1]){
          const edge=g+j*23;
          line(edge,y,edge,height,'#ffb24d',2);
          for(let pos=y+(s.time*215)%38;pos<height;pos+=38)
            line(edge,pos,edge-8*j,pos+8,'#ffe19ab8',2);
        }
      }else if(e.name==='lance'){
        const a=N.aim(s,e,c),x1=x+(H-c.y)/Math.tan(a)/s.ux;
        ctx.setLineDash([12,5]);
        line(x,y,x1,height,'#560321',3.76);
        line(x,y,x1,height,'#ff86cf',2.35);
        ctx.setLineDash([]);
      }
    }
  }
  function drop(s,d){
    const x=d.x/s.ux,y=d.y/s.uy,t=d.t*3;
    const hue=items[d.item]?.[2]||'#ffe353';
    halo(x,y,44+5*Math.sin(t),hue,.65);
    disk(x,y,18,'#030f27',hue,1.96);
    if(d.item==='bonus'){
      disk(x,y,12.2,'#ff9136','#ffe558',1.64);
      ctx.fillStyle='#fff2bd';ctx.font='900 17px Outfit, sans-serif';ctx.textAlign='center';
      ctx.fillText('+',x,y+5.5);
    }else if(icons[d.item].naturalWidth)ctx.drawImage(icons[d.item],x-19,y-19,38,38);
    for(let k=0;k<3;k++){
      const a=Math.PI*2/3*k+t;
      ctx.beginPath();ctx.arc(x,y,22,a,a+1.13);
      ctx.lineWidth=2.2;ctx.strokeStyle=hue;ctx.stroke();
      disk(x+Math.cos(a)*22,y+Math.sin(a)*22,2,'#fcffff');
    }
  }
  function craft(s,o){
    const player=o===s.player;
    const x=o.x/s.ux,y=o.y/s.uy;
    const size=fleet[o.name].size,w=size/2;
    if(y<-w||y>height+w)return;
    if(player){
      if(o.guard>0)halo(x,y,53,'#44a2ff',.6);
      for(const j of [-1,1]){
        const r=x+j*5.9,flame=21+Math.sin(s.time*44+j)*4;
        halo(r,y+32,19,'#08a3ff',.86);
        line(r,y+27,r-o.bank*5,y+27+flame,'#3380ff76',6.1);
        line(r,y+28,r-o.bank*3,y+27+flame*.66,'#4feaff',3.1);
        line(r,y+28,r-o.bank*1.4,y+27+flame*.41,'#d6ffff',1.93);
      }
    }else if(o.boss){
      halo(x,y-size*.1,w*1.39,o.name==='oracle'?'#08b8fe':'#ae2564',.56);
    }
    const pose=N.pose(s,o);
    const src=sculptures.draw(ctx,o.name,'field',pose,x-w,y-w,size);
    if(src==='portrait'){
      // Keep a center visible during a cold load of a practice ship.
      disk(x,y,player?6:10,player?'#a3ffff':'#ee4666','#22142a',1.5);
    }
    if(player){
      if(o.flash>0){
        if(s.power.twin){
          for(let j=0;j<2;j++){
            const c=N.port(s,o,j,pose);
            flashAt(c.x/s.ux,c.y/s.uy,10*o.flash/.059,'#3acaff');
          }
        }else flashAt(x,y-28,8*o.flash/.059,'#3acaff');
      }
      if(o.shield||o.guard>0){
        const r=38+1.2*Math.sin(s.time*6.9);
        const shell=o.shield?'#59e6ff':'#f9efff';
        disk(x,y,r,'#3cbcee25',shell+'a7',1.6);
        for(let j=0;j<3;j++){
          const a=s.time*2.6+j*tau/3;
          ctx.lineWidth=2.6;ctx.strokeStyle=shell;
          ctx.beginPath();ctx.arc(x,y,r,a,a+.75);ctx.stroke();
        }
        if(o.guard>0){
          ctx.strokeStyle='#fffcc6';ctx.lineWidth=2.35;
          ctx.beginPath();ctx.arc(x,y,r+4,-tau/4,-tau/4+tau*Math.min(1,o.guard/2.5));ctx.stroke();
        }
      }
      disk(x,y,fleet.striker.r,'#073c6e','#a7ffff',1);
      disk(x,y,4.68,'#ffffff');
    }else{
      if(o.heat>0){
        const c=N.enemyCenter(s,o);
        halo(c.x/s.ux,c.y/s.uy,o.r*1.38,'#ffb662',(o.boss?.25:.55)*o.heat/.106);
      }
      if(o.fire>.36){
        const k=1-Math.abs(o.fire-.5)/(o.fire>.5?.5:.14);
        for(let j=0;j<novaPorts[o.name][0].length;j++){
          if(o.pattern==='beam'&&j>0||o.name==='bomber'&&j===2)continue;
          const c=N.port(s,o,j,pose);
          flashAt(c.x/s.ux,c.y/s.uy,3+k*(j?7:11),o.name==='lance'?'#ff3ca5':'#ff4e0f');
        }
      }
    }
  }
  function draw(s){
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.lineCap='round';ctx.lineJoin='round';
    backdrop(s);
    ctx.save();
    if(shake&&!still.matches)ctx.translate(Math.sin(s.time*113)*shake*6,Math.sin(s.time*137)*shake*6);
    warnings(s);
    sculptures.begin();
    for(const o of s.enemies)craft(s,o);
    for(const b of s.beams)beam(s,b);
    for(const b of s.shots)if(b.good)projectile(s,b);
    effects(s);
    for(const d of s.drops)drop(s,d);
    if(s.player.lives>0)craft(s,s.player);
    // Enemy projectiles stay visible on top of explosions and pickups.
    for(const b of s.shots)if(!b.good)projectile(s,b);
    ctx.restore();
  }
  return {icons,fit,draw,effect,age,reset};
})(NOVA);
