'use strict';
// ---------------------------------------------------------------------------
// Operation Eyrie (Act III, mission 15): Gyrfalcon's home field, high in the
// Hagen mountains. His Sabre squadron scrambles straight up the runway (catch
// them rolling and they never get airborne); he gets off the ground and makes
// tracked passes all the way up the valley; then he comes back fully armed
// and fights to the end. At two-thirds health his wingmen join him, at a third
// he starts climbing out for diving passes between rounds. At zero he ejects:
// he'll be back.
// ---------------------------------------------------------------------------

const EY = {
  FIELD0: 2600, FIELD1: 5700, RW0: 2750, RW1: 5600,
  SHELT0: 6100, SHELT1: 8300,
  BOSS: 8800, GEN_END: 13000,
  HP: 975,    // half as much again as Crucible's duel takes off him
};
const EY_STOPS = [[-1e9, [172, 174, 166]], [EY.FIELD0 - 200, [162, 165, 158]], [EY.FIELD1 + 300, [166, 168, 160]], [1e9, [176, 178, 170]]];

// the shelters, each dug into the foot of its own bluff; and the taxi track
// that winds up between them from the runway to Gyrfalcon's hangar
const EY_SHELTERS = [[120, 6250], [300, 6420], [470, 6600], [180, 6900], [400, 7150], [110, 7450], [320, 7650], [480, 7900], [200, 8150]];
const EY_TRACK = [[300, 5560], [300, 6130], [212, 6250], [212, 6530], [296, 6710], [290, 7040], [268, 7310], [224, 7540], [226, 7760], [330, 8010], [330, 8620], [300, 9330]];
const eyTrackX = d => { const i = Math.max(1, EY_TRACK.findIndex(q => q[1] >= d)), [ax, ad] = EY_TRACK[i - 1], [bx, bd] = EY_TRACK[i]; return lerp(ax, bx, clamp((d - ad) / (bd - ad), 0, 1)); };
const EY_FUEL = [EY.RW0 + 320, EY.RW0 + 1200, EY.RW0 + 2100];
const EY_TOP = EY.BOSS + 640;       // the cliff at the head of the valley

