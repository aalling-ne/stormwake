'use strict';
// ---------------------------------------------------------------------------
// Operation Saltline's map: the channel and its islands, the harbour at Cape
// Merrow, hedged farmland with two villages, the Holloway river, the Cinder
// Flats depot, Greywater airfield and the north woods. (Its ground units are
// placed in level.js.)
//
// The ground is shaded pixel by pixel from distance fields (how far to the
// shore, the river, the road...), so shapes that meet do so properly: roads
// flare into junctions, fields stop at the river meadow, surf follows the
// beach. Buildings and trees are Kit models, drawn over it back to front.
//
// Fields are laid out in road coordinates: u, how far left or right of the
// road, and d. So hedges, rows and gardens all bend with it.
// ---------------------------------------------------------------------------

const SL_GATE_X = 158;             // where the road enters Greywater airfield
const SL_VILLAGES = [[Z.COAST + 760, Z.COAST + 1160], [Z.RIVER + 700, Z.RIVER + 1080]];
const SL_CROPS = ['wheat', 'wheat', 'stubble', 'plough', 'greens', 'beet', 'hay', 'pasture', 'pasture', 'rough'];
const SL_OPEN = { pasture: 1, rough: 1, stubble: 1, hay: 1, plough: 1 };   // ground a gun can be dug into

