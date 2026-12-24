'use strict';
// ---------------------------------------------------------------------------
// Works land: what the missions over factories, canals and cities share on top
// of the land toolkit (land.js). Cinder ground, cobbled streets of workers'
// terraces, works walls, lots filled with sheds and plant, canals between
// stone quays, pipe racks, bridges, power lines.
//
// The shape of a mission's map is the same as in land.js: a generator that
// fills in m, a shader for the ground, a painter for the markings on it.
// ---------------------------------------------------------------------------

// ---- kit: factory and canal pieces ----
Object.assign(KIT, {
  piperack(v) {   // twin mains on trestles, v long, along y
    const r = new Relief(34, v + 26, { rot: this.a });
    for (let y = -v / 2 + 9; y < v / 2; y += 36) { for (const s of [-1, 1]) r.box(s * 7.6, y, 2, 2.4, 11, { top: MAT.steel }); r.box(0, y, 17, 2.4, 5, { top: MAT.steel, wall: MAT.dark }); }
    for (const s of [-1, 1]) r.add((x, y) => { const q = 1 - (x / 3.3) ** 2; return q < 0 || Math.abs(y) > v / 2 ? -1 : 9 + 3.4 * Math.sqrt(q); }, v, s * 3.7, 0, 0, { top: s < 0 ? MAT.tin : MAT.rusty, wall: MAT.dark, hw: 3.3, hl: v / 2, tone: (x, y) => (((y + v / 2) % 18) < 1.6 ? -0.35 : 0) + (Noise.at(x * 2 + s * 9, y / 2) - 0.5) * 0.4 });
    return r;
  },
  roadbridge(v) {   // concrete deck and parapets, v long, along y; takes the main road
    const r = new Relief(56, v + 40, { rot: this.a });
    r.box(0, 0, 32, v, 3.4, { top: MAT.stone, wall: MAT.concrete, face: (u, z) => (((u + 400) % 26) < 2 ? -0.3 : 0), tone: (x, y) => { const n = (Noise.at(x * 2 + 40, y * 2) - 0.5) * 14; return Math.abs(x) < 11.4 ? (Math.abs(x) < 1 && ((y + 400) % 24) < 12 ? [168, 134, 52] : [59 + n, 60 + n, 54 + n]) : 0.1; } });
    for (const s of [-1, 1]) { r.box(s * 14.8, 0, 2.6, v + 8, 8, { top: MAT.concrete, tone: (x, y) => (((y + 400) % 12) < 1.4 ? -0.2 : 0) }); for (const e of [-1, 1]) r.box(s * 14.8, e * (v / 2 + 3), 5, 5, 11, { top: MAT.concrete }); }
    return r;
  },
  railbridge(v) {   // plate girders either side of one track, v long, along y
    const r = new Relief(56, v + 40, { rot: this.a });
    r.box(0, 0, 21, v, 3, { top: MAT.dark, wall: MAT.dark, tone: (x, y) => (Math.abs(Math.abs(x) - 4) < 0.9 ? [160, 154, 140] : Math.abs(x) < 7.4 && ((y + 400) % 6) < 2.6 ? [84, 64, 46] : 0) });
    for (const s of [-1, 1]) r.add((x, y) => (Math.abs(x) > 1.6 || Math.abs(y) > v / 2 ? -1 : 6 + 9 * Math.sqrt(Math.max(0, 1 - (y * 2 / v) ** 2))), v, s * 10.4, 0, 0, { top: MAT.steel, wall: MAT.rusty, hw: 1.6, hl: v / 2, face: (u, z) => (((u + 400) % 11) < 1.6 ? -0.3 : 0) });
    for (let y = -v / 2 + 22; y < v / 2 - 12; y += 22) r.box(0, y, 21, 1.8, 14, { top: MAT.steel });
    return r;
  },
  bwall(v) {   // a brick yard wall, v long, along y
    const r = new Relief(30, v + 26, { rot: this.a });
    r.box(0, 0, 2.6, v + 1, 7, { top: MAT.stone, wall: MAT.brick });
    for (let y = -v / 2 + 1.6; y <= v / 2; y += v / Math.max(1, Math.round(v / 24)) - 0.05) r.box(0, Math.min(y, v / 2 - 1.6), 4.4, 3.4, 8.6, { top: MAT.stone, wall: MAT.brick });
    return r;
  },
  longshed(v) {   // a steel mill shed with a vented ridge
    const L = 74 + (v % 3) * 20, w = 54, r = new Relief(w + 70, L + 74, { rot: this.a }), top = [MAT.tin, MAT.rusty, MAT.slate, MAT.redTin][v % 4];
    r.gable(0, 0, w, L, 18, 28, { top, wall: v % 2 ? MAT.brick : MAT.steel, tone: (a, b) => ribs(5, 0.13)(a, b) + (Noise.at(a * 0.7 + v * 9, b * 2.2) > 0.68 ? -0.3 : 0), face: (u, z, s) => (s === 2 && Math.abs(u) < 11 && z < 14 ? (((z | 0) % 3) ? [52, 50, 45] : [40, 38, 34]) : z > 11 && z < 15 && ((u + 300) % 9) < 6 ? [104, 128, 130] : 0) });
    r.gable(0, 0, 13, L - 14, 33, 37, { top, wall: MAT.dark, tone: ribs(5, 0.13) });
    if (v % 2) r.shed(-w / 2 - 8, L * 0.14, 16, L * 0.5, 9, 14, { top: MAT.tar, wall: MAT.brick, tone: speck(0.2) });
    return r;
  },
  coke(v) {   // a battery of coke ovens: doors down both sides, a charging car on top, a quenching tower
    const r = new Relief(110, 150, { rot: this.a });
    r.box(0, 4, 26, 88, 16, { top: MAT.stone, wall: MAT.brick, tone: (x, y) => (Math.abs(Math.abs(x) - 7) < 0.8 ? [150, 144, 130] : ((y + 200) % 8) < 2.4 && Math.abs(x) < 4 ? [38, 34, 30] : blotch(0.4)(x, y)), face: (u, z) => (z < 13 && ((u + 200) % 8) < 5 ? (Noise.grain((u + 200) / 8 | 0, v) > 0.72 ? [176, 84, 34] : [46, 40, 36]) : 0) });
    r.box(0, -12, 18, 12, 24, { top: MAT.rusty, wall: MAT.steel, tone: ribs(4) });
    r.box(18, 34, 15, 17, 34, { top: MAT.dark, wall: MAT.timber, tone: speck(0.4) });
    r.box(-19, 4, 7, 90, 5, { top: MAT.dark, wall: MAT.dark, tone: (x, y) => (((y + 200) % 6) < 1.4 ? 0.3 : 0) });
    return r;
  },
  conveyor(v) {   // an inclined belt gallery on trestles from a hopper up to a loading house
    const r = new Relief(70, 130, { rot: this.a });
    r.box(0, 42, 20, 18, 11, { top: MAT.coal, wall: MAT.timber, tone: speck(0.6) });
    for (const y of [-16, 4, 22]) r.box(0, y, 9, 2, 14 - y * 0.2, { top: MAT.steel });
    r.add((x, y) => (Math.abs(x) > 4.6 || Math.abs(y) > 36 ? -1 : 24 - y * 0.42), 38, 0, 2, 0, { top: MAT.tin, wall: MAT.rusty, hw: 4.6, hl: 36, tone: ribs(6, 0.14) });
    r.gable(0, -42, 24, 22, 32, 39, { top: MAT.rusty, wall: v % 2 ? MAT.tin : MAT.timber, tone: ribs(4), face: windows(8, 22, 26) });
    return r;
  },
  travcrane(v) {   // a travelling gantry over stacks of plate and ingots
    const r = new Relief(110, 110, { rot: this.a }), R = makeRng(v * 77 + 5);
    for (const s of [-1, 1]) r.box(s * 32, 0, 2.6, 76, 1.4, { top: MAT.steel });
    for (let i = 0; i < 9; i++) { const x = R.range(-22, 22), y = R.pick([-26, -10, 14, 30]); r.box(x, y, R.range(8, 14), R.range(7, 11), R.range(2.5, 6), { top: R.pick([MAT.rusty, MAT.steel, MAT.rust || MAT.rusty]), tone: ribs(3, 0.16) }); }
    for (const s of [-1, 1]) { r.box(s * 32, 0, 4, 20, 24, { top: MAT.redTin, wall: MAT.dark }); }
    for (const y of [-4, 4]) r.box(0, y, 72, 2.6, 28, { top: MAT.redTin, wall: MAT.dark });
    r.box(R.range(-18, 18), 0, 11, 14, 32, { top: MAT.tin, wall: MAT.steel });
    return r;
  },
  still(v) {   // distillation columns with their galleries, and the pipes between
    const r = new Relief(100, 110, { rot: this.a }), H1 = 62 + (v % 3) * 10;
    r.box(0, 6, 58, 40, 1.4, { top: MAT.concrete, tone: blotch(0.4) });
    const col = (x, y, q, h, m) => { r.cyl(x, y, q, h, { top: MAT.steel, wall: m, shine: 1, face: (u, z) => (((z + 2) % 15) < 2 ? -0.3 : 0) }); for (let z = 1; z <= 2; z++) r.cyl(x, y, q * 0.5, h + z * 2, { top: MAT.dark }); };
    col(-15, 2, 7, H1, MAT.tin); col(5, -4, 5.4, H1 - 14, MAT.rusty); col(20, 4, 6, H1 - 28, MAT.tin);
    for (const y of [12, 16]) r.box(0, y, 54, 1.8, 10, { top: MAT.rusty, wall: MAT.dark });
    r.vault(-14, 24, 9, 26, 4, 11, { top: MAT.white, tone: ribs(9) }, Math.PI / 2); r.box(17, 23, 16, 8, 10, { top: MAT.tar, wall: MAT.brick, face: windows(6, 4, 7) });
    return r;
  },
  coolers(v) {   // a row of fan coolers on legs
    const n = 3 + v % 3, L = n * 16, r = new Relief(50, L + 40, { rot: this.a });
    r.box(0, 0, 18, L, 13, { top: MAT.steel, wall: MAT.dark, tone: (x, y) => { const q = Math.hypot(x, ((y + L / 2) % 16) - 8); return q < 6.4 ? (q < 1.4 ? 0.2 : (Math.atan2(((y + L / 2) % 16) - 8, x) * 3 / Math.PI + 9) % 1 < 0.45 ? -0.34 : -0.52) : 0; }, face: (u, z) => (z < 8 && ((u + 200) % 16) > 3 ? -0.45 : 0) });
    return r;
  },
  washing(v) {   // a line of washing across a back yard
    const r = new Relief(38, 22, { rot: this.a }), R = makeRng(v * 31 + 2);
    for (const s of [-1, 1]) r.box(s * 13, 0, 1.2, 1.2, 11, { top: MAT.timber });
    for (let x = -10; x < 11; x += 4.6) if (R() < 0.8) r.box(x, 0, 3.4, 0.9, 10, { top: R.pick([MAT.white, MAT.canvasPale, MAT.redTin, MAT.slateRep]) });
    return r;
  },
  cabledrum(v) { const r = new Relief(26, 26, { rot: this.a }); r.tank(0, 0, 6.5, 7, 0.5, { top: MAT.timber, wall: MAT.timber }); r.cyl(0, 0, 2, 8.4, { top: MAT.dark }); return r; },
  switchbay(v) {   // outdoor switchgear: insulator posts under a lattice beam
    const r = new Relief(80, 66, { rot: this.a });
    for (const s of [-1, 1]) r.box(s * 26, 0, 2.6, 2.6, 26, { top: MAT.steel });
    r.box(0, 0, 54, 2.2, 28, { top: MAT.steel, tone: ribs(4) });
    for (const x of [-16, 0, 16]) for (const y of [-14, 12]) { r.box(x, y, 5, 5, 3, { top: MAT.concrete }); r.cyl(x, y, 1.7, 13, { top: MAT.redTin, wall: MAT.redTin }); }
    return r;
  },
  logs(v) {   // felled timber stacked between stakes
    const n = 5 + v % 3, L = 26 + (v % 2) * 8, r = new Relief(L + 26, 46, { rot: this.a });
    const row = (y, z, o) => r.add((x, q) => { const k = 1 - (q / 2.7) ** 2; return k < 0 || Math.abs(x) > L / 2 ? -1 : z + 2.6 * Math.sqrt(k); }, L, o, y, 0, { top: MAT.timber, wall: MAT.dark, hw: L / 2, hl: 2.7, tone: (x) => (Math.abs(x) > L / 2 - 1.6 ? 0.5 : (Noise.at(x / 2 + y * 3, y) - 0.5) * 0.4) });
    for (let i = 0; i < n; i++) row((i - (n - 1) / 2) * 5, 2, ((i * 7 + v) % 4) - 1.5);
    for (let i = 0; i < n - 1; i++) row((i - (n - 2) / 2) * 5, 6.4, ((i * 5 + v) % 4) - 1.5);
    for (const s of [-1, 1]) r.box(s * L * 0.3, -n * 2.5 - 1, 1.6, 1.6, 12, { top: MAT.timber });
    return r;
  },
  hide() {   // a hunter's high seat at the edge of a glade
    const r = new Relief(44, 50, { rot: this.a });
    for (const x of [-5, 5]) for (const y of [-5, 5]) r.box(x, y, 1.6, 1.6, 20, { top: MAT.timber });
    r.box(0, 0, 13, 13, 22, { top: MAT.timber, wall: MAT.dark, face: (u, z) => (z < 18 && Math.abs(u) < 5 ? -0.5 : 0) }); r.shed(0, 0, 15, 15, 29, 33, { top: MAT.tar, wall: MAT.timber });
    r.box(0, 10, 4, 12, 9, { top: MAT.timber, tone: ribs(3, 0.3) });
    return r;
  },
  launchbay(v) {   // a concrete bulkhead in a rock face, the hole for a blast door, a ramp down
    const r = new Relief(112, 128, { rot: 0 }), Z0 = 31, Z1 = 91;
    const face = (u, z) => {
      const a = Math.abs(u); if (a < 26 && z > Z0 && z < Z1) return [15, 15, 13];
      if (a < 31 && z > Z0 - 5 && z < Z1 + 11) return z > Z1 + 1 ? (((u + z * 0.42 + 300) % 10) < 5 ? [186, 146, 52] : [38, 37, 33]) : 0.2;
      return ((z * TILT) % 8 < 1 ? -0.16 : 0) + ((u + 300) % 13 < 1 ? -0.1 : 0) + (Noise.at(u / 2 + v * 9, z / 9) - 0.5) * 0.5;
    };
    r.box(0, 0, 66, 12, 122, { top: MAT.concrete, wall: MAT.concrete, face });
    r.box(0, 2, 72, 14, 126, { top: MAT.concrete, wall: MAT.concrete, face: (u, z) => (z > 116 ? 0.24 : face(u, z)) });
    for (const s of [-1, 1]) r.box(s * 38, 4, 9, 19, 134, { top: MAT.concrete, wall: MAT.concrete, face: (u, z) => ((z * TILT) % 8 < 1 ? -0.16 : 0.06) + (Noise.at(u + v, z / 8) - 0.5) * 0.4 });
    r.add((x, y) => (Math.abs(x) > 23 || y < 7 || y > 40 ? -1 : 31 * (1 - (y - 7) / 33)), 40, 0, 0, 0, { top: MAT.concrete, tone: (x, y) => (Math.abs(x) > 20 ? 0.2 : ((y + 90) % 6) < 1.4 ? -0.3 : Math.abs(Math.abs(x) - 11) < 3 ? -0.24 : -0.06) });
    return r;
  },
  domering() {   // the Argus's footing: a raised ring of concrete round its dome
    const r = new Relief(236, 236), jt = (x, y) => { const q = Math.hypot(x, y), a = Math.atan2(y, x), k = ((a / TAU * 24 + 24) % 1); return q > 84 && q < 88 && Math.floor((a / TAU * 48 + 48)) % 2 ? [186, 146, 52] : (k < 0.03 ? -0.35 : 0) + (Math.abs(q - 78) < 1.2 ? -0.4 : 0) + (Noise.at(x / 2, y / 2) - 0.5) * 0.5; };
    r.cyl(0, 0, 96, 5, { top: MAT.concrete, tone: jt }); r.cyl(0, 0, 76, 3, { top: MAT.steel, tone: () => -0.3 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13; r.box(Math.cos(a) * 91, Math.sin(a) * 91, 7, 7, 10, { top: MAT.steel }, a); }
    return r;
  },
  steps(v) { const r = new Relief(30, 30, { rot: this.a }); for (let i = 0; i < 4; i++) r.box(0, i * 3 - 5, 14, 3, 6 - i * 1.4, { top: MAT.stone }); return r; },
});

// ---- kit: city pieces ----
// four storeys of a city street, 30 deep, TEN_L[v % 3] long, along y
MAT.copper = ramp('#22353e', '#38545a', '#5f7c79', '#7b958c', '#a09c8d');
const TEN_L = [48, 60, 72];
const tenWall = v => [MAT.plaster, MAT.stone, MAT.brick, MAT.plaster, MAT.sandstone][v % 5];
const tenFace = (v, top) => { const win = windows(7.5, 3.4, 7.4, { storey: 9, w: 3.2 }); return (u, z, s) => (z > top - 2.4 ? 0.22 : z < 8.6 ? (((u + 300) % 15) < 8 && z > 1 && z < 7 ? [44, 42, 38] : 0.08) : z % 9 < 0.9 ? 0.16 : win(u, z, s)); };
Object.assign(KIT, {
  tenement(v) {
    const sn = v > 104, sd = v * 3.7; v %= 105;      // (105 up: snow on the roofs)
    const L = TEN_L[v % 3], w = 30, h = 36, r = new Relief(w + 74, L + 70, { rot: this.a }), wall = tenWall(v), roof = [MAT.slate, MAT.tile, MAT.slate, MAT.tileOld, MAT.tar][(v >> 1) % 5], face = tenFace(v, h);
    if (v % 7 === 6) {      // a modern one: flat roof, stair heads, a water tank
      r.box(0, 0, w, L, h + 4, { top: MAT.stone, wall, face }); r.box(0, 0, w - 4, L - 4, h + 4.2, { top: MAT.tar, tone: sn ? roofSnow(blotch(0.35), sd) : blotch(0.35) });
      for (const s of [-1, 1]) r.box(3, s * L * 0.28, 9, 8, h + 11, { top: MAT.tin, wall }); r.cyl(-8, 0, 3.6, h + 12, { top: MAT.timber });
      return r;
    }
    // a mansard: steep slates below, a flatter top, dormers down both sides
    r.box(0, 0, w, L, h, { top: MAT.stone, wall, face });
    r.add((x, y) => { const q = Math.min(w / 2 - Math.abs(x), L / 2 - Math.abs(y)); return q < 0.8 ? -1 : h + Math.min(9, (q - 0.8) * 2.6) + Math.max(0, Math.min(4, (q - 4.4) * 0.45)); }, L, 0, 0, 0, { top: roof, wall: roof, hw: w / 2, hl: L / 2, tone: sn ? roofSnow(courses(2.6), sd) : (x, y) => courses(2.6)(x, y) + (Math.abs(((y + L / 2) % 24) - 12) > 11.2 ? -0.16 : 0) });
    for (let y = -L / 2 + 8; y < L / 2 - 4; y += 11) for (const s of [-1, 1]) r.box(s * (w / 2 - 3.4), y, 4.6, 4.4, h + 8, { top: roof, wall: MAT.stone });
    for (let y = -L / 2 + 6; y < L / 2; y += 24) r.box((v % 2 ? 1 : -1) * 3, Math.min(y, L / 2 - 5), 5, 8, h + 20, { top: MAT.dark, wall: MAT.brick });
    return r;
  },
  gutted(v) {   // the same, burnt out: walls standing to different heights, floors down in the cellar
    const L = TEN_L[v % 3], w = 30, h = 36, r = new Relief(w + 74, L + 70, { rot: this.a }), R = makeRng(v * 83 + 11), wall = tenWall(v), sd = v * 7.3, keep = v % 4 === 1 ? (v % 8 > 3 ? 1 : -1) : 0;
    r.box(0, 0, w - 1, L - 1, 1.2, { top: MAT.tar, tone: speck(0.9) });
    for (let i = 0; i < 6; i++) r.mound(R.range(-w / 3, w / 3), R.range(-L / 2.4, L / 2.4), R.range(6, 12), R.range(3, 10), { top: R.pick([MAT.brick, MAT.stone, MAT.concrete]), tone: speck(0.9) }, { seed: R.range(0, 9), rough: 0.5 });
    for (let i = 0; i < L / 9; i++) r.box(R.range(-5, 5), R.range(-L / 2 + 5, L / 2 - 5), w - 7, 1.6, R.range(8, 17), { top: MAT.tar, wall: MAT.dark }, R.range(-0.7, 0.7));
    const high = q => h * clamp((Noise.at(q * 0.9 + sd, sd) - 0.22) * 2.1, 0.12, 1), holes = windows(7.5, 3.4, 7.6, { storey: 9, w: 3.6 }), face = (u, z, s) => (holes(u, z, s) ? [20, 19, 17] : (Noise.at(u + sd, z / 3) - 0.5) * 0.5 - z / h * 0.12);
    r.add((x, y) => { const ax = w / 2 - Math.abs(x), ay = L / 2 - Math.abs(y); if (ax < 0 || ay < 0 || (ax > 2.6 && ay > 2.6)) return -1; return high(ay < ax ? 40 * Math.sign(y) + x : (x > 0 ? 90 : 0) + y) + (Noise.at(x * 3, y * 3) - 0.5) * 5; }, L, 0, 0, 0, { top: MAT.stone, wall, hw: w / 2, hl: L / 2, face });
    for (const y of [-L / 6, L / 5]) r.add((x, q) => (Math.abs(q) > 1.2 || Math.abs(x) > w / 2 - 2 ? -1 : high(x + y * 5 + 200) * 0.9), w, 0, y, 0, { top: MAT.brick, wall: MAT.plaster, face });
    if (keep) { const y0 = keep * L / 4; r.box(0, y0, w, L / 2, h, { top: MAT.stone, wall, face: tenFace(v, h) }); r.add((x, y) => { const q = Math.min(w / 2 - Math.abs(x), y * keep < 0 ? 99 : L / 4 - Math.abs(y)); return q < 0.8 || (y * keep < -L / 4 + 9 && Noise.at(x / 2 + sd, y) > 0.44) ? -1 : h + Math.min(10, (q - 0.8) * 2.2); }, L / 2, 0, y0, 0, { top: MAT.slate, wall: MAT.dark, tone: courses(2.6) }); }
    return r;
  },
  cathedral(v) {   // twin spires to the south, a long nave, transepts, buttresses; v 1: the roof burnt off
    const r = new Relief(150, 200, { rot: this.a }), st = MAT.stone, nave = { top: v ? MAT.tar : MAT.slate, wall: st, tone: courses(3), face: windows(11, 6, 24, { w: 4 }) };
    r.box(0, 10, 58, 104, 17, { top: MAT.slate, wall: st, tone: courses(3), face: windows(11, 4, 12, { w: 4 }) });
    if (v) { r.add((x, y) => (Math.abs(Math.abs(x) - 14) < 1.6 && Math.abs(y) < 52 ? 34 * clamp(Noise.at(y * 1.2, x) * 1.7, 0.3, 1) : -1), 104, 0, 10, 0, { top: st, wall: st, face: windows(11, 8, 26, { w: 4 }) }); for (let y = -40; y < 50; y += 9) r.box(0, 10 + y, 27, 1.6, 20 + (y * 7 & 7), { top: MAT.dark }, (y & 3) * 0.1 - 0.1); }
    else { r.gable(0, 10, 32, 104, 34, 50, nave); r.gable(0, 24, 30, 86, 34, 48, nave, Math.PI / 2); r.cone(0, 24, 6, 50, 92, { top: MAT.copper }); }
    for (let y = -34; y < 62; y += 12) for (const s of [-1, 1]) r.box(s * 32, y + 10, 7, 2.6, 22, { top: st });
    for (const s of [-1, 1]) { r.box(s * 19, -50, 20, 20, 62 - (v && s > 0 ? 24 : 0), { top: st, wall: st, face: windows(8, 40, 54, { w: 3 }) }); if (!(v && s > 0)) r.cone(s * 19, -50, 10, 62, 104, { top: MAT.copper, wall: MAT.copper }); }
    r.gable(0, -52, 20, 14, 38, 50, nave);
    return r;
  },
  museum(v) {   // columns and a pediment to the south, two wings, a glass-roofed hall
    const r = new Relief(200, 150, { rot: this.a }), st = [MAT.sandstone, MAT.stone][v % 2], f = windows(9, 4, 13, { storey: 16, w: 4 });
    r.box(0, 4, 138, 64, 30, { top: MAT.stone, wall: st, face: (u, z, s) => (z > 27 ? 0.22 : f(u, z, s)) }); r.box(0, 4, 132, 58, 30.4, { top: MAT.slate, tone: ribs(6, 0.14) });
    for (const s of [-1, 1]) r.vault(s * 40, 4, 24, 40, 31, 40, { top: MAT.glass, wall: MAT.steel, tone: ribs(5, 0.3) });
    r.box(0, -20, 46, 34, 34, { top: MAT.stone, wall: st }); r.gable(0, 34, 46, 20, 32, 42, { top: MAT.copper, wall: st, face: (u, z) => (z > 31 ? 0.1 : ((u + 300) % 7) < 3 ? 0.24 : -0.5) });
    for (let i = 0; i < 4; i++) r.box(0, 45 + i * 3, 52 - i, 3, 7 - i * 2, { top: MAT.stone });
    return r;
  },
  opera(v) {   // a domed theatre: horseshoe front, fly tower behind
    const r = new Relief(150, 170, { rot: this.a }), st = MAT.plaster, f = windows(8, 4, 12, { storey: 15, w: 3.6 });
    r.box(0, -8, 84, 76, 30, { top: MAT.stone, wall: st, face: (u, z, s) => (z > 27 ? 0.24 : f(u, z, s)) }); r.box(0, -8, 79, 71, 30.4, { top: MAT.slate, tone: ribs(6, 0.14) });
    r.box(0, -34, 48, 34, 50, { top: MAT.stone, wall: st }); r.box(0, -34, 43, 29, 50.4, { top: MAT.tar, tone: blotch(0.3) });
    r.tank(0, 8, 24, 38, 22, { top: MAT.copper, wall: st, tone: (x, y) => (((Math.atan2(y, x) / TAU * 16 + 16) % 1) < 0.1 ? -0.25 : 0), face: windows(7, 32, 37, { w: 3 }) }, true); r.cyl(0, 8, 4, 66, { top: MAT.stone });
    r.cyl(0, 30, 30, 24, { top: MAT.stone, wall: st, face: (u, z) => (z > 20 ? 0.2 : ((u + 300) % 7) < 3 ? 0.2 : -0.45) });
    for (let i = 0; i < 3; i++) r.box(0, 60 + i * 3, 44, 3, 5 - i * 1.6, { top: MAT.stone });
    return r;
  },
  townhall(v) {   // a clock tower over a courtyard range
    const r = new Relief(170, 170, { rot: this.a }), st = MAT.brick, f = windows(8, 4, 8, { storey: 11, w: 3.6 }), M2 = { top: MAT.slate, wall: st, tone: courses(3), face: f };
    r.gable(0, -34, 26, 112, 30, 46, M2, Math.PI / 2); r.gable(0, 34, 26, 112, 30, 46, M2, Math.PI / 2);
    for (const s of [-1, 1]) r.gable(s * 44, 0, 24, 60, 30, 44, M2);
    r.box(0, 0, 62, 42, 1, { top: MAT.stone, tone: (x, y) => (((x + 90) % 7) < 1 || ((y + 90) % 7) < 1 ? -0.2 : 0) });
    r.box(0, 42, 22, 22, 78, { top: MAT.stone, wall: st, face: (u, z) => (Math.hypot(u, (z - 66) * 0.42) < 4.4 ? [214, 206, 180] : windows(7, 30, 44, { w: 3 })(u, z)) }); r.cone(0, 42, 11, 78, 118, { top: MAT.copper, wall: MAT.copper });
    return r;
  },
  markethall(v) {   // three glass vaults on iron columns
    const r = new Relief(170, 150, { rot: this.a });
    for (const s of [-1, 0, 1]) r.vault(s * 36, 0, 35, 100, s ? 15 : 20, s ? 28 : 36, { top: MAT.glass, wall: MAT.redTin, tone: (x, y) => (((y + 200) % 10) < 1.6 ? -0.4 : ((x + 100) % 7) < 1 ? -0.2 : 0) + (Noise.at(x * 2 + v, y * 2) > 0.74 ? -0.45 : 0), face: (u, z) => (z < 11 && ((u + 300) % 9) < 6 ? -0.45 : 0) });
    return r;
  },
  tram(v) {
    const r = new Relief(44, 62, { rot: this.a }), top = v % 3 === 2 ? MAT.rusty : MAT.canvasPale, wall = v % 3 === 2 ? MAT.dark : MAT.repYellow;
    r.box(0, 0, 11, 38, 12, { top, wall, face: (u, z) => (z > 5.5 && z < 10 && ((u + 200) % 5) < 3.6 ? [40, 44, 44] : 0) }); r.box(0, 0, 6, 26, 14, { top, tone: ribs(5) }); if (v % 3 < 2) r.box(0, 2, 7, 1.4, 18, { top: MAT.dark });
    return r;
  },
  streetlamp() { const r = new Relief(26, 40); r.box(0, 0, 2.6, 2.6, 2, { top: MAT.dark }); r.box(0, 0, 1.3, 1.3, 19, { top: MAT.dark }); r.box(0, 0, 3.4, 2, 21, { top: MAT.silk, wall: MAT.dark }); return r; },
  stall(v) {   // a market stall under a striped awning
    const r = new Relief(34, 34, { rot: this.a }), c = [[150, 52, 42], [66, 92, 84], [168, 134, 60], [88, 96, 110]][v % 4];
    r.shed(0, 0, 17, 12, 8, 11, { top: MAT.canvasPale, wall: MAT.dark, tone: (x) => (((x + 90) % 5) < 2.5 ? c : 0) }); for (let i = 0; i < 3; i++) r.box(-5 + i * 5, 8, 4, 3.4, 3, { top: [MAT.timber, MAT.leafB, MAT.tile][(i + v) % 3] });
    return r;
  },
  fountain() { const r = new Relief(64, 64); r.ring(0, 0, 18, 15, 5, { top: MAT.stone }); r.cyl(0, 0, 15, 2, { top: MAT.slateRep, tone: (x, y) => (Math.sin(Math.hypot(x, y) * 1.4) > 0.5 ? 0.3 : 0) }); r.cyl(0, 0, 6, 8, { top: MAT.stone }); r.cyl(0, 0, 2.4, 17, { top: MAT.green }); return r; },
  statue() { const r = new Relief(40, 44); r.box(0, 0, 13, 13, 4, { top: MAT.stone }); r.box(0, 0, 8, 9, 14, { top: MAT.stone }); r.box(0, 0, 3.4, 8, 22, { top: MAT.green }); r.box(0, -3, 2.4, 2.4, 28, { top: MAT.green }); return r; },
  grandbridge(v) {   // stone arches, a wide deck, lamps and statues on its piers; v long, along y
    const r = new Relief(92, v + 44), n = 3;
    r.box(0, 0, 60, v, 4, { top: MAT.stone, wall: MAT.stone, tone: (x, y) => { const a = Math.abs(x), z = (Noise.at(x * 2 + 40, y * 2) - 0.5) * 14; return a < 16 ? [61 + z, 62 + z, 56 + z] : a < 17.6 ? 0.3 : (((y + 400) % 8) < 1 || ((a + 1) % 6) < 0.9 ? -0.14 : 0.04); } });
    for (const s of [-1, 1]) { r.box(s * 28.6, 0, 3, v + 6, 9, { top: MAT.stone, tone: (x, y) => (((y + 400) % 6) < 1.8 ? -0.22 : 0) }); for (let i = 0; i <= n; i++) { const y = -v / 2 + v * i / n; r.box(s * 29.6, y, 8, 9, 13, { top: MAT.stone }); if (i % n) r.box(s * 29.6, y, 1.6, 1.6, 26, { top: MAT.dark }); else { r.box(s * 29.6, y, 3, 5, 22, { top: MAT.green }); } } }
    return r;
  },
  canopy(v) {   // a parachute, collapsed where it came down
    const r = new Relief(52, 48, { rot: this.a, noShadow: true });
    r.mound(0, 0, 14, 5, { top: MAT.silk, tone: (x, y) => (((Math.atan2(y - 9, x) / TAU * 22 + 22) % 1) < 0.24 ? -0.24 : 0.06) }, { seed: v * 3, rough: 0.5, squash: 0.7 });
    for (let i = -2; i <= 2; i++) r.box(i * 3, 16, 0.7, 14, 0.8, { top: MAT.silk }, i * 0.14);
    return r;
  },
  roadblock() {   // sandbags both sides of the avenue, a pole across
    const r = new Relief(150, 50);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) r.box(s * (24 + i * 7 + k * 3), Math.abs(i - 2) * 1.6, 6.6, 6, 4.5 + k * 3.6, { top: MAT.sandbag });
    for (const s of [-1, 1]) r.box(s * 21, 0, 3, 5, 11, { top: MAT.redPaint });
    return r;
  },
  fortgate() {   // the citadel's south gate: two drum towers and an arch
    const r = new Relief(120, 90), st = MAT.sandstone, bl = (u, z) => (((z * TILT) % 4) < 0.8 ? -0.16 : ((u + 300 + (Math.floor(z * TILT / 4) & 1) * 4) % 8) < 0.9 ? -0.12 : 0);
    r.box(0, 0, 44, 24, 54, { top: MAT.stone, wall: st, face: (u, z) => (Math.abs(u) < 11 && z < 30 - (u * u) * 0.09 ? [16, 15, 13] : z > 48 ? (((u + 300) % 8) < 4 ? 0.24 : -0.3) : bl(u, z)) });
    for (const s of [-1, 1]) { r.cyl(s * 27, 2, 13, 66, { top: MAT.stone, wall: st, face: (u, z) => (z > 60 ? (((u + 300) % 8) < 4 ? 0.24 : -0.3) : bl(u, z)) }); r.cone(s * 27, 2, 10.5, 67, 92, { top: MAT.slate, wall: MAT.slate, tone: courses(3) }); }
    r.box(-0, 13, 5, 1, 48, { top: MAT.redPaint, wall: MAT.redPaint, face: (u, z) => (z < 32 ? 0 : 0.1) });
    return r;
  },
});

