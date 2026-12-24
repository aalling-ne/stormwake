'use strict';
// ---------------------------------------------------------------------------
// Operation Switchback (Act II, mission 6): the long haul. With the
// Juggernaut gone, the Directorate feeds the Kessel line over the Vossberg
// high road and an airlift. Kestrel flight (Tinker on the wing) flies the
// whole road: the foothills, the switchbacks up the Brannock escarpment, the
// Brannock viaduct, Rook airstrip on the plateau, the snowy high road, and
// Hagen Pass, where the Bastion's wall closes the road.
// About twice the length of the earlier sorties, so the ammunition comes from
// the enemy: supply transports and munitions carriers drop crates.
// New units: munitions carriers (drop a crate), Hailstorm rocket trucks
// (saturate the area you were in), Vulture heavy fighters (armored, throw
// flak), and the Bastion. Map, painter, art, placement, script and boss.
// ---------------------------------------------------------------------------

const SZ = {
  ESC0: 4500, ESC1: 8500,       // Brannock escarpment: the road climbs in switchbacks
  GORGE: 9750,                  // Brannock gorge and the viaduct across it
  STRIP0: 12050, STRIP1: 14350, // Rook airstrip on the plateau
  SNOW: 15100,                  // snow on the high road from here
  PASS0: 20900,                 // Hagen Pass: the cliffs close in
  BOSS: 24400,                  // the Bastion comes into view
  FORT: 25360,                  // the Bastion's wall across the pass
  GEN_END: 27600,
};
const GORGE_HALF = 105;         // half the gorge's width, in distance
const SB_SPAN = 70;             // length of one viaduct span

