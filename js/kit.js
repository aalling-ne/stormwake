'use strict';
// ---------------------------------------------------------------------------
// Kit: the scenery catalogue. Every building, tree and bit of clutter that
// dresses a map is a small Relief model (relief.js), built the first time it
// is needed and kept. Maps list props as { k: kind, v: variant, a: turn, x, d }
// and Kit.paint draws them back to front.
//
// Scenery has no ink outline; things you can shoot do. Keep it that way, so
// targets read at a glance.
//
// Sizes are in world units: the Shrike is 60 long, a tank about 34, so a
// cottage is about 30 by 36.
// ---------------------------------------------------------------------------

// Wall dressing: rows of windows and a door, for `face`
const windows = (step, z0, z1, { lit = 0, door = 0, w = 3.4, storey = 0, off = 0 } = {}) => (u, z, side) => {
  if (door && side === 2 && Math.abs(u) < door && z < 9) return -0.3;
  const zz = storey ? z % storey : z;
  if (zz < z0 || zz > z1) return 0;
  const q = ((u + off + 1000 * step) % step) - step / 2;
  return Math.abs(q) < w / 2 ? (lit ? [214, 176, 98] : -0.34) : 0;
};
// Roof dressing: courses of tiles, corrugation, and a lit ridge
const courses = (p, s = 0.07) => (u, v) => ((Math.abs(u) / p) % 1 < 0.4 ? -s : 0) + (Math.abs(u) < 0.9 ? 0.12 : 0) + (Noise.grain(u * 1.3 + 60, v * 0.9 + 60) - 0.5) * 0.12;
const ribs = (p, s = 0.1) => (u, v) => (((v + 500) / p) % 1 < 0.36 ? -s : 0) + (Noise.at(u * 2 + 40, v * 2 + 90) - 0.5) * 0.22;
const speck = s => (u, v) => (Noise.grain(u * 1.1 + 90, v * 1.1 + 90) - 0.5) * s;
const blotch = s => (u, v) => (Noise.at(u * 3 + 70, v * 3 + 20) - 0.5) * s;

const ROOF_MATS = ['tile', 'slate', 'tileOld', 'tile', 'thatch', 'slate'];
const WALL_MATS = ['plaster', 'plaster', 'brick', 'stone', 'plaster', 'timber'];

