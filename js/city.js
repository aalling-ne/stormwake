'use strict';
// ---------------------------------------------------------------------------
// City: the great towns of Act V, on top of works.js's tenements and theatres.
//
//   cityQuarter   an avenue, its cross streets and back alleys, and what stands
//                 in the blocks between: courts of tenements, housing slabs,
//                 villas, docks, works; and the squares and parks among them
//   cityGround    paving, dust and the avenue's pavements, for a ground pass
//   cityAvenue    limes and lamps down both pavements
//   tramLines     two pairs of rails down the avenue, for a paint pass
//
// A mission hands cityQuarter the streets, the places and its fixed guns; the
// guns are found cleared ground first and everything else keeps off them.
// ---------------------------------------------------------------------------

// snow lying on the north slopes and in the lee of things, over another tone
const roofSnow = (tone, sd, at = 0.52) => (u, v, h) => {
  const n = Noise.at(u * 0.9 + sd, v * 0.9 + 40) + (v > 0 ? 0.1 : -0.12);
  return n > at ? [214 + n * 22, 218 + n * 20, 216 + n * 18] : tone ? tone(u, v, h) : 0;
};
MAT.verdi = ramp('#1d2616', '#22353e', '#5f7c79', '#7b958c', '#a3b6bc');      // copper gone green
MAT.lime = ramp('#494b44', '#717068', '#a09c8d', '#c8bda2', '#ebe2c8');       // dressed limestone
MAT.banner = ramp('#2a2018', '#5a2116', '#8e2b26', '#b8483a', '#c75b26');

