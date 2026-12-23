'use strict';
// ---------------------------------------------------------------------------
// Operation Holloway (Act I, mission 2): hold the Holloway river line.
// The river runs north up the middle of the screen. The Directorate holds the
// west bank; Captain Holm's reservists hold the east bank and are what you
// protect. Their gunners call telegraphed strikes on the reservists:
// howitzers range a target, bombers run in, assault boats try to cross, and
// Lancers fire marked missiles. The boss is the river monitor Bulwark.
// ---------------------------------------------------------------------------

const HZ = {
  OLD: 1900,                    // the blown Holloway road bridge and the village
  GUNS: 4000, GUNS1: 5600,      // howitzer batteries on the west bank
  BRIDGE: [7400, 8200, 9000],   // pontoon crossings
  BOSS: 10450,
  GEN_END: 16000,
};

const HOLLOWAY_STOPS = [
  [-1e9, [78, 86, 52]],
  [HZ.GUNS - 500, [82, 86, 54]],
  [HZ.GUNS1 + 300, [90, 88, 58]],
  [HZ.BRIDGE[0] - 400, [82, 86, 54]],
  [1e9, [74, 82, 50]],
];

// ---- shared countryside helpers (Greywater uses them too) -----------------
// Fields: rotated rectangles with furrows; `ok(x, d, r)` says where they fit.
function makeFields(R, d0, d1, ok, density = 1) {
  const out = [];
  for (let d = d0; d < d1; d += R.range(55, 120) / density) {
    for (let t = 0; t < 2; t++) {
      const w = R.range(60, 130), h = R.range(50, 110), x = R.range(-20, W + 20), rad = Math.hypot(w, h) / 2;
      if (!ok(x, d, rad * 0.8)) continue;
      out.push({ x, d, w, h, rad, a: R.range(-0.25, 0.25), col: R.pick(FIELD_COLS), dir: R.chance(0.5) });
      break;
    }
  }
  return out;
}
function paintFields(g, fields, near) {
  for (const f of fields) {
    if (!near(f.d, f.rad)) continue;
    g.save(); g.translate(f.x, -f.d); g.rotate(f.a);
    g.fillStyle = f.col[0]; g.fillRect(-f.w / 2, -f.h / 2, f.w, f.h);
    g.beginPath(); g.rect(-f.w / 2, -f.h / 2, f.w, f.h); g.save(); g.clip();
    g.strokeStyle = f.col[1]; g.lineWidth = 2.4;
    g.beginPath();
    if (f.dir) for (let x = -f.w / 2 + 2; x < f.w / 2; x += 6) { g.moveTo(x, -f.h / 2); g.lineTo(x, f.h / 2); }
    else for (let y = -f.h / 2 + 2; y < f.h / 2; y += 6) { g.moveTo(-f.w / 2, y); g.lineTo(f.w / 2, y); }
    g.stroke(); g.restore();
    g.strokeStyle = 'rgba(29,38,22,0.75)'; g.lineWidth = 3; g.strokeRect(-f.w / 2, -f.h / 2, f.w, f.h);
    g.restore();
  }
}
// shell holes: a dark bowl and a pale thrown-up rim
function paintCraters(g, craters, d0, d1) {
  for (const c of craters) {
    if (c.d + c.r < d0 - 4 || c.d - c.r > d1 + 4) continue;
    g.fillStyle = 'rgba(151,118,80,0.55)'; g.beginPath(); g.arc(c.x - 1, -c.d - 1, c.r + 2.5, 0, TAU); g.fill();
    g.fillStyle = '#3b2d21'; g.beginPath(); g.arc(c.x, -c.d, c.r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(14,15,13,0.5)'; g.beginPath(); g.arc(c.x + c.r * 0.2, -c.d + c.r * 0.2, c.r * 0.6, 0, TAU); g.fill();
  }
}
// a polyline running north, sampled only near the chunk being painted
function northLine(fx, a, b, d0, d1, step = 10) {
  const p = new Path2D(), lo = Math.max(a, d0 - 60), hi = Math.min(b, d1 + 60);
  if (lo > hi) return null;
  for (let d = lo, first = true; d <= hi + 0.01; d += step, first = false) {
    const x = fx(Math.min(d, hi));
    if (first) p.moveTo(x, -d); else p.lineTo(x, -d);
  }
  return p;
}
function paintHouses(g, houses, near) {
  for (const h of houses) {
    if (!near(h.d, 40)) continue;
    g.save(); g.translate(h.x, -h.d); g.rotate(h.a);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-h.w / 2 + 4, -h.h / 2 + 5, h.w, h.h);
    if (h.ruin) {
      g.fillStyle = '#4a4c46'; g.fillRect(-h.w / 2, -h.h / 2, h.w, h.h);
      g.fillStyle = '#2a2018'; g.fillRect(-h.w / 2 + 3, -h.h / 2 + 3, h.w - 6, h.h - 6);
      g.fillStyle = h.roof[1]; g.fillRect(-h.w / 2, -h.h / 2, h.w * 0.4, h.h);
      g.fillStyle = '#717068';
      for (let i = 0; i < 5; i++) g.fillRect(-h.w / 2 + ((i * 37) % h.w), -h.h / 2 + ((i * 23) % h.h), 4, 3);
    } else {
      g.fillStyle = h.roof[0]; g.fillRect(-h.w / 2, -h.h / 2, h.w / 2, h.h);
      g.fillStyle = h.roof[1]; g.fillRect(0, -h.h / 2, h.w / 2, h.h);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-1, -h.h / 2, 2, h.h);
    }
    g.restore();
  }
}

