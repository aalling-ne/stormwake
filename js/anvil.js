'use strict';
// ---------------------------------------------------------------------------
// Operation Anvil (Act II): a strike deep behind the Kessel line.
// Ashfield scrubland and the Kessel road, the Corran dam and reservoir, the
// highland heavy tank laager, the Kessel rail yard, and the armored train
// Juggernaut on the main line. Map, painter, placement, script and the train.
// ---------------------------------------------------------------------------

const AZ = {
  DAM: 4900,                // Corran dam, downstream face
  RES1: 6400,               // north end of the reservoir
  RAIL0: 6250,              // the Kessel main line comes in from the west
  LAAGER: 7350,             // heavy tank laager in the highlands
  YARD: 9800, YARD1: 11700, // Kessel rail yard
  BOSS: 12200,              // the Juggernaut pulls out
  GEN_END: 34000,
};

const ANVIL_STOPS = [
  [-1e9, [124, 104, 70]],
  [AZ.DAM - 1600, [120, 102, 70]],
  [AZ.DAM - 300, [106, 98, 72]],
  [AZ.RES1 + 100, [106, 98, 72]],
  [AZ.RES1 + 700, [114, 98, 70]],
  [AZ.YARD - 400, [108, 96, 70]],
  [AZ.YARD + 150, [84, 80, 70]],
  [AZ.YARD1 - 150, [84, 80, 70]],
  [AZ.YARD1 + 500, [112, 98, 70]],
  [1e9, [112, 98, 70]],
];
// ---------------------------------------------------------------------------
function generateAnvil(seed) {
  const R = makeRng(seed ^ 0x2c1b3c6d);
  const m = { seed, stops: ANVIL_STOPS, shadeGround: shadeAnvil, paint: paintAnvil };
  m.ox = R() * 200; m.oy = R() * 200; m.dry = true;
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;

  // the Kessel road winds up the Ashfield, then keeps to the east bank
  const west = d => 340 + 88 * Math.sin(d * 0.00105 + p1) + 24 * Math.sin(d * 0.0034 + 1.3);
  const east = d => 516 + 20 * Math.sin(d * 0.0012 + p2);
  m.roadX = d => lerp(west(d), east(d), smooth(AZ.DAM - 1500, AZ.DAM - 800, d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = AZ.GEN_END;
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 16 + r;

  // spillway river below the dam, running dry into a wadi
  m.riverX = d => 150 + 26 * Math.sin((AZ.DAM - d) * 0.0045 + p0);
  m.river0 = AZ.DAM - 1300; m.wadi0 = AZ.DAM - 2700;
  m.onRiver = (x, d, pad = 0) => d < AZ.DAM && d > m.river0 && Math.abs(x - m.riverX(d)) < 20 + pad;
  // the Corran reservoir: two ragged shores pinching together to the north
  const shoreL = d => 40 + 30 * Math.sin(d * 0.0047 + p0) + 12 * Math.sin(d * 0.013 + p2);
  const shoreR = d => 420 + 20 * Math.sin(d * 0.0039 + p3) + 8 * Math.sin(d * 0.016 + p1);
  const pinch = d => Math.sqrt(Math.max(0, 1 - clamp((d - AZ.DAM) / (AZ.RES1 - AZ.DAM), 0, 1) ** 4));
  m.resC = d => (shoreL(d) + shoreR(d)) / 2;
  m.resL = d => m.resC(d) - (m.resC(d) - shoreL(d)) * pinch(d);
  m.resR = d => m.resC(d) + (shoreR(d) - m.resC(d)) * pinch(d);
  m.inRes = (x, d, pad = 0) => d > AZ.DAM + 20 && d < AZ.RES1 && x > m.resL(d) - pad && x < m.resR(d) + pad;
  m.onWater = (x, d) => m.inRes(x, d) || m.onRiver(x, d);
  m.dam = { d: AZ.DAM, x0: -40, x1: 474 };

  // the main line: in from the west, straight through the yard, then out
  // across the middle of the valley where the Juggernaut makes her run
  m.railX = d => {
    let x = 128 + 30 * Math.sin(d * 0.0011 + p1);
    x = lerp(x, 120, smooth(AZ.YARD - 500, AZ.YARD - 100, d));
    x = lerp(x, 300 + 64 * Math.sin((d - AZ.YARD1) * 0.0008), smooth(AZ.YARD1, AZ.YARD1 + 800, d));
    return lerp(-80, x, smooth(AZ.RAIL0, AZ.RAIL0 + 500, d));
  };
  m.railRot = d => Math.atan2((m.railX(d + 3) - m.railX(d - 3)) / 6, 1);
  // yard sidings fan out to the east of the main line
  m.trackX = (i, d) => m.railX(d) + i * 46 * smooth(AZ.YARD, AZ.YARD + 280, d) * (1 - smooth(AZ.YARD1 - 280, AZ.YARD1, d));
  m.inYard = (x, d, pad = 0) => d > AZ.YARD - 60 && d < AZ.YARD1 + 60 && x > m.trackX(0, d) - 36 - pad && x < m.trackX(4, d) + 36 + pad;
  m.reserved = (x, d, r) =>
    (d > AZ.RAIL0 - 100 && Math.abs(x - m.railX(d)) < 16 + r) || m.inYard(x, d, r) ||
    (d > AZ.DAM - 70 && d < AZ.DAM && x < m.dam.x1 + 10);

  // heavy tank revetments in the highlands
  m.revets = [];
  for (let i = 0; i < 6; i++) {
    const d = AZ.LAAGER + 70 + i * 170 + R.range(-20, 20);
    const lo = m.railX(d) + 80, hi = m.roadX(d) - 80;
    m.revets.push({ x: lerp(lo, hi, i % 2 ? R.range(0.55, 0.85) : R.range(0.15, 0.45)), d, a: R.range(-0.2, 0.2) });
  }

  // dry gullies across the Ashfield, culverted under the road
  m.wadis = [];
  for (const d0 of [950 + R.range(0, 200), 2150 + R.range(0, 200), 3150 + R.range(0, 150)]) {
    const a = R() * TAU, amp = R.range(30, 60), tilt = R.range(-0.2, 0.2);
    const at = x => d0 + amp * Math.sin(x * 0.012 + a) + 12 * Math.sin(x * 0.05 + a * 2) + (x - 300) * tilt;
    m.wadis.push({ at, f: x => 1 / Math.hypot(1, (at(x + 3) - at(x - 3)) / 6), d0: d0 - 170, d1: d0 + 170 });
  }
  // how far from a gully's bank, negative in it
  m.wadiGap = (x, d) => { let q = 99; for (const w of m.wadis) if (d > w.d0 && d < w.d1) q = Math.min(q, Math.abs(d - w.at(x)) * w.f(x) - 9); return q; };

  // mesas: flat-topped rock outcrops, big in the highlands
  m.mesas = [];
  const mesaOk = (x, d, r) => {
    for (const dd of [-r, 0, r]) {
      if (Math.abs(x - m.roadX(d + dd)) < r + 40) return false;
      if (d + dd > AZ.RAIL0 - 150 && Math.abs(x - m.railX(d + dd)) < r + 40) return false;
    }
    if (d + r > AZ.DAM - 1500 && d - r < AZ.RES1 + 150) return false;
    if (d + r > AZ.YARD - 200 && d - r < AZ.YARD1 + 200) return false;
    if (m.wadis.some(w => d + r > w.d0 + 60 && d - r < w.d1 - 60 && Math.abs(d - w.at(clamp(x, 0, W))) < r + 34)) return false;
    if (m.revets.some(v => dist2(v.x, v.d, x, d) < (r + 54) ** 2)) return false;
    return m.mesas.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 24) ** 2);
  };
  for (let d = 420; d < AZ.GEN_END; d += R.range(120, 230)) {
    const high = d > AZ.RES1 && d < AZ.YARD;
    if (!high && R.chance(0.3)) continue;
    const r = high ? R.range(50, 100) : R.range(30, 70);
    for (let t = 0; t < 10; t++) {
      const x = R.range(-50, 650);
      if (mesaOk(x, d, r)) { m.mesas.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * R.range(0.42, 0.6) + 8 })); break; }
    }
  }

  // ---- what people have built here ----
  m.grids = []; m.craters = [];
  const T = landTools(m), { prop, patch, link, isFree } = T, D = AZ.DAM, gx = m.riverX(D);
  const onMesa = (x, d, r) => m.mesas.some(b => Math.abs(b.d - d) < b.r + r + 20 && blobInside(b, x, d) > -14 - r);
  // the dam, in lengths, with the spillway over the river. Its crest is 124 up,
  // so it is seen 52 further north than it stands; west goes in last, to be drawn first
  const wall = (x0, x1) => { const n = Math.max(1, Math.round((x1 - x0) / 110)), w = (x1 - x0) / n; for (let i = n - 1; i >= 0; i--) prop('damwall', Math.ceil(w / 2) * 2, 0, x0 + (i + 0.5) * w, D - 40); };
  prop('damend', 0, 0, m.dam.x1 + 4, D - 38);
  wall(gx + 47, m.dam.x1); prop('damspill', 0, 0, gx, D - 40); wall(m.dam.x0, gx - 47);
  T.solid(gx, D - 90, 60);
  // plots watered from the river below it, and the village that works them
  const plots = v => ['beet', 'greens', 'wheat', 'orchard', 'hay', 'stubble'][Math.abs(v * 13 | 0) % 6];
  const pd0 = m.river0 + 260, pd1 = D - 190;
  m.grids.push(parcelGrid(R, { x: m.riverX, s: -1, d0: pd0, d1: pd1, u0: 40, n: 2, wide: [70, 90], long: [90, 140], type: plots }));
  m.grids.push(parcelGrid(R, { x: m.riverX, s: 1, d0: pd0, d1: pd1, u0: 40, n: 2, wide: [74, 96], long: [90, 140], max: d => Math.min(m.roadX(d) - m.riverX(d) - 60, 168 + 26 * Math.sin(d * 0.011)), type: plots }));
  const dry = (x, d, r) => !m.onRoad(x, d, r + 4) && !m.reserved(x, d, r) && !m.onRiver(x, d, r + 20) && !onMesa(x, d, r) && m.wadiGap(x, d) > r + 6 && !parcelIn(m.grids, x, d);
  const vx = m.roadX(D - 560) - 86; landHamlet(m, R, T, vx, D - 560, 5, dry); prop('well', 0, 0, vx + 44, D - 520, 10);
  for (const d of [560, 1930]) { const s = m.roadX(d) > 330 ? -1 : 1; landHamlet(m, R, T, m.roadX(d) + s * 96, d, 4, dry); }
  prop('pumphouse', 0, 0, m.dam.x1 + 34, D - 96, 24);
  for (const w of m.wadis) { let d = w.at(m.roadX(w.d0 + 170)); for (let i = 0; i < 6; i++) d = w.at(m.roadX(d)); prop('culvert', 0, Math.atan2(m.roadDX(d), 1), m.roadX(d), d); }

  // the rail yard: sheds, coal, a signal box at each throat, and the row the railwaymen live in
  const Y = AZ.YARD, Y1 = AZ.YARD1;
  m.yardWide = d => 140 * smooth(Y + 150, Y + 400, d) * (1 - smooth(Y1 - 400, Y1 - 150, d));
  m.tracks = [0, 1, 2, 3, 4].map(i => ({ x: d => m.trackX(i, d), d0: i ? Y : AZ.RAIL0 - 40, d1: i ? Y1 : AZ.GEN_END }));
  prop('signalbox', 0, 0, 352, Y + 214, 20); prop('signalbox', 0, 0, 352, Y1 - 250, 20);
  prop('coalstage', 0, 0, 350, Y + 560, 34); prop('coalheap', 1, 0, 392, Y + 520, 30); prop('coalheap', 0, 0, 396, Y + 610, 30);
  prop('goodsshed', 1, 0, 372, Y + 1040, 50); prop('goodsshed', 0, 0, 366, Y + 1190, 46); prop('crates', 2, 0, 404, Y + 1130, 12);
  prop('office', 0, 0, 424, Y + 1010, 28); prop('pumphouse', 0, Math.PI / 2, 384, Y + 1420, 24); prop('hut', 0, 0, 420, Y + 280, 22); prop('hut', 2, 0, 448, Y + 280, 22);
  for (const [x, dv, v] of [[56, 330, 1], [52, 1010, 3], [50, 1180, 0]]) prop('coalheap', v, 0, x, Y + dv, 30);
  prop('goodsshed', 2, 0, 54, Y + 480, 46);
  for (let d = Y + 330; d < Y1 - 250; d += 210) { prop('lampmast', 0, 0, 97, d); prop('lampmast', 0, 0, 327, d + 100); }
  for (const dv of [380, 840]) link('dirt', 11, 404, Y + dv - 40, m.roadX(Y + dv - 40), Y + dv - 40);
  link('dirt', 11, 404, Y + 340, 404, Y + 1300); link('dirt', 9, 404, Y + 1290, m.roadX(Y + 1290), Y + 1290);
  landVillage(m, R, T, { x: m.roadX, a: d => Math.atan2(m.roadDX(d), 1), v0: Y + 1420, v1: Y1 + 60, sides: [-1], big: 0.8, fits: (x, d, r) => x > 340 + m.yardWide(d) * 0.4 && !m.inYard(x, d, r) });

  // ---- what may stand where, and the scrub ----
  const base = m.reserved;
  m.reserved = (x, d, r) => base(x, d, r) || onMesa(x, d, r) || !isFree(x, d, r + 2) || m.wadiGap(x, d) < r;
  const blocked = (x, d, r) => m.onRoad(x, d, r + 1) || m.reserved(x, d, r) || m.inRes(x, d, r + 12) || m.onRiver(x, d, r + 6) || T.onLink(x, d, r) || !!parcelIn(m.grids, x, d) ||
    (d > D - 70 && d < D + 30 && x < m.dam.x1 + 24) || (d > Y - 80 && d < Y1 + 80 && x > m.trackX(0, d) - 40 - r && x < 340 + m.yardWide(d)) || m.revets.some(v => dist2(v.x, v.d, x, d) < (44 + r) ** 2);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 2) || m.inRes(x, d, r + 6) || m.onRiver(x, d, r + 16) || T.onLink(x, d, r) || (d > D - 80 && d < D + 40 && x < m.dam.x1 + 20), road: (x, d) => m.roadX(d) });
  dressParcels(m, R, m.grids, (x, d, r) => m.onRoad(x, d, r) || m.onRiver(x, d, r + 8) || !isFree(x, d, r) || T.onLink(x, d, r));
  landScrub(m, R, { d0: -20, d1: AZ.GEN_END, blocked, thin: 0.02, wet: (x, d) => (d > m.wadi0 && d < D ? smooth(m.wadi0, m.river0 + 200, d) * smooth(66, 26, Math.abs(x - m.riverX(d))) : m.inRes(x, d, 60) ? 0.45 : 0) });
  m.props.sort((a, b) => a.d - b.d);
  return m;
}

