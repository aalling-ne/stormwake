'use strict';
// ---------------------------------------------------------------------------
// North: the Nordmark, what the Act IV maps share on top of land.js, scrub.js
// and works.js. Country under more or less snow, frozen lakes and streams,
// fjords with ice floes on them, crags and cliffs, timber villages.
//
//   northLand     the start of a map: road, lakes, snow, crags, its lists
//   northCrags, northWoods, northVillage, northFields   what goes on it
//   northShade    the whole ground pass; a mission hands in what's its own
//   lakeIce, seaIce, shoreRock   the painters for water
//
// A mission's map: const { m, R, T } = northLand(...), then lay things out,
// then northDone(m, T). m.keep(x, d, r) holds ground open for a fixed target.
// ---------------------------------------------------------------------------

MAT.bare = ramp('#2a2018', '#4f3b2a', '#717068', '#a09c8d', '#c4cccb');         // a leafless crown, rimed
MAT.falu = ramp('#3a1612', '#5a2116', '#7e2f1b', '#a3421f', '#b8483a');         // red-ochre timber
MAT.ochre = ramp('#664c34', '#977650', '#c4aa74', '#d3cbb4', '#ebe2c8');
MAT.iceBlock = ramp('#4a6769', '#7b958c', '#a3b6bc', '#c4cccb', '#e0e5e1');

