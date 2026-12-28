/* Procedural night city with buildings, parks, roads, cars, lamps, neon signs and a far skyline. */
const City = (function () {
  const BLOCK = 72;
  const HALF = 36;
  const ROAD = 16;
  const GRID = 3;
  const SLAB = 56;
  const PLAZA = 46;

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function seeded(seed) {
    let s = seed % 233280;
    if (s <= 0) s += 233279;
    return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  }

  const STYLES = [
    { wall: '#131c36', roof: 0x1b2030, lit: ['#ffe38a', '#ffd166', '#9fe0ff'], dark: '#0a1120' },
    { wall: '#1e1834', roof: 0x211d30, lit: ['#ff9ed2', '#ffd38a', '#bfe9ff'], dark: '#110d20' },
    { wall: '#0f2634', roof: 0x152b38, lit: ['#9ff0e0', '#ffe38a', '#dfe9ff'], dark: '#08161f' },
    { wall: '#2a1c24', roof: 0x2a1e26, lit: ['#ffb36b', '#ff8a8a', '#ffe9c0'], dark: '#170f15' },
    { wall: '#1a1d2a', roof: 0x222536, lit: ['#a8c8ff', '#ffe38a', '#c6ffd8'], dark: '#0b0d16' },
    { wall: '#20263a', roof: 0x272c40, lit: ['#ffe0a0', '#9fe0ff', '#ffb3c8'], dark: '#0e1322' }
  ];

  function windowTexture(gx, gy, style, rand) {
    const cw = 6, ch = 8;
    const c = canvas(gx * cw, gy * ch);
    const x = c.getContext('2d');
    x.fillStyle = style.wall;
    x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < gx; i++) {
      for (let j = 0; j < gy; j++) {
        const r = rand();
        let col = style.dark;
        if (r < 0.46) col = style.lit[Math.floor(rand() * style.lit.length)];
        else if (r < 0.58) col = style.wall;
        x.fillStyle = col;
        x.fillRect(i * cw + 1, j * ch + 2, cw - 2, ch - 3);
        if (r < 0.46 && rand() < 0.3) {
          x.fillStyle = 'rgba(0,0,0,0.35)';
          x.fillRect(i * cw + 1, j * ch + 2, cw - 2, 2);
        }
      }
    }
    x.fillStyle = 'rgba(0,0,0,0.35)';
    x.fillRect(0, c.height - 10, c.width, 10);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }

  function grassTexture(rand) {
    const c = canvas(128, 128);
    const x = c.getContext('2d');
    x.fillStyle = '#1f4a2c';
    x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const g = 50 + Math.floor(rand() * 45);
      x.fillStyle = 'rgb(' + Math.floor(g * 0.45) + ',' + g + ',' + Math.floor(g * 0.5) + ')';
      x.fillRect(rand() * 128, rand() * 128, 1 + rand() * 2, 1 + rand() * 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 5);
    return t;
  }

  function roadTexture() {
    const c = canvas(64, 64);
    const x = c.getContext('2d');
    x.fillStyle = '#14161f';
    x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 120; i++) {
      x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
      x.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
    }
    x.fillStyle = '#c9bf8a';
    x.fillRect(31, 8, 2.5, 26);
    x.fillStyle = 'rgba(180,190,220,0.14)';
    x.fillRect(3, 0, 1.5, 64);
    x.fillRect(59.5, 0, 1.5, 64);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function signTexture(text, color) {
    const c = canvas(256, 96);
    const x = c.getContext('2d');
    x.fillStyle = '#0a0b12';
    x.fillRect(0, 0, 256, 96);
    x.strokeStyle = color;
    x.lineWidth = 5;
    x.strokeRect(6, 6, 244, 84);
    x.font = 'bold 46px Arial, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.shadowColor = color;
    x.shadowBlur = 18;
    x.fillStyle = color;
    x.fillText(text, 128, 50);
    return new THREE.CanvasTexture(c);
  }

  const SIGN_TEXTS = [
    ['NOODLES', '#ffb84d'], ['PIZZA', '#ff5a5a'], ['ARCADE', '#5ad8ff'], ['HOTEL', '#ffd84d'],
    ['24H MART', '#7dff9a'], ['CINEMA', '#ff7de0'], ['CYBER CAFE', '#5affd8'], ['MUSIC BAR', '#c58bff']
  ];

  function build(scene) {
    const rand = seeded(20261228);
    const colliders = [];
    const stats = { buildings: 0, parks: 0, trees: 0, cars: 0, lamps: 0, signs: 0 };

    scene.background = new THREE.Color(0x050711);
    scene.fog = new THREE.Fog(0x0a1022, 150, 700);

    scene.add(new THREE.HemisphereLight(0x3b4c92, 0x070810, 0.95));
    const sun = new THREE.DirectionalLight(0xb9c9ff, 0.5);
    sun.position.set(-120, 220, 90);
    scene.add(sun);

    const moon = new THREE.Mesh(new THREE.SphereGeometry(18, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf3f5ff }));
    moon.position.set(-180, 230, -420);
    scene.add(moon);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8fa4ff, transparent: true, opacity: 0.13 }));
    halo.position.copy(moon.position);
    scene.add(halo);
    {
      const n = 520;
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const th = rand() * Math.PI * 2;
        const ph = rand() * Math.PI * 0.42;
        const r = 640;
        pos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
        pos[i * 3 + 1] = Math.cos(ph) * r * 0.8 + 40;
        pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xd6e2ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0.9 })));
    }

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshLambertMaterial({ color: 0x07080f }));
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const roadTex = roadTexture();
    const roadMatVert = new THREE.MeshLambertMaterial({ map: roadTex });
    roadTex.repeat.set(1, 48);
    const roadLen = 7 * BLOCK + 60;
    const roadLines = [];
    for (let k = -GRID - 1; k <= GRID; k++) roadLines.push(k * BLOCK + HALF);
    for (const c of roadLines) {
      const v = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, roadLen), roadMatVert);
      v.rotation.x = -Math.PI / 2;
      v.position.set(c, 0.03, 0);
      scene.add(v);
      const t = roadTex.clone();
      t.needsUpdate = true;
      t.repeat.set(48, 1);
      const hm = new THREE.MeshLambertMaterial({ map: t });
      const h = new THREE.Mesh(new THREE.PlaneGeometry(ROAD, roadLen), hm);
      h.rotation.x = -Math.PI / 2;
      h.rotation.z = Math.PI / 2;
      h.position.set(0, 0.031, c);
      scene.add(h);
    }

    const slabMat = new THREE.MeshLambertMaterial({ color: 0x262a36 });
    const slabGeo = new THREE.BoxGeometry(SLAB, 0.24, SLAB);
    const parkSet = {};
    parkSet['-2,-1'] = true; parkSet['1,-2'] = true; parkSet['-1,2'] = true;
    parkSet['2,2'] = true; parkSet['-3,1'] = true; parkSet['2,-3'] = true;
    parkSet['-1,-1'] = true; parkSet['1,1'] = true;

    const roofMats = [new THREE.MeshLambertMaterial({ color: 0x1c2030 }), new THREE.MeshLambertMaterial({ color: 0x232538 }), new THREE.MeshLambertMaterial({ color: 0x191b27 })];

    const trees = [];
    const lamps = [];
    const acs = [];
    const ants = [];
    const benches = [];
    const cars = [];
    const signs = [];
    const bands = [];
    const doors = [];

    function addTree(x, z, scale) {
      trees.push({ x: x, z: z, s: scale || (0.85 + rand() * 0.5), tone: rand() });
    }
    function addLamp(x, z, towardX, towardZ) {
      lamps.push({ x: x, z: z, tx: towardX, tz: towardZ });
    }
    function addCar(x, z, alongZ, color) {
      cars.push({ x: x, z: z, rot: alongZ ? 0 : Math.PI / 2, color: color });
    }

    function addBuilding(cx, cz, w, d, h, style, withDetails) {
      const gx = Math.max(3, Math.round(w / 3.0));
      const gy = Math.max(4, Math.round(h / 3.4));
      const sideMat = new THREE.MeshLambertMaterial({ map: windowTexture(gx, gy, style, rand) });
      const roofMat = roofMats[Math.floor(rand() * roofMats.length)];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat]);
      mesh.position.set(cx, h / 2, cz);
      scene.add(mesh);
      colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, h: h });
      stats.buildings++;

      bands.push({ x: cx, z: cz, y: h - 0.6, sx: w + 0.8, sy: 1.1, sz: d + 0.8, color: style.roof });

      const side = Math.floor(rand() * 4);
      if (side === 0) { doors.push({ x: cx + (rand() - 0.5) * (w - 8), z: cz + d / 2 + 0.1, y: 1.7, rot: 0 }); }
      else if (side === 1) { doors.push({ x: cx + (rand() - 0.5) * (w - 8), z: cz - d / 2 - 0.1, y: 1.7, rot: 0 }); }
      else if (side === 2) { doors.push({ x: cx + w / 2 + 0.1, z: cz + (rand() - 0.5) * (d - 8), y: 1.7, rot: Math.PI / 2 }); }
      else { doors.push({ x: cx - w / 2 - 0.1, z: cz + (rand() - 0.5) * (d - 8), y: 1.7, rot: Math.PI / 2 }); }

      if (withDetails && h > 26) {
        const n = 1 + Math.floor(rand() * 3);
        for (let i = 0; i < n; i++) {
          const kind = rand();
          const rx = cx + (rand() - 0.5) * (w - 8);
          const rz = cz + (rand() - 0.5) * (d - 8);
          if (kind < 0.55) {
            acs.push({ x: rx, z: rz, y: h + 1.1, sx: 3.4 + rand() * 2, sy: 1.8 + rand() * 1.2, sz: 2.8 + rand() * 1.5 });
          } else if (kind < 0.85) {
            ants.push({ x: rx, z: rz, y: h + 5.5, hh: 7 + rand() * 7 });
          } else {
            acs.push({ x: rx, z: rz, y: h + 2.6, sx: 2.6, sy: 4.6, sz: 2.6 });
          }
        }
      }

      if (withDetails && h > 30 && rand() < 0.34) {
        const s = SIGN_TEXTS[Math.floor(rand() * SIGN_TEXTS.length)];
        const sm = new THREE.MeshBasicMaterial({ map: signTexture(s[0], s[1]) });
        const along = rand() < 0.5;
        const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.1), sm);
        const dir = rand() < 0.5 ? 1 : -1;
        const sy = 10 + rand() * Math.min(16, h - 18);
        if (along) {
          signMesh.position.set(cx + dir * (w / 2 + 0.3), sy, cz + (rand() - 0.5) * (d - 12));
          signMesh.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          signMesh.position.set(cx + (rand() - 0.5) * (w - 12), sy, cz + dir * (d / 2 + 0.3));
          signMesh.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        scene.add(signMesh);
        signs.push(signMesh);
        stats.signs++;
      }
    }

    const grassMats = [new THREE.MeshLambertMaterial({ map: grassTexture(rand) }), new THREE.MeshLambertMaterial({ color: 0x1d452a })];
    const pathMat = new THREE.MeshLambertMaterial({ color: 0xa9a38f });
    const waterMat = new THREE.MeshBasicMaterial({ color: 0x3fa8d8 });
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0x51566a });

    function addPark(cx, cz, withFountain) {
      const grass = new THREE.Mesh(new THREE.BoxGeometry(PLAZA - 2, 0.16, PLAZA - 2), new THREE.MeshLambertMaterial({ map: grassMats[0].map }));
      grass.position.set(cx, 0.32, cz);
      scene.add(grass);
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, PLAZA - 2), pathMat);
      p1.position.set(cx, 0.42, cz); scene.add(p1);
      const p2 = new THREE.Mesh(new THREE.BoxGeometry(PLAZA - 2, 0.1, 3.4), pathMat);
      p2.position.set(cx, 0.421, cz); scene.add(p2);

      for (let i = 0; i < 20; i++) {
        const tx = cx + (rand() - 0.5) * (PLAZA - 10);
        const tz = cz + (rand() - 0.5) * (PLAZA - 10);
        if (Math.abs(tx - cx) < 4 || Math.abs(tz - cz) < 4) continue;
        if (withFountain && Math.hypot(tx - cx, tz - cz) < 8) continue;
        addTree(tx, tz, 0.9 + rand() * 0.6);
      }
      const bushMat = new THREE.MeshLambertMaterial({ color: 0x255a34 });
      for (let i = 0; i < 10; i++) {
        const bx = cx + (rand() - 0.5) * (PLAZA - 8);
        const bz = cz + (rand() - 0.5) * (PLAZA - 8);
        if (Math.abs(bx - cx) < 3 || Math.abs(bz - cz) < 3) continue;
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), bushMat);
        bush.position.set(bx, 0.85, bz);
        bush.scale.set(1.3 + rand() * 0.6, 0.8, 1.3 + rand() * 0.6);
        scene.add(bush);
      }
      for (let i = 0; i < 6; i++) {
        const t = -PLAZA / 2 + 6 + i * 7;
        benches.push({ x: cx + t, z: cz + 3.1, rot: 0 });
        benches.push({ x: cx - 3.1, z: cz + t, rot: Math.PI / 2 });
      }
      if (withFountain) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.6, 0.9, 24), stoneMat);
        base.position.set(cx, 0.95, cz);
        scene.add(base);
        const water = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.12, 24), waterMat);
        water.position.set(cx, 1.42, cz);
        scene.add(water);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.0, 2.4, 12), stoneMat);
        pillar.position.set(cx, 2.2, cz);
        scene.add(pillar);
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.4, 0.5, 16), stoneMat);
        bowl.position.set(cx, 3.5, cz);
        scene.add(bowl);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbfe9ff }));
        glow.position.set(cx, 4.0, cz);
        scene.add(glow);
        const fl = new THREE.PointLight(0x7fd0ff, 0.9, 30);
        fl.position.set(cx, 5, cz);
        scene.add(fl);
      }
      addLamp(cx + 6, cz + 6, 0, 0);
      addLamp(cx - 6, cz - 6, 0, 0);
      stats.parks++;
    }

    const carColors = [0xc0392b, 0x2e86de, 0xe1e1e1, 0x2c3e50, 0xf1c40f, 0x27ae60, 0x8e44ad, 0x7f8c8d];

    for (let gi = -GRID; gi <= GRID; gi++) {
      for (let gj = -GRID; gj <= GRID; gj++) {
        const cx = gi * BLOCK, cz = gj * BLOCK;
        const slab = new THREE.Mesh(slabGeo, slabMat);
        slab.position.set(cx, 0.12, cz);
        scene.add(slab);
        const key = gi + ',' + gj;

        if (gi === 0 && gj === 0) {
          const plazaMat = new THREE.MeshLambertMaterial({ color: 0x2b2f3c });
          const plaza = new THREE.Mesh(new THREE.BoxGeometry(PLAZA, 0.1, PLAZA), plazaMat);
          plaza.position.set(cx, 0.27, cz);
          scene.add(plaza);
          const tw = 22, th = 158;
          const style = STYLES[2];
          const sideMat = new THREE.MeshLambertMaterial({ map: windowTexture(Math.round(tw / 3), Math.round(th / 3.4), style, rand) });
          const capMat = new THREE.MeshLambertMaterial({ color: 0x1c2a4a });
          const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), [sideMat, sideMat, capMat, capMat, sideMat, sideMat]);
          tower.position.set(cx, th / 2, cz);
          scene.add(tower);
          colliders.push({ minX: cx - tw / 2, maxX: cx + tw / 2, minZ: cz - tw / 2, maxZ: cz + tw / 2, h: th });
          const base = new THREE.Mesh(new THREE.BoxGeometry(tw + 12, 14, tw + 12), capMat);
          base.position.set(cx, 7, cz);
          scene.add(base);
          const crown = new THREE.Mesh(new THREE.CylinderGeometry(4, 7, 16, 6), new THREE.MeshBasicMaterial({ color: 0x7fd6ff }));
          crown.position.set(cx, th + 10, cz);
          crown.name = 'crown';
          scene.add(crown);
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.2, 26, 6), new THREE.MeshBasicMaterial({ color: 0xbfe9ff }));
          spire.position.set(cx, th + 30, cz);
          scene.add(spire);
          const cl = new THREE.PointLight(0x7fd6ff, 1.5, 140);
          cl.position.set(cx, th + 12, cz);
          scene.add(cl);
          for (const [ox, oz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
            const g = new THREE.Mesh(new THREE.BoxGeometry(9, 0.14, 9), grassMats[1]);
            g.position.set(cx + ox, 0.38, cz + oz);
            scene.add(g);
            addTree(cx + ox + (rand() - 0.5) * 4, cz + oz + (rand() - 0.5) * 4, 1.1);
            addTree(cx + ox - 3, cz + oz + 3, 0.9);
          }
          stats.buildings++;
        } else if (parkSet[key]) {
          addPark(cx, cz, (gi + gj) % 2 === 0);
        } else {
          const r = rand();
          const style = STYLES[Math.floor(rand() * STYLES.length)];
          if (r < 0.32) {
            const w = 30 + rand() * 8, d = 30 + rand() * 8;
            const h = 48 + rand() * 84;
            addBuilding(cx, cz, w, d, h, style, true);
          } else if (r < 0.74) {
            const alongX = rand() < 0.5;
            const h1 = 26 + rand() * 64, h2 = 26 + rand() * 64;
            const st2 = STYLES[Math.floor(rand() * STYLES.length)];
            if (alongX) {
              addBuilding(cx - 11.5, cz, 19, 40 + rand() * 4, h1, style, true);
              addBuilding(cx + 11.5, cz, 19, 40 + rand() * 4, h2, st2, true);
            } else {
              addBuilding(cx, cz - 11.5, 40 + rand() * 4, 19, h1, style, true);
              addBuilding(cx, cz + 11.5, 40 + rand() * 4, 19, h2, st2, true);
            }
          } else {
            for (const [ox, oz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
              const h = 20 + rand() * 40;
              addBuilding(cx + ox, cz + oz, 18.5, 18.5, h, STYLES[Math.floor(rand() * STYLES.length)], h > 28);
            }
          }
        }

        for (const [ox, oz] of [[-24, -24], [24, -24], [-24, 24], [24, 24]]) {
          if (gi === 0 && gj === 0) continue;
          addTree(cx + ox, cz + oz, 0.8 + rand() * 0.3);
        }
        for (const s of [-1, 1]) {
          addLamp(cx + s * 27.5, cz + 12, -s, 0);
          addLamp(cx + s * 27.5, cz - 12, -s, 0);
          addLamp(cx + 12, cz + s * 27.5, 0, -s);
          addLamp(cx - 12, cz + s * 27.5, 0, -s);
        }
      }
    }

    for (const c of roadLines) {
      for (let t = -roadLen / 2 + 18; t < roadLen / 2 - 10; t += 28) {
        if (rand() < 0.55) {
          const side = rand() < 0.5 ? 1 : -1;
          const lane = side * (ROAD / 2 - 2.4);
          addCar(c + lane, t + rand() * 6, true, carColors[Math.floor(rand() * carColors.length)]);
          addCar(t + rand() * 6, c + lane, false, carColors[Math.floor(rand() * carColors.length)]);
        }
      }
    }

    function makeInstances(geo, mat, list, fill) {
      const inst = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const p = new THREE.Vector3();
      const s = new THREE.Vector3();
      for (let i = 0; i < list.length; i++) {
        fill(list[i], p, q, s);
        m.compose(p, q, s);
        inst.setMatrixAt(i, m);
      }
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
      return inst;
    }
    stats.trees = trees.length;
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x4a3423 });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x2f7a45 });
    makeInstances(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 6), trunkMat, trees, function (t, p, q, s) {
      p.set(t.x, 1.6 + 0.34, t.z); s.set(t.s, t.s, t.s); q.identity();
    });
    makeInstances(new THREE.IcosahedronGeometry(2.5, 0), leafMat, trees, function (t, p, q, s) {
      p.set(t.x, 4.7 * t.s, t.z);
      s.set(t.s * (0.95 + (t.tone * 0.25)), t.s * (1.0 + (1 - t.tone) * 0.35), t.s * (0.95 + (t.tone * 0.25)));
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.tone * 6.28);
    });
    makeInstances(new THREE.IcosahedronGeometry(1.9, 0), new THREE.MeshLambertMaterial({ color: 0x3a9055 }), trees, function (t, p, q, s) {
      p.set(t.x + 0.9 * t.s, 3.9 * t.s, t.z - 0.6 * t.s);
      s.set(t.s, t.s, t.s);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.tone * 3.14);
    });

    stats.lamps = lamps.length;
    makeInstances(new THREE.CylinderGeometry(0.11, 0.16, 7.4, 6), new THREE.MeshLambertMaterial({ color: 0x2c3140 }), lamps, function (l, p, q, s) {
      p.set(l.x, 3.7 + 0.3, l.z); s.set(1, 1, 1); q.identity();
    });
    makeInstances(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), lamps, function (l, p, q, s) {
      p.set(l.x + (l.tx || 0) * 1.1, 7.35, l.z + (l.tz || 0) * 1.1); s.set(1, 1, 1); q.identity();
    });

    makeInstances(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x343a4c }), acs, function (a, p, q, s) {
      p.set(a.x, a.y, a.z); s.set(a.sx, a.sy, a.sz); q.identity();
    });
    makeInstances(new THREE.CylinderGeometry(0.1, 0.14, 1, 5), new THREE.MeshLambertMaterial({ color: 0x3c4256 }), ants, function (a, p, q, s) {
      p.set(a.x, a.y, a.z); s.set(1, a.hh, 1); q.identity();
    });

    makeInstances(new THREE.BoxGeometry(2.4, 0.2, 0.75), new THREE.MeshLambertMaterial({ color: 0x6b4a2f }), benches, function (b, p, q, s) {
      p.set(b.x, 0.85, b.z); s.set(1, 1, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
    });
    makeInstances(new THREE.BoxGeometry(2.4, 0.6, 0.14), new THREE.MeshLambertMaterial({ color: 0x5a3d26 }), benches, function (b, p, q, s) {
      p.set(b.x - Math.sin(b.rot) * 0.4, 1.15, b.z - Math.cos(b.rot) * 0.4); s.set(1, 1, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
    });

    const col = new THREE.Color();
    /* cornice bands and lit doorways as instanced meshes (fewer draw calls) */
    const bandInst = makeInstances(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), bands, function (b, p, q, sc) {
      p.set(b.x, b.y, b.z); sc.set(b.sx, b.sy, b.sz); q.identity();
    });
    for (let i = 0; i < bands.length; i++) { col.setHex(bands[i].color); bandInst.setColorAt(i, col); }
    if (bandInst.instanceColor) bandInst.instanceColor.needsUpdate = true;
    const doorInst = makeInstances(new THREE.BoxGeometry(4.2, 3.0, 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff }), doors, function (d, p, q, sc) {
      p.set(d.x, d.y, d.z); sc.set(1, 1, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), d.rot);
    });
    for (let i = 0; i < doors.length; i++) { col.setHex(i % 3 === 0 ? 0xfff1c8 : 0xffe2a8); doorInst.setColorAt(i, col); }
    if (doorInst.instanceColor) doorInst.instanceColor.needsUpdate = true;

    stats.cars = cars.length;
    const carMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const carBody = makeInstances(new THREE.BoxGeometry(4.3, 1.0, 1.9), carMat, cars, function (c, p, q, s) {
      p.set(c.x, 0.85, c.z); s.set(1, 1, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.rot);
    });
    for (let i = 0; i < cars.length; i++) { col.setHex(cars[i].color); carBody.setColorAt(i, col); }
    if (carBody.instanceColor) carBody.instanceColor.needsUpdate = true;
    makeInstances(new THREE.BoxGeometry(2.3, 0.75, 1.7), new THREE.MeshLambertMaterial({ color: 0x161a26 }), cars, function (c, p, q, s) {
      p.set(c.x, 1.65, c.z); s.set(1, 1, 1); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), c.rot);
    });

    {
      const n = 150;
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mat = new THREE.MeshLambertMaterial({ color: 0x121a34 });
      const inst = new THREE.InstancedMesh(geo, mat, n);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + rand() * 0.05;
        const rad = 360 + rand() * 190;
        const h = 40 + rand() * 170;
        const w = 26 + rand() * 30;
        p.set(Math.cos(ang) * rad, h / 2, Math.sin(ang) * rad);
        s.set(w, h, w);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
        m.compose(p, q, s);
        inst.setMatrixAt(i, m);
      }
      inst.instanceMatrix.needsUpdate = true;
      scene.add(inst);
    }

    return {
      colliders: colliders,
      stats: stats,
      crown: scene.getObjectByName('crown'),
      center: new THREE.Vector3(0, 0, 0),
      radius: GRID * BLOCK + HALF
    };
  }

  return { build: build };
})();
