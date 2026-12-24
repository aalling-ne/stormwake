'use strict';
// ---------------------------------------------------------------------------
// Land: what the countryside maps are made of. A map (saltline.js,
// holloway.js...) lays out its own ground with these pieces, then paints it
// pixel by pixel from distances: how far to the shore, the river, the road.
//
//   landTools     props, patches and links, and what is already standing where
//   parcelGrid    fields in columns beside a road; dressParcels plants them
//   landVillage   houses along a road, with gardens; landFarm a farmyard
//   landPainter   pixel painters for sea, sand, rivers and fields
//   landPatches, landRoads, landCraters   passes over the painted ground
//   landSites     where guns may be dug in; airfieldPlan and paintAirfield, Greywater
//
// Fields are laid out in road coordinates: u, how far to one side of the
// road, and d (v). So hedges, rows and gardens all bend with it.
// ---------------------------------------------------------------------------

const CROPS = ['wheat', 'wheat', 'stubble', 'plough', 'greens', 'beet', 'hay', 'pasture', 'pasture', 'rough'];
const OPEN_GROUND = { pasture: 1, rough: 1, stubble: 1, hay: 1, plough: 1 };   // ground a gun can be dug into

// The lists every land map keeps, and the functions that add to them.
function landTools(m) {
  m.props = []; m.solid = []; m.patches = []; m.links = []; m.worn = []; m.lanes = m.lanes || [];
  const T = {
    solid: (x, d, r) => m.solid.push({ x, d, r }),
    prop: (k, v, a, x, d, r = 0) => { m.props.push({ k, v, a, x, d }); if (r) T.solid(x, d, r); },
    patch: (mat, x0, x1, d0, d1, o = {}) => m.patches.push(Object.assign({ mat, x0, x1, d0, d1, c: 6, n: 8 }, o)),
    link: (kind, w, ax, ad, bx, bd) => m.links.push({ kind, w, ax, ad, bx, bd }),
    isFree: (x, d, r) => m.solid.every(s => dist2(s.x, s.d, x, d) > (s.r + r) ** 2),
    onLane: (x, d, r) => m.lanes.some(l => (x - l.x0) * l.dir > -r && Math.abs(d - l.at(x)) * l.f(x) < 8 + r),
    onLink: (x, d, r) => m.links.some(l => l.kind !== 'runway' && segDist(l, x, d) < l.w / 2 + r),
  };
  return T;
}
// a lane from the road at d0 off to the edge of the map
function landLane(roadX, d0, dir, bend = 70, rise = 60) {
  const x0 = roadX(d0), x1 = dir < 0 ? -60 : W + 60;
  const at = x => { const t = (x - x0) / (x1 - x0); return d0 + bend * Math.sin(t * 2.6) + t * rise; };
  return { x0, x1, dir, d0, at, f: x => 1 / Math.hypot(1, (at(x + 2) - at(x - 2)) / 4) };
}

// Fields beside a road. o: { x: the road, s: which side (±1), d0, d1, u0: where
// they start, n: columns, wide: [lo, hi], long: [lo, hi], max(d): how far out
// they may run, gaps: [[v0, v1]...] left for villages in the first column,
// type(v, c, prev): what grows there, if it is to be anything special }
function parcelGrid(R, o) {
  const G = { x: o.x, s: o.s, d0: o.d0, d1: o.d1, u0: o.u0 || 19, max: o.max, cols: [] };
  const n = o.n || 3, wide = o.wide || [118, 158], long = o.long || [135, 215];
  let u0 = G.u0;
  for (let c = 0; c < n; c++) {
    const u1 = c === n - 1 ? 640 : u0 + R.range(wide[0], wide[1]), ps = [];
    const cuts = c === 0 && o.gaps ? [o.d0, ...o.gaps.flat(), o.d1] : [o.d0 - (c ? R.range(0, 90) : 0), o.d1];
    for (let q = 0; q < cuts.length - 1; q++) {
      const a = cuts[q], b = cuts[q + 1];
      if (q % 2) { ps.push({ s: o.s, c, u0, u1, v0: a, v1: b, type: 'village' }); continue; }
      const k = Math.max(1, Math.round((b - a) / R.range(long[0], long[1])));
      for (let i = 0, v = a; i < k; i++) {
        const v1 = i === k - 1 ? b : a + (b - a) * (i + 1 + R.range(-0.22, 0.22)) / k, prev = ps.length ? ps[ps.length - 1].type : '';
        let type;
        do type = R.pick(CROPS); while (type === prev);
        const q2 = R();
        if (c > 0 && q2 < 0.2) type = 'wood'; else if (q2 > 0.9) type = 'orchard';
        type = (o.type && o.type((v + v1) / 2, c, prev, type)) || type;
        ps.push({ s: o.s, c, u0, u1, v0: v, v1, type, along: R.chance(0.5), seed: R.int(0, 999), edgeV: R() < 0.24 ? 'track' : R() < 0.8 ? 'hedge' : '', edgeU: R() < 0.2 ? 'track' : R() < 0.8 ? 'hedge' : '' });
        v = v1;
      }
    }
    G.cols.push({ u0, u1, ps });
    u0 = u1;
  }
  return G;
}
// the field at (x, d) and how far out from its road that is: [parcel, u], or null
function parcelIn(grids, x, d) {
  for (const G of grids) {
    if (d < G.d0 || d >= G.d1) continue;
    const u = (x - G.x(d)) * G.s;
    if (u < 0 || (G.max && u > G.max(d))) continue;
    for (const col of G.cols) if (u >= col.u0 && u < col.u1) { const p = col.ps.find(q => d >= q.v0 && d < q.v1); return p ? [p, u] : null; }
  }
  return null;
}

