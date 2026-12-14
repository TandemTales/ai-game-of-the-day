(function(R){
  'use strict';
  R.renderer=function(canvas){
    const c=canvas.getContext('2d'), a=R.art(c);
    const {oval,path,box,text,ink,cream}=a;
    const particles=[];
    let clock=0;
    function pip(s){
      c.save();c.translate(s.x,s.y-26);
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
    function toy(track){
      const [x,y]=track.pickup;
      c.save(); c.translate(x,y+4*Math.sin(clock*3));
      oval(0,0,35,35,'#fff0ae70');
      const fur=track.toy==='Teddy'?'#ee9137':'#f2ce94';
      for(const sign of [-1,1]) {
        oval(sign*13,-14,8,track.toy==='Teddy'?8:17,fur,ink,3);
        oval(sign*12,17,8,8,fur,ink,3);
      }
      oval(0,11,13,14,fur,ink);oval(0,-6,18,15,fur,ink,3);
      oval(0,0,9,6,cream);oval(0,-2,4,3,ink);
      for(const d of [-7,7]) oval(d,-8,2,3,ink);
      path([-9,8,10,16,10,8,-9,16],'#e83238',ink,1.5);
      c.restore();
    }
    function burst(e){
      const colors=e.kind==='finish'?['#ffdc53','#fc6547','#2abdb0','#fff8bd']:
        e.kind==='toy' ? ['#fffbc1','#ffce39']:['#ec8636','#96472b','#ffcf71'];
      const count=e.kind==='finish'?68:e.kind==='wall'?28:e.kind==='crate'?15:7;
      for(let i=0;i<count;i++){
        const k=i*2.4;
        particles.push({x:e.x,y:e.y-(e.kind==='wall'?i*5:0),vx:Math.sin(k)*235,
          vy:-100-(i%7)*52,life:e.kind==='finish'?1.5:.48,color:colors[i%colors.length],angle:k});
      }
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
      if(s.rolling && s.ground!==-1){
        for(let i=0;i<6;i++){
          const n=(clock*2+i/6)%1;
          c.globalAlpha=.85*(1-n);
          oval(s.x-s.face*(28+n*99),s.y-5-n*22,6+n*11,5+n*9,cream);
        }
        c.globalAlpha=1;
      }
      pip(s);
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.life-=elapsed;
        if(p.life<=0){particles.splice(i,1);continue;}
        p.x+=p.vx*elapsed;p.y+=p.vy*elapsed;p.vy+=970*elapsed;p.angle+=elapsed*6;
        c.save();c.translate(p.x,p.y);c.rotate(p.angle);box(-8,-3,16,7,p.color,2);c.restore();
      }
      c.restore();
    }
    return {draw,burst,clear(){particles.length=0;}};
  };
})(window.RX);
