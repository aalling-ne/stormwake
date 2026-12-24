'use strict';
// ---------------------------------------------------------------------------
// Models: the ground targets every mission shares, built in 3D (relief.js)
// instead of drawn flat. A ModelSprite stands in for a PSprite: same size,
// same centre, same rotation steps, and the ink outline that marks a target.
// It is modelled afresh at each heading, so the sun stays in the upper left
// however a tank turns, and it casts a real shadow.
// ---------------------------------------------------------------------------

class ModelSprite {
  // make(r): adds parts to a Relief at rotation 0, nose up. w, h: the size the
  // game takes it for. opt: room (footprint to model, for the shadow), lift
  // (units to draw it lower, so a tall model sits centred on its hit area),
  // base (height a turret rides at), water (no shadow), ss (samples per pixel),
  // fixed or swing: [heading, how far either side], the headings worth building early
  constructor(w, h, make, opt = {}) {
    this.w = w; this.h = h; this.make = make; this.opt = opt; this.model = true;
    this.steps = opt.steps || ROT_STEPS; this.cache = new Map();
  }
  get base() { return this.get(0); }
  get(angle = 0) {
    if (angle !== angle) angle = 0;
    const N = this.steps, k = ((Math.round(angle / TAU * N) % N) + N) % N;
    let v = this.cache.get(k);
    if (!v) { v = this.render(k * TAU / N); this.cache.set(k, v); }
    return v;
  }
  render(a) {
    const o = this.opt, room = o.room || Math.max(this.w, this.h) + 24, rw = o.roomW || room, rh = o.roomH || room;
    const ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));     // a long hull needs a wider plot as it turns
    const r = new Relief(Math.max(room * (o.roomW ? 0 : 1), rw * ca + rh * sa), Math.max(room * (o.roomH ? 0 : 1), rw * sa + rh * ca), { rot: a, split: true, noShadow: !!(o.water || o.base), base: o.base || 0, ss: o.ss, outline: PC.ink });
    this.make(r);
    const m = r.render(), lift = Math.round((o.lift || 0) * PX);
    // re-centre on the anchor, so drawSpr can treat it like any other sprite
    const hh = Math.max(m.ay, m.img.height - m.ay) + lift, c = img => {
      if (!img) return null;
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = hh * 2;
      cv.getContext('2d').drawImage(img, 0, hh - m.ay + lift); return trimEven(cv);
    };
    return { img: c(m.img), cast: c(m.cast), rot: a };
  }
  variant(v, kind) {
    if (kind === 'elite' && !v.elite) v.elite = eliteTrim(eliteRecolor(v.img), v.rot, ELITE_TRIM[this.name || (this.name = Object.keys(SPR).find(n => SPR[n] === this))], this.opt);
    return PSprite.prototype.variant.call(this, v, kind);
  }
}

// cut the empty margin off, keeping the centre where it is
function trimEven(cv) {
  const w = cv.width, h = cv.height, u = new Uint32Array(cv.getContext('2d').getImageData(0, 0, w, h).data.buffer);
  let mx = 0, my = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (u[y * w + x]) { mx = Math.max(mx, x < w / 2 ? w / 2 - x : x + 1 - w / 2); my = Math.max(my, y < h / 2 ? h / 2 - y : y + 1 - h / 2); }
  if (!mx || mx * 2 >= w && my * 2 >= h) return cv;
  const o = document.createElement('canvas'); o.width = mx * 2; o.height = my * 2;
  o.getContext('2d').drawImage(cv, mx - w / 2, my - h / 2); return o;
}

const RED_TIN = [150, 48, 38];

// Parts other model files share: tank hulls and turrets in any paint, a ship's
// outline from [half width, y] points, bow first.
const TREADS = (u, v) => (((v + 100) % 4) < 1.7 ? 0.42 : -0.1);

