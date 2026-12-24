'use strict';
// ---------------------------------------------------------------------------
// Operation Greywater (Act I, mission 4, the end of Act I): retake Greywater
// airfield. Tinker flies on your wing in her new Shrike. You escort three
// transports carrying the 3rd Airborne to the drop zone, cover the
// paratroopers against the armored counterattack (the scroll slows right down
// while they dig in), then run down the heavy transport Condor as it tries to
// fly the Directorate's staff out. If the Condor escapes the mission still
// counts: Greywater is what we came for.
// ---------------------------------------------------------------------------

const GZ = {
  FIELD: 5400, FIELD1: 7150,    // Greywater airfield; the drop zone is the common south of its gate
  DROP: 4750,                   // cam distance where the transports open their doors
  END: 6600,                    // for the HUD progress bar
  GEN_END: 26000,               // the Condor chase covers a lot of ground
};
const DZ_SCROLL = 11, DZ_TIME = 44;

const GREYWATER_STOPS = [[-1e9, [80, 88, 54]], [GZ.FIELD - 600, [84, 90, 56]], [GZ.FIELD, [88, 92, 60]], [GZ.FIELD1 + 300, [74, 84, 50]], [1e9, [64, 76, 46]]];

// ---------------------------------------------------------------------------
// The map: the Grey's valley with its river road and three villages, the
// common the 3rd lands on, Greywater airfield as mission 1 left it (airfieldPlan,
// land.js), and beyond it woods and farmland in turn for the Condor chase.
// ---------------------------------------------------------------------------
const GW_GATE_X = 158, GW_VILLAGES = [[1130, 1450], [2730, 3060], [4040, 4350]];

