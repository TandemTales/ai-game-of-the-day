(function(R){
  'use strict';
  R.renderer=function(canvas){
    const c=canvas.getContext('2d'), a=R.art(c);
    const {oval,path,box,ink,cream}=a;
    const particles=[];
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let clock=0, rebound=0;
    function pip(s,c,a,stretch=1){
      const {oval,path}=a;
      c.save();c.translate(s.x,s.y);c.scale(1/stretch,stretch);c.translate(0,-26);
      if(s.rolling){
        c.rotate(s.angle);
        oval(0,0,27,27,'#ae5237',ink,4);
        for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);
          path([-8,-21,-1,-26,8,-22,6,-14,-6,-14],i%2?'#ffb348':'#f18439',ink,1.5);
        }
        oval(0,0,14,14,'#ffda7d',ink);
        oval(2,-3,8,7,'#bd5337');oval(4,-5,3,3,ink);
      }else{
        c.scale(s.face,1);
        const stride=s.ground===-1 ? 7:Math.sin(s.time*24)*Math.min(8,Math.abs(s.vx)/30);
        const tip=-51-Math.min(20,Math.abs(s.vx)/18);
        path([-17,7,tip,-4,-41,9,-24,15],'#f29a58',ink,3);
        path([-39,0,-42,7,-33,11,-29,3],'#b95840');
        for(const [x,y] of [[-12+stride,20],[11-stride,20]]){
          oval(x,y,10,6,'#eb8544',ink,3);
        }
        oval(-6,0,26,22,'#eb7c38',ink,4);
        for(let i=-2;i<=1;i++)path([i*9-2,-15,i*9-8,-6,i*9-7,10],'','#753342',3);
        path([-28,5,-14,2,-4,4,10,-4,17,9,6,16,-17,15],'#ffb44a',ink,2);
        path([0,3,-24,-8,-36,-1,-44,-11,-19,-13,8,-6],'#ef3b32',ink,2);
        oval(5,-4,10,19,'#bf3230',ink,2);
        oval(8,-25,8,14,'#ffbd77',ink,3);oval(8,-25,4,9,'#da6956');
        path([6,-15,18,-23,30,-21,35,-10,47,-3,37,6,14,8,4,1],'#ffc579',ink,3.5);
        oval(25,-10,5,8,ink);oval(26,-13,1.8,2,'white');
        oval(46,-4,5,5,ink);
        path([30,0,34,2,37,1],'',ink,2);
        oval(9,9,8,5,'#ffc67a',ink,2);
      }
      c.restore();
    }
    function plush(a,name){
      const {oval,path}=a;
      const chick=name==='Peep', scout=name==='Scout';
      const fur=chick?'#ffcd35':scout?'#91a6b4':name==='Teddy'?'#ee9137':'#f2ce94';
      if(chick)path([-6,-17,-11,-28,0,-24,8,-31,6,-17],fur,ink);
      if(scout){
        oval(19,9,8,15,fur,ink);
        path([12,6,26,1,27,7,12,12],ink);
      }
      for(const sign of [-1,1]) {
        if(scout)path([sign*18,-10,sign*18,-27,sign*3,-19],cream,ink);
        else if(!chick)oval(sign*13,-14,8,name==='Teddy'?8:17,fur,ink,3);
        oval(sign*12,17,8,chick?5:8,chick?'#ff862b':fur,ink,3);
      }
      oval(0,11,13,14,fur,ink);oval(0,-6,18,15,fur,ink,3);
      for(const d of [-1,1]){
        if(chick)oval(12*d,-3,3,2,'#f68545');
        if(scout)path([0,-7,16*d,-14,17*d,-4,9*d,2,1*d,-1],ink);
        oval(8*d,-8,2,3,scout?cream:ink);
      }
      if(chick)path([-7,-3,0,-6,7,-3,0,4],'#f77420',ink,1.8);
      else {oval(0,0,9,6,cream);oval(0,-2,4,3,ink);}
      path([-9,8,10,16,10,8,-9,16],chick?'#25b8b3':'#e83238',ink,1.5);
    }
    function toy(track){
      const [x,y]=track.pickup;
      c.save(); c.translate(x,y+(reduced.matches?0:4*Math.sin(clock*3)));
      oval(0,0,35,35,'#fff0ae70');
      plush(a,track.toy);
      c.restore();
    }
    // Paint the passenger book from saved rescues, including toys found on replay.
    function reunion(canvas,book){
      const ctx=canvas.getContext('2d'), art=R.art(ctx);
      const {box,oval,path}=art;
      ctx.save();ctx.setTransform(canvas.width/640,0,0,canvas.height/230,0,0);ctx.lineJoin='round';
      const sky=ctx.createLinearGradient(0,0,0,156);
      sky.addColorStop(0,'#2295ae');sky.addColorStop(1,'#ffda7a');
      box(0,0,640,230,sky);
      oval(82,69,52,52,'#ffecad');
      for(let i=0;i<9;i++)oval(86*i,108,59,32+i%3*20,'#fff0c9');
      box(0,82,640,148,'#c83e29');
      box(0,86,640,12,'#863035');
      box(-8,64,656,22,'#34536a',6,ink,5);box(0,65,640,6,cream);
      box(0,190,640,12,'#ffb638');box(0,202,640,28,'#752a38');
      // Four passenger windows. Shut the blind for any missing toy.
      for(let i=0;i<4;i++){
        const rescued=book.cards[i].toy;
        ctx.save();ctx.translate(184+i*88,143);
        box(-37,-41,74,82,rescued?'#ffda74':'#315063',12,ink,4);
        box(-32,-36,64,14,rescued?'#ffa443':'#267785',7);
        if(rescued){
          ctx.scale(1.23,1.23);plush(art,R.tracks[i].toy);
        } else {
          oval(0,0,13,13,'#1c354a');
          path([-7,0,7,0],'','#87a0a7',4);
        }
        ctx.restore();
      }
      ctx.save();ctx.translate(77,203);ctx.scale(1.34,1.34);ctx.rotate(-.13);
      pip({x:0,y:0,face:1,time:0,vx:0},ctx,art);ctx.restore();
      // The conductor waves from the open door.
      ctx.save();ctx.translate(564,128);
      box(-63,-66,126,148,'#2c314a',17,ink,4);
      box(-58,-61,116,130,'#4c3547',15);
      box(-48,20,96,96,'#195975',29,ink,5);
      path([-36,23,-14,72,4,27],cream,ink);
      path([-19,34,-7,34,-9,42,-11,48,-13,63,-20,45],'#dd402f',ink,2);
      for(const d of [-1,1]){
        oval(36*d,-22,15,16,'#c57745',ink,4);oval(36*d,-22,8,9,'#82392e');
        oval(19+9*d,56,5,5,'#ffcb3e',ink,2);
      }
      oval(0,-2,47,40,'#c57745',ink,5);
      oval(-9,11,32,23,'#ffd293');
      for(const x of [-26,7])path([x-7,-4,x-2,-10,x+3,-10,x+7,-4],'',ink,5);
      oval(-12,4,10,7,ink);
      path([-23,16,-15,21,-7,21,0,15],'',ink,4);
      ctx.rotate(-.16);
      path([-39,-29,-60,-62,-2,-80,56,-62,38,-29],'#184968',ink,5);
      box(-42,-44,84,13,'#ffbc37',4,ink,3);
      oval(-16,-29,55,8,ink);oval(0,-55,11,11,'#ffca46',ink);
      oval(3,-57,4,4,cream);
      ctx.restore();
      for(const sign of [-1,1]){
        const x=564+sign*53;
        const y=sign===1?140:175;
        if(sign===1)box(x-15,y+3,26,42,'#195975',12,ink,4);
        oval(x,y,17,19,'#c57745',ink,5);
        oval(x,y+5,9,9,'#ffd293');
        for(const d of [-1,0,1])oval(x+d*8,y-7,2.8,3.5,'#ffd293');
      }
      box(0,206,640,24,'#673338');box(0,206,640,8,'#ee9a45',2,ink,4);
      for(let i=0;i<12;i++){
        const x=i*41+4,y=29*Math.sin(i*Math.PI/12);
        path([x,y,x+41,29*Math.sin((i+1)*Math.PI/12),x+17,y+26],['#ffdc43','#ea4e33','#1a9f97'][i%3],ink,3);
        oval(x+31,222,4,4,'#efae5c',ink,2);
      }
      ctx.restore();
    }
    function burst(e){
      if(reduced.matches)return;
      const floor=e.kind==='floor', spring=e.kind==='spring';
      if(spring)rebound=.32;
      if(['spring','floor','drum','wall','crate'].includes(e.kind)){
        particles.push({halo:true,x:e.x,y:e.y,life:.24});
      }
      const colors=e.kind==='finish'?['#ffdc53','#fc6547','#2abdb0','#fff8bd']:
        floor?['#ffe77e','#dc8931','#ffb82e','#ffec9f']:
        spring?['#fff7cc','#ffbd1c','#44d7ce']:
        e.kind==='toy' ? ['#fffbc1','#ffce39']:['#ec8636','#96472b','#ffcf71'];
      const count=e.kind==='finish'?68:floor?34:e.kind==='wall'?28:e.kind==='crate'?15:spring?12:7;
      for(let i=0;i<count;i++){
        const k=i*2.4;
        particles.push({x:e.x+(floor?Math.sin(k)*70:0),y:e.y-(e.kind==='wall'?i*5:0),vx:Math.sin(k)*235,
          vy:-100-(i%7)*52,life:e.kind==='finish'?1.5:floor ? .72 : .48,
          color:colors[i%colors.length],angle:k,floor,star:spring||e.kind==='toy'});
      }
    }
    function spray(elapsed){
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.life-=elapsed;
        if(p.life<=0){particles.splice(i,1);continue;}
        c.save();c.globalAlpha=Math.min(1,p.life/.16);
        if(p.halo){
          const r=99-p.life*270;
          oval(p.x,p.y,r,r*.38,'#ffcc4d25',cream,p.life*32);
        } else {
          p.x+=p.vx*elapsed;p.y+=p.vy*elapsed;p.vy+=970*elapsed;p.angle+=elapsed*6;
          c.translate(p.x,p.y);c.rotate(p.angle);
          if(p.floor)path([-17,1,-2,-3,16,-1,0,2],p.color,'#883a24',1.5);
          else if(p.star)path([0,-13,3,-3,10,0,3,3,0,13,-3,3,-10,0,-3,-3],p.color,ink,1.5);
          else box(-8,-3,16,7,p.color,2);
        }
        c.restore();
      }
    }
    // Align the tapered streamers to the velocity, leaving the landing point clear.
    function trail(s){
      c.save();c.translate(s.x,s.y-26);c.rotate(Math.atan2(s.vy,s.vx));
      c.globalAlpha=s.dive ? .94 : Math.min(.86,rebound*5);
      path([-105,0,-11,-24,-11,24],s.dive?'#ff652f':'#39bfbc');
      path([-84,0,-15,-15,-15,15],cream);
      for(const d of [-1,1]){
        const tip=-96-17*Math.sin(clock*42+d);
        path([tip,d*23,-10,d*20,-17,d*26],cream);
      }
      c.restore();
    }
    function draw(s,elapsed){
      const w=Math.round(540*canvas.clientWidth/canvas.clientHeight);
      if(!Number.isFinite(w)||!w)return;
      const scale=Math.min(2,Math.max(1,window.devicePixelRatio*canvas.clientHeight/540));
      if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(540*scale)){
        canvas.width=Math.round(w*scale);canvas.height=Math.round(540*scale);
      }
      c.setTransform(scale,0,0,scale,0,0);c.lineJoin='round';
      clock+=elapsed;
      const t=R.tracks[s.index];
      // Ease ahead before Teddy so the moving roof enters even a portrait view.
      const lead=s.index ? 0 : Math.min(1,Math.max(0,(s.x-1920)/460));
      const ahead=Math.max(0,Math.min(w*.14,558-w*.72))*lead;
      const view=Math.max(0,Math.min(s.x-w*.28+ahead,t.end+85-w));
      a.world(s,clock,view,w);
      c.save(); c.translate(-view,0);
      if(!s.toy)toy(t);
      if(s.ground!==-1)oval(s.x,s.y+2,31,5,'#371c3688');
      if(s.rolling && s.ground!==-1 && !reduced.matches){
        for(let i=0;i<6;i++){
          const n=(clock*2+i/6)%1;
          c.globalAlpha=.85*(1-n);
          oval(s.x-s.face*(28+n*99),s.y-5-n*22,6+n*11,5+n*9,cream);
        }
        c.globalAlpha=1;
      }
      spray(elapsed);
      let stretch=1;
      if(!reduced.matches&&(s.dive||rebound>0)&&s.ground===-1){
        trail(s);
        // Compress at drum contact and recoil into a stretch as the ball rises.
        const age=.32-rebound;
        stretch=s.dive?1.15:1-.28*Math.cos(age*24)*(rebound/.32);
      }
      pip(s,c,a,stretch);
      rebound=Math.max(0,rebound-elapsed);
      c.restore();
    }
    return {draw,burst,reunion,clear(){particles.length=0;rebound=0;}};
  };
})(window.RX);