// Hedges, woods, orchards, bales and stock. blocked(x, d, r): not here.
function dressParcels(m, R, grids, blocked) {
  for (const G of grids) for (const col of G.cols) for (const p of col.ps) {
    if (p.type === 'village') continue;
    const at = (u, v) => [G.x(v) + G.s * u, v];
    const gate = R.range(0.2, 0.8);
    const off = (x, r = 24) => x < -r || x > W + r, out = (u, v) => G.max && u > G.max(v);
    if (p.edgeV === 'hedge') for (let u = p.u0 + 4; u < Math.min(p.u1, 610); u += R.range(6, 8.5)) {
      const [x, d] = at(u, p.v1); if (off(x) || out(u, d) || Math.abs((u - p.u0) / (Math.min(p.u1, 400) - p.u0) - gate) < 0.05) continue;
      if (!blocked(x, d, 5)) landHedge(m, R, x, d);
    }
    if (p.edgeU === 'hedge' && col.u1 < 600) for (let v = p.v0 + 4; v < p.v1; v += R.range(6, 8.5)) {
      const [x, d] = at(p.u1, v); if (off(x) || out(p.u1, d) || Math.abs((v - p.v0) / (p.v1 - p.v0) - gate) < 0.05) continue;
      if (!blocked(x, d, 5)) landHedge(m, R, x, d);
    }
    const fill = (step, mar, fn) => {
      for (let v = p.v0 + mar; v < p.v1 - mar + 2; v += step) for (let u = p.u0 + mar; u < p.u1 - mar + 2; u += step) { const [x, d] = at(u, v); if (!off(x) && !out(u, v)) fn(x, d); }
    };
    if (p.type === 'wood') fill(13, 7, (x, d) => { x += R.range(-5, 5); d += R.range(-5, 5); const r = R.range(7, 12.5); if (!blocked(x, d, r * 0.7)) landTree(m, R, x, d, r, 0.12); });
    else if (p.type === 'orchard') fill(18, 13, (x, d) => { if (!blocked(x, d, 7) && !R.chance(0.06)) m.props.push({ k: 'oak', r: 6.5, v: R.int(0, 3), m: 'leafB', x, d }); });
    else if (p.type === 'stubble') fill(38, 22, (x, d) => { x += R.range(-8, 8); d += R.range(-8, 8); if (R.chance(0.4) && !blocked(x, d, 5)) m.props.push({ k: 'bale', v: 0, a: R.range(-0.8, 0.8), x, d }); });
    else if (p.type === 'pasture') fill(24, 16, (x, d) => { x += R.range(-10, 10); d += R.range(-10, 10); const q = R(); if (q < 0.2 && !blocked(x, d, 5)) m.props.push({ k: 'cow', v: R.int(0, 3), a: R() * TAU, x, d }); else if (q > 0.965 && !blocked(x, d, 9)) landTree(m, R, x, d, R.range(9, 13), 0); });
    else if (p.type === 'rough') fill(26, 14, (x, d) => { x += R.range(-10, 10); d += R.range(-10, 10); if (R.chance(0.35) && !blocked(x, d, 6)) (R.chance(0.7) ? landHedge(m, R, x, d) : landTree(m, R, x, d, R.range(6, 10), 0)); });
  }
}

// Houses along a road with gardens behind. o: { x: the road, a: its heading,
// v0, v1, sides, v: roof style, big: chance of a terrace or shops, ruin:
// chance a house is burnt out, church: { s: side, v: where, k: style },
// fits(x, d, r): whether a house may stand there }
function landVillage(m, R, T, o) {
  const at = (s, u, v) => [o.x(v) + s * u, v], C = o.church, fits = o.fits || (() => true), ruin = () => o.ruin && R.chance(o.ruin);
  if (C) {
    T.prop(C.ruin ? 'churchruin' : 'church', C.k, o.a(C.v) + (C.s > 0 ? -Math.PI / 2 : Math.PI / 2), ...at(C.s, 86, C.v), 46);
    T.patch('lawn', 34, 142, C.v - 46, C.v + 46, { uv: C.s, road: o.x, c: 10, n: 4 });
    for (let i = 0; i < 9; i++) { const [x, d] = at(C.s, R.range(44, 132), C.v + R.pick([-36, 36]) + R.range(-6, 6)); if (T.isFree(x, d, 4) && fits(x, d, 5)) landTree(m, R, x, d, R.range(6, 9), 0.7); }
  }
  for (const s of o.sides || [-1, 1]) {
    for (let v = o.v0 + 26; v < o.v1 - 20;) {
      const big = o.big && R.chance(o.big), k = big ? R.pick(['terrace', 'block', 'terrace']) : 'house';
      const vv = R.int(0, 11), half = k === 'terrace' ? (3 + vv % 3) * 10 : k === 'block' ? 24 : 20;
      const vc = v + half - 20;
      v += half * 2 + R.range(8, 16);
      if (vc + half > o.v1 - 6) break;
      const [x, d] = at(s, k === 'house' ? R.range(37, 44) : 42, vc);
      if (C && s === C.s && Math.abs(vc - C.v) < 50 + half) continue;
      if (T.onLane(x, d, half + 4) || !T.isFree(x, d, half) || !fits(x, d, half * 0.8)) continue;
      const gone = ruin();
      T.prop(gone ? 'ruin' : k, vv, o.a(vc) + (R.chance(0.5) ? Math.PI : 0) + (k === 'house' && R.chance(0.2) ? Math.PI / 2 : 0), x, d, half);
      if (gone) T.patch('ash', 24, 62, vc - half + 2, vc + half - 2, { uv: s, road: o.x, c: 14, n: 16 });
      // the plot behind it
      const g0 = 62, g1 = R.range(98, 126), w = half + 3, open = (x2, d2) => T.onLane(x2, d2, 6) || !fits(x2, d2, 3);
      if (!fits(...at(s, g1, vc), 8)) continue;
      T.patch(gone ? 'earth' : R.pick(['lawn', 'lawn', 'veg', 'veg', 'earth']), g0, g1, vc - w + 2, vc + w - 2, { uv: s, road: o.x, c: 2, n: 2, seed: vv });
      for (let u = g0; u < g1 + 4; u += 7) gardenHedge(m, R, ...at(s, u, vc + w), open);
      for (let q = -w; q < w; q += 7) gardenHedge(m, R, ...at(s, g1 + 4, vc + q), open);
      const [gx, gd] = at(s, R.range(74, 92), vc + R.range(-10, 10));
      if (R.chance(0.45) && !T.onLane(gx, gd, 16)) T.prop('shedbox', R.int(0, 2), o.a(vc) + (R.chance(0.5) ? 0 : Math.PI / 2), gx, gd, 10);
      else for (let i = 0; i < 2; i++) { const [tx, td] = at(s, R.range(68, g1 - 6), vc + R.range(-14, 14)); if (!T.onLane(tx, td, 12)) landTree(m, R, tx, td, R.range(6, 9), 0); }
      if (R.chance(0.3)) T.prop('car', R.int(0, 4), o.a(vc) + 0.05, ...at(s, 20.5, vc + R.range(-14, 14)));
    }
  }
}

// A farmyard on a parcel beside its road: barns, a house, a silo, a drive.
function landFarm(m, R, T, G, p, roadA) {
  const vc = (p.v0 + p.v1) / 2, at = (u, v) => [G.x(v) + G.s * u, v];
  p.type = 'farm';
  const a = roadA(vc), P = (k, vr, da, u, dv, r) => T.prop(k, vr, a + da, ...at(u, vc + dv), r);
  T.patch('yard', 40, 128, vc - 50, vc + 50, { uv: G.s, road: G.x, c: 14, n: 12 });
  T.link('dirt', 11, G.x(vc - 4), vc - 4, ...at(72, vc - 4));
  P('barn', R.int(0, 3), 0, 104, 14, 34);
  P('house', R.int(0, 11), Math.PI / 2, 60, 32, 22);
  P(R.chance(0.5) ? 'longbarn' : 'barn', R.int(0, 3), Math.PI / 2, 74, -38, 30);
  if (R.chance(0.7)) T.prop('silo', R.int(0, 1), 0, ...at(122, vc - 26), 16); else P('haystack', 0, 0.2, 118, -28, 14);
  P('tractor', R.int(0, 1), R.range(-1, 1), 80, 2, 8); P('haystack', R.int(0, 1), 0, 48, -14, 10);
  for (let i = 0; i < 8; i++) { const [x, d] = at(R.range(36, 134), vc + R.pick([-1, 1]) * R.range(52, 60)); if (T.isFree(x, d, 6)) landTree(m, R, x, d, R.range(8, 12), 0); }
}

