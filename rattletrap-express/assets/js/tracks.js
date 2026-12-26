(function (R) {
  'use strict';
  // [world x, height at the feet]. Roof lips use the same samples as the renderer.
  const hill = [[-80,207],[170,207],[240,222],[350,270],[500,365],[610,416],[690,430],
    [965,430],[1020,425],[1070,410],[1120,384],[1165,347],[1200,307]];
  function spring(x,y,tail=0) {
    return {kind:'spring',x:x-106,w:212+tail,points:[[x-106,y-9],[x+106+tail,y+9+tail*9/106]]};
  }
  R.tracks = [
    {
      name:'Catch the caboose', region:'Rustbucket Junction', toy:'Teddy',
      start:125, end:3495, pickup:[2900,169], checkpoint:[2480,350,2],
      platforms:[
        {kind:'hill', x:-80, w:1280, points:hill, launch:true},
        {kind:'station', x:1460, w:560, y:320},
        {kind:'bank', x:2270, w:635, y:350},
        {kind:'path', x:960, w:2700, y:483},
        {kind:'train', x:3110, w:460, y:331, swing:52, rate:1.7}
      ],
      impacts:[
        {kind:'wall', on:0, offset:820, h:190},
        {kind:'crate', on:1, offset:310, h:68},
        {kind:'drum', on:1, offset:495, h:18}
      ]
    },
    {
      name:'Special delivery', region:'Rustbucket Junction', toy:'Patches',
      start:105, end:3120, pickup:[1970,136], checkpoint:[1480,305,2],
      platforms:[
        {kind:'train', x:-80, w:650, y:338},
        {kind:'train', x:730, w:490, y:290, swing:42, rate:1.8},
        {kind:'train', x:1370, w:480, y:305, swing:-35, rate:1.8},
        {kind:'train', x:2000, w:510, y:347, swing:39, rate:2.3},
        {kind:'mail', x:2680, w:510, y:295, swing:-34, rate:2.3}
      ],
      impacts:[
        {kind:'crate', on:0, offset:395, h:56},
        {kind:'crate', on:1, offset:330, h:56},
        {kind:'crate', on:2, offset:318, h:56}
      ]
    },
    {
      name:'Hayloft dive', region:'Rustbucket Junction', toy:'Peep',
      faces:[{x:1620,top:255,bottom:452,optional:true,before:85,after:35}],
      start:110, end:2370, pickup:[1885,260], checkpoint:[1220,452,1],
      platforms:[
        {kind:'loft', x:-80, w:1480, y:245},
        {kind:'rail', x:500, w:1290, y:452},
        {kind:'roof', x:1410, w:550, y:255},
        {kind:'train', x:1980, w:470, y:360, swing:38, rate:1.9}
      ],
      impacts:[
        {kind:'crate', on:0, offset:400, h:56},
        {kind:'floor', on:0, offset:980, w:360},
        {kind:'crate', on:1, offset:945, h:56}
      ]
    },
    {
      name:'Drum roll', region:'Rustbucket Junction', toy:'Scout',
      start:110, end:2240, pickup:[1120,195], checkpoint:[310,390,0],
      platforms:[
        {kind:'bank', x:-80, w:700, y:390},
        {kind:'path', x:480, w:1420, y:504},
        spring(930,435), spring(1300,360), spring(1670,285),
        {kind:'cart', x:1920, w:405, y:210, swing:38, rate:2, lever:206}
      ],
      impacts:[2,3,4].map(on=>({kind:'spring',on,offset:106,h:10}))
    },
    {
      name:'Washout wall', region:'Pickaxe Mesa', toy:'Spike',
      start:110, end:2650, pickup:[2165,77], checkpoint:[1160,450,2],
      faces:[{x:690,top:260,bottom:450},{x:1960,top:260,bottom:480}],
      honeyFaces:[{x:1400,top:280,bottom:450,optional:true,before:72,after:22}],
      strips:[[1540,450,100],[1900,260,110]],
      platforms:[
        {kind:'bank',x:-80,w:800,y:450},
        {kind:'shelf',x:415,w:495,y:260},
        {kind:'bank',x:800,w:850,y:450},
        {kind:'shelf',x:1685,w:355,y:260},
        {kind:'honeyroof',x:1630,w:305,y:210},
        {kind:'train',x:2300,w:440,y:300,swing:28,rate:1.4}
      ],
      impacts:[
        {kind:'kick',on:0,offset:770},
        {kind:'crate',on:2,offset:530,h:64},
        {kind:'kick',on:3,offset:275}
      ]
    },
    {
      name:'Ore rush', region:'Pickaxe Mesa', toy:'Coal',
      start:110, end:3340, pickup:[815,266], checkpoint:[1330,444,2],
      wheel:{radius:104,y:340,speed:465},
      strips:[[400,444,125],[775,444,65],[1870,444,135],[2610,444,80]],
      platforms:[
        {kind:'rail',x:-80,w:930,y:444},
        {kind:'shelf',x:670,w:315,y:302},
        {kind:'rail',x:1040,w:980,y:444},
        {kind:'rail',x:2220,w:480,y:444},
        {kind:'train',x:2930,w:480,y:365,swing:32,rate:2.1}
      ],
      impacts:[
        {kind:'crate',on:0,offset:380,h:60},
        {kind:'crate',on:2,offset:535,h:60},
        {kind:'crate',on:3,offset:210,h:60}
      ]
    },
    {
      name:'Tip the skips', region:'Pickaxe Mesa', toy:'Gizmo',
      gold:[200,335],
      start:110, end:2890, pickup:[1240,170], checkpoint:[1760,426,3],
      strips:[[395,380,135],[1050,380,105]],
      platforms:[
        {kind:'rail',x:-80,w:665,y:380},
        {kind:'skip',x:800,w:400,y:380,mark:0,tilt:-.27},
        {kind:'skip',x:1210,w:450,y:365,mark:1,tilt:.27},
        {kind:'ramp',x:1660,w:480,y:426,launch:true,
          points:[[1660,426],[1880,426],[1980,403],[2070,357],[2140,290]]},
        {kind:'train',x:2410,w:530,y:215,swing:32,rate:1.9}
      ],
      impacts:[
        {kind:'tip',on:1,offset:100},
        {kind:'tip',on:2,offset:338},
        {kind:'crate',on:3,offset:210,h:60}
      ]
    },
    {
      name:'Sky high', region:'Pickaxe Mesa', toy:'Sunny',
      start:110, end:2500, pickup:[1970,128], checkpoint:[1470,312,2],
      strips:[[455,425,110],[1010,425,95],[1710,312,135]],
      platforms:[
        {kind:'rail',x:-80,w:735,y:425},
        {kind:'bucket',x:800,w:380,y:425,swing:65,rate:2.3},
        {kind:'shelf',x:1315,w:580,y:312},
        {kind:'train',x:2050,w:520,y:245,swing:27,rate:1.8}
      ],
      impacts:[
        {kind:'crate',on:0,offset:380,h:60},
        {kind:'catch',on:1,offset:190},
        {kind:'skylight',on:0,offset:1260,y:267,w:410}
      ]
    },
    {
      name:'Honey wall high', region:'Honeycomb Heights', toy:'Nectar',
      gold:[125,180],
      start:110, end:2490, pickup:[1940,-30], checkpoint:[1150,288,1],
      honeyFaces:[{x:625,top:275,bottom:425},{x:1190,top:135,bottom:288}],
      thorns:[[1250,150,482],[1840,235,482]],
      strips:[[1715,145,100]],
      platforms:[
        {kind:'hive',x:-80,w:810,y:425},
        {kind:'hive',x:780,w:470,y:288},
        {kind:'hive',x:1400,w:440,y:145},
        {kind:'train',x:2075,w:460,y:228,swing:27,rate:1.8}
      ],
      impacts:[
        {kind:'honey',on:0,offset:705},
        {kind:'crate',on:1,offset:335,h:56},
        {kind:'honey',on:1,offset:410}
      ]
    },
    {
      name:'Wax drum run', region:'Honeycomb Heights', toy:'Buttons',
      start:110, end:2500, pickup:[1930,245], checkpoint:[1175,410,1],
      wax:[[330,198,420],[650,208,420],[1500,198,410]],
      thorns:[[990,130,485],[1830,205,485]],
      strips:[[862,420,118],[1700,410,125]],
      platforms:[
        {kind:'rail',x:-80,w:1070,y:420},
        {kind:'rail',x:1120,w:710,y:410},
        {kind:'train',x:2035,w:520,y:335,swing:24,rate:2}
      ],
      impacts:[
        {kind:'waxdrum',on:0,offset:390},
        {kind:'waxdrum',on:0,offset:710},
        {kind:'waxdrum',on:1,offset:360}
      ]
    },
    {
      name:'Beetle backstairs', region:'Honeycomb Heights', toy:'Thimble',
      gold:[180,320],
      start:110, end:2770, pickup:[2286,65], checkpoint:[1540,290,3],
      strips:[[400,430,100],[1645,290,70]],
      thorns:[[660,760,525],[1795,480,525]],
      platforms:[
        {kind:'hive',x:-80,w:740,y:430},
        {kind:'beetle',x:778,w:250,y:402,lift:21,swing:17,rate:2.3},
        {kind:'beetle',x:1120,w:275,y:335,lift:20,swing:14,rate:2,phase:1},
        {kind:'hive',x:1420,w:375,y:290},
        {kind:'beetle',x:1945,w:245,y:239,lift:20,swing:14,rate:2.1,phase:2},
        {kind:'train',x:2280,w:535,y:180,swing:25,rate:1.7,hanging:true}
      ],
      impacts:[1,2,4].map(on=>({kind:'beetle',on,offset:95}))
    },
    {
      name:'Drop the hive', region:'Honeycomb Heights', toy:'Pollen',
      start:110, end:2490, pickup:[2110,298], checkpoint:[722,412,0],
      strips:[[905,412,65]],
      thorns:[[1050,140,560],[1955,88,575]],
      platforms:[
        {kind:'hive',x:-80,w:1130,y:412},
        {kind:'hivedrop',x:1190,w:765,y:340,drop:140,dropTime:.95,strip:[665,75]},
        {kind:'train',x:2043,w:495,y:500,swing:19,rate:1.7}
      ],
      impacts:[
        {kind:'waxplug',on:0,offset:430,h:59},
        {kind:'waxplug',on:0,offset:704,h:64},
        {kind:'waxplug',on:1,offset:276,h:69}
      ]
    },
    {
      name:'Freight hook crossing', region:'Highwire Pass', toy:'Wicket',
      start:110, end:3500, pickup:[2950,139], checkpoint:[2010,330,3],
      strips:[[395,420,60],[2115,330,70]],
      platforms:[
        {kind:'rail',x:-80,w:660,y:420},
        {kind:'hook',x:745,w:310,y:395,swing:35,rate:1.9,strip:[200,55]},
        {kind:'hook',x:1280,w:310,y:360,swing:-42,rate:2.1,strip:[190,60]},
        {kind:'rail',x:1810,w:480,y:330},
        {kind:'hook',x:2440,w:310,y:305,swing:39,rate:2.3,strip:[200,55]},
        {kind:'train',x:3000,w:550,y:357,swing:42,rate:1.8}
      ],
      impacts:[1,2,4].map(on=>({kind:'hook',on,offset:83}))
    },
    {
      name:'Upside down draft', region:'Highwire Pass', toy:'Tug',
      gold:[185,275],
      start:110, end:2600, pickup:[2090,210], checkpoint:[910,435,1],
      wind:{left:665,right:860,bottom:375},
      inversion:{left:1110,right:1910,y:160},
      platforms:[
        {kind:'rail',x:-80,w:700,y:285},
        {kind:'rail',x:665,w:600,y:435},
        {kind:'train',x:2110,w:535,y:421,swing:17,rate:2}
      ],
      impacts:[
        {kind:'gustgate',on:0,offset:745},
        {kind:'windplate',on:1,offset:645},
        {kind:'windplate',on:1,offset:1015}
      ]
    },
    {
      name:'The falling trestle', region:'Highwire Pass', toy:'Rivet',
      start:110, end:2700, pickup:[2070,155], checkpoint:[1560,325,3],
      strips:[[450,420,90],[1750,325,115]],
      platforms:[
        {kind:'trestle',x:-80,w:680,y:420,crumble:1.5},
        spring(895,395), spring(1255,340),
        {kind:'rail',x:1490,w:252,y:325},
        {kind:'trestle',x:1742,w:129,y:325,crumble:1.05},
        spring(2135,350,100),
        {kind:'train',x:2410,w:355,y:310,swing:20,rate:1.9}
      ],
      impacts:[1,2,5].map(on=>({kind:'spring',on,offset:on===5?156:106,h:10}))
    },
    {
      name:'Race to the points', region:'Highwire Pass', toy:'Buttonhook',
      start:110, end:3030, pickup:[2605,116], checkpoint:[1320,410,1],
      race:{start:0,points:2190,speed:405,on:2,y:552},
      strips:[[580,410,75],[1600,410,70],[2425,265,85]],
      platforms:[
        {kind:'rail',x:-80,w:800,y:410},
        {kind:'rail',x:865,w:855,y:410},
        {kind:'rail',x:1870,w:705,y:265},
        {kind:'train',x:2710,w:365,y:290,swing:22,rate:1.8}
      ],
      impacts:[
        {kind:'crate',on:0,offset:370,h:58},
        {kind:'crate',on:1,offset:300,h:58},
        {kind:'crate',on:2,offset:175,h:62}
      ]
    },
    {
      name:'Chase the shadow', region:'Redline Summit', toy:'Frosty',
      start:110, end:2550, pickup:[1925,216], checkpoint:[1120,405,1],
      shadowRun:{start:0,end:2040,lead:300,y:540,bendStart:1630,bendEnd:2040},
      strips:[[620,418,100],[1690,405,100]],
      platforms:[
        {kind:'rail',x:-80,w:850,y:418},
        {kind:'rail',x:950,w:860,y:405},
        {kind:'train',x:2050,w:535,y:350,swing:22,rate:1.8}
      ],
      impacts:[
        {kind:'crate',on:0,offset:370,h:56},
        {kind:'crate',on:1,offset:270,h:56},
        {kind:'crate',on:1,offset:520,h:60}
      ]
    },
    {
      name:'Snow-chute roof', region:'Redline Summit', toy:'Flurry',
      start:110, end:2650, pickup:[2115,290], checkpoint:[420,420,0],
      sled:{on:1,forkX:1510,jumpX:1700,frontJump:1940,endX:1820,speed:300,drop:120,steer:50},
      strips:[[620,420,100]],
      platforms:[
        {kind:'rail',x:-80,w:850,y:420},
        {kind:'sled',x:940,w:355,y:390},
        {kind:'train',x:2160,w:535,y:455,swing:22,rate:1.8}
      ],
      impacts:[
        {kind:'crate',on:0,offset:380,h:58},
        {kind:'sledcatch',on:1,offset:100},
        {kind:'sledfork',on:1,offset:220}
      ]
    },
    {
      name:'Boiler backdraft', region:'Redline Summit', toy:'Cinder',
      start:110, end:2700, pickup:[2180,107], checkpoint:[1020,455,1,1], ticketVent:2, toyVent:3,
      strips:[[510,222,120],[1145,455,160]],
      platforms:[
        {kind:'loft',x:-80,w:1320,y:222},
        {kind:'rail',x:580,w:760,y:455},
        {kind:'vent',x:1430,w:300,y:365,lift:22,rate:1.6},
        {kind:'vent',x:1820,w:320,y:275,lift:18,rate:1.9,phase:1},
        {kind:'train',x:2220,w:530,y:230,swing:18,rate:1.7}
      ],
      impacts:[
        {kind:'floor',on:0,offset:980,w:520},
        {kind:'vent',on:2,offset:150},
        {kind:'vent',on:3,offset:150}
      ]
    },
    {
      name:'Brake the engine', region:'Redline Summit', toy:'Conductor',
      start:110, end:1940, pickup:[1450,153], checkpoint:[1030,365,1,1],
      strips:[[620,490,120],[925,365,110],[665,260,115]],
      platforms:[
        {kind:'rail',x:-80,w:840,y:490},
        {kind:'pedal',x:850,w:595,y:365,turn:-1},
        {kind:'pedal',x:190,w:600,y:260,turn:1},
        {kind:'pedal',x:930,w:430,y:145,turn:1},
        {kind:'train',x:1510,w:480,y:275}
      ],
      impacts:[
        {kind:'pedal',on:1,offset:250},
        {kind:'pedal',on:2,offset:410},
        {kind:'pedal',on:3,offset:215}
      ]
    }
  ];
  // The first ticket on each line carries a single midair jump. Coordinates
  // are pickup centres, not platform heights. The ordinary route stays open.
  const lines = [
    [[1298,192],[1475,96],[1615,98]],    // launch from the station lip
    [[610,194],[768,89],[880,76]],       // between cars one and two
    [[1775,332],[1934,212],[2040,226]],
    [[593,238],[754,134],[818,162]],     // dive back onto the first drum
    [[998,265],[1130,225],[1215,215]],   // drift off the wall-kick shelf
    [[1974,338],[2135,205],[2265,204]],
    [[428,216],[592,124],[720,137]],
    [[1189,272],[1348,172],[1467,161]],
    [[202,311],[346,185],[464,205]],
    [[1849,295],[2036,166],[2188,163]],
    [[385,269],[548,170],[678,167]],
    [[1048,270],[1200,164],[1320,151]],
    [[1650,207],[1805,110],[1940,107]],
    [[271,201],[432,59],[562,56]],
    [[2330,245],[2480,133],[2604,132]],
    [[1720,280],[1880,159],[2010,156]],
    [[754,285],[915,166],[1045,163]],
    [[754,287],[915,168],[1045,165]],
    [[1640,234],[1844,110],[1915,135]],
    [[777,327],[942,236],[1060,241]]
  ];
  R.tracks.forEach((t,i)=>{t.tickets=lines[i];});
  // The steam lifts the first two tickets. Both art and collision use the
  // same line. The last ticket is a stationary target above the next vent.
  R.ticketLine=function(t,s){
    if(t.ticketVent==null)return t.tickets;
    const vent=t.platforms[t.ticketVent], rise=R.surface(vent,vent.x,s)-vent.y;
    const [[x,y],[u,v],last]=t.tickets;
    return [[x,y+1.5*rise],[u,v+.5*rise],last];
  };
  // The second jet carries Cinder just above the piston. Follow its
  // stroke so the toy stays within reach on a high or low rebound.
  R.toyPosition=function(t,s){
    if(t.toyVent==null)return t.pickup;
    const vent=t.platforms[t.toyVent], rise=R.surface(vent,vent.x,s)-vent.y;
    return [t.pickup[0],t.pickup[1]+1.25*rise];
  };
  // The aerial route can land at the front of the loose roof. The same
  // mark drives its green light and its jump cue, even at that far end.
  R.sledReady=(s,{sled})=>s.ground===sled.on && s.sledFork &&
    (s.sledX>=sled.jumpX || s.x>=sled.frontJump);
  R.left = (p, time, s) => p.kind==='sled' && s?.sledX!=null ? s.sledX : p.x + (p.swing ? p.swing * Math.sin(time * p.rate) : 0);
  R.rampReady = s => s.hits[0] && s.hits[1];
  R.surface = function (p, x, s, time=s?.time??0) {
    if (p.kind==='sled' && s?.sledY!=null) return s.sledY;
    if (p.kind==='skip') return p.y+(x-p.x-p.w/2)*p.tilt*s.tips[p.mark];
    if (p.kind==='ramp' && !R.rampReady(s)) return p.y;
    if (p.kind==='beetle'||p.kind==='vent') return p.y+p.lift*Math.sin(time*p.rate+(p.phase||0));
    if (p.kind==='hivedrop' && s?.hiveReleasedAt!=null) {
      const progress=Math.max(0,Math.min(1,(time-s.hiveReleasedAt)/p.dropTime));
      return p.y+p.drop*progress*progress*(3-2*progress);
    }
    if (!p.points) return p.y;
    for (let i=1;i<p.points.length;i++) {
      const [a,ay] = p.points[i-1], [b,by] = p.points[i];
      if (x<=b) return ay + (by-ay) * (x-a)/(b-a);
    }
    return p.points[p.points.length-1][1];
  };
  R.propX = (t, item, time, s) => R.left(t.platforms[item.on],time,s) + item.offset;
})(window.RX = {});