const SWITCHBACK_STOPS = [
  [-1e9, [120, 104, 72]],
  [SZ.ESC0 - 300, [120, 104, 72]],
  [SZ.ESC0 + 400, [124, 98, 70]],
  [SZ.ESC1, [118, 96, 70]],
  [SZ.GORGE + 700, [104, 102, 78]],
  [SZ.STRIP1 + 200, [106, 102, 80]],
  [SZ.SNOW + 700, [116, 112, 96]],
  [SZ.PASS0, [116, 112, 98]],
  [SZ.PASS0 + 900, [106, 102, 94]],
  [1e9, [106, 102, 94]],
];
// ---------------------------------------------------------------------------
function generateSwitchback(seed) {
  const R = makeRng(seed ^ 0x51ab7c03);
  const m = { seed, stops: SWITCHBACK_STOPS, shadeGround: shadeSwitchback, paint: paintSwitchback, roadArc: true, gaps: [] };
  m.ox = R() * 200; m.oy = R() * 200; m.dry = true;
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;

  // the high road: meanders, then switchbacks up the escarpment (straight
  // legs, tight bends), dead straight over the viaduct, along the west edge
  // of the airstrip, and up the middle of the pass to the Bastion's gate
  const zig = d => (2 / Math.PI) * Math.asin(0.985 * Math.sin((d - SZ.ESC0) * TAU / 760));
  const band = (a, b, d, e = 300) => smooth(a - e, a, d) * (1 - smooth(b, b + e, d));
  m.roadX = d => {
    let x = 300 + 90 * Math.sin(d * 0.0009 + p1) + 20 * Math.sin(d * 0.003 + p2);
    x = lerp(x, 300 + 205 * zig(d), band(SZ.ESC0 + 100, SZ.ESC1 - 100, d, 400));
    x = lerp(x, 300, band(SZ.GORGE - 350, SZ.GORGE + 350, d));
    x = lerp(x, 135 + 22 * Math.sin(d * 0.002 + p0), band(SZ.STRIP0 - 200, SZ.STRIP1 + 200, d, 500));
    x = lerp(x, 300 + 26 * Math.sin(d * 0.0016 + p0) * (1 - smooth(SZ.FORT - 900, SZ.FORT - 400, d)), smooth(SZ.PASS0, SZ.PASS0 + 800, d));
    return x;
  };
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = SZ.FORT - 40;
  // across a steep leg the road is narrower measured straight across the screen
  m.onRoad = (x, d, r) => d < m.road1 && Math.abs(x - m.roadX(d)) < (16 + r) * Math.hypot(1, m.roadDX(d));

  // Brannock gorge runs across the map; the river is at the bottom
  m.gorgeD = x => SZ.GORGE + 34 * Math.sin(x * 0.009 + p0) + 14 * Math.sin(x * 0.023 + p2);
  m.inGorge = (x, d, pad = 0) => Math.abs(d - m.gorgeD(x)) < GORGE_HALF + pad;
  m.riverD = x => m.gorgeD(x) + 10 * Math.sin(x * 0.04 + p1);
  m.onWater = (x, d) => Math.abs(d - m.riverD(x)) < 22;
  const g0 = m.gorgeD(300);
  m.viaduct = { x: 300, d0: g0 - GORGE_HALF - 24, d1: g0 + GORGE_HALF + 24, spans: [g0 - SB_SPAN, g0, g0 + SB_SPAN] };

  // Rook airstrip: runway to the east, apron and hangars in the middle
  m.strip = {
    rw: { x: 450, w: 54, d0: SZ.STRIP0, d1: SZ.STRIP1 },
    apron: { x0: 250, x1: 382, d0: SZ.STRIP0 + 300, d1: SZ.STRIP1 - 360 },
    taxi: { x: 405 },
    links: [SZ.STRIP0 + 420, SZ.STRIP1 - 480],
  };
  const S = m.strip;
  m.inStrip = (x, d, r) =>
    (d > S.rw.d0 - 20 && d < S.rw.d1 + 20 && Math.abs(x - S.rw.x) < S.rw.w / 2 + r + 6) ||
    (d > S.apron.d0 - 10 && d < S.apron.d1 + 10 && x > S.apron.x0 - r && x < S.taxi.x + r + 8);

  // Hagen Pass: cliffs close in from both sides
  const nar = d => smooth(SZ.PASS0, SZ.PASS0 + 1600, d);
  m.passL = d => -70 + nar(d) * (210 + 26 * Math.sin(d * 0.004 + p1) + 12 * Math.sin(d * 0.013));
  m.passR = d => W + 70 - nar(d) * (210 + 26 * Math.sin(d * 0.0037 + p2) + 12 * Math.sin(d * 0.011 + 1));
  m.inCliff = (x, d, pad = 0) => d > SZ.PASS0 && (x < m.passL(d) + pad || x > m.passR(d) - pad);

  m.reserved = (x, d, r) =>
    m.inGorge(x, d, r + 16) || m.inStrip(x, d, r) || m.inCliff(x, d, -r) ||
    (d > m.viaduct.d0 - 30 && d < m.viaduct.d1 + 30 && Math.abs(x - 300) < 40 + r) || d > SZ.FORT - 260;

  // the escarpment climbs in rock steps: a face to the south, its top running
  // back into the slope behind
  m.strata = [];
  for (let d = SZ.ESC0 - 160; d < SZ.ESC1 + 260; d += R.range(85, 135)) m.strata.push({ d, a: R() * TAU, amp: R.range(10, 26), h: R.range(16, 30), k: R.range(0.006, 0.014) });
  m.roads = [{ x: m.roadX, d0: m.road0, d1: m.viaduct.d0 + 6, half: 11, arc: true }, { x: m.roadX, d0: m.viaduct.d1 - 6, d1: m.road1, half: 11, arc: true }];
  const offRoad = (x, d) => Math.abs(x - m.roadX(d)) / Math.hypot(1, m.roadDX(d));
  // room either side of the road at (x, d), looking along it: the bends are tight
  m.clearRoad = (x, d) => Math.min(offRoad(x, d), offRoad(x, d - 22) + 5, offRoad(x, d + 22) + 5);
  // mesas in the foothills, crags on the high road
  m.mesas = []; m.crags = [];
  const clearOf = (x, d, r) => {
    for (const dd of [-r, -r / 2, 0, r / 2, r]) if (Math.abs(x - m.roadX(d + dd)) < (r + 34) * Math.hypot(1, m.roadDX(d + dd))) return false;
    return !m.inGorge(x, d, r + 20) && !m.inStrip(x, d, r + 20) && m.mesas.concat(m.crags).every(o => dist2(o.x, o.d, x, d) > (o.r + r + 20) ** 2);
  };
  const strew = (list, a, b, step, size, squash, tall) => { for (let d = a; d < b; d += R.range(...step)) { const r = R.range(...size); for (let t = 0; t < 10; t++) { const x = R.range(-50, 650); if (clearOf(x, d, r)) { list.push(Object.assign(landBlob(R, x, d, r, squash), { h: r * R.range(...tall) + 8 })); break; } } } };
  strew(m.mesas, 480, SZ.ESC0 - 300, [130, 260], [34, 78], 0.8, [0.42, 0.58]);
  strew(m.crags, SZ.GORGE + 560, SZ.STRIP0 - 120, [170, 300], [36, 66], 0.8, [0.5, 0.75]);
  strew(m.crags, SZ.SNOW - 200, SZ.PASS0 + 300, [120, 210], [40, 96], 0.8, [0.55, 0.85]);
  const onRock = (x, d, r) => m.mesas.some(b => Math.abs(b.d - d) < b.r + r + 20 && blobInside(b, x, d) > -14 - r) || m.crags.some(b => Math.abs(b.d - d) < b.r + r + 20 && blobInside(b, x, d) > -8 - r);
  // how deep in snow: patches from the snow line on, thicker to the north
  m.snow = (x, d) => (d < SZ.SNOW - 500 ? 0 : Noise.at(x / 4.4 + m.ox, d / 4.4 + m.oy) * 0.62 + Noise.at(x / 1.5, d / 1.5 + m.oy) * 0.38 + 0.3 * smooth(SZ.SNOW - 500, SZ.SNOW + 2600, d) - 0.27 - 0.07 * smooth(SZ.PASS0 - 300, SZ.PASS0 + 900, d));

  // ---- what people have built here ----
  m.grids = []; m.craters = []; m.air = { runway: S.rw };
  const T = landTools(m), { prop, patch, link, isFree } = T, ap = S.apron, V = m.viaduct;
  const open = (x, d, r) => m.clearRoad(x, d) > 22 + r && !m.reserved(x, d, r) && !onRock(x, d, r) && !m.inCliff(x, d, r + 8);
  for (const d of [640, 2060, 3300]) { const s = m.roadX(d) > 300 ? -1 : 1; landHamlet(m, R, T, m.roadX(d) + s * 104, d, 4, open); }
  // the toll house and inn before the viaduct, a post on the far side, farms up the high road
  const house = (k, v, x, d, a, r = 24) => { for (let t = 0; t < 40; t++) { const q = Math.sqrt(t) * 14, px = clamp(x + Math.cos(t * 2.4) * q, 34, W - 34), pd = d + Math.sin(t * 2.4) * q; if (open(px, pd, r) && isFree(px, pd, r + 4)) { patch('yard', px - r - 6, px + r + 6, pd - r - 8, pd + r + 4, { c: 14, n: 12 }); prop(k, v, a, px, pd, r); return; } } };
  house('chalet', 2, 370, V.d0 - 150, 0); house('chalet', 0, 236, V.d0 - 190, Math.PI / 2); house('hut', 1, 360, V.d1 + 110, 0, 22);
  for (let d = SZ.SNOW + 300, i = 0; d < SZ.PASS0; d += R.range(560, 900), i++) { const s = R.chance(0.5) ? -1 : 1; house('chalet', R.int(0, 5), m.roadX(d) + s * 70, d, R.range(-0.4, 0.4)); if (R.chance(0.6)) house('chalet', R.int(0, 5), m.roadX(d) + s * 118, d + 34, R.range(-0.4, 0.4)); }
  // wires beside the road
  for (let d = 60; d < SZ.PASS0 - 200; d += 62) { const x = m.roadX(d) + 26 * Math.hypot(1, m.roadDX(d)); if (m.clearRoad(x, d) > 20 && !m.reserved(x, d, 3) && isFree(x, d, 6) && x < W - 6) prop('telepole', 0, Math.atan2(m.roadDX(d), 1), x, d, 4); }
  // Rook airstrip
  patch('concrete', ap.x0, ap.x1, ap.d0, ap.d1, { c: 2, n: 0, seed: 4 });
  link('runway', S.rw.w, S.rw.x, S.rw.d0 + 20, S.rw.x, S.rw.d1 - 20);
  link('taxi', 22, S.taxi.x, ap.d0 - 120, S.taxi.x, ap.d1 + 120);
  for (const ld of S.links) link('taxi', 22, S.taxi.x, ld, S.rw.x, ld);
  for (const ld of [ap.d0 + 80, ap.d1 - 120]) link('dirt', 13, m.roadX(ld), ld, ap.x0 + 4, ld);
  for (const [k, v, x, d, a, r] of [['tent', 0, 212, ap.d0 + 180, 0, 16], ['tent', 0, 212, ap.d0 + 226, 0, 16], ['tent', 2, 206, ap.d0 + 290, 0, 26], ['hut', 1, 212, ap.d1 - 420, 0, 22], ['hut', 1, 212, ap.d1 - 360, 0, 22], ['office', 1, 214, ap.d1 - 250, 0, 28],
    ['crates', 1, 262, ap.d0 + 40, 0, 12], ['crates', 3, 262, ap.d1 - 60, 0, 12], ['bowser', 0, 366, ap.d0 + 60, 0.3, 14], ['watertower', 0, 540, S.rw.d0 + 480, 0, 14], ['hut', 0, 540, S.rw.d0 + 560, 0, 22], ['hut', 0, 540, S.rw.d0 + 610, 0, 22], ['bowser', 1, 505, S.rw.d0 + 250, 0, 14]]) { prop(k, v, a, x, d, r); if (r > 14) patch('yard', x - r - 4, x + r + 4, d - r - 4, d + r + 2, { c: 10, n: 9 }); }
  for (let d = ap.d0 + 60; d < ap.d1; d += 240) prop('lampmast', 0, 0, ap.x0 + 4, d);

  // ---- what may stand where ----
  const base = m.reserved;
  m.reserved = (x, d, r) => base(x, d, r) || onRock(x, d, r) || !isFree(x, d, r + 2);
  const blocked = (x, d, r) => m.clearRoad(x, d) < 17 + r || m.reserved(x, d, r) || m.inCliff(x, d, 14) || T.onLink(x, d, r);
  // guns keep off the lips of the ledges
  const onLedge = (x, d, r) => m.strata.some(s => { const t = d - s.d - s.amp * Math.sin(x * s.k + s.a) - 6 * Math.sin(x * 0.05 + s.a * 3); return t > -r - 14 && t < r + 9; });
  landSites(m, T, { blocked: (x, d, r) => onLedge(x, d, r) || m.reserved(x, d, r + 2) || m.inCliff(x, d, r + 4) || m.clearRoad(x, d) < 20 + r || T.onLink(x, d, r), road: (x, d) => (d > SZ.SNOW - 600 || Math.abs(m.roadDX(d)) > 0.7 || m.inStrip(x, d, 60) ? 1e4 : m.roadX(d)) });
  landScrub(m, R, { d0: -20, d1: SZ.GORGE + 700, blocked, thin: 0.02 });
  // firs on the plateau and the high road
  for (let d = SZ.GORGE + 120; d < SZ.GEN_END; d += 16) for (let x = -10; x < W + 12; x += 16) {
    const X = x + R.range(-7, 7), D = d + R.range(-7, 7), q = Noise.at(X / 5 + m.oy, D / 5 + 31) * 0.7 + Noise.at(X / 1.8, D / 1.8) * 0.3, r = R.range(5.5, 10);
    if (q < 0.52 + 0.06 * smooth(SZ.SNOW, SZ.PASS0, D) || R() < 0.25 || blocked(X, D, r)) continue;
    m.props.push({ k: 'pine', r, v: R.int(0, 3), m: D > SZ.SNOW && m.snow(X, D) > 0.4 ? 'pineSnow' : R.pick(['pine', 'pineB']), x: X, d: D });
  }
  for (let d = SZ.GORGE + 200; d < SZ.GEN_END; d += R.range(24, 60)) { const x = R.range(0, W); if (!blocked(x, d, 9)) m.props.push({ k: 'rock', v: R.int(0, 8), a: 0, x, d }); }
  m.props.sort((a, b) => a.d - b.d);
  return m;
}
MAT.pineSnow = ramp('#141c16', '#22352c', '#4a5f58', '#a3b6bc', '#e0e5e1');

