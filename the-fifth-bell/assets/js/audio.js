(function (B) {
  'use strict';
  let ctx, master;
  B.sound = function (on) {
    if (on && !ctx && window.AudioContext) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (!ctx) return false;
    if (on) ctx.resume().catch(() => {});
    master.gain.value = on ? 0.14 : 0;
    return on;
  };
  B.ring = function (beat) {
    if (!ctx || !master.gain.value) return;
    const t = ctx.currentTime;
    [1, 2.015, 3.77].forEach((ratio, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = [392, 440, 493.88, 587.33, 784][beat] * ratio;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.6 / (i + 1), t + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5 / (i + 1));
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 1.55);
    });
  };
})(window.Bell);
