'use strict';
// ---------------------------------------------------------------------------
// Operation Scorched Earth (Act V, mission 32). Hohenwacht's southern armies
// fall back up the Vorn valley and burn it behind them: torch crews firing
// the farms and depots, pioneers wiring the bridges Holm needs to follow.
// Save the bridges, stop the torch crews, and hold the lower Vorn dam; Juno
// and Pip break off for the upper one.
// Boss: no boss to kill. Pioneer teams walk out along the dam crest and wire
// charges into its face, three charges breach it, and Gyrfalcon (in the
// repaired Aurora Mk1) and Saker cover them. Two against two, you and Tinker.
// Wear the Mk1 down and it has to vent; wear Saker down and he sends her
// home. When the last team is gone he has nothing left to fight for.
// ---------------------------------------------------------------------------

const SE = {
  BR1: 2700, BR2: 4100, BR3: 5500, SPLIT: 6150, DEPOT0: 8000, BR4: 9100, LULL: 10600, RES0: 12100, BOSS: 15600,
  BR_FUSE: 8.5,        // seconds from a bridge's pioneers coming into view to the bang
  TEAMS: 20, FIRST: 3, EVERY: 4.8, MAX: 5,
  WIRE: 9.5, TEAM_HP: 44,            // seconds a team needs at its site to wire a charge
  FUSE: 4.5,           // then the charge's fuse: shoot the detonator
  DAM_HITS: 3,         // charges the dam can take
  GYR_HP: 3400, GYR_RATE: 0.88, VENT: 6,
  SAKER_HP: 1700, SAKER_FLOOR: 0.25,
};
SE.DAM = SE.BOSS + 610;          // where the crest sits once the ground stops (about y 270)
SE.GEN_END = SE.DAM + 900;
SE.SPILL = 300;
SE.SITES = [70, 160, 240, 340, 470, 550];   // (340 and 470 leave the road's ramp room between them)
// the ramp: the valley road straightens onto it at the foot of the dam, and it
// climbs the face and turns west into the crest road
SE.RAMP = { x: 425, top: 350, a: 32, b: 46 };
const SE_BRIDGES = [SE.BR1, SE.BR2, SE.BR3, SE.BR4];
const SE_RIVER_HW = 30;

// the Vorn: winding down the west of the valley, straightening out of the
// spillway at the foot of the dam
const seRiverX = d => lerp(205 + 44 * Math.sin(d * 0.0008 + 0.6) + 16 * Math.sin(d * 0.0021 + 1.3), SE.SPILL, smooth(SE.DAM - 1500, SE.DAM - 350, d));

// how far up the valley's sides (x, d) is: below 0 on its floor. They close in
// along the reservoir road and stand back again at the dam.
const seWallAt = (m, x, d) => {
  const D = SE.DAM, w = d < D + 20 ? -46 + 104 * smooth(11500, 12900, d) * (1 - 0.8 * smooth(D - 900, D - 340, d)) + 26 * smooth(11500, 12500, d) * smooth(D - 340, D - 900, d) * Math.sin(d * 0.0046 + m.p1) : -26 + 74 * smooth(D + 20, D + 560, d);
  return Math.max(w - x, x - (W - w + 26 * smooth(11500, 12500, d) * smooth(D - 340, D - 900, d) * Math.sin(d * 0.0037 + m.p2))) + (Noise.at(x / 3 + 20, d / 3) - 0.5) * 22;
};

function generateScorched(seed) {
  // the road up the east of the valley, straightening onto the dam's ramp
  const rph = makeRng(seed ^ 0x5e70ad)() * TAU, D = SE.DAM;
  const roadX = d => lerp(452 + 18 * Math.sin(d * 0.0009 + rph) + 6 * Math.sin(d * 0.0031 + 1.1), SE.RAMP.x, smooth(D - 1400, D - 300, d));
  const { m, R, T } = northLand(seed, {
    salt: 0x5c0a7ed, stops: NORTH_STOPS, end: SE.GEN_END, shade: shadeScorched, paint: paintScorched, cover: () => 0,
    road: { fn: roadX, from: -200, to: D - 80 }, wood: d => 0.3 + 0.24 * smooth(10500, 10900, d) - 0.3 * smooth(D - 330, D - 240, d),
  }), { prop, patch, link } = T, A = d => Math.atan2(m.roadDX(d), 1), HWD = SE_RIVER_HW;
  // the river runs up the map, not across it, to the basin under the dam; then the reservoir
  m.brookGap = (x, d) => (d > D + 12 ? -1 : d < D - 76 ? Math.abs(x - seRiverX(d)) - HWD - 3 : 1e3);
  m.basin = { d1: D - 74, d0: D - 122, sill: D - 128, out: D - 160, hw: 62, wall: 10 };
  m.basinIn = d => { const B = m.basin; if (d >= B.sill) return [SE.SPILL, B.hw]; const u = clamp((d - B.out) / (B.sill - B.out), 0, 1); return [lerp(seRiverX(d), SE.SPILL, u), lerp(HWD, B.hw, u)]; };
  m.roadGap = (x, d) => SE_BRIDGES.some(b => Math.abs(d - b) < 13) && Math.abs(x - seRiverX(d)) < HWD + 14;
  const inBasin = (x, d, r) => d > D - 176 - r && d < D - 60 + r && Math.abs(x - SE.SPILL) < 84 + r;
  m.hilly = (x, d, r) => d > 11300 && seWallAt(m, x, d) > -r - 10;
  m.reserve = (x, d, r) => m.hilly(x, d, r - 8) || d > D - 92 - r || inBasin(x, d, r) || SE_BRIDGES.some(b => Math.abs(d - b) < 17 + r && Math.abs(x - seRiverX(d)) < HWD + 22 + r);
  m.crossings = SE_BRIDGES;
  for (const b of SE_BRIDGES) { link('road', 20, -44, b, roadX(b), b); prop('roadbridge', (HWD + 18) * 2, Math.PI / 2, seRiverX(b), b); }

  // ---- what the retreat has already set alight: barns, stacks, hayricks ----
  const R2 = makeRng(seed ^ 0x5c0b1a2e); m.seBlazes = [];
  for (let d = 1300; d < SE.RES0; d += R2.range(140, 280)) {
    const rx = seRiverX(d), x = R2() < 0.5 ? R2.range(20, Math.max(30, rx - 60)) : R2.range(rx + 60, m.roadX(d) - 50), r = R2.range(12, 24);
    if (Math.abs(x - rx) < HWD + 34 || Math.abs(x - m.roadX(d)) < 44 || SE_BRIDGES.some(b => Math.abs(b - d) < 40)) continue;
    m.seBlazes.push({ x, d, r }); T.solid(x, d, r * 0.8); if (r > 17) { prop('ruin', R2.int(0, 9), R2.pick([0, Math.PI / 2, 0.3]), x, d); patch('burnt', x - 16, x + 16, d - 19, d + 19, { c: 5, n: 8 }); } else prop('haystack', R2.int(0, 1), 0, x, d);
  }
  const blazing = (x, d, r) => m.seBlazes.some(b => Math.abs(b.d - d) < 60 && dist2(b.x, b.d, x, d) < (b.r * 1.7 + r) ** 2);

  // ---- the depots, already burning, and the works at the foot of the dam ----
  const lot = (x0, x1, d0, d1, mat, hits, big, small, nb, ns) => { patch(mat, x0, x1, d0, d1, { c: 6, n: 5, seed: 4 }); for (const [x, d, r] of hits) { T.solid(x, d, r + 6); patch('concrete', x - r - 6, x + r + 6, d - r - 6, d + r + 6, { c: 5, n: 2, seed: 2 }); } fillLot(m, R, T, { x0, x1, d0, d1 }, big, small, nb, ns, (x, d, r) => m.reserve(x, d, r)); };
  lot(488, 600, 8150, 8770, 'cinder', [[520, 8250, 15], [565, 8370, 15], [520, 8490, 15], [565, 8610, 15], [545, 8700, 34]], ['bunkhut', 'longshed', 'hut'], ['drum', 'crates', 'lorry', 'crates', 'mast'], 2, 14);
  lot(6, 134, 9750, 10330, 'cinder', [[40, 9850, 15], [100, 9960, 15], [40, 10070, 15], [100, 10180, 15]], ['longshed', 'bunkhut', 'goods'], ['drum', 'crates', 'lorry', 'crates', 'mast'], 3, 14);
  link('road', 13, roadX(8420), 8420, 500, 8420); link('dirt', 10, 120, 9890, 160, SE.BR4 + 120); link('dirt', 10, 160, SE.BR4 + 120, 150, SE.BR4);
  for (const [k, v, x, d, r, a] of [['works', 1, 540, -250, 38, 0], ['office', 2, 500, -190, 16, 0], ['radiomast', 0, 560, -160, 14, 0], ['longshed', 3, 90, -230, 44, Math.PI / 2], ['crates', 4, 150, -190, 9, 0], ['lorry', 1, 140, -250, 9, 0]]) if (m.open(x, D + d, r - 10)) { patch('gravel', x - r - 6, x + r + 6, D + d - r + 2, D + d + r - 2, { c: 8, n: 8 }); prop(k, v, a, x, D + d, r); }

  // ---- villages and fields, half of them burnt ----
  const fits = (x, d, r) => m.brookGap(x, d) > r + 12 && !m.reserve(x, d, r) && !blazing(x, d, r - 6), rv = seRiverX;
  landVillage(m, R, T, { x: roadX, a: A, v0: 560, v1: 1240, church: { s: 1, v: 900, k: 1 }, ruin: 0.24, fits });
  landVillage(m, R, T, { x: roadX, a: A, v0: 3300, v1: 3820, church: { s: 1, v: 3540, k: 1, ruin: true }, ruin: 0.5, fits });
  landVillage(m, R, T, { x: roadX, a: A, v0: 9360, v1: 9860, ruin: 0.6, fits });
  landVillage(m, R, T, { x: d => rv(d) - 62, a: () => 0, v0: 1420, v1: 1800, sides: [-1], ruin: 0.3, fits });
  const inner = d => roadX(d) - rv(d) - HWD - 26, bank = d => rv(d) - HWD - 24, gaps = [[540, 1260], [3280, 3840]], types = (v, k, prev, t) => (t === 'orchard' && R.chance(0.5) ? 'stubble' : t);
  const G = (x, s, d0, d1, n, o = {}) => parcelGrid(R, Object.assign({ x, s, d0, d1, u0: 19, n, type: types }, o));
  m.grids = [G(roadX, 1, -60, 5900, 2, { gaps }), G(roadX, -1, -60, 5900, 2, { gaps, max: inner }), G(bank, -1, -60, 5900, 2, { u0: 0 }), G(roadX, 1, 8860, 10560, 2, { gaps: [[9340, 9880]] }), G(roadX, -1, 7900, 10560, 2, { gaps: [[9340, 9880]], max: inner }), G(bank, -1, 7900, 10560, 2, { u0: 0 })];
  for (const [g, v] of [[0, 300], [0, 2250], [1, 4450]]) { const H = m.grids[g], p = H.cols[0].ps.find(q => v >= q.v0 && v < q.v1); if (p && p.type !== 'village' && (g !== 1 || inner(v) > 140) && !SE_BRIDGES.some(b => Math.abs(b - (p.v0 + p.v1) / 2) < 80)) landFarm(m, R, T, H, p, A); }
  for (const H of m.grids) for (const col of H.cols) for (const p of col.ps) if (p.v0 > 700 && !['village', 'farm', 'wood', 'orchard'].includes(p.type) && R.chance(0.34)) { p.type = 'rough'; p.burnt = true; patch('char', p.u0 + 7, Math.min(p.u1 - 7, 420), p.v0 + 7, p.v1 - 7, { uv: H.s, road: H.x, c: 16, n: 22, lim: H.max && (v => H.max(v) - 6) }); }

  // ---- the reservoir road: dug in among the rocks and firs ----
  for (let i = 0; i < 22; i++) { const x = R.range(60, W - 60), d = R.range(12100, D - 420), k = R.pick(['dugout', 'dugout', 'pillbox', 'crates', 'lorry', 'tent']); if (!m.open(x, d, 18)) continue; if (k === 'dugout' || k === 'pillbox') patch('earth', x - 20, x + 20, d - 20, d + 20, { c: 14, n: 12 }); prop(k, R.int(0, k === 'crates' ? 8 : k === 'tent' ? 1 : 5), 0, x, d, 16); }
  northCrags(m, R, T, 11900, D - 360, [170, 330], [16, 32], 210);
  for (const [a, b, n] of [[2000, 10500, 30], [12100, D - 300, 16]]) for (let i = 0; i < n; i++) { const x = R.range(16, W - 16), d = R.range(a, b), r = R.range(7, 14); if (m.open(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2)) m.craters.push({ x, d, r, wet: R.chance(0.2) }); }
  for (let i = 0; i < 24; i++) { const x = R.range(24, W - 24), d = R.range(2200, 15000); if (m.open(x, d, 17)) prop('wreck', R.int(0, 5), R() * TAU, x, d, 17); }

  dressParcels(m, R, m.grids.map(H => ({ ...H, cols: H.cols.map(c => ({ ...c, ps: c.ps.filter(p => !p.burnt) })) })), (x, d, r) => !m.open(x, d, r - 2));
  northPoles(m, T, -100, D - 260, 1);
  northWoods(m, R, T, -20, D - 120, { white: 0, mix: 0.6, mats: ['leaf', 'leafB', 'leafC', 'dryleaf'], rocks: [70, 150] });
  for (const p of m.props) if ((p.k === 'oak' || p.k === 'pine' || p.k === 'bush') && blazing(p.x, p.d, 10)) { p.k = 'stump'; p.v = R.int(0, 11); p.a = 0; }
  m.props = m.props.filter(p => !(p.k === 'rock' && p.v < 9));
  for (const x of [26, 574]) prop('damtower', 0, 0, x, D + 18);
  return northDone(m, T, { road: (x, d) => (d > D - 100 ? 1e4 : (x - rv(d)) * (roadX(d) - rv(d)) < 0 ? 1e4 : roadX(d)) });
}

