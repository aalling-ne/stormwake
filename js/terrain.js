'use strict';
// ---------------------------------------------------------------------------
// Terrain: a seeded map rendered lazily into 400-unit-tall chunk canvases at
// game resolution, then dithered onto the palette. Distance `d` grows
// northward; inside a chunk we draw at (x, -d). Craters and wrecks are painted
// straight into the chunks as decals, so they scroll with the ground for free.
// Each mission supplies its own map: `stops` (ground colour by distance),
// `shade` (ground painted pixel by pixel, optional), `paint` (everything on
// top of the ground) and `onWater` (for bomb splashes). This file holds the
// shared renderer; saltline.js holds mission 1's map, anvil.js the Kessel map.
// ---------------------------------------------------------------------------

const Z = {
  COAST: 5400,      // shoreline baseline
  RIVER: 7700,      // Holloway river
  IND: 9450,        // Cinder Flats depot
  AIR: 12100,       // Greywater airfield
  AIR_END: 13850,
  BOSS: 14000,      // camera distance at which the boss shows up
  GEN_END: 22500,   // trees/lakes generated up to here
};
const CHUNK = 400, CHUNK_PAD = 24;
const TERRAIN_DITHER = 14;

const GROUND_STOPS = [
  [-1e9, [80, 88, 54]],
  [Z.IND - 350, [84, 88, 56]],
  [Z.IND + 250, [100, 92, 68]],
  [Z.AIR - 350, [94, 92, 66]],
  [Z.AIR + 50, [86, 94, 60]],
  [Z.AIR_END, [86, 94, 60]],
  [Z.AIR_END + 500, [56, 66, 42]],
  [1e9, [56, 66, 42]],
];
function stopColor(stops, d) {
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i], [b, cb] = stops[i + 1];
    if (d >= a && d <= b) return mixRgb(ca, cb, (d - a) / (b - a));
  }
  return stops[0][1];
}
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const FIELD_COLS = [
  ['#a39048', '#b39f54'], ['#56663a', '#687a46'], ['#6b5539', '#7e6748'],
  ['#727c48', '#868f56'], ['#4c5a32', '#5c6b3c'], ['#8c7d4a', '#a39048'],
];
const ROOFS = [['#8a4a33', '#663526'], ['#6c6b63', '#4f4e48'], ['#7d5b40', '#5c4330'], ['#8e4b34', '#693628']];
const TREE_COLS = [['#25311c', '#3b4a2a'], ['#2a3a20', '#46572f'], ['#1f2a17', '#344326'], ['#303f22', '#4e5f33']];

function distToPolyline(x, d, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ad] = pts[i], [bx, bd] = pts[i + 1];
    const vx = bx - ax, vd = bd - ad, l2 = vx * vx + vd * vd;
    const t = l2 ? clamp(((x - ax) * vx + (d - ad) * vd) / l2, 0, 1) : 0;
    const dd = dist2(x, d, ax + vx * t, ad + vd * t);
    if (dd < best) best = dd;
  }
  return Math.sqrt(best);
}

function makeBlob(R, x, d, r, n = 16, squash = 0.85) {
  const pts = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * TAU, rr = r * (0.75 + 0.35 * R());
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr * squash]);
  }
  return { x, d, r, pts };
}
function blobPath(g, b, scale) {
  const P = b.pts.map(([px, pd]) => [b.x + px * scale, -(b.d + pd * scale)]);
  g.beginPath();
  const n = P.length;
  let mx = (P[n - 1][0] + P[0][0]) / 2, my = (P[n - 1][1] + P[0][1]) / 2;
  g.moveTo(mx, my);
  for (let i = 0; i < n; i++) {
    const a = P[i], b2 = P[(i + 1) % n];
    g.quadraticCurveTo(a[0], a[1], (a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2);
  }
  g.closePath();
}

// ---------------------------------------------------------------------------
// Chunk renderer: vector drawing at game resolution, then dithered to palette.
// ---------------------------------------------------------------------------
function lowerBound(arr, d) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid].d < d) lo = mid + 1; else hi = mid; }
  return lo;
}

function renderChunk(m, k) {
  const it = chunkSteps(m, k);
  let r = it.next();
  while (!r.done) r = it.next();
  return r.value;
}
// The same work in slices: Terrain runs one a frame for the chunk ahead, so
// painting it never holds up a frame.
function* chunkSteps(m, k) {
  const s = PX;
  const d0 = k * CHUNK, d1 = d0 + CHUNK;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round((W + CHUNK_PAD * 2) * s);
  canvas.height = Math.round(CHUNK * s);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.setTransform(s, 0, 0, s, CHUNK_PAD * s, s * d1);
  g.lineJoin = 'round';
  const X0 = -CHUNK_PAD, X1 = W + CHUNK_PAD;
  const near = (d, r) => d + r > d0 && d - r < d1;

  // 1. base ground: the mission's colour for this distance, broken up by noise
  const im = g.createImageData(canvas.width, canvas.height);
  const c = { m, k, d0, d1, X0, X1, near, buf: im.data, cw: canvas.width, ch: canvas.height };
  baseGround(c);
  yield;
  // 2. ground the mission shades itself, pixel by pixel (fields, shores, roads)
  if (m.shadeGround) { const s2 = m.shadeGround(c); if (s2 && s2.next) yield* s2; }
  g.putImageData(im, 0, 0);

  // 3. the mission's own features; it may hand back a pass to run after dithering
  const post = m.paint(g, c);
  yield;

  // to the palette, with ordered dithering
  pixelize(g, canvas.width, canvas.height, { dither: m.dither === undefined ? TERRAIN_DITHER : m.dither });
  yield;
  if (post) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const r = post(g, d1, s); if (r && r.next) yield* r; g.restore(); pixelize(g, canvas.width, canvas.height, { dither: 6 }); }
  return { canvas, g, d1 };
}

