(function (global) {
  'use strict';
  var PL = global.PL = global.PL || {};
  var L = PL.Logic = {};
  L.BPM = 112;
  L.BEAT = 60 / L.BPM;
  L.TOTAL_BEATS = 128;
  L.APPROACH = 2;
  L.WINDOW = 0.18;
  L.laneFor = function (base, beat) { return (base + Math.floor(beat / 32)) % 4; };
  L.chart = function () {
    var notes = [];
    var patterns = [[0, 2, 1, 3, 0, 1, 2, 3], [0, 1, 3, 2, 1, 3, 0, 2],
      [2, 0, 3, 1, 2, 3, 1, 0], [3, 1, 0, 2, 3, 0, 1, 2]];
    // Each movement has an authored rhythm. The first leaves room to learn;
    // later movements add offbeats while retaining at least half a beat
    // between inputs so direct touch never needs a simultaneous chord.
    var bars = [[0, 2], [0, 1, 2, 3], [0, 1.5, 2, 3],
      [0, 0.5, 1.5, 2, 2.5, 3.5]];
    for (var bar = 1; bar < L.TOTAL_BEATS / 4; bar++) {
      var section = Math.floor(bar / 8), rhythm = bars[section];
      for (var step = 0; step < rhythm.length; step++) {
        var beat = bar * 4 + rhythm[step];
        var base = patterns[section][(bar * 2 + step) % 8];
        notes.push({ beat: beat, time: beat * L.BEAT, base: base,
          lane: L.laneFor(base, beat), status: 0 });
      }
    }
    return notes;
  };
  // Times remain absolute even when rehearsing just one movement, so the
  // cue map, the audio clock and the conductor all agree at the seam.
  const EPS = 1e-8;
  L.PERFECT = .075;
  L.multiplier = combo => Math.min(4, 1 + Math.floor(Math.max(0, combo - 1) / 10));
  L.sectionAt = (run, time) => run.practice ? run.section :
    Math.max(0, Math.min(3, Math.floor((time / L.BEAT + EPS) / 32)));
  L.newRun = function (section) {
    const practice = Number.isInteger(section) && section >= 0 && section < 4;
    const start = practice ? 32 * section : 0;
    const end = practice ? start + 32 : L.TOTAL_BEATS;
    const notes = L.chart().filter(n => n.beat >= start && n.beat < end);
    return {
      notes, practice, section: practice ? section : 0,
      start, end, cue: start > 0 ? start - 4 : 0, score: 0, combo: 0,
      bestCombo: 0, hits: 0, perfect: 0, misses: 0, stray: 0, last: '', lastNote: null,
      lastLane: -1, lastPress: -Infinity, lastMiss: null, cursor: 0, ended: false
    };
  };
  L.advance = function (run, time) {
    if (run.ended || !Number.isFinite(time)) return;
    // The cursor can be held by a yet-unplayed note even when the next
    // note has already been hit early on a different string.
    while (run.cursor < run.notes.length) {
      const note = run.notes[run.cursor];
      if (!note.status) {
        if (time - note.time <= L.WINDOW + EPS) break;
        note.status = -1;
        run.misses++;
        run.combo = 0;
        run.last = 'MISS';
        run.lastMiss = note;
      }
      run.cursor++;
    }
    if (time > run.end * L.BEAT + 1) run.ended = true;
  };
  L.tap = function (run, lane, time) {
    if (run.ended || !Number.isInteger(lane) || lane < 0 || lane > 3 || !Number.isFinite(time)) return null;
    // A late animation frame must not let an expired note carry a multiplier
    // into the next tap. Inputs and frames both advance the same clock.
    L.advance(run, time);
    if (run.ended || time < run.notes[0].time - L.WINDOW - EPS ||
        time > run.notes[run.notes.length - 1].time + L.WINDOW + EPS) return null;
    const interval = time - run.lastPress;
    if (interval < 0 || (interval < .065 && lane === run.lastLane)) return null;
    run.lastLane = lane;
    run.lastPress = time;
    let chosen = null, distance = Infinity;
    // The chart contains single notes only. Separate deliberate taps can
    // still be quite close together on the offbeats of the finale.
    for (let i = run.cursor; interval >= .055 && i < run.notes.length; ++i) {
      const note = run.notes[i];
      if (note.time > time + L.WINDOW + EPS) break;
      const gap = Math.abs(note.time - time);
      if (!note.status && note.lane === lane && gap < distance && gap <= L.WINDOW + EPS) {
        chosen = note;
        distance = gap;
      }
    }
    if (!chosen) {
      run.stray++;
      run.combo = 0;
      run.last = 'OFF BEAT';
      return null;
    }
    chosen.status = 1;
    chosen.delta = time - chosen.time;
    run.lastNote = chosen;
    run.combo++;
    run.hits++;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    const perfect = distance <= L.PERFECT + EPS;
    if (perfect) run.perfect++;
    run.score += (perfect ? 100 : 55) * L.multiplier(run.combo);
    run.last = perfect ? 'PERFECT' : 'GOOD';
    return run.last;
  };
})(typeof window !== 'undefined' ? window : this);