// ---------------------------------------------------------------------------
// The map. The river comes first and everything hangs off it: the paved road
// on the west bank, the reservists' trench along the east bank with a dirt
// supply road behind it, and hedged fields beside both roads (land.js).
// ---------------------------------------------------------------------------
function generateHolloway(seed) {
  const R = makeRng(seed ^ 0x51ab2f17);
  const m = { seed, stops: HOLLOWAY_STOPS, paint: paintHolloway, shadeGround: shadeHolloway };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;

  m.riverX = d => 300 + 62 * Math.sin(d * 0.00085 + p0) + 18 * Math.sin(d * 0.0029 + p1);
  m.riverW = d => 52 + 7 * Math.sin(d * 0.0021 + p2);
  m.riverL = d => m.riverX(d) - m.riverW(d);
  m.riverR = d => m.riverX(d) + m.riverW(d);
  m.onWater = (x, d) => Math.abs(x - m.riverX(d)) < m.riverW(d);
  // the west bank road their armor comes up, and our supply road on the east
  m.roadX = d => Math.max(42, m.riverL(d) - 108 - 16 * Math.sin(d * 0.0013 + p3));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = HZ.GEN_END;
  m.eastX = d => Math.min(570, m.riverR(d) + 178 + 12 * Math.sin(d * 0.0011 + p1));
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 16 + r || Math.abs(x - m.eastX(d)) < 13 + r;
  m.roads = [{ x: m.roadX, d0: m.road0, d1: m.road1, half: 11 }, { x: m.eastX, d0: m.road0, d1: m.road1, half: 8, kind: 'dirt' }];
  const lean = f => d => Math.atan2(f(d + 1) - f(d - 1), 2), roadA = lean(m.roadX), eastA = lean(m.eastX);

  // the reservists' forward trench, just back from the east bank. It zigzags
  // from bay to bay; saps lead back from it to the supply road.
  m.trenchX = d => m.riverR(d) + 34;
  m.bays = [];                                   // strongpoints, added when they're placed
  m.trenchAt = d => {
    let k = 1; for (const b of m.bays) k = Math.min(k, smooth(26, 44, Math.abs(d - b)));
    return m.trenchX(d) + 5 * k * clamp((Math.abs(((d / 19) % 2 + 2) % 2 - 1) * 2 - 1) * 2.4, -1, 1);
  };
  m.saps = [];
  for (let d = 260; d < HZ.GEN_END; d += R.range(420, 620)) if (Math.abs(d - HZ.OLD) > 330 && HZ.BRIDGE.every(b => Math.abs(d - b) > 90)) m.saps.push({ d, k: R.range(0.8, 1.2) });
  m.sapD = (q, x) => q.d + 9 * clamp((Math.abs(((x / 26) % 2 + 2) % 2 - 1) * 2 - 1) * 2, -1, 1);

  const T = landTools(m), { prop, patch, link, isFree } = T;

  // ---- the old Holloway bridge and the street that led to it ----
  const od = HZ.OLD, ox0 = m.riverX(od), hw = m.riverW(od), half = Math.round(hw * 0.68);
  m.old = { x: ox0, d: od, hw, half };
  prop('bridgehalf', half, Math.PI / 2, ox0 - hw - 7 + half / 2, od); prop('bridgehalf', half, -Math.PI / 2, ox0 + hw + 7 - half / 2, od);
  for (const [dx, dd, v] of [[-9, 5, 0], [8, -7, 1], [2, 13, 2], [-3, -14, 3]]) prop('rubble', v, dx * 0.2, ox0 + dx, od + dd);
  link('road', 20, -70, od, ox0 - hw - 4, od); link('road', 20, ox0 + hw + 4, od, W + 70, od);
  m.roadGap = (x, d) => Math.abs(x - ox0) < hw + 4 && Math.abs(d - od) < 40;
  const onStreet = (x, d, r) => Math.abs(d - od) < 12 + r && Math.abs(x - ox0) > hw;

  // ---- fields: out from each road to the river, and off the map ----
  const V0 = od - 250, V1 = od + 250, open = ['pasture', 'rough', 'hay', 'pasture', 'stubble', 'plough', 'rough'];
  const tame = (v, c, prev, type) => (OPEN_GROUND[type] ? 0 : open[Math.abs(v * 7 | 0) % 7]);   // guns go here
  m.grids = [
    parcelGrid(R, { x: m.roadX, s: -1, d0: -60, d1: HZ.GEN_END, u0: 17, n: 2, gaps: [[V0, V1]], type: (v, c, prev, type) => (c === 0 && v > HZ.GUNS - 200 && v < HZ.GUNS1 + 150 ? tame(v, c, prev, type) : 0) }),
    parcelGrid(R, { x: m.roadX, s: 1, d0: -60, d1: HZ.GEN_END, u0: 17, n: 1, gaps: [[V0, V1]], max: d => m.riverX(d) - m.roadX(d), type: tame }),
    parcelGrid(R, { x: m.eastX, s: -1, d0: -60, d1: HZ.GEN_END, u0: 14, n: 1, gaps: [[V0, V1]], max: d => m.eastX(d) - m.riverX(d), type: tame }),
    parcelGrid(R, { x: m.eastX, s: 1, d0: -60, d1: HZ.GEN_END, u0: 14, n: 2, gaps: [[V0, V1]] }),
  ];
  const bank = (x, d) => Math.abs(x - m.riverX(d)) - m.riverW(d);       // how far from the water
  const onSap = (x, d, r) => x > m.trenchX(d) && x < m.eastX(d) && m.saps.some(q => Math.abs(d - m.sapD(q, x)) < 9 + r);
  const inTrench = (x, d, r) => Math.abs(x - m.trenchX(d)) < 15 + r || onSap(x, d, r);
  const atBridge = (x, d, r) => HZ.BRIDGE.some(b => Math.abs(d - b) < 26 + r && Math.abs(x - m.riverX(d)) < 128);

  // ---- Holloway village, half of it in ruins ----
  const fits = (x, d, r) => x > 12 && x < W - 12 && bank(x, d) > 22 + r && !inTrench(x, d, r + 2) && !onStreet(x, d, r + 2) && !m.onRoad(x, d, r - 8);
  landVillage(m, R, T, { x: m.eastX, a: eastA, v0: V0, v1: V1, ruin: 0.45, fits, church: { s: -1, v: od + 74, k: 0, ruin: true } });
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: V0, v1: V1, ruin: 0.5, fits });
  for (const s of [-1, 1]) for (let x = 24; x < W - 20; x += R.range(44, 58)) {        // and along the street
    const d = od + s * 34;
    if (!fits(x, d, 17) || !isFree(x, d, 19) || Math.abs(x - m.roadX(d)) < 38 || Math.abs(x - m.eastX(d)) < 38) continue;
    const gone = R.chance(0.6);
    prop(gone ? 'ruin' : 'house', R.int(0, 11), Math.PI / 2, x, d, 19);
    patch(gone ? 'ash' : 'yard', x - 21, x + 21, Math.min(d, od + s * 12), Math.max(d, od + s * 52), { c: 8, n: 12 });
  }
  prop('mill', 0, Math.PI, m.riverL(od - 190) - 21, od - 190, 26);   // the watermill, wheel in the stream
  prop('barge', 1, 0.08, m.riverL(od + 170) + 12, od + 170); prop('barge', 0, -0.5, m.riverR(od + 330) - 16, od + 330);

  // ---- farms and windmills, camps for the reservists ----
  const spot = (G, u, v) => [G.x(v) + G.s * u, v];
  const roomy = (G, p) => { const vc = (p.v0 + p.v1) / 2, [x] = spot(G, 132, vc); return p.type !== 'village' && p.v1 - p.v0 > 122 && x > -30 && x < W + 30 && Math.abs(vc - od) > 330; };
  let last = -1e9;
  for (const p of m.grids[0].cols[0].ps) { const vc = (p.v0 + p.v1) / 2; if (vc - last < 900 || vc > HZ.GUNS - 150 && vc < HZ.GUNS1 + 250 || !roomy(m.grids[0], p)) continue; last = vc; landFarm(m, R, T, m.grids[0], p, roadA); }
  last = 0;
  for (const p of m.grids[3].cols[0].ps) {
    const vc = (p.v0 + p.v1) / 2, G = m.grids[3], [x] = spot(G, 60, vc);
    if (p.type === 'village' || p.v1 - p.v0 < 110 || vc - last < 480 || x > W - 24) continue;
    last = vc;
    if (roomy(G, p) && R.chance(0.6)) { landFarm(m, R, T, G, p, eastA); continue; }
    // a camp: rows of tents, lorries and stores in a trodden field
    p.type = 'camp';
    patch('yard', 26, 118, vc - 52, vc + 52, { uv: 1, road: m.eastX, c: 18, n: 18 });
    link('dirt', 9, m.eastX(vc), vc, ...spot(G, 90, vc));
    for (const [u, dv, k, v, a] of [[42, 28, 'tent', 0, 0], [62, 29, 'tent', 0, 0.05], [82, 27, 'tent', 0, 0], [102, 28, 'tent', 1, 0], [48, -32, 'tent', 3, Math.PI / 2], [92, -30, 'tent', 1, 0], [112, -28, 'tent', 1, 0]]) prop(k, v, a, ...spot(G, u, vc + dv), 11);
    prop('lorry', 1, eastA(vc) + 0.06, ...spot(G, 32, vc + 6), 10); prop('crates', R.int(0, 6), 0, ...spot(G, 74, vc - 34), 9);
  }
  for (const [s, v] of [[-1, 3050], [1, 6850], [-1, 9700]]) {
    const G = m.grids[s < 0 ? 0 : 3], [x, d] = spot(G, s < 0 ? 58 : 46, v);
    if (x < 22 || x > W - 22 || !isFree(x, d, 30)) continue;
    prop('windmill', s < 0 ? 0 : 1, 0, x, d, 26); patch('lawn', x - 34, x + 34, d - 30, d + 30, { c: 20, n: 10 }); link('dirt', 8, x, d - 12, G.x(d - 12), d - 12);
  }

  // ---- the river line: burnt-out armor, moored boats ----
  for (let d = 700, i = 0; d < HZ.GEN_END; d += R.range(420, 800), i++) {
    const x = m.riverL(d) - R.range(26, 60);
    if (isFree(x, d, 20) && !m.onRoad(x, d, 16) && Math.abs(d - od) > 80 && !atBridge(x, d, 20)) prop('wreck', i, R() * TAU, x, d, 18);
  }
  for (let d = 1100; d < HZ.GEN_END; d += R.range(900, 1500)) if (Math.abs(d - od) > 420) prop('skiff', R.int(0, 3), R.range(-0.2, 0.2), m.riverR(d) - 6, d);

  // ---- the pontoon crossings: a churned track down to each ----
  for (const b of HZ.BRIDGE) {
    link('dirt', 17, m.roadX(b), b, m.riverL(b) - 2, b); link('dirt', 17, m.riverR(b) + 2, b, m.riverR(b) + 26, b);
    patch('earth', m.riverL(b) - 52, m.riverL(b) + 2, b - 30, b + 30, { c: 24, n: 16 }); patch('earth', m.riverR(b) - 2, m.riverR(b) + 30, b - 26, b + 26, { c: 16, n: 14 });
  }

  // ---- shell holes, thickest along both banks ----
  m.craters = [];
  for (let d = 60; d < HZ.GEN_END; d += R.range(15, 36)) {
    const s = R.chance(0.45) ? -1 : 1, x = m.riverX(d) + s * (m.riverW(d) + 12 + R() * R() * 170), r = R.range(4, 10);
    if (!m.onRoad(x, d, r) && !inTrench(x, d, r) && !onStreet(x, d, r) && isFree(x, d, r + 4)) m.craters.push({ x, d, r, wet: bank(x, d) < 40 && R.chance(0.6) });
  }

  // ---- what may stand where ----
  m.reserved = (x, d, r) => inTrench(x, d, r - 1) || atBridge(x, d, r) || onStreet(x, d, r) || !isFree(x, d, r + 2);
  const blocked = (x, d, r) => bank(x, d) < 12 + r || m.onRoad(x, d, r - 2) || inTrench(x, d, r) || atBridge(x, d, r) || onStreet(x, d, r) || !isFree(x, d, r * 0.8) || T.onLink(x, d, r);
  landSites(m, T, { blocked: (x, d, r) => bank(x, d) < 18 + r || m.reserved(x, d, r + 2) || T.onLink(x, d, r), road: (x, d) => (x < m.riverX(d) ? m.roadX(d) : m.eastX(d)) });

  dressParcels(m, R, m.grids, (x, d, r) => blocked(x, d, r) || bank(x, d) < 36 || (x > m.riverX(d) && x < m.trenchX(d) + 34));
  // willows and alders along both banks, shot to pieces where the lines are close
  for (const s of [-1, 1]) for (let d = -20; d < HZ.GEN_END; d += 10) {
    if (Noise.at(d / 4 + s * 60 + m.ox, 40) < (s < 0 ? 0.46 : 0.6)) continue;
    const r = R.range(6, 11), x = m.riverX(d) + s * (m.riverW(d) + R.range(16, 27));
    if (!blocked(x, d, r * 0.5) && Math.abs(d - od) > 30) landTree(m, R, x, d, r, 0);
  }
  // poplars down the west road, in stretches
  for (const [a, b] of [[300, 1500], [2350, 3500], [5750, 7100], [9500, HZ.GEN_END]]) for (let d = a; d < b; d += 27) for (const s of [-1, 1]) {
    const x = m.roadX(d) + s * 21, e = d + R.range(-3, 3);
    if (R.chance(0.9) && x > -8 && isFree(x, e, 5) && !T.onLink(x, e, 5)) m.props.push({ k: 'poplar', r: R.range(5.4, 7), v: R.int(0, 3), m: R.pick(['leaf', 'leafC']), x, d: e });
  }
  // the howitzers' tree line, west of the road
  for (let d = HZ.GUNS - 200; d < HZ.GUNS1 + 200; d += 12) for (let i = 0; i < 2; i++) {
    const x = m.roadX(d) - R.range(70, 130), r = R.range(7, 12), e = d + R.range(-5, 5);
    if (x > -12 && Noise.at(d / 5 + 11, 77) > 0.4 && !blocked(x, e, r * 0.6)) landTree(m, R, x, e, r, 0.35);
  }

  m.props.sort((a, b) => a.d - b.d);
  return m;
}