function generateEyrie(seed) {
  const R = makeRng(seed ^ 0x0e1e1e15);
  const m = { seed, stops: EY_STOPS, shadeGround: shadeEyrie, paint: paintEyrie, end: EY.GEN_END };
  const p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;
  m.roadX = d => 520 + 14 * Math.sin(d * 0.0009 + p1) * (1 - 0.6 * smooth(2300, 2700, d)) + 5 * Math.sin(d * 0.0031 + 1.1);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = EY.FIELD1 + 200;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1, half: 11 }];
  m.onRoad = (x, d, r) => d < m.road1 + r && Math.abs(x - m.roadX(d)) < 16 + r;
  // the valley's sides: close at the mouth, open round the field, closing in again under the cliff
  const shut = d => 1 - smooth(1900, 2650, d) + smooth(EY.SHELT1 - 150, EY.BOSS + 100, d) * 1.6;
  m.wallL = d => -46 + shut(d) * (76 + 22 * Math.sin(d * 0.004 + p1) + 10 * Math.sin(d * 0.013));
  m.wallR = d => W + 50 - shut(d) * (66 + 20 * Math.sin(d * 0.0037 + p2) + 9 * Math.sin(d * 0.011 + 1)) * (d < 3000 ? 0.55 : 1);
  m.inCliff = (x, d, pad = 0) => x < m.wallL(d) + pad || x > m.wallR(d) - pad;
  // a frozen beck down the west side of the valley, out of the hills below the field
  m.beckX = d => 176 + 46 * Math.sin(d * 0.0031 + p3) + 16 * Math.sin(d * 0.0088 + p1) - 320 * smooth(1850, 2420, d);
  m.onWater = (x, d) => d < 2500 && Math.abs(x - m.beckX(d)) < 15;
  const rw = m.runway = { x: 300, d0: EY.RW0, d1: EY.RW1, hw: 34 };
  m.air = { runway: rw }; m.taxi = 240;
  m.cross = []; for (let d = EY.RW0 + 200; d < EY.RW1 - 100; d += 520) m.cross.push(d);

  // bluffs behind the shelters; crags up the valley and beyond the shelters
  m.bluffs = EY_SHELTERS.map(([x, d]) => Object.assign(landBlob(R, x, d + 60, 62, 0.72), { h: R.range(38, 52) }));
  m.crags = [];
  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;
  const onRunway = (x, d, r) => d > rw.d0 - 30 - r && d < rw.d1 + 30 + r && x > 60 - r && x < 474 + r;
  const track = [...EY_TRACK.slice(1).map((q, i) => ({ ax: EY_TRACK[i][0], ad: EY_TRACK[i][1], bx: q[0], bd: q[1], w: 20 })), ...EY_SHELTERS.map(([x, d]) => ({ ax: eyTrackX(d - 46), ad: d - 46, bx: x, bd: d - 46, w: 20 }))];
  const onTrack = (x, d, r) => track.some(l => segDist(l, x, d) < 10 + r);
  const strew = (a, b, step, size, xs) => { for (let d = a; d < b; d += R.range(...step)) for (let t = 0; t < 12; t++) {
    const r = R.range(...size), x = R.chance(0.5) ? R.range(-30, xs) : R.range(W - xs, W + 30);
    if ([-r, 0, r].every(q => !m.onRoad(x, d + q, r + 14) && Math.abs(x - m.beckX(d + q)) > r + 34) && !onRunway(x, d, r + 20) && !onTrack(x, d, r + 16) && m.bluffs.concat(m.crags).every(o => dist2(o.x, o.d, x, d) > (o.r + r + 14) ** 2)) { m.crags.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * R.range(0.55, 0.85) })); break; }
  } };
  strew(160, 2350, [110, 200], [32, 66], 330); strew(EY.FIELD1 + 160, EY.SHELT0 - 60, [80, 140], [30, 46], 220); strew(EY.SHELT0 + 60, EY.SHELT1, [150, 240], [26, 44], 250); strew(EY.SHELT1 + 140, EY_TOP - 160, [120, 200], [30, 60], 190);
  m.onRock = (x, d, r) => m.crags.concat(m.bluffs).some(b => Math.abs(b.d - d) < b.r + r + 20 && blobInside(b, x, d) > -8 - r);
  m.ridgeS = x => EY_TOP + 12 * Math.sin(x * 0.03 + p1) + 7 * Math.sin(x * 0.08 + p2) - 34 * smooth(120, 290, Math.abs(x - 300)); m.ridgeN = x => EY_TOP + 380 + 24 * Math.sin(x * 0.012 + p2);
  // how deep the snow lies
  m.snow = (x, d) => 0.86 - 0.62 * Noise.at(x / 4.4 + m.ox, d / 4.4 + m.oy) * (1 - 0.35 * smooth(6000, 8800, d)) + 0.2 * (Noise.at(x / 1.5, d / 1.5 + m.oy) - 0.5);

  m.reserve = (x, d, r) => d > EY.BOSS + 380 && d < EY.BOSS + 760 && Math.abs(x - 300) < 200 + r;
  m.reserved = (x, d, r) => onRunway(x, d, r - 10) && Math.abs(x - 300) < 78 + r || onTrack(x, d, r) || m.onRock(x, d, r) || m.inCliff(x, d, r + 8) || m.reserve(x, d, r);

  // ---- the field: runway, taxiway, aprons either side ----
  link('runway', 68, 300, rw.d0 + 20, 300, rw.d1 - 20);
  link('taxi', 20, m.taxi, rw.d0 + 60, m.taxi, rw.d1 - 60);
  for (const d of [...m.cross, rw.d0 + 70, rw.d1 - 70]) link('taxi', 20, m.taxi, d, 300, d);
  for (const d of m.cross) link('taxi', 20, 300, d, 384, d);
  patch('concrete', 66, 228, rw.d0 + 40, rw.d1 - 40, { c: 3, n: 1, seed: 3 }); patch('concrete', 376, 472, rw.d0 + 200, rw.d1 - 200, { c: 3, n: 1, seed: 8 });
  for (const d of [rw.d0 + 480, rw.d0 + 1500, rw.d1 - 420]) link('road', 14, 468, d, m.roadX(d), d);
  for (let d = EY.RW0 + 120; d < EY.RW1 - 100; d += 300) { T.solid(130, d, 40); T.solid(196, d + 85, 44); }
  for (const d of EY_FUEL) T.solid(424, d + 8, 40);
  T.solid(440, EY.RW0 + 760, 24); T.solid(440, EY.RW0 + 1650, 24);
  for (const [k, v, x, d, w, l] of [['office', 1, 398, 660, 14, 27], ['hut', 0, 450, 560, 13, 22], ['hut', 0, 420, 560, 13, 22], ['bowser', 1, 400, 420, 6, 14], ['watertower', 0, 452, 980, 13, 13], ['hut', 1, 400, 1010, 13, 22], ['hut', 1, 400, 1066, 13, 22], ['crates', 2, 440, 1080, 10, 10], ['bowser', 0, 398, 1320, 6, 14], ['longshed', 0, 424, 1480, 30, 40], ['crates', 5, 400, 1700, 10, 10], ['lorry', 2, 404, 1760, 6, 13], ['tent', 2, 440, 1840, 14, 24], ['tent', 0, 400, 1900, 14, 14], ['tent', 0, 440, 1930, 14, 14], ['bowser', 1, 396, 2090, 6, 14], ['office', 0, 440, 2320, 14, 27], ['crates', 7, 400, 2300, 10, 10], ['hut', 2, 400, 2390, 13, 22], ['hut', 2, 440, 2430, 13, 22]]) T.build(k, v, 0, x, EY.RW0 + d, w, l);
  for (let d = EY.RW0 + 270; d < EY.RW1 - 120; d += 300) { T.build(R.pick(['crates', 'bowser', 'lorry', 'hut']), R.int(0, 5), 0, 92, d, 10, 14); T.build(R.pick(['crates', 'shedbox', 'lorry']), R.int(0, 3), 0, 134, d + 4, 9, 10); }
  for (let d = EY.RW0 + 100; d < EY.RW1; d += 300) prop('lampmast', 0, 0, 226, d + 20);

  // ---- the shelters ----
  for (const l of track) link('taxi', l.w, l.ax, l.ad, l.bx, l.bd);
  EY_SHELTERS.forEach(([x, d], i) => { T.solid(x, d, 34); patch('concrete', x - 32, x + 32, d - 62, d - 22, { c: 4, n: 2, seed: i }); if (i % 2) prop('bowser', i, 0.2, x + 40, d - 50, 9); else prop('crates', i, 0, x - 40, d - 44, 9); });
  patch('concrete', 232, 368, EY_TOP - 150, EY_TOP + 12, { c: 6, n: 2, seed: 2 });
  prop('portal', 1, 0, 300, m.ridgeS(300) + 5);

  // ---- the village at the mouth of the valley, and farms along the road ----
  const open = (x, d, r) => !m.onRoad(x, d, r + 6) && !m.onWater(x + r, d) && !m.onWater(x - r, d) && !m.onWater(x, d) && !m.onRock(x, d, r) && !m.inCliff(x, d, r + 6) && isFree(x, d, r + 3);
  const house = (k, v, x, d, a, r = 24) => { for (let t = 0; t < 30; t++) { const q = Math.sqrt(t) * 13, px = clamp(x + Math.cos(t * 2.4) * q, 30, W - 30), pd = d + Math.sin(t * 2.4) * q; if (open(px, pd, r)) { prop(k, v, a, px, pd, r); patch('earth', px - r + 4, px + r - 4, pd - r, pd + r - 8, { c: 12, n: 14 }); return [px, pd]; } } };
  for (let i = 0; i < 13; i++) house('chalet', R.int(0, 5), 330 + (i % 4) * 44 + R.range(-8, 8), 420 + (i >> 2) * 74 + R.range(-10, 10), R.pick([0, 0, Math.PI / 2]));
  { const q = house('church', 1, 300, 560, 0, 40); if (q) link('dirt', 9, q[0], q[1] - 46, m.roadX(q[1] - 46), q[1] - 46); }
  for (const s of [484, 632]) link('dirt', 10, 316, s, m.roadX(s), s);
  for (const [x, d] of [[440, 1080], [430, 1500], [300, 1300], [420, 1850], [90, 900]]) { const q = house('chalet', R.int(0, 5), x, d, R.range(-0.4, 0.4)); if (q && R.chance(0.7)) house('shedbox', R.int(0, 3), q[0] + 34, q[1] + 8, 0, 12); }
  prop('span', 44, Math.PI / 2, m.beckX(790), 790, 20); link('dirt', 9, m.beckX(790) + 22, 790, m.roadX(790), 790); link('dirt', 9, m.beckX(790) - 22, 790, Math.max(62, m.beckX(790) - 80), 850);
  for (let d = 60; d < m.road1; d += 62) { const x = m.roadX(d) + 25; if (x < m.wallR(d) - 6 && isFree(x, d, 5)) prop('telepole', 0, Math.atan2(m.roadDX(d), 1), x, d, 4); }

  // ---- firs, rocks ----
  m.grids = [];
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r) || !isFree(x, d, r) || T.onLink(x, d, r + 4) || (d < 2500 && Math.abs(x - m.beckX(d)) < 20 + r) || (onRunway(x, d, r) && x < 474);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 2) || !isFree(x, d, r) || T.onLink(x, d, r), road: (x, d) => (d < EY.FIELD0 ? m.roadX(d) : 1e4) });
  const fir = (X, D) => Noise.at(X / 5 + m.oy, D / 5 + 31) * 0.7 + Noise.at(X / 1.8, D / 1.8) * 0.3;
  for (let d = -20; d < EY.GEN_END; d += 15) for (let x = -10; x < W + 12; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), r = R.range(5.5, 10.5), high = D > EY.FIELD0 && D < EY.FIELD1;
    if (fir(X, D) < (high ? 0.5 : 0.53) || R() < 0.2 || blocked(X, D, r)) continue;
    m.props.push({ k: 'pine', r, v: R.int(0, 3), m: R.chance(0.8) ? 'pineSnow' : 'pine', x: X, d: D });
  }
  for (let d = 0; d < EY.GEN_END; d += R.range(22, 56)) { const x = R.range(0, W); if (!blocked(x, d, 9)) m.props.push({ k: R.chance(0.3) ? 'boulder' : 'rock', v: R.int(9, 17), a: 0, x, d }); }
  m.props.sort((a, b) => a.d - b.d);
  return m;
}

