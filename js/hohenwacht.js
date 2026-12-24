'use strict';
// ---------------------------------------------------------------------------
// Operation Hohenwacht (Act V, mission 35). Daylight, into the capital.
// Hammer went in at dawn and got as far as the Wacht before the Crown burned
// four bombers out of the sky. So the Republic goes in on the ground, and
// Kestrel covers every piece of it:
//   - Marrick's pontoon bridges over the Hohen: hold over them while the
//     first tanks cross (the scroll all but stops; bombers, lancers and
//     anti-tank guns go for the pontoons)
//   - Holm's armor up the Ring boulevard (the column rolls with you, as at
//     Breakthrough), with a salvo from Brask's guns offshore
//   - Dunmore's 3rd Airborne dropping on the government quarter (the scroll
//     slows; strongpoints and strikes go for the squads on the ground)
// Boss: the Crown on the Wacht, an Aurora lance array on the roof of the
// command fortress. Nothing Kestrel carries can hurt it: only Hammer can.
// The bombers come up from behind you one at a time, each laid on one lance;
// a lance locks on each bomber (hit it hard enough to throw its aim) and
// fighters go for them, and every bomber that gets through takes out the
// lance it was laid on. Between runs the lances fire together in a sweeping
// lattice, and the fewer are left, the faster, wider and more often they
// sweep. Five runs through and the Crown falls; run out of Hammer first and
// the sortie is lost.
// After it: a storm comes in off the sea, and Hohenwacht refuses terms.
// ---------------------------------------------------------------------------

const HO = {
  HOLD: 3240, HOLD_T: 18, HOLD_SCROLL: 8, RIVER: 3600,
  LULL1: 5000, COLUMN: 5700, BRASK: 8650, HALT: 10900, LULL2: 11150,
  QUARTER: 12000, DROP1: 12150, DROP2: 13450, SLOW: 40, QEND: 15300,
  LULL3: 15700, BOSS: 19400,
  PLAZA1: 12750, PLAZA2: 14050,
};
HO.GEN_END = HO.BOSS + 1700;

// The capital, south to north: the south bank, the far bank, the Ring boulevard
// (half: from the middle of it to the housefronts), the government quarter down
// the great axis, the palace gardens, the last streets before the Wacht.
const HO_RING = [HO.COLUMN - 100, HO.HALT + 500], HO_GARDEN = [16500, 17400], HO_GLACIS = HO.BOSS - 330;
const HO_STREETS = [
  [390, 800, 1210, 1620, 2030, 2440, 2850, 3120, 3390], [3850, 4260, 4670, 5080, HO_RING[0]],
  [HO_RING[0], 6010, 6420, 6830, 7240, 7650, 8060, 8600, 8900, 9455, 9865, 10275, 10685, 11100, HO_RING[1]],
  [HO_RING[1], 11810, 12210, 12620, 12880, 13290, 13540, 13920, 14180, 14590, 15000, 15180, 15440, 15850, 16260, HO_GARDEN[0]],
  [HO_GARDEN[1], 17700, 18020, 18380, 18700, HO_GLACIS],
];
const HO_PLACES = [
  [[1, 800, 1210, 'park', 1], [-1, 1620, 2030, 'church0'], [1, 2440, 2850, 'market']], [[-1, 4260, 4670, 'park']],
  [[1, 6010, 6420, 'opera'], [-1, 6420, 6830, 'museum'], [1, 7240, 7650, 'townhall'], [0, 8600, 8900, 'plaza'], [1, 9865, 10275, 'church0'], [-1, 10685, 11100, 'museum'], [1, 11100, 11400, 'park']],
  [[0, 11810, 12210, 'ministry', 0], [1, 12210, 12620, 'museum'], [-1, 12210, 12620, 'park', 1], [0, 12620, 12880, 'plaza'], [-1, 13540, 13920, 'tower'], [1, 13540, 13920, 'opera'], [0, 13920, 14180, 'plaza'], [1, 14180, 14590, 'townhall'],
    [-1, 14180, 14590, 'ministry', 1], [-1, 14590, 15000, 'tower'], [1, 14590, 15000, 'church0'], [0, 15180, 15440, 'yard'], [1, 15440, 15850, 'ministry', 1], [-1, 15850, 16260, 'ministry', 0]],
  [[0, 18020, 18380, 'yard'], [1, 17400, 17700, 'park']],
];
const HO_TOWERS = [[190, 13690], [120, 14800], [150, 18270]], HO_ROND = 9250;      // the flak towers; the circle in the Ring that Brask's guns clear
// the guns among the streets, and the armour out on the boulevard
const HO_GUNS = [
  ['aa', 120, 2700], ['flak', 470, 2780], ['tank', 300, 2900], ['aa', 500, 3000], ['bunker', 100, 3080], ['flak', 300, 3150], ['sam', 480, 3220], ['hailstorm', 160, 3300],
  ['flak', 200, 3920], ['aa', 420, 3940], ['bunker', 300, 4010], ['htank', 150, 4060], ['htank', 450, 4110], ['aa', 100, 4250], ['flak', 500, 4350], ['tank', 250, 4500], ['sam', 80, 4650], ['flak', 400, 4720], ['aa', 520, 4880],
  ['atgun', 90, 7000], ['atgun', 510, 7100], ['flak', 520, 7200], ['howler', 80, 7280, { barrage: true }], ['aa', 500, 7450], ['lance', 90, 7600], ['atgun', 520, 7800], ['hailstorm', 520, 8100], ['flak', 80, 8220], ['atgun', 90, 8420],
  ['atgun', 510, 9000], ['aa', 70, 9100], ['howler', 520, 9400, { barrage: true }], ['lance', 520, 9800], ['atgun', 80, 9900], ['sam', 500, 10100], ['flak', 80, 10450], ['atgun', 520, 10520], ['aa', 90, 10700], ['flak', 500, 11000], ['aa', 120, 11250],
  ['bunker', 100, 13060], ['atgun', 500, 13090], ['howler', 370, 13150, { barrage: true }], ['htank', 150, 13250], ['flak', 480, 13300], ['atgun', 80, 13400], ['bunker', 520, 13500], ['aa', 100, 13700], ['howler', 500, 13800, { barrage: true }],
  ['atgun', 90, 14300], ['bunker', 510, 14320], ['htank', 360, 14420], ['flak', 100, 14520], ['howler', 480, 14620, { barrage: true }], ['atgun', 360, 14720], ['aa', 500, 14900], ['sam', 240, 15060], ['atgun', 520, 15100],
  ['aa', 80, 15480], ['flak', 520, 15600], ['tank', 240, 15800], ['aa', 500, 16100], ['flak', 100, 16300],
  ['lance', 100, 17950], ['flak', 500, 18050], ['llsquall', 360, 18160], ['sam', 60, 18330], ['lance', 520, 18400], ['aa', 450, 18500], ['llsquall', 520, 18620], ['flak', 80, 18700], ['lance', 240, 18800], ['aa', 150, 18900], ['sam', 500, 18950], ['flak', 370, 19000],
];
const HO_BLVD = [['tank', 250, 7050], ['htank', 340, 7320], ['wtank', 220, 7920], ['htank', 380, 8520], ['wtank', 260, 9600], ['mammoth', 300, 10300], ['htank', 330, 11300]];
const hoRoadHalf = d => (d < HO_RING[0] ? 11 : d < HO_RING[1] ? 64 : d < HO_GARDEN[0] ? 21 : 11);

