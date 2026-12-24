'use strict';
// ---------------------------------------------------------------------------
// Operation Last Light (Act V, mission 34). Night over Hohenwacht. The
// Lichtgurtel, the light belt, rings the capital: searchlights, flak towers,
// night fighters. Hammer flight can't reach the city through it, so Kestrel,
// three now, goes in at night to put out the lights.
//
// New: the Lodestar master light (a radar-laid lamp that drags every lamp
// near it onto you), and Squall rocket-flak launchers.
// Juno flies angry. Halfway in she chases a master light and gets coned:
// shoot out the lamps holding her. In the quiet after, Tinker talks her down.
//
// Boss: the Nachtwache, the great flak tower on the southern approach, and
// its L-tower. In the dark its guns fire where they last saw you; lit, they
// lead you and call box barrages. Its lamps sweep for you; the L-tower's
// radar keeps them honest. Below half it opens its roof: star shells that
// light the whole sky, and rocket ripples.
// ---------------------------------------------------------------------------

const LL = {
  OUTER: 1300, LULL1: 5600, MID: 6700, CONE: 8900, TALK: 10900, INNER: 13000, BOSS: 19400,
  CONE_X: 120, CONE_D: 8900 + 660, CONE_T: 10, JUNO_FLOOR: 30,
};
LL.GEN_END = LL.BOSS + 1700;

// the Nachtwache: hp, and where it stands (world x, d)
const NCH = {
  HULL: 5000, GUN: 560, LAMP: 200, LT: 1700, MLAMP: 220,
  GX: 238, GD: LL.BOSS + 650, LX: 478, LD: LL.BOSS + 712,
  GUN_DARK: [3.3, 4.1], GUN_LIT: 0.5, BOX_CD: 3.8, BOX_HOLD: 1.1, RADAR: 1.6,
  LIGHT: [2.2, 2.7], STAR_EVERY: 7.5, STAR_R: 120, RKT_EVERY: 5, LOOP: 12,
};

// the suburbs, then the city proper past the river; the streets, and what stands on them
const LL_STREETS = [[560, 980, 1400, 1810, 2220, 2630, 3040, 3450, 3860, 4270, 4520, 4790, 5200, 5400],
  [7150, 7500, 7910, 8230, 8640, 9060, 9450, 9730, 10130, 10540, 10950, 11400, 11810, 12220, 12630, 13040, 13450, 13860, 14280, 14700, 15120, 15540, 15900, 16210, 16620, 17040, 17460, 17880, 18300, 18720, 19060]];
const LL_PLACES = [
  [[-1, 1400, 1810, 'church0'], [1, 2220, 2630, 'park'], [1, 3860, 4270, 'tower'], [0, 4520, 4790, 'yard']],
  [[0, 7910, 8230, 'yard'], [-1, 8230, 8640, 'tower'], [1, 8640, 9060, 'market'], [-1, 9450, 9730, 'tower'], [-1, 10130, 10540, 'park', 1], [1, 10540, 10745, 'tower'], [1, 11810, 12220, 'church0'], [-1, 12630, 13040, 'park', 1],
    [1, 13860, 14280, 'museum'], [-1, 14280, 14700, 'townhall'], [1, 15120, 15540, 'tower'], [0, 15900, 16210, 'yard'], [-1, 16620, 17040, 'opera'], [1, 17040, 17460, 'park', 1], [-1, 17460, 17880, 'tower'], [1, 18300, 18720, 'ministry', 1], [-1, 18300, 18720, 'ministry', 0]],
];
const LL_TOWERS = [[470, 4050], [130, 8450], [470, 10640], [480, 15330], [120, 17670]];
// the three belts: lamps, the radar-laid masters, and the guns among them
const LL_LIGHTS = { tag: 'lights' };
const LL_BELTS = [
  ...[[90, 2400], [510, 2450], [300, 2900], [80, 3400], [520, 3700], [200, 4300], [460, 4700], [90, 5300], [520, 5700], [300, 6050], [520, 7700], [100, 7950], [320, 8350], [500, 8800], [300, 9900], [520, 10300], [90, 10650],
    [80, 14500], [520, 14700], [300, 15100], [90, 15600], [510, 15900], [230, 16400], [470, 16850], [80, 17300], [380, 17700], [520, 18100], [180, 18500], [460, 18900], [300, 19000]].map(([x, d]) => ['slight', x, d, LL_LIGHTS]),
  ...[[470, 3150], [130, 5000], [330, 10100], [300, 14900], [120, 16500], [470, 17800]].map(([x, d]) => ['llmaster', x, d, LL_LIGHTS]),
  // the outer belt
  ['aa', 180, 2350], ['flak', 420, 2550], ['aa', 520, 2800], ['ripsaw', 60, 3000], ['flak', 300, 3300], ['aa', 420, 3600], ['sam', 140, 3900], ['flak', 520, 4200], ['ripsaw', 300, 4500], ['aa', 60, 4800],
  ['flak', 400, 5100], ['aa', 220, 5500], ['sam', 480, 5900], ['flak', 120, 6100],
  // the middle belt
  ['flak', 300, 7600], ['aa', 460, 7900], ['ripsaw', 200, 8200], ['flak', 520, 8500], ['aa', 60, 8700], ['sam', 380, 9100], ['flak', 520, 9400], ['aa', 260, 9800], ['ripsaw', 440, 10000], ['flak', 180, 10400], ['aa', 520, 10800],
  ['llsquall', 200, 7800], ['llsquall', 420, 9300], ['llsquall', 300, 10550], ['flak', 260, LL.CONE_D + 120], ['aa', 40, LL.CONE_D - 160],
  // the inner belt
  ['flak', 200, 14150], ['aa', 420, 14300], ['ripsaw', 520, 14700], ['sam', 100, 14900], ['flak', 400, 15100], ['aa', 60, 15500], ['flak', 300, 15800], ['ripsaw', 140, 16200], ['aa', 520, 16300], ['sam', 380, 16700],
  ['flak', 60, 17100], ['aa', 260, 17300], ['ripsaw', 440, 17600], ['flak', 140, 17900], ['aa', 360, 18200], ['sam', 60, 18500], ['flak', 520, 18800], ['aa', 200, 19000],
  ['llsquall', 420, 14900], ['llsquall', 160, 16200], ['llsquall', 460, 17300], ['llsquall', 260, 18300], ['llsquall', 100, 19000],
];
const llInTown = d => LL_STREETS.some(q => d > q[0] + 16 && d < q[q.length - 1] - 16);
// the burned district round the second lull
const llBurnt = d => smooth(11300, 11700, d) * (1 - smooth(13650, 13950, d));
const LL_PARK = LL.BOSS - 330;      // the towers stand in the old royal park

