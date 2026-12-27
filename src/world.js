// 2D city: buildings with heights and web anchor points. Pure data, no DOM.

export function buildWorld(seed = 20261227) {
  const rand = mulberry32(seed);
  const buildings = [];
  const anchors = [];
  const WIDTH = 1400;
  const GROUND = 0;

  let x = 6;
  let index = 0;
  while (x < WIDTH - 20) {
    const w = 9 + rand() * 11;
    const h = 9 + Math.pow(rand(), 1.25) * 20;
    const b = {
      x1: x,
      x2: x + w,
      h,
      seed: 1000 + index,
      tone: Math.floor(rand() * 5),
      roof: rand() < 0.35 ? 1 : 0,
    };
    buildings.push(b);

    // top anchors: both corners and the roof center
    anchors.push({ x: b.x1, y: h, top: true }, { x: b.x2, y: h, top: true }, { x: (b.x1 + b.x2) / 2, y: h, top: true });
    // side anchors every ~10 m, so you can web the wall at any height
    for (let ay = 9; ay < h - 3; ay += 10) {
      anchors.push({ x: b.x1, y: ay }, { x: b.x2, y: ay });
    }

    const gap = 5 + rand() * 9;
    x += w + gap;
    index++;
  }

  // skyline silhouette layers for parallax (screens-worth of towers, repeated)
  const far = [];
  const r2 = mulberry32(seed + 99);
  let fx = 0;
  while (fx < 2600) {
    const w = 30 + r2() * 60;
    const h = 60 + r2() * 200;
    far.push({ x: fx, w, h });
    fx += w + r2() * 30;
  }

  return { buildings, anchors, far, width: WIDTH, ground: GROUND };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
