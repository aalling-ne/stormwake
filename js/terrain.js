'use strict';
// ---------------------------------------------------------------------------
// Terrain: a seeded map rendered lazily into 400-unit-tall chunk canvases at
// game resolution, then dithered onto the palette. Distance `d` grows
// northward; inside a chunk we draw at (x, -d). Craters and wrecks are painted
// straight into the chunks as decals, so they scroll with the ground for free.
// Each mission supplies its own map: `stops` (ground colour by distance),
// `paint` (everything on top of the ground) and `onWater` (for bomb splashes).
// This file holds the shared renderer and the Saltline map (channel, coast,
// farmland, river, depot, airfield, woods); anvil.js holds the Kessel map.
// ---------------------------------------------------------------------------

const Z = {
  COAST: 5400,      // shoreline baseline
  RIVER: 7700,      // Holloway river
  IND: 9450,        // Cinder Flats depot
  AIR: 12100,       // Greywater airfield
  AIR_END: 13850,
  BOSS: 14000,      // camera distance at which the boss shows up
  GEN_END: 22500,   // trees/lakes generated up to here
};
const CHUNK = 400, CHUNK_PAD = 24;
const TERRAIN_DITHER = 22;

const GROUND_STOPS = [
  [-1e9, [80, 88, 54]],
  [Z.IND - 350, [84, 88, 56]],
  [Z.IND + 250, [100, 92, 68]],
  [Z.AIR - 350, [94, 92, 66]],
  [Z.AIR + 50, [86, 94, 60]],
  [Z.AIR_END, [86, 94, 60]],
  [Z.AIR_END + 500, [56, 66, 42]],
  [1e9, [56, 66, 42]],
];
function stopColor(stops, d) {
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    if (d >= a && d <= b) return mixRgb(ca, cb, (d - a) / (b - a));
  }
  return stops[0][1];
}
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const FIELD_COLS = [
  ['#8a7f4c', '#9e925c'], ['#56663a', '#687a46'], ['#6b5539', '#7e6748'],
  ['#727c48', '#868f56'], ['#4c5a32', '#5c6b3c'], ['#857446', '#998756'],
];
const ROOFS = [['#8a4a33', '#663526'], ['#6c6b63', '#4f4e48'], ['#7d5b40', '#5c4330'], ['#8e4b34', '#693628']];
const TREE_COLS = [['#25311c', '#3b4a2a'], ['#2a3a20', '#46572f'], ['#1f2a17', '#344326'], ['#303f22', '#4e5f33']];

function distToPolyline(x, d, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ad] = pts[i], [bx, bd] = pts[i + 1];
    const vx = bx - ax, vd = bd - ad, l2 = vx * vx + vd * vd;
    const t = l2 ? clamp(((x - ax) * vx + (d - ad) * vd) / l2, 0, 1) : 0;
    const dd = dist2(x, d, ax + vx * t, ad + vd * t);
    if (dd < best) best = dd;
  }
  return Math.sqrt(best);
}