function generateLastLight(seed) {
  const ph = makeRng(seed ^ 0x1a571167)() * TAU, BO = LL.BOSS;
  // the avenue in, bending between the two towers at the end of it
  const roadX = d => lerp(300 + 26 * Math.sin(d * 0.0019 + ph) + 7 * Math.sin(d * 0.0053 + 1.3), 392, smooth(BO - 500, BO + 240, d));
  const { m, R, T } = northLand(seed, {
    salt: 0x1a571167, stops: NORTH_STOPS, end: LL.GEN_END, shade: shadeLastLight, paint: paintLastLight, cover: () => 0,
    road: { fn: roadX, from: -200, to: LL.GEN_END }, lakes: [{ x: 126, d: 6400, rx: 96, ry: 120, isl: [{ x: 120, d: 6420, rx: 22, ry: 26 }] }], ragged: 12,
    wood: d => (d < 520 ? 0.4 : d > 5410 && d < 6860 ? 0.62 : 0),
  }), { prop, patch, link } = T, A = d => Math.atan2(m.roadDX(d), 1), RV = 7000;

  // ---- fields and a farm short of the first streets ----
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: roadX, s, d0: -60, d1: 540, u0: 19, n: 3 }));
  landFarm(m, R, T, m.grids[1], m.grids[1].cols[0].ps[1] || m.grids[1].cols[0].ps[0], A);

  // ---- the river through its embankments, and the bridge ----
  m.brooks.push({ at: x => RV + 10 * Math.sin(x * 0.008 + m.p1), hw: 54, open: 0 });
  { const bd = m.brooks[0].at(roadX(RV)); prop('grandbridge', 142, 0, roadX(bd), bd, 40); m.roadGap = (x, d) => Math.abs(d - bd) < 62 && Math.abs(x - roadX(d)) < 15; }
  for (const [k, v, x, o] of [['barge', 1, 84, -34], ['barge', 3, 170, 34], ['barge', 2, 470, -35], ['barge', 5, 556, 32]]) prop(k, v, Math.PI / 2, x, m.brooks[0].at(x) + o);
  link('setts', 13, -44, RV - 82, 644, RV - 82);

  // ---- the city, south to north; the middle of it burnt out last winter ----
  const inQ = i => LL_BELTS.filter(g => g[2] > LL_STREETS[i][0] + 16 && g[2] < LL_STREETS[i][LL_STREETS[i].length - 1] - 16), towers = i => LL_TOWERS.filter(([, d]) => (d < 6000) === (i === 0)).map(([x, d]) => [x, d, 56]);
  m.keep(LL.CONE_X, LL.CONE_D - 14, 62);
  cityQuarter(m, R, T, {
    streets: LL_STREETS[0], places: LL_PLACES[0], guns: inQ(0), solid: towers(0), hit: d => 0.05 + 0.12 * smooth(3000, 5000, d), leaf: ['leaf', 'leafB', 'leafC', 'leaf'],
    fill: (B, R2) => (B.d0 < 1700 ? (R2.chance(0.2) ? 'terraces' : 'villas') : B.d0 < 3400 ? R2.pick(['slabs', 'slabs', 'terraces', 'villas']) : R2.pick(['works', 'slabs', 'terraces', 'court', 'works'])),
  });
  cityQuarter(m, R, T, {
    streets: LL_STREETS[1], places: LL_PLACES[1], guns: inQ(1), solid: towers(1), hit: d => 0.1 + 0.74 * llBurnt(d), leaf: ['leaf', 'leafB', 'leafC', 'dryleaf'],
    fill: (B, R2) => (B.d0 < 8000 ? R2.pick(['works', 'dock', 'court']) : (B.x0 < 60 || B.x1 > 540) && (B.d0 < 11300 || B.d0 > 13800) && R2.chance(B.d0 > 13800 ? 0.12 : 0.3) ? R2.pick(['slabs', 'works', 'terraces']) : 'court'),
  });
  cityAvenue(m, R, T, 1740, 5380, { leaf: ['leafB', 'leafC'], stump: 0.05 }); cityAvenue(m, R, T, 7170, 11380, { leaf: ['leafB', 'leafC'], stump: 0.08 });
  cityAvenue(m, R, T, 11400, 13850, { leaf: ['bare', 'bare', 'leafC'], stump: 0.6 }); cityAvenue(m, R, T, 13860, 19040, { leaf: ['leafB', 'leafC'], stump: 0.1 });
  const W2 = [['car', 1], ['lorry', 2], ['tram', 2], ['car', 4], ['tram', 0], ['hedgehog', 0], ['roadblock', 0]]; cityWrecks(m, R, T, 58, W2);
  for (let i = 0; i < 34; i++) { const x = R.range(20, W - 20), d = R.range(11600, 13700); if (m.open(x, d, 9)) prop('rubble', R.int(0, 9), R() * 3, x, d, 8); }

  // ---- the city wood and its boating lake, allotments down to the river ----
  { const L = m.lakes[0], x = m.shoreX(6330, roadX(6330) - 30, -1) + 8; prop('boathouse', 0, 0, x + 14, 6312, 20); prop('pier', 40, Math.PI / 2, x - 26, 6352); link('dirt', 9, x + 16, 6300, roadX(6240), 6240); }
  link('dirt', 9, roadX(5620), 5620, 30, 5880); link('dirt', 9, 30, 5880, roadX(6130), 6130); link('dirt', 9, roadX(5700), 5700, 566, 5960); link('dirt', 9, 566, 5960, roadX(6240), 6240);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) { const x = roadX(6400) + 46 + k * 50, d = 6420 + row * 96; if (x > 590) continue; patch(R.pick(['veg', 'veg', 'lawn', 'veg']), x - 21, x + 21, d - 38, d + 38, { c: 3, n: 2, seed: k }); T.solid(x, d, 24); T.solid(x, d - 26, 20); if (R.chance(0.8)) prop('shedbox', R.int(0, 3), 0, x + R.range(-10, 10), d + 26); for (let q = d - 36; q < d + 38; q += 9) prop('bush', R.int(0, 5), 0, x + 25, q); }

  // ---- the royal park round the towers: walks and beds, dug up for slit trenches, camps and guns ----
  const G = [NCH.GX, NCH.GD], L2 = [NCH.LX, NCH.LD];
  patch('concrete', G[0] - 112, G[0] + 112, G[1] - 116, G[1] + 112, { c: 14, n: 3, seed: 3 }); patch('concrete', L2[0] - 58, L2[0] + 62, L2[1] - 66, L2[1] + 60, { c: 10, n: 3, seed: 5 }); T.solid(...G, 128); T.solid(...L2, 74);
  const C = [196, BO + 300]; link('gravel', 14, C[0], C[1], ...[G[0], G[1] - 100]); link('gravel', 14, C[0], C[1], roadX(C[1]), C[1]); link('gravel', 12, C[0], C[1], 30, BO + 40); link('gravel', 12, C[0], C[1], 20, BO + 560); link('gravel', 12, roadX(BO + 330), BO + 330, 566, BO + 120); link('road', 15, roadX(L2[1] - 20), L2[1] - 20, L2[0] - 40, L2[1] - 20); link('road', 15, roadX(G[1] - 20), G[1] - 20, G[0] + 90, G[1] - 20);
  patch('gravel', C[0] - 34, C[0] + 34, C[1] - 34, C[1] + 34, { c: 32, n: 2 }); prop('fountain', 0, 0, ...C, 24);
  for (const [x, d, w, l] of [[84, BO + 210, 34, 30], [120, BO + 400, 34, 26], [286, BO + 200, 26, 34], [500, BO + 40, 40, 30], [470, BO + 440, 34, 40], [70, BO - 130, 34, 40], [200, BO - 160, 40, 34], [480, BO - 180, 44, 34]]) { patch(R.pick(['veg', 'veg', 'lawn', 'earth']), x - w, x + w, d - l, d + l, { c: 5, n: 3, seed: w & 3 }); T.solid(x, d, Math.min(w, l)); for (let q = -w + 5; q < w; q += 10) for (const e of [-1, 1]) prop('bush', R.int(0, 5), 0, x + q, d + e * (l + 3)); }
  m.trenches = trenchGaps([[[20, BO + 474], [54, BO + 494], [88, BO + 476], [118, BO + 496]], [[300, BO + 446], [330, BO + 466], [358, BO + 448]], [[424, BO + 560], [458, BO + 580], [494, BO + 562], [530, BO + 582], [570, BO + 564]]].map(pts => ({ d: pts[0][1], pts, w: 3.4 })), (x, d) => m.onRoad(x, d, 8) || T.onLink(x, d, 6));
  for (const [k, v, x, d, r] of [['bunkhut', 0, 548, BO + 330, 26], ['bunkhut', 1, 548, BO + 400, 26], ['tent', 0, 40, BO + 330, 14], ['tent', 1, 40, BO + 366, 14], ['crates', 3, 330, BO + 560, 12], ['lorry', 1, 352, BO + 600, 10], ['crates', 5, 116, BO + 566, 12], ['lorry', 2, 420, BO + 640, 10], ['magazine', 0, 548, BO + 800, 26], ['radiomast', 0, 420, BO + 800, 14]]) prop(k, v, 0, x, d, r);
  for (let i = 0; i < 26; i++) { const x = R.range(20, W - 20), d = R.range(LL_PARK + 20, BO + 900), r = R.range(6, 14); if (m.open(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2)) m.craters.push({ x, d, r, wet: R.chance(0.3) }); }
  for (let i = 0; i < 260; i++) { const x = R.range(4, W - 4), d = R.range(LL_PARK + 10, LL.GEN_END), r = R.range(7, 11), e = Math.min(x, W - x); if (R() < smooth(110, 20, e) * 0.9 + (d > BO + 900 ? 0.5 : 0.05) && m.open(x, d, r) && !m.craters.some(k => dist2(k.x, k.d, x, d) < (k.r + r) ** 2)) { if (R.chance(0.2)) prop('stump', R.int(0, 11), 0, x, d); else m.props.push({ k: 'oak', r, v: R.int(0, 3), m: R.pick(['leaf', 'leafB', 'leafC']), x, d }); T.solid(x, d, r - 3); } }

  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2));
  northPoles(m, T, -100, 520, 1);
  northWoods(m, R, T, -20, 6900, { white: 0, mix: 0.75, mats: ['leaf', 'leafB', 'leafC'], rocks: null });
  const was = m.reserve; m.reserve = (x, d, r) => d > LL_PARK || (was && was(x, d, r));
  return northDone(m, T, { road: (x, d) => (d > 560 ? 1e4 : roadX(d)) });
}

