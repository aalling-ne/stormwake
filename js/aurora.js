'use strict';
// ---------------------------------------------------------------------------
// Operation Aurora (Act IV, mission 28): the end of Act IV. The test site on
// the Tann peninsula, where everything Aurora built was born.
//
// Up the neck of the peninsula past its batteries, over the labs and the
// prototype hangars, then the range. On the apron Gyrfalcon lifts off in the
// Mk1 and leaves north with it: the Bureau wants its one finished fighter
// kept whole. Down the range run the relays that feed the ring: every one
// you cut is charge the boss won't have.
// Arc fences stand across the range: towers that can't be knocked down, an
// arc running between them that hurts badly to touch.
// Boss: the Aurora Mk0, the programme's first emitter: a laser platform on a
// ring of rail 500 wide that runs right round you. When the ground stops, the
// fences round the ring light up: one just under the ring, so there's no way
// round its bottom, and one across the top. Its lance creeps onto you, locks
// a point and keeps burning through it while the carriage runs on, so the
// beam turns about where you were. Discharge nodes round the rail fire bolts
// in across the ring. At two thirds the counterweight across the ring lights
// up, a bar of light links the two, and surges start running along the rail.
// Near the end it overcharges and everything comes faster.
// ---------------------------------------------------------------------------

const AU = { BOSS: 10400, PAD: 6440 };
AU.RING_D = AU.BOSS + 435;     // the ring's centre sits at about y 443 once the ground stops
                               // (raised 30 in Dec 2026 so the carriage clears the low fence)
AU.GEN_END = AU.BOSS + 1700;
const AUR = {
  R: 250, HULL: 3000, GUN: 380, CTR: 850,   // (hull 6300, then 5400: eased Dec 2026 with the small attacks halved)
  P2: 0.66, P3: 0.33,
  W: [0.34, 0.46, 0.6],         // how fast it runs round the ring, by phase (rad/s)
  LANCE: { AIM: 1.25, LOCK: 0.32, FIRE: 1.8, HW: 9, TURN: 1.0, DMG: 10, EVERY: [2.8, 3.6, 2.2] },
  BAR: { CHARGE: 1.6, LIVE: 5.0, OFF: 2.8, HW: 7, DMG: 10 },
  NODES: 12, NODE_R: 280,       // the discharge nodes round the outside of the rail
  NODE_HP: 90, NODE_HULL: 25,   // ...which can be shot out: each one costs the hull this much
  DIS: [11, 6.8, 4.0], DIS_N: [3, 5, 7],    // the discharges: how often, and from how many nodes, by phase
  SURGE: { EVERY: [0, 18, 12], W: 1.1, SPAN: 0.34, DMG: 16 },  // surges along the rail, from the second phase
  GUN_EVERY: [2.7, 3.4],        // the carriage guns' rate (flak every 4th round)
  RELAY: 0.02,                  // charge lost per relay cut
};

// The arc fences: towers that can't be destroyed, the arc running between
// each pair of neighbours. [d, [[x, dd], ...]]
const ARC = { HW: 5, DMG: 24, TICK: 0.55 };
const AU_ARCS = [
  [8000, [[56, 0], [330, 12]]],
  [8560, [[268, 0], [574, 40]]],
  [9060, [[36, 0], [200, 66], [362, 0]]],
  [9560, [[240, 0], [404, -62], [574, 0]]],
  [10060, [[26, 0], [214, 0]]],
  [10060, [[386, 0], [574, 0]]],
];
// the fences round the ring, dark until the ground stops: one just under the
// ring (about y 750, below which you can't fly), one under the boss's bar
// (about y 90). They stay where they were when the ring was raised.
AU.FENCE_X = [8, 154, 300, 446, 592];
AU.FENCE_LO = AU.BOSS + 128;
AU.FENCE_HI = AU.BOSS + 788;
// towers keep this far from the middle of the road (its half-width is 15,
// a tower's footing 12): the road wanders with the seed, so each map moves
// any tower that would sit on it just clear, to whichever side it was on
const AU_ROAD_CLEAR = 32;
function auOffRoad(m, x, d) {
  if (d < m.road0 || d > m.road1) return x;
  const rx = m.roadX(d);
  return Math.abs(x - rx) >= AU_ROAD_CLEAR ? x : x >= rx ? rx + AU_ROAD_CLEAR : rx - AU_ROAD_CLEAR;
}
function auArcLayout(m) {
  return {
    sets: AU_ARCS.map(([d, pts]) => pts.map(([x, dd]) => [Math.round(auOffRoad(m, x, d + dd)), d + dd])),
    lo: AU.FENCE_X.map(x => [Math.round(auOffRoad(m, x, AU.FENCE_LO)), AU.FENCE_LO]),
    hi: AU.FENCE_X.map(x => [x, AU.FENCE_HI]),
  };
}

const AU_LAKES = [
  { x: -160, d: 3400, rx: 232, ry: 2500 },
  { x: 760, d: 3700, rx: 232, ry: 2600 },
];

// the works on the neck: [kind, x, d]; and where the relays stand
const AU_LABS = [['aulab', 380, 3820], ['auhangar', 470, 4050], ['auhangar', 150, 4400], ['aulab', 220, 4620], ['aulab', 370, 5050], ['auhangar', 460, 5300], ['aulab', 170, 5480], ['auhangar', 210, 5700]];
const auAegisX = m => { const x = m.roadX(4150); return x + (x > 300 ? -44 : 44); };      // a shield projector, parked just off the road
const auRelays = () => [130, 470].map((x, line) => { const L = []; for (let d = 6400, k = 0; d < AU.RING_D - AUR.R - 60; d += 680, k++) L.push([x + (k % 2 ? 8 : -8), d, line, k]); return L; });

