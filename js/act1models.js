'use strict';
// ---------------------------------------------------------------------------
// Act I's own units as models (see models.js): the Republic's ground forces,
// the guns and boats of the river line, and the night anchorage's ships.
// They stand in for the flat drawings in act1art.js. A ship's hull carries
// the wreckage under each of its parts, so shooting one off uncovers it.
// ---------------------------------------------------------------------------

function buildAct1Models() {
  const M = (w, h, make, o) => new ModelSprite(w, h, make, o);
  const REPB = MAT.slateRep, YEL = MAT.repYellow, OLV = MAT.oliveHi, RED = [RED_TIN, RED_TIN];
  const st = { top: MAT.tin, wall: MAT.steel, tone: speck(0.14) };
  const planks = (p, s = 0.14) => (u, v) => (((v + 900) % p) < 1.2 ? -s : 0) + (Noise.at(u * 2 + 40, v * 2 + 90) - 0.5) * 0.24;
  // one sandbag round a pit
  const bag = (r, x, y, a, z = 3, i = 0) => r.add((u, v) => { const q = (u / 4) ** 2 + (v / 2.9) ** 2; return q > 1 ? -1 : z + 2.4 * Math.sqrt(1 - q); }, 5, x, y, a, { top: MAT.sandbag, tone: () => (i % 3 - 1) * 0.07, round: 3 });
  const pit = (r, n, rx, ry, oy, gap) => {
    r.cyl(0, oy, Math.min(rx, ry) - 2, 1.2, { top: MAT.soil, tone: speck(0.4) });
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const a = (i + k * 0.5) / n * TAU;
      if (gap && Math.abs(angleDiff(a, gap[0])) < gap[1] - k * 0.12) continue;
      bag(r, Math.sin(a) * (rx - k * 0.8), oy - Math.cos(a) * (ry - k * 0.8), a, 3 + k * 3, i);
    }
  };
  const helmet = (r, x, y, z = 6) => r.add((u, v) => { const q = (u * u + v * v) / 4.6; return q > 1 ? -1 : z + 2 * Math.sqrt(1 - q); }, 3, x, y, 0, { top: REPB, round: 2, tone: () => 0.16 });

  // ---- the Republic's ground forces ----
  SPR.rtank = M(30, 38, r => { tankModel(REPB)(r); r.box(0, 10.4, 14, 3, 11, { top: YEL }); });
  SPR.rtankTurret = M(18, 40, r => { turretModel(REPB, 7, 17)(r); r.box(0, 5, 4.4, 3.4, 16.6, { top: YEL }); }, { base: 8 });
  SPR.rtruck = M(20, 38, r => {
    r.box(0, 0, 13, 32, 4, { top: MAT.dark });
    for (const s of [-1, 1]) for (const y of [-11, 6, 12]) r.box(s * 6.6, y, 2.4, 5.4, 5, { top: MAT.tar });
    r.box(0, -14.5, 11, 5, 8, { top: REPB }); r.box(0, -9.5, 13, 7, 13, { top: REPB, wall: MAT.glass, tone: (u, v) => (v < -1.6 ? [120, 156, 162] : 0) });
    r.vault(0, 5.4, 14, 22, 10, 16, { top: REPB, tone: (u, v) => (Math.abs(v + 1) < 2 ? [214, 180, 74] : ((v + 90) % 5.4) < 1 ? -0.2 : 0.06) });
  });
  // anti-tank gun: the pit is open to the west, where the enemy is
  SPR.rgunPit = M(42, 42, r => { pit(r, 15, 15.6, 15.6, 0, [-Math.PI / 2, 0.5]); r.box(9, 8, 4.4, 4.4, 3, { top: YEL }); r.box(7, -8, 5, 6, 4, { top: MAT.timber, tone: speck(0.3) }); });
  SPR.rgun = M(20, 50, r => {
    r.box(0, -13, 2.4, 19, 9, { top: MAT.steel, wall: MAT.dark }); r.box(0, -21.6, 3.8, 3, 9.4, { top: MAT.dark });
    r.box(0, -3.4, 16, 2.4, 11, { top: REPB }); r.box(0, 0, 5, 8, 8, { top: REPB });
    for (const s of [-1, 1]) { r.box(s * 4.6, 5, 2, 12, 5, { top: REPB }, s * -0.42); r.box(s * 7, 0, 2, 6, 7, { top: MAT.tar }); }
  }, { base: 4 });
  // a strongpoint in the trench: a bay with a parapet and a gun slit to the west
  SPR.rtrench = M(34, 62, r => {
    r.add((x, y) => (Math.abs(x) > 13 - Math.max(0, Math.abs(y) - 22) * 0.7 || Math.abs(y) > 29 ? -1 : 0.4), 33, 0, 0, 0, { top: MAT.soil, tone: (u, v) => speck(0.4)(u, v) + 0.28 });
    r.add((x, y) => (Math.abs(x + 0.5) > (Math.abs(y) > 23 ? 3 : 5) || Math.abs(y) > 29 ? -1 : 0.6), 33, 0, 0, 0, { top: MAT.tar, tone: (u, v) => (u > 1.6 ? 0.55 : ((v + 90) % 4) < 1.4 ? 0.1 : -0.1) });
    for (let i = 0; i < 7; i++) for (let k = 0; k < 2; k++) if (i !== 3 || !k) bag(r, -8.6 + k * 1.4, -23 + i * 7.4 + k * 3, Math.PI / 2, 2.6 + k * 3.2, i);
    for (let i = 0; i < 4; i++) bag(r, 8.4, -18 + i * 11.6, Math.PI / 2, 1.6, i);
    r.box(-8, 3, 12, 1.8, 7.6, { top: MAT.steel, wall: MAT.dark }); r.box(-1, 3, 5, 4, 7, { top: MAT.dark });
    for (const [x, y] of [[-2, -19], [-1, -10], [1, 6], [-2, 14], [0, 22]]) helmet(r, x, y);
    r.box(7, -25, 5, 5, 2.4, { top: YEL });
  }, { room: 78 });
  SPR.paraSquad = M(40, 30, r => {
    r.mound(-3, 2, 12, 2.4, { top: MAT.soil, tone: speck(0.4) }, { seed: 2, rough: 0.2, squash: 0.76 }); r.add((x, y) => ((x / 8) ** 2 + (y / 4.6) ** 2 > 1 ? -1 : 2.6), 9, -3, 2, 0, { top: MAT.tar, tone: speck(0.4) });
    for (const [x, y] of [[-8, 1], [-3, -1.6], [2, 3]]) helmet(r, x, y, 4);
    r.box(-9, -3, 8, 1.6, 6, { top: MAT.steel, wall: MAT.dark }, -0.5);
    r.mound(12, -4, 7.6, 4, { top: MAT.silk, tone: (u, v) => (((u * 1.4 + v + 90) % 4) < 1.2 ? -0.22 : 0.04) }, { seed: 4, rough: 0.4, squash: 1.2, pow: 0.4 });
    r.box(-15, -9, 4, 4, 2, { top: YEL });
  });

  // ---- the river line ----
  SPR.howBase = M(42, 40, r => { pit(r, 16, 17, 16, 1, [0, 0.52]); for (const [x, y] of [[-10, 10], [-4, 12.6]]) r.box(x, y, 5.4, 4, 4, { top: MAT.redPaint }); r.box(9, 9, 6, 5, 3.6, { top: MAT.timber, tone: speck(0.3) }); });
  SPR.howGun = M(22, 66, r => {
    r.box(0, -17, 3.6, 28, 14, { top: MAT.steel, wall: MAT.dark }); r.box(0, -30.4, 6, 4, 14.6, { top: MAT.dark }); r.box(0, -7, 5.4, 9, 14.4, { top: OLV });
    r.box(0, -3.6, 19, 2.6, 15, { top: OLV }); r.box(0, 1, 7, 9, 11, { top: OLV }); r.box(0, -3.4, 7, 2.4, 15.4, { top: RED });
    for (const s of [-1, 1]) { r.box(s * 6, 9, 2.6, 17, 5, { top: OLV }, s * -0.42); r.box(s * 9.4, 0, 2.6, 9, 9, { top: MAT.tar }); }
  }, { base: 4 });
  SPR.pontoon = M(122, 26, r => {
    for (const x of [-48, -24, 0, 24, 48]) r.add((u, v) => (Math.abs(u) > 8 * Math.min(1, Math.sqrt(Math.max(0, 11.6 - Math.abs(v)) / 5)) || Math.abs(v) > 11.6 ? -1 : 5 - (Math.abs(u) < 5.4 && Math.abs(v) < 8.6 ? 1.6 : 0)), 15, x, 0, 0, { top: MAT.olive, wall: MAT.dark, hw: 8, hl: 11.6 });
    r.box(0, 0, 118, 12, 7.4, { top: MAT.timber, wall: MAT.dark, tone: (u, v) => (((u + 300) % 6) < 1.4 ? -0.34 : 0) + speck(0.3)(u, v) + 0.1 });
    for (const s of [-1, 1]) { r.box(0, s * 5.6, 118, 1.6, 9, { top: MAT.sandy }); r.box(s * 57, 0, 4, 13, 9.4, { top: MAT.redPaint }); }
  }, { water: true, roomW: 132, roomH: 44 });
  SPR.aboat = M(16, 34, r => {
    const f = hullShape([[0, -16], [4.6, -11], [6.6, 2], [6.2, 14.6]]), g = hullShape([[0, -16], [4.6, -11], [6.6, 2], [6.2, 14.6]], 1.7);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 5), 18, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 6.6, hl: 16 }); r.add((x, y) => (g(x, y) < 0 || y > 13 ? -1 : 5.2), 18, 0, 0, 0, { top: MAT.dark });
    for (const y of [-6, -0.6, 5]) for (const s of [-1, 1]) r.add((u, v) => (u * u + v * v > 4 ? -1 : 8 + Math.sqrt(Math.max(0, 4 - u * u - v * v)) * 0.6), 3, s * 2.7, y, 0, { top: OLV, round: 2 });
    r.box(0, 11, 6, 4, 8, { top: RED });
  }, { water: true });

  // the monitor Bulwark: a low armoured raft. Under each gun house, a scorched barbette.
  const barbette = (r, x, y, q, z) => { r.cyl(x, y, q, z, { top: MAT.steel, wall: MAT.dark }); r.cyl(x, y, q - 2.4, z + 0.2, { top: MAT.tar, tone: (u, v) => (Noise.at(u * 5 + x, v * 5 + y) > 0.62 ? [122, 60, 30] : speck(0.7)(u, v)) }); };
  SPR.monitor = M(72, 232, r => {
    const H = [[0, -113], [8, -108], [16, -100], [25, -82], [31, -58], [34, -20], [34, 70], [31, 98], [22, 111], [10, 114]], f = hullShape(H), g = hullShape(H, 4);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 8 + Math.max(0, -y - 70) * 0.07), 116, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 34, hl: 114, tone: (u, v) => (((v + 400) % 16) < 2 ? 0.2 : 0) });
    r.add((x, y) => (g(x, y) < 0 ? -1 : 9.4 + Math.max(0, -y - 70) * 0.07), 116, 0, 0, 0, { top: MAT.hangar, tone: (u, v) => (((v + 400) % 12) < 1.3 ? -0.18 : 0) + (Math.abs(u) < 0.8 ? -0.1 : 0) + blotch(0.34)(u, v) });
    // sloped armour down both sides of the casemate, with rust under the scuppers
    for (const s of [-1, 1]) r.add((x, y) => (Math.abs(y) > 46 || Math.abs(x) > 4.5 ? -1 : 14 - (x * s + 4.5) * 0.5), 47, s * 25, 6, 0, { top: MAT.steel, hw: 4.5, hl: 46, tone: (u, v) => (((v + 90) % 15) < 1.2 ? -0.24 : Noise.at(u * 6, v * 1.4 + 30) > 0.74 ? [126, 72, 44] : 0) });
    r.add((x, y) => { const q = Math.max(Math.abs(x) / 20, Math.abs(y) / 21, (Math.abs(x) / 20 + Math.abs(y) / 21) / 1.6); return q > 1 ? -1 : 11 + 8 * Math.min(1, (1 - q) * 4); }, 30, 0, 2, 0, { top: MAT.heavy, hw: 20, hl: 21, tone: blotch(0.3) });
    r.box(0, 2, 18, 22, 19.4, { top: MAT.tar, tone: (u, v) => (Noise.at(u * 5 + 3, v * 5) > 0.6 ? [122, 60, 30] : speck(0.7)(u, v)) });
    // conning tower, funnel with its red band, ventilators
    r.box(0, -32, 17, 11, 21, { top: MAT.heavy, wall: MAT.steel, face: (u, z) => (z > 15 && z < 18 ? [30, 40, 44] : 0) }); r.box(0, -32, 10, 6, 25, { top: MAT.tin }); r.box(0, -30, 1.8, 1.8, 40, { top: MAT.steel });
    r.add((x, y) => ((x / 8) ** 2 + (y / 9.6) ** 2 <= 1 ? 27 : -1), 11, 0, 37, 0, { top: MAT.steel, wall: MAT.steel, round: 9, face: (u, z) => (z > 17 && z < 22 ? RED_TIN : 0) });
    r.add((x, y) => ((x / 5.6) ** 2 + (y / 7.2) ** 2 <= 1 ? 27.3 : -1), 9, 0, 37, 0, { top: MAT.tar });
    for (const s of [-1, 1]) { r.tank(s * 12, 27, 2.6, 15, 2, { top: MAT.tin }, true); r.box(s * 15, -84, 1.4, 14, 11, { top: MAT.dark }, s * -0.36); r.box(s * 27, 88, 3, 9, 12, { top: MAT.white }); }
    barbette(r, 0, -64, 17, 13); barbette(r, 0, 70, 17, 13);
    for (const y of [-38, 46]) for (const s of [-1, 1]) barbette(r, s * 20, y, 7.4, 15);
    r.box(0, 100, 20, 4, 11, { top: RED });
  }, { water: true, roomW: 82, roomH: 244, lift: 3 });
  SPR.monTurret = M(32, 74, r => {
    for (const s of [-1, 1]) { r.box(s * 5, -21, 4, 26, 19, { top: MAT.steel, wall: MAT.dark }); r.box(s * 5, -34, 5.8, 4, 19.6, { top: MAT.dark }); r.box(s * 5, -13, 5.6, 6, 19.4, { top: MAT.heavy }); }
    r.add((x, y) => { const w = y < -8 ? 10 + (y + 15) * 0.55 : 14 - Math.max(0, y - 8) * 0.6; return Math.abs(x) > w || y < -15 || y > 15 ? -1 : 23 - Math.max(0, -y - 6) * 0.7; }, 22, 0, 0, 0, { top: MAT.heavy, wall: MAT.steel, hw: 14, hl: 15, tone: (u, v) => blotch(0.24)(u, v) + (Math.abs(Math.abs(u) - 8) < 0.6 ? -0.16 : 0) });
    r.box(0, 11, 19, 3.4, 23.6, { top: RED }); r.cyl(-5, 2, 3.4, 26, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 1.8 ? -0.4 : 0.1) }); r.box(6, 1, 5, 6, 25, { top: MAT.steel });
  }, { base: 14 });
  SPR.rocketRack = M(24, 28, r => {
    r.add((x, y) => (Math.abs(x) > 10 || Math.abs(y) > 12 ? -1 : 24 - y * 0.16), 17, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 10, hl: 12, tone: (u, v) => { const a = ((u + 8.2) % 5.5) - 2.7, b = ((v + 9.6) % 6) - 3; return v < 8 && Math.abs(u) < 8.4 && a * a + b * b < 4.2 ? (a * a + b * b < 1.2 ? RED_TIN : -0.7) : v > 9 ? RED_TIN : 0.06; } });
  }, { base: 16 });

  // ---- the anchorage ----
  SPR.freighter = M(60, 214, r => {
    const H = [[0, -105], [7, -98], [15, -86], [23, -66], [27, -40], [28, -8], [28, 80], [25, 95], [17, 103], [8, 105]], f = hullShape(H), g = hullShape(H, 2.6), z = y => 11 + Math.max(0, -y - 62) * 0.13 + Math.max(0, y - 84) * 0.1;
    r.add((x, y) => (f(x, y) < 0 ? -1 : z(y) + 1.6), 108, 0, 0, 0, { top: MAT.rusty, wall: MAT.rusty, hw: 28, hl: 105, face: (u, h) => (h < 4 ? [92, 44, 32] : 0) });
    r.add((x, y) => (g(x, y) < 0 ? -1 : z(y) + (Math.abs(y + 2) < 68 && Math.abs(x) < 23 ? 0 : 1.7)), 108, 0, 0, 0, { top: MAT.deck, tone: (u, v) => planks(6, 0.12)(u, v) + (Math.abs(v + 2) < 68 && Math.abs(u) < 23 ? -0.12 : 0) + (Noise.at(u * 3 + 8, v * 3) > 0.7 ? -0.16 : 0) });
    // hatches: two sheeted, one open on crates, one with lorries on it
    const hatch = (y, i) => {
      r.box(0, y, 31, 23, 16, { top: MAT.steel, wall: MAT.rusty });
      if (i % 2 === 0) r.box(0, y, 27, 19, 16.8, { top: MAT.canvas, tone: (u, v) => (((u + 100) % 5.4) < 1 ? -0.24 : 0) + (Math.abs(v) < 0.8 ? -0.2 : 0) });
      else { r.box(0, y, 27, 19, 16.3, { top: MAT.tar }); for (let k = 0; k < 8; k++) r.box(-10 + (k % 4) * 6.7, y - 4.6 + (k >> 2) * 9, 5.6, 7.4, 17 + (k * 7 % 5), { top: k % 3 ? MAT.timber : OLV, tone: speck(0.2) }); }
    };
    [-49, -17, 15, 47].forEach(hatch);
    // masts between the holds, each with two booms
    for (const y of [-33, 31]) { r.box(0, y, 21, 3, 22, { top: MAT.tin, wall: MAT.steel }); r.cyl(0, y, 2, 50, { top: MAT.tin, wall: MAT.steel }); for (const s of [-1, 1]) for (const e of [-1, 1]) r.add((u, v) => (Math.abs(u) > 1 || v > 0 || v < -22 ? -1 : 22 - v * 0.5), 24, s * 3, y, e > 0 ? s * 0.5 : Math.PI - s * 0.5, { top: MAT.sandy }); }
    r.box(0, -78, 14, 7, 21, { ...st }); for (const s of [-1, 1]) r.box(s * 5, -89, 1.2, 12, 20, { top: MAT.dark }, s * -0.3);
    // bridge and funnel aft
    r.box(0, 79, 42, 25, 23, { top: MAT.white, wall: MAT.white, tone: speck(0.12), face: windows(6, 14, 18, { w: 2.6 }) }); r.box(0, 75, 34, 15, 33, { top: MAT.tin, wall: MAT.white, face: windows(5, 26, 30, { w: 3.2 }) }); r.box(0, 70, 44, 5, 34, { top: MAT.timber, wall: MAT.white });
    r.add((x, y) => ((x / 6.4) ** 2 + (y / 7.6) ** 2 <= 1 ? 44 : -1), 9, 0, 85, 0, { top: MAT.dark, wall: MAT.dark, round: 7, face: (u, h) => (h > 34 && h < 39 ? RED_TIN : 0) }); r.add((x, y) => ((x / 4) ** 2 + (y / 5.2) ** 2 <= 1 ? 44.3 : -1), 7, 0, 85, 0, { top: MAT.tar });
    for (const s of [-1, 1]) { r.box(s * 17, 86, 5, 14, 27, { top: MAT.timber }); r.box(s * 17, 86, 2.6, 11, 27.8, { top: MAT.white }); }
  }, { water: true, roomW: 70, roomH: 230, lift: 5 });
  SPR.corvette = M(36, 134, r => {
    const H = [[0, -66], [4, -58], [8.6, -46], [13, -28], [15.6, -4], [16, 30], [14, 54], [8, 64], [4, 65]], f = hullShape(H), g = hullShape(H, 2), z = y => 7 + Math.max(0, -y - 18) * 0.08;
    r.add((x, y) => (f(x, y) < 0 ? -1 : z(y) + 1.4), 68, 0, 0, 0, { top: MAT.steel, wall: MAT.steel, hw: 16, hl: 66 });
    r.add((x, y) => (g(x, y) < 0 ? -1 : z(y) + 1.5), 68, 0, 0, 0, { top: MAT.deck, tone: (u, v) => (((v + 400) % 6) < 1.2 ? -0.13 : 0) + blotch(0.22)(u, v) });
    for (const s of [-1, 1]) r.box(s * 2.4, -54, 1, 10, 12, { top: MAT.dark }, s * -0.16);
    barbette(r, 0, -42, 8.4, 11); barbette(r, 0, 44, 6.6, 10);
    r.box(0, 2, 21, 30, 14, { ...st, face: windows(6, 9, 12, { w: 2.4 }) }); r.box(0, -5, 18, 12, 21, { top: MAT.white, wall: MAT.steel, face: (u, h) => (h > 16 && h < 19.4 ? [74, 110, 118] : 0) });
    r.cyl(0, 1, 7, 22, { top: MAT.dark, wall: MAT.steel }); r.box(0, 8, 1.8, 1.8, 40, { top: MAT.steel }); r.box(0, 8, 11, 1.6, 31, { top: MAT.steel });
    r.add((x, y) => ((x / 5) ** 2 + (y / 6.4) ** 2 <= 1 ? 22 - y * 0.2 : -1), 8, 0, 24, 0, { top: MAT.steel, wall: MAT.steel, round: 5, face: (u, h) => (h > 14 && h < 18 ? RED_TIN : 0) }); r.add((x, y) => ((x / 3.2) ** 2 + (y / 4.4) ** 2 <= 1 ? 22.3 - y * 0.2 : -1), 6, 0, 24, 0, { top: MAT.tar });
    for (const s of [-1, 1]) { r.box(s * 12, 14, 3.4, 11, 12, { top: MAT.timber }); r.cyl(s * 9, 56, 2, 10, { top: MAT.timber }); r.cyl(s * 9.6, 51, 2, 10, { top: MAT.timber }); }
  }, { water: true, roomW: 48, roomH: 150, lift: 3, steps: 48 });
  SPR.searchlight = M(16, 16, r => {
    r.cyl(0, 0, 7, 20, { top: MAT.steel, wall: MAT.dark }); r.add((x, y) => (Math.abs(x) > 5 || y < -5 || y > 4 ? -1 : 27 - Math.abs(x) * 0.3), 8, 0, 0, 0, { top: MAT.steel, wall: MAT.white, hw: 5, hl: 4.6, tone: (u, v) => (v < -1.6 ? [235, 226, 200] : 0) });
  }, { base: 16 });
  SPR.dump = M(44, 40, r => {
    r.box(0, 0, 40, 34, 1.4, { top: MAT.timber, tone: (u, v) => (((v + 90) % 6) < 1.4 ? -0.4 : -0.1) });
    for (const [x, y, w, h, z, k] of [[-11, -9, 14, 11, 11, 0], [7, -9, 17, 12, 15, 1], [-11, 7, 13, 13, 14, 1], [6, 7, 15, 11, 10, 0], [-1, -1, 9, 7, 18, 2]]) r.box(x, y, w, h, z, { top: [OLV, MAT.timber, MAT.canvas][k], wall: k ? MAT.timber : MAT.olive, tone: (u, v) => (Math.abs(u) < 0.7 || Math.abs(v) < 0.7 ? -0.26 : speck(0.16)(u, v)), face: (u, h2) => (((h2 + 40) % 5) < 1 ? -0.2 : 0) });
    for (const [x, y] of [[17, 1], [17, 6], [13.5, 13.5]]) r.cyl(x, y, 2.5, 7, { top: MAT.redTin });
    // camouflage net over the lot, on poles
    r.add((x, y) => (Math.abs(x) > 19 || Math.abs(y) > 16 || Math.abs((x + y + 200) % 7 - 3.5) > 0.8 && Math.abs((x - y + 200) % 7 - 3.5) > 0.8 || Noise.at(x * 3 + 9, y * 3 + 4) < 0.42 ? -1 : 17 - (x * x + y * y) * 0.016), 26, 0, 0, 0, { top: MAT.leafB, tone: speck(0.4), open: true });
    r.box(7, -9, 6, 3, 15.4, { top: RED });
  });

  // the Dominion. Her island is a part of its own (drawn over the burnt stump here).
  SPR.carrier = M(112, 414, r => {
    const H = [[8, -198], [20, -190], [34, -168], [46, -128], [52, -60], [53, 40], [52, 150], [46, 192], [38, 200]], f = hullShape(H);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 14), 206, 0, 0, 0, { top: MAT.steel, wall: MAT.steel, hw: 53, hl: 200, tone: (u, v) => (((v + 400) % 10) < 1.4 ? -0.2 : 0) });
    // gun galleries under the edge of the deck
    for (const s of [-1, 1]) for (const y of [-150, -96, -30, 60, 118, 164]) r.box(s * 48, y, 9, 20, 18, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.abs(v) < 7 && Math.abs(u) < 3 ? -0.4 : 0) });
    const deck = (x, y) => { const w = y < -170 ? 14 + (y + 205) * (30 / 35) : 44 + (y + 170) * (4 / 368); return y < -205 || y > 198 || Math.abs(x) > w ? -1 : 25; };
    r.add(deck, 212, 0, 0, 0, { top: MAT.hangar, wall: MAT.dark, hw: 48, hl: 204, tone: (u, v) => {
      if (Math.abs(u + 6) < 0.9 && ((v + 400) % 18) < 10 && v > -192 && v < 184) return [211, 203, 180];
      if (Math.abs(Math.abs(u) - 41) < 0.8 && v > -166) return [199, 154, 46];
      const e = Math.abs(u + 22), q = v < -40 ? Math.abs(v + 107) : Math.abs(v - 53);
      if (Math.max(e / 14, q / 13) <= 1) return Math.max(e / 14, q / 13) > 0.9 ? [199, 154, 46] : -0.34;
      if (v > 146 && v < 178 && ((v - 146) % 12) < 1.5 && u > -36 && u < 26) return [28, 28, 26];
      const streak = Math.abs(u + 6) < 15 && v > 90 ? (Noise.at(u * 4 + 50, v * 0.5) - 0.45) * -0.5 : 0;      // tyre marks
      return -0.24 + (((v + 400) % 7) < 1 ? -0.1 : 0) + (((u + 400) % 24) < 0.8 ? -0.08 : 0) + blotch(0.3)(u, v) + streak;
    } });
    r.box(-6, 189, 46, 4, 25.3, { top: MAT.white }); r.box(0, -200, 22, 3, 25.4, { top: RED });
    for (const s of [-1, 1]) r.box(s * 45.6, 14, 2.4, 356, 25.6, { top: MAT.redPaint, tone: (u, v) => (((v + 400) % 26) < 2 ? -0.3 : 0) });
    // what's left of the island once it burns
    r.box(39, -2, 19, 76, 30, { top: MAT.tar, wall: MAT.tar, tone: (u, v) => (Noise.at(u * 5 + 13, v * 4 + 7) > 0.64 ? [138, 66, 30] : speck(0.8)(u, v)) });
    for (const [x, y, a, z] of [[36, -22, 0.4, 36], [42, 4, -0.5, 38], [38, 22, 1.1, 34]]) r.box(x, y, 3, 20, z, { top: MAT.rusty, wall: MAT.tar }, a);
  }, { water: true, roomW: 122, roomH: 428, lift: 9 });
  SPR.cisland = M(22, 80, r => {
    r.box(0, 0, 19, 76, 40, { top: MAT.tin, wall: MAT.steel, tone: speck(0.14), face: windows(7, 31, 35, { w: 2.6 }) });
    r.box(0, -20, 16, 26, 52, { top: MAT.white, wall: MAT.steel, face: (u, z) => (z > 45 && z < 49 ? [74, 110, 118] : 0) }); r.box(0, -30, 21, 5, 53, { top: MAT.tin, wall: MAT.steel });
    r.box(0, -14, 9, 11, 60, { top: MAT.tin, wall: MAT.steel }); r.box(0, -10, 1.8, 1.8, 84, { top: MAT.steel }); r.add((x, y) => (Math.abs(x) < 8 && Math.abs(y) < 1.4 ? 70 + x * 0.4 : -1), 9, 0, -10, 0.5, { top: MAT.white });
    r.add((x, y) => ((x / 6.4) ** 2 + (y / 10) ** 2 <= 1 ? 54 : -1), 12, 0, 13, 0, { top: MAT.dark, wall: MAT.steel, round: 8, face: (u, z) => (z > 44 && z < 49 ? RED_TIN : 0) }); r.add((x, y) => ((x / 4.2) ** 2 + (y / 7.4) ** 2 <= 1 ? 54.3 : -1), 9, 0, 13, 0, { top: MAT.tar });
    r.cyl(0, 31, 4.6, 46, { top: MAT.tin, wall: MAT.steel }); r.box(0, 31, 13, 2, 50, { top: MAT.white });
  }, { base: 25, room: 120, lift: 9 });
}
