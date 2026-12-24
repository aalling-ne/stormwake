'use strict';
// ---------------------------------------------------------------------------
// Operation Undercroft (Act III, mission 19): the Directorate's weapons works,
// dug into the Vossberg hills. Tinker is back on the radar scope at Harrow
// with her leg in plaster; you fly alone.
//
// The hillside rises in steps, and each rock face is set with blast doors.
// Shut, they're armored. When their lamps flash they open to launch: a
// ripple of missiles, a fighter, or a tank rolling out. Hit them while
// they're open. Behind the halls, the air vents that keep the factory
// breathing.
//
// Boss: the Argus, a prototype laser turret on an armored dome, its gun
// built onto a collar that turns around the dome's iris. Its aim line shows
// and creeps toward you; then the beam fires and keeps burning, swinging after
// you a little slower than you can fly. After every burn the iris opens to
// vent, briefly, and only then can it be hurt. Four coolant pumps keep it
// cool: each one you wreck keeps the iris open a little longer and wider. At
// half health the emitter reaches full power: longer burns that swing faster.
// ---------------------------------------------------------------------------

const UC = {
  ROWS: [2500, 3700, 6100, 7300],     // rock faces with blast doors (world d of the face's foot)
  HALLS0: 4300, HALLS1: 5500,
  BOSS: 8700, GEN_END: 12600,
  DOME: 9330,                         // the Argus (screen y ≈ 250 once the scroll stops)
  FACE_H: 72,
};
const UC_STOPS = [[-1e9, [86, 84, 62]], [UC.ROWS[0], [82, 80, 62]], [UC.HALLS0, [88, 86, 70]], [UC.ROWS[2], [80, 78, 60]], [1e9, [76, 74, 58]]];
const ARG = {
  IDLE: 0.8,                   // a breath between burns
  CHARGE: 2.3,                 // the aim line shows this long before it fires
  CRAWL: 0.24,                 // rad/s: how fast the aim line creeps toward you
  TRACK: [0.42, 0.52],         // rad/s: the beam's swing while it burns (normal, full power)
  BURN: [2.8, 4.4],            // s: how long a burn lasts (normal, full power)
  VENT: 0.8, VENT_PER: 0.5,    // s: the iris vents briefly, a little longer for each pump wrecked
  HW: 13, DMG: 14, TICK: 0.2, RANGE: BEAM_FAR, MUZZLE: 90,
};

// door positions: [row index, x, load]
const UC_DOORS = [
  [0, 180, 'msl'], [0, 420, 'jet'],
  [1, 120, 'tank'], [1, 300, 'msl'], [1, 480, 'jet'],
  [2, 150, 'jet'], [2, 330, 'tank'], [2, 500, 'msl'],
  [3, 110, 'msl'], [3, 290, 'jet'], [3, 470, 'tank'],
];

const UC_GUNS = [
  // the north slope
  ['aa', 120, 2280], ['flak', 400, 2330], ['sam', 260, 2420],
  ['flak', 90, 2750], ['ripsaw', 330, 2900], ['aa', 470, 3050], ['sam', 150, 3250], ['htank', 380, 3400, { rot: Math.PI }], ['aa', 230, 3550],
  // the second terrace, and past the halls
  ['flak', 420, 3950], ['aa', 160, 4050], ['hailstorm', 300, 4200],
  ['aa', 120, 5560], ['flak', 460, 5600], ['sam', 300, 5700], ['ripsaw', 90, 5880],
  // the upper terraces
  ['flak', 430, 6350], ['aa', 230, 6450], ['htank', 100, 6600, { rot: Math.PI }], ['sam', 470, 6750], ['hailstorm', 300, 6950], ['aa', 60, 7100],
  ['flak', 160, 7550], ['aa', 420, 7650], ['ripsaw', 290, 7800], ['sam', 100, 7950], ['flak', 480, 8050],
];
// among the halls: two guns on pads, and the vents
const UC_HALLGUNS = [['aa', 36, UC.HALLS0 + 380], ['flak', 500, UC.HALLS0 + 500]];
const UC_VENTS = [[440, 180], [90, 500], [330, 560], [150, 900], [520, 1100], [260, 1180]].map(([x, d]) => [x, UC.HALLS0 + d]);