const SB_GORGE = 104;           // how deep the gorge is
function* shadeSwitchback(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint, set } = P, S = m.strip;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), turf = smooth(SZ.GORGE + 200, SZ.GORGE + 700, d) * (1 - smooth(SZ.SNOW - 300, SZ.SNOW + 900, d)), cold = smooth(SZ.SNOW - 300, SZ.SNOW + 700, d), air = d > S.rw.d0 - 60 && d < S.rw.d1 + 60;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      if (cold < 1) dryGround(P, m, o, x, d, n, gr);
      if (turf > 0 || cold > 0) {
        const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, z = (gr - 0.5) * 16 + (n - 0.5) * 26;
        tint(o, ...(w > 0.55 ? [134 + z, 124 + z, 88 + z] : w < 0.36 ? [86 + z, 92 + z, 58 + z] : [106 + z, 108 + z, 70 + z]), 0.7 * turf);
        if (cold > 0) tint(o, ...(w > 0.52 ? [126 + z, 120 + z, 104 + z] : [98 + z, 98 + z, 78 + z]), 0.7 * cold);
      }
      if (air) {        // the strip's grass, cut short and driven over
        const q = Math.min(x - 236, 498 - x, d - S.rw.d0 + 40, S.rw.d1 + 40 - d) + (n - 0.5) * 24;
        if (q > 0) { const z = (gr - 0.5) * 12 + (n - 0.5) * 24 + (Math.floor(d / 24) & 1 ? 4 : -4); tint(o, 116 + z, 114 + z, 70 + z, Math.min(0.7, q / 14)); }
      }
      if (cold > 0) { const s = m.snow(x, d) + (n - 0.5) * 0.14; if (s > 0.4) tint(o, ...snowTone(x, d, n, gr), Math.min(0.94, (s - 0.4) * 9)); }
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
  // snow thrown up along the road's edges
  if (d1 > SZ.SNOW) for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U, rx = m.roadX(d), f = 1 / Math.hypot(1, m.roadDX(d));
    for (let i = Math.max(0, ((rx - 34 + CHUNK_PAD) * PX) | 0), e = Math.min(cw - 1, ((rx + 34 + CHUNK_PAD) * PX) | 0); i <= e; i++) {
      const u = Math.abs(X[i] - rx) * f, n = Noise.at(X[i] / 1.4, d / 1.4), s = m.snow(X[i], d);
      if (d < m.road1 && s > 0.3 && u > 9.5 && u < 13 + n * 6) set((j * cw + i) * 4, u > 14 ? [172, 182, 184] : [224, 229, 225]);
    }
  }
  yield;
  const strata = m.strata.filter(s => s.d + 170 > d0 - 60 && s.d - 50 < d1 + 100), G = SB_GORGE, passAt = d1 > SZ.PASS0 - 100;
  const cliff = d => { const L = m.passL(d), Q = m.passR(d); return x => { const s = Math.max(L - x, x - Q) + (Noise.at(x / 3 + m.ox, d / 3) - 0.5) * 30 + (Noise.at(x / 1.1, d / 1.1) - 0.5) * 8; return s < -10 ? 0 : 92 * smooth(SZ.PASS0 - 40, SZ.PASS0 + 500, d) * (0.1 * smooth(-10, 0, s) + 0.36 * smooth(0, 4, s) + 0.3 * smooth(22, 27, s) + 0.24 * smooth(50, 90, s) * (0.5 + Noise.at(x / 3, d / 3))); }; };
  const chasm = (x, d) => { const v = d - m.gorgeD(x) + (Noise.at(x / 1.7 + 3, d / 3) - 0.5) * 14, a = Math.abs(v); return a > GORGE_HALF ? 0 : -G * (0.5 * smooth(GORGE_HALF, GORGE_HALF - 5, a) + 0.5 * smooth(GORGE_HALF - 15, GORGE_HALF - 22, a)); };
  const rock = d => (d > SZ.SNOW - 800 ? 'grey' : 'tan');
  // how far each spot is from the road, worked out every 6 units and blended between
  const RQ = 6, RX0 = X[0], RN = Math.ceil((X[cw - 1] - RX0) / RQ) + 2, rooms = new Map();
  const roomRow = k => { let r = rooms.get(k); if (!r) { r = new Float32Array(RN); for (let i = 0; i < RN; i++) r[i] = m.clearRoad(RX0 + i * RQ, k * RQ); rooms.set(k, r); } return r; };
  yield* landRelief(c, P, {
    max: 98, min: G,
    near: (a, b) => strata.length || passAt || mesaNear(m.mesas, a, b) || mesaNear(m.crags, a, b) || (b > SZ.GORGE - 170 && a < SZ.GORGE + 170),
    at(d) {
      const rk = Math.floor(d / RQ), M = mesaRow(m.mesas, d), C = m.crags.filter(b => Math.abs(b.d - d) < b.r * 1.1 + 20), gorge = Math.abs(d - SZ.GORGE) < 170, K = d > SZ.PASS0 - 40 ? cliff(d) : null, L = strata.filter(s => d > s.d - 40 && d < s.d + 170);
      if (!M && !C.length && !gorge && !K && !L.length) return null;
      const ra = L.length && roomRow(rk), rb = L.length && roomRow(rk + 1), rf = d / RQ - rk;
      return x => {
        if (gorge) return chasm(x, d);
        let h = M ? M(x) : 0;
        for (const b of C) if (Math.abs(x - b.x) < b.r * 1.2 + 16) h = Math.max(h, cragHeight(b, x, d));
        if (K) h = Math.max(h, K(x));
        if (L.length) {
          const u = (x - RX0) / RQ, i = u | 0, f = u - i, room = lerp(lerp(ra[i], ra[i + 1], f), lerp(rb[i], rb[i + 1], f), rf); if (room > 15) for (const s of L) {
            const t = d - s.d - s.amp * Math.sin(x * s.k + s.a) - 6 * Math.sin(x * 0.05 + s.a * 3) + (Noise.at(x / 1.8 + s.a * 9, d / 5) - 0.5) * 16;
            if (t > 0) h = Math.max(h, s.h * smooth(0, 3, t) * (1 - smooth(8, 118, t)) * smooth(15, 34, room) * (0.45 + 0.8 * Noise.at(x / 6 + s.a * 20, s.a)));
          }
        }
        return h;
      };
    },
    top(x, d, h, n, gr, g2) {
      if (h < 0) {      // the floor of the gorge: scree, then the river
        const e = Math.abs(d - G * TILT - m.riverD(x)) - 20 + (n - 0.5) * 7, z = (gr - 0.5) * 24 + (n - 0.5) * 34;
        const v = d - m.gorgeD(x), dim = 0.5 + 0.3 * smooth(-GORGE_HALF + 34, 10, v);
        if (h > -G * 0.9) return [128 * dim + z, 102 * dim + z, 72 * dim + z];
        if (e < 0) { const w = Noise.at(x / 6, d / 1.2), y = (w > 0.66 ? 34 : w < 0.3 ? -8 : 0) + (gr - 0.5) * 8 + smooth(-18, 0, e) * 26; return e > -3 && n > 0.4 ? [190, 194, 176] : [50 + y, 78 + y, 88 + y]; }
        return e < 6 ? [84 + z, 70 + z, 52 + z] : [132 * dim + z, 108 * dim + z, 80 * dim + z];
      }
      const z = (gr - 0.5) * 18 + (n - 0.5) * 30;
      if (d > SZ.SNOW - 500) { const pass = d > SZ.PASS0 - 40 && m.inCliff(x, d, 30), s = m.snow(x, d) + (pass ? (Noise.at(x / 1.7 + 50, d / 3) - 0.5) * 0.5 - 0.02 : smooth(12, 46, h) * 0.4) - g2 * 0.5; return s > 0.42 ? snowTone(x, d, n, gr) : [128 + z, 122 + z, 106 + z]; }
      if (d > SZ.GORGE + 150) return rockTop('grey', x, d, n, gr);
      if (d > SZ.ESC0 - 320 && h < 34) return h < 5 ? null : [150 + z, 122 + z, 84 + z];
      return h < 9 ? [146 + z, 121 + z, 82 + z] : rockTop('tan', x, d, n, gr);
    },
    wall: (x, d, z, n, gr) => { const q = rockWall(rock(d), x, d, z + 200, n, gr), k = z < 0 ? 0.62 + 0.4 * (1 + z / G) : 1; return z > 8 && d > SZ.SNOW && Noise.at(x / 1.2, z / 3) > 0.72 ? [200, 206, 204] : [q[0] * k, q[1] * k, q[2] * k]; },
  });
  yield;
}