// blob with its outline kept as radii, so the ground shader can measure to it
function landBlob(R, x, d, r, squash = 0.85) {
  const n = 12, rr = [];
  for (let i = 0; i < n; i++) rr.push(r * R.range(0.74, 1.1));
  return { x, d, r, squash, rr };
}
// how far inside the blob (x, d) is; negative outside
function blobInside(b, x, d) {
  const dx = x - b.x, dy = (d - b.d) / b.squash, n = b.rr.length;
  let t = Math.atan2(dy, dx) / TAU * n; if (t < 0) t += n;
  const i = t | 0, f = t - i, u = f * f * (3 - 2 * f), a = b.rr[i % n], c = b.rr[(i + 1) % n];
  return a + (c - a) * u - Math.hypot(dx, dy);
}
const segDist = (l, x, d) => {
  const vx = l.bx - l.ax, vd = l.bd - l.ad, q = vx * vx + vd * vd, t = q ? clamp(((x - l.ax) * vx + (d - l.ad) * vd) / q, 0, 1) : 0;
  return Math.hypot(x - l.ax - vx * t, d - l.ad - vd * t);
};
function landTree(m, R, x, d, r, pines) {
  const pine = R() < pines;
  m.props.push({ k: pine ? 'pine' : 'oak', r: pine ? r * 0.92 : r, v: R.int(0, 3), m: pine ? R.pick(['pine', 'pineB']) : R.pick(['leaf', 'leaf', 'leafB', 'leafC']), x, d });
}
function landHedge(m, R, x, d) {
  if (R() < 0.09) landTree(m, R, x, d, R.range(7, 11), 0);
  else m.props.push({ k: 'bush', v: R.int(0, 13), a: 0, x: x + R.range(-1, 1), d: d + R.range(-1, 1) });
}
function gardenHedge(m, R, x, d, onLane) { if (!onLane(x, d, 6) && R() < 0.9) m.props.push({ k: 'bush', v: R.int(0, 5), a: 0, x, d }); }

