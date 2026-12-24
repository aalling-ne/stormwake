'use strict';
// ---------------------------------------------------------------------------
// Operation Iron Tide (Act III, mission 17, long haul): the Directorate's last
// offensive rolls south across the Orlen plain toward Halden. Armor columns
// on every road, rocket artillery in the fields, and behind them the
// Behemoth: a land battleship on four tracks, the size of a city block.
//
// The Behemoth rolls down into view, and once its fight begins it never
// stops advancing: the screen backs away ahead of it, and every track you
// wreck slows it (all four, and it's stuck). Two triple main turrets mark
// where their shells will land; four secondaries fire aimed pairs and flak;
// a missile battery on the stern ripples seekers. Its hull is armored until
// both main turrets and the battery are gone. Two railguns on its bows can't
// be destroyed: each holds an orange aiming beam on you, slower than you can
// strafe, and before it fires the beam slows to a stop and turns red. At 40%
// it eases off, and one railgun shoots Tinker down (scripted: she ejects).
// ---------------------------------------------------------------------------

const IT = {
  RIVER1: 5400, RIVER2: 15200,
  TIDE0: 6400, TIDE1: 12400,
  GRENZ0: 13000, GRENZ1: 16800,
  BOSS: 19600, GEN_END: 24000,
};
const IT_STOPS = [[-1e9, [96, 92, 66]], [IT.TIDE0, [90, 86, 62]], [IT.GRENZ0, [86, 84, 64]], [IT.GRENZ1 + 400, [92, 86, 64]], [1e9, [92, 86, 64]]];

// tanks deployed in the open, nose south: [x, d, kinds], three abreast
const IT_HERDS = [
  [220, 2600, ['tank', 'tank', 'tank']], [250, 4400, ['tank', 'htank', 'tank']],
  [200, IT.TIDE0 + 500, ['htank', 'tank', 'htank', 'tank']], [240, IT.TIDE0 + 2700, ['htank', 'tank', 'tank', 'htank']], [220, IT.TIDE0 + 4700, ['tank', 'htank', 'tank', 'tank']],
  [200, IT.GRENZ1 + 400, ['htank', 'htank', 'tank', 'tank']],
];
const ARTY = { tag: 'arty' };
const IT_GUNS = [
  // the Orlen plain
  ['aa', 130, 1950], ['aa', 360, 2000], ['flak', 90, 2150], ['sam', 380, 2400], ['ripsaw', 160, 2800, ARTY],
  ['aa', 330, 3200], ['flak', 120, 3600], ['hailstorm', 360, 4000, ARTY], ['sam', 80, 4300], ['aa', 380, 4700],
  // the Tarn crossing
  ['flak', 80, IT.RIVER1 + 600], ['aa', 380, IT.RIVER1 + 640], ['ripsaw', 150, IT.RIVER1 + 800, ARTY],
  // the tide
  ['hailstorm', 110, IT.TIDE0 + 800, ARTY], ['flak', 370, IT.TIDE0 + 900], ['sam', 60, IT.TIDE0 + 1150],
  ['ripsaw', 150, IT.TIDE0 + 1900, ARTY], ['ripsaw', 330, IT.TIDE0 + 2050, ARTY], ['aa', 90, IT.TIDE0 + 2300], ['ftower', 370, IT.TIDE0 + 2500],
  ['hailstorm', 130, IT.TIDE0 + 3500, ARTY], ['flak', 370, IT.TIDE0 + 3700], ['sam', 80, IT.TIDE0 + 3950], ['ripsaw', 330, IT.TIDE0 + 4300, ARTY], ['aa', 110, IT.TIDE0 + 4500],
  ['hailstorm', 340, IT.TIDE0 + 5400, ARTY], ['flak', 90, IT.TIDE0 + 5600],
  // in the Behemoth's wake
  ['ripsaw', 380, IT.GRENZ1 + 1250, ARTY], ['flak', 80, IT.GRENZ1 + 1300], ['sam', 400, IT.GRENZ1 + 1500], ['hailstorm', 120, IT.GRENZ1 + 1800, ARTY],
];
// the garrison of Grenz stands in yards and squares cleared for it
const IT_GARRISON = [
  ['aa', 90, IT.GRENZ0 + 900], ['flak', 380, IT.GRENZ0 + 1100], ['sam', 120, IT.GRENZ0 + 1400], ['ripsaw', 360, IT.GRENZ0 + 1700, ARTY],
  ['hailstorm', 370, IT.GRENZ0 + 2300, ARTY], ['flak', 110, IT.GRENZ0 + 2600],
];
const IT_TOWER = [160, IT.GRENZ0 + 3300];