const KIT = {
  // ---- homes ----
  house(v) {
    const roof = MAT[ROOF_MATS[v % 6]], wall = MAT[WALL_MATS[(v * 7 + (v >> 2)) % 6]];
    const m = { top: roof, wall, tone: courses(3), face: windows(9, 4, 9, { door: 2 }) };
    const ch = { top: MAT.dark, wall: MAT.brick };
    const k = v % 4;
    const r = new Relief(78, 78, { rot: this.a });
    if (k === 0) { r.gable(0, 0, 26, 36, 12, 23, m); r.box(5, -11, 4.5, 4.5, 28, ch); }
    else if (k === 1) {   // an L
      r.gable(-3, 0, 24, 38, 12, 22, m); r.gable(10, 9, 20, 26, 11, 20, m, Math.PI / 2);
      r.box(-7, -13, 4.5, 4.5, 27, ch);
    } else if (k === 2) { r.gable(0, 0, 32, 34, 14, 25, m, 0, 13); r.box(8, 4, 5, 5, 29, ch); r.shed(-19, 4, 10, 18, 8, 12, { top: MAT.tin, wall: MAT.timber, tone: ribs(4) }); }
    else { r.gable(0, -3, 22, 32, 11, 21, m); r.shed(14, 2, 10, 20, 11, 7, { top: roof, wall, tone: courses(3) }, 0); r.box(-4, 8, 4.5, 4.5, 26, ch); }
    return r;
  },
  // a row of terraced houses, long side to the street
  terrace(v) {
    const n = 3 + v % 3, L = n * 20, r = new Relief(70, L + 46, { rot: this.a });
    const roof = v % 2 ? MAT.slate : MAT.tile;
    r.gable(0, 0, 28, L, 17, 28, { top: roof, wall: v % 3 ? MAT.brick : MAT.plaster, tone: (u, w) => courses(3)(u, w) + (((w + L / 2) % 20) < 1.4 ? -0.22 : 0), face: windows(10, 3, 7, { storey: 9 }) });
    for (let i = 0; i <= n; i++) r.box(0, -L / 2 + clamp(i * 20, 3, L - 3), 7, 4.5, 34, { top: MAT.dark, wall: MAT.brick });
    return r;
  },
  // shops and offices with flat roofs
  block(v) {
    const w = 38 + (v % 3) * 8, l = 36 + ((v >> 1) % 3) * 12, h = 22 + (v % 4) * 9;
    const r = new Relief(w + 60, l + 60, { rot: this.a });
    const wall = [MAT.brick, MAT.concrete, MAT.stone, MAT.plaster][v % 4];
    r.box(0, 0, w, l, h, { top: MAT.stone, wall, face: windows(8, 3, 7, { storey: 9.5, w: 4 }) });
    r.box(0, 0, w - 5, l - 5, h + 0.2, { top: v % 2 ? MAT.tar : MAT.stone, tone: blotch(0.35) });
    r.box(-w / 4, -l / 5, 10, 8, h + 7, { top: MAT.tin, wall: MAT.steel });
    r.box(w / 5, l / 5, 6, 9, h + 4, { top: MAT.tin, wall: MAT.dark });
    if (v % 3 === 0) r.cyl(w / 5, -l / 4, 4, h + 8, { top: MAT.timber });
    return r;
  },
  church(v) {
    const r = new Relief(104, 124, { rot: this.a });
    const roof = v % 2 ? MAT.slate : MAT.tile, st = MAT.stone;
    const m = { top: roof, wall: st, tone: courses(3), face: windows(10, 5, 14, { w: 3 }) };
    r.gable(0, 4, 28, 56, 19, 34, m);
    r.gable(0, 14, 24, 46, 17, 30, m, Math.PI / 2);             // transept
    r.box(0, -32, 20, 20, 46, { top: st, wall: st, face: windows(9, 32, 41, { w: 4 }) });
    r.gable(0, -32, 21, 21, 46, 70, { top: MAT.slate, wall: MAT.slate }, 0, 10.5);
    return r;
  },
  // ---- farm ----
  barn(v) {
    const r = new Relief(96, 104, { rot: this.a });
    const top = [MAT.rusty, MAT.redTin, MAT.tin, MAT.tileOld][v % 4];
    r.gable(0, 0, 36, 56, 16, 30, { top, wall: MAT.timber, tone: ribs(4), face: (u, z, s) => (s === 2 || s === 0) && Math.abs(u) < 6 && z < 13 ? -0.32 : (Math.abs(u) % 4 < 1 ? -0.08 : 0) });
    r.shed(23, 6, 12, 34, 14, 9, { top: MAT.tin, wall: MAT.timber, tone: ribs(4) });
    return r;
  },
  longbarn(v) {
    const r = new Relief(80, 120, { rot: this.a });
    r.gable(0, 0, 26, 80, 11, 20, { top: v % 2 ? MAT.tin : MAT.tileOld, wall: v % 2 ? MAT.concrete : MAT.brick, tone: ribs(5), face: windows(8, 4, 8) });
    for (let i = -28; i <= 28; i += 14) r.box(0, i, 4, 4, 23, { top: MAT.dark });
    return r;
  },
  silo(v) {
    const r = new Relief(70, 60);
    const m = { top: MAT.tin, wall: MAT.steel, face: (u, z) => (z % 8 < 1.6 ? -0.12 : 0) };
    r.tank(-9, 0, 9, 40, 6, m, true);
    if (v % 2) r.tank(10, 3, 9, 34, 6, m, true);
    r.box(0, -8, 3, 3, 46, { top: MAT.steel });
    return r;
  },
  haystack(v) {
    const r = new Relief(40, 40, { rot: this.a });
    const m = { top: MAT.straw, wall: MAT.straw, tone: speck(0.4) };
    if (v % 2) { r.box(0, 0, 14, 20, 7, m); r.box(0, 1, 9, 14, 12, m); } else r.gable(0, 0, 14, 20, 6, 13, m);
    return r;
  },
  bale(v) { const r = new Relief(20, 20, { rot: this.a }); r.vault(0, 0, 8, 7, 2, 7, { top: MAT.straw, tone: speck(0.3) }); return r; },
  greenhouse(v) {
    const r = new Relief(60, 74, { rot: this.a });
    r.gable(0, 0, 22, 46, 8, 14, { top: MAT.glass, wall: MAT.glass, tone: (u, w) => 0.1 + (((w + 100) % 6) < 1.3 ? 0.3 : 0) + (Math.abs(u) < 1 ? 0.3 : 0) });
    return r;
  },
  tractor(v) {
    const r = new Relief(30, 34, { rot: this.a });
    r.box(0, -4, 6, 12, 7, { top: v % 2 ? MAT.redTin : MAT.green }); r.box(0, 4, 8, 7, 10, { top: MAT.steel, wall: MAT.glass });
    for (const s of [-1, 1]) { r.box(s * 6, 5, 3, 9, 7, { top: MAT.tar }); r.box(s * 5, -7, 2.4, 5, 4, { top: MAT.tar }); }
    return r;
  },
  shedbox(v) {
    const r = new Relief(44, 46, { rot: this.a });
    r.shed(0, 0, 14 + v % 3 * 3, 18, 9, 12, { top: [MAT.tin, MAT.rusty, MAT.tar][v % 3], wall: MAT.timber, tone: ribs(4) });
    return r;
  },
  // ---- harbour ----
  boathouse(v) {
    const r = new Relief(74, 86, { rot: this.a });
    r.gable(0, 0, 28, 44, 12, 22, { top: [MAT.slate, MAT.rusty, MAT.tin][v % 3], wall: MAT.timber, tone: ribs(4), face: (u, z, s) => (s === 2 && Math.abs(u) < 8 && z < 11 ? -0.34 : 0) });
    r.box(-18, 8, 8, 14, 5, { top: MAT.timber, tone: ribs(3) });
    return r;
  },
  skiff(v) {
    const r = new Relief(26, 40, { rot: this.a, noShadow: true });
    const hull = (hw, hl, h) => (x, y) => { const q = (y + hl) / (2 * hl); if (q < 0 || q > 1) return -1; const w = hw * Math.min(1, Math.sqrt(q * 2.4)); return Math.abs(x) <= w ? h : -1; };
    r.add(hull(6, 14, 4), 16, 0, 0, 0, { top: [MAT.white, MAT.timber, MAT.redTin][v % 3] });
    r.add(hull(4, 11, 4.2), 14, 0, 1, 0, { top: MAT.timber, tone: ribs(5, 0.2) });
    if (v % 2) r.box(0, 5, 6, 6, 9, { top: MAT.white, wall: MAT.glass });
    return r;
  },
  crates(v) {
    const r = new Relief(44, 40, { rot: this.a }), R = makeRng(v * 77 + 5);
    for (let i = 0; i < 5; i++) r.box(R.range(-10, 10), R.range(-9, 9), R.range(6, 9), R.range(6, 9), R.range(5, 11), { top: R.pick([MAT.timber, MAT.timber, MAT.olive, MAT.tin]), tone: speck(0.2) }, R.range(-0.3, 0.3));
    return r;
  },
  crane(v) {   // a dockside derrick
    const r = new Relief(110, 110, { rot: this.a });
    r.box(0, 0, 15, 15, 16, { top: MAT.steel, wall: MAT.dark }); r.box(0, 0, 10, 12, 26, { top: MAT.redTin, wall: MAT.steel });
    r.add((x, y) => (Math.abs(x) < 2.4 && y < 4 && y > -46 ? 28 - y * 0.35 : -1), 48, 0, 0, 0, { top: MAT.tin, tone: (u, w) => ((w + 100) % 6 < 2 ? -0.35 : 0) });
    return r;
  },
  hedgehog(v) {   // welded beach obstacle
    const r = new Relief(26, 24, { rot: this.a }), m = { top: MAT.steel, wall: MAT.dark };
    for (const a of [0.7, 2.27]) r.add((x, y) => (Math.abs(x) < 1.1 && Math.abs(y) < 6.5 ? 4 + (y + 7) * 0.3 : -1), 8, 0, 0, a, m);
    return r;
  },
  beacon(v) {   // a small light on a rock
    const r = new Relief(70, 70);
    r.cyl(0, 0, 9, 5, { top: MAT.stone });
    r.tank(0, 0, 5.5, 38, 3, { top: MAT.dark, wall: MAT.white, face: (u, z) => (z > 12 && z < 21 ? [142, 60, 46] : z > 30 ? [240, 196, 104] : 0) });
    return r;
  },
  cow(v) { const r = new Relief(16, 16, { rot: this.a }); r.box(0, 0, 3.4, 6.4, 4, { top: v % 2 ? MAT.white : MAT.tileOld }); return r; },
  // ---- industry ----
  factory(v) {   // brick hall under a saw-tooth roof
    const n = 4 + v % 3, L = n * 18, w = 64, r = new Relief(w + 66, L + 70, { rot: this.a });
    r.sawtooth(0, 0, w, L, 20, 9, n, { top: v % 2 ? MAT.slate : MAT.tileOld, wall: MAT.brick, tone: (u, y) => { const t = ((y + L / 2) % 18) / 18; return t > 0.8 ? [96, 132, 142] : (((u + 200) % 8) < 1 ? -0.1 : 0) + blotch(0.2)(u, y); }, face: windows(8, 6, 14, { w: 4.4 }) });
    r.gable(-w / 2 - 7, L / 4, 16, 24, 12, 18, { top: MAT.tin, wall: MAT.brick, tone: ribs(4) });
    return r;
  },
  stack(v) {   // a tall chimney
    const r = new Relief(120, 120);
    const H2 = 92 + v % 3 * 12;
    r.box(0, 0, 17, 17, 12, { top: MAT.stone, wall: MAT.brick });
    r.cyl(0, 0, 6.6, H2, { top: MAT.stone, wall: v % 2 ? MAT.concrete : MAT.brick, face: (u, z) => (z > H2 - 8 || Math.abs(z - H2 + 22) < 3 ? (v % 2 ? [142, 43, 38] : -0.2) : 0) });
    r.cyl(0, 0, 4, H2 + 0.3, { top: MAT.tar });
    return r;
  },
  works(v) {   // process plant: frames, vessels, pipes
    const r = new Relief(120, 110, { rot: this.a }), R = makeRng(v * 131 + 9);
    r.box(0, 0, 74, 48, 1.2, { top: MAT.concrete, tone: blotch(0.4) });
    r.box(-20, -8, 24, 26, 26, { top: MAT.steel, wall: MAT.dark, tone: (u, y) => (((u + 60) % 6) < 1.4 || ((y + 60) % 6) < 1.4 ? 0.2 : -0.45) });
    r.tank(10, -12, 9, 30, 5, { top: MAT.tin, wall: MAT.steel }, true);
    r.tank(26, -10, 6, 38, 4, { top: MAT.tin, wall: MAT.rusty }, true);
    r.vault(16, 12, 10, 34, 5, 12, { top: MAT.white, tone: ribs(9) }, Math.PI / 2);
    for (const y of [2, 5]) r.box(4, y, 60, 1.8, 9, { top: MAT.rusty, wall: MAT.dark });
    r.box(-24, 15, 18, 12, 12, { top: MAT.tar, wall: MAT.brick, face: windows(6, 4, 8) });
    return r;
  },
  coalheap(v) {
    const r = new Relief(92, 84), R = makeRng(v * 53 + 1), mat = { top: v % 3 === 2 ? MAT.slag : MAT.coal, tone: speck(0.5) };
    for (let i = 0; i < 4; i++) r.mound(R.range(-16, 16), R.range(-11, 11), R.range(14, 24), R.range(12, 20), mat, { seed: R.range(0, 9), rough: 0.2, pow: 0.85 });
    return r;
  },
  hut(v) {   // Nissen hut
    const r = new Relief(66, 78, { rot: this.a });
    r.vault(0, 0, 24, 42, 2, 13, { top: [MAT.tin, MAT.green, MAT.rusty][v % 3], wall: MAT.dark, tone: ribs(5, 0.14) });
    r.box(0, 20.6, 23, 1.4, 9, { top: MAT.stone, wall: MAT.brick });
    return r;
  },
  office(v) {
    const r = new Relief(80, 92, { rot: this.a });
    r.gable(0, 0, 26, 52, 14, 21, { top: v % 2 ? MAT.tar : MAT.slate, wall: MAT.brick, tone: courses(4), face: windows(7, 4, 10, { door: 2 }) });
    r.box(4, -14, 4, 4, 26, { top: MAT.dark, wall: MAT.brick });
    return r;
  },
  wagon(v) {   // goods wagons: box van, open coal, tank
    const r = new Relief(40, 62, { rot: this.a }), k = v % 4;
    r.box(0, 0, 11, 34, 4, { top: MAT.dark });
    if (k === 0) r.vault(0, 0, 12, 33, 12, 15, { top: MAT.rusty, wall: MAT.timber, tone: ribs(6) });
    else if (k === 1) { r.box(0, 0, 12, 33, 9, { top: MAT.steel }); r.box(0, 0, 10, 31, 9.3, { top: MAT.coal, tone: speck(0.6) }); }
    else if (k === 2) r.vault(0, 0, 11, 32, 5, 14, { top: MAT.steel, tone: ribs(10) });
    else r.box(0, 0, 11, 33, 6, { top: MAT.timber, tone: ribs(4) });
    return r;
  },
  watertower(v) {
    const r = new Relief(80, 80);
    for (const [x, y] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) r.box(x, y, 2, 2, 30, { top: MAT.steel });
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 12 ? -1 : 44 + 7 * (1 - q / 12); }, 13, 0, 0, 0, { top: MAT.rusty, wall: MAT.steel, round: 12, face: (u, z) => (z < 28 ? -0.3 : 0) });
    return r;
  },
  lampmast(v) { const r = new Relief(50, 50); r.box(0, 0, 2, 2, 34, { top: MAT.steel }); r.box(0, 0, 9, 3, 36, { top: MAT.white, wall: MAT.dark }); return r; },
  // ---- airfield ----
  dispersal(v) {   // earth blast walls round three sides of a parking spot, open to +x
    const r = new Relief(84, 100, { rot: this.a });
    const m = { top: MAT.leaf, tone: speck(0.3) };
    const wall = (x, y, w, l) => r.add((u, z) => { const q = Math.min((w / 2 - Math.abs(u)) / 5, (l / 2 - Math.abs(z)) / 5); return q < 0 ? -1 : 9 * Math.min(1, q); }, Math.hypot(w, l) / 2 + 1, x, y, 0, m);
    wall(-26, 0, 12, 76); wall(-4, -32, 52, 12); wall(-4, 32, 52, 12);
    return r;
  },
  bowser(v) {
    const r = new Relief(30, 44, { rot: this.a });
    r.box(0, 0, 9, 26, 5, { top: MAT.dark }); r.vault(0, 3, 9, 17, 6, 12, { top: v % 2 ? MAT.olive : MAT.white, tone: ribs(6) }); r.box(0, -10, 9, 7, 11, { top: MAT.olive, wall: MAT.glass });
    return r;
  },
  car(v) {
    const r = new Relief(24, 32, { rot: this.a }), m = [MAT.white, MAT.redTin, MAT.slate, MAT.straw, MAT.olive][v % 5];
    r.box(0, 0, 8, 17, 5, { top: m }); r.box(0, 1, 7, 8, 8, { top: m, wall: MAT.glass });
    return r;
  },
  lorry(v) {
    const r = new Relief(30, 46, { rot: this.a });
    r.box(0, 0, 9, 28, 4, { top: MAT.dark }); r.box(0, 4, 10, 18, 11, { top: v % 2 ? MAT.olive : MAT.timber, tone: ribs(5) }); r.box(0, -10, 9, 7, 10, { top: v % 2 ? MAT.olive : MAT.slate, wall: MAT.glass });
    return r;
  },
  // ---- nature ----
  rock(v) {
    const R = makeRng(v * 97 + 3), r = new Relief(44, 40), n = 1 + v % 3;
    for (let i = 0; i < n; i++) r.mound(R.range(-6, 6), R.range(-5, 5), R.range(5, 10), R.range(5, 11), { top: MAT.stone, tone: speck(0.3) }, { seed: R.range(0, 9), rough: 0.35, lump: 5, pow: 0.4 });
    return r;
  },
  crag(v) {
    const R = makeRng(v * 197 + 3), r = new Relief(150, 130);
    for (let i = 0; i < 7; i++) r.mound(R.range(-26, 26), R.range(-20, 20), R.range(15, 30), R.range(16, 40), { top: MAT.stone, tone: (u, w, h) => (Noise.at(u * 5 + 30, w * 5) - 0.5) * 0.45 - (h % 7 < 1.2 ? 0.14 : 0) }, { seed: R.range(0, 9), rough: 0.35, lump: 14, pow: 0.42 });
    return r;
  },
  bush(v) {
    const R = makeRng(v * 31 + 11), r = new Relief(30, 28), m = { top: [MAT.leaf, MAT.leafB, MAT.leafC, MAT.dry][v % 7 === 6 ? 3 : v % 3], tone: speck(0.35) };
    for (let i = 0; i < 3; i++) r.mound(R.range(-3, 3), R.range(-2, 2), R.range(3.5, 5.5), R.range(5, 8), m, { seed: R.range(0, 9), rough: 0.2 });
    return r;
  },
};