const SEA_DEPTHS = [[2, [150, 176, 152]], [14, [112, 154, 138]], [36, [79, 126, 124]], [74, [60, 100, 104]], [140, [50, 80, 88]], [260, [46, 70, 78]]];
function seaColor(dep) {
  if (dep <= SEA_DEPTHS[0][0]) return SEA_DEPTHS[0][1];
  for (let i = 1; i < SEA_DEPTHS.length; i++) if (dep < SEA_DEPTHS[i][0]) { const a = SEA_DEPTHS[i - 1], b = SEA_DEPTHS[i]; return mixRgb(a[1], b[1], (dep - a[0]) / (b[0] - a[0])); }
  return SEA_DEPTHS[SEA_DEPTHS.length - 1][1];
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// What grows in a parcel: a = along the rows, b = across them. Returns [r, g, b].
function cropColor(p, a, b, x, d, n, gr) {
  const k = (gr - 0.5) * 12;
  switch (p.type) {
    case 'wheat': {
      const t = ((b % 6) + 6) % 6 < 2 ? -13 : 0, tram = ((b % 46) + 46) % 46, w = tram < 2 || (tram > 7 && tram < 9.5) ? -34 : 0, z = (n - 0.5) * 34 + k + t + w;
      return [176 + z, 154 + z, 92 + z * 0.8];
    }
    case 'stubble': { const s = Math.floor(b / 15) & 1 ? 9 : -9, z = s + k + (n - 0.5) * 22; return [156 + z, 142 + z, 88 + z * 0.8]; }
    case 'plough': { const q = ((b % 6) + 6) % 6, z = (q < 2 ? -20 : q < 4 ? 12 : 0) + k * 0.7 + (n - 0.5) * 30; return [98 + z, 79 + z, 57 + z * 0.8]; }
    case 'greens': { const q = ((b % 8) + 8) % 8, z = k + (n - 0.5) * 20; return q < 4.4 ? [86 + z, 110 + z, 54 + z] : [98 + z, 82 + z, 56 + z]; }
    case 'beet': { const q = ((b % 6) + 6) % 6, z = k + (n - 0.5) * 22 + (q < 2 ? -18 : q < 4 ? 9 : 0); return [68 + z, 90 + z, 46 + z * 0.8]; }
    case 'hay': { const s = Math.floor(b / 22) & 1 ? 8 : -7, z = s + k * 0.8 + (n - 0.5) * 18; return [124 + z, 136 + z, 74 + z]; }
    case 'orchard': { const z = k + (n - 0.5) * 24; return [104 + z, 118 + z, 64 + z]; }
    case 'wood': { const z = k + (n - 0.5) * 20; return [54 + z, 60 + z, 38 + z]; }
    case 'pasture': { const e = Noise.at(x / 1.2, d / 1.2), z = k + (e - 0.5) * 46; return e > 0.8 ? [128 + k, 122 + k, 78 + k] : [104 + z, 118 + z, 62 + z]; }
  }
  return null;   // rough, farm, village: leave the ground be
}

// Yards, gardens, concrete: { mat, x0, x1, d0, d1, c: corner, n: how ragged, uv: ±1 if measured from the road }
function patchColor(mat, x, d, q, n, gr, p, ex, ed) {
  const k = (gr - 0.5) * 14;
  switch (mat) {
    case 'yard': { const z = k + (n - 0.5) * 40 + (q > -4 ? -14 : 0) + (gr > 0.96 ? 22 : 0); return [126 + z, 112 + z, 84 + z]; }
    case 'earth': { const z = k * 0.7 + (n - 0.5) * 34; return [108 + z, 95 + z, 69 + z]; }
    case 'ash': { const z = k + (n - 0.5) * 34 + (gr > 0.95 ? 20 : 0); return [66 + z, 63 + z, 56 + z]; }
    case 'char': {    // a crop burnt where it stood: black rows, brown earth, straw the fire missed
      const w = Noise.at(x / 3.4 + 90, d / 3.4), row = (((ex % 9) + 9) % 9) < 4, z = k + (n - 0.5) * 24;
      if (w + (n - 0.5) * 0.5 > 0.66) return row ? [150 + z, 124 + z, 72 + z] : [116 + z, 92 + z, 58 + z];
      const b = smooth(0.34, 0.6, w); return [lerp(62, 96, b) + z + (row ? -9 : 5), lerp(57, 80, b) + z + (row ? -9 : 4), lerp(48, 56, b) + z + (row ? -8 : 3)];
    }
    case 'burnt': {   // a burnt building's floor, the stubs of its walls round it
      const z = k + (n - 0.5) * 30;
      if (q > -3.4) return (((x + d + 900) % 23) < 5 ? [70 + z, 66 + z, 58 + z] : [128 + z, 122 + z, 108 + z]);
      const beam = Math.abs(((x * 0.8 + d * 0.6 + n * 9 + 900) % 29) - 14) < 1.3 || Math.abs(((x * 0.5 - d * 0.9 + n * 7 + 1900) % 37) - 18) < 1.2;
      return beam ? [96 + z, 62 + z, 42 + z] : gr > 0.93 ? [104, 100, 90] : [48 + z, 46 + z, 41 + z];
    }
    case 'setts': { const row = Math.floor(d / 4) & 1, j = ((x + row * 3 + 900) % 6) < 1.2 || ((d % 4) + 4) % 4 < 1 ? -15 : 0, z = k * 1.1 + (n - 0.5) * 30 + j; return n > 0.78 ? [88 + z, 82 + z, 66 + z] : [116 + z, 111 + z, 98 + z]; }
    case 'cinder': { const z = k + (n - 0.5) * 34 + (gr > 0.96 ? 22 : 0); return [76 + z, 72 + z, 63 + z]; }
    case 'gravel': { const z = (gr - 0.5) * 34 + (n - 0.5) * 22; return n > 0.74 ? [104 + z, 104 + z, 70 + z] : [122 + z, 117 + z, 101 + z]; }
    case 'lawn': { const z = k * 0.7 + (n - 0.5) * 18; return [98 + z, 116 + z, 60 + z]; }
    case 'veg': { const r = ((ed % 7) + 7) % 7, z = k + (n - 0.5) * 16, bed = (((ex % 34) + 34) % 34) < 3; return bed ? [118 + z, 100 + z, 70 + z] : r < 3.5 ? ((ed / 7 | 0) % 3 ? [82 + z, 108 + z, 52 + z] : [134 + z, 140 + z, 76 + z]) : [92 + z, 72 + z, 50 + z]; }
    case 'concrete': {
      const jx = (((x - p.x0) % 24) + 24) % 24, jd = (((d - p.d0) % 24) + 24) % 24, slab = Noise.grain((x - p.x0) / 24 + p.seed * 7, (d - p.d0) / 24);
      let z = (slab - 0.5) * 18 + k * 0.3 + (n - 0.5) * 20;
      if (jx < 2 || jd < 2) z -= 24; else if (jx < 4 || jd < 4) z += 7;
      if (n > 0.8) z -= (n - 0.8) * 150;            // oil
      return [113 + z, 112 + z, 104 + z];
    }
  }
  return [0, 0, 0];
}

// ---------------------------------------------------------------------------
// Pixel painters for one chunk. o: a pixel's place in the buffer, n: soft
// noise there (0..1), gr: its grain (0..1).
// ---------------------------------------------------------------------------
function landPainter(c) {
  const { m, buf, cw } = c, U = 1 / PX, ox = m.ox, oy = m.oy, X = new Float32Array(cw);
  for (let i = 0; i < cw; i++) X[i] = (i + 0.5) * U - CHUNK_PAD;
  const set = (o, q) => { buf[o] = q[0]; buf[o + 1] = q[1]; buf[o + 2] = q[2]; };
  const tint = (o, r, g, b, k) => { buf[o] += (r - buf[o]) * k; buf[o + 1] += (g - buf[o + 1]) * k; buf[o + 2] += (b - buf[o + 2]) * k; };
  const P = {
    X, set, tint,
    // how much a line x = f(d) or d = f(x) leans: turns a gap along one axis into a distance
    lean: (f, x) => 1 / Math.hypot(1, (f(x + 2) - f(x - 2)) / 4),
    // open water, `dep` out from the shore
    water(o, dep, x, d, n, gr) {
      const q = seaColor(dep + (n - 0.5) * 34 + (Noise.at(x / 7 + oy, d / 7 + ox) - 0.5) * (dep > 60 ? 130 : 0));
      const w = Noise.at(x / 4.6 + Noise.at(d / 9, x / 14) * 5, d / 1.5), z = (w > 0.7 ? 17 : w > 0.62 ? 7 : w < 0.26 ? -8 : 0) + (gr - 0.5) * 5;
      buf[o] = q[0] + z; buf[o + 1] = q[1] + z; buf[o + 2] = q[2] + z;
      // surf: a bright edge, then broken lines rolling in
      if (dep < 3 || (dep > 9 && dep < 12 && n > 0.42) || (dep > 21 && dep < 23.4 && n > 0.58)) tint(o, 226, 218, 198, dep < 3 ? 0.9 : 0.55);
    },
    // beach, s in from the water
    sand(o, s, n, gr) {
      const z = (gr - 0.5) * 18 + (n - 0.5) * 22 + (s > 8 && s < 11 && gr > 0.55 ? -34 : 0);
      set(o, s < 5 ? [128 + z, 110 + z, 80 + z] : [184 + z, 160 + z, 110 + z]);
    },
    // a river and its banks. e: how far out from the water's edge (negative in
    // it), a and b: along and across the stream. True if that settles the pixel.
    river(o, e, a, b, x, d, n, gr) {
      if (e < 0) {
        const w = Noise.at(a / 6 + ox, b / 1.3), z = (w > 0.72 ? 20 : w > 0.62 ? 8 : w < 0.28 ? -7 : 0) + (gr - 0.5) * 5, k = smooth(-21, 0, e);
        set(o, [36 + k * 26 + z, 56 + k * 32 + z, 64 + k * 26 + z]);
        if (e > -2.4 && n > 0.4) tint(o, 150, 160, 136, 0.4);
        return true;
      }
      if (e < 9) { const z = (gr - 0.5) * 18 + (e < 3 ? -26 : 0) + (n - 0.5) * 20; set(o, [114 + z, 94 + z, 66 + z]); return true; }
      if (e < 16 && n > 0.46) { const z = (gr - 0.5) * 34; set(o, [92 + z, 100 + z, 50 + z]); return true; }
      if (e < 41 + (Noise.at(x / 3, d / 3) - 0.5) * 40) { const z = (gr - 0.5) * 12 + (n - 0.5) * 24; tint(o, 96 + z, 112 + z, 60 + z, 0.8); return true; }
      return false;
    },
    // a field: p, the one south of it in its column, a: how far out from the road
    parcel(o, p, below, a, x, d, n, gr) {
      const south = d - p.v0, north = p.v1 - d, inn = a - p.u0, out = p.u1 - a, mine = Math.min(south, north, inn, out);
      // farm tracks run between some parcels: two ruts and a grass crown
      const trk = Math.min(p.edgeV === 'track' ? north : 99, below && below.edgeV === 'track' ? south : 99, p.edgeU === 'track' ? out : 99);
      if (trk < 5.4) { const z = (gr - 0.5) * 16; if (trk > 1.5) set(o, [128 + z, 114 + z, 82 + z]); else tint(o, 100, 110, 62, 0.6); return; }
      if (mine < 4 + n * 5) { tint(o, 82, 96, 52, 0.5); return; }
      const q = cropColor(p, p.along ? d : a, p.along ? a : d, x, d, n, gr);
      if (q) set(o, q);
    },
    // the fields a row crosses, then each pixel of it
    rows: (grids, d) => grids.map(G => d < G.d0 || d >= G.d1 ? null : { G, x: G.x(d), max: G.max ? G.max(d) : 1e9, ps: G.cols.map(col => { const i = col.ps.findIndex(p => d >= p.v0 && d < p.v1); return i < 0 ? null : [col.ps[i], col.ps[i - 1]]; }) }),
    fields(o, rows, x, d, n, gr) {
      for (const r of rows) {
        if (!r) continue;
        const a = (x - r.x) * r.G.s;
        if (a < 0 || a > r.max) continue;
        const cols = r.G.cols;
        for (let i = 0; i < cols.length; i++) if (a >= cols[i].u0 && a < cols[i].u1) { if (r.ps[i]) P.parcel(o, r.ps[i][0], r.ps[i][1], a, x, d, n, gr); break; }
        return true;
      }
      return false;
    },
    // forest floor: dark litter under the trees (f, the map's density), lighter in clearings
    woodFloor(o, f, n, gr) {
      const z = (gr - 0.5) * 12 + (n - 0.5) * 22;
      if (f > 0.4) tint(o, 44 + z, 50 + z, 32 + z, Math.min(0.75, (f - 0.4) * 8)); else tint(o, 98 + z, 106 + z, 60 + z, Math.min(0.75, (0.4 - f) * 6 + 0.25));
    },
    // a lake, s in from its edge (negative on the shore). True if that settles the pixel.
    lake(o, s, x, d, n, gr) {
      if (s > 0) { const w = Noise.at(x / 5, d / 1.4), z = (w > 0.74 ? 16 : w < 0.26 ? -6 : 0) + (gr - 0.5) * 5, e = 1 - smooth(0, 34, s); set(o, [36 + e * 30 + z, 54 + e * 34 + z, 60 + e * 24 + z]); if (s < 2) tint(o, 150, 156, 130, 0.4); return true; }
      if (s > -9) { const z = (gr - 0.5) * 20 + (n - 0.5) * 20; set(o, s > -5 ? [100 + z, 84 + z, 60 + z] : [88 + z, 98 + z, 50 + z]); return true; }
      return false;
    },
  };
  return P;
}

// Yards, gardens, concrete (m.patches), and the trampled ground round each gun (m.worn).
function landPatches(c, P) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, X = P.X;
  const patches = m.patches.concat(m.worn.map(w => ({ mat: w.mat || 'earth', x0: w.x - w.r, x1: w.x + w.r, d0: w.d - w.r, d1: w.d + w.r, c: w.r, n: 14 })));
  for (const p of patches) {
    const M = p.n;
    if (p.d1 + M < d0 || p.d0 - M > d1) continue;
    const j0 = Math.max(0, Math.floor((d1 - p.d1 - M) * PX)), j1 = Math.min(ch - 1, Math.ceil((d1 - p.d0 + M) * PX));
    const mx = (p.x0 + p.x1) / 2, md = (p.d0 + p.d1) / 2, hx = (p.x1 - p.x0) / 2 - p.c, hd = (p.d1 - p.d0) / 2 - p.c, road = p.road || m.roadX;
    for (let j = j0; j <= j1; j++) {
      const d = d1 - (j + 0.5) * U, rx = p.uv ? road(d) : 0, gj = Math.floor(d * PX);
      const xa = p.uv ? (p.uv > 0 ? rx + p.x0 : rx - p.x1) : p.x0, xb = xa + p.x1 - p.x0;
      for (let i = Math.max(0, Math.floor((xa - M + CHUNK_PAD) * PX)), e = Math.min(cw - 1, Math.ceil((xb + M + CHUNK_PAD) * PX)); i <= e; i++) {
        const x = X[i], ex = p.uv ? (x - rx) * p.uv : x, qx = Math.abs(ex - mx) - hx, qd = Math.abs(d - md) - hd;
        const n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
        const q = Math.min(Math.max(qx, qd), 0) + Math.hypot(Math.max(qx, 0), Math.max(qd, 0)) - p.c + (n - 0.5) * 2 * M;
        if (q > 0 || (p.lim && ex > p.lim(d) + (n - 0.5) * 20)) continue;
        const gr = Noise.grain(i + 71, gj + 13), o = (j * cw + i) * 4;
        P.set(o, patchColor(p.mat, x, d, q, n, gr, p, ex, d));
        // winter: grass gone dun, snow lying on it
        if (m.winter && (p.mat === 'lawn' || p.mat === 'veg')) { const z = (gr - 0.5) * 14; if (m.snow(x, d) + 0.12 + (n - 0.5) * 0.14 > 0.36) P.set(o, snowTone(x, d, n, gr)); else P.tint(o, 118 + z, 112 + z, 78 + z, 0.62); }
      }
    }
  }
}

