'use strict';
// ---------------------------------------------------------------------------
// Operation Highwater (Act II, mission 9): turn out the Kessel line's lights.
// Its searchlights, radar and the electric rail through Kessel Deep all run
// on power from the Velmar dam at the head of the Ash valley. Tinker is
// grounded, so you fly alone.
//   The Lattice. Radar SAM sites sweep a beam (drawn on the ground). Sit in
//     it and a lock builds: brackets close on your jet and a tone climbs.
//     When it goes solid the site fires a fast radar missile. Leave the beam,
//     kill the site, or flare / shoot down the missile. A Lattice control
//     radar makes every site near it lock faster.
//   Velmar station. Turbine halls at the foot of the penstock pipes, the
//     switchyard across the river, transformers that set each other off.
//   The dam fortress. The scroll stops under the crest. Two radar masts
//     sweep the screen and fire radar missiles in pairs; flak towers on the
//     abutments, casemates in the dam face. The blockhouse between the masts
//     is armored until both masts are down. Hurt it badly enough and the
//     spillway gates blow open.
// ---------------------------------------------------------------------------

const HW = {
  SAM1: 3350,                 // the first radar SAM, on its own
  BELT0: 3800, BELT1: 6200,   // the Lattice: the radar SAM belt
  PLANT0: 7000, PLANT1: 9300, // Velmar power station, below the dam
  PEN0: 8560,                 // the penstock pipes start at the turbine halls...
  DAM: 10900,                 // ...and run up to the dam crest
  GEN_END: 14600,
};
HW.BOSS = HW.DAM - 610;       // the scroll eases to a stop with the crest at about y 270

const HW_STOPS = [
  [-1e9, [80, 90, 58]],
  [HW.SAM1, [76, 86, 56]],
  [HW.BELT1, [72, 80, 54]],
  [HW.PLANT0, [78, 78, 58]],
  [HW.DAM - 500, [84, 80, 62]],
  [1e9, [84, 80, 62]],
];
const HW_TREES = [['#1f2b1a', '#33432a'], ['#24321d', '#3b4d2c'], ['#2a3420', '#40502f'], ['#203020', '#36472f']];
const HW_ROOFS = [['#7a4a33', '#5e3726'], ['#5c5d55', '#45463f'], ['#6b5a44', '#514333']];

