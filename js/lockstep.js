'use strict';
// ---------------------------------------------------------------------------
// Operation Lockstep (Act III, mission 16): the Mittel canal climbs to
// Vossberg through a flight of locks, and every shell for the front comes up
// it by barge. Break a lock gate and the pound above it drains: any barge in
// that stretch settles into the mud and stays there.
//
// Boss: the Ironside, an ironclad moored in the summit lock chamber. While the
// chamber is full her belt is under water and rounds skip off her deck; her
// turrets and the two lock towers keep you busy. Break the lower gate and the
// chamber empties: she sits on the bottom, exposed, and fights like it. Above
// her the head gate (it can't be broken) holds back the canal beyond.
//
// Halfway up, the canal runs through the Grauweiher lake: a seaplane station
// on the south shore, gunboats and flak rafts on the water, batteries on the
// islands. A fixed gate at the foot of the lake holds it, whatever drains
// below (its gatehouses can be wrecked); a lock at its head can be broken to
// drain the canal above.
// ---------------------------------------------------------------------------

const LS = {
  X: 300, HW: 44,
  LOCKS: [2150, 3950, 8300, 10050, 11850],  // the breakable gates (8300: the lake's head)
  LGATE: 5210,                              // the fixed gate at the lake's foot
  LAKE0: 4560, LAKE1: 8860,                 // the Grauweiher stretch
  BOSS: 13600, GEN_END: 17300,
};
LS.LOWER = LS.BOSS + 380; LS.SHIP = LS.BOSS + 520; LS.UPPER = LS.BOSS + 660; LS.CANAL_END = LS.GEN_END + 300;
// (a fixed shape, so the shores always meet the canal in the same place)
LS.LAKE = { x: 300, d: 6750, rx: 285, ry: 1450, ph: [4.4, 3.63, 5.45] };
LS.ISLANDS = [{ x: 122, d: 6750, rx: 56, ry: 82 }, { x: 480, d: 7150, rx: 58, ry: 80 }];
const LS_STOPS = [[-1e9, [84, 86, 64]], [3000, [80, 82, 62]], [LS.LAKE0, [78, 84, 64]], [LS.LAKE1, [80, 82, 62]], [11300, [86, 84, 66]], [1e9, [86, 84, 66]]];
const smooth01 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function generateLockstep(seed) {
  const L = LS.LAKE, lakeLo = L.d - L.ry, lakeHi = L.d + L.ry;
  const m = act3Map(seed, {
    salt: 0x10c4573e, stops: LS_STOPS, end: LS.GEN_END,
    // the road swings off the east edge round the lake
    road: { to: LS.BOSS + 340, fn: d => 486 + 10 * Math.sin(d * 0.0009) + 165 * smooth01(lakeLo - 500, lakeLo + 50, d) * (1 - smooth01(lakeHi - 50, lakeHi + 500, d)) },
    canal: { x: LS.X, hw: LS.HW, from: -300, to: LS.CANAL_END, amp: 0, selfDrawn: true },
    lakes: [Object.assign({}, L, { isl: LS.ISLANDS })],
    houses: [[400, 1500], [4200, 4560], [8900, 9500], [12400, 13100]],
    lots: LS.LOCKS.concat([LS.LGATE]).flatMap(d => [[d - 70, d + 70, 170, 236, 'c'], [d - 70, d + 70, 364, 430, 'c']]),
    trees: { step: 60, skip: [[LS.BOSS + 200, LS.BOSS + 900, 0.9]] },
  });
  // pounds: the stretches of water between gates (index i lies above gate i-1)
  const gates = LS.LOCKS.concat([LS.LGATE, LS.LOWER, LS.UPPER]).sort((a, b) => a - b);
  m.pounds = [];
  let lo = -1e9;
  for (const g of gates) { m.pounds.push({ d0: lo, d1: g, level: 1, drain: 0 }); lo = g; }
  m.pounds.push({ d0: lo, d1: 1e9, level: 1, drain: 0 });
  m.paintExtra = paintLockstepExtra;
  // where the canal meets the lake: the lowest and highest d at which its
  // whole width (walls and all) is open water
  const wide = d => { for (let x = LS.X - LS.HW - 10; x <= LS.X + LS.HW + 10; x += 6) if (!m.inLake(x, d)) return false; return true; };
  let slo = lakeLo; while (slo < L.d && !wide(slo)) slo += 4;
  let shi = lakeHi; while (shi > L.d && !wide(shi)) shi -= 4;
  m.lsShore = [slo + 6, shi - 6];
  m.reserve = (x, d, r) => d > LS.BOSS + 300 && d < LS.UPPER + 60 && Math.abs(x - LS.X) < 170 + r;
  // the seaplane moorings: just off the south shore, each with a jetty back to the bank
  m.lsMoor = [];
  for (const x of [100, 142, 184]) {
    let shore = lakeLo - 100;
    while (shore < L.d && !m.inLake(x, shore)) shore += 8;
    let d = shore;
    while (d < L.d && !m.inLake(x, d, -26)) d += 8;
    m.lsMoor.push({ x, d: d + 6, shore });
  }
  return m;
}

const poundAt = (m, d) => m.pounds.find(p => d >= p.d0 && d < p.d1);