function generateHohenwacht(seed) {
  const ph = makeRng(seed ^ 0x40e9a7c1)() * TAU, RV = HO.RIVER, FD = HO.BOSS + 630;
  const roadX = d => 300 + (18 * Math.sin(d * 0.0019 + ph) + 6 * Math.sin(d * 0.0053 + 1.3)) * (1 - smooth(4700, 5500, d));      // wandering in, then dead straight
  const { m, R, T } = northLand(seed, {
    salt: 0x40e9a7c1, stops: NORTH_STOPS, end: HO.GEN_END, shade: shadeHohenwacht, paint: paintHohenwacht, cover: () => 0,
    road: { fn: roadX, from: -200, to: FD - 172 }, wood: d => (d < 380 ? 0.4 : 0),
  }), { prop, patch, link } = T, A = d => Math.atan2(m.roadDX(d), 1);
  m.roads = [[m.road0, HO_RING[0]], HO_RING, [HO_RING[1], HO_GARDEN[0]], [HO_GARDEN[0], m.road1]].map(([d0, d1]) => ({ x: roadX, d0, d1, half: hoRoadHalf(d0 + 1) }));
  m.onRoad = (x, d, r) => d > m.road0 - r && d < m.road1 + r && Math.abs(x - roadX(d)) < hoRoadHalf(d) + 5 + r;
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: roadX, s, d0: -60, d1: 370, u0: 19, n: 3 }));

  // ---- the Hohen between its embankments: Marrick's two pontoons, the Kaiser bridge blown between them ----
  m.brooks.push({ at: () => RV, hw: 80, open: 0 });
  { const x = roadX(RV); prop('blownbridge', 0, 0, x, RV, 60); for (const [ox, od, v] of [[-14, -8, 2], [16, 6, 5], [-4, 20, 7], [12, -22, 1], [-18, 12, 4]]) prop('rubble', v, 0, x + ox, RV + od); m.roadGap = (X, d) => Math.abs(d - RV) < 98 && Math.abs(X - roadX(d)) < 15; }
  for (const x of [150, 450]) { prop('pontoon', 196, 0, x, RV); link('dirt', 20, x, RV - 190, x, RV - 92); link('dirt', 20, x, RV + 92, x, RV + 250); for (const s of [-1, 1]) T.solid(x, RV + s * 130, 22); }
  link('setts', 15, -44, RV - 118, 644, RV - 118); link('setts', 15, -44, RV + 128, 644, RV + 128);
  for (const [k, v, x, o] of [['barge', 1, 52, -58], ['barge', 4, 560, 58], ['barge', 2, 236, 60]]) prop(k, v, Math.PI / 2, x, RV + o);
  for (const x of [96, 504]) { patch('earth', x - 26, x + 26, RV - 178, RV - 124, { c: 14, n: 10 }); T.solid(x, RV - 150, 24); } for (const x of [90, 510]) { patch('ash', x - 24, x + 24, RV + 156, RV + 204, { c: 14, n: 10 }); T.solid(x, RV + 180, 24); }
  for (const [x, d] of [[186, -164], [204, -186], [410, -166], [392, -184], [186, 168], [414, 170]]) prop(R.pick(['crates', 'lorry', 'crates']), R.int(0, 5), 0, x, RV + d, 10);

  // ---- the streets ----
  const gunsIn = L => HO_GUNS.filter(g => g[2] > L[0] + 12 && g[2] < L[L.length - 1] - 12), towers = L => HO_TOWERS.filter(([, d]) => d > L[0] && d < L[L.length - 1]).map(([x, d]) => [x, d, 56]);
  const hit = [d => 0.08 + 0.18 * smooth(2400, 3300, d), d => 0.3 - 0.14 * smooth(4300, 5400, d), () => 0.12, () => 0.08, () => 0.26], half = [34, 34, 168, 44, 34];
  const fill = [(B, q) => (B.d0 < 1200 ? q.pick(['slabs', 'villas', 'terraces']) : (B.x0 < 60 || B.x1 > 540) && q.chance(0.35) ? q.pick(['works', 'dock', 'slabs']) : 'court'), (B, q) => (B.d0 < 4100 && q.chance(0.4) ? 'dock' : 'court'), () => 'court', () => 'court', (B, q) => (q.chance(0.2) ? 'depot' : 'court')];
  HO_STREETS.forEach((streets, i) => cityQuarter(m, R, T, { streets, places: HO_PLACES[i], guns: gunsIn(streets), solid: towers(streets), hit: hit[i], half: half[i], fill: fill[i], leaf: ['leafB', 'leafC', 'leaf', 'leafB'] }));
  for (const [a, b] of [[410, 3380], [3870, 5590], [17420, 19050]]) cityAvenue(m, R, T, a, b, { leaf: ['leafB', 'leafC'], stump: 0.1 });
  cityAvenue(m, R, T, HO_RING[0] + 20, HO_RING[1] - 10, { half: 154, leaf: ['leafB', 'leafC'], stump: 0.08, skip: d => d > 8610 && d < 8890 });
  // pylons and limes down the great axis, a victory column in each of its squares
  for (let d = HO_RING[1] + 34, i = 0; d < HO_GARDEN[0] - 10; d += 40, i++) for (const s of [-1, 1]) { if (m.cityStreets.some(q => Math.abs(q.d - d) < 17)) continue; const x = 300 + s * 35; if (i % 3 === 1) prop('pylon', i % 2, 0, x, d, 6); else m.props.push({ k: 'oak', r: R.range(5.6, 6.6), v: R.int(0, 3), m: 'leafC', x, d }); }
  for (const pd of [HO.PLAZA1, HO.PLAZA2]) {
    patch('setts', 246, 354, pd - 54, pd + 54, { c: 52, n: 1, seed: 1 }); m.keep(300, pd, 60); prop('column', 0, 0, 300, pd, 22);
    for (const [x, o, k] of [[120, -70, 'fountain'], [480, -70, 'fountain'], [120, 70, 'statue'], [480, 70, 'statue']]) prop(k, 0, 0, x, pd + o, k === 'statue' ? 9 : 20);
    for (const x of [80, 180, 420, 520]) for (const o of [-1, 1]) { patch('lawn', x - 26, x + 26, pd + o * 92 - 12, pd + o * 92 + 12, { c: 3, n: 1.5, seed: 1 }); }
  }
  patch('setts', 300 - 74, 300 + 74, HO_ROND - 74, HO_ROND + 74, { c: 72, n: 1, seed: 1 }); patch('concrete', 300 - 52, 300 + 52, HO_ROND - 52, HO_ROND + 52, { c: 8, n: 2, seed: 4 });
  cityWrecks(m, R, T, 62, [['car', 1], ['lorry', 2], ['tram', 2], ['car', 4], ['tram', 0], ['hedgehog', 0], ['roadblock', 0]]);

  // ---- the palace gardens: clipped beds round fountains, limes in rows either side ----
  const [G0, G1] = HO_GARDEN;
  for (let k = 0; k < 3; k++) for (const s of [-1, 1]) {
    const c0 = G0 + 30 + k * 292, cd = c0 + 131, cx = 300 + s * 106;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      const x0 = cx + a * 39, d0 = cd + b * 68; patch(k === 1 ? 'veg' : 'lawn', x0 - 28, x0 + 28, d0 - 50, d0 + 50, { c: 4, n: 1, seed: 2 }); T.solid(x0, d0, 30);
      for (let q = -46; q <= 46; q += 7.6) for (const e of [-26, 26]) prop('bush', R.int(0, 5), 0, x0 + e, d0 + q); for (let q = -18; q <= 18; q += 7.6) for (const e of [-48, 48]) prop('bush', R.int(0, 5), 0, x0 + q, d0 + e);
      m.props.push({ k: 'oak', r: 8.4, v: R.int(0, 3), m: 'leafC', x: x0, d: d0 });
    }
    prop(k === 1 ? 'fountain' : 'statue', 0, 0, cx, cd, 14);
    for (let d = c0; d < c0 + 270; d += 21) for (let j = 0; j < 6; j++) { const x = 300 + s * (196 + j * 21); if (Math.abs(d - cd) > 13 && R() > 0.06) m.props.push({ k: 'oak', r: R.range(8, 9.6), v: R.int(0, 3), m: 'leafB', x, d }); }
  }
  for (let i = 0; i < 12; i++) { const x = R.range(20, W - 20), d = R.range(G0 + 20, G1 - 20), r = R.range(7, 13); if (m.open(x, d, r)) m.craters.push({ x, d, r, wet: R.chance(0.3) }); }

  wachtSite(m, R, T, FD, 0);
  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2));
  northPoles(m, T, -100, 380, 1); northWoods(m, R, T, -20, 380, { white: 0, mix: 0.8, mats: ['leaf', 'leafB', 'leafC'], rocks: null });
  const was = m.reserve; m.reserve = (x, d, r) => d > HO_GLACIS || (was && was(x, d, r));
  return northDone(m, T, { road: (x, d) => (d > 390 ? 1e4 : roadX(d)) });
}

// ---- the Wacht's own ground, round a fort at (300, fd): the parade ground the
// road crosses, lawns and limes either side; war: how much of it is shelled ----
function wachtSite(m, R, T, fd, war) {
  const { prop, patch } = T, D0 = fd - 960;
  m.keep(300, fd, 214); T.solid(300, fd - 330, 60);
  for (const s of [-1, 1]) {
    for (let d = D0 + 24; d < fd - 230; d += 26) for (const u of [150, 176]) { const x = 300 + s * u; if (R() < war * 0.5) prop('stump', R.int(0, 11), 0, x, d); else m.props.push({ k: 'oak', r: R.range(7.4, 9), v: R.int(0, 3), m: R.pick(['leafB', 'leafC']), x, d }); T.solid(x, d, 7); }
    for (let d = D0 + 40; d < fd - 250; d += 118) { prop('streetlamp', 0, 0, 300 + s * 132, d, 3); if (d > D0 + 100) prop('pylon', 0, 0, 300 + s * 26, d, 6); }
    for (const [k, v, u, o, r] of [['bunkhut', 0, 236, 130, 28], ['bunkhut', 1, 236, 200, 28], ['bunkhut', 2, 236, 270, 28], ['longshed', 3, 240, 420, 42], ['hut', 1, 228, 520, 22], ['magazine', 0, 262, 620, 28]]) { patch('gravel', 300 + s * u - r, 300 + s * u + r, D0 + o - r, D0 + o + r, { c: 8, n: 5 }); prop(k, v, 0, 300 + s * u, D0 + o, r); }
  }
  const n = 8 + war * 46; for (let i = 0; i < n; i++) { const x = R.range(14, W - 14), d = R.range(D0, fd + 260), r = R.range(6, 13 + war * 3); if (T.isFree(x, d, r - 3) && Math.hypot(x - 300, d - fd) > 206 && Math.abs(x - 300) > 20 + r && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.8)) m.craters.push({ x, d, r, wet: R.chance(0.2 + war * 0.4) }); }
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = 300 + s * R.range(205, 300), d = R.range(fd - 240, fd + 400), r = R.range(7, 11); if (T.isFree(x, d, r) && Math.hypot(x - 300, d - fd) > 226) { m.props.push({ k: R.chance(war * 0.4) ? 'stump' : 'oak', r, v: R.int(0, 3), m: R.pick(['leaf', 'leafB', 'leafC']), a: 0, x, d }); T.solid(x, d, r - 3); } }
}
function wachtGround(P, m, o, x, d, n, gr, z, fd, war) {
  const D0 = fd - 960; if (d < D0) return false;
  const u = Math.abs(x - 300), v = d - fd, q = Math.hypot(x - 300, v), w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, y = z * 0.8;
  const a = Math.abs((((Math.atan2(x - 300, v) / TAU * 5 + 5.5) % 1) + 1) % 1 - 0.5) * 2, star = 206 - 44 * (1 - a) + 4;      // the counterscarp follows the fort's points
  if (u < 122 && d < fd - 214) {      // the parade ground, its slabs, a painted border
    const jx = ((x + 900) % 20) < 1.3 || ((d + 900) % 20) < 1.3, k = (Noise.grain((x + 900) / 20, (d + 900) / 20) - 0.5) * 12, l = u > 112 && u < 115; P.set(o, l ? [172 + y, 164 + y, 142 + y] : [122 + y + k - (jx ? 20 : 0), 118 + y + k - (jx ? 20 : 0), 105 + y + k - (jx ? 18 : 0)]);
  } else if (q < star + 16) P.set(o, [134 + z, 126 + z, 104 + z]);      // the covered way round the moat
  else { const f = q < star + 90 ? (Math.floor((Math.atan2(x - 300, v) / TAU + 1) * 40) & 1 ? 7 : -5) : ((d + 900) % 44) < 22 ? 4 : -4; P.set(o, w > 0.55 ? [116 + y + f, 122 + y + f, 72 + y] : [98 + y + f, 112 + y + f, 60 + y]); }
  if (war > 0) { const b = Noise.at(x / 5 + 200, d / 5 + 31) + (n - 0.5) * 0.2; if (b > 0.5) P.tint(o, 66 + y, 60 + y, 50 + y, war * smooth(0.5, 0.62, b) * 0.85); else if (b < 0.36) P.tint(o, 106 + y, 94 + y, 72 + y, war * 0.7); }
  return true;
}

