'use strict';
// ---------------------------------------------------------------------------
// Operation Breakthrough (Act II, mission 12, long haul): close air support
// as the Republic's armor breaks the Kessel line. The end of Act II.
//   The armor. Nine vehicles in line abreast, low on the screen, keeping pace
//     with you all the way: tanks with Holm's infantry riding on the decks.
//     They're hurt only by marked strikes (see friendly.js): anti-tank guns
//     in the wire, Mammoth super-heavy tanks, rocket trucks, bomb runs.
//   The route. The three trench lines of the Kessel belt; the reserve line
//     with its gun pits; open country where the Mammoths counterattack; the
//     ruins of Halden; Grau airfield; and up onto the Kessel heights.
//     Enemy ground units that reach the armor's line are the armor's to deal
//     with: the nearest tank knocks them out (no pay or credit for you).
//   The Warden. The Directorate's new gun, finished on the heights: the
//     Ostara's hypersonic shell (see the shared gun in longguns.js) in a
//     concrete fortress, quicker on the trigger and harder to kill. Armored
//     except while its shutters are open to fire; at two thirds and one third
//     it buttons up and calls its fighters in. Two casemate guns mark the
//     armor, flak towers and a rocket rack look after you.
// Long haul: supply flights, munitions carriers on the road and a parked
// supply column at the field depot keep your racks full.
// ---------------------------------------------------------------------------

const BT = {
  OURS: 1150,                       // our jumping-off trench
  LINE: [2000, 2350, 2700],         // the three lines of the Kessel belt
  RES0: 4200, RES1: 6600,           // the reserve line: gun pits, dug-in Mammoths
  OPEN0: 7400, OPEN1: 11400,        // open country: the counterattack
  TOWN0: 12500, TOWN1: 15000,       // the ruins of Halden
  FIELD0: 15950, FIELD1: 19000,     // Grau airfield
  HILLS0: 20000,                    // the Kessel heights
  WARDEN: 26000,                    // the siege gun's fortress
  GEN_END: 30000,
  RWX: 450,                         // the runway's centreline
};
BT.BOSS = BT.WARDEN - 610;   // the scroll eases to a stop with the fortress about a third down

// where the armor drives, on screen: [x, y]
const BT_SLOTS = [[80, 610], [160, 660], [235, 600], [310, 655], [385, 605], [460, 660], [530, 610], [200, 712], [420, 714]];
const BT_ARMOR = ['rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtruck', 'rtruck'];

const BT_STOPS = [
  [-1e9, [94, 102, 60]],
  [BT.LINE[0] - 300, [96, 94, 62]],
  [BT.RES1, [92, 94, 60]],
  [BT.OPEN0 + 200, [92, 102, 60]],
  [BT.TOWN0, [100, 98, 72]],
  [BT.FIELD0, [92, 100, 62]],
  [BT.HILLS0, [100, 100, 66]],
  [BT.WARDEN - 600, [108, 104, 76]],
  [1e9, [104, 102, 76]],
];
// between the lines the tanks keep to: where a house can stand and not be driven over
const BT_BLOCKS = [30, 120, 197, 272, 347, 422, 495, 574];

