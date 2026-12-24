'use strict';
// ---------------------------------------------------------------------------
// Operation Ringrail (Act V, mission 31). The ring railway round Hohenwacht
// carries the capital's guns to wherever the Republic presses. All four of
// Kestrel fly it from the southern arc to the Kreuz junction: signal towers
// to wreck, freight trains to stop, armored trolleys and flak wagons on the
// line, the Hohen viaduct, the ring yards, and on the way the first sight of
// the city itself.
// Boss: the Ring Guard, three armored trains (Erz, Eisen and Stahl) on three
// lines that cross at the Kreuz. Each engine is armored until its cars are
// gone; each train lost makes the others faster and angrier.
// ---------------------------------------------------------------------------

const RRL = {
  RAIL0: 1300, TOWER1: 3700, TOWER2: 6000, SIGHT: 7100, RIVER: 10300, TOWER3: 12700,
  YARD0: 13400, TOWER4: 16100, YARD1: 17000, FORK: 18500, BOSS: 19400,
};
RRL.GEN_END = RRL.BOSS + 1700;
// the Kreuz: the three lines the Ring Guard runs on, in world (x, d). (On the
// two that run up the screen the engine's always the top end of its train, so
// from below you come to its cars first.)
const RG_TRACKS = {
  ring: { L: 1600, at: s => [-500 + s, RRL.BOSS + 640 + 58 * Math.sin(Math.PI * s / 1600)] },
  west: { L: 1700, at: s => [140 + 30 * Math.sin(s * 0.0037), RRL.BOSS - 450 + s] },
  east: { L: 1700, at: s => [462 + 30 * Math.sin(s * 0.0037 + 2), RRL.BOSS - 450 + s] },
};
const rgHead = (tr, s) => { const [x0, d0] = tr.at(s - 2), [x1, d1] = tr.at(s + 2); return headingOf(x1 - x0, -(d1 - d0)); };

const RR_STREETS = [[700, 1200, 1560, 1930, 2480], [6760, 7110, 7700, 8500, 9300, 9950], [10640, 11000, 11600, 12200, 12780, 13230]];      // the suburbs, the outskirts, the north bank
const RR_PLACES = [
  [], [[-1, 7110, 7315, 'park', 1], [-1, 7700, 7905, 'church0'], [-1, 9110, 9300, 'market'], [1, 8500, 8705, 'park']],
  [[-1, 10820, 11200, 'yard'], [-1, 11600, 11800, 'townhall'], [-1, 12200, 12390, 'park', 1]],
];
const RR_CITY = [[], [['ftower', 380, 8850], ['flak', 400, 9430], ['lance', 390, 9800]], [['flak', 420, 11400], ['sam', 440, 12080]]];
const RR_SPURS = [-76, -38, 38, 76];      // the ring yards' sidings, either side of the main line
const RR_FLAKTURM = [428, 13000];

Object.assign(KIT, {
  railplat(v) {     // a goods platform between two tracks under its long roof; v 1: a halt, open to the sky
    const L = v ? 110 : 118, w = v ? 9 : 13, r = new Relief(60, L + 60, { rot: this.a }); r.box(0, 0, w, L, 4, { top: MAT.concrete, tone: (x, y) => (Math.abs(x) > w / 2 - 1.6 ? 0.3 : ((y + 90) % 12) < 1 ? -0.16 : 0) });
    if (v) { r.box(0, 8, 6, 26, 12, { top: MAT.slate, wall: MAT.timber, tone: ribs(4) }); for (const y of [-40, 44]) r.box(0, y, 1.6, 1.6, 17, { top: MAT.white }); return r; }
    for (let y = -L / 2 + 8; y < L / 2; y += 17) r.box(0, y, 2, 2, 13, { top: MAT.dark });
    r.gable(0, 0, w + 3, L - 8, 14, 18, { top: v % 2 ? MAT.slate : MAT.tin, open: true, tone: (x, y) => ribs(5)(x, y) + (Math.abs(x) < 1.6 && ((y + 90) % 14) < 8 ? 0.5 : 0) });
    for (const [x, y] of [[-3, -L / 2 + 3], [3, L / 2 - 4]]) r.box(x, y, 4, 4, 9, { top: MAT.timber }); return r;
  },
  viaduct(v) {      // the masonry end of the Hohen viaduct, v long, along y: arches under a ballasted deck
    const r = new Relief(70, v + 60, { rot: this.a }); r.box(0, 0, 25, v, 13, { top: MAT.stone, wall: MAT.stone, tone: (x, y) => (Math.abs(x) > 10.5 ? 0.24 : Math.abs(x) > 9 ? -0.4 : -0.1), face: (u, z) => (z < 9 && Math.abs(u) < 8 ? -0.6 : 0) });
    for (const s of [-1, 1]) r.box(0, s * (v / 2 - 4), 34, 9, 15, { top: MAT.stone, wall: MAT.stone, tone: x => (Math.abs(x) < 9 ? -0.3 : 0.12) }); return r;
  },
});

