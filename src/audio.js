// Web shooter sounds, made with Web Audio (no sound files needed).
// Each suit passes its own numbers: f0..f1 sweep, noise, tone, mechanical clicks.

let ac = null;
let noiseBuf = null;

function ctx() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
    } catch (e) {
      return null;
    }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

function noise(c) {
  if (!noiseBuf) {
    const len = Math.floor(c.sampleRate * 0.6);
    noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

export const Sfx = {
  unlock() {
    ctx();
  },

  thwip(s) {
    const c = ctx();
    if (!c) return;
    const t0 = c.currentTime + 0.005;
    const gain = s.gain || 0.25;
    const dur = s.dur || 0.12;

    // airy sweep: noise through a bandpass that rises
    if (s.noise > 0) {
      const src = c.createBufferSource();
      src.buffer = noise(c);
      src.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.6;
      bp.frequency.setValueAtTime(s.f0, t0);
      bp.frequency.exponentialRampToValueAtTime(s.f1, t0 + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain * s.noise, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(bp).connect(g).connect(c.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    }

    // tonal part: the "pew" of the strand leaving the wrist
    if (s.tone > 0) {
      const osc = c.createOscillator();
      osc.type = s.toneType || 'sawtooth';
      osc.frequency.setValueAtTime(s.f0 * 0.7, t0);
      osc.frequency.exponentialRampToValueAtTime(s.f1 * 1.1, t0 + dur * 0.55);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain * s.tone, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    // mechanical clicks of the shooter
    const clicks = s.clicks || 0;
    for (let i = 0; i < clicks; i++) {
      const at = t0 + i * (s.clickGap || 0.03);
      const o = c.createOscillator();
      o.type = 'square';
      o.frequency.setValueAtTime(s.clickFreq || 2400, at);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(gain * 0.45, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.02);
      o.connect(g).connect(c.destination);
      o.start(at);
      o.stop(at + 0.03);
    }
  },
};