function paintSwitchback(g, c) {
  const { m, d0, d1, near } = c, V = m.viaduct, S = m.strip;
  g.lineJoin = 'round'; g.lineCap = 'butt';
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  // the road's centre line, in dashes measured along it
  for (let k = Math.floor((d0 - 40) / 24); k * 24 < d1 + 40; k++) {
    const pts = []; for (let q = 0; q <= 24; q += 4) { const d = k * 24 + q; pts.push([m.roadX(d), d]); }
    if (k * 24 + 24 > m.road1 || (k * 24 + 20 > V.d0 && k * 24 < V.d1)) continue;
    line('rgba(199,154,46,0.75)', 2, pts, [12, 12]);
  }
  // the gorge's near lip
  if (d1 > SZ.GORGE - 170 && d0 < SZ.GORGE) for (const [col, w, o] of [['rgba(20,16,12,0.5)', 5, 3], ['rgba(196,170,116,0.6)', 2, -1]]) { const pts = []; for (let x = c.X0; x <= c.X1; x += 4) pts.push([x, m.gorgeD(x) - GORGE_HALF + o + (Noise.at(x / 1.7 + 3, SZ.GORGE / 3) - 0.5) * 12]); line(col, w, pts); }
  // the viaduct: tall stone piers down into the gorge, then the deck (the spans are targets)
  if (d1 > V.d0 - 90 && d0 < V.d1 + 60) {
    // its shadow, far off on the gorge floor and up the north wall
    g.fillStyle = 'rgba(10,14,12,0.4)'; g.beginPath();
    for (const [i, [x, d]] of [[V.x + 44, V.d0 - 4], [V.x + 86, V.d0 - 4], [V.x + 86, V.d1 - 74], [V.x + 34, V.d1 - 20], [V.x, V.d1 - 20], [V.x + 44, V.d1 - 74]].entries()) i ? g.lineTo(x, -d) : g.moveTo(x, -d);
    g.fill();
    for (const pd of [V.spans[2] + SB_SPAN / 2, V.spans[2] - SB_SPAN / 2, V.spans[0] + SB_SPAN / 2, V.spans[0] - SB_SPAN / 2]) {
      const w = 27, tall = pd > V.d1 - 40 || pd < V.d0 + 40 ? 20 : 44;
      for (let z = 0; z < tall; z += 2) { const q = z / 44, k = 1 - q * 0.5, ww = w + q * 5; for (const [x, t] of [[V.x - ww, 1], [V.x, 0.8]]) { const b = (z % 8 < 2 ? 112 : 132) * k * t; g.fillStyle = `rgb(${b | 0},${b * 0.96 | 0},${b * 0.85 | 0})`; g.fillRect(x, -pd + z, ww, 2); } }
      g.fillStyle = '#b9b3a0'; g.fillRect(V.x - w, -pd - 9, w * 2, 10); g.fillStyle = '#717068'; g.fillRect(V.x - w, -pd - 1, w * 2, 2);
    }
    const L = V.d1 - V.d0;
    g.fillStyle = '#717068'; g.fillRect(V.x - 20, -V.d1, 40, L);
    g.fillStyle = '#3e3a33'; g.fillRect(V.x - 13, -V.d1, 26, L);
    g.fillStyle = '#b9b3a0'; g.fillRect(V.x - 19, -V.d1, 4, L); g.fillStyle = '#88867b'; g.fillRect(V.x + 15, -V.d1, 4, L);
    g.fillStyle = '#494b44'; for (let d = V.d0; d < V.d1; d += 14) { g.fillRect(V.x - 19, -d, 4, 2); g.fillRect(V.x + 15, -d, 4, 2); }
  }
  // Rook airstrip's markings
  let txt = null;
  if (d1 > S.rw.d0 - 30 && d0 < S.rw.d1 + 30) {
    const rw = S.rw, ap = S.apron, tw = S.taxi, YEL = 'rgba(199,154,46,0.85)', WHT = 'rgba(211,203,180,0.85)';
    line(YEL, 2, [[tw.x, ap.d0 - 116], [tw.x, ap.d1 + 116]]);
    for (const ld of S.links) line(YEL, 2, [[tw.x, ld], [rw.x - rw.w / 2 - 6, ld]]);
    for (let i = 0; i < 5; i++) { const d = ap.d0 + 120 + i * ((ap.d1 - ap.d0 - 200) / 4); line(YEL, 2, [[tw.x, d], [ap.x1 - 16, d]]); }
    g.strokeStyle = WHT; g.lineWidth = 2; g.strokeRect(rw.x - rw.w / 2 + 3, -rw.d1 + 3, rw.w - 6, rw.d1 - rw.d0 - 6);
    line(WHT, 2.4, [[rw.x, rw.d0 + 90], [rw.x, rw.d1 - 90]], [22, 16]);
    g.fillStyle = WHT;
    for (let i = 0; i < 6; i++) { const x = rw.x - rw.w / 2 + 7 + i * 7 + (i >= 3 ? 4 : 0); g.fillRect(x, -(rw.d0 + 36), 3.2, 26); g.fillRect(x, -(rw.d1 - 10), 3.2, 26); }
    txt = [['01', rw.x, rw.d0 + 54], ['19', rw.x, rw.d1 - 40]];
  }
  return (g2, cd1, sc) => {
    if (txt) for (const [t, x, d] of txt) if (near(d, 10)) Font.draw(g2, t, (x + CHUNK_PAD) * sc, (cd1 - d) * sc - 7, PC.bone, { align: 'center', scale: 2, shadow: false });
    return Kit.paint(g2, m.props, d0, d1);
  };
}

// ---------------------------------------------------------------------------
// Art. Nose-up like every other sprite; the Bastion faces south (down).
// ---------------------------------------------------------------------------
const CARGO_MAIN = '#8fb8c9', CARGO_SPECIAL = '#e08236';

