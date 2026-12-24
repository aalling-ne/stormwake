'use strict';
// ---------------------------------------------------------------------------
// Operation Lockstep (Act III, mission 16): the Mittel canal climbs to
// Vossberg through a flight of locks, and every shell for the front comes up
// it by barge. Break a lock gate and the pound above it drains: any barge in
// that stretch settles into the mud and stays there.
//
// Boss: the Ironside, an ironclad moored in the summit lock chamber. While the
// chamber is full her belt is under water and rounds skip off her deck; her
// turrets and the two lock towers keep you busy. Break the lower gate and the
// chamber empties: she sits on the bottom, exposed, and fights like it. Above
// her the head gate (it can't be broken) holds back the canal beyond.
//
// Halfway up, the canal runs through the Grauweiher lake: a seaplane station
// on the south shore, gunboats and flak rafts on the water, batteries on the
// islands. A fixed gate at the foot of the lake holds it, whatever drains
// below (its gatehouses can be wrecked); a lock at its head can be broken to
// drain the canal above.
// ---------------------------------------------------------------------------

const LS = {
  X: 300, HW: 44,
  LOCKS: [2150, 3950, 8300, 10050, 11850],  // the breakable gates (8300: the lake's head)
  LGATE: 5210,                              // the fixed gate at the lake's foot
  LAKE0: 4560, LAKE1: 8860,                 // the Grauweiher stretch
  BOSS: 13600, GEN_END: 17300,
};
LS.LOWER = LS.BOSS + 380; LS.SHIP = LS.BOSS + 520; LS.UPPER = LS.BOSS + 660; LS.CANAL_END = LS.GEN_END + 300;
// (a fixed shape, so the shores always meet the canal in the same place)
LS.LAKE = { x: 300, d: 6750, rx: 285, ry: 1450, ph: [4.4, 3.63, 5.45] };
LS.ISLANDS = [{ x: 122, d: 6750, rx: 56, ry: 82 }, { x: 480, d: 7150, rx: 58, ry: 80 }];
const LS_STOPS = [[-1e9, [84, 86, 64]], [3000, [80, 82, 62]], [LS.LAKE0, [78, 84, 64]], [LS.LAKE1, [80, 82, 62]], [11300, [86, 84, 66]], [1e9, [86, 84, 66]]];
const smooth01 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const LS_STATION = [['hangar', 150, 5300], ['fuel', 64, 5330], ['fuel', 92, 5290], ['warehouse', 120, 5140]];   // the seaplane station
const LS_BATTERY = [['sam', 112, 6712], ['aa', 136, 6800], ['flak', 470, 7112], ['ripsaw', 490, 7196]];           // the islands' guns
// how far in from the edge of a lobed ellipse (the lake, an island)
function lakeDepth(E, x, d) {
  const nx = (x - E.x) / E.rx, nd = (d - E.d) / E.ry, q = Math.hypot(nx, nd) || 1e-4, k = lakeWob(E, Math.atan2(nd, nx));
  return (k - q) * q / Math.max(1e-4, Math.hypot(nx / E.rx, nd / E.ry));
}