function* shadeHohenwacht(c) {
  const { m } = c, RV = HO.RIVER;
  yield* northShade(c, {
    green: true,
    first(P, o, x, d, n, gr) { const v = d - RV, q = Math.abs(v) - 80; return q < 24 && embankment(P, o, q, v > 0, x, d, v, n, gr); },
    ground(P, o, x, d, n, gr, z) {
      const u = Math.abs(x - m.roadX(d));
      if (d > HO_RING[0] && d < HO_RING[1] && u < 168) {      // the Ring: tramway setts, a gravel ride under the limes, pavement
        const k = u < 70 || Math.abs(u - 132) < 2 || Math.abs(u - 158) < 1.6; if (k) P.set(o, [154 + z * 0.5, 149 + z * 0.5, 133 + z * 0.5]); else P.set(o, u < 132 ? patchColor('setts', x, d, -9, n, gr, null, 0, 0) : u < 158 ? [138 + z, 126 + z, 98 + z] : [130 + z - (((d + 900) % 9) < 1.2 ? 16 : 0), 124 + z - (((d + 900) % 9) < 1.2 ? 16 : 0), 108 + z]); return;
      }
      if (cityGround(P, m, o, x, d, n, gr) || wachtGround(P, m, o, x, d, n, gr, z, HO.BOSS + 630, 0)) return;
      if (d > HO_GARDEN[0] && d < HO_GARDEN[1]) { const k = (gr - 0.5) * 20 + (n - 0.5) * 18; P.set(o, u > 182 ? [104 + k, 104 + k, 66 + k] : u < 24 ? [128 + k, 122 + k, 106 + k] : [150 + k, 137 + k, 106 + k]); return; }
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, y = z * 0.8; if (Math.abs(d - RV) < 270) P.set(o, w > 0.5 ? [118 + z, 106 + z, 82 + z] : [104 + z, 100 + z, 86 + z]); else P.set(o, w > 0.52 ? [122 + y, 124 + y, 74 + y] : [100 + y, 110 + y, 60 + y]);
    },
  });
}
function paintHohenwacht(g, c) {
  const { m, d0, d1 } = c, [A, B] = HO_RING, X = k => d => m.roadX(d) + k;
  tramLines(g, c, 1210, 3400); tramLines(g, c, 3850, A);
  roadDashes(g, c, m.roadX, -100, 1200);
  for (const k of [-34, 34]) roadDashes(g, c, X(k), A + 12, B - 12, d => Math.abs(d - HO_ROND) < 78, 'rgba(211,203,180,0.5)'); for (const k of [-2, 2]) roadDashes(g, c, X(k), A + 12, B - 12, d => Math.abs(d - HO_ROND) < 78);
  if (c.near((A + B) / 2, (B - A) / 2)) { g.save(); g.lineWidth = 1.4; for (const s of [-1, 1]) for (const u of [88, 93, 104, 109]) { g.strokeStyle = 'rgba(24,24,21,0.55)'; g.beginPath(); g.moveTo(300 + s * u, -Math.max(A, d0 - 10)); g.lineTo(300 + s * u, -Math.min(B, d1 + 10)); g.stroke(); } g.restore(); }
  for (const k of [-10.5, 10.5]) roadDashes(g, c, X(k), B + 12, HO_GARDEN[0] - 6, d => [HO.PLAZA1, HO.PLAZA2].some(p => Math.abs(d - p) < 60), 'rgba(211,203,180,0.5)'); roadDashes(g, c, m.roadX, B + 12, HO_GARDEN[0] - 6, d => [HO.PLAZA1, HO.PLAZA2].some(p => Math.abs(d - p) < 60));
  roadDashes(g, c, m.roadX, HO_GARDEN[0] + 10, HO_GARDEN[1] - 8); tramLines(g, c, HO_GARDEN[1], HO_GLACIS); roadDashes(g, c, m.roadX, HO_GLACIS + 16, m.road1 - 6);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}
Object.assign(KIT, {
  pontoon(v) {      // an engineers' bridge, v long, along y: boats, bearers, a plank road
    const r = new Relief(80, v + 40); for (let y = -v / 2 + 16; y < v / 2 - 8; y += 27) r.add((x, q) => { const k = (x / 23) ** 2 + (q / 6.6) ** 2 * (Math.abs(x) > 12 ? 1 : 0.8); return k > 1 ? -1 : 5; }, 24, 0, y, 0, { top: MAT.slateRep, wall: MAT.dark, hw: 23, hl: 6.6, tone: (a, b) => (Math.abs(b) < 3.6 && Math.abs(a) < 18 ? -0.4 : 0.14) });
    r.box(0, 0, 24, v, 7, { top: MAT.timber, wall: MAT.dark, tone: (a, b) => (((b + 900) % 5) < 1 ? -0.34 : Math.abs(Math.abs(a) - 5.6) < 1.8 ? -0.16 : (Noise.at(a, b * 3) - 0.5) * 0.4) }); for (const s of [-1, 1]) { r.box(s * 11.4, 0, 1.6, v, 9, { top: MAT.timber }); for (let y = -v / 2 + 8; y < v / 2; y += 27) r.box(s * 11.4, y, 2, 2, 14, { top: MAT.dark }); }
    return r;
  },
  blownbridge() {   // the stone bridge with its middle arches down
    const r = new Relief(100, 250), cut = (x, y) => Math.abs(y) - 24 - (Noise.at(x / 1.3 + 40, y > 0 ? 7 : 31) - 0.5) * 34 - Math.abs(x) * 0.12;
    r.add((x, y) => (Math.abs(x) > 30 || Math.abs(y) > 98 || cut(x, y) < 0 ? -1 : cut(x, y) < 5 ? 2.4 : 4), 103, 0, 0, 0, { top: MAT.stone, wall: MAT.stone, hw: 30, hl: 98, tone: (x, y) => { const a = Math.abs(x), z = (Noise.at(x * 2 + 40, y * 2) - 0.5) * 14, e = cut(x, y); if (e < 5) return [96 + z * 2, 88 + z * 2, 74 + z * 2]; return a < 16 ? (e < 18 ? [48 + z, 46 + z, 41 + z] : [61 + z, 62 + z, 56 + z]) : a < 17.6 ? 0.3 : (((y + 400) % 8) < 1 || ((a + 1) % 6) < 0.9 ? -0.14 : 0.04); } });
    for (const s of [-1, 1]) for (const e of [-1, 1]) { const a = 44 + (s * e > 0 ? 8 : 0); r.box(s * 28.6, e * (98 + a) / 2, 3, 98 - a, 9, { top: MAT.stone, tone: (x, y) => (((y + 400) % 6) < 1.8 ? -0.22 : 0) }); for (const y of [98, 66]) { r.box(s * 29.6, e * y, 8, 9, 13, { top: MAT.stone }); if (y > 90) r.box(s * 29.6, e * y, 3, 5, 22, { top: MAT.green }); else r.box(s * 29.6, e * y, 1.6, 1.6, 26, { top: MAT.dark }); } }
    for (const [x, y, w, l, a] of [[-8, 6, 15, 7, 0.4], [14, -8, 11, 8, -0.6], [-19, -12, 8, 6, 0.9]]) r.box(x, y, w, l, 2.6, { top: MAT.stone, tone: speck(0.4) }, a);
    return r;
  },
});

// a key section of a pontoon bridge, with its crew and their boat
Object.assign(FRIEND_TYPES, {
  hopont: { spr: 'hoPont', hp: 100, r: 16, wreck: 18, size: 26 },
});

// ---------------------------------------------------------------------------
// Placement
// ---------------------------------------------------------------------------
function placeHohenwacht(m, seed) {
  const R = makeRng(seed ^ 0x5e0c4a11);
  const { list, add, reserve, digIn, finish } = groundPlacer(m);
  const facing = k => (['tank', 'htank', 'wtank', 'mammoth'].includes(k) ? { rot: Math.PI, trot: Math.PI } : { trot: Math.PI });
  const fixed = ([k, x, d, o]) => { add(k, x, d, Object.assign(facing(k), o || {})); reserve(x, d, 20); };

  // Marrick's bridges: the pontoons are the objective; two AA pits on our bank
  for (const x of [150, 450]) for (const d of [HO.RIVER - 40, HO.RIVER + 40]) list.push(makeFriend('hopont', x, d, { tag: 'bridges', beamR: 16 }));
  for (const x of [96, 504]) list.push(makeFriend('rgun', x, HO.RIVER - 150, {}));
  // the far bank: the anti-tank guns that shell the bridges
  for (const x of [90, 510]) { add('atgun', x, HO.RIVER + 180 + R.range(-10, 10), { trot: Math.PI, tag: 'atgun' }); reserve(x, HO.RIVER + 180, 20); }
  digIn('bunker', 240, HO.RIVER + 196, { trot: Math.PI });

  // --- dug in among the streets (the lulls are clear: d 5800 to 6500, 11700 to 12800, 16500 to 17400),
  // and the armour out on the Ring boulevard
  for (const [x, d] of HO_TOWERS) { add('flakturm', x, d, {}); reserve(x, d, 52); }
  add('flakturm', 300, HO_ROND, { brask: true }); reserve(300, HO_ROND, 52);      // the one Brask's guns take out
  m.guns.forEach(fixed);
  HO_BLVD.forEach(([k, x, d]) => fixed([k, x + R.range(-6, 6), d + R.range(-12, 12)]));
  // super-heavies: the Ring's armour drawn up across the boulevard, a pair in the
  // quarter, the Wacht's last guard abreast across the square
  armorLine((k, x, d, o) => { add(k, x, d, o); reserve(x, d, 34); return true; }, R, 8750, 5, { warded: [1, 3] });
  placeMammoth(digIn, 210, 15300, true); placeMammoth(digIn, 420, 15330);
  armorLine(digIn, R, 18150, 4, { warded: [0, 3] });
  return finish();
}

// ---------------------------------------------------------------------------
// Section A: hold over the bridges while the first tanks cross
// ---------------------------------------------------------------------------
function hoHoldBegin(G) {
  if (G.hoHold) return;
  G.hoHold = { t: 0, done: false };
  G.targetScroll = HO.HOLD_SCROLL;
  G.say('marrick', "They're going for the bridges! Hold over us, Kestrel, the first tanks are crossing now!", 'talk');
  const S = (t, w) => G.later(t, () => { if (G.state === 'play' && G.hoHold && !G.hoHold.done) runWave(w); });
  S(1.5, { type: 'strike', kind: 'bomber', minY: 300, maxY: 700, wait: 4, hp: 100 });
  S(4.5, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  S(7.5, { type: 'strike', kind: 'bomber', minY: 300, maxY: 700, wait: 4, hp: 100 });
  S(9.5, { type: 'cross', left: true, n: 6 });
  S(12, { type: 'strike', kind: 'bomber', minY: 300, maxY: 700, wait: 4, hp: 100 });
  S(13.5, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [140, 460] });
  G.later(HO.HOLD_T, () => hoHoldEnd(G));
}
function hoHoldEnd(G) {
  if (!G.hoHold || G.hoHold.done) return;
  G.hoHold.done = true; G.flags.hoAcross = true;
  if (G.state !== 'play') return;
  G.targetScroll = SCROLL_SPEED;
  const ob = G.objectives.find(o => o.id === 'bridges');
  G.say('holm', ob && ob.count >= ob.need ? "First company's across! Rolling, Kestrel!" : "We're getting across, what's left of the crossing. Rolling, Kestrel!", 'talk');
}