Object.assign(KIT, {
  damtower() {      // a gatehouse on the crest, a gun platform for its roof
    const r = new Relief(70, 70); r.box(0, 0, 36, 32, 17, { top: MAT.concrete, wall: MAT.stone, tone: (x, y) => (Math.max(Math.abs(x) - 2, Math.abs(y)) > 14 ? 0.24 : -0.08), face: windows(10, 6, 12, { w: 4 }) });
    r.box(0, 17, 9, 3, 11, { top: MAT.dark, wall: MAT.timber }); return r;
  },
});

// The lower Vorn dam, pixel by pixel: the crest road between its parapets,
// the face poured in lifts and weathered, the chute down the middle of it.
function seDamPixels(c, P) {
  const { m, d1, cw, ch, near, buf } = c, D = SE.DAM, U = 1 / PX, X = P.X; if (!near(D - 32, 70)) return;
  for (let j = Math.max(0, Math.floor((d1 - D - 14) * PX)), e = Math.min(ch - 1, Math.ceil((d1 - D + 84) * PX)); j <= e; j++) {
    const d = d1 - (j + 0.5) * U, q = D + 12 - d, gj = Math.floor(d * PX); if (q < -1 || q > 95) continue;      // q: how far south of the reservoir's edge
    for (let i = 0; i < cw; i++) {
      const x = X[i], o = (j * cw + i) * 4, gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), u = Math.abs(x - SE.SPILL); let z = (gr - 0.5) * 9 + (n - 0.5) * 16;
      if (q > 86) { const k = 1 - 0.5 * (1 - smooth(86, 95, q)); if (u > 84) for (let b = 0; b < 3; b++) buf[o + b] *= k; continue; }
      if (q < 18) {
        const a = Math.abs(q - 9); if (a > 5.6) z += (((x + 900) % 13) < 1.4 ? -26 : 0) + (q < 1.6 || (q > 14.6 && q < 16.4) ? 28 : 5); else z += -62 + (a > 4 ? -16 : 0);
        P.set(o, [142 + z, 138 + z, 124 + z * 0.95]); if (((x + 900) % 24) < 12 && a < 0.9) P.set(o, [168, 134, 58]); continue;
      }
      const v = (q - 18) / 68;
      if (u < 28) {       // the chute: walls, then white water over steps
        if (u > 22) { z += x < SE.SPILL ? 14 : -4; P.set(o, u > 26.4 ? [92 + z, 90 + z, 80 + z] : [150 + z, 146 + z, 131 + z]); continue; }
        const f = Noise.at(x / 0.9 + 20, d / 9), s = (q % 9) < 2 ? 1 : 0, w = f * 1.1 + s * 0.22 + v * 0.16 - 0.5, k = clamp(w * 2.4, 0, 1); P.set(o, [66 + k * 160 + z * 0.4 - (x < SE.SPILL - 17 ? 22 : 0), 100 + k * 128 + z * 0.4 - (x < SE.SPILL - 17 ? 22 : 0), 108 + k * 118 + z * 0.4 - (x < SE.SPILL - 17 ? 20 : 0)]); continue;
      }
      const lift = (q - 18) % 9.6, jx = ((x - 22) % 26 + 26) % 26, slab = Noise.grain(Math.floor((x - 22) / 26) + 5, Math.floor((q - 18) / 9.6) + 3);
      z += 20 - v * 60 + (slab - 0.5) * 13 + (lift < 1.7 ? -13 : lift < 3 ? 6 : 0) + (jx < 1.6 ? -17 : 0); if (q < 23) z -= 30 - (q - 18) * 4;
      for (const b of [116, 200, 384, 510]) { const w = x - b; if (Math.abs(w) < 6) z += w < -3.8 ? 24 : w > 3.4 ? -26 : 9; else if (w > 0 && w < 15) z -= 20 * (1 - (w - 6) / 9); }
      const st = Noise.at(x / 0.9 + 40, d / 16), wet = smooth(0.62, 1, v + (Noise.at(x / 2, 9) - 0.5) * 0.4); if (st > 0.62) z -= (st - 0.62) * 130 * Math.min(1, v * 3); if (x > SE.SPILL && u < 40) z -= 24 * (1 - (u - 28) / 12);
      P.set(o, [138 + z - wet * 22, 135 + z - wet * 10, 122 + z - wet * 22]);
    }
  }
}