function hazardStripe(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0, sx = x - h; sx < x + w; sx += 4, i++) {
    g.fillStyle = i % 2 ? '#e3c24e' : '#1b1d1a';
    g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + 4, y); g.lineTo(sx + 4 + h, y + h); g.lineTo(sx + h, y + h); g.fill();
  }
  g.restore();
}
// tracked munitions carrier: cab, then a bed of colour-coded crates
function drawMunitionsCarrier(g, cargo) {
  both(s => {
    const x = s > 0 ? 6 : -11;
    g.beginPath(); g.roundRect(x, -20, 5, 40, 2); fillStroke(g, '#2a2b26', '#0e0f0d', 0.6);
    g.strokeStyle = 'rgba(160,156,141,0.35)'; g.lineWidth = 0.8;
    for (let y = -18; y < 20; y += 3) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y); g.stroke(); }
  });
  g.beginPath(); g.roundRect(-7, -22, 14, 11, 2); fillStroke(g, '#4a4e33', '#14150f', 0.6);
  g.fillStyle = '#2c444c'; g.fillRect(-5, -21, 10, 2.5);
  g.beginPath(); g.rect(-8, -10, 16, 27); fillStroke(g, '#545a3b', '#14150f', 0.6);
  for (const [x, y] of [[-6.5, -8], [0.5, -8], [-6.5, 0], [0.5, 0], [-6.5, 8], [0.5, 8]]) {
    g.beginPath(); g.rect(x, y, 6, 7); fillStroke(g, cargo, '#1b1d1a', 0.5);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + 3, 6, 1);
  }
  hazardStripe(g, -8, 16, 16, 5);
}
// Hailstorm: a six-wheeled truck under a turning rocket pod
function drawHailBase(g) {
  both(s => { for (const y of [-12, 2, 12]) { g.beginPath(); g.roundRect(s * 9 - 2.5, y - 3.5, 5, 7, 1.5); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.5); } });
  g.beginPath(); g.roundRect(-8, -22, 16, 10, 2); fillStroke(g, '#4a4e33', '#14150f', 0.6);
  g.fillStyle = '#2c444c'; g.fillRect(-6, -21, 12, 2.5);
  g.beginPath(); g.roundRect(-9, -11, 18, 31, 1.5); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#3e4a2c', '#5c6b3c', '#3e4a2c']), '#14150f', 0.7);
  g.fillStyle = EN_RED; g.fillRect(-9, 16, 18, 2);
}
function drawHailPod(g) {
  g.beginPath(); g.roundRect(-8, -12, 16, 20, 1.5); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#383a35', '#5c5d55', '#383a35']), '#0e0f0d', 0.8);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(-4.5 + i * 4.5, -8.5 + j * 4.5, 1.6, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-8, 2, 16, 2);
  g.fillStyle = '#1b1d1a'; g.fillRect(-3, 8, 6, 4);
}
// one span of the viaduct deck (they run north-south)
function drawSpan(g) {
  const h = SB_SPAN / 2;
  g.fillStyle = '#717068'; g.fillRect(-20, -h, 40, SB_SPAN);
  g.fillStyle = '#3e3a33'; g.fillRect(-12, -h, 24, SB_SPAN);
  g.save(); g.setLineDash([8, 8]); g.strokeStyle = 'rgba(199,154,46,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -h); g.lineTo(0, h); g.stroke(); g.restore();
  both(s => {
    g.fillStyle = '#a09c8d'; g.fillRect(s * 17 - 2, -h, 4, SB_SPAN);
    g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = -h + 3; y < h; y += 8) g.fillRect(s * 17 - 2, y, 4, 1.5);
  });
  g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1; g.strokeRect(-20, -h, 40, SB_SPAN);
}
// Vulture: heavy twin-engine fighter, armored, twin tails
function drawVulture(g) {
  const skin = linGrad(g, -30, 0, 30, 0, ['#344126', '#5c6b3c', '#8c935a', '#5c6b3c', '#344126']);
  both(s => {
    polyS(g, [[7, -6], [34, 10], [34, 16], [26, 17], [9, 12]], s); fillStroke(g, skin, '#1d2616', 0.9);
    polyS(g, [[5, 18], [17, 26], [17, 31], [5, 29]], s); fillStroke(g, skin, '#1d2616', 0.8);
    g.beginPath(); g.roundRect(s * 12 - 4.5, -15, 9, 33, 3); fillStroke(g, '#525e36', '#1d2616', 0.8);
    g.fillStyle = '#1b1d1a'; g.fillRect(s * 12 - 3, 16, 6, 3);
    g.fillStyle = EN_RED; g.fillRect(s > 0 ? 28 : -32, 11, 4, 4);
  });
  symPath(g, [[0, -31], [4, -25], [6, -8], [6, 26], [3, 31], [0, 31]]);
  fillStroke(g, skin, '#1d2616', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-3, -23, 6, 8);
  g.fillStyle = '#8fb8c9'; g.fillRect(-2, -22, 1.5, 3);
  g.fillStyle = EN_RED; g.fillRect(-6, 4, 12, 2.4);
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 3 - 1, -33, 2, 6); });
}
// The Bastion: a curtain wall across the pass, two gun casemates, and the
// keep with its gate in the middle. Centred on the keep; the face is south.
function drawBastion(g) {
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(-300, 26, 600, 18); g.fillRect(-40, 46, 98, 12);
  for (const x of [-150, 150]) g.fillRect(x - 20, 36, 56, 10);
  // the curtain wall, with a walkway along the top
  g.beginPath(); g.rect(-306, -26, 612, 52); fillStroke(g, linGrad(g, 0, -26, 0, 26, ['#88867b', '#717068', '#494b44']), '#1b1d1a', 1.2);
  g.fillStyle = '#5c5d55'; g.fillRect(-306, -20, 612, 11);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = -300; x < 300; x += 40) g.fillRect(x, -26, 2, 52);
  g.fillStyle = '#a09c8d'; for (let x = -298; x < 300; x += 16) g.fillRect(x, 20, 9, 5);
  // rock where it's keyed into the cliffs
  both(s => {
    g.beginPath(); g.moveTo(s * 312, -44); g.lineTo(s * 276, -34); g.lineTo(s * 266, -4); g.lineTo(s * 280, 30); g.lineTo(s * 314, 46); g.closePath();
    fillStroke(g, '#4f3b2a', '#2a2018', 1);
  });
  // casemates for the big guns
  both(s => {
    g.beginPath(); g.roundRect(s * 150 - 28, -8, 56, 42, 6); fillStroke(g, linGrad(g, 0, -8, 0, 34, ['#88867b', '#5c5d55']), '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; g.fillRect(s * 150 - 15, 27, 30, 6);
    hazardStripe(g, s * 150 - 28, -8, 56, 4);
  });
  // the keep
  g.beginPath(); g.rect(-48, -54, 96, 100); fillStroke(g, linGrad(g, -48, 0, 48, 0, ['#5c5d55', '#a09c8d', '#88867b', '#494b44']), '#1b1d1a', 1.4);
  g.fillStyle = '#383a35'; g.fillRect(-38, -44, 76, 50);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (let y = -36; y < 6; y += 8) { g.beginPath(); g.moveTo(-38, y); g.lineTo(38, y); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-38, -50, 76, 4);
  g.fillStyle = '#c79a2e'; for (const x of [-30, -18, 18, 30]) g.fillRect(x - 2, 11, 4, 3);
  // the gate: armored doors under a hazard lintel
  g.fillStyle = '#0e0f0d'; g.fillRect(-22, 18, 44, 28);
  g.fillStyle = '#383a35'; g.fillRect(-20, 22, 19, 24); g.fillRect(1, 22, 19, 24);
  hazardStripe(g, -22, 17, 44, 5);
}
function drawBastionGun(g) {
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 5 - 2, -38, 4, 26); g.fillStyle = '#0e0f0d'; g.fillRect(s * 5 - 2.5, -39, 5, 3); });
  g.beginPath(); g.roundRect(-14, -14, 28, 26, 5); fillStroke(g, linGrad(g, -14, 0, 14, 0, ['#494b44', '#88867b', '#5c5d55', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = EN_RED; g.fillRect(-14, 4, 28, 3);
  g.fillStyle = '#2a2b26'; g.fillRect(-5, -6, 10, 6);
}
function drawBastionSilo(g) {
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  g.beginPath(); g.arc(0, 0, 8, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.8);
  g.fillStyle = '#717068'; g.fillRect(-7, -1, 14, 2);
  g.fillStyle = '#e3c24e'; for (const a of [0.4, 2.0, 3.6, 5.2]) g.fillRect(Math.cos(a) * 9.5 - 1, Math.sin(a) * 9.5 - 1, 2, 2);
}

function buildSwitchbackSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.mcarrier = P(26, 50, g => drawMunitionsCarrier(g, CARGO_MAIN));
  SPR.scarrier = P(26, 50, g => drawMunitionsCarrier(g, CARGO_SPECIAL));
  SPR.hailBase = P(24, 48, drawHailBase);
  SPR.hailPod = P(20, 30, drawHailPod);
  SPR.span = P(44, SB_SPAN + 4, drawSpan);
  SPR.vulture = P(74, 68, drawVulture);
  SPR.bastion = P(640, 124, drawBastion);
  SPR.bastionGun = P(34, 82, drawBastionGun);
  SPR.bastionSilo = P(26, 26, drawBastionSilo);
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  // munitions carriers: light, cook off, and drop their crate
  mcarrier: { spr: 'mcarrier', hp: 30, r: 14, score: 250, credits: 60, size: 24, sh: 3, wreck: 18, chain: 46, chainDmg: 8, cargo: 'ammoMain', onKill: dropCargo },
  scarrier: { spr: 'scarrier', hp: 30, r: 14, score: 250, credits: 60, size: 24, sh: 3, wreck: 18, chain: 46, chainDmg: 8, cargo: 'ammoSpecial', onKill: dropCargo },
  // Hailstorm rocket truck: ripples rockets that burst around where you were
  hailstorm: { spr: 'hailBase', turret: 'hailPod', hp: 44, r: 16, score: 700, credits: 150, size: 26, sh: 3, turn: 1.4, wreck: 20, ml: 12, fire: fireHailstorm },
  span: { spr: 'span', hp: 110, rect: [20, 34], score: 800, credits: 140, size: 40, sh: 0, onKill: spanDown },
  // cargo planes parked at Rook: their load spills when they burn
  parkedM: { spr: 'haulerM', hp: 60, rect: [36, 46], score: 700, credits: 110, size: 50, sh: 6, wreck: 44, cargo: 'ammoMain', onKill: dropCargo },
  parkedC: { spr: 'haulerC', hp: 60, rect: [36, 46], score: 700, credits: 110, size: 50, sh: 6, wreck: 44, cargo: 'payroll', onKill: dropCargo },
  parkedS: { spr: 'haulerS', hp: 60, rect: [36, 46], score: 700, credits: 110, size: 50, sh: 6, wreck: 44, cargo: 'ammoSpecial', onKill: dropCargo },
  // the Bastion and what's mounted on it
  bastion: { spr: 'bastion', hp: 520, rect: [44, 40], score: 10000, credits: 1600, size: 90, sh: 0, update: updateBastion, onKill: bastionDown },
  bgun: { spr: null, turret: 'bastionGun', hp: 150, r: 18, score: 1500, credits: 200, size: 30, turn: 1.3, ml: 30, fire: fireBastionGun },
  bflak: { spr: null, turret: 'flakTurret', hp: 55, r: 13, score: 600, credits: 80, size: 22, turn: 2.6, fire: fireBastionFlak },
  bsilo: { spr: 'bastionSilo', hp: 80, r: 14, score: 800, credits: 110, size: 26, update: updateSilo },
});
for (const k of ['bastion', 'bgun', 'bflak', 'bsilo']) BOSS_PARTS.add(k);