function generateGreywater(seed) {
  const R = makeRng(seed ^ 0x27d4eb2f);
  const m = { seed, stops: GREYWATER_STOPS, shadeGround: shadeGreywater, paint: paintGreywater };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;
  const A = m.air = airfieldPlan(GZ.FIELD, GZ.FIELD1), F0 = 4820;    // fields as far as here, then the common
  // the river road up the valley to the airfield gate, and the north road, which comes in past the field
  const south = d => lerp(150 + 66 * Math.sin(d * 0.0011 + p0) + 16 * Math.sin(d * 0.0037 + p1), GW_GATE_X, smooth(A.d0 - 640, A.d0 - 80, d));
  const north = d => lerp(-90, 300 + 130 * Math.sin(d * 0.0009 + p2) + 36 * Math.sin(d * 0.0031 + p3), smooth(A.d1 - 60, A.d1 + 620, d));
  m.roadX = d => (d < (A.d0 + A.d1) / 2 ? south(d) : north(d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = A.apron.d0 + 4;
  m.roads = [{ x: south, d0: m.road0, d1: m.road1, half: 11 }, { x: north, d0: A.d1 - 60, d1: GZ.GEN_END, half: 11 }];
  m.onRoad = (x, d, r) => (d < m.road1 + 20 || d > A.d1 + 20) && Math.abs(x - m.roadX(d)) < 16 + r;
  const roadA = d => Math.atan2(m.roadX(d + 1) - m.roadX(d - 1), 2);
  // the Grey, east of the road, bending away before the common
  m.riverX = d => m.roadX(Math.min(d, 4100)) + 168 + 34 * Math.sin(d * 0.0021 + p1) + 420 * smooth(4180, 4760, d);
  m.riverW = d => 19 + 3 * Math.sin(d * 0.004 + p2);
  const bank = (x, d) => (d < F0 ? Math.abs(x - m.riverX(d)) - m.riverW(d) : 999);
  m.lakes = [];
  const inLake = (x, d, r) => m.lakes.some(l => blobInside(l, x, d) > -r);
  m.onWater = (x, d) => bank(x, d) < 3 || inLake(x, d, 4);
  m.inField = (x, d, pad = 0) => d > A.d0 - pad && d < A.d1 + pad && x > A.x0 - pad && x < A.x1 + pad;

  m.lanes = [landLane(m.roadX, 2900, 1, 50, 40), landLane(m.roadX, 4190, -1, 30, 20)];
  const T = landTools(m), { prop, patch, link, isFree, onLane } = T;

  // ---- the country north of the field: woods and farmland, turn about ----
  m.belts = [];
  for (let d = A.d1 + 40, i = 0; d < GZ.GEN_END; i++) { const len = R.range(1900, 2500); m.belts.push({ wood: i % 2 === 0, d0: d, d1: d + len }); d += len; }
  const farms = m.belts.filter(b => !b.wood);
  for (const b of m.belts) if (b.wood) {
    const ld = b.d0 + (b.d1 - b.d0) * R.range(0.45, 0.7), rx = m.roadX(ld), r = R.range(70, 110), x = rx > 300 ? rx - r * 1.1 - 50 : rx + r * 1.1 + 50;
    if (ld > A.d1 + 700) m.lakes.push(landBlob(R, clamp(x, -10, W + 10), ld, r, 0.8));
  }

  // ---- fields each side of the road ----
  const tame = (v, c, prev, type) => (OPEN_GROUND[type] ? 0 : ['pasture', 'rough', 'hay', 'stubble', 'plough'][Math.abs(v * 7 | 0) % 5]);
  const guns = (v, c, prev, type) => (c < 2 && v > 1500 ? tame(v, c, prev, type) : 0);      // the flak belt digs in here
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: m.roadX, s, d0: -100, d1: F0, n: 3, gaps: GW_VILLAGES, type: guns }));
  for (const b of farms) { b.v = [(b.d0 + b.d1) / 2 - 180, (b.d0 + b.d1) / 2 + 180]; for (const s of [-1, 1]) m.grids.push(parcelGrid(R, { x: m.roadX, s, d0: b.d0, d1: b.d1, n: 3, gaps: [b.v] })); }

  // ---- villages, and farms between them ----
  const fits = (x, d, r) => bank(x, d) > 16 + r && !onLane(x, d, r + 2);
  GW_VILLAGES.forEach(([v0, v1], i) => landVillage(m, R, T, { x: m.roadX, a: roadA, v0, v1, fits, ruin: [0, 0.12, 0.3][i], big: i === 1 ? 0.3 : 0, church: { s: -1, v: v0 + (i === 1 ? 90 : 230), k: i } }));
  farms.forEach((b, i) => { const s = m.roadX((b.v[0] + b.v[1]) / 2) > 300 ? -1 : 1; landVillage(m, R, T, { x: m.roadX, a: roadA, v0: b.v[0], v1: b.v[1], fits, big: i % 2 ? 0.3 : 0, church: { s, v: b.v[0] + 180, k: i } }); });
  let last = -1e9;
  for (const G of m.grids) for (const p of G.cols[0].ps) {
    const vc = (p.v0 + p.v1) / 2, x = G.x(vc) + G.s * 82;
    if (p.type === 'village' || p.v1 - p.v0 < 122 || Math.abs(vc - last) < 420 || x < 54 || x > W - 54 || bank(x, vc) < 74 || bank(x + G.s * 40, vc) < 24 || vc > 4500 && vc < A.d1 || onLane(x, vc, 60)) continue;
    last = vc; landFarm(m, R, T, G, p, roadA);
  }
  // the lane east crosses the Grey on a stone bridge
  { const l = m.lanes[0]; let x = m.riverX(2900); for (let i = 0; i < 6; i++) x = m.riverX(l.at(x)); m.span = { x, d: l.at(x) }; prop('span', 62, Math.PI / 2 - Math.atan((l.at(x + 4) - l.at(x - 4)) / 8), x, m.span.d, 24); }

  // ---- the airfield. The counterattack rolls over d0+150 to d0+690 between
  // x 75 and 565, so whatever stood there is burnt down to its floor ----
  airfieldSurfaces(A, T);
  const at = dv => A.d0 + dv, ruin = (x, dv, w, h) => patch('burnt', x - w / 2, x + w / 2, at(dv) - h / 2, at(dv) + h / 2, { c: 1, n: 1.5 });
  link('dirt', 9, 558, at(60), 558, A.d1 - 60); link('dirt', 9, 558, at(60), GW_GATE_X, at(60));
  for (const [x, dv, v] of [[56, 96, 0], [90, 96, 1], [56, 150, 1], [56, 204, 0]]) prop('hut', v, 0, x, at(dv), 22);
  ruin(90, 154, 24, 42); ruin(90, 210, 24, 42);
  prop('office', 1, Math.PI / 2, 214, at(110), 26); prop('watertower', 0, 0, 252, at(150), 14);
  ruin(206, 196, 46, 46); ruin(486, 350, 28, 52); ruin(514, 650, 42, 24);
  for (const [k, dv] of [[0, 360], [1, 650]]) ruin(112, dv, 80, 58);
  prop('shed', 1, Math.PI / 2, 112, at(910), 44); prop('shed', 0, Math.PI / 2, 112, at(1150), 44);
  prop('ctower', 0, 0, 46, at(910), 18);
  for (let dv = 730, i = 0; dv < 1420; dv += 105, i++) { patch('ash', 184, 240, at(dv) - 22, at(dv) + 22, { c: 20, n: 20 }); if (i % 4 !== 2) prop('jetwreck', i, Math.PI / 2 + R.range(-0.25, 0.25), 212 + R.range(-6, 6), at(dv), 22); }
  for (const dv of [310, 415, 520, 625]) patch('ash', 190, 234, at(dv) - 18, at(dv) + 18, { c: 16, n: 18 });       // and the marks of the rest
  for (const dv of [745, 1000]) { prop('dispersal', 0, Math.PI, 512, at(dv), 34); patch('yard', 474, 552, at(dv) - 34, at(dv) + 34, { c: 10, n: 8 }); prop(dv < 800 ? 'jetwreck' : 'hut', 1, Math.PI / 2, 514, at(dv), 20); }
  for (const dv of [1290, 1370]) { prop('dispersal', 0, Math.PI, 508, at(dv), 34); patch('concrete', 474, 536, at(dv) - 22, at(dv) + 22, { c: 3, n: 3, seed: dv }); prop('crates', dv % 7, 0, 512, at(dv), 12); link('taxi', 16, A.runway.x + 20, at(dv), 490, at(dv)); }
  prop('hut', 2, 0, 56, A.d1 - 120, 22); prop('hut', 2, 0, 92, A.d1 - 120, 22); ruin(136, 1640, 30, 24);
  for (const [x, dv] of [[505, 1550], [545, 1510], [520, 1600]]) patch('ash', x - 17, x + 17, at(dv) - 17, at(dv) + 17, { c: 17, n: 14 });    // the fuel, long gone
  for (const x of [A.apron.x0 + 4, A.apron.x1 - 4]) for (let d = A.apron.d0 + 480; d < A.apron.d1; d += 230) prop('lampmast', 0, 0, x, d);

  // ---- bomb craters, thickest down the runway ----
  m.craters = [];
  const paved = (x, d) => Math.abs(x - A.runway.x) < A.runway.w / 2 && d > A.runway.d0 && d < A.runway.d1 || Math.abs(x - A.taxi.x) < 11 && d > A.taxi.d0 && d < A.taxi.d1 || x > A.apron.x0 && x < A.apron.x1 && d > A.apron.d0 && d < A.apron.d1;
  for (let i = 0; i < 130; i++) {
    const rw = R.chance(0.34), d = R.range(A.d0 - 260, A.d1 + 40), x = rw ? A.runway.x + R.range(-24, 24) : R.range(40, 560), r = rw ? R.range(8, 15) : R.range(5, 12);
    if (rw && (d < A.runway.d0 || d > A.runway.d1)) continue;
    if (m.onRoad(x, d, r) || !isFree(x, d, r + 6) || m.craters.some(k => dist2(k.x, k.d, x, d) < (k.r + r + 7) ** 2)) continue;
    m.craters.push({ x, d, r, hard: paved(x, d), wet: !paved(x, d) && R.chance(0.3) });
  }

  // ---- what may stand where ----
  const inPlay = (x, d, r) => d > A.d0 - 330 && d < A.d1 + 20 && x > -10 && x < W + 10 && (d < A.d0 - 8 || m.inField(x, d, r + 6));     // the common and the field stay open
  m.reserved = (x, d, r) => (m.inField(x, d, 20) && (Math.abs(x - A.runway.x) < 34 + r || Math.abs(x - A.taxi.x) < 16 + r)) || bank(x, d) < 12 + r || !isFree(x, d, r + 2) || onLane(x, d, r + 2);
  const blocked = (x, d, r) => bank(x, d) < 10 + r || m.onRoad(x, d, r) || inLake(x, d, r + 6) || onLane(x, d, r) || !isFree(x, d, r * 0.8) || inPlay(x, d, r) || T.onLink(x, d, r);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 2) || T.onLink(x, d, r), road: (x, d) => (m.inField(x, d, 0) ? 1e4 : m.roadX(d)) });

  // ---- hedges and stock, alders by the water, woods ----
  dressParcels(m, R, m.grids, blocked);
  for (const s of [-1, 1]) for (let d = -20; d < F0; d += 10) {
    if (Noise.at(d / 4 + s * 60 + m.ox, 40) < 0.42) continue;
    const r = R.range(6, 11), x = m.riverX(d) + s * (m.riverW(d) + R.range(13, 24));
    if (x > -12 && x < W + 12 && !blocked(x, d, r * 0.3) && isFree(x, d, r)) landTree(m, R, x, d, r, 0);
  }
  // the common: grazed short, thorn and birch round its edges, a dew pond, the
  // odd oak, footpaths, and the drop zone laid out in panels
  const pond = landBlob(R, R.chance(0.5) ? 470 : 340, F0 + 150, 26, 0.7); m.lakes.push(pond);
  link('dirt', 6, m.roadX(F0 + 210), F0 + 210, 620, F0 + 280); link('dirt', 6, pond.x, F0 + 235, 520, A.d0 - 20); link('dirt', 6, m.roadX(F0 + 300), F0 + 300, -20, F0 + 380);
  for (const [x, d] of [[60, F0 + 120], [250, F0 + 70], [420, F0 + 66], [560, F0 + 190], [34, F0 + 320], [576, F0 + 420]]) { const e = d + R.range(-14, 14), q = x + R.range(-14, 14); if (!m.onRoad(q, e, 16) && blobInside(pond, q, e) < -16) landTree(m, R, q, e, R.range(11, 14), 0); }
  for (let i = 0; i < 14; i++) { const x = R.range(20, 580), d = R.range(F0 + 40, F0 + 330); if (!m.onRoad(x, d, 8) && blobInside(pond, x, d) < -10 && !T.onLink(x, d, 5)) prop('cow', R.int(0, 3), R() * TAU, x, d); }
  for (let d = F0 + 6; d < A.d0 - 40; d += 15) for (let x = -8; x < W + 10; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), e = Math.min(X, W - X) / 60 + smooth(F0 + 40, F0 + 260, D) * 1.2, q = Noise.at(X / 4 + m.oy, D / 4 + m.ox);
    if (q < 0.3 + e * 0.3 || blobInside(pond, X, D) > -14 || T.onLink(X, D, 6) || m.onRoad(X, D, 12) || !isFree(X, D, 8) || bank(X, D) < 20 || D > A.d0 - 330 && X > 60 && X < 540) continue;
    if (R.chance(0.5)) landHedge(m, R, X, D); else landTree(m, R, X, D, R.range(6, 11), 0.2);
  }
  m.forest = (x, d) => { const b = m.belts.find(q => d >= q.d0 && d < q.d1); return b && b.wood ? Noise.at(x / 5.5 + m.ox, d / 5.5 + m.oy) * 0.72 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.28 + (b.d0 < A.d1 + 100 ? -0.12 * smooth(A.d1 + 900, A.d1, d) : 0) : 0; };
  for (const b of m.belts) if (b.wood) {
    for (let d = b.d0 + 6; d < b.d1; d += 16) for (let x = -12; x < W + 14; x += 16) {
      const X = x + R.range(-6, 6), D = d + R.range(-6, 6), f = m.forest(X, D);
      if (f < 0.38) continue;
      const r = R.range(7.5, 13) * (f < 0.45 ? 0.75 : 1);
      if (m.onRoad(X, D, r - 2) || m.inField(X, D, r + 8) || inLake(X, D, r + 4) || !isFree(X, D, r * 0.6)) continue;
      landTree(m, R, X, D, r, Noise.at(X / 7 + 80, D / 7) * 1.5 - 0.25);
    }
    for (let d = b.d0 + 260; d < b.d1 - 100; d += R.range(420, 800)) { const x = R.range(20, 580); if (!inLake(x, d, 40) && !m.onRoad(x, d, 44)) { m.props = m.props.filter(p => !TREE_KINDS[p.k] || dist2(p.x, p.d, x, d) > 34 * 34); prop('crag', R.int(0, 7), 0, x, d, 30); } }
  }
  // poplars on the way up to the airfield
  for (let d = F0 - 60; d < A.d0 - 330; d += 27) for (const s of [-1, 1]) { const x = m.roadX(d) + s * 22; if (R.chance(0.85) && isFree(x, d, 5)) prop('poplar', R.int(0, 3), 0, x, d), Object.assign(m.props[m.props.length - 1], { r: R.range(5.4, 7), m: 'leaf' }); }

  m.props.sort((a, b) => a.d - b.d);
  return m;
}

