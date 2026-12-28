/* Suit definitions + procedural suit textures + per-suit web shooter effects. */
const SuitLib = (function () {
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function toTexture(c) {
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 1;
    return t;
  }

  function drawWeb(ctx, w, h, color, step, lw, sag) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    for (let x = step / 2; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = step * 0.6; y < h; y += step) {
      ctx.beginPath();
      for (let x = 0; x < w; x += step) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + step / 2, y + (sag || step * 0.28), x + step, y);
      }
      ctx.stroke();
    }
  }

  function drawSpider(ctx, cx, cy, s, col, wide) {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = s * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.16, s * 0.2, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.28, s * 0.12, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    const spread = wide ? s * 1.15 : s * 0.78;
    for (let i = 0; i < 4; i++) {
      for (const sg of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + sg * s * 0.13, cy - s * 0.28 + i * s * 0.16);
        ctx.quadraticCurveTo(cx + sg * spread * 0.62, cy - s * 0.62 + i * s * 0.26, cx + sg * spread, cy - s * 0.5 + i * s * 0.36);
        ctx.stroke();
      }
    }
  }

  function drawEye(ctx, cx, cy, side, shape, lens, rim) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(side, 1);
    ctx.fillStyle = lens;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 4;
    if (shape === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(22, -20);
      ctx.lineTo(14, 12);
      ctx.quadraticCurveTo(-4, 16, -14, -12);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (shape === 'huge') {
      ctx.beginPath(); ctx.ellipse(0, 0, 25, 17, -0.22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (shape === 'round') {
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (shape === 'hood') {
      ctx.beginPath(); ctx.ellipse(0, 0, 22, 17, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else if (shape === 'tech') {
      ctx.beginPath(); ctx.moveTo(-16, -4); ctx.lineTo(-6, -14); ctx.lineTo(20, -10); ctx.lineTo(18, 8); ctx.lineTo(-8, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- SUIT TABLE (13 suits) ---------- */
  const SUITS = [
    {
      id: 'tasm1', name: 'The Amazing Spider-Man', short: 'TASM 1',
      primary: '#c0142e', secondary: '#183a8c', arm: '#c0142e', arm2: '#183a8c', leg: '#183a8c', glove: '#c0142e',
      web: { color: '#1a0a0c', step: 14, lw: 1.6 }, hem: '#183a8c',
      eye: { shape: 'round', lens: '#f4e8a4', rim: '#111111', size: 17 },
      spider: { col: '#3d2410', size: 19, wide: false },
      belt: '#111111', boot: '#18224e', feet: '#183a8c',
      organic: false,
      shooter: {
        label: 'Wrist shooter · sharp snap',
        particles: { color: 0xe8f1ff, count: 10, speed: 5, size: 0.07, life: 0.28, spread: 0.35, sparks: 0x9fd0ff, glint: 1 },
        sound: { f0: 3600, f1: 1500, q: 5, dur: 0.11, gain: 0.5, tone: 'square', toneF: 1250, toneF2: 900, toneGain: 0.07 }
      }
    },
    {
      id: 'tasm2', name: 'The Amazing Spider-Man 2', short: 'TASM 2',
      primary: '#d3112b', secondary: '#14348f', arm: '#d3112b', arm2: '#d3112b', leg: '#14348f', glove: '#d3112b',
      web: { color: '#161616', step: 11, lw: 1.5 }, hem: '#0d0d0d',
      eye: { shape: 'huge', lens: '#ffffff', rim: '#0b0b0b', size: 24 },
      spider: { col: '#0b0b0b', size: 27, wide: true },
      belt: '#0b0b0b', boot: '#c0142e', feet: '#c0142e',
      organic: false,
      shooter: {
        label: 'Big web blasts · double pulse',
        particles: { color: 0xffffff, count: 18, speed: 8, size: 0.11, life: 0.38, spread: 0.6, sparks: 0xffffff, glint: 2 },
        sound: { f0: 2600, f1: 700, q: 3, dur: 0.17, gain: 0.62, tone: 'triangle', toneF: 700, toneF2: 1400, toneGain: 0.12, durTone: 0.15 }
      }
    },
    {
      id: 'tobey2002', name: 'Spider-Man (2002)', short: 'SM 2002',
      primary: '#b8121f', secondary: '#1a3a9e', arm: '#b8121f', arm2: '#1a3a9e', leg: '#1a3a9e', glove: '#b8121f',
      web: { color: '#7a0a12', step: 13, lw: 2.2 }, hem: '#1a3a9e',
      eye: { shape: 'triangle', lens: '#ffffff', rim: '#141414', size: 20 },
      spider: { col: '#111111', size: 16, wide: false },
      belt: '#161616', boot: '#b8121f', feet: '#8f0d19',
      organic: true,
      shooter: {
        label: 'Organic web · soft thump',
        particles: { color: 0xffffff, count: 6, speed: 3, size: 0.1, life: 0.24, spread: 0.5, sparks: 0xffffff, glint: 0 },
        sound: { f0: 1300, f1: 420, q: 2, dur: 0.15, gain: 0.42 }
      }
    },
    {
      id: 'sm3symbiote', name: 'Spider-Man 3 Symbiote', short: 'SM3 Symbiote',
      primary: '#0c0c11', secondary: '#0c0c11', arm: '#0c0c11', arm2: '#0c0c11', leg: '#0c0c11', glove: '#0c0c11',
      web: { color: '#3a3a4a', step: 12, lw: 1.8 }, hem: '#1b1b26',
      eye: { shape: 'triangle', lens: '#f2f2f2', rim: '#000000', size: 21 },
      spider: { col: '#9a9aa8', size: 20, wide: true },
      belt: '#000000', boot: '#050508', feet: '#050508',
      organic: true, glossy: true,
      shooter: {
        label: 'Organic symbiote strand · dark whoosh',
        particles: { color: 0x6a6a8a, count: 9, speed: 4, size: 0.1, life: 0.32, spread: 0.45, sparks: 0x2a2a3a, glint: 0 },
        sound: { f0: 900, f1: 260, q: 1.6, dur: 0.19, gain: 0.46, tone: 'sawtooth', toneF: 180, toneF2: 90, toneGain: 0.05 }
      }
    },
    {
      id: 'tobeyblack', name: 'Tobey Black Suit', short: 'Tobey Black',
      primary: '#060608', secondary: '#060608', arm: '#060608', arm2: '#060608', leg: '#060608', glove: '#060608',
      web: { color: '#2c2c34', step: 16, lw: 1.2 }, hem: '#101014',
      eye: { shape: 'round', lens: '#ffffff', rim: '#000000', size: 20 },
      spider: { col: '#ffffff', size: 34, wide: true },
      belt: '#000000', boot: '#020203', feet: '#020203',
      organic: true, glossy: true,
      shooter: {
        label: 'Organic black suit · deep thwip',
        particles: { color: 0xdfe6ff, count: 7, speed: 3.4, size: 0.09, life: 0.26, spread: 0.4, sparks: 0xffffff, glint: 1 },
        sound: { f0: 1100, f1: 300, q: 1.8, dur: 0.17, gain: 0.48, tone: 'sine', toneF: 140, toneF2: 80, toneGain: 0.08 }
      }
    },
    {
      id: 'tobeyred', name: 'Tobey Red Suit', short: 'Tobey Red',
      primary: '#e01a2a', secondary: '#2148b8', arm: '#e01a2a', arm2: '#2148b8', leg: '#2148b8', glove: '#e01a2a',
      web: { color: '#8c8c96', step: 14, lw: 1.6 }, hem: '#1c3a9a',
      eye: { shape: 'triangle', lens: '#ffffff', rim: '#161616', size: 22 },
      spider: { col: '#111111', size: 18, wide: false },
      belt: '#141414', boot: '#e01a2a', feet: '#a8121f',
      organic: true,
      shooter: {
        label: 'Organic web · classic thwip',
        particles: { color: 0xffffff, count: 8, speed: 3.6, size: 0.09, life: 0.25, spread: 0.45, sparks: 0xffffff, glint: 1 },
        sound: { f0: 1700, f1: 520, q: 2.4, dur: 0.14, gain: 0.45, tone: 'triangle', toneF: 520, toneF2: 300, toneGain: 0.06 }
      }
    },
    {
      id: 'homemade', name: 'Homemade Suit', short: 'Homemade',
      primary: '#b3202a', secondary: '#26365e', arm: '#b3202a', arm2: '#7a808c', leg: '#2a3a62', glove: '#7a808c',
      web: { color: '#5e1016', step: 24, lw: 1.2 }, hem: '#7a808c',
      eye: { shape: 'hood', lens: '#ffffff', rim: '#1a1a1a', size: 23 },
      spider: null,
      belt: '#7a808c', boot: '#3a4a72', feet: '#3a4a72',
      hood: true, organic: false,
      shooter: {
        label: 'Homemade shooter · clunky thunk',
        particles: { color: 0xe6e2d6, count: 12, speed: 4.2, size: 0.12, life: 0.34, spread: 0.7, sparks: 0xd8a24a, glint: 0 },
        sound: { f0: 1500, f1: 420, q: 2.5, dur: 0.2, gain: 0.52, tone: 'square', toneF: 320, toneF2: 190, toneGain: 0.1 }
      }
    },
    {
      id: 'stark', name: 'Stark Suit', short: 'Stark',
      primary: '#cf1428', secondary: '#1b3fa0', arm: '#1b3fa0', arm2: '#cf1428', leg: '#1b3fa0', glove: '#cf1428',
      web: { color: '#1c1c22', step: 10, lw: 1.1 }, hem: '#17171c',
      eye: { shape: 'tech', lens: '#ffffff', rim: '#0f0f14', size: 24 },
      spider: { col: '#111111', size: 14, wide: false },
      belt: '#141418', boot: '#cf1428', feet: '#a80f20',
      tech: true, organic: false,
      shooter: {
        label: 'Stark tech shooter · sleek snap',
        particles: { color: 0xd9f4ff, count: 9, speed: 6, size: 0.06, life: 0.22, spread: 0.25, sparks: 0x4fd2ff, glint: 1 },
        sound: { f0: 4200, f1: 1900, q: 6, dur: 0.09, gain: 0.46, tone: 'sine', toneF: 1800, toneF2: 2400, toneGain: 0.08, durTone: 0.08 }
      }
    },
    {
      id: 'integrated', name: 'Integrated Suit (Far From Home)', short: 'Integrated',
      primary: '#c81026', secondary: '#12131c', arm: '#c81026', arm2: '#12131c', leg: '#12131c', glove: '#c81026',
      web: { color: '#08080c', step: 11, lw: 1.3 }, hem: '#d6a73a',
      eye: { shape: 'tech', lens: '#ffffff', rim: '#0d0d12', size: 24 },
      spider: { col: '#f2f2f2', size: 20, wide: true },
      belt: '#d6a73a', boot: '#c81026', feet: '#8e0a1c',
      tech: true, organic: false,
      shooter: {
        label: 'Integrated shooter · gold sparks',
        particles: { color: 0xfff0c0, count: 11, speed: 6.4, size: 0.065, life: 0.26, spread: 0.3, sparks: 0xffc83a, glint: 2 },
        sound: { f0: 3800, f1: 1600, q: 5, dur: 0.1, gain: 0.5, tone: 'triangle', toneF: 1500, toneF2: 1000, toneGain: 0.09 }
      }
    },
    {
      id: 'nightmonkey', name: 'Night Monkey', short: 'Night Monkey',
      primary: '#16161c', secondary: '#1f1f28', arm: '#16161c', arm2: '#2a2a34', leg: '#1a1a22', glove: '#2a2a34',
      web: { color: '#30303c', step: 22, lw: 1.1 }, hem: '#3a1218',
      eye: { shape: 'round', lens: '#d9dde8', rim: '#3a3a44', size: 18 },
      spider: null,
      belt: '#3a1218', boot: '#0f0f14', feet: '#0f0f14',
      goggles: true, organic: false,
      shooter: {
        label: 'Stealth shooter · muffled thwip',
        particles: { color: 0xb9c2d8, count: 8, speed: 4.6, size: 0.08, life: 0.28, spread: 0.4, sparks: 0xff3344, glint: 1 },
        sound: { f0: 1600, f1: 520, q: 2.2, dur: 0.13, gain: 0.4, tone: 'sine', toneF: 480, toneF2: 320, toneGain: 0.05 }
      }
    },
    {
      id: 'brandnewday', name: 'Brand New Day Suit', short: 'Brand New Day',
      primary: '#d9142c', secondary: '#1d47b8', arm: '#d9142c', arm2: '#1d47b8', leg: '#1d47b8', glove: '#d9142c',
      web: { color: '#141418', step: 12, lw: 1.4 }, hem: '#1d47b8',
      eye: { shape: 'oval', lens: '#ffffff', rim: '#101014', size: 20 },
      spider: { col: '#ffffff', size: 22, wide: false },
      belt: null, boot: '#d9142c', feet: '#a80f20',
      organic: false,
      shooter: {
        label: 'Crisp shooter · clean thwip',
        particles: { color: 0xffffff, count: 12, speed: 6.6, size: 0.075, life: 0.26, spread: 0.36, sparks: 0xffffff, glint: 2 },
        sound: { f0: 3200, f1: 1100, q: 4.5, dur: 0.12, gain: 0.52, tone: 'square', toneF: 1400, toneF2: 1000, toneGain: 0.07 }
      }
    },
    {
      id: 'ironspidercomic', name: 'Iron Spider (Comic)', short: 'Iron Spider Comic',
      primary: '#b3121e', secondary: '#d8a21e', arm: '#b3121e', arm2: '#d8a21e', leg: '#b3121e', glove: '#d8a21e',
      web: { color: '#e0b02a', step: 13, lw: 1.8 }, hem: '#e0b02a',
      eye: { shape: 'tech', lens: '#ffe27a', rim: '#3a2a08', size: 23 },
      spider: { col: '#e8b62a', size: 24, wide: false },
      belt: '#e0b02a', boot: '#d8a21e', feet: '#b3121e',
      legs: 3, metalColor: '#e0b02a', tech: true, organic: false,
      shooter: {
        label: 'Iron Spider shooter · metallic ring',
        particles: { color: 0xffe9a8, count: 12, speed: 6.8, size: 0.07, life: 0.28, spread: 0.34, sparks: 0xffbf2e, glint: 2 },
        sound: { f0: 3400, f1: 1400, q: 5, dur: 0.13, gain: 0.5, tone: 'triangle', toneF: 1900, toneF2: 1400, toneGain: 0.12 }
      }
    },
    {
      id: 'ironspidermcu', name: 'Iron Spider (MCU)', short: 'Iron Spider MCU',
      primary: '#c0111f', secondary: '#161a2a', arm: '#c0111f', arm2: '#e0a92a', leg: '#161a2a', glove: '#e0a92a',
      web: { color: '#e2b13a', step: 11, lw: 1.5 }, hem: '#e0a92a',
      eye: { shape: 'tech', lens: '#ffffff', rim: '#d8a21e', size: 25 },
      spider: { col: '#f0c040', size: 28, wide: true },
      belt: '#e0a92a', boot: '#161a2a', feet: '#c0111f',
      legs: 4, metalColor: '#e0a92a', tech: true, glossy: true, organic: false,
      shooter: {
        label: 'Iron Spider MCU · 4-nozzle burst',
        particles: { color: 0xfff3cc, count: 16, speed: 7.4, size: 0.07, life: 0.3, spread: 0.5, sparks: 0xffc83a, glint: 3, multi: 4 },
        sound: { f0: 4600, f1: 2000, q: 7, dur: 0.1, gain: 0.52, tone: 'sine', toneF: 2100, toneF2: 1500, toneGain: 0.13, durTone: 0.12 }
      }
    }
  ];

  function buildTextures(s) {
    const T = {};
    const webCfg = s.web || { color: '#111', step: 14, lw: 1.5 };

    /* torso front (128 x 160) */
    {
      const c = makeCanvas(128, 160), x = c.getContext('2d');
      x.fillStyle = s.primary; x.fillRect(0, 0, 128, 160);
      x.fillStyle = s.secondary;
      x.fillRect(0, 0, 12, 160); x.fillRect(116, 0, 12, 160);
      drawWeb(x, 128, 160, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      if (s.spider) drawSpider(x, 64, 92, s.spider.size, s.spider.col, s.spider.wide);
      if (s.belt) { x.fillStyle = s.belt; x.fillRect(0, 142, 128, 14); }
      if (s.tech) {
        x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 2;
        x.strokeRect(16, 18, 96, 108);
      }
      T.torsoFront = toTexture(c);
    }
    /* torso back */
    {
      const c = makeCanvas(128, 160), x = c.getContext('2d');
      x.fillStyle = s.primary; x.fillRect(0, 0, 128, 160);
      x.fillStyle = s.secondary;
      x.fillRect(0, 0, 12, 160); x.fillRect(116, 0, 12, 160);
      drawWeb(x, 128, 160, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      if (s.spider) drawSpider(x, 64, 86, (s.spider.size || 20) * 0.82, s.spider.col, s.spider.wide);
      if (s.belt) { x.fillStyle = s.belt; x.fillRect(0, 142, 128, 14); }
      T.torsoBack = toTexture(c);
    }
    /* torso sides */
    {
      const c = makeCanvas(64, 160), x = c.getContext('2d');
      x.fillStyle = s.secondary; x.fillRect(0, 0, 64, 160);
      drawWeb(x, 64, 160, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      if (s.belt) { x.fillStyle = s.belt; x.fillRect(0, 142, 64, 14); }
      T.side = toTexture(c);
    }
    /* head front: face */
    {
      const c = makeCanvas(128, 128), x = c.getContext('2d');
      x.fillStyle = s.primary; x.fillRect(0, 0, 128, 128);
      drawWeb(x, 128, 128, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      const ey = s.eye || { shape: 'round', lens: '#fff', rim: '#111', size: 18 };
      drawEye(x, 40, 64, 1, ey.shape, ey.lens, ey.rim);
      drawEye(x, 88, 64, -1, ey.shape, ey.lens, ey.rim);
      if (s.organic) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 0, 128, 6); }
      T.headFront = toTexture(c);
    }
    /* head other sides */
    {
      const c = makeCanvas(128, 128), x = c.getContext('2d');
      x.fillStyle = s.primary; x.fillRect(0, 0, 128, 128);
      drawWeb(x, 128, 128, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      T.head = toTexture(c);
    }
    /* arm: upper arm then forearm/glove color */
    {
      const c = makeCanvas(64, 128), x = c.getContext('2d');
      x.fillStyle = s.arm; x.fillRect(0, 0, 64, 78);
      x.fillStyle = s.arm2 || s.arm; x.fillRect(0, 78, 64, 50);
      drawWeb(x, 64, 128, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      T.arm = toTexture(c);
    }
    /* leg */
    {
      const c = makeCanvas(64, 128), x = c.getContext('2d');
      x.fillStyle = s.leg; x.fillRect(0, 0, 64, 128);
      drawWeb(x, 64, 128, webCfg.color, webCfg.step, webCfg.lw, webCfg.step * 0.3);
      x.fillStyle = s.boot || s.leg; x.fillRect(0, 108, 64, 20);
      T.leg = toTexture(c);
    }
    return T;
  }

  return { SUITS, buildTextures };
})();