function* shadeEyrie(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint, set } = P, rw = m.runway;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), bx = m.beckX(d), beck = d < 2500, f = P.lean(m.beckX, d);
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), z = (gr - 0.5) * 16 + (n - 0.5) * 26;
      if (beck) {      // ice over dark water, drifts along both banks
        const e = Math.abs(x - bx) * f - 10 + (n - 0.5) * 6;
        if (e < 0) { const w = Noise.at(x / 3.4, d / 3.4), q = (w > 0.6 ? 0 : w > 0.52 ? -14 : -30) + (gr - 0.5) * 8 + (Math.abs(Noise.at(x / 2.2 + 50, d / 2.2) - 0.5) < 0.02 ? 26 : 0); set(o, [150 + q, 168 + q, 170 + q]); continue; }
        if (e < 5) { set(o, e < 2 ? [122, 134, 138] : [226, 231, 227]); continue; }
      }
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3;
      set(o, w > 0.52 ? [126 + z, 120 + z, 104 + z] : [98 + z, 98 + z, 78 + z]);
      const s = m.snow(x, d) + (n - 0.5) * 0.14;
      if (s > 0.38) tint(o, ...snowTone(x, d, n, gr), Math.min(0.95, (s - 0.38) * 9));
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
  { const slabs = m.patches.filter(p => p.mat === 'concrete'); snowBanks(c, P, m.links.filter(l => l.kind !== 'dirt'), (x, d) => m.onRoad(x, d, -3) || slabs.some(p => x > p.x0 && x < p.x1 && d > p.d0 && d < p.d1)); }
  yield;
  // banks beside the road, drifts over the concrete
  for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U; if (d > m.road1) continue; const rx = m.roadX(d);
    for (let i = Math.max(0, ((rx - 30 + CHUNK_PAD) * PX) | 0), e = Math.min(cw - 1, ((rx + 30 + CHUNK_PAD) * PX) | 0); i <= e; i++) { const u = Math.abs(X[i] - rx), n = Noise.at(X[i] / 1.4, d / 1.4); if (u > 10 && u < 13 + n * 7 && !m.links.some(l => l.kind !== 'runway' && Math.abs(l.ad - d) < 40 && segDist(l, X[i], d) < l.w / 2)) set((j * cw + i) * 4, u > 15 ? [172, 182, 184] : [226, 231, 227]); }
  }
  if (d1 > rw.d0 && d0 < rw.d1) snowDrifts(c, P, (x, d) => (d < rw.d0 + 30 || d > rw.d1 - 30 ? 0 : x > 62 && x < 230 ? 0.72 - 0.2 * smooth(150, 200, x) : x > 374 && x < 474 ? 0.76 : Math.abs(x - 300) < 34 ? 0.34 + 0.34 * smooth(14, 32, Math.abs(x - 300)) : 0));
  else if (d1 > EY.SHELT0 - 100) snowDrifts(c, P, (x, d) => (d > EY.SHELT0 - 100 ? 0.5 : 0));
  yield;
  const at0 = d => { const L = m.wallL(d), Q = m.wallR(d); return x => { const s = Math.max(L - x, x - Q) + (Noise.at(x / 3 + m.ox, d / 3) - 0.5) * 30 + (Noise.at(x / 1.1, d / 1.1) - 0.5) * 8; return s < -10 ? 0 : 88 * (0.1 * smooth(-10, 0, s) + 0.36 * smooth(0, 4, s) + 0.3 * smooth(20, 25, s) + 0.24 * smooth(46, 84, s) * (0.5 + Noise.at(x / 3, d / 3))); }; };
  yield* landRelief(c, P, {
    max: 116, near: () => true,
    at(d) {
      const C = m.crags.concat(m.bluffs).filter(b => Math.abs(b.d - d) < b.r * 1.1 + 20), K = at0(d), Q = d > EY_TOP - 60 && d < EY_TOP + 430;
      return x => { let h = K(x); for (const b of C) if (Math.abs(x - b.x) < b.r * 1.2 + 16) h = Math.max(h, cragHeight(b, x, d)); return Q ? Math.max(h, ridgeHeight(m, x, d, 108, 0)) : h; };
    },
    top(x, d, h, n, gr, g2) { const z = (gr - 0.5) * 18 + (n - 0.5) * 30, s = m.snow(x, d) + (Noise.at(x / 1.7 + 50, d / 3) - 0.5) * 0.4 - g2 * 0.5 + 0.02 - (m.inCliff(x, d, 4) ? 0.12 : 0); return s > 0.42 ? snowTone(x, d, n, gr) : [128 + z, 122 + z, 106 + z]; },
    wall: (x, d, z, n, gr) => (z > 8 && Noise.at(x / 1.2, z / 3) > 0.7 ? [200, 206, 204] : rockWall('grey', x, d, z, n, gr)),
  });
  yield;
}