// Tann: a village, then a neck of land between two lakes with the laboratories
// on it, then the range, burnt bare, and the ring at the far end
function generateAurora(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0xa0a0a028, stops: NORTH_STOPS, end: AU.GEN_END, shade: shadeAurora, paint: paintAurora,
    road: { x: 300, amp: 30, to: AU.RING_D - AUR.R - 30 }, lakes: AU_LAKES, ragged: 40,
    cover: d => 0.74 - 0.1 * smooth(6600, 7600, d), wood: d => 0.5 - 0.1 * smooth(1000, 1400, d) + 0.1 * smooth(2200, 2600, d) - 0.36 * smooth(3500, 3700, d) + 0.42 * smooth(5900, 6200, d) - 0.42 * smooth(6900, 7500, d),
  }), { prop, patch, link } = T, road = d => m.roadX(d), C = AU.RING_D;
  m.auArcs = auArcLayout(m); m.scars = []; m.slab = { x0: 4, d0: 7, seed: 3 };
  // lines burnt across the range, on shots from the ring
  m.beams = []; for (let i = 0; i < 9; i++) { const a = R.range(-0.5, 0.5), d = R.range(7200, 9800), x = 300 + Math.sin(a) * (AU.RING_D - d) * 0.5; m.beams.push([[x, d], [x + Math.sin(a) * -R.range(120, 420), d + R.range(160, 460)]]); }

  // ---- the ring's floor, and everything that has to stay where it is ----
  m.keep(300, C, 334); for (let k = 0; k < 40; k++) { const a = k * TAU / 40, x = 300 + Math.cos(a) * 352, d = C + Math.sin(a) * 352; if (x > -20 && x < W + 20 && Math.abs(x - road(d)) > 30) { prop('bwall', 38, Math.PI / 2 - a + Math.PI / 2, x, d); m.keep(x, d, 12); } }
  for (const s of [-1, 1]) for (const [k, v, x, d, r] of [['bunkhut', 1, 250, -396, 30], ['pillbox', 2, 118, -372, 20], ['switchbay', 0, 190, -384, 28], ['lampmast', 0, 70, -352, 5], ['radiomast', 0, 262, 330, 16], ['tooth', 0, 292, -300, 9]]) { prop(k, v, 0, 300 + s * x, C + d); m.keep(300 + s * x, C + d, r); }
  for (const [k, x, d] of AU_LABS) { m.keep(x, d, 42); if (k === 'auhangar') patch('concrete', x - 40, x + 40, d - 62, d + 34, { c: 5, n: 3, seed: d % 9 }); else { patch('gravel', x - 44, x + 44, d - 38, d + 38, { c: 10, n: 8 }); patch('concrete', x - 30, x + 30, d - 62, d - 28, { c: 6, n: 3, seed: d % 9 }); } link('road', 14, x, d - 44, road(d - 44), d - 44); }
  m.keep(auAegisX(m), 4150, 28);
  patch('concrete', 376, 526, AU.PAD - 74, AU.PAD + 74, { c: 34, n: 2, seed: 2 }); m.keep(450, AU.PAD, 78); link('road', 16, 390, AU.PAD - 8, road(AU.PAD - 8), AU.PAD - 8);
  for (const L of auRelays()) for (const [x, d] of L) { m.keep(x, d, 22); patch('concrete', x - 16, x + 16, d - 15, d + 15, { c: 4, n: 2, seed: d % 7 }); }
  const arcs = m.auArcs.sets.flat();
  for (const [x, d] of arcs) { m.keep(x, d, 20); patch('concrete', x - 15, x + 15, d - 14, d + 14, { c: 5, n: 2, seed: x % 7 }); }
  m.keep(230, 9850, 28);
  m.arcLines = m.auArcs.sets.map(L => L.map(([x, d]) => [x, d]));
  const onArc = (x, d, r) => m.arcLines.some(L => L.some((q, i) => i && segDist({ ax: L[i - 1][0], ad: L[i - 1][1], bx: q[0], bd: q[1] }, x, d) < 14 + r));

  // ---- Tann: the fishing village at the root of the neck ----
  northVillage(m, R, T, { v0: 40, v1: 920, kinds: ['cabin', 'cabin', 'cabin', 'chalet'], vs: [0, 5], church: { s: -1, v: 420 }, back: 0.7 });
  northHarbour(m, R, T, 1560, 3, 300, -1); northHarbour(m, R, T, 1700, 3, 300, 1);
  northVillage(m, R, T, { v0: 1480, v1: 1960, kinds: ['cabin', 'fishshed', 'cabin'], vs: [0, 5], back: 0 });
  const n0 = m.props.length;
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: road, s, d0: -120, d1: 1240, u0: 19, n: 3, gaps: [[30, 940]], type: (v, k, prev, t) => winterCrop(R, t) }));
  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2)); winterProps(m, R, n0);

  // ---- the laboratories: a fence across the neck, sheds and plant between the halls ----
  const yard = (big, small, x0, x1, d0, d1, nb, ns) => fillLot(m, R, T, { x0, x1, d0, d1 }, big, small, nb, ns, (x, d, r) => !m.open(x, d, r - 4) || m.wetNear(x, d, r + 6));
  yard(['office', 'bay', 'bunkhut', 'works', 'coolers', 'hut', 'radiomast', 'bay', 'bunkhut'], ['lorry', 'drum', 'crates', 'mast', 'car', 'drum', 'mast', 'bowser'], 96, 520, 3700, 5840, 40, 130);
  m.fences = [3660, 5880].map(d => ({ pts: [[-20, d], [W + 20, d + 6]], gd: -1e4 }));
  m.fenceHole = (x, d) => m.depth(x, d) > -4;

  // ---- the range: hulks set out as targets, blockhouses, marker boards ----
  m.reserve = (x, d, r) => onArc(x, d, r);
  for (let i = 0; i < 34; i++) { const x = R.range(30, W - 30), d = R.range(6950, AU.BOSS - 40), k = R.pick(['wreck', 'wreck', 'wreck', 'jetwreck', 'pillbox', 'crates', 'cabledrum']), r = k === 'pillbox' ? 21 : k === 'jetwreck' ? 22 : 16; if (m.open(x, d, r) && Math.abs(x - road(d)) > r + 18) { prop(k, R.int(0, 5), k === 'pillbox' || k === 'crates' ? 0 : R() * TAU, x, d, r); if (k === 'wreck' || k === 'jetwreck') m.scars.push([x, d, r + R.range(8, 26)]); } }
  for (let d = 7000; d < AU.BOSS; d += 400) for (const s of [-1, 1]) { const x = road(d) + s * 27; if (T.isFree(x, d, 5)) prop('lampmast', 0, 0, x, d, 5); }
  for (let i = 0; i < 40; i++) { const x = R.range(20, W - 20), d = R.range(7300, AU.BOSS), r = R.range(6, 17); if (m.open(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2)) m.craters.push({ x, d, r, wet: false }); }
  northCrags(m, R, T, 2300, 3500, [220, 340], [22, 40], 260); northCrags(m, R, T, 5950, AU.BOSS - 300, [260, 420], [24, 48], 110);
  northPoles(m, T, 40, 3600);
  northWoods(m, R, T, -20, C - 330, { white: 0.72, mix: 0.12 });
  return northDone(m, T);
}
function* shadeAurora(c) {
  const { m } = c, S = m.scars;
  yield* northShade(c, {
    water: 'sea', floes: () => 0.5,
    // the compound: gravel and old hard standing from fence to fence
    ground(P, o, x, d, n, gr, z) {
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3; P.set(o, w > 0.52 ? [126 + z, 120 + z, 104 + z] : [98 + z, 98 + z, 78 + z]);
      if (d > 3664 && d < 5876) { const v = Noise.at(x / 5.4 + 8, d / 5.4 + 44); if (v > 0.52) P.set(o, patchColor('concrete', x, d, -9, n, gr, m.slab)); else if (v > 0.36) P.set(o, patchColor(v > 0.44 ? 'gravel' : 'cinder', x, d, -9, n, gr)); }
    },
    bare: (x, d) => (d > 3660 && d < 5880 ? 0.22 : 0) + (d > 6900 ? 0.3 * smooth(6900, 7600, d) : 0),
    // the range is glazed and black where beams have crossed it
    * floor(c2, P) {
      const { d0, d1, cw, ch } = c2, X = P.X, C = AU.RING_D; if (d1 < 6900) return;
      auRingFloor(c2, P); if (d0 > C - 280) return;
      yield;
      const L = m.arcLines.concat(m.beams), near = L.filter(l => Math.max(...l.map(q => q[1])) > d0 - 40 && Math.min(...l.map(q => q[1])) < d1 + 40), sc = S.filter(q => q[1] + q[2] > d0 && q[1] - q[2] < d1);
      for (let j = 0; j < ch; j++) { if (j && j % 40 === 0) yield; const d = d1 - (j + 0.5) / PX, gj = Math.floor(d * PX); for (let i = 0; i < cw; i++) {
        const x = X[i], n = Noise.at(x / 1.5 + 5, d / 1.5), gr = Noise.grain(i + 71, gj + 13), z = (gr - 0.5) * 16 + (n - 0.5) * 22; let k = 0, hot = 9;
        for (const l of near) for (let q = 1; q < l.length; q++) { const e = segDist({ ax: l[q - 1][0], ad: l[q - 1][1], bx: l[q][0], bd: l[q][1] }, x, d) + (n - 0.5) * 9; hot = Math.min(hot, e); k = Math.max(k, 1 - smooth(2, 15, e)); }
        for (const q of sc) k = Math.max(k, 0.9 * (1 - smooth(q[2] * 0.5, q[2], Math.hypot(x - q[0], d - q[1]) + (n - 0.5) * 14)));
        if (k > 0.04) { P.tint((j * cw + i) * 4, 56 + z, 51 + z, 44 + z, 0.86 * k); if (hot < 1.6 && n > 0.46) P.tint((j * cw + i) * 4, 96 + z, 112 + z, 112 + z, 0.8); }
      } }
    },
  });
}
// the floor inside the ring: slabs laid in circles, scorched under the rail
function auRingFloor(c, P) {
  const { d0, d1, cw, ch } = c, X = P.X, C = AU.RING_D, R = 330; if (d1 < C - R || d0 > C + R) return;
  for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) / PX, gj = Math.floor(d * PX); if (Math.abs(d - C) > R) continue;
    for (let i = 0; i < cw; i++) {
      const x = X[i], q = Math.hypot(x - 300, d - C), n = Noise.at(x / 1.6 + 4, d / 1.6), gr = Noise.grain(i + 71, gj + 13); if (q > R - 6 + (n - 0.5) * 10) continue;
      const row = Math.floor(q / 27), N = Math.max(6, row * 6), a = ((Math.atan2(d - C, x - 300) / TAU + 1) % 1) * N + (row & 1) * 0.5, k = Math.floor(a) % N, u = (a - Math.floor(a)) * q * TAU / N, v = q - row * 27, slab = Noise.grain(k + row * 91, row * 7 + 3);
      let z = (slab - 0.5) * 20 + (gr - 0.5) * 6 + (n - 0.5) * 20 - (u < 2 || v < 2 ? 24 : u < 4 || v < 4 ? -7 : 0);
      if (n > 0.8) z -= (n - 0.8) * 150;
      const burn = (1 - smooth(8, 34, Math.abs(q - AUR.R) + (n - 0.5) * 22)) * 0.55, o = (j * cw + i) * 4;
      P.set(o, [116 + z, 115 + z, 107 + z]); if (burn > 0.03) P.tint(o, 54 + z * 0.6, 51 + z * 0.6, 46 + z * 0.6, burn);
    }
  }
}
function paintAurora(g, c) {
  const { m, d0, d1, near } = c, C = AU.RING_D, YEL = 'rgba(199,154,46,0.8)', PALE = 'rgba(211,203,180,0.55)';
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 10);
  // distances painted across the range, every two hundred
  for (let d = 7000; d < C - 340; d += 200) if (near(d, 14)) { g.fillStyle = PALE; const x = m.roadX(d), w = d % 1000 ? 26 : 54; for (const s of [-1, 1]) g.fillRect(s < 0 ? x - 18 - w : x + 18, -d - 1, w, 3); }
  if (near(C, 360)) {      // sectors of the ring, numbered off round the outside; drains to the middle
    g.save(); g.translate(300, -C); g.strokeStyle = PALE; g.lineWidth = 2; for (let k = 0; k < 48; k++) { const a = k * TAU / 48, p = k % 4 ? 216 : k % 12 ? 206 : 176; g.beginPath(); g.moveTo(Math.cos(a) * p, Math.sin(a) * p); g.lineTo(Math.cos(a) * 224, Math.sin(a) * 224); g.stroke(); }
    g.strokeStyle = YEL; g.setLineDash([12, 9]); g.beginPath(); g.arc(0, 0, 226, 0, TAU); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(30,31,27,0.5)'; g.lineWidth = 3; for (const a of [0.4, 1.97, 3.54, 5.11]) { g.beginPath(); g.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); g.lineTo(Math.cos(a) * 200, Math.sin(a) * 200); g.stroke(); } g.restore();
  }
  if (near(AU.PAD, 90)) { g.strokeStyle = YEL; g.lineWidth = 2; g.setLineDash([10, 7]); g.beginPath(); g.arc(450, -AU.PAD, 58, 0, TAU); g.stroke(); g.setLineDash([]); }
  for (const f of m.fences) drawWire(g, c, f.pts, (x, d) => m.fenceHole(x, d) || m.onRoad(x, d, 0) || !T_free(m, x, d));
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// ---------------------------------------------------------------------------
// The labs, the hangars and the relays
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  aulab: { spr: 'auLab', hp: 110, rect: [52, 34], score: 1500, credits: 220, size: 60, sh: 5, wreck: 26 },
  auhangar: { spr: 'auHangar', hp: 140, rect: [60, 44], score: 1800, credits: 260, size: 68, sh: 6, wreck: 30 },
  aurelay: { spr: 'auRelay', hp: 34, r: 14, score: 500, credits: 90, size: 24, sh: 6, wreck: 14, spark: true },
});

function placeAurora(m, seed) {
  const { add, reserve, digIn, finish } = groundPlacer(m), fix = (x, d, r) => { reserve(x, d, r); m.clearSoft(x, d, r); };
  const gun = (k, x, d, o) => digIn(k, x, d, Object.assign({ rot: Math.PI, trot: Math.PI }, o || {}));
  const mobile = (x, d) => add('wtank', m.roadX(d), d, { rot: Math.PI, trot: Math.PI, road: true, dir: -1, speed: 10 });

  // --- what stands fixed: the labs and the prototype hangars, the pad where
  // the Mk1 sits, the relays down the range to the ring, the arc fences
  for (const [k, x, d] of AU_LABS) { add(k, x, d, { tag: 'labs' }); fix(x, d, 36); }
  add('aegis', auAegisX(m), 4150, { rot: Math.PI }); fix(auAegisX(m), 4150, 24);
  reserve(450, AU.PAD, 70);
  for (const L of auRelays()) for (const [x, d, line, li] of L) { add('aurelay', x, d, { tag: 'relays', line, li }); fix(x, d, 20); }
  auReserveArcs(m.auArcs, reserve); for (const [x, d] of m.auArcs.sets.flat()) m.clearSoft(x, d, 16);
  add('aegis', 230, 9850, { rot: Math.PI }); fix(230, 9850, 24);
  // --- the neck: batteries on both shores
  gun('aa', 150, 2450); gun('flak', 450, 2550);
  gun('lance', 120, 2800); gun('sam', 470, 2950);
  mobile(300, 3150);
  gun('flak', 170, 3350); gun('aa', 430, 3450); gun('lance', 460, 3600);
  // --- among the labs
  gun('aa', 210, 3900); gun('wtank', 420, 4500); gun('flak', 470, 4720);
  gun('lance', 150, 5100); gun('sam', 230, 5250);
  gun('aa', 450, 5600); mobile(330, 5800);
  // --- the range
  gun('flak', 260, 8500); gun('lance', 380, 8650);
  gun('aa', 200, 8950); gun('wtank', 400, 9050);
  gun('lance', 230, 9350); gun('sam', 370, 9500); gun('flak', 300, 9700);
  gun('wtank', 360, 9900); gun('lance', 420, 10100); gun('aa', 180, 10150);
  return finish();
}
// (the arc towers are kept clear of anything placed: reserved before the range)
function auReserveArcs(L, reserve) {
  for (const pts of [...L.sets, L.lo, L.hi]) for (const [x, d] of pts) reserve(x, d, 22);
}