Object.assign(KIT, {
  // lengths of the Corran dam, v units long: a road along the crest between
  // parapets, piers up the face, and years of damp down it
  damwall(v) {
    const r = new Relief(v, 44, { noShadow: true });
    r.box(0, 0, v + 2, 24, 124, { top: MAT.concrete, tone: (u, w) => (Math.abs(w) < 6 ? -0.1 : 0.06) + blotch(0.25)(u, w), wall: MAT.concrete, face: (u, z) => damFace(u + v, z) });
    for (let x = -v / 2 + 18; x < v / 2 - 8; x += 36) r.box(x, 14, 7, 5, 112, { top: MAT.concrete, tone: () => 0.15, wall: MAT.concrete, face: (u, z) => 0.1 + damFace(u + x + v, z) * 0.6 });
    for (const y of [-10.8, 10.8]) r.box(0, y, v + 2, 2.2, 128, { top: MAT.white, wall: MAT.concrete, tone: u => (((u + 400) % 12) < 1.6 ? -0.4 : -0.05) });
    return r;
  },
  // the spillway: three sluices between piers, white water down the apron
  damspill() {
    const r = new Relief(96, 60, { noShadow: true }), wet = (u, z) => { const n = Noise.at(u * 1.3 + 7, z / 7), q = 176 + (n - 0.5) * 120 + (z < 24 ? 24 : 0); return [q * 0.86, q * 0.98, q * 0.95]; };
    r.box(0, 0, 98, 24, 124, { top: MAT.concrete, tone: blotch(0.25), wall: MAT.concrete, face: damFace });
    for (const x of [-24, 0, 24]) {
      r.box(x, 13, 16, 4, 100, { top: MAT.white, tone: () => [206, 214, 200], wall: MAT.white, face: wet });
      r.box(x, 9, 15, 5, 126, { top: MAT.steel, wall: MAT.steel, tone: ribs(4, 0.2) });
    }
    for (const x of [-36, -12, 12, 36]) r.box(x, 5, 7, 26, 134, { top: MAT.concrete, tone: () => 0.12, wall: MAT.concrete, face: (u, z) => (z > 126 ? 0.15 : damFace(u + x, z) * 0.6 + 0.08) });
    r.box(0, -8, 98, 5, 131, { top: MAT.white, wall: MAT.concrete, tone: u => (((u + 400) % 12) < 1.6 ? -0.35 : -0.05) });
    for (const x of [-36, 36]) r.gable(x, 0, 14, 15, 146, 152, { top: MAT.slate, wall: MAT.brick, tone: courses(3), face: (u, z) => (z > 137 && z < 143 && Math.abs(u) < 3 ? [40, 48, 50] : 0) });
    return r;
  },
  damend() {      // the block that ties it into the east bank
    const r = new Relief(110, 120);
    r.box(0, 0, 20, 34, 130, { top: MAT.concrete, tone: blotch(0.3), wall: MAT.concrete, face: damFace }); r.box(0, -4, 12, 16, 144, { top: MAT.tar, wall: MAT.brick, face: windows(5, 134, 140) });
    return r;
  },
  culvert() { const r = new Relief(50, 44, { rot: this.a }); for (const x of [-15, 15]) r.box(x, 0, 3, 24, 5, { top: MAT.stone, tone: speck(0.3) }); return r; },
});
const damFace = (u, z) => -0.1 + z * 0.0016 + ((((u + 400) % 36) < 1.4) || (z % 31) < 1.2 ? -0.16 : 0) + (Noise.at(u / 1.4 + 9, z / 40) - 0.5) * 0.4 + (z < 16 + Noise.at(u / 3, 4) * 14 ? -0.14 : 0);

