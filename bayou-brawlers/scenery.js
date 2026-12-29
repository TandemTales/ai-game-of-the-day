// Gameplay measurements taken from the original idle sprites, with the original
// 3px padding. Width and height are relative to display size. The Blender rigs
// have centered origins at ground level, independent of pose, facing or outfit.
// Keeping the measurements here also makes simulation independent of loading order.
const physicsProfiles = Object.fromEntries([
  ["enemy-arrogance", 0.5, 0.8984375],
  ["enemy-automatick", 0.5078125, 0.625],
  ["enemy-automaton", 0.5078125, 0.625],
  ["enemy-bambo", 0.96875, 1],
  ["enemy-bayouBriar", 0.71875, 0.9609375],
  ["enemy-boss", 0.5859375, 0.7109375],
  ["enemy-bulwarkBernie", 0.5, 0.8203125],
  ["enemy-chainedSpirit", 0.5234375, 0.796875],
  ["enemy-choking-blossom", 0.390625, 0.390625],
  ["enemy-curiousSpirit", 0.421875, 0.734375],
  ["enemy-daphodilus", 0.6953125, 0.6171875],
  ["enemy-disgust", 0.5078125, 0.7578125],
  ["enemy-fey", 0.5, 0.6953125],
  ["enemy-goblin", 0.7421875, 0.34375],
  ["enemy-hiredGun", 0.4453125, 0.7421875],
  ["enemy-kingOfThieves", 0.6484375, 0.8046875],
  ["enemy-ladyWorthington", 0.4921875, 0.734375],
  ["enemy-lesserDemon", 0.4609375, 0.578125],
  ["enemy-lodicrust", 0.78125, 0.9609375],
  ["enemy-lurkerInTheHalls", 0.453125, 0.6640625],
  ["enemy-malice", 0.5, 0.6953125],
  ["enemy-mirrorMaster", 0.5078125, 0.84375],
  ["enemy-mrNibbles", 0.5, 0.4765625],
  ["enemy-mud-monster", 0.5859375, 0.7109375],
  ["enemy-origamiCrane", 0.5, 0.4765625],
  ["enemy-origamiDragon", 0.71875, 0.7578125],
  ["enemy-origamiMaster", 0.46875, 0.7421875],
  ["enemy-origamiToad", 0.4375, 0.2890625],
  ["enemy-quakes", 0.5, 0.53125],
  ["enemy-revulsion", 0.6015625, 0.734375],
  ["enemy-riverDweller", 0.40625, 0.6328125],
  ["enemy-scarlettBrambleDrone", 0.9140625, 0.8515625],
  ["enemy-sentroid", 0.484375, 0.6875],
  ["enemy-shapeshifter", 0.5, 0.7734375],
  ["enemy-sidewinder", 0.8203125, 0.8828125],
  ["enemy-silentOne", 0.4453125, 0.7734375],
  ["enemy-skulkingDemon", 0.515625, 0.6796875],
  ["enemy-stingy", 0.5, 0.5546875],
  ["enemy-succubus", 0.5390625, 0.8125],
  ["enemy-swamp", 0.390625, 0.390625],
  ["enemy-sweetykins", 0.5234375, 0.71875],
  ["enemy-tattooRat", 0.7421875, 0.34375],
  ["enemy-tattooSnake", 0.515625, 0.3046875],
  ["enemy-tattooTiger", 0.8671875, 0.6015625],
  ["enemy-telematron", 0.4609375, 0.796875],
  ["enemy-theSlais", 0.5, 0.765625],
  ["enemy-thug", 0.4453125, 0.7421875],
  ["enemy-tickles", 0.5625, 0.3671875],
  ["enemy-tinkeringTom", 0.5, 0.7109375],
  ["enemy-vengefulGhost", 0.5, 0.7109375],
  ["enemy-zombie", 0.5078125, 0.7109375],
  ["player-billy-boxby", 0.5390625, 0.828125],
  ["player-green-fairy", 0.5078125, 0.6640625],
  ["player-grimma-the-feared", 0.5078125, 0.6875],
  ["player-old-man-croc", 0.6796875, 0.8671875],
  ["player-possumatli", 0.6640625, 0.6328125],
  ["player-rustbucket", 0.4296875, 0.765625],
  ["player-scarlett-glumpkin", 0.40625, 0.7734375],
  ["player-shunky-rooster", 0.7734375, 1],
].map(([id,widthRatio,heightRatio]) => [id, { widthRatio, heightRatio }]));