function* shadeGreywater(c) {
  const { m, d0, d1, cw, ch, near } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P, A = m.air;
  const lakes = m.lakes.filter(b => near(b.d, b.r * 1.3 + 40)), river = d0 < 4900;
  for (let j = 0; j < ch; j++) {
    if (j && j % 60 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d), rx = m.riverX(d), rw = m.riverW(d), f = river ? P.lean(m.riverX, d) : 1;
    const belt = m.belts.find(b => d >= b.d0 && d < b.d1), common = d >= 4820 && d < A.d0, inA = d >= A.d0 && d < A.d1;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      if (river && d < 4900 && P.river(o, (Math.abs(x - rx) - rw) * f + (n - 0.5) * 6, d, x - rx, x, d, n, gr)) continue;
      if (P.fields(o, rows, x, d, n, gr)) continue;
      if (inA && x > A.x0 && x < A.x1) {        // mown in strips once; burnt and tracked over since
        const z = (Math.floor(x / 20) & 1 ? 5 : -4) + (gr - 0.5) * 10 + (n - 0.5) * 24, w = Noise.at(x / 3 + m.ox, d / 3 + m.oy) + (n - 0.5) * 0.3;
        tint(o, 100 + z, 110 + z, 63 + z, 0.75);
        if (w > 0.58) tint(o, 112 + z, 98 + z, 68 + z, Math.min(0.8, (w - 0.58) * 6)); else if (w < 0.24) tint(o, 58 + z * 0.5, 57 + z * 0.5, 45 + z * 0.5, Math.min(0.8, (0.24 - w) * 9));
      } else if (common || inA) {
        if (common) { let s = -99; for (const b of lakes) { const v = blobInside(b, x, d); if (v > s) s = v; } if (P.lake(o, s + (n - 0.5) * 6, x, d, n, gr)) continue; }
        // turf over old ridge and furrow, rank where the stock won't graze it, bare where they stand
        const e = Noise.at(x / 1.2, d / 1.2), w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.26, z = (gr - 0.5) * 13 + (e - 0.5) * 34 + 5 * Math.sin((x + d * 0.24) * 0.34);
        if (w > 0.6) tint(o, 134 + z, 126 + z, 78 + z, Math.min(0.75, (w - 0.6) * 7)); else if (w < 0.32) tint(o, 80 + z, 96 + z, 50 + z, Math.min(0.8, (0.32 - w) * 8)); else tint(o, 110 + z, 120 + z, 64 + z, 0.7);
      } else if (belt && belt.wood) {
        let s = -99;
        for (const b of lakes) { const v = blobInside(b, x, d); if (v > s) s = v; }
        if (P.lake(o, s + (n - 0.5) * 8, x, d, n, gr)) continue;
        P.woodFloor(o, m.forest(x, d), n, gr);
      }
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  landCraters(c, P);
  yield;
}

function paintGreywater(g, c) {
  const { m, d0, d1, near } = c;
  g.save();
  // the markings stop at the craters' edges
  const holes = m.craters.filter(k => k.hard && near(k.d, k.r * 2));
  if (holes.length) { const p = new Path2D(); p.rect(-200, -d1 - 200, W + 400, d1 - d0 + 400); for (const k of holes) { p.moveTo(k.x + k.r * 1.35, -k.d); p.arc(k.x, -k.d, k.r * 1.35, 0, TAU); } g.clip(p, 'evenodd'); }
  g.lineCap = 'butt';
  for (const r of m.roads) {
    const a = Math.max(r.d0 + 30, Math.floor(d0 / 24) * 24 - 24), b = Math.min(r.d1 - (r.d1 > m.road1 ? 0 : 40), d1 + 24);
    if (b <= a) continue;
    g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.9)'; g.lineWidth = 2; g.beginPath();
    for (let d = a; d < b + 6; d += 6) { const e = Math.min(d, b); if (d === a) g.moveTo(r.x(e), -e); else g.lineTo(r.x(e), -e); }
    g.stroke(); g.setLineDash([]);
  }
  const txt = paintAirfield(g, c, GW_GATE_X), T0 = GZ.FIELD - 96;
  // the drop zone: a T of marker panels, pegged out by the pathfinders
  if (near(T0, 40)) for (const [x, y, w, h] of [[284, 0, 32, 7], [296, 10, 8, 26]]) { g.fillStyle = 'rgba(10,12,10,0.4)'; g.fillRect(x + 2, -T0 + y + 2, w, h); g.fillStyle = '#efb055'; g.fillRect(x, -T0 + y, w, h); g.fillStyle = 'rgba(102,76,52,0.5)'; g.fillRect(x, -T0 + y + h - 2, w, 2); }
  g.restore();
  return (g2, cd1, s) => { letterRunway(g2, c, txt, cd1, s); return Kit.paint(g2, m.props, d0, d1); };
}

