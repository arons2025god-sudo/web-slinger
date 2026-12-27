// Web shot particles. Coordinates are world meters (y is up), same as the player.

export class FX {
  constructor() {
    this.parts = [];
  }

  burst(x, y, dirX, dirY, cfg) {
    const base = Math.atan2(dirY, dirX);
    const n = cfg.count;
    for (let i = 0; i < n; i++) {
      const a = base + (Math.random() - 0.5) * (cfg.spread || 0.8);
      const sp = cfg.speed * (0.35 + Math.random() * 0.95);
      const life = cfg.life * (0.6 + Math.random() * 0.7);
      this.parts.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        max: life,
        size: (cfg.size || 0.06) * (0.6 + Math.random() * 0.8),
        color: cfg.color,
        glow: cfg.glow || null,
        shape: cfg.shape || 'spark',
      });
    }
  }

  update(dt) {
    for (const pt of this.parts) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy -= 8 * dt;
      const drag = 1 - 2.4 * dt;
      pt.vx *= drag;
      pt.vy *= drag;
      pt.life -= dt;
    }
    if (this.parts.length) this.parts = this.parts.filter((pt) => pt.life > 0);
  }

  draw(ctx, sx, sy, s) {
    for (const pt of this.parts) {
      const a = Math.max(0, pt.life / pt.max);
      const px = sx(pt.x);
      const py = sy(pt.y);
      const r = Math.max(1.2, pt.size * s * (0.8 + a * 1.1));
      ctx.globalAlpha = Math.min(1, a * 1.5);
      if (pt.glow) {
        ctx.fillStyle = pt.glow;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(px, py, pt.shape === 'wisp' ? r * 0.7 : r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