Object.assign(KIT, {
  slab(v) {      // a long housing slab: flat roof, balconies, a stair head to each entry (v 9 up: snow)
    const L = [84, 104, 124][v % 3], w = 23, h = 34, wall = [MAT.plaster, MAT.concrete, MAT.brick][(v / 3 | 0) % 3], r = new Relief(w + 60, L + 60, { rot: this.a }), win = windows(7, 3, 7, { storey: 8.4, w: 3.6 });
    r.box(0, 0, w, L, h, { top: MAT.stone, wall, face: (u, z, s) => (z > h - 2 ? 0.2 : z % 8.4 < 1 ? 0.2 : ((u + 300) % 21) < 8 && z > 8 && z % 8.4 < 4.4 ? 0.34 : win(u, z, s)) });
    r.box(0, 0, w - 4, L - 4, h + 0.3, { top: MAT.tar, tone: v > 8 ? roofSnow(blotch(0.4), v * 5, 0.5) : blotch(0.4) });
    for (let y = -L / 2 + 12; y < L / 2 - 4; y += 21) { r.box(2, y, 7, 6, h + 7, { top: MAT.tin, wall }); r.box(-6, y + 8, 2.6, 2.6, h + 6, { top: MAT.brick }); }
    return r;
  },
  villa(v) {     // a big house in its own grounds: hipped slates, a bay, a porch (v 6 up: snow)
    const r = new Relief(84, 84, { rot: this.a }), sn = v > 5, wall = [MAT.white, MAT.ochre, MAT.plaster, MAT.brick, MAT.sandstone, MAT.white][v % 6], roof = [MAT.slate, MAT.tile, MAT.verdi, MAT.slate, MAT.tileOld, MAT.tile][v % 6];
    const m = { top: roof, wall, tone: sn ? roofSnow(courses(2.6), v * 9) : courses(2.6), face: windows(8, 3.4, 8, { storey: 9.4, w: 3.6 }) };
    r.gable(0, 0, 33, 40, 20, 33, m, 0, 14); r.gable(-12, -4, 18, 16, 19, 28, m, Math.PI / 2, 6);
    r.box(18, 4, 5, 16, 9, { top: MAT.lime, wall: MAT.lime, face: (u, z) => (((u + 60) % 5) < 2.4 && z < 7 ? -0.5 : 0) });
    for (const [x, y] of [[5, -12], [-4, 13]]) r.box(x, y, 4, 6, 40, { top: MAT.dark, wall: MAT.brick });
    return r;
  },
  warehouse(v) { // a brick harbour warehouse: gables in a row to the west, loading doors and hoists on every floor
    const n = 2 + v % 3, L = n * 28, w = 46, h = 30, r = new Relief(w + 70, L + 70, { rot: this.a }), sn = v > 8, wall = [MAT.brick, MAT.brick, MAT.sandstone][(v / 3 | 0) % 3], win = windows(9, 4, 8, { storey: 9.6, w: 3 });
    for (let i = 0; i < n; i++) {
      const y = (i - (n - 1) / 2) * 28, m = { top: [MAT.tile, MAT.slate, MAT.tileOld][(v + i) % 3], wall, tone: sn ? roofSnow(courses(3), v * 7 + i * 5) : courses(3), face: (u, z, s) => (Math.abs(u) < 3.4 && z > 2 && z % 9.6 < 8 ? [66, 50, 36] : z % 9.6 > 8.8 ? 0.16 : win(u, z, s)) };
      r.gable(0, y, 27, w, h, h + 13, m, Math.PI / 2);
      for (const s of [-1, 1]) r.box(s * (w / 2 + 2.4), y, 6, 2, h + 9, { top: MAT.timber, open: true });
      r.box(6, y + 13.6, 5, 4, h + 9, { top: MAT.dark, wall: MAT.brick });
    }
    return r;
  },
  quaycrane(v) { // a portal crane astride the quay, its jib out over the water (+x)
    const r = new Relief(150, 90, { rot: this.a }), g = { top: v % 2 ? MAT.steel : MAT.slateRep }, k = 0.18 * (v % 5 - 2);
    for (const x of [-11, 11]) for (const y of [-13, 13]) { r.box(x, y, 3, 3, 26, g); r.box(x, y, 5, 8, 4, { top: MAT.dark }); }
    for (const x of [-11, 11]) r.box(x, 0, 2.6, 28, 28, { ...g, open: true });
    for (const y of [-13, 13]) r.box(0, y, 24, 2.6, 28, { ...g, open: true });
    r.box(0, 0, 19, 19, 30, { top: MAT.deck, wall: MAT.steel });
    const c = Math.cos(k), s = Math.sin(k), at = (u, w) => [u * c - w * s, u * s + w * c];
    r.box(...at(-6, 0), 18, 13, 44, { top: MAT.tin, wall: v % 2 ? MAT.ochre : MAT.falu, tone: ribs(4), face: windows(6, 34, 40, { w: 4 }) }, k);
    r.box(...at(-14, 0), 6, 11, 40, { top: MAT.dark }, k);
    for (const w of [-3.4, 3.4]) r.add((u, q) => (Math.abs(q) > 0.9 || Math.abs(u) > 29 ? -1 : 41 + (u + 29) * 0.42), 32, ...at(31, w), k, { ...g, hw: 29, hl: 0.9, open: true });
    for (let u = 6; u < 60; u += 6) r.add((a, q) => (Math.abs(a) > 0.8 || Math.abs(q) > 3.4 ? -1 : 41 + u * 0.42), 6, ...at(u, 0), k, { ...g, hw: 0.8, hl: 3.4, open: true });
    r.add((u, q) => (Math.abs(q) > 0.6 || Math.abs(u) > 27 ? -1 : 56 + (u + 27) * 0.2), 30, ...at(31, 0), k, { top: MAT.dark, hw: 27, hl: 0.6, open: true });
    return r;
  },
  ministry(v) {  // a government range round two courts, columns down its south front, red banners between them
    const r = new Relief(230, 170, { rot: this.a }), st = [MAT.lime, MAT.stone, MAT.sandstone][v % 3], f = windows(7.4, 3.6, 8, { storey: 9.6, w: 3.4 }), W2 = 156, L2 = 92, h = 40;
    r.add((x, y) => { const ax = W2 / 2 - Math.abs(x), ay = L2 / 2 - Math.abs(y); if (ax < 0 || ay < 0) return -1; const q = Math.min(ax, ay), wing = q < 22 || Math.abs(x) < 11; if (!wing) return 2; const e = Math.min(q, 22 - Math.min(q, 22) + (Math.abs(x) < 11 ? 11 - Math.abs(x) : 0)); return h + Math.min(5, Math.max(0, Math.min(q, 11 - Math.abs(11 - q) + (Math.abs(x) < 11 && q > 22 ? 11 - Math.abs(x) : 0))) * 0.9); }, 100, 0, 0, 0,
      { top: v % 2 ? MAT.verdi : MAT.slate, wall: st, hw: W2 / 2, hl: L2 / 2, tone: (x, y, z) => (z < 6 ? ((Math.abs(x) % 9 < 1 || Math.abs(y) % 9 < 1) ? [96, 92, 80] : [126, 120, 104]) : ribs(5, 0.12)(x, y)), face: (u, z, s) => (z > h - 2.6 ? 0.3 : z < 9 ? (((u + 300) % 11) < 1 ? -0.3 : 0.06) : f(u, z, s)) });
    for (const x of [-1, 1]) for (const y of [-1, 1]) { r.box(x * (W2 / 2 - 9), y * (L2 / 2 - 9), 24, 24, h + 9, { top: MAT.lime, wall: st, face: f }); r.add((a, b) => { const q = 10.6 - Math.max(Math.abs(a), Math.abs(b)); return q < 0 ? -1 : h + 9 + q * 1.1; }, 16, x * (W2 / 2 - 9), y * (L2 / 2 - 9), 0, { top: MAT.verdi, hw: 10.6, hl: 10.6 }); }
    // the front: a porch of eight columns under a flat attic with the hawk on it
    r.box(0, L2 / 2 + 5, 62, 14, h + 6, { top: MAT.lime, wall: st, face: (u, z) => (z > h - 3 ? (Math.abs(u) < 5 && z < h + 4 ? [142, 43, 38] : 0.3) : ((u + 310) % 8) < 3.4 ? 0.36 : ((u + 310) % 32) < 12 && z > 8 ? [126, 38, 32] : -0.62) });
    for (let i = 0; i < 4; i++) r.box(0, L2 / 2 + 13 + i * 2.6, 68 - i * 2, 2.6, 8 - i * 2, { top: MAT.lime });
    return r;
  },
  pylon(v) {     // a tall stone pylon beside the avenue, a banner down its face
    const r = new Relief(50, 80); r.box(0, 0, 15, 15, 5, { top: MAT.lime }); r.box(0, 0, 10, 10, 50, { top: MAT.lime, wall: MAT.lime, face: (u, z, s) => (Math.abs(u) < 3.3 && z > 10 && z < 46 ? (z > 30 && z < 37 && Math.abs(u) < 2 ? [226, 218, 196] : [150, 44, 36]) : 0) });
    r.box(0, 0, 6, 6, 55, { top: v ? MAT.repYellow : MAT.steel, wall: MAT.lime }); return r;
  },
  column() {     // a victory column on a stepped plinth
    const r = new Relief(80, 120); for (let i = 0; i < 3; i++) r.cyl(0, 0, 21 - i * 4, 3 + i * 3, { top: MAT.lime }); r.box(0, 0, 15, 15, 19, { top: MAT.lime, wall: MAT.lime });
    r.cyl(0, 0, 4.4, 78, { top: MAT.lime, wall: MAT.lime }); r.cyl(0, 0, 6, 82, { top: MAT.lime }); r.cone(0, 0, 4, 98, { top: MAT.repYellow, wall: MAT.repYellow }, 82); return r;
  },
  kiosk(v) { const r = new Relief(30, 34); r.cyl(0, 0, 4.4, 10, { top: [MAT.verdi, MAT.falu, MAT.ochre][v % 3], wall: MAT.white, face: (u, z) => ((u * 3 + z) % 7 < 3 ? -0.4 : 0) }); r.cone(0, 0, 5.6, 16, { top: MAT.verdi }, 10); return r; },
  boom(v) {      // a floating harbour boom: timber baulks chained end to end, v long
    const r = new Relief(v + 30, 34, { rot: this.a }); for (let x = -v / 2 + 7; x < v / 2; x += 14) r.box(x, 0, 12, 5, 3.4, { top: MAT.timber, tone: ribs(2, 0.3) }); return r;
  },
});
Object.assign(PLANT, { warehouse: ['warehouse', 9, 25, 48, 1], slab: ['slab', 9, 13, 54, 1], villa: ['villa', 6, 23, 23], tenement: ['tenement', 35, 16, 36, 1], magazine: ['magazine', 1, 26, 24], igloo: ['igloo', 1, 26, 22] });

