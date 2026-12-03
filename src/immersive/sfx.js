/**
 * Tiny procedural sound engine. Everything is synthesised with WebAudio so the
 * demo works offline and needs no audio assets.
 */
let ctx = null;
let master = null;
let spatialDest = null; // when set, one-shot tones route through a 3D panner
let muted = false;
const loops = {};

function ensure() {
  if (ctx) return ctx;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp);
    comp.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.setTargetAtTime(value ? 0 : 0.9, ctx.currentTime, 0.05);
}
export const isMuted = () => muted;

/** Keep the WebAudio listener glued to the headset (used for XR spatial cues). */
export function setListener(px, py, pz, fx, fy, fz) {
  if (!ctx) return;
  const l = ctx.listener;
  if (l.positionX) {
    l.positionX.value = px; l.positionY.value = py; l.positionZ.value = pz;
    l.forwardX.value = fx; l.forwardY.value = fy; l.forwardZ.value = fz;
    l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
  } else if (l.setPosition) {
    l.setPosition(px, py, pz);
    l.setOrientation(fx, fy, fz, 0, 1, 0);
  }
}

function noiseBuffer(seconds = 1) {
  const c = ensure();
  const buffer = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function env(gainNode, t, attack, peak, decay) {
  gainNode.gain.setValueAtTime(0.0001, t);
  gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function tone({ type = 'sine', from, to = from, dur = 0.2, vol = 0.2, delay = 0, attack = 0.01 }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  env(g, t, attack, vol, dur);
  osc.connect(g);
  g.connect(spatialDest || master);
  osc.start(t);
  osc.stop(t + dur + attack + 0.05);
}

function noise({ dur = 0.2, vol = 0.2, freq = 800, q = 1, type = 'bandpass', delay = 0, sweepTo }) {
  const c = ensure();
  if (!c) return;
  const t = c.currentTime + delay;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(Math.max(0.2, dur + 0.1));
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
  f.Q.value = q;
  const g = c.createGain();
  env(g, t, 0.008, vol, dur);
  src.connect(f);
  f.connect(g);
  g.connect(spatialDest || master);
  src.start(t);
  src.stop(t + dur + 0.1);
}

let mood = 0; // 0 calm .. 1 tense (drives the generative score)
const midi = (m) => 440 * 2 ** ((m - 69) / 12);

function voiceTo(c, dest, { freq, t, dur, type = 'triangle', vol = 0.05, attack = 0.05 }) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// [root midi note, chord intervals]
const CALM = [[48, [0, 4, 7, 11]], [45, [0, 3, 7, 10]], [41, [0, 4, 7, 11]], [43, [0, 4, 7, 10]]];
const TENSE = [[45, [0, 3, 7]], [41, [0, 4, 7]], [38, [0, 3, 7]], [40, [0, 4, 8]]];

export const sfx = {
  ui() { tone({ type: 'triangle', from: 520, to: 700, dur: 0.09, vol: 0.12 }); },
  select() { tone({ type: 'triangle', from: 380, to: 560, dur: 0.12, vol: 0.14 }); },
  warn() {
    tone({ type: 'sawtooth', from: 190, to: 120, dur: 0.28, vol: 0.12 });
    tone({ type: 'square', from: 140, to: 90, dur: 0.28, vol: 0.05, delay: 0.04 });
  },
  success() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone({ type: 'triangle', from: f, dur: 0.32, vol: 0.14, delay: i * 0.075 }));
  },
  fanfare() {
    [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone({ type: 'triangle', from: f, dur: 0.55, vol: 0.12, delay: i * 0.11 }));
    [196, 261.6, 329.6].forEach((f) => tone({ type: 'sine', from: f, dur: 1.6, vol: 0.12, delay: 0.55 }));
  },
  growl() {
    noise({ dur: 1.4, vol: 0.14, freq: 180, q: 4, type: 'bandpass', sweepTo: 120 });
    tone({ type: 'sawtooth', from: 72, to: 58, dur: 1.4, vol: 0.09, attack: 0.25 });
  },
  bark(delay = 0) {
    tone({ type: 'sawtooth', from: 420, to: 190, dur: 0.17, vol: 0.2, delay });
    noise({ dur: 0.15, vol: 0.18, freq: 1100, q: 1.3, delay });
  },
  bite() {
    tone({ type: 'sine', from: 130, to: 38, dur: 0.5, vol: 0.5 });
    noise({ dur: 0.22, vol: 0.4, freq: 1700, q: 0.8, type: 'highpass' });
    tone({ type: 'triangle', from: 720, to: 320, dur: 0.35, vol: 0.16, delay: 0.1 });
  },
  whoosh() { noise({ dur: 0.5, vol: 0.16, freq: 400, q: 0.7, sweepTo: 3000 }); },
  thump() { tone({ type: 'sine', from: 90, to: 45, dur: 0.18, vol: 0.4 }); },
  heartbeat() {
    tone({ type: 'sine', from: 70, to: 42, dur: 0.14, vol: 0.34 });
    tone({ type: 'sine', from: 62, to: 38, dur: 0.16, vol: 0.24, delay: 0.17 });
  },
  tap() { tone({ type: 'sine', from: 900, to: 400, dur: 0.07, vol: 0.06 }); },
  ding() { tone({ type: 'sine', from: 1319, dur: 0.6, vol: 0.12 }); },
  start(name, build) {
    if (loops[name]) return loops[name];
    const c = ensure();
    if (!c) return null;
    loops[name] = build(c);
    return loops[name];
  },
  stop(name) {
    const loop = loops[name];
    if (!loop) return;
    try { loop.stop(); } catch { /* already stopped */ }
    delete loops[name];
  },
  /** Looping stuff */
  water(on) {
    if (!on) { this.stop('water'); return; }
    this.start('water', (c) => {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(2);
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.6;
      const g = c.createGain(); g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 0.2);
      src.connect(f); f.connect(g); g.connect(master); src.start();
      return { stop() { g.gain.setTargetAtTime(0.0001, c.currentTime, 0.08); setTimeout(() => src.stop(), 300); } };
    });
  },
  siren(on) {
    if (!on) { this.stop('siren'); return; }
    this.start('siren', (c) => {
      const osc = c.createOscillator();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      const g = c.createGain();
      osc.type = 'triangle'; osc.frequency.value = 820;
      lfo.type = 'square'; lfo.frequency.value = 1.6; lfoGain.gain.value = 190;
      g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.07, c.currentTime + 1.2);
      lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
      osc.connect(g); g.connect(master); osc.start(); lfo.start();
      return {
        stop() {
          g.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
          setTimeout(() => { osc.stop(); lfo.stop(); }, 1800);
        },
      };
    });
  },
  ambience(on) {
    if (!on) { this.stop('ambience'); return; }
    this.start('ambience', (c) => {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(4);
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 520;
      const g = c.createGain(); g.gain.value = 0.035;
      src.connect(f); f.connect(g); g.connect(master); src.start();
      return { stop() { g.gain.setTargetAtTime(0.0001, c.currentTime, 0.3); setTimeout(() => src.stop(), 1200); } };
    });
  },
  drone(on) {
    if (!on) { this.stop('drone'); return; }
    this.start('drone', (c) => {
      const a = c.createOscillator(); const b = c.createOscillator();
      a.type = 'sawtooth'; b.type = 'sawtooth';
      a.frequency.value = 55; b.frequency.value = 58.3;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
      const g = c.createGain(); g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 3);
      a.connect(f); b.connect(f); f.connect(g); g.connect(master); a.start(); b.start();
      return { stop() { g.gain.setTargetAtTime(0.0001, c.currentTime, 0.25); setTimeout(() => { a.stop(); b.stop(); }, 1200); } };
    });
  },
  /* ---------------------- v3: world sounds ----------------------- */
  footstep(sprint = false) {
    noise({ dur: 0.07, vol: sprint ? 0.07 : 0.045, freq: 1500, q: 0.9, type: 'bandpass' });
    tone({ type: 'sine', from: 120, to: 62, dur: 0.07, vol: sprint ? 0.08 : 0.05 });
  },
  horn() {
    [0, 0.42].forEach((d) => {
      tone({ type: 'sawtooth', from: 430, dur: 0.3, vol: 0.07, delay: d, attack: 0.02 });
      tone({ type: 'square', from: 540, dur: 0.3, vol: 0.04, delay: d, attack: 0.02 });
    });
  },
  chirp(base = 2600) {
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i += 1) {
      tone({ type: 'sine', from: base * (1 + Math.random() * 0.3), to: base * (0.75 + Math.random() * 0.5), dur: 0.07, vol: 0.022, delay: i * 0.09 });
    }
  },
  distantBark() {
    [0, 0.27].forEach((d) => tone({ type: 'sawtooth', from: 330, to: 150, dur: 0.18, vol: 0.035, delay: d }));
  },
  /** Play any one-shot cue from a 3D position: sfx.at('ding', x, y, z, { rolloff: 0.4 }). */
  at(name, x, y, z, opts = {}) {
    const c = ensure();
    if (!c || !master || typeof this[name] !== 'function') return;
    const p = c.createPanner();
    p.panningModel = 'HRTF';
    p.distanceModel = 'inverse';
    p.refDistance = opts.ref ?? 1.5;
    p.rolloffFactor = opts.rolloff ?? 1;
    if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
    p.connect(master);
    spatialDest = p;
    try { this[name](); } finally { spatialDest = null; }
    window.setTimeout(() => { try { p.disconnect(); } catch { /* already gone */ } }, 3000);
  },
  tick() { tone({ type: 'square', from: 880, dur: 0.05, vol: 0.05 }); },
  collect() {
    [880, 1175, 1568].forEach((f, i) => tone({ type: 'sine', from: f, dur: 0.14, vol: 0.1, delay: i * 0.055 }));
  },
  /** A positional engine voice. Returns { set(speed, gain, pan, closing), stop() }. */
  engine() {
    const c = ensure();
    if (!c) return null;
    const o1 = c.createOscillator();
    const o2 = c.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'square';
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 260;
    f.Q.value = 2;
    const g = c.createGain();
    g.gain.value = 0;
    const p = c.createStereoPanner ? c.createStereoPanner() : null;
    o1.connect(f); o2.connect(f); f.connect(g);
    if (p) { g.connect(p); p.connect(master); } else { g.connect(master); }
    o1.start(); o2.start();
    let dead = false;
    return {
      set(speed, gain, pan = 0, closing = 0) {
        if (dead) return;
        const t = c.currentTime;
        const hz = (36 + speed * 6.5) * (1 + closing / 55);
        o1.frequency.setTargetAtTime(hz, t, 0.1);
        o2.frequency.setTargetAtTime(hz * 0.5, t, 0.1);
        f.frequency.setTargetAtTime(200 + speed * 38, t, 0.1);
        g.gain.setTargetAtTime(gain, t, 0.12);
        if (p) p.pan.setTargetAtTime(pan, t, 0.1);
      },
      stop() {
        dead = true;
        g.gain.setTargetAtTime(0, c.currentTime, 0.05);
        setTimeout(() => { try { o1.stop(); o2.stop(); } catch { /* already stopped */ } }, 300);
      },
    };
  },
  birds(on) {
    if (!on) { this.stop('birds'); return; }
    this.start('birds', () => {
      let alive = true;
      let timer = 0;
      const loop = () => {
        if (!alive) return;
        if (Math.random() < 0.14) sfx.distantBark(); else sfx.chirp(2100 + Math.random() * 1900);
        timer = window.setTimeout(loop, 1800 + Math.random() * 4200);
      };
      timer = window.setTimeout(loop, 900);
      return { stop() { alive = false; window.clearTimeout(timer); } };
    });
  },
  setMood(v) { mood = Math.max(0, Math.min(1, v)); },
  /** Generative score: warm major pads + plucks when calm, minor + pulse when stressed. */
  music(on) {
    if (!on) { this.stop('music'); return; }
    this.start('music', (c) => {
      const bus = c.createGain();
      bus.gain.setValueAtTime(0.0001, c.currentTime);
      bus.gain.exponentialRampToValueAtTime(0.55, c.currentTime + 3);
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      const echo = c.createDelay(1);
      echo.delayTime.value = 0.34;
      const fb = c.createGain();
      fb.gain.value = 0.32;
      const wet = c.createGain();
      wet.gain.value = 0.35;
      bus.connect(lp); lp.connect(master);
      lp.connect(echo); echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(master);

      const chordDur = 5.2;
      let nextChord = c.currentTime + 0.2;
      let chordIdx = 0;
      let nextStep = nextChord;
      let curChord = CALM[0];
      let stepNo = 0;
      const schedule = () => {
        const now = c.currentTime;
        while (nextChord < now + 1.2) {
          const set = mood > 0.45 ? TENSE : CALM;
          curChord = set[chordIdx % set.length];
          chordIdx += 1;
          const [root, notes] = curChord;
          voiceTo(c, bus, { freq: midi(root - 12), t: nextChord, dur: chordDur + 0.8, type: 'sine', vol: 0.07, attack: 1.2 });
          notes.forEach((n) => voiceTo(c, bus, { freq: midi(root + 12 + n), t: nextChord, dur: chordDur + 1, type: 'triangle', vol: 0.032, attack: 1.4 }));
          nextChord += chordDur;
        }
        const stepLen = mood > 0.45 ? 0.2 : 0.36;
        while (nextStep < now + 1.2) {
          const [root, notes] = curChord;
          if (mood > 0.45) {
            if (stepNo % 4 === 0) voiceTo(c, bus, { freq: midi(root - 12), t: nextStep, dur: 0.28, type: 'sine', vol: 0.09, attack: 0.01 });
            if (stepNo % 2 === 1) voiceTo(c, bus, { freq: midi(root + 24 + notes[stepNo % notes.length]), t: nextStep, dur: 0.3, type: 'triangle', vol: 0.02, attack: 0.01 });
          } else if (Math.random() < 0.72) {
            const n = notes[Math.floor(Math.random() * notes.length)];
            voiceTo(c, bus, { freq: midi(root + 24 + n), t: nextStep, dur: 1.1, type: 'sine', vol: 0.03, attack: 0.012 });
          }
          stepNo += 1;
          nextStep += stepLen;
        }
      };
      schedule();
      const timer = window.setInterval(schedule, 250);
      return {
        stop() {
          window.clearInterval(timer);
          bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.4);
        },
      };
    });
  },
  stopAll() { Object.keys(loops).forEach((k) => this.stop(k)); },
};
