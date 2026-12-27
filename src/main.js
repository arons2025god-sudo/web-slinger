import { buildWorld } from './world.js?v=10';
import { Player } from './player.js?v=10';
import { SUITS } from './suits.js?v=10';
import { Renderer } from './render.js?v=10';
import { createInput } from './input.js?v=10';

import { FX } from './fx.js?v=10';
import { Sfx } from './audio.js?v=10';

const canvas = document.getElementById('game');
const world = buildWorld();
const renderer = new Renderer(canvas, world);
const input = createInput(canvas);
const fx = new FX();

let suitIndex = 0;
const player = new Player(world, SUITS[0]);

const cam = { x: player.x, y: player.y + 2 };

const startEl = document.getElementById('start');
const hudEl = document.getElementById('hud');
const touchEl = document.getElementById('touch');
const startBtn = document.getElementById('startBtn');
const cardEl = document.getElementById('suitCard');
const labelEl = document.getElementById('suitLabel');
const nameEl = document.getElementById('suitName');
const sagaEl = document.getElementById('suitSaga');
const webFill = document.getElementById('webFill');
const webLabel = document.getElementById('webLabel');
const speedEl = document.getElementById('hSpeed');
const heightEl = document.getElementById('hHeight');

let running = false;

if (input.state.isTouch) document.body.classList.add('touch');

renderer.resize();
window.addEventListener('resize', () => renderer.resize());

startBtn.addEventListener('click', () => {
  startEl.classList.add('hidden');
  hudEl.classList.remove('hidden');
  if (input.state.isTouch) {
    touchEl.classList.remove('hidden');
    // phones: go fullscreen and ask for landscape
    const el = document.documentElement;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
  }
  Sfx.unlock();
  running = true;
});

window.addEventListener('pointerdown', () => Sfx.unlock(), { passive: true });
window.addEventListener('keydown', () => Sfx.unlock());

function updateHud() {
  const s = player.suit;
  nameEl.textContent = s.name;
  sagaEl.textContent = s.saga;
  cardEl.style.setProperty('--accent', '#' + s.primary.toString(16).padStart(6, '0'));
  labelEl.textContent = 'SUIT ' + (suitIndex + 1) + '/' + SUITS.length;

  if (s.webType === 'organic') {
    webFill.style.width = '100%';
    webFill.classList.add('organic');
    webLabel.textContent = 'ORGANIC';
  } else {
    const pct = Math.round(player.webTank * 10) / 10;
    webFill.style.width = pct + '%';
    webFill.classList.remove('organic');
    webLabel.textContent = pct + '%';
  }
  speedEl.textContent = Math.hypot(player.vx, player.vy).toFixed(0);
  heightEl.textContent = Math.max(0, player.y).toFixed(0);
}

function onWebShot() {
  const rope = player.rope;
  if (!rope) return;
  const hx = player.x + player.facing * 0.3;
  const hy = player.y + 1.42;
  const dx = rope.x - hx;
  const dy = rope.y - hy;
  const len = Math.hypot(dx, dy) || 1;
  fx.burst(hx, hy, dx / len, dy / len, player.suit.webFx);
  Sfx.thwip(player.suit.sound);
}

let last = performance.now();
let hadRope = false;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;

  input.refresh();

  if (running) {
    if (input.state.suitNext) {
      input.state.suitNext = false;
      suitIndex = (suitIndex + 1) % SUITS.length;
      player.setSuit(SUITS[suitIndex]);
    }
    player.update(dt, input.state);
    if (player.rope && !hadRope) onWebShot();
    hadRope = !!player.rope;
    fx.update(dt);

    // camera follows with a little look ahead
    const s = renderer.scale();
    const viewW = renderer.W / s;
    const viewH = renderer.H / s;
    let tx = player.x + player.vx * 0.28;
    let ty = player.y + 3 + Math.max(-3, Math.min(6, player.vy * 0.18));
    // while swinging, frame the anchor too
    if (player.rope) ty = Math.max(player.y + 2.5, (player.y + 3 + player.rope.y) / 2);
    // zoom out a little in the air and more while swinging
    const zoomTarget = player.rope ? 0.82 : player.onGround ? 1 : 0.92;
    renderer.zoom += (zoomTarget - renderer.zoom) * (1 - Math.exp(-3 * dt));
    const minX = Math.min(viewW / 2, world.width / 2);
    const maxX = Math.max(world.width - viewW / 2, world.width / 2);
    tx = Math.max(minX, Math.min(maxX, tx));
    const minY = Math.max(0, viewH / 2 - 6);
    const maxY = Math.max(minY, 75);
    ty = Math.max(minY, Math.min(maxY, ty));
    const k = 1 - Math.exp(-6 * dt);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  renderer.draw(player, cam, dt, fx);
  if (running) updateHud();
}

requestAnimationFrame(frame);
