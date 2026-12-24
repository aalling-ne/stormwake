'use strict';
// ---------------------------------------------------------------------------
// Operation Hive (Act IV, mission 25): back in Republic territory after
// Skarnfjord. The Bureau's drone carriers have been gutting the rail yards
// behind the front, and the Kessel yard feeds the whole northern army.
// Defend it.
//
// The yard: engine sheds, fuel tanks, ammunition trains and signal towers
// along miles of sidings. Drone carriers fly in and release a flock on one
// of them (shoot the carrier down before it gets there); saboteurs creep up
// and plant charges (kill them before the marker closes); bombers and
// lancers come too. Gyrfalcon makes passes in his Vossberg jet, shooting at
// you, until his command orders him off; his last pass is a salute, and he
// promises a rematch, with something new to show off.
// The main yard: the camera stops over the hump and the roundhouse, and you
// hold it against everything they send. Then the Hive comes over it.
// Boss: the Hive, a drone carrier airship. Four bays launch flocks that swing
// out wide; four ground-targeting pods aim them at the yard, and every pod you
// burn sends more of them after you instead (all of them, once the last is
// gone). Two flank guns; the control core on its spine takes full damage, its
// armored envelope very little. Below half it comes lower and launches faster.
// ---------------------------------------------------------------------------

const HV = {
  YARD0: 2300, GYR: 4250, YARD2: 7300, HOLD: 9800,
  SAP_PLANT: 5.0, HOLD_T: 52, PARA: 6,
  HULL: 2900, POD: 330, GUN: 270, Y: 290,
  DROVER_T: 2.6,
  LAUNCH: [12, 14.5],  // seconds between one bay's launches (four bays, in turn)     // seconds from a carrier's marker going up to its flock going
};
HV.GEN_END = HV.HOLD + 1500;
const HV_STOPS = [[-1e9, [88, 84, 66]], [HV.YARD0 - 300, [82, 79, 66]], [HV.HOLD - 200, [78, 76, 66]], [1e9, [78, 76, 66]]];
// siding lots: [d0, d1, x0, x1]
const HV_YARDS = [
  [2300, 3200, 30, 262], [2500, 3300, 338, 570], [3500, 4400, 338, 570], [3700, 4500, 30, 262],
  [5000, 5900, 30, 262], [5200, 6000, 338, 570], [6200, 7100, 338, 570], [6400, 7200, 30, 262],
  [7400, 8300, 30, 262], [7400, 8400, 338, 570], [8600, 9500, 30, 262], [8600, 9500, 338, 570],
  [HV.HOLD + 40, HV.HOLD + 900, 20, 580],
];

// what of ours stands in the sidings: [kind, x, d]
const HV_FRIENDS = [
  ['yammo', 96, 2650], ['ytower', 430, 2560], ['yfuel', 200, 3000], ['yammo', 470, 3850], ['yshed', 150, 4150],
  ['yfuel', 100, 5350], ['yammo', 470, 5600], ['ytower', 220, 5850], ['yshed', 450, 6550], ['yammo', 120, 6800],
  ['yfuel', 470, 7750], ['yammo', 120, 8000], ['yshed', 150, 8900],
  ['yround', 300, HV.HOLD + 400], ['yfuel', 96, HV.HOLD + 290], ['yammo', 504, HV.HOLD + 310], ['ytower', 200, HV.HOLD + 170],
];
const HV_SAPS = [[140, 2900], [420, 3700], [360, 5500], [250, 6700], [380, 7900], [330, 9000]];      // and where saboteurs come in
// how much ground each takes up, across and along
const HV_PLOT = { yfuel: [34, 26], yshed: [32, 46], yammo: [18, 54], ytower: [20, 22], yround: [70, 62] };
const HV_STREETS = [3400, 7272, 8488];      // the roads across the line, besides the towns' own