function generateIronTide(seed) {
  const R = makeRng(seed ^ 0x170e71de), m = { seed, stops: IT_STOPS, shadeGround: shadeIronTide, paint: paintIronTide, end: IT.GEN_END };
  const p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;
  m.roadX = d => 470 + 26 * Math.sin(d * 0.0009 + p1) + 6 * Math.sin(d * 0.0031 + 1.1);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = IT.GEN_END;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1, half: 11 }];
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 16 + r;
  const roadA = d => Math.atan2(m.roadDX(d), 1);
  // the Tarn winds between willows; in Grenz the Orl runs between stone quays
  const wob = x => 9 * Math.sin(x * 0.012 + p2) + 5 * Math.sin(x * 0.037 + p3);
  m.riverS = x => IT.RIVER1 - 46 + wob(x); m.riverN = x => IT.RIVER1 + 46 + wob(x + 40) * 0.9;
  const bank = (x, d) => Math.min(Math.max(m.riverS(x) - d, d - m.riverN(x)), Math.abs(d - IT.RIVER2) - 36);
  m.onWater = (x, d) => bank(x, d) < 2;
  m.reserve = (x, d, r) => d > IT.BOSS + 100 && Math.abs(x - 300) < 200 + r;

  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;
  prop('roadbridge', 118, 0, m.roadX(IT.RIVER1), IT.RIVER1 + (m.riverS(m.roadX(IT.RIVER1)) + m.riverN(m.roadX(IT.RIVER1))) / 2 - IT.RIVER1); prop('roadbridge', 84, 0, m.roadX(IT.RIVER2), IT.RIVER2);

  // the old outpost lines the tide has rolled over
  const zig = (d0, ph) => { const pts = []; for (let x = -50, i = 0; x <= 650; x += 42, i++) pts.push([x, d0 + (i % 2 ? 12 : -12) + 6 * Math.sin(x * 0.03 + ph)]); return pts; };
  m.trenches = [{ pts: zig(IT.TIDE0 - 70, p2), ours: true }, { pts: zig(IT.TIDE0 + 3300, p3), ours: true }];
  m.wire = m.trenches.map(t => t.pts.map(([x, d]) => [x, d + 42]));

  // ---- the tanks in the open, and everything their tracks have crossed ----
  m.herds = []; m.ruts = [];
  const rut = (x, a, b, k) => m.ruts.push({ x, d0: a, d1: b, a: R.range(2, 16), p: R() * TAU, k });
  for (const [cx, cd, kinds] of IT_HERDS) kinds.forEach((k, i) => {
    const x = cx + (i % 3 - 1) * 60 + R.range(-10, 10), d = cd + Math.floor(i / 3) * 60 + R.range(-8, 8), u = { a: R.range(1, 6), p: R() * TAU };
    m.herds.push([k, x, d]); T.solid(x, d, 24);
    m.ruts.push(Object.assign(u, { x: x - u.a * Math.sin(d / 170 + u.p) - u.a * 0.3 * Math.sin(d / 61 + u.p * 2), d0: d, d1: d + R.range(320, 560), k: 1 }));
  });
  for (let i = 0; i < 44; i++) { const d = R.range(IT.TIDE0 - 200, IT.TIDE1 - 100); rut(R.range(20, 420), d, d + R.range(240, 760), R.range(0.45, 0.95)); }
  for (let i = 0; i < 9; i++) { const d = R.range(IT.TIDE0, IT.TIDE1 - 300); rut(R.range(530, 590), d, d + R.range(240, 700), 0.7); }
  for (let i = 0; i < 16; i++) { const d = R.range(IT.GRENZ1 + 100, IT.BOSS + 400); rut(R.range(20, 420), d, d + R.range(240, 700), R.range(0.4, 0.8)); }
  const inTrench = (x, d, r) => m.trenches.some(t => Math.abs(d - t.pts[0][1]) < 60 && distToPolyline(x, d, t.pts) < 11 + r);
  m.digs = trenchGaps(m.trenches, (x, d) => Math.abs(x - m.roadX(d)) < 27 || m.ruts.some(u => d > u.d0 && d < u.d1 && u.k > 0.8 && Math.abs(x - u.x) < 24));

  // ---- Grenz: cobbled streets, a square with its church, the garrison's yards ----
  const G0 = IT.GRENZ0, G1 = IT.GRENZ1, CH = G0 + 1300;
  m.reserved = () => false;
  T.solid(...IT_TOWER, 60); patch('concrete', IT_TOWER[0] - 62, IT_TOWER[0] + 62, IT_TOWER[1] - 60, IT_TOWER[1] + 60, { c: 5, n: 2, seed: 3 }); link('dirt', 12, IT_TOWER[0], IT_TOWER[1] - 40, m.roadX(IT_TOWER[1] - 40), IT_TOWER[1] - 40);
  m.guns = gunPads(m, T, R, IT_GARRISON, { mat: 'earth', jitter: 14, clear: (x, d, r) => bank(x, d) > 40 + r && Math.abs(x - m.roadX(d)) > 34 + r });
  const town = (x, d, r) => bank(x, d) < 30 + r || m.guns.some(g => dist2(g[1], g[2], x, d) < (r + 24) ** 2);
  const west = d => m.roadX(d) - 22, streets = [[G0 + 60, G0 + 790], [G0 + 2640, G0 + 3240]];
  for (const [a, b] of streets) terraceStreets(m, R, T, { d0: a, d1: b, xa: () => 6, xb: west, join: 'b', more: town });
  const fits = (x, d, r) => x > -14 && x < W + 14 && !town(x, d, r - 6);
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: G0 + 40, v1: IT.RIVER2 - 74, sides: [1], fits, big: 0.4 });
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: G0 + 850, v1: IT.RIVER2 - 74, sides: [-1], fits, big: 0.3, church: { s: -1, v: CH, k: 0 } });
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: IT.RIVER2 + 74, v1: G1 - 30, sides: [1], fits, big: 0.4 });
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: IT.RIVER2 + 74, v1: G0 + 2600, sides: [-1], fits, big: 0.3 });
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: G0 + 3380, v1: G1 - 30, sides: [-1], fits, big: 0.2 });
  // the quays: warehouses and moored barges
  for (const [k, vs, a, x, d, w, l] of [['goodsshed', 6, 1, 90, -82, 18, 54], ['goodsshed', 6, 1, 236, -82, 18, 54], ['crane', 1, 0, 166, -62, 11, 11], ['goodsshed', 6, 1, 130, 84, 18, 54], ['coalheap', 9, 0, 252, 78, 26, 20]]) T.build(k, R.int(0, vs - 1), a * Math.PI / 2, x, IT.RIVER2 + d, w, l, 0, (px, pd, r) => m.guns.some(g => dist2(g[1], g[2], px, pd) < (r + 22) ** 2));
  for (const [x, dd] of [[60, -22], [210, 22], [330, -22]]) prop('barge', R.int(0, 5), Math.PI / 2, x, IT.RIVER2 + dd);

  // ---- the plain: long fields between shelterbelts; torn to pieces where the tide went through ----
  const HAM = [1560, 2140], torn = ['rough', 'stubble', 'pasture', 'rough', 'hay', 'stubble'];
  const war = v => (v > IT.TIDE0 - 120 && v < IT.TIDE1 + 120) || v > G1, type = (v, col) => (war(v) ? torn[Math.abs(v * 7 + col * 3 | 0) % 6] : 0);
  const belts = [880, 2900, 4180, 5860, 17420], S0 = [[-100, IT.RIVER1 - 78], [IT.RIVER1 + 78, G0 - 30], [G1 + 30, IT.GEN_END]], runs = [];
  for (const [a, b] of S0) { let q = a; for (const t of belts) if (t > a && t < b) { runs.push([q, t - 15]); q = t + 15; } runs.push([q, b]); }
  m.grids = [];
  for (const [a, b] of runs) {
    const gaps = HAM[0] > a && HAM[1] < b ? [HAM] : null;
    for (const s of [-1, 1]) m.grids.push(parcelGrid(R, { x: m.roadX, s, d0: a, d1: b, n: s < 0 ? 3 : 1, gaps, type, long: [180, 300], wide: [120, 170] }));
  }
  for (const [a, b] of [[G0 + 850, IT.RIVER2 - 110], [IT.RIVER2 + 150, G0 + 2620], [G0 + 3400, G1 - 20]]) m.grids.push(parcelGrid(R, { x: m.roadX, s: -1, d0: a, d1: b, u0: 136, n: 2, long: [150, 220] }));
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: HAM[0], v1: HAM[1], fits: (x, d, r) => isFree(x, d, r - 6), big: 0.1 });
  m.reserved = (x, d, r) => bank(x, d) < 14 + r || inTrench(x, d, r) || m.reserve(x, d, r) || !isFree(x, d, r + 2);
  // farms; the ones in its way are gutted
  let last = -1e9;
  for (const G of m.grids) if (G.s < 0 && G.u0 < 100) for (const p of G.cols[0].ps) {
    const vc = (p.v0 + p.v1) / 2; if (p.type === 'village' || p.v1 - p.v0 < 124 || vc - last < 620 || vc > IT.BOSS - 300 || !isFree(m.roadX(vc) - 84, vc, 62) || inTrench(m.roadX(vc) - 84, vc, 80)) continue; last = vc;
    if (!war(vc)) { landFarm(m, R, T, G, p, roadA); continue; }
    p.type = 'farm'; const X = m.roadX(vc) - 84; patch('burnt', X - 46, X + 46, vc - 48, vc + 48, { c: 16, n: 22 });
    prop('ruin', R.int(0, 9), 0, X - 20, vc + 14, 30); prop('ruin', R.int(0, 9), Math.PI / 2, X + 22, vc + 30, 22); prop('ruin', R.int(0, 9), Math.PI / 2, X + 8, vc - 34, 26); link('dirt', 10, m.roadX(vc - 6), vc - 6, X + 14, vc - 6);
  }

  // ---- wrecks and shell holes ----
  for (let i = 0; i < 26; i++) { const x = R.range(24, 576), d = i < 18 ? R.range(IT.TIDE0 - 60, IT.TIDE1) : R.range(G1 + 100, IT.BOSS + 300); if (!m.onRoad(x, d, 20) && !m.reserved(x, d, 22) && !T.onLink(x, d, 20)) prop('wreck', R.int(0, 11), R() * TAU, x, d, 20); }
  m.craters = [];
  const crater = (x, d, r) => { if (!m.onRoad(x, d, r) && !m.reserved(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.6)) m.craters.push({ x, d, r, wet: R.chance(0.25) }); };
  for (let i = 0; i < 120; i++) crater(R.range(-10, 610), R.range(IT.TIDE0 - 160, IT.TIDE1), R.range(5, 16));
  for (let i = 0; i < 95; i++) crater(R.range(-10, 610), R.range(G1, IT.BOSS + 700), R.range(5, 16));

  const blocked = (x, d, r) => m.onRoad(x, d, r + 1) || bank(x, d) < 10 + r || inTrench(x, d, r) || !isFree(x, d, r) || T.onLink(x, d, r);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 1) || T.onLink(x, d, r), road: (x, d) => m.roadX(d) });
  dressParcels(m, R, m.grids, blocked);
  // half the trees in the way of the tanks are down
  const crushed = p => m.ruts.some(u => p.d > u.d0 - 6 && p.d < u.d1 + 6 && Math.abs(p.x - u.x) < 15 + (p.r || 4)) || (p.d > G1 + 280 && Math.abs(p.x - 300) < 132) || (war(p.d) && R.chance(0.42));
  m.props = m.props.filter(p => !(TREE_KINDS[p.k] || p.k === 'bush' || p.k === 'cow' || p.k === 'bale') || !crushed(p));
  for (const b of belts) for (const row of [-6, 7]) for (let x = -12; x < W + 14; x += 15) { const X = x + R.range(-2, 2) + row, D = b + row; if (!blocked(X, D, 5) && Noise.at(x / 20, b) > 0.3 && !(b > G1 && (R.chance(0.4) || Math.abs(X - 300) < 136))) m.props.push({ k: 'poplar', r: R.range(5.6, 7.2), v: R.int(0, 3), m: R.pick(['leaf', 'leafB', 'leafC']), x: X, d: D }); }
  for (let i = 0; i < 70; i++) { const x = R.range(0, W), d = R.chance(0.6) ? R.range(IT.TIDE0 - 60, IT.TIDE1) : R.range(G1, IT.BOSS + 600); if (!blocked(x, d, 5)) prop('stump', R.int(0, 11), 0, x, d); }
  for (let x = -14; x < W + 14; x += 10) for (const [e, s] of [[m.riverS(x), -1], [m.riverN(x), 1]]) {
    if (Math.abs(x - m.roadX(e)) < 46 || Noise.at(x / 4 + s * 50 + m.ox, 44) < 0.45) continue;
    const r = R.range(6, 10), d = e + s * R.range(15, 26); if (isFree(x, d, r)) landTree(m, R, x, d, r, 0);
  }
  for (let d = 200; d < IT.TIDE0 - 300; d += 28) for (const s of [-1, 1]) { const x = m.roadX(d) + s * 22, e = d + R.range(-3, 3); if (Noise.at(d / 9, 5) > 0.5 && !blocked(x, e, 3) && !T.onLane(x, e, 6)) m.props.push({ k: 'poplar', r: R.range(5.4, 7), v: R.int(0, 3), m: 'leafC', x, d: e }); }
  m.props.sort((q, w2) => q.d - w2.d);
  return m;
}

