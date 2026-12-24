'use strict';
// ---------------------------------------------------------------------------
// Aircraft as models. The same idea as relief.js (solid parts on a height
// field, one sun, real shading), with what flying needs on top:
//   - a part has a thickness, so a wing hangs in the air with the fuselage
//     showing past it, and isn't a wall down to the ground;
//   - the whole airframe can roll, so a jet that banks shows it: one wing
//     drops, the other comes up and catches the light;
//   - paint is drawn flat, once, with ordinary canvas calls (a livery), and
//     the light does the rest. An elite is the same airframe in other paint.
//
// AirModel stands in for a PSprite anywhere (drawSpr, silhouettes, SPR).
// airKit(r, C) makes the parts: wing, fuselage, canopy, pod, fin, nozzle...
// Aircraft are laid out nose up, x across, y back, as the flat art was, so
// hit shapes and gun positions carry over.
// ---------------------------------------------------------------------------

const AIR_BANK = 0.66;        // the steepest roll, in radians
const AIR_AXIS = 6.7;         // the height a jet rolls about: the middle of its fuselage, so its nose stays put
const AIR_ROLLS = 4;          // steps to it each way
const AIR_BUDGET = 5;         // ms a frame to spend building new views in play
const NONE = -1e4;

// how a banked jet is passed to drawSpr: 1 level, up to 1.3 right wing down.
// bank is in screen terms (positive: sliding right); rot: the way it faces.
const bankSx = (bank, rot = 0) => 1 + clamp((bank || 0) * Math.cos(rot), -1, 1) * 0.3;
// The same for any aircraft in the air list: the bank its own flying gives it,
// or, if it has none, a lean into its turns and its sideslips, worked out from
// how it moved since it was last drawn. step: round it to this much (fewer views).
function airBank(e, step = 0) {
  const t = Game.t, v = e.lean || (e.lean = { t, x: e.x, y: e.y, rot: e.rot, b: 0, sx: 1 }), dt = t - v.t;
  if (dt > 0) {
    const c = Math.cos(e.rot), s = Math.sin(e.rot), slip = ((e.x - v.x) * c + (e.y - v.y) * s) / dt, w = angleDiff(e.rot, v.rot) / dt;
    if (dt < 0.2 && Math.abs(slip) < 900) v.b = lerp(v.b, clamp(w * 0.5 + slip / 300, -1, 1), 1 - Math.exp(-7 * dt)); else v.b = 0;
    v.t = t; v.x = e.x; v.y = e.y; v.rot = e.rot;
    const b = 0.3 * clamp((e.bank || 0) * c + v.b * (e.bank ? 0.35 : 1), -1, 1);
    // (a little slack, so it doesn't flicker between two views)
    if (!step) v.sx = 1 + b; else if (Math.abs(1 + b - v.sx) > step * 0.62) v.sx = 1 + clamp(Math.round(b / step), -1, 1) * step;
  }
  return v.sx;
}