// The ring from its southern arc: suburbs, farmland and the signal towers,
// the first of Hohenwacht, the viaduct, the north bank, the ring yards and
// the Kreuz. The line's on your left all the way, the road on your right.
function generateRingrail(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x41a6a11, stops: NORTH_STOPS, end: RRL.GEN_END, shade: shadeRingrail, paint: paintRingrail, cover: () => 0,
    road: { x: 510, amp: 16, from: -200, to: RRL.FORK + 150 },
    wood: d => 0.34 * (1 - smooth(640, 720, d)) + 0.36 * smooth(2500, 2700, d) * (1 - smooth(6600, 6750, d)) + 0.3 * smooth(9990, 10060, d) * (1 - smooth(10560, 10640, d)),
  }), { prop, patch, link } = T, road = m.roadX, A = d => Math.atan2(m.roadDX(d), 1);
  m.railX = d => 250 + 58 * Math.sin(d * 0.0011 + m.p2); m.railRot = d => headingOf(m.railX(d + 1) - m.railX(d - 1), -2); m.rail0 = 640; m.rail1 = RRL.FORK;
  const rail = m.railX, lean = d => Math.atan2(rail(d + 1) - rail(d - 1), 2), RV = RRL.RIVER;

  // ---- the lines: in from the west, up the arc, the yards' sidings, the Kreuz ----
  const curve = (P, n = 20) => { const L = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; L.push([u * u * P[0][0] + 2 * u * t * P[1][0] + t * t * P[2][0], u * u * P[0][1] + 2 * u * t * P[1][1] + t * t * P[2][1]]); } return L; };
  const yardK = d => smooth(RRL.YARD0, RRL.YARD0 + 300, d) * (1 - smooth(RRL.YARD1 - 300, RRL.YARD1, d)), siding = (a, b, off) => ({ x: d => rail(d) + off * smooth(a, a + 110, d) * (1 - smooth(b - 110, b, d)), d0: a, d1: b });
  const W0 = RG_TRACKS.west, E0 = RG_TRACKS.east, onLine = tr => d => tr.at(d - (RRL.BOSS - 450))[0], tw = RRL.TOWER4, ts = rail(tw) > 300 ? -76 : 76;      // (one siding stops either side of the signal tower)
  const rx = rail(RRL.FORK), forks = [W0, E0].map(t => curve([[rx, RRL.FORK - 4], [rx, RRL.FORK + 260], t.at(0)], 24)), ringLine = []; for (let s = 380; s <= 1240; s += 20) ringLine.push(RG_TRACKS.ring.at(s));
  m.curves = [curve([[-70, 60], [rail(500), 170], [rail(646), 646]]), ...forks, ringLine];
  m.tracks = [{ x: rail, d0: 640, d1: RRL.FORK }, siding(7760, 8660, 19), siding(3000, 3520, 19)];
  for (const off of RR_SPURS) { const x = d => rail(d) + off * yardK(d); if (off === ts) m.tracks.push({ x, d0: RRL.YARD0, d1: tw - 38 }, { x, d0: tw + 38, d1: RRL.YARD1 }); else m.tracks.push({ x, d0: RRL.YARD0, d1: RRL.YARD1 }); }
  m.buffers = [[rail(tw - 38) + ts, tw - 38, 1], [rail(tw + 38) + ts, tw + 38, -1]];
  for (const t of [W0, E0]) { const x = onLine(t), s = t === W0 ? -1 : 1, a = RRL.BOSS - 330, b = RRL.BOSS + 540; m.tracks.push({ x, d0: RRL.BOSS - 454, d1: RRL.GEN_END + 200 });
    for (const [o, e] of [[27, 0], [54, 60]]) m.tracks.push({ x: d => x(d) + s * o * smooth(a + e, a + e + 130, d) * (1 - smooth(b - e - 130, b - e, d)), d0: a + e, d1: b - e }); }
  m.crossings = RR_STREETS.flat().filter(d => d !== 13230);
  const onLines = (x, d, r) => (d > 640 && d < RRL.FORK && Math.abs(x - rail(d)) < 14 + r + (d > RRL.YARD0 && d < RRL.YARD1 ? 76 * yardK(d) : 0)) || (d > RRL.BOSS - 460 && m.tracks.some(t => d > t.d0 && d < t.d1 && Math.abs(x - t.x(d)) < 13 + r))
    || m.curves.some(L => d > Math.min(L[0][1], L[L.length - 1][1]) - 80 - r && d < Math.max(L[0][1], L[L.length - 1][1]) + 80 + r && distToPolyline(x, d, L) < 13 + r) || (d > 2980 && d < 3540 && Math.abs(x - rail(d) - 10) < 24 + r) || (d > 7740 && d < 8680 && Math.abs(x - rail(d) - 10) < 24 + r);
  m.reserve = (x, d, r) => onLines(x, d, r) || (Math.abs(d - RV) < 170 && Math.abs(x - rail(d)) < 26 + r) || (d > 10780 && d < 11240 && x > rail(d) && x < road(d));
  const west = (x, d, r) => x > rail(d) - 22 - r || onLines(x, d, r) || Math.abs(d - RV) < 100 + r, mid = (x, d, r) => x < rail(d) + 22 + r || x > road(d) - 24 - r || onLines(x, d, r);

  // ---- what stands by the line: signal towers, the flak tower ----
  for (const d of [RRL.TOWER1, RRL.TOWER2, RRL.TOWER3, tw]) { const x = clamp(rail(d) + (rail(d) > 300 ? -70 : 70), 40, W - 40); patch('cinder', x - 32, x + 32, d - 34, d + 32, { c: 7, n: 5 }); m.keep(x, d, 34); }
  for (const d of [700, 2000, 3100]) { const D = RRL.YARD0 + d; m.keep(clamp(rail(D) - 150, 50, W - 60), D, 44); }
  for (const [d, o] of [[1100, -130], [2700, 130]]) { const D = RRL.YARD0 + d; m.keep(clamp(rail(D) + o, 40, W - 40), D, 26); }

  // ---- the river, the viaduct, the road bridge, wharves along both banks ----
  m.brooks.push({ at: x => RV + 7 * Math.sin(x * 0.012 + m.p1) * smooth(20, 120, Math.abs(x - rail(RV))), hw: 78, open: 0 });
  prop('grandbridge', 190, 0, road(RV), RV, 40); m.roadGap = (x, d) => Math.abs(d - RV) < 84 && Math.abs(x - road(d)) < 15;
  for (const s of [-1, 1]) prop('viaduct', 58, lean(RV), rail(RV + s * 82), RV + s * 82);
  for (const [x, dd, v] of [[60, -48, 0], [400, 46, 3], [586, -44, 1]]) prop('barge', v, Math.PI / 2, x, RV + dd);
  for (const s of [-1, 1]) for (let x = 20; x < W; x += R.range(30, 52)) if (m.open(x, RV + s * 104, 8)) m.props.push({ k: 'oak', r: R.range(6, 9), v: R.int(0, 3), m: R.pick(['leaf', 'leafB', 'leafC']), x, d: RV + s * R.range(102, 116) });

  // ---- town: between the line and the road, and east of the road ----
  m.yardGun = [(m.railX(11010) + m.roadX(11010)) / 2, 11010]; m.keep(...m.yardGun, 40);      // where a super-heavy stands between road and rail
  RR_STREETS.forEach((streets, i) => {
    cityQuarter(m, R, T, {
      streets, places: RR_PLACES[i], guns: RR_CITY[i], half: 26, step: 195, xa: d => rail(d) + 24 + (d > 7700 && d < 8680 ? 22 : 0), hit: i ? () => 0.08 : () => 0.03, solid: i === 2 ? [[...RR_FLAKTURM, 44]] : [],
      fill: (B, R2) => (i === 0 ? R2.pick(['villas', 'villas', 'terraces']) : B.s < 0 && i === 1 && B.d0 > 7880 && B.d0 < 8600 ? 'works' : B.s > 0 ? R2.pick(['court', 'slabs', 'court', 'terraces']) : R2.pick(i === 1 ? ['court', 'terraces', 'court', 'slabs', 'villas'] : ['court', 'court', 'works', 'terraces'])),
      keep: (x, d, r) => onLines(x, d, r),
    });
    cityAvenue(m, R, T, streets[0] + 20, streets[streets.length - 1] - 10, { half: 26 });
    // west of the line: a level crossing at each street, railwaymen's terraces, their allotments
    streets.forEach((s, k) => {
      if (s === 13230) return; const n = streets[k + 1] ? Math.min(streets[k + 1], s + 420) : s + 90; link('setts', 15, rail(s) - 24, s, rail(s) + 26, s);
      const homes = k % 2 === 0, end = homes ? n : s + 60; terraceStreets(m, R, T, { d0: s - 58, d1: end, xa: () => -50, xb: d => rail(d) - 25, join: '', step: 122, ruin: i ? 0.14 : 0.03, more: west });
      if (!homes) for (let d = s + 70; d < n - 30; d += 34) for (let x = 6; x < rail(d) - 50; x += 46) if (m.open(x + 20, d + 14, 17)) { patch(R.pick(['veg', 'veg', 'lawn', 'veg', 'earth']), x + 1, x + 41, d + 1, d + 30, { c: 2, n: 1.5, seed: x & 3 }); if (R.chance(0.35)) prop('shedbox', R.int(0, 3), 0, x + 34, d + 22, 7); else if (R.chance(0.4)) landTree(m, R, x + 8, d + 22, R.range(5, 7), 0); }
    });
  });
  patch('concrete', RR_FLAKTURM[0] - 50, RR_FLAKTURM[0] + 50, RR_FLAKTURM[1] - 50, RR_FLAKTURM[1] + 50, { c: 8, n: 3, seed: 1 });
  for (const s of [-1, 1]) for (const d of [1740, 9620]) prop('railplat', 1, lean(d), rail(d) + s * 17, d);
  prop('signalbox', 0, 0, rail(7700) - 26, 7664, 12); prop('signalbox', 0, 0, rail(1930) - 26, 1966, 12); prop('signalbox', 0, 0, rail(11600) - 26, 11564, 12);
  for (let q = 0; q < 6; q++) if (q !== 3) prop('wagon', R.int(0, 3), lean(8060 + q * 38), rail(8060 + q * 38) + 19, 8060 + q * 38);

  // ---- farmland under the arc ----
  landVillage(m, R, T, { x: road, a: A, v0: 5180, v1: 5560, church: { s: 1, v: 5370, k: 1 }, fits: (x, d, r) => !onLines(x, d, r) });
  const inner = d => road(d) - rail(d) - 18;
  m.grids = [parcelGrid(R, { x: road, s: 1, d0: -60, d1: 660, n: 1 }), parcelGrid(R, { x: road, s: -1, d0: -60, d1: 660, n: 3 }),
    parcelGrid(R, { x: road, s: 1, d0: 2560, d1: 6700, n: 1, gaps: [[5160, 5580]] }), parcelGrid(R, { x: road, s: -1, d0: 2560, d1: 6700, n: 2, max: inner, gaps: [[5160, 5580]] }), parcelGrid(R, { x: rail, s: -1, d0: 2560, d1: 6700, u0: 17, n: 2 })];
  for (const [g, v] of [[3, 3560], [3, 4550], [2, 4900]]) { const G = m.grids[g], p = G.cols[0].ps.find(q => v >= q.v0 && v < q.v1); if (p && p.type !== 'village' && (g === 2 || inner(v) > 150) && Math.abs(v - RRL.TOWER1) > 120) landFarm(m, R, T, G, p, A); }

  // ---- the ring yards: platforms between the tracks, sheds, coal and stores either side ----
  for (let d = RRL.YARD0 + 480, i = 0; d < RRL.YARD1 - 460; d += 300, i++) for (const s of [-1, 1]) if (Math.abs(d - tw) > 110 && (i + (s > 0)) % 2 === 0) prop('railplat', 0, lean(d), rail(d) + s * 57, d);
  for (let d = RRL.YARD0 + 330, i = 0; d < RRL.YARD1 - 330; d += 150, i++) prop('lampmast', 0, 0, rail(d) + (i % 2 ? 19 : -19), d);
  const yardOut = d => (d > RRL.YARD0 && d < RRL.YARD1 ? 76 * yardK(d) : 0) + 20;
  for (const s of [-1, 1]) for (let d = RRL.YARD0 - 60; d < RRL.FORK - 160; d += 280) {
    if (d > RRL.YARD1 && d < RRL.YARD1 + 420) continue;      // (open ground, where the yard's armour draws up)
    const q = d + 140, L = { x0: s < 0 ? -20 : rail(q) + yardOut(q), x1: s < 0 ? rail(q) - yardOut(q) : road(q) - 24, d0: d, d1: d + 268 };
    fillLot(m, R, T, L, ['goods', 'longshed', 'stage', 'heap', 'warehouse', 'goods', 'coke', 'crane', 'office'], ['crates', 'lorry', 'drum', 'hut', 'crates', 'mast', 'shed', 'heap'], Math.max(1, Math.round((L.x1 - L.x0) / 60)), 7, s < 0 ? west : mid);
  }
  for (let d = RRL.YARD0 - 100; d < RRL.FORK; d += R.range(50, 88)) { const [k, vs, w, l] = PLANT[R.pick(['warehouse', 'office', 'block', 'goods', 'crates', 'lorry', 'hut', 'drum', 'factory'])]; T.build(k, R.int(0, vs - 1), 0, R.range(road(d) + 26 + w, 612), d, w, l, 2, (x, D, r) => x < road(D) + 24 + r || Math.abs(D - RRL.YARD1 - 300) < 90 + r); }

  // ---- the Kreuz: cinders, a signal box where the lines cross, old engines' leavings at the edges ----
  link('road', 20, road(RRL.FORK + 140), RRL.FORK + 140, 660, RRL.FORK + 220);
  { const K = RRL.BOSS; prop('signalbox', 0, 0, 300, K + 380, 22); prop('watertower', 0, 0, 300, K + 120, 16); prop('coalstage', 0, 0, 300, K - 230, 30);
    for (const [k, v, x, d, r] of [['goodsshed', 3, 22, K + 60, 40], ['goodsshed', 1, 576, K - 110, 40], ['longshed', 5, 20, K + 340, 50], ['longshed', 9, 580, K + 430, 50], ['goodsshed', 4, 576, K + 130, 40], ['works', 2, 34, K - 260, 40], ['factory', 1, 566, K - 330, 46], ['goodsshed', 0, 24, K + 520, 40]]) if (!onLines(x, d, 16)) prop(k, v, 0, x, d, r);
    prop('turntable', 0, 0, 300, K - 70, 34); for (const [x, d, v] of [[230, K + 170, 2], [372, K + 60, 5], [240, K + 470, 7], [380, K + 330, 1]]) prop('coalheap', v, 0, x, d, 24);
    patch('gravel', 210, 392, K - 130, K + 560, { c: 26, n: 26 });
    for (let d = RRL.FORK - 100; d < RRL.GEN_END; d += 62) for (let t = 0; t < 3; t++) { const x = R.range(20, W - 20), D = d + R.range(-20, 20), [k, vs, w, l] = PLANT[R.pick(['crates', 'drum', 'mast', 'hut', 'lorry', 'crates'])]; T.build(k, R.int(0, vs - 1), R.pick([0, Math.PI / 2]), x, D, w, l, 3, (X, Q, r) => onLines(X, Q, r) || T.onLink(X, Q, r)); } }

  // ---- what the raids have left, weeds, trees ----
  for (const [a, b, n] of [[2600, 6500, 24], [RRL.RIVER - 260, RRL.RIVER + 280, 6], [RRL.YARD0 - 100, RRL.YARD1 + 700, 20], [RRL.FORK, RRL.GEN_END, 26]]) for (let i = 0; i < n; i++) { const x = R.range(16, W - 16), d = R.range(a, b), r = R.range(7, 15); if (m.open(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2)) m.craters.push({ x, d, r, wet: R.chance(0.35) }); }
  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2));
  for (let d = RRL.YARD0 - 160; d < RRL.GEN_END; d += 15) for (let x = -8; x < W + 10; x += 15) { const X = x + R.range(-6, 6), D = d + R.range(-6, 6); if (R.chance(0.26) && Noise.at(X / 2.2 + 9, D / 2.2) > 0.56 && m.open(X, D, 6)) { if (R.chance(0.5)) prop('bush', R.int(0, 5), 0, X, D); else m.props.push({ k: 'oak', r: R.range(4, 7.5), v: R.int(0, 3), m: R.pick(['leaf', 'leafB', 'thorn']), x: X, d: D }); } }
  for (let d = 700; d < RRL.YARD0 - 40; d += 62) { const x = rail(d) - 21; if (T.isFree(x, d, 5) && !m.crossings.some(q => Math.abs(q - d) < 16) && Math.abs(d - RV) > 110) m.props.push({ k: 'telepole', v: 0, a: lean(d), x, d }); }
  northWoods(m, R, T, -20, 10660, { white: 0, mix: 0.7, mats: ['leaf', 'leafB', 'leafC'], rocks: null });
  return northDone(m, T, { road: (x, d) => ((d > 640 && d < 2520) || (d > 6700 && d < 13300) || d > RRL.YARD0 || (x - rail(d)) * (road(d) - rail(d)) < 0 ? 1e4 : road(d)) });
}
function* shadeRingrail(c) {
  const { m } = c;
  yield* northShade(c, {
    green: true,
    ground(P, o, x, d, n, gr, z) {
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, y = z * 0.8, k = smooth(RRL.YARD0 - 190, RRL.YARD0 - 60, d + (n - 0.5) * 60);
      if (cityGround(P, m, o, x, d, n, gr)) return;
      P.set(o, w > 0.52 ? [124 + y, 122 + y, 76 + y] : [102 + y, 109 + y, 62 + y]);
      if (k > 0) worksGround(P, o, x, d, n, gr, k);
      else if (d > 640) { const u = Math.abs(x - m.railX(d)); if (u < 26 + n * 14) P.tint(o, 98 + z, 90 + z, 72 + z, 0.75); }
    },
  });
}
function paintRingrail(g, c) {
  const { m, d0, d1, near } = c;
  roadDashes(g, c, m.roadX, -100, m.road1 - 20, d => m.roadGap(m.roadX(d), d));
  for (const L of m.curves) if (Math.max(L[0][1], L[L.length - 1][1]) + 90 > d0 && Math.min(L[0][1], L[L.length - 1][1]) - 90 < d1) drawTrack(g, L);
  for (const [x, d, s] of m.buffers) if (near(d, 12)) drawBuffer(g, x, d, s);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

const RR_ZONES = [
  [0, 'The southern arc'], [RRL.RAIL0, 'The ring railway'], [RRL.SIGHT - 300, 'Hohenwacht'], [RRL.RIVER - 300, 'The Hohen viaduct'],
  [RRL.YARD0 - 200, 'The ring yards'], [RRL.FORK - 200, 'The Kreuz'],
];
const RINGRAIL_OBJECTIVES = [
  { id: 'towers', label: 'Wreck the signal towers', bonus: 2500, frac: 1 },
  { id: 'trains', label: 'Stop the supply trains', bonus: 2000, total: 7, need: 5 },
  { id: 'viaduct', label: 'Drop the Hohen viaduct', bonus: 2000 },
];

// ---------------------------------------------------------------------------
// On the line: freight engines (they pull their cars until they're stopped),
// flak wagons, armored trolleys, the signal towers and the viaduct's span.
// ---------------------------------------------------------------------------
GROUND_TYPES.rrloco = { spr: 'loco', hp: 120, rect: [16, 57], score: 1500, credits: 220, size: 48, sh: 3, update: updateRrLoco };
GROUND_TYPES.rrflak = { spr: 'flakCar', turret: 'flakTurret', hp: 60, rect: [15, 42], score: 600, credits: 90, size: 34, sh: 3, turn: 3, fire: fireRrFlak };
GROUND_TYPES.rrcart = { spr: 'rrCart', turret: 'rrCartGun', hp: 44, rect: [12, 20], score: 500, credits: 80, size: 26, sh: 2, turn: 2.6, ml: 14, update: updateRrCart, fire: fireRrCart };
GROUND_TYPES.rrtower = { spr: 'rrTower', hp: 130, rect: [24, 20], score: 1200, credits: 180, size: 44, sh: 8, onKill: o => rrTowerDown(o) };
GROUND_TYPES.rrspan = { spr: 'rrSpan', hp: 420, rect: [14, 56], score: 3000, credits: 400, size: 70, sh: 0, onKill: o => rrSpanDown(o) };

// a freight train: an engine pulling (or pushing) its cars along the ring
function rrSpawnTrain(w) {
  const G = Game, m = G.map;
  const cars = w.cars || ['boxcar', 'tankcar', 'rrflak', 'boxcar'];
  // (one you overtake starts with its last car just out of sight)
  const dir = w.dir || -1, d = G.rcam + H + (dir < 0 ? 200 : 150 + 82 * (cars.length - 1));
  const loco = makeGround('rrloco', m.railX(d), d, { dir, speed: w.speed || (dir < 0 ? 34 : 24), tag: 'trains', cars: [], active: false });
  cars.forEach((k, i) => {
    const off = (dir < 0 ? 1 : -1) * (100 + i * 82);
    const car = makeGround(k, m.railX(d + off), d + off, { offD: off, train: loco });
    loco.cars.push(car);
  });
  G.ground.push(loco, ...loco.cars);
}
WAVE_TYPES.rrtrain = (w, at) => at(0, () => rrSpawnTrain(w));

function updateRrLoco(o, dt) {
  const G = Game, m = G.map;
  o.d += o.dir * o.speed * dt;
  o.x = m.railX(o.d); o.rot = m.railRot(o.d) + (o.dir < 0 ? Math.PI : 0);
  o.sx = o.x; o.sy = groundY(o.d);
  for (const c of o.cars) {
    if (c.dead) continue;
    c.d = o.d + c.offD; c.x = m.railX(c.d); c.rot = m.railRot(c.d);
  }
  if (chance(dt * 9)) smokePuff(o.sx + dirX(o.rot) * 30, o.sy + dirY(o.rot) * 30, rand(6, 10), { layer: 'low', alpha: 0.45, vy: 16 });
  if (!G.flags.rrTrainSeen && o.sy > 40 && o.sy < H - 100) {
    G.flags.rrTrainSeen = true;
    G.say('tinker', "Train on the ring, Lead! Hit the engine and the whole thing stops dead.", 'tip');
  }
  return false;
}

function fireRrFlak(o, dt, aim) {
  o.fireT -= dt;
  if (o.fireT > 0) return;
  const p = Game.player;
  o.fireT = rand(2.6, 3.4) / Game.diff; o.muzzle = 0.1;
  flakShell(o.sx + dirX(o.trot) * 16, o.sy + dirY(o.trot) * 16, p.x + rand(-40, 40), p.y + rand(-50, 20), 260, 8);
  Sfx.cannon();
}

// the trolley runs down the line at you, firing
function updateRrCart(o, dt) {
  const m = Game.map;
  o.d -= (o.speed || 46) * dt;
  o.x = m.railX(o.d); o.rot = m.railRot(o.d) + Math.PI;
  o.sx = o.x; o.sy = groundY(o.d);
  return true;
}
function fireRrCart(o, dt, aim) {
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.1; o.muzzle = 0.05;
      eShot(o.sx + dirX(o.trot) * 14, o.sy + dirY(o.trot) * 14, o.trot + rand(-0.05, 0.05), 230, SPR.bOrange, 5);
      Sfx.eshot();
    }
    return;
  }
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.25 || o.sy > Game.player.y - 40) return;
  o.fireT = rand(1.8, 2.4) / Game.diff; o.burst = 4; o.burstT = 0;
}