const CABIN_WALLS = ['falu', 'falu', 'ochre', 'white', 'falu', 'timber'];
Object.assign(KIT, {
  cabin(v) {      // a boarded house with white corners, snow on its roof (v 12 up: none)
    const r = new Relief(86, 90, { rot: this.a }), L = 26 + v % 3 * 6, w = 22, wall = MAT[CABIN_WALLS[v % 6]], bare = v > 11, R = makeRng(v * 41 + 3), sd = v * 7.7;
    const roof = { top: bare ? MAT.slate : MAT.snowRoof, wall, tone: (a, b) => (bare ? courses(3)(a, b) : Noise.at(a * 2 + sd, b * 2) > 0.72 ? [92, 92, 86] : 0.04), face: (u, z, s) => { const e = (s & 1 ? L / 2 : w / 2) - Math.abs(u); return e < 1.5 ? [212, 206, 188] : windows(6.5, 4, 9, { w: 3 })(u, z, s); } };
    r.box(0, 0, w + 1, L + 1, 2, { top: MAT.stone });
    r.gable(0, 0, w, L, 11, 22, roof);
    if (v % 2) r.gable(w / 2 + 3, L * 0.12, 12, 13, 9, 16, roof, Math.PI / 2);
    r.box(R.range(-3, 3), L / 4 * (v % 4 < 2 ? 1 : -1), 4, 4, 26, { top: MAT.dark, wall: MAT.brick });
    r.box(-w / 2 - 3, -L * 0.2, 5, 7, 3, { top: MAT.timber });
    return r;
  },
  fishshed(v) {   // a net loft on piles at the water's edge
    const r = new Relief(80, 90, { rot: this.a }), L = 34 + v % 2 * 8;
    r.box(0, 0, 30, L + 14, 3, { top: MAT.timber, wall: MAT.dark, tone: ribs(3, 0.16) });
    r.gable(0, -2, 22, L, 14, 25, { top: v % 3 ? MAT.snowRoof : MAT.tin, wall: v % 3 === 1 ? MAT.ochre : MAT.falu, tone: (a, b) => (Noise.at(a * 2 + v * 9, b * 2) > 0.7 ? [92, 92, 86] : 0.02), face: (u, z, s) => (s === 2 && Math.abs(u) < 4 && z < 10 ? [40, 36, 30] : windows(8, 5, 9, { w: 2.6 })(u, z, s)) });
    for (let i = 0; i < 3; i++) r.box(-11 + i * 9, L / 2 + 5, 5, 5, 5, { top: [MAT.timber, MAT.redTin, MAT.slateRep][(i + v) % 3] });
    return r;
  },
  dryrack(v) {    // split cod hung out on poles
    const r = new Relief(62, 54, { rot: this.a });
    for (const s of [-1, 1]) { r.box(s * 12, 0, 1.4, 22, 9, { top: MAT.timber }); }
    for (let i = 0; i < 7; i++) r.box(0, -9 + i * 3, 27, 1.2, 10, { top: MAT.canvasPale, wall: MAT.timber, tone: (x) => (((x + 40 + i) % 3) < 1.3 ? -0.5 : 0) });
    return r;
  },
  trawler(v) {    // a fishing boat at her moorings
    const r = new Relief(60, 84, { rot: this.a, noShadow: true }), col = [MAT.slateRep, MAT.redPaint, MAT.white, MAT.leafB][v % 4], hull = (x, y) => { const k = y < -8 ? 1 - ((-8 - y) / 17) ** 2 : 1 - Math.max(0, y - 14) * 0.03; return Math.abs(x) - 8 * Math.max(0, k); };
    r.add((x, y) => (y < -25 || y > 23 || hull(x, y) > 0 ? -1 : hull(x, y) > -1.6 ? 6 : 4), 28, 0, 0, 0, { top: MAT.timber, wall: col, hw: 8, hl: 24, tone: (x, y) => (hull(x, y) > -1.6 ? 0.35 : ribs(3, 0.12)(x, y)) });
    r.box(0, 9, 10, 11, 13, { top: MAT.white, wall: MAT.white, face: windows(4, 8, 11, { w: 2.6 }) }); r.box(0, -6, 1.5, 1.5, 25, { top: MAT.timber }); r.box(0, 0, 1.2, 15, 10, { top: MAT.timber }); r.box(2, -13, 5, 5, 6, { top: MAT.tileOld });
    return r;
  },
  icehut(v) {     // a fisherman's hut on runners, dragged out over the ice, and his hole
    const r = new Relief(50, 48, { rot: this.a }), w = [MAT.falu, MAT.slateRep, MAT.ochre, MAT.timber, MAT.green][v % 5];
    for (const s of [-1, 1]) r.box(s * 4.4, 0, 1.4, 17, 1.4, { top: MAT.dark });
    r.shed(0, -1, 10, 12, 10, 12.4, { top: v % 2 ? MAT.snowRoof : MAT.tar, wall: w, face: (u, z, s) => (s === 2 && Math.abs(u) < 2 && z < 8 ? [38, 33, 28] : ribs(2.4, 0.12)(u, z)) });
    r.box(3, -4, 1.8, 1.8, 17, { top: MAT.dark }); r.cyl(12, 7, 2.6, 0.5, { top: MAT.dark, tone: () => [20, 34, 42] }); r.box(9, 11, 2.6, 5, 1.6, { top: MAT.timber });
    return r;
  },
  icepile(v) {    // slabs shoved up where two sheets of ice have met
    const R = makeRng(v * 67 + 9), r = new Relief(70, 56);
    for (let i = 0; i < 9; i++) { const x = R.range(-17, 17), y = R.range(-7, 7), a = R.range(-0.7, 0.7), w = R.range(6, 13), l = R.range(5, 10), h = R.range(2, 8), k = R.range(-0.5, 0.5); r.add((u, q) => (Math.abs(u) > w / 2 || Math.abs(q) > l / 2 - Math.abs(u) * 0.2 ? -1 : Math.max(0.6, h + u * k)), 12, x, y, a, { top: MAT.iceBlock, wall: MAT.iceBlock, hw: w / 2, hl: l / 2, tone: speck(0.12) }); }
    return r;
  },
  bunkhut(v) {    // a long timber barrack under snow, a stove at each end
    const r = new Relief(74, 104, { rot: this.a }), L = 52, m2 = { top: v % 2 ? MAT.snowRoof : MAT.tar, wall: v % 4 < 2 ? MAT.timber : MAT.steel, tone: (a, b) => (v % 2 ? (Noise.at(a * 2 + v * 5, b * 2) > 0.74 ? [86, 86, 80] : 0.02) : Noise.at(a * 2 + v * 9, b * 2) > 0.6 ? [210, 216, 214] : 0), face: windows(7, 3.6, 8, { w: 3 }) };
    r.gable(0, 0, 20, L, 10, 18, m2); for (const s of [-1, 1]) r.box(3, s * 15, 2.6, 2.6, 24, { top: MAT.dark });
    r.box(0, L / 2 + 3, 8, 6, 9, { top: MAT.snowRoof, wall: MAT.timber });
    return r;
  },
  pillbox(v) {    // a concrete strongpoint in a bank of earth, a slit to the south
    const r = new Relief(66, 60, { rot: this.a }), q8 = (x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.74), some = k => (x, y) => (Noise.at(x * 2 + v * 9, y * 2) > k ? [208, 214, 212] : speck(0.4)(x, y));
    r.add((x, y) => { const q = q8(x, y); return q > 19 || (y > 6 && Math.abs(x) < 10) ? -1 : (19 - q) * 1.1; }, 30, 0, 0, 0, { top: MAT.soil, wall: MAT.soil, tone: some(0.6) });
    r.add((x, y) => (q8(x, y) > 13.4 ? -1 : 13), 22, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 13.4, hl: 13.4, tone: some(0.68), face: (u, z, s) => (s === 2 && z > 5 && z < 9.6 && Math.abs(u) < 9 ? [16, 16, 14] : z > 11 ? 0.2 : 0) });
    r.box(0, -1, 13, 11, 15, { top: MAT.concrete, tone: some(0.6) }); r.cyl(4, -3, 2.2, 18, { top: MAT.steel });
    return r;
  },
  radiomast() { const r = new Relief(80, 90); r.box(0, 0, 9, 9, 2, { top: MAT.concrete }); for (const s of [-1, 1]) for (const t of [-1, 1]) r.box(s * 2, t * 2, 1.2, 1.2, 74, { top: MAT.redTin, wall: MAT.redTin, face: (u, z) => ((z % 22) < 11 ? [200, 194, 176] : 0) }); r.box(0, 0, 3, 3, 78, { top: MAT.white, wall: MAT.redTin, face: (u, z) => ((z % 22) < 11 ? [200, 194, 176] : (z % 5) < 1.4 ? -0.4 : 0) }); r.box(14, 8, 12, 10, 9, { top: MAT.snowRoof, wall: MAT.steel }); return r; },
});