// ---- tools ----
// room for a building half `w` by half `l`, and the claim on it
function boxTools(m, T) {
  const each = (x, d, w, l, f) => {
    const s = Math.min(w, l), n = Math.max(1, Math.ceil(Math.max(w, l) / s - 0.15)), q = Math.max(w, l) - s;
    for (let i = 0; i < n; i++) { const t = n > 1 ? lerp(-q, q, i / (n - 1)) : 0; if (f(w > l ? x + t : x, w > l ? d : d + t, s) === false) return false; }
    return true;
  };
  T.fits = (x, d, w, l, pad = 0, more) => each(x, d, w, l, (px, pd, s) => T.isFree(px, pd, s + pad) && !m.onRoad(px, pd, s + pad - 4) && !(more && more(px, pd, s + pad)));
  T.claim = (x, d, w, l) => each(x, d, w, l, (px, pd, s) => { T.solid(px, pd, s); });
  // a building if there's room: kind, version, quarter turn, half sizes at rest
  T.build = (k, v, a, x, d, w, l, pad = 0, more) => {
    if (Math.abs(Math.sin(a)) > 0.7) [w, l] = [l, w];
    if (!T.fits(x, d, w, l, pad, more)) return false;
    T.prop(k, v, a, x, d); T.claim(x, d, w, l); return true;
  };
  return T;
}