function* shadeScorched(c) {
  const { m, d0, d1 } = c, D = SE.DAM, B = m.basin, F = m.seBlazes.filter(b => b.d > d0 - 90 && b.d < d1 + 90); let at = NaN, rx = 0, f = 1, L = F;
  const row = (P, d) => { if (d !== at) { at = d; rx = seRiverX(d); f = P.lean(seRiverX, d); L = F.filter(b => Math.abs(b.d - d) < b.r * 2.6 + 26); } };
  yield* northShade(c, {
    green: true,
    first(P, o, x, d, n, gr) {
      row(P, d);
      if (d > D + 10) { const s = -seWallAt(m, x, d) + (n - 0.5) * 8; if (!P.lake(o, s, x, d, n, gr)) return false; if (s > 26) P.tint(o, 32, 52, 62, 0.6); if (d < D + 30) P.tint(o, 20, 30, 34, 0.5 * smooth(D + 30, D + 12, d)); return true; }
      if (d > B.out + 14) return false;
      const e = (Math.abs(x - rx) - SE_RIVER_HW) * f + (n - 0.5) * 6; return e < 16 && P.river(o, e, d, x - rx, x, d, n, gr);
    },
    ground(P, o, x, d, n, gr, z) {
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, y = z * 0.8, g = smooth(10300, 10900, d);
      P.set(o, w > 0.52 ? [128 + y, 117 + y, 76 + y] : [106 + y, 104 + y, 62 + y]); if (g > 0 && Noise.at(x / 3.1 + 40, d / 3.1) > 0.6) P.tint(o, 128 + z, 116 + z, 90 + z, 0.8 * g);
      const e = Math.abs(x - rx); if (e < 84) P.tint(o, 96 + y, 108 + y, 60 + y, 0.7 * smooth(84, 44, e));
    },
    floor: function* (c2, P) {      // charred ground round every fire, embers in the worst of it
      const { buf, cw, ch } = c2, U = 1 / PX; if (!F.length) return;
      for (const b of F) { const R0 = b.r * 2.7 + 14; for (let j = Math.max(0, Math.floor((d1 - b.d - R0) * PX)), e = Math.min(ch - 1, Math.ceil((d1 - b.d + R0) * PX)); j <= e; j++) { const d = d1 - (j + 0.5) * U;
        for (let i = Math.max(0, Math.floor((b.x - R0 + CHUNK_PAD) * PX)), q = Math.min(cw - 1, Math.ceil((b.x + R0 + CHUNK_PAD) * PX)); i <= q; i++) { const x = P.X[i], v = Math.hypot(x - b.x, (d - b.d) * 1.15) + (Noise.at(x / 1.5 + 5, d / 1.5) - 0.5) * 30, k = smooth(b.r * 2.5, b.r * 1.2, v); if (k <= 0 || m.brookGap(x, d) < 4) continue; const gr = Noise.grain(i + 7, Math.floor(d * PX) + 3), z = (gr - 0.5) * 14, o = (j * cw + i) * 4; P.tint(o, 50 + z, 45 + z, 38 + z, 0.88 * k); if (k > 0.8 && gr > 0.975) P.set(o, [214, 112, 44]); } } }
    },
    after(c2, P) { seDamPixels(c2, P); },
    relief: { max: 70, hill: d => (d < 11300 ? null : x => { const t = seWallAt(m, x, d); if (t < 0) return 0; const v = Noise.at(x / 4 + 60, d / 2.6), h = 30 + 26 * smooth(12000, 13400, d); return h * (0.42 * smooth(0, 6, t) + 0.58 * smooth(8 + v * 14, 26 + v * 40, t)) + (Noise.at(x / 1.1, d / 1.1) - 0.5) * 5; }) },
  });
}

function paintScorched(g, c) {
  const { m, d0, d1, near } = c, D = SE.DAM;
  roadDashes(g, c, m.roadX, -100, D - 92);
  if (near(D - 60, 180)) {
    hwBasin(g, c);
    g.fillStyle = 'rgba(232,238,234,0.5)'; const R = makeRng(0x5ca1); for (let i = 0; i < 40; i++) g.fillRect(SE.SPILL - 24 + R.range(0, 46), -(D - 74) + R.range(-2, 20), R.range(3, 9), 2);
    // lamps along the crest, then the ramp up to it
    for (let x = 60; x < 560; x += 72) { g.fillStyle = 'rgba(14,15,13,0.35)'; g.fillRect(x + 1, -D - 9, 9, 2); g.fillStyle = '#292b27'; g.fillRect(x, -D - 22, 2, 12); g.fillStyle = '#d3cbb4'; g.fillRect(x - 1, -D - 23, 4, 2); }
    seDrawRamp(g, -(D + 12), -(D - 6), -(D - 74));
  }
  if (near(D + 90, 60)) { const boom = o => { g.beginPath(); g.moveTo(20, -D - 74 + o); g.quadraticCurveTo(300, -D - 118 + o, 580, -D - 74 + o); g.stroke(); }; g.strokeStyle = 'rgba(10,14,12,0.4)'; g.lineWidth = 4; boom(3); g.setLineDash([8, 3]); g.strokeStyle = '#7d5f3f'; g.lineWidth = 3; boom(0); g.strokeStyle = '#b0915f'; g.lineWidth = 1; boom(-1); g.setLineDash([]); }
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// The ramp: a concrete deck built out from the face, taking the valley road
// (asphalt, 30 wide) up to the crest road (10 wide between its parapets),
// narrowing as it climbs and turning west into the crest.
function seRampPts() {
  const R = SE.RAMP, y0 = -(SE.DAM - 80), y3 = -(SE.DAM + 3);
  const P = [[R.x, y0], [R.x, y0 - R.a], [R.top + R.b, y3], [R.top, y3]];
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48, u = 1 - t;
    const x = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
    const y = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
    const dx = 3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]);
    const dy = 3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1]);
    const l = Math.hypot(dx, dy) || 1;
    pts.push({ x, y, nx: -dy / l, ny: dx / l, k: smooth(0.05, 0.75, t) });
  }
  return pts;
}
// a band along the ramp: half-width h0 at the foot to h1 at the crest, offset (ox, oy)
function seRampBand(g, pts, h0, h1, ox = 0, oy = 0) {
  g.beginPath();
  pts.forEach((p, i) => { const h = lerp(h0, h1, p.k); g[i ? 'lineTo' : 'moveTo'](p.x + p.nx * h + ox, p.y + p.ny * h + oy); });
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i], h = lerp(h0, h1, p.k); g.lineTo(p.x - p.nx * h + ox, p.y - p.ny * h + oy); }
  g.closePath();
}
function seRampEdge(g, pts, side, h0, h1) {
  g.beginPath();
  pts.forEach((p, i) => { const h = side * lerp(h0, h1, p.k); g[i ? 'lineTo' : 'moveTo'](p.x + p.nx * h, p.y + p.ny * h); });
}
function seDrawRamp(g, top, face0, face1) {
  const pts = seRampPts(), y0 = pts[0].y, rx = SE.RAMP.x;
  // its shadow down the face, and the side wall it stands out from the face on
  g.save();
  g.beginPath(); g.rect(-40, face0, 680, face1 - face0 + 6); g.clip();
  seRampBand(g, pts, 15, 9, 5, 4); g.fillStyle = 'rgba(0,0,0,0.32)'; g.fill();
  seRampBand(g, pts, 15, 9, 2, 2); g.fillStyle = '#5f5c52'; g.fill();
  g.restore();
  // the deck, in the crest's concrete
  seRampBand(g, pts, 15, 9); g.fillStyle = '#9a978a'; g.fill();
  // the roadway: the valley road's asphalt, weathering to the crest road's grey
  const rg = g.createLinearGradient(0, y0, 0, face0);
  rg.addColorStop(0, '#3c3d37'); rg.addColorStop(1, '#504f48');
  seRampBand(g, pts, 12, 5); g.fillStyle = rg; g.fill();
  // the expansion joint where it meets the valley road
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(rx - 15, y0 - 2, 30, 2);
  // parapets on both edges, down to where they meet the crest's
  g.save();
  g.beginPath(); g.rect(-40, face0 + 2, 680, y0 - face0); g.clip();
  g.setLineDash([9, 7]); g.strokeStyle = '#b5b1a2'; g.lineWidth = 2;
  for (const s of [-1, 1]) { seRampEdge(g, pts, s, 14, 8); g.stroke(); }
  g.restore();
  // the centre line up the ramp, meeting the crest road's (put back where the ramp covered it)
  g.save();
  g.beginPath(); g.rect(-40, face0, 680, y0 - face0); g.clip();
  g.setLineDash([12, 12]); g.lineDashOffset = (SE.DAM - 80) % 24; g.strokeStyle = 'rgba(199,154,46,0.6)'; g.lineWidth = 2;
  seRampEdge(g, pts, 0, 0, 0); g.stroke();
  g.restore();
  g.save();
  seRampBand(g, pts, 12, 5); g.clip();
  g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.55)'; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(-40, top + 9); g.lineTo(640, top + 9); g.stroke();
  g.restore();
}