// ---------------------------------------------------------------------------
// The start of a map. o: { salt, stops, end, shade, paint, road: { x, amp,
// from, to } or none, lakes, cover: d → how much snow lies there (0.5 patches,
// 0.7 mostly white, 0.9 all of it), wood: d → how thick the firs are (0..1) }
// ---------------------------------------------------------------------------
function northLand(seed, o) {
  const R = makeRng(seed ^ o.salt), m = { seed, stops: o.stops, shadeGround: o.shade, paint: o.paint, end: o.end }, p1 = R() * TAU, wob = () => [R() * TAU, R() * TAU, R() * TAU];
  m.ox = R() * 200; m.oy = R() * 200; m.p1 = p1; m.p2 = R() * TAU;
  const rd = o.road, half = rd && rd.half || 11;
  m.road0 = rd ? rd.from === undefined ? -200 : rd.from : 0; m.road1 = rd ? rd.to : 0;
  m.roadX = rd && rd.fn ? rd.fn : rd ? d => rd.x + rd.amp * Math.sin(d * 0.0009 + p1) + 6 * Math.sin(d * 0.0031 + 1.1) : () => W / 2;
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.roads = rd ? [{ x: m.roadX, d0: m.road0, d1: m.road1, half }] : [];
  m.onRoad = rd ? (x, d, r) => d > m.road0 - r && d < m.road1 + r && Math.abs(x - m.roadX(d)) < half + 5 + r : () => false;
  m.lakes = (o.lakes || []).map(L => Object.assign({}, L, { ph: wob(), isl: (L.isl || []).map(i => { const q = Object.assign({}, i, { ph: wob() }); if (i.vis) q.vis = Object.assign({ ph: q.ph }, i.vis); return q; }) }));
  m.inLake = (x, d, pad = 0) => m.lakes.some(L => inLakeShape(L, x, d, pad) && !L.isl.some(i => inLakeShape(i, x, d, -pad)));
  m.rag = o.ragged === undefined ? 26 : o.ragged;      // how broken the shoreline is
  // how far out from the shore, and (negative) how far in from it, for one row of lakes
  m.lakesBy = (a, b) => m.lakes.filter(L => L.d + L.ry * 1.16 > a && L.d - L.ry * 1.16 < b);
  m.depth = (x, d, list = m.lakesBy(d, d)) => { let s = -1e3; for (const L of list) { let q = lakeDepth(L, x, d); if (q > -60) for (const I0 of L.isl) { const I = I0.vis || I0; if (Math.abs(I.d - d) < I.ry * 1.2 + 60) q = Math.min(q, -lakeDepth(I, x, d)); } if (q > s) s = q; } return s > -900 ? s + (Noise.at(x / 3.2 + 70, d / 3.2) - 0.5) * m.rag : s; };
  m.brooks = [];                                     // streams across the map: { at: x → d, hw, x0, x1 }
  m.brookGap = (x, d) => { let s = 1e3; for (const b of m.brooks) if (x > (b.x0 || -99) && x < (b.x1 || 999)) s = Math.min(s, Math.abs(d - b.at(x)) - b.hw); return s; };
  m.onWater = (x, d) => m.inLake(x, d) || m.depth(x, d) > 0 || m.brookGap(x, d) < 0;
  // where the shore is along the row d, going from x0 the way s points
  m.shoreX = (d, x0, s) => { let x = x0; while (x > -30 && x < W + 30 && m.depth(x, d) < 0) x += s * 3; return x; };
  m.cover = o.cover || (() => 0.7); m.woody = o.wood || (() => 0.5);
  m.snow = (x, d) => m.cover(d) - 0.62 * Noise.at(x / 4.4 + m.ox, d / 4.4 + m.oy) + 0.2 * (Noise.at(x / 1.5, d / 1.5 + m.oy) - 0.5);
  m.wood = (x, d) => { const k = m.woody(d); return k <= 0 ? -1 : Noise.at(x / 5 + m.oy, d / 5 + 31) * 0.7 + Noise.at(x / 1.8, d / 1.8) * 0.3 - (0.78 - 0.5 * k); };
  m.crags = []; m.bays = []; m.grids = []; m.craters = []; m.tracks = [];
  m.onRock = (x, d, r) => m.crags.some(b => Math.abs(b.d - d) < b.r + r + 20 && Math.abs(b.x - x) < b.r * 1.1 + r + 20 && blobInside(b, x, d) > -8 - r);
  const T = boxTools(m, landTools(m));
  m.keep = (x, d, r) => T.solid(x, d, r);
  m.wetNear = (x, d, r) => m.brookGap(x, d) < r + 6 || (m.lakes.length > 0 && m.depth(x, d) > -r - 8);
  m.reserved = (x, d, r) => !!(m.reserve && m.reserve(x, d, r)) || m.onRock(x, d, r) || m.wetNear(x, d, r) || !T.isFree(x, d, r) || T.onLink(x, d, r - 4);
  m.open = (x, d, r) => !m.onRoad(x, d, r + 4) && !m.wetNear(x, d, r) && !m.onRock(x, d, r) && T.isFree(x, d, r + 2) && !T.onLink(x, d, r) && !(m.reserve && m.reserve(x, d, r)) && !(m.hilly && m.hilly(x, d, r));
  return { m, R, T };
}
// at the end: where guns may go, and everything in drawing order
function northDone(m, T, o = {}) {
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 2) || !!(o.blocked && o.blocked(x, d, r)), road: o.road || ((x, d) => (d > m.road0 && d < m.road1 ? m.roadX(d) : 1e4)) });
  const cs = m.clearSoft;      // a cliff or crag is dug away round whatever is dug in at its foot
  m.clearSoft = (x, d, r) => { cs(x, d, r); m.bays.push({ x, d, r }); };
  m.props.sort((a, b) => a.d - b.d);
  return m;
}
// crags strewn down both sides (xs: how far in from the edges they may stand)
function northCrags(m, R, T, a, b, step, size, xs = 200, tall = [0.55, 0.85]) {
  for (let d = a; d < b; d += R.range(...step)) for (let t = 0; t < 12; t++) {
    const r = R.range(...size), x = R.chance(0.5) ? R.range(-26, xs) : R.range(W - xs, W + 26);
    if ([-r, 0, r].every(q => !m.onRoad(x, d + q, r + 12)) && !m.wetNear(x, d, r + 8) && T.isFree(x, d, r + 10) && !T.onLink(x, d, r + 10) && !(m.reserve && m.reserve(x, d, r + 10)) && m.crags.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 12) ** 2)) { m.crags.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * R.range(...tall) })); break; }
  }
}
// firs where m.wood says, rocks here and there. white: the share under snow; mats: other trees among them
function northWoods(m, R, T, a, b, { white = 0.8, step = 15, size = [5.5, 10.5], rocks = [22, 60], mix = 0, mats = ['bare'] } = {}) {
  for (let d = a; d < b; d += step) for (let x = -10; x < W + 12; x += step) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), r = R.range(...size), f = m.wood(X, D);
    if (f < 0 || R() < 0.16 || !m.open(X, D, r) || (m.grids.length && parcelIn(m.grids, X, D))) continue;
    if (R() < mix) m.props.push({ k: 'oak', r: r * 0.95, v: R.int(0, 3), m: R.pick(mats), x: X, d: D });
    else m.props.push({ k: 'pine', r, v: R.int(0, 3), m: R.chance(white) ? 'pineSnow' : R.chance(0.6) ? 'pine' : 'pineB', x: X, d: D });
  }
  if (rocks) for (let d = a; d < b; d += R.range(...rocks)) { const x = R.range(0, W); if (m.open(x, d, 9)) m.props.push({ k: R.chance(0.3) ? 'boulder' : 'rock', v: R.int(9, 17), a: 0, x, d }); }
}
// timber houses along the road, a second row behind some, sheds and woodpiles between.
// o: { v0, v1, kinds, vs: [lo, hi], church: { s, v }, back: chance of a second row, fits, ruin }
function northVillage(m, R, T, o) {
  const at = (s, u, v) => [(o.x || m.roadX)(v) + s * u, v], A = v => Math.atan2(m.roadDX(v), 1), fits = (x, d, r) => x > 18 && x < W - 18 && m.open(x, d, r) && (!o.fits || o.fits(x, d, r)), vs = o.vs || [0, 5], C = o.church;
  if (C) { const [x, d] = at(C.s, 92, C.v); T.prop('church', 1, 0, x, d, 40); T.patch('gravel', x - 34, x + 34, d - 50, d + 34, { c: 12, n: 10 }); T.link('dirt', 9, x, d - 46, ...at(C.s, 8, d - 46)); for (let i = 0; i < 8; i++) { const a = R() * TAU, tx = x + Math.cos(a) * 48, td = d + Math.sin(a) * 48; if (fits(tx, td, 6)) m.props.push({ k: 'pine', r: R.range(6, 9), v: R.int(0, 3), m: 'pineSnow', x: tx, d: td }); } }
  for (const s of o.sides || [-1, 1]) for (let v = o.v0 + R.range(0, 30); v < o.v1; v += R.range(50, 74)) {
    const turn = R.chance(0.3) ? Math.PI / 2 : 0, [x, d] = at(s, R.range(40, 50), v);
    if (!fits(x, d, 21)) continue;
    T.patch('yard', x - 27, x + 27, d - 26, d + 25, { c: 12, n: 12 });
    T.prop(R.pick(o.kinds), R.int(...vs), A(v) + turn, x, d, 21);
    if (R.chance(0.5)) T.link('dirt', 7, x - s * 12, d - 14, ...at(s, 6, d - 14));
    if (R.chance(o.back === undefined ? 0.5 : o.back)) { const [bx, bd] = at(s, R.range(98, 124), v + R.range(-10, 14)); if (fits(bx, bd, 21)) { T.patch('yard', bx - 25, bx + 25, bd - 25, bd + 24, { c: 12, n: 12 }); T.prop(R.pick(o.kinds), R.int(...vs), A(v) + (R.chance(0.5) ? Math.PI / 2 : 0), bx, bd, 21); T.link('dirt', 7, bx - s * 10, bd - 18, ...at(s, 6, bd - 18)); } }
    for (let i = 0; i < 3; i++) { const [px, pd] = at(s, R.range(30, 96), v + R.range(-34, 34)), k = R.pick(['shedbox', 'shedbox', 'logs', 'car', 'haystack', 'tree', 'tree']); if (!fits(px, pd, 10)) continue; if (k === 'tree') { m.props.push({ k: 'pine', r: R.range(7, 10), v: R.int(0, 3), m: 'pineSnow', x: px, d: pd }); T.solid(px, pd, 7); } else T.prop(k, R.int(0, 3), k === 'logs' ? R.pick([0, Math.PI / 2]) : A(v), px, pd, 10); }
  }
}
// fields in winter: what's ploughed, stubble or grass; hedges bare
const winterCrop = (R, t) => (t === 'orchard' || t === 'wood' ? t : R.pick(['plough', 'plough', 'stubble', 'stubble', 'pasture', 'hay', 'rough']));
function winterProps(m, R, from = 0) {
  for (let i = from; i < m.props.length; i++) { const p = m.props[i]; if (p.k === 'bush') p.v = p.v % 2 ? 6 : 13; else if (p.k === 'oak') { if (p.r > 6.6 && R.chance(0.35)) { p.k = 'pine'; p.m = 'pineSnow'; } else p.m = 'bare'; } else if (p.k === 'cow') p.k = 'rock'; else if (p.k === 'pine') p.m = 'pineSnow'; }
}
// a harbour on the coast, from d0 north: jetties out to the east (s 1) or west
// with boats alongside, net lofts and racks behind them, a breakwater to the south
function northHarbour(m, R, T, d0, n, from, s = 1) {
  for (let i = 0; i < n; i++) {
    const d = d0 + i * 74 + R.range(-6, 6), x = m.shoreX(d, from, s), L = R.pick([52, 60, 68]); if (x < 14 || x > W - 14) continue;
    T.prop('pier', L, Math.PI / 2, x + s * (L / 2 - 10), d); T.solid(x + s * 10, d, 14); T.solid(x + s * 40, d, 16);
    if (R.chance(0.85)) T.prop('trawler', R.int(0, 3), R.pick([1, -1]) * Math.PI / 2 + R.range(-0.08, 0.08), x + s * R.range(26, 40), d + 21, 12);
    if (R.chance(0.6)) T.prop('trawler', R.int(0, 3), R.pick([1, -1]) * Math.PI / 2, x + s * R.range(26, 40), d - 21, 12);
    if (T.isFree(x - s * 24, d + 4, 20) && !m.onRoad(x - s * 24, d, 18)) { T.prop('fishshed', R.int(0, 5), 0, x - s * 24, d + 6, 22); T.patch('gravel', Math.min(x - s * 46, x + s * 2), Math.max(x - s * 46, x + s * 2), d - 26, d + 34, { c: 8, n: 9 }); }
    if (T.isFree(x - s * 56, d - 20, 13)) T.prop('dryrack', i, R.pick([0, 0.1]), x - s * 56, d - 20, 14);
  }
  const x = m.shoreX(d0 - 62, from, s); for (let q = 0; q < 118; q += 7) { const a = q / 118; m.props.push({ k: 'boulder', v: R.int(9, 17), a: 0, x: x + s * q, d: d0 - 62 + 34 * a * a + R.range(-3, 3) }); T.solid(x + s * q, d0 - 62 + 34 * a * a, 6); }
  T.prop('beacon', 0, 0, x + s * 118, d0 - 26, 8);
}
// an army camp: a hard standing with huts on it, wire round it, a gate to the road
function northCamp(m, R, T, L, big, small, nBig, nSmall, gate = 'e') {
  T.patch(L.mat || 'concrete', L.x0, L.x1, L.d0, L.d1, { c: 5, n: 3, seed: L.d0 % 9 });
  for (const [x, d] of [[L.x0 + 8, L.d0 + 10], [L.x1 - 8, L.d1 - 10]]) if (T.isFree(x, d, 5)) T.prop('lampmast', 0, 0, x, d, 4);
  fillLot(m, R, T, L, big, small, nBig, nSmall, (x, d, r) => Math.abs(d - (L.d0 + L.d1) / 2) < 12 + r && Math.abs(x - (gate === 'e' ? L.x1 : L.x0)) < 60);
  const gd = (L.d0 + L.d1) / 2; T.link('road', 14, gate === 'e' ? L.x1 - 14 : L.x0 + 14, gd, m.roadX(gd), gd);
  (m.fences = m.fences || []).push({ pts: [[L.x0 - 7, L.d0 - 7], [L.x1 + 7, L.d0 - 7], [L.x1 + 7, L.d1 + 7], [L.x0 - 7, L.d1 + 7], [L.x0 - 7, L.d0 - 7]], gd });
}
function drawFences(g, c) { for (const f of c.m.fences || []) drawWire(g, c, f.pts, (x, d) => Math.abs(d - f.gd) < 12 || c.m.onRoad(x, d, 0)); }
PLANT.bowser = ['bowser', 2, 6, 14, 1]; PLANT.bunkhut = ['bunkhut', 4, 13, 31, 1]; PLANT.pillbox = ['pillbox', 6, 19, 19]; PLANT.radiomast = ['radiomast', 1, 16, 12];
// poles along the road
function northPoles(m, T, a, b, side = 1, step = 62) { for (let d = a; d < b; d += step) { const x = m.roadX(d) + side * 25; if (x > 8 && x < W - 8 && T.isFree(x, d, 5) && !m.wetNear(x, d, 3)) m.props.push({ k: 'telepole', v: 0, a: Math.atan2(m.roadDX(d), 1), x, d }); } }