// ---------------------------------------------------------------------------
function* shadeHolloway(c) {
  const { m, d1, cw, ch, near } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P;
  const saps = m.saps.filter(q => near(q.d, 30));
  // a trench across the pixel: t across it, up toward the sun side
  const trench = (o, t, n, gr) => {
    const a = Math.abs(t) + (n - 0.5) * 2;
    if (a < 3.4) { set(o, t > 1.2 ? [66, 52, 38] : t > -1.4 ? [34, 27, 20] : [22, 18, 14]); return true; }
    if (a < 6) { const z = (gr - 0.5) * 26 - t * 2; set(o, [158 + z, 132 + z, 92 + z]); return true; }     // sandbags
    if (a < 11 + (n - 0.5) * 7) { const z = (gr - 0.5) * 20 + (n - 0.5) * 24 - t; set(o, [122 + z, 101 + z, 72 + z]); return true; }
    return false;
  };
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rx = m.riverX(d), rw = m.riverW(d), f = P.lean(m.riverX, d), tx = m.trenchAt(d), ex = m.eastX(d);
    const rows = P.rows(m.grids, d);
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), q = x - rx, e = (Math.abs(q) - rw) * f + (n - 0.5) * 6;
      if (q > 0 && e > 8 && x < ex - 6) {
        if (e < 54 && trench(o, x - tx, n, gr)) continue;
        let cut = false;
        for (const s of saps) if (x > tx && Math.abs(d - s.d) < 26 && trench(o, m.sapD(s, x) - d, n, gr)) { cut = true; break; }
        if (cut) continue;
      }
      if (!P.river(o, e, d, q, x, d, n, gr)) P.fields(o, rows, x, d, n, gr);
      // ground the guns have been over: bare earth in patches, most of it near the water
      if (e > 3) {
        const war = Noise.at(x / 3.2 + m.ox, d / 3.2 + m.oy) + (n - 0.5) * 0.3 - smooth(10, 190, e) * 0.34 + (q > 0 && e < 58 ? 0.16 : 0);
        if (war > 0.5) { const z = (gr - 0.5) * 22 + (n - 0.5) * 34; tint(o, 108 + z, 90 + z, 64 + z, Math.min(0.85, (war - 0.5) * 6)); }
      }
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  landCraters(c, P);
  yield;
}

