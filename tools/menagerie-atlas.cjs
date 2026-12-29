// Derive CSS clip polygons at build time. Generated sprites are on a 4×3 grid,
// but a horn, tail or glint may fall just outside a regular square. Split the
// gutters along their transparent pixels, keeping each mesh on its own tile.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../midnight-menagerie/assets');
const sets = {
  treats: ['cookie milk candycorn honey spiderjuice sourgrapes donut poprocks bubblegum pepper cloverleaf coins'],
  monsters: [
    "graverat wickwisp sheetsneak madbroom dishgremlin creakychair dustwidow hauntedarmor jackinbox belfrybeast gluttonoven mirrormimic",
    "patchbear tophat chimechild portraithowler shadecat tomegolem chandelierwraith seamreaper masquerade doorwarden rattlebones fogphantom",
    "stranglergloves nestingdoll statichaunt webmother paleknight peeringdark mothermidnight haunt chest shop rest event",
  ],
  pets: [
    "scout inky biscuit beaky tank clover pickles crumb webster toadstool newt murk",
    "buzz ember hoot slinky bandit flutter nutkin jewel duchess puddles chestnut smolder",
    "stuffing luna plume goosey puff ribbon voidkit bonepup crownedtoad oracleowl velvetcollar mirrorlocket",
  ],
  cards: [
    "jab hide bonk pounce loyalfang tailwhip acorn spark peck slobber bump staticfur",
    "spidernip fetch cannonball lanternsweep guarddog blanketfort hiss quickpaws sniffout treattoss squeak catreflex",
    "pocketsand burrow moonfang echobark tangleweb fireflyburst thunderpaw pileon crowswarm snakesqueeze lanternflare stampede",
    "grouphug catnip playdead warmmilk whistle cobwebnet midnightsnack purr boo doubletrouble hedgecurl tinsoldier",
    "softpaws warpaint moonsmash pawflurry ghostchomp finalpounce meteorhairball ninelives hideseek venomfountain petparade cuddlepile",
    "nightvision packtactics guardianspirit fireflycrown echocharm dizzy fright slimeglob nightmare coldspot heavychains deck",
  ],
};

// Approximate the polyline to within two pixels, to keep the CSS small.
function simplify(points) {
  const [a,b] = points[0], [c,d] = points.at(-1);
  let best = Math.hypot(d-b,c-a)*1.8, at = 0;
  for(let i=1;i<points.length-1;i++){
    const [x,y] = points[i], error = Math.abs((y-b)*(c-a) - (x-a)*(d-b));
    if(error > best){ best = error; at = i; }
  }
  if(!at) return [points[0],points.at(-1)];
  return [...simplify(points.slice(0,at+1)).slice(0,-1),...simplify(points.slice(at))];
}
function gutter(source, x0, y0, vertical) {
  const {data,info:{width:w,height:h}} = source;
  const length = vertical ? h/3 : w/4;
  const band = Math.floor(length*.185);
  const pos = (i,k)=>vertical ? [x0+k,y0+i] : [x0+i,y0+k];
  if(vertical ? x0===0 || x0===w : y0===0 || y0===h) return [pos(0,0),pos(length,0)];
  const trace = [], costs = new Float64Array(2*band+1).fill(Infinity);
  costs[band] = 0;
  for(let i=1;i<=length;i++){
    const next = costs.slice(), prev = new Int16Array(costs.length);
    const [x,y] = pos(i,0);
    const alpha = k => {
      const xx=vertical?x+k:x, yy=vertical?y:y+k;
      return xx<0||xx>=w||yy<0||yy>=h?0:Math.max(0,data[yy*w+xx]-12);
    };
    for(let j=0;j<costs.length;j++){
      let best = costs[j], pick = j;
      for(let k=Math.max(j-3,0);k<=Math.min(costs.length-1,j+3);k++){
        const value=costs[k]+Math.abs(j-k)*2;
        if(value < best){pick=k;best=value;}
      }
      const k=j-band;
      const opacity=alpha(k)+alpha(k-1)+.4*(alpha(k-2)+alpha(k+1))+.1*(alpha(k-3)+alpha(k+2));
      next[j]=best+Math.abs(k)*.23+opacity*18;
      prev[j]=pick;
    }
    trace.push(prev);costs.set(next);
  }
  const points=[];
  let current=band;
  for(let i=length;i>0;i--){
    points.push(pos(i,current-band));
    current=trace[i-1][current];
  }
  points.push(pos(0,0));
  return simplify(points.reverse());
}

async function main(){
  const css=[
    '/* Built with tools/menagerie-atlas.cjs. Geometry follows the silhouettes. */',
    '.sigil{display:inline-block;flex:none;position:relative;width:1em;height:1em;vertical-align:middle;isolation:isolate;pointer-events:none}',
    '.sigil::before{content:"";position:absolute;inset:-18%;background-repeat:no-repeat;background-size:294.117647% 220.588235%}'
  ];
  for(const [series,lists] of Object.entries(sets)){
    for(const [i,list] of lists.entries()){
      const sheet=series+(i+1),file=sheet+'.webp';
      if(!fs.existsSync(path.join(root,file))) throw Error('Missing '+file);
      const pixels=await sharp(path.join(root,file)).extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
      const {width,height}=pixels.info, size=width/4;
      if(!Number.isInteger(size)||height!==size*3) throw Error('Expected a 4×3 square grid in '+file);
      list.split(' ').forEach((id,index)=>{
        const x=(index%4)*size,y=Math.floor(index/4)*size;
        const outline=[
          ...gutter(pixels,x,y,false).slice(0,-1),
          ...gutter(pixels,x+size,y,true).slice(0,-1),
          ...gutter(pixels,x,y+size,false).reverse().slice(0,-1),
          ...gutter(pixels,x,y,true).reverse().slice(0,-1)
        ];
        const pct=n=>Number(n.toFixed(3))+'%';
        const coord=d=>pct((d/size+.18)/1.36*100);
        const polygon=outline.map(([u,v])=>coord(u-x)+' '+coord(v-y)).join(',');
        const position=pct((x/size-.18)/2.64*100)+' '+pct((y/size-.18)/1.64*100);
        css.push('.sigil[data-id="'+id+'"]::before{background-image:url('+file+');background-position:'+position+';clip-path:polygon('+polygon+')}');
      });
    }
  }
  fs.writeFileSync(path.join(root,'sigils.css'),css.join('\n')+'\n');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