// ---------------------------------------------------------------------------
// Section B: Holm's armor up the Ring boulevard. It rolls along with you;
// anything that drives into it is the tanks' business.
// ---------------------------------------------------------------------------
const HO_SLOTS = [[185, 612], [245, 664], [300, 604], [355, 664], [415, 612], [215, 718], [385, 718]];
const HO_ARMOR = ['rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtruck', 'rtruck'];

function hoColumnSpawn(G) {
  if (G.hoColumn) return;
  G.hoColumn = true;
  HO_ARMOR.forEach((k, i) => {
    const [x, y] = HO_SLOTS[i];
    G.friends.push(makeFriend(k, x, G.rcam + H - y - 340, { tag: 'armor', armor: true, column: true, slot: i, roll: 340 + i * 12, ph: rand(0, TAU), active: true }));
  });
}
function hoArmorUpdate(G, dt) {
  for (const f of G.friends) {
    if (!f.armor || f.dead) continue;
    f.roll = Math.max(0, f.roll - dt * 70);
    const [sx, sy] = HO_SLOTS[f.slot];
    const x = sx + 9 * Math.sin(G.t * 0.25 + f.ph), y = sy + f.roll + 5 * Math.sin(G.t * 0.4 + f.ph * 2);
    const vx = (x - f.x) / Math.max(dt, 1e-3);
    f.x = x; f.d = G.cam + H - y; f.sx = x; f.sy = y;
    f.rot = clamp(vx * 0.01, -0.25, 0.25);
    if ((G.scroll > 10 || f.roll > 0) && chance(dt * 5)) FX.add({ kind: 'smoke', x: f.sx + rand(-6, 6), y: f.sy + 18, size: 4, grow: 14, life: 1.1, alpha: 0.28, ground: true, layer: 'ground' });
  }
}
// the column stops where the streets get too narrow: it stays behind, and
// it's no longer yours to lose
function hoColumnHalt(G) {
  G.hoHalt = true; G.flags.hoHalt = true;
  for (const f of G.friends) if (f.armor) { f.armor = false; f.column = false; f.tag = 'armorHeld'; }
}

// Brask's guns offshore: a salvo onto the flak tower on the boulevard
function hoBrask(G) {
  const o = G.ground.find(g => g.brask && !g.dead && g.active);
  if (!o) return;
  G.say('brask', "Kestrel, Ferryman. We have the Ring in range from the Nordsee. Shot, over. Heads down, Holm.", 'talk');
  const marks = [[0, 0], [-46, 30], [44, -26]].map(([dx, dd], k) => ({ x: o.x + dx, d: o.d + dd, r: 34, t: -k * 0.2, dur: 2.6 }));
  G.hoShells.push(...marks);
  Sfx.warn();
}
function hoShellTick(G, dt) {
  for (let i = G.hoShells.length - 1; i >= 0; i--) {
    const m = G.hoShells[i];
    m.t += dt;
    if (m.t < m.dur) continue;
    G.hoShells.splice(i, 1);
    const y = groundY(m.d);
    explosion(m.x, y, 70, { ground: true });
    Terrain.decal(m.x, m.d, 40, decalCrater(34));
    G.shake(12); Sfx.explode(50);
    for (const o of G.ground) {
      if (o.dead || !o.active || o.sinking !== undefined || isBossPart(o)) continue;
      if (dist2(o.sx, o.sy, m.x, y) < (m.r + 40) ** 2) killGround(o, true);
    }
    if (!G.hoShells.length && !G.flags.hoBraskDone) { G.flags.hoBraskDone = true; G.later(1, () => G.say('holm', "Ha! Thank you, Ferryman. That tower's gone.", 'talk')); }
  }
}

// ---------------------------------------------------------------------------
// Section C: the 3rd Airborne drops on the government quarter. Three
// transports cross low; every chute lands as a squad you have to cover.
// ---------------------------------------------------------------------------
function hoDrop(G, plazaD) {
  [150, 300, 450].forEach((x, i) => G.hoPlanes.push({ x: x + rand(-20, 20), y: H + 90 + i * 60, t: rand(0, 6), i, rot: 0, plazaD, drops: [H * 0.6, H * 0.42] }));
  Sfx.flyby();
}
function hoDropTick(G, dt) {
  for (let i = G.hoPlanes.length - 1; i >= 0; i--) {
    const e = G.hoPlanes[i];
    e.t += dt; e.y -= 230 * dt;
    while (e.drops.length && e.y < e.drops[0]) {
      e.drops.shift();
      let tx = clamp(e.x + rand(-70, 70), 80, 520); if (Math.abs(tx - 300) < 34) tx += tx < 300 ? -34 : 34;      // (not on top of the column)
      G.hoChutes.push({ x0: e.x, y0: e.y + 20, tx, d: e.plazaD + rand(-90, 90), t: 0, dur: 2.6 });
    }
    if (e.y < -140) { G.hoPlanes[i] = G.hoPlanes[G.hoPlanes.length - 1]; G.hoPlanes.pop(); }
  }
  for (let i = G.hoChutes.length - 1; i >= 0; i--) {
    const c = G.hoChutes[i];
    c.t += dt;
    if (c.t < c.dur) continue;
    G.hoChutes.splice(i, 1);
    if (G.state !== 'play') continue;
    G.friends.push(makeFriend('para', c.tx, c.d, { tag: 'paras', active: true }));
    smokePuff(c.tx, groundY(c.d), 8, { alpha: 0.4 });
  }
}
function hoDrawDrop(ctx, G) {
  for (const c of G.hoChutes) {
    const u = clamp(c.t / c.dur, 0, 1), e = easeOutCubic(u);
    const gy = groundY(c.d), x = lerp(c.x0, c.tx, e) + 6 * Math.sin(c.t * 2.4), y = lerp(c.y0, gy, u);
    const sc = lerp(1.5, 0.9, u);
    drawSpr(ctx, SPR.chute, x + 20 * (1 - u), y + 30 * (1 - u), 0, sc * 0.9, 0.25, 1, 'shadow');
    drawSpr(ctx, SPR.chute, x, y - 10 * (1 - u), 0, sc);
  }
  for (const e of G.hoPlanes) {
    drawSpr(ctx, SPR.rtransport, e.x + 26, e.y + 40, 0, 0.9, 0.28, 1, 'shadow');
    ctx.globalCompositeOperation = 'lighter';
    for (const ox of [-26, 26]) ctx.drawImage(SPR.glowO.img, e.x + ox - 5, e.y + 18, 10, 12);
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.rtransport, e.x, e.y, 0);
  }
}

// ---------------------------------------------------------------------------
// The Crown: an Aurora lance array on the roof of the Wacht. A keep with a
// core (the Diadem) in a pentagonal star fort; five lance prongs on the
// southern terrace; four flak guns on the bastions.
// ---------------------------------------------------------------------------
const CRN = {
  X: 300, D: HO.BOSS + 630, R: 92, CORE_R: 64,   // (the keep: the lances in front of it take the shots that reach them first)
  HAMMERS: 9, HAMMER_FIRST: 5, HAMMER_EVERY: 11, HSPEED: 80, HAMMER_HP: 100,
  BREAK: 90, STUN: 2.5, BOMB_R: 44,
  LAT_FIRST: 7, LAT_HW: 7, LAT_DMG: 9,
  FAN: [2.4, 2.0], RING: [6.5, 5.5], SPIRAL: 7.5, FLAK: [3.4, 4.2], LOOP: 12,
};
// By lances left (the index): the fewer there are, the harder each one
// works. every: seconds between lattices; aim: warning; pass: seconds a sweep
// takes; sweep: how far each side of its line it swings; passes: sweeps a
// lattice (each the other way); charge: seconds to burn a bomber.
const CRN_ESC = [null,
  { every: 4.5, aim: 0.9, pass: 1.5, sweep: 1.25, passes: 3, charge: 2.3 },   // the last one: going mad
  { every: 6.5, aim: 1.0, pass: 2.0, sweep: 0.95, passes: 2, charge: 2.5 },
  { every: 8.0, aim: 1.2, pass: 2.5, sweep: 0.75, passes: 2, charge: 2.7 },
  { every: 10, aim: 1.35, pass: 3.0, sweep: 0.6, passes: 1, charge: 2.9 },
  { every: 12, aim: 1.5, pass: 3.5, sweep: 0.45, passes: 1, charge: 3.2 },
];
const CRN_DOWN_LINES = [null,
  ['tinker', "One lance left, and it's gone mad! Keep it off the last bombers, Lead!"],
  ['sand', "Two lances left, and the core's pouring everything it has into them! Faster, wider, all of it!"],
  ['tinker', "Two down! Lead, the rest are swinging wider every time!"],
  ['sand', "One lance down! The others are taking up its share. They'll sweep faster now."],
];
const CRN_PRONGS = [-60, -30, 0, 30, 60].map(a => a * Math.PI / 180);
const CRN_BAST = [[-150, -48], [150, -48], [-92, 126], [92, 126]];
const CRN_NAMES = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const crnName = e => 'Hammer ' + (CRN_NAMES[e.i] || e.i + 1);
const CRN_HAMMER_LOST = [   // burned by a lance
  n => `${n} is hit! I'm going down! Going down!`,
  n => `Lance got ${n}. ...${n}'s gone.`,
  n => `${n}'s burning! Bail out, bail out!`,
  n => `We lost ${n}. Kestrel, we need those lances busy!`,
];
const CRN_HAMMER_SHOT = [   // shot down by fighters
  n => `Fighters on ${n}! I'm hit! Going down!`,
  n => `They've shot ${n} to pieces! Bail out, bail out!`,
  n => `${n}'s gone. Kestrel, keep those fighters off us!`,
];
const CRN_HAMMER_THROUGH = [
  n => `Lance is off me! ${n}, running in! ...Bombs gone!`,
  n => `${n}, bombs away! Right on the lance!`,
  n => `${n}, on target. Bombs gone, climbing out.`,
  n => `Thanks, Kestrel! ${n}, bombs away!`,
];