function paintHolloway(g, c) {
  const { m, d0, d1, near } = c;
  g.lineCap = 'butt';
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  // the west road's centre line, worn away in places
  const r = makeRng(hashSeed(m.seed, c.k, 19));
  for (let d = Math.floor(d0 / 24) * 24 - 24; d < d1 + 24; d += 24) if (r() < 0.8 && Math.abs(d + 6 - m.old.d) > 24) line('rgba(199,154,46,0.8)', 2, [[m.roadX(d), d], [m.roadX(d + 12), d + 12]]);
  // wire in front of the trench: stakes, and coils between them
  for (let d = Math.floor(d0 / 10) * 10 - 10; d < d1 + 10; d += 10) {
    if (Math.abs(d - m.old.d) < 26 || HZ.BRIDGE.some(b => Math.abs(d - b) < 30)) continue;
    const x = m.riverR(d) + 17 + 2 * Math.sin(d * 0.21), x1 = m.riverR(d + 10) + 17 + 2 * Math.sin((d + 10) * 0.21);
    line('rgba(14,15,13,0.45)', 2, [[x + 2, d - 3], [x1 + 2, d + 7]]);
    line('rgba(136,134,123,0.8)', 1.4, [[x - 3, d], [x1 + 3, d + 10]]); line('rgba(136,134,123,0.8)', 1.4, [[x + 3, d], [x1 - 3, d + 10]]);
    g.fillStyle = '#3b2d21'; g.fillRect(x - 1, -d - 4, 2, 5);
  }
  // foam where the river breaks on the fallen span
  if (near(m.old.d, 60)) for (const [x, d, w] of [[-14, -18, 10], [2, -20, 12], [12, -13, 8], [-4, 16, 9]]) line('rgba(211,203,180,0.7)', 2, [[m.old.x + x, m.old.d + d], [m.old.x + x + w, m.old.d + d - 1]]);
  return g2 => Kit.paint(g2, m.props, d0, d1);
}