// Shell holes (m.craters: { x, d, r, hard: in concrete, wet }): a bowl lit on
// the far side from the sun, inside a rim of thrown-up earth.
function landCraters(c, P) {
  const { m, d1, cw, ch, near, buf } = c, U = 1 / PX, X = P.X;
  for (const k of m.craters) {
    const M = k.r * 1.7;
    if (!near(k.d, M)) continue;
    const i0 = Math.max(0, Math.floor((k.x - M + CHUNK_PAD) * PX)), i1 = Math.min(cw - 1, Math.ceil((k.x + M + CHUNK_PAD) * PX));
    for (let j = Math.max(0, Math.floor((d1 - k.d - M) * PX)), e = Math.min(ch - 1, Math.ceil((d1 - k.d + M) * PX)); j <= e; j++) {
      const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX);
      for (let i = i0; i <= i1; i++) {
        const dx = (X[i] - k.x) / k.r, dy = (k.d - d) / k.r, n = Noise.at(X[i] / 1.1 + 9, d / 1.1 + 33), q = Math.hypot(dx, dy) + (n - 0.5) * 0.5;
        if (q > 1.6) continue;
        const gr = Noise.grain(i + 5, gj + 3), l = (dx * 0.6 + dy * 0.67) / Math.max(q, 0.3), o = (j * cw + i) * 4, z = (gr - 0.5) * 16;
        if (q < 0.94) {
          if (k.wet && q < 0.55) P.set(o, l < -0.3 ? [44, 58, 60] : [66, 84, 82]);
          else { const s = z + l * 34 * q - (1 - q) * 20; P.set(o, [76 + s, 59 + s, 43 + s * 0.8]); }
        } else {
          const s = z - l * 20, a = Math.min(1, (1.6 - q) * 1.5) * (gr > 0.86 ? 0.2 : 0.9);
          if (k.hard) P.tint(o, 128 + s, 122 + s, 108 + s, a); else P.tint(o, 130 + s, 110 + s, 80 + s, a);
        }
      }
    }
  }
}

