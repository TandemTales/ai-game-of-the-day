/* The chart uses the same 720 × 450 coordinates as the keeper's rules. */
(() => {
  'use strict';
  const TL = window.TL = window.TL || {};
  const W = 720, H = 450, TAU = Math.PI * 2;
  const impactFrames = 23;
  const ink = '#243f36', cream = '#ffedbc', brass = '#e9b957';
  const charts = new WeakMap();

  function polygon(ctx, color, points, edge, weight = 1) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) ctx.moveTo(points[i], points[i + 1]);
      else ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke(); }
  }
  function line(ctx, color, points, width = 1, dash = []) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function oval(ctx, x, y, rx, ry, fill, edge, weight = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (edge) { ctx.lineWidth = weight; ctx.strokeStyle = edge; ctx.stroke(); }
  }
  function noise(seed) {
    let n = seed;
    return () => {
      n = (Math.imul(1664525, n) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function rects(rectangles, grow = 0, yOffset = 0) {
    const path = new Path2D();
    for (const r of rectangles) {
      if (r.w + grow * 2 > 0 && r.h + grow * 2 > 0) {
        path.rect(r.x - grow, r.y - grow + yOffset, r.w + grow * 2, r.h + grow * 2);
      }
    }
    return path;
  }
  function wash(ctx, path, color) { ctx.fillStyle = color; ctx.fill(path); }
  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function water(ctx, seed, mill) {
    const tint = ctx.createLinearGradient(0, 0, W * .72, H);
    tint.addColorStop(0, mill ? '#52696f' : '#416c6d');
    tint.addColorStop(.54, mill ? '#426c70' : '#367a78');
    tint.addColorStop(1, mill ? '#2c4a53' : '#235751');
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, H);
    // Thin soundings follow wave trains. Sparse flecks cross the engraved bands.
    for (let i = -5; i < 36; i++) {
      ctx.beginPath();
      for (let x = -10; x <= W + 10; x += 5) {
        const y = i * 15 + 6 * Math.sin(x * .016 + i * .19 + seed) + 2 * Math.sin(x * .048 - i * .33);
        if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 4 ? '#d4f4cd14' : '#d4f4cd28';
      ctx.lineWidth = .9; ctx.stroke();
    }
    const random = noise(seed * 17 + 501);
    for (let i = 0; i < 370; i++) {
      const x = random() * W, y = random() * H, len = 2 + random() * 12;
      line(ctx, i % 8 ? '#e4f8d02e' : '#dff4c976', [x, y + 1, x + len * .35, y, x + len, y + .6]);
    }
  }
  function lighthouse(ctx, x, y, variant) {
    ctx.save(); ctx.translate(x, y);
    const dark = '#334d46', brick = '#b95e43', sun = '#ecdca0';
    // A low hexagonal stone footing, with the west face in shadow.
    oval(ctx, 0, 2, 32, 9, '#153d3d65');
    polygon(ctx, '#708c7a', [-29,-1,-16,-9,15,-9,27,-2,18,5,-15,6], dark);
    polygon(ctx, '#475f53', [-29,-1,-15,4,18,3,27,-2,25,4,13,9,-12,10,-28,4]);
    if (variant === 0 || variant === 2) {
      polygon(ctx, '#a7a78a', [-12,-4,-7,-43,6,-46,13,-3,2,1], dark);
      polygon(ctx, sun, [-7,-43,5,-44,10,-4,-4,-2], dark, .8);
      polygon(ctx, brick, [-10,-26,8,-28,9,-20,-10,-18]);
      polygon(ctx, '#5c4840', [-12,-26,-7,-27,-7,-18,-10,-18]);
      polygon(ctx, dark, [-10,-45,0,-50,10,-46,10,-43,-9,-42]);
      ctx.fillStyle = '#f8d47b'; ctx.fillRect(-6,-55,12,10);
      ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.strokeRect(-6,-55,12,10);
      line(ctx, dark, [0,-54,0,-46], 1.5);
      polygon(ctx, brick, [-11,-55,0,-64,11,-55], dark, 1.5);
      line(ctx, dark, [0,-63,0,-67], 1.5);
      ctx.fillStyle = dark; ctx.fillRect(-1,-12,4,10);
    } else {
      polygon(ctx, '#d7c390', [-22,-20,7,-25,23,-15,22,-2,-6,2,-22,-7], dark, 1.3);
      polygon(ctx, '#a9996a', [7,-25,23,-15,22,-2,7,-10], dark);
      polygon(ctx, brick, [-25,-18,-14,-34,14,-38,8,-23], dark, 1.5);
      polygon(ctx, '#713f33', [14,-38,27,-17,8,-23], dark);
      for (const wx of [-15,-7,1]) {
        line(ctx, '#fbe1a2', [wx,-16,wx,-10], 4);
        line(ctx, dark, [wx,-16,wx,-11], 2);
      }
      ctx.fillStyle = dark; ctx.fillRect(14,-13,4,9);
      line(ctx, dark, [-16,-33,-16,-48], 1.5);
      polygon(ctx, brass, [-16,-47,-6,-45,-16,-42]);
    }
    ctx.restore();
  }
  function pine(ctx,x,y,size) {
    ctx.fillStyle='#574f3d';ctx.fillRect(x-size*.045,y-size*.4,size*.09,size*.4);
    for(let i=0;i<3;i++){
      const h=size*(.62-i*.09), bottom=y-size*(.12+i*.21),w=size*(.33-i*.055);
      polygon(ctx,'#36574c',[x,bottom-h,x+w,bottom-1,x+2,bottom-3,x-2,bottom,x-w,bottom-3]);
      polygon(ctx,'#66846a',[x,bottom-h,x-2,bottom-8,x-w,bottom-3]);
    }
  }
  function harborIsland(ctx,x,y,variant) {
    ctx.save();ctx.translate(x,y);
    // A small rocky village takes its silhouette from the local harbor, leaving
    // the charted fairway unobstructed.
    const coast=[-91,-18,-76,-26,-55,-25,-40,-31,-13,-24,8,-23,24,-14,48,-10,47,-2,34,6,12,7,-4,12,-20,9,-33,14,-63,11,-81,5,-92,5];
    ctx.save();ctx.translate(-1,6);polygon(ctx,'#c6d4b373',coast);ctx.restore();
    ctx.save();ctx.translate(0,4);polygon(ctx,'#354b41',coast,'#354b41',3);ctx.restore();
    polygon(ctx,'#879575',coast,'#495a49',1.6);
    polygon(ctx,'#a3ac7c',[-87,-18,-54,-22,-37,-28,-11,-22,8,-20,29,-10,13,-7,-24,-6,-51,1,-87,-2]);
    for(let i=0;i<22;i++){
      const xx=-85+i*5.8, yy=8+4*Math.sin(i*.61);
      line(ctx,'#c4c3a2',[xx,yy-3,xx-2,yy+1],1.2);
    }
    for(const [px,py,s] of [[-68,-12,26],[-58,-15,32],[-49,-14,36],[-39,-12,28],[-77,-8,18],[-31,-11,22]]) pine(ctx,px,py,s);
    const cottage = (xx,yy) => {
      ctx.save();ctx.translate(xx,yy);
      polygon(ctx,'#d9c79b',[-11,-8,4,-10,10,-5,10,2,-3,4,-11,0],'#54604c');
      polygon(ctx,'#b16e50',[-13,-8,-6,-16,7,-17,4,-9,-2,-6],ink);
      polygon(ctx,'#834e3d',[7,-17,13,-6,4,-8],ink);
      for (let wx=-7;wx<5;wx+=5) line(ctx,ink,[wx,-5,wx,-2],2);
      ctx.restore();
    };
    cottage(-31,-3);cottage(-54,3);
    // Timber pier, piles, handrails, and a pair of little tied fishing skiffs.
    polygon(ctx,'#c6a075',[17,3,49,-2,54,0,22,6],ink,1.2);
    for(const xx of [24,36,47]) line(ctx,'#4c5243',[xx,4-(xx-24)*.15,xx,10-(xx-24)*.15],2);
    for(const [xx,yy] of [[30,12],[44,10]]) {
      polygon(ctx,'#753e32',[xx-6,yy,xx+4,yy-2,xx+8,yy-1,xx+4,yy+2,xx-4,yy+3]);
      line(ctx,'#ecc995',[xx-4,yy,xx+4,yy-1]);
    }
    ctx.restore();lighthouse(ctx,x+3,y-3,variant);
  }
  function ferry(ctx, x, y, direction) {
    ctx.save(); ctx.translate(x, y); ctx.scale(direction, 1); ctx.rotate(-.09);
    line(ctx, '#e0e7bc86', [-71,4,-52,6,-37,5], 2);
    line(ctx, '#e0e7bc80', [-49,-1,-40,1,-30,0], 1.5);
    oval(ctx, 0, 4, 37, 9, '#204b47a6');
    polygon(ctx, '#233e3c', [-34,-2,-21,3,20,2,35,-3,28,5,16,8,-23,8,-33,4]);
    polygon(ctx, '#d9c486', [-34,-3,-20,-9,17,-10,36,-4,21,2,-20,3], '#233e3c', 1.2);
    polygon(ctx, '#ac503a', [-17,-10,-9,-15,15,-14,24,-8,20,-4,-16,-3], '#32483d');
    polygon(ctx, '#f0dfac', [-18,-9,8,-11,19,-7,17,-3,-16,-2], '#374942');
    for (let i = -13; i <= 11; i += 6) {
      ctx.fillStyle = '#4b7370'; ctx.fillRect(i,-8,3.6,3);
    }
    polygon(ctx, '#eee4ba', [-18,-10,-9,-16,14,-16,20,-11,10,-9]);
    polygon(ctx, '#ad523a', [-4,-16,-4,-23,1,-24,3,-16], '#34493d');
    line(ctx, '#293e35', [11,-15,11,-27], 1.2);
    polygon(ctx, '#e4b24e', [11,-26,20,-24,11,-22]);
    ctx.restore();
  }

  function reeds(ctx,x,y,scale,seed) {
    const random=noise(seed);
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    for(let i=0;i<12;i++) {
      const root=(random()-.5)*23, height=7+random()*21, bend=2+random()*8;
      const stem=i%3 ? '#58684e' : '#b7aa73';
      polygon(ctx,stem,[root-1.6,0,root+1,-height*.6,root+bend,-height,root+2.6,-height*.42,root+1,0]);
      if(i%4===0) line(ctx,'#794f45',[root+bend-1,-height+3,root+bend+1,-height-2],2.5);
    }
    ctx.restore();
  }

  function wader(ctx,x,y,scale,direction) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale*direction,scale);
    oval(ctx,1,1,14,2,'#2a45554f');
    line(ctx,'#4c4548',[-4,-12,-5,-5,-7,0,-3,0],1.7);
    line(ctx,'#63504a',[1,-12,3,-8,1,-1,6,-1],1.6);
    // The tucked neck runs behind the folded wing, ending in a long ochre bill.
    line(ctx,'#576971',[3,-12,10,-16,8,-24,13,-30,17,-30],4.8);
    line(ctx,'#ede6cd',[3,-13,8,-16,6.6,-24,12,-30,17,-30],3.1);
    polygon(ctx,'#f6ecd2',[-14,-12,-7,-18,0,-19,7,-16,4,-11,-4,-9], '#687675',1);
    polygon(ctx,'#bec9bc',[-14,-12,-7,-16,1,-17,-3,-13,-9,-11]);
    polygon(ctx,'#ac794e',[16,-31.5,27,-30,16,-28.7]);
    oval(ctx,15,-30.6,.85,.85,'#393b40');
    ctx.restore();
  }

  function flatsBank(ctx,hole) {
    const random=noise(hole.id*1887);
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#c9969b'); sky.addColorStop(.085,'#f4ceab');
    sky.addColorStop(.12,'#aeb2ad'); sky.addColorStop(.28,'#789ba3');
    sky.addColorStop(.7,'#4f828d'); sky.addColorStop(1,'#396674');
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const sunX=[537,163,487,244][hole.id-13];
    oval(ctx,sunX,34,13,13,'#ffe2ae');
    const shore=[];
    for(let x=-8;x<=W+8;x+=8) {
      const y=43+4*Math.sin(x*.013+hole.id)+3*Math.sin(x*.037)+2*random();
      shore.push(x,y);
    }
    polygon(ctx,'#878c88',[-8,55,...shore,W+8,55]);
    for (let i=0;i<360;i++) {
      const y=52+random()*H, x=random()*W;
      const glint=Math.abs(x-sunX-Math.sin(y*.08)*8)<(y*.23+18)*random();
      const len=3+random()*(glint?42:15);
      line(ctx,glint?'#f9d99d80':'#c2dbd332',[x,y,x+len*.45,y-.8,x+len,y],glint?1.5:1);
    }
    // Tidal channels cut through the copper sedges on the margins of the chart.
    for (const [bankY,depth,direction] of [[53,14,1],[H-3,28,-1]]) {
      const edge=[];
      for(let x=-10;x<W+12;x+=9) {
        const p=x*.018+hole.id, y=bankY+direction*(depth*.48*Math.sin(p)+4*Math.sin(p*3.1));
        edge.push(x,y);
      }
      const back=direction===1?46:H+2;
      line(ctx,'#d2c4a361',edge,direction===1?4:10);
      polygon(ctx,direction===1?'#777b68':'#7c755b',[-10,back,...edge,W+12,back]);
      for(let i=0;i<edge.length;i+=2) {
        const x=edge[i],y=edge[i+1];
        if(random()>.48) reeds(ctx,x,y,direction===1?.21+random()*.23:.65+random()*.75,Math.floor(random()*10000));
      }
    }
    const blindX=hole.id%2?109:602;
    ctx.save();ctx.translate(blindX,64);
    for(const x of [-17,-2,14]) line(ctx,'#574e49',[x,-10,x,4],2);
    polygon(ctx,'#af9578',[-20,-23,6,-26,19,-21,18,-9,-7,-6,-20,-11],'#5e5c54');
    polygon(ctx,'#726c60',[6,-26,19,-21,18,-9,6,-14]);
    polygon(ctx,'#665a54',[-23,-22,-12,-32,10,-33,21,-21,7,-24,-8,-20],'#595354');
    line(ctx,'#3f4746',[-16,-17,-2,-16,4,-17],3.3);
    line(ctx,'#cfbe9a',[-17,-14,-2,-13,4,-14],1.6);
    for (const x of [-26,-36,-46]) line(ctx,'#665d50',[x,-6+(x+26)*.09,x,2],1.3);
    line(ctx,'#b7a781',[-48,-6,-20,-10],2.8);
    ctx.restore();
    const nearX=hole.id%2?74:652;
    wader(ctx,nearX,H-10,.95,hole.id%2?1:-1);
    wader(ctx,nearX+17,H-13,.53,hole.id%2?1:-1);
    ferry(ctx,hole.id%2?601:124,H-27,hole.id%2?1:-1);
    for(let i=0;i<5;i++) {
      const x=319+i*13,y=23-7*Math.sin(i*.81+hole.id);
      line(ctx,'#625d62',[x-5,y-2,x-2,y-2,x,y,x+2,y-3,x+5,y-4],1.4);
    }
  }
  function harbor(ctx, hole) {
    const blocked = hole.land.concat(hole.deck || [], hole.sandbar || []);
    const safe = r => blocked.every(b => !overlap(r,b));
    const marks = [[86,76],[W-82,79],[72,H-25],[W-72,H-20]];
    const landmark = marks.find(([x,y]) => safe({x:x-34,y:y-68,w:68,h:80}));
    if (landmark) {
      const [x,y]=landmark;
      if(safe({x:x-93,y:y-70,w:152,h:90})) harborIsland(ctx,x,y,(hole.id-1)%4);
      else lighthouse(ctx,x,y,(hole.id-1)%4);
      blocked.push({x:landmark[0]-34,y:landmark[1]-68,w:68,h:80});
    }
    const berths = [[557,H-23],[135,H-26],[W-85,48],[110,45]];
    const berth = berths.find(([x,y]) => safe({x:x-70,y:y-27,w:140,h:40}));
    if (berth) ferry(ctx, ...berth, hole.id % 2 ? 1 : -1);
    for (let i = 0; i < 3; i++) {
      const x = 155 + i * 14, y = 36 + Math.sin(i * 1.7) * 8;
      if (safe({x:x-6,y:y-3,w:12,h:5})) line(ctx, '#ebead3bd', [x-5,y-2,x-2,y-2,x,y,x+2,y-2,x+5,y-3], 1.5);
    }
  }

  function appleTree(ctx, x, y, scale, seed) {
    const random = noise(seed);
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    oval(ctx, 4, 1, 14, 4, '#454b383e');
    polygon(ctx, '#674c36', [-3,0,-1,-11,-7,-16,-5,-18,1,-13,6,-20,8,-18,3,-10,3,0]);
    line(ctx, '#b18355', [-1,-1,0,-9,-4,-14], 1.3);
    // Pruned apple trees have a broad open crown and heavy, low fruiting limbs.
    for (const [cx,cy,r] of [[-7,-15,8],[8,-16,8],[1,-23,9],[-6,-21,5]]) {
      oval(ctx, cx,cy,r+1,r*.84, '#4a573a');
      oval(ctx, cx-1,cy-2,r,r*.74, '#829240');
      oval(ctx, cx-3,cy-3,r*.62,r*.48, '#a6a74a');
    }
    for (let i=0;i<12;i++) {
      const xx = -11+random()*22, yy = -24+random()*12;
      oval(ctx,xx,yy,1.7,2.1,'#8b4431');
      oval(ctx,xx-.4,yy-.7,1.3,1.3,i%3?'#d9703e':'#f5ad54');
    }
    ctx.restore();
  }

  function ciderHouse(ctx, x, y) {
    ctx.save(); ctx.translate(x,y);
    oval(ctx,4,1,46,9,'#45503b48');
    polygon(ctx,'#cfac77',[-34,-24,8,-31,34,-17,34,0,-6,7,-34,-4],ink,1.6);
    polygon(ctx,'#e8c58c',[-34,-24,-17,-42,9,-28,9,3,-6,7,-34,-4],ink,1.5);
    polygon(ctx,'#9b4934',[-38,-22,-17,-48,25,-51,41,-25,7,-19,-17,-42],ink,1.7);
    polygon(ctx,'#c66541',[-17,-48,24,-52,42,-27,8,-20],ink,1.5);
    for(let i=0;i<5;i++) line(ctx,'#dd8a58',[-12+i*7,-45-i,6+i*7,-24-i],1.1);
    polygon(ctx,'#51483b',[-24,-16,-12,-19,-12,3,-24,0]);
    for(const xx of [-5,2,16,25]) {
      const yy = xx<8 ? -15+(xx+5)*.3 : -16-(xx-16)*.15;
      line(ctx,'#f1daa0',[xx,yy,xx,yy+6],4);
      line(ctx,'#566759',[xx,yy,xx,yy+5],2.4);
    }
    line(ctx,'#604a39',[-29,-5,-29,-18,-19,-20],1.4);
    polygon(ctx,'#67503b',[16,-47,16,-62,21,-63,22,-48],ink);
    line(ctx,'#f2c88a',[15,-62,22,-64],2);
    ctx.restore();
  }

  function orchardLanding(ctx,hole) {
    // Near bank, seen from the ferry. The farther edge is the only playable shore.
    const east = hole.id%2===0;
    ctx.save(); ctx.translate(east ? W-225 : 0,H-71);
    const coastline = [-10,10,19,1,48,-2,73,3,96,-2,122,0,136,5,149,7,151,14,175,15,176,22,191,23,191,28,208,28,210,36,229,40,240,57,248,75,-10,75];
    if(east) { ctx.translate(225,0); ctx.scale(-1,1); }
    ctx.save(); ctx.translate(0,-4); polygon(ctx,'#ced7b875',coastline); ctx.restore();
    polygon(ctx,'#64755e',coastline, '#3e6157',2);
    ctx.save(); ctx.translate(0,5); polygon(ctx,'#bda46d',coastline,'#d5be87',2); ctx.restore();
    for(let row=0;row<3;row++) {
      const yy=19+row*16;
      const edge=[-6,yy+2,62,yy-6,103,yy-4,124,yy+3,142,yy+5,155,yy+12,228,yy+25];
      line(ctx,'#786d50',edge,5.5); line(ctx,'#d7bf87',edge,2.1);
      for(let i=0;i<8;i++) {
        const x=3+i*19+row*3;
        const y=yy + (x<97 ? -5+Math.abs(x-64)*.085 : (x-97)*.24-3);
        line(ctx,'#8a815f',[x,y,x-1,y+3],1.1);
      }
    }
    for(const [x,y,s] of [[-5,16,1.05],[28,18,.93],[68,14,.98],[106,17,.94],[142,24,.84],
                           [2,50,1.47],[45,46,1.32],[92,46,1.31],[132,56,1.22],[171,63,1.07],
                           [12,82,1.65],[72,80,1.5],[121,83,1.42]]) {
      if(hole.barge && x>104 && y<45) continue;
      appleTree(ctx,x,y,s,37*x+y+hole.id*91);
    }
    if(hole.barge) {
      // Dockside shear legs and sling alongside the lighter's fruit crates.
      const x=150,y=14;
      polygon(ctx,'#b99364',[x-30,y+3,x+6,y-4,x+21,y+4,x-18,y+12],ink,1.2);
      for(const dx of [-16,13]) line(ctx,'#5b5141',[x+dx,y+5,x-7,y-35],4.2);
      line(ctx,'#d4a96a',[x-15,y+4,x-7,y-33,x+21,y-26],2);
      line(ctx,'#545343',[x-7,y-35,x+23,y-27,x+23,y-9],1.7);
      polygon(ctx,'#ba8750',[x+16,y-8,x+30,y-9,x+28,y-1,x+18,y],ink,1.2);
      for(const dx of [-14,-1,10]) fruitCargo(ctx,x+dx,y+6-dx*.17);
    }
    ctx.restore();
  }

  function orchardBank(ctx, hole) {
    const phase = (hole.id-5)*.9;
    // Dry-stone banks and fruit rows beyond the canal frame the playable island.
    const edge = x => 37+14*Math.cos(x*.009+phase)+10*Math.sin(x*.021-phase);
    for(const [offset,color] of [[17,'#b5d4ba70'],[12,'#384f46'],[9,'#8d8f6c'],[3,'#e0c08a'],[0,'#a2a065']]) {
      const points = [-5,-2];
      for(let x=-5;x<=W+10;x+=9) points.push(x,edge(x)+offset);
      points.push(W+10,-2);
      polygon(ctx,color,points);
    }
    for(let x=0;x<W;x+=11) {
      const y=edge(x);
      line(ctx,'#566b586d',[x,y+5,x+2,y+10],1.2);
      if(x%3) line(ctx,'#edd5a0',[x+1,y+4,x+8,edge(x+8)+4],1.3);
    }
    const cottageX = [558,145,603,152][hole.id-5] || 150;
    for(let row=0;row<2;row++) for(let i=0;i<23;i++) {
      const x = -20+i*36+row*17;
      if(Math.abs(x-cottageX)<49) continue;
      const y=edge(x)-18+row*13;
      appleTree(ctx,x,y,row ? .74 : .55, 841+i*71+row*30+hole.id);
    }
    ctx.save(); ctx.translate(cottageX,edge(cottageX)+1); ctx.scale(.73,.73);
    ciderHouse(ctx,0,0); ctx.restore();
    const quayX = cottageX+11, quayY = edge(cottageX)+12;
    polygon(ctx,'#bc9660',[quayX,quayY-6,quayX+8,quayY-7,quayX+25,quayY+8,quayX+15,quayY+10],ink,1.4);
    for(let i=0;i<4;i++) line(ctx,'#735d46',[quayX+3+i*3,quayY-3+i*3,quayX+10+i*3,quayY-5+i*3],1);
    orchardLanding(ctx,hole);
    ferry(ctx, hole.id%2 ? 559 : 150, H-24, hole.id%2 ? 1 : -1);
  }
  function millhouse(ctx, x, y, scale) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    const soot = '#383d3b', brick = '#ae6b50', slate = '#57616a';
    // A brick tide mill: sawtooth rooflights, tall arched windows and a belt house.
    polygon(ctx,'#91867a',[-88,2,-63,-6,50,-8,88,-1,72,8,-63,11],soot,1.3);
    polygon(ctx,'#85513e',[41,-8,39,-56,47,-56,51,-8],soot,1.6);
    polygon(ctx,'#bb7b55',[39,-56,43,-56,45,-9,41,-8]);
    for(const yy of [-54,-49,-28]) line(ctx,'#d59868',[39,yy,47,yy-1],2);
    polygon(ctx,'#373d40',[36,-58,49,-59,49,-54,37,-53],soot);
    const bays=4;
    polygon(ctx,brick,[-67,-24,28,-30,46,-17,46,-2,-47,6,-67,-1],soot,1.6);
    polygon(ctx,'#815240',[28,-30,46,-17,46,-2,29,-9],soot,1.3);
    for(let i=0;i<bays;i++) {
      const ox=-68+i*24, oy=-24-i*1.55;
      polygon(ctx,slate,[ox,oy,ox+8,oy-12,ox+29,oy-13,ox+24,oy-2],soot,1.6);
      polygon(ctx,'#b3c4b6',[ox+8,oy-12,ox+9,oy-2,ox+1,oy],soot,1.1);
      line(ctx,'#a5a79b',[ox+9,oy-11,ox+27,oy-12],1.2);
    }
    for(let i=0;i<8;i++) {
      const xx=-62+i*11.5, yy=-15-i*.7;
      ctx.fillStyle='#d8ae7c';ctx.fillRect(xx-1,yy-2,7,13);
      ctx.fillStyle='#415252';ctx.fillRect(xx,yy,5,10);
      line(ctx,'#ddbc88',[xx+2.5,yy,xx+2.5,yy+10],.8);
      line(ctx,'#d6ac7b',[xx,yy+4,xx+5,yy+4],1);
    }
    polygon(ctx,'#e2bb8b',[46,-18,58,-26,78,-19,78,-4,55,0,46,-3],soot,1.5);
    polygon(ctx,'#93553f',[42,-16,56,-31,75,-32,83,-20,60,-16,55,-23],soot,1.5);
    ctx.fillStyle=soot;ctx.fillRect(61,-14,9,10);
    // The little external drive wheel identifies the building seen from all four greens.
    oval(ctx,-45,1,13,12,'#724b34',soot,2);
    oval(ctx,-45,1,9,8,'#344643','#c99561',1.7);
    for(let i=0;i<8;i++) {
      const angle=i*TAU/8;
      line(ctx,'#d6a36d',[-45,1,-45+11*Math.cos(angle),1+10*Math.sin(angle)],1.9);
    }
    oval(ctx,-45,1,3,2.5,'#e3c389',soot,1);
    ctx.restore();
  }

  function millBank(ctx,hole) {
    const phase=(hole.id-9)*.8;
    const bank = x => 46 + 6*Math.sin(x/95+phase) + 3*Math.cos(x/28);
    const distant=[];
    for(let x=-4;x<=W+12;x+=8) distant.push(x,bank(x));
    polygon(ctx,'#385557',[-4,-2,...distant,W+12,-2]);
    const quay=[-10,0,...distant,W+10,0];
    ctx.save();ctx.translate(0,7);polygon(ctx,'#9daead',quay);ctx.restore();
    ctx.save();ctx.translate(0,4);polygon(ctx,'#4c5051',quay);ctx.restore();
    polygon(ctx,'#a28e70',quay);
    const ridge=[-5,0];
    for(let x=-5;x<=W+12;x+=9) ridge.push(x,bank(x)-28+Math.sin(x*.038)*3);
    ridge.push(W+12,0);
    polygon(ctx,'#65776c',ridge);
    for(let x=-9;x<W+24;x+=19) pine(ctx,x,bank(x)-23,19+8*Math.sin(x+phase));
    for(let x=8;x<W+24;x+=33) pine(ctx,x,bank(x)-18,20+9*Math.sin(x+phase));
    const random=noise(119+hole.id);
    for(let i=0;i<320;i++) {
      const x=random()*W,y=bank(x)-random()*19;
      line(ctx,i%3 ? '#685d4d52' : '#d3bf8c78',[x,y,x+2+random()*3,y-.3],.75);
    }
    for(let x=0;x<W;x+=26) {
      const yy=bank(x);
      line(ctx,'#6d685c',[x,yy-2,x,yy+3],1.7);
      line(ctx,'#dcc3a0',[x+3,yy-1,x+23,bank(x+23)-1],1.6);
    }
    // A riveted headrace pipe runs between the works and a brick pump station.
    for(let x=6;x<W;x+=47) {
      const yy=bank(x)-15;
      line(ctx,'#585549',[x,yy+11,x,yy-4,x+7,yy-4,x+9,yy+10],2.2);
    }
    const pipe=[];
    for(let x=-4;x<=W+15;x+=12) pipe.push(x,bank(x)-17);
    line(ctx,'#494b48',pipe,6);line(ctx,'#af9a72',pipe,2.7);
    const millX=[146,546,167,356][hole.id-9];
    millhouse(ctx,millX,bank(millX)-2,.94);
    if(hole.hoist) {
      // The feeder mill occupies the opposite bank from the isolated hoist pier.
      polygon(ctx,'#4a5654',[-8,204,35,190,71,193,99,184,158,192,194,202,217,221,197,231,142,235,88,228,29,234,-8,229],ink,2);
      polygon(ctx,'#a19474',[-8,201,35,187,71,190,99,181,158,189,194,199,217,215,196,223,143,227,87,221,29,227,-8,223]);
      for(let x=6;x<=194;x+=13) line(ctx,'#c1b297',[x,225-5*Math.sin(x*.05),x-2,229-5*Math.sin(x*.05)],1.6);
      millhouse(ctx,101,207,1.13);
      for(const yy of [239,246]) line(ctx,'#b6c7b265',[18,yy,64,yy-3,101,yy-2,137,yy+1,192,yy-3],1.1);
    }
    // Cargo crane on the near wharf, seen from the ferry opposite the mill.
    const nearX=millX<W/2 ? W-100 : 100;
    ctx.save();ctx.translate(nearX,H-16);
    polygon(ctx,'#565957',[-100,13,-59,-10,28,-16,101,9,105,25,-104,25],'#304748',2.4);
    polygon(ctx,'#a08a69',[-100,12,-55,-15,25,-21,103,7,52,12,-61,18],'#52564e',1.8);
    for(let i=0;i<12;i++){
      const xx=-77+i*14,yy=xx<35?13-xx*.044:11-(xx-35)*.09;
      line(ctx,'#454b49',[xx,yy+5,xx,yy+12],3.5);
      line(ctx,'#ceb38c',[xx-1,yy+4,xx-1,yy+6],2.8);
    }
    for(let i=0;i<5;i++) {
      const xx=-54+i*2, yy=1-i*2;
      polygon(ctx,'#8f6746',[xx-7,yy,xx+15,yy-5,xx+24,yy-3,xx,yy+3],ink,.8);
      line(ctx,'#d4ad77',[xx-5,yy,xx+15,yy-4],1);
    }
    polygon(ctx,'#be9b70',[-42,-2,-8,-9,15,-4,-19,5],ink,1.1);
    line(ctx,'#584e43',[-28,0,-20,-37,18,-45,16,-24],3.8);
    line(ctx,'#c28d5f',[-27,0,-20,-35,18,-45,-17,-26,-27,0],2);
    line(ctx,'#ddbc89',[18,-44,18,-24],1.3);
    polygon(ctx,'#86583f',[10,-24,23,-27,29,-24,29,-17,16,-13,10,-16],ink,1.4);
    for(let i=0;i<4;i++) {
      const xx=27+i*10, yy=-1+i*.6;
      oval(ctx,xx,yy,6,3.2,'#8a684b',ink,1.3);
      oval(ctx,xx,yy-.7,3.5,1.3,null,'#d6b27e',1.2);
    }
    ctx.restore();
    ferry(ctx,millX<W/2 ? 120 : 600,H-21,millX<W/2 ? -1 : 1);
  }

  function shoreEdges(land) {
    const xs=[...new Set(land.flatMap(r=>[r.x,r.x+r.w]))].sort((a,b)=>a-b);
    const ys=[...new Set(land.flatMap(r=>[r.y,r.y+r.h]))].sort((a,b)=>a-b);
    const inside=(x,y)=>land.some(r=>x>r.x&&x<r.x+r.w&&y>r.y&&y<r.y+r.h);
    const edges=[];
    for(const y of ys) for(let i=1;i<xs.length;i++){
      const x=xs[i-1],w=xs[i]-x;
      const a=inside(x+w/2,y-1),b=inside(x+w/2,y+1);
      if(a!==b) edges.push({x,y,len:w,vx:1,vy:0,nx:0,ny:a?1:-1});
    }
    for(const x of xs) for(let i=1;i<ys.length;i++){
      const y=ys[i-1],h=ys[i]-y;
      const a=inside(x-1,y+h/2),b=inside(x+1,y+h/2);
      if(a!==b) edges.push({x,y,len:h,vx:0,vy:1,nx:a?1:-1,ny:0});
    }
    return edges;
  }
  function coastalShelf(ctx,edges,seed) {
    const random=noise(seed+427);
    for(const e of edges){
      const at=(d,n)=>[e.x+e.vx*d+e.nx*n,e.y+e.vy*d+e.ny*n];
      const facing=e.ny===1||e.nx===1;
      const len=e.len,pts=[],surf=[];
      for(let i=0;i<=len;i+=3){
        const face=at(i,7+(2+3*random())*Math.sin(i*.16)+random()*2);
        pts.push(...face);
        surf.push(...at(i,13+Math.sin(i*.15)*2+Math.sin(i*.47)*1.2));
      }
      if(pts.length>2) {
        polygon(ctx,facing?'#5c7261':'#9fa579',[...at(0,0),...pts,...at(len,0)]);
        line(ctx,'#d1d5a694',surf,.9);
      }
      for(let i=0;i<len;i+=7+random()*8){
        const n=2+random()*4;
        line(ctx,facing?'#bdba8a':'#c5c294',[...at(i,n),...at(i+3,n-2)],1.4);
        if(random()<.15){
          const [x,y]=at(i,13+random()*4);
          polygon(ctx,'#687e6f',[x-4,y,x-1,y-2,x+3,y-1,x+5,y+1,x+1,y+2],null);
          line(ctx,'#d5d4ab',[x-4,y,x-1,y-2,x+2,y-1],.8);
        }
      }
    }
  }
  function fairway(ctx, hole) {
    const land = hole.land, all = rects(land);
    const edges=shoreEdges(land);coastalShelf(ctx,edges,hole.id);
    if(hole.island==='Orchard Steps') terraceWalls(ctx,edges,hole);
    for (const [grow,offset,color] of [[2,4,'#405d4f'],[0,3,'#819172'],[0,1,'#c2b97d']]) {
      wash(ctx, rects(land,grow,offset), color);
    }
    const grass = ctx.createLinearGradient(0,50,0,H);
    if (hole.island === 'Orchard Steps') {
      grass.addColorStop(0,'#c3ae6f'); grass.addColorStop(.54,'#bec17c'); grass.addColorStop(1,'#aab36a');
    } else if(hole.island === 'Tinwhistle Mill') {
      grass.addColorStop(0,'#a4ae8b'); grass.addColorStop(.54,'#b4c190'); grass.addColorStop(1,'#8d9e78');
    } else if(hole.island === 'Glassbird Flats') {
      grass.addColorStop(0,'#c1bc8a'); grass.addColorStop(.52,'#b8c69b'); grass.addColorStop(1,'#94ab8b');
    } else if(hole.island === 'Homecoming Narrows') {
      grass.addColorStop(0,'#c9b089'); grass.addColorStop(.55,'#b3b887'); grass.addColorStop(1,'#929e78');
    } else {
      grass.addColorStop(0,'#9da95d'); grass.addColorStop(.54,'#a9ba66'); grass.addColorStop(1,'#8fa359');
    }
    wash(ctx, all, grass);
    ctx.save(); ctx.clip(all);
    for (let x = -H; x < W+H; x += 33) {
      ctx.beginPath();ctx.moveTo(x,0);
      ctx.bezierCurveTo(x+48,135,x-151,271,x-132,H);
      ctx.lineTo(x-116,H);ctx.bezierCurveTo(x-133,271,x+66,135,x+16,0);
      ctx.closePath();ctx.fillStyle='#f5e69a26';ctx.fill();
    }
    const random = noise(hole.id * 724 + 13);
    for (let i = 0; i < 1600; i++) {
      const x = random()*W, y = random()*H, long = 1 + random()*2.6;
      line(ctx,i%4 ? '#63784436':'#eee7a445',[x,y,x+long,y-.7],.9);
    }
    const green = ctx.createRadialGradient(hole.cup.x,hole.cup.y,4,hole.cup.x,hole.cup.y,69);
    green.addColorStop(0,'#a4bf80'); green.addColorStop(.73,'#a1b976'); green.addColorStop(1,'#b6c57700');
    oval(ctx,hole.cup.x,hole.cup.y,73,59,green);
    ctx.save();ctx.translate(hole.cup.x,hole.cup.y);ctx.rotate(-.19);
    oval(ctx,0,0,51,29,null,'#71895585',.8);
    oval(ctx,0,0,47,26,null,'#d2d78c9c',.85);
    ctx.restore();
    for(const e of edges) {
      for(let d=2;d<e.len;d+=2+random()*4){
        const x=e.x+d*e.vx-e.nx*(1+random()*3),y=e.y+d*e.vy-e.ny*(1+random()*3);
        line(ctx,random()>.5?'#727f4f':'#d8c880',[x,y,x+1.1,y-1.8],1);
      }
    }
    for (let i=0;i<land.length;i++) {
      const r=land[i];
      if(r.kind==='turf')continue;
      ctx.save();
      // Later rectangles own an overlap, including turf that reclaims a dune.
      for(const cover of land.slice(i+1)) {
        if(!overlap(r,cover))continue;
        const exposed=new Path2D();
        exposed.rect(0,0,W,H);exposed.rect(cover.x,cover.y,cover.w,cover.h);
        ctx.clip(exposed,'evenodd');
      }
      if (r.kind === 'sand') sandy(ctx,r);
      if (r.kind === 'quay') stone(ctx,r);
      ctx.restore();
    }
    if (hole.slope) duneFace(ctx,hole.slope);
    ctx.restore();
  }

  const duneArrows=[[-.20,-.28],[.13,.24]];
  function duneFace(ctx,slope) {
    const {x,y,w,h,dx,dy} = slope;
    ctx.save(); ctx.clip(rects([slope]));
    ctx.translate(x+w/2,y+h/2);
    ctx.rotate(Math.atan2(dy,dx));
    // Light catches the western shoulder, then grazes progressively wider folds.
    // Translucent relief keeps the sand-to-grass boundary visible under the grade.
    const light=ctx.createLinearGradient(-w*.56,0,w*.52,0);
    light.addColorStop(0,'#fff2b986');light.addColorStop(.16,'#f0cb7859');
    light.addColorStop(.43,'#9e784a36');light.addColorStop(.78,'#576d493b');light.addColorStop(1,'#5d795214');
    ctx.fillStyle=light;ctx.fillRect(-w,-h,w*2,h*2);
    for(const t of [.10,.19,.32,.49,.70,.93]) {
      const base=(t-.5)*w;
      const curve=v=>base + 5*Math.sin(v*.042+t) + 2*Math.sin(v*.095-t);
      const crest=[], foot=[];
      for(let v=-h;v<=h;v+=4) {
        const u=curve(v);
        crest.push(u,v);
        foot.unshift(u+2.5+t*3+1.8*Math.cos(v*.07),v);
      }
      polygon(ctx,'#766c4333',[...crest,...foot]);
      line(ctx,'#fff0ad9c',crest,1.65);
    }
    // Paired feathered arrows are the chart's downhill symbol. Leave the
    // middle unobstructed for the physical first contact and its runout.
    for (const [sx,sy] of duneArrows) {
      const u=w*sx,v=h*sy;
      const shaft=[u-10,v,u+10,v], barb=[u+3,v-5.3,u+11,v,u+3,v+5.3];
      for(const stroke of [shaft,barb]) {
        line(ctx,'#f6e8b0',stroke,4.9);
        line(ctx,'#44503a',stroke,2.7);
      }
    }
    ctx.restore();
  }

  function terraceWalls(ctx,edges,hole) {
    for(const e of edges) {
      if(e.ny!==1) continue;
      const {x,y,len}=e;
      // Steeper terraces cast deeper walls on Windfall Return's high green.
      const height=hole.ramp ? (x>350 ? 12 : 6) : 7;
      const masonry=ctx.createLinearGradient(x,y,x,y+height);
      masonry.addColorStop(0,'#c0a27a'); masonry.addColorStop(.67,'#94825f'); masonry.addColorStop(1,'#615f49');
      ctx.fillStyle=masonry;ctx.fillRect(x,y,len,height);
      for(let column=3;column<len;column+=13) {
        line(ctx,'#725f49',[x+column,y+3,x+column-2,y+height],1.1);
        line(ctx,'#b7a27b',[x+column+1,y+3,x+column-1,y+height],.8);
      }
      if(height>8) line(ctx,'#816f54',[x,y+7,x+len,y+7],1.2);
      line(ctx,'#d2bb8a',[x,y+1,x+len,y+1],1.4);
    }
  }
  function sandy(ctx,r) {
    ctx.save(); ctx.clip(rects([r]));
    ctx.fillStyle = '#d9c58c'; ctx.fillRect(r.x,r.y,r.w,r.h);
    const random = noise(Math.round(r.x+r.y)*8);
    for (let i=0;i<r.w*r.h/44;i++) {
      const x=r.x+random()*r.w, y=r.y+random()*r.h;
      line(ctx,i%3?'#a896654e':'#efe0ab',[x,y,x+1.8,y-.5]);
    }
    for (let i=0;i<4;i++) {
      line(ctx,'#ac986037',[r.x,r.y+r.h*.2+i*3,r.x+r.w*.35,r.y+r.h*.16+i*3,r.x+r.w,r.y+r.h*.24+i*3]);
    }
    ctx.restore();
  }
  function stone(ctx,r) {
    ctx.save(); ctx.clip(rects([r]));
    ctx.fillStyle = '#aca891'; ctx.fillRect(r.x,r.y,r.w,r.h);
    for (let y=r.y,i=0;y<r.y+r.h;y+=10,i++) {
      line(ctx,'#717b695e',[r.x,y,r.x+r.w,y],1);
      line(ctx,'#d9c79f',[r.x,y+1,r.x+r.w,y+1],.7);
      for (let x=r.x+(i%2)*12;x<r.x+r.w;x+=25) line(ctx,'#757e6a91',[x,y,x,y+10],1);
    }
    ctx.restore();
  }

  function orchardFeatures(ctx, hole) {
    if (hole.ramp) {
      const {x,y,w,h} = hole.ramp;
      stone(ctx,hole.ramp);
      const shadow = ctx.createLinearGradient(x,y,x+w,y);
      shadow.addColorStop(0,'#61523d6b'); shadow.addColorStop(1,'#ffdf9a92');
      wash(ctx,rects([hole.ramp]),shadow);
      for (const edge of [y+2,y+h-3]) {
        line(ctx,'#514f41',[x,edge,x+w,edge],4);
        line(ctx,'#e0bc82',[x,edge-1,x+w,edge-1],2);
      }
      // The engraved path follows the stone trough as it bends to the high lip.
      const cy = y+h*.56, ey = y+h*.25;
      ctx.beginPath(); ctx.moveTo(x+5,cy);
      ctx.bezierCurveTo(x+w*.55,cy,x+w*.7,cy,x+w-8,ey);
      ctx.strokeStyle='#665943'; ctx.lineWidth=4; ctx.stroke();
      ctx.strokeStyle='#f4d48e'; ctx.lineWidth=2; ctx.stroke();
      for (const t of [.23,.56,.87]) {
        const xx=x+w*t, yy=cy-(cy-ey)*Math.pow(t,3);
        line(ctx,ink,[xx-4,yy-4,xx+2,yy,xx-3,yy+4],4.5);
        line(ctx,cream,[xx-4,yy-4,xx+2,yy,xx-3,yy+4],2);
      }
    }
    if (hole.spinGreen) {
      const g=hole.spinGreen;
      wash(ctx,rects([g]),'#bace85');
      ctx.save(); ctx.clip(rects([g]));
      for(let y=g.y+2;y<g.y+g.h-2;y+=13) {
        ctx.fillStyle='#9db879';ctx.fillRect(g.x+2,y,g.w-4,6.5);
      }
      ctx.strokeStyle='#506b46';ctx.lineWidth=2.5;ctx.strokeRect(g.x+1,g.y+1,g.w-2,g.h-2);
      ctx.restore();
      for(const sx of [-1,1]) for(const sy of [-1,1]) {
        const x=sx===1 ? g.x+3 : g.x+g.w-3, y=sy===1 ? g.y+3 : g.y+g.h-3;
        line(ctx,'#50693f',[x+sx*8,y,x,y,x,y+sy*9],3.2);
        line(ctx,'#fff0b7',[x+sx*8,y,x,y,x,y+sy*9],1.4);
      }
      for (const c of hole.chutes) {
        const {x,y,w,h} = c;
        ctx.save(); ctx.clip(rects([c]));
        const current=ctx.createLinearGradient(x,y,x+w,y);
        current.addColorStop(0,'#223f47');current.addColorStop(.27,'#33666d');
        current.addColorStop(.62,'#579799');current.addColorStop(1,'#275665');
        wash(ctx,rects([c]),current);
        // Water issues from the black throat of the headwall and fans out.
        const mid=x+w/2;
        polygon(ctx,'#364b49',[x+2,y+1,x+w-2,y+1,x+w-2,y+12,mid+7,y+8,mid-7,y+8,x+2,y+12]);
        polygon(ctx,'#1f3e45',[x+7,y+10,x+9,y+6,mid-3,y+3,mid+6,y+4,x+w-8,y+7,x+w-6,y+10]);
        for(let i=0;i<5;i++) {
          const xx=x+7+i*(w-14)/4;
          const offset=(xx-mid)*.32;
          line(ctx,'#9bc8bc',[mid+offset,y+9,xx,y+23,xx+offset*.6,y+34+i%3*5],i%2?1.1:2.3);
        }
        for(let yy=y+37,i=0; yy<y+h; yy+=11,i++) {
          const xx=x+8+(i*11)%(w-17);
          line(ctx,'#c6e2cfb8',[xx+1,yy,xx-.8,yy+5,xx,yy+9],1.6);
        }
        for(const xx of [x+1,x+w-2]) {
          line(ctx,'#59594b',[xx,y,xx,y+h],5);
          line(ctx,'#ccbd91',[xx-1,y,xx-1,y+h],1.7);
          for(let yy=y+12;yy<y+h;yy+=17) line(ctx,'#394a43',[xx-1.5,yy,xx+1.8,yy-.5],1.2);
        }
        // White water breaks across the sill. Its edge is inside the water bounds.
        for(let i=0;i<9;i++) {
          const xx=x+4+(w-8)*i/8, yy=y+h-4+Math.sin(i*2)*2;
          oval(ctx,xx,yy,3.6,1.8,'#cadec5');
          line(ctx,'#b8ded1',[xx-1,yy-2,xx-.5,yy-6-i%3*2],1.25);
        }
        ctx.restore();
      }
    }
  }

  function fruitCargo(ctx,x,y) {
    ctx.save(); ctx.translate(x,y);
    polygon(ctx,'#91683e',[-9,-3,5,-5,10,-2,10,4,-4,6,-9,3],ink,1.1);
    polygon(ctx,'#664a35',[-9,-3,5,-5,10,-2,-4,1],ink,.8);
    for(const [xx,yy] of [[-4,-3],[1,-4],[5,-3],[-1,-1]]) {
      oval(ctx,xx,yy,2.6,2.5,'#a8422f');
      oval(ctx,xx-.7,yy-.6,1.5,1.4,'#e88243');
    }
    line(ctx,'#edc38a',[-8,-1,-4,1,9,-1],1.4);
    line(ctx,'#644c39',[-5,2,-5,5],1.3);
    ctx.restore();
  }

  function lighterBerth(ctx,x,y,w,h) {
    // Short rope returns join the end pairs. Keep the open water visible between them.
    for(const px of [x-5,x+w+5]) {
      const side=px<x ? 1 : -1;
      const back=y-4, front=y+h+4;
      line(ctx,'#2c4542',[px,back-5,px+side*2,(back+front)/2,px,front-5],3.2);
      line(ctx,'#d4b579',[px,back-5,px+side*2,(back+front)/2,px,front-5],1.5);
      for(const py of [back,front]) {
        oval(ctx,px+1,py+2,8,3,null,'#bbd0b395',1.6);
        line(ctx,'#273a35',[px,py,px,py-14],8.5);
        line(ctx,'#916849',[px-1,py-1,px-1,py-12],5.7);
        line(ctx,'#ffe1a5',[px,py-9,px,py-12],7);
        oval(ctx,px,py-14,4.2,2,'#e4c692','#3d4638',1);
      }
    }
  }

  function ciderLighter(ctx,d,level) {
    lighterBerth(ctx,d.x,d.y,d.w,d.h);
    lighterBerth(ctx,d.x+d.dx,d.y+d.dy,d.w,d.h);
    const cx=d.x+d.w/2,cy=d.y+d.h/2;
    line(ctx,'#283f3c',[cx,cy,cx+d.dx,cy+d.dy],3.6,[6,7]);
    line(ctx,'#f2d29b',[cx,cy,cx+d.dx,cy+d.dy],1.8,[6,7]);
    ctx.save();ctx.translate(d.x+d.dx*level,d.y+d.dy*level);
    const w=d.w,h=d.h;
    // The lighter's raised bow and red boot stripe wrap around the landing deck.
    ctx.fillStyle='#6c6654'; ctx.fillRect(0,0,w,h);
    const hull=[0,5,7,1,w-23,1,w-7,5,w-1,14,w-1,h-11,w-12,h-2,w-31,h,6,h,0,h-5];
    polygon(ctx,'#303d3c',hull,ink,2.3);
    polygon(ctx,'#ac5037',[3,h-11,w-29,h-11,w-9,h-18,w-3,h-24,w-3,h-14,w-13,h-6,w-31,h-3,4,h-3],ink,1);
    const deck=[4,7,10,4,w-26,4,w-11,8,w-5,15,w-5,h-23,w-13,h-16,w-31,h-10,5,h-10];
    polygon(ctx,'#bd965f',deck,'#eed29e',2.1);
    ctx.save();ctx.clip();
    for(let yy=9;yy<h-10;yy+=7) line(ctx,'#875e3f',[4,yy,w-28,yy,w-7,yy-5],1);
    ctx.restore();
    // A derrick on the stern quarter stands above two stacked loads of apples.
    ctx.save();ctx.translate(19,9);ctx.scale(1.28,1.28);
    fruitCargo(ctx,0,3); fruitCargo(ctx,10,9); fruitCargo(ctx,4,-2); ctx.restore();
    line(ctx,'#45463a',[5,21,11,0,28,3],3.8);
    line(ctx,'#e5bd7e',[6,20,11,1,28,3],1.5);
    line(ctx,'#6d5741',[28,3,28,9],1.6);
    fruitCargo(ctx,w-30,h-13);
    // Foredeck, bollard and an outboard rubbing strake give the bow its profile.
    polygon(ctx,'#edc791',[w-22,6,w-11,10,w-6,16,w-6,h-24,w-16,h-19],ink,1.3);
    oval(ctx,w-12,h*.36,3.5,2,'#4c5344');
    line(ctx,'#eee2b5',[8,h-9,w-31,h-9,w-13,h-15,w-4,h-24],1.6);
    ctx.restore();
  }

  function tidalIslet(ctx,r,level) {
    const {x,y,w,h} = r;
    // The opposite pool takes the water lost by the islet. Buoys delimit the
    // pool without depicting a solid crossing across this part of the canal.
    const poolX=x+11, poolY=y-122, poolW=w-20, poolH=63;
    ctx.save();
    const pool=ctx.createLinearGradient(poolX,poolY,poolX,poolY+poolH);
    pool.addColorStop(0,'#789a858f'); pool.addColorStop(1,'#a6b5986e');
    ctx.fillStyle=pool; ctx.fillRect(poolX,poolY,poolW,poolH);
    ctx.globalAlpha=level;
    ctx.fillStyle='#285c60be'; ctx.fillRect(poolX,poolY,poolW,poolH);
    ctx.globalAlpha=1;
    for(let i=0;i<6;i++) {
      const xx=poolX+8+i*22, yy=poolY+11+i*13%(poolH-18)-level*3;
      line(ctx,'#bed4bb9c',[xx,yy,xx+7,yy-1,xx+14,yy+1],1.4);
    }
    for(const edgeY of [poolY,poolY+poolH]) {
      line(ctx,'#364c468c',[poolX,edgeY,poolX+poolW*.5,edgeY+2,poolX+poolW,edgeY],1.5);
      for(const px of [poolX,poolX+poolW*.5,poolX+poolW]) {
        oval(ctx,px,edgeY,3.6,2.5,'#d2b584',ink,.9);
      }
    }
    // A banded gauge leaves only the upper marks showing at full tide.
    const gx=poolX+12, gy=poolY+poolH-12;
    const waterline=gy-level*10;
    line(ctx,'#464e40',[gx,waterline,gx,gy-22],5.5);
    line(ctx,'#e2ceb0',[gx,waterline,gx,gy-21],3.4);
    for(let yy=gy-19;yy<waterline;yy+=6) line(ctx,'#ad4e3b',[gx,yy,gx,Math.min(waterline,yy+2)],3.5);
    oval(ctx,gx,waterline+1,7,1.5,null,'#bed5c0bd',1);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha=1-level;
    wash(ctx,rects([r]),'#8ca38145');
    ctx.strokeStyle='#d1d5a5a8'; ctx.lineWidth=1.6; ctx.setLineDash([4,6]);
    ctx.strokeRect(x+1,y+1,w-2,h-2);
    ctx.setLineDash([]);
    for(let i=0;i<8;i++) {
      const xx=x+9+i*(w-22)/8, yy=y+9+(i*13)%(h-17);
      line(ctx,'#d0dfbda6',[xx,yy,xx+5,yy-1,xx+9,yy],1.1);
    }
    ctx.globalAlpha=level;
    ctx.fillStyle='#645e4d'; ctx.fillRect(x,y+3,w,h);
    const silt=ctx.createLinearGradient(x,y,x,y+h);
    silt.addColorStop(0,'#e2cc91'); silt.addColorStop(.35,'#b7bd77'); silt.addColorStop(1,'#af9c68');
    wash(ctx,rects([r]),silt);
    ctx.strokeStyle='#bfaf79'; ctx.lineWidth=2; ctx.strokeRect(x+1,y+1,w-2,h-2);
    ctx.save(); ctx.clip(rects([r]));
    for(let i=0;i<11;i++) {
      const xx=x+i*w/9, yy=y+9+(i*17)%(h-13);
      line(ctx,'#827e584c',[xx-16,yy+2,xx,yy,xx+12,yy+1,xx+24,yy-1],1.3);
    }
    ctx.restore(); ctx.globalAlpha=1;
    for(const px of [x+3,x+w-4]) {
      const py=y+h-1;
      oval(ctx,px+1,py+1,6,2.4,'#234e4a5e');
      line(ctx,'#514c40',[px,py+1,px,py-11],3.6);
      line(ctx,'#eecc90',[px,py-7,px,py-11],2.7);
      line(ctx,'#bd583c',[px,py-4,px,py-6],2.7);
    }
    ctx.restore();
  }
  function wheelFrame(ctx,hole) {
    const {x,y,w,h}=hole.wheel;
    const rails=hole.rails.filter(rail=>rail.kind==='wheel');
    const top=Math.min(...rails.map(rail=>rail.y));
    const bottom=Math.max(...rails.map(rail=>rail.y+rail.h));
    const cx=x+w*.5,cy=(top+bottom)/2,rx=18,ry=(bottom-top)/2;
    // One broad iron rim and one axle. The cutaway aligns the missing
    // paddle with the playable opening, so the running surface stays visible.
    ctx.save();
    const solids=new Path2D();
    solids.rect(cx-rx-12,top-8,rx*2+24,y-top+8);
    solids.rect(cx-rx-12,y+h,rx*2+24,bottom-y-h+8);
    ctx.clip(solids);
    oval(ctx,cx+4,cy,rx,ry,'#40504b','#474337',3);
    oval(ctx,cx,cy,rx,ry,'#b08356','#393f39',2.8);
    oval(ctx,cx,cy,rx-4,ry-5,'#4d6057','#e1b578',1.6);
    const axleY=y+h+9;
    for(let i=0;i<12;i++) {
      const a=i*TAU/12,ex=cx+(rx-3)*Math.cos(a),ey=cy+(ry-3)*Math.sin(a);
      line(ctx,'#503f33',[cx,axleY,ex,ey],4.4);
      line(ctx,'#c89963',[cx-1,axleY-1,ex-1,ey-1],2.7);
      line(ctx,'#d2a576',[ex-1,ey,ex+6,ey+2],3.2);
    }
    oval(ctx,cx,axleY,6.5,6,'#d1a367','#3b423b',2);
    oval(ctx,cx,axleY,2.5,2.3,'#5c5442');
    ctx.restore();
    // The far rim is above the track. A dotted edge marks its projection.
    line(ctx,'#f2e0ac9c',[cx+rx,y,cx+rx+1,cy,cx+rx,y+h],1.3,[2,3]);
    for(const nose of [y-2,y+h+2]) {
      line(ctx,'#443f37',[cx-rx,nose,cx+rx+4,nose],5.2);
      line(ctx,'#f8cf8c',[cx-rx+1,nose-1,cx+rx+3,nose-1],2.1,[5,4]);
    }
    const middle=y+h/2;
    // Painted approach chevrons leave a full ball-width of open green at the throat.
    for(const xx of [x-9,x+w+9]) {
      line(ctx,'#4e6045',[xx-4,middle-6,xx+3,middle,xx-4,middle+6],4.2);
      line(ctx,'#fff3b9',[xx-4,middle-6,xx+3,middle,xx-4,middle+6],2.1);
    }
  }

  function millrace(ctx,r,level) {
    const {x,y,w,h,outlet}=r, cy=y+h/2;
    const flow=level>=.5 ? 1 : -1;
    ctx.save();ctx.clip(rects([r]));
    const depth=ctx.createLinearGradient(0,y,0,y+h);
    depth.addColorStop(0,'#354e55');depth.addColorStop(.25,'#507e84');
    depth.addColorStop(.65,'#629295');depth.addColorStop(1,'#395a60');
    wash(ctx,rects([r]),depth);
    for(let i=0;i<5;i++) {
      const yy=y+9+i*(h-18)/4;
      ctx.beginPath();ctx.moveTo(x,yy);
      ctx.bezierCurveTo(x+w*.30,yy+7-i*2,x+w*.66,yy-5+i*2,x+w,yy);
      ctx.strokeStyle=i%2 ? '#b7cdbe97' : '#b7cdbe55';
      ctx.lineWidth=i%2 ? 2 : 1;ctx.stroke();
    }
    for(const t of [.19,.49,.8]) {
      const cx=x+w*t;
      ctx.save();ctx.translate(cx,cy);ctx.scale(flow,1);
      line(ctx,'#365659',[-12,0,12,0],4.3);
      line(ctx,'#365659',[4,-8,13,0,4,8],5.4);
      line(ctx,cream,[-12,0,12,0],2.4);
      line(ctx,cream,[4,-8,13,0,4,8],3);
      ctx.restore();
    }
    ctx.restore();
    const spillX=r.spill.x, sill=y+h;
    for(const yy of [y,y+h]) {
      const runs=flow<0 && yy===sill ? [[x-2,spillX-12],[spillX+12,x+w+2]] : [[x-2,x+w+2]];
      for(const [left,right] of runs) {
        line(ctx,'#383f3f',[left,yy,right,yy],6);
        line(ctx,'#b28b61',[left,yy-1,right,yy-1],3.2);
        for(let xx=left+3;xx<right-5;xx+=27) line(ctx,'#e4c08a',[xx,yy-2,xx+5,yy-2],2.2);
      }
    }
    if(flow<0) {
      // The west current turns beneath the inlet into a spillway in the south
      // wall. The stream leaves the timber flume and drops below the fairway.
      ctx.beginPath();ctx.moveTo(spillX+20,cy-4);
      ctx.bezierCurveTo(spillX+2,cy-4,spillX-9,cy-2,spillX-9,sill);
      ctx.lineTo(spillX+10,sill);
      ctx.bezierCurveTo(spillX+7,cy+10,spillX+9,cy+6,spillX+20,cy+5);
      ctx.fillStyle='#7fa7a0';ctx.fill();
      line(ctx,'#d6e5ca',[spillX+12,cy+1,spillX+4,cy+4,spillX,cy+11,spillX,cy+21],2.4);
      line(ctx,cream,[spillX-5,cy+16,spillX,cy+22,spillX+5,cy+16],2.8);
      const plunge=r.spill.y;
      oval(ctx,spillX,plunge+1,20,7,'#345b62','#95bdb4',1.4);
      polygon(ctx,'#53838b',[spillX-11,sill-1,spillX+11,sill-1,spillX+15,plunge-2,spillX+9,plunge+2,spillX-12,plunge+1,spillX-15,plunge-2],'#385b61',1.5);
      for(const dx of [-8,-3,3,8]) line(ctx,'#c5e0d6',[spillX+dx,sill-1,spillX+dx,sill+6,spillX+dx*1.4,plunge-3],2.5);
      for(let i=0;i<7;i++) {
        const xx=spillX-12+i*4,yy=plunge+(i%3)-1;
        oval(ctx,xx,yy,4.4,2.6,'#e8edd7');
      }
      line(ctx,'#c3dad0',[spillX-15,plunge+5,spillX-4,plunge+8,spillX+8,plunge+8,spillX+17,plunge+5],1.7);
      oval(ctx,outlet.x,outlet.y,8,5,null,'#776d54',1.6);
    } else {
      // Two timber fenders funnel the return onto a dry, brass-lined catch.
      for(const side of [-1,1]) {
        const yy=outlet.y+side*7;
        line(ctx,'#4d5145',[x+w,yy+side*5,outlet.x-7,yy],3.8);
        line(ctx,'#d9b778',[x+w+1,yy+side*5-1,outlet.x-7,yy-1],1.8);
      }
      oval(ctx,outlet.x,outlet.y,11,7.5,'#b69761','#485448',2);
      oval(ctx,outlet.x,outlet.y,8,5,'#b0c283','#f5dc9b',2.1);
    }
  }

  function headstock(ctx,hole) {
    const {x,y,w,h,height}=hole.beam;
    // Four wet piers support the overhead transmission housing. The lower
    // sill is the clearance height for the ball and its deck.
    ctx.fillStyle='#203e4157';ctx.fillRect(x,y,w,h);
    for(const foot of [y,y+h]) {
      for(const xx of [x+1,x+w-1]) {
        oval(ctx,xx+2,foot+1,6,2.8,'#233f3f77');
        line(ctx,ink,[xx,foot,xx,foot-height],6.3);
        line(ctx,'#d3a26d',[xx-1,foot-2,xx-1,foot-height],2.6);
      }
    }
    overheadTimbers(ctx,hole.beam);
  }
  function overheadTimbers(ctx,{x,y,w,h,height}) {
    const back=y-height, front=y+h-height;
    for(const xx of [x+1,x+w-1]) {
      line(ctx,'#443e37',[xx,back,xx,front],5.6);
      line(ctx,'#ce9d68',[xx-1,back,xx-1,front],2.3);
    }
    const roof=y-54, brow=y+h-54;
    // A boarded housing encloses the mill shaft above the low sill. Its top
    // and front cover the projected height of even a full chip at the span.
    const boards=ctx.createLinearGradient(0,brow,0,front);
    boards.addColorStop(0,'#b08858');boards.addColorStop(.28,'#a1764b');boards.addColorStop(1,'#705239');
    polygon(ctx,boards,[x,brow,x+w,brow,x+w,front,x,front],ink,1.8);
    for(let yy=brow+8;yy<front;yy+=8) {
      line(ctx,'#6c4f3c',[x+1,yy,x+w-1,yy],1.7);
      line(ctx,'#c09a68',[x+1,yy+1.5,x+w-1,yy+1.5],1);
    }
    // The low pitch catches light against the shadowed tongue-and-groove face.
    polygon(ctx,'#75827b',[x-3,roof,x+w+3,roof,x+w+4,brow,x-4,brow],ink,1.9);
    for(let xx=x+6;xx<x+w;xx+=12) {
      line(ctx,'#acafa0',[xx,roof+1,xx,brow-1],2);
      line(ctx,'#586865',[xx+2,roof+2,xx+2,brow-1],1);
    }
    line(ctx,'#dfbe87',[x-3,roof-1,x+w+3,roof-1],2);
    for(const ends of [[x+3,front-3,x+w*.5,brow+5],[x+w*.5,brow+5,x+w-3,front-3]]) {
      line(ctx,'#4b463e',ends,5.2);line(ctx,'#d1a678',ends,2.8);
    }
    for(const yy of [brow,front]) {
      polygon(ctx,'#885934',[x-5,yy-4,x+w+5,yy-4,x+w+5,yy+3,x-5,yy+3],ink,1.7);
      line(ctx,'#efc58b',[x-5,yy-4,x+w+5,yy-4],2.1);
      for(let xx=x+4;xx<x+w;xx+=13) line(ctx,'#ffe5a8',[xx,yy+1,xx+4,yy-2],2.6);
    }
  }

  function hoistWorks(ctx,hole,level) {
    const h=hole.hoist, r=h.platform, cx=r.x+r.w/2;
    const top=r.y+h.dy-12, lowY=r.y+h.dy, carY=r.y+(1-level)*h.dy;
    // The stationary guides connect the empty berth to the moving carrier.
    for(const x of [r.x-7,r.x+r.w+7]) {
      oval(ctx,x,r.y+r.h,8,3.8,'#24474880');
      line(ctx,'#303f40',[x,top+2,x,r.y+r.h],5.2);
      line(ctx,'#c39364',[x-1,top+2,x-1,r.y+r.h],2);
      for(const y of [lowY+3,lowY+r.h-3,r.y+3,r.y+r.h-3]) {
        line(ctx,'#fff0ba',[x-3,y,x+4,y],2.7);
      }
    }
    line(ctx,'#344446',[r.x-12,top+1,r.x+r.w+13,top+1],6);
    line(ctx,'#d0a274',[r.x-12,top-1,r.x+r.w+13,top-1],2.5);
    for(const x of [r.x+8,r.x+r.w-8]) {
      line(ctx,'#233c40',[x,top,x,carY+5],3);
      line(ctx,'#e1bd88',[x-.4,top,x-.4,carY+4],1.2);
      oval(ctx,x,top,4,4,'#b18e64','#34423f',1.5);
    }
    // The counterweight climbs its rail as the cup descends to the west pier.
    const weightX=r.x+r.w+19, weightY=top+19+(1-level)*h.dy*-1;
    line(ctx,'#c0ad87',[r.x+r.w-8,top,weightX,top,weightX,weightY],1.8);
    polygon(ctx,'#495458',[weightX-5,weightY,weightX+5,weightY,weightX+7,weightY+16,weightX-6,weightY+16],ink,1.7);
    line(ctx,'#dfbc87',[weightX-4,weightY+6,weightX+5,weightY+6],2.5);
    ctx.fillStyle='#30494755';ctx.fillRect(r.x+3,carY+6+(1-level)*7,r.w,r.h);
    const plate=ctx.createLinearGradient(0,carY,0,carY+r.h);
    plate.addColorStop(0,'#e1c185');plate.addColorStop(1,'#b99b6d');
    ctx.fillStyle=plate;ctx.fillRect(r.x,carY,r.w,r.h);
    ctx.lineWidth=2.5;ctx.strokeStyle=ink;ctx.strokeRect(r.x,carY,r.w,r.h);
    for(let yy=carY+6;yy<carY+r.h-2;yy+=9) line(ctx,'#927855',[r.x+2,yy,r.x+r.w-2,yy],1.15);
    for(const yy of [carY+2,carY+r.h-3]) {
      line(ctx,'#62695f',[r.x,yy,r.x+r.w,yy],4.5);
      for(let xx=r.x+4;xx<r.x+r.w;xx+=17) oval(ctx,xx,yy,1.5,1.3,'#f0c89a');
    }
    oval(ctx,cx,carY+r.h*.5,21,13,'#8b9b78','#65735d',1.6);
  }

  function barrier(ctx,r) {
    const {x,y,w,h} = r;
    const bank = r.kind === 'bank';
    if(r.kind==='lip') {
      // The narrow scarp stops a putt along its full face; the open sand
      // on its eastern side leads down to the green.
      const face=[], crown=[], toe=[];
      const shade=ctx.createLinearGradient(x-12,y,x+w,y);
      shade.addColorStop(0,'#5c613d00');shade.addColorStop(.52,'#6b644d65');shade.addColorStop(1,'#79674e60');
      ctx.fillStyle=shade;ctx.fillRect(x-12,y,w+12,h);
      for(let v=0;v<=h;v+=3) {
        const ridge=x+w*(.56+.13*Math.sin(v*.13)+.05*Math.cos(v*.31));
        face.push(x+1.1*Math.sin(v*.29),y+v);
        crown.push(ridge,y+v);
        toe.push(x+w-.7*Math.cos(v*.21),y+v);
      }
      const band=(left,right,fill)=>{
        const points=left.slice();
        for(let i=right.length-2;i>=0;i-=2) points.push(right[i],right[i+1]);
        polygon(ctx,fill,points);
      };
      band(face,crown,'#946e49');band(crown,toe,'#ecce88');
      line(ctx,'#776243',face,1.7);line(ctx,'#fff1b5',crown,2.2);
      for(let i=4;i<crown.length-4;i+=6) {
        const u=crown[i], v=crown[i+1];
        line(ctx,'#c9a16a',[x+1,v+4,u-2,v+1,u,v-1],1.3);
      }
      for(const [v,scale] of [[8,.55],[22,.33],[h-15,.29],[h-3,.55]]) reeds(ctx,x+w*.55,y+v,scale,Math.round(v*11));
      return;
    }
    if(r.kind==='wall'&&w>30&&h>55){
      // The bellhouse occupies its actual collision footprint. A copper roof,
      // open belfry and pull-rope make the obstacle identifiable from above.
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle='#384b3e67';ctx.fillRect(4,5,w,h);
      ctx.fillStyle='#e2ca8f';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle=ink;ctx.lineWidth=2;ctx.strokeRect(0,0,w,h);
      polygon(ctx,'#a5553f',[1,10,w*.45,1,w-1,10,w-1,h-14,w*.45,h-22,1,h-12],ink);
      polygon(ctx,'#ce7952',[1,10,w*.45,1,w*.45,h-22,1,h-12],ink);
      for(let yy=17;yy<h-22;yy+=6){
        line(ctx,'#edaa72',[2,yy,w*.44,yy-8],.8);
        line(ctx,'#7f4636',[w*.46,yy-7,w-2,yy+1],.9);
      }
      line(ctx,'#f0ba79',[w*.45,2,w*.45,h-23],1.7);
      for(let i=0;i<4;i++){
        const xx=4+i*(w-8)/4;
        line(ctx,ink,[xx,h-9,xx,h-3],3);
      }
      const xx=w*.46, yy=h*.48;
      polygon(ctx,'#ecce8e',[xx-9,yy-16,xx+2,yy-20,xx+12,yy-15,xx+12,yy+2,xx-1,yy+6,xx-9,yy+1],ink,1.8);
      polygon(ctx,'#354e43',[xx-6,yy-13,xx,yy-15,xx+1,yy+2,xx-6,yy]);
      polygon(ctx,'#3c5045',[xx+4,yy-16,xx+9,yy-14,xx+10,yy,xx+5,yy+1]);
      polygon(ctx,'#e3b35b',[xx-5,yy-2,xx-4,yy-7,xx-2,yy-9,xx,yy-3,xx+1,yy-1]);
      polygon(ctx,'#647a65',[xx-12,yy-16,xx-1,yy-31,xx+15,yy-16,xx+3,yy-12],ink,1.5);
      line(ctx,'#e6cc90',[xx-1,yy-30,xx+3,yy-13],1.2);
      line(ctx,ink,[xx-1,yy-31,xx-1,yy-36],1.4);
      ctx.restore();
      return;
    }
    ctx.fillStyle = '#394b3757'; ctx.fillRect(x+2,y+3,w+1,h+1);
    ctx.fillStyle = bank ? '#a66f46' : '#637468';
    ctx.fillRect(x,y,w,h);
    ctx.lineWidth = 1.7; ctx.strokeStyle = '#394d3e'; ctx.strokeRect(x,y,w,h);
    ctx.save(); ctx.clip(rects([r]));
    const horizontal = w >= h, long = horizontal ? w : h;
    for (let d=4;d<long;d+=13) {
      if (horizontal) line(ctx,'#405c49',[x+d,y+1,x+d-2,y+h],1);
      else line(ctx,'#405c49',[x+1,y+d,x+w,y+d-2],1);
    }
    if (bank) line(ctx,'#f3da87',horizontal?[x,y+h/2,x+w,y+h/2]:[x+w/2,y,x+w/2,y+h],2.1);
    ctx.restore();
    line(ctx,'#c9caab',[x,y+h,x,y,x+w,y],1.3);
  }
  function harborStation(ctx,x,y,scale) {
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    // A copper clock tower and a glass-roofed passenger hall face the water.
    polygon(ctx,'#383c4b',[-75,3,-69,-2,62,-4,73,2,63,8,-67,9]);
    for(const px of [-58,-33,8,34,55]) line(ctx,'#423e49',[px,5,px,13],3);
    polygon(ctx,'#b67e68',[-58,-2,-58,-19,39,-19,50,-14,50,0,38,3]);
    polygon(ctx,'#534f5e',[-64,-18,-54,-29,36,-30,52,-18,42,-15]);
    polygon(ctx,'#a3b2ad',[-58,-20,-52,-26,34,-27,43,-20]);
    for(let i=-45;i<38;i+=10) line(ctx,'#625c69',[i-4,-19,i,-27],1.5);
    for(let i=-53;i<40;i+=10){
      polygon(ctx,'#ffe2a0',[i,-3,i,-13,i+3,-16,i+7,-13,i+7,-3],'#62545a',1);
      line(ctx,'#9c7866',[i+3.5,-4,i+3.5,-14],.8);
    }
    polygon(ctx,'#c89373',[-21,-2,-21,-49,-1,-49,-1,0], '#574654',1.4);
    polygon(ctx,'#976962',[-1,-49,5,-46,5,-2,-1,0]);
    polygon(ctx,'#525263',[-26,-48,-13,-66,-10,-70,1,-52,5,-48,-8,-45], '#554d5d',1.1);
    line(ctx,'#66525c',[-11,-67,-11,-77],1.6);
    polygon(ctx,'#bd624f',[-10,-76,2,-74,-10,-70]);
    oval(ctx,-11,-37,6.6,6.2,'#ffe8ab','#655462',1.3);
    line(ctx,'#5c5360',[-14,-39,-11,-37,-9,-41],1.2);
    polygon(ctx,'#594956',[-16,0,-16,-14,-12,-18,-7,-15,-7,0]);
    for(const px of [-47,30,57]) {
      line(ctx,'#564d58',[px,5,px,-7],1.8); oval(ctx,px,-9,2.8,3.3,'#ffdd91','#71585b',1);
    }
    ctx.restore();
  }

  function narrowsHarbor(ctx,hole) {
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#9291a5'); sky.addColorStop(.09,'#edb397');
    sky.addColorStop(.16,'#a79b9b'); sky.addColorStop(.31,'#668386');
    sky.addColorStop(.65,'#467275'); sky.addColorStop(1,'#374e60');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    const sunX=[443,536,228,130][hole.id-17];
    const halo=ctx.createRadialGradient(sunX,39,5,sunX,39,120);
    halo.addColorStop(0,'#ffdda89c');halo.addColorStop(1,'#ffdcb000');
    oval(ctx,sunX,39,120,120,halo); oval(ctx,sunX,39,12,12,'#ffe4ae');
    for(const [baseline,amplitude,color] of [[45,10,'#978995'],[54,7,'#757481'],[60,3,'#5c6571']]) {
      const ridge=[-4,66];
      for(let x=-4;x<=W+5;x+=10) {
        ridge.push(x,baseline-Math.abs(Math.sin(x*.014+hole.id)*amplitude)-Math.cos(x*.032+baseline)*amplitude*.36);
      }
      polygon(ctx,color,[...ridge,W+4,65]);
    }
    const random=noise(1420+hole.id);
    for(let i=0;i<550;i++) {
      const y=65+random()*(H-65),x=random()*W;
      const bright=Math.abs(x-sunX-Math.sin(y*.085)*8)<random()*(y*.16+6);
      const len=3+random()*(bright?30:19);
      line(ctx,bright?'#edc6a36e':'#d9d5bd30',[x,y,x+len*.39,y-.65,x+len,y+.1],bright?1.5:.85);
    }
    const stationX=[114,548,118,567][hole.id-17];
    const stationScale=hole.id===20?1.03:.70;
    for(let n=0;n<9;n++) {
      const x=stationX+(random()-.5)*170,y=74+random()*58;
      line(ctx,'#e3af8655',[x,y,x+4+random()*16,y],1.6);
    }
    harborStation(ctx,stationX,65,stationScale);
    // Riveted breakwater in the foreground frames the playing water.
    for(const [x,sign] of [[0,1],[W,-1]]) {
      ctx.save();ctx.translate(x,H);ctx.scale(sign,1);
      polygon(ctx,'#364650',[-3,-36,22,-31,57,-29,97,-13,147,-10,165,3,-3,3]);
      line(ctx,'#bc9d88',[0,-37,22,-32,57,-30,98,-14,146,-11],2);
      for(let i=0;i<5;i++){
        const px=12+i*20, py=-31+i*3.8;
        line(ctx,'#8c7e7c',[px,py,px+2,py+9,px+16,py+11],1);
      }
      line(ctx,'#323943',[34,-30,34,-49],3);oval(ctx,34,-53,3.5,5,'#ffd58c','#5e545a',1);
      ctx.restore();
    }
  }

  function staticChart(hole,density) {
    const layer = document.createElement('canvas');
    layer.width = W*density; layer.height = H*density;
    const ctx = layer.getContext('2d');
    ctx.scale(density,density); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const mill=hole.island === 'Tinwhistle Mill';
    const flats=hole.island === 'Glassbird Flats';
    const narrows=hole.island === 'Homecoming Narrows';
    if(narrows) narrowsHarbor(ctx,hole);
    else if(flats) flatsBank(ctx,hole);
    else water(ctx,hole.id,mill);
    if (hole.island === 'Orchard Steps') orchardBank(ctx,hole);
    else if(mill) millBank(ctx,hole);
    else if(!flats && !narrows) harbor(ctx,hole);
    fairway(ctx,hole);
    if(hole.doglegGate) ternhookCut(ctx,hole);
    if(hole.nest) rookery(ctx,hole);
    if (hole.island === 'Orchard Steps') orchardFeatures(ctx,hole);
    for (const r of hole.rails) if(r.kind!=='wheel') barrier(ctx,r);
    if(hole.wheel) wheelFrame(ctx,hole);
    return layer;
  }

  function depthPole(ctx,x,y,raised) {
    const height=raised?26:9;
    oval(ctx,x,y+1,5,2.5,'#35596580');
    line(ctx,'#29464b',[x,y,x,y-height],5);
    line(ctx,raised?'#f8e5b4':'#b1b9ab',[x-.3,y-1,x-.3,y-height],3.3);
    for(let d=3;d<height-1;d+=8) line(ctx,raised?'#a44535':'#566d70',[x,y-d,x,y-d-2.5],3.5);
    if(raised) polygon(ctx,'#d36748',[x-4,y-height,x,y-height-5,x+4,y-height],'#654a40');
  }

  function soundingPlate(ctx,anchorX,anchorY,side,label,scale,deep,contacts,labels) {
    ctx.save();ctx.font='bold 12px Georgia, serif';
    const w=ctx.measureText(label).width/2+7;
    const y=anchorY+side*(6+10*scale);
    // The plaque sits outside the playing surface. Slide it along its edge
    // when a direct splash, the ball or a carried landing would cover the type.
    // Reserve the full expanding wake at a predicted splash so the plaque
    // can stay in the same place from aiming until the water settles.
    const offsets=[0,w+13,-w-13,w+33,-w-33];
    const x=offsets.map(offset=>anchorX+offset*scale).find(cx=>contacts.every(p=>{
      if(!p) return true;
      const splash=p.kind==='splash';
      return Math.abs(p.y-y)>(splash?38:20)*scale || Math.abs(p.x-cx)>(w+(splash?30:10))*scale;
    }));
    if(x===undefined) {ctx.restore();return;}
    labels.push({x:x-w*scale,y:y-10*scale,w:2*w*scale,h:20*scale});
    line(ctx,'#dae3cd',[anchorX,anchorY,x,y],3*scale);
    line(ctx,'#375b5d',[anchorX,anchorY,x,y],1.2*scale);
    ctx.translate(x,y);ctx.scale(scale,scale);ctx.textAlign='center';ctx.textBaseline='middle';
    const face=deep?'#294e59':'#fff1c9', edge=deep?'#d7e2d3':'#365951';
    polygon(ctx,face,[-w+3,-9,w-3,-9,w,-6,w,6,w-3,9,-w+3,9,-w,6,-w,-6],edge,1.3);
    ctx.fillStyle=edge;ctx.fillText(label,0,.8);ctx.restore();
  }

  function soundingStones(ctx,lanes,level,scale,contacts,labels) {
    for (const [index,r] of lanes.entries()) {
      const exposure=index===0?1-level:level;
      const raised=exposure>=.5;
      ctx.save();ctx.clip(rects([r]));
      const depth=ctx.createLinearGradient(0,r.y,0,r.y+r.h);
      depth.addColorStop(0,'#547b84');depth.addColorStop(.55,'#3a6372');depth.addColorStop(1,'#587e88');
      wash(ctx,rects([r]),depth);
      ctx.save();ctx.globalAlpha=.08+.92*exposure;
      for(let j=0;j<2;j++) {
        const y=r.y+j*20;
        for(let x=r.x-(j%2)*18;x<r.x+r.w;x+=39) {
          const v=Math.floor((x-r.x+90)/39)%3;
          polygon(ctx,'#647775',[x+1,y+5,x+36,y+3,x+37,y+16,x+32,y+20,x+4,y+19]);
          polygon(ctx,['#d3ccaa','#c8c8a9','#e0d5ad'][v],
            [x+2,y+4,x+9,y+1,x+33,y+2,x+37,y+6,x+34,y+15,x+5,y+16,x+1,y+12],'#788c7e',1);
          line(ctx,'#f2e8c2',[x+3,y+5,x+10,y+2,x+30,y+3],1.8);
          if(v===1) line(ctx,'#9da78e',[x+28,y+3,x+23,y+6,x+21,y+7],1);
        }
      }
      ctx.restore();
      // Water glints cross the drowned masonry uninterrupted. Only the short
      // broken glints between stones remain as the lane comes into reach.
      ctx.globalAlpha=1-exposure*.76;
      for(let i=0;i<14;i++) {
        const x=r.x+(i*59)%Math.floor(r.w), y=r.y+4+(i*23)%31;
        line(ctx,'#a7c4c4',[x-5,y+1,x+2,y-1,x+8,y,x+13,y],1.5);
      }
      ctx.restore();
      for (const y of [r.y+1,r.y+r.h-1]) {
        for(const x of [r.x+8,r.x+r.w-8]) depthPole(ctx,x,y,raised);
        if(raised) {
          const toward=y<r.y+r.h/2?1:-1;
          for(const x of [r.x+r.w*.32,r.x+r.w*.67]) {
            line(ctx,'#566f68',[x-5,y+toward*4,x+5,y+toward*4],2.6);
          }
        }
      }
      const sign=index===0?1:-1, edge=index===0?r.y+r.h:r.y;
      soundingPlate(ctx,r.x+r.w/2,edge,sign,raised?'Open lane':'Deep',scale,!raised,contacts,labels);
    }
  }

  function ternhookCut(ctx,hole) {
    const s=hole.shallow;
    const glow=ctx.createLinearGradient(s.x,s.y,s.x+s.w,s.y+s.h);
    glow.addColorStop(0,'#a6c4af');glow.addColorStop(.52,'#dfd7ac');glow.addColorStop(1,'#92bdb0');
    wash(ctx,rects([s]),glow);
    ctx.save();ctx.clip(rects([s]));
    for(let j=-1;j<9;j++) {
      const crest=[],shadow=[];
      for(let i=-5;i<=s.w+6;i+=5) {
        const x=s.x+i,y=s.y+j*15+6*Math.sin(i*.047+j*.63)-i*.081;
        crest.push(x,y);shadow.push(x,y+2.4);
      }
      line(ctx,'#829e8b99',shadow,2.8);line(ctx,'#f8edc9c2',crest,1.8);
    }
    for(let i=0;i<62;i++) {
      const x=s.x+(i*47)%s.w,y=s.y+(i*23)%s.h;
      oval(ctx,x,y,1.1+(i%3)*.5,.75,i%4?'#718d836b':'#fff4c9');
    }
    ctx.restore();
    // A low buoy line follows the deep outer edge of the playable shallows.
    for(const y of [s.y+1,s.y+s.h-1]) {
      line(ctx,'#315a60',[s.x+2,y,s.x+s.w-2,y],2.4,[7,4]);
      for(const x of [s.x+4,s.x+s.w/2,s.x+s.w-4]) {
        oval(ctx,x,y+2,5.7,1.8,'#395e6773');
        polygon(ctx,'#d1864f',[x-4,y,x-2,y-5,x+1,y-7,x+4,y-2,x+4,y+1,x,y+3], '#365860',1.2);
        line(ctx,'#fff1ca',[x-2,y-2,x+2,y-2],1.9);
      }
    }
    const gate=hole.doglegGate, x=gate.x+gate.w/2, middle=gate.y+gate.h/2;
    line(ctx,'#637348',[x,gate.y+2,x,gate.y+gate.h-2],2,[5,4]);
    for(const y of [gate.y+4,gate.y+gate.h-4]) depthPole(ctx,x,y,true);
    line(ctx,'#4a634c',[x+3,middle-5,x+9,middle,x+3,middle+5],2);
  }

  function rookery(ctx,hole) {
    const r=hole.nest;
    const right=r.x+r.w, bottom=r.y+r.h;
    const rim=[r.x,r.y,right,r.y,right,bottom,r.x,bottom,r.x,r.y];
    // This whole rectangle is closed, even in flight. Its marker stays legible
    // as a single shape when the phone scales the nesting spit to 32 pixels.
    ctx.save();ctx.clip(rects([r]));
    ctx.fillStyle='#a36f5c';ctx.fillRect(r.x,r.y,r.w,r.h);
    for(let x=r.x-r.h;x<right;x+=14) {
      line(ctx,'#c69576',[x,bottom,x+r.h,r.y],3);
    }
    ctx.restore();
    const cx=r.x+r.w*.39,cy=r.y+r.h*.72;
    oval(ctx,cx,cy,14,6,'#634d41');
    for(let i=0;i<13;i++) {
      const a=i*TAU/13, x=cx+Math.cos(a)*10,y=cy+Math.sin(a)*4;
      line(ctx,i%2?'#bc956b':'#e0c997',[x-3,y+1,x+3,y-1],1.9);
    }
    for(const [dx,dy] of [[-5,-1],[0,-4],[4,0]]) oval(ctx,cx+dx,cy+dy,3,2.6,'#fff0c9','#75604b',1);
    // An Arctic tern banks over the eggs, with swept wings and a forked tail.
    ctx.save();ctx.translate(r.x+r.w*.62,r.y+r.h*.37);
    polygon(ctx,'#d9e6df',[-4,2,-12,-11,-17,-18,-8,-15,4,-6,7,-1],'#3f5255',1.7);
    polygon(ctx,'#fff4db',[-12,5,-24,8,-15,1,-20,-1,-7,-2,0,-4,10,-3,15,-1,10,3,0,5],'#3f5255',1.7);
    polygon(ctx,'#f7f1df',[-2,2,5,4,0,12,-11,18,-5,9],'#435658',1.6);
    polygon(ctx,'#374548',[6,-3,10,-4,15,-1,10,0,6,-1]);
    polygon(ctx,'#d65b36',[13,-1,23,0,14,2]);
    ctx.restore();
    line(ctx,'#423d3d',rim,6);
    line(ctx,'#ffedbd',rim,3.6);
    line(ctx,'#b34436',rim,3.5,[8,6]);
    for(const x of [r.x,right]) {
      line(ctx,'#483e3a',[x,bottom+1,x,bottom-11],3.4);
      polygon(ctx,'#ef7756',[x,bottom-11,x+9,bottom-10,x+4,bottom-4,x,bottom-5],'#593e38',1.3);
      line(ctx,'#ffefc2',[x+1,bottom-9,x+5,bottom-8],1.8);
    }
  }

  function reedFerry(ctx,d,level) {
    const cx=d.x+d.w/2, cy=d.y+d.h/2;
    line(ctx,'#dde3c7a6',[cx,cy,cx+d.dx,cy+d.dy],1.7,[5,6]);
    for(const berth of [0,1]) {
      const xx=cx+d.dx*berth, yy=cy+d.dy*berth;
      oval(ctx,xx,yy,d.w*.42,d.h*.33,null,'#bfd6c4',1.4);
      for(const side of [-1,1]) depthPole(ctx,xx+side*(d.w/2+2),yy+side*d.h*.27,false);
    }
    const x=d.x+d.dx*level,y=d.y+d.dy*level;
    oval(ctx,x+d.w/2+2,y+d.h*.65,d.w*.55,d.h*.42,'#36555b9c');
    polygon(ctx,'#866b4c',[x,y+5,x+d.w-2,y+2,x+d.w,y+d.h-6,x+d.w-5,y+d.h,x+2,y+d.h-3],ink,1.7);
    for(let i=0;i<8;i++) {
      const yy=y+4+i*(d.h-8)/7, offset=i%3;
      line(ctx,'#745f42',[x+2+offset,yy+1,x+d.w-4+offset,yy-1],4.9);
      line(ctx,i%2?'#d4bb7c':'#dbc895',[x+1+offset,yy,x+d.w-4+offset,yy-2],3.4);
      line(ctx,'#a78c57',[x+12+i%3*9,yy,x+14+i%3*9,yy-1],1.5);
    }
    for (const f of [.16,.77]) {
      const xx=x+d.w*f;
      line(ctx,'#635347',[xx+4,y+2,xx,y+d.h-2],5.8);
      line(ctx,'#dac8a0',[xx+4,y+2,xx,y+d.h-2],3);
      line(ctx,'#795843',[xx+4,y+2,xx,y+d.h-2],2,[2,3]);
    }
    // A tied ferry pole distinguishes the working raft from the timber lift.
    line(ctx,'#675241',[x+9,y+3,x+d.w-19,y+12],2.8);
  }

  function bellCurrent(ctx,hole,level) {
    const r=hole.crossCurrent;
    const a=r.outlets[0],b=r.outlets[1];
    const dest={x:a.x+(b.x-a.x)*level,y:a.y+(b.y-a.y)*level};
    const mx=r.x+r.w*.57,my=r.y+r.h*.5;
    const theta=Math.atan2(dest.y-my,dest.x-mx);
    // The streaked patch is the water that will catch a shot. Beyond it the
    // buoys chart the trip across deep water to the bell platform.
    wash(ctx,rects([r]),'#598b96');
    ctx.save();ctx.clip(rects([r]));
    for(let j=-5;j<=5;j++) {
      const yy=my+j*12;
      line(ctx,j%2?'#aecfc9':'#7fabb0',[r.x-3,yy+16,mx-16,yy+10,mx+17,yy-6,r.x+r.w+3,yy-18],2.2);
    }
    for(const [x,y] of [[mx-19,my+12],[mx+10,my-3]]) {
      ctx.save();ctx.translate(x,y);ctx.rotate(theta);
      line(ctx,'#375d68',[-7,-5,0,0,-7,5],5);
      line(ctx,'#e6e8c6',[-7,-5,0,0,-7,5],2.3);ctx.restore();
    }
    ctx.restore();
    const endX=r.x+r.w, endY=my+(endX-mx)*Math.tan(theta);
    line(ctx,'#d4ddc8',[endX,endY,dest.x,dest.y],1.7,[4,5]);
    for(const f of [.25,.65]) {
      const x=endX+(dest.x-endX)*f,y=endY+(dest.y-endY)*f;
      oval(ctx,x,y+5,5,1.8,'#356374');oval(ctx,x,y+2,3,2.7,'#ede6be','#536965',1.3);
    }
    oval(ctx,dest.x,dest.y,10,6,null,'#6b6249',2);
    // Ring buoy is moored against the platform's seaward edge, clear of the lie.
    const x=hole.land.find(g=>g.x<=a.x&&g.x+g.w>=a.x&&g.y<=a.y&&g.y+g.h>=a.y).x+56;
    const y=a.y-9;
    oval(ctx,x,y+3,13,5,'#42585466');
    polygon(ctx,'#a65643',[x-12,y-1,x-9,y-7,x+7,y-8,x+12,y-3,x+8,y+1,x-5,y+3],'#4f4d47',1.4);
    line(ctx,'#4e5350',[x-7,y-6,x-4,y-27,x+5,y-28,x+8,y-7],3);
    line(ctx,'#e8b55f',[x-3,y-16,x-2,y-22,x+2,y-22,x+4,y-15],3.5);
    line(ctx,'#f8d884',[x-4,y-14,x+4,y-14],2.1);
    oval(ctx,x,y-12,1.5,1.8,'#73533a');
    polygon(ctx,'#cf7755',[x-7,y-28,x,y-34,x+7,y-29,x+6,y-26,x-6,y-25],'#65554a');
  }

  function harborPlate(ctx,x,y,mark,active) {
    ctx.save();ctx.translate(x,y);
    oval(ctx,0,2,11,10,'#323d4890');
    oval(ctx,0,0,10.5,10,active?'#f7d98f':'#d8d0af','#34484b',2);
    ctx.font='bold 15px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#334449';ctx.fillText(mark,0,.5);
    ctx.restore();
  }
  function dockLever(ctx,p,worked) {
    oval(ctx,p.x,p.y+2,13,8,'#4147487a');
    oval(ctx,p.x,p.y,11,8.5,'#e7be75','#4a4746',1.6);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(worked?.62:-.53);
    polygon(ctx,worked?'#357c64':'#ba4d3c',[-4,4,-5,-15,5,-15,4,4],'#3e4948',1.8);
    line(ctx,cream,[-3,-11,3,-11],3);oval(ctx,0,1,2,2,brass);ctx.restore();
  }
  function sillBridge(ctx,r,raised,opposing) {
    const {x,y,w,h}=r;
    if(raised) {
      stone(ctx,r);
      for(const edge of [y+2,y+h-2]) {
        line(ctx,'#4b5055',[x,edge,x+w,edge],5);
        line(ctx,'#e3c689',[x,edge-1,x+w,edge-1],2);
      }
      for(let dx=18;dx<w-5;dx+=28) line(ctx,'#f9e0a3',[x+dx-4,y+h*.5-4,x+dx+2,y+h*.5,x+dx-4,y+h*.5+4],2);
    } else {
      wash(ctx,rects([r]),'#233f5a69');
      for(let dx=6;dx<w-4;dx+=13) line(ctx,'#97aaa690',[x+dx,y+6,x+dx+5,y+h-5],1.3);
      line(ctx,'#b6c7b6',[x,y+h*.5,x+w,y+h*.5],1.5,[3,6]);
    }
    for(const px of [x+3,x+w-3]) {
      const sy=opposing?y+h:y;
      line(ctx,'#424d53',[px,sy+2,px,sy-12],4);
      line(ctx,cream,[px,sy-4,px,sy-9],2.8);
      oval(ctx,px,sy-14,3.2,3.2,raised?'#ffe4a1':'#b26554','#46474c',1);
    }
  }
  function careeningDeck(ctx,hole,tilt) {
    const d=hole.tipDeck, {x,y,w,h}=d, toe=d.runout;
    // Keep the playable footprint fixed. The slipping cradle lifts its west side.
    const lift=tilt*13;
    polygon(ctx,'#34474c',[x-2,y+3,x+w,y+3,x+w+2,y+h+5,x+2,y+h+7]);
    polygon(ctx,'#625447',[x,y+h-lift,x+w,y+h,x+w,y+h+4,x,y+h+5]);
    const plank=ctx.createLinearGradient(x,y,x+w,y+h);
    plank.addColorStop(0,'#dfbd89');plank.addColorStop(.7,'#c39d69');plank.addColorStop(1,'#aa8060');
    polygon(ctx,plank,[x,y-lift,x+w,y,x+w,y+h,x,y+h-lift], '#594f48',2);
    for(let i=1;i<11;i++) {
      const dx=w*i/11,step=lift*(1-i/11);
      line(ctx,'#806851',[x+dx,y-step+1,x+dx,y+h-step-1],1.7);
      line(ctx,'#e6ca94',[x+dx+1,y-step+1,x+dx+1,y+h-step-1],1);
    }
    // An iron hinge and a painted run aimed at the toe show the downhill direction.
    for(const yy of [y+4,y+h-4]) {
      line(ctx,'#775f50',[x+4,yy-lift,x+w-3,yy],2.5);
      for(let i=0;i<5;i++) oval(ctx,x+8+i*(w-16)/4,yy-lift*(1-i*.25),1.8,1.5,'#504b49');
    }
    const slope=Math.atan2(toe.y-y-.35*h,toe.x-x-.30*w);
    for(let i=0;i<3;i++) {
      ctx.save();ctx.translate(x+w*(.32+i*.18),y+h*(.39+i*.14)-lift*(.68-i*.18));
      ctx.rotate(slope);
      line(ctx,'#785844',[-4,-4,1,0,-4,4],4.8);line(ctx,'#fce6ac',[-4,-4,1,0,-4,4],2.4);ctx.restore();
    }
    // Flush striped toe plate at the exact runout. Its outside iron shoe stays
    // visible even while the ball occupies the centre on a small screen.
    polygon(ctx,'#694f3c',[toe.x-13,toe.y-7,toe.x+12,toe.y-7,toe.x+15,toe.y+7,toe.x-10,toe.y+7],ink,1.5);
    for(let i=-1;i<2;i++) line(ctx,'#f5e2a4',[toe.x+i*7-3,toe.y-5,toe.x+i*7+2,toe.y+5],3.8);
    line(ctx,'#3d4845',[toe.x-9,toe.y+9,toe.x+16,toe.y+9,toe.x+16,toe.y-6],3.8);
    // A capstan and a slackened mooring outside the west edge.
    const postX=x-13,postY=y+h+6;
    oval(ctx,postX,postY,5.5,3,'#584f50','#373f46',1);
    line(ctx,'#4b4642',[postX,postY-2,x-7,postY-5+tilt*7,x+3,y+h-4-lift],2.7);
    line(ctx,'#ddca98',[postX,postY-3,x-7,postY-6+tilt*7,x+3,y+h-5-lift],1.2);
  }
  function pilotBerth(ctx,r,drained) {
    if(drained) {
      stone(ctx,r);
      ctx.save();ctx.clip(rects([r]));
      for(let i=0;i<4;i++) line(ctx,'#745f55',[r.x,r.y+6+i*5,r.x+r.w,r.y+6+i*5],1.4);
      ctx.restore();
    } else {
      wash(ctx,rects([r]),'#58798490');
      for(let y=r.y+7;y<r.y+r.h-3;y+=9) {
        line(ctx,'#a3b4b097',[r.x+3,y,r.x+r.w*.4,y+1,r.x+r.w-3,y-1],1.1);
      }
    }
    line(ctx,drained?'#edd7a9':'#9aa6a3',[r.x,r.y,r.x+r.w,r.y,r.x+r.w,r.y+r.h,r.x,r.y+r.h,r.x,r.y],drained?2.5:1.4,drained?[]:[4,3]);
    for(const x of [r.x+2,r.x+r.w-2]) depthPole(ctx,x,r.y+r.h-1,drained);
  }
  function pilotsFork(ctx,hole,state) {
    for(const [side,dock] of Object.entries(hole.pilotDocks)) {
      const open=state.dock===side, north=side==='north';
      pilotBerth(ctx,dock.berth,open);
      dockLever(ctx,dock.paddle,open);
      harborPlate(ctx,dock.paddle.x+20,dock.paddle.y-11,north?'N':'S',open);
      harborPlate(ctx,dock.berth.x+dock.berth.w-6,dock.berth.y-13,north?'N':'S',open);
      if(dock.gate) {
        const g=dock.gate,cx=g.x+g.w*.5;
        line(ctx,'#514e50',[cx,g.y+3,cx,g.y+g.h-3],3.8);
        line(ctx,'#f1d99f',[cx,g.y+3,cx,g.y+g.h-3],2.8,[5,4]);
        for(const y of [g.y+2,g.y+g.h-2])depthPole(ctx,cx,y,true);
      }
    }
  }
  function homewardStair(ctx,hole,state,ferryStep) {
    const dock=state.dock==='south'?'south':'north';
    const stage=Math.floor(ferryStep);
    for(const [side,tee] of Object.entries(hole.channelTees)) {
      harborPlate(ctx,tee.x+24,tee.y-20,side==='south'?'S':'N',side===dock);
    }
    for(const [i,r] of hole.staircase.entries()) {
      stone(ctx,r);
      // Lock masonry, mitre gates and steps connect the landing to its chamber.
      polygon(ctx,'#67646a',[r.x,r.y+r.h,r.x+r.w,r.y+r.h,r.x+r.w-3,r.y+r.h+6,r.x+3,r.y+r.h+7]);
      line(ctx,'#d2be99',[r.x,r.y+r.h,r.x+r.w,r.y+r.h],2);
      const open=stage>i, active=stage===i;
      const cx=r.x+r.w*.5, base=r.y+r.h+8;
      for(const sign of [-1,1]) {
        const hinge=cx+sign*20;
        line(ctx,'#35484c',[hinge,base,open?hinge-sign*4:cx,base+(open?15:7)],5);
        line(ctx,'#b89975',[hinge,base-1,open?hinge-sign*4:cx,base+(open?14:6)],2);
      }
      if(active) {
        const border=[r.x+2,r.y+2,r.x+r.w-2,r.y+2,r.x+r.w-2,r.y+r.h-2,r.x+2,r.y+r.h-2,r.x+2,r.y+2];
        line(ctx,'#273f47',border,7);
        line(ctx,'#fff0a8',border,3.5);
        // The pilot's swallowtail marks just the next berth, above the playable face.
        const px=cx-11,py=r.y;
        line(ctx,'#2a424b',[px,py,px,py-34],4);
        polygon(ctx,'#ffd66a',[px,py-34,px+30,py-33,px+19,py-25,px+29,py-17,px,py-19],'#33464c',2.5);
        line(ctx,'#8c533c',[px+5,py-31,px+5,py-22],3);
      }
      harborPlate(ctx,r.x+13,r.y+13,String(i+1),active);
    }
    // Take the northern boat around the outside of Fishmarket Steps. The
    // inside passage beside the first landing is narrower than its hull.
    const departure=dock==='south'?
      [[97,372],[170,374],[211,366],[224,336],[234,290]]:
      [[99,234],[63,237],[39,253],[39,366],[90,377],[178,377],[211,366],[224,336],[234,290]];
    const legs=[
      departure,
      [[234,290],[279,288],[285,363],[320,367],[367,367]],
      [[367,367],[452,371],[458,334],[457,273],[489,251]],
      [[489,251],[536,253],[563,282],[612,283]]
    ];
    const index=Math.min(3,stage),path=legs[index],t=(ferryStep-index)*(path.length-1);
    const j=Math.min(Math.floor(t),path.length-2),f=t-j;
    const [ax,ay]=path[j], [bx,by]=path[j+1];
    const bxNow=ax+(bx-ax)*f,byNow=ay+(by-ay)*f;
    ctx.save();ctx.translate(bxNow,byNow);ctx.scale(.72,.72);
    ferry(ctx,0,0,1);ctx.restore();
    if(ferryStep>=4) {
      line(ctx,'#5d5051',[605,277,608,262,614,250],2.6);
      line(ctx,cream,[605,276,608,261,614,249],1.2);
      line(ctx,'#514453',[571,135,590,140,611,139,633,128],1.5);
      for(const [x,y,color] of [[578,137,'#d37052'],[591,140,cream],[604,139,'#588f8a'],[617,136,'#d58b58'],[627,131,cream]]) {
        polygon(ctx,color,[x-3,y,x+4,y-1,x+1,y+6], '#705c5b',.8);
      }
    }
  }
  function narrowsWorks(ctx,hole,state,ball) {
    if(hole.splitLocks) {
      const stage=ball?.splitStage??state.splitStage??0;
      hole.splitBridges.forEach((r,i)=>{
        sillBridge(ctx,r,i<stage,i===1);
        dockLever(ctx,hole.splitLocks[i],i<stage);
        harborPlate(ctx,hole.splitLocks[i].x-11,hole.splitLocks[i].y-24,String(i+1),i<=stage);
      });
    } else if(hole.tipDeck) {
      careeningDeck(ctx,hole,ball?.deckTilt??(state.tipped?1:0));
    } else if(hole.pilotDocks) {
      pilotsFork(ctx,hole,ball?.dock?ball:state);
    } else if(hole.staircase) {
      homewardStair(ctx,hole,state,ball?.ferryStep??(state.holed?4:state.stairStage||0));
    }
  }
  function deckForecast(ctx,hole,motion,scale,labels) {
    const {from,to,aboard}=motion;
    const color=aboard?'#175553':'#68543c', paper='#fff1c9';
    const upper=motion.kind==='lift' && motion.toLevel===1;
    const deck=hole.tipDeck || hole.deck, offset=motion.kind==='lift'?deck.dy*motion.toLevel:0;
    const edgeY=deck.y+offset+(upper?0:deck.h), direction=upper?-1:1;
    const label=motion.kind==='tip'?'Striped toe':(upper?'Upper berth':'Lower berth')+(aboard?'':' · empty');
    const labelY=edgeY+direction*20*scale;
    line(ctx,paper,[to.x,to.y+direction*6*scale,to.x,labelY],3.3*scale);
    line(ctx,color,[to.x,to.y+direction*6*scale,to.x,labelY],1.6*scale);
    ctx.save();ctx.translate(to.x,labelY);ctx.scale(scale,scale);
    ctx.font='bold 12px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const plaque=ctx.measureText(label).width/2+6;
    labels.push({x:to.x-plaque*scale,y:labelY-10*scale,w:2*plaque*scale,h:20*scale});
    polygon(ctx,'#fff0c9',[-plaque,-9,plaque,-9,plaque,9,-plaque,9],color,1.6);
    ctx.fillStyle=color;ctx.fillText(label,0,.7);ctx.restore();
    if(motion.kind==='lift') {
      const d=hole.deck, x=d.x+d.dx*motion.toLevel, y=d.y+d.dy*motion.toLevel;
      const outline=[x,y,x+d.w,y,x+d.w,y+d.h,x,y+d.h,x,y];
      line(ctx,color,outline,3*scale,[7*scale,4*scale]);
      line(ctx,paper,outline,1.2*scale,[7*scale,4*scale]);
    }
    const route=[from.x,from.y,to.x,to.y];
    line(ctx,paper,route,4*scale);
    line(ctx,color,route,2.1*scale,aboard?[]:[5*scale,3*scale]);
    if(Math.hypot(to.x-from.x,to.y-from.y)>12*scale) {
      ctx.save();ctx.translate(from.x+(to.x-from.x)*.69,from.y+(to.y-from.y)*.69);
      ctx.rotate(Math.atan2(to.y-from.y,to.x-from.x));ctx.scale(scale,scale);
      const arrow=[-5,-4,1,0,-5,4];
      line(ctx,paper,arrow,4.6);line(ctx,color,arrow,2.7);ctx.restore();
    }
    if(aboard) {
      ctx.save();ctx.translate(to.x,to.y);ctx.scale(scale,scale);
      oval(ctx,0,0,3.1,3.1,'#fff4cd',color,1.8);
      for(const side of [-1,1]) {
        const bracket=[side*4,-6,side*8,-6,side*8,5,side*4,5];
        line(ctx,paper,bracket,4.5);line(ctx,color,bracket,2.5);
      }
      ctx.restore();
    }
  }
  function lockworks(ctx,hole,level,motion,scale,contacts,labels) {
    if(hole.causeway) soundingStones(ctx,hole.causeway.lanes,level,scale,contacts,labels);
    if(hole.shallow) {
      const s=hole.shallow;
      soundingPlate(ctx,s.x+s.w/2,s.y-5,-1,'One skip',scale,false,contacts,labels);
    }
    if(hole.crossCurrent) bellCurrent(ctx,hole,level);
    if(hole.race) millrace(ctx,hole.race,level);
    if(hole.hoist) hoistWorks(ctx,hole,level);
    if(hole.beam) {
      const d=hole.deck;
      lighterBerth(ctx,d.x,d.y,d.w,d.h);
      lighterBerth(ctx,d.x+d.dx,d.y+d.dy,d.w,d.h);
    }
    if (hole.islet) tidalIslet(ctx,hole.islet,level);
    if (hole.sandbar) {
      const s = hole.sandbar;
      if (level < 1) {
        ctx.save(); ctx.globalAlpha = 1-level; sandy(ctx,s); ctx.restore();
      }
      if (level > 0) {
        ctx.save(); ctx.globalAlpha=level;
        wash(ctx,rects([s]),'#c4d7ad34');
        line(ctx,'#b3d4b093',[s.x,s.y+s.h,s.x+s.w,s.y+s.h],1,[5,5]);
        ctx.restore();
      }
    }
    if (hole.reedRaft) reedFerry(ctx,hole.deck,level);
    else if (hole.barge) ciderLighter(ctx,hole.deck,level);
    else if (hole.deck) {
      const d=hole.deck, x=d.x+d.dx*level,y=d.y+d.dy*level;
      const cx = d.x+d.w/2, cy = d.y+d.h/2;
      // Twin mooring lines make the travel direction visible before the paddle is struck.
      line(ctx,'#e5d6acaa',[cx,cy,cx+d.dx,cy+d.dy],1.4,[2,4]);
      const hull={x,y,w:d.w,h:d.h};
      ctx.fillStyle='#25463e';ctx.fillRect(x,y+3,d.w,d.h);
      ctx.fillStyle='#b38b55';ctx.fillRect(x,y,d.w,d.h);
      ctx.strokeStyle='#493f31';ctx.lineWidth=2;ctx.strokeRect(x,y,d.w,d.h);
      ctx.save();ctx.clip(rects([hull]));
      for(let i=2;i<d.w;i+=7) {
        line(ctx,'#ead49a',[x+i,y+1,x+i,y+d.h-2],1);
        line(ctx,'#826744',[x+i+1.5,y+2,x+i+1.5,y+d.h-1],.9);
      }
      for(const yy of [y+3,y+d.h-3]) line(ctx,'#7b5e42',[x,yy,x+d.w,yy],2);
      ctx.restore();
      for(const xx of [x+3,x+d.w-3]) for(const yy of [y+3,y+d.h-3]) oval(ctx,xx,yy,2.5,2,cream,'#594a38');
    }
    if(motion) deckForecast(ctx,hole,motion,scale,labels);
    if(hole.beam) headstock(ctx,hole);
    if (hole.paddle) {
      const {x,y}=hole.paddle;
      oval(ctx,x,y+1,12,8,'#304e4299');
      oval(ctx,x,y,9.5,8,'#e5c46a',ink,2);
      ctx.save();ctx.translate(x,y);ctx.rotate(level ? .42 : -.42);
      const handle=ctx.createLinearGradient(-5,0,5,0);
      handle.addColorStop(0,'#8c4939');handle.addColorStop(.53,'#e0784c');handle.addColorStop(1,'#a34d38');
      ctx.fillStyle=handle;ctx.fillRect(-4,-15,8,17);
      ctx.strokeStyle=ink;ctx.lineWidth=1.8;ctx.strokeRect(-4,-15,8,17);
      ctx.fillStyle=cream;ctx.fillRect(-3,-12,6,4);ctx.fillRect(-3,-4,6,3);
      ctx.restore();
    }
    if (Number.isFinite(hole.passageX)) {
      const x=hole.passageX;
      const lanes=hole.land.filter(r=>r.kind==='quay' && r.x<x && r.x+r.w>x);
      if(hole.sandbar && level<.5) lanes.push(hole.sandbar);
      for(const lane of lanes){
        const top=lane.y+5,bottom=lane.y+lane.h-5,mid=(top+bottom)/2;
        line(ctx,'#304d42',[x,top,x,bottom],2,[3,4]);
        for(const y of [top,bottom]){
          oval(ctx,x,y,4,2.6,'#e8c676',ink,1.2);
          line(ctx,cream,[x-1.3,y-.5,x+1.3,y-.5],1);
        }
        // Inlaid arrows indicate the eastbound crossing without suggesting a rail.
        line(ctx,'#f3e5b6',[x+4,mid-3,x+8,mid,x+4,mid+3],3);
        line(ctx,ink,[x+4,mid-3,x+8,mid,x+4,mid+3],1.5);
      }
    }
  }
  function pin(ctx,cup,id,open) {
    const {x,y}=cup;
    oval(ctx,x,y,7,4.8,open?'#233932':'#cfa555',open?'#e7de9c':'#695630',1.7);
    if(!open)line(ctx,'#876e3d',[x-5,y+1,x+5,y-1],1.3);
    line(ctx,'#334b3c52',[x+1,y,x+13,y+4],2.4);
    line(ctx,'#3c4233',[x,y-1,x,y-30],3);
    line(ctx,cream,[x-.6,y-2,x-.6,y-29],1);
    polygon(ctx,'#ba583a',[x,y-30,x+10,y-31,x+18,y-28,x+15,y-18,x+7,y-21,x,y-19],ink,1.3);
    ctx.font = 'bold 8px Georgia, serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillStyle='#fff3ca';ctx.fillText(String(id),x+8,y-25);
    oval(ctx,x,y-31,1.8,1.8,brass);
  }
  function stamp(ctx,p,earned) {
    const {x,y}=p;
    ctx.save();ctx.translate(x,y);ctx.rotate(-.13);
    oval(ctx,1,2,9,6,'#41563250');
    const edge = earned ? '#708150' : '#83582e';
    const points = [];
    for(let i=0;i<8;i++){
      const a=TAU*i/8+TAU/16;points.push(Math.cos(a)*8.8,Math.sin(a)*8.8);
    }
    polygon(ctx,earned?'#a5aa69':'#f2c76b',points,edge,1.6);
    if(earned)line(ctx,'#526a44',[-4,0,-1,3,4,-4],2);
    else {
      oval(ctx,0,0,5.8,5.8,null,'#a47940',.9);
      polygon(ctx,'#986b34',[0,-4,1.3,-1.2,4,0,1.2,1.1,0,4,-1.2,1.1,-4,0,-1.2,-1.2]);
    }
    ctx.restore();
  }
  function bankTarget(ctx,point,state,scale,label) {
    // Pin the bell above the rail. The small ring stays on the actual contact,
    // including a strike against either end of the rail.
    ctx.save();
    ctx.translate(point.x,point.y);
    ctx.scale(scale,scale);
    const top = Math.max(-40, 16-point.y/scale);
    polygon(ctx,ink,[-6,top+9,0,-5,6,top+9],cream,1.4);
    if (Math.hypot(point.x-state.x,point.y-state.y)<10*scale) {
      // A ball resting against the rail can cover a first-tick contact dot.
      oval(ctx,0,0,10,10,null,ink,4);
      oval(ctx,0,0,10,10,null,'#ffce62',2);
    } else {
      oval(ctx,0,0,6,6,ink,cream,1.6);
      oval(ctx,0,0,3,3,'#ffce62');
    }
    ctx.translate(0,top);
    if (label) {
      // The sea to the right stays clear even at the east end of this rail.
      ctx.font='bold 16px Georgia, serif';
      const end=ctx.measureText(label).width+26;
      polygon(ctx,ink,[6,-12,end-4,-12,end,-8,end,8,end-4,12,6,12],cream,1.5);
      ctx.textAlign='left';
      ctx.textBaseline='middle';
      ctx.fillStyle='#fff5d9';
      ctx.fillText(label,18,.7);
    }
    oval(ctx,0,0,14,14,ink,ink,2);
    oval(ctx,0,0,13,13,null,cream,1.6);
    oval(ctx,0,7,2,2,cream);
    polygon(ctx,'#ffce62',[-7,4,-5,1,-4,-4,-2,-6,2,-6,4,-4,5,1,7,4]);
    line(ctx,cream,[0,-8,0,-6],2);
    line(ctx,cream,[-6,4,6,4],1.6);
    for (const side of [-1,1]) line(ctx,cream,[7*side,-6,9*side,-3,9*side,0],1.6);
    ctx.restore();
  }
  function aim(ctx,state,view,scale) {
    const a=view.angle*Math.PI/180;
    const guide = view.guide;
    let points;
    if(view.bankContact) {
      points=[];
      for(const p of guide) points.push(p.x,p.y);
      points.push(view.bankContact.x,view.bankContact.y);
      line(ctx,ink,points,3.8*scale);
      line(ctx,cream,points,2*scale,[6*scale,5*scale]);
      bankTarget(ctx,view.bankContact,state,scale,view.bankLabel);
      return;
    }
    if(guide && guide.length>1) {
      points=[];
      for(const p of guide) points.push(p.x,p.y-(p.z||0));
    } else {
      const len = 25+(view.power||0)*.75;
      points=[state.x,state.y,state.x+Math.cos(a)*len,state.y+Math.sin(a)*len];
    }
    line(ctx,'#264c408a',points,3.4);
    line(ctx,'#ffefb3',points,2,[5,4]);
    const n=points.length, x=points[n-2],y=points[n-1];
    oval(ctx,x,y,3.4,3.4,'#f7e6a6',ink,1.3);
  }
  function shotTrail(ctx, samples, scale, opacity) {
    if (!samples || samples.length < 2) return;
    ctx.save();
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i-1], b = samples[i];
      // A penalty drop starts a new lie. Leave daylight across that jump.
      const step = Math.hypot(b.x-a.x,b.y-a.y);
      if (step < .12 || step > 18) continue;
      const strength = i / (samples.length-1);
      const flight = (a.z || 0) + (b.z || 0) > 1;
      const segment = [a.x,a.y-(a.z || 0),b.x,b.y-(b.z || 0)];
      const weight = (.55 + 1.7 * strength) * scale;
      ctx.globalAlpha = opacity * strength * (flight ? .76 : .52);
      line(ctx, '#284a46', segment, weight + 1.25 * scale);
      line(ctx, flight ? '#fff5cc' : '#ead393', segment, weight);
    }
    ctx.restore();
  }

  function impactMark(ctx, impact, scale) {
    const life = impact.age / impactFrames;
    if (life < 0 || life >= 1) return;
    const {kind} = impact;
    ctx.save();
    ctx.translate(impact.x,impact.y-(impact.z||0));
    ctx.scale(scale,scale);
    ctx.globalAlpha = Math.min(1,(1-life)*1.8);
    const radius = 5 + Math.sqrt(life)*15;
    if (kind === 'splash') {
      // The ball punches a dark hollow, then the walls fall into two widening
      // rings. A successful shallow skip only leaves the small surface kiss.
      const wake = 7 + Math.sqrt(life)*20;
      oval(ctx,0,0,wake,wake*.42,null,'#244f53',3);
      oval(ctx,0,0,wake,wake*.42,null,'#edf3d9',1.7);
      const hollow = 8 * (1-life) + 1;
      oval(ctx,0,0,hollow,hollow*.45,'#244f53','#bfdcc2',1.5);
      const crown = Math.max(0,1-impact.age/16);
      if (crown > 0) {
        const rim = 6 + (1-crown)*11;
        const height = (10+13*Math.sin(Math.PI*crown))*crown;
        polygon(ctx,'#b7dfcc',[-rim,0,-rim-3,-height*.8,-rim*.52,-height*.37,
          -rim*.36,-height,0,-height*.33,rim*.44,-height*1.09,rim*.6,-height*.34,
          rim+3,-height*.72,rim,0,rim*.44,2,-rim*.45,2],'#2b5958',1.1);
        line(ctx,'#fff5d9',[-rim-3,-height*.8,-rim*.52,-height*.37,-rim*.36,-height,
          0,-height*.33,rim*.44,-height*1.09,rim*.6,-height*.34,rim+3,-height*.72],1.4);
      }
    } else if (['water','shallow','skipBounce','current','race'].includes(kind)) {
      oval(ctx,0,0,radius,radius*.45,null,'#285650',3.2);
      oval(ctx,0,0,radius,radius*.45,null,'#f0eed1',1.6);
      for (const side of [-1,1]) {
        const spray = -6 - Math.sin(life*Math.PI)*10 + life*8;
        oval(ctx,side*(radius*.62+1),spray,1.4,2.3,'#fff9df','#3d665f',.7);
      }
    } else {
      const soft = kind==='turf' || kind==='sand';
      const color = kind==='turf' ? '#668346' : kind==='sand' ? '#eac780' :
        kind==='deck' ? '#d5a867' : '#ffdf91';
      const hop = Math.sin(life * Math.PI);
      for (const [dx,dy] of [[-1,-.36],[-.45,-.95],[.48,-.8],[.96,-.35]]) {
        const x = dx * radius, y = dy * (8 + 8*hop) + (soft ? life*5 : 0);
        if (soft) {
          polygon(ctx,color,[x-2,y,x+dx*2,y-2.7,x+2,y+1],ink,.75);
        } else {
          const spark = [x,y,x+dx*4,y+dy*4];
          line(ctx,ink,spark,3.4);
          line(ctx,color,spark,1.8);
        }
      }
    }
    ctx.restore();
  }

  function contactCross(ctx, point, obstacles, scale) {
    // Keep all four corners centred on the physical contact. Moving the cross
    // across the edge of a narrow green would indicate the wrong surface.
    const nearSymbol = obstacles.some(p => p && Math.hypot(point.x-p.x, point.y-p.y) < 23*scale);
    const inner = nearSymbol ? 4.8*scale : 0;
    const outer = (nearSymbol ? 9.4 : 4.8)*scale;
    for (const dx of [-1,1]) {
      for (const dy of [-1,1]) {
        const stroke = [point.x+dx*inner,point.y+dy*inner,point.x+dx*outer,point.y+dy*outer];
        line(ctx,'#fff1ca',stroke,4.2*scale);
        line(ctx,'#8e3927',stroke,2.1*scale);
      }
    }
  }

  function golfBall(ctx,ball,scale) {
    const z=ball.z||0;
    const ground = Math.max(.22,1-z*.009);
    ctx.save();ctx.globalAlpha=ground;
    oval(ctx,ball.x+1.3,ball.y+2,(6.3+z*.018)*scale,3.5*scale,'#21392eb3');
    ctx.restore();
    const y=ball.y-z;
    const sphere=ctx.createRadialGradient(ball.x-1.7*scale,y-2.2*scale,.3,ball.x,y,5.4*scale);
    sphere.addColorStop(0,'#fffff4');sphere.addColorStop(.6,'#fffadf');sphere.addColorStop(1,'#acc3a9');
    oval(ctx,ball.x,y,5.3*scale,5.3*scale,sphere,'#334d3c',1.3*scale);
  }

  function touchdownMark(ctx,point,chartWidth) {
    // Keep a visible open centre for a stamp or cup at the landing coordinates.
    const radius=Math.max(13,7*W/chartWidth);
    const width=Math.max(2,1.2*W/chartWidth);
    ctx.save(); ctx.translate(point.x,point.y);
    oval(ctx,0,0,radius,radius*.78,null,'#273e42',width*2);
    ctx.setLineDash([radius*.46,radius*.34]);
    oval(ctx,0,0,radius,radius*.78,null,'#fff4ce',width);
    ctx.restore();
  }

  function chartExit(start,x,y) {
    if(x>=0 && x<=W && y>=0 && y<=H) return null;
    // Point to the edge the shot crosses, even when it leaves at a corner.
    const dx=x-start.x, dy=y-start.y;
    const tx=dx>0?(W-start.x)/dx:dx<0?-start.x/dx:Infinity;
    const ty=dy>0?(H-start.y)/dy:dy<0?-start.y/dy:Infinity;
    const t=Math.min(tx,ty), distance=Math.hypot(dx,dy);
    return {x:start.x+t*dx,y:start.y+t*dy,ux:dx/distance,uy:dy/distance};
  }

  function exitArrow(ctx,exit,scale,fill='#224d49') {
    const margin=3*scale, {ux,uy}=exit;
    const x=Math.max(margin,Math.min(W-margin,exit.x)),y=Math.max(margin,Math.min(H-margin,exit.y));
    const bx=x-8*scale*ux,by=y-8*scale*uy;
    polygon(ctx,fill,[x,y,bx-4*scale*uy,by+4*scale*ux,
      bx+4*scale*uy,by-4*scale*ux],'#fff4ce',1.5*scale);
    return [bx,by];
  }

  function carryYardage(ctx,view,state,hole,cup,scale,labels) {
    const hit=view.touchdown;
    const hitY=hit.kind==='beam' ? hit.y-(hit.z??hole.beam.height) : hit.y;
    const exit=chartExit(state,hit.x,hitY);
    const x=exit?.x??hit.x, y=exit?.y??hitY;
    ctx.save();
    ctx.font='bold '+14*scale+'px Georgia, serif';
    const text=exit ? view.carryLabel+' · off chart' : 'Carry '+view.carryLabel;
    // On the flats a chip can touch turf and splash within the same marker.
    // Keep both contacts at their real positions and name the outcome at the landing.
    const waterNote=view.club==='chip' && (hole.causeway || hole.shallow) && view.landingSplash
      ? (hit.kind==='splash' ? 'Direct splash' : 'Rolls into water') : '';
    const shallow=hole.shallow;
    // Eastward chips from the west bank can keep one line of sight across the
    // cut. Reserve the water above its sign so a changing forecast stays there.
    const acrossCut=!exit && hole.doglegGate && shallow && view.club==='chip' && state.x<shallow.x &&
      Math.abs(state.y-shallow.y-shallow.h/2)<=shallow.h*.2 && Math.cos(view.angle*Math.PI/180)>.976;
    const w=Math.max(ctx.measureText(text).width,ctx.measureText(acrossCut?'Rolls into water':waterNote).width)+12*scale;
    const h=(waterNote?37:20)*scale, margin=3*scale;
    const clearance=19*scale;
    const obstacles=labels.concat(hole.rails, {x:cup.x-8,y:cup.y-34,w:28,h:42});
    if(hole.doglegGate) {
      const gate=hole.doglegGate;
      // The painted pole above the gate reaches 27 units beyond its playable bounds.
      obstacles.push({x:gate.x,y:gate.y-32,w:gate.w,h:gate.h+37});
    }
    for(const point of [state,hole.stamp,hole.paddle,view.lastContact,view.waterLanding,view.landingSplash,
      view.deckMotion?.to, ...(view.rollout?.points || [])]) {
      if(point) obstacles.push({x:point.x-11*scale,y:point.y-11*scale,w:22*scale,h:22*scale});
    }
    if(hole.slope) {
      const s=hole.slope, a=Math.atan2(s.dy,s.dx);
      for(const [sx,sy] of duneArrows) {
        const cx=s.x+s.w/2+sx*s.w*Math.cos(a)-sy*s.h*Math.sin(a);
        const cy=s.y+s.h/2+sx*s.w*Math.sin(a)+sy*s.h*Math.cos(a);
        obstacles.push({x:cx-12,y:cy-7,w:24,h:14});
      }
    }
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
    let best, cost=Infinity;
    if(acrossCut) {
      const top=shallow.y-Math.max(66,16+22*scale)-37*scale;
      const box={x:clamp(x-w/2,margin,W-w-margin),y:top,w,h};
      const endX=clamp(x,box.x,box.x+w), endY=box.y+h;
      best={box,endX,endY,length:Math.hypot(endX-x,endY-y)};
    }
    // Prefer a short leader perpendicular to the usual east-west shot line.
    // Keep the printed range clear of marks that describe what follows contact.
    else for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0],[-1,-1],[1,-1],[-1,1],[1,1]]) {
      const box={x:clamp(x+dx*(clearance+w/2)-w/2,margin,W-w-margin),
        y:clamp(y+dy*(clearance+h/2)-h/2,margin,H-h-margin),w,h};
      const endX=clamp(x,box.x,box.x+w), endY=clamp(y,box.y,box.y+h);
      const length=Math.hypot(endX-x,endY-y);
      const overlaps=obstacles.filter(r=>overlap(box,r)).length;
      const alignment=exit ? (exit.ux*(endX-x)+exit.uy*(endY-y))/(length||1) : 0;
      const score=overlaps*1000+(length<clearance-.1?300:0)+alignment*clearance+
        (hole.slope && overlap(box,hole.slope)?8:0)+length;
      if(score<cost) {best={box,endX,endY,length};cost=score;}
    }
    const {box,endX,endY,length}=best;
    const ux=(endX-x)/(length||1), uy=(endY-y)/(length||1);
    const ring=Math.min(length,hit.kind==='beam'?8*scale:Math.max(13,9*scale));
    let leader=[x+ux*ring,y+uy*ring,endX,endY];
    if(exit) leader=[...exitArrow(ctx,exit,scale),endX,endY];
    const panel=waterNote?'#723c2d':'#204943';
    const clearSign=acrossCut && labels.length;
    if(clearSign) {
      // The leader can pass behind the painted shoal plaque as the ball's
      // projected landing moves, leaving both the face and the contact clear.
      ctx.save();
      const mask=new Path2D();
      mask.rect(0,0,W,H);
      for(const label of labels) {
        const gap=2*scale;
        mask.rect(label.x-gap,label.y-gap,label.w+2*gap,label.h+2*gap);
      }
      ctx.clip(mask,'evenodd');
    }
    line(ctx,'#fff4ce',leader,3.8*scale);line(ctx,panel,leader,1.8*scale);
    if(clearSign) ctx.restore();
    ctx.fillStyle=panel;ctx.fillRect(box.x,box.y,w,h);
    ctx.strokeStyle='#ffedbc';ctx.lineWidth=1.3*scale;ctx.strokeRect(box.x,box.y,w,h);
    ctx.fillStyle='#fff5d9';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,box.x+w/2,box.y+10.7*scale);
    if(waterNote) ctx.fillText(waterNote,box.x+w/2,box.y+27*scale);
    ctx.restore();
  }

  function wetForecast(ctx,point,scale) {
    ctx.save();ctx.translate(point.x,point.y);ctx.scale(scale,scale);
    const splash=[-6,-4,-2.5,-1,0,-6,2.5,-1,6,-4];
    line(ctx,'#fff1c9',splash,4.5);line(ctx,'#923d29',splash,2);
    oval(ctx,0,0,2.2,1.6,'#923d29','#fff1c9',1);
    ctx.restore();
  }

  function skipForecast(ctx,bounce,landing,scale,stamp,cup) {
    // The dotted line is the second flight's plan view. A carried shot can
    // still roll off the bank, so keep its landing separate from a later splash.
    const dx=landing.x-bounce.x,dy=landing.y-bounce.y,length=Math.hypot(dx,dy);
    const gap=9*scale;
    if(length>gap*2) {
      const route=[bounce.x+dx*gap/length,bounce.y+dy*gap/length,
        landing.x-dx*gap/length,landing.y-dy*gap/length];
      line(ctx,'#fff3cd',route,3.7*scale);
      line(ctx,'#27565a',route,2*scale,[3*scale,3*scale]);
    }
    skipLanding(ctx,landing,scale,stamp,cup);
  }

  function skipLanding(ctx,landing,scale,stamp,cup) {
    if(landing.kind==='splash') {
      wetForecast(ctx,landing,scale);
    } else {
      ctx.save();ctx.translate(landing.x,landing.y);ctx.scale(scale,scale);
      // A full-power skip can touch down on the stamp itself. Keep the
      // diamond outside the brass seal while both remain centred on the lie.
      const onSymbol=[stamp,cup].some(p=>p && Math.hypot(p.x-landing.x,p.y-landing.y)<15);
      const radius=onSymbol ? Math.max(8,18/scale) : 6;
      const diamond=[0,-radius,radius+1,0,0,radius,-radius-1,0,0,-radius];
      line(ctx,'#fff3cd',diamond,4.4);line(ctx,'#24564e',diamond,2.2);
      if(!onSymbol) oval(ctx,0,0,1.7,1.7,'#24564e','#fff3cd',.9);
      ctx.restore();
    }
  }

  function beamForecast(ctx,point,height,scale) {
    const top=point.y-(point.z??height);
    line(ctx,'#492f29',[point.x,point.y,point.x,top],3.3*scale);
    line(ctx,'#ffe1a6',[point.x,point.y,point.x,top],1.5*scale,[3.5*scale,2.5*scale]);
    ctx.save();ctx.translate(point.x,top);ctx.scale(scale,scale);
    polygon(ctx,'#ad4a32',[-6,-4,-2,-2,0,-7,2,-2,6,-4,4,0,7,3,2,3,0,6,-2,3,-7,3,-4,0],'#fff1c9',1.8);
    ctx.restore();
  }

  function groundForecast(ctx,rollout,scale) {
    const samples=rollout.points, end=samples[samples.length-1];
    const wet=rollout.endKind==='splash';
    const color=wet?'#923d29':'#204e4a';
    if(samples.length>1) {
      const track=[];
      for(const point of samples) track.push(point.x,point.y);
      line(ctx,'#fff1c9',track,4.5*scale);
      line(ctx,color,track,2.3*scale);
    }
    if(wet) {
      wetForecast(ctx,end,scale);
      return;
    }
    ctx.save();ctx.translate(end.x,end.y);ctx.scale(scale,scale);
    if(rollout.distance<8*scale) {
      // A checked chip can run less than one device pixel. Keep its stop
      // inside the landing ring, without inventing a visible travel distance.
      oval(ctx,0,0,3.15,3.15,color,'#fff1c9',1.55);
    } else {
      const previous=samples[samples.length-2];
      ctx.rotate(Math.atan2(end.y-previous.y,end.x-previous.x));
      const arrow=[-5,-3.6,0,0,-5,3.6];
      line(ctx,'#fff1c9',arrow,4.2);line(ctx,color,arrow,2.4);
    }
    ctx.restore();
  }
  TL.draw = function draw(canvas,hole,state,view) {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio||1,2);
    const width = Math.max(1,Math.round(box.width*ratio));
    const height = Math.max(1,Math.round(box.height*ratio));
    if(canvas.width!==width || canvas.height!==height) {
      canvas.width=width;canvas.height=height;
    }
    const ctx=canvas.getContext('2d');
    const density=Math.min(3,Math.max(1,Math.ceil(width/W)));
    let cache=charts.get(canvas);
    if(!cache || cache.hole!==hole || cache.density!==density) {
      cache={hole,density,layer:staticChart(hole,density)};
      charts.set(canvas,cache);
    }
    ctx.setTransform(width/W,0,0,height/H,0,0);
    ctx.lineJoin='round';ctx.lineCap='round';
    ctx.drawImage(cache.layer,0,0,W,H);
    const level=Number.isFinite(view.level)?view.level:state.level;
    const markScale=Math.max(1,Math.min(2.4,.78*W/Math.max(1,box.width)));
    const ball = view.ball || state;
    const splash = view.moving && view.impact?.kind === 'splash' &&
      Math.hypot(ball.x-view.impact.x,ball.y-view.impact.y) <= 3 ? view.impact : null;
    if(hole.island==='Homecoming Narrows') narrowsWorks(ctx,hole,state,view.ball);
    const labels=[];
    const visibleImpact=view.impact?.age<impactFrames ? view.impact : null;
    lockworks(ctx,hole,level,!view.moving && !state.holed && view.deckMotion,markScale,
      [view.touchdown,view.waterLanding,view.landingSplash,view.flightTarget,visibleImpact,view.lastContact,state],labels);
    const cup=TL.Links.cupAt ? TL.Links.cupAt(hole,level) : hole.cup;
    // Keep the next landing visible until the ball reaches it. The impact
    // animation takes its place at contact, including the second hop of a skip.
    if(view.flightTarget) {
      const target=view.flightTarget;
      const targetY=target.kind==='beam' ? target.y-(target.z??hole.beam.height) : target.y;
      const exit=chartExit(view.afterBounce ? view.impact : state,target.x,targetY);
      ctx.save();
      ctx.globalAlpha=.85;
      if(exit) exitArrow(ctx,exit,markScale);
      else if(view.afterBounce) skipLanding(ctx,target,markScale,hole.stamp,cup);
      else if(target.kind==='beam') beamForecast(ctx,target,hole.beam.height,markScale);
      else {
        touchdownMark(ctx,target,Math.max(1,box.width));
        if(target.kind==='splash') wetForecast(ctx,target,markScale);
      }
      ctx.restore();
    } else if(splash) {
      const exit=chartExit(view.exitFrom || state,splash.x,splash.y);
      if(exit) exitArrow(ctx,exit,markScale,'#923d29');
    }
    if(view.touchdown && !view.moving && !state.holed) {
      if(view.carryLabel) carryYardage(ctx,view,state,hole,cup,markScale,labels);
      if(view.touchdown.kind==='beam') beamForecast(ctx,view.touchdown,hole.beam.height,markScale);
      else touchdownMark(ctx,view.touchdown,Math.max(1,box.width));
      if(view.touchdown.kind==='skipBounce' && view.waterLanding) {
        skipForecast(ctx,view.touchdown,view.waterLanding,markScale,hole.stamp,cup);
      }
    }
    if(view.lastContact && !view.moving) contactCross(ctx,view.lastContact,[state,cup,hole.stamp,view.touchdown],markScale);
    if(hole.stamp)stamp(ctx,hole.stamp,state.marked);
    pin(ctx,cup,hole.id,(state.qualified && (!hole.hoist || level===1)) || state.holed);
    if(!view.moving && !state.holed && view.club==='chip' && (hole.slope || hole.spinGreen)) {
      if(view.rollout) groundForecast(ctx,view.rollout,markScale);
      else if(view.landingSplash) wetForecast(ctx,view.landingSplash,markScale);
    }
    if((hole.beam || hole.tipDeck) && view.landingSplash && !view.moving && !state.holed) {
      wetForecast(ctx,view.landingSplash,markScale);
    }
    if((hole.causeway || hole.shallow) && view.landingSplash && view.waterLanding?.kind!=='splash' && !view.moving && !state.holed) {
      wetForecast(ctx,view.landingSplash,markScale);
    }
    if(!view.moving&&!state.holed)aim(ctx,state,view,markScale);
    if(view.moving) {
      shotTrail(ctx,view.trail,markScale,splash ? Math.max(0,1-splash.age/8) : 1);
      if(view.impact && !splash) impactMark(ctx,view.impact,markScale);
    }
    if(splash) {
      if(splash.age < 6) {
        ctx.save();
        // The near edge of the water occludes the descending lower hemisphere.
        ctx.beginPath();ctx.rect(0,0,W,ball.y+2*markScale);ctx.clip();
        golfBall(ctx,{...ball,z:-splash.age*1.4*markScale},markScale);
        ctx.restore();
      }
      impactMark(ctx,splash,markScale);
    } else if(!state.holed || view.moving) {
      golfBall(ctx,ball,markScale);
      const b=hole.beam;
      if(b && view.moving && ball.level>0 && ball.level<1 && ball.x>=b.x-6*markScale &&
          ball.x<=b.x+b.w+6*markScale && ball.y<=b.y+b.h && ball.y>=b.y-b.height-6*markScale) {
        // Let the housing pass in front of the ball. The short dashed rim
        // keeps its position legible while the keeper follows it underneath.
        ctx.save();ctx.beginPath();ctx.arc(ball.x,ball.y,6.5*markScale,0,TAU);ctx.clip();
        ctx.globalAlpha=.52;overheadTimbers(ctx,b);ctx.restore();
        ctx.save();ctx.setLineDash([3.5*markScale,3.5*markScale]);
        oval(ctx,ball.x,ball.y,5.6*markScale,5.6*markScale,null,'#314e45',2.7*markScale);
        oval(ctx,ball.x,ball.y,5.6*markScale,5.6*markScale,null,'#fff3c9',1.3*markScale);
        ctx.restore();
      }
    }
  };
})();