// ---------------------------------------------------------------------------
function generateBreakthrough(seed) {
  const R = makeRng(seed ^ 0x6a09e667);
  const m = { seed, stops: BT_STOPS, shadeGround: shadeBreakthrough, paint: paintBreakthrough };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;

  // the Kessel road: wanders north, keeps west of the runway, and climbs the
  // heights in long bends to the fortress gate
  const wander = d => 300 + 120 * Math.sin(d * 0.0009 + p0) + 30 * Math.sin(d * 0.0029 + p1);
  const field = d => smooth(BT.FIELD0 - 300, BT.FIELD0, d) * (1 - smooth(BT.FIELD1, BT.FIELD1 + 300, d));
  const gate = d => smooth(BT.WARDEN - 700, BT.WARDEN - 200, d);
  m.roadX = d => lerp(lerp(wander(d), 190 + 40 * Math.sin(d * 0.002 + p2), field(d)), 300, gate(d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = BT.WARDEN - 80;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1 + 4, half: 11 }];
  m.onRoad = (x, d, r) => d < m.road1 && Math.abs(x - m.roadX(d)) < 15 + r;
  m.onWater = () => false;
  const roadA = d => Math.atan2(m.roadDX(d), 1);
  // Halden's cross streets
  m.streets = [BT.TOWN0 + 620, BT.TOWN0 + 1500];
  const onStreet = (d, r) => m.streets.some(s => Math.abs(d - s) < 12 + r);

  // trenches: ours, the three lines of the belt, and the reserve line
  const zig = (d0, amp, step, ph) => {
    const pts = [];
    for (let x = -50, i = 0; x <= 650; x += step, i++) pts.push([x, d0 + (i % 2 ? amp : -amp) + 6 * Math.sin(x * 0.04 + ph)]);
    return pts;
  };
  m.trenches = [{ pts: zig(BT.OURS, 13, 42, p0), ours: true }, ...BT.LINE.map((d, i) => ({ pts: zig(d, 14 + i, 38 + i * 4, p1 + i) })), { pts: zig(BT.RES1 - 160, 15, 44, p2) }];
  m.wire = m.trenches.map(t => t.pts.map(([x, d]) => [x, d + (t.ours ? 42 : -44)]));
  m.comms = [];
  for (const t of m.trenches.slice(1, 4)) {
    const d0 = t.pts[0][1];
    for (let k = 0; k < 3; k++) {
      const x0 = R.range(60, 540), pts = [];
      for (let j = 0; j <= 5; j++) pts.push([x0 + (j % 2 ? 12 : -12), d0 + j * 32]);
      if (pts.every(([x, d]) => !m.onRoad(x, d, 12))) m.comms.push(pts);
    }
  }
  const FT = BT.WARDEN - 100;       // and the one round the foot of the fortress
  m.fortTrench = [[-20, 10], [80, -10], [180, 4], [260, -12], [340, -12], [420, 4], [520, -10], [620, 10]].map(([x, d]) => [x, FT + d - 26]);
  const cut = (x, d) => Math.abs(x - m.roadX(d)) < 27;
  m.digs = trenchGaps([...m.trenches, { pts: m.fortTrench }], cut).concat(m.comms.map(pts => ({ pts, w: 2.6 })));
  const inTrench = (x, d, r) => m.trenches.some(t => Math.abs(d - t.pts[0][1]) < 60 && distToPolyline(x, d, t.pts) < 11 + r) || m.comms.some(t => d > t[0][1] - 20 && d < t[5][1] + 20 && distToPolyline(x, d, t) < 9 + r);

  // shell holes: the barrage fell on the belt; fewer on the reserve line and in Halden
  m.craters = [];
  const crater = (x, d, r, wet, hard) => { if (!m.onRoad(x, d, hard ? -30 : r) && !inTrench(x, d, r) && m.craters.every(k => Math.abs(k.d - d) > 40 || dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.6)) m.craters.push({ x, d, r, hard, wet: R.chance(wet) }); };
  for (let i = 0; i < 210; i++) crater(R.range(-20, 620), R.range(BT.OURS + 70, BT.LINE[2] + 170), R.range(5, 18), 0.3);
  for (let i = 0; i < 66; i++) crater(R.range(-20, 620), R.range(BT.LINE[2] + 170, BT.RES1 + 60), R.range(5, 13), 0.25);

  const T = landTools(m), { prop, patch, link, isFree } = T;
  // ---- the country: fields either side of the road, in the stretches the war has left ----
  m.grids = [];
  const open = ['pasture', 'rough', 'hay', 'stubble', 'pasture', 'wheat', 'plough', 'rough'], type = (v, c) => open[Math.abs(v * 7 + c * 5 | 0) % 8];
  for (const s of [-1, 1]) for (const [a, b, t] of [[-100, BT.OURS - 150], [BT.OPEN0 - 160, BT.OPEN1 + 760, type], [BT.TOWN1 + 90, BT.FIELD0 + 190, type]]) m.grids.push(parcelGrid(R, { x: m.roadX, s, d0: a, d1: b, n: 3, type: t }));
  // farmhouses and barns, standing where the line of tanks will miss them
  const spare = (x, r = 0) => BT_BLOCKS.some(b => Math.abs(b - x) < 9 - r);
  const put = (k, v, a, x, d, r, mat) => { if (!isFree(x, d, r) || m.onRoad(x, d, r - 4) || inTrench(x, d, r)) return false; prop(k, v, a, x, d, r); if (mat) patch(mat, x - r - 6, x + r + 6, d - r - 6, d + r + 6, { c: 12, n: 14 }); return true; };
  for (let d = 180; d < BT.FIELD0 - 200; d += R.range(170, 330)) {
    if ((d > BT.OURS - 160 && d < BT.OPEN0 - 120) || (d > BT.OPEN1 + 560 && d < BT.TOWN1 + 120)) continue;
    const x = R.pick(BT_BLOCKS), g = R.chance(0.5);
    if (put(R.pick(['house', 'house', 'barn', 'longbarn']), R.int(0, 11), 0, x, d, 24, 'yard')) { if (g) put(R.pick(['shedbox', 'haystack', 'silo']), R.int(0, 1), 0, x, d - 46, 13, 'yard'); link('dirt', 9, m.roadX(d - 24), d - 24, x, d - 24); for (let i = 0; i < 4; i++) { const tx = x + R.range(-22, 22), td = d + R.pick([-1, 1]) * R.range(28, 40); if (isFree(tx, td, 6) && !T.onLink(tx, td, 6) && !m.onRoad(tx, td, 6)) landTree(m, R, tx, td, R.range(7, 10), 0); } }
  }

  // ---- behind the lines: dugouts, burnt-out armor, netting over the gun park ----
  for (const t of m.trenches.slice(1)) for (let i = 0; i < 4; i++) { const x = R.range(40, 560), d = t.pts[0][1] + R.range(46, 74); if (!inTrench(x, d, 15)) put('dugout', i, 0, x, d, 14, 'earth'); }
  for (let i = 0; i < 16; i++) { const x = R.pick(BT_BLOCKS) + R.range(-6, 6), d = i < 11 ? R.range(BT.OURS + 60, BT.LINE[2] + 100) : R.range(BT.OPEN0, BT.OPEN1); if (!inTrench(x, d, 18)) put('wreck', i, R() * TAU, x, d, 18); }
  for (let d = BT.RES0 + 120, i = 0; d < BT.RES1 - 260; d += R.range(230, 330), i++) { const x = i % 2 ? R.range(26, 40) : R.range(560, 574), L = [70, 92][i % 2]; if (put('camonet', L, R.range(-0.1, 0.1), x, d, L / 2 - 6)) patch('earth', x - 34, x + 34, d - 44, d + 44, { c: 20, n: 16 }); }
  for (const [k, v, x, d, r] of [['camonet', 92, 560, 9780, 40], ['crates', 1, 420, 9900, 12], ['crates', 3, 418, 9940, 12], ['tent', 0, 574, 9880, 16], ['tent', 2, 424, 10040, 24], ['bowser', 0, 572, 10060, 14]]) put(k, v, 0, x, d, r, 'yard');

  // ---- Halden: streets of terraces, most of them burnt or down ----
  m.square = [BT.TOWN0 + 960, BT.TOWN0 + 1130];
  const S0 = m.square[0], S1 = m.square[1], inSq = (d, r) => d > S0 - r && d < S1 + r;
  for (const x0 of BT_BLOCKS) for (let d = BT.TOWN0 + R.range(10, 60); d < BT.TOWN1 - 30;) {
    const v = R.int(0, 11), k = R.chance(0.42) ? 'terrace' : 'house', h = k === 'terrace' ? (3 + v % 3) * 10 : 18, gone = R.chance(k === 'terrace' ? 0.25 : 0.62), mid = d + h, x = x0 + R.range(-3, 3);
    d += h * 2 + R.range(8, 26); if (R.chance(0.16)) d += R.range(40, 70);
    if (onStreet(mid, h + 3) || inSq(mid, h) || mid + h > BT.TOWN1) continue;
    let ok = true; for (let q = -h + 12; q <= h - 11; q += 12) if (m.onRoad(x, mid + q, 17)) ok = false;
    if (!ok) continue;
    if (gone && k === 'house') { prop('ruin', v, R.pick([0, Math.PI]), x, mid); patch(R.chance(0.6) ? 'ash' : 'burnt', x - 20, x + 20, mid - 20, mid + 20, { c: 12, n: 16 }); }
    else if (gone) { for (let q = -h + 12; q < h; q += 26) { prop('rubble', R.int(0, 9), R() * 3, x + R.range(-4, 4), mid + q); } patch('burnt', x - 15, x + 15, mid - h, mid + h, { c: 4, n: 6 }); }
    else { prop(k, v, k === 'house' && R.chance(0.3) ? Math.PI / 2 : 0, x, mid); patch('yard', x - 21, x + 21, mid - h - 4, mid + h + 4, { c: 6, n: 8 }); }
    for (let q = -h + 14; q <= h - 13; q += 18) T.solid(x, mid + q, 17);
  }
  patch('concrete', 40, 560, S0, S1, { c: 8, n: 10, seed: 4 });
  { const x = m.roadX((S0 + S1) / 2) > 300 ? 176 : 424; m.church = { x, d: S0 + 66 }; prop('churchruin', 0, 0, x, S0 + 66, 44); patch('ash', x - 44, x + 44, S0 + 8, S0 + 124, { c: 24, n: 20 }); }
  for (const s of m.streets) link('road', 19, -70, s, W + 70, s);
  for (let i = 0; i < 46; i++) { const x = R.range(0, W), d = R.range(BT.TOWN0, BT.TOWN1); if (isFree(x, d, 6)) prop('rubble', R.int(0, 9), R() * 3, x, d); }
  for (let i = 0; i < 40; i++) crater(R.range(0, W), R.range(BT.TOWN0, BT.TOWN1), R.range(5, 12), 0.2, true);
  for (const [ox, d] of [[13, 13260], [-14, 14240], [14, 12820]]) prop('lorry', 2, R.range(-0.7, 0.7), m.roadX(d) + ox, d);

  // ---- Grau airfield: a runway, a taxiway, earth revetments for the parked jets ----
  m.runway = { x: BT.RWX, d0: BT.FIELD0 + 300, d1: BT.FIELD1 - 300, hw: 24 };
  m.taxi = BT.RWX - 64;
  m.revets = [];
  const rw = m.runway; m.air = { runway: rw };
  for (let d = rw.d0 + 150; d < rw.d1 - 100; d += 300) m.revets.push({ x: m.taxi - 70, d }, { x: BT.RWX + 92, d: d + 150 });
  link('runway', rw.hw * 2, rw.x, rw.d0 + 20, rw.x, rw.d1 - 20);
  link('taxi', 19, m.taxi, rw.d0 + 40, m.taxi, rw.d1 - 40);
  m.cross = []; for (let d = rw.d0 + 120; d < rw.d1 - 60; d += 600) m.cross.push(d); m.cross.push(rw.d1 - 52);
  for (const d of m.cross) link('taxi', 19, m.taxi, d, rw.x, d);
  for (const v of m.revets) { const w = v.x < rw.x; prop('dispersal', 0, w ? 0 : Math.PI, v.x, v.d, 38); link('taxi', 15, w ? m.taxi : rw.x, v.d, v.x + (w ? 6 : -6), v.d); patch('concrete', v.x - 18, v.x + 20, v.d - 24, v.d + 24, { c: 4, n: 2, seed: v.d % 9 }); }
  const APRON = [[90, 16700], [80, 17300], [90, 18400]];
  for (const [x, d] of APRON) { patch('concrete', 22, x + 58, d - 62, d + 44, { c: 3, n: 1, seed: d % 11 }); link('road', 15, x, d - 50, m.roadX(d - 50), d - 50); }
  for (const [x, d, r] of [[140, 17700, 30], [70, 18050, 28], [130, 18725, 50]]) patch('concrete', x - r, x + r, d - r, d + r, { c: 5, n: 2, seed: d % 7 });
  for (const [k, v, x, d, r, a] of [['hut', 1, 40, 16480, 22, 0], ['hut', 0, 40, 16550, 22, 0], ['office', 1, 62, 17000, 28, Math.PI / 2], ['bowser', 0, 40, 17440, 14, 0.2], ['watertower', 0, 34, 17760, 16, 0], ['hut', 1, 44, 17900, 22, 0], ['lorry', 2, 128, 17120, 10, 0.4], ['crates', 5, 132, 18480, 12, 0]]) put(k, v, a, x, d, r, 'yard');
  for (let i = 0; i < 26; i++) crater(R.range(330, 560), R.range(BT.FIELD0 + 250, BT.FIELD1 - 200), R.range(6, 12), 0.1, true);
  for (let i = 0; i < 4; i++) { const v = R.pick(m.revets); prop('jetwreck', i % 2, R() * TAU, v.x < rw.x ? 352 : 508, v.d + 78, 18); }
  const onField = (x, d, r) => d > rw.d0 - 30 - r && d < rw.d1 + 30 + r && x > m.taxi - 12 - r && x < BT.RWX + rw.hw + 8 + r;

  // ---- the Kessel heights: rolling moor, crags at the edges, the fortress under a cliff ----
  m.hills = [];
  const hillOk = (x, d, r) => {
    for (const dd of [-r, 0, r]) if (m.onRoad(x, d + dd, r + 26)) return false;
    return d + r < BT.WARDEN - 260 && m.hills.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 20) ** 2);
  };
  for (let d = BT.HILLS0; d < BT.WARDEN - 200; d += R.range(80, 150)) for (let t = 0; t < 8; t++) {
    const r = R.range(40, 78), x = R.chance(0.5) ? R.range(-24, 50 - r * 0.6) : R.range(550 + r * 0.6, 624);
    if (hillOk(x, d, r)) { m.hills.push(Object.assign(landBlob(R, x, d, r, 0.85), { h: r * R.range(0.7, 1) })); break; }
  }
  m.inHill = (x, d, r) => m.hills.some(o => Math.abs(o.d - d) < o.r + r && blobInside(o, x, d) > -10 - r);
  m.roll = (x, d) => 58 * smooth(BT.HILLS0 - 400, BT.HILLS0 + 500, d) * (1 - smooth(BT.WARDEN - 420, BT.WARDEN - 230, d)) * (0.06 + Noise.at(x / 8 + m.ox, d / 8));
  for (let d = BT.HILLS0 - 500; d < BT.WARDEN - 420; d += R.range(260, 430)) {
    const x = R.pick(BT_BLOCKS), k = R.pick(['ruin', 'ruin', 'fold', 'fold', 'wreck']); if (m.inHill(x, d, 26)) continue;
    if (k === 'wreck') put(k, R.int(0, 6), R() * TAU, x, d, 18); else if (put(k, R.int(0, 9), k === 'fold' ? R.range(-0.3, 0.3) : 0, x, d, 21, k === 'ruin' ? 'burnt' : null) && k === 'fold' && R.chance(0.5)) put('ruin', R.int(0, 9), 0, x, d + 46, 20);
  }
  m.fort = { d0: BT.WARDEN - 120, d1: BT.WARDEN + 170 };
  m.ridgeS = x => BT.WARDEN + 150 + 9 * Math.sin(x * 0.03 + p1) + 6 * Math.sin(x * 0.08 + p2) - 24 * smooth(210, 300, Math.abs(x - 300)); m.ridgeN = x => BT.WARDEN + 480 + 30 * Math.sin(x * 0.012 + p0);
  patch('concrete', 36, 564, BT.WARDEN - 82, BT.WARDEN + 124, { c: 20, n: 3, seed: 6 });
  for (const [k, v, x, d] of [['magazine', 0, 150, 96], ['magazine', 1, 450, 96], ['lampmast', 0, 44, 104], ['lampmast', 0, 556, 104], ['lampmast', 0, 226, 108], ['lampmast', 0, 374, 108], ['crates', 1, 190, 74], ['crates', 4, 410, 74]]) prop(k, v, 0, x, BT.WARDEN + d);
  for (let row = 0; row < 2; row++) for (let x = -8 + row * 9; x < W + 10; x += 18) { const d = BT.WARDEN - 206 + row * 17; if (Math.abs(x - m.roadX(d)) > 30) prop('tooth', 0, 0, x, d, 9); }

  m.reserved = (x, d, r) => !isFree(x, d, r + 2) || onField(x, d, r) || m.inHill(x, d, r) || (d > m.fort.d0 - 100 - r && d < m.fort.d1 + r) || inTrench(x, d, r - 6);
  const blocked = (x, d, r) => m.onRoad(x, d, r + 1) || !isFree(x, d, r) || onField(x, d, r) || m.inHill(x, d, r - 4) || inTrench(x, d, r) || T.onLink(x, d, r) || (d > BT.WARDEN - 230 && d < BT.WARDEN + 200);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 1) || T.onLink(x, d, r), road: (x, d) => (d > BT.TOWN0 && d < BT.TOWN1 ? 1e4 : m.roadX(d)) });

  // ---- hedges; woods down the edges of the map, gorse on the moor, stumps on the belt ----
  dressParcels(m, R, m.grids, blocked);
  // (woods stand down the sides, clear of the lanes the tanks drive; between those, only small copses)
  m.wood = (x, d) => {
    const moor = smooth(BT.HILLS0 - 900, BT.HILLS0 - 300, d), rough = Math.max(smooth(BT.LINE[2] + 260, BT.LINE[2] + 460, d) * (1 - smooth(BT.OPEN0 - 260, BT.OPEN0 - 160, d)), moor);
    if (rough < 0.2) return -1;
    const e = Math.max(smooth(84, 40, x), smooth(516, 560, x)); let gap = 0; for (const b of BT_BLOCKS) gap = Math.max(gap, (1 - Math.abs(x - b) / 24) * smooth(0.52, 0.64, Noise.at(b * 3.1 + m.oy, d / 2.4)));
    return Noise.at(x / 4 + m.ox, d / 4.6 + m.oy) * 0.7 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.3 - (2 - rough) + 0.56 * e + Math.max(0, gap) * 0.36 * (1 - e);
  };
  for (let d = BT.LINE[2] + 200; d < BT.GEN_END; d += 16) for (let x = -12; x < W + 14; x += 16) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), f = m.wood(X, D), moor = D > BT.HILLS0 - 300;
    if (f > (D > BT.WARDEN + 200 ? (Noise.at(X / 4 + m.ox, D / 4.6 + m.oy) > 0.5 ? -9 : 9) : -0.1)) { const r = R.range(7, 11.5); if (!blocked(X, D, r - 2)) landTree(m, R, X, D, r, moor ? 0.7 : 0.3); }
    else if ((moor || (D > BT.LINE[2] + 300 && D < BT.OPEN0 - 180)) && Noise.at(X / 2.2 + 9, D / 2.2) > 0.58 && R.chance(0.45) && !blocked(X, D, 5)) m.props.push({ k: 'oak', r: R.range(3.6, 5.6), v: R.int(0, 3), m: R.pick(['sage', 'dryleaf', 'rust', 'thorn']), x: X, d: D });
  }
  for (let d = BT.HILLS0; d < BT.WARDEN - 260; d += R.range(30, 80)) { const x = R.pick(BT_BLOCKS) + R.range(-14, 14); if (!blocked(x, d, 9)) prop('boulder', R.int(9, 17), 0, x, d); }
  for (let i = 0; i < 120; i++) { const x = R.range(0, W), d = R.range(BT.OURS - 60, BT.LINE[2] + 260); if (!blocked(x, d, 5)) prop('stump', R.int(0, 11), 0, x, d); }
  m.props.sort((a, b) => a.d - b.d);
  return m;
}