function* shadeIronTide(c) {
  const { m, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint, set } = P;
  const S = Array.from(X, x => m.riverS(x)), N = Array.from(X, x => m.riverN(x));
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d), wet = Math.abs(d - IT.RIVER1) < 110, quay = Math.abs(d - IT.RIVER2) < 60;
    const war = Math.max(smooth(IT.TIDE0 - 300, IT.TIDE0 + 200, d) * (1 - smooth(IT.TIDE1 - 200, IT.TIDE1 + 200, d)), smooth(IT.GRENZ1 + 60, IT.GRENZ1 + 400, d)) * 0.62, town = smooth(IT.GRENZ0 - 30, IT.GRENZ0 + 10, d) * (1 - smooth(IT.GRENZ1 - 10, IT.GRENZ1 + 30, d));
    const track = smooth(IT.GRENZ1 + 260, IT.GRENZ1 + 420, d) * (1 - smooth(IT.BOSS + 1200, IT.BOSS + 1320, d));
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      if (wet && P.river(o, Math.max(S[i] - d, d - N[i]) + (n - 0.5) * 5, x, d - (S[i] + N[i]) / 2, x, d, n, gr)) continue;
      if (quay && canalAcross(P, o, d - IT.RIVER2, 36, x, d, n, gr)) continue;
      if (!P.fields(o, rows, x, d, n, gr)) { if (town > 0.02) worksGround(P, o, x, d, n, gr, town * 0.9); else heathGround(P, m, o, x, d, n, gr, 0); }
      if (war > 0) battleGround(P, m, o, x, d, n, gr, war, war * 0.5);
      // the ground the Behemoth has been over: two trenches of pressed earth, spoil thrown up beside them
      if (track > 0) {
        const u = Math.abs(x - 300), v = u - 112, a = Math.abs(v) + (n - 0.5) * 3, z = (gr - 0.5) * 18 + (n - 0.5) * 22; if (gr > track + 0.05) continue;
        if (a < 13) { const b = ((d % 10) + 10) % 10, q = b < 3 ? -20 : b < 5 ? 12 : 0, sh = (x < 300 ? v > 8 : v < -8) ? 0.66 : 1; set(o, [(84 + z + q) * sh, (69 + z + q) * sh, (48 + z + q) * sh]); }
        else if (a < 19) { const h = (x > 300) === (v > 0) ? -14 : 20; set(o, [126 + z + h, 108 + z + h, 76 + z + h]); }
        else if (u < 100) tint(o, 112 + z, 98 + z, 66 + z, 0.55);
      }
    }
  }
  landRuts(c, P, m.ruts);
  yield;
  landPatches(c, P);
  yield;
  landRoads(c, X);
  landCraters(c, P);
  yield;
  landTrenches(c, P, m.digs);
}

function paintIronTide(g, c) {
  const { m, d0, d1 } = c;
  roadDashes(g, c, m.roadX, m.road0, m.road1, d => Math.abs(d - IT.RIVER1) < 66 || Math.abs(d - IT.RIVER2) < 50 || (d > IT.TIDE0 && d < IT.TIDE1 && Math.sin(d) > 0.2));
  for (const w of m.wire) drawWire(g, c, w, (x, d) => Math.abs(x - m.roadX(d)) < 27 || m.ruts.some(u => d > u.d0 && d < u.d1 && u.k > 0.7 && Math.abs(x - u.x) < 18));
  return g2 => Kit.paint(g2, m.props, d0, d1, 160);
}