// ---------------------------------------------------------------------------
// Units: howitzers, pontoon sections, assault boats, and the Bulwark.
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  howitzer: { spr: 'howBase', turret: 'howGun', hp: 40, r: 17, score: 500, credits: 70, size: 26, sh: 3, turn: 1.2, ml: 30, update: updateHowitzer },
  pontoon: { spr: 'pontoon', hp: 45, rect: [58, 11], score: 600, credits: 80, size: 40, sh: 0, water: true, sink: 1.8 },
  aboat: { spr: 'aboat', hp: 7, r: 11, score: 150, credits: 25, size: 18, sh: 0, water: true, sink: 0.9, update: updateAssaultBoat },
  monitor: { spr: 'monitor', hp: 380, rect: [30, 106], score: 6000, credits: 900, size: 70, sh: 0, water: true, bigShip: true, sink: 3.2, update: updateMonitor, onKill: monitorSunk },
  mturret: { spr: null, turret: 'monTurret', hp: 140, r: 17, score: 1200, credits: 160, size: 30, turn: 1.3, ml: 34, water: true, fire: fireMonTurret },
  mrack: { spr: 'rocketRack', hp: 90, r: 13, score: 1000, credits: 140, size: 24, water: true, update: updateRack },
});

// A howitzer picks a reservist position, swings onto it and fires when the
// marker closes. Kill it before then and the shell never comes.
function updateHowitzer(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.cd === undefined) o.cd = rand(0.4, 2.6);
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.4 * dt);
    return false;
  }
  o.strike = null;
  if (o.sy < 50 || o.sy > H - 200 || G.state !== 'play') return false;
  o.cd -= dt;
  if (o.cd <= 0) {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 60, maxY: 430, near: true });
    if (t) { o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL }); o.cd = rand(7, 9); } else o.cd = 1;
  }
  return false;
}

// Assault boats push off from the west bank once they're in view and make
// for the reservist position across the river. Sink them before they land.
function updateAssaultBoat(o, dt) {
  const G = Game, m = G.map;
  o.rot = Math.PI / 2;
  if (!o.go && o.sy > 60 && G.state === 'play') {
    o.go = true;
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 30, maxY: H - 80, near: true });
    if (t && Math.abs(t.d - o.d) < 280) { o.target = t; o.strike = addStrike('land', o, t, { dmg: STRIKE_KILL }); }
  }
  if (o.go) {
    o.x += 30 * dt;
    if (o.target) o.d += clamp(o.target.d - o.d, -20, 20) * dt;
    if (chance(dt * 8)) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx - 12, y: o.sy + rand(-3, 3), vx: -10, size: 3, grow: 6, life: 1.4, alpha: 0.5, ground: true, layer: 'ground' });
    if (o.x > m.riverR(o.d) - 6) {
      if (o.strike && !o.strike.done && friendAlive(o.target)) { o.strike.done = true; landTroops(o.target, o.strike.dmg); }
      o.dead = true; o.gone = true;
    }
  }
  return false;
}
function landTroops(f, dmg) {
  const [x, y] = friendXY(f);
  for (let k = 0; k < 10; k++) {
    Game.later(k * 0.08, () => {
      const jx = x + rand(-18, 18), jy = y + rand(-14, 14);
      FX.add({ kind: 'glow', spr: SPR.glowY, x: jx, y: jy, size: 5, life: 0.07, alpha: 0.9, ground: true, layer: 'low' });
    });
  }
  Game.later(0.6, () => { if (friendAlive(f)) { explosion(x + rand(-6, 6), y, 18, { ground: true }); hurtFriend(f, dmg); } });
}