function generateLockstep(seed) {
  const L = LS.LAKE, lakeLo = L.d - L.ry, lakeHi = L.d + L.ry, R = makeRng(seed ^ 0x10c4573e);
  const m = { seed, stops: LS_STOPS, shadeGround: shadeLockstep, paint: paintLockstep, end: LS.GEN_END };
  const p1 = R() * TAU, wob = () => [R() * TAU, R() * TAU, R() * TAU];
  m.ox = R() * 200; m.oy = R() * 200;
  // the road swings off the east edge round the lake
  m.roadX = d => 486 + 10 * Math.sin(d * 0.0009) + 165 * smooth01(lakeLo - 500, lakeLo + 50, d) * (1 - smooth01(lakeHi - 50, lakeHi + 500, d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = LS.BOSS + 340;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1, half: 11 }];
  m.onRoad = (x, d, r) => d < m.road1 + r && Math.abs(x - m.roadX(d)) < 16 + r;
  m.lakes = [Object.assign({}, L, { isl: LS.ISLANDS.map(i => Object.assign({}, i, { ph: wob() })) })];
  const Lk = m.lakes[0];
  m.inLake = (x, d, pad = 0) => inLakeShape(Lk, x, d, pad) && !Lk.isl.some(i => inLakeShape(i, x, d, -pad));
  m.onWater = (x, d) => Math.abs(x - LS.X) < LS.HW || m.inLake(x, d);
  // pounds: the stretches of water between gates (index i lies above gate i-1)
  const gates = LS.LOCKS.concat([LS.LGATE, LS.LOWER, LS.UPPER]).sort((a, b) => a - b);
  m.pounds = [];
  let lo = -1e9;
  for (const g of gates) { m.pounds.push({ d0: lo, d1: g, level: 1, drain: 0 }); lo = g; }
  m.pounds.push({ d0: lo, d1: 1e9, level: 1, drain: 0 });
  // where the canal meets the lake: the lowest and highest d at which its
  // whole width (walls and all) is open water
  const wide = d => { for (let x = LS.X - LS.HW - 10; x <= LS.X + LS.HW + 10; x += 6) if (!m.inLake(x, d)) return false; return true; };
  let slo = lakeLo; while (slo < L.d && !wide(slo)) slo += 4;
  let shi = lakeHi; while (shi > L.d && !wide(shi)) shi -= 4;
  m.lsShore = [slo + 6, shi - 6];
  m.reserve = (x, d, r) => d > LS.BOSS + 300 && d < LS.UPPER + 60 && Math.abs(x - LS.X) < 170 + r;
  // the seaplane moorings: just off the south shore, each with a jetty back to the bank
  m.lsMoor = [];
  for (const x of [100, 142, 184]) {
    let shore = lakeLo - 100;
    while (shore < L.d && !m.inLake(x, shore)) shore += 8;
    let d = shore;
    while (d < L.d && !m.inLake(x, d, -26)) d += 8;
    m.lsMoor.push({ x, d: d + 6, shore });
  }

  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T, locks = LS.LOCKS.concat([LS.LGATE]), [sh0, sh1] = m.lsShore;
  const byCanal = (x, d, r) => Math.abs(x - LS.X) < LS.HW + 24 + r && (d < sh0 + 20 || d > sh1 - 20);
  m.reserved = (x, d, r) => byCanal(x, d, r) || (d > lakeLo - 80 && d < lakeHi + 80 && inLakeShape(Lk, x, d, r + 8)) || m.reserve(x, d, r) || !isFree(x, d, r);

  // ---- the locks: stone quays, the winches, a keeper's cottage and its garden ----
  for (const d of locks) {
    patch('setts', 178, 256, d - 66, d + 66, { c: 5, n: 3 }); patch('setts', 344, 422, d - 66, d + 66, { c: 5, n: 3 });
    link('dirt', 10, 416, d - 40, m.roadX(d - 40), d - 40);
    for (const s of [-1, 1]) T.solid(LS.X + s * 104, d + (s < 0 ? 30 : -30), 28);
    const w = d === LS.LGATE;
    if (!w) { prop('house', R.pick([2, 5, 8, 11]), 0, 150, d - 34, 22); patch('lawn', 118, 178, d - 62, d + 4, { c: 6, n: 4 }); patch('veg', 122, 172, d + 8, d + 44, { c: 3, n: 2 }); T.solid(146, d + 26, 26); prop('shedbox', 1, 0, 176, d - 48); }
    for (const [k, v, x, dd] of [['lampmast', 0, 246, -56], ['lampmast', 0, 354, 56], ['crates', 1, 236, 54], ['crates', 4, 364, -52], ['crates', 7, 398, 46], ['cabledrum', 0, 206, -48]]) prop(k, v, 0, x, d + dd, 7);
    if (m.roadX(d) - 422 > 44 && d !== LS.LGATE) T.build('office', d % 3, 0, 440, d + 24, 14, 27);
  }
  link('dirt', 9, 238, -200, 238, sh0 - 20); link('dirt', 9, 238, sh1 + 20, 238, LS.LOWER - 60);      // the towpath

  // ---- wharves in the pounds: warehouses, coal, timber ----
  const wharf = (d, s) => { const x = s < 0 ? 212 : 388; patch('setts', s < 0 ? 166 : 350, s < 0 ? 250 : 434, d - 64, d + 64, { c: 6, n: 5 }); T.build('goodsshed', R.int(0, 5), 0, x + s * 26, d + 6, 18, 48); prop('crane', 0, 0, x - s * 26, d + 34, 12); T.build('coalheap', R.int(0, 8), 0, x - s * 4, d - 44, 24, 18); prop('crates', R.int(0, 8), 0, x - s * 24, d - 4, 10); };
  for (const [d, s] of [[2900, -1], [3340, 1], [9100, 1], [10840, -1], [12560, -1]]) wharf(d, s);

  // ---- the seaplane station, and the batteries on the islands ----
  patch('concrete', 24, 196, 5236, 5380, { c: 4, n: 2, seed: 4 }); patch('concrete', 126, 176, 5370, 5570, { c: 2, n: 1, seed: 6 }); patch('concrete', 84, 160, 5104, 5176, { c: 4, n: 3, seed: 2 });
  for (const [k, x, d] of LS_STATION) T.solid(x, d, k === 'fuel' ? 18 : 40);
  link('dirt', 11, 40, 5236, 40, 5040); link('dirt', 11, 40, 5040, 238, 5040); link('dirt', 10, 100, 5140, 40, 5140);
  for (const [k, v, x, d, w, l] of [['hut', 1, 44, 5196, 13, 22], ['hut', 1, 76, 5196, 13, 22], ['bowser', 0, 196, 5350, 6, 14], ['watertower', 0, 36, 5386, 12, 12], ['office', 1, 60, 5086, 14, 27], ['boathouse', 0, 214, 5400, 18, 22], ['crates', 2, 110, 5370, 9, 9]]) T.build(k, v, 0, x, d, w, l);
  for (const M of m.lsMoor) prop('pier', Math.round((M.d - M.shore + 24) / 4) * 4, 0, M.x + 11, (M.shore + M.d) / 2 - 12);
  for (const [k, x, d] of LS_BATTERY) { T.solid(x, d, 24); patch('earth', x - 24, x + 24, d - 24, d + 24, { c: 18, n: 12 }); }
  link('dirt', 9, 112, 6712, 136, 6800); link('dirt', 9, 470, 7112, 490, 7196);
  T.solid(110, 9300, 46); patch('concrete', 64, 156, 9254, 9346, { c: 5, n: 2, seed: 3 }); link('dirt', 11, 150, 9280, 238, 9280);

  // ---- the summit lock: a deep concrete chamber on its own hill ----
  const A = LS.LOWER - 70, B = LS.UPPER + 70;
  patch('concrete', 116, 484, A, B, { c: 10, n: 2, seed: 7 });
  for (const s of [-1, 1]) for (const [k, v, x, dd, r] of [['block', 6, 158, 108, 26], ['crates', 3, 112, 74, 10], ['crane', 0, 96, 168, 14], ['lampmast', 0, 74, 40, 4], ['lampmast', 0, 74, 150, 4], ['lampmast', 0, 74, 250, 4], ['hut', 1, 164, 178, 20], ['cabledrum', 0, 128, 214, 7], ['longshed', s > 0 ? 0 : 3, 158, 300, 40], ['bowser', 0, 112, -46, 12]]) prop(k, v, 0, LS.X + s * x, LS.LOWER + dd, r);

  // ---- the country: farms and two villages below the lake, thinner land above it ----
  const tow = () => 232, bank = () => 368, gaps = (a, b) => locks.filter(d => d > a && d < b).map(d => [d - 84, d + 84]);
  const RUN0 = [-100, 4640], RUN1 = [8920, 11420];
  const V = [[420, 1400], [9420, 9800]], both = (a, b, x) => [...gaps(a, b), ...V.filter(v => v[0] > a && v[1] < b && x)].sort((p, q) => p[0] - q[0]);
  m.grids = [];
  for (const [a, b] of [RUN0, RUN1]) m.grids.push(
    parcelGrid(R, { x: tow, s: -1, d0: a, d1: b, u0: 12, n: 2, gaps: gaps(a, b) }),
    parcelGrid(R, { x: bank, s: 1, d0: a, d1: b, u0: 4, n: 1, max: d => m.roadX(d) - 17 - 368, gaps: both(a, b, true), long: [90, 150] }),
    parcelGrid(R, { x: m.roadX, s: 1, d0: a, d1: b, u0: 17, n: 1, gaps: V.filter(v => v[0] > a && v[1] < b) }));
  const dry = (x, d, r) => !byCanal(x, d, r) && !m.inLake(x, d, r + 6) && isFree(x, d, r) && !locks.some(q => Math.abs(q - d) < 74 + r && x < 430);
  const roadA = d => Math.atan2(m.roadDX(d), 1);
  V.forEach(([v0, v1], i) => landVillage(m, R, T, { x: m.roadX, a: roadA, v0, v1, fits: (x, d, r) => dry(x, d, r - 4) && x > 372, big: 0.25, church: i ? null : { s: 1, v: 920, k: 1 } }));
  let last = -1e9;
  for (const p of m.grids.flatMap((G, i) => (i % 3 === 0 ? G.cols[0].ps.map(q => [G, q]) : []))) { const [G, q] = p, vc = (q.v0 + q.v1) / 2; if (q.type === 'village' || q.v1 - q.v0 < 124 || vc - last < 700 || locks.some(l => Math.abs(l - vc) < 170) || !isFree(150, vc, 60)) continue; last = vc; landFarm(m, R, T, G, q, () => 0); }

  // ---- woods round the lake; the summit is heath and pine, with rock coming through ----
  m.crags = [];
  for (let d = 11700; d < LS.GEN_END; d += R.range(110, 210)) for (let t = 0; t < 10; t++) { const r = R.range(30, 58), x = R.chance(0.5) ? R.range(-24, 150) : R.range(450, 624); if (dry(x, d, r + 6) && !m.onRoad(x, d, r + 14) && !m.reserve(x, d, r + 40) && !(d > A - r - 20 && d < B + r + 20) && !(x < 250 && x + r > 200)) { m.crags.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * R.range(0.5, 0.75) })); T.solid(x, d, r); break; } }
  m.high = d => smooth(11300, 11800, d);
  m.wood = (x, d) => {
    const lk = smooth(4660, 4900, d) * (1 - smooth(8700, 8960, d)), h = m.high(d); if (lk + h < 0.05) return -1;
    return Noise.at(x / 4 + m.ox, d / 4.6 + m.oy) * 0.7 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.3 - 0.54 + 0.06 * lk - (1 - Math.min(1, lk + h)) * 0.4;
  };
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r) || T.onLink(x, d, r) || (d > A - r && d < B + r && Math.abs(x - 300) < 190 + r);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 2) || T.onLink(x, d, r) || (d > A - r && d < B + r && Math.abs(x - 300) < 190 + r), road: (x, d) => (x < 256 ? 238 : m.roadX(d)) });
  dressParcels(m, R, m.grids, blocked);
  for (let d = 4600; d < LS.GEN_END; d += 15) for (let x = -10; x < W + 12; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), isle = Lk.isl.some(i => inLakeShape(i, X, D, -9)), f = isle ? Noise.at(X / 2, D / 2) - 0.42 : m.wood(X, D);
    if (f < 0) continue; const r = R.range(6.5, 11.5);
    if (isle ? isFree(X, D, r) && !T.onLink(X, D, r) : !blocked(X, D, r - 2)) landTree(m, R, X, D, r, D > 11300 ? 0.75 : 0.35);
  }
  // poplars down the banks
  for (const s of [-1, 1]) for (let d = -60; d < 13500; d += 34) { const x = 300 + s * 76, D = d + R.range(-3, 3); if ((D > sh0 - 60 && D < sh1 + 60) || Noise.at(s * 7 + 20, d / 26) < 0.42 || locks.some(l => Math.abs(l - D) < 84) || !isFree(x, D, 9) || T.onLink(x, D, 5)) continue; m.props.push({ k: 'poplar', r: 6.5, v: R.int(0, 3), m: 'leafB', x, d: D }); }
  for (let i = 0; i < 90; i++) { const a = R() * TAU, k = lakeWob(Lk, a), x = L.x + Math.cos(a) * L.rx * k * 1.03, d = L.d + Math.sin(a) * L.ry * k * 1.006; if (Math.abs(x - 300) > 80 && isFree(x, d, 6)) m.props.push({ k: R.chance(0.6) ? 'bush' : 'rock', v: R.int(0, 5), a: 0, x, d }); }
  m.props.sort((q, w) => q.d - w.d);
  return m;
}