// Kessel: farmland along the line, then siding after siding with the depots,
// streets and level crossings between them, up to the roundhouse
function generateHive(seed) {
  const TT = HV.HOLD + 330;       // the turntable, in front of the roundhouse
  const { m, R, T } = northLand(seed, {
    salt: 0x41fe2025, stops: HV_STOPS, end: HV.GEN_END, shade: shadeHive, paint: paintHive,
    road: { x: 206, amp: 12, to: 2176 }, cover: () => 0, wood: () => 0,
  }), { prop, patch, link } = T, road = d => m.roadX(d);
  link('road', 20, road(2166), 2166, -70, 2176);
  m.yards = HV_YARDS;
  for (const [k, x, d] of HV_FRIENDS) { const [w, l] = HV_PLOT[k]; T.claim(x, d, w, l); patch(k === 'yammo' ? 'gravel' : 'concrete', x - w - 4, x + w + 4, d - l - 4, d + l + 4, { c: 4, n: 3, seed: d % 9 }); }

  // ---- the sidings: points off the main line at the south end of each yard ----
  m.leads = []; m.buffers = []; m.tracks = [{ x: () => 300, d0: -240, d1: TT - 26 }];
  const cut = (x, d0, d1) => {      // a siding stops short of a building, and goes on past it
    const hits = HV_FRIENDS.filter(([k, fx, fd]) => Math.abs(fx - x) < HV_PLOT[k][0] + 9 && fd + HV_PLOT[k][1] > d0 && fd - HV_PLOT[k][1] < d1).sort((p, q) => p[2] - q[2]);
    let e = d0;
    for (const [k, , fd] of hits) { const l = HV_PLOT[k][1] + 9; if (fd - l - e > 40) { m.tracks.push({ x: () => x, d0: e, d1: fd - l }); m.buffers.push([x, fd - l, 1]); } e = Math.max(e, fd + l); if (e > d0 + 1) m.buffers.push([x, e, -1]); }
    if (d1 - e > 40) { m.tracks.push({ x: () => x, d0: e, d1 }); if (d1 < HV.HOLD + 800) m.buffers.push([x, d1, 1]); }
  };
  for (const [a, b, x0, x1] of HV_YARDS) {
    const main = b > HV.HOLD, xs = []; for (let x = x0 + 26; x < x1 - 12; x += 46) if (Math.abs(x - 300) > 30) xs.push(x);
    for (const s of [-1, 1]) {
      const own = xs.filter(x => (x - 300) * s > 0).sort((p, q) => (p - q) * s); if (!own.length) continue;
      const far = own[own.length - 1], L = { ax: 300, ad: a - 26, bx: far, bd: a + 26 + own.length * 26, s };
      m.leads.push(L);
      for (const x of own) cut(x, lerp(L.ad, L.bd, (x - L.ax) / (L.bx - L.ax)), main ? HV.GEN_END + 300 : b - 6);
    }
    patch(main ? 'gravel' : 'cinder', x0 - 8, x1 + 8, a - 20, b + 6 + (main ? 700 : 0), { c: 14, n: 16 });      // (paler in the main yard, so drones show up over it)
  }
  T.solid(300, TT, 40); prop('turntable', 0, 0, 300, TT);
  const inYard = (x, d, r) => HV_YARDS.some(([a, b, x0, x1]) => x > x0 - r && x < x1 + r && d > a - 26 - r && (b > HV.HOLD || d < b + r));
  m.reserve = (x, d, r) => Math.abs(x - 300) < 13 + r || inYard(x, d, r) || m.leads.some(l => segDist(l, x, d) < 10 + r) || m.crossings.some(q => Math.abs(d - q) < 12 + r);

  // ---- streets across the line ----
  m.crossings = HV_STREETS.slice();
  for (const d of HV_STREETS) link('road', 20, d === 3400 ? 60 : -70, d, W + 70, d);
  link('road', 16, 60, 3400, -70, 3330);
  // Kessel and Kessel Junction, a street or three of railwaymen's terraces
  const off = (x, d, r) => Math.abs(x - 300) < 16 + r || inYard(x, d, r) || m.leads.some(l => segDist(l, x, d) < 12 + r);
  for (const [a, b, xs] of [[4520, 4920, 0], [4430, 5140, 1], [9520, 9790, 0], [9520, 9790, 1]]) terraceStreets(m, R, T, { d0: a, d1: b, xa: () => (xs ? 324 : -50), xb: () => (xs ? W + 50 : 276), join: '', ruin: 0.2, more: off });
  for (const l of m.links.filter(l => l.kind === 'setts' && l.ax < 0)) if (m.links.some(q => q.kind === 'setts' && q.ax > 300 && Math.abs(q.ad - l.ad) < 20)) { const q = m.links.find(q => q.kind === 'setts' && q.ax > 300 && Math.abs(q.ad - l.ad) < 20); link('setts', 15, l.bx, l.bd, q.ax, q.ad); m.crossings.push((l.ad + q.ad) / 2); }

  // ---- depots in the ground between the yards ----
  const lot = (x0, x1, d0, d1, nb = 3, ns = 8) => fillLot(m, R, T, { x0, x1, d0, d1 }, ['goods', 'stage', 'longshed', 'heap', 'goods', 'office', 'crane', 'coke'], ['wagon', 'crates', 'lorry', 'drum', 'mast', 'hut', 'lorry', 'car', 'shed'], nb, ns, (x, d, r) => m.reserve(x, d, r) || HV_STREETS.some(q => Math.abs(d - q) < 14 + r));
  for (const L of [[6, 278, 2210, 2290], [322, 594, 2190, 2460], [6, 278, 3216, 3666], [322, 594, 3310, 3470], [322, 594, 4410, 4440], [6, 278, 5915, 6360], [322, 594, 6010, 6170], [6, 278, 7210, 7370], [322, 594, 7110, 7370], [6, 278, 8310, 8570], [322, 594, 8410, 8570]]) lot(...L, Math.max(1, Math.round((L[3] - L[2]) * 0.018)), Math.round((L[3] - L[2]) * 0.05));
  // signal boxes at the points, lamps down the sidings, sheds along the edges
  for (const [a, b, x0] of HV_YARDS) { const s = x0 < 300 ? 1 : -1; T.build('signalbox', 0, 0, 300 + s * 25, a - 46, 11, 13, -2, (x, d, r) => m.crossings.some(q => Math.abs(d - q) < 10 + r) || m.leads.some(l => segDist(l, x, d) < 6 + r)); }
  for (const t of m.tracks.slice(1)) for (let d = t.d0 + R.range(60, 160); d < t.d1 - 30; d += R.range(210, 330)) if (T.isFree(t.x(d) + 23, d, 5) && Math.abs(t.x(d) + 23 - 300) > 18) prop('lampmast', 0, 0, t.x(d) + 23, d);
  for (let d = HV.YARD0; d < HV.GEN_END; d += R.range(60, 120)) for (const x of [8, 592]) { const [k, vs, w, l] = PLANT[R.pick(['shed', 'crates', 'drum', 'hut', 'lorry', 'mast'])]; T.build(k, R.int(0, vs - 1), 0, x, d, w, l, 0, (px, pd, r) => m.crossings.some(q => Math.abs(pd - q) < 14 + r)); }
  // rakes of wagons standing on the tracks, clear of what has to be defended
  for (const t of m.tracks.slice(1)) for (let d = t.d0 + 40; d < Math.min(t.d1 - 24, HV.GEN_END);) {
    if (R.chance(t.d1 > HV.HOLD ? 0.7 : 0.45)) { d += R.range(70, 190); continue; }
    const v = R.int(0, 3), n = R.int(2, 7); for (let i = 0; i < n && d < t.d1 - 20; i++, d += 37) prop('wagon', R.chance(0.8) ? v : R.int(0, 3), 0, t.x(d), d);
    d += R.range(40, 130);
  }
  for (let i = 0; i < 11; i++) prop('wagon', i === 10 ? 0 : [1, 1, 3, 3, 2][i % 5], 0, 300, 1130 + i * 37);

  // ---- the farms south of the yards ----
  const nv = m.props.length, dry = (x, d, r) => Math.abs(x - 300) > 17 + r && d < 2150 && !m.onRoad(x, d, r) && T.isFree(x, d, r) && !T.onLink(x, d, r);
  landVillage(m, R, T, { x: road, a: () => 0, v0: 380, v1: 1010, sides: [-1], church: { s: -1, v: 700, k: 1 }, fits: (x, d, r) => x > 6 });
  m.grids = [parcelGrid(R, { x: road, s: -1, d0: -120, d1: 2140, u0: 19, n: 3, gaps: [[370, 1020]] }), parcelGrid(R, { x: () => 300, s: 1, d0: -120, d1: 2140, u0: 17, n: 3 }), parcelGrid(R, { x: road, s: 1, d0: -120, d1: 2140, u0: 15, n: 1, long: [150, 260], max: d => 300 - road(d) - 17, type: () => R.pick(['pasture', 'rough', 'hay', 'stubble', 'greens']) })];
  for (const [s, v] of [[1, 640], [1, 1580], [-1, 1480]]) { const G = m.grids[s > 0 ? 1 : 0], q = G.cols[0].ps.find(q => v >= q.v0 && v < q.v1); if (q && q.type !== 'village' && s < 0) landFarm(m, R, T, G, q, () => 0); }
  dressParcels(m, R, m.grids, (x, d, r) => !dry(x, d, r));
  for (let d = -100; d < 2140; d += 58) if (T.isFree(278, d, 5)) prop('telepole', 0, 0, 279, d);

  // ---- weeds, thorn and saplings along the fences; the flyers' bombs ----
  for (let d = 2150; d < HV.GEN_END; d += 15) for (let x = -8; x < W + 10; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6); if (inYard(X, D, 4) && !R.chance(0.04)) continue;
    if (R.chance(0.24) && Noise.at(X / 2.2 + 9, D / 2.2) > 0.46 && Math.abs(X - 300) > 15 && T.isFree(X, D, 6) && !T.onLink(X, D, 5) && !m.tracks.some(t => D > t.d0 - 10 && D < t.d1 + 10 && Math.abs(t.x(D) - X) < 14) && !m.leads.some(l => segDist(l, X, D) < 14)) prop(R.chance(0.4) ? 'bush' : 'oak', R.int(0, 3), 0, X, D);
    const q = m.props[m.props.length - 1]; if (q && q.k === 'oak' && q.r === undefined) q.r = R.range(4, 8);
  }
  for (const q of m.props) if (q.k === 'oak') q.m = R.pick(['rust', 'dryleaf', 'dryleaf', 'leafC', 'thorn']);
  for (let i = 0; i < 64; i++) { const x = R.range(20, W - 20), d = R.range(HV.YARD0, HV.HOLD - 60), r = R.range(7, 17); if (T.isFree(x, d, r) && !m.crossings.some(q => Math.abs(d - q) < r + 14) && Math.abs(x - 300) > r + 14 && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2)) { m.craters.push({ x, d, r, wet: R.chance(0.3) }); if (R.chance(0.3)) prop('rubble', R.int(0, 9), R() * 3, x + r + 6, d - 4); } }
  m.props = m.props.filter(q => (q.k !== 'wagon' && q.k !== 'oak' && q.k !== 'lampmast') || HV_SAPS.every(([x, d]) => dist2(x, d, q.x, q.d) > 34 ** 2));
  m.props = m.props.filter(q => q.k !== 'wagon' || m.craters.every(k => dist2(k.x, k.d, q.x, q.d) > (k.r + 14) ** 2));
  return northDone(m, T);
}
function* shadeHive(c) {
  yield* northShade(c, {
    green: true,
    ground(P, o, x, d, n, gr, z) {
      if (d > 2150 + (n - 0.5) * 60) worksGround(P, o, x, d, n, gr);
      else { const w = Noise.at(x / 4 + c.m.oy, d / 4) + (n - 0.5) * 0.3; P.set(o, w > 0.52 ? [128 + z, 117 + z, 82 + z] : [106 + z, 102 + z, 64 + z]); }
    },
  });
}
function paintHive(g, c) {
  const { m, d0, d1, near } = c;
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 16);
  g.strokeStyle = 'rgba(160,156,141,0.45)'; g.lineWidth = 2; g.setLineDash([10, 12]);
  for (const s of HV_STREETS) if (near(s, 20)) { for (const [a, b] of [[62, 276], [324, W + 40]]) { g.beginPath(); g.moveTo(a, -s); g.lineTo(b, -s); g.stroke(); } }
  g.setLineDash([]);
  for (const l of m.leads) if (l.ad < d1 + 40 && l.bd > d0 - 40) {
    const s = l.s, pts = [[l.ax, l.ad - 34], [l.ax + s * 3, l.ad - 6]]; for (let t = 0.08; t < 0.96; t += 0.08) pts.push([lerp(l.ax, l.bx, t), lerp(l.ad, l.bd, t)]);
    pts.push([l.bx - s * 3, l.bd + 3], [l.bx, l.bd + 24]); drawTrack(g, pts);
  }
  for (const [x, d] of m.buffers) if (near(d, 12)) drawBuffer(g, x, d);
  return g2 => Kit.paint(g2, m.props, d0, d1, 160);
}

// ---------------------------------------------------------------------------
// The yard: what you defend (friendlies: only marked attacks hurt them)
// ---------------------------------------------------------------------------
Object.assign(FRIEND_TYPES, {
  yfuel:  { spr: 'hvFuel', hp: 100, r: 22, size: 30 },
  yshed:  { spr: 'hvShed', hp: 100, r: 26, size: 30, wreck: 26 },
  yammo:  { spr: 'hvAmmo', hp: 100, r: 22, size: 26, wreck: 24 },
  ytower: { spr: 'hvTower', hp: 100, r: 15, size: 22 },
  yround: { spr: 'hvRound', hp: 100, r: 38, size: 40, wreck: 40 },
});

// ---------------------------------------------------------------------------
// Saboteurs: a team on foot. They make for the nearest building of ours and
// plant a charge; the marker counts it down. Kill them first.
// ---------------------------------------------------------------------------
GROUND_TYPES.hsap = { spr: 'hvSappers', hp: 10, r: 11, score: 400, credits: 90, size: 16, update: updateSappers };

function updateSappers(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.sy < 50 || o.sy > H - 60 || G.state !== 'play') return false;
  let f = o.goal;
  if (!friendAlive(f)) {
    f = o.goal = null;
    let bd = 320 * 320;
    for (const q of G.friends) {
      if (!friendAlive(q) || !q.active) continue;
      const dd = dist2(q.x, q.d, o.x, o.d);
      if (dd < bd) { bd = dd; f = o.goal = q; }
    }
    if (!f) return false;
  }
  const dx = f.x - o.x, dd = f.d - o.d, l = Math.hypot(dx, dd);
  if (!o.strike) {
    if (l > f.def.r + 12) { o.x += dx / l * 26 * dt; o.d += dd / l * 26 * dt; o.rot = headingOf(dx, -dd); }
    else {
      o.strike = addStrike('plant', o, f, { dmg: STRIKE_KILL, dur: HV.SAP_PLANT / G.diff, timed: true });
      if (!G.flags.hvSap) { G.flags.hvSap = true; G.later(0.3, () => G.say('tinker', "Saboteurs in the yard, Lead! They're planting charges! Get them before the timer runs out!", 'tip')); }
    }
  } else if (!o.strike.done && o.strike.t >= o.strike.dur) {
    o.strike.done = true;
    const [x, y] = friendXY(f);
    explosion(x, y, 40, { ground: true });
    hurtFriend(f, STRIKE_KILL);
    killGround(o, true);
  }
  return false;
}