function* shadeLastLight(c) {
  const { m } = c, B = m.brooks[0];
  yield* northShade(c, {
    green: true,
    first(P, o, x, d, n, gr, wet) { const v = d - B.at(x), q = Math.abs(v) - B.hw; return (q < 20 && embankment(P, o, q, v > 0, x, d, v, n, gr)) || (wet > -40 && P.lake(o, wet, x, d, n, gr)); },
    ground(P, o, x, d, n, gr, z) {
      if (cityGround(P, m, o, x, d, n, gr)) return;
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, y = z * 0.8; P.set(o, w > 0.52 ? [120 + y, 124 + y, 74 + y] : [98 + y, 110 + y, 60 + y]);
      if (d > LL_PARK) { const u = Math.abs(x - m.roadX(d)); if (u < 24) P.set(o, [128 + z, 122 + z, 106 + z]); else if (w < 0.4) P.tint(o, 112 + z, 98 + z, 72 + z, 0.85 * smooth(0.4, 0.33, w)); }
    },
    after(c2, P) { landTrenches(c2, P); },
  });
}
function paintLastLight(g, c) {
  const { m, d0, d1 } = c;
  tramLines(g, c, 2220, 5400); tramLines(g, c, 7160, 19050);
  roadDashes(g, c, m.roadX, -100, 2200); roadDashes(g, c, m.roadX, 5420, 6900); roadDashes(g, c, m.roadX, LL_PARK + 10, LL.GEN_END - 20);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// ---------------------------------------------------------------------------
// Lodestar master light: radar-laid, a longer, wider blue-white beam that
// finds you quickly and won't let go; while it holds you, every lamp near it
// swings onto you as well.
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  llmaster: { spr: 'llMaster', hp: 60, r: 14, score: 900, credits: 140, size: 30, sh: 3, lamp: true, update: updateLodestar },
  // a plain lamp that can be told to hold something else (Juno)
  lljlamp: { spr: 'searchlight', hp: 26, r: 10, score: 300, credits: 40, size: 16, sh: 2, lamp: true, update: updateJunoLamp },
  // Squall rocket flak: a ripple of rockets fanned at you
  llsquall: { spr: 'llSquall', turret: 'llSquallRack', hp: 110, r: 16, score: 1100, credits: 170, size: 30, sh: 3, wreck: 22, update: updateSquall },
});

function lampInCone(o, x, y) {
  const len = o.len || SLIGHT_LEN, half = o.half || SLIGHT_HALF;
  return Math.hypot(x - o.sx, y - o.sy) < len * 0.95 && Math.abs(angleDiff(o.beam, headingOf(x - o.sx, y - o.sy))) < half;
}

function updateLodestar(o, dt) {
  const G = Game, p = G.player;
  if (o.beam === undefined) {
    o.beam = Math.PI + rand(-0.7, 0.7); o.sweep = chance(0.5) ? 1 : -1; o.lock = false; o.lockT = 0;
    o.len = 420; o.half = 0.21; o.col = '120,170,235'; o.colLock = '170,210,255'; o.glare = 30;
  }
  o.dishRot = (o.dishRot || 0) + dt * 2.2;
  const on = o.sy > -40 && o.sy < H - 60;
  const inCone = p.alive && on && lampInCone(o, p.x, p.y);
  if (o.lock) {
    o.beam = turnToward(o.beam, headingOf(p.x - o.sx, p.y - o.sy), 1.25 * dt);
    if (!inCone) { o.lockT -= dt; if (o.lockT <= 0) o.lock = false; } else o.lockT = 0.8;
  } else {
    o.beam += o.sweep * 0.85 * dt;
    const off = angleDiff(Math.PI, o.beam);
    if (Math.abs(off) > 1.2) { o.sweep = off > 0 ? 1 : -1; o.beam = Math.PI - Math.sign(off) * 1.2; }
    if (inCone) {
      o.lock = true; o.lockT = 0.8;
      if (!G.flags.llMasterTip && G.state === 'play') {
        G.flags.llMasterTip = true;
        G.showNotice('MASTER LIGHT', 'The blue lamp drags the others onto you: shoot it out', PC.blueHi);
        Sfx.lockOn();
      }
    }
  }
  if (o.lock && on && p.alive) {
    G.lit = Math.max(G.lit, 0.2);
    // every lamp near it swings onto you
    for (const q of G.ground) {
      if (q.kind !== 'slight' || q.dead || !q.active || q.beam === undefined || Math.hypot(q.sx - o.sx, q.sy - o.sy) > 360) continue;
      q.beam = turnToward(q.beam, headingOf(p.x - q.sx, p.y - q.sy), 1.1 * dt);
      if (lampInCone(q, p.x, p.y)) { q.lock = true; q.lockT = 0.5; }
    }
  }
  o.rot = 0;
  return false;
}

// a cone lamp: a searchlight, until the cone on Juno, when it holds her
function updateJunoLamp(o, dt) {
  const G = Game, C = G.llCone;
  if (C && C.on && o.cone) {
    const f = C.f;
    if (o.beam === undefined) { o.beam = Math.PI; o.lock = false; }
    o.beam = turnToward(o.beam, headingOf(f.x - o.sx, f.y - o.sy), 2.4 * dt);
    o.lock = Math.abs(angleDiff(o.beam, headingOf(f.x - o.sx, f.y - o.sy))) < 0.2;
    o.rot = o.beam;
    return false;
  }
  return updateSearchlight(o, dt);
}

function updateSquall(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.trot === undefined) o.trot = Math.PI;
  const aim = headingOf(p.x - o.sx, p.y - o.sy);
  o.trot = turnToward(o.trot, aim, 1.6 * dt);
  if (o.sy < 30 || o.sy > H - 150 || G.state !== 'play' || !p.alive || o.sy > p.y - 60) return false;
  o.cd = (o.cd === undefined ? rand(1, 2) : o.cd) - dt * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.cd <= 0) {
    o.cd = rand(4.6, 5.4) / G.diff; o.muzzle = 0.2;
    llRipple(o.sx, o.sy, o.trot, 6, 0.5, 250, 0.08);
    if (!G.flags.llSquallTip) { G.flags.llSquallTip = true; G.say('tinker', "Rocket flak! They ripple a fan at you. Get out to the side of it!", 'tip'); }
  }
  return false;
}

// a ripple of rockets fanned across `spread`, one every `gap` seconds
function llRipple(x, y, ang, n, spread, speed, gap, dmg = 6) {
  const G = Game;
  for (let i = 0; i < n; i++) {
    const a = ang - spread / 2 + spread * (i / Math.max(1, n - 1));
    const fire = () => {
      if (G.state !== 'play') return;
      eShot(x + dirX(a) * 10, y + dirY(a) * 10, a, speed, SPR.llRocket, dmg, 4.5);
      G.eBullets[G.eBullets.length - 1].llr = true;
      Sfx.missile();
    };
    i ? G.later(i * gap, fire) : fire();
  }
}

// ---------------------------------------------------------------------------
// The map's ground: three belts of lights and guns
// ---------------------------------------------------------------------------
function placeLastLight(m, seed) {
  const R = makeRng(seed ^ 0x2b11a7);
  const { add, reserve, digIn, finish } = groundPlacer(m);
  for (const [x, d] of LL_TOWERS) { add('flakturm', x, d, { tag: 'towers' }); reserve(x, d, 52); }
  // the cone: the master light Juno goes for, and the lamps that catch her
  add('llmaster', LL.CONE_X, LL.CONE_D + 40, { tag: 'lights' }); reserve(LL.CONE_X, LL.CONE_D + 40, 20);
  for (const [dx, dd] of [[-50, -20], [56, -30], [-20, -70], [44, 26]]) {
    add('lljlamp', LL.CONE_X + dx, LL.CONE_D + dd, { tag: 'lights', cone: true }); reserve(LL.CONE_X + dx, LL.CONE_D + dd, 14);
  }
  // the three belts (the lulls, d 6400 to 7400 and 11700 to 13700, are clear)
  for (const [k, x, d, o] of m.guns) { add(k, x, d, Object.assign({}, o)); reserve(x, d, 18); }
  for (const [k, x, d, o] of LL_BELTS) if (!llInTown(d)) digIn(k, x, d + R.range(-12, 12), Object.assign({}, o));
  // super-heavies: the belts' armour drawn up across the approach, a pair past the river
  armorLine(digIn, R, 4655, 5, { warded: [1, 3] });
  placeMammoth(digIn, 230, 8050, true); placeMammoth(digIn, 390, 8100);
  armorLine(digIn, R, 16055, 4, { warded: [0, 3] });
  return finish();
}

// ---------------------------------------------------------------------------
// Juno: one flight entry left (Pip is gone). She breaks off twice: once
// after an Owl, once after the cone's master light, where the lamps catch her.
// ---------------------------------------------------------------------------
function llJuno(G) { return G.ovFlight && G.ovFlight[0]; }

function llJunoChase(G, tx, ty, then) {
  const f = llJuno(G);
  if (!f || f.state !== 'form') return;
  f.state = 'llchase'; f.cx = tx; f.cy = ty; f.ct = 0; f.then = then;
}