function* shadeLockstep(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P, Lk = m.lakes[0], [s0, s1] = m.lsShore;
  const lake = d1 > Lk.d - Lk.ry * 1.15 && d0 < Lk.d + Lk.ry * 1.15;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d), high = m.high(d), wild = rows.every(q => !q), lk = lake && d > 4640 && d < 8960;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      if (!P.fields(o, rows, x, d, n, gr) && wild) heathGround(P, m, o, x, d, n, gr, m.wood(x, d) + 0.5, high);
      if (lk) {
        let s = lakeDepth(Lk, x, d) + (n - 0.5) * 9, isle = -99; for (const I of Lk.isl) isle = Math.max(isle, lakeDepth(I, x, d));
        if (isle > -50) s = Math.min(s, -isle + (n - 0.5) * 7);
        if (s > 0) {      // open water: wind lanes, deeper out in the middle
          const w = Noise.at(x / 5, d / 1.4), v = Noise.at(x / 7 + 9, d / 11 + m.oy), z = (w > 0.74 ? 15 : w < 0.26 ? -6 : 0) + (gr - 0.5) * 5 + (v > 0.6 ? 9 : v < 0.36 ? -8 : 0), e = 1 - smooth(0, 40, s);
          set(o, [38 + e * 40 + z, 56 + e * 42 + z, 62 + e * 24 + z]); if (s < 2.2) tint(o, 158, 160, 132, 0.5);
          if (s > 3 && s < 16 && Noise.at(x / 1.9 + 77, d / 1.9) > 0.62 && gr > 0.3) tint(o, 96, 106, 54, 0.85);      // reeds
        } else if (s > -10) { const z = (gr - 0.5) * 22 + (n - 0.5) * 24; set(o, s > -6 ? [146 + z, 126 + z, 88 + z] : [98 + z, 104 + z, 56 + z]); }
        else if (isle > 8) { const z = (gr - 0.5) * 14 + (n - 0.5) * 30; tint(o, 100 + z, 110 + z, 58 + z, 0.8); }
      }
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
  // the canal: walls of dressed stone, and its muddy bed (the water is drawn live, pound by pound)
  for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX); if (d < -300 || (d > s0 && d < s1) || d > LS.CANAL_END) continue;
    const gate = LS.LOCKS.concat([LS.LGATE]).some(g => Math.abs(g - d) < 40) || (d > LS.LOWER - 24 && d < LS.UPPER + 24), wall = gate ? 22 : 9;
    for (let i = Math.floor((LS.X - LS.HW - 30 + CHUNK_PAD) * PX), e = Math.ceil((LS.X + LS.HW + 30 + CHUNK_PAD) * PX); i <= e; i++) {
      const x = X[i], q = x - LS.X, a = Math.abs(q) - LS.HW, gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), o = (j * cw + i) * 4, z = (gr - 0.5) * 16 + (n - 0.5) * 30;
      if (a > wall) continue;
      if (a >= 0) { const jt = ((d + (a > 6 ? 7 : 0) + 900) % 15) < 1.8 || (a > 9 && ((a + 90) % 7) < 1.6) ? -30 : 0, y = z * 0.6 + jt + (a < 2 ? 16 : a > wall - 2 ? -34 : 0); set(o, [142 + y, 138 + y, 122 + y]); continue; }
      const sh = q + LS.HW < 15 ? 0.52 : a > -3 ? 1.1 : 1, w = Noise.at(x / 2.2 + 5, d / 3.4 + 11);
      if (a > -4) { set(o, [(94 + z) * sh, (88 + z) * sh, (72 + z) * sh]); continue; }
      if (w > 0.6) { const y = z * 0.3 + (w > 0.63 ? 0 : 26); set(o, [(44 + y) * sh, (60 + y) * sh, (62 + y) * sh]); } else set(o, [(84 + z) * sh, (70 + z) * sh, (49 + z) * sh]);
    }
  }
  yield;
  if (m.crags.some(b => b.d + b.r + 60 > d0 && b.d - b.r - 60 < d1)) yield* landRelief(c, P, {
    max: 46, near: () => true,
    at(d) { const M = m.crags.filter(b => Math.abs(b.d - d) < b.r + 24); return M.length ? x => { let h = 0; for (const b of M) if (Math.abs(x - b.x) < b.r * 1.2 + 16) h = Math.max(h, cragHeight(b, x, d)); return h; } : null; },
    top: (x, d, h, n, gr, g2) => { const z = (gr - 0.5) * 18 + (n - 0.5) * 30; return Noise.at(x / 2.2 + 11, d / 2.2 + 5) > 0.5 && g2 < 0.5 ? [104 + z, 108 + z, 62 + z] : rockTop('grey', x, d, n, gr); },
    wall: (x, d, z, n, gr) => rockWall('grey', x, d, z, n, gr),
  });
}