// what stands about in a works yard: [kind, versions, half width, half length, can turn]
const PLANT = {
  factory: ['factory', 6, 36, 56, 1], longshed: ['longshed', 12, 30, 58, 1], coke: ['coke', 4, 26, 50, 1], works: ['works', 6, 38, 25, 1],
  goods: ['goodsshed', 6, 18, 54, 1], office: ['office', 4, 14, 27, 1], stack: ['stack', 6, 10, 10], tower: ['watertower', 1, 13, 13], heap: ['coalheap', 9, 32, 26],
  conveyor: ['conveyor', 2, 13, 54], crane: ['travcrane', 9, 36, 38, 1], block: ['block', 12, 26, 28], hut: ['hut', 6, 13, 22, 1], bay: ['switchbay', 1, 28, 17],
  still: ['still', 3, 32, 30, 1], coolers: ['coolers', 3, 11, 34, 1], stage: ['coalstage', 1, 14, 34], turntable: ['turntable', 1, 30, 30],
  crates: ['crates', 9, 10, 10], lorry: ['lorry', 6, 6, 13, 1], car: ['car', 6, 5, 8, 1], drum: ['cabledrum', 1, 7, 7], shed: ['shedbox', 4, 10, 10], mast: ['lampmast', 1, 4, 4], wagon: ['wagon', 4, 7, 18, 1],
};
// Fill a lot with plant: `big` names in order of trying, `small` strewn after.
// more(x, d, r): ground that has to stay clear.
function fillLot(m, R, T, L, big, small, nBig, nSmall, more) {
  const W2 = (L.x1 - L.x0) / 2;
  let got = 0;
  for (let t = 0; t < nBig * 16 && got < nBig; t++) {
    const [k, vs, w0, l0, turn] = PLANT[big[(got + t) % big.length]], a = turn && R.chance(0.45) ? Math.PI / 2 : 0, w = a ? l0 : w0, l = a ? w0 : l0;
    if (w > W2 - 4) continue;
    const x = R.range(L.x0 + w + 4, L.x1 - w - 4), d = R.range(L.d0 + l + 6, L.d1 - l - 4);
    if (T.build(k, R.int(0, vs - 1), a, x, d, w0, l0, 3, more)) got++;
  }
  for (let i = 0; i < nSmall; i++) {
    const [k, vs, w, l, turn] = PLANT[R.pick(small)], a = turn ? R.pick([0, Math.PI / 2]) + R.range(-0.15, 0.15) : 0;
    T.build(k, R.int(0, vs - 1), a, R.range(L.x0 + 10, L.x1 - 10), R.range(L.d0 + 12, L.d1 - 12), w, l, 2, more);
  }
}
// Guns on prepared pads, each on the nearest clear ground to where it's
// wanted: list [[kind, x, d, opts]...] in, the same with real spots out.
function gunPads(m, T, R, list, { jitter = 12, mat = 'concrete', track = null, clear = () => true, reach = 120 } = {}) {
  return list.map(([k, x, d, opts]) => {
    const def = GROUND_TYPES[k], r = def.r || Math.max(...def.rect); let best = null; d += R.range(-jitter, jitter);
    for (let t = 0, q = 0; q < reach && !best; t++, q = Math.sqrt(t) * 9) {
      const px = clamp(x + Math.cos(t * 2.4) * q, 30, W - 30), pd = d + Math.sin(t * 2.4) * q;
      if (T.isFree(px, pd, r + 5) && !m.onRoad(px, pd, r + 5) && !m.reserved(px, pd, r + 1) && !m.onWater(px, pd) && clear(px, pd, r)) best = [px, pd];
    }
    [x, d] = best || [x, d];
    T.solid(x, d, r + 6); if (mat) T.patch(mat, x - r - 5, x + r + 5, d - r - 5, d + r + 5, { c: 6, n: mat === 'concrete' ? 3 : 7, seed: d & 7 });
    if (track) { const rx = track(x, d); if (rx !== null) T.link('dirt', 9, x, d - 4, rx, d - 4); }
    return [k, x, d, opts || {}];
  });
}
// stand a cluster of targets on a slab, and keep everything else off it
function clusterPad(T, kinds, x, d, s = 1, mat = 'concrete', o = {}) {
  let x0 = Infinity, x1 = -Infinity, dl = 0;
  for (const [k, dx, dd] of kinds) {
    const def = GROUND_TYPES[k], r = def.r || Math.max(...def.rect), X = x + s * dx, D = d + dd;
    x0 = Math.min(x0, X - r); x1 = Math.max(x1, X + r); dl = Math.max(dl, Math.abs(dd) + r); T.solid(X, D, r + (k === 'factory' ? 6 : 4));
    if (k === 'gasometer' || k === 'cooling') T.patch('concrete', X - r - 8, X + r + 8, D - r - 8, D + r + 8, { c: r + 6, n: 1.5, seed: dd & 7 });
  }
  if (mat) T.patch(mat, x0 - 6, x1 + 6, d - dl - 4, d + dl + 4, Object.assign({ c: 7, n: 4, seed: d % 11 }, o));
}
// brick walls round a lot, with gateways: sides 'nsew', gates [[side, along], ...]
function wallLot(m, T, L, sides, gates = [], clear = 13) {
  const run = (vert, at, a, b, side) => {
    const n = Math.max(1, Math.round((b - a) / 44)), s = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const q = a + (i + 0.5) * s, x = vert ? at : q, d = vert ? q : at;
      if (gates.some(g => g[0] === side && Math.abs(g[1] - q) < s / 2 + clear) || !T.isFree(x, d, 4) || m.onRoad(x, d, 0)) continue;
      T.prop('bwall', Math.round(s), vert ? 0 : Math.PI / 2, x, d);
      for (const e of [-1, 0, 1]) T.solid(vert ? x : x + e * s / 3, vert ? d + e * s / 3 : d, 5);
    }
  };
  if (sides.includes('s')) run(false, L.d0, L.x0, L.x1, 's');
  if (sides.includes('n')) run(false, L.d1, L.x0, L.x1, 'n');
  if (sides.includes('w')) run(true, L.x0, L.d0, L.d1, 'w');
  if (sides.includes('e')) run(true, L.x1, L.d0, L.d1, 'e');
}