function* shadeBreakthrough(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P, FW = BT.WARDEN;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d);
    const war = smooth(BT.OURS - 260, BT.OURS + 90, d) * (1 - smooth(BT.LINE[2] + 60, BT.LINE[2] + 460, d)), half = 0.45 * smooth(BT.LINE[2] + 100, BT.RES0, d) * (1 - smooth(BT.RES1 - 60, BT.RES1 + 260, d));
    const town = smooth(BT.TOWN0 - 60, BT.TOWN0 + 40, d) * (1 - smooth(BT.TOWN1 - 30, BT.TOWN1 + 60, d)), moor = smooth(BT.HILLS0 - 500, BT.HILLS0 + 100, d), wild = rows.every(q => !q), mown = d > m.runway.d0 - 160 && d < m.runway.d1 + 160;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), z = (gr - 0.5) * 14 + (n - 0.5) * 26;
      if (!wild) P.fields(o, rows, x, d, n, gr);
      else if (mown && d > m.runway.d0 - 120 - n * 30 && d < m.runway.d1 + 84 + n * 60 + 24 * Math.sin(x * 0.011 + m.ox)) { const s = Math.floor((x + 9) / 26) & 1 ? 5 : -5; tint(o, 112 + z + s, 120 + z + s, 66 + z, 0.75); }      // mown grass
      else heathGround(P, m, o, x, d, n, gr, m.wood(x, d) + 0.6, moor);
      if (war + half > 0) battleGround(P, m, o, x, d, n, gr, Math.max(war, half), war);
      if (town > 0) {      // cobbles, soot and brick dust
        const k = Noise.at(x / 2.6 + 60, d / 2.6 + m.ox), cob = ((x + ((Math.floor(d / 4) & 1) * 3) + 900) % 6) < 1.2 || ((d % 4) + 4) % 4 < 1 ? -11 : 0, q = z * 0.8 + cob;
        if (k > 0.62) tint(o, 96 + z, 88 + z, 70 + z, 0.9 * town); else if (k < 0.3) tint(o, 84 + z, 80 + z, 72 + z, 0.9 * town); else tint(o, 118 + q, 112 + q, 98 + q, 0.95 * town);
      }
    }
  }
  landPatches(c, P);
  yield;
  // the gun's blast has scorched a fan down the slope
  if (d1 > FW - 260 && d0 < FW) for (let j = 0; j < ch; j++) { const d = d1 - (j + 0.5) * U, q = FW - 40 - d; if (q < 0 || q > 200) continue; for (let i = 0; i < cw; i++) { const a = Math.abs(X[i] - 300) / (q * 0.62 + 34); if (a > 1.3) continue; const n = Noise.at(X[i] / 1.4, d / 3); tint((j * cw + i) * 4, 38, 36, 31, clamp((1.2 - a) * 0.8 + (n - 0.5) * 0.6, 0, 0.62) * (1 - q / 210)); } }
  landRoads(c, X);
  yield;
  landCraters(c, P);
  landTrenches(c, P, m.digs);
  yield;
  if (d1 > BT.HILLS0 - 600) yield* landRelief(c, P, {
    max: 112, min: 0, near: () => true,
    at(d) {
      const M = m.hills.filter(b => Math.abs(b.d - d) < b.r + 24), roll = d < BT.WARDEN - 230, Q = d > FW + 90 && d < FW + 530;
      return x => { let h = roll ? m.roll(x, d) : 0; for (const b of M) if (Math.abs(x - b.x) < b.r * 1.2 + 16) h = Math.max(h, cragHeight(b, x, d)); return Q ? Math.max(h, ridgeHeight(m, x, d, 108, 0)) : h; };
    },
    top(x, d, h, n, gr, g2) {
      const z = (gr - 0.5) * 18 + (n - 0.5) * 30;
      if (d < FW + 120 && !m.inHill(x, d, -8)) {      // the open moor: bare rock only on its brows, well off the road
        if (h < 32 || Math.abs(x - m.roadX(d)) < 34 + n * 20 || Noise.at(x / 2.2 + 11, d / 2.2 + 5) + (h - 32) * 0.012 < 0.62) return null;
        return [128 + z, 126 + z, 112 + z];
      }
      return Noise.at(x / 2.2 + 11, d / 2.2 + 5) > 0.45 && g2 < 0.6 ? [106 + z, 108 + z, 64 + z] : rockTop('grey', x, d, n, gr);
    },
    wall: (x, d, z, n, gr) => rockWall('grey', x, d, z, n, gr),
  });
  yield;
}

function paintBreakthrough(g, c) {
  const { m, d0, d1, near } = c, rw = m.runway, YEL = 'rgba(199,154,46,0.8)', WHT = 'rgba(211,203,180,0.85)';
  g.lineCap = 'butt';
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  const r = makeRng(hashSeed(m.seed, c.k, 19));
  for (let d = Math.floor(d0 / 24) * 24 - 24; d < Math.min(d1 + 24, m.road1 - 20); d += 24) {
    if (r() > 0.8 || (d > BT.OURS - 60 && d < BT.RES0) || m.streets.some(s => Math.abs(d + 6 - s) < 22)) continue;
    line(YEL, 2, [[m.roadX(d), d], [m.roadX(d + 12), d + 12]]);
  }
  for (const w of m.wire) drawWire(g, c, w, (x, d) => Math.abs(x - m.roadX(d)) < 27);
  // the airfield's markings
  let txt = null;
  if (d1 > rw.d0 - 40 && d0 < rw.d1 + 40) {
    line(YEL, 1.8, [[m.taxi, rw.d0 + 44], [m.taxi, rw.d1 - 44]]);
    for (const d of m.cross) { line(YEL, 1.8, [[m.taxi, d], [rw.x - rw.hw - 9, d]]); line(YEL, 1.8, [[rw.x - rw.hw - 9, d - 9], [rw.x - rw.hw - 9, d + 9]]); }
    line(WHT, 2.4, [[rw.x, rw.d0 + 92], [rw.x, rw.d1 - 92]], [22, 16]);
    for (const s of [-1, 1]) line(WHT, 1.8, [[rw.x + s * (rw.hw - 3), rw.d0 + 4], [rw.x + s * (rw.hw - 3), rw.d1 - 4]]);
    g.fillStyle = WHT;
    for (const [e, s] of [[rw.d0, 1], [rw.d1, -1]]) for (let i = 0; i < 6; i++) g.fillRect(rw.x - 17 + i * 5.6 + (i > 2 ? 3 : 0), -(e + s * 24) - 13, 3, 26);
    for (let d = rw.d0; d <= rw.d1; d += 62) for (const s of [-1, 1]) { g.fillStyle = '#efb055'; g.fillRect(rw.x + s * (rw.hw + 4) - 1, -d - 1, 2, 2); }
    txt = [['01', rw.x, rw.d0 + 58], ['19', rw.x, rw.d1 - 60]];
  }
  // the fortress apron: yellow lines out to the guns' positions, drains, tyre marks
  if (near(BT.WARDEN, 170)) {
    const F = BT.WARDEN;
    for (const s of [-1, 1]) { line(YEL, 2, [[300 + s * 100, F - 66], [300 + s * 210, F - 66], [300 + s * 246, F - 34], [300 + s * 246, F + 86], [300 + s * 210, F + 112], [300 + s * 40, F + 112]], [10, 5]); line('rgba(27,29,26,0.6)', 3, [[300 + s * 112, F - 74], [300 + s * 256, F - 74]]); }
    line('rgba(27,29,26,0.35)', 5, [[286, F - 84], [286, F - 58]]); line('rgba(27,29,26,0.35)', 5, [[314, F - 84], [314, F - 58]]);
  }
  return (g2, cd1, s) => { letterRunway(g2, c, txt, cd1, s); return Kit.paint(g2, m.props, d0, d1, 160); };
}