// ---------------------------------------------------------------------------
// Painters. Broken ice and cracked ice are both cells round scattered points:
// iceCell finds the one (x, d) is in, and how far it is from the cell's edge.
// ---------------------------------------------------------------------------
const CELL = { e: 0, id: 0, dx: 0, dd: 0 };
function iceCell(x, d, S) {
  const gx = Math.floor(x / S), gd = Math.floor(d / S); let f1 = 1e9, f2 = 1e9, ax = 0, ad = 0, bx = 0, bd = 0, id = 0;
  for (let j = gd - 1; j <= gd + 1; j++) for (let i = gx - 1; i <= gx + 1; i++) {
    const px = (i + 0.12 + 0.76 * Noise.grain(i + 11, j + 57)) * S, pd = (j + 0.12 + 0.76 * Noise.grain(i + 91, j + 23)) * S, q = (px - x) * (px - x) + (pd - d) * (pd - d);
    if (q < f1) { f2 = f1; bx = ax; bd = ad; f1 = q; ax = px; ad = pd; id = Noise.grain(i + 37, j + 151); } else if (q < f2) { f2 = q; bx = px; bd = pd; }
  }
  CELL.e = (f2 - f1) / (2 * Math.max(1, Math.hypot(ax - bx, ad - bd))); CELL.id = id; CELL.dx = x - ax; CELL.dd = d - ad;
  return CELL;
}
// a frozen lake, s out from the shore: white ice and clear dark ice, cracked,
// with the wind's drifts lying across it
function lakeIce(P, m, o, s, x, d, n, gr) {
  const w = Noise.at((x + d * 0.4) / 5 + m.ox, (d - x * 0.4) / 1.9 + m.oy) * 0.72 + Noise.at((x + d * 0.4) / 1.6, (d - x * 0.4) / 0.9) * 0.28, k = smooth(0.4, 0.62, Noise.at(x / 6.2 + 40, d / 5.4 + m.oy) + (n - 0.5) * 0.24), z = (gr - 0.5) * 8 + (n - 0.5) * 14;
  const lie = 0.6 - smooth(0, 1, 1 - s / 16) * 0.24;
  if (w > lie) { P.set(o, w < lie + 0.012 ? [186, 200, 202] : snowTone(x, d, n, gr)); return; }
  let r = 158 - 60 * k + z, g = 176 - 54 * k + z, b = 180 - 48 * k + z;
  if (w > lie - 0.022) { r -= 18; g -= 16; b -= 14; }                  // the drift's shadow edge
  else {
    const c = iceCell(x + (n - 0.5) * 18, d, 74);
    if (c.e < 0.95 && Noise.at(x / 2.6 + 9, d / 2.6) > 0.4) { r += 52; g += 44; b += 38; } else if (c.e < 2.2 && k > 0.4) { r -= 10; g -= 8; b -= 6; }
    if (k > 0.5) { const q = iceCell(x + 400, d + (n - 0.5) * 12, 27); if (q.e < 0.8 && q.id > 0.45) { r += 26; g += 26; b += 24; } }
  }
  P.set(o, [r, g, b]);
}
// the sea in winter, s out from the shore: a shelf of ice along it, floes
// beyond (thick: 0..1, how much of the water they cover), dark water between
function seaIce(P, m, o, s, x, d, n, gr, thick) {
  const shelf = 4 + Noise.at(x / 2.4 + 5, d / 2.4 + m.ox) * 30 * thick + 5 * thick;
  const set = P.set, z = (gr - 0.5) * 7 + (n - 0.5) * 10;
  if (s < shelf) { const e = shelf - s; set(o, e < 2.2 ? [122, 142, 148] : Noise.at(x / 1.7, d / 1.7 + 60) > 0.5 ? snowTone(x, d, n, gr) : [168 + z, 184 + z, 186 + z]); return; }
  const v = Noise.at(x / 8 + m.oy, d / 8 + 17), dens = thick * smooth(0.34, 0.66, v) - 0.12 * smooth(20, 120, s) * (1 - thick);
  if (dens > 0.05) {
    const c = iceCell(x, d, 23), gap = 1.3 + (1 - dens) * 5.5;
    if (c.id < dens * 1.05 && c.e > gap) {
      const e = c.e - gap, lit = (-c.dx - (-c.dd)) * 0.05;      // the sun is upper left: north-west edges bright
      if (e < 2 && c.dx - c.dd > 2) set(o, [112 + z, 134 + z, 142 + z]); else if (e < 2) set(o, [224, 229, 225]); else { const q = c.id * 60 - 26 + z + (Noise.at(x / 1.2, d / 1.2) > 0.6 ? 14 : 0); set(o, [184 + q, 196 + q, 197 + q]); }
      return;
    }
  }
  const w = Noise.at(x / 5 + Noise.at(d / 9, x / 14) * 4, d / 1.5), y = (w > 0.72 ? 15 : w > 0.64 ? 6 : w < 0.27 ? -7 : 0) + (gr - 0.5) * 5 + (v - 0.5) * 16, e = 1 - smooth(0, 70, s - shelf), i = dens > 0.05 && gr > 0.965 ? 44 : 0;
  set(o, [32 + e * 14 + y + i, 50 + e * 18 + y + i, 60 + e * 16 + y + i]);
  if (s < shelf + 1.8 && gr > 0.3) P.tint(o, 150, 168, 172, 0.5);
}
// the shore: s back from the water. True where it's bare wet rock and shingle.
function shoreRock(P, m, o, s, x, d, n, gr, wide = 11) {
  const w = wide * (0.1 + 1.7 * Noise.at(x / 2.4 + 3, d / 2.4 + 8)); if (s > w) return false;
  const z = (gr - 0.5) * 26 + (n - 0.5) * 24 + (Noise.at(x / 0.8, d / 0.8 + 4) - 0.5) * 50;
  P.set(o, s < 2.4 ? [58 + z * 0.5, 62 + z * 0.5, 60 + z * 0.5] : [98 + z, 95 + z, 84 + z]); return true;
}
// a stream frozen over: e out from its edge (negative in it). True if that settles it.
function brookIce(P, m, o, e, x, d, n, gr) {
  if (e < 0) { const w = Noise.at(x / 3.4, d / 3.4), q = (w > 0.6 ? 0 : w > 0.52 ? -14 : -34) + (gr - 0.5) * 8 + (iceCell(x, d, 22).e < 0.9 ? 24 : 0); P.set(o, w > 0.68 ? snowTone(x, d, n, gr) : [150 + q, 168 + q, 170 + q]); return true; }
  if (e < 6) { P.set(o, e < 2 ? [112, 122, 124] : [222, 228, 224]); return true; }
  return false;
}