// ---------------------------------------------------------------------------
// The counterattack: tanks that roll down on the drop zone and call fire on
// the paratroopers (telegraphed: kill the tank before its marker closes).
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  atank: { spr: 'tank', turret: 'tankTurret', hp: 24, r: 15, score: 250, credits: 35, size: 22, sh: 3, turn: 1.6, wreck: 18, update: updateAssaultTank },
  ahtank: { spr: 'htank', turret: 'htankTurret', hp: 90, r: 19, score: 650, credits: 95, size: 30, sh: 3, turn: 1.1, wreck: 22, ml: 26, update: updateAssaultTank },
});

function updateAssaultTank(o, dt) {
  const G = Game;
  if (!o.halted) {
    o.d -= 15 * dt;
    o.rot = Math.PI;
    if (chance(dt * 6)) FX.add({ kind: 'smoke', x: o.sx, y: o.sy - 16, size: 3, grow: 10, life: 0.8, alpha: 0.25, ground: true, layer: 'ground' });
    if (groundY(o.d) >= o.haltY) { o.halted = true; o.cd = rand(1.2, 2.6); }
    o.sx = o.x; o.sy = groundY(o.d);
  }
  o.tx = o.sx; o.ty = o.sy;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.8 * dt);
    return false;
  }
  o.strike = null;
  if (o.halted && G.state === 'play' && o.sy > 40 && o.sy < H - 200) {
    o.cd -= dt;
    if (o.cd <= 0) {
      const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: o.sy + 40, maxY: H - 120, near: true });
      if (t && Math.hypot(t.sx - o.sx, t.sy - o.sy) < 420) {
        // two lighter rounds; knock the tank out between them and the paras live
        o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.4, dur: 3.4 });
        o.cd = rand(7, 9);
        return false;
      }
      o.cd = 1;
    }
  }
  // otherwise it's an ordinary tank and shoots at you
}