function makeBlob(R, x, d, r, n = 16, squash = 0.85) {
  const pts = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU, rr = r * (0.75 + 0.35 * R());
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr * squash]);
  }
  return { x, d, r, pts };
}
function blobPath(g, b, scale) {
  const P = b.pts.map(([px, pd]) => [b.x + px * scale, -(b.d + pd * scale)]);
  g.beginPath();
  const n = P.length;
  let mx = (P[n - 1][0] + P[0][0]) / 2, my = (P[n - 1][1] + P[0][1]) / 2;
  g.moveTo(mx, my);
  for (let i = 0; i < n; i++) {
    const a = P[i], b2 = P[(i + 1) % n];
    g.quadraticCurveTo(a[0], a[1], (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2);
  }
  g.closePath();
}

// ---------------------------------------------------------------------------
function generateSaltline(seed) {
  const R = makeRng(seed);
  const m = { seed, stops: GROUND_STOPS, paint: paintSaltline };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;
  m.shoreD = x => Z.COAST + 55 * Math.sin(x * 0.011 + p0) + 26 * Math.sin(x * 0.031 + 2.0) + 10 * Math.sin(x * 0.07 + 1);
  m.roadX = d => 300 + 105 * Math.sin(d * 0.00105 + p1) + 32 * Math.sin(d * 0.0037 + 1.3);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.riverD = x => Z.RIVER + 55 * Math.sin(x * 0.011 + p2) + 18 * Math.sin(x * 0.029 + 2.1);
  m.railBase = Z.IND + 760;
  m.railD = x => m.railBase + 22 * Math.sin(x * 0.006 + p1);

  m.road0 = m.shoreD(m.roadX(Z.COAST)) + 4;
  m.road1 = Z.AIR - 40;
  m.roadPts = [];
  for (let d = m.road0; d <= m.road1; d += 20) m.roadPts.push([m.roadX(d), d]);
  m.onRoad = (x, d, r) => d > m.road0 - 20 && d < m.road1 + 20 && Math.abs(x - m.roadX(d)) < 16 + r;

  // harbour pier at the start of the road
  m.dock = { x: m.roadX(m.road0), d0: m.road0 - 140, d1: m.road0 + 16, w: 36 };

  // bridge where the road crosses the river
  let bd = Z.RIVER;
  for (let i = 0; i < 8; i++) bd = m.riverD(m.roadX(bd));
  m.bridge = { x: m.roadX(bd), d: bd, a: Math.atan2(m.roadDX(bd), 1) };

  // side roads to the villages
  m.sideRoads = [];
  const side = (d0, dir) => {
    const x0 = m.roadX(d0), x1 = dir < 0 ? -40 : W + 40, pts = [];
    for (let t = 0; t <= 1.0001; t += 0.05) pts.push([lerp(x0, x1, t), d0 + 70 * Math.sin(t * 2.6) + t * 60]);
    m.sideRoads.push(pts);
  };
  const s1 = Z.COAST + 960, s2 = Z.RIVER + 910;
  side(s1, m.roadX(s1) > 300 ? -1 : 1);
  side(s2, m.roadX(s2) > 300 ? -1 : 1);

  // villages along the main road
  m.houses = [];
  const village = (d0, d1) => {
    for (let d = d0; d < d1; d += R.range(26, 38)) {
      for (const s of [-1, 1]) {
        if (R.chance(0.22)) continue;
        const w = R.range(14, 22), h = R.range(15, 22);
        m.houses.push({ x: m.roadX(d) + s * R.range(27, 46), d: d + R.range(-6, 6), w, h,
          a: Math.atan2(m.roadDX(d), 1) + R.range(-0.08, 0.08), col: R.pick(ROOFS) });
      }
    }
  };
  village(Z.COAST + 780, Z.COAST + 1140);
  village(Z.RIVER + 730, Z.RIVER + 1050);

  // islands in the channel, kept to the flanks
  m.islands = [];
  for (let d = 520 + R.range(0, 120); d < Z.COAST - 450; d += R.range(520, 720)) {
    const r = R.range(34, 58);
    const x = R.chance(0.5) ? R.range(40, 115) : R.range(485, 560);
    m.islands.push(makeBlob(R, x, d, r));
  }

  // fields
  m.fields = [];
  for (let tries = 0; m.fields.length < 56 && tries < 1600; tries++) {
    const d = R.range(Z.COAST + 100, Z.IND - 60), x = R.range(10, 590);
    const w = R.range(70, 150), h = R.range(55, 120), rad = Math.hypot(w, h) / 2;
    if (Math.abs(x - m.roadX(d)) < rad + 20) continue;
    if (Math.abs(d - m.riverD(x)) < rad + 46) continue;
    if (d - rad < m.shoreD(x) + 50) continue;
    if (m.fields.some(f => dist2(f.x, f.d, x, d) < ((f.rad + rad) * 0.8) ** 2)) continue;
    if (m.houses.some(hh => dist2(hh.x, hh.d, x, d) < (rad + 18) ** 2)) continue;
    if (m.sideRoads.some(sr => distToPolyline(x, d, sr) < rad + 10)) continue;
    m.fields.push({ x, d, w, h, rad, a: R.range(-0.22, 0.22), col: R.pick(FIELD_COLS), dir: R.chance(0.5) ? 0 : 1 });
  }

  // depot concrete pads
  m.pads = [];
  [[250, -1, 170, 120], [530, 1, 150, 160], [950, -1, 190, 140],
   [1250, 1, 170, 130], [1560, -1, 160, 150], [1890, 1, 150, 110]].forEach(([off, s, w, h]) => {
    const d = Z.IND + off, rx = m.roadX(d);
    let cx = clamp(rx + s * (w / 2 + 34), w / 2 + 8, W - w / 2 - 8);
    if (Math.abs(cx - rx) < w / 2 + 22) cx = clamp(rx - s * (w / 2 + 34), w / 2 + 8, W - w / 2 - 8);
    m.pads.push({ x: cx, d, w, h });
  });

  // airfield
  m.air = {
    x0: 26, x1: 574, d0: Z.AIR, d1: Z.AIR_END,
    runway: { x: 400, w: 58, d0: Z.AIR + 110, d1: Z.AIR_END - 90 },
    taxi: { x: 268, w: 22, d0: Z.AIR + 170, d1: Z.AIR_END - 150 },
    links: [Z.AIR + 200, Z.AIR + 930, Z.AIR_END - 180],
    apron: { x0: 66, x1: 250, d0: Z.AIR + 270, d1: Z.AIR_END - 320 },
  };

  // lakes in the north woods
  m.lakes = [];
  for (let d = Z.AIR_END + 900; d < Z.GEN_END; d += R.range(1300, 2100)) {
    m.lakes.push(makeBlob(R, R.range(80, 520), d, R.range(60, 120), 18, 0.7));
  }

  // trees
  const A = m.air;
  const blocked = (x, d, r) => {
    if (d < m.shoreD(x) + 28 + r) return true;
    if (m.onRoad(x, d, r + 1)) return true;
    if (Math.abs(d - m.riverD(x)) < 44 + r) return true;
    if (Math.abs(d - m.railD(x)) < 12 + r) return true;
    if (d < Z.IND + 100) {
      if (m.sideRoads.some(sr => distToPolyline(x, d, sr) < 11 + r)) return true;
      if (m.fields.some(f => dist2(f.x, f.d, x, d) < (Math.min(f.w, f.h) * 0.62 + r) ** 2)) return true;
      if (m.houses.some(hh => dist2(hh.x, hh.d, x, d) < (15 + r) ** 2)) return true;
    }
    if (m.pads.some(p => Math.abs(x - p.x) < p.w / 2 + 16 + r && Math.abs(d - p.d) < p.h / 2 + 16 + r)) return true;
    if (x > A.x0 - 8 - r && x < A.x1 + 8 + r && d > A.d0 - 8 - r && d < A.d1 + 8 + r) return true;
    if (m.lakes.some(l => dist2(l.x, l.d, x, d) < (l.r * 1.12 + r) ** 2)) return true;
    return false;
  };
  m.trees = [];
  const addClump = (cx, cd, rad, density) => {
    const n = Math.round(rad * density);
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, d = cd + Math.sin(a) * rr, r = R.range(5, 10.5);
      if (!blocked(x, d, r)) m.trees.push({ x, d, r, c: R.int(0, 3), o: R() * TAU });
    }
  };
  for (let d = Z.COAST; d < Z.GEN_END; ) {
    let gap, rad, dens;
    if (d < Z.IND) { gap = 85; rad = R.range(25, 80); dens = 0.45; }
    else if (d < Z.AIR) { gap = 200; rad = R.range(20, 55); dens = 0.35; }
    else if (d < Z.AIR_END) { gap = 120; rad = R.range(20, 50); dens = 0.5; }
    else { gap = 42; rad = R.range(40, 110); dens = 0.55; }
    addClump(R.range(-30, W + 30), d, rad, dens);
    d += gap * R.range(0.5, 1.5);
  }
  for (const isl of m.islands) {
    for (let i = 0; i < 10; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * isl.r * 0.45;
      m.trees.push({ x: isl.x + Math.cos(a) * rr, d: isl.d + Math.sin(a) * rr * 0.8, r: R.range(5, 9), c: R.int(0, 3), o: R() * TAU });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.onWater = (x, d) => d < m.shoreD(x) + 6 || Math.abs(d - m.riverD(x)) < 34;
  return m;
}

// ---------------------------------------------------------------------------
// Chunk renderer: vector drawing at game resolution, then dithered to palette.
// ---------------------------------------------------------------------------
function lowerBound(arr, d) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid].d < d) lo = mid + 1; else hi = mid; }
  return lo;
}