// ---------------------------------------------------------------------------
function auroraScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. This is Tann. Everything Aurora ever built came off this peninsula: the lances, the wards, the Mk1. We finish it today.");
  brief(40, 'sand', "The labs and the hangars are on the neck. Past them is the range, and the ring, where they test the Mk0: the first emitter the programme ever built.");
  brief(50, 'tinker', "Last stop up north, Lead. Let's make it count.");
  wave(1300, { type: 'cross', left: true, n: 5 });
  wave(1700, { type: 'sabre', xs: [200, 400] });
  chat(2100, 'enemy', 'Tann control to all stations: enemy aircraft over the neck. Get the range staff into the shelters.');
  wave(2300, { type: 'kite', xs: [180, 420] });
  wave(2800, { type: 'swarm', n: 8, x: 420 });
  wave(3200, { type: 'uturn', left: false, n: 6 });
  wave(3600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(4000, { type: 'sabre', xs: [150, 300, 450] });
  wave(4400, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(4800, { type: 'kite', xs: [200, 400] });
  wave(5150, { type: 'cross', left: false, n: 6 });
  wave(5450, { type: 'swarm', n: 8, x: 200 });
  // a lull over the apron: the Mk1 leaves
  fn(5900, G => auMk1Out(G));
  wave(7700, { type: 'sabre', xs: [180, 420] });
  wave(8100, { type: 'kite', xs: [150, 450] });
  wave(8450, { type: 'swarm', n: 9, x: 300 });
  wave(8800, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(9150, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(9450, { type: 'cross', left: true, n: 6 });
  chat(9750, 'enemy', 'Tann control: bring the Mk0 to full charge. Clear the ring and stand by on the fences.');
  S.push({ d: AU.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const AURORA_OBJECTIVES = [
  { id: 'labs', label: 'Destroy the Aurora labs and hangars', bonus: 400, frac: 0.6 },
  { id: 'relays', label: "Cut the ring's power relays", bonus: 300, frac: 0.6 },
];
const AURORA_ZONES = [
  [0, 'Tann peninsula'], [1900, 'The neck'], [3600, 'The Aurora labs'], [5900, 'The test apron'], [7900, 'The range'], [AU.BOSS - 200, 'The ring'],
];

// ---------------------------------------------------------------------------
// The Mk1 leaves: up off its pad, a moment in the hover, then north
// ---------------------------------------------------------------------------
function auMk1Out(G) {
  if (G.flags.auMk1 || G.flags.bossAt) return;
  G.flags.auMk1 = true;
  const y = groundY(AU.PAD);
  if (y < -40 || y > H) return;
  spawnAir('ace', () => [450, y], {
    ai: auMk1OutAI, draw: mk1Draw, invuln: true, st: 0, duel: true, state: 'lift', vx: 0, vy: 0, rot: Math.PI * 1.5, bank: 0,
    trailT: 0, shadowOff: [4, 6], ghosts: [], beam: null, lift: 0,
    def: Object.assign({}, AIR_TYPES.ace),
  });
  G.say('tinker', "Lead, something's lifting off the far pad. VTOL... It's the Mk1!", 'brief');
  G.say('ace', "Not today, Kestrel. They've ordered me away with it before you burn the rest. Go on, I won't miss this place.", 'brief');
  G.say('varga', "Let him go, Kestrel. The ring is the target.", 'brief');
  G.say('sand', "If he's taking it out, it's the only one they have. Without Tann, they'll never build another.", 'brief');
}

function auMk1OutAI(e, dt) {
  const G = Game;
  e.st += dt;
  e.ghosts.length = 0;
  if (e.state === 'lift') {
    // up off the pad (which scrolls away under him), then a hover where he is
    if (e.lift < 1) {
      e.lift = Math.min(1, e.lift + dt * 0.75);
      e.x = 450; e.y = groundY(AU.PAD) - e.lift * 26; e.hy = e.y;
    } else e.y = e.hy + Math.sin(e.st * 2.2) * 3;
    e.shadowOff = [4 + 14 * e.lift, 6 + 20 * e.lift];
    // he turns to look at you while he talks, then goes
    const p = G.player, r = G.radio.cur;
    if (e.lift > 0.5) e.rot = turnToward(e.rot, headingOf(p.x - e.x, p.y - e.y), 1.1 * dt);
    if (r && r.who === 'ace') e.heard = (e.heard || 0) + dt;
    if (chance(dt * 14)) {
      const a = rand(0, TAU);
      FX.add({ kind: 'smoke', spr: SPR.steam, x: 450 + Math.cos(a) * 16, y: groundY(AU.PAD) + Math.sin(a) * 12, vx: Math.cos(a) * 80, vy: Math.sin(a) * 60, drag: 1.5, size: 4, grow: 18, life: 0.7, alpha: 0.3, layer: 'low' });
    }
    if ((e.heard || 0) > 3.2 || e.st > 14) { e.state = 'go'; e.duel = false; e.st = 0; Sfx.flyby(); G.shake(6); }
  } else {
    // nose north and away
    e.rot = turnToward(e.rot, 0, 3 * dt);
    e.vy -= 420 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    aceTrail(e, dt);
    if (e.y < -140) e.dead = true;
  }
}

// ---------------------------------------------------------------------------
// The arc fences
// ---------------------------------------------------------------------------
// (built from AU_ARCS and the fence lines; positions are on the ground)
function auArcsInit(G) {
  const mk = (pts, fence) => ({ pts, fence, lit: fence ? 0 : 1, zig: [], zigT: 0, sparkT: 0 });
  const L = G.map.auArcs || auArcLayout(G.map);
  G.auArcs = L.sets.map(pts => mk(pts, null));
  G.auArcs.push(mk(L.lo, 'lo'), mk(L.hi, 'hi'));
  G.auArcHitT = 0;
  G.auFence = null;   // the ring's fences: { t } while they light, then on until the Mk0 is down
}

// the fences light from the middle outward: a tower's coil, then the arcs
const auTowerThr = (A, k) => A.fence ? Math.abs(k - 2) * 0.28 : 0;
const auSegThr = (A, i) => A.fence ? Math.max(auTowerThr(A, i), auTowerThr(A, i + 1)) + 0.12 : 0;
const auSegLive = (A, i) => A.lit > auSegThr(A, i) && !A.dead;

function auSegDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  const u = l2 ? clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1) : 0;
  return Math.hypot(px - (x0 + dx * u), py - (y0 + dy * u));
}

function auArcsUpdate(G, dt) {
  const p = G.player, F = G.auFence;
  G.auArcHitT -= dt;
  if (F && !F.off) F.t += dt;
  for (const A of G.auArcs) {
    if (A.fence && F && !A.dead) {
      const was = A.lit;
      A.lit = F.off ? A.lit : Math.min(1.2, F.t / 1.4);
      // each arc strikes with a crack as it lights
      for (let i = 0; i < A.pts.length - 1; i++) {
        const thr = auSegThr(A, i);
        if (was <= thr && A.lit > thr) {
          for (const j of [i, i + 1]) { const [x, d] = A.pts[j]; auZap(x, groundY(d) - 10, 1); }
          Sfx.zap(); G.shake(3);
        }
      }
    }
    // re-roll the arcs' shape now and then: lightning, not a wire
    A.zigT -= dt;
    if (A.zigT <= 0) { A.zigT = 0.05; A.zig = []; }
    for (let i = 0; i < A.pts.length - 1; i++) {
      if (!auSegLive(A, i)) continue;
      const [x0, d0] = A.pts[i], [x1, d1] = A.pts[i + 1], y0 = groundY(d0) - 10, y1 = groundY(d1) - 10;
      if (Math.max(y0, y1) < -40 || Math.min(y0, y1) > H + 40) continue;
      G.hazards.push({ seg: true, x0, y0, x1, y1, hw: ARC.HW + 3, vy: G.scroll });
      if (p.alive && G.state === 'play' && p.invuln <= 0 && G.auArcHitT <= 0 && auSegDist(p.x, p.y, x0, y0, x1, y1) < ARC.HW + 7) {
        G.auArcHitT = ARC.TICK;
        damagePlayer(p, ARC.DMG);
        auZap(p.x, p.y, 1.4);
        Sfx.zap();
        // thrown clear: up off the low fence, down off the high one, and
        // away from any other arc on whichever side you came at it from
        let nx = 0, ny = A.fence === 'lo' ? -1 : A.fence === 'hi' ? 1 : 0;
        if (!A.fence) {
          const l = Math.hypot(x1 - x0, y1 - y0) || 1;
          nx = -(y1 - y0) / l; ny = (x1 - x0) / l;
          if ((p.x - x0) * nx + (p.y - y0) * ny < 0) { nx = -nx; ny = -ny; }
        }
        p.x = clamp(p.x + nx * 18, 26, W - 26); p.y = clamp(p.y + ny * 18, 70, H - 40);
        if (!G.flags.auArcHit) { G.flags.auArcHit = true; G.later(0.3, () => G.say('bram', "Lead, those arcs fried half your panel! Keep clear of them!", 'tip')); }
      }
    }
    // sparks off the towers while they're live
    A.sparkT -= dt;
    if (A.sparkT <= 0 && A.lit > 0 && !A.dead) {
      A.sparkT = rand(0.15, 0.4);
      const k = (Math.random() * A.pts.length) | 0, [x, d] = A.pts[k], y = groundY(d);
      if (A.lit > auTowerThr(A, k) && y > -20 && y < H + 20) hitSpark(x, y - 10, PC.blueHi);
    }
  }
  // the first fence in sight: Sand warns you off it
  if (!G.flags.auArcTip) {
    const A = G.auArcs[0], y = groundY(A.pts[0][1]);
    if (y > -80 && y < H) { G.flags.auArcTip = true; G.say('sand', "Arc fences across the range, Kestrel. Those towers carry the ring's power, and nothing you've got will bring one down. Just don't touch the arcs.", 'brief'); }
  }
}

// a crack of blue-white light
function auZap(x, y, k = 1) {
  FX.add({ kind: 'glow', spr: SPR.glowC, x, y, size: 18 * k, life: 0.18, alpha: 0.9, layer: 'high' });
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: 9 * k, life: 0.1, alpha: 1, layer: 'high' });
  for (let i = 0; i < 4; i++) {
    const a = rand(0, TAU), sp = rand(90, 240);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.12, 0.3), size: 1.2, color: chance(0.5) ? PC.blueHi : PC.hot, layer: 'high' });
  }
}

// the fences round the ring light up (the ground has stopped)
function auFenceOn(G) {
  if (G.auFence) return;
  G.auFence = { t: 0 };
  Sfx.alarm();
  G.say('enemy', 'Tann control: perimeter fences live. Close the ring.', 'brief');
  G.later(1.5, () => G.say('tinker', "They've fenced us in with it, Lead! There's no way round the bottom of that ring now.", 'brief'));
}
// ...and die with the Mk0, so you can get out
function auFenceOff(G) {
  const F = G.auFence;
  if (!F || F.off) return;
  F.off = true;
  for (const A of G.auArcs) {
    if (!A.fence) continue;
    A.pts.forEach(([x, d], k) => G.later(0.1 + Math.abs(k - 2) * 0.12, () => { auZap(x, groundY(d), 1.2); smokePuff(x, groundY(d), 8, { alpha: 0.5 }); }));
    G.later(0.5, () => { A.dead = true; A.lit = 0; });
  }
}

// the towers, the coil lit while it's live
function drawAuArcTowers(ctx, G) {
  for (const A of G.auArcs) {
    A.pts.forEach(([x, d], k) => {
      const y = groundY(d);
      if (y < -40 || y > H + 40) return;
      drawSpr(ctx, SPR.auArcTower, x, y);
      const lit = A.lit > auTowerThr(A, k) && !A.dead;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = lit ? 0.75 + 0.25 * Math.sin(G.t * 23 + k * 2) : 0.12;
      ctx.drawImage(SPR.glowC.img, x - 13, y - 23, 26, 26);
      if (lit) { ctx.globalAlpha = 0.8; ctx.drawImage(SPR.glowW.img, x - 5, y - 15, 10, 10); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    });
  }
}

// the arcs, over the ground and everything on it
function drawAuArcs(ctx, G) {
  for (const A of G.auArcs) {
    for (let i = 0; i < A.pts.length - 1; i++) {
      if (!auSegLive(A, i)) continue;
      const [x0, d0] = A.pts[i], [x1, d1] = A.pts[i + 1], y0 = groundY(d0) - 10, y1 = groundY(d1) - 10;
      if (Math.max(y0, y1) < -40 || Math.min(y0, y1) > H + 40) continue;
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(4, Math.round(len / 12));
      if (!A.zig[i]) A.zig[i] = [Array.from({ length: n + 1 }, () => rand(-1, 1)), Array.from({ length: n + 1 }, () => rand(-1, 1))];
      // (a freshly struck arc flares)
      const fresh = A.fence && A.lit < auSegThr(A, i) + 0.25 ? 1.6 : 1;
      drawAuBolt(ctx, x0, y0, x1, y1, A.zig[i][0], 7, fresh);
      drawAuBolt(ctx, x0, y0, x1, y1, A.zig[i][1], 4, 0.5);
    }
  }
}

// a jagged bolt from one point to another: a soft blue glow, a hot core
function drawAuBolt(ctx, x0, y0, x1, y1, jit, amp, k = 1) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, n = jit.length - 1;
  const path = () => {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    for (let j = 1; j < n; j++) { const u = j / n, o = jit[j] * amp * Math.sqrt(Math.sin(u * Math.PI)); ctx.lineTo(x0 + dx * u + nx * o, y0 + dy * u + ny * o); }
    ctx.lineTo(x1, y1);
  };
  ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
  ctx.strokeStyle = PC.blue; ctx.globalAlpha = 0.35 * k; ctx.lineWidth = 8; path(); ctx.stroke();
  ctx.strokeStyle = PC.blueHi; ctx.globalAlpha = Math.min(1, 0.8 * k); ctx.lineWidth = 3.2; path(); ctx.stroke();
  ctx.strokeStyle = PC.hot; ctx.globalAlpha = Math.min(1, k); ctx.lineWidth = 1.3; path(); ctx.stroke();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'miter';
}

// ---------------------------------------------------------------------------
// The Aurora Mk0
// ---------------------------------------------------------------------------
// where on the ring: angle th from the top, clockwise
const auRingXY = (b, th, r = AUR.R) => [b.cx + Math.sin(th) * r, b.cy - Math.cos(th) * r];
const auTan = th => [Math.cos(th), Math.sin(th)];     // the way the rail runs (clockwise)
const auIn = th => [-Math.sin(th), Math.cos(th)];     // in toward the centre
const auEye = b => auRingXY(b, b.th, AUR.R - 18);
const auCtrEye = b => auRingXY(b, b.th + Math.PI, AUR.R - 12);
// the nodes run round all but the bottom of the ring, from 210 degrees through
// the top to 150, so each one can be shot at from below (the low fence keeps
// you off anything lower)
const auNodeTh = k => Math.PI * 7 / 6 + k * (Math.PI * 5 / 3) / (AUR.NODES - 1);
const auNodeXY = (b, k) => auRingXY(b, auNodeTh(k), AUR.NODE_R);
function auGunXY(b, q) {
  const [px, py] = auRingXY(b, b.th), [tx, ty] = auTan(b.th), [ix, iy] = auIn(b.th);
  return [px + tx * 38 * q.side + ix * 6, py + ty * 38 * q.side + iy * 6];
}
// before the fight the platform idles round the ring
const auIdleTh = t => 0.9 + t * 0.06;