// ---------------------------------------------------------------------------
// The drop: each transport puts out three sticks; every chute lands as a
// squad. Then the scroll slows while the counterattack comes in.
// ---------------------------------------------------------------------------
function startDrop(G) {
  G.flags.dropped = true;
  G.chutes = [];
  const live = G.escorts.filter(e => !e.dead);
  // squads that went down with a lost transport never reach the ground
  const ob = G.objectives.find(o => o.id === 'paras');
  const lost = (3 - live.length) * 3;
  if (ob && lost) {
    ob.count = Math.max(0, ob.count - lost);
    if (ob.count < ob.need) G.showNotice('OBJECTIVE FAILED', ob.label, PC.redHi);
    UI.updateObjectives(G);
  }
  live.forEach((e, i) => {
    for (let k = 0; k < 3; k++) {
      G.later(0.3 + k * 0.55 + i * 0.2, () => {
        if (e.dead) return;
        const land = rand(250, 370), u0 = 3.2;
        const tx = clamp(e.x + rand(-60, 60) + (k - 1) * 40, 70, 530);
        G.chutes.push({ x0: e.x + rand(-10, 10), y0: e.y + 20, tx, d: G.rcam + H - land + DZ_SCROLL * u0 + 40, t: 0, dur: u0 });
      });
    }
  });
  G.say('sefa', 'Green light! Go, go, go!', 'talk');
  G.later(4, () => { for (const e of G.escorts) e.leaving = true; });
  G.later(5.5, () => G.say('tinker', "Transports are clear and heading home. Nice flying, Lead!", 'talk'));
  // the drop zone set piece
  G.targetScroll = DZ_SCROLL;
  G.dz = { t: 0 };
  G.later(5, () => G.say('control', "Troops on the ground. Their armor is moving on the drop zone from the north. Cover the paratroopers, Kestrel.", 'brief'));
  const waves = [
    [12, ['atank', 150], ['atank', 450]],
    [17, ['atank', 260], ['atank', 520]],
    [22, ['ahtank', 300]],
    [27, ['atank', 110], ['ahtank', 470]],
    [32, ['atank', 220], ['atank', 380]],
    [37, ['ahtank', 160], ['atank', 500]],
  ];
  for (const [t, ...units] of waves) {
    G.later(t, () => {
      if (G.state !== 'play') return;
      units.forEach(([kind, x], j) => {
        const o = makeGround(kind, x + rand(-20, 20), G.rcam + H + 50 + j * 40, { tag: 'armor', haltY: rand(120, 210), rot: Math.PI, trot: Math.PI });
        G.ground.push(o);
      });
    });
  }
  G.later(14, () => runWave({ type: 'strike', kind: 'bomber' }));
  G.later(18, () => runWave({ type: 'lancer', xs: [300] }));
  G.later(19, () => runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] }));
  G.later(24, () => runWave({ type: 'strike', kind: 'bomber' }));
  G.later(29, () => runWave({ type: 'strike', kind: 'bomber' }));
  G.later(31, () => runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [140, 460] }));
  G.later(34, () => runWave({ type: 'hover', xs: [150, 450], drop: 'repair' }));
  G.later(16, () => G.say('sefa', "Armor on the runway! We've got rifles and harsh language down here, Kestrel. The rest is up to you.", 'talk'));
  G.later(DZ_TIME, () => endDrop(G));
}

function endDrop(G) {
  if (!G.dz || G.state !== 'play') return;
  G.dz = null;
  G.targetScroll = SCROLL_SPEED;
  const ob = G.objectives.find(o => o.id === 'paras');
  if (ob && ob.count >= ob.need) G.say('sefa', "Greywater is ours! Tower, hangars, the lot. Thank you, Kestrel. Drinks are on the 3rd.", 'brief');
  else G.say('control', "The 3rd has a foothold, Kestrel, but they've paid for it. Greywater is ours.", 'brief');
  G.later(9, () => G.say('tinker', "Lead! Big four-engine job lifting off the north strip behind us. That's their staff running for it!", 'brief'));
  G.later(14, () => { if (G.state === 'play') G.startBoss(); });
}

function updateChutes(G, dt) {
  if (!G.chutes) return;
  for (const c of G.chutes) {
    c.t += dt;
    if (c.t >= c.dur && !c.landed) {
      c.landed = true;
      const f = makeFriend('para', c.tx, c.d, { tag: 'paras', active: true });
      G.friends.push(f);
      smokePuff(c.tx, groundY(c.d), 8, { alpha: 0.4 });
    }
  }
  G.chutes = G.chutes.filter(c => !c.landed);
}
function drawChutes(ctx, G) {
  if (!G.chutes) return;
  for (const c of G.chutes) {
    const u = clamp(c.t / c.dur, 0, 1), e = easeOutCubic(u);
    const gy = groundY(c.d), x = lerp(c.x0, c.tx, e) + 6 * Math.sin(c.t * 2.4), y = lerp(c.y0, gy, u);
    const sc = lerp(1.5, 0.9, u);
    drawSpr(ctx, SPR.chute, x + 20 * (1 - u), y + 30 * (1 - u), 0, sc * 0.9, 0.25, 1, 'shadow');
    drawSpr(ctx, SPR.chute, x, y - 10 * (1 - u), 0, sc);
  }
}

