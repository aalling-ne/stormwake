'use strict';
// ---------------------------------------------------------------------------
// Scrub: what the Act II maps add to land.js. Hills, cliffs and gullies as a
// height field lit by the same sun as the buildings, dry country, trenches,
// and railways that run up the map.
//
//   landRelief    cliffs, hills, gorges and gullies, with their shadows
//   mesaHeight    a flat-topped outcrop; rockWall, its layered face
//   dryGround     gravel, dead grass and runnels over the base colour
//   landRails     tracks running north (m.tracks), sidings merging into them
//   landTrenches  trench lines (m.trenches) with sandbags and spoil
//   landHamlet    a few mud-brick houses in walled yards
// ---------------------------------------------------------------------------

// Raised and sunken ground for one chunk. Each column is drawn from the south
// up, the way the models are: a point h up shows 0.42h further north, so south
// faces show and what is behind them is hidden. F: {
//   max, min       highest ground, and how deep the lowest is
//   near(a, b)     whether there is any between a and b
//   at(d)          → x => height there, 0 for the level ground
//   top(x, d, h, n, gr, g2) → its colour (g2: slope squared), or null to relight what is painted there
//   wall(x, d, z, n, gr)   → the colour of a steep face at height z }
function* landRelief(c, P, F) {
  const { m, d0, d1, buf, cw, ch } = c, U = 1 / PX, X = P.X;
  const mn = Math.ceil((F.max * 0.74 + (F.min || 0) * TILT) * PX) + 4, ms = Math.ceil(F.max * TILT * PX) + 3;
  if (!F.near(d0 - ms * U, d1 + mn * U)) return;
  const rows = ch + mn + ms, HT = new Float32Array(rows * cw), SH = new Float32Array(rows * cw);
  let any = false;
  for (let j = 0; j < rows; j++) {
    if (j && j % 45 === 0) yield;
    const at = F.at(d1 + (mn - j - 0.5) * U), o = j * cw;
    for (let i = 0; i < cw; i++) {
      const h = at ? at(X[i]) : 0; HT[o + i] = h; if (h) any = true;
      // the shadow runs on from the row above, dropping as the sun does
      const s = j ? SH[o - cw + (i ? i - 1 : 0)] * 0.895 + SH[o - cw + i] * 0.105 - 2.86 : -99;
      SH[o + i] = h > s ? h : s;
    }
  }
  if (!any) return;
  yield;
  const low = (a, b) => (a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b);     // the gentler of two slopes: keeps lips crisp
  for (let i = 0; i < cw; i++) {
    if (i && i % 55 === 0) yield;
    const x = X[i];
    let cur = ch, ph = 0;
    for (let j = rows - 1; j >= 0; j--) {
      const o = j * cw + i, h = HT[o], y = Math.round(j - mn - h * TILT * PX);
      if (y >= cur) { ph = h; continue; }
      const sh = SH[o] - h;
      if (y >= ch) { cur = Math.min(cur, y); ph = h; continue; }
      const w = i ? HT[o - 1] : h, e = i < cw - 1 ? HT[o + 1] : h, nn = j ? HT[o - cw] : h, ss = j < rows - 1 ? HT[o + cw] : h;
      if (h === 0 && ph === 0 && w === 0 && e === 0 && nn === 0 && sh < 0.9) { cur = y; continue; }      // level, in the sun
      const gx = low(h - w, e - h) / U, gy = low(h - nn, ss - h) / U, g2 = gx * gx + gy * gy;
      const shade = sh < 0.9 ? 1 : 1 - SHADOW_A * Math.min(1, (sh - 0.9) / 2.4), d = d1 - (j - mn + 0.5) * U;
      const lam = (-gx * SUN[0] - gy * SUN[1] + SUN[2]) / Math.sqrt(1 + g2) / SUN[2];
      const G2 = Math.max(g2, ((h - ph) / U) ** 2), steep = G2 > 1.3;
      for (let yy = cur - 1; yy >= Math.max(0, y); yy--) {
        if (yy >= ch) continue;
        const q = (yy * cw + i) * 4, gr = Noise.grain(i + 71, Math.floor((d1 - yy * U) * PX) + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
        let col, k;
        if (steep) {
          const fx = (e - w) / 2, fy = Math.min((ss - nn) / 2, ph - h), l = Math.hypot(fx, fy) || 1;
          k = (0.84 - 0.56 * (fx * SUN[0] + fy * SUN[1]) / l) * (0.45 + 0.55 * shade);
          col = F.wall(x, d, yy > y ? ph + (h - ph) * (cur - yy) / (cur - y) : h, n, gr);
        } else { k = clamp(0.36 + 0.64 * lam, 0.35, 1.4) * shade; col = h === 0 ? null : F.top(x, d, h, n, gr, g2); }
        if (col) { buf[q] = col[0] * k; buf[q + 1] = col[1] * k; buf[q + 2] = col[2] * k; }
        else if (k !== 1) { buf[q] *= k; buf[q + 1] *= k; buf[q + 2] *= k; }
      }
      cur = y; ph = h;
    }
  }
}

// a flat-topped outcrop (landBlob, with b.h its height): a skirt of fallen
// rock, a cliff, a ledge, and the cap
function mesaHeight(b, x, d) {
  let s = blobInside(b, x, d);
  if (s < -34) return 0;
  s += (Noise.at(x / 2.6 + b.d, d / 2.6) - 0.5) * 26 + (Noise.at(x / 0.9, d / 0.9 + b.d) - 0.5) * 8;
  if (s < -19) return 0;
  const step = b.r * 0.24 + 6;
  return b.h * (0.17 * smooth(-19, 0, s) + 0.45 * smooth(0, 4, s) + 0.38 * smooth(step, step + 4, s)) + (s > step ? (Noise.at(x / 2, d / 2) - 0.5) * 3 : 0);
}
// heights of whichever of these outcrops a row crosses, for landRelief's F.at
const mesaRow = (list, d) => { const L = list.filter(b => Math.abs(b.d - d) < b.r * b.squash * 1.12 + 36); return L.length ? x => { let h = 0; for (const b of L) { const q = Math.abs(x - b.x) < b.r * 1.12 + 36 ? mesaHeight(b, x, d) : 0; if (q > h) h = q; } return h; } : null; };
const mesaNear = (list, a, b) => list.some(q => q.d + q.r + 40 > a && q.d - q.r - 40 < b);

// a mountain crag (landBlob with b.h): ridges running up to a broken summit
function cragHeight(b, x, d) {
  let s = blobInside(b, x, d);
  if (s < -16) return 0;
  s += (Noise.at(x / 2.4 + b.d, d / 2.4) - 0.5) * 24;
  if (s < 0) return 0;
  const rdg = 1 - Math.abs(Noise.at(x / 3.4 + b.x, d / 3.4 + 9) - 0.5) * 2.6;
  return Math.min(b.h * 1.1, b.h * (0.22 * smooth(0, 5, s) + 0.95 * Math.min(1, s / (b.r * 0.75)) * (0.45 + 0.55 * rdg)) + (Noise.at(x / 1.1, d / 1.1) - 0.5) * 7);
}
// a ridge right across the map between m.ridgeS(x) and m.ridgeN(x): sheer to
// the south, falling away to the north. cut: how wide a portal its face makes
// room for; ledges: [{ x, r, z, s }], shelves cut into the face for guns
function ridgeHeight(m, x, d, high, cut, ledges) {
  const j = Math.abs(x - 300) < cut ? 0 : (Noise.at(x / 2.2, d / 3 + 7) - 0.5) * 26 + (Noise.at(x / 0.9, d / 2) - 0.5) * 8, k = smooth(cut, cut + 40, Math.abs(x - 300));
  const s = d - m.ridgeS(x) + j * k, n = m.ridgeN(x) - d;
  if (s <= -14 * k || n <= 0) return 0;
  if (ledges) for (const l of ledges) { const q = Math.abs(x - l.x); if (q < l.r && s < l.s) return s > 0 ? l.z * smooth(0, 3, s) : 0; }
  const face = lerp(smooth(0, 3, s), 0.12 * smooth(-14, 0, s) + 0.5 * smooth(0, 4, s) + 0.38 * smooth(15, 19, s), k);
  return high * face * smooth(0, 130, n + (Noise.at(x / 3, d / 3) - 0.5) * 60) + (s > 20 && n > 40 ? (Noise.at(x / 3 + 40, d / 3) - 0.5) * 16 : 0);
}
// snow lying: how much, 0..1, by a drift map and how high up the country is
const snowTone = (x, d, n, gr) => { const w = Noise.at(x / 3.6 + 21, d / 2.2 + 8), z = (gr - 0.5) * 9 + (n - 0.5) * 12 + (w - 0.5) * 36; return [200 + z, 207 + z, 206 + z]; };

// layered rock, z up the face. ROCKS: bands of colour by country
const ROCKS = {
  tan: [[150, 112, 74], [172, 134, 90], [128, 92, 62], [186, 152, 104], [142, 102, 66], [164, 124, 82]],
  grey: [[112, 106, 94], [134, 126, 110], [92, 88, 80], [150, 142, 124], [104, 98, 88], [124, 116, 100]],
};
function rockWall(kind, x, d, z, n, gr, seed = 0) {
  const B = ROCKS[kind], q = z / 5.2 + (Noise.at(x / 5 + seed, 7) - 0.5) * 3 + 40, i = Math.floor(q), f = q - i, b = B[((i % B.length) + B.length) % B.length];
  // cracks run down it
  const s = (gr - 0.5) * 16 + (n - 0.5) * 22 + (f < 0.2 ? -20 : 0) + (Noise.at(x / 0.7 + seed, z / 9) < 0.3 ? -20 : 0);
  return [b[0] + s, b[1] + s, b[2] + s * 0.85];
}
// rock worn flat, dusty, scrub in its hollows
function rockTop(kind, x, d, n, gr) {
  const z = (gr - 0.5) * 16 + (n - 0.5) * 30, w = Noise.at(x / 1.9 + 11, d / 1.9 + 5), g = kind === 'grey';
  if (w < 0.3) return g ? [104 + z, 104 + z, 74 + z] : [122 + z, 112 + z, 68 + z];
  return g ? [142 + z, 136 + z, 116 + z] : [168 + z, 142 + z, 98 + z * 0.8];
}

// Dry country over the base colour: gravel fans, dead grass, runnels, stones.
function dryGround(P, m, o, x, d, n, gr) {
  const w = Noise.at(x / 6.4 + m.ox, d / 6.4 + m.oy) * 0.68 + Noise.at(x / 2.3 + m.oy, d / 2.3 + m.ox) * 0.32 + (n - 0.5) * 0.12, k = (gr - 0.5) * 12 + (n - 0.5) * 18;
  if (w > 0.56) P.tint(o, 176 + k, 151 + k, 106 + k, Math.min(0.72, (w - 0.56) * 7));
  else if (w < 0.42) P.tint(o, 116 + k * 1.3, 110 + k * 1.3, 64 + k, Math.min(0.78, (0.42 - w) * 7));
  const v = Math.abs(Noise.at(x / 7 + m.oy * 1.3, d / 5 + m.ox * 1.7) - 0.5 + (n - 0.5) * 0.05);
  if (w > 0.47 && v < 0.009) P.tint(o, 96, 76, 52, 0.42); else if (w > 0.47 && v < 0.016) P.tint(o, 180, 156, 112, 0.3);
  if (gr > 0.991) P.tint(o, 190, 168, 124, 0.6); else if (gr < 0.02) P.tint(o, 70, 58, 40, 0.5);
}
// a dry watercourse: a, how far out from its bank (negative in it)
function dryBed(P, o, a, x, d, n, gr) {
  if (a > 7) return false;
  const z = (gr - 0.5) * 20 + (n - 0.5) * 26;
  if (a > 0) P.tint(o, 104 + z, 84 + z, 56 + z, 0.6 * (1 - a / 7));
  else { const s = Noise.at(x / 1.1, d / 3.4) > 0.6 ? 12 : -4; P.tint(o, ...(gr > 0.95 ? [112, 98, 76] : [160 + z + s, 134 + z + s, 93 + z + s]), Math.min(0.92, 0.3 - a * 0.16)); }
  return a <= 0;
}

// Railways running north. m.tracks: [{ x(d), d0, d1 }]: all their ballast goes
// down first, then sleepers, then rails, so sidings run together at the points.
function landRails(c, P, tracks = c.m.tracks, look = {}) {
  const { d0, d1, buf, cw, ch } = c, U = 1 / PX, X = P.X, T = tracks.filter(t => t.d1 > d0 - 8 && t.d0 < d1 + 8), snow = look.snow || (() => 0);
  if (!T.length) return;
  for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), R = [];
    for (const t of T) if (d >= t.d0 && d <= t.d1) R.push([t.x(d), 1 / Math.hypot(1, (t.x(d + 1.5) - t.x(d - 1.5)) / 3)]);
    if (!R.length) continue;
    const tie = ((d % 6) + 6) % 6 < 2.4, plank = c.m.crossings && c.m.crossings.some(q => Math.abs(d - q) < 9);
    for (let i = 0; i < cw; i++) {
      const x = X[i]; let a = 99, r = 99;
      for (const [tx, f] of R) { const q = Math.abs(x - tx) * f; if (q < a) a = q; const v = Math.abs(q - 4); if (v < r) r = v; }
      if (a > 13) continue;
      const gr = Noise.grain(i + 31, gj + 7), n = Noise.at(x / 1.3 + 40, d / 1.3 + 80), o = (j * cw + i) * 4, z = (gr - 0.5) * 28, w = snow(x, d);
      if (r < 1) P.set(o, [156, 150, 136]);
      else if (plank) { if (a < 9.6) P.set(o, r < 2.2 ? [40, 36, 30] : [98 + z * 0.5, 80 + z * 0.5, 58 + z * 0.5]); }
      else if (a < 7 && tie) P.set(o, w ? [104, 98, 90] : [64, 49, 36]);
      else if (a < 9 + gr * 3.5 + (n - 0.5) * 2) P.set(o, w ? [150 + z, 152 + z, 148 + z] : [(a < 7 ? 92 : 112) + z, (a < 7 ? 86 : 105) + z, (a < 7 ? 75 : 91) + z]);
    }
  }
}
// a length of track at any angle, drawn as lines (leads, turntable stubs)
function drawTrack(g, pts) {
  const p = new Path2D(); pts.forEach(([x, d], i) => (i ? p.lineTo(x, -d) : p.moveTo(x, -d)));
  g.save(); g.lineCap = 'butt'; g.strokeStyle = '#6b645a'; g.lineWidth = 18; g.stroke(p); g.strokeStyle = '#3f3024'; g.lineWidth = 13; g.setLineDash([2.4, 3.6]); g.stroke(p); g.setLineDash([]);
  g.strokeStyle = '#a09c8d'; g.lineWidth = 9.8; g.stroke(p); g.strokeStyle = '#5c5448'; g.lineWidth = 6; g.stroke(p); g.strokeStyle = '#3f3024'; g.setLineDash([2.4, 3.6]); g.stroke(p); g.restore();
}
// buffer stops at the ends of sidings
function drawBuffer(g, x, d) { const y = -d; g.fillStyle = 'rgba(10,14,12,0.45)'; g.fillRect(x - 6, y, 16, 5); g.fillStyle = '#7e2f1b'; g.fillRect(x - 8, y - 4, 16, 4); g.fillStyle = '#d3cbb4'; g.fillRect(x - 8, y - 4, 4, 4); g.fillRect(x + 4, y - 4, 4, 4); g.fillStyle = '#3b2d21'; g.fillRect(x - 6, y, 3, 6); g.fillRect(x + 3, y, 3, 6); }