function generateSaltline(seed) {
  const R = makeRng(seed);
  const m = { seed, stops: GROUND_STOPS, paint: paintSaltline, shadeGround: shadeSaltline };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;
  m.shoreD = x => Z.COAST + 55 * Math.sin(x * 0.011 + p0) + 26 * Math.sin(x * 0.031 + 2.0) + 10 * Math.sin(x * 0.07 + 1);
  // the Merrow road; the last stretch lines up with the airfield gate
  m.roadX = d => {
    const x = 300 + 105 * Math.sin(d * 0.00105 + p1) + 32 * Math.sin(d * 0.0037 + 1.3);
    return d < Z.AIR - 620 ? x : lerp(x, SL_GATE_X, smooth(Z.AIR - 620, Z.AIR - 70, d));
  };
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.roadA = d => Math.atan2(m.roadDX(d), 1);
  m.riverD = x => Z.RIVER + 55 * Math.sin(x * 0.011 + p2) + 18 * Math.sin(x * 0.029 + 2.1);
  m.railBase = Z.IND + 760;
  m.railD = x => m.railBase + 22 * Math.sin(x * 0.006 + p1);
  // the depot siding leaves the main line on the side with more room
  const railRoad = m.roadX(m.railBase), sg = railRoad > 300 ? -1 : 1;
  m.siding = { s: sg, a: railRoad + sg * 40, b: railRoad + sg * 110, end: sg > 0 ? W + 40 : -40 };
  m.sidingD = x => m.railD(x) + 20 * smooth(0, 1, (x - m.siding.a) / (m.siding.b - m.siding.a));

  // ---- airfield (level.js puts the hangars, jets and guns on it) ----
  const A = m.air = {
    x0: 26, x1: 574, d0: Z.AIR, d1: Z.AIR_END,
    runway: { x: 400, w: 58, d0: Z.AIR + 110, d1: Z.AIR_END - 90 },
    taxi: { x: 268, w: 22, d0: Z.AIR + 170, d1: Z.AIR_END - 150 },
    links: [Z.AIR + 200, Z.AIR + 930, Z.AIR_END - 180],
    apron: { x0: 66, x1: 250, d0: Z.AIR + 270, d1: Z.AIR_END - 320 },
  };

  m.road0 = m.shoreD(m.roadX(Z.COAST)) + 4;
  m.road1 = A.apron.d0 + 4;
  m.roadPts = [];
  for (let d = m.road0; d <= m.road1; d += 20) m.roadPts.push([m.roadX(d), d]);

  m.props = []; m.solid = []; m.patches = []; m.links = []; m.worn = [];
  const solid = (x, d, r) => m.solid.push({ x, d, r });
  const prop = (k, v, a, x, d, r = 0) => { m.props.push({ k, v, a, x, d }); if (r) solid(x, d, r); };
  const patch = (mat, x0, x1, d0, d1, o = {}) => m.patches.push(Object.assign({ mat, x0, x1, d0, d1, c: 6, n: 8 }, o));
  const link = (kind, w, ax, ad, bx, bd) => m.links.push({ kind, w, ax, ad, bx, bd });
  const isFree = (x, d, r) => m.solid.every(s => dist2(s.x, s.d, x, d) > (s.r + r) ** 2);

  // harbour pier at the start of the road
  m.dock = { x: m.roadX(m.road0), d0: m.road0 - 140, d1: m.road0 + 16, w: 36 };

  // bridge where the road crosses the river
  let bd = Z.RIVER;
  for (let i = 0; i < 8; i++) bd = m.riverD(m.roadX(bd));
  m.bridge = { x: m.roadX(bd), d: bd, a: m.roadA(bd), half: 50 };

  // lanes from the villages off to the edge of the map
  m.lanes = [Z.COAST + 960, Z.RIVER + 910].map(d0 => {
    const x0 = m.roadX(d0), dir = x0 > 300 ? -1 : 1, x1 = dir < 0 ? -60 : W + 60;
    const at = x => { const t = (x - x0) / (x1 - x0); return d0 + 70 * Math.sin(t * 2.6) + t * 60; };
    return { x0, x1, dir, d0, at, f: x => 1 / Math.hypot(1, (at(x + 2) - at(x - 2)) / 4) };
  });
  const onLane = (x, d, r) => m.lanes.some(l => (x - l.x0) * l.dir > -r && Math.abs(d - l.at(x)) * l.f(x) < 8 + r);

  // ---- islands in the channel, kept to the flanks ----
  m.islands = [];
  for (let d = 520 + R.range(0, 120); d < Z.COAST - 450; d += R.range(520, 720)) {
    const r = R.range(38, 62), x = R.chance(0.5) ? R.range(40, 115) : R.range(485, 560);
    m.islands.push(slBlob(R, x, d, r));
  }
  m.islands.forEach((isl, i) => {
    if (i % 3 === 1) prop('crag', R.int(0, 5), 0, isl.x, isl.d, 26);
    else { prop('rock', R.int(0, 8), 0, isl.x + isl.r * 0.5, isl.d - isl.r * 0.35); if (i % 3 === 2) prop('beacon', 0, 0, isl.x - 4, isl.d + 6, 10); }
    for (let j = 0; j < 16; j++) {
      const a = R() * TAU, q = Math.sqrt(R()) * isl.r * 0.52, x = isl.x + Math.cos(a) * q, d = isl.d + Math.sin(a) * q * 0.8, r = R.range(5, 10);
      if (isFree(x, d, r * 0.5)) slTree(m, R, x, d, r, 0.25);
    }
  });

  // ---- farmland: three columns of parcels each side of the road ----
  m.cols = { '-1': [], 1: [] };
  const FARM0 = Z.COAST + 30, FARM1 = Z.IND + 40;
  for (const s of [-1, 1]) {
    let u0 = 19;
    for (let c = 0; c < 3; c++) {
      const u1 = c === 2 ? 640 : u0 + R.range(118, 158), ps = [];
      const cuts = c === 0 ? [FARM0, ...SL_VILLAGES[0], ...SL_VILLAGES[1], FARM1] : [FARM0 - R.range(0, 90), FARM1];
      for (let q = 0; q < cuts.length - 1; q++) {
        const a = cuts[q], b = cuts[q + 1];
        if (c === 0 && q % 2) { ps.push({ s, c, u0, u1, v0: a, v1: b, type: 'village' }); continue; }
        const n = Math.max(1, Math.round((b - a) / R.range(135, 215)));
        let v = a;
        for (let i = 0; i < n; i++) {
          const v1 = i === n - 1 ? b : a + (b - a) * (i + 1 + R.range(-0.22, 0.22)) / n;
          const prev = ps.length ? ps[ps.length - 1].type : '';
          let type;
          do type = R.pick(SL_CROPS); while (type === prev);
          const q2 = R();
          if (c > 0 && q2 < 0.2) type = 'wood'; else if (q2 > 0.9) type = 'orchard';
          // the shore guns need open ground behind the beach
          if (v < Z.COAST + 170 && !SL_OPEN[type]) type = ['rough', 'pasture', 'plough', 'stubble', 'pasture'].filter(q => q !== prev)[(q2 * 40 | 0) % 4];
          ps.push({ s, c, u0, u1, v0: v, v1, type, along: R.chance(0.5), seed: R.int(0, 999), edgeV: R() < 0.24 ? 'track' : R() < 0.8 ? 'hedge' : '', edgeU: R() < 0.2 ? 'track' : R() < 0.8 ? 'hedge' : '' });
          v = v1;
        }
      }
      m.cols[s].push({ u0, u1, ps });
      u0 = u1;
    }
  }
  m.parcelAt = (x, d) => {
    if (d < FARM0 || d > FARM1) return null;
    const u = x - m.roadX(d), s = u < 0 ? -1 : 1, a = Math.abs(u);
    for (const col of m.cols[s]) if (a >= col.u0 && a < col.u1) return col.ps.find(p => d >= p.v0 && d < p.v1) || null;
    return null;
  };
  const at = (s, u, v) => [m.roadX(v) + s * u, v];

  // ---- villages: houses along the road, gardens behind ----
  SL_VILLAGES.forEach(([v0, v1], town) => {
    const lane = m.lanes[town], cs = -lane.dir, churchV = lane.d0 + (town ? -70 : 60);
    prop('church', town, m.roadA(churchV) + (cs > 0 ? -Math.PI / 2 : Math.PI / 2), ...at(cs, 86, churchV), 46);
    patch('lawn', 34, 142, churchV - 46, churchV + 46, { uv: cs, c: 10, n: 4 });
    for (let i = 0; i < 9; i++) { const [x, d] = at(cs, R.range(44, 132), churchV + R.pick([-36, 36]) + R.range(-6, 6)); if (isFree(x, d, 4)) slTree(m, R, x, d, R.range(6, 9), 0.7); }
    for (const s of [-1, 1]) {
      for (let v = v0 + 26; v < v1 - 20;) {
        const big = town === 1 && R.chance(0.34), k = big ? R.pick(['terrace', 'block', 'terrace']) : 'house';
        const vv = R.int(0, 11), half = k === 'terrace' ? (3 + vv % 3) * 10 : k === 'block' ? 24 : 20;
        const vc = v + half - 20;
        v += half * 2 + R.range(8, 16);
        if (vc + half > v1 - 6) break;
        const [x, d] = at(s, k === 'house' ? R.range(37, 44) : 42, vc);
        if (s === cs && Math.abs(vc - churchV) < 50 + half) continue;
        if (onLane(x, d, half + 4) || !isFree(x, d, half)) continue;
        prop(k, vv, m.roadA(vc) + (R.chance(0.5) ? Math.PI : 0) + (k === 'house' && R.chance(0.2) ? Math.PI / 2 : 0), x, d, half);
        // the plot behind it
        const g0 = 62, g1 = R.range(98, 126), w = half + 3;
        patch(R.pick(['lawn', 'lawn', 'veg', 'veg', 'earth']), g0, g1, vc - w + 2, vc + w - 2, { uv: s, c: 2, n: 2, seed: vv });
        for (let u = g0; u < g1 + 4; u += 7) slHedge(m, R, ...at(s, u, vc + w), onLane);
        for (let q = -w; q < w; q += 7) slHedge(m, R, ...at(s, g1 + 4, vc + q), onLane);
        const [gx, gd] = at(s, R.range(74, 92), vc + R.range(-10, 10));
        if (R.chance(0.45) && !onLane(gx, gd, 16)) prop('shedbox', R.int(0, 2), m.roadA(vc) + (R.chance(0.5) ? 0 : Math.PI / 2), gx, gd, 10);
        else for (let i = 0; i < 2; i++) { const [tx, td] = at(s, R.range(68, g1 - 6), vc + R.range(-14, 14)); if (!onLane(tx, td, 12)) slTree(m, R, tx, td, R.range(6, 9), 0); }
        if (R.chance(0.3)) prop('car', R.int(0, 4), m.roadA(vc) + 0.05, ...at(s, 20.5, vc + R.range(-14, 14)));
      }
    }
  });

  // ---- farmsteads, on parcels beside the road ----
  let lastFarm = -1e9;
  for (const v of m.cols[-1][0].ps.concat(m.cols[1][0].ps).filter(p => p.type !== 'village').sort((a, b) => a.v0 - b.v0)) {
    const vc = (v.v0 + v.v1) / 2, [cx] = at(v.s, 80, vc);
    if (v.v1 - v.v0 < 118 || vc - lastFarm < 420 || Math.abs(vc - m.riverD(cx)) < 150 || vc < Z.COAST + 330 || vc > Z.IND - 120) continue;
    if (v.s > 0 ? cx > W - 50 : cx < 50) continue;
    lastFarm = vc;
    v.type = 'farm';
    const a = m.roadA(vc), P = (k, vr, da, u, dv, r) => prop(k, vr, a + da, ...at(v.s, u, vc + dv), r);
    patch('yard', 40, 128, vc - 50, vc + 50, { uv: v.s, c: 14, n: 12 });
    link('dirt', 11, m.roadX(vc - 4), vc - 4, ...at(v.s, 72, vc - 4));
    P('barn', R.int(0, 3), 0, 104, 14, 34);
    P('house', R.int(0, 11), Math.PI / 2, 60, 32, 22);
    P(R.chance(0.5) ? 'longbarn' : 'barn', R.int(0, 3), Math.PI / 2, 74, -38, 30);
    if (R.chance(0.7)) prop('silo', R.int(0, 1), 0, ...at(v.s, 122, vc - 26), 16); else P('haystack', 0, 0.2, 118, -28, 14);
    P('tractor', R.int(0, 1), R.range(-1, 1), 80, 2, 8); P('haystack', R.int(0, 1), 0, 48, -14, 10);
    for (let i = 0; i < 8; i++) { const [x, d] = at(v.s, R.range(36, 134), vc + R.pick([-1, 1]) * R.range(52, 60)); if (isFree(x, d, 6)) slTree(m, R, x, d, R.range(8, 12), 0); }
  }

  // ---- harbour: boat sheds behind the beach, boats alongside ----
  for (const [u, dv, k] of [[-40, 44, 'boathouse'], [40, 40, 'boathouse'], [-78, 50, 'boathouse'], [-44, 88, 'house'], [44, 90, 'office']]) {
    const x = m.dock.x + u, d = Math.max(m.shoreD(x) + 46, m.road0 + dv);
    if (x > 24 && x < W - 24) prop(k, R.int(0, 5), R.range(-0.08, 0.08), x, d, 24);
  }
  patch('yard', m.dock.x - 34, m.dock.x + 34, m.road0 + 6, m.road0 + 66, { c: 12, n: 14 });
  m.pierProps = [];
  const onPier = (k, v, a, x, d) => m.pierProps.push({ k, v, a, x, d });
  onPier('crane', 0, -0.9, m.dock.x + 6, m.dock.d0 + 26); onPier('crates', 1, 0, m.dock.x - 6, m.dock.d0 + 58); onPier('crates', 3, 0.4, m.dock.x + 7, m.dock.d0 + 96);
  for (const [s, dv, v] of [[-1, 34, 1], [1, 64, 0], [-1, 82, 2], [1, 106, 3]]) prop('skiff', v, R.range(-0.06, 0.06), m.dock.x + s * 27, m.dock.d0 + dv, 12);
  // tank traps along the beach, and the odd hauled-out boat
  for (let x = 12; x < W; x += R.range(17, 23)) if (Math.abs(x - m.dock.x) > 40) prop('hedgehog', R.int(0, 3), R() * TAU, x, m.shoreD(x) + R.range(10, 14));
  for (let i = 0; i < 4; i++) { const x = R.range(30, 570); if (Math.abs(x - m.dock.x) > 50) prop('skiff', R.int(0, 3), R.range(-1.2, 1.2), x, m.shoreD(x) + 26, 10); }
  m.trenchD = x => m.shoreD(x) + 82 + 12 * clamp((Math.abs(((x / 34) % 2 + 2) % 2 - 1) * 2 - 1) * 2.4, -1, 1);

  // ---- depot: concrete pads, each with its own drive ----
  m.pads = [];
  [[250, -1, 170, 120], [530, 1, 150, 160], [950, -1, 190, 140],
   [1250, 1, 170, 130], [1560, -1, 160, 150], [1890, 1, 150, 110]].forEach(([off, s, w, h], i) => {
    const d = Z.IND + off, rx = m.roadX(d);
    // clear of the road along the pad's whole length, bends included
    let lo = rx, hi = rx;
    for (let q = -h / 2 - 14; q <= h / 2 + 14; q += 7) { lo = Math.min(lo, m.roadX(d + q)); hi = Math.max(hi, m.roadX(d + q)); }
    const on = t => clamp(t > 0 ? hi + w / 2 + 30 : lo - w / 2 - 30, w / 2 + 4, W - w / 2 - 4), off2 = (t, x) => (t > 0 ? x - w / 2 - hi : lo - x - w / 2);
    let cx = on(s);
    if (off2(s, cx) < 20 && off2(-s, on(-s)) > off2(s, cx)) cx = on(-s);
    const p = { x: cx, d, w, h, farm: i % 2 === 0, dv: i % 2 ? 0 : -h / 2 + 16, side: Math.sign(rx - cx) };
    m.pads.push(p);
    patch('yard', cx - w / 2 - 14, cx + w / 2 + 14, d - h / 2 - 14, d + h / 2 + 14, { c: 14, n: 12 });
    patch('concrete', cx - w / 2, cx + w / 2, d - h / 2, d + h / 2, { c: 1, n: 0, seed: i });
    link('road', 15, m.roadX(d + p.dv), d + p.dv, cx + p.side * (w / 2 + 6), d + p.dv);
  });
  const inPad = (x, d, r) => m.pads.some(p => Math.abs(x - p.x) < p.w / 2 + 12 + r && Math.abs(d - p.d) < p.h / 2 + 12 + r);
  const onRail = (x, d, r) => Math.abs(d - m.railD(x)) < 10 + r || ((x - m.siding.a) * m.siding.s > -r && Math.abs(d - m.sidingD(x)) < 10 + r);
  // the works around them
  const lots = [['factory', 50], ['works', 46], ['coalheap', 32], ['hut', 24], ['hut', 24], ['office', 28], ['watertower', 16], ['coalheap', 32], ['factory', 50], ['hut', 24], ['works', 46], ['office', 28], ['coalheap', 30], ['hut', 24], ['hut', 24], ['shedbox', 14], ['crates', 14], ['shedbox', 14], ['crates', 14], ['works', 46], ['factory', 50], ['coalheap', 30], ['office', 28], ['hut', 24], ['watertower', 16], ['hut', 24], ['crates', 14]];
  const guns = [650, 1400, 1070, 1770].map(o => Z.IND + o);   // leave the SAMs and tanks their ground
  for (const [k, r] of lots) {
    for (let t = 0; t < 160; t++) {
      const x = R.range(r * 0.5 + 8, W - r * 0.5 - 8), d = R.range(Z.IND + 60, Z.AIR - 190), rx = m.roadX(d);
      if (Math.abs(x - rx) < r + 26 || inPad(x, d, r + 2) || onRail(x, d, r + 6) || !isFree(x, d, r + 10)) continue;
      if (guns.some(q => Math.abs(d - q) < r + 26 && Math.abs(x - rx) < 110 + r)) continue;
      const v = R.int(0, 11), a = (R.chance(0.5) ? 0 : Math.PI / 2) + R.range(-0.06, 0.06);
      prop(k, v, a, x, d, r);
      patch(k === 'coalheap' ? 'ash' : 'yard', x - r * 0.95, x + r * 0.95, d - r * 0.95, d + r * 0.95, { c: r * 0.5, n: 16 });
      if (k === 'factory') { const sx = x + (x < rx ? -1 : 1) * 30; prop('stack', R.int(0, 5), 0, clamp(sx, 16, W - 16), d + r - 4, 8); }
      if (k === 'hut' || k === 'office' || k === 'factory' || k === 'works') {
        const s = Math.sign(rx - x); let ok = true;
        for (let q = r * 0.6; q < Math.abs(rx - x) - 14; q += 10) if (inPad(x + s * q, d, 4) || onRail(x + s * q, d, 2) || !isFree(x + s * q, d, 2) && q > r + 3) ok = false;
        if (ok) link('dirt', 10, x + s * r * 0.5, d, rx, d);
        if (R.chance(0.7)) { const lx = x + s * (r + 4), ld = d + 12; if (Math.abs(lx - rx) > 24 && isFree(lx, ld, 6)) prop('lorry', R.int(0, 1), Math.PI / 2, lx, ld, 12); }
      }
      break;
    }
  }
  // wagons standing on the siding
  for (let x = m.siding.b + m.siding.s * 24, i = 0; x > 0 && x < W; x += m.siding.s * 37, i++) {
    if (i % 5 === 4) continue;
    const a = Math.PI / 2 - Math.atan((m.sidingD(x + 2) - m.sidingD(x - 2)) / 4);
    prop('wagon', (i >> 1) + (seed & 3), a, x, m.sidingD(x), 14);
  }
  // power line marching across the flats to the airfield
  m.pylons = [];
  for (let d = Z.IND + 120, i = 0; d < Z.AIR - 60; d += 255, i++) {
    let x = lerp(66, 540, (d - Z.IND) / (Z.AIR - Z.IND));
    for (let t = 0; t < 30 && (inPad(x, d, 6) || Math.abs(x - m.roadX(d)) < 26 || onRail(x, d, 6) || !isFree(x, d, 8)); t++) x += t % 2 ? t * 13 : -t * 13;
    x = clamp(x, 14, W - 14);
    m.pylons.push({ x, d }); solid(x, d, 9);
  }

  // ---- airfield: surfaces, quarters, stores ----
  const ap = A.apron, tw = A.taxi, rw = A.runway;
  patch('concrete', ap.x0, ap.x1, ap.d0, ap.d1, { c: 2, n: 0, seed: 9 });
  link('runway', rw.w, rw.x, rw.d0 + 20, rw.x, rw.d1 - 20);
  link('taxi', tw.w, tw.x, tw.d0, tw.x, tw.d1);
  for (const ld of A.links) link('taxi', tw.w, tw.x, ld, rw.x, ld);
  for (const td of [ap.d0 + 40, (ap.d0 + ap.d1) / 2, ap.d1 - 40]) link('taxi', tw.w, ap.x1 + 9, td, tw.x, td);
  link('dirt', 9, 558, A.d0 + 60, 558, A.d1 - 60); link('dirt', 9, 558, A.d0 + 60, 200, A.d0 + 60); link('dirt', 9, 200, A.d0 + 60, m.roadX(A.d0 + 60), A.d0 + 60);
  for (const [x, dv, v] of [[56, 96, 0], [90, 96, 0], [56, 150, 1], [90, 150, 1], [56, 204, 0], [90, 204, 0]]) prop('hut', v, 0, x, A.d0 + dv, 22);
  prop('office', 1, Math.PI / 2, 206, A.d0 + 110, 26); prop('watertower', 0, 0, 236, A.d0 + 168, 14); prop('block', 3, 0, 206, A.d0 + 196, 26);
  for (let i = 0; i < 4; i++) prop('lorry', 1, 0.02, 124 - (i % 2) * 13, A.d0 + 118 + (i >> 1) * 38, 10);
  prop('office', 0, 0, 486, A.d0 + 350, 28); prop('bowser', 0, 0.1, 462, A.d0 + 380, 10); prop('bowser', 1, 0, 462, A.d0 + 344, 10);
  for (const dv of [650, 730, 1000]) { prop('dispersal', 0, Math.PI, 512, A.d0 + dv, 34); prop('hut', 1, Math.PI / 2, 514, A.d0 + dv, 20); patch('yard', 474, 552, A.d0 + dv - 34, A.d0 + dv + 34, { c: 10, n: 8 }); }
  for (const dv of [1290, 1370]) { prop('dispersal', 0, Math.PI, 508, A.d0 + dv, 34); patch('concrete', 474, 536, A.d0 + dv - 22, A.d0 + dv + 22, { c: 3, n: 3, seed: dv }); prop('crates', dv % 7, 0, 512, A.d0 + dv, 12); link('taxi', 16, rw.x + 20, A.d0 + dv, 490, A.d0 + dv); }
  prop('hut', 2, 0, 56, A.d1 - 120, 22); prop('hut', 2, 0, 92, A.d1 - 120, 22); prop('shedbox', 1, 0, 130, A.d1 - 110, 12); prop('crates', 2, 0, 160, A.d1 - 130, 12);
  for (const x of [ap.x0 + 4, ap.x1 - 4]) for (let d = ap.d0 + 30; d < ap.d1; d += 230) prop('lampmast', 0, 0, x, d);

  // lakes in the north woods
  m.lakes = [];
  for (let d = Z.AIR_END + 900; d < Z.GEN_END; d += R.range(1300, 2100)) m.lakes.push(slBlob(R, R.range(80, 520), d, R.range(60, 120), 0.75));
  const inLake = (x, d, r) => m.lakes.some(l => dist2(l.x, l.d, x, d) < (l.r * 1.12 + r) ** 2);
  // crags and a timber track through the trees
  m.trackX = d => 300 + 170 * Math.sin(d * 0.0009 + p2) + 40 * Math.sin(d * 0.0041);
  for (let d = Z.AIR_END + 420; d < Z.GEN_END; d += R.range(420, 900)) { const x = R.range(20, 580); if (!inLake(x, d, 50) && Math.abs(x - m.trackX(d)) > 60) prop('crag', R.int(0, 7), 0, x, d, 40); }

  // ---- what may stand where ----
  m.onRoad = (x, d, r) => d > m.road0 - 20 && d < m.road1 + 20 && Math.abs(x - m.roadX(d)) < 16 + r;
  m.onWater = (x, d) => d < m.shoreD(x) + 6 || Math.abs(d - m.riverD(x)) < 34 || inLake(x, d, 0);
  const inAir = (x, d, r) => x > A.x0 - 8 - r && x < A.x1 + 8 + r && d > A.d0 - 8 - r && d < A.d1 + 8 + r;
  m.reserved = (x, d, r) => !isFree(x, d, r + 2) || onLane(x, d, r + 2) || onRail(x, d, r) || d < m.shoreD(x) + 36 + r;
  const blocked = (x, d, r) => d < m.shoreD(x) + 34 + r || m.onRoad(x, d, r + 1) || Math.abs(d - m.riverD(x)) < 40 + r || onRail(x, d, r) || onLane(x, d, r) ||
    !isFree(x, d, r * 0.8) || inPad(x, d, r) || inAir(x, d, r) || inLake(x, d, r) || m.links.some(l => l.kind !== 'runway' && slSeg(l, x, d) < l.w / 2 + r);
  // good ground near (x, d) for a dug-in gun: open field or grass, off the
  // crops' hedges, out of the woods and gardens. Null if there isn't any.
  m.openSpot = (x, d, r, clear = () => true) => {
    for (let t = 0; t < 240; t++) {
      const a = t * 2.4, q = Math.sqrt(t) * 15, px = clamp(x + Math.cos(a) * q, 34, W - 34), pd = d + Math.sin(a) * q;
      if (m.onRoad(px, pd, r + 10) || m.onWater(px, pd) || Math.abs(pd - m.riverD(px)) < 48 + r || m.reserved(px, pd, r + 4) || inPad(px, pd, r) && d > Z.IND || !clear(px, pd, r)) continue;
      const p = m.parcelAt(px, pd);
      if (p && (!SL_OPEN[p.type] || pd - p.v0 < r + 6 || p.v1 - pd < r + 6 || Math.abs(px - m.roadX(pd)) - p.u0 < r || p.u1 - Math.abs(px - m.roadX(pd)) < r + 6)) continue;
      return [px, pd];
    }
    return null;
  };
  // a gun was dug in: clear the trees, trample the ground, and wear a track to the road
  m.onPlace = (kind, x, d, r) => {
    if (kind === 'warehouse' || kind === 'hangar' || kind === 'jet' || kind === 'tower' || inPad(x, d, 0)) return;
    m.props = m.props.filter(p => !(p.k === 'oak' || p.k === 'pine' || p.k === 'bush') || dist2(p.x, p.d, x, d) > (r + 13) ** 2);
    if (inAir(x, d, 0)) { m.worn.push({ x, d, r: r + 6 }); return; }
    m.worn.push({ x, d, r: r + 9 });
    const rx = m.roadX(d), dx = rx - x, s = Math.sign(dx);
    if (Math.abs(dx) > 175 || d < m.shoreD(x) + 60 && Math.abs(dx) > 120) return;
    for (let q = r + 8; q < Math.abs(dx) - 20; q += 8) if (!isFree(x + s * q, d - 6, 5) || onLane(x + s * q, d - 6, 0) || onRail(x + s * q, d - 6, 0) || inPad(x + s * q, d - 6, 0) || Math.abs(d - m.riverD(x + s * q)) < 40) return;
    link('dirt', 8, x + s * (r - 2), d - 6, rx, d - 6);
    m.props = m.props.filter(p => p.k !== 'oak' && p.k !== 'pine' && p.k !== 'bush' || Math.abs(p.d - d + 6) > 11 || (p.x - x) * s < 0 || (p.x - rx) * s > 0);
  };

  // ---- hedges, woods, orchards, stock ----
  for (const s of [-1, 1]) for (const col of m.cols[s]) for (const p of col.ps) {
    if (p.type === 'village') continue;
    const vm = (p.v0 + p.v1) / 2, gate = R.range(0.2, 0.8);
    const off = (x, r = 24) => x < -r || x > W + r;
    if (p.edgeV === 'hedge') for (let u = p.u0 + 4; u < Math.min(p.u1, 610); u += R.range(6, 8.5)) {
      const [x, d] = at(s, u, p.v1); if (off(x) || Math.abs((u - p.u0) / (Math.min(p.u1, 400) - p.u0) - gate) < 0.05) continue;
      if (!blocked(x, d, 5)) slHedgeAt(m, R, x, d);
    }
    if (p.edgeU === 'hedge' && col.u1 < 600) for (let v = p.v0 + 4; v < p.v1; v += R.range(6, 8.5)) {
      const [x, d] = at(s, p.u1, v); if (off(x) || Math.abs((v - p.v0) / (p.v1 - p.v0) - gate) < 0.05) continue;
      if (!blocked(x, d, 5)) slHedgeAt(m, R, x, d);
    }
    const fill = (step, mar, fn) => {
      for (let v = p.v0 + mar; v < p.v1 - mar + 2; v += step) for (let u = p.u0 + mar; u < p.u1 - mar + 2; u += step) { const [x, d] = at(s, u, v); if (!off(x)) fn(x, d); }
    };
    if (p.type === 'wood') fill(13, 7, (x, d) => { x += R.range(-5, 5); d += R.range(-5, 5); const r = R.range(7, 12.5); if (!blocked(x, d, r * 0.7)) slTree(m, R, x, d, r, 0.12); });
    else if (p.type === 'orchard') fill(18, 13, (x, d) => { if (!blocked(x, d, 7) && !R.chance(0.06)) m.props.push({ k: 'oak', r: 6.5, v: R.int(0, 3), m: 'leafB', x, d }); });
    else if (p.type === 'stubble') fill(38, 22, (x, d) => { x += R.range(-8, 8); d += R.range(-8, 8); if (R.chance(0.7) && !blocked(x, d, 5)) prop('bale', 0, R.range(-0.8, 0.8), x, d); });
    else if (p.type === 'pasture') fill(24, 16, (x, d) => { x += R.range(-10, 10); d += R.range(-10, 10); const q = R(); if (q < 0.2 && !blocked(x, d, 5)) prop('cow', R.int(0, 3), R() * TAU, x, d); else if (q > 0.965 && !blocked(x, d, 9)) slTree(m, R, x, d, R.range(9, 13), 0); });
    else if (p.type === 'rough') fill(26, 14, (x, d) => { x += R.range(-10, 10); d += R.range(-10, 10); if (R.chance(0.35) && !blocked(x, d, 6)) (R.chance(0.7) ? slHedgeAt(m, R, x, d) : slTree(m, R, x, d, R.range(6, 10), 0)); });
  }
  // willows along the river, scrub on the flats
  for (let x = -10; x < W + 10; x += 9) for (const s of [-1, 1]) {
    if (Noise.at(x / 3 + s * 60 + m.ox, 40) < 0.5) continue;
    const d = m.riverD(x) + s * R.range(52, 66), r = R.range(6, 11);
    if (!m.onRoad(x, d, r + 6) && isFree(x, d, r)) slTree(m, R, x, d, r, 0);
  }
  for (let d = Z.IND + 48; d < Z.AIR - 20; d += 16) for (let x = 8; x < W; x += 16) {
    const X = x + R.range(-7, 7), D = d + R.range(-7, 7);
    if (Noise.at(X / 4 + m.oy, D / 4 + m.ox) > 0.66 && R.chance(0.6)) { const r = R.range(5, 10); if (!blocked(X, D, r + 2)) (R.chance(0.45) ? slHedgeAt(m, R, X, D) : slTree(m, R, X, D, r, 0.2)); }
  }
  // the north woods: thick where the noise is high, thinning into clearings
  m.forest = (x, d) => Noise.at(x / 5.5 + m.ox, d / 5.5 + m.oy) * 0.72 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.28 + 0.12 * smooth(Z.AIR_END + 900, Z.AIR_END, d) * -1;
  for (let d = Z.AIR_END + 20; d < Z.GEN_END; d += 15) for (let x = -14; x < W + 14; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), f = m.forest(X, D);
    if (f < 0.37 || Math.abs(X - m.trackX(D)) < 13 && D > Z.AIR_END + 120) continue;
    const r = R.range(7.5, 13) * (f < 0.45 ? 0.75 : 1);
    if (inAir(X, D, r) || inLake(X, D, r) || !isFree(X, D, r * 0.6)) continue;
    slTree(m, R, X, D, r, Noise.at(X / 7 + 80, D / 7) * 1.5 - 0.25);
  }

  m.props.sort((a, b) => a.d - b.d);
  return m;
}