const tankModel = (ramp1, w = 1, l = 1) => r => {
  for (const s of [-1, 1]) r.box(s * 10 * w, 0, 7 * w, 34 * l, 6, { top: MAT.dark, wall: MAT.dark, tone: TREADS });
  for (const s of [-1, 1]) r.box(s * 9 * w, 0, 5 * w, 30 * l, 7.4, { top: ramp1, tone: (u, v) => (Math.abs(((v + 90) % 10) - 5) < 0.7 ? -0.2 : -0.04) });
  // hull: sloped nose, flat deck, engine grilles
  r.add((x, y) => (Math.abs(x) > 7.6 * w || Math.abs(y) > 15.5 * l ? -1 : 10 - Math.max(0, -y - 8 * l) * 0.62), 19 * l, 0, 0, 0,
    { top: ramp1, hw: 7.6 * w, hl: 15.5 * l, tone: (u, v) => (v > 7 * l && v < 14 * l && Math.abs(u) < 5.5 ? (((v + 60) % 2.6) < 1.2 ? -0.5 : -0.12) : Math.abs(v + 8 * l) < 0.6 ? -0.2 : 0.02) });
  r.box(-6 * w, 13 * l, 3, 5, 11, { top: MAT.timber });
};
const turretModel = (ramp1, rad, len, o = {}) => r => {
  r.box(0, -len / 2 - 3, o.bore || 2.6, len, 12, { top: MAT.steel, wall: MAT.dark, tone: (u, v) => (v < -len / 2 + 4 ? -0.4 : 0) });
  r.add((x, y) => { const q = Math.hypot(x / rad, (y - 1) / (rad * 1.12)); return q > 1 ? -1 : 11 + 4.6 * Math.sqrt(1 - q * q * 0.94); }, rad * 1.3, 0, 0, 0, { top: ramp1, round: rad, tone: speck(0.12) });
  r.cyl(-rad * 0.3, rad * 0.25, rad * 0.32, 17, { top: ramp1, tone: (u, v) => (Math.hypot(u, v) < rad * 0.17 ? -0.4 : 0.1) });
  r.box(rad * 0.35, rad * 1.02, rad * 0.9, 3.4, 13, { top: MAT.timber });
};
const hullShape = (pts, lift = 0) => (x, y) => {
  if (y < pts[0][1] || y > pts[pts.length - 1][1]) return -1;
  let i = 1; while (pts[i][1] < y) i++;
  const a = pts[i - 1], b = pts[i], w = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1] || 1);
  return Math.abs(x) <= w - lift ? 1 : -1;
};

// What the acts' model files build with: paints, slabs and prisms, sandbags,
// gun barrels, running gear.
function modelParts() {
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
  // eight points: a and b are where its long and short edges reach
  const OCT = (a, b) => [[-b, -a], [b, -a], [a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b]];
  // a railway car's running gear
  const bogies = (r, y, w = 13) => { for (const s of [-1, 1]) for (const q of [-5, 3]) r.box(s * w, y + q + 1, 3, 5, 5, { top: MAT.dark, wall: MAT.dark }); };
  const under = (r, l) => { r.box(0, 0, 20, l, 4, { top: MAT.dark }); bogies(r, -l * 0.34); bogies(r, l * 0.34); for (const s of [-1, 1]) r.box(0, s * (l / 2 + 2), 3, 4, 5, { top: MAT.steel }); };
  // shuttering lines and stains down a concrete wall; paint blotched over plate
  const seams = (p, q = 9) => (u, z) => (((u + 900) % p) < 1 || (z % q) < 0.9 ? -0.14 : 0) + (Noise.at(u * 4 + 9, z * 0.7) > 0.7 ? -0.12 : 0);
  const camo = (k, c1 = [92, 74, 52]) => (u, v) => (Noise.at(u * 1.5 + k, v * 1.5 + k * 3) > 0.6 ? c1.map(q => q + (Noise.grain(u + 90, v + 90) - 0.5) * 12) : (((v + 400) % 12) < 1 ? -0.22 : 0));
  // a burnt-out copy of whatever is built through it: blackened, rusting, bitten into
  const burnt = r => {
    const q = Object.create(r), k = r.parts.length * 7;
    q.add = (f, rad, x, y, a, mat, opt) => {
      r.add((u, v) => { const h = f(u, v); if (h < 3) return h; const n = Noise.at((u + x) * 1.7 + 40 + k, (v + y) * 1.7 + 90); return n > 0.7 ? h * 0.42 : n > 0.62 ? h * 0.78 : h; }, rad, x, y, a,
        { ...mat, top: MAT.tar, wall: MAT.coal, face: undefined, tone: (u, v) => { const n = Noise.at((u + x) * 2.4 + 7, (v + y) * 2.4 + 31), t = mat.tone && mat.tone(u, v, 9); return n > 0.68 ? [104, 62, 38] : (typeof t === 'number' ? t * 0.7 : 0) + (n - 0.5) * 0.5; } }, opt);
      return q;
    };
    return q;
  };
  return { M, OLV, HVY, REPB, YEL, RED, AMB, BLK, GLS, both2, stripes, rivets, slab, prism, poly, bag, pit, barrel, OCT, bogies, under, seams, camo, burnt };
}

