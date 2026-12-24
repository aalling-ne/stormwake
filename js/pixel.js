'use strict';
// ---------------------------------------------------------------------------
// Pixel pipeline. The game is drawn into a 300x400 frame (half the logical
// 600x800 space), every pixel is snapped to a limited, grimy palette, and the
// frame is upscaled with hard edges (optionally with CRT scanlines).
// Also: a built-in 5x7 bitmap font and pre-rotated pixel sprites.
// ---------------------------------------------------------------------------

const PX = 0.5;                    // game pixels per logical unit
const LW = W * PX, LH = H * PX;    // 300 x 400

const PALETTE = [
  // grimy neutrals
  '#0e0f0d', '#1b1d1a', '#292b27', '#383a35', '#494b44', '#5c5d55', '#717068', '#88867b',
  '#a09c8d', '#b9b3a0', '#d3cbb4', '#ebe2c8',
  // olive drab
  '#1d2616', '#28331d', '#344126', '#424f2e', '#525e36', '#636e40', '#76804c', '#8c935a',
  // mud, earth, sand
  '#2a2018', '#3b2d21', '#4f3b2a', '#664c34', '#7d5f3f', '#977650', '#b0915f', '#c4aa74',
  // dirty sea
  '#131c22', '#1a2830', '#22353e', '#2c444c', '#38545a', '#4a6769', '#5f7c79', '#7b958c',
  // rust and fire
  '#3a1612', '#5a2116', '#7e2f1b', '#a3421f', '#c75b26', '#e08236', '#efb055', '#f7d88a', '#fff6d6',
  // accents
  '#8e2b26', '#b8483a', '#c79a2e', '#e3c24e', '#6b4e73', '#9a7aa6', '#c2577a', '#5f8f4a',
  '#8fbf5c', '#5d8aa0', '#8fb8c9',
  // meadow, wheat, pine; terracotta and slate; clear shallows (scenery)
  '#4a5a2a', '#6f7f3a', '#869447', '#a39048', '#bda75a', '#d6c47e', '#1c2c22', '#2a4030', '#3c573e',
  '#4a2a20', '#744032', '#9c5a3e', '#b9775a', '#2c3034', '#43484c', '#5b6266', '#788084', '#3a6266', '#4f807d', '#79a79c',
  // drab earth, between the olives and the browns (so bare ground doesn't flicker between them)
  '#45402f', '#57503c', '#6b6248', '#7f7556', '#968a66',
  // cold haze: ice, overcast, far sea
  '#8a9ea6', '#a3b6bc',
  // snow
  '#c4cccb', '#e0e5e1',
];
const PAL_RGB = PALETTE.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);

// Named colours used by code (all palette entries)
const PC = {
  ink: '#0e0f0d', coal: '#1b1d1a', dark: '#292b27', iron: '#383a35', steel: '#5c5d55', grey: '#88867b',
  ash: '#a09c8d', bone: '#d3cbb4', white: '#ebe2c8', hot: '#fff6d6',
  olive: '#636e40', khaki: '#8c935a', sand: '#c4aa74',
  rust: '#a3421f', orange: '#e08236', amber: '#efb055', red: '#8e2b26', redHi: '#b8483a',
  mustard: '#c79a2e', yellow: '#e3c24e', violet: '#9a7aa6', pink: '#c2577a',
  green: '#5f8f4a', greenHi: '#8fbf5c', blue: '#5d8aa0', blueHi: '#8fb8c9',
};

let LUT = null;
function buildLUT() {
  LUT = new Uint32Array(32768);
  for (let r = 0; r < 32; r++) for (let g = 0; g < 32; g++) for (let b = 0; b < 32; b++) {
    const R = r * 8 + 4, G = g * 8 + 4, B = b * 8 + 4;
    let best = 0, bd = Infinity;
    for (let i = 0; i < PAL_RGB.length; i++) {
      const p = PAL_RGB[i], rm = (R + p[0]) / 2;
      const dr = R - p[0], dg = G - p[1], db = B - p[2];
      const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
      if (d < bd) { bd = d; best = i; }
    }
    const p = PAL_RGB[best];
    LUT[(r << 10) | (g << 5) | b] = ((255 << 24) | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0;
  }
  // every palette colour maps exactly to itself, so snapping is idempotent
  for (const p of PAL_RGB) LUT[((p[0] >> 3) << 10) | ((p[1] >> 3) << 5) | (p[2] >> 3)] = ((255 << 24) | (p[2] << 16) | (p[1] << 8) | p[0]) >>> 0;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.47);
const hexToU32 = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; };

