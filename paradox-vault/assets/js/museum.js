/* Paradox Vault • orthographic architecture and the collection.
   The projection keeps the same north/east axes as controls and pathfinding.
   Baked into an offscreen texture so gilding and lighting cost nothing per tick. */
(function (PV) {
  'use strict';
  const T = PV.TILE;
  const M = PV.Museum = {};
  const wings = [
    // mural, marble wash, roof light and shade, runner, ambient accent
    ['foyer',  '#216483', '#335871', '#0c1f35', '#983256', '#5eb2db'],
    ['gardens','#17796e', '#2d6a60', '#082b35', '#a0553c', '#48fcac'],
    ['archive','#8a525d', '#774947', '#30142d', '#823050', '#ff9277'],
    ['glass',  '#635488', '#593b89', '#1a1d41', '#464394', '#bd85ff'],
    ['core',   '#5a645e', '#88603f', '#302039', '#8a2932', '#ffb056']
  ];
  const relics = ['crown', 'orb', 'mask', 'blade', 'chalice', 'heart'];
  const images = new Map();
  const depth = M.depth = .88;
  const rise = Math.sqrt(1 - depth * depth) / depth;
  const TAU = 2 * Math.PI;
  const sin = Math.sin, cos = Math.cos;
  const wing = i => wings[Math.floor((i < 10 ? i : 3 + (i - 10) % 7) / 2)];
  M.backdrop = i => 'url("' + new URL('assets/art/' + wing(i)[0] + '.webp',document.baseURI).href + '")';
  M.mural = i => load(wing(i)[0]);
  M.icon = r => relics.indexOf(r.heavy ? 'heart' : r.kind);
  function load(name, dir = 'art') {
    if (!images.has(name)) {
      const im = new Image();
      images.set(name, im);
      if (name === 'marble') im.onload = () => PV.Render.invalidate();
      im.src = 'assets/' + dir + '/' + name + '.webp';
    }
    const im = images.get(name);
    return im.naturalWidth && im.complete ? im : null;
  }
  M.film = key => load(key, 'poses');
  M.prepare = world => {
    M.mural(world.vault.index);
    load('marble');
    load('spoils');
    M.film('fox');
    if (world.sentries.length) M.film('sentinel');
  };
  M.relic = function (g,r,x,y,size) {
    const art = load('spoils'), i = M.icon(r);
    if (i >= 0 && art) {
      const u = art.naturalWidth / 3;
      g.drawImage(art,i%3*u,Math.floor(i/3)*u,u,u,x-size/2,y-size/2,size,size);
    } else {
      g.drawImage(PV.Textures.get('icon.relic.'+r.kind),x-size/2,y-size/2,size,size);
    }
  };
  function gradient(g,x,y,w,h,...stops) {
    const paint = g.createLinearGradient(x,y,x+w,y+h);
    stops.forEach((stop,i) => paint.addColorStop(i/(stops.length-1),stop));
    return paint;
  }
  function specular(g,x,y,w,h) {
    return gradient(g,x,y,w,h,'#8e5226','#d6913f','#ffefa6','#b3672f','#ffdc80','#7b4122');
  }
  function bloom(g,x,y,r,a,b) {
    const grad = g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,a);
    if (b) grad.addColorStop(.48,b);
    grad.addColorStop(1,'#00000000');
    g.fillStyle = grad;
    g.fillRect(x-r,y-r,r*2,r*2);
  }
  // Coordinates entering the model are in world pixels, +Z upwards. R applies
  // depth to the complete composite, including the projected mesh below.
  function path(g,vertices,fill,stroke,width=1) {
    g.beginPath();
    vertices.forEach(([x,y,z=0],i) => {
      if (!i) g.moveTo(x,y-z*rise);
      else g.lineTo(x,y-z*rise);
    });
    if (fill) { g.closePath(); g.fillStyle=fill; g.fill(); }
    if (stroke) { g.strokeStyle=stroke; g.lineWidth=width; g.stroke(); }
  }
  function ring(x,y,z,r,n) {
    return Array.from({length:n}, (_,i) => {
      const t=TAU*(i+.5)/n;
      return [x+cos(t)*r,y+sin(t)*r,z];
    });
  }
  // Revolved lantern and pilaster bases. Faces are sorted behind the top.
  function pedestal(g,x,y,rows,n=12) {
    let prev;
    for (const [z,r,light,dark] of rows) {
      const next=ring(x,y,z,r,n);
      if (prev) {
        const surface=gradient(g,x-r,y,r*2,0,dark,light,dark,light,dark);
        for(let i=0;i<n;i++) {
          const j=(i+1)%n;
          if (next[i][0] < next[j][0]) continue;
          path(g,[prev[i],prev[j],next[j],next[i]],surface,'#0b0d184f',.8);
        }
      }
      path(g,next,gradient(g,x-r,y-z*rise-r,r,r*2,light,dark));
      prev=next;
    }
  }
  function fan(g,x,y,r,tint) {
    g.save();
    g.translate(x,y);
    for(let i=-3;i<=3;i++) {
      const h=r*(1-.085*Math.abs(i));
      g.rotate(i*.335);
      path(g,[[0,0],[-h*.12,-h],[0,-h*1.08],[h*.12,-h]],tint);
      g.rotate(-i*.335);
    }
    g.restore();
  }
  function wall(g,x,y,w,z,palette,glass) {
    const h=T-2;
    const stone=glass?'#4fc5d3':palette[2], shade=glass?'#21576a':palette[3];
    const cap=glass?'#c2fdf6':'#ead28c';
    // The bevel and the face share a footprint with the actual blocker.
    path(g,[[x,y,0],[x+w,y,0],[x+w,y+h,0],[x,y+h,0]],shade);
    const face=y+h;
    const block=(a,b,paint) => path(g,[[x,face,a],[x+w,face,a],[x+w,face,b],[x,face,b]],paint);
    block(0,z,gradient(g,x,face,0,-z*rise,'#090d1b',shade,stone,shade));
    for(let j=x+4;j<x+w-1;j+=8) {
      path(g,[[j,face,3],[j+2,face,3],[j+2,face,z-4],[j,face,z-4]],'#02061265');
      path(g,[[j+2,face,4],[j+3,face,4],[j+3,face,z-4],[j+2,face,z-4]],'#ffefd32b');
    }
    block(2,4,'#e4a556');
    block(z-8,z-3,gradient(g,x,face,0,-z*rise,'#000014','#59381e','#713c23','#ffc970'));
    function rim(b,offset,fill,edge) {
      const l=x+b,r=x+w-b,t=y+b,f=face-b,c=Math.max(1,6-b*.4),k=z+offset;
      const p=[[l+c,t,k],[r-c,t,k],[r,t+c,k],[r,f-c,k],[r-c,f,k],[l+c,f,k],[l,f-c,k],[l,t+c,k]];
      path(g,p,fill,edge);
    }
    const top=y-z*rise;
    rim(0,0,'#080f21','#09111c');
    rim(1,1,gradient(g,x,top,w*.43,h,cap,stone,'#b77836',shade,cap),'#0e1d25');
    rim(4,2,gradient(g,x,top,0,h,shade,stone,shade),'#132233');
    rim(7,3,gradient(g,x,top,0,h,stone,shade,stone),glass?'#9cecfb':'#dcb46e85');
    if (glass) {
      for(let a=x+15;a<x+w-12;a+=16) {
        path(g,[[a-6,top+41],[a+4,top+14],[a+10,top+14],[a,top+41]],'#c5fffa63');
      }
    } else {
      const copper=specular(g,x,top,w,h);
      path(g,[[x+10,top+h/2],[x+w-10,top+h/2]],null,'#daa98057',1);
      for(let j=x+31;j<x+w-12;j+=T) {
        const k=top+h*.5;
        path(g,[[j-13,k],[j,k-7],[j+13,k],[j,k+7]],shade,'#ffdea155');
        path(g,[[j-6,k],[j,k-3],[j+6,k],[j,k+3]],copper);
      }
    }
  }
  function pilaster(g,x,y,h,palette,lit) {
    const [,,stone,shade]=palette;
    const trim=['#ffeda4','#9a5924'];
    pedestal(g,x,y,[[h,26,stone,shade],[h+8,28,...trim],[h+13,25,stone,shade],
      [h+17,20,stone,shade],[h+20,18,...trim],[h+21,15,shade,stone]],8);
    const cy=y-(h+21)*rise;
    if(lit) {
      pedestal(g,x,y,[[h+21,10,...trim],[h+28,11,...trim],
        [h+42,9,'#fffbd6','#ffbf69'],[h+46,6,'#fffce0','#efb25a']],10);
      g.save();g.globalCompositeOperation='lighter';
      bloom(g,x,cy-12,58,'#ffc044ae','#ef8c322f');
      bloom(g,x,cy-13,17,'#fffadb','#ffc2597c');
      g.restore();
    } else {
      fan(g,x,cy+6,13,'#ffd482');
    }
  }

  function floor(g,v,palette) {
    const W=v.w*T, H=v.h*T;
    const grid=(i,j) => i>=0 && i<v.w && j>=0 && j<v.h ? v.grid[j*v.w+i] : null;
    const stone=load('marble');
    g.fillStyle=palette[1];g.fillRect(0,0,W,H);
    if(stone) g.drawImage(stone,0,0,W,H);
    g.fillStyle=palette[1]+'6e';g.fillRect(0,0,W,H);
    for(let j=0;j<v.h;j++)for(let i=0;i<v.w;i++) {
      const tile=grid(i,j), x=i*T, y=j*T;
      if(tile.isVoid) { g.clearRect(x,y,T,T);continue; }
      if(tile.solid)continue;
      const k=tile.kind;
      g.save();
      if (k==='parquet' || k==='grate' || k==='carpet') {
        g.fillStyle=PV.Textures.pattern(g,tile.tex);
        g.fillRect(x,y,T,T);
        g.fillStyle=k==='carpet'?palette[4]+'b3':k==='parquet'?'#ffbe6130':'#77b4d438';
        g.fillRect(x,y,T,T);
      } else if(k==='marbleGold') {
        g.fillStyle='#b573373b';g.fillRect(x,y,T,T);
        path(g,[[x+32,y+1],[x+63,y+32],[x+32,y+63],[x+1,y+32]],'#ebb05c1b','#efd29566');
      } else if (k==='granite') {
        g.fillStyle='#1419384a';g.fillRect(x,y,T,T);
      }
      if (k==='carpet') {
        for(let tx=0;tx<2;tx++) for(let ty=0;ty<2;ty++)
          fan(g,x+16+tx*32,y+19+ty*32,11,'#ffc47832');
      } else {
        g.fillStyle=(i+j)%2?'#ffffff0e':'#11112617';g.fillRect(x,y,T,T);
        g.strokeStyle='#0b132a7d';g.lineWidth=1.6;g.strokeRect(x+.8,y+.8,T-1.6,T-1.6);
        path(g,[[x+2,y+61],[x+2,y+2],[x+61,y+2]],null,'#fff9d538');
      }
      for(let side=0;side<4;side++) {
        const other=grid(i+[0,1,0,-1][side],j+[-1,0,1,0][side]);
        if(!other || (!other.solid&&other.kind===k))continue;
        g.save();g.translate(x+32,y+32);g.rotate(side*Math.PI/2);
        if(other.solid) {
          g.fillStyle=gradient(g,0,-32,0,26,'#06081797','#08092045','#040a1b00');
          g.fillRect(-32,-32,64,26);
        }
        if(k==='carpet'||k==='marbleGold') {
          g.fillStyle='#fed682c0';g.fillRect(-32,-29,64,1.5);
          g.fillStyle='#ffd4678c';g.fillRect(-32,-25,64,1);
        }
        g.restore();
      }
      g.restore();
    }
  }

  function medallion(g,x,y,r) {
    g.save();g.translate(x,y);g.globalAlpha=.6;
    for(let i=0;i<32;i++){
      const h=i%2?r*.75:r*.87;
      path(g,[[0,-.13*r],[-.055*r,-h],[0,-h*1.06],[.055*r,-h]],'#efc18547','#ffdf9f91',1);
      g.rotate(TAU/32);
    }
    for(const s of [1,.97,.81,.65,.59,.3]){
      g.strokeStyle='#ffd185';g.lineWidth=s===.81?2.3:1.1;
      g.beginPath();g.arc(0,0,r*s,0,TAU);g.stroke();
    }
    g.restore();
  }

  M.build = function (world, magnification) {
    M.prepare(world);
    const v=world.vault, palette=wing(v.index);
    const W=v.w*T,H=v.h*T;
    const factor=Math.min(2,Math.max(1,Math.ceil(magnification*2)*.5));
    const buffer=PV.makeCanvas((W+2*T)*factor,(H+2*T)*factor);
    const g=buffer.ctx;
    g.scale(factor,factor);g.translate(T,T);
    g.fillStyle='#050916a6';
    g.shadowColor='#050414';g.shadowBlur=28*factor;
    g.shadowOffsetY=13*factor;g.fillRect(1,3,W-2,H+7);g.shadowColor='transparent';
    g.save();
    g.beginPath();g.rect(0,0,W,H);g.clip();
    floor(g,v,palette);
    for(const item of v.objects)
      if(item.t==='medallion')medallion(g,item.x*T,item.y*T,item.r*T);
    g.fillStyle=gradient(g,0,0,W*.68,H,'#0008204f','#00153a20','#09203a00','#100a2540');
    g.fillRect(0,0,W,H);
    g.globalCompositeOperation='screen';
    for(const lamp of world.lamps){
      const a=Math.round(110*lamp.intensity).toString(16).padStart(2,'0');
      bloom(g,lamp.x*T,lamp.y*T,lamp.radius*T*.77,lamp.color+a);
    }
    for(const sk of world.skylights) {
      // One shaft broken into panes at the transom, softly reflected in marble.
      g.save();g.translate(sk.x*T,sk.y*T);g.transform(1,0,-.32,1,0,0);
      const w=sk.w*T,h=sk.h*T;
      for(let i=0;i<6;i++) {
        g.fillStyle=gradient(g,0,-h*.2,0,h*1.6,'#a1ecff00','#a1ecff24','#bddff400');
        g.fillRect(i*w/6,-h*.2,w/7,h*1.6);
      }
      g.restore();
      bloom(g,(sk.x+sk.w/2)*T,(sk.y+sk.h/2)*T,sk.w*T*.72,palette[5]+'31');
    }
    g.restore();

    // Shadow penumbra follows the opaque geometry, not the scenery.
    const at=(x,y)=>x>=0&&x<v.w&&y>=0&&y<v.h?v.grid[x+y*v.w]:null;
    const solid=(x,y) => at(x,y)?.solid && !at(x,y).isVoid;
    g.fillStyle='#0408194d';
    for(let j=0;j<v.h;j++) for(let i=0;i<v.w;i++) {
      if(!solid(i,j)) continue;
      const x=i*T,y=j*T;
      if(j<v.h-1 && !solid(i,j+1)) {
        path(g,[[x,y+63],[x+64,y+63],[x+55,y+80],[x-9,y+80]],
             gradient(g,x,y+63,0,17,'#02071789','#02071720'));
      }
      if(i>0 && !solid(i-1,j)) {
        path(g,[[x,y],[x,y+64],[x-9,y+80],[x-9,y+16]],'#080a2151');
      }
    }
    for(let j=0;j<v.h;j++) {
      for(let i=0;i<v.w;) {
        if(!solid(i,j)) {i++;continue;}
        let e=i+1;
        while(e<v.w && at(e,j)===at(i,j))e++;
        const glass=at(i,j).kind==='glass';
        const z=j===0?48:j===v.h-1?18:29;
        wall(g,i*T+.5,j*T+1,(e-i)*T-1,z,palette,glass);
        if(!glass) for(let k=i;k<e;k++) {
          const end=k===i||k===e-1;
          const corner=end&&(j===0||j===v.h-1);
          const outer=k===0||k===v.w-1;
          const spaced=outer&&j>1&&j<v.h-2&&j%3===0;
          const tall=j===0&&k%4===0&&k>1&&k<v.w-2;
          const finial=e-i>=3&&end&&j<v.h-1&&j>0;
          if(corner||spaced||tall||finial) {
            pilaster(g,k*T+32,j*T+32,z+4,palette,corner||tall||spaced);
          }
        }
        i=e;
      }
    }
    return {surface:buffer.canvas,x:-T,y:-T,w:W+T*2,h:H+T*2};
  };
})(window.PV);
