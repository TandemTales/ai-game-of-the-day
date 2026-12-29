(function(R){
  'use strict';
  R.art=function(c){
    const ink='#292139',cream='#fff0b2',sand='#f4af4e';
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const sprite=(name,...args)=>R.gallery.sprite(c,name,...args);
    function box(x,y,w,h,color,r=0,edge='',lw=3){
      c.fillStyle=color;
      if(!r&&!edge) {c.fillRect(x,y,w,h);return;}
      c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}
    }
    function oval(x,y,rx,ry,color,edge='',lw=3){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      c.fillStyle=color;c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke();}
    }
    function path(points,color,edge='',lw=3){
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      if(color){c.closePath();c.fillStyle=color;c.fill();}
      if(edge){c.lineWidth=lw;c.strokeStyle=edge;c.stroke();}
    }
    function text(t,x,y,size,fill=cream,edge=ink){
      c.font='900 '+size+'px "Trebuchet MS",Arial,sans-serif';
      c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
      if(edge){c.strokeStyle=edge;c.lineWidth=4;c.strokeText(t,x,y);}
      c.fillStyle=fill;c.fillText(t,x,y);
    }
    const mod=(v,m)=>((v%m)+m)%m;
    function cloud(x,y,w,color='#fff4cb'){
      c.save();c.translate(x,y);c.scale(w,w);
      for(const [a,b,r] of [[-57,0,32],[-26,-14,39],[12,-7,29],[47,0,24],[73,5,18]])
        oval(a,b,r,r*.6,color);
      box(-102,5,207,8,color,4);box(-49,20,90,4,color,2);
      c.restore();
    }
    function mesa(x,y,w,h,light,dark){
      c.save();c.translate(x,y);c.scale(w/160,h/200);
      path([-48,205,6,106,13,49,26,47,33,0,111,0,114,27,134,38,138,105,205,205],light);
      path([64,2,111,0,114,27,134,38,138,105,205,205,54,205,82,122,96,96,88,42,70,35],dark);
      path([19,79,83,80,42,89,13,90],dark);
      path([30,12,90,13,48,18,27,19],cream+'55');
      path([41,33,45,33,39,65,31,65],'#ffe7a754');
      box(22,-2,95,8,light,3);
      c.restore();
    }
    function glow(x,y,r,color){
      R.gallery.light(c,x,y,r,color,color.slice(0,7)+'00');
    }
    function quarryMesa(x,y,w,h,index,near){
      c.save();c.translate(x,y);c.scale(w/200,h/235);
      const a=mod(index*37,24),b=mod(index*51,31);
      const outline=[-26,240,12,153,21,63,35,58,40,14,55,3,136+a,0,
        143+a,31,159+a,40,160+a,88,187,125,210,240];
      const stone=c.createLinearGradient(8,6,179,223);
      stone.addColorStop(0,near?'#f7ca83':'#f9d9a2');
      stone.addColorStop(.42,near?'#eab079':'#e9bc90');
      stone.addColorStop(1,near?'#ba6f5c':'#c78e77');
      path(outline,stone);c.clip();
      path([104+b,1,143+a,0,165+a,53,160+a,88,187,125,210,240,
        119-b*.5,240,140,151,126,137,126,80,107+b,68],near?'#a954557f':'#b67b7275');
      path([35,58,40,14,55,3,90+b,2,79,35,72,86,39,107,43,163,
        -26,240,12,153,21,63],near?'#ffe5a976':'#ffe8b46b');
      const beds=near?'#ad605b80':'#b17e7065';
      for(let j=0;j<4;j++){
        const f=49+j*46+mod(index*13+j*23,13);
        path([9,f,62,f+7,111,f+1,155,f+10,205,f+5,205,f+16,
          155,f+19,111,f+8,62,f+18,8,f+12],beds);
        path([10,f-2,62,f+5,111,f-1,155,f+8,205,f+3],'','#ffe8aa5a',2);
      }
      path([92+b,7,99+b,39,89+b,76,101+b,95,87+b,145], '',near?'#9b4f535e':'#a1655c52',2);
      c.restore();
    }
    function canyon(view,w,sun,time){
      glow(sun,115,315,'#ffd38b73');
      for(let k=0;k<2;k++){
        const dx=view*(.09+.15*k);
        const color=k?'#c66678':'#ef947a';
        for(let i=Math.floor(dx/290)-1;i<(dx+w)/290+1;i++){
          const x=i*290-dx,y=264+k*61+Math.sin(i*38+k*19)*46;
          path([x-10,425,x-10,y+48,x+61,y+23,x+157,y+17,x+215,y-15,x+300,y+50,x+300,425],color);
          if(mod(i+k,3)===1)continue;
          const h=55+mod(i*41+k*13,75);
          mesa(x+55,y+28-h,105+mod(83*i,163),h,color,k?'#ac5474':'#df7f77');
          if(mod(i,3)===2)mesa(x+186,y-h-32,56,h+60,color,k?'#ac5474':'#df7f77');
        }
      }
      const haze=c.createLinearGradient(0,180,0,415);
      haze.addColorStop(0,'#ffbf8e00');haze.addColorStop(1,'#ffbf8eb8');
      box(0,180,w,235,haze);
      box(0,399,w,141,'#a85171');
      for(let j=0;j<24;j++){
        const y=399+j*4;
        box(sun+Math.sin(time+j*78)*80-j*6,y,85+j*9,3,'#ffb35b75',2);
      }
      const ridge=view*.54;
      for(let j=Math.floor(ridge/290)-1;j<=(ridge+w)/290;j++){
        const a=j*290-ridge, h=440+Math.sin(j*28)*27, peak=118+67*Math.sin(j*7);
        path([a,540,a,475,a+peak-40,h+12,a+peak,h,a+peak+25,h+1,a+peak+27,h+18,
          a+peak+64,h+21,a+292,475,a+292,540],'#713959');
        path([a+peak-38,h+12,a+peak,h,a+peak+25,h+1,a+peak-5,h+6],'#ce6b6f');
        path([a+peak-9,h+28,a+peak-41,h+75,a+peak-136,540,a+peak-20,540],'#623458');
      }
    }
    // Air shafts open onto the gold of the wash. Only playable decks have cream edges.
    function quarry(view,w,time){
      const sky=c.createLinearGradient(0,0,0,403);
      sky.addColorStop(0,'#258ba8');sky.addColorStop(.52,'#b3e0c9');sky.addColorStop(1,'#ffe5a9');
      box(0,0,w,540,sky);
      const sun=w*.78-view*.05;
      glow(sun,101,260,'#fff2a6ab');
      oval(sun,101,60,60,'#fff6c8');
      for(let j=0;j<6;j++)cloud(mod(j*332-view*.075+time*4,1992)-90,50+(j*89)%120,.55+.2*(j%3),'#fff7d8b5');
      for(let i=0;i<2;i++){
        const offset=view*(.12+.17*i);
        for(let j=Math.floor(offset/252)-1;j<=(w+offset)/252;j++){
          const x=j*252-offset, y=125+i*85+mod(127*j+i*92,101);
          quarryMesa(x,y,194,425-y,j+i*7,!!i);
          quarryMesa(x+162,y+40,73,385-y,j*3+i*2,!!i);
        }
      }
      // Working derricks. The drum pays out cable on the same cycle as the bucket.
      const offset=view*.42, steel='#875058';
      for(let j=Math.floor(offset/825)-1;j<=(w+offset+300)/825;j++){
        const lift=126+72*Math.sin(time*.7+j);
        const head=j*825+61-offset;
        c.save();c.translate(head,52+mod(37*j,69));
        if(j%2){c.scale(.67,.94);c.globalAlpha=.54;}
        else c.scale(.77,1);
        for(const d of [-1,1])path([d*81,390,d*26,67,d*13,-20,0,61],'',steel,12);
        for(let n=0;n<5;n++){
          const a=26+n*9,y=67+n*65;
          path([-a,y,a,y,-a-9,y+65,-a,y,a+9,y+65],'',steel,6);
        }
        if(j%2){
          // Lifting house and sloping conveyor in the far cut.
          path([-55,63,-412,214,-422,236,42,61],'',steel,6);
          for(let i=0;i<10;i++)path([-50-i*35,66+i*15,-71-i*35,93+i*15],'',steel,5);
          path([-408,220,-442,346,-373,293,-433,280,-371,345,-393,220],'',steel,10);
          box(-433,201,61,32,steel,4);
          box(-62,6,128,64,steel,4);path([-78,9,0,-29,78,9],steel);
          for(let a=-51;a<=37;a+=22)box(a,21,15,26,'#fbb879');
          box(29,-34,21,50,steel);box(26,-36,27,9,steel,3);
          c.restore();continue;
        }
        path([-105,59,-7,-39,245,13,0,69],'',steel,4);
        path([-89,73,-4,73,245,24,244,11,-91,47],steel);
        path([-79,46,243,10],'','#e09b69',4);
        box(-79,22,84,52,steel,5);
        box(-68,30,25,23,'#de9567');box(-35,30,25,23,'#ffcc86');
        // Keep the loaded bucket high above the tutorial kick.
        const drop=27+lift*.19;
        box(232,12,4,drop,steel);box(246,12,4,drop,steel);
        oval(241,14,15,15,steel);oval(240,13,8,8,'#de9163');
        c.translate(240,drop+11);
        path([-31,27,0,0,31,27],'',steel,5);
        path([-33,25,-23,11,-9,14,6,7,25,15,34,26,24,62,-23,62],steel);
        box(-35,25,70,6,'#cb8058');
        c.restore();
      }
      const mist=c.createLinearGradient(0,60,0,422);
      mist.addColorStop(0,'#fecea217');mist.addColorStop(.62,'#ffdaa88e');mist.addColorStop(1,'#ffdaadbb');
      box(0,60,w,380,mist);
      const cut=c.createLinearGradient(0,378,0,540);
      cut.addColorStop(0,'#b86e6200');cut.addColorStop(.35,'#9b515a');cut.addColorStop(1,'#61354c');
      box(0,378,w,162,cut);
      for(let k=Math.floor(view*.58/210)-1;k<=(w+view*.58)/210;k++){
        const a=k*210-view*.58, y=349+28*Math.sin(k*5), b=a+76+mod(31*k,50);
        const rock=c.createLinearGradient(a,y,a+65,453);
        rock.addColorStop(0,'#bd7965');rock.addColorStop(.46,'#9c4e4f');rock.addColorStop(1,'#74394d');
        path([a-10,427,a+24,y,b,y+9,b+12,y+39,a+175,y+43,a+218,433],rock);
        path([a+25,y,b,y+9,b-4,y+15,a+22,y+9],'#d69a71');
        path([b-4,y+15,b+12,y+39,a+175,y+43,a+218,433,b-30,443],'#74394d');
        path([a+24,y+23,b-29,y+27,a+42,y+32,a+14,y+29],'#c88568');
        path([a+3,y+55,a+61,y+56,b-24,y+64,a+74,y+67,a-2,y+71],'#66384e6c');
        path([b+11,y+57,a+166,y+57,a+178,y+67,b+19,y+64],'#a95e5a79');
      }
      const river=c.createLinearGradient(0,478,0,540);
      river.addColorStop(0,'#6ec8bc');river.addColorStop(1,'#12486d');
      box(0,473,w,67,river);box(0,473,w,8,'#173f5e73');
      const current=view+time*90;
      for(let i=Math.floor(current/61)-2;i<=(w+current)/61;i++){
        const x=i*61-current,y=481+mod(i*43,51)+3*Math.sin(time*4+i);
        path([x,y+8,x+43,y,x+114,y+3,x+71,y+5,x+36,y+4],i%2?'#98ead38a':'#207c9080');
        box(x+33,y-1,10+mod(37*i,42),3,'#fff8cc96',2);
      }
    }
    function washout(view,w,time){
      const clock=reduced.matches?0:time;
      if(!R.gallery.ready('crossings')){
        const water=c.createLinearGradient(0,488,0,540);
        water.addColorStop(0,'#4ba8b0');water.addColorStop(1,'#114061');
        box(view,488,w,60,water);box(view,488,w,2,'#fbe9b4');
        return;
      }
      // The river passes behind each support. Mirror alternate lengths
      // so the wave profiles meet, with a small overlap for fractional zoom.
      const width=1140,shift=clock*58;
      const level=442+1.8*Math.sin(clock*2.3);
      for(let i=Math.floor((view+shift)/width);i*width-shift<view+w;i++){
        const flip=i%2;
        c.save();c.translate((i+flip)*width-shift,level);
        if(flip)c.scale(-1,1);
        sprite('current',-1,0,width+2,122);c.restore();
      }
    }
    function foam(x,y,time){
      time=reduced.matches?0:time;
      if(R.gallery.ready('crossings')){
        const t=time*3.4+x;
        sprite('breaker',x+13+6*Math.sin(t),y+9,162,38+6*Math.cos(t),.5,1);
        sprite('eddy',x-7,y+9+Math.cos(t)*3,105,51+8*Math.sin(t),.77,1);
        // Sunlit spray rises from the breaking crest and falls downstream.
        if(!reduced.matches)for(let i=0;i<9;i++){
          const u=mod(time*1.48+i*.31,1);
          const y0=y-8-(35+i%4*7)*4*u*(1-u);
          const r=1.1+1.3*Math.sin(u*Math.PI);
          oval(x+16-i*4-53*u,y0,r,r,'#fffae4bd');
        }
        return;
      }
      for(let i=0;i<17;i++){
        const t=mod(time*1.35+i*.31,1),a=x+Math.cos(i*13.2)*33-t*72,b=y-11*Math.sin(t*Math.PI);
        oval(a,b+i%3*6,17*(1-t)+2,10*(1-t)+2,i%2?'#b7ffeb':'#63c9ca');
        oval(a+4,b-11-i%5*4,4*(1-t),4*(1-t),cream);
      }
    }
    function oreSeam(x){
      c.save();c.translate(x,0);
      glow(0,135,306,'#1685a678');
      path([-212,27,-131,72,-66,63,26,145,108,122,173,194,254,199],'','#143656',38);
      for(let i=-6;i<=6;i++){
        const a=i*32,b=113+i*13+27*Math.sin(i*79);
        const h=25+mod(43*i,41);
        path([a-19,b+16,a-2,b-h,a+25,b-23,a+12,b+19],'#367aa2','#1c4566',3);
        path([a-19,b+16,a-2,b-h,a+5,b-17],'#66b3c3');
        path([a+5,b-17,a+24,b-23,a+12,b+19],'#245283');
        path([a-18,b+16,a+5,b-17,a+12,b+19],'#5295a8');
      }
      c.restore();
    }
    function hoist(x,time){
      c.save();c.translate(x,146);
      // Top of the mineshaft. Twin ropes hang straight down from the grooved rim.
      for(const d of [-1,1]){
        path([d*164,373,d*46,-37,0,-69],'','#483848',33);
        path([d*164,373,d*46,-37,0,-69],'','#60464c',9);
        for(const a of [106,113])box(d*a,-5,4,405,'#76504b');
      }
      oval(0,0,129,129,'#1e2537','#664045',13);
      c.rotate(time*.51);
      for(let j=0;j<12;j++){
        c.rotate(Math.PI/6);
        box(-11,-143,22,22,'#63414a',3);
        box(-7,-93,14,85,'#714846',3);
        oval(0,-106,6,6,'#62454a',ink,2);
      }
      oval(0,0,95,95,'#273b4e21','#89604c',8);
      oval(0,0,32,32,'#475267','#835249',9);
      oval(0,0,17,17,'#232434');
      c.restore();
    }
    function daylight(x,w){
      c.save();c.translate(x,0);
      const g=c.createLinearGradient(0,38,0,470);
      g.addColorStop(0,'#46b8ca');g.addColorStop(.48,'#fee6a9');g.addColorStop(1,'#d58367');
      path([0,540,0,206,92,53,177,-16,w+340,-16,w+340,540],g,'#353141',30);
      c.save();c.clip();
      cloud(193,127,.85);cloud(374,69,.6);
      mesa(126,183,215,357,'#e39665','#c66858');
      mesa(-132,263,215,277,'#c77958','#a7534d');
      box(0,416,w+340,124,'#63374b');
      c.restore();
      path([-57,198,12,170,74,59,82,17,32,35],'#20243a');
      path([-57,198,12,170,74,59,29,114],'#4a5366');
      path([-42,401,-31,246,8,191,11,314],'#343245');
      path([11,314,8,191,17,250,14,334],'#669094');
      path([14,198,99,58,197,-21,112,57,21,195],'#80bcbf');
      path([44,143,99,58,86,84],'#bff4df');
      glow(26,211,247,'#74d1e5a1');
      path([30,167,0,292,-284,494,-392,452],'#71c4e11c');
      c.restore();
    }
    function tunnel(view,w,time){
      box(0,0,w,540,'#152338');
      const offset=view*.23;
      for(let i=Math.floor(offset/157)-1;i<=(offset+w)/157;i++){
        const x=i*157-offset, y=145+mod(i*37,110);
        path([x-33,0,x+120,0,x+135,y-46,x+65,y,x+33,y+78,x-47,y+5],'#374362');
        path([x-33,0,x+120,0,x+135,y-46,x+37,y-24,x+56,y-126],'#293753');
        path([x+33,y+78,x+65,y,x+135,y-46,x+105,y+16],'#52536d');
        path([x,540,x+61,y+114,x+126,y+72,x+184,540],'#283650');
      }
      const posts=view*.59;
      oreSeam(577-posts);
      hoist(1180-posts,time);
      box(0,0,w,540,'#1116325c');
      if(1800-posts<w+420)daylight(1800-posts,w);
      for(let i=Math.floor(posts/451)-1;i<4&&i<=(posts+w)/451;i++){
        const x=i*451-posts;
        box(x,0,37,540,'#372637');box(x+23,0,8,540,'#7f4941');
        for(let j=0;j<6;j++){
          const b=57+j*71;
          path([x+11,b-34,x+5,b+12,x+12,b+39,x+14,b+3],'#5a3842');
        }
        path([x-68,0,x+17,159,x+113,0],'','#462a39',22);
        for(const b of [137,364]){
          box(x-6,b,49,33,'#374054',5,'#1d2030',4);
          box(x-4,b+3,45,4,'#836058');
          for(const a of [x+6,x+29])oval(a,b+18,5,5,'#b58564','#2a2634',3);
        }
        const y=50+mod(i*37,57), a=x+203;
        path([x,9,a,y-24,x+451,i===3?-8:9],'','#231d32',6);
        if(i===1||i===2)continue;
        box(a-14,y-27,28,54,'#d4713c',9,ink,5);box(a-21,y-21,42,12,ink,3);
        const light=c.createLinearGradient(0,y,0,480);
        light.addColorStop(0,'#ffbb5663');light.addColorStop(1,'#ffae5400');
        path([a-9,y,a+9,y,a+132,480,a-132,480],light);
        glow(a,y,167,'#fe8929b2');oval(a,y+6,8,16,'#fff7ae');
        for(let n=0;n<9;n++){
          const b=mod(113*n+time*16,274);
          oval(a+Math.sin(n*13+i+time*.45)*b*.25,y+28+b,1.7,1.7,'#ffde955c');
        }
      }
    }
    function tipYard(view,w,time){
      const g=c.createLinearGradient(0,0,0,410);
      g.addColorStop(0,'#574976');g.addColorStop(.48,'#fc8b64');g.addColorStop(1,'#ffdda0');
      box(0,0,w,540,g);
      const sun=w*.72-view*.081;
      oval(sun,115,72,72,'#fff3b5');
      for(let i=0;i<5;i++)cloud(mod(i*425-view*.14+time*6,2125)-103,46+i%3*46,.87,'#ffc89395');
      canyon(view,w,sun,time);
      // Empty skips on the return rope, travelling uphill towards the mill.
      const dx=view*.49, a=655-dx;
      c.save();c.translate(a,39);
      for(const d of [-1,1])path([d*84,391,d*15,-19,0,-26],'','#7d3851',15);
      for(let j=0;j<4;j++){
        const b=j*73+26,n=24+j*13;
        path([-n,b,n,b,-n-13,b+73,n+13,b+73,-n,b],'','#7d3851',6);
      }
      for(const d of [-1,1]){
        c.save();c.scale(d,.6);
        path([0,2,1900,28,1900,48,0,22],'','#70354f',5);
        for(let j=0;j<5;j++){
          const x=mod(j*374-d*time*33,1870),y=x*26/1900;
          oval(x,y+2,7,7,'#733752');
          path([x-23,y+43,x,y+3,x+23,y+43],'','#733752',5);
          path([x-26,y+42,x+26,y+42,x+16,y+74,x-16,y+74],'#824059');
          box(x-30,y+39,60,6,'#ad5356');
        }
        c.restore();
      }
      box(-45,-12,90,47,'#693555',3);
      path([-56,-10,0,-34,56,-10],'#693555');
      for(let i=0;i<3;i++)box(-36+i*26,-4,19,21,'#ff9e68');
      c.restore();
      const haze=c.createLinearGradient(0,40,0,425);
      haze.addColorStop(0,'#ffc06804');haze.addColorStop(1,'#ffbd908f');
      box(0,40,w,385,haze);
    }
    function comb(x,y,r,fill,edge,lw=2){
      const h=r*.866;
      path([x-r,y,x-r/2,y-h,x+r/2,y-h,x+r,y,x+r/2,y+h,x-r/2,y+h],fill,edge,lw);
    }
    function orchardTree(x,y,index,near){
      const bend=(mod(index*97,105)-52)*(near?1:.74);
      const bark=c.createLinearGradient(x-17,y,x+55,y+205);
      bark.addColorStop(0,near?'#77764b':'#92a375');
      bark.addColorStop(.55,near?'#5d6346':'#849767');
      bark.addColorStop(1,near?'#878455':'#9fa773');
      path([x-26,540,x-7,y+184,x+bend-7,y+7,x+bend+14,y+24,x+22,y+180,x+49,540],bark);
      path([x-12,540,x+6,y+183,x+bend+1,y+83,x+bend+13,y+67,x+12,y+190,x+2,540],
        near?'#a0965966':'#b9bc8266');
      for(let j=-1;j<=1;j++){
        const a=x+bend+j*(61+mod(index*27,23)),b=y+mod(index*61+j*57,83)-16;
        const r=40+mod(index*13+j*23,32);
        path([x+11,y+185,a-8,b-11,a+12,b+3,x+14,y+156],bark);
        const crown=c.createLinearGradient(a,b-r,a,b+r);
        crown.addColorStop(0,near?'#8a9a59':'#a0b97a');
        crown.addColorStop(.52,near?'#728654':'#8da976');
        crown.addColorStop(1,near?'#566b4c':'#759364');
        for(let k=0;k<6;k++){
          const angle=k*Math.PI/3+index*11;
          const u=a+Math.cos(angle)*r*.65,v=b+Math.sin(angle)*r*.57;
          oval(u,v,r*(.53+mod(index*7+k*31,13)/44),r*(.41+mod(index*11+k*13,17)/47),crown);
        }
        oval(a,b,r*.77,r*.67,crown);
        for(let k=0;k<5;k++){
          const u=a+mod(index*67+k*21,r*1.35)-r*.72,v=b+mod(index*27+k*37,r*.63)-r*.57;
          path([u-12,v+3,u+4,v-5,u+17,v-3,u+9,v+3],near?'#bbc67a3d':'#dce1a04d');
        }
      }
    }
    function hiveOrchard(view,w,time,interior){
      const sky=c.createLinearGradient(0,0,0,510);
      sky.addColorStop(0,interior?'#40564c':'#4a9676');
      sky.addColorStop(.46,interior?'#a2a066':'#a0bc70');
      sky.addColorStop(1,'#ffe0a4');
      box(0,0,w,540,sky);
      const sun=w*.75-view*.054;
      glow(sun,126,306,'#fff2a7bb');
      if(!interior)oval(sun,126,64,64,'#fff1be');
      for(let layer=0;layer<2;layer++){
        const offset=view*(.13+layer*.23);
        for(let i=Math.floor(offset/246)-1;i<=(w+offset)/246+1;i++){
          orchardTree(i*246+mod(i*41,90)-offset,139+layer*44+mod(i*73,148),i+layer*17,layer===1);
        }
      }
      const offset=view*.48;
      for(let i=Math.floor(offset/560)-1;i<=(w+offset)/560+1;i++){
        const x=i*560+350-offset,y=119+mod(i*37,53);
        const scale=(interior?1.2:.93)+mod(i*37,59)/100;
        c.save();c.translate(x,y);c.scale(scale*(.83+mod(i*31,38)/100),scale);
        c.rotate(.12*Math.sin(i*29));
        path([-105,-178,2,-88,10,-47,34,-28,16,-18,-12,-72,-132,-157],'#636844');
        path([-107,-173,2,-85,22,-41,8,-38,-13,-76,-121,-163],'#929052');
        const paper=c.createLinearGradient(-65,-61,71,130);
        paper.addColorStop(0,'#b0ac76');paper.addColorStop(.42,'#9e965f');
        paper.addColorStop(.75,'#8d8655');paper.addColorStop(1,'#78764d');
        c.beginPath();c.moveTo(-54,-35);
        c.bezierCurveTo(-10,-63,50,-61,75,-18);
        c.bezierCurveTo(112,31,80,94,37,108);
        c.bezierCurveTo(-14,141,-87,100,-89,52);
        c.bezierCurveTo(-99,8,-74,-25,-54,-35);
        c.fillStyle=paper;c.fill();
        c.save();c.clip();
        for(let j=-3;j<4;j++){
          for(let k=-2;k<4;k++){
            const a=j*27,b=k*32+j%2*16;
            const tint=mod(i*67+j*51+k*17,4);
            comb(a,b,18,tint===1?'#d3c58c2f':'#8d845225','#655e3f3b',2);
            if(tint===2)comb(a,b,10,'#746e483b','#a3955a4d',1.2);
          }
        }
        const highlight=c.createLinearGradient(-75,-65,70,85);
        highlight.addColorStop(0,'#dfce8b50');highlight.addColorStop(1,'#dfce8b00');
        box(-100,-65,200,195,highlight);
        c.restore();
        c.restore();
      }
      const mist=c.createLinearGradient(0,76,0,540);
      mist.addColorStop(0,'#eac88900');mist.addColorStop(.5,'#edd18233');mist.addColorStop(1,'#f8d5919a');
      box(0,76,w,464,mist);
      const pollen=view*.56;
      for(let i=Math.floor(pollen/97)-1;i<=(w+pollen)/97;i++){
        oval(i*97-pollen+13*Math.sin(time*.8+i),47+mod(i*83,449),2.6,2.6,'#ffecaaab');
      }
    }
    // Paint the vista behind the moving railway. Its edges never wrap. Even
    // very wide screens get a little travel without exposing a second sun.
    function panorama(view,w,s,time){
      const img=R.gallery.ready(R.gallery.scenes[s.index]);
      if(!img)return false;
      const t=R.tracks[s.index],i=s.index;
      const span=Math.max(1,t.end+85-w);
      const scale=Math.max(540/img.height,(w+Math.min(span*.15,245))/img.width);
      const width=img.width*scale, height=img.height*scale, travel=width-w;
      const slide=Math.min(travel,span*.17);
      const pan=(travel-slide)*(i===0?.41:.5)+slide*Math.min(1,view/span);
      c.drawImage(img,-pan,(540-height)*.47,width,height);
      const shade=c.createLinearGradient(0,0,0,540);
      shade.addColorStop(0,'#13152827');shade.addColorStop(.25,'#ffeed800');
      shade.addColorStop(.61,'#ffe7ce0d');shade.addColorStop(1,'#0c143b66');
      box(0,0,w,540,shade);
      // Mid-distance props and atmosphere move at different depths.
      const snow=i>=16&&i!==18, pollen=i>=8&&i<=11;
      const clock=reduced.matches?0:time;
      R.weather?.(c,i,clock,view,w,pan,width,height,reduced.matches);
      if(!i && view<254){
        c.save();c.translate(-29-view*1.12,-37);
        c.rotate(Math.sin(clock*.92)*.012);
        sprite('cottonwood',0,0,250,0);
        c.restore();
      }
      if(i===4||i===6){
        c.save();c.globalAlpha=.74;
        const anchor=730-view*.6;
        sprite('trestle',anchor-28,446,314,245,.5);
        sprite('crane',anchor,457,306,0,.5,1);
        c.restore();
      }else if(i===8||i===10){
        for(let j=0;j<5;j++){
          const x=mod(j*620-view*.48,3100)-100;
          if(x>w+170)continue;
          sprite(j%2?'hive':'canopy',x,-39+4*Math.sin(clock+j),j%2?197:253,0,.5,0);
        }
      }else if(snow){
        for(let j=0;j<9;j++){
          const x=mod(j*317-view*.55,2853)-100;
          if(x>w+180)continue;
          c.save();c.globalAlpha=.76;
          sprite('fir',x,600,150+(j*53)%132,0,.5,1);
          c.restore();
        }
      }
      if(!reduced.matches){
        const count=Math.ceil(w/(snow?13:pollen?25:47));
        for(let j=0;j<count;j++){
          const depth=.17+.8*mod(j*.618,1);
          const x=mod(j*317.49-view*depth-clock*(snow?47:13)*depth+w,w+24)-12;
          const y=mod(j*117.39+clock*(snow?75:pollen?-18:-29)*depth,556)-8;
          const r=(snow?2.7:1.85)*depth;
          oval(x+Math.sin(clock+j)*7,y,r,r,snow?'#ffffffa3':pollen?'#fff39dc9':'#fff8dea1');
        }
      }
      return true;
    }
    // The far escarpments are washed in sun while the rail corridor holds the warmer, sharper silhouettes.
    function junctionRidges(view,w){
      for(let k=0;k<2;k++){
        const shift=view*(.075+k*.045), period=395-k*61;
        for(let i=Math.floor(shift/period)-1;i<Math.ceil((shift+w)/period)+1;i++){
          const x=i*period-shift, peak=226+k*36+mod(i*127+k*47,91);
          const tip=62+mod(i*89,132), span=period+70;
          path([x-35,423,x+tip-75,peak+73,x+tip-32,peak+5,x+tip+27,peak,
            x+tip+45,peak+31,x+tip+105,peak+45,x+span,423],k?'#dab18b':'#ebcc9e');
          path([x+tip+19,peak+2,x+tip+45,peak+31,x+tip+105,peak+45,x+span,423,
            x+tip+31,423,x+tip+52,peak+81],k?'#c79a83':'#e4bf93');
        }
      }
    }
    function junctionMesa(x,y,w,h,index){
      c.save();c.translate(x,y);c.scale(w/180,h/200);
      const notch=mod(index*41,22), lean=mod(index*59,31);
      const shape=[-48,205,-2,145,14,54,27,49,35,0,101+notch,1,110+notch,26,
        138+notch,40,141+notch,98,158,131,205,205];
      const rock=c.createLinearGradient(14,8,168,195);
      rock.addColorStop(0,'#eeb27d');rock.addColorStop(.37,'#df9870');rock.addColorStop(1,'#bf7765');
      path(shape,rock);c.clip();
      path([78+lean,2,101+notch,1,110+notch,26,138+notch,40,141+notch,98,158,131,
        205,205,104,205,116,117,96,96,101,44],'#a75d5f70');
      path([35,0,71+lean,2,60,48,66,97,43,155,-13,205,-48,205,-2,145,14,54,27,49], '#ffe2a34f');
      for(let j=0;j<3;j++){
        const y=46+j*48+mod(index*7+j*11,9);
        path([0,y,45,y+5,98,y-2,155,y+8,205,y+3,205,y+11,155,y+15,97,y+5,45,y+13,0,y+8],'#9f615b37');
        path([0,y-1,45,y+4,98,y-3,155,y+7,205,y+2],'','#ffdd9c58',1.8);
      }
      path([41,11,43,34,35,59,38,78],'','#9f615b68',2);
      c.restore();
    }
    function sky(view,w,s,time){
      if(panorama(view,w,s,time))return;
      if(s.index===4)return quarry(view,w,time);
      if(s.index===5)return tunnel(view,w,time);
      if(s.index===6)return tipYard(view,w,time);
      if(s.index===7)return quarry(view,w,time);
      if(s.index===8 || s.index===9)return hiveOrchard(view,w,time,s.index===9);
      if(s.index===10)return hiveOrchard(view,w,time,false);
      if(s.index===11)return hiveShaft(view,w,time);
      if(s.index>=12 && s.index<=15)return highwireSky(view,w,time,s.index);
      if(s.index===18)return boilerSky(view,w,time);
      if(s.index>=16)return summitSky(view,w,time,s.index);
      const g=c.createLinearGradient(0,0,0,365);
      const dusk=s.index===3;
      g.addColorStop(0,dusk?'#584b8c':s.index?'#387faf':'#279bb1');
      g.addColorStop(.58,dusk?'#ff9b71':'#ffe09d');g.addColorStop(1,'#ffab64');
      box(0,0,w,540,g);
      const sun=w*.73-view*.035;
      glow(sun,115,218,'#ffe3a34b');
      oval(sun,115,95,95,'#ffe59a38');oval(sun,115,72,72,'#fff4ba');
      for(let i=0;i<5;i++) cloud(mod(i*397-view*.09+time*6,1910)-100,65+i%3*39,.72+i%2*.5,dusk?'#ffca9e':undefined);
      if(dusk){canyon(view,w,sun,time);return;}
      junctionRidges(view,w);
      const shift=view*.21+(s.index===1?s.time*47:0);
      for(let i=Math.floor(shift/290)-1;i<(shift+w)/290+1;i++){
        const h=97+mod(i*71+13,156);
        junctionMesa(i*290-shift+mod(i*37,59),385-h,155+mod(57*i,133),h,i);
      }
      const wash=c.createLinearGradient(0,360,0,535);
      wash.addColorStop(0,'#d18a6b');wash.addColorStop(1,'#985064');
      box(0,369,w,171,wash);
      // Muted bridge has its own dark lattice, separate from the playable rail closer to Pip.
      for(let i=Math.floor(view*.43/142)-1;i<(view*.43+w)/142+1;i++){
        const x=i*142-view*.43;
        path([x+9,345,x+132,437,x+132,345,x+9,437],'','#9a5759',7);
        box(x-7,337,14,109,'#854957',1);
        box(x-5,341,3,102,'#cd8167');
        box(x-12,352,24,6,'#8d4a51',2);
      }
      box(0,331,w,12,'#78434d');box(0,331,w,3,'#d38b69');
      const express=mod(time*32-view*.27+608,w+870)-120;
      c.save();c.translate(express,328);c.scale(.62,.62);
      for(let i=1;i<=5;i++){
        const x=-148*i;
        box(x,-57,137,49,'#9d3e35',5,ink);
        box(x-5,-64,148,10,'#402739',4);
        box(x,-21,137,5,'#ffd17c');
        for(let j=0;j<5;j++)box(x+8+j*26,-49,17,21,'#ffda86',3);
        for(const a of [18,110])oval(x+a,-5,10,10,ink);
      }
      box(0,-79,66,74,'#cf4c2b',3,ink);box(11,-69,43,33,'#ffd888',3,ink);
      box(53,-58,86,48,'#334259',8,ink);box(100,-92,23,40,ink);
      box(93,-95,37,11,'#b83f2d',3,ink);box(-6,-86,78,10,ink,4);
      for(let j=0;j<4;j++) oval(16+33*j,-9,15,15,'#b24330',ink,5);
      for(let j=0;j<10;j++){
        const a=mod(j+time*2,10);
        oval(112-a*19,-102-8*a,8+2*a,8+a,'rgba(255,247,219,'+(1-a/10)+')');
      }
      c.restore();
      for(let i=0;i<10;i++){
        const x=i*175-mod(view*.52,175);
        const h=109+32*Math.sin(i*27+Math.floor(view*.52/175)*27);
        path([x-144,540,x-117,491,x-63,525-h*.65,x+8,525-h,x+67,525-h*.53,x+126,485,x+148,540],'#a25b67');
        path([x-100,540,x+8,525-h,x+55,525-h*.45,x+131,540],'#884b61');
        oval(x+60,559,156,101,'#78465b');
      }
      if(s.index===2)box(0,0,w,540,'#ffc99949');
    }
    function cactus(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      path([-24,-76,-24,-45,-20,-40,24,-40,28,-46,28,-64],'','#134852',15);
      box(-10,-99,20,101,'#146267',9);box(-6,-94,4,76,'#56a477',2);
      oval(-1,-100,7,5,'#ec6244');c.restore();
    }
    function earth(p,w,view,quarryCut=false,junction=false){
      const top=p.points || [[p.x,p.y],[p.x+p.w,p.y]];
      const rock=R.gallery.ready('sandstone');
      if(rock){
        const left=top[0][0],right=left+p.w,line=top.flat();
        if(p.kind==='hill'){
          sprite('pear',-6,222,128,0,.5,1);
          sprite('shale',461,390,277,0,.5,1);
          sprite('cactus',390,342,174,0,.5,1);
          sprite('blossom',315,292,174,0,.5,1);
          sprite('yucca',596,448,144,0,.5,1);
          sprite('quail',1030,444,154,0,.5,1);
        }
        if(p.kind==='bank'){
          sprite(quarryCut?'amethyst':'pear',left+46,p.y+14,151,0,.5,1);
          sprite(quarryCut?'gold':'blossom',left+152,p.y+10,121,0,.5,1);
        }
        // Undercut the sandstone below the contact line. Keep the painted
        // lip at the exact x of the launch and the lower path unobstructed.
        const y=top.at(-1)[1];
        const face=p.kind==='path'?[right,580]:[
          right-2,y+15,right-15,y+39,right-13,y+44,right-25,y+61,
          right-35,y+69,right-53,y+112,right-62,y+116,right-70,580
        ];
        const base=Math.min(...top.map(a=>a[1]));
        const under=p.kind==='bank'?[left+61,580,left+50,base+112,left+45,base+97,
          left+30,base+83,left+25,base+49,left+8,base+32,left,base+11]:[left,580];
        c.save();
        path([...line,...face,...under],'#7a3331',ink,4);c.clip();
        const size=914;
        for(let j=0;j*size<p.w;j++){
          const x=left+j*size;
          if(x+size<view||x>view+w)continue;
          c.save();c.translate(x+(j%2?size:0),base-12);c.scale(j%2?-1:1,1);
          c.drawImage(rock,0,0,size+1,457);
          c.restore();
        }
        const grad=c.createLinearGradient(0,base,0,556);
        grad.addColorStop(0,quarryCut?'#702a5359':'#84261700');grad.addColorStop(1,'#21092992');
        box(left,base,p.w,580-base,grad);
        if(p.kind!=='path'){
          path([...face,right-87,y+112,right-53,y+84,right-40,y+47,right-5,y+18],'#2e142b78');
          path([right-1,y+13,...face.slice(0,10)],'','#f9973d',5);
          path([right-12,y+37,right-57,y+68,right-54,y+85,right-68,y+97],'','#42172890',3);
        }
        const rim=(offset,color,lw)=>path(line.map((n,i)=>i%2?n+offset:n),'',color,lw);
        rim(13,'#441825a6',37);rim(9,'#b4501d',27);rim(6,'#f7a340',18);
        rim(2,'#ffd37f',10);rim(0,'#fff6c2',4);
        for(let x=Math.max(left,Math.floor(view/21)*21);x<Math.min(view+w,right);x+=21){
          const k=Math.sin(x*137);
          oval(x,R.surface(p,x)+10+k*3,3+k*2,1.4,'#aa4a2775');
        }
        c.restore();
        if(p.kind==='hill'){
          sprite('shale',282,561,398,0,.5,1);
          sprite('yucca',316,562,221,0,.5,1);
          sprite('poppy',460,567,152,0,.5,1);
        }
        return;
      }
      if(p.kind==='hill'){
        cactus(36,211,.88); cactus(345,275,.69);cactus(382,304,.43);
      }
      if(p.kind==='bank'){cactus(p.x+64,p.y,.88);cactus(p.x+106,p.y,.5);}
      const bottom=570;
      const line=top.flat();
      let cut='#ac4934';
      if(junction){
        cut=c.createLinearGradient(0,Math.min(...top.map(point=>point[1])),0,bottom);
        cut.addColorStop(0,'#d88a54');cut.addColorStop(.5,'#b55a42');cut.addColorStop(1,'#733a3d');
      }else if(quarryCut){
        cut=c.createLinearGradient(0,p.y,0,bottom);
        cut.addColorStop(0,'#db905f');cut.addColorStop(.22,'#aa5343');cut.addColorStop(1,'#673548');
      }
      path([...line,p.x+p.w,bottom,p.x,bottom],cut,ink,4);
      c.save();c.clip();
      if(quarryCut){
        for(let i=Math.floor(view/103)-1;i<(view+w)/103+1;i++){
          const x=i*103,y=R.surface(p,x),a=mod(i*31,28),b=mod(i*47,42);
          path([x,y+13,x+84+a,y+13,x+72,y+61,x+96,y+105,x+65-b,y+157,x-9,y+143,x+17,y+71],
            i%2?'#f4995938':'#7937424a');
          path([x+9,y+30,x+45+a,y+33,x+87,y+29,x+77,y+38,x+42,y+42,x+5,y+36],'#f4bc8566');
          path([x,y+70,x+31+b,y+62,x+91,y+74,x+103,y+67,x+103,y+81,x+89,y+83,x+31+b,y+76,x,y+81],'#62354772');
          path([x+56,y+20,x+48,y+62,x+60,y+85,x+52,y+114],'','#66344585',2);
        }
        // Shadow below the whole continuous ledge and down its cut faces.
        const shade=c.createLinearGradient(0,p.y+8,0,p.y+50);
        shade.addColorStop(0,'#331d37a5');shade.addColorStop(1,'#331d3700');
        box(p.x,p.y+8,p.w,42,shade);
        const cutShade=c.createLinearGradient(p.x,0,p.x+p.w,0);
        cutShade.addColorStop(0,'#4c283a9c');cutShade.addColorStop(.08,'#4c283a00');
        cutShade.addColorStop(.92,'#4c283a00');cutShade.addColorStop(1,'#4c283a9c');
        box(p.x,p.y+9,p.w,bottom-p.y,cutShade);
      }else if(junction){
        for(let i=Math.floor(view/127)-1;i<(view+w)/127+1;i++){
          const x=i*127,y=R.surface(p,x),z=R.surface(p,x+124),a=mod(i*43,34);
          path([x,y+10,x+65+a,(y+z)*.5+18,x+115,z+17,x+94,z+75,x+111,z+141,
            x+60-a*.4,z+212,x+24,y+171,x+37,y+84],i%2?'#d27a4c55':'#7839416b');
          // The thin uneven seams continue with the slope instead of repeating disconnected upright slabs.
          for(let j=0;j<3;j++){
            const d=39+j*57+mod(i*13+j*23,17);
            path([x,y+d,x+43,y+(z-y)*.34+d+6,x+84,y+(z-y)*.67+d-3,x+127,z+d+5,
              x+127,z+d+13,x+79,y+(z-y)*.67+d+6,x+37,y+(z-y)*.34+d+15,x,y+d+9], '#6f353c5e');
            path([x,y+d-1,x+43,y+(z-y)*.34+d+5,x+84,y+(z-y)*.67+d-4,x+127,z+d+4],'','#f7b96e68',2.4);
          }
          path([x+65+a,(y+z)*.5+32,x+61+a,(y+z)*.5+83,x+72+a,(y+z)*.5+125], '', '#703a416b',2.5);
        }
        const shadow=top.flatMap(([x,y])=>[x,y+10]);
        const shadowBase=top.slice().reverse().flatMap(([x,y])=>[x,y+39]);
        path([...shadow,...shadowBase],'#5e303d60');
        path(top.flatMap(([x,y])=>[x,y+19]),'','#743944',3);
      }else for(let i=Math.floor(view/67)-1;i<(view+w)/67+1;i++){
        const x=i*67,y=R.surface(p,x);
        path([x,y,x+54,y,x+40,y+128,x+12,y+151],i%3?'#c65731':'#d96c33');
        path([x+3,y+45,x+47,y+43,x+35,y+55,x+6,y+56],'#ed8c46');
        box(x+8,y+74+mod(57*i,73),29,8,'#913c35',4);
      }
      c.restore();
      c.save();c.lineJoin='round';
      for(const [o,color,lw] of [[12,ink,25],[10,'#e78039',19],[3,'#ffe18a',7]]){
        path(line.map((n,i)=>i%2?n+o:n),'',color,lw);
      }
      c.restore();
    }
    function depot(time){
      if(!reduced.matches && R.gallery.ready('depot')){
        c.save();
        for(let i=0;i<5;i++){
          const f=(time*.46+i/5)%1;
          c.globalAlpha=.42*(1-f);
          const x=757+f*(103+10*Math.sin(time)),y=147-f*133;
          sprite('steam',x,y,36+f*120,46+f*131,.5,.64);
        }
        c.restore();
      }
      if(sprite('depot',820,447,346,325,.5,1)){
        c.save();c.translate(859,260);
        c.textAlign='center';c.textBaseline='middle';c.fillStyle='#482619';
        c.font='bold 17px Georgia,serif';c.fillText('STATION',0,0);
        c.restore();return;
      }
      const timber=c.createLinearGradient(680,233,942,425);
      timber.addColorStop(0,'#ab603e');timber.addColorStop(.53,'#884437');timber.addColorStop(1,'#59323a');
      box(678,213,263,215,timber,3,ink,5);
      for(let i=0;i<10;i++){
        const x=684+i*25;
        box(x,233,19,190,i%3?'#cf73453b':'#e58a5149');
        box(x,233,2,190,'#e9a56860');
        path([x+12,263,x+9,299+mod(i*17,24),x+14,371,x+11,410],'','#542d3b80',1.5);
        oval(x+5,249,2.5,2.5,'#472a37');oval(x+12,416,2,2,'#542d37');
      }
      box(681,238,257,16,'#472c3a70');
      box(678,419,263,10,'#532e38');
      for(const x of [795,858]){
        box(x-7,280,65,88,'#542c37',2);
        const glass=c.createLinearGradient(x,280,x+51,361);
        glass.addColorStop(0,'#5f9ca2');glass.addColorStop(.36,'#386071');glass.addColorStop(1,'#273e58');
        box(x,280,51,81,glass,0,'#f5ba64',5);
        path([x+4,315,x+34,282,x+47,282,x+19,318],'#b5e2cc54');
        box(x+23,280,5,81,'#f5ba64');box(x,315,51,6,'#f5ba64');
        box(x-6,359,63,6,'#eda868',1);
      }
      const roof=c.createLinearGradient(0,168,0,235);
      roof.addColorStop(0,'#3f7580');roof.addColorStop(1,'#233c52');
      path([645,235,704,168,912,168,971,235],roof,ink,6);
      for(let i=0;i<8;i++){
        path([651+i*43,230,706+i*29,175],'','#183344',7);
        path([655+i*43,230,710+i*29,175],'','#81a29f',2.5);
      }
      box(650,227,316,14,'#f9bd55',3,ink);
      box(721,180,176,54,'#a53027',5,cream,4);
      text('STATION',809,208,30);
      box(673,236,12,192,'#5e3030');
    }
    // On all four carriage paintings the last wheel row is 238 in a
    // 245-pixel crop. At the roof anchor that is -16 + 239 * 189 / 245.
    const wheelLine=168;
    function train(x,y,w,id,time,car='redCar',junction=false,hanging=false){
      if(!hanging && R.gallery.ready('railcars')){
        const scale=(w+44)/710;
        for(const centre of [156,555]){
          const at=x-22+centre*scale;
          oval(at,y+wheelLine,91*scale,3.5,'#25142366');
          for(const d of [-44,44])oval(at+d*scale,y+wheelLine,32*scale,2.6,'#24141cb8');
        }
      }
      if(sprite(car,x-22,y-16,w+44,189)){
        // A level rim, the full length of the collision strip, sits above the
        // moulded roof. The couplers outside it aren't landing surfaces.
        box(x-1,y-2,w+2,8,'#773622',3,ink,2);
        box(x,y-2,w,4,'#ffe7a6',2);
        if(car==='redCar'){
          c.save();c.translate(x+w*.5,y+120);c.scale(w/500,1);
          c.font='bold italic 12px Georgia,serif';c.textAlign='center';c.fillStyle='#ffe09b';
          c.textBaseline='middle';c.fillText('RATTLETRAP',0,0);c.restore();
        }
        return;
      }
      c.save(); c.translate(x,y);
      let red=id%2?'#19828a':'#cb3e2b';
      if(junction){
        red=c.createLinearGradient(0,8,0,134);
        red.addColorStop(0,id%2?'#4fb6ad':'#e7764b');
        red.addColorStop(.35,id%2?'#19828a':'#cb3e2b');
        red.addColorStop(1,id%2?'#1b545e':'#7c2936');
      }
      box(8,6,w-16,128,red,12,ink,6);
      if(junction){
        box(16,17,w-32,7,'#ffe3a34f',3);
        box(14,116,w-28,6,'#151e395c',2);
        for(let a=96;a<w-13;a+=61){
          box(a,25,3,56,'#18303b65',1);
          oval(a+2,117,2.5,2.5,'#efd0a1','#5a3543',1);
        }
        box(20,126,w-40,13,'#242c41',3,ink,2);
        for(const a of [83,w-83])box(a-52,132,104,21,'#3f4855',6,ink,3);
      }
      box(9,92,w-18,21,'#782c33');box(9,84,w-18,8,'#ffb53c');
      box(20,24,65,107,'#593243',5,ink);
      box(30,35,45,45,'#ffc979',6,ink);
      for(let a=105;a<w-48;a+=61){
        box(a,28,47,46,'#ffe5a1',5,ink,4);
        box(a+4,32,39,13,'#ec8e52',2);
        path([a+6,67,a+25,36,a+34,36,a+15,67],'#fff6c7');
      }
      for(const a of [52,115,w-115,w-52]){
        oval(a,142,28,28,'#546074',ink,8);
        oval(a,142,10,10,'#ffb750',ink);
        const k=time*8;
        oval(a+16*Math.sin(k),142+16*Math.cos(k),4,4,cream);
      }
      box(-3,0,w+6,18,'#435369',5,ink,5);
      box(-2,-1,w+4,6,'#ffeab1',3);
      if(junction){
        box(3,7,w-6,3,'#729394',1);
        for(let a=24;a<w-11;a+=64)box(a,7,2,8,'#28354a',1);
      }
      c.restore();
    }
    function arrow(x,y){
      for(let i=0;i<3;i++)path([x+i*25,y,x+i*25+9,y,x+i*25+21,y-12,x+i*25+30,y-12,x+i*25+13,y+7,x+i*25+1,y+7],cream);
    }
    function jumpStrip(x,y,w){
      if(!sprite('greenPlate',x-1,y-1,w+2,34))box(x,y,w,29,'#007955',5,'#112938',4);
      box(x+3,y,w-6,3,'#bdff83',2);
      const n=Math.max(1,Math.round(w/36));
      for(let j=0;j<n;j++){
        const a=x+w*(.08+.84*(j+.5)/n);
        path([a-9,y+22,a,y+12,a+9,y+22],'','#04342f',8);
        path([a-9,y+21,a,y+11,a+9,y+21],'','#e6ff86',5);
      }
    }
    function rail(x,y,w,dim=false,mine=false){
      if(R.gallery.ready('bridges')){
        // Draw cleanly under each rail, with no art above the collision lip.
        if(!dim)deck(mine?'steel':'wood',x,y+12,w,Math.min(145,Math.max(84,557-y)));
        deck('rail',x,y,w,38);
        return;
      }
      if(dim)c.globalAlpha=.44;
      const timber=mine?c.createLinearGradient(0,y+12,0,540):'#804139';
      if(mine){timber.addColorStop(0,'#92594f');timber.addColorStop(.48,'#6f3f46');timber.addColorStop(1,'#3b2c43');}
      for(let a=x+14;a<x+w-12;a+=112){
        box(a,y+10,18,540-y,timber,0,ink);
        path([a+10,y+99,Math.min(a+102,x+w-5),y+16],'','#532735',12);
        box(a+2,y+26,5,540-y,'#c26840');
        if(mine){
          path([a+10,y+101,Math.min(a+102,x+w-5),y+18],'','#c88c6266',3);
          box(a-5,y+27,28,21,'#272b40',3,ink,2);
          box(a-4,y+28,26,4,'#8c8f86',1);
          for(const b of [a+1,a+16])oval(b,y+37,3,3,'#c5a177','#39303e',1.5);
          path([a+6,y+53,a+9,y+74,a+6,y+86],'','#4d3041',1.5);
        }
      }
      c.globalAlpha=1;
      box(x,y+8,w,24,mine?'#6e4247':'#7b3834',3,ink,5);
      for(let a=x+5;a<x+w-16;a+=29){
        box(a,y+9,18,17+2*Math.sin(a), '#d7833e',2);
        box(a,y+12,18,4,'#954428');
        oval(a+9,y+21,3,3,'#683336');
        oval(a+8,y+20,1.5,1.5,sand);
      }
      box(x,y,w,12,'#30727e',3,ink,4);
      box(x,y,w,5,cream,2);
      if(mine)box(x+2,y+31,w-4,8,'#241d37a8',2);
      for(let a=x+41;a<x+w-52;a+=142){
        path([a,y,a+21,y,a+11,y+10,a-9,y+10],'#ffffff6b');
        box(a+41,y+2,3,9,'#195162');
      }
    }
    function bale(x,y){
      box(x,y-57,102,57,'#b07835',9,'#813c28',3);
      box(x+1,y-57,100,38,'#e1aa48',8);
      for(let i=0;i<5;i++){
        const a=x+15+15*i;
        path([a-9,y-43,a+9,y-67+i%2*6,a+6,y-45,a+22,y-49],'#f8c456');
        box(a-4,y-25+i%2*6,14,4,'#90502b',2);
      }
      for(const a of [x+20,x+76])box(a,y-59,7,59,'#903e2e',2);
    }
    function loft(p,s,time){
      const t=R.tracks[s.index], i=t.impacts.findIndex(item=>item.kind==='floor');
      const panel=t.impacts[i], x=R.propX(t,panel,s.time), y=p.y, half=panel.w/2;
      // Leave the lower railway visible through the open doors. The
      // amber, breakable section is exactly the width of the dive target.
      c.save();c.translate(x,y);
      if(!R.gallery.ready('structures'))box(-490,-260,980,568,'#713630');
      for(let j=0;j<4;j++){
        const a=-490+j*245;
        sprite('window',a-1,-261,247,266);
        sprite('trestle',a,14,246,220);
      }
      for(const a of [-489,488])sprite('timber',a,-298,56,620,.5);
      box(-501,-259,1002,503,'#1f12216a');
      for(const a of [-244,244]){
        path([a,-271,a,-150],'','#44201e',5);
        glow(a,-128,133,'#ffb448b3');
        sprite('lantern',a,-136,58,0,.5,.5);
        sprite('bales',a+Math.sign(a)*104,0,130,110,.5,1);
      }
      for(const a of [-122,122]){
        path([a-65,-89,a+66,-89,a-36,0,a-177,0],'#ffdf8542');
      }
      glow(0,6,179,'#ffb42184');
      glow(38,195,168,'#ff922888');
      if(s.hits[i])path([-half,0,half,0,half-89,205,-half-119,205],'#ffdc8125');
      for(let j=0;j<43;j++){
        const a=mod(j*159+time*11,980)-490, b=mod(j*43-time*16,366)-201;
        oval(a,b,1+j%3,1+j%3,'#ffe597a8');
      }
      c.restore();
      rail(p.x,y,x-half-p.x,true);
      rail(x+half,y,p.x+p.w-x-half,true);
      jumpStrip(470,y,140);
      if(!s.hits[i]){
        const end=p.x+p.w;
        box(end-17,y-65,18,65,'#752f30',3,ink);
        if(!sprite('stop',end-11,y-63,98,38,.5)){
          box(end-30,y-62,39,43,'#e3432e',6,ink,4);
          box(end-24,y-44,27,8,cream,2);
        }
        box(x-half,y,panel.w,37,'#b05e24',4,ink,4);
        for(let a=x-half+3;a<x+half-10;a+=18){
          path([a,y+31,a,y+3,a+15,y+3,a+13,y+28,a+9,y+44,a+6,y+27],'#ffc93e');
          box(a+1,y+1,13,8,'#fff0a3',2);
        }
        deck('hay',x-half,y,panel.w,69);
        for(const a of [x-half*.62,x+half*.62]){
          path([a-25,y+8,a,y+19,a+25,y+8,a+25,y+24,a,y+39,a-25,y+24],'#ee4524',ink,3);
        }
      }
    }
    function spring(p,used,base){
      const [[x,y],[b,h]]=p.points, w=Math.hypot(b-x,h-y), r=w/2;
      const a=(b+x)/2, head=(h+y)/2+59;
      oval(a,base,76,6,'#3917339c');
      if(base>head+14 && !sprite('coil',a,head,64,base-head,.5)){
        box(a-16,head,32,base-head,'#503453',4,ink);
        box(a-10,head,9,base-head,'#b37551');
        for(let z=head;z<base-18;z+=21)path([a-22,z+15,a+22,z+4],'','#df9050',8);
        box(a-40,base-11,80,12,'#83544b',4,ink);
      }
      c.save();c.translate(x,y);c.rotate(Math.atan2(h-y,b-x));
      if(sprite('spring',-3,-7,w+6,128)){
        box(0,0,w,7,used?'#5affe0':'#ffeaa0',3,ink,2);
        for(const d of [-1,1]){
          const a=r+d*w*.31;
          path([a-12,43,a,31,a+12,43],'','#632d25',10);
          path([a-12,43,a,31,a+12,43],'',cream,5);
        }
        c.restore();return;
      }
      box(6,6,w-12,69,'#ae2431',12,ink,5);
      box(10,16,w-20,22,'#ed4731',5);
      for(let a=16;a<w-30;a+=32)path([a,14,a+16,60,a+32,14],'','#fac168',5);
      box(3,59,w-6,14,'#e9932e',6,ink,4);
      box(0,0,w,16,used?'#51e2bb':'#ffd54e',7,ink,5);
      box(6,2,w-12,5,cream,3);
      for(const d of [-1,1]){
        const a=r+d*w*.31;
        path([a-18,44,a-1,23,a+20,35],'',ink,12);
        path([a-18,44,a-1,23,a+20,35],'',cream,6);
      }
      c.restore();
    }
    function trestle(x,p){
      const {w,y}=p;
      // Fixed trestle beneath the moving wheels, recessed behind the playable roof.
      const left=p.x-Math.abs(p.swing||0), railY=y+173;
      if(R.gallery.ready('structures')&&R.gallery.ready('bridges')){
        for(let a=left+5;a<left+w+420;a+=220){
          sprite('trestle',a,railY+10,210,Math.max(175,625-railY));
        }
        // The rail has four rows of transparent padding in a 96-row crop.
        deck('rail',left,y+wheelLine-2,w+445,38);
        return;
      }
      for(let a=left+24;a<left+w+397;a+=172){
        path([a,railY+135,a+145,railY+17,a,railY+17,a+145,railY+135],'','#5c3550',11);
        for(const post of [a,a+145]){
          box(post-7,railY+9,14,540-railY,'#813e47',2,'#4e2c45',4);
          box(post-5,railY+17,4,540-railY,'#b66a50');
        }
      }
      box(left,railY,w+450,18,'#66334a',3,'#4e2c45');
      box(left,railY,w+450,4,'#dc8865');
      for(let a=left+10;a<left+w+440;a+=34){
        oval(a,railY+10,4,4,'#cb6a51','#432b40',2);
        oval(a-1,railY+9,1.5,1.5,cream);
      }
      for(const wheel of [52,115,w-115,w-52])oval(x+wheel,railY,34,5,'#291835bb');
    }
    function junctionRailbed(x,p){
      // A separate receding track segment supports each car throughout its horizontal oscillation.
      const swing=Math.abs(p.swing||0), left=p.x-swing-24, width=p.w+swing*2+48;
      const railY=p.y+173, depth=Math.max(75,570-railY);
      if(R.gallery.ready('bridges')){
        deck('wood',left,railY+4,width,depth);
        deck('rail',left,p.y+wheelLine-2,width,32);
        return;
      }
      for(let a=left+22;a<left+width-20;a+=154){
        path([a,railY+depth,a+127,railY+18,a,railY+18,a+127,railY+depth],'','#653646',9);
        box(a-7,railY+13,14,depth,'#854e4d',2,'#593544',2);
        box(a-4,railY+16,3,depth-3,'#bb755b');
        box(a-10,railY+20,20,7,'#593748',2);
      }
      box(left,railY,width,14,'#51374a',2,'#452f43',2);
      box(left,railY,width,3,'#ba8b76');
      for(let a=left+7;a<left+width-5;a+=33)box(a,railY+6,15,4,'#a26251',1);
      for(const a of [52,115,p.w-115,p.w-52])oval(x+a,railY-2,29,4,'#2918359c');
    }
    function cart(x,p,s,time,right){
      const {w,y,lever}=p;
      trestle(x,p);
      train(x,y,w,1,time);
      box(x+3,y-2,w-6,3,'#fff6d1',1);
      box(x+11,y+20,5,106,'#ffd071a3',2);
      const a=x+lever;
      leverArt(a,y,s.done,97);
      if(right>a+95)text(s.done?'FREE!':'UNCOUPLE',a,y-118,27);
      const gap=s.done?73:0;
      box(x+w-6,y+93,36,15,'#4a5062',3,ink);
      box(x+w+30+gap,y+93,33,15,'#4a5062',3,ink);
      train(x+w+60+gap,y,310,0,time);
    }
    function axleGuide(track,x,view,w){
      // The flywheel's sliding carrier spans the pits behind the timber trestle.
      const y=track.platforms[0].y+62, end=track.platforms[track.platforms.length-1].x;
      c.save();c.globalAlpha=.5;
      box(-80,y-8,end+80,18,'#354362',3,'#11192b',4);
      box(-80,y-6,end+80,3,'#63607a');
      box(-80,y+4,end+80,4,'#171d32');
      for(let p=Math.floor(view/92)*92;p<Math.min(end,view+w+14);p+=92){
        box(p-10,y-13,20,27,'#43516a',4,'#191c32',3);
        oval(p,y,5,5,'#7a6771','#202439',2);
      }
      c.restore();
      if(!Number.isFinite(x))return;
      const h=track.wheel.y;
      path([x-8,h,x-35,y,x+35,y,x+8,h],'#854534','#332137',6);
      path([x,h,x-19,y-18,x+19,y-18],'#462c40');
      box(x-46,y-22,92,44,'#873c36',9,'#301e33',5);
      for(const a of [x-27,x+27]){
        oval(a,y,15,15,'#506077',ink,5);oval(a,y,6,6,'#ffae49',ink);
      }
    }
    function ledge({x,y,w,kind},bracket=false,mine=false){
      const roof=kind==='roof';
      c.save();c.translate(x,y);
      if(!roof){
        for(const sign of [1,-1]){
          const a=sign===1?18:w-18, b=a-sign*45;
          if(sign===1&&bracket)continue;
          path([a,8,b,-y],'','#55324b',7);
          path([a-1,8,b-1,-y],'','#c67548',2);
          if(mine){
            path([a+3,-8,a-sign*9,-62],'','#30243c',9);
            path([a+1,-8,a-sign*11,-62],'','#ab816d',2);
            box(a-15,-12,30,24,'#302b40',4,ink,3);
            box(a-11,-11,22,8,'#845d55',3);
            oval(a+8,2,3,3,'#edab66',ink,1.5);
          }
          box(a-8,-18,16,30,'#5e4253',4,ink,3);
          box(a-9,-14,18,5,'#e89b4b');
          oval(a,-2,5,5,'#f6b849',ink,2);
        }
      }
      const steel=c.createLinearGradient(0,6,0,54);
      steel.addColorStop(0,roof?'#fb8440':'#497489');
      steel.addColorStop(1,roof?'#94263b':'#292b48');
      box(1,3,w-2,roof?32:46,steel,6,ink,5);
      if(roof){
        for(let a=25;a<w-14;a+=33){
          path([a,8,a-17,30],'','#6e2d3d',6);
          path([a+3,8,a-14,30],'','#ffaf56',3);
        }
      }else{
        const n=Math.floor(w/80), step=(w-16)/n;
        for(let i=0;i<n;i++){
          const a=8+step*i;
          path([a,12,a+step*.5,40,a+step,12],'','#17263f',13);
          path([a,10,a+step*.5,38,a+step,10],'','#ba6c40',8);
          path([a,8,a+step*.5,36,a+step,8],'','#ffbf58',3);
          oval(a+step*.5,38,5,5,'#678396',ink,2);
          oval(a+step*.5-1,36,1.8,1.8,cream);
        }
      }
      box(0,0,w,14,roof?'#f09c39':'#ed852e',3,ink,4);
      box(1,1,w-2,5,cream,2);
      if(mine && !roof){
        const lip=c.createLinearGradient(0,14,0,29);
        lip.addColorStop(0,'#171c33bf');lip.addColorStop(1,'#171c3300');
        box(8,14,w-16,15,lip);
        for(const a of [18,w-18]){
          if(bracket&&a===18)continue;
          box(a-14,7,28,9,'#4c3746',2,ink,1.5);
          box(a-12,7,24,2,'#c48d63');
        }
      }
      for(let a=41;a<w-43;a+=141)path([a,2,a+30,2,a+19,12,a-11,12],'#ffffff6b');
      if(R.gallery.ready('bridges'))deck(roof?'rail':'steel',-2,-1,w+4,roof?44:60);
      c.restore();
    }
    function kicker({x,top,bottom,optional}){
      const w=optional?25:54, h=bottom-top;
      c.save();c.translate(x+26,top);
      if(R.gallery.ready('machines')){
        c.translate(w,0);c.scale(-1,1);
        if(optional)c.globalAlpha=.84;
        const n=Math.max(1,Math.round(h/95));
        if(n>1)sprite('post',w*.5,0,w*.84,h,.5);
        for(let i=0;i<n;i++)sprite('kicker',-10,i*h/n,w+11,h/n+1);
        box(w-4,4,5,h-8,'#a4fdec',2,'#0d4958',1.5);
        c.restore();return;
      }
      if(optional)c.globalAlpha=.74;
      else{
        path([w-10,44,w+16,67,w+16,h-26,w-10,h-12],'#79404c',ink,4);
        for(const y of [75,h-36])oval(w+7,y,5,5,'#ffc05a',ink,2);
      }
      const sheen=c.createLinearGradient(0,0,w,0);
      sheen.addColorStop(0,'#5dffcd');sheen.addColorStop(.16,'#17bba4');
      sheen.addColorStop(1,'#124363');
      box(0,0,w,h,sheen,5,ink,5);
      box(0,3,5,h-6,'#bffff0',2);
      for(let y=65;y<h-19;y+=37){
        const a=w*.54;
        path([a+5,y+13,a-9,y,a+5,y-13],'','#124363',12);
        path([a+5,y+13,a-9,y,a+5,y-13],'',cream,7);
      }
      box(-1,h-15,w+2,15,'#ffb83b',3,ink,3);
      box(5,h-13,w-10,3,cream);
      c.restore();
    }
    function medallion(x,y,i){
      if(!sprite('diamond',x,y,55,55,.5,.5))
        path([x,y-24,x+24,y,x,y+24,x-24,y],'#ffd956','#48211a',3);
      text(String(i+1),x,y+1,24,'#341f24','');
    }
    function axle(x,y,r){
      if(sprite('hub',x,y,r*2.16,r*2.16,.5,.5))return;
      oval(x,y,r,r,'#385475',ink,4);
      oval(x,y,r*.71,r*.71,'#be7332',ink,3);
      oval(x,y-1,r*.55,r*.45,sand);
      oval(x,y,r*.3,r*.3,ink);
      oval(x-r*.41,y-r*.38,r*.13,r*.12,cream);
    }
    function bin(p,x,s){
      const {y,w}=p, half=w/2, mid=x+half, skip=p.kind==='skip';
      const slope=skip?(R.surface(p,x+w,s)-R.surface(p,x,s))/w:0;
      const on=s.hits[p.mark];
      if(skip){
        if(!sprite('stand',mid,y+23,195,560-y,.5))
          path([mid-94,554,mid-20,y+20,mid+20,y+20,mid+94,554],'#7b3c46',ink,6);
      }else{
        const left=p.x-p.swing, right=p.x+w+p.swing;
        box(left-75,y+84,right-left+158,16,'#475973',5,ink,5);
        box(left-75,y+85,right-left+158,4,'#869caa');
        for(const a of [left,right]){
          box(a-10,y+94,20,75,'#6b4654',3,ink);
          axle(a,y+91,16);
        }
        for(const a of [x+77,x+w-77])axle(a,y+88,21);
      }
      c.save();c.translate(x,y-slope*half);c.transform(1,slope,0,1,0,0);
      if(!sprite('skip',0,-10,w,136)){
        path([3,11,w-3,11,w-51,88,47,88],skip?'#cf6232':'#5687a0',ink,6);
        for(let i=1;i<6;i++){
          const a=Math.round(w*i/6);
          box(a-10,21,20,65,'#32263b',4);
          box(a-8,23,12,58,skip?'#ab4935':'#46718b',3);
          oval(a-2,69,4,4,sand,ink,2);
        }
      }
      // The reflection follows the tilt of the skip or the skylight above the bucket.
      c.save();c.translate(skip?half+slope*w:1015-x,44);c.scale(1,.38);
      glow(0,0,79,'#fff4bb52');c.restore();
      if(!sprite('bluePlate',0,-1,w,36))box(0,0,w,30,'#35607c',6,ink,5);
      box(3,0,w-6,3,cream,2);
      if(skip){
        const a=p.mark?half:0;
        if(!sprite('goldPlate',a,-1,half,36))box(a,0,half,30,'#ffb726',4,ink,4);
        if(on)box(a+6,5,half-12,25,'#892514dc',4);
        box(a+3,0,half-6,3,on?cream:'#fff3ad',2);
        for(let i=0;i<5;i++){
          const b=a+half*(.1+.8*(i+.5)/5);
          path([b-10,12,b,22,b+10,12],'',on?cream:'#58251c',5);
        }
        if(!on){
          glow(a+half/2,0,100,'#ffda498c');
          medallion(a+half/2,-33,p.mark);
        }
      }
      c.restore();
      if(skip){
        oval(mid+6,y+52,33,32,'#3d15257a');
        axle(mid,y+45,31);
      }
    }
    function launchRail(p,s){
      const up=R.rampReady(s);
      for(let x=p.x+34;x<p.x+p.w;x+=105){
        const y=R.surface(p,x,s);
        if(!sprite('pistonPost',x,y+14,61,548-y,.5)){
          box(x-18,y+12,36,540-y,'#644052',3,ink,4);
          box(x-13,y+12,8,540-y,'#c1795e');
          box(x-24,y+41,48,18,'#48607b',3,ink,4);
        }
        axle(x,y+44,12);
      }
      for(let j=1;j<p.points.length;j++){
        const x=p.points[j-1][0],y=R.surface(p,x,s),end=p.points[j][0],w=end-x;
        c.save();c.translate(x,y);c.transform(1,(R.surface(p,end,s)-y)/w,0,1,0,0);
        if(!sprite(up?'bluePlate':'goldPlate',0,0,w+1,36))
          box(0,0,w,35,up?'#087b8f':'#7a4148');
        if(!up)box(2,4,w-4,27,'#722619db',4);
        box(0,0,w,3,cream);
        for(let a=18;a<w-7;a+=29)path([a-6,10,a+4,18,a-6,26],'',up?'#85ffe2':'#d67c5e',6);
        c.restore();
      }
      if(up){
        const x=p.x+p.w, y=R.surface(p,x,s);
        for(let j=1;j<=7;j++)oval(x+j*31,y-j*34+j*j*2.85,5,5,cream,'#b34839',2);
      }
    }
    function skylight(track,s,time){
      const i=track.impacts.findIndex(item=>item.kind==='skylight'), item=track.impacts[i];
      const x=R.propX(track,item,s.time),{y,w}=item,left=x-w/2,right=x+w/2;
      const rim=[left,y,left+32,y+36,left+44,y+32,left+93,y+68,
        x+8,y+107,x+25,y+89,x+68,y+106,x+94,y+88,right-73,y+92,right-15,y+67];
      // The sun shaft is part of the background. Only the wooden shutter
      // blocks Pip. Its brass hinges stay fixed when the boards spring open.
      for(const a of [left,right]){
        const d=a===left?-1:1;
        sprite('timber',a+d*19,y-42,50,352,.5);
        path([a,y-8,a+d*112,-13],'','#2b1b24',7);
        path([a-2,y-8,a+d*112-2,-13],'','#d69757',2);
        path([a+d*56,y-132,a+d*56,y-82],'','#3e271e',4);
        glow(a+d*56,y-52,94,'#ffc45f78');
        sprite('lantern',a+d*56,y-52,53,0,.5,.5);
      }
      const beam=c.createLinearGradient(0,y,0,540);
      beam.addColorStop(0,s.hits[i]?'#fff6cdaa':'#83ebf654');beam.addColorStop(1,'#61dfff00');
      path([left,y,right,y,right-68,540,left-211,540],beam);
      for(let j=0;j<26;j++){
        const b=mod(j*57+time*16,215);
        oval(left+mod(j*93,w)-b*.38+Math.sin(j+time)*8,y+b,2,2,'#c5ffff8c');
      }
      for(const a of [left,right]){
        if(a===right&&s.hits[i])continue;
        box(a-24,y-20,48,44,'#496781',6,ink,5);axle(a,y+2,16);
      }
      if(s.hits[i]){
        path(rim,'','#4b707d',9);
        path(rim,'','#8db9bb',3);
        path([left+50,y+44,left+93,y+68,x+8,y+107,x-94,y+87],'#6498a9');
        path([x+8,y+107,x+24,y+89,x+69,y+106,x+41,y+110,x+11,y+138],'#85c5c8');
        path([left+18,y+12,left+59,y-1,left+45,y+12,left+78,y+10,left+45,y+25,left+18,y+22],'#d68141',ink,3);
        path([left+18,y+11,left+58,y+1,left+27,y+16],cream);
        glow(x,y,224,'#fff6b888');
        return;
      }
      if(R.gallery.ready('structures')){
        for(let j=0;j<4;j++)sprite('trapdoor',left+j*w/4,y-31,w/4+1,64);
      }else{
        box(left+11,y-22,w-22,45,'#c55a28',3,ink,4);
        for(const a of [x-143,x-78,x+78,x+143]){
          path([a-17,y+11,a,y-10,a+17,y+11],'',ink,11);
          path([a-17,y+11,a,y-10,a+17,y+11],'',cream,6);
        }
      }
      medallion(x,y,i);
    }
    function brambles(x,w,y){
      if(R.gallery.ready('machines')){
        deck('briar',x,y-2,w,70);
        return;
      }
      const g=c.createLinearGradient(x,y,x,y+129);
      g.addColorStop(0,'#654449');g.addColorStop(.26,'#473445');g.addColorStop(1,'#252838');
      box(x,y+29,w,201,g,2,ink,3);
      for(let a=x;a<x+w;a+=29){
        const width=Math.min(29,x+w-a);
        const tip=a+width*(.29+mod(a,6)*.075),base=a+width;
        path([a,y+32,tip,y,base,y+30,base,y+42,a,y+43],'#59404c',ink,2);
        path([a+3,y+29,tip,y,tip+width*.13,y+12,tip+3,y+16],'#efac81');
      }
      for(let a=x+21;a<x+w-22;a+=57){
        const h=42+mod(a*13,36);
        path([a-19,y+h+63,a+5,y+h,a-13,y+19,a+9,y+39,a+23,y+14,a+14,y+h,a+32,y+h+65],'#765158');
        path([a-13,y+19,a+5,y+29,a+9,y+39],'#d67c6a');
        path([a+23,y+14,a+15,y+42,a+21,y+32],'#d67c6a');
      }
    }
    function honeyDeck({x,y,w}){
      if(R.gallery.ready('bridges')){
        deck('honey',x,y,w,Math.min(113,w*.235));
        box(x,y,w,5,'#fff4bd',2,'#71340d',2);
        return;
      }
      c.save();c.translate(x,y);
      c.beginPath();c.rect(0,-4,w,172);c.clip();
      const wood=c.createLinearGradient(0,5,0,145);
      wood.addColorStop(0,'#a9673b');wood.addColorStop(.38,'#875336');wood.addColorStop(1,'#4e3a3d');
      path([0,2,w,2,w-9,61,w-50,85,w-72,105,w*.58,141,w*.31,103,34,84,9,56],wood,ink,4);
      c.save();c.clip();
      for(let i=0;i<w/42+1;i++){
        for(let j=0;j<3;j++){
          const a=i*38,b=27+j*43+i%2*21;
          const shadow=c.createLinearGradient(a-9,b-19,a+16,b+15);
          shadow.addColorStop(0,j===0?'#d38d4b':j===1?'#b97743':'#916042');
          shadow.addColorStop(.59,j===0?'#b77742':j===1?'#9a6039':'#72503c');
          shadow.addColorStop(1,'#6b473b');
          comb(a,b,25,shadow,'#593d3a',3);
          path([a-11,b-17,a+11,b-17,a+21,b-1],'','#dc9a5380',3);
          if(mod(x+i*39+j*41,7)<4){
            comb(a,b,12,'#82503684','#d89b5449',1.5);
            path([a-8,b-4,a-4,b-8,a+4,b-8],'','#f7be646a',1.7);
          }
        }
      }
      const light=c.createLinearGradient(0,1,0,135);
      light.addColorStop(0,'#30243890');light.addColorStop(.28,'#39253400');
      light.addColorStop(.67,'#39253400');light.addColorStop(1,'#402b36b0');
      box(0,11,w,135,light);
      c.restore();
      box(0,0,w,21,'#425a5c',3,ink,4);
      box(2,0,w-4,6,'#ffe69c',2);
      for(let a=17;a<w-11;a+=42)oval(a,12,3.5,3.5,'#9eaa89','#293941',2);
      c.restore();
    }
    function honeyPad(face,held){
      const {x,top,bottom}=face, h=bottom-top;
      const bolt=held?'#fff6b9':'#ffdf81';
      if(R.gallery.ready('structures')&&R.gallery.ready('bridges')){
        sprite('honey',x-4,top-2,75,h+6);
        sprite('chevrons',x+4,top+5,58,h-13);
        box(x,top+6,5,h-13,bolt,3);
        if(held)glow(x,top+h*.62,118,'#ffe89ca0');
        return;
      }
      const glaze=c.createLinearGradient(x,top,x+73,bottom);
      glaze.addColorStop(0,held?'#ffe883':'#fbc34b');glaze.addColorStop(.45,'#c77a24');
      glaze.addColorStop(1,'#864331');
      box(x,top,59,h,glaze,4,ink,4);
      c.save();c.beginPath();c.rect(x+3,top+3,54,h-6);c.clip();
      for(let a=top+18;a<bottom;a+=36){
        comb(x+19,a,20,'#d8973a','#a1582d');
        comb(x+44,a+18,20,'#e4a640','#a1582d');
      }
      c.restore();
      box(x,top,7,h,bolt,3);
      for(let a=top+19;a+10<bottom;a+=47){
        path([x+19,a+12,x+36,a-3,x+49,a+9],'','#693c32',8);
        path([x+19,a+11,x+36,a-4,x+49,a+8],'',bolt,4);
      }
      if(held)glow(x,top+h*.62,118,'#ffe89ca0');
    }
    function waxPatch(x,w,y,time){
      for(let a=x+17;a<x+w-23;a+=58)sprite('wax',a,y+13,59,45);
      const syrup=c.createLinearGradient(0,y-6,0,y+20);
      syrup.addColorStop(0,'#ee9b48');syrup.addColorStop(.55,'#aa5036');syrup.addColorStop(1,'#723c35');
      path([x,y+3,x+8,y-2,x+24,y-5,x+w-20,y-6,x+w-7,y-2,x+w,y+6,x+w-10,y+16,
        x+w-43,y+19,x+32,y+16,x+8,y+20],syrup,'#793f33',3);
      for(let a=x+16;a<x+w-15;a+=38){
        const b=y+3+3*Math.sin(a+time*2.5);
        oval(a,b,12+mod(a,6),2.5,'#ffdd8288');
      }
    }
    function waxDrum(x,y,hit,i){
      if(sprite('drum',x-12,y+9,74,hit?39:60,.5,1)){
        if(!hit)medallion(x-12,y-76,i);
        return;
      }
      const barrel=c.createLinearGradient(0,y-33,0,y+13);
      barrel.addColorStop(0,hit?'#9fa995':'#b1d5b6');barrel.addColorStop(.44,hit?'#697d71':'#5a9c91');
      barrel.addColorStop(1,'#315b65');
      box(x-42,y-31,54,39,barrel,9,ink,4);
      for(const a of [-34,2]){
        box(x+a,y-33,9,43,'#35495a',3);
        box(x+a,y-30,3,35,'#a0b5a1',2);
      }
      comb(x-16,y-12,10,hit?'#9b9c79':'#ffecaa','#5d573d');
      if(!hit)medallion(x-16,y-64,i);
    }
    function hiveShaft(view,w,time){
      const shade=c.createLinearGradient(0,0,0,540);
      shade.addColorStop(0,'#33283e');shade.addColorStop(.48,'#744949');
      shade.addColorStop(.77,'#874c45');shade.addColorStop(1,'#50384b');
      box(0,0,w,540,shade);
      const offset=view*.32;
      for(let col=Math.floor(offset/90)-1;col<=(w+offset)/90+1;col++){
        const x=col*90-offset;
        for(let row=0;row<7;row++){
          const y=row*104+mod(col,2)*52-32;
          const tint=mod(col*71+row*29,8);
          comb(x,y,62,'#4b344358','#502f4290',6);
          comb(x,y,49,tint<2?'#bc734b8a':'#5a3a48aa','#96614d73',5);
          path([x-37,y-1,x-18,y-34,x+19,y-34,x+35,y-6],'','#de9c644a',5);
          path([x-38,y+7,x-19,y+38,x+23,y+39,x+43,y+9],'','#38273c83',8);
          if(tint<2){
            const light=c.createRadialGradient(x-4,y-15,2,x,y,49);
            light.addColorStop(0,'#f8b56caa');light.addColorStop(1,'#9b514936');
            comb(x,y,37,light,'#b16f5073',4);
          }
        }
      }
      const beam=view*.53;
      for(let i=Math.floor(beam/394)-1;i<=(w+beam)/394;i++){
        const x=i*394-beam,h=410+mod(i*57,190);
        path([x-116,0,x-49,0,x+20,h*.39,x+34,h*.69,x+116,h,x+48,h,x-42,h*.69,x-57,h*.36],
          '#462d3f94','#513343aa',4);
        path([x-48,8,x+10,h*.39,x+22,h*.67,x+95,h],'','#c182554a',7);
      }
      const mist=c.createLinearGradient(0,45,0,530);
      mist.addColorStop(0,'#332c4374');mist.addColorStop(.57,'#c68a5f14');
      mist.addColorStop(1,'#d77e5637');
      box(0,45,w,485,mist);
      for(let i=Math.floor(beam/93)-1;i<=(w+beam)/93;i++){
        const x=i*93-beam+21*Math.sin(time*.73+i),y=82+mod(i*109,380);
        oval(x,y,2+mod(i,3),1.4,'#ffc98680');
      }
    }
    function beetle(x,y,w,time,hit){
      if(R.gallery.ready('suspension')){
        // The pivot is the brass stud at the root of each wing. Keep the
        // saddle rim exactly on the moving collision surface under Pip.
        c.save();c.translate(x,y);
        for(let i=0;i<2;i++){
          const pulse=reduced.matches?0:Math.sin(time*25+x*.012+i);
          c.save();c.translate(w*.29,37+i*6);c.rotate(.52-i*.36+pulse*.32);
          c.globalAlpha=.65-i*.14;
          sprite('gossamer',0,0,w*(.59-i*.04),44+10*pulse,.97,.55);
          c.restore();
        }
        sprite('jewelBeetle',w*.5,-1,w*1.16,96,.455);
        sprite('saddleRim',-1,-.5,w+2,9);
        if(hit){
          box(5,1,w-10,5,'#5ff4b6',2.5);
          box(9,1,w-18,2,'#edfff3',1);
        }
        c.restore();return;
      }
      c.save();c.translate(x,y);c.scale(w/180,1);
      const pulse=Math.sin(time*21+x*.013);
      for(const d of [-1,1]){
        const wing=c.createLinearGradient(72,17,85+d*60,90);
        wing.addColorStop(0,hit?'#dec9a583':'#ffe5aeb0');
        wing.addColorStop(1,hit?'#cdb7853d':'#f8bf6955');
        path([85,20,85+d*59,41+pulse*14,85+d*66,81+pulse*17,
          85+d*37,78+pulse*13,85+d*12,59],wing,'#79564ca0',3);
        path([85+d*4,28,85+d*53,68+pulse*12,85+d*56,47+pulse*14],
          '',hit?'#ffedbc60':'#fff2bc87',2);
      }
      for(let i=0;i<3;i++){
        const a=39+i*36,k=a+13*pulse*(i%2?1:-1);
        path([a,35,k-9,57,k-19,68,k-7,69],'','#3a344b',7);
        path([a,38,k-8,55,k-15,66],'','#7b6571',3);
      }
      if(sprite('beetle',-6,-7,204,81)){
        box(1,1,178,6,hit?'#9aefbb':'#ffeba0',3,ink,2);
        c.restore();return;
      }
      const shell=c.createLinearGradient(35,0,129,56);
      shell.addColorStop(0,hit?'#a4a889':'#9cdbc4');
      shell.addColorStop(.34,hit?'#648578':'#438f8c');
      shell.addColorStop(.66,'#326276');shell.addColorStop(1,'#433b5c');
      c.beginPath();c.moveTo(3,1);c.lineTo(179,1);
      c.bezierCurveTo(170,26,156,46,123,48);
      c.bezierCurveTo(75,61,21,43,3,1);c.closePath();
      c.fillStyle=shell;c.fill();c.lineWidth=4;c.strokeStyle=ink;c.stroke();
      path([37,5,52,23,82,37,123,39],'','#c1ebbb57',4);
      path([113,3,109,18,118,29,139,34],'','#334b60',4);
      path([26,15,40,22,61,27,52,18,37,13],'#c3f5c16f');
      oval(160,23,22,17,'#514762',ink,3);
      oval(169,21,7,7,'#ffe397');oval(171,20,3,4,'#433552');
      path([173,29,183,24,190,28,196,24],'','#51425e',4);
      path([172,14,180,5,192,9,197,3],'','#51425e',4);
      oval(197,3,3,3,'#f6cb84','#51425e',2);
      box(1,1,178,6,hit?'#c4d9a1':'#ffeba0',3);
      c.restore();
    }
    function cable(){
      c.save();
      c.lineWidth=8;c.strokeStyle='#352439';c.stroke();
      c.lineWidth=4;c.strokeStyle='#a87e64';c.stroke();
      c.lineWidth=2;c.strokeStyle='#ffdc9db5';c.setLineDash([2,3]);c.stroke();
      c.restore();
    }
    function hangingCable(p,x){
      // The carriage moves along the flat part between two rising spans.
      // Both ends run out through the canopy, even on a wide screen.
      const {y,w}=p,top=y-152,left=p.x+w*.28-p.swing,right=p.x+w*.75+p.swing;
      c.beginPath();c.moveTo(left-1180,top-330);
      c.quadraticCurveTo(left-365,top,left,top);
      c.lineTo(right,top);
      c.quadraticCurveTo(right+365,top,right+1180,top-330);
      cable();
      for(const a of [x+w*.28,x+w*.75]){
        if(sprite('carriageHanger',a,y+2,176,191,.5,1))continue;
        const b=top-1;
        oval(a,b,13,13,'#8b544e',ink,4);
        oval(a,b,4,4,'#ffda96');
        path([a,b+11,a-21,y-9,a+25,y-9,a,b+11],'','#3e394e',7);
        path([a,b+17,a-20,y-8],'','#c2b189',2);
        box(a-26,y-14,55,15,'#725269',4,ink,4);
      }
    }
    function droppingDeck(p,x,y){
      const moving=y>p.y+.3 && y<p.y+p.drop-.3;
      const posts=[x+15,x+p.w-15];
      for(const a of posts){
        const top=p.y-83,bottom=p.y+p.drop+34;
        path([a,-120,a,top+9],'','#442334',7);
        path([a-1.5,-120,a-1.5,top+7],'','#f7c071',2);
        if(sprite('liftPost',a,top-52,51,bottom-top+108,.5)){
          R.gallery.light(c,a,bottom+14,35,'#ffffcd','#ffbf1000','#ffb02c80');
          continue;
        }
        box(a+3,top+9,20,bottom-top,'#30233887',5);
        box(a-9,top,18,bottom-top,'#654653',3,'#503650',4);
        box(a-6,top+4,3,bottom-top-7,'#bb966d',2);
        box(a-2,top+2,7,bottom-top-4,'#423345',2);
        for(let b=top+31;b<bottom-13;b+=34)box(a+3,b,5,3,'#cfab787f',1);
        for(const b of [top+19,bottom-12])oval(a,b,4,4,'#e3bb7c','#654653',2);
        if(moving){
          box(a-6,y-28,3,19,'#ecb866',1.5);
          box(a+3,y+13,3,18,'#edb86d',1.5);
        }
      }
      honeyDeck({x,y,w:p.w});
      for(const a of posts){
        if(sprite('clamp',a,y+9,40,39,.5,.5)){
          if(moving)R.gallery.light(c,a,y+9,27,'#c5ffe9','#8fffbb00','#66ffa497');
          continue;
        }
        box(a-12,y+3,35,24,'#412e3d91',5);
        box(a-16,y-6,32,27,'#354b57',5,ink,3);
        path([a-12,y+11,a-12,y-3,a+9,y-3],'',moving?'#ffe5a0':'#b3c9b2',moving?3:2);
        oval(a,y+7,7,7,'#9fbbb2',ink,3);
        oval(a-1,y+6,2.5,2.5,moving?'#ffefbc':'#ffce75');
      }
      if(p.strip)jumpStrip(x+p.strip[0],y,p.strip[1]);
    }
    function waxPlug(x,y,item,hit,i){
      if(!hit && sprite('plug',x,y+4,113,item.h+7,.5,1)){
        medallion(x,y-item.h-24,i);return;
      }
      if(hit){
        box(x-24,y+5,48,13,'#634550',4,ink,2);
        box(x-18,y+7,36,3,'#bc8e64',2);
        return;
      }
      const top=y-item.h;
      const wax=c.createLinearGradient(x-28,top,x+20,y);
      wax.addColorStop(0,'#ffcb64');wax.addColorStop(.4,'#e9843c');wax.addColorStop(1,'#8c4143');
      path([x-26,y,x-32,top+17,x-16,top,x+17,top,x+30,top+17,x+26,y],wax,ink,4);
      path([x-26,top+17,x-13,top+4,x+16,top+4,x+25,top+13],'','#ffe89e',4);
      const center=(top+y)*.5+4;
      comb(x,center,14,'#915043','#713746',2);
      path([x-4,center-9,x+3,center-3,x-3,center+3,x+4,center+10],'','#ffce78',3);
      medallion(x,top-24,i);
    }
    function highwireSky(view,w,time,stage){
      const inside=stage===13, ravine=stage===14, switchyard=stage===15;
      const dusk=c.createLinearGradient(0,0,0,540);
      dusk.addColorStop(0,inside?'#263454':ravine?'#244969':switchyard?'#38566f':'#396e95');
      dusk.addColorStop(.57,inside?'#586880':ravine?'#789ea8':switchyard?'#b49c9a':'#9cb7bd');
      dusk.addColorStop(1,inside?'#aa887e':ravine?'#b5c4b9':switchyard?'#e6be89':'#e4b797');
      box(0,0,w,540,dusk);
      if(!inside){
        const sun=(switchyard?650:380)-view*.071, sy=ravine?116:switchyard?223:146;
        glow(sun,sy,230,ravine?'#bddde851':'#ffd8a264');
        oval(sun,sy,ravine?39:56,ravine?39:56,ravine?'#dcebe2':'#fbe9bc');
        for(let i=0;i<6;i++){
          const x=mod(i*311-view*.1+time*5,w+620)-305;
          cloud(x,170+i%3*70,1.3,'#bdd4db80');
        }
      }
      for(let layer=0;layer<3;layer++){
        const shift=view*(.12+layer*.13), stride=inside?310:390;
        const colors=inside
          ? [['#536480','#3b4b6b','#738398'],['#414e68','#36425b','#657482'],['#343e56','#29354b','#526275']]
          : [['#93aeb7','#7a98ab','#c9d6ce'],['#657f95','#536e86','#a9b9ba'],['#495f77','#3c5069','#6d8799']];
        const [stone,shadow,light]=colors[layer];
        for(let i=Math.floor(shift/stride)-1;i<=(shift+w)/stride+1;i++){
          const x=i*stride-shift,p=x+83+mod(i*79+layer*39,130);
          const tip=inside
            ? -22+layer*42+mod(i*32+layer*11,112)
            : 186+layer*89-mod(i*59+layer*27,146);
          path([x-70,540,x-36,tip+252,x+33,tip+161,p-39,tip+81,
            p-8,tip+32,p+21,tip,p+49,tip+59,p+71,tip+72,x+stride+49,540],stone);
          path([p+21,tip,p+49,tip+59,p+71,tip+72,x+stride+49,540,p+45,540,
            p+12,tip+225,p+38,tip+181,p+24,tip+120,p+35,tip+78],shadow);
          path([x+33,tip+161,p-39,tip+81,p-8,tip+32,p+21,tip,p+35,tip+78,
            p+6,tip+63,p-3,tip+90,p-20,tip+92,p-41,tip+139],light);
          if(layer>0)for(let j=0;j<4;j++){
            const a=x+mod(i*43+j*83,155),y=tip+174+j*42;
            path([a,y,a+41,y-28,a+93,y-33,a+65,y-17,a+32,y-13],light+'48');
          }
        }
      }
      const haze=c.createLinearGradient(0,270,0,540);
      haze.addColorStop(0,'#d0dddf00');haze.addColorStop(.48,inside?'#868e9e36':'#c8d8df5a');
      haze.addColorStop(1,inside?'#6b748566':'#e3b69c9c');
      box(0,270,w,270,haze);
      if(inside)return;
      // A railway far below follows the scree, with its apparent width narrowing toward the pass.
      const offset=view*.30;
      c.beginPath();c.moveTo(-390-offset%480,537);
      for(let i=Math.floor(offset/480)-1;i<=(offset+w)/480+1;i++){
        const x=i*480-offset;
        c.quadraticCurveTo(x+108,460-24*Math.sin(i*1.5),x+263,494+23*Math.cos(i));
        c.quadraticCurveTo(x+386,518,x+481,519);
      }
      c.strokeStyle='#4c526584';c.lineWidth=15;c.stroke();
      c.strokeStyle='#d0a08c9c';c.lineWidth=3;c.stroke();
      for(let i=0;i<4;i++){
        const x=mod(i*517-offset+time*12,w+890)-380;
        cloud(x,478+i%2*48,1.3+i%2*.8,'#c7dce09a');
      }
    }
    function summitFir(x,y,h,color,snow){
      const w=h*.3;
      path([x-3,y-h*.76,x+4,y-h*.76,x+6,y,x-6,y],color);
      for(let k=0;k<3;k++){
        const top=y-h*(1-k*.24),base=top+h*.62,spread=w*(.56+k*.23);
        path([x,top,x-spread*.46,top+h*.3,x-spread,base,x-6,base-9,
          x+spread*.93,base+1,x+spread*.43,top+h*.3],color);
        path([x,top,x-spread*.46,top+h*.3,x-spread*.77,base-9,
          x-7,base-17,x+spread*.67,base-12,x+spread*.31,top+h*.29],snow);
      }
    }
    function summitSky(view,w,time,stage){
      const chute=stage===17, finale=stage===19;
      const sky=c.createLinearGradient(0,0,0,540);
      sky.addColorStop(0,chute?'#294f78':finale?'#40577e':'#3e5888');
      sky.addColorStop(.48,chute?'#8fbfcf':finale?'#a7c5d0':'#a2c0cd');
      sky.addColorStop(1,chute?'#d7e3df':finale?'#f1d9b6':'#eed2bd');
      box(0,0,w,540,sky);
      const sun=470-view*.05,sy=106;
      glow(sun,sy,255,chute?'#c7effd88':finale?'#ffe6ac9f':'#ffd1b58f');
      oval(sun,sy,41,41,chute?'#e9fcf7':'#fff0c8');
      for(let i=0;i<4;i++)cloud(mod(i*517-view*.09-time*3,w+790)-270,
        110+i%3*57,.9+i%2*.36,'#e8f3ef62');
      // Wind-carved peaks overlap in four depth bands; the snow faces the light.
      const palettes=chute
        ? [['#86a7bc','#7892ad','#c0dae4'],['#66849e','#4f6b89','#c8e0e5'],['#4e6c83','#3d5874','#e0eaea']]
        : [['#94a4bb','#8095ad','#d4dade'],['#737f9a','#556984','#e2e7e5'],['#526b82','#435573','#dae7e7']];
      for(let layer=0;layer<3;layer++){
        const stride=425-24*layer,shift=view*(.09+layer*.16);
        const [stone,shadow,snow]=palettes[layer];
        for(let i=Math.floor(shift/stride)-1;i<(shift+w)/stride+1;i++){
          const x=i*stride-shift,tip=109+layer*100-mod(i*67+layer*29,142);
          const peak=x+95+mod(i*87+layer*19,117), shoulder=peak+76+mod(i*51,66);
          const silhouette=[x-65,540,x-22,tip+260,x+18,tip+198,peak-68,tip+100,
            peak-24,tip+47,peak,tip,peak+30,tip+73,shoulder,tip+107,
            shoulder+34,tip+174,x+stride+70,540];
          path(silhouette,stone);
          path([peak,tip,peak+30,tip+73,shoulder,tip+107,shoulder+34,tip+174,x+stride+70,540,
            peak+91,540,peak+34,tip+257,peak+59,tip+190,peak+9,tip+105],shadow);
          path([peak-68,tip+100,peak-24,tip+47,peak,tip,peak+30,tip+73,shoulder,tip+107,
            peak+48,tip+115,peak+30,tip+176,peak+13,tip+125,peak-7,tip+165,peak-16,tip+92,
            peak-48,tip+157,peak-51,tip+122,x+18,tip+198],snow);
          if(layer>0){
            path([peak+30,tip+73,shoulder,tip+107,peak+48,tip+115,peak+24,tip+132],'#b9d0df');
            for(let j=0;j<4;j++){
              const a=x+mod(i*53+j*101,212), b=tip+242+j*39;
              path([a,b,a+34,b-20,a+67,b-13,a+42,b-7,a+19,b+3],snow+'4a');
            }
          }
        }
      }
      const mist=c.createLinearGradient(0,258,0,540);
      mist.addColorStop(0,'#c5dce000');mist.addColorStop(.64,'#c5dce043');
      mist.addColorStop(1,'#c5dce08c');box(0,258,w,282,mist);
      const woods=view*.52;
      for(let i=Math.floor(woods/59)-1;i<=(woods+w)/59+1;i++){
        const x=i*59-woods+mod(i*47,26), y=500+mod(i*29,48);
        summitFir(x,y,72+mod(i*53,98),'#385d71b8','#a9c1ca96');
      }
      for(let i=0;i<12;i++){
        const x=mod(i*127-view*.24-time*19,w+190)-95;
        const y=88+mod(i*79+time*6,418);
        path([x,y,x+9+i%4,y-2],'','#f4fffa81',1.5);
      }
    }
    function boilerSky(view,w,time){
      // The boiler car is cut away to expose the working catwalks and lift shafts.
      const steel=c.createLinearGradient(0,0,0,540);
      steel.addColorStop(0,'#201c2e');steel.addColorStop(.35,'#49363d');
      steel.addColorStop(.71,'#40303b');steel.addColorStop(1,'#201f2d');
      box(0,0,w,540,steel);
      const shift=view*.36, stride=368;
      for(let i=Math.floor(shift/stride)-1;i<(shift+w)/stride+1;i++){
        const x=i*stride-shift;
        // Riveted panels and concave brass boiler faces sit behind the playable rail.
        box(x+8,20,stride-16,507,'#4f383d',18,'#2a2632',8);
        box(x+15,27,stride-30,493,'#795048',15,'#463440',4);
        const shade=c.createLinearGradient(x,43,x+stride,490);
        shade.addColorStop(0,'#492d3d');shade.addColorStop(.46,'#604040');shade.addColorStop(1,'#292832');
        box(x+18,33,stride-36,483,shade,12,'#442f3b',3);
        for(let y=50;y<526;y+=47)for(const a of [x+15,x+stride-15]){
          oval(a,y,5,5,'#95685a','#3e303a',2);oval(a-1,y-2,1.4,1.4,'#d2a786');
        }
        const a=x+stride*.5, b=305;
        const model=mod(i,3),wide=model===2;
        c.save();c.translate(a,b+(model===1?24:wide?10:0));
        c.scale(model===1?.83:wide?1.02:1,model===1?.85:wide?.73:1);
        c.translate(-a,-b);
        oval(a,b,123,144,'#342a35','#221e2e',7);
        const brass=c.createLinearGradient(a-112,b-120,a+120,b+125);
        brass.addColorStop(0,'#76493d');brass.addColorStop(.28,'#a96344');
        brass.addColorStop(.55,'#633b3b');brass.addColorStop(.83,'#3d3038');brass.addColorStop(1,'#654237');
        oval(a,b,111,132,brass,'#9d6849',4);
        oval(a,b,88,105,'#382a33','#4b3b3f',5);
        const furnace=c.createRadialGradient(a,b+16,0,a,b,101);
        furnace.addColorStop(0,'#f0b75b');furnace.addColorStop(.56,'#bd6d3e');furnace.addColorStop(1,'#462d34');
        oval(a,b,76,93,furnace,'#2f2833',6);
        for(let j=-2;j<=2;j++){
          const bar=a+j*25;
          box(bar-6,b-85+Math.abs(j)*8,12,168-Math.abs(j)*16,'#47343c',3,'#322833',2);
          box(bar-4,b-75+Math.abs(j)*8,3,149-Math.abs(j)*16,'#b37b53',2);
        }
        path([a-69,b-63,a-41,b-83,a+41,b-83,a+70,b-63],'','#f4bc624d',3);
        for(let k=0;k<12;k++){
          const angle=k*Math.PI/6;
          oval(a+101*Math.cos(angle),b+122*Math.sin(angle),4.5,4.5,'#b98251','#3a2d36',2);
        }
        box(a-27,88,54,99,'#70493f',7,'#322b36',5);
        box(a-19,88,10,95,'#a16b49',4);
        box(a-36,153,72,19,'#573b3a',4,'#352b35',3);
        oval(a,93,38,38,'#795347','#342b35',5);
        oval(a,93,28,28,'#ccc1a1','#593f3b',3);
        for(let j=0;j<7;j++){
          const angle=-2.55+j*.55;
          path([a+18*Math.cos(angle),93+18*Math.sin(angle),a+23*Math.cos(angle),93+23*Math.sin(angle)],'','#615047',2);
        }
        const needle=-1.4+Math.sin(time*.65+i)*.43;
        path([a,93,a+20*Math.cos(needle),93+20*Math.sin(needle)],'','#a14336',3);
        oval(a,93,4,4,'#704139');
        glow(a,b+19,138,'#f19a415a');
        c.restore();
        // A high frosted porthole admits cold outside light amid the hot iron.
        const port=x+51+(wide?14:0);
        c.save();c.translate(port,103);c.scale(model===1?.76:1,wide?.71:1);c.translate(-port,-103);
        oval(port,103,39,53,'#302a37','#4b3540',5);
        const glass=c.createLinearGradient(0,54,0,150);
        glass.addColorStop(0,'#7596ad');glass.addColorStop(1,'#cfd1bb');
        oval(port,103,30,44,glass,'#b78667',4);
        c.save();c.beginPath();c.ellipse(port,103,27,41,0,0,Math.PI*2);c.clip();
        path([port-44,144,port-9,80,port+8,113,port+25,91,port+47,144],'#798c97');
        path([port-9,80,port+1,103,port-6,96,port-15,100],'#d7dfcd');c.restore();
        c.restore();
        // Vary the car's machinery with offset regulator assemblies between boiler bays.
        if(model!==0){
          const pipeX=x+stride-56, radius=wide?13:9;
          path([pipeX,47,pipeX,175,pipeX-32,208,pipeX-32,458],'','#272632',radius*2+8);
          path([pipeX,47,pipeX,175,pipeX-32,208,pipeX-32,458],'',wide?'#6b5047':'#53434a',radius*2);
          path([pipeX-3,48,pipeX-3,173,pipeX-35,207,pipeX-35,455],'','#ba845b',3);
          for(const y of [61,154,356])box((y>200?pipeX-32:pipeX)-radius-5,y-6,radius*2+10,15,'#9f6a4c',4,'#352b39',3);
          const valveX=pipeX-32,valveY=wide?270:336,r=wide?26:19;
          oval(valveX,valveY,r,r,'#4d3941','#292633',5);
          oval(valveX,valveY,r-3,r-3,'#5e3e39','#b07a55',3);
          for(let j=0;j<5;j++){
            const angle=j*Math.PI*2/5;
            path([valveX,valveY,valveX+(r-5)*Math.cos(angle),valveY+(r-5)*Math.sin(angle)],'','#a96949',4);
          }
          oval(valveX,valveY,5,5,'#dbad78','#3b2f39',2);
        }
      }
      // Overhead steam mains and lower return pipes form continuous car-length structure.
      for(const [y,r,color,shine] of [[39,16,'#62413d','#a76f4e'],[477,13,'#463b42','#94614b'],[511,21,'#49363e','#754b40']]){
        box(0,y-r,w,r*2,color,7,'#261e2d',4);box(0,y-r+4,w,4,shine,2);
        const pipeShift=view*.59;
        for(let i=Math.floor(pipeShift/176)-1;i<(pipeShift+w)/176+1;i++){
          const x=i*176-pipeShift;
          box(x-10,y-r-4,20,r*2+8,'#936344',4,'#45333b',3);
          box(x-7,y-r,4,r*2,'#bf8751',2);
        }
      }
      for(let i=0;i<24;i++){
        const age=mod(time*.23+i*.157,1),x=mod(i*149-view*.43+age*32,w+100)-50;
        const y=515-age*360;
        oval(x,y,1+i%3,1+i%2,'rgba(250,184,104,'+(.33*(1-age))+')');
      }
      // Heavier, darker moving-parallax pipes frame the machinery without hiding the rider.
      const mainShift=view*.67;
      for(let i=Math.floor(mainShift/890)-1;i<(mainShift+w)/890+1;i++){
        const a=i*890-mainShift+90, big=mod(i,2)===0,r=big?17:10;
        const line=big?[a,-5,a,129,a+28,157,a+28,212]:[a,-5,a,92,a-48,115,a-48,181];
        c.save();c.lineCap='round';c.lineJoin='round';
        path(line,'','#2b2632',r*2+8);
        path(line,'',big?'#5e4144':'#51424a',r*2);
        path(line.map((value,j)=>j%2?value:value-r*.33),'','#93664e',3);
        c.restore();
        const b=line[line.length-2], y=line[line.length-1];
        box(b-r-6,y-17,r*2+12,18,'#875740',4,'#372b36',3);
        oval(b,y+1,r+3,6,'#322a36','#875b44',2);
      }
      const vignette=c.createLinearGradient(0,0,0,540);
      vignette.addColorStop(0,'#231e2f98');vignette.addColorStop(.24,'#25203100');
      vignette.addColorStop(.78,'#25203100');vignette.addColorStop(1,'#201c2caa');
      box(0,0,w,540,vignette);
    }
    function boilerDeck(x,y,w){
      for(let a=x+18;a<x+w-15;a+=95){
        const end=Math.min(a+87,x+w-6);
        path([a,y+17,a,y+70,end,y+17],'','#2f303a',9);
        path([a+1,y+21,a+1,y+65,end-3,y+21],'','#956044',3);
      }
      const iron=c.createLinearGradient(0,y,0,y+34);
      iron.addColorStop(0,'#aa7758');iron.addColorStop(.38,'#704b41');iron.addColorStop(1,'#423541');
      box(x,y,w,31,iron,4,'#2b2635',4);
      box(x+2,y+1,w-4,7,'#f0c28c',3,'#70483e',2);
      for(let a=x+13;a<x+w-8;a+=29){
        path([a,y+12,a+10,y+22,a+22,y+12],'','#402f37',3);
        oval(a+11,y+26,2.5,2.5,'#dc9b68','#3d3039',1);
      }
    }
    function boilerFloor(p,t,s){
      const i=t.impacts.findIndex(item=>item.kind==='floor');
      const panel=t.impacts[i], x=R.propX(t,panel,s.time), y=p.y,half=panel.w/2;
      glow(x,y+94,Math.min(240,half),'#ffb9563b');
      if(R.gallery.ready('bridges')){
        deck('copper',p.x,y,x-half-p.x,83);
        deck('copper',x+half,y,p.x+p.w-x-half,83);
      }else{
        boilerDeck(p.x,y,x-half-p.x);
        boilerDeck(x+half,y,p.x+p.w-x-half);
      }
      if(s.hits[i]){
        // The jagged copper rim marks the open hatch and is outside its contact area.
        for(const dir of [-1,1]){
          const edge=x+dir*half;
          path([edge+dir*20,y+5,edge,y+5,edge+dir*8,y+29,edge+dir*14,y+40,edge+dir*29,y+31],'#925346','#422d37',3);
        }
        return;
      }
      const panelMetal=c.createLinearGradient(0,y,0,y+31);
      panelMetal.addColorStop(0,'#cd8b48');panelMetal.addColorStop(1,'#74413d');
      box(x-half,y,panel.w,32,panelMetal,3,'#382a34',4);
      for(let a=x-half+6;a<x+half-15;a+=26){
        path([a,y+27,a+18,y+27,a+26,y+3,a+8,y+3],'#e8bc5a');
        path([a+8,y+4,a+26,y+4],'','#fff1bd',2);
      }
      for(const a of [x-half+12,x+half-12]){
        box(a-6,y-3,12,37,'#512f32',3,'#282633',3);
        oval(a,y+4,3.5,3.5,'#f4c77e');
      }
      if(R.gallery.ready('machines')){
        for(let j=0;j<4;j++)sprite('hatch',x-half+j*panel.w*.25,y-4,panel.w*.25+2,66);
      }
      const sign=x+half*.55;
      if(behindCue(sign,y-90))return;
      if(!sprite('post',sign,y-101,20,100,.5))box(sign-3,y-106,6,104,'#604149',2,'#302b36',2);
      if(!sprite('nameplate',sign,y-90,141,49,.5,.5))
        box(sign-60,y-108,120,39,'#663136',4,'#f5bb65',3);
      text('DIVE',sign-11,y-90,21,'#fff0a8','');
      path([sign+29,y-101,sign+29,y-78,sign+20,y-87,sign+29,y-78,sign+38,y-87],'','#fff0a8',3);
    }
    // Only the position changes as a piston moves. Draw the elliptical
    // reflection once per width and color as the platform comes into range.
    const ventReflections=new Map();
    function ventReflection(x,y,width,used){
      const key=width+(used?'-cream':'-amber');
      if(!ventReflections.has(key)){
        const tile=document.createElement('canvas');
        tile.width=width*2;tile.height=144;
        const brush=tile.getContext('2d',{willReadFrequently:true});
        brush.scale(2,2);brush.translate(width/2,36);
        const light=brush.createRadialGradient(0,0,4,0,0,Math.max(74,width*.44));
        light.addColorStop(0,used?'#fff2cc73':'#ffba6d85');
        light.addColorStop(1,'#ffc77b00');
        brush.beginPath();brush.ellipse(0,0,width*.48,35,0,0,Math.PI*2);
        brush.fillStyle=light;brush.fill();
        ventReflections.set(key,tile);
      }
      c.drawImage(ventReflections.get(key),x-width/2,y-36,width,72);
    }
    function steamVent(p,t,s,x,y,time){
      const i=t.impacts.findIndex(item=>item.kind==='vent'&&item.on===t.platforms.indexOf(p));
      const used=s.hits[i], center=x+p.w*.5, base=p.y+110;
      glow(center,y+36,Math.min(160,p.w*.5),'#ffcb7047');
      // White steam pushes against the metal lift. Vertical guide rods show the travel.
      for(const a of [x+24,x+p.w-24]){
        const top=p.y-(p.lift||0)-6;
        if(!sprite('pistonPost',a,top,23,base-top,.5)){
          box(a-8,top,16,base-top,'#51434a',5,'#352d3a',3);
          box(a-4,top+3,5,base-top-6,'#aa8263',2);
        }
        box(a-15,y+13,30,20,'#a37b55',4,'#50383a',3);
      }
      const nozzleWidth=Math.min(p.w*.5,125), left=center-nozzleWidth/2;
      const pipe=c.createLinearGradient(left,base,left+nozzleWidth,base);
      pipe.addColorStop(0,'#4b3c40');pipe.addColorStop(.32,'#9a6b4a');pipe.addColorStop(.64,'#b08355');pipe.addColorStop(1,'#59403e');
      box(left+9,base-2,nozzleWidth-18,67,pipe,8,'#3e3039',4);
      box(left,base-6,nozzleWidth,20,'#9b714e',4,'#48363a',4);
      box(left+7,base-3,nozzleWidth-14,5,'#e5bd85',2);
      box(center-17,base+64,34,630-base-64,pipe,5,'#3e3039',3);
      box(center-13,base+68,6,630-base-64,'#b07e54',3);
      sprite('cylinder',center,base-9,136,Math.max(223,639-base),.5);
      for(const a of [x+30,x+p.w-30]){
        c.save();c.translate(a,y+20);if(a>center)c.scale(-1,1);
        sprite('piston',0,0,84,base-y+14,.28);
        c.restore();
      }
      // Fresh steam rises from the fixed pipe and expands against the lift.
      // The column shortens as the platform approaches the nozzle.
      const travel=Math.max(18,base-y-25);
      R.gallery.light(c,center,base-12,63,'#fff9c7ae','#ffc45e00','#ffb65657');
      c.save();
      for(let j=0;j<7;j++){
        const age=mod((reduced.matches?0:time*1.48)+j/7,1);
        const a=center+Math.sin(j*2.21+age*2)*nozzleWidth*(.12+.22*age);
        const b=base-5-age*travel, size=53+age*76;
        c.globalAlpha=.85*Math.sin(age*Math.PI);
        if(!sprite('steam',a,b,size,Math.min(travel*1.35,size),.5,.86))
          oval(a,b,10+age*22,7+age*13,'#fbf5db86');
      }
      c.restore();
      ventReflection(center,y+24,p.w,used);
      const lift=c.createLinearGradient(0,y,0,y+44);
      lift.addColorStop(0,'#e5ad67');lift.addColorStop(.43,'#a26743');lift.addColorStop(1,'#67464a');
      box(x+8,y+3,p.w-16,42,lift,7,'#342a37',4);
      for(let a=x+18;a<x+p.w-14;a+=34){
        box(a,y+14,22,18,'#50383d',4,'#694242',2);
        path([a+4,y+18,a+18,y+18],'','#a77950',3);
      }
      sprite('copper',x,y,p.w,57);
      box(x,y,p.w,11,used?'#6be0ba':'#ffdb86',4,'#54413e',3);
      box(x+4,y+1,p.w-8,4,used?'#d7fff1':'#fff1ba',2);
      for(const d of [-1,1]){
        const a=center+d*p.w*.34;
        path([a-12,y+32,a,y+20,a+12,y+32],'',used?'#d0f6de':'#fff1b3',4);
      }
      if(!used)medallion(center,y-45,i);
      else{box(center-18,y+21,36,15,'#285e5d',3,'#493c3e',2);text('✓',center,y+29,15,'#b6f9dc','');}
    }
    const switchbackTrussSpacing=84;
    function switchbackJoint(x,w,trussStart){
      return (trussStart+Math.min(trussStart+72,x+w-10))*.5;
    }
    function switchbackDeck(p,x){
      // Short trusses leave the lower switchback visible through the vertical gap.
      const {y,w}=p;
      if(R.gallery.ready('bridges')){
        deck(p.kind==='rail'?'snow':'steel',x,y,w,60);
        return;
      }
      for(let a=x+12;a<x+w-23;a+=switchbackTrussSpacing){
        const end=Math.min(a+72,x+w-10);
        const joint=switchbackJoint(x,w,a);
        path([a,y+24,joint,y+64,end,y+24],'','#263b51',11);
        path([a,y+20,joint,y+60,end,y+20],'','#577487',8);
        path([a+3,y+21,joint,y+56,end-3,y+21],'','#adc0c5',2);
        path([joint-7,y+51,joint+7,y+51,joint+7,y+63,joint,y+67,joint-7,y+63],
          '#647f92','#324d61',2);
        oval(joint,y+59,2.5,2.5,'#dbc2a3');
      }
      const steel=c.createLinearGradient(0,y+8,0,y+40);
      steel.addColorStop(0,'#a4b2b7');steel.addColorStop(.25,'#6b8494');
      steel.addColorStop(.42,'#405e76');steel.addColorStop(1,'#2a4057');
      box(x,y+10,w,26,steel,3,'#30465c',3);
      box(x+2,y+30,w-4,3,'#7896a3',1);
      box(x+2,y+34,w-4,3,'#243c50',1);
      for(let a=x+15;a<x+w-9;a+=35){
        box(a,y+13,19,10,'#937666',2,'#4a505d',2);
        box(a+2,y+14,15,2,'#cdad90');
        oval(a+9,y+19,2,2,'#def0eb');
      }
      box(x,y,w,10,'#eaf4ef',3,'#567588',2);
      box(x+3,y+1,w-6,3,'#ffffff',1);
      if(p.kind==='rail')for(let a=x+11;a<x+w-33;a+=69){
        const drift=mod(a*7,19);
        path([a,y+4,a+17+drift,y+4,a+14+drift,y+9,a+8,y+11],'#b0ccd4');
      }
    }
    function trailSign(x,y,w,h,danger=false){
      if(!sprite(danger?'dangerSign':'trailSign',x,y,w,h,.5,.62))
        box(x-w/2,y-h*.34,w,h*.68,danger?'#965054':'#235e66',5,'#e7ebd3',2);
    }
    // A cue beside the rider takes precedence over the same instruction
    // printed on a static post. Both sit in world coordinates.
    let cue;
    function behindCue(x,y){
      return cue && Math.abs(cue.x-x)<84+cue.k*55 && Math.abs(cue.y-y)<30+cue.k*22;
    }
    function turnBeacon(x,y,dir,label){
      if(behindCue(x,y-92))return;
      if(!sprite('post',x,y-95,16,95,.5))box(x-3,y-94,6,94,'#415b6d',3,'#334757',2);
      trailSign(x,y-92,154,58);
      text(label,x-dir*15,y-92,20,'#f6ffdf','');
      const a=x+dir*41;
      path([a-dir*12,y-92,a+dir*9,y-92,a,y-101,a+dir*9,y-92,a,y-83],'','#baf9dd',4);
    }
    function switchbackGuide(t){
      const [base,...decks]=t.platforms;
      // Narrow distant rock piers carry the reversing tracks at their outside corners.
      for(const p of decks.filter(p=>p.kind==='pedal')){
        const supportAt=ratio=>switchbackJoint(p.x,p.w,
          p.x+12+switchbackTrussSpacing*Math.round((p.w*ratio-48)/switchbackTrussSpacing));
        const a=supportAt(.84),b=supportAt(.2);
        if(R.gallery.ready('structures')){
          c.save();c.globalAlpha=.68;
          const height=base.y+99-p.y,n=Math.ceil(height/260);
          for(let j=0;j<n;j++)sprite('gantry',b-22,p.y+20+j*height/n,a-b+44,height/n+2);
          c.restore();
          continue;
        }
        const jointShadow=c.createLinearGradient(0,p.y+65,0,p.y+109);
        jointShadow.addColorStop(0,'#273e57a8');jointShadow.addColorStop(1,'#273e5700');
        for(const x of [a,b]){
          path([x-15,p.y+63,x-37,base.y+75,x+38,base.y+75,x+13,p.y+63],
            '#53697ba8','#435b71bb',3);
          path([x-7,p.y+65,x-18,base.y+69],'','#c0d4d288',3);
          box(x-22,p.y+61,44,11,'#677e8b',2,'#4c6375',2);
          path([x-15,p.y+71,x+14,p.y+71,x+17,p.y+108,x-21,p.y+108],jointShadow);
          box(x-19,p.y+63,38,2,'#acc2c3');
        }
        path([b+5,p.y+69,a-8,base.y+65,a-4,p.y+69,b+11,base.y+65],'','#435b7185',10);
        path([b+5,p.y+69,a-8,base.y+65,a-4,p.y+69,b+11,base.y+65],'','#adbec15f',2.5);
      }
      for(let i=0;i<t.strips.length;i++){
        const [x,y,w]=t.strips[i],dir=i===1?-1:1;
        // Put the left turn above the brake instead of across the ticket arc.
        const a=dir===1?x+Math.min(15,w*.2):R.propX(t,t.impacts[0],0)+75;
        turnBeacon(a,y,dir,i===0?'START':'TURN');
      }
    }
    function brakePedal(t,item,i,s){
      const p=t.platforms[item.on],x=R.left(p,s.time,s),y=R.surface(p,x,s);
      const w=p.w,center=R.propX(t,item,s.time,s),on=s.hits[i],bed=on?'#398f82':'#a65138';
      // The entire landing deck presses the pedal, including its flush edge sections.
      const plate=c.createLinearGradient(0,y,0,y+15);
      plate.addColorStop(0,on?'#edfff6':'#fff7cc');plate.addColorStop(.37,on?'#83d9be':'#edbb65');
      plate.addColorStop(.64,on?'#438f82':'#bb783d');plate.addColorStop(1,on?'#265e57':'#86483c');
      box(x,y,w,15,plate,3,'#434855',2);
      box(x+4,y+2,w-8,2,on?'#c9f5e6':'#fff0b9',1);
      for(let a=x+10;a<x+w-14;a+=29){
        path([a,y+7,a+13,y+10],'',on?'#356f66':'#895739',2.5);
      }
      const signX=center;
      if(!on)sprite('pedal',signX+36,y+4,68,52,.5,1);
      path([signX-76,y+40,signX-60,y+23,signX+91,y+23,signX+102,y+36],
        '','#2e4357',8);
      path([signX-76,y+38,signX-58,y+21,signX+92,y+21,signX+104,y+34],
        '',on?'#78a896':'#c49e78',2.5);
      if(!sprite('nameplate',signX,y+45,117,39,.5,.5))
        box(signX-51,y+31,102,29,bed,5,'#2d4155',3);
      box(signX-43,y+33,86,3,on?'#a6fbe0':'#ffe0a4',2);
      text('BRAKE '+(i+1),signX,y+46,18,on?'#a6fbe0':'#fff3bc','');
      const speed=s.engineSpeed??t.impacts.filter((mark,j)=>mark.kind==='pedal'&&!s.hits[j]).length/3;
      const remaining=Math.round(speed*3), flywheel=signX-76;
      oval(flywheel,y+46,16,16,'#7c7777','#344759',3);
      oval(flywheel,y+46,10,10,'#a0b0b2','#45515e',2);
      const k=(s.engineTravel??0)*13;
      oval(flywheel+6*Math.cos(k),y+46+6*Math.sin(k),3.5,3.5,'#e4cd91','#435163',1);
      box(signX+57,y+32,72,23,'#364957',4,'#2a394b',2);
      for(let j=0;j<3;j++){
        const a=signX+70+j*19, lit=j<remaining;
        if(lit)glow(a,y+43,12,'#f8a9578f');
        oval(a,y+43,6,6,lit?'#ffc872':'#677b80','#293c4b',2);
      }
      if(!on)medallion(center,y-37,i);
      else text('✓',center,y-23,23,'#cefff1','#32645f');
    }
    // The sightline of the last jump is the canopy, above the chimney.
    // Tie its brackets to the cab roof instead of drawing through the engine.
    function landingCanopy(x,y,w){
      const rim=c.createLinearGradient(x,y,x,y+16);
      rim.addColorStop(0,'#fffacf');rim.addColorStop(.24,'#ffe299');
      rim.addColorStop(.43,'#be7a33');rim.addColorStop(.62,'#4b2540');rim.addColorStop(1,'#142139');
      for(const d of [32,147]){
        const a=x+d;
        path([a-21,y+13,a+21,y+13,a+11,y+20,a+6,y+35,a+10,y+39,a-10,y+39,
          a-6,y+35,a-11,y+20],'#6c392b','#432026',2);
        path([a-16,y+15,a-3,y+23,a-2,y+36],'','#ffd388',2.8);
        box(a-8,y+31,16,5,'#e1a350',2,'#5e322a',1);
      }
      box(x-1,y+1,w+2,15,rim,4,'#2e222e',2.4);
      for(let a=x+14;a<x+w-8;a+=29){
        oval(a,y+10,2.4,2.4,'#ffe298','#3b2122',1);
      }
      box(x+1,y-1,w-2,6,'#e3f9ff',3,'#7589a5',1);
      box(x+8,y,w-16,2,'#fffbef',1);
      for(let a=x+9;a<x+w-11;a+=77){
        const h=3+4*Math.sin(a*3.21);
        path([a,y+3,a+13,y+4,a+9,y+9+h,a+6,y+13+h,a+3,y+4],'#e2fafc');
      }
    }
    function summitStation(t,s,p,x,time){
      // Behind the goal roof, snow and warm terminal windows show the journey's end.
      const painted=R.gallery.ready('railcars')&&R.gallery.ready('depot');
      const {y,w}=p, mid=x+w*.5, deck=y+(painted?218:171);
      const left=x-82,right=x+w+142;
      if(painted){
        const speed=s.engineSpeed,turn=s.engineTravel*8;
        c.save();c.globalAlpha=.86;
        sprite('chalet',mid+28,deck,486,493,.5,1);
        c.restore();
        if(!sprite('nameplate',mid,y-124,253,57,.5,.5))
          box(mid-113,y-143,226,38,'#113545',9,'#ffcd77',2);
        text('SUMMIT STATION',mid,y-123,21,'#ffedbd','');
        summitDeck(left,deck,right-left,null);
        sprite('snow',left,deck-4,right-left,85);
        oval(mid,deck,235,10,'#141031ae');
        c.save();c.translate(x+w*.86,deck-12);c.scale(2.2,.34);
        glow(0,0,57,'#ffbd5394');c.restore();
        if(!R.troupe?.engine(c,turn,x,deck+2,w)){
          sprite('engine',x,deck+2,w,200,0,1);
          // The pitman joins the two driven wheels, rotating with simulated
          // travel. The running lights and exhaust shut off at the last brake.
          const axle=deck-33,crankY=axle+12*Math.sin(turn),dx=Math.cos(turn)*12;
          const crank=[x+w*.336+dx,x+w*.52+dx];
          path([crank[0],crankY,crank[1],crankY,x+w*.7,axle],'','#572a17',10);
          path([crank[0],crankY,crank[1],crankY,x+w*.7,axle],'','#ffce60',5);
          for(const a of crank)oval(a,crankY,7,7,'#ffe3a3','#8d401e',3);
        }
        if(speed>0&&!reduced.matches){
          for(let i=0;i<6;i++){
            const age=mod(s.engineTravel*.83+i/6,1);
            c.save();c.globalAlpha=(1-age)*speed*.65;
            const a=x+w*.78+age*95,b=y+14-age*162;
            if(!sprite('steam',a,b,48+age*71,0,.5,.75))oval(a,b,13+age*21,10+age*16,'#fff4d2');
            c.restore();
          }
        }
        const lightX=x+w*.918,lightY=y+69;
        const beam=c.createLinearGradient(lightX,lightY,lightX+146,lightY);
        beam.addColorStop(0,'#ffe99087');beam.addColorStop(1,'#ffdc7800');
        path([lightX,lightY-8,lightX+147,lightY-66,lightX+147,lightY+60,lightX,lightY+10],beam);
        glow(lightX,lightY,56,'#ffd578ab');
        landingCanopy(x,y,w);
        for(let i=0;i<3;i++){
          const a=x+40+i*24,b=y-28,light=s.hits[i]?'#7dfbb8':'#ff9d41';
          if(!i)box(a-16,b-17,80,34,'#142b3e',5,'#cf9654',3);
          glow(a,b,21,light+'8a');oval(a,b,9,9,light,'#411f19',2);
          oval(a-2,b-3,3,3,'#fff6d4');
        }
        if(s.hits.every(Boolean))sprite('flag',x+110,y,91,92,0,1);
        return;
      }
      const walls=c.createLinearGradient(0,y-154,0,deck);
      walls.addColorStop(0,'#355e70');walls.addColorStop(.57,'#487984');walls.addColorStop(1,'#345866');
      box(left,y-123,right-left,deck-y+124,walls,5,'#293f55',6);
      for(let a=left+31;a<right-42;a+=112){
        box(a,y-92,81,90,'#584a54',6,'#879d9b',4);
        const lit=c.createLinearGradient(0,y-89,0,y-7);
        lit.addColorStop(0,'#fff0ae');lit.addColorStop(1,'#b9784d');
        box(a+7,y-84,67,75,lit,3,'#654d4f',3);
        box(a+38,y-84,5,75,'#76564c');box(a+7,y-46,67,5,'#76564c');
        path([a+12,y-69,a+30,y-82,a+40,y-82,a+13,y-34],'#fff3b872');
      }
      path([left-19,y-118,mid-115,y-204,mid+115,y-204,right+19,y-118],'#40516c','#2a3c58',6);
      path([left-14,y-122,mid-112,y-207,mid+109,y-207,right+16,y-122,
        right-10,y-128,mid+103,y-193,mid-107,y-193,left+16,y-113],'#e7f4ed','#748d9c',2);
      box(left-26,y-120,right-left+52,12,'#e3c495',4,'#49536a',3);
      box(mid-119,y-165,238,39,'#2b5c69',6,'#efd7a3',3);
      text('SUMMIT STATION',mid,y-145,22,'#ffebba','');
      summitDeck(left,deck,right-left,null);
      const rotation=(s.engineTravel??time)*8;
      // The double-cylinder engine and its drive rods share the brake-controller travel.
      const enamel=c.createLinearGradient(0,y+6,0,y+136);
      enamel.addColorStop(0,'#e16b40');enamel.addColorStop(.35,'#a83f3c');
      enamel.addColorStop(1,'#563444');
      box(x+7,y+5,w-14,128,enamel,12,'#3c303e',5);
      box(x+18,y+18,112,107,'#275d65',7,'#443544',4);
      box(x+30,y+27,84,56,'#f5d497',7,'#4a484b',4);
      path([x+37,y+70,x+65,y+32,x+76,y+32,x+48,y+70],'#fff0c4');
      box(x+59,y+27,6,56,'#526767');
      const boiler=c.createLinearGradient(0,y+29,0,y+111);
      boiler.addColorStop(0,'#b19875');boiler.addColorStop(.2,'#536773');
      boiler.addColorStop(.7,'#384c5d');boiler.addColorStop(1,'#283542');
      box(x+140,y+21,w-160,96,boiler,42,'#352e3d',5);
      for(let a=x+178;a<x+w-46;a+=82){
        box(a,y+24,11,87,'#aa8050',4,'#4d4544',3);
        box(a+2,y+31,3,67,'#efc58c',1);
      }
      oval(x+w-28,y+68,21,35,'#48596a','#392f40',4);
      oval(x+w-23,y+67,12,15,'#f9d788','#4e3c3c',3);
      glow(x+w-20,y+66,30,'#ffca7b8f');
      box(x+15,y+114,w-25,16,'#ab7548',3,'#4e3742',3);
      const crankX=[],crankY=[];
      for(const a of [55,119,w-116,w-50]){
        const b=x+a,wy=y+140;
        oval(b,wy,30,30,'#434b5b','#342b3a',5);
        oval(b,wy,24,24,'#99463f','#5b343a',3);
        for(let j=0;j<6;j++){
          const angle=rotation+j*Math.PI/3;
          path([b+7*Math.cos(angle),wy+7*Math.sin(angle),b+21*Math.cos(angle),wy+21*Math.sin(angle)],'','#d39565',3.5);
        }
        oval(b,wy,8,8,'#f2cf91','#583e3a',2);
        crankX.push(b+12*Math.cos(rotation));crankY.push(wy+12*Math.sin(rotation));
      }
      const rod=crankX.flatMap((a,j)=>[a,crankY[j]]);
      path(rod,'','#504550',12);path(rod,'','#c3b8a9',6);
      for(let j=0;j<crankX.length;j++)oval(crankX[j],crankY[j],5,5,'#ecca84','#5c5051',2);
      box(x,y,w,11,'#f0f4e6',3,'#637c85',2);box(x+4,y+1,w-8,3,'#ffffff',1);
      for(let a=x+27;a<x+w-20;a+=57)path([a,y+2,a+17,y+2,a+13,y+12,a+7,y+16],'#bad1d3','#53737b',1.5);
      const lamp=x+Math.min(67,w*.22);
      box(lamp-3,y-69,6,68,'#35495c',2);
      box(lamp-18,y-73,37,43,'#2c4655',5,'#b9c9b7',3);
      const color=s.hits.every(Boolean)?'#83e4ad':'#ed9a5d';
      glow(lamp,y-51,28,color+'8f');oval(lamp,y-51,10,10,color,'#314d59',2);
      if(s.done){
        for(let j=0;j<3;j++){
          const a=x+74+j*36,b=deck-24;
          oval(a,b+24,16,4,'#263d4b75');
          box(a-8,b+14,6,10,'#463c4b',2);box(a+2,b+14,6,10,'#463c4b',2);
          box(a-9,b-5,18,23,['#ca8144','#389e88','#8a9cba'][j],6,'#3b3e51',3);
          oval(a,b-13,10,10,'#e8c49c','#4d4650',2);
          box(a-12,b-24,24,6,['#bd6943','#367c7e','#546e9a'][j],3,'#493c4c',2);
        }
      }
    }
    function summitDeck(x,y,w,shadow){
      // A narrow snow-covered railway deck. Copper fittings contrast with ice.
      if(R.gallery.ready('structures')&&R.gallery.ready('bridges')){
        const start=shadow?.[0]??Infinity,end=shadow?.[1]??-Infinity;
        for(let a=x+25;a<x+w-76;a+=280){
          if(a<end&&a+123>start)continue;
          sprite('pier',a,y+21,123,Math.max(157,631-y));
        }
        deck('snow',x,y-4,w,61);
        return;
      }
      for(let a=x+57;a<x+w-20;a+=156){
        const q=Math.min(a+127,x+w-9);
        path([a-21,y+38,a-36,576,a+37,576,a+20,y+38],'#354e66','#253d57',4);
        path([a-18,y+43,a-29,576,a-11,576,a-3,y+43],'#819ea9');
        path([a+8,y+48,a+15,576,a+31,576,a+15,y+48],'#294259');
        path([a,y+115,q,y+25],'','#2e475f',13);
        path([a,y+111,q,y+23],'','#96b0b8',3);
        box(a-23,y+36,46,12,'#688998',2,'#2a4158',3);
        box(a-18,y+39,36,2,'#aac5c9');
        path([a-21,y+45,a+20,y+45,a+22,y+50,a-16,y+54,a-22,y+52],'#243b51');
      }
      const steel=c.createLinearGradient(0,y,0,y+46);
      steel.addColorStop(0,'#899daa');steel.addColorStop(.23,'#537589');
      steel.addColorStop(.42,'#45657a');steel.addColorStop(1,'#273f58');
      box(x,y+3,w,38,steel,4,'#263d55',4);
      box(x+2,y+28,w-4,3,'#83a0ab',1);
      box(x+2,y+32,w-4,5,'#2b4359',1);
      for(let a=x+12;a<x+w-8;a+=32){
        box(a,y+10,19,12,'#956f67',2,'#4b515d',2);
        box(a+2,y+11,15,3,'#c49d82',1);
        oval(a+9,y+19,2,2,'#d1d7d3','#526072',1);
      }
      box(x,y,w,9,'#eef6ee',3,'#415b70',2);
      box(x+2,y+1,w-4,3,'#fffef4',1);
      box(x+3,y+8,w-6,2,'#324c65b0');
      for(let a=x+13;a<x+w-20;a+=68){
        const cap=12+mod(a*.73,24);
        path([a,y+1,a+cap,y+1,a+cap-5,y+11,a+cap*.5,y+Math.min(25,cap*.62),a+3,y+11],'#bcd9df','#789cb5',1.5);
      }
      if(shadow){
        const left=Math.max(x,shadow[0]),right=Math.min(x+w,shadow[1]);
        if(right>left){
          const shade=c.createLinearGradient(left,y,right,y);
          shade.addColorStop(0,'#33435b18');shade.addColorStop(.16,'#33435bb0');
          shade.addColorStop(.84,'#33435ba0');shade.addColorStop(1,'#33435b18');
          box(left,y+2,right-left,5,shade,2);
          box(left,y+7,right-left,10,'#34476436',2);
        }
      }
    }
    function summitShadow(t,s,view,w,time){
      const {start,end,lead,y,bendStart,bendEnd}=t.shadowRun;
      const goal=t.platforms[t.platforms.length-1];
      const trackY=x=>y+(goal.y+170-y)*Math.max(0,Math.min(1,(x-bendStart)/(bendEnd-bendStart)));
      const points=[start-120,trackY(start)+3,bendStart,trackY(bendStart)+3,bendEnd,trackY(bendEnd)+3];
      const lowerRail=points.map((n,i)=>i%2?n+9:n);
      path(lowerRail,'','#40546b82',14);
      for(let x=Math.max(start-80,Math.floor((view-40)/43)*43);x<Math.min(view+w+45,end);x+=43){
        const b=trackY(x);path([x-13,b+1,x+9,b+14],'','#62677a',6);
      }
      path(lowerRail,'','#6a7e8b',4);
      path(points,'','#829098',5);
      path(points,'','#dfd6bd',1.5);
      const x=Math.max(start,Math.min(end,s.x+lead)), b=trackY(x);
      if(x>=view-270&&x<=view+w+230){
        // The distant train is atmospheric and sits well below the collision decks.
        c.save();c.translate(x,b);c.rotate(Math.atan2(trackY(x+80)-trackY(x-80),160));
        c.globalAlpha=Math.min(.94,Math.max(0,(end-x)/205));
        oval(-17,4,203,9,'#25395186');
        const lamp=c.createLinearGradient(139,-36,275,-20);
        lamp.addColorStop(0,'#ffe5ac8c');lamp.addColorStop(1,'#ffe5ac00');
        path([139,-38,271,-55,281,-8,139,-32],lamp);
        if(R.gallery.ready('railcars')){
          sprite('amberCar',-207,3,212,73,0,1);
          if(!R.troupe?.engine(c,time*6.5,0,3,171))sprite('engine',0,3,171,81,0,1);
          glow(148,-50,30,'#ffcc607f');
        }else{
          const coach=c.createLinearGradient(0,-65,0,-15);
          coach.addColorStop(0,'#b8c8cb');coach.addColorStop(.19,'#657e90');
          coach.addColorStop(.68,'#465c70');coach.addColorStop(1,'#293d54');
          box(-205,-64,204,48,coach,5,'#35475e',3);
          box(-198,-62,192,4,'#cee0de',2);
          box(-205,-22,204,4,'#a28c72',1);
          for(let a=-188;a<-23;a+=37){
            box(a,-50,26,19,'#c79761',3,'#48576a',2);
            box(a+2,-48,22,11,'#ffd995',2);
            path([a+11,-49,a+11,-32],'','#7a635b',1.5);
          }
          box(-4,-25,23,6,'#3f5166',2);
          box(7,-69,72,56,coach,6,'#36485d',4);
          const boiler=c.createLinearGradient(0,-58,0,-12);
          boiler.addColorStop(0,'#b0c3c7');boiler.addColorStop(.32,'#758c97');
          boiler.addColorStop(1,'#344c62');
          oval(91,-37,51,26,boiler,'#36485d',3);
          path([69,-56,86,-60,106,-56],'','#e5e8d8',2);
          box(111,-76,16,44,coach,3,'#374a60',3);
          box(106,-80,26,8,'#8294a1',2,'#42536a',2);
          box(23,-55,40,26,'#bd8b5f',3,'#44576d',3);
          box(27,-52,31,16,'#ffdb9b',2);
          glow(137,-36,23,'#ffda9b5c');
          oval(137,-36,9,10,'#fff0c1','#607a88',2);
          path([120,-15,150,-15,165,-3,123,-3],'#788797','#45576c',3);
          for(const a of [-177,-40,28,104]){
            oval(a,3,16,2.8,'#233c52a8');
            oval(a,-11,14,14,'#3b4e63','#293b52',3);
            oval(a,-11,9,9,'#697e8d','#475b71',2);
            oval(a,-11,3.5,3.5,'#dfc898');
          }
          const crank=Math.sin(time*21)*4;
          path([28,-11+crank,104,-11+crank],'','#354b60',5);
          path([28,-12+crank,104,-12+crank],'','#d0b79b',2);
        }
        const opacity=c.globalAlpha;
        for(let i=0;i<7;i++){
          const age=mod((reduced.matches?0:time*.85)+i/7,1);
          const sx=126-age*140,sy=-68-age*72;
          c.globalAlpha=opacity*.76*(1-age);
          if(!sprite('steam',sx,sy,37+age*88,0,.5,.72))
            oval(sx,sy,11+age*26,8+age*17,'#e8f3eb94');
        }
        c.restore();
      }
      const fade=Math.min(1,Math.max(0,(end-x)/200));
      return fade>.05 ? [x-186,x+143] : null;
    }
    function summitBend(t,view,w){
      const [x,y,width]=t.strips[t.strips.length-1];
      if(x<view-170||x>view+w+110)return;
      const sign=x-35;
      if(behindCue(sign,y-104))return;
      if(!sprite('post',sign,y-104,19,104,.5))box(sign-4,y-105,8,103,'#42546a',3,'#334155',2);
      trailSign(sign,y-104,141,54);
      text('LOW BEND',sign,y-104,16,'#f5efce','');
      path([x+width+12,y-12,x+width+24,y-4,x+width+12,y+4],'','#e9efc5',4);
    }
    function chuteGuide(t,s,view,w){
      const p=t.platforms[t.sled.on],{forkX,endX,drop,steer}=t.sled;
      const half=p.w/2+4,origin=p.x+half,bend=forkX+half,last=endX+half;
      const base=x=>p.y+drop*(x-origin)/(endX-p.x)+37;
      const entry=origin-55,finish=last+35;
      // A bank of ice carries the sled on the high side when steering right.
      // The lip and the false exit meet at the same fork as the solver.
      const high=x=>base(x)-steer+18;
      const low=x=>base(x)+18;
      const switchX=bend-153, badEnd=bend+181;
      const bottom=low(badEnd)+steer+27;
      const hasIce=!!R.gallery.ready('crossings');
      function beam(name,x0,y0,x1,y1,h){
        if(x1<view-5||x0>view+w+5)return;
        c.save();c.transform(1,(y1-y0)/(x1-x0),0,1,x0,y0);
        if(hasIce)sprite(name,-2,-4,x1-x0+4,h);
        else{
          box(0,0,x1-x0,h*.58,'#78adc7',2,'#537895',2);
          box(0,0,x1-x0,8,'#e8fbff');
          box(0,h*.54,x1-x0,9,'#553d33');
        }
        c.restore();
      }
      for(const x of [origin+32,bend-281,bend+156]){
        if(x<view-138||x>view+w+138)continue;
        const y=high(x)+29;
        sprite('trestle',x,y,188,222,.5);
      }
      // A second rail widens the bed into the channel where Pip can steer.
      beam('glacier',entry,low(entry)-10,switchX+12,low(switchX)+4,68);
      beam('iceBreak',switchX,low(switchX),badEnd,bottom,63);
      beam('glacier',entry,high(entry),bend+12,high(bend+12),73);
      beam('iceLip',bend-12,high(bend-12),finish,high(finish),72);
      const pulse=reduced.matches?0:Math.sin(s.time*4);
      c.save();c.lineCap='round';
      const safeRail=[switchX,high(switchX)+5,finish-10,high(finish-10)+5];
      path(safeRail,'',s.sledFork?'#27e9abbd':'#39be949c',9);
      path(safeRail,'','#baffda',3);
      for(let x=switchX+22;x<finish-20;x+=56){
        const y=high(x)+5;
        path([x-5,y-4,x+3,y+1,x-6,y+5],'','#f7fff1',2.5);
      }
      c.restore();
      if(!reduced.matches){
        const u=mod(s.time*.75,1);
        const x=switchX+u*(finish-switchX);
        const size=(27+6*pulse)*Math.sin(Math.PI*u);
        sprite('star',x,high(x)+5,size,size,.5,.5);
      }
      // Keep the sign above the rider even after steering onto the high edge.
      for(const x of [origin+26,bend-163]){
        if(x<view-80||x>view+w+80)continue;
        const y=high(x)-159;
        if(behindCue(x,y))continue;
        sprite('post',x,y,21,159,.5);
        trailSign(x,y,139,55);
        text('STEER',x-13,y,16,'#f1f0d1','');
        path([x+17,y,x+43,y,x+33,y-8,x+43,y,x+33,y+8],'','#9ff2dd',4);
      }
      const sign=bend+54,safeY=high(sign)-137;
      sprite('post',sign,safeY,21,137,.5);
      trailSign(sign,safeY,99,50);
      text('SAFE ↗',sign,safeY,16,'#d2ffe7','');
      const badSign=bend+70,badSignY=low(badSign)+13;
      const barrier=badSign+43;
      const y=low(switchX)+(bottom-low(switchX))*(barrier-switchX)/(badEnd-switchX);
      sprite('post',badSign,badSignY,19,y-badSignY,.5);
      trailSign(badSign,badSignY,86,46,true);
      text('×  ↘',badSign,badSignY,19,'#ffe7cc','');
      if(!sprite('barricade',barrier,y+2,90,49,.5,1))
        box(barrier-38,y-16,76,14,'#bd443b',3,'#fff1d6',3);
    }
    // The loose roof is horizontal for the catch. Its runners settle onto
    // the slope over the first 96 units of travel. Pivot at Pip's feet so
    // the visible launch surface and the fixed-step support stay together.
    function sledSlope(t,s){
      const p=t.platforms[t.sled.on];
      const pitch=t.sled.drop/(t.sled.endX-p.x);
      const f=Math.min(1,Math.max(0,(s.sledX-p.x)/96));
      return pitch*f*f*(3-2*f);
    }
    function snowSled(p,t,s,x,y,time){
      const {w}=p, sliding=s.sledActive&&s.ground===t.sled.on;
      const pivot=Math.max(x,Math.min(x+w,s.x));
      c.save();c.translate(pivot,y);c.rotate(Math.atan(sledSlope(t,s)));c.translate(-pivot,-y);
      const glowColor=s.sledFork?'#8de9cc':'#a5d4e9';
      oval(x+w*.5,y+51,w*.46,14,'#293d5975');
      for(let i=0;i<5;i++){
        const a=x+25+i*(w-50)/4;
        path([a-12,y+23,a,y+43,a+20,y+42,a+29,y+35],'','#374e67',9);
        path([a-10,y+24,a+2,y+40,a+20,y+39,a+28,y+34],'','#d2dae0',3);
      }
      const enamel=c.createLinearGradient(0,y,0,y+35);
      enamel.addColorStop(0,'#ec825b');enamel.addColorStop(.48,'#a84447');enamel.addColorStop(1,'#5a3e5b');
      path([x-7,y+3,x+w+7,y+3,x+w-17,y+24,x+w-43,y+34,x+36,y+34,x+12,y+23],enamel,ink,4);
      box(x,y+14,w,8,'#7a3e51',3);
      for(let a=x+22;a<x+w-14;a+=42){
        const n=Math.min(w-a+x-9,31);
        path([a-2,y+4,a+n-1,y+4,a+n-8,y+20,a+7,y+20],'#9b4b50','#63445b',2);
        path([a+2,y+5,a+n-2,y+5],'','#f7ab84',2);
        oval(a+7,y+27,3,3,'#d8b8a6','#553b50',1.5);
      }
      box(x-2,y,w+4,7,'#ecf4e7',3,'#5b6577',2);
      box(x+4,y+1,w-8,2,'#fff7dc',1);
      sprite('sled',x-4,y-5,w+8,65);
      // The roof tiller doubles as the directional indicator.
      const signal=x+w*.5,lean=Number.isFinite(s.sledSteer)?s.sledSteer:0;
      box(signal-45,y+11,90,18,'#334f61',3,'#654f61',2);
      path([signal-32,y+20,signal+32,y+20],'','#789dad',3);
      path([signal+19,y+15,signal+31,y+20,signal+19,y+25],'','#abedcf',3);
      oval(signal+lean*30,y+20,5,5,glowColor,'#334d66',1);
      if(!s.done && R.sledReady(s,t)){
        jumpStrip(x+w*.21,y,w*.58);
      }
      if(sliding){
        c.save();c.translate(x+58,y+69);c.scale(-1,1);
        sprite('powder',0,0,179,90,0,1);c.restore();
        for(let i=1;i<4;i++){
          const a=x+p.w*i/4;
          oval(a,y+44,27,8,'#517b9c73');
          path([a-27,y+44,a+19,y+40],'','#e7fbefdc',3);
          path([a-24,y+46,a+10,y+43],'','#8fc6d8',2);
        }
        for(let i=0;i<8;i++){
          const age=mod(time*2.2+i/8,1),a=x-10-age*108,b=y+41+Math.sin(age*Math.PI)*19;
          oval(a,b,4+age*11,2.8+age*6,age<.6?'#e7fbf4b0':'#bed9e35c');
          if(i%3===0)path([x-13-age*75,y+40+age*5,x-3-age*75,y+36+age*5],'','#f9fff2aa',2);
        }
      }
      c.restore();
    }
    function passDeck(x,y,w){
      const truss=c.createLinearGradient(x,y,x,y+74);
      truss.addColorStop(0,'#4e495a');truss.addColorStop(1,'#333b52');
      box(x,y,w,30,'#3b3d53',4,'#2b3044',4);
      for(let a=x+14;a<x+w-78;a+=89){
        path([a,y+22,a+40,y+71,a+80,y+22],'','#2d394e',11);
        path([a,y+23,a+40,y+67,a+78,y+25],'','#67667a',3);
        oval(a+40,y+70,4,4,'#c1a59a',ink,2);
      }
      box(x,y+28,w,11,truss,3,'#32384f',3);
      box(x,y,w,9,'#edd3ae',3);
      for(let a=x+18;a<x+w-12;a+=44)box(a,y+13,18,5,'#b28572',1.5);
      const a=x+w-16;
      path([a-8,y+23,a+9,y+23,a+9,y+6],'','#df9865',4);
    }
    function ravinePillar(x,y,depth){
      if(sprite('post',x,y,66,depth,.5))return;
      path([x-37,y+depth,x-21,y+6,x+20,y+6,x+37,y+depth],
        '#514555','#30394d',5);
      path([x-15,y+12,x-22,y+depth,x-8,y+depth,x-5,y+12],'#a37d70');
      for(let a=y+55;a<y+depth-15;a+=52){
        const span=22+(a-y)*.055;
        path([x-span,a+23,x+span,a,x+span,a+7,x-span,a+30],
          '#715d67','#393c51',3);
        oval(x,a+15,3,3,'#ceb091');
      }
      box(x-30,y,60,15,'#a48579',3,'#333747',4);
      box(x-24,y+3,48,3,'#d0a489',1);
    }
    function timberDeck(p,s,i,x){
      const {y,w}=p, deadline=s.crumbleAt?.[i];
      const fallen=R.trestleFallen(s,i);
      const since=deadline==null?0:s.time-deadline;
      const stressed=deadline!=null && !fallen;
      if(fallen)sprite('broken',x,y+47,w,Math.min(157,w*.63));
      for(let a=x+46;a<x+w;a+=152)ravinePillar(a,y+45,Math.max(148,600-y));
      if(!fallen){
        if(!sprite(w>240?'wood':'woodSpan',x,y+13,w,79)){
          for(let a=x+8;a<x+w-42;a+=80){
            const bulk=Math.min(x+w-a,80);
            path([a,y+49,a+bulk*.5,y+77,a+bulk,y+49],'','#424050',10);
            path([a,y+49,a+bulk*.5,y+74,a+bulk,y+49],'','#967166',3);
          }
          box(x,y,w,43,'#71493b',4,'#3f3546',4);
        }
        box(x,y,w,17,'#56382b',3);
        box(x,y,w,5,stressed?'#ffc185':'#f4d5a0',3);
      }
      if(fallen && since>.82)return;
      for(let a=x+4,j=0;a<x+w-6;a+=27,j++){
        const plank=Math.min(23,x+w-a);
        const fall=fallen?Math.max(0,since-(j%4)*.025):0;
        const shake=stressed ? Math.sin(s.time*54+j*1.7)*3*(1+since/p.crumble) : 0;
        const b=y+Math.max(0,shake)+(fallen?11+fall*fall*(320+j%5*64):0);
        c.save();
        c.translate(a+fall*(j%2?24:-19),b);
        if(fall)c.rotate(fall*(j%2?1.7:-2));
        if(!sprite(j%3===1?'oak':'pine',0,2,plank+2,fallen?20:22)){
          box(0,3,plank,fallen?20:22,j%3===1?'#ad765d':'#c78f66',2,'#705053',2);
          path([3,8,plank-2,7],'','#ebbb88',2);
        }
        oval(6,15,2.4,2.4,'#694130','#fdd693',1.2);
        c.restore();
      }
      if(stressed){
        for(let j=0;j<5;j++){
          const a=x+mod(j*53+13,w), b=y+12+mod(s.time*180+j*29,65);
          path([a,b,a+9,b+4,a+3,b+11],j%2?'#e0a875':'#996257');
        }
      }
    }
    function rivalGuide(t,view,w){
      const {y,points}=t.race, left=Math.max(-80,view-65), right=Math.min(t.end+60,view+w+40);
      for(let x=Math.max(-40,Math.floor(left/112)*112);x<right;x+=112)
        ravinePillar(x,y+26,Math.max(58,591-y));
      if(R.gallery.ready('bridges')){
        for(let x=Math.floor(left/336)*336;x<right;x+=336)
          sprite('rail',x,y-3,338,37);
      }else{
        box(left,y,right-left,19,'#4a4958',1,'#353643',3);
        for(let x=Math.floor(left/32)*32;x<right;x+=32){
          box(x,y-1,12,23,'#78595c',2);
          box(x+2,y+14,8,3,'#ad8177',1);
        }
        box(left,y,right-left,3,'#ad9784');
        box(left,y+9,right-left,4,'#756b72');
      }
      if(points>=left&&points<right){
        box(points-3,y-35,6,36,'#4c4354',2);
        if(!sprite('nameplate',points,y-30,47,19,.5,.5))
          box(points-19,y-39,38,17,'#9b5357',2,'#4c4354',3);
        path([points-12,y-30,points+12,y-30],'','#ffda97',3);
      }
    }
    function handcar(x,y,time,moving){
      // Leave the transparent margin below the two painted wheel rims.
      if(sprite('handcar',x,y+5,136,128,.5,1)){
        if(moving){
          for(const off of [-30,34]){
            const a=time*12;
            oval(x+off+9*Math.cos(a),y-18+9*Math.sin(a),2.6,2.6,cream);
          }
        }
        return;
      }
      const beat=moving?time*17:0, pump=Math.sin(beat)*11;
      c.save();c.translate(x,y);
      oval(0,0,58,5,'#342d417b');
      for(const a of [-41,42]){
        oval(a,-12,13,13,'#714a50',ink,3);
        c.save();c.translate(a,-12);c.rotate(beat*.8);
        path([-8,0,8,0],'','#daba96',2);
        path([0,-8,0,8],'','#daba96',2);
        c.restore();
        oval(a,-12,3.5,3.5,'#f5b984');
      }
      box(-58,-34,116,19,'#b85248',4,ink,4);
      box(-53,-32,106,4,'#ffd092',2);
      box(-32,-26,64,6,'#793b54',2);
      box(-7,-44,14,17,'#b47e63',3,ink,3);
      path([-26,-49-pump,26,-49+pump],'',ink,8);
      path([-26,-50-pump,26,-50+pump],'','#e0bf91',3);
      // The rival leans into the pump on each downstroke.
      const back=-31+pump*.33, head=-23+pump*.46;
      oval(back,-51-pump*.53,17,21,'#55465e',ink,3);
      path([back-3,-56-pump*.53,-21,-46-pump,-10,-49-pump],'','#ccb2a4',6);
      oval(head,-78-pump*.53,15,15,'#605168',ink,3);
      path([head+10,-81-pump*.53,head+31,-75-pump*.53,head+10,-69-pump*.53],
        '#f0ae66',ink,3);
      oval(head+7,-80-pump*.53,3,3,cream);
      path([head+2,-65-pump*.53,head-12,-61-pump*.53,head-35,-67-pump*.53],
        '','#e2755a',7);
      box(49,-37,12,15,'#fac468',3,ink,2);
      glow(56,-28,24,'#ffc57363');
      oval(56,-29,4,5,'#fff2ad');
      c.restore();
    }
    function rivalMarker(x,y,toward){
      c.save();c.translate(x,y);c.scale(toward,1);
      box(-25,-15,48,32,'#393547',6,'#d19972',2);
      path([12,-6,17,0,12,6],'','#ffe2a6',3);
      path([-17,-5,6,-5,3,4,-13,4],'#e48562','#251f34',2);
      path([-11,-3,-5,-11,2,-9],'','#ffe2a6',2);
      oval(-12,6,3,3,'#ffd494','#2f273b',2);
      oval(2,6,3,3,'#ffd494','#2f273b',2);
      c.restore();
    }
    function leverArt(x,y,open,w){
      if(sprite(open?'set':'release',x,y+1,w,0,.5,1))return;
      const end=x+w*(open?.33:-.33);
      box(x-32,y-18,64,18,'#535365',4,ink,4);
      path([x,y-14,end,y-w*.7],'',ink,11);
      path([x,y-14,end,y-w*.7],'','#dfbd91',4);
      oval(x,y-13,8,8,'#c98861',ink,3);
      oval(end,y-w*.7,11,11,open?'#64efb6':'#ec442d',ink,3);
    }
    function pointsSignal(t,s){
      const {points,on}=t.race, y=t.platforms[on].y;
      const color=s.pointsWon?'#64efb6':'#ffd674';
      leverArt(points,y,s.pointsWon,76);
      if(!sprite('post',points+39,y,22,98,.5,1))
        box(points+36,y-104,6,104,'#524b5e',2,ink,2);
      if(!sprite('nameplate',points+4,y-92,130,43,.5,.5)){
        box(points-48,y-107,103,30,'#424351',5,ink,4);
        box(points-45,y-104,97,24,s.pointsWon?'#336e66':'#884c4e',4);
      }
      text(s.pointsWon?'SET':'POINTS',points+4,y-92,18,s.pointsWon?'#aaffd5':cream,'');
      glow(points+52,y-69,32,color+'44');
      oval(points+52,y-69,7,7,color,ink,3);
    }
    function freightCable(t,s,w,view){
      const links=t.platforms.filter(p=>p.kind==='hook')
        .map(p=>[R.left(p,s.time)+p.w*.5,p.y-141]);
      const left=[150,113],right=[t.end-155,64];
      for(const [x,y] of [left,right]){
        if(x<view-72 || x>view+w+72)continue;
        const first=x===left[0],deck=first?t.platforms[0]:t.platforms.at(-1);
        // Vary only the tower height. The wheels stay round at both ends.
        const foot=deck.y+(first?4:175);
        c.save();c.translate(x,y);c.scale(first?1:-1,1);
        const painted=sprite('sheave',0,-34,110,116,.59);
        if(painted)sprite('tower',0,81,110,foot-y-81,.59);
        c.restore();
        if(painted)continue;
        path([x-11,y-25,x-26,540,x+28,540,x+12,y-25],'#6e6b7d','#3d495d',5);
        path([x-8,y+16,x-17,540],'','#c5a99c88',4);
        box(x-21,y-19,42,38,'#8e7078',5,'#3d495d',4);
        oval(x,y,9,9,'#dbc2a8','#4d4b61',3);
      }
      const joints=[left,...links,right];
      c.beginPath();c.moveTo(...left);
      for(let i=1;i<joints.length;i++){
        const [x,y]=joints[i], [px,py]=joints[i-1];
        c.quadraticCurveTo((px+x)*.5,(py+y)*.5+28,x,y);
      }
      cable();
    }
    function freightHook(p,x,i,marked){
      const y=p.y, mid=x+p.w*.5;
      const trolley=y-145;
      path([mid,trolley+4,x+48,y+12],'','#31384b',8);
      path([mid,trolley+4,x+p.w-44,y+12],'','#31384b',8);
      path([mid,trolley+4,x+49,y+12],'','#b9b1a0',2);
      path([mid,trolley+5,x+p.w-44,y+11],'','#b9b1a0',2);
      oval(mid,trolley+4,22,16,'#a15d53',ink,4);
      oval(mid,trolley+4,8,8,'#f0b58b',ink,3);
      sprite('hook',mid,trolley-11,69,61,.5);
      const body=c.createLinearGradient(x,y,x,y+43);
      body.addColorStop(0,'#da8e64');body.addColorStop(.55,'#8f5855');body.addColorStop(1,'#544357');
      path([x,y,x+p.w,y,x+p.w-13,y+29,x+p.w-37,y+40,x+33,y+40,x+8,y+27],body,ink,4);
      for(let a=x+32;a<x+p.w-25;a+=40){
        path([a-8,y+30,a+4,y+12,a+15,y+12,a+3,y+30],'#ffbf8f57');
        oval(a+13,y+28,3,2.5,'#593c48');
      }
      deck('rail',x,y,p.w,41);
      box(x,y,p.w,5,marked?'#80ecce':'#ffe2aa',2);
      if(!sprite('nameplate',mid,y+25,61,22,.5,.5))box(mid-28,y+17,56,16,'#614758',3,ink,2);
      text('H'+(i+1),mid,y+25,12,'#ffe2b5','');
      if(p.strip)jumpStrip(x+p.strip[0],y,p.strip[1]);
    }
    function gustField(wind,time){
      const {left,right,bottom}=wind,width=right-left;
      // Feather the air upstream. The brass intake and the arrow mark
      // the physical edge that Pip has to dive beneath.
      c.save();c.translate(left+width*.5,bottom*.45);c.scale(1,1.54);
      R.gallery.light(c,0,0,width*.72,'#d9fff847','#96efff00','#aefff829');
      c.restore();
      c.save();
      for(let i=0;i<3;i++){
        const f=mod(i*.37+time*.6,1);
        c.globalAlpha=.72*Math.sin(Math.PI*f);
        sprite('draft',right-f*width,bottom-59-i*91,175,79,.5,.5);
      }
      for(let i=0;i<13;i++){
        const f=mod(i*41+time*(100+i%4*21),width+73)/(width+73);
        const x=right-f*(width+44);
        c.globalAlpha=Math.sin(Math.PI*f);
        const y=bottom-12-i*26;
        path([x+66,y-12,x+31,y,x,y],'','#d9fcf5a0',i%3===1?3:2);
        if(i%3===1)path([x+10,y-7,x,y,x+10,y+5],'','#d9fcf5a0',2);
      }
      c.restore();
      sprite('post',right+15,bottom-50,64,395,.5,1);
      for(const y of [bottom-235,bottom-159,bottom-83]){
        if(sprite('fan',right+15,y-8,76,74,.5,.5)){
          if(!reduced.matches){
            c.save();c.translate(right+15,y-8);
            c.strokeStyle='#bcfff844';c.lineWidth=4;
            for(let blade=0;blade<4;blade++){
              const theta=time*6+blade*Math.PI/2;
              c.beginPath();c.arc(0,0,24,theta,theta+.65);c.stroke();
            }
            c.restore();
          }
          continue;
        }
        path([right+43,y-25,right+26,y-32,right+5,y-19,right-12,y-9,right-12,y+12,
          right+15,y+12,right+43,y-4],'#52667d','#304659',3);
        path([right+31,y-22,right+10,y-12,right-4,y-5],'','#acbac9',3);
        path([right-6,y+3,right+11,y+3],'','#b7e6e1',3);
      }
      path([left,bottom,left+width*.38,bottom],'','#f3dead',4);
      path([left+26,bottom+9,left+26,bottom+36,left+53,bottom+36],
        '','#89f4d4',5);
      path([left+41,bottom+29,left+53,bottom+36,left+41,bottom+43],
        '','#89f4d4',5);
    }
    let updraft;
    function draftRail(t,s,time){
      const {left,right,y}=t.inversion;
      const width=right-left;
      const runway=t.platforms[t.checkpoint[2]].y;
      // The light column has fixed geometry. Rasterize it once before the
      // rider reaches the vent. Streamers and sparks stay animated above it.
      const rise=runway-y;
      if(!updraft || updraft.height!==rise*2){
        updraft=document.createElement('canvas');
        updraft.width=480;updraft.height=rise*2;
        const brush=updraft.getContext('2d',{willReadFrequently:true});
        brush.scale(2,2);brush.translate(26,0);
        const lift=brush.createLinearGradient(0,rise,123,0);
        lift.addColorStop(0,'#8ffed351');
        lift.addColorStop(.56,'#89ffdc17');lift.addColorStop(1,'#72e3d258');
        brush.beginPath();brush.moveTo(-26,rise);
        brush.bezierCurveTo(7,rise-56,-39,10,142,0);brush.lineTo(214,0);
        brush.bezierCurveTo(98,64,75,rise-36,26,rise);
        brush.closePath();brush.fillStyle=lift;brush.fill();
      }
      c.drawImage(updraft,left-26,y,240,rise);
      for(let i=0;i<7;i++){
        const progress=mod(time*.9+i/7,1), a=left+18+135*progress*progress,b=runway-(runway-y)*progress;
        const length=15+17*progress;
        path([a-12,b+length,a+1,b+2,a+17,b-length],'','#bbffed72',3);
        if(i%2===0)path([a+6,b-length/2,a+17,b-length,a+17,b-length/4],'','#d0ffecaa',2);
      }
      path([left-26,runway-1,left-21,runway-13,left+18,runway-13,left+27,runway-1],
        '#326b69','#233a4c',3);
      box(left-18,runway-13,36,4,'#9dffe1',2);
      // The painted iron and glowing edge cover this entire support.
      box(left,y-38,width,38,'#365766',5,ink,4);
      for(let x=left+33;x<right-12;x+=74){
        path([x-20,y-38,x-8,y-77,x+16,y-77,x+20,y-38],
          '#415469','#263a50',3);
        path([x-13,y-45,x-3,y-66,x+9,y-66],'','#6a8292',2);
        oval(x,y-18,4,4,'#99b0a9','#2a4857',2);
      }
      deck('iron',left,y-70,width,61);
      box(left+3,y-12,width-6,12,'#307a76',3);
      box(left+1,y-4,width-2,4,'#90ffdd',2);
      for(let i=0;i<Math.floor(width/46);i++){
        const x=left+mod(i*46+time*58,width-22);
        path([x+4,y-11,x+13,y-8,x+4,y-5],'','#baffdfb0',2);
      }
      for(const [i,item] of t.impacts.entries()){
        if(item.kind!=='windplate')continue;
        const x=R.propX(t,item,s.time);
        if(sprite('clamp',x,y,48,44,.5,1)){
          if(s.hits[i])R.gallery.light(c,x,y-22,39,'#e6fff6','#60ffc000','#5affca98');
        }else box(x-22,y-28,44,28,s.hits[i]?'#43ab91':'#a56951',5,ink,3);
        box(x-18,y-4,36,4,s.hits[i]?'#bdffe6':'#ffdc9a',2);
        if(!s.hits[i])medallion(x,y+35,i);
      }
      const mark=right-20;
      path([mark-17,y-22,mark-4,y-9,mark+9,y-22],'','#ffedae',4);
    }
    function deck(material,x,y,w,height){
      const count=Math.max(1,Math.round(w/(material==='briar'?222:460)));
      for(let i=0;i<count;i++)sprite(material,x+w*i/count,y,w/count+.5,height);
    }
    function world(s,time,view,w,headroom=0,zoom=1,sign){
      cue=sign;
      const track=R.tracks[s.index];
      c.save();c.scale(1,1/zoom);
      sky(view,w,s,time);
      c.restore();
      c.save(); c.translate(-view,headroom);
      if(!s.index && view<980)depot(time);
      if(track.wheel)axleGuide(track,s.wheelX,view,w);
      if(s.index===7)skylight(track,s,time);
      if(track.platforms.some(p=>p.kind==='hook'))freightCable(track,s,w,view);
      if(track.wind)gustField(track.wind,time);
      if(track.inversion)draftRail(track,s,time);
      if(track.race)rivalGuide(track,view,w);
      const shadow=track.shadowRun?summitShadow(track,s,view,w,time):null;
      if(track.sled)chuteGuide(track,s,view,w);
      if(s.index===19)switchbackGuide(track);
      if(s.index===4){
        const wall=track.faces[1], post=wall.x+53;
        washout(view,w,time);
        if(!sprite('caisson',post,wall.bottom-23,81,64,.5)){
          box(post-16,wall.bottom-8,32,83,'#843e43',4,ink,4);
          box(post-12,wall.bottom-6,7,78,'#d48156');
        }
        foam(post,514,time);
        foam(track.platforms[2].x+track.platforms[2].w+7,508,time);
      }
      for(const face of track.faces||[])if(!face.optional||s.kickUnlocked)kicker(face);
      for(const [x,width,top] of track.thorns||[]){
        if(x+width>=view && x<=view+w)brambles(x,width,top);
      }
      for(const [i,p] of track.platforms.entries()){
        const x=R.left(p,s.time,s);
        if(p.hanging && x-1200<view+w)hangingCable(p,x);
        const margin=p.kind==='beetle'?114:30;
        if(x>view+w+margin || x+p.w<view-margin)continue;
        if(['hill','path','bank'].includes(p.kind)) earth(p,w,view,s.index===4,s.index<4);
        if(p.kind==='skip'||p.kind==='bucket')bin(p,x,s);
        if(p.kind==='ramp')launchRail(p,s);
        if(p.kind==='shelf'||(p.kind==='roof'&&s.kickUnlocked))ledge(p,s.index===7,s.index===4||s.index===7);
        if(p.kind==='loft'){
          if(s.index===18)boilerFloor(p,track,s);
          else loft(p,s,time);
        }
        if(p.kind==='rail'){
          if(track.region==='Highwire Pass' && R.gallery.ready('bridges')){
            deck(s.index===13?'iron':'steel',x,p.y,p.w,78);
            if(s.index===12&&i===0)sprite('sock',x+320,p.y,99,0,.5,1);
          }
          else if(track.region==='Highwire Pass')passDeck(x,p.y,p.w);
          else if(s.index===18 && R.gallery.ready('bridges'))deck('copper',x,p.y,p.w,106);
          else if(s.index===18)boilerDeck(x,p.y,p.w);
          else if(s.index===19)switchbackDeck(p,x);
          else if(track.region==='Redline Summit')summitDeck(x,p.y,p.w,shadow);
          else rail(x,p.y,p.w,false,s.index===7);
        }
        if(p.kind==='vent')steamVent(p,track,s,x,R.surface(p,x,s),time);
        if(p.kind==='pedal'){
          switchbackDeck(p,x);
          const mark=track.impacts.findIndex(item=>item.kind==='pedal'&&item.on===i);
          brakePedal(track,track.impacts[mark],mark,s);
        }
        if(p.kind==='sled')snowSled(p,track,s,x,R.surface(p,x,s),time);
        if(p.kind==='trestle')timberDeck(p,s,i,x);
        if(p.kind==='hook'){
          const mark=track.impacts.findIndex(item=>item.on===i&&item.kind==='hook');
          freightHook(p,x,mark,s.hits[mark]);
        }
        if(p.kind==='hive'||(p.kind==='honeyroof'&&s.honeyUnlocked)){
          honeyDeck(p);
          if(p.kind==='honeyroof')jumpStrip(p.x+p.w-55,p.y,55);
        }
        if(p.kind==='beetle'){
          const mark=track.impacts.findIndex(item=>item.on===i&&item.kind==='beetle');
          beetle(x,R.surface(p,x,s),p.w,time,s.hits[mark]);
        }
        if(p.kind==='hivedrop')droppingDeck(p,x,R.surface(p,x,s));
        if(p.kind==='spring'){
          const mark=track.impacts.findIndex(item=>item.on===i);
          const support=s.index===14?Math.max(...p.points.map(point=>point[1]))+96:track.platforms[1].y;
          if(s.index===14)ravinePillar(x+p.w/2,support,Math.max(145,580-support));
          spring(p,s.hits[mark],support);
        }
        if(p.kind==='cart')cart(x,p,s,time,view+w);
        if(p.kind==='bank' && s.index===3)jumpStrip(435,p.y,110);
        if(p.kind==='rail' && s.index===2)jumpStrip(1660,p.y,90);
        if(p.kind==='station'){
          if(R.gallery.ready('bridges')){
            deck('wood',x,p.y+30,p.w,142);
            deck('steel',x,p.y,p.w,60);
            continue;
          }
          for(let j=0;j<5;j++){
            const a=x+15+j*105;
            path([a,470,a+91,338,a+91,474,a,338],'','#533240',13);
            path([a+2,470,a+93,338,a+93,474,a+2,338],'','#bb79584d',3);
            box(a,325,17,153,'#984332',0,ink);
            box(a+3,350,4,120,'#d18151');
            box(a-6,342,29,20,'#563843',2,ink,2);
            for(const b of [a,a+17])oval(b,351,3.2,3.2,'#bf8a65');
            box(a-5,468,29,10,'#532e39',2);
          }
          const steel=c.createLinearGradient(0,p.y,0,p.y+35);
          steel.addColorStop(0,'#538d92');steel.addColorStop(.4,'#297782');steel.addColorStop(1,'#18495e');
          box(x,p.y,p.w,35,steel,5,ink,5);
          box(x,p.y,p.w,8,'#ffdc7c');
          box(x+4,p.y+29,p.w-8,4,'#153949');
          for(let a=x+14;a<x+p.w;a+=28){
            box(a,p.y+10,5,18,'#134a62');
            box(a+5,p.y+11,2,16,'#5e9e9b');
          }
        }
        if(p.kind==='train'||p.kind==='mail'){
          if(s.index===19){summitStation(track,s,p,x,time);continue;}
          if(!p.hanging && ['Pickaxe Mesa','Honeycomb Heights','Highwire Pass'].includes(track.region)){
            trestle(x,p);
            if(s.index===4)foam(p.x-Math.abs(p.swing||0)+28,p.y+219,time);
          }
          else if(s.index===18){
            for(let a=p.x+20;a<p.x+p.w-50;a+=174)sprite('cylinder',a,p.y+187,87,265);
            // Copper has three transparent pixels above the track at this scale.
            if(R.gallery.ready('bridges'))deck('copper',p.x-12,p.y+wheelLine-3,p.w+24,77);
            else boilerDeck(p.x-12,p.y+170,p.w+24);
          }
          else if(track.region==='Redline Summit'&&p.y+170<590)
            summitDeck(p.x-25,p.y+wheelLine-1,p.w+50,null);
          if(s.index<3)junctionRailbed(x,p);
          const car=s.index===1?['baggage','amberCar','redCar','baggage','mailCar'][i]:'redCar';
          train(x,p.y,p.w,i,time,car,s.index<4,p.hanging);
          if(track.region==='Redline Summit'&&s.index!==18){
            box(x+4,p.y+1,p.w-8,4,'#edf8ed',2);
            for(let a=x+23;a<x+p.w-18;a+=54){
              path([a,p.y+5,a+19,p.y+5,a+14,p.y+17,a+7,p.y+20,a+7,p.y+9],
                '#a6d4e3','#536f86',1.5);
            }
          }
          if(p.kind==='mail'){
            const a=x+280,y=p.y;
            box(a-83,y-7,166,14,'#f3bf47',5,ink);
            for(const d of [-1,1])sprite('sack',a+d*43,y+2,46,45,.5,1);
            if(!sprite('sack',a,y,72,72,.5,1))oval(a,y-21,28,20,'#df9147',ink);
            text('STOP',a,y-88,31);
            path([a-13,y-62,a+13,y-62,a,y-45],cream,ink);
          }else if(s.index===1)jumpStrip(x+p.w-170,p.y,143);
          else {
            if(!sprite('flag',x+42,p.y+1,118,113,0,1)){
              box(x+62,p.y-85,7,86,ink);
              path([x+63,p.y-85,x+160,p.y-69,x+63,p.y-45],'#ed3b2a',ink);
            }
            text('GOAL',x+100,p.y-68,17);
          }
        }
      }
      if(track.race){
        const {y,points}=track.race;
        if(s.rivalX<view+15)rivalMarker(view+31,y-28,-1);
        else if(s.rivalX>view+w-15)rivalMarker(view+w-31,y-28,1);
        else handcar(s.rivalX,y,s.time,s.raceStarted && s.rivalX<points);
        if(Math.abs(points-view-w*.5)<w*.5+70)pointsSignal(track,s);
      }
      if(track.shadowRun)summitBend(track,view,w);
      for(const face of track.honeyFaces||[]){
        if(face.optional&&!s.honeyUnlocked)continue;
        if(face.x+73<view || face.x-(face.before||0)>view+w)continue;
        honeyPad(face,s.stuck===face);
        if(face.optional){
          const x=face.x-face.before,y=face.bottom,width=face.before+face.after;
          box(x,y,width,23,'#9e5727',4,ink,4);
          box(x+2,y+1,width-4,5,'#ffd56b',2);
          for(let a=x+16;a<x+width-10;a+=27)path([a-6,y+17,a+1,y+10,a+8,y+17],'',cream,5);
        }
      }
      for(const [x,width,y] of track.wax||[]){
        if(x+width>=view && x<=view+w)waxPatch(x,width,y,time);
      }
      for(const strip of track.strips||[]){
        const [x,y0,width]=strip;
        const timber=track.platforms.findIndex(p=>p.kind==='trestle'&&p.y===y0&&x>=p.x&&x<p.x+p.w);
        if(timber>=0 && R.trestleFallen(s,timber))continue;
        const skip=track.platforms.find(p=>p.kind==='skip'&&x>=p.x&&x<p.x+p.w);
        if(!skip){jumpStrip(...strip);continue;}
        const y=R.surface(skip,x,s);
        c.save();c.translate(x,y);c.transform(1,(R.surface(skip,x+width,s)-y)/width,0,1,0,0);
        jumpStrip(0,0,width);c.restore();
      }
      if(s.kickUnlocked)for(const f of track.faces||[]){
        if(!f.optional)continue;
        const x=f.x-f.before,y=f.bottom,width=f.before+f.after;
        box(x,y,width,29,'#126578',4,ink,4);
        box(x+1,y+1,width-2,5,'#5dffcd',2);
        for(let a=x+20;a<x+width-9;a+=30)path([a-6,y+24,a-6,y+12,a+6,y+12],'',cream,5);
      }
      if(!s.index) {
        arrow(950,439);
        jumpStrip(2635,350,175);
      }
      for(const [i,item] of track.impacts.entries()){
        if(item.kind==='pedal'||item.kind==='vent')continue;
        if(s.hits[i]&&!['drum','waxdrum','waxplug'].includes(item.kind))continue;
        const x=R.propX(track,item,s.time,s), y=R.surface(track.platforms[item.on],x,s);
        if(item.kind==='waxdrum'){waxDrum(x,y,s.hits[i],i);continue;}
        if(item.kind==='waxplug'){waxPlug(x,y,item,s.hits[i],i);continue;}
        if(item.kind==='beetle'||item.kind==='hook'){medallion(x,y-40,i);continue;}
        if(item.kind==='gustgate'){medallion(x-32,track.wind.bottom+25,i);continue;}
        if(item.kind==='windplate')continue;
        if(item.kind==='honey'){
          const face=track.honeyFaces.find(f=>f.x===x);
          if(face)medallion(x+40,face.bottom-30,i);
          continue;
        }
        if(item.kind==='tip'||item.kind==='skylight')continue;
        if(item.kind==='catch'){medallion(x,y-36,i);continue;}
        if(item.kind==='sledcatch'){medallion(x,y-36,i);continue;}
        if(item.kind==='sledfork'){
          const fork=track.sled.forkX+track.platforms[item.on].w*.5;
          const top=track.platforms[item.on].y+track.sled.drop*(track.sled.forkX-track.platforms[item.on].x)/(track.sled.endX-track.platforms[item.on].x)-track.sled.steer;
          medallion(fork-46,top-51,i);continue;
        }
        if(item.kind==='kick'){
          const a=x+50,b=track.faces.find(f=>f.x===x).bottom-52;
          path([a,b-23,a+23,b,a,b+23,a-23,b],'#ffc33e',ink,3);
          text(String(i+1),a,b,24,ink,'');
          continue;
        }
        if(item.kind==='drum'){
          if(!sprite('spring',x,y-22,100,74,.5)){
            box(x-43,y-18,86,30,'#cd342a',9,ink,4);
            box(x-48,y-22,96,13,'#ffe17c',5,ink);
          }
        }else if(item.kind!=='floor' && item.kind!=='spring'){
          const h=item.h;
          // In the race, the high line passes just above the last crate.
          // Put its number on the wood, clear of the third ticket.
          const onCrate=track.race && item.on===track.race.on && item.kind==='crate';
          oval(x,y,44,6,'#30152980');
          if(sprite(item.kind,x,y+2,item.kind==='wall'?94:h+9,h+4,.5,1)){
            medallion(x,item.kind==='wall'?y-115:onCrate?y-h/2:y-h-26,i);continue;
          }
          box(x-26,y-h,52,h,'#a24a22',3,ink,4);
          for(let a=y-h+4;a<y-10;a+=22)box(x-23,a,46,18,'#e88b39',2);
          path([x-23,y-4,x+22,y-h+4],'','#ffcd6c',9);
          path([x-23,y-h+4,x+22,y-4],'','#ffcd6c',9);
          if(onCrate){medallion(x,y-h/2,i);continue;}
        }
        if(!s.hits[i]){
          const b=item.kind==='wall'?y-116:item.kind==='floor'?y+21:item.kind==='spring'?y+39:y-item.h-27;
          medallion(x,b,i);
        }
      }
      c.restore();
    }
    return {world,path,box,oval,text,sledSlope,ink,cream};
  };
})(window.RX);