// Snap a canvas (or the region x, y, w, h of it) to the palette.
// opts: x/y (region origin), dither (strength), alpha (threshold), outline (hex colour).
// Pixels that already hold a palette colour are left alone.
function pixelize(g, w, h, opts = {}) {
  const x0 = Math.round(opts.x || 0), y0 = Math.round(opts.y || 0);
  w = Math.round(w); h = Math.round(h);
  if (w <= 0 || h <= 0) return;
  const img = g.getImageData(x0, y0, w, h);
  const u = new Uint32Array(img.data.buffer);
  const dz = opts.dither || 0, at = opts.alpha || 0;
  for (let y = 0; y < h; y++) {
    const row = y * w, by = ((y + y0) & 3) * 4;
    for (let x = 0; x < w; x++) {
      const i = row + x, p = u[i], a = p >>> 24;
      if (a === 0 || (at && a < at)) { u[i] = 0; continue; }
      let r = p & 255, gg = (p >>> 8) & 255, b = (p >>> 16) & 255;
      if (a === 255 && LUT[((r >> 3) << 10) | ((gg >> 3) << 5) | (b >> 3)] === p) continue;
      if (dz) {
        const t = BAYER[by + ((x + x0) & 3)] * dz;
        r += t; gg += t; b += t;
        r = r < 0 ? 0 : r > 255 ? 255 : r; gg = gg < 0 ? 0 : gg > 255 ? 255 : gg; b = b < 0 ? 0 : b > 255 ? 255 : b;
      }
      u[i] = LUT[((r >> 3) << 10) | ((gg >> 3) << 5) | (b >> 3)];
    }
  }
  if (opts.outline) {
    const o = hexToU32(opts.outline), solid = new Uint8Array(w * h);
    for (let i = 0; i < u.length; i++) solid[i] = u[i] ? 1 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) u[i] = o;
    }
  }
  g.putImageData(img, x0, y0);
}