function paintEyrie(g, c) {
  const { m, d0, d1, near } = c, rw = m.runway, YEL = 'rgba(199,154,46,0.8)', WHT = 'rgba(211,203,180,0.8)';
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 20);
  let txt = null;
  if (d1 > rw.d0 - 40 && d0 < rw.d1 + 40) {
    line(YEL, 2, [[m.taxi, rw.d0 + 64], [m.taxi, rw.d1 - 64]]);
    for (const d of m.cross) { line(YEL, 2, [[m.taxi, d], [257, d]]); line(YEL, 2, [[343, d], [384, d]]); for (const x of [257, 343]) line(YEL, 1.6, [[x, d - 9], [x, d + 9]]); }
    for (let d = EY.RW0 + 120; d < EY.RW1 - 100; d += 300) for (const q of [60, 110]) line(YEL, 1.8, [[m.taxi - 10, d + q], [198, d + q]]);
    for (const s of [-1, 1]) line(WHT, 2, [[300 + s * 30, rw.d0 + 4], [300 + s * 30, rw.d1 - 4]]);
    line(WHT, 2.4, [[300, rw.d0 + 90], [300, rw.d1 - 90]], [22, 16]);
    g.fillStyle = WHT;
    for (const [e, s] of [[rw.d0, 1], [rw.d1, -1]]) for (let i = 0; i < 8; i++) g.fillRect(300 - 26 + i * 6.4 + (i > 3 ? 3 : 0), -(e + s * 24) - 13, 3.2, 26);
    for (let d = rw.d0; d <= rw.d1; d += 62) for (const s of [-1, 1]) { g.fillStyle = '#efb055'; g.fillRect(300 + s * 38 - 1, -d - 1, 2, 2); }
    txt = [['36', 300, rw.d0 + 58], ['18', 300, rw.d1 - 60]];
  }
  EY_TRACK.slice(1).forEach((q, i) => line('rgba(199,154,46,0.6)', 1.8, [EY_TRACK[i], q]));
  if (near(EY_TOP - 60, 120)) { line(WHT, 2, [[300, EY_TOP - 140], [300, EY_TOP - 20]], [14, 8]); for (const s of [-1, 1]) line(YEL, 2, [[300 + s * 56, EY_TOP - 140], [300 + s * 56, EY_TOP - 16]]); }
  return (g2, cd1, s) => { letterRunway(g2, c, txt, cd1, s); return Kit.paint(g2, m.props, d0, d1, 180); };
}

