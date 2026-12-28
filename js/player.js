/* Player: movement, collision, wall climbing, web swinging physics, abilities, XP. */
const Player = (function () {
  const GRAVITY = 28;
  const RUN_SPEED = 10.5;
  const JUMP_V = 12.2;
  const R = 0.35, H = 1.85, HAND_Y = 1.35;

  const P = {
    pos: new THREE.Vector3(0, 0, 6),
    prevY: 0,
    vel: new THREE.Vector3(),
    onGround: true,
    climbing: false,
    climbBuilding: null,
    ropes: [null, null],
    suitIdx: 0,
    ch: null,
    hp: 100, maxHp: 100,
    level: 1, xp: 0, xpNext: 100,
    invuln: 0,
    flipT: 0,
    gliding: false,
    swinging: false,
    swingDist: 0,
    punchCd: 0, punchAnim: 0,
    ab: {
      ball: { lvl: 2, cd: 0, max: 4 },
      zip: { lvl: 3, cd: 0, max: 3 },
      sling: { lvl: 4, cd: 0, max: 6 },
      wings: { lvl: 5 }
    },
    projectiles: [],
    particles: [],
    scene: null,
    city: null,
    suitSwitchLock: 0,
    state: { speed: 0, onGround: true, swinging: false, climbing: false, vy: 0, gliding: false, flipT: 0 }
  };

  function init(scene, city) {
    P.scene = scene; P.city = city;
    P.ch = Character.build(P.suitIdx);
    scene.add(P.ch.group);
    P.pos.set(0, 0, 6);
    P.vel.set(0, 0, 0);
    P.ropes = [null, null];
  }

  function disposeGroup(g) {
    g.traverse(function (o) {
      if (o.isMesh) {
        o.geometry.dispose();
      }
    });
  }

  function setSuit(idx) {
    idx = ((idx % SuitLib.SUITS.length) + SuitLib.SUITS.length) % SuitLib.SUITS.length;
    P.suitIdx = idx;
    const old = P.ch;
    if (old && old.group.parent) old.group.parent.remove(old.group);
    disposeGroup(old.group);
    P.ch = Character.build(idx);
    P.ch.group.position.copy(P.pos);
    P.ch.group.rotation.y = P.yaw + Math.PI;
    P.scene.add(P.ch.group);
    Sound.select();
    return SuitLib.SUITS[idx];
  }

  function ropeVisual(anchor) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xf2f6ff, transparent: true, opacity: 0.95 }));
    line.frustumCulled = false;
    const splat = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    splat.position.set(anchor.x, anchor.y, anchor.z);
    P.scene.add(line); P.scene.add(splat);
    return { line: line, splat: splat };
  }

  function startRope(slot, cam) {
    if (P.ropes[slot]) return false;
    const anchor = City.findAnchor(P.pos, cam.ax !== undefined ? cam.ax : cam.dirX, cam.ay !== undefined ? cam.ay : cam.dirY, cam.az !== undefined ? cam.az : cam.dirZ, 54);
    if (!anchor) return false;
    const hand = new THREE.Vector3(P.pos.x, P.pos.y + HAND_Y, P.pos.z);
    const a = new THREE.Vector3(anchor.x, anchor.y, anchor.z);
    const len = Math.max(6, Math.min(58, hand.distanceTo(a) * 0.97));
    const vis = ropeVisual(anchor);
    P.ropes[slot] = { anchor: a, length: len, vis: vis };
    const dir = a.clone().sub(hand).normalize();
    if (P.onGround) {
      P.onGround = false;
      P.climbing = false;
      P.vel.y = Math.max(P.vel.y, 7.4);
      const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
      P.vel.addScaledVector(f, 3.6);
    } else {
      P.vel.addScaledVector(dir, 2.2);
    }
    shootEffects(dir);
    return true;
  }

  function endRope(slot, silent) {
    const r = P.ropes[slot];
    if (!r) return;
    P.scene.remove(r.vis.line); P.scene.remove(r.vis.splat);
    r.vis.line.geometry.dispose();
    r.vis.line.material.dispose();
    r.vis.splat.geometry.dispose();
    r.vis.splat.material.dispose();
    P.ropes[slot] = null;
    if (!silent && !P.onGround) {
      const below = (P.pos.y + HAND_Y) < r.anchor.y;
      if (below && P.vel.y < 3.5) P.vel.y += 2.8;
      P.vel.multiplyScalar(1.03);
      P.flipT = 0.55;
    }
  }

  const partMatCache = {};
  function particleBurst(origin, dir, cfg, countScale) {
    const n = Math.round((cfg.count || 10) * (countScale || 1));
    for (let i = 0; i < n; i++) {
      const size = (cfg.size || 0.08) * (0.6 + Math.random() * 0.9);
      const col = (i % 4 === 0 && cfg.sparks) ? cfg.sparks : cfg.color;
      let m = partMatCache[col];
      if (!m) { m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 }); partMatCache[col] = m; }
      const geo = new THREE.SphereGeometry(size, 5, 4);
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.copy(origin);
      const sp = (cfg.speed || 5) * (0.4 + Math.random() * 0.9);
      const spread = cfg.spread || 0.4;
      const v = new THREE.Vector3(
        dir.x + (Math.random() - 0.5) * spread,
        dir.y + (Math.random() - 0.5) * spread + 0.08,
        dir.z + (Math.random() - 0.5) * spread
      ).normalize().multiplyScalar(sp);
      P.scene.add(mesh);
      P.particles.push({ mesh: mesh, vel: v, life: (cfg.life || 0.28) * (0.7 + Math.random() * 0.6), geo: geo, isBurst: true });
    }
    if (cfg.glint && P.scene) {
      const flash = new THREE.PointLight(cfg.sparks || 0xffffff, 1.6 * cfg.glint, 12);
      flash.position.copy(origin);
      P.scene.add(flash);
      P.particles.push({ mesh: flash, vel: new THREE.Vector3(), life: 0.12, isFlash: true });
    }
  }

  function shootEffects(dir) {
    const s = SuitLib.SUITS[P.suitIdx];
    const sh = s.shooter;
    const hand = new THREE.Vector3(P.pos.x, P.pos.y + HAND_Y, P.pos.z);
    hand.addScaledVector(dir, 0.4);
    if (P.ch && P.ch.armR) {
      const p = new THREE.Vector3();
      P.ch.armR.getWorldPosition(p);
      hand.set(p.x, p.y - 0.55, p.z);
    }
    if (sh.particles.multi) {
      for (let k = 0; k < sh.particles.multi; k++) {
        const off = new THREE.Vector3((k % 2 ? 0.4 : -0.4), (k > 1 ? 0.35 : -0.15), 0).applyEuler(P.ch.group.rotation);
        particleBurst(hand.clone().add(off), dir, sh.particles, 0.45);
      }
    } else {
      particleBurst(hand, dir, sh.particles, 1);
    }
    Sound.thwipFor(sh.sound);
  }

  function burstAt(pos, color, count, speed, size, life) {
    particleBurst(pos, new THREE.Vector3(0, 1, 0), { color: color, count: count, speed: speed, size: size, life: life, spread: 2.0 }, 1);
  }

  function collide(p) {
    const res = { onGround: false, sideNormal: null, sideBuilding: null };
    if (p.pos.y <= 0) {
      p.pos.y = 0;
      if (p.vel.y < 0) p.vel.y = 0;
      res.onGround = true;
    }
    const list = P.city.buildings;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      const dx = p.pos.x - b.cx, dz = p.pos.z - b.cz;
      if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
      if (p.pos.x + R <= b.minX || p.pos.x - R >= b.maxX || p.pos.z + R <= b.minZ || p.pos.z - R >= b.maxZ) continue;
      const feet = p.pos.y, head = p.pos.y + H;
      if (head <= 0.01 || feet >= b.h) continue;
      if (p.prevY >= b.h - 0.12 && p.vel.y <= 0.01) {
        p.pos.y = b.h; p.vel.y = 0;
        res.onGround = true;
        continue;
      }
      const penLX = p.pos.x + R - b.minX;
      const penRX = b.maxX - p.pos.x + R;
      const penBZ = p.pos.z + R - b.minZ;
      const penFZ = b.maxZ - p.pos.z + R;
      const m = Math.min(penLX, penRX, penBZ, penFZ);
      if (m === penLX) { p.pos.x -= penLX; res.sideNormal = { x: -1, z: 0 }; }
      else if (m === penRX) { p.pos.x += penRX; res.sideNormal = { x: 1, z: 0 }; }
      else if (m === penBZ) { p.pos.z -= penBZ; res.sideNormal = { x: 0, z: -1 }; }
      else { p.pos.z += penFZ; res.sideNormal = { x: 0, z: 1 }; }
      res.sideBuilding = b;
      const n = res.sideNormal;
      const into = p.vel.x * n.x + p.vel.z * n.z;
      if (into < 0) { p.vel.x -= n.x * into; p.vel.z -= n.z * into; }
    }
    return res;
  }

  function takeDamage(amount, reason) {
    if (P.invuln > 0 || P.hp <= 0) return;
    P.hp = Math.max(0, P.hp - amount);
    P.invuln = 0.7;
    Sound.hitPlayer();
    if (P.hp <= 0) {
      UI.message('YOU ARE DOWN!', 1800);
      P.pos.set(0, 0, 6); P.vel.set(0, 0, 0); P.hp = P.maxHp;
      endRope(0, true); endRope(1, true);
      P.ropes = [null, null];
    }
  }

  function gainXP(n) {
    P.xp += n;
    while (P.xp >= P.xpNext) {
      P.xp -= P.xpNext;
      P.level++;
      P.xpNext = 100 + (P.level - 1) * 60;
      P.maxHp += 8;
      P.hp = P.maxHp;
      Sound.levelUp();
      UI.message('LEVEL ' + P.level + '!', 1500);
      for (const k in P.ab) {
        if (P.ab[k].lvl === P.level) {
          UI.unlockMessage(k);
          Sound.unlock();
        }
      }
    }
  }

  function abilityUnlocked(k) { return P.ab[k] && P.level >= P.ab[k].lvl; }

  function punch() {
    if (P.punchCd > 0) return;
    P.punchCd = 0.35;
    P.punchAnim = 0.2;
    Sound.punch();
    const fwd = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    const hit = Villains.hitNear(P.pos, fwd, 4.2);
    if (hit) {
      const dmg = hit.stunned ? 28 : 14;
      Villains.damage(hit, dmg, P.pos, 10);
      burstAt(hit.pos.clone().setY(hit.pos.y + 1.4), 0xffffff, 6, 4, 0.08, 0.22);
    }
  }

  function throwWebBall(cam) {
    const ab = P.ab.ball;
    if (!abilityUnlocked('ball') || ab.cd > 0) return;
    ab.cd = ab.max;
    Sound.thwipFor({ f0: 2200, f1: 800, q: 4, dur: 0.12, gain: 0.45 });
    const dir = new THREE.Vector3(cam.dirX, Math.max(0.06, cam.dirY), cam.dirZ).normalize();
    const v = Villains.nearestInFront(P.pos, dir, 34);
    if (v) dir.copy(v.pos.clone().setY(v.pos.y + 1.3).sub(new THREE.Vector3(P.pos.x, P.pos.y + 1.3, P.pos.z)).normalize());
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf4f8ff }));
    const start = new THREE.Vector3(P.pos.x, P.pos.y + 1.3, P.pos.z).addScaledVector(dir, 0.8);
    mesh.position.copy(start);
    P.scene.add(mesh);
    P.projectiles.push({ mesh: mesh, vel: dir.multiplyScalar(42), life: 1.6, kind: 'ball' });
  }

  function webZip(cam) {
    const ab = P.ab.zip;
    if (!abilityUnlocked('zip') || ab.cd > 0) return;
    const anchor = City.findAnchor(P.pos, cam.ax !== undefined ? cam.ax : cam.dirX, cam.ay !== undefined ? cam.ay : cam.dirY, cam.az !== undefined ? cam.az : cam.dirZ, 60);
    if (!anchor) { UI.message('NO TARGET', 700); return; }
    ab.cd = ab.max;
    const hand = new THREE.Vector3(P.pos.x, P.pos.y + HAND_Y, P.pos.z);
    const dir = new THREE.Vector3(anchor.x, anchor.y + 0.6, anchor.z).sub(hand);
    const dist = dir.length();
    dir.normalize();
    P.vel.copy(dir.multiplyScalar(Math.min(34, 14 + dist * 0.7)));
    P.vel.y += 3;
    P.onGround = false;
    P.flipT = 0.45;
    Sound.thwipFor({ f0: 3200, f1: 1200, q: 5, dur: 0.16, gain: 0.5, tone: 'triangle', toneF: 900, toneF2: 1600, toneGain: 0.08 });
    const vis = ropeVisual(anchor);
    P.ropes[1] = P.ropes[1] || null;
    P.particles.push({ zipLine: vis, life: 0.22 });
    return true;
  }

  function slingshot(cam) {
    const ab = P.ab.sling;
    if (!abilityUnlocked('sling') || ab.cd > 0) return;
    ab.cd = ab.max;
    const f = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    P.vel.set(f.x * 26, 12.5, f.z * 26);
    P.onGround = false;
    P.flipT = 0.55;
    Sound.thwipFor({ f0: 2000, f1: 500, q: 2, dur: 0.25, gain: 0.55, tone: 'sawtooth', toneF: 300, toneF2: 900, toneGain: 0.1 });
    burstAt(new THREE.Vector3(P.pos.x, P.pos.y + 1, P.pos.z), 0xffffff, 10, 6, 0.1, 0.3);
  }

  P.yaw = 0;

  function update(dt, inp, cam) {
    P.yaw = cam.yaw;
    P.prevY = P.pos.y;
    P.invuln = Math.max(0, P.invuln - dt);
    P.punchCd = Math.max(0, P.punchCd - dt);
    P.punchAnim = Math.max(0, P.punchAnim - dt);
    for (const k in P.ab) if (P.ab[k].cd !== undefined) P.ab[k].cd = Math.max(0, P.ab[k].cd - dt);
    P.flipT = Math.max(0, P.flipT - dt);

    const f = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    const move = new THREE.Vector3().addScaledVector(f, inp.moveZ).addScaledVector(r, inp.moveX);
    if (move.lengthSq() > 1) move.normalize();
    const moving = move.lengthSq() > 0.001;

    if (inp.web1 && !P.ropes[0]) startRope(0, cam);
    if (!inp.web1 && P.ropes[0]) endRope(0);
    if (inp.web2 && !P.ropes[1]) startRope(1, cam);
    if (!inp.web2 && P.ropes[1]) endRope(1);

    P.swinging = !!(P.ropes[0] || P.ropes[1]);
    P.gliding = false;

    if (inp.jumpPressed) {
      if (P.onGround) {
        P.vel.y = JUMP_V;
        P.onGround = false;
        P.climbing = false;
        Sound.jump();
      } else if (abilityUnlocked('wings') && P.vel.y < 2) {
        P.gliding = true;
      }
    }
    if (inp.jump && !P.onGround && abilityUnlocked('wings') && P.vel.y < -1.5 && !P.swinging) {
      P.gliding = true;
    }

    if (inp.punch) punch();
    if (inp.ball) throwWebBall(cam);
    if (inp.zip) webZip(cam);
    if (inp.sling) slingshot(cam);
    if (inp.nextSuit) { setSuit(P.suitIdx + 1); UI.suitToast(SuitLib.SUITS[P.suitIdx].name); }
    if (inp.prevSuit) { setSuit(P.suitIdx - 1); UI.suitToast(SuitLib.SUITS[P.suitIdx].name); }

    const airAccel = 16;
    if (P.onGround) {
      const targetX = move.x * RUN_SPEED, targetZ = move.z * RUN_SPEED;
      const acc = 75;
      P.vel.x += (targetX - P.vel.x) * Math.min(1, acc * dt / Math.max(1, RUN_SPEED) * 1.0);
      P.vel.z += (targetZ - P.vel.z) * Math.min(1, acc * dt / Math.max(1, RUN_SPEED) * 1.0);
      if (!moving) {
        P.vel.x *= Math.pow(0.001, dt);
        P.vel.z *= Math.pow(0.001, dt);
      }
    } else {
      P.vel.x += move.x * airAccel * dt;
      P.vel.z += move.z * airAccel * dt;
      const drag = P.swinging ? Math.pow(0.995, dt * 60) : Math.pow(0.994, dt * 60);
      P.vel.x *= drag; P.vel.z *= drag;
      if (P.swinging && moving) {
        P.vel.addScaledVector(move, 3.5 * dt);
      }
    }

    if (P.gliding) {
      P.vel.y -= GRAVITY * dt * 0.25;
      if (P.vel.y < -3.2) P.vel.y = -3.2;
      const hsp = Math.hypot(P.vel.x, P.vel.z);
      if (hsp < 11) {
        const push = f.clone().multiplyScalar(9 * dt);
        if (moving) push.copy(move).multiplyScalar(9 * dt);
        P.vel.x += push.x; P.vel.z += push.z;
      }
    } else {
      P.vel.y -= GRAVITY * dt;
    }
    if (P.vel.y < -70) P.vel.y = -70;

    P.pos.x += P.vel.x * dt;
    P.pos.y += P.vel.y * dt;
    P.pos.z += P.vel.z * dt;

    const lim = 262;
    if (P.pos.x > lim) { P.pos.x = lim; if (P.vel.x > 0) P.vel.x = 0; }
    if (P.pos.x < -lim) { P.pos.x = -lim; if (P.vel.x < 0) P.vel.x = 0; }
    if (P.pos.z > lim) { P.pos.z = lim; if (P.vel.z > 0) P.vel.z = 0; }
    if (P.pos.z < -lim) { P.pos.z = -lim; if (P.vel.z < 0) P.vel.z = 0; }

    const wasOnGround = P.onGround;
    const colRes = collide(P);
    P.onGround = colRes.onGround;

    P.climbing = false;
    if (colRes.sideNormal && res_hasSide(colRes) && moving) {
      const n = colRes.sideNormal;
      const into = move.x * n.x + move.z * n.z;
      if (into < -0.25 && (inp.moveZ > 0.15 || Math.hypot(inp.moveX, inp.moveZ) > 0.5)) {
        P.climbing = true;
        P.vel.y = 6.5;
        P.flipT = 0;
        const b = colRes.sideBuilding;
        if (b && P.pos.y > b.h - 0.55) {
          P.pos.y = b.h;
          P.pos.x -= n.x * (R + 0.35);
          P.pos.z -= n.z * (R + 0.35);
          P.vel.y = 0;
          P.onGround = true;
          P.climbing = false;
        }
      }
    }

    for (let s = 0; s < 2; s++) {
      const rp = P.ropes[s];
      if (!rp) continue;
      const a = rp.anchor;
      const hx = P.pos.x, hy = P.pos.y + HAND_Y, hz = P.pos.z;
      let dx = hx - a.x, dy = hy - a.y, dz = hz - a.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > rp.length && dist > 0.0001) {
        const nx = dx / dist, ny = dy / dist, nz = dz / dist;
        if (P.pos.y > a.y + 2) { endRope(s); continue; }
        const corr = dist - rp.length;
        P.pos.x -= nx * corr; P.pos.y -= ny * corr; P.pos.z -= nz * corr;
        const vr = P.vel.x * nx + P.vel.y * ny + P.vel.z * nz;
        if (vr > 0) {
          P.vel.x -= nx * vr; P.vel.y -= ny * vr; P.vel.z -= nz * vr;
        }
        if (P.pos.y < 0) P.pos.y = 0;
      }
      const posAttr = rp.vis.line.geometry.attributes.position;
      posAttr.setXYZ(0, P.pos.x, P.pos.y + HAND_Y, P.pos.z);
      posAttr.setXYZ(1, a.x, a.y, a.z);
      posAttr.needsUpdate = true;
    }

    if (P.swinging && !P.onGround) {
      P.swingDist += Math.hypot(P.vel.x, P.vel.z) * dt;
      if (P.swingDist > 14) {
        const gain = P.swingDist * 0.09;
        P.swingDist = 0;
        gainXP(gain);
        UI.xpToast(gain);
      }
    }

    if (!wasOnGround && P.onGround) {
      Sound.land();
      P.flipT = 0;
    }

    for (let i = P.projectiles.length - 1; i >= 0; i--) {
      const pr = P.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.addScaledVector(pr.vel, dt);
      let dead = pr.life <= 0 || pr.mesh.position.y < 0;
      if (!dead) {
        const v = Villains.hitByPoint(pr.mesh.position, 1.7);
        if (v) {
          Villains.damage(v, 10, P.pos, 0);
          Villains.stun(v, 2.6);
          burstAt(pr.mesh.position.clone(), 0xffffff, 8, 5, 0.09, 0.3);
          Sound.webHit();
          dead = true;
        }
      }
      if (dead) {
        P.scene.remove(pr.mesh);
        pr.mesh.geometry.dispose();
        P.projectiles.splice(i, 1);
      }
    }

    for (let i = P.particles.length - 1; i >= 0; i--) {
      const pa = P.particles[i];
      pa.life -= dt;
      let dead = pa.life <= 0;
      if (dead) {
        if (pa.zipLine) {
          P.scene.remove(pa.zipLine.line); P.scene.remove(pa.zipLine.splat);
          pa.zipLine.line.geometry.dispose(); pa.zipLine.line.material.dispose();
          pa.zipLine.splat.geometry.dispose(); pa.zipLine.splat.material.dispose();
        } else if (pa.isFlash) {
          P.scene.remove(pa.mesh);
        } else if (pa.geo) {
          P.scene.remove(pa.mesh);
          pa.geo.dispose();
        }
        P.particles.splice(i, 1);
        continue;
      }
      if (pa.zipLine) continue;
      if (pa.isFlash) continue;
      if (pa.vel) {
        pa.vel.y -= 9 * dt;
        pa.mesh.position.addScaledVector(pa.vel, dt);
        pa.mesh.scale.setScalar(Math.max(0.05, pa.life / 0.3));
      }
    }

    P.ch.group.position.copy(P.pos);
    let targetYaw = P.yaw;
    if (P.onGround && moving && P.vel.lengthSq() > 0.5) {
      targetYaw = Math.atan2(-P.vel.x, -P.vel.z);
    }
    const cur = P.modelYaw === undefined ? targetYaw : P.modelYaw;
    let diff = targetYaw - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    P.modelYaw = cur + diff * Math.min(1, dt * 12);
    P.ch.group.rotation.y = P.modelYaw + Math.PI;

    P.state = {
      speed: Math.hypot(P.vel.x, P.vel.z),
      onGround: P.onGround,
      swinging: P.swinging && !P.onGround,
      climbing: P.climbing,
      vy: P.vel.y,
      gliding: P.gliding,
      flipT: P.flipT
    };
    if (P.onGround && P.vel.lengthSq() < 0.01) P.state.speed = 0;
    Character.animate(P.ch, P.state, dt);
  }

  function res_hasSide(res) { return !!res.sideBuilding; }

  P.init = init; P.update = update; P.setSuit = setSuit;
  P.takeDamage = takeDamage; P.gainXP = gainXP; P.abilityUnlocked = abilityUnlocked;
  P.burstAt = burstAt; P.endRope = endRope;
  return P;
})();