// a team dropped in by parachute: the canopy comes down, and they're on the ground
function hvChute(G, x, d) {
  G.hvChutes.push({ x, d, t: 0 });
}
function updateHvChutes(G, dt) {
  for (const c of G.hvChutes) {
    c.t += dt;
    if (c.t >= 1.8 && !c.down) {
      c.down = true;
      G.ground.push(makeGround('hsap', c.x, c.d, { tag: 'sappers', active: true }));
    }
  }
  if (G.hvChutes.some(c => c.down)) G.hvChutes = G.hvChutes.filter(c => !c.down);
}
function drawHvChutes(ctx, G) {
  for (const c of G.hvChutes) {
    const k = c.t / 1.8, y = groundY(c.d) - 70 * (1 - k), s = 1.25 - 0.45 * k;
    drawSpr(ctx, SPR.hvChute, c.x, y, Math.sin(c.t * 3) * 0.15, s);
  }
}

// the plane that drops them: shoot it down first and nobody lands
function hvParadrop(G, side) {
  if (G.state !== 'play') return;
  // (low enough that the canopies come down in view, clear of the radio panel)
  const L = side < 0, y0 = rand(210, 280);
  const xs = L ? [-80, W + 120] : [W + 80, -120];
  // a stick of teams, one after another across the yard
  const dropAt = Array.from({ length: HV.PARA }, (_, k) => 0.2 + k * 0.58 / (HV.PARA - 1) + rand(-0.025, 0.025));
  const e = spawnAir('hvraven', t => [lerp(xs[0], xs[1], t / 6), y0 + 30 * Math.sin(t)], { drops: HV.PARA, dropAt });
  e.ai = hvDropAI; e.rot = L ? Math.PI / 2 : -Math.PI / 2;
  if (!G.flags.hvDrop) { G.flags.hvDrop = true; G.later(1.2, () => G.say('tinker', "Transport crossing low, Lead! Paratroopers! Get it before it's over the yard!", 'tip')); }
}
// shot down before it dropped: those teams never land
AIR_TYPES.hvraven = Object.assign({}, AIR_TYPES.raven, {
  hp: 80, faceDown: false, noDrop: true,
  onKill: e => { for (let k = 0; k < e.drops; k++) Game.objectiveHit('sappers'); },
});
function hvDropAI(e, dt) {
  const G = Game;
  const [nx, ny] = e.path(e.t);
  e.rot = headingOf(nx - e.x, ny - e.y);
  e.x = nx; e.y = ny;
  const u = e.t / 6;
  while (e.drops > 0 && u >= e.dropAt[e.dropAt.length - e.drops]) {
    e.drops--;
    if (G.state === 'play' && e.x > 40 && e.x < W - 40) hvChute(G, e.x, G.rcam + H - e.y);
    else G.objectiveHit('sappers');
  }
  if (e.t > 6.2) e.dead = true;
}

// ---------------------------------------------------------------------------
// Drone carriers: fat, slow planes with a flock in the hold. Each one marks a
// building, flies in over it and lets the flock go; shot down first, the
// drones go down with it.
// ---------------------------------------------------------------------------
AIR_TYPES.drover = {
  spr: 'hvDrover', hp: 110, r: 26, score: 1500, credits: 280, size: 44, noFire: true, big: true, noGlow: true,
  hull: [[0, -30], [8, -20], [12, 0], [44, 8], [44, 14], [12, 16], [10, 26], [0, 28]],
};

function spawnDrover(w = {}) {
  const G = Game;
  // (while the yard scrolls by, only buildings high enough to still be in
  // view when the marker closes)
  const t = w.target || pickStrikeTarget(W / 2, 0, { kinds: ['ground'], minY: 160, maxY: G.scroll > 10 ? 430 : H - 110 });
  if (!t) {
    // (it waits for the next building to come into reach)
    if ((w.tries || 0) < 25) G.later(0.4, () => { if (G.state === 'play') spawnDrover(Object.assign({}, w, { tries: (w.tries || 0) + 1 })); });
    else G.objectiveHit('drovers');   // nothing left in reach for it: it never comes
    return;
  }
  const x0 = clamp(t.sx + (w.off ?? rand(-110, 110)), 70, W - 70);
  const e = spawnAir('drover', () => [x0, -60], { ai: droverAI, tgt: t, vx: 0, vy: 80, rot: Math.PI, tag: 'drovers', drop: w.drop || null, side: x0 < 300 ? -1 : 1, off: x0 - t.sx });
  e.x = x0; e.y = -60;
  e.strike = addStrike('carry', e, t, { dmg: STRIKE_KILL, dur: HV.DROVER_T / G.diff, timed: true });
  if (!G.flags.hvDrover) { G.flags.hvDrover = true; G.later(1.0, () => G.say('varga', "Drone carrier, Kestrel! It'll let its flock go over that building. Bring it down before it gets there!", 'tip')); }
}
WAVE_TYPES.drover = (w, at) => (w.n ? Array.from({ length: w.n }) : [0]).forEach((_, i) => at(i * (w.gap || 1.6), () => spawnDrover(i ? Object.assign({}, w, { drop: null }) : w)));

function droverAI(e, dt) {
  const G = Game;
  if (!e.released) {
    if (!friendAlive(e.tgt)) { e.released = true; if (e.strike) e.strike.done = true; }
    else {
      // in over its building (keeping station as the ground moves), then
      // the flock goes when the marker closes
      const [tx, ty] = friendXY(e.tgt);
      e.off = approach(e.off, 0, 30, dt);
      const hx = clamp(tx + e.off, 70, W - 70), hy = Math.max(110, ty - 190);
      const dx = hx - e.x, dy = hy - e.y, l = Math.hypot(dx, dy), sp = Math.min(260, l * 2.2 + G.scroll);
      if (l > 1) { e.x += dx / l * sp * dt; e.y += dy / l * sp * dt; }
      e.rot = turnToward(e.rot, Math.PI, 2 * dt);
      if (e.strike.t >= e.strike.dur) {
        e.released = true; e.strike.done = true;
        hvFlock(e.x, e.y + 24, 6, 'dive', e.tgt);
        Sfx.launch();
      }
    }
  } else {
    // away to its side, climbing back out
    e.vx = approach(e.vx, e.side * 160, 120, dt); e.vy = approach(e.vy, -40, 80, dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 2.5 * dt);
    if (e.x < -90 || e.x > W + 90 || e.y < -90) e.dead = true;
  }
  if (e.y > -20) e.entered = true;
}

// a flock let go at (x, y): 'dive' on a building of ours, or 'harass' you.
// swing (-1 or 1): out sideways first, round in a wide arc, then in
function hvFlock(x, y, n, mode, target, swing, life) {
  const flock = { mode, target: target || null, t: 0, life: life || rand(9, 12) };
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(60, 140);
    const e = spawnAir('mite', () => [x, y], {
      ai: miteAI, flock, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 40, rot: Math.PI, orb: rand(0, TAU), orbR: rand(130, 200), fireT: rand(1.5, 4), drop: null, dmg: 20,
    });
    e.x = x + rand(-12, 12); e.y = y + rand(-10, 10);
    if (swing) {
      e.vx = swing * rand(170, 250); e.vy = rand(-70, 10); e.rot = headingOf(e.vx, e.vy);
      e.swing = { x: clamp(x + swing * rand(170, 240), 24, W - 24), y: clamp(y - rand(30, 110), 40, H - 220), t: rand(1.0, 1.4) };
    }
  }
}

// ---------------------------------------------------------------------------
function placeHive(m, seed) {
  const R = makeRng(seed ^ 0x41fe77);
  const { list, add, reserve, finish } = groundPlacer(m);
  const yard = (kind, x, d) => { const f = makeFriend(kind, x, d, { tag: 'yard' }); list.push(f); reserve(x, d, f.def.r + 8); return f; };
  const sap = (x, d) => add('hsap', x, d, { tag: 'sappers' });

  for (const [k, x, d] of HV_FRIENDS) yard(k, x, d);
  // --- saboteurs: the outer sidings, the middle yard, the inner sidings
  for (const [x, d] of HV_SAPS) sap(x, d);
  return finish();
}