AIR_TYPES.vulture = {
  spr: 'vulture', hp: 70, r: 24, score: 1200, credits: 220, size: 40, faceDown: true, big: true, fire: fireVulture,
  hull: [[0, -31], [6, -8], [34, 10], [34, 16], [17, 31], [0, 31]],
};
// a pair (or one) of Vultures: in, a long strafing hold, out
WAVE_TYPES.vulture = (w, at) => {
  w.xs.forEach((x, i) => at(i * 0.7, () => spawnAir('vulture', Paths.hover(x, 175 + (i % 2) * 45, 6.5, 80), { fireT: 1.0 + i * 0.6, drop: i === 0 ? w.drop || null : null })));
};

function dropCargo(o) {
  spawnPickup(o.def.cargo, o.sx, o.sy);
  for (let k = 0; k < 3; k++) Game.later(0.1 + k * 0.12, () => explosion(o.sx + rand(-12, 12), o.sy + rand(-14, 14), rand(10, 16), { ground: true }));
}

function fireHailstorm(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.ripple > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.ripple--; o.burstT = 0.16; o.muzzle = 0.08;
      const bx = o.tx + dirX(o.trot) * 10, by = o.ty + dirY(o.trot) * 10;
      const [tx, ty] = o.aimPt;
      flakShell(bx, by, tx + rand(-75, 75), ty + rand(-60, 60), 280, 6);
      smokePuff(bx, by, 7, { alpha: 0.5 });
      if (o.ripple === 3) Sfx.missile();
    }
  } else if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.3 && o.sy < H * 0.6) {
    // a beat of warning (the pod glows), then four rockets
    o.ripple = 4; o.burstT = 0.55; o.muzzle = 0.55;
    o.fireT = rand(5.6, 6.8) / G.diff;
    o.aimPt = [p.x, p.y];
    // (each launcher's first salvo may get a call from Tinker)
    if (!o.called) { o.called = true; callout('hail', 2.2); }
  }
}

function fireVulture(e) {
  const diff = Game.diff, p = Game.player;
  e.volley++;
  const k = e.volley % 3;
  if (k === 1) {
    e.fireT = 1.5 / diff;
    flakShell(e.x, e.y + 24, p.x, p.y, 240, 8);
    Sfx.cannon();
  } else if (k === 2) {
    e.fireT = 1.3 / diff;
    for (const s of [-1, 1]) eFan(e.x + s * 16, e.y + 16, aimFrom(e.x + s * 16, e.y), 3, 0.16, 250, SPR.bOrange, 6);
    Sfx.eshot();
  } else {
    e.fireT = 2.0 / diff;
    for (const s of [-1, 1]) launchMissile(e.x + s * 22, e.y + 8, Math.PI + s * 0.4);
  }
}

// A span comes down: a gap in the deck, and anything on it falls.
function spanDown(o) {
  const G = Game, m = G.map, h = SB_SPAN / 2;
  o.dead = true;
  m.gaps.push([o.d - h, o.d + h]);
  for (let k = 0; k < 5; k++) G.later(k * 0.1, () => explosion(o.sx + rand(-14, 14), o.sy + rand(-h, h), rand(20, 32), { ground: true }));
  smokePuff(o.sx, o.sy, 18, { alpha: 0.5 });
  Terrain.decal(o.x, o.d, h + 16, (g, x, y) => {
    const R = makeRng(hashSeed(o.d | 0, 5));
    g.fillStyle = '#2a2018'; g.fillRect(x - 22, y - h + 6, 44, SB_SPAN - 12);
    g.fillStyle = 'rgba(14,10,6,0.7)'; g.fillRect(x - 16, y - h + 10, 32, SB_SPAN - 20);
    // ragged ends where the deck snapped
    g.fillStyle = '#5c574e';
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) g.fillRect(x - 20 + i * 7, y + e * (h - 8) - (e < 0 ? 0 : 4) + R.range(-3, 3), 6, R.range(3, 7));
    g.fillStyle = 'rgba(160,156,141,0.6)';
    for (let i = 0; i < 8; i++) g.fillRect(x + R.range(-18, 18), y + R.range(-h + 12, h - 12), 3, 2);
  });
  G.shake(8);
  if (!G.flags.spanTalk) { G.flags.spanTalk = true; G.say('bram', "That's a span in the river! Nothing's driving over that for a while.", 'talk'); }
  return false;
}

// ---------------------------------------------------------------------------
// The Bastion. It comes into view at the head of the pass and the scroll
// stops: the Shrikes hover in front of the wall. The keep is armored while
// either casemate gun stands; after that the gatehouse fights back too.
// Every few seconds the gate opens and a sortie drives out down the road:
// tanks, and a munitions carrier with a crate to steal.
// ---------------------------------------------------------------------------
const FORT_HOLD_Y = 215;
const BASTION_PARTS = [
  ['bgun', -150, -18], ['bgun', 150, -18],
  ['bflak', -236, 8], ['bflak', -76, 12], ['bflak', 76, 12], ['bflak', 236, 8],
  ['bsilo', -112, 44], ['bsilo', 112, 44],
];

function spawnBastion(G) {
  const o = makeGround('bastion', 300, SZ.FORT, { vstate: 'approach', active: true, deck: true, armored: true, tag: 'bastion', holdT: 0, fanT: 2, sortieT: 5, vol: 0, sorties: 0 });
  o.parts = BASTION_PARTS.map(([kd, ox, od]) => makeGround(kd, 300 + ox, SZ.FORT + od, { parent: o, offX: ox, offD: od, anyDir: true, active: true, fireT: rand(1.5, 3) }));
  G.ground.push(o, ...o.parts);
  G.bastion = o;
}

function updateBastion(o, dt) {
  const G = Game, p = G.player;
  const guns = o.parts.reduce((n, q) => n + (q.kind === 'bgun' && !q.dead ? 1 : 0), 0);
  o.deck = o.armored = guns > 0;
  o.sx = o.x; o.sy = groundY(o.d);
  if (o.vstate === 'approach') {
    // the scroll eases to a stop with the wall near the top of the screen
    if (o.sy >= FORT_HOLD_Y - 80) {
      o.vstate = 'hold'; o.holdT = 0; bossEngage();
      G.targetScroll = 0;
      G.say('enemy', 'Bastion to all guns: the intruders are in the pass. Open fire!', 'talk');
      G.later(7, () => G.say('tinker', "Those two casemates are what keeps the keep buttoned up, Lead. Knock them out and the gatehouse is open.", 'tip'));
      bastionEscorts(G);
    }
  } else {
    o.holdT += dt;
    if (!o.deck && !o.opened) {
      o.opened = true;
      G.say('control', "Both casemates are down! The keep's armor is off. Hit the gatehouse, Kestrel!", 'tip');
    }
    if (p.alive && G.state === 'play') {
      o.sortieT -= dt;
      if (o.sortieT <= 0) { o.sortieT = rand(12, 14); bastionSortie(o); }
      if (!o.deck) {
        // the gatehouse: fans of rounds, and every third volley a pair of flak shells
        o.fanT -= dt;
        if (o.fanT <= 0) {
          o.fanT = 1.9 / G.diff; o.vol++;
          const gx = o.sx, gy = o.sy + 46;
          if (o.vol % 3) eFan(gx, gy, aimFrom(gx, gy), 9, 1.3, 170, SPR.bPink, 7);
          else for (const s of [-1, 1]) flakShell(gx + s * 24, gy, p.x + s * 70, p.y - 20, 260, 8);
          Sfx.cannon();
        }
      }
    }
    if (!o.deck && chance(dt * 8)) smokePuff(o.sx + rand(-30, 30), o.sy + rand(-40, 20), rand(7, 12), { layer: 'low', alpha: 0.5 });
  }
  return false;
}

// the gate opens and a sortie drives out: a munitions carrier and tanks
function bastionSortie(o) {
  const G = Game, d = o.d - 50;
  o.sorties++;
  let lead = o.sorties % 2 ? (o.sorties % 4 === 1 ? 'mcarrier' : 'scarrier') : 'truck';
  const kinds = [lead, 'tank', o.sorties % 3 === 0 ? 'htank' : 'tank'];
  kinds.forEach((k, i) => G.later(i * 1.2, () => {
    if (o.dead || G.state !== 'play') return;
    G.ground.push(makeGround(k, G.map.roadX(d), d, { road: true, dir: -1, speed: 24, lane: i % 2 ? 7 : -7, active: true, rot: Math.PI }));
  }));
  if (o.sorties === 1 && lead !== 'truck') G.later(1.5, () => G.say('bram', "Gate's open, and that's a munitions carrier coming out! Grab its crate, Lead.", 'tip'));
}