class AirRelief extends Relief {
  constructor(w, h, opt = {}) {
    super(w, h, Object.assign({}, opt, { rot: 0, noShadow: true }));
    this.rot = opt.rot || 0;
    this.H.fill(NONE);
    this.roll = opt.roll || 0; this.cr = Math.cos(this.roll); this.sr = Math.sin(this.roll);
    this.zref = opt.zref === undefined ? 5 : opt.zref;       // the height drawn on the sprite's centre, and that it rolls about
    this.stamp = opt.stamp;
    this.maxH = NONE; this.minH = -NONE;
  }
  // f(lx, ly): the height of the part there, or -1 outside. opt.z: the height
  // the part sits at, for where it goes in a roll. mat: { paint(x, y) → rgb in
  // the airframe's own axes | top: ramp, tone }, wall, thick, shine, gloss
  add(f, rad, x, y, a, mat, opt = {}) {
    const { cr, sr } = this, ca0 = Math.cos(this.rot), sa0 = Math.sin(this.rot), c = this.cell, bx = opt.box;
    const zc = opt.z !== undefined ? opt.z : mat.z !== undefined ? mat.z : 5, lean = (zc - this.zref) * sr;
    const X = x * cr + lean, wx = X * ca0 - y * sa0, wy = X * sa0 + y * ca0, ca = Math.cos(a), sa = Math.sin(a);
    const ox = this.nx / 2, oy = this.ny / 2, id = this.parts.length;
    this.parts.push(Object.assign({ x, y, ca, sa }, mat, opt));
    const i0 = Math.max(0, Math.floor((wx - rad) / c + ox)), i1 = Math.min(this.nx - 1, Math.ceil((wx + rad) / c + ox));
    const j0 = Math.max(0, Math.floor((wy - rad) / c + oy)), j1 = Math.min(this.ny - 1, Math.ceil((wy + rad) / c + oy));
    if (i1 < i0 || j1 < j0) return this;
    const bw = i1 - i0 + 3, n = bw * (j1 - j0 + 3), F = new Float32Array(n).fill(NONE), U = new Float32Array(n), V = new Float32Array(n);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const px = (i + 0.5 - ox) * c, py = (j + 0.5 - oy) * c, mx = (px * ca0 + py * sa0 - lean) / cr, my = -px * sa0 + py * ca0;
      const ux = mx - x, uy = my - y, lx = ux * ca + uy * sa, ly = -ux * sa + uy * ca;
      if (bx && (lx < bx[0] || ly < bx[1] || lx > bx[2] || ly > bx[3])) continue;
      const h = f(lx, ly); if (h < 0) continue;
      const q = (j - j0 + 1) * bw + i - i0 + 1;
      F[q] = this.zref + (h - this.zref) * cr - mx * sr; U[q] = lx; V[q] = ly;
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const q = (j - j0 + 1) * bw + i - i0 + 1, h = F[q], k = j * this.nx + i;
      if (h === NONE || h <= this.H[k]) continue;
      let a1 = F[q + 1], a0 = F[q - 1], b1 = F[q + bw], b0 = F[q - bw];
      if (a1 === NONE) a1 = h; if (a0 === NONE) a0 = h; if (b1 === NONE) b1 = h; if (b0 === NONE) b0 = h;
      this.H[k] = h; this.P[k] = id; this.LX[k] = U[q]; this.LY[k] = V[q];
      this.GX[k] = (a1 - a0) / (2 * c); this.GY[k] = (b1 - b0) / (2 * c);
      if (h > this.maxH) this.maxH = h; if (h < this.minH) this.minH = h;
    }
    return this;
  }
  render() {
    const { nx, ny, H, P, ss, cell, parts, maxH, zref } = this, K = TILT / cell;
    const up = Math.max(0, Math.ceil((maxH - zref) * K / ss)) * ss + ss, down = Math.max(0, Math.ceil((zref - this.minH + 6) * K / ss)) * ss + ss, rows = ny + up + down;
    const on = new Uint8Array(nx * rows), R = new Float32Array(nx * rows), G = new Float32Array(nx * rows), B = new Float32Array(nx * rows);
    const hl = Math.hypot(SUN[0], SUN[1]), sx = SUN[0] / hl, sy = SUN[1] / hl, climb = SUN[2] / hl * cell, far = (maxH - this.minH) / climb, stride = Math.max(1.7, far / 40);
    const lit = (i, j, h) => {
      for (let t = 2; ; t += t < 10 ? 1 : stride) {
        const z = h + t * climb; if (z > maxH) return 1;
        const x = Math.round(i + sx * t), y = Math.round(j + sy * t);
        if (x < 0 || y < 0 || x >= nx || y >= ny) return 1;
        if (H[y * nx + x] > z + 0.5) return 0;
      }
    };
    const colour = (p, k, i, j, h) => {
      const gx = this.GX[k], gy = this.GY[k], l = Math.sqrt(gx * gx + gy * gy + 1), lx = this.LX[k], ly = this.LY[k];
      let d = Math.max(0, (-gx * SUN[0] - gy * SUN[1] + SUN[2]) / l);
      const sun = lit(i, j, h); if (!sun) d *= 0.36;
      const mx = p.x + lx * p.ca - ly * p.sa, my = p.y + lx * p.sa + ly * p.ca;
      let c, t = p.tone ? p.tone(lx, ly, h) : 0;
      if (Array.isArray(t)) { const L = lerp(0.26 + 0.92 * d, 1, p.glow || 0); c = [t[0] * L, t[1] * L, t[2] * L]; }
      else if (p.paint) { const q = p.paint(mx, my), L = lerp(0.26 + 0.92 * d + t, 1.05, p.lum ? p.lum(q) : 0); c = [q[0] * L, q[1] * L, q[2] * L]; }
      else c = rampAt(p.top, 0.06 + 0.96 * d + t);
      if (p.shine) {
        const q = Math.max(0, (-gx * HALF[0] - gy * HALF[1] + HALF[2]) / l), s = Math.pow(q, p.gloss || 30) * p.shine * (sun ? 1 : 0.15) * (p.lum && p.paint && p.lum(p.paint(mx, my)) ? 0.1 : 1);
        c = [c[0] + 235 * s, c[1] + 228 * s, c[2] + 200 * s];
      }
      return c;
    };
    const put = (r, i, c) => { const q = r * nx + i; on[q] = 1; R[q] = c[0]; G[q] = c[1]; B[q] = c[2]; };
    // north to south: what stands further south and higher covers what's behind
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const k = j * nx + i, id = P[k]; if (!id) continue;
      const p = parts[id], h = H[k], r0 = Math.max(0, Math.floor(j + up - (h - zref) * K)), c = colour(p, k, i, j, h);
      const kS = k + nx, hS = j < ny - 1 && P[kS] ? H[kS] : NONE, rS = hS === NONE ? rows : Math.floor(j + 1 + up - (hS - zref) * K);
      put(r0, i, c);
      if (h - hS < 1.1 || P[kS] === id && h - hS < 2.4) { for (let r = r0 + 1; r < rS && r < rows; r++) put(r, i, c); continue; }
      const end = Math.min(rows, rS, r0 + 1 + Math.round((p.thick === undefined ? 2.2 : p.thick) * K)), w = p.wallC || (p.wallC = p.wall ? rampAt(p.wall, 0.4) : [27, 29, 26]);
      for (let r = r0 + 1; r < end; r++) put(r, i, w);
    }
    const ow = this.ow, oh = rows / ss, cv = document.createElement('canvas'); cv.width = ow; cv.height = oh;
    const g = cv.getContext('2d'), im = g.createImageData(ow, oh), u = new Uint32Array(im.data.buffer), solid = new Uint8Array(ow * oh), need = ss * ss * 0.42;
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      let n = 0, r = 0, gg = 0, b = 0;
      for (let v = 0; v < ss; v++) for (let q = (y * ss + v) * nx + x * ss, e = q + ss; q < e; q++) if (on[q]) { n++; r += R[q]; gg += G[q]; b += B[q]; }
      if (n < need) continue;
      const o = y * ow + x; u[o] = snapRgb(r / n, gg / n, b / n); solid[o] = 1;
    }
    // pixels set by hand, over the model and under the outline (opt.stamp)
    if (this.stamp) {
      const cx = ow / 2, cy = Math.round((ny / 2 + up) / ss);
      this.stamp((x, y, rgb) => { const X = cx + x, Y = cy + y, o = Y * ow + X; if (X < 0 || Y < 0 || X >= ow || Y >= oh) return; u[o] = rgb; solid[o] = rgb ? 1 : 0; });
    }
    if (this.outline) {
      const u2 = u.slice();
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
        const o = y * ow + x; if (solid[o]) continue;
        if ((x > 0 && solid[o - 1]) || (x < ow - 1 && solid[o + 1]) || (y > 0 && solid[o - ow]) || (y < oh - 1 && solid[o + ow])) u2[o] = this.outline;
      }
      u.set(u2);
    }
    g.putImageData(im, 0, 0);
    return { img: cv, ax: ow / 2, ay: (ny / 2 + up) / ss };
  }
}

