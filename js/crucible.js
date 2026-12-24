'use strict';
// ---------------------------------------------------------------------------
// Operation Crucible (Act III): a strike on the Vossberg works, where the
// Directorate casts its heavy armor. The outer works and their garrison, the
// gasworks, the Mittel canal, the foundry district and the power station.
// Most of the works are packed close and burn in chains: set one tank or hall
// off and the blast reaches its neighbours.
//
// And Gyrfalcon, the Directorate's ace: he buzzes you on the way in, Tinker
// tracks him after that (an edge marker shows where each pass comes from),
// and at the end he comes down in VTOL mode for a duel. At half health he
// runs out of ammunition and leaves.
// ---------------------------------------------------------------------------

const CZ = {
  WORKS0: 1500, WORKS1: 3700,    // outer works and the garrison
  GAS0: 4380, GAS1: 5250,        // gasworks
  PASS: 5300,                    // Gyrfalcon's first pass, over open ground
  CANAL: 6200,                   // the Mittel canal
  FOUND0: 7850, FOUND1: 10350,   // foundry district
  POWER0: 10950, POWER1: 12000,  // power station
  BOSS: 12100,                   // Gyrfalcon comes down for a duel
  GEN_END: 30000,
};

// works streets (east-west), and the paved blocks between them
const CR_STREETS = [1560, 2250, 2950, 3650, 4420, 5200, 7880, 8560, 9250, 9950, 10350, 10980, 11540, 12040];
const CR_BLOCKS = [
  [1560, 2250, 'c'], [2250, 2950, 'c'], [2950, 3650, 'c'], [4420, 5200, 'g'],
  [7880, 8560, 'c'], [8560, 9250, 'c'], [9250, 9950, 'c'], [9950, 10350, 'c'],
  [10980, 11540, 'c'], [11540, 12040, 'c'],
];

const CRUCIBLE_STOPS = [
  [-1e9, [98, 94, 72]],
  [CZ.WORKS0 - 500, [96, 92, 72]],
  [CZ.WORKS0, [80, 78, 68]],
  [CZ.GAS1 + 300, [80, 78, 68]],
  [CZ.CANAL - 400, [90, 88, 70]],
  [CZ.CANAL + 900, [88, 86, 70]],
  [CZ.FOUND0 - 200, [72, 69, 62]],
  [CZ.POWER1, [72, 69, 62]],
  [CZ.POWER1 + 600, [92, 90, 70]],
  [1e9, [92, 90, 70]],
];
// [kind, dx, dd]: offsets from the cluster centre (mirrored when flipped)
const CR_DEPOT = [   // warehouses, drums and a fuel farm: light the tanks and it all goes
  ['warehouse', -60, 30], ['warehouse', -60, -30],
  ['gastank', 0, 40], ['gastank', 0, 10], ['gastank', 0, -20],
  ['fuel', 45, 25], ['fuel', 78, 25], ['fuel', 45, -8], ['fuel', 78, -8],
];
const CR_HALL = [    // a foundry hall with two furnaces and a drum store
  ['factory', 0, 0], ['furnace', 82, 22], ['furnace', 82, -36],
  ['gastank', -64, 28], ['gastank', -64, -2], ['gastank', -64, -32],
];
const CR_SMELTER = [ // a row of furnaces with drums stacked between
  ['furnace', -62, 0], ['furnace', 0, 0], ['furnace', 62, 0],
  ['gastank', -31, 46], ['gastank', 31, 46], ['gastank', -31, -46], ['gastank', 31, -46],
];
const CR_HOLDERS = [ // a pair of gas holders
  ['gasometer', -66, 0], ['gasometer', 66, 0], ['gastank', 0, 32], ['gastank', 0, -32],
  ['gastank', -66, 60], ['gastank', 66, -60],
];
const CR_COOLING = [ // three cooling towers
  ['cooling', -48, 40], ['cooling', 48, 40], ['cooling', 0, -44],
];
const CR_TURBINES = [ // two turbine halls flanked by transformers
  ['turbine', 0, 38], ['turbine', 0, -38],
  ['xformer', -72, 54], ['xformer', -72, 18], ['xformer', -72, -18], ['xformer', -72, -54],
  ['xformer', 72, 36], ['xformer', 72, 0], ['xformer', 72, -36],
];
const CR_TAGS = {
  gasometer: 'gas', factory: 'foundry', furnace: 'foundry', cooling: 'power', turbine: 'power',
};
// where they stand: [cluster, d, across the lot (from, to), options]
const CR_CLUSTERS = [
  [CR_DEPOT, 1720, 0.2, 0.45], [CR_HALL, 2070, 0.45, 0.7, { tag: null }], [CR_DEPOT, 2420, 0.55, 0.8, { flip: true }],
  [CR_DEPOT, 2790, 0.2, 0.45], [CR_HALL, 3160, 0.35, 0.6, { tag: null, flip: 'maybe' }], [CR_DEPOT, 3480, 0.55, 0.8, { flip: true }],
  [CR_HOLDERS, 4570, 0.4, 0.6], [CR_HOLDERS, 4960, 0.4, 0.6],
  [CR_HALL, 8020, 0.3, 0.5], [CR_SMELTER, 8350, 0.4, 0.6], [CR_HALL, 8720, 0.5, 0.7, { flip: true }], [CR_DEPOT, 9060, 0.25, 0.45, { tag: null }],
  [CR_HALL, 9410, 0.3, 0.5], [CR_SMELTER, 9740, 0.4, 0.6], [CR_HALL, 10130, 0.5, 0.7, { flip: true }],
  [CR_COOLING, 11130, 0.35, 0.65], [CR_TURBINES, 11400, 0.35, 0.65], [CR_COOLING, 11710, 0.35, 0.65], [CR_TURBINES, 11920, 0.35, 0.65],
];
// the guns: [kind, x (or how far across the lot, under 1), d]
const CR_GUNS = [
  [['aa', 565, 1680], ['bunker', 0.9, 1930], ['flak', 38, 2160], ['htank', 0.08, 2320], ['sam', 565, 2480],
    ['aa', 0.92, 2650], ['htank', 0.06, 2880], ['flak', 565, 3000], ['ftower', 0.1, 3300], ['aa', 38, 3420],
    ['htank', 0.92, 3570], ['sam', 565, 3700], ['hailstorm', 38, 2560], ['hailstorm', 565, 3250],
    ['flak', 38, 4480], ['aa', 565, 4640], ['ftower', 565, 4920], ['bunker', 38, 5060], ['hailstorm', 38, 4780]],
  [['flak', 565, 7960], ['aa', 38, 8200], ['htank', 0.95, 8470], ['ftower', 38, 8660], ['flak', 565, 8900],
    ['sam', 38, 9110], ['hailstorm', 565, 9310], ['htank', 0.05, 9580], ['ftower', 38, 9860], ['aa', 565, 10060],
    ['bunker', 0.92, 10280], ['hailstorm', 38, 8380], ['sam', 565, 9700],
    ['ftower', 38, 11040], ['sam', 565, 11200], ['aa', 38, 11460], ['ftower', 565, 11580], ['hailstorm', 38, 11800], ['aa', 565, 11900], ['flak', 565, 11300]],
];