// ---------------------------------------------------------------------------
function hiveScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });
  const dive = (d, n = 6) => fn(d, G => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['ground'], minY: 220, maxY: H - 110 }); if (t) hvFlock(clamp(t.sx + rand(-80, 80), 60, W - 60), -30, n, 'dive', t); });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Welcome home. The Bureau's drone carriers have been gutting our rail yards behind the front, and the Kessel yard feeds the whole northern army. Command wants it held.");
  brief(40, 'tinker', "Our own side of the line for once. Feels strange, Lead.");
  brief(50, 'junoS', "Wren flight's with you, Kestrel. Two of Petrel's old Gannets: slow, but four guns apiece.");
  brief(60, 'junoS', "Remember what you're flying, Kasza. Anything they put up today will outrun a Gannet. No risks.");
  brief(70, 'pipX', "No risks. Copy, Wren Lead.");
  wave(900, { type: 'cross', left: true, n: 5 });
  wave(1300, { type: 'swarm', n: 8, x: 300 });
  wave(1700, { type: 'sabre', xs: [180, 420] });
  wave(2100, { type: 'uturn', left: false, n: 6 });
  // the outer sidings
  wave(2450, { type: 'drover' });
  chat(2650, 'enemy', 'Nordheim to all carriers: the Kessel yard. Burn it.');
  wave(2900, { type: 'kite', xs: [200, 400] });
  dive(3150);
  wave(3350, { type: 'strike', kind: 'bomber', minY: 200, maxY: 520 });
  wave(3300, { type: 'drover' });
  wave(3600, { type: 'drover' });
  wave(3750, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(3950, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(4450, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });

  // Gyrfalcon, on his way to the front: he takes a shot at you, and his own
  // command calls him off
  // (from here the passes and the radio run on cue, each line after the
  // last: his second pass comes once he's been told to go, his last once
  // he's been told off for it)
  fn(HV.GYR, G => hvGyrPass(G, 0));
  brief(HV.GYR + 480, 'varga', "Kestrel, Wren flight, do not chase him. Dodge him and stay on the yard. If this yard goes, the northern army goes hungry.");
  fn(HV.GYR + 490, G => hvRadioSeq(G, [
    // (if Pip went after him: Gyrfalcon sends him home, and he goes)
    ...(G.hvPipChased ? [['ace', "A Gannet, chasing me? Go home, little one. Today is not your day."]] : []),
    ['enemy', 'Falcon One, Nordheim. Your wing is waiting at the Kessel line. You will not engage the Republic pilot.'],
    ['ace', "Nordheim, it's Kestrel. Two minutes, that's all I need—"],
    ['enemy', 'Negative. The Kessel line, Falcon One. Now.'],
  ], () => hvGyrPass(G, 1)));
  wave(5300, { type: 'drover' });
  dive(5800);
  wave(6000, { type: 'drover' });
  wave(6300, { type: 'drover' });
  wave(6450, { type: 'sabre', xs: [150, 300, 450] });
  wave(6800, { type: 'strike', kind: 'bomber', minY: 200, maxY: 520 });
  wave(7000, { type: 'kite', xs: [160, 440] });

  // the inner sidings
  wave(7200, { type: 'drover' });
  wave(7450, { type: 'drover' });
  wave(7550, { type: 'hover', xs: [180, 420], drop: 'repair' });
  dive(7900, 7);
  wave(8100, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(8350, { type: 'drover' });
  wave(8450, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(8650, { type: 'cross', left: false, n: 6 });
  wave(9000, { type: 'swarm', n: 8, x: 200 });
  chat(9250, 'enemy', 'Nordheim to all carriers: the hump yard and the roundhouse. Everything you have.');
  fn(HV.HOLD, G => hvHold(G));
  return S.sort((a, b) => a.d - b.d);
}

const HIVE_OBJECTIVES = [
  { id: 'yard', label: 'Hold the Kessel yard', bonus: 500, protect: true, total: 17, need: 11, hud: 'YARD' },
  { id: 'drovers', label: 'Shoot down the drone carriers', bonus: 400, total: 14, need: 10 },
  { id: 'sappers', label: 'Stop the saboteurs', bonus: 350, total: 18, need: 12 },
];
const HIVE_ZONES = [
  [0, 'South of Kessel'], [HV.YARD0, 'The Kessel yard'], [HV.YARD2, 'The inner sidings'], [HV.HOLD - 200, 'The hump yard'],
];

// ---------------------------------------------------------------------------
// Gyrfalcon: three passes, in his Vossberg jet, untouchable. The first two
// are attack runs, warned like his tracked passes (the second after he's been
// ordered off); the last, from behind, is a salute.
// ---------------------------------------------------------------------------
const HV_GYR_PATHS = [
  { P0: [-80, 120], P1: [300, 330], P2: [W + 80, 60], dur: 2.0, side: 'left',
    shots: [[0.16, 'missiles'], [0.28, 'flak'], [0.4, 'burst'], [0.52, 'stick'], [0.64, 'fan'], [0.76, 'missiles']] },
  { P0: [W + 80, 260], P1: [300, 180], P2: [-80, 300], dur: 2.2, side: 'right',
    shots: [[0.18, 'missiles'], [0.27, 'flak'], [0.36, 'burst'], [0.45, 'stick'], [0.54, 'fan'], [0.63, 'flak'], [0.73, 'missiles'], [0.84, 'burst']] },
  // the last: up from behind you, slow, alongside, a waggle, then away north
  { P0: [170, H + 80], P1: [230, 420], P2: [360, -80], dur: 4.2, waggle: true },
];
const HV_GYR_WARN = 1.6;
function hvGyrPass(G, i) {
  if (G.state !== 'play') return;
  if (!G.flags.hvGyrTheme) { G.flags.hvGyrTheme = true; Sfx.music('gyrfalcon', { bar: true }); }
  const P = HV_GYR_PATHS[i];
  if (P.shots) { G.aceWarn = { P, side: P.side, t: 0, dur: HV_GYR_WARN, hvPass: i }; Sfx.warn(); }
  else hvGyrLaunch(G, i);
}
function hvGyrLaunch(G, i) {
  const P = HV_GYR_PATHS[i];
  spawnAir('ace', bezPath(P.P0, P.P1, P.P2, P.dur), {
    ai: hvGyrAI, draw: aceDraw, dur: P.dur, shots: [], si: 0, hvShots: P.shots || [], hsi: 0, first: false, trailT: 0, flareCD: 0, burst: 0, burstT: 0,
    rot: headingOf(P.P1[0] - P.P0[0], P.P1[1] - P.P0[1]), bank: 0, vx: 0, vy: 0, invuln: true, waggle: P.waggle, pass: i,
    // after the second, his command tells him off, he goes, and he comes back past once more
    onExit: i === 1 ? () => hvRadioSeq(G, [
      ['enemy', 'Falcon One! That was a direct order!'],
      ['ace', "Only saying goodbye, Nordheim. I'm on my way."],
    ], () => hvGyrPass(G, 2), 0.8) : null,
  });
  Sfx.flyby();
  // (with Wren flight along, Pip says it for her)
  if (i === 0 && !hvWrenOn(G)) G.later(1.4, () => G.say('tinker', "That was Gyrfalcon, Lead! He's shooting at us!", 'talk'));
  if (i === 0) hvPipChase(G, P);
  if (i === 2) G.later(1.8, () => G.say('ace', "Kestrel. They keep us both on short leashes, don't they? Next time there won't be one. And I'll have something new to show you.", 'talk'));
}
// ---------------------------------------------------------------------------
// Wren flight: Juno and Pip in two of Petrel's old Gannets (their Shrikes are
// still waiting on engines), in the slots off your other side like Three and
// Four later. On Gyrfalcon's first run Pip opens the throttle after him, and
// the old Gannet gains on the formation only slowly; he holds out ahead until
// Juno calls him back, then drops back into his slot just as slowly. They peel
// off for home once Gyrfalcon has gone, or as the hold starts at the latest
// (Gannets can't hover).
// ---------------------------------------------------------------------------
function hvWrens(G) {
  G.hvWren = [['gannetJ', 96, 46], ['gannetP', 160, 90]].map(([spr, ox, oy], i) => flightJet({
    spr, ox, oy, i, x: G.player.x + ox, y: H + 90 + i * 50, state: 'join', v: 260, turn: 2.6,
    gun: { rate: 0.13, dmg: 1, lane: 18, pair: 4 },
  }));
}
const hvWrenOn = G => G.hvWren && G.hvWren.every(f => G.flights.includes(f) && (f.state === 'form' || f.state === 'join'));
function hvPipChase(G, P) {
  if (!hvWrenOn(G)) return;
  const f = G.hvWren[1];
  G.later(0.9, () => {
    if (G.state !== 'play' || !hvWrenOn(G)) return;
    G.hvPipChased = true;
    G.say('pipX', "That's him! He's the one who got Petrel! I'm going after him!", 'brief');
    // out ahead, toward the side Gyrfalcon left by
    const tx = clamp(W / 2 + (P.P2[0] < W / 2 ? -150 : 150), 70, W - 70), ty = 150;
    let order = null;
    f.state = 'steer'; f.chaseT = 0;
    f.steer = (f, dt) => {
      f.chaseT += dt;
      // back once Juno's order is (most of the way) out
      const heard = order && (G.radio.cur === order ? order.t > order.dur * 0.75 : !G.radio.queue.includes(order));
      if (heard || f.chaseT > 16 || G.state !== 'play') {
        f.backT = 0;
        f.steer = (f, dt) => {
          f.backT += dt;
          const [sx, sy] = flightSlot(f);
          const gx = clamp(sx, 26, W - 26), gy = clamp(sy, 100, H - 30);
          hvGannetDrift(f, gx, gy, 85, dt);
          if (dist2(f.x, f.y, gx, gy) < 24 * 24 || f.backT > 14) f.state = 'form';
        };
        return;
      }
      hvGannetDrift(f, tx, ty, 62, dt);
    };
    G.later(1.3, () => { if (G.state === 'play') order = G.say('junoS', "Kasza! Negative! Get back on my wing!", 'brief'); });
  });
}
// A Gannet gaining on (or falling back to) the formation: no faster than
// vmax across the screen, easing in and out, nose a touch into the turn.
function hvGannetDrift(f, tx, ty, vmax, dt) {
  const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy);
  const sp = Math.min(vmax, d * 0.9), k = 1 - Math.exp(-1.6 * dt);
  f.vx = lerp(f.vx, d > 1 ? dx / d * sp : 0, k); f.vy = lerp(f.vy, d > 1 ? dy / d * sp : 0, k);
  f.x += f.vx * dt; f.y += f.vy * dt;
  f.rot = turnToward(f.rot, clamp(f.vx / 260, -0.25, 0.25), 1.5 * dt);
  f.bank = lerp(f.bank, clamp(f.vx / 110, -1, 1), 1 - Math.exp(-4 * dt));
}
// (once Gyrfalcon's gone: they're at bingo fuel; quick: the hold has started first)
function hvWrensHome(G, quick = false) {
  if (G.hvWrenHome || !G.hvWren || !G.hvWren.some(f => G.flights.includes(f))) return;
  G.hvWrenHome = true;
  const go = () => {
    for (const f of G.hvWren) {
      if (!G.flights.includes(f)) continue;
      const s = f.x < G.player.x ? -1 : 1;
      f.state = 'course'; f.v = 240; f.turn = 2.2; f.gun = null; f.rot = 0;
      f.wp = [[clamp(f.x + s * 110, 30, W - 30), f.y - 150], [clamp(f.x + s * 150, 30, W - 30), H + 220]];
    }
  };
  // (she waits for a clear channel, so Gyrfalcon's goodbye plays out whole; they turn
  // for home as she says so, not before)
  let msg = null, t = 0;
  const wait = () => {
    if (G.state !== 'play') return;
    if (!msg) {
      t += 0.15;
      if (((G.radio.cur && G.radio.cur.kind !== 'stock') || G.radio.queue.some(m => m.kind !== 'stock')) && t < 9) { G.later(0.15, wait); return; }
      msg = G.say('junoS', quick ? "Wren flight's at bingo fuel, Lead. Home we go." : "Bingo fuel, Lead. These old Gannets drink like bombers. Wren flight, home we go.", 'brief');
    }
    if (!msg || G.radio.cur === msg || !G.radio.queue.includes(msg)) go(); else G.later(0.15, wait);
  };
  wait();
}

// Lines said one after another, each once the radio's free and the last has
// played (so nothing else crowds them out; kept, so none times out waiting),
// then `then`.
function hvRadioSeq(G, lines, then, delay = 0) {
  let i = 0, cur = null;
  const live = () => G.state === 'play' && !G.flags.bossAt && !G.hvHoldOn;
  const step = () => {
    if (!live()) return;
    const R = G.radio;
    const story = m => m && m.kind !== 'stock';
    const busy = G.briefActive() || R.queue.some(story) || (story(R.cur) && R.cur.t < R.cur.dur * 0.85) || (cur && R.cur === cur);
    if (busy) { G.later(0.25, step); return; }
    if (i >= lines.length) { if (then) G.later(0.8, () => { if (live()) then(); }); return; }
    const [who, text] = lines[i++];
    cur = G.say(who, text, 'talk');
    G.later(0.25, step);
  };
  G.later(delay, step);
}
// his attack runs: the Vossberg kit (seekers, two flak shells, gun bursts,
// a stick of bombs, a fan)
function hvGyrFire(e, kind) {
  const p = Game.player;
  if (kind === 'flak') {
    flakShell(e.x, e.y, p.x, p.y, 300, 10);
    flakShell(e.x, e.y, clamp(p.x + p.vx * 0.6, 40, W - 40), clamp(p.y + p.vy * 0.6, 100, H - 60), 300, 10);
  } else if (kind === 'burst') { e.burst = 5; e.burstT = 0; }
  else aceFire(e, kind);
}
function hvGyrAI(e, dt) {
  aceFlybyAI(e, dt);
  const G = Game, p = G.player, u = e.t / e.dur;
  while (!e.dead && e.hsi < e.hvShots.length && u >= e.hvShots[e.hsi][0]) {
    const kind = e.hvShots[e.hsi++][1];
    if (G.state === 'play' && p.alive && e.x > 20 && e.x < W - 20 && e.y > 30 && e.y < H - 30) hvGyrFire(e, kind);
  }
  if (e.waggle) e.bank = Math.sin(e.t * 9) * 0.7 * Math.sin(clamp(e.t / e.dur, 0, 1) * Math.PI);
  if (e.dead && e.pass === 2) {
    const G = Game;
    G.later(0.6, () => G.say('tinker', "Something new. Wonderful.", 'talk'));
    G.later(3.0, () => { if (G.state === 'play') hvWrensHome(G); });
    G.later(2.5, () => { if (G.state === 'play' && !G.flags.bossAt) Sfx.music('hive', { bar: true }); });
  }
}

// ---------------------------------------------------------------------------
// The hold: the camera stops over the main yard, and they come at it
// ---------------------------------------------------------------------------
function hvHold(G) {
  if (G.hvHoldOn || G.flags.bossAt) return;
  G.hvHoldOn = { t: 0 };
  G.targetScroll = 0;
  hvWrensHome(G, true);   // (if Wren flight is somehow still here)
  G.showBanner('HOLD THE YARD', 'Everything goes through the hump', 3.2, PC.yellow);
  G.say('varga', "That's the hump yard, Kestrel. Every train for the northern army goes through it. They're coming at it from every side. Hold here.", 'brief');
  // (the attack starts once Varga has finished)
  const go = () => {
    if (G.state !== 'play' || !G.hvHoldOn) return;
    if (G.briefActive()) { G.later(0.3, go); return; }
    G.hvHoldOn.t = 0;
    hvHoldWaves(G);
  };
  G.later(0.5, go);
}
function hvHoldWaves(G) {
  const at = (t, f) => G.later(t, () => { if (G.state === 'play' && G.hvHoldOn) f(); });
  // (the yard's attackers, with fighters coming for you the whole time)
  at(3, () => runWave({ type: 'cross', left: true, n: 6 }));
  at(5, () => runWave({ type: 'drover', n: 2, gap: 1.8 }));
  at(8, () => hvFlock(rand(150, 450), -30, 8, 'harass'));
  at(10, () => runWave({ type: 'sabre', xs: [150, 450] }));
  at(13, () => hvParadrop(G, -1));
  at(16, () => G.say('bram', "Lead, that roundhouse has half my spare parts in it. Just so you know.", 'talk'));
  at(17, () => strikeWave({ kind: 'bomber', minY: 200, maxY: 560 }));
  at(19, () => runWave({ type: 'swarm', n: 10, x: 300 }));
  at(21, () => runWave({ type: 'drover' }));
  at(24, () => runWave({ type: 'kite', xs: [180, 420] }));
  at(26, () => runWave({ type: 'uturn', left: true, n: 6 }));
  at(28, () => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['ground'] }); if (t) hvFlock(clamp(t.sx + rand(-80, 80), 60, W - 60), -30, 7, 'dive', t); });
  at(30, () => hvFlock(rand(150, 450), -30, 8, 'harass'));
  at(31, () => hvParadrop(G, 1));
  at(33, () => runWave({ type: 'sabre', xs: [150, 300, 450] }));
  at(36, () => runWave({ type: 'cross', left: false, n: 6 }));
  at(37, () => runWave({ type: 'drover', n: 2, gap: 2.0 }));
  at(40, () => runWave({ type: 'kite', xs: [150, 450] }));
  at(41, () => runWave({ type: 'hover', xs: [180, 420], drop: 'repair' }));
  at(43, () => runWave({ type: 'swarm', n: 10, x: 200 }));
  at(44, () => strikeWave({ kind: 'lancer', at: ['ground'], xs: [170, 430] }));
  at(46, () => runWave({ type: 'uturn', left: false, n: 6 }));
  at(48, () => runWave({ type: 'transport', x: 440, drop: 'ammoMain' }));
  // then a breath, and the Hive
  const end = () => {
    if (G.state !== 'play' || !G.hvHoldOn) return;
    const busy = G.air.some(a => !a.dead && a.kind !== 'hauler' && a.y > -20) && G.hvHoldOn.t < HV.HOLD_T + 12;
    if (busy) { G.later(0.5, end); return; }
    G.say('enemy', 'Nordheim to Hive. Their fighters are committed over the yard. Come in and finish it.', 'talk');
    G.later(3.0, () => { if (G.state === 'play') { G.hvHoldOn = null; G.startBoss(); } });
  };
  G.later(HV.HOLD_T, end);
}