function paintLockstep(g, c) {
  const { m, d0, d1, near } = c, x0 = LS.X - LS.HW, x1 = LS.X + LS.HW, [s0, s1] = m.lsShore;
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 20);
  // pier heads where the canal meets the lake
  for (const e of [s0, s1]) if (near(e, 30)) for (const s of [-1, 1]) {
    const x = LS.X + s * (LS.HW + 8);
    g.fillStyle = 'rgba(10,14,12,0.35)'; g.fillRect(x - 6, -e - 10, 22, 30); g.fillStyle = '#717068'; g.fillRect(x - 11, -e - 14, 22, 28); g.fillStyle = '#a09c8d'; g.fillRect(x - 11, -e - 14, 22, 22); g.fillStyle = '#5c5d55'; g.fillRect(x - 3, -e - 6, 6, 6); g.fillStyle = s < 0 ? '#8e2b26' : '#5f8f4a'; g.fillRect(x - 2, -e - 8, 4, 5);
  }
  // iron mooring posts along the quays; hazard lines round the summit chamber
  for (const gd of LS.LOCKS.concat([LS.LGATE, LS.LOWER, LS.UPPER])) if (near(gd, 70)) for (const s of [-1, 1]) for (const k of [-54, -36, 36, 54]) { const x = LS.X + s * (LS.HW + 15); g.fillStyle = 'rgba(10,14,12,0.4)'; g.fillRect(x - 1, -gd + k, 6, 4); g.fillStyle = '#292b27'; g.fillRect(x - 2, -gd + k - 3, 4, 5); }
  if (near(LS.SHIP, 260)) { g.strokeStyle = 'rgba(199,154,46,0.75)'; g.lineWidth = 2.4; g.setLineDash([9, 6]); for (const x of [x0 - 30, x1 + 30]) { g.beginPath(); g.moveTo(x, -LS.LOWER + 30); g.lineTo(x, -LS.UPPER - 30); g.stroke(); } g.setLineDash([]); }
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// the canal's water, a tile that repeats along it: the west wall's shadow down one side
let lsWater = null;
function lockstepWater() {
  if (lsWater) return lsWater;
  const w = LS.HW * 2 * PX, h = 120, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), C = ['#131c22', '#1a2830', '#22353e', '#2c444c', '#38545a', '#5f7c79'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = y / h, f = (u, v) => lerp(Noise.at(u, v), Noise.at(u, v - h * 2 / 1.4), t), k = f(x * 2 / 5 + 3, y * 2 / 1.4 + 200), gr = Noise.grain(x + 9, y + 5);
    let i = k > 0.76 ? 5 : k > 0.63 ? 4 : k < 0.3 ? 2 : 3; if (gr > 0.82) i = Math.max(1, i - 1);
    if (x < 8 - (gr > 0.5 ? 1 : 0)) i = Math.max(0, i - 2);
    g.fillStyle = C[i]; g.fillRect(x, y, 1, 1);
  }
  return (lsWater = cv);
}

const poundAt = (m, d) => m.pounds.find(p => d >= p.d0 && d < p.d1);

// the canal itself: stone walls, a mud bed (the water is drawn live on top),
// and the lock chambers

// one stretch of canal, lo..hi of the run ra..rb: stone walls and a mud bed,
// with pier heads where a run ends at the lake