// Workers' streets off a main road: cobbles between two facing rows of
// terraces, yards and privies behind. xa(d), xb(d): the ends; join: which end
// meets the road. ruin: the share that's burnt out.
function terraceStreets(m, R, T, { d0, d1, xa, xb, join, ruin = 0, more, step = 118, snow = '' }) {
  for (let s = d0 + 58; s < d1 - 44; s += step) {
    const a = xa(s), b = xb(s); if (b - a < 90 || (more && more((a + b) / 2, s, 10))) continue;
    const ja = join === 'a' || join === 'ab', jb = join === 'b' || join === 'ab';
    T.link('setts', 15, ja ? m.roadX(s) : a, s, jb ? m.roadX(s) : b, s);
    for (const side of [-1, 1]) {
      const d = s + side * 28; let x = a + R.range(0, 14) + (ja ? 6 : 0);
      while (x < b - 52) {
        const v = R.int(0, 11), h = (3 + v % 3) * 10;
        if (x + h * 2 > b - (jb ? 6 : 0)) { x += 12; if (b - x < 66) break; continue; }
        const px = x + h;
        if (R.chance(0.1)) {       // a gap: a corner shop, a green, a yard
          const k = R.int(0, 2);
          if (k === 0 && T.build('block', R.int(0, 11), 0, x + 30, d, 24, 18, 0, more)) { x += 64; continue; }
          if (k === 1) { T.patch('lawn', x, x + 48, d - 15, d + 18, { c: 6, n: 4 }); for (const q of [8, 40]) landTree(m, R, x + q, d + R.range(-6, 8), R.range(7, 9), 0); T.solid(x + 24, d, 18); }
          x += 54; continue;
        }
        if (T.fits(px, d, h, 14, 1, more)) {
          const burnt = R.chance(ruin);
          if (burnt) { for (let q = -h + 12; q < h; q += 26) T.prop('rubble', R.int(0, 9), R() * 3, px + q, d + R.range(-3, 3)); T.patch('burnt', px - h, px + h, d - 14, d + 14, { c: 4, n: 5 }); }
          else T.prop('terrace', v, Math.PI / 2, px, d);
          T.claim(px, d, h, 14);
          // behind: a yard to each house, some dug over, a privy, a line of washing
          const back = d + side * 24;
          T.patch(burnt ? 'ash' : R.pick(['yard', 'yard', 'veg', 'lawn']), px - h, px + h, back - 9, back + 9, { c: 3, n: 3 });
          if (!burnt) for (let q = -h + 12; q < h - 4; q += 20) { const k = R(), hx = px + q; if (more && more(hx, back, 8)) continue; if (k < 0.34) T.prop('shedbox', R.int(0, 3), 0, hx, back + side * 3); else if (k < 0.56) T.prop('washing', R.int(0, 20), 0, hx, back); else if (k < 0.72) landTree(m, R, hx, back, R.range(5, 7), 0); }
          T.claim(px, back, h, 9);
        }
        x += h * 2 + R.range(3, 12);
      }
    }
  }
}