// blob with its outline kept as radii, so the ground shader can measure to it
function slBlob(R, x, d, r, squash = 0.85) {
  const n = 12, rr = [];
  for (let i = 0; i < n; i++) rr.push(r * R.range(0.74, 1.1));
  return { x, d, r, squash, rr };
}
// how far inside the blob (x, d) is; negative outside
function slInside(b, x, d) {
  const dx = x - b.x, dy = (d - b.d) / b.squash, n = b.rr.length;
  let t = Math.atan2(dy, dx) / TAU * n; if (t < 0) t += n;
  const i = t | 0, f = t - i, u = f * f * (3 - 2 * f), a = b.rr[i % n], c = b.rr[(i + 1) % n];
  return a + (c - a) * u - Math.hypot(dx, dy);
}
const slSeg = (l, x, d) => {
  const vx = l.bx - l.ax, vd = l.bd - l.ad, q = vx * vx + vd * vd, t = q ? clamp(((x - l.ax) * vx + (d - l.ad) * vd) / q, 0, 1) : 0;
  return Math.hypot(x - l.ax - vx * t, d - l.ad - vd * t);
};
function slTree(m, R, x, d, r, pines) {
  const pine = R() < pines;
  m.props.push({ k: pine ? 'pine' : 'oak', r: pine ? r * 0.92 : r, v: R.int(0, 3), m: pine ? R.pick(['pine', 'pineB']) : R.pick(['leaf', 'leaf', 'leafB', 'leafC']), x, d });
}
function slHedgeAt(m, R, x, d) {
  if (R() < 0.09) slTree(m, R, x, d, R.range(7, 11), 0);
  else m.props.push({ k: 'bush', v: R.int(0, 13), a: 0, x: x + R.range(-1, 1), d: d + R.range(-1, 1) });
}
function slHedge(m, R, x, d, onLane) { if (!onLane(x, d, 6) && R() < 0.9) m.props.push({ k: 'bush', v: R.int(0, 5), a: 0, x, d }); }