// ---------------------------------------------------------------------------
// Art: the anti-tank gun, the Mammoth, and the Warden
// ---------------------------------------------------------------------------
function drawAtPit(g) {
  drawSandbags(g, 14, 11);
  g.fillStyle = '#2a2018'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
  g.fillStyle = 'rgba(76,90,50,0.8)'; g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, -10); g.lineTo(9, -2); g.lineTo(-9, -4); g.closePath(); g.fill();
}
function drawAtGun(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-1.4, -26, 2.8, 22);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2.2, -28, 4.4, 3);
  polyS(g, [[-8, -6], [8, -6], [7, -1], [-7, -1]]); fillStroke(g, '#4c5433', '#14150f', 0.7);
  both(s => { g.beginPath(); g.moveTo(s * 2, 0); g.lineTo(s * 8, 10); g.strokeStyle = '#3d4329'; g.lineWidth = 2; g.stroke(); });
  g.fillStyle = EN_RED; g.fillRect(-7, -4, 14, 1.5);
}
function drawMammoth(g) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 15 : -25, -34, 10, 68, 2); fillStroke(g, '#1b1d1a', '#0b0c0a', 0.8);
    for (let y = -32; y < 34; y += 4) { g.beginPath(); g.moveTo(s * 15.6, y); g.lineTo(s * 24.4, y); g.strokeStyle = '#383a35'; g.lineWidth = 1.8; g.stroke(); }
    g.beginPath(); g.roundRect(s > 0 ? 13 : -15, -28, 2, 56, 1); fillStroke(g, '#3d4329', null);
  });
  polyS(g, [[-15, -32], [15, -32], [17, -24], [17, 30], [13, 34], [-13, 34], [-17, 30], [-17, -24]]);
  fillStroke(g, linGrad(g, -17, 0, 17, 0, ['#2a2d22', '#545c3a', '#5c6640', '#3d4329', '#232519']), '#0b0c0a', 1.1);
  g.fillStyle = 'rgba(102,76,52,0.5)';
  for (const [x, y, rx, ry] of [[-8, -20, 6, 8], [9, 4, 6, 7], [-6, 22, 7, 5]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.4, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 5; i++) g.fillRect(-12, 22 + i * 2.2, 24, 1);
  g.fillStyle = '#383a35'; g.fillRect(-10, 26, 7, 5); g.fillRect(3, 26, 7, 5);
  g.fillStyle = EN_RED; g.fillRect(-17, -8, 34, 3);
}
function drawMammothTurret(g) {
  // a very long gun with a muzzle brake, a cast turret, a cupola
  polyS(g, [[-2.6, -18], [2.6, -18], [2.4, -60], [-2.4, -60]]);
  fillStroke(g, linGrad(g, -3, 0, 3, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 0.8);
  g.beginPath(); g.roundRect(-4.2, -68, 8.4, 9, 1.5); fillStroke(g, '#383a35', '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d'; g.fillRect(-1.4, -68, 2.8, 2);
  g.beginPath(); g.moveTo(-14, -14); g.lineTo(14, -14); g.quadraticCurveTo(18, 2, 14, 18); g.lineTo(-14, 18); g.quadraticCurveTo(-18, 2, -14, -14); g.closePath();
  fillStroke(g, linGrad(g, -16, 0, 16, 0, ['#2a2d22', '#5c6640', '#3d4329']), '#0b0c0a', 1);
  g.beginPath(); g.arc(6, 6, 5, 0, TAU); fillStroke(g, '#3d4329', '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d'; g.fillRect(4, 5, 4, 2);
  g.fillStyle = EN_RED; g.fillRect(-14, 12, 28, 2.4);
}
// the Warden's casemate, embrasure facing south (down the sprite)
function drawWarden(g) {
  polyS(g, [[-78, -50], [78, -50], [84, -30], [84, 30], [56, 52], [-56, 52], [-84, 30], [-84, -30]]);
  fillStroke(g, linGrad(g, 0, -50, 0, 52, ['#88867b', '#717068', '#5c5d55', '#4a4c46']), '#1b1d1a', 1.4);
  polyS(g, [[-70, -42], [70, -42], [74, -26], [74, 24], [50, 42], [-50, 42], [-74, 24], [-74, -26]]);
  fillStroke(g, linGrad(g, -74, 0, 74, 0, ['#5c5d55', '#7a786e', '#6c6b63', '#4f4e48']), null);
  // camouflage paint, form-board seams, a red band
  g.fillStyle = 'rgba(76,90,50,0.45)';
  for (const [x, y, rx, ry] of [[-44, -22, 16, 10], [30, -28, 18, 8], [50, 10, 12, 12], [-30, 18, 14, 9]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(14,15,13,0.25)'; g.lineWidth = 1;
  for (let x = -64; x <= 64; x += 16) { g.beginPath(); g.moveTo(x, -42); g.lineTo(x, 40); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-74, -12, 148, 4);
  // vents and an observation cupola
  for (const x of [-56, -40, 40, 56]) { g.fillStyle = '#1b1d1a'; g.fillRect(x - 4, -36, 8, 6); g.fillStyle = '#383a35'; g.fillRect(x - 3, -35, 6, 2); }
  g.beginPath(); g.arc(-58, 20, 9, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-63, 22, 10, 2);
  // the embrasure: a wide notch in the south face for the gun to swing in
  g.beginPath(); WARDEN_NOTCH.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  fillStroke(g, '#0e0f0d', '#1b1d1a', 1);
}
function drawWardenBarrel(g) {
  g.beginPath(); g.roundRect(-13, -14, 26, 34, 4); fillStroke(g, linGrad(g, -13, 0, 13, 0, ['#292b27', '#717068', '#383a35']), '#0b0c0a', 1);
  polyS(g, [[-8, -14], [8, -14], [6, -132], [-6, -132]]);
  fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#1b1d1a', '#5c5d55', '#88867b', '#383a35', '#0e0f0d']), '#0b0c0a', 1);
  g.fillStyle = '#292b27'; for (const y of [-30, -62, -98]) g.fillRect(-8, y, 16, 3);
  g.beginPath(); g.roundRect(-10, -148, 20, 18, 3); fillStroke(g, '#383a35', '#0b0c0a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-3.5, -148, 7, 4);
  for (const s of [-1, 1]) { g.fillStyle = '#0e0f0d'; g.fillRect(s * 10 - (s > 0 ? 0 : 3), -144, 3, 8); }
}
function drawCasemate(g) {
  polyS(g, [[-20, -16], [20, -16], [24, 0], [18, 18], [-18, 18], [-24, 0]]);
  fillStroke(g, linGrad(g, 0, -16, 0, 18, ['#88867b', '#5c5d55']), '#1b1d1a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-9, 8, 18, 10);
  g.fillStyle = EN_RED; g.fillRect(-20, -6, 40, 2.4);
}
function drawRackPad(g) {
  g.beginPath(); g.roundRect(-20, -18, 40, 36, 4); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#717068', '#4f4e48']), '#1b1d1a', 1);
  g.fillStyle = '#383a35'; g.fillRect(-16, -14, 32, 2);
}

function buildBreakthroughSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.atPit = P(32, 30, drawAtPit);
  SPR.atGun = P(20, 60, drawAtGun);
  SPR.mammoth = P(54, 72, drawMammoth);
  SPR.mammothTurret = P(40, 140, drawMammothTurret);
  SPR.warden = P(172, 108, drawWarden);
  SPR.wardenBarrel = P(30, 300, drawWardenBarrel, { steps: 256 });   // fine steps: it tracks you smoothly
  SPR.casemate = P(52, 40, drawCasemate);
  SPR.rackPad = P(44, 40, drawRackPad);
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
const WARDEN = {
  HP: 1050, CASE: 180, FLAK: 150, RACK: 130,
  PIVOT: 22, LEN: 148,  // the barrel's pivot below the fortress centre, and its length to the muzzle
  LANE_HW: 22, KILL_R: 18, HALF: 0.54, SPEED: 3000,
  SHOCK: 48,            // the shockwave (x difficulty); the Ostara's is 40
  LOCK: 0.55, FIRE: 1.6,   // quicker than the Ostara (0.8 and 2.2)
  TRAVERSE: 0.9,        // how far the barrel swings either side of straight down
  BUTTON: [0.67, 0.33], // it buttons up and calls its fighters at these fractions of its strength
};
WARDEN.APEX = railApex(WARDEN);
const WARDEN_QUICK = Object.assign({}, WARDEN, { LOCK: 0.4, FIRE: 1.15 });   // the follow-up round, once it's burning
const WARDEN_NOTCH = [[-54, 52], [-15, 14], [15, 14], [54, 52]];
Object.assign(GROUND_TYPES, {
  atgun: { spr: 'atPit', turret: 'atGun', hp: 34, r: 14, score: 900, credits: 110, size: 22, sh: 2, update: updateAtGun },
  mammoth: { spr: 'mammoth', turret: 'mammothTurret', hp: 240, rect: [24, 34], score: 3000, credits: 300, size: 46, sh: 3, wreck: 36, update: updateMammoth },
  warden: { spr: null, hp: WARDEN.HP, rect: [76, 46], score: 15000, credits: 2400, size: 80, update: updateWarden, onKill: wardenDown },
  wcase: { spr: 'casemate', turret: 'htankTurret', hp: WARDEN.CASE, rect: [22, 16], score: 1500, credits: 200, size: 32, sh: 3, update: updateWardenCase },
  wflak: { spr: 'ftower', turret: 'flakTurret', hp: WARDEN.FLAK, rect: [21, 21], score: 1200, credits: 160, size: 32, sh: 6, update: updateWardenFlak },
  wrack: { spr: 'rackPad', turret: 'howlerRack', hp: WARDEN.RACK, rect: [20, 18], score: 1200, credits: 160, size: 30, sh: 3, update: updateWardenRack },
});
for (const k of ['warden', 'wcase', 'wflak', 'wrack']) BOSS_PARTS.add(k);

// The heavy guns (Mammoths, the Warden's casemates) are too tough to kill in
// the time a marker gives you, so a hard enough hit while one is laying its
// gun spoils the shot: `need` damage since the marker went up.
function spoilCheck(o, need) {
  if (!o.strike || o.strike.done) return false;
  if (o.aimHp === undefined) o.aimHp = o.hp;
  if (o.aimHp - o.hp < need) return false;
  const G = Game, [x, y] = friendXY(o.strike.target);
  o.strike.done = true; o.strike = null; o.aimHp = undefined;
  scorePop(o.sx, o.sy - 30, 'AIM SPOILED', PC.greenHi);
  G.reward(x, y, 150, 20);
  G.stats.saves = (G.stats.saves || 0) + 1;
  return true;
}
const spoilBar = (ctx, o, need) => {
  // how close the shot is to being spoiled, under the gun
  if (!o.strike || o.strike.done || o.aimHp === undefined) return;
  const u = clamp((o.aimHp - o.hp) / need, 0, 1), w = 30, y = o.sy + 26;
  ctx.fillStyle = PC.ink; ctx.fillRect(o.sx - w / 2 - 1, y - 1, w + 2, 4);
  ctx.fillStyle = PC.dark; ctx.fillRect(o.sx - w / 2, y, w, 2);
  ctx.fillStyle = PC.greenHi; ctx.fillRect(o.sx - w / 2, y, w * u, 2);
};
const MAMMOTH_SPOIL = 110, CASE_SPOIL = 80;

// An anti-tank gun: ranges on a tank, two rounds, both have to hit.
function updateAtGun(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.8 * dt);
    return false;
  }
  o.strike = null;
  if (o.sy < 40 || o.sy > H - 260 || G.state !== 'play') return false;
  o.cd = (o.cd === undefined ? rand(0.5, 1.8) : o.cd) - dt;
  if (o.cd <= 0) {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 480, maxY: H - 40, near: true });
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.1, dur: 3.4 });
      o.cd = rand(6.5, 8);
      if (!G.flags.atTalk) { G.flags.atTalk = true; G.say('enemy', 'Anti-tank guns, enemy armor in the wire! Fire at will!', 'talk'); }
    } else o.cd = 1;
  }
  return false;
}