function* shadeAnvil(c) {
  const { m, d0, d1, cw, ch, buf } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P, D = AZ.DAM, Y = AZ.YARD, Y1 = AZ.YARD1;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d);
    const res = d > D - 30 && d < AZ.RES1 + 40, L = res ? m.resL(Math.max(d, D)) : 0, Rr = res ? m.resR(Math.max(d, D)) : 0, fl = res ? P.lean(m.resL, d) : 1, fr = res ? P.lean(m.resR, d) : 1, north = AZ.RES1 - d;
    const riv = d > m.wadi0 - 40 && d < D - 40, rx = riv ? m.riverX(d) : 0, rf = riv ? P.lean(m.riverX, d) : 1, rw = 20 * smooth(m.river0 - 60, m.river0 + 420, d), bed = 17 * smooth(m.wadi0 - 40, m.wadi0 + 320, d);
    const yard = d > Y - 80 && d < Y1 + 80, ya = yard ? m.trackX(0, d) - 34 : 0, yb = yard ? m.trackX(4, d) + 34 + m.yardWide(d) : 0, wadi = m.wadis.some(w => d > w.d0 && d < w.d1);
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      dryGround(P, m, o, x, d, n, gr);
      if (res) {        // the reservoir, drawn down: rings of bleached mud round it
        const s = Math.min((x - L) * fl, (Rr - x) * fr, north * 1.4) + (n - 0.5) * 7;
        if (s > 0) { P.lake(o, s * 0.8, x, d, n, gr); continue; }
        if (s > -34) { const z = (gr - 0.5) * 16 + (n - 0.5) * 16 + (((s + 60) % 8) < 2 ? -20 : 0); if (s > -4) set(o, [120 + z, 106 + z, 80 + z]); else tint(o, 192 + z, 172 + z, 132 + z, Math.min(0.85, (34 + s) / 12)); continue; }
      }
      if (riv) {
        const a = Math.abs(x - rx) * rf;
        if (rw < 19) dryBed(P, o, a - bed + (n - 0.5) * 9, x, d, n, gr);
        if (rw > 1 && P.river(o, a - rw + (n - 0.5) * 6 * Math.min(1, rw / 9), d, x - rx, x, d, n, gr)) continue;
        if (rw < 19 && a < bed) continue;
      }
      if (wadi && dryBed(P, o, m.wadiGap(x, d) + (n - 0.5) * 6, x, d, n, gr)) continue;
      if (P.fields(o, rows, x, d, n, gr)) continue;
      if (yard) {       // cinders and oil
        const q = Math.min(x - ya, yb - x, (d - Y + 70) * 0.7, (Y1 + 70 - d) * 0.7) + (n - 0.5) * 16;
        if (q > 0) {
          const z = (gr - 0.5) * 20 + (n - 0.5) * 28, w = Noise.at(x / 3 + 60, d / 3 + 20);
          tint(o, 72 + z, 68 + z, 60 + z, Math.min(0.94, q / 7));
          if (w > 0.66) tint(o, 34, 32, 29, Math.min(0.7, (w - 0.66) * 7)); else if (w < 0.27) tint(o, 108 + z, 84 + z, 60 + z, Math.min(0.6, (0.27 - w) * 8));
        }
      }
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
  landRails(c, P);
  // rocks, the gullies cut below the plain, the laager's earth walls
  const revs = m.revets, kerb = (x, d) => clamp((Math.abs(x - m.roadX(d)) - 15) / 9, 0, 1);
  yield* landRelief(c, P, {
    max: 72, min: 8,
    near: (a, b) => mesaNear(m.mesas, a, b) || m.wadis.some(w => w.d1 > a && w.d0 < b) || revs.some(v => v.d + 50 > a && v.d - 50 < b),
    at(d) {
      const M = mesaRow(m.mesas, d), V = revs.filter(v => Math.abs(v.d - d) < 46), G = m.wadis.some(w => d > w.d0 && d < w.d1);
      if (!M && !V.length && !G) return null;
      return x => {
        let h = M ? M(x) : 0;
        if (G && !h) { const q = m.wadiGap(x, d); if (q < 5) h = -8 * smooth(5, -3, q + (Noise.at(x / 1.6, d / 1.6) - 0.5) * 5) * kerb(x, d); }
        for (const v of V) {
          const dx = x - v.x, dy = v.d - d, q = Math.hypot(dx, dy);
          if (q > 42 || q < 16) continue;
          let a = Math.atan2(dy, dx) - v.a - Math.PI / 2; a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
          h = Math.max(h, 11 * smooth(9, 2, Math.abs(q - 29 + (Noise.at(x, d) - 0.5) * 5)) * smooth(0.55, 0.85, a));
        }
        return h;
      };
    },
    top(x, d, h, n, gr) {
      if (h < 0) return null;
      if (h < 11.5 && revs.some(v => dist2(v.x, v.d, x, d) < 1900)) { const z = (gr - 0.5) * 22 + (n - 0.5) * 26; return [150 + z, 122 + z, 84 + z]; }
      const z = (gr - 0.5) * 20 + (n - 0.5) * 34; return h < 9 ? [146 + z, 121 + z, 82 + z] : rockTop('tan', x, d, n, gr);
    },
    wall: (x, d, z, n, gr) => (z < 0 ? [128 + (n - 0.5) * 40, 98 + (n - 0.5) * 36, 66 + (n - 0.5) * 30] : rockWall('tan', x, d, z, n, gr)),
  });
  // the dam's shadow over the valley at its foot
  for (let j = 0; j < ch; j++) {
    const v = D - 52 - (d1 - (j + 0.5) * U); if (v < 0 || v > 84) continue;
    const k = 1 - SHADOW_A * smooth(84, 76, v), e = m.dam.x1 + 12 + v * 0.9;
    for (let i = 0, o = j * cw * 4; i < cw && X[i] < e; i++, o += 4) { buf[o] *= k; buf[o + 1] *= k; buf[o + 2] *= k; }
  }
  yield;
}