function llJunoTick(G, dt) {
  const f = llJuno(G);
  if (!f) return;
  if (G.llJunoHp < 70 && f.state !== 'gone') jetSmoke(f, G.llJunoHp / 100, dt, G.llJunoHp < 45);
  if (f.state === 'llchase') {
    f.ct += dt;
    const tx = f.cx, ty = f.cy;
    f.vx += ((tx - f.x) * 6 - f.vx * 3.2) * dt;
    f.vy += ((ty - f.y) * 6 - f.vy * 3.2) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.bank = lerp(f.bank, clamp(f.vx / 380, -1, 1), 1 - Math.exp(-8 * dt));
    ovFlightGuns(f, dt);
    if (f.ct > 1.6 || Math.hypot(tx - f.x, ty - f.y) < 26) { const t = f.then; f.then = null; if (t) t(f); else f.state = 'join'; }
  } else if (f.state === 'llconed') {
    // jinking in the beams; the flak hunts her
    f.ct += dt;
    const C = G.llCone, tx = C.x + Math.sin(f.ct * 2.3) * 34, ty = C.y + Math.sin(f.ct * 3.1) * 16;
    f.vx += ((tx - f.x) * 9 - f.vx * 5) * dt; f.vy += ((ty - f.y) * 9 - f.vy * 5) * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    f.bank = lerp(f.bank, clamp(f.vx / 300, -1, 1), 1 - Math.exp(-8 * dt));
  }
}

// the cone itself
function llConeBegin(G) {
  const f = llJuno(G);
  if (!f || f.state !== 'form' || G.state !== 'play') return;
  G.say('juno', "Master light at ten o'clock. Mine.", 'talk');
  G.later(0.9, () => G.say('tinker', "Juno, negative! Stay on my wing!", 'talk'));
  const y = groundY(LL.CONE_D) + 70;
  llJunoChase(G, LL.CONE_X + 30, y, f2 => {
    f2.state = 'llconed'; f2.ct = 0;
    G.llCone = { on: true, t: 0, f: f2, x: LL.CONE_X + 30, y, burstT: 0.6, freed: false };
    G.targetScroll = 18;
    G.showNotice('KESTREL THREE IS CONED', 'Shoot out the lamps holding her', PC.redHi);
    Sfx.warn();
    G.later(0.4, () => G.say('juno', "Lights! I'm coned, I can't see, I can't see a thing!", 'talk'));
    G.later(2.2, () => G.say('tinker', "Lead, the lamps round that master light! Put them out!", 'tip'));
  });
}

function llConeTick(G, dt) {
  const C = G.llCone;
  if (!C || !C.on) return;
  C.t += dt;
  // the cone drifts down the screen with the ground; she stays in it
  C.y = Math.min(groundY(LL.CONE_D) + 70, 330);
  const lamps = G.ground.filter(o => o.cone && !o.dead && o.kind === 'lljlamp');
  C.burstT -= dt;
  if (C.burstT <= 0 && lamps.length) {
    C.burstT = rand(0.42, 0.6);
    const f = C.f, a = rand(0, TAU), r = rand(6, 50), bx = f.x + Math.cos(a) * r, by = f.y + Math.sin(a) * r;
    FX.add({ kind: 'glow', spr: SPR.glowY, x: bx, y: by, size: 18, grow: 30, life: 0.18, alpha: 0.95, layer: 'high' });
    FX.add({ kind: 'ring', x: bx, y: by, size: 5, grow: 90, life: 0.22, alpha: 0.5, layer: 'high' });
    for (let k = 0; k < 3; k++) FX.add({ kind: 'smoke', x: bx + rand(-5, 5), y: by + rand(-5, 5), size: 7, grow: 14, life: rand(0.6, 1.0), alpha: 0.5, layer: 'high' });
    Sfx.flak();
    if (r < 17 && G.llJunoHp > LL.JUNO_FLOOR) {
      G.llJunoHp = Math.max(LL.JUNO_FLOOR, G.llJunoHp - 9);
      hitSpark(f.x, f.y);
      if (!C.hitSaid) { C.hitSaid = true; G.say('juno', "I'm hit! I'm hit, still flying...", 'talk'); }
    }
  }
  if (!lamps.length) return llConeEnd(G, true);
  if (C.t > LL.CONE_T) return llConeEnd(G, false);
}

function llConeEnd(G, freed) {
  const C = G.llCone;
  C.on = false; C.freed = freed;
  G.targetScroll = SCROLL_SPEED;
  const f = C.f;
  f.state = 'join';
  if (freed) {
    G.objectiveHit('juno');
    G.say('juno', "I'm out. I'm out. ...Thanks, Lead.", 'talk');
    G.later(2.6, () => G.say('tinker', "Three, form on me. Now.", 'talk'));
    G.later(4.6, () => G.say('juno', "...Copy, Two.", 'talk'));
  } else {
    G.llJunoHp = Math.max(LL.JUNO_FLOOR, G.llJunoHp - 20);
    G.showNotice('OBJECTIVE FAILED', 'Kestrel Three broke out on her own, badly hit', PC.redHi);
    G.say('juno', "Breaking out! Breaking... I'm clear. She's shot up, Lead, but she's flying.", 'talk');
    G.later(3.2, () => G.say('tinker', "Three, form on me. Now.", 'talk'));
  }
  // the lamps left there go back to hunting you
  for (const o of G.ground) if (o.cone) o.cone = false;
}

// ---------------------------------------------------------------------------
// The Nachtwache
// ---------------------------------------------------------------------------
// parts, relative to the G-tower's centre (and the L-tower's)
const NCH_GUNS = [[-62, -62], [62, -62], [-62, 62], [62, 62]];
const NCH_LAMPS = [[-46, 88], [46, 88]];
const NCH_LIGHT = [[-94, 22], [94, 22]];       // light guns on the parapets (part of the hull)

function spawnNachtwache(G) {
  const lamp = (ox, oy, master) => ({
    ox, oy, hp: master ? NCH.MLAMP : NCH.LAMP, max: master ? NCH.MLAMP : NCH.LAMP, alive: true, flash: 0, master: !!master,
    beam: Math.PI + rand(-0.5, 0.5), sweep: chance(0.5) ? 1 : -1, lock: false, lockT: 0, held: 0, sx: 0, sy: 0,
    len: master ? 440 : 380, half: master ? 0.22 : 0.18, glare: master ? 30 : 26,
    col: master ? '120,170,235' : '211,203,180', colLock: master ? '170,210,255' : '255,236,180',
  });
  G.boss = {
    impl: NACHTWACHE, x: NCH.GX, d: NCH.GD, y: groundY(NCH.GD), t: 0, state: 'dormant', hp: NCH.HULL, maxHp: NCH.HULL, flash: 0,
    guns: NCH_GUNS.map(([ox, oy]) => ({ ox, oy, hp: NCH.GUN, max: NCH.GUN, alive: true, flash: 0, muzzle: 0, rot: Math.PI, fireT: rand(1.5, 3.5) })),
    lamps: NCH_LAMPS.map(([ox, oy]) => lamp(ox, oy, false)),
    light: NCH_LIGHT.map(([ox, oy]) => ({ ox, oy, rot: Math.PI, burst: 0, burstT: 0, fireT: rand(1, 2.5), muzzle: 0 })),
    lt: { x: NCH.LX, d: NCH.LD, y: groundY(NCH.LD), hp: NCH.LT, max: NCH.LT, alive: true, flash: 0, dish: 0, gun: { ox: 30, oy: 34, rot: Math.PI, burst: 0, burstT: 0, fireT: 2, muzzle: 0 } },
    mlamp: null,
    seen: { x: W / 2, y: H - 120 }, radarT: 1, boxT: 3, starT: 4, rktT: 3, stars: [], box: [], ph2: false, hatch: 0, glow: 0,
    ppx: 0, ppy: 0, pvx: 0, pvy: 0, noBump: true, dyingT: 0,
  };
  const b = G.boss;
  b.mlamp = Object.assign(lamp(-26, 40, true), { lt: true });
  b.lamps.push(b.mlamp);
  G.nightLamps = b.lamps;
  nchPlace(b);
}

const nchTotal = b => b.hp + b.guns.reduce((s, q) => s + (q.alive ? q.hp : 0), 0) + b.lamps.reduce((s, q) => s + (q.alive ? q.hp : 0), 0) + (b.lt.alive ? b.lt.hp : 0);
const nchMax = () => NCH.HULL + 4 * NCH.GUN + 2 * NCH.LAMP + NCH.MLAMP + NCH.LT;
const nchFrac = b => clamp(nchTotal(b) / nchMax(), 0, 1);
const nchLampXY = (b, q) => q.lt ? [b.lt.x + q.ox, b.lt.y + q.oy] : [b.x + q.ox, b.y + q.oy];

function nchPlace(b) {
  b.y = groundY(b.d); b.lt.y = groundY(b.lt.d);
  for (const q of b.lamps) { const [x, y] = nchLampXY(b, q); q.sx = x; q.sy = y; }
}