// ---------------------------------------------------------------------------
// The Hive
// ---------------------------------------------------------------------------
const HV_BAYS = [[-46, -82], [46, -82], [-48, 64], [48, 64]];
const HV_GUNS = [[-64, -8], [64, -8]];
// the ground-targeting pods: two under its chin, two out on pylons (none of
// them sits in the column under another part, so your rounds reach each)
const HV_PODS = [[-36, 122], [36, 122], [-94, 34, true], [94, 34, true]];

function spawnHive(G) {
  const part = (hp, ox, oy, extra) => Object.assign({ hp, max: hp, ox, oy, alive: true, flash: 0, muzzle: 0 }, extra);
  G.boss = {
    impl: HIVE, x: W / 2, y: -330, t: 0, state: 'enter', hp: HV.HULL, maxHp: HV.HULL, flash: 0,
    // (the bays are armored hatches: they never close)
    bays: HV_BAYS.map(([ox, oy], i) => ({ i, ox, oy, launchT: 3 + i * 2.6, door: 0, side: ox < 0 ? -1 : 1 })),
    pods: HV_PODS.map(([ox, oy, pylon], i) => part(HV.POD, ox, oy, { i, pylon: !!pylon })),
    guns: HV_GUNS.map(([ox, oy]) => part(HV.GUN, ox, oy, { rot: Math.PI, fireT: rand(1.5, 2.5), k: 0 })),
    // (it flies high: you pass under it, and your rounds go up into it)
    sway: 0, coreT: 5, coreOpen: 0, ph2: false, noBump: true, dyingT: 0, y0: HV.Y,
  };
  Sfx.flyby();
}
const hvParts = b => [...b.pods, ...b.guns];