// The Mammoth: a super-heavy tank. Every so often it marks one of ours for
// its main gun; the rest of the time it fights you, with heavy shells and a
// coaxial gun. Some roll south to meet the armor; some sit dug in.
function updateMammoth(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.advance && G.state === 'play' && o.sy > -60 && o.sy < 330) {
    o.d -= 22 * dt; o.sy = groundY(o.d);
    if (chance(dt * 8)) FX.add({ kind: 'smoke', x: o.sx + rand(-14, 14), y: o.sy - 34, size: 5, grow: 14, life: 1, alpha: 0.3, ground: true, layer: 'ground' });
  }
  if (o.strike && !o.strike.done) {
    if (spoilCheck(o, MAMMOTH_SPOIL)) { o.scd = rand(7, 9); return false; }
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.1 * dt);
    return false;
  }
  o.strike = null; o.aimHp = undefined;
  if (o.sy < 30 || o.sy > H - 200 || G.state !== 'play' || !p.alive) return false;
  o.scd = (o.scd === undefined ? rand(2, 4) : o.scd) - dt;
  if (o.scd <= 0) {
    // Act V's (noMark) only ever fight you
    const t = o.noMark ? null : pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: Math.max(480, o.sy + 80), maxY: H - 40 });
    o.scd = t ? rand(11, 13) : 1.5;
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL, dur: 5 });
      o.aimHp = o.hp;
      if (!G.flags.mammothTalk) { G.flags.mammothTalk = true; G.say('holm', "That's a Mammoth laying its gun on one of ours! Hit it hard, Kestrel, and spoil its aim!", 'tip'); }
      return false;
    }
  }
  const aim = headingOf(p.x - o.sx, p.y - o.sy);
  o.trot = turnToward(o.trot, aim, 0.9 * dt);
  if (o.sy > p.y - 60) return false;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.2, mx = o.sx + dirX(o.trot) * 60, my = o.sy + dirY(o.trot) * 60;
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) { o.burst--; o.burstT = 0.32; o.muzzle = 0.12; eShot(mx, my, o.trot, 165, SPR.bRed, 12, 7); Sfx.cannon(); G.shake(2); }
  } else if (o.fireT <= 0 && aligned) { o.burst = 2; o.burstT = 0; o.fireT = rand(3.8, 4.6) / G.diff; }
  o.mgT = (o.mgT === undefined ? 1.5 : o.mgT) - dt;
  if (o.mgT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.4) {
    o.mgT = rand(2.4, 3.0) / G.diff;
    const cx = o.sx + dirX(o.trot) * 18 + dirY(o.trot) * 6, cy = o.sy + dirY(o.trot) * 18 - dirX(o.trot) * 6;
    eFan(cx, cy, o.trot, 3, 0.16, 230, SPR.bOrange, 5);
    Sfx.eshot();
  }
  return false;
}

// ---------------------------------------------------------------------------
// The armor: line abreast, low on the screen, keeping pace with the camera
// ---------------------------------------------------------------------------
function armorUpdate(G, dt) {
  for (const f of G.friends) {
    if (!f.armor || f.dead) continue;
    f.roll = Math.max(0, f.roll - dt * 70);   // rolling up into line at the start
    const [sx, sy] = BT_SLOTS[f.slot];
    const x = sx + 16 * Math.sin(G.t * 0.25 + f.ph), y = sy + f.roll + 6 * Math.sin(G.t * 0.4 + f.ph * 2);
    const nd = G.cam + H - y, vx = (x - f.x) / Math.max(dt, 1e-3);
    f.x = x; f.d = nd; f.sx = x; f.sy = y;
    f.rot = clamp(vx * 0.01, -0.25, 0.25);
    const moving = G.scroll > 10 || f.roll > 0;
    if (moving && chance(dt * 5)) FX.add({ kind: 'smoke', x: f.sx + rand(-6, 6), y: f.sy + 18, size: 4, grow: 14, life: 1.1, alpha: 0.28, ground: true, layer: 'ground' });
  }
}

// Enemy ground units that reach the line are the armor's business: the
// nearest tank puts a round into them. Nothing for you: no pay, no credit
// toward objectives, no cargo, and no chain reaction into the neighbours.
const ARMOR_LINE = 585;   // the front of the leading tanks, on screen
function armorClear(G) {
  let tanks = null;
  for (const o of G.ground) {
    if (o.dead || !o.active || o.crushed || o.sinking !== undefined || o.fort || o.tag === 'boss' || isBossPart(o)) continue;
    const hh = o.def.rect ? o.def.rect[1] : (o.def.r || o.def.size * 0.5);
    if (o.sy + hh < ARMOR_LINE || o.sy > H + 40) continue;
    tanks = tanks || G.friends.filter(f => f.armor && !f.dead);
    if (!tanks.length) return;
    let f = tanks[0], bd = Infinity;
    for (const t of tanks) { const dd = dist2(t.sx, t.sy, o.sx, o.sy); if (dd < bd) { bd = dd; f = t; } }
    armorKill(G, f, o);
  }
}
function armorKill(G, f, o) {
  o.crushed = true;
  if (o.strike) { o.strike.done = true; o.strike = null; }
  for (const s of G.strikes) if (s.src === o) s.done = true;
  f.aimRot = headingOf(o.sx - f.sx, o.sy - f.sy); f.muzzle = 0.1; f.fireT = rand(1.4, 2.4);
  const mx = f.sx + dirX(f.aimRot) * 16, my = f.sy + dirY(f.aimRot) * 16;
  const life = clamp(Math.hypot(o.sx - mx, o.sy - my) / 900, 0.04, 0.14);
  FX.add({ kind: 'spark', x: mx, y: my, vx: (o.sx - mx) / life, vy: (o.sy - my) / life, life, size: 1.8, color: PC.hot, ground: true, layer: 'low' });
  FX.add({ kind: 'glow', spr: SPR.glowY, x: mx, y: my, size: 10, life: 0.08, alpha: 0.9, ground: true, layer: 'low' });
  G.later(life, () => { if (!o.dead) killGround(o, true, true); });
}

// ---------------------------------------------------------------------------
// The Warden: the Directorate's new gun in its fortress on the heights. The
// Ostara's hypersonic shell, laid faster: the shutters open as it lays its
// lane, and close again a moment after the shot. At two thirds and one third
// of its strength it buttons up and calls every fighter it has.
// ---------------------------------------------------------------------------
function placeWarden(add) {
  const o = add('warden', 300, BT.WARDEN, {
    tag: 'boss', deck: true, vstate: 'idle', brot: Math.PI, shutter: 0, recoil: 0,
    laneT: 0, lane: null, openT: 0, wakeT: 0, hideT: 0, buttons: 0, phase: 0,
  });
  const parts = [
    ['wcase', 170, BT.WARDEN - 30, {}], ['wcase', 430, BT.WARDEN - 30, {}],
    ['wflak', 70, BT.WARDEN + 40, {}], ['wflak', 530, BT.WARDEN + 40, {}],
    ['wrack', 300, BT.WARDEN + 92, {}],
  ];
  for (const [k, x, d, opts] of parts) add(k, x, d, Object.assign({ fort: o, deck: true, trot: Math.PI, rot: 0 }, opts));
  return o;
}

