// Fixed-step playfield, in table coordinates. Rendering and audio consume
// short-lived events. All gameplay, including clocks, uses the same step.
const Neon=(()=>{
  const makeBuff=typeof module!=='undefined'&&module.exports
    ?require('../src/neonBrickBreaker/paddleBuff.js').createPaddleSizeBuffManager
    :window.createPaddleSizeBuffManager;
  const width=900,step=1/120;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const smooth=t=>t*t*(3-2*t);
  const side=s=>s.rng()<.5?-1:1;
  const themes=[
    ['Sunset Pier','sunset'],['Petal Lake','blossom'],['Jade Harbor','skyline'],
    ['Snow Line','summit'],['Lantern Fair','festival']
  ];
  const bonuses={
    bank:['Clean Bank',150],back:['Backboard',130],thread:['Threader',180],
    edge:['Edge Kiss',110],rail:['Long Rail',170],save:['Perfect Save',160]
  };

  function create(height=600,rng=Math.random,level=1){
    const s={rng,score:0,lives:3,level,clock:0,bestRun:0,hits:0,events:[],nextId:0,
      buff:makeBuff({baseWidth:200}),balls:[],bricks:[],gates:[]};
    resize(s,height);
    setup(s);
    return s;
  }

  function layout(height){
    const h=clamp(height,600,1650);
    const u=clamp((h-600)/840,0,1);
    const radius=16+5*u;
    const margin=2*radius+4;
    const py=h-51-20*u;
    const tall=30+18*u;
    // Both lanes around the moving gate fit a complete ball. Otherwise
    // a contact from above can rebound into both split halves on one tick.
    const y0=108+.067*(h-600);
    return {h,u,radius,margin,py,wallY:h-13-5*u,pace:1+(h-600)*.00087,
      bw:(width-margin*2-60)/7,bh:tall,gap:10+10*u,
      y0,yStep:tall+10+10*u,gateY:54+26*u,gateW:206+59*u};
  }
  function slot(s,k){
    const col=k%7,row=Math.floor(k/7);
    return {cell:k,x:s.margin+s.bw/2+(s.bw+10)*col,y:s.y0+s.yStep*row+s.bh/2,
      w:s.bw,h:s.bh};
  }
  function moveGate(s,b){
    b.y=s.gateY;
    b.w=s.gateW*(b.split?.45:1);
    b.h=Math.round(b.w*(b.split?.258:.17));
    const pad=b.w/2+12;
    b.prev=b.x=clamp(b.x,pad,width-pad);
  }
  function resize(s,height){
    // Map a ball in the rack by row, one below the rack by remaining
    // distance to the paddle. Rotating must not teleport it past a catch.
    const next=layout(height);
    if(s.h===next.h)return;
    if(s.h){
      const end=g=>g.y0+(s.rows-1)*g.yStep+g.bh;
      const a=[0,s.y0,end(s),s.py-s.radius,s.h];
      const b=[0,next.y0,end(next),next.py-next.radius,next.h];
      for(const ball of s.balls){
        let i=1;
        while(i<4&&ball.y>a[i])i++;
        ball.y=b[i-1]+(ball.y-a[i-1])*(b[i]-b[i-1])/(a[i]-a[i-1]);
        ball.x=clamp(ball.x,next.radius,width-next.radius);
        ball.wake=[];
      }
    }
    Object.assign(s,next);
    for(const b of s.bricks)Object.assign(b,slot(s,b.cell));
    for(const g of s.gates)moveGate(s,g);
    separate(s);
    if(s.paddle){
      fit(s);
      if(s.status==='ready')dock(s);
    }
  }
  function setup(s){
    const {level}=s;
    const rows=4+(level-1)%4;
    Object.assign(s,{time:0,rows,reason:level===1?'start':'level',theme:themes[(level-1)%themes.length],
      gateAge:0,pulse:0,pulseIn:Math.max(.5,10-.5*(level-1)),teleportIn:1,breaks:0,
      gates:[{x:450,dir:side(s),split:false}],paddle:{x:450,width:200}});
    s.events.length=0;
    moveGate(s,s.gates[0]);
    const colors=[0,1,2,3,4];
    s.bricks=Array.from({length:7*rows},(_,k)=>{
      const row=Math.floor(k/7);
      const shield=s.rng()<Math.min(.45,.2+.03*(level-1)+.06*(1-row/rows));
      const color=colors[(row+level-1)%colors.length];
      return {...slot(s,k),color,shield,armored:shield,type:'',solid:true,alive:true,
        next:null,phase:0,flash:0,crack:0};
    });
    // Draw without replacement, including at very high levels. Each
    // brick has at most one special seal plus its visible outer armor.
    const stack=[...s.bricks];
    for(let i=stack.length-1;i>0;i--){
      const j=Math.floor(s.rng()*(i+1));
      [stack[i],stack[j]]=[stack[j],stack[i]];
    }
    const targets=[
      ['multi',2+Math.floor(s.rng()*3)],['bomb',1+Math.floor(s.rng()*2)],
      ['phase',Math.min(6,Math.ceil(level/2))],['portal',Math.min(6,Math.floor(level/2))],
      ['charge',Math.min(5,Math.floor((level+2)/4))],
      ['reverse',Math.min(4,Math.floor(level/3))],['ghost',Math.min(6,Math.floor((level+1)/4))]
    ];
    while(stack.length&&targets.some(([,n])=>n)){
      for(const entry of targets){
        if(!stack.length||!entry[1])continue;
        const b=stack.pop();
        b.type=entry[0];
        if(b.type==='phase')b.phase=s.rng()*.66;
        entry[1]--;
      }
    }
    ready(s);
  }
  function fit(s){
    const p=s.paddle;
    p.width=(200+s.u*20)*(1+.5*smooth(s.spread));
    const edge=p.width/2;
    p.x=clamp(p.x,edge,width-edge);
  }
  function ready(s){
    s.buff.reset();
    Object.assign(s,{status:'ready',combo:0,chain:0,history:[],spread:0,ghost:0,reverse:0,magnet:0,
      shield:0,tier:0,kick:0,misses:0,balls:[ball(s,s.paddle.x,s.py-s.radius)]});
    fit(s);
    dock(s);
  }
  function dock(s){
    const b=s.balls[0];
    b.x=s.paddle.x;
    b.y=s.py-s.radius-1;
    const angle=.3-.86*(b.x-450)/450;
    b.dx=Math.sin(angle);
    b.dy=-Math.cos(angle);
  }
  function ball(s,x,y){
    return {id:s.nextId++,x,y,dx:0,dy:-1,pace:Math.min(670,426+34*(s.level-1)),
      wake:[],warp:0,charged:0,clean:false,walls:0,back:0,thread:0,since:0};
  }
  function launch(s){
    if(s.status==='cleared'){
      s.level++;
      setup(s);
      return;
    }
    if(s.status!=='ready')return;
    s.status='playing';
    send(s,'launch',s.balls[0]);
  }
  function send(s,type,item,more={}){
    s.events.push({type,x:item.x,y:item.y,...more});
  }
  function report(s,item,title,amount=0,style='good'){
    s.score+=amount;
    send(s,'notice',item,{title,amount,style});
  }
  function span(s){
    return s.paddle.width*(s.ghost?.5:1);
  }
  function rack(s){
    return s.y0+(s.rows-1)*s.yStep+s.bh;
  }
  function wall(s,y){
    // Only bow inward below the lowest row. A wall overlapping an
    // outer brick could formerly trap the ball in a solid corner.
    if(!s.pulse||y<=rack(s)||y>=s.py)return 0;
    const u=(y-rack(s))/(s.py-rack(s));
    return Math.min(80,(s.py-rack(s))*.29)*Math.sin(u*Math.PI)**2*Math.sin(s.pulse*Math.PI/3);
  }
  function green(s){return s.gateAge>=4&&s.gateAge<6.8;}
  function separate(s){
    if(s.gates.length!==2)return;
    const [l,r]=s.gates;
    const space=(l.w+r.w)*.5;
    if(r.x-l.x>space)return;
    const middle=clamp((l.x+r.x)/2,space+12,width-space-12);
    l.x=middle-space*.5;r.x=middle+space*.5;
    l.dir=-1;r.dir=1;
  }
  function drift(s,dt){
    s.gateAge=(s.gateAge+dt)%7.6;
    for(const g of s.gates){
      g.prev=g.x;
      const pad=g.w/2+12;
      g.x+=dt*g.dir*(204+Math.min(s.level-1,6)*21)*(g.split?.95:1);
      if(g.x<pad||g.x>width-pad){
        g.x=clamp(g.x,pad,width-pad);
        g.dir*=-1;
      }
    }
    separate(s);
  }
  function speed(s,b){
    const slow=1-.1*clamp(b.warp/3,0,1);
    return b.pace*slow*s.pace;
  }
  function boost(b,factor){
    b.pace=Math.min(901,factor*b.pace);
  }
  function gateHit(s,g){
    s.score+=50;
    send(s,'spark',g,{tint:g.split?'#61e9ff':green(s)?'#1bffae':'#ff416e'});
    if(g.split){
      s.gates=s.gates.filter(t=>t!==g);
      s.magnet=15;
      report(s,g,'Magnet');
    }else if(green(s)){
      s.gates=[];
      s.lives++;
      report(s,g,'Extra life');
    }else{
      for(const b of s.balls)boost(b,1.2);
      s.gates=[-1,1].map(dir=>{
        const child={x:g.x+dir*g.w*.267,dir,split:true};
        moveGate(s,child);
        return child;
      });
      report(s,g,'Speed up',0,'bad');
    }
  }

  function advanceTiles(s,dt){
    s.teleportIn-=dt;
    const moving=s.bricks.filter(b=>b.alive&&b.type==='portal');
    const remaining=s.bricks.reduce((n,b)=>n+b.alive,0);
    const planned=new Set(moving.filter(b=>b.next).map(b=>b.next.cell));
    const safe=b=>!s.balls.some(p=>Math.abs(b.x-p.x)<b.w/2+s.radius+5&&
                                      Math.abs(b.y-p.y)<b.h/2+s.radius+5);
    for(const b of s.bricks){
      if(!b.alive)continue;
      b.flash=Math.max(0,b.flash-dt);
      b.crack=Math.max(0,b.crack-dt);
      // Do not close a phase brick onto a ball inside it.
      if(b.type==='phase'){
        b.phase=(b.phase+dt)%1.5;
        if(b.phase>=.75&&remaining>2)b.solid=false;
        else if(safe(b))b.solid=true;
      }
    }
    if(remaining<=2){
      for(const b of moving)b.next=null;
    }else if(s.teleportIn<=0){
      for(const b of moving){
        if(b.next&&safe(b.next)){
          send(s,'warp',b);
          Object.assign(b,b.next);
          b.flash=.32;
        }
        b.next=null;
      }
    }else if(s.teleportIn<.32&&s.teleportIn+dt>=.32&&moving.length){
      const occupied=new Set(s.bricks.filter(b=>b.alive).map(b=>b.cell));
      const open=[];
      for(let i=0;i<s.bricks.length;i++){
        if(!occupied.has(i)&&!planned.has(i))open.push(slot(s,i));
      }
      for(const b of moving){
        if(!open.length)break;
        b.next=open.splice(Math.floor(s.rng()*open.length),1)[0];
      }
    }
    if(s.teleportIn<=0)s.teleportIn+=1;
  }

  function clocks(s,dt){
    s.time+=dt;
    s.clock+=dt;
    for(const key of ['ghost','reverse','magnet','kick','chain','shield']){
      if(s[key])s[key]=Math.max(0,s[key]-dt);
    }
    if(!s.chain)s.combo=0;
    if(!s.shield)s.tier=0;
    // A combo expires after six seconds. The paddle stays large for its
    // own full duration even if a new combo starts in the meantime.
    s.buff.update(dt);
    s.spread=clamp(s.spread+(s.buff.isActive()?1:-1)*dt/.25,0,1);
    if(s.pulse>0){
      s.pulse=Math.max(0,s.pulse-dt);
    }else{
      s.pulseIn-=dt;
      if(s.pulseIn<=0){
        s.pulse=3;
        s.pulseIn=Math.max(.5,10-(s.level-1)*.5);
      }
    }
    drift(s,dt);
    advanceTiles(s,dt);
  }

  function combo(s,brick){
    s.hits++;s.breaks++;
    s.chain=6;
    s.combo++;
    s.bestRun=Math.max(s.bestRun,s.combo);
    if(s.combo>=5||s.combo>=3&&s.buff.getRemainingTime()<8){
      s.buff.handleComboChange(s.combo);
    }
    const history=s.history;
    history.push(s.time);
    while(s.time-history[0]>6)history.shift();
    if(history.length>=10){
      s.shield=s.tier=2;
    }else if(s.tier!==2&&history.length>=5&&s.time-history[history.length-5]<=3){
      s.shield=s.tier=1;
    }
    if(s.combo===3)report(s,brick,'Wide paddle');
  }
  function shieldLength(s){
    return width*.25*s.tier*clamp(s.shield/.4,0,1);
  }
  function tricks(s,b,item,glancing,broken){
    const names=[];
    if((b.walls&(b.walls-1))!==0){names.push('bank');b.walls=0;}
    if(glancing)names.push('edge');
    if(broken){
      if(b.back>0){names.push('back');b.back=0;}
      if(b.thread>0){names.push('thread');b.thread=0;}
      if(b.clean&&b.since<=1.6){names.push('save');b.clean=false;}
      if(b.since>=1.5){names.push('rail');b.since=0;}
    }
    for(const key of names){
      const [name,points]=bonuses[key];
      report(s,item,name,points,'trick');
    }
  }
  function points(b){
    const mult=b.type==='reverse'?2:['phase','portal'].includes(b.type)||b.spent?1.5:1;
    const extra=b.armored&&(['phase','portal','charge','ghost','reverse'].includes(b.type)||b.spent);
    return 50*(b.armored?1.5:1)*mult*(extra?1.25:1);
  }
  function teleport(s,brick,b){
    send(s,'warp',brick);
    const bottom=rack(s);
    b.y=bottom+(s.py-bottom)*(.28+.23*s.rng());
    const edge=wall(s,b.y)+s.radius+9;
    b.x=edge+(width-2*edge)*s.rng();
    const theta=(25+s.rng()*40)*Math.PI/180;
    b.dx=side(s)*Math.cos(theta);
    b.dy=-Math.sin(theta);
    b.pace=Math.max(480,b.pace);
    b.wake=[];
    b.warp=4;
    brick.type='';
    brick.spent=true;
    brick.next=null;
    brick.flash=.34;
    report(s,brick,'Portal',35);
    send(s,'warp',b);
  }

  function burst(s,b,brick,splash=false){
    brick.alive=false;
    brick.next=null;
    const award=Math.round(points(brick)*(splash?.5:1));
    s.score+=award;
    combo(s,brick);
    send(s,'burst',brick,{color:brick.color,award,bomb:brick.type==='bomb',splash});
    if(!splash)boost(b,1+Math.min(.035,s.level*.005));
    switch(brick.type){
      case 'multi': {
        const extra=ball(s,brick.x,brick.y);
        const a=(.23+s.rng()*.49)*side(s);
        extra.dx=Math.sin(a);
        extra.dy=Math.cos(a);
        extra.pace=b.pace;
        s.balls.push(extra);
        report(s,brick,'Multiball');
        break;
      }
      case 'ghost':
        s.ghost=2;
        report(s,brick,'Center only',0,'bad');
        break;
      case 'reverse':
        s.reverse=3;
        report(s,brick,'Reversed',0,'bad');
        break;
      case 'charge':
        if(!splash){
          boost(b,1.05);
          b.charged=.67;
          report(s,brick,'Charge',0,'bad');
        }
        break;
      case 'bomb':
        if(splash)break;
        for(const neighbor of s.bricks){
          if(!neighbor.alive||Math.abs(neighbor.y-brick.y)>s.yStep+.1||
             Math.abs(neighbor.x-brick.x)>s.bw+10.1)continue;
          if(s.rng()<.5)burst(s,b,neighbor,true);
          else neighbor.crack=.65;
        }
        break;
    }
  }

  function hit(s,b,tile,normalSpeed){
    s.misses=0;
    tricks(s,b,tile,normalSpeed<.173648,!tile.shield&&tile.type!=='portal');
    if(tile.shield){
      tile.shield=false;
      tile.crack=.37;
      s.score+=20;
      send(s,'crack',tile);
    }else if(tile.type==='portal')teleport(s,tile,b);
    else burst(s,b,tile);
  }

  // Sweep the center through a rounded rectangle, testing the slab
  // faces and the quadratic intersection at the four rounded corners.
  // Return normalized travel and the normal at the earliest contact.
  function cast(x,y,dx,dy,r,hw,hh){
    if(Math.abs(x)>hw+r+Math.abs(dx)||Math.abs(y)>hh+r+Math.abs(dy))return;
    const px=x-clamp(x,-hw,hw),py=y-clamp(y,-hh,hh);
    const dist=px*px+py*py;
    if(dist<=r*r){
      if(px*dx+py*dy>=0)return; // already separating
      const len=Math.sqrt(dist);
      return {t:0,nx:px/len,ny:py/len,depth:r-len};
    }
    if(dx*x<0){
      const t=(Math.sign(x)*(hw+r)-x)/dx;
      if(t>=0&&t<=1&&Math.abs(y+dy*t)<=hh)return {t,nx:Math.sign(x),ny:0};
    }
    if(dy*y<0){
      const t=(Math.sign(y)*(hh+r)-y)/dy;
      if(t>=0&&t<=1&&Math.abs(x+dx*t)<=hw)return {t,nx:0,ny:Math.sign(y)};
    }
    const a=dx*dx+dy*dy;
    let first;
    for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
      const u=x-i*hw,v=y-j*hh;
      const b=u*dx+v*dy;
      if(b>=0)continue;
      const d=b*b-a*(u*u+v*v-r*r);
      if(d<=0)continue;
      const t=(-b-Math.sqrt(d))/a;
      if(t<0||t>1||t>=first?.t)continue;
      const nx=(u+t*dx)/r,ny=(v+t*dy)/r;
      if(nx*i>=0&&ny*j>=0)first={t,nx,ny};
    }
    return first;
  }

  function direction(b,x,y){
    // Avoid arbitrarily long horizontal rallies after a corner graze.
    const norm=Math.hypot(x,y)||1;
    b.dx=clamp(x/norm,-.956,.956);
    if(Math.abs(b.dx)<.045)b.dx=(Math.sign(b.dx)||1)*.045;
    b.dy=(Math.sign(y)||-1)*Math.sqrt(1-b.dx*b.dx);
  }
  function returnBall(s,b,paddleX,shield=false){
    b.walls=b.back=b.thread=b.since=0;
    b.clean=false;
    if(shield){
      direction(b,b.dx*.68,-1);
      b.pace=Math.max(b.pace,520);
      send(s,'spark',b,{tint:'#63f6ff'});
      return;
    }
    s.kick=.31;
    s.misses++;
    const off=b.x-paddleX;
    const angle=clamp(off*2/span(s),-1,1);
    b.clean=!s.magnet&&Math.abs(off)<=4;
    boost(b,1.03);
    direction(b,Math.sin(angle),-Math.cos(angle));
    if(s.misses>=3){
      // After two empty volleys with only a few targets left, bank a
      // centered return toward the nearest one. After four misses this
      // works anywhere in the level. Edge shots always stay manual.
      const tiles=s.bricks.filter(tile=>tile.alive);
      if((tiles.length<=3||s.misses>=5)&&tiles.length&&Math.abs(angle)<.62){
        const target=tiles.sort((l,r)=>Math.abs(b.x-l.x)-Math.abs(b.x-r.x))[0];
        direction(b,target.x-b.x,target.y-b.y);
        send(s,'lock',target);
      }
    }
    send(s,'save',b);
  }

  function thread(s,b){
    if(b.dy>=0||b.y>rack(s)+s.radius||b.y<s.y0-s.radius)return;
    let left=-Infinity,right=Infinity;
    for(const item of s.bricks){
      if(!item.alive||!item.solid||Math.abs(b.y-item.y)>item.h/2+s.radius)continue;
      if(item.x+item.w/2<=b.x-s.radius)left=Math.max(left,item.x+item.w/2);
      if(item.x-item.w/2>=b.x+s.radius)right=Math.min(right,item.x-item.w/2);
    }
    if(right-left<=s.bw*2+30.1)b.thread=.25;
  }

  function travel(s,b,dt,from){
    b.since+=dt;
    for(const key of ['warp','charged','thread','back'])b[key]=Math.max(0,b[key]-dt);
    b.wake.unshift({x:b.x,y:b.y});
    if(b.wake.length>17)b.wake.pop();
    if(s.magnet&&b.dy>0&&b.y<s.py-s.radius){
      const dist=Math.max(s.py-s.radius-b.y,4);
      const dx=s.paddle.x-b.x;
      const length=Math.hypot(dx,dist);
      b.dx=dx/length;b.dy=dist/length;
    }
    thread(s,b);
    // Resolve the unspent part of the step after each impact. Distinct
    // shields cannot consume multiple hits from the same resting contact.
    let spent=0;
    for(let count=0;spent<1&&count<8;count++){
      const speedNow=speed(s,b);
      const dx=b.dx*speedNow*dt*(1-spent),dy=b.dy*speedNow*dt*(1-spent);
      let collision;
      function offer(c,kind,target){
        if(!c||c.t<0||c.t>1||collision&&c.t>=collision.t)return;
        collision={...c,kind,target};
      }
      if(dy<0)offer({t:Math.max(0,(s.radius-b.y)/dy),nx:0,ny:1},'top');
      if(dy>0){
        const t=(s.py-s.radius-b.y)/dy;
        if(t>=0&&t<=1){
          const px=from+(s.paddle.x-from)*(spent+t*(1-spent));
          if(Math.abs(b.x+dx*t-px)<span(s)*.5+s.radius*.9){
            offer({t,nx:0,ny:-1},'paddle',px);
          }
        }
        if(s.shield){
          const t=(s.wallY-s.radius-b.y)/dy;
          if(t>=0&&t<=1&&Math.min(b.x+dx*t,width-b.x-dx*t)<=shieldLength(s)+s.radius){
            offer({t,nx:0,ny:-1},'shield');
          }
        }
      }
      // Evaluate the wall at both ends. This also covers a stationary
      // horizontal coordinate swept up by the rounded side wall.
      const a=wall(s,b.y)+s.radius,c=wall(s,b.y+dy)+s.radius;
      for(const sign of [-1,1]){
        const x=sign<0?b.x:width-b.x;
        const toward=sign*dx+c-a;
        if(toward>0&&x-toward<=a){
          offer({t:clamp((x-a)/toward,0,1),nx:-sign,ny:0,depth:Math.max(0,a-x)},'side');
        }
      }
      for(const gate of s.gates){
        const change=gate.x-gate.prev;
        offer(cast(b.x-gate.prev-change*spent,b.y-gate.y,dx-change*(1-spent),dy,
          s.radius,gate.w/2,gate.h/2),'gate',gate);
      }
      if(b.y+dy<=rack(s)+s.radius||b.y<=rack(s)+s.radius){
        for(const tile of s.bricks){
          if(!tile.alive||!tile.solid)continue;
          offer(cast(b.x-tile.x,b.y-tile.y,dx,dy,s.radius,tile.w/2,tile.h/2),'tile',tile);
        }
      }
      if(!collision){b.x+=dx;b.y+=dy;break;}
      const {t,nx,ny,depth=0,kind,target}=collision;
      spent+=t*(1-spent);
      b.x+=t*dx+nx*(.02+depth);b.y+=t*dy+ny*(.02+depth);
      if(kind==='paddle'||kind==='shield'){
        returnBall(s,b,target,kind==='shield');
        continue;
      }
      if(kind==='side'){
        // The side bulges come to rest before the paddle. Put the
        // sphere on the playable side even while a wall grows past it.
        const inset=wall(s,b.y)+s.radius;
        const slope=(wall(s,b.y+1)-wall(s,b.y-1))*.5;
        b.x=nx>0?inset+.02:width-inset-.02;
        direction(b,nx*Math.max(Math.abs(b.dx),Math.abs(slope)+.11),b.dy);
        b.walls|=nx>0?1:2;
        send(s,'bank',b);
        continue;
      }
      if(kind==='top'){
        b.y=s.radius+.02;
        b.walls|=4;
        b.back=.3;
        send(s,'bank',b);
      }
      const dot=b.dx*nx+b.dy*ny;
      direction(b,b.dx-2*dot*nx,b.dy-2*dot*ny);
      if(kind==='tile')hit(s,b,target,Math.abs(dot));
      if(kind==='gate'){
        if(Math.abs(ny)>.6)direction(b,b.dx+.21*(b.x-target.x)/target.w,b.dy);
        gateHit(s,target);
      }
    }
    const inset=wall(s,b.y)+s.radius;
    b.x=clamp(b.x,inset,width-inset);
    b.y=Math.max(b.y,s.radius);
  }

  function tick(s,input={},dt=step){
    if(s.status!=='playing'&&s.status!=='ready')return;
    const from=s.paddle.x;
    if(s.status==='playing')clocks(s,dt);
    const axis=(input.axis||0)*(s.reverse?-1:1);
    if(axis)s.paddle.x+=dt*axis*(860+Math.min(s.level,10)*12+135*s.u);
    else if(Number.isFinite(input.x)){
      const want=s.reverse?width-input.x:input.x;
      const cap=dt*2400;
      s.paddle.x+=clamp(want-from,-cap,cap);
    }
    fit(s);
    if(s.status==='ready'){dock(s);return;}
    const count=s.balls.length;
    for(let i=0;i<count;i++)travel(s,s.balls[i],dt,from);
    s.balls=s.balls.filter(b=>b.y-s.radius<=s.h);
    // The moving gate and its halves are bonuses. Finishing the last
    // visible crystal always clears the rack, even on a multiball drain.
    if(s.bricks.every(b=>!b.alive)){
      s.score+=200;
      s.status='cleared';
      return;
    }
    if(!s.balls.length){
      s.lives--;
      if(s.lives===0){s.status='over';return;}
      s.reason='lost';
      ready(s);
    }
  }
  return {width,step,themes,bonuses,clamp,create,launch,resize,tick,cast,span,wall,
    speed,shieldLength,green,rack,slot};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Neon;