// ---------------------------------------------------------------------------
function generateCrucible(seed) {
  const R = makeRng(seed ^ 0x51ed270b);
  const m = { seed, stops: CRUCIBLE_STOPS, shadeGround: shadeCrucible, paint: paintCrucible };
  const p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;

  // the Vossberg road up the east side, the main line up the west, and the
  // gas main running beside the rails from the gasworks to the foundries
  m.roadX = d => 484 + 16 * Math.sin(d * 0.0009 + p1) + 6 * Math.sin(d * 0.0031 + 1.1);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = CZ.GEN_END;
  m.roads = [{ x: m.roadX, d0: -200, d1: CZ.GEN_END, half: 11 }];
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 16 + r;
  m.railX = d => 90 + 10 * Math.sin(d * 0.0011 + p2);
  m.pipeX = d => m.railX(d) + 32;
  m.pipe0 = CZ.GAS0 + 60; m.pipe1 = CZ.FOUND1 - 40;
  const onPipe = (x, d, r) => d > m.pipe0 && d < m.pipe1 && Math.abs(x - m.pipeX(d)) < 9 + r;
  m.streets = CR_STREETS;
  m.onWater = (x, d) => Math.abs(d - CZ.CANAL) < 34;
  m.roadGap = (x, d) => Math.abs(d - CZ.CANAL) < 37 && Math.abs(x - m.roadX(d)) < 24;
  // sidings off the main line, each merging back into it
  const siding = (a, b) => ({ x: d => m.railX(d) - 19 * smooth(a, a + 110, d) * (1 - smooth(b - 110, b, d)), d0: a, d1: b });
  m.tracks = [{ x: m.railX, d0: -200, d1: CZ.GEN_END }, ...[[1600, 2110], [2600, 3380], [5240, 6080], [6330, 7000], [7940, 8330], [8700, 9070], [9900, 10900]].map(([a, b]) => siding(a, b))];
  m.reserved = (x, d, r) =>
    Math.abs(x - m.railX(d)) < 16 + r || onPipe(x, d, r) ||
    m.streets.some(s => Math.abs(d - s) < 13 + r && x < m.roadX(d) + 10) ||
    Math.abs(d - CZ.CANAL) < 44 + r;

  // the lots between the streets (gravel in the gasworks)
  m.lots = CR_BLOCKS.map(([a, b, kind]) => {
    let x0 = -1e9, x1 = 1e9;
    for (let d = a; d <= b; d += 20) {
      x0 = Math.max(x0, d > m.pipe0 && d < m.pipe1 ? m.pipeX(d) + 13 : m.railX(d) + 22);
      x1 = Math.min(x1, m.roadX(d) - 22);
    }
    return { x0, x1, d0: a + 14, d1: b - 14, kind };
  });
  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;
  for (const s of CR_STREETS) link('road', 20, -70, s, m.roadX(s), s);
  m.crossings = CR_STREETS;

  // ---- what there is to hit: the clusters and the guns stand here, everything else fits round them ----
  const radius = k => { const def = GROUND_TYPES[k]; return def.r || Math.max(...def.rect); };
  const lotAt = d => m.lots.find(L => d >= L.d0 - 20 && d <= L.d1 + 20);
  const across = (d, f) => { if (f > 1) return f; const L = lotAt(d); return L ? lerp(L.x0 + 30, L.x1 - 30, f) : lerp(150, 430, f); };
  m.clusters = CR_CLUSTERS.map(([kinds, d, f0, f1, o = {}]) => {
    const s = (o.flip === 'maybe' ? R.chance(0.5) : o.flip) ? -1 : 1, L = lotAt(d);
    let lo = Infinity, hi = -Infinity;
    for (const [k, dx] of kinds) { const r = radius(k); lo = Math.min(lo, s * dx - r); hi = Math.max(hi, s * dx + r); }
    const x = L ? clamp(across(d, R.range(f0, f1)), L.x0 + 6 - lo, L.x1 - 6 - hi) : across(d, R.range(f0, f1));
    clusterPad(T, kinds, x, d, s, kinds === CR_HOLDERS ? 'gravel' : kinds === CR_COOLING ? 'cinder' : 'concrete', kinds === CR_HOLDERS || kinds === CR_COOLING ? { c: 20, n: 14 } : {});
    return { kinds, x, d, s, tag: o.tag };
  });
  m.patches.sort((a, b) => (a.c > 25) - (b.c > 25));      // round pads go down last
  m.guns = CR_GUNS.map(list => gunPads(m, T, R, list.map(([k, f, d]) => [k, across(d, f), d]), { jitter: 15, track: (x, d) => (x > m.roadX(d) ? m.roadX(d) : null) }));

  // ---- the works round them ----
  const off = (x, d, r) => m.reserved(x, d, r) || T.onLink(x, d, r - 2);
  m.lots.forEach((L, i) => {
    const gas = L.kind === 'g', mid = (L.x0 + L.x1) / 2, foundry = L.d0 > CZ.FOUND0 && L.d1 < CZ.POWER0, power = L.d0 > CZ.POWER0;
    const gate = [['s', lerp(L.x0, L.x1, R.range(0.3, 0.7))], ['n', lerp(L.x0, L.x1, R.range(0.3, 0.7))], ['e', lerp(L.d0, L.d1, R.range(0.3, 0.45))], ['e', lerp(L.d0, L.d1, R.range(0.6, 0.8))]];
    wallLot(m, T, L, L.kind === 'g' ? 'sn' : 'sne', gate);
    for (const g of gate.slice(2)) { const x1 = L.x1 - R.range(40, 90); patch('setts', x1, m.roadX(g[1]) - 8, g[1] - 9, g[1] + 9, { c: 3, n: 2 }); }
    const more = (x, d, r) => off(x, d, r);
    if (gas) fillLot(m, R, T, L, ['works', 'coke', 'office', 'heap', 'works', 'stack'], ['drum', 'hut', 'crates', 'lorry', 'mast', 'tower'], 9, 14, more);
    else if (power) fillLot(m, R, T, L, ['bay', 'heap', 'stack', 'bay', 'office'], ['drum', 'crates', 'lorry', 'mast', 'hut', 'drum'], 7, 14, more);
    else if (foundry) fillLot(m, R, T, L, ['coke', 'longshed', 'conveyor', 'stack', 'crane', 'heap', 'stack', 'factory'], ['crates', 'lorry', 'mast', 'drum', 'heap', 'wagon', 'tower'], 13, 20, more);
    else fillLot(m, R, T, L, ['longshed', 'factory', 'goods', 'stack', 'crane', 'office', 'works'], ['crates', 'lorry', 'mast', 'drum', 'hut', 'car', 'tower', 'shed'], 13, 22, more);
    L.mid = mid;
  });
  // railway land: wagons on the sidings, signal boxes, coal, huts
  const west = (x, d, r) => x > m.railX(d) - 30 - r || m.streets.some(s => Math.abs(d - s) < 14 + r) || Math.abs(d - CZ.CANAL) < 52 + r;
  for (const t of m.tracks.slice(1)) for (let d = t.d0 + 140; d < t.d1 - 130; d += 37) if (R.chance(0.72) && !m.streets.some(s => Math.abs(d - s) < 34)) prop('wagon', R.int(0, 3), 0, t.x(d), d);
  for (const s of m.streets) if (R.chance(0.45)) T.build('signalbox', 0, 0, 40, s + 36, 11, 13, 0, west);
  for (let d = 80; d < CZ.POWER1 + 100; d += R.range(56, 104)) { const [k, vs, w, l] = PLANT[R.pick(['heap', 'hut', 'goods', 'shed', 'crates', 'drum', 'office', 'lorry', 'heap', 'hut', 'tower'])]; T.build(k, R.int(0, vs - 1), 0, R.range(12, 44), d, w, l, 2, west); }
  // east of the road: yards and small firms down to the edge of the map
  const east = (x, d, r) => x < m.roadX(d) + 22 + r || Math.abs(d - CZ.CANAL) < 52 + r || T.onLink(x, d, r);
  for (const [a, b, big] of [[CZ.WORKS0 - 40, CZ.WORKS1 + 60, ['block', 'office', 'goods', 'hut']], [CZ.GAS0, CZ.GAS1 + 120, ['works', 'office', 'heap']], [CZ.FOUND0 - 60, CZ.FOUND1 + 60, ['stack', 'office', 'heap', 'goods', 'works']], [CZ.POWER0, CZ.POWER1 + 60, ['bay', 'office', 'heap', 'stack']]])
    for (let d = a; d < b; d += R.range(40, 76)) { const [k, vs, w, l] = PLANT[R.chance(0.6) ? R.pick(big) : R.pick(['crates', 'lorry', 'drum', 'mast', 'shed', 'tower'])]; T.build(k, R.int(0, vs - 1), 0, R.range(m.roadX(d) + 30 + w, 600), d, w, l, 2, east); }

  // ---- the gas main; the canal's bridges, barges and cranes ----
  for (let d = m.pipe0; d < m.pipe1; d += 72) prop('piperack', 72, 0, m.pipeX(d + 36), d + 36);
  const CD = CZ.CANAL;
  prop('roadbridge', 92, 0, m.roadX(CD), CD); prop('railbridge', 96, 0, m.railX(CD), CD);
  for (const [f, side, v] of [[0.15, 1, 0], [0.55, -1, 1], [0.86, 1, 1]]) prop('barge', v, Math.PI / 2 + R.range(-0.03, 0.03), lerp(170, 440, f), CD + side * 19);
  prop('barge', 0, Math.PI / 2, 566, CD - 17);
  for (const x of [R.range(210, 260), R.range(340, 400)]) { prop('crane', 0, 0, x, CD + 58, 16); prop('crates', R.int(0, 8), 0, x + 26, CD + 56, 10); }
  for (const [x, dd] of [[R.range(160, 190), -72], [R.range(280, 330), -72], [R.range(390, 420), -72], [560, 74]]) T.build('goodsshed', R.int(0, 5), Math.PI / 2, x, CD + dd, 18, 46, -2);

  // ---- workers' streets: south of the works and both banks of the canal ----
  const homes = (x, d, r) => m.reserved(x, d, r + 6) || (d > CZ.CANAL - 100 && d < CZ.CANAL + 92);
  const west0 = d => (d > m.pipe0 && d < m.pipe1 ? m.pipeX(d) + 20 : m.railX(d) + 30);
  for (const [a, b] of [[-60, CZ.WORKS0 - 40], [CZ.GAS1 + 60, CZ.CANAL - 60], [CZ.CANAL + 70, 7000]]) {
    terraceStreets(m, R, T, { d0: a, d1: b, xa: west0, xb: d => m.roadX(d) - 20, join: 'b', more: homes });
    terraceStreets(m, R, T, { d0: a, d1: b, xa: d => m.roadX(d) + 20, xb: () => W + 50, join: 'a', more: homes });
  }

  // ---- slag tips: north of the canal, and out past the power station ----
  m.tips = [];
  const tipOk = (x, d, r) => x - r > west0(d) + 6 && x + r < m.roadX(d) - 30 && isFree(x, d, r) && !m.tips.some(h => dist2(h.x, h.d, x, d) < (h.r + r + 8) ** 2) && !m.streets.some(s => Math.abs(d - s) < r + 20);
  for (const [a, b, n] of [[7080, CZ.FOUND0 - 100, 5], [CZ.POWER1 + 200, 14000, 7], [14000, CZ.GEN_END, 40]])
    for (let i = 0, t = 0; i < n && t < n * 20; t++) { const r = R.range(44, 86), x = R.range(150, 430), d = R.range(a, b); if (tipOk(x, d, r)) { m.tips.push(Object.assign(landBlob(R, x, d, r, 0.86), { h: r * R.range(0.42, 0.6) })); i++; } }
  m.onTip = (x, d, r) => m.tips.some(o => Math.abs(o.d - d) < o.r + r && blobInside(o, x, d) > -r);
  for (const t of m.tips) if (t.r > 60 && R.chance(0.6)) { const x = t.x - t.r - 20; if (isFree(x, t.d - 20, 14) && x > west0(t.d) + 16) prop('conveyor', R.int(0, 1), 0.6, x, t.d - 20, 16); }

  // power lines: south out of town, and north from the power station
  m.pylons = [];
  for (let d = -200; d < CZ.WORKS0 + 100; d += 230) m.pylons.push({ x: 36 + 4 * Math.sin(d), d, line: 0 });
  for (let d = CZ.POWER1 + 100; d < CZ.GEN_END; d += 240) m.pylons.push({ x: 300 + 90 * Math.sin(d * 0.0011 + p3), d, line: 1 });

  // ---- what grows: weeds and thorn round the works, copses beyond ----
  m.grids = [];
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r) || !isFree(x, d, r) || T.onLink(x, d, r) || m.onTip(x, d, r + 4) || m.pylons.some(p => Math.abs(p.d - d) < 14 && Math.abs(p.x - x) < 14);
  m.openness = d => smooth(CZ.POWER1 + 60, CZ.POWER1 + 420, d) + smooth(6960, 7060, d) * (1 - smooth(CZ.FOUND0 - 180, CZ.FOUND0 - 60, d)) * 0.7;
  m.wood = (x, d) => Noise.at(x / 4 + m.ox, d / 4.6 + m.oy) * 0.7 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.3 - 0.62 - (1 - Math.min(1, m.openness(d))) * 0.3;
  for (let d = -20; d < CZ.GEN_END; d += 16) {
    const op = m.openness(d);
    for (let x = -12; x < W + 14; x += 16) {
      const X = x + R.range(-6, 6), D = d + R.range(-6, 6);
      if (op > 0.3 && m.wood(X, D) > 0) { const r = R.range(6, 10.5); if (!blocked(X, D, r - 2)) landTree(m, R, X, D, r, 0.3); }
      else if (R.chance(op > 0.3 ? 0.1 : 0.05) && Noise.at(X / 2.2 + 9, D / 2.2) > 0.5 && !blocked(X, D, 6)) m.props.push({ k: 'oak', r: R.range(3.4, 5.8), v: R.int(0, 3), m: R.pick(['sage', 'dryleaf', 'thorn', 'leafC']), x: X, d: D });
    }
  }
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 1) || !isFree(x, d, r), road: (x, d) => m.roadX(d) });
  m.onPlace = (kind, x, d, r) => m.clearSoft(x, d, r);
  m.props.sort((a, b) => a.d - b.d);
  return m;
}