function buildModels() {
  const M = (w, h, make, o) => new ModelSprite(w, h, make, o);
  const OLV = MAT.oliveHi, HVY = MAT.heavy, TAN = MAT.sandy;
  SPR.tank = M(30, 38, tankModel(OLV));
  SPR.tankTurret = M(18, 40, turretModel(OLV, 7, 17), { base: 8 });
  SPR.flak = M(30, 38, tankModel(TAN));
  SPR.htank = M(40, 50, r => {
    tankModel(HVY, 1.32, 1.3)(r);
    for (const s of [-1, 1]) r.box(s * 15.6, 0, 1.8, 36, 9, { top: MAT.steel, tone: (u, v) => (((v + 90) % 9) < 1 ? -0.4 : 0) });
    r.box(0, 14, 19, 2.6, 13.4, { top: [RED_TIN, RED_TIN].map(c => c) });
  });
  SPR.htankTurret = M(24, 60, r => {
    r.box(0, -16, 3.4, 22, 14, { top: MAT.steel, wall: MAT.dark }); r.box(0, -26.5, 5.6, 4, 14.6, { top: MAT.dark });
    r.add((x, y) => { const q = Math.max(Math.abs(x) / 9.4, Math.abs(y) / 10.4, (Math.abs(x) + Math.abs(y)) / 15.6); return q > 1 ? -1 : 13 + 6 * Math.min(1, (1 - q) * 3.2); }, 13, 0, 0, 0, { top: HVY, hw: 9.4, hl: 10.4 });
    r.cyl(3.4, 3, 3, 21, { top: HVY, tone: (u, v) => (Math.hypot(u, v) < 1.6 ? -0.45 : 0) });
    r.box(-6, 6, 3.4, 3.4, 19.6, { top: [RED_TIN, RED_TIN] });
  }, { base: 10 });
  SPR.truck = M(20, 38, r => {
    r.box(0, 0, 13, 32, 4, { top: MAT.dark });
    for (const s of [-1, 1]) for (const y of [-11, 6, 12]) r.box(s * 6.6, y, 2.4, 5.4, 5, { top: MAT.tar });
    r.box(0, -14.5, 11, 5, 8, { top: OLV }); r.box(0, -9.5, 13, 7, 13, { top: OLV, wall: MAT.glass, tone: (u, v) => (v < -1.6 ? [96, 132, 138] : 0) });
    r.vault(0, 5.4, 14, 22, 10, 16, { top: MAT.canvas, tone: (u, v) => (((v + 90) % 5.4) < 1 ? -0.2 : 0.02) });
  });

  // ---- guns and their pits ----
  SPR.aaBase = M(42, 42, r => {
    r.cyl(0, 0, 13, 1.2, { top: MAT.soil, tone: speck(0.4) });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 15; i++) {
      const a = (i + k * 0.5) / 15 * TAU, q = 15.6 - k * 0.8;
      r.add((x, y) => { const z = (x / 4) ** 2 + (y / 2.9) ** 2; return z > 1 ? -1 : 3 + k * 3 + 2.4 * Math.sqrt(1 - z); }, 5, Math.sin(a) * q, -Math.cos(a) * q, a, { top: MAT.sandbag, tone: () => (i % 3 - 1) * 0.07, round: 3 });
    }
  });
  SPR.aaTurret = M(16, 38, r => {
    for (const s of [-1, 1]) { r.box(s * 2.7, -10, 2, 15, 9, { top: MAT.steel, wall: MAT.dark }); r.box(s * 2.7, -17, 3, 2.6, 9.4, { top: MAT.dark }); }
    r.box(0, 1, 12, 11, 10, { top: OLV }); r.box(0, -3.4, 14, 2, 13, { top: OLV });
    r.box(0, 3, 5, 5, 11.4, { top: MAT.dark });
  }, { base: 5 });
  SPR.bunker = M(42, 38, r => {
    r.add((x, y) => { const q = Math.max(Math.abs(x) / 19, Math.abs(y) / 17, (Math.abs(x) / 19 + Math.abs(y) / 17) / 1.42); return q > 1 ? -1 : 12 * Math.min(1, (1 - q) * 3.4 + 0.34); }, 27, 0, 0, 0,
      { top: MAT.concrete, wall: MAT.concrete, hw: 19, hl: 17, tone: (u, v, h) => (h > 11.8 ? blotch(0.5)(u, v) - 0.06 : 0) + (Math.abs(((u + 60) % 9) - 4.5) < 0.5 ? -0.1 : 0) });
    r.ring(0, 0, 11, 8.6, 13.6, { top: MAT.concrete }); r.cyl(0, 0, 8.6, 12.2, { top: MAT.dark });
    r.add((x, y) => (Math.abs(x) < 8 && Math.abs(y) < 1.6 ? 9.6 : -1), 9, 0, 13.4, 0, { top: MAT.tar, hw: 8, hl: 1.6 });
  }, { lift: 2 });
  SPR.samBase = M(38, 38, r => {
    r.box(0, 0, 34, 34, 2.6, { top: MAT.concrete, tone: (u, v) => { const e = Math.max(Math.abs(u), Math.abs(v)); return e > 11.6 && e < 14 ? (((u + v + 100) % 7) < 3.5 ? [199, 154, 46] : -0.4) : blotch(0.3)(u, v) - 0.14; } });
    r.cyl(0, 0, 9, 5, { top: MAT.steel });
  });
  SPR.samLauncher = M(22, 44, r => {
    r.box(0, 1, 9, 17, 9, { top: OLV }); r.box(0, 7, 14, 6, 11, { top: OLV });
    for (const s of [-1, 1]) r.add((x, y) => (Math.abs(x) > 2.3 || y < -20 || y > 5 ? -1 : 13 - y * 0.12 + Math.sqrt(Math.max(0, 5.3 - x * x)) * 0.9 - Math.max(0, -y - 16) * 0.5), 21, s * 4.6, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 2.3, hl: 20, tone: (u, v) => (v < -15.4 ? RED_TIN : Math.abs(v + 2) < 0.8 ? -0.3 : 0) });
  }, { base: 5 });

  // ---- depots and airfields ----
  SPR.fuel = M(34, 34, r => {
    r.add((x, y) => { const q = Math.hypot(x, y) / 14.6; return q > 1 ? -1 : 15 + 3.4 * Math.sqrt(1 - q * q); }, 16, 0, 0, 0, { top: MAT.white, wall: MAT.white, round: 14.6,
      tone: (u, v) => { const q = Math.hypot(u, v); return q > 13.2 ? -0.22 : Math.abs(q - 9) < 0.7 ? -0.1 : (Math.abs((Math.atan2(v, u) / TAU * 8 + 8) % 1 - 0.5) > 0.47 ? -0.09 : 0) + blotch(0.12)(u, v); },
      face: (u, z) => (z > 8 && z < 11.5 ? RED_TIN : Noise.at(u * 3 + 9, z) > 0.72 ? [140, 104, 78] : 0) });
    r.cyl(0, 0, 2.6, 20, { top: MAT.steel }); r.box(8, 4, 2, 10, 17.4, { top: MAT.steel }, 0.9);
  }, { lift: 3 });
  SPR.warehouse = M(72, 48, r => {
    r.gable(0, 0, 44, 68, 13, 21, { top: MAT.tin, wall: MAT.tin, tone: (u, v) => ribs(5, 0.1)(u, v) - 0.12 + (Math.abs(u) < 1 ? 0.2 : 0) + (Math.abs(Math.abs(v) - 19) < 3.2 && Math.abs(u + 10) < 5 ? -0.3 : 0) + (Math.abs(v) < 5 && Math.abs(u + 10) < 4 ? 0 : 0),
      face: (u, z, s) => (s === 1 || s === 3 ? (Math.abs(Math.abs(u) - 16) < 7 && z < 10 ? -0.36 : z > 10.5 && z < 12 ? RED_TIN : 0) : 0) }, Math.PI / 2);
    for (const x of [-22, 0, 22]) r.box(x, -1, 5, 5, 24, { top: MAT.dark, wall: MAT.steel });
    r.add((x, y) => (Math.abs(x) < 6 && Math.abs(y) < 2 ? 17.4 - y * 0.36 : -1), 7, 6, 9.4, 0, { top: [RED_TIN, RED_TIN], hw: 6, hl: 2 });
  }, { room: 116, lift: 3 });
  SPR.hangar = M(88, 66, r => {
    r.vault(0, 0, 58, 80, 5, 25, { top: MAT.hangar, wall: MAT.steel, tone: (u, v) => (((v + 100) % 10) < 1.8 ? 0.13 : 0) + blotch(0.2)(u, v) + (Math.abs(u) < 2.4 ? -0.16 : 0) + (v < -26 && v > -34 ? -0.05 : 0), face: (u, z, s) => ((s === 0 || s === 2) && Math.abs(u) < 24 && z < 18 ? -0.4 : 0) }, Math.PI / 2);
    // the Directorate's red band, by the doors
    r.vault(30, 0, 58, 5, 5.2, 25.2, { top: MAT.redPaint }, Math.PI / 2); r.vault(22.6, 0, 58, 2, 5.2, 25.2, { top: MAT.redPaint }, Math.PI / 2);
    r.box(41, 0, 3, 60, 9, { top: MAT.concrete }); r.box(-41, 0, 3, 60, 9, { top: MAT.concrete });
    for (const x of [-24, 0, 24]) r.box(x, 0, 6, 4, 27.4, { top: MAT.dark, wall: MAT.steel });
  }, { room: 146, lift: 4 });
  SPR.tower = M(30, 30, r => {
    r.box(0, 0, 28, 28, 11, { top: MAT.stone, wall: MAT.plaster, tone: blotch(0.3), face: windows(7, 4, 8) });
    r.box(1, -1, 15, 15, 33, { top: MAT.stone, wall: MAT.plaster, face: windows(8, 18, 24) });
    r.add((x, y) => { const q = Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) / 1.42); return q > 11 ? -1 : 41; }, 15, 1, -1, 0, { top: MAT.white, wall: MAT.glass, hw: 11, hl: 11, face: (u, z) => (z > 32 ? 0.55 : 0), tone: (u, v) => { const q = Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) / 1.42); return q > 9 ? RED_TIN : 0; } });
    r.box(4, -4, 1.6, 1.6, 55, { top: MAT.steel }); r.box(-3, 2, 5, 3, 44, { top: MAT.steel });
  }, { room: 116, lift: 8 });
  SPR.radarBase = M(36, 36, r => {
    r.cyl(0, 0, 16, 5, { top: MAT.concrete, tone: (u, v) => (Math.abs(Math.hypot(u, v) - 12.6) < 0.9 ? [199, 154, 46] : blotch(0.3)(u, v)) });
    r.box(0, 0, 13, 13, 12, { top: OLV }); r.cyl(0, 0, 4, 16, { top: MAT.steel });
  });
  SPR.radarDish = M(40, 16, r => {
    r.box(0, 4, 3, 8, 19, { top: MAT.steel });
    r.add((x, y) => { const c = y + 3 - x * x * 0.018; return Math.abs(x) > 18 || Math.abs(c) > 2 ? -1 : 26 - Math.abs(x) * 0.1 + c * 1.2; }, 20, 0, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 18, hl: 4, tone: (u, v) => (((u + 60) % 6) < 1.2 ? -0.24 : 0) });
    r.box(0, -8, 2, 9, 22, { top: MAT.redTin });
  }, { base: 15 });

  // ---- warships ----
  SPR.boat = M(20, 56, r => {
    const H = [[0, -27], [3.4, -22], [6, -15], [8.4, -3], [8.6, 18], [7.2, 26]], f = hullShape(H), g = hullShape(H, 2);
    r.add((x, y) => (f(x, y) < 0 ? -1 : 6 + Math.max(0, -y - 10) * 0.2), 30, 0, 0, 0, { top: MAT.steel, wall: MAT.steel, hw: 8, hl: 27 });
    r.add((x, y) => (g(x, y) < 0 || y > 24 ? -1 : 6.3 + Math.max(0, -y - 10) * 0.2), 30, 0, 0, 0, { top: MAT.deck, tone: ribs(4, 0.12) });
    r.box(0, 1, 10, 13, 13, { top: MAT.steel, wall: MAT.steel, face: (u, z) => (z > 8 && z < 11 ? [70, 104, 112] : 0) }); r.box(0, 3, 7, 7, 17, { top: MAT.tin });
    r.box(0, 7, 1.6, 1.6, 26, { top: MAT.steel }); r.box(0, 18, 7, 7, 9, { top: MAT.dark });
  }, { water: true, room: 64, lift: 2 });
  SPR.destroyer = M(70, 276, r => {
    const H = [[0, -136], [6, -122], [12, -106], [20, -80], [27, -54], [32, -14], [33, 30], [33, 84], [29, 118], [22, 133], [12, 135]], f = hullShape(H), g = hullShape(H, 3.4);
    const sheer = y => 9 + Math.max(0, -y - 40) * 0.055;
    r.add((x, y) => (f(x, y) < 0 ? -1 : sheer(y) + 1.6), 140, 0, 0, 0, { top: MAT.steel, wall: MAT.steel, hw: 33, hl: 136 });
    r.add((x, y) => (g(x, y) < 0 ? -1 : sheer(y) + 1.7), 140, 0, 0, 0, { top: MAT.deck, tone: (u, v) => (((v + 400) % 7) < 1.2 ? -0.13 : 0) + (Math.abs(u) < 0.8 ? -0.08 : 0) + blotch(0.22)(u, v) });
    // capstans and anchor chains on the forecastle
    for (const s of [-1, 1]) { r.cyl(s * 4.6, -103, 2.2, 17, { top: MAT.steel }); r.box(s * 3.6, -113, 1, 15, 15.6, { top: MAT.dark }, s * -0.14); }
    // gun rings
    for (const [y, q] of [[-82, 12.4], [-50, 12.4], [86, 12.4]]) { r.cyl(0, y, q, 13.6, { top: MAT.steel, wall: MAT.dark }); r.cyl(0, y, q - 2, 13.8, { top: MAT.dark }); }
    for (const s of [-1, 1]) { r.cyl(17 * s, 62, 8.4, 13, { top: MAT.steel }); r.cyl(17 * s, 62, 6.6, 13.2, { top: MAT.dark }); }
    // bridge, stepped back, windows all round
    const st = { top: MAT.tin, wall: MAT.steel, tone: speck(0.14) };
    r.box(0, 2, 38, 46, 19, { ...st, face: windows(6, 13, 16, { w: 2.4 }) });
    r.box(0, -2, 29, 32, 28, { ...st, face: windows(5, 22, 25, { w: 3 }) });
    r.box(0, -7, 33, 9, 33, { top: MAT.white, wall: MAT.steel, face: (u, z) => (z > 28 && z < 32 ? [74, 110, 118] : 0) });
    r.cyl(0, 5, 5, 38, { top: MAT.tin, wall: MAT.steel }); r.box(0, 5, 17, 2.4, 42, { top: MAT.steel }); r.box(0, 5, 2, 2, 58, { top: MAT.steel });
    for (const s of [-1, 1]) { r.box(s * 21, 6, 5, 17, 17, { top: MAT.timber, wall: MAT.timber }); r.box(s * 21, 6, 2.6, 14, 18, { top: MAT.white }); }
    // funnel with its red band, raked aft
    r.add((x, y) => ((x / 8.4) ** 2 + (y / 12.5) ** 2 <= 1 ? 35 - y * 0.22 : -1), 14, 0, 38, 0, { top: MAT.steel, wall: MAT.steel, round: 9, face: (u, z) => (z > 22 && z < 28 ? RED_TIN : 0) });
    r.add((x, y) => ((x / 5.8) ** 2 + (y / 9.6) ** 2 <= 1 ? 35.4 - y * 0.22 : -1), 11, 0, 38, 0, { top: MAT.tar });
    // after deckhouse, torpedo tubes, depth charges, the landing circle
    r.box(0, 63, 15, 15, 19, { ...st, face: windows(6, 12, 15) }); r.box(0, 65, 7, 6, 24, { top: MAT.tin });
    for (const x of [-3.6, 0, 3.6]) r.vault(x, 104, 3, 17, 13, 15.6, { top: MAT.tin, wall: MAT.dark });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) r.cyl(s * (15 - i * 0.6), 109 + i * 5, 2.1, 13.4, { top: MAT.timber });
    r.add((x, y) => { const q = Math.hypot(x, y); return q > 7 && q < 8.6 || (Math.abs(x) < 0.9 && Math.abs(y) < 4) ? 11.2 : -1; }, 9, 0, 122, 0, { top: MAT.white });
  }, { water: true, roomW: 78, roomH: 284, lift: 3 });
  SPR.navalTurret = M(22, 48, r => {
    for (const s of [-1, 1]) { r.box(s * 3.4, -14, 2.4, 18, 19, { top: MAT.steel, wall: MAT.dark }); r.box(s * 3.4, -22, 3.2, 3, 19.4, { top: MAT.dark }); }
    r.add((x, y) => { const w = y < -4 ? 7 + (y + 10) * 0.4 : 9.6 - Math.max(0, y - 4) * 0.3; return Math.abs(x) > w || y < -10 || y > 10 ? -1 : 22 - Math.max(0, -y - 3) * 0.6; }, 14, 0, 0, 0, { top: MAT.tin, wall: MAT.steel, hw: 9, hl: 10, tone: speck(0.1) });
    r.box(5, 5, 3.4, 3.4, 24, { top: MAT.steel }); r.box(-3, 5, 5, 2, 23.4, { top: [RED_TIN, RED_TIN] });
  }, { base: 14 });
}