// ---------------------------------------------------------------------------
function placeIronTide(m, seed) {
  const R = makeRng(seed ^ 0x17ad1de5);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  // a column on the road, heading south at you
  const column = (d0, kinds, speed = 18) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6, tag: ['tank', 'htank'].includes(k) ? 'armor' : null }));
  for (const [k, x, d] of m.herds) { add(k, x, d, { rot: Math.PI, tag: 'armor' }); reserve(x, d, 20); }
  add('flakturm', ...IT_TOWER, { fast: 0.7 }); reserve(...IT_TOWER, 50);
  for (const [k, x, d, opts] of m.guns) { add(k, x, d, opts); reserve(x, d, 20); m.clearSoft(x, d, 20); }
  for (const [k, x, d, opts] of IT_GUNS) digIn(k, x, d + R.range(-14, 14), opts || {});

  // --- the Orlen plain
  column(2050, ['tank', 'truck', 'tank', 'truck', 'tank']);
  column(3300, ['htank', 'tank', 'truck', 'tank', 'htank']);
  // --- the iron tide
  column(IT.TIDE0 + 100, ['htank', 'htank', 'scarrier', 'tank', 'htank', 'tank']);
  column(IT.TIDE0 + 1500, ['tank', 'htank', 'truck', 'htank', 'tank']);
  column(IT.TIDE0 + 3200, ['htank', 'truck', 'htank', 'tank', 'htank']);
  column(IT.TIDE0 + 5100, ['htank', 'tank', 'truck', 'htank', 'tank']);
  // --- Grenz: the town and its garrison
  column(IT.GRENZ0 + 1200, ['tank', 'htank', 'scarrier', 'htank']);
  column(IT.GRENZ0 + 2500, ['htank', 'tank', 'truck', 'htank']);
  // --- in the Behemoth's wake
  column(IT.GRENZ1 + 1400, ['htank', 'truck', 'htank', 'truck']);

  // --- the Behemoth (it creeps in from above when the fight starts)
  const hull = add('behemoth', 300, IT.BOSS + 1000, { tag: 'boss', deck: true, vstate: 'idle', ph2: false, ringT: 3, fanT: 2, trackT: 0, rate: 1, lullT: 0, rut: 0 });
  const part = (kind, ox, oy, o = {}) => add(kind, 300 + ox, IT.BOSS + 1000 - oy, Object.assign({ deck: true, hull, ox, oy, trot: Math.PI, fireT: rand(1.5, 3.5) }, o));
  hull.mains = [part('bmain', 0, 96), part('bmain', 0, -70)];
  hull.secs = [part('bsec', -64, 34), part('bsec', 64, 34), part('bsec', -64, -118), part('bsec', 64, -118)];
  hull.battery = part('bmsl', 0, -140);
  hull.tracks = [[-114, -88], [114, -88], [-114, 84], [114, 84]].map(([ox, oy]) => part('btrack', ox, oy, { tag: 'tracks' }));
  // the railguns: mounted on the bows, not targets (nothing can knock them out)
  hull.rails = [-1, 1].map((s, i) => ({ ox: s * 60, oy: 120, ang: Math.PI, st: 'track', t: 2.6 + i * 2.2, lt: 0, ldur: BRAIL.LOCK, x: 0, y: 0, target: null }));
  const out = finish();
  // the hull goes last, so rounds find its turrets before its deck
  out.splice(out.indexOf(hull), 1); out.push(hull);
  return out;
}