// Roads, lanes, drives, taxiways and the railway. Distances to every road of
// a kind are joined with a soft minimum, which rounds the corners where they meet.
const PAVED = { road: 1, taxi: 2, runway: 3, setts: 4 };
function landRoads(c, X) {
  const { m, d0, d1, buf, cw, ch, near } = c, U = 1 / PX, N = cw * ch;
  const PV = new Float32Array(N).fill(99), DR = new Float32Array(N).fill(99), KD = new Uint8Array(N), AX = new Float32Array(N), DA = new Float32Array(N);
  // roads running north: m.roads, or just the one
  for (const r of m.roads || [{ x: m.roadX, d0: m.road0, d1: m.road1, half: 11 }]) {
    if (d1 <= r.d0 - 20 || d0 >= r.d1 + 20) continue;
    if (r.arc) {      // one that doubles back on itself: measured from short lengths of it
      for (let a = Math.max(r.d0, Math.floor((d0 - 60) / 8) * 8); a < Math.min(r.d1, d1 + 60); a += 8) {
        const b = Math.min(a + 8, r.d1), ax = r.x(a), bx = r.x(b), M = r.half + 30, len = Math.hypot(bx - ax, b - a), nx = (b - a) / len, nd = (ax - bx) / len;
        const i0 = Math.max(0, ((Math.min(ax, bx) - M + CHUNK_PAD) * PX) | 0), i1 = Math.min(cw - 1, ((Math.max(ax, bx) + M + CHUNK_PAD) * PX) | 0);
        for (let j = Math.max(0, ((d1 - b - M) * PX) | 0), e = Math.min(ch - 1, ((d1 - a + M) * PX) | 0); j <= e; j++) for (let i = i0; i <= i1; i++) {
          const d = d1 - (j + 0.5) * U, v = segDist({ ax, ad: a, bx, bd: b }, X[i], d) - r.half, o = j * cw + i;
          if (v < PV[o]) { PV[o] = v; KD[o] = 1; AX[o] = (X[i] - ax) * nx + (d - a) * nd; }
        }
      }
      continue;
    }
    for (let j = 0; j < ch; j++) {
      const d = d1 - (j + 0.5) * U;
      if (d < r.d0 - 4 || d > r.d1) continue;
      const rx = r.x(d), f = 1 / Math.hypot(1, (r.x(d + 1) - r.x(d - 1)) / 2);
      for (let M = Math.max(44, r.half + 24), i = Math.max(0, ((rx - M + CHUNK_PAD) * PX) | 0), e = Math.min(cw - 1, ((rx + M + CHUNK_PAD) * PX) | 0); i <= e; i++) {
        const u = (X[i] - rx) * f, o = j * cw + i, v = Math.abs(u) - r.half;
        if (r.kind === 'dirt') { if (v < DR[o]) { DR[o] = v; DA[o] = u; } } else { PV[o] = v; KD[o] = 1; AX[o] = u; }
      }
    }
  }
  for (const l of m.lanes) for (let i = 0; i < cw; i++) {
    const x = X[i]; if ((x - l.x0) * l.dir < 0) continue;
    const ld = l.at(x), f = l.f(x);
    if (ld + 40 < d0 || ld - 40 > d1) continue;
    for (let j = Math.max(0, ((d1 - ld - 36) * PX) | 0), e = Math.min(ch - 1, ((d1 - ld + 36) * PX) | 0); j <= e; j++) { const v = (d1 - (j + 0.5) * U - ld) * f, o = j * cw + i; DR[o] = Math.min(DR[o], Math.abs(v) - 7); DA[o] = v; }
  }
  for (const l of m.links) {
    const pad = l.w / 2 + 26, a = Math.min(l.ad, l.bd) - pad, b = Math.max(l.ad, l.bd) + pad;
    if (b < d0 || a > d1) continue;
    const kind = PAVED[l.kind] || 0, F = kind ? PV : DR, half = l.w / 2, vx = l.bx - l.ax, vd = l.bd - l.ad, len = Math.hypot(vx, vd) || 1, nx = vd / len, nd = -vx / len;
    const i0 = Math.max(0, ((Math.min(l.ax, l.bx) - pad + CHUNK_PAD) * PX) | 0), i1 = Math.min(cw - 1, ((Math.max(l.ax, l.bx) + pad + CHUNK_PAD) * PX) | 0);
    for (let j = Math.max(0, ((d1 - b) * PX) | 0), e = Math.min(ch - 1, ((d1 - a) * PX) | 0); j <= e; j++) for (let i = i0; i <= i1; i++) {
      const d = d1 - (j + 0.5) * U, o = j * cw + i, v = (l.kind === 'runway' ? Math.max(Math.abs(X[i] - l.ax), Math.abs(d - (l.ad + l.bd) / 2) - Math.abs(vd) / 2 - 20 + half) : segDist(l, X[i], d)) - half;
      if (v < F[o] - 1e-3) { if (kind) KD[o] = kind; if (!kind) DA[o] = (X[i] - l.ax) * nx + (d - l.ad) * nd; else if (kind > 1 || F[o] > 20) AX[o] = (X[i] - l.ax) * nx + (d - l.ad) * nd; }
      F[o] = F[o] > 90 ? v : smin(F[o], v, 20);
    }
  }
  const rail = m.railBase && near(m.railBase, 70), sg = m.siding, gap = m.roadGap;
  for (let j = 0, o = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), frost = m.cover && m.cover(d) > 0.4;
    for (let i = 0; i < cw; i++, o++) {
      const pv = PV[o]; let dr = DR[o];
      const x = X[i];
      if (pv < 90 || dr < 90) {
        if (gap && pv < 12 && gap(x, d)) continue;       // a bridge, drawn over later
        if (dr < 90 && pv < 90 && (KD[o] === 1 || KD[o] === 4)) dr = smin(dr, pv, 18);
        const gr = Noise.grain(i + 31, gj + 7), n = Noise.at(x / 1.3 + 40, d / 1.3 + 80), q = o * 4, k = (gr - 0.5) * 10;
        let r = -1, g, b;
        if (pv < 0) {
          const u = Math.abs(AX[o]);
          if (KD[o] === 3) { const z = k + (n - 0.5) * 14 + (Noise.grain(d / 40, 3) - 0.5) * 8 + (u % 14 < 2 ? -7 : 0) - (Math.max(0, 1 - Math.min(Math.abs(d - m.air.runway.d0 - 190), Math.abs(d - m.air.runway.d1 + 190)) / 150)) * (u > 4 && u < 17 ? 17 + n * 12 : 0); r = 66 + z; g = 67 + z; b = 61 + z; }
          else if (KD[o] === 4) { const q4 = pv > -2.6 ? [138 + k, 133 + k, 118 + k] : patchColor('setts', x, d, -9, n, gr); r = q4[0] - 6; g = q4[1] - 6; b = q4[2] - 6; }
          else if (KD[o] === 2) { const z = k + (n - 0.5) * 16 + (((x + d) % 22 + 22) % 22 < 1 ? -10 : 0) + (pv > -3 ? -8 : 0); r = 84 + z; g = 84 + z; b = 76 + z; }
          else { const z = k + (n - 0.5) * 14 + (u > 3 && u < 7 ? 8 : 0) + (pv > -2.4 ? -9 + n * 22 : 0) + (n > 0.82 ? -13 : 0) + (gr > 0.985 ? -14 : 0); r = 60 + z; g = 61 + z; b = 55 + z; }
        } else if (dr < 0) {
          const u = Math.abs(DA[o]), z = k * 1.5 + (n - 0.5) * 26 + (dr > -2 ? -16 : 0);
          if (u < 1.4 && n > 0.42 && pv > 14) { if (m.dry) { r = 142 + z; g = 124 + z; b = 84 + z; } else if (frost) { const w = buf[q] > 168; r = (w ? 190 : 122) + z; g = (w ? 196 : 114) + z; b = (w ? 194 : 92) + z; } else { r = 98 + z; g = 106 + z; b = 62 + z; } } else { const y = z + (m.dry ? (u > 1.4 && u < 4 ? -24 : 10) : u > 1.6 && u < 4.6 ? 9 : -4); r = 126 + y; g = 112 + y; b = 82 + y; }
        } else if (pv < 2.5 + n * 5 && KD[o] === 1) { const z = k * 1.6 + (n - 0.5) * 20; r = 116 + z; g = 106 + z; b = 80 + z; }
        else if (pv < 2 && KD[o] > 1) { r = buf[q] * 0.8; g = buf[q + 1] * 0.8; b = buf[q + 2] * 0.8; }
        if (r >= 0) { buf[q] = r; buf[q + 1] = g; buf[q + 2] = b; }
      }
      if (rail) {
        const v = d - m.railD(x), w = (x - sg.a) * sg.s > 0 ? d - m.sidingD(x) : 99, t = Math.abs(v) < Math.abs(w) ? v : w, a = Math.abs(t);
        if (a > 11) continue;
        const gr = Noise.grain(i + 31, gj + 7), q = o * 4, onRoad = pv < 1;
        const st = Math.min(Math.abs(Math.abs(v) - 3.4), Math.abs(Math.abs(w) - 3.4));
        let z = (gr - 0.5) * 26, c3 = null;
        if (st < 1) c3 = [150, 146, 134]; else if (onRoad) c3 = a < 7 ? [104 + z * 0.4, 82 + z * 0.4, 58 + z * 0.4] : null;
        else if (a < 6.4 && ((x % 6) + 6) % 6 < 2.4) c3 = [62, 47, 34];
        else if (a < 8 + gr * 3) c3 = [104 + z, 98 + z, 86 + z];
        if (c3) { buf[q] = c3[0]; buf[q + 1] = c3[1]; buf[q + 2] = c3[2]; }
      }
    }
  }
}