function* shadeCrucible(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint } = P;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), op = Math.min(1, m.openness(d)), v = d - CZ.CANAL, canal = Math.abs(v) < 60;
    const lot = m.lots.find(L => d > L.d0 && d < L.d1), rx = m.roadX(d), wx = m.railX(d);
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      if (canal && canalAcross(P, o, v, 34, x, d, n, gr)) continue;
      if (op > 0.02) heathGround(P, m, o, x, d, n, gr, m.wood(x, d) + 0.5, 0.4);
      if (op < 1) worksGround(P, o, x, d, n, gr, 1 - op);
      // inside the walls: old setts and patched concrete under the dirt
      if (lot && x > lot.x0 && x < lot.x1) {
        const k = Noise.at(x / 4.4 + 33, d / 4.4 + m.oy) + (n - 0.5) * 0.2;
        if (lot.kind === 'c' ? k > 0.5 : k > 0.64) P.set(o, patchColor(k > 0.64 ? 'setts' : 'cinder', x, d, -9, n, gr));
      } else if (op < 0.4 && Math.abs(x - wx) < 30) { const z = (gr - 0.5) * 26 + (n - 0.5) * 18; tint(o, 96 + z, 89 + z, 76 + z, 0.6); }
    }
  }
  yield;
  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
  landRails(c, P);
  yield;
  if (m.tips.some(t => t.d + t.r + 40 > d0 && t.d - t.r - 40 < d1)) yield* landRelief(c, P, {
    max: 52, near: () => true,
    at(d) { const M = m.tips.filter(b => Math.abs(b.d - d) < b.r + 4); return M.length ? x => { let h = 0; for (const b of M) if (Math.abs(x - b.x) < b.r * 1.3) h = Math.max(h, tipHeight(b, x, d)); return h; } : null; },
    top: tipTop, wall: (x, d, z, n, gr) => tipTop(x, d, z, n, gr),
  });
}