// the canal itself: stone walls, a mud bed (the water is drawn live on top),
// and the lock chambers
function paintLockstepExtra(g, c) {
  const { d0, d1 } = c, x0 = LS.X - LS.HW, x1 = LS.X + LS.HW;
  const Lk = c.m.lakes[0];
  if (Lk && d1 > Lk.d - Lk.ry * 1.15 && d0 < Lk.d + Lk.ry * 1.15) {
    // jetties out to the seaplane moorings
    for (const M of c.m.lsMoor || []) {
      if (M.d < d0 - 80 || M.shore > d1 + 80) continue;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(M.x + 9, -(M.d - 10), 6, M.d - M.shore + 6);
      g.fillStyle = '#6a4e36'; g.fillRect(M.x + 6, -(M.d - 14), 6, M.d - M.shore);
      g.fillStyle = 'rgba(0,0,0,0.3)'; for (let d = M.shore; d < M.d - 14; d += 5) g.fillRect(M.x + 6, -d, 6, 1);
    }
  }
  // the canal runs into the lake at its foot and out again at its head
  const [s0, s1] = c.m.lsShore;
  for (const [ra, rb] of [[-300, s0], [s1, LS.CANAL_END]]) paintCanalRun(g, c, Math.max(ra, d0 - 40), Math.min(rb, d1 + 40), ra, rb);
  // lock quays: a wider stone apron either side of each gate
  for (const gd of LS.LOCKS.concat([LS.LGATE, LS.LOWER, LS.UPPER])) {
    if (gd < d0 - 100 || gd > d1 + 100) continue;
    g.fillStyle = '#717068'; g.fillRect(x0 - 26, -gd - 30, 16, 60); g.fillRect(x1 + 10, -gd - 30, 16, 60);
    g.fillStyle = '#4f4e48'; for (const s of [-1, 1]) for (const k of [-18, 0, 18]) g.fillRect(LS.X + s * (LS.HW + 18) - 3, -gd + k - 3, 6, 6);
  }
  // the summit lock: a long chamber with heavy walls
  const a = LS.LOWER - 20, b = LS.UPPER + 20;
  if (b > d0 - 40 && a < d1 + 40) {
    g.fillStyle = '#717068'; g.fillRect(x0 - 30, -b, 20, b - a); g.fillRect(x1 + 10, -b, 20, b - a);
    g.fillStyle = '#a09c8d'; g.fillRect(x0 - 30, -b, 20, 2); g.fillRect(x1 + 10, -b, 20, 2);
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let d = a; d < b; d += 30) { g.fillRect(x0 - 30, -d, 20, 1); g.fillRect(x1 + 10, -d, 20, 1); }
    g.fillStyle = EN_RED; g.fillRect(x0 - 30, -(LS.SHIP), 4, 16); g.fillRect(x1 + 26, -(LS.SHIP), 4, 16);
  }
  return null;
}