// a wall-sided canal across the map, d out from its middle line: true if that
// settles the pixel. hw: half its width.
function canalAcross(P, o, v, hw, x, d, n, gr) {
  const a = Math.abs(v);
  if (a > hw + 17) return false;
  if (v > -hw && v < hw - 7) {      // water: dark, the far wall's shadow on it
    const w = Noise.at(x / 6, d / 1.3), z = (w > 0.72 ? 15 : w > 0.62 ? 6 : w < 0.27 ? -6 : 0) + (gr - 0.5) * 5, s = v > hw - 20 ? 0.62 : v < -hw + 5 ? 0.86 : 1;
    P.set(o, [(47 + z) * s, (62 + z) * s, (60 + z) * s]); return true;
  }
  if (v >= hw - 7 && v < hw) { const z = (gr - 0.5) * 16 - (((x + (Math.floor(v / 3) & 1) * 5 + 900) % 10) < 1.4 ? 18 : 0) - (v < hw - 4 ? 22 : 0); P.set(o, [92 + z, 90 + z, 78 + z]); return true; }
  if (a < hw + 5) { const z = (gr - 0.5) * 12 - (((x + 900) % 14) < 1.4 ? 26 : 0); P.set(o, [152 + z, 148 + z, 132 + z]); return true; }
  P.set(o, patchColor('setts', x, d, -9, n, gr)); return true;
}
// trodden cinders, coal dust, earth and weeds: the ground between works. k: how strongly
function worksGround(P, o, x, d, n, gr, k = 1) {
  const z = (gr - 0.5) * 18 + (n - 0.5) * 30, a = Noise.at(x / 3.2 + 17, d / 3.2 + 5), b = Noise.at(x / 1.9 + 70, d / 1.9 + 31);
  if (a > 0.63) P.tint(o, 112 + z, 97 + z, 71 + z, 0.92 * k);
  else if (a < 0.34) P.tint(o, 66 + z * 0.8, 63 + z * 0.8, 56 + z * 0.8, 0.94 * k);
  else if (b > 0.68) P.tint(o, 98 + z, 103 + z, 60 + z, 0.8 * k);
  else P.tint(o, 90 + z, 83 + z, 68 + z, 0.92 * k);
}
// a tip of slag or spoil (a landBlob with h): its height at (x, d)
const tipHeight = (b, x, d) => { const q = blobInside(b, x, d); return q <= 0 ? 0 : b.h * (1 - Math.exp(-q * 0.86 / b.h)) * 1.12 + (Noise.at(x / 1.5, d / 2.6) - 0.5) * 4 * Math.min(1, q / 12); };
const tipTop = (x, d, h, n, gr) => { const z = (gr - 0.5) * 20 + (n - 0.5) * 34, s = Noise.at(x / 1.3 + 9, d / 3 + 4); return s > 0.66 ? [112 + z, 88 + z, 66 + z] : s < 0.3 ? [62 + z, 60 + z, 57 + z] : [84 + z, 79 + z, 72 + z]; };