// hardened aircraft shelters: a concrete arch, door facing down the valley
function drawShelter(g, wreck = false) {
  g.beginPath(); g.moveTo(-26, 30); g.lineTo(-26, -6); g.quadraticCurveTo(-26, -30, 0, -30); g.quadraticCurveTo(26, -30, 26, -6); g.lineTo(26, 30); g.closePath();
  fillStroke(g, linGrad(g, -26, 0, 26, 0, wreck ? ['#3d3e39', '#292b27'] : ['#5c5d55', '#a09c8d', '#5c5d55']), '#1b1d1a', 1.2);
  g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = -20; x < 26; x += 8) g.fillRect(x, -24, 1.5, 54);
  if (!wreck) { g.fillStyle = 'rgba(235,233,224,0.8)'; g.beginPath(); g.ellipse(0, -14, 20, 13, 0, 0, TAU); g.fill(); }
  g.fillStyle = wreck ? '#5a2116' : '#1b1d1a'; g.fillRect(-18, 18, 36, 12);
  g.fillStyle = EN_RED; g.fillRect(-26, 28, 52, 2);
}

function buildEyrieSprites() {
  SPR.shelter = new PSprite(56, 64, g => drawShelter(g));
}

// ---------------------------------------------------------------------------
// Sabres on the runway: they sit until you're close, then roll. Kill one
// rolling and it never flies; let it go and it comes back round at you.
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  scramble: { spr: null, hp: 30, r: 15, score: 900, credits: 160, size: 28, sh: 0, update: updateScramble, draw: drawScramble },
  shelter: { spr: 'shelter', hp: 140, rect: [24, 28], score: 1500, credits: 240, size: 46, sh: 6, onKill: shelterDown },
});

function updateScramble(o, dt) {
  const G = Game;
  o.rot = 0; o.v = o.v || 0;
  if (!o.rolling) {
    if (o.sy > (o.go || 100) && G.state === 'play') {
      o.rolling = true;
      if (!G.flags.scrambleTip) { G.flags.scrambleTip = true; G.say('tinker', "Sabres rolling! Hit them before they get their wheels up!", 'tip'); }
    }
    return true;
  }
  o.v += 140 * dt;
  o.d += o.v * dt;
  o.sy = groundY(o.d);
  o.lift = clamp((o.v - 150) / 110, 0, 1);
  if (chance(dt * 30)) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx + rand(-6, 6), y: o.sy + 26, vy: 30, size: 4, grow: 14, life: 0.5, alpha: 0.3, layer: 'low' });
  if (o.sy < -40) {
    // airborne and away: it'll be back
    o.dead = true; o.gone = true;
    const x = clamp(o.x + rand(-60, 60), 80, W - 80);
    // most come back round for a pass (the rest go to guard the shelters)
    if (chance(0.6)) G.later(1.4, () => { if (G.state === 'play') spawnSabre(x, { missile: false }); });
  }
  return true;
}
function drawScramble(ctx, o) {
  const lift = o.lift || 0, s = 1 + lift * 0.22, off = 3 + lift * 16;
  drawSpr(ctx, SPR.sabre, o.sx + off, o.sy + off * 1.2, 0, s * 0.95, 0.34, 1, 'shadow');
  if (o.rolling) {
    ctx.globalCompositeOperation = 'lighter';
    const f = rand(0.8, 1.2);
    ctx.drawImage(SPR.glowO.img, o.sx - 9 * f, o.sy + 22 * s - 9 * f, 18 * f, 18 * f);
    ctx.globalCompositeOperation = 'source-over';
  }
  drawSpr(ctx, SPR.sabre, o.sx, o.sy, 0, s);
  if (o.flash > 0) drawSpr(ctx, SPR.sabre, o.sx, o.sy, 0, s, 0.6, 1, 'white');
}

function shelterDown(o) {
  // the jet inside goes up too
  Game.later(0.2, () => explosion(o.sx, o.sy + 10, 30, { ground: true }));
  Terrain.decal(o.x, o.d, 30, decalRubble(22, 26));
}

// ---------------------------------------------------------------------------
function placeEyrie(m, seed) {
  const R = makeRng(seed ^ 0x3e7e1e15);
  const { add, reserve, digIn, finish } = groundPlacer(m);
  const guns = list => list.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-12, 12), opts || {}));

  // --- up the valley
  guns([
    ['aa', 120, 1960], ['aa', 470, 2050], ['sam', 90, 2150], ['radar', 180, 2200], ['flak', 450, 2250],
    ['aa', 430, 2300], ['sam', 520, 2450], ['flak', 70, 2500],
  ]);

  // --- the Eyrie: Sabres on the runway, parked jets and hangars either side
  [2900, 3200, 3550, 3850, 4200, 4500, 4850, 5150, 5450].forEach((d, i) => {
    add('scramble', 300 + (i % 2 ? 14 : -14), d, { tag: 'scramble', go: R.range(120, 230) });
  });
  for (let d = EY.RW0 + 120; d < EY.RW1 - 100; d += 300) {
    add('hangar', 130, d, { tag: 'field' }); reserve(130, d, 40);
    add('jet', 196, d + 60, { tag: 'field', rot: Math.PI * 0.5 }); add('jet', 196, d + 110, { tag: 'field', rot: Math.PI * 0.5 });
    reserve(196, d + 85, 40);
  }
  for (const d of EY_FUEL) {
    for (const [dx, dd] of [[-16, 0], [16, 0], [0, 26]]) { add('fuel', 424 + dx, d + dd, { tag: 'field' }); reserve(424 + dx, d + dd, 16); }
  }
  add('tower', 440, EY.RW0 + 760, { tag: 'field' }); reserve(440, EY.RW0 + 760, 20);
  add('radar', 440, EY.RW0 + 1650, { tag: 'field' }); reserve(440, EY.RW0 + 1650, 20);
  guns([
    ['flak', 560, 2900], ['aa', 30, 3300], ['ripsaw', 560, 3700], ['sam', 30, 4100], ['flak', 560, 4400],
    ['aa', 30, 4800], ['ripsaw', 560, 5100], ['sam', 520, 5400],
  ]);

  // --- the shelters dug into the mountainside
  for (const [x, d] of EY_SHELTERS) {
    add('shelter', x, d, { tag: 'shelters' }); reserve(x, d, 34);
  }
  guns([
    ['flak', 560, 7080], ['sam', 30, 7150], ['ripsaw', 560, 7250], ['aa', 30, 7400],
    ['flak', 560, 7550], ['ripsaw', 30, 7850], ['sam', 560, 8050], ['aa', 40, 8250],
  ]);
  return finish();
}

