/* All sounds are made by the browser with Web Audio, so there are no sound files.
   Sound.play('drop') plays one effect. Sound.belt(true) starts the conveyor belt. */
const Sound = (() => {
  let ctx = null, out = null, motor = null, on = true, beltOn = false;

  function wake() {
    if (!on) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = .9; out.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  /* one tone that slides from one pitch to another */
  function tone(from, to, start, length, { type = 'sine', volume = .3 } = {}) {
    const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + length);
    o.connect(g).connect(out); o.start(t); o.stop(t + length + .02);
  }
  /* a short piece of noise, for bumps and steam */
  function noise(start, length, pitch, volume, kind = 'lowpass') {
    const t = ctx.currentTime + start, b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = kind; f.frequency.value = pitch; g.gain.value = volume;
    s.connect(f).connect(g).connect(out); s.start(t);
  }
  /* one second of motor hum, rumble and roller clicks. It repeats without a gap */
  function motorBuffer() {
    const rate = ctx.sampleRate, b = ctx.createBuffer(1, rate, rate), d = b.getChannelData(0);
    let low = 0;
    for (let i = 0; i < rate; i++) {
      const t = i / rate, click = (t * 8) % 1;
      low += ((Math.random() * 2 - 1) - low) * .06;
      d[i] = low * .9 * Math.min(1, i / 400, (rate - i) / 400) + Math.sin(2 * Math.PI * 58 * t) * .16 + Math.sin(2 * Math.PI * 116 * t) * .08
        + Math.sin(2 * Math.PI * 340 * t) * Math.exp(-click * 28) * .16;
    }
    return b;
  }
  function belt(run) {
    beltOn = run;
    if (motor && !run) {
      const m = motor; motor = null;
      m.g.gain.cancelScheduledValues(ctx.currentTime); m.g.gain.setTargetAtTime(0, ctx.currentTime, .09);
      m.s.playbackRate.setTargetAtTime(.4, ctx.currentTime, .12); m.s.stop(ctx.currentTime + .6);
    }
    if (run && !motor && wake()) {
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = motorBuffer(); s.loop = true;
      s.playbackRate.setValueAtTime(.4, ctx.currentTime); s.playbackRate.linearRampToValueAtTime(1, ctx.currentTime + .35);
      g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.34, ctx.currentTime + .3);
      s.connect(g).connect(out); s.start(); motor = { s, g };
    }
  }
  const FX = {
    tap: () => tone(520, 620, 0, .06, { volume: .22 }),
    empty: () => { [0, .15].forEach(t => { tone(210, 150, t, .1, { type: 'triangle', volume: .4 }); noise(t, .05, 900, .22); }); },
    keys: () => { [0, .09, .16, .27, .34, .46, .53].forEach((t, i) => { noise(t, .035, i % 3 ? 2600 : 1700, .55, 'bandpass'); tone(330, 240, t, .03, { volume: .1 }); }); },
    lift: () => { tone(190, 460, 0, .24, { type: 'triangle', volume: .4 }); noise(0, .2, 1800, .06, 'bandpass'); },
    drop: () => { tone(170, 48, 0, .22, { volume: .7 }); noise(0, .13, 700, .5); tone(95, 60, .1, .1, { volume: .25 }); },
    skip: () => { tone(300, 130, 0, .16, { type: 'triangle', volume: .32 }); noise(.1, .1, 500, .25); },
    print: () => { tone(980, 980, 0, .05, { type: 'square', volume: .13 }); tone(1310, 1310, .06, .06, { type: 'square', volume: .13 }); },
    caught: () => { tone(300, 640, 0, .12, { type: 'triangle', volume: .34 }); tone(640, 420, .12, .14, { type: 'triangle', volume: .34 }); },
    right: () => { tone(660, 660, 0, .12, { type: 'triangle', volume: .3 }); tone(990, 990, .11, .28, { type: 'triangle', volume: .3 }); },
    wrong: () => { tone(233, 220, 0, .2, { type: 'sawtooth', volume: .36 }); tone(175, 140, .2, .38, { type: 'sawtooth', volume: .36 }); },
    error: () => { tone(120, 115, 0, .14, { type: 'square', volume: .3 }); tone(120, 90, .19, .3, { type: 'square', volume: .3 }); },
    hot: () => { noise(0, 1.1, 3200, .3, 'highpass'); tone(500, 90, 0, .7, { type: 'sawtooth', volume: .1 }); },
    bolt: () => { [1240, 1870, 2790].forEach((f, i) => tone(f, f * .985, 0, .32 - i * .07, { type: 'triangle', volume: .13 })); tone(800, 200, .18, .25, { volume: .15 }); },
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .11, i === 3 ? .5 : .15, { type: 'triangle', volume: .28 })),
    big: () => { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, f, i * .13, i === 6 ? .9 : .17, { type: 'triangle', volume: .26 })); [523, 659].forEach(f => tone(f, f, .78, .9, { volume: .12 })); }
  };
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : on && ctx.resume(); });
  return {
    play: name => { if (wake()) FX[name](); },
    belt,
    get on() { return on; },
    set on(v) { const run = beltOn; if (!v) belt(false); on = v; beltOn = run; if (v && run) belt(true); },
    names: Object.keys(FX)
  };
})();