// ---------------------------------------------------------------------------
function ironTideScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is the Directorate's last throw. Everything they have left is rolling south across the Orlen plain for Halden.");
  brief(260, 'holm', "My lads are dug in at Halden, Kestrel, and we can hear their engines from here. Thin them out before they reach us.");
  wave(1250, { type: 'cross', left: true, n: 6 });
  wave(1500, { type: 'sabre', xs: [180, 420] });
  wave(1800, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  wave(2100, { type: 'lancer', xs: [160, 300, 440] });
  wave(2450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  chat(2600, 'enemy', 'Armored Group Orlen to all columns: enemy aircraft over the plain. Keep moving. Halden by nightfall.');
  wave(2800, { type: 'uturn', left: false, n: 6 });
  wave(3150, { type: 'vulture', xs: [300] });
  wave(3500, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(3850, { type: 'sabre', xs: [150, 300, 450] });
  wave(4200, { type: 'cross', left: false, n: 6 });

  brief(4650, 'control', "That's the Tarn ahead, Kestrel. Beyond it the main body of their armor. Our people are calling it the iron tide.");
  S.push({ d: 4700, fn: itPetrel });
  wave(5450, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(5750, { type: 'sabre', xs: [200, 400], missile: true });
  wave(6100, { type: 'vulture', xs: [170, 430] });
  wave(6500, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  chat(6700, 'tinker', "Lead, there's armor as far as I can see. Pick your shots. We won't get all of it.");
  wave(6900, { type: 'lancer', xs: [160, 440] });
  wave(7300, { type: 'uturn', left: true, n: 6 });
  wave(7700, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(8050, { type: 'sabre', xs: [160, 440] });
  wave(8400, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  wave(8750, { type: 'vulture', xs: [300] });
  wave(9100, { type: 'cross', left: true, n: 6 });
  wave(9500, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(9850, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(10200, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(10550, { type: 'lancer', xs: [160, 300, 440] });
  wave(10950, { type: 'uturn', left: false, n: 6 });
  wave(11350, { type: 'vulture', xs: [170, 430] });
  wave(11750, { type: 'sabre', xs: [200, 400] });

  brief(12450, 'holm', "Kestrel, Holm. Whatever you did out there, the columns hitting Halden are half what they were. My lads are holding.");
  wave(13300, { type: 'cross', left: true, n: 6 });
  wave(13650, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(14000, { type: 'sabre', xs: [160, 440], missile: true });
  wave(14350, { type: 'hover', xs: [180, 420], drop: 'repair' });
  chat(14500, 'enemy', 'Behemoth, this is Grenz. The enemy aircraft is coming your way. Grenz cannot hold.');
  wave(14700, { type: 'vulture', xs: [300] });
  wave(15100, { type: 'uturn', left: false, n: 6 });
  wave(15500, { type: 'lancer', xs: [160, 300, 440] });
  wave(15850, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  wave(16200, { type: 'sabre', xs: [150, 450] });

  brief(16700, 'tinker', "Lead... those aren't road ruts down there. Something wider than a house went through here. Something on tracks.");
  wave(17600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(17950, { type: 'cross', left: true, n: 6 });
  wave(18300, { type: 'vulture', xs: [170, 430] });
  wave(18650, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(19000, { type: 'sabre', xs: [200, 400] });
  S.push({ d: IT.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

// ---------------------------------------------------------------------------
// Petrel squadron: four of the Republic's old Gannets come up under you and
// make one strafing pass up the plain, with Pip, newly winged, flying fourth.
// Guns and a pair of rockets each on whatever's in their lane (their kills,
// not yours: no pay).
// ---------------------------------------------------------------------------
function itPetrel(G) {
  radioCue(G, [
    ['petrel', "Kestrel, Petrel Lead. Four Gannets coming up under you. We'll make one pass at the columns past the river. Mind your heads.", 'talk'],
    () => {
      const x0 = G.player.x < W / 2 ? 330 : 214;
      G.itPetrel = [[0, 0], [-56, 40], [56, 40], [112, 80]].map(([ox, oy], i) => flightJet({
        spr: 'gannet', x: x0 + ox, y: H + 70 + oy, lx: x0 + ox, v: 210, turn: 1.4, state: 'steer', i,
        gun: { rate: 0.08, dmg: 2.2, lane: 20, pair: 4 }, steer: itPetrelSteer,
      }));
      Sfx.flyby();
    },
    ['pipP', "Petrel Four, in hot! Morning, Kestrel!", 'talk'],
    ['petrel', "Four. Radio discipline.", 'talk'],
    ['tinker', "Was that Juno's cadet? Wings and all. Look at him go, Lead.", 'talk'],
  ]);
}
function itPetrelSteer(f, dt) {
  // a gentle weave up the plain, all together round their own lanes, and one
  // pair of rockets at the first thing in the lane
  flightFly(f, f.lx + Math.sin(f.t * 1.1) * 18, f.y - 220, dt);
  if (f.fired || f.y > H - 120) return;
  const G = Game;
  for (const o of G.ground) {
    if (!o.active || o.dead || o.sinking !== undefined || wingHold(o) || o.sy < f.y - 280 || o.sy > f.y - 90 || Math.abs(o.sx - f.x) > 34) continue;
    f.fired = true;
    const d = Math.hypot(o.sx - f.x, o.sy - f.y);
    flightRockets(f, o.sx, o.sy + G.scroll * d / 560, 2, () => { G.noPay = true; damageGround(o, 30); G.noPay = false; });
    return;
  }
}

const IRONTIDE_OBJECTIVES = [
  { id: 'armor', label: 'Break up the armored columns', bonus: 450, frac: 0.5 },
  { id: 'arty', label: 'Silence the rocket artillery', bonus: 400, frac: 0.6 },
  { id: 'tracks', label: "Wreck the Behemoth's tracks", bonus: 400, frac: 0.75 },
];
const IRONTIDE_ZONES = [
  [0, 'The Orlen plain'], [IT.RIVER1 - 300, 'The Tarn crossing'], [IT.TIDE0 - 200, 'The iron tide'],
  [IT.GRENZ0 - 200, 'Grenz'], [IT.GRENZ1 + 200, "The Behemoth's track"], [IT.BOSS - 200, 'The Behemoth'],
];

// ---------------------------------------------------------------------------
// The Behemoth
// ---------------------------------------------------------------------------
const BH = {
  ENTER: 48,          // px/s it rolls down into view while the screen holds
  ENGAGE_Y: 184,      // ...until its stern clears the top: the fight begins
  SPEED: 26,          // its advance from then on (the screen backs away)
  SLOW: [1, 0.72, 0.48, 0.24, 0],   // ...with 0-4 tracks wrecked
  HOLD: [200, 290],   // where it sits on screen: lower as the fight drags on
  TINKER: 0.4,        // at this much health left, a railgun takes Tinker
  LULL: 7,            // seconds it eases off around that
  EASED: 0.75,        // its other guns fire this much as often after that
};
// railguns: turn rate (rad/s; you can outrun it), lock (the beam slows to a
// stop and goes red), cooldown, damage, the round's half-width
const BRAIL = { TURN: 0.5, LOCK: 1.0, WING_LOCK: 1.5, CD: [3.6, 5.0], DMG: 26, HW: 8 };

Object.assign(GROUND_TYPES, {
  behemoth: { spr: null, hp: 1560, rect: [96, 150], score: 20000, credits: 3000, size: 100, update: updateBehemoth, onKill: behemothDown },
  bmain: { spr: null, hp: 400, r: 22, score: 2500, credits: 300, size: 40, update: updateBmain, draw: drawBpart },
  bsec: { spr: null, hp: 180, r: 14, score: 1200, credits: 150, size: 28, update: updateBsec, draw: drawBpart },
  bmsl: { spr: null, hp: 360, rect: [26, 18], score: 2500, credits: 300, size: 40, update: updateBmsl, draw: drawBpart },
  btrack: { spr: null, hp: 320, rect: [12, 54], score: 1500, credits: 200, size: 36, update: updateBtrack, onKill: btrackDown },
});
for (const k of ['behemoth', 'bmain', 'bsec', 'bmsl', 'btrack']) BOSS_PARTS.add(k);

// parts ride on the hull, and fire once its fight is on (not while it eases off)
function bFollow(o) {
  const h = o.hull;
  o.x = h.x + o.ox; o.d = h.d - o.oy; o.sx = o.x; o.sy = groundY(o.d);
  o.tx = o.sx; o.ty = o.sy;
  return h.vstate === 'fight' && Game.bossOn && h.lullT <= 0 && Game.player.alive && Game.state === 'play';
}

// the bar: hull, turrets and battery (the tracks are an objective of their own)
function behemothParts(o) { return [o, ...o.mains, ...o.secs, o.battery]; }
function behemothFrac(o) {
  const L = behemothParts(o);
  return L.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0) / L.reduce((s, q) => s + q.def.hp, 0);
}

function updateBehemoth(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 14)) explosion(o.sx + rand(-100, 100), o.sy + rand(-140, 140), rand(18, 34), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight') return false;
  const lost = o.tracks.filter(q => q.dead).length;
  let v;
  if (!G.bossOn) {
    // rolling down into view while the screen holds
    v = BH.ENTER;
  } else {
    // advancing on you: it grinds south and the screen backs away ahead of it,
    // holding it a little lower down the screen as the fight goes on
    v = BH.SPEED * BH.SLOW[lost];
    o.ft = (o.ft || 0) + dt;
    const holdY = lerp(BH.HOLD[0], BH.HOLD[1], clamp(o.ft / 90, 0, 1));
    if (G.state === 'play') G.targetScroll = clamp(-v + 0.7 * (holdY - o.sy), -70, 24);
  }
  o.d -= v * dt; o.sy = groundY(o.d);
  o.moving = v > 0;
  if (o.moving) {
    o.trackT -= dt;
    if (o.trackT <= 0) {
      o.trackT = 0.25;
      for (const s of [-1, 1]) FX.add({ kind: 'smoke', x: o.sx + s * 112 + rand(-10, 10), y: o.sy - 150, size: 7, grow: 20, life: 1.2, alpha: 0.35, ground: true, layer: 'ground' });
    }
    // it leaves its ruts behind it
    o.rut += v * dt;
    while (o.rut > 20) { o.rut -= 20; for (const s of [-1, 1]) Terrain.decal(o.x + s * 112, o.d + 150, 16, decalTreads); }
  }
  if (!G.bossOn) return false;
  updateRails(o, dt);
  if (!p.alive || G.state !== 'play') return false;
  if (o.lullT > 0) o.lullT -= dt;
  // at 40%: it eases off, and a railgun takes Tinker (it can't die before that)
  if (!G.flags.itRail && (behemothFrac(o) <= BH.TINKER || o.hp <= 1)) itRailTinker(G, o);
  if (o.deck && o.mains.every(q => q.dead) && o.battery.dead) {
    o.deck = false; Sfx.alarm();
    G.say('enemy', 'Behemoth, the main battery is lost! The citadel is exposed!', 'talk');
    G.later(1.2, () => G.say('varga', "Her armor's open, Kestrel! Hit the citadel!", 'tip'));
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) { o.ph2 = true; G.shake(12); G.say('enemy', 'Fire in the engine rooms! Keep firing, keep firing!', 'talk'); }
  if (!o.deck && o.lullT <= 0) {
    o.ringT -= dt;
    if (o.ringT <= 0) {
      o.ringT = (o.ph2 ? 2.7 : 3.4) / (G.diff * o.rate);
      const n = o.ph2 ? 20 : 16, a0 = rand(0, TAU);
      for (let k = 0; k < n; k++) eShot(o.sx, o.sy + 10, a0 + (k / n) * TAU, 140, SPR.bPink, 6, 5);
      Sfx.eshot();
    }
    o.fanT -= dt;
    if (o.fanT <= 0) {
      o.fanT = (o.ph2 ? 2.0 : 2.6) / (G.diff * o.rate);
      eFan(o.sx, o.sy + 40, aimFrom(o.sx, o.sy + 40), o.ph2 ? 9 : 7, 0.8, 200, SPR.bRed, 7);
      Sfx.eshot();
    }
  }
  if (!o.deck && chance(dt * 5)) smokePuff(o.sx + rand(-40, 40), o.sy + rand(-60, 60), rand(10, 14), { alpha: 0.45 });
  return false;
}

// triple main turrets: four marked shells around you
function updateBmain(o, dt) {
  const G = Game, p = G.player, h = o.hull;
  const live = bFollow(o);
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 0.9 * dt);
  if (!live) return false;
  o.fireT -= dt;
  if (o.fireT <= 0) {
    o.fireT = rand(3.4, 4.0) / (G.diff * h.rate); o.muzzle = 0.2;
    const spot = (dx, dy) => [clamp(p.x + dx, 40, W - 40), clamp(p.y + dy, 140, H - 60)];
    const spots = [spot(0, 0), spot(p.vx * 0.8, p.vy * 0.8), spot(rand(-130, -50), rand(-80, 60)), spot(rand(50, 130), rand(-80, 60))];
    spots.forEach(([x, y], i) => G.later(i * 0.12, () => { if (G.state === 'play') addMark(x, y, { r: 42, dur: 1.9 + i * 0.1, dmg: 20, src: [o.sx, o.d] }); }));
    G.shake(5); Sfx.cannon();
  }
  return false;
}
function updateBsec(o, dt) {
  const G = Game, p = G.player, h = o.hull;
  const live = bFollow(o);
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 1.8 * dt);
  if (!live) return false;
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aimFrom(o.sx, o.sy))) < 0.3) {
    o.k = (o.k || 0) + 1;
    o.fireT = rand(2.1, 2.6) / (G.diff * h.rate); o.muzzle = 0.1;
    const mx = o.sx + dirX(o.trot) * 16, my = o.sy + dirY(o.trot) * 16;
    if (o.k % 3 === 0) flakShell(mx, my, p.x, p.y, 260, 8);
    else for (const k of [-1, 1]) eShot(mx + Math.cos(o.trot) * 3 * k, my + Math.sin(o.trot) * 3 * k, o.trot, 230, SPR.bRed, 7, 5);
    Sfx.cannon();
  }
  return false;
}
function updateBmsl(o, dt) {
  const G = Game, h = o.hull;
  const live = bFollow(o);
  o.trot = Math.PI;
  if (!live) return false;
  o.fireT -= dt;
  if (o.fireT <= 0) {
    o.fireT = rand(6.0, 7.0) / (G.diff * h.rate) / ngpMslR(); o.muzzle = 0.2;
    const n = ngpMslN(5);   // (5, fanned across 1.68 rad; more in NG+, the same fan)
    for (let k = 0; k < n; k++) G.later(k * 0.18 * 5 / n, () => {
      if (o.dead || G.state !== 'play') return;
      launchMissile(o.sx + (k % 2 ? 9 : -9), o.sy + 6, Math.PI + (k / (n - 1) - 0.5) * 1.68);
    });
  }
  return false;
}
function updateBtrack(o, dt) { bFollow(o); return false; }
function btrackDown(o) {
  const G = Game, h = o.hull;
  o.dead = true;
  for (let k = 0; k < 3; k++) G.later(k * 0.15, () => explosion(o.sx + rand(-8, 8), o.sy + rand(-40, 40), rand(18, 26), { ground: true }));
  const n = h.tracks.filter(q => q.dead || q === o).length;
  if (n === 1) G.say(G.flags.itRail ? 'control' : 'tinker', G.flags.itRail ? "Track's off! She's slowing, Kestrel!" : "Track's off! She's slowing, Lead!", 'tip');
  if (n === 4) G.say('enemy', 'Behemoth is immobilised! All tracks are gone!', 'talk');
  return false;
}

// --- the railguns -----------------------------------------------------------
// Each holds its beam on you (or, once, on Tinker), turning slower than you
// can strafe. To fire, the beam slows to a stop over the lock and goes red.
function railMuzzle(r) { return [r.x + dirX(r.ang) * 24, r.y + dirY(r.ang) * 24]; }
function updateRails(o, dt) {
  const G = Game, p = G.player;
  G.hazards = [];   // (a locked beam: the line its round will take)
  for (const r of o.rails) {
    r.x = o.sx + r.ox; r.y = o.sy + r.oy;
    r.flash = Math.max(0, (r.flash || 0) - dt);
    const w = G.wing, onWing = r.target === 'wing' && w && w.state === 'form';
    if (r.target === 'wing' && !onWing) r.target = null;
    const tx = onWing ? w.x : p.x, ty = onWing ? w.y : p.y;
    const want = headingOf(tx - r.x, ty - r.y);
    let rate = onWing && r.st === 'track' ? 1.8 : BRAIL.TURN;
    if (r.st === 'lock') rate *= Math.max(0, 1 - r.lt / (r.ldur * 0.85));
    r.ang = turnToward(r.ang, want, rate * dt);
    if (!p.alive || G.state !== 'play') { r.st = 'track'; continue; }
    if (r.st === 'track') {
      r.t -= dt;
      if (r.t <= 0 && (onWing || o.lullT <= 0)) { r.st = 'lock'; r.lt = 0; r.ldur = onWing ? BRAIL.WING_LOCK : BRAIL.LOCK; Sfx.lock(1); }
    } else if (r.st === 'lock') {
      r.lt += dt;
      if (!onWing) { const [mx, my] = railMuzzle(r); G.hazards.push({ lane: true, x: mx, y: my, ang: r.ang, hw: BRAIL.HW + 6 }); }
      if (r.lt >= r.ldur) {
        railFire(o, r, onWing); r.st = 'track';
        // (after Tinker it waits out the lull, and then some, so the two don't fire together)
        r.t = onWing ? Math.max(0, o.lullT) + 2.2 : rand(BRAIL.CD[0], BRAIL.CD[1]) / G.diff;
      }
    }
  }
}
function railFire(o, r, onWing) {
  const G = Game, p = G.player;
  const [mx, my] = railMuzzle(r), dx = dirX(r.ang), dy = dirY(r.ang);
  let len = BEAM_FAR;
  if (onWing) {
    len = Math.hypot(G.wing.x - mx, G.wing.y - my);
    r.target = null;
    itTinkerHit(G);
  } else {
    // the round: anything on the line, out to the edge of the screen
    const t = (p.x - mx) * dx + (p.y - my) * dy;
    if (t > 0 && Math.abs((p.x - mx) * dy - (p.y - my) * dx) < BRAIL.HW + 6) damagePlayer(p, BRAIL.DMG);
  }
  (G.itStreaks || (G.itStreaks = [])).push({ x0: mx, y0: my, x1: mx + dx * len, y1: my + dy * len, t: 0 });
  r.flash = 0.2; G.shake(4); Sfx.rail();
}

// 40%: it eases off for a few seconds, and the railgun nearer Tinker swings
// its beam onto her. The hull can't be finished off until she's been hit.
function itRailTinker(G, o) {
  G.flags.itRail = true;
  o.lullT = BH.LULL; o.rate = BH.EASED;
  const w = G.wing;
  if (!w || w.state !== 'form') return;
  o.hpFloor = 1;
  const [r, other] = o.rails.slice().sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x));
  r.target = 'wing'; r.st = 'track'; r.t = 1.3;
  if (other.st === 'lock') other.st = 'track';
  other.t = Math.max(other.t, BH.LULL);
  G.later(0.5, () => { if (G.state === 'play' && w.state === 'form') G.say('tinker', "Lead, that beam just swung onto me! I can't shake it, I can't...", 'brief'); });
  // (if she's somehow not hit, the hull still can't hold out forever)
  G.later(6, () => { delete o.hpFloor; });
}

// Tinker's hit: her jet goes, she punches out
function itTinkerHit(G) {
  const w = G.wing, o = G.behemoth;
  if (o) delete o.hpFloor;
  if (!w || w.state !== 'form') return;
  explosion(w.x, w.y, 34); G.shake(10);
  w.state = 'shot'; w.st = 0; w.vx = (w.x < Game.player.x ? -1 : 1) * 70; w.vy = 50; w.hp = 0;
  Sfx.playerHit();
  G.showNotice('TINKER IS HIT', 'Her jet is going down', PC.redHi);
  G.say('tinker', "I'm hit, I'm hit! She won't answer the stick... I'm punching out!", 'brief');
  G.later(1.0, () => {
    // her chute drifts out to the side, clear of its tracks
    G.itChute = { x: clamp(w.x, 50, W - 50), y: clamp(w.y, 120, H - 160), vx: w.vx * 0.2, vy: -40, t: 0, fall: 0, ground: true, wind: (w.x < 300 ? -1 : 1) * 46 };
    G.say('varga', "Tinker's out, she's got a good chute! Kestrel, nobody can reach her while that thing is rolling. Kill it.", 'brief');
  });
}
function updateShotWing(G, dt) {
  const w = G.wing;
  if (!w || w.state !== 'shot') return;
  w.st += dt; w.vy += 120 * dt;
  w.x += w.vx * dt; w.y += w.vy * dt; w.bank = Math.sin(w.st * 9) * 0.9;
  if (chance(dt * 40)) smokePuff(w.x + rand(-5, 5), w.y + rand(-5, 5), rand(6, 10), { alpha: 0.6 });
  if (chance(dt * 20)) FX.add({ kind: 'glow', spr: SPR.glowO, x: w.x, y: w.y, size: rand(10, 16), life: 0.25, alpha: 0.9, layer: 'high' });
  if (w.st > 2.0 || w.y > H + 40) {
    explosion(w.x, w.y, 44, { ground: true });
    if (w.y > 0 && w.y < H) Terrain.decal(w.x, worldD(w.y), 22, decalCrater(16));
    w.state = 'gone';
  }
}

function behemothDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.moving = false;
  for (const q of [...o.mains, ...o.secs, o.battery, ...o.tracks]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0; G.marks = []; G.itStreaks = []; G.hazards = [];
  G.targetScroll = 0;
  G.say('enemy', 'Behemoth to Orlen... the magazines... ', 'talk');
  for (let k = 0; k < 18; k++) G.later(k * 0.14, () => explosion(o.sx + rand(-110, 110), o.sy + rand(-150, 150), rand(26, 48), { ground: true }));
  G.later(2.6, () => {
    explosion(o.sx, o.sy, 160, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 220, grow: 300, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.65; G.shake(26);
  });
  G.later(3.2, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 170, decalRubble(110, 150));
    for (const dy of [-90, 0, 90]) G.smokers.push({ x: o.x + rand(-30, 30), d: o.d + dy, t: 50, rate: 0.05, size: 18, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

// two strips of churned earth with the track plates pressed into them
function decalTreads(g, x, y) {
  g.fillStyle = 'rgba(36,30,22,0.42)'; g.fillRect(x - 13, y - 11, 26, 22);
  g.fillStyle = 'rgba(20,17,12,0.35)'; for (let k = -9; k < 11; k += 6) g.fillRect(x - 12, y + k, 24, 2);
}

// --- art ----------------------------------------------------------------------
function drawBehemothHull(g, wreck = false) {
  // bow down: the hull between two track assemblies
  for (const s of [-1, 1]) {
    g.beginPath(); g.roundRect(s * 112 - 15, -160, 30, 320, 8); fillStroke(g, '#1b1d1a', '#0e0f0d', 1.2);
    g.fillStyle = '#383a35'; for (let y = -156; y < 156; y += 9) g.fillRect(s * 112 - 13, y, 26, 4);
    g.beginPath(); g.roundRect(s * 112 - 18, -150, 8 * (s < 0 ? 1 : 1), 300, 3); g.fillStyle = '#2b2c26'; g.fill();
  }
  polyS(g, [[0, 168], [60, 150], [96, 110], [100, -140], [84, -160], [-84, -160], [-100, -140], [-96, 110], [-60, 150]]);
  fillStroke(g, linGrad(g, -100, 0, 100, 0, wreck ? ['#2b2c26', '#3d3e37', '#2b2c26'] : ['#2f3424', '#5d6440', '#2f3424']), '#0e0f0d', 1.6);
  g.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = -150; y < 150; y += 16) g.fillRect(-92, y, 184, 1.5);
  for (let x = -80; x <= 80; x += 40) g.fillRect(x, -156, 1.5, 300);
  // citadel and bridge
  g.beginPath(); g.roundRect(-34, -22, 68, 60, 6); fillStroke(g, linGrad(g, 0, -22, 0, 38, wreck ? ['#3d3e37', '#1b1d1a'] : ['#717068', '#3d3e37']), '#0e0f0d', 1.2);
  g.beginPath(); g.roundRect(-20, -6, 40, 28, 4); fillStroke(g, '#4f4e48', '#0e0f0d', 1);
  g.fillStyle = wreck ? '#5a2116' : '#2c444c'; g.fillRect(-16, 14, 32, 4);
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 22, -16, 7, 9, 0, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1); g.fillStyle = '#121310'; g.beginPath(); g.ellipse(s * 22, -16, 4, 5, 0, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-100, 60, 200, 4); g.fillRect(-6, 120, 12, 30);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.6)'; for (let i = 0; i < 16; i++) g.fillRect(-80 + (i * 37) % 160, -140 + (i * 53) % 280, 14, 10); }
}
function drawBmainSpr(g) {
  g.beginPath(); g.arc(0, 0, 22, 0, TAU); fillStroke(g, linGrad(g, -22, 0, 22, 0, ['#2f3424', '#6b7349', '#2f3424']), '#0e0f0d', 1.2);
  g.fillStyle = '#121310'; for (const x of [-9, -1.5, 6]) g.fillRect(x, -46, 3.5, 30);
  g.fillStyle = '#3d4230'; g.fillRect(-14, -18, 28, 8);
  g.fillStyle = EN_RED; g.fillRect(-4, 8, 8, 6);
}
function drawBsecSpr(g) {
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#2f3424', '#6b7349', '#2f3424']), '#0e0f0d', 1);
  g.fillStyle = '#121310'; g.fillRect(-4.5, -24, 3, 15); g.fillRect(1.5, -24, 3, 15);
}
function drawBmslSpr(g) {
  g.beginPath(); g.roundRect(-26, -18, 52, 36, 4); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#4c5433', '#2f3424']), '#0e0f0d', 1.2);
  g.fillStyle = '#121310';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(-19 + c * 7.6, -9 + r * 9, 2.4, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-26, 15, 52, 2);
}
function buildIronTideSprites() {
  SPR.behemoth = new PSprite(240, 340, g => drawBehemothHull(g));
  SPR.behemothWreck = new PSprite(240, 340, g => drawBehemothHull(g, true));
  SPR.bmainSpr = new PSprite(48, 96, drawBmainSpr);
  SPR.bsecSpr = new PSprite(28, 52, drawBsecSpr);
  SPR.bmslSpr = new PSprite(56, 40, drawBmslSpr);
  SPR.brailSpr = new PSprite(26, 60, drawBrailSpr);
}
// a railgun: a squat armored mount, twin rails and an emitter lens. Dark
// steel with hazard banding and no enemy red: it isn't a target
function drawBrailSpr(g) {
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#1b1d1a', '#4f4e48', '#1b1d1a']), '#0e0f0d', 1.2);
  for (let k = 0; k < 8; k++) {
    g.fillStyle = k % 2 ? '#c8a23a' : '#121310';
    g.beginPath(); g.arc(0, 0, 10, (k / 8) * TAU, ((k + 1) / 8) * TAU); g.arc(0, 0, 7, ((k + 1) / 8) * TAU, (k / 8) * TAU, true); g.fill();
  }
  g.fillStyle = '#121310'; g.fillRect(-4, -28, 2.5, 24); g.fillRect(1.5, -28, 2.5, 24);
  g.fillStyle = '#717068'; g.fillRect(-4.5, -12, 9, 3); g.fillRect(-4.5, -22, 9, 2);
  g.fillStyle = '#e0782c'; g.fillRect(-1.5, -29, 3, 3);
  g.beginPath(); g.arc(0, 0, 4, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.8);
}
const BWRECK = { bmain: 'bmainDead', bsec: 'bsecDead', bmsl: 'bmslDead' };
function drawBpart(ctx, o) {
  const s = o.kind === 'bmain' ? SPR.bmainSpr : o.kind === 'bsec' ? SPR.bsecSpr : SPR.bmslSpr;   // (their stumps, once dead, are drawn with the hull)
  const rot = o.kind === 'bmsl' ? 0 : o.trot;
  drawSpr(ctx, s, o.sx, o.sy, rot);
  if (o.flash > 0) drawSpr(ctx, s, o.sx, o.sy, rot, 1, 0.6, 1, 'white');
  if (o.muzzle > 0) {
    const r = o.kind === 'bmain' ? 46 : 22;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, o.sx + dirX(rot) * r - 12, o.sy + dirY(rot) * r - 12, 24, 24);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function ironTideInit(G) {
  G.behemoth = null; G.itChute = null; G.itStreaks = [];
  wingInit(G);
  // Tinker can be battered before the Behemoth, but not lost: that's its job
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.2);
}

function ironTideUpdate(G, dt) {
  for (const k of G.itStreaks) k.t += dt;
  G.itStreaks = G.itStreaks.filter(k => k.t < 0.3);
  updateShotWing(G, dt);
  if (G.itChute && !tickPilotChute(G.itChute, dt)) G.itChute = null;
}

function ironTideDrawUnder(ctx, G) {
  const o = G.behemoth || G.ground.find(q => q.kind === 'behemoth');
  if (!o || o.dead || o.sy < -260 || o.sy > H + 260) return;
  const spr = o.vstate === 'wreck' ? SPR.behemothWreck : SPR.behemoth;
  drawSpr(ctx, spr, o.sx, o.sy, 0, 1, 1, 1, 'cast');
  drawSpr(ctx, spr, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, spr, o.sx, o.sy, 0, 1, 0.18, 1, 'white');
  // the treads crawl while she rolls
  if (o.moving) {
    ctx.fillStyle = 'rgba(14,15,13,0.6)';
    const ph = (G.t * 40) % 9;
    for (const s of [-1, 1]) for (let y = -156 + ph; y < 156; y += 9) ctx.fillRect(o.sx + s * 112 - 13, o.sy + y, 26, 2);
  }
  // knocked-out treads and mounts
  for (const q of o.tracks) if (q.dead) drawSpr(ctx, SPR.btrackDead, q.sx, q.sy);
  if (o.vstate !== 'wreck') for (const q of [...o.mains, ...o.secs, o.battery]) if (q.dead) drawSpr(ctx, SPR[BWRECK[q.kind]], q.sx, q.sy);
  // the railguns
  if (o.vstate !== 'wreck') for (const r of o.rails) {
    const x = o.sx + r.ox, y = o.sy + r.oy;
    drawSpr(ctx, SPR.brailSpr, x, y, r.ang);
  }
}

// the aiming beams (orange; slowing and going red as one locks), the rounds
// and Tinker's chute, above everything else on the ground
function ironTideDrawAir(ctx, G) {
  const o = G.behemoth, w = G.wing;
  if (o && !o.dead && o.vstate === 'fight' && G.bossOn && G.player.alive && G.state !== 'complete') {
    for (const r of o.rails) {
      const [mx, my] = railMuzzle(r);
      const onWing = r.target === 'wing' && w && w.state === 'form';
      const len = onWing ? Math.hypot(w.x - mx, w.y - my) : BEAM_FAR;
      const ex = mx + dirX(r.ang) * len, ey = my + dirY(r.ang) * len;
      const u = r.st === 'lock' ? clamp(r.lt / r.ldur, 0, 1) : 0;
      const blink = r.st === 'lock' && r.ldur - r.lt < 0.25 && Math.floor(G.t * 20) % 2 === 0;
      ctx.globalAlpha = 0.25 + 0.2 * u; ctx.strokeStyle = '#000'; ctx.lineWidth = 4 + u * 2;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.globalAlpha = blink ? 1 : 0.75 + 0.25 * u;
      ctx.strokeStyle = u > 0.5 ? PC.redHi : u > 0 ? PC.orange : '#e0782c'; ctx.lineWidth = blink ? 3 : 2 + u;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      const s = 7 + u * 7;
      ctx.drawImage((u > 0.5 ? SPR.glowO : SPR.glowY).img, mx - s, my - s, s * 2, s * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  for (const k of G.itStreaks) {
    const f = 1 - k.t / 0.3;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = f * 0.7; ctx.strokeStyle = PC.orange; ctx.lineWidth = 10 * f + 2;
    ctx.beginPath(); ctx.moveTo(k.x0, k.y0); ctx.lineTo(k.x1, k.y1); ctx.stroke();
    ctx.globalAlpha = f; ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 3 * f + 1;
    ctx.beginPath(); ctx.moveTo(k.x0, k.y0); ctx.lineTo(k.x1, k.y1); ctx.stroke();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (G.itChute) drawPilotChute(ctx, G.itChute);
}

function ironTideStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'behemoth' && !q.dead);
  if (!o) return;
  G.behemoth = o;
  // it starts above the screen and rolls down into view; its fight begins
  // once it's all on screen (and it can't be finished before Tinker's moment)
  o.d = G.rcam + H + 200; o.vstate = 'fight'; o.hpFloor = 1;
  for (const q of [...o.mains, ...o.secs, o.battery, ...o.tracks]) { q.deck = false; bFollow(q); q.active = true; }
  o.active = true;
  G.engageWhen(() => o.sy >= BH.ENGAGE_Y);
  G.showBanner('WARNING', 'The Behemoth', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.2, () => G.say('control', "Kestrel, that's a land battleship, and it's coming straight at us. The main guns mark where they'll land, and those beams are railguns: when one stops and goes red, get off the line. Wreck its tracks to slow it.", 'brief'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'cross', left: false, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial' }, { type: 'vulture', xs: [300] },
  ], 9, () => !o.dead && o.vstate === 'fight', 10);
}

function ironTideBar(G) {
  const o = G.behemoth;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const lost = o.tracks.filter(q => q.dead).length;
  return ['THE BEHEMOTH', behemothFrac(o), lost === 4 ? 'IMMOBILISED' : o.deck ? 'MAIN BATTERY: ARMORED' : o.ph2 ? 'BURNING' : 'CITADEL OPEN'];
}