// (dead ground units leave G.ground, so count them off the objective)
function auRelaysCut(G) {
  const o = G.objectives.find(q => q.id === 'relays');
  return o ? o.count : 0;
}

function auNewBoss(cy, th, t) {
  return {
    impl: AURORA, cx: W / 2, d: AU.RING_D, cy, x: W / 2, y: cy,
    th, w: 0.06, dir: 1, t, state: 'enter', phase: 1, charge: 1,
    hp: 1, maxHp: 1, flash: 0, noBump: true, armT: 0, dyingT: 0, glow: 0.2,
    guns: [-1, 1].map(side => ({ side, hp: AUR.GUN, max: AUR.GUN, alive: true, flash: 0, muzzle: 0, rot: th + Math.PI, fireT: rand(1.4, 2.2), k: 0, smokeT: 0 })),
    ctr: { hp: AUR.CTR, max: AUR.CTR, alive: true, lit: false, flash: 0, smokeT: 0 },
    eyeRot: th + Math.PI, lance: null, lanceT: 2.0, bar: { st: 'off', t: 0 }, revT: 11, brake: 0,
    disT: 3.5, dis: [], sparkT: 0, nodes: Array.from({ length: AUR.NODES }, () => 0),
    nd: Array.from({ length: AUR.NODES }, () => ({ hp: AUR.NODE_HP, max: AUR.NODE_HP, alive: true, flash: 0, tilt: 0 })),
    surges: [], surgeT: AUR.SURGE.EVERY[1],
  };
}

function spawnAurora(G) {
  const charge = Math.max(0.5, 1 - AUR.RELAY * auRelaysCut(G));
  const hull = Math.round(AUR.HULL * charge);
  G.boss = Object.assign(auNewBoss(groundY(AU.RING_D), auIdleTh(G.t), 0), { charge, hp: hull, maxHp: hull });
}

const AURORA = {
  ground: true,   // (a ground target: see groundBoss in weapons.js)
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    b.cy = groundY(b.d);
    for (const q of b.guns) { q.flash -= dt; q.muzzle -= dt; }
    b.ctr.flash -= dt;
    for (const n of b.nd) n.flash -= dt;
    b.glow = approach(b.glow, b.state === 'fight' ? 1 : b.state === 'arming' ? 0.6 : 0.2, 2, dt);
    // running round the ring, reversing now and then from the second phase on
    const want = b.state === 'fight' ? b.dir * AUR.W[b.phase - 1] : b.state === 'dying' ? 0 : b.dir * 0.12;
    const acc = (b.phase > 1 ? 0.55 : 0.4) * dt;
    b.w += clamp(want - b.w, -acc, acc);
    b.th += b.w * dt;
    // (b.x, b.y: where the platform is, for anything that wants the boss's position)
    [b.x, b.y] = auRingXY(b, b.th);
    b.brake = Math.sign(b.w) !== b.dir && Math.abs(b.w) > 0.02 ? 1 : Math.max(0, b.brake - dt * 3);
    // sparks off the wheels: always a few, a shower when it brakes
    b.sparkT -= dt;
    if (b.sparkT <= 0 && b.state !== 'dying') {
      b.sparkT = b.brake > 0.5 ? 0.04 : Math.abs(b.w) > 0.3 ? 0.18 : 0.6;
      const s = chance(0.5) ? 1 : -1, [tx, ty] = auTan(b.th), [px, py] = auRingXY(b, b.th + rand(-0.01, 0.01), AUR.R + (chance(0.5) ? 5 : -5));
      hitSpark(px + tx * 40 * s, py + ty * 40 * s, b.brake > 0.5 ? PC.yellow : PC.hot);
    }
    // wrecks smoke and spark as they ride round
    for (const q of b.guns) if (!q.alive) {
      q.smokeT -= dt;
      if (q.smokeT <= 0) { q.smokeT = rand(0.12, 0.3); const [gx, gy] = auGunXY(b, q); smokePuff(gx, gy, rand(5, 8), { alpha: 0.45 }); if (chance(0.3)) hitSpark(gx, gy, PC.orange); }
    }
    // shot-out nodes spark and smoke where they stand
    if (b.state !== 'dying') b.nd.forEach((n, k) => {
      if (n.alive) return;
      const [x, y] = auNodeXY(b, k);
      if (chance(dt * 3.2)) hitSpark(x + rand(-3, 3), y - 6, chance(0.5) ? PC.blueHi : PC.orange);
      if (chance(dt * 2.2)) smokePuff(x + rand(-3, 3), y - 4, rand(4, 7), { alpha: 0.4, vy: -16 });
    });
    if (!b.ctr.alive) {
      b.ctr.smokeT -= dt;
      if (b.ctr.smokeT <= 0) { b.ctr.smokeT = rand(0.07, 0.16); const [cx, cy] = auRingXY(b, b.th + Math.PI); smokePuff(cx + rand(-14, 14), cy + rand(-8, 8), rand(6, 10), { alpha: 0.5 }); if (chance(0.25)) hitSpark(cx + rand(-20, 20), cy, PC.orange); }
    }
    if (b.state === 'enter') {
      if (G.scroll < 1) { b.state = 'arming'; b.armT = 0; auFenceOn(G); }
    } else if (b.state === 'arming') {
      b.armT += dt;
      if (b.armT > 2.0 && G.auFence && G.auFence.t > 1.6 && !G.briefActive()) {
        b.state = 'fight'; b.t = 0;
        G.say('varga', "Then go through it, Kestrel. Keep off those arcs.", 'tip');
        if (b.charge < 0.995) G.later(1.5, () => G.say('tinker', `It's only running at ${Math.round(b.charge * 100)} percent, Lead. The relays did that.`, 'tip'));
      }
    } else if (b.state === 'fight') {
      if (b.phase > 1) {
        b.revT -= dt;
        if (b.revT <= 0) {
          b.revT = rand(8, 12); b.dir = -b.dir;
          Sfx.warn();
          if (!G.flags.auRev) { G.flags.auRev = true; G.say('tinker', "It's reversing! Watch it!", 'tip'); }
        }
      }
      if (p.alive && G.state === 'play') auAttacks(b, dt);
    } else if (b.state === 'dying') {
      auDying(b, dt);
      return;
    }
    // the lens turns to what it's doing
    const [ex, ey] = auEye(b);
    const goal = b.lance ? b.lance.a : b.state === 'fight' ? headingOf(p.x - ex, p.y - ey) : b.th + Math.PI;
    b.eyeRot = turnToward(b.eyeRot, goal, 4 * dt);
    auUpdateBolts(b, dt);
    auUpdateSurges(b, dt);
  },

  hit(b, x, y, dmg) {
    if (b.state === 'dying') return false;
    const live = b.state === 'fight';
    for (const q of b.guns) {
      if (!q.alive) continue;
      const [gx, gy] = auGunXY(b, q);
      if ((x - gx) ** 2 + (y - gy) ** 2 < 15 * 15) { if (live) auGunHit(b, q, dmg); else Sfx.ping(); return true; }
    }
    const c = b.ctr;
    // (dark, the counterweight isn't in it yet: rounds go over it)
    if (c.alive && c.lit) {
      const [cx, cy] = auRingXY(b, b.th + Math.PI);
      if ((x - cx) ** 2 + (y - cy) ** 2 < 26 * 26) { if (live) auCtrHit(b, dmg); else Sfx.ping(); return true; }
    }
    // the carriage: a long box along the rail
    const [px, py] = auRingXY(b, b.th), [tx, ty] = auTan(b.th), [ix, iy] = auIn(b.th);
    const dx = x - px, dy = y - py, u = dx * tx + dy * ty, v = dx * ix + dy * iy;
    if (Math.abs(u) < 48 && Math.abs(v) < 24) { if (live) this.damage(b, dmg); else Sfx.ping(); return true; }
    // the discharge nodes round the outside
    for (let k = 0; k < AUR.NODES; k++) {
      if (!b.nd[k].alive) continue;
      const [nx, ny] = auNodeXY(b, k);
      if ((x - nx) ** 2 + (y - ny + 3) ** 2 < 13 * 13) { if (live) auNodeHit(b, k, dmg); else Sfx.ping(); return true; }
    }
    return false;
  },

  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of b.guns) if (q.alive) { const [gx, gy] = auGunXY(b, q); if (Math.hypot(x - gx, y - gy) < r + 14) auGunHit(b, q, dmg); }
    if (b.ctr.alive && b.ctr.lit) { const [cx, cy] = auRingXY(b, b.th + Math.PI); if (Math.hypot(x - cx, y - cy) < r + 24) auCtrHit(b, dmg); }
    for (let k = 0; k < AUR.NODES; k++) {
      if (!b.nd[k].alive) continue;
      const [nx, ny] = auNodeXY(b, k);
      if (Math.hypot(x - nx, y - ny) < r + 10) auNodeHit(b, k, dmg);
    }
    if (b.state !== 'fight') return;
    const [px, py] = auRingXY(b, b.th);
    if (Math.hypot(x - px, y - py) < r + 32) this.damage(b, dmg);
  },

  damage(b, dmg) {
    if (b.state !== 'fight') return;
    b.hp -= dmg; b.flash = 0.04;
    if (b.hp <= 0) { auDown(b); return; }
    const f = b.hp / b.maxHp;
    if (b.phase === 1 && f < AUR.P2) auPhase2(b);
    if (b.phase === 2 && f < AUR.P3) auPhase3(b);
  },

  shadow(ctx, b) {},

  draw(ctx, b) {
    const G = Game, add = (spr, x, y, s, a) => { ctx.globalAlpha = a; ctx.drawImage(spr.img, x - s / 2, y - s / 2, s, s); };
    // the counterweight across the ring: dark, then linked and humming, then a burnt-out hulk
    const c = b.ctr, ctTh = b.th + Math.PI, [cx, cy] = auRingXY(b, ctTh), [ctu, ctv] = auTan(ctTh);
    if (c.alive) {
      drawSpr(ctx, SPR.auCounter, cx, cy, ctTh + Math.PI);
      if (c.flash > 0) drawSpr(ctx, SPR.auCounter, cx, cy, ctTh + Math.PI, 1, 0.6, 1, 'white');
      const [ex, ey] = auCtrEye(b), hum = c.lit ? 0.7 + 0.3 * Math.sin(b.t * 9) : 0.12;
      ctx.globalCompositeOperation = 'lighter';
      add(SPR.glowC, ex, ey, c.lit ? 28 : 18, hum);
      // its coils, along the hull
      if (c.lit) for (const s of [-1, 1]) add(SPR.glowC, cx + ctu * 17 * s, cy + ctv * 17 * s, 14, 0.4 + 0.3 * Math.sin(b.t * 13 + s));
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } else {
      drawSpr(ctx, SPR.auCounterWreck, cx, cy, ctTh + Math.PI);
      ctx.globalCompositeOperation = 'lighter';
      add(SPR.glowO, cx + rand(-2, 2), cy + rand(-2, 2), 18, 0.35 + 0.25 * Math.random());
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // the platform
    const [px, py] = auRingXY(b, b.th), [tx, ty] = auTan(b.th), [ix, iy] = auIn(b.th);
    drawSpr(ctx, SPR.auCarriage, px, py, b.th + Math.PI);
    if (b.flash > 0) drawSpr(ctx, SPR.auCarriage, px, py, b.th + Math.PI, 1, 0.6, 1, 'white');
    // the capacitor cells along its back: they fill as the lance charges
    const L = b.lance, charge = L ? (L.st === 'aim' ? clamp(L.t / AUR.LANCE.AIM, 0, 1) : 1) : 0.15 + 0.15 * b.glow;
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) {
      const u = -21 + k * 8.4, lit = charge * 6 > k ? 1 : 0.25;
      add(SPR.glowC, px + tx * u - ix * 13, py + ty * u - iy * 13, 9, lit * (0.6 + 0.4 * Math.sin(b.t * 17 + k)));
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (const q of b.guns) {
      const [gx, gy] = auGunXY(b, q);
      if (!q.alive) { drawSpr(ctx, SPR.auGunWreck, gx, gy, q.rot); continue; }
      drawSpr(ctx, SPR.auGun, gx, gy, q.rot);
      if (q.flash > 0) drawSpr(ctx, SPR.auGun, gx, gy, q.rot, 1, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; add(SPR.glowY, gx + dirX(q.rot) * 17, gy + dirY(q.rot) * 17, 16, 1); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    }
    // the emitter head, turning in its well
    const [ex, ey] = auEye(b);
    drawSpr(ctx, SPR.auLens, ex, ey, b.eyeRot);
    if (b.flash > 0) drawSpr(ctx, SPR.auLens, ex, ey, b.eyeRot, 1, 0.6, 1, 'white');
    const lx = ex + dirX(b.eyeRot) * 15, ly = ey + dirY(b.eyeRot) * 15;
    const fire = L && L.st === 'fire', heat = L ? (fire ? 1 : 0.35 + 0.65 * clamp(L.t / AUR.LANCE.AIM, 0, 1)) : 0.2 + 0.15 * b.glow;
    ctx.globalCompositeOperation = 'lighter';
    add(fire ? SPR.glowW : SPR.glowO, lx, ly, fire ? 46 + Math.sin(G.t * 50) * 5 : 12 + 20 * heat, 0.4 + 0.6 * heat);
    if (L && !fire) add(SPR.glowR, lx, ly, 30 * heat, 0.5 * heat);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (b.phase === 3 && chance(0.3)) smokePuff(px + rand(-30, 30), py + rand(-14, 14), rand(5, 9), { alpha: 0.4 });
  },

  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const q of b.guns) if (q.alive) { const [gx, gy] = auGunXY(b, q); L.push({ ref: q, x: gx, y: gy, seek: true }); }
    if (b.ctr.alive && b.ctr.lit) { const [cx, cy] = auRingXY(b, b.th + Math.PI); L.push({ ref: b.ctr, x: cx, y: cy, seek: true }); }
    b.nd.forEach((n, k) => { if (n.alive) { const [nx, ny] = auNodeXY(b, k); L.push({ ref: n, x: nx, y: ny - 3, seek: true }); } });
    const [px, py] = auRingXY(b, b.th);
    L.push({ ref: b, x: px, y: py, seek: true });
  },
};