function generateUndercroft(seed) {
  const R = makeRng(seed ^ 0x0dc20f75), m = { seed, stops: UC_STOPS, shadeGround: shadeUndercroft, paint: paintUndercroft, end: UC.GEN_END, noRoad: true };
  const p2 = R() * TAU, D = UC.DOME, FT = D + 40;
  m.ox = R() * 200; m.oy = R() * 200;
  m.roadX = () => 1e4; m.roadDX = () => 0; m.road0 = m.road1 = -1e9; m.roads = []; m.onRoad = () => false; m.onWater = () => false;
  // the works railway goes in at one face and comes out behind the next
  m.railX = d => 566 + 4 * Math.sin(d * 0.0011 + p2);
  m.railRot = d => headingOf(m.railX(d + 1) - m.railX(d - 1), -2);
  m.rail0 = -200; m.rail1 = D - 268;
  const cuts = [-200, ...UC.ROWS.flatMap(f => [f - 2, f + 120]), m.rail1];
  m.tracks = []; for (let i = 0; i < cuts.length; i += 2) m.tracks.push({ x: m.railX, d0: cuts[i], d1: cuts[i + 1] });
  const onRail = (x, d, r) => d < m.rail1 + r && Math.abs(x - m.railX(d)) < 14 + r;
  m.reserve = (x, d, r) => UC.ROWS.some(f => d > f - 14 - r && d < f + UC.FACE_H + 16 + r) || (d > D - 30 - r);
  const onFace = (d, r) => UC.ROWS.some(f => d > f - 10 - r && d < f + 128 + r);

  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;
  // ---- the blast doors: a bulkhead, a ramp, a turning circle, a track to the railway ----
  m.bays = UC_DOORS.map(([r, x]) => ({ x, f: UC.ROWS[r] }));
  for (const b of m.bays) {
    prop('launchbay', b.x % 7, 0, b.x, b.f); patch('gravel', b.x - 40, b.x + 40, b.f - 112, b.f - 6, { c: 12, n: 10 }); patch('concrete', b.x - 27, b.x + 27, b.f - 66, b.f - 4, { c: 5, n: 3, seed: b.x % 5 });
    T.solid(b.x, b.f - 30, 34); T.solid(b.x, b.f - 78, 34);
    for (const s of [-1, 1]) prop('lampmast', 0, 0, b.x + s * 38, b.f - 58);
  }
  for (const f of UC.ROWS) { const xs = m.bays.filter(b => b.f === f).map(b => b.x), x0 = Math.min(...xs), y = f - 104; link('dirt', 12, x0, y, 532, y); link('dirt', 12, 532, y, 532, Math.max(-60, Math.max(-200, ...UC.ROWS.filter(q => q < f)) + 132)); prop('portal', 0, 0, m.railX(f) + 2, f + 5); }
  for (const x of [160, 440]) { m.bays.push({ x, f: D + 32, boss: true }); prop('launchbay', 3, 0, x, D + 32); }

  // ---- the halls: what of the factory stands in the open ----
  const H0 = UC.HALLS0, clear = (x, d, r) => onRail(x, d, r + 2) || UC_VENTS.some(v => dist2(v[0], v[1], x, d) < (24 + r) ** 2);
  for (const [x, d] of UC_VENTS) { T.solid(x, d, 24); patch('concrete', x - 23, x + 23, d - 22, d + 22, { c: 4, n: 2, seed: x % 5 }); }
  m.reserved = (x, d, r) => clear(x, d, r);
  clusterPad(T, UC_POWER, 180, H0 + 260); clusterPad(T, UC_FUEL, 430, H0 + 820);
  m.guns = gunPads(m, T, R, UC_HALLGUNS, { jitter: 6 });
  link('dirt', 12, 532, H0 - 20, 532, H0 + 1230);
  for (const [x0, x1, a, b, gate] of [[62, 300, 96, 424, 's'], [330, 512, 220, 480, 's'], [300, 514, 650, 984, 's'], [60, 262, 620, 860, 'n'], [60, 262, 950, 1130, 's']]) {
    const L = { x0, x1, d0: H0 + a, d1: H0 + b }; patch(R.pick(['concrete', 'cinder']), x0, x1, L.d0, L.d1, { c: 6, n: 5, seed: x0 % 7 });
    wallLot(m, T, L, 'nsew', [[gate, (x0 + x1) / 2], ['e', L.d0 + 40]]);
    link('dirt', 11, x1 - 4, L.d0 + 40, 532, L.d0 + 40);
    fillLot(m, R, T, L, ['longshed', 'works', 'factory', 'goods', 'still', 'coolers'], ['crates', 'lorry', 'drum', 'shed', 'hut', 'mast', 'crates'], b - a > 300 ? 2 : 3, 7, (x, d, r) => clear(x, d, r));
  }
  for (const [x, d, l] of [[306, H0 + 560, 84], [285, H0 + 760, 150], [44, H0 + 700, 120]]) if (T.fits(x, d, 9, l / 2)) { prop('piperack', l, 0, x, d); T.claim(x, d, 9, l / 2); }
  for (const [x, d] of [[545, H0 + 330], [545, H0 + 392], [545, H0 + 900]]) prop('goodsshed', d % 6, 0, x, d);
  m.siding = null;

  // ---- the Argus's yard ----
  patch('concrete', 66, 534, D - 262, D + 26, { c: 9, n: 3, seed: 6 }); prop('domering', 0, 0, 300, D);
  for (const [px, pd] of UC_PUMPS) { const tx = 300 + Math.sign(px - 300) * 62, td = D - 40, l = Math.hypot(tx - px, td - pd); prop('piperack', Math.round(l), Math.atan2(tx - px, td - pd), (px + tx) / 2, (pd + td) / 2); patch('gravel', px - 30, px + 30, pd - 26, pd + 26, { c: 6, n: 3 }); }
  for (const [k, v, x, d] of [['lampmast', 0, 90, -250], ['lampmast', 0, 510, -250], ['crates', 2, 300, -236], ['crates', 5, 270, -244], ['cabledrum', 0, 330, -230], ['bowser', 0, 84, -200], ['lorry', 2, 516, -196], ['office', 1, 24, -80], ['office', 2, 578, -90], ['switchbay', 0, 24, -190], ['crates', 7, 440, -240]]) prop(k, v, 0, x, D + d, 9);

  // ---- outcrops, spoil from the diggings, sheepfolds from before all this ----
  m.crags = []; m.tips = [];
  const room = (x, d, r) => isFree(x, d, r) && !onFace(d, r) && !onRail(x, d, r + 6) && !T.onLink(x, d, r) && d < D - 290 - r && !(d > H0 + 20 - r && d < UC.HALLS1 + 20 + r);
  const guns = UC_GUNS, off = (x, d, r) => guns.every(g => dist2(g[1], g[2], x, d) > (r + 40) ** 2);
  for (let i = 0; i < 90 && m.crags.length < 34; i++) { const r = R.range(26, 60), x = R.range(-24, 540), d = R.range(500, D - 330); if (room(x, d, r + 4) && off(x, d, r)) { m.crags.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * R.range(0.5, 0.8) })); T.solid(x, d, r); } }
  for (let i = 0; i < 60 && m.tips.length < 7; i++) { const r = R.range(34, 56), x = R.range(300, 500), d = R.pick(UC.ROWS) - R.range(170, 420); if (room(x, d, r) && off(x, d, r)) { m.tips.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * 0.5 })); T.solid(x, d, r); } }
  for (let i = 0, t = 0; i < 5 && t < 50; t++) { const x = R.range(60, 480), d = R.pick([R.range(300, 2100), R.range(2700, 3500), R.range(6300, 7000)]); if (room(x, d, 34) && off(x, d, 34)) { prop('fold', i, R() * 3, x, d, 30); patch('earth', x - 24, x + 24, d - 24, d + 24, { c: 20, n: 10 }); i++; } }

  m.reserved = (x, d, r) => m.reserve(x, d, r) || onRail(x, d, r + 2) || !isFree(x, d, r + 1) || onFace(d, r - 20);
  m.grids = [];
  const blocked = (x, d, r) => onRail(x, d, r + 4) || !isFree(x, d, r) || T.onLink(x, d, r) || onFace(d, r - 6) || (d > D - 270 && x > 60 - r && x < 540 + r);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r) || T.onLink(x, d, r), road: () => 1e4 });
  m.works = d => smooth(H0 - 60, H0 + 40, d) * (1 - smooth(UC.HALLS1 - 40, UC.HALLS1 + 60, d));
  m.wood = (x, d) => Noise.at(x / 4.6 + m.ox, d / 4.6 + m.oy) * 0.66 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.34 - m.works(d) - 0.04;
  for (let d = -80; d < D + 60; d += 15) for (let x = -10; x < W + 12; x += 15) {
    const X = x + R.range(-6, 6), Y = d + R.range(-6, 6), f = m.wood(X, Y), r = R.range(6.5, 11); if (d > FT - 20 || f < 0.34 || blocked(X, Y, r - 2)) continue;
    if (f > 0.5) { if (R.chance(0.68)) m.props.push({ k: 'pine', r: r * 0.92, v: R.int(0, 3), m: R.pick(['pine', 'pineB']), x: X, d: Y }); else m.props.push({ k: 'oak', r, v: R.int(0, 3), m: R.pick(['rust', 'dryleaf', 'sage', 'rust']), x: X, d: Y }); }
    else if (R.chance(0.13)) m.props.push(R.chance(0.45) ? { k: 'boulder', v: R.int(9, 17), a: 0, x: X, d: Y } : { k: 'oak', r: R.range(4, 6), v: R.int(0, 3), m: R.pick(['sage', 'dryleaf', 'rust']), x: X, d: Y });
  }
  // brush along the lips of the faces, pines on the ledges and the top of the great one
  const lip = (d, x, p) => { if (R.chance(p) && m.bays.every(b => Math.abs(b.x - x) > 50 || Math.abs(b.f - d) > 160)) m.props.push(R.chance(0.6) ? { k: 'pine', r: R.range(5, 9), v: R.int(0, 3), m: 'pine', x, d } : { k: 'bush', v: R.int(0, 5), a: 0, x, d }); };
  for (const f of UC.ROWS) for (let x = -8; x < W + 10; x += 12) if (Math.abs(x - 566) > 46) lip(f + R.range(76, 100), x + R.range(-4, 4), 0.42);
  for (let x = -8; x < W + 10; x += 12) { lip(FT + R.range(66, 84), x, 0.36); lip(FT + R.range(152, 176), x, 0.42); for (let d = FT + 256; d < FT + 620; d += 15) lip(d + R.range(-5, 5), x + R.range(-4, 4), 0.72); }
  m.props.sort((q, w) => q.d - w.d);
  return m;
}