function paintAnvil(g, c) {
  const { m, d0, d1, near } = c;
  // the road's centre line
  g.save(); g.lineCap = 'butt'; g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.85)'; g.lineWidth = 2; g.beginPath();
  for (let d = Math.floor(d0 / 24) * 24 - 24, a = true; d <= d1 + 24; d += 8, a = false) a ? g.moveTo(m.roadX(d), -d) : g.lineTo(m.roadX(d), -d);
  g.stroke(); g.restore();
  // white water at the foot of the spillway
  if (near(AZ.DAM - 70, 60)) {
    const gx = m.riverX(AZ.DAM), y = -AZ.DAM + 52, R = makeRng(m.seed ^ 77);
    for (let i = 0; i < 70; i++) { const a = R.range(-34, 34), b = Math.abs(R.range(-1, 1)) * 44, s = R.range(2, 7) * (1 - b / 70); g.fillStyle = `rgba(226,222,202,${0.75 - b / 70})`; g.beginPath(); g.ellipse(gx + a * (1 - b / 90), y + b, s * 1.5, s, 0, 0, TAU); g.fill(); }
  }
  return g2 => Kit.paint(g2, m.props, d0, d1, 160);
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots scrolls into view
// while one is on the radio, so emplacements keep clear of these stretches.
// ---------------------------------------------------------------------------
function placeAnvil(m, seed) {
  const R = makeRng(seed ^ 0x7f4a7c15);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);

  // armor on the Kessel road, driving south toward the front
  const column = (d0, kinds, speed = 13) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 50, { road: true, dir: -1, speed, lane: i % 2 ? 5 : -5, tag: k === 'truck' ? null : 'column' }));
  column(1500, ['tank', 'htank', 'tank', 'truck']);
  column(2150, ['flak', 'tank', 'htank', 'tank', 'truck']);
  column(3790, ['htank', 'htank', 'flak', 'tank', 'truck']);
  column(5700, ['tank', 'htank', 'flak', 'tank', 'truck']);
  column(8600, ['htank', 'flak', 'tank', 'truck']);
  column(11600, ['flak', 'htank', 'tank', 'htank']);

  // gun pits around the Ashfield (clear of the supply-transport briefing)
  for (let d = 1450; d < 4150; d += R.range(260, 360)) {
    if (d > 3150 && d < 3800) continue;
    const s = R.chance(0.5) ? -1 : 1;
    digIn(R.chance(0.3) ? 'bunker' : 'aa', clamp(m.roadX(d) + s * R.range(85, 170), 35, W - 35), d);
  }

  // the Corran dam: flak towers on the crest, guns on the east abutment
  const gx = m.riverX(AZ.DAM);
  for (let x of [50, 175, 305, 430]) {
    if (Math.abs(x - gx) < 50) x += x < gx ? -40 : 50;
    place('ftower', x, AZ.DAM + 12, { tag: 'dam' });
  }
  digIn('aa', 470, AZ.DAM - 140);
  digIn('aa', 560, AZ.DAM + 260);
  // gunboats moored on the reservoir
  for (const d of [5150, 5450, 5800]) {
    add('boat', lerp(m.resL(d), m.resR(d), R.range(0.25, 0.75)), d, { moored: true });
  }
  digIn('aa', 565, 5600);
  digIn('sam', 565, 6050);

  // the heavy tank laager up in the rocks
  m.revets.forEach(v => { add('htank', v.x, v.d, { rot: Math.PI + v.a, trot: Math.PI, tag: 'laager' }); reserve(v.x, v.d, 34); });
  digIn('bunker', lerp(m.railX(AZ.LAAGER + 380), m.roadX(AZ.LAAGER + 380), 0.5), AZ.LAAGER + 380, { tag: 'laager' });
  digIn('bunker', lerp(m.railX(AZ.LAAGER + 900), m.roadX(AZ.LAAGER + 900), 0.5), AZ.LAAGER + 900, { tag: 'laager' });
  digIn('sam', m.roadX(AZ.LAAGER + 600) - 60, AZ.LAAGER + 600);
  for (const d of [AZ.LAAGER + 250, AZ.LAAGER + 1300, AZ.LAAGER + 1650]) digIn('aa', m.roadX(d) - R.range(70, 120), d);

  // the Kessel rail yard: rolling stock on the sidings, the engine shed
  for (let i = 1; i <= 4; i++) {
    for (const [a, b] of [[AZ.YARD + 340, AZ.YARD + 900], [AZ.YARD + 1050, AZ.YARD1 - 330]]) {
      if (R.chance(0.25)) continue;
      const n = R.int(2, 4);
      let d = R.range(a, Math.max(a, b - n * 74));
      for (let j = 0; j < n && d < b; j++, d += 74) {
        const kind = R.chance(0.35) ? 'tankcar' : R.chance(0.35) ? 'flatcar' : 'boxcar';
        const x = m.trackX(i, d);
        add(kind, x, d, { tag: 'yard' }); reserve(x, d, 30);
      }
    }
  }
  place('wtower', 400, AZ.YARD + 380, { tag: 'yard' });
  place('shed', 410, AZ.YARD + 840, { tag: 'yard' });
  digIn('aa', 455, AZ.YARD + 150);
  digIn('aa', 452, AZ.YARD + 1320);
  digIn('aa', 45, AZ.YARD + 700);
  digIn('sam', 455, AZ.YARD + 600);
  digIn('sam', 45, AZ.YARD + 1500);
  return finish();
}

