'use strict';

const TrapArt = (() => {
  // Static prop sheets stay shared as the party crosses stages. A missing
  // texture can never suppress the footprint or the wind-up.
  const atlases = {
    tumbling:[4,2,['Falling crate','Lantern drop','Chandelier','Falling church bell',
      'Runaway wagon','Rolling barrel','Phantom crocodile','Rolling keg']],
    snares:[3,3,['Steam valve','Crane hook','Plank collapse','Net snare','Ghost hands',
      'Tree face bite','Shrieking skull totem','Possessed rug','Fireplace blast']],
    magic:[3,3,['Reflection volley','Mirror beam','Mirror shatter','Slot machine sparks',
      "Dealer's trap table",'Fold trap','Hydraulic press','Tesla coil','Steam jet']],
    stains:[3,3,['Oil slick','Fish spill','Hell fissure','Cold spot','Mirror shards',
      'Coin spray','Fire tongue','Creased ground','Gear grind track']]
  };
  const alias = {
    'Glass slick':'Mirror shards', 'Electrified puddle':'Oil slick',
    'Paper storm':'Creased ground','Paper bindings':'Creased ground'
  };
  const tiles = new Map(), loaded = new Map();
  const depth = .56;

  async function load(name) {
    const [cols,rows,ids] = atlases[name];
    const texture = new Image();
    texture.src = 'assets/art/'+name+'.webp';
    try { await texture.decode(); } catch { return; }
    const w=texture.width/cols, h=texture.height/rows;
    ids.forEach((id,i)=>tiles.set(id,[texture,(i%cols)*w+1,Math.floor(i/cols)*h+1,w-2,h-2]));
  }
  function forLevel(level) {
    const plan = STAGE_HAZARD_PLANS[level.id];
    if (!plan) return;
    const names = Object.keys(atlases).filter(n=>
      plan.some(h=>atlases[n][2].includes(alias[h.label] || h.label)));
    return Promise.all(names.map(n=>{
      if (!loaded.has(n)) loaded.set(n,load(n));
      return loaded.get(n);
    }));
  }
  function paint(label,x,y,size,angle=0,stretch=1) {
    const tile = tiles.get(alias[label] || label);
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    if (tile) ctx.drawImage(...tile,-size/2,-size*stretch/2,size,size*stretch);
    else {
      ctx.fillStyle='#fcd18a';
      ctx.beginPath();
      ctx.ellipse(0,0,.31*size,.31*size*stretch,0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  function shadow(x,y,r) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1,.38);
    const g=ctx.createRadialGradient(0,0,r*.14,0,0,r);
    g.addColorStop(0,'#0a0607d9');
    g.addColorStop(1,'#0c061000');
    ctx.fillStyle=g;
    ctx.fillRect(-r,-r,2*r,2*r);
    ctx.restore();
  }

  // Use the same perspective ellipse for damage and display. Airborne
  // fighters clear puddles, nets, belts and rolling obstacles at the peak.
  function contains(h,p) {
    const r = h.radius || 70;
    if (h.sub==='roller' && p.z>46) return false;
    if ((h.sub==='zone-pool' || h.sub==='grabber' || h.type==='enemy-ground-pool') && p.z>18) return false;
    return Math.hypot(p.x-h.x,(p.y-h.y)/depth) <= r;
  }

  function rim(x,y,r,color,charge=0) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(1,depth);
    const aura=ctx.createRadialGradient(0,0,0,0,0,r);
    aura.addColorStop(0,color+'08');
    aura.addColorStop(.8,color+'28');
    aura.addColorStop(1,color+'a8');
    ctx.fillStyle=aura;
    ctx.strokeStyle=color;
    ctx.lineWidth=1.7+2*charge;
    ctx.beginPath();
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.fill();
    ctx.stroke();
    if(charge>0) {
      ctx.strokeStyle='#fff5c8';
      ctx.lineWidth=3;
      ctx.beginPath();
      ctx.arc(0,0,r+.4,-Math.PI/2,-Math.PI/2+2*Math.PI*charge);
      ctx.stroke();
    }
    ctx.restore();
  }

  function motes(x,y,r,age,color,n=12) {
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let j=0;j<n;j++){
      const pct=(age*.013+j*.385)%1;
      const px=x+r*Math.sin(3.12*j+age*.017)*.82;
      const py=y+Math.sin(j*2.12)*.35*r-pct*r*.8;
      const s=1.6+2*(j%4);
      const dot=ctx.createRadialGradient(px,py,0,px,py,s);
      dot.addColorStop(0,color);
      dot.addColorStop(.3,color+'99');
      dot.addColorStop(1,color+'00');
      ctx.fillStyle=dot;
      ctx.globalAlpha=Math.sin(pct*Math.PI)*.86;
      ctx.fillRect(px-s,py-s,2*s,2*s);
    }
    ctx.restore();
  }

  function pusher(h,x,y) {
    const {w,h:height,color,animAge:t}=h;
    const belt=h.label==='Conveyor belt';
    const sign=Math.sign(h.pushX);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(sign,1);
    ctx.beginPath();
    ctx.roundRect(-w/2,-height/2,w,height,10);
    ctx.clip();
    const wash=ctx.createLinearGradient(0,-height/2,0,height/2);
    if (belt) {
      wash.addColorStop(0,'#222125cc');wash.addColorStop(.5,'#12141fce');wash.addColorStop(1,'#20212ee5');
    } else {
      wash.addColorStop(0,color+'08');wash.addColorStop(.5,color+'47');wash.addColorStop(1,color+'08');
    }
    ctx.fillStyle=wash;
    ctx.fill();
    ctx.lineWidth=2;
    ctx.lineJoin='round';
    if (belt) {
      for (let j=-w/2-32;j<w/2;j+=32) {
        const px=j+(t*1.55)%32;
        const strip=ctx.createLinearGradient(px,0,px+32,0);
        strip.addColorStop(0,'#1c1a1d');
        strip.addColorStop(.08,'#b8ae98');
        strip.addColorStop(.16,'#74767c');
        strip.addColorStop(.94,'#353740');
        strip.addColorStop(1,'#10111a');
        ctx.fillStyle=strip;
        ctx.fillRect(px,-height/2,32,height);
      }
      for (const side of [-1,1]) {
        const py=(height/2-7)*side;
        ctx.fillStyle='#402d18';
        ctx.fillRect(-w/2,py-7,w,14);
        for(let i=-w/2;i<w/2;i+=22) {
          ctx.strokeStyle='#e1aa57';
          ctx.lineWidth=9;
          ctx.beginPath();
          ctx.moveTo(i,py-6);ctx.lineTo(i+7,py+6);ctx.stroke();
        }
      }
    } else {
      for (let j=0;j<18;j++) {
        const px=(t*(2+Math.cos(j))+j*132)%(w+100)-w/2-90;
        const wave=4*Math.sin(j*16+t*.06);
        const py=height*((j+.5)/18-.5);
        ctx.strokeStyle=color+'80';
        ctx.lineWidth=j%5===0 ? 2.6 : 1.4;
        ctx.beginPath();
        ctx.moveTo(px,py);ctx.bezierCurveTo(px+34,py+wave,px+65,py-2*wave,px+103,py);
        ctx.stroke();
      }
    }
    for(let j=0;j<4;j++) {
      const px=(t*1.55+j*w/4)%w-w/2;
      ctx.lineWidth=belt?5:3;
      ctx.strokeStyle=belt?'#ffd77b':'#d6ffff';
      ctx.globalAlpha=.94*(1-Math.pow(px*2/w,4));
      ctx.beginPath();
      ctx.moveTo(px-12,-16);ctx.lineTo(px+8,0);ctx.lineTo(px-12,16);ctx.stroke();
    }
    ctx.restore();
  }

  function draw(h,x,y) {
    const r = h.radius || 70;
    if (x < -h.w-180 || x > canvas.width+h.w+180) return;
    const t=h.animAge || 0;
    const caution=h.phase==='telegraph';
    const active=h.phase==='strike' || h.phase==='holding';
    const pulse=Math.sin(t*.09);
    const charge=caution ? 1-h.timer/h.telegraph : active ? 1 : 0;
    const label=h.label;
    const color=h.color || '#ffd27a';
    ctx.save();
    switch(h.sub) {
      case 'pusher':
        pusher(h,x,y);
        break;
      case 'zone-pool':
      case 'field': {
        const air=label==='Wisp possession' || label==='Ash storm';
        if (h.rest>0) {
          ctx.globalAlpha=.26;
          rim(x,y,r,color,1-h.rest/(h.duration*2+270));
          break;
        }
        if (!air) {
          ctx.globalAlpha=.88;
          paint(label,x,y,2*r,0,depth);
        }
        const edge=h.electric?'#4ee4ff':h.damage?'#f3965f':air?'#a4b9f3':'#f5cf8e';
        ctx.globalAlpha=.65+.13*pulse;
        rim(x,y,r,edge);
        if(air || h.electric || h.damage) motes(x,y,r,t,h.electric?'#a0f9ff':color,air?23:9);
        if (h.electric) {
          ctx.strokeStyle='#c7faff';
          ctx.beginPath();
          for (let j=-6;j<=6;j++){
            const f=Math.sin(j*4+Math.floor(t/5)*72);
            ctx.lineTo(x+j*r/7,y+f*r*.26);
          }
          ctx.stroke();
        }
        break;
      }
      case 'roller': {
        if (h.phase!=='rolling') break;
        const wheel=label==='Rolling barrel' || label==='Rolling keg';
        const a=wheel ? (h.rollAngle||0)*h.dir : .06*Math.sin(t*.4);
        const hop=wheel ? 0 : 4*Math.sin(t*.34);
        shadow(x,y+7,r*1.12);
        ctx.globalAlpha=.57;
        rim(x,y,r,'#ff9b5a');
        ctx.globalAlpha=h.ghostly ? .8 : 1;
        paint(label,x,y-.65*r+hop,wheel?2*r:2.65*r,a);
        if(h.ghostly) motes(x+r,y,r,t,'#69ffe0');
        break;
      }
      case 'faller':
      case 'pulse-trap':
      case 'emitter':
      case 'grabber': {
        const dropping=h.sub==='faller'||label==='Crane hook'||label==='Hydraulic press';
        const trap=h.sub==='grabber';
        const flat=label==='Plank collapse'||label==='Hell fissure'||label==='Fire tongue';
        const size=r*(flat?1.97:dropping?1.75:1.45);
        if(h.sub!=='emitter') {
          ctx.globalAlpha=caution||active?1:trap && h.timer<=0 ? .76 : .35;
          rim(x,y,r,active?'#ff5f36':caution?'#ffac55':'#eed0a1',charge);
        }
        ctx.globalAlpha=1;
        if (dropping) {
          if(caution || active) {
            const height=caution ? 274*(1-charge*charge) : Math.sin(h.timer*.18)*8;
            shadow(x,y,r*(.45+.62*charge));
            if(active)ctx.globalAlpha=clamp(h.timer/10,0,1);
            paint(label,x,y-size*.36-height,size,label==='Crane hook' ? .14*Math.sin(t*.12):0);
          }
        } else if(flat) {
          ctx.globalAlpha=.69+.31*charge;
          paint(label,x,y,size,0,depth);
        } else {
          const stretch=trap&&!active ? .58 : 1;
          shadow(x,y+6,r*.87);
          ctx.globalAlpha=trap&&!active&&h.timer>0 ? .4 : 1;
          paint(label,x,y-size*(trap ? .26 : .37)*stretch+2*pulse,size*(1+.12*charge),
            caution ? .032*Math.sin(t*1.4):0,stretch);
        }
        if (caution || active) motes(x,y,r,t,caution?'#ffdc7c':color,active?20:12);
        break;
      }
    }
    ctx.restore();
  }

  function pool(fx) {
    const {timer,maxTimer,radius:r,color}=fx;
    const x=fx.x-state.cameraX,y=fx.y-state.cameraY;
    const fade=clamp(timer*3/maxTimer,0,1);
    ctx.save();
    ctx.globalAlpha=fade;
    rim(x,y,r,color || '#9bd44a');
    ctx.globalAlpha=.34*fade;
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(x,y,r,r*depth,0,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
    if (fade>.3) motes(x,y,r,timer,color,8);
  }
  return {forLevel,draw,contains,pool};
})();