// ---------------------------------------------------------------------------
// opt: fixed (never turns: only its north view is built early), flat (never
// rolls), bank (leans into its turns, see airBank), rolls (headings whose every
// roll is worth building early), steps, px, room, zref, ss, stamp (sets single
// pixels by hand: for a jet that only ever faces north), props [[x, y, radius,
// blades]] (drawn live)
class AirModel {
  constructor(w, h, make, opt = {}) {
    this.w = w; this.h = h; this.make = make; this.opt = opt; this.model = this.air = true; this.props = opt.props;
    this.steps = opt.steps || ROT_STEPS; this.cache = new Map(); this.ms = 7;
  }
  get base() { return this.get(0); }
  has(angle, sx = 1) { return this.cache.has(this.key(angle, sx)); }
  key(angle, sx) { const N = this.steps; return (((Math.round(angle / TAU * N) % N) + N) % N) * 16 + clamp(Math.round((sx - 1) / 0.3 * AIR_ROLLS), -AIR_ROLLS, AIR_ROLLS) + 8; }
  get(angle = 0, sx = 1) {
    if (angle !== angle) angle = 0;
    const N = this.steps, k = ((Math.round(angle / TAU * N) % N) + N) % N, q = this.opt.flat ? 0 : clamp(Math.round((sx - 1) / 0.3 * AIR_ROLLS), -AIR_ROLLS, AIR_ROLLS), id = k * 16 + q + 8;
    let v = this.cache.get(id);
    if (v) return v;
    // building a view takes a few ms: in play, past this frame's share, make do
    // with the nearest there is, and leave it for a spare moment (warmModels)
    if (this.cache.size && (AirModel.busy() || this.opt.bank && q && AirModel.live)) {
      const l = this.cache.get(k * 16 + 8);
      if (l || q) AirModel.later(this, k * TAU / N, sx, id);
      if (l) return l;
      for (let d = 1; d <= 3; d++) if ((v = this.cache.get(((k + d) % N) * 16 + 8) || this.cache.get(((k - d + N) % N) * 16 + 8))) return v;
    }
    v = this.view(k * TAU / N, q / AIR_ROLLS * AIR_BANK); this.cache.set(id, v);
    return v;
  }
  // the view at this heading and roll, made now
  build(angle, sx = 1) {
    const id = this.key(angle, sx); if (this.asked) this.asked.delete(id);
    if (this.cache.has(id)) return;
    const N = this.steps, q = (id & 15) - 8;
    this.cache.set(id, this.view((id >> 4) * TAU / N, q / AIR_ROLLS * AIR_BANK));
  }
  view(rot, roll) { return { img: this.render(rot, roll, false), rot, roll }; }
  render(rot, roll, elite) {
    const t0 = performance.now(), o = this.opt, room = (o.room || Math.hypot(this.w, this.h)) + 14, ca = Math.abs(Math.cos(rot)), sa = Math.abs(Math.sin(rot));
    const w = this.w + 18, h = this.h + 18;
    const r = new AirRelief(o.room ? room : w * ca + h * sa, o.room ? room : w * sa + h * ca, { rot, roll, zref: o.zref, stamp: o.stamp, ss: o.ss || 3, px: o.px, outline: o.outline === undefined ? PC.ink : o.outline });
    this.make(r, elite);
    const m = r.render(), hh = Math.ceil(Math.max(m.ay, m.img.height - m.ay)), c = document.createElement('canvas');
    c.width = m.img.width; c.height = hh * 2; c.getContext('2d').drawImage(m.img, 0, hh - m.ay);
    const ms = performance.now() - t0; AirModel.spent += ms; this.ms = lerp(this.ms, ms, 0.3);
    return trimEven(c);
  }
  variant(v, kind) {
    if (kind !== 'elite') return PSprite.prototype.variant.call(this, v, kind);
    if (v.elite) return v.elite;
    if (AirModel.busy()) return eliteRecolor(v.img);
    return (v.elite = this.render(v.rot, v.roll, true));
  }
  static later(m, a, sx, id) {
    const w = m.asked || (m.asked = new Set());
    if (!w.has(id)) { w.add(id); AirModel.queue.push([m, a, sx]); }
  }
  static busy() {
    if (Game.state !== 'play' || !AirModel.live) return false;
    if (AirModel.frame !== App.tick) { AirModel.frame = App.tick; AirModel.spent = 0; }
    return AirModel.spent > AIR_BUDGET;
  }
}
AirModel.spent = 0; AirModel.frame = -1; AirModel.queue = [];
AirModel.live = true;       // (off: every view is built the moment it's asked for)