function paintCrucible(g, c) {
  const { m, d0, d1 } = c;
  roadDashes(g, c, m.roadX, m.road0, m.road1, d => m.streets.some(s => Math.abs(d - s) < 24) || Math.abs(d - CZ.CANAL) < 52);
  // the streets into the works
  g.strokeStyle = 'rgba(160,156,141,0.45)'; g.lineWidth = 2; g.setLineDash([10, 12]);
  for (const s of m.streets) if (c.near(s, 20)) { g.beginPath(); g.moveTo(-40, -s); g.lineTo(m.roadX(s) - 22, -s); g.stroke(); }
  g.setLineDash([]);
  powerLine(g, c, m.pylons);
  return g2 => Kit.paint(g2, m.props, d0, d1, 160);
}

// ---------------------------------------------------------------------------
// Placement. The map lays the works out as clusters (exact offsets, so the
// chain reactions are reliable) with the garrison's guns on pads around them. Nothing that
// shoots scrolls into view while a briefing plays.
// ---------------------------------------------------------------------------

function placeCrucible(m, seed) {
  const R = makeRng(seed ^ 0x2545f491);
  const { add, reserve, place, finish } = groundPlacer(m);
  for (const k of m.clusters) for (const [kind, dx, dd] of k.kinds) {
    const x = k.x + k.s * dx, d = k.d + dd, r = GROUND_TYPES[kind].r || Math.max(...GROUND_TYPES[kind].rect);
    add(kind, x, d, { tag: k.tag !== undefined ? k.tag : CR_TAGS[kind] || null }); reserve(x, d, r - 4);
  }
  m.guns.forEach((list, i) => list.forEach(([kind, x, d]) => place(kind, x, d, { tag: i ? null : 'garrison' })));
  // armor on the Vossberg road, coming out to meet you
  const column = (d0, kinds) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 50, { road: true, dir: -1, speed: 13, lane: i % 2 ? 5 : -5, tag: k === 'truck' ? null : 'garrison' }));
  column(1900, ['truck', 'htank', 'truck']);
  column(2750, ['tank', 'hailstorm', 'flak']);
  column(3350, ['htank', 'truck', 'htank']);

  return finish();
}