// Drift between dry and lush ground over a few hundred units, smaller patches
// inside that, and a fine grain. Everything is a function of world position,
// so chunks meet without a seam.
function baseGround({ m, d0, d1, buf, cw, ch }) {
  const ox = m.seed % 251, oy = (m.seed >>> 8) % 251, plain = m.plain;
  let o = 0;
  for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) / PX, c = stopColor(m.stops, d), gj = Math.floor(d * PX);
    const sea = c[2] > c[0] + 14, haze = m.haze;       // open water drifts between deep and shallow, not dry and lush
    for (let i = 0; i < cw; i++, o += 4) {
      let r = c[0], g = c[1], b = c[2];
      if (!plain) {
        const x = (i + 0.5) / PX - CHUNK_PAD, t = (Noise.at(x / 6 + ox, d / 6 + oy) - 0.5) * 1.1 + (Noise.at(x / 1.5 + oy, d / 1.5 + ox) - 0.5) * 0.7;
        const e = Noise.grain(i + ox, gj), f = (e - 0.5) * 9 + (e > 0.982 ? 16 : e < 0.018 ? -18 : 0);
        const k = t > 0 ? Math.min(0.3, t * 0.34) : Math.min(0.34, -t * 0.42);
        if (haze) { const q = t > 0 ? 22 * k * 3 : -26 * k * 3; r += q; g += q; b += q; }
        else if (sea) { r += (t > 0 ? 24 : -14) * k; g += (t > 0 ? 40 : -20) * k; b += (t > 0 ? 40 : -22) * k; }
        else if (t > 0) { r += (190 - r) * k; g += (166 - g) * k; b += (108 - b) * k; } else { r += (20 - r) * k; g += (28 - g) * k; b += (14 - b) * k; }
        r += f; g += f; b += f;
      }
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b; buf[o + 3] = 255;
    }
  }
}

// Trees (or scrub): modelled canopies (kit.js) in the mission's own colours,
// north first so nearer ones overlap. cols: [shade, light] pairs by tree.c;
// m.treeKind can make some of them pines.
const TREE_RAMPS = new Map();
function treeRamp(c) {
  const id = c.join();
  let r = TREE_RAMPS.get(id);
  if (!r) {
    const [a, b] = ramp(c[0], c[1]);
    r = [mixRgb(a, [10, 12, 10], 0.45), a, mixRgb(a, b, 0.55), b, mixRgb(b, [214, 206, 150], 0.26)];
    r.id = id; TREE_RAMPS.set(id, r);
  }
  return r;
}
function paintTrees(g, trees, d0, d1, cols, kind = 'oak') {
  const i0 = lowerBound(trees, d0 - 44);
  let i = i0;
  while (i < trees.length && trees[i].d < d1 + 44) i++;
  for (i--; i >= i0; i--) {
    const t = trees[i];
    Stamps.put(g, Kit.tree(t.kind || kind, t.r * 1.12, (t.o * 7 | 0) % 4, treeRamp(cols[t.c % cols.length])), t.x, t.d, d1);
  }
}