// turning propellers, over the airframe: a blurred disc square to the way it
// faces, seen from above and a little behind, and two blades caught in it
function drawProps(ctx, props, x, y, rot, scale, alpha) {
  const c = Math.cos(rot), s = Math.sin(rot);
  props.forEach(([px, py, pr], i) => {
    const cx = x + (px * c - py * s) * scale, cy = y + (px * s + py * c) * scale - 2.6 * scale, R = pr * scale, a = (App.tick || 0) * 1.35 + i * 0.9;
    const at = q => [cx + Math.cos(q) * c * R, cy + Math.cos(q) * s * R - Math.sin(q) * TILT * R];
    ctx.globalAlpha = 0.2 * alpha; ctx.fillStyle = '#d3cbb4'; ctx.beginPath();
    for (let k = 0; k < 14; k++) ctx.lineTo(...at(k / 14 * TAU)); ctx.fill();
    ctx.globalAlpha = 0.62 * alpha; ctx.lineWidth = 1.7;
    for (const [q, col] of [[a, '#292b27'], [a + 1.9, '#a09c8d']]) { ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(...at(q)); ctx.lineTo(...at(q + Math.PI)); ctx.stroke(); }
  });
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Paint: a livery is drawn flat (no light in it) in the airframe's own units
// and read back a point at a time. C: the colours it's asked to use.
// ---------------------------------------------------------------------------
const Livery = {
  cache: new Map(),
  get(key, w, h, draw, K = 6) {
    let f = this.cache.get(key);
    if (f) return f;
    const c = document.createElement('canvas'), cw = c.width = Math.ceil(w * K), ch = c.height = Math.ceil(h * K), g = c.getContext('2d', { willReadFrequently: true });
    g.setTransform(K, 0, 0, K, cw / 2, ch / 2); g.lineJoin = g.lineCap = 'round';
    draw(g);
    const D = g.getImageData(0, 0, cw, ch).data;
    f = (x, y) => { const o = (clamp(y * K + ch / 2 | 0, 0, ch - 1) * cw + clamp(x * K + cw / 2 | 0, 0, cw - 1)) * 4; return [D[o], D[o + 1], D[o + 2]]; };
    f.alpha = (x, y) => { const i = Math.floor(x * K + cw / 2), j = Math.floor(y * K + ch / 2); return i < 0 || j < 0 || i >= cw || j >= ch ? 0 : D[(j * cw + i) * 4 + 3]; };
    f.K = K; f.cw = cw; f.ch = ch; f.D = D;
    this.cache.set(key, f);
    return f;
  },
};
// The Directorate's charcoal and oxblood; an elite's gunmetal and gold; the
// Republic's greys. hull: upper surfaces, hull2: the darker of two tones.
const AIRCOL = {
  en: { hull: '#5b5c53', hull2: '#46473f', dark: '#2c2e28', line: 'rgba(12,13,11,0.55)', mark: '#942d28', mark2: '#64201b', edge: '#75766b', glass: 'amber', black: '#191a17' },
  elite: { hull: '#4b4d47', hull2: '#383a35', dark: '#24261f', line: 'rgba(6,7,6,0.6)', mark: '#e6bd45', mark2: '#a67c22', edge: '#6b6c62', glass: 'amber', black: '#121310', gold: true },
};
const airCol = (elite, over) => (elite ? AIRCOL.elite : over ? Object.assign({}, AIRCOL.en, over) : AIRCOL.en);

const GLASS_TINT = {
  amber: [[255, 196, 104], [226, 122, 46], [122, 46, 26]],
  blue: [[186, 224, 234], [96, 146, 166], [40, 66, 80]],
  pink: [[232, 170, 190], [170, 74, 108], [70, 30, 50]],
  dark: [[120, 126, 120], [54, 60, 58], [26, 29, 28]],
};

function airKit(r) {
  const both2 = f => { f(-1); f(1); };
  // the front and back edge of a planform (points round it) at span a
  const span = (P, a) => {
    let lo = 1e9, hi = -1e9;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [x0, y0] = P[j], [x1, y1] = P[i];
      if (a < Math.min(x0, x1) || a > Math.max(x0, x1)) continue;
      if (x0 === x1) { lo = Math.min(lo, y0, y1); hi = Math.max(hi, y0, y1); continue; }
      const y = y0 + (y1 - y0) * (a - x0) / (x1 - x0); if (y < lo) lo = y; if (y > hi) hi = y;
    }
    return lo > hi ? null : [lo, hi];
  };
  const bounds = P => [Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))];
  const foil = t => 2.6 * Math.sqrt(t) * (1 - t);
  // a pair of wings (or one, side ±1) from its right-hand planform: an aerofoil
  // t thick at the root, thinning to `tip` of that; z at the root, dz more at the tip;
  // down: it flies down the screen, so its leading edge is the lower one
  const wing = (P, mat, o = {}) => {
    const [a0, y0, a1, y1] = bounds(P), z = o.z === undefined ? 4 : o.z, dz = o.dz || 0, T = o.t || 2.2, tip = o.tip === undefined ? 0.45 : o.tip, fil = o.fillet || 0, c = o.cx || 0;
    r.add((u, v) => {
      const a = o.side ? u * o.side : Math.abs(u); if (a < a0 || a > a1) return -1;
      const e = span(P, a); if (!e || v < e[0] || v > e[1]) return -1;
      const s = (a - a0) / (a1 - a0), t0 = clamp((v - e[0]) / Math.max(1, e[1] - e[0]), 0, 1), t = o.down ? 1 - t0 : t0;
      return z + dz * s + foil(t) * T * (1 - s * (1 - tip)) + (fil ? fil * Math.exp(-(a - a0) / 2.6) : 0);
    }, Math.max(Math.hypot(a1, y0), Math.hypot(a1, y1)) + 1, c, 0, 0, mat, { box: [o.side === 1 ? a0 - 0.1 : -a1 - 0.1, y0 - 0.1, o.side === -1 ? -a0 + 0.1 : a1 + 0.1, y1 + 0.1], z: o.zc === undefined ? z + dz * 0.5 + T * 0.5 : o.zc, thick: o.thick === undefined ? 1.8 : o.thick });
  };
  // a body from its right-hand outline, nose to tail ([half width, y]); h: how
  // tall it is where it's widest; p: < 0.5 boxier, > 0.5 rounder; spine: a ridge
  const fuse = (prof, mat, o = {}) => {
    const y0 = prof[0][1], y1 = prof[prof.length - 1][1], wm = Math.max(...prof.map(p => p[0])), z = o.z === undefined ? 3.4 : o.z, H1 = o.h || wm * 0.95, p = o.p || 0.5, c = o.x || 0, cy = o.y || 0;
    const half = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [a, q] = prof[i - 1], [b, s] = prof[i]; return s === q ? b : a + (b - a) * (y - q) / (s - q); } return 0; };
    r.add((u, v) => {
      if (v < y0 || v > y1) return -1;
      const w = half(v), q = w > 0 ? u / w : 2; if (q * q >= 1) return -1;
      const sp = o.spine && v > o.spine[0] ? o.spine[2] * Math.exp(-u * u / 2.4) * smooth(o.spine[0], o.spine[0] + 6, v) * smooth(o.spine[1], o.spine[1] - 8, v) : 0;
      return z + H1 * Math.min(1, w / wm + 0.12) * Math.pow(1 - q * q, p) + sp;
    }, Math.max(Math.hypot(wm, y0), Math.hypot(wm, y1)) + 1, c, cy, o.a || 0, mat, { box: [-wm - 0.1, y0 - 0.1, wm + 0.1, y1 + 0.1], z: z + H1 * 0.5, thick: o.thick === undefined ? 4 : o.thick, ...(o.opt || {}) });
  };
  // a rounded pod: engine, tank, store. nose, tail: how much of its length tapers
  const pod = (x, y, w, l, mat, o = {}) => {
    const hw = w / 2, hl = l / 2, z = o.z === undefined ? 4 : o.z, h = o.h || hw * 1.2, n = (o.nose === undefined ? 0.3 : o.nose) * l, t = (o.tail === undefined ? 0.2 : o.tail) * l;
    r.add((u, v) => {
      if (Math.abs(v) > hl) return -1;
      let k = 1; if (n && v < -hl + n) k = Math.sqrt(1 - ((-hl + n - v) / n) ** 2); if (t && v > hl - t) k = Math.min(k, 1 - 0.42 * ((v - hl + t) / t) ** 1.5);
      const w1 = hw * k, q = u / (w1 || 1e-6); if (q * q >= 1) return -1;
      return z + h * k * Math.sqrt(1 - q * q);
    }, Math.hypot(hw, hl) + 1, x, y, o.a || 0, mat, { box: [-hw, -hl, hw, hl], z: z + h * 0.5, thick: o.thick === undefined ? 3 : o.thick });
  };
  // glass: one bubble, with frames across it
  const canopy = (y, rx, ry, o = {}) => {
    const z = o.z === undefined ? 7.6 : o.z, h = o.h || 2.6, T = GLASS_TINT[o.glass || 'amber'], fr = o.frames || [];
    r.add((u, v) => { const q = (u / rx) ** 2 + (v / ry) ** 2; return q >= 1 ? -1 : z + h * Math.pow(1 - q, 0.55); }, Math.max(rx, ry) + 1, o.x || 0, y, o.a || 0,
      { shine: o.shine === undefined ? 0.75 : o.shine, gloss: 26, glow: o.glow === undefined ? 0.45 : o.glow, tone: (u, v) => {
        const q = (u / rx) ** 2 + (v / ry) ** 2;
        if (q > 0.8 || fr.some(k => Math.abs(v - k) < 0.45)) return [40, 40, 36];
        const k = clamp((v / ry + 1) / 2 + u / rx * 0.18, 0, 1), i = k < 0.45 ? 0 : 1, f = i ? (k - 0.45) / 0.55 : k / 0.45, a = T[i], b = T[i + 1];
        return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)];
      } }, { z: z + h * 0.5, thick: 1 });
  };
  // an upright fin from (x0, y0) back to (x1, y1), h tall; cant: how far it
  // leans outward per unit up. In a roll you see its side.
  const fin = (x0, y0, x1, y1, h, mat, o = {}) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = -Math.atan2(x1 - x0, y1 - y0), z = o.z === undefined ? 6 : o.z, w = o.w || 1.7, k = Math.tan(r.roll) + (o.cant || 0), m = h * k;
    r.add((u, v) => {
      const t = v / L + 0.5; if (t < 0 || t > 1) return -1;
      const top = h * smooth(-0.05, o.sweep === undefined ? 0.5 : o.sweep, t);
      const lo = Math.min(0, m * top / h) - w / 2, hi = Math.max(0, m * top / h) + w / 2; if (u < lo || u > hi) return -1;
      return z + (Math.abs(m) < 0.4 ? top : clamp(u / k, 0, top));
    }, L / 2 + h + w, (x0 + x1) / 2, (y0 + y1) / 2, a, mat, { z, thick: 1.4 });
  };
  // a jet pipe pointing back: burnt metal with a black end
  const nozzle = (x, y, rad, l, o = {}) => {
    const z = o.z === undefined ? 4 : o.z;
    r.add((u, v) => { const w = rad * (1 - 0.14 * (v / l + 0.5)), q = u / w; return Math.abs(v) > l / 2 || q * q >= 1 ? -1 : z + rad * 1.25 * Math.sqrt(1 - q * q); }, Math.hypot(rad, l), x, y, o.a || 0,
      { tone: (u, v) => (v > l * 0.18 ? [20, 20, 18] : v > -l * 0.14 ? [116, 88, 66] : [84, 82, 74]) }, { z: z + rad * 0.6, thick: 2 });
  };
  // flat art blown up into something solid: its colours, rounded over at the edges.
  // key names it (it's traced once); W, H: how big the drawing is; z, t: where it sits, how deep
  const solid = (key, W, H, draw, o = {}) => {
    const p = Livery.get('solid ' + key, W, H, draw, o.K || 8), D = p.dist || (p.dist = edgeDistance(p)), z = o.z === undefined ? 6 : o.z, t = o.t || 1.8, e = o.round || 1.6;
    r.add((u, v) => {
      if (p.alpha(u, v) < 128) return -1;
      const q = Math.min(1, D[Math.floor(v * p.K + p.ch / 2) * p.cw + Math.floor(u * p.K + p.cw / 2)] / p.K / e);
      return z + t * Math.sqrt(1 - (1 - q) ** 2);
    }, Math.hypot(W, H) / 2, o.x || 0, o.y || 0, o.a || 0, { tone: (u, v) => p(u, v), shine: o.shine || 0, thick: o.thick === undefined ? 1.4 : o.thick }, { box: [-W / 2, -H / 2, W / 2, H / 2], z: z + t * 0.5 });
  };
  const slab = (x, y, w, l, z, mat, o = {}) => r.add((u, v) => (Math.abs(u) > w / 2 || Math.abs(v) > l / 2 ? -1 : z), Math.hypot(w, l) / 2 + 1, x, y, o.a || 0, mat, { z, thick: o.thick === undefined ? 1.4 : o.thick });
  const disc = (x, y, rad, z, mat, o = {}) => r.add((u, v) => { const q = Math.hypot(u, v) / rad; return q > 1 || q < (o.hole || 0) ? -1 : z + (o.dome || 0) * Math.sqrt(1 - q * q); }, rad + 1, x, y, 0, mat, { z, thick: o.thick === undefined ? 1.6 : o.thick });
  const barrel = (x, y0, y1, w, z, o = {}) => { slab(x, (y0 + y1) / 2, w, Math.abs(y0 - y1), z, { tone: (u) => (u < 0 ? [70, 72, 65] : [40, 41, 37]) }, { thick: 1 }); if (o.tip) slab(x, y1 + 1, w * 1.5, 2, z + 0.4, { tone: () => o.tip }, { thick: 1 }); };
  // a round with fins, slung or on a rail
  const missile = (x, y, l, w, o = {}) => {
    const nose = o.nose || [168, 56, 48], body = o.body || [168, 165, 150];
    pod(x, y, w, l, { tone: (u, v) => (v < -l * 0.28 ? nose : Math.abs(v - l * 0.12) < 0.6 ? [96, 97, 88] : body), shine: 0.2 }, { z: o.z === undefined ? 6 : o.z, nose: 0.3, tail: 0.05, thick: 1.4 });
    both2(s => slab(x + s * w * 0.75, y + l * 0.4, w * 0.8, l * 0.16, (o.z === undefined ? 6 : o.z) + 0.6, { tone: () => [92, 93, 85] }, { thick: 0.8 }));
  };
  return { both2, wing, fuse, pod, canopy, fin, nozzle, solid, slab, disc, barrel, missile, span };
}
// how far each opaque dot of a drawing is from its nearest edge, in dots
function edgeDistance(p) {
  const { cw, ch, D } = p, d = new Float32Array(cw * ch);
  for (let i = 0; i < d.length; i++) d[i] = D[i * 4 + 3] < 128 ? 0 : 1e6;
  const at = (x, y) => (x < 0 || y < 0 || x >= cw || y >= ch ? 0 : d[y * cw + x]);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = y * cw + x; if (d[i]) d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41); }
  for (let y = ch - 1; y >= 0; y--) for (let x = cw - 1; x >= 0; x--) { const i = y * cw + x; if (d[i]) d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41); }
  return d;
}
