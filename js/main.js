/* Entry point: renderer, camera, input, loop. */
(function () {
  const canvas = document.getElementById('game');

  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.15, 900);

  UI.init();

  const city = City.build(scene);
  Player.init(scene, city);
  Villains.init(scene);

  const cam = {
    yaw: 0, pitch: 0.28, dist: 8.2,
    dirX: 0, dirY: -1, dirZ: 0,
    anchorDirX: 0, anchorDirY: 0.3, anchorDirZ: -1
  };
  const camTarget = new THREE.Vector3(Player.pos.x, Player.pos.y + 1.35, Player.pos.z);

  function updateCamera(dt) {
    const tx = Player.pos.x, ty = Player.pos.y + 1.35, tz = Player.pos.z;
    const k = Math.min(1, dt * 14);
    camTarget.x += (tx - camTarget.x) * k;
    camTarget.y += (ty - camTarget.y) * k;
    camTarget.z += (tz - camTarget.z) * k;

    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    let dist = cam.dist;
    function blockedAt(d) {
      const px = camTarget.x + Math.sin(cam.yaw) * cp * d;
      const py = camTarget.y + sp * d;
      const pz = camTarget.z + Math.cos(cam.yaw) * cp * d;
      if (py < 0.5) return true;
      for (const b of city.buildings) {
        if (Math.abs(px - b.cx) > 30 || Math.abs(pz - b.cz) > 30) continue;
        if (px > b.minX - 0.4 && px < b.maxX + 0.4 && pz > b.minZ - 0.4 && pz < b.maxZ + 0.4 && py < b.h + 0.4) return true;
      }
      return false;
    }
    if (blockedAt(dist)) {
      for (let d = dist - 0.6; d > 1.8; d -= 0.6) {
        if (!blockedAt(d)) { dist = d; break; }
        dist = 1.8;
      }
    }

    const cx = camTarget.x + Math.sin(cam.yaw) * cp * dist;
    const cy = Math.max(0.55, camTarget.y + sp * dist);
    const cz = camTarget.z + Math.cos(cam.yaw) * cp * dist;
    camera.position.set(cx, cy, cz);
    camera.lookAt(camTarget.x, camTarget.y, camTarget.z);

    let lx = camTarget.x - cx, ly = camTarget.y - cy, lz = camTarget.z - cz;
    const ll = Math.hypot(lx, ly, lz) || 1;
    cam.dirX = lx / ll; cam.dirY = ly / ll; cam.dirZ = lz / ll;

    const ax = -Math.sin(cam.yaw), az = -Math.cos(cam.yaw);
    const ay = Math.max(0.24, 0.30 + (1 - sp) * 0.25);
    const al = Math.hypot(ax, ay, az) || 1;
    cam.anchorDirX = ax / al; cam.anchorDirY = ay / al; cam.anchorDirZ = az / al;
  }

  const keys = {};
  const once = { jump: false, punch: false, ball: false, zip: false, sling: false, nextSuit: false, prevSuit: false };
  let mouse1 = false, mouse2 = false;
  let locked = false, playing = false;

  window.addEventListener('keydown', function (e) {
    if (e.repeat) { if (['Space', 'KeyF', 'KeyQ', 'KeyE', 'KeyR', 'KeyT', 'KeyY'].indexOf(e.code) >= 0) e.preventDefault(); return; }
    keys[e.code] = true;
    if (e.code === 'Space') { once.jump = true; e.preventDefault(); }
    if (e.code === 'KeyF') once.punch = true;
    if (e.code === 'KeyQ') once.ball = true;
    if (e.code === 'KeyE') once.zip = true;
    if (e.code === 'KeyR') once.sling = true;
    if (e.code === 'KeyT') once.nextSuit = true;
    if (e.code === 'KeyY') once.prevSuit = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; mouse1 = false; mouse2 = false; });

  canvas.addEventListener('mousedown', function (e) {
    if (!playing) return;
    if (!locked) { requestLock(); return; }
    if (e.button === 0) mouse1 = true;
    if (e.button === 2) mouse2 = true;
  });
  window.addEventListener('mouseup', function (e) {
    if (e.button === 0) mouse1 = false;
    if (e.button === 2) mouse2 = false;
  });
  window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('mousemove', function (e) {
    if (!locked || !playing) return;
    cam.yaw -= e.movementX * 0.0022;
    cam.pitch += e.movementY * 0.0022;
    cam.pitch = Math.max(-0.42, Math.min(1.12, cam.pitch));
  });
  window.addEventListener('wheel', function (e) {
    if (!playing) return;
    cam.dist = Math.max(4.5, Math.min(14, cam.dist + (e.deltaY > 0 ? 0.7 : -0.7)));
  }, { passive: true });

  function requestLock() {
    try { canvas.requestPointerLock(); } catch (err) { /* ignore */ }
  }
  document.addEventListener('pointerlockchange', function () {
    locked = (document.pointerLockElement === canvas);
    if (!locked && playing) UI.message('CLICK TO LOOK AROUND', 1200);
  });

  function web2Held() { return !!keys['ShiftLeft'] || !!keys['ShiftRight'] || mouse2; }
  function web1Held() { return mouse1; }

  const playBtn = document.getElementById('playBtn');
  playBtn.addEventListener('click', function () {
    Sound.init(); Sound.resume();
    UI.hideStart();
    UI.showHUD();
    playing = true;
    UI.message('SWING THROUGH THE CITY', 2200);
    UI.suitToast(SuitLib.SUITS[Player.suitIdx].name);
    requestLock();
  });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let last = performance.now();
  let fpsAcc = 0, fpsCount = 0, fps = 60;
  let anchorValid = false;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt <= 0) dt = 0.016;

    fpsAcc += dt; fpsCount++;
    if (fpsAcc >= 0.5) { fps = fpsCount / fpsAcc; fpsAcc = 0; fpsCount = 0; }

    updateCamera(dt);

    if (playing) {
      const inp = {
        moveX: (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0),
        moveZ: (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0),
        jump: !!keys['Space'],
        jumpPressed: once.jump,
        web1: web1Held(),
        web2: web2Held(),
        punch: once.punch,
        ball: once.ball,
        zip: once.zip,
        sling: once.sling,
        nextSuit: once.nextSuit,
        prevSuit: once.prevSuit
      };
      once.jump = false; once.punch = false; once.ball = false; once.zip = false; once.sling = false;
      once.nextSuit = false; once.prevSuit = false;

      const camForPlayer = {
        yaw: cam.yaw, pitch: cam.pitch,
        dirX: cam.dirX, dirY: cam.dirY, dirZ: cam.dirZ,
        ax: cam.anchorDirX, ay: cam.anchorDirY, az: cam.anchorDirZ
      };

      Player.update(dt, inp, camForPlayer);
      Villains.update(dt, Player.pos, Player.vel);

      updateCamera(dt);

      if (!Player.ropes[0] || !Player.ropes[1]) {
        const anchor = City.findAnchor(Player.pos, cam.anchorDirX, cam.anchorDirY, cam.anchorDirZ, 54);
        anchorValid = !!anchor;
      } else anchorValid = false;
      UI.setCrosshair(anchorValid);
      UI.update(dt);
    }

    renderer.render(scene, camera);
  }

  updateCamera(1);
  requestAnimationFrame(frame);

  window.__game = { renderer, scene, camera, cam, city, Player, Villains, getFps: function () { return fps; } };
})();