// a lattice mast: four legs drawn in to a waist, arms for the wires, and its shadow
function drawPylon(g, x, y) {
  const seg = (col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(x + p[i], y + p[i + 1]); g.lineTo(x + p[i + 2], y + p[i + 3]); } g.stroke(); };
  const SH = 'rgba(10,14,12,0.45)', ST = '#88867b', LT = '#b9b3a0', DK = '#383a35';
  seg(SH, 2, -5, 5, 33, 40, 7, 5, 33, 40, 26, 24, 14, 38, 33, 32, 24, 42);
  g.fillStyle = '#717068'; for (const [a, b] of [[-7, -5], [5, -5], [-7, 5], [5, 5]]) g.fillRect(x + a - 1, y + b - 1, 4, 4);
  seg(DK, 2, 7, 6, 2, -14, 7, -4, 2, -14); seg(ST, 2, -7, 6, -2, -14, -7, -4, -2, -14, 0, -10, 0, -30);
  seg(DK, 1, -6, 2, 5, -4, 6, 2, -5, -4, -4, -6, 3, -11);
  seg(DK, 2, -17, -18, 17, -18, -11, -26, 11, -26); seg(LT, 2, -17, -20, 17, -20, -11, -28, 11, -28);
}

// ---------------------------------------------------------------------------
// Where guns can be dug in, and what digging one in does to the ground.
// o: { blocked(x, d, r), road(x, d): x of the road it would be supplied from }
// ---------------------------------------------------------------------------
function landSites(m, T, o) {
  // the nearest good ground to (x, d): open field or grass, clear of hedges,
  // crops, woods and gardens. Null if there isn't any within `reach`.
  // town: anywhere that's clear will do, a garden or a yard
  m.openSpot = (x, d, r, clear = () => true, reach = 130, town = false) => {
    for (let t = 0, q = 0; q < reach; t++, q = Math.sqrt(t) * 11) {
      const a = t * 2.4, px = clamp(x + Math.cos(a) * q, 32, W - 32), pd = d + Math.sin(a) * q;
      if (m.onRoad(px, pd, r + 5) || m.onWater(px, pd) || o.blocked(px, pd, r) || !clear(px, pd, r)) continue;
      const hit = !town && parcelIn(m.grids, px, pd);
      if (hit) { const [p, u] = hit; if (!OPEN_GROUND[p.type] || pd - p.v0 < r + 4 || p.v1 - pd < r + 4 || u - p.u0 < r - 4 || p.u1 - u < r + 4) continue; }
      return [px, pd];
    }
    return null;
  };
  // a gun was dug in: clear the trees, trample the ground, wear a track to the road
  const soft = p => TREE_KINDS[p.k] || p.k === 'bush' || p.k === 'cow' || p.k === 'bale' || p.k === 'rock' || p.k === 'boulder' || p.k === 'stump' || p.k === 'telepole';
  m.clearSoft = (x, d, r) => { m.props = m.props.filter(p => !soft(p) || dist2(p.x, p.d, x, d) > (r + 13) ** 2); };
  m.onPlace = (kind, x, d, r) => {
    m.clearSoft(x, d, r);
    m.worn.push({ x, d, r: r + 9 });
    const rx = o.road(x, d), dx = rx - x, s = Math.sign(dx);
    if (Math.abs(dx) > 190) return;
    for (let q = r + 8; q < Math.abs(dx) - 20; q += 8) if (!T.isFree(x + s * q, d - 6, 5) || m.onWater(x + s * q, d - 6) || o.blocked(x + s * q, d - 6, 2)) return;
    T.link('dirt', 8, x + s * (r - 2), d - 6, rx, d - 6);
    m.props = m.props.filter(p => !soft(p) || Math.abs(p.d - d + 6) > 11 || (p.x - x) * s < 0 || (p.x - rx) * s > 0);
  };
}