// ---------------------------------------------------------------------------
const Terrain = {
  map: null, chunks: new Map(), decals: new Map(),

  init(map) {
    this.map = map; this.chunks.clear(); this.decals.clear(); this.lastCam = undefined; this.ahead = null;
  },
  get(k) {
    let c = this.chunks.get(k);
    if (!c) {
      if (this.ahead && this.ahead.k === k) { let r; do r = this.ahead.it.next(); while (!r.done); c = r.value; this.ahead = null; }
      else c = renderChunk(this.map, k);
      this.keep(k, c);
    }
    return c;
  },
  keep(k, c) {
    this.chunks.set(k, c);
    for (const dc of this.decals.get(k) || []) paintDecal(c, dc);
  },
  // a slice of work on chunk k, ready before it scrolls in
  prepare(k) {
    if (!this.ahead || this.ahead.k !== k) this.ahead = { k, it: chunkSteps(this.map, k) };
    const r = this.ahead.it.next();
    if (r.done) { this.ahead = null; this.keep(k, r.value); }
  },
  // build the models further up the map a few at a time (kit.js)
  warm(d0, d1) {
    const P = this.map.props;
    if (!P) return;
    const t = performance.now();
    if (this.warmFor !== this.map || this.warmD > d1) { this.warmFor = this.map; this.warmD = d0; }
    let i = lowerBound(P, this.warmD);
    while (i < P.length && P[i].d < d1) { if (!Kit.warm(P[i])) { this.warmD = P[i].d; return; } i++; if (performance.now() - t > 2) break; }
    this.warmD = i < P.length ? Math.min(d1, P[i].d) : d1;
  },
  // cam must be pixel-snapped (Game.rcam) so chunks land on whole pixels
  draw(ctx, cam) {
    const k0 = Math.floor((cam - 40) / CHUNK), k1 = Math.floor((cam + H + 40) / CHUNK);
    for (let k = k0; k <= k1; k++) {
      const c = this.get(k);
      const top = H - ((k + 1) * CHUNK - cam);
      ctx.drawImage(c.canvas, -CHUNK_PAD, top, W + CHUNK_PAD * 2, CHUNK);
    }
    if (!this.chunks.has(k1 + 1)) this.prepare(k1 + 1);   // stay one chunk ahead
    else this.warm(cam + H, cam + H + CHUNK * 4);
    // (and one behind when the screen is backing up)
    if (this.lastCam !== undefined && cam < this.lastCam && !this.chunks.has(k0 - 1)) this.get(k0 - 1);
    this.lastCam = cam;
    // chunks left behind are dropped; their craters and wrecks are kept a
    // while, so a screen that backs up finds them again
    for (const k of this.chunks.keys()) if (k < k0 - 2) this.chunks.delete(k);
    for (const k of this.decals.keys()) if (k < k0 - 14) this.decals.delete(k);
  },
  decal(x, d, r, fn) {
    r = Math.max(r, fn.reach || 0);
    const dc = { x, d, r, fn };
    const k0 = Math.floor((d - r) / CHUNK), k1 = Math.floor((d + r) / CHUNK);
    for (let k = k0; k <= k1; k++) {
      if (!this.decals.has(k)) this.decals.set(k, []);
      this.decals.get(k).push(dc);
      const c = this.chunks.get(k);
      if (c) paintDecal(c, dc);
    }
  },
};

function paintDecal(c, dc) {
  const g = c.g, s = PX;
  g.save();
  g.setTransform(s, 0, 0, s, CHUNK_PAD * s, s * c.d1);
  dc.fn(g, dc.x, -dc.d);
  g.restore();
  // re-snap just the touched area
  const x0 = Math.max(0, Math.floor((dc.x + CHUNK_PAD - dc.r) * s)), y0 = Math.max(0, Math.floor((c.d1 - dc.d - dc.r) * s));
  const x1 = Math.min(c.canvas.width, Math.ceil((dc.x + CHUNK_PAD + dc.r) * s)), y1 = Math.min(c.canvas.height, Math.ceil((c.d1 - dc.d + dc.r) * s));
  pixelize(g, x1 - x0, y1 - y0, { x: x0, y: y0, dither: TERRAIN_DITHER });
}

// ---- decal painters -------------------------------------------------------
function decalCrater(r, seed = Math.random() * 1e9) {
  return (g, x, y) => {
    const R = makeRng(seed | 0);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(14,10,6,0.85)');
    gr.addColorStop(0.45, 'rgba(26,19,11,0.55)');
    gr.addColorStop(1, 'rgba(26,19,11,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(20,15,10,0.8)';
    for (let i = 0; i < r * 0.6; i++) {
      const a = R() * TAU, rr = R() * r * 0.9, s = R.range(2, 3.5);
      g.fillRect(x + Math.cos(a) * rr, y + Math.sin(a) * rr, s, s);
    }
  };
}
// The burnt-out hull, and its turret (if it had one) blown askew.
function decalWreck(spr, rot, r, turret, trot = 0) {
  const crater = decalCrater(r * 1.9), a = trot + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.8);
  const tx = (Math.random() - 0.5) * 8, ty = (Math.random() - 0.5) * 8;
  const fn = (g, x, y) => {
    crater(g, x, y);
    const put = (s, q, px, py) => {
      const img = s.variant(s.get(q), 'char'), w = img.width / PX, h = img.height / PX;
      g.drawImage(img, Math.round((px - w / 2) / 2) * 2, Math.round((py - h / 2) / 2) * 2, w, h);
    };
    put(spr, rot, x, y);
    if (turret) put(turret, a, x + tx, y + ty);
  };
  fn.reach = r * 1.9;
  return fn;
}
function decalSlick(r) {
  return (g, x, y) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(8,12,14,0.6)'); gr.addColorStop(1, 'rgba(8,12,14,0)');
    g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(40,40,36,0.8)';
    for (let i = 0; i < 10; i++) g.fillRect(x + rand(-r, r) * 0.6, y + rand(-r, r) * 0.5, rand(2, 4), 2);
  };
}