const wardenAwake = o => !!o && (o.vstate === 'fight' || o.vstate === 'buttoned');
const wardenPivot = o => [o.sx, o.sy + WARDEN.PIVOT];
function wardenMuzzle(o) {
  const [px, py] = wardenPivot(o);
  return [px + dirX(o.brot) * WARDEN.LEN, py + dirY(o.brot) * WARDEN.LEN];
}
// its strength as the bar shows it: the gun and its guard together
function wardenFrac(o) {
  const all = [o, ...Game.ground.filter(q => q.fort === o)];
  return all.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0) / (WARDEN.HP + 2 * WARDEN.CASE + 2 * WARDEN.FLAK + WARDEN.RACK);
}
const wardenAirLeft = G => G.air.filter(e => !e.dead && e.tag !== 'supply').length;

function wardenStart(G) {
  const o = G.ground.find(q => q.kind === 'warden');
  if (!o) return;
  G.warden = o; G.wardenShell = null;
  o.vstate = 'waking'; o.wakeT = 9.5;   // Control's warning first
  for (const q of G.ground) if (q.fort === o) q.deck = false;
}

function updateWarden(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  o.recoil = Math.max(0, o.recoil - dt * 30);
  if (o.vstate === 'idle' || o.vstate === 'wreck') { o.deck = true; return false; }
  G.hazards = [];
  const [px, py] = wardenPivot(o);
  const aim = clampAround(headingOf(p.x - px, p.y - py), Math.PI, WARDEN.TRAVERSE);
  o.openT = Math.max(0, o.openT - dt);
  if (o.vstate === 'waking') {
    o.brot = turnToward(o.brot, aim, 0.8 * dt);
    o.wakeT -= dt;
    if (o.wakeT <= 0 && G.state === 'play') {
      o.vstate = 'fight'; o.laneT = 0.6;
      bossEngage();
      G.say('enemy', 'Warden to all batteries: the enemy is on the heights. Open the shutters. Let us see what she can do.', 'talk');
    }
  } else if (o.vstate === 'buttoned') {
    // shutters locked; the barrel keeps following you behind them
    o.lane = null; o.hideT += dt;
    o.brot = turnToward(o.brot, aim, 0.8 * dt);
    const ready = (o.hideT > 12 && wardenAirLeft(G) <= 1) || o.hideT > 28;
    if (ready && G.state === 'play') { o.vstate = 'fight'; o.laneT = 1.2; wardenOpen(G, o); }
  } else if (G.state === 'play' && p.alive) {
    wardenGun(o, dt, aim);
    const next = WARDEN.BUTTON[o.buttons];
    if (next !== undefined && wardenFrac(o) < next) wardenButtonUp(G, o);
  }
  // the shutters are open while the gun is laid, and a moment after it fires
  const open = o.vstate === 'fight' && (o.lane || o.openT > 0);
  o.shutter = clamp(o.shutter + (open ? 4 : -2.2) * dt, 0, 1);
  o.deck = o.shutter < 0.5;
  if (o.lane && o.lane.t > 0.4) railHazards(G, WARDEN, ...wardenMuzzle(o), o.brot);
  if (o.phase >= 1 && chance(dt * (o.phase >= 2 ? 10 : 3))) smokePuff(o.sx + rand(-60, 60), o.sy + rand(-36, 30), rand(7, 12), { alpha: 0.5 });
  return false;
}

// track you, lay the lane, lock, fire; once it's burning, a quick second round follows
function wardenGun(o, dt, aim) {
  const G = Game, ph = o.phase;
  if (!o.lane) {
    o.brot = turnToward(o.brot, aim, [1.3, 1.45, 1.6][ph] * dt);
    o.laneT -= dt;
    if (o.laneT <= 0) {
      o.lane = { t: 0, fired: false, quick: false }; Sfx.warn();
      if (!o.warned) { o.warned = true; G.say('tinker', "Same gun as the Ostara, Lead, only quicker! Clear the whole cone, and hit her while the shutters are open!", 'tip'); }
    }
    return;
  }
  const L = o.lane, cfg = L.quick ? WARDEN_QUICK : WARDEN;
  L.t += dt;
  if (L.t < cfg.LOCK) o.brot = turnToward(o.brot, aim, 1.8 * dt);
  if (L.t >= cfg.FIRE && !L.fired) {
    L.fired = true;
    G.wardenShell = railShot(G, ...wardenMuzzle(o), o.brot);
    o.recoil = 18;
  }
  if (L.t >= cfg.FIRE + 0.25) {
    o.openT = 1.0;
    if (ph >= 2 && !L.quick) { o.lane = { t: 0, fired: false, quick: true }; Sfx.warn(); }
    else { o.lane = null; o.laneT = [rand(2.6, 3.2), rand(2.2, 2.7), rand(2.4, 2.9)][ph]; }
  }
}

function wardenShellUpdate(G, dt) {
  const s = G.wardenShell;
  if (s && !railShellUpdate(G, s, WARDEN, dt, direct => {
    if (direct) railDirectHit(G);
    else if (railShockHit(G, WARDEN.SHOCK) && !G.flags.wardenShock) {
      G.flags.wardenShock = true;
      G.later(0.8, () => G.say('bram', "She hits harder than the Ostara did, Lead! One more like that and I'm building you a new jet!", 'talk'));
    }
  })) G.wardenShell = null;
}

// at two thirds and one third: shutters down, and up come the fighters
function wardenButtonUp(G, o) {
  o.buttons++; o.phase = o.buttons;
  o.lane = null; o.openT = 0; o.vstate = 'buttoned'; o.hideT = 0;
  if (o.buttons === 1) {
    G.say('enemy', 'Warden to all squadrons: shutters down, we are taking hits! Every fighter you have, over the heights, now!', 'talk');
    G.later(2.6, () => G.say('tinker', "She's buttoned up tight, Lead! Here comes her air cover, and it's a lot of it!", 'tip'));
  } else {
    G.say('enemy', 'The Warden is burning! Shutters down! All fighters, protect the gun!', 'talk');
    G.later(2.6, () => G.say('control', "Another wave inbound, Kestrel. Hold on. She has to open up to fire.", 'tip'));
  }
  wardenSurge(G, o.buttons);
}
function wardenOpen(G, o) {
  Sfx.alarm();
  if (o.buttons === 1) G.say('tinker', "Shutters opening, Lead! Watch that cone!", 'tip');
  else {
    G.say('enemy', 'Warden: open up! Fire until the barrel melts!', 'talk');
    G.later(3, () => G.say('holm', "She's burning, Kestrel! Every man on these tanks is cheering you. Finish her!", 'talk'));
  }
}

const WARDEN_SURGE = [
  [[0, { type: 'cross', left: true, n: 5 }], [1.6, { type: 'cross', left: false, n: 5 }], [4, { type: 'lancer', xs: [150, 450] }],
    [6.5, { type: 'hover', xs: [140, 300, 460], drop: 'repair' }], [8.5, { type: 'vulture', xs: [300] }],
    [10.5, { type: 'bomber', x: 200, escorts: true }], [12, { type: 'transport', x: 420, drop: 'ammoMain', escorts: true }],
    [14, { type: 'uturn', left: true, n: 6 }]],
  [[0, { type: 'uturn', left: true, n: 6 }], [1, { type: 'uturn', left: false, n: 6 }], [3.5, { type: 'vulture', xs: [170, 430] }],
    [6, { type: 'lancer', xs: [120, 300, 480] }], [8, { type: 'cross', left: true, n: 6 }], [9.5, { type: 'bomber', x: 400, escorts: true }],
    [11, { type: 'hover', xs: [160, 440], drop: 'repair' }], [12.5, { type: 'transport', x: 180, drop: 'ammoSpecial', escorts: true }],
    [14, { type: 'cross', left: false, n: 6 }]],
];
function wardenSurge(G, n) {
  G.later(1, () => G.showBanner('WARNING', 'Enemy fighters inbound', 2.5, PC.redHi));
  for (const [t, w] of WARDEN_SURGE[n - 1]) G.later(1.5 + t, () => { if (G.state === 'play' && wardenAwake(G.warden)) runWave(w); });
}

function updateWardenCase(o, dt) {
  const G = Game, f = o.fort, p = G.player;
  o.tx = o.sx; o.ty = o.sy + 4;
  if (!wardenAwake(f) || G.state !== 'play') return false;
  // between shots at the armor, the casemate's machine guns work you over
  o.mgT = (o.mgT === undefined ? rand(1, 2.5) : o.mgT) - dt;
  if (o.mgT <= 0 && p.alive) {
    o.mgT = rand(2.2, 2.8) / G.diff;
    eFan(o.sx + (o.sx < W / 2 ? 14 : -14), o.sy + 16, aimFrom(o.sx, o.sy + 16), 3, 0.14, 210, SPR.bOrange, 6);
    Sfx.eshot();
  }
  if (o.strike && !o.strike.done) {
    if (spoilCheck(o, CASE_SPOIL)) { o.cd = rand(6, 8); return false; }
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.tx, y - o.ty), 1.2 * dt);
    return false;
  }
  o.strike = null; o.aimHp = undefined;
  o.cd = (o.cd === undefined ? rand(3, 6) : o.cd) - dt * (f.phase >= 2 ? 1.3 : 1);
  if (o.cd <= 0) {
    const t = pickStrikeTarget(o.tx, o.ty, { kinds: ['ground'], minY: 480, maxY: H - 40 });
    o.cd = t ? rand(10, 12) : 1.5;
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL, dur: 5 });
      o.aimHp = o.hp;
      if (!G.flags.caseTalk) { G.flags.caseTalk = true; G.say('holm', "The casemate guns are laying on our tanks! Hit them hard and spoil their aim, Kestrel!", 'tip'); }
    }
  }
  return false;
}
function updateWardenFlak(o, dt) {
  const G = Game, p = G.player, f = o.fort;
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 2.4 * dt);
  if (!wardenAwake(f) || G.state !== 'play' || !p.alive) return false;
  o.cd = (o.cd === undefined ? rand(2, 4) : o.cd) - dt * (f.phase >= 2 ? 1.25 : 1);
  if (o.cd <= 0) {
    o.cd = rand(4.0, 4.6) / G.diff; o.muzzle = 0.12;
    flakShell(o.sx + dirX(o.trot) * 16, o.sy + dirY(o.trot) * 16, p.x + rand(-30, 30), p.y + rand(-24, 16), 250, 10);
  }
  return false;
}
function updateWardenRack(o, dt) {
  const G = Game, p = G.player, f = o.fort;
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 1.6 * dt);
  if (!wardenAwake(f) || G.state !== 'play' || !p.alive) return false;
  o.cd = (o.cd === undefined ? 4 : o.cd) - dt;
  if (o.cd <= 0) {
    o.cd = (f.phase >= 2 ? 5.4 : rand(6, 6.8)) / G.diff / ngpMslR(); o.muzzle = 0.15;
    const spread = ngpSpread(f.phase ? [-0.6, -0.2, 0.2, 0.6] : [-0.35, 0, 0.35]);
    for (const a of spread) launchMissile(o.sx + a * 10, o.sy + 10, o.trot + a);
  }
  return false;
}

function wardenDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.shutter = 0; o.lane = null; G.hazards = []; G.wardenShell = null;
  for (const q of G.ground) if (q.fort === o && !q.dead) G.later(rand(0.2, 1.4), () => { if (!q.dead) killGround(q, true); });
  G.eBullets.length = 0;
  G.say('enemy', 'The Warden is hit! Magazine fire! Abandon the gun, abandon the gun!', 'talk');
  for (let k = 0; k < 14; k++) G.later(k * 0.18, () => explosion(o.sx + rand(-80, 80), o.sy + rand(-50, 50), rand(30, 56), { ground: true }));
  G.later(2.6, () => {
    explosion(o.sx, o.sy, 150, { ground: true });
    G.whiteout = 0.6; G.shake(24);
    Terrain.decal(o.x, o.d, 110, decalCrater(70));
    G.smokers.push({ x: o.x, d: o.d, t: 30, rate: 0.05, size: 26, cd: 0 });
    G.warden = null;
    G.onBossKilled();
  });
  return false;
}

function breakthroughBar(G) {
  const o = G.warden;
  if (!o || o.vstate === 'idle' || o.vstate === 'wreck') return null;
  const tag = o.vstate === 'buttoned' ? 'BUTTONED UP' : o.phase >= 2 ? 'BURNING' : o.deck ? 'SHUTTERS CLOSED' : 'SHUTTERS OPEN';
  return ['THE WARDEN', wardenFrac(o), tag];
}

// the embrasure, as a path, for clipping the gun and its shutters
function wardenNotchPath(ctx, o) {
  WARDEN_NOTCH.forEach(([x, y], i) => (i ? ctx.lineTo(o.sx + x, o.sy + y) : ctx.moveTo(o.sx + x, o.sy + y)));
  ctx.closePath();
}

// the casemate, the gun showing through its embrasure, the shutters, the lane
function breakthroughDrawGround(ctx, G) {
  for (const q of G.ground) {
    if (q.dead || !q.active) continue;
    if (q.kind === 'mammoth') spoilBar(ctx, q, MAMMOTH_SPOIL);
    else if (q.kind === 'wcase') spoilBar(ctx, q, CASE_SPOIL);
  }
  const o = G.ground.find(q => q.kind === 'warden');
  if (!o || o.sy < -200 || o.sy > H + 260) return;
  const wreck = o.vstate === 'wreck';
  drawSpr(ctx, SPR.warden, o.sx, o.sy, 0, 1, 1, 1, 'cast');
  drawSpr(ctx, SPR.warden, o.sx, o.sy);
  if (o.flash > 0 && !o.deck) drawSpr(ctx, SPR.warden, o.sx, o.sy, 0, 1, 0.25, 1, 'white');
  // the gun runs out as the shutters open, and back in behind them as they
  // close; it shows only through the embrasure and beyond the south wall
  const [px, py] = wardenPivot(o);
  const back = (1 - (wreck ? 0.35 : o.shutter)) * 136 + o.recoil;
  const bx = px - dirX(o.brot) * back, by = py - dirY(o.brot) * back;
  ctx.save();
  ctx.beginPath(); ctx.rect(-60, o.sy + 52, W + 120, H + 400); wardenNotchPath(ctx, o); ctx.clip();
  drawSpr(ctx, SPR.wardenBarrel, bx + 4, by + 6, o.brot, 1, 0.3, 1, 'shadow');
  drawSpr(ctx, SPR.wardenBarrel, bx, by, o.brot);
  if (o.flash > 0 && !o.deck) drawSpr(ctx, SPR.wardenBarrel, bx, by, o.brot, 1, 0.25, 1, 'white');
  if (wreck) drawSpr(ctx, SPR.wardenBarrel, bx, by, o.brot, 1, 0.6, 1, 'dark');
  ctx.restore();
  if (wreck) {
    drawSpr(ctx, SPR.warden, o.sx, o.sy, 0, 1, 0.55, 1, 'dark');
    if (chance(0.3)) FX.add({ kind: 'glow', spr: SPR.glowO, x: o.sx + rand(-60, 60), y: o.sy + rand(-30, 30), size: rand(14, 26), life: 0.2, alpha: 0.8, ground: true, layer: 'low' });
    return;
  }
  // the shutters: two steel leaves that slide apart into the walls
  ctx.save();
  ctx.beginPath(); wardenNotchPath(ctx, o); ctx.clip();
  const slide = 56 * o.shutter;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? o.sx - 56 - slide : o.sx + slide;
    ctx.fillStyle = '#1b1d1a'; ctx.fillRect(x0, o.sy + 12, 56, 42);
    ctx.fillStyle = o.deck ? '#717068' : '#88867b'; ctx.fillRect(x0 + 1, o.sy + 13, 54, 40);
    ctx.fillStyle = '#5c5d55'; ctx.fillRect(x0 + 1, o.sy + 29, 54, 2);
    ctx.fillStyle = '#c79a2e'; for (let k = 0; k < 4; k++) ctx.fillRect(x0 + 5 + k * 13, o.sy + 45, 7, 3);
  }
  ctx.restore();
  if (wardenAwake(o) && o.deck) {
    // armored: a faint shimmer so it reads as closed up
    ctx.globalAlpha = 0.18 + 0.1 * Math.sin(G.t * 6);
    ctx.fillStyle = '#efb055'; ctx.fillRect(o.sx - 76, o.sy - 46, 152, 4);
    ctx.globalAlpha = 1;
  }
  // the lane the gun is laid on, and its blast cone
  if (o.lane && o.vstate === 'fight') railDrawLane(ctx, G, o.lane.quick ? WARDEN_QUICK : WARDEN, ...wardenMuzzle(o), o.brot, o.lane.t);
}

// over the aircraft: the Warden's shell
function breakthroughDrawAir(ctx, G) {
  if (G.wardenShell) railDrawShell(ctx, G.wardenShell, WARDEN);
}