// ---------------------------------------------------------------------------
// Greywater airfield, d0 to d1: a runway, a taxiway and three links, and the
// apron the hangars stand on. Missions 1 and 4 both fight over it.
// ---------------------------------------------------------------------------
const airfieldPlan = (d0, d1) => ({
  x0: 26, x1: 574, d0, d1,
  runway: { x: 400, w: 58, d0: d0 + 110, d1: d1 - 90 },
  taxi: { x: 268, w: 22, d0: d0 + 170, d1: d1 - 150 },
  links: [d0 + 200, d0 + 930, d1 - 180],
  apron: { x0: 66, x1: 250, d0: d0 + 270, d1: d1 - 320 },
});
function airfieldSurfaces(A, T) {
  const ap = A.apron, tw = A.taxi, rw = A.runway;
  T.patch('concrete', ap.x0, ap.x1, ap.d0, ap.d1, { c: 2, n: 0, seed: 9 });
  T.link('runway', rw.w, rw.x, rw.d0 + 20, rw.x, rw.d1 - 20);
  T.link('taxi', tw.w, tw.x, tw.d0, tw.x, tw.d1);
  for (const ld of A.links) T.link('taxi', tw.w, tw.x, ld, rw.x, ld);
  for (const td of [ap.d0 + 40, (ap.d0 + ap.d1) / 2, ap.d1 - 40]) T.link('taxi', tw.w, ap.x1 + 9, td, tw.x, td);
}
// The markings, the wire and the gate at gateX. Returns the runway numbers for
// letterRunway, which the map's own painter calls once the ground is dithered.
function paintAirfield(g, c, gateX) {
  const { m, d0, d1 } = c, A = m.air, YEL = 'rgba(199,154,46,0.9)', WHT = 'rgba(211,203,180,0.9)';
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  let txt = null;
  if (d1 > A.d0 - 20 && d0 < A.d1 + 20) {
    const tw = A.taxi, rw = A.runway, ap = A.apron;
    line(YEL, 2, [[tw.x, tw.d0 + 4], [tw.x, tw.d1 - 4]]);
    for (const ld of A.links) line(YEL, 2, [[tw.x, ld], [rw.x - rw.w / 2 - 8, ld]]);
    // hold lines before the runway
    for (const ld of A.links) for (const x of [rw.x - rw.w / 2 - 9, rw.x - rw.w / 2 - 13]) line(YEL, 1.6, [[x, ld - 10], [x, ld + 10]], x % 2 ? [3, 3] : undefined);
    // a lead-in line and stop mark for each parked jet
    const stop = A.stop || ap.x1 - 76, stands = A.stands || []; if (!A.stands) for (let d = ap.d0 + 40; d < ap.d1 - 20; d += 105) stands.push(d);
    for (const d of stands) {
      g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.moveTo(tw.x, -(d - 26)); g.quadraticCurveTo(tw.x, -d, tw.x - 24, -d); g.lineTo(stop, -d); g.stroke();
      line(YEL, 2, [[stop, d - 8], [stop, d + 8]]);
      if (!A.stands && d + 52 < ap.d1 - 10) line('rgba(211,203,180,0.55)', 2, [[ap.x1 - 78, d + 52], [ap.x1 - 12, d + 52]], [8, 6]);
    }
    // runway
    const rx = rw.x, hw = rw.w / 2;
    for (const s of [-1, 1]) line(WHT, 2, [[rx + s * (hw - 4), rw.d0 + 4], [rx + s * (hw - 4), rw.d1 - 4]]);
    line(WHT, 2.4, [[rx, rw.d0 + 90], [rx, rw.d1 - 90]], [22, 16]);
    g.fillStyle = WHT;
    for (const [e, s] of [[rw.d0, 1], [rw.d1, -1]]) {
      for (let i = 0; i < 8; i++) { const x = rx - hw + 7 + i * 5.7 + (i >= 4 ? 3.6 : 0); g.fillRect(x, -(e + s * 22) - 12, 2.8, 24); }
      for (const q of [-1, 1]) { g.fillRect(rx + q * 13 - 3, -(e + s * 190) - 17, 6, 34); for (const z of [130, 250]) for (const w of [9, 14]) g.fillRect(rx + q * w - 1.2, -(e + s * z) - 9, 2.4, 18); }
    }
    txt = [['36', rx, rw.d0 + 56], ['18', rx, rw.d1 - 42]];
    // edge lights, and the signal square by the taxiway
    for (let d = rw.d0; d <= rw.d1; d += 62) for (const s of [-1, 1]) { g.fillStyle = '#efb055'; g.fillRect(rx + s * (hw + 3) - 1, -d - 1, 2, 2); }
    g.strokeStyle = WHT; g.lineWidth = 2.4; g.strokeRect(312, -(A.d0 + 400) - 14, 28, 28); g.fillStyle = '#c75b26'; g.fillRect(320, -(A.d0 + 400) - 4, 12, 4);
    // perimeter wire
    const run = [[gateX + 15, A.d0], [A.x1, A.d0], [A.x1, A.d1], [A.x0, A.d1], [A.x0, A.d0], [gateX - 15, A.d0]];
    line('rgba(10,12,10,0.4)', 2, run.map(([x, d]) => [x + 3, d - 3])); line('rgba(136,134,123,0.75)', 1.4, run); line('#b9b3a0', 2.4, run, [2, 14]);
    // the gate: barrier and guard hut
    g.fillStyle = '#494b44'; g.fillRect(gateX + 14, -A.d0 - 14, 12, 14); g.fillStyle = '#88867b'; g.fillRect(gateX + 14, -A.d0 - 16, 12, 11);
    line('#ebe2c8', 2.4, [[gateX - 13, A.d0 + 3], [gateX + 13, A.d0 + 3]]); line('#8e2b26', 2.4, [[gateX - 13, A.d0 + 3], [gateX + 13, A.d0 + 3]], [4, 4]);
  }
  return txt;
}
function letterRunway(g, c, txt, cd1, s) {
  if (txt) for (const [t, x, d] of txt) if (c.near(d, 14)) Font.draw(g, t, (x + CHUNK_PAD) * s, (cd1 - d) * s - 7, PC.bone, { align: 'center', scale: 2, shadow: false });
}