// ---- the Bulwark ----------------------------------------------------------
// She comes down the river bows-first, then holds station ahead of you
// (the scroll slows right down). Her deck is armored until both main turrets
// are gone. The rocket casemate fires marked rockets at the reservists, so
// keep an eye on the east bank while you fight her.
const MONITOR_HOLD_Y = 240, MONITOR_SCROLL = 16;
const MONITOR_PARTS = [
  ['mturret', 0, -64], ['mturret', 0, 70], ['mrack', 0, 2],
  ['daa', -20, -38], ['daa', 20, -38], ['daa', -20, 46], ['daa', 20, 46],
];

function spawnMonitor(G) {
  const d = G.rcam + H + 250, x = G.map.riverX(d);
  const o = makeGround('monitor', x, d, { vstate: 'approach', active: true, rot: Math.PI, deck: true, tag: 'boss', holdT: 0, x0: x, ringT: 4, sideT: 2, mortT: 6, side: 1 });
  // her deck AA is tougher than a gunboat's
  o.parts = MONITOR_PARTS.map(([k, ox, od]) => makeGround(k, x + ox, d + od, { parent: o, offX: ox, offD: od, anyDir: true, active: true, rot: Math.PI, trot: Math.PI, hp: k === 'daa' ? 22 : GROUND_TYPES[k].hp }));
  G.ground.push(o, ...o.parts);
  G.monitor = o;
}

function updateMonitor(o, dt) {
  const G = Game, m = G.map;
  o.deck = o.parts.some(p => p.kind === 'mturret' && !p.dead);
  if (o.vstate === 'approach') {
    o.d -= 8 * dt;
    o.x = m.riverX(o.d);
    if (groundY(o.d) >= MONITOR_HOLD_Y) {
      o.vstate = 'hold'; o.holdT = 0; o.dHold = o.d - G.rcam;
      bossEngage();
      G.targetScroll = MONITOR_SCROLL;
      G.say('enemy', 'Bulwark to bridging companies: hold on, we are coming down to you. All turrets, engage the jet!', 'talk');
      monitorEscorts(G);
    }
  } else if (o.vstate === 'hold') {
    o.holdT += dt;
    o.d = G.rcam + o.dHold + 26 * Math.sin(o.holdT * 0.27);
    o.x = m.riverX(o.d) + 10 * Math.sin(o.holdT * 0.45);
    if (!o.deck && !o.opened) {
      o.opened = true;
      G.say('control', "Both her turrets are gone! Her deck's open, Kestrel. Put her on the bottom!", 'tip');
    }
    if (G.player.alive && G.state === 'play') monitorBatteries(o, dt);
  }
  o.sx = o.x; o.sy = groundY(o.d);
  if (chance(dt * 8)) smokePuff(o.sx + rand(-4, 4), o.sy - 36, rand(6, 10), { layer: 'low', alpha: 0.45, vy: -10 });
  wake(o, 110, 0.8);
  return false;
}

// Her secondary batteries, on top of the turrets, AA and rocket rack. Once
// the main turrets are gone she gets angrier, not quieter.
//   wheel      a slow ring of rounds from the deck guns, to weave through
//   broadside  hull guns fan rounds at you, one side then the other (both
//              sides at once when her deck is open)
//   mortar     aimed flak from the stern, bursting where you were
function monitorBatteries(o, dt) {
  const G = Game, p = G.player, open = !o.deck;
  o.ringT -= dt;
  if (o.ringT <= 0) {
    o.ringT = (open ? 4.4 : 5.8) / G.diff;
    const n = open ? 16 : 12, a0 = rand(0, TAU);
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * TAU;
      eShot(o.sx + Math.sin(a) * 18, o.sy - Math.cos(a) * 34, a, 125, SPR.bPink, 4);
    }
    Sfx.cannon();
  }
  o.sideT -= dt;
  if (o.sideT <= 0) {
    o.side = -o.side;
    o.sideT = (open ? 2.0 : 3.0) / G.diff;
    for (const s of open ? [-1, 1] : [o.side]) {
      const x = o.sx + s * 26, y = o.sy + 10;
      eFan(x, y, aimFrom(x, y), open ? 6 : 5, 0.7, 170, SPR.bPink, 5);
    }
    Sfx.cannon();
  }
  o.mortT -= dt;
  if (o.mortT <= 0) {
    o.mortT = rand(4.6, 5.6) / G.diff;
    const mx = o.sx, my = o.sy - 92;
    if (my > 20) {
      flakShell(mx, my, p.x + rand(-30, 30), p.y + rand(-20, 20), 230, 10);
      if (open) G.later(0.45, () => { if (G.player.alive && G.state === 'play' && o.sinking === undefined && !o.dead) flakShell(o.sx, o.sy - 92, G.player.x, G.player.y, 230, 10); });
    }
  }
}

// her main turrets: three twin-gun salvos of heavy shells, faster once one is gone
function fireMonTurret(o, dt, aim) {
  const diff = Game.diff, mon = o.parent;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.25;
  const bx = o.tx + dirX(o.trot) * 30, by = o.ty + dirY(o.trot) * 30;
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.2; o.muzzle = 0.1;
      for (const s of [-1, 1]) {
        const ox = Math.cos(o.trot) * 5 * s, oy = Math.sin(o.trot) * 5 * s;
        eShot(bx + ox, by + oy, aim + rand(-0.04, 0.04), 175, SPR.bRed, 5, 6.5);
      }
      Sfx.cannon();
    }
  } else if (o.fireT <= 0 && aligned) {
    const alone = mon && mon.parts.filter(p => p.kind === 'mturret' && !p.dead).length < 2;
    o.burst = 3; o.burstT = 0;
    o.fireT = (alone ? rand(1.8, 2.3) : rand(2.7, 3.3)) / diff;
  }
}

