(function(R){
  'use strict';
  const tau=Math.PI*2;
  const unit=x=>x-Math.floor(x);
  // Each source is tied to a feature in the painting. A shaft begins at
  // (u,v), spreads toward (x,y) and ends in the corresponding valley.
  const windows=[
    [.035,-.046,.48,.82,.9,.25], [.015,.132,.62,.94,.66,.25],
    [.005,.035,.47,.83,.64,.19], [.125,.48,.85,.76,.55,.18],
    [.28,-.04,.72,.81,.62,.15], [.663,.074,.446,.855,.55,.39],
    [.26,-.058,.655,.822,.81,.34], [.812,.136,.317,.92,.82,.36],
    [.748,.017,.413,.971,.71,.35], [.655,.111,.44,.938,.53,.28],
    [.112,.038,.531,.666,.68,.29], [.262,-.09,.718,.72,.67,.41],
    [.385,.376,.82,.864,.7,.2], [.152,.182,.639,.98,.62,.19],
    [.24,.018,.582,.873,.53,.237], [.214,.242,.526,.988,.48,.37],
    null,[.23,-.06,.671,.776,.96,.23],
    [.107,.385,.445,.968,.51,.24],null
  ];
  const beams=new Map();
  function shaft(cool){
    if(beams.has(cool))return beams.get(cool);
    const tile=document.createElement('canvas');
    tile.width=416;tile.height=448;
    const b=tile.getContext('2d');
    const rgb=cool?'183,232,255':'255,233,172';
    for(const [u,v,w,a] of [
      [.5,.5,.47,.4],[.493,.41,.26,.28],[.483,.232,.073,.29],
      [.49,.303,.012,.48],[.503,.445,.059,.56],[.51,.587,.026,.47],
      [.524,.712,.107,.47],[.517,.802,.029,.26]]){
      b.save();
      b.translate(416*u,0);b.transform(1,0,(v-u)*416/448,1,0,0);
      const edge=416*w,feather=b.createLinearGradient(-edge,0,edge,0);
      for(const k of [0,.3,.5,.7,1]){
        feather.addColorStop(k,'rgba('+rgb+','+(a*Math.sin(Math.PI*k)**2)+')');
      }
      b.fillStyle=feather;
      b.beginPath();b.moveTo(-edge*.16,0);b.lineTo(-edge,448);b.lineTo(edge,448);b.lineTo(edge*.16,0);
      b.fill();b.restore();
    }
    const fade=b.createLinearGradient(0,0,0,448);
    fade.addColorStop(0,'#0000');fade.addColorStop(.18,'#000');fade.addColorStop(.63,'#0009');fade.addColorStop(1,'#0000');
    b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(0,0,416,448);
    beams.set(cool,tile);
    return tile;
  }

  function haze(c,x,y,r,source,alpha){
    c.save();c.globalAlpha*=alpha;
    R.gallery.light(c,x,y,r,source+'ee',source+'00',source+'5c',.5);
    c.restore();
  }
  function circle(c,x,y,r,tint){
    c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function pour(c,i,t){
    if(!windows[i])return;
    const [a,b,u,v,m,strength]=windows[i];
    const cool=i===5||i===7||i===13||i===17;
    const dx=1340*(u-a),dy=536*(v-b),w=m*536;
    c.save();c.translate(1340*a,536*b);
    c.rotate(-Math.atan2(dx,dy)+Math.sin(.23*t+i)*.024);
    c.globalAlpha=strength*(.89+.11*Math.sin(t*.72+i));
    c.drawImage(shaft(cool),-w/2,0,w,Math.hypot(dx,dy));
    c.restore();
  }
  function drafts(c,t){
    // Set the rotors into the ellipses of the painted turbine casings.
    // Preserve each grille and its oxidised rim while the blades turn.
    c.save();c.scale(1340/786,536/314);
    for(const [x,y,w,h,speed,light] of [
      [438,135.5,21.7,27.6,-1.54,.51],[531.7,113.6,33.4,40.5,1.31,.71],
      [675.6,89.3,56.2,59.6,-1.13,.97]]){
      c.save();c.translate(x,y);c.rotate(.208);c.scale(w,h);
      c.globalAlpha=light;
      circle(c,0,0,1,'#0b3039');c.save();c.clip();
      c.lineWidth=.015;c.strokeStyle='#658a7667';
      for(let j=-6;j<=6;j++){
        c.beginPath();c.moveTo(j*.15,-1);c.lineTo(j*.15,1);c.stroke();
      }
      c.globalAlpha=light*.96;
      for(let j=0;j<6;j++){
        const a=speed*t+j*tau/6;
        const k=.5+.5*Math.cos(2*a+t*.35);
        c.save();c.rotate(a);
        const glint=c.createLinearGradient(0,-.98,.26,-.12);
        glint.addColorStop(0,'#dd9b65');
        glint.addColorStop(.53,'#95603e');glint.addColorStop(1,'#44494a');
        c.globalAlpha=light*(.46+.427*k);c.fillStyle=glint;
        c.beginPath();c.moveTo(-.025,-.11);
        c.bezierCurveTo(-.016,-.56,-.066,-.76,.139,-.961);
        c.bezierCurveTo(.176,-.964,.31,-.905,.354,-.891);
        c.bezierCurveTo(.16,-.684,.172,-.416,.092,-.165);c.fill();
        c.strokeStyle='#e4b987';c.lineWidth=.012;c.stroke();c.restore();
      }
      c.lineWidth=.011;
      for(let j=2;j<=9;j++){
        c.beginPath();c.arc(0,0,j*.105,0,tau);c.strokeStyle='#9fbba24a';c.stroke();
      }
      for(let j=0;j<4;j++){
        c.rotate(Math.PI/4);
        c.strokeStyle='#74999580';c.beginPath();c.moveTo(0,-1);c.lineTo(0,1);c.stroke();
      }
      c.rotate(Math.PI);
      const brass=c.createRadialGradient(-.09,-.12,.02,.05,.05,.31);
      brass.addColorStop(0,'#ffc987');brass.addColorStop(.43,'#935e41');brass.addColorStop(.92,'#2e3e3c');
      circle(c,0,0,.232,brass);c.strokeStyle='#bb8559';c.lineWidth=.018;c.stroke();
      c.restore();c.restore();
    }
    c.restore();
  }
  function stoke(c,t){
    c.save();c.scale(1340/740,536/296);
    for(const [x,y,r] of [[285,283,82],[544,268,47],[682,263,32]]){
      haze(c,x,y,r,'#ff7323',.29+.082*Math.cos(t*4+x)+.067*Math.sin(t*8+y));
    }
    for(const [x,y,s] of [[227,99.6,15],[251.6,130.3,8.6],[491.2,158.6,9.5],[645.4,183.3,5.6]]){
      c.save();c.translate(x,y);c.scale(.96*s,s);
      circle(c,0,0,1,'#deaf71');
      const ring=c.createRadialGradient(-.26,-.48,.14,0,0,1);
      ring.addColorStop(0,'#ffebbe');ring.addColorStop(1,'#83502a');
      circle(c,0,0,1,ring);
      c.fillStyle='#502821';c.rotate(-2.15);
      for(let j=0;j<19;j++){
        c.fillRect(-.034,-.92,.076,j%3?.144:.239);c.rotate(.239);
      }
      c.rotate(-2.03+.54*Math.sin(t*2.5+x)+.053*Math.cos(t*6.3+y));
      c.fillStyle='#8e1d13';c.fillRect(-.05,-.79,.1,1.06);
      circle(c,0,0,.12,'#382027');circle(c,-.02,-.05,.04,'#ffdd86');
      c.restore();
    }
    for(const [x,y,k] of [[367,272,1],[607,263,.66],[702,247,.5]]){
      for(let j=0;j<6;j++){
        const f=unit(j/6+t*.37+x);
        const a=x+(f*67+13*Math.sin(f*9+x+t))*k,b=y-f*169*k;
        c.save();c.globalAlpha=.267*Math.sin(f*Math.PI);
        R.gallery.sprite(c,'steam',a,b,k*(f*136+57),0,.5,.5);
        c.restore();
      }
    }
    c.restore();
  }

  // A brush of coloured light. Its foot travels along the painted ribbons
  // while the upper edge drifts at a slower frequency.
  const ribbons=[
    [[.217,.0],[.329,.069],[.362,.103],[.399,.18],[.356,.222]],
    [[.307,-.02],[.409,.052],[.434,.127],[.413,.18]],
    [[.404,.31],[.47,.268],[.522,.208],[.604,.136],[.645,.057]],
    [[.588,.28],[.671,.202],[.709,.122],[.692,.001]],
    [[.679,.267],[.786,.181],[.852,.036],[.903,-.071]]
  ];
  let brush;
  function aurora(c,i,t){
    if(!brush){
      brush=document.createElement('canvas');brush.width=8;brush.height=144;
      const q=brush.getContext('2d'),g=q.createLinearGradient(0,0,0,144);
      g.addColorStop(0,'#ab79fa00');g.addColorStop(.31,'#5684f743');
      g.addColorStop(.65,'#2dffcd99');g.addColorStop(.92,'#6fffbbab');g.addColorStop(1,'#98ffe100');
      q.fillStyle=g;q.fillRect(0,0,8,144);
    }
    c.save();
    const summit=i===16;
    if(summit){c.translate(33,-24);c.scale(.864,.83);}
    for(let n=0;n<(summit?2:5);n++){
      const points=ribbons[n];
      for(let j=1;j<points.length;j++){
        const [x,y]=points[j-1],[u,v]=points[j],steps=Math.ceil(Math.abs((x-u)*1340)/3.2);
        for(let k=0;k<steps;k++){
          const f=k/steps,z=j-1+f;
          const a=(x+(u-x)*f)*1340,b=(y+(v-y)*f)*536;
          const s=.56+.23*Math.sin(z*4+t*1.18)+.21*Math.sin(z*24-t*2.4+n);
          const h=73+67*s+12*Math.cos(t*3+z);
          c.globalAlpha=(summit?.22:.33)*s*Math.sin(z*Math.PI/(points.length-1));
          c.drawImage(brush,a-2,b+9*Math.sin(t*.74+z*2+n)+8-h,5.4,h);
        }
      }
    }
    c.restore();
    c.save();
    for(let j=0;j<41;j++){
      const x=188+943*unit(j*.48339),y=118*unit(j*.866),k=Math.max(0,Math.cos(t*.93+j*15.1));
      c.globalAlpha=(summit?.38:.67)*k*k;
      circle(c,x,y,1.6*k+.38,'#dbfff9');
      if(k>.65)haze(c,x,y,7,'#68ffd2',.65);
    }
    c.restore();
    if(!summit){
      haze(c,1228,65,144,'#fff2b4',.126);
      for(let j=0;j<29;j++){
        const x=334+852*unit(j*.8175),y=484-124*((x-332)/854)**2+15*Math.sin(j);
        haze(c,x,y,7+j%4,'#ffb23a',.24+.23*Math.sin(t*1.65+j));
      }
    }
  }
  function swallows(c,i,t){
    const count=i%2===0?4:6;
    const f=unit(.052*i+.022*t+.1);
    const left=i===1||i===14;
    const x=left?1480-1660*f:-136+1660*f;
    const y=72+71*Math.sin(Math.PI*f)+12*Math.cos(t*.58+i*1.8);
    c.save();c.translate(x,y);c.scale(left?-1:1,1);
    for(let j=0;j<count;j++){
      const q=t*4.6+j*.72,pair=Math.ceil(j*.5);
      const dx=20*pair+6*Math.sin(q*.25)+6*(j%2);
      const dy=pair*(j%2?11:-8)+3*Math.cos(q*.36);
      const a=5*Math.cos(q)-3;
      c.save();c.translate(-dx,dy);const scale=1.31-.105*j;c.scale(scale,scale);
      c.beginPath();c.moveTo(-10,a+2);
      c.quadraticCurveTo(-4,a-2,0,-1);
      c.quadraticCurveTo(3,a-2,9,a+1);
      c.quadraticCurveTo(2,a+1,0,1.7);
      c.quadraticCurveTo(-3,a+1,-10,a+2);
      c.fillStyle='#373549a1';c.fill();c.restore();
    }
    c.restore();
  }
  function breeze(c,i,t,w,view){
    const bee=i===8||i===10||i===11;
    const autumn=i===14;
    const n=bee?4:autumn?15:6;
    for(let j=0;j<n;j++){
      const f=j*.76621+i*.2+t*(.024+.015*unit(j*.317));
      const elev=unit(j*.6927+i*.213);
      const a=unit(f*(bee?1:-1)-view*(.22+.55*elev)/(w+54));
      const x=a*(w+54)-27+13*Math.cos(t*1.8+j*4);
      const y=bee?79+elev*271+34*Math.sin(t*1.07+j)+9*Math.cos(2.21*t+j):
        unit(f*1.645+j*.618)*609-46+18*Math.sin(j+t*1.72);
      const size=.45+.57*elev;
      c.save();c.translate(x,y);c.scale(size,size);
      if(bee){
        c.globalAlpha=.83;c.rotate(.56*Math.cos(2.2*t+j));
        c.fillStyle='#713913';c.beginPath();c.ellipse(0,0,6.5,4.7,0,0,tau);c.fill();
        c.fillStyle='#f3ab39';c.fillRect(-3,-4,3,8);c.fillRect(2,-4,1.7,8);
        const a=.53+.42*Math.cos(t*27+j);
        for(const d of [-1,1]){
          c.fillStyle='#fffceac9';c.beginPath();c.ellipse(-3+d*3,-3-a*4,3,4+a*3,d*.92,0,tau);c.fill();
        }
      }else{
        c.globalAlpha=.64;c.rotate(5*f+1.17*Math.cos(t+j));
        c.scale(1,Math.sin(t*2.14+j));
        c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(0,-8,10,-1);c.quadraticCurveTo(-1,10,-10,0);
        c.fillStyle=autumn?['#e15d22','#de4716','#e1a443'][j%3]:j%2?'#d18921':'#a69232';c.fill();
        c.beginPath();c.moveTo(-12,1);c.lineTo(7,-1);c.strokeStyle='#ffe497';c.stroke();
      }
      c.restore();
    }
  }

  // All the measurements above use one 1340 × 536 plate. Apply the same
  // pan and scale as the scenery so shafts stay under the skylights.
  R.weather=function(c,i,t,view,w,pan,width,height,still){
    c.save();c.translate(-pan,(540-height)*.47);c.scale(width/1340,height/536);
    pour(c,i,t);
    if(i===3)haze(c,161,256,181,'#ffb335',.23);
    if(i===12)haze(c,513,204,227,'#ffd47f',.21);
    if(i===5||i===9||i===18){
      const lights=i===5?[[339,160],[1077,214],[546,294],[589,388]]:
        i===9?[[283,154],[855,207],[1260,88]]:[[750,82],[1114,174],[1297,244]];
      for(const [x,y] of lights)haze(c,x,y,82,'#ffb639',.16+.06*Math.cos(t*3.9+y));
    }
    if(!still){
      if(i===13)drafts(c,t);
      if(i===18)stoke(c,t);
      if(i===16||i===19)aurora(c,i,t);
      if([0,1,2,3,4,6,12,14,15].includes(i))swallows(c,i,t);
    }
    c.restore();
    if(!still&&[0,2,4,8,10,11,14,15].includes(i))breeze(c,i,t,w,view);
  };
})(window.RX);