function spawnCrown(G) {
  G.boss = {
    impl: CROWN, x: CRN.X, d: CRN.D, y: groundY(CRN.D), t: 0, state: 'dormant', flash: 0,
    prongs: CRN_PRONGS.map((a, i) => ({
      i, a, ox: CRN.R * Math.sin(a), oy: CRN.R * Math.cos(a), base: Math.PI - a, rot: Math.PI - a,
      alive: true, flash: 0, charge: null, stun: 0, zap: 0, zapTo: null, glow: 0,
    })),
    bast: CRN_BAST.map(([ox, oy]) => ({ ox, oy, alive: true, flash: 0, muzzle: 0, rot: Math.PI, fireT: rand(1.5, 3.5) })),
    lat: { st: 'idle', t: 0, next: CRN.LAT_FIRST, dir: 1, S: 0.45, passT: 3.5, n: 1, k: 0, aimT: 1.5 },
    pingT: 0,
    fanT: 2, ringT: 4, spT: 3, spiral: 0, spGap: 0, spA: 0,
    hT: CRN.HAMMER_FIRST, hLeft: CRN.HAMMERS, hN: 0, lostN: 0, thruN: 0,
    ph2: false, glow: 0, noBump: true, dyingT: 0, armT: 0,
  };
  crnPlace(G.boss);
}

const crnLeft = b => b.prongs.filter(q => q.alive).length;
const crnEsc = b => CRN_ESC[Math.max(1, crnLeft(b))];
// bombers Hammer still has to send, and those on their way in
const crnHammerLeft = b => b.hLeft + Game.crnHammer.filter(e => e.state === 'in' && !e.done).length;
const crnEye = (b, q, a = q.rot) => [b.x + q.ox + dirX(a) * 13, b.y + q.oy + dirY(a) * 13];
function crnPlace(b) { b.y = groundY(b.d); }

const CROWN = {
  ground: true,
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt; b.pingT -= dt;
    crnPlace(b);
    for (const q of b.prongs) { q.flash -= dt; q.zap -= dt; q.stun -= dt; q.glow = approach(q.glow, q.charge ? 1 : 0, 3, dt); }
    for (const q of b.bast) { q.flash -= dt; q.muzzle -= dt; }
    b.glow = approach(b.glow, b.state === 'fight' ? 1 : 0.25, 1.2, dt);
    if (b.state === 'arming') {
      b.armT += dt;
      if (b.armT > 1.6 && G.scroll < 2 && !G.briefActive()) { b.state = 'fight'; b.t = 0; }
    } else if (b.state === 'fight') {
      if (p.alive && G.state === 'play') crnFight(b, dt);
      else for (const q of b.prongs) q.charge = null;
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      if (chance(dt * 16)) explosion(b.x + rand(-120, 120), b.y + rand(-110, 110), rand(18, 36), { ground: true });
      for (const q of b.prongs) if (q.alive && chance(dt * 1.6)) crnProngDie(b, q, true);
      for (const q of b.bast) if (q.alive && chance(dt * 1.6)) crnBastDie(b, q, true);
      if (b.dyingT <= 0) {
        for (let k = 0; k < 10; k++) explosion(b.x + rand(-110, 110), b.y + rand(-100, 100), rand(36, 64), { ground: true });
        explosion(b.x, b.y, 170, { ground: true });
        G.whiteout = 0.55; G.shake(28);
        G.boss = null;
        G.crnWreck = b.d;   // (the fort stands, the Crown in pieces on its roof: as Stormwake finds it)
        hoCrownOut(G);
        return;
      }
    }
  },

  // Nothing Kestrel carries hurts the Crown. A shot on a lance that's
  // charging at a bomber throws its aim (enough of them break the lock);
  // anything else glances off.
  hit(b, x, y, dmg) {
    if (b.state === 'dying') return false;
    const live = b.state === 'fight';
    for (const q of b.prongs) {
      if (q.alive && (x - b.x - q.ox) ** 2 + (y - b.y - q.oy) ** 2 < 18 * 18) { if (live && q.charge) crnJolt(b, q, dmg); else crnPing(b, x, y); return true; }
    }
    // (the flak guns are sunk into the roof: rounds pass over them, so they
    // never shield the outer lances behind them)
    if ((x - b.x) ** 2 + (y - b.y) ** 2 < CRN.CORE_R ** 2) { crnPing(b, x, y); return true; }
    return false;
  },

  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of b.prongs) if (q.alive && q.charge && Math.hypot(x - b.x - q.ox, y - b.y - q.oy) < r + 14) crnJolt(b, q, dmg);
  },

  damage() {},

  // the fort, its prongs and guns: on the ground, under the aircraft
  shadow(ctx, b) { crnDrawFort(ctx, b); },

  // beams, aim lines, charge rings, flashes
  draw(ctx, b) {
    const G = Game, L = b.lat;
    // the lattice: aim lines, then the beams
    if (b.state === 'fight' && (L.st === 'aim' || L.st === 'fire')) {
      const sw = crnSweep(b), end = L.dir * L.S;
      const live = b.prongs.filter(q => q.alive && !q.charge), mid = live[Math.floor(live.length / 2)];
      for (const q of live) {
        const a = q.base + sw, [ex, ey] = crnEye(b, q, a);
        // (they all sweep the same way: one set of chevrons says so)
        if (L.st === 'aim') drawSweepWarn(ctx, ex, ey, a, q.base + end, clamp(L.t / 0.3 + 0.3, 0.3, 1), { noChev: q !== mid });
        else {
          drawSweepWarn(ctx, ex, ey, a, q.base + end, 1, { firing: true, noChev: q !== mid });
          drawBeam(ctx, ex, ey, a, 1000, CRN.LAT_HW, 1, true);
        }
      }
    }
    // a prong charging at a bomber: the line to it, and how close it is to breaking
    for (const q of b.prongs) {
      if (!q.alive) continue;
      const px = b.x + q.ox, py = b.y + q.oy;
      if (q.charge && q.charge.e) {
        const e = q.charge.e, a = headingOf(e.x - px, e.y - py), [ex, ey] = crnEye(b, q, a);
        const len = Math.hypot(e.x - ex, e.y - ey), dur = q.charge.dur, u = q.charge.t / dur;
        drawAimLine(ctx, ex, ey, a, len, dur - q.charge.t < 0.6, 1);
        // the charge (red, filling) and the break (white, filling as you hit it)
        ctx.lineWidth = 3; ctx.strokeStyle = '#000'; ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.arc(px, py, 24, 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1; ctx.strokeStyle = PC.redHi; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(px, py, 24, -Math.PI / 2, -Math.PI / 2 + TAU * u); ctx.stroke();
        ctx.strokeStyle = PC.white; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px, py, 19, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(q.charge.dmg / CRN.BREAK, 0, 1)); ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5 + 0.5 * u;
        ctx.drawImage(SPR.glowO.img, ex - 10 - 8 * u, ey - 10 - 8 * u, 20 + 16 * u, 20 + 16 * u);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      if (q.zap > 0 && q.zapTo) {
        const [tx, ty] = q.zapTo, a = headingOf(tx - px, ty - py), [ex, ey] = crnEye(b, q, a);
        drawBeam(ctx, ex, ey, a, Math.hypot(tx - ex, ty - ey), 9, clamp(q.zap / 0.5, 0, 1), true);
      }
      if (q.flash > 0) drawSpr(ctx, SPR.crnProng, px, py, q.rot, 1, 0.8, 1, 'white');
    }
    for (const q of b.bast) {
      if (!q.alive) continue;
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; const mx = b.x + q.ox + dirX(q.rot) * 24, my = b.y + q.oy + dirY(q.rot) * 24; ctx.drawImage(SPR.glowY.img, mx - 12, my - 12, 24, 24); ctx.globalCompositeOperation = 'source-over'; }
      if (q.flash > 0) drawSpr(ctx, SPR.llHGun, b.x + q.ox, b.y + q.oy, q.rot, 1, 0.8, 1, 'white');
    }
    if (b.flash > 0) { ctx.globalAlpha = 0.5; ctx.fillStyle = PC.white; ctx.beginPath(); ctx.arc(b.x, b.y, 44, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  },

  // (the test pilot: a lance burning a bomber, else whatever it would shoot anyway)
  botAim(b) {
    const p = Game.player;
    const ch = b.prongs.find(q => q.alive && q.charge && b.y + q.oy < p.y - 60);
    return ch ? [b.x + ch.ox, b.y + ch.oy] : null;
  },

  // (seekers only go for a lance that's charging: nothing else there is worth a missile)
  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const q of b.prongs) if (q.alive && q.charge) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
  },
};

function crnFight(b, dt) {
  const G = Game, p = G.player, diff = G.diff, ph = b.ph2 ? 1 : 0;
  const cy = b.y + 24;
  // the Diadem: aimed fans, rings, and below half a three-armed spiral
  b.fanT -= dt;
  if (b.fanT <= 0) { b.fanT = CRN.FAN[ph] / diff; eFan(b.x, cy, aimFrom(b.x, cy), b.ph2 ? 7 : 5, b.ph2 ? 0.75 : 0.55, 230, SPR.bPink, 7); Sfx.eshot(); }
  b.ringT -= dt;
  if (b.ringT <= 0) {
    b.ringT = CRN.RING[ph] / diff;
    const n = b.ph2 ? 20 : 16, a0 = rand(0, TAU);
    for (let k = 0; k < n; k++) eShot(b.x, b.y, a0 + k * TAU / n, 150, SPR.bViolet, 7);
  }
  if (b.ph2) {
    b.spT -= dt;
    if (b.spT <= 0) { b.spT = CRN.SPIRAL / diff; b.spiral = 2.2; b.spA = rand(0, TAU); }
  }
  if (b.spiral > 0) {
    b.spiral -= dt; b.spGap -= dt;
    if (b.spGap <= 0) { b.spGap = 0.09; b.spA += 0.3; for (let k = 0; k < 3; k++) eShot(b.x, b.y, b.spA + k * TAU / 3, 170, SPR.bViolet, 6); }
  }
  // the bastion guns: aimed flak
  for (const q of b.bast) {
    if (!q.alive) continue;
    const gx = b.x + q.ox, gy = b.y + q.oy;
    q.rot = turnToward(q.rot, headingOf(p.x - gx, p.y - gy), 2.2 * dt);
    q.fireT -= dt;
    if (q.fireT <= 0 && p.y > gy + 40) {
      q.fireT = rand(CRN.FLAK[0], CRN.FLAK[1]) / diff; q.muzzle = 0.12;
      flakShell(gx + dirX(q.rot) * 24, gy + dirY(q.rot) * 24, clamp(p.x + rand(-30, 30), 10, W - 10), clamp(p.y + rand(-30, 20), 60, H - 10), 270, 8);
      Sfx.cannon();
    }
  }
  // the lances: idle ones turn to where the lattice will fire
  const L = b.lat;
  for (const q of b.prongs) {
    if (!q.alive) continue;
    if (q.charge) continue;
    const want = L.st === 'aim' || L.st === 'fire' ? q.base + crnSweep(b) : q.base;
    q.rot = turnToward(q.rot, want, 3 * dt);
  }
  crnLattice(b, dt);
  crnHammerTick(b, dt);
}