function rrTowerDown(o) {
  const G = Game;
  explosion(o.sx, o.sy, 46, { ground: true });
  for (let i = 0; i < 10; i++) FX.add({ kind: 'spark', spr: SPR.glowY, x: o.sx, y: o.sy, vx: rand(-120, 120), vy: rand(-120, 120), size: 2, life: 0.6, alpha: 0.9 });
  const n = (G.rrTowers = (G.rrTowers || 0) + 1);
  const lines = [
    ['tinker', "Signal tower's down. That's one break in the ring!"],
    ['juno', "Two towers out. They'll be routing trains by hand now."],
    ['pip', "Three! The whole southern arc's gone dark, Lead!"],
    ['varga', "That's the last of them, Kestrel. The ring is cut."],
  ];
  const [who, text] = lines[Math.min(n, 4) - 1];
  G.later(0.4, () => G.say(who, text, 'talk'));
}

function rrSpanDown(o) {
  const G = Game;
  for (let i = 0; i < 6; i++) G.later(i * 0.12, () => explosion(o.sx + rand(-12, 12), o.sy + rand(-50, 50), rand(26, 40), { ground: true }));
  Terrain.decal(o.x, o.d, 70, (g, x, y) => {
    g.fillStyle = '#2b3c3e'; g.fillRect(x - 16, y - 34, 32, 68);
    g.fillStyle = '#5c5d55'; for (let i = 0; i < 8; i++) g.fillRect(x - 14 + rand(0, 26), y - 30 + rand(0, 60), rand(4, 8), rand(3, 6));
  });
  for (let i = 0; i < 12; i++) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx + rand(-20, 20), y: o.sy + rand(-50, 50), vy: -rand(10, 40), size: rand(8, 14), grow: 26, life: 1.4, alpha: 0.5, layer: 'low' });
  G.shake(12);
  G.later(0.8, () => G.say('varga', "The viaduct's in the river. Nothing crosses the Hohen on that line any time soon. Good.", 'talk'));
}

