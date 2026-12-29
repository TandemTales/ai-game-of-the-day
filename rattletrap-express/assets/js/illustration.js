(function(R){
  'use strict';
  // The atlas rectangles describe ink, not collisions. All anchors are
  // supplied by the simulation or by the platform that owns a decoration.
  const atlas={};
  function sheet(name,frames){
    for(const [key,rect] of Object.entries(frames))atlas[key]=[name,...rect];
  }
  sheet('pip',{
    idle:[37,13,373,251], blink:[468,14,368,250],
    bound:[884,28,391,226], stride:[1338,27,383,227],
    leap:[46,313,380,251], rise:[473,283,373,259],
    soar:[882,312,396,191], plunge:[1320,340,372,211],
    shell:[109,628,223,217], curl:[538,622,222,223],
    cling:[924,571,261,306], brake:[1294,591,384,257]
  });
  sheet('railcars',{
    redCar:[30,99,710,245], mailCar:[800,99,710,245],
    baggage:[27,394,710,245], amberCar:[800,394,710,245],
    engine:[40,673,690,292], trolley:[805,743,691,215]
  });
  sheet('depot',{
    depot:[4,34,448,428], chalet:[457,28,405,432], barn:[876,45,400,422],
    crane:[1290,43,389,414], crate:[57,539,324,359], wall:[492,507,278,400],
    sack:[856,519,345,387], spring:[1313,519,295,380]
  });
  sheet('machines',{
    wheel:[34,35,341,333], skip:[420,80,316,267], hook:[802,40,312,323],
    kicker:[1182,35,310,322], plug:[4,400,390,217], drum:[438,392,211,253],
    beetle:[684,416,440,197], briar:[1145,416,387,200],
    handcar:[33,673,334,306], piston:[413,698,324,260],
    hatch:[766,701,365,253], pedal:[1180,701,307,255]
  });
  sheet('hardware',{
    diamond:[100,29,347,357], hub:[584,23,367,370], stand:[1082,22,381,365],
    greenPlate:[31,451,472,121], goldPlate:[533,451,470,121], bluePlate:[1033,451,472,121],
    coil:[157,635,235,363], post:[695,631,147,367], pistonPost:[1188,620,180,377]
  });
  sheet('crossings',{
    current:[18,42,1500,168], eddy:[330,749,502,232], breaker:[851,746,654,236],
    caisson:[42,770,264,211], glacier:[8,281,1520,168],
    iceLip:[755,281,773,168], iceBreak:[12,281,718,168],
    trailSign:[39,493,477,209], dangerSign:[571,493,491,209],
    barricade:[1124,505,365,203]
  });
  sheet('suspension',{
    sheave:[16,14,319,335], tower:[16,348,319,648], liftPost:[339,15,157,981],
    carriageHanger:[667,16,372,403], clamp:[1176,130,206,204],
    jewelBeetle:[575,457,838,272], saddleRim:[676,458,565,21],
    gossamer:[503,791,512,157], nameplate:[1044,788,469,164]
  });
  sheet('bridges',{
    wood:[27,53,840,193], woodSpan:[52,53,321,193],
    oak:[58,366,66,43], pine:[294,366,65,43],
    steel:[910,53,837,190], rail:[34,317,826,96],
    snow:[905,280,844,160], honey:[22,481,856,156], hay:[898,481,852,157],
    copper:[29,682,840,169], iron:[909,688,838,161]
  });
  sheet('trim',{
    pear:[3,13,423,277], cactus:[456,0,406,298], poppy:[891,1,425,290],
    gold:[0,305,423,286], quartz:[442,302,432,284], boxes:[886,291,430,307],
    daisies:[9,602,409,273], canopy:[439,597,434,288], hive:[879,599,441,267],
    fir:[9,878,403,314], boulder:[429,887,448,304], lupine:[890,888,425,301]
  });
  sheet('wilds',{
    cottonwood:[25,0,724,338], blossom:[785,7,735,315],
    yucca:[10,339,748,315], shale:[780,333,750,317],
    amethyst:[13,674,704,335], quail:[729,664,804,344]
  });
  sheet('insignia',{
    ticket:[22,93,353,218], wing:[389,90,369,225], medal:[781,28,314,320],
    flag:[1127,24,311,323], roll:[5,383,382,296], jump:[440,366,270,327],
    watch:[754,349,285,353], hat:[1071,385,373,286], lantern:[54,688,271,388],
    sock:[373,711,360,363], emblem:[745,702,296,378], badge:[1090,716,334,346]
  });
  sheet('campers',{
    cub:[2,224,353,533], squirrel:[357,225,347,528], bunny:[647,156,364,599],
    raccoon:[960,236,415,521], conductor:[1377,120,382,639]
  });
  sheet('structures',{
    trestle:[13,14,397,378], gantry:[443,23,379,372], pier:[862,2,380,393],
    window:[24,428,380,361], bales:[427,423,411,363], trapdoor:[861,429,379,358],
    timber:[123,809,175,420], cylinder:[500,815,258,412], chevrons:[865,825,374,393]
  });
  sheet('effects',{
    dust:[2,41,414,349], impact:[421,3,410,402], steam:[846,6,408,403],
    splash:[0,423,414,391], arc:[423,415,400,396], powder:[838,419,416,388],
    streak:[10,832,406,408], confetti:[420,837,410,416], star:[832,825,404,416]
  });
  sheet('badges',{
    pin0:[14,4,473,480], pin1:[527,4,473,480], pin2:[1039,4,473,480],
    pin3:[14,510,473,480], pin4:[525,510,473,480], pin5:[1038,510,473,480]
  });
  sheet('details',{
    release:[98,24,344,324], set:[579,25,353,322], fan:[1106,10,349,338],
    sled:[8,477,502,132], broken:[524,373,487,301], point:[1036,430,488,186],
    wax:[56,691,380,320], draft:[510,711,506,265], stop:[1038,775,489,164]
  });
  const toys=[
    [27,2,231,276],[272,2,288,276],[571,8,239,271],[840,0,277,280],
    [16,280,249,278],[246,286,330,279],[577,281,239,283],[831,280,281,279],
    [0,562,274,269],[275,570,283,265],[560,568,258,264],[817,562,305,268],
    [0,833,251,270],[278,835,267,270],[523,837,318,265],[841,832,281,273],
    [19,1106,249,296],[276,1116,246,286],[522,1107,315,295],[843,1108,267,294]
  ];
  toys.forEach((rect,i)=>{atlas[R.tracks[i].toy]=['toys',...rect];});
  // A few silhouettes interlock on the source sheets. Each row lists
  // left, right and bottom in sheet pixels, from the top of its frame.
  const cuts={
    squirrel:[[357,704,535],[357,669,610],[357,647,753]],
    bunny:[[704,1011,322],[704,958,535],[669,958,610],[647,958,755]],
    raccoon:[[1011,1375,322],[960,1375,757]],
    Spike:[[16,265,418],[16,238,558]], Coal:[[265,576,418],[246,576,565]],
    Tug:[[278,523,972],[278,545,1105]], Rivet:[[523,841,972],[545,841,1102]]
  };
  const scenes=[
    'junction','crossing','farm','dusk','mesa','tunnel','pit','shaft',
    'heights','mill','flight','hive','pass','wind','ravine','race','summit','chute','boiler','terminal'
  ];
  const files=new Map();
  const sheets=new Set(Object.values(atlas).map(frame=>frame[0]));
  const decoded=new WeakMap();
  // The opening art travels in one small sheet as well as the full files.
  // Same source and anchors at both resolutions. The file edition already
  // has the entire set of full sheets, so it can skip this download.
  const opening={
    junction:[1983,793],pip:[1725,912],insignia:[1448,1086],sandstone:[1774,887],
    railcars:[1536,1024],bridges:[1774,887],hardware:[1536,1024],depot:[1682,935],
    wilds:[1536,1024],trim:[1320,1192],effects:[1254,1254],toys:[1122,1402]
  };
  const previews=new Map();
  const sharpening=new WeakSet();
  const upgrades=[];
  let inflight=0;
  function upgrade(){
    // Let the first background and rider sharpen first. Avoid groups of
    // large alpha sheets all finishing and decoding on the same frame.
    const first=files.get('departure');
    if(!first?.complete)return;
    while(upgrades.length && inflight<2){
      const [img,request]=upgrades.shift();
      inflight++;
      img.onload=img.onerror=()=>{
        img.onload=img.onerror=null;
        inflight--;upgrade();
      };
      request();
    }
  }
  function preview(name){
    const page=files.get('departure');
    if(!page?.complete || !page.naturalWidth || !opening[name])return null;
    if(!previews.has(name)){
      const i=Object.keys(opening).indexOf(name);
      const tile=document.createElement('canvas');
      const [width,height]=opening[name].map(n=>Math.ceil(n/10)*2);
      tile.width=width;tile.height=height;
      tile.getContext('2d',{willReadFrequently:true}).drawImage(page,
        i%4*400,Math.floor(i/4)*288,width,height,0,0,width,height);
      previews.set(name,tile);
    }
    return previews.get(name);
  }
  const src=name=>'assets/art/'+name+'.webp';
  function load(name){
    if(!files.has(name)){
      const img=new Image();
      files.set(name,img);
      img.decoding='async';
      if(name==='departure')img.fetchPriority='high';
      else if(files.has('departure') && opening[name] && !['pip','sandstone','junction'].includes(name))
        img.fetchPriority='low';
      // Some browsers defer the expensive first draw of a large sheet
      // until the first bridge, coach or toy enters the camera. Prepare
      // that source while the player is still approaching it. Keep the
      // ordinary image available immediately and on unsupported browsers.
      // Prepare the reunion paintings too, before the first gift is shown.
      if((sheets.has(name)||opening[name]||name==='postcards'||name==='arrival') &&
          typeof createImageBitmap==='function'){
        img.addEventListener('load',()=>{
          sharpening.add(img);
          createImageBitmap(img).then(bitmap=>{
            decoded.set(img,bitmap);sharpening.delete(img);
          },()=>sharpening.delete(img));
        },{once:true});
      }
      const first=files.get('departure');
      const request=()=>{
        img.src=src(name);
        if(img.decode)img.decode().catch(()=>{});
      };
      if(first===img){
        img.onload=img.onerror=upgrade;
        request();
      }else if(first && opening[name]){
        upgrades.push([img,request]);upgrade();
      }else request();
    }
    return files.get(name);
  }
  function ready(name,icon=false){
    const img=load(name);
    if(!img.complete || !img.naturalWidth)return preview(name);
    // A newly arrived image need not block a frame on its first decode.
    // One-shot icon paints are triggered by load and need the final pixels.
    if(!icon && sharpening.has(img))return preview(name)||img;
    if(previews.size)previews.delete(name);
    return decoded.get(img)||img;
  }
  function prepare(i){
    const early=document.getElementById('departure');
    if(early)load('departure');
    // Retain only the active vista and its neighbours. The browser can
    // retrieve a previously visited stage from its own compressed cache.
    for(let j=0;j<scenes.length;j++)if(Math.abs(j-i)>1)files.delete(scenes[j]);
    load(scenes[i]);load('pip');
    if(i<5)load('sandstone');
    // Connection pools can queue this behind several large sprite sheets.
    // A player can reach the baggage cars in just six seconds.
    if(!i && early)load(scenes[1]);
    for(const name of ['insignia','railcars','toys','bridges','hardware','trim','depot','effects'])load(name);
    if(i<8)load('wilds');
    if([4,16,17,19].includes(i))load('crossings');
    if([10,11,12,13,15,18,19].includes(i))load('suspension');
    if(i>=2)load('structures');
    if([3,9,13,14,15,17].includes(i))load('details');
    if(i>=2)load('machines');
    if(i===19){
      load('arrival');load('campers');
      if(!R.troupe?.ready('pip'))load('pipfull158');
    }else files.delete('pipfull158');
    if(i!==19&&i%4===3)load('postcards');
  }
  function approach(i){
    if(i+1<scenes.length)load(scenes[i+1]);
  }
  const pending=new WeakMap();
  // Book pages may be opened directly from an old save, before a single
  // level has been drawn. Repaint once and only for the current page.
  function painting(canvas,names,draw){
    const missing=names.filter(name=>!ready(name));
    if(!missing.length){
      pending.delete(canvas);
      return true;
    }
    let request=pending.get(canvas);
    if(!request||request.key!==names.join()){
      request={key:names.join()};
      pending.set(canvas,request);
      Promise.all(missing.map(name=>load(name).decode())).then(()=>{
        if(pending.get(canvas)===request)request.draw();
      }).catch(()=>{}); // Keep the vector version if a file is unavailable.
    }
    request.draw=draw;
    return false;
  }
  // Feather the glow at the edge of each effect once. The puffs and arcs
  // share this cache as they expand, rotate and fade through a burst.
  const effects=new Map();
  function effect(name,img,u,v,sw,sh){
    if(!effects.has(name)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=256;
      const ctx=tile.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(img,u,v,sw,sh,0,0,256,256);
      const mask=ctx.createRadialGradient(128,128,72,128,128,128);
      mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;
      ctx.fillRect(0,0,256,256);
      effects.set(name,tile);
    }
    return effects.get(name);
  }
  // Cache a fine sunlit edge and a dark lower edge once per pose. The
  // same silhouette reads against both the brass boiler and bright clouds.
  const poses=new Map();
  function rider(name,img,u,v,w,h){
    if(!poses.has(name)){
      const tile=document.createElement('canvas');
      tile.width=w+24;tile.height=h+24;
      const ctx=tile.getContext('2d');
      ctx.shadowColor='#27091ae0';ctx.shadowBlur=9;ctx.shadowOffsetY=4;
      ctx.drawImage(img,u,v,w,h,12,12,w,h);
      ctx.shadowColor='#ffdc87';ctx.shadowBlur=4;ctx.shadowOffsetY=-3;
      ctx.drawImage(img,u,v,w,h,12,12,w,h);
      poses.set(name,tile);
    }
    return poses.get(name);
  }
  function sprite(ctx,name,x,y,w,h,ax=0,ay=0,icon=false){
    const frame=atlas[name], img=frame&&ready(frame[0],icon);
    if(!img)return false;
    const [,u,v,sw,sh]=frame;
    if(!h)h=w*sh/sw;
    if(img===previews.get(frame[0])){
      // Keep transient thumbnails out of the full-size rim and glow caches.
      const [width,height]=opening[frame[0]],sx=img.width/width,sy=img.height/height;
      ctx.drawImage(img,u*sx,v*sy,sw*sx,sh*sy,x-w*ax,y-h*ay,w,h);
    }else if(frame[0]==='pip'){
      const padX=w*12/sw,padY=h*12/sh;
      ctx.drawImage(rider(name,img,u,v,sw,sh),x-w*ax-padX,y-h*ay-padY,w+2*padX,h+2*padY);
    }else if(cuts[name]){
      ctx.save();
      ctx.translate(x-w*ax,y-h*ay);ctx.scale(w/sw,h/sh);ctx.translate(-u,-v);
      ctx.beginPath();
      let top=v;
      for(const [left,right,bottom] of cuts[name]){
        ctx.rect(left,top,right-left,bottom-top);
        top=bottom;
      }
      ctx.clip();
      ctx.drawImage(img,u,v,sw,sh,u,v,sw,sh);
      ctx.restore();
    }else if(frame[0]==='effects')ctx.drawImage(effect(name,img,u,v,sw,sh),x-w*ax,y-h*ay,w,h);
    else ctx.drawImage(img,u,v,sw,sh,x-w*ax,y-h*ay,w,h);
    return true;
  }
  function icon(canvas,name,faded=false){
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    const version=canvas.dataset.portrait=name+faded;
    ctx.clearRect(0,0,w,h);
    if(!atlas[name])return;
    const [sheet,,,sw,sh]=atlas[name], img=load(sheet);
    const scale=Math.min(w/sw,h/sh);
    function draw(){
      if(canvas.dataset.portrait!==version)return;
      ctx.clearRect(0,0,w,h);ctx.save();
      if(faded){ctx.globalAlpha=.62;ctx.filter='grayscale(90%)';}
      sprite(ctx,name,w*.5,h*.5,sw*scale,sh*scale,.5,.5,true);
      ctx.restore();
    }
    const early=files.get('departure');
    if(!img.complete || !img.naturalWidth){
      img.addEventListener('load',draw,{once:true});
      if(early && !early.complete && opening[sheet])early.addEventListener('load',draw,{once:true});
    }
    draw();
  }
  // Keep a single raster per lighting palette. Drawing the same soft light
  // through a new clip, rotation or scale should not compile another
  // radial gradient in the middle of a jump. Radius is in world pixels.
  const lights=new Map();
  function light(ctx,x,y,r,center,edge,mid,stop=.5,inner=0){
    const key=[center,edge,mid,stop,inner].join();
    if(!lights.has(key)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=192;
      const brush=tile.getContext('2d',{willReadFrequently:true});
      const g=brush.createRadialGradient(96,96,inner*96,96,96,96);
      g.addColorStop(0,center);
      if(mid)g.addColorStop(stop,mid);
      g.addColorStop(1,edge);
      brush.fillStyle=g;
      brush.fillRect(0,0,192,192);
      lights.set(key,tile);
    }
    ctx.drawImage(lights.get(key),x-r,y-r,r*2,r*2);
  }
  R.gallery={sprite,icon,ready,prepare,approach,painting,scenes,opening,src,light,drop:name=>files.delete(name)};
})(window.RX);