// Trenches: m.trenches [{ pts: [[x, d]...], w: half width }], cut through
// whatever is there, sandbagged on both lips with the spoil thrown out behind.
function landTrenches(c, P, list = c.m.trenches) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, X = P.X, N = cw * ch;
  let A = null, S = null;
  for (const t of list) for (let k = 0; k < t.pts.length - 1; k++) {
    const [ax, ad] = t.pts[k], [bx, bd] = t.pts[k + 1], M = 17;
    if (Math.max(ad, bd) + M < d0 || Math.min(ad, bd) - M > d1) continue;
    if (!A) { A = new Float32Array(N).fill(99); S = new Float32Array(N); }
    const vx = bx - ax, vd = bd - ad, q2 = vx * vx + vd * vd || 1, w = (t.w || 3.6) - 3.6;
    const i0 = Math.max(0, ((Math.min(ax, bx) - M + CHUNK_PAD) * PX) | 0), i1 = Math.min(cw - 1, ((Math.max(ax, bx) + M + CHUNK_PAD) * PX) | 0);
    for (let j = Math.max(0, ((d1 - Math.max(ad, bd) - M) * PX) | 0), e = Math.min(ch - 1, ((d1 - Math.min(ad, bd) + M) * PX) | 0); j <= e; j++) for (let i = i0; i <= i1; i++) {
      const d = d1 - (j + 0.5) * U, s = clamp(((X[i] - ax) * vx + (d - ad) * vd) / q2, 0, 1), dx = X[i] - ax - vx * s, dd = d - ad - vd * s, a = Math.hypot(dx, dd) - w, o = j * cw + i;
      if (a < A[o]) { A[o] = a; S[o] = (dx * 0.6 - dd * 0.8); }       // how far to its lit, lower right side
    }
  }
  if (!A) return;
  for (let j = 0, o = 0; j < ch; j++) for (let i = 0; i < cw; i++, o++) {
    const x = X[i], d = d1 - (j + 0.5) * U;
    if (A[o] > 17) continue;
    const n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), gr = Noise.grain(i + 71, Math.floor(d * PX) + 13), a = A[o] + (n - 0.5) * 2, s = S[o], q = o * 4;
    if (a < 3.6) P.set(q, s > 1.2 ? [74, 58, 42] : s > -1.2 ? [38, 30, 22] : [20, 17, 13]);
    else if (a < 6.4) { const z = (gr - 0.5) * 30 - s * 2.4 + (((x * 0.9 + d * 0.5) % 5 + 5) % 5 < 1.2 ? -26 : 0); P.set(q, [160 + z, 134 + z, 94 + z]); }
    else if (a < 12 + (n - 0.5) * 9) { const z = (gr - 0.5) * 20 + (n - 0.5) * 26 - s; P.tint(q, 122 + z, 100 + z, 70 + z, 0.9); }
  }
}
// the same trenches with a gap wherever hit(x, d) says (a road going through)
function trenchGaps(list, hit) {
  const out = [];
  for (const t of list) {
    let run = [];
    const end = () => { if (run.length > 1) out.push({ pts: run, w: t.w || 3.8 }); run = []; };
    t.pts.forEach((p, i) => {
      if (!hit(...p)) run.push(p); else end();
      const q = t.pts[i + 1]; if (!q) return;
      for (let k = 1, was = hit(...p); k <= 12; k++) { const u = k / 12, x = lerp(p[0], q[0], u), d = lerp(p[1], q[1], u), now = hit(x, d); if (now !== was) { run.push([x, d]); if (now) end(); was = now; } }
    });
    end();
  }
  return out;
}
// ground a battle has gone over: mud in churned patches (war: how much, 0..1), solid where nml is 1
function battleGround(P, m, o, x, d, n, gr, war, nml) {
  const w = Noise.at(x / 3.4 + m.ox, d / 3.4 + m.oy) + (n - 0.5) * 0.34 + war * 0.42 + nml * 0.2, z = (gr - 0.5) * 14 + (n - 0.5) * 28;
  if (w > 0.62) { const y = (gr - 0.5) * 24 + (n - 0.5) * 36, wet = Noise.at(x / 1.5 + 60, d / 1.5 + 9) > 0.68 ? 1 : 0; P.tint(o, (wet ? 78 : 104) + y, (wet ? 66 : 87) + y, (wet ? 50 : 62) + y, Math.min(0.94, (w - 0.62) * 5)); }
  else if (w > 0.5) P.tint(o, 122 + z, 112 + z, 74 + z, 0.6 * war);
}
// the marks tracked vehicles leave: ruts [{x, d0, d1, a, p, g, w}], a pair of
// tracks g either side of x, w wide, swaying by a
function landRuts(c, P, list) {
  const { d0, d1, cw, ch } = c, U = 1 / PX, X = P.X;
  for (const r of list) {
    if (r.d1 < d0 || r.d0 > d1) continue;
    const w = r.w || 3, g = r.g || 8;
    for (let j = Math.max(0, ((d1 - r.d1) * PX) | 0), e = Math.min(ch - 1, ((d1 - r.d0) * PX) | 0); j <= e; j++) {
      const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rx = r.x + r.a * Math.sin(d / 170 + r.p) + r.a * 0.3 * Math.sin(d / 61 + r.p * 2), k = Math.min(1, (d - r.d0) / 14, (r.d1 - d) / 120) * (r.k || 0.8);
      if (k <= 0) continue;
      for (const s of [-1, 1]) for (let i = Math.max(0, ((rx + s * g - w - 3 + CHUNK_PAD) * PX) | 0), f = Math.min(cw - 1, ((rx + s * g + w + 3 + CHUNK_PAD) * PX) | 0); i <= f; i++) {
        const u = Math.abs(X[i] - rx - s * g), gr = Noise.grain(i + 71, gj + 13), n = Noise.at(X[i] / 1.4, d / 1.4); if (u > w + 2 || n + gr * 0.4 < 0.38 - k * 0.2) continue;
        const z = (gr - 0.5) * 18, o = (j * cw + i) * 4;
        if (u > w) P.tint(o, 134 + z, 116 + z, 82 + z, 0.4 * k); else { const b = ((d % 6) + 6) % 6 < 2.4 ? 14 : -4; P.tint(o, 80 + z + b, 65 + z + b, 45 + z + b, 0.95 * k); }
      }
    }
  }
}
// open heath: rough grass, heather, bare peat; wood: how wooded it is there (over 0.5 is under trees)
function heathGround(P, m, o, x, d, n, gr, wood, high = 0) {
  const z = (gr - 0.5) * 14 + (n - 0.5) * 26, e = Noise.at(x / 1.3, d / 1.3) - 0.5, b = Noise.at(x / 3 + 40, d / 3 + m.oy);
  if (wood > 0.48) { P.tint(o, 56 + z * 0.7, 63 + z * 0.7, 40 + z * 0.6, Math.min(0.78, (wood - 0.48) * 9)); return; }
  if (b > 0.63) P.tint(o, 124 + z, 112 + z, 78 + z, Math.min(0.75, (b - 0.63) * 7));
  else if (b < 0.36) P.tint(o, 100 + z + high * 6, 86 + z + high * 8, 66 + z, Math.min(0.62, (0.36 - b) * 5));
  else P.tint(o, 106 + z + e * 34 + high * 6, 112 + z + e * 34, 64 + z, 0.72);
}
// barbed wire along a line: stakes, and coils between them
function drawWire(g, c, pts, gap) {
  let run = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const [ax, ad] = pts[k], [bx, bd] = pts[k + 1], L = Math.hypot(bx - ax, bd - ad), ux = (bx - ax) / L, ud = (bd - ad) / L;
    if (Math.max(ad, bd) + 12 < c.d0 || Math.min(ad, bd) - 12 > c.d1) { run += L; continue; }
    for (let s = -((run % 10) + 10) % 10; s < L; s += 10) {
      if (s < 0) continue;
      const x = ax + ux * s, y = -(ad + ud * s);
      if (gap && gap(x, -y)) continue;
      g.lineWidth = 1.4; g.strokeStyle = 'rgba(14,15,13,0.4)'; g.beginPath(); g.moveTo(x + 2, y + 4); g.lineTo(x + ux * 10 + 2, y - ud * 10 + 4); g.stroke();
      g.strokeStyle = 'rgba(142,138,126,0.85)'; g.beginPath(); g.moveTo(x - ud * 3, y - ux * 3); g.lineTo(x + ux * 10 + ud * 3, y - ud * 10 + ux * 3); g.moveTo(x + ud * 3, y + ux * 3); g.lineTo(x + ux * 10 - ud * 3, y - ud * 10 - ux * 3); g.stroke();
      g.fillStyle = '#3b2d21'; g.fillRect(x - 1, y - 4, 2, 6);
    }
    run += L;
  }
}

