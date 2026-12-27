// Input: keyboard, mouse and touch for the 2D game.

export function createInput(canvas) {
  const keys = new Set();

  const state = {
    move: 0, // -1 .. 1 horizontal
    vert: 0, // -1 .. 1, +1 is up
    jump: false,
    web: false,
    suitNext: false,
    isTouch: false,
  };

  let mouseWeb = false;
  let touchWeb = false;
  let stickX = 0;
  let stickY = 0;
  let stickActive = false;

  state.isTouch = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;

  // ---------- keyboard ----------
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space') {
      state.jump = true;
      e.preventDefault();
    }
    if (e.code === 'KeyT') state.suitNext = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // ---------- mouse: hold left button to swing ----------
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouseWeb = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseWeb = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // ---------- touch ----------
  function setupTouch() {
    const stickBase = document.getElementById('stickBase');
    const knob = document.getElementById('stickKnob');
    const btnWeb = document.getElementById('btnWeb');
    const btnJump = document.getElementById('btnJump');
    const btnSuit = document.getElementById('btnSuit');

    let stickId = null;
    let ox = 0;
    let oy = 0;

    stickBase.addEventListener('pointerdown', (e) => {
      stickId = e.pointerId;
      ox = e.clientX;
      oy = e.clientY;
      stickActive = true;
      stickBase.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    stickBase.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickId) return;
      let dx = e.clientX - ox;
      let dy = e.clientY - oy;
      const max = 48;
      const len = Math.hypot(dx, dy);
      if (len > max) {
        dx *= max / len;
        dy *= max / len;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      stickX = dx / max;
      stickY = -dy / max;
      e.preventDefault();
    });
    const endStick = (e) => {
      if (e.pointerId !== stickId) return;
      stickId = null;
      stickActive = false;
      stickX = 0;
      stickY = 0;
      knob.style.transform = 'translate(0px, 0px)';
    };
    stickBase.addEventListener('pointerup', endStick);
    stickBase.addEventListener('pointercancel', endStick);

    btnWeb.addEventListener('pointerdown', (e) => {
      touchWeb = true;
      btnWeb.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    const endWeb = () => { touchWeb = false; };
    btnWeb.addEventListener('pointerup', endWeb);
    btnWeb.addEventListener('pointercancel', endWeb);

    btnJump.addEventListener('pointerdown', (e) => {
      state.jump = true;
      e.preventDefault();
    });

    btnSuit.addEventListener('pointerdown', (e) => {
      state.suitNext = true;
      e.preventDefault();
    });
  }

  if (state.isTouch) setupTouch();

  function refresh() {
    if (stickActive) {
      state.move = stickX;
      state.vert = stickY;
    } else {
      const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
      const left = keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0;
      state.move = right - left;
      const up = keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0;
      const down = keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
      state.vert = up - down;
    }
    state.web = mouseWeb || touchWeb || keys.has('ShiftLeft') || keys.has('KeyJ');
  }

  return { state, refresh };
}
