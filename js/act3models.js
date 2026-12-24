'use strict';
// ---------------------------------------------------------------------------
// Act III's units as models (see models.js): the foundries and fuel works, the
// flak towers, the canal's gates and boats, Eyrie's shelters, and the bosses on
// the ground: the Cauldron, the Ironside, the Behemoth, Argus and the Citadel.
// A big model is lifted so that its deck, where the guns ride, sits on its hit
// area; its south wall hangs below.
// ---------------------------------------------------------------------------

function buildAct3Models() {
  const { M, OLV, HVY, YEL, RED, AMB, BLK, GLS, both2, stripes, rivets, slab, prism, poly, bag, pit, barrel, OCT, seams, camo, burnt } = modelParts();
  const CON = { top: MAT.concrete, wall: MAT.concrete };
  const ang = (u, v, n) => (Math.atan2(v, u) / TAU * n + n) % 1;                    // 0..1 across each of n sectors
  const spokes = (n, w = 0.05, k = -0.18) => (u, v) => (Math.abs(ang(u, v, n) - 0.5) > 0.5 - w ? k : 0);
  const pipe = (r, x0, y0, z0, x1, y1, z1, w, mat = { top: MAT.steel }) => {        // a pipe carried clear of the ground
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    r.add((u, v) => (Math.abs(u) > L / 2 || Math.abs(v) > w / 2 ? -1 : z0 + (z1 - z0) * (u / L + 0.5) + Math.sqrt(Math.max(0, w * w / 4 - v * v))), L / 2 + w, (x0 + x1) / 2, (y0 + y1) / 2, a, { hw: L / 2, hl: w / 2, open: true, tone: u => (((u + 300) % 9) < 1.2 ? -0.3 : 0), ...mat });
  };
  const parapet = (r, w, l, z, t = 3, step = 12, mat = {}) => r.add((x, y) => { const q = Math.max(Math.abs(x) - w / 2, Math.abs(y) - l / 2); return q > 0 || q < -t ? -1 : ((x + y + 900) % step) < step * 0.66 ? z : z - 2.6; }, Math.hypot(w, l) / 2 + 1, 0, 0, 0, { ...CON, hw: w / 2, hl: l / 2, ...mat });

  // ---- foundries, gasworks and fuel plants ----
  SPR.gastank = M(30, 30, r => {
    r.cyl(0, 0, 13, 1.2, { top: MAT.concrete, tone: blotch(0.3) });
    r.add((x, y) => { const q = Math.hypot(x, y) / 11.6; return q > 1 ? -1 : 14 + 11 * Math.sqrt(1 - q * q); }, 13, 0, 0, 0, { top: MAT.white, wall: MAT.dark, round: 11.6, shine: 0.25,
      tone: (u, v) => { const q = Math.hypot(u, v); return Math.abs(q - 9) < 1 ? RED_TIN : spokes(6, 0.03, -0.12)(u, v) + (Noise.at(u * 5 + 3, v * 5) > 0.74 ? -0.16 : 0); }, face: (u, z) => (z < 12 ? (((u + 90) % 9) < 2 ? 0.2 : -0.6) : 0) });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; r.box(Math.cos(a) * 11.6, Math.sin(a) * 11.6, 2, 2, 15, { top: MAT.steel }); }
    r.cyl(0, 0, 2, 26.6, { top: MAT.steel }); pipe(r, 2, 0, 25, 12, 5, 17, 1.8);
  }, { lift: 4, room: 70 });
  SPR.gasometer = M(76, 76, r => {
    r.ring(0, 0, 35.6, 31.6, 3, { ...CON });
    r.add((x, y) => { const q = Math.hypot(x, y) / 30; return q > 1 ? -1 : 24 + 7 * Math.sqrt(1 - q * q); }, 31, 0, 0, 0, { top: MAT.oliveHi, wall: MAT.oliveHi, round: 30,
      tone: (u, v) => { const q = Math.hypot(u, v); return (Math.abs(q - 27) < 1.2 ? 0.24 : Math.abs(q - 17) < 0.8 ? -0.14 : 0) + spokes(16, 0.04, -0.12)(u, v) + (Noise.at(u * 3 + 50, v * 3) > 0.7 ? -0.14 : 0); },
      face: (u, z) => (Math.abs(z - 12) < 0.8 ? -0.4 : z > 17 && z < 20.6 ? RED_TIN : Noise.at(u * 2.4 + 9, z * 0.5) > 0.7 ? [126, 72, 44] : 0) });
    r.cyl(0, 0, 4, 33, { top: MAT.steel }); r.box(0, 0, 2.4, 44, 31.6, { top: MAT.steel, tone: (u, v) => (((v + 90) % 5) < 1.4 ? -0.3 : 0) });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.1; r.box(Math.sin(a) * 34, Math.cos(a) * 34, 2.4, 2.4, 38, { top: MAT.steel, wall: MAT.steel }, -a); }
    r.ring(0, 0, 34.8, 33.2, 37, { top: MAT.steel, open: true });
  }, { room: 130, lift: 9 });
  SPR.furnace = M(62, 60, r => {
    // the cast house, the furnace rising through it, stoves in front and a skip hoist up the back
    r.gable(-15, 2, 24, 30, 12, 18, { top: MAT.rusty, wall: MAT.brick, tone: (u, v) => ribs(5)(u, v) + blotch(0.3)(u, v), face: windows(7, 4, 9) });
    r.add((x, y) => (Math.abs(y) > 2.6 || Math.abs(x) > 16 ? -1 : 40 - (x + 16) * 1.05), 18, 17, -9, 0, { top: MAT.steel, wall: MAT.dark, hw: 16, hl: 2.6, tone: (u, v) => (Math.abs(Math.abs(v) - 1.4) < 0.5 ? 0.4 : ((u + 90) % 4) < 1.4 ? -0.4 : 0), face: (u, z) => (Math.abs(((u + z + 90) % 7) - 3.5) < 0.8 || Math.abs(((u - z + 190) % 7) - 3.5) < 0.8 ? 0.4 : -0.5) });
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 15 ? -1 : q > 8.4 ? 40 - (q - 8.4) * 3.2 : 42; }, 16, 0, -4, 0, { top: MAT.rusty, wall: MAT.dark, round: 15,
      tone: (u, v) => { const q = Math.hypot(u, v); return q < 4 ? [255, 214, 120] : q < 6 ? [230, 130, 52] : q < 7 ? [104, 40, 24] : Math.abs(q - 11.4) < 0.7 ? 0.24 : spokes(10, 0.05, -0.2)(u, v); }, face: (u, z) => (z > 6 && z < 8.6 ? [214, 104, 44] : ((z % 7) < 1 ? 0.24 : 0)) });
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 18 || q < 15.4 ? -1 : 15; }, 19, 0, -4, 0, { top: MAT.steel, wall: MAT.dark, round: 18 });
    r.tank(23, -20, 6, 20, 6, { top: MAT.steel, wall: MAT.dark }, true); pipe(r, 5, -10, 42, 23, -20, 27, 4, { top: MAT.rusty });
    for (const [x, y] of [[-22, 19], [-8, 22], [7, 22], [21, 19]]) r.tank(x, y, 6.2, 30, 5.4, { top: MAT.steel, wall: MAT.rusty, face: (u, z) => (z > 21 && z < 23 || z > 9 && z < 10.4 ? 0.3 : Math.abs(u) < 1 ? -0.3 : 0), tone: (u, v) => (Math.hypot(u, v) < 1.8 ? -0.5 : 0) }, true);
    r.box(0, 27, 52, 2.4, 9, { top: RED });
  }, { room: 128, lift: 9 });
  SPR.factory = M(92, 64, r => {
    r.sawtooth(6, 0, 60, 74, 17, 9, 5, { top: MAT.slate, wall: MAT.brick, tone: (u, v) => { const t = ((v + 37) % 14.8) / 14.8; return t > 0.8 ? GLS : (((u + 200) % 9) < 1 ? -0.14 : 0.06) + blotch(0.3)(u, v); }, face: windows(9, 5, 12, { w: 5 }) }, Math.PI / 2);
    r.box(-37, 9, 15, 41, 13, { top: MAT.tar, wall: MAT.brick, tone: blotch(0.3), face: windows(7, 4, 9, { w: 4 }) });
    for (const y of [-21, -8]) { r.box(-37, y, 11, 11, 10, { top: MAT.stone, wall: MAT.brick }); r.add((x, v) => { const q = Math.hypot(x, v); return q > 4.4 ? -1 : q < 2.4 ? 38 : 44; }, 6, -37, y, 0, { top: MAT.brick, wall: MAT.brick, round: 4.4, tone: (u, v) => (Math.hypot(u, v) < 2.6 ? -0.9 : 0.2), face: (u, z) => (z > 37 && z < 41 ? 0.45 : (z % 9) < 1 ? -0.2 : 0) }); }
    r.box(-37, 25, 11, 5, 15, { top: RED }); r.box(20, 31, 26, 3, 9, { top: MAT.steel }); for (const x of [2, 24]) r.box(x, 0, 6, 7, 29, { top: MAT.tin, wall: MAT.steel, tone: (u, v) => (((v + 60) % 3) < 1.3 ? -0.4 : 0) });
  }, { room: 148, roomW: 148, roomH: 116, lift: 5, fixed: true });
  SPR.cooling = M(78, 78, r => {
    r.cyl(0, 0, 37, 2, { ...CON, tone: blotch(0.3) });
    r.add((x, y) => { const q = Math.hypot(x, y); if (q > 36) return -1; if (q < 23.6) return 16; const t = (36 - q) / 9.4; return t >= 1 ? 44 : 4 + 40 * t ** 1.7; }, 37, 0, 0, 0, { ...CON, round: 36,
      tone: (u, v) => { const q = Math.hypot(u, v); return q < 23.6 ? -0.62 + (Math.abs(u + v) % 8 < 1.2 || Math.abs(u - v) % 8 < 1.2 ? 0.1 : 0) : q < 27 ? 0.16 : spokes(22, 0.09, -0.1)(u, v) + (Noise.at(ang(u, v, 1) * 60, 4) > 0.6 ? -0.12 : 0); },
      face: (u, z) => (z < 4 ? (Math.abs(((u + 300) % 7) - 3.5) < 1.1 ? 0.1 : -0.7) : (Noise.at(u * 1.6 + 20, z * 0.16) > 0.62 ? -0.12 : 0) + (z > 40 ? 0.16 : 0)) });
    r.box(0, 37.6, 12, 4, 7, { top: RED });
  }, { room: 150, lift: 12, fixed: true });

  // ---- rocket lorries, flak towers, armored barges ----
  SPR.ripsaw = M(30, 56, r => {
    r.box(0, 0, 16, 50, 5, { top: MAT.dark }); both2(s => { for (const y of [-17, 4, 13.6]) r.box(s * 10, y, 4.6, 8, 6.6, { top: MAT.tar }); });
    r.add((x, y) => (Math.abs(x) > 9 || Math.abs(y) > 6.6 ? -1 : 15 - Math.max(0, -y - 1.4) * 0.8), 12, 0, -18.6, 0, { top: OLV, wall: MAT.glass, hw: 9, hl: 6.6, tone: (u, v) => (v < -1.6 && v > -4.6 && Math.abs(u) > 0.7 ? GLS : 0) });
    r.box(0, 7, 21, 37, 9, { top: OLV, tone: (u, v) => (((v + 90) % 9) < 1 ? -0.18 : camo(31)(u, v)) }); r.box(0, -10.6, 20, 2.6, 11, { top: RED });
    both2(s => { r.box(s * 9.4, 22, 3, 5, 11, { top: MAT.steel }); r.box(s * 9.4, -5, 3, 6, 12, { top: MAT.timber }); });
  });
  SPR.ripsawRack = M(22, 34, r => {
    r.cyl(0, 4, 7, 12, { top: MAT.steel, wall: MAT.dark });
    r.add((x, y) => (Math.abs(x) > 9 || y < -14 || y > 10 ? -1 : 19 - y * 0.24), 18, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 9, hl: 14, tone: (u, v) => {
      const a = ((u + 9) % 6) - 3, b = ((v + 14) % 5) - 2.5; return v < 5.6 && v > -13.4 && a * a + b * b < 4 ? (a * a + b * b < 1 ? [214, 104, 44] : -0.7) : v > 7 && v < 9 ? RED_TIN : 0; } });
    r.box(0, 12, 7, 5, 15, { top: MAT.dark });
  }, { base: 9, lift: 3 });
  SPR.flakturm = M(78, 78, r => {
    r.box(0, 0, 72, 72, 32, { ...CON, tone: (u, v) => blotch(0.34)(u, v) + (((u + 900) % 18) < 1 || ((v + 900) % 18) < 1 ? -0.1 : 0), face: (u, z) => (z > 20 && z < 24 && Math.abs(((u + 90) % 15) - 7.5) < 3.4 ? -0.66 : z > 8 && z < 12 && Math.abs(((u + 90) % 24) - 12) < 3 ? -0.6 : Math.abs(u) < 5 && z < 9 ? -0.7 : seams(18, 8)(u, z)) });
    parapet(r, 74, 74, 36, 3.4, 11, { face: (u, z) => (z > 20 && z < 24 && Math.abs(((u + 90) % 15) - 7.5) < 3.4 ? -0.66 : z > 8 && z < 12 && Math.abs(((u + 90) % 24) - 12) < 3 ? -0.6 : Math.abs(u) < 5 && z < 9 ? -0.7 : seams(18, 8)(u, z)) });
    // a gun platform bracketed out at each corner
    for (const x of [-26, 26]) for (const y of [-26, 26]) { r.cyl(x, y, 13, 34, { ...CON, tone: (u, v) => (Math.hypot(u, v) > 10.4 ? 0.1 : -0.3) }); r.ring(x, y, 13, 10.8, 37, CON); r.cyl(x, y, 9.4, 34.3, { top: MAT.dark }); }
    r.box(0, 0, 27, 27, 41, { ...CON, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 11 ? 0.1 : -0.12), face: (u, z) => (z > 35 && z < 39 && Math.abs(u) < 10 ? -0.66 : 0) }); r.cyl(0, 0, 7, 44, { top: HVY, wall: MAT.steel }); r.box(0, 0, 17, 2.4, 45, { top: MAT.steel }); r.box(-9, 9, 1.8, 1.8, 58, { top: MAT.steel });
    both2(s => r.box(s * 33, 0, 4, 12, 36.6, { top: RED }));
  }, { room: 160, lift: 13, fixed: true });
  SPR.barge = M(30, 96, r => {
    const H = [[0, -46], [8, -40], [12.6, -28], [13.4, -10], [13.4, 36], [11, 46]], f = hullShape(H), g = hullShape(H, 1.8);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 8 + Math.max(0, -y - 28) * 0.16), 48, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 13.4, hl: 46 }); r.add((x, y) => (g(x, y) < 0 || y > 44 ? -1 : 8.2 + Math.max(0, -y - 28) * 0.16), 48, 0, 0, 0, { top: HVY, tone: (u, v) => (((v + 300) % 10) < 1 ? -0.2 : rivets(6, 5)(u, v) + blotch(0.24)(u, v)) });
    r.cyl(0, -12, 9.6, 11, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, -12, 7.6, 11.2, { top: MAT.dark });
    // cargo hatches under tarpaulin, the wheelhouse aft
    r.vault(0, 10, 18, 19, 11, 14, { top: MAT.canvas, tone: (u, v) => (((v + 90) % 6) < 1 ? -0.24 : speck(0.16)(u, v)) });
    slab(r, 0, 29, 17, 15, 19, 3, 3, { top: HVY, wall: MAT.steel, face: (u, z) => (z > 12 && z < 16 ? -0.6 : 0) }); r.box(0, 23.4, 14, 2, 19.4, { top: [GLS, GLS] }); r.cyl(4, 31, 2.8, 25, { top: MAT.tar, wall: MAT.steel }); r.box(-4, 30, 1.6, 1.6, 34, { top: MAT.steel });
    r.box(0, 39, 23, 2.6, 9.4, { top: RED }); both2(s => { for (const y of [-26, 2, 20, 41]) r.box(s * 13.4, y, 2.4, 4, 6, { top: MAT.tar }); });
  }, { water: true });

  // ---- hardened aircraft shelter: an arch under turf and snow, its doors south ----
  SPR.shelter = M(56, 64, r => {
    r.box(0, 22, 54, 12, 1.4, { ...CON, tone: (u, v) => (Math.abs(((u + 90) % 9) - 4.5) < 2 && v > 1 ? AMB : blotch(0.3)(u, v)) });
    r.vault(0, -5, 52, 48, 5, 27, { ...CON, tone: (u, v) => { const n = Noise.at(u * 1.3 + 12, v * 1.3 + 60); return n > 0.56 + Math.max(0, u) * 0.008 && v < 17 ? [222 + n * 20, 224 + n * 18, 220 + n * 16] : (((v + 300) % 8) < 1 ? -0.34 : -0.16) + blotch(0.24)(u, v); }, face: (u, z, s) => (s === 2 ? (Math.abs(u) < 19.4 && z < 21 - u * u * 0.018 ? (Math.abs(u) < 0.9 ? -0.8 : z < 4 ? (((u + z + 90) % 7) < 3.5 ? AMB : BLK) : ((u + 90) % 6.4) < 1 ? -0.5 : [92, 96, 90]) : 0.06) : 0) });
    both2(s => { r.box(s * 27, 18, 5, 13, 13, { ...CON }, 0); r.box(s * 27, 24.6, 4, 2, 13.4, { top: RED }); });
    r.box(0, 18.6, 30, 2.6, 29, { top: MAT.steel }); r.box(-14, -20, 5, 5, 28, { top: MAT.steel });
  }, { room: 120, lift: 5, fixed: true });

  // ---- the canal: gates, winches, boats and the monitor (Lockstep) ----
  // two leaves meeting in a point against the water above, planked walkways along the top
  const leaf = (r, s, w, t, z, open = 0) => {
    const a = s * (0.13 + open), cx = s * (w / 2) * Math.cos(a), cy = -7 + (w / 2) * Math.sin(Math.abs(a));
    const x = open ? s * (w - Math.cos(open + 0.1) * w / 2) : cx, y = open ? 2 + Math.sin(open) * w / 2 : cy;
    r.add((u, v) => (Math.abs(u) > w / 2 || Math.abs(v) > t / 2 ? -1 : z), w / 2 + t, x, y, a, { top: MAT.timber, wall: MAT.steel, hw: w / 2, hl: t / 2,
      tone: (u, v) => (Math.abs(v) > t / 2 - 1.4 ? [96, 98, 90] : ((u + 90) % 3.4) < 0.9 ? -0.34 : 0.06), face: (u, h) => (((u + 90) % 8) < 1.6 ? 0.24 : Math.abs(h - z * 0.45) < 1 ? 0.2 : h < 5 ? [64, 78, 58] : -0.14) });
    r.box(s * (w - 3), y + (open ? 2 : w / 2 * Math.abs(Math.sin(a)) - 1), 4.4, 8, z + 1.4, { top: RED });
  };
  SPR.lockGate = M(96, 22, r => { both2(s => leaf(r, s, 45, 7, 16)); r.box(0, -6, 5, 7, 18, { top: MAT.steel }); both2(s => r.box(s * 40, 0, 2.4, 2.4, 22, { top: MAT.steel })); }, { room: 118, roomH: 60, lift: 6, fixed: true });
  SPR.lockGateBroken = M(96, 60, r => { both2(s => leaf(burnt(r), s, 45, 7, 13, 0.62)); for (const [x, y, a] of [[-6, 16, 0.5], [9, 8, -0.8], [3, 24, 1.2]]) r.box(x, y, 14, 3, 2.6, { top: MAT.timber }, a); }, { room: 118, roomH: 84, lift: 4, fixed: true });
  SPR.headGate = M(124, 40, r => {
    both2(s => { leaf(r, s, 48, 10, 24);
      r.box(s * 57, -2, 14, 32, 27, { ...CON, tone: blotch(0.3), face: (u, z) => (z > 14 && z < 20 && Math.abs(u) < 4 ? -0.6 : seams(12, 7)(u, z)) }); r.gable(s * 57, -3, 15, 20, 30, 36, { top: MAT.slate, wall: MAT.concrete, tone: ribs(4) }); });
    // the footbridge over the top, on its own girders
    r.box(0, -14, 102, 9, 31, { top: MAT.concrete, wall: MAT.steel, tone: (u, v) => (Math.abs(v) > 3 ? -0.4 : ((u + 200) % 8) < 1 ? -0.16 : 0.04), face: (u, z) => (z < 25 ? -0.6 : Math.abs(((u + z + 90) % 7) - 3.5) < 0.9 ? 0.4 : -0.2) });
    for (const x of [-26, 0, 26]) { r.box(x, -14, 6, 8, 37, { top: MAT.steel }); r.box(x, -9, 2, 4, 33, { top: MAT.dark }); }
  }, { room: 150, roomH: 96, lift: 10, fixed: true });
  SPR.winch = M(32, 28, r => {
    r.box(0, 0, 30, 26, 1.4, { ...CON, tone: blotch(0.3) }); r.gable(0, -5, 14, 26, 13, 21, { top: MAT.slate, wall: MAT.brick, tone: ribs(4, 0.12), face: (u, z) => (z > 5 && z < 10 && Math.abs(Math.abs(u) - 6) < 2.4 ? GLS : 0) }, Math.PI / 2);
    r.add((x, y) => (Math.abs(x) > 8 || Math.abs(y) > 4 ? -1 : 6 + Math.sqrt(16 - y * y)), 10, 0, 7, 0, { top: MAT.steel, wall: MAT.dark, hw: 8, hl: 4, tone: u => (Math.abs(u) > 6 ? 0.2 : ((u + 60) % 2) < 0.9 ? -0.36 : 0) }); both2(s => r.box(s * 9.6, 7, 2.6, 9, 12, { top: YEL })); r.box(11, -8, 3, 3, 25, { top: MAT.tar, wall: MAT.brick }); r.box(0, 13, 24, 2, 3, { top: RED });
  }, { room: 78, lift: 4, fixed: true });
  SPR.lgunboat = M(26, 58, r => {
    const H = [[0, -27], [5, -20], [8.6, -9], [9.6, 6], [8.6, 23]], f = hullShape(H), g = hullShape(H, 1.6);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 7 + Math.max(0, -y - 10) * 0.2), 29, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 9.6, hl: 27 }); r.add((x, y) => (g(x, y) < 0 || y > 21.6 ? -1 : 7.2 + Math.max(0, -y - 10) * 0.2), 29, 0, 0, 0, { top: MAT.timber, tone: (u) => (((u + 60) % 2.6) < 0.7 ? -0.2 : 0) });
    r.cyl(0, -9, 7, 9.6, { top: MAT.steel, wall: MAT.dark }); r.box(0, 7, 12, 11, 17, { top: MAT.steel, wall: MAT.steel, tone: (u, v) => (v < -3 ? GLS : 0) }); r.box(0, 9, 7, 6, 20, { top: HVY }); r.box(0, 8, 1.4, 1.4, 32, { top: MAT.steel }); r.cyl(0, 15, 2.6, 17, { top: MAT.tar }); r.box(0, 20, 14, 2.2, 9, { top: RED });
  }, { water: true });
  SPR.seaplane = M(62, 44, r => {
    both2(s => { r.add((x, y) => { const q = Math.abs(x) / 3 , e = Math.max(0, Math.abs(y) - 8) / 7; return q > 1 || e > 1 ? -1 : 2 + 3.4 * Math.sqrt(Math.max(0, 1 - q * q * 0.8 - e * e)); }, 17, s * 11, 1, 0, { top: MAT.steel, wall: MAT.dark, hw: 3, hl: 15 }); });
    r.add((x, y) => { const w = y < -8 ? 4 : 4 - (y + 8) * 0.09; return Math.abs(x) > w || Math.abs(y) > 20 ? -1 : 9 + 3.4 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2 * 0.9)); }, 22, 0, 1, 0, { top: OLV, wall: MAT.dark, hw: 4, hl: 20, tone: (u, v) => (v > -10 && v < -5 ? GLS : 0) });
    r.add((x, y) => (Math.abs(x) > 28.6 || Math.abs(y) > 4.8 - Math.max(0, Math.abs(x) - 18) * 0.16 ? -1 : 15 + 1.2 * (1 - (y / 5) ** 2)), 30, 0, -3, 0, { top: OLV, wall: MAT.dark, hw: 28.6, hl: 5, tone: (u, v) => (Math.abs(u) > 23 && Math.abs(u) < 27 ? RED_TIN : ((u + 90) % 6) < 0.8 ? -0.14 : v > 2.6 ? -0.2 : 0) });
    r.add((x, y) => (Math.abs(x) > 10.5 || Math.abs(y) > 2.8 ? -1 : 12), 12, 0, 18, 0, { top: OLV, wall: MAT.dark, hw: 10.5, hl: 2.8 }); r.box(0, 18, 1.6, 6, 18, { top: RED }); r.cyl(0, -18, 3.8, 13, { top: MAT.dark }); r.box(0, -21.4, 13, 1.2, 12, { top: MAT.steel });
  }, { room: 78 });
  SPR.flakraft = M(36, 36, r => {
    r.box(0, 0, 31, 31, 4, { top: MAT.timber, wall: MAT.dark, tone: (u, v) => (((v + 90) % 4) < 0.9 ? -0.34 : speck(0.16)(u, v)) }); for (const x of [-13, 13]) for (const y of [-13, 13]) r.cyl(x, y, 2.8, 7, { top: MAT.rusty });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { const a = (i + k * 0.5) / 12 * TAU; bag(r, Math.sin(a) * 11.4, -Math.cos(a) * 11.4, a, 6 + k * 3, i); }
    r.cyl(0, 0, 8.6, 5, { top: MAT.dark }); r.box(0, 15, 13, 2, 5, { top: RED });
  }, { water: true });
  SPR.ironside = M(44, 160, r => {
    const H = [[0, -78], [6, -70], [13, -56], [18.4, -34], [20, -6], [20, 50], [15, 77]], f = hullShape(H), g = hullShape(H, 2.4);
    const deck = y => 13 + Math.max(0, -y - 40) * 0.12;
    r.add((x, y) => (f(x, y) < 0 ? -1 : deck(y) - 1), 80, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 20, hl: 78, face: (u, z) => (z > 8 && z < 9.4 ? 0.24 : z < 4 ? [104, 42, 32] : rivets(5, 3)(u, z)) });
    r.add((x, y) => (g(x, y) < 0 || y > 75 ? -1 : deck(y)), 80, 0, 0, 0, { top: HVY, tone: (u, v) => (Math.abs(v - 31) < 1.8 ? RED_TIN : (((v + 300) % 11) < 1 || Math.abs(Math.abs(u) - 9) < 0.5 ? -0.2 : 0) + rivets(5.5, 5.5)(u, v) + blotch(0.26)(u, v)) });
    for (const y of [-44, 46]) { r.cyl(0, y, 14.4, 17, { top: MAT.steel, wall: HVY, tone: (u, v) => (spokes(16, 0.12, -0.3)(u, v)) }); r.cyl(0, y, 11, 17.2, { top: MAT.dark }); }
    // the citadel: sloped armor, a conning tower with slits, the funnel and a tripod mast
    poly(r, [[-12, -18], [12, -18], [15.4, -8], [15.4, 20], [11, 27], [-11, 27], [-15.4, 20], [-15.4, -8]], 0, 0, 23, { top: HVY, wall: MAT.steel, tone: (u, v) => rivets(6, 6)(u, v) + blotch(0.2)(u, v), face: (u, z) => (z > 16.4 && z < 18.4 && ((u + 90) % 9) < 4 ? -0.6 : 0) }, 5, 5);
    poly(r, OCT(7.4, 4), 0, -7, 31, { top: MAT.steel, wall: MAT.steel, face: (u, z) => (z > 26 && z < 28.4 ? -0.8 : 0) }, 2, 2); r.cyl(0, -7, 3, 34, { top: HVY });
    r.add((x, y) => { const q = Math.hypot(x / 6, y / 7.6); return q > 1 ? -1 : q < 0.62 ? 34 : 40; }, 9, 0, 12, 0, { top: MAT.dark, wall: MAT.steel, round: 6, tone: (u, v) => (Math.hypot(u / 6, v / 7.6) < 0.64 ? -0.8 : 0.2), face: (u, z) => (z > 33 && z < 37 ? RED_TIN : 0) }); r.box(0, 3, 1.8, 1.8, 56, { top: MAT.steel }); r.box(0, 3, 12, 1.6, 48, { top: MAT.steel });
    both2(s => { r.box(s * 14, 24, 4, 14, 17, { top: MAT.white }); r.box(s * 14, -24, 4, 8, 17, { top: MAT.timber }); r.cyl(s * 7, 66, 2.6, 16, { top: MAT.dark }); r.box(s * 5, -64, 2, 7, 16, { top: MAT.dark }); });
  }, { room: 190, roomW: 84, roomH: 190, lift: 5, swing: [Math.PI, 0.1] });
  SPR.iturret = M(28, 56, r => {
    both2(s => barrel(r, s * 3.6, -5, -27, 3.4, 21, { brake: 4 }));
    poly(r, [[-7, -12], [7, -12], [11.6, -1], [10, 11], [-10, 11], [-11.6, -1]], 0, 0, 26, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 5 && v < 7.6 ? RED_TIN : rivets(5, 5)(u, v) + blotch(0.2)(u, v)) }, 4, 4);
    r.box(-6, 0, 4, 5, 28, { top: MAT.steel }); r.cyl(5, 1, 2.8, 28, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 1.4 ? -0.6 : 0) });
  }, { base: 17, lift: 6 });
  SPR.iturretDead = M(28, 30, r => { const q = burnt(r); poly(q, [[-8, -11], [7, -12], [11, 0], [9, 10], [-10, 9], [-11, -1]], 0, 0, 22, { top: HVY }, 4, 5); q.box(-3, -13, 3, 9, 18, { top: MAT.dark }, 0.3); }, { base: 13, lift: 5, fixed: true });

  // ---- the Cauldron: a hydrogenation block, reactors either side of a furnace mouth (drawn live) ----
  const AP = CAUL.AP_Y;
  const cauldron = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0;
    r.box(0, 0, 196, 88, 20, { ...CON, tone: (u, v) => (((u + 900) % 16.4) < 1 || ((v + 900) % 22) < 1 ? -0.14 : 0) + blotch(0.36)(u, v), face: (u, z, s) => (s === 2 && z > 9 && z < 15 && Math.abs(((u + 900) % 14) - 7) < 4.4 ? (Noise.grain(Math.floor((u + 900) / 14), 5) > 0.45 ? [236, 176, 84] : -0.55) : s === 2 && Math.abs(Math.abs(u) - 60) < 9 && z < 9 ? (((u + 90) % 3) < 1 ? -0.4 : -0.6) : seams(16.4, 8)(u, z)) });
    parapet(r, 197, 89, 23, 3, 16, { face: (u, z, s) => (s === 2 && z > 8 && z < 15 && Math.abs(((u + 900) % 14) - 7) < 4.4 ? (Noise.grain(Math.floor((u + 900) / 14), 5) > 0.45 ? [236, 176, 84] : -0.55) : seams(16.4, 8)(u, z)) });
    // reactor vessels lying in their cradles, hooped, with headers across
    for (const x of [-77, -51, 51, 77]) {
      r.box(x, AP, 24, 66, 21, { top: MAT.dark, tone: (u, v) => (Math.abs(((v + 90) % 14) - 7) < 1.4 ? 0.3 : 0) });
      r.add((u, v) => { const e = Math.max(0, Math.abs(v) - 22) / 8; const q = 1 - (u / 10.4) ** 2 - e * e; return Math.abs(u) > 10.4 || q < 0 ? -1 : 23 + 12 * Math.sqrt(q); }, 32, x, AP, 0, { top: MAT.steel, wall: MAT.dark, hw: 10.4, hl: 30, shine: 0.22, tone: (u, v) => (Math.abs(((v + 95) % 10) - 5) < 0.9 ? -0.34 : Math.abs(v - 19) < 1.6 ? RED_TIN : Noise.at(u * 4 + x, v * 3) > 0.7 ? -0.18 : 0) });
      r.cyl(x, AP - 12, 3, 38, { top: MAT.steel }); r.cyl(x, AP + 8, 2.4, 37, { top: MAT.dark });
    }
    both2(s => { r.box(s * 64, AP - 12, 28, 3.4, 39, { top: MAT.rusty, wall: MAT.dark }); r.box(s * 42, AP - 12, 16, 3.4, 33, { top: MAT.rusty, wall: MAT.dark });
      r.box(s * 64, 33, 52, 11, 26, { top: MAT.steel, wall: MAT.brick, tone: (u, v) => (((u + 90) % 7) < 1.2 ? -0.3 : 0) }); for (const x of [32, 38]) r.cyl(s * x, 32, 2.6, 34, { top: MAT.tar, wall: MAT.steel }); });
    // the furnace's collar: an armored octagon round the pit
    const O = OCT(35, 15); r.add((x, y) => (Math.hypot(x, y) < 24 ? -1 : prism(O, 29, 6, 6)(x, y)), 40, 0, AP, 0, { top: HVY, wall: MAT.steel, hw: 35, hl: 35, tone: (u, v) => { const q = Math.hypot(u, v); return q < 27.4 ? (((ang(u, v, 1) * 24) % 1) < 0.5 ? AMB : BLK) : spokes(8, 0.03, -0.3)(u, v) + rivets(6, 6)(u, v); } });
    r.cyl(0, AP, 24, 5, { top: MAT.tar, wall: MAT.dark, tone: (u, v) => (wreck ? 0.2 : Math.hypot(u, v) < 14 ? [214, 104, 44] : 0) });
    r.box(0, 40, 44, 4, 24.4, { top: RED });
  };
  SPR.cauldron = M(212, 100, cauldron(false), { room: 300, roomW: 300, roomH: 190, lift: 11, fixed: true });
  SPR.cauldronWreck = M(212, 100, cauldron(true), { room: 300, roomW: 300, roomH: 190, lift: 11, fixed: true });
  // its iris: six steel blades that swing back from the middle, over the fire
  SPR.cIris = [0, 1, 2, 3, 4, 5, 6].map(k => M(56, 56, r => {
    const open = k / 6, hole = open * 19;
    r.add((x, y) => {
      const q = Math.hypot(x, y); if (q > 24 || q < hole) return -1;
      return 3 + ((Math.atan2(y, x) / TAU * 6 + 6 - (q - hole) * 0.032 * (1 + open)) % 1) * 2.6;
    }, 25, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, round: 24, tone: (u, v) => { const q = Math.hypot(u, v), t = (Math.atan2(v, u) / TAU * 6 + 6 - (q - hole) * 0.032 * (1 + open)) % 1; return t < 0.07 ? -0.8 : q < hole + 1.6 && open ? [230, 130, 52] : Math.abs(q - 21) < 0.8 ? -0.3 : t > 0.86 ? 0.2 : 0; } });
  }, { lift: 2, fixed: true, water: true }));
  // the ignition towers: a braced lattice with a turntable and its nozzle on top
  const tower = r => {
    for (const x of [-1, 1]) for (const y of [-1, 1]) { r.box(x * 16, y * 16, 8, 8, 4, CON); pipe(r, x * 17, y * 17, 2, x * 9, y * 9, 27, 3.6); }
    for (const [z, q] of [[9, 15], [18, 12.4]]) for (const k of [-1, 1]) { pipe(r, -q, k * q, z, q, k * q, z, 2); pipe(r, k * q, -q, z, k * q, q, z, 2); }
    for (const k of [-1, 1]) { pipe(r, -16, k * 16, 3, 11, k * 11, 24, 1.8, { top: MAT.rusty }); pipe(r, k * 16, 16, 3, k * 11, -11, 24, 1.8, { top: MAT.rusty }); }
    poly(r, OCT(13, 6), 0, 0, 29, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (((u + 90) % 3.4) < 1 || ((v + 90) % 3.4) < 1 ? 0 : -0.4) }, 1, 1);
    r.cyl(0, 0, 11, 31, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 8.8 ? (ang(u, v, 12) < 0.5 ? AMB : BLK) : 0) }); r.box(13, 9, 5, 6, 33, { top: MAT.redTin });
  };
  SPR.cstack = M(44, 44, tower, { room: 110, lift: 12, fixed: true });
  SPR.ctowerWreck = M(44, 44, r0 => {
    const r = burnt(r0); for (const x of [-14, 14]) for (const y of [-14, 14]) { r.box(x, y, 8, 8, 4, CON); r.box(x, y, 3.4, 3.4, x < 0 ? 15 : 8, { top: MAT.steel }); }
    for (const [x, y, l, a, z] of [[0, -4, 34, 0.5, 9], [-2, 6, 30, -0.7, 7], [6, 11, 24, 1.3, 5], [-9, -9, 22, 2.2, 8]]) r.box(x, y, l, 2.6, z, { top: MAT.steel }, a);
    r.cyl(5, 9, 10, 6, { top: HVY }); r.box(-5, 15, 7, 17, 5, { top: MAT.dark }, 0.9);
  }, { room: 90, lift: 2, fixed: true });
  SPR.cnozzle = M(30, 52, r => {
    r.add((x, y) => { const w = 5.6 - Math.max(0, y) * 0.12; return y < -3 || y > 20 || Math.abs(x) > w ? -1 : 8 + Math.sqrt(Math.max(0, w * w - x * x)) * 0.8; }, 22, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 5.6, hl: 20, tone: (u, v) => (v > 9 && v < 12 ? [199, 91, 38] : ((v + 60) % 5) < 1 ? -0.3 : 0) });
    r.box(0, 20.4, 11, 5, 13, { top: MAT.dark }); r.tank(0, 0, 8.4, 10, 5, { top: HVY, wall: MAT.steel, tone: spokes(6, 0.06, -0.3) }, true); r.cyl(0, 0, 2.8, 17, { top: MAT.steel }); r.box(0, -9, 8, 7, 12, { top: MAT.redTin });
  }, { base: 5, lift: 4, steps: 128, swing: [0, 0.36] });

  // ---- the Behemoth: bow down. Turrets, batteries and treads ride where the mission puts them ----
  const treadBelt = (u, v) => (((v + 900) % 9) < 3.6 ? 0.36 : -0.14) + (Math.abs(u) > 11.4 ? -0.2 : 0);
  const behemoth = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0;
    both2(s => {
      // the track assemblies: belts, an armored skirt, sprocket housings fore and aft
      r.add((x, y) => (Math.abs(x) > 15 || Math.abs(y) > 160 ? -1 : 17 - Math.max(0, Math.abs(y) - 146) * 0.7), 162, s * 112, 0, 0, { top: MAT.dark, wall: MAT.dark, hw: 15, hl: 160, tone: treadBelt, face: (u, z) => (Math.abs(((u + 900) % 22) - 11) < 8 && z < 13 ? 0.14 : -0.2) });
      r.box(s * 97, 0, 7, 292, 19, { top: OLV, wall: MAT.dark, tone: (u, v) => (((v + 900) % 26) < 1.2 ? -0.34 : camo(17)(u, v)) });
      for (const y of [-126, 126]) { r.box(s * 100, y, 15, 26, 21, { top: OLV, wall: MAT.dark, tone: rivets(4, 5) }); r.cyl(s * 101, y, 5, 22, { top: MAT.steel }); }
    });
    const P = [[-84, -160], [84, -160], [97, -142], [95, 108], [60, 148], [10, 166], [-10, 166], [-60, 148], [-95, 108], [-97, -142]];
    r.add(prism(P, 26, 15, 9), 190, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 97, hl: 166, tone: (u, v) => {
      if (Math.abs(v - 88) < 2.4) return RED_TIN; if (v > 118 && Math.abs(u) < 7 && v < 146) return RED_TIN;
      const c = camo(41, [96, 78, 54])(u, v), l = ((v + 900) % 21) < 1.1 || Math.abs(((u + 900) % 38) - 19) < 0.6 ? -0.24 : 0; return typeof c === 'number' ? l - 0.15 + rivets(9.5, 7)(u, v) + blotch(0.26)(u, v) : l ? c.map(q => q * 0.7) : c.map(q => q * 0.88); } });
    // the engine deck's louvres, exhausts and cable drums aft; tow hooks and lamps at the bow
    both2(s => { r.box(s * 40, -120, 34, 44, 28, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.max(Math.abs(u) - 15, Math.abs(v) - 20) > 0 ? 0.1 : ((v + 90) % 4) < 2 ? -0.5 : -0.1) });
      r.box(s * 78, -100, 12, 50, 28, { top: OLV, wall: MAT.dark, tone: (u, v) => (((v + 90) % 12.5) < 1 ? -0.3 : 0) }); r.cyl(s * 30, -152, 5.4, 33, { top: MAT.tar, wall: MAT.rusty }); r.cyl(s * 46, -152, 5.4, 33, { top: MAT.tar, wall: MAT.rusty });
      r.box(s * 80, -4, 13, 34, 29, { top: MAT.timber, tone: (u, v) => (((v + 90) % 8) < 1 ? -0.3 : speck(0.24)(u, v)) }); r.box(s * 80, 66, 12, 26, 28.6, { top: OLV, tone: rivets(4, 5) });
      r.cyl(s * 34, 146, 4.4, 27, { top: [[239, 216, 150], [239, 216, 150]], wall: MAT.dark }); r.box(s * 14, 160, 6, 9, 24, { top: MAT.steel }); });
    // barbettes for the guns
    for (const y of [96, -70]) { r.cyl(0, y, 27, 28, { top: MAT.steel, wall: MAT.dark, tone: spokes(20, 0.12, -0.3) }); r.cyl(0, y, 22, 28.3, { top: MAT.dark }); }
    for (const x of [-64, 64]) for (const y of [34, -118]) { r.cyl(x, y, 15.4, 29, { top: MAT.steel, wall: MAT.dark, tone: spokes(14, 0.12, -0.3) }); r.cyl(x, y, 12, 29.2, { top: MAT.dark }); }
    r.box(0, -140, 60, 40, 28.4, { top: MAT.steel, tone: (u, v) => (Math.max(Math.abs(u) - 26, Math.abs(v) - 16) > 0 ? stripes(8)(u, v) : -0.3) });
    both2(s => { r.cyl(s * 60, 120, 14, 24, { top: MAT.steel, wall: MAT.dark }); });
    // the citadel, its bridge and rangefinder
    poly(r, [[-26, -26], [26, -26], [35, -16], [35, 28], [24, 41], [-24, 41], [-35, 28], [-35, -16]], 0, 0, 39, { top: HVY, wall: MAT.steel, tone: (u, v) => rivets(7, 7)(u, v) + blotch(0.24)(u, v), face: (u, z) => (z > 33 && z < 35.6 && ((u + 90) % 11) < 5 ? -0.6 : 0) }, 7, 7);
    poly(r, [[-16, -10], [16, -10], [20, 4], [14, 22], [-14, 22], [-20, 4]], 0, 0, 48, { top: HVY, wall: MAT.steel, face: (u, z) => (z > 42 && z < 45.4 ? (wreck ? -0.8 : GLS) : 0) }, 3, 3);
    r.box(0, -2, 48, 4.6, 53, { top: MAT.steel }); r.cyl(0, -2, 6, 55, { top: HVY, wall: MAT.steel }); r.box(12, 14, 1.8, 1.8, 74, { top: MAT.steel }); r.box(-12, 14, 1.8, 1.8, 66, { top: MAT.steel });
    both2(s => r.add((x, y) => { const q = Math.hypot(x / 6.6, y / 8.4); return q > 1 ? -1 : q < 0.6 ? 38 : 45; }, 10, s * 23, -19, 0, { top: MAT.dark, wall: MAT.steel, round: 7, tone: (u, v) => (Math.hypot(u / 6.6, v / 8.4) < 0.62 ? -0.8 : 0.24) }));
  };
  const BO = { room: 420, roomW: 300, roomH: 400, lift: 9, fixed: true, ss: 3 };
  SPR.behemoth = M(240, 340, behemoth(false), BO); SPR.behemothWreck = M(240, 340, behemoth(true), BO);
  SPR.bmainSpr = M(48, 96, r => {
    for (const x of [-8.4, 0, 8.4]) { barrel(r, x, -12, -47, 4.4, 20, { brake: 5 }); r.box(x, -19, 6.6, 10, 20.6, { top: HVY }); }
    poly(r, [[-14, -19], [14, -19], [21, -4], [20, 13], [13, 21], [-13, 21], [-20, 13], [-21, -4]], 0, 0, 27, { top: OLV, wall: MAT.dark, tone: (u, v) => { const c = camo(61)(u, v); return v > 12 && v < 15.6 ? RED_TIN : typeof c === 'number' ? rivets(6.5, 6.5)(u, v) - 0.08 : c; } }, 7, 7);
    r.cyl(9, 4, 5, 30, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) < 2.6 ? -0.6 : 0.1) }); r.box(-9, 2, 8, 8, 29.4, { top: MAT.steel }); both2(s => r.box(s * 18.6, 0, 6, 4, 26, { top: MAT.steel }));
  }, { base: 9, lift: 5, room: 110 });
  SPR.bsecSpr = M(28, 52, r => {
    both2(s => barrel(r, s * 3, -5, -25, 3, 16, { brake: 3.4 }));
    poly(r, [[-7, -10], [7, -10], [11, 0], [9, 10], [-9, 10], [-11, 0]], 0, 0, 20, { top: OLV, wall: MAT.dark, tone: (u, v) => (v > 5 && v < 7.4 ? RED_TIN : rivets(5, 5)(u, v)) }, 4, 4); r.cyl(4, 1, 3, 22, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 1.5 ? -0.6 : 0) });
  }, { base: 9, lift: 4 });
  SPR.bmslSpr = M(56, 40, r => {
    r.box(0, 0, 52, 36, 20, { top: HVY, wall: MAT.steel, tone: rivets(8, 17) });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) r.box(-19.5 + i * 7.8, -10.4 + j * 9.4, 6.4, 7.6, 21.4, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 2.5 ? (Math.hypot(u, v) < 1.1 ? [214, 104, 44] : -0.8) : 0) });
    r.box(0, 16.6, 52, 2.6, 21.6, { top: RED }); both2(s => r.box(s * 27, 0, 3, 22, 23, { top: OLV }));
  }, { base: 9, lift: 6, room: 84, fixed: true });
  SPR.brailSpr = M(26, 60, r => {
    both2(s => { r.box(s * 3.4, -15, 3, 27, 17, { top: MAT.steel, wall: MAT.dark }); r.box(s * 3.4, -27, 3.6, 3, 17.6, { top: MAT.white }); }); r.box(0, -15, 3, 25, 13, { top: [[224, 120, 44], [239, 176, 85]] });
    for (const y of [-9, -15, -21]) r.box(0, y, 11, 2.4, 18.4, { top: MAT.dark }); r.cyl(0, 0, 10.4, 15, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 7.4 ? (ang(u, v, 8) < 0.5 ? AMB : BLK) : 0) });
    poly(r, OCT(6.6, 3), 0, 1, 20, { top: MAT.steel }, 2, 2); r.box(0, 9, 7, 7, 18, { top: MAT.dark });
  }, { base: 9, lift: 4, steps: 64 });
  // what's left when a mount is knocked out: the hood torn open, the guns down
  const stub = (P, z, guns) => r0 => { const r = burnt(r0); for (const [x, a, l] of guns) r.box(x, -l * 0.62, 3.6, l, z - 8, { top: MAT.dark }, a); poly(r, P, 0, 0, z, { top: OLV }, 5, 7); r0.cyl(2, 2, 5, z - 6, { top: [[104, 40, 24], [230, 130, 52]] }); };
  SPR.bmainDead = M(48, 60, stub([[-15, -17], [12, -19], [20, -3], [18, 14], [10, 20], [-14, 20], [-20, 10], [-19, -6]], 21, [[-8, -0.24, 34], [2, 0.1, 22], [10, 0.4, 28]]), { base: 9, lift: 4, fixed: true });
  SPR.bsecDead = M(28, 34, stub([[-7, -9], [6, -10], [10, 1], [8, 9], [-8, 9], [-10, 0]], 17, [[-3, -0.3, 18], [4, 0.36, 13]]), { base: 9, lift: 4, fixed: true });
  SPR.bmslDead = M(56, 40, r0 => { const r = burnt(r0); r.box(0, 0, 52, 36, 18, { top: HVY }); for (let i = 0; i < 9; i++) r.box(-20 + (i * 17) % 40, -11 + (i * 11) % 22, 7, 8, 15 + (i * 5) % 7, { top: MAT.steel }, i * 0.4); }, { base: 9, lift: 5, fixed: true });
  SPR.btrackDead = M(34, 104, r => {     // the belt gone, road wheels bare and burning
    r.box(0, 0, 31, 100, 13, { top: MAT.tar, wall: MAT.coal, tone: speck(0.2) });
    for (let i = 0; i < 5; i++) r.add((x, y) => { const q = Math.hypot(x / 12, y / 8.6); return q > 1 ? -1 : 15 + (q < 0.4 ? 3 : 0); }, 13, (i % 2) * 2 - 1, -40 + i * 20, 0, { top: i % 2 ? MAT.steel : MAT.rusty, wall: MAT.dark, round: 10, tone: (u, v) => { const q = Math.hypot(u / 12, v / 8.6); return q > 0.8 ? -0.5 : q < 0.2 ? -0.4 : spokes(6, 0.1, -0.2)(u, v); } });
    for (const [x, y, a] of [[-11, 34, 0.4], [9, 44, -0.3], [12, -30, 0.7], [-9, -46, 1.4], [3, 8, 0.2]]) for (let k = 0; k < 3; k++) r.box(x + Math.cos(a) * k * 5, y + Math.sin(a) * k * 5, 4, 10, 17 - k, { top: MAT.dark, tone: u => (Math.abs(u) < 0.7 ? 0.3 : 0) }, a);
  }, { base: 6, lift: 7, fixed: true });

  // ---- Lifeline: Tinker's Shrike on its belly, one wing gone; her canopy in the trees ----
  SPR.lfWreck = M(80, 80, r => {
    const GRY = MAT.steel;
    r.add((x, y) => { const w = y < -14 ? 6 * (y + 32) / 18 : y > 16 ? 6 - (y - 16) * 0.16 : 6.2; return y < -32 || y > 25 || Math.abs(x) > w ? -1 : 3 + 7 * Math.sqrt(Math.max(0, 1 - (x / (w || 1)) ** 2)) * Math.min(1, (y + 34) / 14); }, 36, 0, 0, 0, { top: MAT.slateRep, wall: MAT.dark, hw: 6.2, hl: 32,
      tone: (u, v) => (v > -20 && v < -9 && Math.abs(u) < 3.4 ? BLK : v > 2 && Noise.at(u * 3 + 5, v * 3) > 0.46 ? [42, 38, 34] : ((v + 90) % 8) < 0.8 ? -0.24 : v > -28 && v < -25 ? [227, 194, 78] : 0) });
    r.add((x, y) => (x < -31 || x > -4 || y < 2 - (x + 4) * -0.36 * -1 - 6 + (-x - 4) * 0.7 || y > 14 + (-x - 4) * 0.1 ? -1 : 5 - (x + 31) * -0.04), 40, 0, 0, 0, { top: MAT.slateRep, wall: MAT.dark, hw: 31, hl: 20, tone: (u, v) => (u < -24 && u > -28 ? [227, 194, 78] : ((u + 90) % 7) < 0.8 ? -0.2 : 0) });
    r.add((x, y) => (x < 4 || x > 13 + Math.sin(y * 1.6) * 2.4 || y < -1 + (x - 4) * 0.7 || y > 12 ? -1 : 5), 18, 0, 0, 0, { top: MAT.tar, wall: MAT.dark, hw: 15, hl: 12 });
    both2(s => { r.box(s * 6, 18, 2, 12, 12, { top: MAT.slateRep }, s * 0.2); r.cyl(s * 3, 26, 3, 7, { top: MAT.tar, wall: MAT.dark }); });
    // the other wing, thrown clear, and torn plate about
    r.add((x, y) => (Math.abs(x) > 11 || Math.abs(y) > 4.6 - x * 0.12 ? -1 : 4 + x * 0.16), 13, 26, 27, 0.5, { top: MAT.slateRep, wall: MAT.dark, hw: 11, hl: 5, tone: (u) => (u > 6 && u < 9 ? [227, 194, 78] : u < -6 ? -0.4 : 0) });
    for (const [x, y, a] of [[17, 15, 0.4], [-15, 28, 0.2]]) r.box(x, y, 7, 5, 2, { top: GRY }, a);
  }, { room: 100, steps: 24, swing: [0.5, 0.05] });
  SPR.lfChute = M(44, 34, r => {
    r.add((x, y) => { const a = Math.atan2(y, x), q = Math.hypot(x / 19, y / 12) / (0.93 + 0.07 * Math.cos(a * 10)); return q > 1 ? -1 : 20 + 8 * Math.sqrt(1 - q * q * 0.94) + Math.cos(a * 10) * q; }, 21, 0, -2, 0, { top: MAT.silk, wall: MAT.steel, round: 16,
      tone: (u, v) => { const k = ang(u, v, 10); return Math.floor((Math.atan2(v, u) / TAU + 1) * 10) % 5 < 2 ? [199, 91, 38] : k < 0.1 ? -0.3 : 0; } });
  }, { base: 14, lift: 9, steps: 24, swing: [0.3, 0.05] });

  // ---- Undercroft: blast doors in the rock, vents, coolant pumps ----
  const ucLeaf = s => r => {
    r.box(0, 0, 23.6, 7, 32, { top: MAT.steel, wall: MAT.steel, tone: (u, v) => (Math.abs(u) > 10 ? 0.1 : -0.1), face: (u, z) => (z < 6 ? (((u + z + 90) % 8) < 4 ? AMB : BLK) : s * u < -9.8 ? RED_TIN : ((z + 3) % 8) < 1.4 ? 0.24 : ((u + 60) % 8) < 1 ? -0.3 : Noise.at(u * 5 + s * 9, z * 0.8) > 0.7 ? -0.2 : -0.04) });
    r.box(s * 5, 0, 3, 8, 34, { top: MAT.dark });
  };
  SPR.ucLeafL = M(28, 24, ucLeaf(-1), { lift: 8, room: 60, water: true, fixed: true }); SPR.ucLeafR = M(28, 24, ucLeaf(1), { lift: 8, room: 60, water: true, fixed: true });
  SPR.ucVent = M(36, 36, r => {
    r.cyl(0, 0, 17, 5, { ...CON, tone: blotch(0.3) }); r.ring(0, 0, 14.6, 11.6, 13, { top: MAT.steel, wall: MAT.concrete, tone: spokes(12, 0.08, -0.3) });
    r.cyl(0, 0, 11.6, 11, { top: MAT.tar, tone: (u, v) => (((u + 60) % 4) < 1.6 || Math.abs(v) < 1 ? 0.62 : -0.2) }); r.box(0, 16, 14, 2.4, 7, { top: RED }); r.box(13, 8, 5, 7, 9, { top: MAT.steel });
  }, { room: 74, lift: 5, fixed: true });
  SPR.ucPump = M(48, 40, r => {
    r.box(0, 1, 46, 38, 2, { ...CON, tone: (u, v) => (Math.max(Math.abs(u) - 20, Math.abs(v) - 16) > 0 ? stripes(6)(u, v) : -0.1) });
    slab(r, 0, 0, 38, 30, 15, 6, 6, { top: MAT.slateRep, wall: MAT.dark, tone: (u, v) => rivets(6, 6)(u, v) + (Math.abs(v - 11) < 1 ? -0.3 : 0) }); r.ring(0, -2, 14, 11.4, 18, { top: MAT.steel, wall: MAT.dark, tone: spokes(12, 0.12, -0.3) }); r.cyl(0, -2, 11.4, 9, { top: MAT.tar, wall: MAT.dark });
    both2(s => { r.box(s * 19, 5, 9, 8, 13, { top: MAT.slateRep, wall: MAT.dark }); r.cyl(s * 21, 5, 4.4, 15, { top: MAT.steel }); r.cyl(s * 15, -14, 3, 21, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 1.4 ? -0.6 : 0) }); }); r.box(0, 16, 26, 3, 12, { top: RED }); r.box(0, 12, 14, 5, 17, { top: MAT.steel, wall: MAT.dark });
  }, { room: 92, lift: 5, fixed: true });
  SPR.ucFly = M(24, 24, r => {
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 10 || (q > 3 && ang(x, y, 5) > 0.55) ? -1 : 16 - ang(x, y, 5) * 6 + (q < 3 ? 2 : 0); }, 11, 0, 0, 0, { top: MAT.white, wall: MAT.dark, open: true, round: 10, tone: (u, v) => (Math.hypot(u, v) < 3 ? AMB : 0) });
  }, { base: 6, lift: 5, steps: 20 });
  // Argus: a dome of armor plates sunk in its ring; the head turns on the race, round the iris
  const argus = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0;
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 58 ? -1 : q < 21.5 ? 7 : q < 37.6 ? 24 : 8 + 19 * Math.sqrt(Math.max(0, 1 - ((q - 37.6) / 21) ** 2)); }, 60, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, round: 58, tone: (u, v) => {
      const q = Math.hypot(u, v); if (q < 21.5) return -0.5; if (q < 37.6) return (ang(u, v, 24) < 0.3 ? 0.06 : -0.34) - (Math.abs(q - 29) < 1 ? 0.3 : 0);
      if (q < 40.4) return ang(u, v, 32) < 0.5 ? AMB : BLK;
      return spokes(16, 0.03, -0.4)(u, v) + (Math.abs(q - 48) < 0.7 ? -0.4 : 0) + (Math.abs(q - 53) < 0.7 && ang(u, v, 48) < 0.4 ? 0.3 : 0) + blotch(0.24)(u, v); }, face: (u, z) => (z > 5 && z < 7 ? -0.4 : 0) });
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, x = Math.cos(a) * 49, y = Math.sin(a) * 49; r.box(x, y, 11, 20, 27, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.abs(u) < 3.6 && Math.abs(v) < 8 ? (((v + 60) % 4) < 1.8 ? 0.1 : -0.8) : 0) }, a); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, x = Math.cos(a) * 56, y = Math.sin(a) * 56; r.box(x, y, 8, 12, 14, { ...CON }, a); }
    r.box(0, 57, 42, 4, 13, { top: RED });
  };
  const AO = { room: 190, lift: 11, fixed: true };
  SPR.argusDome = M(124, 124, argus(false), AO); SPR.argusWreck = M(124, 124, argus(true), AO);
  SPR.argusHead = M(76, 200, r => {
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 34 || q < 21 ? -1 : 14 - Math.max(0, q - 31) * 1.2 - Math.max(0, 23 - q); }, 35, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, round: 34, tone: (u, v) => { const q = Math.hypot(u, v); return Math.abs(q - 27.5) < 0.7 ? -0.4 : spokes(12, 0.03, -0.3)(u, v) + (Math.abs(q - 30) < 1 && ang(u, v, 24) < 0.3 ? 0.3 : 0) + blotch(0.2)(u, v); } });
    // the counterweight and its cooling fins, the mantlet, coolant lines, then the gun
    r.box(0, 34, 38, 13, 19, { top: HVY, wall: MAT.dark, tone: (u, v) => (v < 3 && ((u + 90) % 4) < 1.6 ? -0.44 : 0) }); r.box(0, 39, 36, 2.6, 19.6, { top: RED });
    poly(r, [[-13, -52], [13, -52], [20, -34], [21, -22], [-21, -22], [-20, -34]], 0, 0, 23, { top: HVY, wall: MAT.steel, tone: (u, v) => (Math.abs(((v + 90) % 10) - 5) < 0.6 ? -0.3 : rivets(6, 10)(u, v)) }, 6, 6);
    both2(s => { r.box(s * 25, -20, 5, 26, 18, { top: MAT.slateRep, wall: MAT.dark, tone: (u, v) => (((v + 90) % 5) < 1.2 ? -0.3 : 0.1) }, s * -0.16); r.box(s * 15, -46, 4.4, 26, 18, { top: MAT.slateRep, wall: MAT.dark, tone: (u, v) => (((v + 90) % 5) < 1.2 ? -0.3 : 0.1) }, s * -0.36); r.cyl(s * 27, -6, 4.4, 20, { top: MAT.steel }); });
    r.add((x, y) => (Math.abs(x) > 7 || y < -88 || y > -44 ? -1 : 14 + Math.sqrt(49 - x * x) * 0.9), 92, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 7, hl: 88, shine: 0.2, tone: (u, v) => (((v + 200) % 4) < 1.1 ? -0.3 : 0.05) }, { box: [-8, -89, 8, -43] });
    for (const y of [-56, -68, -80]) { r.box(0, y, 21, 5, 22, { top: HVY, wall: MAT.dark }); both2(s => r.box(s * 10, y, 3, 6, 24, { top: YEL })); }
    r.cyl(0, -88, 7, 20, { top: MAT.dark, tone: (u, v) => { const q = Math.hypot(u, v); return q < 2.4 ? [255, 226, 160] : q < 4.6 ? [230, 130, 52] : 0; } });
  }, { base: 6, lift: 6, room: 210, steps: 128, swing: [Math.PI, 0.6], ss: 3 });

  // ---- Vossberg: Sand's staff car, and the Citadel ----
  SPR.vfCar = M(24, 40, r => {
    both2(s => { for (const y of [-9.6, 10]) r.box(s * 7.6, y, 3, 6, 5, { top: MAT.tar }); });
    r.add((x, y) => { const w = 7.6 - Math.max(0, Math.abs(y) - 11) * 0.34; return Math.abs(x) > w || Math.abs(y) > 16.4 ? -1 : 8 - Math.max(0, Math.abs(y) - 13) * 0.8; }, 19, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 7.6, hl: 16.4, shine: 0.3, tone: (u, v) => (Math.abs(u) < 0.6 && v < -6 ? 0.24 : v < -14.4 && Math.abs(Math.abs(u) - 4) < 1.4 ? [239, 216, 150] : 0) });
    r.add((x, y) => (Math.abs(x) > 6.2 || y < -6 || y > 9 ? -1 : 13 - Math.max(0, -y - 2) * 1.1 - Math.max(0, y - 6) * 1.2), 11, 0, 0, 0, { top: MAT.steel, wall: MAT.glass, hw: 6.2, hl: 9, tone: (u, v) => (v < -2.2 || v > 6.4 ? GLS : 0.08) });
  });
  const keep = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0;
    r.box(0, 0, 124, 108, 40, { ...CON, tone: (u, v) => blotch(0.34)(u, v) + (((u + 900) % 20.6) < 1 || ((v + 900) % 18) < 1 ? -0.12 : 0), face: (u, z, s) => (s === 2 && Math.abs(u) < 11 && z < 20 ? (Math.abs(u) < 0.9 ? -0.8 : z < 4 ? (((u + z + 90) % 7) < 3.5 ? AMB : BLK) : -0.5) : z > 27 && z < 31.4 && Math.abs(((u + 900) % 20.6) - 10.3) < 5 ? -0.7 : z > 13 && z < 17 && Math.abs(((u + 900) % 20.6) - 10.3) < 3 ? -0.6 : seams(20.6, 9)(u, z)) });
    for (const x of [-58, 58]) for (const y of [-50, 50]) { poly(r, OCT(14, 9), x, y, 45, { ...CON, tone: blotch(0.3), face: (u, z) => (z > 36 && z < 40 && ((u + 90) % 9) < 5 ? -0.66 : seams(9, 9)(u, z)) }, 2, 2); r.cyl(x, y, 7, 45.4, { top: MAT.dark }); }
    parapet(r, 125, 109, 45, 4, 13, { face: (u, z, s) => (s === 2 && Math.abs(u) < 13 && z < 22 ? (Math.abs(u) > 11 || z > 20 ? 0.2 : Math.abs(u) < 0.9 ? -0.8 : z < 4 ? (((u + z + 90) % 7) < 3.5 ? AMB : BLK) : -0.5) : z > 28 && z < 33 && Math.abs(((u + 900) % 20.6) - 10.3) < 5 ? -0.7 : z > 13 && z < 18 && Math.abs(((u + 900) % 20.6) - 10.3) < 3 ? -0.6 : seams(20.6, 9)(u, z)) });
    // four sunken gun pits under sliding shutters, the fire control between them
    for (const x of [-30, 30]) for (const y of [-24, 24]) { r.box(x, y, 27, 27, 43, { ...CON, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 11 ? stripes(6)(u, v) : 0) }); r.box(x, y, 21, 21, 43.6, { top: MAT.steel, tone: (u, v) => (Math.abs(u) < 0.8 ? -0.7 : ((v + 90) % 4.4) < 1 ? -0.26 : 0) }); }
    r.box(0, 0, 25, 34, 52, { ...CON, tone: (u, v) => (Math.max(Math.abs(u) - 1, Math.abs(v) - 5) > 9 ? 0.1 : -0.14), face: (u, z) => (z > 45 && z < 49 ? -0.7 : 0) }); r.cyl(0, -3, 9, 57, { top: HVY, wall: MAT.steel }); r.box(0, -3, 26, 3.4, 59, { top: MAT.steel }); r.box(9, 12, 2, 2, 82, { top: MAT.steel }); r.box(-9, 12, 2, 2, 74, { top: MAT.steel }); r.box(9, 12, 13, 1.6, 70, { top: MAT.steel });
    both2(s => { r.box(s * 48, 0, 13, 26, 44, { top: MAT.steel, tone: (u, v) => (((v + 90) % 4) < 1.8 ? -0.5 : 0) }); r.box(s * 14, 40, 12, 11, 47, { top: MAT.concrete, wall: MAT.concrete }); }); r.box(0, 51, 70, 3.4, 46, { top: RED });
  };
  const KO = { room: 250, roomW: 240, roomH: 230, lift: 17, fixed: true };
  SPR.vfKeep = M(136, 120, keep(false), KO); SPR.vfKeepWreck = M(136, 120, keep(true), KO);
  SPR.vfPit = M(26, 32, r => {                 // a gun pit with its shutters back, four barrels up
    r.box(0, 0, 22, 22, 6, { top: MAT.tar, tone: speck(0.2) }); r.cyl(0, 0, 9, 8, { top: MAT.steel, wall: MAT.dark, tone: spokes(8, 0.1, -0.4) }); r.box(0, -3, 14, 7, 13, { top: HVY, wall: MAT.dark });
    for (const x of [-5.4, -1.8, 1.8, 5.4]) { r.box(x, 7, 2, 14, 14, { top: MAT.white, wall: MAT.dark }); r.box(x, 13.4, 2.6, 2.4, 14.6, { top: MAT.dark }); } r.box(0, 0, 15, 2, 16, { top: RED });
  }, { base: 4, lift: 4, fixed: true });
  SPR.vfTower = M(60, 60, r => {
    r.box(0, 0, 52, 52, 28, { ...CON, tone: blotch(0.3), face: (u, z) => (z > 18 && z < 22 && Math.abs(((u + 91) % 13) - 6.5) < 3 ? -0.66 : Math.abs(u) < 4 && z < 9 ? -0.7 : seams(13, 8)(u, z)) }); parapet(r, 54, 54, 32, 3.4, 10, { face: (u, z) => (z > 18 && z < 23 && Math.abs(((u + 91) % 13) - 6.5) < 3 ? -0.66 : Math.abs(u) < 4 && z < 9 ? -0.7 : seams(13, 8)(u, z)) });
    r.cyl(0, 0, 18, 30, { top: MAT.steel, wall: MAT.concrete, tone: spokes(16, 0.12, -0.3) }); r.cyl(0, 0, 14.6, 30.3, { top: MAT.dark }); for (const x of [-20, 20]) for (const y of [-20, 20]) r.box(x, y, 7, 7, 34, { top: x * y > 0 ? MAT.timber : MAT.steel, tone: speck(0.2) }); r.box(0, 24.6, 38, 3, 32.6, { top: RED });
  }, { room: 124, lift: 11, fixed: true });
  SPR.vfTowerGun = M(30, 70, r => {
    both2(s => { barrel(r, s * 4.4, -8, -32, 4, 19, { brake: 5 }); r.box(s * 4.4, -13, 6, 8, 19.6, { top: MAT.steel }); });
    poly(r, [[-9, -12], [9, -12], [13, -2], [11, 12], [-11, 12], [-13, -2]], 0, 0, 24, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 6 && v < 8.6 ? RED_TIN : rivets(5.5, 5.5)(u, v)) }, 4, 4); r.box(-5, 0, 6, 6, 26, { top: MAT.steel }); r.cyl(5, 1, 3, 26, { top: HVY });
  }, { base: 9, lift: 4 });
  SPR.vfRadarBase = M(40, 40, r => {
    r.cyl(0, 0, 19, 4, { ...CON, tone: blotch(0.3) }); r.ring(0, 0, 19, 16.4, 7, CON); poly(r, OCT(11, 6), 0, 0, 16, { ...CON, face: (u, z) => (z > 9 && z < 12.4 && Math.abs(u) < 4 ? -0.6 : 0) }, 2, 2); r.cyl(0, 0, 6, 18, { top: MAT.steel, wall: MAT.dark }); r.box(-12, 9, 7, 6, 11, { top: MAT.steel }); r.box(0, 17.4, 18, 2.6, 8, { top: RED });
  }, { room: 84, lift: 5, fixed: true });
}