// Original alpha coverage ranking, used to decide who can shove whom.
const enemyPixelStrengthByType = {
  "origamiToad": 30,
  "swamp": 31,
  "choking-blossom": 33,
  "tattooSnake": 34,
  "tickles": 36,
  "goblin": 37,
  "tattooRat": 39,
  "origamiCrane": 40,
  "lesserDemon": 41,
  "stingy": 43,
  "riverDweller": 44,
  "quakes": 46,
  "telematron": 47,
  "malice": 48,
  "curiousSpirit": 50,
  "vengefulGhost": 51,
  "lurkerInTheHalls": 53,
  "sidewinder": 54,
  "fey": 56,
  "thug": 57,
  "hiredGun": 58,
  "automaton": 60,
  "automatick": 61,
  "skulkingDemon": 63,
  "zombie": 64,
  "origamiDragon": 66,
  "sentroid": 67,
  "chainedSpirit": 68,
  "bulwarkBernie": 70,
  "shapeshifter": 71,
  "arrogance": 73,
  "silentOne": 74,
  "daphodilus": 75,
  "revulsion": 77,
  "disgust": 78,
  "bayouBriar": 80,
  "succubus": 81,
  "tattooTiger": 83,
  "bambo": 84
};

// The same Blender actions power the interactive rig viewer and the fight.
// Combat uses trimmed, foot-anchored cells so even a crowd can run at 60 Hz
// without a GPU. Only keep the party and the current / upcoming stages decoded.
const BayouArt = (() => {
  const aliases = {
    'billy-boxby':'billy', 'green-fairy':'fairy', 'grimma-the-feared':'grimma',
    'old-man-croc':'croc', possumatli:'possum', rustbucket:'rust',
    'scarlett-glumpkin':'scarlett', 'shunky-rooster':'shunky',
    daphodilus:'delvingDaphodilus', 'choking-blossom':'chokingBlossom',
    'mud-monster':'mudMonster', scarlettBrambleDrone:'brambleDrone',
    scarlettViciousVercosus:'brambleDrone'
  };
  const key = id => aliases[id] || id;
  const classic = new Map(), sheets = new Map(), loading = new Map(), stages = new Map();
  let loadScene;
  function register(id, loader) {
    classic.set(id, loader);
  }
  function registerScene(loader) {
    loadScene = loader;
  }

  async function open(id) {
    const name = key(id);
    const src = 'assets/poses/' + name;
    try {
      const image = new Image();
      image.src = src+'.webp';
      const [data] = await Promise.all([
        fetch(src+'.json').then(res => {
          if (!res.ok) throw new Error('Missing pose data');
          return res.json();
        }), image.decode()
      ]);
      if (!(data.unit > 0 && data.poses?.idle?.length)) throw new Error('Empty pose data');
      sheets.set(name, {image,...data});
    } catch {
      // A failed optional atlas should never strand the player at a loading screen.
      await classic.get(id)?.();
      if (name === 'brambleDrone') await classic.get('scarlettViciousVercosus')?.();
    }
  }

  function actor(id) {
    const name = key(id);
    if (!loading.has(name)) loading.set(name, open(id));
    return loading.get(name);
  }

  function party(id) {
    return Promise.all(id === 'scarlett-glumpkin'
      ? [actor(id), actor('scarlettBrambleDrone')] : [actor(id)]);
  }
  function roster(level) {
    return [...new Set([...level.waves.flatMap(w => w.types), level.boss.type])];
  }
  function stage(index) {
    if (!loadScene || index >= CAMPAIGN_STAGE_LIMIT) return Promise.resolve();
    if (!stages.has(index)) {
      const level = levels[index];
      stages.set(index, Promise.all([loadScene(level), TrapArt.forLevel(level), ...roster(level).map(actor)]));
    }
    return stages.get(index);
  }
  function trim(index) {
    const keep = new Set([state.player, ...state.companions, ...state.enemies]
      .filter(Boolean).map(e => key(e.charData?.id || e.type)));
    if (keep.has('scarlett')) keep.add('brambleDrone');
    for (const i of stages.keys()) {
      const level = levels[i];
      if (i === index || i === index + 1) {
        roster(level).forEach(id => keep.add(key(id)));
        continue;
      }
      stages.delete(i);
      delete assets.backgrounds[level.background];
      for (const table of ['barriers','barrierMasks','foregrounds','backgroundAnimations','environmentMaps']) {
        delete assets[table][level.id];
      }
    }
    for (const name of sheets.keys()) {
      if (!keep.has(name)) {
        sheets.delete(name);
        loading.delete(name);
      }
    }
  }


  function sheet(e) {
    const copied = e.mimicFrames > 0 && e.mimicType;
    return sheets.get(key(copied || e.charData?.id || e.type));
  }

  // Track the current exposure in simulation ticks. No wall-clock drift on
  // pause, and no loss of an attack if several ticks precede one render.
  function animate(e) {
    if (e.statuses?.FREEZE?.duration > 0 && e.hp > 0) return;
    let clip = 'idle';
    let duration = 48, loop = false;
    if (e.hp <= 0) {
      clip = 'death';
      duration = e === state.scarlettBrambleDrone ? 17 : 33;
    } else if (e.hurtTimer > 0 || e.hurtPose > 0) {
      clip = 'hurt';
      duration = 10;
    } else if (e.block || e.bulwarkFrames > 0) {
      clip = 'block';
      duration = 13;
    } else if (e.attackPoseTimer > 0) {
      clip = e.attackPose;
      duration = e.attackPoseDuration;
    } else if (e.windup > 0 || e.attackAnimTimer > 0 || e.attackTimer > 0 ||
               e.attachTargetFrames > 0 || e.holdTargetFrames > 0) {
      clip = e.isBoss || e.type === 'bulwarkBernie' ? 'heavy' : 'quick';
      duration = e.isBoss ? 20 : 14;
      loop = e.attachTargetFrames > 0 || e.holdTargetFrames > 0;
    } else if (e.specialTelegraphFrames > 0 || e.mirrorPhase === 'emerging') {
      clip = e.isBoss ? 'special' : 'heavy';
      duration = Math.max(16, e.specialTelegraphFrames || 42);
    } else if (e.z > 0) {
      clip = 'air';
      duration = 48;
    } else if (e.isMoving && !e.forceIdleAnimation) {
      clip = 'walk';
      duration = e.sweetykinsMode === 'charge' ? 13 : 25;
      loop = true;
    } else {
      loop = true;
    }
    if (e.motion !== clip) {
      e.motion = clip;
      e.age = clip === 'idle' ? ((e.uid || 0)*11) % duration : 0;
      e.duration = duration;
    } else e.age += 1;
    if (clip === e.attackPose && e.attackPoseTimer > 0) {
      e.age = duration-e.attackPoseTimer;
      e.duration = duration;
    }
    if (loop) e.age %= duration;
    if (clip === 'walk') e.duration = duration;
  }
  function frame(e, data) {
    const poses = data.poses;
    const seq = poses[e.motion] || poses.idle;
    const t = (e.age || 0)/(e.duration || 1);
    return seq[Math.min(seq.length-1, Math.floor(seq.length*t))];
  }
  function height(e) {
    const ratio = getPhysicsProfile(e.physicsProfileId).heightRatio;
    // Small crawling enemies need enough height to read their windup. Wide
    // tattoos and the six-legged mech have their own proportions.
    const scale = e.charData ? clamp(ratio,.73,.95) : e.isBoss ? clamp(ratio,.62,.87) :
      e.type === 'bambo' ? .76 : clamp(ratio,.43,.88);
    return getEntityDisplaySize(e) * getDepthScaleForY(e.y) * scale;
  }
  function top(e) {
    const data = sheet(e);
    return data ? e.y - e.z + frame(e,data)[5]*height(e)/data.unit : null;
  }
  function drawActor(e,x,y,fade,tint,invulnerable) {
    const data = sheet(e);
    if (!data) return false;
    const h = height(e);
    if (x < -h*1.6 || x > canvas.width+h*1.6) return true;
    const [sx,sy,w,dh,ox,oy] = frame(e,data);
    const s = h/data.unit, ground = y+e.z, phase = e.uid || 0;
    const dir = e.facing < 0 ? -1 : 1;
    const shade = Math.min(.44*h, .46*getPhysicsBody(e).width+8);
    const phasing = isEnemyPhasing(e);
    const player = e === state.player;
    const ally = !e.shadowClone && (e.charData || e === state.scarlettBrambleDrone || isCharmed(e));
    ctx.save();
    ctx.globalAlpha *= fade;
    if (e.hp <= 0 && e !== state.player) ctx.globalAlpha *= clamp(e.deathHoldFrames/18,0,1);
    if (phasing) ctx.globalAlpha *= .47;
    ctx.save();
    ctx.translate(x,ground);
    ctx.scale(shade,shade*.29);
    const shadow = ctx.createRadialGradient(0,0,.18,0,0,1.42);
    shadow.addColorStop(0,'rgba(3,7,15,.76)');
    shadow.addColorStop(.68,'rgba(2,5,12,.37)');
    shadow.addColorStop(1,'rgba(1,4,11,0)');
    ctx.fillStyle = shadow;
    ctx.globalAlpha *= 1/(1+e.z/74);
    ctx.fillRect(-1.5,-1.5,3,3);
    ctx.restore();

    if (e.hp > 0 && (ally || e.isBoss || e.windup > 0)) {
      // Ground arcs deliberately stay down when the hero jumps.
      ctx.strokeStyle = player ? '#ffe6a1' : ally ? '#79ffe8' : '#ff7858';
      ctx.lineWidth = e.windup > 0 || player ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.ellipse(x,ground,shade,shade*.24,0,.24,Math.PI-.24);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x,ground,shade,shade*.24,0,Math.PI+.24,Math.PI*2-.24);
      ctx.stroke();
      if (player) {
        ctx.fillStyle = '#fff2bb';
        ctx.beginPath();
        ctx.moveTo(x+dir*(shade+13),ground);
        ctx.lineTo(x+dir*(shade+3),ground-4);
        ctx.lineTo(x+dir*(shade+3),ground+4);
        ctx.fill();
      }
    }
    if (e.charData && !e.shadowClone) {
      drawTerritorialBeastGlow(e,x,y,h);
      drawMaulingFrenzyGlow(e,x,y,h);
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(dir,1);
    if (e.aiState === 'DigStart' || e.aiState === 'Emerge') {
      const time = clamp(e.aiTimer/15,0,1);
      ctx.beginPath();
      ctx.rect(-h,-h*1.6,h*2,h*1.65);
      ctx.clip();
      ctx.translate(0,h*1.1*(e.aiState === 'Emerge' ? 1-time : time));
    }
    if (e.mimicFrames > 0 && e.mimicType) tint ||= 'rgba(196,95,255,.32)';
    if (e.type === 'scarlettViciousVercosus') tint ||= 'rgba(239,55,143,.26)';
    if (e.hurtTimer >= 7 || e.hurtPose >= 8) tint = 'rgba(255,221,180,.45)';
    drawAnimationFrame(data.image,{ x:sx, y:sy, width:w, height:dh },ox*s,oy*s,w*s,dh*s,
      tint,invulnerable,phase,false);
    ctx.restore();
    if (e.statuses?.BURN?.duration > 0) drawOverheatedCoreFlames(e,x,y,h);
    if (e.hp > 0 && (e.block || e.bulwarkFrames > 0 || e.shieldTimer > 0 || e.mirrorShieldHp > 0)) {
      ctx.translate(x,y-h*.45);
      ctx.scale(dir,1);
      const guard = ctx.createLinearGradient(-h*.52,0,h*.52,0);
      const gold = e.bulwarkFrames > 0;
      guard.addColorStop(0,'rgba(48,169,249,0)');
      guard.addColorStop(.78,gold ? 'rgba(252,165,58,.09)' : 'rgba(86,226,255,.09)');
      guard.addColorStop(1,gold ? 'rgba(255,204,74,.69)' : 'rgba(141,244,255,.52)');
      ctx.fillStyle = guard;
      ctx.strokeStyle = gold ? '#ffe68e' : '#aaffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0,0,h*.52,h*.51,0,-1.57,1.57);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }


  let veil, vignette;
  // The painted docks have posts and lamps across the playable strip. Fade
  // each occluder locally so the feet still pass behind the foreground.
  function foreground(queue) {
    const m = getForegroundDrawMetrics();
    if (!m) return;
    if (!veil) {
      const layer = document.createElement('canvas');
      layer.width = canvas.width;
      layer.height = canvas.height;
      veil = layer.getContext('2d');
    }
    veil.clearRect(0,0,canvas.width,canvas.height);
    veil.drawImage(m.foreground,m.drawX,m.drawY,m.drawWidth,m.drawHeight);
    veil.globalCompositeOperation = 'destination-out';
    const reveal = (worldX,worldY,r,opacity=.9) => {
      const x=worldX-state.cameraX, y=worldY-state.cameraY;
      if (x < -r || x > canvas.width+r || !Number.isFinite(x+y+r)) return;
      const halo = veil.createRadialGradient(x,y,r*.31,x,y,r);
      halo.addColorStop(0,'rgba(0,0,0,'+opacity+')');
      halo.addColorStop(.47,'rgba(0,0,0,.74)');
      halo.addColorStop(1,'rgba(0,0,0,0)');
      veil.fillStyle = halo;
      veil.fillRect(x-r,y-r,2*r,2*r);
    };
    for (const {entity:e} of queue) {
      if (e.hp <= 0 || e.aiState === 'Underground') continue;
      const h = height(e);
      reveal(e.x,e.y-(e.z||0)-h*.53,h*.79,e.charData ? .93 : .83);
    }
    for (const h of state.hazards) {
      if (!h.stageHazard || h.phase==='idle' && (h.sub==='roller' || h.sub==='faller')) continue;
      const r = h.radius || h.w*.5;
      const y = h.sub==='field' || h.sub==='zone-pool' || h.sub==='pusher' ? h.y : h.y-r*.36;
      reveal(h.x,y,r*1.94);
    }
    for (const p of state.pickups) reveal(p.x,p.y-12,57);
    veil.globalCompositeOperation = 'source-over';
    ctx.drawImage(veil.canvas,0,0);
  }

  const light = ['#ebffa3','#ffb944','#9bf6f2','#b7ffdf','#ffc579','#cdceff','#ffdb88','#ff7234','#96ffdb','#36ffd1'];
  const mist = ['#66d8c0','#c47e55','#47bcdd','#82aea8','#9e680d','#8185ee','#d84e6e','#db4d18','#58bf9c','#6ce5a6'];
  function ambience() {
    const t = state.ticks, stage = state.levelIndex;
    ctx.save();
    // Band of fog lit from the horizon, with glints drifting at three depths.
    ctx.fillStyle = '#06122836';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    const color = mist[stage];
    const vapor = ctx.createLinearGradient(0,113,0,470);
    vapor.addColorStop(0,color+'00');
    vapor.addColorStop(.55,color+'2a');
    vapor.addColorStop(1,color+'00');
    ctx.fillStyle = vapor;
    ctx.fillRect(0,112,canvas.width,360);
    const fire = stage === 7;
    for (let i=0;i<(fire ? 64 : 39);i++) {
      const speed = i%3+1, u = .011*t+i*4.37;
      const x = (i*213.37+t*.13*speed-state.cameraX*(.75+.06*speed)+20800)%1040 - 40 + 16*Math.sin(u);
      const y = fire ? 468-((17*i+.74*t*speed)%486) :
        80+(i*127 % 308)+Math.sin(1.5*u)*18;
      const r = 1.75 + Math.sin(3*u)*.76;
      ctx.globalAlpha = (.22+.18*Math.sin(u*2.5))*speed*.62;
      ctx.fillStyle = light[stage];
      ctx.beginPath();
      ctx.ellipse(x,y,r,fire ? r*1.8 : r,0,0,Math.PI*2);
      ctx.fill();
      ctx.globalAlpha *= .16;
      ctx.beginPath();
      ctx.arc(x,y,r*2.6,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
    if (!vignette) {
      vignette = ctx.createRadialGradient(480,315,225,480,288,555);
      vignette.addColorStop(0,'rgba(1,8,18,0)');
      vignette.addColorStop(.74,'rgba(2,8,20,.15)');
      vignette.addColorStop(1,'rgba(1,3,14,.58)');
    }
    ctx.fillStyle = vignette;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    for (const fx of state.effects) if (areas[fx.type]) floorEffect(fx);
    for (const e of state.enemies) {
      if (e.hp <= 0 || !e.lockOn || !(e.specialTelegraphFrames > 0) || isCharmed(e)) continue;
      const {x:wx,y:wy,dir} = e.lockOn;
      const x = wx-state.cameraX, y = wy-state.cameraY;
      const strength = 1-e.specialTelegraphFrames/ENEMY_SPECIALS[e.type].telegraph;
      const color = ENEMY_SPECIALS[e.type].color;
      ctx.save();
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([12,4]);
      ctx.lineDashOffset = -strength*48;
      ctx.beginPath();
      if (e.type === 'sentroid') {
        ctx.rect(-5,y-46,canvas.width+10,92);
      } else if (e.type === 'telematron') {
        ctx.arc(x,y,60,0,Math.PI*2);
      } else {
        ctx.moveTo(x,y-8);
        ctx.lineTo(x+dir*200,y-108);
        ctx.lineTo(x+dir*200,y+108);
        ctx.lineTo(x,y+8);
        ctx.closePath();
      }
      ctx.globalAlpha = .08+.23*strength;
      ctx.fill();
      ctx.globalAlpha = .95;
      ctx.stroke();
      if (e.type === 'telematron') {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(x,y,8+49*(1-strength),0,Math.PI*2);
        ctx.moveTo(x-18,y);ctx.lineTo(x+18,y);
        ctx.moveTo(x,y-18);ctx.lineTo(x,y+18);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const areas = { 'root':'#bd7bff', 'root-poison':'#9bff50', 'frost-patch':'#79e6ff',
    'shock':'#fff4a0', 'beam':'#a5ffec' };
  function floorEffect(fx) {
    const color = areas[fx.type], r = fx.radius;
    if (!(r > 0 && fx.timer > 0)) return;
    const x = fx.x-state.cameraX, y = fx.y-state.cameraY;
    const age = (fx.maxTimer || 30)-fx.timer;
    const icy = fx.type === 'frost-patch';
    ctx.save();
    ctx.translate(x,y);
    ctx.globalAlpha = Math.min(1,fx.timer/10) * Math.min(1,.32+age*.25);
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(0,0,0,0,0,r);
    grad.addColorStop(0,color+'0a');
    grad.addColorStop(.72,color+'26');
    grad.addColorStop(.96,color+'40');
    grad.addColorStop(1,color+'04');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0,0,r,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha *= .72;
    ctx.beginPath();
    ctx.arc(0,0,Math.min(1,age/16)*r,0,Math.PI*2);
    ctx.stroke();
    // Ice crystals, thorns and brass sparks trace the live border.
    const n = icy ? 18 : 30;
    ctx.fillStyle = color;
    for (let i=0; i<n; i++) {
      const a = i*Math.PI*2/n+(icy ? 0 : age*.013);
      const u = Math.cos(a)*r, v = Math.sin(a)*r;
      const h = (8+8*Math.sin(i*17+age*.1))*(fx.superCast ? 2 : 1);
      ctx.beginPath();
      ctx.moveTo(u-4,v+1);
      ctx.lineTo(u+8*Math.cos(i),v-h);
      ctx.lineTo(u+3,v-1);
      ctx.fill();
    }
    ctx.restore();
  }


  function strike(fx) {
    if (fx.type !== 'swing' && fx.type !== 'pollen-trail') return false;
    const t = 1-fx.timer/fx.maxTimer;
    ctx.save();
    ctx.globalAlpha = Math.min(1,(1-t)*1.7);
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(fx.x-state.cameraX,fx.y-state.cameraY);
    if (fx.type === 'swing') {
      ctx.scale(fx.direction,1);
      const r = fx.radius+32;
      const color = fx.id === 'grimma-the-feared' ? '#b976ff' :
        fx.id === 'possumatli' ? '#81ffcd' : '#ffa963';
      const end = -1.05+Math.min(t*1.73,1)*2.02;
      const start = Math.max(-1.24,end-1.85*(1-t));
      ctx.lineCap = 'round';
      for (let i=0;i<3;i++) {
        ctx.strokeStyle = i===2 ? '#fffecb' : color;
        ctx.lineWidth = (fx.heavy ? 1.6 : 1)*[15,5,2][i];
        ctx.globalAlpha = [.18,.5,.84][i]*(1-t);
        ctx.beginPath();
        ctx.ellipse(0,-28,r,r*.71,-.2,start,end);
        ctx.stroke();
      }
    } else {
      const e=fx.target;
      const dx=e.x-fx.x, dy=e.y-fx.y-height(e)*.45;
      ctx.strokeStyle = fx.color;
      ctx.fillStyle = fx.color;
      for (let j=0;j<3;j++) {
        const h = (j-1)*42-47;
        ctx.globalAlpha = (1-t)*.55;
        ctx.beginPath();
        ctx.moveTo(0,0);
        ctx.quadraticCurveTo(dx*.47,dy*.6+h,dx,dy);
        ctx.stroke();
        ctx.globalAlpha = .86*(1-t);
        for (let i=0;i<5;i++) {
          const f = (t*1.6+i*.23+j*.33)%1;
          const x = f*dx, y = dy*f+2*f*(1-f)*h;
          ctx.beginPath();
          ctx.arc(x,y,1.5+i*.45,0,Math.PI*2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return true;
  }

  function markers() {
    const p = state.player;
    if (!p || p.hp <= 0) return;
    ctx.save();
    const targets = state.enemies.filter(e => e.hp>0 && !isCharmed(e));
    const left = targets.some(e => e.x<state.cameraX-12);
    const right = targets.some(e => e.x>state.cameraX+canvas.width+12);
    // Edge arrows locate the last straggler even after retreating for a pickup.
    if (left || right) {
      for (const dir of [-1,1]) {
        if (!(dir < 0 ? left : right)) continue;
        const edge = dir < 0 ? 0 : canvas.width;
        const nearest = targets.filter(e => dir*(e.x-state.cameraX-edge)>0)
          .sort((a,b)=>dir*(a.x-b.x))[0];
        if (!nearest) continue;
        ctx.save();
        ctx.translate(edge-dir*15,clamp(nearest.y-state.cameraY-56,96,canvas.height-25));
        ctx.scale(dir,1);
        ctx.fillStyle = '#ff936d';
        ctx.strokeStyle = '#260e14';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-7,-9);ctx.lineTo(5,0);ctx.lineTo(-7,9);
        ctx.closePath();ctx.stroke();ctx.fill();
        ctx.restore();
      }
    }
    // One marker remains visible when enemies surround the lead.
    const x = p.x-state.cameraX, y = Math.max(22,(top(p) ?? (p.y-p.z-165))-state.cameraY-16);
    ctx.translate(x, y+Math.sin(state.ticks*.07)*2);
    ctx.lineWidth = 3;
    ctx.fillStyle = '#ffe49f';
    ctx.strokeStyle = '#291b19';
    ctx.beginPath();
    ctx.moveTo(-8,-5);ctx.lineTo(0,-3);ctx.lineTo(8,-5);
    ctx.lineTo(0,5);ctx.closePath();
    ctx.stroke();ctx.fill();
    ctx.restore();

    for (const e of targets) {
      if (e.aiState === 'Underground' || (!e.isBoss && e.hp >= e.maxHp)) continue;
      const w = e.isBoss ? 104 : 43, h = e.isBoss ? 6 : 4;
      const u = e.x-state.cameraX - w/2;
      const v = Math.max(8, (top(e) ?? e.y-e.z-height(e))-state.cameraY - (e.stun>0 ? 33 : 12));
      ctx.fillStyle = '#130f1aee';
      ctx.fillRect(u-2,v-2,w+4,h+4);
      ctx.fillStyle = e.isBoss ? '#ff8363' : '#f9ac71';
      ctx.fillRect(u,v,w*clamp(e.hp/e.maxHp,0,1),h);
      ctx.fillStyle = '#ffe4b8';
      ctx.fillRect(u,v,w*clamp(e.hp/e.maxHp,0,1),1);
    }
  }


  let lastPreview;
  async function preview(id) {
    if (lastPreview && lastPreview !== key(id)) {
      const inStage = Array.from(stages.keys()).some(i=>roster(levels[i]).some(k=>key(k)===lastPreview));
      if (!inStage) {
        loading.delete(lastPreview);
        sheets.delete(lastPreview);
      }
    }
    lastPreview=key(id);
    await actor(id);
    return sheets.get(key(id));
  }

  return { key, register, registerScene, actor, party, stage, trim, roster, animate, sheet, top, drawActor, foreground, ambience, strike, markers, preview };
})();
