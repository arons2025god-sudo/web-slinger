// 2D player physics: running, jumping, zip up to roofs and a real pendulum swing.
// Coordinates in meters, y is up. No DOM here, so it can be tested in Node.
// Roofs and the street are solid. Side walls block only when you walk on the
// ground from outside; in the air, swinging, or from inside a building you pass.

const GRAVITY = 32;
const RUN_SPEED = 10.5;
const JUMP_SPEED = 15;
const AIR_ACCEL = 15;
const ZIP_SPEED = 24;
const WEB_SHOT_COST = 0.5; // 1% of the tank every 2 swings
const WEB_MAX = 100;
const WEB_RECHARGE = 16;
const DIVE_ACCEL = 26;

export class Player {
  constructor(world, suit) {
    this.world = world;
    this.r = 0.4;
    this.h = 2.0;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.state = 'ground';
    this.wallDir = 0;
    this.onGround = true;
    this.rope = null;
    this.webLock = false;
    this.shotFlash = 0;
    this.webTank = WEB_MAX;
    this.suit = suit;
    // acrobatics
    this.spinT = 0;
    this.spinDur = 0.5;
    this.spinTotal = 0;
    this.rot = 0;
    this.crouch = 0;
    this.wasGround = true;

    // spawn on the roof of the first building
    const b = world.buildings[0];
    this.x = (b.x1 + b.x2) / 2;
    this.y = b.h;
  }

  setSuit(suit) {
    this.suit = suit;
    this.webTank = WEB_MAX;
  }

  startSpin(dur, total) {
    this.spinDur = dur;
    this.spinT = dur;
    this.spinTotal = total;
    this.rot = 0;
  }