// the lattice: every lance at once, fanned out from the keep, sweeping
// together. Each pass goes one way (the warning shows which); a lattice of
// several passes doubles back, with a short warning between. Its settings
// are taken when it starts, so a lance going down mid-sweep doesn't jolt it.
function crnSweep(b) {
  const L = b.lat;
  if (L.st === 'aim') return -L.dir * L.S;
  if (L.st !== 'fire') return 0;
  const u = clamp(L.t / L.passT, 0, 1);
  return L.dir * L.S * (2 * u - 1);
}
function crnLattice(b, dt) {
  const G = Game, L = b.lat;
  L.t += dt;
  const live = b.prongs.filter(q => q.alive && !q.charge);
  if (L.st === 'idle') {
    if (L.t > L.next && live.length) {
      const E = crnEsc(b);
      Object.assign(L, { st: 'aim', t: 0, dir: -L.dir, S: E.sweep, passT: E.pass, n: E.passes, k: 0, aimT: E.aim });
      Sfx.lock(1);
      if (!G.flags.crnLat) { G.flags.crnLat = true; G.say('sand', "All its lances are lining up at once! They'll sweep across together. Get behind the line they start on!", 'tip'); }
    }
  } else if (L.st === 'aim') {
    if (L.t > (L.k ? L.aimT * 0.6 : L.aimT)) { L.st = 'fire'; L.t = 0; for (const q of b.prongs) q.once = null; Sfx.beamOn(); G.shake(4); }
  } else if (L.st === 'fire') {
    const sw = crnSweep(b);
    for (const q of live) {
      const a = q.base + sw, [ex, ey] = crnEye(b, q, a);
      burnLine(q, ex, ey, a, CRN.LAT_HW, dt, { dmg: CRN.LAT_DMG, tick: 0.14, len: 1000 });
    }
    if (L.t > L.passT) {
      // and back the other way, or done for now
      if (++L.k < L.n && live.length) { L.st = 'aim'; L.t = 0; L.dir = -L.dir; Sfx.lock(0.6); }
      else { L.st = 'idle'; L.t = 0; L.next = crnEsc(b).every / G.diff; }
    }
  }
}

// ---------------------------------------------------------------------------
// Hammer: one bomber at a time, up the screen from behind you. A lance
// charges at it; hit that lance hard enough (or kill it) and the bomber gets
// through and carpets the Wacht.
// ---------------------------------------------------------------------------
// Hammer: one bomber at a time, each laid on a lance no other bomber on its
// way in is after. From the second on, fighters dive on them (a pair, each
// half a kill, like any strike).
function crnHammerTick(b, dt) {
  const G = Game;
  b.hT -= dt;
  if (b.hT <= 0 && b.hLeft > 0) {
    const taken = G.crnHammer.filter(e => e.state === 'in' && !e.done).map(e => e.tgt);
    const free = b.prongs.filter(q => q.alive && !taken.includes(q));
    if (!free.length) b.hT = 1;
    else {
      const tgt = pick(free);
      b.hT = CRN.HAMMER_EVERY; b.hLeft--;
      const e = {
        x: clamp(b.x + tgt.ox + rand(-5, 5), 120, W - 120), y: H + 70, t: rand(0, 6), i: b.hN++, rot: 0,
        state: 'in', flash: 0, marked: false, next: 0, bombs: 0, tgt,
        escort: true, hp: CRN.HAMMER_HP, max: CRN.HAMMER_HP, onHurt: crnHammerHurt,
      };
      G.crnHammer.push(e);
      Sfx.flyby();
      if (b.hN === 1) G.say('hammer', "Hammer One, running in from the south. Keep those lances off me, Kestrel!", 'talk');
      else G.later(0.8, () => { if (e.state === 'in' && b.state === 'fight') crnHammerStrike(b, e); });
    }
  }
  // a fresh bomber in reach: the nearest free lance charges at it
  for (const e of G.crnHammer) {
    if (e.state !== 'in' || e.marked || e.y > 640) continue;
    e.marked = true;
    let q = null, bd = 1e9;
    for (const c of b.prongs) if (c.alive && !c.charge && c.stun <= 0) { const dd = Math.abs(b.x + c.ox - e.x); if (dd < bd) { bd = dd; q = c; } }
    if (!q) { e.clear = true; continue; }
    q.charge = { e, t: 0, dur: crnEsc(b).charge, dmg: 0 };
    Sfx.lock(1);
    if (!G.flags.crnLock) { G.flags.crnLock = true; G.say('tinker', "A lance is locking on Hammer! Hit that lance, Lead! Hit it hard!", 'tip'); }
  }
  // charges: broken, or fired
  for (const q of b.prongs) {
    const c = q.charge;
    if (!c) continue;
    if (c.e.state !== 'in') { q.charge = null; continue; }   // (the fighters got there first)
    if (!q.alive || c.dmg >= CRN.BREAK) {
      q.charge = null; q.stun = CRN.STUN; c.e.clear = true;
      if (q.alive) { hitSpark(b.x + q.ox, b.y + q.oy, PC.white); Sfx.zap(); }
      continue;
    }
    c.t += dt;
    const a = headingOf(c.e.x - b.x - q.ox, c.e.y - b.y - q.oy);
    q.rot = turnToward(q.rot, a, 4 * dt);
    if (c.t >= c.dur) {
      q.charge = null; q.zap = 0.5; q.zapTo = [c.e.x, c.e.y];
      crnHammerLost(b, c.e, CRN_HAMMER_LOST);
      Sfx.beamOn(); G.shake(5);
    }
  }
}
function crnHammerStrike(b, e) {
  const G = Game;
  strikeRun(e, 2, { kind: crnLeft(b) <= 3 ? 'sabre' : 'dart', dmg: STRIKE_HALF });
  if (!G.flags.crnStrike) { G.flags.crnStrike = true; G.say('juno', "Fighters diving on Hammer! Lead, get them off the bombers!", 'tip'); }
}
// (a strike's hits land here, not in hurtFriend's own handling)
function crnHammerHurt(e, dmg) {
  const b = Game.boss;
  e.hp -= dmg; e.flash = 0.12;
  if (e.hp <= 0.5) crnHammerLost(b && b.impl === CROWN ? b : null, e, CRN_HAMMER_SHOT);
}
function crnHammerLost(b, e, lines) {
  const G = Game;
  if (e.state !== 'in') return;
  e.state = 'down'; e.dead = true; e.hp = 0; e.downT = 1.6; e.spin = rand(-1.4, 1.4);
  explosion(e.x, e.y, 46); explosion(e.x - 24, e.y + 6, 28); explosion(e.x + 22, e.y - 4, 26);
  if (!b || b.state !== 'fight') return;
  G.say('hammer', lines[b.lostN++ % lines.length](crnName(e)), 'talk');
  // each bomber can take one lance: count what's left against what's standing
  const need = crnLeft(b), have = crnHammerLeft(b);
  if (have < need) crnFail(b);
  else if (have === need && !G.flags.crnSpare) {
    G.flags.crnSpare = true;
    G.later(1.2, () => { if (b.state === 'fight') G.say('hammer', have === 1 ? "Hammer Lead. That's the last of us, Kestrel. I'm coming in myself." : "Hammer Lead. No spares left, Kestrel. Every bomber I've got has to get through.", 'talk'); });
  }
}
// not enough of Hammer left to finish the Crown
function crnFail(b) {
  const G = Game;
  if (G.state !== 'play') return;
  G.outcome = 'lost'; G.state = 'dead'; G.endT = 6;
  G.failReason = 'Not enough of Hammer got through';
  G.radio.queue.length = 0; G.radio.cur = null;
  G.player.invuln = 99;
  G.say('hammer', "That's it, Kestrel. There isn't enough of Hammer left to finish the Crown.", 'brief');
  G.say('varga', "Kestrel, Varga. Break off. We can't take the Wacht with that thing standing. Come home.", 'brief');
  G.later(0.9, () => G.showBanner('MISSION FAILED', "Too few of Hammer's bombers got through", 3.6, PC.redHi));
  Sfx.music(null);
}
function crnHammerMove(b, dt) {
  const G = Game, B = G.crnHammer;
  for (let i = B.length - 1; i >= 0; i--) {
    const e = B[i];
    e.t += dt; e.flash -= dt;
    if (e.state === 'down') {
      e.downT -= dt; e.y -= 40 * dt; e.rot += e.spin * dt;
      if (chance(dt * 20)) FX.add({ kind: 'smoke', x: e.x + rand(-14, 14), y: e.y + rand(-10, 10), size: 7, grow: 16, life: 1.2, alpha: 0.6, layer: 'high' });
      if (e.downT <= 0) { explosion(e.x, e.y + 20, 50, { ground: true }); Terrain.decal(e.x, worldD(e.y + 20), 26, decalCrater(20)); B[i] = B[B.length - 1]; B.pop(); }
      continue;
    }
    e.y -= CRN.HSPEED * dt;
    if (e.hp < e.max && chance(dt * 16)) FX.add({ kind: 'smoke', x: e.x + rand(-20, 20), y: e.y + rand(-6, 10), size: 5, grow: 12, life: 0.9, alpha: 0.5, layer: 'high' });
    // through: the carpet goes down across the Wacht
    if (e.clear && b && b.impl === CROWN && b.state === 'fight') {
      if (!e.next) e.next = b.y + 150;
      while (e.y <= e.next && e.next > b.y - 150) {
        if (!e.bombs) {
          G.objectiveHit('hammer');
          G.say('hammer', CRN_HAMMER_THROUGH[b.thruN++ % CRN_HAMMER_THROUGH.length](crnName(e)), 'talk', 'crnThru');
        }
        G.crnBombs.push({ x: e.x + rand(-8, 8), y: e.y + 4, tx: e.x + rand(-16, 16), ty: e.next - 30, t: 0, dur: 0.55, tgt: e.tgt });
        e.next -= 26; e.bombs++;
      }
      if (e.bombs && e.next <= b.y - 150 && !e.done) {
        e.done = true;
        // (the carpet always finds its lance)
        if (e.tgt.alive) crnProngDie(b, e.tgt, false);
      }
    }
    if (e.y < -140) { B[i] = B[B.length - 1]; B.pop(); }
  }
  // the bombs
  const K = G.crnBombs;
  for (let i = K.length - 1; i >= 0; i--) {
    const k = K[i];
    k.t += dt;
    if (k.t < k.dur) continue;
    K[i] = K[K.length - 1]; K.pop();
    explosion(k.tx, k.ty, 34, { ground: true });
    Terrain.decal(k.tx, worldD(k.ty), 16, decalCrater(11));
    if (chance(0.4)) Sfx.explode(30);
    G.shake(3);
    if (b && b.impl === CROWN && b.state === 'fight') crnBombHit(b, k);
  }
}
// a bomb on its own lance takes it out; flak guns it lands on go too
function crnBombHit(b, k) {
  const q = k.tgt, r = CRN.BOMB_R;
  if (q && q.alive && Math.hypot(k.tx - b.x - q.ox, k.ty - b.y - q.oy) < r + 14) crnProngDie(b, q, false);
  if (b.state !== 'fight') return;
  for (const s of b.bast) if (s.alive && Math.hypot(k.tx - b.x - s.ox, k.ty - b.y - s.oy) < r + 16) crnBastDie(b, s, false);
}