// The hillside goes up in steps: how high it stands at (x, d) near a face. The
// rock is sheer where a bulkhead or the railway goes in.
function ucFlat(m, x, f) { let k = smooth(36, 62, Math.abs(x - 566)); for (const b of m.bays) if (b.f === f) k = Math.min(k, smooth(40, 62, Math.abs(x - b.x))); return k; }
function ucHeight(m, x, d, f) {
  const s0 = d - f; if (s0 < -30 || s0 > 230) return 0;
  const k = ucFlat(m, x, f), j = ((Noise.at(x / 2.2, d / 3 + 7) - 0.5) * 24 + (Noise.at(x / 0.9, d / 2) - 0.5) * 8) * k, s = s0 + j;
  if (s < -12 * k) return 0;
  const face = lerp(smooth(-1, 1, s0), 0.12 * smooth(-12, 0, s) + 0.5 * smooth(0, 4, s) + 0.38 * smooth(15, 19, s), k);
  // an even slope down behind: any steeper and it would be painted as sunlit rock face
  const t = clamp((218 - s0 + (Noise.at(x / 6, d / 6) - 0.5) * 24) / 186, 0, 1), back = t * 0.6 + smooth(0, 1, t) * 0.4;
  return Math.max(0, back * (118 * face + (s > 22 ? (Noise.at(x / 4 + 40, d / 4) - 0.5) * 12 : 0)));
}
// the great face over the Argus: three cliffs, one behind another
function ucGreat(m, x, d) {
  const s0 = d - UC.DOME - 32; if (s0 < -30) return 0;
  let k = 1; for (const b of m.bays) if (b.boss) k = Math.min(k, smooth(40, 62, Math.abs(x - b.x)));
  const j = (Noise.at(x / 3.2, d / 4 + 7) - 0.5) * 34 + (Noise.at(x / 0.9, d / 2) - 0.5) * 9, s = s0 - 6 * k + j * k, t = s0 + (Noise.at(x / 4 + 30, d / 5) - 0.5) * 30 + (Noise.at(x / 0.9 + 20, d / 2) - 0.5) * 9;
  if (s < -12 * k) return 0;
  const lo = lerp(smooth(-1, 1, s0), 0.14 * smooth(-12, 0, s) + 0.5 * smooth(0, 4, s) + 0.36 * smooth(13, 17, s), k);
  return 128 * lo + 128 * (0.6 * smooth(38, 42, t) + 0.4 * smooth(52, 56, t)) + 128 * (0.5 * smooth(84, 88, t) + 0.5 * smooth(98, 102, t)) + (t > 104 ? (Noise.at(x / 3, d / 3) - 0.5) * 14 : 0);
}

function* shadeUndercroft(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint } = P;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), wk = m.works(d), high = 0.3 + 0.5 * smooth(2000, 7500, d), foot = Math.min(...UC.ROWS.concat([UC.DOME + 40]).map(f => (d > f + 30 ? 999 : Math.abs(d - f))));
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      heathGround(P, m, o, x, d, n, gr, m.wood(x, d), high);
      if (wk > 0) worksGround(P, o, x, d, n, gr, wk * 0.94);
      if (foot < 44) { const s = Noise.at(x / 1.2 + 5, d / 1.2) + (1 - foot / 44) * 0.5 - 0.2; if (s > 0.56) { const z = (gr - 0.5) * 34 + (n - 0.5) * 30; tint(o, 116 + z, 110 + z, 94 + z, Math.min(0.9, (s - 0.56) * 6)); } }      // scree
    }
  }
  landPatches(c, P);
  yield;
  landRails(c, P);
  landRoads(c, X);
  yield;
  yield* landRelief(c, P, {
    max: 126, near: (a, b) => UC.ROWS.some(f => f + 240 > a && f - 30 < b) || m.crags.concat(m.tips).some(q => q.d + q.r + 60 > a && q.d - q.r - 60 < b),
    at(d) {
      const C = m.crags.filter(b => Math.abs(b.d - d) < b.r + 24), S = m.tips.filter(b => Math.abs(b.d - d) < b.r + 24), f = UC.ROWS.find(q => d > q - 31 && d < q + 231);
      if (!C.length && !S.length && !f) return null;
      return x => { let h = f ? ucHeight(m, x, d, f) : 0; for (const b of C) if (Math.abs(x - b.x) < b.r * 1.2 + 16) h = Math.max(h, cragHeight(b, x, d)); for (const b of S) if (Math.abs(x - b.x) < b.r * 1.2) h = Math.max(h, tipHeight(b, x, d)); return h; };
    },
    top: ucTop(m), wall: ucRock,
  });
  if (d1 > UC.DOME - 40) yield* landRelief(c, P, { max: 400, near: () => true, at: d => (d > UC.DOME && d < UC.DOME + 1200 ? x => ucGreat(m, x, d) : null), top: ucTop(m), wall: ucRock });
}
const ucRock = (x, d, z, n, gr) => { const q = rockWall('grey', x, d, z, n, gr); return [q[0] * 1.34, q[1] * 1.32, q[2] * 1.26]; };
const ucTop = m => (x, d, h, n, gr, g2) => {
  if (m.tips.some(b => Math.abs(b.d - d) < b.r + 10 && blobInside(b, x, d) > -2)) return tipTop(x, d, h, n, gr);
  const z = (gr - 0.5) * 18 + (n - 0.5) * 30, w = Noise.at(x / 2.2 + 11, d / 2.2 + 5), f = UC.ROWS.find(q => d > q + 60 && d < q + 232);
  if (f && (d - f - 60) / 60 + w > 1.1 && !m.crags.some(b => blobInside(b, x, d) > -4)) return null;      // turf runs down behind the brow
  return w > 0.42 && g2 < 0.5 ? (w > 0.6 ? [112 + z, 102 + z, 66 + z] : [98 + z, 102 + z, 62 + z]) : rockTop('grey', x, d, n, gr);
};

function paintUndercroft(g, c) {
  const { m, d0, d1, near } = c;
  if (near(m.rail1, 14)) drawBuffer(g, m.railX(m.rail1), m.rail1);
  // the yard's markings: a painted lane to each bay, hazard lines round the dome
  if (near(UC.DOME - 60, 260)) {
    g.strokeStyle = 'rgba(199,154,46,0.7)'; g.lineWidth = 2.4; g.setLineDash([9, 6]);
    for (const x of [160, 440]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 24, -(UC.DOME - 250)); g.lineTo(x + s * 24, -(UC.DOME - 14)); g.stroke(); }
    g.setLineDash([]);
  }
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

const UC_PUMPS = [[120, UC.DOME - 70], [480, UC.DOME - 70], [205, UC.DOME - 175], [395, UC.DOME - 175]];

// clusters for the halls: [kind, dx, dd]
const UC_POWER = [['turbine', 0, 0], ['xformer', -58, 36], ['xformer', 58, 36], ['xformer', 0, -40]];
const UC_FUEL = [['fuel', -40, 0], ['fuel', 0, 22], ['fuel', 40, 0], ['gastank', 0, -34]];

