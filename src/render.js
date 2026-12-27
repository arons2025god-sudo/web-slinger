// Canvas 2D renderer: night city, buildings with lit windows, articulated hero.

export class Renderer {
  constructor(canvas, world) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.world = world;
    this.W = 1;
    this.H = 1;
    this.dpr = 1;
    this.time = 0;
    this.zoom = 1;
    this.stars = [];
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      this.stars.push({ x: rnd(), y: rnd() * 0.62, r: 0.6 + rnd() * 1.4, p: rnd() * 6.28 });
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    this.canvas.width = Math.floor(W * dpr);
    this.canvas.height = Math.floor(H * dpr);
    this.canvas.style.width = W + 'px';
    this.canvas.style.height = H + 'px';
    this.W = W;
    this.H = H;
    this.dpr = dpr;
  }

  // pixels per meter: the hero takes about a sixth of the screen height
  scale() {
    return (this.W >= this.H ? this.H / 12 : this.H / 19) * this.zoom;
  }

  drawSkyline(ctx, cam, s, sy, parallax, color, scaleH) {
    const far = this.world.far;
    const span = 2600;
    const offset = cam.x * parallax;
    ctx.fillStyle = color;
    const start = Math.floor(offset / span) - 1;
    const yb = sy(0) + 2;
    for (let k = start; k < start + 3; k++) {
      for (const t of far) {
        const wx = t.x + k * span;
        const x = (wx - offset) * s + this.W / 2;
        const w = t.w * s;
        const h = t.h * s * scaleH * 0.12;
        if (x + w < 0 || x > this.W) continue;
        ctx.fillRect(x, yb - h, w, h);
      }
    }
  }

  drawBuilding(ctx, b, s, sx, sy) {
    const x1 = sx(b.x1);
    const x2 = sx(b.x2);
    if (x2 < -10 || x1 > this.W + 10) return;
    const yTop = sy(b.h);
    const yBot = sy(0);

    const pal = ['#1d2542', '#232b4a', '#2a2440', '#1a2836', '#262a3d'];
    ctx.fillStyle = pal[b.tone % pal.length];
    ctx.fillRect(x1, yTop, x2 - x1, yBot - yTop);

    // lit edges
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(x1, yTop, Math.max(2, 0.3 * s), yBot - yTop);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.fillRect(x2 - Math.max(2, 0.3 * s), yTop, Math.max(2, 0.3 * s), yBot - yTop);

    // roof cap
    ctx.fillStyle = '#0c1124';
    ctx.fillRect(x1 - 0.35 * s, yTop - 0.45 * s, x2 - x1 + 0.7 * s, 0.55 * s);
    if (b.roof) {
      ctx.fillStyle = '#111831';
      ctx.fillRect(x1 + (x2 - x1) * 0.32, yTop - 2.3 * s, 1.7 * s, 1.9 * s);
    }

    // rooftop antenna with a blinking red light
    const ax = x1 + (x2 - x1) * 0.72;
    ctx.strokeStyle = '#2a3350';
    ctx.lineWidth = Math.max(1, 0.1 * s);
    ctx.beginPath();
    ctx.moveTo(ax, yTop);
    ctx.lineTo(ax, yTop - 2.5 * s);
    ctx.stroke();
    const blink = Math.sin(this.time * 2.4 + b.seed * 1.7) > 0.4 ? 1 : 0.12;
    ctx.fillStyle = `rgba(255,80,90,${blink * 0.9})`;
    ctx.beginPath();
    ctx.arc(ax, yTop - 2.6 * s, Math.max(1.2, 0.16 * s), 0, Math.PI * 2);
    ctx.fill();

    // neon signs on some facades
    const sign = Math.floor(hash3(b.seed, 7, 3) * 5);
    if (sign < 2 && b.x2 - b.x1 > 10) {
      const neon = ['#ff3b7c', '#35e0ff', '#ffd35c'][(b.seed + sign) % 3];
      const sw = (b.x2 - b.x1) * 0.42;
      const sxr = x1 + (x2 - x1) * (sign === 0 ? 0.16 : 0.48);
      const syr = yTop + 1.6 * s;
      ctx.globalAlpha = 0.22 + 0.06 * Math.sin(this.time * 6 + b.seed);
      ctx.fillStyle = neon;
      ctx.fillRect(sxr - 0.3 * s, syr - 0.3 * s, sw * s + 0.6 * s, 2.0 * s);
      ctx.globalAlpha = 0.95;
      ctx.fillRect(sxr, syr, sw * s, 1.4 * s);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#0a0e1c';
      ctx.fillRect(sxr + 0.25 * s, syr + 0.28 * s, sw * s - 0.5 * s, 0.26 * s);
      ctx.fillRect(sxr + 0.25 * s, syr + 0.78 * s, Math.max(0.3 * s, sw * s - 0.9 * s), 0.26 * s);
    }

    // windows
    const cw = 2.2;
    const ch = 2.5;
    const ww = 1.15;
    const wh = 1.3;
    const cols = Math.floor((b.x2 - b.x1 - 1.4) / cw);
    const rows = Math.floor((b.h - 3.6) / ch);
    if (cols < 1 || rows < 1) return;
    const startX = b.x1 + (b.x2 - b.x1 - cols * cw) / 2 + (cw - ww) / 2;
    const startY = 2.2;
    const wpx = Math.max(1, ww * s);
    const hpx = Math.max(1, wh * s);
    for (let j = 0; j < rows; j++) {
      const ypx = sy(startY + j * ch + wh);
      if (ypx > this.H || ypx + hpx < 0) continue;
      for (let i = 0; i < cols; i++) {
        const hsh = hash3(b.seed, i, j);
        if (hsh < 0.42) continue;
        ctx.fillStyle = hsh > 0.82 ? '#ffd58a' : hsh > 0.68 ? '#8fe6e0' : '#7fa8ff';
        ctx.fillRect(sx(startX + i * cw), ypx, wpx, hpx);
      }
    }
  }

  drawSpider(ctx, cx, cy, sc, color, kind) {
    const w = kind === 'gold' ? 1.25 : kind === 'wide' ? 1.1 : 0.95;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.015 * sc, 0.03 * sc, 0.07 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy - 0.07 * sc, 0.022 * sc, 0.038 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 0.022 * sc;
    const reach = 0.115 * sc * w;
    const dirs = [-0.1, -0.055, 0.055, 0.1];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const y0 = cy - 0.055 * sc + i * 0.042 * sc;
        ctx.beginPath();
        ctx.moveTo(cx + side * 0.015 * sc, y0);
        ctx.lineTo(cx + side * reach * 0.62, y0 + dirs[i] * 0.45 * sc);
        ctx.lineTo(cx + side * reach, y0 + dirs[i] * 1.35 * sc);
        ctx.stroke();
      }
    }
  }

  drawWebLines(ctx, x, y, w, h, color, lw) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    const step = w / 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * step, y);
      ctx.lineTo(x + i * step - w * 0.25, y + h);
      ctx.stroke();
    }
    const rows = Math.round(h / (w / 4));
    for (let j = 0; j <= rows; j++) {
      const ry = y + (j * h) / rows;
      ctx.beginPath();
      ctx.moveTo(x, ry + 0.02);
      ctx.quadraticCurveTo(x + w / 2, ry - 0.03, x + w, ry + 0.02);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPlayer(ctx, p, sx, sy, s) {
    const suit = p.suit;
    const look = suit.look;
    const pose = poseFor(p, this.time);

    ctx.save();
    ctx.translate(sx(p.x), sy(p.y));
    ctx.scale(s * (p.facing >= 0 ? 1 : -1), s);
    // lean around the hips
    ctx.translate(0, -1.0);
    if (p.spinT > 0) ctx.rotate(p.rot);
    else ctx.rotate(pose.lean);
    ctx.translate(0, 1.0);

    const black = '#08090f';
    const primary = hexColor(suit.primary);
    const c = {
      torso: look.torso || primary,
      flank: look.flank || null,
      head: look.head || look.torso || primary,
      upperArm: look.upperArm || primary,
      forearm: look.forearm || look.upperArm || primary,
      hand: look.hand || look.forearm || look.upperArm || primary,
      thigh: look.thigh || hexColor(suit.secondary),
      boot: look.boot || look.thigh || primary,
      bootSplit: look.bootSplit == null ? 0.4 : look.bootSplit,
    };

    // two-bone limb; colorB covers the lower part of the second bone from split
    const limb = (ox, oy, a1, l1, a2, l2, w, colorA, colorB, split) => {
      const ex = ox + Math.sin(a1) * l1;
      const ey = oy + Math.cos(a1) * l1;
      const hx = ex + Math.sin(a1 + a2) * l2;
      const hy = ey + Math.cos(a1 + a2) * l2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ex, ey);
      ctx.lineTo(hx, hy);
      ctx.strokeStyle = black;
      ctx.lineWidth = w + 0.15;
      ctx.stroke();
      ctx.strokeStyle = colorA;
      ctx.lineWidth = w;
      ctx.stroke();
      if (colorB && colorB !== colorA) {
        const f = split == null ? 0.4 : split;
        const mx = ex + (hx - ex) * f;
        const my = ey + (hy - ey) * f;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(hx, hy);
        ctx.strokeStyle = colorB;
        ctx.lineWidth = w;
        ctx.stroke();
      }
      return [hx, hy, ex, ey];
    };

    const SH = -1.38; // shoulders
    const HIP = -0.95; // hips

    // iron spider mechanical legs (4) behind the body
    if (look.spiderLegs) {
      const legC = look.goldLines || '#ffd45e';
      const sway = Math.sin(this.time * 4) * 0.08 + clamp(p.vx * 0.012, -0.25, 0.25);
      const baseAngles = [-2.6, -2.05, 2.05, 2.6];
      for (let k = 0; k < 4; k++) {
        const a = baseAngles[k] + sway * (k % 2 ? 1 : -1) + (p.rope ? (k < 2 ? -0.3 : 0.3) : 0);
        const ox = -0.08, oy = -1.22;
        const kx = ox + Math.cos(a) * 0.4, ky = oy + Math.sin(a) * 0.4;
        const a2 = a + (k < 2 ? 0.55 : -0.55);
        const tx = kx + Math.cos(a2) * 0.46, ty = ky + Math.sin(a2) * 0.46;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(kx, ky);
        ctx.lineTo(tx, ty);
        ctx.strokeStyle = '#11131a';
        ctx.lineWidth = 0.15;
        ctx.stroke();
        ctx.strokeStyle = legC;
        ctx.lineWidth = 0.085;
        ctx.stroke();
        ctx.fillStyle = '#11131a';
        ctx.beginPath();
        ctx.arc(kx, ky, 0.055, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // back arm
    let hand = limb(-0.14, SH, pose.armL[0], 0.38, pose.armL[1], 0.36, 0.17, c.upperArm, c.forearm, 0.15);
    this.drawCircle(ctx, hand[0], hand[1], 0.1, c.hand, black);
    // back leg
    let foot = limb(0, HIP, pose.legL[0], 0.48, pose.legL[1], 0.48, 0.21, c.thigh, c.boot, c.bootSplit);
    this.drawCircle(ctx, foot[0], foot[1], 0.12, c.boot, black);
    // front leg
    foot = limb(0, HIP, pose.legR[0], 0.48, pose.legR[1], 0.48, 0.21, c.thigh, c.boot, c.bootSplit);
    this.drawCircle(ctx, foot[0], foot[1], 0.12, c.boot, black);

    // torso
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -0.98);
    ctx.lineTo(0, -1.42);
    ctx.strokeStyle = black;
    ctx.lineWidth = 0.46 + 0.15;
    ctx.stroke();
    ctx.strokeStyle = c.torso;
    ctx.lineWidth = 0.46;
    ctx.stroke();

    // blue or black side panels
    if (c.flank) {
      ctx.strokeStyle = c.flank;
      ctx.lineWidth = 0.12;
      ctx.beginPath();
      ctx.moveTo(-0.18, -0.99);
      ctx.lineTo(-0.17, -1.41);
      ctx.moveTo(0.18, -0.99);
      ctx.lineTo(0.17, -1.41);
      ctx.stroke();
    }

    // belt / gold trim on the waist
    if (look.belt) {
      ctx.strokeStyle = look.belt;
      ctx.lineWidth = 0.075;
      ctx.beginPath();
      ctx.moveTo(-0.2, -1.0);
      ctx.lineTo(0.2, -1.0);
      ctx.stroke();
    }
    if (look.goldLines) {
      ctx.strokeStyle = look.goldLines;
      ctx.lineWidth = 0.035;
      ctx.beginPath();
      ctx.moveTo(-0.2, -1.06);
      ctx.lineTo(0.2, -1.06);
      ctx.stroke();
    }

    if (look.trim) {
      ctx.strokeStyle = look.trim;
      ctx.lineWidth = 0.032;
      ctx.beginPath();
      ctx.moveTo(-0.16, -1.4);
      ctx.lineTo(-0.13, -1.0);
      ctx.moveTo(0.16, -1.4);
      ctx.lineTo(0.13, -1.0);
      ctx.stroke();
    }

    // stealth harness straps
    if (look.straps) {
      ctx.strokeStyle = look.straps;
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.moveTo(-0.15, -1.4);
      ctx.lineTo(0.12, -1.12);
      ctx.moveTo(0.15, -1.4);
      ctx.lineTo(-0.12, -1.12);
      ctx.stroke();
    }

    // raised web pattern on the torso
    if (look.web) {
      this.drawWebLines(ctx, -0.22, -1.42, 0.44, 0.42, look.web, 0.022);
    }

    // zipper on the homemade hoodie
    if (look.zipper) {
      ctx.strokeStyle = look.zipper;
      ctx.lineWidth = 0.03;
      ctx.beginPath();
      ctx.moveTo(0.02, -1.44);
      ctx.lineTo(0.02, -0.98);
      ctx.stroke();
    }

    // glossy highlight (black suit, iron spider)
    if (look.sheen) {
      ctx.strokeStyle = `rgba(255,255,255,${look.sheen * 0.5})`;
      ctx.lineWidth = 0.06;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0.07, -1.35);
      ctx.lineTo(0.07, -1.1);
      ctx.stroke();
    }

    // spider emblem
    const em = look.emblem;
    if (em && em.type !== 'none') {
      this.drawSpider(ctx, 0, -1.2, em.scale, em.color, em.type);
    }

    // front arm
    hand = limb(0.14, SH, pose.armR[0], 0.38, pose.armR[1], 0.36, 0.17, c.upperArm, c.forearm, 0.15);
    this.drawCircle(ctx, hand[0], hand[1], 0.1, c.hand, black);

    // gold arm bands (iron spider / integrated)
    if (look.goldLines) {
      const ex = hand[2], ey = hand[3];
      const bx = ex + (hand[0] - ex) * 0.55;
      const by = ey + (hand[1] - ey) * 0.55;
      const ang = Math.atan2(hand[1] - ey, hand[0] - ex);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.fillStyle = look.goldLines;
      ctx.fillRect(-0.045, -0.115, 0.09, 0.23);
      ctx.restore();
    }

    // web shooter on the front wrist
    const sh = look.shooter;
    if (sh) {
      const ex = hand[2], ey = hand[3];
      const bx = ex + (hand[0] - ex) * 0.78;
      const by = ey + (hand[1] - ey) * 0.78;
      const ang = Math.atan2(hand[1] - ey, hand[0] - ex);
      const bw = sh.chunky ? 0.13 : 0.085;
      const bh = sh.chunky ? 0.14 : 0.11;
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(ang);
      ctx.fillStyle = '#0a0b10';
      ctx.fillRect(-bw - 0.02, -bh - 0.02, bw * 2 + 0.04, bh * 2 + 0.04);
      ctx.fillStyle = sh.color;
      ctx.fillRect(-bw, -bh, bw * 2, bh * 2);
      const flash = p.shotFlash > 0;
      ctx.fillStyle = flash ? '#ffffff' : sh.led;
      if (flash) {
        ctx.shadowColor = sh.led;
        ctx.shadowBlur = 10;
      }
      ctx.beginPath();
      ctx.arc(bw * 0.35, 0, flash ? 0.06 : 0.038, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // head
    this.drawCircle(ctx, 0, -1.66, 0.2, c.head, black);
    if (look.web) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, -1.66, 0.2, 0, Math.PI * 2);
      ctx.clip();
      ctx.strokeStyle = look.web;
      ctx.lineWidth = 0.022;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(0.02 + i * 0.08, -1.9);
        ctx.lineTo(0.02 + i * 0.055, -1.42);
        ctx.stroke();
      }
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.moveTo(-0.22, -1.82 + j * 0.1);
        ctx.quadraticCurveTo(0.02, -1.88 + j * 0.1, 0.24, -1.8 + j * 0.1);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (look.sheen) {
      ctx.strokeStyle = `rgba(255,255,255,${look.sheen * 0.6})`;
      ctx.lineWidth = 0.045;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -1.66, 0.14, -1.9, -1.2);
      ctx.stroke();
    }

    // eyes
    const ey = look.eyes;
    const es = ey.scale;
    let rx = 0.068 * es;
    let ry = 0.05 * es;
    let rot = -0.3;
    let rimW = 0.03;
    if (ey.type === 'tobey') { rx = 0.075 * es; ry = 0.048 * es; rot = -0.55; rimW = 0.038; }
    else if (ey.type === 'round') { rx = 0.062 * es; ry = 0.062 * es; rot = -0.2; rimW = 0.03; }
    else if (ey.type === 'big') { rx = 0.085 * es; ry = 0.07 * es; rot = -0.35; rimW = 0.032; }
    else if (ey.type === 'gold') { rx = 0.08 * es; ry = 0.055 * es; rot = -0.4; rimW = 0.038; }
    else if (ey.type === 'expressive') {
      const sp = Math.hypot(p.vx, p.vy);
      const squint = Math.max(0.55, 1.15 - sp * 0.012);
      rx = 0.08 * es * (1 + 0.06 * Math.sin(this.time * 2.2));
      ry = 0.078 * es * squint;
      rot = -0.25;
      rimW = 0.03;
    }
    ctx.save();
    for (const ex of [0.045, 0.125]) {
      ctx.save();
      ctx.translate(ex, -1.68);
      ctx.rotate(rot);
      if (ey.type === 'gold') {
        ctx.shadowColor = ey.color;
        ctx.shadowBlur = 3;
      }
      ctx.beginPath();
      ctx.ellipse(0, 0, rx + rimW, ry + rimW, 0, 0, Math.PI * 2);
      ctx.fillStyle = ey.rim;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = ey.color;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // homemade hoodie collar
    if (look.hood) {
      ctx.strokeStyle = '#dfe4ee';
      ctx.lineWidth = 0.05;
      ctx.beginPath();
      ctx.arc(0, -1.5, 0.17, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = '#8a8f99';
      ctx.fillRect(-0.02, -1.44, 0.05, 0.12);
    }

    ctx.restore();
  }

  drawCircle(ctx, x, y, r, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, r + 0.075, 0, Math.PI * 2);
    ctx.fillStyle = stroke;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  draw(player, cam, dt, fx) {
    this.time += dt;
    const ctx = this.ctx;
    const W = this.W;
    const H = this.H;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const s = this.scale();
    const sx = (wx) => (wx - cam.x) * s + W / 2;
    const sy = (wy) => H / 2 - (wy - cam.y) * s;

    // sky gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#080c20');
    g.addColorStop(0.45, '#1a1642');
    g.addColorStop(0.78, '#43204e');
    g.addColorStop(1, '#7c3352');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // stars
    for (const st of this.stars) {
      const alpha = 0.3 + 0.7 * Math.abs(Math.sin(this.time * 0.8 + st.p));
      const x = (((st.x * W - cam.x * 0.02 * s) % W) + W) % W;
      ctx.globalAlpha = alpha * 0.8;
      ctx.fillStyle = '#dfe6ff';
      ctx.fillRect(x, st.y * H, st.r, st.r);
    }
    ctx.globalAlpha = 1;

    // moon
    const mx = W * 0.8;
    const my = H * 0.16;
    const mr = Math.min(W, H) * 0.055;
    const halo = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4);
    halo.addColorStop(0, 'rgba(255,230,190,0.28)');
    halo.addColorStop(1, 'rgba(255,230,190,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9c4';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // far skyline, two parallax layers
    this.drawSkyline(ctx, cam, s, sy, 0.18, '#0f1430', 1.0);
    this.drawSkyline(ctx, cam, s, sy, 0.34, '#141a3c', 1.25);

    // buildings
    for (const b of this.world.buildings) this.drawBuilding(ctx, b, s, sx, sy);

    // street lamps
    const lampStep = 18;
    const leftX = cam.x - W / 2 / s;
    const firstLamp = Math.floor(leftX / lampStep) * lampStep;
    for (let lx = firstLamp; lx < cam.x + W / 2 / s + lampStep; lx += lampStep) {
      const px = sx(lx);
      const py = sy(0);
      ctx.strokeStyle = '#1b2440';
      ctx.lineWidth = Math.max(1.5, 0.15 * s);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, py - 4.3 * s);
      ctx.lineTo(px + 1.0 * s, py - 4.6 * s);
      ctx.stroke();
      const gx = px + 1.0 * s;
      const gy = py - 4.5 * s;
      const gl = ctx.createRadialGradient(gx, gy, 0, gx, gy, 3.0 * s);
      gl.addColorStop(0, 'rgba(255,220,150,0.45)');
      gl.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(gx, gy, 3.0 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe3a8';
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(1.5, 0.2 * s), 0, Math.PI * 2);
      ctx.fill();
    }

    // ground
    ctx.fillStyle = '#0a0e1c';
    ctx.fillRect(0, sy(0), W, Math.max(0, H - sy(0)));
    ctx.fillStyle = '#26304f';
    ctx.fillRect(0, sy(0), W, Math.max(2, 0.25 * s));

    // low fog over the street
    const fog = ctx.createLinearGradient(0, sy(0) - 5 * s, 0, sy(0) + 1);
    fog.addColorStop(0, 'rgba(70,45,110,0)');
    fog.addColorStop(1, 'rgba(45,28,80,0.5)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, sy(0) - 5 * s, W, 5 * s + 2);

    // rope: organic web is thick and soft, shooter web is thin and bright
    if (player.rope) {
      const organic = player.suit.webType === 'organic';
      ctx.lineCap = 'round';
      ctx.strokeStyle = organic ? 'rgba(250,248,240,0.95)' : 'rgba(205,228,255,0.96)';
      ctx.lineWidth = Math.max(1.5, (organic ? 0.12 : 0.075) * s);
      ctx.beginPath();
      ctx.moveTo(sx(player.x), sy(player.y + 1.35));
      ctx.lineTo(sx(player.rope.x), sy(player.rope.y));
      ctx.stroke();
      if (!organic) {
        ctx.strokeStyle = 'rgba(110,168,255,0.45)';
        ctx.lineWidth = Math.max(3, 0.2 * s);
        ctx.stroke();
      }
    }

    this.drawPlayer(ctx, player, sx, sy, s);

    if (fx) fx.draw(ctx, sx, sy, s);
  }
}

function hash3(a, b, c) {
  let h = (Math.imul(a, 374761393) + Math.imul(b + 11, 668265263) + Math.imul(c + 7, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function hexColor(n) {
  return '#' + n.toString(16).padStart(6, '0');
}

function poseFor(p, t) {
  if (p.spinT > 0) {
    // tucked aerial flip
    return {
      lean: 0,
      armR: [1.1, 1.1],
      armL: [1.0, 1.2],
      legL: [-0.9, -1.7],
      legR: [0.9, -1.7],
    };
  }
  if (p.rope) {
    const sh = p.y + 1.38;
    const dx = p.rope.x - p.x;
    const dy = p.rope.y - sh;
    const reach = Math.atan2(dx, -dy);
    return {
      lean: clamp(p.vx * 0.022, -0.5, 0.5),
      armR: [reach, 0.06],
      armL: [-0.55, 0.75],
      legL: [-0.3, -0.25],
      legR: [0.2, -0.12],
    };
  }
  if (p.state === 'ground' && p.crouch > 0) {
    return {
      lean: 0.3,
      armR: [-0.5, 0.6],
      armL: [0.6, 0.5],
      legR: [0.85, -1.2],
      legL: [-0.6, -1.0],
    };
  }
  if (p.state === 'ground' && Math.abs(p.vx) > 1) {
    const a = Math.sin(t * 12);
    return {
      lean: 0.14,
      armR: [0.25 - 0.7 * a, 0.9],
      armL: [-0.25 + 0.7 * a, 0.9],
      legR: [0.75 * a, -0.55],
      legL: [-0.75 * a, -0.55],
    };
  }
  if (p.state === 'air') {
    const up = p.vy > 2;
    return {
      lean: 0.08,
      armR: [up ? 2.3 : 1.4, 0.4],
      armL: [-0.9, 0.5],
      legL: [-0.35, -0.45],
      legR: [0.5, -0.8],
    };
  }
  const br = Math.sin(t * 1.8) * 0.03;
  return {
    lean: 0,
    armR: [0.42 + br, -0.12],
    armL: [-0.42 - br, 0.12],
    legR: [0.07, -0.03],
    legL: [-0.07, -0.03],
  };
}
