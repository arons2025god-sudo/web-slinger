/* Procedural night city: buildings with lit windows, roofs, moon, stars, fog. */
const City = (function () {
  const buildings = [];
  const styles = [
    { wall: '#141c33', lit: ['#ffe38a', '#ffd166', '#9fe0ff'], dark: '#0c1222' },
    { wall: '#1d1830', lit: ['#ff9ed2', '#ffd38a', '#bfe9ff'], dark: '#120e22' },
    { wall: '#0f2230', lit: ['#9ff0e0', '#ffe38a', '#dfe9ff'], dark: '#08141d' },
    { wall: '#261a20', lit: ['#ffb36b', '#ff8a8a', '#ffe9c0'], dark: '#160e13' },
    { wall: '#181a22', lit: ['#a8c8ff', '#ffe38a', '#c6ffd8'], dark: '#0c0e14' }
  ];

  function makeFacadeTexture(gridX, gridY, style, seed) {
    const c = document.createElement('canvas');
    const cw = 8, ch = 8;
    c.width = gridX * cw; c.height = gridY * ch;
    const x = c.getContext('2d');
    x.fillStyle = style.wall; x.fillRect(0, 0, c.width, c.height);
    let s = seed || 1;
    function rnd() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (let i = 0; i < gridX; i++) {
      for (let j = 0; j < gridY; j++) {
        const on = rnd() < 0.42;
        const col = on ? style.lit[Math.floor(rnd() * style.lit.length)] : style.dark;
        x.fillStyle = col;
        x.fillRect(i * cw + 1, j * ch + 1, cw - 2, ch - 2);
        if (on && rnd() < 0.25) {
          x.fillStyle = 'rgba(0,0,0,.35)';
          x.fillRect(i * cw + 1, j * ch + 1, cw - 2, 2);
        }
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    return t;
  }

  function build(scene) {
    scene.background = new THREE.Color(0x050711);
    scene.fog = new THREE.Fog(0x070a18, 90, 430);

    const hemi = new THREE.HemisphereLight(0x36457f, 0x0a0a12, 0.85);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight(0xbfd0ff, 0.55);
    dir.position.set(-60, 120, 40);
    scene.add(dir);
    const moonLight = new THREE.PointLight(0x9fb6ff, 0.35, 260);
    moonLight.position.set(0, 140, -120);
    scene.add(moonLight);

    const groundGeo = new THREE.PlaneGeometry(1200, 1200);
    const groundMat = new THREE.MeshLambertMaterial({ color: 0x0a0d18 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const roadMat = new THREE.MeshBasicMaterial({ color: 0x111726 });
    const roadGroup = new THREE.Group();
    const CELL = 46, BLOCKS = 5;
    for (let i = -BLOCKS; i <= BLOCKS; i++) {
      const a = new THREE.Mesh(new THREE.PlaneGeometry(14, 620), roadMat);
      a.rotation.x = -Math.PI / 2;
      a.position.set(i * CELL, 0.02, 0);
      roadGroup.add(a);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(620, 14), roadMat);
      b.rotation.x = -Math.PI / 2;
      b.position.set(0, 0.021, i * CELL);
      roadGroup.add(b);
    }
    scene.add(roadGroup);

    const moon = new THREE.Mesh(new THREE.SphereGeometry(16, 20, 16), new THREE.MeshBasicMaterial({ color: 0xf2f4ff }));
    moon.position.set(-120, 150, -260);
    scene.add(moon);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(34, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8fa4ff, transparent: true, opacity: 0.12 }));
    halo.position.copy(moon.position);
    scene.add(halo);

    {
      const n = 420;
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.random() * Math.PI * 0.42;
        const r = 520;
        pos[i * 3] = Math.cos(th) * Math.sin(ph) * r;
        pos[i * 3 + 1] = Math.cos(ph) * r * 0.75 + 30;
        pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * r;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe0ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85 }));
      scene.add(stars);
    }

    const roofMat = new THREE.MeshLambertMaterial({ color: 0x1a1c26 });
    const roofMat2 = new THREE.MeshLambertMaterial({ color: 0x22202c });
    const acMat = new THREE.MeshLambertMaterial({ color: 0x2c2f3c });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

    let seed = Math.floor(Math.random() * 99999) + 3;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

    for (let gi = -BLOCKS; gi <= BLOCKS; gi++) {
      for (let gj = -BLOCKS; gj <= BLOCKS; gj++) {
        const cx = gi * CELL, cz = gj * CELL;
        const center = (gi === 0 && gj === 0);
        const split = !center && rnd() < 0.35;
        const lots = [];
        if (center) {
          lots.push({ ox: 0, oz: 0, w: 0, d: 0 });
        } else if (split) {
          if (rnd() < 0.5) {
            lots.push({ ox: -9, oz: 0, w: 16, d: 26 });
            lots.push({ ox: 9, oz: 0, w: 16, d: 26 });
          } else {
            lots.push({ ox: 0, oz: -9, w: 26, d: 16 });
            lots.push({ ox: 0, oz: 9, w: 26, d: 16 });
          }
        } else {
          const w = 22 + Math.floor(rnd() * 10);
          lots.push({ ox: (rnd() - 0.5) * 4, oz: (rnd() - 0.5) * 4, w: w, d: w + Math.floor(rnd() * 4 - 2) });
        }
        for (const lot of lots) {
          if (lot.w === 0) continue;
          const bx = cx + lot.ox, bz = cz + lot.oz;
          const h = 22 + Math.floor(rnd() * 68);
          const distCenter = Math.hypot(gi, gj);
          const hh = distCenter < 1.5 ? Math.min(h, 40) : h;
          const st = styles[Math.floor(rnd() * styles.length)];
          const gx = Math.max(3, Math.round(lot.w / 3.2));
          const gy = Math.max(4, Math.round(hh / 3.2));
          const sideMat = new THREE.MeshLambertMaterial({ map: makeFacadeTexture(gx, gy, st, Math.floor(rnd() * 99999) + 7) });
          const roof = rnd() < 0.5 ? roofMat : roofMat2;
          const cube = new THREE.Mesh(new THREE.BoxGeometry(lot.w, hh, lot.d), [sideMat, sideMat, roof, roof, sideMat, sideMat]);
          cube.position.set(bx, hh / 2, bz);
          scene.add(cube);

          if (hh > 34 && rnd() < 0.75) {
            const kind = rnd();
            if (kind < 0.45) {
              const ac = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 3), acMat);
              ac.position.set(bx + (rnd() - 0.5) * (lot.w - 8), hh + 1.1, bz + (rnd() - 0.5) * (lot.d - 8));
              scene.add(ac);
            } else if (kind < 0.8) {
              const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 4.2, 10), acMat);
              tank.position.set(bx + (rnd() - 0.5) * (lot.w - 9), hh + 2.1, bz + (rnd() - 0.5) * (lot.d - 9));
              scene.add(tank);
            } else {
              const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 9, 5), acMat);
              ant.position.set(bx + (rnd() - 0.5) * (lot.w - 8), hh + 4.5, bz + (rnd() - 0.5) * (lot.d - 8));
              scene.add(ant);
              const tip = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), redMat);
              tip.position.set(ant.position.x, hh + 9.1, ant.position.z);
              scene.add(tip);
            }
          }

          buildings.push({
            minX: bx - lot.w / 2, maxX: bx + lot.w / 2,
            minZ: bz - lot.d / 2, maxZ: bz + lot.d / 2,
            h: hh, cx: bx, cz: bz
          });
        }
      }
    }

    /* central landmark tower with glowing crown */
    {
      const h = 118, w = 20;
      const st = styles[2];
      const sm = new THREE.MeshLambertMaterial({ map: makeFacadeTexture(6, 30, st, 4242) });
      const roof = new THREE.MeshBasicMaterial({ color: 0x24407a });
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), [sm, sm, roof, roof, sm, sm]);
      tower.position.set(-CELL * 2, h / 2, -CELL * 2);
      scene.add(tower);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 12, 6), new THREE.MeshBasicMaterial({ color: 0x7fd6ff }));
      crown.position.set(-CELL * 2, h + 6, -CELL * 2);
      scene.add(crown);
      const crownLight = new THREE.PointLight(0x7fd6ff, 1.2, 90);
      crownLight.position.set(-CELL * 2, h + 10, -CELL * 2);
      scene.add(crownLight);
      buildings.push({ minX: -CELL * 2 - w / 2, maxX: -CELL * 2 + w / 2, minZ: -CELL * 2 - w / 2, maxZ: -CELL * 2 + w / 2, h: h, cx: -CELL * 2, cz: -CELL * 2 });
    }

    return { buildings, cell: CELL };
  }

  function findAnchor(origin, dirX, dirY, dirZ, maxDist) {
    let best = null, bestScore = -Infinity;
    const R = maxDist || 52;
    for (const b of buildings) {
      const dx = b.cx - origin.x, dz = b.cz - origin.z;
      const dCent = Math.hypot(dx, dz);
      if (dCent > R + 26) continue;
      let px, pz;
      if (dirY > 0.02 && b.h > origin.y + 3) {
        const t = (b.h - origin.y) / dirY;
        if (t < 4 || t > R + 30) continue;
        px = origin.x + dirX * t; pz = origin.z + dirZ * t;
      } else {
        const hdirLen = Math.hypot(dirX, dirZ) || 1;
        const ux = dirX / hdirLen, uz = dirZ / hdirLen;
        const along = dx * ux + dz * uz;
        if (along < 8 || along > R + 14) continue;
        px = origin.x + ux * along; pz = origin.z + uz * along;
      }
      if (px < b.minX - 1.5 || px > b.maxX + 1.5 || pz < b.minZ - 1.5 || pz > b.maxZ + 1.5) continue;
      const ax = Math.max(b.minX + 0.4, Math.min(b.maxX - 0.4, px));
      const az = Math.max(b.minZ + 0.4, Math.min(b.maxZ - 0.4, pz));
      const ay = b.h;
      const dist = Math.hypot(ax - origin.x, ay - origin.y, az - origin.z);
      if (dist < 4 || dist > R + 16) continue;
      const vx = ax - origin.x, vy = ay - origin.y, vz = az - origin.z;
      const vlen = Math.hypot(vx, vy, vz) || 1;
      const dot = (vx * dirX + vy * dirY + vz * dirZ) / vlen;
      if (dot < 0.25) continue;
      const score = dot * 2 - dist / R;
      if (score > bestScore) {
        bestScore = score;
        best = { x: ax, y: ay, z: az, building: b, dist: dist };
      }
    }
    return best;
  }

  return { build, findAnchor };
})();