// Full-frame palette snap (no dither: posterises glows into hard bands).
function paletteFrame(g, lut = LUT) {
  const img = g.getImageData(0, 0, LW, LH);
  const u = new Uint32Array(img.data.buffer);
  for (let i = 0; i < u.length; i++) {
    const p = u[i];
    u[i] = lut[(((p & 255) >> 3) << 10) | ((((p >>> 8) & 255) >> 3) << 5) | (((p >>> 16) & 255) >> 3)];
  }
  g.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------------------
// 5x7 bitmap font (8 rows incl. one descender row). Bits: 16 = leftmost column.
// ---------------------------------------------------------------------------
const GLYPHS = {
  ' ': [0, 0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4, 0], '"': [10, 10, 0, 0, 0, 0, 0, 0],
  '#': [10, 10, 31, 10, 31, 10, 10, 0], '$': [4, 15, 20, 14, 5, 30, 4, 0], '%': [24, 25, 2, 4, 8, 19, 3, 0],
  '&': [12, 18, 20, 8, 21, 18, 13, 0], "'": [4, 4, 0, 0, 0, 0, 0, 0], '(': [2, 4, 8, 8, 8, 4, 2, 0],
  ')': [8, 4, 2, 2, 2, 4, 8, 0], '*': [0, 4, 21, 14, 21, 4, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0, 0],
  ',': [0, 0, 0, 0, 0, 4, 4, 8], '-': [0, 0, 0, 14, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 0, 4, 0],
  '/': [1, 1, 2, 4, 8, 16, 16, 0], '0': [14, 17, 19, 21, 25, 17, 14, 0], '1': [4, 12, 4, 4, 4, 4, 14, 0],
  '2': [14, 17, 1, 2, 4, 8, 31, 0], '3': [31, 2, 4, 2, 1, 17, 14, 0], '4': [2, 6, 10, 18, 31, 2, 2, 0],
  '5': [31, 16, 30, 1, 1, 17, 14, 0], '6': [6, 8, 16, 30, 17, 17, 14, 0], '7': [31, 1, 2, 4, 8, 8, 8, 0],
  '8': [14, 17, 17, 14, 17, 17, 14, 0], '9': [14, 17, 17, 15, 1, 2, 12, 0], ':': [0, 0, 4, 0, 0, 4, 0, 0],
  ';': [0, 0, 4, 0, 0, 4, 4, 8], '<': [2, 4, 8, 16, 8, 4, 2, 0], '=': [0, 0, 31, 0, 31, 0, 0, 0],
  '>': [8, 4, 2, 1, 2, 4, 8, 0], '?': [14, 17, 1, 2, 4, 0, 4, 0], '@': [14, 17, 23, 21, 23, 16, 15, 0],
  A: [14, 17, 17, 31, 17, 17, 17, 0], B: [30, 17, 17, 30, 17, 17, 30, 0], C: [14, 17, 16, 16, 16, 17, 14, 0],
  D: [28, 18, 17, 17, 17, 18, 28, 0], E: [31, 16, 16, 30, 16, 16, 31, 0], F: [31, 16, 16, 30, 16, 16, 16, 0],
  G: [14, 17, 16, 23, 17, 17, 15, 0], H: [17, 17, 17, 31, 17, 17, 17, 0], I: [14, 4, 4, 4, 4, 4, 14, 0],
  J: [7, 2, 2, 2, 2, 18, 12, 0], K: [17, 18, 20, 24, 20, 18, 17, 0], L: [16, 16, 16, 16, 16, 16, 31, 0],
  M: [17, 27, 21, 21, 17, 17, 17, 0], N: [17, 17, 25, 21, 19, 17, 17, 0], O: [14, 17, 17, 17, 17, 17, 14, 0],
  P: [30, 17, 17, 30, 16, 16, 16, 0], Q: [14, 17, 17, 17, 21, 18, 13, 0], R: [30, 17, 17, 30, 20, 18, 17, 0],
  S: [15, 16, 16, 14, 1, 1, 30, 0], T: [31, 4, 4, 4, 4, 4, 4, 0], U: [17, 17, 17, 17, 17, 17, 14, 0],
  V: [17, 17, 17, 17, 17, 10, 4, 0], W: [17, 17, 17, 21, 21, 21, 10, 0], X: [17, 17, 10, 4, 10, 17, 17, 0],
  Y: [17, 17, 10, 4, 4, 4, 4, 0], Z: [31, 1, 2, 4, 8, 16, 31, 0], '[': [14, 8, 8, 8, 8, 8, 14, 0],
  '\\': [16, 16, 8, 4, 2, 1, 1, 0], ']': [14, 2, 2, 2, 2, 2, 14, 0], '^': [4, 10, 17, 0, 0, 0, 0, 0],
  '_': [0, 0, 0, 0, 0, 0, 31, 0], a: [0, 0, 14, 1, 15, 17, 15, 0], b: [16, 16, 22, 25, 17, 17, 30, 0],
  c: [0, 0, 14, 16, 16, 17, 14, 0], d: [1, 1, 13, 19, 17, 17, 15, 0], e: [0, 0, 14, 17, 31, 16, 14, 0],
  f: [6, 9, 8, 28, 8, 8, 8, 0], g: [0, 0, 15, 17, 17, 15, 1, 14], h: [16, 16, 22, 25, 17, 17, 17, 0],
  i: [4, 0, 12, 4, 4, 4, 14, 0], j: [2, 0, 6, 2, 2, 2, 18, 12], k: [16, 16, 18, 20, 24, 20, 18, 0],
  l: [12, 4, 4, 4, 4, 4, 14, 0], m: [0, 0, 26, 21, 21, 17, 17, 0], n: [0, 0, 22, 25, 17, 17, 17, 0],
  o: [0, 0, 14, 17, 17, 17, 14, 0], p: [0, 0, 30, 17, 17, 30, 16, 16], q: [0, 0, 13, 19, 17, 15, 1, 1],
  r: [0, 0, 22, 25, 16, 16, 16, 0], s: [0, 0, 15, 16, 14, 1, 30, 0], t: [8, 8, 28, 8, 8, 9, 6, 0],
  u: [0, 0, 17, 17, 17, 19, 13, 0], v: [0, 0, 17, 17, 17, 10, 4, 0], w: [0, 0, 17, 17, 21, 21, 10, 0],
  x: [0, 0, 17, 10, 4, 10, 17, 0], y: [0, 0, 17, 17, 17, 15, 1, 14], z: [0, 0, 31, 2, 4, 8, 31, 0],
  '|': [4, 4, 4, 4, 4, 4, 4, 0], '~': [0, 0, 8, 21, 2, 0, 0, 0], '¢': [4, 14, 21, 20, 21, 14, 4, 0],
  '·': [0, 0, 0, 4, 0, 0, 0, 0],
  'Ü': [10, 0, 17, 17, 17, 17, 14, 0], 'Ö': [10, 0, 14, 17, 17, 17, 14, 0], 'Ä': [10, 0, 14, 17, 31, 17, 17, 0],
  'ü': [10, 0, 17, 17, 17, 19, 13, 0], 'ö': [0, 10, 0, 14, 17, 17, 14, 0], 'ä': [10, 0, 14, 1, 15, 17, 15, 0],
  'ß': [12, 18, 18, 22, 17, 17, 22, 16], 'é': [2, 4, 14, 17, 31, 16, 14, 0], '°': [12, 18, 18, 12, 0, 0, 0, 0],
};

const Font = {
  atlas: null, map: {}, tints: new Map(), LINE: 9,

  build() {
    const chars = Object.keys(GLYPHS);
    const c = document.createElement('canvas');
    c.width = chars.length * 6; c.height = 8;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    chars.forEach((ch, i) => {
      let lo = 5, hi = -1;
      GLYPHS[ch].forEach((bits, y) => {
        for (let x = 0; x < 5; x++) if (bits & (16 >> x)) { g.fillRect(i * 6 + x, y, 1, 1); lo = Math.min(lo, x); hi = Math.max(hi, x); }
      });
      if (ch >= '0' && ch <= '9') { lo = 0; hi = 4; }
      if (hi < 0) { lo = 0; hi = 2; }
      this.map[ch] = { sx: i * 6 + lo, w: hi - lo + 1 };
    });
    this.atlas = c;
  },
  tint(color) {
    let t = this.tints.get(color);
    if (!t) {
      t = document.createElement('canvas');
      t.width = this.atlas.width; t.height = 8;
      const g = t.getContext('2d');
      g.drawImage(this.atlas, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color; g.fillRect(0, 0, t.width, 8);
      this.tints.set(color, t);
    }
    return t;
  },
  norm: s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[—–]/g, '-').replace(/…/g, '...'),
  glyph(ch) { return this.map[ch] || this.map['?']; },
  width(s, scale = 1) {
    let w = 0;
    for (const ch of s) w += this.glyph(ch).w + 1;
    return Math.max(0, w - 1) * scale;
  },
  // Draws in raw pixel coordinates (identity transform). y is the top of the glyph cell.
  draw(ctx, s, x, y, color, opt = {}) {
    const scale = opt.scale || 1;
    s = this.norm(s);
    const w = this.width(s, scale);
    if (opt.align === 'center') x -= w / 2; else if (opt.align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    if (opt.shadow !== false) this.run(ctx, s, x + scale, y + scale, opt.shadowColor || PC.ink, scale, opt.max);
    this.run(ctx, s, x, y, color, scale, opt.max);
    return w;
  },
  run(ctx, s, x, y, color, scale, max) {
    const t = this.tint(color);
    let n = 0;
    for (const ch of s) {
      if (max !== undefined && n++ >= max) break;
      const g = this.glyph(ch);
      ctx.drawImage(t, g.sx, 0, g.w, 8, x, y, g.w * scale, 8 * scale);
      x += (g.w + 1) * scale;
    }
  },
  wrap(s, maxW) {
    const words = this.norm(s).split(' '), lines = [];
    let cur = '';
    for (const wd of words) {
      const t = cur ? cur + ' ' + wd : wd;
      if (this.width(t) > maxW && cur) { lines.push(cur); cur = wd; } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  },
};

// ---------------------------------------------------------------------------
// Pixel sprites: a vector draw function rendered at game resolution, snapped
// to the palette, outlined, and cached per rotation step (32 directions).
// ---------------------------------------------------------------------------
const ROT_STEPS = 32;
// elite: while an NG+ elite is drawn, its sprites come in the Falcon Wing livery (ngp.js)
const Render = { ox: 0, oy: 0, elite: false };

class PSprite {
  constructor(w, h, draw, opt = {}) {
    this.w = w; this.h = h; this.draw = draw;
    this.outline = opt.outline === undefined ? PC.ink : opt.outline;
    this.dither = opt.dither === undefined ? 10 : opt.dither;
    this.steps = opt.steps || ROT_STEPS;   // rotation steps cached (a long barrel needs more)
    this.cache = new Map();
    this.base = this.get(0, 1);
  }
  get(angle = 0, sx = 1) {
    const N = this.steps, k = ((Math.round(angle / TAU * N) % N) + N) % N;
    const s = Math.round(sx * 20);
    const id = k * 100 + s;
    let v = this.cache.get(id);
    if (!v) { v = { img: this.render(k * TAU / N, s / 20) }; this.cache.set(id, v); }
    return v;
  }
  render(a, sx) {
    const pad = 3;
    let cw, ch;
    if (a === 0) { cw = Math.ceil(this.w * PX) + pad * 2; ch = Math.ceil(this.h * PX) + pad * 2; }
    else cw = ch = Math.ceil(Math.hypot(this.w, this.h) * PX) + pad * 2;
    cw += cw & 1; ch += ch & 1;
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(cw / 2, ch / 2); g.scale(PX, PX);
    if (a) g.rotate(a);
    if (sx !== 1) g.scale(sx, 1);
    g.lineJoin = 'round'; g.lineCap = 'round';
    this.draw(g);
    pixelize(g, cw, ch, { alpha: 110, dither: this.dither, outline: this.outline });
    return c;
  }
  variant(v, kind) {
    if (kind === 'cast') return v.cast;            // a modelled sprite's own shadow (models.js)
    if (kind === 'elite') return v.elite || (v.elite = eliteRecolor(v.img));
    if (kind === 'char') return v.char || (v.char = charred(v.img));
    if (!v[kind]) v[kind] = silhouette(v.img, kind === 'shadow' ? '#000000' : kind === 'white' ? PC.white : '#2a2018');
    return v[kind];
  }
}

function silhouette(img, color) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// A burnt-out copy: the same shape and shading, in soot, rust and ash.
function charred(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), p = im.data, L = i => (p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) / 255;
  let lo = 1, hi = 0;
  for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const l = L(i); lo = Math.min(lo, l); hi = Math.max(hi, l); }
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const x = (i >> 2) % c.width, y = (i >> 2) / c.width | 0, l = Math.pow((L(i) - lo) / (hi - lo || 1), 0.9);
    const n = Math.sin(x * 0.42 + y * 0.2 + c.width) * Math.sin(y * 0.38 - x * 0.16) + ((x * 73 ^ y * 151) & 7) / 26;
    if (n > 0.62) { p[i] = 20 + l * 96; p[i + 1] = 14 + l * 60; p[i + 2] = 11 + l * 38; }               // rust
    else if (n < -0.4) { p[i] = 18 + l * 104; p[i + 1] = 17 + l * 98; p[i + 2] = 16 + l * 88; }         // ash
    else { p[i] = 11 + l * 72; p[i + 1] = 10 + l * 64; p[i + 2] = 10 + l * 56; }                        // soot
  }
  g.putImageData(im, 0, 0);
  return c;
}

// Draw a pixel sprite centred at logical (x, y). kind: undefined | 'shadow' | 'white' | 'dark'
function drawSpr(ctx, spr, x, y, rot = 0, scale = 1, alpha = 1, sx = 1, kind) {
  const v = spr.get(rot, sx);
  const img = kind ? spr.variant(v, kind) : Render.elite ? spr.variant(v, 'elite') : v.img;
  const iw = Math.round(img.width * scale), ih = Math.round(img.height * scale);
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  if (alpha !== 1) ctx.globalAlpha = alpha;
  ctx.drawImage(img, Math.round(x * PX - iw / 2), Math.round(y * PX - ih / 2), iw, ih);
  if (alpha !== 1) ctx.globalAlpha = 1;
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
  if (spr.props && !kind) drawProps(ctx, spr.props, x, y, rot, scale, alpha);
}