const SE_ZONES = [
  [0, 'The Vorn valley'], [SE.BR1 - 400, 'The Vorn bridges'], [SE.DEPOT0 - 300, 'The burning depots'],
  [SE.RES0 - 300, 'The reservoir road'], [SE.BOSS - 200, 'The lower Vorn dam'],
];
const SCORCHED_OBJECTIVES = [
  { id: 'bridges', label: 'Save the Vorn bridges', bonus: 2500, total: 4, need: 3 },
  { id: 'torches', label: 'Stop the torch crews', bonus: 2000, need: 6 },
  { id: 'dam', label: 'Hold the lower Vorn dam', bonus: 3000, total: 1 },
];

// ---------------------------------------------------------------------------
// The retreat: pioneer teams (wiring the bridges, then the dam), the charges
// they leave armed, and torch crews firing the valley from half-tracks.
// ---------------------------------------------------------------------------
GROUND_TYPES.sesapper = { spr: 'seSapper', hp: 26, r: 12, score: 450, credits: 70, size: 18, sh: 1, update: updateSeSapper, onKill: o => seSapperDown(o) };
GROUND_TYPES.secharge = { spr: 'seCharge', hp: 20, r: 10, score: 400, credits: 60, size: 14, sh: 0, update: updateSeCharge, onKill: o => seChargeCut(o) };
GROUND_TYPES.setorch = { spr: 'seTorch', turret: 'seTorchGun', hp: 40, rect: [10, 19], score: 700, credits: 110, size: 28, sh: 3, turn: 2.4, ml: 10, wreck: 16, update: updateSeTorch, fire: fireSeTorch };

// fires: the ones already burning, and the ones the torch crews set
function seLight(G, x, d, r, life) {
  G.seFires.push({ x, d, r, t: 0, life, ph: rand(0, TAU), fx: 0 });
  Terrain.decal(x, d, r * 1.5, decalScorch(r * 1.2, r));
}
function seFiresTick(G, dt) {
  const L = G.seFires;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i];
    f.t += dt;
    const y = groundY(f.d);
    if (f.t > f.life || y > H + 60) { L[i] = L[L.length - 1]; L.pop(); continue; }
    if (y < -40) continue;
    f.fx -= dt;
    if (f.fx <= 0) {
      f.fx = 0.07;
      const k = clamp(f.t / 0.5, 0, 1) * clamp((f.life - f.t) / 2, 0, 1);
      FX.add({ kind: 'glow', spr: chance(0.55) ? SPR.glowO : SPR.glowY, x: f.x + rand(-f.r, f.r) * 0.7, y: y + rand(-f.r, f.r) * 0.5, vy: rand(-30, -10), size: rand(6, 12) * k, grow: 14, life: rand(0.25, 0.45), alpha: 0.85 * k, ground: true, layer: 'low' });
      if (chance(0.35)) FX.add({ kind: 'smoke', x: f.x + rand(-f.r, f.r) * 0.5, y: y - 4, vx: rand(-8, 8), vy: rand(-26, -8), size: f.r * 0.5, grow: 26, life: rand(1.2, 1.9), alpha: 0.42 * k, layer: 'high' });
    }
  }
}
function drawSeFires(ctx, G) {
  ctx.globalCompositeOperation = 'lighter';
  for (const f of G.seFires) {
    const y = groundY(f.d);
    if (y < -40 || y > H + 40) continue;
    const k = clamp(f.t / 0.5, 0, 1) * clamp((f.life - f.t) / 2, 0, 1), fl = 0.8 + 0.2 * Math.sin(G.t * 15 + f.ph);
    const s = f.r * 2.6 * fl * k;
    ctx.globalAlpha = 0.5 * k;
    ctx.drawImage(SPR.glowO.img, f.x - s / 2, y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// a torch crew's half-track drives off up the valley road, firing the
// fields either side of it as it goes, and its gunner shoots back
function updateSeTorch(o, dt) {
  const G = Game;
  if (o.sy < -30 || o.sy > H + 30) return true;
  o.lightT = (o.lightT ?? rand(0.3, 0.9)) - dt;
  if (o.lightT <= 0) {
    o.lightT = rand(0.9, 1.4);
    const side = chance(0.5) ? -1 : 1, x = o.x + side * rand(36, 84), d = o.d - rand(0, 24);
    if (Math.abs(x - seRiverX(d)) > SE_RIVER_HW + 12 && x > 10 && x < W - 10) seLight(G, x, d, rand(12, 18), rand(16, 26));
    for (let k = 0; k < 7; k++) FX.add({ kind: 'glow', spr: k % 2 ? SPR.glowY : SPR.glowO, x: o.sx + side * 9, y: o.sy + rand(-4, 4), vx: side * rand(90, 170), vy: rand(-20, 20), drag: 2.2, size: rand(5, 9), life: rand(0.25, 0.42), alpha: 0.9, ground: true, layer: 'low' });
  }
  if (!G.flags.seTorchSeen && o.sy > 60 && o.sy < H - 200) {
    G.flags.seTorchSeen = true;
    G.say('tinker', "Half-track on the road, Lead, setting the fields alight as it goes! That's a torch crew!", 'tip');
  }
  return true;
}
function fireSeTorch(o, dt, aim) {
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.11; o.muzzle = 0.05;
      eShot(o.sx + dirX(o.trot) * 10, o.sy + dirY(o.trot) * 10, o.trot + rand(-0.06, 0.06), 220, SPR.bOrange, 5);
      Sfx.eshot();
    }
    return;
  }
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.3) return;
  o.fireT = rand(2.0, 2.8) / Game.diff; o.burst = 3; o.burstT = 0;
}

// pioneers: at a bridge they crouch over the charges; on the dam they walk
// out along the crest, climb down to a site and wire it
function updateSeSapper(o, dt) {
  o.anim = (o.anim || 0) + dt;
  if (o.team) seTeamTick(o, dt);
  else if (o.br !== undefined && chance(dt * 3)) FX.add({ kind: 'spark', spr: SPR.glowY, x: o.sx + rand(-4, 4), y: o.sy + rand(-4, 4), vx: rand(-30, 30), vy: rand(-30, 30), size: 1.5, life: 0.2, alpha: 0.9 });
  return false;
}
function seSapperDown(o) {
  if (o.team && o.site && o.site.team === o) { o.site.team = null; o.site.prog = 0; }
}

// --- the bridges -------------------------------------------------------------
function seBridgesTick(G, dt) {
  for (const br of G.seBr || []) {
    if (br.state === 'saved' || br.state === 'blown') continue;
    const live = br.crews.filter(o => !o.dead);
    if (!live.length) { seBridgeSaved(G, br); continue; }
    if (br.state === 'wait') {
      if (groundY(br.d) > 70 && G.state === 'play') {
        br.state = 'lit'; br.fuse = SE.BR_FUSE;
        if (!G.flags.seBridgeSeen) {
          G.flags.seBridgeSeen = true;
          G.say('tinker', "Pioneers on the bridge, Lead! They're lighting the fuse. Get them before it burns down!", 'tip');
        }
      }
    } else if (G.state === 'play') {
      br.fuse -= dt;
      if (br.fuse <= 0) seBridgeBlown(G, br);
    }
  }
}
function seBridgeSaved(G, br) {
  br.state = 'saved';
  G.objectiveHit('bridges');
  const n = G.seBr.filter(b => b.state === 'saved').length;
  const lines = [
    ['varga', "Bridge is standing. Holm's engineers will kiss you, Kestrel."],
    ['tinker', "That's two bridges. Keep it up, Lead!"],
    ['juno', "Three saved. Holm can follow them all the way up the valley now."],
    ['varga', "Every bridge on the Vorn still standing. Well flown."],
  ];
  const [who, text] = lines[Math.min(n, 4) - 1];
  if (G.state === 'play') G.later(0.4, () => G.say(who, text, 'talk'));
}
function seBridgeBlown(G, br) {
  br.state = 'blown';
  for (const o of br.crews) if (!o.dead) killGround(o, true, true);
  const y = groundY(br.d);
  for (let i = -2; i <= 2; i++) G.later(0.08 * (i + 2), () => explosion(br.x + i * 18, groundY(br.d) + rand(-6, 6), 40, { ground: true }));
  for (let i = 0; i < 14; i++) FX.add({ kind: 'smoke', spr: SPR.steam, x: br.x + rand(-30, 30), y: y + rand(-12, 12), vx: rand(-40, 40), vy: rand(-90, -20), drag: 1.2, size: rand(6, 10), grow: 24, life: rand(0.8, 1.4), alpha: 0.55, layer: 'high' });
  Terrain.decal(br.x, br.d, 60, decalSeBridgeGap(br.x));
  G.shake(12); Sfx.explode(50);
  G.showNotice('BRIDGE LOST', 'The Vorn bridge is down', PC.redHi);
  const lost = G.seBr.filter(b => b.state === 'blown').length;
  G.later(0.6, () => G.say(lost > 1 ? 'varga' : 'juno', lost > 1 ? "Another bridge gone. Holm can't afford many more of those, Kestrel." : "Bridge is down! We were too slow on that one.", 'talk'));
}
// the middle of the deck dropped into the river
function decalSeBridgeGap(x) {
  return (g, cx, y) => {
    g.fillStyle = '#263c44'; g.fillRect(x - 18, y - 22, 36, 42);
    // the deck's torn ends, bars hanging out of them, and what fell between
    for (const s of [-1, 1]) for (let k = -20; k < 18; k += 4) { const w = 2 + ((k * 7 + s * 3 + 99) % 5) * 1.6; g.fillStyle = Math.abs(k + 1) > 13 ? '#a09c8d' : '#3f403a'; g.fillRect(s < 0 ? x - 20 : x + 20 - w, y + k, w, 4); g.fillStyle = 'rgba(10,14,12,0.5)'; g.fillRect(s < 0 ? x - 20 + w : x + 18 - w, y + k + 1, 2, 4); }
    for (const [dx, dy, w, h] of [[-12, -10, 10, 6], [2, 0, 11, 6], [-8, 9, 9, 5], [6, -16, 6, 4], [-2, -4, 4, 3]]) { g.fillStyle = 'rgba(10,14,12,0.5)'; g.fillRect(x + dx + 2, y + dy + 3, w, h); g.fillStyle = '#6b6a62'; g.fillRect(x + dx, y + dy, w, h); g.fillStyle = '#a09c8d'; g.fillRect(x + dx, y + dy, w, 2); }
    g.fillStyle = 'rgba(211,218,206,0.5)'; for (const [dx, dy] of [[-15, 0], [-3, 6], [13, 8], [0, -13], [-13, 15]]) g.fillRect(x + dx, y + dy, 5, 2);
  };
}