function placeRingrail(m, seed) {
  const R = makeRng(seed ^ 0x41ac1e);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  const HARD = { aa: 18, bunker: 30, flak: 45, sam: 20, atgun: 44 }, hard = (kind, opts) => Object.assign(HARD[kind] ? { hp: HARD[kind] } : {}, opts);
  const put = (kind, x, d, opts = {}) => digIn(kind, x, d + R.range(-14, 14), hard(kind, opts));
  for (const [k, x, d, o] of m.guns) { add(k, x, d, hard(k, o)); reserve(x, d, 26); }
  const guns = L => L.forEach(([kind, x, d, opts]) => put(kind, x, d, opts));
  const side = (d, off) => clamp(m.railX(d) + off, 40, W - 40);
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6 }));
  const tower = d => { const x = side(d, m.railX(d) > 300 ? -70 : 70); add('rrtower', x, d, { tag: 'towers' }); reserve(x, d, 34); };
  const parked = (d0, off, kinds) => kinds.forEach((k, i) => {
    const d = d0 + i * 82, x = m.railX(d) + off;
    add(k, x, d, { rot: m.railRot(d) });
  });

  // --- the southern arc: suburbs, then the line out across the fields
  guns([['aa', 380, 2750], ['flak', 140, 2950], ['sam', 420, 3200], ['bunker', 120, 3450]]);
  tower(RRL.TOWER1);
  guns([['ftower', side(3900, -120), 3950], ['aa', 440, 4300], ['lance', side(4600, 110), 4600], ['flak', 120, 4900],
    ['sam', 430, 5300], ['ftower', side(5600, 120), 5600], ['aa', 140, 5800]]);
  tower(RRL.TOWER2);
  column(4200, ['tank', 'htank', 'truck', 'ripsaw']);
  // super-heavies out in the fields, abreast across the line, coming at you
  armorLine(place, R, RRL.TOWER2 + 250, 5, { warded: [2], advance: true });
  // --- the outskirts: the first sight of the city
  guns([['sam', 140, 9150], ['aa', 130, 9600], ['ftower', 140, 9950]]);
  column(9000, ['wtank', 'truck', 'htank', 'ripsaw']);
  // --- the Hohen viaduct and its guns
  const vx = m.railX(RRL.RIVER);
  add('rrspan', vx, RRL.RIVER, { tag: 'viaduct', rot: m.railRot(RRL.RIVER) }); reserve(vx, RRL.RIVER, 70);
  for (const [dx, dd] of [[-90, -150], [90, -150], [-90, 150], [90, 150]]) put('flak', vx + dx, RRL.RIVER + dd);
  guns([['aa', vx - 140, RRL.RIVER - 220], ['aa', vx + 140, RRL.RIVER + 220], ['sam', 470, RRL.RIVER + 260], ['bunker', vx + 60, RRL.RIVER + 320]]);
  // --- the northern arc
  guns([['ftower', 130, 11000], ['lance', 130, 11800], ['aa', 150, 12400]]);
  tower(RRL.TOWER3);
  add('flakturm', ...RR_FLAKTURM); reserve(...RR_FLAKTURM, 40);
  column(11500, ['wtank', 'aegis', 'htank', 'truck']);
  placeMammoth(digIn, 130, 10900, true); placeMammoth(add, m.yardGun[0], 11010);
  // --- the ring yards: parked trains (the tank wagons go up together), sheds, flak
  parked(RRL.YARD0 + 500, -76, ['tankcar', 'tankcar', 'tankcar', 'boxcar']);
  parked(RRL.YARD0 + 900, 38, ['boxcar', 'flatcar', 'tankcar', 'tankcar', 'tankcar']);
  parked(RRL.YARD0 + 1600, 76, ['tankcar', 'tankcar', 'boxcar', 'boxcar']);
  parked(RRL.YARD0 + 2200, -38, ['flatcar', 'tankcar', 'tankcar', 'tankcar']);
  parked(RRL.YARD0 + 2900, -76, ['boxcar', 'tankcar', 'tankcar', 'flatcar']);
  for (const [off, d] of [[38, RRL.YARD0 + 900], [-38, RRL.YARD0 + 1300], [76, RRL.YARD0 + 2400], [-76, RRL.YARD0 + 3300]]) add('rrflak', m.railX(d) + off, d, { rot: m.railRot(d) });
  for (const d of [RRL.YARD0 + 700, RRL.YARD0 + 2000, RRL.YARD0 + 3100]) add('shed', clamp(m.railX(d) - 150, 50, W - 60), d, { rot: 0 });
  add('wtower', clamp(m.railX(RRL.YARD0 + 1100) - 130, 40, W - 40), RRL.YARD0 + 1100);
  add('wtower', clamp(m.railX(RRL.YARD0 + 2700) + 130, 40, W - 40), RRL.YARD0 + 2700);
  tower(RRL.TOWER4);
  guns([['ftower', 520, RRL.YARD0 + 1000], ['sam', 520, RRL.YARD0 + 1500], ['aa', 520, RRL.YARD0 + 2300], ['ftower', 520, RRL.YARD0 + 3200]]);
  // the yards' guard: Mammoths drawn up across the throat of the yard
  armorLine(place, R, RRL.YARD1 + 300, 4, { warded: [0, 3] });
  // --- the Kreuz
  guns([['flak', 120, RRL.FORK - 400], ['ftower', 480, RRL.FORK - 200], ['sam', 300, RRL.FORK + 100], ['aa', 470, RRL.FORK + 400]]);
  return finish();
}