function fireBastionGun(o, dt, aim) {
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.2;
  const bx = o.tx + dirX(o.trot) * 30, by = o.ty + dirY(o.trot) * 30;
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.2; o.muzzle = 0.1;
      eShot(bx, by, o.trot + rand(-0.06, 0.06), 210, SPR.bRed, 10, 6);
      Sfx.cannon();
    }
  } else if (o.fireT <= 0 && aligned) {
    o.burst = 3; o.burstT = 0; o.fireT = rand(2.4, 3.0) / Game.diff;
  }
}

function fireBastionFlak(o, dt, aim) {
  const p = Game.player;
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.3) {
    o.fireT = rand(3.6, 4.6) / Game.diff; o.muzzle = 0.1;
    flakShell(o.tx + dirX(o.trot) * 16, o.ty + dirY(o.trot) * 16, p.x + rand(-30, 30), p.y + rand(-20, 20), 250, 8);
    Sfx.cannon();
  }
}

function updateSilo(o, dt) {
  const G = Game, b = o.parent;
  if (!b || b.vstate !== 'hold' || !G.player.alive || G.state !== 'play') return;
  o.fireT -= dt;
  if (o.fireT <= 0) {
    o.fireT = rand(5.2, 6.2) / G.diff / ngpMslR();
    for (const s of ngpSpread([-1, 1])) launchMissile(o.sx + s * 6, o.sy, Math.PI + s * 0.7);
    smokePuff(o.sx, o.sy, 10, { alpha: 0.5 });
  }
}

function bastionEscorts(G) {
  const seq = [
    { type: 'vulture', xs: [160, 440] }, { type: 'cross', left: true, n: 5 }, { type: 'hover', xs: [150, 450], drop: 'repair' },
    { type: 'transport', x: 300, drop: 'ammoMain' }, { type: 'lancer', xs: [140, 460] }, { type: 'uturn', left: false, n: 5 },
    { type: 'transport', x: 200, drop: 'ammoSpecial' },
  ];
  let i = 0;
  const next = () => {
    const b = G.bastion;
    if (!b || b.dead || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(13, next);
  };
  G.later(9, next);
}

function bastionDown(o) {
  const G = Game;
  G.eBullets.length = 0;
  for (let k = 0; k < 12; k++) G.later(k * 0.16, () => explosion(o.sx + rand(-280, 280), o.sy + rand(-30, 30), rand(30, 50), { ground: true }));
  for (let k = 0; k < 5; k++) G.later(0.2 + k * 0.12, () => explosion(o.sx + rand(-30, 30), o.sy + rand(-40, 30), rand(40, 60), { ground: true }));
  // what's left of the wall stays on the ground, blackened
  Terrain.decal(o.x, o.d, 330, decalWreck(SPR.bastion, 0, 70));
  for (let k = 0; k < 4; k++) G.smokers.push({ x: o.x + rand(-250, 250), d: o.d + rand(-20, 20), t: 14, rate: 0.06, size: 18, cd: 0 });
  G.whiteout = 0.6; G.shake(22);
  G.later(1.8, () => G.onBossKilled());
}

function bastionBar(G) {
  const o = G.bastion;
  if (!o || o.dead || o.sy < -120) return null;
  const parts = [o, ...o.parts];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  const guns = o.parts.filter(q => q.kind === 'bgun' && !q.dead).length;
  return ['THE BASTION', hp / max, guns ? `CASEMATES ${guns}` : 'KEEP EXPOSED'];
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls, so nothing that shoots comes into view
// while one is on the radio: no emplacements at 830-2200, 4500-5100,
// 8800-9350, 11300-11850, 15400-15900 or 21100-21650.
// ---------------------------------------------------------------------------
function placeSwitchback(m, seed) {
  const R = makeRng(seed ^ 0x3c6ef372);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  const lulls = [[830, 2200], [4500, 5100], [8800, 9350], [11300, 11850], [15400, 15900], [21100, 21650]];
  const quiet = d => lulls.some(([a, b]) => d > a && d < b);
  const side = (d, lo, hi) => clamp(m.roadX(d) + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi) * Math.hypot(1, m.roadDX(d)), 40, W - 40);

  // convoys driving south down the high road, carriers among them
  const convoy = (d0, kinds, speed = 13) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 52, { road: true, dir: -1, speed, lane: i % 2 ? 5 : -5, tag: 'convoy' }));
  convoy(1950, ['truck', 'mcarrier', 'truck', 'scarrier'], 11);   // in view while Bram explains the crates
  convoy(2700, ['tank', 'truck', 'tank', 'truck', 'tank']);
  convoy(3500, ['flak', 'tank', 'truck', 'tank']);
  convoy(5600, ['tank', 'hailstorm', 'truck', 'tank']);
  convoy(6650, ['htank', 'truck', 'tank', 'truck']);
  convoy(7650, ['tank', 'hailstorm', 'truck', 'flak']);
  convoy(10250, ['tank', 'truck', 'truck', 'tank']);              // heading for the viaduct
  convoy(12650, ['truck', 'truck', 'truck']);
  convoy(13750, ['tank', 'truck', 'tank']);
  convoy(16300, ['htank', 'truck', 'tank', 'hailstorm', 'truck']);
  convoy(17300, ['tank', 'scarrier', 'flak', 'tank']);
  convoy(18300, ['htank', 'hailstorm', 'truck', 'htank']);
  convoy(19300, ['tank', 'truck', 'tank', 'truck']);
  convoy(20250, ['flak', 'mcarrier', 'tank']);
  convoy(22300, ['htank', 'truck', 'tank']);
  convoy(23300, ['tank', 'truck', 'htank', 'hailstorm']);

  // the foothills: gun pits along the road
  for (let d = 2300; d < 4400; d += R.range(260, 360)) {
    if (!quiet(d)) digIn(R.chance(0.3) ? 'bunker' : 'aa', side(d, 85, 170), d);
  }
  // the escarpment: rocket trucks parked on the outside of the bends
  for (let k = 0; k < 10; k++) {
    const d = SZ.ESC0 + 190 + 380 * k;
    if (d > SZ.ESC1 - 50 || quiet(d)) continue;
    const out = Math.sign(m.roadX(d) - 300) || 1;
    if (k % 2 === 0) digIn('hailstorm', clamp(m.roadX(d) + out * 60, 40, W - 40), d, { trot: Math.PI });
    else digIn(R.chance(0.5) ? 'aa' : 'flak', clamp(m.roadX(d) - out * 140, 40, W - 40), d);
  }
  digIn('sam', 60, SZ.ESC0 + 2100); digIn('sam', 540, SZ.ESC1 - 300);

  // the gorge: flak towers either side of the viaduct, guns on the north rim
  const V = m.viaduct;
  for (const x of [205, 395]) place('ftower', x, m.gorgeD(x) - GORGE_HALF - 52);
  for (const x of [120, 470]) digIn('aa', x, m.gorgeD(x) + GORGE_HALF + 40);
  digIn('sam', 560, m.gorgeD(560) + GORGE_HALF + 120);
  V.spans.forEach(d => { add('span', V.x, d, { tag: 'viaduct', trot: 0 }); reserve(V.x, d, 30); });

  // Rook airstrip: cargo planes on the apron, carriers beside them,
  // fuel, a tower and the hangars; guns round the edge
  const S = m.strip, ap = S.apron;
  for (let i = 0; i < 5; i++) {
    const d = ap.d0 + 120 + i * ((ap.d1 - ap.d0 - 200) / 4);
    // parked side-on, nose to the taxiway
    add(i === 2 ? 'parkedM' : 'parkedC', 322, d, { tag: 'strip', rot: Math.PI / 2 }); reserve(322, d, 58);
    if (i % 2 === 0) { add('fuel', 268, d + 70, { tag: 'strip' }); reserve(268, d + 70, 16); }
  }
  for (const d of [ap.d0 - 60, ap.d1 + 70]) place('hangar', 310, d, { tag: 'strip' });
  place('tower', 535, (ap.d0 + ap.d1) / 2 + 30, { tag: 'strip' });
  for (const d of [S.rw.d0 + 200, S.rw.d0 + 260, S.rw.d0 + 320]) place('fuel', 525, d, { tag: 'strip' });
  for (const [x, d] of [[520, S.rw.d0 + 700], [215, S.rw.d0 + 1000], [530, S.rw.d1 - 500], [215, S.rw.d1 - 150]]) place('aa', x, d);
  place('sam', 540, S.rw.d0 + 1300); place('sam', 60, S.rw.d1 - 600);

  // the high road: emplacements, rocket trucks, a few SAMs
  for (let d = 15950; d < 20700; d += R.range(240, 340)) {
    if (quiet(d)) continue;
    const r = R();
    digIn(r < 0.2 ? 'hailstorm' : r < 0.45 ? 'flak' : r < 0.6 ? 'bunker' : 'aa', side(d, 90, 190), d);
  }
  for (const d of [16800, 18600, 20300]) digIn('sam', R.chance(0.5) ? 55 : 545, d);

  // Hagen Pass: guns on the ledges at the foot of each cliff
  for (let d = 21750; d < 24300; d += R.range(230, 300)) {
    const left = R.chance(0.5), x = left ? m.passL(d) + 46 : m.passR(d) - 46;
    const r = R();
    digIn(r < 0.25 ? 'hailstorm' : r < 0.6 ? 'bunker' : r < 0.85 ? 'ftower' : 'flak', x, d, { tag: 'pass' });
  }
  place('sam', 300, 23950, { tag: 'pass' });
  return finish();
}

