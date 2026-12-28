/* HUD / UI controller. */
const UI = (function () {
  const $ = function (id) { return document.getElementById(id); };
  let msgTimer = 0, toastTimer = 0, suitTimer = 0;
  let els = {};

  function init() {
    els = {
      hud: $('hud'), hpFill: $('hpFill'), hpText: $('hpText'), xpFill: $('xpFill'),
      levelNum: $('levelNum'), suitName: $('suitName'), suitIcon: $('suitIcon'),
      speed: $('speedNum'), alt: $('altNum'), state: $('stateNum'),
      crosshair: $('crosshair'), message: $('message'), suitToast: $('suitToast'),
      enemyBar: $('enemyBar'), enemyName: $('enemyName'), enemyFill: $('enemyFill'),
      ab: {}
    };
    document.querySelectorAll('.ab').forEach(function (el) { els.ab[el.getAttribute('data-ab')] = el; });
  }

  function showHUD() { els.hud.classList.remove('hidden'); }
  function hideStart() { $('start').classList.add('hidden'); }

  function message(text, ms) {
    els.message.textContent = text;
    els.message.classList.add('show');
    msgTimer = (ms || 1400) / 1000;
  }

  function suitToast(name) {
    els.suitToast.textContent = name;
    els.suitToast.classList.add('show');
    suitTimer = 1.6;
  }

  function unlockMessage(key) {
    const names = { ball: 'WEB BALL [Q]', zip: 'WEB ZIP [E]', sling: 'SLINGSHOT [R]', wings: 'WEB WINGS [HOLD SPACE]' };
    message('NEW ABILITY: ' + (names[key] || key), 1900);
  }

  function xpToast(amount) {
    const span = document.createElement('span');
    span.textContent = '+' + Math.round(amount) + ' XP';
    span.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;font-size:12px;font-weight:800;color:#7fe4ff;text-shadow:0 1px 3px #000;';
    document.body.appendChild(span);
    const vit = document.getElementById('vitals').getBoundingClientRect();
    let x = vit.left + 180 + (Math.random() - 0.5) * 60, y = vit.top - 8;
    const t0 = performance.now();
    function step(now) {
      const k = (now - t0) / 900;
      if (k >= 1) { span.remove(); return; }
      span.style.transform = 'translate(' + x + 'px,' + (y - k * 34) + 'px)';
      span.style.opacity = String(1 - k);
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function setEnemy(name, hp, maxHp, stunned) {
    els.enemyBar.classList.remove('hidden');
    els.enemyBar.classList.toggle('stunned', !!stunned);
    els.enemyName.textContent = name;
    els.enemyFill.style.width = Math.max(0, Math.min(100, (hp / maxHp) * 100)) + '%';
  }
  function hideEnemy() { els.enemyBar.classList.add('hidden'); }

  function setCrosshair(valid) {
    els.crosshair.classList.toggle('valid', !!valid);
  }

  function update(dt) {
    if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) els.message.classList.remove('show'); }
    if (suitTimer > 0) { suitTimer -= dt; if (suitTimer <= 0) els.suitToast.classList.remove('show'); }

    const P = Player;
    els.hpFill.style.width = Math.max(0, (P.hp / P.maxHp) * 100) + '%';
    els.hpText.textContent = Math.ceil(P.hp) + ' / ' + P.maxHp;
    els.xpFill.style.width = Math.max(0, Math.min(100, (P.xp / P.xpNext) * 100)) + '%';
    els.levelNum.textContent = P.level;
    const suit = SuitLib.SUITS[P.suitIdx];
    els.suitName.textContent = suit.name;
    els.suitIcon.textContent = suit.short.charAt(0);
    els.suitIcon.style.fontSize = suit.short.length > 4 ? '12px' : '22px';

    els.speed.textContent = Math.round(Math.hypot(P.vel.x, P.vel.z) * 3.6);
    els.alt.textContent = Math.round(P.pos.y);

    let st = 'IDLE';
    if (P.climbing) st = 'CLIMBING';
    else if (P.swinging || P.ropes[0] || P.ropes[1]) st = 'SWINGING';
    else if (P.gliding) st = 'GLIDING';
    else if (!P.onGround) st = 'AIRBORNE';
    else if (P.state.speed > 1) st = 'RUNNING';
    els.state.textContent = st;

    const ab = els.ab;
    ab.web.classList.toggle('active', !!P.ropes[0]);
    ab.web2.classList.toggle('active', !!P.ropes[1]);
    ab.punch.classList.toggle('cooling', P.punchCd > 0);

    function setAb(key, def) {
      const el = ab[key];
      if (!el) return;
      const unlocked = P.level >= def.lvl;
      el.classList.toggle('locked', !unlocked);
      const cd = el.querySelector('.abCd');
      const cdv = def.cd || 0;
      el.classList.toggle('cooling', cdv > 0);
      cd.style.height = Math.min(100, (cdv / def.max) * 100) + '%';
    }
    setAb('ball', P.ab.ball);
    setAb('zip', P.ab.zip);
    setAb('sling', P.ab.sling);
    const wingsEl = ab.wings;
    wingsEl.classList.toggle('locked', P.level < P.ab.wings.lvl);
    wingsEl.classList.toggle('active', P.gliding);
  }

  return { init, showHUD, hideStart, message, suitToast, unlockMessage, xpToast, setEnemy, hideEnemy, setCrosshair, update };
})();