// ---------------------------------------------------------------------------
function generateHighwater(seed) {
  const R = makeRng(seed ^ 0x2f8c1d33);
  const m = { seed, stops: HW_STOPS, paint: paintHighwater };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU, D = HW.DAM;

  // the valley floor: wide at the mouth, a gorge at the dam, then the reservoir
  const hwBase = d => d < D
    ? lerp(lerp(lerp(440, 330, smooth(2400, 4200, d)), 300, smooth(4600, 8000, d)), 272, smooth(D - 1600, D - 400, d))
    : 272 + 220 * smooth(D, D + 600, d);
  const tame = d => 1 - smooth(D - 1500, D - 500, d);
  m.cx = d => 300 + 40 * Math.sin(d * 0.0006 + p0) * tame(d);
  m.floorL = d => m.cx(d) - hwBase(d) - 26 * Math.sin(d * 0.0021 + p1) * tame(d);
  m.floorR = d => m.cx(d) + hwBase(d) + 26 * Math.sin(d * 0.0017 + p2) * tame(d);

  // the Ash river: meanders at the mouth, settles toward the dam's outlet
  const amp = d => lerp(lerp(80, 34, smooth(6400, 8000, d)), 0, smooth(D - 900, D - 300, d));
  m.riverX = d => m.cx(d) + amp(d) * Math.sin(d * 0.0011 + p2);
  m.riverW = d => lerp(32 + 5 * Math.sin(d * 0.004 + p1), 40, smooth(D - 400, D - 160, d));
  // the stilling basin at the dam's foot: walled, an end sill, then wing walls narrowing into the river
  m.basin = { d0: D - 176, d1: D - 92, sill: D - 182, out: D - 222, hw: 86, wall: 12 };
  m.basinIn = d => {   // the water's centre and half-width, through the outlet
    const B = m.basin;
    if (d >= B.sill) return [300, B.hw];
    const u = clamp((d - B.out) / (B.sill - B.out), 0, 1);
    return [lerp(m.riverX(d), 300, u), lerp(m.riverW(d), B.hw, u)];
  };

  // the switchyard on the east bank, clear of the river
  let yx0 = 0;
  for (let d = 7600; d <= 8200; d += 25) yx0 = Math.max(yx0, m.riverX(d) + m.riverW(d) + 26);
  m.yard = { x0: Math.round(yx0), x1: Math.round(Math.min(m.floorR(7900) - 24, yx0 + 216)), d0: 7650, d1: 8150 };

  // one road up the east bank, ending at the switchyard gate
  m.roadX = d => Math.min(m.riverX(d) + m.riverW(d) + 92 + 26 * Math.sin(d * 0.002 + p0), m.floorR(d) - 54);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = m.yard.d0 + 10;
  m.onRoad = (x, d, r) => d > m.road0 - 20 && d < m.road1 + 20 && Math.abs(x - m.roadX(d)) < 15 + r;
  m.onWater = (x, d) =>
    (d < D - 88 && Math.abs(x - m.riverX(d)) < m.riverW(d)) ||
    (d > m.basin.out && d < m.basin.d1 && Math.abs(x - m.basinIn(d)[0]) < m.basinIn(d)[1]) ||
    (d > D + 16 && x > m.floorL(d) && x < m.floorR(d));

  // the penstock pipes down the west side, the turbine halls at their foot
  m.penX = d => Math.max(m.floorL(d), -10) + 54;
  m.halls = [[92, HW.PEN0 - 60], [178, HW.PEN0 - 230]];

  // the power line south from the station, along the west side of the valley
  m.pylonX = d => clamp(m.floorL(d) + 30, 22, 120);
  m.pylons = [];
  for (let d = HW.PEN0 - 340; d > 300; d -= 150) m.pylons.push(d);

  const nearPipes = (x, d, r) => d > HW.PEN0 - 40 && d < D && x < m.penX(d) + 28 + r;
  m.reserved = (x, d, r) =>
    x < m.floorL(d) + r + 10 || x > m.floorR(d) - r - 10 || nearPipes(x, d, r) ||
    (d > D - 236 && d < D + 70) || m.pylons.some(pd => Math.abs(pd - d) < 14 + r && Math.abs(x - m.pylonX(pd)) < 14 + r);

  // villages along the road at the valley mouth
  m.houses = [];
  for (let d = 150; d < 1500; d += R.range(30, 60)) {
    for (const s of [-1, 1]) {
      if (!R.chance(0.6)) continue;
      const x = m.roadX(d) + s * R.range(26, 48), w = R.range(14, 24), h = R.range(12, 18);
      if (Math.abs(x - m.riverX(d)) < m.riverW(d) + 18 || x > m.floorR(d) - 20) continue;
      m.houses.push({ x, d, w, h, a: Math.atan(m.roadDX(d)) + R.range(-0.08, 0.08), roof: R.pick(HW_ROOFS), ruin: R.chance(0.12) });
    }
  }

  // trees: stands on the floor, thicker toward the valley walls
  m.trees = [];
  const blocked = (x, d, r) =>
    m.onWater(x, d) || Math.abs(x - m.riverX(d)) < m.riverW(d) + 8 + r || m.onRoad(x, d, r + 6) || m.reserved(x, d, r - 6) ||
    (d > m.yard.d0 - 30 && d < m.yard.d1 + 30 && x > m.yard.x0 - 20) ||
    m.halls.some(([hx, hd]) => Math.abs(x - hx) < 60 && Math.abs(d - hd) < 44) ||
    m.houses.some(h => dist2(h.x, h.d, x, d) < (16 + r) ** 2);
  for (let d = 0; d < HW.GEN_END; d += R.range(14, 30)) {
    if (d > D - 240 && d < D + 40) continue;
    const edge = R.chance(0.5) ? m.floorL(d) + R.range(14, 70) : m.floorR(d) - R.range(14, 70);
    const cx = R.chance(0.65) ? edge : R.range(0, W), rad = R.range(12, 40);
    for (let i = 0, n = Math.round(rad * 0.25); i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3.5, 6.5);
      if (!blocked(x, dd, r)) m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
    }
  }
  // scree and boulders on the walls
  m.rocks = [];
  for (let d = 0; d < HW.GEN_END; d += R.range(20, 46)) {
    for (const s of [-1, 1]) {
      const e = s < 0 ? m.floorL(d) : m.floorR(d), x = e + s * R.range(6, 120);
      if (x > -40 && x < W + 40) m.rocks.push({ x, d: d + R.range(-10, 10), r: R.range(2, 6) });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.rocks.sort((a, b) => a.d - b.d);
  return m;
}

// ---------------------------------------------------------------------------
function paintHighwater(g, c) {
  const { m, d0, d1, near, X0, X1 } = c, D = HW.DAM;
  g.lineJoin = 'round';
  const a = d0 - 40, b = d1 + 40;
  const line = (fx, lo, hi, step = 10) => northLine(fx, lo, hi, d0, d1, step);

  // fields and houses at the valley mouth
  if (d0 < 1600) {
    const r = makeRng(hashSeed(m.seed, c.k, 23));
    for (let i = 0; i < 4; i++) {
      const d = r.range(d0, d1), x = r.range(X0, X1), w = r.range(60, 120), h = r.range(44, 90);
      if (d > 1500 || Math.abs(x - m.riverX(d)) < m.riverW(d) + w * 0.6) continue;
      g.save(); g.translate(x, -d); g.rotate(r.range(-0.2, 0.2));
      const col = r.pick(FIELD_COLS);
      g.fillStyle = col[0]; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = col[1]; g.lineWidth = 2.2;
      g.beginPath(); for (let y = -h / 2 + 3; y < h / 2; y += 6) { g.moveTo(-w / 2, y); g.lineTo(w / 2, y); } g.stroke();
      g.strokeStyle = 'rgba(29,38,22,0.7)'; g.lineWidth = 3; g.strokeRect(-w / 2, -h / 2, w, h);
      g.restore();
    }
  }

  // the river below the dam: mud banks, water, ripples
  const rTop = Math.min(b, D - 88);
  if (a < rTop) {
    const L = [], Rt = [];
    for (let d = a; d <= rTop + 0.01; d += 10) { const dd = Math.min(d, rTop); L.push([m.riverX(dd) - m.riverW(dd), dd]); Rt.push([m.riverX(dd) + m.riverW(dd), dd]); }
    const poly = pad => {
      const p = new Path2D();
      L.forEach(([x, d], i) => (i ? p.lineTo(x - pad, -d) : p.moveTo(x - pad, -d)));
      for (let i = Rt.length - 1; i >= 0; i--) p.lineTo(Rt[i][0] + pad, -Rt[i][1]);
      p.closePath();
      return p;
    };
    g.fillStyle = '#4f3b2a'; g.fill(poly(12));
    g.fillStyle = '#5e5442'; g.fill(poly(5));
    const water = poly(0);
    g.fillStyle = '#2c444c'; g.fill(water);
    g.save(); g.clip(water);
    const r = makeRng(hashSeed(m.seed, c.k, 29));
    for (let i = 0; i < 40; i++) {
      const d = d0 + r() * (d1 - d0), x = m.riverX(d) + r.range(-1, 1) * m.riverW(d), len = r.range(6, 16);
      g.strokeStyle = `rgba(123,149,140,${r.range(0.15, 0.35)})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, -d); g.quadraticCurveTo(x + 2, -d - len / 2, x, -d - len); g.stroke();
    }
    g.strokeStyle = 'rgba(74,103,105,0.6)'; g.lineWidth = 10; g.stroke(water);
    g.restore();
    g.strokeStyle = 'rgba(211,203,180,0.4)'; g.lineWidth = 1.5; g.stroke(water);
  }

  // the tailrace from the halls to the river
  if (near(HW.PEN0 - 150, 160)) {
    for (const [hx, hd] of m.halls) {
      const rx = m.riverX(hd - 30);
      g.fillStyle = '#4a4c46'; g.fillRect(hx + 30, -hd + 12, rx - hx - 30, 18);
      g.fillStyle = '#2c444c'; g.fillRect(hx + 30, -hd + 15, rx - hx - 30, 12);
      g.fillStyle = 'rgba(211,203,180,0.35)'; for (let x = hx + 36; x < rx - 6; x += 9) g.fillRect(x, -hd + 19, 4, 1.5);
    }
  }

  // the road up the east bank
  const road = line(m.roadX, m.road0, m.road1, 10);
  if (road) {
    g.lineCap = 'round';
    g.strokeStyle = '#3b2d21'; g.lineWidth = 26; g.stroke(road);
    g.strokeStyle = '#5c574e'; g.lineWidth = 20; g.stroke(road);
    g.save(); g.setLineDash([8, 10]); g.strokeStyle = 'rgba(211,203,180,0.35)'; g.lineWidth = 1.5; g.stroke(road); g.restore();
  }
  if (d0 < 1600) paintHouses(g, m.houses, near);

  // the switchyard: a gravel pad, gantries and busbars
  const Y = m.yard;
  if (near((Y.d0 + Y.d1) / 2, (Y.d1 - Y.d0) / 2 + 30)) {
    g.fillStyle = '#5c574e'; g.fillRect(Y.x0, -Y.d1, Y.x1 - Y.x0, Y.d1 - Y.d0);
    g.fillStyle = 'rgba(42,32,24,0.4)';
    const r = makeRng(hashSeed(m.seed, 61, 1));
    for (let i = 0; i < 90; i++) g.fillRect(r.range(Y.x0, Y.x1), -r.range(Y.d0, Y.d1), 2, 2);
    g.strokeStyle = 'rgba(14,15,13,0.6)'; g.lineWidth = 2; g.strokeRect(Y.x0, -Y.d1, Y.x1 - Y.x0, Y.d1 - Y.d0);
    g.strokeStyle = '#88867b'; g.lineWidth = 1;
    for (let d = Y.d0 + 40; d < Y.d1; d += 80) { g.beginPath(); g.moveTo(Y.x0 + 6, -d); g.lineTo(Y.x1 - 6, -d); g.stroke(); }
    for (let x = Y.x0 + 30; x < Y.x1; x += 60) { g.beginPath(); g.moveTo(x, -Y.d0 - 6); g.lineTo(x, -Y.d1 + 6); g.stroke(); }
    g.fillStyle = '#717068';
    for (let x = Y.x0 + 30; x < Y.x1; x += 60) for (let d = Y.d0 + 40; d < Y.d1; d += 80) g.fillRect(x - 3, -d - 3, 6, 6);
  }
  // cables from the halls across the river to the yard
  if (near(HW.PEN0 - 300, 300)) {
    g.strokeStyle = 'rgba(14,15,13,0.55)'; g.lineWidth = 1;
    for (const [hx, hd] of m.halls) for (const k of [-6, 6]) {
      g.beginPath(); g.moveTo(hx + 20, -hd + k); g.lineTo(Y.x0 + 10, -(Y.d1 - 40) + k); g.stroke();
    }
  }

  // the penstock pipes, with anchor blocks
  if (d1 > HW.PEN0 - 40 && d0 < D) {
    for (const off of [0, 17]) {
      const p = line(d => m.penX(d) + off, HW.PEN0 - 30, D - 30, 10);
      if (!p) continue;
      g.lineCap = 'butt';
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 13; g.save(); g.translate(4, 4); g.stroke(p); g.restore();
      g.strokeStyle = '#3e403a'; g.lineWidth = 13; g.stroke(p);
      g.strokeStyle = '#717068'; g.lineWidth = 9; g.stroke(p);
      g.strokeStyle = '#a09c8d'; g.lineWidth = 2; g.save(); g.translate(-2, 0); g.stroke(p); g.restore();
    }
    for (let d = Math.ceil((HW.PEN0) / 90) * 90; d < D - 30; d += 90) {
      if (!near(d, 12)) continue;
      const x = m.penX(d);
      g.fillStyle = '#5c5d55'; g.fillRect(x - 10, -d - 7, 37, 14);
      g.fillStyle = '#88867b'; g.fillRect(x - 10, -d - 7, 37, 2);
    }
  }

  // the power line south: pylons and a pair of wires
  if (d0 < HW.PEN0) {
    const wires = line(d => m.pylonX(d) + Math.sin(d * 0.042) * 1.5, 300, HW.PEN0 - 340, 10);
    if (wires) {
      g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 0.8;
      for (const k of [-5, 5]) { g.save(); g.translate(k, 0); g.stroke(wires); g.restore(); }
    }
    for (const pd of m.pylons) {
      if (!near(pd, 12)) continue;
      const x = m.pylonX(pd);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 5, -pd - 1, 16, 6);
      g.strokeStyle = '#2a2b26'; g.lineWidth = 1.5; g.strokeRect(x - 6, -pd - 6, 12, 12);
      g.beginPath(); g.moveTo(x - 6, -pd - 6); g.lineTo(x + 6, -pd + 6); g.moveTo(x + 6, -pd - 6); g.lineTo(x - 6, -pd + 6); g.stroke();
      g.fillStyle = '#4a4c46'; g.fillRect(x - 9, -pd - 1, 18, 2);
    }
  }

  // the stilling basin under the dam: a walled concrete pool at the foot of the
  // chute, baffle blocks across it, a toothed end sill, then wing walls
  // narrowing it into the river channel
  if (near((m.basin.d1 + m.basin.out) / 2, 90)) {
    const B = m.basin, T = 300 - B.hw, Rr = 300 + B.hw, Wd = B.wall;
    const [ocx, ohw] = m.basinIn(B.out), oL = ocx - ohw, oR = ocx + ohw;
    const wallL = [[T - Wd, -B.d1], [T, -B.d1], [T, -B.sill], [oL, -B.out], [oL - Wd, -B.out], [T - Wd, -B.sill]];
    const wallR = [[Rr, -B.d1], [Rr + Wd, -B.d1], [Rr + Wd, -B.sill], [oR + Wd, -B.out], [oR, -B.out], [Rr, -B.sill]];
    const path = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
    // a gravel margin round the outside, and the walls' shadows on it
    g.fillStyle = '#5e5a4c';
    g.fill(path([[T - Wd - 8, -B.d1], [Rr + Wd + 8, -B.d1], [Rr + Wd + 8, -B.sill - 2], [oR + Wd + 8, -B.out - 4], [oL - Wd - 8, -B.out - 4], [T - Wd - 8, -B.sill - 2]]));
    g.save(); g.translate(5, 6); g.fillStyle = 'rgba(14,15,13,0.4)'; g.fill(path(wallL)); g.fill(path(wallR)); g.restore();
    // the water: the pool, over the sill, and down the outlet
    const water = path([[T, -B.d1], [Rr, -B.d1], [Rr, -B.sill], [oR, -B.out], [oL, -B.out], [T, -B.sill]]);
    g.fillStyle = '#2c444c'; g.fill(water);
    g.save(); g.clip(water);
    g.fillStyle = '#263c43'; g.fillRect(T, -B.d1, Rr - T, B.d1 - B.sill);   // (deeper in the pool than in the outlet)
    g.fillStyle = 'rgba(14,15,13,0.35)'; g.fillRect(T, -B.d1, 6, B.d1 - B.out);   // the left wall's shadow on the water
    const rr = makeRng(hashSeed(m.seed, 73, 5));
    for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(123,149,140,0.22)'; g.fillRect(rr.range(T + 8, Rr - 16), -rr.range(B.out + 6, B.d1 - 8), rr.range(5, 12), 1.5); }
    g.restore();
    // baffle blocks across the pool, staggered against the chute
    for (let i = 0; i < 7; i++) {
      const x = T + 22 + i * 21.5, y = -(B.d1 - 40);
      g.fillStyle = 'rgba(14,15,13,0.45)'; g.fillRect(x - 3, y - 2, 10, 8);
      g.fillStyle = '#6b6a62'; g.fillRect(x - 5, y - 4, 10, 7);
      g.fillStyle = '#9a978a'; g.fillRect(x - 5, y - 4, 10, 2);
    }
    // the end sill: a low wall across the pool's end, toothed on top
    g.fillStyle = '#5c5d55'; g.fillRect(T, -B.d0, Rr - T, B.d0 - B.sill);
    g.fillStyle = '#88867b'; g.fillRect(T, -B.d0, Rr - T, 2);
    for (let x = T + 4; x < Rr - 6; x += 16) { g.fillStyle = '#77756b'; g.fillRect(x, -B.d0 - 3, 8, 4); g.fillStyle = '#a09c8d'; g.fillRect(x, -B.d0 - 3, 8, 1.5); }
    g.fillStyle = 'rgba(14,15,13,0.35)'; g.fillRect(T, -B.sill, Rr - T, 3);
    // the training walls: lit tops, a bright inner face on the right, joints across
    const top = g.createLinearGradient(T - Wd, 0, Rr + Wd, 0);
    top.addColorStop(0, '#8a877b'); top.addColorStop(1, '#7a776c');
    g.fillStyle = top; g.fill(path(wallL)); g.fill(path(wallR));
    g.lineWidth = 2;
    g.strokeStyle = '#4a4c46'; g.beginPath(); g.moveTo(T - 1, -B.d1); g.lineTo(T - 1, -B.sill); g.lineTo(oL - 1, -B.out); g.stroke();
    g.strokeStyle = '#aaa697'; g.beginPath(); g.moveTo(Rr + 1, -B.d1); g.lineTo(Rr + 1, -B.sill); g.lineTo(oR + 1, -B.out); g.stroke();
    g.strokeStyle = '#a3a092'; g.beginPath(); g.moveTo(T - Wd, -B.d1); g.lineTo(T - Wd, -B.sill); g.lineTo(oL - Wd, -B.out); g.stroke();
    g.beginPath(); g.moveTo(Rr + Wd, -B.d1); g.lineTo(Rr + Wd, -B.sill); g.lineTo(oR + Wd, -B.out); g.stroke();
    g.fillStyle = 'rgba(14,15,13,0.35)';
    for (let d = B.d1 - 20; d > B.sill; d -= 22) { g.fillRect(T - Wd, -d, Wd, 1.5); g.fillRect(Rr, -d, Wd, 1.5); }
    // the wing walls' ends, where they meet the river banks
    g.fillStyle = '#6b6a62'; g.fillRect(oL - Wd, -B.out - 3, Wd, 4); g.fillRect(oR, -B.out - 3, Wd, 4);
  }

  // the reservoir above the crest
  if (d1 > D + 16) {
    const lo = Math.max(a, D + 16), Lp = [], Rp = [];
    for (let d = lo; d <= b + 0.01; d += 10) { Lp.push([m.floorL(d), d]); Rp.push([m.floorR(d), d]); }
    const res = new Path2D();
    Lp.forEach(([x, d], i) => (i ? res.lineTo(x, -d) : res.moveTo(x, -d)));
    for (let i = Rp.length - 1; i >= 0; i--) res.lineTo(Rp[i][0], -Rp[i][1]);
    res.closePath();
    g.fillStyle = '#263c44'; g.fill(res);
    g.save(); g.clip(res);
    const r = makeRng(hashSeed(m.seed, c.k, 37));
    for (let i = 0; i < 50; i++) {
      const x = r.range(X0, X1), d = r.range(d0, d1), len = r.range(8, 22);
      g.fillStyle = `rgba(123,149,140,${r.range(0.12, 0.28)})`; g.fillRect(x, -d, len, 1.5);
    }
    // log boom across the intake
    g.strokeStyle = '#664c34'; g.lineWidth = 3; g.setLineDash([7, 3]);
    g.beginPath(); g.moveTo(m.floorL(D + 90), -D - 90); g.quadraticCurveTo(300, -D - 150, m.floorR(D + 90), -D - 90); g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  // the valley walls: rock beyond the floor, a shadowed cliff edge, scree
  for (const s of [-1, 1]) {
    const edge = s < 0 ? m.floorL : m.floorR, pts = [];
    for (let d = a; d <= b + 0.01; d += 8) pts.push([edge(d), d]);
    const outer = s < 0 ? X0 - 20 : X1 + 20;
    if (pts.every(([x]) => (s < 0 ? x < X0 : x > X1))) continue;
    const wall = new Path2D();
    wall.moveTo(outer, -pts[0][1]);
    for (const [x, d] of pts) wall.lineTo(x, -d);
    wall.lineTo(outer, -pts[pts.length - 1][1]); wall.closePath();
    g.fillStyle = '#4f4535'; g.fill(wall);
    g.save(); g.clip(wall);
    const r = makeRng(hashSeed(m.seed, c.k, 43 + s));
    for (let i = 0; i < 26; i++) {
      const d = r.range(d0, d1), x = edge(d) + s * r.range(10, 160), rad = r.range(14, 40);
      g.fillStyle = r() < 0.5 ? 'rgba(125,106,79,0.55)' : 'rgba(42,32,24,0.45)';
      g.beginPath(); g.ellipse(x, -d, rad, rad * 0.5, r.range(-0.6, 0.6), 0, TAU); g.fill();
    }
    g.strokeStyle = 'rgba(42,32,24,0.5)'; g.lineWidth = 1.5;
    for (let d = Math.ceil(a / 12) * 12; d < b; d += 12) {
      const x = edge(d);
      g.beginPath(); g.moveTo(x + s * 6, -d); g.lineTo(x + s * 26, -d - 6); g.stroke();
    }
    g.restore();
    const ridge = new Path2D();
    pts.forEach(([x, d], i) => (i ? ridge.lineTo(x, -d) : ridge.moveTo(x, -d)));
    g.strokeStyle = 'rgba(20,18,14,0.55)'; g.lineWidth = 12; g.save(); g.translate(-s * 5, 0); g.stroke(ridge); g.restore();
    g.strokeStyle = '#7d6a4f'; g.lineWidth = 2.5; g.save(); g.translate(s * 2, 0); g.stroke(ridge); g.restore();
  }
  const j0 = lowerBound(m.rocks, d0 - 10);
  for (let i = j0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 1, rk.r * 2, rk.r * 1.6);
    g.fillStyle = '#5c574e'; g.fillRect(x - rk.r, y - rk.r * 0.8, rk.r * 2, rk.r * 1.6);
    g.fillStyle = '#88867b'; g.fillRect(x - rk.r, y - rk.r * 0.8, rk.r, rk.r * 0.6);
  }

  // the dam: downstream face, spillway chute, crest road, abutments
  if (near(D, 120)) {
    const xl = m.floorL(D) - 40, xr = m.floorR(D) + 40;
    // the face: concrete shading down to the foot, joints, damp streaks
    const face = g.createLinearGradient(0, -D + 16, 0, -D + 92);
    face.addColorStop(0, '#88867b'); face.addColorStop(1, '#4a4c46');
    g.fillStyle = face; g.fillRect(xl, -D + 16, xr - xl, 76);
    g.fillStyle = 'rgba(14,15,13,0.25)'; for (let x = xl + 12; x < xr; x += 26) g.fillRect(x, -D + 16, 1.5, 76);
    const r = makeRng(hashSeed(m.seed, 71, 3));
    for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(42,52,40,0.35)'; g.fillRect(r.range(xl, xr), -D + 18, r.range(2, 5), r.range(20, 70)); }
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(xl, -D + 90, xr - xl, 6);
    // the spillway chute in the middle, with stepped baffles
    g.fillStyle = '#383a35'; g.fillRect(258, -D + 16, 84, 76);
    g.fillStyle = '#5c5d55'; for (let y = 20; y < 90; y += 9) g.fillRect(262, -D + y, 76, 3);
    g.fillStyle = '#717068'; g.fillRect(254, -D + 16, 6, 78); g.fillRect(340, -D + 16, 6, 78);
    // the crest: parapets, road, gate piers over the spillway
    g.fillStyle = '#5c5d55'; g.fillRect(xl, -D - 18, xr - xl, 36);
    g.fillStyle = '#a09c8d'; g.fillRect(xl, -D - 18, xr - xl, 4); g.fillRect(xl, -D + 13, xr - xl, 4);
    g.fillStyle = '#4a4c46'; g.fillRect(xl, -D - 3, xr - xl, 6);
    g.save(); g.setLineDash([10, 10]); g.strokeStyle = 'rgba(211,203,180,0.4)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(xl, -D); g.lineTo(xr, -D); g.stroke(); g.restore();
    g.fillStyle = '#88867b'; for (const x of [262, 288, 312, 338]) g.fillRect(x - 3, -D - 20, 6, 40);
    // abutments where the crest meets the rock
    for (const x of [xl, xr]) {
      g.fillStyle = '#5c574e'; g.beginPath(); g.ellipse(x, -D, 34, 30, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(125,106,79,0.6)'; g.beginPath(); g.ellipse(x - 6, -D - 6, 20, 14, 0, 0, TAU); g.fill();
    }
  }
  paintTrees(g, m.trees, d0, d1, HW_TREES);
  return null;
}

// ---------------------------------------------------------------------------
// Art: the radar SAM site, the Lattice control radar, the turbine hall, the
// dam fortress (blockhouse, radar masts, flak towers, casemates), and the
// radar missile
// ---------------------------------------------------------------------------
function drawRsamBase(g) {
  drawSandbags(g, 15, 14);
  g.beginPath(); g.roundRect(-10, -10, 20, 20, 3); fillStroke(g, '#5c5d55', '#1b1d1a', 0.8);
  g.fillStyle = '#4a4c46'; g.fillRect(-8, -8, 16, 16);
  g.fillStyle = '#3d4329'; g.fillRect(8, 7, 7, 6);
  g.fillStyle = '#1b1d1a'; g.fillRect(9, 8, 2, 2);
}
function drawRsamHead(g) {
  // twin rails, missiles pointing along the beam, the dish behind them
  both(s => {
    g.fillStyle = '#383a35'; g.fillRect(s * 5 - 1.5, -12, 3, 16);
    g.beginPath(); g.roundRect(s * 5 - 2, -15, 4, 16, 1.5); fillStroke(g, '#d3cbb4', '#2a2b26', 0.5);
    g.fillStyle = '#c03a2e'; g.fillRect(s * 5 - 2, -16, 4, 3);
    g.fillStyle = '#1b1d1a'; g.fillRect(s * 5 - 3, -1, 6, 2);
  });
  g.beginPath(); g.roundRect(-4, -4, 8, 10, 2); fillStroke(g, '#4c5433', '#0e0f0d', 0.6);
  g.beginPath(); g.ellipse(0, 9, 9, 4, 0, 0, TAU); fillStroke(g, '#a09c8d', '#2a2b26', 0.6);
  g.fillStyle = '#5c5d55'; g.beginPath(); g.ellipse(0, 9.5, 6, 2.4, 0, 0, TAU); g.fill();
  g.fillStyle = '#1b1d1a'; g.fillRect(-0.8, 3, 1.6, 6);
}
function drawLradarBase(g) {
  g.beginPath(); g.roundRect(-20, -20, 40, 40, 4); fillStroke(g, '#5c5d55', '#1b1d1a', 0.9);
  g.fillStyle = '#4a4c46'; g.fillRect(-16, -16, 32, 32);
  g.strokeStyle = '#2a2b26'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-14, -14); g.lineTo(14, 14); g.moveTo(14, -14); g.lineTo(-14, 14); g.stroke();
  g.strokeRect(-14, -14, 28, 28);
  g.fillStyle = '#3d4329'; g.fillRect(-22, 10, 10, 10); g.fillRect(14, -20, 8, 8);
  g.fillStyle = EN_RED; g.fillRect(-20, -20, 40, 3);
  g.fillStyle = '#717068'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill();
}
function drawLradarDish(g) {
  polyS(g, [[-24, -4], [24, -4], [21, 4], [-21, 4]]);
  fillStroke(g, linGrad(g, 0, -4, 0, 4, ['#d3cbb4', '#88867b']), '#2a2b26', 0.7);
  g.strokeStyle = 'rgba(42,43,38,0.6)'; g.lineWidth = 0.8;
  for (let x = -20; x <= 20; x += 5) { g.beginPath(); g.moveTo(x, -4); g.lineTo(x * 0.88, 4); g.stroke(); }
  g.fillStyle = '#383a35'; g.fillRect(-2, 3, 4, 5);
}
function drawHall(g) {
  g.beginPath(); g.roundRect(-46, -25, 92, 50, 2); fillStroke(g, linGrad(g, 0, -25, 0, 25, ['#717068', '#5c5d55', '#4a4c46']), '#0e0f0d', 1);
  g.fillStyle = '#88867b'; g.fillRect(-44, -23, 88, 6);
  g.fillStyle = 'rgba(14,15,13,0.35)'; for (let x = -40; x < 44; x += 8) g.fillRect(x, -17, 1.2, 40);
  // the skylight monitor down the ridge
  g.fillStyle = '#2c444c'; g.fillRect(-38, -3, 76, 6);
  g.fillStyle = 'rgba(143,184,201,0.45)'; for (let x = -36; x < 38; x += 6) g.fillRect(x, -2, 3, 4);
  // generator caps along the downstream wall
  for (const x of [-28, 0, 28]) {
    g.beginPath(); g.arc(x, 15, 6, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.7);
    g.fillStyle = '#c79a2e'; g.fillRect(x - 1.5, 13.5, 3, 3);
  }
  g.fillStyle = EN_RED; g.fillRect(-46, 21, 92, 3);
}
function drawVfort(g) {
  // the blockhouse straddling the spillway gates: thick concrete, gun slits on its downstream face
  polyS(g, [[-60, -22], [60, -22], [66, -14], [66, 22], [58, 30], [-58, 30], [-66, 22], [-66, -14]]);
  fillStroke(g, linGrad(g, 0, -22, 0, 30, ['#88867b', '#717068', '#5c5d55', '#45463f']), '#0b0c0a', 1.2);
  g.fillStyle = '#a09c8d'; g.fillRect(-60, -20, 120, 4);
  g.fillStyle = 'rgba(14,15,13,0.3)'; for (let x = -54; x < 60; x += 18) g.fillRect(x, -14, 1.5, 40);
  // the command cupola and its antennas
  g.beginPath(); g.arc(0, -4, 16, 0, TAU); fillStroke(g, linGrad(g, -16, 0, 16, 0, ['#4a4c46', '#88867b', '#4a4c46']), '#0b0c0a', 1);
  g.fillStyle = '#1b1d1a'; g.fillRect(-11, 2, 22, 3);
  g.fillStyle = '#2a2b26'; g.fillRect(-30, -18, 2, 14); g.fillRect(28, -18, 2, 14);
  // slits
  g.fillStyle = '#0b0c0a'; for (const x of [-48, -30, 30, 48]) g.fillRect(x - 6, 22, 12, 4);
  g.fillStyle = EN_RED; g.fillRect(-66, 8, 132, 3.5);
  g.fillStyle = '#d3cbb4'; g.fillRect(-58, 9, 6, 1.5); g.fillRect(52, 9, 6, 1.5);
}
function drawVmastBase(g) {
  g.beginPath(); g.roundRect(-13, -13, 26, 26, 3); fillStroke(g, '#5c5d55', '#0b0c0a', 0.9);
  // the lattice mast seen from above: a tapering square with bracing
  g.strokeStyle = '#2a2b26'; g.lineWidth = 1.4;
  g.strokeRect(-10, -10, 20, 20); g.strokeRect(-6, -6, 12, 12);
  g.beginPath();
  for (const [x, y] of [[-10, -10], [10, -10], [10, 10], [-10, 10]]) { g.moveTo(x, y); g.lineTo(x * 0.6, y * 0.6); }
  g.moveTo(-10, -10); g.lineTo(10, 10); g.moveTo(10, -10); g.lineTo(-10, 10);
  g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-13, 10, 26, 3);
}
function drawVmastDish(g) {
  polyS(g, [[-13, -3], [13, -3], [11, 5], [-11, 5]]);
  fillStroke(g, linGrad(g, 0, -3, 0, 5, ['#d3cbb4', '#88867b']), '#2a2b26', 0.7);
  g.fillStyle = '#383a35'; g.fillRect(-1.5, -8, 3, 6);
  g.fillStyle = '#c03a2e'; g.fillRect(-2, -10, 4, 3);
}
function drawVtower(g) {
  g.beginPath(); g.roundRect(-17, -17, 34, 34, 4); fillStroke(g, linGrad(g, -17, -17, 17, 17, ['#88867b', '#5c5d55', '#3e403a']), '#0b0c0a', 1);
  g.fillStyle = '#383a35'; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
  g.fillStyle = '#a09c8d'; g.fillRect(-15, -15, 30, 3);
  g.fillStyle = EN_RED; g.fillRect(-17, 12, 34, 3);
}
function drawVcase(g) {
  polyS(g, [[-13, -8], [13, -8], [15, 2], [11, 9], [-11, 9], [-15, 2]]);
  fillStroke(g, linGrad(g, 0, -8, 0, 9, ['#717068', '#4a4c46']), '#0b0c0a', 0.9);
  g.fillStyle = '#0b0c0a'; g.fillRect(-7, 3, 14, 4);
}
function drawVcaseGun(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-1.8, -14, 3.6, 12);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2.6, -16, 5.2, 3);
  g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); fillStroke(g, '#383a35', '#0b0c0a', 0.6);
}
function drawRmissile(g) {
  both(s => { polyS(g, [[0, 5], [s * 4.5, 9], [s * 4.5, 10.5], [0, 9]]); fillStroke(g, '#1b1d1a', null); });
  g.beginPath(); g.roundRect(-1.8, -9, 3.6, 18, 1.6); fillStroke(g, '#e8e2cc', '#2a2b26', 0.5);
  g.fillStyle = '#c03a2e'; g.fillRect(-1.8, -4, 3.6, 2.5);
  g.fillStyle = '#1b1d1a'; g.fillRect(-1.8, -10, 3.6, 2.5);
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 2, -3, s * 2, 3); });
}

function buildHighwaterSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.rsamBase = P(36, 36, drawRsamBase);
  SPR.rsamHead = P(22, 36, drawRsamHead);
  SPR.lradarBase = P(50, 50, drawLradarBase);
  SPR.lradarDish = P(54, 18, drawLradarDish);
  SPR.hall = P(98, 56, drawHall);
  SPR.vfort = P(140, 66, drawVfort);
  SPR.vmastBase = P(30, 30, drawVmastBase);
  SPR.vmastDish = P(30, 22, drawVmastDish);
  SPR.vtower = P(38, 38, drawVtower);
  SPR.vcase = P(34, 22, drawVcase);
  SPR.vcaseGun = P(12, 36, drawVcaseGun);
  SPR.rmissile = P(12, 24, drawRmissile);
}

// ---------------------------------------------------------------------------
// Radar SAMs. A beam sweeps toward you; a lock builds while you're in it.
// ---------------------------------------------------------------------------
const LATTICE_BOOST = 1.7;    // how much faster a site locks with a Lattice radar near it
const LATTICE_RANGE = 900;

Object.assign(GROUND_TYPES, {
  rsam: { spr: 'rsamBase', turret: 'rsamHead', hp: 40, r: 16, score: 700, credits: 120, size: 26, sh: 3, wreck: 18, update: updateRsam },
  lradar: { spr: 'lradarBase', hp: 90, rect: [22, 22], score: 1200, credits: 200, size: 36, sh: 6, wreck: 24, update: updateLradar },
  hall: { spr: 'hall', hp: 150, rect: [46, 25], score: 1800, credits: 240, size: 56, sh: 8, chain: 110, chainDmg: 60, stack: [[-40, -18], [40, -18]], stackRate: 2 },
});

function radarMissile(x, y, rot) {
  const m = launchMissile(x, y, rot, { target: null });
  Object.assign(m, { radar: true, speed: 210, accel: 320, maxSpeed: 440, turn: 2.3, life: 4.2, hp: 2, dmg: 15, mspr: SPR.rmissile });
  Sfx.lockOn();
  return m;
}

const RADAR_CFG = {
  rsam: {
    len: 520, half: 0.15, turn: 0.85, lockT: 1.6, cool: 4.5,
    fire: o => radarMissile(o.tx + dirX(o.scanAng) * 14, o.ty + dirY(o.scanAng) * 14, o.scanAng),
  },
  vmast: {
    len: 820, half: 0.12, turn: 0.65, lockT: 1.7, cool: 4.4,
    fire: o => {
      for (const s of [-1, 1]) { const m = radarMissile(o.tx + s * 8, o.ty + 10, o.scanAng + s * 0.32); m.turn = 2.0; m.dmg = 12; }
      // the masts share one fire director: the other one goes quiet for a moment
      if (o.fort) for (const q of o.fort.parts) if (q !== o && q.kind === 'vmast' && !q.dead) q.cool = Math.max(q.cool, 2.2);
    },
  },
};

// Sweep, track and lock. Sites only track a jet that's in front of them.
function radarScan(o, dt, cfg) {
  const G = Game, p = G.player;
  o.scanT = (o.scanT || 0) + dt;
  if (o.scanAng === undefined) { o.scanAng = Math.PI; o.lock = 0; o.cool = 0; }
  const live = G.state === 'play' && p.alive && o.sy > -20 && o.sy < H - 110 && !bossGated(o);
  o.inside = false;
  if (o.cool > 0) { o.cool -= dt; o.lock = 0; o.scan = false; return; }
  o.scan = live;
  if (!live) { o.lock = 0; return; }
  const dx = p.x - o.tx, dy = p.y - o.ty, dist = Math.hypot(dx, dy), toP = headingOf(dx, dy);
  const ahead = dy > 30;
  if (ahead && dist < cfg.len * 1.3) o.scanAng = turnToward(o.scanAng, toP, cfg.turn * dt);
  else o.scanAng = turnToward(o.scanAng, Math.PI + 0.75 * Math.sin(o.scanT * 0.8 + o.x * 0.013), 1.2 * dt);
  o.inside = ahead && dist < cfg.len && Math.abs(angleDiff(toP, o.scanAng)) < cfg.half + 10 / Math.max(dist, 40);
  const rate = o.linked ? LATTICE_BOOST : 1;
  o.lock = o.inside ? o.lock + dt * rate : Math.max(0, o.lock - dt * 1.4);
  if (o.lock >= cfg.lockT) {
    o.lock = 0; o.cool = cfg.cool; o.scan = false; o.inside = false; o.muzzle = 0.2;
    cfg.fire(o);
  }
}

function updateRsam(o, dt) {
  o.tx = o.sx; o.ty = o.sy;
  const L = Game.hwLattice || [];
  o.linked = L.find(r => !r.dead && Math.abs(r.d - o.d) < LATTICE_RANGE) || null;
  radarScan(o, dt, RADAR_CFG.rsam);
  o.trot = o.scanAng;
  return false;
}
function updateLradar(o, dt) {
  o.dishRot = (o.dishRot || 0) + dt * 1.3;
  return false;
}

// ---------------------------------------------------------------------------
// The dam fortress
// ---------------------------------------------------------------------------
const FORT = { HP: 800 };
Object.assign(GROUND_TYPES, {
  vfort: { spr: null, hp: FORT.HP, rect: [62, 26], score: 15000, credits: 2000, size: 90, update: updateVfort, onKill: fortDown },
  vmast: { spr: null, hp: 170, r: 14, score: 1500, credits: 200, size: 30, update: updateFortPart },
  vflak: { spr: null, hp: 160, rect: [17, 17], score: 1500, credits: 200, size: 32, update: updateFortPart },
  vcase: { spr: null, hp: 100, r: 13, score: 900, credits: 120, size: 24, update: updateFortPart },
});
for (const k of ['vfort', 'vmast', 'vflak', 'vcase']) BOSS_PARTS.add(k);

function placeFortress(add) {
  const D = HW.DAM;
  const o = add('vfort', 300, D + 4, { tag: 'boss', deck: true, vstate: 'idle', ringT: 3, fanT: 2.5, spinT: 3, spin: 0, ph2: false });
  const part = (kind, x, d, fireT) => add(kind, x, d, { deck: true, trot: Math.PI, fireT });
  o.parts = [
    part('vmast', 182, D + 6, 0), part('vmast', 418, D + 6, 0),
    part('vflak', 58, D + 8, 2.4), part('vflak', 542, D + 8, 3.6),
    part('vcase', 112, D - 50, 1.4), part('vcase', 220, D - 50, 2.2), part('vcase', 380, D - 50, 1.8), part('vcase', 488, D - 50, 2.6),
  ];
  for (const q of o.parts) q.fort = o;
}

function fortStart(G) {
  const o = G.ground.find(q => q.kind === 'vfort' && !q.dead);
  if (!o) return;
  G.fort = { o, t: 0, gates: -1 };
  o.vstate = 'fight';
  G.engageWhen(() => bossInView([o, ...o.parts]));
  for (const q of o.parts) { q.deck = false; q.cool = q.kind === 'vmast' ? 1.5 + o.parts.indexOf(q) * 1.2 : 0; }
}

function updateVfort(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-60, 60), o.sy + rand(-20, 20), rand(16, 30), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  const masts = o.parts.filter(q => q.kind === 'vmast' && !q.dead).length;
  if (o.deck && masts === 0) {
    o.deck = false; Sfx.alarm();
    G.say('tinker', "Both masts are down! The blockhouse is open, Lead. Hit it with everything you've got!", 'chatter');
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; o.spinT = 1.5;
    if (G.fort) G.fort.gates = 0;
    G.shake(10);
    for (let k = 0; k < 5; k++) G.later(k * 0.15, () => explosion(rand(262, 338), groundY(HW.DAM) + rand(-8, 30), rand(18, 30), { ground: true }));
    G.say('tinker', "You've blown the spillway gates! The whole reservoir's coming over. Keep on that blockhouse!", 'chatter');
    G.later(3, () => G.say('enemy', 'Fortress to Velmar control: the gates are gone! We cannot close them!', 'chatter'));
  }
  const cx = o.sx, cy = o.sy + 26;
  const ring = (n, speed) => {
    const a0 = rand(0, TAU);
    for (let k = 0; k < n; k++) eShot(cx, cy, a0 + (k / n) * TAU, speed, SPR.bPink, 6, 5);
    Sfx.eshot();
  };
  if (o.deck) {
    o.ringT -= dt;
    if (o.ringT <= 0) { o.ringT = 6 / G.diff; ring(12, 130); }
  } else if (!o.ph2) {
    o.ringT -= dt;
    if (o.ringT <= 0) { o.ringT = 5 / G.diff; ring(16, 140); }
    o.fanT -= dt;
    if (o.fanT <= 0) { o.fanT = 3 / G.diff; eFan(cx, cy, aimFrom(cx, cy), 5, 0.5, 190, SPR.bRed, 7); Sfx.eshot(); }
  } else {
    // burning: a spiral of rounds from the cupola, and aimed fans
    o.spinT -= dt;
    if (o.spinT <= 0) {
      o.spinStep = (o.spinStep || 0) - dt;
      if (o.spinStep <= 0) {
        o.spinStep = 0.1; o.spin += 0.37;
        for (const s of [0, Math.PI]) eShot(cx, cy, o.spin + s, 135, SPR.bPink, 5, 4.5);
      }
      if (o.spinT < -2.2) o.spinT = 4.2 / G.diff;
    }
    o.fanT -= dt;
    if (o.fanT <= 0) { o.fanT = 2.4 / G.diff; eFan(cx, cy, aimFrom(cx, cy), 7, 0.75, 190, SPR.bRed, 7); Sfx.eshot(); }
  }
  return false;
}

function updateFortPart(o, dt) {
  const G = Game, p = G.player, b = o.fort;
  o.tx = o.sx; o.ty = o.sy - (o.kind === 'vmast' ? 4 : 0);
  if (!b || b.vstate !== 'fight') { o.scan = false; return false; }
  if (o.kind === 'vmast') { radarScan(o, dt, RADAR_CFG.vmast); o.trot = o.scanAng; return false; }
  o.trot = turnToward(o.trot, headingOf(p.x - o.tx, p.y - o.ty), 2.2 * dt);
  if (!p.alive || G.state !== 'play') return false;
  o.fireT -= dt;
  if (o.kind === 'vflak') {
    if (o.fireT <= 0) {
      o.fireT = rand(4.2, 5.0) / G.diff; o.muzzle = 0.12;
      flakShell(o.tx + dirX(o.trot) * 16, o.ty + dirY(o.trot) * 16, p.x + rand(-30, 30), p.y + rand(-24, 16), 250, 10);
    }
  } else if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.16; o.muzzle = 0.08;
      eShot(o.tx + dirX(o.trot) * 14, o.ty + dirY(o.trot) * 14, o.trot, 200, SPR.bRed, 6, 6);
      Sfx.cannon();
    }
  } else if (o.fireT <= 0) { o.burst = 2; o.burstT = 0; o.fireT = rand(4.0, 5.0) / G.diff; }
  return false;
}

function fortDown(o) {
  const G = Game, f = G.fort;
  o.vstate = 'wreck'; o.deck = true; G.hazards = [];
  for (const q of o.parts) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0;
  if (f && f.gates < 0) f.gates = 0;
  G.say('enemy', 'Velmar control, the fortress is lost! The turbines are stopping... we are losing the station!', 'chatter');
  for (let k = 0; k < 12; k++) G.later(k * 0.18, () => explosion(rand(60, 540), groundY(HW.DAM) + rand(-14, 14), rand(24, 44), { ground: true }));
  G.later(2.0, () => {
    explosion(o.sx, o.sy, 120, { ground: true });
    G.whiteout = 0.45; G.shake(20);
  });
  G.later(2.6, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 110, decalRubble(30, 70));
    G.smokers.push({ x: o.x - 40, d: o.d, t: 30, rate: 0.06, size: 14, cd: 0 }, { x: o.x + 40, d: o.d, t: 30, rate: 0.06, size: 14, cd: 0 });
    if (f) f.down = true;
    G.onBossKilled();
  });
  return false;
}

function highwaterBar(G) {
  const f = G.fort;
  if (!f || f.o.dead || f.o.vstate === 'wreck') return null;
  const o = f.o, parts = [o, ...o.parts];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  return ['VELMAR DAM FORTRESS', hp / max, o.deck ? 'MASTS UP: ARMORED' : o.ph2 ? 'BURNING' : 'BLOCKHOUSE OPEN'];
}

// escorts while the fortress fights, and transports to keep the racks full
function fortEscorts(G) {
  const seq = [
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'transport', x: 440, drop: 'ammoMain' }, { type: 'cross', left: true, n: 5 },
    { type: 'lancer', xs: [140, 460] }, { type: 'transport', x: 160, drop: 'ammoSpecial' }, { type: 'vulture', xs: [300], drop: 'repair' },
    { type: 'uturn', left: false, n: 5 },
  ];
  let i = 0;
  const next = () => {
    const f = G.fort;
    if (!f || f.o.dead || f.o.vstate === 'wreck' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(13, next);
  };
  G.later(8, next);
}

// ---------------------------------------------------------------------------
// Drawing: radar beams, Lattice links, the fortress, the spillway torrent
// ---------------------------------------------------------------------------
function highwaterDrawGround(ctx, G) {
  const f = G.fort, D = HW.DAM;
  // the spillway torrent, once the gates are gone
  if (f && f.gates >= 0) hwDrawTorrent(ctx, G, f);
  // the fortress
  const fo = f ? f.o : G.ground.find(q => q.kind === 'vfort');
  if (fo && !fo.dead && fo.sy > -120 && fo.sy < H + 120) {
    for (const q of fo.parts) {
      if (q.dead) { drawPartWreck(ctx, q.sx, q.sy, 11, 0, q.wseed ??= Math.random() * 9); continue; }
      if (q.kind === 'vmast') {
        drawSpr(ctx, SPR.vmastBase, q.sx, q.sy);
        drawSpr(ctx, SPR.vmastDish, q.tx + 3, q.ty + 4, q.trot, 1, 0.3, 1, 'shadow');
        drawSpr(ctx, SPR.vmastDish, q.tx, q.ty, q.trot);
        if (q.flash > 0) drawSpr(ctx, SPR.vmastBase, q.sx, q.sy, 0, 1, 0.6, 1, 'white');
      } else if (q.kind === 'vflak') {
        drawSpr(ctx, SPR.vtower, q.sx + 4, q.sy + 5, 0, 1, 0.3, 1, 'shadow');
        drawSpr(ctx, SPR.vtower, q.sx, q.sy);
        drawSpr(ctx, SPR.flakTurret, q.sx, q.sy, q.trot);
        if (q.flash > 0) drawSpr(ctx, SPR.vtower, q.sx, q.sy, 0, 1, 0.5, 1, 'white');
      } else {
        drawSpr(ctx, SPR.vcase, q.sx, q.sy);
        drawSpr(ctx, SPR.vcaseGun, q.sx, q.sy + 2, q.trot);
        if (q.flash > 0) drawSpr(ctx, SPR.vcase, q.sx, q.sy, 0, 1, 0.6, 1, 'white');
      }
      if (q.muzzle > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, q.tx + dirX(q.trot) * 14 - 9, q.ty + dirY(q.trot) * 14 - 9, 18, 18);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    drawSpr(ctx, SPR.vfort, fo.sx + 5, fo.sy + 6, 0, 1, 0.3, 1, 'shadow');
    drawSpr(ctx, SPR.vfort, fo.sx, fo.sy);
    if (fo.vstate === 'wreck') drawSpr(ctx, SPR.vfort, fo.sx, fo.sy, 0, 1, 0.55, 1, 'dark');
    else if (fo.flash > 0) drawSpr(ctx, SPR.vfort, fo.sx, fo.sy, 0, 1, 0.22, 1, 'white');
    if (fo.deck && fo.vstate === 'fight') {
      // the armor's up: a faint shimmer on the blockhouse
      ctx.globalAlpha = 0.18 + 0.08 * Math.sin(G.t * 5);
      ctx.strokeStyle = PC.amber; ctx.lineWidth = 2;
      ctx.strokeRect(fo.sx - 68, fo.sy - 24, 136, 56);
      ctx.globalAlpha = 1;
    }
  }
  // Lattice links, then the beams
  for (const o of G.ground) {
    if (o.kind !== 'rsam' || o.dead || !o.linked || o.sy < -20 || o.sy > H + 20) continue;
    const r = o.linked;
    if (r.dead || r.sy < -40 || r.sy > H + 40) continue;
    ctx.globalAlpha = 0.28; ctx.strokeStyle = PC.amber; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.lineDashOffset = -G.t * 30;
    ctx.beginPath(); ctx.moveTo(r.sx, r.sy); ctx.lineTo(o.sx, o.sy); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
  }
  for (const o of G.ground) {
    const cfg = RADAR_CFG[o.kind];
    if (!cfg || o.dead || !o.scan) continue;
    const f2 = clamp(o.lock / cfg.lockT, 0, 1), blink = Math.floor(G.t * 12) % 2 === 0;
    const a0 = o.scanAng - cfg.half - Math.PI / 2, a1 = o.scanAng + cfg.half - Math.PI / 2;
    const col = f2 > 0.7 ? (blink ? PC.redHi : PC.amber) : f2 > 0 ? PC.amber : '#9fbf6a';
    ctx.beginPath(); ctx.moveTo(o.tx, o.ty); ctx.arc(o.tx, o.ty, cfg.len, a0, a1); ctx.closePath();
    ctx.globalAlpha = f2 > 0 ? 0.1 + 0.14 * f2 : 0.07;
    ctx.fillStyle = col; ctx.fill();
    ctx.globalAlpha = f2 > 0 ? 0.55 : 0.3;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -G.t * 40;
    for (const a of [a0, a1]) { ctx.beginPath(); ctx.moveTo(o.tx, o.ty); ctx.lineTo(o.tx + Math.cos(a) * cfg.len, o.ty + Math.sin(a) * cfg.len); ctx.stroke(); }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    ctx.globalAlpha = 1;
  }
  // the Lattice radars' big dishes
  for (const o of G.ground) {
    if (o.kind !== 'lradar' || o.dead || o.sy < -60 || o.sy > H + 60) continue;
    drawSpr(ctx, SPR.lradarDish, o.sx + 6, o.sy + 8, o.dishRot || 0, 1, 0.3, 1, 'shadow');
    drawSpr(ctx, SPR.lradarDish, o.sx, o.sy - 3, o.dishRot || 0);
  }
}

// The torrent, in the shapes the ground already has: white water racing down
// the stepped chute (a roller thrown up at every baffle), a boil where it
// lands in the stilling basin with an eddy turning either side, and the river
// below running in spate between its banks, the flood front going on ahead.
const HW_FOAM = '#e8e2cc', HW_FOAM2 = '#c9c4ad', HW_RACE = '#3d6169', HW_SPATE = '#38565e';
const hwHash = k => { const s = Math.sin(k * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function hwDrawTorrent(ctx, G, f) {
  const D = HW.DAM, m = Terrain.map, t = f.gates, T = G.t;
  const fillC = clamp(t / 0.5, 0, 1), fillB = clamp((t - 0.35) / 0.8, 0, 1), front = Math.max(0, (t - 0.9) * 170);
  const yTop = groundY(D - 15), yFoot = groundY(D - 92), yEnd = lerp(yTop, yFoot, fillC);
  const R = Math.round;

  // --- the chute (between its side walls, x 260..340): white water all the way down
  ctx.fillStyle = '#6c8a8d'; ctx.fillRect(260, yTop, 80, yEnd - yTop);
  // where it drops off each step it runs dark and glassy for a moment
  for (let off = 20; off < 90; off += 9) {
    const y = groundY(D - off);
    if (y + 1 > yEnd) break;
    ctx.fillStyle = 'rgba(38,60,66,0.6)'; ctx.fillRect(260, y + 1, 80, Math.min(4, yEnd - y - 1));
  }
  // speed streaks racing down
  for (let i = 0; i < 22; i++) {
    const x = 262 + R(hwHash(i) * 74), len = 7 + R(hwHash(i + 40) * 12), sp = 250 + hwHash(i + 80) * 140;
    const y = yTop - len + ((T * sp + hwHash(i + 120) * 200) % (yFoot - yTop + len));
    const a = Math.max(y, yTop), b = Math.min(y + len, yEnd);
    if (b <= a) continue;
    ctx.fillStyle = i % 3 ? 'rgba(150,182,188,0.6)' : HW_FOAM;
    ctx.fillRect(x, a, 2, b - a);
  }
  // the baffles: each step kicks up a roller of white water, broken here and there
  for (let off = 20; off < 90; off += 9) {
    const y = groundY(D - off);
    if (y > yEnd) break;
    const fr = Math.floor(T * 10 + off);
    for (let x = 260, j = 0; x < 340; j++) {
      const seg = 5 + R(hwHash(off * 7 + j * 3 + fr) * 11), gap = hwHash(off * 11 + j + fr) < 0.3 ? 2 : 0;
      const hgt = 2 + R(hwHash(off + j * 5 + fr) * 2);
      ctx.fillStyle = hwHash(j + off + fr * 3) < 0.7 ? HW_FOAM : HW_FOAM2;
      ctx.fillRect(x, R(y - hgt + 1), Math.min(seg, 340 - x), hgt);
      x += seg + gap;
    }
  }
  // white water climbing the side walls, and the lip where it pours out from under the gates
  for (const x of [260, 337]) {
    for (let y = yTop; y < yEnd; y += 5) {
      const fl = hwHash(R(y) * 3 + x + Math.floor(T * 12));
      if (fl < 0.35) continue;
      ctx.fillStyle = fl > 0.7 ? HW_FOAM : HW_FOAM2; ctx.fillRect(x, y, 3, 4);
    }
  }
  ctx.fillStyle = HW_FOAM; ctx.fillRect(260, yTop, 80, 3);
  ctx.fillStyle = 'rgba(232,226,204,0.55)'; ctx.fillRect(260, yTop + 3, 80, 2);

  // --- the stilling basin, between its training walls
  const B = m.basin, BL = 300 - B.hw, BR = 300 + B.hw;
  if (fillB > 0) {
    const by0 = groundY(B.d1), by1 = groundY(B.d0), yFill = lerp(by0, by1, fillB);
    ctx.save();
    ctx.beginPath(); ctx.rect(BL, by0, BR - BL, yFill - by0); ctx.clip();
    ctx.fillStyle = '#304f56'; ctx.fillRect(BL, by0, BR - BL, by1 - by0);
    // churned paler where the jet drives in, darker out in the corners
    const glow = ctx.createRadialGradient(300, by0, 6, 300, by0, 120);
    glow.addColorStop(0, 'rgba(140,172,176,0.4)'); glow.addColorStop(0.6, 'rgba(140,172,176,0.12)'); glow.addColorStop(1, 'rgba(140,172,176,0)');
    ctx.fillStyle = glow; ctx.fillRect(BL, by0, BR - BL, by1 - by0);
    // foam thrown out from where it lands, fanning to the walls and drawn back to the outlet
    for (let k = 0; k < 70; k++) {
      const p = (T * 0.5 + hwHash(k + 7)) % 1, side = hwHash(k + 50) < 0.5 ? -1 : 1, spread = hwHash(k + 90);
      const x = 300 + side * (8 + spread * 22 + Math.sin(p * Math.PI) * (34 + spread * 50));
      const y = by0 + 5 + p * (by1 - by0 - 7), s = lerp(4, 1.5, p);
      ctx.globalAlpha = lerp(0.95, 0.3, p);
      ctx.fillStyle = p < 0.35 ? HW_FOAM : HW_FOAM2;
      ctx.fillRect(R(x - s), R(y), R(s * 2) + 1, Math.max(1.5, R(s * 0.7)));
    }
    // water slapping the basin walls and the foot of the dam either side of the chute
    ctx.globalAlpha = 1;
    for (let y = by0; y < by1; y += 4) {
      for (const x of [BL, BR - 4]) {
        const fl = hwHash(R(y) * 7 + x + Math.floor(T * 9));
        if (fl < 0.4) continue;
        ctx.fillStyle = fl > 0.75 ? HW_FOAM : HW_FOAM2; ctx.fillRect(x, R(y), 4, 3);
      }
    }
    for (let x = BL; x < BR; x += 4) {
      if (x > 252 && x < 348) continue;
      const fl = hwHash(x * 3 + Math.floor(T * 9));
      if (fl < 0.45) continue;
      ctx.fillStyle = fl > 0.8 ? HW_FOAM : HW_FOAM2; ctx.fillRect(x, R(by0), 4, 3);
    }
    // the baffle blocks are under water now: it heaps up white over each one, a wake trailing below
    const yb = groundY(B.d1 - 40);
    for (let i = 0; i < 7; i++) {
      const x = BL + 22 + i * 21.5, fl = 0.5 + 0.5 * Math.sin(T * 9 + i * 1.9);
      ctx.globalAlpha = 0.8; ctx.fillStyle = HW_FOAM;
      ctx.fillRect(R(x - 6), R(yb - 6 - fl), 12, 4 + R(fl));
      ctx.globalAlpha = 0.5; ctx.fillStyle = HW_FOAM2;
      ctx.fillRect(R(x - 4), R(yb + 1), 3, 5 + R(fl * 3)); ctx.fillRect(R(x + 1), R(yb + 2), 3, 4 + R((1 - fl) * 3));
    }
    // an eddy turning either side of the jet
    for (const s of [-1, 1]) {
      const cx = 300 + s * 62, cy = (by0 + by1) / 2 + 4;
      for (let k = 0; k < 16; k++) {
        const ring = k % 3, a = T * (1.9 - ring * 0.4) * -s + k * 2.4, rr = 8 + ring * 9;
        ctx.globalAlpha = 0.45 + 0.2 * ring;
        ctx.fillStyle = ring ? HW_FOAM2 : HW_FOAM;
        ctx.fillRect(R(cx + Math.cos(a) * rr * 1.3 - 3), R(cy + Math.sin(a) * rr * 0.8 - 1), 6, 2);
        // its trailing arc, a little behind
        const a2 = a + 0.35 * s;
        ctx.globalAlpha *= 0.5;
        ctx.fillRect(R(cx + Math.cos(a2) * rr * 1.3 - 2), R(cy + Math.sin(a2) * rr * 0.8 - 1), 4, 2);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // the boil where the chute lands, spilling a little way into the basin
    for (let k = 0; k < 7; k++) {
      const x = 272 + k * 9 + 3 * Math.sin(T * 6 + k * 2), y = yFoot + 13 + 3 * Math.sin(T * 8 + k);
      ctx.globalAlpha = 0.55; ctx.fillStyle = HW_FOAM2;
      ctx.beginPath(); ctx.ellipse(x, y, 6, 3, 0, 0, TAU); ctx.fill();
    }
    for (let k = 0; k < 10; k++) {
      const x = 264 + k * 8 + 3 * Math.sin(T * 7 + k), y = yFoot + 5 + 3 * Math.sin(T * 9 + k * 1.3);
      const rx = 6 + 3 * hwHash(k + Math.floor(T * 8)), ry = 3 + 2 * hwHash(k + 30 + Math.floor(T * 8));
      ctx.globalAlpha = 0.75 + 0.2 * Math.sin(T * 11 + k);
      ctx.fillStyle = k % 2 ? HW_FOAM : HW_FOAM2;
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // --- the river below, in spate between its banks
  if (front > 0 && m) {
    // the channel: between the wing walls, then the river (running a little over its banks)
    const ch = d => d > B.out ? m.basinIn(d) : [m.riverX(d), m.riverW(d) + 3];
    const dTop = B.sill, dLow = Math.max(G.rcam - 30, dTop - front);
    const L = [], Rt = [];
    for (let d = dTop; d >= dLow - 0.01; d -= 8) {
      const dd = Math.max(d, dLow), [cx, w] = ch(dd);
      L.push([cx - w, groundY(dd)]); Rt.push([cx + w, groundY(dd)]);
    }
    const yTopR = groundY(dTop), yLowR = groundY(dLow);
    const poly = new Path2D();
    L.forEach(([x, y], i) => (i ? poly.lineTo(x, y) : poly.moveTo(x, y)));
    for (let i = Rt.length - 1; i >= 0; i--) poly.lineTo(Rt[i][0], Rt[i][1]);
    poly.closePath();
    ctx.fillStyle = HW_SPATE; ctx.fill(poly);
    ctx.save(); ctx.clip(poly);
    const span = Math.max(1, yLowR - yTopR), at = y => groundY(0) - y;   // screen y back to ground distance
    // the current: streaks running downstream
    for (let i = 0; i < 46; i++) {
      const sp = 150 + hwHash(i + 200) * 110, len = 6 + R(hwHash(i + 240) * 10);
      const y = yTopR + ((T * sp + hwHash(i + 280) * 400) % span), d = at(y), [cx, w] = ch(d);
      const x = cx + (hwHash(i + 320) * 2 - 1) * (w - 6);
      ctx.fillStyle = i % 4 ? 'rgba(150,182,188,0.5)' : 'rgba(232,226,204,0.8)';
      ctx.fillRect(R(x), R(y), 2, len);
    }
    // standing waves: chevrons pointing downstream
    for (let i = 0; i < 9; i++) {
      const y = yTopR + 14 + ((i * 47 + T * 40) % span), d = at(y), [cx, w] = ch(d), hw = Math.min(w, 44) * 0.55;
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = HW_FOAM2; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - hw, y - 5); ctx.lineTo(cx, y + 2); ctx.lineTo(cx + hw, y - 5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // white water breaking along both banks
    for (let y = yTopR; y < yLowR; y += 5) {
      const d = at(y), [cx, w] = ch(d);
      for (const s of [-1, 1]) {
        const fl = hwHash(R(y) * 5 + s * 13 + Math.floor(T * 10));
        if (fl < 0.3) continue;
        ctx.fillStyle = fl > 0.7 ? HW_FOAM : HW_FOAM2;
        ctx.fillRect(R(cx + s * (w - 2) - (s > 0 ? 4 : 0)), R(y), 4, 4);
      }
    }
    ctx.restore();
    // the flood front, still running on down the valley
    if (dLow > G.rcam - 30) {
      const [cx, w0] = ch(dLow), w = w0 + 3;
      for (let x = cx - w; x < cx + w; x += 4) {
        const fl = 0.5 + 0.5 * Math.sin(T * 13 + x);
        ctx.globalAlpha = 0.6 + 0.35 * fl;
        ctx.fillStyle = fl > 0.5 ? HW_FOAM : HW_FOAM2;
        ctx.fillRect(R(x), R(yLowR - 3 - fl * 2), 4, 4 + R(fl * 2));
      }
      ctx.globalAlpha = 1;
    }
  }
  // the pool pouring over its end sill in a white line, wall to wall
  if (fillB >= 1) {
    const ys = groundY(B.d0);
    for (let x = BL; x < BR; x += 4) {
      const fl = 0.5 + 0.5 * Math.sin(T * 12 + x * 0.8);
      ctx.fillStyle = fl > 0.45 ? HW_FOAM : HW_FOAM2;
      ctx.fillRect(x, R(ys - 2), 4, 4 + R(fl * 3));
    }
  }
}

// brackets closing on your jet while a lock builds
function highwaterDrawHud(ctx, G) {
  const lock = G.radarLock || 0, p = G.player;
  if (lock <= 0.02 || !p.alive) return;
  const k = PX, px = Math.round(p.x * k), py = Math.round(p.y * k);
  const blink = Math.floor(G.t * 10) % 2 === 0, r = Math.round(17 - 9 * lock), len = 4;
  const col = lock > 0.7 ? (blink ? PC.redHi : PC.amber) : PC.amber;
  ctx.fillStyle = col;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = px + sx * r, y = py + sy * r;
    ctx.fillRect(sx > 0 ? x - len + 1 : x, y, len, 1);
    ctx.fillRect(x, sy > 0 ? y - len + 1 : y, 1, len);
  }
  if (lock > 0.45) Font.draw(ctx, 'LOCK', px, py - r - 9, col, { align: 'center' });
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots comes into view
// during them (no shooters at 830-1950, 6300-6950, 9500-10150).
// ---------------------------------------------------------------------------
function placeHighwater(m, seed) {
  const R = makeRng(seed ^ 0x6a09e667);
  const { add, place, finish } = groundPlacer(m);
  const onBank = (d, lo, hi) => {
    const s = R.chance(0.5) ? -1 : 1;
    return clamp(m.riverX(d) + s * (m.riverW(d) + R.range(lo, hi)), m.floorL(d) + 40, m.floorR(d) - 40);
  };
  const convoy = (d0, kinds) => kinds.forEach((k, i) => add(k, 0, d0 + i * 50, { road: true, dir: -1, speed: 14, lane: i % 2 ? 5 : -5, tag: 'convoy' }));
  const boat = d => add('boat', m.riverX(d) + R.range(-8, 8), d, { moored: true });

  // --- the Ash valley
  for (const [k, d] of [['aa', 2050], ['bunker', 2350], ['flak', 2750], ['aa', 3050]]) place(k, onBank(d, 40, 200), d);
  for (const d of [2200, 2900]) boat(d);
  convoy(2400, ['truck', 'tank', 'truck', 'truck']);

  // --- the first Lattice site, on its own
  place('rsam', onBank(HW.SAM1, 60, 160), HW.SAM1, { tag: 'sams' });

  // --- the Lattice: radar SAMs, two control radars, guns between them
  const sams = [[150, 3950], [470, 4200], [250, 4480], [520, 4760], [110, 5050], [390, 5330], [190, 5650], [470, 5980]];
  for (const [x, d] of sams) place('rsam', x, d, { tag: 'sams' });
  place('lradar', 90, 4580, { tag: 'sams' });
  place('lradar', 510, 5480, { tag: 'sams' });
  for (const [k, x, d] of [['flak', 330, 4050], ['aa', 90, 4300], ['flak', 400, 4650], ['aa', 500, 5150], ['flak', 220, 5450], ['ftower', 120, 5800]]) place(k, x, d);
  place('htank', 330, 5000, { rot: Math.PI, trot: Math.PI });
  boat(4600);
  convoy(5000, ['scarrier', 'truck', 'htank', 'truck']);

  // --- Velmar station: the switchyard, the halls, the guns round them
  const Y = m.yard;
  for (let x = Y.x0 + 30; x < Y.x1; x += 60) for (let d = Y.d0 + 40; d < Y.d1; d += 80) {
    if ((x + d) % 3 === 0) continue;
    add('xformer', x + 14, d + 14, { tag: 'plant' });
  }
  for (const [hx, hd] of m.halls) add('hall', hx, hd, { tag: 'plant' });
  for (const [x, d] of [[110, 8250], [250, 8650]]) place('turbine', x, d, { tag: 'plant' });
  for (const [x, d] of [[480, 7250], [140, 7600], [330, 8900]]) place('rsam', x, d, { tag: 'sams' });
  for (const [k, x, d] of [['flak', 260, 7100], ['aa', 520, 7450], ['bunker', 220, 7900], ['flak', 450, 8350],
    ['ftower', 470, 8700], ['aa', 200, 9050]]) place(k, x, d);
  boat(7700);
  convoy(7550, ['truck', 'truck', 'flak', 'truck']);

  // --- the gorge below the dam
  for (const [k, x, d] of [['flak', 120, 9380], ['aa', 480, 9440]]) place(k, x, d);

  // --- the fortress on the crest (sleeps until the scroll stops)
  placeFortress(add);
  return finish();
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function highwaterScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the Ash valley
  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. You're in the Ash valley. Velmar is at the head of it, and every radar on the Kessel line runs on its power.");
  brief(40, 'varga', "The first Lattice site is ahead, on its own. Learn its beam there, before you meet the rest of them.");
  wave(1250, { type: 'column', x: 420, n: 5 });
  wave(1500, { type: 'sine', x: 200, n: 6 });
  wave(1750, { type: 'lancer', xs: [300] });
  wave(2000, { type: 'uturn', left: true, n: 5 });
  wave(2250, { type: 'hover', xs: [160, 440], drop: 'repair' });
  chat(2450, 'enemy', 'Lattice control to all sites: contact in the Ash valley, low and fast. Radars on!');
  wave(2500, { type: 'cross', left: false, n: 6 });
  chat(2750, 'tinker', "That's the first site, Lead. Hear the tone climb? Get out of the beam, or kill it before the tone goes solid.");
  wave(3100, { type: 'vulture', xs: [300] });

  // --- the Lattice
  wave(3400, { type: 'transport', x: 420, drop: 'credits' });
  wave(3600, { type: 'column', x: 180, n: 5 });
  wave(3800, { type: 'lancer', xs: [180, 420] });
  wave(4100, { type: 'bomber', x: 300, escorts: true });
  chat(4300, 'enemy', 'Lattice control, the intruder is in sector four! All sites, track and fire!');
  wave(4400, { type: 'uturn', left: false, n: 5 });
  wave(4700, { type: 'vulture', xs: [170, 430], drop: 'repair' });
  wave(5000, { type: 'transport', x: 200, drop: 'credits', escorts: true });
  wave(5200, { type: 'sine', x: 400, n: 6 });
  brief(5500, 'varga', "That's the Lattice broken open, Kestrel. Velmar station is next: the turbine halls at the foot of the pipes, the switchyard across the river. Burn all of it.");

  // --- Velmar station
  wave(6150, { type: 'cross', left: true, n: 6 });
  wave(6400, { type: 'lancer', xs: [160, 440] });
  wave(6650, { type: 'hover', xs: [200, 400], drop: 'repair' });
  chat(6900, 'enemy', 'Velmar station, they are over the switchyard! Flak, flak!');
  wave(6950, { type: 'bomber', x: 420, escorts: true });
  wave(7250, { type: 'vulture', xs: [300] });
  wave(7700, { type: 'uturn', left: true, n: 5 });
  wave(7950, { type: 'lancer', xs: [150, 450] });
  wave(8250, { type: 'sine', x: 300, n: 6 });
  brief(8700, 'tinker', "Lead, I'm hearing the dam garrison. There's a fortress on the crest: two radar masts, and the blockhouse between them is armored while they stand. Masts first.");
  wave(9350, { type: 'hover', xs: [200, 400], drop: 'repair' });
  S.push({ d: HW.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const HIGHWATER_OBJECTIVES = [
  { id: 'sams', label: 'Break the Lattice radar SAM belt', bonus: 300, frac: 0.7 },
  { id: 'plant', label: 'Wreck the Velmar power station', bonus: 300, frac: 0.7 },
  { id: 'convoy', label: 'Stop the convoys on the valley road', bonus: 150, frac: 0.6 },
  { id: 'boss', label: 'Silence the dam fortress', bonus: 1000, hidden: true, total: 1 },
];

const HIGHWATER_ZONES = [
  [0, 'Ash valley'], [HW.SAM1 - 500, 'The Lattice'], [HW.PLANT0 - 300, 'Velmar station'], [HW.DAM - 900, 'Velmar dam'],
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function highwaterInit(G) {
  G.fort = null; G.hwLattice = []; G.radarLock = 0; G.lockBeep = 0;
}
function highwaterUpdate(G, dt) {
  const L = [], hz = [];
  let lock = 0;
  for (const o of G.ground) {
    if (o.dead || !o.active) continue;
    if (o.kind === 'lradar') L.push(o);
    const cfg = RADAR_CFG[o.kind];
    if (!cfg || !o.scan) continue;
    hz.push({ cone: true, x: o.tx, y: o.ty, ang: o.scanAng, half: cfg.half, len: cfg.len });
    if (o.inside) lock = Math.max(lock, o.lock / cfg.lockT);
  }
  G.hwLattice = L; G.hazards = hz; G.radarLock = lock;
  G.lockBeep -= dt;
  if (lock > 0.02 && G.lockBeep <= 0) { Sfx.lock(lock); G.lockBeep = lerp(0.42, 0.08, lock); }
  if (G.fort) { G.fort.t += dt; if (G.fort.gates >= 0) G.fort.gates += dt; }
  // spray: a cloud hanging over the boil at the foot of the chute, thinner down over the basin
  if (G.fort && G.fort.gates > 0.4 && chance(dt * 6)) {
    const foot = chance(0.75);
    smokePuff(foot ? rand(258, 342) : rand(230, 370), groundY(HW.DAM - (foot ? 98 : 130)) + rand(-8, 10), rand(10, 18), { spr: SPR.steam, alpha: foot ? 0.24 : 0.12, vy: -5, life: rand(1.0, 1.6) });
  }
}
function highwaterStartBoss(G) {
  G.showBanner('WARNING', 'Fortress on the dam crest', 3, PC.redHi);
  G.targetScroll = 0;
  fortStart(G);
  fortEscorts(G);
  G.later(1.4, () => G.say('control', "That's the Velmar fortress. Those masts will lock you from anywhere on the screen. Take them down and the blockhouse is yours.", 'brief'));
}