// ---------------------------------------------------------------------------
// The lower Vorn dam: the demolition (the fight's "boss bar")
// ---------------------------------------------------------------------------
function seDamInit(G) {
  G.seDam = {
    sites: SE.SITES.map(x => ({ x, d: SE.DAM - 38, team: null, charge: null, blown: false, prog: 0, leakT: 0 })),
    spawned: 0, hits: 0, nextT: 0, on: false, done: false, armedSaid: false, cutSaid: false,
  };
}
function seTeamSpawn(G) {
  const D = G.seDam;
  const free = D.sites.filter(s => !s.blown && !s.team && !s.charge);
  if (!free.length) return false;
  const s = pick(free), left = s.x < 300;
  const o = makeGround('sesapper', left ? -18 : W + 18, SE.DAM + 3, { team: true, site: s, phase: 'walk', active: true, hp: SE.TEAM_HP, rot: left ? Math.PI / 2 : -Math.PI / 2 });
  G.ground.push(o);
  s.team = o;
  D.spawned++;
  return true;
}
function seTeamTick(o, dt) {
  const G = Game, s = o.site;
  if (o.phase === 'walk') {
    const dx = s.x - o.x;
    if (Math.abs(dx) > 2) { o.x += Math.sign(dx) * Math.min(Math.abs(dx), 64 * dt); o.rot = dx > 0 ? Math.PI / 2 : -Math.PI / 2; }
    else { o.x = s.x; o.phase = 'down'; }
  } else if (o.phase === 'down') {
    o.d = Math.max(s.d, o.d - 40 * dt); o.rot = Math.PI;
    if (o.d <= s.d) { o.phase = 'wire'; s.prog = 0; }
  } else if (o.phase === 'wire') {
    if (G.state === 'play') s.prog += dt / SE.WIRE;
    if (chance(dt * 6)) FX.add({ kind: 'spark', spr: SPR.glowY, x: o.sx + rand(-6, 6), y: o.sy + rand(-6, 6), vx: rand(-40, 40), vy: rand(-40, 40), size: 1.5, life: 0.2, alpha: 0.9 });
    if (s.prog >= 1) { seArm(G, s); o.phase = 'run'; s.team = null; }
  } else if (o.phase === 'run') {
    // back up onto the crest and away along it as fast as they can
    if (o.d < SE.DAM + 3) { o.d = Math.min(SE.DAM + 3, o.d + 60 * dt); o.rot = 0; }
    else {
      const dir = o.x < 300 ? -1 : 1;
      o.x += dir * 90 * dt; o.rot = dir * Math.PI / 2;
      if (o.x < -30 || o.x > W + 30) { o.dead = true; o.gone = true; }
    }
  }
  o.sx = o.x; o.sy = groundY(o.d);
}
function seArm(G, s) {
  s.prog = 0;
  s.charge = makeGround('secharge', s.x, s.d, { site: s, fuse: SE.FUSE, active: true });
  G.ground.push(s.charge);
  Sfx.lock(0.4);
  if (!G.seDam.armedSaid) {
    G.seDam.armedSaid = true;
    G.say('tinker', "Charge armed on the face! Shoot the detonator before the fuse runs out!", 'tip');
  }
}
function updateSeCharge(o, dt) {
  const G = Game;
  if (G.state === 'play') o.fuse -= dt;
  if (o.fuse <= 0) seDetonate(G, o.site, o);
  return false;
}
function seChargeCut(o) {
  const G = Game, D = G.seDam;
  if (o.site) o.site.charge = null;
  if (D && !D.cutSaid) { D.cutSaid = true; G.later(0.3, () => G.say('varga', "Fuse cut. Good shooting, Kestrel.", 'talk')); }
}
function seDetonate(G, s, o) {
  const D = G.seDam;
  killGround(o, true, true);
  s.charge = null; s.blown = true;
  D.hits++;
  const y = groundY(s.d);
  explosion(s.x, y, 80, { ground: true });
  for (let i = 0; i < 4; i++) G.later(0.1 * (i + 1), () => explosion(s.x + rand(-26, 26), groundY(s.d) + rand(-20, 16), 40, { ground: true }));
  for (let i = 0; i < 24; i++) FX.add({ kind: 'smoke', spr: SPR.steam, x: s.x + rand(-20, 20), y: y + rand(-14, 14), vx: rand(-60, 60), vy: rand(-140, -30), drag: 1.0, size: rand(8, 14), grow: 30, life: rand(1.0, 1.8), alpha: 0.6, layer: 'high' });
  Terrain.decal(s.x, s.d, 50, decalSeDamCrack());
  G.shake(18); Sfx.moab();
  if (D.hits >= SE.DAM_HITS) { seDamBreach(G); return; }
  G.showNotice('CHARGE DETONATED', `The dam can take ${SE.DAM_HITS - D.hits} more`, PC.redHi);
  if (D.hits === 1) G.later(0.8, () => G.say('varga', "A charge went off on the face! The dam's holding, Kestrel. Don't let another one go.", 'tip'));
  else G.later(0.8, () => G.say('sand', "It's cracked right through the upper courses. One more and the whole face comes away!", 'tip'));
}
// a blown site: a crater in the concrete, cracks, water seeping through
function decalSeDamCrack() {
  const crater = decalCrater(26);
  return (g, x, y) => {
    crater(g, x, y);
    g.strokeStyle = 'rgba(20,20,18,0.7)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const a = rand(0, TAU); let px = x, py = y;
      g.beginPath(); g.moveTo(px, py);
      for (let k = 0; k < 4; k++) { px += Math.cos(a + rand(-0.5, 0.5)) * rand(8, 14); py += Math.sin(a + rand(-0.5, 0.5)) * rand(6, 12); g.lineTo(px, py); }
      g.stroke();
    }
    g.fillStyle = 'rgba(92,127,134,0.55)'; g.fillRect(x - 4, y, 8, 34);
  };
}
function seDamBreach(G) {
  if (G.state !== 'play') return;
  G.seDam.done = true;
  G.outcome = 'lost'; G.state = 'dead'; G.endT = 6;
  G.failReason = 'The lower Vorn dam breached';
  G.radio.queue.length = 0; G.radio.cur = null;
  G.player.invuln = 99;
  G.say('varga', "The dam's breached. The water's through... Kestrel, get clear of the valley. Come home.", 'brief');
  G.later(0.9, () => G.showBanner('MISSION FAILED', 'The lower Vorn dam is breached', 3.6, PC.redHi));
  Sfx.music(null);
  G.seFlood = 0.01;
}
// the face giving way: white water pouring through the breach
function seFloodTick(G, dt) {
  if (!G.seFlood) return;
  G.seFlood += dt;
  const y = groundY(SE.DAM - 40);
  for (let i = 0; i < 6; i++) {
    const x = rand(0, W);
    FX.add({ kind: 'smoke', spr: SPR.steam, x, y: y + rand(-30, 20), vx: rand(-30, 30), vy: rand(60, 220), drag: 0.4, size: rand(10, 18), grow: 30, life: rand(1.0, 1.8), alpha: 0.6, layer: 'high' });
  }
}