// escorts while it fights (its surges cover the times it's buttoned up)
function wardenEscorts(G) {
  const seq = [
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] },
    { type: 'cross', left: true, n: 5 }, { type: 'lancer', xs: [140, 460] },
    { type: 'transport', x: 300, drop: 'ammoMain' }, { type: 'vulture', xs: [300] },
    { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 3 }, { type: 'uturn', left: false, n: 6 },
    { type: 'transport', x: 200, drop: 'ammoSpecial' }, { type: 'bomber', x: 300, escorts: true }, { type: 'cross', left: false, n: 5 },
  ];
  let i = 0;
  const next = () => {
    const o = G.warden;
    if (!o || o.vstate === 'wreck' || G.state !== 'play') return;
    if (o.vstate === 'fight') runWave(seq[i++ % seq.length]);
    G.later(8, next);
  };
  G.later(10, next);
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots comes into view
// during them (see the script for where they fall).
// ---------------------------------------------------------------------------
function placeBreakthrough(m, seed) {
  const R = makeRng(seed ^ 0xbb67ae85);
  const { list, add, reserve, digIn: place, finish } = groundPlacer(m);
  const side = (d, lo, hi) => clamp(m.roadX(d) + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi), 40, W - 40);
  const facing = k => (k === 'tank' || k === 'htank' || k === 'mammoth' ? { rot: Math.PI, trot: Math.PI } : { trot: Math.PI });
  const P = (k, d, opts = {}, lo = 60, hi = 240) => place(k, side(d, lo, hi), d, Object.assign(facing(k), opts));

  // the armor, rolling up from behind into line
  BT_ARMOR.forEach((k, i) => {
    const [x, y] = BT_SLOTS[i];
    list.push(makeFriend(k, x, H - y - 320, { tag: 'armor', armor: true, column: true, slot: i, roll: 320, ph: R() * TAU }));
  });

  // the Kessel belt: three trench lines of guns, wire and dug-in armor
  BT.LINE.forEach((d, i) => {
    for (let x = R.range(40, 90); x < W - 30; x += R.range(100, 150)) {
      const k = R.chance(0.3) ? 'atgun' : R.chance(0.35) ? 'bunker' : R.chance(0.4) ? 'aa' : 'flak';
      place(k, x, d + R.range(-6, 12), Object.assign(facing(k), { tag: k === 'atgun' ? 'atgun' : 'line' }));
    }
    if (i === 1) P('htank', d + 120, { tag: 'line' });
  });
  P('sam', BT.LINE[2] + 160, { tag: 'line' });

  // the reserve line
  for (const [k, d] of [['atgun', 4400], ['flak', 4550], ['htank', 4750], ['atgun', 4950], ['aa', 5100], ['mammoth', 5350], ['hailstorm', 5550],
    ['atgun', 5750], ['flak', 5900], ['htank', 6100], ['sam', 6250], ['atgun', 6450], ['aa', 6600]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : k === 'mammoth' ? { tag: 'mammoth' } : {});
  for (const x of [120, 300, 480]) place('bunker', x, BT.RES1 - 150, { trot: Math.PI, tag: 'line' });

  // open country: the counterattack rolls south to meet us, and a supply depot
  for (const [k, d, o] of [['mammoth', 8350, { advance: true, tag: 'mammoth' }], ['tank', 8400, {}], ['tank', 8500, {}], ['aa', 8650, {}], ['atgun', 8850, { tag: 'atgun' }],
    ['hailstorm', 9100, {}], ['mammoth', 9450, { advance: true, tag: 'mammoth' }], ['htank', 9550, {}], ['flak', 9700, {}], ['atgun', 10000, { tag: 'atgun' }],
    ['mammoth', 10550, { advance: true, tag: 'mammoth' }], ['tank', 10600, {}], ['sam', 10750, {}], ['aa', 10950, {}], ['atgun', 11150, { tag: 'atgun' }]]) P(k, d, o);
  // a supply column parked under the trees
  for (const [k, x, d] of [['parkedM', 470, 9850], ['parkedC', 530, 9980]]) { const o = place(k, x, d, { rot: Math.PI }); if (o) reserve(o.x, o.d, 50); }
  const convoy = (d0, kinds) => kinds.forEach((k, i) => add(k, 0, d0 + i * 50, { road: true, dir: -1, speed: 14, lane: i % 2 ? 5 : -5 }));
  convoy(8750, ['truck', 'truck', 'truck', 'truck']);

  // Halden
  for (const [k, d] of [['bunker', 12650], ['aa', 12800], ['atgun', 12950], ['ftower', 13050], ['htank', 13150], ['flak', 13300], ['sam', 13400], ['mammoth', 13550], ['atgun', 13800],
    ['aa', 13950], ['ftower', 14050], ['hailstorm', 14150], ['bunker', 14350], ['hailstorm', 14450], ['atgun', 14600], ['flak', 14800]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : k === 'mammoth' ? { tag: 'mammoth' } : {}, 40, 260);
  convoy(13700, ['truck', 'truck', 'scarrier', 'truck']);

  // Grau airfield: jets in their revetments, hangars and the tower to the west
  for (const v of m.revets) add('jet', v.x + (v.x < BT.RWX ? 6 : -6), v.d, { tag: 'field', rot: v.x < BT.RWX ? Math.PI / 2 : -Math.PI / 2 });
  for (const [k, x, d] of [['hangar', 90, 16700], ['hangar', 80, 17300], ['tower', 140, 17700], ['radar', 70, 18050], ['hangar', 90, 18400], ['fuel', 150, 18700], ['fuel', 110, 18750]]) {
    const o = place(k, x, d, { tag: 'field' }); if (o) reserve(o.x, o.d, 40);
  }
  for (const [k, d] of [['flak', 16400], ['aa', 16600], ['hailstorm', 16800], ['sam', 17000], ['ftower', 17450], ['atgun', 17600], ['aa', 17900], ['hailstorm', 18100], ['flak', 18250], ['ftower', 18450], ['atgun', 18600], ['sam', 18850]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : {}, 40, 200);

  // the Kessel heights: guns on the shoulders, Mammoths hull-down on the bends
  for (const [k, d] of [['bunker', 20550], ['flak', 20750], ['atgun', 20950], ['mammoth', 21350], ['aa', 21550], ['ftower', 21850], ['atgun', 22150],
    ['hailstorm', 22400], ['mammoth', 22750], ['bunker', 23000], ['flak', 23250], ['atgun', 23550], ['sam', 23800], ['ftower', 24050], ['aa', 24350]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : k === 'mammoth' ? { tag: 'mammoth' } : {}, 40, 200);

  placeWarden(add);
  return finish();
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function breakthroughScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // the jump-off
  S.push({ d: 0, banner: true });
  brief(20, 'varga', "All units, Varga. The Breakthrough is go. Kestrel, Two: the armor is yours, all the way up the Kessel heights.");
  brief(30, 'holm', "Holm, riding the lead tank. Six years we've looked at that line, Kestrel. Let's go through it.");
  chat(1150, 'tinker', "Two on your wing. Nine vehicles, Lead. Let's keep the count there.");
  wave(1200, { type: 'column', x: 180, n: 5 });
  wave(1450, { type: 'sine', x: 420, n: 6 });

  // the Kessel belt
  wave(1700, { type: 'cross', left: true, n: 5 });
  wave(1950, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(2200, { type: 'hover', xs: [160, 440] });
  chat(2300, 'enemy', 'Kessel line to all sectors: enemy armor in the wire! This is not a raid. Hold every trench!');
  wave(2450, { type: 'lancer', xs: [300] });
  wave(2650, { type: 'uturn', left: false, n: 6 });
  wave(2850, { type: 'transport', x: 250, drop: 'ammoMain' });
  brief(2950, 'holm', "We're through the first lines! Their reserve line is next: gun pits, and something big dug in behind. Keep them off us, Kestrel.");

  // the reserve line
  wave(3550, { type: 'vulture', xs: [300] });
  wave(3800, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(4100, { type: 'sine', x: 200, n: 6 });
  wave(4350, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(4650, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(4900, { type: 'cross', left: false, n: 5 });
  wave(5150, { type: 'transport', x: 350, drop: 'ammoSpecial', escorts: true });
  wave(5450, { type: 'lancer', xs: [180, 420] });
  wave(5800, { type: 'uturn', left: true, n: 6 });
  wave(6150, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  brief(6750, 'control', "Kestrel, Harrow Control. The belt is broken. Recon has Mammoth tanks forming up in the open country beyond. They're coming to meet you.");

  // open country
  wave(7400, { type: 'uturn', left: true, n: 6 });
  chat(7500, 'enemy', 'Panzer regiment Kessel, advance! Throw them back into the wire!');
  wave(7700, { type: 'vulture', xs: [170, 430] });
  wave(8000, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  wave(8550, { type: 'cross', left: true, n: 5 });
  wave(8800, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(9200, { type: 'hover', xs: [160, 440], drop: 'repair' });
  chat(9450, 'tinker', "Supply trucks parked under the trees, Lead! Crack them open if your racks are low.");
  wave(9500, { type: 'sine', x: 380, n: 6 });
  wave(9800, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(10100, { type: 'column', x: 200, n: 4 });
  wave(10400, { type: 'lancer', xs: [180, 420] });
  wave(10700, { type: 'cross', left: false, n: 5 });
  brief(11300, 'holm', "The counterattack's broken! Halden is ahead, what's left of it. Watch the ruins for guns, Kestrel.");

  // Halden
  wave(11850, { type: 'column', x: 400, n: 5 });
  wave(12050, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(12350, { type: 'cross', left: false, n: 6 });
  wave(12650, { type: 'vulture', xs: [160, 440] });
  wave(12950, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(13250, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(13400, { type: 'thunder', xs: [200, 400] });
  wave(13550, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(13850, { type: 'uturn', left: true, n: 6 });
  wave(14150, { type: 'sine', x: 220, n: 6 });
  wave(14450, { type: 'lancer', xs: [160, 440] });
  brief(14950, 'varga', "Grau airfield is next, Kestrel. Their fighters will try to get off the ground. Catch them in their revetments.");

  // Grau airfield
  wave(15500, { type: 'column', x: 200, n: 6 });
  wave(15750, { type: 'sine', x: 420, n: 6 });
  chat(15900, 'enemy', 'Grau tower, scramble everything! The enemy is over the field!');
  wave(16100, { type: 'cross', left: true, n: 6 });
  wave(16400, { type: 'lancer', xs: [180, 420] });
  wave(16700, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(17150, { type: 'thunder', xs: [150, 450], escorts: true });
  wave(17300, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(17600, { type: 'uturn', left: false, n: 6 });
  wave(17900, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  wave(18200, { type: 'cross', left: false, n: 5 });
  wave(18500, { type: 'hover', xs: [160, 440] });
  brief(19000, 'holm', "There's the heights, Kestrel, and the Warden on top. Their new gun, finished last week, and our tanks are what they built it for. We're going up.");

  // the Kessel heights
  wave(19600, { type: 'cross', left: false, n: 5 });
  wave(19850, { type: 'hover', xs: [160, 440], drop: 'repair' });
  wave(20150, { type: 'vulture', xs: [170, 430] });
  wave(20450, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(20750, { type: 'column', x: 350, n: 4 });
  wave(21050, { type: 'sine', x: 200, n: 6 });
  wave(21350, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  chat(21500, 'enemy', 'Warden to the heights: enemy armor on the lower slopes. Load the main gun.');
  wave(21700, { type: 'uturn', left: true, n: 6 });
  wave(22000, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(22300, { type: 'transport', x: 250, drop: 'credits' });
  wave(22450, { type: 'thunder', xs: [300] });
  wave(22600, { type: 'lancer', xs: [150, 450] });
  wave(22900, { type: 'cross', left: true, n: 5 });
  wave(23200, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(23500, { type: 'hover', xs: [160, 440] });
  wave(23850, { type: 'uturn', left: false, n: 6 });
  brief(24450, 'varga', "This is it, Kestrel. Silence that gun and the Kessel line is finished. Everything since the coast comes down to this.");
  S.push({ d: BT.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const BREAKTHROUGH_OBJECTIVES = [
  { id: 'armor', label: 'Keep the armor rolling', bonus: 400, protect: true, maxLoss: 4, hud: 'ARMOR' },
  { id: 'line', label: 'Break the Kessel belt', bonus: 200, frac: 0.6 },
  { id: 'atgun', label: 'Knock out the anti-tank guns', bonus: 200, frac: 0.7 },
  { id: 'mammoth', label: 'Destroy the Mammoth tanks', bonus: 250, frac: 0.5 },
  { id: 'field', label: 'Wreck Grau airfield', bonus: 150, frac: 0.6 },
  { id: 'boss', label: 'Silence the Warden', bonus: 1200, hidden: true, total: 1 },
];

const BREAKTHROUGH_ZONES = [
  [0, 'The jump-off'], [BT.LINE[0] - 300, 'The Kessel belt'], [BT.RES0 + 100, 'The reserve line'], [BT.OPEN0 + 200, 'Open country'],
  [BT.TOWN0, 'Halden'], [BT.FIELD0 + 100, 'Grau airfield'], [BT.HILLS0 + 200, 'The Kessel heights'], [BT.WARDEN - 300, 'The Warden'],
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function breakthroughInit(G) {
  G.warden = null; G.wardenShell = null; G.hazards = [];
  wingInit(G);
}
function breakthroughUpdate(G, dt) {
  armorUpdate(G, dt);
  armorClear(G);
  wardenShellUpdate(G, dt);
}
function breakthroughJumped(G, d) {
  for (const f of G.friends) if (f.armor && !f.lost) { f.dead = false; f.passed = false; f.roll = 0; }
}
function breakthroughStartBoss(G) {
  G.showBanner('WARNING', 'The Warden: their new gun on the heights', 3, PC.redHi);
  G.targetScroll = 0;
  wardenStart(G);
  wardenEscorts(G);
  G.later(1.4, () => G.say('control', "That's the Warden! The Ostara's gun, lane and cone, but quicker. It's armored until the shutters open to fire, and its casemates are laying on our tanks!", 'brief'));
}