// scrub: low thorn and sage, thick in some places and thin in others.
// o: { d0, d1, blocked(x, d, r), wet(x, d) → 0..1, thin: 0..1 }
const SCRUB_KINDS = ['sage', 'sage', 'thorn', 'rust', 'dryleaf'];
MAT.sage = ramp('#28331d', '#424f2e', '#636e40', '#869447', '#968a66');
MAT.thorn = ramp('#2a2018', '#45402f', '#5c5a3a', '#7a7848', '#a39048');
MAT.rust = ramp('#2a2018', '#4f3b2a', '#6e4a36', '#8a6248', '#a37e5e');
MAT.dryleaf = ramp('#1d2616', '#344126', '#525e36', '#6f7f3a', '#8c935a');
MAT.sandstone = ramp('#3b2d21', '#664c34', '#977650', '#b0915f', '#c4aa74');
MAT.clay = ramp('#4f3b2a', '#7d5f3f', '#a08a5c', '#c4aa74', '#d3cbb4');
function landScrub(m, R, o) {
  for (let d = o.d0; d < o.d1; d += 15) for (let x = -10; x < W + 12; x += 15) {
    const X = x + R.range(-7, 7), D = d + R.range(-7, 7), wet = o.wet ? o.wet(X, D) : 0;
    const q = Noise.at(X / 4.6 + m.oy, D / 4.6 + m.ox) * 0.6 + Noise.at(X / 1.7, D / 1.7 + m.ox) * 0.4 + wet * 0.4 - (o.thin || 0);
    if (q < 0.5 || R() < 0.35 - wet * 0.3) continue;
    const r = R.range(3.6, wet > 0.3 ? 9 : 6);
    if (o.blocked(X, D, r)) continue;
    if (wet > 0.3 && R() < 0.7) landTree(m, R, X, D, r + 1, 0); else m.props.push({ k: 'oak', r, v: R.int(0, 3), m: SCRUB_KINDS[R.int(0, 4)], x: X, d: D });
  }
  for (let d = o.d0; d < o.d1; d += R.range(26, 80)) { const x = R.range(-6, W + 6); if (!o.blocked(x, d, 9)) m.props.push({ k: 'boulder', v: R.int(0, 8), a: 0, x, d }); }
}