// ---------------------------------------------------------------------------
// The Condor: four engines, a tail gun, two dorsal guns and a missile pod.
// She overtakes you from behind and climbs away north. Knock out engines to
// slow her (each one buys time); bring her down before she's out of reach.
// ---------------------------------------------------------------------------
const CONDOR_ENGINES = [-84, -46, 46, 84];   // (where they hang, and where the model leaves bare nacelles)
let CONDOR_HP = 820, CONDOR_ENGINE_HP = 130, CONDOR_TIME = 70, CONDOR_Y = 190;   // (let: NG+ scales the HP, ngp.js)
// a flat-out chase: the ground streams past at about twice the usual rate
const CONDOR_SCROLL = 140;

function spawnCondor(G) {
  G.boss = {
    impl: CONDOR, x: W / 2 + 60, y: H + 180, t: 0, state: 'enter', hp: CONDOR_HP, maxHp: CONDOR_HP, flash: 0,
    engines: CONDOR_ENGINES.map(ox => ({ ox, oy: -6, hp: CONDOR_ENGINE_HP, alive: true, flash: 0, smokeT: 0 })),
    guns: [
      { ox: 0, oy: 64, rot: Math.PI, fireT: 2.2, burst: 0, burstT: 0, kind: 'tail', muzzle: 0 },
      { ox: -15, oy: -22, rot: Math.PI, fireT: 3.0, kind: 'dorsal', muzzle: 0 },
      { ox: 15, oy: -22, rot: Math.PI, fireT: 4.4, kind: 'dorsal', muzzle: 0 },
    ],
    turrets: [], podT: 4, escapeT: CONDOR_TIME, noBump: true, bump: [105, 34], dyingT: 0,
  };
  Sfx.flyby();
}

const CONDOR = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    for (const e of b.engines) e.flash -= dt;
    for (const gn of b.guns) gn.muzzle -= dt;
    const alive = b.engines.filter(e => e.alive).length;
    if (b.state === 'enter') {
      const u = clamp(b.t / 5.5, 0, 1);
      b.y = lerp(H + 180, CONDOR_Y, easeOutCubic(u)); b.x = lerp(W / 2 + 60, W / 2, u);
      if (u >= 1) { b.state = 'fight'; b.t = 0; b.noBump = false; condorEscorts(G); }
    } else if (b.state === 'fight') {
      b.escapeT -= dt;
      const lag = 1 - b.escapeT / CONDOR_TIME;
      // down to two engines her sway narrows: glide into it, don't jump
      b.swayA = approach(b.swayA ?? 120, alive > 2 ? 120 : 72, 0.7, dt);
      b.x = W / 2 + b.swayA * Math.sin(b.t * 0.28);
      b.y = CONDOR_Y - 50 * clamp(lag, 0, 1) + 8 * Math.sin(b.t * 0.9);
      if (G.player.alive && G.state === 'play') condorGuns(b, dt, alive);
      if (b.escapeT <= 12 && !b.warned) { b.warned = true; G.say('control', "She's nearly out of reach, Kestrel! Ten seconds!", 'tip'); }
      if (b.escapeT <= 0) { b.state = 'escape'; b.t = 0; b.noBump = true; G.objectives.find(o => o.id === 'condor').escaped = true; G.showNotice('OBJECTIVE FAILED', 'The Condor escaped', PC.redHi); }
    } else if (b.state === 'escape') {
      b.y -= (40 + b.t * 90) * dt;
      if (b.y < -220) {
        G.boss = null;
        G.onBossKilled({ who: 'varga', text: "The Condor's away. Let it go, Kestrel. Greywater is ours, and that's the job done.", sub: 'Greywater is retaken. The Condor escaped.' });
        return;
      }
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      b.y += 50 * dt; b.x += 30 * dt * Math.sign(b.x - W / 2 || 1);
      if (chance(dt * 16)) explosion(b.x + rand(-100, 100), b.y + rand(-30, 40), rand(20, 40));
      if (b.dyingT <= 0) {
        for (let k = 0; k < 7; k++) explosion(b.x + rand(-110, 110), b.y + rand(-50, 50), rand(34, 60));
        explosion(b.x, b.y, 110);
        G.whiteout = 0.6; G.shake(22);
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    // smoke and fire from dead engines
    for (const e of b.engines) {
      if (e.alive) continue;
      e.smokeT -= dt;
      if (e.smokeT <= 0) {
        e.smokeT = 0.05;
        smokePuff(b.x + e.ox + rand(-4, 4), b.y + e.oy + 14, rand(6, 10), { ground: false, layer: 'high', vy: 110, alpha: 0.55 });
        if (chance(0.4)) FX.add({ kind: 'glow', spr: SPR.glowO, x: b.x + e.ox, y: b.y + e.oy + 6, size: rand(8, 14), life: 0.12, alpha: 0.9, layer: 'high' });
      }
    }
  },

  hit(b, x, y, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return false;
    const dx = x - b.x, dy = y - b.y;
    for (const e of b.engines) {
      if (!e.alive) continue;
      // a round anywhere in the nacelle's column, from the wing's trailing edge up, hits the engine
      if (Math.abs(dx - e.ox) < 11 && dy > e.oy - 26 && dy < 16) { condorEngineHit(b, e, dmg); return true; }
    }
    if ((dx * dx) / (17 * 17) + (dy * dy) / (72 * 72) < 1) { this.damage(b, dmg); return true; }
    if (Math.abs(dx) < 112 && dy > -18 + Math.max(0, Math.abs(dx) - 20) * 0.1 && dy < 14) { this.damage(b, dmg * 0.5); return true; }
    if (Math.abs(dx) < 40 && dy > 50 && dy < 68) { this.damage(b, dmg * 0.6); return true; }
    return false;
  },

  damage(b, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    b.hp -= dmg; b.flash = 0.04;
    if (b.hp <= 0) condorDown(b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.condor, b.x + 44, b.y + 70, 0, 0.86, 0.3, 1, 'shadow');
  },

  draw(ctx, b) {
    ctx.globalCompositeOperation = 'lighter';
    for (const e of b.engines) {
      if (!e.alive) continue;
      const fl = rand(0.8, 1.2);
      ctx.drawImage(SPR.glowO.img, b.x + e.ox - 7 * fl, b.y + e.oy + 10, 14 * fl, 18 * fl);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.condor, b.x, b.y);
    if (b.flash > 0) drawSpr(ctx, SPR.condor, b.x, b.y, 0, 1, 0.16, 1, 'white');
    for (const e of b.engines) {
      const ex = b.x + e.ox, ey = b.y + e.oy;
      if (!e.alive) {
        ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.ellipse(ex, ey, 8, 14, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5a2116'; ctx.beginPath(); ctx.ellipse(ex, ey + 2, 4, 7, 0, 0, TAU); ctx.fill();
        continue;
      }
      drawSpr(ctx, SPR.condorEngine, ex, ey);
      if (e.flash > 0) drawSpr(ctx, SPR.condorEngine, ex, ey, 0, 1, 0.7, 1, 'white');
    }
    for (const gn of b.guns) {
      const gx = b.x + gn.ox, gy = b.y + gn.oy;
      drawSpr(ctx, SPR.bossTurret, gx, gy, gn.rot, 0.7);
      if (gn.muzzle > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, gx + dirX(gn.rot) * 17 - 8, gy + dirY(gn.rot) * 17 - 8, 16, 16);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    for (const e of b.engines) if (e.alive) L.push({ ref: e, x: b.x + e.ox, y: b.y + e.oy, seek: true });
    L.push({ ref: b, x: b.x, y: b.y, seek: true });
  },
};

function condorEngineHit(b, e, dmg) {
  const G = Game;
  e.hp -= dmg; e.flash = 0.05;
  if (e.hp > 0) return;
  e.alive = false;
  explosion(b.x + e.ox, b.y + e.oy, 36);
  G.reward(b.x + e.ox, b.y + e.oy, 800, 100);
  b.hp -= 30;
  // a dead engine slows her down: more time to catch her
  b.escapeT = Math.min(CONDOR_TIME, b.escapeT + 12);
  const n = b.engines.filter(x => x.alive).length;
  if (n === 3) G.say('tinker', "One engine gone! She's slowing down, Lead!", 'tip');
  else if (n === 2) G.say('control', "She's down to two engines, Kestrel! She can't stay up much longer.", 'tip');
  if (n <= 1 || b.hp <= 0) condorDown(b);
}

function condorDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 2.8; b.hp = 0; b.noBump = true;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 10000, 1400);
  G.objectiveHit('condor');
  G.stats.airKills++;
  G.say('tinker', "She's going in! The Condor's going in!", 'talk');
}

