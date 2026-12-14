(function(R){
  'use strict';
  R.art=function(c){
    const ink='#292139',cream='#fff0b2',sand='#f4af4e';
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
    function cloud(x,y,w){
      c.save();c.translate(x,y);c.scale(w,w);
      for(const [a,b,r] of [[-57,0,32],[-26,-14,39],[12,-7,29],[47,0,24],[73,5,18]])
        oval(a,b,r,r*.6,'#fff4cb');
      box(-102,5,207,8,'#fff4cb',4);box(-49,20,90,4,'#fff4cb',2);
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
    function sky(view,w,s,time){
      const g=c.createLinearGradient(0,0,0,365);
      g.addColorStop(0,s.index?'#387faf':'#279bb1');g.addColorStop(.58,'#ffe09d');g.addColorStop(1,'#ffab64');
      box(0,0,w,540,g);
      const sun=w*.73-view*.035;
      oval(sun,115,95,95,'#ffe59a55');oval(sun,115,72,72,'#fff4ba');
      for(let i=0;i<5;i++) cloud(mod(i*397-view*.09+time*6,1910)-100,65+i%3*39,.72+i%2*.5);
      const shift=view*.21+(s.index?s.time*47:0);
      for(let i=Math.floor(shift/235)-1;i<shift/235+6;i++){
        const h=112+mod(i*71,147);
        mesa(i*235-shift,385-h,155+mod(57*i,112),h,'#e99565','#c86c57');
      }
      box(0,369,w,171,'#d78156');
      for(let i=0;i<13;i++){
        const x=i*116-mod(view*.43,116);
        path([x,337,x-104,430,x,423,x+110,337],'','#8a4848',7);
        box(x-6,337,12,100,'#854449');
      }
      box(0,332,w,9,'#6c4042');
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
        oval(x,525,149,109+38*Math.sin(i*27+Math.floor(view*.52/175)*27),'#944449');
        oval(x+60,551,156,117,'#71364a');
      }
    }
    function cactus(x,y,k){
      c.save();c.translate(x,y);c.scale(k,k);
      path([-24,-76,-24,-45,-20,-40,24,-40,28,-46,28,-64],'','#134852',15);
      box(-10,-99,20,101,'#146267',9);box(-6,-94,4,76,'#56a477',2);
      oval(-1,-100,7,5,'#ec6244');c.restore();
    }
    function earth(p,w,view){
      const top=p.points || [[p.x,p.y],[p.x+p.w,p.y]];
      if(p.kind==='hill'){
        cactus(36,211,.88); cactus(345,275,.69);cactus(382,304,.43);
      }
      if(p.kind==='bank'){cactus(p.x+64,p.y,.88);cactus(p.x+106,p.y,.5);}
      const bottom=570;
      const line=top.flat();
      path([...line,p.x+p.w,bottom,p.x,bottom],'#ac4934',ink,4);
      c.save();c.clip();
      for(let i=Math.floor(view/67)-1;i<(view+w)/67+1;i++){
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
    function depot(){
      box(678,213,263,215,'#844139',3,ink,5);
      for(let i=0;i<10;i++)box(684+i*25,230,19,193,'#af4c31');
      for(const x of [795,858]){
        box(x,280,51,81,'#284258',0,'#f5ba64',6);
        box(x+23,280,5,81,'#f5ba64');box(x,315,51,6,'#f5ba64');
      }
      path([645,235,704,168,912,168,971,235],'#234456',ink,6);
      for(let i=0;i<8;i++)path([651+i*43,230,706+i*29,175],'','#38727b',6);
      box(650,227,316,14,'#f9bd55',3,ink);
      box(721,180,176,54,'#a53027',5,cream,4);
      text('STATION',809,208,30);
      box(673,236,12,192,'#5e3030');
    }
    function train(x,y,w,id,time){
      c.save(); c.translate(x,y);
      const red=id%2?'#19828a':'#cb3e2b';
      box(8,6,w-16,128,red,12,ink,6);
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
      c.restore();
    }
    function arrow(x,y){
      for(let i=0;i<3;i++)path([x+i*25,y,x+i*25+9,y,x+i*25+21,y-12,x+i*25+30,y-12,x+i*25+13,y+7,x+i*25+1,y+7],cream);
    }
    function world(s,time,view,w){
      const track=R.tracks[s.index];
      sky(view,w,s,time);
      c.save(); c.translate(-view,0);
      if(!s.index && view<980) depot();
      for(const [i,p] of track.platforms.entries()){
        const x=R.left(p,s.time);
        if(x>view+w+30 || x+p.w<view-30)continue;
        if(['hill','path','bank'].includes(p.kind)) earth(p,w,view);
        if(p.kind==='station'){
          for(let j=0;j<5;j++){
            const a=x+15+j*105;
            path([a,470,a+91,338,a+91,474,a,338],'','#533240',13);
            box(a,325,14,153,'#984332',0,ink);
          }
          box(x,p.y,p.w,35,'#297782',5,ink,5);
          box(x,p.y,p.w,8,'#ffdc7c');
          for(let a=x+14;a<x+p.w;a+=28)box(a,p.y+10,5,20,'#134a62');
        }
        if(p.kind==='train'||p.kind==='mail'){
          train(x,p.y,p.w,i,time);
          if(p.kind==='mail'){
            const a=x+280,y=p.y;
            box(a-83,y-7,166,14,'#f3bf47',5,ink);
            for(let j=-1;j<=1;j++){
              const b=a+j*45;
              oval(b,y-21,28,20,'#df9147',ink);oval(b,y-30,21,15,'#ffe08b');
            }
            text('STOP',a,y-81,33);
            path([a-13,y-62,a+13,y-62,a,y-45],cream,ink);
          }else if(s.index) arrow(x+p.w-120,p.y+45);
          else {
            box(x+62,p.y-85,7,86,ink);
            path([x+63,p.y-85,x+160,p.y-69,x+63,p.y-45],'#ed3b2a',ink);
            text('GOAL',x+100,p.y-67,17);
          }
        }
      }
      if(!s.index) {
        arrow(950,439);
        box(2635,350,175,29,'#007e61',3,ink,3);
        for(let x=2652;x<2810;x+=35)path([x-10,370,x,360,x+10,370],'',cream,5);
        for(let i=0;i<5;i++){
          const a=1210+i*56,b=291-Math.sin(i*.61)*87;
          oval(a,b,5,5,cream,'#bb5925',2);
        }
      }
      for(const [i,item] of track.impacts.entries()){
        if(s.hits[i]&&item.kind!=='drum')continue;
        const x=R.propX(track,item,s.time), y=R.surface(track.platforms[item.on],x);
        if(item.kind==='drum'){
          box(x-43,y-18,86,30,'#cd342a',9,ink,4);
          box(x-48,y-22,96,13,'#ffe17c',5,ink);
        }else{
          const h=item.h;
          box(x-26,y-h,52,h,'#a24a22',3,ink,4);
          for(let a=y-h+4;a<y-10;a+=22)box(x-23,a,46,18,'#e88b39',2);
          path([x-23,y-4,x+22,y-h+4],'','#ffcd6c',9);
          path([x-23,y-h+4,x+22,y-4],'','#ffcd6c',9);
        }
        if(!s.hits[i]){
          const b=item.kind==='wall'?y-116:y-item.h-27;
          path([x,b-23,x+23,b,x,b+23,x-23,b],'#ffc33e',ink,3);
          text(String(i+1),x,b,24,ink,'');
        }
      }
      c.restore();
    }
    return {world,path,box,oval,text,ink,cream};
  };
})(window.RX);