function seDamTick(G, dt) {
  const D = G.seDam;
  if (!D || !D.on || D.done) return;
  // water spraying from the sites already blown
  for (const s of D.sites) {
    if (!s.blown) continue;
    s.leakT -= dt;
    if (s.leakT <= 0) {
      s.leakT = 0.06;
      const y = groundY(s.d);
      FX.add({ kind: 'smoke', spr: SPR.steam, x: s.x + rand(-5, 5), y: y + rand(0, 8), vx: rand(-20, 20), vy: rand(40, 110), drag: 0.6, size: rand(4, 7), grow: 14, life: rand(0.6, 1.0), alpha: 0.5, layer: 'low' });
    }
  }
  if (G.state !== 'play') return;
  D.nextT -= dt;
  const working = G.ground.filter(o => o.team && !o.dead && o.phase !== 'run').length;
  if (D.spawned < SE.TEAMS && D.nextT <= 0 && working < SE.MAX) {
    if (seTeamSpawn(G)) D.nextT = SE.EVERY;
    else D.nextT = 0.5;
  }
  if (D.spawned >= SE.TEAMS && working === 0 && !D.sites.some(s => s.charge)) seDamSaved(G);
}

// the last team gone: the dam stands, and Gyrfalcon has nothing left to fight for
function seDamSaved(G) {
  const D = G.seDam;
  D.done = true;
  G.objectiveHit('dam');
  G.say('enemy', "Pioneer command, lower dam... there are no teams left. The demolition has failed.", 'talk');
  const A = G.ace, gyr = A && A.duel && !A.duel.dead && A.duel.state !== 'retreat' ? A.duel : null;
  const sak = G.seSaker && !G.seSaker.dead && !G.seSaker.out ? G.seSaker : null;
  if (gyr) {
    G.later(2.4, () => {
      G.say('ace', sak ? "Then there's nothing left here worth fighting for. Saker, form on me. We're going home." : "Then there's nothing left here worth fighting for. Another day, Kestrel.", 'brief');
      if (sak) { G.say('saker', "And Kestrel?", 'brief'); G.say('ace', "Kestrel will keep.", 'brief'); }
    });
    G.later(3.4, () => { if (!gyr.dead) seGyrLeave(gyr); if (sak && !sak.dead) seSakerLeave(sak); });
  } else if (sak) {
    G.later(2.4, () => G.say('saker', "No charges, no dam, no Gyrfalcon. All right, Kestrel. All right.", 'brief'));
    G.later(3.0, () => { if (!sak.dead) seSakerLeave(sak); });
  }
  G.later(gyr || sak ? 7 : 2, () => G.say('juno', "Lead, Three. Upper dam's standing too. We'll see you at home.", 'talk'));
  const done = () => {
    if (G.state !== 'play') return;
    const left = (gyr && !gyr.dead) || (sak && !sak.dead);
    if (G.briefActive() || left) G.later(0.3, done); else G.onBossKilled();
  };
  G.later(4, done);
}

// ---------------------------------------------------------------------------
// Gyrfalcon in the repaired Mk1 (prototype.js's Mk1, flown a little slower:
// he has a wingman this time). Worn down a third at a time, it vents.
// ---------------------------------------------------------------------------
function seGyrSpawn(G) {
  spawnMk1(G);
  const e = G.ace.duel;
  if (e) e.ai = seGyrAI;
}
function seGyrAI(e, dt) {
  if (e.state !== 'vent') { mk1AI(e, dt); return; }
  const G = Game;
  e.st += dt;
  e.ghosts.length = 0;
  aceSteer(e, clamp(e.x, 120, W - 120), 92, 240, 700, dt);
  e.rot = turnToward(e.rot, Math.PI, 3 * dt);
  e.bank = lerp(e.bank, clamp(e.vx / 380, -1, 1), 1 - Math.exp(-8 * dt));
  // heat bleeding off the nozzles
  if (chance(dt * 34)) {
    const k = chance(0.5) ? -1 : 1, c = Math.cos(e.rot), s = Math.sin(e.rot);
    FX.add({ kind: 'smoke', spr: SPR.steam, x: e.x + c * 14 * k, y: e.y + s * 14 * k, vx: c * k * rand(40, 90), vy: rand(-30, 10), size: 5, grow: 20, life: 0.8, alpha: 0.5, layer: 'high' });
  }
  if (chance(dt * 10)) FX.add({ kind: 'glow', spr: SPR.glowO, x: e.x + rand(-10, 10), y: e.y + rand(-8, 8), size: rand(4, 7), life: 0.15, alpha: 0.8, layer: 'high' });
  aceFlares(e, dt);
  if (e.st > SE.VENT && G.state === 'play') { e.state = 'fight'; e.st = 0; e.invuln = false; e.atkT = 0.9; e.wpT = 0; }
}
function seGyrHit(e) {
  const G = Game, A = G.ace;
  if (e.state === 'retreat' || e.state === 'vent' || A.down) return;
  if (A.hp <= 0) { A.hp = 0; seGyrDriven(G, e); return; }
  const k = A.hp / A.max;
  if (!A.v1 && k <= 2 / 3) { A.v1 = true; seVent(G, e, 1); }
  else if (!A.v2 && k <= 1 / 3) { A.v2 = true; seVent(G, e, 2); }
}
function seVent(G, e, n) {
  e.state = 'vent'; e.st = 0; e.invuln = true; e.beam = null; e.burst = 0;
  Sfx.woosh(0.6);
  if (n === 1) {
    G.say('tinker', "He's venting! Hit the sappers while he cools down, Lead!", 'tip');
    G.later(2.4, () => G.say('ace', "You're pushing it hard, Kestrel. Good. So am I.", 'talk'));
  } else {
    G.say('ace', "Too hot again. Saker, cover me!", 'talk');
  }
}
function seGyrDriven(G, e) {
  const A = G.ace;
  A.down = true;
  G.reward(e.x, e.y, 6000, 800);
  const sak = G.seSaker && !G.seSaker.dead && !G.seSaker.out;
  G.say('ace', sak ? "Enough. Whatever is in this valley isn't worth the Mk1. Saker, you have the lead." : "Enough. Whatever is in this valley isn't worth the Mk1. Or you, Kestrel.", 'talk');
  G.later(2.2, () => G.say('sand', "That's the cooling loop gone for good. He's done for today.", 'talk'));
  seGyrLeave(e);
}
function seGyrLeave(e) {
  const G = Game;
  if (e.state === 'retreat') return;
  e.state = 'retreat'; e.st = 0; e.invuln = true; e.beam = null; e.burst = 0; e.vy = Math.min(e.vy, -40);
  G.ptOrbs.length = 0;
}

// ---------------------------------------------------------------------------
// Saker, flying Falcon Wing's lead jet again (Overture's Falcon AI, on her
// own: loose fighting, then a pass from the side, a strafing lane, a run up
// from behind). Worn down to a quarter, Gyrfalcon sends her home.
// ---------------------------------------------------------------------------
AIR_TYPES.sesaker = Object.assign({}, AIR_TYPES.falcon, { hp: SE.SAKER_HP, onKill: null, onDamage: seSakerDamage });

function seSakerSpawn(G) {
  const x0 = G.player.x < W / 2 ? 450 : 150;
  const e = spawnAir('sesaker', bezPath([x0, -90], [x0, 220], [x0 < 300 ? 220 : 380, 170], 2.0), {
    ai: falconAI, draw: falconDraw, i: 0, lead: true, name: 'Saker', hp: SE.SAKER_HP, mhp: SE.SAKER_HP, spr: 'falconLead', duel: null, smokeT: 0,
    fs: 'enter', st: 0, pt: 0, dur: 2.0, shots: [], si: 0, vx: 0, vy: 300, rot: Math.PI, bank: 0, invuln: true,
    trailT: 0, flareCD: 0, burst: 0, burstT: 0, shotT: rand(1.4, 2.2), shotK: 0, jinkCD: 1, wpT: 0, tx: 300, ty: 170, streamT: 0, shadowOff: [16, 28],
  });
  G.seSaker = e;
  G.fw = { list: [e], k: 0, man: null, manT: 5, rage: 1.35, warns: [], lanes: null, total: SE.SAKER_HP, said: {} };
  G.fwFloor = new Set();
  Sfx.flyby();
}
function seSakerDamage(e, dmg) {
  const floor = e.mhp * SE.SAKER_FLOOR;
  if (e.out || e.hp - dmg > floor) return;
  e.hp = floor + dmg;
  seSakerDriven(Game, e);
}
function seSakerDriven(G, e) {
  G.reward(e.x, e.y, 4000, 600);
  const gyr = G.ace && G.ace.duel && !G.ace.duel.dead && G.ace.duel.state !== 'retreat';
  G.say('saker', "I'm hit... I can still hold it...", 'talk');
  if (gyr) {
    G.later(1.6, () => G.say('ace', "Saker, go home. That's an order. I'll be along.", 'talk'));
    G.later(4.2, () => G.say('saker', "...Understood. Good hunting.", 'talk'));
  } else G.later(1.8, () => G.say('saker', "No. Not today. Breaking off.", 'talk'));
  seSakerLeave(e);
}
function seSakerLeave(e) {
  const G = Game;
  e.out = true; e.invuln = true; e.stream = false; e.burst = 0;
  if (G.fw) { G.fw.list = []; G.fw.man = null; G.fw.lanes = null; G.fw.warns.length = 0; }
  // (off the screen between passes: she just doesn't come back)
  if (e.fs === 'ready' || e.fs === 'out' || (e.fs === 'pass' && e.pt < 0)) { e.dead = true; return; }
  e.fs = 'leave'; e.ai = seSakerLeaveAI;
}
function seSakerLeaveAI(e, dt) {
  e.vy = Math.max(-560, e.vy - 420 * dt); e.vx *= Math.exp(-2 * dt);
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.rot = turnToward(e.rot, 0, 3 * dt);
  e.bank = lerp(e.bank, Math.sin(e.t * 7) * 0.4, 1 - Math.exp(-6 * dt));
  aceTrail(e, dt);
  if (e.hp <= e.mhp * SE.SAKER_FLOOR + 1 && chance(dt * 20)) smokePuff(e.x - dirX(e.rot) * 22 + rand(-3, 3), e.y - dirY(e.rot) * 22, rand(5, 8), { alpha: 0.6, layer: 'high' });
  if (e.y < -140) e.dead = true;
}