function condorGuns(b, dt, alive) {
  const G = Game, p = G.player, sp = alive <= 2 ? 1.3 : 1;
  for (const gn of b.guns) {
    const gx = b.x + gn.ox, gy = b.y + gn.oy, aim = aimFrom(gx, gy);
    gn.rot = turnToward(gn.rot, aim, 2.6 * dt);
    gn.fireT -= dt * sp;
    if (gn.kind === 'tail') {
      if (gn.burst > 0) {
        gn.burstT -= dt;
        if (gn.burstT <= 0) { gn.burst--; gn.burstT = 0.11; gn.muzzle = 0.05; eShot(gx + dirX(gn.rot) * 16, gy + dirY(gn.rot) * 16, gn.rot + rand(-0.05, 0.05), 250, SPR.bOrange, 6); Sfx.eshot(); }
      } else if (gn.fireT <= 0) { gn.burst = 5; gn.burstT = 0; gn.fireT = rand(1.7, 2.2) / G.diff; }
    } else if (gn.fireT <= 0) {
      gn.fireT = rand(2.8, 3.4) / G.diff; gn.muzzle = 0.08;
      eFan(gx, gy, gn.rot, 5, 0.6, 175, SPR.bPink, 7);
      Sfx.eshot();
    }
  }
  b.podT -= dt * sp;
  if (b.podT <= 0) {
    b.podT = rand(4.6, 5.4) / G.diff;
    for (const s of [-1, 1]) launchMissile(b.x + s * 30, b.y + 20, Math.PI + s * 0.5);
    if (alive <= 2) launchMissile(b.x, b.y + 40, Math.PI);
  }
}