// ---------------------------------------------------------------------------
// The ground, pixel by pixel.
// ---------------------------------------------------------------------------
const SL_SEA = [[2, [150, 176, 152]], [14, [112, 154, 138]], [36, [79, 126, 124]], [74, [60, 100, 104]], [140, [50, 80, 88]], [260, [46, 70, 78]]];
function slSea(dep) {
  if (dep <= SL_SEA[0][0]) return SL_SEA[0][1];
  for (let i = 1; i < SL_SEA.length; i++) if (dep < SL_SEA[i][0]) { const a = SL_SEA[i - 1], b = SL_SEA[i]; return mixRgb(a[1], b[1], (dep - a[0]) / (b[0] - a[0])); }
  return SL_SEA[SL_SEA.length - 1][1];
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// What grows in a parcel: a = along the rows, b = across them. Returns [r, g, b].
function slCrop(p, a, b, x, d, n, gr) {
  const k = (gr - 0.5) * 12;
  switch (p.type) {
    case 'wheat': {
      const t = ((b % 6) + 6) % 6 < 2 ? -13 : 0, tram = ((b % 46) + 46) % 46, w = tram < 2 || (tram > 7 && tram < 9.5) ? -34 : 0, z = (n - 0.5) * 34 + k + t + w;
      return [176 + z, 154 + z, 92 + z * 0.8];
    }
    case 'stubble': { const s = Math.floor(b / 15) & 1 ? 9 : -9, z = s + k + (n - 0.5) * 22; return [156 + z, 142 + z, 88 + z * 0.8]; }
    case 'plough': { const q = ((b % 6) + 6) % 6, z = (q < 2 ? -20 : q < 4 ? 12 : 0) + k * 0.7 + (n - 0.5) * 30; return [98 + z, 79 + z, 57 + z * 0.8]; }
    case 'greens': { const q = ((b % 8) + 8) % 8, z = k + (n - 0.5) * 20; return q < 4.4 ? [86 + z, 110 + z, 54 + z] : [98 + z, 82 + z, 56 + z]; }
    case 'beet': { const q = ((b % 6) + 6) % 6, z = k + (n - 0.5) * 22 + (q < 2 ? -18 : q < 4 ? 9 : 0); return [68 + z, 90 + z, 46 + z * 0.8]; }
    case 'hay': { const s = Math.floor(b / 22) & 1 ? 8 : -7, z = s + k * 0.8 + (n - 0.5) * 18; return [124 + z, 136 + z, 74 + z]; }
    case 'orchard': { const z = k + (n - 0.5) * 24; return [104 + z, 118 + z, 64 + z]; }
    case 'wood': { const z = k + (n - 0.5) * 20; return [54 + z, 60 + z, 38 + z]; }
    case 'pasture': { const e = Noise.at(x / 1.2, d / 1.2), z = k + (e - 0.5) * 46; return e > 0.8 ? [128 + k, 122 + k, 78 + k] : [104 + z, 118 + z, 62 + z]; }
  }
  return null;   // rough, farm, village: leave the ground be
}

// Yards, gardens, concrete: { mat, x0, x1, d0, d1, c: corner, n: how ragged, uv: ±1 if measured from the road }
function slPatch(mat, x, d, q, n, gr, p, ex, ed) {
  const k = (gr - 0.5) * 14;
  switch (mat) {
    case 'yard': { const z = k + (n - 0.5) * 40 + (q > -4 ? -14 : 0) + (gr > 0.96 ? 22 : 0); return [126 + z, 112 + z, 84 + z]; }
    case 'earth': { const z = k * 0.7 + (n - 0.5) * 34; return [108 + z, 95 + z, 69 + z]; }
    case 'ash': { const z = k + (n - 0.5) * 34 + (gr > 0.95 ? 20 : 0); return [66 + z, 63 + z, 56 + z]; }
    case 'lawn': { const z = k * 0.7 + (n - 0.5) * 18; return [98 + z, 116 + z, 60 + z]; }
    case 'veg': { const r = ((ed % 7) + 7) % 7, z = k + (n - 0.5) * 16, bed = (((ex % 34) + 34) % 34) < 3; return bed ? [118 + z, 100 + z, 70 + z] : r < 3.5 ? ((ed / 7 | 0) % 3 ? [82 + z, 108 + z, 52 + z] : [134 + z, 140 + z, 76 + z]) : [92 + z, 72 + z, 50 + z]; }
    case 'concrete': {
      const jx = (((x - p.x0) % 24) + 24) % 24, jd = (((d - p.d0) % 24) + 24) % 24, slab = Noise.grain((x - p.x0) / 24 + p.seed * 7, (d - p.d0) / 24);
      let z = (slab - 0.5) * 18 + k * 0.3 + (n - 0.5) * 20;
      if (jx < 2 || jd < 2) z -= 24; else if (jx < 4 || jd < 4) z += 7;
      if (n > 0.8) z -= (n - 0.8) * 150;            // oil
      return [113 + z, 112 + z, 104 + z];
    }
  }
  return [0, 0, 0];
}

function* shadeSaltline(c) {
  const { m, d0, d1, buf, cw, ch, near } = c, U = 1 / PX;
  const X = new Float32Array(cw), SH = new Float32Array(cw), SF = new Float32Array(cw), RV = new Float32Array(cw), RF = new Float32Array(cw);
  const inv = (f, x) => 1 / Math.hypot(1, (f(x + 2) - f(x - 2)) / 4);
  for (let i = 0; i < cw; i++) {
    const x = X[i] = (i + 0.5) * U - CHUNK_PAD;
    SH[i] = m.shoreD(x); SF[i] = inv(m.shoreD, x); RV[i] = m.riverD(x); RF[i] = inv(m.riverD, x);
  }
  const sea = d0 < Z.COAST + 260, farm = d1 > Z.COAST - 140 && d0 < Z.IND + 60, river = near(Z.RIVER, 220);
  const isls = m.islands.filter(b => near(b.d, b.r * 1.3 + 150)), lakes = m.lakes.filter(b => near(b.d, b.r * 1.3 + 40));
  const A = m.air, ox = m.ox, oy = m.oy;
  const set = (o, q) => { buf[o] = q[0]; buf[o + 1] = q[1]; buf[o + 2] = q[2]; };
  const tint = (o, r, g, b, k) => { buf[o] += (r - buf[o]) * k; buf[o + 1] += (g - buf[o + 1]) * k; buf[o + 2] += (b - buf[o + 2]) * k; };

  // open water at depth `dep`
  const water = (o, dep, x, d, n, gr) => {
    const q = slSea(dep + (n - 0.5) * 34 + (Noise.at(x / 7 + oy, d / 7 + ox) - 0.5) * (dep > 60 ? 130 : 0));
    const w = Noise.at(x / 4.6 + Noise.at(d / 9, x / 14) * 5, d / 1.5), z = (w > 0.7 ? 17 : w > 0.62 ? 7 : w < 0.26 ? -8 : 0) + (gr - 0.5) * 5;
    buf[o] = q[0] + z; buf[o + 1] = q[1] + z; buf[o + 2] = q[2] + z;
    // surf: a bright edge, then broken lines rolling in
    if (dep < 3 || (dep > 9 && dep < 12 && n > 0.42) || (dep > 21 && dep < 23.4 && n > 0.58)) tint(o, 226, 218, 198, dep < 3 ? 0.9 : 0.55);
  };
  const sand = (o, s, n, gr) => {
    const z = (gr - 0.5) * 18 + (n - 0.5) * 22 + (s > 8 && s < 11 && gr > 0.55 ? -34 : 0);
    set(o, s < 5 ? [128 + z, 110 + z, 80 + z] : [184 + z, 160 + z, 110 + z]);
  };

  for (let j = 0; j < ch; j++) {
    if (j && j % 67 === 0) yield;
    const d = d1 - (j + 0.5) * U, rx = m.roadX(d), gj = Math.floor(d * PX);
    // the parcels this row crosses
    let rowP = null;
    if (farm && d >= Z.COAST && d < Z.IND + 40) rowP = [-1, 1].map(s => m.cols[s].map(col => col.ps.find(p => d >= p.v0 && d < p.v1)));
    const inA = d > A.d0 && d < A.d1, flats = d > Z.IND - 40 && d < Z.AIR - 100 ? smooth(Z.IND - 40, Z.IND + 260, d) * smooth(Z.AIR - 100, Z.AIR - 420, d) : 0, wood = d > Z.AIR_END;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + oy, d / 1.6 + ox);
      if (sea) {
        let s = d - SH[i]; s *= SF[i] + (1 - SF[i]) * smooth(20, 170, -s);
        for (const b of isls) { const v = slInside(b, x, d); if (v > s) s = v; }
        s += (n - 0.5) * 9;
        if (s < 0) { water(o, -s, x, d, n, gr); continue; }
        const edge = 24 + 7 * Math.sin(x * 0.05) + (n - 0.5) * 26;
        if (s < edge - 10) { sand(o, s, n, gr); continue; }
        if (s < edge + 6 && gr > (s - edge + 10) / 16) { sand(o, s, n, gr); continue; }
        if (d < Z.COAST - 200) { const z = (gr - 0.5) * 14 + (n - 0.5) * 24; set(o, [82 + z, 94 + z, 54 + z]); continue; }
        const t = Math.abs(d - m.trenchD(x));
        if (t < 11 + (n - 0.5) * 5 && Math.abs(x - rx) > 26 && s > 50) { const y = d - m.trenchD(x); if (t < 4) set(o, y > 1.8 ? [24, 20, 15] : [66, 52, 38]); else { const z = (gr - 0.5) * 18 + (n - 0.5) * 20 + (y > 0 ? 16 : -4) + (t < 6 ? 18 : 0); set(o, [122 + z, 108 + z, 78 + z]); } continue; }
        if (s < 74 + (n - 0.5) * 30) continue;      // dune grass: the plain ground
      }
      if (river) {
        const q = Math.abs(d - RV[i]) * RF[i] + (n - 0.5) * 5;
        if (q < 31) {
          const w = Noise.at(x / 6 + ox, (d - RV[i]) / 1.3), z = (w > 0.72 ? 20 : w > 0.62 ? 8 : w < 0.28 ? -7 : 0) + (gr - 0.5) * 5, e = smooth(10, 31, q);
          set(o, [36 + e * 26 + z, 56 + e * 32 + z, 64 + e * 26 + z]);
          if (q > 28.6 && n > 0.4) tint(o, 150, 160, 136, 0.4);
          continue;
        }
        if (q < 40) { const z = (gr - 0.5) * 18 + (q < 34 ? -26 : 0) + (n - 0.5) * 20; set(o, [114 + z, 94 + z, 66 + z]); continue; }
        if (q < 47 && n > 0.46) { const z = (gr - 0.5) * 34; set(o, [92 + z, 100 + z, 50 + z]); continue; }
        if (q < 72 + (Noise.at(x / 3, d / 3) - 0.5) * 40) { const z = (gr - 0.5) * 12 + (n - 0.5) * 24; tint(o, 96 + z, 112 + z, 60 + z, 0.8); continue; }
      }
      if (rowP) {
        const u = x - rx, a = Math.abs(u), cols = m.cols[u < 0 ? -1 : 1];
        const ci = a < cols[0].u0 ? -1 : a < cols[0].u1 ? 0 : a < cols[1].u1 ? 1 : 2;
        const p = ci >= 0 && rowP[u < 0 ? 0 : 1][ci];
        if (p) {
          const south = d - p.v0, north = p.v1 - d, inn = a - p.u0, out = p.u1 - a;
          const mine = Math.min(south, north, inn, out);
          const below = cols[ci].ps[cols[ci].ps.indexOf(p) - 1];
          // farm tracks run between some parcels: two ruts and a grass crown
          const trk = Math.min(p.edgeV === 'track' ? north : 99, below && below.edgeV === 'track' ? south : 99, p.edgeU === 'track' ? out : 99);
          if (trk < 5.4) { const z = (gr - 0.5) * 16; if (trk > 1.5) set(o, [128 + z, 114 + z, 82 + z]); else tint(o, 100, 110, 62, 0.6); continue; }
          if (mine < 4 + n * 5) { tint(o, 82, 96, 52, 0.5); continue; }
          const q = slCrop(p, p.along ? d : a, p.along ? a : d, x, d, n, gr);
          if (q) set(o, q);
        }
        continue;
      }
      if (flats > 0) {
        const q = Noise.at(x / 3.4 + ox, d / 3.4 + oy) + (n - 0.5) * 0.24, z = (gr - 0.5) * 9;
        if (q > 0.6) tint(o, 78 + z, 73 + z, 64 + z, flats * Math.min(1, (q - 0.6) * 9));
        else if (q < 0.3) tint(o, 110 + z, 97 + z, 70 + z, flats * Math.min(0.8, (0.3 - q) * 7));
        if (n > 0.9 && q > 0.5 && flats > 0.7) set(o, [58, 74, 78]);
      } else if (inA && x > A.x0 && x < A.x1) {
        const z = (Math.floor(x / 20) & 1 ? 6 : -5) + (gr - 0.5) * 8 + (n - 0.5) * 18;
        tint(o, 98 + z, 112 + z, 62 + z, 0.75);
      } else if (wood) {
        let s = -99;
        for (const b of lakes) { const v = slInside(b, x, d); if (v > s) s = v; }
        s += (n - 0.5) * 8;
        if (s > 0) { const w = Noise.at(x / 5, d / 1.4), z = (w > 0.74 ? 16 : w < 0.26 ? -6 : 0) + (gr - 0.5) * 5, e = 1 - smooth(0, 34, s); set(o, [36 + e * 30 + z, 54 + e * 34 + z, 60 + e * 24 + z]); if (s < 2) tint(o, 150, 156, 130, 0.4); continue; }
        if (s > -9) { const z = (gr - 0.5) * 20 + (n - 0.5) * 20; set(o, s > -5 ? [100 + z, 84 + z, 60 + z] : [88 + z, 98 + z, 50 + z]); continue; }
        const t = Math.abs(x - m.trackX(d));
        if (t < 7 && d > Z.AIR_END + 110) { const z = (gr - 0.5) * 16 + (n - 0.5) * 16; if (t > 1.6 || n > 0.55) { set(o, [104 + z, 88 + z, 62 + z]); continue; } }
        const f = m.forest(x, d), z = (gr - 0.5) * 12 + (n - 0.5) * 22;
        if (f > 0.4) tint(o, 44 + z, 50 + z, 32 + z, Math.min(0.75, (f - 0.4) * 8)); else tint(o, 98 + z, 106 + z, 60 + z, Math.min(0.75, (0.4 - f) * 6 + 0.25));
      }
    }
  }

  // yards, gardens, concrete, and the trampled ground round each gun
  const patches = m.patches.concat(m.worn.map(w => ({ mat: 'earth', x0: w.x - w.r, x1: w.x + w.r, d0: w.d - w.r, d1: w.d + w.r, c: w.r, n: 14 })));
  for (const p of patches) {
    const M = p.n;
    if (p.d1 + M < d0 || p.d0 - M > d1) continue;
    const j0 = Math.max(0, Math.floor((d1 - p.d1 - M) * PX)), j1 = Math.min(ch - 1, Math.ceil((d1 - p.d0 + M) * PX));
    const mx = (p.x0 + p.x1) / 2, md = (p.d0 + p.d1) / 2, hx = (p.x1 - p.x0) / 2 - p.c, hd = (p.d1 - p.d0) / 2 - p.c;
    for (let j = j0; j <= j1; j++) {
      const d = d1 - (j + 0.5) * U, rx = p.uv ? m.roadX(d) : 0, gj = Math.floor(d * PX);
      const xa = p.uv ? (p.uv > 0 ? rx + p.x0 : rx - p.x1) : p.x0, xb = xa + p.x1 - p.x0;
      for (let i = Math.max(0, Math.floor((xa - M + CHUNK_PAD) * PX)), e = Math.min(cw - 1, Math.ceil((xb + M + CHUNK_PAD) * PX)); i <= e; i++) {
        const x = X[i], ex = p.uv ? (x - rx) * p.uv : x, qx = Math.abs(ex - mx) - hx, qd = Math.abs(d - md) - hd;
        const n = Noise.at(x / 1.6 + oy, d / 1.6 + ox);
        const q = Math.min(Math.max(qx, qd), 0) + Math.hypot(Math.max(qx, 0), Math.max(qd, 0)) - p.c + (n - 0.5) * 2 * M;
        if (q > 0) continue;
        set((j * cw + i) * 4, slPatch(p.mat, x, d, q, n, Noise.grain(i + 71, gj + 13), p, ex, d));
      }
    }
  }
  yield;
  slRoads(c, X);
  yield;
}