// --- art ----------------------------------------------------------------------
function drawLockGate(g, broken = false) {
  // two steel mitre leaves across the canal
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    if (broken) { g.translate(30, 2); g.rotate(0.5); }
    g.beginPath(); g.moveTo(0, -3); g.lineTo(44, -7); g.lineTo(44, 3); g.lineTo(0, 7); g.closePath();
    fillStroke(g, linGrad(g, 0, -7, 0, 7, ['#717068', '#3d3e39']), '#1b1d1a', 1);
    g.fillStyle = '#2f302b'; for (let x = 6; x < 44; x += 8) g.fillRect(x, -5, 1.5, 10);
    g.fillStyle = EN_RED; g.fillRect(40, -6, 4, 9);
    g.restore();
  }
}
function drawWinch(g) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-12, -9, 28, 24);
  g.beginPath(); g.rect(-14, -12, 28, 24); fillStroke(g, linGrad(g, 0, -12, 0, 12, ['#7a5638', '#5a4030']), '#1b1d1a', 1);
  g.fillStyle = '#3d3e39'; g.fillRect(-14, -12, 28, 6);
  g.beginPath(); g.arc(0, 4, 5, 0, TAU); fillStroke(g, '#383a35', '#1b1d1a', 0.8);
}
function drawIronside(g) {
  // an armored monitor, bow up: a long low hull, a casemate citadel, funnel
  polyS(g, [[0, -78], [13, -64], [19, -40], [20, 52], [16, 74], [-16, 74], [-20, 52], [-19, -40], [-13, -64]]);
  fillStroke(g, linGrad(g, -20, 0, 20, 0, ['#2b2c26', '#5d5f56', '#2b2c26']), '#0e0f0d', 1.4);
  g.fillStyle = '#3d3e37'; g.fillRect(-15, -54, 30, 120);
  g.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = -50; y < 64; y += 10) g.fillRect(-15, y, 30, 1.5);
  g.beginPath(); g.roundRect(-13, -12, 26, 34, 3); fillStroke(g, linGrad(g, 0, -12, 0, 22, ['#5d5f56', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-9, -9, 18, 3);
  g.beginPath(); g.ellipse(0, 12, 6, 7, 0, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.fillStyle = '#121310'; g.beginPath(); g.ellipse(0, 12, 3.5, 4.5, 0, 0, TAU); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-20, 30, 40, 3);
  for (const s of [-1, 1]) for (const y of [-30, 40]) { g.fillStyle = '#1b1d1a'; g.fillRect(s * 18 - 2, y, 4, 8); }
}
function drawIturret(g) {
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#383a35', '#717068', '#383a35']), '#0e0f0d', 1.1);
  g.fillStyle = '#1b1d1a'; g.fillRect(-5, -26, 3.5, 18); g.fillRect(1.5, -26, 3.5, 18);
  g.fillStyle = '#4f4e48'; g.fillRect(-7, -9, 14, 6);
}
// the head gate above the summit lock: heavier leaves under a footbridge
function drawHeadGate(g) {
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    g.beginPath(); g.moveTo(0, -1); g.lineTo(46, -6); g.lineTo(46, 6); g.lineTo(0, 9); g.closePath();
    fillStroke(g, linGrad(g, 0, -6, 0, 9, ['#5d5f56', '#2f302b']), '#0e0f0d', 1);
    g.fillStyle = '#1b1d1a'; for (let x = 5; x < 46; x += 7) g.fillRect(x, -4, 2, 11);
    g.restore();
  }
  // the walkway across, with its railings
  g.beginPath(); g.rect(-56, -15, 112, 8); fillStroke(g, linGrad(g, 0, -15, 0, -7, ['#a09c8d', '#717068']), '#1b1d1a', 1);
  g.fillStyle = '#383a35'; for (let x = -52; x <= 52; x += 8) g.fillRect(x, -15, 1.5, 8);
  g.fillStyle = '#2f302b'; g.fillRect(-56, -16, 112, 1.5); g.fillRect(-56, -7.5, 112, 1.5);
  for (const s of [-1, 1]) { g.beginPath(); g.rect(s * 56 - 6, -17, 12, 28); fillStroke(g, '#5c5d55', '#1b1d1a', 1); }
}
// a lake gunboat, bow up: armored hull, a flak mount forward, wheelhouse aft
function drawLakeBoat(g) {
  polyS(g, [[0, -27], [8, -15], [10, 6], [9, 22], [-9, 22], [-10, 6], [-8, -15]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#2f302b', '#6a6c63', '#2f302b']), '#0e0f0d', 1.2);
  g.fillStyle = '#4a4b45'; g.fillRect(-6, -14, 12, 32);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = -12; y < 18; y += 6) g.fillRect(-6, y, 12, 1);
  g.beginPath(); g.roundRect(-6, 6, 12, 11, 2); fillStroke(g, linGrad(g, 0, 6, 0, 17, ['#717068', '#4a4b45']), '#0e0f0d', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-4, 7, 8, 2);
  g.fillStyle = EN_RED; g.fillRect(-9, 19, 18, 2);
}
// a floatplane moored on the water: high wing, twin floats
function drawSeaplane(g) {
  for (const s of [-1, 1]) {
    g.beginPath(); g.roundRect(s * 11 - 3, -13, 6, 28, 3); fillStroke(g, linGrad(g, s * 11 - 3, 0, s * 11 + 3, 0, ['#4a4b45', '#88867b', '#4a4b45']), '#0e0f0d', 1);
  }
  g.beginPath(); g.roundRect(-4, -18, 8, 36, 3); fillStroke(g, linGrad(g, -4, 0, 4, 0, ['#4f5340', '#7d8268', '#4f5340']), '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-28, -6, 56, 9, 3); fillStroke(g, linGrad(g, 0, -6, 0, 3, ['#7d8268', '#565a45']), '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-10, 13, 20, 5, 2); fillStroke(g, '#5e624c', '#0e0f0d', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-2.5, -11, 5, 4);
  g.fillStyle = EN_RED; g.fillRect(-27, -5, 4, 7); g.fillRect(23, -5, 4, 7);
  g.fillStyle = '#1b1d1a'; g.fillRect(-7, -20, 14, 1.5);
}
// an anchored flak raft: a pontoon with a sandbagged gun pit
function drawFlakRaft(g) {
  g.beginPath(); g.rect(-15, -15, 30, 30); fillStroke(g, linGrad(g, 0, -15, 0, 15, ['#6a4e36', '#4a3626']), '#0e0f0d', 1.2);
  g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = -12; y < 15; y += 5) g.fillRect(-15, y, 30, 1);
  g.fillStyle = '#383a35'; for (const [x, y] of [[-15, -15], [11, -15], [-15, 11], [11, 11]]) g.fillRect(x, y, 4, 4);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    g.beginPath(); g.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 3.5, 2.5, a + Math.PI / 2, 0, TAU); fillStroke(g, '#8c8364', '#3b3424', 0.8);
  }
}
function buildLockstepSprites() {
  SPR.headGate = new PSprite(124, 40, drawHeadGate);
  SPR.lgunboat = new PSprite(26, 58, drawLakeBoat);
  SPR.seaplane = new PSprite(62, 44, drawSeaplane);
  SPR.flakraft = new PSprite(36, 36, drawFlakRaft);
  SPR.lockGate = new PSprite(96, 22, g => drawLockGate(g));
  SPR.lockGateBroken = new PSprite(96, 60, g => drawLockGate(g, true));
  SPR.winch = new PSprite(32, 28, drawWinch);
  SPR.ironside = new PSprite(44, 160, drawIronside);
  SPR.iturret = new PSprite(28, 56, drawIturret);
}

// --- units -------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  lockgate: { spr: 'lockGate', hp: 130, rect: [44, 12], score: 1500, credits: 220, size: 40, sh: 2, onKill: lockGateDown },
  winch: { spr: 'winch', hp: 36, rect: [14, 12], score: 400, credits: 70, size: 26, sh: 3 },
  ironside: { spr: null, hp: 720, rect: [18, 70], score: 15000, credits: 2400, size: 90, update: updateIronside, onKill: ironsideDown },
  iturret: { spr: null, hp: 110, r: 14, score: 1500, credits: 200, size: 30, update: updateIturret, draw: drawIturretUnit },
  sgate: { spr: 'lockGate', hp: 220, rect: [44, 12], score: 2500, credits: 300, size: 46, update: o => { o.tx = o.sx; o.ty = o.sy; return false; }, onKill: summitGateDown },
});
for (const k of ['ironside', 'iturret', 'sgate']) BOSS_PARTS.add(k);
// the Grauweiher flotilla
Object.assign(GROUND_TYPES, {
  lgunboat: { spr: 'lgunboat', turret: 'flakTurret', tOff: -9, hp: 90, rect: [10, 26], score: 1200, credits: 160, size: 34, sh: 0, water: true, sink: 2.2, turn: 2.4, update: updateLakeBoat, fire: fireBarge },
  seaplane: { spr: 'seaplane', hp: 30, rect: [26, 16], score: 600, credits: 90, size: 34, sh: 0, water: true, sink: 1.6 },
  flakraft: { spr: 'flakraft', turret: 'flakTurret', hp: 70, r: 16, score: 800, credits: 110, size: 30, sh: 0, water: true, sink: 1.8, turn: 3.0, fire: fireFlakRaft },
});

// round and round its stretch of the lake
function updateLakeBoat(o, dt) {
  o.ph += o.w * dt;
  const c = Math.cos(o.ph), s = Math.sin(o.ph);
  o.x = o.cx + o.ax * c; o.d = o.cd + o.ad * s;
  o.rot = headingOf(-o.ax * s * o.w, -o.ad * c * o.w);
  o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 24, 0.5);
  return true;
}
function fireFlakRaft(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt;
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.25) return;
  o.fireT = rand(2.2, 2.9) / G.diff; o.muzzle = 0.12;
  flakShell(o.tx, o.ty, clamp(p.x + p.vx * 0.5, 30, W - 30), clamp(p.y + p.vy * 0.5, 80, H - 40), 260, 8);
}
// a barge sitting in the mud doesn't sink: it just burns where it lies
GROUND_TYPES.barge.onKill = o => {
  if (!o.stranded) return;
  o.dead = true;
  explosion(o.sx, o.sy, 40, { ground: true });
  explosion(o.sx, o.sy + rand(-30, 30), 28, { ground: true });
  Terrain.decal(o.x, o.d, 50, decalWreck(SPR.barge, o.rot, 24));
  Game.smokers.push({ x: o.x, d: o.d, t: 8, rate: 0.08, size: 12, cd: 0 });
  return false;
};

