/* Articulated character built from code with comic-style outline. */
const Character = (function () {
  const cache = {};

  function mat(tex, color, glossy) {
    if (tex) {
      return glossy
        ? new THREE.MeshPhongMaterial({ map: tex, shininess: 70, specular: 0x555566 })
        : new THREE.MeshLambertMaterial({ map: tex });
    }
    return glossy
      ? new THREE.MeshPhongMaterial({ color: color, shininess: 70, specular: 0x555566 })
      : new THREE.MeshLambertMaterial({ color: color });
  }

  function outline(mesh, scale) {
    const o = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ color: 0x05050a, side: THREE.BackSide }));
    o.scale.setScalar(scale || 1.06);
    mesh.add(o);
    return o;
  }

  function buildMaterials(suitIdx) {
    if (cache[suitIdx]) return cache[suitIdx];
    const s = SuitLib.SUITS[suitIdx];
    const T = SuitLib.buildTextures(s);
    const glossy = !!s.glossy;
    const M = {
      side: mat(T.side, null, glossy),
      front: mat(T.torsoFront, null, glossy),
      back: mat(T.torsoBack, null, glossy),
      prim: mat(null, s.primary, glossy),
      head: mat(T.head, null, glossy),
      face: mat(T.headFront, null, glossy),
      arm: mat(T.arm, null, glossy),
      leg: mat(T.leg, null, glossy),
      foot: mat(null, s.feet || '#111111', glossy),
      metal: mat(null, s.metalColor || '#d8a21e', true),
      belt: mat(null, s.belt || '#111111', false)
    };
    cache[suitIdx] = M;
    return M;
  }

  function box(w, h, d, material) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.frustumCulled = true;
    return m;
  }

  function build(suitIdx) {
    const s = SuitLib.SUITS[suitIdx];
    const M = buildMaterials(suitIdx);
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);

    const torso = box(0.52, 0.66, 0.3, [M.side, M.side, M.prim, M.prim, M.front, M.back]);
    torso.position.y = 1.18;
    body.add(torso);
    outline(torso, 1.05);

    const head = box(0.36, 0.36, 0.36, [M.head, M.head, M.head, M.head, M.face, M.head]);
    head.position.y = 1.70;
    body.add(head);
    outline(head, 1.06);

    const neck = box(0.16, 0.1, 0.16, M.prim);
    neck.position.y = 1.52;
    body.add(neck);

    function makeArm(side) {
      const pivot = new THREE.Group();
      pivot.position.set(0.34 * side, 1.44, 0);
      const upper = box(0.15, 0.32, 0.15, M.arm);
      upper.position.y = -0.16;
      pivot.add(upper);
      const fore = box(0.14, 0.32, 0.14, M.arm);
      fore.position.y = -0.46;
      pivot.add(fore);
      const hand = box(0.13, 0.12, 0.13, M.arm);
      hand.position.y = -0.66;
      pivot.add(hand);
      outline(upper, 1.08);
      body.add(pivot);
      return pivot;
    }
    const armL = makeArm(-1);
    const armR = makeArm(1);

    function makeLeg(side) {
      const pivot = new THREE.Group();
      pivot.position.set(0.14 * side, 0.86, 0);
      const thigh = box(0.19, 0.42, 0.19, M.leg);
      thigh.position.y = -0.21;
      pivot.add(thigh);
      const shin = box(0.17, 0.4, 0.17, M.leg);
      shin.position.y = -0.6;
      pivot.add(shin);
      const foot = box(0.19, 0.12, 0.32, M.foot);
      foot.position.set(0, -0.8, 0.05);
      pivot.add(foot);
      outline(thigh, 1.08);
      body.add(pivot);
      return pivot;
    }
    const legL = makeLeg(-1);
    const legR = makeLeg(1);

    if (s.hood) {
      const collar = box(0.58, 0.12, 0.36, mat(null, '#7a808c'));
      collar.position.y = 1.50;
      body.add(collar);
      const hoodBack = box(0.42, 0.24, 0.16, mat(null, '#b3202a'));
      hoodBack.position.set(0, 1.62, -0.2);
      body.add(hoodBack);
    }
    if (s.goggles) {
      const gmat = mat(null, '#d9dde8');
      const g1 = box(0.15, 0.09, 0.05, gmat); g1.position.set(-0.09, 1.72, 0.19); body.add(g1);
      const g2 = box(0.15, 0.09, 0.05, gmat); g2.position.set(0.09, 1.72, 0.19); body.add(g2);
    }

    const mechLegs = [];
    if (s.legs) {
      for (let i = 0; i < s.legs; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const row = Math.floor(i / 2);
        const base = new THREE.Group();
        base.position.set(0.16 * side, 1.34 - row * 0.14, -0.16 - row * 0.06);
        const seg1 = box(0.07, 0.07, 0.62, M.metal);
        seg1.position.z = -0.28; seg1.rotation.x = -0.55 * (0.9 + row * 0.2);
        const seg2 = box(0.06, 0.06, 0.62, M.metal);
        seg2.position.set(0, -0.2, -0.72); seg2.rotation.x = 1.05;
        seg2.rotation.y = side * 0.35;
        base.add(seg1); base.add(seg2);
        base.rotation.y = side * (0.35 + row * 0.32);
        base.rotation.z = side * -0.35;
        body.add(base);
        mechLegs.push({ g: base, side, phase: i * 1.3 });
      }
    }

    const ch = {
      group, body, torso, head, armL, armR, legL, legR, mechLegs, suitIdx, s,
      t: 0
    };
    group.traverse(function (o) { if (o.isMesh) o.frustumCulled = true; });
    return ch;
  }

  function animate(ch, state, dt) {
    ch.t += dt;
    const t = ch.t;
    let armLx = 0, armRx = 0, armLz = 0.12, armRz = -0.12, legLx = 0, legRx = 0, torsoLean = 0;
    let bodyRotX = 0;

    if (state.flipT > 0) {
      const p = 1 - state.flipT / 0.55;
      bodyRotX = -Math.PI * 2 * p;
      armLx = -2.4; armRx = -2.4; legLx = 0.4; legRx = -0.4;
    } else if (state.swinging) {
      armLx = -2.6; armRx = -2.6; armLz = 0.35; armRz = -0.35;
      legLx = 0.35 + Math.sin(t * 2) * 0.12; legRx = -0.15 + Math.sin(t * 2 + 1) * 0.12;
      torsoLean = 0.3;
    } else if (state.gliding) {
      armLx = -0.3; armRx = -0.3; armLz = 1.35; armRz = -1.35;
      legLx = 0.25; legRx = -0.25; torsoLean = 0.85;
    } else if (state.climbing) {
      const c = Math.sin(t * 9);
      armLx = -2.3 + c * 0.5; armRx = -2.3 - c * 0.5;
      legLx = -0.6 + c * 0.45; legRx = -0.6 - c * 0.45;
      torsoLean = -0.15;
    } else if (!state.onGround) {
      const up = state.vy > 0;
      armLx = up ? -1.1 : -0.4; armRx = up ? -1.1 : -0.4;
      armLz = 0.5; armRz = -0.5;
      legLx = up ? 0.75 : 0.25; legRx = up ? -0.35 : -0.15;
      torsoLean = up ? 0.12 : -0.1;
    } else if (state.speed > 0.6) {
      const sp = Math.min(1, state.speed / 10);
      const ph = t * (8 + sp * 6);
      armLx = Math.sin(ph) * 1.0 * sp; armRx = -Math.sin(ph) * 1.0 * sp;
      legLx = Math.sin(ph) * 0.95 * sp; legRx = -Math.sin(ph) * 0.95 * sp;
      torsoLean = 0.16 * sp;
    } else {
      const b = Math.sin(t * 2) * 0.03;
      armLx = b; armRx = -b;
    }

    const k = Math.min(1, dt * 14);
    ch.armL.rotation.x += (armLx - ch.armL.rotation.x) * k;
    ch.armR.rotation.x += (armRx - ch.armR.rotation.x) * k;
    ch.armL.rotation.z += (armLz - ch.armL.rotation.z) * k;
    ch.armR.rotation.z += (armRz - ch.armR.rotation.z) * k;
    ch.legL.rotation.x += (legLx - ch.legL.rotation.x) * k;
    ch.legR.rotation.x += (legRx - ch.legR.rotation.x) * k;
    ch.body.rotation.x = bodyRotX;
    ch.torso.rotation.x = torsoLean;
    ch.head.rotation.x = state.onGround ? 0 : -0.15;

    for (const ml of ch.mechLegs) {
      const w = Math.sin(t * 5 + ml.phase) * 0.18;
      ml.g.rotation.y = ml.side * (0.35 + w);
      ml.g.rotation.x = 0.1 + Math.cos(t * 4 + ml.phase) * 0.12;
    }
  }

  return { build, animate, buildMaterials };
})();