const NACHTWACHE = {
  ground: true,
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt; b.lt.flash -= dt;
    nchPlace(b);
    b.lt.dish += dt * (b.lt.alive ? 1.8 : 0);
    for (const q of b.guns) { q.flash -= dt; q.muzzle -= dt; }
    for (const q of b.lamps) q.flash -= dt;
    for (const q of b.light) q.muzzle -= dt;
    b.lt.gun.muzzle -= dt;
    // how you're moving, for leading shots
    if (p.alive) {
      const k = 1 - Math.exp(-6 * dt);
      b.pvx = lerp(b.pvx, (p.x - b.ppx) / Math.max(dt, 1e-4), k); b.pvy = lerp(b.pvy, (p.y - b.ppy) / Math.max(dt, 1e-4), k);
      b.ppx = p.x; b.ppy = p.y;
    }
    b.hatch = approach(b.hatch, b.ph2 ? 1 : 0, 0.8, dt);
    b.glow = approach(b.glow, b.state === 'fight' ? 1 : 0.2, 1.5, dt);
    if (b.state === 'dormant') {
      for (const q of b.lamps) nchLampIdle(q, dt);
    } else if (b.state === 'arming') {
      for (const q of b.lamps) nchLampIdle(q, dt);
      b.armT += dt;
      if (b.armT > 1.6 && G.scroll < 2 && !G.briefActive()) { b.state = 'fight'; b.t = 0; }
    } else if (b.state === 'fight') {
      if (p.alive && G.state === 'play') nchFight(b, dt);
      else for (const q of b.lamps) nchLampIdle(q, dt);
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      for (const q of b.lamps) if (q.alive && chance(dt * 1.5)) nchLampDie(b, q, true);
      if (chance(dt * 16)) explosion(b.x + rand(-90, 90), b.y + rand(-90, 90), rand(18, 34), { ground: true });
      if (b.lt.alive && chance(dt * 6)) explosion(b.lt.x + rand(-50, 50), b.lt.y + rand(-50, 50), rand(16, 26), { ground: true });
      if (b.dyingT <= 0) {
        for (let k = 0; k < 9; k++) explosion(b.x + rand(-80, 80), b.y + rand(-80, 80), rand(36, 64), { ground: true });
        explosion(b.x, b.y, 160, { ground: true });
        if (b.lt.alive) { explosion(b.lt.x, b.lt.y, 90, { ground: true }); Terrain.decal(b.lt.x, b.lt.d, 60, decalCrater(54)); }
        G.whiteout = 0.5; G.shake(26);
        Terrain.decal(b.x, b.d, 120, decalCrater(110));
        G.nightLamps = null; G.boss = null; G.llBoxes = [];
        llLightsOut(G);
        return;
      }
    }
    // box barrage markers
    for (let i = b.box.length - 1; i >= 0; i--) {
      const m = b.box[i];
      m.t += dt;
      if (m.t < m.dur) continue;
      b.box.splice(i, 1);
      if (b.state === 'dying') continue;
      FX.add({ kind: 'glow', spr: SPR.glowY, x: m.x, y: m.y, size: 22, grow: 40, life: 0.2, alpha: 0.95, layer: 'high' });
      FX.add({ kind: 'ring', x: m.x, y: m.y, size: 6, grow: 110, life: 0.24, alpha: 0.6, layer: 'high' });
      for (let k = 0; k < 4; k++) FX.add({ kind: 'smoke', x: m.x + rand(-6, 6), y: m.y + rand(-6, 6), size: 8, grow: 16, life: rand(0.7, 1.1), alpha: 0.5, layer: 'high' });
      Sfx.flak();
      if (p.alive && dist2(p.x, p.y, m.x, m.y) < (m.r + 7) ** 2) damagePlayer(p, 10);
    }
    // star shells drift down on their chutes
    for (let i = b.stars.length - 1; i >= 0; i--) {
      const s = b.stars[i];
      s.t += dt;
      if (s.t < s.fly) { const u = s.t / s.fly; s.x = lerp(s.x0, s.tx, u); s.y = lerp(s.y0, s.ty, u) - Math.sin(u * Math.PI) * 90; continue; }
      s.y += 13 * dt; s.x += Math.sin(s.t * 0.8 + s.k) * 6 * dt;
      s.life -= dt;
      if (s.life <= 0 || !s.alive) { b.stars.splice(i, 1); continue; }
      if (p.alive && dist2(p.x, p.y, s.x, s.y) < (NCH.STAR_R * 0.8) ** 2) G.lit = Math.max(G.lit, 0.2);
      if (chance(dt * 8)) FX.add({ kind: 'smoke', x: s.x + rand(-2, 2), y: s.y - 4, size: 3, grow: 8, life: 1.2, alpha: 0.3, vy: -6, layer: 'low' });
    }
  },

  hit(b, x, y, dmg) {
    if (b.state === 'dying') return false;
    const live = b.state === 'fight';
    // star shells hang above it all
    for (const s of b.stars) if (s.alive && s.t >= s.fly && (x - s.x) ** 2 + (y - s.y) ** 2 < 11 * 11) { s.alive = false; hitSpark(s.x, s.y, PC.yellow); Sfx.ping(); return true; }
    for (const q of b.lamps) {
      if (!q.alive) continue;
      const [lx, ly] = nchLampXY(b, q);
      if ((x - lx) ** 2 + (y - ly) ** 2 < 14 * 14) { if (live) nchLampHit(b, q, dmg); else Sfx.ping(); return true; }
    }
    for (const q of b.guns) {
      if (q.alive && (x - b.x - q.ox) ** 2 + (y - b.y - q.oy) ** 2 < 22 * 22) { if (live) nchGunHit(b, q, dmg); else Sfx.ping(); return true; }
    }
    if (b.lt.alive && Math.abs(x - b.lt.x) < 52 && Math.abs(y - b.lt.y) < 52) { if (live) nchLtHit(b, dmg); else Sfx.ping(); return true; }
    if (Math.abs(x - b.x) < 90 && Math.abs(y - b.y) < 90) { if (live) this.damage(b, dmg); else Sfx.ping(); return true; }
    return false;
  },

  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of b.lamps) if (q.alive) { const [lx, ly] = nchLampXY(b, q); if (Math.hypot(x - lx, y - ly) < r + 10) nchLampHit(b, q, dmg); }
    for (const q of b.guns) if (q.alive && Math.hypot(x - b.x - q.ox, y - b.y - q.oy) < r + 18) nchGunHit(b, q, dmg);
    if (b.lt.alive && Math.abs(x - b.lt.x) < 52 + r && Math.abs(y - b.lt.y) < 52 + r) nchLtHit(b, dmg);
    if (Math.abs(x - b.x) < 90 + r && Math.abs(y - b.y) < 90 + r) this.damage(b, dmg);
  },

  damage(b, dmg) {
    if (b.state !== 'fight') return;
    b.hp -= dmg; b.flash = 0.04;
    nchCheckPhase(b);
    if (b.hp <= 0) nchDown(b);
  },

  // the towers themselves stand under the night (drawn before the dark)
  shadow(ctx, b) { nchDrawTowers(ctx, b); },

  // lamp heads, muzzle flashes, hit flashes, star shells: drawn over the dark
  draw(ctx, b) {
    const G = Game;
    ctx.globalCompositeOperation = 'lighter';
    for (const q of b.lamps) {
      if (!q.alive) continue;
      const [x, y] = nchLampXY(b, q), r = q.master ? 15 : 12;
      ctx.globalAlpha = q.lock ? 1 : 0.7;
      ctx.drawImage((q.master ? SPR.glowC : SPR.glowW).img, x - r, y - r, r * 2, r * 2);
    }
    for (const q of b.guns) if (q.alive && q.muzzle > 0) { ctx.globalAlpha = 1; const mx = b.x + q.ox + dirX(q.rot) * 24, my = b.y + q.oy + dirY(q.rot) * 24; ctx.drawImage(SPR.glowY.img, mx - 12, my - 12, 24, 24); }
    for (const q of b.light) if (q.muzzle > 0) { ctx.globalAlpha = 1; ctx.drawImage(SPR.glowY.img, b.x + q.ox + dirX(q.rot) * 10 - 7, b.y + q.oy + dirY(q.rot) * 10 - 7, 14, 14); }
    if (b.lt.alive && b.lt.gun.muzzle > 0) { const q = b.lt.gun; ctx.drawImage(SPR.glowY.img, b.lt.x + q.ox + dirX(q.rot) * 10 - 7, b.lt.y + q.oy + dirY(q.rot) * 10 - 7, 14, 14); }
    if (b.hatch > 0.05) {
      ctx.globalAlpha = 0.4 + 0.3 * b.hatch + 0.2 * Math.sin(b.t * 7);
      ctx.drawImage(SPR.glowO.img, b.x - 26, b.y - 26, 52, 52);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // flashes when hit
    if (b.flash > 0) drawSpr(ctx, SPR.llGTower, b.x, b.y, 0, 1, 0.24, 1, 'white');
    if (b.lt.alive && b.lt.flash > 0) drawSpr(ctx, SPR.llLTower, b.lt.x, b.lt.y, 0, 1, 0.24, 1, 'white');
    for (const q of b.guns) if (q.alive && q.flash > 0) drawSpr(ctx, SPR.llHGun, b.x + q.ox, b.y + q.oy, q.rot, 1, 0.8, 1, 'white');
    // star shells
    for (const s of b.stars) {
      if (!s.alive) continue;
      if (s.t < s.fly) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, s.x - 6, s.y - 6, 12, 12); ctx.globalCompositeOperation = 'source-over'; continue; }
      drawSpr(ctx, SPR.flareChute, s.x, s.y - 8);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(s.t * 23);
      ctx.drawImage(SPR.glowW.img, s.x - 14, s.y - 14, 28, 28);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // box barrage markers
    for (const m of b.box) nchDrawMarker(ctx, m, G);
  },

  // (the test pilot: what a player told to kill the radar and the lights would go for)
  botAim(b) {
    const p = Game.player, ok = (x, y) => y < p.y - 60;
    const held = b.lamps.find(q => q.alive && q.lock);
    if (held) { const [x, y] = nchLampXY(b, held); if (ok(x, y)) return [x, y]; }
    if (b.lt.alive && ok(b.lt.x, b.lt.y)) return [b.lt.x, b.lt.y];
    let best = null, bs = 1e9;
    for (const q of b.lamps) if (q.alive) { const [x, y] = nchLampXY(b, q), s = Math.abs(x - p.x); if (ok(x, y) && s < bs) { bs = s; best = [x, y]; } }
    if (best) return best;
    for (const q of b.guns) if (q.alive) { const x = b.x + q.ox, y = b.y + q.oy, s = Math.abs(x - p.x); if (ok(x, y) && s < bs) { bs = s; best = [x, y]; } }
    return best || [b.x, b.y];
  },

  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const q of b.lamps) if (q.alive) { const [x, y] = nchLampXY(b, q); L.push({ ref: q, x, y, seek: true }); }
    for (const q of b.guns) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
    if (b.lt.alive) L.push({ ref: b.lt, x: b.lt.x, y: b.lt.y, seek: true });
    L.push({ ref: b, x: b.x, y: b.y, seek: true });
  },
};