function renderChunk(m, k) {
  const s = PX;
  const d0 = k * CHUNK, d1 = d0 + CHUNK;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((W + CHUNK_PAD * 2) * s);
  canvas.height = Math.round(CHUNK * s);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.setTransform(s, 0, 0, s, CHUNK_PAD * s, s * d1);
  g.lineJoin = 'round';
  const X0 = -CHUNK_PAD, X1 = W + CHUNK_PAD;
  const near = (d, r) => d + r > d0 && d - r < d1;

  // 1. base ground
  const base = g.createLinearGradient(0, -d0, 0, -d1);
  for (let i = 0; i <= 4; i++) base.addColorStop(i / 4, rgb(stopColor(m.stops, lerp(d0, d1, i / 4))));
  g.fillStyle = base; g.fillRect(X0, -d1, X1 - X0, CHUNK);

  // 2. mottling + speckles (neighbour blocks included so edges are seamless)
  for (let j = k - 1; j <= k + 1 && !m.plain; j++) {
    const r = makeRng(hashSeed(m.seed, j, 7));
    for (let i = 0; i < 24; i++) {
      const x = r.range(X0, X1), d = j * CHUNK + r() * CHUNK, rad = r.range(30, 120), light = r() < 0.45, a = r.range(0.07, 0.16);
      if (!near(d, rad)) continue;
      const c = light ? '196,170,116' : '20,26,14';
      const rg = g.createRadialGradient(x, -d, 0, x, -d, rad);
      rg.addColorStop(0, `rgba(${c},${a})`); rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg; g.fillRect(x - rad, -d - rad, rad * 2, rad * 2);
    }
    const lightP = new Path2D(), darkP = new Path2D();
    for (let i = 0; i < 260; i++) {
      const x = r.range(X0, X1), d = j * CHUNK + r() * CHUNK, sz = r.range(2, 3.2), light = r() < 0.5;
      if (d < d0 - 3 || d > d1 + 3) continue;
      (light ? lightP : darkP).rect(Math.round(x / 2) * 2, -Math.round(d / 2) * 2, sz, sz);
    }
    g.fillStyle = 'rgba(196,170,116,0.16)'; g.fill(lightP);
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fill(darkP);
  }

  // 3. the mission's own features; it may hand back a pass to run after dithering
  const post = m.paint(g, { m, k, d0, d1, X0, X1, near });

  // to the palette, with ordered dithering
  pixelize(g, canvas.width, canvas.height, { dither: TERRAIN_DITHER });
  if (post) { g.setTransform(1, 0, 0, 1, 0, 0); post(g, d1, s); }
  return { canvas, g, d1 };
}

