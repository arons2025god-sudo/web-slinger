/* Five distinct villains, each with its own model, movement and attack pattern. */
const Villains = (function () {
  const list = [];
  const proj = [];
  const hazards = [];
  let scene = null;
  let fx = [];
  let activeVillain = null;
  let seed = 12345;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  function mat(color, emissive) {
    if (emissive) return new THREE.MeshBasicMaterial({ color: color });
    return new THREE.MeshLambertMaterial({ color: color });
  }
  function bx(w, h, d, color, emissive) {
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, emissive));
  }
  function sp(r, color, emissive) {
    return new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat(color, emissive));
  }

  function buildGoblin() {
    const g = new THREE.Group();
    const body = new THREE.Group(); body.position.y = 0.9; g.add(body);
    const torso = bx(0.62, 0.78, 0.4, 0x2f7a3a); body.add(torso);
    const belt = bx(0.66, 0.14, 0.44, 0x5a3b8c); belt.position.y = -0.32; body.add(belt);
    const head = bx(0.38, 0.38, 0.38, 0x3d8f47); head.position.y = 0.6; body.add(head);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 6), mat(0x6a3fa0)); hat.position.y = 0.98; body.add(hat);
    const eyeL = sp(0.06, 0xffe066, true); eyeL.position.set(-0.09, 0.63, 0.2); body.add(eyeL);
    const eyeR = sp(0.06, 0xffe066, true); eyeR.position.set(0.09, 0.63, 0.2); body.add(eyeR);
    const armL = bx(0.16, 0.62, 0.16, 0x2f7a3a); armL.position.set(-0.4, 0.05, 0); body.add(armL);
    const armR = bx(0.16, 0.62, 0.16, 0x2f7a3a); armR.position.set(0.4, 0.05, 0); body.add(armR);
    const legL = bx(0.18, 0.6, 0.18, 0x245c2c); legL.position.set(-0.15, -0.68, 0); body.add(legL);
    const legR = bx(0.18, 0.6, 0.18, 0x245c2c); legR.position.set(0.15, -0.68, 0); body.add(legR);
    const glider = new THREE.Group(); glider.position.y = -0.3; g.add(glider);
    const wingL = bx(1.5, 0.1, 0.7, 0x30343e); wingL.position.x = -0.8; glider.add(wingL);
    const wingR = bx(1.5, 0.1, 0.7, 0x30343e); wingR.position.x = 0.8; glider.add(wingR);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.7, 6), mat(0x30343e)); nose.rotation.x = Math.PI / 2; nose.position.z = 0.55; glider.add(nose);
    const glow = sp(0.2, 0xff8a2a, true); glow.position.set(0, -0.1, 0); glider.add(glow);
    const glowLight = new THREE.PointLight(0xff8a2a, 0.8, 9); glider.add(glowLight);
    g.userData.parts = { body: body, glider: glider, glow: glow, glowLight: glowLight, armL: armL, armR: armR };
    return g;
  }

  function buildElectro() {
    const g = new THREE.Group();
    const body = new THREE.Group(); body.position.y = 0.95; g.add(body);
    const torso = bx(0.58, 0.8, 0.36, 0x141a2e); body.add(torso);
    const bolt = bx(0.16, 0.44, 0.05, 0x6fe8ff, true); bolt.rotation.z = 0.4; bolt.position.set(0, 0.05, 0.2); body.add(bolt);
    const head = bx(0.38, 0.38, 0.38, 0x2a3350); head.position.y = 0.62; body.add(head);
    const mask = bx(0.34, 0.26, 0.06, 0xffd94a, true); mask.position.set(0, 0.62, 0.2); body.add(mask);
    const starH = bx(0.26, 0.07, 0.08, 0x101018); starH.position.set(0, 0.62, 0.235); body.add(starH);
    const starV = bx(0.07, 0.22, 0.08, 0x101018); starV.position.set(0, 0.62, 0.235); body.add(starV);
    const armL = bx(0.15, 0.66, 0.15, 0x141a2e); armL.position.set(-0.38, 0.02, 0); body.add(armL);
    const armR = bx(0.15, 0.66, 0.15, 0x141a2e); armR.position.set(0.38, 0.02, 0); body.add(armR);
    const handL = sp(0.13, 0x9ff2ff, true); handL.position.set(-0.38, -0.36, 0); body.add(handL);
    const handR = sp(0.13, 0x9ff2ff, true); handR.position.set(0.38, -0.36, 0); body.add(handR);
    const legL = bx(0.18, 0.68, 0.18, 0x0d1120); legL.position.set(-0.15, -0.74, 0); body.add(legL);
    const legR = bx(0.18, 0.68, 0.18, 0x0d1120); legR.position.set(0.15, -0.74, 0); body.add(legR);
    const light = new THREE.PointLight(0x6fe8ff, 0.9, 12); light.position.y = 1.2; g.add(light);
    g.userData.parts = { body: body, handL: handL, handR: handR, light: light, head: head };
    return g;
  }

  function buildRhino() {
    const g = new THREE.Group();
    const body = new THREE.Group(); body.position.y = 1.5; g.add(body);
    const torso = bx(1.7, 1.7, 1.5, 0x5a5f68); body.add(torso);
    const plate = bx(1.8, 0.5, 1.6, 0x737a85); plate.position.y = 0.5; body.add(plate);
    const belly = bx(1.4, 0.8, 0.16, 0x3b4048); belly.position.set(0, -0.2, 0.78); body.add(belly);
    const head = bx(0.9, 0.72, 0.95, 0x666c76); head.position.set(0, 0.78, 0.42); body.add(head);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.9, 8), mat(0xdedede)); horn.rotation.x = Math.PI / 2; horn.position.set(0, 0.95, 1.15); body.add(horn);
    const horn2 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 6), mat(0xdedede)); horn2.rotation.x = 0.5; horn2.position.set(0, 1.25, 0.8); body.add(horn2);
    const eyeL = sp(0.07, 0xff3b3b, true); eyeL.position.set(-0.25, 0.86, 0.89); body.add(eyeL);
    const eyeR = sp(0.07, 0xff3b3b, true); eyeR.position.set(0.25, 0.86, 0.89); body.add(eyeR);
    const armL = bx(0.5, 1.1, 0.5, 0x5a5f68); armL.position.set(-1.15, 0.05, 0); body.add(armL);
    const armR = bx(0.5, 1.1, 0.5, 0x5a5f68); armR.position.set(1.15, 0.05, 0); body.add(armR);
    const legL = bx(0.55, 1.15, 0.6, 0x4a4f58); legL.position.set(-0.45, -1.05, 0); body.add(legL);
    const legR = bx(0.55, 1.15, 0.6, 0x4a4f58); legR.position.set(0.45, -1.05, 0); body.add(legR);
    g.userData.parts = { body: body, head: head, torso: torso };
    return g;
  }

  function buildDocOck() {
    const g = new THREE.Group();
    const body = new THREE.Group(); body.position.y = 0.95; g.add(body);
    const torso = bx(0.62, 0.82, 0.4, 0x2e5c3a); body.add(torso);
    const collar = bx(0.7, 0.16, 0.46, 0x244a2e); collar.position.y = 0.4; body.add(collar);
    const head = bx(0.36, 0.4, 0.36, 0xd8b08a); head.position.y = 0.66; body.add(head);
    const hair = bx(0.4, 0.18, 0.4, 0x3a2412); hair.position.y = 0.86; body.add(hair);
    const hairL = bx(0.1, 0.24, 0.4, 0x3a2412); hairL.position.set(-0.2, 0.72, 0); body.add(hairL);
    const hairR = bx(0.1, 0.24, 0.4, 0x3a2412); hairR.position.set(0.2, 0.72, 0); body.add(hairR);
    const glasses = bx(0.38, 0.09, 0.06, 0x1e1e22); glasses.position.set(0, 0.68, 0.2); body.add(glasses);
    const lensL = sp(0.05, 0xffe066, true); lensL.position.set(-0.1, 0.68, 0.235); body.add(lensL);
    const lensR = sp(0.05, 0xffe066, true); lensR.position.set(0.1, 0.68, 0.235); body.add(lensR);
    const armL = bx(0.16, 0.64, 0.16, 0x2e5c3a); armL.position.set(-0.4, 0.02, 0); body.add(armL);
    const armR = bx(0.16, 0.64, 0.16, 0x2e5c3a); armR.position.set(0.4, 0.02, 0); body.add(armR);
    const legL = bx(0.19, 0.72, 0.19, 0x2a2a30); legL.position.set(-0.15, -0.76, 0); body.add(legL);
    const legR = bx(0.19, 0.72, 0.19, 0x2a2a30); legR.position.set(0.15, -0.76, 0); body.add(legR);
    const tentacles = [];
    for (let i = 0; i < 4; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const row = Math.floor(i / 2);
      const tg = new THREE.Group();
      tg.position.set(0.18 * side, 0.25 - row * 0.3, -0.22);
      const seg1 = bx(0.12, 0.12, 1.1, 0x9aa2ae); seg1.position.z = -0.55; tg.add(seg1);
      const seg2 = bx(0.1, 0.1, 0.9, 0x7d8591); seg2.position.set(0, 0.1, -1.35); seg2.rotation.x = 0.5; tg.add(seg2);
      const tip = sp(0.14, 0xc84030, true); tip.position.set(0, 0.32, -1.75); tg.add(tip);
      tg.rotation.y = side * (0.35 + row * 0.35);
      tg.rotation.z = side * 0.3;
      body.add(tg);
      tentacles.push({ g: tg, side: side, row: row, phase: i * 1.4 });
    }
    g.userData.parts = { body: body, tentacles: tentacles, armR: armR };
    return g;
  }

  function buildScorpion() {
    const g = new THREE.Group();
    const body = new THREE.Group(); body.position.y = 0.92; g.add(body);
    const torso = bx(0.58, 0.78, 0.38, 0x2f6a3c); body.add(torso);
    const armor = bx(0.62, 0.4, 0.42, 0x24542e); armor.position.y = 0.18; body.add(armor);
    const head = bx(0.36, 0.34, 0.38, 0x2f6a3c); head.position.y = 0.58; body.add(head);
    const mask = bx(0.32, 0.2, 0.06, 0x18301c); mask.position.set(0, 0.58, 0.2); body.add(mask);
    const eyeL = sp(0.055, 0x7dff6a, true); eyeL.position.set(-0.08, 0.6, 0.235); body.add(eyeL);
    const eyeR = sp(0.055, 0x7dff6a, true); eyeR.position.set(0.08, 0.6, 0.235); body.add(eyeR);
    const armL = bx(0.17, 0.62, 0.17, 0x2f6a3c); armL.position.set(-0.38, 0.02, 0); body.add(armL);
    const armR = bx(0.17, 0.62, 0.17, 0x2f6a3c); armR.position.set(0.38, 0.02, 0); body.add(armR);
    const clawL = bx(0.22, 0.26, 0.2, 0x3d8a4a); clawL.position.set(-0.38, -0.4, 0.08); body.add(clawL);
    const clawR = bx(0.22, 0.26, 0.2, 0x3d8a4a); clawR.position.set(0.38, -0.4, 0.08); body.add(clawR);
    const legL = bx(0.19, 0.68, 0.19, 0x1f4a28); legL.position.set(-0.15, -0.72, 0); body.add(legL);
    const legR = bx(0.19, 0.68, 0.19, 0x1f4a28); legR.position.set(0.15, -0.72, 0); body.add(legR);
    const tail = new THREE.Group(); tail.position.set(0, 0.4, -0.2); body.add(tail);
    const segs = [];
    let parent = tail;
    for (let i = 0; i < 5; i++) {
      const sg = new THREE.Group();
      sg.position.set(0, i === 0 ? 0 : 0.36, 0);
      const m = bx(0.22 - i * 0.02, 0.4, 0.22 - i * 0.02, 0x2f6a3c);
      m.position.y = 0.16; sg.add(m);
      parent.add(sg);
      parent = sg;
      segs.push(sg);
    }
    const sting = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.55, 6), mat(0x8dff6a, true));
    sting.position.y = 0.5; sting.rotation.x = 0.5; parent.add(sting);
    const tailLight = new THREE.PointLight(0x7dff6a, 0.7, 8); tailLight.position.set(0, 1.4, -0.4); body.add(tailLight);
    g.userData.parts = { body: body, tailSegs: segs, tail: tail };
    return g;
  }

  function makeRing(x, z, color) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.9, 40), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.08, z);
    scene.add(ring);
    return ring;
  }

  function addVillain(def) {
    const g = def.build();
    g.position.set(def.x, 0, def.z);
    scene.add(g);
    const v = {
      type: def.type, name: def.name, group: g, parts: g.userData.parts,
      base: new THREE.Vector3(def.x, 0, def.z),
      pos: new THREE.Vector3(def.x, 0, def.z),
      home: new THREE.Vector3(def.x, 0, def.z),
      hp: def.hp, maxHp: def.hp, alive: true, active: false,
      stunned: 0, timer: 1.5, state: 'idle', stateT: 0,
      ring: makeRing(def.x, def.z, def.color), color: def.color,
      yaw: 0, deadT: 0, flying: !!def.flying,
      hitFlash: 0
    };
    list.push(v);
    return v;
  }

  function init(sc) {
    scene = sc;
    addVillain({ type: 'goblin', name: 'GREEN GOBLIN', hp: 160, x: 69, z: 69, color: 0x63e06a, build: buildGoblin, flying: true });
    addVillain({ type: 'electro', name: 'ELECTRO', hp: 170, x: -69, z: 23, color: 0x6fe8ff, build: buildElectro });
    addVillain({ type: 'rhino', name: 'RHINO', hp: 260, x: 69, z: -23, color: 0xb8bcc4, build: buildRhino });
    addVillain({ type: 'docock', name: 'DOCTOR OCTOPUS', hp: 200, x: -23, z: -69, color: 0xffd24a, build: buildDocOck });
    addVillain({ type: 'scorpion', name: 'SCORPION', hp: 190, x: 115, z: 69, color: 0x8dff6a, build: buildScorpion });
  }

  function fxBurst(pos, color, count, speed, size, life) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size * (0.5 + Math.random()), 5, 4), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.9 }));
      m.position.copy(pos);
      const v = new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 1.2, (Math.random() - 0.5) * 2).normalize().multiplyScalar(speed * (0.4 + Math.random()));
      scene.add(m);
      fx.push({ mesh: m, vel: v, life: life * (0.6 + Math.random() * 0.7), max: life });
    }
  }

  function spawnProj(origin, vel, color, radius, dmg, gravity, explodeOnLand, explodeR) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 8, 6), new THREE.MeshBasicMaterial({ color: color }));
    m.position.copy(origin);
    scene.add(m);
    if (gravity) {
      const lt = new THREE.PointLight(color, 0.7, 8); m.add(lt);
    }
    proj.push({ mesh: m, vel: vel.clone(), dmg: dmg, gravity: gravity || 0, explodeOnLand: !!explodeOnLand, r: explodeR || 4, life: 4.5 });
  }

  function addHazard(x, z, r, delay, dmg, color, y) {
    const ringM = new THREE.Mesh(new THREE.RingGeometry(r - 0.35, r, 32), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
    ringM.rotation.x = -Math.PI / 2;
    ringM.position.set(x, (y || 0) + 0.1, z);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide, transparent: true, opacity: 0.22 }));
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(x, (y || 0) + 0.09, z);
    fill.scale.setScalar(0.05);
    scene.add(ringM); scene.add(fill);
    hazards.push({ ring: ringM, fill: fill, x: x, z: z, y: y || 0, r: r, t: delay, delay: delay, dmg: dmg, color: color });
  }

  function openCircle(v) {
    if (!v.active) {
      v.active = true;
      activeVillain = v;
      UI.setEnemy(v.name, v.hp, v.maxHp);
      UI.message(v.name + '!', 1500);
    }
  }

  function hitNear(pos, fwd, range) {
    let best = null, bd = range;
    for (const v of list) {
      if (!v.alive) continue;
      const d = Math.hypot(v.pos.x - pos.x, v.pos.z - pos.z);
      const yOk = Math.abs((v.pos.y + 1.0) - (pos.y + 1.0)) < 3.2;
      if (d < bd && yOk) {
        const dx = (v.pos.x - pos.x) / (d || 1), dz = (v.pos.z - pos.z) / (d || 1);
        if (dx * fwd.x + dz * fwd.z > 0.1) { best = v; bd = d; }
      }
    }
    return best;
  }
  function hitByPoint(point, radius) {
    for (const v of list) {
      if (!v.alive) continue;
      const cy = v.pos.y + (v.type === 'rhino' ? 1.5 : 1.2);
      const d = Math.hypot(v.pos.x - point.x, cy - point.y, v.pos.z - point.z);
      if (d < radius + (v.type === 'rhino' ? 1.0 : 0.5)) return v;
    }
    return null;
  }
  function nearestInFront(pos, dir, maxDist) {
    let best = null, bd = maxDist;
    for (const v of list) {
      if (!v.alive) continue;
      const to = new THREE.Vector3(v.pos.x - pos.x, (v.pos.y + 1.2) - (pos.y + 1.3), v.pos.z - pos.z);
      const d = to.length();
      if (d > bd) continue;
      to.normalize();
      if (to.dot(dir) > 0.55) { best = v; bd = d; }
    }
    return best;
  }

  function damage(v, amount, fromPos, knockback) {
    if (!v.alive) return;
    openCircle(v);
    v.hp -= amount;
    v.hitFlash = 0.12;
    Sound.hitVillain();
    if (knockback && fromPos) {
      const dx = v.pos.x - fromPos.x, dz = v.pos.z - fromPos.z;
      const d = Math.hypot(dx, dz) || 1;
      if (!v.flying) {
        v.pos.x += (dx / d) * knockback * 0.12;
        v.pos.z += (dz / d) * knockback * 0.12;
      }
      Player.gainXP(4);
    }
    if (v.hp <= 0) defeat(v);
    else UI.setEnemy(v.name, v.hp, v.maxHp, v.stunned > 0);
  }

  function stun(v, seconds) {
    if (!v.alive) return;
    v.stunned = Math.max(v.stunned, seconds);
    if (v.state === 'charge') v.state = 'idle';
    UI.setEnemy(v.name, v.hp, v.maxHp, true);
  }

  function defeat(v) {
    v.alive = false;
    v.active = false;
    v.stunned = 0;
    v.hp = 0;
    v.deadT = 22;
    if (activeVillain === v) activeVillain = null;
    UI.hideEnemy();
    Sound.explosion();
    fxBurst(v.pos.clone().setY(v.pos.y + 1.5), v.color, 26, 12, 0.2, 0.6);
    fxBurst(v.pos.clone().setY(v.pos.y + 1.5), 0xffffff, 12, 8, 0.12, 0.4);
    Player.gainXP(120);
    UI.message(v.name + ' DEFEATED!  +120 XP', 2200);
    v.group.visible = false;
    v.ring.visible = false;
    v.state = 'dead';
  }

  function respawn(v) {
    v.alive = true;
    v.hp = v.maxHp;
    v.pos.copy(v.home);
    v.state = 'idle';
    v.timer = 1.5;
    v.group.visible = true;
    v.ring.visible = true;
    v.yaw = 0;
  }

  function up(v, dt, playerPos, playerVel) {
    const p = playerPos;
    const dx = p.x - v.pos.x, dz = p.z - v.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const vx = dx / dist, vz = dz / dist;

    if (v.hitFlash > 0) {
      v.hitFlash -= dt;
      v.group.scale.setScalar(v.hitFlash > 0 ? 1.06 : 1);
    }

    if (v.stunned > 0) {
      v.stunned -= dt;
      if (v.parts.body) v.parts.body.rotation.z = Math.sin(v.stunned * 30) * 0.05;
      if (v.stunned <= 0 && activeVillain === v) UI.setEnemy(v.name, v.hp, v.maxHp, false);
      return;
    }
    if (v.parts.body) v.parts.body.rotation.z *= 0.9;

    v.yaw = Math.atan2(dx, dz);
    v.group.rotation.y = v.yaw;

    if (v.type === 'goblin') {
      v.stateT += dt;
      const orbit = v.stateT * 0.55;
      const tx = p.x + Math.cos(orbit) * 15;
      const tz = p.z + Math.sin(orbit) * 15;
      const ty = Math.max(5, p.y + 6.5 + Math.sin(v.stateT * 1.7) * 1.2);
      v.pos.x += (tx - v.pos.x) * Math.min(1, dt * 1.5);
      v.pos.z += (tz - v.pos.z) * Math.min(1, dt * 1.5);
      v.pos.y += (ty - v.pos.y) * Math.min(1, dt * 1.8);
      v.parts.glider.rotation.z = Math.sin(v.stateT * 3) * 0.08;
      v.parts.glow.scale.setScalar(1 + Math.sin(v.stateT * 10) * 0.15);
      v.timer -= dt;
      if (v.timer < 0.75 && v.timer > 0.3) {
        v.parts.glowLight.intensity = 2.5;
      }
      if (v.timer <= 0.3 && v.timer + dt > 0.3) {
        v.parts.glowLight.intensity = 0.8;
        Sound.charge();
      }
      if (v.timer <= 0) {
        v.timer = 2.2;
        v.parts.glowLight.intensity = 0.8;
        const hand = v.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
        const target = new THREE.Vector3(p.x + (playerVel ? playerVel.x * 0.25 : 0), p.y + 0.6, p.z + (playerVel ? playerVel.z * 0.25 : 0));
        const tt = Math.max(0.5, Math.hypot(target.x - hand.x, target.z - hand.z) / 16);
        const vel = new THREE.Vector3((target.x - hand.x) / tt, (target.y - hand.y) / tt + 0.5 * 18 * tt, (target.z - hand.z) / tt);
        spawnProj(hand, vel, 0xff8a2a, 0.35, 14, 18, true, 5);
        Sound.thwipFor({ f0: 800, f1: 300, q: 2, dur: 0.18, gain: 0.35 });
      }
    }

    else if (v.type === 'electro') {
      v.stateT += dt;
      v.timer -= dt;
      if (v.state === 'idle') {
        v.parts.body.position.y = 0.95 + Math.sin(v.stateT * 4) * 0.05;
        v.parts.light.intensity = 0.9 + Math.sin(v.stateT * 12) * 0.3;
        if (v.timer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const rr = 11 + Math.random() * 6;
          const nx = p.x + Math.cos(ang) * rr, nz = p.z + Math.sin(ang) * rr;
          v.pos.x = Math.max(-240, Math.min(240, nx));
          v.pos.z = Math.max(-240, Math.min(240, nz));
          v.state = 'charge';
          v.stateT = 0;
          v.timer = 0.85;
          Sound.charge();
          fxBurst(new THREE.Vector3(v.pos.x, 1.2, v.pos.z), 0x9ff2ff, 8, 5, 0.1, 0.3);
        }
      } else if (v.state === 'charge') {
        v.parts.light.intensity = 2.2 + Math.sin(v.stateT * 30) * 0.6;
        v.parts.handL.scale.setScalar(1.5 + Math.sin(v.stateT * 26) * 0.35);
        v.parts.handR.scale.setScalar(1.5 + Math.sin(v.stateT * 26) * 0.35);
        if (v.timer <= 0) {
          v.state = 'idle';
          v.timer = 1.7 + Math.random() * 1.2;
          v.parts.light.intensity = 0.9;
          v.parts.handL.scale.setScalar(1); v.parts.handR.scale.setScalar(1);
          Sound.zap();
          const from = v.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
          const target = new THREE.Vector3(p.x, p.y + 1.2, p.z);
          for (let k = -1; k <= 1; k++) {
            const a = Math.atan2(target.x - from.x, target.z - from.z) + k * 0.16;
            const dir = new THREE.Vector3(Math.sin(a), (target.y - from.y) / Math.max(4, Math.hypot(target.x - from.x, target.z - from.z)) * 4, Math.cos(a)).normalize();
            spawnProj(from, dir.multiplyScalar(27), k === 0 ? 0xfff27a : 0x8fefff, 0.22, 12, 0, false, 0);
          }
          fxBurst(from, 0x8fefff, 6, 4, 0.08, 0.2);
        }
      }
    }

    else if (v.type === 'rhino') {
      v.stateT += dt;
      if (v.state === 'idle') {
        v.parts.body.position.y = 1.5 + Math.sin(v.stateT * 6) * 0.04;
        if (dist > 7) {
          v.pos.x += vx * 5 * dt;
          v.pos.z += vz * 5 * dt;
        }
        v.timer -= dt;
        if (v.timer <= 0 && dist < 34) {
          v.state = 'windup';
          v.stateT = 0;
          v.timer = 0.95;
          Sound.charge();
        }
      } else if (v.state === 'windup') {
        v.timer -= dt;
        v.parts.torso.material.color.setHex(Math.floor(v.timer * 12) % 2 === 0 ? 0xa8352f : 0x5a5f68);
        v.group.position.x = v.pos.x + (Math.random() - 0.5) * 0.1;
        v.group.position.z = v.pos.z + (Math.random() - 0.5) * 0.1;
        v.chargeDir = new THREE.Vector3(vx, 0, vz);
        v.parts.body.rotation.x = 0.25;
        if (v.timer <= 0) {
          v.state = 'charge';
          v.timer = 1.5;
          v.parts.torso.material.color.setHex(0x5a5f68);
        }
      } else if (v.state === 'charge') {
        v.timer -= dt;
        const sp = 27;
        v.pos.x += v.chargeDir.x * sp * dt;
        v.pos.z += v.chargeDir.z * sp * dt;
        v.parts.body.rotation.x = 0.35;
        if (Math.random() < 0.5) fxBurst(new THREE.Vector3(v.pos.x, 0.2, v.pos.z), 0x8a8074, 2, 3, 0.12, 0.3);
        if (dist < 2.6 && Math.abs(p.y - v.pos.y) < 2.6) {
          Player.takeDamage(26);
          const kb = 14;
          Player.vel.x += v.chargeDir.x * kb; Player.vel.z += v.chargeDir.z * kb; Player.vel.y = 6;
          v.state = 'idle';
          v.timer = 2.2;
        }
        let blocked = Math.abs(v.pos.x) > 250 || Math.abs(v.pos.z) > 250;
        if (!blocked) {
          for (const b of Player.city.buildings) {
            if (v.pos.x > b.minX - 1.2 && v.pos.x < b.maxX + 1.2 && v.pos.z > b.minZ - 1.2 && v.pos.z < b.maxZ + 1.2 && v.pos.y < b.h) { blocked = true; break; }
          }
        }
        if (blocked) {
          v.state = 'idle';
          v.timer = 2.4;
          v.stunned = 1.7;
          Sound.explosion();
          fxBurst(new THREE.Vector3(v.pos.x, 1.5, v.pos.z), 0xb8bcc4, 14, 8, 0.16, 0.4);
          UI.setEnemy(v.name, v.hp, v.maxHp, true);
        }
        if (v.timer <= 0) {
          v.state = 'idle';
          v.timer = 1.6;
        }
      }
    }

    else if (v.type === 'docock') {
      v.stateT += dt;
      v.parts.body.position.y = 0.95 + Math.sin(v.stateT * 3) * 0.03;
      for (const t of v.parts.tentacles) {
        t.g.rotation.x = Math.sin(v.stateT * 2.2 + t.phase) * 0.22;
        t.g.rotation.y = t.side * (0.35 + t.row * 0.35 + Math.sin(v.stateT * 1.7 + t.phase) * 0.2);
        t.g.rotation.z = t.side * (0.3 + Math.cos(v.stateT * 1.9 + t.phase) * 0.16);
      }
      if (dist > 12) { v.pos.x += vx * 5.5 * dt; v.pos.z += vz * 5.5 * dt; }
      v.timer -= dt;
      if (v.timer <= 0) {
        v.timer = 2.4;
        if (Math.random() < 0.6) {
          addHazard(p.x, p.z, 4.6, 0.95, 16, 0xffd24a, 0);
          Sound.charge();
        } else {
          const from = v.pos.clone().add(new THREE.Vector3(0, 1.8, 0));
          const target = new THREE.Vector3(p.x, p.y + 1.0, p.z);
          const tt = Math.max(0.45, Math.hypot(target.x - from.x, target.z - from.z) / 18);
          const vel = new THREE.Vector3((target.x - from.x) / tt, (target.y - from.y) / tt + 0.5 * 14 * tt, (target.z - from.z) / tt);
          spawnProj(from, vel, 0x9a8f80, 0.45, 12, 14, true, 3.4);
          Sound.thwipFor({ f0: 700, f1: 260, q: 2, dur: 0.2, gain: 0.35 });
        }
      }
    }

    else if (v.type === 'scorpion') {
      v.stateT += dt;
      for (let i = 0; i < v.parts.tailSegs.length; i++) {
        const sg = v.parts.tailSegs[i];
        sg.rotation.x = -0.32 + Math.sin(v.stateT * 3 + i * 0.6) * 0.08;
      }
      if (v.state === 'idle') {
        v.parts.body.position.y = 0.92 + Math.sin(v.stateT * 4) * 0.03;
        if (dist > 8) { v.pos.x += vx * 6 * dt; v.pos.z += vz * 6 * dt; }
        v.timer -= dt;
        if (v.timer <= 0) {
          if (dist < 5.5) {
            v.state = 'swipe'; v.timer = 0.55; Sound.charge();
          } else if (Math.random() < 0.35) {
            v.state = 'leap'; v.timer = 0.75; Sound.charge();
            addHazard(p.x, p.z, 4.2, 0.75, 16, 0x8dff6a, 0);
            v.leapFrom = v.pos.clone();
            v.leapTo = new THREE.Vector3(p.x, 0, p.z);
          } else {
            v.timer = 1.8;
            Sound.zap();
            const from = v.pos.clone().add(new THREE.Vector3(0, 2.2, -0.3));
            const target = new THREE.Vector3(p.x, p.y + 1.2, p.z);
            const dir = target.sub(from).normalize().multiplyScalar(30);
            spawnProj(from, dir, 0x8dff6a, 0.24, 12, 0, false, 0);
          }
        }
      } else if (v.state === 'swipe') {
        v.timer -= dt;
        v.parts.body.rotation.x = -0.3;
        if (v.timer <= 0) {
          v.state = 'idle'; v.timer = 1.5;
          v.parts.body.rotation.x = 0;
          if (dist < 6.5 && Math.abs(p.y - v.pos.y) < 2.5) {
            Player.takeDamage(14);
            Player.vel.x += vx * 10; Player.vel.z += vz * 10; Player.vel.y = 5;
          }
          fxBurst(new THREE.Vector3(v.pos.x + vx * 2, 1.2, v.pos.z + vz * 2), 0x8dff6a, 6, 5, 0.1, 0.25);
          if (v.parts.tail) v.parts.tail.rotation.x = 0.7;
        }
      } else if (v.state === 'leap') {
        v.timer -= dt;
        const k = 1 - v.timer / 0.75;
        v.pos.x = v.leapFrom.x + (v.leapTo.x - v.leapFrom.x) * k;
        v.pos.z = v.leapFrom.z + (v.leapTo.z - v.leapFrom.z) * k;
        v.pos.y = Math.sin(k * Math.PI) * 7;
        if (v.timer <= 0) {
          v.pos.y = 0; v.state = 'idle'; v.timer = 1.7;
          fxBurst(new THREE.Vector3(v.pos.x, 0.4, v.pos.z), 0x8dff6a, 10, 6, 0.13, 0.3);
          Sound.land();
        }
      }
    }

    if (v.parts.tail && v.state !== 'swipe') v.parts.tail.rotation.x *= 0.9;
  }

  function update(dt, playerPos, playerVel) {
    for (const v of list) {
      if (!v.alive) {
        v.deadT -= dt;
        if (v.deadT <= 0) respawn(v);
        continue;
      }
      const d = Math.hypot(playerPos.x - v.pos.x, playerPos.z - v.pos.z);
      if (!v.active) {
        v.ring.rotation.z += dt * 0.4;
        if (v.flying) {
          v.pos.y = 5 + Math.sin(performance.now() * 0.001 * 1.5 + v.base.x) * 0.8;
          v.parts.glider.rotation.z = Math.sin(performance.now() * 0.002) * 0.06;
        }
        if (d < 24 && Math.abs(playerPos.y - v.pos.y) < 26) openCircle(v, playerVel);
        v.group.position.copy(v.pos);
        continue;
      }
      v.ring.rotation.z += dt * 0.6;
      up(v, dt, playerPos, playerVel);
      v.group.position.copy(v.pos);
      if (d > 90) {
        v.active = false;
        if (activeVillain === v) { activeVillain = null; UI.hideEnemy(); }
        v.hp = v.maxHp;
        v.pos.copy(v.home);
        v.pos.y = v.flying ? 5 : 0;
        v.state = 'idle';
        v.timer = 1.5;
      } else if (activeVillain === v) {
        UI.setEnemy(v.name, v.hp, v.maxHp, v.stunned > 0);
      }
    }

    for (let i = proj.length - 1; i >= 0; i--) {
      const pr = proj[i];
      pr.life -= dt;
      if (pr.gravity) pr.vel.y -= pr.gravity * dt;
      pr.mesh.position.addScaledVector(pr.vel, dt);
      let dead = pr.life <= 0;
      const pcenter = new THREE.Vector3(playerPos.x, playerPos.y + 1.2, playerPos.z);
      const pd = pr.mesh.position.distanceTo(pcenter);
      if (!dead && pd < 1.2) {
        Player.takeDamage(pr.dmg);
        dead = true;
        fxBurst(pr.mesh.position.clone(), 0xffcc66, 8, 6, 0.12, 0.3);
        if (pr.gravity) Sound.explosion();
      }
      if (!dead && pr.gravity && pr.mesh.position.y < 0.35) {
        dead = true;
        Sound.explosion();
        fxBurst(pr.mesh.position.clone(), 0xff8a2a, 16, 9, 0.18, 0.45);
        addHazard(pr.mesh.position.x, pr.mesh.position.z, pr.r, 0.05, pr.dmg, 0xff6a2a, 0);
      }
      if (dead) {
        scene.remove(pr.mesh);
        pr.mesh.geometry.dispose();
        proj.splice(i, 1);
      }
    }

    for (let i = hazards.length - 1; i >= 0; i--) {
      const hz = hazards[i];
      hz.t -= dt;
      const k = 1 - Math.max(0, hz.t) / hz.delay;
      hz.fill.scale.setScalar(Math.max(0.05, k));
      hz.fill.material.opacity = 0.22 + k * 0.35;
      if (hz.t <= 0) {
        Sound.explosion();
        fxBurst(new THREE.Vector3(hz.x, hz.y + 0.6, hz.z), hz.color, 18, 10, 0.18, 0.45);
        const pd = Math.hypot(playerPos.x - hz.x, playerPos.z - hz.z);
        if (pd < hz.r + 0.4 && Math.abs(playerPos.y - hz.y) < 3.2) {
          Player.takeDamage(hz.dmg);
          const dx = playerPos.x - hz.x, dz = playerPos.z - hz.z;
          const dl = Math.hypot(dx, dz) || 1;
          Player.vel.x += (dx / dl) * 9; Player.vel.z += (dz / dl) * 9; Player.vel.y = 5;
        }
        scene.remove(hz.ring); scene.remove(hz.fill);
        hz.ring.geometry.dispose(); hz.ring.material.dispose();
        hz.fill.geometry.dispose(); hz.fill.material.dispose();
        hazards.splice(i, 1);
      }
    }

    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i];
      f.life -= dt;
      if (f.life <= 0) {
        scene.remove(f.mesh);
        f.mesh.geometry.dispose();
        f.mesh.material.dispose();
        fx.splice(i, 1);
        continue;
      }
      f.vel.y -= 12 * dt;
      f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.scale.setScalar(Math.max(0.05, f.life / f.max));
      f.mesh.material.opacity = Math.min(1, f.life / f.max * 1.4);
    }
  }

  function getActive() { return activeVillain; }

  return {
    init, update, damage, stun, hitNear, hitByPoint, nearestInFront, getActive,
    get list() { return list; }
  };
})();