// ---------------------------------------------------------------------------
function placeUndercroft(m, seed) {
  const R = makeRng(seed ^ 0x0dc2a11);
  const { add, reserve, digIn, finish } = groundPlacer(m);
  const radius = def => def.r || Math.max(def.rect[0], def.rect[1]);
  const cluster = (T, cx, cd, tag) => {
    for (const [kind, dx, dd] of T) { add(kind, cx + dx, cd + dd, { tag }); reserve(cx + dx, cd + dd, radius(GROUND_TYPES[kind]) - 4); }
  };
  // blast doors, set in the foot of each face
  for (const [r, x, load] of UC_DOORS) {
    add('ucdoor', x, UC.ROWS[r] + 20, { load, tag: 'doors', ph: 'shut', cd: rand(0.6, 2.4), every: [6, 9], deck: true, slide: 0 });
  }
  // the halls
  cluster(UC_POWER, 180, UC.HALLS0 + 260, null);
  cluster(UC_FUEL, 430, UC.HALLS0 + 820, null);
  for (const [x, d] of UC_VENTS) { add('ucvent', x, d, { tag: 'vents' }); reserve(x, d, 22); }
  for (const [k, x, d, opts] of m.guns) { add(k, x, d, opts); reserve(x, d, 18); }
  // (nothing that shoots comes on screen during the opening briefings: no
  // guns below 2250; none from 4900 to 5450 or above 8700 but the Argus's own)
  for (const [k, x, d, opts] of UC_GUNS) digIn(k, x, d + R.range(-12, 12), opts || {});

  // --- the Argus and its coolant pumps
  const argus = add('argus', 300, UC.DOME, { tag: 'boss', deck: true, vstate: 'idle', mode: 'idle', st: 0, idle: 2.5, aim: Math.PI, iris: 0, fanT: 2, tick: 0, ph2: false });
  reserve(300, UC.DOME, 80);
  argus.pumps = UC_PUMPS.map(([x, d]) => { const q = add('ucpump', x, d, { tag: 'pumps', argus }); reserve(x, d, 28); return q; });
  argus.doors = [[160, 'jet'], [440, 'msl']].map(([x, load]) => add('ucdoor', x, UC.DOME + 52, { load, ph: 'shut', cd: rand(2, 4), every: [5, 7.5], deck: true, slide: 0, boss: true, hp: 150 }));
  argus.towers = [[50, UC.DOME - 140], [550, UC.DOME - 140], [40, UC.DOME - 20], [560, UC.DOME - 20]].map(([x, d], i) => { const q = add(i < 2 ? 'flak' : 'aa', x, d, {}); reserve(x, d, 24); m.clearSoft(x, d, 20); return q; });
  const out = finish();
  out.splice(out.indexOf(argus), 1); out.push(argus);
  return out;
}