// one stretch of canal, lo..hi of the run ra..rb: stone walls and a mud bed,
// with pier heads where a run ends at the lake
function paintCanalRun(g, c, lo, hi, ra, rb) {
  const x0 = LS.X - LS.HW, x1 = LS.X + LS.HW;
  if (lo < hi) {
    g.fillStyle = '#5c5d55'; g.fillRect(x0 - 10, -hi, LS.HW * 2 + 20, hi - lo);
    g.fillStyle = '#88867b'; g.fillRect(x0 - 10, -hi, 2, hi - lo); g.fillRect(x1 + 8, -hi, 2, hi - lo);
    g.fillStyle = '#3f3b2a'; g.fillRect(x0, -hi, LS.HW * 2, hi - lo);
    const r = makeRng(hashSeed(c.m.seed, c.k, ra > 0 ? 72 : 71));
    for (let i = 0; i < 26; i++) {
      const x = r.range(x0 + 4, x1 - 4), d = r.range(lo, hi);
      g.fillStyle = r.chance(0.5) ? 'rgba(34,53,62,0.7)' : 'rgba(24,22,16,0.5)';
      g.beginPath(); g.ellipse(x, -d, r.range(4, 12), r.range(3, 7), 0, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,0.25)'; for (let d = Math.ceil(lo / 24) * 24; d < hi; d += 24) { g.fillRect(x0 - 10, -d, 10, 1); g.fillRect(x1, -d, 10, 1); }
  }
  // pier heads where the run meets the lake
  for (const e of [rb, ra]) {
    if (e === -300 || e === LS.CANAL_END || e < lo - 2 || e > hi + 2) continue;
    g.fillStyle = 'rgba(0,0,0,0.3)'; for (const s of [-1, 1]) g.fillRect(LS.X + s * (LS.HW + 7) - 7 + 3, -e - 9 + 3, 14, 18);
    g.fillStyle = '#717068'; for (const s of [-1, 1]) g.fillRect(LS.X + s * (LS.HW + 7) - 7, -e - 9, 14, 18);
    g.fillStyle = '#a09c8d'; for (const s of [-1, 1]) g.fillRect(LS.X + s * (LS.HW + 7) - 7, -e - 9, 14, 2);
  }
}

// --- art ----------------------------------------------------------------------
function drawLockGate(g, broken = false) {
  // two steel mitre leaves across the canal
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    if (broken) { g.translate(30, 2); g.rotate(0.5); }
    g.beginPath(); g.moveTo(0, -3); g.lineTo(44, -7); g.lineTo(44, 3); g.lineTo(0, 7); g.closePath();
    fillStroke(g, linGrad(g, 0, -7, 0, 7, ['#717068', '#3d3e39']), '#1b1d1a', 1);
    g.fillStyle = '#2f302b'; for (let x = 6; x < 44; x += 8) g.fillRect(x, -5, 1.5, 10);
    g.fillStyle = EN_RED; g.fillRect(40, -6, 4, 9);
    g.restore();
  }
}
function drawWinch(g) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-12, -9, 28, 24);
  g.beginPath(); g.rect(-14, -12, 28, 24); fillStroke(g, linGrad(g, 0, -12, 0, 12, ['#7a5638', '#5a4030']), '#1b1d1a', 1);
  g.fillStyle = '#3d3e39'; g.fillRect(-14, -12, 28, 6);
  g.beginPath(); g.arc(0, 4, 5, 0, TAU); fillStroke(g, '#383a35', '#1b1d1a', 0.8);
}
function drawIronside(g) {
  // an armored monitor, bow up: a long low hull, a casemate citadel, funnel
  polyS(g, [[0, -78], [13, -64], [19, -40], [20, 52], [16, 74], [-16, 74], [-20, 52], [-19, -40], [-13, -64]]);
  fillStroke(g, linGrad(g, -20, 0, 20, 0, ['#2b2c26', '#5d5f56', '#2b2c26']), '#0e0f0d', 1.4);
  g.fillStyle = '#3d3e37'; g.fillRect(-15, -54, 30, 120);
  g.fillStyle = 'rgba(0,0,0,0.22)'; for (let y = -50; y < 64; y += 10) g.fillRect(-15, y, 30, 1.5);
  g.beginPath(); g.roundRect(-13, -12, 26, 34, 3); fillStroke(g, linGrad(g, 0, -12, 0, 22, ['#5d5f56', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-9, -9, 18, 3);
  g.beginPath(); g.ellipse(0, 12, 6, 7, 0, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.fillStyle = '#121310'; g.beginPath(); g.ellipse(0, 12, 3.5, 4.5, 0, 0, TAU); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-20, 30, 40, 3);
  for (const s of [-1, 1]) for (const y of [-30, 40]) { g.fillStyle = '#1b1d1a'; g.fillRect(s * 18 - 2, y, 4, 8); }
}
function drawIturret(g) {
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#383a35', '#717068', '#383a35']), '#0e0f0d', 1.1);
  g.fillStyle = '#1b1d1a'; g.fillRect(-5, -26, 3.5, 18); g.fillRect(1.5, -26, 3.5, 18);
  g.fillStyle = '#4f4e48'; g.fillRect(-7, -9, 14, 6);
}
// the head gate above the summit lock: heavier leaves under a footbridge
function drawHeadGate(g) {
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    g.beginPath(); g.moveTo(0, -1); g.lineTo(46, -6); g.lineTo(46, 6); g.lineTo(0, 9); g.closePath();
    fillStroke(g, linGrad(g, 0, -6, 0, 9, ['#5d5f56', '#2f302b']), '#0e0f0d', 1);
    g.fillStyle = '#1b1d1a'; for (let x = 5; x < 46; x += 7) g.fillRect(x, -4, 2, 11);
    g.restore();
  }
  // the walkway across, with its railings
  g.beginPath(); g.rect(-56, -15, 112, 8); fillStroke(g, linGrad(g, 0, -15, 0, -7, ['#a09c8d', '#717068']), '#1b1d1a', 1);
  g.fillStyle = '#383a35'; for (let x = -52; x <= 52; x += 8) g.fillRect(x, -15, 1.5, 8);
  g.fillStyle = '#2f302b'; g.fillRect(-56, -16, 112, 1.5); g.fillRect(-56, -7.5, 112, 1.5);
  for (const s of [-1, 1]) { g.beginPath(); g.rect(s * 56 - 6, -17, 12, 28); fillStroke(g, '#5c5d55', '#1b1d1a', 1); }
}
// a lake gunboat, bow up: armored hull, a flak mount forward, wheelhouse aft
function drawLakeBoat(g) {
  polyS(g, [[0, -27], [8, -15], [10, 6], [9, 22], [-9, 22], [-10, 6], [-8, -15]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#2f302b', '#6a6c63', '#2f302b']), '#0e0f0d', 1.2);
  g.fillStyle = '#4a4b45'; g.fillRect(-6, -14, 12, 32);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = -12; y < 18; y += 6) g.fillRect(-6, y, 12, 1);
  g.beginPath(); g.roundRect(-6, 6, 12, 11, 2); fillStroke(g, linGrad(g, 0, 6, 0, 17, ['#717068', '#4a4b45']), '#0e0f0d', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-4, 7, 8, 2);
  g.fillStyle = EN_RED; g.fillRect(-9, 19, 18, 2);
}
// a floatplane moored on the water: high wing, twin floats
function drawSeaplane(g) {
  for (const s of [-1, 1]) {
    g.beginPath(); g.roundRect(s * 11 - 3, -13, 6, 28, 3); fillStroke(g, linGrad(g, s * 11 - 3, 0, s * 11 + 3, 0, ['#4a4b45', '#88867b', '#4a4b45']), '#0e0f0d', 1);
  }
  g.beginPath(); g.roundRect(-4, -18, 8, 36, 3); fillStroke(g, linGrad(g, -4, 0, 4, 0, ['#4f5340', '#7d8268', '#4f5340']), '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-28, -6, 56, 9, 3); fillStroke(g, linGrad(g, 0, -6, 0, 3, ['#7d8268', '#565a45']), '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-10, 13, 20, 5, 2); fillStroke(g, '#5e624c', '#0e0f0d', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-2.5, -11, 5, 4);
  g.fillStyle = EN_RED; g.fillRect(-27, -5, 4, 7); g.fillRect(23, -5, 4, 7);
  g.fillStyle = '#1b1d1a'; g.fillRect(-7, -20, 14, 1.5);
}
// an anchored flak raft: a pontoon with a sandbagged gun pit
function drawFlakRaft(g) {
  g.beginPath(); g.rect(-15, -15, 30, 30); fillStroke(g, linGrad(g, 0, -15, 0, 15, ['#6a4e36', '#4a3626']), '#0e0f0d', 1.2);
  g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = -12; y < 15; y += 5) g.fillRect(-15, y, 30, 1);
  g.fillStyle = '#383a35'; for (const [x, y] of [[-15, -15], [11, -15], [-15, 11], [11, 11]]) g.fillRect(x, y, 4, 4);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    g.beginPath(); g.ellipse(Math.cos(a) * 10, Math.sin(a) * 10, 3.5, 2.5, a + Math.PI / 2, 0, TAU); fillStroke(g, '#8c8364', '#3b3424', 0.8);
  }
}
function buildLockstepSprites() {
  SPR.headGate = new PSprite(124, 40, drawHeadGate);
  SPR.lgunboat = new PSprite(26, 58, drawLakeBoat);
  SPR.seaplane = new PSprite(62, 44, drawSeaplane);
  SPR.flakraft = new PSprite(36, 36, drawFlakRaft);
  SPR.lockGate = new PSprite(96, 22, g => drawLockGate(g));
  SPR.lockGateBroken = new PSprite(96, 60, g => drawLockGate(g, true));
  SPR.winch = new PSprite(32, 28, drawWinch);
  SPR.ironside = new PSprite(44, 160, drawIronside);
  SPR.iturret = new PSprite(28, 56, drawIturret);
}

// --- units -------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  lockgate: { spr: 'lockGate', hp: 130, rect: [44, 12], score: 1500, credits: 220, size: 40, sh: 2, onKill: lockGateDown },
  winch: { spr: 'winch', hp: 36, rect: [14, 12], score: 400, credits: 70, size: 26, sh: 3 },
  ironside: { spr: null, hp: 720, rect: [18, 70], score: 15000, credits: 2400, size: 90, update: updateIronside, onKill: ironsideDown },
  iturret: { spr: null, hp: 110, r: 14, score: 1500, credits: 200, size: 30, update: updateIturret, draw: drawIturretUnit },
  sgate: { spr: 'lockGate', hp: 220, rect: [44, 12], score: 2500, credits: 300, size: 46, update: o => { o.tx = o.sx; o.ty = o.sy; return false; }, onKill: summitGateDown },
});
for (const k of ['ironside', 'iturret', 'sgate']) BOSS_PARTS.add(k);
// the Grauweiher flotilla
Object.assign(GROUND_TYPES, {
  lgunboat: { spr: 'lgunboat', turret: 'flakTurret', tOff: -9, hp: 90, rect: [10, 26], score: 1200, credits: 160, size: 34, sh: 0, water: true, sink: 2.2, turn: 2.4, update: updateLakeBoat, fire: fireBarge },
  seaplane: { spr: 'seaplane', hp: 30, rect: [26, 16], score: 600, credits: 90, size: 34, sh: 0, water: true, sink: 1.6 },
  flakraft: { spr: 'flakraft', turret: 'flakTurret', hp: 70, r: 16, score: 800, credits: 110, size: 30, sh: 0, water: true, sink: 1.8, turn: 3.0, fire: fireFlakRaft },
});

