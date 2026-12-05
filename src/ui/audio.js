/**
 * Ambient village sound, synthesised live with the Web Audio API —
 * soft wind, a warm pad and distant sleigh-bell chimes. No audio files.
 * Nothing is created until the visitor presses "Play sound".
 */
export function createAmbience() {
  let ctx = null;
  let master = null;
  let bellTimer = 0;
  let chordTimer = 0;
  let playing = false;
  let padVoices = [];
  let bell = () => {};

  const CHORDS = [
    [196.0, 293.66, 369.99, 493.88], // Gmaj7
    [164.81, 246.94, 392.0, 493.88], // Em7
    [130.81, 261.63, 329.63, 493.88], // Cmaj7
    [146.83, 293.66, 369.99, 440.0], // D
  ];
  const BELLS = [783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98, 1760.0];

  function impulse(seconds = 3.2) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);

    const verb = ctx.createConvolver();
    verb.buffer = impulse();
    const verbGain = ctx.createGain();
    verbGain.gain.value = 0.55;
    verb.connect(verbGain).connect(master);

    // Wind: looping filtered noise with a slow swell
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < nd.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown-ish
      nd[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.22;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 180;
    lfo.connect(lfoAmt).connect(bp.frequency);
    const lfo2 = ctx.createOscillator();
    lfo2.frequency.value = 0.05;
    const lfo2Amt = ctx.createGain();
    lfo2Amt.gain.value = 0.1;
    lfo2.connect(lfo2Amt).connect(windGain.gain);
    src.connect(bp).connect(windGain).connect(master);
    src.start();
    lfo.start();
    lfo2.start();

    // Warm pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 900;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    padFilter.connect(padGain);
    padGain.connect(master);
    padGain.connect(verb);
    padVoices = CHORDS[0].map((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 ? 'triangle' : 'sine';
      o.frequency.value = f;
      o.detune.value = (i - 1.5) * 4;
      const g = ctx.createGain();
      g.gain.value = 0.25;
      o.connect(g).connect(padFilter);
      o.start();
      return o;
    });
    let chord = 0;
    chordTimer = setInterval(() => {
      chord = (chord + 1) % CHORDS.length;
      padVoices.forEach((o, i) => o.frequency.setTargetAtTime(CHORDS[chord][i], ctx.currentTime, 1.6));
    }, 9000);

    // Distant chimes
    bell = () => {
      if (!playing) return;
      const t = ctx.currentTime + 0.05;
      const f = BELLS[Math.floor(Math.random() * BELLS.length)];
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (pan) pan.pan.value = Math.random() * 1.4 - 0.7;
      [1, 2.76, 5.4].forEach((ratio, k) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * ratio;
        const pg = ctx.createGain();
        pg.gain.value = [1, 0.35, 0.12][k];
        o.connect(pg).connect(g);
        o.start(t);
        o.stop(t + 3.3);
      });
      (pan ? g.connect(pan) : g).connect(verb);
      if (pan) pan.connect(master); else g.connect(master);
      bellTimer = setTimeout(bell, 1400 + Math.random() * 2600);
    };
  }

  return {
    get playing() { return playing; },
    async play() {
      if (!ctx) build();
      playing = true;
      await ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.7, ctx.currentTime, 0.8);
      clearTimeout(bellTimer);
      bellTimer = setTimeout(bell, 700);
    },
    async pause() {
      playing = false;
      if (!ctx) return;
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      setTimeout(() => { if (!playing) ctx.suspend(); }, 900);
    },
    destroy() {
      clearInterval(chordTimer);
      clearTimeout(bellTimer);
      ctx?.close();
    },
  };
}