// ---------------------------------------------------------------------------
function undercroftScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is the Undercroft: their weapons works, dug into the Vossberg hills. Whatever the intercepts call Aurora is built in there. Close it down.");
  brief(300, 'tinker', "Lead, it's Tinker, on the scope at Harrow with my leg up. Those hills are full of blast doors. They're armored shut, but when the lamps flash they open to launch: hit them then.");
  wave(1500, { type: 'cross', left: true, n: 5 });
  wave(1750, { type: 'sabre', xs: [180, 420] });
  wave(2000, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(2050, 'enemy', 'Undercroft control: enemy aircraft over the north slope. Launch bays only. All other doors stay shut.');
  wave(2300, { type: 'lancer', xs: [160, 300, 440] });
  wave(2650, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(2950, { type: 'uturn', left: false, n: 5 });
  wave(3250, { type: 'cross', left: true, n: 5 });
  wave(3550, { type: 'vulture', xs: [300] });
  wave(3850, { type: 'cross', left: false, n: 5 });

  brief(4100, 'tinker', "You're over the halls now, Lead. See those grates? Air shafts for the factory floor. Every one you crack, the night shift works in the dark.");
  wave(4700, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  wave(5000, { type: 'sabre', xs: [180, 420] });
  chat(5150, 'enemy', 'Halls three and four, ventilation is failing. Shift supervisors, move your people to the lower galleries.');
  wave(5300, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(5600, { type: 'lancer', xs: [180, 420] });
  wave(5900, { type: 'uturn', left: true, n: 6 });
  wave(6250, { type: 'hover', xs: [200, 400] });
  chat(6400, 'enemy', 'Control to the Argus test bay. Bring it up. I do not care what Dr. Sand says about the coolant. Bring it up now.');
  wave(6550, { type: 'vulture', xs: [170, 430] });
  wave(6850, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(7150, { type: 'cross', left: true, n: 6 });
  wave(7450, { type: 'sabre', xs: [200, 400] });
  wave(7700, { type: 'hover', xs: [180, 420], drop: 'repair' });

  brief(7850, 'tinker', "Lead, there's a heat source dead ahead like nothing I've seen on this scope. Something under a dome... and it's getting hotter.");
  S.push({ d: UC.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const UNDERCROFT_OBJECTIVES = [
  { id: 'doors', label: 'Blow in the blast doors', bonus: 450, frac: 0.5 },
  { id: 'vents', label: 'Crack the air shafts', bonus: 350, frac: 0.6 },
  { id: 'pumps', label: "Wreck the Argus's coolant pumps", bonus: 400, frac: 0.75 },
];
const UNDERCROFT_ZONES = [
  [0, 'The Vossberg hills'], [UC.ROWS[0] - 300, 'The north slope'], [UC.HALLS0 - 200, 'The halls'], [UC.ROWS[2] - 300, 'The upper terraces'], [UC.BOSS - 100, 'The Argus'],
];

// ---------------------------------------------------------------------------
// Blast doors
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  ucdoor: { spr: null, hp: 60, rect: [26, 11], score: 1200, credits: 160, size: 34, update: updateUcDoor, draw: drawUcDoor, onKill: ucDoorDown },
  ucvent: { spr: 'ucVent', hp: 45, r: 17, score: 600, credits: 90, size: 30, sh: 2, chain: 60, chainDmg: 18, stack: [[0, 0]], stackRate: 2.5, steam: true },
  ucpump: { spr: null, hp: 380, r: 22, score: 2000, credits: 260, size: 38, update: updateUcPump, draw: drawUcPump, onKill: ucPumpDown },
  argus: { spr: null, hp: 640, r: 46, score: 25000, credits: 3500, size: 120, update: updateArgus, draw: drawArgus, onKill: argusDown },
});
for (const k of ['ucpump', 'argus']) BOSS_PARTS.add(k);

// a tank rolling out of its door, then fighting as any heavy tank
const UC_ROLL = Object.assign({}, GROUND_TYPES.htank, {
  update(o, dt) {
    if (o.roll > 0) {
      const s = 34 * dt;
      o.d -= s; o.roll -= s; o.sy = groundY(o.d);
      if (chance(dt * 10)) FX.add({ kind: 'smoke', x: o.sx + rand(-8, 8), y: o.sy - 18, size: 4, grow: 12, life: 0.8, alpha: 0.35, ground: true, layer: 'ground' });
    }
    return true;
  },
});

function updateUcDoor(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  o.slide = approach(o.slide, o.ph === 'open' ? 1 : 0, 7, dt);
  const live = G.player.alive && G.state === 'play' && o.sy > 50 && o.sy < 470 && (!o.boss || G.flags.ucFight);
  o.cd -= dt;
  if (o.ph === 'shut') {
    o.deck = true;
    if (live && o.cd <= 0) { o.ph = 'warn'; o.cd = 1.2; }
  } else if (o.ph === 'warn') {
    if (o.cd <= 0) { o.ph = 'open'; o.cd = 3.0; o.deck = false; o.fired = false; o.openT = 0; }
  } else if (o.ph === 'open') {
    o.openT += dt;
    if (!o.fired && o.openT > 0.6) { o.fired = true; if (live) ucLaunch(o); }
    if (o.cd <= 0) { o.ph = 'shut'; o.deck = true; o.cd = rand(o.every[0], o.every[1]); }
  }
  return false;
}

function ucLaunch(o) {
  const G = Game;
  if (o.load === 'msl') {
    const n = ngpMslN(2);   // (a pair; more in NG+, fanned a little wider)
    for (let k = 0; k < n; k++) G.later(k * (n > 2 ? 0.14 : 0.25), () => { if (!o.dead) launchMissile(o.sx + (k % 2 ? 10 : -10), o.sy + 8, Math.PI + (n > 2 ? (k / (n - 1) - 0.5) * 1.1 : k ? 0.35 : -0.35), {}); });
    Sfx.missile();
  } else if (o.load === 'jet') {
    const side = o.sx < W / 2 ? 1 : -1;
    spawnAir('sabre', bezPath([o.sx, o.sy + 4], [o.sx + side * 30, o.sy + 220], [o.sx + side * 250, H + 90], 2.9), { fireT: 0.8, volley: 0, missile: false });
    Sfx.flyby();
  } else if (o.load === 'tank') {
    G.ground.push(makeGround('htank', o.x, o.d - 4, { def: UC_ROLL, active: true, rot: Math.PI, trot: Math.PI, roll: 64, sx: o.x, sy: o.sy + 4 }));
  }
}

function ucDoorDown(o) {
  o.dead = true;
  explosion(o.sx, o.sy, 34, { ground: true });
  explosion(o.sx + rand(-14, 14), o.sy + 4, 22, { ground: true });
  Terrain.decal(o.x, o.d, 40, decalBlownDoor);
  Game.smokers.push({ x: o.x, d: o.d, t: rand(8, 12), rate: 0.08, size: 9, cd: 0 });
  return false;
}
function decalBlownDoor(g, x, y) {
  g.fillStyle = '#0e0f0d'; g.fillRect(x - 24, y - 10, 48, 20);
  g.fillStyle = '#5a2116'; g.fillRect(x - 18, y - 6, 36, 8);
  g.fillStyle = '#2b2c26'; g.fillRect(x - 30, y + 6, 14, 6); g.fillRect(x + 14, y + 4, 16, 7);
  g.fillStyle = 'rgba(14,12,8,0.5)'; g.beginPath(); g.ellipse(x, y + 18, 30, 12, 0, 0, TAU); g.fill();
}

function drawUcDoor(ctx, o) {
  const s = o.slide;
  // the bay behind the doors
  if (s > 0.02) {
    ctx.fillStyle = '#0e0f0d'; ctx.fillRect(o.sx - 24, o.sy - 10, 48, 20);
    ctx.fillStyle = 'rgba(199,91,38,0.5)'; ctx.fillRect(o.sx - 18 * s, o.sy - 6, 36 * s, 10);
  }
  // two leaves sliding apart
  const off = s * 22;
  for (const side of [-1, 1]) drawSpr(ctx, side < 0 ? SPR.ucLeafL : SPR.ucLeafR, o.sx + side * (12 + off), o.sy);
  if (o.flash > 0) for (const side of [-1, 1]) drawSpr(ctx, side < 0 ? SPR.ucLeafL : SPR.ucLeafR, o.sx + side * (12 + off), o.sy, 0, 1, 0.5, 1, 'white');
  // warning lamps either side of the frame
  const lit = o.ph === 'warn' ? Math.floor(Game.t * 10) % 2 === 0 : o.ph === 'open';
  ctx.fillStyle = '#2b2c26'; ctx.fillRect(o.sx - 30, o.sy - 12, 4, 6); ctx.fillRect(o.sx + 26, o.sy - 12, 4, 6);
  if (lit) {
    ctx.fillStyle = PC.amber; ctx.fillRect(o.sx - 29, o.sy - 11, 2, 4); ctx.fillRect(o.sx + 27, o.sy - 11, 2, 4);
    ctx.globalCompositeOperation = 'lighter';
    for (const x of [o.sx - 28, o.sx + 28]) ctx.drawImage(SPR.glowO.img, x - 9, o.sy - 18, 18, 18);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
// The Argus
// ---------------------------------------------------------------------------
function updateUcPump(o, dt) {
  o.spin = (o.spin || 0) + dt * 7;
  o.tx = o.sx; o.ty = o.sy;
  if (chance(dt * 2)) smokePuff(o.sx + rand(-6, 6), o.sy + rand(-6, 6), rand(6, 9), { spr: SPR.steam, alpha: 0.3, vy: -6 });
  return false;
}
function ucPumpDown(o) {
  const G = Game, a = o.argus;
  Terrain.decal(o.x, o.d + 10, 40, (g, x, y) => {
    g.fillStyle = 'rgba(123,149,140,0.45)'; g.beginPath(); g.ellipse(x + 6, y + 8, 30, 18, 0.4, 0, TAU); g.fill();
  });
  for (let k = 0; k < 6; k++) G.later(k * 0.1, () => smokePuff(o.sx + rand(-14, 14), o.sy + rand(-14, 14), rand(12, 18), { spr: SPR.steam, alpha: 0.5, vy: -10 }));
  if (a && !a.dead) {
    const n = a.pumps.filter(q => q.dead || q === o).length;
    if (n === 1) G.say('tinker', "That's one pump down! It'll run hotter now. The iris has to stay open longer.", 'tip');
    else if (n === 4) G.say('tinker', "All four pumps gone, Lead! It's cooking itself. Hit it every time that iris opens!", 'tip');
  }
}

function argusEmitter(o, a) { return [o.sx + dirX(a) * ARG.MUZZLE, o.sy + dirY(a) * ARG.MUZZLE]; }

function updateArgus(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  const dead = o.pumps.filter(q => q.dead).length;
  // the iris draws back while it vents: wider for every pump wrecked
  o.iris = approach(o.iris || 0, o.mode === 'vent' ? 0.5 + 0.125 * dead : 0, 12, dt);
  if (o.vstate === 'wreck') {
    if (chance(dt * 10)) explosion(o.sx + rand(-50, 50), o.sy + rand(-40, 40), rand(16, 30), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight') {
    // warming up: the gun swings through its arc, testing
    if (G.argus === o) o.aim = turnToward(o.aim, Math.PI + Math.sin(G.t * 0.8) * 1.1, 1.2 * dt);
    return false;
  }
  const live = p.alive && G.state === 'play', ph = o.ph2 ? 1 : 0;
  o.st += dt;
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; G.shake(10);
    G.say('enemy', 'Argus bay: emitter at full power. Hold the beam on him!', 'talk');
    G.later(1.6, () => G.say('tinker', "It's burning longer now, Lead, and swinging faster! If it corners you, punch straight through the beam, fast!", 'tip'));
  }
  // its point-defence guns: whenever the beam isn't burning (at full power, then too, but slower)
  o.fanT -= dt;
  if (live && o.fanT <= 0 && (o.mode !== 'fire' || o.ph2)) {
    o.fanT = (o.ph2 ? 2.1 : 2.7) * (o.mode === 'fire' ? 1.5 : 1) / G.diff;
    eFan(o.sx, o.sy + 40, aimFrom(o.sx, o.sy + 40), o.ph2 ? 7 : 5, 0.65, 190, SPR.bRed, 7);
    Sfx.eshot();
  }
  const toYou = headingOf(p.x - o.sx, p.y - o.sy), off = angleDiff(o.aim, toYou);
  if (Math.abs(off) > 0.04) o.swing = Math.sign(off);   // which way the gun is turning
  // what the test pilot steers clear of: the line, once it's close to firing,
  // the beam, and the ground it's about to swing across (you can see which way it's going)
  G.hazards = [];
  if ((o.mode === 'charge' && o.st > ARG.CHARGE * 0.45) || o.mode === 'fire') {
    const [ex, ey] = argusEmitter(o, o.aim);
    G.hazards.push({ lane: true, x: ex, y: ey, ang: o.aim, hw: ARG.HW + 12 });
    G.hazards.push({ sweep: true, x: o.sx, y: o.sy, ang: o.aim, dir: o.swing || 1, span: 0.7 });
  }
  switch (o.mode) {
    case 'idle':
      o.deck = true;
      if (o.st >= o.idle && live) { o.mode = 'charge'; o.st = 0; o.tickS = 0; }
      break;
    case 'charge':
      // the aim line shows wherever the gun points, then creeps toward you
      o.aim = turnToward(o.aim, toYou, ARG.CRAWL * dt);
      o.tickS -= dt;
      if (o.tickS <= 0) { o.tickS = o.st > ARG.CHARGE - 0.6 ? 0.1 : 0.4; Sfx.lock(clamp(o.st / ARG.CHARGE, 0, 1)); }
      if (o.st >= ARG.CHARGE) { o.mode = 'fire'; o.st = 0; o.tick = 0; o.humT = 0.1; G.shake(6); Sfx.beamOn(); }
      break;
    case 'fire': {
      // it burns, and keeps swinging after you: slower than you can fly, so outrun it
      o.aim = turnToward(o.aim, toYou, ARG.TRACK[ph] * clamp(o.st / 0.6, 0.35, 1) * dt);
      const [ex, ey] = argusEmitter(o, o.aim);
      o.tick -= dt;
      if (live && o.tick <= 0 && argusHits(p.x, p.y, ex, ey, o.aim)) { o.tick = ARG.TICK; damagePlayer(p, ARG.DMG); }
      o.humT -= dt;
      if (o.humT <= 0) { o.humT = 0.12; Sfx.beamHum(); }
      if (chance(dt * 30)) {
        const u = rand(60, 700);
        FX.add({ kind: 'glow', spr: SPR.glowO, x: ex + dirX(o.aim) * u, y: ey + dirY(o.aim) * u, size: rand(8, 14), life: 0.2, alpha: 0.8, layer: 'high' });
      }
      o.scorchT = (o.scorchT || 0) - dt;
      if (o.scorchT <= 0) { o.scorchT = 0.06; argusScorch(ex, ey, o.aim); }
      if (o.st >= ARG.BURN[ph]) {
        o.mode = 'vent'; o.st = 0; o.deck = false;
        o.ventDur = ARG.VENT + ARG.VENT_PER * dead;
        if (!G.flags.ucIris) { G.flags.ucIris = true; G.say('tinker', "Iris is open! Now, Lead, hit it now!", 'tip'); }
        // venting: at full power it blows off a ring of slow plasma
        if (o.ph2) { const n = 14, a0 = rand(0, TAU); for (let k = 0; k < n; k++) eShot(o.sx, o.sy, a0 + (k / n) * TAU, 120, SPR.bPink, 6, 5); }
      }
      break;
    }
    case 'vent':
      o.deck = false;
      if (chance(dt * 18)) smokePuff(o.sx + rand(-30, 30), o.sy + rand(-24, 24), rand(10, 16), { spr: SPR.steam, alpha: 0.45, vy: -14 });
      if (o.st >= o.ventDur) { o.mode = 'idle'; o.st = 0; o.deck = true; o.idle = ARG.IDLE; }
      break;
  }
  return false;
}

// is (x, y) inside the beam from (ex, ey) along heading a?
function argusHits(x, y, ex, ey, a) {
  const dx = x - ex, dy = y - ey, along = dx * dirX(a) + dy * dirY(a);
  return along > 0 && Math.abs(dx * dirY(a) - dy * dirX(a)) < ARG.HW + 7;
}

// the beam burns a track across the ground it crosses
function argusScorch(ex, ey, a) {
  const u = rand(10, 760), x = ex + dirX(a) * u, y = ey + dirY(a) * u;
  if (x < -10 || x > W + 10 || y < -10 || y > H + 10) return;
  const r = rand(6, 10), rot = a - Math.PI / 2;
  Terrain.decal(x, H - y + Game.rcam, r * 1.5, (g, xx, yy) => {
    g.fillStyle = 'rgba(16,12,9,0.5)'; g.beginPath(); g.ellipse(xx, yy, r * 1.5, r * 0.55, rot, 0, TAU); g.fill();
    g.fillStyle = 'rgba(90,33,22,0.35)'; g.beginPath(); g.ellipse(xx, yy, r * 0.8, r * 0.25, rot, 0, TAU); g.fill();
  });
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y, size: rand(6, 10), life: 0.6, alpha: 0.6, ground: true, layer: 'ground' });
  if (chance(0.35)) FX.add({ kind: 'smoke', x, y, size: 4, grow: 10, life: 0.8, alpha: 0.3, ground: true, layer: 'ground' });
}

function argusDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.mode = 'dead'; G.hazards = [];
  for (const q of [...o.pumps, ...o.doors, ...o.towers]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0;
  G.say('enemy', 'Argus bay, the emitter is breaking up! Get out, get everyone out!', 'talk');
  for (let k = 0; k < 16; k++) G.later(k * 0.13, () => explosion(o.sx + rand(-60, 60), o.sy + rand(-50, 50), rand(20, 40), { ground: true }));
  G.later(2.3, () => {
    explosion(o.sx, o.sy, 130, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 200, grow: 280, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.6; G.shake(24);
  });
  G.later(2.9, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 100, decalCrater(70));
    for (const dx of [-30, 30]) G.smokers.push({ x: o.x + dx, d: o.d, t: 50, rate: 0.05, size: 16, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

function drawUcPump(ctx, o) {
  drawSpr(ctx, SPR.ucPump, o.sx, o.sy, 0, 1, 1, 1, 'cast');
  drawSpr(ctx, SPR.ucPump, o.sx, o.sy);
  drawSpr(ctx, SPR.ucFly, o.sx, o.sy - 2, o.spin || 0);
  if (o.flash > 0) drawSpr(ctx, SPR.ucPump, o.sx, o.sy, 0, 1, 0.6, 1, 'white');
}

// the iris in the middle of the turret collar: six leaves over the core
function drawArgusIris(ctx, x, y, open) {
  const R = 21, hole = R * 0.92 * open;
  ctx.save(); ctx.translate(x, y);
  if (open > 0.02) {
    const k = 0.75 + 0.25 * Math.sin(Game.t * 22);
    ctx.fillStyle = '#5a2116'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = Math.min(1, open * 1.6); ctx.drawImage(SPR.glowO.img, -34, -34, 68, 68);
    ctx.globalAlpha = Math.min(1, open * 1.6) * k; ctx.drawImage(SPR.glowW.img, -16, -16, 32, 32);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip();
  ctx.strokeStyle = '#0e0f0d'; ctx.lineWidth = 1;
  for (let k = 0; k < 6; k++) {
    // each leaf turns as it draws back, so the opening twists like a camera's
    const a0 = k * TAU / 6 + open * 0.9, a1 = a0 + TAU / 6 + 0.14;
    ctx.beginPath();
    ctx.arc(0, 0, R + 1, a0, a1);
    ctx.lineTo(Math.cos(a1 + 0.6) * hole, Math.sin(a1 + 0.6) * hole);
    ctx.lineTo(Math.cos(a0 + 0.6) * hole, Math.sin(a0 + 0.6) * hole);
    ctx.closePath();
    ctx.fillStyle = k % 2 ? '#55544c' : '#47463f'; ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawArgus(ctx, o) {
  const wreck = o.vstate === 'wreck';
  drawSpr(ctx, SPR.argusDome, o.sx, o.sy, 0, 1, 1, 1, 'cast');
  drawSpr(ctx, wreck ? SPR.argusWreck : SPR.argusDome, o.sx, o.sy);
  if (wreck) return;
  const G = Game;
  drawArgusIris(ctx, o.sx, o.sy, o.iris || 0);
  // the dome's heat vents glow while it vents
  if (o.iris > 0.05) {
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, o.iris * 1.4);
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; ctx.drawImage(SPR.glowO.img, o.sx + Math.cos(a) * 49 - 9, o.sy + Math.sin(a) * 49 - 9, 18, 18); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  drawSpr(ctx, SPR.argusHead, o.sx, o.sy, o.aim);
  if (o.flash > 0) { drawSpr(ctx, SPR.argusDome, o.sx, o.sy, 0, 1, 0.3, 1, 'white'); drawSpr(ctx, SPR.argusHead, o.sx, o.sy, o.aim, 1, 0.3, 1, 'white'); }
  // the lens heats as it charges, and blazes while it burns
  const heat = o.mode === 'charge' ? o.st / ARG.CHARGE : o.mode === 'fire' ? 1 : 0;
  if (heat > 0) {
    const [ex, ey] = argusEmitter(o, o.aim), s = o.mode === 'fire' ? 40 + Math.sin(G.t * 50) * 4 : 16 + 14 * heat;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.4 + 0.6 * heat;
    ctx.drawImage((o.mode === 'fire' ? SPR.glowW : SPR.glowO).img, ex - s / 2, ey - s / 2, s, s);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// the beam and its aim line (over the ground, under you)
function undercroftDrawAir(ctx, G) {
  const o = G.argus;
  if (!o || o.dead || o.vstate !== 'fight') return;
  const L = ARG.RANGE, hw = ARG.HW, a = o.aim;
  const [ex, ey] = argusEmitter(o, a), ux = dirX(a), uy = dirY(a), nx = -uy, ny = ux;
  const quad = w => { ctx.beginPath(); ctx.moveTo(ex + nx * w, ey + ny * w); ctx.lineTo(ex + nx * w + ux * L, ey + ny * w + uy * L); ctx.lineTo(ex - nx * w + ux * L, ey - ny * w + uy * L); ctx.lineTo(ex - nx * w, ey - ny * w); ctx.closePath(); };
  const edge = (off, color, width, dash) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = -G.t * 60; }
    ctx.beginPath(); ctx.moveTo(ex + nx * off, ey + ny * off); ctx.lineTo(ex + nx * off + ux * L, ey + ny * off + uy * L); ctx.stroke();
    ctx.setLineDash([]);
  };
  if (o.mode === 'charge') {
    // the aim line: faint as it shows, hotter as it charges, blinking just before it fires
    const k = clamp(o.st / ARG.CHARGE, 0, 1), late = o.st > ARG.CHARGE - 0.6, blink = late && Math.floor(G.t * 14) % 2 === 0;
    ctx.globalAlpha = 0.1 + 0.25 * k; ctx.fillStyle = PC.red; quad(hw); ctx.fill(); ctx.globalAlpha = 1;
    const col = blink ? PC.white : late ? PC.redHi : PC.red, w = late ? 3 : 1.5 + k;
    edge(-hw, col, w, late ? null : [10, 8]);
    edge(hw, col, w, late ? null : [10, 8]);
    ctx.globalAlpha = 0.5 + 0.5 * k; edge(0, col, 1, [3, 9]); ctx.globalAlpha = 1;
  } else if (o.mode === 'fire') {
    const burn = ARG.BURN[o.ph2 ? 1 : 0];
    const f = Math.min(clamp(o.st / 0.12, 0, 1), clamp((burn - o.st) / 0.2, 0, 1)) * (0.9 + 0.1 * Math.sin(G.t * 70));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(199,91,38,0.5)'; quad((hw + 8) * f); ctx.fill();
    ctx.fillStyle = 'rgba(239,176,85,0.8)'; quad(hw * f); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,235,1)'; quad(hw * 0.45 * f); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
}

// --- art ----------------------------------------------------------------------
function drawUcLeaf(g) {
  // one door leaf (the left one; mirrored for the right)
  g.beginPath(); g.rect(-12, -10, 24, 20); fillStroke(g, linGrad(g, 0, -10, 0, 10, ['#717068', '#4a4942']), '#0e0f0d', 1);
  g.fillStyle = '#383a35'; for (let y = -6; y < 10; y += 5) g.fillRect(-11, y, 22, 1);
  g.fillStyle = PC.yellow; for (let x = -10; x < 12; x += 6) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 3, 10); g.lineTo(x + 6, 6); g.lineTo(x + 3, 6); g.closePath(); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(10, -10, 2, 20);
}
function drawUcVent(g) {
  g.beginPath(); g.arc(0, 0, 16, 0, TAU); fillStroke(g, '#5d5c55', '#0e0f0d', 1.2);
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fillStyle = '#1b1d1a'; g.fill();
  g.fillStyle = '#717068'; for (let x = -10; x <= 10; x += 4) g.fillRect(x - 0.8, -11, 1.6, 22);
  g.fillStyle = '#2b2c26'; g.fillRect(-12, -1, 24, 2);
}
function drawUcPumpSpr(g) {
  g.beginPath(); g.roundRect(-20, -18, 40, 36, 5); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#4a6769', '#2c444c']), '#0e0f0d', 1.2);
  g.fillStyle = '#1a2830'; g.fillRect(-16, 12, 32, 4);
  g.beginPath(); g.arc(0, -2, 13, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 1);
  for (const s of [-1, 1]) { g.fillStyle = '#7b958c'; g.fillRect(s * 20 - (s > 0 ? 0 : 6), 2, 6, 6); }
  g.fillStyle = EN_RED; g.fillRect(-20, -18, 40, 2);
}
function drawUcFly(g) {
  g.strokeStyle = '#88867b'; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke();
  g.fillStyle = '#c79a2e'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
}
function drawArgusDome(g, wreck = false) {
  // the armored dome in segmented plates, lit from the upper left
  g.beginPath(); g.arc(0, 0, 58, 0, TAU);
  fillStroke(g, wreck ? '#2b2c26' : linGrad(g, -52, -52, 52, 52, ['#88867b', '#4f4e48', '#2b2c26']), '#0e0f0d', 1.6);
  g.strokeStyle = 'rgba(14,15,13,0.6)'; g.lineWidth = 1.2;
  for (let k = 0; k < 16; k++) { const a = k * TAU / 16; g.beginPath(); g.moveTo(Math.cos(a) * 38, Math.sin(a) * 38); g.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 47, 0, TAU); g.stroke();
  if (!wreck) {
    // four heat vents between the plates
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2;
      g.save(); g.translate(Math.cos(a) * 49, Math.sin(a) * 49); g.rotate(a);
      g.beginPath(); g.roundRect(-4, -8, 8, 16, 2); fillStroke(g, '#1b1d1a', '#0e0f0d', 1);
      g.fillStyle = '#4f4e48'; for (let y = -6; y < 7; y += 3) g.fillRect(-3, y, 6, 1);
      g.restore();
    }
  }
  // the race the turret collar turns on, and the iris's seat in the middle
  g.beginPath(); g.arc(0, 0, 37, 0, TAU); fillStroke(g, '#232420', '#0e0f0d', 1.2);
  g.fillStyle = '#4a4942'; for (let k = 0; k < 24; k++) { const a = k * TAU / 24; g.fillRect(Math.cos(a) * 35.5 - 0.8, Math.sin(a) * 35.5 - 0.8, 1.6, 1.6); }
  g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fillStyle = '#121310'; g.fill();
  if (wreck) {
    g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.fillStyle = '#5a2116'; g.fill();
    g.fillStyle = 'rgba(90,33,22,0.7)'; for (let i = 0; i < 12; i++) g.fillRect(-46 + (i * 23) % 88, -46 + (i * 37) % 88, 11, 9);
    g.strokeStyle = '#0e0f0d'; g.lineWidth = 2; g.beginPath(); g.moveTo(-50, -20); g.lineTo(-8, 4); g.lineTo(30, -6); g.lineTo(54, 18); g.stroke();
  }
  g.fillStyle = EN_RED; g.fillRect(-40, 50, 80, 3);
}
function drawArgusHead(g) {
  // the turret (nose up): a collar round the iris, turning on the dome's race,
  // with the gun built onto its front and a counterweight at its back
  g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.arc(0, 0, 21, 0, TAU, true);
  fillStroke(g, linGrad(g, -34, -34, 34, 34, ['#7c7a70', '#4f4e48', '#2b2c26']), '#0e0f0d', 1.2);
  g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 27.5, 0, TAU); g.stroke();
  g.fillStyle = '#232420'; for (let k = 0; k < 12; k++) { const a = k * TAU / 12 + 0.26; g.fillRect(Math.cos(a) * 31 - 1, Math.sin(a) * 31 - 1, 2, 2); }
  // the counterweight
  g.beginPath(); g.roundRect(-17, 27, 34, 13, 3); fillStroke(g, linGrad(g, 0, 27, 0, 40, ['#4f4e48', '#2b2c26']), '#0e0f0d', 1);
  g.fillStyle = EN_RED; g.fillRect(-17, 36, 34, 2);
  // the mantlet: the gun's housing, bolted to the front of the collar
  g.beginPath(); g.moveTo(-19, -23); g.lineTo(19, -23); g.lineTo(13, -48); g.lineTo(-13, -48); g.closePath();
  fillStroke(g, linGrad(g, -19, 0, 19, 0, ['#5d5c55', '#8f8c80', '#45443e']), '#0e0f0d', 1.2);
  g.fillStyle = '#383a35'; g.fillRect(-14, -30, 28, 2); g.fillRect(-12, -40, 24, 2);
  // coolant lines from the collar into the barrel
  for (const [col, w, o] of [['#1e2f35', 3.4, 0], ['#4a6769', 1.2, -0.8]]) {
    g.strokeStyle = col; g.lineWidth = w;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 30, -12 + o); g.quadraticCurveTo(s * 25, -50 + o, s * 8.5, -60 + o); g.stroke(); }
  }
  // the barrel: a long prism with focusing rings
  g.beginPath(); g.roundRect(-7, -88, 14, 42, 2); fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#4a4942', '#a09c8d', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = '#2b2c26'; for (let y = -86; y < -48; y += 4) g.fillRect(-7, y, 14, 1);
  for (const y of [-82, -70, -58]) { g.beginPath(); g.roundRect(-10, y, 20, 5, 1.5); fillStroke(g, '#5d5c55', '#0e0f0d', 1); }
  // the lens
  g.beginPath(); g.arc(0, -89, 6, 0, TAU); fillStroke(g, '#c75b26', '#0e0f0d', 1);
  g.fillStyle = '#efb055'; g.fillRect(-2, -91, 4, 3);
}
function buildUndercroftSprites() {
  SPR.ucLeaf = new PSprite(28, 24, drawUcLeaf);
  SPR.ucVent = new PSprite(36, 36, drawUcVent);
  SPR.ucPump = new PSprite(48, 40, drawUcPumpSpr);
  SPR.ucFly = new PSprite(24, 24, drawUcFly);
  SPR.argusDome = new PSprite(124, 124, g => drawArgusDome(g));
  SPR.argusWreck = new PSprite(124, 124, g => drawArgusDome(g, true));
  SPR.argusHead = new PSprite(76, 200, drawArgusHead);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function undercroftInit(G) { G.argus = null; }

function undercroftStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'argus' && !q.dead);
  if (!o) return;
  G.argus = o;
  G.showBanner('WARNING', 'The Argus', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.2, () => G.say('control', "Kestrel, that's a laser turret. A prototype. Its aim line creeps toward you, then the beam fires and keeps coming: outrun it, and don't let it corner you. It's armored until its iris vents after a burn.", 'brief'));
  G.later(9.5, () => {
    if (o.dead) return;
    o.vstate = 'fight'; o.mode = 'idle'; o.st = 0; o.idle = 1.0;
    G.flags.ucFight = true; bossEngage();
    G.say('tinker', "And those four pumps keep it cool, Lead. Every one you wreck, it has to vent longer after a burn.", 'tip');
  });
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'cross', left: true, n: 5 },
    { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'sabre', xs: [150, 300, 450], missile: true }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 10, () => !o.dead && o.vstate === 'fight', 14);
}

function undercroftBar(G) {
  const o = G.argus;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const pumps = o.pumps.filter(q => !q.dead).length;
  const note = o.vstate !== 'fight' ? 'WARMING UP' : !o.deck ? 'IRIS OPEN' : o.mode === 'fire' ? 'BURNING' : o.mode === 'charge' ? 'CHARGING' : pumps ? 'PUMPS ' + pumps : 'OVERHEATING';
  return ['THE ARGUS', o.hp / o.def.hp, note];
}