// round and round its stretch of the lake
function updateLakeBoat(o, dt) {
  o.ph += o.w * dt;
  const c = Math.cos(o.ph), s = Math.sin(o.ph);
  o.x = o.cx + o.ax * c; o.d = o.cd + o.ad * s;
  o.rot = headingOf(-o.ax * s * o.w, -o.ad * c * o.w);
  o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 24, 0.5);
  return true;
}
function fireFlakRaft(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt;
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.25) return;
  o.fireT = rand(2.2, 2.9) / G.diff; o.muzzle = 0.12;
  flakShell(o.tx, o.ty, clamp(p.x + p.vx * 0.5, 30, W - 30), clamp(p.y + p.vy * 0.5, 80, H - 40), 260, 8);
}
// a barge sitting in the mud doesn't sink: it just burns where it lies
GROUND_TYPES.barge.onKill = o => {
  if (!o.stranded) return;
  o.dead = true;
  explosion(o.sx, o.sy, 40, { ground: true });
  explosion(o.sx, o.sy + rand(-30, 30), 28, { ground: true });
  Terrain.decal(o.x, o.d, 50, decalWreck(SPR.barge, o.rot, 24));
  Game.smokers.push({ x: o.x, d: o.d, t: 8, rate: 0.08, size: 12, cd: 0 });
  return false;
};