  pickAnchor(forZip) {
    const dir = Math.abs(this.vx) > 2 ? Math.sign(this.vx) : this.facing;
    const chestY = this.y + 1.3;
    const range = this.suit.webRange;
    let best = null;
    let bestScore = -Infinity;
    for (const a of this.world.anchors) {
      const dx = a.x - this.x;
      const dy = a.y - chestY;
      const dist = Math.hypot(dx, dy);
      if (dist < 5 || dist > range) continue;
      if (dy < 2.5) continue;
      if (forZip && dx * dir < 3) continue;
      if (dx * dir < -5) continue;
      if (forZip && !a.top) continue;
      let score;
      if (forZip) {
        // zip: pick the nearest roof edge above, so the line does not cross a wall
        score = (dy / dist) * 1.5 - dist / 50;
      } else {
        const angle = Math.atan2(Math.abs(dx), dy); // 0 straight up, pi/2 sideways
        const angleScore = 1 - Math.abs(angle - 0.75) / 0.75;
        const distScore = 1 - Math.abs(dist - 15) / 30;
        const aheadScore = dx * dir > 0 ? 0.5 : -0.3;
        score = angleScore * 2 + distScore + dy / dist + aheadScore;
      }
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best;
  }

  update(dt, input) {
    if (this.shotFlash > 0) this.shotFlash = Math.max(0, this.shotFlash - dt);
    if (this.crouch > 0) this.crouch = Math.max(0, this.crouch - dt);
    if (this.spinT > 0) {
      this.spinT = Math.max(0, this.spinT - dt);
      this.rot = this.spinT > 0 ? this.spinTotal * (1 - this.spinT / this.spinDur) : 0;
    }

    const wantDir = input.move;
    const jumpPress = input.jump;
    input.jump = false;

    if (wantDir > 0.2) this.facing = 1;
    else if (wantDir < -0.2) this.facing = -1;

    // ---- web attach / release
    // Hanging from the air is a swing; shooting from the ground is a zip that pulls you up.
    if (!input.web) {
      this.webLock = false;
      if (this.rope) this.rope = null;
    } else if (!this.rope && !this.webLock) {
      const shooter = this.suit.webType === 'shooter';
      if (!shooter || this.webTank >= WEB_SHOT_COST) {
        const a = this.pickAnchor(this.onGround);
        if (a) {
          if (shooter) this.webTank -= WEB_SHOT_COST;
          const chestY = this.y + 1.3;
          this.rope = {
            x: a.x,
            y: a.y,
            len: Math.hypot(a.x - this.x, a.y - chestY),
            mode: this.onGround ? 'zip' : 'swing',
            top: !!a.top,
          };
          this.shotFlash = 0.22;
        }
      }
    }

    const onGround = this.onGround;
    if (onGround) this.spinT = 0;

    if (this.rope && this.rope.mode === 'zip') {
      this.state = 'zip';
      const tx = this.rope.x - this.x;
      const ty = this.rope.y - (this.y + 1.3);
      const d = Math.hypot(tx, ty);
      if (d < 1.8) {
        const dirX = tx >= 0 ? 1 : -1;
        if (this.rope.top) {
          // land right on the roof edge
          this.x = this.rope.x;
          this.y = this.rope.y;
          this.vy = 0;
          this.vx = dirX * 3;
        } else {
          this.vy = Math.max(this.vy, 6.5);
          this.vx += dirX * 4;
        }
        this.rope = null;
        this.webLock = true;
      } else {
        this.vx = (tx / d) * ZIP_SPEED;
        this.vy = (ty / d) * ZIP_SPEED;
      }
    } else if (this.rope) {
      this.state = 'swing';
      if (jumpPress) {
        // slingshot: let go of the web with an upward kick and a flip
        this.rope = null;
        this.vy += 9;
        this.vx += (Math.abs(this.vx) > 1 ? Math.sign(this.vx) : this.facing) * 2.5;
        this.startSpin(0.5, -Math.PI * 2 * (this.vx >= 0 ? 1 : -1));
        this.vy -= GRAVITY * dt;
      } else {
        this.vy -= GRAVITY * dt;
        // pumping the swing left or right
        this.vx += wantDir * AIR_ACCEL * 0.6 * dt;
      }
    } else if (onGround && !jumpPress) {
      this.state = 'ground';
      this.vx += (wantDir * RUN_SPEED - this.vx) * Math.min(1, 14 * dt);
      if (this.vy < 0) this.vy = 0;
    } else {
      this.state = 'air';
      if (onGround && jumpPress) {
        this.vy = JUMP_SPEED;
        this.startSpin(0.5, Math.PI * 2 * (this.facing >= 0 ? 1 : -1));
      }
      this.vy -= GRAVITY * dt;
      if (onGround) this.vy = Math.max(this.vy, JUMP_SPEED);
      // dive: hold down in the air to drop fast
      if (input.vert < -0.5 && this.vy < 6) {
        this.vy -= DIVE_ACCEL * dt;
        this.vx *= 1 - 1.4 * dt;
      }
      // air control, except during a jump flip
      if (this.spinT <= 0 || onGround) this.vx += wantDir * AIR_ACCEL * dt;
      const maxVx = 28;
      if (Math.abs(this.vx) > maxVx) this.vx = Math.sign(this.vx) * maxVx;
    }

    // integrate
    const prevX = this.x;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // pendulum constraint: rigid rope, twice for a stable swing
    if (this.rope && this.rope.mode === 'swing') {
      for (let pass = 0; pass < 2; pass++) {
        const chestY = this.y + 1.3;
        const dx = this.x - this.rope.x;
        const dy = chestY - this.rope.y;
        const dist = Math.hypot(dx, dy);
        if (dist > this.rope.len && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const excess = dist - this.rope.len;
          this.x -= nx * excess;
          this.y -= ny * excess;
          const radial = this.vx * nx + this.vy * ny;
          if (radial > 0) {
            this.vx -= nx * radial;
            this.vy -= ny * radial;
          }
        }
      }
    }

    // collisions: roofs and the street are solid. Side walls block only when you
    // walk on the ground from outside; in the air or swinging you pass straight
    // through, and from inside the building you can always walk out.
    let grounded = false;
    let wall = 0;
    const r = this.r;
    for (const b of this.world.buildings) {
      const overlapping = this.x + r > b.x1 && this.x - r < b.x2;
      if (overlapping && this.y < b.h - 0.55 && this.y + this.h > 0) {
        const wasInside = prevX > b.x1 && prevX < b.x2;
        if (!wasInside && onGround && !this.rope) {
          if (prevX <= b.x1) {
            this.x = b.x1 - r;
            if (this.vx > 0) this.vx = 0;
          } else if (prevX >= b.x2) {
            this.x = b.x2 + r;
            if (this.vx < 0) this.vx = 0;
          }
        }
      }
      if (this.x + r <= b.x1 || this.x - r >= b.x2) continue;
      if (this.y > b.h || this.y + this.h <= 0) continue;
      const top = b.h - this.y;
      if (top <= 0.55 && this.vy <= 0.01) {
        this.y = b.h;
        this.vy = 0;
        grounded = true;
      }
    }

    // ground and world limits
    if (this.y <= 0) {
      this.y = 0;
      if (this.vy < 0) this.vy = 0;
      grounded = true;
    }
    if (this.x < this.r) {
      this.x = this.r;
      if (this.vx < 0) this.vx = 0;
    }
    if (this.x > this.world.width - this.r) {
      this.x = this.world.width - this.r;
      if (this.vx > 0) this.vx = 0;
    }

    // landing hard: little crouch
    if (grounded && !this.wasGround && this.vy < -14) this.crouch = 0.2;
    this.wasGround = grounded;

    this.onGround = grounded;
    this.wallDir = wall;
    if (grounded && !this.rope) this.state = 'ground';

    // web tank refill on the ground
    if (this.suit.webType === 'shooter' && !this.rope && grounded) {
      this.webTank = Math.min(WEB_MAX, this.webTank + WEB_RECHARGE * dt);
    }
  }
}