function auAttacks(b, dt) {
  const G = Game, p = G.player, diff = G.diff, A = AUR.LANCE;
  // the lance: an aim line that creeps onto you, then it locks a point and
  // burns through it; the carriage keeps running, so the beam turns about it
  const [ex, ey] = auEye(b);
  if (b.lance) {
    const L = b.lance;
    L.t += dt;
    if (L.st === 'aim') {
      L.a = turnToward(L.a, headingOf(p.x - ex, p.y - ey), A.TURN * dt);
      if (L.tick <= 0) { L.tick = 0.25; Sfx.lock(clamp(L.t / A.AIM, 0, 1)); }
      L.tick -= dt;
      if (L.t > A.AIM / diff) {
        const r = Math.hypot(p.x - ex, p.y - ey);
        L.px = ex + dirX(L.a) * r; L.py = ey + dirY(L.a) * r;
        L.st = 'lock'; L.t = 0; Sfx.lock(1);
      }
    } else {
      L.a = headingOf(L.px - ex, L.py - ey);
      if (L.st === 'lock' && L.t > A.LOCK) { L.st = 'fire'; L.t = 0; b.once = null; Sfx.beamOn(); G.shake(4); }
      else if (L.st === 'fire') {
        burnLine(b, ex, ey, L.a, A.HW, dt, { dmg: A.DMG, tick: 0.2, wingDmg: 20 });
        if (chance(dt * 30)) { const s = rand(60, 700); hitSpark(ex + dirX(L.a) * s, ey + dirY(L.a) * s, PC.hot); }
        if (chance(dt * 26)) auScorch(ex, ey, L.a);
        if (L.t > A.FIRE) { b.lance = null; b.lanceT = A.EVERY[b.phase - 1] / diff; }
      }
    }
  } else if (b.bar.st !== 'charge') {
    b.lanceT -= dt;
    if (b.lanceT <= 0) {
      b.lance = { st: 'aim', t: 0, tick: 0, a: headingOf(p.x - ex, p.y - ey) + (chance(0.5) ? -1 : 1) * rand(0.35, 0.5) };
    }
  }
  // the bar between the carriages, once the counterweight's lit
  const B = b.bar, R = AUR.BAR;
  if (b.ctr.alive && b.ctr.lit) {
    B.t += dt;
    if (B.st === 'off' && B.t > R.OFF / diff && (!b.lance || b.phase === 3)) { B.st = 'charge'; B.t = 0; Sfx.warn(); }
    else if (B.st === 'charge' && B.t > R.CHARGE) { B.st = 'live'; B.t = 0; b.barOnce = null; Sfx.beamOn(); G.shake(4); }
    else if (B.st === 'live') {
      const [ax, ay] = auEye(b), [cx, cy] = auCtrEye(b);
      const src = b.barSrc || (b.barSrc = {});
      burnLine(src, ax, ay, headingOf(cx - ax, cy - ay), R.HW, dt, { dmg: R.DMG, tick: 0.2, len: Math.hypot(cx - ax, cy - ay), wingDmg: 20 });
      if (B.t > R.LIVE) { B.st = 'off'; B.t = 0; src.once = null; }
    }
  } else if (B.st !== 'off') { B.st = 'off'; B.t = 0; }
  // the guns on the carriage
  for (const q of b.guns) {
    if (!q.alive) continue;
    const [gx, gy] = auGunXY(b, q), aim = headingOf(p.x - gx, p.y - gy);
    q.rot = turnToward(q.rot, aim, 2.2 * dt);
    q.fireT -= dt;
    if (q.fireT <= 0 && Math.abs(angleDiff(q.rot, aim)) < 0.35) {
      q.k++; q.fireT = rand(AUR.GUN_EVERY[0], AUR.GUN_EVERY[1]) / diff; q.muzzle = 0.12;
      const mx = gx + dirX(q.rot) * 16, my = gy + dirY(q.rot) * 16;
      if (q.k % 4 === 0) flakShell(mx, my, p.x, p.y, 250, 9);
      else for (const s of [-1, 1]) eShot(mx + Math.cos(q.rot) * 4 * s, my + Math.sin(q.rot) * 4 * s, q.rot, 240, SPR.bRed, 7, 5);
      Sfx.cannon();
    }
  }
  // the discharge nodes round the ring: a few light, then fire in across it
  b.disT -= dt;
  if (b.disT <= 0) {
    // (only the nodes still standing: spread round the ring as evenly as they allow)
    const live = b.nd.map((q, k) => q.alive ? k : -1).filter(k => k >= 0);
    const n = Math.min(AUR.DIS_N[b.phase - 1], live.length), i0 = (Math.random() * live.length) | 0;
    b.disT = AUR.DIS[b.phase - 1] / diff;
    for (let i = 0; i < n; i++) b.dis.push({ k: live[(i0 + Math.round(i * live.length / n)) % live.length], t: 0 });
    if (n) {
      Sfx.zap();
      if (!G.flags.auNodeTip) { G.flags.auNodeTip = true; G.later(0.9, () => G.say('tinker', "Those bolts come off the nodes round the ring, Lead. They're thin-skinned: shoot them out!", 'tip')); }
    }
  }
  // surges along the rail: from the carriage, both ways round
  if (b.phase > 1) {
    b.surgeT -= dt;
    if (b.surgeT <= 0) {
      b.surgeT = AUR.SURGE.EVERY[b.phase - 1] / diff;
      for (const dir of [-1, 1]) b.surges.push({ th: b.th + dir * 0.25, dir, t: 0, run: 0 });
      Sfx.warn();
      if (!G.flags.auSurge) { G.flags.auSurge = true; G.later(0.3, () => G.say('sand', "Surges on the rail! Don't be over the track when one comes round!", 'tip')); }
    }
  }
}

// the beam scorches a track across the ground it crosses
function auScorch(ex, ey, a) {
  const u = rand(30, 760), x = ex + dirX(a) * u, y = ey + dirY(a) * u;
  if (x < -10 || x > W + 10 || y < -10 || y > H + 10) return;
  const r = rand(6, 10), rot = a - Math.PI / 2;
  Terrain.decal(x, H - y + Game.rcam, r * 1.5, (g, xx, yy) => {
    g.fillStyle = 'rgba(16,12,9,0.5)'; g.beginPath(); g.ellipse(xx, yy, r * 1.5, r * 0.55, rot, 0, TAU); g.fill();
    g.fillStyle = 'rgba(90,33,22,0.35)'; g.beginPath(); g.ellipse(xx, yy, r * 0.8, r * 0.25, rot, 0, TAU); g.fill();
  });
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y, size: rand(6, 11), life: 0.6, alpha: 0.6, ground: true, layer: 'ground' });
  if (chance(0.3)) FX.add({ kind: 'smoke', x, y, size: 4, grow: 10, life: 0.8, alpha: 0.3, ground: true, layer: 'ground' });
}

// the discharge nodes: a moment's glow and an arc down to the rail, then a
// fan of bolts in across the ring (they burn out on the far side)
function auUpdateBolts(b, dt) {
  for (let k = 0; k < AUR.NODES; k++) b.nodes[k] = Math.max(0, b.nodes[k] - dt * 3);
  if (!b.dis.length) return;
  for (const s of b.dis) {
    s.t += dt;
    b.nodes[s.k] = Math.max(b.nodes[s.k], clamp(s.t / 0.65, 0, 1));
    if (s.t >= 0.65 && !s.done) {
      s.done = true;
      if (b.state !== 'fight' || Game.state !== 'play') continue;
      const [x, y] = auRingXY(b, auNodeTh(s.k), AUR.NODE_R), a = headingOf(b.cx - x, b.cy - y);
      for (const j of [-1, 0, 1]) {
        eShot(x, y, a + j * 0.2, 150, SPR.bArc, 6, 5);
        const s2 = Game.eBullets[Game.eBullets.length - 1];
        s2.ttl = (AUR.NODE_R + AUR.R) / 150; s2.glow = SPR.glowC;
      }
      auZap(x, y, 1);
    }
  }
  b.dis = b.dis.filter(s => s.t < 0.9);
}

// a surge: a bright run of the rail, racing round from the carriage
function auUpdateSurges(b, dt) {
  if (!b.surges.length) return;
  const G = Game, p = G.player, S = AUR.SURGE;
  for (const s of b.surges) {
    s.t += dt;
    if (s.t < 0.5) continue;   // (it gathers at the carriage first)
    s.th += s.dir * S.W * dt; s.run += S.W * dt;
    if (b.state === 'fight' && p.alive && G.state === 'play' && !s.hit) {
      const r = Math.hypot(p.x - b.cx, p.y - b.cy), pa = Math.atan2(p.x - b.cx, -(p.y - b.cy));
      if (Math.abs(r - AUR.R) < 22 && Math.abs(angleDiff(pa, s.th)) < S.SPAN / 2 + 8 / AUR.R) { s.hit = true; damagePlayer(p, S.DMG); auZap(p.x, p.y, 1.2); }
    }
    if (chance(dt * 40)) { const [x, y] = auRingXY(b, s.th + rand(-S.SPAN, S.SPAN) / 2, AUR.R + rand(-8, 8)); hitSpark(x, y, PC.blueHi); }
  }
  b.surges = b.surges.filter(s => s.run < Math.PI - 0.25 && b.state === 'fight');
}

function auPhase2(b) {
  const G = Game;
  b.phase = 2; b.ctr.lit = true; b.bar.st = 'off'; b.bar.t = AUR.BAR.OFF - 1.5; b.revT = rand(5, 8); b.disT = 2.5; b.surgeT = 4;
  Sfx.zap(); G.shake(6);
  const [cx, cy] = auRingXY(b, b.th + Math.PI);
  auZap(cx, cy, 2);
  G.say('tinker', "Lead, the carriage across the ring just lit up!", 'tip');
  G.later(1.4, () => G.say('sand', "The counterweight! It's an emitter too. When they link, that beam runs right across the ring. Stay ahead of it!", 'tip'));
}

function auPhase3(b) {
  const G = Game;
  b.phase = 3; b.disT = 1.2; b.surgeT = 2.5;
  G.whiteout = 0.25; G.shake(8);
  G.say('enemy', 'Tann control, the Mk0 is past safe limits! The ring can\'t take—', 'talk');
  G.later(1.6, () => G.say('sand', "They're overcharging it. Everything it has, faster. Hold on, Kestrel, it can't last!", 'tip'));
}

function auGunHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const [gx, gy] = auGunXY(b, q);
  explosion(gx, gy, 30, { ground: true });
  G.reward(gx, gy, 1200, 180);
  AURORA.damage(b, 80);
}

