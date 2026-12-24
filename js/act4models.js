'use strict';
// ---------------------------------------------------------------------------
// Act IV's units as models (see models.js): Aurora's projectors and lances, the
// convoy, the lake batteries and the Narwhal, the radar chain, the fleet and
// the lighthouse, Hive's rail yard, the Aegis bastion, the power lines, and the
// Tann range with its ring gun. The aircraft (Hive itself, the Mk1) stay flat.
// ---------------------------------------------------------------------------

function buildAct4Models() {
  const { M, OLV, HVY, REPB, YEL, RED, AMB, BLK, GLS, both2, stripes, rivets, slab, poly, barrel, OCT, seams, camo, burnt } = modelParts();
  const CON = { top: MAT.concrete, wall: MAT.concrete };
  const PINK = [194, 87, 122], PINKHI = [236, 152, 176], CYAN = [143, 184, 201], CYANHI = [201, 216, 222], ICE = [201, 211, 210];
  const ang = (u, v, n) => (Math.atan2(v, u) / TAU * n + n) % 1;                    // 0..1 across each of n sectors
  const spokes = (n, w = 0.05, k = -0.18) => (u, v) => (Math.abs(ang(u, v, n) - 0.5) > 0.5 - w ? k : 0);
  const white = n => [218 + n * 20, 222 + n * 18, 220 + n * 16];
  // snow lying in patches on a roof or a deck, more of it where `at` is higher
  const snowy = (tone, at = 0.5, k = 1) => (u, v, h) => { const n = Noise.at(u * 1.4 + 12 * k, v * 1.4 + 60); return n > at ? white(n) : tone ? tone(u, v, h) : 0; };
  const pipe = (r, x0, y0, z0, x1, y1, z1, w, mat = { top: MAT.steel }) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0);
    r.add((u, v) => (Math.abs(u) > L / 2 || Math.abs(v) > w / 2 ? -1 : z0 + (z1 - z0) * (u / L + 0.5) + Math.sqrt(Math.max(0, w * w / 4 - v * v))), L / 2 + w, (x0 + x1) / 2, (y0 + y1) / 2, a, { hw: L / 2, hl: w / 2, open: true, ...mat });
  };
  // a girder with daylight under it
  const beam = (r, x, y, w, l, z, tone, mat = MAT.steel) => r.box(x, y, w, l, z, { top: mat, open: true, tone });
  // a stack of insulator discs with an electrode on top
  const insulator = (r, x, y, z0, n, rad, ball = CYANHI) => {
    for (let k = 0; k < n; k++) r.cyl(x, y, rad - k * rad * 0.09, z0 + k * 4 + 2.6, { top: [CYANHI, CYANHI], wall: k % 2 ? MAT.glass : MAT.white });
    const z = z0 + n * 4; r.add((u, v) => { const q = (u * u + v * v) / (rad * rad * 0.7); return q > 1 ? -1 : z + rad * Math.sqrt(1 - q); }, rad, x, y, 0, { top: MAT.white, wall: MAT.glass, round: rad, shine: 0.3, tone: () => ball });
  };
  // a ship: hull below, deck inside its rail
  const ship = (r, H, z, o) => {
    const f = hullShape(H), g = hullShape(H, o.rail || 1.8), len = Math.max(...H.map(p => Math.abs(p[1]))), wide = Math.max(...H.map(p => p[0]));
    r.add((x, y) => (f(x, y) < 0 ? -1 : z(y) + 1.4), len + 2, 0, 0, 0, { top: o.hull, wall: o.side || MAT.dark, hw: wide, hl: len, face: (u, h) => (h < 3 ? [104, 42, 32] : h > z(0) - 0.6 ? 0.2 : 0) });
    r.add((x, y) => (g(x, y) < 0 || y > H[H.length - 1][1] - 1.6 ? -1 : z(y) + 1.5), len + 2, 0, 0, 0, { top: o.deck, tone: o.tone });
  };

  // ---- Aurora's lorries and lances ----
  SPR.aegisTruck = M(22, 44, r => {
    r.box(0, 0, 14, 39, 5, { top: MAT.dark }); both2(s => { for (const y of [-12, 4.6, 12.6]) r.box(s * 8, y, 3.4, 6.4, 6, { top: MAT.tar }); });
    r.add((x, y) => (Math.abs(x) > 8 || Math.abs(y) > 5.6 ? -1 : 14 - Math.max(0, -y - 1.6) * 0.9), 10, 0, -14.4, 0, { top: HVY, wall: MAT.glass, hw: 8, hl: 5.6, tone: (u, v) => (v < -1.8 && v > -4.4 && Math.abs(u) > 0.7 ? GLS : 0) });
    r.box(0, 6, 17, 27, 8, { top: HVY, tone: (u, v) => (((v + 90) % 6.5) < 1 ? -0.24 : rivets(5, 6.5)(u, v)) }); r.box(0, 18.4, 17, 2.2, 9, { top: RED });
    r.cyl(0, 6, 7.4, 10, { top: MAT.steel, wall: MAT.dark, tone: spokes(8, 0.1, -0.3) }); r.cyl(0, 6, 4.4, 11, { top: MAT.dark }); r.cyl(0, 6, 2.2, 13, { top: [CYANHI, CYANHI] });
    both2(s => { r.box(s * 6, -5, 3.6, 4.4, 12, { top: MAT.slateRep, wall: MAT.dark }); r.box(s * 6.6, 15, 3, 3, 11, { top: MAT.steel }); });
  }, { lift: 3 });
  SPR.lanceBase = M(40, 40, r => {
    poly(r, OCT(18, 8), 0, 0, 4, { ...CON, tone: blotch(0.3) }, 1.6, 1.6);
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; r.box(Math.sin(a) * 14, -Math.cos(a) * 14, 2.4, 6.4, 7.6, { top: MAT.steel, wall: MAT.dark }, a); }
    r.cyl(0, 0, 10.4, 6.6, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 8.4 ? (ang(u, v, 12) < 0.5 ? AMB : BLK) : -0.2) });
    r.box(0, 17.4, 20, 2.2, 6, { top: RED }); r.box(-14.6, 13.4, 5, 5, 9, { top: MAT.slateRep, wall: MAT.dark });
  }, { lift: 2, room: 64, fixed: true });
  SPR.lanceHead = M(18, 36, r => {
    r.add((x, y) => { const w = 4.8 - (y + 6) * -0.17; return y < -15 || y > -4 || Math.abs(x) > w ? -1 : 12 + Math.sqrt(Math.max(0, w * w - x * x)) * 0.7; }, 16, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 5, hl: 15, tone: (u, v) => (((v + 90) % 3) < 1.1 ? -0.4 : 0.08) });
    r.box(0, -15, 6.4, 2.6, 15, { top: [PINK, PINKHI], wall: [PINK, PINK] });
    slab(r, 0, 1.6, 14, 13, 18, 3, 3, { top: HVY, wall: MAT.dark, tone: (u, v) => (v > 3 && v < 5 ? RED_TIN : rivets(5, 5)(u, v)) });
    r.box(0, 1, 3.4, 9, 19.4, { top: [PINK, PINK], tone: (u, v) => (((v + 90) % 3) < 1 ? -0.5 : 0) }); both2(s => r.box(s * 7.4, 3, 2.4, 8, 15, { top: MAT.steel }));
  }, { base: 7, lift: 5 });

  // ---- Black Archive: Dr. Sand's truck ----
  SPR.baSandTruck = M(22, 44, r => {
    r.box(0, 0, 14, 38, 5, { top: MAT.dark }); both2(s => { for (const y of [-12, 5, 12.4]) r.box(s * 7.4, y, 3, 6, 6, { top: MAT.tar }); });
    r.box(0, -16.6, 12, 5, 9, { top: REPB, tone: (u, v) => (Math.abs(Math.abs(u) - 4) < 1.2 && v < -1 ? [239, 216, 150] : 0) });
    r.add((x, y) => (Math.abs(x) > 7.4 || Math.abs(y) > 5 ? -1 : 14 - Math.max(0, -y - 1) * 0.9), 9, 0, -10.6, 0, { top: REPB, wall: MAT.glass, hw: 7.4, hl: 5, tone: (u, v) => (v < -1.2 && Math.abs(u) > 0.6 ? [120, 156, 162] : 0.1) });
    r.vault(0, 6.4, 16, 25, 10, 17, { top: MAT.canvas, tone: (u, v) => (Math.abs(v + 2) < 2 ? [214, 180, 74] : ((v + 90) % 6) < 1 ? -0.24 : speck(0.14)(u, v)) }); r.box(0, 19.6, 15, 1.6, 8, { top: REPB });
  });

  // ---- Thin Ice: the lake batteries, and the Narwhal ----
  SPR.tiBattery = M(48, 42, r => {
    poly(r, [[-21, -10], [-15, -18], [15, -18], [21, -10], [21, 18], [-21, 18]], 0, 0, 12, { ...CON, tone: snowy(blotch(0.3), 0.46), face: (u, z, s) => (z > 4 && z < 8 && Math.abs(((u + 90) % 12) - 6) < 2.4 ? -0.66 : seams(9, 6)(u, z)) }, 3, 3);
    r.ring(0, -1, 12.6, 9.6, 14.6, CON); r.cyl(0, -1, 9.6, 12.3, { top: MAT.dark, tone: spokes(10, 0.08, 0.3) }); r.box(0, 17, 40, 2.4, 9.6, { top: RED });
    both2(s => { r.box(s * 16, 10, 7, 8, 15, { ...CON, tone: snowy(null, 0.4, 3) }); r.mound(s * 23, 3, 9, 7, { top: MAT.snowRoof, wall: MAT.snowRoof }, { seed: 5 + s, rough: 0.3 }); });
  }, { room: 92, lift: 5, fixed: true });
  SPR.tiBatGun = M(20, 70, r => {
    barrel(r, 0, -8, -33, 3.6, 19, { brake: 5 }); r.box(0, -12, 6, 12, 19.6, { top: HVY, wall: MAT.dark });
    poly(r, [[-6, -9], [6, -9], [9, -1], [8, 10], [-8, 10], [-9, -1]], 0, 0, 23, { top: HVY, wall: MAT.steel, tone: snowy((u, v) => (v > 4.6 && v < 7 ? RED_TIN : rivets(5, 5)(u, v)), 0.66, 5) }, 3, 3); r.cyl(3.6, 1, 2.4, 25, { top: MAT.steel });
  }, { base: 12, lift: 5 });
  const NH = [[0, -100], [6.6, -94], [13, -80], [18.6, -58], [21.6, -28], [22, 6], [21, 52], [16.6, 82], [9, 103], [3, 109]];
  const nhw = y => { if (y <= NH[0][1] || y >= 109) return 0; let i = 1; while (NH[i][1] < y) i++; const a = NH[i - 1], b = NH[i]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); };
  SPR.narwhal = M(70, 240, r => {
    // a whaleback of dark plate, a ram at the bow for breaking up through the ice
    r.add((x, y) => { const w = nhw(y); return Math.abs(x) >= w ? -1 : 2 + 14 * Math.sqrt(1 - (x / w) ** 2) * Math.min(1, w / 14); }, 112, 0, 0, 0, { top: MAT.slate, wall: MAT.dark, hw: 22, hl: 109, shine: 0.16, tone: (u, v) => {
      const n = Noise.at(u * 1.9 + 33, v * 1.1 + 7); if (n > 0.74) return white(n); if (n > 0.7) return [140, 165, 170];
      return (((v + 300) % 14) < 1 ? -0.3 : 0) + (Math.abs(Math.abs(u) - 8) < 0.6 ? -0.24 : 0) + rivets(5, 7)(u, v) + (Math.abs(v - 60) < 1.6 ? 0.2 : 0); } });
    r.add((x, y) => { const w = (y + 119) * 0.22; return y < -118 || y > -88 || Math.abs(x) > Math.min(w, 5) ? -1 : 15 - Math.abs(x) * 1.2; }, 119, 0, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 5, hl: 118, tone: (u, v) => (((v + 200) % 5) < 1.4 ? -0.4 : 0.1) }, { box: [-6, -119, 6, -87] });
    both2(s => { r.add((x, y) => { const k = (x * s - 6) / 26; return k < 0 || k > 1 || y < 74 + k * 15 || y > 97 + k * 5 ? -1 : 7 - k * 2; }, 112, 0, 0, 0, { top: MAT.slate, wall: MAT.dark, hw: 32, hl: 104, tone: (u, v) => (Math.abs(v - 92 - Math.abs(u) * 0.3) < 0.8 ? -0.4 : 0) }, { box: [s > 0 ? 5 : -33, 72, s > 0 ? 33 : -5, 104] });
      r.cyl(s * 6, 103, 4, 9, { top: MAT.dark, tone: spokes(5, 0.2, 0.5) }); });
    // casing along the back, the sail with its planes, scopes and stripe
    r.box(0, 4, 9, 132, 17, { top: MAT.slate, wall: MAT.dark, tone: snowy((u, v) => (((v + 300) % 7) < 1.2 ? -0.3 : 0.04), 0.66, 4) });
    for (const y of [-34, 84]) r.cyl(0, y, 3, 18, { top: MAT.dark });
    both2(s => r.add((x, y) => (x * s < 5 || x * s > 23 - (y - 24) * -0.1 || y < 25 + x * s * 0.14 || y > 33 ? -1 : 19), 40, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 23, hl: 33 }, { box: [s > 0 ? 4 : -25, 23, s > 0 ? 25 : -4, 34] }));
    r.add((x, y) => { const t = (y - 31) / 18, w = 8.4 * Math.sqrt(Math.max(0, 1 - Math.max(-t, t * 0.8) ** 2)); return Math.abs(t) > 1.1 || Math.abs(x) > w ? -1 : 32; }, 52, 0, 0, 0, { top: HVY, wall: MAT.slate, hw: 8.4, hl: 50, tone: (u, v) => (v > 41 && v < 44.6 ? RED_TIN : v < 22 ? -0.2 : ((v + 90) % 6) < 0.9 ? -0.24 : 0), face: (u, z) => (z > 25 && z < 28 ? GLS : 0) }, { box: [-9, 12, 9, 52] });
    r.cyl(0, 22, 3.4, 33, { top: MAT.dark }); r.box(-2, 32, 1.8, 1.8, 47, { top: MAT.steel }); r.box(2.4, 36, 1.8, 1.8, 42, { top: MAT.steel });
    // gun rings before and behind it, the missile block's collar
    for (const y of [-62, 68]) { r.cyl(0, y, 13.6, 16.6, { top: HVY, wall: MAT.dark, tone: spokes(14, 0.1, -0.3) }); r.cyl(0, y, 10, 16.8, { top: MAT.dark }); }
  }, { water: true, room: 262, roomW: 90, roomH: 262, lift: 6, steps: 64, ss: 3, swing: [0, 0.1] });
  SPR.nwGun = M(30, 48, r => {
    both2(s => barrel(r, s * 4, -6, -22, 3, 20, { brake: 3.6 }));
    poly(r, [[-7, -10], [7, -10], [11.4, -2], [10, 10], [5, 13], [-5, 13], [-10, 10], [-11.4, -2]], 0, 0, 24, { top: MAT.slate, wall: MAT.steel, tone: (u, v) => (v > 6 && v < 8.6 ? RED_TIN : rivets(5, 5)(u, v) + blotch(0.2)(u, v)) }, 4, 4);
    r.cyl(-4.4, 1, 2.8, 26, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 1.4 ? -0.6 : 0) }); r.box(4.6, 0, 4, 5, 26, { top: MAT.steel, tone: (u, v) => (v < -0.6 ? GLS : 0) });
  }, { base: 14, lift: 6 });
  SPR.nwVls = M(30, 38, r => {
    r.box(0, 0, 27, 34, 20, { top: MAT.slate, wall: MAT.dark, tone: rivets(6.7, 5.6) });
    for (const x of [-7, 7]) for (const y of [-11, 0, 11]) r.box(x, y, 9.6, 8.6, 21.6, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => { const q = Math.hypot(u, v); return q < 1.2 ? [214, 104, 44] : q < 3 ? -0.7 : 0; } });
    r.box(0, 0, 2, 34, 21.8, { top: RED });
  }, { base: 14, lift: 7, steps: 48 });

  // ---- Northlight: the radar chain ----
  SPR.nlStation = M(48, 44, r => {
    r.box(0, 0, 46, 40, 1.4, { ...CON, tone: snowy(blotch(0.3), 0.6) });
    r.box(-1, 1, 34, 25, 13, { top: MAT.tar, wall: MAT.concrete, tone: snowy((u, v) => (Math.max(Math.abs(u) - 4.6, Math.abs(v)) > 11 ? 0.4 : 0), 0.52), face: (u, z, s) => (z > 6 && z < 10 && Math.abs(((u + 91) % 8) - 4) < 2.2 ? [228, 176, 84] : Math.abs(u - 11) < 2 && z < 8 ? -0.7 : seams(11, 6)(u, z)) });
    r.box(0, 14, 33, 1.8, 13.6, { top: RED });
    // the turning gear on its tower, a hut for the diesel, whip aerials
    r.box(0, -2, 15, 13, 19, { ...CON, tone: snowy(null, 0.6, 2) }); r.cyl(0, -2, 5.4, 22, { top: MAT.steel, wall: MAT.dark, tone: spokes(6, 0.1, -0.4) });
    r.gable(-18.4, 9, 9, 14, 7, 11, { top: MAT.snowRoof, wall: MAT.steel, tone: ribs(4) }); r.cyl(-18.4, 9, 1.4, 14, { top: MAT.dark });
    for (const [x, y, z] of [[17, -13, 34], [20, 13, 26], [-16, -13, 30]]) r.box(x, y, 1.6, 1.6, z, { top: MAT.steel, wall: MAT.steel });
  }, { room: 104, lift: 5, fixed: true });
  SPR.nlDish = M(42, 12, r => {
    // a curved mesh reflector, its feed out in front
    r.add((x, y) => { const c = -3.4 + x * x * 0.016 * -0.55; return Math.abs(x) > 20 || Math.abs(y - c - 3) > 1.7 ? -1 : 31 - x * x * 0.008; }, 22, 0, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 20, hl: 6, tone: u => (((u + 90) % 4) < 1.2 ? -0.4 : 0), face: (u, z) => (((u + 90) % 4) < 1.2 || (z % 4) < 1 ? 0.3 : -0.5) });
    r.box(0, 1.6, 3, 8, 26, { top: MAT.steel }); r.box(0, 5, 9, 2.2, 27, { top: MAT.dark }); r.box(18, 0.6, 2.4, 2.6, 30, { top: RED });
  }, { base: 21, lift: 10, steps: 48 });

  // ---- Lighthouse: the Republic's fleet, the torpedo boats, the tower on its rock ----
  SPR.rDestroyer = M(44, 156, r => {
    const H = [[0, -76], [4, -68], [9.6, -54], [15, -32], [18.4, -4], [18.8, 34], [16.4, 60], [11, 72], [6, 74]], z = y => 9 + Math.max(0, -y - 20) * 0.09;
    ship(r, H, z, { hull: MAT.steel, side: MAT.slateRep, deck: MAT.slateRep, rail: 2, tone: (u, v) => (v > -65 && v < -61 ? [214, 180, 74] : Math.abs(u) < 0.7 && v < -50 ? 0.5 : (((v + 400) % 7) < 1.1 ? -0.16 : 0.06) + blotch(0.22)(u, v)) });
    for (const y of [-46, 46]) { r.cyl(0, y, 8.6, 12.4, { top: MAT.steel, wall: MAT.slateRep }); r.cyl(0, y, 6.4, 12.6, { top: MAT.dark }); }
    // forward house, the bridge above it with its windows, director and mast
    r.box(0, -16, 23, 32, 16, { top: MAT.slateRep, wall: MAT.steel, tone: rivets(6, 6), face: windows(6, 10, 13, { w: 2.4 }) });
    poly(r, [[-7, -9], [7, -9], [10, -4], [10, 8], [-10, 8], [-10, -4]], 0, -21, 25, { top: MAT.white, wall: MAT.steel, face: (u, h) => (h > 19.4 && h < 22.6 ? [74, 110, 118] : 0) });
    r.cyl(0, -20, 4.6, 30, { top: MAT.steel, wall: MAT.slateRep }); r.box(0, -11, 2.2, 2.2, 46, { top: MAT.steel, wall: MAT.steel });
    // the funnel with its yellow band, boats, torpedo tubes, the after house
    r.add((x, y) => { const q = Math.hypot(x / 5.8, y / 8); return q > 1 ? -1 : q < 0.64 ? 22 : 29 - y * 0.2; }, 9, 0, 5, 0, { top: MAT.dark, wall: MAT.slateRep, round: 6, tone: (u, v) => (Math.hypot(u / 5.8, v / 8) < 0.64 ? -0.8 : 0.2), face: (u, h) => (h > 21 && h < 24.6 ? [214, 180, 74] : 0) });
    both2(s => { r.vault(s * 13.4, 5, 5, 14, 12, 14, { top: MAT.canvasPale }); r.cyl(s * 12.6, -8, 3.4, 13, { top: MAT.steel }); r.box(s * 12.6, -10, 1.2, 6, 15, { top: MAT.dark }); r.box(s * 5, 66, 2.6, 11, 12, { top: MAT.timber }); });
    for (const x of [-3.6, 0, 3.6]) r.box(x, 19.4, 2.8, 13, 14, { top: MAT.steel, wall: MAT.dark }, 0.34);
    r.box(0, 31, 17, 13, 16, { top: MAT.slateRep, wall: MAT.steel, tone: rivets(5.6, 6), face: windows(6, 10, 13, { w: 2.4 }) }); r.cyl(0, 31, 3.6, 19, { top: MAT.dark });
  }, { water: true, roomW: 60, roomH: 172, lift: 5, steps: 64 });
  SPR.rNavalGun = M(18, 36, r => {
    both2(s => barrel(r, s * 2.4, -4, -16.6, 2.2, 17, { brake: 2.4 })); poly(r, [[-5, -7], [5, -7], [7.6, -1], [6.6, 7], [-6.6, 7], [-7.6, -1]], 0, 0, 20, { top: MAT.slateRep, wall: MAT.steel, tone: (u, v) => (v > 3 && v < 5.4 ? [214, 180, 74] : 0) }, 3, 3);
  }, { base: 12, lift: 6 });
  SPR.rTroopship = M(60, 176, r => {
    const H = [[0, -86], [5, -79], [13, -64], [21, -40], [26, -8], [26.6, 44], [23, 72], [15, 84], [8, 85.6]], z = y => 12 + Math.max(0, -y - 34) * 0.1;
    ship(r, H, z, { hull: MAT.steel, side: MAT.dark, deck: MAT.timber, rail: 2.4, tone: (u, v) => (v > -73 && v < -69 ? [214, 180, 74] : (((v + 400) % 5) < 0.9 ? -0.22 : 0.02) + blotch(0.3)(u, v)) });
    // cargo hatches and derricks forward
    for (const y of [-49, -22]) { r.box(0, y, 17, 17, 15.6, { top: MAT.canvasPale, wall: MAT.steel, tone: (u, v) => (((v + 90) % 5) < 0.9 ? -0.24 : speck(0.12)(u, v)) }); }
    for (const y of [-36, -8]) { r.box(0, y, 3, 3, 44, { top: MAT.steel }); both2(s => pipe(r, 0, y, 38, s * 7, y - 15, 20, 1.8)); }
    // landing craft on their davits, both sides
    for (const y of [-45, -23, -1, 21, 43]) both2(s => { r.box(s * 21, y, 8, 18, 18, { top: MAT.slateRep, wall: MAT.slateRep, tone: (u, v) => (Math.abs(u) < 2.7 && v > -7 && v < 6 ? -0.5 : v < -8 ? 0.2 : 0) }); r.box(s * 17.6, y, 2, 3, 22, { top: MAT.white }); });
    // the liner's house: three decks, the bridge, two funnels in line
    r.box(0, 38, 30, 48, 20, { top: MAT.white, wall: MAT.white, tone: (u, v) => (((u + v + 90) % 9) < 0.8 ? -0.1 : 0), face: windows(5, 14, 17.4, { w: 2.4 }) }); r.box(0, 36, 22, 40, 26, { top: MAT.white, wall: MAT.white, face: windows(5, 21, 24, { w: 2.6 }) });
    r.box(0, 20, 26, 8, 31, { top: MAT.canvasPale, wall: MAT.white, face: (u, h) => (h > 25.6 && h < 29 ? [74, 110, 118] : 0) });
    for (const y of [35, 50]) r.add((x, v) => { const q = Math.hypot(x / 5.4, v / 6.6); return q > 1 ? -1 : q < 0.62 ? 34 : 42; }, 8, 0, y, 0, { top: MAT.dark, wall: MAT.white, round: 6, tone: (u, v) => (Math.hypot(u / 5.4, v / 6.6) < 0.62 ? -0.8 : 0.1), face: (u, h) => (h > 33 && h < 37 ? [214, 180, 74] : h > 38 ? -0.7 : 0) });
    r.box(0, 72, 15, 9, 17, { top: MAT.white, wall: MAT.steel }); both2(s => { for (const y of [66, 76]) r.cyl(s * 13, y, 2.6, 15.6, { top: MAT.timber }); });
  }, { water: true, roomW: 78, roomH: 196, lift: 6, steps: 64 });
  SPR.ltBoat = M(20, 50, r => {
    const H = [[0, -24], [3.6, -18], [6.8, -8], [8, 5], [7.4, 22]], f = hullShape(H), g = hullShape(H, 1.6);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 6 + Math.max(0, -y - 6) * 0.2), 26, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 8, hl: 24 }); r.add((x, y) => (g(x, y) < 0 || y > 20.8 ? -1 : 6.2 + Math.max(0, -y - 6) * 0.2), 26, 0, 0, 0, { top: HVY, tone: (u, v) => (((v + 90) % 5) < 0.9 ? -0.2 : 0) });
    slab(r, 0, 1, 9, 10, 13, 2, 2, { top: HVY, wall: MAT.steel, face: (u, z) => (z > 8.4 && z < 11 ? GLS : 0) }); r.box(0, 2, 1.4, 1.4, 24, { top: MAT.steel }); r.cyl(0, 12, 3, 9, { top: MAT.steel }); r.box(0, 14, 1.2, 6, 11, { top: MAT.dark });
    both2(s => { r.box(s * 5.6, 0, 3, 17, 9.4, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (v < -6.6 ? RED_TIN : 0) }, s * 0.06); }); r.box(0, 19, 13, 2.2, 7.4, { top: RED });
  }, { water: true, lift: 3 });
  // the island's works: a walled apron, casemates either side, the keepers' house, a jetty
  // (the rock itself, its snow and the surf are painted with the ground)
  SPR.lhRock = M(236, 164, r => {
    poly(r, [[-52, -18], [-30, -36], [30, -36], [52, -18], [58, 34], [36, 72], [-36, 72], [-58, 34]], 0, 0, 7, { ...CON, tone: (u, v) => { const n = Noise.at(u * 0.8 + 5, v * 0.8 + 41); return n > 0.6 && Math.hypot(u, v - 22) > 40 ? white(n) : (((u + 900) % 13) < 0.9 || ((v + 900) % 13) < 0.9 ? -0.14 : 0) + blotch(0.3)(u, v); }, face: seams(13, 5) }, 2, 1);
    r.ring(0, 22, 46, 43, 11, CON); r.ring(0, 22, 38, 35.6, 7.6, { top: [[199, 154, 46], [199, 154, 46]], tone: (u, v) => (ang(u, v, 28) < 0.5 ? BLK : AMB) });
    both2(s => {
      r.box(s * 57, 24, 26, 13, 7, { ...CON, tone: snowy(blotch(0.3), 0.6) }); poly(r, OCT(20, 11), s * 72, 27, 11, { ...CON, tone: snowy(blotch(0.3), 0.56), face: seams(9, 6) }, 2, 2);
      r.ring(s * 72, 27, 16, 13.4, 14, CON); r.cyl(s * 72, 27, 13.4, 11.4, { top: MAT.dark, tone: spokes(12, 0.08, 0.3) });
      r.box(s * 24, -28, 12, 10, 14, { top: s > 0 ? MAT.timber : MAT.steel, wall: MAT.steel, tone: speck(0.2) });
    });
    r.gable(-41, -8, 15, 26, 15, 23, { top: MAT.snowRoof, wall: MAT.stone, tone: ribs(5), face: windows(7, 5, 10) }); r.box(-41, -15, 4, 4, 27, { top: MAT.brick });
    r.gable(42, -6, 13, 20, 13, 20, { top: MAT.snowRoof, wall: MAT.stone, tone: ribs(5), face: windows(7, 5, 10) });
    r.box(0, 80, 14, 20, 4.4, { top: MAT.timber, wall: MAT.timber, tone: (u, v) => (((v + 90) % 4) < 1 ? -0.4 : snowy(null, 0.62)(u, v)) }); for (const y of [76, 88]) both2(s => r.cyl(s * 7, y, 1.8, 8, { top: MAT.timber }));
    r.box(0, 69.4, 40, 2.6, 8, { top: RED });
  }, { room: 270, roomW: 230, roomH: 200, lift: 4, fixed: true, ss: 3 });
  const LHZ = 60;
  const banded = (u, z) => (z > LHZ - 6 ? 0 : Math.floor((z + 4) / 14) % 2 ? [150, 48, 40] : [222, 214, 192]);
  SPR.lhTower = M(64, 64, r => {
    // the gallery and its rail, the lamp room's glass, the roof open for the emitter
    r.cyl(0, 0, 29, LHZ, { top: MAT.steel, wall: MAT.white, face: (u, z) => (z > LHZ - 5 ? [150, 48, 40] : z > LHZ - 9 ? -0.7 : Math.abs(((u + 63) % 18) - 9) < 1.6 && ((z + 4) % 28) > 18 && ((z + 4) % 28) < 23 ? BLK : banded(u, z)), tone: (u, v) => (Math.hypot(u, v) > 26.6 ? RED_TIN : (((ang(u, v, 24)) < 0.12) ? -0.3 : -0.1)) }); 
    r.cyl(0, 0, 21, LHZ + 9, { top: MAT.white, wall: MAT.glass, tone: (u, v) => { const q = Math.hypot(u, v); return q > 18.6 ? 0.1 : ang(u, v, 12) < 0.16 ? -0.1 : [61, 90, 100]; }, face: u => (((u + 90) % 5) < 1 ? 0.6 : 0.1) });
    r.cyl(0, 0, 13, LHZ + 11, { top: MAT.dark, wall: MAT.steel, tone: (u, v) => (Math.hypot(u, v) > 10.4 ? (ang(u, v, 14) < 0.5 ? AMB : BLK) : 0.1) });
  }, { room: 190, roomW: 170, roomH: 170, lift: 29, fixed: true });
  SPR.lhStump = M(64, 64, r0 => {
    const r = burnt(r0);
    r.add((x, y) => { const q = Math.hypot(x, y), a = Math.atan2(y, x); return q > 27 ? -1 : q < 20 ? 7 : 15 + 11 * Noise.at(Math.cos(a) * 22 + 40, Math.sin(a) * 22 + 17) + (Math.cos(a - 3.6) > 0.5 ? 12 : 0); }, 28, 0, 0, 0, { top: MAT.white, wall: MAT.white, round: 27, tone: (u, v) => (Math.hypot(u, v) < 20 ? -0.5 : 0) });
    r0.cyl(3, 2, 7, 8, { top: [[104, 40, 24], [230, 130, 52]], tone: speck(0.9) });
    for (const [x, y, w, l, z, a] of [[-10, 6, 13, 7, 11, 0.5], [9, -9, 11, 8, 13, -0.4], [22, 27, 18, 9, 6, 0.3], [-24, 28, 12, 9, 5, -0.6], [4, 33, 13, 6, 4, 1.1]]) r0.box(x, y, w, l, z, { top: MAT.stone, wall: MAT.stone, tone: (u, v) => (u > 1 ? [126, 42, 34] : speck(0.5)(u, v)) }, a);
    r0.ring(17, 40, 13, 11, 3, { top: MAT.steel });
  }, { room: 130, lift: 29, fixed: true });
  SPR.lhShadow = new PSprite(4, 4, () => {});                  // (the tower casts its own now)
  SPR.lhLens = M(22, 40, r => {
    r.add((x, y) => { const w = 6.8 + (y + 7) * 0.22; return y < -17 || y > -6 || Math.abs(x) > w ? -1 : 15 + Math.sqrt(Math.max(0, w * w - x * x)) * 0.6; }, 18, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 7, hl: 17, tone: (u, v) => (((v + 90) % 3.4) < 1.2 ? -0.44 : 0.1) });
    r.box(0, -17.6, 9.4, 3, 18, { top: [[239, 176, 85], [255, 226, 160]], wall: [[239, 176, 85], [239, 176, 85]] });
    slab(r, 0, 1, 18, 17, 22, 4, 4, { top: HVY, wall: MAT.dark, tone: (u, v) => (v > 4 && v < 6.4 ? RED_TIN : rivets(6, 6)(u, v)) }); r.cyl(0, 0, 4.4, 25, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 2.2 ? [239, 176, 85] : 0) }); both2(s => r.box(s * 9, 2, 3, 11, 19, { top: MAT.steel }));
  }, { base: 10, lift: 7 });
  SPR.lhBuoy = M(28, 28, r => {
    r.cyl(0, 0, 12, 6, { top: MAT.dark, wall: MAT.redPaint, tone: (u, v) => (Math.hypot(u, v) > 8.4 ? (ang(u, v, 6) < 0.5 ? RED_TIN : [214, 204, 180]) : 0) }); r.cyl(0, 0, 6.6, 9, { top: MAT.steel, wall: MAT.dark });
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; r.box(Math.cos(a) * 9.4, Math.sin(a) * 9.4, 1.8, 1.8, 13, { top: MAT.white }); }
  }, { water: true, lift: 3, fixed: true });
  SPR.lhMirror = M(22, 8, r => { r.box(0, 0, 20, 3, 17, { top: MAT.white, wall: MAT.glass, face: (u, z) => (Math.abs(u) > 9 || z > 15.6 ? 0.5 : CYANHI) }); both2(s => r.box(s * 10, 0, 2, 4.4, 18, { top: MAT.steel })); }, { base: 9, lift: 5 });

  // ---- Hive: the Republic's rail yard ----
  SPR.hvFuel = M(56, 36, r => {
    r.box(0, 0, 54, 34, 1.4, { ...CON, tone: blotch(0.34) }); r.add((x, y) => { const q = Math.max(Math.abs(x) - 27, Math.abs(y) - 17); return q > 0 || q < -2.4 ? -1 : 5; }, 34, 0, 0, 0, { ...CON, hw: 27, hl: 17 });
    for (const y of [-7.4, 7.6]) {
      for (const x of [-14, 0, 14]) r.box(x, y, 3, 12, 6, { top: MAT.steel });
      r.add((u, v) => { const e = Math.max(0, Math.abs(u) - 16) / 6, q = 1 - (v / 6.4) ** 2 - e * e; return Math.abs(v) > 6.4 || q < 0 ? -1 : 8 + 7 * Math.sqrt(q); }, 24, 0, y, 0, { top: MAT.white, wall: MAT.steel, hw: 22, hl: 6.4, shine: 0.25, tone: (u, v) => (Math.abs(u + 11) < 1.8 ? [214, 180, 74] : ((u + 90) % 7.4) < 0.8 ? -0.24 : Noise.at(u * 3 + y, v * 3) > 0.74 ? -0.2 : 0) });
      r.cyl(6, y, 2, 17, { top: MAT.steel });
    }
    r.box(6, 0, 4, 19, 17.4, { top: MAT.steel, tone: (u, v) => (((v + 90) % 3) < 1 ? -0.4 : 0) }); r.box(22.6, 0, 5, 7, 8, { top: YEL, wall: MAT.dark });
  }, { room: 96, lift: 4, fixed: true });
  SPR.hvShed = M(50, 76, r => {
    // an engine shed: brick walls, slate roof, a smoke vent along the ridge, two doors south
    r.gable(0, -1, 47, 70, 17, 30, { top: MAT.slate, wall: MAT.brick, tone: (u, v) => (Math.abs(v + 20) < 3 ? [214, 180, 74] : Math.abs(v - 13) < 6 && Math.abs(Math.abs(u) - 13) < 5 ? (((u + v + 90) % 4) < 1 ? -0.1 : [104, 128, 128]) : ribs(6, 0.12)(u, v) + blotch(0.3)(u, v)), face: (u, z, s) => (s === 2 && Math.abs(Math.abs(u) - 11.4) < 7.4 && z < 15 ? (z > 12.6 ? 0.2 : Math.abs(Math.abs(u) - 11.4) < 0.8 ? -0.2 : -0.8) : s === 2 ? seams(6, 5)(u, z) : windows(9, 5, 12, { w: 4.4 })(u, z, s)) });
    r.gable(0, -1, 9, 60, 32, 36, { top: MAT.tin, wall: MAT.dark, tone: ribs(6) }); for (const y of [-23, 1, 22]) r.cyl(0, y, 2.6, 41, { top: MAT.tar, wall: MAT.rusty });
    r.box(-27.6, 16, 8, 20, 9, { top: MAT.tin, wall: MAT.brick, tone: ribs(4) });
  }, { room: 130, lift: 7, fixed: true });
  SPR.hvAmmo = M(20, 92, r => {
    r.box(0, 0, 4, 90, 3.4, { top: MAT.dark });
    for (const y of [-30, 0, 30]) {
      for (const q of [-8, 8]) r.box(0, y + q, 14, 5, 4.6, { top: MAT.dark });
      r.vault(0, y, 16, 26, 13, 16, { top: REPB, wall: REPB, tone: (u, v) => (Math.abs(v) < 2 ? [214, 180, 74] : ((v + 90) % 5) < 0.9 ? -0.26 : 0.04), face: (u, z) => (Math.abs(u) < 3.4 && z < 12 ? -0.4 : ((u + 90) % 4) < 0.8 ? -0.2 : 0) }); r.box(0, y - 8, 4, 3, 17.4, { top: MAT.steel });
    }
  }, { lift: 4, fixed: true });
  SPR.hvTower = M(28, 28, r => {
    for (const x of [-7, 7]) for (const y of [-7, 7]) r.box(x, y, 2.4, 2.4, 22, { top: MAT.timber, wall: MAT.timber }); r.box(0, 0, 17, 1.6, 12, { top: MAT.timber }); r.box(0, 0, 1.6, 17, 12, { top: MAT.timber });
    r.cyl(0, 0, 12, 36, { top: MAT.dark, wall: MAT.steel, tone: () => 0, face: (u, z) => (z < 22 ? (Math.abs(Math.abs(u) - 8.6) < 1.5 ? 0.2 : Math.abs(z - 12) < 1 ? 0 : -0.8) : Math.abs(z - 25) < 0.8 || Math.abs(z - 33) < 0.8 ? -0.5 : ((u + 90) % 3.4) < 0.8 ? 0 : 0.3) }); r.cone(0, 0, 13, 43, { top: MAT.slate, wall: MAT.dark, tone: (u, v) => (ang(u, v, 6) < 0.16 ? [214, 180, 74] : spokes(12, 0.06, -0.24)(u, v)) }, 36);
    pipe(r, 0, 11, 24, 0, 18, 17, 3, { top: MAT.dark });
  }, { room: 92, lift: 13, fixed: true });
  SPR.hvRound = M(120, 100, r => {
    // a half ring of stalls round the turntable, its doors all facing in
    r.add((x, y) => { const v = y - 30, q = Math.hypot(x, v); return v > 0 || q > 56 || q < 26 ? -1 : 16 + 10 * (1 - Math.abs(q - 42) / 16); }, 66, 0, 0, 0, { top: MAT.slate, wall: MAT.brick, hw: 56, hl: 56, tone: (u, v) => {
      const y = v - 30, q = Math.hypot(u, y), k = ang(u, y, 20); if (k < 0.08 || k > 0.92) return -0.36; if (Math.abs(q - 42) < 1.2) return 0.3; if (Math.abs(q - 34) < 2.6 && Math.abs(k - 0.5) < 0.2) return [104, 128, 128]; if (q > 50 && q < 53 && Math.abs(u) < 24) return [214, 180, 74];
      return (((q + 90) % 4) < 0.8 ? -0.16 : 0) + blotch(0.34)(u, v); },
      face: (u, z) => (((u + 900) % 9.4) < 1.6 ? 0.1 : z < 13 ? -0.74 : -0.1) });
    for (let k = 0; k < 10; k++) { const a = Math.PI + (k + 0.5) / 10 * Math.PI; r.cyl(Math.cos(a) * 45, 30 + Math.sin(a) * 45, 2.4, 33, { top: MAT.tar, wall: MAT.rusty }); }
    both2(s => { r.box(s * 41, 32, 29, 4, 17, { top: MAT.brick, wall: MAT.brick, face: (u, z) => (z > 5 && z < 11 && Math.abs(((u + 90) % 9) - 4.5) < 2.4 ? GLS : 0) }); });
  }, { room: 190, roomW: 190, roomH: 160, lift: 6, fixed: true });

  // ---- Shieldwall: the generators and the Aegis ----
  SPR.swGen = M(36, 36, r => {
    r.box(0, 0, 32, 32, 3, { ...CON, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 13.6 ? stripes(6)(u, v) : blotch(0.3)(u, v)) });
    for (const x of [-11.4, 11.4]) for (const y of [-11.4, 11.4]) { r.box(x, y, 5, 5, 9, { top: MAT.steel }); r.cyl(x, y, 1.7, 15, { top: [CYANHI, CYANHI], wall: MAT.white }); }
    r.cyl(0, 0, 11, 11, { top: MAT.steel, wall: MAT.dark, tone: spokes(12, 0.1, -0.34) });
    for (const [q, z] of [[8.4, 14], [6.8, 17], [5.2, 20]]) r.cyl(0, 0, q, z, { top: [CYAN, CYAN], wall: MAT.dark });
    r.add((x, y) => { const q = (x * x + y * y) / 14; return q > 1 ? -1 : 20 + 5 * Math.sqrt(1 - q); }, 4, 0, 0, 0, { top: MAT.white, round: 4, shine: 0.3 }); r.box(0, 15, 14, 2.2, 6, { top: RED });
  }, { room: 74, lift: 5, fixed: true });
  SPR.swCore = M(66, 66, r => {
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; r.box(Math.sin(a) * 25, -Math.cos(a) * 25, 8.6, 11, 17, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.abs(u) < 1.4 ? CYAN : 0) }, a); r.box(Math.sin(a) * 20.6, -Math.cos(a) * 20.6, 5, 7, 23, { top: MAT.steel, wall: MAT.dark }, a); }
    r.ring(0, 0, 23, 17.4, 12, { top: MAT.steel, wall: MAT.dark });
    r.add((x, y) => { const q = Math.hypot(x, y) / 18.4; return q > 1 ? -1 : 12 + 20 * Math.sqrt(1 - q * q); }, 19, 0, 0, 0, { top: MAT.glass, wall: MAT.dark, round: 18.4, shine: 0.5, tone: (u, v) => {
      const q = Math.hypot(u + 5, v + 7); if (q < 4) return [236, 240, 226]; if (Math.abs(Math.hypot(u, v) - 11) < 0.8 || ang(u, v, 6) < 0.05) return [44, 68, 76];
      const k = clamp(1.1 - q / 24, 0, 1); return [44 + 120 * k, 76 + 120 * k, 88 + 122 * k]; } });
  }, { base: 2, lift: 8 });
  SPR.swNode = M(16, 18, r => {
    r.box(0, 0, 12, 14, 12, { top: HVY, wall: MAT.dark, tone: (u, v) => (v > 4 ? RED_TIN : Math.abs(u) > 4.6 ? 0.2 : 0) }); r.box(0, -1, 4.6, 9, 14.4, { top: [CYAN, CYANHI], wall: MAT.white }); r.box(0, -7.6, 8, 2, 10, { top: MAT.steel });
  }, { base: 2, lift: 4 });
  SPR.swNodeDead = M(16, 18, r0 => {
    const r = burnt(r0); r.box(0, 1, 12, 13, 9, { top: HVY }); r.box(-3, -4, 5, 8, 11, { top: MAT.steel }, 0.6);
    r0.cyl(1, 1, 2.4, 10, { top: [[104, 40, 24], [230, 130, 52]] }); r0.box(5, -5, 4, 2, 8, { top: [CYAN, CYAN] }, 0.7);
  }, { base: 2, lift: 3 });
  SPR.swBastion = M(470, 380, r => {
    const o8 = q => Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) * TAU / 8; return [Math.cos(a) * q, Math.sin(a) * q]; });
    const snow = (u, v) => { const q = Math.hypot(u, v), n = Noise.at(u * 0.6 + 80, v * 0.6 + 22) + (q > 154 ? 0.1 : 0); return n > 0.68 ? white(n - 0.1) : null; };
    poly(r, o8(186), 0, 0, 8, { ...CON, tone: (u, v) => snow(u, v) || blotch(0.3)(u, v), face: (u, z) => (((u + 900) % 12) < 1 ? -0.3 : 0) }, 3, 3);
    // the parapet, with its embrasures, and the floor inside: slabs, and a race for each ring of walls
    r.add((x, y) => { const a = Math.atan2(y, x), t = a / TAU * 8, k = (t - Math.round(t)) * TAU / 8, q = Math.hypot(x, y) * Math.cos(k); return q > 169 || q < 162 ? -1 : ((a / TAU * 72 + 72) % 1) < 0.7 ? 16 : 11; }, 190, 0, 0, 0, { ...CON, tone: (u, v) => snow(u, v) || blotch(0.2)(u, v), face: seams(14, 6) });
    r.cyl(0, 0, 161, 8.3, { top: MAT.concrete, tone: (u, v) => {
      const q = Math.hypot(u, v), s = snow(u, v);
      for (const R of [150, 108, 68]) { const e = Math.abs(q - R); if (e < 1.6) return [44, 58, 64]; if (e < 5) return ang(u, v, Math.round(R * 0.8)) < 0.3 ? 0.2 : -0.36; if (e < 6.4) return -0.6; }
      if (q < 46 && q > 39) return ang(u, v, 24) < 0.5 ? AMB : BLK;
      if (s) return s; const a = ang(u, v, 16), w = 1.4 / (q * TAU / 16);
      return (a < w || a > 1 - w ? -0.24 : 0) + (Math.abs(q - 88) < 0.7 || Math.abs(q - 129) < 0.7 ? -0.2 : 0) + blotch(0.3)(u, v) - 0.06; } });
    r.ring(0, 0, 39, 34, 12, { top: MAT.steel, wall: MAT.dark, tone: spokes(16, 0.1, -0.3) }); r.cyl(0, 0, 34, 4, { top: MAT.dark, tone: spokes(8, 0.06, 0.3) });
    // power lines in from the edge, and a stair and ramp south
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; pipe(r, Math.cos(a) * 40, Math.sin(a) * 40, 9, Math.cos(a) * 160, Math.sin(a) * 160, 9, 4, { top: MAT.dark, tone: u => (((u + 300) % 12) < 2 ? CYAN : 0) }); }
    r.add((x, y) => (Math.abs(x) > 14 || y < 160 || y > 192 ? -1 : 8.4 - Math.max(0, y - 170) * 0.36), 194, 0, 0, 0, { ...CON, hw: 14, hl: 192, tone: (u, v) => (Math.abs(u) > 11.6 ? stripes(6)(u, v) : ((v + 90) % 6) < 1 ? -0.3 : 0) }, { box: [-15, 159, 15, 193] });
    // the flank guns' towers, out on their causeways
    both2(s => { r.box(s * 184, 40, 24, 18, 8, { ...CON, tone: snowy(blotch(0.3), 0.6) }); poly(r, OCT(25, 14), s * 205, 40, 13, { ...CON, tone: snowy(blotch(0.3), 0.6), face: seams(10, 6) }, 3, 3); r.ring(s * 205, 40, 18, 15, 16, CON); r.cyl(s * 205, 40, 15, 13.3, { top: MAT.dark, tone: spokes(12, 0.08, 0.3) }); });
    for (const [x, y, w, l, z] of [[-92, -142, 26, 13, 17], [92, -142, 26, 13, 17], [-142, -92, 13, 26, 17], [142, -92, 13, 26, 17]]) r.box(x, y, w, l, z, { top: MAT.tar, wall: MAT.concrete, tone: snowy(null, 0.5), face: windows(8, 9, 13, { w: 3 }) });
  }, { room: 500, roomW: 500, roomH: 410, lift: 4, fixed: true, ss: 3 });

  // ---- Prototype: the lines and the main substation ----
  SPR.ptPylon = M(30, 18, r => {
    for (const x of [-6.6, 6.6]) for (const y of [-6.6, 6.6]) { r.box(x, y, 4, 4, 2.4, CON); for (let k = 0; k < 5; k++) { const t = k / 5; r.box(x * (1 - t * 0.8), y * (1 - t * 0.8), 2.2, 2.2, 8 + k * 7.4, { top: MAT.steel, wall: MAT.steel }); } }
    for (const [w, z] of [[12, 13], [8, 24]]) { beam(r, 0, 0, w, 1.6, z); beam(r, 0, 0, 1.6, w, z); }
    r.box(0, 0, 3.4, 3.4, 44, { top: MAT.steel }); beam(r, 0, 0, 28, 3.6, 40, u => (((u + 90) % 4) < 1.2 ? -0.4 : 0.2));
    for (const x of [-12, 0, 12]) r.cyl(x, 0, 1.9, 43, { top: [CYANHI, CYANHI], open: true });
  }, { room: 96, lift: 17, fixed: true });
  SPR.ptSub = M(132, 96, r => {
    r.box(0, 0, 130, 94, 1.6, { top: MAT.slag, wall: MAT.concrete, tone: (u, v) => (Math.abs(v - 31) < 5 || Math.abs(u) < 5 && v > 0 ? 0.24 : speck(0.4)(u, v)) });
    r.add((x, y) => { const q = Math.max(Math.abs(x) - 64, Math.abs(y) - 46); return q > 0 || q < -1.6 || (y > 40 && Math.abs(x) < 9) ? -1 : ((x + y + 900) % 10) < 1.8 ? 9 : 7; }, 80, 0, 0, 0, { top: MAT.steel, wall: MAT.steel, open: true, face: (u, z) => (((u + z + 90) % 3) < 1.2 ? 0.1 : -0.6) });
    // the switch gantries and busbars along the north
    for (const y of [-38, -18]) { for (const x of [-56, -20, 20, 56]) r.box(x, y, 3, 3, 27, { top: MAT.steel }); beam(r, 0, y, 114, 3.4, 29, u => (((u + 300) % 4) < 1.2 ? -0.4 : 0.1)); for (const x of [-46, -40, -34, -6, 0, 6, 34, 40, 46]) r.cyl(x, y, 1.7, 33, { top: [CYANHI, CYANHI], open: true }); }
    for (const x of [-46, -40, -34, -6, 0, 6, 34, 40, 46]) pipe(r, x, -40, 32, x, -4, 25, 1.4, { top: MAT.dark });
    for (const x of [-40, 0, 40]) {
      r.box(x, 9, 32, 34, 3, { ...CON }); slab(r, x, 9, 25, 27, 20, 4, 3, { top: HVY, wall: MAT.steel, tone: (u, v) => rivets(6, 6)(u, v) + (Math.abs(v - 8) < 1.4 ? -0.3 : 0), face: (u, z) => (((u + 90) % 4) < 1.6 ? -0.44 : 0.06) });
      both2(s => r.box(x + s * 14.4, 9, 4, 23, 16, { top: MAT.steel, tone: (u, v) => (((v + 90) % 3) < 1.3 ? -0.6 : 0.1) })); r.add((u, v) => (Math.abs(u) > 9 || Math.abs(v) > 2.8 ? -1 : 24 + Math.sqrt(7.84 - v * v)), 10, x, 17, 0, { top: MAT.steel, hw: 9, hl: 3 }); for (const q of [-6, 0, 6]) insulator(r, x + q, 1, 19, 2, 2.4);
    }
    r.box(0, 37, 50, 14, 14, { top: MAT.tar, wall: MAT.brick, tone: (u, v) => (Math.max(Math.abs(u) - 18, Math.abs(v)) > 5.4 ? 0.4 : 0), face: windows(8, 5, 10) }); r.box(0, 43.6, 48, 2, 14.4, { top: RED }); r.box(18, 36, 6, 6, 18, { top: MAT.steel });
  }, { room: 190, roomW: 180, roomH: 140, lift: 5, fixed: true });

  // ---- Aurora: the Tann range ----
  SPR.auLab = M(56, 38, r => {
    r.box(0, 0, 54, 34, 14, { top: MAT.white, wall: MAT.concrete, tone: (u, v) => (Math.max(Math.abs(u) - 10, Math.abs(v)) > 15.4 ? 0.16 : ((u + 90) % 9) < 0.8 ? -0.16 : -0.14 + blotch(0.2)(u, v)), face: (u, z, s) => (z > 6 && z < 10.6 ? (((u + 90) % 6) < 1 ? 0 : [84, 120, 128]) : 0) });
    r.box(14, -3, 21, 23, 20, { top: MAT.tar, wall: MAT.concrete, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v) - 1) > 9 ? 0.4 : 0), face: windows(6, 14, 18, { w: 3 }) });
    for (const y of [-8, -2, 4]) r.box(14, y, 14, 3.4, 22.4, { top: [CYAN, CYANHI], wall: MAT.steel });
    r.cyl(-13, -3, 9, 17, { top: MAT.steel, wall: MAT.concrete }); r.add((x, y) => { const q = Math.hypot(x, y); return q > 9.6 ? -1 : 17 + q * q * 0.07; }, 10, -13, -3, 0, { top: MAT.white, wall: MAT.steel, round: 10, tone: (u, v) => (Math.hypot(u, v) < 1.6 ? BLK : spokes(8, 0.04, -0.2)(u, v)) }); r.box(-13, -3, 1.4, 1.4, 27, { top: MAT.steel });
    r.box(0, 16.6, 52, 2, 14.6, { top: RED }); r.box(-2, 10, 7, 6, 17, { top: MAT.steel, tone: (u, v) => (((v + 90) % 2.6) < 1.1 ? -0.5 : 0) }); r.box(-20, 10, 5, 5, 16.4, { top: MAT.steel });
  }, { room: 100, lift: 6, fixed: true });
  SPR.auHangar = M(64, 48, r => {
    r.box(0, 19, 62, 12, 1.2, { ...CON, tone: (u, v) => (Math.abs(v) < 0.8 ? AMB : blotch(0.3)(u, v)) });
    r.vault(0, -3, 60, 38, 9, 25, { top: MAT.hangar, wall: MAT.steel, tone: (u, v) => (v < -15 ? RED_TIN : Math.abs(u) < 2 ? CYAN : ribs(5, 0.18)(u, v) + blotch(0.24)(u, v)), face: (u, z, s) => (s === 2 && Math.abs(u) < 23 && z < 19 - u * u * 0.014 ? (z < 2.4 ? AMB : ((u + 90) % 9.2) < 1 ? 0.2 : -0.3) : 0) });
    both2(s => { r.box(s * 27, 15.6, 5, 5, 17, { ...CON }); r.box(s * 21, -14, 7, 7, 24, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 2.4 ? -0.7 : 0) }); });
  }, { room: 116, lift: 5, fixed: true });
  SPR.auRelay = M(28, 28, r => {
    poly(r, OCT(12.6, 6), 0, 0, 3, { ...CON, tone: blotch(0.3) }); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; r.box(Math.cos(a) * 9, Math.sin(a) * 9, 4, 4, 10, { top: MAT.steel }, a); r.cyl(Math.cos(a) * 9, Math.sin(a) * 9, 1.6, 15, { top: [CYANHI, CYANHI], wall: MAT.white }); }
    r.cyl(0, 0, 6.6, 9, { top: MAT.steel, wall: MAT.dark, tone: spokes(8, 0.1, -0.3) }); insulator(r, 0, 0, 9, 3, 4.6, CYAN); both2(s => r.box(s * 11, 0, 3, 5, 6, { top: RED }));
  }, { room: 74, lift: 5, fixed: true });
  SPR.auArcTower = M(30, 32, r => {
    r.box(0, 6, 25, 22, 3, { ...CON, tone: (u, v) => (Math.max(Math.abs(u) - 1.4, Math.abs(v)) > 9 ? stripes(5)(u, v) : blotch(0.3)(u, v)) });
    for (const x of [-8.6, 8.6]) for (const y of [-7, 7]) for (let k = 0; k < 4; k++) { const t = k / 4; r.box(x * (1 - t * 0.74), 6 + y * (1 - t * 0.74), 2.4, 2.4, 9 + k * 6, { top: MAT.steel, wall: MAT.steel }); }
    for (const [w, z] of [[13, 14], [8, 22]]) { beam(r, 0, 6, w, 1.8, z); beam(r, 0, 6, 1.8, w * 0.8, z); } r.box(0, 6, 8, 8, 28, { top: MAT.dark });
    insulator(r, 0, 6, 27, 3, 5.4);
  }, { room: 90, lift: 1, fixed: true });
  const auPlinth = r => poly(r, [[-10, -4], [0, -10], [10, -4], [10, 6], [0, 11], [-10, 6]], 0, 2, 6, { ...CON, tone: (u, v) => (Math.hypot(u, v) > 7.6 ? (ang(u, v, 12) < 0.5 ? AMB : BLK) : blotch(0.3)(u, v)) }, 1.6, 1.6);
  SPR.auNode = M(24, 26, r => { auPlinth(r); r.cyl(0, 2, 6, 11, { top: MAT.steel, wall: MAT.dark }); insulator(r, 0, 2, 11, 3, 4.8); r.box(0, 11, 11, 2, 8, { top: RED }); }, { room: 72, lift: 1, fixed: true });
  SPR.auNodeDead = M(24, 26, r0 => {
    const r = burnt(r0); auPlinth(r); r.cyl(0, 2, 6, 10, { top: MAT.steel }); r0.cyl(0, 2, 2.6, 10.6, { top: [[104, 40, 24], [230, 130, 52]] });
    for (const [x, y, q] of [[8, 4, 3.8], [12, 7, 3.2], [-9, -4, 3]]) r0.cyl(x, y, q, 7, { top: MAT.white, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) < 1.4 ? -0.6 : speck(0.5)(u, v)) });
  }, { room: 60, lift: 1, steps: 24, swing: [0, 0.1] });
  const carriage = r => {
    // bogies on the two rails, armor sloped up to the gun pads and the emitter's collar
    both2(s => { r.box(s * 42, 1, 19, 27, 9, { top: MAT.dark, tone: (u, v) => (s * u > 6.6 ? stripes(6)(u, v) : 0) }); for (const y of [-7, 8]) for (const x of [-5, 4]) r.cyl(s * 42 + x, y, 3.6, 11, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 1.5 ? -0.6 : 0) }); });
    poly(r, [[-24, -25], [24, -25], [44, -17], [49, 9], [37, 23], [-37, 23], [-49, 9], [-44, -17]], 0, 0, 17, { top: HVY, wall: MAT.steel, tone: (u, v) => rivets(8, 7)(u, v) + (Math.abs(Math.abs(u) - 28) < 0.8 || Math.abs(v - 5) < 0.7 ? -0.34 : 0) + blotch(0.26)(u, v), face: seams(9, 7) }, 5, 5);
    both2(s => { r.cyl(s * 38, -6, 12, 18.6, { top: MAT.steel, wall: HVY, tone: spokes(14, 0.1, -0.3) }); r.cyl(s * 38, -6, 8, 18.8, { top: MAT.dark }); r.box(s * 25.4, 12, 6, 12, 21, { top: MAT.steel, tone: (u, v) => (((v + 90) % 3) < 1.3 ? -0.6 : 0) }); });
    // the capacitor bank, the collar with its coils
    r.box(0, 13.4, 43, 13, 19, { top: MAT.dark, wall: MAT.steel }); for (let k = 0; k < 6; k++) r.box(-21 + k * 8.4, 13.4, 5.6, 8.6, 21, { top: [[79, 113, 131], CYAN], wall: MAT.steel });
    r.ring(0, -10, 16, 11, 22, { top: MAT.steel, wall: HVY, tone: (u, v) => (ang(u, v, 16) < 0.34 ? [199, 154, 46] : 0) }); r.cyl(0, -10, 11, 12, { top: MAT.dark });
    r.box(0, 22, 66, 2.4, 14, { top: RED }); both2(s => pipe(r, s * 14, 8, 20, s * 13, -6, 22, 3.4, { top: MAT.slateRep }));
  };
  SPR.auCarriage = M(104, 52, carriage, { room: 150, lift: 7, steps: 96, ss: 4 });
  const counter = wreck => r0 => {
    const r = wreck ? burnt(r0) : r0;
    both2(s => { r.box(s * 28, 0, 17, 23, 8, { top: MAT.dark }); for (const y of [-7, 7]) r.cyl(s * 31, y, 3.6, 10, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 1.5 ? -0.6 : 0) }); });
    poly(r, [[-26, -17], [26, -17], [33, -11], [33, 14], [-33, 14], [-33, -11]], 0, 0, 16, { top: HVY, wall: MAT.steel, tone: (u, v) => (((u + 900) % 8) < 1.1 ? -0.34 : rivets(8, 7)(u, v)) }, 4, 4);
    both2(s => { r.cyl(s * 17, 0, 7, 19, { top: MAT.steel, wall: MAT.dark }); r.cyl(s * 17, 0, 5, 21, { top: [CYAN, CYAN], wall: MAT.dark, tone: (u, v) => (Math.abs(Math.hypot(u, v) - 3) < 0.7 ? [44, 68, 76] : 0) }); });
    r.ring(0, -12, 8.6, 5.4, 20, { top: MAT.steel, wall: HVY }); r.cyl(0, -12, 5.4, 18, { top: wreck ? MAT.dark : [CYAN, CYANHI] }); r.box(0, 13, 62, 2.2, 14, { top: RED });
    if (wreck) { r0.cyl(-4, 1, 4, 15, { top: [[104, 40, 24], [230, 130, 52]], tone: speck(0.8) }); for (const [x, y, a] of [[8, -4, 0.7], [-15, 6, -0.5]]) r0.box(x, y, 10, 5, 17, { top: MAT.rusty }, a); }
  };
  SPR.auCounter = M(72, 38, counter(false), { room: 112, lift: 7, steps: 96 }); SPR.auCounterWreck = M(72, 38, counter(true), { room: 112, lift: 6, steps: 96 });
  SPR.auGun = M(26, 38, r => {
    both2(s => barrel(r, s * 4, -4, -17, 3.2, 25, { brake: 3.4 })); poly(r, OCT(9.4, 5), 0, 1, 28, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 3 && v < 5.4 ? RED_TIN : rivets(5, 5)(u, v)) }, 3, 3); r.box(0, 0, 7, 4, 30, { top: MAT.steel, tone: (u, v) => (v < -0.6 ? GLS : 0) });
  }, { base: 19, lift: 9 });
  SPR.auGunWreck = M(26, 38, r0 => {
    const r = burnt(r0); r.box(-6, -8, 3.6, 12, 22, { top: MAT.dark }, -0.5); r.box(4.6, -5, 3.6, 8, 23, { top: MAT.dark }, 0.2); poly(r, OCT(9.4, 5), 0, 1, 26, { top: HVY }, 4, 6); r0.cyl(-1, 1, 3, 24, { top: [[104, 40, 24], [230, 130, 52]] });
  }, { base: 19, lift: 8 });
  SPR.auLens = M(26, 44, r => {
    r.cyl(0, 6, 10.6, 25, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) > 8.4 ? (ang(u, v, 12) < 0.5 ? 0.24 : -0.3) : rivets(5, 5)(u, v)) });
    r.add((x, y) => { const w = 6 + (y - 2) * 0.05; return y < -14 || y > 3 || Math.abs(x) > w ? -1 : 24 + Math.sqrt(w * w - x * x) * 0.9; }, 16, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 6, hl: 14, shine: 0.2 });
    for (const y of [-11.4, -7.4, -3.4]) r.box(0, y, 17, 2.2, 31, { top: MAT.dark, wall: MAT.dark }); r.box(0, 1.4, 13, 2, 31.6, { top: YEL });
    r.cyl(0, 6, 4.4, 28, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 2 ? [239, 176, 85] : 0) });
    r.add((x, y) => { const q = (x * x + y * y) / 26; return q > 1 ? -1 : 26 + 6 * Math.sqrt(1 - q); }, 6, 0, -15, 0, { top: MAT.white, wall: MAT.glass, round: 5, shine: 0.4, tone: (u, v) => (Math.hypot(u + 1.4, v + 1.4) < 2 ? [255, 246, 214] : CYANHI) });
  }, { base: 18, lift: 11, steps: 96 });
}