// Her escort falls back to cover her: a wave every few seconds while she runs.
function condorEscorts(G) {
  const seq = [
    { type: 'sine', x: 300, n: 4 }, { type: 'lancer', xs: [150, 450] }, { type: 'cross', left: true, n: 4 },
    { type: 'hover', xs: [150, 450], drop: 'repair' }, { type: 'uturn', left: false, n: 5 },
    { type: 'column', x: 180, n: 4 }, { type: 'lancer', xs: [300] }, { type: 'cross', left: false, n: 5 },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (!b || b.impl !== CONDOR || b.state !== 'fight' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(i === 1 ? 6 : 7.5, next);
  };
  G.later(3, next);
  G.later(5, () => G.say('enemy', 'Condor to all fighters: we are under attack! Form on us, form on us!', 'talk'));
}

function condorBar(G) {
  const b = G.boss;
  if (!b || !b.engines || b.state === 'dying' || b.state === 'escape') return null;
  const eng = b.engines.reduce((s, e) => s + Math.max(0, e.hp), 0);
  const frac = (Math.max(0, b.hp) + eng) / (b.maxHp + CONDOR_ENGINE_HP * 4);
  const n = b.engines.filter(e => e.alive).length;
  return ['CONDOR TRANSPORT', frac, b.state === 'fight' ? `ENGINES ${n} · ESCAPE ${Math.max(0, Math.ceil(b.escapeT))}S` : `ENGINES ${n}`];
}

// ---------------------------------------------------------------------------
// Placement. Briefing lulls: 780-1480, 3650-4350, 4850-5550.
// ---------------------------------------------------------------------------
function placeGreywater(m, seed) {
  const R = makeRng(seed ^ 0x165667b1);
  const { add, place, digIn, finish } = groundPlacer(m);
  const busy = d => (d > 780 && d < 1480) || (d > 3650 && d < 4350) || (d > 4850 && d < 5550);
  // the flak belt along the road
  for (let d = 1550; d < 3600; d += R.range(230, 320)) {
    if (busy(d)) continue;
    const s = R.chance(0.5) ? -1 : 1;
    digIn(R.chance(0.4) ? 'sam' : R.chance(0.4) ? 'flak' : 'aa', clamp(m.roadX(d) + s * R.range(70, 150), 35, W - 35), d, { tag: 'flak' });
  }
  for (const [kind, x, d] of [['sam', 480, 2300], ['sam', 90, 3300], ['flak', 520, 4500], ['aa', 90, 4650], ['sam', 300, 4800]]) digIn(kind, x, d, { tag: 'flak' });
  // the airfield's own guns, which the counterattack falls back on
  // (all of it scrolls in during the drop zone fight, none during the briefings around it)
  for (const [kind, x, d] of [['aa', 180, 5800], ['flak', 540, 5900], ['aa', 520, 5980], ['sam', 175, 6050]]) place(kind, x, d, { tag: 'flak' });
  // armor parked on the road outside the field
  for (const d of [1600, 2650, 3450]) add('tank', m.roadX(d) + 4, d, { road: true, dir: -1, speed: 10, lane: 5 });
  return finish();
}

// ---------------------------------------------------------------------------
function greywaterScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel flight, Harrow Control. Three transports with the 3rd Airborne aboard, bound for Greywater. Get them to the drop zone.");
  chat(470, 'tinker', "Kestrel Two on your wing, Lead! Feels good to be flying again. I'll stay tucked in. You lead.");
  chat(700, 'sefa', "Dunmore, 3rd Airborne. My people are packed in like sardines back here, Kestrel. Keep the fighters off us.");
  wave(900, { type: 'column', x: 200, n: 4 });
  wave(1150, { type: 'strike', kind: 'run', n: 2 });
  chat(1220, 'tinker', "Fighters diving on the transports! Get them before they're in gun range, Lead!");
  wave(1500, { type: 'uturn', left: true, n: 5 });
  wave(1650, { type: 'lancer', xs: [300] });
  wave(1750, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  chat(1820, 'sefa', "Missile coming for us! Kestrel, shoot it down!");
  wave(2050, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(2350, { type: 'strike', kind: 'run', n: 2 });
  wave(2450, { type: 'lancer', xs: [160, 440] });
  wave(2600, { type: 'sine', x: 300, n: 5 });
  chat(2700, 'enemy', 'Greywater control to all flights: enemy transports inbound. Stop them before the field!');

  brief(2900, 'varga', "Greywater's flak belt is ahead. Their seekers will go for Tinker as readily as you, Kestrel. Flares if you've got them.");
  wave(3600, { type: 'strike', kind: 'run', n: 3 });
  wave(3800, { type: 'cross', left: false, n: 5 });
  wave(3700, { type: 'lancer', xs: [300] });
  wave(3950, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [200, 400] });

  brief(4100, 'sefa', "Drop zone in sight. Stand up, hook up! Once we're down, Kestrel, their armor will come for us from the north.");
  S.push({ d: GZ.DROP, fn: startDrop });
  return S.sort((a, b) => a.d - b.d);
}

const GREYWATER_OBJECTIVES = [
  { id: 'escort', label: 'Get the transports to the drop zone', bonus: 300, protect: true, total: 3, need: 2, hud: 'TRANSPORTS', until: 'dropped' },
  { id: 'paras', label: 'Hold the drop zone', bonus: 300, protect: true, total: 9, need: 6, hud: 'PARAS' },
  { id: 'flak', label: 'Silence the flak belt', bonus: 150, frac: 0.6 },
  { id: 'armor', label: 'Break the counterattack', bonus: 200, total: 11, frac: 0.6 },
  { id: 'condor', label: 'Bring down the Condor', bonus: 800, total: 1 },
];

const GREYWATER_ZONES = [
  [0, 'Grey valley'], [GZ.FIELD - 1400, 'Greywater flak belt'], [GZ.FIELD - 300, 'Greywater airfield'], [GZ.FIELD1, 'North strip'],
];

function greywaterInit(G) {
  G.chutes = null; G.dz = null;
  spawnEscorts(G, 3, 470);
  wingInit(G);
}
function greywaterUpdate(G, dt) {
  updateChutes(G, dt);
  if (G.dz) G.dz.t += dt;
}
function greywaterStartBoss(G) {
  G.showBanner('WARNING', 'Heavy transport escaping', 3, PC.redHi);
  G.targetScroll = CONDOR_SCROLL;
  spawnCondor(G);
  G.later(2.5, () => G.say('control', "That's a Condor heavy transport, Kestrel, carrying their staff. Go for the engines. Every one you kill slows her down.", 'brief'));
}
function greywaterJumped(G, d) {
  G.chutes = null;
  if (d >= GZ.DROP && !G.flags.dropped) { for (const e of G.escorts) { e.leaving = true; } G.flags.dropped = true; }
  // past the drop zone: straight to the Condor (for testing)
  if (d >= GZ.DROP + 900) G.later(1, () => { if (G.state === 'play' && !G.boss) G.startBoss(); });
}