function decalBrokenGate(g, x, y) {
  const img = SPR.lockGateBroken.get(0).img, w = img.width / PX, h = img.height / PX;
  g.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}

// a pound drains: the water falls away over a few seconds, spray at the gap
function drainPound(G, idx, gx, gd) {
  const P = G.map.pounds[idx];
  if (!P || P.drain) return;
  P.drain = 0.01;
  G.lsSpray = (G.lsSpray || []).concat([{ x: gx, d: gd, t: 4 }]);
}

function lockGateDown(o) {
  const G = Game, m = G.map;
  const idx = m.pounds.findIndex(p => Math.abs(p.d0 - o.d) < 2);
  drainPound(G, idx, o.x, o.d);
  Terrain.decal(o.x, o.d, 50, decalBrokenGate);
  G.shake(8);
  const n = (G.lsGates = (G.lsGates || 0) + 1);
  if (n === 1) G.later(1.2, () => G.say('tinker', "The gate's gone and the whole pound above it is pouring out! Anything floating up there is sitting in the mud now.", 'chatter'));
  if (n === 2) G.later(1.0, () => G.say('enemy', 'Canal control, another gate is down! The barges in the third pound are aground!', 'chatter'));
}

// ---------------------------------------------------------------------------
function placeLockstep(m, seed) {
  const R = makeRng(seed ^ 0x4c0c57e9);
  const { add, reserve, place, finish } = groundPlacer(m);
  const guns = list => list.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-12, 12), opts || {}));
  // the locks, each with a winch house on both quays
  for (const d of LS.LOCKS) {
    add('lockgate', LS.X, d, { tag: 'gates' });
    for (const s of [-1, 1]) { add('winch', LS.X + s * 104, d + (s < 0 ? 30 : -30), { tag: 'winches' }); reserve(LS.X + s * 104, d, 30); }
  }
  // the lake's fixed gate: no breaking it, but its gatehouses burn
  for (const s of [-1, 1]) { add('winch', LS.X + s * 104, LS.LGATE + (s < 0 ? 30 : -30), { tag: 'winches' }); reserve(LS.X + s * 104, LS.LGATE, 30); }
  // barge convoys in every pound (they push up toward the next gate)
  const convoy = (d, n) => { for (let i = 0; i < n; i++) add('barge', LS.X + (i % 2 ? 17 : -17), d + i * 110, { tag: 'barges', speed: R.range(11, 15), lane: i % 2 ? 17 : -17, slow: 2.1, fireT: rand(1.5, 3) }); };
  convoy(1950, 2); convoy(2700, 3); convoy(4400, 3); convoy(10650, 3); convoy(12200, 3);
  // out on the lake
  convoy(6050, 2); convoy(7700, 2);
  // up in the pounds above the gates, waiting their turn at the next lock
  convoy(3600, 2); convoy(9700, 2); convoy(11450, 2);

  guns([
    ['aa', 120, 1920], ['flak', 470, 1960], ['sam', 80, 2100],
    ['flak', 130, 2500], ['ripsaw', 540, 2750], ['aa', 60, 3000], ['flak', 90, 3450],
    ['aa', 520, 3700], ['ripsaw', 60, 4150],
  ]);
  // --- the Grauweiher: the seaplane station and guns on the south shore,
  // gunboats and flak rafts on the water, a battery on each island
  guns([['aa', 90, 4720], ['flak', 520, 4780], ['sam', 470, 5120], ['aa', 60, 5180]]);
  for (const [k, x, d] of [['hangar', 150, 5300], ['fuel', 64, 5330], ['fuel', 92, 5290], ['warehouse', 120, 5140]]) place(k, x, d);
  const wet = (x, d) => { for (let i = 0; i < 30 && !m.inLake(x, d, -18); i++) { x += (LS.LAKE.x - x) * 0.06; d += (LS.LAKE.d - d) * 0.04; } return [x, d]; };
  const lake = (kind, x, d, opts) => { const [px, pd] = wet(x, d); return add(kind, px, pd, Object.assign({ tag: 'lake' }, opts || {})); };
  for (const M of m.lsMoor) lake('seaplane', M.x, M.d, { rot: R.range(-0.2, 0.2) });
  [[140, 6150, 50, 150], [462, 6500, 48, 165], [150, 7300, 54, 170], [448, 7720, 44, 120]].forEach(([cx, cd, ax, ad], i) =>
    lake('lgunboat', cx + ax, cd, { cx, cd, ax, ad, ph: i * 1.7, w: (i % 2 ? 1 : -1) * 0.34, fireT: rand(1.5, 3) }));
  for (const [x, d] of [[420, 6280], [190, 6960], [396, 7460], [186, 7760]]) lake('flakraft', x, d, { fireT: rand(1, 2.5) });
  add('sam', 112, 6712); add('aa', 136, 6800);
  add('flak', 470, 7112); add('ripsaw', 490, 7196);
  guns([['flak', 80, 8350], ['aa', 520, 8420], ['sam', 90, 8700]]);

  add('flakturm', 110, 9300, { tag: 'flakturm' }); reserve(110, 9300, 50);
  guns([
    ['flak', 540, 9350], ['sam', 70, 9850], ['ripsaw', 530, 10550], ['flak', 70, 10600],
    ['aa', 520, 10700], ['sam', 90, 10950], ['ripsaw', 70, 11450], ['aa', 520, 11650],
    ['sam', 70, 12050], ['flak', 530, 12250],
  ]);

  // the summit lock: the Ironside in the chamber, her turrets, the lower gate
  // and a lock tower either side
  const D = LS.SHIP;
  const ship = add('ironside', LS.X, D, { tag: 'boss', deck: true, vstate: 'idle', broadT: 4, markT: 3, ph2: false, settle: 0 });
  ship.parts = [
    add('iturret', LS.X, D - 46, { deck: true, ship, oy: -46, trot: Math.PI, fireT: 1.5, k: 0 }),
    add('iturret', LS.X, D + 44, { deck: true, ship, oy: 44, trot: Math.PI, fireT: 3.0, k: 1 }),
  ];
  ship.gate = add('sgate', LS.X, LS.LOWER, { deck: true, ship });
  ship.towers = [-1, 1].map(s => add('flakturm', LS.X + s * 120, LS.LOWER + 20, { deck: true, ship, fast: 0.4 }));
  return finish();
}