const CITY_GREAT = { cathedral: [1, 40, 66], church0: [0, 40, 66], opera: [0, 46, 62], market: [0, 58, 54], museum: [0, 74, 56], townhall: [0, 62, 58], ministry: [0, 80, 60] };
const CITY_KIT = { market: 'markethall', church0: 'cathedral' };

// o: { streets: [d…] main ones, south to north (the last ends the quarter), step: between them,
//   half: the avenue's clear half width, xa(d), xb(d): how far the town reaches either side,
//   hit(d, x): share burnt out, places: [[side −1, 1 or 0 for both, d0, d1, kind, version]],
//   fill(B, R): what a block holds, guns: [[kind, x, d, opts]…], solid: [[x, d, r]] kept clear and paved,
//   snow: true for white roofs, leaf: tree colours, keep(x, d, r): other ground to stay off }
function cityQuarter(m, R, T, o) {
  const { prop, patch, link, isFree } = T, half = o.half || 34, xa = o.xa || (() => -34), xb = o.xb || (() => 634), hitAt = o.hit || (() => 0), sn = !!o.snow, leaf = o.leaf || ['leaf', 'leafB', 'leafC', 'leaf'];
  const first = o.streets[0], last = o.streets[o.streets.length - 1], streets = [], rows = [], keep = o.keep || (() => false);
  o.streets.slice(0, -1).forEach((a, i) => {
    const b = o.streets[i + 1], n = Math.max(1, Math.round((b - a) / (o.step || 205))), xW = R.range(122, 142), xE = R.range(458, 480);
    for (let k = 0; k < n; k++) { const s = a + (b - a) * k / n; streets.push({ d: s, main: k === 0 }); rows.push({ d0: s, d1: a + (b - a) * (k + 1) / n, xW, xE }); }
  });
  streets.push({ d: last, main: false });
  (m.cityStreets = m.cityStreets || []).push(...streets); (m.city = m.city || []).push({ d0: first - 14, d1: last + 14, half, xa, xb });
  const snap = d => streets.reduce((q, s) => (Math.abs(s.d - d) < Math.abs(q - d) ? s.d : q), first);
  const places = []; for (const [s, a, b, kind, v] of o.places || []) for (const q of s ? [s] : [-1, 1]) places.push({ s: q, d0: snap(a), d1: snap(b), kind, v });
  const inPlace = (s, d) => places.find(p => p.s === s && d > p.d0 + 2 && d < p.d1 - 2);
  for (const q of streets) for (const s of [-1, 1]) if (!inPlace(s, q.d)) { const e = s < 0 ? xa(q.d) : xb(q.d); link(q.main ? 'road' : 'setts', q.main ? 18 : 15, m.roadX(q.d), q.d, s < 0 ? (e < -20 ? -44 : e + 8) : (e > 620 ? 644 : e - 8), q.d); }
  const blocks = [], over = (f, a, b, g) => { let v = f(a); for (let d = a; d <= b; d += 20) v = g(v, f(d)); return v; };
  for (const r of rows) for (const s of [-1, 1]) {
    const mid = (r.d0 + r.d1) / 2; if (inPlace(s, mid)) continue;
    const E0 = over(xa, r.d0, r.d1, Math.max), E1 = over(xb, r.d0, r.d1, Math.min), rx0 = over(m.roadX, r.d0, r.d1, Math.min), rx1 = over(m.roadX, r.d0, r.d1, Math.max);
    const x0 = s < 0 ? E0 : rx1 + half, x1 = s < 0 ? rx0 - half : E1, d0 = r.d0 + 10, d1 = r.d1 - 10, put = (a, b) => { if (b - a > 30) blocks.push({ x0: a, x1: b, d0, d1, hit: hitAt(mid, (a + b) / 2), s }); };
    const al = s < 0 ? r.xW : r.xE;
    if (al - x0 > 44 && x1 - al > 44) { link('setts', 13, al, r.d0, al, r.d1); put(x0, al - 8); put(al + 8, x1); } else put(x0, x1);
  }
  for (const p of places) { const c = (p.d0 + p.d1) / 2; p.box = { x0: p.s < 0 ? xa(c) : m.roadX(c) + half + 5, x1: p.s < 0 ? m.roadX(c) - half - 5 : xb(c), d0: p.d0 + 11, d1: p.d1 - 11, s: p.s }; }

  // the guns first, each on cleared ground inside a block or a place
  for (const [x, d, r] of o.solid || []) { T.solid(x, d, r); patch('concrete', x - r, x + r, d - r, d + r, { c: 6, n: 2, seed: x % 7 }); }
  const lots = blocks.concat(places.map(p => p.box)), was = m.reserved;
  m.reserved = (x, d, r) => keep(x, d, r);
  const guns = gunPads(m, T, R, o.guns || [], { mat: 'ash', jitter: 14, reach: 170, clear: (x, d, r) => { const b = lots.find(q => x - r > q.x0 + 4 && x + r < q.x1 - 4 && d - r > q.d0 + 4 && d + r < q.d1 - 4); if (b) b.gun = true; return !!b; } });
  m.reserved = was; (m.guns = m.guns || []).push(...guns);
  const pad = (x, d, r) => guns.some(g => dist2(g[1], g[2], x, d) < (r + 25) ** 2) || (o.solid || []).some(t => Math.max(Math.abs(t[0] - x), Math.abs(t[1] - d)) < t[2] + r) || keep(x, d, r);
  const crater = (x, d, r) => { if (!pad(x, d, r - 8) && Math.abs(x - m.roadX(d)) > half - 12 + r && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.7)) m.craters.push({ x, d, r, wet: R.chance(0.2) }); };
  const vis = (x, r = 0) => x > -30 - r && x < W + 30 + r;
  const tree = (x, d, r) => m.props.push({ k: 'oak', r, v: R.int(0, 3), m: R.pick(leaf), x, d });
  const put = (k, v, a, x, d, w, l) => { if (Math.abs(Math.sin(a)) > 0.7) [w, l] = [l, w]; if (!vis(x, w) || !T.fits(x, d, w, l, 0, pad)) return false; prop(k, v, a, x, d); T.claim(x, d, w, l); return true; };
  const yardBits = (B, ix0, ix1, n) => {
    for (let i = 0; i < n; i++) {
      const x = R.range(ix0 + 4, ix1 - 4), d = R.range(B.d0 + 38, B.d1 - 38), k = R(); if (!vis(x) || !isFree(x, d, 9) || pad(x, d, 8)) continue;
      if (R.chance(B.hit * 0.8)) { if (k < 0.6) prop('rubble', R.int(0, 9), R() * 3, x, d, 8); else crater(x, d, R.range(5, 11)); }
      else if (k < 0.45) { const r = R.range(6, 9); tree(x, d, r); T.solid(x, d, 6); } else if (k < 0.6) prop('washing', R.int(0, 20), 0, x, d, 7); else if (k < 0.8) prop('shedbox', R.int(0, 3), R.pick([0, Math.PI / 2]), x, d, 9); else prop('car', R.int(0, 4), R() * 3, x, d, 7);
    }
  };

  // ---- a row of tenements along one side of a block, some of it burnt out or down ----
  const row = (B, vert, at, a, b) => {
    for (let q = a; q < b - 44;) {
      let v = R.int(0, 34), h = TEN_L[v % 3] / 2; if (q + h * 2 > b) { v -= v % 3; h = TEN_L[0] / 2; } if (q + h * 2 > b + 1) break;
      const c = q + h, x = vert ? at : c, d = vert ? c : at, an = vert ? 0 : Math.PI / 2, w = vert ? 15 : h, l = vert ? h : 15; q += h * 2 + R.range(1.5, 5);
      if (!vis(x, w) || !T.fits(x, d, w - 1, l - 1, 0, pad)) continue;
      const f = R();
      if (f < B.hit * 0.24) { for (let i = 0; i < 4; i++) prop('rubble', R.int(0, 9), R() * 3, x + R.range(-w + 9, w - 9), d + R.range(-l + 9, l - 9)); patch('burnt', x - w, x + w, d - l, d + l, { c: 4, n: 6 }); }
      else if (f < B.hit) prop('gutted', v, an, x, d); else prop('tenement', v + (sn ? 105 : 0), an, x, d);
      T.claim(x, d, w - 1, l - 1);
    }
  };
  const FILL = {
    court(B) {
      const ix0 = Math.max(B.x0, -40) + 34, ix1 = Math.min(B.x1, 640) - 34, wide = B.x1 - B.x0 > 92;
      row(B, true, B.x0 + 17, B.d0 + 2, B.d1 - 2); if (wide || B.x1 - B.x0 > 74) row(B, true, B.x1 - 17, B.d0 + 2, B.d1 - 2);
      if (wide) for (const at of [B.d0 + 17, B.d1 - 17]) row(B, false, at, B.x0 + 34, B.x1 - 33);
      if (ix1 - ix0 < 14) return;
      patch(B.gun ? 'ash' : R.pick(['yard', 'yard', 'lawn', 'setts', 'earth', 'ash']), ix0, ix1, B.d0 + 34, B.d1 - 34, { c: 4, n: 5, seed: B.d0 % 7 });
      yardBits(B, ix0, ix1, 9);
    },
    slabs(B) {   // housing slabs end on to the street, washing greens between
      patch('lawn', B.x0 + 3, B.x1 - 3, B.d0 + 2, B.d1 - 2, { c: 5, n: 4, seed: 1 });
      const L = [42, 52, 62], w = B.x1 - B.x0, k = L.findIndex(q => q * 2 > w - 14), vi = k < 0 ? 2 : Math.max(0, k - 1), across = w > 98, v0 = R.int(0, 2) * 3 + (sn ? 9 : 0), step = 54;
      if (across) for (let d = B.d0 + 22; d < B.d1 - 16; d += step) { put('slab', v0 + vi, Math.PI / 2, (B.x0 + B.x1) / 2 + R.range(-3, 3), d, 13, L[vi]); patch('setts', B.x0 + 8, B.x1 - 8, d + 14, d + 21, { c: 2, n: 1 }); }
      else for (let x = B.x0 + 20; x < B.x1 - 16; x += 52) put('slab', v0 + 1, 0, x, (B.d0 + B.d1) / 2, 13, 52);
      for (let i = 0; i < 12; i++) { const x = R.range(B.x0 + 6, B.x1 - 6), d = R.range(B.d0 + 6, B.d1 - 6), q = R(); if (!vis(x) || !isFree(x, d, 8) || pad(x, d, 7)) continue; if (q < 0.55) { tree(x, d, R.range(6, 8.5)); T.solid(x, d, 6); } else if (q < 0.8) prop('washing', R.int(0, 20), 0, x, d, 7); else prop('car', R.int(0, 4), R.pick([0, Math.PI]), x, d, 7); }
      if (B.hit > 0.4) for (let i = 0; i < 3; i++) crater(R.range(B.x0 + 8, B.x1 - 8), R.range(B.d0 + 8, B.d1 - 8), R.range(6, 12));
    },
    villas(B) {  // big houses in gardens, hedges between
      const nx = Math.max(1, Math.round((B.x1 - B.x0) / 82)), nd = Math.max(1, Math.round((B.d1 - B.d0) / 78));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) {
        const x0 = lerp(B.x0, B.x1, i / nx), x1 = lerp(B.x0, B.x1, (i + 1) / nx), d0 = lerp(B.d0, B.d1, j / nd), d1 = lerp(B.d0, B.d1, (j + 1) / nd), x = (x0 + x1) / 2 + R.range(-5, 5), d = (d0 + d1) / 2 + R.range(-6, 6);
        patch('lawn', x0 + 3, x1 - 3, d0 + 3, d1 - 3, { c: 5, n: 3, seed: i + j }); if (R.chance(0.5)) patch('veg', x0 + 7, x1 - 7, d1 - 22, d1 - 7, { c: 2, n: 2, seed: 4 });
        const gone = R.chance(B.hit); if (put(gone ? 'ruin' : 'villa', gone ? R.int(0, 9) : R.int(0, 5) + (sn ? 6 : 0), R.pick([0, 0, Math.PI, Math.PI / 2]), x, d, 22, 23) && !gone) patch('gravel', x + (B.s < 0 ? 14 : -28), x + (B.s < 0 ? 28 : -14), d0 + 2, d, { c: 3, n: 3 });
        for (let q = d0 + 6; q < d1 - 4; q += 9) if (vis(x1) && isFree(x1, q, 4) && !pad(x1, q, 5) && i < nx - 1) prop('bush', R.int(0, 5), 0, x1, q);
        for (let q = 0; q < 5; q++) { const tx = R.range(x0 + 8, x1 - 8), td = R.range(d0 + 8, d1 - 8), r = R.range(7, 11); if (vis(tx) && isFree(tx, td, r - 1) && !pad(tx, td, r)) { tree(tx, td, r); T.solid(tx, td, r - 2); } }
      }
    },
    terraces(B) { // rows of railwaymen's houses, back gardens between
      for (const [at, back] of [[B.d0 + 16, 1], [B.d1 - 16, -1]]) for (let q = B.x0 + 3; q < B.x1 - 56;) {
        let v = R.int(0, 11), h = (3 + v % 3) * 10; while (q + h * 2 > B.x1 - 1 && v % 3) { v--; h = (3 + v % 3) * 10; } const x = q + h; q += h * 2 + R.range(2, 8); if (x + h > B.x1 || !vis(x, h) || !T.fits(x, at, h, 14, 0, pad)) continue;
        if (R.chance(B.hit)) { for (let e = -h + 12; e < h; e += 26) prop('rubble', R.int(0, 9), R() * 3, x + e, at + R.range(-3, 3)); patch('burnt', x - h, x + h, at - 14, at + 14, { c: 4, n: 5 }); } else prop('terrace', v, Math.PI / 2, x, at);
        T.claim(x, at, h, 14);
        for (let e = -h + 10; e < h - 4; e += 20) { const g0 = at + back * 17, g1 = at + back * Math.min(58, (B.d1 - B.d0) / 2 - 14); patch(R.pick(['veg', 'yard', 'lawn', 'veg']), x + e - 9, x + e + 9, Math.min(g0, g1), Math.max(g0, g1), { c: 2, n: 1.5, seed: e & 3 }); if (vis(x + e) && isFree(x + e, g1 - back * 8, 7) && !pad(x + e, g1 - back * 8, 7)) { if (R.chance(0.5)) prop('shedbox', R.int(0, 3), 0, x + e, g1 - back * 8, 8); else tree(x + e, g1 - back * 8, R.range(5, 7)); } if (R.chance(0.3) && isFree(x + e, g0 + back * 9, 6) && !pad(x + e, g0 + back * 9, 6)) prop('washing', R.int(0, 20), 0, x + e, g0 + back * 9); }
      }
      if (B.hit > 0.4) for (let i = 0; i < 3; i++) crater(R.range(B.x0 + 8, B.x1 - 8), R.range(B.d0 + 8, B.d1 - 8), R.range(6, 12));
    },
    works(B) { patch('cinder', B.x0 + 2, B.x1 - 2, B.d0 + 1, B.d1 - 1, { c: 5, n: 5 }); lotFill(B, B.big || ['factory', 'longshed', 'works', 'block', 'goods', 'office'], B.small || ['crates', 'lorry', 'heap', 'drum', 'mast', 'shed', 'lorry'], Math.max(2, (B.x1 - B.x0) * (B.d1 - B.d0) / 9000), 8); },
    dock(B) { patch('setts', B.x0 + 2, B.x1 - 2, B.d0 + 1, B.d1 - 1, { c: 5, n: 4 }); lotFill(B, ['warehouse', 'warehouse', 'warehouse', 'goods', 'office'], ['crates', 'crates', 'lorry', 'drum', 'mast', 'wagon', 'car'], Math.max(2, (B.x1 - B.x0) * (B.d1 - B.d0) / 8200), 9); },
    depot(B) { patch('concrete', B.x0 + 2, B.x1 - 2, B.d0 + 1, B.d1 - 1, { c: 5, n: 3, seed: B.d0 % 5 }); lotFill(B, ['longshed', 'bunkhut', 'bunkhut', 'hut', 'office'], ['lorry', 'lorry', 'crates', 'crates', 'car', 'bowser', 'mast'], 3, 9); },
  };
  const lotFill = (B, big, small, nb, ns) => {
    const L = { x0: Math.max(B.x0, -20), x1: Math.min(B.x1, 620), d0: B.d0, d1: B.d1 }; fillLot(m, R, T, L, big, small, Math.round(nb), ns, pad);
    if (B.hit > 0.3) for (let i = 0; i < 5; i++) { const x = R.range(L.x0 + 8, L.x1 - 8), d = R.range(B.d0 + 8, B.d1 - 8); if (isFree(x, d, 9)) crater(x, d, R.range(6, 12)); }
  };
  for (const B of blocks) { if (B.gun && B.hit) B.hit = Math.min(0.95, B.hit + 0.3); FILL[(o.fill && o.fill(B, R)) || 'court'](B); if (B.hit > 0.7) for (let i = 0; i < 4; i++) crater(R.range(Math.max(8, B.x0 + 10), Math.min(592, B.x1 - 10)), R.range(B.d0 + 12, B.d1 - 12), R.range(7, 13)); }

  // ---- parks, squares, great buildings ----
  for (const p of places) {
    const B = p.box, x = clamp((Math.max(B.x0, 0) + Math.min(B.x1, 600)) / 2, 0, 600), d = (B.d0 + B.d1) / 2, v0 = Math.max(B.x0, -12) + 16, v1 = Math.min(B.x1, 612) - 16, hit = hitAt(d, x), soft = q => !hit || !R.chance(hit * q);
    const lone = (X, D, r) => { if (vis(X) && isFree(X, D, r) && !pad(X, D, r) && !T.onLink(X, D, r)) { tree(X, D, r); return true; } return false; };
    const edge = (n, r = 7.4) => { for (let q = B.d0 + 12; q < B.d1 - 8; q += n) for (const e of [B.x0 + 8, B.x1 - 8]) if (soft(0.8)) lone(e, q, r + R.range(-1, 0.8)); };
    const bed = (x0, x1, d0, d1, mat = 'lawn') => { if (x1 - x0 > 16 && d1 - d0 > 24) { patch(mat, x0, x1, d0, d1, { c: 3, n: 1.5, seed: 1 }); if (mat === 'lawn') for (let q = d0 + 8; q < d1 - 4; q += 19) for (const X of [x0 + 7, x1 - 7]) if (soft(0.8)) lone(X, q, R.range(6, 7.4)); } };
    if (p.kind === 'park') {
      patch('lawn', B.x0, B.x1, B.d0, B.d1, { c: 6, n: 5, seed: 3 });
      link('dirt', 9, v0, B.d0 + 34, x, d); link('dirt', 9, x, d, v1, B.d1 - 34); link('dirt', 9, v1, B.d0 + 40, x, d); link('dirt', 9, x, d, v0, B.d1 - 40);
      patch('gravel', x - 24, x + 24, d - 24, d + 24, { c: 22, n: 2 }); put(p.v ? 'fountain' : 'statue', 0, 0, x, d, p.v ? 20 : 9, p.v ? 20 : 9); edge(24);
      for (let D = B.d0 + 8; D < B.d1 - 6; D += 15) for (let X = B.x0 + 8; X < B.x1 - 6; X += 15) { const qx = X + R.range(-5, 5), qd = D + R.range(-5, 5), f = Noise.at(qx / 6 + m.oy, qd / 6 + m.ox) * 0.7 + Noise.at(qx / 1.8, qd / 1.8) * 0.3; if (f > 0.54 || R.chance(0.03)) lone(qx, qd, R.range(6.5, 11)); }
    } else if (p.kind === 'yard' || p.kind === 'tower') {
      patch(p.kind === 'yard' ? 'concrete' : 'yard', B.x0, B.x1, B.d0, B.d1, { c: 5, n: p.kind === 'yard' ? 3 : 6, seed: 4 });
      if (p.kind === 'yard') lotFill(B, ['longshed', 'bunkhut', 'hut'], ['lorry', 'crates', 'crates', 'lorry', 'car', 'mast', 'drum'], 2, 10); else for (let i = 0; i < 8; i++) put(...R.pick([['crates', R.int(0, 8), 0], ['lorry', R.int(0, 5), 0], ['rubble', R.int(0, 9), 0]]), R.range(v0, v1), R.range(B.d0 + 14, B.d1 - 14), 10, 12);
    } else if (p.kind === 'plaza') {
      patch('setts', B.x0, B.x1, B.d0, B.d1, { c: 3, n: 2, seed: 2 });
      for (let D = B.d0 + 14; D < B.d1 - 8; D += 34) { const X = p.s < 0 ? B.x1 - 7 : B.x0 + 7; if (isFree(X, D, 5)) prop('streetlamp', 0, 0, X, D, 4); }
    } else {
      patch('setts', B.x0, B.x1, B.d0, B.d1, { c: 3, n: 2, seed: 2 });
      const [dv, w, l] = CITY_GREAT[p.kind], v = p.v === undefined ? dv : p.v, k = CITY_KIT[p.kind] || p.kind;
      for (let q = 0; q < 15; q++) if (put(k, v, 0, x + (q % 3 - 1) * 16 * (q > 2 ? 1 : 0), d + Math.floor(q / 3) * 26 * (q % 2 ? 1 : -1), w, l)) break;
      put('statue', 0, 0, x, B.d0 + 40, 9, 9); edge(28);
      if (p.kind === 'market') for (let r = 0; r < 5; r++) for (let q = v0 + 12; q < v1 - 8; q += 25) { const D = B.d0 + 40 + r * 27; if (D < d - 66 && R.chance(0.78)) put('stall', R.int(0, 3), 0, q, D, 9, 8); }
      else { const mid = (v0 + v1) / 2, bw = (v1 - v0) * 0.19; for (const s of [-1, 1]) { const cx = mid + s * (v1 - v0) * 0.26; bed(cx - bw, cx + bw, B.d0 + 62, d - l - 22); bed(cx - bw, cx + bw, d + l + 20, B.d1 - 22); } }
      for (const [k2, v2, dx, dd, w2, l2] of [['car', 2, 60, -l - 34, 6, 9], ['car', 0, 40, -l - 44, 6, 9], ['lorry', 1, -56, l + 34, 6, 13], ['kiosk', p.d0 % 3, -30, -l - 30, 5, 5]]) put(k2, v2, 0, x + dx, d + dd, w2, l2);
    }
    if (hit > 0.15) for (let i = 0; i < 12 * hit; i++) crater(R.range(v0, v1), R.range(B.d0 + 14, B.d1 - 14), R.range(6, 12));
  }
  return { blocks, places, streets, pad, crater, inPlace };
}
// limes and lamps down both pavements of the avenue; o.skip(d), o.leaf, o.stump: share of splintered trunks
function cityAvenue(m, R, T, a, b, o = {}) {
  const half = (o.half || 34) - 7, leaf = o.leaf || ['leafB', 'leafC'];
  for (let d = a, i = 0; d < b; d += 22, i++) for (const s of [-1, 1]) {
    if ((o.skip && o.skip(d)) || (m.cityStreets || []).some(q => Math.abs(q.d - d) < 15)) continue; const x = m.roadX(d) + s * half; if (!T.isFree(x, d, 4)) continue;
    if (i % 4 === 0) T.prop('streetlamp', 0, 0, x, d, 3); else if (R.chance(o.stump || 0.1)) T.prop('stump', R.int(0, 11), 0, x, d); else m.props.push({ k: 'oak', r: R.range(5.4, 6.8), v: R.int(0, 3), m: R.pick(leaf), x, d });
  }
}
// wreckage and barricades standing in the side streets
function cityWrecks(m, R, T, n, list, ok = () => true) {
  for (let i = 0; i < n; i++) { const q = R.pick(m.cityStreets), s = R.pick([-1, 1]), x = 300 + s * R.range(56, 280), d = q.d + R.range(-3, 3); if (T.isFree(x, d, 8) && !m.onRoad(x, d, 12) && ok(x, d)) T.prop(...R.pick(list), Math.PI / 2 + R.range(-0.4, 0.4), x, d, 11); }
}
// paint one pixel of town; false if (x, d) isn't in one
function cityGround(P, m, o, x, d, n, gr) {
  const C = m.city && m.city.find(q => d > q.d0 && d < q.d1); if (!C) return false;
  const u = Math.abs(x - m.roadX(d));
  if (u < C.half) {      // the avenue's pavements: kerb, flagstones
    const z = (gr - 0.5) * 12 + (n - 0.5) * 26 + (((d + 900) % 9) < 1.2 || ((u + 2) % 8) < 1.2 ? -16 : 0); P.set(o, ...[u < 18 ? [158 + z * 0.4, 154 + z * 0.4, 138 + z * 0.4] : [128 + z, 122 + z, 106 + z]]); return true;
  }
  if (x < C.xa(d) - 4 || x > C.xb(d) + 4) return false;
  const w = Noise.at(x / 3 + 17, d / 3 + m.oy), z = (gr - 0.5) * 16 + (n - 0.5) * 26, jt = ((x + 900) % 9) < 1.2 || ((d + 900) % 9) < 1.2 ? -13 : 0;
  P.set(o, w > 0.62 ? [122 + z, 107 + z, 85 + z] : w < 0.34 ? [86 + z, 82 + z, 72 + z] : [110 + z + jt, 105 + z + jt, 92 + z + jt]); if (gr > 0.99) P.set(o, [142, 84, 60]);
  return true;
}
// one pixel of a river between stone embankments: q how far outside the water's
// edge, north: on the bank whose wall faces us, v across the stream
function embankment(P, o, q, north, x, d, v, n, gr) {
  const j = ((x + 900) % 15) < 1.1, z = (gr - 0.5) * 12 + (n - 0.5) * 22;
  if (q < 0) { P.river(o, q - 26, x, v, x, d, n, gr); if (q > -14) P.tint(o, 18, 28, 32, (north ? 0.62 : 0.3) * smooth(-14, -3, q)); return true; }
  if (north && q < 9) { const c = ((x + (Math.floor(q / 3) & 1) * 6 + 900) % 12) < 1 || q % 3 < 0.7 ? -14 : 0; P.set(o, [88 + z + c - (9 - q) * 3, 85 + z + c - (9 - q) * 2.6, 76 + z + c - (9 - q) * 2.4]); return true; }
  const e = north ? q - 9 : q; if (e < 4) P.set(o, [152 + z - (j ? 40 : 0), 147 + z - (j ? 40 : 0), 131 + z - (j ? 38 : 0)]); else P.set(o, patchColor('setts', x, d, -9, n, gr, null, 0, 0)); return true;
}
function tramLines(g, c, a, b) {
  const { m, d0, d1 } = c; if (d1 < a || d0 > b) return;
  g.save(); g.lineWidth = 1.4;
  for (const u of [-10, -5, 5, 10]) { g.strokeStyle = 'rgba(24,24,21,0.5)'; g.beginPath(); for (let d = Math.max(a, d0 - 20); d < Math.min(d1 + 20, b); d += 12) g.lineTo(m.roadX(d) + u, -d); g.stroke(); }
  g.restore();
}