function decalBrokenGate(g, x, y) {
  const img = SPR.lockGateBroken.get(0).img, w = img.width / PX, h = img.height / PX;
  g.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}

// a pound drains: the water falls away over a few seconds, spray at the gap
function drainPound(G, idx, gx, gd) {
  const P = G.map.pounds[idx];
  if (!P || P.drain) return;
  P.drain = 0.01;
  G.lsSpray = (G.lsSpray || []).concat([{ x: gx, d: gd, t: 4 }]);
}

function lockGateDown(o) {
  const G = Game, m = G.map;
  const idx = m.pounds.findIndex(p => Math.abs(p.d0 - o.d) < 2);
  drainPound(G, idx, o.x, o.d);
  Terrain.decal(o.x, o.d, 50, decalBrokenGate);
  G.shake(8);
  const n = (G.lsGates = (G.lsGates || 0) + 1);
  if (n === 1) G.later(1.2, () => G.say('tinker', "The gate's gone and the whole pound above it is pouring out! Anything floating up there is sitting in the mud now.", 'talk'));
  if (n === 2) G.later(1.0, () => G.say('enemy', 'Canal control, another gate is down! The barges in the third pound are aground!', 'talk'));
}

// ---------------------------------------------------------------------------
function placeLockstep(m, seed) {
  const R = makeRng(seed ^ 0x4c0c57e9);
  const { add, reserve, digIn, finish } = groundPlacer(m);
  const guns = list => list.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-12, 12), opts || {}));
  // the locks, each with a winch house on both quays
  for (const d of LS.LOCKS) {
    add('lockgate', LS.X, d, { tag: 'gates' });
    for (const s of [-1, 1]) { add('winch', LS.X + s * 104, d + (s < 0 ? 30 : -30), { tag: 'winches' }); reserve(LS.X + s * 104, d, 30); }
  }
  // the lake's fixed gate: no breaking it, but its gatehouses burn
  for (const s of [-1, 1]) { add('winch', LS.X + s * 104, LS.LGATE + (s < 0 ? 30 : -30), { tag: 'winches' }); reserve(LS.X + s * 104, LS.LGATE, 30); }
  // barge convoys in every pound (they push up toward the next gate)
  const convoy = (d, n) => { for (let i = 0; i < n; i++) add('barge', LS.X + (i % 2 ? 17 : -17), d + i * 110, { tag: 'barges', speed: R.range(11, 15), lane: i % 2 ? 17 : -17, slow: 2.1, fireT: rand(1.5, 3) }); };
  convoy(1950, 2); convoy(2700, 3); convoy(4400, 3); convoy(10650, 3); convoy(12200, 3);
  // out on the lake
  convoy(6050, 2); convoy(7700, 2);
  // up in the pounds above the gates, waiting their turn at the next lock
  convoy(3600, 2); convoy(9700, 2); convoy(11450, 2);

  guns([
    ['aa', 120, 1920], ['flak', 470, 1960], ['sam', 80, 2100],
    ['flak', 130, 2500], ['ripsaw', 540, 2750], ['aa', 60, 3000], ['flak', 90, 3450],
    ['aa', 520, 3700], ['ripsaw', 60, 4150],
  ]);
  // --- the Grauweiher: the seaplane station and guns on the south shore,
  // gunboats and flak rafts on the water, a battery on each island
  guns([['aa', 90, 4720], ['flak', 520, 4780], ['sam', 470, 5120], ['aa', 60, 5180]]);
  for (const [k, x, d] of LS_STATION) { add(k, x, d); reserve(x, d, k === 'fuel' ? 14 : 36); }
  const wet = (x, d) => { for (let i = 0; i < 30 && !m.inLake(x, d, -18); i++) { x += (LS.LAKE.x - x) * 0.06; d += (LS.LAKE.d - d) * 0.04; } return [x, d]; };
  const lake = (kind, x, d, opts) => { const [px, pd] = wet(x, d); return add(kind, px, pd, Object.assign({ tag: 'lake' }, opts || {})); };
  for (const M of m.lsMoor) lake('seaplane', M.x, M.d, { rot: R.range(-0.2, 0.2) });
  [[140, 6150, 50, 150], [462, 6500, 48, 165], [150, 7300, 54, 170], [448, 7720, 44, 120]].forEach(([cx, cd, ax, ad], i) =>
    lake('lgunboat', cx + ax, cd, { cx, cd, ax, ad, ph: i * 1.7, w: (i % 2 ? 1 : -1) * 0.34, fireT: rand(1.5, 3) }));
  for (const [x, d] of [[420, 6280], [190, 6960], [396, 7460], [186, 7760]]) lake('flakraft', x, d, { fireT: rand(1, 2.5) });
  for (const [k, x, d] of LS_BATTERY) add(k, x, d);
  guns([['flak', 80, 8350], ['aa', 520, 8420], ['sam', 90, 8700]]);

  add('flakturm', 110, 9300, { tag: 'flakturm' }); reserve(110, 9300, 50);
  guns([
    ['flak', 540, 9350], ['sam', 70, 9850], ['ripsaw', 530, 10550], ['flak', 70, 10600],
    ['aa', 520, 10700], ['sam', 90, 10950], ['ripsaw', 70, 11450], ['aa', 520, 11650],
    ['sam', 70, 12050], ['flak', 530, 12250],
  ]);

  // the summit lock: the Ironside in the chamber, her turrets, the lower gate
  // and a lock tower either side
  const D = LS.SHIP;
  const ship = add('ironside', LS.X, D, { tag: 'boss', deck: true, vstate: 'idle', broadT: 4, markT: 3, ph2: false, settle: 0 });
  ship.parts = [
    add('iturret', LS.X, D - 46, { deck: true, ship, oy: -46, trot: Math.PI, fireT: 1.5, k: 0 }),
    add('iturret', LS.X, D + 44, { deck: true, ship, oy: 44, trot: Math.PI, fireT: 3.0, k: 1 }),
  ];
  ship.gate = add('sgate', LS.X, LS.LOWER, { deck: true, ship });
  ship.towers = [-1, 1].map(s => add('flakturm', LS.X + s * 120, LS.LOWER + 20, { deck: true, ship, fast: 0.4 }));
  return finish();
}