// the rocket casemate: marked rockets for the east bank and seekers for you, in turn
function updateRack(o, dt) {
  const G = Game, mon = o.parent;
  o.rot = Math.PI;
  if (!mon || mon.vstate !== 'hold' || G.state !== 'play' || !G.player.alive) return false;
  if (o.cd === undefined) o.cd = 3;
  o.cd -= dt;
  if (o.cd > 0) return false;
  o.turn = !o.turn;
  const t = o.turn && pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 40, maxY: H - 140 });
  if (t) {
    o.cd = rand(3.0, 3.5);
    for (const s of [-1, 1]) strikeMissile(o.sx + s * 8, o.sy, Math.PI / 2 + s * 0.3, t, STRIKE_HALF);
  } else {
    o.cd = rand(3.0, 3.5) / G.diff;
    for (const s of [-1, 1]) launchMissile(o.sx + s * 8, o.sy + 8, Math.PI + s * 0.5);
  }
  o.muzzle = 0.15;
  return false;
}

// Air cover while she holds: strikes on the bank and fighters on you.
function monitorEscorts(G) {
  const seq = [
    { type: 'strike', kind: 'bomber' }, { type: 'hover', xs: [150, 450], drop: 'repair' },
    { type: 'strike', kind: 'lancer', at: ['ground'], xs: [140, 460] }, { type: 'cross', left: true, n: 4 },
    { type: 'uturn', left: false, n: 5 },
  ];
  let i = 0;
  const next = () => {
    const mo = G.monitor;
    if (!mo || mo.dead || mo.sinking !== undefined || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(11, next);
  };
  G.later(7, next);
}

function monitorSunk(o) {
  const G = Game;
  G.eBullets.length = 0;
  for (let k = 0; k < 6; k++) G.later(k * 0.22, () => explosion(o.sx + rand(-22, 22), o.sy + rand(-90, 90), rand(30, 46), { ground: true }));
  G.whiteout = 0.5; G.shake(20);
  G.later(1.4, () => G.onBossKilled());
}

function hollowayBar(G) {
  const o = G.monitor;
  if (!o || o.dead || o.sinking !== undefined || o.sy < -200) return null;
  const parts = [o, ...o.parts.filter(p => p.kind !== 'daa')];
  const hp = parts.reduce((s, p) => s + (p.dead ? 0 : Math.max(0, p.hp)), 0);
  const max = parts.reduce((s, p) => s + p.def.hp, 0);
  const n = o.parts.filter(p => p.kind === 'mturret' && !p.dead).length;
  return ['RIVER MONITOR BULWARK', hp / max, n ? `MAIN TURRETS ${n}` : 'DECK EXPOSED'];
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots scrolls in while
// one is on the radio (windows 780-1480, 3250-3950, 6450-7150, 10400+).
// ---------------------------------------------------------------------------
function placeHolloway(m, seed) {
  const R = makeRng(seed ^ 0x3c6ef372);
  const { list, add, reserve, clear, digIn, finish } = groundPlacer(m);
  // the reservists hold the east bank and face west, across the river
  const friend = (kind, x, d, opts) => {
    if (kind === 'rtrench') m.bays.push(d);
    else { const q = m.openSpot(x, d, 15, clear, 90) || m.openSpot(x, d, 15, clear, 150, true); if (q) [x, d] = q; m.onPlace(kind, x, d, 15); }
    const f = makeFriend(kind, x, d, Object.assign({ fireRot: -Math.PI / 2 }, opts)); list.push(f); reserve(x, d, f.def.r + 6); return f;
  };

  // --- the reservists: trench strongpoints, with an AT gun or an old tank
  // behind every other one. Few enough that every strike that lands matters.
  let i = 0;
  for (let d = 520; d < HZ.BOSS + 1500; d += R.range(560, 660), i++) {
    friend('rtrench', m.trenchX(d), d);
    if (i % 3 === 0) friend('rgun', clamp(m.riverR(d + 140) + R.range(92, 120), 0, 560), d + 140);
    else if (i % 3 === 2) friend('rtank', clamp(m.eastX(d + 160) - R.range(36, 48), 0, 548), d + 160, { rot: -0.1 });
  }

  // --- west bank: guns along the river, armor coming up the road
  const westX = (d, lo, hi) => clamp(lerp(m.roadX(d) + 30, m.riverL(d) - 34, R.range(lo, hi)), 34, 300);
  const busy = d => (d > 780 && d < 1480) || (d > 3250 && d < 3950) || (d > 6450 && d < 7150) || d > 10400;
  for (let d = 1550; d < 9500; d += R.range(240, 340)) {
    if (busy(d)) continue;
    const bridge = HZ.BRIDGE.some(b => Math.abs(d - b) < 300);
    digIn(bridge ? 'flak' : R.chance(0.3) ? 'bunker' : 'aa', westX(d, 0.2, 0.9), d);
  }
  const column = (d0, kinds) => kinds.forEach((k, j) => add(k, 0, d0 + j * 48, { road: true, dir: 1, speed: 12, lane: j % 2 ? 5 : -5 }));
  column(1600, ['tank', 'tank', 'truck']);
  column(2400, ['tank', 'flak', 'tank', 'truck']);
  column(5900, ['htank', 'tank', 'truck']);
  column(8500, ['tank', 'htank', 'tank', 'truck']);

  // --- the howitzer batteries, behind the tree line
  for (const d of [HZ.GUNS + 40, HZ.GUNS + 300, HZ.GUNS + 700, HZ.GUNS + 950, HZ.GUNS + 1350, HZ.GUNS + 1560]) {
    digIn('howitzer', clamp(m.roadX(d) + R.range(-10, 24) + (R.chance(0.5) ? 40 : -16), 36, 260), d, { tag: 'guns' });
  }
  digIn('sam', clamp(m.roadX(HZ.GUNS + 500) + 50, 40, 280), HZ.GUNS + 500);
  digIn('sam', clamp(m.roadX(HZ.GUNS1 - 100) + 50, 40, 280), HZ.GUNS1 - 100);

  // --- the crossings: pontoon bridges with guns aboard, assault boats
  for (const bd of HZ.BRIDGE) {
    const x = m.riverX(bd);
    const p = add('pontoon', x, bd, { tag: 'bridges' });
    for (const ox of [-36, 36]) add('daa', x + ox, bd, { parent: p, offX: ox, offD: 0, anyDir: false });
    for (const od of [-160, 120, 300]) {
      const d = bd + od + R.range(-30, 30);
      add('aboat', m.riverL(d) + 14, d, { tag: 'boats' });
    }
  }
  for (const d of [6000, 6250, 9300]) add('aboat', m.riverL(d) + 14, d, { tag: 'boats' });
  return finish();
}

// ---------------------------------------------------------------------------
// Bomb runs on the bank only go for positions at least a third of the way
// down the screen: about four seconds to catch the bomber, and the bombs
// still fall on screen.
const BOMB_RUN = { type: 'strike', kind: 'bomber', minY: 220, maxY: 340, wait: 7 };

function hollowayScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the south reach and Holloway village
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. You're over the Holloway. They hold the west bank, our reservists hold the east. Keep our people standing.");
  chat(560, 'holm', "Holm here, Holloway reserve. Good to hear a jet that's ours! We'll keep our heads down. You keep theirs down.");
  wave(760, { type: 'column', x: 180, n: 4 });
  wave(980, { type: 'column', x: 420, n: 4 });
  chat(1150, 'tinker', "Tinker on the scope. When they call fire on our lines you'll see a red marker. Find whoever's aiming at it and kill them first.");
  wave(1350, BOMB_RUN);
  chat(1400, 'enemy', 'Bomber Four, target the trenches on the east bank. Begin your run!');
  wave(1700, { type: 'uturn', left: true, n: 5 });
  wave(1950, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(2200, BOMB_RUN);
  wave(2300, { type: 'sine', x: 300, n: 5 });

  // --- the batteries
  brief(2500, 'varga', "Howitzer batteries ahead on the west bank, shelling Holm's trenches. Each gun marks its target before it fires. Knock them out before the shells land.");
  wave(3300, { type: 'cross', left: true, n: 5 });
  chat(3420, 'holm', "Shells falling all along the line! The guns are behind the tree line, Kestrel, west bank!");
  wave(3700, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [160, 440] });
  chat(3760, 'tinker', "Lancers are putting marked missiles on the trenches, Lead. They're slow. Get under them and shoot them down.");
  wave(4300, { type: 'column', x: 300, n: 5 });
  wave(4700, BOMB_RUN);
  wave(5000, { type: 'uturn', left: false, n: 5 });
  wave(5300, { type: 'hover', xs: [180, 420] });

  // --- the crossings
  brief(5700, 'control', "They're bridging the river upstream. Pontoon sections and assault boats. Cut the bridges, and sink the boats before they reach our bank.");
  wave(6550, { type: 'cross', left: false, n: 5 });
  chat(6700, 'enemy', 'Bridging companies, forward! The east bank falls today!');
  wave(7000, BOMB_RUN);
  wave(7350, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [200, 420] });
  chat(7450, 'holm', "Boats in the water! They're coming across!");
  wave(7800, { type: 'uturn', left: true, n: 6 });
  wave(8100, BOMB_RUN);
  wave(8400, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(8950, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [160, 440] });
  wave(9250, { type: 'column', x: 420, n: 5 });

  // --- the Bulwark
  brief(9700, 'tinker', "Lead, big return on the river, coming downstream. Slow, and armored like a fortress. That's a river monitor!");
  S.push({ d: HZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const HOLLOWAY_OBJECTIVES = [
  { id: 'friends', label: 'Keep the reservists standing', bonus: 300, protect: true, maxLoss: 6, hud: 'EAST BANK' },
  { id: 'guns', label: 'Silence the howitzer batteries', bonus: 200, frac: 0.6 },
  { id: 'bridges', label: 'Cut the pontoon bridges', bonus: 250 },
  { id: 'boats', label: 'Sink the assault boats', bonus: 150, frac: 0.6 },
  { id: 'boss', label: 'Sink the river monitor Bulwark', bonus: 700, total: 1 },
];

const HOLLOWAY_ZONES = [
  [0, 'Holloway south reach'], [HZ.OLD - 500, 'Holloway village'], [HZ.GUNS - 400, 'West bank batteries'],
  [HZ.BRIDGE[0] - 600, 'Holloway crossings'], [HZ.BOSS - 500, 'Holloway north reach'],
];

function hollowayInit(G) { G.monitor = null; }

function hollowayStartBoss(G) {
  G.showBanner('WARNING', 'River monitor coming downstream', 3, PC.redHi);
  G.targetScroll = BOSS_SCROLL;
  spawnMonitor(G);
  G.later(1.4, () => G.say('control', "That's the Bulwark! Her deck shrugs off your guns. Take out both main turrets first, Kestrel.", 'brief'));
}