const HIVE = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    for (const q of hvParts(b)) { q.flash -= dt; q.muzzle -= dt; }
    if (b.state === 'enter') {
      const u = clamp(b.t / 6, 0, 1);
      b.y = lerp(-330, b.y0, easeOutCubic(u));
      if (u >= 1) { b.state = 'fight'; b.t = 0; }
    } else if (b.state === 'fight') {
      b.sway += dt * (b.ph2 ? 0.32 : 0.24);
      b.y0 = approach(b.y0, b.ph2 ? HV.Y + 36 : HV.Y, 20, dt);
      b.x = W / 2 + 92 * Math.sin(b.sway);
      b.y = b.y0 + 12 * Math.sin(b.t * 0.6);
      if (p.alive && G.state === 'play') hvAttacks(b, dt);
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      b.y += 22 * dt;
      if (chance(dt * 16)) explosion(b.x + rand(-60, 60), b.y + rand(-150, 150), rand(18, 36));
      if (chance(dt * 10)) smokePuff(b.x + rand(-60, 60), b.y + rand(-140, 140), rand(10, 18), { layer: 'high', vy: -30, alpha: 0.6 });
      if (b.dyingT <= 0) {
        for (let k = 0; k < 8; k++) explosion(b.x + rand(-60, 60), b.y + rand(-140, 140), rand(36, 60));
        explosion(b.x, b.y, 140);
        G.whiteout = 0.6; G.shake(24);
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    if (b.hp < b.maxHp * 0.5 && b.state !== 'dying' && chance(dt * 10)) smokePuff(b.x + rand(-40, 40), b.y + rand(-100, 100), rand(8, 13), { layer: 'high', vy: -40, alpha: 0.5 });
    for (const q of b.pods) if (!q.alive && chance(dt * 6)) smokePuff(b.x + q.ox, b.y + q.oy, rand(6, 10), { layer: 'high', vy: -40, alpha: 0.5 });
  },

  // It flies high, and your rounds climb up into it from below: a round
  // anywhere in the column under a bay, a gun or the core (and below its
  // mount) hits the lowest of them, not the envelope in front. Only rounds
  // with nothing above them glance off the armored envelope.
  hit(b, x, y, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return false;
    const dx = x - b.x, dy = y - b.y;
    if ((dx * dx) / (62 * 62) + (dy * dy) / (152 * 152) >= 1 && !hvParts(b).some(q => q.alive && (dx - q.ox) ** 2 + (dy - q.oy) ** 2 < 15 * 15)) return false;
    let best = null, by = -1e9;
    for (const q of hvParts(b)) {
      if (q.alive && Math.abs(dx - q.ox) < 15 && dy > q.oy - 16 && q.oy > by) { best = q; by = q.oy; }
    }
    const coreIn = Math.abs(dx) < 24 && dy > -10 - 26;
    if (coreIn && -10 > by) best = null;
    if (best) { hvPartHit(b, best, dmg); return true; }
    // (shut, the core's iris turns most of it; venting, it's wide open)
    if (coreIn) { this.damage(b, dmg * (b.coreOpen > 0 ? 1.5 : 0.35)); if (b.coreOpen <= 0) Sfx.ping(); return true; }
    this.damage(b, dmg * 0.2); Sfx.ping();
    return true;
  },

  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of hvParts(b)) if (q.alive && Math.hypot(x - b.x - q.ox, y - b.y - q.oy) < r + 14) hvPartHit(b, q, dmg);
    if (Math.hypot(x - b.x, y - b.y + 10) < r + 24) this.damage(b, dmg * (b.coreOpen > 0 ? 1.5 : 0.35));
    else if (Math.abs(x - b.x) < 60 + r && Math.abs(y - b.y) < 150 + r) this.damage(b, dmg * 0.2);
  },

  damage(b, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    b.hp -= dmg; b.flash = 0.04;
    if (!b.ph2 && b.hp < b.maxHp * 0.5) {
      b.ph2 = true;
      Game.say('enemy', 'Hive, cells four through nine are breached! ...Bring her down to the deck. Empty every bay.', 'talk');
      Game.later(1.8, () => Game.say('tinker', "It's coming down at us, Lead! And it's launching faster!", 'tip'));
      hvFlock(b.x, b.y + 40, 6, 'harass');
    }
    if (b.hp <= 0) hvDown(b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.hvHive, b.x + 60, b.y + 96, 0, 0.92, 0.3, 1, 'shadow');
  },

  draw(ctx, b) {
    drawSpr(ctx, SPR.hvHive, b.x, b.y, 0);
    if (b.flash > 0) drawSpr(ctx, SPR.hvHive, b.x, b.y, 0, 1, 0.14, 1, 'white');
    for (const q of b.bays) {
      const x = b.x + q.ox, y = b.y + q.oy;
      drawSpr(ctx, SPR.hvBay, x, y, 0);
      // the doors slide apart as it launches
      const o = q.door * 7;
      for (const s of [-1, 1]) drawSpr(ctx, SPR.hvBayDoor, x + s * (5 + o), y, 0, 1, 1, s);
      if (q.door > 0.3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = q.door; ctx.drawImage(SPR.glowO.img, x - 9, y - 9, 18, 18); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    }
    // the targeting pods: a red eye in each, sweeping the ground
    for (const q of b.pods) {
      const x = b.x + q.ox, y = b.y + q.oy, s = Math.sign(q.ox);
      if (q.pylon) {
        // the pylon out from the envelope (a stub once the pod's gone)
        const x0 = b.x + s * 58, x1 = q.alive ? x - s * 7 : b.x + s * 72;
        ctx.fillStyle = '#0e0f0d'; ctx.fillRect(Math.min(x0, x1), y - 4, Math.abs(x1 - x0), 8);
        ctx.fillStyle = '#4a4942'; ctx.fillRect(Math.min(x0, x1), y - 2, Math.abs(x1 - x0), 3);
      }
      if (!q.alive) { drawPartWreck(ctx, x, y, q.pylon ? 8 : 10, 0, q.i || 0); continue; }
      drawSpr(ctx, SPR.hvPod, x, y, 0);
      if (q.flash > 0) drawSpr(ctx, SPR.hvPod, x, y, 0, 1, 0.7, 1, 'white');
      const ex = x + Math.sin(b.t * 2.6 + q.i * 1.7) * 3, ey = y + 6;
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 + 0.2 * Math.sin(b.t * 9 + q.i);
      ctx.drawImage(SPR.glowR.img, ex - 9, ey - 9, 18, 18);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = PC.redHi; ctx.fillRect(ex - 2, ey - 2, 4, 4);
    }
    for (const q of b.guns) {
      const x = b.x + q.ox, y = b.y + q.oy;
      if (!q.alive) { drawPartWreck(ctx, x, y, 10, q.rot, q.ox * 0.05 + 4); continue; }
      drawSpr(ctx, SPR.nwGun, x, y, q.rot, 0.8);
      if (q.flash > 0) drawSpr(ctx, SPR.nwGun, x, y, q.rot, 0.8, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, x + dirX(q.rot) * 16 - 8, y + dirY(q.rot) * 16 - 8, 16, 16); ctx.globalCompositeOperation = 'source-over'; }
    }
    // the core: its iris opens to vent, glowing
    const cx = b.x, cy = b.y - 10, k = b.coreOpen > 0 ? 1 : 0.35 + 0.2 * Math.sin(b.t * 4);
    drawSpr(ctx, SPR.hvCore, cx, cy, b.t * 0.4);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k; ctx.drawImage(SPR.glowO.img, cx - 18, cy - 18, 36, 36);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    for (const q of hvParts(b)) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
    L.push({ ref: b, x: b.x, y: b.y - 10, seek: true });
  },
};