function nchLampIdle(q, dt) {
  if (!q.alive) return;
  q.lock = false;
  q.beam += q.sweep * 0.4 * dt;
  const off = angleDiff(Math.PI, q.beam);
  if (Math.abs(off) > 1.0) { q.sweep = off > 0 ? 1 : -1; q.beam = Math.PI - Math.sign(off) * 1.0; }
}

function nchFight(b, dt) {
  const G = Game, p = G.player, diff = G.diff;
  // lamps: sweep for you; once one holds you, it calls fire
  let held = false;
  const masterOn = b.mlamp.alive && b.mlamp.lock;
  for (const q of b.lamps) {
    if (!q.alive) continue;
    const [x, y] = nchLampXY(b, q), toP = headingOf(p.x - x, p.y - y);
    const inCone = Math.hypot(p.x - x, p.y - y) < q.len * 0.95 && Math.abs(angleDiff(q.beam, toP)) < q.half;
    if (q.lock) {
      q.beam = turnToward(q.beam, toP, (q.master ? 1.3 : 0.95) * dt);
      if (!inCone) { q.lockT -= dt; if (q.lockT <= 0) { q.lock = false; q.held = 0; } } else q.lockT = q.master ? 0.8 : 0.55;
    } else if (masterOn && !q.master) {
      // the master light has you: they all swing onto you
      q.beam = turnToward(q.beam, toP, 1.0 * dt);
      if (inCone) { q.lock = true; q.lockT = 0.55; }
    } else {
      q.beam += q.sweep * (q.master ? 0.85 : 0.5) * dt;
      const off = angleDiff(Math.PI, q.beam);
      if (Math.abs(off) > 1.25) { q.sweep = off > 0 ? 1 : -1; q.beam = Math.PI - Math.sign(off) * 1.25; }
      if (inCone) { q.lock = true; q.lockT = 0.55; }
    }
    if (q.lock) { held = true; q.held += dt; }
  }
  const lit = held || G.lit > 0;
  if (held) G.lit = Math.max(G.lit, 0.2);
  if (lit) { b.seen.x = p.x; b.seen.y = p.y; }
  // the L-tower's radar: a fix on you now and then, lit or not
  if (b.lt.alive) {
    b.radarT -= dt;
    if (b.radarT <= 0) { b.radarT = NCH.RADAR; b.seen.x = p.x + rand(-24, 24); b.seen.y = p.y + rand(-20, 20); }
  }
  const rate = (lit ? 1 / NCH.GUN_LIT : 1) * (b.ph2 ? 1.2 : 1);
  // the heavy guns: lit, they lead you; dark, they shoot where they last saw you
  for (const q of b.guns) {
    if (!q.alive) continue;
    const gx = b.x + q.ox, gy = b.y + q.oy;
    const tx = lit ? p.x + b.pvx * 0.55 : b.seen.x, ty = lit ? p.y + b.pvy * 0.55 : b.seen.y;
    q.rot = turnToward(q.rot, headingOf(tx - gx, ty - gy), 2.2 * dt);
    q.fireT -= dt * rate;
    if (q.fireT <= 0) {
      q.fireT = rand(NCH.GUN_DARK[0], NCH.GUN_DARK[1]) / diff; q.muzzle = 0.12;
      const sp = lit ? 16 : 50;
      flakShell(gx + dirX(q.rot) * 24, gy + dirY(q.rot) * 24, clamp(tx + rand(-sp, sp), 10, W - 10), clamp(ty + rand(-sp, sp * 0.7), 60, H - 10), 280, 8);
      Sfx.cannon();
    }
  }
  // the light guns: tracer, at you when lit, at where you were when not
  const lightGun = (q, gx, gy) => {
    const tx = lit ? p.x : b.seen.x, ty = lit ? p.y : b.seen.y;
    q.rot = turnToward(q.rot, headingOf(tx - gx, ty - gy), 3 * dt);
    if (q.burst > 0) {
      q.burstT -= dt;
      if (q.burstT <= 0) { q.burst--; q.burstT = 0.08; q.muzzle = 0.05; eShot(gx + dirX(q.rot) * 10, gy + dirY(q.rot) * 10, q.rot + rand(-0.05, 0.05), 300, SPR.bOrange, 5); Sfx.eshot(); }
    } else {
      q.fireT -= dt * (lit ? 2 : 1);
      if (q.fireT <= 0 && ty > gy) { q.burst = 5; q.burstT = 0; q.fireT = rand(NCH.LIGHT[0], NCH.LIGHT[1]) / diff; }
    }
  };
  for (const q of b.light) lightGun(q, b.x + q.ox, b.y + q.oy);
  if (b.lt.alive) lightGun(b.lt.gun, b.lt.x + b.lt.gun.ox, b.lt.y + b.lt.gun.oy);
  // a lamp that's held you long enough calls a box barrage round you
  b.boxT -= dt;
  const caller = b.lamps.find(q => q.alive && q.lock && q.held >= NCH.BOX_HOLD);
  if (caller && b.boxT <= 0) {
    b.boxT = NCH.BOX_CD / diff;
    const cx = p.x + b.pvx * 0.6, cy = p.y + b.pvy * 0.6, a0 = rand(0, TAU);
    const pts = [[cx, cy]];
    for (let k = 0; k < 6; k++) pts.push([cx + Math.cos(a0 + k * TAU / 6) * 66, cy + Math.sin(a0 + k * TAU / 6) * 66]);
    pts.forEach(([x, y], k) => b.box.push({ x: clamp(x, 14, W - 14), y: clamp(y, 70, H - 14), r: 26, t: -k * 0.05, dur: 1.15 }));
    Sfx.lock(1);
    if (!G.flags.llBoxTip) { G.flags.llBoxTip = true; G.say('tinker', "It's got you in the lights and it's calling fire on you! Get out of the box!", 'tip'); }
  }
  // below half: star shells and rocket ripples from the roof
  if (b.ph2 && b.hatch > 0.9) {
    b.starT -= dt;
    if (b.starT <= 0) {
      b.starT = NCH.STAR_EVERY / diff;
      const spots = [[clamp(p.x + rand(-60, 60), 60, W - 60), clamp(p.y - rand(40, 120), 380, 700)], [rand(60, 280), rand(420, 700)], [rand(320, 540), rand(420, 700)]];
      spots.forEach(([tx, ty], k) => b.stars.push({ x0: b.x, y0: b.y, x: b.x, y: b.y, tx, ty, t: -k * 0.25, fly: 1.1, life: 9, alive: true, k: rand(0, TAU) }));
      Sfx.cannon();
      if (!G.flags.llStarTip) { G.flags.llStarTip = true; G.later(1.4, () => G.say('juno', "Star shells! They're lighting up the whole sky. Shoot them down or get clear of them!", 'tip')); }
    }
    b.rktT -= dt;
    if (b.rktT <= 0) {
      b.rktT = NCH.RKT_EVERY / diff;
      const tx = lit ? p.x + b.pvx * 0.4 : b.seen.x, ty = lit ? p.y + b.pvy * 0.4 : b.seen.y;
      llRipple(b.x, b.y, headingOf(tx - b.x, ty - b.y), 10, 0.9, 270, 0.07);
    }
  }
}