// a discharge node shot out: a crack and a shower of sparks, and it stands
// there scorched and askew, sparking, until the Mk0 goes up
function auNodeHit(b, k, dmg) {
  const G = Game, n = b.nd[k];
  n.hp -= dmg; n.flash = 0.05;
  if (n.hp > 0) return;
  n.alive = false; n.tilt = rand(-0.45, 0.45);
  const [x, y] = auNodeXY(b, k);
  auZap(x, y - 7, 1.6);
  hitSpark(x, y - 6, PC.blueHi); hitSpark(x, y - 6, PC.hot); hitSpark(x, y - 6, PC.orange);
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y: y - 4, size: 20, grow: 26, life: 0.25, alpha: 0.8, ground: true, layer: 'ground' });
  smokePuff(x, y - 4, 9, { alpha: 0.6, vy: -20 });
  for (let i = 0; i < 4; i++) { const a = rand(0, TAU), sp = rand(50, 130); FX.add({ kind: 'debris', x, y: y - 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, life: rand(0.3, 0.6), size: rand(1.5, 2.5), color: '#5c5d55', ground: true, layer: 'ground' }); }
  Sfx.zap(); G.shake(2);
  b.dis = b.dis.filter(s => s.k !== k);   // (a node charging when it's hit doesn't fire)
  G.reward(x, y, 600, 90);
  AURORA.damage(b, AUR.NODE_HULL);
  const left = b.nd.filter(q => q.alive).length;
  if (left === 0) G.say('sand', "That's every node down. Nothing left to throw bolts across the ring!", 'tip');
  else if (left === AUR.NODES / 2 && !G.flags.auNodeHalf) { G.flags.auNodeHalf = true; G.say('tinker', "Half the nodes are out, Lead. Fewer bolts now!", 'tip'); }
}

function auCtrHit(b, dmg) {
  const G = Game, c = b.ctr;
  c.hp -= dmg; c.flash = 0.05;
  if (c.hp > 0) return;
  c.alive = false;
  const [cx, cy] = auRingXY(b, b.th + Math.PI);
  for (let k = 0; k < 5; k++) G.later(k * 0.12, () => explosion(cx + rand(-22, 22), cy + rand(-14, 14), rand(24, 38), { ground: true }));
  auZap(cx, cy, 2.2);
  G.reward(cx, cy, 3000, 450);
  G.shake(8);
  AURORA.damage(b, 150);
  G.say('tinker', "Counterweight's down! No more bar.", 'tip');
}

function auDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 3.4; b.hp = 0; b.lance = null; b.bar.st = 'off'; b.dis.length = 0; b.surges.length = 0;
  b.chain = [0, 0];
  G.eBullets.length = 0;
  G.reward(...auRingXY(b, b.th), 30000, 4200);
  G.stats.groundKills++;
  auFenceOff(G);
  G.say('enemy', 'The Mk0 is losing containment! Everyone off the range—', 'talk');
}

// the ring goes up a section at a time, out both ways from the carriage,
// and then the carriage itself
function auDying(b, dt) {
  const G = Game;
  b.dyingT -= dt;
  const k = clamp(1 - b.dyingT / 3.0, 0, 1), reach = k * Math.PI;
  while (b.chain[0] < reach) {
    b.chain[0] += 0.26;
    for (const s of [-1, 1]) {
      const th = b.th + s * b.chain[0] + rand(-0.05, 0.05), [x, y] = auRingXY(b, th, AUR.R + rand(-6, 6));
      explosion(x, y, rand(18, 30), { ground: true });
      if (chance(0.5)) { const [nx, ny] = auRingXY(b, th, AUR.NODE_R); auZap(nx, ny, 1.3); }
    }
    G.shake(3);
  }
  if (chance(dt * 12)) { const [px, py] = auRingXY(b, b.th); explosion(px + rand(-40, 40), py + rand(-20, 20), rand(16, 28), { ground: true }); }
  if (b.dyingT <= 0) {
    const [px, py] = auRingXY(b, b.th);
    for (let i = 0; i < 8; i++) explosion(px + rand(-50, 50), py + rand(-30, 30), rand(34, 56), { ground: true });
    explosion(px, py, 140, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowC, x: px, y: py, size: 160, grow: 300, life: 0.6, alpha: 0.9, layer: 'high' });
    G.whiteout = 0.7; G.shake(26);
    Terrain.decal(px, b.d + (b.cy - py), 90, decalCrater(80));
    b.dead = true;
    G.auWreck = { th: b.th };
    G.boss = null;
    G.onBossKilled();
  }
}

// ---------------------------------------------------------------------------
// The ring itself, the pad, and the beams
// ---------------------------------------------------------------------------
function drawAuRing(ctx, G) {
  const cy = groundY(AU.RING_D), cx = W / 2, R = AUR.R;
  if (cy < -R - 60 || cy > H + R + 60) return;
  const b = G.boss && G.boss.impl === AURORA ? G.boss : null;
  const dead = !!G.auWreck;
  // painted range marks in the middle: a target, faded
  ctx.globalAlpha = 0.22;
  for (const [r, c] of [[150, '#c79a2e'], [100, '#ebe2c8'], [50, '#c79a2e']]) { ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // a blockhouse at the centre
  ctx.fillStyle = '#4a4942'; ctx.fillRect(cx - 14, cy - 10, 28, 20);
  ctx.fillStyle = '#6f6d64'; ctx.fillRect(cx - 12, cy - 8, 24, 16);
  ctx.fillStyle = '#1b1d1a'; ctx.fillRect(cx - 9, cy - 3, 18, 3);
  // cables out to the discharge nodes
  ctx.strokeStyle = '#2b2c26'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k < AUR.NODES; k++) {
    const a = auNodeTh(k), sx = Math.sin(a), sy = -Math.cos(a);
    ctx.moveTo(cx + sx * (R + 12), cy + sy * (R + 12)); ctx.lineTo(cx + sx * (AUR.NODE_R - 8), cy + sy * (AUR.NODE_R - 8));
  }
  ctx.stroke();
  // the bed, the sleepers and the rails
  ctx.strokeStyle = '#2b2c26'; ctx.lineWidth = 30; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#5c5d55'; ctx.lineWidth = 25; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#383a35'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k < 140; k++) {
    const a = k * TAU / 140, c = Math.cos(a), s = Math.sin(a);
    ctx.moveTo(cx + c * (R - 10), cy + s * (R - 10)); ctx.lineTo(cx + c * (R + 10), cy + s * (R + 10));
  }
  ctx.stroke();
  for (const r of [R - 5, R + 5]) {
    ctx.strokeStyle = '#1b1d1a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#9a988c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  }
  // the conductor rail down the middle of the track
  ctx.strokeStyle = '#1b1d1a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = dead ? '#3a3229' : '#5d8aa0'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  // power in the rail: pulses running round it, brighter in the fight
  if (!dead) {
    const lit = b ? 0.3 + 0.55 * b.glow : 0.15, sp = b && b.phase === 3 ? 2.4 : b && b.phase === 2 ? 1.5 : 0.9;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 2.5;
    for (let k = 0; k < 8; k++) {
      const a = G.t * sp + k * TAU / 8;
      ctx.globalAlpha = lit; ctx.beginPath(); ctx.arc(cx, cy, R, a, a + 0.28); ctx.stroke();
      ctx.globalAlpha = lit * 0.4; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, R, a, a + 0.28); ctx.stroke(); ctx.lineWidth = 2.5;
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // the discharge nodes, warming as they charge (or shot out: scorched,
  // knocked askew, an ember in the wreck and the odd arc off it)
  for (let k = 0; k < AUR.NODES; k++) {
    const a = auNodeTh(k), x = cx + Math.sin(a) * AUR.NODE_R, y = cy - Math.cos(a) * AUR.NODE_R;
    const nd = b && b.nd ? b.nd[k] : null, out = nd && !nd.alive;
    if (out && !dead) {
      drawSpr(ctx, SPR.auNodeDead, x, y, nd.tilt);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35 + 0.35 * Math.random();
      ctx.drawImage(SPR.glowO.img, x - 7, y - 7, 14, 14);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (Math.sin(G.t * 7 + k * 3.1) > 0.82) drawAuBolt(ctx, x, y - 1, x + rand(-10, 10), y + rand(-4, 8), [0, rand(-1, 1), rand(-1, 1), 0], 3, 0.6);
      continue;
    }
    drawSpr(ctx, dead ? SPR.auNodeDead : SPR.auNode, x, y);
    if (nd && nd.flash > 0) drawSpr(ctx, SPR.auNode, x, y, 0, 1, 0.7, 1, 'white');
    if (dead) continue;
    const h = b ? b.nodes[k] : 0;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.25 + 0.15 * Math.sin(G.t * 5 + k) + 0.6 * h;
    const s = 12 + 22 * h;
    ctx.drawImage(SPR.glowC.img, x - s / 2, y - 7 - s / 2, s, s);
    if (h > 0.05) { ctx.globalAlpha = h; ctx.drawImage(SPR.glowW.img, x - 4 - 4 * h, y - 11 - 4 * h, 8 + 8 * h, 8 + 8 * h); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

function drawAuPad(ctx, G) {
  const y = groundY(AU.PAD), x = 450;
  if (y < -60 || y > H + 60) return;
  ctx.fillStyle = '#2b2c26'; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6f6d64'; ctx.beginPath(); ctx.arc(x, y, 31, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c79a2e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 25, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ebe2c8';
  ctx.fillRect(x - 9, y - 10, 3, 20); ctx.fillRect(x + 6, y - 10, 3, 20); ctx.fillRect(x - 9, y - 1.5, 18, 3);
  // the Mk1 sits on it until it goes
  if (!G.flags.auMk1) {
    drawSpr(ctx, SPR.mk1, x + 3, y + 4, Math.PI * 1.5, 1, 0.35, 1, 'shadow');
    drawSpr(ctx, SPR.mk1, x, y, Math.PI * 1.5);
  }
}

// before the fight the platform sits dim on the ring, idling round
function drawAuIdle(ctx, G) {
  if (G.boss || G.auWreck) return;
  const cy = groundY(AU.RING_D);
  if (cy < -AUR.R - 60 || cy > H + AUR.R + 60) return;
  AURORA.draw(ctx, auNewBoss(cy, auIdleTh(G.t), G.t));
}

// Argus-style beams: a band the width of the beam, its edges marching while
// it searches and blinking when it locks; then layered light when it burns
function auBand(ctx, ex, ey, a, len, w) {
  const ux = dirX(a), uy = dirY(a), nx = -uy, ny = ux;
  ctx.beginPath();
  ctx.moveTo(ex + nx * w, ey + ny * w); ctx.lineTo(ex + nx * w + ux * len, ey + ny * w + uy * len);
  ctx.lineTo(ex - nx * w + ux * len, ey - ny * w + uy * len); ctx.lineTo(ex - nx * w, ey - ny * w); ctx.closePath();
}
function auEdge(ctx, ex, ey, a, len, off, color, width, dash) {
  const ux = dirX(a), uy = dirY(a), nx = -uy, ny = ux;
  ctx.strokeStyle = color; ctx.lineWidth = width;
  if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = -Game.t * 60; }
  ctx.beginPath(); ctx.moveTo(ex + nx * off, ey + ny * off); ctx.lineTo(ex + nx * off + ux * len, ey + ny * off + uy * len); ctx.stroke();
  ctx.setLineDash([]);
}
function auAimBand(ctx, ex, ey, a, len, hw, k, locked, warm = true) {
  const blink = locked && Math.floor(Game.t * 14) % 2 === 0;
  const lo = warm ? PC.red : PC.blue, hi = warm ? PC.redHi : PC.blueHi;
  ctx.globalAlpha = 0.08 + 0.2 * k; ctx.fillStyle = lo; auBand(ctx, ex, ey, a, len, hw); ctx.fill(); ctx.globalAlpha = 1;
  const col = blink ? PC.white : locked ? hi : lo, w = locked ? 2.6 : 1.4 + k;
  auEdge(ctx, ex, ey, a, len, -hw, col, w, locked ? null : [10, 8]);
  auEdge(ctx, ex, ey, a, len, hw, col, w, locked ? null : [10, 8]);
  ctx.globalAlpha = 0.4 + 0.6 * k; auEdge(ctx, ex, ey, a, len, 0, col, 1, [3, 9]); ctx.globalAlpha = 1;
}
function auBurnBand(ctx, ex, ey, a, len, hw, f, warm = true) {
  f *= 0.9 + 0.1 * Math.sin(Game.t * 70);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = warm ? 'rgba(199,91,38,0.35)' : 'rgba(93,138,160,0.4)'; auBand(ctx, ex, ey, a, len, (hw + 10) * f); ctx.fill();
  ctx.fillStyle = warm ? 'rgba(199,91,38,0.5)' : 'rgba(93,138,160,0.55)'; auBand(ctx, ex, ey, a, len, (hw + 4) * f); ctx.fill();
  ctx.fillStyle = warm ? 'rgba(239,176,85,0.85)' : 'rgba(143,184,201,0.9)'; auBand(ctx, ex, ey, a, len, hw * f); ctx.fill();
  ctx.fillStyle = 'rgba(255,250,235,1)'; auBand(ctx, ex, ey, a, len, hw * 0.42 * f); ctx.fill();
  // heat ripples running down it
  ctx.globalAlpha = 0.5 * f; auEdge(ctx, ex, ey, a, len, 0, PC.hot, 2, [4, 22]);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function drawAuBeams(ctx, G) {
  const b = G.boss;
  if (!b || b.impl !== AURORA) return;
  const [ex, ey] = auEye(b), L = b.lance, A = AUR.LANCE;
  const o = 15, lx = ex + dirX(b.eyeRot) * o, ly = ey + dirY(b.eyeRot) * o;
  if (L) {
    if (L.st === 'aim') auAimBand(ctx, lx, ly, L.a, BEAM_FAR, A.HW, clamp(L.t / A.AIM, 0, 1), L.t > A.AIM - 0.4);
    else if (L.st === 'lock') {
      auAimBand(ctx, lx, ly, L.a, BEAM_FAR, A.HW, 1, true);
      auPivotMark(ctx, L.px, L.py, 1);
    } else {
      auBurnBand(ctx, lx, ly, L.a, BEAM_FAR, A.HW, Math.min(clamp(L.t / 0.1, 0, 1), clamp((A.FIRE - L.t) / 0.2, 0, 1)));
      auPivotMark(ctx, L.px, L.py, 0.6);
    }
  }
  // the bar: blue, an arc crawling round it while it burns
  const B = b.bar;
  if (B.st !== 'off' && b.ctr.alive) {
    const [cx, cy] = auCtrEye(b), a = headingOf(cx - ex, cy - ey), len = Math.hypot(cx - ex, cy - ey);
    if (B.st === 'charge') auAimBand(ctx, ex, ey, a, len, AUR.BAR.HW, clamp(B.t / AUR.BAR.CHARGE, 0, 1), B.t > AUR.BAR.CHARGE - 0.5, false);
    else {
      auBurnBand(ctx, ex, ey, a, len, AUR.BAR.HW, clamp((AUR.BAR.LIVE - B.t) / 0.15, 0, 1) * clamp(B.t / 0.08, 0, 1), false);
      const n = Math.max(6, Math.round(len / 14)), jit = Array.from({ length: n + 1 }, () => rand(-1, 1));
      drawAuBolt(ctx, ex, ey, cx, cy, jit, AUR.BAR.HW + 6, 0.7);
    }
  }
  // the discharge nodes: an arc down to the rail as each one charges
  for (const s of b.dis) {
    if (s.done) continue;
    const th = auNodeTh(s.k), [nx, ny] = auRingXY(b, th, AUR.NODE_R), [rx, ry] = auRingXY(b, th, AUR.R + 6);
    drawAuBolt(ctx, nx, ny - 7, rx, ry, [0, rand(-1, 1), rand(-1, 1), 0], 4, clamp(s.t / 0.65, 0.2, 1));
  }
  // surges: a bright run of rail, arcs jumping between the rails
  for (const s of b.surges) {
    const S = AUR.SURGE, k = s.t < 0.5 ? s.t / 0.5 : 1, span = S.SPAN * k;
    ctx.globalCompositeOperation = 'lighter';
    for (const [w, c, al] of [[16, PC.blue, 0.35], [7, PC.blueHi, 0.8], [2.5, PC.hot, 1]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = al * (s.t < 0.5 ? 0.5 + 0.5 * Math.sin(Game.t * 40) : 1);
      ctx.beginPath(); ctx.arc(b.cx, b.cy, AUR.R, s.th - span / 2 - Math.PI / 2, s.th + span / 2 - Math.PI / 2); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (let j = 0; j < 3; j++) {
      const t = s.th + rand(-span / 2, span / 2), [x0, y0] = auRingXY(b, t, AUR.R - 10), [x1, y1] = auRingXY(b, t + rand(-0.05, 0.05), AUR.R + 10);
      drawAuBolt(ctx, x0, y0, x1, y1, [0, rand(-1, 1), rand(-1, 1), 0], 4, 0.8);
    }
  }
}
// where the lance has locked: a ring on the ground it turns about
function auPivotMark(ctx, x, y, k) {
  ctx.globalAlpha = k * (Math.floor(Game.t * 12) % 2 ? 1 : 0.6);
  ctx.strokeStyle = PC.redHi; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x - 7, y); ctx.moveTo(x + 7, y); ctx.lineTo(x + 18, y);
  ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 7); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 18); ctx.stroke();
  ctx.globalAlpha = 1;
}

// (for the test pilot: G.hazards is rebuilt each frame in act4Update, so these go in after it)
function auHazards(G) {
  const b = G.boss;
  if (!b || b.impl !== AURORA || b.state !== 'fight') return;
  const [ex, ey] = auEye(b), L = b.lance;
  if (L && (L.st !== 'aim' || L.t > AUR.LANCE.AIM * 0.5)) G.hazards.push({ lane: true, x: ex, y: ey, ang: L.a, hw: AUR.LANCE.HW + 14 });
  if (b.bar.st !== 'off' && b.ctr.alive) {
    const [cx, cy] = auCtrEye(b);
    G.hazards.push({ seg: true, x0: ex, y0: ey, x1: cx, y1: cy, hw: AUR.BAR.HW + 14 });
  }
  for (const s of b.surges) for (let j = -1; j <= 1; j++) { const [x, y] = auRingXY(b, s.th + j * AUR.SURGE.SPAN / 2 + s.dir * 0.2); G.hazards.push({ x, y, r: 30 }); }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function auroraInit(G) {
  aceInit(G);
  G.ptLines = [0, 1].map(li => G.ground.filter(o => o.kind === 'aurelay' && o.line === li).sort((a, b) => a.li - b.li));
  G.auWreck = null;
  act4Init(G);
  wingInit(G);
  auArcsInit(G);
}

function auroraUpdate(G, dt) {
  act4Update(G, dt);
  auArcsUpdate(G, dt);
  auHazards(G);
  // a relay in sight, once the Mk1's gone: Sand says what they're for
  if (!G.flags.auRelayTip && G.flags.auMk1 && !G.radio.cur && !G.radio.queue.length) {
    const r = G.ground.find(o => o.kind === 'aurelay' && !o.dead && o.sy > 140 && o.sy < H - 100);
    if (r && !G.briefActive()) {
      G.flags.auRelayTip = true;
      G.say('sand', "Those relays feed the ring. Every one you cut is charge the Mk0 won't have when we get there.", 'tip');
    }
  }
}

function auroraJumped(G, d) {
  if (d > AU.PAD + 400) G.flags.auMk1 = true;
  if (d > AU_ARCS[0][0] + 200) G.flags.auArcTip = true;
}

function auroraStartBoss(G) {
  G.targetScroll = 0;
  spawnAurora(G);
  G.showBanner('WARNING', 'Aurora Mk0', 3.5, PC.redHi);
  G.later(0.3, () => G.say('sand', "That's the Aurora Mk0. It runs the whole ring, so it can fire from any side.", 'brief'));
  
  G.engageWhen(() => G.boss && G.boss.impl === AURORA && G.boss.state === 'fight');
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'swarm', n: 6, x: 300 }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'kite', xs: [150, 450] }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 16, () => G.boss && G.boss.impl === AURORA && G.boss.state !== 'dying', 20);
}

function auroraBar(G) {
  const b = G.boss;
  if (!b || b.impl !== AURORA || b.state === 'dying') return null;
  let hp = Math.max(0, b.hp), max = b.maxHp;
  for (const q of b.guns) { max += q.max; if (q.alive) hp += Math.max(0, q.hp); }
  max += b.ctr.max; if (b.ctr.alive) hp += Math.max(0, b.ctr.hp);
  const sub = b.phase === 3 ? 'OVERCHARGED' : b.phase === 2 && b.ctr.alive ? 'LINKED' : `CHARGE ${Math.round(b.charge * 100)}%`;
  return ['AURORA MK0', hp / max, sub];
}

function auroraDrawUnder(ctx, G) {
  drawAuRing(ctx, G);
  drawAuPad(ctx, G);
}
function auroraDrawGround(ctx, G) {
  drawPtLines(ctx, G);
  drawAuArcTowers(ctx, G);
  drawAuIdle(ctx, G);
}
function auroraDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawAuArcs(ctx, G);
  drawAuBeams(ctx, G);
}