function hvAttacks(b, dt) {
  const G = Game, p = G.player, diff = G.diff * (b.ph2 ? 1.25 : 1);
  // the bays: each launches in turn, the flock swinging out wide on its side
  // first. The pods aim them at the yard; with every pod gone, more of each
  // flock comes for you instead, and with none left, all of it.
  const pods = b.pods.filter(q => q.alive).length;
  // each bay picks its next flock's target well before it launches (so the
  // pods can show it), and keeps it while it stands and is still in reach
  const reach = t => t && friendAlive(t) && t.active && t.sy > b.y + 120 && t.sy < H - 60;
  for (const q of b.bays) {
    if (!pods) q.target = null;
    else if (!reach(q.target)) q.target = pickStrikeTarget(b.x + q.ox, b.y + q.oy + 10, { kinds: ['ground'], minY: b.y + 120, maxY: H - 60 });
    q.launchT -= dt;
    if (q.launchT < 0.8) q.door = Math.min(1, q.door + dt * 2.5);
    else q.door = Math.max(0, q.door - dt * 1.5);
    if (q.launchT <= 0) {
      const x = b.x + q.ox, y = b.y + q.oy + 10, n = b.ph2 ? 5 : 4;
      const t = pods && reach(q.target) ? q.target : null;
      q.target = null;   // its next flock gets a target of its own
      const nDive = t ? Math.round(n * pods / 4 * 0.85) : 0;
      // (its bays never close, so its flocks give up and leave sooner than a carrier's)
      if (nDive) hvFlock(x, y, nDive, 'dive', t, q.side);
      if (n > nDive) hvFlock(x, y, n - nDive, 'harass', null, q.side, rand(7, 9));
      q.launchT = rand(HV.LAUNCH[0], HV.LAUNCH[1]) / diff;
      Sfx.launch();
      if (!G.flags.hvBay) { G.flags.hvBay = true; G.later(0.8, () => G.say('sand', "See the pods slung under it, Kestrel? Ground-targeting sensors. They aim the drones at the yard. Burn them, and the drones hunt the only target left: you.", 'tip')); }
    }
  }
  // the flank guns
  for (const q of b.guns) {
    if (!q.alive) continue;
    const x = b.x + q.ox, y = b.y + q.oy, aim = headingOf(p.x - x, p.y - y);
    q.rot = turnToward(q.rot, aim, 2.2 * dt);
    q.fireT -= dt;
    if (q.fireT <= 0 && Math.abs(angleDiff(q.rot, aim)) < 0.35) {
      q.k++; q.fireT = rand(1.35, 1.7) / diff; q.muzzle = 0.12;
      const mx = x + dirX(q.rot) * 16, my = y + dirY(q.rot) * 16;
      if (q.k % 4 === 0) flakShell(mx, my, p.x, p.y, 250, 9);
      else for (const s of [-1, 1]) eShot(mx + Math.cos(q.rot) * 4 * s, my + Math.sin(q.rot) * 4 * s, q.rot, 240, SPR.bRed, 7, 5);
      Sfx.cannon();
    }
  }
  // the core vents: a slow three-armed spiral
  b.coreOpen -= dt;
  b.coreT -= dt;
  if (b.coreT <= 0) {
    b.coreT = rand(5, 6.2) / diff; b.coreOpen = 2.4; b.spin = rand(0, TAU); b.spinN = 0;
    // (crowded off the air: she says it the next time it vents)
    if (!G.flags.hvCore) { G.flags.hvCore = true; G.later(0.4, () => { const m = G.say('tinker', "The core on its back opens when it vents! Hit it then, Lead!", 'tip'); if (m) m.onDrop = () => { G.flags.hvCore = false; }; }); }
  }
  if (b.coreOpen > 0) {
    b.spinT = (b.spinT || 0) - dt;
    if (b.spinT <= 0 && b.spinN < 14) {
      b.spinT = 0.15; b.spinN++;
      const arms = b.ph2 ? 5 : 4;
      for (let k = 0; k < arms; k++) eShot(b.x, b.y - 10, b.spin + (k / arms) * TAU, 135, SPR.bViolet, 6, 5);
      b.spin += 0.22;
    }
  }
}

function hvPartHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const x = b.x + q.ox, y = b.y + q.oy;
  explosion(x, y, 30);
  G.reward(x, y, 1200, 180);
  HIVE.damage(b, 60);
  if (b.pods.includes(q)) {
    if (b.pods.every(e => !e.alive)) {
      G.say('tinker', "That's the last pod! The drones have gone autonomous, Lead. Every one it launches is coming for you now!", 'tip');
      G.later(2.6, () => { if (G.boss === b && b.state === 'fight') G.say('varga', "The yard's off their scopes, Kestrel. Now it's you or that ship. Finish it.", 'tip'); });
    } else if (!G.flags.hvPodDown) { G.flags.hvPodDown = true; const m = G.say('tinker', "Pod's down! Fewer of them going for the yard, Lead. More of them coming for us.", 'tip'); if (m) m.onDrop = () => { G.flags.hvPodDown = false; }; }
  }
}

function hvDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 3.2; b.hp = 0; b.noBump = true;
  G.eBullets.length = 0;
  for (const e of G.air) if (e.kind === 'mite' && !e.dead) { e.dead = true; explosion(e.x, e.y, 12); }
  G.reward(b.x, b.y, 24000, 3400);
  G.objectiveHit('boss');
  G.stats.airKills++;
  G.say('enemy', 'Hive is going down! Gas cells are— all hands, abandon—', 'talk');
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function hiveInit(G) {
  G.hvChutes = []; G.hvHoldOn = null; G.ace = null; G.hvPipChased = false; G.hvWrenHome = false;
  act4Init(G);
  wingInit(G);
  hvWrens(G);
}

function hiveUpdate(G, dt) {
  act4Update(G, dt);
  updateHvChutes(G, dt);
  if (G.hvHoldOn) G.hvHoldOn.t += dt;
  // Gyrfalcon's warning runs out, and in he comes
  const w = G.aceWarn;
  if (w && w.hvPass !== undefined) {
    w.t += dt;
    if (w.t >= w.dur) { G.aceWarn = null; if (G.state === 'play' && !G.flags.bossAt) hvGyrLaunch(G, w.hvPass); }
  }
}

function hiveJumped(G, d) {
  G.hvHoldOn = null; G.hvChutes = [];
  // (Wren flight has gone home by the hold)
  if (d > HV.HOLD - 900 && G.hvWren) G.flights = G.flights.filter(f => !G.hvWren.includes(f));
  // past the hold: straight to the Hive
  if (d > HV.HOLD + 50) { G.targetScroll = 0; G.later(0.5, () => { if (G.state === 'play' && !G.flags.bossAt) G.startBoss(); }); }
}

function hiveStartBoss(G) {
  G.targetScroll = 0;
  spawnHive(G);
  G.showBanner('WARNING', 'The Hive', 3.5, PC.redHi);
  G.later(1.0, () => G.say('tinker', "Lead... look up. That's not a plane. That's a ship.", 'brief'));
  G.later(2.0, () => G.say('sand', "The Hive, Kestrel: a carrier for the drones. Its armored envelope will shrug off your rounds. Go for its targeting pods, the guns, and the control core on its spine.", 'brief'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'transport', x: 160, drop: 'ammoSpecial' }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'kite', xs: [200, 400] }, { type: 'transport', x: 440, drop: 'ammoMain' }, { type: 'cross', left: true, n: 5 },
  ], 13, () => G.boss && G.boss.impl === HIVE && G.boss.state !== 'dying', 18);
}

function hiveBar(G) {
  const b = G.boss;
  if (!b || b.impl !== HIVE || b.state === 'dying') return null;
  const parts = hvParts(b);
  const hp = Math.max(0, b.hp) + parts.reduce((s, q) => s + (q.alive ? Math.max(0, q.hp) : 0), 0);
  const max = HV.HULL + parts.reduce((s, q) => s + q.max, 0);
  return ['THE HIVE', hp / max, `PODS ${b.pods.filter(q => q.alive).length}/4`];
}

function hiveDrawGround(ctx, G) {
  drawHvChutes(ctx, G);
}
// The pods' lock on the building the next flock is going for: a thin sensor
// line down from each live pod's eye with a pulse running along it, and a
// reticle whose bar fills as that bay's launch nears. (Drawn just under the
// airship, so the lines come out from beneath the pods.)
function hiveDrawSky(ctx, G) {
  const b = G.boss;
  if (!b || b.impl !== HIVE || b.state !== 'fight') return;
  let next = null;
  for (const q of b.bays) if (q.target && friendAlive(q.target) && (!next || q.launchT < next.launchT)) next = q;
  if (!next) return;
  const [fx, fy] = friendXY(next.target), near = clamp(1 - next.launchT / 3.5, 0, 1);
  const x1 = Math.round(fx * PX), y1 = Math.round(fy * PX);
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  for (const q of b.pods) {
    if (!q.alive) continue;
    const x0 = Math.round((b.x + q.ox + Math.sin(b.t * 2.6 + q.i * 1.7) * 3) * PX), y0 = Math.round((b.y + q.oy + 6) * PX);
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 8) continue;
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, pulse = ((G.t * 1.3 + q.i * 0.27) % 1) * len;
    for (let t = 3; t < len - 4; t += 2) {
      const x = Math.round(x0 + ux * t), y = Math.round(y0 + uy * t), hot = Math.abs(t - pulse) < 5;
      ctx.globalAlpha = hot ? 1 : 0.4 + 0.45 * near;
      ctx.fillStyle = PC.ink; ctx.fillRect(x + 1, y + 1, 1, 1);
      ctx.fillStyle = hot ? PC.redHi : PC.red; ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.globalAlpha = 1;
  const blink = Math.floor(G.t * (near > 0.75 ? 10 : 3)) % 2 === 0;
  reticle(ctx, x1, y1, 15, blink ? PC.redHi : PC.red, near);
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
}
function hiveDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
}