// Each heading of a model takes a few milliseconds to build, a carrier's tens.
// Do it in the menus' spare moments, so a tank's first turn never costs a
// frame in play. Whatever isn't ready by then is built when it's first drawn.
// In play it carries on only when a frame has more than enough time left over,
// starting with the views an aircraft was drawn without (AirModel.queue).
function warmModels() {
  const jobs = [];
  for (const s of new Set(Object.values(SPR).flat())) {
    if (!s || !s.model) continue;
    const N = s.steps, big = Math.max(s.w, s.h) > 90 && !s.air;            // ships only ever lean a little off north or south
    const { fixed, swing } = s.opt;                              // never turns; or turns only so far either side of a heading
    for (let k = 0; k < N; k++) if (fixed ? k === 0 : swing ? Math.abs(angleDiff(k * TAU / N, swing[0])) <= swing[1] : !big || Math.min(k, N - k) <= 3 || k === N / 2) {
      const a = k * TAU / N, ns = Math.min(k % (N / 2), N / 2 - k % (N / 2));
      jobs.push([big || s.air && ns < 2 ? 0 : s.air ? 1 : 2, s, a, 1]);
      if (s.air && s.opt.bank) for (const q of [-0.15, 0.15]) jobs.push([ns < 5 ? 2 : 3, s, a, 1 + q]);
    }
    for (const a of s.opt.rolls || []) for (let q = -AIR_ROLLS; q <= AIR_ROLLS; q++) if (q) jobs.push([1, s, a, 1 + q / AIR_ROLLS * 0.3]);
  }
  jobs.sort((a, b) => a[0] - b[0]);
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f) : f => setTimeout(() => f({ timeRemaining: () => 8 }), 60);
  const run = dl => {
    const Q = AirModel.queue;
    while (Q.length && Q[0][0].has(Q[0][1], Q[0][2])) Q.shift();
    if (Game.state === 'play') {
      const j = Q[0] || jobs[0] && jobs[0].slice(1);
      if (j && dl.timeRemaining() > (j[0].ms || 9) * 1.5) { (Q.length ? Q : jobs).shift(); j[0].build ? j[0].build(j[1], j[2]) : j[0].get(j[1]); }
      setTimeout(() => idle(run), Q.length || jobs.length ? 40 : 400); return;
    }
    if (Q.length || jobs.length) do { const j = Q.length ? Q.shift() : jobs.shift().slice(1); j[0].build ? j[0].build(j[1], j[2]) : j[0].get(j[1]); } while ((Q.length || jobs.length) && dl.timeRemaining() > 8);
    if (Q.length || jobs.length) idle(run); else setTimeout(() => idle(run), 1500);
  };
  if (jobs.length) idle(run);
}