// a river that's still running: e out from its edge (negative in it), b across the
// stream; ice: 0..1, how much there is along the banks and drifting down it
function openRiver(P, m, o, e, x, b, d, n, gr, ice) {
  if (!ice) return P.river(o, e, x, b, x, d, n, gr);
  if (e < 0) { seaIce(P, m, o, -e, x, d, n, gr, ice); return true; }
  return e < 9 && shoreRock(P, m, o, e, x, d, n, gr, 7);
}

// ---------------------------------------------------------------------------
// The whole ground pass. F: { water: 'ice' or 'sea', floes: d → 0..1,
// first(P, o, x, d, n, gr, wet): true where the mission paints the pixel itself,
// ground(P, o, x, d, n, gr): what's under the snow, if not grass and earth,
// bare(x, d): keep the snow off (0..1), relief: see northRelief, after(c, P) }
// ---------------------------------------------------------------------------
function* northShade(c, F = {}) {
  const { m, d0, d1, cw, ch, buf } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P;
  const L = m.lakesBy(d0 - 40, d1 + 40), sea = F.water === 'sea', floes = F.floes || (() => 0.5);
  const B = m.brooks.map(b => { const at = new Float32Array(cw), f = new Float32Array(cw); for (let i = 0; i < cw; i++) { at[i] = X[i] < (b.x0 || -99) || X[i] > (b.x1 || 999) ? 1e6 : b.at(X[i]); f[i] = P.lean(b.at, X[i]); } return { at, f, hw: b.hw, open: b.open }; }).filter(b => b.at.some(v => v > d0 - 60 && v < d1 + 60));
  const G = m.grids.length > 0;
  for (let j = 0; j < ch; j++) {
    if (j && j % 34 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = G ? P.rows(m.grids, d) : null, wood = m.woody(d) > 0, th = sea ? floes(d) : 0;
    pixel: for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), z = (gr - 0.5) * 16 + (n - 0.5) * 26;
      let wet = L.length ? m.depth(x, d, L) + (n - 0.5) * 9 : -99;
      if (F.first && F.first(P, o, x, d, n, gr, wet)) continue;
      for (const b of B) { const v = Math.abs(d - b.at[i]) * b.f[i];
        if (b.open !== undefined) { if (openRiver(P, m, o, v - b.hw + (n - 0.5) * 6, x, d - b.at[i], d, n, gr, b.open)) continue pixel; continue; }
        if (wet > -30) wet -= 38 * (1 - smooth(b.hw, b.hw + 46, v)); if (wet < 0 && brookIce(P, m, o, v - b.hw - (wet > -30 ? (wet + 30) * 0.5 : 0) + (n - 0.5) * 7, x, d, n, gr)) continue pixel; }      // (a river's ice fans out into the sea)
      if (L.length) {
        if (wet > 0) { if (sea) seaIce(P, m, o, wet, x, d, n, gr, th); else lakeIce(P, m, o, wet, x, d, n, gr); continue; }
        if (wet > -18 && shoreRock(P, m, o, -wet, x, d, n, gr, sea ? 13 : 5)) continue;
      }
      if (F.ground) F.ground(P, o, x, d, n, gr, z);
      else { const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3; set(o, w > 0.52 ? [126 + z, 120 + z, 104 + z] : [98 + z, 98 + z, 78 + z]); }
      const field = G && P.fields(o, rows, x, d, n, gr), f = wood && !field ? m.wood(x, d) : -1;
      if (f > -0.04) tint(o, 66 + z, 64 + z, 48 + z, 0.75 * smooth(-0.04, 0.05, f));
      if (field && !F.green) { const y = (buf[o] + buf[o + 1] + buf[o + 2]) / 3; tint(o, y + 16, y + 14, y + 4, 0.58); }      // winter colours, a hoar frost
      // snow lies thinner under firs, thicker in the furrows
      const s = m.snow(x, d) + (n - 0.5) * 0.14 - (f > 0 ? 0.13 : 0) + (field ? (118 - buf[o]) * 0.0036 : 0) - (F.bare ? F.bare(x, d) : 0);
      if (s > 0.38) tint(o, ...snowTone(x, d, n, gr), Math.min(0.95, (s - 0.38) * 9));
    }
  }
  if (F.floor) { yield; yield* F.floor(c, P); }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
  // how the snow lies along roads and slabs: everywhere in real cold, in scraps in a thaw
  const lies = (x, d) => { const k = m.cover(d); return k > 0.58 || (k > 0.47 && Noise.at(x / 2.3 + 11, d / 2.3) < (k - 0.45) * 5); }, white = d => m.cover(d) > 0.47;
  if (m.tracks.length) { landRails(c, P, m.tracks, m.cover((d0 + d1) / 2) > 0.55 ? { snow: () => 1 } : {}); yield; }
  if (white(d0) || white(d1)) {
    const slabs = m.patches.filter(p => p.mat === 'concrete' && p.d1 > d0 && p.d0 < d1), onSlab = (x, d) => slabs.some(p => x > p.x0 && x < p.x1 && d > p.d0 && d < p.d1), paved = m.links.filter(l => l.kind !== 'dirt');
    snowBanks(c, P, paved, (x, d) => m.onRoad(x, d, -3) || onSlab(x, d) || !lies(x, d));
    if (m.roads.length && d0 < m.road1 && d1 > m.road0) for (let j = 0; j < ch; j++) {        // ploughed up along the road
      const d = d1 - (j + 0.5) * U; if (d > m.road1 || d < m.road0) continue; const rx = m.roadX(d);
      for (let i = Math.max(0, ((rx - 30 + CHUNK_PAD) * PX) | 0), e = Math.min(cw - 1, ((rx + 30 + CHUNK_PAD) * PX) | 0); i <= e; i++) { const u = Math.abs(X[i] - rx), n = Noise.at(X[i] / 1.4, d / 1.4); if (u > 11 && u < 13.5 + n * 7 && lies(X[i], d) && !onSlab(X[i], d) && m.brookGap(X[i], d) > 4 && !m.links.some(l => l.kind !== 'runway' && Math.abs(l.ad - d) < 70 && segDist(l, X[i], d) < l.w / 2)) set((j * cw + i) * 4, u > 15.5 ? [172, 182, 184] : [226, 231, 227]); }
    }
    if (slabs.length) { yield; snowDrifts(c, P, (x, d) => (onSlab(x, d) ? 0.5 : 0)); }
  }
  if (m.craters.length) { yield; landCraters(c, P); }
  if (F.after) { yield; F.after(c, P); }
  yield;
  yield* northRelief(c, P, F.relief || {});
  yield;
}