// thin health bars under the two of them
function seDrawAceBars(ctx, G) {
  if (!G.bossOn) return;
  const bar = (x, y, k, col, marks = []) => {
    ctx.fillStyle = 'rgba(14,15,13,0.75)'; ctx.fillRect(x - 20, y, 40, 5);
    ctx.fillStyle = col; ctx.fillRect(x - 19, y + 1, Math.round(38 * clamp(k, 0, 1)), 3);
    ctx.fillStyle = 'rgba(14,15,13,0.9)'; for (const m of marks) ctx.fillRect(x - 19 + Math.round(38 * m), y, 1, 5);
  };
  const A = G.ace, g = A && A.duel;
  if (g && !g.dead && g.state !== 'retreat' && g.state !== 'enter') bar(g.x, g.y + 36, A.hp / A.max, g.state === 'vent' ? PC.amber : PC.redHi, [1 / 3, 2 / 3]);
  const s = G.seSaker;
  if (s && !s.dead && !s.out && s.fs !== 'enter' && fwOn(s)) bar(s.x, s.y + 38, (s.hp - s.mhp * SE.SAKER_FLOOR) / (s.mhp * (1 - SE.SAKER_FLOOR)), PC.redHi);
}

// ---------------------------------------------------------------------------
// Placement and script
// ---------------------------------------------------------------------------
function placeScorched(m, seed) {
  const R = makeRng(seed ^ 0x5c0e27);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  const HARD = { aa: 18, bunker: 30, flak: 45, sam: 20, atgun: 44 };
  const put = (kind, x, d, opts = {}) => digIn(kind, x, d + R.range(-14, 14), Object.assign(HARD[kind] ? { hp: HARD[kind] } : {}, opts));
  const guns = L => L.forEach(([kind, x, d, opts]) => put(kind, x, d, opts));
  const column = (d0, kinds, dir, speed) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54 * -dir, { road: true, dir, speed, lane: i % 2 ? 6 : -6 }));
  const torch = d => add('setorch', 0, d, { road: true, dir: 1, speed: 22, lane: R() < 0.5 ? -5 : 5, tag: 'torches' });
  const bridge = (i, d) => {
    const rx = seRiverX(d);
    reserve(rx, d, 70);
    for (const s of [-1, 1]) add('sesapper', rx + s * (SE_RIVER_HW - 4), d + R.range(-4, 4), { br: i, side: s, rot: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
    put('bunker', rx + 90, d + 110);
  };
  // --- the lower valley and its bridges
  guns([['aa', 330, 2520], ['flak', 540, 2650], ['sam', 70, 3000], ['lance', 330, 3300], ['ftower', 540, 3600], ['aa', 70, 3850],
    ['flak', 340, 4500], ['sam', 540, 4750], ['lance', 70, 5050], ['ftower', 330, 5300], ['aa', 540, 5750]]);
  SE_BRIDGES.slice(0, 3).forEach((d, i) => bridge(i, d));
  [2560, 3500, 4600, 5600].forEach(torch);
  column(3050, ['tank', 'truck', 'htank'], 1, 18);
  // super-heavies: the valley's armour drawn up across both banks above the
  // third bridge, then the depots' guard
  armorLine(place, R, SE.BR3 - 150, 5, { warded: [1, 3] });
  // --- the depots, burning
  for (const [x, d] of [[520, 8250], [565, 8370], [520, 8490], [565, 8610], [40, 9850], [100, 9960], [40, 10070], [100, 10180]]) add('fuel', x, d);
  add('warehouse', 545, 8700, { rot: 0 });
  guns([['ftower', 340, 8050], ['aa', 70, 8350], ['sam', 340, 8800], ['flak', 70, 9450], ['flakturm', 340, 9650], ['aa', 540, 9950], ['ftower', 330, 10350]]);
  bridge(3, SE.BR4);
  [8200, 8950, 9700, 10250].forEach(torch);
  column(8700, ['wtank', 'truck', 'htank', 'ripsaw'], 1, 18);
  armorLine(place, R, 10400, 4, { warded: [0, 3] });
  // --- the reservoir road: the valley narrows, and it's dug in
  guns([['flak', 330, 12480], ['lance', 80, 12650], ['ftower', 540, 12850], ['sam', 340, 13100], ['aa', 90, 13300], ['flakturm', 500, 13600],
    ['lance', 330, 13950], ['ftower', 90, 14200], ['aa', 540, 14450], ['sam', 330, 14650]]);
  column(13250, ['wtank', 'aegis', 'htank'], -1, 16);
  placeMammoth(place, 210, 14050, true); placeMammoth(place, 430, 14100);
  // --- the dam: flak on both gatehouses
  for (const x of [26, 574]) add('flak', x, SE.DAM + 26, { hp: 70 });
  return finish();
}

function scorchedScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, they're falling back up the Vorn valley and burning everything behind them. Farms, depots, bridges.");
  brief(40, 'varga', "Holm needs those bridges to follow. Save what you can, stop the torch crews, and get to the dams before their pioneers do.");
  brief(50, 'juno', "They'd burn their own valley to slow us down?");
  brief(60, 'pip', "Then we'd better be quicker than their engineers.");
  // --- the lower valley
  chat(1700, 'enemy', "Pioneer battalion, Vorn valley: fire everything you can't carry. The bridges go the moment our last column is across.");
  wave(2000, { type: 'cross', left: true, n: 8 });
  wave(2200, { type: 'sabre', xs: [150, 300, 450] });
  wave(2450, { type: 'swarm', n: 10, x: 420 });
  wave(2700, { type: 'kite', xs: [150, 300, 450] });
  wave(2950, { type: 'uturn', left: false, n: 8 });
  wave(3200, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(3400, { type: 'vulture', xs: [200, 400] });
  wave(3600, { type: 'gunbox', n: 2, x: 300 });
  wave(3650, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(3850, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4100, { type: 'swarm', n: 12, x: 300 });
  wave(4350, { type: 'kite', xs: [150, 300, 450] });
  wave(4550, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(4750, { type: 'cross', left: false, n: 8 });
  wave(4950, { type: 'sabre', xs: [150, 300, 450] });
  wave(5200, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(5450, { type: 'vulture', xs: [200, 400] });
  // --- a lull: Three and Four break for the upper dam
  brief(SE.SPLIT, 'varga', "Three, Four: the upper dam is reporting pioneers on the crest as well. Break off and take it. Lead, the lower dam is yours.");
  brief(SE.SPLIT + 10, 'juno', "Upper Vorn dam, copy. Pip, on me.");
  brief(SE.SPLIT + 20, 'pip', "Save some for us, Lead!");
  S.push({ d: SE.SPLIT + 420, fn: seSplit });
  // --- the depots
  chat(7250, 'enemy', "Depot six, depot six: light it all. Leave the Republic nothing.");
  wave(7350, { type: 'sabre', xs: [150, 300, 450] });
  wave(7550, { type: 'swarm', n: 10, x: 300 });
  wave(7800, { type: 'kite', xs: [150, 300, 450] });
  wave(8000, { type: 'cross', left: true, n: 8 });
  wave(8200, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(8400, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(8600, { type: 'vulture', xs: [200, 400] });
  wave(8800, { type: 'uturn', left: false, n: 8 });
  wave(9000, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(9200, { type: 'swarm', n: 12, x: 420 });
  wave(9450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(9650, { type: 'kite', xs: [150, 300, 450] });
  wave(9850, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(10000, { type: 'cross', left: false, n: 8 });
  // --- a lull: what the dam holds back
  brief(SE.LULL, 'sand', "Kestrel, the lower Vorn dam holds back the whole reservoir. Charges in the right places and it all comes down this valley: Holm's bridgehead, and three towns of their own.");
  brief(SE.LULL + 10, 'varga', "Then nobody gets a charge into the right place. Push on to the dam.");
  // --- the reservoir road
  wave(11450, { type: 'sabre', xs: [150, 300, 450] });
  wave(11650, { type: 'swarm', n: 12, x: 300 });
  wave(11900, { type: 'kite', xs: [150, 300, 450] });
  wave(12100, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(12300, { type: 'vulture', xs: [200, 400] });
  wave(12500, { type: 'uturn', left: true, n: 8 });
  wave(12700, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(12850, { type: 'kite', xs: [150, 300, 450] });
  wave(12900, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(13100, { type: 'cross', left: true, n: 8 });
  wave(13300, { type: 'gunbox', n: 3, x: 300 });   // (once the mammoths below are well on screen)
  wave(13500, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(13700, { type: 'swarm', n: 12, x: 420 });
  wave(13900, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(14100, { type: 'vulture', xs: [200, 400] });
  wave(14300, { type: 'sabre', xs: [150, 300, 450] });
  wave(14500, { type: 'uturn', left: false, n: 8 });
  // --- the dam
  chat(14650, 'enemy', "Pioneer battalion, lower dam: all teams to the crest. Falcon Leader is coming to cover you.");
  brief(14780, 'tinker', "Dam's coming up, Lead. Pioneers on the crest... and something fast coming down from the north.");
  S.push({ d: SE.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

function seSplit(G) {
  for (const f of G.ovFlight || []) if (f.state === 'form' || f.state === 'join') { f.state = 'leave'; f.vx = 40; }
  Sfx.flyby();
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function scorchedInit(G) {
  aceInit(G);
  const A = G.ace;
  A.hp = A.max = SE.GYR_HP;
  A.full = true; A.onHit = seGyrHit; A.burstN = 5; A.rate = SE.GYR_RATE;
  G.ptOrbs = [];
  act4Init(G);
  wingInit(G);
  // (she can't be knocked out of the two-on-two)
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.4);
  ovFlightInit(G);
  G.fw = null; G.fwFloor = new Set();   // (Saker's, once she's up)
  G.seFires = G.map.seBlazes.map(b => ({ x: b.x, d: b.d, r: b.r, t: rand(0, 2), life: Infinity, ph: rand(0, TAU), fx: 0 }));
  G.seBr = SE_BRIDGES.map((d, i) => ({ i, d, x: seRiverX(d), crews: [], state: 'wait', fuse: 0 }));
  for (const o of G.ground) if (o.kind === 'sesapper' && o.br !== undefined) G.seBr[o.br].crews.push(o);
  G.seSaker = null; G.seFlood = 0;
  seDamInit(G);
}

function scorchedUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  seFiresTick(G, dt);
  seBridgesTick(G, dt);
  seDamTick(G, dt);
  seFloodTick(G, dt);
  fwUpdate(G, dt);
  updatePtOrbs(G, dt);
  mk1Hazards(G);
  const F = G.fw;
  if (F && F.lanes) for (const x of F.lanes.xs) G.hazards.push({ lane: true, x, y: 0, ang: Math.PI, hw: 30 });
}

function scorchedJumped(G, d) {
  for (const br of G.seBr) if (br.d < d + 100) { br.state = 'saved'; for (const o of br.crews) if (!o.dead) killGround(o, true, true); }
  if (d > SE.SPLIT + 400) for (const f of G.ovFlight || []) f.state = 'gone';
}

function scorchedStartBoss(G) {
  G.targetScroll = 0;
  const D = G.seDam;
  G.later(0.8, () => {
    G.showBanner('WARNING', 'Pioneers on the lower Vorn dam', 3.4, PC.redHi);
    D.on = true;
    for (let i = 0; i < SE.FIRST; i++) G.later(i * 0.9, () => seTeamSpawn(G));
    D.nextT = SE.FIRST * 0.9 + SE.EVERY;
    G.say('varga', "Teams on the crest, Kestrel. Kill every one before it finishes wiring. Three charges and the dam goes.", 'brief');
  });
  // the two of them, down from the north
  const arrive = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.3, arrive); return; }
    seSakerSpawn(G);
    G.later(0.6, () => seGyrSpawn(G));
    G.say('saker', "Kestrel One. I owe you a jet.", 'brief');
    G.say('ace', "Kestrel. My orders are to see this dam come down. I like them no better than you do. But they are mine.", 'brief');
    G.say('tinker', "That's the Mk1 again, Lead! And Saker's flying his wing!", 'brief');
    G.say('sand', "They've patched the Mk1's cooling loop, not fixed it. Push it hard and he'll have to stop and vent.", 'brief');
    G.later(26, () => {
      if (G.state !== 'play' || D.done) return;
      G.say('juno', "Lead, Three. Upper dam is clear. Their pioneers ran when they saw us.", 'talk');
      G.later(3.4, () => G.say('pip', "Nobody up here now but us and a lot of very unhappy engineers!", 'talk'));
    });
    loopWaves(G, [
      { type: 'sabre', xs: [150, 300, 450], missile: true }, { type: 'hover', xs: [180, 420], drop: 'repair' },
      { type: 'kite', xs: [150, 450] }, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true },
      { type: 'cross', left: true, n: 6 }, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true },
    ], 10, () => !D.done, 12);
  };
  G.later(4.0, arrive);
}

function scorchedBar(G) {
  const D = G.seDam;
  if (!D || !D.on || D.done) return null;
  const working = G.ground.filter(o => o.team && !o.dead && o.phase !== 'run').length;
  const left = SE.TEAMS - D.spawned + working;
  return ['PIONEER TEAMS', left / SE.TEAMS, `DAM ${SE.DAM_HITS - D.hits}/${SE.DAM_HITS}`];
}

// for the test pilot: what a pilot would go for first at the dam and the bridges
function scorchedBotAim(G) {
  const p = G.player;
  let best = null, bs = Infinity;
  for (const o of G.ground) {
    if (o.dead || !o.active || o.sy < 40 || o.sy > p.y - 80) continue;
    let s;
    if (o.kind === 'secharge') s = o.fuse * 10 - 200;
    else if (o.kind === 'sesapper') {
      if (o.team) s = o.phase === 'wire' ? (1 - o.site.prog) * 60 - 100 : o.phase === 'run' ? 300 : 40;
      else { const br = G.seBr[o.br]; s = br && br.state === 'lit' ? br.fuse * 8 - 60 : 200; }
    } else continue;
    s += Math.abs(o.sx - p.x) * 0.2;
    if (s < bs) { bs = s; best = [o.sx, o.sy]; }
  }
  return bs < 250 ? best : null;
}

// bridge fuses and dam sites: a spark running along the fuse, a ring that
// fills as a team wires, the armed charge blinking down
function scorchedDrawGround(ctx, G) {
  drawSeFires(ctx, G);
  for (const br of G.seBr || []) {
    if (br.state !== 'lit') continue;
    const live = br.crews.filter(o => !o.dead);
    if (!live.length) continue;
    const y = groundY(br.d), k = 1 - br.fuse / SE.BR_FUSE, on = Math.floor(G.t * (k > 0.6 ? 12 : 6)) % 2 === 0;
    ctx.fillStyle = 'rgba(232,74,58,0.55)';
    for (let x = br.x - SE_RIVER_HW + 4; x < br.x + SE_RIVER_HW - 4; x += 6) ctx.fillRect(x, y - 1, 3, 2);
    // the spark burning in from both ends toward the charge in the middle
    for (const s of [-1, 1]) {
      const sx = br.x + s * (SE_RIVER_HW - 4) * (1 - k);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, sx - 6, y - 6, 12, 12);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.strokeStyle = on ? PC.redHi : PC.yellow; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(br.x, y, 10, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
    for (const o of live) { ctx.strokeStyle = on ? PC.redHi : 'rgba(232,74,58,0.4)'; ctx.strokeRect(o.sx - 11, o.sy - 11, 22, 22); }
  }
  const D = G.seDam;
  if (!D || !D.on) return;
  for (const s of D.sites) {
    const y = groundY(s.d);
    if (s.team && s.team.phase === 'wire') {
      const k = clamp(s.prog, 0, 1), on = Math.floor(G.t * (k > 0.7 ? 12 : 5)) % 2 === 0;
      ctx.strokeStyle = 'rgba(14,15,13,0.7)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(s.x, y, 17, 0, TAU); ctx.stroke();
      ctx.strokeStyle = k > 0.7 && on ? PC.redHi : PC.amber; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, y, 17, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
      // the wire run back up to the crest
      ctx.fillStyle = 'rgba(30,30,26,0.8)'; ctx.fillRect(s.x + 6, groundY(SE.DAM + 3), 1, y - groundY(SE.DAM + 3));
    } else if (s.charge && !s.charge.dead) {
      const k = clamp(s.charge.fuse / SE.FUSE, 0, 1), on = Math.floor(G.t * (k < 0.4 ? 16 : 8)) % 2 === 0;
      ctx.strokeStyle = on ? PC.redHi : PC.yellow; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, y, 10 + 14 * k, 0, TAU); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = on ? 0.9 : 0.4;
      ctx.drawImage(SPR.glowO.img, s.x - 10, y - 10, 20, 20);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
}
function scorchedDrawSky(ctx, G) { ovDrawFlight(ctx, G, true); }
function scorchedDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  fwDrawLanes(ctx, G);
  ovDrawFlight(ctx, G, false);
  drawMk1Beams(ctx, G);
  seDrawAceBars(ctx, G);
}
function scorchedDrawHud(ctx, G) { fwDrawWarns(ctx, G); }