// ---------------------------------------------------------------------------
// Script. Ally briefings sit in the lulls above; chatter can land mid-fight.
// Supply transports come through about every 2,500 units, with no objective
// attached: they're simply where the ammunition is.
// ---------------------------------------------------------------------------
function switchbackScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the Kessel foothills
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel flight, Harrow Control. That road is the Vossberg high road, their last supply line to the front. Follow it all the way to Hagen Pass.");
  brief(60, 'bram', "It's a long haul, so listen. Their munitions carriers have hazard stripes. Blue crates are missiles, orange are bombs, gold is their payroll. Kill one and the crate's yours.");
  chat(1450, 'tinker', "Two of us this time, Lead. I've got your left. Save some for me.");
  wave(1500, { type: 'column', x: 160, n: 4 });
  wave(1800, { type: 'uturn', left: true, n: 5 });
  wave(2150, { type: 'hover', xs: [160, 440], drop: 'repair' });
  wave(2500, { type: 'transport', x: 200, drift: 3, drop: 'credits', escorts: true });
  chat(2550, 'enemy', 'Convoy Seven to Rook: intruders on the high road! Send cover!');
  wave(2850, { type: 'sine', x: 300, n: 5 });
  wave(3150, { type: 'lancer', xs: [180, 420] });
  wave(3450, { type: 'cross', left: false, n: 5 });

  // --- the Brannock escarpment
  brief(3700, 'tinker', "Road climbs the Brannock escarpment from here, Lead. Switchbacks all the way up, and they've parked rocket trucks on the bends.");
  wave(4450, { type: 'column', x: 440, n: 4 });
  chat(4700, 'enemy', 'Hailstorm battery, enemy jets in grid four. Saturate the grid!');
  wave(4850, { type: 'hover', xs: [180, 420] });
  wave(5250, { type: 'uturn', left: false, n: 5 });
  wave(5600, { type: 'transport', x: 420, drift: -3, drop: 'credits' });
  wave(5900, { type: 'lancer', xs: [150, 450] });
  wave(6300, { type: 'bomber', x: 300, escorts: true, drop: 'repair' });
  wave(6700, { type: 'sine', x: 200, n: 5 });
  wave(7000, { type: 'hover', xs: [130, 470], drop: 'repair' });
  wave(7300, { type: 'column', x: 250, n: 4 });
  wave(7550, { type: 'cross', left: true, n: 5 });
  chat(7700, 'bram', "Make every round count, Lead. Crates are thin on the ground, and you'll want ammo left for the pass.");

  // --- the Brannock gorge
  brief(8000, 'varga', 'Brannock gorge ahead. The high road crosses it on a stone viaduct. Drop all three spans and nothing crosses for a month.');
  wave(8650, { type: 'column', x: 150, n: 4 });
  chat(9000, 'enemy', 'Viaduct guard, wake up! Intruders over the gorge!');
  wave(9300, { type: 'uturn', left: true, n: 5 });
  wave(9650, { type: 'hover', xs: [200, 400] });
  wave(9950, { type: 'bomber', x: 200, drop: 'repair' });
  wave(10150, { type: 'cross', left: false, n: 4 });

  // --- Rook airstrip
  brief(10500, 'control', "Rook airstrip is on the plateau past the gorge. Their airlift lands there. Wreck the strip and anything parked on it.");
  chat(11050, 'tinker', "Heavy contact, Lead! Twin engines. They call them Vultures. Armored, and they throw flak.");
  wave(11200, { type: 'vulture', xs: [200, 400] });
  wave(12100, { type: 'column', x: 300, n: 5 });
  wave(12500, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(12900, { type: 'lancer', xs: [200, 400] });
  wave(13200, { type: 'transport', x: 150, drop: 'credits', escorts: true });
  wave(13500, { type: 'uturn', left: false, n: 5 });
  wave(13800, { type: 'vulture', xs: [450] });
  wave(14100, { type: 'sine', x: 400, n: 5 });

  // --- the high road
  brief(14600, 'varga', "That's their airlift grounded. Now the high road. Everything they have left is on it, heading for the pass.");
  wave(15300, { type: 'cross', left: true, n: 5 });
  wave(15700, { type: 'hover', xs: [170, 430] });
  wave(16100, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(16400, { type: 'vulture', xs: [160, 440], drop: 'repair' });
  chat(16600, 'enemy', 'All convoys, close up and keep moving! Hagen will cover you!');
  wave(16900, { type: 'column', x: 200, n: 4 });
  wave(17000, { type: 'column', x: 400, n: 4 });
  wave(17400, { type: 'bomber', x: 400, escorts: true, drop: 'repair' });
  wave(17900, { type: 'lancer', xs: [150, 450] });
  wave(18500, { type: 'uturn', left: true, n: 5 });
  wave(18900, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(19200, { type: 'hover', xs: [140, 460], drop: 'repair' });
  wave(19600, { type: 'sine', x: 250, n: 5 });
  wave(19900, { type: 'cross', left: false, n: 5 });
  chat(20050, 'tinker', "Ammo check, Lead. If you're light, grab what you can before the pass.");

  // --- Hagen Pass
  brief(20300, 'control', "Hagen Pass. The road runs under the Bastion, a fortress wall right across the pass. Clear the approaches, Kestrel.");
  wave(21000, { type: 'column', x: 300, n: 5 });
  wave(21400, { type: 'cross', left: true, n: 4 });
  wave(21800, { type: 'vulture', xs: [180, 420], drop: 'repair' });
  chat(22000, 'enemy', 'Bastion to Hagen batteries: they are in the pass. Every gun!');
  wave(22300, { type: 'hover', xs: [200, 400], drop: 'repair' });
  wave(22700, { type: 'lancer', xs: [160, 440] });
  wave(23000, { type: 'transport', x: 200, drop: 'credits' });
  wave(23300, { type: 'uturn', left: false, n: 5 });
  wave(23600, { type: 'bomber', x: 300, drop: 'repair' });
  brief(23800, 'tinker', "There it is, Lead. The Bastion. Wall to wall across the pass, and every gun on it is turning our way.");
  S.push({ d: SZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const SWITCHBACK_OBJECTIVES = [
  { id: 'convoy', label: 'Break the convoys on the high road', bonus: 300, frac: 0.5 },
  { id: 'viaduct', label: 'Drop the Brannock viaduct', bonus: 250 },
  { id: 'strip', label: 'Wreck Rook airstrip', bonus: 250, frac: 0.5 },
  { id: 'pass', label: 'Silence the guns in Hagen Pass', bonus: 250, frac: 0.6 },
  { id: 'bastion', label: 'Breach the Bastion', bonus: 900, hidden: true, total: 1 },
];

const SWITCHBACK_ZONES = [
  [0, 'Kessel foothills'], [SZ.ESC0 - 200, 'Brannock escarpment'], [SZ.GORGE - 500, 'Brannock gorge'],
  [SZ.STRIP0 - 400, 'Rook airstrip'], [SZ.STRIP1 + 300, 'The high road'], [SZ.PASS0, 'Hagen Pass'],
];

function switchbackInit(G) {
  G.bastion = null;
  wingInit(G);
}
// anything driving onto a dropped span goes into the gorge
function switchbackUpdate(G) {
  const gaps = G.map.gaps;
  if (!gaps.length) return;
  for (const o of G.ground) {
    if (o.road && !o.dead && gaps.some(([a, b]) => o.d > a && o.d < b)) killGround(o);
  }
}
function switchbackStartBoss(G) {
  G.showBanner('WARNING', 'Fortress at the head of the pass', 3, PC.redHi);
  spawnBastion(G);
  G.later(1.6, () => G.say('control', "That's the Bastion! The casemate guns keep the keep's armor up. Kill them, then breach the gatehouse.", 'brief'));
}