function nchCheckPhase(b) {
  const G = Game;
  if (!b.ph2 && nchFrac(b) < 0.5) {
    b.ph2 = true; b.starT = 2.5; b.rktT = 4;
    G.say('tinker', "The roof's opening up! Something's coming out of the middle of it!", 'tip');
    G.shake(10);
  }
}

function nchGunHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp <= 0) {
    q.alive = false; q.hp = 0;
    explosion(b.x + q.ox, b.y + q.oy, 34, { ground: true });
    G.reward(b.x + q.ox, b.y + q.oy, 1500, 220);
    const left = b.guns.filter(g => g.alive).length;
    if (left === 3 && !G.flags.llGun1) { G.flags.llGun1 = true; G.say('juno', "One of its big guns is gone, Lead.", 'tip'); }
    if (left === 0) G.say('tinker', "All four heavy guns are down! It's only got the little ones left!", 'tip');
  }
  nchCheckPhase(b);
}

function nchLampHit(b, q, dmg) {
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp <= 0) nchLampDie(b, q, false);
  nchCheckPhase(b);
}

function nchLampDie(b, q, quiet) {
  const G = Game;
  q.alive = false; q.hp = 0; q.lock = false;
  const [x, y] = nchLampXY(b, q);
  explosion(x, y, 20, { ground: true });
  for (let k = 0; k < 8; k++) { const a = rand(0, TAU), sp = rand(60, 180); FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, life: rand(0.2, 0.4), size: 1.4, color: PC.white, layer: 'high' }); }
  if (quiet) return;
  G.reward(x, y, 1000, 160);
  if (q.master) G.say('tinker', "Master light's out! The others will have to find you on their own now.", 'tip');
  else if (!G.flags.llLamp1) { G.flags.llLamp1 = true; G.say('juno', "That's one of its lights.", 'tip'); }
}

function nchLtHit(b, dmg) {
  const G = Game, L = b.lt;
  L.hp -= dmg; L.flash = 0.05;
  if (L.hp <= 0) {
    L.alive = false; L.hp = 0;
    if (b.mlamp.alive) nchLampDie(b, b.mlamp, true);
    for (let k = 0; k < 6; k++) G.later(k * 0.12, () => explosion(L.x + rand(-40, 40), L.y + rand(-40, 40), rand(22, 40), { ground: true }));
    explosion(L.x, L.y, 80, { ground: true });
    G.shake(14);
    Terrain.decal(L.x, L.d, 60, decalCrater(54));
    G.reward(L.x, L.y, 4000, 600);
    G.say('juno', "L-tower's down! Its radar's gone. The big tower's shooting half blind now.", 'tip');
  }
  nchCheckPhase(b);
}

function nchDown(b) {
  const G = Game;
  b.hp = 0; b.state = 'dying'; b.dyingT = 3.2; b.box.length = 0;
  for (const s of b.stars) s.life = Math.min(s.life, 1.5);
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 12000, 1800);
  G.objectiveHit('boss');
  G.stats.airKills++;
  G.say('enemy', "Nachtwache is burning! Nachtwache is... all batteries, all batteries...", 'talk');
}

// every lamp in the belt goes dark; then the closing lines
function llLightsOut(G) {
  for (const o of G.ground) if ((o.kind === 'slight' || o.def.lamp) && !o.dead) { o.lock = false; o.dark = true; }
  G.llDark = true;
  G.later(0.8, () => G.say('tinker', "Lead... look. The lights are going out. All the way round the ring.", 'brief'));
  G.later(1.2, () => G.say('varga', "Hammer, Varga. The ring is dark. You fly at dawn.", 'brief'));
  G.later(1.6, () => G.say('juno', "Lead. ...Thanks for waiting for me.", 'brief'));
  const done = () => { if (G.state !== 'play') return; if (G.briefActive()) { G.later(0.4, done); return; } G.onBossKilled(); };
  G.later(2.4, done);
}

function nchDrawMarker(ctx, m, G) {
  const u = clamp(m.t / m.dur, 0, 1);
  if (m.t < 0) return;
  const blink = m.dur - m.t < 0.35 ? Math.floor(G.t * 16) % 2 === 0 : true;
  ctx.strokeStyle = '#000'; ctx.lineWidth = 5; ctx.globalAlpha = 0.5;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.stroke();
  ctx.strokeStyle = blink ? PC.white : PC.amber; ctx.lineWidth = 2.5; ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(m.x - m.r - 4, m.y); ctx.lineTo(m.x - m.r + 6, m.y); ctx.moveTo(m.x + m.r - 6, m.y); ctx.lineTo(m.x + m.r + 4, m.y);
  ctx.moveTo(m.x, m.y - m.r - 4); ctx.lineTo(m.x, m.y - m.r + 6); ctx.moveTo(m.x, m.y + m.r - 6); ctx.lineTo(m.x, m.y + m.r + 4); ctx.stroke();
  ctx.globalAlpha = 0.3; ctx.fillStyle = PC.amber;
  ctx.beginPath(); ctx.arc(m.x, m.y, m.r * u, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}

// the towers (under the night): G-tower, its guns and lamps; the L-tower
function nchDrawTowers(ctx, b) {
  const G = Game;
  if (b.lt) {
    const L = b.lt;
    if (L.alive) {
      drawSpr(ctx, SPR.llLTower, L.x, L.y);
      drawSpr(ctx, SPR.llDish, L.x + 10, L.y - 14, L.dish);
      drawSpr(ctx, SPR.llLightGun, L.x + L.gun.ox, L.y + L.gun.oy, L.gun.rot);
    } else drawSpr(ctx, SPR.llLTowerWreck, L.x, L.y);
  }
  drawSpr(ctx, SPR.llGTower, b.x, b.y);
  // the roof hatch: two leaves sliding apart over the rocket battery
  const h = b.hatch;
  if (h > 0.02) {
    ctx.fillStyle = '#16110c'; ctx.fillRect(b.x - 20, b.y - 20, 40, 40);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = b.x - 15 + i * 8, y = b.y - 12 + j * 9; ctx.fillStyle = '#2a2b26'; ctx.fillRect(x - 1, y - 1, 7, 8); ctx.fillStyle = '#8e4a2e'; ctx.fillRect(x, y, 5, 6); ctx.fillStyle = '#d08a4a'; ctx.fillRect(x + 1, y + 1, 2, 2); }
  }
  ctx.fillStyle = '#5c5d55'; ctx.fillRect(b.x - 20 - 20 * h, b.y - 20, 20, 40); ctx.fillRect(b.x + 20 * h, b.y - 20, 20, 40);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(b.x - 1 - 20 * h, b.y - 20, 2, 40); ctx.fillRect(b.x - 1 + 20 * h, b.y - 20, 2, 40);
  for (const q of b.guns) {
    if (!q.alive) { drawSpr(ctx, SPR.llHGunWreck, b.x + q.ox, b.y + q.oy, q.rot); continue; }
    drawSpr(ctx, SPR.llHGun, b.x + q.ox, b.y + q.oy, q.rot);
  }
  for (const q of b.light) drawSpr(ctx, SPR.llLightGun, b.x + q.ox, b.y + q.oy, q.rot);
  for (const q of b.lamps) {
    const [x, y] = nchLampXY(b, q);
    drawSpr(ctx, q.alive ? SPR.llLamp : SPR.llLampWreck, x, y, q.alive ? q.beam : 0.6);
  }
}

