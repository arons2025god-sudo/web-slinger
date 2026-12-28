/* City viewer: fly around with WASD and drag the mouse to look. */
(function () {
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.3, 1400);
  camera.rotation.order = 'YXZ';

  const city = City.build(scene);

  const view = {
    yaw: 0,
    pitch: -0.16,
    pos: new THREE.Vector3(0, 78, 250),
    speed: 32,
    dragging: false,
    lx: 0, ly: 0
  };
  camera.position.copy(view.pos);
  camera.rotation.y = view.yaw;
  camera.rotation.x = view.pitch;

  const keys = {};
  window.addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (['Space', 'KeyE', 'KeyQ'].indexOf(e.code) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  window.addEventListener('blur', function () { for (const k in keys) keys[k] = false; view.dragging = false; canvas.classList.remove('dragging'); });

  canvas.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    view.dragging = true;
    view.lx = e.clientX; view.ly = e.clientY;
    canvas.classList.add('dragging');
  });
  window.addEventListener('mouseup', function () {
    view.dragging = false;
    canvas.classList.remove('dragging');
  });
  window.addEventListener('mousemove', function (e) {
    if (!view.dragging) return;
    const dx = e.clientX - view.lx, dy = e.clientY - view.ly;
    view.lx = e.clientX; view.ly = e.clientY;
    view.yaw -= dx * 0.0032;
    view.pitch -= dy * 0.0032;
    view.pitch = Math.max(-1.45, Math.min(1.1, view.pitch));
  });
  window.addEventListener('wheel', function (e) {
    view.speed = Math.max(8, Math.min(160, view.speed + (e.deltaY > 0 ? -6 : 6)));
  }, { passive: true });

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const move = new THREE.Vector3();

  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.06) dt = 0.06;

    camera.rotation.y = view.yaw;
    camera.rotation.x = view.pitch;

    camera.getWorldDirection(fwd);
    right.crossVectors(fwd, up).normalize();

    move.set(0, 0, 0);
    if (keys['KeyW']) move.add(fwd);
    if (keys['KeyS']) move.sub(fwd);
    if (keys['KeyD']) move.add(right);
    if (keys['KeyA']) move.sub(right);
    if (keys['KeyE'] || keys['Space']) move.y += 1;
    if (keys['KeyQ']) move.y -= 1;

    if (move.lengthSq() > 0.0001) {
      move.normalize();
      const sp = view.speed * ((keys['ShiftLeft'] || keys['ShiftRight']) ? 2.6 : 1);
      view.pos.addScaledVector(move, sp * dt);
      view.pos.y = Math.max(0.8, Math.min(320, view.pos.y));
    }
    camera.position.copy(view.pos);

    if (city.crown) city.crown.rotation.y += dt * 0.5;

    renderer.render(scene, camera);
  }

  document.getElementById('loading').classList.add('done');
  requestAnimationFrame(frame);

  window.__city = { scene, camera, city, view, renderer };
})();