// your rounds on a lance that's burning a bomber throw its aim
function crnJolt(b, q, dmg) {
  q.charge.dmg += dmg * 1.5; q.flash = 0.05;
}
// and anything else glances off
function crnPing(b, x, y) {
  const G = Game;
  if (b.pingT > 0) return;
  b.pingT = 0.09;
  hitSpark(x, y, PC.white); Sfx.ping();
  if (b.state === 'fight' && !G.flags.crnPing) {
    G.flags.crnPing = true;
    G.say('tinker', "Our guns won't scratch it, Lead! Leave the Crown to Hammer. Keep the lances and the fighters off them!", 'tip');
  }
}

function crnProngDie(b, q, quiet) {
  const G = Game;
  q.alive = false;
  if (q.charge) { q.charge.e.clear = true; q.charge = null; }
  const x = b.x + q.ox, y = b.y + q.oy;
  explosion(x, y, quiet ? 32 : 50, { ground: true });
  for (let k = 0; k < (quiet ? 10 : 22); k++) { const a = rand(0, TAU), sp = rand(60, quiet ? 200 : 300); FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, life: rand(0.2, 0.5), size: 1.5, color: PC.orange, layer: 'high' }); }
  if (quiet) return;
  explosion(x + rand(-16, 16), y + rand(-12, 12), 30, { ground: true });
  Terrain.decal(x, worldD(y), 22, decalCrater(18));
  G.smokers.push({ x, d: worldD(y), t: 40, rate: 0.12, size: 7, cd: 0 });
  G.shake(12); Sfx.explode(50);
  G.reward(x, y, 2500, 360);
  const left = crnLeft(b);
  if (!left) { crnDown(b); return; }
  // the rest take up its share: they sweep faster, wider and sooner
  if (left <= 2 && !b.ph2) { b.ph2 = true; b.spT = 2; }
  if (b.lat.st === 'idle') b.lat.next = Math.min(b.lat.next, b.lat.t + 2.5);
  const [who, text] = CRN_DOWN_LINES[left];
  G.later(1.6, () => { if (b.state === 'fight') G.say(who, text, 'talk', 'crnDown'); });   // (a newer count replaces one not yet said)
}
function crnBastDie(b, q, quiet) {
  const G = Game;
  q.alive = false;
  explosion(b.x + q.ox, b.y + q.oy, 34, { ground: true });
  if (quiet) return;
  G.reward(b.x + q.ox, b.y + q.oy, 1500, 220);
  if (!b.bast.some(c => c.alive) && !G.flags.crnBast) { G.flags.crnBast = true; G.say('tinker', "Hammer's flattened its flak guns while they were at it!", 'tip'); }
}

function crnDown(b) {
  const G = Game;
  b.state = 'dying'; b.dyingT = 3.4;
  for (const q of b.prongs) q.charge = null;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 14000, 2000);
  G.objectiveHit('boss');
  G.stats.airKills++;
  G.say('enemy', "The Crown! The Crown is burning! Wacht to all units, Wacht to all...", 'brief');
}

// the storm comes in off the sea, and Hohenwacht answers the terms
function hoCrownOut(G) {
  G.hoStormOn = true;
  for (const e of G.crnHammer) if (e.state === 'in') e.clear = false;
  const lines = [
    [0.6, 'tinker', "The Crown's down! Hammer, the Wacht is yours!", 'brief'],
    [1.0, 'control', "All stations, Control. Storm front off the Nordsee, moving fast. Hammer, abort and return to base. Nothing flies in that.", 'brief'],
    [1.4, 'enemy', "Command to Gyrfalcon. The storm is ours. Bring up the Mk2.", 'talk'],
    [1.8, 'varga', "Kestrel, Varga. Hohenwacht has answered our terms.", 'brief'],
    [2.2, 'varga', "They refuse. Come home, all of you, before the weather does.", 'brief'],
  ];
  for (const [t, who, text, kind] of lines) G.later(t, () => G.say(who, text, kind));
  const done = () => { if (G.state !== 'play') return; if (G.briefActive()) { G.later(0.4, done); return; } G.onBossKilled(); };
  G.later(3, done);
}

// a storm closing in: the light going, rain, the odd flash
function stormOverlay(ctx, k, t) {
  if (k <= 0.01) return;
  ctx.fillStyle = `rgba(22,26,32,${0.42 * k})`; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `rgba(170,180,190,${0.35 * k})`; ctx.lineWidth = 1.2;
  ctx.beginPath();
  const n = Math.floor(70 * k);
  for (let i = 0; i < n; i++) {
    const s = Math.sin(i * 91.7) * 9631.17, f = s - Math.floor(s);
    const x = ((f * W + t * 90 + i * 37) % (W + 80)) - 40, y = ((i * 131 + t * 900) % (H + 60)) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 22);
  }
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Boss loop: fighters across, Sabres and Kites from the top, supply runs
// ---------------------------------------------------------------------------
function hoLoop(G) {
  const seq = [
    { type: 'kite', xs: [180, 420] }, { type: 'cross', left: true, n: 6 }, { type: 'transport', x: 160, drop: 'repair', escorts: true },
    { type: 'sabre', xs: [150, 300, 450] }, { type: 'cross', left: false, n: 6 }, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true },
    { type: 'kite', xs: [150, 300, 450] }, { type: 'sabre', xs: [150, 450] }, { type: 'transport', x: 300, drop: 'ammoSpecial', escorts: true },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (G.state !== 'play' || !b || b.impl !== CROWN || b.state !== 'fight') return;
    runWave(seq[i++ % seq.length]);
    G.later(CRN.LOOP, next);
  };
  G.later(9, next);
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function hohenwachtScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(40, 'varga', "All Kestrel, Varga. This is Hohenwacht. Everyone we have is going in with you today.");
  brief(60, 'marrick', "Marrick. My bridges are on the Hohen, Kestrel. Keep the bombers off them and Holm's tanks get across.");
  brief(80, 'holm', "Holm. Once we're over, we go up the Ring boulevard. We'll need you overhead the whole way.");
  brief(100, 'sefa', "Dunmore, 3rd Airborne. We jump on the government quarter at noon. Leave us a sky to land in.");

  // --- the Hohen
  wave(1850, { type: 'cross', left: true, n: 6 });
  chat(1950, 'enemy', "Enemy aircraft over the Hohen! Every gun on the river, wake up!");
  wave(2150, { type: 'sabre', xs: [150, 450] });
  wave(2500, { type: 'kite', xs: [200, 400] });
  chat(2600, 'tinker', "Bridges ahead, Lead. Marrick's pontoons, either side of the blown span.");
  wave(2650, { type: 'gunbox', n: 2, x: 300 });
  wave(2800, { type: 'transport', x: 300, drop: 'repair', escorts: true });
  fn(HO.HOLD, hoHoldBegin);
  wave(3700, { type: 'sabre', xs: [150, 300, 450] });
  wave(4050, { type: 'cross', left: false, n: 8 });
  wave(4400, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(4600, { type: 'kite', xs: [150, 450] });

  // --- lull 1
  brief(HO.LULL1, 'holm', "We're across, all of it. Taking the Ring boulevard now. Stay over us, Kestrel.");
  brief(HO.LULL1 + 20, 'tinker', "Same as Breakthrough, Lead. Anything that drives into the tanks is theirs. Anything shooting at them is ours.");
  brief(HO.LULL1 + 40, 'juno', "Copy. I'll watch the rooftops.");
  fn(HO.COLUMN, hoColumnSpawn);

  // --- the Ring boulevard
  chat(6000, 'enemy', "Enemy armor on the Ring! Anti-tank teams to the boulevard!");
  wave(6200, { type: 'cross', left: true, n: 8 });
  wave(6600, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(7000, { type: 'sabre', xs: [150, 450] });
  wave(7400, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 3, hp: 100 });
  wave(7800, { type: 'kite', xs: [150, 450] });
  wave(8200, { type: 'transport', x: 160, drop: 'repair', escorts: true });
  wave(8350, { type: 'gunbox', n: 3, x: 300 });
  fn(HO.BRASK, hoBrask);
  wave(8800, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 3, hp: 100 });
  wave(9200, { type: 'cross', left: false, n: 8 });
  wave(9600, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  wave(10000, { type: 'sabre', xs: [150, 300, 450] });
  wave(10300, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 3, hp: 100 });
  wave(10500, { type: 'kite', xs: [200, 400] });

  // --- the column halts; lull 2
  brief(HO.HALT, 'holm', "This is as far as tanks go, Kestrel. Too narrow up ahead, and every window's a gun. We'll hold the boulevard.");
  fn(HO.HALT + 10, hoColumnHalt);
  brief(HO.LULL2, 'dustoff', "Dustoff One, down on the boulevard for Holm's wounded. Thanks for the quiet, Kestrel.");
  brief(HO.LULL2 + 20, 'sefa', "Dunmore. Jump light's on! 3rd Airborne, going in over the government quarter!");

  // --- the government quarter: the scroll slows (40 a second)
  fn(HO.QUARTER, G => { G.targetScroll = HO.SLOW; });
  fn(HO.DROP1, G => hoDrop(G, HO.PLAZA1));
  chat(12300, 'enemy', "Paratroopers in the quarter! All strongpoints, fire on the chutes!");
  wave(12450, { type: 'strike', kind: 'bomber', minY: 300, maxY: 640, wait: 4, hp: 100 });
  wave(12650, { type: 'cross', left: true, n: 6 });
  wave(12850, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(13050, { type: 'sabre', xs: [150, 450] });
  wave(13150, { type: 'gunbox', n: 2, x: 300 });
  wave(13250, { type: 'strike', kind: 'bomber', minY: 300, maxY: 640, wait: 4, hp: 100 });
  fn(HO.DROP2, G => { hoDrop(G, HO.PLAZA2); G.say('sefa', "Second wave's jumping! Into the north square, the lot of you!", 'talk'); });
  wave(13650, { type: 'kite', xs: [150, 450] });
  wave(13850, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [140, 460] });
  wave(14050, { type: 'transport', x: 300, drop: 'ammoSpecial', escorts: true });
  wave(14300, { type: 'strike', kind: 'bomber', minY: 300, maxY: 640, wait: 4, hp: 100 });
  wave(14500, { type: 'cross', left: false, n: 6 });
  wave(14700, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(14900, { type: 'sabre', xs: [150, 300, 450] });
  fn(HO.QEND, G => {
    G.targetScroll = SCROLL_SPEED; G.flags.hoQEnd = true;
    G.say('sefa', "The quarter's ours, near enough. The Wacht's straight ahead of you, Kestrel. Go on.", 'talk');
  });

  // --- lull 3: the Crown
  brief(HO.LULL3, 'sand', "Kestrel, Sand. The Crown is on the roof of the Wacht. Five lances round a core, and they fire straight up.");
  brief(HO.LULL3 + 20, 'hammer', "Hammer Lead. Nine bombers orbiting south of the city, Kestrel. We come up behind you one at a time, each one laid on a lance.");
  brief(HO.LULL3 + 40, 'varga', "Nothing you carry will crack that roof, Kestrel. Hammer's bombs will: every run that gets through takes out a lance. When one locks on a bomber, hit it hard and throw its aim.");

  // --- the last approach
  chat(16900, 'enemy', "Let them come. The Crown has them.");
  wave(17200, { type: 'cross', left: true, n: 8 });
  wave(17300, { type: 'sabre', xs: [150, 450] });
  wave(17600, { type: 'kite', xs: [150, 300, 450] });
  wave(17900, { type: 'transport', x: 160, drop: 'repair', escorts: true });
  wave(18200, { type: 'cross', left: false, n: 8 });
  wave(18500, { type: 'sabre', xs: [150, 300, 450] });
  chat(18900, 'enemy', "Wacht to all units. The Crown is awake.");
  brief(18960, 'tinker', "There's the Wacht, Lead. The Crown's on the roof, and Hammer's right behind us.");
  S.push({ d: HO.BOSS, boss: true });
  return S;
}