// ---------------------------------------------------------------------------
// Boss loop: night fighters from below, darts across, supply runs
// ---------------------------------------------------------------------------
function llLoop(G) {
  const seq = [
    { type: 'owl', offs: [-70, 70] }, { type: 'cross', left: true, n: 6 }, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true },
    { type: 'owl', offs: [0] }, { type: 'sabre', xs: [150, 450] }, { type: 'transport', x: 440, drop: 'repair' },
    { type: 'owl', offs: [-90, 90] }, { type: 'cross', left: false, n: 6 }, { type: 'transport', x: 300, drop: 'ammoSpecial', escorts: true },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (G.state !== 'play' || !b || b.impl !== NACHTWACHE || b.state !== 'fight') return;
    runWave(seq[i++ % seq.length]);
    G.later(NCH.LOOP, next);
  };
  G.later(10, next);
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function lastLightScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(40, 'varga', "Kestrel, Varga. The Lichtgurtel is ahead: every searchlight and flak tower round Hohenwacht. Put out the lights.");
  brief(60, 'varga', "Hammer flies at dawn either way. How many come home depends on you tonight.");
  brief(80, 'tinker', "Three, you're on my wing tonight. Stay there.");
  brief(100, 'juno', "Copy.");

  // --- the outer belt
  chat(1350, 'enemy', "Belt south, aircraft inbound, low! All lights, all batteries!");
  wave(1500, { type: 'cross', left: true, n: 6 });
  wave(2100, { type: 'owl', offs: [-60] });
  chat(2200, 'tinker', "Searchlights, Lead. One catches you, every gun on the ground fires faster. Break out sideways or shoot the lamp.");
  wave(2700, { type: 'sabre', xs: [150, 450] });
  wave(3300, { type: 'owl', offs: [-70, 70] });
  wave(3700, { type: 'transport', x: 300, drop: 'repair', escorts: true });
  wave(3850, { type: 'gunbox', n: 2, x: 300 });   // (once the line below is well on screen)
  fn(4200, G => {
    // Juno goes after an Owl and comes back
    llJunoChase(G, clamp(G.player.x - 160, 60, W - 60), H - 120, f => { f.state = 'join'; });
    G.say('juno', "Owl on our six. I've got him.", 'talk');
    G.later(1.2, () => G.say('tinker', "Juno, hold formation!", 'talk'));
    G.later(3.0, () => G.say('juno', "...It's gone. Rejoining.", 'talk'));
  });
  wave(4150, { type: 'owl', offs: [80] });
  wave(4600, { type: 'cross', left: false, n: 6 });
  wave(5000, { type: 'kite', xs: [200, 400] });

  // --- lull 1
  brief(LL.LULL1, 'varga', "That's the outer belt. The middle belt has the towers, and rocket flak. They'll know you're coming now.");
  brief(LL.LULL1 + 20, 'tinker', "Three, you're drifting out wide again. Tuck in.");
  brief(LL.LULL1 + 40, 'juno', "I see it.");

  // --- the middle belt
  chat(6800, 'enemy', "Middle belt, they're through the south lights! Towers, open fire!");
  wave(7000, { type: 'owl', offs: [-80, 80] });
  wave(7500, { type: 'sabre', xs: [150, 300, 450] });
  wave(8000, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(8150, { type: 'gunbox', n: 2, x: 300 });
  wave(8400, { type: 'cross', left: true, n: 8 });
  fn(LL.CONE, llConeBegin);
  wave(9700, { type: 'owl', offs: [-60, 60] });
  wave(10100, { type: 'kite', xs: [150, 450] });

  // --- lull 2: Tinker talks Juno down
  brief(LL.TALK, 'tinker', "Juno. Talk to me.");
  brief(LL.TALK + 10, 'juno', "He said one more second. I taught him to break in his first week in a trainer. And I told him to break. I told him.");
  brief(LL.TALK + 20, 'tinker', "You did. I heard you. So did he.");
  brief(LL.TALK + 30, 'juno', "Then why didn't he...");
  brief(LL.TALK + 40, 'tinker', "Because he was young and he had the shot. I've been shot down twice, Juno. Both times I had the shot.");
  brief(LL.TALK + 50, 'tinker', "You want to do something for Pip? Fly my wing tonight and come home in the morning. That's the whole job.");
  brief(LL.TALK + 60, 'juno', "...Copy, Two. Three's in formation.");

  // --- the inner belt
  chat(13100, 'enemy', "Inner belt! All lights up, everything you have!");
  wave(13300, { type: 'cross', left: false, n: 8 });
  wave(13800, { type: 'owl', offs: [-70, 70] });
  chat(14000, 'juno', "Tower at eleven o'clock, Lead. I'll take the left guns.");
  wave(14300, { type: 'sabre', xs: [150, 450] });
  wave(14900, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(15300, { type: 'gunbox', n: 3, x: 300 });   // (once the line below is well on screen)
  wave(15500, { type: 'owl', offs: [0, -90, 90] });
  wave(15800, { type: 'kite', xs: [150, 300, 450] });
  wave(16300, { type: 'cross', left: true, n: 8 });
  wave(16700, { type: 'transport', x: 440, drop: 'repair', escorts: true });
  wave(17100, { type: 'owl', offs: [-80, 80] });
  wave(17500, { type: 'sabre', xs: [150, 300, 450] });
  wave(17900, { type: 'cross', left: false, n: 6 });

  // --- the Nachtwache
  chat(18700, 'enemy', "Nachtwache, they're through the inner belt. Coming straight for you.");
  chat(18760, 'enemy', "Nachtwache to belt: let them come. Lights up. All guns.");
  brief(18900, 'tinker', "That's the Nachtwache, Lead, and the smaller one's its L-tower: the radar that lays its guns.");
  brief(18920, 'juno', "Kill the radar and it's shooting blind. Stay out of the lights and it can't see you at all.");
  S.push({ d: LL.BOSS, boss: true });
  return S;
}

const LASTLIGHT_ZONES = [[0, 'The southern approach'], [LL.OUTER, 'The outer belt'], [LL.MID, 'The middle belt'], [LL.TALK, 'The burned district'], [LL.INNER, 'The inner belt'], [LL.BOSS - 300, 'The Nachtwache']];
const LASTLIGHT_OBJECTIVES = [
  { id: 'lights', label: 'Put out the searchlights', bonus: 300, total: 0, frac: 0.6 },
  { id: 'towers', label: 'Silence the flak towers', bonus: 350, total: 0, frac: 0.6 },
  { id: 'juno', label: 'Get Kestrel Three out of the lights', bonus: 400, hidden: true, total: 1 },
  { id: 'boss', label: 'Bring down the Nachtwache', bonus: 1500, hidden: true, total: 1 },
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function lastLightInit(G) {
  act4Init(G);
  wingInit(G);
  // (Tinker sees this one through: she has words for Juno)
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.4);
  ovFlightInit(G);
  G.ovFlight = G.ovFlight.filter(f => f.i === 0);   // Kestrel flies as three
  G.llJunoHp = 100; G.llCone = null; G.nightLamps = null; G.llDark = false; G.llSpawned = false;
}

function lastLightUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  llJunoTick(G, dt);
  llConeTick(G, dt);
  // the tower stands there before its fight begins
  if (!G.llSpawned && G.rcam > LL.BOSS - 900) { G.llSpawned = true; spawnNachtwache(G); }
  // rocket trails
  for (const e of G.eBullets) if (e.llr && chance(G.dt * 30)) FX.add({ kind: 'smoke', x: e.x - e.vx * 0.02, y: e.y - e.vy * 0.02, size: 2.5, grow: 7, life: 0.5, alpha: 0.4, layer: 'low' });
  // light in the dark: the tower's lamps and guns, star shells
  G.lights.length = 0;
  const b = G.boss;
  if (b && b.impl === NACHTWACHE) {
    G.lights.push({ x: b.x, y: b.y, r: 150, a: 0.18 + 0.12 * b.glow });
    if (b.lt.alive) G.lights.push({ x: b.lt.x, y: b.lt.y, r: 90, a: 0.16 });
    for (const q of b.guns) if (q.alive && q.muzzle > 0) G.lights.push({ x: b.x + q.ox, y: b.y + q.oy, r: 70, a: 0.9 });
    if (b.hatch > 0.1) G.lights.push({ x: b.x, y: b.y, r: 60, a: 0.6 * b.hatch });
    for (const s of b.stars) if (s.alive && s.t >= s.fly) G.lights.push({ x: s.x, y: s.y + 20, r: NCH.STAR_R, a: 0.85 * clamp(s.life / 1.5, 0, 1) });
    for (const m of b.box) if (m.t > 0) G.hazards.push({ x: m.x, y: m.y, r: m.r });
    // the beams that hold you, for the test pilot
    for (const q of b.lamps) if (q.alive) { const [x, y] = nchLampXY(b, q); G.hazards.push({ lane: true, x, y, ang: q.beam, hw: 20, soft: true }); }
  }
}

function lastLightJumped(G) {
  if (G.rcam > LL.CONE + 400 && !G.llCone) G.llCone = { on: false };
}

function lastLightStartBoss(G) {
  G.targetScroll = 0;
  if (!G.boss) { G.llSpawned = true; spawnNachtwache(G); }
  const b = G.boss;
  b.state = 'arming'; b.armT = 0;
  G.showBanner('WARNING', 'The Nachtwache', 3.4, PC.redHi);
  llLoop(G);
}

function lastLightBar(G) {
  const b = G.boss;
  if (!b || b.impl !== NACHTWACHE || b.state === 'dying' || b.state === 'dormant') return null;
  return ['NACHTWACHE', nchFrac(b), `LIGHTS ${b.lamps.filter(q => q.alive).length}/3`];
}

function lastLightDrawGround(ctx, G) {}
function lastLightDrawSky(ctx, G) { ovDrawFlight(ctx, G, true); }
function lastLightDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  ovDrawFlight(ctx, G, false);
}

function buildLastLightSprites() {
  SPR.llRocket = new PSprite(8, 8, g => { g.beginPath(); g.arc(0, 0, 3, 0, TAU); fillStroke(g, '#efb055', '#b8483a', 1); }, { outline: null });
}