// Tree canopies (or scrub): shadows, canopies, highlights.
function paintTrees(g, trees, d0, d1, cols) {
  const i0 = lowerBound(trees, d0 - 16);
  const sh = new Path2D(), hi = new Path2D(), cans = cols.map(() => new Path2D()), tops = cols.map(() => new Path2D());
  for (let i = i0; i < trees.length && trees[i].d < d1 + 16; i++) {
    const t = trees[i], x = t.x, y = -t.d;
    sh.moveTo(x + 4 + t.r, y + 4); sh.arc(x + 4, y + 4, t.r, 0, TAU);
    cans[t.c].moveTo(x + t.r, y); cans[t.c].arc(x, y, t.r, 0, TAU);
    const ox = Math.cos(t.o) * t.r * 0.35, oy = Math.sin(t.o) * t.r * 0.35;
    tops[t.c].moveTo(x + ox + t.r * 0.6, y + oy); tops[t.c].arc(x + ox, y + oy, t.r * 0.6, 0, TAU);
    hi.moveTo(x - t.r * 0.3 + t.r * 0.35, y - t.r * 0.3); hi.arc(x - t.r * 0.3, y - t.r * 0.3, t.r * 0.35, 0, TAU);
  }
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(sh);
  cols.forEach((c, i) => { g.fillStyle = c[0]; g.fill(cans[i]); });
  cols.forEach((c, i) => { g.fillStyle = c[1]; g.fill(tops[i]); });
  g.fillStyle = 'rgba(140,147,90,0.3)'; g.fill(hi);
}