// a power line: pylons [{x, d, line}], wires between neighbours on one line
function powerLine(g, c, list) {
  const { d0, d1, near } = c;
  for (let i = 0; i < list.length - 1; i++) {
    const a = list[i], b = list[i + 1];
    if (a.line !== b.line || a.d > d1 + 60 || b.d < d0 - 60) continue;
    for (const [dx, dy] of [[-17, -14], [17, -14], [-11, -23], [11, -23]]) for (const [ox, oy, col] of [[16, 26, 'rgba(10,14,12,0.28)'], [0, 0, 'rgba(27,29,26,0.8)']]) {
      g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(a.x + dx + ox, -a.d + dy + oy);
      g.quadraticCurveTo((a.x + b.x) / 2 + dx + ox + 4, -(a.d + b.d) / 2 + dy + oy + 9, b.x + dx + ox, -b.d + dy + oy); g.stroke();
    }
  }
  for (const p of list) if (near(p.d, 60)) drawPylon(g, p.x, -p.d);
}
// yellow dashes down the middle of a road; skip(d): crossings, bridges, tank tracks
function roadDashes(g, c, x, a, b, skip = () => false, col = 'rgba(199,154,46,0.8)') {
  const r = makeRng(hashSeed(c.m.seed, c.k, 19));
  g.save(); g.strokeStyle = col; g.lineWidth = 2; g.lineCap = 'butt';
  for (let d = Math.floor(c.d0 / 24) * 24 - 24; d < Math.min(c.d1 + 24, b); d += 24) {
    if (r() > 0.82 || d < a || skip(d + 6)) continue;
    g.beginPath(); g.moveTo(x(d), -d); g.lineTo(x(d + 12), -d - 12); g.stroke();
  }
  g.restore();
}