// --- art ----------------------------------------------------------------------
function drawHvFuelSpr(g) {
  // two fuel tanks on a concrete pad, a catwalk between them
  g.fillStyle = '#5c5d55'; g.fillRect(-26, -16, 52, 32);
  for (const x of [-12, 12]) {
    g.beginPath(); g.arc(x, 0, 12, 0, TAU); fillStroke(g, linGrad(g, x - 12, -12, x + 12, 12, ['#b5b6ae', '#717068']), '#0e0f0d', 1);
    g.strokeStyle = 'rgba(14,15,13,0.4)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, 0, 8, 0, TAU); g.stroke();
    g.fillStyle = REP.id; g.fillRect(x - 3, -1, 6, 2);
  }
  g.fillStyle = '#383a35'; g.fillRect(-2, -2, 4, 4);
}
function drawHvShedSpr(g) {
  // an engine shed: a long roof over three tracks, smoke vents along the ridge
  g.beginPath(); g.rect(-23, -34, 46, 68); fillStroke(g, linGrad(g, -23, 0, 23, 0, ['#4a3b2c', '#6b5640', '#4a3b2c']), '#0e0f0d', 1);
  g.fillStyle = 'rgba(14,15,13,0.3)'; for (let y = -30; y < 34; y += 6) g.fillRect(-23, y, 46, 1);
  g.fillStyle = '#2b2c26'; for (const y of [-22, -6, 10, 26]) g.fillRect(-4, y - 3, 8, 6);
  g.fillStyle = '#1b1d1a'; for (const x of [-15, 0, 15]) g.fillRect(x - 5, 32, 10, 3);
  g.fillStyle = REP.id; g.fillRect(-23, -36, 46, 2);
}
function drawHvAmmoSpr(g) {
  // three boxcars of shells on a siding, yellow ammunition stripes
  for (const y of [-30, 0, 30]) {
    g.beginPath(); g.roundRect(-8, y - 13, 16, 26, 2); fillStroke(g, linGrad(g, -8, 0, 8, 0, [REP.hull, REP.mid, REP.hull]), '#0e0f0d', 0.8);
    g.fillStyle = REP.id; g.fillRect(-8, y - 2, 16, 2.4);
    g.fillStyle = '#88867b'; g.fillRect(-1, y - 14, 2, 2);
  }
}
function drawHvTowerSpr(g) {
  // a water tower: the tank on four legs, seen from above
  for (const [x, y] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) { g.fillStyle = '#383a35'; g.fillRect(x - 1.5, y - 1.5, 3, 3); }
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, linGrad(g, -11, -11, 11, 11, ['#88867b', '#4a4942']), '#0e0f0d', 1);
  g.beginPath(); g.arc(0, 0, 4, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 0.6);
  g.fillStyle = REP.id; g.fillRect(-2, 6, 4, 2);
}
function drawHvRoundSpr(g) {
  // the roundhouse: a half ring of stalls facing the turntable (south)
  g.save();
  g.beginPath(); g.arc(0, 30, 56, Math.PI, TAU); g.arc(0, 30, 26, TAU, Math.PI, true); g.closePath();
  fillStroke(g, linGrad(g, 0, -26, 0, 30, ['#6b5640', '#4a3b2c']), '#0e0f0d', 1.2);
  g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1;
  for (let k = 0; k <= 10; k++) { const a = Math.PI + (k / 10) * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * 26, 30 + Math.sin(a) * 26); g.lineTo(Math.cos(a) * 56, 30 + Math.sin(a) * 56); g.stroke(); }
  g.fillStyle = '#2b2c26'; for (let k = 0; k < 10; k++) { const a = Math.PI + ((k + 0.5) / 10) * Math.PI; g.fillRect(Math.cos(a) * 41 - 2, 30 + Math.sin(a) * 41 - 2, 4, 4); }
  g.fillStyle = REP.id; g.fillRect(-20, -24, 40, 2);
  g.restore();
}
function drawHvSappersSpr(g) {
  // three men on foot in field grey, one carrying the charge
  for (const [x, y] of [[0, -5], [-5, 4], [5, 4]]) {
    g.beginPath(); g.arc(x, y, 2.6, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 0.6);
    g.fillStyle = '#383a35'; g.beginPath(); g.arc(x, y - 0.6, 1.5, 0, TAU); g.fill();
    g.fillStyle = EN_RED; g.fillRect(x - 2.6, y + 0.4, 1.4, 1.2);
  }
  g.fillStyle = '#a3421f'; g.fillRect(-1.6, -9.5, 3.2, 3);
}
function drawHvChuteSpr(g) {
  g.beginPath(); g.ellipse(0, -6, 12, 7, 0, Math.PI, TAU); fillStroke(g, '#a09c8d', '#383a35', 0.8);
  g.strokeStyle = '#383a35'; g.lineWidth = 0.5;
  for (const x of [-11, -4, 4, 11]) { g.beginPath(); g.moveTo(x, -6); g.lineTo(0, 7); g.stroke(); }
  g.beginPath(); g.arc(0, 8, 2.4, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 0.6);
}
function drawHvDroverSpr(g) {
  // a fat-bodied carrier, high wing, the drone hatch under the belly (red)
  const metal = linGrad(g, 0, -10, 0, 20, ['#5d5c55', '#2b2c26']);
  both(s => { polyS(g, [[10, -2], [44, 6], [44, 13], [10, 12]], s); fillStroke(g, metal, '#0e0f0d', 0.9); polyS(g, [[38, 6], [44, 6], [44, 13], [38, 12.6]], s); g.fillStyle = EN_RED; g.fill(); });
  both(s => { g.beginPath(); g.ellipse(s * 24, 3, 4, 7, 0, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.6); });
  symPath(g, [[0, -30], [8, -22], [12, -4], [12, 18], [8, 26], [0, 28]]);
  fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#383a35', '#717068', '#383a35']), '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-6, -2, 12, 18, 3); fillStroke(g, '#2b2c26', '#0e0f0d', 0.7);
  g.fillStyle = '#c2577a'; for (const y of [2, 8, 14]) g.fillRect(-3, y, 6, 2);
  canopy(g, 0, -20, 3, 4, ['#8fb8c9', '#2c444c']);
  both(s => { polyS(g, [[4, 22], [14, 30], [4, 30]], s); fillStroke(g, '#383a35', '#0e0f0d', 0.6); });
}
function drawHvHiveSpr(g) {
  // the Hive from above: a long rigid airship, nose down the screen, its
  // envelope in armored panels, red bands, fins at the tail (top)
  symPath(g, [[0, -158], [22, -148], [44, -118], [58, -70], [62, -10], [60, 50], [52, 100], [36, 136], [16, 154], [0, 158]]);
  fillStroke(g, linGrad(g, -62, 0, 62, 0, ['#232521', '#4a4942', '#717068', '#4a4942', '#232521']), '#0e0f0d', 1.4);
  // armored panels
  g.strokeStyle = 'rgba(14,15,13,0.45)'; g.lineWidth = 1;
  for (let y = -130; y < 150; y += 22) { const w = 60 * Math.sqrt(Math.max(0, 1 - (y / 160) ** 2)); g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y); g.stroke(); }
  for (const x of [-34, 0, 34]) { g.beginPath(); g.moveTo(x, -140 + Math.abs(x) * 0.8); g.lineTo(x, 140 - Math.abs(x) * 0.8); g.stroke(); }
  // the spine walkway and its honeycomb plating round the core
  g.fillStyle = '#383a35'; g.fillRect(-5, -150, 10, 290);
  g.fillStyle = 'rgba(194,87,122,0.25)';
  for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; g.beginPath(); g.arc(Math.cos(a) * 30, -10 + Math.sin(a) * 30, 8, 0, TAU); g.fill(); }
  // red bands
  g.fillStyle = EN_RED; for (const y of [-112, 118]) { const w = 60 * Math.sqrt(Math.max(0, 1 - (y / 160) ** 2)); g.fillRect(-w, y, w * 2, 4); }
  // tail fins (up the screen) and engine pods
  both(s => {
    polyS(g, [[30, -128], [66, -150], [62, -138], [36, -112]], s); fillStroke(g, '#383a35', '#0e0f0d', 0.9);
    g.beginPath(); g.ellipse(s * 66, 26, 8, 16, 0, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.9);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.ellipse(s * 66, 26, 6, 3, 0, 0, TAU); g.fill();
  });
}
function drawHvBaySpr(g) {
  g.beginPath(); g.roundRect(-13, -15, 26, 30, 4); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.fillStyle = '#1b1d1a'; g.fillRect(-9, -11, 18, 22);
  g.fillStyle = EN_RED; g.fillRect(-13, 13, 26, 2);
}
function drawHvBayDoorSpr(g) {
  g.beginPath(); g.rect(-4.5, -11, 9, 22); fillStroke(g, linGrad(g, -4.5, 0, 4.5, 0, ['#5c5d55', '#383a35']), '#0e0f0d', 0.6);
  g.fillStyle = '#c2577a'; g.fillRect(-1, -2, 2, 4);
}
function drawHvPodSpr(g) {
  // a ground-targeting pod: a teardrop gondola, its sensor ball looking down
  g.beginPath(); g.ellipse(0, -2, 9, 12, 0, 0, TAU); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#2b2c26', '#5c5d55', '#2b2c26']), '#0e0f0d', 1);
  g.fillStyle = EN_RED; g.fillRect(-8, -8, 16, 2);
  g.beginPath(); g.arc(0, 6, 6, 0, TAU); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.8);
}
function drawHvCoreSpr(g) {
  g.beginPath(); g.arc(0, 0, 20, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 1.2);
  for (let k = 0; k < 6; k++) {
    g.save(); g.rotate((k / 6) * TAU);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -17); g.lineTo(7, -17); g.closePath(); fillStroke(g, '#5c5d55', '#0e0f0d', 0.6);
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 6, 0, TAU); fillStroke(g, '#c2577a', '#0e0f0d', 0.8);
}
function buildHiveSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.hvFuel = P(56, 36, drawHvFuelSpr);
  SPR.hvShed = P(50, 76, drawHvShedSpr);
  SPR.hvAmmo = P(20, 92, drawHvAmmoSpr);
  SPR.hvTower = P(28, 28, drawHvTowerSpr);
  SPR.hvRound = P(120, 100, drawHvRoundSpr);
  SPR.hvSappers = P(16, 22, drawHvSappersSpr);
  SPR.hvChute = P(28, 24, drawHvChuteSpr);
  SPR.hvDrover = P(92, 62, drawHvDroverSpr);
  SPR.hvHive = P(150, 322, drawHvHiveSpr);
  SPR.hvBay = P(30, 34, drawHvBaySpr);
  SPR.hvBayDoor = P(12, 26, drawHvBayDoorSpr);
  SPR.hvPod = P(24, 30, drawHvPodSpr);
  SPR.hvCore = P(44, 44, drawHvCoreSpr);
}