// --- art ----------------------------------------------------------------------
function drawAuLabSpr(g) {
  // a lab block: flat roof, a dish on it, vents and a cold-store annex
  g.beginPath(); g.rect(-26, -17, 52, 34); fillStroke(g, '#6f6d64', '#0e0f0d', 1.2);
  g.fillStyle = '#5c5d55'; g.fillRect(-24, -15, 30, 30);
  g.fillStyle = '#4a4942'; g.fillRect(8, -15, 16, 30);
  g.fillStyle = '#383a35'; for (let k = 0; k < 4; k++) g.fillRect(-21 + k * 7, 9, 4, 3);
  g.beginPath(); g.arc(-9, -3, 9, 0, TAU); fillStroke(g, linGrad(g, -16, -10, -2, 4, ['#ebe2c8', '#88867b']), '#0e0f0d', 0.8);
  g.beginPath(); g.arc(-9, -3, 2, 0, TAU); g.fillStyle = '#383a35'; g.fill();
  g.strokeStyle = '#8fb8c9'; g.lineWidth = 1; g.beginPath(); g.moveTo(12, -10); g.lineTo(20, -10); g.moveTo(12, -4); g.lineTo(20, -4); g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-26, 15, 52, 2);
}
function drawAuHangarSpr(g) {
  // a prototype hangar: a curved roof seen from above, ribs across it,
  // the doors at the south end with a sliver of a jet's nose
  g.beginPath(); g.rect(-30, -22, 60, 44); fillStroke(g, '#4a4942', '#0e0f0d', 1.2);
  g.fillStyle = linGrad(g, -28, 0, 28, 0, ['#5c5d55', '#88867b', '#5c5d55']); g.fillRect(-28, -20, 56, 38);
  g.strokeStyle = 'rgba(14,15,13,0.4)'; g.lineWidth = 1;
  for (let y = -16; y < 18; y += 6) { g.beginPath(); g.moveTo(-28, y); g.lineTo(28, y); g.stroke(); }
  g.fillStyle = '#1b1d1a'; g.fillRect(-20, 18, 40, 4);
  g.fillStyle = '#383a35'; g.beginPath(); g.moveTo(-4, 22); g.lineTo(0, 17); g.lineTo(4, 22); g.closePath(); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-30, -22, 60, 2);
  g.fillStyle = '#8fb8c9'; g.fillRect(-2, -14, 4, 4);
}
function drawAuRelaySpr(g) {
  // a relay: a lattice mast from above with a coil on top, glowing
  g.strokeStyle = '#2b2c26'; g.lineWidth = 1.4;
  g.strokeRect(-10, -10, 20, 20);
  g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, 10); g.moveTo(10, -10); g.lineTo(-10, 10); g.stroke();
  g.beginPath(); g.arc(0, 0, 7, 0, TAU); fillStroke(g, '#4a4942', '#0e0f0d', 1);
  g.strokeStyle = '#8fb8c9'; g.lineWidth = 1.5;
  for (const r of [5, 2.5]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-12, -1, 3, 2); g.fillRect(9, -1, 3, 2);
}
function drawAuArcTowerSpr(g) {
  // an arc tower from above: a square footing, four lattice legs rising to a
  // stack of insulator discs, the electrode ball on top (lit separately)
  g.beginPath(); g.rect(-12, -10, 24, 24); fillStroke(g, '#5c5d55', '#0e0f0d', 1.2);
  g.fillStyle = '#4a4942'; g.fillRect(-10, -8, 20, 20);
  g.fillStyle = PC.yellow; for (const [x, y] of [[-12, -10], [9, -10], [-12, 11], [9, 11]]) g.fillRect(x, y, 3, 3);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.6;
  g.beginPath();
  for (const [x, y] of [[-9, -7], [9, -7], [-9, 11], [9, 11]]) { g.moveTo(x, y); g.lineTo(x * 0.25, -6 + (y + 7) * 0.12); }
  g.stroke();
  g.strokeStyle = '#2b2c26'; g.lineWidth = 0.8;
  g.beginPath(); g.moveTo(-9, -7); g.lineTo(9, 11); g.moveTo(9, -7); g.lineTo(-9, 11); g.stroke();
  for (const [r, y] of [[5, -3], [4.4, -5], [3.8, -7]]) { g.beginPath(); g.ellipse(0, y, r, r * 0.6, 0, 0, TAU); fillStroke(g, '#c9d8de', '#383a35', 0.7); }
  g.beginPath(); g.arc(0, -10, 4, 0, TAU); fillStroke(g, linGrad(g, -3, -13, 3, -7, ['#ebe2c8', '#5d8aa0']), '#0e0f0d', 0.8);
}
function drawAuNodeSpr(g, dead = false) {
  // a discharge node: a hex plinth, an insulator stack, an electrode
  if (dead) {
    // (shot out: a scorch splash under it; the stack snapped off at the
    // plinth and lying across it in pieces, the electrode knocked aside)
    g.fillStyle = 'rgba(14,15,13,0.55)';
    for (const [x, y, r] of [[0, 2, 10], [-6, 5, 6], [6, -2, 6], [3, 7, 5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  g.beginPath();
  for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * 10, Math.sin(a) * 10 + 2); }
  g.closePath(); fillStroke(g, dead ? '#3a3830' : '#5c5d55', '#0e0f0d', 1);
  g.fillStyle = dead ? '#24221e' : '#383a35'; g.fillRect(-6, -2, 12, 8);
  if (!dead) {
    for (const [r, y] of [[4.6, 0], [4, -2.5], [3.4, -5]]) { g.beginPath(); g.ellipse(0, y, r, r * 0.6, 0, 0, TAU); fillStroke(g, '#c9d8de', '#383a35', 0.7); }
    g.beginPath(); g.arc(0, -7, 3.2, 0, TAU); fillStroke(g, linGrad(g, -2, -10, 2, -4, ['#ebe2c8', '#5d8aa0']), '#0e0f0d', 0.8);
  } else {
    // the stub, cracked and burnt at the top
    g.beginPath(); g.ellipse(0, 0, 4.6, 2.8, 0, 0, TAU); fillStroke(g, '#7d878a', '#1b1d1a', 0.7);
    g.fillStyle = '#2a1d14'; g.beginPath(); g.ellipse(0, -0.5, 2.6, 1.5, 0, 0, TAU); g.fill();
    // the rest of the stack, fallen over across the plinth
    for (const [x, y, r] of [[5, 3, 3.6], [8.5, 4.6, 3.1]]) { g.beginPath(); g.ellipse(x, y, r * 0.55, r, 0.5, 0, TAU); fillStroke(g, '#8f9a9e', '#1b1d1a', 0.7); }
    g.beginPath(); g.ellipse(-6, 4, 1.8, 2.6, -0.4, 0, TAU); fillStroke(g, '#6e777a', '#1b1d1a', 0.6);
    // the electrode, knocked off and scorched
    g.beginPath(); g.arc(-7, -5, 2.4, 0, TAU); fillStroke(g, '#4f6b78', '#0e0f0d', 0.7);
    g.strokeStyle = '#0e0f0d'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -6); g.lineTo(0, -2); g.lineTo(-1, 3); g.stroke();
  }
  g.fillStyle = EN_RED; g.fillRect(-6, 8, 12, 2);
}
function drawAuCarriageSpr(g) {
  // the carriage, long along the rail (x); "up" points in at the ring's middle.
  // Bogies at both ends riding the two rails, an armoured hull with raised
  // shoulders, the gun pads, the emitter well, capacitor cells along the back.
  for (const s of [-1, 1]) {
    g.beginPath(); g.rect(s * 41 - 10, -13, 20, 26); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
    g.fillStyle = '#88867b'; for (const y of [-7, 3]) { g.fillRect(s * 41 - 8, y, 6, 4); g.fillRect(s * 41 + 2, y, 6, 4); }
    g.fillStyle = PC.yellow; for (let k = -10; k < 12; k += 6) g.fillRect(s * 41 - 10, k, 3, 3);
  }
  g.beginPath();
  g.moveTo(-48, 10); g.lineTo(-42, -16); g.lineTo(-24, -24); g.lineTo(24, -24); g.lineTo(42, -16); g.lineTo(48, 10); g.lineTo(36, 22); g.lineTo(-36, 22); g.closePath();
  fillStroke(g, linGrad(g, 0, -24, 0, 22, ['#7a7970', '#55544c', '#3a3b36']), '#0e0f0d', 1.4);
  // armour plates and rivets
  g.strokeStyle = 'rgba(14,15,13,0.45)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-30, -18); g.lineTo(-30, 18); g.moveTo(30, -18); g.lineTo(30, 18); g.moveTo(-42, 2); g.lineTo(42, 2); g.stroke();
  g.fillStyle = '#9a988c'; for (const x of [-44, -34, 34, 44]) for (const y of [-6, 8]) g.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
  // the shoulders under the gun pads
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 26, -22); g.lineTo(s * 46, -12); g.lineTo(s * 46, 0); g.lineTo(s * 26, 0); g.closePath(); fillStroke(g, '#4a4942', '#0e0f0d', 0.8); }
  // capacitor bank along the back (cells lit at runtime)
  g.beginPath(); g.rect(-27, 8, 54, 11); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.fillStyle = '#4f7183'; for (let k = 0; k < 6; k++) g.fillRect(-24.5 + k * 8.4, 10, 5.4, 7);
  g.fillStyle = '#c9d8de'; for (let k = 0; k < 6; k++) g.fillRect(-24.5 + k * 8.4, 10, 5.4, 1.2);
  // the emitter well, a collar round it
  g.beginPath(); g.arc(0, -10, 15, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 1.2);
  g.beginPath(); g.arc(0, -10, 11, 0, TAU); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.8);
  g.strokeStyle = '#c79a2e'; g.lineWidth = 1; for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.beginPath(); g.moveTo(Math.cos(a) * 12, -10 + Math.sin(a) * 12); g.lineTo(Math.cos(a) * 15, -10 + Math.sin(a) * 15); g.stroke(); }
  // gun pads
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 38, -6, 11, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 1); g.beginPath(); g.arc(s * 38, -6, 7, 0, TAU); g.fillStyle = '#2b2c26'; g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-36, 20, 72, 2);
  g.fillStyle = PC.yellow; for (let k = -3; k <= 3; k += 2) g.fillRect(k * 5 - 2, -23, 4, 2);
}
function drawAuCounterSpr(g, wreck = false) {
  // the counterweight: a heavy ballast block on two bogies, a smaller
  // emitter facing in, coil housings along it (lit at runtime)
  const hull = wreck ? ['#5a554c', '#37332d'] : ['#66655d', '#3d3e38'];
  for (const s of [-1, 1]) {
    g.beginPath(); g.rect(s * 28 - 9, -11, 18, 22); fillStroke(g, wreck ? '#1e1d1a' : '#2b2c26', '#0e0f0d', 1);
    g.fillStyle = wreck ? '#4a3a2c' : '#88867b'; for (const y of [-7, 3]) { g.fillRect(s * 28 - 7, y, 5, 4); g.fillRect(s * 28 + 2, y, 5, 4); }
  }
  g.beginPath(); g.moveTo(-33, -12); g.lineTo(-26, -17); g.lineTo(26, -17); g.lineTo(33, -12); g.lineTo(33, 14); g.lineTo(-33, 14); g.closePath();
  fillStroke(g, linGrad(g, 0, -17, 0, 14, hull), '#0e0f0d', 1.3);
  g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1;
  for (let x = -24; x <= 24; x += 8) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x, 12); g.stroke(); }
  // coil housings
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 17, 0, 6, 0, TAU); fillStroke(g, wreck ? '#2a2723' : '#4f7183', '#0e0f0d', 0.9); if (!wreck) { g.strokeStyle = '#c9d8de'; g.lineWidth = 0.8; g.beginPath(); g.arc(s * 17, 0, 3.5, 0, TAU); g.stroke(); } }
  // the emitter
  g.beginPath(); g.arc(0, -12, 8, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  if (!wreck) { g.fillStyle = '#8fb8c9'; g.beginPath(); g.arc(0, -13, 3.5, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-33, 12, 66, 2);
  if (wreck) {
    // burnt through: scorch, a split in the hull, the emitter shattered
    g.fillStyle = 'rgba(14,15,13,0.55)'; for (const [x, y, r] of [[-12, 2, 9], [10, -6, 7], [22, 6, 6]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.strokeStyle = '#0e0f0d'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-4, -17); g.lineTo(2, -4); g.lineTo(-3, 6); g.lineTo(3, 14); g.stroke();
    g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(-1, -12, 4, 0, TAU); g.fill();
    g.fillStyle = '#c75b26'; g.fillRect(-2, -3, 3, 2); g.fillRect(12, -7, 2, 2);
  }
}
function drawAuGunSpr(g, wreck = false) {
  // a twin gun on the carriage: a round mount, the barrels forward ("up")
  g.beginPath(); g.arc(0, 2, 10, 0, TAU); fillStroke(g, wreck ? '#2e2c27' : '#6f6d64', '#0e0f0d', 1);
  if (!wreck) {
    for (const s of [-1, 1]) { g.beginPath(); g.rect(s * 4 - 2, -17, 4, 17); fillStroke(g, '#4a4942', '#0e0f0d', 0.8); g.fillStyle = '#b0ad9f'; g.fillRect(s * 4 - 2, -17, 4, 2.5); }
    g.beginPath(); g.roundRect(-8, -7, 16, 14, 3); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#6f6d64', '#a09c8d', '#5c5d55']), '#0e0f0d', 1);
    g.fillStyle = '#383a35'; g.fillRect(-4, -3, 8, 3);
    g.fillStyle = EN_RED; g.fillRect(-8, 4, 16, 2);
  } else {
    // knocked askew: one barrel bent off to the side, the other snapped,
    // the housing split open and scorched, an ember inside
    g.beginPath(); g.moveTo(-4, -6); g.lineTo(-9, -15); g.lineTo(-6, -16); g.lineTo(-1, -7); g.closePath(); fillStroke(g, '#6a655b', '#0e0f0d', 0.8);
    g.beginPath(); g.rect(2.5, -11, 4, 6); fillStroke(g, '#57524a', '#0e0f0d', 0.8);
    g.beginPath(); g.moveTo(-8, -6); g.lineTo(7, -8); g.lineTo(9, 5); g.lineTo(-7, 7); g.closePath(); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#5e584e', '#7d776a', '#4a453e']), '#0e0f0d', 1);
    g.fillStyle = 'rgba(14,15,13,0.55)'; g.beginPath(); g.arc(-1, 0, 4.5, 0, TAU); g.fill();
    g.strokeStyle = '#0e0f0d'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-6, -5); g.lineTo(0, 1); g.lineTo(-2, 6); g.stroke();
    g.fillStyle = '#e08236'; g.fillRect(-2, -1, 2.5, 2.5);
  }
}
function drawAuLensSpr(g) {
  // the emitter head: a turning mount, a long finned barrel, the lens at its tip ("up")
  g.beginPath(); g.arc(0, 6, 11, 0, TAU); fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#383a35', '#6f6d64', '#383a35']), '#0e0f0d', 1.1);
  g.beginPath(); g.arc(0, 6, 6, 0, TAU); g.fillStyle = '#2b2c26'; g.fill();
  g.beginPath(); g.moveTo(-6, 2); g.lineTo(-5, -14); g.lineTo(5, -14); g.lineTo(6, 2); g.closePath();
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#383a35', '#9a988c', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = '#1b1d1a'; for (const y of [-11, -7, -3]) g.fillRect(-8, y, 16, 2);
  g.fillStyle = '#c79a2e'; g.fillRect(-6, 0, 12, 1.5);
  g.beginPath(); g.arc(0, -15, 5, 0, TAU); fillStroke(g, '#c9d8de', '#0e0f0d', 0.9);
  g.beginPath(); g.arc(-1, -16, 2, 0, TAU); g.fillStyle = '#fff6d6'; g.fill();
}
function buildAuroraSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.auLab = P(56, 38, drawAuLabSpr);
  SPR.auHangar = P(64, 48, drawAuHangarSpr);
  SPR.auRelay = P(28, 28, drawAuRelaySpr);
  SPR.auArcTower = P(30, 32, drawAuArcTowerSpr);
  SPR.auNode = P(24, 26, g => drawAuNodeSpr(g));
  SPR.auNodeDead = P(24, 26, g => drawAuNodeSpr(g, true));
  SPR.auCarriage = P(104, 52, drawAuCarriageSpr);
  SPR.auCounter = P(72, 38, g => drawAuCounterSpr(g));
  SPR.auCounterWreck = P(72, 38, g => drawAuCounterSpr(g, true));
  SPR.auGun = P(26, 38, g => drawAuGunSpr(g));
  SPR.auGunWreck = P(26, 38, g => drawAuGunSpr(g, true));
  SPR.auLens = P(26, 44, drawAuLensSpr);
  SPR.bArc = ballSprite('#5d8aa0', '#fff6d6', 5);
}
