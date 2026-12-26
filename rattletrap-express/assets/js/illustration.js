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
  sheet('bridges',{
    wood:[27,53,840,193], steel:[910,53,837,190], rail:[34,317,826,96],
    snow:[905,280,844,160], honey:[22,481,856,156], hay:[898,481,852,157],
    copper:[29,682,840,169], iron:[909,688,838,161]
  });
  sheet('trim',{
    pear:[3,13,423,277], cactus:[456,0,406,298], poppy:[891,1,425,290],
    gold:[0,305,423,286], quartz:[442,302,432,284], boxes:[886,291,430,307],
    daisies:[9,602,409,273], canopy:[439,597,434,288], hive:[879,599,441,267],
    fir:[9,878,403,314], boulder:[429,887,448,304], lupine:[890,888,425,301]
  });
  sheet('insignia',{
    ticket:[22,93,353,218], wing:[389,90,369,225], medal:[781,28,314,320],
    flag:[1127,24,311,323], roll:[5,383,382,296], jump:[440,366,270,327],
    watch:[754,349,285,353], hat:[1071,385,373,286], lantern:[54,688,271,388],
    sock:[373,711,360,363], emblem:[745,702,296,378], badge:[1090,716,334,346]
  });
  sheet('campers',{
    cub:[2,224,353,533], squirrel:[357,225,335,528], bunny:[695,161,260,593],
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
    pin0:[20,10,460,467], pin1:[534,10,461,467], pin2:[1046,10,462,467],
    pin3:[20,516,461,467], pin4:[533,516,461,467], pin5:[1045,516,463,467]
  });
  sheet('details',{
    release:[98,24,344,324], set:[579,25,353,322], fan:[1106,10,349,338],
    sled:[8,477,502,132], broken:[524,373,487,301], point:[1036,430,488,186],
    wax:[56,691,380,320], draft:[510,711,506,265], stop:[1038,775,489,164]
  });
  const toys=[
    [27,2,231,276],[272,2,288,276],[571,8,239,271],[840,0,277,280],
    [16,280,242,278],[256,286,320,279],[577,281,239,283],[831,280,281,279],
    [0,562,274,269],[275,570,283,265],[560,568,258,264],[817,562,305,268],
    [0,833,251,270],[278,835,256,270],[534,837,307,265],[841,832,281,273],
    [19,1106,249,296],[276,1116,246,286],[522,1107,315,295],[843,1108,267,294]
  ];
  toys.forEach((rect,i)=>{atlas[R.tracks[i].toy]=['toys',...rect];});
  const scenes=[
    'junction','crossing','farm','dusk','mesa','tunnel','pit','shaft',
    'heights','mill','flight','hive','pass','wind','ravine','race','summit','chute','boiler','terminal'
  ];
  const files=new Map();
  function load(name){
    if(!files.has(name)){
      const img=new Image();
      files.set(name,img);
      img.src='assets/art/'+name+'.webp';
    }
    return files.get(name);
  }
  function ready(name){
    const img=load(name);
    return img.complete && img.naturalWidth ? img : null;
  }
  function prepare(i){
    // Retain only the active vista and its neighbours. The browser can
    // retrieve a previously visited stage from its own compressed cache.
    for(let j=0;j<scenes.length;j++)if(Math.abs(j-i)>1)files.delete(scenes[j]);
    for(const name of [scenes[i],'pip','insignia','railcars','toys','bridges','trim','depot','effects'])load(name);
    if(i<5)load('sandstone');
    if(i>=2)load('structures');
    if([3,9,13,14,15,17].includes(i))load('details');
    if(i>=2)load('machines');
    if(i===19){load('arrival');load('campers');}
    else if(i%4===3)load('postcards');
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
      const ctx=tile.getContext('2d');
      ctx.drawImage(img,u,v,sw,sh,0,0,256,256);
      const mask=ctx.createRadialGradient(128,128,72,128,128,128);
      mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;
      ctx.fillRect(0,0,256,256);
      effects.set(name,tile);
    }
    return effects.get(name);
  }
  function sprite(ctx,name,x,y,w,h,ax=0,ay=0){
    const frame=atlas[name], img=frame&&ready(frame[0]);
    if(!img)return false;
    const [,u,v,sw,sh]=frame;
    if(!h)h=w*sh/sw;
    if(frame[0]==='effects')ctx.drawImage(effect(name,img,u,v,sw,sh),x-w*ax,y-h*ay,w,h);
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
    if(!img.complete){
      img.addEventListener('load',()=>{if(canvas.dataset.portrait===version)icon(canvas,name,faded);},{once:true});
      return;
    }
    ctx.save();
    if(faded){ctx.globalAlpha=.62;ctx.filter='grayscale(90%)';}
    sprite(ctx,name,w*.5,h*.5,sw*scale,sh*scale,.5,.5);
    ctx.restore();
  }
  R.gallery={sprite,icon,ready,prepare,approach,painting,scenes};
})(window.RX);