// Crags, valley sides (hill: d → x → height there) and a cliff across the top
// (ridge: { d0, d1, high, cut, ledges }), dug away round the guns at their feet
function* northRelief(c, P, o) {
  const { m } = c, Q = o.ridge, hill = o.hill, tan = o.rock || 'grey';
  yield* landRelief(c, P, {
    max: o.max || 62,
    near: (a, b) => !!hill || (Q && b > Q.d0 && a < Q.d1) || m.crags.some(q => q.d + q.r * 1.1 + 20 > a && q.d - q.r * 1.1 - 20 < b),
    at(d) {
      const C = m.crags.filter(b => Math.abs(b.d - d) < b.r * 1.1 + 20), K = hill && hill(d), q = Q && d > Q.d0 && d < Q.d1, B = m.bays.filter(b => d > b.d - (b.r + 24) * 1.9 && d < b.d + b.r + 24);
      if (!C.length && !K && !q) return null;
      return x => {
        let h = K ? K(x) : 0;
        for (const b of C) if (Math.abs(x - b.x) < b.r * 1.2 + 16) h = Math.max(h, cragHeight(b, x, d));
        if (q) h = Math.max(h, ridgeHeight(m, x, d, Q.high, Q.cut || 0, Q.ledges));
        if (h > 0) for (const b of B) { const dd = d - b.d, e = Math.hypot(x - b.x, dd < 0 ? dd * 0.54 : dd) + (Noise.at(x / 1.3 + 7, d / 1.3) - 0.5) * 16; if (e < b.r + 16) h *= smooth(b.r + 3, b.r + 13, e); }
        return h < 0.4 ? 0 : h;
      };
    },
    top(x, d, h, n, gr, g2) { const s = m.snow(x, d) + (Noise.at(x / 1.7 + 50, d / 3) - 0.5) * 0.4 - g2 * 0.5 + 0.1; if (s > 0.42) return snowTone(x, d, n, gr); const z = (gr - 0.5) * 18 + (n - 0.5) * 30; return o.top ? o.top(x, d, h, n, gr, g2, z) : [128 + z, 122 + z, 106 + z]; },
    wall: (x, d, z, n, gr) => (z > 8 && m.cover(d) > 0.55 && Noise.at(x / 1.2, z / 3) > 0.7 ? [200, 206, 204] : rockWall(tan, x, d, z, n, gr)),
  });
}
// cracks running out over a sheet of ice, drawn in the paint pass: branching, roughly straight
function iceCracks(m, R, a, b, step) {
  m.cracks = m.cracks || [];
  const run = (x, d, h, n, w) => { const L = [[x, d]]; for (let i = 0; i < n; i++) { h += R.range(-0.32, 0.32); x += Math.cos(h) * R.range(12, 26); d += Math.sin(h) * R.range(12, 26); if (m.depth(x, d) < 8) break; L.push([x, d]); if (w > 1 && R.chance(0.3)) run(x, d, h + R.pick([-1, 1]) * R.range(0.5, 1.1), R.int(2, 5), 1); } if (L.length > 1) m.cracks.push({ L, w, d: L[0][1] }); };
  for (let d = a; d < b; d += R.range(...step)) { const x = R.range(90, W - 90); if (m.depth(x, d) > 24) run(x, d, R() * TAU, R.int(5, 12), 2); }
}
function drawIceCracks(g, c) {
  for (const k of c.m.cracks || []) if (c.near(k.d, 340)) for (const [o, col, w] of [[1.6, 'rgba(56,84,90,0.55)', 1.6], [0, 'rgba(224,229,225,0.9)', k.w > 1 ? 1.8 : 1.2]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); k.L.forEach(([x, d], i) => (i ? g.lineTo(x + o, -d + o) : g.moveTo(x + o, -d + o))); g.stroke(); }
}