// ---------------------------------------------------------------------------
function lockstepScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is the Mittel canal. Every shell for the Vossberg front comes up these locks by barge. Break the gates and the canal runs dry.");
  brief(250, 'tinker', "Bust a gate and the water above it drains out, Lead. Any barge caught in that stretch is stuck in the mud.");
  wave(1200, { type: 'cross', left: false, n: 6 });
  wave(1400, { type: 'sabre', xs: [180, 420] });
  wave(1700, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(1850, 'enemy', 'Canal control to all locks: aircraft over the lower flight! Gunners to the quays!');
  wave(2050, { type: 'lancer', xs: [160, 440] });
  wave(2400, { type: 'transport', x: 450, drop: 'ammoSpecial', escorts: true });
  wave(2750, { type: 'uturn', left: true, n: 6 });
  wave(3100, { type: 'vulture', xs: [300] });
  wave(3450, { type: 'sabre', xs: [160, 300, 440] });
  wave(3800, { type: 'hover', xs: [180, 420], drop: 'repair' });

  // the Grauweiher
  brief(4620, 'tinker', "Canal runs through the Grauweiher up ahead, Lead. Seaplane station on the south shore, gunboats out on the water.");
  wave(5200, { type: 'sabre', xs: [160, 440] });
  chat(5350, 'enemy', 'Grauweiher station, the raider is over the lake! Gunboats, open fire!');
  wave(5550, { type: 'cross', left: true, n: 6 });
  wave(5900, { type: 'transport', x: 450, drop: 'ammoMain', escorts: true });
  wave(6250, { type: 'lancer', xs: [160, 300, 440] });
  wave(6600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(6950, { type: 'uturn', left: false, n: 6 });
  wave(7300, { type: 'vulture', xs: [170, 430] });
  wave(7650, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(8000, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(8350, { type: 'cross', left: false, n: 5 });

  wave(8950, { type: 'cross', left: true, n: 6 });
  brief(9250, 'control', "Barges are bunching up in the upper pounds, Kestrel. They've nowhere to go. Keep breaking gates.");
  wave(9750, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  chat(9650, 'tinker', "Flak tower on the west bank, Lead. Hit it from the side if you can.");
  wave(9800, { type: 'vulture', xs: [170, 430] });
  wave(10150, { type: 'sabre', xs: [200, 400], missile: true });
  wave(10450, { type: 'lancer', xs: [160, 300, 440] });
  wave(10800, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(11100, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(11400, { type: 'uturn', left: false, n: 6 });
  wave(11750, { type: 'sabre', xs: [150, 450] });
  wave(12100, { type: 'vulture', xs: [300] });
  wave(12400, { type: 'hover', xs: [200, 400], drop: 'repair' });

  brief(12750, 'varga', "That's the summit lock ahead. They've moored an ironclad in the chamber: the Ironside. Drain the chamber and she's sitting on the bottom.");
  S.push({ d: LS.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const LOCKSTEP_OBJECTIVES = [
  { id: 'gates', label: 'Break the lock gates', bonus: 350, frac: 0.75 },
  { id: 'barges', label: 'Destroy the barge convoys', bonus: 300, frac: 0.5 },
  { id: 'winches', label: 'Wreck the winch houses', bonus: 250, frac: 0.5 },
  { id: 'lake', label: 'Sink the Grauweiher flotilla', bonus: 300, frac: 0.6 },
];
const LOCKSTEP_ZONES = [
  [0, 'The lower locks'], [LS.LOCKS[1] - 300, 'The Mittel flight'], [LS.LAKE0, 'The Grauweiher'], [LS.LAKE1, 'The Mittel flight'],
  [LS.LOCKS[4] - 300, 'The upper pounds'], [LS.BOSS - 200, 'The summit lock'],
];

// ---------------------------------------------------------------------------
// The Ironside
// ---------------------------------------------------------------------------
function updateIronside(o, dt) {
  const G = Game, p = G.player, m = G.map;
  o.tx = o.sx; o.ty = o.sy;
  const P = poundAt(m, o.d);
  o.settle = P ? 1 - P.level : 0;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-20, 20), o.sy + rand(-70, 70), rand(16, 28), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  // dry: armor's no use to her now
  if (o.deck && o.settle > 0.6) {
    o.deck = false; Sfx.alarm();
    G.say('tinker', "The chamber's empty! She's sitting on the bottom with her belly showing. Pour it on, Lead!", 'chatter');
    G.say('enemy', 'Ironside to canal control: we are aground in the chamber! All guns, independent fire!', 'chatter');
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; G.shake(10);
    G.say('enemy', 'Fire in the citadel! Flood the magazines... there is no water to flood them with!', 'chatter');
  }
  // broadsides: a fan off each flank, staggered
  o.broadT -= dt;
  if (o.broadT <= 0) {
    o.broadT = (o.deck ? 5.2 : o.ph2 ? 3.0 : 3.8) / G.diff;
    for (const s of [-1, 1]) G.later(s > 0 ? 0.4 : 0, () => {
      if (o.dead || o.vstate !== 'fight') return;
      const x = o.sx + s * 20, y = o.sy + rand(-30, 30);
      eFan(x, y, aimFrom(x, y), o.deck ? 4 : 6, 0.5, 190, SPR.bOrange, 7);
      Sfx.cannon();
    });
  }
  if (!o.deck) {
    // aground she lobs her mortar rounds on marked spots around you
    o.markT -= dt;
    if (o.markT <= 0) {
      o.markT = (o.ph2 ? 4.2 : 5.4) / G.diff;
      const n = o.ph2 ? 5 : 4;
      for (let k = 0; k < n; k++) {
        const x = clamp(p.x + (k === 0 ? 0 : rand(-120, 120)), 40, W - 40), y = clamp(p.y + (k === 0 ? 0 : rand(-90, 70)), 140, H - 60);
        G.later(k * 0.15, () => { if (G.state === 'play') addMark(x, y, { r: 36, dur: 1.6 + k * 0.1, dmg: 14, src: [o.sx, o.d] }); });
      }
      Sfx.missile();
    }
    if (chance(dt * 4)) smokePuff(o.sx + rand(-10, 10), o.sy + rand(-40, 40), rand(8, 12), { alpha: 0.45 });
  }
  return false;
}

// the twin turrets: aimed pairs, and every third a flak shell
function updateIturret(o, dt) {
  const G = Game, p = G.player, s = o.ship;
  o.x = s.x; o.d = s.d + o.oy; o.sx = o.x; o.sy = groundY(o.d);
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 1.6 * dt);
  if (s.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aimFrom(o.sx, o.sy))) < 0.3) {
    o.k++;
    o.fireT = rand(2.6, 3.2) / G.diff;
    o.muzzle = 0.12;
    const mx = o.sx + dirX(o.trot) * 24, my = o.sy + dirY(o.trot) * 24;
    if (o.k % 3 === 0) flakShell(mx, my, p.x, p.y, 260, 8);
    else for (const k of [-1, 1]) eShot(mx + Math.cos(o.trot) * 3 * k, my + Math.sin(o.trot) * 3 * k, o.trot, 240, SPR.bRed, 8, 6);
    Sfx.cannon();
  }
  return false;
}
function drawIturretUnit(ctx, o) {
  drawSpr(ctx, SPR.iturret, o.sx + 2, o.sy + 3, o.trot, 1, 0.3, 1, 'shadow');
  drawSpr(ctx, SPR.iturret, o.sx, o.sy, o.trot);
  if (o.flash > 0) drawSpr(ctx, SPR.iturret, o.sx, o.sy, o.trot, 1, 0.6, 1, 'white');
  if (o.muzzle > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, o.sx + dirX(o.trot) * 26 - 10, o.sy + dirY(o.trot) * 26 - 10, 20, 20);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function summitGateDown(o) {
  const G = Game, m = G.map;
  const idx = m.pounds.findIndex(p => Math.abs(p.d0 - o.d) < 2);
  drainPound(G, idx, o.x, o.d);
  Terrain.decal(o.x, o.d, 50, decalBrokenGate);
  G.shake(12);
  G.say('control', "Lower gate's gone! The chamber's draining, Kestrel!", 'chatter');
}

function ironsideDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true;
  for (const q of o.parts) if (!q.dead) killGround(q, true);
  for (const q of o.towers) if (!q.dead) killGround(q, true);
  if (!o.gate.dead) killGround(o.gate, true);
  G.eBullets.length = 0; G.marks = [];
  G.say('enemy', 'Abandon ship! Abandon... the magazine!', 'chatter');
  for (let k = 0; k < 12; k++) G.later(k * 0.16, () => explosion(o.sx + rand(-24, 24), o.sy + rand(-80, 80), rand(22, 40), { ground: true }));
  G.later(2.1, () => {
    explosion(o.sx, o.sy, 120, { ground: true });
    G.whiteout = 0.5; G.shake(22);
  });
  G.later(2.7, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 90, decalWreck(SPR.ironside, Math.PI, 40));
    G.smokers.push({ x: o.x, d: o.d + 30, t: 40, rate: 0.05, size: 16, cd: 0 }, { x: o.x, d: o.d - 30, t: 40, rate: 0.06, size: 14, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function lockstepInit(G) { G.ironside = null; G.lsSpray = []; G.lsGates = 0; wingInit(G); }

function lockstepUpdate(G, dt) {
  const m = G.map;
  for (const P of m.pounds) {
    if (P.drain && P.level > 0) { P.level = Math.max(0, P.level - dt / 3); }
  }
  // barges aground once their pound runs dry; afloat, they queue at the
  // next gate up
  for (const o of G.ground) {
    if (o.kind !== 'barge' || o.stranded || o.dead || o.sinking !== undefined) continue;
    const P = poundAt(m, o.d);
    if (P && P.d1 - (o.d + 46) < 12) o.speed = 0;
    if (P && P.level < 0.45) {
      o.stranded = true; o.tilt = (o.lane > 0 ? 1 : -1) * rand(0.08, 0.16);
      if (!G.flags.aground) { G.flags.aground = true; G.later(0.5, () => G.say('enemy', 'Barge Sieben aground! We are stuck in the mud!', 'chatter')); }
    }
  }
  for (const s of G.lsSpray) {
    s.t -= dt;
    const y = groundY(s.d);
    if (y > -40 && y < H + 40 && chance(dt * 40)) {
      FX.add({ kind: 'smoke', spr: SPR.steam, x: s.x + rand(-LS.HW, LS.HW), y: y - rand(0, 10), vy: rand(30, 90), size: rand(5, 9), grow: 18, life: 0.7, alpha: 0.5, layer: 'low' });
    }
  }
  G.lsSpray = G.lsSpray.filter(s => s.t > 0);
}

// the water, pound by pound, and the Ironside's hull (her turrets sit on top)
function lockstepDrawUnder(ctx, G) {
  const m = G.map, top = G.rcam + H + 60, bot = G.rcam - 60;
  const x0 = LS.X - LS.HW, [s0, s1] = m.lsShore;
  for (const P of m.pounds) {
    if (P.level <= 0) continue;
    // (the lake itself is painted with the ground)
    for (const [ra, rb] of [[-300, s0], [s1, LS.CANAL_END]]) {
      const a = Math.max(P.d0, bot, ra), b = Math.min(P.d1, top, rb);
      if (a >= b) continue;
      const ya = groundY(b), yb = groundY(a);
      ctx.globalAlpha = 0.25 + 0.75 * P.level;
      ctx.fillStyle = '#22353e'; ctx.fillRect(x0, ya, LS.HW * 2, yb - ya);
      ctx.globalAlpha = 0.3 * P.level; ctx.fillStyle = '#5f7c79';
      for (let d = Math.ceil(a / 40) * 40; d < b; d += 40) ctx.fillRect(x0 + ((d * 7) % 60), groundY(d), 18, 1);
      ctx.globalAlpha = 1;
    }
  }
  // the fixed gates: one holds the lake, the head gate holds the canal above
  // the summit lock, whatever happens below
  for (const gd of [LS.LGATE, LS.UPPER]) {
    const hy = groundY(gd);
    if (hy > -40 && hy < H + 40) { drawSpr(ctx, SPR.headGate, LS.X + 4, hy + 5, 0, 1, 0.34, 1, 'shadow'); drawSpr(ctx, SPR.headGate, LS.X, hy); }
  }
  const o = G.ironside || G.ground.find(q => q.kind === 'ironside');
  if (o && !o.dead && o.sy > -200 && o.sy < H + 200) {
    const s = 1 - (o.settle || 0) * 0.06;
    if (o.settle > 0.5) drawSpr(ctx, SPR.ironside, o.sx + 4, o.sy + 5, Math.PI, s, 0.34, 1, 'shadow');
    drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI + (o.settle || 0) * 0.04, s);
    if (o.settle < 0.5) drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 0.35 * (1 - o.settle * 2), 1, 'dark');
    if (o.vstate === 'wreck') drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 0.5, 1, 'dark');
    if (o.flash > 0) drawSpr(ctx, SPR.ironside, o.sx, o.sy, Math.PI, s, 0.2, 1, 'white');
  }
}

function lockstepStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'ironside' && !q.dead);
  if (!o) return;
  G.ironside = o;
  G.showBanner('WARNING', 'The Ironside', 3, PC.redHi);
  o.vstate = 'fight';
  G.engageWhen(() => bossInView([o, ...o.parts, ...o.towers]));
  for (const q of o.parts.concat(o.towers, [o.gate])) q.deck = false;
  G.later(1.4, () => G.say('tinker', "While the chamber's full her armor's under water, Lead. Break the lower gate and let the water out!", 'brief'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'transport', x: 200, drop: 'ammoMain' }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'cross', left: true, n: 5 }, { type: 'transport', x: 400, drop: 'ammoSpecial' }, { type: 'vulture', xs: [300] },
  ], 10, () => !o.dead && o.vstate === 'fight', 8);
}

function lockstepBar(G) {
  const o = G.ironside;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const parts = [o, ...o.parts, o.gate];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  return ['THE IRONSIDE', hp / max, o.deck ? 'CHAMBER FULL: ARMORED' : o.ph2 ? 'BURNING' : 'AGROUND'];
}

function lockstepJumped(G, d) {
  // jumping past a lock counts its gate as broken (not the ones still ahead on screen)
  for (const o of G.ground) if (o.kind === 'lockgate' && o.d < d) {
    const idx = G.map.pounds.findIndex(p => Math.abs(p.d0 - o.d) < 2);
    if (idx >= 0) { G.map.pounds[idx].drain = 1; G.map.pounds[idx].level = 0; }
  }
}