// ---------------------------------------------------------------------------
// Script. Briefings sit in lulls (no waves while they play); chatter can land
// mid-fight. Gyrfalcon's first pass waits for an empty screen; the allies'
// reaction to it is queued when he's gone (see aceFirstPassDone).
// ---------------------------------------------------------------------------
function crucibleScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the outskirts and the outer works
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. Below you is Vossberg, where the Directorate casts its heavy armor. The garrison is dug in. Burn the works.");
  brief(300, 'tinker', "On your wing, Lead. They've had nine days to dig in since the Kessel fell. Expect it thick.");
  wave(700, { type: 'cross', left: true, n: 6 });
  chat(820, 'enemy', 'Works garrison, stand to! Enemy jet over the south gate!');
  wave(1050, { type: 'column', x: 160, n: 4 });
  wave(1300, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(1500, 'enemy', 'All posts, hold your ground. Command says reinforcements are on the way.');
  wave(1700, { type: 'uturn', left: false, n: 6 });
  wave(2100, { type: 'vulture', xs: [190] });
  chat(1800, 'bram', "Those fuel tanks go up like fireworks, Lead. Light one and they should all blow.");
  wave(1950, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(2300, { type: 'lancer', xs: [180, 420] });
  wave(2600, { type: 'sine', x: 300, n: 6 });
  wave(2750, { type: 'lancer', xs: [150, 300, 450] });
  chat(2700, 'enemy', "Where are those reinforcements? We can't hold the outer works much longer!");
  wave(2850, { type: 'bomber', x: 420, drop: 'repair' });

  // --- the gasworks
  brief(3050, 'varga', 'Gasworks dead ahead, Kestrel. Those holders feed every furnace in Vossberg. Take them out.');
  wave(3650, { type: 'uturn', left: true, n: 5 });
  wave(3950, { type: 'hover', xs: [180, 420] });
  wave(4150, { type: 'vulture', xs: [170, 430] });
  wave(4300, { type: 'cross', left: false, n: 6 });
  chat(4450, 'enemy', "Gasworks to Command, he's burning the holders! Where is our air cover?");
  wave(4550, { type: 'column', x: 440, n: 4 });
  chat(4750, 'enemy', "Command says help is coming. One aircraft. They're sending us one aircraft!");
  chat(4950, 'enemy', "If it's who I think it is, one is plenty. Keep your heads down.");

  // --- open ground by the canal: Gyrfalcon's first pass
  S.push({ d: CZ.PASS, fn: aceFirstPass });

  // --- the foundry district; from here on Tinker marks his approach
  wave(6950, { type: 'cross', left: true, n: 5 });
  wave(7300, { type: 'ace', side: 'R' });
  wave(7600, { type: 'hover', xs: [150, 450], drop: 'repair' });
  chat(7750, 'enemy', 'Foundry crews to the shelters! Gyrfalcon will deal with him.');
  wave(7950, { type: 'lancer', xs: [180, 420] });
  wave(8200, { type: 'ace', side: 'L' });
  wave(8450, { type: 'transport', x: 170, drift: 3, drop: 'credits', escorts: true });
  wave(8700, { type: 'uturn', left: false, n: 6 });
  wave(8850, { type: 'vulture', xs: [420] });
  wave(9000, { type: 'ace', side: 'BR' });
  wave(9250, { type: 'bomber', x: 230, escorts: true, drop: 'repair' });

  // --- the power station
  brief(9600, 'control', 'Vossberg power station is next. Drop the cooling towers and the turbine halls, and the whole works goes cold.');
  wave(9700, { type: 'ace', side: 'L' });
  wave(10200, { type: 'sine', x: 300, n: 6 });
  wave(10350, { type: 'vulture', xs: [180, 420] });
  wave(10450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  chat(10600, 'enemy', "Power station to Gyrfalcon! He's going for the turbines. Get him off us!");
  wave(10750, { type: 'lancer', xs: [160, 440] });
  wave(11100, { type: 'cross', left: false, n: 6 });
  wave(11250, { type: 'lancer', xs: [160, 300, 440] });
  wave(11350, { type: 'ace', side: 'BL' });

  // --- Gyrfalcon comes down to fight
  S.push({ d: CZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const CRUCIBLE_OBJECTIVES = [
  { id: 'garrison', label: 'Break the Vossberg garrison', bonus: 200, frac: 0.5 },
  { id: 'gas', label: 'Blow the gasworks holders', bonus: 200 },
  { id: 'foundry', label: 'Burn the foundry halls', bonus: 250, frac: 0.5 },
  { id: 'power', label: 'Knock out the power station', bonus: 250, frac: 0.5 },
  { id: 'ace', label: 'Drive off Gyrfalcon', bonus: 800, hidden: true, total: 1 },
];

const CRUCIBLE_ZONES = [
  [0, 'Vossberg outskirts'], [CZ.WORKS0 - 200, 'Outer works'], [CZ.GAS0 - 250, 'Vossberg gasworks'],
  [CZ.GAS1 + 250, 'Mittel canal'], [CZ.FOUND0 - 250, 'Foundry district'], [CZ.POWER0 - 300, 'Power station'],
  [CZ.POWER1 + 100, 'Vossberg north'],
];

// ---------------------------------------------------------------------------
// Gyrfalcon. His health lives in Game.ace, so damage from the flybys carries
// into the duel (but the flybys can only take him down to 85%).
// ---------------------------------------------------------------------------
const ACE_HP = 680;
const ACE_WARN = 1.8;   // seconds of warning before a tracked pass
// A doubling-back pass: the moment he leaves the screen he turns and comes
// straight back from the other side, with a much shorter warning.
const ACE_QUICK_WARN = 1.0;
const ACE_OPP = { L: 'R', R: 'L', BL: 'BR', BR: 'BL' };
const ACE_CALLS = {
  L: 'Gyrfalcon, inbound from your left!', R: 'Gyrfalcon, coming in from the right!',
  BL: "He's on your six, Lead! Low left!", BR: "He's on your six, Lead! Low right!",
};

// Crucible: Tinker flies on your wing (Act III, until Iron Tide).
// Gyrfalcon here is tougher and busier than the shared defaults (Eyrie and
// Vossberg Falls set their own): more health, flyby hits only take him to
// 90%, heavier passes, a doubled flak shell on every pass, five-pair bursts,
// and a quicker, missile-heavier duel.
const CR_ACE = { HP: 1300, passFloor: 0.9, rate: 0.72, burstN: 5 };
const CR_ACE_PATTERN = ['burst', 'flak', 'missiles', 'fan', 'burst', 'strafe', 'missiles', 'flak', 'fan', 'missiles'];
function crucibleShots(k, six) {
  if (six) return [[0.22, 'flak'], [0.36, 'flak'], [0.5, 'burst'], [0.64, 'missiles'], [0.8, 'flak']];
  if (k <= 3) return [[0.16, 'missiles'], [0.3, 'flak'], [0.42, 'burst'], [0.56, 'flak'], [0.7, 'missiles']];
  return [[0.14, 'missiles'], [0.26, 'flak'], [0.36, 'burst'], [0.48, 'fan'], [0.58, 'flak'], [0.7, 'missiles'], [0.8, 'burst']];
}
function crucibleInit(G) {
  aceInit(G);
  const A = G.ace;
  A.hp = A.max = CR_ACE.HP;
  A.passFloor = CR_ACE.passFloor; A.rate = CR_ACE.rate; A.burstN = CR_ACE.burstN;
  A.flak2 = true; A.passShots = crucibleShots; A.pattern = CR_ACE_PATTERN;
  wingInit(G);
}

function aceInit(G) {
  G.ace = { hp: ACE_HP, max: ACE_HP, passes: 0, tracked: false, duel: null, calls: 0, calledSix: false };
}

function revealAce(G) {
  const o = G.objectives.find(q => q.id === 'ace');
  if (o && o.hidden) { o.hidden = false; UI.updateObjectives(G); }
}

// The first pass comes once nothing else is on screen to shoot at.
function aceFirstPass(G) {
  let waited = 0;
  const go = () => {
    if (G.state !== 'play') return;
    const busy = G.air.length || G.briefActive() ||
      G.ground.some(o => o.active && !o.dead && o.sinking === undefined && o.sy > -20 && o.sy < H + 20);
    if (!busy || waited > 8) aceFlyby('L', { first: true });
    else { waited += 0.25; G.later(0.25, go); }
  };
  go();
}

function aceFirstPassDone(G) {
  if (G.state !== 'play') return;
  revealAce(G);
  G.say('enemy', "That's Gyrfalcon! Command sent us Gyrfalcon!", 'brief');   // (ahead of the briefs that answer it)
  G.later(1.6, () => {
    if (G.state !== 'play') return;
    G.say('varga', "What the hell was that? Kestrel, you've got company.", 'brief');
    G.say('tinker', "So that's Gyrfalcon, Lead. A Shrike airframe like yours, plus some fancy thrust vectoring.", 'brief');
    G.say('tinker', "I've got him on radar. I'll track him and mark his approach on your display.", 'brief');
    G.ace.tracked = true;
    const armed = () => {
      if (G.state !== 'play') return;
      if (G.briefActive()) { G.later(0.25, armed); return; }
      G.showNotice('ACE TRACKING ONLINE', 'Gyrfalcon\'s approach is marked', PC.amber);
    };
    G.later(1, armed);
  });
}

// One diagonal pass across the screen. L/R: in high on that side, out low
// on the other. BL/BR: up from behind you.
function acePath(side) {
  const p = Game.player;
  let P0, P1, P2;
  if (side[0] !== 'B') {
    P0 = [-80, rand(50, 190)];
    P1 = [rand(240, 360), clamp(p.y - rand(160, 280), 200, 500)];
    P2 = [W + 80, rand(560, 720)];
  } else {
    P0 = [-80, rand(620, 740)];
    P1 = [rand(240, 360), clamp(p.y - rand(150, 250), 240, 480)];
    P2 = [W + 80, rand(40, 170)];
  }
  if (side === 'R' || side === 'BR') for (const P of [P0, P1, P2]) P[0] = W - P[0];
  return { P0, P1, P2, dur: Game.ace?.passDur || 2.0, six: side[0] === 'B' };
}

// his theme comes in with him, at the next bar line
function aceTheme(G) {
  if (G.flags.gyrTheme) return;
  G.flags.gyrTheme = true;
  Sfx.music('gyrfalcon', { bar: true });
}

// opts.back: he doubles back from the other side as soon as he's gone
// (a number: that many times, crossing back and forth)
function aceFlyby(side, opts = {}) {
  const G = Game, A = G.ace;
  if (!A || A.recalled || G.flags.bossAt || G.state !== 'play') return;
  // one pass at a time: if he's still out on the last one, this one waits
  if (G.aceWarn || G.air.some(a => a.ai === aceFlybyAI && !a.dead)) { G.later(0.5, () => aceFlyby(side, opts)); return; }
  aceTheme(G);
  const P = acePath(side), extra = opts.back ? { back: ACE_OPP[side], backN: +opts.back || 1 } : {};
  if (A.tracked && !opts.first) {
    G.aceWarn = { P, side, t: 0, dur: ACE_WARN, opts: extra };
    Sfx.warn();
    const six = side[0] === 'B';
    if (A.calls < 2 || (six && !A.calledSix)) {
      A.calls++; if (six) A.calledSix = true;
      G.say('tinker', ACE_CALLS[side], 'tip');
    }
  } else launchAce(P, !!opts.first, extra);
}

// extra: back (the side he doubles back from), backOpts (passed on to that
// pass), onExit (called when he leaves the screen)
function launchAce(P, first = false, extra = {}) {
  const G = Game, A = G.ace;
  A.passes++;
  const k = A.passes;
  // from behind he holds his missiles until he's out in front of you
  const shots = A.passShots ? A.passShots(k, P.six) : P.six ? [[0.3, 'flak'], [0.48, 'flak'], [0.68, 'missiles']]
    : k <= 3 ? [[0.22, 'missiles'], [0.4, 'flak'], [0.58, 'flak']]
    : [[0.18, 'missiles'], [0.36, 'flak'], [0.54, 'flak'], [0.7, 'burst']];
  spawnAir('ace', bezPath(P.P0, P.P1, P.P2, P.dur), {
    ai: aceFlybyAI, draw: aceDraw, dur: P.dur, shots, si: 0, first, trailT: 0, flareCD: 0, burst: 0, burstT: 0,
    rot: headingOf(P.P1[0] - P.P0[0], P.P1[1] - P.P0[1]), bank: 0, vx: 0, vy: 0, ...extra,
  });
  Sfx.flyby();
  const lines = A.lines || { 2: 'Kestrel. They tell me you fly a Shrike. So do I.', 5: "Still flying? Good. I'd hate for this to be easy." };
  if (lines[k]) G.later(1.6, () => G.say('ace', lines[k], 'talk'));   // (his taunts wait their turn)
}

function aceFlybyAI(e, dt) {
  const G = Game, p = G.player;
  const [nx, ny] = e.path(e.t);
  e.vx = (nx - e.x) / dt; e.vy = (ny - e.y) / dt;
  e.x = nx; e.y = ny;
  if (e.vx * e.vx + e.vy * e.vy > 400) e.rot = headingOf(e.vx, e.vy);
  e.bank = Math.sin(clamp(e.t / e.dur, 0, 1) * Math.PI) * 0.6;
  const on = e.x > -20 && e.x < W + 20 && e.y > -20 && e.y < H + 20;
  if (on) e.entered = true;
  aceTrail(e, dt);
  aceFlares(e, dt);
  aceGuns(e, dt);
  const u = e.t / e.dur;
  while (e.si < e.shots.length && u >= e.shots[e.si][0]) {
    const kind = e.shots[e.si++][1];
    if (G.state === 'play' && p.alive && e.x > 20 && e.x < W - 20 && e.y > 30 && e.y < H - 30) aceFire(e, kind);
  }
  if ((e.entered && !on) || e.t > e.dur * 2) {
    e.dead = true;
    if (e.first) aceFirstPassDone(G);
    if (e.back && G.state === 'play' && !G.ace.down && !G.ace.recalled) aceDoubleBack(e);
    if (e.onExit) e.onExit(e);
  }
}

function aceDoubleBack(e) {
  const G = Game, A = G.ace;
  const n = (e.backN || 1) - 1, opts = n > 0 ? { back: ACE_OPP[e.back], backN: n } : (e.backOpts || {});
  G.aceWarn = { P: acePath(e.back), side: e.back, t: 0, dur: A.quickWarn || ACE_QUICK_WARN, quick: true, opts };
  Sfx.warn();
  if (!A.calledBack) {
    A.calledBack = true;
    G.say('tinker', "He's turning right back, Lead! Other side, now!", 'tip');
  }
}

function aceFire(e, kind) {
  const G = Game, p = G.player;
  const aim = aimFrom(e.x, e.y), c = Math.cos(e.rot), s = Math.sin(e.rot);
  if (kind === 'missiles') {
    if (e.y > p.y - 100) return;   // never into your back
    for (const k of ngpSpread([-1, 1])) launchMissile(e.x + c * 18 * k, e.y + s * 18 * k, aim + k * 0.5);
    // hurt in the duel, he ripples a second pair off the outer rails
    if (e.duel && G.ace.hp / G.ace.max < 0.8 && !e.noSecond) {
      G.later(0.35, () => {
        if (e.dead || e.state !== 'fight' || G.state !== 'play') return;
        for (const k of ngpSpread([-1, 1])) launchMissile(e.x + Math.cos(e.rot) * 24 * k, e.y + Math.sin(e.rot) * 24 * k, aimFrom(e.x, e.y) + k * 0.9);
      });
    }
  } else if (kind === 'flak') {
    // one shell where you are; in the duel a second where you're heading
    flakShell(e.x, e.y, p.x, p.y, 300, 10);
    if (e.duel || G.ace.flak2) flakShell(e.x, e.y, clamp(p.x + p.vx * 0.6, 40, W - 40), clamp(p.y + p.vy * 0.6, 100, H - 60), 300, 10);
  } else if (kind === 'burst') {
    e.burst = G.ace.burstN || 3; e.burstT = 0;
  } else if (kind === 'fan') {
    eFan(e.x, e.y + 14, aim, 7, 0.9, 210, SPR.bPink, 6);
    Sfx.eshot();
  } else if (kind === 'stick') {
    // a stick of bombs laid along his track, across where you're heading:
    // five marked rings, rippling down one after another
    const hx = dirX(e.rot), hy = dirY(e.rot);
    const cx = clamp(p.x + p.vx * 0.5, 40, W - 40), cy = clamp(p.y + p.vy * 0.5, 120, H - 50);
    for (let k = -2; k <= 2; k++) {
      const dur = 1.25 + (k + 2) * 0.09;
      const x = cx + hx * k * 58, y = cy + hy * k * 58;
      if (x < -20 || x > W + 20) continue;
      addMark(x, Math.max(30, y - G.scroll * dur), { r: 30, dur, dmg: 12 });
    }
    Sfx.bombDrop();
  }
}

// twin aimed rounds off the wing roots, three pairs to a burst
function aceGuns(e, dt) {
  if (e.burst <= 0) return;
  e.burstT -= dt;
  if (e.burstT > 0) return;
  e.burst--; e.burstT = 0.11;
  if (Game.state !== 'play' || !Game.player.alive) return;
  const aim = aimFrom(e.x, e.y), c = Math.cos(e.rot), s = Math.sin(e.rot);
  for (const k of [-1, 1]) eShot(e.x + c * 6 * k, e.y + s * 6 * k, aim + rand(-0.03, 0.03), 330, SPR.bRed, 6, 5);
  Sfx.eshot();
}

// contrails off the wingtips at speed
function aceTrail(e, dt) {
  e.trailT -= dt;
  if (e.trailT > 0) return;
  e.trailT = 0.03;
  const c = Math.cos(e.rot), s = Math.sin(e.rot), bx = -dirX(e.rot) * 12, by = -dirY(e.rot) * 12;
  for (const k of [-1, 1]) {
    FX.add({ kind: 'smoke', spr: SPR.steam, x: e.x + c * 24 * k + bx, y: e.y + s * 24 * k + by, size: 2.5, grow: 9, life: 0.7, alpha: 0.4, layer: 'high' });
  }
}

// Flares: when a seeker locked on him closes in, he drops a string of flares.
// For a moment after, any seeker that locks on him is pulled off too.
function aceFlares(e, dt) {
  e.flareCD -= dt; e.flareT = (e.flareT || 0) - dt;
  const L = Game.pMissiles;
  const decoy = m => {
    // it veers off after the flares, away from him, and never comes back
    m.lock = null; m.decoyT = 9;
    m.rot += (angleDiff(headingOf(e.x - m.x, e.y - m.y), m.rot) >= 0 ? 1 : -1) * 0.9;
  };
  if (e.flareT > 0) { for (const m of L) if (m.lock === e) decoy(m); return; }
  if (e.flareCD > 0) return;
  if (!L.some(m => m.lock === e && dist2(m.x, m.y, e.x, e.y) < 220 * 220)) return;
  e.flareCD = e.duel ? 2.1 : 1.2; e.flareT = 1.0;
  for (const m of L) if (m.lock === e) decoy(m);
  for (let k = 0; k < 8; k++) {
    const a = e.rot + Math.PI + rand(-1.2, 1.2), sp = rand(60, 170);
    FX.add({ kind: 'glow', spr: k % 2 ? SPR.glowW : SPR.glowY, x: e.x, y: e.y, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp + 40, drag: 1.5, size: rand(5, 8), life: rand(0.8, 1.3), alpha: 1, layer: 'high' });
  }
  Sfx.flare();
}

// Hits during a flyby count, down to 85%; in the duel, half health and he's done.
function aceDamage(e, dmg) {
  const G = Game, A = G.ace;
  if (!A || e.invuln) return;
  e.flash = 0.05;
  if (e.hold) return;   // (a scene playing out: the hit shows, nothing more)
  const floor = e.duel ? 0 : A.max * (A.passFloor ?? 0.85);
  A.hp = Math.max(Math.min(floor, A.hp), A.hp - dmg);
  // fully armed (Eyrie) the mission decides what each loss of health does
  if (A.full) { if (A.onHit) A.onHit(e); return; }
  if (e.duel && A.hp <= A.max * 0.5) aceRetreat(e);
}

// --- the duel ---------------------------------------------------------------
const ACE_PATTERN = ['burst', 'flak', 'missiles', 'burst', 'strafe', 'fan', 'flak', 'missiles'];

function spawnAceDuel(G) {
  const A = G.ace;
  if (A.duel) return;
  A.duel = spawnAir('ace', () => [W / 2, -60], {
    ai: aceDuelAI, draw: aceDraw, duel: true, state: 'enter', invuln: true, st: 0, vx: 0, vy: 160, rot: Math.PI, bank: 0,
    tx: W / 2, ty: 180, wpT: 0, atkT: 1.0, atk: 0, dodgeCD: 0.8, evadeCD: 0, flareCD: 0, burst: 0, burstT: 0,
    strafeT: 0, streamT: 0, dustT: 0, trailT: 0, shadowOff: [12, 20],
    def: Object.assign({}, AIR_TYPES.ace, { r: 19 }),
  });
}

function aceSteer(e, tx, ty, maxV, acc, dt) {
  let dvx = (tx - e.x) * 3.2, dvy = (ty - e.y) * 3.2;
  const l = Math.hypot(dvx, dvy);
  if (l > maxV) { dvx *= maxV / l; dvy *= maxV / l; }
  let ax = dvx - e.vx, ay = dvy - e.vy;
  const al = Math.hypot(ax, ay), lim = acc * dt;
  if (al > lim) { ax *= lim / al; ay *= lim / al; }
  e.vx += ax; e.vy += ay;
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.x = clamp(e.x, 36, W - 36);
}

// keep off your nose, high on the screen, mostly to one side of you
function acePickSpot(e) {
  const p = Game.player;
  let side = chance(0.5) ? -1 : 1;
  if (p.x + side * 120 < 70 || p.x + side * 120 > W - 70) side = -side;
  e.tx = clamp(p.x + (chance(0.4) ? rand(-40, 40) : side * rand(90, 200)), 70, W - 70);
  e.ty = rand(110, 300);
  e.wpT = rand(1.0, 1.9);
}

// sidestep a gun stream or a laser (every couple of seconds at most), and
// jink away from missiles as fast as they come
function aceDodge(e) {
  if (e.strafeT > 0) return;
  const G = Game, A = G.ace;
  const jink = () => {
    const dir = e.x < 130 ? 1 : e.x > W - 130 ? -1 : (chance(0.5) ? -1 : 1);
    e.tx = clamp(e.x + dir * rand(120, 180), 60, W - 60);
    e.ty = clamp(e.y + rand(-50, 30), 100, 330);
    e.vx = dir * 340; e.wpT = rand(0.8, 1.2);
  };
  const incoming = m => (m.def.seek ? m.lock === e && dist2(m.x, m.y, e.x, e.y) < 260 * 260
    : m.y > e.y && m.y < e.y + 420 && Math.abs(m.x - e.x) < 46);
  if (e.evadeCD <= 0 && G.pMissiles.some(incoming)) {
    jink(); e.evadeCD = 0.55;
    return;
  }
  if (e.dodgeCD > 0) return;
  let threat = 0;
  for (const b of G.pBullets) {
    if (b.y < e.y || b.y > e.y + 280 || b.vy >= 0) continue;
    const t = (b.y - e.y) / -b.vy;
    if (Math.abs(b.x + b.vx * t - e.x) < 24) threat++;
  }
  for (const bm of G.beams) if (Math.abs(bm.x - e.x) < 26) threat += 3;
  if (threat < 4) return;
  jink();
  e.dodgeCD = (A.hp / A.max < 0.75 ? 1.5 : 1.9) * rand(0.9, 1.2);
}

function aceAttack(e, dt) {
  const G = Game, A = G.ace;
  if (e.strafeT > 0) {
    // a run across the top of the screen, hosing a stream straight down
    e.strafeT -= dt; e.streamT -= dt;
    if (e.streamT <= 0) { e.streamT = 0.07; eShot(e.x, e.y + 18, Math.PI, 330, SPR.bOrange, 6); Sfx.eshot(); }
    return;
  }
  e.atkT -= dt;
  if (e.atkT > 0 || e.burst > 0) return;
  e.atkT = (A.hp / A.max < 0.75 ? 1.12 : 1.42) * (A.rate || 1) / G.diff;
  const pat = A.pattern || ACE_PATTERN, kind = pat[e.atk++ % pat.length];
  if (kind === 'strafe') {
    e.strafeT = 1.3; e.streamT = 0.25;
    e.tx = e.x < W / 2 ? W - 70 : 70; e.ty = clamp(G.player.y - 300, 110, 240); e.wpT = 1.5;
  } else aceFire(e, kind);
}

function aceDuelAI(e, dt) {
  const G = Game, p = G.player;
  e.st += dt; e.dodgeCD -= dt; e.evadeCD -= dt; e.wpT -= dt;
  if (e.state === 'retreat') {
    // climbs out with a waggle of the wings
    e.vy -= 420 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.rot = turnToward(e.rot, 0, 2.6 * dt);
    e.bank = Math.sin(e.st * 9) * 0.8;
    aceTrail(e, dt);
    if (e.y < -140) e.dead = true;
    return;
  }
  if (e.state === 'enter') {
    // drops in (untouchable while the nozzles swing down), then it's on
    aceSteer(e, W / 2, 175, 220, 500, dt);
    if (e.st > 2.4) { e.state = 'fight'; e.st = 0; e.atkT = 0.8; e.invuln = false; }
  } else {
    aceDodge(e);
    if (e.wpT <= 0) acePickSpot(e);
    const fast = e.strafeT > 0;
    aceSteer(e, e.tx, e.ty, fast ? 430 : 270, fast ? 1400 : 900, dt);
    e.y = clamp(e.y, 80, 380);
    if (G.state === 'play' && p.alive) aceAttack(e, dt);
  }
  // nose toward you, never far off straight down
  e.rot = turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, aimFrom(e.x, e.y)), -0.75, 0.75), 3 * dt);
  e.bank = lerp(e.bank, clamp(e.vx / 380, -1, 1), 1 - Math.exp(-8 * dt));
  if (e.y > -20) e.entered = true;
  aceGuns(e, dt);
  aceFlares(e, dt);
  // VTOL: thrust kicks up a ring of dust under him
  e.dustT -= dt;
  if (e.dustT <= 0 && e.y > 0) {
    e.dustT = 0.05;
    const a = rand(0, TAU), sx = e.x + e.shadowOff[0], sy = e.y + e.shadowOff[1];
    FX.add({ kind: 'smoke', spr: SPR.steam, x: sx + Math.cos(a) * 14, y: sy + Math.sin(a) * 10, vx: Math.cos(a) * 70, vy: Math.sin(a) * 50, drag: 1.5, size: 4, grow: 16, life: 0.6, alpha: 0.22, layer: 'low' });
  }
}

function aceRetreat(e) {
  const G = Game, A = G.ace;
  if (e.state === 'retreat') return;
  A.hp = A.max * 0.5;
  e.state = 'retreat'; e.st = 0; e.invuln = true; e.strafeT = 0; e.burst = 0; e.vy = Math.min(e.vy, -40);
  // he's out of ammunition: nothing of his stays in the air
  for (const b of G.eBullets) if (b.missile) explosion(b.x, b.y, 12);
  G.eBullets.length = 0;
  G.objectiveHit('ace');
  G.reward(e.x, e.y, 5000, 600);
  G.say('ace', "Not bad, Kestrel! You fly that Shrike like you were born in it. They sent me up half loaded, and I'm dry. Next time I'll bring enough to see this through.", 'brief');
  const done = () => {
    if (G.state !== 'play') return;
    if (G.briefActive() || !e.dead) G.later(0.3, done); else G.onBossKilled();
  };
  G.later(3, done);
}

function aceDraw(ctx, e) {
  const s = SPR.ace, vtol = e.duel && e.state !== 'retreat';
  ctx.globalCompositeOperation = 'lighter';
  if (!vtol) {
    // afterburner
    const tx = e.x - dirX(e.rot) * 34, ty = e.y - dirY(e.rot) * 34, f = rand(0.85, 1.2);
    ctx.drawImage(SPR.glowO.img, tx - 11 * f, ty - 11 * f, 22 * f, 22 * f);
    ctx.drawImage(SPR.glowY.img, tx - 5, ty - 5, 10, 10);
  } else {
    // lift nozzles under the wing roots, and the tail nozzle turned down
    const c = Math.cos(e.rot), sn = Math.sin(e.rot), f = rand(0.8, 1.15);
    for (const k of [-1, 1]) {
      const nx = e.x + c * 13 * k, ny = e.y + sn * 13 * k;
      ctx.drawImage(SPR.glowO.img, nx - 10 * f, ny - 10 * f, 20 * f, 20 * f);
    }
    const tx = e.x - dirX(e.rot) * 26, ty = e.y - dirY(e.rot) * 26;
    ctx.drawImage(SPR.glowY.img, tx - 7 * f, ty - 7 * f, 14 * f, 14 * f);
  }
  ctx.globalCompositeOperation = 'source-over';
  const sx = 1 - Math.abs(e.bank || 0) * 0.3;
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.75, sx, 'white');
}

// HUD marker for a tracked pass: a blinking chevron where he'll come in,
// his name, a countdown, and his track dotted across the screen.
function drawAceWarn(ctx, w) {
  const G = Game, P = w.P;
  const f = bezPath(P.P0, P.P1, P.P2, P.dur);
  const top = 24, bot = LH - 20, fade = clamp(w.t / 0.25, 0, 1);
  let entry = null, dir = 0, prev = f(0);
  ctx.fillStyle = PC.redHi;
  for (let i = 1; i <= 90; i++) {
    const q = f(P.dur * i / 90), px = q[0] * PX, py = q[1] * PX;
    const inside = px >= 1 && px < LW - 1 && py >= top && py < bot;
    if (inside && !entry) { entry = [px, py]; dir = headingOf(q[0] - prev[0], q[1] - prev[1]); }
    if (inside && i % 2 === 0) { ctx.globalAlpha = 0.85 * fade; ctx.fillRect(Math.round(px), Math.round(py), 2, 2); }
    prev = q;
  }
  ctx.globalAlpha = 1;
  if (!entry) return;
  const ex = clamp(entry[0], 7, LW - 8), ey = clamp(entry[1], top + 6, bot - 7);
  const on = Math.floor(G.t * (w.quick ? 16 : 8)) % 2 === 0, col = on ? PC.redHi : PC.yellow;
  // edge glow
  ctx.fillStyle = col;
  if (ex < 12) ctx.fillRect(0, ey - 12, 2, 24);
  else if (ex > LW - 13) ctx.fillRect(LW - 2, ey - 12, 2, 24);
  else if (ey > bot - 12) ctx.fillRect(ex - 12, bot - 2, 24, 2);
  else ctx.fillRect(ex - 12, top, 24, 2);
  // chevron pointing along his track
  const dx = dirX(dir), dy = dirY(dir);
  ctx.beginPath();
  ctx.moveTo(ex + dx * 8, ey + dy * 8);
  ctx.lineTo(ex - dx * 5 - dy * 7, ey - dy * 5 + dx * 7);
  ctx.lineTo(ex - dx * 1, ey - dy * 1);
  ctx.lineTo(ex - dx * 5 + dy * 7, ey - dy * 5 - dx * 7);
  ctx.closePath(); ctx.fill();
  // label and countdown, pushed in from the edge
  let lx = ex, ly = ey - 3, align = 'center';
  if (ex < 40) { lx = ex + 10; align = 'left'; }
  else if (ex > LW - 40) { lx = ex - 10; align = 'right'; }
  else ly = ey > LH / 2 ? ey - 16 : ey + 9;
  Font.draw(ctx, 'GYRFALCON', lx, ly, col, { align });
  const bw = Font.width('GYRFALCON'), bx = align === 'left' ? lx : align === 'right' ? lx - bw : lx - bw / 2;
  ctx.fillStyle = '#383a35'; ctx.fillRect(Math.round(bx), ly + 8, bw, 2);
  ctx.fillStyle = PC.redHi; ctx.fillRect(Math.round(bx), ly + 8, Math.round(bw * clamp(1 - w.t / w.dur, 0, 1)), 2);
}

// ---------------------------------------------------------------------------
// Mission hooks (see missions.js)
// ---------------------------------------------------------------------------
function crucibleUpdate(G, dt) {
  const w = G.aceWarn;
  if (!w) return;
  w.t += dt;
  if (w.t >= w.dur) {
    G.aceWarn = null;
    if (G.state === 'play' && !G.flags.bossAt) launchAce(w.P, false, w.opts);
  }
}

// debugJump past the first pass: skip straight to a tracked ace
function crucibleJumped(G, d) {
  const A = G.ace;
  if (d > CZ.PASS) aceTheme(G);
  if (d > CZ.PASS && A) {
    A.passes = Math.max(A.passes, 1);
    A.tracked = true;
    revealAce(G);
  }
}

function crucibleStartBoss(G) {
  G.targetScroll = BOSS_SCROLL;
  G.aceWarn = null;
  revealAce(G);
  G.showBanner('WARNING', 'Gyrfalcon is coming in', 3, PC.redHi);
  G.say('ace', "Enough passes, Kestrel. You've burned my city. Now let's see you fight me face to face.", 'brief');
  G.say('tinker', "Lead, his nozzles are swivelling down. He's gone VTOL! He'll hover and slug it out with you. Keep moving!", 'brief');
  // he drops in during Tinker's line
  const wait = () => {
    if (G.state !== 'play') return;
    const r = G.radio.cur;
    if ((r && r.who === 'tinker') || !G.briefActive()) spawnAceDuel(G); else G.later(0.2, wait);
  };
  G.later(1.0, wait);
}

function aceBar(G) {
  const e = G.ace && G.ace.duel;
  if (e && !e.dead && e.state !== 'retreat') return ['GYRFALCON  VTOL', G.ace.hp / G.ace.max];
  return null;
}
