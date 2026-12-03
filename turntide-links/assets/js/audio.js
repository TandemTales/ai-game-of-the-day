(() => {
  'use strict';
  const TL = window.TL = window.TL || {};
  let context;
  let output;
  let noise;
  let enabled = false;
  // The ferry calls are recognizable by rhythm as well as register. Each pair is
  // a struck pitch in Hz and its time after the first toll, in seconds.
  const islandBells = {
    'Gull Post': [[523, 0], [523, 0.29]],
    'Orchard Steps': [[392, 0], [494, 0.15], [587, 0.35]],
    'Tinwhistle Mill': [[740, 0], [554, 0.12], [740, 0.49]],
    'Glassbird Flats': [[988, 0], [1319, 0.42]],
    'Homecoming Narrows': [[294, 0], [392, 0.31], [262, 0.78]]
  };
  const voices = {
    swing: [[310, 95, 0.07, 'triangle']],
    turf: [[184, 87, 0.07, 'sine']],
    quay: [[610, 578, 0.075, 'triangle'], [1095, 1068, 0.04, 'sine']],
    stone: [[1420, 1380, 0.11, 'sine'], [890, 850, 0.075, 'triangle', 0.067]],
    deck: [[216, 176, 0.16, 'sine'], [471, 448, 0.075, 'triangle']],
    beamHit: [[167, 110, 0.13, 'triangle']],
    rail: [[341, 196, 0.09, 'triangle']],
    bank: [[880, 670, 0.28, 'sine'], [1320, 1190, 0.22, 'sine']],
    lip: [[140, 78, 0.1, 'triangle']],
    paddle: [[270, 190, 0.12, 'triangle'], [480, 370, 0.16, 'triangle', 0.1]],
    ride: [[170, 280, 0.35, 'sine']],
    splash: [[560, 95, 0.22, 'triangle'], [250, 100, 0.18, 'sine', 0.09]],
    skipBounce: [[740, 380, 0.06, 'sine'], [490, 230, 0.09, 'sine', 0.035]],
    // The nesting ropes intercept the ball in flight. Two tern cries mark the penalty.
    nest: [[1560, 2140, 0.085, 'triangle', 0, 0.105], [2070, 1250, 0.19, 'sine', 0.105, 0.13]],
    raftDrift: [[155, 123, 0.19, 'triangle'], [190, 144, 0.2, 'triangle', 0.13]],
    bellBuoy: [[659, 651, 0.66, 'sine'], [1655, 1628, 0.24, 'sine'], [988, 979, 0.44, 'sine', 0.12]],
    splitWest: [[260, 140, 0.18, 'triangle'], [440, 425, 0.22, 'sine', 0.12]],
    splitEast: [[260, 140, 0.18, 'triangle'], [660, 645, 0.22, 'sine', 0.12]],
    deckTip: [[165, 96, 0.41, 'triangle'], [82, 68, 0.22, 'sine', 0.32]],
    drainNorth: [[440, 435, 0.36, 'sine'], [660, 650, 0.28, 'sine', 0.12]],
    drainSouth: [[330, 326, 0.36, 'sine'], [494, 490, 0.28, 'sine', 0.12]],
    stair1: [[294, 292, 0.56, 'sine'], [736, 720, 0.18, 'sine']],
    stair2: [[370, 369, 0.56, 'sine'], [925, 911, 0.18, 'sine']],
    stair3: [[440, 438, 0.65, 'sine'], [1100, 1089, 0.22, 'sine']],
    ferryHome: [[119, 131, 0.62, 'triangle', 0.18], [179, 196, 0.60, 'sine', 0.19],
      [124, 131, 1.24, 'triangle', 0.98], [190, 196, 1.19, 'sine', 1.01], [260, 262, 1.10, 'sine', 1.04]],
    stamp: [[580, 580, 0.14, 'sine'], [870, 870, 0.19, 'sine', 0.09]],
    cup: [[523, 523, 0.36, 'sine'], [784, 784, 0.44, 'sine', 0.1], [1046, 1046, 0.48, 'sine', 0.2]]
  };
  // Filtered noise supplies the scrape, swish or click at contact. Values are
  // [filter, opening Hz, closing Hz, length, peak gain]. Sand has no pitched tail.
  const textures = {
    turf: ['lowpass', 1800, 530, 0.064, 0.34],
    sand: ['bandpass', 3800, 880, 0.175, 0.58],
    quay: ['highpass', 3200, 4400, 0.023, 0.18],
    stone: ['bandpass', 4100, 2600, 0.032, 0.22],
    deck: ['lowpass', 2800, 950, 0.034, 0.31],
    beamHit: ['lowpass', 2050, 750, 0.065, 0.32],
    splash: ['bandpass', 1150, 4200, 0.25, 0.46],
    skipBounce: ['highpass', 2800, 4200, 0.047, 0.22],
    raceOut: ['bandpass', 1150, 2450, 0.37, 0.33],
    raceReturn: ['bandpass', 1650, 650, 0.32, 0.41],
    crossCurrent: ['bandpass', 2400, 980, 0.28, 0.40]
  };
  function setEnabled(value) {
    enabled = !!value;
    if (!enabled && output) {
      // Silence even the second blast of a horn already scheduled in the future.
      output.disconnect();
      output = null;
    }
  }
  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!enabled || !AudioContext) return;
    try {
      context = context || new AudioContext();
      if (!output) {
        output = context.createGain();
        output.gain.value = 0.8;
        output.connect(context.destination);
      }
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch { /* The silent chart supports the same controls. */ }
  }
  function envelope(start, duration, volume, attack) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(output);
    return gain;
  }
  function tone(startHz, endHz, duration, type, delay = 0, volume = 0.12) {
    const start = context.currentTime + delay;
    const voice = context.createOscillator();
    voice.type = type;
    voice.frequency.setValueAtTime(startHz, start);
    voice.frequency.exponentialRampToValueAtTime(endHz, start + duration);
    voice.connect(envelope(start, duration, volume, 0.004));
    voice.start(start);
    voice.stop(start + duration);
  }
  function brush(type, startHz, endHz, duration, volume) {
    if (!noise) {
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * 0.4), context.sampleRate);
      const samples = noise.getChannelData(0);
      let seed = 773;
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        samples[i] = seed / 2147483648 - 1;
      }
    }
    const start = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.Q.value = 0.75;
    filter.frequency.setValueAtTime(startHz, start);
    filter.frequency.exponentialRampToValueAtTime(endHz, start + duration);
    source.connect(filter).connect(envelope(start, duration, volume, 0.003));
    source.start(start);
    source.stop(start + duration);
  }
  function play(cue, island) {
    if (!enabled || !output) return;
    if (cue === 'islandBell') {
      for (const [pitch, delay] of (islandBells[island] || islandBells['Gull Post'])) {
        tone(pitch, pitch * 0.998, 0.88, 'sine', delay, 0.17);
        tone(pitch * 2.4, pitch * 2.39, 0.31, 'sine', delay, 0.052);
        tone(pitch * 3.06, pitch * 3.05, 0.085, 'sine', delay, 0.022);
      }
      return;
    }
    // The rules emit "land" alongside the actual material. Voice the material once.
    if (textures[cue]) brush(...textures[cue]);
    for (const voice of voices[cue] || []) tone(...voice);
  }
  TL.Audio = { setEnabled, unlock, play };
})();