// ---------------------------------------------------------------------------
// Script. Briefings sit in lulls (no waves while they play); chatter can land
// mid-fight.
// ---------------------------------------------------------------------------
function anvilScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the Ashfield and the Kessel road
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. You're over the Ashfield, forty miles behind the Kessel line. Their new heavy armor is on the road below you. Weapons free.");
  wave(700, { type: 'column', x: 160, n: 4 });
  wave(950, { type: 'column', x: 440, n: 4 });
  chat(1050, 'bram', "Those heavy tanks are proper brutes, Lead. Near four times the armor of the light ones. Lean on the trigger.");
  wave(1250, { type: 'uturn', left: true, n: 6 });
  wave(1550, { type: 'lancer', xs: [180, 420] });
  chat(1600, 'enemy', 'Lancer flight, intruder over the Ashfield. Missiles free!');
  chat(1750, 'tinker', "Their Lancers fire missiles, Lead. Shoot the missiles down, or just don't be where they're going.");
  wave(1900, { type: 'sine', x: 300, n: 5 });
  wave(2150, { type: 'hover', xs: [150, 450], drop: 'repair' });
  brief(2400, 'tinker', "Lead, Tinker. Armored supply transport coming down from the north. Slow and tough, but bring it down and its cargo is yours.");
  wave(3000, { type: 'transport', x: 170, drift: 4, drop: 'ammoMain', escorts: true });
  wave(3250, { type: 'cross', left: false, n: 5 });

  // --- the Corran dam and reservoir
  brief(3500, 'varga', 'Corran dam is dead ahead. Flak towers on the crest cover the reservoir road. Silence them.');
  wave(4150, { type: 'column', x: 130, n: 4 });
  wave(4200, { type: 'column', x: 470, n: 4 });
  chat(4250, 'enemy', 'Corran tower to all batteries! Enemy jet over the dam. Barrage fire!');
  wave(4400, { type: 'bomber', x: 300, escorts: true, drop: 'repair' });
  wave(4950, { type: 'uturn', left: false, n: 5 });
  wave(5300, { type: 'lancer', xs: [150, 450] });
  wave(5650, { type: 'hover', xs: [180, 420] });

  // --- the highlands and the laager
  brief(5900, 'control', "Past the reservoir you're into the Kessel highlands. Their heavy tank laager is dug in up there, with SAM cover.");
  wave(6550, { type: 'transport', x: 505, drop: 'ammoSpecial', escorts: true });
  wave(6800, { type: 'hover', xs: [190, 410], drop: 'repair' });
  chat(7000, 'enemy', 'Laager, wake up! The intruder is over the high ground!');
  wave(7300, { type: 'bomber', x: 200, drop: 'repair' });
  wave(7900, { type: 'lancer', xs: [200, 400] });

  // --- the Kessel rail yard
  brief(8500, 'varga', 'Kessel rail yard. Burn the rolling stock and the engine shed. The Juggernaut is in there somewhere.');
  wave(9150, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(9400, { type: 'uturn', left: true, n: 5 });
  wave(9470, { type: 'uturn', left: false, n: 5 });
  chat(9600, 'enemy', 'Yard control, get the Juggernaut moving! Now, before that jet finds her!');
  wave(9800, { type: 'hover', xs: [120, 480], drop: 'repair' });
  wave(10100, { type: 'lancer', xs: [160, 440] });
  wave(10400, { type: 'transport', x: 460, drift: -3, drop: 'credits' });
  chat(10500, 'bram', "Gold stripes on that one, Lead. That's their payroll. Grab it, I'm not loading the next sortie out of my own pocket.");
  wave(10700, { type: 'column', x: 300, n: 4 });
  wave(11000, { type: 'bomber', x: 420, drop: 'repair' });
  wave(11250, { type: 'cross', left: false, n: 5 });

  // --- the main line: the Juggernaut
  brief(11500, 'tinker', "Lead, she's moving! The Juggernaut just pulled out of the yard, heading north on the main line!");
  S.push({ d: AZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const ANVIL_OBJECTIVES = [
  { id: 'column', label: 'Break the Kessel road armor', bonus: 250, frac: 0.5 },
  { id: 'dam', label: 'Silence the Corran dam flak towers', bonus: 200 },
  { id: 'supply', label: 'Down the supply transports', bonus: 200, total: 4 },
  { id: 'laager', label: 'Hit the heavy tank laager', bonus: 250, frac: 0.6 },
  { id: 'yard', label: 'Wreck the Kessel rail yard', bonus: 250, frac: 0.5 },
  { id: 'train', label: 'Derail the Juggernaut', bonus: 800, total: 1 },
];

const ANVIL_ZONES = [
  [0, 'Ashfield'], [AZ.DAM - 700, 'Corran dam'], [AZ.DAM + 250, 'Corran reservoir'],
  [AZ.RES1 - 100, 'Kessel highlands'], [AZ.YARD - 300, 'Kessel rail yard'], [AZ.YARD1 + 200, 'Kessel main line'],
];

// ---------------------------------------------------------------------------
// The Juggernaut. She pulls out ahead of you, you catch her up from behind,
// then she holds the middle of the screen (the scroll slows to her speed)
// until she's wrecked. The engine is armored until her three weapon cars are
// gone; then it fights back with spreads from the cab. A rear battery fires
// seekers off her tail the whole time, faster if you sit right behind her.
// ---------------------------------------------------------------------------
const TRAIN_HOLD_Y = 205, TRAIN_SCROLL = 40;
const TRAIN_CARS = [['gcar', -108], ['mcar', -200], ['fcar', -292]];   // offset behind the engine

function spawnTrain(G) {
  const d = G.rcam + H + 380;   // just past the top of the screen, tail first
  const loco = makeGround('loco', G.map.railX(d), d, {
    vstate: 'approach', speed: 24, armored: true, active: true, holdT: 0, fanT: 2.5, rearT: 2.5, wreckT: 0, rot: G.map.railRot(d),
  });
  loco.cars = TRAIN_CARS.map(([kind, off]) => makeGround(kind, G.map.railX(d + off), d + off, { parent: loco, offD: off, rail: true, anyDir: true, active: true }));
  G.ground.push(loco, ...loco.cars);
  G.train = loco;
}

function updateTrain(o, dt) {
  const G = Game, p = G.player;
  if (o.vstate === 'approach') {
    o.d += o.speed * dt;
    if (groundY(o.d) >= TRAIN_HOLD_Y) {
      o.vstate = 'hold'; o.holdT = 0;
      bossEngage();
      G.targetScroll = TRAIN_SCROLL;
      G.say('enemy', 'Juggernaut to all cars: enemy jet on our tail. Every gun, fire!', 'talk');
      G.later(5, () => G.say('tinker', "Don't sit on her tail, Lead! She's got missile racks facing backwards. Swing wide and hit her from the side!", 'tip'));
      trainEscorts(G);
    }
  } else if (o.vstate === 'hold') {
    o.holdT += dt;
    o.d = G.rcam + (H - TRAIN_HOLD_Y) + 34 * Math.sin(o.holdT * 0.32);
    if (o.armored && o.cars.every(c => c.dead)) {
      o.armored = false;
      G.say('control', "Her gun cars are gone! The engine's wide open, Kestrel. Hit it!", 'tip');
    }
    if (p.alive && G.state === 'play') {
      // rear battery: seekers off the last car still standing (or the engine)
      o.rearT -= dt;
      if (o.rearT <= 0) {
        const tail = [...o.cars].reverse().find(c => !c.dead) || o;
        const back = o.rot + Math.PI, half = tail === o ? 62 : 44;
        const rx = tail.sx + dirX(back) * half, ry = tail.sy + dirY(back) * half;
        const behind = p.y > ry && Math.abs(p.x - rx) < 110;
        const spread = ngpSpread(behind ? [-0.5, -0.17, 0.17, 0.5] : [-0.6, 0, 0.6]);
        for (const a of spread) launchMissile(rx + a * 14, ry, back + a);
        o.rearT = (behind ? 2.0 : 3.8) / G.diff / ngpMslR();
      }
    }
    if (!o.armored && p.alive && G.state === 'play') {
      o.fanT -= dt;
      if (o.fanT <= 0) {
        o.fanT = 1.6 / G.diff;
        const fx = o.sx + dirX(o.rot) * 40, fy = o.sy + 40;
        eFan(fx, fy, aimFrom(fx, fy), 9, 1.2, 175, SPR.bPink, 7);
        // its own pair of seekers with every other fan
        o.fanK = (o.fanK || 0) + 1;
        if (o.fanK % 2) for (const s of ngpSpread([-1, 1])) launchMissile(o.sx + s * 14, o.sy, o.rot + s * 1.3);
        Sfx.cannon();
      }
    }
  } else if (o.vstate === 'wreck') {
    o.wreckT -= dt;
    if (chance(dt * 14)) explosion(o.sx + rand(-14, 14), o.sy + rand(-50, 50), rand(16, 30), { ground: true });
    if (o.wreckT <= 0) {
      for (let i = 0; i < 5; i++) explosion(o.sx + rand(-20, 20), o.sy + rand(-55, 55), rand(30, 50), { ground: true });
      explosion(o.sx, o.sy, 90, { ground: true });
      Terrain.decal(o.x, o.d, 70, decalWreck(SPR.loco, o.rot, 40));
      G.smokers.push({ x: o.x, d: o.d, t: 10, rate: 0.05, size: 18, cd: 0 });
      G.whiteout = 0.6; G.shake(22);
      o.dead = true;
      G.onBossKilled();
      return;
    }
  }
  o.x = G.map.railX(o.d); o.rot = G.map.railRot(o.d);
  o.sx = o.x; o.sy = groundY(o.d);
  // exhaust from the stacks
  if (chance(dt * (o.vstate === 'wreck' ? 20 : o.armored ? 9 : 16))) {
    const k = rand(0.1, 0.35);
    smokePuff(o.sx + dirX(o.rot) * 30 * k, o.sy - 30 + 18 * k, rand(6, 10), { layer: 'low', alpha: o.armored ? 0.4 : 0.6, vy: 20 });
  }
}

// Air cover while she runs: a fresh wave every 14 seconds.
function trainEscorts(G) {
  const seq = [{ type: 'lancer', xs: [140, 460] }, { type: 'cross', left: true, n: 5 }, { type: 'hover', xs: [150, 450], drop: 'repair' }, { type: 'uturn', left: false, n: 5 }];
  let i = 0;
  const next = () => {
    const tr = G.train;
    if (!tr || tr.vstate !== 'hold' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(14, next);
  };
  G.later(9, next);
}

function trainWrecked(o) {
  const G = Game;
  if (o.vstate === 'wreck') return;
  o.vstate = 'wreck'; o.armored = true; o.hp = 0; o.wreckT = 2.6;
  G.reward(o.sx, o.sy, o.def.score, o.def.credits);
  G.stats.groundKills++;
  G.objectiveHit('train');
  G.eBullets.length = 0;
  explosion(o.sx, o.sy - 30, 50, { ground: true });
  G.shake(16);
}

function trainBar(G) {
  const t = G.train;
  if (!t || t.dead || t.vstate === 'wreck' || t.sy < -400) return null;
  const parts = [t, ...t.cars];
  const hp = parts.reduce((s, o) => s + (o.dead ? 0 : Math.max(0, o.hp)), 0);
  const max = parts.reduce((s, o) => s + o.def.hp, 0);
  const n = t.cars.filter(c => !c.dead).length;
  return ['JUGGERNAUT ARMORED TRAIN', hp / max, n ? `GUN CARS ${n}` : 'ENGINE EXPOSED'];
}
