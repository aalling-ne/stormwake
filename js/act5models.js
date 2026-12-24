'use strict';
// ---------------------------------------------------------------------------
// Act V's ground units and ground bosses as models (see models.js): the
// Seawall's guns and the landing craft, the ring railway, the river's sappers,
// the flak towers of the Lichtgurtel and the Crown on its star fort.
// ---------------------------------------------------------------------------

function buildAct5Models() {
  const { M, OLV, HVY, REPB, YEL, RED, AMB, BLK, GLS, both2, stripes, rivets, slab, poly, pit, barrel, OCT, under, seams, camo, burnt } = modelParts();
  const CON = { top: MAT.concrete, wall: MAT.concrete }, EMB = [[104, 40, 24], [230, 130, 52]], COP = [[122, 76, 46], [214, 146, 88]];
  const ang = (u, v, n) => (Math.atan2(v, u) / TAU * n + n) % 1;
  const spokes = (n, w = 0.05, k = -0.18) => (u, v) => (Math.abs(ang(u, v, n) - 0.5) > 0.5 - w ? k : 0);
  const pipe = (r, x0, y0, z0, x1, y1, z1, w, mat = { top: MAT.steel }) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    r.add((u, v) => (Math.abs(u) > L / 2 || Math.abs(v) > w / 2 ? -1 : z0 + (z1 - z0) * (u / L + 0.5) + Math.sqrt(Math.max(0, w * w / 4 - v * v))), L / 2 + w, (x0 + x1) / 2, (y0 + y1) / 2, a, { hw: L / 2, hl: w / 2, open: true, ...mat });
  };
  // a wall round a square roof, w by l outside, t thick
  const parapet = (r, w, l, z, t, mat) => r.add((x, y) => { const q = Math.max(Math.abs(x) - w / 2, Math.abs(y) - l / 2); return q > 0 || q < -t ? -1 : z; }, Math.hypot(w, l) / 2, 0, 0, 0, { ...CON, hw: w / 2, hl: l / 2, ...mat });
  const slabs = p => (u, v) => (((u + 900) % p) < 1 || ((v + 900) % p) < 1 ? -0.18 : 0) + (Noise.at(u * 0.9 + 7, v * 0.9 + 30) - 0.5) * 0.4;

  // ---- Seawall ----
  // a square-bowed craft: ramp up, vehicles' well open, the wheelhouse aft
  SPR.rLanding = M(26, 48, r => {
    r.add((x, y) => (Math.abs(x) > 9.6 - Math.max(0, y - 18) * 0.6 || Math.abs(y) > 22 ? -1 : 8), 25, 0, 0, 0, { top: REPB, wall: MAT.slateRep, hw: 9.6, hl: 22, tone: (u, v) => (Math.abs(u) > 7.4 ? 0.14 : 0) });
    r.box(0, -4, 13.4, 28, 8.3, { top: MAT.dark, tone: (u, v) => (((v + 90) % 4) < 1.2 ? 0.36 : 0) });
    both2(s => { r.box(s * 8.2, -3, 2.6, 34, 11, { top: REPB }); r.box(s * 8.4, 8, 3.2, 4, 12, { top: YEL }); });
    r.box(0, -21, 17, 2.4, 14, { top: MAT.steel, wall: REPB, tone: ribs(4, 0.2) });
    r.vault(-2.6, -7, 4.6, 9, 8, 12, { top: MAT.canvas }); r.vault(3, -5, 4.6, 9, 8, 12, { top: MAT.canvas });
    r.box(0, 13.6, 11, 9, 17, { top: MAT.white, wall: REPB, face: (u, z) => (z > 11.6 && z < 15.4 ? [58, 84, 92] : 0) }); r.box(0, 14.6, 5, 4, 19, { top: REPB }); r.box(0, 17, 1.4, 1.4, 28, { top: MAT.steel });
  }, { water: true, room: 74, lift: 4 });
  SPR.swGunPit = M(42, 42, r => {
    r.ring(0, 0, 20, 14.4, 7, { ...CON, tone: (u, v) => (ang(u, v, 14) < 0.06 ? -0.3 : 0) + blotch(0.3)(u, v), face: seams(8, 5) });
    r.cyl(0, 0, 14.4, 2.4, { top: MAT.dark, tone: spokes(16, 0.1, 0.36) }); r.cyl(0, 0, 9.6, 4, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 8 ? (ang(u, v, 12) < 0.5 ? AMB : BLK) : 0) });
    for (let k = 0; k < 5; k++) { const a = Math.PI * (0.16 + k * 0.17); r.box(Math.cos(a) * 17, Math.sin(a) * 17, 5, 5, 9.4, { ...CON }, a); } r.box(0, 18.6, 13, 2.2, 9.8, { top: RED });
  }, { room: 74, lift: 3, fixed: true });
  SPR.swGunBarrel = M(18, 58, r => {
    barrel(r, 0, -6, -27, 3.4, 16, { brake: 4.4 }); r.box(0, -8, 6, 9, 16.6, { top: HVY, wall: MAT.dark });
    poly(r, [[-5.4, -8], [5.4, -8], [8, -1], [7, 9], [-7, 9], [-8, -1]], 0, 0, 20, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 4.4 && v < 6.6 ? RED_TIN : rivets(5, 5)(u, v)) }, 3, 3); r.box(-3, 0, 4, 4, 22, { top: MAT.steel, tone: (u, v) => (v < -0.6 ? GLS : 0) });
  }, { base: 5, lift: 5 });
  SPR.swCase = M(50, 38, r => {
    // a casemate set in the wall, its embrasure facing the sea
    poly(r, [[-19, -10], [-13, -16], [15, -16], [21, -10], [21, 11], [15, 17], [-13, 17], [-19, 11]], 0, 0, 14, { ...CON, tone: (u, v) => (Math.abs(u) < 14 && Math.abs(v) < 11 ? slabs(9)(u, v) - 0.1 : blotch(0.3)(u, v)), face: seams(9, 6) }, 3, 3);
    r.box(-17, 0, 9, 13, 14.6, { ...CON, tone: (u) => (u < -1 ? -0.55 : 0.2) }); r.box(-21, 0, 6, 9, 7, { top: MAT.dark, wall: MAT.dark });
    r.add((x, y) => (Math.abs(x) > 7 || Math.abs(y) > 1.8 ? -1 : 9 + Math.sqrt(3.24 - y * y)), 8, -23, 0, 0, { top: MAT.steel, hw: 7, hl: 1.8 }); r.box(-28, 0, 3, 5, 11, { top: MAT.dark });
    r.box(6, 0, 12, 11, 18, { ...CON, face: (u, z) => (z > 12 && z < 15.4 ? -0.66 : 0) }); r.cyl(12, 9, 2, 19, { top: MAT.steel }); r.box(6, 14, 22, 2.2, 14.6, { top: RED });
  }, { room: 88, lift: 5, fixed: true });
  SPR.swTurretBase = M(76, 76, r => {
    r.cyl(0, 0, 37, 6, { ...CON, tone: (u, v) => (ang(u, v, 18) < 0.05 ? -0.28 : 0) + blotch(0.34)(u, v), face: seams(11, 5) });
    r.ring(0, 0, 33, 28.6, 11, { ...CON, tone: blotch(0.24), face: seams(10, 5) }); r.cyl(0, 0, 28.6, 5, { top: MAT.steel, wall: MAT.dark, tone: spokes(24, 0.08, -0.36) });
    r.cyl(0, 0, 24.6, 9, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => { const q = Math.hypot(u, v); return q > 21.6 ? (ang(u, v, 24) < 0.5 ? AMB : BLK) : q > 19.6 ? -0.4 : spokes(12, 0.05, -0.2)(u, v); } });
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) * TAU / 12; r.box(Math.cos(a) * 34.6, Math.sin(a) * 34.6, 3.4, 4, 8.6, { top: MAT.steel }, a); } r.box(0, 35, 26, 2.4, 12, { top: RED });
  }, { room: 116, lift: 4, fixed: true });
  SPR.swTurretGuns = M(44, 96, r => {
    both2(s => { barrel(r, s * 7, -10, -45, 5, 23, { brake: 6 }); r.box(s * 7, -17, 8.4, 11, 24, { top: MAT.steel, wall: MAT.dark }); });
    poly(r, [[-15, -17], [15, -17], [21, -4], [19, 13], [13, 21], [-13, 21], [-19, 13], [-21, -4]], 0, 0, 30, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 12 && v < 15.4 ? RED_TIN : rivets(7, 6)(u, v) + blotch(0.26)(u, v)), face: seams(8, 9) }, 5, 5);
    r.box(0, 8, 37, 5, 32, { top: MAT.steel, wall: MAT.dark }); both2(s => r.box(s * 19, 8, 5, 6, 34, { top: MAT.dark, tone: () => GLS })); r.cyl(-7, -2, 4, 33, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 2 ? -0.5 : 0) }); r.box(8, -3, 6, 6, 32, { top: MAT.steel });
  }, { base: 9, lift: 8, steps: 96 });
  SPR.swMine = M(14, 14, r => {
    r.add((x, y) => { const q = (x * x + y * y) / 23; return q > 1 ? -1 : 2 + 5 * Math.sqrt(1 - q); }, 5, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, round: 4.8, shine: 0.4, tone: (u, v) => (Math.abs(v) < 0.8 ? -0.4 : 0) });
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + 0.3; r.cyl(Math.cos(a) * 5, Math.sin(a) * 5, 1, 5, { top: RED }); } r.cyl(0, 0, 1.2, 9, { top: RED });
  }, { water: true, room: 24, lift: 2 });

  // ---- Ringrail ----
  SPR.rrCart = M(24, 40, r => {
    r.box(0, 0, 15, 36, 4, { top: MAT.dark }); both2(s => { for (const y of [-12, -5, 6, 13]) r.box(s * 8.6, y, 3, 4.6, 5.4, { top: MAT.dark }); });
    slab(r, 0, 0, 20, 35, 12, 4, 4, { top: OLV, wall: MAT.dark, tone: (u, v) => (v > 12 && v < 14.6 ? RED_TIN : rivets(5, 5)(u, v) + (Math.abs(v + 7) < 0.6 ? -0.3 : 0)), face: (u, z) => (z > 6 && z < 9 && Math.abs(((u + 91) % 9) - 4.5) < 1.6 ? -0.7 : 0) });
    r.box(0, -14, 11, 5, 14, { top: OLV, tone: (u, v) => (v < -1 ? GLS : 0) }); both2(s => r.box(s * 4, 10, 4.4, 6, 13.4, { top: MAT.steel, tone: (u, v) => (((v + 90) % 2.4) < 1 ? -0.5 : 0) })); r.box(0, -18.6, 14, 2, 7, { top: MAT.steel });
  }, { lift: 4 });
  SPR.rrCartGun = M(16, 26, r => {
    both2(s => barrel(r, s * 2.6, -3, -13, 2, 17.6, { brake: 2.4 })); r.cyl(0, 1.6, 6.4, 18, { top: OLV, wall: MAT.dark, tone: speck(0.14) }); r.box(0, 1, 4, 6, 20, { top: MAT.steel }); r.box(0, 6.6, 7, 3, 17, { top: MAT.timber });
  }, { base: 11, lift: 6 });
  SPR.rrTower = M(52, 44, r => {
    // a brick signal tower: a glazed floor over the tracks, a slate roof, signals along the south side
    r.box(0, 0, 40, 28, 20, { top: MAT.stone, wall: MAT.brick, face: (u, z, s) => (s === 2 && Math.abs(u + 12) < 3 && z < 10 ? -0.7 : z > 5 && z < 12 && Math.abs(((u + 95) % 10) - 5) < 2 ? [66, 88, 90] : 0) });
    r.box(0, 0, 47, 35, 33, { top: MAT.steel, wall: MAT.timber, face: (u, z) => (z > 22.6 && z < 30.6 ? (((u + 90) % 6) < 1 ? 0.3 : [168, 196, 186]) : z <= 21 ? -0.6 : 0.1) });
    r.gable(0, -2, 33, 50, 34, 44, { top: MAT.slate, wall: MAT.timber, tone: courses(3) }, Math.PI / 2, 9); r.box(-14, -2, 5, 5, 50, { top: MAT.dark, wall: MAT.brick }); r.box(14, 0, 1.6, 1.6, 62, { top: MAT.steel });
    r.box(0, 20.6, 52, 2.4, 14, { top: MAT.steel, open: true }); both2(s => r.box(s * 24, 20.6, 2.4, 2.4, 14, { top: MAT.steel }));
    [-17, -6, 6, 17].forEach((x, i) => { r.box(x, 20.6, 4.4, 3, 22, { top: MAT.dark, wall: MAT.dark, face: (u, z) => (Math.hypot(u, (z - 18.4) * 0.6) < 1.5 ? (i % 2 ? [150, 210, 96] : [226, 66, 44]) : 0) }); }); r.box(0, 17.6, 30, 1.4, 21, { top: RED });
  }, { room: 116, lift: 11, fixed: true });
  SPR.rrSpan = M(30, 116, r => {
    // the viaduct's middle span: a plate girder deck, its side trusses standing over the track
    r.box(0, 0, 24, 114, 10, { top: MAT.dark, wall: MAT.dark, tone: (x, y) => (Math.abs(Math.abs(x) - 4) < 0.9 ? [170, 164, 150] : Math.abs(x) < 7.6 && ((y + 400) % 6) < 2.8 ? [88, 67, 48] : Math.abs(x) > 8.6 ? ((y + 400) % 5 < 1 ? -0.2 : 0.28) : 0) });
    both2(s => r.add((x, y) => (Math.abs(x) > 1.6 || Math.abs(y) > 56 ? -1 : 14 + 12 * Math.sqrt(Math.max(0, 1 - (y / 57) ** 2))), 57, s * 12, 0, 0, { top: MAT.steel, wall: MAT.rusty, hw: 1.6, hl: 56, tone: (u, v) => (((v + 400) % 5) < 1.2 ? 0.3 : 0), face: (u, z) => (((u + z * 0.9 + 400) % 14) < 2 || ((u - z * 0.9 + 400) % 14) < 2 || z > 22 ? 0.3 : -0.46) }));
    for (let y = -42; y <= 42; y += 14) r.box(0, y, 24, 2, 25, { top: MAT.steel, wall: MAT.rusty, open: true }); both2(s => r.box(0, s * 55, 27, 5, 13, { top: RED }));
  }, { room: 170, roomW: 60, roomH: 150, lift: 7, fixed: true });
  SPR.rrRocketRack = M(24, 30, r => {
    r.cyl(0, 0, 8, 15, { top: MAT.dark }); slab(r, 0, 0, 20, 22, 24, 2.4, 2.4, { top: OLV, wall: MAT.dark, tone: (u, v) => (v > 5 && v < 7 ? AMB : ((u + 90) % 6.6) < 1 ? -0.34 : rivets(6.6, 5)(u, v)) });
    for (const x of [-6.4, 0, 6.4]) for (const y of [-7.6, -2.4]) r.cyl(x, y, 2.3, 24.6, { top: MAT.dark, tone: (u, v) => (Math.hypot(u, v) < 1.2 ? [214, 104, 44] : -0.4) }); r.box(0, -11, 18, 2, 21, { top: MAT.steel });
  }, { base: 12, lift: 7 });
  SPR.rrLanceCar = M(32, 92, r => {
    under(r, 86);
    slab(r, 0, 0, 27, 86, 14, 5, 5, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.abs(Math.abs(v) - 29) < 1.6 ? RED_TIN : ((v + 900) % 14.3) < 1 ? -0.34 : rivets(7, 7)(u, v)), face: (u, z) => (z > 6 && z < 9 && Math.abs(((u + 96) % 12) - 6) < 2.4 ? -0.66 : 0) });
    both2(s => { for (let k = 0; k < 3; k++) r.box(0, s * (19 + k * 7.6), 15, 4.4, 17, { top: COP, wall: MAT.dark, tone: (u) => (((u + 90) % 3) < 1 ? -0.4 : 0) }); r.box(0, s * 40, 13, 5, 18, { top: MAT.steel, wall: HVY }); });
    r.cyl(0, 0, 13, 16.6, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 10.6 ? (ang(u, v, 14) < 0.5 ? AMB : BLK) : spokes(10, 0.08, -0.34)(u, v)) });
  }, { room: 116, roomW: 52, roomH: 116, lift: 5, steps: 96 });
  SPR.rrLanceHead = M(20, 40, r => {
    r.add((x, y) => (Math.abs(x) > 2.6 || y > -4 || y < -18 ? -1 : 20 + Math.sqrt(Math.max(0, 6.76 - x * x))), 18, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 2.6, hl: 18, tone: (u, v) => (((v + 90) % 3.4) < 1.2 ? [184, 121, 74] : 0) });
    r.cyl(0, -18.4, 2.8, 23, { top: [[214, 70, 44], [255, 160, 120]] }); r.cyl(0, 2, 7.6, 24, { top: HVY, wall: MAT.dark, tone: rivets(4, 4) });
    r.add((x, y) => { const q = (x * x + y * y) / 16; return q > 1 ? -1 : 24 + 3.6 * Math.sqrt(1 - q); }, 4.4, 0, 2, 0, { top: MAT.dark, round: 4, shine: 0.4, tone: (u, v) => (Math.hypot(u, v) < 2.4 ? [255, 122, 84] : [150, 48, 34]) }); r.box(0, 9.6, 8, 3, 23, { top: MAT.steel });
  }, { base: 14, lift: 8, steps: 96 });

  // ---- Scorched Earth ----
  // pioneers: three men, a cable drum, a crate of charges
  const man = (r, x, y, a, c = MAT.oliveHi) => { r.box(x, y, 5.4, 4, 7, { top: c, wall: MAT.dark }, a); r.box(x + Math.sin(a) * 2.6, y - Math.cos(a) * 2.6, 1.6, 4.4, 6, { top: MAT.timber }, a); r.add((u, v) => { const q = (u * u + v * v) / 4.4; return q > 1 ? -1 : 8 + 2.4 * Math.sqrt(1 - q); }, 2.4, x, y - 0.4, 0, { top: MAT.steel, wall: MAT.dark, round: 2.2 }); };
  SPR.seSapper = M(26, 22, r => {
    r.box(1, -5.6, 9, 6.4, 5, { top: MAT.timber, tone: (u, v) => (Math.abs(u) < 0.8 || Math.abs(v) < 0.6 ? -0.4 : 0) }); r.box(-0.6, -5.6, 2.6, 2.6, 6.6, { top: RED });
    r.add((x, y) => (Math.abs(x) > 3.4 || Math.abs(y) > 4.4 ? -1 : Math.abs(x) > 2.2 ? 1.4 + Math.sqrt(Math.max(0, 19.4 - y * y)) * 1.4 : 1 + Math.sqrt(Math.max(0, 9 - y * y)) * 1.4), 6, 6, 4.4, 0.3, { top: MAT.timber, wall: MAT.timber, hw: 3.4, hl: 4.4, tone: (u) => (Math.abs(u) < 2.2 ? [46, 44, 40] : 0) });
    man(r, -8.4, -1.6, 0.9); man(r, -3, 6.4, 0.2); man(r, 10, -4, -0.8); pipe(r, -3, 4, 1, 5, 4, 2, 1, { top: MAT.dark });
  }, { lift: 2 });
  SPR.seCharge = M(16, 14, r => {
    r.box(0, 0, 12, 10, 6, { top: MAT.timber, tone: (u, v) => (Math.abs(v - 1) < 1.1 ? [46, 34, 24] : Math.abs(u) > 4.6 ? 0.2 : 0) }); r.box(-3, -1.4, 3, 6, 7.6, { top: RED }); r.box(0.6, -1.4, 3, 6, 7.6, { top: RED }); r.cyl(4, -2.6, 1.5, 10, { top: [[255, 90, 60], [255, 210, 180]] });
  }, { lift: 2 });
  SPR.seTorch = M(24, 42, r => {
    // a half-track: tracks aft, wheels ahead, the fuel tank lying across its back
    both2(s => { r.box(s * 8.6, 8, 5, 22, 6, { top: MAT.dark, wall: MAT.dark, tone: (u, v) => (((v + 90) % 3.4) < 1.4 ? 0.42 : -0.1) }); r.box(s * 8, -14.4, 3.4, 7, 6, { top: MAT.tar }); });
    r.add((x, y) => { const w = 6.4 + clamp((y + 18) * 0.25, 0, 2.6); return Math.abs(x) > w || Math.abs(y) > 19 ? -1 : 10 - Math.max(0, -y - 8) * 0.34; }, 21, 0, 0, 0, { top: MAT.sandy, wall: MAT.dark, hw: 9, hl: 19, tone: (u, v) => (v < -11 && Math.abs(u) < 4 ? (((v + 90) % 2.6) < 1.1 ? -0.5 : -0.1) : rivets(5, 5)(u, v)) });
    r.box(0, -5, 15, 5, 14, { top: MAT.sandy, wall: MAT.dark, tone: (u, v) => (v < -1 ? GLS : 0) });
    for (const y of [6.4, 13]) r.add((x, q) => (Math.abs(x) > 7 || Math.abs(q) > 3 ? -1 : 11 + Math.sqrt(Math.max(0, 9 - q * q)) * 1.3), 8, 0, y, 0, { top: MAT.rusty, wall: MAT.dark, hw: 7, hl: 3, tone: (u) => (Math.abs(Math.abs(u) - 4) < 0.8 ? [214, 134, 52] : 0) });
    r.box(0, 18.6, 10, 2.4, 11, { top: RED });
  }, { lift: 4 });
  SPR.seTorchGun = M(12, 16, r => {
    r.box(0, -5.4, 2, 7, 18, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, -8.6, 1.6, 18.6, { top: EMB }); r.cyl(0, 1, 4.2, 18, { top: MAT.sandy, wall: MAT.dark }); r.box(0, 1, 3, 3.4, 20, { top: MAT.steel });
  }, { base: 11, lift: 6 });

  // ---- Last Light ----
  // The G-tower: a concrete block five storeys high, a gun in a round bay at each
  // corner, tubs down the flanks, lamp balconies on the south side
  const slits = (p, z0, z1, w) => (u, z) => (z > z0 && z < z1 && Math.abs(((u + 900) % p) - p / 2) < w ? -0.7 : 0);
  const RF = 58, face1 = (u, z, s) => slits(22, 40, 46, 3.6)(u, z) || slits(22, 22, 28, 2.4)(u, z) || (s === 2 && Math.abs(u) < 9 && z < 15 ? (Math.abs(u) < 0.8 ? -0.8 : -0.5) : seams(22, 11)(u, z) - (1 - z / RF) * 0.12);
  SPR.llGTower = M(184, 184, r => {
    r.box(0, 0, 172, 172, RF, { ...CON, tone: (u, v) => slabs(19)(u, v) - (Math.max(Math.abs(u), Math.abs(v)) > 78 ? 0 : 0.06), face: face1 });
    parapet(r, 176, 176, RF + 5, 6, { face: face1, tone: (u, v) => blotch(0.24)(u, v) });
    for (const x of [-62, 62]) for (const y of [-62, 62]) {
      r.ring(x, y, 25, 20, RF + 7, { ...CON, tone: blotch(0.3), face: seams(9, 6) }); r.cyl(x, y, 20, RF + 0.6, { top: MAT.dark, tone: spokes(14, 0.08, 0.34) });
      for (let k = 0; k < 5; k++) { const a = Math.atan2(-y, -x) + (k - 2) * 0.42; r.box(x + Math.cos(a) * 22.6, y + Math.sin(a) * 22.6, 4, 6, RF + 9, { top: k % 2 ? MAT.timber : MAT.steel }, a); }
    }
    both2(s => {
      r.ring(s * 94, 22, 10.6, 7.6, RF + 4, { ...CON, face: seams(8, 6) }); r.cyl(s * 94, 22, 7.6, RF, { top: MAT.dark });
      r.box(s * 46, 88, 27, 22, RF - 1, { ...CON, tone: (u, v) => (Math.max(Math.abs(u) - 2.5, Math.abs(v)) > 8.6 ? 0.18 : -0.24), face: (u, z) => (z < RF - 9 && Math.abs(u) < 9 ? -0.6 : seams(9, 6)(u, z)) });
      r.box(s * 80, -26, 14, 26, RF + 15, { ...CON, tone: slabs(8), face: (u, z) => (z < RF + 11 && z > RF + 3 && Math.abs(u) < 3 ? -0.7 : seams(9, 8)(u, z)) });
      for (const y of [-22, 6, 30]) r.box(s * 40, y, 9, 12, RF + 5, { top: MAT.steel, tone: (u, v) => (((v + 90) % 3) < 1.3 ? -0.55 : 0) });
    });
    // the hatch over the rocket battery: rails and a striped coaming (the leaves are drawn over it)
    r.box(0, 0, 54, 54, RF + 1.4, { top: MAT.steel, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 22 ? stripes(8)(u, v) : [22, 17, 12]) }); both2(s => r.box(0, s * 24, 92, 3, RF + 2.4, { top: MAT.steel }));
    r.box(0, -50, 30, 17, RF + 13, { ...CON, tone: slabs(9), face: slits(10, RF + 5, RF + 10, 3) }); r.box(0, -50, 20, 3, RF + 17, { top: MAT.steel }); r.box(9, -54, 1.6, 1.6, RF + 40, { top: MAT.steel }); r.box(-10, -46, 1.6, 1.6, RF + 34, { top: MAT.steel });
    r.box(0, 84, 58, 4, RF + 6, { top: RED });
  }, { room: 300, roomW: 280, roomH: 290, lift: 24, fixed: true, ss: 3 });
  const ltower = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0, F = (u, z, s) => slits(17, 30, 36, 3)(u, z) || (s === 2 && Math.abs(u) < 7 && z < 13 ? -0.6 : seams(17, 10)(u, z) - (1 - z / 46) * 0.12);
    r.box(0, 0, 100, 100, 46, { ...CON, tone: slabs(16), face: F }); parapet(r, 104, 104, 51, 5, { face: F, tone: blotch(0.24) });
    r.box(-26, 39, 26, 24, 48, { ...CON, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 9 ? 0.18 : -0.24) }); r.ring(30, 34, 11, 8, 51, { ...CON }); r.cyl(30, 34, 8, 46.6, { top: MAT.dark });
    r.box(-30, -30, 22, 24, 60, { ...CON, tone: slabs(9), face: slits(9, 52, 57, 2.6) }); r.box(-34, 4, 12, 14, 50, { top: MAT.steel, tone: (u, v) => (((v + 90) % 3) < 1.3 ? -0.55 : 0) }); r.box(0, 49, 32, 3.6, 52, { top: RED });
    if (wreck) { r0.mound(6, -8, 26, 12, { top: MAT.tar, tone: speck(0.9) }, { seed: 4, rough: 0.6 }); for (const [x, y, q] of [[4, -10, 6], [16, 4, 3.4], [-8, 2, 3]]) r0.cyl(x, y, q, 47 + q, { top: EMB, tone: speck(0.8) }); for (const [x, y, a] of [[12, -20, 0.7], [-14, 14, -0.4], [22, 10, 1.4]]) r0.box(x, y, 3, 30, 53, { top: MAT.rusty }, a); return; }
    r.cyl(10, -14, 17, 50, { ...CON, tone: spokes(12, 0.05, -0.2) }); r.cyl(10, -14, 9, 55, { top: MAT.steel, wall: MAT.dark }); r.box(-20, -40, 1.6, 1.6, 84, { top: MAT.steel });
  };
  SPR.llLTower = M(110, 110, ltower(false), { room: 210, lift: 20, fixed: true }); SPR.llLTowerWreck = M(110, 110, ltower(true), { room: 210, lift: 19, fixed: true });
  SPR.llDish = M(48, 28, r => {
    // a big mesh dish on its cradle, the feed on a tripod out in front
    r.add((x, y) => { const q = Math.hypot(x / 23, (y + 1) / 9); return q > 1 ? -1 : 18 + q * q * 8 - (y + 1) * 0.5; }, 24, 0, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 23, hl: 9, tone: (u, v) => (((u + 90) % 4.6) < 1 || Math.abs(Math.hypot(u / 23, (v + 1) / 9) - 0.55) < 0.06 ? -0.34 : Math.hypot(u / 23, (v + 1) / 9) > 0.92 ? 0.24 : -0.1) });
    r.box(0, 6, 14, 6, 17, { top: MAT.steel, wall: MAT.dark }); r.box(0, -7, 2, 11, 25, { top: MAT.steel }); r.cyl(0, -12.4, 2.2, 27, { top: RED });
  }, { base: 9, lift: 8, steps: 48 });
  const heavyTwin = r => {
    both2(s => { barrel(r, s * 5, -5, -27, 3.6, 17, { brake: 4.6 }); r.box(s * 5, -9, 5.6, 7, 17.6, { top: MAT.steel }); });
    poly(r, [[-8, -9], [8, -9], [12, -2], [11, 11], [6, 15], [-6, 15], [-11, 11], [-12, -2]], 0, 0, 21, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 7 && v < 9.6 ? RED_TIN : rivets(5.5, 5.5)(u, v) + blotch(0.2)(u, v)) }, 4, 4);
    r.box(-5, 0, 5, 6, 23, { top: MAT.steel }); r.cyl(5, 1, 3, 23, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 1.4 ? -0.6 : 0) });
  };
  SPR.llHGun = M(34, 58, heavyTwin, { base: 5, lift: 5, steps: 96 });
  SPR.llHGunWreck = M(34, 58, r0 => {
    const r = burnt(r0); r.box(-6, -13, 4, 17, 13, { top: MAT.dark }, -0.4); r.box(6.4, -7, 4, 10, 15, { top: MAT.dark }, 0.3); poly(r, [[-8, -9], [8, -9], [12, -2], [11, 11], [6, 15], [-6, 15], [-11, 11], [-12, -2]], 0, 0, 16, { top: HVY }, 5, 6);
    r0.cyl(-1, 2, 3.6, 15, { top: EMB, tone: speck(0.8) }); r0.box(9, 9, 7, 4, 16, { top: MAT.rusty }, 0.8);
  }, { base: 4, lift: 4 });
  SPR.llLightGun = M(18, 24, r => {
    both2(s => barrel(r, s * 2.4, -2, -11, 1.8, 13, { brake: 2.2 })); r.cyl(0, 1.6, 6, 9, { top: MAT.steel, wall: MAT.dark }); r.box(0, -1.4, 11, 2, 16, { top: HVY, wall: MAT.steel }); r.box(0, 3, 5, 5, 14, { top: MAT.timber });
  }, { base: 3, lift: 4 });
  SPR.llLamp = M(24, 24, r => {
    r.cyl(0, 0, 10, 6, { top: MAT.steel, wall: MAT.dark, tone: spokes(10, 0.1, -0.3) }); r.cyl(0, 1, 8.4, 14, { top: MAT.steel, wall: HVY, tone: (u, v) => (v > 2 ? ribs(3, 0.3)(u, v) : 0) });
    r.add((x, y) => { const q = Math.hypot(x / 8.4, (y + 4.4) / 4.4); return q > 1 ? -1 : 15; }, 12, 0, 0, 0, { top: [[236, 226, 190], [255, 250, 226]], wall: MAT.steel, tone: (u, v) => (Math.hypot(u / 8.4, (v + 4.4) / 4.4) > 0.84 ? [120, 116, 102] : Math.abs(u % 4) < 0.7 ? -0.1 : 0) }); both2(s => r.box(s * 9.4, 0, 2.4, 9, 13, { top: MAT.dark }));
  }, { base: 2, lift: 5 });
  SPR.llLampWreck = M(24, 24, r0 => {
    const r = burnt(r0); r.cyl(0, 0, 10, 6, { top: MAT.steel }); r.cyl(1, 1, 7.6, 12, { top: MAT.steel }); r0.add((x, y) => (Math.hypot(x / 7, (y + 4) / 4) > 1 ? -1 : 11), 12, 0, 0, 0, { top: [[30, 26, 22], [52, 46, 40]], tone: speck(0.9) }); for (const [x, y] of [[-6, -8], [5, -9], [9, -3]]) r0.box(x, y, 2.6, 1.8, 7, { top: MAT.glass }, x);
  }, { base: 2, lift: 4 });
  SPR.llMaster = M(34, 34, r => {
    // the master lamp: a great blue-white drum on its pad, a small dish that lays it
    r.box(0, 0, 31, 31, 4, { ...CON, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 13.4 ? stripes(6)(u, v) : blotch(0.3)(u, v)) }); r.cyl(0, 2, 11.4, 9, { top: MAT.steel, wall: MAT.dark, tone: spokes(12, 0.1, -0.3) });
    r.cyl(0, 1, 9.4, 20, { top: MAT.steel, wall: HVY }); r.add((x, y) => (Math.hypot(x / 8.2, y / 7) > 1 ? -1 : 21), 9, 0, -1, 0, { top: MAT.white, wall: MAT.steel, tone: (u, v) => { const q = Math.hypot(u, v); return q > 6.6 ? [90, 110, 128] : [178 + q * 4, 210 + q * 2, 240]; } });
    both2(s => r.box(s * 11, 2, 3, 12, 17, { top: MAT.dark })); r.box(-11, 11, 7, 6, 11, { top: MAT.steel }); r.cyl(11.4, -10.6, 1.6, 16, { top: MAT.steel }); r.add((x, y) => { const q = Math.hypot(x / 5.4, y / 3.6); return q > 1 ? -1 : 17 + q * q * 3; }, 6, 11.4, -10.6, 0.6, { top: MAT.white, wall: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 1 ? BLK : 0) }); r.box(2, 14.6, 14, 2, 6, { top: RED });
  }, { room: 76, lift: 6, fixed: true });
  SPR.llSquall = M(34, 34, r => { pit(r, 15, 15, 15); r.cyl(0, 0, 10.4, 3, { top: MAT.steel, wall: MAT.dark, tone: spokes(10, 0.1, -0.3) }); r.box(13.6, 11, 6, 6, 6, { top: MAT.timber }); r.box(-13, 12, 5, 7, 5, { top: MAT.timber }); }, { room: 64, lift: 2, fixed: true });
  SPR.llSquallRack = M(22, 28, r => {
    both2(s => r.box(s * 8, 3, 2.4, 10, 12, { top: MAT.steel })); r.add((x, y) => (Math.abs(x) > 8.6 || Math.abs(y) > 11 ? -1 : 14 - y * 0.42), 14, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 8.6, hl: 11, tone: (u, v) => (v > 6 && v < 8 ? RED_TIN : ((u + 90) % 5.8) < 1 ? -0.4 : 0) });
    for (const x of [-5.8, 0, 5.8]) for (const y of [-8.4, -3]) r.cyl(x, y, 2.1, 19.4, { top: MAT.dark, tone: (u, v) => (Math.hypot(u, v) < 1.1 ? [214, 104, 44] : -0.4) });
  }, { base: 4, lift: 6 });

  // ---- Hohenwacht ----
  SPR.hoPont = M(44, 50, r => {
    // two pontoons under a timber deck, the engineers' crane lorry on it
    for (const y of [-13, 13]) r.add((x, q) => { const k = (x / 21) ** 2 + (q / 6.4) ** 2 * (Math.abs(x) > 12 ? 1 : 0.8); return k > 1 ? -1 : 6; }, 22, 0, y, 0, { top: OLV, wall: MAT.dark, hw: 21, hl: 6.4, tone: (u, v) => (Math.abs(v) < 3.6 && Math.abs(u) < 17 ? -0.4 : 0.16) });
    r.box(0, 0, 25, 46, 8.4, { top: MAT.timber, wall: MAT.dark, tone: (u, v) => (((v + 90) % 4) < 0.9 ? -0.34 : Math.abs(Math.abs(u) - 11) < 1 ? 0.24 : (Noise.at(u, v * 3) - 0.5) * 0.4) });
    both2(s => { for (const y of [-7, 1, 6]) r.box(s * 6.4, y, 3, 4.6, 12, { top: MAT.tar }); }); r.box(0, -1, 12, 21, 14, { top: OLV, wall: MAT.dark }); r.box(0, -8.4, 12, 6, 20, { top: OLV, wall: MAT.glass, tone: (u, v) => (v < -1 ? GLS : 0) });
    r.cyl(0, 4, 5, 18, { top: MAT.repYellow, wall: MAT.dark }); pipe(r, 0, 5, 20, 11, -17, 34, 2.6, { top: MAT.repYellow }); r.box(11, -17, 1, 1, 30, { top: MAT.dark }); r.box(0, 9, 7, 3, 18, { top: RED });
  }, { water: true, room: 84, lift: 5, fixed: true });
  // The Wacht: a five-pointed fort in its moat. Ramparts with a walk along them, a
  // gun platform on four of the points, the lances' terrace round the south side,
  // the keep with the Diadem on its roof
  const starIn = (x, y, r1, r2) => {     // how far inside a star with points at r1 and hollows at r2
    const q = Math.hypot(x, y), w = TAU / 5; let k = ((Math.atan2(y, x) + Math.PI / 2) % w + w) % w; if (k > w / 2) k = w - k;
    const bx = r2 * Math.cos(w / 2) - r1, by = r2 * Math.sin(w / 2); return (bx * q * Math.sin(k) - by * (q * Math.cos(k) - r1)) / Math.hypot(bx, by);
  };
  const TZ = 20, KZ = 46, KY = (KZ - TZ) * TILT;
  const block = (u, z) => { const b = Math.floor(z * TILT / 3.4); return ((z * TILT) % 3.4 < 0.8 ? -0.2 : 0) + ((u + 900 + (b & 1) * 4.5) % 9 < 0.9 ? -0.14 : 0); };
  const crown = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0, soot = f => (!wreck ? f : (u, v, h) => { const t = f(u, v, h), n = Noise.at(u * 0.5 + 60, v * 0.5 + 11) - clamp((Math.hypot(u, v) - 60) / 400, 0, 0.2), k = n > 0.52 ? 0.5 : n > 0.44 ? 0.75 : 0.92; return Array.isArray(t) ? t.map(q => q * k) : t - (1 - k) * 1.3; });
    r0.add((x, y) => (starIn(x, y, 190, 142) < 0 ? -1 : 0.8), 191, 0, 0, 0, { top: MAT.stone, tone: (u, v) => { const s = starIn(u, v, 190, 142), n = Noise.at(u / 5, v / 1.4); return s < 3 ? 0.1 : [38 + (n > 0.62 ? 26 : 0), 56 + (n > 0.62 ? 26 : 0), 62 + (n > 0.62 ? 24 : 0)].map(q => q * (s > 12 ? 0.86 : 1)); } });
    r0.add((x, y) => { const s = starIn(x, y, 170, 124); return s < 0 ? -1 : s < 4 ? 27 : s < 19 ? 22 : Math.max(11, 22 - (s - 19) * 1.1); }, 171, 0, 0, 0, { top: MAT.stone, wall: MAT.sandstone, tone: soot((u, v) => {
      const s = starIn(u, v, 170, 124), z = (Noise.at(u * 1.2, v * 1.2) - 0.5) * 22; if (s < 4) return ((Math.atan2(v, u) / TAU * 150 + 150) % 1) < 0.36 ? -0.2 : 0.16; if (s < 18) return slabs(7)(u, v) - 0.04; if (s < 30) return [84 + z, 92 + z, 56 + z]; return [104 + z * 0.8, 101 + z * 0.8, 90 + z * 0.8].map(q => q - (((u + 900) % 9) < 1 || ((v + 900) % 9) < 1 ? 14 : 0));
    }), face: block });
    // the barracks along the north side, a gate in the hollow to the south, and a bridge over the moat
    for (const [x, y, w, l, a] of [[-78, -36, 14, 44, 0.32], [78, -36, 14, 44, -0.32], [-34, -92, 14, 38, 1.0], [34, -92, 14, 38, -1.0]]) (x < 0 ? r : r0).gable(x, y, w, l, 24, 33, { top: MAT.slate, wall: MAT.sandstone, tone: soot(courses(3)), face: windows(7, 14, 20, { w: 3 }) }, a);
    r0.box(0, 146, 24, 56, 9, { top: MAT.timber, wall: MAT.dark, tone: (u, v) => (((v + 90) % 4) < 0.9 ? -0.3 : 0) }); both2(s => r0.cyl(s * 17, 120, 8, 34, { top: MAT.stone, wall: MAT.sandstone, face: block }));
    // gun platforms
    for (const [x, y] of CRN_BAST) { r0.ring(x, y, 23, 18.4, 27, { ...CON, tone: soot(blotch(0.24)), face: seams(8, 6) }); r0.cyl(x, y, 18.4, TZ + 0.4, { top: MAT.dark, tone: spokes(14, 0.08, 0.34) }); }
    // the lances' terrace, a plinth for each
    r0.add((x, y) => { const q = Math.hypot(x, y), a = Math.abs(Math.atan2(x, y)); return q > 113 || q < 66 || a > 1.36 ? -1 : TZ; }, 114, 0, 0, 0, { ...CON, tone: soot((u, v) => { const q = Math.hypot(u, v), a = Math.atan2(u, v); return q > 108 ? stripes(8)(u, v) : (((a / 1.36 * 9 + 9) % 1) < 0.03 || Math.abs(q - 78) < 0.7 ? -0.3 : 0) + blotch(0.24)(u, v) - 0.06; }), face: seams(10, 6) });
    for (const a of CRN_PRONGS) { const x = CRN.R * Math.sin(a), y = CRN.R * Math.cos(a); r.cyl(x, y, 17, TZ + 1.6, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 14 ? (ang(u, v, 14) < 0.5 ? AMB : BLK) : spokes(10, 0.08, -0.3)(u, v)) }); }
    // the keep, set back so its roof stands over the middle
    poly(r, OCT(60, 44), 0, KY, KZ, { top: MAT.stone, wall: MAT.sandstone, tone: slabs(13), face: (u, z) => (z > KZ - 5 ? 0.2 : z > 30 && z < 38 && Math.abs(((u + 900) % 15) - 7.5) < 2 ? -0.7 : block(u, z)) }, 0, 0);
    r.add((x, y) => { const a = Math.abs(x), b = Math.abs(y), q = Math.max(a - 60, b - 60, (a + b - 104) * 0.7071); return q > 0 || q < -5 ? -1 : (((x + y + 900) % 9) < 5.4 ? KZ + 7 : KZ + 3); }, 80, 0, KY, 0, { top: MAT.stone, wall: MAT.sandstone, hw: 60, hl: 60 });
    for (const x of [-47, 47]) for (const y of [-47, 47]) { r.cyl(x, y + KY, 11, KZ + 15, { top: MAT.stone, wall: MAT.sandstone, tone: (u, v) => (Math.hypot(u, v) > 7.6 ? (ang(u, v, 8) < 0.5 ? 0.24 : -0.1) : Math.hypot(u, v) < 4.4 ? RED_TIN : -0.24), face: block }); }
    // conduits out to the lances
    for (const a of CRN_PRONGS) { const s = Math.sin(a), c = Math.cos(a); pipe(r, s * 34, c * 34 + KY, KZ + 2, s * 56, c * 56 + KY * 0.9, KZ + 2, 6, { top: COP, tone: u => (((u + 90) % 5) < 1.4 ? -0.4 : 0) }); pipe(r, s * 58, c * 58 + KY, KZ - 6, s * 78, c * 78, TZ + 3, 6, { top: COP, tone: u => (((u + 90) % 5) < 1.4 ? -0.4 : 0) }); }
    // the Diadem: a ring of coils round the well
    r.ring(0, KY, 41, 24, KZ + 5, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (ang(u, v, 12) < 0.06 ? -0.4 : 0) + rivets(6, 6)(u, v) }); r.cyl(0, KY, 24, KZ + 1, { top: MAT.dark, tone: wreck ? speck(0.9) : (u, v) => { const q = Math.hypot(u, v); return q < 12 ? [230, 150 - q * 4, 70 - q * 3] : q < 15 ? [122, 60, 36] : spokes(12, 0.1, 0.4)(u, v); } });
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12, x = Math.cos(a) * 33, y = Math.sin(a) * 33 + KY; r.cyl(x, y, 6, KZ + 11, { top: COP, wall: COP, tone: (u, v) => (Math.hypot(u, v) < 2.4 ? [60, 40, 28] : 0), face: (u, z) => ((z % 3) < 1.2 ? -0.4 : 0) }); }
    if (wreck) { r0.mound(3, KY + 1, 21, 9, { top: MAT.tar, tone: speck(0.9) }, { seed: 7, rough: 0.6 }); for (const [x, y, q] of [[0, 0, 5], [11, 6, 3], [-9, 8, 3.4], [6, -10, 2.8]]) r0.cyl(x, y + KY, q, KZ + 5, { top: EMB, tone: speck(0.8) }); for (const [x, y, a] of [[24, -14, 0.7], [-20, 20, -0.5], [-30, -8, 1.4]]) r0.box(x, y + KY, 4, 34, KZ + 9, { top: MAT.rusty }, a); for (const [x, y] of [[-60, 40], [70, 30], [20, 84], [-90, -20], [54, -70]]) r0.mound(x, y + 8, 17, 9, { top: MAT.stone, tone: speck(0.9) }, { seed: x, rough: 0.6 }); }
  };
  const FO = { room: 420, roomW: 410, roomH: 420, lift: TZ * TILT, fixed: true, ss: 3 };
  SPR.crnFort = M(384, 384, crown(false), FO); SPR.crnFortWreck = M(384, 384, crown(true), FO);
  SPR.crnProng = M(32, 50, r => {
    // a lance: a drum, a tapering barrel wound with copper, the lens at its tip
    r.cyl(0, 4, 13, 10, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 10.6 ? (ang(u, v, 12) < 0.5 ? 0.24 : -0.3) : rivets(5, 5)(u, v)) });
    r.add((x, y) => { const w = 7.4 + (y - 4) * 0.13; return y < -19 || y > 5 || Math.abs(x) > w ? -1 : 11 + Math.sqrt(Math.max(0, w * w - x * x)) * 0.9; }, 21, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 8, hl: 19, tone: (u, v) => (((v + 91) % 5) < 2.4 && v > -16 ? [196, 128, 76] : 0) });
    slab(r, 0, 9, 17, 11, 21, 3, 3, { top: HVY, wall: MAT.dark, tone: (u, v) => (v > 1 && v < 3.4 ? RED_TIN : 0) }); both2(s => r.box(s * 9.4, 4, 3, 13, 15, { top: MAT.steel }));
    r.add((x, y) => { const q = (x * x + y * y) / 20; return q > 1 ? -1 : 14 + 5 * Math.sqrt(1 - q); }, 5, 0, -20.4, 0, { top: MAT.white, wall: MAT.dark, round: 4.4, shine: 0.4, tone: (u, v) => (Math.hypot(u + 1, v + 1) < 1.8 ? [255, 246, 214] : [239, 176, 85]) });
  }, { base: 2, lift: 6, steps: 96 });
}