const HOHENWACHT_ZONES = [[0, 'The Hohen'], [HO.RIVER + 200, 'The north bank'], [HO.COLUMN, 'The Ring boulevard'], [HO.QUARTER, 'The government quarter'], [HO.LULL3, 'The Wacht']];
const HOHENWACHT_OBJECTIVES = [
  { id: 'bridges', label: "Keep Marrick's bridges standing", bonus: 300, protect: true, maxLoss: 2, hud: 'BRIDGES', until: 'hoAcross' },
  { id: 'armor', label: "Get Holm's armor up the Ring boulevard", bonus: 400, protect: true, total: 7, need: 4, hud: 'ARMOR', from: 'hoAcross', until: 'hoHalt' },
  { id: 'paras', label: 'Cover the 3rd Airborne in the quarter', bonus: 400, protect: true, total: 12, need: 8, hud: 'PARAS', from: 'hoHalt', until: 'hoQEnd' },
  { id: 'hammer', label: "Get Hammer's bombers through to the Wacht", bonus: 600, total: 5, need: 5 },
  { id: 'boss', label: 'Bring down the Crown', bonus: 1800, hidden: true, total: 1 },
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function hohenwachtInit(G) {
  act4Init(G);
  wingInit(G);
  // (Tinker has lines to the end)
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.4);
  ovFlightInit(G);
  G.ovFlight = G.ovFlight.filter(f => f.i === 0);   // Kestrel flies as three
  G.hoHold = null; G.hoColumn = false; G.hoHalt = false;
  G.hoPlanes = []; G.hoChutes = []; G.hoShells = [];
  G.hoStorm = 0; G.hoStormOn = false; G.crnSpawned = false; G.crnBombs = []; G.crnHammer = []; G.crnWreck = null;
}

function hohenwachtUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  hoArmorUpdate(G, dt);
  if (G.hoColumn && !G.hoHalt) armorClear(G);
  hoShellTick(G, dt);
  hoDropTick(G, dt);
  crnHammerMove(G.boss && G.boss.impl === CROWN ? G.boss : null, dt);
  for (const e of G.eBullets) if (e.llr && chance(G.dt * 30)) FX.add({ kind: 'smoke', x: e.x - e.vx * 0.02, y: e.y - e.vy * 0.02, size: 2.5, grow: 7, life: 0.5, alpha: 0.4, layer: 'low' });
  // the Wacht stands there before its fight begins
  if (!G.crnSpawned && G.rcam > HO.BOSS - 900) { G.crnSpawned = true; spawnCrown(G); }
  const b = G.boss;
  if (b && b.impl === CROWN && b.state === 'fight') {
    const L = b.lat;
    if (L.st === 'aim' || L.st === 'fire') {
      const sw = crnSweep(b), span = Math.abs(L.dir * L.S - sw) + 0.15;
      for (const q of b.prongs) if (q.alive && !q.charge) { const a = q.base + sw, [ex, ey] = crnEye(b, q, a); G.hazards.push({ sweep: true, x: ex, y: ey, ang: a, dir: L.dir, span }); }
    }
  }
  if (G.hoStormOn) G.hoStorm = Math.min(1, G.hoStorm + dt / 9);
}

function hohenwachtJumped(G, d) {
  if (d > HO.HOLD) { G.hoHold = { t: 0, done: true }; G.flags.hoAcross = true; }
  if (d > HO.COLUMN && d < HO.HALT && !G.hoColumn) hoColumnSpawn(G);
  if (d >= HO.HALT) { G.hoColumn = true; G.hoHalt = true; G.flags.hoHalt = true; }
  if (d >= HO.QEND) G.flags.hoQEnd = true;
  if (d >= HO.QUARTER && d < HO.QEND) G.targetScroll = G.scroll = HO.SLOW;
}

function hohenwachtStartBoss(G) {
  G.targetScroll = 0;
  if (!G.boss) { G.crnSpawned = true; spawnCrown(G); }
  const b = G.boss;
  b.state = 'arming'; b.armT = 0;
  G.showBanner('WARNING', 'The Crown', 3.4, PC.redHi);
  hoLoop(G);
}

function hohenwachtBar(G) {
  const b = G.boss;
  if (!b || b.impl !== CROWN || b.state === 'dying' || b.state === 'dormant') return null;
  return ['THE CROWN', crnLeft(b) / 5, `LANCES ${crnLeft(b)}/5 · HAMMER ${crnHammerLeft(b)}`];
}

function hohenwachtDrawGround(ctx, G) {
  if (G.crnWreck !== null) crnDrawWreck(ctx, G, CRN.X, groundY(G.crnWreck));
  for (const m of G.hoShells) nchDrawMarker(ctx, { x: m.x, y: groundY(m.d), r: m.r, t: m.t, dur: m.dur }, G);
}
function hohenwachtDrawSky(ctx, G) { ovDrawFlight(ctx, G, true); }
function hohenwachtDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  ovDrawFlight(ctx, G, false);
  hoDrawDrop(ctx, G);
  for (const k of G.crnBombs) { const u = k.t / k.dur; drawSpr(ctx, SPR.ironBomb, lerp(k.x, k.tx, u), lerp(k.y, k.ty, u), 0, 1 - u * 0.5); }
  for (const e of G.crnHammer) {
    drawSpr(ctx, SPR.rBomber, e.x + 30, e.y + 46, e.rot, 0.9, 0.25, 1, 'shadow');
    ovDrawBomber(ctx, e);
  }
  stormOverlay(ctx, G.hoStorm, G.t);
}

// ---------------------------------------------------------------------------
// Art (all nose-up)
// ---------------------------------------------------------------------------
// The Wacht once the Crown has burned: every lance and flak gun wrecked, the
// core a dark hole, still smoking. Hohenwacht leaves it so; Stormwake flies
// over it again.
function crnDrawWreck(ctx, G, x, y) {
  if (y < -260 || y > H + 260) return;
  drawSpr(ctx, SPR.crnFortWreck, x, y);
  for (const [bx, by] of CRN_BAST) drawSpr(ctx, SPR.llHGunWreck, x + bx, y + by, Math.PI);
  CRN_PRONGS.forEach((a, i) => drawPartWreck(ctx, x + CRN.R * Math.sin(a), y + CRN.R * Math.cos(a), 15, Math.PI - a, i + 2));
  // the core burned out: a dark hole, embers
  ctx.fillStyle = '#16110c'; ctx.beginPath(); ctx.arc(x, y, 18, 0, TAU); ctx.fill();
  if (chance(G.dt * 6)) smokePuff(x + rand(-40, 40), y + rand(-40, 40), rand(8, 14), { alpha: 0.35, layer: 'low' });
  if (chance(G.dt * 3)) FX.add({ kind: 'glow', spr: SPR.glowO, x: x + rand(-20, 20), y: y + rand(-20, 20), size: rand(6, 10), life: 0.5, alpha: 0.6, layer: 'low' });
}

function crnDrawFort(ctx, b) {
  drawSpr(ctx, SPR.crnFort, b.x, b.y);
  // the core: glowing harder as the fight goes on and as it fires
  const k = b.glow * (0.7 + 0.3 * Math.sin(b.t * 5)) * (b.ph2 ? 1.25 : 1);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = clamp(k, 0, 1);
  ctx.drawImage(SPR.glowO.img, b.x - 30, b.y - 30, 60, 60);
  ctx.globalAlpha = clamp(k * 0.8, 0, 1);
  ctx.drawImage((b.ph2 ? SPR.glowW : SPR.glowY).img, b.x - 16, b.y - 16, 32, 32);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const q of b.bast) drawSpr(ctx, q.alive ? SPR.llHGun : SPR.llHGunWreck, b.x + q.ox, b.y + q.oy, q.rot);
  for (const q of b.prongs) {
    const x = b.x + q.ox, y = b.y + q.oy;
    if (!q.alive) { drawPartWreck(ctx, x, y, 15, q.base, q.i + 2); continue; }
    drawSpr(ctx, SPR.crnProng, x, y, q.rot);
    if (q.glow > 0.05 || (b.lat.st === 'aim' && !q.charge)) {
      const gk = Math.max(q.glow, b.lat.st === 'aim' ? 0.6 : 0);
      const [ex, ey] = crnEye(b, q);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = gk;
      ctx.drawImage(SPR.glowO.img, ex - 9, ey - 9, 18, 18);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
}