// Roads, lanes, drives, taxiways and the railway. Distances to every road of
// a kind are joined with a soft minimum, which rounds the corners where they meet.
const SL_PAVED = { road: 1, taxi: 2, runway: 3 };
function slRoads(c, X) {
  const { m, d0, d1, buf, cw, ch, near } = c, U = 1 / PX, N = cw * ch;
  const PV = new Float32Array(N).fill(99), DR = new Float32Array(N).fill(99), KD = new Uint8Array(N), AX = new Float32Array(N), DA = new Float32Array(N);
  const main = d1 > m.road0 - 20 && d0 < m.road1 + 20;
  if (main) for (let j = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U;
    if (d < m.road0 - 4 || d > m.road1) continue;
    const rx = m.roadX(d), f = 1 / Math.hypot(1, m.roadDX(d));
    for (let i = Math.max(0, ((rx - 44 + CHUNK_PAD) * PX) | 0), e = Math.min(cw - 1, ((rx + 44 + CHUNK_PAD) * PX) | 0); i <= e; i++) { const u = (X[i] - rx) * f, o = j * cw + i; PV[o] = Math.abs(u) - 11; KD[o] = 1; AX[o] = u; }
  }
  for (const l of m.lanes) for (let i = 0; i < cw; i++) {
    const x = X[i]; if ((x - l.x0) * l.dir < 0) continue;
    const ld = l.at(x), f = l.f(x);
    if (ld + 40 < d0 || ld - 40 > d1) continue;
    for (let j = Math.max(0, ((d1 - ld - 36) * PX) | 0), e = Math.min(ch - 1, ((d1 - ld + 36) * PX) | 0); j <= e; j++) { const v = (d1 - (j + 0.5) * U - ld) * f, o = j * cw + i; DR[o] = Math.min(DR[o], Math.abs(v) - 7); DA[o] = v; }
  }
  for (const l of m.links) {
    const pad = l.w / 2 + 26, a = Math.min(l.ad, l.bd) - pad, b = Math.max(l.ad, l.bd) + pad;
    if (b < d0 || a > d1) continue;
    const kind = SL_PAVED[l.kind] || 0, F = kind ? PV : DR, half = l.w / 2, vx = l.bx - l.ax, vd = l.bd - l.ad, len = Math.hypot(vx, vd) || 1, nx = vd / len, nd = -vx / len;
    const i0 = Math.max(0, ((Math.min(l.ax, l.bx) - pad + CHUNK_PAD) * PX) | 0), i1 = Math.min(cw - 1, ((Math.max(l.ax, l.bx) + pad + CHUNK_PAD) * PX) | 0);
    for (let j = Math.max(0, ((d1 - b) * PX) | 0), e = Math.min(ch - 1, ((d1 - a) * PX) | 0); j <= e; j++) for (let i = i0; i <= i1; i++) {
      const d = d1 - (j + 0.5) * U, o = j * cw + i, v = (l.kind === 'runway' ? Math.max(Math.abs(X[i] - l.ax), Math.abs(d - (l.ad + l.bd) / 2) - Math.abs(vd) / 2 - 20 + half) : slSeg(l, X[i], d)) - half;
      if (v < F[o] - 1e-3) { if (kind) KD[o] = kind; if (!kind) DA[o] = (X[i] - l.ax) * nx + (d - l.ad) * nd; else if (kind > 1 || F[o] > 20) AX[o] = (X[i] - l.ax) * nx + (d - l.ad) * nd; }
      F[o] = F[o] > 90 ? v : smin(F[o], v, 20);
    }
  }
  const rail = near(m.railBase, 70), sg = m.siding, br = m.bridge;
  for (let j = 0, o = 0; j < ch; j++) {
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX);
    for (let i = 0; i < cw; i++, o++) {
      const pv = PV[o]; let dr = DR[o];
      const x = X[i];
      if (pv < 90 || dr < 90) {
        if (Math.abs(d - br.d) < br.half && pv < 12) continue;       // the bridge is drawn over
        if (dr < 90 && pv < 90 && KD[o] === 1) dr = smin(dr, pv, 18);
        const gr = Noise.grain(i + 31, gj + 7), n = Noise.at(x / 1.3 + 40, d / 1.3 + 80), q = o * 4, k = (gr - 0.5) * 10;
        let r = -1, g, b;
        if (pv < 0) {
          const u = Math.abs(AX[o]);
          if (KD[o] === 3) { const z = k + (n - 0.5) * 14 + (Noise.grain(d / 40, 3) - 0.5) * 8 + (u % 14 < 2 ? -7 : 0) - (Math.max(0, 1 - Math.min(Math.abs(d - m.air.runway.d0 - 190), Math.abs(d - m.air.runway.d1 + 190)) / 150)) * (u > 4 && u < 17 ? 17 + n * 12 : 0); r = 66 + z; g = 67 + z; b = 61 + z; }
          else if (KD[o] === 2) { const z = k + (n - 0.5) * 16 + (((x + d) % 22 + 22) % 22 < 1 ? -10 : 0) + (pv > -3 ? -8 : 0); r = 84 + z; g = 84 + z; b = 76 + z; }
          else { const z = k + (n - 0.5) * 14 + (u > 3 && u < 7 ? 8 : 0) + (pv > -2.4 ? -9 + n * 22 : 0) + (n > 0.82 ? -13 : 0) + (gr > 0.985 ? -14 : 0); r = 60 + z; g = 61 + z; b = 55 + z; }
        } else if (dr < 0) {
          const u = Math.abs(DA[o]), z = k * 1.5 + (n - 0.5) * 26 + (dr > -2 ? -16 : 0);
          if (u < 1.4 && n > 0.42 && pv > 14) { r = 98 + z; g = 106 + z; b = 62 + z; } else { const y = z + (u > 1.6 && u < 4.6 ? 9 : -4); r = 126 + y; g = 112 + y; b = 82 + y; }
        } else if (pv < 2.5 + n * 5 && KD[o] === 1) { const z = k * 1.6 + (n - 0.5) * 20; r = 116 + z; g = 106 + z; b = 80 + z; }
        else if (pv < 2 && KD[o] > 1) { r = buf[q] * 0.8; g = buf[q + 1] * 0.8; b = buf[q + 2] * 0.8; }
        if (r >= 0) { buf[q] = r; buf[q + 1] = g; buf[q + 2] = b; }
      }
      if (rail) {
        const v = d - m.railD(x), w = (x - sg.a) * sg.s > 0 ? d - m.sidingD(x) : 99, t = Math.abs(v) < Math.abs(w) ? v : w, a = Math.abs(t);
        if (a > 11) continue;
        const gr = Noise.grain(i + 31, gj + 7), q = o * 4, onRoad = pv < 1;
        const st = Math.min(Math.abs(Math.abs(v) - 3.4), Math.abs(Math.abs(w) - 3.4));
        let z = (gr - 0.5) * 26, c3 = null;
        if (st < 1) c3 = [150, 146, 134]; else if (onRoad) c3 = a < 7 ? [104 + z * 0.4, 82 + z * 0.4, 58 + z * 0.4] : null;
        else if (a < 6.4 && ((x % 6) + 6) % 6 < 2.4) c3 = [62, 47, 34];
        else if (a < 8 + gr * 3) c3 = [104 + z, 98 + z, 86 + z];
        if (c3) { buf[q] = c3[0]; buf[q + 1] = c3[1]; buf[q + 2] = c3[2]; }
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Everything drawn over the ground.
// ---------------------------------------------------------------------------
function paintSaltline(g, c) {
  const { m, d0, d1, near } = c;
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  const road = (a, b, off = 0) => { const p = []; for (let d = a; d < b + 6; d += 6) { const e = Math.min(d, b); p.push([m.roadX(e) + off, e]); } return p; };
  const YEL = 'rgba(199,154,46,0.9)', WHT = 'rgba(211,203,180,0.9)';
  g.lineCap = 'butt';

  // road markings, and the stop lines at the level crossing
  if (d1 > m.road0 - 20 && d0 < m.air.d0 + 20) {
    const a = Math.max(m.road0 + 20, Math.floor(d0 / 24) * 24 - 24), b = Math.min(m.air.d0 - 24, d1 + 24);
    if (b > a) line(YEL, 2, road(a, b), [12, 12]);
  }
  if (near(m.railBase, 80)) {
    const x = m.roadX(m.railBase), y = m.railD(x);
    for (const s of [-1, 1]) {
      const e = y + s * 20, rx = m.roadX(e);
      line(WHT, 2.4, s < 0 ? [[rx + 1, e], [rx + 10, e]] : [[rx - 10, e], [rx - 1, e]]);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(rx + s * -17, -e + 2, 6, 3);
      g.fillStyle = '#ebe2c8'; g.fillRect(rx + s * -17 - 1, -e - 4, 3, 6); g.fillStyle = '#8e2b26'; g.fillRect(rx + s * -17 - 1, -e - 4, 3, 2);
    }
  }

  // Holloway bridge: a concrete deck that follows the road, parapets, wing walls
  const br = m.bridge;
  if (near(br.d, br.half + 40)) {
    const P = road(br.d - br.half, br.d + br.half), sh = P.map(([x, d]) => [x + 9, d - 11]);
    line('rgba(6,10,12,0.55)', 30, sh.slice(2, -2));
    line('#717068', 31, P); line('#494b44', 27, P); line('#3b3d37', 22, P);
    for (const s of [-1, 1]) { line('#b9b3a0', 2, P.map(([x, d]) => [x + s * 14.5, d])); line('#494b44', 2, P.map(([x, d]) => [x + s * 14.5, d]), [2, 10]); }
    for (const e of [-1, 1]) for (const s of [-1, 1]) { const d = br.d + e * br.half, x = m.roadX(d); line('#88867b', 4, [[x + s * 14, d - e * 4], [x + s * 24, d + e * 8]]); }
    line(YEL, 2, P, [12, 12]);
    for (const q of [-0.36, 0, 0.36]) { const d = br.d + q * br.half * 2, x = m.roadX(d); line('rgba(14,15,13,0.6)', 1.6, [[x - 13, d], [x + 13, d]]); }
  }

  // the pier: stone, planked, with bollards and tyres
  const dk = m.dock;
  if (d1 > dk.d0 - 40 && d0 < dk.d1 + 40) {
    const x0 = dk.x - dk.w / 2;
    g.fillStyle = 'rgba(8,14,16,0.5)'; g.fillRect(x0 + 6, -dk.d1 + 8, dk.w, dk.d1 - dk.d0);
    g.fillStyle = '#494b44'; g.fillRect(x0, -dk.d1, dk.w, dk.d1 - dk.d0 + 4);
    g.fillStyle = '#88867b'; g.fillRect(x0, -dk.d1, dk.w, dk.d1 - dk.d0);
    g.fillStyle = '#7d6a4e'; g.fillRect(x0 + 5, -dk.d1, dk.w - 10, dk.d1 - dk.d0 - 5);
    const r = makeRng(m.seed ^ 77);
    for (let d = dk.d0 + 6; d < dk.d1; d += 4) { const z = r.range(-0.16, 0.12); g.fillStyle = z > 0 ? `rgba(235,226,200,${z})` : `rgba(0,0,0,${-z})`; g.fillRect(x0 + 5, -d - 2, dk.w - 10, 2); }
    for (let d = dk.d0 + 10; d < dk.d1 - 24; d += 22) for (const x of [x0 + 1, x0 + dk.w - 4]) { g.fillStyle = '#292b27'; g.fillRect(x, -d, 3, 4); g.fillStyle = '#c79a2e'; g.fillRect(x, -d - 2, 3, 2); }
  }

  // depot pads: bunds and pipework round the tanks, a fence with a gate
  for (const p of m.pads) {
    if (!near(p.d, p.h / 2 + 24)) continue;
    const x0 = p.x - p.w / 2, x1 = p.x + p.w / 2, a = p.d - p.h / 2, b = p.d + p.h / 2;
    if (p.farm) {
      const cols = p.w > 165 ? 3 : 2, bx = (cols - 1) * 21 + 21, box = [[p.x - bx, p.d - 42], [p.x + bx, p.d - 42], [p.x + bx, p.d + 42], [p.x - bx, p.d + 42], [p.x - bx, p.d - 42]];
      g.fillStyle = 'rgba(30,26,20,0.35)'; g.fillRect(p.x - bx, -p.d - 42, bx * 2, 84);
      line('rgba(0,0,0,0.4)', 4, box.map(([x, d]) => [x + 2, d - 3])); line('#a09c8d', 3, box);
      const pipe = pts => { line('rgba(0,0,0,0.45)', 3, pts.map(([x, d]) => [x + 2, d - 3])); line('#5c5d55', 3.4, pts); line('#b9b3a0', 1.4, pts.map(([x, d]) => [x - 0.6, d + 0.6])); };
      pipe([[p.x - (cols - 1) * 21, p.d], [p.x + p.side * (p.w / 2 - 12), p.d]]);
      for (let i = 0; i < cols; i++) pipe([[p.x - (cols - 1) * 21 + i * 42, p.d - 16], [p.x - (cols - 1) * 21 + i * 42, p.d + 16]]);
      g.fillStyle = '#383a35'; g.fillRect(p.x + p.side * (p.w / 2 - 14) - 5, -p.d - 5, 10, 10); g.fillStyle = '#8f4434'; g.fillRect(p.x + p.side * (p.w / 2 - 14) - 4, -p.d - 5, 8, 6);
    } else {
      line(YEL, 2, [[x0 + 8, p.d + 4], [x1 - 8, p.d + 4]], [6, 6]);
      line('rgba(14,15,13,0.4)', 3, [[p.x - 18, p.d + 2], [p.x - 18, p.d - 18]]); line('rgba(14,15,13,0.4)', 3, [[p.x - 8, p.d + 2], [p.x - 8, p.d - 20]]);
    }
    // fence: posts and wire, open where the drive comes in
    const fx = p.side > 0 ? x1 + 9 : x0 - 9, ox = p.side > 0 ? x0 - 9 : x1 + 9, gd = p.d + p.dv;
    const runs = [[[fx, gd + 13], [fx, b + 9], [ox, b + 9], [ox, a - 9], [fx, a - 9], [fx, gd - 13]]];
    for (const run of runs) { line('rgba(10,12,10,0.4)', 2, run.map(([x, d]) => [x + 3, d - 3])); line('rgba(136,134,123,0.75)', 1.4, run); line('#b9b3a0', 2.4, run, [2, 12]); }
  }

  // airfield markings
  const A = m.air;
  let txt = null;
  if (d1 > A.d0 - 20 && d0 < A.d1 + 20) {
    const tw = A.taxi, rw = A.runway, ap = A.apron;
    line(YEL, 2, [[tw.x, tw.d0 + 4], [tw.x, tw.d1 - 4]]);
    for (const ld of A.links) line(YEL, 2, [[tw.x, ld], [rw.x - rw.w / 2 - 8, ld]]);
    // hold lines before the runway
    for (const ld of A.links) for (const x of [rw.x - rw.w / 2 - 9, rw.x - rw.w / 2 - 13]) line(YEL, 1.6, [[x, ld - 10], [x, ld + 10]], x % 2 ? [3, 3] : undefined);
    // a lead-in line and stop mark for each parked jet
    for (let d = ap.d0 + 40; d < ap.d1 - 20; d += 105) {
      g.strokeStyle = YEL; g.lineWidth = 2; g.beginPath(); g.moveTo(tw.x, -(d - 26)); g.quadraticCurveTo(tw.x, -d, tw.x - 24, -d); g.lineTo(ap.x1 - 76, -d); g.stroke();
      line(YEL, 2, [[ap.x1 - 76, d - 8], [ap.x1 - 76, d + 8]]);
      if (d + 52 < ap.d1 - 10) line('rgba(211,203,180,0.55)', 2, [[ap.x1 - 78, d + 52], [ap.x1 - 12, d + 52]], [8, 6]);
    }
    // runway
    const rx = rw.x, hw = rw.w / 2;
    for (const s of [-1, 1]) line(WHT, 2, [[rx + s * (hw - 4), rw.d0 + 4], [rx + s * (hw - 4), rw.d1 - 4]]);
    line(WHT, 2.4, [[rx, rw.d0 + 90], [rx, rw.d1 - 90]], [22, 16]);
    g.fillStyle = WHT;
    for (const [e, s] of [[rw.d0, 1], [rw.d1, -1]]) {
      for (let i = 0; i < 8; i++) { const x = rx - hw + 7 + i * 5.7 + (i >= 4 ? 3.6 : 0); g.fillRect(x, -(e + s * 22) - 12, 2.8, 24); }
      for (const q of [-1, 1]) { g.fillRect(rx + q * 13 - 3, -(e + s * 190) - 17, 6, 34); for (const z of [130, 250]) for (const w of [9, 14]) g.fillRect(rx + q * w - 1.2, -(e + s * z) - 9, 2.4, 18); }
    }
    txt = [['36', rx, rw.d0 + 56], ['18', rx, rw.d1 - 42]];
    // edge lights, and the signal square by the taxiway
    for (let d = rw.d0; d <= rw.d1; d += 62) for (const s of [-1, 1]) { g.fillStyle = '#efb055'; g.fillRect(rx + s * (hw + 3) - 1, -d - 1, 2, 2); }
    g.strokeStyle = WHT; g.lineWidth = 2.4; g.strokeRect(312, -(A.d0 + 400) - 14, 28, 28); g.fillStyle = '#c75b26'; g.fillRect(320, -(A.d0 + 400) - 4, 12, 4);
    // perimeter wire
    const run = [[SL_GATE_X + 15, A.d0], [A.x1, A.d0], [A.x1, A.d1], [A.x0, A.d1], [A.x0, A.d0], [SL_GATE_X - 15, A.d0]];
    line('rgba(10,12,10,0.4)', 2, run.map(([x, d]) => [x + 3, d - 3])); line('rgba(136,134,123,0.75)', 1.4, run); line('#b9b3a0', 2.4, run, [2, 14]);
    // the gate: barrier and guard hut
    g.fillStyle = '#494b44'; g.fillRect(SL_GATE_X + 14, -A.d0 - 14, 12, 14); g.fillStyle = '#88867b'; g.fillRect(SL_GATE_X + 14, -A.d0 - 16, 12, 11);
    line('#ebe2c8', 2.4, [[SL_GATE_X - 13, A.d0 + 3], [SL_GATE_X + 13, A.d0 + 3]]); line('#8e2b26', 2.4, [[SL_GATE_X - 13, A.d0 + 3], [SL_GATE_X + 13, A.d0 + 3]], [4, 4]);
  }

  // models go on after dithering, so they stay crisp
  return (g2, cd1, s) => {
    if (txt) for (const [t, x, d] of txt) if (near(d, 14)) Font.draw(g2, t, (x + CHUNK_PAD) * s, (cd1 - d) * s - 7, PC.bone, { align: 'center', scale: 2, shadow: false });
    if (near((dk.d0 + dk.d1) / 2, 160)) Kit.paint(g2, m.pierProps.slice().sort((a, b) => a.d - b.d), d0, d1);
    Kit.paint(g2, m.props, d0, d1);
    // power lines sag from mast to mast
    if (m.pylons.length && d1 > m.pylons[0].d - 60 && d0 < Z.AIR + 60) {
      g2.setTransform(s, 0, 0, s, CHUNK_PAD * s, s * cd1);
      for (let i = 0; i < m.pylons.length - 1; i++) {
        const a = m.pylons[i], b = m.pylons[i + 1];
        if (b.d < d0 - 40 || a.d > d1 + 40) continue;
        for (const q of [-15, 0, 15]) {
          g2.strokeStyle = 'rgba(14,15,13,0.42)'; g2.lineWidth = 1; g2.beginPath(); g2.moveTo(a.x + q, -a.d - 19); g2.quadraticCurveTo((a.x + b.x) / 2 + q, -(a.d + b.d) / 2 - 1, b.x + q, -b.d - 19); g2.stroke();
        }
      }
      for (const p of m.pylons) if (near(p.d, 70)) slPylon(g2, p.x, -p.d);
    }
  };
}

// a lattice mast: four legs drawn in to a waist, arms for the wires, and its shadow
function slPylon(g, x, y) {
  const seg = (col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(x + p[i], y + p[i + 1]); g.lineTo(x + p[i + 2], y + p[i + 3]); } g.stroke(); };
  const SH = 'rgba(10,14,12,0.45)', ST = '#88867b', LT = '#b9b3a0', DK = '#383a35';
  seg(SH, 2, -5, 5, 33, 40, 7, 5, 33, 40, 26, 24, 14, 38, 33, 32, 24, 42);
  g.fillStyle = '#717068'; for (const [a, b] of [[-7, -5], [5, -5], [-7, 5], [5, 5]]) g.fillRect(x + a - 1, y + b - 1, 4, 4);
  seg(DK, 2, 7, 6, 2, -14, 7, -4, 2, -14); seg(ST, 2, -7, 6, -2, -14, -7, -4, -2, -14, 0, -10, 0, -30);
  seg(DK, 1, -6, 2, 5, -4, 6, 2, -5, -4, -4, -6, 3, -11);
  seg(DK, 2, -17, -18, 17, -18, -11, -26, 11, -26); seg(LT, 2, -17, -20, 17, -20, -11, -28, 11, -28);
}