// ---- snow country (Eyrie, Hohenwacht) ----
// snow ploughed up along the edges of paved links and patches
function snowBanks(c, P, links, bare = () => false) {
  const { d0, d1, cw, ch } = c, U = 1 / PX, X = P.X;
  const near = links.filter(l => Math.max(l.ad, l.bd) + 40 > d0 && Math.min(l.ad, l.bd) - 40 < d1);
  for (const l of near) {
    const pad = l.w / 2 + 12, i0 = Math.max(0, ((Math.min(l.ax, l.bx) - pad + CHUNK_PAD) * PX) | 0), i1 = Math.min(cw - 1, ((Math.max(l.ax, l.bx) + pad + CHUNK_PAD) * PX) | 0);
    for (let j = Math.max(0, ((d1 - Math.max(l.ad, l.bd) - pad) * PX) | 0), e = Math.min(ch - 1, ((d1 - Math.min(l.ad, l.bd) + pad) * PX) | 0); j <= e; j++) for (let i = i0; i <= i1; i++) {
      const d = d1 - (j + 0.5) * U, x = X[i], out = q => (q.kind === 'runway' ? Math.max(Math.abs(x - q.ax) - q.w / 2, Math.abs(d - (q.ad + q.bd) / 2) - Math.abs(q.bd - q.ad) / 2 - 20) : segDist(q, x, d) - q.w / 2), v = out(l), n = Noise.at(x / 1.4, d / 1.4);
      if (v < -1 || v > 3.5 + n * 5 || near.some(q => q !== l && out(q) < 2) || bare(x, d)) continue;
      P.set((j * cw + i) * 4, v > 3 + n * 3 ? [172, 182, 184] : v < 1 ? [200, 206, 204] : [226, 231, 227]);
    }
  }
}
// snow blown in streaks over hard ground: within(x, d) → how much may lie there (0..1)
function snowDrifts(c, P, within) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, X = P.X;
  for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U;
    for (let i = 0; i < cw; i++) {
      const x = X[i], k = within(x, d); if (!k) continue;
      const w = Noise.at(x / 1.7 + d / 9 + m.ox, d / 6 + m.oy) * 0.7 + Noise.at(x / 1.2, d / 2.2) * 0.3;
      if (w < 1 - k * 0.5) continue;
      P.tint((j * cw + i) * 4, ...snowTone(x, d, w, Noise.grain(i + 71, Math.floor(d * PX) + 13)), Math.min(0.9, (w - 1 + k * 0.5) * 12));
    }
  }
}