// Trees: 'oak' (broadleaf) and 'pine', in sizes by canopy radius
const TREE_MATS = [MAT.leaf, MAT.leafB, MAT.leafC, MAT.leafB];
function modelTree(kind, r, v, mat) {
  const R = makeRng(hashSeed(v + 1, r * 10, kind === 'pine' ? 5 : 9)), box = r * 2 + 8;
  const m = new Relief(box + r * 3.2, box + r * 3.2);
  if (kind === 'pine') {
    const h = r * 3.1;
    for (let i = 0; i < 4; i++) {
      const q = 1 - i * 0.24;
      m.add((x, y) => { const a = Math.atan2(y, x), rr = r * q * (0.86 + 0.14 * Math.cos(a * 7 + i * 1.7 + v)), l = Math.hypot(x, y) / rr; return l > 1 ? -1 : h * (0.12 + i * 0.22) + h * 0.3 * (1 - l); }, r * q + 1, 0, 0, 0, { top: mat, tone: speck(0.3), round: r });
    }
  } else {
    const h = r * 1.7, leaf = { top: mat, tone: speck(0.42) };
    m.mound(0, 0, r * 0.86, h, leaf, { seed: R.range(0, 9), rough: 0.18, pow: 0.45 });
    const n = r > 8 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i + R.range(-0.25, 0.25)) / n * TAU, q = r * R.range(0.42, 0.62), s = r * R.range(0.38, 0.54);
      m.mound(Math.cos(a) * q, Math.sin(a) * q, s, h * R.range(0.75, 1.08), leaf, { seed: R.range(0, 9), rough: 0.12, pow: 0.4 });
    }
    m.mound(-r * 0.12, -r * 0.14, r * 0.42, h * 1.22, leaf, { seed: 3, rough: 0.12, pow: 0.4 });
  }
  return m;
}