// Saltline: sea, coast, farmland, river, depot, airfield, woods.
function paintSaltline(g, c) {
  const { m, k, d0, d1, X0, X1, near } = c;
  const s = PX;

  // sea, shallows, beach, surf
  if (d0 < Z.COAST + 140) {
    const shore = new Path2D();
    shore.moveTo(X0, -m.shoreD(X0));
    for (let x = X0; x <= X1 + 8; x += 8) shore.lineTo(x, -m.shoreD(x));
    const water = new Path2D();
    water.moveTo(X0, -(d0 - 10));
    for (let x = X0; x <= X1 + 8; x += 8) water.lineTo(x, -m.shoreD(x));
    water.lineTo(X1 + 8, -(d0 - 10)); water.closePath();

    const beach = new Path2D();
    beach.moveTo(X0, -(d0 - 10));
    for (let x = X0; x <= X1 + 8; x += 8) beach.lineTo(x, -(m.shoreD(x) + 24 + 7 * Math.sin(x * 0.05)));
    beach.lineTo(X1 + 8, -(d0 - 10)); beach.closePath();
    g.fillStyle = '#a3895a'; g.fill(beach);
    g.strokeStyle = 'rgba(66,79,46,0.5)'; g.lineWidth = 6;
    g.stroke(beach);

    // deep water darkens toward open sea; mottled swell
    const wg = g.createLinearGradient(0, -(Z.COAST - 1400), 0, -(Z.COAST + 60));
    wg.addColorStop(0, '#334c52'); wg.addColorStop(0.7, '#3a565b'); wg.addColorStop(1, '#46625f');
    g.fillStyle = wg; g.fill(water);
    g.save(); g.clip(water);
    for (let j = k - 1; j <= k + 1; j++) {
      const r = makeRng(hashSeed(m.seed, j, 11));
      for (let i = 0; i < 10; i++) {
        const x = r.range(X0, X1), d = j * CHUNK + r() * CHUNK, rad = r.range(40, 110);
        if (!near(d, rad)) continue;
        const rg = g.createRadialGradient(x, -d, 0, x, -d, rad);
        rg.addColorStop(0, `rgba(${r() < 0.5 ? '19,28,34' : '95,124,121'},0.22)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x - rad, -d - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 70; i++) {
        const x = r.range(X0, X1), d = j * CHUNK + r() * CHUNK, len = r.range(8, 26), a = r.range(0.12, 0.3);
        if (!near(d, 4)) continue;
        g.strokeStyle = `rgba(123,149,140,${a})`; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, -d); g.quadraticCurveTo(x + len / 2, -d - 3, x + len, -d); g.stroke();
      }
    }
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(74,103,105,0.45)'; g.lineWidth = 80; g.stroke(shore);
    g.strokeStyle = 'rgba(95,124,121,0.45)'; g.lineWidth = 34; g.stroke(shore);
    g.restore();
    g.strokeStyle = 'rgba(102,76,52,0.6)'; g.lineWidth = 6; g.stroke(shore);
    g.strokeStyle = 'rgba(211,203,180,0.85)'; g.lineWidth = 2.4; g.stroke(shore);
    g.save(); g.translate(0, 10); g.setLineDash([14, 10]);
    g.strokeStyle = 'rgba(211,203,180,0.4)'; g.lineWidth = 2; g.stroke(shore);
    g.restore();
  }

  // islands
  for (const isl of m.islands) {
    if (!near(isl.d, isl.r * 1.6)) continue;
    blobPath(g, isl, 1.5); g.fillStyle = 'rgba(74,103,105,0.45)'; g.fill();
    blobPath(g, isl, 1.12); g.fillStyle = '#a3895a'; g.fill();
    g.strokeStyle = 'rgba(211,203,180,0.7)'; g.lineWidth = 2.2; g.stroke();
    blobPath(g, isl, 0.88); g.fillStyle = '#4c5a32'; g.fill();
  }

  // 4. fields
  for (const f of m.fields) {
    if (!near(f.d, f.rad)) continue;
    g.save(); g.translate(f.x, -f.d); g.rotate(f.a);
    g.fillStyle = f.col[0]; g.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
    g.beginPath(); g.rect(-f.w / 2, -f.h / 2, f.w, f.h); g.save(); g.clip();
    g.strokeStyle = f.col[1]; g.lineWidth = 2.4;
    g.beginPath();
    if (f.dir) for (let x = -f.w / 2 + 2; x < f.w / 2; x += 6) { g.moveTo(x, -f.h / 2); g.lineTo(x, f.h / 2); }
    else for (let y = -f.h / 2 + 2; y < f.h / 2; y += 6) { g.moveTo(-f.w / 2, y); g.lineTo(f.w / 2, y); }
    g.stroke(); g.restore();
    g.strokeStyle = 'rgba(29,38,22,0.75)'; g.lineWidth = 3; g.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
    g.restore();
  }

  // 5. railway across the depot
  if (near(m.railBase, 60)) {
    const rail = new Path2D();
    rail.moveTo(X0, -m.railD(X0));
    for (let x = X0; x <= X1 + 6; x += 6) rail.lineTo(x, -m.railD(x));
    g.strokeStyle = '#5c574e'; g.lineWidth = 16; g.stroke(rail);
    g.save(); g.setLineDash([2, 4]); g.strokeStyle = '#3b2d21'; g.lineWidth = 12; g.stroke(rail); g.restore();
    for (const off of [-3, 3]) {
      g.save(); g.translate(0, off); g.strokeStyle = '#88867b'; g.lineWidth = 2; g.stroke(rail); g.restore();
    }
  }

  // 6. roads
  const roadPath = pts => { const p = new Path2D(); p.moveTo(pts[0][0], -pts[0][1]); for (const [x, d] of pts) p.lineTo(x, -d); return p; };
  if (d1 > m.road0 - 50 && d0 < m.road1 + 50) {
    g.lineCap = 'butt';
    for (const sr of m.sideRoads) {
      const p = roadPath(sr);
      g.strokeStyle = '#6b5f45'; g.lineWidth = 18; g.stroke(p);
      g.strokeStyle = '#504a3e'; g.lineWidth = 12; g.stroke(p);
    }
    const p = roadPath(m.roadPts);
    g.strokeStyle = '#625843'; g.lineWidth = 28; g.stroke(p);
    g.strokeStyle = '#34352f'; g.lineWidth = 22; g.stroke(p);
    g.save(); g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.85)'; g.lineWidth = 2; g.stroke(p); g.restore();
  }

  // 7. river + bridge
  if (near(Z.RIVER, 140)) {
    const rv = new Path2D();
    rv.moveTo(X0 - 20, -m.riverD(X0 - 20));
    for (let x = X0 - 20; x <= X1 + 20; x += 8) rv.lineTo(x, -m.riverD(x));
    g.lineCap = 'butt';
    g.strokeStyle = '#5a4a33'; g.lineWidth = 88; g.stroke(rv);
    g.strokeStyle = '#22353e'; g.lineWidth = 66; g.stroke(rv);
    g.strokeStyle = 'rgba(56,84,90,0.6)'; g.lineWidth = 30; g.stroke(rv);
    g.save(); g.setLineDash([8, 22]); g.strokeStyle = 'rgba(123,149,140,0.35)'; g.lineWidth = 2;
    g.translate(0, -12); g.stroke(rv); g.translate(5, 22); g.stroke(rv); g.restore();
    const b = m.bridge;
    g.save(); g.translate(b.x, -b.d); g.rotate(b.a);
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(-14 + 6, -58 + 7, 28, 116);
    g.fillStyle = '#717068'; g.fillRect(-15, -58, 30, 116);
    g.fillStyle = '#383a35'; g.fillRect(-11, -58, 22, 116);
    g.strokeStyle = '#a09c8d'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-13.5, -58); g.lineTo(-13.5, 58); g.moveTo(13.5, -58); g.lineTo(13.5, 58); g.stroke();
    g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.85)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -58); g.lineTo(0, 58); g.stroke();
    g.restore();
  }

  // 8. harbour pier
  const dk = m.dock;
  if (d1 > dk.d0 - 20 && d0 < dk.d1 + 20) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(dk.x - dk.w / 2 + 5, -dk.d1 + 6, dk.w, dk.d1 - dk.d0);
    g.fillStyle = '#717068'; g.fillRect(dk.x - dk.w / 2, -dk.d1, dk.w, dk.d1 - dk.d0);
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2;
    for (let d = dk.d0 + 12; d < dk.d1; d += 14) { g.beginPath(); g.moveTo(dk.x - dk.w / 2, -d); g.lineTo(dk.x + dk.w / 2, -d); g.stroke(); }
    g.fillStyle = '#c79a2e';
    for (let d = dk.d0 + 8; d < dk.d1 - 30; d += 28) { g.fillRect(dk.x - dk.w / 2 + 2, -d, 4, 4); g.fillRect(dk.x + dk.w / 2 - 6, -d, 4, 4); }
  }

  // 9. depot pads
  for (const p of m.pads) {
    if (!near(p.d, p.h / 2 + 20)) continue;
    const x0 = p.x - p.w / 2, y0 = -p.d - p.h / 2;
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0 - 4, y0 - 4, p.w + 8, p.h + 8);
    g.fillStyle = '#6a685f'; g.fillRect(x0, y0, p.w, p.h);
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2;
    g.beginPath();
    for (let x = x0 + 24; x < x0 + p.w; x += 24) { g.moveTo(x, y0); g.lineTo(x, y0 + p.h); }
    for (let y = y0 + 24; y < y0 + p.h; y += 24) { g.moveTo(x0, y); g.lineTo(x0 + p.w, y); }
    g.stroke();
    const r = makeRng(hashSeed(m.seed, p.d | 0, 3));
    for (let i = 0; i < 7; i++) {
      const x = x0 + r() * p.w, y = y0 + r() * p.h, rr = r.range(6, 16);
      const rg = g.createRadialGradient(x, y, 0, x, y, rr);
      rg.addColorStop(0, r() < 0.3 ? 'rgba(90,33,22,0.45)' : 'rgba(27,29,26,0.5)'); rg.addColorStop(1, 'rgba(27,29,26,0)');
      g.fillStyle = rg; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    g.save(); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(27,29,26,0.75)'; g.lineWidth = 2;
    g.strokeRect(x0 - 10, y0 - 10, p.w + 20, p.h + 20); g.restore();
  }

  // 10. airfield
  const A = m.air;
  let runwayText = null;
  if (d1 > A.d0 - 20 && d0 < A.d1 + 20) {
    g.fillStyle = 'rgba(140,147,90,0.14)'; g.fillRect(A.x0, -A.d1, A.x1 - A.x0, A.d1 - A.d0);
    g.fillStyle = 'rgba(196,170,116,0.06)';
    for (let d = A.d0; d < A.d1; d += 80) g.fillRect(A.x0, -d - 40, A.x1 - A.x0, 40);
    const tw = A.taxi, rw = A.runway, ap = A.apron;
    g.fillStyle = '#3e3f39';
    for (const ld of A.links) g.fillRect(tw.x, -ld - 11, rw.x - tw.x, 22);
    g.fillRect(ap.x1 - 2, -(ap.d0 + ap.d1) / 2 - 11, tw.x - ap.x1 + 4, 22);
    g.fillRect(ap.x1 - 2, -ap.d0 - 40 - 11, tw.x - ap.x1 + 4, 22);
    g.fillRect(tw.x - tw.w / 2, -tw.d1, tw.w, tw.d1 - tw.d0);
    g.fillStyle = '#5c5d55'; g.fillRect(ap.x0, -ap.d1, ap.x1 - ap.x0, ap.d1 - ap.d0);
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.beginPath();
    for (let d = ap.d0 + 30; d < ap.d1; d += 30) { g.moveTo(ap.x0, -d); g.lineTo(ap.x1, -d); }
    g.stroke();
    g.strokeStyle = 'rgba(199,154,46,0.85)'; g.lineWidth = 2; g.beginPath();
    for (let d = ap.d0 + 70; d < ap.d1 - 40; d += 120) { g.moveTo(ap.x1 - 70, -d); g.lineTo(ap.x1 - 10, -d); }
    g.moveTo(tw.x, -tw.d0); g.lineTo(tw.x, -tw.d1);
    g.stroke();
    // runway
    g.fillStyle = '#33352f'; g.fillRect(rw.x - rw.w / 2, -rw.d1, rw.w, rw.d1 - rw.d0);
    g.fillStyle = 'rgba(14,15,13,0.35)';
    for (const dd of [rw.d0 + 220, rw.d1 - 220]) for (const o of [-10, 10]) g.fillRect(rw.x + o - 4, -dd - 90, 8, 180);
    g.strokeStyle = 'rgba(211,203,180,0.9)'; g.lineWidth = 2;
    g.strokeRect(rw.x - rw.w / 2 + 3, -rw.d1 + 3, rw.w - 6, rw.d1 - rw.d0 - 6);
    g.save(); g.setLineDash([22, 16]); g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(rw.x, -(rw.d0 + 90)); g.lineTo(rw.x, -(rw.d1 - 90)); g.stroke(); g.restore();
    g.fillStyle = 'rgba(211,203,180,0.9)';
    for (let i = 0; i < 8; i++) {
      const x = rw.x - rw.w / 2 + 6 + i * 6.4 + (i >= 4 ? 3 : 0);
      g.fillRect(x, -(rw.d0 + 36), 3.2, 26);
      g.fillRect(x, -(rw.d1 - 10), 3.2, 26);
    }
    runwayText = [['36', rw.x, rw.d0 + 54], ['18', rw.x, rw.d1 - 40]];
    g.save(); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(27,29,26,0.7)'; g.lineWidth = 2;
    g.strokeRect(A.x0, -A.d1, A.x1 - A.x0, A.d1 - A.d0); g.restore();
  }

  // 11. lakes
  for (const l of m.lakes) {
    if (!near(l.d, l.r * 1.4)) continue;
    blobPath(g, l, 1.12); g.fillStyle = '#5a4a33'; g.fill();
    blobPath(g, l, 1.0); g.fillStyle = '#22353e'; g.fill();
    blobPath(g, l, 0.7); g.fillStyle = 'rgba(56,84,90,0.55)'; g.fill();
  }

  // 12. houses
  for (const h of m.houses) {
    if (!near(h.d, 22)) continue;
    g.save(); g.translate(h.x, -h.d); g.rotate(h.a);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-h.w / 2 + 3, -h.h / 2 + 4, h.w, h.h);
    g.fillStyle = h.col[0]; g.fillRect(-h.w / 2, -h.h / 2, h.w, h.h / 2);
    g.fillStyle = h.col[1]; g.fillRect(-h.w / 2, 0, h.w, h.h / 2);
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.4; g.strokeRect(-h.w / 2, -h.h / 2, h.w, h.h);
    g.restore();
  }

  // 13. trees
  paintTrees(g, m.trees, d0, d1, TREE_COLS);

  // runway numbers in the bitmap font (after dithering so they stay crisp)
  if (!runwayText) return null;
  return (g2, cd1, sc) => {
    for (const [txt, x, d] of runwayText) {
      if (!near(d, 10)) continue;
      Font.draw(g2, txt, (x + CHUNK_PAD) * sc, (cd1 - d) * sc - 7, PC.bone, { align: 'center', scale: 2, shadow: false });
    }
  };
}

// ---------------------------------------------------------------------------
const Terrain = {
  map: null, chunks: new Map(), decals: new Map(),

  init(map) {
    this.map = map; this.chunks.clear(); this.decals.clear(); this.lastCam = undefined;
  },
  get(k) {
    let c = this.chunks.get(k);
    if (!c) {
      c = renderChunk(this.map, k);
      this.chunks.set(k, c);
      for (const dc of this.decals.get(k) || []) paintDecal(c, dc);
    }
    return c;
  },
  // cam must be pixel-snapped (Game.rcam) so chunks land on whole pixels
  draw(ctx, cam) {
    const k0 = Math.floor((cam - 40) / CHUNK), k1 = Math.floor((cam + H + 40) / CHUNK);
    for (let k = k0; k <= k1; k++) {
      const c = this.get(k);
      const top = H - ((k + 1) * CHUNK - cam);
      ctx.drawImage(c.canvas, -CHUNK_PAD, top, W + CHUNK_PAD * 2, CHUNK);
    }
    if (!this.chunks.has(k1 + 1)) this.get(k1 + 1);   // stay one chunk ahead
    // (and one behind when the screen is backing up)
    if (this.lastCam !== undefined && cam < this.lastCam && !this.chunks.has(k0 - 1)) this.get(k0 - 1);
    this.lastCam = cam;
    // chunks left behind are dropped; their craters and wrecks are kept a
    // while, so a screen that backs up finds them again
    for (const k of this.chunks.keys()) if (k < k0 - 2) this.chunks.delete(k);
    for (const k of this.decals.keys()) if (k < k0 - 14) this.decals.delete(k);
  },
  decal(x, d, r, fn) {
    const dc = { x, d, r, fn };
    const k0 = Math.floor((d - r) / CHUNK), k1 = Math.floor((d + r) / CHUNK);
    for (let k = k0; k <= k1; k++) {
      if (!this.decals.has(k)) this.decals.set(k, []);
      this.decals.get(k).push(dc);
      const c = this.chunks.get(k);
      if (c) paintDecal(c, dc);
    }
  },
};

function paintDecal(c, dc) {
  const g = c.g, s = PX;
  g.save();
  g.setTransform(s, 0, 0, s, CHUNK_PAD * s, s * c.d1);
  dc.fn(g, dc.x, -dc.d);
  g.restore();
  // re-snap just the touched area
  const x0 = Math.max(0, Math.floor((dc.x + CHUNK_PAD - dc.r) * s)), y0 = Math.max(0, Math.floor((c.d1 - dc.d - dc.r) * s));
  const x1 = Math.min(c.canvas.width, Math.ceil((dc.x + CHUNK_PAD + dc.r) * s)), y1 = Math.min(c.canvas.height, Math.ceil((c.d1 - dc.d + dc.r) * s));
  pixelize(g, x1 - x0, y1 - y0, { x: x0, y: y0, dither: TERRAIN_DITHER });
}

// ---- decal painters -------------------------------------------------------
function decalCrater(r, seed = Math.random() * 1e9) {
  return (g, x, y) => {
    const R = makeRng(seed | 0);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(14,10,6,0.85)');
    gr.addColorStop(0.45, 'rgba(26,19,11,0.55)');
    gr.addColorStop(1, 'rgba(26,19,11,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(20,15,10,0.8)';
    for (let i = 0; i < r * 0.6; i++) {
      const a = R() * TAU, rr = R() * r * 0.9, s = R.range(2, 3.5);
      g.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr, s, s);
    }
  };
}
function decalWreck(spr, rot, r) {
  const crater = decalCrater(r);
  return (g, x, y) => {
    crater(g, x, y);
    const img = spr.variant(spr.get(rot), 'dark');
    const w = img.width / PX, h = img.height / PX;
    g.globalAlpha = 0.9;
    g.drawImage(img, Math.round((x - w / 2) / 2) * 2, Math.round((y - h / 2) / 2) * 2, w, h);
    g.globalAlpha = 1;
  };
}
function decalSlick(r) {
  return (g, x, y) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(8,12,14,0.6)'); gr.addColorStop(1, 'rgba(8,12,14,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(40,40,36,0.8)';
    for (let i = 0; i < 10; i++) g.fillRect(x + rand(-r, r) * 0.6, y + rand(-r, r) * 0.5, rand(2, 4), 2);
  };
}