// ---------------------------------------------------------------------------
function eyrieScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const pass = (d, side, back = false) => S.push({ d, fn: () => aceFlyby(side, { back }) });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, the Eyrie is at the head of this valley: Gyrfalcon's home field. His whole squadron is on the ground this morning. Catch them there.");
  brief(250, 'tinker', "Their Sabres scramble straight up the runway, Lead. Hit them while they're rolling and they never get off the ground.");
  wave(1250, { type: 'cross', left: true, n: 6 });
  wave(1500, { type: 'sabre', xs: [180, 420] });
  wave(1750, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(2000, { type: 'lancer', xs: [160, 300, 440] });
  chat(2150, 'enemy', 'Eyrie tower, raid in the valley! Scramble Falke flight! Somebody wake Captain Dravik!');
  wave(2350, { type: 'vulture', xs: [300] });

  // the field
  chat(3000, 'enemy', 'Tower, Falke Lead. Rolling. Clear the runway.');
  chat(3150, 'tinker', "That's his transponder, Lead. Gyrfalcon's up, and his racks are full this time. I'll mark his passes.");
  pass(3500, 'L');
  wave(3300, { type: 'transport', x: 450, drop: 'ammoMain', escorts: true });
  wave(3900, { type: 'sabre', xs: [160, 440], missile: true });
  pass(4400, 'BR', true);
  wave(4650, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4950, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  pass(5250, 'R');
  wave(5450, { type: 'uturn', left: false, n: 6 });

  brief(5700, 'control', "The field's burning, Kestrel. Above it the rest of his squadron is dug into the mountain in hardened shelters. Crack them open.");
  wave(6650, { type: 'sabre', xs: [200, 400] });
  pass(6900, 'BL', true);
  wave(7050, { type: 'vulture', xs: [170, 430] });
  pass(7600, 'L', true);
  wave(7550, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(7800, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(8200, { type: 'sabre', xs: [180, 420] });

  brief(8450, 'tinker', "He's broken off, Lead. He's circling back over his hangar. No more passes. He's coming in to finish it.");
  S.push({ d: EY.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const EYRIE_OBJECTIVES = [
  { id: 'scramble', label: 'Catch the Sabres on the runway', bonus: 350, frac: 0.5 },
  { id: 'field', label: 'Wreck the Eyrie airfield', bonus: 300, frac: 0.6 },
  { id: 'shelters', label: 'Crack the hardened shelters', bonus: 300, frac: 0.6 },
];
const EYRIE_ZONES = [[0, 'Hagen valley'], [EY.FIELD0 - 200, 'The Eyrie airfield'], [EY.SHELT0 - 200, 'The shelters'], [EY.BOSS - 200, "Gyrfalcon's hangar"]];

// ---------------------------------------------------------------------------
// The duel, fully armed
// ---------------------------------------------------------------------------
const EY_LINES = { 2: "Kestrel. You came to my home. Bold.", 5: "My mechanics will be weeks cleaning up after you.", 8: "Enough of this. Let's settle it." };

// Gyrfalcon at home, fully armed: a step up from Crucible everywhere. Heavier
// passes (some doubling straight back), flyby hits only take him to 90%,
// about half as much health again to strip in the duel as Crucible had, and
// a faster, heavier duel.
const EY_ACE = { passFloor: 0.9, rate: 0.72, rate3: 0.66, burstN: 6, supply: 9, swoop: [18, 22] };
const EY_ACE_PATTERN = ['burst', 'missiles', 'flak', 'fan', 'burst', 'strafe', 'missiles', 'flak', 'fan', 'burst', 'missiles', 'flak'];
// as many attacks a pass as Crucible's (the double-backs are the step up)
function eyrieShots(k, six) {
  if (six) return [[0.2, 'flak'], [0.34, 'burst'], [0.48, 'flak'], [0.62, 'missiles'], [0.78, 'fan']];
  if (k <= 3) return [[0.16, 'missiles'], [0.28, 'flak'], [0.4, 'burst'], [0.54, 'fan'], [0.7, 'missiles']];
  return [[0.14, 'missiles'], [0.26, 'flak'], [0.36, 'burst'], [0.48, 'fan'], [0.58, 'flak'], [0.7, 'missiles'], [0.8, 'burst']];
}

function eyrieInit(G) {
  aceInit(G);
  wingInit(G);
  const A = G.ace;
  A.hp = A.max = EY.HP;
  A.full = true; A.tracked = true; A.lines = EY_LINES; A.phase = 1; A.onHit = eyrieOnHit;
  A.passFloor = EY_ACE.passFloor; A.rate = EY_ACE.rate; A.burstN = EY_ACE.burstN;
  A.flak2 = true; A.passShots = eyrieShots; A.pattern = EY_ACE_PATTERN;
  G.eyChute = null;
}

function spawnEyrieDuel(G) {
  const A = G.ace;
  if (A.duel) return;
  A.duel = spawnAir('ace', () => [W / 2, -60], {
    ai: eyrieDuelAI, draw: eyrieAceDraw, duel: true, state: 'enter', invuln: true, st: 0, vx: 0, vy: 160, rot: Math.PI, bank: 0,
    tx: W / 2, ty: 180, wpT: 0, atkT: 1.0, atk: 0, dodgeCD: 0.8, evadeCD: 0, flareCD: 0, burst: 0, burstT: 0,
    strafeT: 0, streamT: 0, dustT: 0, trailT: 0, shadowOff: [12, 20], swoopT: 99,
    def: Object.assign({}, AIR_TYPES.ace, { r: 19 }),
  });
}

function eyrieDuelAI(e, dt) {
  const G = Game, A = G.ace;
  if (e.state === 'climb') {
    // burner lit, straight up off the top of the screen
    e.st += dt; e.vy -= 700 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.rot = turnToward(e.rot, 0, 4 * dt); e.bank = Math.sin(e.st * 6) * 0.4;
    aceTrail(e, dt);
    if (e.y < -140) { e.state = 'away'; e.st = 0; e.y = -400; e.vx = e.vy = 0; eyrieSwoop(G, e); }
    return;
  }
  if (e.state === 'away') { e.st += dt; return; }
  aceDuelAI(e, dt);
  if (A.hp / A.max < 0.5) eyrieSmoke(e, dt);
  if (e.state === 'fight' && A.phase >= 3) {
    e.swoopT -= dt;
    if (e.swoopT <= 0 && e.strafeT <= 0 && e.burst <= 0) {
      e.state = 'climb'; e.st = 0; e.invuln = true; e.vy = -80;
      G.say('tinker', "He's climbing out! Watch the marks, he'll dive on you!", 'tip');
    }
  }
}

function eyrieSmoke(e, dt) {
  if (chance(dt * 14)) smokePuff(e.x - dirX(e.rot) * 18 + rand(-4, 4), e.y - dirY(e.rot) * 18, rand(5, 8), { alpha: 0.5 });
}

// a tracked diving pass that doubles straight back from the other side,
// then he drops back in to hover and fight
function eyrieSwoop(G, e) {
  const side = pick(['L', 'R', 'BL', 'BR']);
  const reenter = () => {
    if (G.state !== 'play' || e.dead || e.state !== 'away' || G.ace.down) return;
    if (G.aceWarn || G.air.some(a => a.ai === aceFlybyAI && !a.dead)) { G.later(0.5, reenter); return; }
    Object.assign(e, { state: 'enter', st: 0, x: W / 2, y: -60, vx: 0, vy: 160, rot: Math.PI, swoopT: rand(...EY_ACE.swoop) });
  };
  G.later(0.5, () => {
    if (G.state !== 'play' || e.dead || e.state !== 'away' || G.ace.down) return;
    G.aceWarn = { P: acePath(side), side, t: 0, dur: ACE_WARN, opts: { back: ACE_OPP[side], backOpts: { onExit: () => G.later(0.4, reenter) } } };
    Sfx.warn();
  });
  // in case the second pass never shows (he's shot down mid-dive, say)
  G.later(12, reenter);
}

function eyrieOnHit(e) {
  const G = Game, A = G.ace;
  if (A.down) return;
  if (A.hp <= 0) { eyrieEject(e); return; }
  if (!A.duel) return;
  const f = A.hp / A.max;
  if (A.phase === 1 && f <= 0.66) {
    A.phase = 2;
    G.say('ace', 'Falke Two, Falke Three: on me. We finish him together.', 'talk');
    G.later(1.2, () => G.say('tinker', "Two more Sabres joining him, Lead! Keep your head on a swivel!", 'tip'));
    loopWaves(G, [{ type: 'sabre', xs: [140, 460], missile: true }, { type: 'sabre', xs: [460, 140] }],
      () => rand(11, 13), () => !A.down && G.state === 'play', 2.0);
  }
  if (A.phase === 2 && f <= 0.33) {
    A.phase = 3; A.rate = EY_ACE.rate3;
    A.duel.swoopT = 4;
    G.say('ace', "You're better than they said, Kestrel. So am I.", 'talk');
  }
}

// out of the fight: his Shrike spins in, a chute blossoms over the snow
function eyrieEject(e) {
  const G = Game, A = G.ace;
  A.down = true; A.hp = 0; G.aceWarn = null;
  const d = A.duel;
  for (const q of [e, d]) if (q && !q.dead) { q.invuln = true; q.ai = eyrieCrashAI; q.ct = 0; q.vy = Math.max(q.vy || 0, 20); }
  if (d && d.state === 'away') d.dead = true;
  G.eBullets.length = 0;
  // pinned to the ground: once it's open it hangs over one spot and scrolls away below you
  G.eyChute = { x: clamp(e.x, 60, W - 60), y: clamp(e.y, 150, H - 200), vx: (e.vx || 0) * 0.3, vy: -30, t: 0, ground: true, fall: 0 };
  // his wingmen break off
  for (const a of G.air) if (a !== e && a !== d && !a.dead) a.ai = eyrieFleeAI;
  G.reward(e.x, e.y, 6000, 800);
  G.shake(12);
  G.say('enemy', 'Gyrfalcon is hit! He is out... a chute, I see a chute!', 'brief');
  G.later(1.6, () => G.say('tinker', "He punched out, Lead! Good chute. Hope he likes the snow...", 'brief'));
  const done = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) G.later(0.3, done); else G.onBossKilled();
  };
  G.later(3.2, done);
}

function eyrieCrashAI(e, dt) {
  e.ct += dt;
  e.vx *= Math.exp(-0.8 * dt); e.vy += 160 * dt;
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.rot += 3.4 * dt; e.bank = Math.sin(e.ct * 8) * 0.9;
  if (chance(dt * 40)) smokePuff(e.x + rand(-5, 5), e.y + rand(-5, 5), rand(6, 10), { alpha: 0.6 });
  if (chance(dt * 20)) FX.add({ kind: 'glow', spr: SPR.glowO, x: e.x, y: e.y, size: rand(10, 16), life: 0.25, alpha: 0.9, layer: 'high' });
  if (e.ct > 1.7 || e.y > H + 30) {
    explosion(e.x, e.y, 60, { ground: true });
    if (e.y > 0 && e.y < H) Terrain.decal(e.x, worldD(e.y), 26, decalCrater(18));
    e.dead = true;
  }
}

function eyrieFleeAI(e, dt) {
  e.vy = Math.min((e.vy || 0) - 500 * dt, -150);
  e.y += e.vy * dt;
  e.rot = turnToward(e.rot, 0, 4 * dt);
  if (e.y < -80) e.dead = true;
}

function eyrieAceDraw(ctx, e) {
  const st = e.state;
  if (st === 'away') return;
  if (st === 'climb' || e.ai === eyrieCrashAI) { e.state = 'retreat'; aceDraw(ctx, e); e.state = st; }
  else aceDraw(ctx, e);
}

function drawEyrieChute(ctx, G) { if (G.eyChute) drawPilotChute(ctx, G.eyChute); }
// a pilot under a parachute (shared: Iron Tide uses it for Tinker).
// ground: vy is movement over the ground, so it scrolls with the terrain.
function tickPilotChute(c, dt) {
  c.t += dt;
  if (c.t > 0.5) {
    c.vy = lerp(c.vy, c.fall ?? 26, 1 - Math.exp(-2 * dt));
    c.vx = c.wind !== undefined ? lerp(c.vx, c.wind, 1 - Math.exp(-1.2 * dt)) : c.vx * Math.exp(-1.5 * dt);
  }
  c.x += c.vx * dt;
  if (c.ground) {
    if (c.d === undefined) c.d = worldD(c.y);
    c.d -= c.vy * dt; c.y = groundY(c.d);
  } else c.y += c.vy * dt;
  return c.y < H + 40 && c.y > -60 && c.x > -40 && c.x < W + 40;
}
function drawPilotChute(ctx, c) {
  const open = clamp((c.t - 0.5) / 0.5, 0, 1), sway = Math.sin(c.t * 2.2) * 0.25 * open, x = c.x + Math.sin(sway) * 26 * open, y = c.y - 26 * open;
  if (open > 0) {
    // the lines run up under the canopy's near edge
    ctx.strokeStyle = 'rgba(40,40,36,0.8)'; ctx.lineWidth = 1; ctx.beginPath();
    for (const k of [-0.8, -0.3, 0.3, 0.8]) { ctx.moveTo(x + 20 * k * open, y + 12 * open); ctx.lineTo(c.x, c.y); }
    ctx.stroke();
    drawSpr(ctx, SPR.pilotChute, x, y, sway, open);
  }
  ctx.fillStyle = '#1b1d1a'; ctx.fillRect(c.x - 3, c.y - 4, 6, 9);
  ctx.fillStyle = '#525e36'; ctx.fillRect(c.x - 2, c.y - 1, 4, 4); ctx.fillStyle = '#d3cbb4'; ctx.fillRect(c.x - 1, c.y - 4, 2, 2);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function eyrieUpdate(G, dt) {
  const w = G.aceWarn;
  if (w) {
    w.t += dt;
    if (w.t >= w.dur) {
      G.aceWarn = null;
      const swooping = G.ace.duel && G.ace.duel.state === 'away';
      if (G.state === 'play' && (!G.flags.bossAt || swooping) && !G.ace.down) launchAce(w.P, false, w.opts);
    }
  }
  if (G.eyChute && !tickPilotChute(G.eyChute, dt)) G.eyChute = null;
}

function eyrieDrawAir(ctx, G) { drawEyrieChute(ctx, G); }

function eyrieStartBoss(G) {
  const A = G.ace;
  G.targetScroll = BOSS_SCROLL;
  G.aceWarn = null;
  A.passFloor = 0;
  G.showBanner('WARNING', 'Gyrfalcon, fully armed', 3, PC.redHi);
  G.say('ace', "You've burned my home, Kestrel. This time my racks are full, and nobody is calling me back.", 'brief');
  G.say('tinker', "He's gone VTOL again, Lead, and he's not leaving early this time! Keep moving!", 'brief');
  const wait = () => {
    if (G.state !== 'play') return;
    const r = G.radio.cur;
    if ((r && r.who === 'tinker') || !G.briefActive()) spawnEyrieDuel(G); else G.later(0.2, wait);
  };
  G.later(1.0, wait);
  // supplies while it lasts: it's a long fight, so a repair every other drop
  loopWaves(G, [{ type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'transport', x: 440, drop: 'ammoSpecial' }],
    () => EY_ACE.supply, () => !A.down && G.state === 'play', 10);
}

function eyrieBar(G) {
  const A = G.ace, e = A && A.duel;
  if (!e || A.down) return null;
  return ['GYRFALCON', A.hp / A.max, A.phase === 1 ? 'FULLY ARMED' : A.phase === 2 ? 'FALKE FLIGHT' : 'DIVING'];
}

function eyrieJumped(G, d) { G.aceWarn = null; if (d > 3500) aceTheme(G); }