// ---------------------------------------------------------------------------
const Kit = {
  stamp(k, v = 0, a = 0) {
    const t = ((Math.round(a / Stamps.TURN) % 72) + 72) % 72;
    return Stamps.get(`${k}/${v}/${t}`, () => KIT[k].call({ a: t * Stamps.TURN }, v).render());
  },
  // mat: a name in MAT, or a ramp with an `id` (mission tree colours)
  tree(kind, r, v, mat) {
    const q = clamp(Math.round(r), 4, 20), c = typeof mat === 'string' ? MAT[mat] : mat, id = typeof mat === 'string' ? mat : mat.id;
    return Stamps.get(`t/${kind}/${q}/${v}/${id}`, () => modelTree(kind, q, v, c).render());
  },
  of(p) { return p.k === 'oak' || p.k === 'pine' ? this.tree(p.k, p.r, p.v, p.m || 'leaf') : this.stamp(p.k, p.v, p.a); },
  // build p's model ahead of time, a big one over two calls: true once ready
  half: { key: '', model: null },
  warm(p) {
    if (p.k === 'oak' || p.k === 'pine' || p.k === 'bush') { this.of(p); return true; }
    const t = ((Math.round((p.a || 0) / Stamps.TURN) % 72) + 72) % 72, key = `${p.k}/${p.v || 0}/${t}`;
    if (Stamps.cache.has(key)) return true;
    if (this.half.key !== key) { this.half = { key, model: KIT[p.k].call({ a: t * Stamps.TURN }, p.v || 0) }; return false; }
    Stamps.cache.set(key, this.half.model.render()); this.half = { key: '', model: null };
    return true;
  },
  // props sorted by d, south first; reach: how far a stamp can stick out
  paint(g, props, d0, d1, reach = 130) {
    let i = lowerBound(props, d1 + reach) - 1;
    for (; i >= 0 && props[i].d > d0 - reach; i--) Stamps.put(g, this.of(props[i]), props[i].x, props[i].d, d1);
  },
};
