/* WebAudio sound engine. All sounds are synthesized, no audio files. */
const Sound = (function () {
  let ctx = null;
  let master = null;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }

  function now() { return ctx.currentTime; }

  function noiseBuffer(dur) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function thwip(p) {
    if (!ctx) return;
    const t = now();
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(p.dur + 0.05);
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.Q.value = p.q || 4;
    filt.frequency.setValueAtTime(p.f0 || 2400, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(120, p.f1 || 900), t + p.dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p.gain || 0.5, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
    src.connect(filt); filt.connect(g); g.connect(master);
    src.start(t); src.stop(t + p.dur + 0.05);

    if (p.tone) {
      const o = ctx.createOscillator();
      o.type = p.tone;
      o.frequency.setValueAtTime(p.toneF || 880, t);
      o.frequency.exponentialRampToValueAtTime(p.toneF2 || (p.toneF || 880) * 0.6, t + (p.durTone || p.dur));
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.exponentialRampToValueAtTime((p.toneGain || 0.12), t + 0.01);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + (p.durTone || p.dur));
      o.connect(tg); tg.connect(master);
      o.start(t); o.stop(t + (p.durTone || p.dur) + 0.05);
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ctx) return;
    const t = now();
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function burst(dur, f, gain, q) {
    if (!ctx) return;
    const t = now();
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur);
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(f || 900, t);
    filt.frequency.exponentialRampToValueAtTime(Math.max(60, (f || 900) * 0.25), t + dur);
    filt.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt); filt.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
  }

  return {
    init,
    resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); },
    thwipFor(shooter) {
      const s = shooter || {};
      thwip({
        f0: s.f0, f1: s.f1, q: s.q, dur: s.dur, gain: s.gain,
        tone: s.tone, toneF: s.toneF, toneF2: s.toneF2, toneGain: s.toneGain, durTone: s.durTone
      });
    },
    jump() { tone(220, 0.14, 'triangle', 0.12, 380); },
    land() { burst(0.12, 500, 0.22, 1); },
    punch() { burst(0.09, 1400, 0.35, 2); tone(140, 0.09, 'square', 0.06, 70); },
    hitPlayer() { burst(0.18, 700, 0.45, 1); tone(180, 0.16, 'sawtooth', 0.1, 80); },
    hitVillain() { burst(0.12, 1800, 0.32, 2); tone(300, 0.08, 'square', 0.06, 160); },
    explosion() { burst(0.55, 1100, 0.7, 1); tone(90, 0.4, 'sine', 0.25, 40); },
    zap() { burst(0.2, 5200, 0.4, 8); tone(1400, 0.1, 'sawtooth', 0.06, 400); },
    charge() { tone(160, 0.7, 'sawtooth', 0.08, 520); },
    levelUp() { tone(523, 0.14, 'triangle', 0.18); setTimeout(() => tone(659, 0.14, 'triangle', 0.18), 110); setTimeout(() => tone(784, 0.24, 'triangle', 0.2), 220); },
    unlock() { tone(660, 0.16, 'sine', 0.16, 990); },
    webHit() { burst(0.1, 900, 0.28, 2); },
    select() { tone(880, 0.07, 'square', 0.06, 1320); }
  };
})();
