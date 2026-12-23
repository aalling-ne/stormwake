'use strict';
// ---------------------------------------------------------------------------
// Act II's units as models (see models.js): the armored trains, the road and
// rail guns of the Kessel front, the dam's defences, the engineers' column,
// and the four fixed bosses: Bastion, Ostara, the dam fortress and the Warden.
// They stand in for the flat drawings in each mission's own file.
// ---------------------------------------------------------------------------

function buildAct2Models() {
  const M = (w, h, make, o) => new ModelSprite(w, h, make, o);
  const OLV = MAT.oliveHi, HVY = MAT.heavy, REPB = MAT.slateRep, YEL = MAT.repYellow, RED = [RED_TIN, RED_TIN], AMB = [199, 154, 46], BLK = [27, 29, 26], GLS = [96, 132, 138];
  const both2 = f => { f(-1); f(1); };
  const stripes = (p = 7) => (u, v) => (((u + v + 700) % p) < p / 2 ? AMB : BLK);
  const rivets = (px, py) => (u, v) => (((u + 900) % px) < 1 && ((v + 900) % py) < 1.4 ? 0.3 : 0);
  // a slab with chamfered long sides: w wide, l long, z high, falling cz over the last cw each side
  const slab = (r, x, y, w, l, z, cw, cz, mat, a = 0) => r.add((u, v) => (Math.abs(u) > w / 2 || Math.abs(v) > l / 2 ? -1 : z - Math.max(0, Math.abs(u) - w / 2 + cw) / cw * cz), Math.hypot(w, l) / 2 + 1, x, y, a, { hw: w / 2, hl: l / 2, ...mat });
  // a solid with an outline of straight edges, given as points round it (convex); z high, bevelled `bev` in
  const prism = (pts, z, bev = 0, drop = 0) => (x, y) => {
    let q = 1e9;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], ex = b[0] - a[0], ey = b[1] - a[1], s = (ex * (y - a[1]) - ey * (x - a[0])) / Math.hypot(ex, ey);
      if (s < 0) return -1;
      q = Math.min(q, s);
    }
    return bev && q < bev ? z - drop * (1 - q / bev) : z;
  };
  const rad = pts => Math.max(...pts.map(p => Math.hypot(p[0], p[1]))) + 1;
  const box2 = pts => ({ hw: Math.max(...pts.map(p => Math.abs(p[0]))), hl: Math.max(...pts.map(p => Math.abs(p[1]))) });
  const poly = (r, pts, x, y, z, mat, bev = 0, drop = 0) => r.add(prism(pts, z, bev, drop), rad(pts), x, y, 0, { ...box2(pts), ...mat });
  const bag = (r, x, y, a, z = 3, i = 0) => r.add((u, v) => { const q = (u / 4) ** 2 + (v / 2.9) ** 2; return q > 1 ? -1 : z + 2.4 * Math.sqrt(1 - q); }, 5, x, y, a, { top: MAT.sandbag, tone: () => (i % 3 - 1) * 0.07, round: 3 });
  const pit = (r, n, rx, ry, gap) => {
    r.cyl(0, 0, Math.min(rx, ry) - 1, 1.2, { top: MAT.soil, tone: speck(0.4) });
    for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) {
      const a = (i + k * 0.5) / n * TAU;
      if (gap && Math.abs(angleDiff(a, gap[0])) < gap[1] - k * 0.12) continue;
      bag(r, Math.sin(a) * (rx - k * 0.8), -Math.cos(a) * (ry - k * 0.8), a, 3 + k * 3, i);
    }
  };
  const barrel = (r, x, y0, y1, w, z, o = {}) => {      // from y1 (muzzle) to y0 (breech), with a brake on the end
    r.box(x, (y0 + y1) / 2, w, y0 - y1, z, { top: MAT.steel, wall: MAT.dark, tone: (u) => 0.1 - Math.abs(u) / w * 0.3 });
    if (o.brake) r.box(x, y1 + o.brake / 2, w * 1.6, o.brake, z + 0.6, { top: MAT.dark });
  };

  // ---- guns every act uses ----
  SPR.flakTurret = M(18, 42, r => {
    r.box(0, -11.5, 12, 15, 13, { top: MAT.steel, wall: MAT.dark, tone: u => (Math.abs(u) > 2 && Math.abs(u) < 4 ? -0.5 : 0.1) });   // four barrels, in pairs
    r.box(0, -18, 11.4, 2, 13.4, { top: MAT.dark });
    slab(r, 0, 0.6, 15, 13, 16, 3, 3, { top: MAT.sandy, tone: speck(0.12) }); r.box(0, 2, 8, 6, 16.3, { top: MAT.dark, tone: (u, v) => (Math.abs(u) < 1.6 ? 0.3 : 0) });
    r.box(0, -4.6, 13, 1.8, 18, { top: MAT.sandy });
  }, { base: 9, lift: 2 });
  const OCT = (a, b) => [[-b, -a], [b, -a], [a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b]];
  SPR.ftower = M(46, 46, r => {
    poly(r, OCT(21, 15), 0, 0, 22, { top: MAT.concrete, wall: MAT.concrete, tone: blotch(0.3), face: (u, z) => (z > 8 && z < 12 && Math.abs(((u + 60) % 12) - 6) < 2.4 ? -0.4 : Noise.at(u * 5 + 3, z * 0.8) > 0.72 ? -0.16 : 0) });
    r.add((x, y) => { const q = Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) / 1.72); return q > 19.8 || q < 16.8 ? -1 : 25; }, 30, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 21, hl: 21, tone: (u, v) => 0.08 + (((u + v + 90) % 9) < 1.2 ? -0.2 : 0) });
    r.cyl(0, 0, 13, 22.6, { top: MAT.dark, tone: (u, v) => (Math.abs(Math.hypot(u, v) - 11) < 0.9 ? 0.4 : 0) });
    for (const x of [-14.6, 14.6]) r.box(x, 14, 5, 4, 25, { top: MAT.timber }); r.box(0, 19.4, 20, 2.4, 25.4, { top: RED });
  }, { lift: 5, room: 88 });

  // ---- rolling stock ----
  const bogies = (r, y, w = 13) => { for (const s of [-1, 1]) for (const q of [-5, 3]) r.box(s * w, y + q + 1, 3, 5, 5, { top: MAT.dark, wall: MAT.dark }); };
  const under = (r, l) => { r.box(0, 0, 20, l, 4, { top: MAT.dark }); bogies(r, -l * 0.34); bogies(r, l * 0.34); for (const s of [-1, 1]) r.box(0, s * (l / 2 + 2), 3, 4, 5, { top: MAT.steel }); };
  SPR.boxcar = M(28, 78, r => {
    under(r, 66);
    r.vault(0, 0, 22, 65, 15, 19, { top: MAT.redTin, wall: MAT.redTin, tone: (u, v) => (((v + 300) % 7) < 1.2 ? -0.18 : 0) + (Math.abs(u) < 1.4 ? 0.2 : 0) + blotch(0.24)(u, v), face: (u, z, s) => ((s === 1 || s === 3) && Math.abs(u) < 7 ? -0.2 : (((u + 90) % 4) < 1 ? -0.1 : 0)) });
    for (const y of [-20, 20]) r.box(0, y, 7, 4, 20.4, { top: MAT.rusty });
  });
  SPR.tankcar = M(28, 74, r => {
    under(r, 62); r.box(0, 0, 18, 60, 6, { top: MAT.dark });
    r.add((x, y) => { const e = Math.max(0, Math.abs(y) - 24) / 6; return e > 1 || Math.abs(x) > 10 ? -1 : 8 + 9 * Math.sqrt(Math.max(0, 1 - (x / 10) ** 2 - e * e)); }, 32, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 10, hl: 30, shine: 0.3, tone: (u, v) => (Math.abs(Math.abs(v) - 12.5) < 1.7 ? RED_TIN : Math.abs(Math.abs(v) - 24) < 0.6 ? -0.24 : (Noise.at(u * 5, v * 2 + 20) > 0.72 ? -0.16 : 0)) });
    r.cyl(0, 0, 3.6, 20.4, { top: MAT.steel }); r.box(0, 0, 3, 34, 18.4, { top: MAT.dark });
  });
  SPR.flatcar = M(28, 78, r => {
    under(r, 66); r.box(0, 0, 24, 66, 6, { top: MAT.timber, wall: MAT.dark, tone: (u, v) => (((v + 300) % 5) < 1.2 ? -0.3 : 0) + speck(0.2)(u, v) });
    // a light tank chained down on it
    for (const s of [-1, 1]) { r.box(s * 8.4, 0, 5.6, 29, 11, { top: MAT.dark, tone: TREADS }); r.box(s * 7.6, 0, 4, 26, 12.4, { top: OLV }); }
    r.add((x, y) => (Math.abs(x) > 6.4 || Math.abs(y) > 13 ? -1 : 15 - Math.max(0, -y - 7) * 0.6), 15, 0, 0, 0, { top: OLV, hw: 6.4, hl: 13, tone: (u, v) => (v > 6 && ((v + 60) % 2.6) < 1.2 ? -0.4 : 0) });
    barrel(r, 0, -4, -19, 2.2, 17); r.add((x, y) => { const q = Math.hypot(x / 5.8, y / 6.6); return q > 1 ? -1 : 16 + 4 * Math.sqrt(1 - q * q); }, 8, 0, 0, 0, { top: OLV, round: 6 });
    for (const y of [-24, 24]) for (const s of [-1, 1]) r.box(s * 7, y, 1.2, 14, 9, { top: MAT.steel }, s * (y > 0 ? 0.5 : -0.5));
  });
  SPR.shed = M(88, 76, r => {
    for (const x of [-28, 0, 28]) {
      r.gable(x, 0, 28, 72, 19, 27, { top: MAT.slate, wall: MAT.brick, tone: (u, v) => (Math.abs(Math.abs(u) - 6) < 2.4 && Math.abs(v) < 30 ? (((v + 90) % 7) < 1.2 ? -0.1 : GLS) : (((v + 300) % 6) < 1.2 ? -0.1 : 0) + (Noise.at(u * 4 + x, v * 4) > 0.72 ? -0.18 : 0)), face: (u, z, s) => (s === 2 && Math.abs(u) < 9 && z < 16 ? -0.5 : s === 2 && z > 16 && z < 17.6 ? 0.3 : 0) });
      r.box(x, 0, 5, 54, 30, { top: MAT.tin, wall: MAT.dark, tone: (u, v) => (((v + 90) % 9) < 1.4 ? -0.34 : 0) });
    }
    for (const x of [-14, 14]) r.box(x, 0, 2.4, 72, 19.6, { top: MAT.dark });
    r.box(-34, -26, 5, 5, 40, { top: MAT.tar, wall: MAT.brick });
  }, { room: 140, lift: 5 });
  SPR.wtower = M(32, 32, r => {
    for (const [x, y] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) r.box(x, y, 2.6, 2.6, 22, { top: MAT.steel });
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 13.6 ? -1 : 34 + 5 * (1 - q / 13.6); }, 15, 0, 0, 0, { top: MAT.slateRep, wall: MAT.steel, round: 13.6, tone: (u, v) => (Math.abs((Math.atan2(v, u) / TAU * 12 + 12) % 1 - 0.5) > 0.45 ? -0.16 : 0.08) + (Noise.at(u * 6, v * 6) > 0.74 ? -0.2 : 0), face: (u, z) => (z < 21 ? -0.5 : z > 27 && z < 28.4 ? -0.2 : Noise.at(u * 6, z) > 0.74 ? [126, 72, 44] : 0) });
    r.cyl(0, 0, 2.6, 41, { top: MAT.steel }); r.box(13, 4, 2, 14, 30, { top: MAT.dark });
  }, { room: 96, lift: 8 });

  // the armored engine: plough to the north, cab behind, a red stripe down the spine
  SPR.loco = M(34, 126, r => {
    r.box(0, 0, 22, 108, 5, { top: MAT.dark }); for (const y of [-40, -24, 20, 38]) bogies(r, y, 13.4);
    r.add((x, y) => (Math.abs(x) > 13.4 - Math.max(0, -y - 44) * 0.5 || y < -58 || y > 54 ? -1 : 18 - Math.max(0, Math.abs(x) - 8) * 1.1 - Math.max(0, -y - 40) * 0.5), 60, 0, 0, 0, { top: HVY, wall: MAT.steel, hw: 13.4, hl: 56,
      tone: (u, v) => (Math.abs(u) < 1.8 && v > -44 && v < 28 ? RED_TIN : ((v + 400) % 11) < 1.1 ? -0.26 : v > 0 && v < 24 && Math.abs(u) > 3 && ((v + 400) % 3) < 1.3 ? -0.42 : rivets(9, 5.5)(u, v) + blotch(0.2)(u, v)) });
    // the plough
    r.add((x, y) => { const e = y + 62 - Math.abs(x) * 0.5; return e < 0 || e > 7 || Math.abs(x) > 13.6 ? -1 : 4 + e * 0.9; }, 16, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 13.6, hl: 60 }, { box: [-14, -63, 14, -40] });
    r.box(0, -52, 5, 3, 16, { top: [[239, 176, 85], [239, 216, 150]] });
    for (const y of [-32, -14]) { r.cyl(0, y, 5, 23, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, y, 3.2, 23.3, { top: MAT.tar }); }
    both2(s => { for (const y of [-26, -4]) r.box(s * 9, y, 4, 9, 18.4, { top: MAT.dark }); });
    r.box(0, 40, 25, 21, 24, { top: HVY, wall: MAT.steel, tone: (u, v) => (Math.abs(Math.abs(u) - 6) < 3 && Math.abs(v) < 5 ? -0.3 : blotch(0.2)(u, v)), face: (u, z) => (z > 17 && z < 20 && Math.abs(((u + 60) % 8) - 4) < 2.6 ? -0.5 : 0) });
    r.box(0, 28.4, 21, 2.4, 25, { top: MAT.dark }); r.box(0, 48, 23, 3, 24.6, { top: RED });
  }, { room: 150, roomW: 58, roomH: 150, lift: 4 });
  const car = kind => r => {
    under(r, 80);
    slab(r, 0, 0, 28, 80, 12, 4.4, 4, { top: HVY, wall: MAT.steel, tone: (u, v) => (Math.abs(Math.abs(v) - 28) < 0.7 ? -0.3 : rivets(7, 6)(u, v) + blotch(0.24)(u, v)), face: (u, z, s) => (z > 6 && z < 8 && ((u + 90) % 13) < 4 ? -0.4 : 0) });
    r.cyl(0, 0, 12.6, 13.2, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, 0, 10.6, 13.4, { top: MAT.dark });
    if (kind === 'missile') { r.box(0, 34, 26, 7, 13, { top: MAT.dark, tone: stripes(8) }); both2(s => { for (const y of [-34, -24]) r.box(s * 6.6, y, 8, 7, 13.4, { top: MAT.steel, tone: (u, v) => (Math.abs(v) < 0.8 ? -0.5 : 0) }); }); }
    else if (kind === 'flak') for (const s of [-1, 1]) for (const y of [-33, 33]) { r.box(s * 7.6, y, 9, 9, 16, { top: MAT.timber, tone: speck(0.3) }); r.box(s * 7.6, y, 3, 9.2, 16.4, { top: MAT.dark }); }
    else { both2(s => r.box(s * 12, 0, 3, 9, 13, { top: RED })); for (const y of [-33, 33]) r.box(0, y, 13, 8, 15, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 2.4 ? -0.5 : 0) }); }
  };
  SPR.gunCar = M(32, 92, car('gun'), { room: 112, roomW: 54, roomH: 112 });
  SPR.missileCar = M(32, 92, car('missile'), { room: 112, roomW: 54, roomH: 112 });
  SPR.flakCar = M(32, 92, car('flak'), { room: 112, roomW: 54, roomH: 112 });
  SPR.trainCannon = M(24, 56, r => {
    both2(s => barrel(r, s * 3.8, -4, -27, 3, 18, { brake: 4 }));
    poly(r, [[-7, -11], [7, -11], [11, 1], [9, 10], [-9, 10], [-11, 1]], 0, 0, 22, { top: HVY, wall: MAT.steel, tone: blotch(0.2) }, 4, 4);
    r.cyl(0, 3, 3.4, 24, { top: RED }); r.box(-6, 4, 3, 4, 23.4, { top: MAT.steel });
  }, { base: 12, lift: 1 });

  // ---- the high road (Switchback) ----
  const carrier = C => r => {
    both2(s => r.box(s * 8.6, 0, 5, 40, 6, { top: MAT.dark, tone: TREADS }));
    r.box(0, 0, 14, 38, 6, { top: MAT.dark }); r.box(0, -16.4, 14, 10, 13, { top: OLV, wall: MAT.glass, tone: (u, v) => (v < -2.6 ? GLS : 0) }); r.box(0, 4, 17, 28, 8, { top: OLV });
    for (let j = 0; j < 3; j++) for (const s of [-1, 1]) r.box(s * 3.9, -4.6 + j * 8.4, 7, 7.4, 14 - (j === 2 ? 2 : 0), { top: [C.map(v => v * 0.8), C.map(v => Math.min(255, v * 1.12))], wall: [C.map(v => v * 0.45), C.map(v => v * 0.8)], tone: (u, v) => (Math.abs(v) < 0.7 ? -0.6 : 0) });
    r.box(0, 19, 16, 4, 9, { top: MAT.dark, tone: stripes(5) });
  };
  SPR.mcarrier = M(26, 50, carrier([143, 184, 201])); SPR.scarrier = M(26, 50, carrier([224, 130, 54]));
  SPR.hailBase = M(24, 48, r => {
    r.box(0, 0, 15, 42, 5, { top: MAT.dark }); both2(s => { for (const y of [-12, 2, 12]) r.box(s * 8.6, y, 4, 7, 6, { top: MAT.tar }); });
    r.box(0, -17, 15, 10, 13, { top: OLV, wall: MAT.glass, tone: (u, v) => (v < -2.4 ? GLS : 0) }); r.box(0, 4.6, 17.4, 30, 9, { top: OLV, tone: (u, v) => (((v + 90) % 7) < 1 ? -0.16 : 0) }); r.box(0, 17, 17, 2.6, 10, { top: RED });
  });
  SPR.hailPod = M(20, 30, r => {
    r.add((x, y) => (Math.abs(x) > 8 || y < -12 || y > 8 ? -1 : 17 - y * 0.25), 15, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 8, hl: 12, tone: (u, v) => { const a = ((u + 6.75) % 4.5) - 2.25, b = ((v + 10.8) % 4.5) - 2.25; return v < -2 && Math.abs(u) < 6.7 && a * a + b * b < 3 ? -0.6 : v > 1.6 && v < 3.8 ? RED_TIN : 0; } });
    r.box(0, 9, 6, 4, 15, { top: MAT.dark });
  }, { base: 9, lift: 2 });
  SPR.span = M(44, SB_SPAN + 4, r => {
    r.box(0, 0, 38, SB_SPAN, 7, { top: MAT.stone, wall: MAT.stone, tone: speck(0.1) });
    r.box(0, 0, 25, SB_SPAN, 7.2, { top: MAT.dark, tone: (u, v) => (Math.abs(u) < 0.9 && ((v + 400) % 16) < 9 ? AMB : (Math.abs(Math.abs(u) - 5) < 2 ? 0.22 : 0.12) + blotch(0.2)(u, v)) });
    both2(s => { r.box(s * 17, 0, 4, SB_SPAN, 12, { top: MAT.concrete, wall: MAT.stone, tone: (u, v) => (((v + 400) % 9) < 1.4 ? -0.3 : 0.05) }); for (const y of [-33, 33]) r.box(s * 17.4, y, 6, 6, 15, { top: MAT.concrete }); });
  }, { room: 96, fixed: true });
  // The Bastion: a curtain wall keyed into the cliffs, two casemates and the keep. Its face is south.
  const seams = (p, q = 9) => (u, z) => (((u + 900) % p) < 1 || (z % q) < 0.9 ? -0.14 : 0) + (Noise.at(u * 4 + 9, z * 0.7) > 0.7 ? -0.12 : 0);
  SPR.bastion = M(640, 124, r => {
    const w = { top: MAT.concrete, wall: MAT.concrete, tone: blotch(0.3), face: seams(34) };
    // the wall, its walkway sunk behind a parapet with firing slots
    r.box(0, 0, 612, 50, 24, { ...w, tone: (u, v) => (((u + 900) % 40) < 1.2 ? -0.2 : 0) + blotch(0.34)(u, v) + (v < -8 ? -0.12 : 0) });
    r.box(0, -14, 612, 13, 24.3, { top: MAT.dark, tone: (u, v) => 0.24 + (((u + 900) % 20) < 1.2 ? -0.24 : 0) + speck(0.2)(u, v) });
    r.add((x, y) => (Math.abs(x) > 306 || Math.abs(y) > 2.6 ? -1 : ((x + 900) % 16) < 10 ? 30 : 26), 308, 0, 21, 0, { ...w, hw: 306, hl: 2.6 }); r.box(0, -23, 612, 2.4, 28, w);
    // buttresses down the face
    for (const x of [-262, -222, -90, 90, 222, 262]) r.add((u, v) => (Math.abs(u) > 6 || Math.abs(v) > 8 ? -1 : 22 - (v + 8) * 0.9), 11, x, 30, 0, { ...w, hw: 6, hl: 8 });
    // living rock at both ends
    both2(s => { for (const [x, y, q, h] of [[300, -26, 26, 40], [296, 4, 24, 34], [304, 32, 26, 30], [280, -42, 18, 26]]) r.mound(s * x, y, q, h, { top: MAT.stone, tone: (u, v, z) => (Noise.at(u * 5 + 30, v * 5) - 0.5) * 0.4 - (z % 7 < 1.2 ? 0.14 : 0) }, { seed: x + s, rough: 0.35, lump: 12, pow: 0.42 }); });
    both2(s => {
      const P = [[-30, -8], [30, -8], [30, 24], [20, 36], [-20, 36], [-30, 24]];
      poly(r, P, s * 150, 0, 26, { ...w, face: (u, z) => (Math.abs(u) < 15 && z > 10 && z < 21 ? -0.6 : seams(20)(u, z)) }, 3, 3);
      r.box(s * 150, -5, 56, 4, 27, { top: MAT.dark, tone: stripes(8) }); r.cyl(s * 150, 14, 17, 26.6, { top: MAT.steel, wall: MAT.dark }); r.cyl(s * 150, 14, 14.6, 26.8, { top: MAT.dark });
      // silo hatches behind the wall
      r.box(s * 112, -42, 30, 26, 5, { ...w });
    });
    // the keep: stepped, with a parapet, ventilators, a mast and the gate
    r.box(0, -4, 98, 100, 38, { ...w, tone: (u, v) => blotch(0.3)(u, v), face: (u, z, s) => (s === 2 ? (Math.abs(u) < 21 && z < 25 ? (Math.abs(u) < 1 ? -0.7 : ((z % 6) < 1 || Math.abs(Math.abs(u) - 10) < 0.8) ? -0.56 : [70, 72, 66]) : Math.abs(u) < 24 && z < 29 ? (((u + z + 90) % 6) < 3 ? AMB : BLK) : z > 30 && z < 33.6 && Math.abs(Math.abs(u) - 36) < 9 ? -0.6 : seams(24)(u, z)) : 0) });
    r.add((x, y) => { const q = Math.max(Math.abs(x) - 49, Math.abs(y) - 50); return q > -1.1 || q < -5 ? -1 : ((x + y + 900) % 12) < 8 ? 43 : 39.6; }, 72, 0, -4, 0, { ...w, hw: 49, hl: 50 });
    r.box(0, -20, 62, 46, 46, { ...w, tone: (u, v) => (((v + 90) % 9) < 1.2 ? -0.2 : 0) + blotch(0.24)(u, v) - 0.06, face: windows(12, 40, 43.6, { w: 6 }) });
    r.box(0, -45, 76, 4, 47, { top: RED }); r.box(-15, -22, 14, 11, 50, { top: MAT.steel, tone: (u, v) => (((v + 60) % 2.6) < 1.2 ? -0.5 : 0) }); r.box(16, -24, 12, 12, 52, { top: MAT.tin, wall: MAT.steel }); r.box(16, -24, 2, 2, 78, { top: MAT.steel }); r.box(16, -24, 14, 1.6, 66, { top: MAT.steel });
    for (const x of [-30, -18, 18, 30]) r.box(x, 26, 4, 4, 40.6, { top: [AMB, AMB] });
  }, { roomW: 664, roomH: 190, lift: 9, fixed: true });
  SPR.bastionGun = M(34, 82, r => {
    both2(s => { barrel(r, s * 5.4, -10, -38, 3.8, 32, { brake: 5 }); r.box(s * 5.4, -15, 6, 9, 32.4, { top: HVY }); });
    poly(r, [[-10, -15], [10, -15], [14.6, -5], [14.6, 7], [10, 13], [-10, 13], [-14.6, 7], [-14.6, -5]], 0, 0, 36, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 3 && v < 6 ? RED_TIN : blotch(0.24)(u, v)) }, 4, 4);
    r.box(-5, -2, 7, 6, 38, { top: MAT.steel }); r.cyl(6, -1, 3, 38, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 1.6 ? -0.5 : 0) });
  }, { base: 26, lift: 9 });
  SPR.bastionSilo = M(26, 26, r => {
    r.cyl(0, 0, 11.6, 9, { top: MAT.concrete, wall: MAT.concrete, tone: (u, v) => (Math.abs((Math.atan2(v, u) / TAU * 12 + 12) % 1 - 0.5) < 0.2 ? AMB : 0) });
    r.cyl(0, 0, 8.6, 10.4, { top: MAT.steel, tone: (u, v) => (Math.abs(v) < 0.7 ? -0.7 : Math.abs(u) > 3 && Math.abs(u) < 4.2 ? -0.2 : 0) });
  }, { lift: 3 });

  // ---- the guns of Long Guns ----
  SPR.spg = M(32, 44, r => {
    both2(s => { r.box(s * 12, 0, 7.4, 40, 7, { top: MAT.dark, tone: TREADS }); r.box(s * 10.6, 0, 5, 35, 8.4, { top: OLV, tone: (u, v) => (Math.abs(((v + 90) % 12) - 6) < 0.7 ? -0.2 : 0) }); });
    r.add((x, y) => (Math.abs(x) > 9.6 || Math.abs(y) > 19 ? -1 : 11 - Math.max(0, -y - 11) * 0.5), 22, 0, 0, 0, { top: OLV, hw: 9.6, hl: 19, tone: (u, v) => (v > 9 && ((v + 60) % 2.8) < 1.3 && Math.abs(u) < 7 ? -0.44 : v > 2 && v < 4.4 ? RED_TIN : 0) });
  });
  SPR.spgGun = M(22, 78, r => {
    barrel(r, 0, -6, -36, 4, 17, { brake: 5 }); r.box(0, -12, 6.6, 9, 17.6, { top: OLV });
    poly(r, [[-8, -10], [8, -10], [10.4, -2], [10.4, 9], [-10.4, 9], [-10.4, -2]], 0, 0, 20, { top: OLV, tone: (u, v) => (v > 4 && v < 6.4 ? RED_TIN : speck(0.12)(u, v)) }, 3, 3);
    r.box(-4, -1, 5, 5, 22, { top: MAT.steel, tone: () => -0.2 }); r.cyl(5, 0, 2.8, 22.4, { top: OLV });
  }, { base: 9, lift: 1 });
  SPR.howler = M(26, 52, r => {
    r.box(0, 0, 15, 48, 5, { top: MAT.dark }); both2(s => { for (const y of [-17, -3, 8, 18]) r.box(s * 9.6, y, 4, 7, 6, { top: MAT.tar }); });
    r.add((x, y) => (Math.abs(x) > 8 || Math.abs(y) > 6 ? -1 : 14 - Math.max(0, -y - 1) * 0.7), 11, 0, -18.4, 0, { top: OLV, wall: MAT.glass, hw: 8, hl: 6, tone: (u, v) => (v < -1.4 && v > -4 ? GLS : 0) });
    r.box(0, 6.6, 19.4, 36, 9, { top: OLV, tone: (u, v) => (((v + 90) % 8) < 1 ? -0.16 : speck(0.1)(u, v)) }); r.box(0, -11, 19.4, 2.4, 10, { top: RED });
  });
  SPR.howlerRack = M(22, 40, r => {
    r.box(0, 6, 5, 14, 14, { top: MAT.dark });
    for (let i = 0; i < 6; i++) r.add((x, y) => (Math.abs(x) > 1.35 || y < -17 || y > 10 ? -1 : 17 - y * 0.22 + Math.sqrt(1.9 - x * x) * 0.8), 18, -7.5 + i * 3, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 1.35, hl: 17, tone: (u, v) => (v < -14 ? [214, 104, 44] : 0) });
    for (const y of [-8, 5]) r.box(0, y, 21, 2, 21 - y * 0.2, { top: OLV });
  }, { base: 9, lift: 2 });
  SPR.kgunTrain = M(38, 156, r => {
    // the engine, then the gun's well car with its jacks down
    r.box(0, -46, 18, 60, 5, { top: MAT.dark }); for (const y of [-66, -50, -32]) bogies(r, y, 11.6);
    r.vault(0, -52, 20, 44, 11, 18, { top: HVY, wall: MAT.steel, tone: (u, v) => (((v + 90) % 9) < 1.1 ? -0.24 : 0) + blotch(0.2)(u, v) }); r.cyl(0, -64, 4.4, 23, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, -64, 2.8, 23.3, { top: MAT.tar }); r.cyl(0, -50, 3.4, 20, { top: MAT.steel });
    r.box(0, -24, 22, 13, 21, { top: HVY, wall: MAT.steel, face: (u, z) => (z > 14 && z < 18 ? -0.4 : 0) }); r.box(0, -18.6, 21, 2.4, 21.6, { top: RED }); r.box(0, -12, 4, 8, 6, { top: MAT.steel });
    slab(r, 0, 34, 28, 84, 9, 4, 3, { top: OLV, wall: MAT.dark, tone: (u, v) => (((v + 300) % 12) < 1 ? -0.24 : 0) + blotch(0.2)(u, v) }); for (const y of [2, 14, 54, 66]) bogies(r, y, 14);
    both2(s => { r.box(s * 16, 24, 6, 4, 7, { top: MAT.steel }); r.box(s * 16, 44, 6, 4, 7, { top: MAT.steel }); r.box(s * 18.4, 24, 5, 7, 3, { top: MAT.dark }); r.box(s * 18.4, 44, 5, 7, 3, { top: MAT.dark }); });
    r.cyl(0, 34, 13, 10.4, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, 34, 11, 10.6, { top: MAT.dark }); r.box(0, 69, 27, 3, 10, { top: RED }); for (const x of [-7, 0, 7]) r.box(x, 60, 4.6, 9, 13, { top: MAT.timber });
  }, { room: 176, roomW: 62, roomH: 176 });
  SPR.kgunBarrel = M(20, 124, r => {
    barrel(r, 0, -4, -58, 5.4, 22, { brake: 6 }); for (const y of [-20, -36]) r.box(0, y, 7, 3, 22.6, { top: MAT.dark }); r.box(0, -9, 9, 13, 22.4, { top: HVY });
    poly(r, [[-8, -7], [8, -7], [9.6, 4], [9.6, 13], [-9.6, 13], [-9.6, 4]], 0, 0, 25, { top: HVY, wall: MAT.steel, tone: (u, v) => (v > 7 && v < 9.6 ? RED_TIN : blotch(0.2)(u, v)) }, 3, 3); r.box(4, 2, 4, 5, 27, { top: MAT.steel });
  }, { base: 11, lift: 2 });
  SPR.ammoDump = M(34, 34, r => {
    pit(r, 13, 14, 13);
    for (const [x, y, z] of [[-5, -5, 9], [5, -5, 11], [-5, 5, 12], [5, 5, 8]]) r.box(x, y, 9, 9, z, { top: MAT.timber, wall: MAT.timber, tone: (u, v) => (Math.abs(v) < 1.2 ? AMB : Math.abs(Math.abs(u) - 4) < 0.8 ? -0.3 : 0) });
    r.add((x, y) => (Math.abs(x) > 11 || Math.abs(y) > 5 ? -1 : 14 - Math.abs(x) * 0.2 + Noise.at(x * 5, y * 5) * 1.6), 13, 0, -7, 0.1, { top: MAT.canvas, tone: speck(0.3), hw: 11, hl: 5 });
  });
  // The Ostara, barrel end south
  const camo = (k, c1 = [92, 74, 52]) => (u, v) => (Noise.at(u * 1.5 + k, v * 1.5 + k * 3) > 0.6 ? c1.map(q => q + (Noise.grain(u + 90, v + 90) - 0.5) * 12) : (((v + 400) % 12) < 1 ? -0.22 : 0));
  SPR.ostara = M(104, 212, r => {
    for (const y of [-92, -64, 64, 92]) both2(s => { r.box(s * 21, y, 15, 24, 6, { top: MAT.dark, wall: MAT.dark }); for (const q of [-7, 1, 8]) r.box(s * 21, y + q, 16, 3, 7, { top: MAT.steel }); });
    poly(r, [[-30, -102], [30, -102], [34, -72], [34, 72], [30, 102], [-30, 102], [-34, 72], [-34, -72]], 0, 0, 17, { top: OLV, wall: MAT.dark, tone: camo(11) }, 5, 5);
    both2(s => { r.box(s * 32, 0, 1.6, 142, 18, { top: MAT.tin, tone: (u, v) => (((v + 300) % 8) < 1.6 ? 0.3 : -0.3) }); r.cyl(s * 38, 6, 13, 16, { top: OLV, wall: MAT.dark }); r.cyl(s * 38, 6, 10, 16.3, { top: MAT.dark }); });
    r.box(0, -67, 34, 32, 20, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (Math.max(Math.abs(u), Math.abs(v)) > 13.6 ? 0.1 : -0.2) }); r.box(0, -42, 66, 4, 18, { top: RED }); both2(s => r.box(s * 23, -42, 6, 2, 18.4, { top: MAT.white }));
    // generators and a shell hoist behind the breech
    both2(s => { r.box(s * 22, -24, 12, 18, 23, { top: HVY, tone: (u, v) => (((v + 60) % 3) < 1.4 && Math.abs(u) < 4 ? -0.4 : 0) }); r.cyl(s * 22, -10, 3, 27, { top: MAT.tar, wall: MAT.steel }); }); r.box(0, -22, 9, 20, 22, { top: MAT.steel, tone: (u, v) => (((v + 60) % 6) < 2 ? -0.4 : 0) });
    // the cradle the gun rides in: two cheeks and a pit
    both2(s => r.add((x, y) => (Math.abs(x) > 5 || Math.abs(y) > 27 ? -1 : 26 - Math.max(0, Math.abs(y) - 17) * 0.8), 28, s * 17, 28, 0, { top: HVY, wall: MAT.steel, hw: 5, hl: 27, tone: rivets(5, 7) }));
    r.box(0, 28, 25, 50, 17.4, { top: MAT.tar }); r.box(0, 86, 40, 12, 19, { top: HVY, wall: MAT.steel, tone: blotch(0.2) }); for (const x of [-24, 24]) r.box(x, 92, 7, 9, 21, { top: MAT.steel });
  }, { room: 236, roomW: 134, roomH: 236, lift: 5, fixed: true });
  const longBarrel = (w0, w1, len, o) => r => {
    r.add((x, y) => { const q = (-y - 6) / (len - 14), w = w0 + (w1 - w0) * clamp(q, 0, 1); return y > -4 || y < -len + 12 || Math.abs(x) > w ? -1 : o.z + Math.sqrt(Math.max(0, w * w - x * x)) * 0.8; }, len, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: w0, hl: len, shine: 0.25, tone: () => -0.05 }, { box: [-w0 - 1, -len, w0 + 1, 0] });
    for (const y of o.bands) r.box(0, y, w0 * 2.1, 4, o.z + w0 * 0.86, { top: MAT.dark });
    r.box(0, -len + 9, w1 * 2.9, 16, o.z + w1 + 1, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.abs(v) > 2 && Math.abs(v) < 5 && Math.abs(u) > w1 * 0.8 ? -0.6 : 0) }); r.box(0, -len + 2, w1 * 1.1, 3, o.z + w1 + 1.4, { top: MAT.tar });
    r.box(0, 7, w0 * 3.1, 26, o.z + w0 + 2, { top: HVY, wall: MAT.steel, tone: (u, v) => (Math.abs(v + 6) < 1 ? -0.4 : Math.abs(v - 9) < 1.4 ? RED_TIN : blotch(0.2)(u, v)) }); r.box(0, 17, w0 * 2.2, 5, o.z + w0 + 3.6, { top: MAT.steel });
  };
  SPR.ostaraBarrel = M(24, 300, longBarrel(7, 5, 142, { z: 24, bands: [-24, -52, -84] }), { base: 20, roomW: 36, roomH: 316, lift: 8, steps: 256, swing: [Math.PI, 0.8], ss: 3 });

  // ---- the valley's defences (Highwater) ----
  SPR.rsamBase = M(36, 36, r => { pit(r, 14, 15, 14.4); r.box(0, 0, 20, 20, 4, { top: MAT.concrete, tone: blotch(0.3) }); r.cyl(0, 0, 7, 6, { top: MAT.steel }); r.box(11, 9, 8, 7, 8, { top: OLV, face: () => -0.1 }); });
  SPR.rsamHead = M(22, 36, r => {
    both2(s => { r.box(s * 5, -3, 3, 17, 13, { top: MAT.dark }); r.add((x, y) => (Math.abs(x) > 2.2 || y < -16 || y > 2 ? -1 : 14 - y * 0.12 + Math.sqrt(Math.max(0, 4.9 - x * x)) - Math.max(0, -y - 12) * 0.6), 17, s * 5, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 2.2, hl: 16, tone: (u, v) => (v < -12 ? RED_TIN : 0) }); });
    r.box(0, 1, 8, 11, 13, { top: OLV }); r.add((x, y) => { const c = y - x * x * 0.03; return Math.abs(x) > 9 || Math.abs(c) > 2 ? -1 : 19 + c; }, 11, 0, 10, 0, { top: MAT.white, wall: MAT.steel, hw: 9, hl: 3, tone: (u) => (((u + 60) % 4) < 1.2 ? -0.24 : 0) });
  }, { base: 6 });
  SPR.lradarBase = M(50, 50, r => {
    r.box(0, 0, 42, 42, 4, { top: MAT.concrete, tone: (u, v) => { const e = Math.max(Math.abs(u), Math.abs(v)); return e > 18.6 ? stripes(7)(u, v) : blotch(0.3)(u, v) - 0.1; } });
    for (const x of [-1, 1]) for (const y of [-1, 1]) r.box(x * 12, y * 12, 3, 3, 22, { top: MAT.steel });
    for (const [x, y, a] of [[0, -12, Math.PI / 2], [0, 12, Math.PI / 2], [-12, 0, 0], [12, 0, 0]]) { r.box(x, y, 2, 25, 22, { top: MAT.steel, open: true }, a); r.box(x, y, 1.4, 25, 12, { top: MAT.steel }, a); }
    for (const a of [0.785, -0.785]) r.box(0, 0, 2, 34, 21, { top: MAT.steel, open: true }, a);
    r.cyl(0, 0, 6, 24, { top: MAT.steel, wall: MAT.dark }); r.box(-16, 15, 11, 10, 12, { top: OLV }); r.box(17, -15, 8, 8, 10, { top: OLV }); r.box(0, 20, 26, 2.4, 6, { top: RED });
  }, { room: 96, lift: 5 });
  SPR.lradarDish = M(54, 18, r => {
    r.box(0, 3, 5, 9, 28, { top: MAT.steel });
    r.add((x, y) => { const c = y + 2 - x * x * 0.012; return Math.abs(x) > 25 || Math.abs(c) > 3 ? -1 : 36 - Math.abs(x) * 0.1 + c * 1.4; }, 28, 0, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 25, hl: 6, tone: (u, v) => (((u + 100) % 5) < 1.2 ? -0.26 : 0) + (Math.abs(v + 2 - u * u * 0.012) < 0.7 ? -0.2 : 0) });
    r.box(0, -9, 2, 8, 31, { top: MAT.redTin }); r.box(0, -12, 5, 3, 32, { top: MAT.dark });
  }, { base: 24, lift: 10 });
  SPR.hall = M(98, 56, r => {
    r.box(0, 0, 92, 48, 20, { top: MAT.tar, wall: MAT.concrete, tone: (u, v) => (((u + 300) % 8) < 1.1 ? 0.14 : 0) + blotch(0.3)(u, v), face: windows(8, 5, 15, { w: 4.4 }) });
    r.add((x, y) => { const q = Math.max(Math.abs(x) - 46, Math.abs(y) - 24); return q > -1.1 || q < -4 ? -1 : 23; }, 53, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 46, hl: 24, tone: speck(0.12) });
    r.gable(0, -6, 16, 78, 25, 31, { top: MAT.glass, wall: MAT.steel, tone: (u, v) => (((v + 300) % 7) < 1.4 ? 0.34 : Math.abs(u) < 1 ? 0.4 : 0.06) }, Math.PI / 2);
    for (const x of [-30, 0, 30]) { r.tank(x, 14, 7, 23, 4, { top: MAT.steel, wall: MAT.dark }, true); r.box(x, 14, 4, 4, 28, { top: [AMB, AMB] }); }
    r.box(0, 19.6, 86, 2.4, 22, { top: RED }); both2(s => r.box(s * 40, -16, 7, 9, 32, { top: MAT.tar, wall: MAT.brick }));
  }, { room: 150, roomW: 150, roomH: 108, lift: 5, fixed: true });
  // the older station buildings (the works in mission 7 and Velmar): a turbine hall and a transformer
  SPR.turbine = M(98, 60, r => {
    r.gable(0, 0, 50, 90, 17, 27, { top: MAT.tin, wall: MAT.brick, tone: (u, v) => ribs(6, 0.12)(u, v) + blotch(0.3)(u, v), face: windows(9, 4, 14, { w: 5 }) }, Math.PI / 2);
    r.gable(-6, 0, 9, 66, 28, 33, { top: MAT.glass, wall: MAT.steel, tone: (u, v) => (((v + 300) % 6) < 1.3 ? 0.35 : 0.05) }, Math.PI / 2);
    for (const x of [-30, -6, 18]) { r.cyl(x, 16, 4, 27, { top: MAT.dark, wall: MAT.steel }); r.cyl(x, 16, 2.4, 28, { top: MAT.steel }); }
    r.cyl(38, -12, 6, 46, { top: MAT.tar, wall: MAT.brick, face: (u, z) => (z > 38 && z < 43 ? 0.5 : 0) }); r.box(-30, -14, 18, 7, 25, { top: RED });
  }, { room: 150, roomW: 150, roomH: 120, lift: 5, fixed: true });
  SPR.xformer = M(26, 26, r => {
    r.box(0, 0, 23, 21, 1.6, { top: MAT.concrete }); r.box(0, 0, 12, 14, 12, { top: MAT.steel, tone: speck(0.2) });
    both2(s => { for (const y of [-5, -1.7, 1.7, 5]) r.box(s * 8.2, y, 4.6, 1.8, 10, { top: MAT.steel, wall: MAT.dark }); });
    for (const x of [-4, 0, 4]) { r.cyl(x, -2.5, 1.9, 17, { top: MAT.tileOld, wall: MAT.tileOld }); r.cyl(x, -2.5, 1, 19, { top: MAT.straw }); }
    r.box(0, 5, 10, 2.6, 13, { top: RED });
  }, { room: 70, lift: 2, fixed: true });
  SPR.vfort = M(140, 66, r => {
    const P = [[-60, -24], [60, -24], [67, -14], [67, 20], [57, 30], [-57, 30], [-67, 20], [-67, -14]];
    poly(r, P, 0, 0, 24, { top: MAT.concrete, wall: MAT.concrete, tone: (u, v) => (((u + 900) % 18) < 1 ? -0.16 : v > 7 && v < 10.6 ? (Math.abs(Math.abs(u) - 55) < 3 ? [211, 203, 180] : RED_TIN) : blotch(0.34)(u, v)), face: (u, z) => (z > 12 && z < 17 && (Math.abs(Math.abs(u) - 30) < 6.5 || Math.abs(Math.abs(u) - 47) < 6) ? -0.7 : seams(18, 8)(u, z)) }, 5, 5);
    poly(r, [[-34, -17], [34, -17], [38, -6], [30, 6], [-30, 6], [-38, -6]], 0, 0, 30, { top: MAT.concrete, wall: MAT.concrete, tone: blotch(0.3) }, 3, 3);
    r.cyl(0, -4, 17, 33, { top: MAT.steel, wall: MAT.steel }); r.tank(0, -4, 15, 34, 8, { top: HVY, wall: MAT.dark, tone: (u, v) => (Math.abs((Math.atan2(v, u) / TAU * 10 + 10) % 1 - 0.5) > 0.46 ? -0.2 : 0), face: () => -0.5 }, true); r.cyl(0, -4, 3, 44, { top: MAT.steel });
    both2(s => { r.box(s * 29, -12, 2, 2, 62, { top: MAT.steel }); r.box(s * 29, -12, 8, 1.6, 52, { top: MAT.steel }); r.box(s * 50, -14, 14, 9, 28, { top: MAT.steel, tone: (u, v) => (((u + 60) % 3) < 1.4 ? -0.4 : 0) }); });
  }, { room: 200, roomW: 200, roomH: 128, lift: 6, fixed: true });
  SPR.vmastBase = M(30, 30, r => {
    r.box(0, 0, 27, 27, 6, { top: MAT.concrete, wall: MAT.concrete, tone: blotch(0.3) }); r.box(0, 11.4, 25, 2.6, 7, { top: RED });
    for (let k = 0; k < 4; k++) { const q = 10 - k * 1.9, z = 14 + k * 9; for (const [x, y, a] of [[0, -q, Math.PI / 2], [0, q, Math.PI / 2], [-q, 0, 0], [q, 0, 0]]) r.box(x, y, 1.8, q * 2 + 1.8, z, { top: k % 2 ? MAT.redTin : MAT.steel, wall: MAT.dark }, a); }
    r.cyl(0, 0, 3.4, 46, { top: MAT.steel });
  }, { room: 110, lift: 8 });
  SPR.vmastDish = M(30, 22, r => {
    r.add((x, y) => { const c = y - x * x * 0.03; return Math.abs(x) > 13 || Math.abs(c) > 2.6 ? -1 : 54 + c * 1.3; }, 16, 0, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 13, hl: 5, tone: (u) => (((u + 60) % 4) < 1.2 ? -0.24 : 0) }); r.box(0, -6, 2.4, 9, 51, { top: MAT.dark }); r.box(0, -9, 4.4, 3.4, 52, { top: RED });
  }, { base: 46, lift: 14 });
  SPR.vtower = M(38, 38, r => {
    r.box(0, 0, 34, 34, 24, { top: MAT.concrete, wall: MAT.concrete, tone: blotch(0.3), face: (u, z) => (z > 13 && z < 17 && Math.abs(((u + 60) % 11) - 5.5) < 2.6 ? -0.6 : seams(12, 8)(u, z)) });
    r.add((x, y) => { const q = Math.max(Math.abs(x), Math.abs(y)); return q > 16 || q < 13 ? -1 : 28; }, 25, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 17, hl: 17, tone: (u, v) => (((u + v + 90) % 9) < 1.4 ? -0.24 : 0.05) });
    r.cyl(0, 0, 11.4, 24.6, { top: MAT.dark }); r.box(0, 15.4, 32, 2.6, 28.5, { top: RED });
  }, { room: 92, lift: 7 });
  SPR.vcase = M(34, 22, r => {
    poly(r, [[-13, -8], [13, -8], [16, 2], [11, 10], [-11, 10], [-16, 2]], 0, 0, 15, { top: MAT.concrete, wall: MAT.concrete, tone: blotch(0.3), face: (u, z) => (Math.abs(u) < 8 && z > 4 && z < 11 ? -0.7 : 0) }, 3, 3); r.box(0, -4, 12, 6, 17, { top: MAT.steel });
  }, { lift: 3 });
  SPR.vcaseGun = M(12, 36, r => { barrel(r, 0, 0, -16, 3.6, 13, { brake: 3.4 }); r.tank(0, 0, 5, 13, 3, { top: MAT.steel }, true); }, { base: 9, lift: 3 });

  // ---- the engineers' column, and what's in its way (Tripwire) ----
  SPR.rdozer = M(32, 40, r => {
    both2(s => r.box(s * 9.4, 2, 6, 29, 6.4, { top: MAT.dark, tone: TREADS })); r.box(0, 3, 13, 25, 9, { top: REPB, tone: (u, v) => (v < -4 && ((u + 60) % 3) < 1.2 ? -0.34 : 0) });
    r.box(0, 6, 11, 10, 16, { top: REPB, wall: MAT.glass, tone: speck(0.1) }); r.box(0, 14, 13, 2.8, 10, { top: YEL }); both2(s => r.box(s * 12.8, -4, 2, 22, 6, { top: REPB }));
    r.add((x, y) => { const c = y + 15.4 + x * x * 0.012; return Math.abs(x) > 14.6 || Math.abs(c) > 2.2 ? -1 : 9 - c; }, 22, 0, 0, 0, { top: MAT.repYellow, wall: MAT.steel, hw: 14.6, hl: 20, tone: (u) => (((u + 60) % 6) < 2.4 ? BLK : 0) });
    r.cyl(-4, -3, 1.8, 17, { top: MAT.tar });
  });
  SPR.rbridge = M(34, 64, r => {
    both2(s => { r.box(s * 11.4, 1, 7, 46, 7, { top: MAT.dark, tone: TREADS }); r.box(s * 10, 1, 5, 41, 8.4, { top: REPB }); }); r.box(0, 1, 18, 44, 10, { top: REPB });
    // the folded span riding on top: two trackways, cross-braced
    both2(s => r.box(s * 6.6, -3, 8, 52, 18, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (((v + 300) % 5) < 1.4 ? -0.24 : Math.abs(u) > 3 ? 0.2 : 0.04) }));
    r.box(0, -3, 5.4, 50, 15, { top: MAT.dark, tone: (u, v) => (Math.abs(((v + 300) % 10) - 5 - u) < 1 ? 0.5 : 0) }); for (const y of [-28, 22]) r.box(0, y, 22, 2.6, 18.6, { top: MAT.dark });
    r.box(0, 24, 18, 2.6, 11, { top: YEL }); r.box(0, 27.6, 10, 5, 10, { top: REPB });
  });
  SPR.rpont = M(22, 46, r => {
    r.box(0, 0, 13, 40, 5, { top: MAT.dark }); both2(s => { for (const y of [-14, 3, 11]) r.box(s * 7.4, y, 3, 6, 5.6, { top: MAT.tar }); });
    r.box(0, -15.6, 14, 9, 13, { top: REPB, wall: MAT.glass, tone: (u, v) => (v < -2.4 ? [120, 156, 162] : 0) }); r.box(0, -10.4, 15, 2, 14, { top: YEL }); r.box(0, 5, 16, 30, 8, { top: REPB });
    r.add((x, y) => { const w = y > 13 ? 8.6 - (y - 13) * 0.8 : 8.6; return y < -8 || y > 20 || Math.abs(x) > w ? -1 : 16 - (Math.abs(x) < w - 2 && y > -6 && y < 17 ? 3 : 0); }, 22, 0, 0, 0, { top: MAT.steel, wall: MAT.steel, hw: 8.6, hl: 20, tone: (u, v) => (((v + 90) % 5) < 1.2 && Math.abs(u) < 6.6 ? 0.34 : -0.06) });
  });
  SPR.roadblock = M(90, 26, r => {
    for (let i = -3; i <= 3; i++) r.add((x, y) => (Math.abs(x) > 5.2 || Math.abs(y) > 5 ? -1 : 11 - Math.max(0, Math.abs(y) - 1.6) * 1.8), 8, i * 11.4, (i % 2) * 1.6, 0.05 * i, { top: MAT.concrete, wall: MAT.concrete, hw: 5.2, hl: 5, tone: (u, v) => (i % 2 ? 0 : Math.abs(v) < 1.7 ? (((u + 60) % 5) < 2.5 ? RED_TIN : [211, 203, 180]) : 0) });
    for (const x of [-40, 40, -17, 17]) for (const a of [0.7, 2.27]) r.add((u, v) => (Math.abs(u) < 1.2 && Math.abs(v) < 6.4 ? 5 + (v + 7) * 0.4 : -1), 8, x, -5, a, { top: MAT.steel, wall: MAT.dark });
    r.add((x, y) => (Math.abs(x) > 42 || Math.abs(y - 10 + Math.sin(x * 0.5) * 2) > 0.7 && Math.abs(y - 10 - Math.sin(x * 0.5) * 2) > 0.7 ? -1 : 4), 45, 0, 0, 0, { top: MAT.tin, wall: MAT.dark });
  });
  SPR.tooth = M(20, 20, r => r.add((x, y) => { const q = Math.max(Math.abs(x), Math.abs(y)); return q > 8 ? -1 : 2 + (8 - q) * 1.9; }, 12, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 8, hl: 8, tone: speck(0.24) }));
  SPR.mine = M(12, 12, r => { r.tank(0, 0, 4.6, 1.6, 1.6, { top: OLV, tone: (u, v) => (Math.abs(Math.hypot(u, v) - 3.2) < 0.5 ? -0.3 : 0) }, true); r.cyl(0, 0, 1.7, 4.6, { top: MAT.steel }); });
  const charges = (r, list, z) => { for (const [x, y] of list) { r.box(x, y, 6.4, 6, z, { top: YEL, wall: MAT.sandy, tone: (u, v) => (Math.abs(v) < 1 ? -0.8 : 0) }); } };
  SPR.demo = M(24, 40, r => {
    r.box(0, 0, 13, 34, 5, { top: MAT.dark }); both2(s => { for (const y of [-10, 7, 14]) r.box(s * 7.6, y, 3, 6, 5.6, { top: MAT.tar }); });
    r.add((x, y) => (Math.abs(x) > 7 || Math.abs(y) > 5.4 ? -1 : 13 - Math.max(0, -y - 1) * 0.8), 10, 0, -12, 0, { top: OLV, wall: MAT.glass, hw: 7, hl: 5.4, tone: (u, v) => (v < -1.4 ? GLS : 0) }); r.box(0, -6, 15, 2, 14, { top: RED });
    r.box(0, 6.4, 16, 23, 8, { top: OLV }); charges(r, [[-4, -1], [4, -1], [-4, 6.6], [4, 6.6], [0, 13.6]], 14); r.box(0, 6, 1.2, 1.2, 24, { top: MAT.steel });
  });
  SPR.dboat = M(20, 40, r => {
    const H = [[0, -18], [4.6, -12], [7.4, -2], [8, 8], [7, 17]], f = hullShape(H), g = hullShape(H, 1.8);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 6 + Math.max(0, -y - 6) * 0.2), 20, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 8, hl: 18 }); r.add((x, y) => (g(x, y) < 0 || y > 15 ? -1 : 6.2 + Math.max(0, -y - 6) * 0.2), 20, 0, 0, 0, { top: MAT.dark });
    charges(r, [[0, -9], [-3.2, -2.6], [3.2, -2.6], [0, 3.6]].map(([x, y]) => [x, y]), 11); r.box(0, 11, 8, 6, 11, { top: MAT.steel }); r.box(0, 7, 12, 1.8, 9, { top: RED });
  }, { water: true });
  SPR.mortarPit = M(32, 30, r => { pit(r, 12, 13, 11.6); r.box(-7, 5, 6, 5, 5, { top: MAT.timber, tone: speck(0.4) }); for (const [x, y] of [[5, 6], [7.6, 4]]) r.cyl(x, y, 1.4, 5, { top: MAT.redTin }); });
  SPR.mortarTube = M(14, 26, r => {
    r.cyl(0, 4, 4.4, 5, { top: MAT.steel, wall: MAT.dark }); both2(s => r.box(s * 3, -1, 1.4, 9, 7, { top: MAT.dark }, s * 0.4));
    r.add((x, y) => (Math.abs(x) > 2 || y < -11 || y > 4 ? -1 : 9 - y * 0.8), 12, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, hw: 2, hl: 11, tone: (u, v) => (v < -9 ? -0.6 : 0.1) });
  }, { base: 3 });

  // ---- the Kessel heights (Breakthrough) ----
  SPR.atPit = M(32, 30, r => {
    pit(r, 13, 14, 12.4, [0, 0.5]);
    r.add((x, y) => (Math.abs(x) > 11 || Math.abs(y) > 5 || Math.abs((x + y + 200) % 6 - 3) > 0.9 && Math.abs((x - y + 200) % 6 - 3) > 0.9 || Noise.at(x * 3 + 9, y * 3 + 4) < 0.4 ? -1 : 11), 14, 0, 7, 0, { top: MAT.leafB, tone: speck(0.4), open: true });
  });
  SPR.atGun = M(20, 60, r => {
    barrel(r, 0, -3, -28, 2.8, 11, { brake: 3.4 }); r.add((x, y) => (Math.abs(x) > 8.4 || Math.abs(y + 3.4 - Math.abs(x) * 0.16) > 1.4 ? -1 : 14), 10, 0, 0, 0, { top: OLV, hw: 8.4, hl: 5, tone: (u) => (Math.abs(u) < 2 ? RED_TIN : 0) }); r.box(0, 1, 5, 8, 10, { top: OLV });
    both2(s => { r.box(s * 4.8, 6, 2.2, 13, 6, { top: OLV }, s * -0.5); r.box(s * 7.4, 0, 2.2, 7, 8, { top: MAT.tar }); });
  }, { base: 4 });
  SPR.mammoth = M(54, 72, r => {
    both2(s => {
      r.box(s * 20, 0, 10, 68, 9, { top: MAT.dark, wall: MAT.dark, tone: (u, v) => (((v + 300) % 5) < 2.1 ? 0.42 : -0.1) });
      r.box(s * 17.6, 0, 9, 60, 12, { top: OLV, wall: MAT.dark, tone: (u, v) => (Math.abs(((v + 300) % 15) - 7.5) < 0.8 ? -0.26 : camo(5)(u, v)) }); r.box(s * 20, 24, 6, 9, 15, { top: MAT.timber }); r.box(s * 20, -22, 5, 6, 14.4, { top: OLV });
    });
    r.add((x, y) => (Math.abs(x) > 15 || Math.abs(y) > 33 ? -1 : 16 - Math.max(0, -y - 19) * 0.6 - Math.max(0, y - 26) * 0.5), 38, 0, 0, 0, { top: OLV, wall: MAT.dark, hw: 15, hl: 33, tone: (u, v) => (v > 16 && v < 30 && Math.abs(u) < 11 ? (((v + 60) % 3) < 1.4 ? -0.5 : -0.08) : Math.abs(v + 8) < 1.5 ? RED_TIN : Math.abs(v + 19) < 0.7 ? -0.3 : camo(9)(u, v)) });
    both2(s => { r.cyl(s * 6.6, 31, 3, 18, { top: MAT.tar, wall: MAT.steel }); r.cyl(s * 9, -26, 1.8, 15, { top: [[239, 216, 150], [239, 216, 150]] }); });
  }, { room: 104 });
  SPR.mammothTurret = M(40, 140, r => {
    barrel(r, 0, -12, -67, 5.4, 25, { brake: 9 }); r.box(0, -40, 6.8, 4, 25.8, { top: MAT.dark }); r.box(0, -20, 9, 12, 25.6, { top: HVY });
    poly(r, [[-12, -15], [12, -15], [17, -2], [16, 13], [11, 19], [-11, 19], [-16, 13], [-17, -2]], 0, 0, 30, { top: OLV, wall: MAT.dark, tone: (u, v) => (v > 11 && v < 14 ? RED_TIN : camo(21)(u, v)) }, 6, 6);
    r.cyl(6.4, 4, 5, 33, { top: OLV, wall: MAT.dark, tone: (u, v) => (Math.hypot(u, v) < 2.6 ? -0.5 : 0.08) }); r.box(-7, 2, 7, 6, 32, { top: MAT.steel }); r.box(-10, 12, 2, 2, 50, { top: MAT.steel }); r.box(0, 20, 18, 5, 26, { top: MAT.timber, tone: speck(0.3) });
  }, { base: 14, lift: 4 });
  // the Warden: a casemate cut into the crest, its embrasure south. The gun and shutters are drawn by the mission.
  SPR.warden = M(172, 108, r => {
    const P = [[-78, -50], [78, -50], [84, -30], [84, 30], [56, 52], [-56, 52], [-84, 30], [-84, -30]], f = prism(P, 28, 8, 7), slot = (x, y) => y > 14 && Math.abs(x) < 15 + (y - 14) * 1.026;
    r.box(0, 34, 112, 44, 1, { top: MAT.tar, tone: speck(0.3) });
    r.add((x, y) => (slot(x, y) ? -1 : f(x, y)), 100, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 84, hl: 52, tone: (u, v) => (Math.abs(v + 10) < 2 ? RED_TIN : slot(u, v - 5) ? stripes(9)(u, v) : Noise.at(u * 1.3 + 7, v * 1.3 + 50) > 0.6 ? [88 + (Noise.grain(u + 90, v + 90) - 0.5) * 12, 96, 62] : (((u + 900) % 16) < 1 ? -0.14 : 0) + blotch(0.3)(u, v)), face: (u, z) => (Math.abs(u) < 54 ? -0.72 : seams(16, 8)(u, z)) });
    poly(r, [[-44, -40], [44, -40], [50, -26], [40, -4], [-40, -4], [-50, -26]], 0, 0, 36, { top: MAT.concrete, wall: MAT.concrete, tone: (u, v) => blotch(0.3)(u, v) + (((u + 900) % 11) < 1 ? -0.12 : 0) }, 4, 4);
    for (const x of [-62, 62]) { r.box(x, -34, 13, 11, 33, { top: MAT.steel, tone: (u, v) => (((v + 60) % 3) < 1.4 ? -0.5 : 0) }); }
    for (const x of [-26, 26]) r.box(x, -26, 14, 10, 40, { top: MAT.steel, tone: (u, v) => (((u + 60) % 3) < 1.4 ? -0.5 : 0) }); r.cyl(0, -24, 9, 42, { top: HVY, wall: MAT.steel }); r.cyl(0, -24, 5, 45, { top: MAT.steel });
    r.cyl(-62, 16, 10, 32, { top: MAT.concrete, wall: MAT.concrete, face: (u, z) => (z > 27 && z < 30.6 ? -0.7 : 0) }); r.tank(-62, 16, 8, 33, 4, { top: HVY }, true); r.box(62, 14, 2, 2, 72, { top: MAT.steel }); r.box(62, 14, 13, 1.6, 58, { top: MAT.steel }); r.box(62, 14, 9, 9, 32, { top: MAT.concrete });
  }, { roomW: 250, roomH: 190, lift: 7, fixed: true });
  SPR.wardenBarrel = M(30, 300, longBarrel(8, 6, 148, { z: 14, bands: [-32, -64, -100] }), { base: 8, roomW: 44, roomH: 326, lift: 5, steps: 256, swing: [Math.PI, 0.95], ss: 3 });
  SPR.casemate = M(52, 40, r => {
    poly(r, [[-20, -16], [20, -16], [24, 0], [18, 18], [-18, 18], [-24, 0]], 0, 0, 14, { top: MAT.concrete, wall: MAT.concrete, tone: (u, v) => (Math.abs(v + 11) < 1.6 ? RED_TIN : blotch(0.34)(u, v)), face: (u, z) => (Math.abs(u) < 10 && z > 4 && z < 10 ? -0.7 : 0) }, 4, 4);
    r.cyl(0, 0, 11, 14.6, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, 0, 9, 14.8, { top: MAT.dark });
  }, { lift: 3 });
  SPR.rackPad = M(44, 40, r => {
    r.box(0, 0, 40, 36, 6, { top: MAT.concrete, wall: MAT.concrete, tone: (u, v) => (Math.max(Math.abs(u) - 2, Math.abs(v)) > 15.4 ? stripes(7)(u, v) : blotch(0.3)(u, v) - 0.08) }); r.cyl(0, 0, 9, 8, { top: MAT.steel }); both2(s => { r.box(s * 15, 11, 7, 8, 12, { top: MAT.timber }); });
  });
}
