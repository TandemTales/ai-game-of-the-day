(function(R){
  'use strict';
  R.renderer=function(canvas){
    const c=canvas.getContext('2d'), a=R.art(c);
    const {oval,path,box,ink,cream}=a;
    const sprite=(name,...args)=>R.gallery.sprite(c,name,...args);
    const particles=[], wake=[];
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const pilot=R.troupe?.makePilot();
    const brakeFlashSeconds=.18;
    let clock=0, rebound=0, trailColor;
    // Fold the legs against the wall, then extend them as the shell pushes off.
    function bank(s){
      const push=s.braced?0:Math.min(1,Math.max(0,(s.vy+836)/216));
      const lift=reduced.matches?0:Math.sin(s.time*5)*2;
      c.save();c.translate(s.x,s.y-26);
      for(const d of [-1,1]){
        const y=d*15,x=21+push*18;
        path([0,1,x-12,y-6,x,y-4,x,y+5,6,12],'#d55c2d',ink,3);
        oval(x,y,5,11,'#ffb65c',ink,3);
        oval(x+1,y-3,2,4,cream);
      }
      c.rotate(.25+push*.19);
      oval(-2,lift*.5,21,25,'#be583a',ink,4);
      for(let j=-1;j<=1;j++){
        const y=j*13;
        path([-3,y-8,9,y-7,14,y,7,y+6,-4,y+7],'#ff9e41',ink,2);
        path([0,y-5,7,y-4,9,y-1],'',cream,2);
      }
      // The scarf skims the ground, then streams down as Pip springs upward.
      c.save();c.translate(-17,0);c.rotate(-push*.96);
      path([5,1,-17,17,-33,18+lift,-49,11+lift,-43,21+lift,-52,29+lift,-28,32+lift,-14,29,-1,21,7,9],'#ec3732',ink,3);
      path([-36,18+lift,-32,19+lift,-31,31+lift,-35,30+lift],cream);
      c.restore();
      oval(-14,0,14,10,'#e32d31',ink,3);
      oval(-4,-25,9,14,'#ffc77d',ink,3);
      oval(-4,-26,4,8,'#da6747');
      path([2,-9,-13,-27,-28,-24,-32,-15,-46,-12,-34,-3,-12,0],'#ffce8e',ink,3);
      oval(-46,-12,5,5,ink);
      oval(-24,-15,5,7,ink);oval(-26,-17,2,2,'white');
      path([-31,-8,-27,-6,-23,-8],'',ink,2);
      oval(-10,10,9,7,'#ffac53',ink,3);
      c.beginPath();c.arc(-2,lift*.5,19,-.94,.83);c.strokeStyle='#a5fff5';c.lineWidth=3;c.stroke();
      c.restore();
    }
    function cling(s){
      c.save();c.translate(s.stuck.x,s.y-25);
      const glaze=c.createRadialGradient(0,0,4,0,0,49);
      glaze.addColorStop(0,'#fff7ac');glaze.addColorStop(.43,'#ffbf42b0');
      glaze.addColorStop(1,'#ffae3500');
      oval(0,0,49,49,glaze);
      path([3,-25,-5,-14,-19,-10,-17,6,-7,11,3,23,6,11,4,-5],'#e98c1e','#704227',2);
      for(const y of [-16,12]){
        path([-29,y+7,-17,y-3,-8,y-2,-3,y+1,-9,y+5,-17,y+3,-26,y+13],'#f7a64a',ink,2.5);
        oval(-4,y+1,7,5,'#ffe289',ink,2);
      }
      path([-26,9,-39,7,-51,18,-63,19,-55,25,-65,32,-49,29,-36,21,-25,20],'#dc302d',ink,3);
      path([-54,19,-49,17,-45,23,-49,25],cream);
      oval(-27,2,19,25,'#ad4c37',ink,4);
      for(let i=0;i<3;i++){
        const y=-14+i*13;
        path([-39,y-4,-28,y-7,-20,y-3,-20,y+4,-31,y+6],'#fc9943',ink,2);
        path([-35,y-3,-29,y-4,-25,y-3],'',cream,2);
      }
      path([-25,-14,-20,-28,-11,-23,-8,-17,-1,-13,-10,-6,-24,-7],'#ffd592',ink,3);
      oval(-3,-14,4,4,ink);
      oval(-14,-16,4,5,ink);oval(-13,-18,1.6,1.6,cream);
      oval(-3,26,3.5,6,'#fcae2e','#98501f',2);
      c.restore();
    }
    function material(c,x,y,h,light,mid,shade){
      const g=c.createLinearGradient(x,y,x+h*.32,y+h);
      g.addColorStop(0,light);g.addColorStop(.48,mid);g.addColorStop(1,shade);
      return g;
    }
    function paintedPip(s,stretch,slope){
      const speed=Math.abs(s.vx), hanging=s.stuck||s.braced;
      const airborne=s.ground===-1;
      const t=reduced.matches?0:clock;
      // Scale around the contact point. Portrait screens already frame
      // Pip closely, so the wider silhouette is reserved for wide views.
      const size=Math.min(1.21,Math.max(1.03,.71+.26*canvas.width/canvas.height));
      if(pilot?.ride(c,s,clock,size,slope,stretch)){
        if(airborne&&s.wing&&!hanging&&!s.dive){
          for(let i=0;i<3;i++){
            const f=reduced.matches?i/3:(i/3+t*3.1)%1;
            glint(s.x-s.face*size*(59+f*38),s.y-33+Math.sin(f*6.28)*8,6-f*4);
          }
        }
        return;
      }
      c.save();c.translate(s.x,s.y);
      c.scale(hanging?1:s.face,s.inverted?-1:1);
      c.scale(size,size);
      if(!airborne)c.rotate(Math.atan(slope)*s.face);
      if(hanging){
        sprite('cling',-25,4,70,89,.5,1);
        if(s.stuck)oval(0,-24,5,20,'#ffb90897');
      }else if(s.dive || (s.rolling && (!airborne||s.inverted||s.windLift))){
        const rot=s.dive?1.16:s.windLift?-.8:0;
        c.translate(0,-31*stretch);
        c.rotate(rot);
        const flutter=Math.sin(28*t)*5,tail=67+Math.min(speed/25,26);
        // Flexible scarf behind a turning shell. Never rotate Pip's face.
        path([-12,-13,-45,-22,-tail+13,-15+flutter,-tail,-20+flutter,
          -tail+5,-9+flutter,-tail-2,1+flutter,-tail+21,4+flutter,-48,-6,-15,5],
          '#e72121','#5f1d20',2.4);
        path([-25,-12,-48,-18,-tail+13,-11+flutter],'','#ff995a',2.8);
        path([-34,-11,-50,-10,-tail+15,flutter,-51,-4],'#881322');
        c.scale(1/stretch,stretch);
        c.save();
        if(!reduced.matches)c.rotate(s.angle*s.face);
        sprite('shell',0,0,68,67,.5,.5);
        c.restore();
        if(!s.dive){
          // Cut the visor out of a second pose, leaving the spinning band visible.
          c.save();c.beginPath();c.ellipse(6,3,25,21,-.25,0,Math.PI*2);c.clip();
          sprite('curl',0,0,66,65,.5,.5);c.restore();
        }
        c.beginPath();c.arc(0,0,30,-2.55,-.87);c.lineWidth=2;
        c.strokeStyle='#fff1ba';c.stroke();
      }else if(airborne){
        const pose=s.vy<-265?'rise':s.vy>360?'plunge':'soar';
        const h=pose==='soar'?58:72;
        c.translate(0,-31*stretch);
        if(!reduced.matches)c.rotate(Math.max(-.18,Math.min(.23,s.vy*.0003)));
        c.scale(1/stretch,stretch);
        if(s.wing){
          // Gold flecks stay with the scarf while the second jump is armed.
          for(let i=0;i<3;i++){
            const f=reduced.matches?i/3:(i/3+t*3.1)%1;
            glint(-59-f*38,3+Math.sin(f*6.28)*8,6-f*4);
          }
        }
        sprite(pose,-3,0,118,h,.55,.5);
      }else if(speed>22){
        const phase=reduced.matches?1:s.x/18;
        const pose=!s.rolling&&speed>320?'brake':['bound','stride','leap','stride'][Math.floor(phase)%4];
        sprite(pose,1,3,113,72+Math.sin(phase*Math.PI)*3,.57,1);
      }else{
        const h=80+Math.sin(t*3.3)*1.6;
        sprite(t%3.84>3.68?'blink':'idle',0,3,118,h,.55,1);
      }
      c.restore();
    }
    function pip(s,c,a,stretch=1,slope=0){
      if(c.canvas===canvas && R.gallery.ready('pip')){paintedPip(s,stretch,slope);return;}
      if(s.stuck){cling(s);return;}
      if(s.braced || (s.kicking && s.vy < -620)){bank(s);return;}
      const {oval,path}=a;
      c.save();c.translate(s.x,s.y);c.scale(1/stretch,s.inverted?-stretch:stretch);c.translate(0,-26);
      if(s.rolling){
        // The scarf follows the flight vector, then curls back at its loose end.
        c.save();
        const flight=Math.atan2(s.vy,Math.abs(s.vx));
        const flick=reduced.matches?0:Math.sin(s.time*26)*5;
        const tail=Math.max(-.43,flight), facing=Math.sign(s.vx)||s.face;
        c.scale(facing,1);
        c.rotate(tail);
        path([-14,-10,-38,-16,-63,-8+flick,-55,-1+flick,-66,7+flick,-41,4,-26,-2,-14,3],'#e53231',ink,3);
        path([-52,-10+flick,-48,4,-44,3,-48,-11+flick],cream);
        c.restore();
        c.save();
        c.rotate(s.angle);
        oval(0,0,27,27,'#963e32',ink,4);
        for(let i=0;i<6;i++){
          c.rotate(Math.PI/3);
          path([-12,-21,-2,-26,12,-22,7,-10,-9,-7],i%2?'#ffb348':'#f18439',ink,2);
          // Thick, overlapping plates remain distinct even in a small silhouette.
          path([-10,-11,7,-12,12,-21,7,-10,-9,-7],'#8e473c');
          path([-9,-20,-2,-23,6,-21],'','#ffd77d',2.4);
        }
        c.restore();
        // The shell spins under a stationary key light. Keep warm rim light
        // opposite the shadow side instead of making the shine spin with it.
        const shellLight=c.createRadialGradient(-9,-13,7,0,1,28);
        shellLight.addColorStop(0,'#fff0b858');shellLight.addColorStop(.63,'#ffc85d08');
        shellLight.addColorStop(1,'#512d4885');
        oval(0,0,25,25,shellLight);
        c.beginPath();c.arc(0,0,25,-2.7,-1.38);c.strokeStyle='#ffecaa';c.lineWidth=2.4;c.stroke();
        if((s.index===7 && s.hits[2]) || (s.index===6 && s.x>1870)){
          const light=s.index===7?'#ffe897':'#ffc95a';
          const sky=c.createLinearGradient(0,-29,-5,-6);
          sky.addColorStop(0,light);sky.addColorStop(1,light+'00');
          oval(0,0,27,27,sky);
          c.beginPath();c.arc(0,0,27,-2.76,-1.16);c.strokeStyle=cream;c.lineWidth=3;c.stroke();
        }
        if(Number.isFinite(s.wheelX)){
          const distance=Math.hypot(s.x-s.wheelX,s.y-26-R.tracks[s.index].wheel.y);
          c.save();c.globalAlpha=Math.max(0,Math.min(1,(290-distance)/120));
          c.beginPath();c.arc(0,0,24,2.16,3.54);c.strokeStyle='#ffe45e';c.lineWidth=5;c.stroke();
          c.restore();
        }
        if(s.kicking){
          // Rim light stays on the side facing the wall, independent of spin.
          const spill=c.createLinearGradient(2,-7,24,4);
          spill.addColorStop(0,'#62ffe600');spill.addColorStop(1,'#62ffe6b0');
          oval(0,0,25,25,spill);
          c.beginPath();c.arc(0,0,24,-.61,1.17);c.strokeStyle='#bbfff9';c.lineWidth=4;c.stroke();
          const glint=reduced.matches?0:Math.max(0,1-Math.abs(s.vy)/430);
          c.save();c.translate(24,3);c.scale(glint,glint);
          path([0,-15,3,-3,13,0,3,3,0,15,-3,3,-13,0,-3,-3],cream);
          c.restore();
        }
        // Pin the scarf across the shell outline as its angle changes in flight.
        c.save();c.scale(facing,1);c.rotate(tail);
        oval(-24,-6,7,8,'#d32430',ink,2.5);
        oval(-26,-9,3,2,'#ff9670');
        c.restore();
        // Pip braces on contact, then reaches for the next landing at the apex.
        const brace=rebound>.23&&!s.dive;
        const reach=s.ground===-1&&!s.dive&&!s.inverted&&!s.windLift&&!reduced.matches
          ? Math.max(0,1-(s.vy/510)**2) : 0;
        if(rebound>.12){
          c.save();c.globalAlpha=(rebound-.12)*5;
          const glow=c.createLinearGradient(0,4,0,28);
          glow.addColorStop(0,'#fff67a00');glow.addColorStop(1,s.inverted?'#aefff1':'#fff8a8');
          oval(0,0,27,27,glow);
          c.beginPath();c.arc(0,0,27,.65,2.55);c.strokeStyle=cream;c.lineWidth=3;c.stroke();
          c.restore();
        }
        c.scale(s.face,1);
        c.rotate(s.dive ? .37 : brace ? .1 : s.ground===-1 ? s.vy*.0003 : 0);
        c.translate(6*reach,-4*reach);
        if(reach>0)path([7,6,14+reach*23,8+6*reach,14+reach*23,16+6*reach,4,16],'#df7838',ink,2);
        const paw=material(c,10,3,21,'#ffc467','#e68d43','#af5036');
        oval(14+reach*23,11+6*reach,8,6,'#ba653e',ink,3);
        oval(-2,2,14,16,'#c0232a',ink,3);
        oval(-1,-13,7,12,'#ffbc74',ink,3);
        oval(-1,-13,3,7,'#d36b55');
        const muzzle=material(c,5,-16,26,'#fff1b6','#ffcb87','#ec8a57');
        path([-4,-5,5,-15,16,-15,22,-6,35,1,21,10,5,11,-3,5],muzzle,ink,3);
        path([3,2,11,4,21,2,30,2,21,9,6,10],'#ffd597');
        if(brace)path([7,-8,16,-4,7,0],'',ink,3.5);
        else {
          oval(12,-4,5,7+reach,ink);oval(13,-7,2,2,'white');
        }
        oval(33,1,5,5,ink);path([15,4,19,brace?3:6,23,4],'',ink,2);
        if(reach>0)path([-2,8,26*reach,10,26*reach,21,-4,17],'#f29049',ink,2.5);
        oval(2+25*reach,12+5*reach,8,6,paw,ink,2.5);
        path([-2+25*reach,9+5*reach,4+25*reach,8+5*reach],'','#ffe2a0',1.6);
      }else{
        c.scale(s.face,1);
        // Above normal run speed an uncurled rider is shedding roll momentum.
        const grip=s.ground!==-1 && Math.abs(s.vx)>305;
        const stride=s.ground===-1 ? 7:reduced.matches||grip?0:Math.sin(s.time*24)*Math.min(8,Math.abs(s.vx)/30);
        const tip=-51-Math.min(20,Math.abs(s.vx)/18);
        path([-17,7,tip,-4,-41,9,-24,15],'#f29a58',ink,3);
        path([-39,0,-42,7,-33,11,-29,3],'#b95840');
        oval(-12+stride+(grip?7:0),20,10,6,'#b46642',ink,3);
        const body=material(c,-17,-23,44,'#ffd575','#ec8740','#ad483c');
        oval(-6,0,26,22,body,ink,4);
        for(let i=-2;i<=1;i++)path([i*9-2,-15,i*9-8,-6,i*9-7,10],'','#753342',3);
        path([-28,5,-14,2,-4,4,10,-4,17,9,6,16,-17,15],'#ffb44a',ink,2);
        path([-25,-12,-15,-19,-5,-19],'','#ffeda4',2.1);
        path([0,3,-24,-8,-36,-1,-44,-11,-19,-13,8,-6],'#ef3b32',ink,2);
        oval(5,-4,10,19,'#bf3230',ink,2);
        oval(8,-25,8,14,'#ffbd77',ink,3);oval(8,-25,4,9,'#da6956');
        const cheek=material(c,15,-24,33,'#fff0bb','#ffc985','#de8253');
        path([6,-15,18,-23,30,-21,35,-10,47,-3,37,6,14,8,4,1],cheek,ink,3.5);
        path([23,0,32,2,41,-2,36,5,24,7],'#ffd69a');
        const foot=11-stride+(grip?13:0);
        oval(foot,20,10,6,material(c,foot,14,12,'#ffcb79','#eb8544','#b45a3d'),ink,3);
        path([foot-5,18,foot+3,16],'','#ffe4a4',1.7);
        oval(25,-10,5,8,ink);oval(26,-13,1.8,2,'white');
        oval(46,-4,5,5,ink);
        path([30,0,34,2,37,1],'',ink,2);
        oval(9,9,8,5,'#ffc67a',ink,2);
      }
      c.restore();
    }
    function plush(a,name){
      const {oval,path}=a;
      if(name==='Rivet'){
        const {box}=a;
        oval(0,13,19,14,'#559b9e',ink,3);
        for(const d of [-1,1]){
          oval(d*17,-8,13,15,'#a9d9ca',ink,3);
          box(d*9-6,17,12,9,'#f6bc62',3,ink,2);
          oval(d*17,-8,4,4,'#71aca8',ink,2);
        }
        box(-16,-23,32,30,'#78b9b7',7,ink,3);
        for(const d of [-1,1])oval(d*7,-13,2.5,3,ink);
        path([-4,-4,-3,9,4,14,11,12,12,6],'','#233c4a',8);
        path([-4,-4,-3,9,4,14,11,12,12,6],'','#8ed0c4',4);
        oval(0,-23,6,4,'#ffcb67',ink,2);
        return;
      }
      if(name==='Buttonhook'){
        const {box}=a;
        oval(0,10,15,17,'#dd9257',ink,3);
        path([-21,-11,-18,-26,-8,-23,11,-23,20,-28,23,-10],'#db935c',ink,3);
        oval(1,-10,23,15,'#e9a568',ink,3);
        path([-18,-14,-5,-15,3,-10,11,-15,21,-15,16,-5,5,-4,0,-7,-9,-4],'#593a43');
        for(const d of [-1,1])oval(d*9,-9,2.8,3.4,cream);
        oval(1,-2,8,5,cream);oval(1,-4,4,2,ink);
        path([-22,-22,-9,-30,16,-30,24,-21,4,-22,-14,-19],'#197783',ink,3);
        box(-8,9,16,7,'#ecce6c',3,ink,2);
        path([15,8,23,11,26,18,21,23,17,21,17,16],'',ink,6);
        path([15,8,23,11,26,18,21,23,17,21,17,16],'','#e2dcc4',3);
        return;
      }
      if(name==='Wicket'){
        path([-17,-7,-25,-24,-16,-30,-3,-15,13,-26,23,-24,19,-5], '#9d6ed1',ink,3);
        oval(0,12,15,14,'#7b56ad',ink,3);oval(0,-4,20,15,'#bc8be6',ink,3);
        for(const sign of [-1,1]){
          oval(sign*8,-5,3,4,ink);oval(sign*10,20,7,5,'#ab82da',ink,2);
        }
        oval(0,3,8,5,cream);path([-4,1,0,5,4,1],ink);
        path([-10,11,0,14,10,11,7,19,-7,19],'#74ddd0',ink,2);
        return;
      }
      if(name==='Tug'){
        path([-22,-2,-29,-10,-32,3,-20,11],'#f69641',ink,3);
        oval(0,7,24,15,'#cc6936',ink,3);oval(9,-4,15,12,'#f6a35d',ink,3);
        path([3,-10,7,-24,19,-18,15,-5],'#a64e42',ink,3);
        oval(16,-5,3,4,ink);oval(22,0,7,5,cream,ink,2);
        oval(-12,19,7,5,cream,ink,2);oval(13,19,8,5,cream,ink,2);
        path([-5,-2,4,3,0,13,-7,9],'#49bdd1',ink,2);
        return;
      }
      if(name==='Gizmo'){
        const {box}=a;
        path([0,-15,0,-27],'',ink,4);
        oval(0,-26,5,5,'#f35345',ink,2);
        for(const d of [-1,1]){
          oval(19*d,-8,5,8,'#ec8442',ink,3);
          oval(10*d,20,8,5,'#35a4bd',ink,3);
          oval(17*d,9,6,6,'#ffc053',ink,3);
        }
        box(-13,0,26,20,'#49bfc4',5,ink);
        box(-18,-20,36,25,'#87ece5',7,ink);
        box(-14,-16,28,14,ink,5);
        for(const d of [-1,1])oval(7*d,-9,3,4,'#ffeb7a');
        path([-7,9,0,11,7,9,6,14,0,17,-6,14],'#ff6254',ink,2);
        return;
      }
      if(name==='Sunny'){
        for(const d of [-1,1]){
          path([0,23,8*d,12,21*d,10,17*d,22,0,25],'#62c04f',ink,3);
          path([0,22,14*d,16],'','#2b654e',2);
        }
        for(let i=0;i<9;i++){
          const k=i*Math.PI*2/9,x=Math.sin(k)*18,y=-5-Math.cos(k)*18;
          oval(x,y,9,9,'#ffb426',ink,2.5);
          oval(x-2,y-2,5,5,'#ffe654');
        }
        oval(0,-5,15,15,'#ad482a',ink,3);
        for(const d of [-1,1]){
          oval(6*d,-8,2,3,cream);
          oval(10*d,-3,3,2,'#ff8560');
        }
        path([-5,-2,0,1,5,-2],'',cream,2);
        return;
      }
      if(name==='Spike'){
        for(const d of [-1,1]){
          const arm=[10*d,8,21*d,6,23*d,-4+d*5];
          path(arm,'',ink,15);path(arm,'','#7ac856',9);
        }
        oval(0,-3,16,21,'#52ad67',ink,3);
        oval(-4,-5,10,16,'#91d864');
        for(const d of [-1,1]){
          oval(7*d,-9,2,3,ink);oval(10*d,-4,3,2,'#ff945e');
          oval(9+d*5,-22,5,6,'#ff4f64',ink,2);
        }
        oval(9,-25,5,5,'#ffbe44',ink,2);
        path([-4,-4,0,-1,4,-4],'',ink,2);
        path([-15,8,15,8,11,24,-11,24],'#eb7934',ink,3);
        a.box(-17,7,34,7,'#ffd077',2,ink,3);
        return;
      }
      if(name==='Coal'){
        for(const d of [-1,1]){
          path([7*d,3,21*d,-6,34*d,-5,30*d,3,32*d,12,23*d,10,19*d,17,8*d,12],'#8755ae',ink,3);
          path([4*d,-16,19*d,-29,18*d,-5],'#fe9a9c',ink,3);
        }
        oval(0,11,12,14,'#7253a2',ink,3);
        oval(0,-6,18,14,'#635792',ink,3);
        for(const d of [-1,1]){
          oval(8*d,-8,5,6,cream);oval(8*d,-7,3,4,ink);
          path([2*d,0,8*d,-1,6*d,5],cream);
        }
        oval(0,-3,4,3,'#ff8e74',ink,2);
        path([-8,12,9,19,9,11,-8,20],'#ffa230',ink,2);
        return;
      }
      if(name==='Nectar'){
        for(const d of [-1,1]){
          path([3*d,-19,11*d,-35,16*d,-36],'',ink,3);
          oval(16*d,-36,4,4,'#ff9242',ink,2);
          path([10*d,4,15*d,-13,27*d,-19,34*d,-11,28*d,3,14*d,14],'#9fe1f2',ink,3);
          path([15*d,7,27*d,-10],'','#ecfff7',2);
        }
        oval(0,6,17,20,'#ffb339',ink,3);
        path([-14,7,-5,11,6,11,15,7,14,15,5,19,-6,19,-14,14],ink);
        oval(0,-12,16,13,'#ffd565',ink,3);
        for(const d of [-1,1]){
          oval(6*d,-14,2.4,3.6,ink);oval(10*d,-8,3,2,'#fa825c');
        }
        path([-3,-8,0,-6,3,-8],'',ink,2);
        return;
      }
      if(name==='Buttons'){
        path([-14,-8,-24,-30,-22,-43,-14,-43,-7,-34,-6,-10],'#57c9bd',ink,3);
        path([5,-11,12,-35,19,-40,24,-33,22,-24,15,-13],'#80d9c3',ink,3);
        path([-16,-16,-20,-29,-19,-38,-14,-32,-11,-17],'#ecafac');
        path([11,-16,15,-29,20,-34,19,-25,14,-17],'#ecafac');
        oval(0,10,16,15,'#4bb5af',ink,3);
        for(const d of [-1,1])oval(11*d,20,8,5,'#80d9c3',ink,2.5);
        oval(0,-6,19,15,'#83dfcb',ink,3);
        for(const [x,y,r,color] of [[-8,-9,5,'#704f9f'],[8,-8,4,'#f4af61']]){
          oval(x,y,r,r,color,ink,2);
          path([x-2,y-2,x+2,y+2],'',cream,1.5);
          path([x-2,y+2,x+2,y-2],'',cream,1.5);
        }
        path([-4,-2,4,-2,0,3],'#f19ca0',ink,1.5);
        path([-11,9,0,12,9,8],'','#266e72',2);
        return;
      }
      if(name==='Thimble'){
        for(const d of [-1,1]){
          path([d*6,-17,d*13,-29,d*19,-30],'',ink,3);
          oval(d*19,-30,4,4,'#fce197',ink,2);
          for(const y of [1,10,19])oval(d*16,y,7,4,'#ca7853',ink,2);
        }
        oval(0,9,17,22,'#9f59a3',ink,3);
        path([0,4,0,28],'','#572858',2);
        oval(-7,15,4,5,'#f2a797');oval(7,19,4,5,'#f2a797');
        oval(0,-12,14,12,'#e99a73',ink,3);
        oval(-5,-14,2,3,ink);oval(6,-14,2,3,ink);
        path([-3,-8,0,-6,4,-8],'',ink,1.4);
        return;
      }
      if(name==='Pollen'){
        path([-12,13,-28,5,-32,-13,-20,-22,-8,-8,0,3,8,-8,20,-22,32,-13,28,5,12,13],
          '#b7e0f5',ink,3);
        path([-15,2,-23,-12,0,-2,23,-12,15,2],'','#effbff',2);
        oval(0,10,17,18,'#ffc454',ink,3);
        path([-15,10,-8,14,7,14,15,10,13,18,6,23,-6,23,-13,18],'#594353');
        path([-9,-13,-14,-29,-19,-28],'',ink,2.5);
        path([9,-13,14,-29,19,-28],'',ink,2.5);
        oval(0,-11,16,14,'#ffe493',ink,3);
        oval(-5,-13,2,3,ink);oval(6,-13,2,3,ink);
        oval(-10,-7,3,2,'#ed8e7b');oval(11,-7,3,2,'#ed8e7b');
        path([-3,-7,0,-5,4,-7],'',ink,1.5);
        return;
      }
      if(name==='Frosty'){
        for(const d of [-1,1])path([d*10,7,d*24,-2,d*30,-12],'','#9b6649',6);
        oval(0,13,19,17,'#d1edf5',ink,3);
        oval(0,-8,16,15,'#edfaff',ink,3);
        a.box(-11,-30,22,13,'#36608c',2,ink,3);
        a.box(-19,-20,38,5,'#25476f',2,ink,2);
        for(const d of [-1,1])oval(d*6,-11,2.3,3,ink);
        path([0,-5,14,-2,0,1],'#f59c36',ink,1.7);
        a.box(-13,2,26,7,'#d94858',2,ink,2);
        path([5,7,13,22,21,19,14,5],'#e84c55',ink,2);
        oval(-2,18,3,3,'#456082');
        return;
      }
      if(name==='Flurry'){
        for(const d of [-1,1]){
          oval(d*18,4,8,17,'#375279',ink,3);
          oval(d*10,23,10,5,'#f4af54',ink,2);
        }
        oval(0,4,20,24,'#314d73',ink,3);
        oval(0,8,13,16,'#e8f5ed');
        oval(0,-13,16,12,'#405e8a',ink,3);
        for(const d of [-1,1]){
          oval(d*7,-13,5,6,'#f3faf9');oval(d*6,-13,2.3,3,ink);
        }
        path([-6,-6,0,1,6,-6],'#ffb84d',ink,2);
        a.box(-15,-2,30,6,'#65d5cd',2,ink,2);
        path([-13,3,-19,15,-10,20,-6,4],'#65d5cd',ink,2);
        return;
      }
      if(name==='Cinder'){
        path([-12,8,-32,13,-25,-1,-29,-15,-13,-9], '#a7534a',ink,3);
        oval(0,10,18,19,'#bd443a',ink,3);oval(1,14,11,12,'#ffb753',ink,2);
        path([-14,-16,-22,-30,-4,-22,7,-25,19,-31,16,-13],'#ef9d4d',ink,3);
        oval(0,-9,19,16,'#d75d42',ink,3);oval(12,-4,14,9,'#f3a35d',ink,2);
        oval(-7,-12,2.5,4,ink);oval(7,-12,2.5,4,ink);
        for(const d of [-1,1])oval(d*11,23,9,7,'#b94d3d',ink,2);
        return;
      }
      if(name==='Conductor'){
        for(const d of [-1,1]){oval(d*12,19,9,8,'#334c67',ink,2);oval(d*16,-12,8,8,'#c78a55',ink,3);}
        box(-14,2,28,21,'#286a7c',5,ink,3);oval(0,-6,18,16,'#d7a76d',ink,3);
        oval(0,0,10,7,'#f3d7a0',ink,2);oval(0,-2,3,2.5,ink);
        oval(-7,-9,2.5,3,ink);oval(7,-9,2.5,3,ink);
        path([-19,-18,-16,-31,16,-31,20,-18],'#2f5974',ink,3);box(-23,-20,46,6,'#ffcb63',2,ink,2);
        oval(0,-26,4,4,'#ffe7ae',ink,1.5);path([-5,4,0,15,5,4],'#e25543',ink,2);
        return;
      }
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
    function toy(track,s){
      const [x,y]=R.toyPosition(track,s);
      c.save(); c.translate(x,y+(reduced.matches||track.toyVent!=null?0:4*Math.sin(clock*3)));
      if(R.gallery.ready('toys')){
        R.gallery.light(c,0,0,59,'#fffcd7','#ffbe3100','#ffd86ab9',.47,16/59);
        oval(0,0,38,38,'#602b258a','#fff4c0',2.6);
        sprite(track.toy,0,0,64,69,.5,.5);
        glint(28,-25,reduced.matches?8:9+3*Math.sin(clock*5));
        c.restore();return;
      }
      oval(0,0,35,35,'#fff0ae70');
      plush(a,track.toy);
      c.restore();
    }
    // Revisiting a stage can fill a missing place on an older postcard.
    function missingToy(ctx,i,x,y,r){
      const art=R.art(ctx);
      art.oval(x,y,r,r,'#153346','#502715',3);
      art.oval(x,y,r-2,r-2,'#214357','#ffdc8e',2);
      art.text(String(i+1).padStart(2,'0'),x,y,r*.84,'#fbdfae','');
    }
    function luggageTag(ctx,art,book,i){
      const found=book.cards[i].toy;
      const x=80+160*(i%4),y=198;
      art.box(x-74,y-22,148,46,found?'#bd642c':'#214357',7,'#f9bb6c',2);
      if(found){
        art.box(x-73,y-21,146,40,'#ffedb6',6);
        art.box(x-70,y-17,140,33,'#ffdf8b',4,'#d99043',1);
      }
      for(const side of [-1,1])art.oval(x+side*74,y,5,5,'#0b3040');
      ctx.font='bold 23px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=found?'#59200e':'#fff0ce';
      const stage=String(i+1).padStart(2,'0');
      ctx.fillText(found?R.tracks[i].toy:'Find in '+stage,x,y,130);
    }
    // Palm positions in the four source paintings. Use the same rescued
    // toys as the book. An empty place stays empty until that toy is home.
    const palms=[
      [[535,211,-.13],[739,254,.08],[899,254,-.13],[1067,251,-.07]],
      [[537,509,-.16],[744,558,.05],[911,551,-.06],[1057,550,-.14]],
      [[523,801,-.1],[679,803,.1],[824,808,-.17],[983,807,-.09]],
      [[512,1121,-.12],[665,1137,.08],[810,1117,-.14],[1017,1161,-.09]]
    ];
    function returnToy(ctx,first,i,y,h,elapsed){
      const [px,py,tilt]=palms[first/4][i];
      const t=reduced.matches?1:Math.max(0,Math.min(1,(elapsed-i*.18-.08)/.66));
      if(!t)return;
      const f=1-(1-t)**2;
      const slot=80+i*160;
      const x=slot+(px*640/1254-slot)*f;
      const hand=(py-y)*163/h;
      const jolt=Math.sin(t*Math.PI);
      const height=hand+(197-hand)*(1-f)-jolt*23;
      ctx.save();ctx.translate(x,height);
      ctx.globalAlpha=Math.min(1,t*6);
      ctx.rotate(tilt-.28*jolt);
      ctx.shadowColor='#2b1126bc';ctx.shadowBlur=5;ctx.shadowOffsetY=3;
      R.gallery.sprite(ctx,R.tracks[first+i].toy,0,0,41,43,.5,.5);
      ctx.restore();
      if(t>.56&&t<1){
        const flash=Math.sin(Math.PI*(t-.56)/.44);
        R.gallery.sprite(ctx,'star',x+18,height-16,25*flash,25*flash,.5,.5);
      }
    }
    function reunion(canvas,book,first=0,elapsed=3){
      const ctx=canvas.getContext('2d'), art=R.art(ctx);
      const {box,oval,path}=art;
      if(R.gallery.painting(canvas,['postcards','toys'],()=>reunion(canvas,book,first,elapsed))){
        const [y,height]=[[0,310],[314,309],[628,286],[919,335]][first/4];
        ctx.save();ctx.setTransform(canvas.width/640,0,0,canvas.height/230,0,0);
        box(0,0,640,230,'#0b3040');
        ctx.drawImage(R.gallery.ready('postcards'),0,y,1254,height,0,0,640,163);
        box(0,163,640,3,'#fabb54');
        for(let i=0;i<4;i++)luggageTag(ctx,art,book,first+i);
        for(let i=0;i<4;i++)if(book.cards[first+i].toy)returnToy(ctx,first,i,y,height,elapsed);
        ctx.restore();
        return;
      }
      const mesa=first===4, heights=first===8, highwire=first===12;
      ctx.save();ctx.setTransform(canvas.width/640,0,0,canvas.height/230,0,0);ctx.lineJoin='round';
      const sky=ctx.createLinearGradient(0,0,0,156);
      sky.addColorStop(0,highwire?'#3d517c':heights?'#775872':mesa?'#bf4661':'#2295ae');
      sky.addColorStop(1,highwire?'#b3e6d4':heights?'#efa45b':mesa?'#ffdc6d':'#ffda7a');
      box(0,0,640,230,sky);
      if(mesa){
        oval(312,61,53,53,'#ffef99');
        path([0,67,0,45,99,33,120,45,135,22,183,22,193,51,271,56,310,68,
          357,49,428,47,452,15,503,15,510,32,640,20,640,67],'#81334a');
        path([0,1,207,22,410,27,640,2],'',ink,4);
        for(const [x,y] of [[63,8],[236,23],[399,27]]){
          path([x,y,x-17,y+17,x+17,y+17,x,y],'',ink,3);
          path([x-22,y+15,x+22,y+15,x+16,y+32,x-16,y+32],'#f28e28',ink,3);
          box(x-20,y+17,40,4,'#ffda60');
        }
      }else if(highwire){
        oval(437,34,29,29,'#fff0b6');
        path([0,93,0,81,104,25,147,59,211,41,298,80,356,51,401,73,534,15,640,64,640,93],'#709caa');
        path([0,91,75,63,146,78,235,54,318,92,371,86,430,65,510,82,579,46,640,73,640,95],'#3a657a');
        path([0,12,112,29,245,36,371,35,515,19,640,0],'','#253f56',3);
        for(const [x,y] of [[108,29],[242,36],[383,34],[525,18]]){
          path([x,y,x,y+16,x+12,y+16],'','#253f56',3);
          box(x-9,y+15,23,6,'#e5a64f',2,ink,2);
        }
      }else if(heights){
        oval(334,51,41,41,'#ffde8b');
        for(let i=0;i<7;i++){
          const x=42+i*98,y=24+i%3*11;
          path([x-30,0,x+24,0,x+29,y-1,x+18,y+17,x-5,y+23,x-26,y+8],
            i%2?'#bd7449':'#cf934d');
          path([x-21,6,x+18,8,x+17,13,x-21,10],'#ffe08a79');
        }
      }else{
        oval(82,69,52,52,'#ffecad');
        for(let i=0;i<9;i++)oval(86*i,108,59,32+i%3*20,'#fff0c9');
      }
      box(0,82,640,148,highwire?'#37647b':heights?'#674d80':mesa?'#148889':'#c83e29');
      box(0,86,640,12,highwire?'#254859':heights?'#493957':mesa?'#15576a':'#863035');
      box(-8,64,656,22,'#34536a',6,ink,5);box(0,65,640,6,cream);
      box(0,190,640,12,'#ffb638');box(0,202,640,28,'#752a38');
      // Four passenger windows. Shut the blind for any missing toy.
      for(let i=0;i<4;i++){
        const rescued=book.cards[first+i].toy;
        ctx.save();ctx.translate(184+i*88,143);
        box(-37,-41,74,82,rescued?'#ffda74':'#315063',12,ink,4);
        box(-32,-36,64,14,rescued?'#ffa443':'#267785',7);
        if(rescued){
          const scale=mesa||heights||highwire?1.06:1.23;
          ctx.scale(scale,scale);plush(art,R.tracks[first+i].toy);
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
      if(mesa){
        oval(0,-49,44,36,'#ffba21',ink,5);
        box(-61,-46,112,14,'#ffda46',7,ink,4);
        oval(-15,-60,19,19,'#556578',ink,4);
        oval(-15,-60,12,12,'#ffffad',ink,3);
        oval(-18,-64,5,5,'white');
      }else{
        path([-39,-29,-60,-62,-2,-80,56,-62,38,-29],'#184968',ink,5);
        box(-42,-44,84,13,'#ffbc37',4,ink,3);
        oval(-16,-29,55,8,ink);oval(0,-55,11,11,'#ffca46',ink);
        oval(3,-57,4,4,cream);
      }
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
        if(!mesa)path([x,y,x+41,29*Math.sin((i+1)*Math.PI/12),x+17,y+26],['#ffdc43','#ea4e33','#1a9f97'][i%3],ink,3);
        oval(x+31,222,4,4,'#efae5c',ink,2);
      }
      ctx.restore();
    }
    function station(canvas,book,elapsed=3){
      const ctx=canvas.getContext('2d'), art=R.art(ctx);
      const {box,oval,path,text}=art;
      const progress=reduced.matches?1:Math.min(1,elapsed/1.45);
      const ease=progress*progress*(3-2*progress);
      if(R.gallery.painting(canvas,['arrival','campers','pip','toys'],()=>station(canvas,book,elapsed))){
        ctx.save();ctx.setTransform(canvas.width/640,0,0,canvas.height/230,0,0);
        ctx.drawImage(R.gallery.ready('arrival'),0,0,640,230);
        oval(99,213,51,6,'#311b3375');
        // A final wave welcomes the campers, with a still pose in the
        // album and in reduced-motion mode.
        const wave=158+Math.min(20,progress*23);
        if(!R.troupe?.draw(ctx,'pip','full',wave,.184,102,161,.815,.085)){
          R.gallery.sprite(ctx,'idle',92,212,139,0,.5,1);
        }
        R.gallery.sprite(ctx,'conductor',575,204,76,0,.5,1);
        const campers=['cub','squirrel','bunny','raccoon'];
        // They step out from the carriage door and fan out along the platform.
        for(let i=3;i>=0;i--){
          const step=Math.min(1,Math.max(0,progress*1.4-(3-i)*.13));
          const u=step*step*(3-2*step);
          const x=121+(90+i*94)*u,base=161+44*u;
          const y=base-Math.abs(Math.sin(step*13))*Math.sin(step*Math.PI)*8;
          const h=(i===2?99:86)*(.42+.58*u),w=h*[.66,.65,.61,.79][i];
          ctx.save();ctx.globalAlpha=Math.min(1,step*7);
          oval(x,base,26,5,'#230d256b');
          R.gallery.sprite(ctx,campers[i],x,y,w,h,.5,1);
          if(book.cards[16+i].toy){
            R.gallery.sprite(ctx,R.tracks[16+i].toy,x-w*.24,y-h*.37,h*.4,h*.41,.5,.5);
          }else if(step>.92)missingToy(ctx,16+i,x,y-5,15);
          ctx.restore();
        }
        ctx.restore();
        return;
      }
      ctx.save();ctx.setTransform(canvas.width/640,0,0,canvas.height/230,0,0);ctx.lineJoin='round';
      const sky=ctx.createLinearGradient(0,0,0,150);
      sky.addColorStop(0,'#416b91');sky.addColorStop(1,'#f6d7a5');
      box(0,0,640,230,sky);
      oval(506,28,34,34,'#fff2c1');
      path([0,95,0,72,105,6,190,73,276,22,360,81,461,8,640,86,640,111],'#819cb4');
      path([63,30,105,6,143,40,112,29,101,42,90,26,78,42],'#edf5ee');
      path([417,45,461,8,506,46,476,35,463,49,447,37,433,50],'#f3f7f0');
      path([0,120,36,91,80,112,139,79,216,121,313,92,394,129,512,81,640,116,640,150],'#aac5c6');
      box(18,76,235,97,'#b44a37',5,ink,4);
      path([6,78,135,31,264,78],'#394d68',ink,4);
      path([6,78,135,31,264,78,253,67,135,21,17,67],'#ffefd6',ink,2);
      box(37,82,197,25,'#fff2cf',3,ink,3);text('SUMMIT STATION',136,95,16,ink,'');
      box(43,119,48,45,'#eaba6e',4,ink,3);box(100,116,71,56,'#274e6a',3,ink,3);
      box(178,119,48,45,'#eaba6e',4,ink,3);
      path([67,119,67,163,43,141,91,141],'',ink,2);
      path([202,119,202,163,178,141,226,141],'',ink,2);
      for(const x of [296,365,485,553]){oval(x,174,21,21,'#3a4254',ink,4);oval(x,174,13,13,'#926a58',ink,2);}
      box(253,98,233,68,'#287a80',6,ink,4);box(250,95,241,13,'#f6bb5d',3,ink,3);
      for(const x of [269,315,361])box(x,117,36,31,'#ffdf92',5,ink,3);
      box(405,111,59,56,'#263a4a',5,ink,4);box(413,159,44,8,'#bc8551',2,ink,2);
      box(482,115,103,46,'#bd5134',6,ink,4);box(557,88,48,76,'#245e70',5,ink,4);
      box(564,96,34,26,'#ffe4ac',4,ink,2);box(573,78,17,10,'#dca94e',2,ink,3);
      box(498,94,15,23,'#765047',2,ink,3);box(494,90,23,7,'#263a4a',2,ink,3);
      oval(593,135,9,9,'#ffe9a3',ink,3);
      for(let i=0;i<3;i++)oval(503+i*12,80-i*8,14+i*5,7+i*3,'#fff6df9a');
      path([0,179,640,179,640,230,0,230],'#c3ae8a',ink,4);
      box(0,177,640,7,'#ffedbb',0,ink,2);box(0,219,640,11,'#35485b',0,ink,2);
      for(let x=0;x<640;x+=42)path([x,186,x+22,219],'','#7c776a55',2);
      // The final four campers disembark with the toys actually returned.
      for(let i=0;i<4;i++){
        const target=214+i*87, x=434+(target-434)*ease;
        const y=191-12*Math.sin(progress*Math.PI);
        ctx.save();ctx.translate(x,y);
        oval(0,19,24,5,'#25384845');
        const coat=['#c84c39','#326e8b','#b67a35','#377b68'][i];
        for(const d of [-1,1])box(d*10-5,2+Math.sin(progress*15+i+d)*4,11,15,'#213849',3,ink,2);
        box(-18,-22,36,31,coat,10,ink,3);
        oval(0,-36,17,16,'#d59c72',ink,3);box(-20,-49,40,12,coat,4,ink,2);
        oval(-6,-35,2,2,ink);oval(6,-35,2,2,ink);
        if(book.cards[16+i].toy){ctx.save();ctx.translate(7,-6);ctx.scale(.49,.49);plush(art,R.tracks[16+i].toy);ctx.restore();}
        else path([-12,-8,-2,1,9,-8],'','#eed5a7',5);
        ctx.restore();
      }
      ctx.save();ctx.translate(80,211);ctx.scale(1.25,1.25);pip({x:0,y:0,face:1,time:0,vx:0},ctx,art);ctx.restore();
      for(let i=0;i<14;i++){
        const x=14+i*46,y=6+18*Math.sin(i*Math.PI/13);
        path([x,y,x+46,6+18*Math.sin((i+1)*Math.PI/13),x+20,y+20],['#e65b46','#fbd06a','#42b2ab'][i%3],ink,2);
      }
      ctx.restore();
    }
    const splashes={
      wall:['impact',234,.35,-77],crate:['impact',152,.28,-29],
      floor:['impact',205,.3,0],skylight:['impact',190,.29,0],
      wing:['arc',165,.36,-39],toy:['confetti',191,.52,0],
      waxplug:['splash',132,.32,-27],waxdrum:['splash',136,.34,-26],
      honey:['splash',149,.31,0],vent:['steam',147,.35,16],
      sledcatch:['powder',165,.32,-18],pedal:['streak',161,.26,-38],
      finish:['confetti',265,.64,-66]
    };
    function burst(e){
      pilot?.mark(e.kind,clock);
      if(reduced.matches)return;
      const splash=e.kind==='ticket'&&e.count===3?splashes.toy:splashes[e.kind];
      if(splash){
        const [image,size,life,dy]=splash;
        particles.push({image,size,life,total:life,x:e.x,y:e.y+dy});
      }
      if(e.kind==='ticket'||e.kind==='wing'){
        const jump=e.kind==='wing',count=jump?14:7;
        for(let j=0;j<count;j++){
          const k=j*Math.PI*2/count;
          particles.push({x:e.x,y:e.y,vx:Math.cos(k)*195,vy:Math.sin(k)*135-(jump?15:89),
            life:.25+(j%3)*.055,color:j%2?'#fffbe1':'#ffc83e',angle:k,star:true});
        }
        if(jump)particles.push({halo:true,x:e.x,y:e.y,life:.24});
        return;
      }
      if(['stick','honey','waxdrum','waxplug'].includes(e.kind)){
        particles.push({honey:e.kind==='waxplug'?'waxdrum':e.kind,x:e.x,y:e.y,life:.28});
        if(e.kind==='waxdrum')rebound=.32;
        return;
      }
      if(e.kind==='pedal'){
        particles.push({brakeFlash:true,x:e.x,y:e.y,life:brakeFlashSeconds});
        for(const direction of [-1,1])for(let i=0;i<4;i++){
          particles.push({spark:true,x:e.x+direction*(9+6*i),y:e.y-3,
            vx:direction*(95+35*i),vy:-55-i*22,life:.14+i*.025,
            angle:direction*(.1-i*.065),spin:direction*1.8,color:i%2?'#ffd895':'#fff7d7'});
        }
        return;
      }
      // The solver can send a hard landing after pressing the brake in the same step.
      if(e.kind==='land' && particles.some(p=>p.brakeFlash && p.life===brakeFlashSeconds && p.x===e.x && p.y===e.y))return;
      if(e.kind==='vent'){
        particles.push({passGlint:true,x:e.x,y:e.y,sign:1,life:.3});
        for(let i=0;i<16;i++){
          const angle=i*Math.PI/8;
          particles.push({x:e.x+Math.cos(angle)*22,y:e.y-5,vx:Math.cos(angle)*145,
            vy:-130-i%5*38,life:.35+i%4*.07,color:'#eef9e9',angle});
        }
        rebound=.32;
        return;
      }
      if(['sledcatch','sledfork'].includes(e.kind)){
        particles.push({passGlint:true,x:e.x,y:e.y,sign:-1,life:.24});
        for(let i=0;i<12;i++)particles.push({x:e.x+20-i*6,y:e.y-4,
          vx:110-i*26,vy:-65-i%4*31,life:.22+i%3*.08,color:i%2?'#d5f6ff':'#fffefa',angle:i});
        if(e.kind==='sledcatch')rebound=.2;
        return;
      }
      if(['hook','windland','windplate','gustgate'].includes(e.kind)){
        const underside=e.kind==='windland'||e.kind==='windplate';
        const sign=underside?1:-1;
        particles.push({passGlint:true,x:e.x,y:e.y,sign,life:.24});
        for(let i=0;i<7;i++){
          particles.push({x:e.x+19-i*7,y:e.y+sign*6,vx:125-i*37,vy:sign*(65+i%3*35),
            life:.16+i%3*.06,color:i%2?'#88efe6':'#fff3ab',angle:i});
        }
        if(e.kind==='hook'||e.kind==='windland')rebound=.26;
        return;
      }
      if(e.kind==='beetle'){
        rebound=.32;
        particles.push({beetleGlint:true,x:e.x,y:e.y,life:.16});
        for(let i=0;i<9;i++){
          particles.push({x:e.x+22-i*4,y:e.y-5,vx:150-i*37,vy:-112-i%3*33,
            life:.25+i%3*.07,color:i%2?'#ffdd6f':'#ecbaf2',angle:i});
        }
        return;
      }
      if(['tip','catch','launch','skylight'].includes(e.kind)){
        const roof=e.kind==='skylight';
        if(!roof)rebound=.32;
        particles.push({flare:e.kind,x:e.x,y:e.y,life:.36});
        if(roof){
          // The leading fragments must outrun Pip so his silhouette stays clear.
          for(let i=0;i<17;i++){
            const right=i%3===1, side=right?1:-1, k=i*2.4;
            particles.push({x:e.x+side*(60+22*Math.abs(Math.cos(k)))+(i===1?53:0),y:e.y,
              vx:right?510+Math.sin(k)*73:-125+142*Math.cos(k),vy:i===1?-620:-90-428*Math.abs(Math.cos(k)),
              depth:i===0 ? 1.04 : i===1 ? .81 : .32+.48*Math.abs(Math.sin(i*9)),
              life:.44+i%5*.07,angle:k,plank:i<2?side:0,floor:true,spin:side*(3+i%5),
              color:i%3?'#ffbb39':cream});
          }
        }
        return;
      }
      const floor=e.kind==='floor', spring=e.kind==='spring';
      if(e.kind==='kick'){
        particles.push({kick:true,x:e.x,y:e.y,life:.32});
        return;
      }
      if(spring){
        rebound=.32;
        particles.push({shock:true,x:e.x,y:e.y,life:.28});
        return;
      }
      if(floor){
        for(const sign of [-1,1]){
          particles.push({plank:sign,x:e.x+sign*46,y:e.y,life:.75,
            vx:sign*300,vy:sign===1?-235:-335,angle:0});
        }
      }
      if(['floor','drum','wall','crate'].includes(e.kind)){
        particles.push({halo:true,x:e.x,y:e.y,life:.24});
      }
      const colors=e.kind==='finish'?['#ffdc53','#fc6547','#2abdb0','#fff8bd']:
        floor?['#ffe77e','#dc8931','#ffb82e','#ffec9f']:
        e.kind==='toy' ? ['#fffbc1','#ffce39']:['#ec8636','#96472b','#ffcf71'];
      const count=e.kind==='finish'?68:floor?24:e.kind==='wall'?28:e.kind==='crate'?15:7;
      for(let i=0;i<count;i++){
        const k=i*2.4;
        particles.push({x:e.x+(floor?Math.sin(k)*70:0),y:e.y-(e.kind==='wall'?i*5:0),vx:Math.sin(k)*235,
          vy:-100-(i%7)*52,life:e.kind==='finish'?1.5:floor ? .72 : .48,
          color:colors[i%colors.length],angle:k,floor,star:e.kind==='toy',landing:e.kind==='land'});
      }
    }
    function recoil(p,t){
      const drum=t.platforms.find(d=>d.kind==='spring'&&p.x>=d.x&&p.x<=d.x+d.w);
      if(!drum)return;
      const [[x,y],[u,v]]=drum.points;
      c.translate(p.x,p.y);c.rotate(Math.atan2(v-y,u-x));
      const age=1-p.life/.28;
      // A warm pool of light briefly spills across the struck drum and Pip.
      c.save();c.globalAlpha*=(1-age)**2;c.globalCompositeOperation='screen';
      R.gallery.light(c,0,-8,99,'#fffbd2','#ff9a3000','#ffd95c88',.45,2/99);c.restore();
      // These open arcs originate on the struck face, never below the rim.
      for(let i=0;i<2;i++){
        const w=28+age*48-i*14, h=14+age*65-i*16;
        c.beginPath();c.moveTo(-w,-5);c.quadraticCurveTo(0,-h*2,w,-5);
        c.lineWidth=6;c.strokeStyle=i?cream:'#51ffe0';c.stroke();
      }
      c.scale(1-age,1-age);
      path([-57,-3,-35,-12,-44,-34,-17,-19,-8,-53,9,-22,40,-41,31,-14,59,-4],cream);
      path([-29,-4,-21,-18,-8,-11,0,-31,7,-10,29,-21,22,-4],'#ffb939');
    }
    function ricochet(p){
      const k=1-p.life/.32;
      c.translate(p.x,p.y);
      // One hot edge on the wall. Fragments fan out into open space.
      c.save();c.globalAlpha*=1-k;
      for(let i=0;i<4;i++){
        const x=-10-i*4-k*(18+i*9),y=6-i*5-k*(4+i*24),r=8+k*(9+i*3);
        oval(x,y,r,r,'#633d54b0');
        oval(x-2,y+4,r*.8,r*.65,'#fab67f7d');
      }
      c.restore();
      c.globalAlpha*=(1-k);
      R.gallery.light(c,0,0,90,'#ffffcf','#57ffe400','#5effe880',.45);
      const w=1-k;
      path([0,-66*w,-13*w,-25*w,-42*w,-72*w,-21*w,-3*w,-51*w,-6*w,-18*w,8*w,0,18*w],cream);
      for(let i=0;i<6;i++){
        c.save();c.rotate(i*.29-.06);
        c.translate(-17-k*(38+i*18),0);
        path([-8,0,7,-3,21,0,6,3],i%2?'#ffbc35':'#a3fff0',ink,1.5);
        if(i>1)oval(-14-22*k,3,3,2,cream);
        c.restore();
      }
    }
    let launchPuff;
    function flare(p){
      const k=1-p.life/.36,launch=p.flare==='launch',roof=p.flare==='skylight';
      const cool=p.flare==='catch';
      c.translate(p.x,p.y);
      c.globalAlpha*=1-k*k;
      c.save();c.globalCompositeOperation='screen';
      R.gallery.light(c,0,0,112,'#ffffca','#ffb92800',cool?'#56fff894':'#ffb92894',.38);
      c.restore();
      if(launch){
        // A shaded curl peels off the lip and stretches into sunlit motes.
        if(!launchPuff){
          launchPuff=document.createElement('canvas');
          launchPuff.width=96;launchPuff.height=64;
          const brush=launchPuff.getContext('2d',{willReadFrequently:true});
          const light=brush.createLinearGradient(0,0,0,64);
          light.addColorStop(0,'#fffdddce');light.addColorStop(.44,'#ffce8994');
          light.addColorStop(1,'#87304944');
          brush.fillStyle=light;
          brush.beginPath();brush.ellipse(48,32,48,32,0,0,Math.PI*2);brush.fill();
        }
        c.save();c.rotate(-.69);
        for(let i=0;i<20;i++){
          const u=i/20, f=1-u, x=12-(99+72*k)*u;
          const y=-6-k*(24+38*u)+Math.sin(i*4.5)*(7+u*20);
          const r=(12+Math.sin(i*7)*5)*f*f*(1+k);
          c.drawImage(launchPuff,x-r*1.55,y-r,r*3.1,r*2);
          oval(x+r*.2,y-r*.68,r*.85,r*.24,'#fff9d79e');
          path([x-8*f,y-12,x+2*f,y-14,x+6*f,y-12,x,y-11],i%3?cream:'#f99a40');
        }
        c.restore();
      }else if(roof){
        for(let i=0;i<12;i++){
          const u=i/12, radius=(13+8*Math.cos(4*i))*(1+.45*k);
          const x=Math.sin(i*7)*k*79, y=-k*(123*u+22);
          oval(x,y,radius,radius,'#9b55354c');
          oval(x,y-4,radius*.94,radius*.9,'#ffedbba6');
          oval(x+radius*.25,y-8,radius*.68,radius*.63,'#fffaed9b');
          for(let j=0;j<3;j++){
            oval(x+28*Math.sin(i+j*5),y+21*Math.cos(2*i+j*7),1+j,1+j,cream);
          }
        }
      }
      // Hot flecks follow the metal impact. Near sparks have a bolder edge.
      const n=roof?5:12;
      for(let i=0;i<n;i++){
        const angle=launch ? -.1+i*.094 : .26+(i+.27*Math.sin(i*7))*2.62/(n-1);
        const reach=22+k*(80+Math.cos(i*4)*52),length=(1-k)*(17+8*Math.sin(i*5));
        c.save();c.translate(-reach*Math.cos(angle),-reach*Math.sin(angle)+k*k*24);
        const depth=.38+.72*Math.abs(Math.sin(4*i));
        c.scale(depth,depth);c.globalAlpha*=Math.min(1,depth+.16);
        c.rotate(angle-.37*k);
        path([-length,0,0,-4,length,0,1,4],cool?'#78ffeb':'#ffbf20',ink,1.5);
        path([-length*.8,0,0,-2,length*.55,0,0,2],cream);
        if(i%3)oval(12+length,0,3,2,cream);
        c.restore();
      }
    }
    let waxReflection;
    function waxSkim(t){
      const reach=23+100*t;
      // Stretch the glint with the skim. The drum only needs one texture.
      if(!waxReflection){
        waxReflection=document.createElement('canvas');
        waxReflection.width=300;waxReflection.height=28;
        const brush=waxReflection.getContext('2d',{willReadFrequently:true});
        const reflect=brush.createLinearGradient(0,0,300,0);
        reflect.addColorStop(0,'#cf842500');reflect.addColorStop(.58,'#ffca7466');
        reflect.addColorStop(.88,'#fff2adbd');reflect.addColorStop(1,'#69edcd00');
        brush.fillStyle=reflect;
        brush.beginPath();brush.ellipse(150,14,150,14,0,0,Math.PI*2);brush.fill();
        brush.beginPath();brush.moveTo(0,14);brush.lineTo(92,8);
        brush.lineTo(262,4);brush.lineTo(298,10);brush.lineTo(248,10);
        brush.closePath();brush.fill();
      }
      c.drawImage(waxReflection,-reach,-9,reach+26,14);
      // A loaded drum throws a low fan of wax in the opposite direction to Pip.
      for(let i=0;i<6;i++){
        const x=-10-t*(78+i*15), y=-6-i*2.4-t*(24+i*6)*(1-t)*2.4;
        const r=(4+i%3)*(.9-.6*t), length=r*(1.7+.9*t);
        c.save();c.translate(x,y);c.rotate((i-2)*.065+.24*t);
        path([-length,0,-r,-r*.48,r*.8,-r*.62,length*.7,0,r*.6,r*.45,-r,r*.36],
          i%3?'#e69c4892':'#ffd785bf');
        path([-length*.45,-r*.09,r*.75,-r*.44],'','#fff3c6b0',1.4);
        c.restore();
      }
    }
    function honeySplash(p){
      const t=1-p.life/.28, spring=p.honey==='honey';
      c.translate(p.x,p.y);
      c.globalAlpha*=1-t;
      if(p.honey==='waxdrum'){waxSkim(t);return;}
      R.gallery.light(c,0,0,55,'#fff9cb','#ffaf3200','#ffbe487d',.35,2/55);
      for(let i=0;i<8;i++){
        const angle=spring?1.2+i*.32:1.35+i*.2;
        const reach=11+t*(30+i%3*14);
        c.save();c.translate(Math.cos(angle)*reach,Math.sin(angle)*-reach+t*t*24);
        c.rotate(-angle);
        const r=(1-t)*(4+i%3);
        path([-r*2,0,0,-r,r*.9,-r*.5,r*1.3,0,r*.9,r*.5,0,r],'#ffbb4d','#a2542a',1.5);
        oval(0,-r*.3,r*.57,r*.23,cream);
        c.restore();
      }
    }
    function spray(elapsed,t){
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.life-=elapsed;
        if(p.life<=0){particles.splice(i,1);continue;}
        c.save();c.globalAlpha=Math.min(1,p.life/.16);
        if(p.image){
          const age=1-p.life/p.total,w=p.size*(.48+.68*Math.sqrt(age));
          c.globalAlpha*=1-age*.46;
          sprite(p.image,p.x,p.y-age*32,w,0,.5,.5);
        }
        else if(p.shock)recoil(p,t);
        else if(p.flare)flare(p);
        else if(p.kick)ricochet(p);
        else if(p.honey)honeySplash(p);
        else if(p.brakeFlash){
          const span=20+(brakeFlashSeconds-p.life)*270;
          oval(p.x,p.y-1,span,5,'#ffb84f58');
          path([p.x-span,p.y,p.x-8,p.y-3,p.x+8,p.y-3,p.x+span,p.y],'','#fff2bd',2.5);
        }
        else if(p.beetleGlint){
          const reach=18+(.16-p.life)*125;
          path([p.x-reach,p.y+2,p.x-9,p.y-1,p.x+4,p.y-5,p.x+reach,p.y-3],
            '',cream,1.8);
        } else if(p.passGlint){
          const span=10+(.24-p.life)*150;
          const {x,y,sign}=p;
          oval(x,y+3*sign,span,8,'#a3f8ed35');
          path([x-span,y,x-7,y+sign*3,x,y+sign*10,x+4,y+sign*3,x+span,y],'','#d9fffa',2);
        } else if(p.halo){
          const r=99-p.life*270;
          oval(p.x,p.y,r,r*.38,'#ffcc4d25',cream,p.life*32);
        } else {
          p.x+=p.vx*elapsed;p.y+=p.vy*elapsed;p.vy+=970*elapsed;p.angle+=elapsed*(p.spin||6);
          c.translate(p.x,p.y);c.scale(p.plank||1,1);c.rotate(p.angle);
          if(p.depth){
            c.scale(p.depth,p.depth);
            c.globalAlpha*=Math.min(1,p.depth+.25);
          }
          if(p.plank){
            path([-35,-9,31,-9,31,9,-34,9,-17,3,-27,0,-13,-3],'#cf7330',ink,3);
            box(-13,-7,42,4,'#ffd37c');oval(23,2,3,3,ink);
          }
          else if(p.floor)path([-17,1,-2,-3,16,-1,0,2],p.color,'#883a24',1.5);
          else if(p.star){
            if(!sprite('star',0,0,29,29,.5,.5))
              path([0,-13,3,-3,10,0,3,3,0,13,-3,3,-10,0,-3,-3],p.color,ink,1.5);
          }
          else if(p.spark)path([-9,0,0,-1.5,6,0,0,1.5],p.color);
          else if(p.landing && t.shadowRun)oval(0,0,5,2.5,'#d4edf6');
          else box(-8,-3,16,7,p.color,2);
        }
        c.restore();
      }
    }
    // Align the tapered streamers to the velocity, leaving the landing point clear.
    function trail(s){
      c.save();c.translate(s.x,s.y-26);c.rotate(Math.atan2(s.vy,s.vx));
      c.globalAlpha=.94;
      path([-105,0,-11,-24,-11,24],'#ff652f');
      path([-84,0,-15,-15,-15,15],cream);
      for(const d of [-1,1]){
        const tip=-96-17*Math.sin(clock*42+d);
        path([tip,d*23,-10,d*20,-17,d*26],cream);
      }
      c.restore();
    }
    // Replay a short section of the actual flight arc as a tapered streak.
    function reboundWake(s){
      const color=s.stickyFlight?'honey':s.kicking?'wall':null;
      if(color!==trailColor)wake.length=0;
      trailColor=color;
      if(!color || reduced.matches){wake.length=0;return;}
      const honey=color==='honey', duration=honey ? .22 : .36;
      if(!wake.length || wake[wake.length-1].time!==s.time){
        const speed=Math.hypot(s.vx,s.vy)||1;
        wake.push({x:s.x,y:s.y-26,time:s.time,nx:s.vy/speed,ny:-s.vx/speed});
      }
      while(wake.length && s.time-wake[0].time>duration)wake.shift();
      if(wake.length<2)return;
      function ribbon(low,high,color){
        const edge=[],back=[];
        for(const p of wake){
          const u=1-(s.time-p.time)/duration;
          edge.push(p.x+p.nx*low*u,p.y+p.ny*low*u);
          back.push(p.y+p.ny*high*u,p.x+p.nx*high*u);
        }
        path(edge.concat(back.reverse()),color);
      }
      ribbon(-17,16,honey?'#9d512a99':'#09666dcc');
      ribbon(-13,13,honey?'#f19d2e':'#4cf9dc');
      ribbon(-5,9,cream);
      ribbon(21,25,'#fffde1');
    }
    function oreWheel(s,track,view){
      const {wheel,platforms}=track;
      const x=s.wheelX,r=wheel.radius;
      const rail=platforms.find(p=>p.kind==='rail' && x>=p.x && x<=p.x+p.w);
      c.save();c.translate(x,wheel.y);
      c.scale(r/104,r/104);
      if(rail){
        const left=Math.max(-84,rail.x-x),right=Math.min(84,rail.x+rail.w-x);
        oval((left+right)/2,104,(right-left)/2,6,'#230d2ab0');
      }
      if(R.gallery.ready('machines')){
        c.save();c.rotate(x/r);
        sprite('wheel',0,0,216,212,.5,.5);
        c.restore();
      }else{
        const steel=c.createLinearGradient(-35,-94,35,98);
        for(const [at,color] of [[0,'#ffdc97'],[.2,'#c86835'],[.37,'#8f3737'],[.86,'#60253a'],[1,'#f79542']])
          steel.addColorStop(at,color);
        oval(0,0,102,102,steel,ink,5);
        oval(0,0,90,90,'#4c3c54',ink,5);
        // Track rotation by distance travelled, including through pauses.
        c.save();c.rotate(x/r);
        for(let i=0;i<8;i++){
          c.rotate(Math.PI/4);
          path([-27,-77,-12,-88,14,-85,28,-78,10,-29,-12,-26],i%2?'#664a68':'#37324e',ink,3);
          path([-25,-73,-12,-84,14,-82,5,-69],'#9a7992');
          path([5,-69,14,-82,24,-76,10,-36],'#38243c');
          path([-13,-69,-5,-76,2,-71,-3,-52],'#f09c43');
          path([-13,-69,-5,-76,-3,-66],'#ffea84');
          path([-36,-81,-21,-87,-5,-27,-20,-24],'#b95430',ink,4);
          path([-36,-81,-30,-83,-15,-34],'#ffb850');
          oval(0,-96,4,4,'#ffd584',ink,2);
          const chip=i%3===1?20:-16;
          path([chip-8,-97,chip+3,-98,chip+9,-93,chip+1,-95,chip-3,-92],ink);
          path([chip-6,-94,chip-3,-92,chip+4,-95],'','#ffc973',2);
        }
        oval(0,0,39,39,'#c44a28',ink,5);oval(0,0,30,30,'#ffab3a',ink,4);
        path([0,-22,19,-11,19,11,0,22,-19,11,-19,-11],'#594764',ink,3);
        path([-18,-10,0,-21,19,-10,11,-5,-9,-3],'#ac8d8b');
        oval(0,0,8,8,ink);
        c.restore();
      }
      // Match the lantern spacing and parallax in the tunnel.
      const offset=x-view*.41;
      const lamp=offset-(offset<880?203:1556);
      const sunshine=Math.max(0,Math.min(1,(offset-1690)/150));
      const shine=Math.max(sunshine,1-Math.abs(lamp)/195);
      c.save();c.rotate(shine*(sunshine ? .45 : -lamp/392));
      c.beginPath();c.arc(0,0,99,-2.28,-1.02);c.lineWidth=3+3*shine;c.strokeStyle=cream;c.stroke();
      c.globalAlpha=shine;
      R.gallery.light(c,0,-95,61,'#fffac4','#ffb75a00');c.restore();
      if(s.wheelSpeed>0 && !reduced.matches){
        // Over a pit the lower guide rollers strike metal.
        if(!rail)c.translate(-27,62);
        c.globalAlpha=.78+.19*Math.sin(x/28);
        c.save();c.translate(3,100);c.scale(1,.65);
        R.gallery.light(c,0,0,68,'#fff892','#ff512500');c.restore();
        for(let i=0;i<11;i++){
          const age=(Math.abs(x)/168+i*.38)%1;
          const dx=-age*(88+i*6), y=101-4*age*(1-age)*(10+i%4*12);
          path([dx,y,dx+29,y+2,dx+20,y+5],i%2?'#ff9624':cream);
        }
      }
      c.restore();
    }
    function glint(x,y,r){
      path([x-r,y,x-r*.2,y-r*.22,x,y-r*1.25,x+r*.19,y-r*.2,
        x+r,y,x+r*.19,y+r*.2,x,y+r*1.25,x-r*.2,y+r*.2],'#fffde8','#eda333',1);
    }
    function tickets(s,t,view,w){
      const set=R.ticketLine(t,s);
      if(s.tickets===7||set[0][0]>view+w+80||set[2][0]<view-70)return;
      if(t.gold && !s.tickets){
        const [start,end]=t.gold,y=t.platforms[0].y;
        if(!sprite('goldPlate',start,y-1,end-start,31))
          box(start,y,end-start,28,'#ffcb5b',4,'#482418',3);
        box(start+3,y,end-start-6,3,'#fff79f',2);
        const arrows=Math.max(1,Math.round((end-start)/34));
        for(let i=0;i<arrows;i++){
          const x=start+(end-start)*(.08+.84*(i+.5)/arrows);
          path([x-8,y+20,x,y+11,x+8,y+20],'','#58251c',5);
        }
        sprite('wing',(start+end)/2,y+45,51,30,.5,.5);
      }
      c.save();c.lineCap='round';
      for(let n=0;n<2;n++){
        if(s.tickets&(2<<n))continue;
        const [x,y]=set[n],[a,b]=set[n+1];
        for(let j=1;j<10;j++){
          const f=j/10,dx=x+(a-x)*f,dy=y+(b-y)*f-Math.sin(Math.PI*f)*12;
          oval(dx,dy,3.5,3.5,'#ffdc64','#8d4c22',1);
        }
      }
      for(let n=0;n<3;n++){
        if(s.tickets&(1<<n))continue;
        const [x,y]=set[n],k=reduced.matches?0:Math.sin(clock*4+n*1.7);
        // On the boiler, the piston provides the motion of the strip.
        c.save();c.translate(x,t.ticketVent!=null?y:y+k*3);c.rotate(n===0?-.09:n===1?-.3:.13);
        R.gallery.light(c,0,0,47,'#fff0a8','#ffbf1000','#ffb9388e',.52,10/47);
        const width=n?53:72,h=n?34:44;
        if(!sprite(n?'ticket':'wing',0,0,width+2,h+2,.5,.5)){
          box(-width*.5,-h*.5,width,h,'#ffcc52',6,'#612911',3);
          a.text('★',0,0,24,ink,'');
        }
        glint(width*.39,-h*.47,8+3*k);
        c.restore();
      }
      c.restore();
    }
    function ghost(s,run){
      if(!run || s.fromSave || s.falls || s.done)return;
      const pose=R.ghostAt(run,s.ticks);
      if(!pose)return;
      const distance=Math.hypot(s.x-pose.x,s.y-pose.y);
      if(distance<33)return;
      c.save();c.translate(pose.x,pose.y);c.scale(pose.face,1);
      c.globalAlpha=.53*Math.min(1,(distance-32)/62);
      oval(0,-30,32,32,'#17f1ee','#edfcff',3);
      sprite('curl',0,-30,56,56,.5,.5);
      c.restore();
    }
    function airborneShadow(s){
      if(s.stuck||s.braced||s.inverted||s.windLift)return;
      const deck=R.below(s);
      if(!deck)return;
      const {p,y}=deck;
      const gap=y-s.y;
      if(gap>309)return;
      const left=R.left(p,s.time,s);
      const slope=p.kind==='sled'?a.sledSlope(R.tracks[s.index],s):
        R.surface(p,s.x,s)-R.surface(p,s.x-1,s);
      c.save();
      c.beginPath();c.rect(left,-1000,p.w,2500);c.clip();
      c.translate(s.x,y);c.rotate(Math.atan(slope));
      c.globalAlpha=Math.min(1,(310-gap)/169);
      c.scale(1,.225);
      const r=37+Math.min(gap*.05,14);
      R.gallery.light(c,0,0,r,'#201529c2','#26142a00','#240f289b',.46);
      if(gap<127){
        c.globalAlpha=1-gap/127;
        oval(0,0,s.rolling?16:23,10,'#210e269c');
      }
      c.restore();
    }
    const signs={
      jump:['↑','JUMP'],roll:['↓','ROLL'],right:['→','RIGHT'],left:['←','LEFT'],
      release:['','ROLL'],lift:['','JUMP']
    };
    function prompt(s,view,w,headroom,zoom){
      if(!renderer.signals||s.done)return;
      const cue=R.signal(s);
      const action=cue.action||(cue.bonus?'lift':'');
      if(!action)return;
      const release=action==='release'||action==='lift';

      // Keep the sign legible on a narrow handset, including near the
      // apex. Behind the ears leaves the landing clear in front of Pip.
      const k=Math.min(1.7,Math.max(1,354/(canvas.clientHeight*zoom)));
      let x=s.x-view-20*s.face,y=s.y+headroom+(s.inverted?1:-1)*(107+k*17);
      let above=true;
      if(y<29*k || y>540/zoom-27*k){
        above=false;
        x=s.x-view-(69*k+43)*s.face;
        y=Math.min(540/zoom-25*k,Math.max(25*k,s.y+headroom-33));
      }
      const margin=57*k;
      if(!above&&(x<margin||x>w-margin))x=s.x-view+(69*k+43)*s.face;
      return {x:Math.max(margin,Math.min(w-margin,x))+view,y:y-headroom,
        k,above,action,release,bonus:cue.bonus};
    }
    function drawSign(sign,s){
      const {x,y,k,above,action,release,bonus}=sign;
      const [icon,word]=signs[action];
      const trim=release?'#ffd5ad':bonus?'#fff7b4':'#bbfff1';
      const metal=release?'#e76341':bonus?'#feba32':'#48f6ca';
      const bed=release?'#861c10':bonus?'#854408':'#00584f';
      c.save();c.translate(x,y);c.scale(k,k);
      if(above){
        const d=s.inverted?-1:1;
        path([-9,16*d,0,29*d,9,16*d],'#ffdc89',ink,3);
      }
      box(-53,-20,106,40,'#6a3423',20,'#1c1626',3);
      box(-52,-19,104,37,trim,19);
      box(-50,-17,100,33,bed,17);
      c.textBaseline='middle';c.textAlign='center';
      if(release){
        c.lineWidth=1.7;c.strokeStyle='#ffbf85';c.setLineDash([3,3]);
        c.beginPath();c.roundRect(-47,-14,94,28,14);c.stroke();
        c.fillStyle='#fff4de';
        c.font='bold 15px "Trebuchet MS",Arial,sans-serif';
        c.fillText('Release '+(action==='release'?'Roll':'Jump'),0,0,84);
      }else{
        oval(-33,0,13,13,metal,'#342022',1.6);
        c.font='bold 22px Arial';c.fillStyle='#061d28';c.fillText(icon,-33,0);
        c.font='bold 17px "Trebuchet MS",Arial,sans-serif';c.fillStyle='#fffbdb';
        c.fillText(word,12,0,57);
      }
      c.restore();
    }
    function foreground(s,view,w,height){
      if(reduced.matches || s.index===18 || s.index===13)return;
      const sets=[['blossom','poppy','yucca'],['amethyst','gold','boxes'],
        ['daisies','lupine','daisies'],['lupine','boulder','lupine'],['fir','boulder','fir']];
      const set=sets[Math.floor(s.index/4)], offset=view*1.22;
      for(let i=Math.floor(offset/480)-1;i<=(offset+w+170)/480;i++){
        const x=i*480-offset+16+106*Math.sin(i*57);
        const width=182+Math.cos(i*71)*65;
        // Protect the low route and the rider from crossing silhouettes.
        const gap=Math.abs(s.x-view-x);
        if(gap<width*.55&&s.y>height-125)continue;
        const opening=s.index===0&&i===0;
        const lift=opening?111:Math.min(50,width*.39),name=set[Math.abs(i)%3];
        sprite(name,x+(opening?50:0),height-lift,opening?338:width,0,.5);
      }
    }
    // Fixed per-stage framing keeps Pip's ears clear of the HUD at the
    // apex without tracking every vertical change or bobbing on a lift.
    const framing={
      1:[1,12], 2:[.96,20], 4:[1,8], 8:[.85,110],
      10:[.91,43], 13:[.9,28], 18:[.9,46], 19:[.82,76]
    };
    function draw(s,elapsed,run){
      const width=Math.round(540*canvas.clientWidth/canvas.clientHeight);
      if(!Number.isFinite(width)||!width)return;
      const scale=Math.min(2,Math.max(1,window.devicePixelRatio*canvas.clientHeight/540));
      if(canvas.width!==Math.round(width*scale)||canvas.height!==Math.round(540*scale)){
        canvas.width=Math.round(width*scale);canvas.height=Math.round(540*scale);
      }
      const finale=s.index===19;
      const [zoom,headroom]=framing[s.index]||[s.index>=11 ? .9 : 1,0];
      const w=width/zoom, magnification=scale*zoom;
      c.setTransform(magnification,0,0,magnification,0,0);c.lineJoin='round';
      clock+=elapsed;
      const t=R.tracks[s.index];
      // Ease ahead before Teddy so the moving roof enters even a portrait view.
      const lead=s.index ? 0 : Math.min(1,Math.max(0,(s.x-1920)/460));
      const ahead=Math.max(0,Math.min(w*.14,558-w*.72))*(s.index>=12 ? 1 : lead);
      const rightEdge=t.end+(s.index===3?270:85); // keep the coupling visible
      let camera=finale ? s.x-w*(.5-.16*Math.max(-1,Math.min(1,s.vx/460))) : s.x-w*.28+ahead;
      if(s.index===4){
        // Keep the targeted wall and its landing together until the rebound ends.
        for(const f of t.faces){
          if(s.x>f.x || (!s.kicking && s.y<=f.top))continue;
          const near=Math.max(0,1-(f.x-s.x)/(s.kicking?165:370));
          camera-=Math.max(0,320-w*.28)*(s.kicking?near:near*near*(3-2*near));
        }
        const [takeoff]=t.strips[0];
        const approach=Math.max(0,1-Math.abs(s.x-takeoff)/330);
        camera+=Math.max(0,Math.min(w*.14,505-w*.72))*approach;
      }
      if(t.wheel)camera-=Math.max(0,Math.min(w*.105,285-w*.28));
      const view=Math.max(0,Math.min(camera,rightEdge-w));
      const sign=prompt(s,view,w,headroom,zoom);
      a.world(s,clock,view,w,headroom,zoom,sign);
      c.save(); c.translate(-view,headroom);
      if(t.wheel && Number.isFinite(s.wheelX))oreWheel(s,t,view);
      tickets(s,t,view,w);
      ghost(s,run);
      if(!s.toy)toy(t,s);
      const support=t.platforms[s.ground];
      const slope=support?.kind==='sled'?a.sledSlope(t,s):support && (support.points||support.kind==='skip')
        ? R.surface(support,s.x,s)-R.surface(support,s.x-1,s) : 0;
      if(!support)airborneShadow(s);
      if(support){
        // Keep the contact shadow on the same deck even as it moves or slopes.
        const left=R.left(support,s.time,s);
        c.save();c.beginPath();c.rect(left,-1000,support.w,2500);c.clip();
        c.translate(s.x,s.y);c.rotate(Math.atan(slope));
        if(['skip','ramp','bucket','hook'].includes(support.kind)){
          c.save();c.scale(1,.31);
          R.gallery.light(c,0,0,72,support.kind==='bucket'?'#acfaff':'#ffed94','#ffc72100');
          c.restore();
          oval(-4,4,34,8,'#321a3d73');
        }
        oval(0,1,30,5,'#371c363b');
        oval(0,0,s.rolling?15:24,2.8,'#371c36a0');c.restore();
      }else if(s.index===6 && s.hits[1]){
        const ramp=t.platforms.find(p=>p.kind==='ramp');
        const edge=ramp.x+ramp.w, dx=s.x-edge;
        if(dx>0 && dx<130){
          c.save();c.translate(edge,R.surface(ramp,edge,s));c.rotate(-.76);
          c.globalAlpha=1-dx/130;
          oval(-28,5,28,8,'#2d1839a0');c.restore();
        }
      }
      if(s.inverted){
        c.save();c.translate(s.x,s.y+5);c.scale(1,12/55);
        R.gallery.light(c,0,0,55,'#edfff7e5','#9cf5f100',null,.5,1/55);
        c.restore();
        path([s.x-25,s.y+2,s.x+17,s.y+2],'','#bcfff1',3);
        if(!reduced.matches){
          const n=(clock*3)%1;
          path([s.x-19,s.y+4,s.x-25-n*44,s.y+6+n*9],'','#b8fff0',2);
        }
      }
      if(s.draggingWax && support){
        c.save();c.translate(s.x,s.y);c.scale(s.face,1);
        oval(-5,-2,28,5,'#ac5d2aa0');
        path([-43,-3,-26,-7,-8,-5,17,-8,24,-3,10,-3,-10,-2,-23,-3],'#ffcb675e');
        if(!reduced.matches){
          for(let i=0;i<3;i++){
            const age=(clock*1.5+i/3)%1;
            const x=-19-26*age,y=-3-8*Math.sin(age*Math.PI);
            path([x-5,y+3,x-2,y-1,x+3,y-3,x+5,y,x+1,y+2],'#eb963684');
            path([x-2,y,x+2,y-2],'','#ffe5a8c0',1.4);
          }
        }
        c.restore();
      }
      if(s.rolling && !s.braced && support && !t.wax && !reduced.matches){
        const snowyRail=(t.shadowRun||t.sled) && support.kind!=='train';
        const carriage=support.kind==='train'||support.kind==='mail';
        const left=R.left(support,s.time,s);
        const speed=Math.min(1,Math.abs(s.vx)/460);
        const travel=Math.sign(s.vx)||s.face;
        if(speed>.24 && !carriage){
          c.save();c.beginPath();c.rect(left,-1000,support.w,2500);c.clip();
          c.translate(s.x,s.y);c.rotate(Math.atan(slope));c.scale(travel*(snowyRail?-1:1),1);
          c.globalAlpha=.74*speed;
          const size=127+speed*22+5*Math.sin(clock*32);
          sprite(snowyRail?'powder':'dust',snowyRail?76:-76,12,size,size*.53,.5,1);
          c.restore();
        }
        for(let i=0;i<6;i++){
          const n=(clock*2+i/6)%1;
          c.globalAlpha=.59*(1-n)*speed;
          const dx=-travel*(28+n*99)*speed;
          if(snowyRail){
            const x=s.x-Math.sign(s.vx)*(23+n*73)*speed;
            if(speed>.12 && x>=support.x && x<=support.x+support.w){
              oval(x,s.y-3-n*12,5+n*10,2+n*3,i%2?'#e5f7fa':'#bcdfe9');
            }
          }else if(carriage && s.index<4){
            // The roof throws low dust flecks with a short streak of light.
            const x=s.x+dx;
            if(speed>.12 && x>=left && x<=left+support.w){
              const y=R.surface(support,x,s)-3-8*n;
              path([x-travel*(9+18*n),y+1,x,y-2,x+travel*6,y,x,y+2],i%2?'#ffdfa6':'#b8dfe1');
              oval(x,y-6,3+n*2,1.5,cream);
            }
          }else if(support.points){
            const x=s.x+dx;
            if(speed<=.12 || x<left || x>left+support.w)continue;
            const y=R.surface(support,x,s)-8-25*n;
            const r=11*(1-n)+1;
            oval(s.x+dx,y,r*1.75,r,'#ffce85');
            oval(s.x+dx+3,y-3,r*1.45,r*.72,cream);
            oval(s.x+dx-5,y-12,3,2,cream);
          }else oval(s.x+dx,s.y+dx*slope-5-n*22,6+n*11,5+n*9,cream);
        }
        c.globalAlpha=1;
      }
      if(!s.rolling && support && Math.abs(s.vx)>305 && !reduced.matches){
        const direction=Math.sign(s.vx), left=R.left(support,s.time,s);
        const force=Math.min(1,(Math.abs(s.vx)-305)/155);
        for(let i=0;i<3;i++){
          const x=s.x-direction*(9+i*12);
          if(x<left||x>left+support.w)continue;
          const y=R.surface(support,x,s)-2;
          c.globalAlpha=force*(1-i*.24);
          path([x-direction*12,y-1,x+direction*3,y-3,x+direction*7,y-1,x,y+1],cream);
        }
        c.globalAlpha=1;
      }
      reboundWake(s);
      spray(elapsed,t);
      let stretch=1;
      if(!reduced.matches&&(s.dive||rebound>0)&&s.ground===-1&&!s.inverted){
        if(s.dive)trail(s);
        // Compress at drum contact and recoil into a stretch as the ball rises.
        const age=.32-rebound;
        stretch=s.dive?1.12:1-.17*Math.cos(age*24)*(rebound/.32);
      }
      pip(s,c,a,stretch,slope);
      rebound=Math.max(0,rebound-elapsed);
      c.restore();
      foreground(s,view,w,540/zoom);
      if(sign){
        c.save();c.translate(-view,headroom);
        drawSign(sign,s);
        c.restore();
      }
    }
    const renderer={signals:true,draw,burst,reunion,station,clear(){particles.length=wake.length=0;rebound=0;}};
    return renderer;
  };
})(window.RX);