// ---------------------------------------------------------------------------
function ringrailScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, the ring railway is how Hohenwacht moves its guns. Every time Holm leans on the line, a train full of flak turns up in front of him.");
  brief(40, 'varga', "Cut it. Signal towers, trains, the viaduct over the Hohen. All four of you, all the way round to the Kreuz.");
  brief(50, 'pip', "Kestrel Four, in. Bram painted a sparrow on my nose last night, Lead. For luck.");
  brief(60, 'juno', "He painted it so I can find you in a furball, Pip. Stay where I can see it.");
  // --- the southern arc
  chat(1900, 'enemy', 'Ring control, south arc. Enemy fighters over the line. Four of them. Hold all traffic.');
  wave(2200, { type: 'cross', left: true, n: 8 });
  wave(2400, { type: 'sabre', xs: [150, 300, 450] });
  wave(2600, { type: 'rrtrain', dir: -1, cars: ['boxcar', 'rrflak', 'tankcar', 'boxcar'] });
  wave(2800, { type: 'swarm', n: 10, x: 420 });
  wave(3050, { type: 'kite', xs: [150, 300, 450] });
  wave(3300, { type: 'uturn', left: false, n: 8 });
  wave(3500, { type: 'rrcart', x: 0 });
  wave(3700, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(3950, { type: 'vulture', xs: [200, 400] });
  wave(4150, { type: 'rrtrain', dir: 1, cars: ['tankcar', 'tankcar', 'rrflak', 'tankcar'] });
  wave(4350, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(4600, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4800, { type: 'swarm', n: 12, x: 300 });
  wave(5000, { type: 'rrcart', x: 0 });
  wave(5150, { type: 'kite', xs: [150, 300, 450] });
  wave(5350, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(5550, { type: 'rrtrain', dir: -1, cars: ['boxcar', 'boxcar', 'rrflak', 'flatcar'] });
  wave(5800, { type: 'cross', left: false, n: 8 });
  // --- a lull: the first sight of the city
  brief(6650, 'tinker', "Lead, look right. Past the terraces. That's Hohenwacht.");
  brief(6660, 'pip', "It's just... a city. There's washing on the lines. Somebody's got a garden on a roof.");
  brief(6670, 'juno', "Somebody always does, Pip. Eyes on the guns.");
  brief(6680, 'varga', "That's as close as you go today, Kestrel. Keep to the ring.");
  wave(8300, { type: 'sabre', xs: [150, 300, 450] });
  chat(8450, 'enemy', 'Ring control, all trains north of the Hohen: hold at signals. Fighters on the viaduct approach.');
  wave(8500, { type: 'rrtrain', dir: -1, cars: ['rrflak', 'boxcar', 'tankcar', 'tankcar', 'rrflak'] });
  wave(8700, { type: 'swarm', n: 10, x: 420 });
  wave(8900, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(9100, { type: 'kite', xs: [150, 300, 450] });
  wave(9300, { type: 'rrcart', x: 0 });
  wave(9500, { type: 'uturn', left: true, n: 8 });
  chat(9650, 'tinker', "Viaduct coming up, Lead. Put the middle span in the river and we cut the ring in two.");
  wave(9800, { type: 'vulture', xs: [200, 400] });
  wave(10050, { type: 'cross', left: true, n: 8 });
  wave(10150, { type: 'gunbox', n: 2, x: 300 });   // (once the mammoths below are well on screen)
  wave(10300, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(10500, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(10700, { type: 'rrtrain', dir: 1, cars: ['boxcar', 'rrflak', 'boxcar', 'tankcar'] });
  wave(10900, { type: 'swarm', n: 12, x: 300 });
  wave(11150, { type: 'kite', xs: [150, 300, 450] });
  wave(11350, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(11550, { type: 'rrcart', x: 0 });
  wave(11750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(11950, { type: 'vulture', xs: [200, 400] });
  wave(12150, { type: 'cross', left: false, n: 8 });
  wave(12350, { type: 'sabre', xs: [150, 300, 450] });
  // --- a lull before the yards
  brief(12700, 'pip', "Lead? When this is over... do you think they'd ever let me lead a flight? Not now. Someday.");
  brief(12710, 'tinker', "Ask again after the war, kid.");
  wave(14000, { type: 'swarm', n: 12, x: 420 });
  chat(14150, 'enemy', 'Ring yards, Ring yards! Get the tank trains out! Move them, move them!');
  wave(14200, { type: 'rrtrain', dir: -1, cars: ['tankcar', 'tankcar', 'tankcar', 'rrflak', 'tankcar'] });
  wave(14300, { type: 'gunbox', n: 3, x: 300 });
  wave(14400, { type: 'kite', xs: [150, 300, 450] });
  wave(14600, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(14800, { type: 'rrcart', x: 0 });
  wave(15000, { type: 'vulture', xs: [200, 400] });
  wave(15200, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(15400, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(15600, { type: 'uturn', left: false, n: 8 });
  wave(15800, { type: 'rrtrain', dir: 1, cars: ['rrflak', 'tankcar', 'tankcar', 'boxcar'] });
  wave(16000, { type: 'swarm', n: 12, x: 300 });
  wave(16250, { type: 'kite', xs: [150, 300, 450] });
  wave(16450, { type: 'rrcart', x: 0 });
  wave(16650, { type: 'cross', left: true, n: 8 });
  wave(16850, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(17050, { type: 'sabre', xs: [150, 300, 450] });
  // --- the Kreuz
  chat(17700, 'enemy', 'Ring Guard, Ring Guard. All three trains to the Kreuz. Erz, Eisen, Stahl. Box them in.');
  brief(18200, 'tinker', "Three armored trains coming for the junction, Lead. Three lines, and they cross in the middle.");
  brief(18210, 'juno', "Pip and I will keep the fighters off you, Lead. Trains are yours.");
  S.push({ d: RRL.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}
WAVE_TYPES.rrcart = (w, at) => at(0, () => {
  const G = Game, d = G.rcam + H + 120;
  G.ground.push(makeGround('rrcart', G.map.railX(d), d, { speed: w.speed || 46 }));
});

// ---------------------------------------------------------------------------
// The Ring Guard. Three armored trains on the three lines of the Kreuz:
// Erz on the ring across the top, Eisen up the west line, Stahl down the
// east. Each runs in, stops and fights, runs on out of sight, and comes back
// the other way, pushing its cars. Trains wait at the crossings for each
// other. An engine is armored until its three cars are gone; then it fights
// back itself. Each train wrecked makes the others faster and angrier.
// ---------------------------------------------------------------------------
const RG = { CAR: 340, ENGINE: 600, SPEED: 72, OFF: [-108, -200, -292], RAGE: 0.25 };
const RG_DEFS = [
  { id: 'erz', name: 'ERZ', track: 'ring', cars: ['gun', 'flak', 'gun'], stripe: '#c79a2e', enter: 0 },
  { id: 'eisen', name: 'EISEN', track: 'west', cars: ['rocket', 'gun', 'missile'], stripe: '#8fb8c9', enter: 6 },
  { id: 'stahl', name: 'STAHL', track: 'east', cars: ['flak', 'lance', 'flak'], stripe: '#a3421f', enter: 12, top: true },
];
const RG_CAR = {
  gun: { spr: 'gunCar', tur: 'trainCannon', cd: 2.6 },
  flak: { spr: 'flakCar', tur: 'flakTurret', cd: 3.0 },
  missile: { spr: 'missileCar', tur: 'samLauncher', cd: 4.6 },
  rocket: { spr: 'missileCar', tur: 'rrRocketRack', cd: 3.2 },
  lance: { spr: 'rrLanceCar', tur: 'rrLanceHead', cd: 4.4 },
};

function spawnRingGuard(G) {
  const trains = RG_DEFS.map(def => {
    const tr = RG_TRACKS[def.track];
    const t = {
      def, tr, s: def.top ? tr.L - 40 : 300, dir: def.top ? -1 : 1, st: 'wait', wait: def.enter + 0.5, leg: 0, target: 0, dead: false, wreckT: 0, rage: 1,
      engine: { kind: 'engine', hp: RG.ENGINE, max: RG.ENGINE, alive: true, flash: 0, off: 0, hw: 16, hl: 60, fanT: 2, fanK: 0 },
      cars: def.cars.map((k, i) => ({ kind: k, hp: RG.CAR, max: RG.CAR, alive: true, flash: 0, off: RG.OFF[i], hw: 15, hl: 44, cd: rand(1, 2.5), trot: Math.PI, muzzle: 0, beam: null })),
    };
    t.parts = [t.engine, ...t.cars];
    for (const q of t.parts) { q.train = t; q.x = -999; q.y = -999; q.rot = 0; }
    return t;
  });
  // where the lines cross, in each line's own measure
  const cross = [];
  for (const [a, b] of [['ring', 'west'], ['ring', 'east']]) {
    let best = [1e9, 0, 0];
    for (let sa = 0; sa < RG_TRACKS[a].L; sa += 6) {
      const [ax, ad] = RG_TRACKS[a].at(sa);
      for (let sb = 0; sb < RG_TRACKS[b].L; sb += 6) {
        const [bx, bd] = RG_TRACKS[b].at(sb), dd = (ax - bx) ** 2 + (ad - bd) ** 2;
        if (dd < best[0]) best = [dd, sa, sb];
      }
    }
    cross.push({ a, sa: best[1], b, sb: best[2] });
  }
  G.boss = { impl: RINGGUARD, x: W / 2, y: H / 2, t: 0, state: 'enter', hp: 1, maxHp: 1, flash: 0, noBump: true, trains, cross, said: {}, dyingT: 0 };
  for (const t of trains) rgPlace(t);
}

// a train's span along its line, and where each piece of it is
const rgSpan = (t, s = t.s) => [s + RG.OFF[2] - 50, s + 66];
function rgPlace(t) {
  for (const q of t.parts) {
    const s = t.s + q.off, [x, d] = t.tr.at(s);
    q.x = x; q.y = groundY(d); q.rot = rgHead(t.tr, s);
  }
}
const rgOnScreen = q => q.x > 12 && q.x < W - 12 && q.y > 24 && q.y < H - 30;

// may this train move to s without fouling a crossing someone else is on?
function rgFree(b, t, s) {
  const [n0, n1] = rgSpan(t, s), [o0, o1] = rgSpan(t);
  for (const c of b.cross) {
    const mine = c.a === t.def.track ? c.sa : c.b === t.def.track ? c.sb : null;
    if (mine === null) continue;
    const entering = n1 > mine - 26 && n0 < mine + 26 && !(o1 > mine - 26 && o0 < mine + 26);
    if (!entering) continue;
    const otherTrack = c.a === t.def.track ? c.b : c.a, theirs = c.a === t.def.track ? c.sb : c.sa;
    for (const u of b.trains) {
      if (u === t || u.def.track !== otherTrack || u.dead && u.wreckT <= 0) continue;
      const [u0, u1] = rgSpan(u);
      if (u1 > theirs - 30 && u0 < theirs + 30) return false;
    }
  }
  return true;
}

// where a train goes next: in to a stop on screen, then on out of sight, and back
function rgNextLeg(t) {
  const tr = t.tr, lo = 300, hi = tr.L - 40;
  // the stretch where most of the train is in view
  const vis = [];
  for (let s = lo; s <= hi; s += 20) { const [x, d] = tr.at(s), y = groundY(d); if (x > 90 && x < W - 90 && y > 110 && y < H - 160) vis.push(s); }
  const v0 = vis.length ? vis[0] : (lo + hi) / 2, v1 = vis.length ? vis[vis.length - 1] : (lo + hi) / 2;
  t.leg++;
  if (t.leg % 2) {   // a stop in view, on the way across
    t.target = t.dir > 0 ? rand(lerp(v0, v1, 0.35), v1) : rand(v0, lerp(v0, v1, 0.65));
  } else {           // run on out the far side, and come back the other way after
    t.target = t.dir > 0 ? hi : lo;
  }
}

function rgTrainTick(G, b, t, dt) {
  if (t.dead) {
    if (t.wreckT > 0) {
      t.wreckT -= dt;
      if (chance(dt * 12)) { const q = pick(t.parts); explosion(q.x + rand(-12, 12), q.y + rand(-30, 30), rand(16, 28), { ground: true }); }
      if (t.wreckT <= 0) rgWreckDone(G, b, t);
    }
    return;
  }
  const sp = RG.SPEED * t.rage * (0.8 + 0.2 * Math.min(1, G.diff));
  if (t.st === 'wait') {
    t.wait -= dt;
    if (t.wait <= 0) { t.st = 'run'; rgNextLeg(t); }
  } else {
    const ds = Math.sign(t.target - t.s) * Math.min(Math.abs(t.target - t.s), sp * dt);
    if (ds && rgFree(b, t, t.s + ds)) t.s += ds;
    if (Math.abs(t.target - t.s) < 0.5) {
      t.st = 'wait';
      const atEnd = t.s <= 301 || t.s >= t.tr.L - 41;
      t.wait = atEnd ? rand(1.4, 2.4) / t.rage : rand(1.6, 2.6);
      if (atEnd) t.dir = t.s > t.tr.L / 2 ? -1 : 1;
    }
  }
  rgPlace(t);
  // smoke from the engine, steam from the brakes when it stops
  const e = t.engine;
  if (rgOnScreen(e) && chance(dt * (e.alive && t.cars.some(c => c.alive) ? 8 : 14)))
    smokePuff(e.x + dirX(e.rot) * 26, e.y + dirY(e.rot) * 26, rand(6, 10), { layer: 'low', alpha: 0.5, vy: 16 });
}

function rgAttacks(G, b, t, dt) {
  const p = G.player;
  if (t.dead || !p.alive || G.state !== 'play' || b.state !== 'fight') return;
  const k = G.diff * t.rage;
  for (const q of t.cars) {
    if (!q.alive) continue;
    q.muzzle -= dt;
    const aim = aimFrom(q.x, q.y);
    if (q.kind !== 'lance' || !q.beam) q.trot = turnToward(q.trot, aim, (q.kind === 'gun' ? 1.8 : 2.6) * dt);
    if (q.beam) { rgBeamTick(G, q, dt); continue; }
    q.cd -= dt;
    if (q.cd > 0 || !rgOnScreen(q)) continue;
    const C = RG_CAR[q.kind];
    q.cd = rand(0.9, 1.1) * C.cd / k / (q.kind === 'missile' ? ngpMslR() : 1); q.muzzle = 0.12;
    const mx = q.x + dirX(q.trot) * 20, my = q.y + dirY(q.trot) * 20;
    if (q.kind === 'gun') {
      eShot(mx, my, q.trot, 210, SPR.bRed, 10, 6.5);
      for (const a of [-0.26, -0.12, 0.12, 0.26]) eShot(mx, my, q.trot + a, 190, SPR.bOrange, 6);
      smokePuff(mx, my, 8, { alpha: 0.5 }); Sfx.cannon();
    } else if (q.kind === 'flak') {
      flakShell(mx, my, p.x + (p.vx || 0) * 0.4 + rand(-30, 30), p.y + rand(-40, 20), 270, 8);
      if (t.rage > 1.2) flakShell(mx, my, p.x + rand(-90, 90), p.y + rand(-60, 30), 260, 8);
      Sfx.cannon();
    } else if (q.kind === 'missile') {
      for (const s of ngpSpread([-1, 0, 1])) launchMissile(q.x + s * 8, q.y, q.trot + s * 0.5);
      Sfx.missile();
    } else if (q.kind === 'rocket') {
      const pts = [[p.x + (p.vx || 0) * 0.5, p.y]];
      for (let i = 1; i < 6; i++) { const a = rand(0, TAU), d = rand(60, 130); pts.push([p.x + Math.cos(a) * d, p.y + Math.sin(a) * d]); }
      for (const [x, y] of pts) addMark(clamp(x, 20, W - 20), clamp(y, 60, H - 20), { r: 30, dur: 1.4, dmg: 14, src: [q.x, worldD(q.y)], fly: 0.5, arc: 60 });
      Sfx.missile();
    } else if (q.kind === 'lance') {
      q.beam = { t: 0, charge: 1.25 / Math.sqrt(k), fire: 0.55, ang: q.trot, hit: false };
      if (!b.said.lance) { b.said.lance = true; G.later(0.2, () => G.say('tinker', "Stahl's got a lance car! Watch the red line, Lead, it fires down it!", 'tip')); }
    }
  }
  // the engine, once its cars are gone: fans from the cab, a seeker pair with every other
  const e = t.engine;
  if (e.alive && !t.cars.some(c => c.alive) && rgOnScreen(e)) {
    e.fanT -= dt;
    if (e.fanT <= 0) {
      e.fanT = 1.8 / k;
      eFan(e.x, e.y, aimFrom(e.x, e.y), 9, 1.2, 180, SPR.bPink, 7);
      if ((e.fanK = (e.fanK || 0) + 1) % 2) for (const s of ngpSpread([-1, 1])) launchMissile(e.x + s * 12, e.y, e.rot + s * 1.3);
      Sfx.cannon();
    }
  }
}

// the lance: a red line that tracks you, then holds, then fires down it
function rgBeamTick(G, q, dt) {
  const B = q.beam, p = G.player;
  B.t += dt;
  if (B.t < B.charge) {
    if (B.t < B.charge - 0.35) B.ang = turnToward(B.ang, aimFrom(q.x, q.y), 0.9 * dt);
    q.trot = B.ang;
  } else if (B.t < B.charge + B.fire) {
    if (!B.hit && p.alive && !p.invuln) {
      const dx = p.x - q.x, dy = p.y - q.y, along = dx * dirX(B.ang) + dy * dirY(B.ang);
      const across = Math.abs(dx * Math.cos(B.ang) + dy * Math.sin(B.ang));
      if (along > 0 && across < 10) { B.hit = true; damagePlayer(p, 24); }
    }
    if (!B.sfx) { B.sfx = true; Sfx.laser ? Sfx.laser() : Sfx.cannon(); }
  } else { q.beam = null; q.cd = RG_CAR.lance.cd / (G.diff * q.train.rage); }
  // the bot's warning
  G.hazards.push({ seg: true, x0: q.x, y0: q.y, x1: q.x + dirX(B.ang) * 1200, y1: q.y + dirY(B.ang) * 1200, hw: 16 });
}

function rgPartHit(G, b, q, dmg) {
  if (!q.alive) return;
  const t = q.train;
  if (q.kind === 'engine' && t.cars.some(c => c.alive)) { q.flash = 0.03; if (chance(0.3)) Sfx.ping(); return; }
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false; q.beam = null;
  explosion(q.x, q.y, 38, { ground: true });
  G.shake(6);
  if (q.kind !== 'engine') {
    G.reward(q.x, q.y, 1500, 200);
    if (!t.cars.some(c => c.alive)) {
      G.later(0.3, () => G.say(b.said.exposed ? 'juno' : 'tinker', b.said.exposed ? `${t.def.name[0] + t.def.name.slice(1).toLowerCase()}'s engine is open, Lead!` : "That's all its cars! The engine's naked, Lead. Hit it!", 'tip'));
      b.said.exposed = true;
    }
    return;
  }
  // the engine: the train's finished
  t.dead = true; t.wreckT = 2.2;
  for (const c of t.cars) c.beam = null;
  G.reward(q.x, q.y, 5000, 700);
  explosion(q.x, q.y - 10, 56, { ground: true });
  G.shake(14);
  const live = b.trains.filter(u => !u.dead);
  for (const u of live) u.rage += RG.RAGE;
  const name = t.def.name[0] + t.def.name.slice(1).toLowerCase();
  if (live.length === 2) G.later(0.6, () => G.say('enemy', `${name} is lost! Ring Guard, close up! Full speed, all guns!`, 'talk'));
  else if (live.length === 1) G.later(0.6, () => G.say('pip', `${name}'s off the rails! One left, Lead! Get it!`, 'tip'));
}

function rgWreckDone(G, b, t) {
  for (const q of t.parts) {
    explosion(q.x, q.y, q.kind === 'engine' ? 60 : 40, { ground: true });
    const spr = q.kind === 'engine' ? SPR.loco : SPR[RG_CAR[q.kind].spr];
    Terrain.decal(q.x, worldD(q.y), q.kind === 'engine' ? 60 : 46, decalWreck(spr, q.rot, q.kind === 'engine' ? 40 : 30));
  }
  G.smokers.push({ x: t.engine.x, d: worldD(t.engine.y), t: 10, rate: 0.06, size: 16, cd: 0 });
  G.shake(16);
  t.parts.forEach(q => { q.alive = false; });
  t.gone = true;
  if (b.trains.every(u => u.gone)) rgDown(G, b);
}

function rgDown(G, b) {
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 1.4;
  G.eBullets.length = 0; G.marks = [];
  G.whiteout = 0.4;
}

const RINGGUARD = {
  ground: true,   // (a ground target: see groundBoss in weapons.js)
  update(b, dt) {
    const G = Game;
    b.t += dt;
    if (b.state === 'dying') {
      b.dyingT -= dt;
      if (b.dyingT <= 0) {
        G.boss = null;
        const done = () => { if (G.state !== 'play') return; if (G.briefActive()) G.later(0.3, done); else G.onBossKilled(); };
        G.later(1.2, done);
      }
      return;
    }
    for (const t of b.trains) rgTrainTick(G, b, t, dt);
    for (const t of b.trains) for (const q of t.parts) q.flash -= dt;
    // the fight begins once Erz is in the open
    if (b.state === 'enter' && rgOnScreen(b.trains[0].engine) && b.trains[0].engine.x > 120) {
      b.state = 'fight';
      G.say('enemy', 'Erz at the Kreuz. Eisen, Stahl, close in. Nobody leaves the junction.', 'talk');
      G.later(5, () => G.say('tinker', "The engines are armored till their cars are scrap, Lead. Cars first!", 'tip'));
    }
    for (const t of b.trains) rgAttacks(G, b, t, dt);
    const tot = b.trains.reduce((s, t) => s + t.parts.reduce((a, q) => a + q.max, 0), 0);
    const now = b.trains.reduce((s, t) => s + t.parts.reduce((a, q) => a + (q.alive ? Math.max(0, q.hp) : 0), 0), 0);
    b.maxHp = tot; b.hp = now;
  },
  hit(b, x, y, dmg) {
    if (b.state !== 'fight') return false;
    for (const t of b.trains) {
      if (t.dead) continue;
      for (const q of t.parts) {
        if (!q.alive) continue;
        const dx = x - q.x, dy = y - q.y;
        const along = dx * dirX(q.rot) + dy * dirY(q.rot), across = dx * Math.cos(q.rot) + dy * Math.sin(q.rot);
        if (Math.abs(along) < q.hl && Math.abs(across) < q.hw) { rgPartHit(Game, b, q, dmg); return true; }
      }
    }
    return false;
  },
  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const t of b.trains) {
      if (t.dead) continue;
      for (const q of t.parts) if (q.alive && Math.hypot(x - q.x, y - q.y) < r + q.hl * 0.6) rgPartHit(Game, b, q, dmg);
    }
  },
  damage(b, dmg) {
    // (something that just names the boss: give it to the nearest live car in view)
    const p = Game.player;
    let best = null, bd = 1e12;
    for (const t of b.trains) for (const q of t.parts) {
      if (!q.alive || !rgOnScreen(q) || (q.kind === 'engine' && t.cars.some(c => c.alive))) continue;
      const dd = dist2(q.x, q.y, p.x, p.y);
      if (dd < bd) { bd = dd; best = q; }
    }
    if (best) rgPartHit(Game, b, best, dmg);
  },
  // (the test pilot: the nearest car it can hurt)
  botAim(b) {
    const p = Game.player;
    let best = null, bs = 1e12;
    for (const t of b.trains) {
      if (t.dead) continue;
      const open = !t.cars.some(c => c.alive);
      for (const q of t.parts) {
        if (!q.alive || !rgOnScreen(q) || q.y > p.y - 60 || (q.kind === 'engine' && !open)) continue;
        const s = Math.abs(q.x - p.x) + (p.y - q.y) * 0.3;
        if (s < bs) { bs = s; best = [q.x, q.y]; }
      }
    }
    return best;
  },
  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const t of b.trains) {
      if (t.dead) continue;
      const open = !t.cars.some(c => c.alive);
      for (const q of t.parts) if (q.alive && rgOnScreen(q) && (q.kind !== 'engine' || open)) L.push({ ref: q, x: q.x, y: q.y, seek: true });
    }
  },
  shadow(ctx, b) {
    for (const t of b.trains) for (const q of t.parts) {
      if (t.gone || q.y < -80 || q.y > H + 80) continue;
      const spr = q.kind === 'engine' ? SPR.loco : SPR[RG_CAR[q.kind].spr];
      drawSpr(ctx, spr, q.x + 3, q.y + 4, q.rot, 1, 0.34, 1, 'shadow');
    }
  },
  draw(ctx, b) {
    for (const t of b.trains) {
      if (t.gone) continue;
      for (let i = t.parts.length - 1; i >= 0; i--) {
        const q = t.parts[i];
        if (q.y < -80 || q.y > H + 80 || q.x < -80 || q.x > W + 80) continue;
        const spr = q.kind === 'engine' ? SPR.loco : SPR[RG_CAR[q.kind].spr];
        const dark = !q.alive || t.dead;
        drawSpr(ctx, spr, q.x, q.y, q.rot);
        if (dark) drawSpr(ctx, spr, q.x, q.y, q.rot, 1, 0.55, 1, 'dark');
        if (q.flash > 0) drawSpr(ctx, spr, q.x, q.y, q.rot, 1, 0.3, 1, 'white');
        if (q.kind === 'engine') {
          // the train's colours, a band across the cab roof
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
          ctx.fillStyle = t.def.stripe; ctx.fillRect(-13, -8, 26, 5);
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-13, -3, 26, 1);
          ctx.restore();
        } else if (q.alive) {
          const ts = SPR[RG_CAR[q.kind].tur];
          if (ts) {
            drawSpr(ctx, ts, q.x + 2, q.y + 3, q.trot, 1, 0.3, 1, 'shadow');
            drawSpr(ctx, ts, q.x, q.y, q.trot);
            if (q.flash > 0) drawSpr(ctx, ts, q.x, q.y, q.trot, 1, 0.6, 1, 'white');
          }
        }
        // smoke off a wrecked car
        if (!q.alive && chance(0.08)) smokePuff(q.x + rand(-8, 8), q.y + rand(-20, 20), rand(5, 8), { layer: 'low', alpha: 0.45, vy: 14 });
      }
    }
    // the lances' lines and beams
    for (const t of b.trains) for (const q of t.cars) {
      const B = q.beam;
      if (!B || !q.alive) continue;
      const x1 = q.x + dirX(B.ang) * 1200, y1 = q.y + dirY(B.ang) * 1200;
      ctx.save();
      if (B.t < B.charge) {
        const k = B.t / B.charge, lock = B.t > B.charge - 0.35;
        ctx.globalAlpha = lock ? (Math.floor(B.t * 20) % 2 ? 0.9 : 0.5) : 0.25 + 0.4 * k;
        ctx.strokeStyle = lock ? '#ff6a4a' : '#c0392b'; ctx.lineWidth = lock ? 1.6 : 1;
        ctx.setLineDash([6, 4]); ctx.lineDashOffset = -B.t * 40;
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x1, y1); ctx.stroke();
      } else {
        const f = 1 - (B.t - B.charge) / B.fire;
        ctx.globalAlpha = 0.35 * f; ctx.strokeStyle = '#e08236'; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.globalAlpha = 0.8 * f; ctx.strokeStyle = '#f7d88a'; ctx.lineWidth = 7; ctx.stroke();
        ctx.globalAlpha = f; ctx.strokeStyle = '#fff6d6'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      ctx.restore();
    }
  },
};

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function ringrailInit(G) {
  act4Init(G);
  wingInit(G);
  ovFlightInit(G);
  G.rrTowers = 0;
}

function ringrailUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  // the first engine stopped
  if (!G.flags.rrFirstTrain) {
    const ob = G.objectives.find(o => o.id === 'trains');
    if (ob && ob.count > 0) {
      G.flags.rrFirstTrain = true;
      G.later(0.5, () => G.say('pip', "Engine's down! Did you see that, Juno? Did you see that?", 'talk'));
      G.later(3.2, () => G.say('juno', "I saw it, Pip. Now watch your six.", 'talk'));
    }
  }
}

function ringrailJumped(G, d) {
  G.rrTowers = G.ground.filter(o => o.tag === 'towers' && o.d < d).length;
}

function ringrailStartBoss(G) {
  G.targetScroll = 0;
  G.later(1.0, () => {
    G.showBanner('WARNING', 'The Ring Guard', 3.5, PC.redHi);
    spawnRingGuard(G);
    loopWaves(G, [
      { type: 'sabre', xs: [150, 300, 450], missile: true }, { type: 'swarm', n: 10, x: 420 }, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true },
      { type: 'kite', xs: [150, 450] }, { type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'vulture', xs: [200, 400] },
      { type: 'cross', left: true, n: 8 }, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true },
    ], 11, () => G.boss && G.boss.impl === RINGGUARD && G.boss.state !== 'dying', 14);
  });
}

function ringrailBar(G) {
  const b = G.boss;
  if (!b || b.impl !== RINGGUARD) return null;
  const left = b.trains.filter(t => !t.dead).length;
  return ['THE RING GUARD', b.maxHp > 1 ? b.hp / b.maxHp : 1, `${left}/3 TRAINS`];
}

function ringrailDrawSky(ctx, G) { ovDrawFlight(ctx, G, true); }
function ringrailDrawAir(ctx, G) { act4DrawAir(ctx, G); ovDrawFlight(ctx, G, false); }