// ---------------------------------------------------------------------------
function lockstepScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is the Mittel canal. Every shell for the Vossberg front comes up these locks by barge. Break the gates and the canal runs dry.");
  brief(250, 'tinker', "Bust a gate and the water above it drains out, Lead. Any barge caught in that stretch is stuck in the mud.");
  wave(1200, { type: 'cross', left: false, n: 6 });
  wave(1400, { type: 'sabre', xs: [180, 420] });
  wave(1700, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(1850, 'enemy', 'Canal control to all locks: aircraft over the lower flight! Gunners to the quays!');
  wave(2050, { type: 'lancer', xs: [160, 440] });
  wave(2400, { type: 'transport', x: 450, drop: 'credits', escorts: true });
  wave(2750, { type: 'uturn', left: true, n: 6 });
  wave(3100, { type: 'vulture', xs: [300] });
  wave(3450, { type: 'sabre', xs: [160, 300, 440] });
  wave(3800, { type: 'hover', xs: [180, 420], drop: 'repair' });

  // the Grauweiher
  brief(4620, 'tinker', "Canal runs through the Grauweiher up ahead, Lead. Seaplane station on the south shore, gunboats out on the water.");
  wave(5200, { type: 'sabre', xs: [160, 440] });
  chat(5350, 'enemy', 'Grauweiher station, the raider is over the lake! Gunboats, open fire!');
  wave(5550, { type: 'cross', left: true, n: 6 });
  wave(5900, { type: 'transport', x: 450, drop: 'ammoMain', escorts: true });
  wave(6250, { type: 'lancer', xs: [160, 300, 440] });
  wave(6600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(6950, { type: 'uturn', left: false, n: 6 });
  wave(7300, { type: 'vulture', xs: [170, 430] });
  wave(7650, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(8000, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(8350, { type: 'cross', left: false, n: 5 });

  wave(8950, { type: 'cross', left: true, n: 6 });
  brief(9250, 'control', "Barges are bunching up in the upper pounds, Kestrel. They've nowhere to go. Keep breaking gates.");
  wave(9750, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  chat(9650, 'tinker', "Flak tower on the west bank, Lead. Hit it from the side if you can.");
  wave(9800, { type: 'vulture', xs: [170, 430] });
  wave(10150, { type: 'sabre', xs: [200, 400], missile: true });
  wave(10450, { type: 'lancer', xs: [160, 300, 440] });
  wave(10800, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(11100, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(11400, { type: 'uturn', left: false, n: 6 });
  wave(11750, { type: 'sabre', xs: [150, 450] });
  wave(12100, { type: 'vulture', xs: [300] });
  wave(12400, { type: 'hover', xs: [200, 400], drop: 'repair' });

  brief(12750, 'varga', "That's the summit lock ahead. They've moored an ironclad in the chamber: the Ironside. Drain the chamber and she's sitting on the bottom.");
  S.push({ d: LS.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const LOCKSTEP_OBJECTIVES = [
  { id: 'gates', label: 'Break the lock gates', bonus: 350, frac: 0.75 },
  { id: 'barges', label: 'Destroy the barge convoys', bonus: 300, frac: 0.5 },
  { id: 'winches', label: 'Wreck the winch houses', bonus: 250, frac: 0.5 },
  { id: 'lake', label: 'Sink the Grauweiher flotilla', bonus: 300, frac: 0.6 },
];
const LOCKSTEP_ZONES = [
  [0, 'The lower locks'], [LS.LOCKS[1] - 300, 'The Mittel flight'], [LS.LAKE0, 'The Grauweiher'], [LS.LAKE1, 'The Mittel flight'],
  [LS.LOCKS[4] - 300, 'The upper pounds'], [LS.BOSS - 200, 'The summit lock'],
];

// ---------------------------------------------------------------------------
// The Ironside
// ---------------------------------------------------------------------------
function updateIronside(o, dt) {
  const G = Game, p = G.player, m = G.map;
  o.tx = o.sx; o.ty = o.sy;
  const P = poundAt(m, o.d);
  o.settle = P ? 1 - P.level : 0;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-20, 20), o.sy + rand(-70, 70), rand(16, 28), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  // dry: armor's no use to her now
  if (o.deck && o.settle > 0.6) {
    o.deck = false; Sfx.alarm();
    G.say('tinker', "The chamber's empty! She's sitting on the bottom with her belly showing. Pour it on, Lead!", 'tip');
    G.say('enemy', 'Ironside to canal control: we are aground in the chamber! All guns, independent fire!', 'talk');
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; G.shake(10);
    G.say('enemy', 'Fire in the citadel! Flood the magazines... there is no water to flood them with!', 'talk');
  }
  // broadsides: a fan off each flank, staggered
  o.broadT -= dt;
  if (o.broadT <= 0) {
    o.broadT = (o.deck ? 5.2 : o.ph2 ? 3.0 : 3.8) / G.diff;
    for (const s of [-1, 1]) G.later(s > 0 ? 0.4 : 0, () => {
      if (o.dead || o.vstate !== 'fight') return;
      const x = o.sx + s * 20, y = o.sy + rand(-30, 30);
      eFan(x, y, aimFrom(x, y), o.deck ? 4 : 6, 0.5, 190, SPR.bOrange, 7);
      Sfx.cannon();
    });
  }
  if (!o.deck) {
    // aground she lobs her mortar rounds on marked spots around you
    o.markT -= dt;
    if (o.markT <= 0) {
      o.markT = (o.ph2 ? 4.2 : 5.4) / G.diff;
      const n = o.ph2 ? 5 : 4;
      for (let k = 0; k < n; k++) {
        const x = clamp(p.x + (k === 0 ? 0 : rand(-120, 120)), 40, W - 40), y = clamp(p.y + (k === 0 ? 0 : rand(-90, 70)), 140, H - 60);
        G.later(k * 0.15, () => { if (G.state === 'play') addMark(x, y, { r: 36, dur: 1.6 + k * 0.1, dmg: 14, src: [o.sx, o.d] }); });
      }
      Sfx.missile();
    }
    if (chance(dt * 4)) smokePuff(o.sx + rand(-10, 10), o.sy + rand(-40, 40), rand(8, 12), { alpha: 0.45 });
  }
  return false;
}

// the twin turrets: aimed pairs, and every third a flak shell
function updateIturret(o, dt) {
  const G = Game, p = G.player, s = o.ship;
  o.x = s.x; o.d = s.d + o.oy; o.sx = o.x; o.sy = groundY(o.d);
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 1.6 * dt);
  if (s.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aimFrom(o.sx, o.sy))) < 0.3) {
    o.k++;
    o.fireT = rand(2.6, 3.2) / G.diff;
    o.muzzle = 0.12;
    const mx = o.sx + dirX(o.trot) * 24, my = o.sy + dirY(o.trot) * 24;
    if (o.k % 3 === 0) flakShell(mx, my, p.x, p.y, 260, 8);
    else for (const k of [-1, 1]) eShot(mx + Math.cos(o.trot) * 3 * k, my + Math.sin(o.trot) * 3 * k, o.trot, 240, SPR.bRed, 8, 6);
    Sfx.cannon();
  }
  return false;
}
function drawIturretUnit(ctx, o) {
  drawSpr(ctx, SPR.iturret, o.sx, o.sy, o.trot);
  if (o.flash > 0) drawSpr(ctx, SPR.iturret, o.sx, o.sy, o.trot, 1, 0.6, 1, 'white');
  if (o.muzzle > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, o.sx + dirX(o.trot) * 26 - 10, o.sy + dirY(o.trot) * 26 - 10, 20, 20);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function summitGateDown(o) {
  const G = Game, m = G.map;
  const idx = m.pounds.findIndex(p => Math.abs(p.d0 - o.d) < 2);
  drainPound(G, idx, o.x, o.d);
  Terrain.decal(o.x, o.d, 50, decalBrokenGate);
  G.shake(12);
  G.say('control', "Lower gate's gone! The chamber's draining, Kestrel!", 'tip');
}

function ironsideDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true;
  for (const q of o.parts) if (!q.dead) killGround(q, true);
  for (const q of o.towers) if (!q.dead) killGround(q, true);
  if (!o.gate.dead) killGround(o.gate, true);
  G.eBullets.length = 0; G.marks = [];
  G.say('enemy', 'Abandon ship! Abandon... the magazine!', 'talk');
  for (let k = 0; k < 12; k++) G.later(k * 0.16, () => explosion(o.sx + rand(-24, 24), o.sy + rand(-80, 80), rand(22, 40), { ground: true }));
  G.later(2.1, () => {
    explosion(o.sx, o.sy, 120, { ground: true });
    G.whiteout = 0.5; G.shake(22);
  });
  G.later(2.7, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 90, decalWreck(SPR.ironside, Math.PI, 40));
    G.smokers.push({ x: o.x, d: o.d + 30, t: 40, rate: 0.05, size: 16, cd: 0 }, { x: o.x, d: o.d - 30, t: 40, rate: 0.06, size: 14, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function lockstepInit(G) { G.ironside = null; G.lsSpray = []; G.lsGates = 0; wingInit(G); }

function lockstepUpdate(G, dt) {
  const m = G.map;
  for (const P of m.pounds) {
    if (P.drain && P.level > 0) { P.level = Math.max(0, P.level - dt / 3); }
  }
  // barges aground once their pound runs dry; afloat, they queue at the
  // next gate up
  for (const o of G.ground) {
    if (o.kind !== 'barge' || o.stranded || o.dead || o.sinking !== undefined) continue;
    const P = poundAt(m, o.d);
    if (P && P.d1 - (o.d + 46) < 12) o.speed = 0;
    if (P && P.level < 0.45) {
      o.stranded = true; o.tilt = (o.lane > 0 ? 1 : -1) * rand(0.08, 0.16);
      if (!G.flags.aground) { G.flags.aground = true; G.later(0.5, () => G.say('enemy', 'Barge Sieben aground! We are stuck in the mud!', 'talk')); }
    }
  }
  for (const s of G.lsSpray) {
    s.t -= dt;
    const y = groundY(s.d);
    if (y > -40 && y < H + 40 && chance(dt * 40)) {
      FX.add({ kind: 'smoke', spr: SPR.steam, x: s.x + rand(-LS.HW, LS.HW), y: y - rand(0, 10), vy: rand(30, 90), size: rand(5, 9), grow: 18, life: 0.7, alpha: 0.5, layer: 'low' });
    }
  }
  G.lsSpray = G.lsSpray.filter(s => s.t > 0);
}

// the water, pound by pound, and the Ironside's hull (her turrets sit on top)
function lockstepDrawUnder(ctx, G) {
  const m = G.map, top = G.rcam + H + 60, bot = G.rcam - 60;
  const x0 = LS.X - LS.HW, [s0, s1] = m.lsShore;
  for (const P of m.pounds) {
    if (P.level <= 0) continue;
    // (the lake itself is painted with the ground)
    for (const [ra, rb] of [[-300, s0], [s1, LS.CANAL_END]]) {
      const a = Math.max(P.d0, bot, ra), b = Math.min(P.d1, top, rb);
      if (a >= b) continue;
      const ya = groundY(b), yb = groundY(a);
      ctx.save(); ctx.beginPath(); ctx.rect(x0, ya, LS.HW * 2, yb - ya); ctx.clip();
      ctx.globalAlpha = P.level >= 1 ? 1 : 0.2 + 0.7 * P.level;
      for (let d = Math.floor(a / 240) * 240; d < b; d += 240) ctx.drawImage(lockstepWater(), x0, Math.round(groundY(d + 240) * PX) / PX, LS.HW * 2, 240);
      ctx.restore();
    }
  }
  // the fixed gates: one holds the lake, the head gate holds the canal above
  // the summit lock, whatever happens below
  for (const gd of [LS.LGATE, LS.UPPER]) {
    const hy = groundY(gd);
    if (hy > -40 && hy < H + 40) { drawSpr(ctx, SPR.headGate, LS.X, hy, 0, 1, 1, 1, 'cast'); drawSpr(ctx, SPR.headGate, LS.X, hy); }
  }
  const o = G.ironside || G.ground.find(q => q.kind === 'ironside');
  if (o && !o.dead && o.sy > -200 && o.sy < H + 200) {
    const s = 1 - (o.settle || 0) * 0.06;
    if (o.settle > 0.5) drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 1, 1, 'cast');
    drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI + (o.settle || 0) * 0.04, s);
    if (o.settle < 0.5) drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 0.35 * (1 - o.settle * 2), 1, 'dark');
    if (o.vstate === 'wreck') drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 0.5, 1, 'dark');
    if (o.flash > 0) drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 0.2, 1, 'white');
    for (const q of o.parts) if (q.dead && o.vstate !== 'wreck') drawSpr(ctx, SPR.iturretDead, q.sx, q.sy);
  }
}

function lockstepStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'ironside' && !q.dead);
  if (!o) return;
  G.ironside = o;
  G.showBanner('WARNING', 'The Ironside', 3, PC.redHi);
  o.vstate = 'fight';
  G.engageWhen(() => bossInView([o, ...o.parts, ...o.towers]));
  for (const q of o.parts.concat(o.towers, [o.gate])) q.deck = false;
  G.later(1.4, () => G.say('tinker', "While the chamber's full her armor's under water, Lead. Break the lower gate and let the water out!", 'brief'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'transport', x: 200, drop: 'ammoMain' }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'cross', left: true, n: 5 }, { type: 'transport', x: 400, drop: 'ammoSpecial' }, { type: 'vulture', xs: [300] },
  ], 10, () => !o.dead && o.vstate === 'fight', 8);
}

function lockstepBar(G) {
  const o = G.ironside;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const parts = [o, ...o.parts, o.gate];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  return ['THE IRONSIDE', hp / max, o.deck ? 'CHAMBER FULL: ARMORED' : o.ph2 ? 'BURNING' : 'AGROUND'];
}

function lockstepJumped(G, d) {
  // jumping past a lock counts its gate as broken (not the ones still ahead on screen)
  for (const o of G.ground) if (o.kind === 'lockgate' && o.d < d) {
    const idx = G.map.pounds.findIndex(p => Math.abs(p.d0 - o.d) < 2);
    if (idx >= 0) { G.map.pounds[idx].drain = 1; G.map.pounds[idx].level = 0; }
  }
}