// mud-brick houses round (x, d), each with its yard. fits(x, d, r): may one stand there
function landHamlet(m, R, T, x, d, n, fits) {
  for (let i = 0, t = 0; i < n && t < 60; t++) {
    const q = Math.sqrt(t) * 17, a = t * 2.4 + x, px = x + Math.cos(a) * q, pd = d + Math.sin(a) * q * 0.9;
    if (px < 26 || px > W - 26 || !T.isFree(px, pd, 25) || !fits(px, pd, 26)) continue;
    const da = R.pick([0, 0, Math.PI / 2]) + R.range(-0.12, 0.12);
    T.patch('yard', px - 32, px + 32, pd - 32, pd + 30, { c: 14, n: 10 });
    T.prop('adobe', R.int(0, 7), da, px, pd, 24); i++;
    if (R.chance(0.5)) m.props.push({ k: 'oak', r: R.range(6, 9), v: 1, m: 'dryleaf', x: px + R.pick([-27, 27]), d: pd - R.range(10, 24) });
  }
}

MAT.snowRoof = ramp('#43484c', '#788084', '#a3b6bc', '#c4cccb', '#e0e5e1');
Object.assign(KIT, {
  camonet(v) {    // camouflage netting, v long, slung over whatever stands under it
    const r = new Relief(74, v + 40, { rot: this.a }), seed = v % 7;
    r.add((x, y) => { const e = Math.max(Math.abs(x) - 20 + 3 * Math.sin(y * 0.16 + seed), Math.abs(y) - v / 2 + 3 * Math.sin(x * 0.3)); if (e > 0) return -1; const k = Math.abs(((y + 900) % 56) - 28) / 28; return 5 + 9 * Math.min(1, -e / 7) * (1 - 0.3 * k * k) + (Noise.at(x, y) - 0.5) * 3; }, v / 2 + 22, 0, 0, 0,
      { top: MAT.canvas, tone: (x, y) => { const n = Noise.at(x / 1.3 + seed * 9, y / 1.3), q = Noise.grain(Math.floor(x / 1.6), Math.floor(y / 1.6)); if (q > 0.9) return [26, 28, 22]; return (n > 0.62 ? [122, 110, 74] : n < 0.4 ? [66, 80, 48] : [98, 104, 66]).map(c => c * 1.12 + (q - 0.5) * 24); } });
    return r;
  },
  igloo(v) {      // an earth-covered shell store, its concrete front facing +x
    const r = new Relief(96, 74, { rot: this.a });
    r.add((x, y) => { const q = Math.hypot(Math.max(0, Math.abs(x + 4) - 14), y) / 17; return q > 1 ? -1 : 15 * Math.pow(1 - q * q, 0.6); }, 34, 0, 0, 0, { top: v % 2 ? MAT.leafB : MAT.dry, tone: speck(0.5) });
    r.box(17, 0, 4, 26, 13, { top: MAT.concrete }); r.box(23, 0, 9, 15, 9, { top: MAT.concrete, tone: blotch(0.3), wall: MAT.concrete, face: (u, z, s) => (s === 1 && z < 7 ? [24, 24, 21] : 0) });
    for (const y of [-10, 10]) r.box(27, y, 14, 2.4, 7, { top: MAT.concrete });
    r.cyl(-8, 0, 1.8, 20, { top: MAT.steel });
    return r;
  },
  magazine(v) {   // a concrete magazine, turfed over, a door to the south
    const r = new Relief(70, 62);
    r.box(0, 0, 33, 25, 12, { top: MAT.concrete, tone: blotch(0.2), wall: MAT.concrete, face: (u, z, s) => (s === 2 && Math.abs(u) < 6 && z < 9 ? [24, 24, 21] : s === 2 && Math.abs(u) < 7.4 && z < 10.6 ? [168, 132, 46] : 0) });
    r.mound(0, 0, 15, 15, { top: MAT.leafB, tone: speck(0.5) }, { seed: v, rough: 0.12, squash: 0.7, pow: 0.3 });
    r.box(11, -8, 3.4, 3.4, 18, { top: MAT.steel });
    return r;
  },
  blastwall(v) { const r = new Relief(v + 40, 50, { rot: this.a }); r.add((x, y) => { const q = Math.abs(y) / 7; return Math.abs(x) > v / 2 || q > 1 ? -1 : 13 * Math.min(1, (1 - q) * 1.7); }, v / 2 + 8, 0, 0, 0, { top: MAT.sandbag, tone: speck(0.35) }); return r; },
  turntable(v) {  // a turntable in its pit; the bridge lies at v degrees
    const r = new Relief(104, 104), a = v * Math.PI / 180;
    r.cyl(0, 0, 38, 0.6, { top: MAT.dark, tone: (x, y) => { const q = Math.hypot(x, y); return Math.abs(q - 31) < 1.2 ? 0.7 : blotch(0.5)(x, y) + (q > 35 ? -0.2 : 0); } });
    r.ring(0, 0, 43, 38, 5, { top: MAT.concrete, tone: (x, y) => ((Math.atan2(y, x) * 14 + 90) % 5 < 0.7 ? -0.3 : 0) });
    r.box(0, 0, 15, 74, 6, { top: MAT.steel, tone: (x, y) => (Math.abs(Math.abs(x) - 4) < 1 ? 0.55 : ((y + 90) % 5) < 1.6 ? -0.3 : -0.1) }, a);
    for (const s of [-1, 1]) r.box(s * 7.4 * Math.cos(a), s * 7.4 * Math.sin(a), 1.2, 74, 9, { top: MAT.redTin }, a);
    r.box(-Math.sin(a) * 22 + 11 * Math.cos(a), Math.cos(a) * 22 + 11 * Math.sin(a), 8, 9, 18, { top: MAT.slate, wall: MAT.timber }, a);
    return r;
  },
  portal(v) {     // a railway tunnel's mouth: v 0 for a line or two, 1 for something far bigger
    const hw = v ? 60 : 25, hi = v ? 166 : 104, arch = v ? 40 : 25, w = hw * 2 + (v ? 40 : 26), top = hi + (v ? 26 : 18), r = new Relief(w + 30, 40, { noShadow: true });
    const hole = (u, z) => { const a = Math.abs(u); if (a > hw || z > hi) return 1e3; const q = z - (hi - arch / TILT); return a > hw - arch && q > 0 ? Math.hypot((a - hw + arch) / arch, q * TILT / arch) * arch - arch : a - hw; };
    const face = (u, z) => { const e = hole(u, z); if (e < 0) return [13, 13, 11]; if (e < 7) { const k = Math.floor((z * TILT + Math.abs(u) * 0.7) / 5); return 0.24 + (k & 1 ? -0.08 : 0.05); } return ((z * TILT) % 5 < 1 ? -0.16 : 0) + ((u + 300 + (Math.floor(z * TILT / 5) & 1) * 5) % 10 < 1 ? -0.12 : 0) + (Noise.at(u / 2, z / 5) - 0.5) * 0.3; };
    r.box(0, 0, w, 9, top, { top: MAT.concrete, wall: v ? MAT.concrete : MAT.stone, face });
    r.box(0, 1, w + 6, 12, top + 5, { top: MAT.concrete, wall: MAT.concrete, open: 0, face: (u, z) => (z > top - 3 ? 0.2 : face(u, z)) });
    for (const s of [-1, 1]) r.box(s * (w / 2 + 2), 3, 11, 16, top + 14, { top: MAT.concrete, wall: v ? MAT.concrete : MAT.stone, face: (u, z) => ((z * TILT) % 5 < 1 ? -0.14 : 0.06) });
    return r;
  },
  fold(v) {      // a dry-stone sheepfold, one gap in it
    const r = new Relief(56, 56), t = speck(0.4), w = (x, y, a, b) => r.box(x, y, a, b, 4.5, { top: MAT.stone, wall: MAT.stone, tone: t });
    w(-18, 0, 2.6, 34); w(18, 0, 2.6, 34); w(0, -17, 36, 2.6); w(-11, 17, 14, 2.6); w(13, 17, 10, 2.6); if (v % 2) w(4, -4, 2.4, 24);
    return r;
  },
  tooth() { const r = new Relief(44, 40); r.add((x, y) => { const q = Math.max(Math.abs(x), Math.abs(y)); return q > 8 ? -1 : 2 + (8 - q) * 1.9; }, 12, 0, 0, 0, { top: MAT.concrete, wall: MAT.concrete, hw: 8, hl: 8, tone: speck(0.24) }); return r; },     // a dragon's tooth
  stump(v) {      // a tree the shelling has left: a splintered trunk and what came off it
    const R = makeRng(v * 61 + 7), r = new Relief(44, 40), a = R() * TAU;
    r.cyl(0, 0, 1.8, 9 + v % 4 * 4, { top: MAT.dark, wall: MAT.timber });
    r.box(7 * Math.cos(a), 7 * Math.sin(a), 2, 12 + v % 3 * 3, 2.4, { top: MAT.timber }, a + 1); if (v % 2) r.box(-5, 4, 1.6, 9, 1.8, { top: MAT.dark }, a * 2);
    return r;
  },
  telepole() { const r = new Relief(44, 44, { rot: this.a }); r.box(0, 0, 2, 2, 26, { top: MAT.timber }); r.box(0, 0, 13, 1.6, 24, { top: MAT.timber, open: true }); r.box(0, 0, 2, 2, 26, { top: MAT.timber }); return r; },
  chalet(v) {     // stone below, timber above, a steep roof under snow
    const r = new Relief(82, 86, { rot: this.a }), L = 28 + v % 3 * 6;
    r.box(0, 0, 21, L - 3, 7, { top: MAT.stone });
    r.gable(0, 0, 25, L, 12, 24, { top: v % 2 ? MAT.snowRoof : MAT.slate, wall: MAT.timber, tone: (a, b) => (v % 2 ? 0.05 : Noise.at(a * 2 + v * 9, b * 2) > 0.5 ? [216, 222, 219] : 0), face: windows(6, 4, 9, { w: 2.6 }) });
    r.box(6, L / 4, 4, 4, 27, { top: MAT.dark, wall: MAT.stone });
    return r;
  },
  boulder(v) {    // sandstone, or grey from v 9 up
    const R = makeRng(v * 97 + 3), r = new Relief(48, 44), n = 1 + v % 4;
    for (let i = 0; i < n; i++) r.mound(R.range(-8, 8), R.range(-6, 6), R.range(3.5, 9), R.range(4, 11), { top: v > 8 ? MAT.stone : MAT.sandstone, tone: speck(0.3) }, { seed: R.range(0, 9), rough: 0.35, lump: 5, pow: 0.4 });
    return r;
  },
  adobe(v) {    // flat roofs with a parapet, one or two rooms high, an outside stair, a walled yard
    const R = makeRng(v * 71 + 5), r = new Relief(92, 88, { rot: this.a }), mud = v % 3 === 1 ? MAT.clay : MAT.sandstone;
    const room = (x, y, w, l, h) => {
      r.box(x, y, w, l, h, { top: mud, tone: (a, b) => 0.04 + blotch(0.25)(a + x, b + y), face: windows(9, h - 8, h - 4, { w: 3, door: 1 }) });
      r.add((a, b) => { const q = Math.max(Math.abs(a) - w / 2, Math.abs(b) - l / 2); return q > -0.2 || q < -2 ? -1 : h + 2.4; }, Math.hypot(w, l) / 2 + 1, x, y, 0, { top: mud, tone: () => 0.16 });
    };
    room(-6, -4, 24, 20, 13); if (v % 2) room(10, -7, 13, 14, 20 - v % 4); else room(11, 2, 12, 16, 10);
    const wall = { top: mud, tone: speck(0.2) };
    r.box(-18, 12, 1.8, 22, 5, wall); r.box(0, 23, 37, 1.8, 5, wall); r.box(18.5, 17, 1.8, 12, 5, wall);
    if (v % 4 === 0) r.box(4, -5, 8, 6, 14.5, { top: MAT.canvas, tone: ribs(2.4, 0.2) });
    r.mound(-10, 17, 3.4, 4, { top: MAT.straw, tone: speck(0.4) });
    return r;
  },
  well(v) { const r = new Relief(26, 26); r.ring(0, 0, 5, 3, 4, { top: MAT.stone }); r.box(0, 0, 13, 1.6, 9, { top: MAT.timber }); return r; },
  signalbox(v) {   // a brick base, a glazed room over it, a slate roof
    const r = new Relief(66, 62, { rot: this.a });
    r.box(0, 0, 14, 22, 15, { top: MAT.tar, wall: MAT.brick, face: windows(6, 4, 9) });
    r.gable(0, 0, 18, 26, 23, 29, { top: MAT.slate, wall: MAT.glass, tone: courses(3), face: (u, z) => (((u + 60) % 4.4) < 1.3 || z > 21 || z < 15.6 ? [185, 179, 160] : 0.1) }, 0, 6);
    for (let i = 0; i < 6; i++) r.box(9.5, 4 + i * 2.2, 4, 2, 15 - i * 2.4, { top: MAT.timber });
    return r;
  },
  goodsshed(v) {   // a long timber shed with a loading deck, doors down one side
    const L = 74 + (v % 3) * 16, r = new Relief(110, L + 60, { rot: this.a });
    r.box(-15, 0, 8, L - 4, 4.4, { top: MAT.timber, tone: ribs(3, 0.12) });
    r.gable(0, 0, 26, L, 15, 24, { top: [MAT.rusty, MAT.tin, MAT.slate][v % 3], wall: v % 2 ? MAT.brick : MAT.timber, tone: (a, b) => ribs(5, 0.12)(a, b) + blotch(0.3)(a, b), face: (u, z, s) => (s & 1 && z < 11 && ((u + 200) % 18) < 9 ? [44, 38, 32] : 0) });
    for (let y = -L / 2 + 10; y < L / 2; y += 18) r.box(0, y, 5, 5, 26, { top: MAT.tin, wall: MAT.dark });
    return r;
  },
  coalstage(v) {   // a raised coal road with chutes over the engine line
    const r = new Relief(80, 110, { rot: this.a });
    r.box(0, 0, 18, 60, 15, { top: MAT.coal, wall: MAT.brick, tone: speck(0.5), face: (u, z, s) => (((u + 200) % 14) < 7 && z < 10 ? [30, 27, 24] : 0) });
    r.gable(0, -16, 22, 22, 24, 30, { top: MAT.rusty, wall: MAT.timber, tone: ribs(4) });
    for (const y of [6, 18]) r.box(11, y, 7, 5, 11, { top: MAT.steel });
    return r;
  },
  pumphouse(v) {   // brick, tall windows, a pipe out of it
    const r = new Relief(84, 78, { rot: this.a });
    r.gable(0, 0, 24, 32, 16, 24, { top: MAT.slate, wall: MAT.brick, tone: courses(4), face: windows(7, 4, 13, { w: 3.4 }) }, 0, 8);
    r.vault(18, 4, 7, 26, 1, 7, { top: MAT.rusty, tone: ribs(8, 0.2) }); r.box(-9, -10, 5, 5, 34, { top: MAT.dark, wall: MAT.brick });
    return r;
  },
});
