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
  const A = m.air = airfieldPlan(Z.AIR, Z.AIR_END);

  m.road0 = m.shoreD(m.roadX(Z.COAST)) + 4;
  m.road1 = A.apron.d0 + 4;
  m.roadPts = [];
  for (let d = m.road0; d <= m.road1; d += 20) m.roadPts.push([m.roadX(d), d]);

  const T = landTools(m), { solid, prop, patch, link, isFree } = T;

  // harbour pier at the start of the road
  m.dock = { x: m.roadX(m.road0), d0: m.road0 - 140, d1: m.road0 + 16, w: 36 };

  // bridge where the road crosses the river
  let bd = Z.RIVER;
  for (let i = 0; i < 8; i++) bd = m.riverD(m.roadX(bd));
  m.bridge = { x: m.roadX(bd), d: bd, a: m.roadA(bd), half: 50 };

  // lanes from the villages off to the edge of the map
  m.lanes = [Z.COAST + 960, Z.RIVER + 910].map(d0 => landLane(m.roadX, d0, m.roadX(d0) > 300 ? -1 : 1));
  const onLane = T.onLane;
  m.roadGap = (x, d) => Math.abs(d - m.bridge.d) < m.bridge.half;

  // ---- islands in the channel, kept to the flanks ----
  m.islands = [];
  for (let d = 520 + R.range(0, 120); d < Z.COAST - 450; d += R.range(520, 720)) {
    const r = R.range(38, 62), x = R.chance(0.5) ? R.range(40, 115) : R.range(485, 560);
    m.islands.push(landBlob(R, x, d, r));
  }
  m.islands.forEach((isl, i) => {
    if (i % 3 === 1) prop('crag', R.int(0, 5), 0, isl.x, isl.d, 26);
    else { prop('rock', R.int(0, 8), 0, isl.x + isl.r * 0.5, isl.d - isl.r * 0.35); if (i % 3 === 2) prop('beacon', 0, 0, isl.x - 4, isl.d + 6, 10); }
    for (let j = 0; j < 16; j++) {
      const a = R() * TAU, q = Math.sqrt(R()) * isl.r * 0.52, x = isl.x + Math.cos(a) * q, d = isl.d + Math.sin(a) * q * 0.8, r = R.range(5, 10);
      if (isFree(x, d, r * 0.5)) landTree(m, R, x, d, r, 0.25);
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
          do type = R.pick(CROPS); while (type === prev);
          const q2 = R();
          if (c > 0 && q2 < 0.2) type = 'wood'; else if (q2 > 0.9) type = 'orchard';
          // the shore guns need open ground behind the beach
          if (v < Z.COAST + 170 && !OPEN_GROUND[type]) type = ['rough', 'pasture', 'plough', 'stubble', 'pasture'].filter(q => q !== prev)[(q2 * 40 | 0) % 4];
          ps.push({ s, c, u0, u1, v0: v, v1, type, along: R.chance(0.5), seed: R.int(0, 999), edgeV: R() < 0.24 ? 'track' : R() < 0.8 ? 'hedge' : '', edgeU: R() < 0.2 ? 'track' : R() < 0.8 ? 'hedge' : '' });
          v = v1;
        }
      }
      m.cols[s].push({ u0, u1, ps });
      u0 = u1;
    }
  }
  const grids = m.grids = [-1, 1].map(s => ({ x: m.roadX, s, d0: Z.COAST, d1: Z.IND + 40, u0: 19, cols: m.cols[s] }));
  m.parcelAt = (x, d) => { if (d < FARM0) return null; const q = parcelIn(grids, x, d); return q && q[0]; };

  // ---- villages: houses along the road, gardens behind ----
  SL_VILLAGES.forEach(([v0, v1], town) => {
    const lane = m.lanes[town];
    landVillage(m, R, T, { x: m.roadX, a: m.roadA, v0, v1, big: town ? 0.34 : 0, church: { s: -lane.dir, v: lane.d0 + (town ? -70 : 60), k: town } });
  });

  // ---- farmsteads, on parcels beside the road ----
  let lastFarm = -1e9;
  for (const v of m.cols[-1][0].ps.concat(m.cols[1][0].ps).filter(p => p.type !== 'village').sort((a, b) => a.v0 - b.v0)) {
    const vc = (v.v0 + v.v1) / 2, cx = m.roadX(vc) + v.s * 80;
    if (v.v1 - v.v0 < 118 || vc - lastFarm < 420 || Math.abs(vc - m.riverD(cx)) < 150 || vc < Z.COAST + 330 || vc > Z.IND - 120) continue;
    if (v.s > 0 ? cx > W - 50 : cx < 50) continue;
    lastFarm = vc;
    landFarm(m, R, T, grids[v.s < 0 ? 0 : 1], v, m.roadA);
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
  airfieldSurfaces(A, T);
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
  for (let d = Z.AIR_END + 900; d < Z.GEN_END; d += R.range(1300, 2100)) m.lakes.push(landBlob(R, R.range(80, 520), d, R.range(60, 120), 0.75));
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
    !isFree(x, d, r * 0.8) || inPad(x, d, r) || inAir(x, d, r) || inLake(x, d, r) || m.links.some(l => l.kind !== 'runway' && segDist(l, x, d) < l.w / 2 + r);
  // good ground near (x, d) for a dug-in gun: open field or grass, off the
  // crops' hedges, out of the woods and gardens. Null if there isn't any.
  m.openSpot = (x, d, r, clear = () => true) => {
    for (let t = 0; t < 240; t++) {
      const a = t * 2.4, q = Math.sqrt(t) * 15, px = clamp(x + Math.cos(a) * q, 34, W - 34), pd = d + Math.sin(a) * q;
      if (m.onRoad(px, pd, r + 10) || m.onWater(px, pd) || Math.abs(pd - m.riverD(px)) < 48 + r || m.reserved(px, pd, r + 4) || inPad(px, pd, r) && d > Z.IND || !clear(px, pd, r)) continue;
      const p = m.parcelAt(px, pd);
      if (p && (!OPEN_GROUND[p.type] || pd - p.v0 < r + 6 || p.v1 - pd < r + 6 || Math.abs(px - m.roadX(pd)) - p.u0 < r || p.u1 - Math.abs(px - m.roadX(pd)) < r + 6)) continue;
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
  dressParcels(m, R, grids, blocked);
  // willows along the river, scrub on the flats
  for (let x = -10; x < W + 10; x += 9) for (const s of [-1, 1]) {
    if (Noise.at(x / 3 + s * 60 + m.ox, 40) < 0.5) continue;
    const d = m.riverD(x) + s * R.range(52, 66), r = R.range(6, 11);
    if (!m.onRoad(x, d, r + 6) && isFree(x, d, r)) landTree(m, R, x, d, r, 0);
  }
  for (let d = Z.IND + 48; d < Z.AIR - 20; d += 16) for (let x = 8; x < W; x += 16) {
    const X = x + R.range(-7, 7), D = d + R.range(-7, 7);
    if (Noise.at(X / 4 + m.oy, D / 4 + m.ox) > 0.66 && R.chance(0.6)) { const r = R.range(5, 10); if (!blocked(X, D, r + 2)) (R.chance(0.45) ? landHedge(m, R, X, D) : landTree(m, R, X, D, r, 0.2)); }
  }
  // the north woods: thick where the noise is high, thinning into clearings
  m.forest = (x, d) => Noise.at(x / 5.5 + m.ox, d / 5.5 + m.oy) * 0.72 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.28 + 0.12 * smooth(Z.AIR_END + 900, Z.AIR_END, d) * -1;
  for (let d = Z.AIR_END + 20; d < Z.GEN_END; d += 15) for (let x = -14; x < W + 14; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), f = m.forest(X, D);
    if (f < 0.37 || Math.abs(X - m.trackX(D)) < 13 && D > Z.AIR_END + 120) continue;
    const r = R.range(7.5, 13) * (f < 0.45 ? 0.75 : 1);
    if (inAir(X, D, r) || inLake(X, D, r) || !isFree(X, D, r * 0.6)) continue;
    landTree(m, R, X, D, r, Noise.at(X / 7 + 80, D / 7) * 1.5 - 0.25);
  }

  m.props.sort((a, b) => a.d - b.d);
  return m;
}

// ---------------------------------------------------------------------------
// The ground, pixel by pixel.
// ---------------------------------------------------------------------------
function* shadeSaltline(c) {
  const { m, d0, d1, cw, ch, near } = c, U = 1 / PX, P = landPainter(c), { X, set, tint, water, sand } = P;
  const SH = new Float32Array(cw), SF = new Float32Array(cw), RV = new Float32Array(cw), RF = new Float32Array(cw);
  for (let i = 0; i < cw; i++) { const x = X[i]; SH[i] = m.shoreD(x); SF[i] = P.lean(m.shoreD, x); RV[i] = m.riverD(x); RF[i] = P.lean(m.riverD, x); }
  const sea = d0 < Z.COAST + 260, river = near(Z.RIVER, 220);
  const isls = m.islands.filter(b => near(b.d, b.r * 1.3 + 150)), lakes = m.lakes.filter(b => near(b.d, b.r * 1.3 + 40));
  const A = m.air, ox = m.ox, oy = m.oy;

  for (let j = 0; j < ch; j++) {
    if (j && j % 67 === 0) yield;
    const d = d1 - (j + 0.5) * U, rx = m.roadX(d), gj = Math.floor(d * PX);
    const rowP = d >= Z.COAST && d < Z.IND + 40 ? P.rows(m.grids, d) : null;
    const inA = d > A.d0 && d < A.d1, flats = d > Z.IND - 40 && d < Z.AIR - 100 ? smooth(Z.IND - 40, Z.IND + 260, d) * smooth(Z.AIR - 100, Z.AIR - 420, d) : 0, wood = d > Z.AIR_END;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + oy, d / 1.6 + ox);
      if (sea) {
        let s = d - SH[i]; s *= SF[i] + (1 - SF[i]) * smooth(20, 170, -s);
        for (const b of isls) { const v = blobInside(b, x, d); if (v > s) s = v; }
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
        if (P.river(o, Math.abs(d - RV[i]) * RF[i] + (n - 0.5) * 5 - 31, x, d - RV[i], x, d, n, gr)) continue;
      }
      if (rowP) { P.fields(o, rowP, x, d, n, gr); continue; }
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
        for (const b of lakes) { const v = blobInside(b, x, d); if (v > s) s = v; }
        s += (n - 0.5) * 8;
        if (P.lake(o, s, x, d, n, gr)) continue;
        const t = Math.abs(x - m.trackX(d));
        if (t < 7 && d > Z.AIR_END + 110) { const z = (gr - 0.5) * 16 + (n - 0.5) * 16; if (t > 1.6 || n > 0.55) { set(o, [104 + z, 88 + z, 62 + z]); continue; } }
        P.woodFloor(o, m.forest(x, d), n, gr);
      }
    }
  }

  landPatches(c, P);
  yield;
  landRoads(c, X);
  yield;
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

  const txt = paintAirfield(g, c, SL_GATE_X);      // runway numbers, lettered on after dithering

  // models go on after dithering, so they stay crisp
  return function* (g2, cd1, s) {
    letterRunway(g2, c, txt, cd1, s);
    if (near((dk.d0 + dk.d1) / 2, 160)) yield* Kit.paint(g2, m.pierProps.slice().sort((a, b) => a.d - b.d), d0, d1);
    yield* Kit.paint(g2, m.props, d0, d1);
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
      for (const p of m.pylons) if (near(p.d, 70)) drawPylon(g2, p.x, -p.d);
    }
  };
}

