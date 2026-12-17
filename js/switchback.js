'use strict';
// ---------------------------------------------------------------------------
// Operation Switchback (Act II, mission 6): the long haul. With the
// Juggernaut gone, the Directorate feeds the Kessel line over the Vossberg
// high road and an airlift. Kestrel flight (Tinker on the wing) flies the
// whole road: the foothills, the switchbacks up the Brannock escarpment, the
// Brannock viaduct, Rook airstrip on the plateau, the snowy high road, and
// Hagen Pass, where the Bastion's wall closes the road.
// About twice the length of the earlier sorties, so the ammunition comes from
// the enemy: supply transports and munitions carriers drop crates.
// New units: munitions carriers (drop a crate), Hailstorm rocket trucks
// (saturate the area you were in), Vulture heavy fighters (armored, throw
// flak), and the Bastion. Map, painter, art, placement, script and boss.
// ---------------------------------------------------------------------------

const SZ = {
  ESC0: 4500, ESC1: 8500,       // Brannock escarpment: the road climbs in switchbacks
  GORGE: 9750,                  // Brannock gorge and the viaduct across it
  STRIP0: 12050, STRIP1: 14350, // Rook airstrip on the plateau
  SNOW: 15100,                  // snow on the high road from here
  PASS0: 20900,                 // Hagen Pass: the cliffs close in
  BOSS: 24400,                  // the Bastion comes into view
  FORT: 25360,                  // the Bastion's wall across the pass
  GEN_END: 27600,
};
const GORGE_HALF = 105;         // half the gorge's width, in distance
const SB_SPAN = 70;             // length of one viaduct span

const SWITCHBACK_STOPS = [
  [-1e9, [120, 104, 72]],
  [SZ.ESC0 - 300, [120, 104, 72]],
  [SZ.ESC0 + 400, [124, 98, 70]],
  [SZ.ESC1, [118, 96, 70]],
  [SZ.GORGE + 700, [104, 102, 78]],
  [SZ.STRIP1 + 200, [106, 102, 80]],
  [SZ.SNOW + 700, [116, 112, 96]],
  [SZ.PASS0, [116, 112, 98]],
  [SZ.PASS0 + 900, [106, 102, 94]],
  [1e9, [106, 102, 94]],
];
const HIGH_COLS = [['#344126', '#46572f'], ['#3b4a2a', '#4c5a32'], ['#2a3320', '#3b4a2a'], ['#424f2e', '#5c6b3c']];

// ---------------------------------------------------------------------------
function generateSwitchback(seed) {
  const R = makeRng(seed ^ 0x51ab7c03);
  const m = { seed, stops: SWITCHBACK_STOPS, paint: paintSwitchback, roadArc: true, gaps: [] };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;

  // the high road: meanders, then switchbacks up the escarpment (straight
  // legs, tight bends), dead straight over the viaduct, along the west edge
  // of the airstrip, and up the middle of the pass to the Bastion's gate
  const zig = d => (2 / Math.PI) * Math.asin(0.985 * Math.sin((d - SZ.ESC0) * TAU / 760));
  const band = (a, b, d, e = 300) => smooth(a - e, a, d) * (1 - smooth(b, b + e, d));
  m.roadX = d => {
    let x = 300 + 90 * Math.sin(d * 0.0009 + p1) + 20 * Math.sin(d * 0.003 + p2);
    x = lerp(x, 300 + 205 * zig(d), band(SZ.ESC0 + 100, SZ.ESC1 - 100, d, 400));
    x = lerp(x, 300, band(SZ.GORGE - 350, SZ.GORGE + 350, d));
    x = lerp(x, 135 + 22 * Math.sin(d * 0.002 + p0), band(SZ.STRIP0 - 200, SZ.STRIP1 + 200, d, 500));
    x = lerp(x, 300 + 26 * Math.sin(d * 0.0016 + p0) * (1 - smooth(SZ.FORT - 900, SZ.FORT - 400, d)), smooth(SZ.PASS0, SZ.PASS0 + 800, d));
    return x;
  };
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = SZ.FORT - 40;
  // across a steep leg the road is narrower measured straight across the screen
  m.onRoad = (x, d, r) => d < m.road1 && Math.abs(x - m.roadX(d)) < (16 + r) * Math.hypot(1, m.roadDX(d));

  // Brannock gorge runs across the map; the river is at the bottom
  m.gorgeD = x => SZ.GORGE + 34 * Math.sin(x * 0.009 + p0) + 14 * Math.sin(x * 0.023 + p2);
  m.inGorge = (x, d, pad = 0) => Math.abs(d - m.gorgeD(x)) < GORGE_HALF + pad;
  m.riverD = x => m.gorgeD(x) + 10 * Math.sin(x * 0.04 + p1);
  m.onWater = (x, d) => Math.abs(d - m.riverD(x)) < 22;
  const g0 = m.gorgeD(300);
  m.viaduct = { x: 300, d0: g0 - GORGE_HALF - 24, d1: g0 + GORGE_HALF + 24, spans: [g0 - SB_SPAN, g0, g0 + SB_SPAN] };

  // Rook airstrip: runway to the east, apron and hangars in the middle
  m.strip = {
    rw: { x: 450, w: 54, d0: SZ.STRIP0, d1: SZ.STRIP1 },
    apron: { x0: 250, x1: 382, d0: SZ.STRIP0 + 300, d1: SZ.STRIP1 - 360 },
    taxi: { x: 405 },
    links: [SZ.STRIP0 + 420, SZ.STRIP1 - 480],
  };
  const S = m.strip;
  m.inStrip = (x, d, r) =>
    (d > S.rw.d0 - 20 && d < S.rw.d1 + 20 && Math.abs(x - S.rw.x) < S.rw.w / 2 + r + 6) ||
    (d > S.apron.d0 - 10 && d < S.apron.d1 + 10 && x > S.apron.x0 - r && x < S.taxi.x + r + 8);

  // Hagen Pass: cliffs close in from both sides
  const nar = d => smooth(SZ.PASS0, SZ.PASS0 + 1600, d);
  m.passL = d => -70 + nar(d) * (210 + 26 * Math.sin(d * 0.004 + p1) + 12 * Math.sin(d * 0.013));
  m.passR = d => W + 70 - nar(d) * (210 + 26 * Math.sin(d * 0.0037 + p2) + 12 * Math.sin(d * 0.011 + 1));
  m.inCliff = (x, d, pad = 0) => d > SZ.PASS0 && (x < m.passL(d) + pad || x > m.passR(d) - pad);

  m.reserved = (x, d, r) =>
    m.inGorge(x, d, r + 16) || m.inStrip(x, d, r) || m.inCliff(x, d, -r) ||
    (d > m.viaduct.d0 - 30 && d < m.viaduct.d1 + 30 && Math.abs(x - 300) < 40 + r) || d > SZ.FORT - 260;

  // escarpment: rock bands across the slope
  m.strata = [];
  for (let d = SZ.ESC0 - 200; d < SZ.ESC1 + 300; d += R.range(90, 160)) {
    m.strata.push({ d, a: R() * TAU, amp: R.range(8, 22), w: R.range(3, 7), k: R.range(0.006, 0.014) });
  }
  // mesas in the foothills, snowfields on the high road
  m.mesas = []; m.snow = [];
  const clearOf = (x, d, r) => {
    for (const dd of [-r, 0, r]) if (Math.abs(x - m.roadX(d + dd)) < (r + 30) * Math.hypot(1, m.roadDX(d + dd))) return false;
    return !m.inGorge(x, d, r + 20) && !m.inStrip(x, d, r + 20);
  };
  for (let d = 500; d < SZ.ESC0 - 300; d += R.range(200, 340)) {
    if (R.chance(0.4)) continue;
    const r = R.range(40, 80);
    for (let t = 0; t < 6; t++) {
      const x = R.range(-40, 640);
      if (clearOf(x, d, r) && m.mesas.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 24) ** 2)) { m.mesas.push(makeBlob(R, x, d, r, 14, 0.8)); break; }
    }
  }
  // crags on the high road: grey rock with snow on the tops
  m.crags = [];
  for (let d = SZ.SNOW; d < SZ.PASS0 + 400; d += R.range(180, 300)) {
    const r = R.range(45, 95);
    for (let t = 0; t < 6; t++) {
      const x = R.range(-50, 650);
      if (clearOf(x, d, r) && m.crags.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 30) ** 2)) { m.crags.push(makeBlob(R, x, d, r, 12, 0.75)); break; }
    }
  }
  for (let d = SZ.SNOW - 200; d < SZ.GEN_END; d += R.range(50, 110)) {
    const r = R.range(40, 120), x = R.range(-60, 660);
    if (clearOf(x, d, r * 0.4) && m.crags.every(o => dist2(o.x, o.d, x, d) > (o.r + r * 0.5) ** 2)) m.snow.push(makeBlob(R, x, d, r, 18, 0.55));
  }

  // scrub and boulders
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r) || m.inCliff(x, d, 10) ||
    m.crags.some(o => dist2(o.x, o.d, x, d) < (o.r * 0.9 + r) ** 2);
  m.trees = []; m.rocks = [];
  for (let d = 0; d < SZ.GEN_END; d += R.range(30, 70)) {
    const high = d > SZ.SNOW;
    if (!high || R.chance(0.75)) {
      const cx = R.range(-30, W + 30), rad = R.range(18, 55);
      const n = Math.round(rad * (high ? 0.24 : d > SZ.GORGE && d < SZ.STRIP1 ? 0.26 : 0.18));
      for (let i = 0; i < n; i++) {
        const a = R() * TAU, rr = Math.sqrt(R()) * rad;
        const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3, high ? 5.5 : 6.5);
        if (!blocked(x, dd, r)) m.trees.push({ x, d: dd, r, c: high ? R.pick([0, 2]) : R.int(0, 3), o: R() * TAU });
      }
    }
    if (R.chance(high ? 0.9 : 0.6)) {
      const x = R.range(0, W), r = R.range(2.5, high ? 7 : 6);
      if (!blocked(x, d, r)) m.rocks.push({ x, d, r });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.rocks.sort((a, b) => a.d - b.d);
  return m;
}

// ---------------------------------------------------------------------------
function paintSwitchback(g, c) {
  const { m, d0, d1, X0, X1, near } = c;
  g.lineJoin = 'round';
  const vline = (fx, a, b, step = 10) => {
    const p = new Path2D(), lo = Math.max(a, d0 - 60), hi = Math.min(b, d1 + 60);
    if (lo > hi) return null;
    for (let d = lo, first = true; d <= hi + 0.01; d += step, first = false) {
      const x = fx(Math.min(d, hi));
      if (first) p.moveTo(x, -d); else p.lineTo(x, -d);
    }
    return p;
  };
  const hline = (fd, step = 10) => {
    const p = new Path2D();
    for (let x = X0 - 10, first = true; x <= X1 + 10; x += step, first = false) { if (first) p.moveTo(x, -fd(x)); else p.lineTo(x, -fd(x)); }
    return p;
  };

  // escarpment rock bands: a dark cut and a pale ledge, wavering across
  g.lineCap = 'round';
  for (const s of m.strata) {
    if (!near(s.d, 40)) continue;
    const p = hline(x => s.d + s.amp * Math.sin(x * s.k + s.a) + 6 * Math.sin(x * 0.05 + s.a * 3));
    g.strokeStyle = 'rgba(42,32,24,0.45)'; g.lineWidth = s.w + 4; g.stroke(p);
    g.save(); g.translate(0, -s.w); g.strokeStyle = 'rgba(176,145,95,0.35)'; g.lineWidth = s.w * 0.6; g.stroke(p); g.restore();
  }

  // mesas
  for (const ms of m.mesas) {
    if (!near(ms.d, ms.r * 1.3)) continue;
    g.save(); g.translate(7, 9); blobPath(g, ms, 1.04); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
    blobPath(g, ms, 1.04); g.fillStyle = '#4f3b2a'; g.fill();
    blobPath(g, ms, 0.88); g.fillStyle = '#7d5f3f'; g.fill();
    blobPath(g, ms, 0.76); g.fillStyle = '#977650'; g.fill();
    g.save(); g.translate(-3, -3); blobPath(g, ms, 0.76); g.strokeStyle = 'rgba(196,170,116,0.55)'; g.lineWidth = 2; g.stroke(); g.restore();
  }

  // snowfields: soft edges, brighter in the middle
  for (const sn of m.snow) {
    if (!near(sn.d, sn.r)) continue;
    blobPath(g, sn, 1.1); g.fillStyle = 'rgba(160,156,141,0.3)'; g.fill();
    blobPath(g, sn, 0.9); g.fillStyle = 'rgba(185,179,160,0.55)'; g.fill();
    blobPath(g, sn, 0.68); g.fillStyle = 'rgba(211,203,180,0.75)'; g.fill();
    g.save(); g.translate(-3, -3); blobPath(g, sn, 0.42); g.fillStyle = 'rgba(235,226,200,0.6)'; g.fill(); g.restore();
  }
  // crags: shadow, dark rock, lit faces, a snow cap
  for (const cg of m.crags) {
    if (!near(cg.d, cg.r * 1.3)) continue;
    g.save(); g.translate(9, 11); blobPath(g, cg, 1); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(); g.restore();
    blobPath(g, cg, 1); g.fillStyle = '#383a35'; g.fill();
    blobPath(g, cg, 0.85); g.fillStyle = '#5c5d55'; g.fill();
    g.save(); g.translate(-cg.r * 0.12, -cg.r * 0.12); blobPath(g, cg, 0.62); g.fillStyle = '#88867b'; g.fill(); g.restore();
    g.save(); g.translate(-cg.r * 0.2, -cg.r * 0.2); blobPath(g, cg, 0.38); g.fillStyle = '#d3cbb4'; g.fill();
    blobPath(g, cg, 0.22); g.fillStyle = '#ebe2c8'; g.fill(); g.restore();
    blobPath(g, cg, 1); g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1.5; g.stroke();
  }

  // Brannock gorge: rims, sheer walls, the river at the bottom
  if (d1 > SZ.GORGE - GORGE_HALF - 120 && d0 < SZ.GORGE + GORGE_HALF + 120) {
    const lip = s => hline(x => m.gorgeD(x) + s);
    const chasm = new Path2D();
    chasm.moveTo(X0 - 10, -(m.gorgeD(X0 - 10) - GORGE_HALF));
    for (let x = X0 - 10; x <= X1 + 10; x += 10) chasm.lineTo(x, -(m.gorgeD(x) - GORGE_HALF));
    for (let x = X1 + 10; x >= X0 - 10; x -= 10) chasm.lineTo(x, -(m.gorgeD(x) + GORGE_HALF));
    chasm.closePath();
    g.strokeStyle = '#4f3b2a'; g.lineWidth = 22; g.stroke(chasm);
    g.fillStyle = '#2a2018'; g.fill(chasm);
    g.save(); g.clip(chasm);
    // the south wall is in sunlight, the north in shadow
    g.strokeStyle = 'rgba(125,95,63,0.6)'; g.lineWidth = 60; g.stroke(lip(-GORGE_HALF));
    g.strokeStyle = 'rgba(14,10,6,0.6)'; g.lineWidth = 70; g.stroke(lip(GORGE_HALF));
    const r = makeRng(hashSeed(m.seed, c.k, 23));
    for (let i = 0; i < 40; i++) {
      const x = r.range(X0, X1), dd = m.gorgeD(x) + r.range(-GORGE_HALF, GORGE_HALF);
      g.fillStyle = r() < 0.5 ? 'rgba(79,59,42,0.7)' : 'rgba(14,10,6,0.5)';
      g.fillRect(x, -dd, r.range(4, 12), r.range(2, 5));
    }
    const river = hline(m.riverD);
    g.strokeStyle = '#1a2830'; g.lineWidth = 40; g.stroke(river);
    g.strokeStyle = '#2c444c'; g.lineWidth = 26; g.stroke(river);
    g.save(); g.setLineDash([8, 16]); g.strokeStyle = 'rgba(123,149,140,0.5)'; g.lineWidth = 2; g.stroke(river); g.restore();
    g.restore();
    g.strokeStyle = 'rgba(196,170,116,0.6)'; g.lineWidth = 2; g.stroke(chasm);
  }

  // Rook airstrip
  const S = m.strip;
  let runwayText = null;
  if (d1 > S.rw.d0 - 30 && d0 < S.rw.d1 + 30) {
    const rw = S.rw, ap = S.apron, tw = S.taxi;
    g.fillStyle = '#3e3f39';
    for (const ld of S.links) g.fillRect(ap.x1 - 2, -ld - 11, rw.x - ap.x1, 22);
    g.fillRect(tw.x - 11, -(ap.d1 + 120), 22, ap.d1 - ap.d0 + 240);
    // a track from the road to the apron
    for (const ld of [ap.d0 + 80, ap.d1 - 120]) { g.fillStyle = '#625843'; g.fillRect(m.roadX(ld), -ld - 9, ap.x0 - m.roadX(ld), 18); }
    g.fillStyle = '#5c5d55'; g.fillRect(ap.x0, -ap.d1, ap.x1 - ap.x0, ap.d1 - ap.d0);
    g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 2; g.beginPath();
    for (let d = ap.d0 + 30; d < ap.d1; d += 30) { g.moveTo(ap.x0, -d); g.lineTo(ap.x1, -d); }
    g.stroke();
    g.strokeStyle = 'rgba(199,154,46,0.85)'; g.lineWidth = 2; g.beginPath();
    g.moveTo(tw.x, -(ap.d0 - 120)); g.lineTo(tw.x, -(ap.d1 + 120));
    g.stroke();
    g.fillStyle = '#33352f'; g.fillRect(rw.x - rw.w / 2, -rw.d1, rw.w, rw.d1 - rw.d0);
    g.fillStyle = 'rgba(14,15,13,0.35)';
    for (const dd of [rw.d0 + 220, rw.d1 - 220]) for (const o of [-10, 10]) g.fillRect(rw.x + o - 4, -dd - 90, 8, 180);
    g.strokeStyle = 'rgba(211,203,180,0.85)'; g.lineWidth = 2;
    g.strokeRect(rw.x - rw.w / 2 + 3, -rw.d1 + 3, rw.w - 6, rw.d1 - rw.d0 - 6);
    g.save(); g.setLineDash([22, 16]); g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(rw.x, -(rw.d0 + 90)); g.lineTo(rw.x, -(rw.d1 - 90)); g.stroke(); g.restore();
    g.fillStyle = 'rgba(211,203,180,0.85)';
    for (let i = 0; i < 6; i++) {
      const x = rw.x - rw.w / 2 + 7 + i * 7 + (i >= 3 ? 4 : 0);
      g.fillRect(x, -(rw.d0 + 36), 3.2, 26);
      g.fillRect(x, -(rw.d1 - 10), 3.2, 26);
    }
    runwayText = [['01', rw.x, rw.d0 + 54], ['19', rw.x, rw.d1 - 40]];
  }

  // Hagen Pass: rock walls closing in from both sides
  if (d1 > SZ.PASS0 - 40) {
    for (const side of [-1, 1]) {
      const edge = side < 0 ? m.passL : m.passR;
      const a = Math.max(SZ.PASS0, d0 - 60), b = d1 + 60;
      if (a > b) continue;
      const wall = new Path2D(), outer = side < 0 ? X0 - 20 : X1 + 20;
      wall.moveTo(outer, -a);
      for (let d = a; d <= b + 0.01; d += 10) wall.lineTo(edge(d) + 6 * Math.sin(d * 0.08), -d);
      wall.lineTo(outer, -b); wall.closePath();
      g.save(); g.translate(side * -8, 10); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(wall); g.restore();
      // the tops are lit, the face drops away into shadow at the edge
      const e0 = edge((a + b) / 2), top = g.createLinearGradient(outer, 0, e0, 0);
      top.addColorStop(0, '#977650'); top.addColorStop(0.6, '#7d5f3f'); top.addColorStop(1, '#4f3b2a');
      g.fillStyle = top; g.fill(wall);
      g.save(); g.clip(wall);
      const r = makeRng(hashSeed(m.seed, c.k, side + 31));
      for (let i = 0; i < 34; i++) {
        const dd = r.range(d0 - 20, d1 + 20), x = edge(dd) + side * r.range(14, 170);
        g.fillStyle = r() < 0.5 ? 'rgba(176,145,95,0.55)' : 'rgba(42,32,24,0.55)';
        g.fillRect(x - 15, -dd, r.range(14, 44), r.range(3, 7));
      }
      for (let i = 0; i < 12; i++) {
        const dd = r.range(d0 - 20, d1 + 20), x = edge(dd) + side * r.range(50, 190);
        g.fillStyle = 'rgba(211,203,180,0.7)';
        g.beginPath(); g.ellipse(x, -dd, r.range(10, 28), r.range(4, 10), r.range(-0.3, 0.3), 0, TAU); g.fill();
        g.fillStyle = 'rgba(235,226,200,0.6)';
        g.beginPath(); g.ellipse(x - 3, -dd - 2, r.range(5, 12), r.range(2, 5), 0, 0, TAU); g.fill();
      }
      g.restore();
      const rim = vline(d => edge(d) + 6 * Math.sin(d * 0.08), a, b, 10);
      if (rim) {
        g.strokeStyle = 'rgba(14,10,6,0.55)'; g.lineWidth = 16; g.stroke(rim);
        g.save(); g.translate(side * 5, 0); g.strokeStyle = 'rgba(176,145,95,0.75)'; g.lineWidth = 2.5; g.stroke(rim); g.restore();
      }
    }
  }

  // the high road (the viaduct carries it over the gorge)
  const V = m.viaduct;
  g.lineCap = 'butt';
  for (const [a, b] of [[m.road0, V.d0 + 6], [V.d1 - 6, m.road1]]) {
    const rp = vline(m.roadX, a, b, 8);
    if (!rp) continue;
    g.strokeStyle = '#625843'; g.lineWidth = 30; g.stroke(rp);
    g.strokeStyle = '#3e3a33'; g.lineWidth = 22; g.stroke(rp);
    g.save(); g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.7)'; g.lineWidth = 2; g.stroke(rp); g.restore();
  }
  // the viaduct: stone piers in the gorge, then the deck (the spans are targets)
  if (d1 > V.d0 - 20 && d0 < V.d1 + 20) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(V.x - 14, -V.d1, 36, V.d1 - V.d0);
    for (const pd of [V.spans[0] - SB_SPAN / 2, V.spans[0] + SB_SPAN / 2, V.spans[2] - SB_SPAN / 2, V.spans[2] + SB_SPAN / 2]) {
      g.fillStyle = '#5c574e'; g.fillRect(V.x - 22, -pd - 9, 44, 18);
      g.fillStyle = '#88867b'; g.fillRect(V.x - 22, -pd - 9, 44, 4);
    }
    g.fillStyle = '#717068'; g.fillRect(V.x - 20, -V.d1, 40, V.d1 - V.d0);
    g.fillStyle = '#3e3a33'; g.fillRect(V.x - 12, -V.d1, 24, V.d1 - V.d0);
    g.fillStyle = '#a09c8d'; g.fillRect(V.x - 19, -V.d1, 4, V.d1 - V.d0); g.fillRect(V.x + 15, -V.d1, 4, V.d1 - V.d0);
  }

  // boulders
  const i0 = lowerBound(m.rocks, d0 - 10);
  for (let i = i0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x + 2, y + 2, rk.r, 0, TAU); g.fill();
    g.fillStyle = '#717068'; g.beginPath(); g.arc(x, y, rk.r, 0, TAU); g.fill();
    g.fillStyle = rk.d > SZ.SNOW ? '#d3cbb4' : '#a09c8d'; g.beginPath(); g.arc(x - rk.r * 0.3, y - rk.r * 0.3, rk.r * 0.45, 0, TAU); g.fill();
  }

  paintTrees(g, m.trees, d0, d1, HIGH_COLS);

  if (!runwayText) return null;
  return (g2, cd1, sc) => {
    for (const [txt, x, d] of runwayText) {
      if (!near(d, 10)) continue;
      Font.draw(g2, txt, (x + CHUNK_PAD) * sc, (cd1 - d) * sc - 7, PC.bone, { align: 'center', scale: 2, shadow: false });
    }
  };
}

// ---------------------------------------------------------------------------
// Art. Nose-up like every other sprite; the Bastion faces south (down).
// ---------------------------------------------------------------------------
const CARGO_MAIN = '#8fb8c9', CARGO_SPECIAL = '#e08236';

function hazardStripe(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0, sx = x - h; sx < x + w; sx += 4, i++) {
    g.fillStyle = i % 2 ? '#e3c24e' : '#1b1d1a';
    g.beginPath(); g.moveTo(sx, y); g.lineTo(sx + 4, y); g.lineTo(sx + 4 + h, y + h); g.lineTo(sx + h, y + h); g.fill();
  }
  g.restore();
}
// tracked munitions carrier: cab, then a bed of colour-coded crates
function drawMunitionsCarrier(g, cargo) {
  both(s => {
    const x = s > 0 ? 6 : -11;
    g.beginPath(); g.roundRect(x, -20, 5, 40, 2); fillStroke(g, '#2a2b26', '#0e0f0d', 0.6);
    g.strokeStyle = 'rgba(160,156,141,0.35)'; g.lineWidth = 0.8;
    for (let y = -18; y < 20; y += 3) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y); g.stroke(); }
  });
  g.beginPath(); g.roundRect(-7, -22, 14, 11, 2); fillStroke(g, '#4a4e33', '#14150f', 0.6);
  g.fillStyle = '#2c444c'; g.fillRect(-5, -21, 10, 2.5);
  g.beginPath(); g.rect(-8, -10, 16, 27); fillStroke(g, '#545a3b', '#14150f', 0.6);
  for (const [x, y] of [[-6.5, -8], [0.5, -8], [-6.5, 0], [0.5, 0], [-6.5, 8], [0.5, 8]]) {
    g.beginPath(); g.rect(x, y, 6, 7); fillStroke(g, cargo, '#1b1d1a', 0.5);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + 3, 6, 1);
  }
  hazardStripe(g, -8, 16, 16, 5);
}
// Hailstorm: a six-wheeled truck under a turning rocket pod
function drawHailBase(g) {
  both(s => { for (const y of [-12, 2, 12]) { g.beginPath(); g.roundRect(s * 9 - 2.5, y - 3.5, 5, 7, 1.5); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.5); } });
  g.beginPath(); g.roundRect(-8, -22, 16, 10, 2); fillStroke(g, '#4a4e33', '#14150f', 0.6);
  g.fillStyle = '#2c444c'; g.fillRect(-6, -21, 12, 2.5);
  g.beginPath(); g.roundRect(-9, -11, 18, 31, 1.5); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#3e4a2c', '#5c6b3c', '#3e4a2c']), '#14150f', 0.7);
  g.fillStyle = EN_RED; g.fillRect(-9, 16, 18, 2);
}
function drawHailPod(g) {
  g.beginPath(); g.roundRect(-8, -12, 16, 20, 1.5); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#383a35', '#5c5d55', '#383a35']), '#0e0f0d', 0.8);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(-4.5 + i * 4.5, -8.5 + j * 4.5, 1.6, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-8, 2, 16, 2);
  g.fillStyle = '#1b1d1a'; g.fillRect(-3, 8, 6, 4);
}
// one span of the viaduct deck (they run north-south)
function drawSpan(g) {
  const h = SB_SPAN / 2;
  g.fillStyle = '#717068'; g.fillRect(-20, -h, 40, SB_SPAN);
  g.fillStyle = '#3e3a33'; g.fillRect(-12, -h, 24, SB_SPAN);
  g.save(); g.setLineDash([8, 8]); g.strokeStyle = 'rgba(199,154,46,0.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -h); g.lineTo(0, h); g.stroke(); g.restore();
  both(s => {
    g.fillStyle = '#a09c8d'; g.fillRect(s * 17 - 2, -h, 4, SB_SPAN);
    g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = -h + 3; y < h; y += 8) g.fillRect(s * 17 - 2, y, 4, 1.5);
  });
  g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1; g.strokeRect(-20, -h, 40, SB_SPAN);
}
// Vulture: heavy twin-engine fighter, armored, twin tails
function drawVulture(g) {
  const skin = linGrad(g, -30, 0, 30, 0, ['#344126', '#5c6b3c', '#8c935a', '#5c6b3c', '#344126']);
  both(s => {
    polyS(g, [[7, -6], [34, 10], [34, 16], [26, 17], [9, 12]], s); fillStroke(g, skin, '#1d2616', 0.9);
    polyS(g, [[5, 18], [17, 26], [17, 31], [5, 29]], s); fillStroke(g, skin, '#1d2616', 0.8);
    g.beginPath(); g.roundRect(s * 12 - 4.5, -15, 9, 33, 3); fillStroke(g, '#525e36', '#1d2616', 0.8);
    g.fillStyle = '#1b1d1a'; g.fillRect(s * 12 - 3, 16, 6, 3);
    g.fillStyle = EN_RED; g.fillRect(s > 0 ? 28 : -32, 11, 4, 4);
  });
  symPath(g, [[0, -31], [4, -25], [6, -8], [6, 26], [3, 31], [0, 31]]);
  fillStroke(g, skin, '#1d2616', 1);
  g.fillStyle = '#2c444c'; g.fillRect(-3, -23, 6, 8);
  g.fillStyle = '#8fb8c9'; g.fillRect(-2, -22, 1.5, 3);
  g.fillStyle = EN_RED; g.fillRect(-6, 4, 12, 2.4);
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 3 - 1, -33, 2, 6); });
}
// The Bastion: a curtain wall across the pass, two gun casemates, and the
// keep with its gate in the middle. Centred on the keep; the face is south.
function drawBastion(g) {
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(-300, 26, 600, 18); g.fillRect(-40, 46, 98, 12);
  for (const x of [-150, 150]) g.fillRect(x - 20, 36, 56, 10);
  // the curtain wall, with a walkway along the top
  g.beginPath(); g.rect(-306, -26, 612, 52); fillStroke(g, linGrad(g, 0, -26, 0, 26, ['#88867b', '#717068', '#494b44']), '#1b1d1a', 1.2);
  g.fillStyle = '#5c5d55'; g.fillRect(-306, -20, 612, 11);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = -300; x < 300; x += 40) g.fillRect(x, -26, 2, 52);
  g.fillStyle = '#a09c8d'; for (let x = -298; x < 300; x += 16) g.fillRect(x, 20, 9, 5);
  // rock where it's keyed into the cliffs
  both(s => {
    g.beginPath(); g.moveTo(s * 312, -44); g.lineTo(s * 276, -34); g.lineTo(s * 266, -4); g.lineTo(s * 280, 30); g.lineTo(s * 314, 46); g.closePath();
    fillStroke(g, '#4f3b2a', '#2a2018', 1);
  });
  // casemates for the big guns
  both(s => {
    g.beginPath(); g.roundRect(s * 150 - 28, -8, 56, 42, 6); fillStroke(g, linGrad(g, 0, -8, 0, 34, ['#88867b', '#5c5d55']), '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; g.fillRect(s * 150 - 15, 27, 30, 6);
    hazardStripe(g, s * 150 - 28, -8, 56, 4);
  });
  // the keep
  g.beginPath(); g.rect(-48, -54, 96, 100); fillStroke(g, linGrad(g, -48, 0, 48, 0, ['#5c5d55', '#a09c8d', '#88867b', '#494b44']), '#1b1d1a', 1.4);
  g.fillStyle = '#383a35'; g.fillRect(-38, -44, 76, 50);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (let y = -36; y < 6; y += 8) { g.beginPath(); g.moveTo(-38, y); g.lineTo(38, y); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-38, -50, 76, 4);
  g.fillStyle = '#c79a2e'; for (const x of [-30, -18, 18, 30]) g.fillRect(x - 2, 11, 4, 3);
  // the gate: armored doors under a hazard lintel
  g.fillStyle = '#0e0f0d'; g.fillRect(-22, 18, 44, 28);
  g.fillStyle = '#383a35'; g.fillRect(-20, 22, 19, 24); g.fillRect(1, 22, 19, 24);
  hazardStripe(g, -22, 17, 44, 5);
}
function drawBastionGun(g) {
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 5 - 2, -38, 4, 26); g.fillStyle = '#0e0f0d'; g.fillRect(s * 5 - 2.5, -39, 5, 3); });
  g.beginPath(); g.roundRect(-14, -14, 28, 26, 5); fillStroke(g, linGrad(g, -14, 0, 14, 0, ['#494b44', '#88867b', '#5c5d55', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = EN_RED; g.fillRect(-14, 4, 28, 3);
  g.fillStyle = '#2a2b26'; g.fillRect(-5, -6, 10, 6);
}
function drawBastionSilo(g) {
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  g.beginPath(); g.arc(0, 0, 8, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.8);
  g.fillStyle = '#717068'; g.fillRect(-7, -1, 14, 2);
  g.fillStyle = '#e3c24e'; for (const a of [0.4, 2.0, 3.6, 5.2]) g.fillRect(Math.cos(a) * 9.5 - 1, Math.sin(a) * 9.5 - 1, 2, 2);
}

function buildSwitchbackSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.mcarrier = P(26, 50, g => drawMunitionsCarrier(g, CARGO_MAIN));
  SPR.scarrier = P(26, 50, g => drawMunitionsCarrier(g, CARGO_SPECIAL));
  SPR.hailBase = P(24, 48, drawHailBase);
  SPR.hailPod = P(20, 30, drawHailPod);
  SPR.span = P(44, SB_SPAN + 4, drawSpan);
  SPR.vulture = P(74, 68, drawVulture);
  SPR.bastion = P(640, 124, drawBastion);
  SPR.bastionGun = P(34, 82, drawBastionGun);
  SPR.bastionSilo = P(26, 26, drawBastionSilo);
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  // munitions carriers: light, cook off, and drop their crate
  mcarrier: { spr: 'mcarrier', hp: 30, r: 14, score: 250, credits: 60, size: 24, sh: 3, wreck: 18, chain: 46, chainDmg: 8, cargo: 'ammoMain', onKill: dropCargo },
  scarrier: { spr: 'scarrier', hp: 30, r: 14, score: 250, credits: 60, size: 24, sh: 3, wreck: 18, chain: 46, chainDmg: 8, cargo: 'ammoSpecial', onKill: dropCargo },
  // Hailstorm rocket truck: ripples rockets that burst around where you were
  hailstorm: { spr: 'hailBase', turret: 'hailPod', hp: 44, r: 16, score: 700, credits: 150, size: 26, sh: 3, turn: 1.4, wreck: 20, ml: 12, fire: fireHailstorm },
  span: { spr: 'span', hp: 110, rect: [20, 34], score: 800, credits: 140, size: 40, sh: 0, onKill: spanDown },
  // cargo planes parked at Rook: their load spills when they burn
  parkedM: { spr: 'haulerM', hp: 60, rect: [36, 46], score: 700, credits: 110, size: 50, sh: 6, wreck: 44, cargo: 'ammoMain', onKill: dropCargo },
  parkedC: { spr: 'haulerC', hp: 60, rect: [36, 46], score: 700, credits: 110, size: 50, sh: 6, wreck: 44, cargo: 'credits', onKill: dropCargo },
  parkedS: { spr: 'haulerS', hp: 60, rect: [36, 46], score: 700, credits: 110, size: 50, sh: 6, wreck: 44, cargo: 'ammoSpecial', onKill: dropCargo },
  // the Bastion and what's mounted on it
  bastion: { spr: 'bastion', hp: 520, rect: [44, 40], score: 10000, credits: 1600, size: 90, sh: 0, update: updateBastion, onKill: bastionDown },
  bgun: { spr: null, turret: 'bastionGun', hp: 150, r: 18, score: 1500, credits: 200, size: 30, turn: 1.3, ml: 30, fire: fireBastionGun },
  bflak: { spr: null, turret: 'flakTurret', hp: 55, r: 13, score: 600, credits: 80, size: 22, turn: 2.6, fire: fireBastionFlak },
  bsilo: { spr: 'bastionSilo', hp: 80, r: 14, score: 800, credits: 110, size: 26, update: updateSilo },
});
for (const k of ['bastion', 'bgun', 'bflak', 'bsilo']) BOSS_PARTS.add(k);

AIR_TYPES.vulture = {
  spr: 'vulture', hp: 70, r: 24, score: 1200, credits: 220, size: 40, faceDown: true, big: true, fire: fireVulture,
  hull: [[0, -31], [6, -8], [34, 10], [34, 16], [17, 31], [0, 31]],
};
// a pair (or one) of Vultures: in, a long strafing hold, out
WAVE_TYPES.vulture = (w, at) => {
  w.xs.forEach((x, i) => at(i * 0.7, () => spawnAir('vulture', Paths.hover(x, 175 + (i % 2) * 45, 6.5, 80), { fireT: 1.0 + i * 0.6, drop: i === 0 ? w.drop || null : null })));
};

function dropCargo(o) {
  spawnPickup(o.def.cargo, o.sx, o.sy);
  for (let k = 0; k < 3; k++) Game.later(0.1 + k * 0.12, () => explosion(o.sx + rand(-12, 12), o.sy + rand(-14, 14), rand(10, 16), { ground: true }));
}

function fireHailstorm(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.ripple > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.ripple--; o.burstT = 0.16; o.muzzle = 0.08;
      const bx = o.tx + dirX(o.trot) * 10, by = o.ty + dirY(o.trot) * 10;
      const [tx, ty] = o.aimPt;
      flakShell(bx, by, tx + rand(-75, 75), ty + rand(-60, 60), 280, 6);
      smokePuff(bx, by, 7, { alpha: 0.5 });
      if (o.ripple === 3) Sfx.missile();
    }
  } else if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.3 && o.sy < H * 0.6) {
    // a beat of warning (the pod glows), then four rockets
    o.ripple = 4; o.burstT = 0.55; o.muzzle = 0.55;
    o.fireT = rand(5.6, 6.8) / G.diff;
    o.aimPt = [p.x, p.y];
    // (each launcher's first salvo may get a call from Tinker)
    if (!o.called) { o.called = true; callout('hail', 2.2); }
  }
}

function fireVulture(e) {
  const diff = Game.diff, p = Game.player;
  e.volley++;
  const k = e.volley % 3;
  if (k === 1) {
    e.fireT = 1.5 / diff;
    flakShell(e.x, e.y + 24, p.x, p.y, 240, 8);
    Sfx.cannon();
  } else if (k === 2) {
    e.fireT = 1.3 / diff;
    for (const s of [-1, 1]) eFan(e.x + s * 16, e.y + 16, aimFrom(e.x + s * 16, e.y), 3, 0.16, 250, SPR.bOrange, 6);
    Sfx.eshot();
  } else {
    e.fireT = 2.0 / diff;
    for (const s of [-1, 1]) launchMissile(e.x + s * 22, e.y + 8, Math.PI + s * 0.4);
  }
}

// A span comes down: a gap in the deck, and anything on it falls.
function spanDown(o) {
  const G = Game, m = G.map, h = SB_SPAN / 2;
  o.dead = true;
  m.gaps.push([o.d - h, o.d + h]);
  for (let k = 0; k < 5; k++) G.later(k * 0.1, () => explosion(o.sx + rand(-14, 14), o.sy + rand(-h, h), rand(20, 32), { ground: true }));
  smokePuff(o.sx, o.sy, 18, { alpha: 0.5 });
  Terrain.decal(o.x, o.d, h + 16, (g, x, y) => {
    const R = makeRng(hashSeed(o.d | 0, 5));
    g.fillStyle = '#2a2018'; g.fillRect(x - 22, y - h + 6, 44, SB_SPAN - 12);
    g.fillStyle = 'rgba(14,10,6,0.7)'; g.fillRect(x - 16, y - h + 10, 32, SB_SPAN - 20);
    // ragged ends where the deck snapped
    g.fillStyle = '#5c574e';
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) g.fillRect(x - 20 + i * 7, y + e * (h - 8) - (e < 0 ? 0 : 4) + R.range(-3, 3), 6, R.range(3, 7));
    g.fillStyle = 'rgba(160,156,141,0.6)';
    for (let i = 0; i < 8; i++) g.fillRect(x + R.range(-18, 18), y + R.range(-h + 12, h - 12), 3, 2);
  });
  G.shake(8);
  if (!G.flags.spanTalk) { G.flags.spanTalk = true; G.say('bram', "That's a span in the river! Nothing's driving over that for a while.", 'chatter'); }
  return false;
}

// ---------------------------------------------------------------------------
// The Bastion. It comes into view at the head of the pass and the scroll
// stops: the Shrikes hover in front of the wall. The keep is armored while
// either casemate gun stands; after that the gatehouse fights back too.
// Every few seconds the gate opens and a sortie drives out down the road:
// tanks, and a munitions carrier with a crate to steal.
// ---------------------------------------------------------------------------
const FORT_HOLD_Y = 215;
const BASTION_PARTS = [
  ['bgun', -150, -18], ['bgun', 150, -18],
  ['bflak', -236, 8], ['bflak', -76, 12], ['bflak', 76, 12], ['bflak', 236, 8],
  ['bsilo', -112, 44], ['bsilo', 112, 44],
];

function spawnBastion(G) {
  const o = makeGround('bastion', 300, SZ.FORT, { vstate: 'approach', active: true, deck: true, armored: true, tag: 'bastion', holdT: 0, fanT: 2, sortieT: 5, vol: 0, sorties: 0 });
  o.parts = BASTION_PARTS.map(([kd, ox, od]) => makeGround(kd, 300 + ox, SZ.FORT + od, { parent: o, offX: ox, offD: od, anyDir: true, active: true, fireT: rand(1.5, 3) }));
  G.ground.push(o, ...o.parts);
  G.bastion = o;
}

function updateBastion(o, dt) {
  const G = Game, p = G.player;
  const guns = o.parts.reduce((n, q) => n + (q.kind === 'bgun' && !q.dead ? 1 : 0), 0);
  o.deck = o.armored = guns > 0;
  o.sx = o.x; o.sy = groundY(o.d);
  if (o.vstate === 'approach') {
    // the scroll eases to a stop with the wall near the top of the screen
    if (o.sy >= FORT_HOLD_Y - 80) {
      o.vstate = 'hold'; o.holdT = 0; bossEngage();
      G.targetScroll = 0;
      G.say('enemy', 'Bastion to all guns: the intruders are in the pass. Open fire!', 'chatter');
      G.later(7, () => G.say('tinker', "Those two casemates are what keeps the keep buttoned up, Lead. Knock them out and the gatehouse is open.", 'chatter'));
      bastionEscorts(G);
    }
  } else {
    o.holdT += dt;
    if (!o.deck && !o.opened) {
      o.opened = true;
      G.say('control', "Both casemates are down! The keep's armor is off. Hit the gatehouse, Kestrel!", 'chatter');
    }
    if (p.alive && G.state === 'play') {
      o.sortieT -= dt;
      if (o.sortieT <= 0) { o.sortieT = rand(12, 14); bastionSortie(o); }
      if (!o.deck) {
        // the gatehouse: fans of rounds, and every third volley a pair of flak shells
        o.fanT -= dt;
        if (o.fanT <= 0) {
          o.fanT = 1.9 / G.diff; o.vol++;
          const gx = o.sx, gy = o.sy + 46;
          if (o.vol % 3) eFan(gx, gy, aimFrom(gx, gy), 9, 1.3, 170, SPR.bPink, 7);
          else for (const s of [-1, 1]) flakShell(gx + s * 24, gy, p.x + s * 70, p.y - 20, 260, 8);
          Sfx.cannon();
        }
      }
    }
    if (!o.deck && chance(dt * 8)) smokePuff(o.sx + rand(-30, 30), o.sy + rand(-40, 20), rand(7, 12), { layer: 'low', alpha: 0.5 });
  }
  return false;
}

// the gate opens and a sortie drives out: a munitions carrier and tanks
function bastionSortie(o) {
  const G = Game, d = o.d - 50;
  o.sorties++;
  let lead = o.sorties % 2 ? (o.sorties % 4 === 1 ? 'mcarrier' : 'scarrier') : 'truck';
  if (lead !== 'truck' && !bossCrateOk(lead === 'mcarrier' ? 'ammoMain' : 'ammoSpecial')) lead = 'truck';
  const kinds = [lead, 'tank', o.sorties % 3 === 0 ? 'htank' : 'tank'];
  kinds.forEach((k, i) => G.later(i * 1.2, () => {
    if (o.dead || G.state !== 'play') return;
    G.ground.push(makeGround(k, G.map.roadX(d), d, { road: true, dir: -1, speed: 24, lane: i % 2 ? 7 : -7, active: true, rot: Math.PI }));
  }));
  if (o.sorties === 1 && lead !== 'truck') G.later(1.5, () => G.say('bram', "Gate's open, and that's a munitions carrier coming out! Grab its crate, Lead.", 'chatter'));
}

function fireBastionGun(o, dt, aim) {
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.2;
  const bx = o.tx + dirX(o.trot) * 30, by = o.ty + dirY(o.trot) * 30;
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.2; o.muzzle = 0.1;
      eShot(bx, by, o.trot + rand(-0.06, 0.06), 210, SPR.bRed, 10, 6);
      Sfx.cannon();
    }
  } else if (o.fireT <= 0 && aligned) {
    o.burst = 3; o.burstT = 0; o.fireT = rand(2.4, 3.0) / Game.diff;
  }
}

function fireBastionFlak(o, dt, aim) {
  const p = Game.player;
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.3) {
    o.fireT = rand(3.6, 4.6) / Game.diff; o.muzzle = 0.1;
    flakShell(o.tx + dirX(o.trot) * 16, o.ty + dirY(o.trot) * 16, p.x + rand(-30, 30), p.y + rand(-20, 20), 250, 8);
    Sfx.cannon();
  }
}

function updateSilo(o, dt) {
  const G = Game, b = o.parent;
  if (!b || b.vstate !== 'hold' || !G.player.alive || G.state !== 'play') return;
  o.fireT -= dt;
  if (o.fireT <= 0) {
    o.fireT = rand(5.2, 6.2) / G.diff;
    for (const s of [-1, 1]) launchMissile(o.sx + s * 6, o.sy, Math.PI + s * 0.7);
    smokePuff(o.sx, o.sy, 10, { alpha: 0.5 });
  }
}

function bastionEscorts(G) {
  const seq = [
    { type: 'vulture', xs: [160, 440] }, { type: 'cross', left: true, n: 5 }, { type: 'hover', xs: [150, 450], drop: 'repair' },
    { type: 'transport', x: 300, drop: 'ammoMain' }, { type: 'lancer', xs: [140, 460] }, { type: 'uturn', left: false, n: 5 },
    { type: 'transport', x: 200, drop: 'ammoSpecial' },
  ];
  let i = 0;
  const next = () => {
    const b = G.bastion;
    if (!b || b.dead || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(13, next);
  };
  G.later(9, next);
}

function bastionDown(o) {
  const G = Game;
  G.eBullets.length = 0;
  for (let k = 0; k < 12; k++) G.later(k * 0.16, () => explosion(o.sx + rand(-280, 280), o.sy + rand(-30, 30), rand(30, 50), { ground: true }));
  for (let k = 0; k < 5; k++) G.later(0.2 + k * 0.12, () => explosion(o.sx + rand(-30, 30), o.sy + rand(-40, 30), rand(40, 60), { ground: true }));
  // what's left of the wall stays on the ground, blackened
  Terrain.decal(o.x, o.d, 330, decalWreck(SPR.bastion, 0, 70));
  for (let k = 0; k < 4; k++) G.smokers.push({ x: o.x + rand(-250, 250), d: o.d + rand(-20, 20), t: 14, rate: 0.06, size: 18, cd: 0 });
  G.whiteout = 0.6; G.shake(22);
  G.later(1.8, () => G.onBossKilled());
}

function bastionBar(G) {
  const o = G.bastion;
  if (!o || o.dead || o.sy < -120) return null;
  const parts = [o, ...o.parts];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  const guns = o.parts.filter(q => q.kind === 'bgun' && !q.dead).length;
  return ['THE BASTION', hp / max, guns ? `CASEMATES ${guns}` : 'KEEP EXPOSED'];
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls, so nothing that shoots comes into view
// while one is on the radio: no emplacements at 830-2200, 4500-5100,
// 8800-9350, 11300-11850, 15400-15900 or 21100-21650.
// ---------------------------------------------------------------------------
function placeSwitchback(m, seed) {
  const R = makeRng(seed ^ 0x3c6ef372);
  const { add, reserve, place, finish } = groundPlacer(m);
  const lulls = [[830, 2200], [4500, 5100], [8800, 9350], [11300, 11850], [15400, 15900], [21100, 21650]];
  const quiet = d => lulls.some(([a, b]) => d > a && d < b);
  const side = (d, lo, hi) => clamp(m.roadX(d) + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi) * Math.hypot(1, m.roadDX(d)), 40, W - 40);

  // convoys driving south down the high road, carriers among them
  const convoy = (d0, kinds, speed = 13) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 52, { road: true, dir: -1, speed, lane: i % 2 ? 5 : -5, tag: 'convoy' }));
  convoy(1950, ['truck', 'mcarrier', 'truck', 'scarrier'], 11);   // in view while Bram explains the crates
  convoy(2700, ['tank', 'truck', 'tank', 'truck', 'tank']);
  convoy(3500, ['flak', 'tank', 'truck', 'tank']);
  convoy(5600, ['tank', 'hailstorm', 'truck', 'tank']);
  convoy(6650, ['htank', 'truck', 'tank', 'truck']);
  convoy(7650, ['tank', 'hailstorm', 'truck', 'flak']);
  convoy(10250, ['tank', 'truck', 'truck', 'tank']);              // heading for the viaduct
  convoy(12650, ['truck', 'truck', 'truck']);
  convoy(13750, ['tank', 'truck', 'tank']);
  convoy(16300, ['htank', 'truck', 'tank', 'hailstorm', 'truck']);
  convoy(17300, ['tank', 'scarrier', 'flak', 'tank']);
  convoy(18300, ['htank', 'hailstorm', 'truck', 'htank']);
  convoy(19300, ['tank', 'truck', 'tank', 'truck']);
  convoy(20250, ['flak', 'mcarrier', 'tank']);
  convoy(22300, ['htank', 'truck', 'tank']);
  convoy(23300, ['tank', 'truck', 'htank', 'hailstorm']);

  // the foothills: gun pits along the road
  for (let d = 2300; d < 4400; d += R.range(260, 360)) {
    if (!quiet(d)) place(R.chance(0.3) ? 'bunker' : 'aa', side(d, 85, 170), d);
  }
  // the escarpment: rocket trucks parked on the outside of the bends
  for (let k = 0; k < 10; k++) {
    const d = SZ.ESC0 + 190 + 380 * k;
    if (d > SZ.ESC1 - 50 || quiet(d)) continue;
    const out = Math.sign(m.roadX(d) - 300) || 1;
    if (k % 2 === 0) place('hailstorm', clamp(m.roadX(d) + out * 60, 40, W - 40), d, { trot: Math.PI });
    else place(R.chance(0.5) ? 'aa' : 'flak', clamp(m.roadX(d) - out * 140, 40, W - 40), d);
  }
  place('sam', 60, SZ.ESC0 + 2100); place('sam', 540, SZ.ESC1 - 300);

  // the gorge: flak towers either side of the viaduct, guns on the north rim
  const V = m.viaduct;
  for (const x of [205, 395]) place('ftower', x, m.gorgeD(x) - GORGE_HALF - 52);
  for (const x of [120, 470]) place('aa', x, m.gorgeD(x) + GORGE_HALF + 40);
  place('sam', 560, m.gorgeD(560) + GORGE_HALF + 120);
  V.spans.forEach(d => { add('span', V.x, d, { tag: 'viaduct', trot: 0 }); reserve(V.x, d, 30); });

  // Rook airstrip: cargo planes on the apron, carriers beside them,
  // fuel, a tower and the hangars; guns round the edge
  const S = m.strip, ap = S.apron;
  for (let i = 0; i < 5; i++) {
    const d = ap.d0 + 120 + i * ((ap.d1 - ap.d0 - 200) / 4);
    // parked side-on, nose to the taxiway
    add(i === 2 ? 'parkedM' : 'parkedC', 322, d, { tag: 'strip', rot: Math.PI / 2 }); reserve(322, d, 58);
    if (i % 2 === 0) { add('fuel', 268, d + 70, { tag: 'strip' }); reserve(268, d + 70, 16); }
  }
  for (const d of [ap.d0 - 60, ap.d1 + 70]) place('hangar', 310, d, { tag: 'strip' });
  place('tower', 535, (ap.d0 + ap.d1) / 2 + 30, { tag: 'strip' });
  for (const d of [S.rw.d0 + 200, S.rw.d0 + 260, S.rw.d0 + 320]) place('fuel', 525, d, { tag: 'strip' });
  for (const [x, d] of [[520, S.rw.d0 + 700], [215, S.rw.d0 + 1000], [530, S.rw.d1 - 500], [215, S.rw.d1 - 150]]) place('aa', x, d);
  place('sam', 540, S.rw.d0 + 1300); place('sam', 60, S.rw.d1 - 600);

  // the high road: emplacements, rocket trucks, a few SAMs
  for (let d = 15950; d < 20700; d += R.range(240, 340)) {
    if (quiet(d)) continue;
    const r = R();
    place(r < 0.2 ? 'hailstorm' : r < 0.45 ? 'flak' : r < 0.6 ? 'bunker' : 'aa', side(d, 90, 190), d);
  }
  for (const d of [16800, 18600, 20300]) place('sam', R.chance(0.5) ? 55 : 545, d);

  // Hagen Pass: guns on the ledges at the foot of each cliff
  for (let d = 21750; d < 24300; d += R.range(230, 300)) {
    const left = R.chance(0.5), x = left ? m.passL(d) + 46 : m.passR(d) - 46;
    const r = R();
    place(r < 0.25 ? 'hailstorm' : r < 0.6 ? 'bunker' : r < 0.85 ? 'ftower' : 'flak', x, d, { tag: 'pass' });
  }
  place('sam', 300, 23950, { tag: 'pass' });
  return finish();
}

// ---------------------------------------------------------------------------
// Script. Ally briefings sit in the lulls above; chatter can land mid-fight.
// Supply transports come through about every 2,500 units, with no objective
// attached: they're simply where the ammunition is.
// ---------------------------------------------------------------------------
function switchbackScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the Kessel foothills
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel flight, Harrow Control. That road is the Vossberg high road, their last supply line to the front. Follow it all the way to Hagen Pass.");
  brief(60, 'bram', "It's a long haul, so listen. Their munitions carriers have hazard stripes. Blue crates are missiles, orange are bombs, gold is their payroll. Kill one and the crate's yours.");
  chat(1450, 'tinker', "Two of us this time, Lead. I've got your left. Save some for me.");
  wave(1500, { type: 'column', x: 160, n: 4 });
  wave(1800, { type: 'uturn', left: true, n: 5 });
  wave(2150, { type: 'hover', xs: [160, 440], drop: 'repair' });
  wave(2500, { type: 'transport', x: 200, drift: 3, drop: 'credits', escorts: true });
  chat(2550, 'enemy', 'Convoy Seven to Rook: intruders on the high road! Send cover!');
  wave(2850, { type: 'sine', x: 300, n: 5 });
  wave(3150, { type: 'lancer', xs: [180, 420] });
  wave(3450, { type: 'cross', left: false, n: 5 });

  // --- the Brannock escarpment
  brief(3700, 'tinker', "Road climbs the Brannock escarpment from here, Lead. Switchbacks all the way up, and they've parked rocket trucks on the bends.");
  wave(4450, { type: 'column', x: 440, n: 4 });
  chat(4700, 'enemy', 'Hailstorm battery, enemy jets in grid four. Saturate the grid!');
  wave(4850, { type: 'hover', xs: [180, 420] });
  wave(5250, { type: 'uturn', left: false, n: 5 });
  wave(5600, { type: 'transport', x: 420, drift: -3, drop: 'credits' });
  wave(5900, { type: 'lancer', xs: [150, 450] });
  wave(6300, { type: 'bomber', x: 300, escorts: true, drop: 'repair' });
  wave(6700, { type: 'sine', x: 200, n: 5 });
  wave(7000, { type: 'hover', xs: [130, 470], drop: 'repair' });
  wave(7300, { type: 'column', x: 250, n: 4 });
  wave(7550, { type: 'cross', left: true, n: 5 });
  chat(7700, 'bram', "Make every round count, Lead. Crates are thin on the ground, and you'll want ammo left for the pass.");

  // --- the Brannock gorge
  brief(8000, 'varga', 'Brannock gorge ahead. The high road crosses it on a stone viaduct. Drop all three spans and nothing crosses for a month.');
  wave(8650, { type: 'column', x: 150, n: 4 });
  chat(9000, 'enemy', 'Viaduct guard, wake up! Intruders over the gorge!');
  wave(9300, { type: 'uturn', left: true, n: 5 });
  wave(9650, { type: 'hover', xs: [200, 400] });
  wave(9950, { type: 'bomber', x: 200, drop: 'repair' });
  wave(10150, { type: 'cross', left: false, n: 4 });

  // --- Rook airstrip
  brief(10500, 'control', "Rook airstrip is on the plateau past the gorge. Their airlift lands there. Wreck the strip and anything parked on it.");
  chat(11050, 'tinker', "Heavy contact, Lead! Twin engines. They call them Vultures. Armored, and they throw flak.");
  wave(11200, { type: 'vulture', xs: [200, 400] });
  wave(12100, { type: 'column', x: 300, n: 5 });
  wave(12500, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(12900, { type: 'lancer', xs: [200, 400] });
  wave(13200, { type: 'transport', x: 150, drop: 'credits', escorts: true });
  wave(13500, { type: 'uturn', left: false, n: 5 });
  wave(13800, { type: 'vulture', xs: [450] });
  wave(14100, { type: 'sine', x: 400, n: 5 });

  // --- the high road
  brief(14600, 'varga', "That's their airlift grounded. Now the high road. Everything they have left is on it, heading for the pass.");
  wave(15300, { type: 'cross', left: true, n: 5 });
  wave(15700, { type: 'hover', xs: [170, 430] });
  wave(16100, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(16400, { type: 'vulture', xs: [160, 440], drop: 'repair' });
  chat(16600, 'enemy', 'All convoys, close up and keep moving! Hagen will cover you!');
  wave(16900, { type: 'column', x: 200, n: 4 });
  wave(17000, { type: 'column', x: 400, n: 4 });
  wave(17400, { type: 'bomber', x: 400, escorts: true, drop: 'repair' });
  wave(17900, { type: 'lancer', xs: [150, 450] });
  wave(18500, { type: 'uturn', left: true, n: 5 });
  wave(18900, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(19200, { type: 'hover', xs: [140, 460], drop: 'repair' });
  wave(19600, { type: 'sine', x: 250, n: 5 });
  wave(19900, { type: 'cross', left: false, n: 5 });
  chat(20050, 'tinker', "Ammo check, Lead. If you're light, grab what you can before the pass.");

  // --- Hagen Pass
  brief(20300, 'control', "Hagen Pass. The road runs under the Bastion, a fortress wall right across the pass. Clear the approaches, Kestrel.");
  wave(21000, { type: 'column', x: 300, n: 5 });
  wave(21400, { type: 'cross', left: true, n: 4 });
  wave(21800, { type: 'vulture', xs: [180, 420], drop: 'repair' });
  chat(22000, 'enemy', 'Bastion to Hagen batteries: they are in the pass. Every gun!');
  wave(22300, { type: 'hover', xs: [200, 400], drop: 'repair' });
  wave(22700, { type: 'lancer', xs: [160, 440] });
  wave(23000, { type: 'transport', x: 200, drop: 'credits' });
  wave(23300, { type: 'uturn', left: false, n: 5 });
  wave(23600, { type: 'bomber', x: 300, drop: 'repair' });
  brief(23800, 'tinker', "There it is, Lead. The Bastion. Wall to wall across the pass, and every gun on it is turning our way.");
  S.push({ d: SZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const SWITCHBACK_OBJECTIVES = [
  { id: 'convoy', label: 'Break the convoys on the high road', bonus: 300, frac: 0.5 },
  { id: 'viaduct', label: 'Drop the Brannock viaduct', bonus: 250 },
  { id: 'strip', label: 'Wreck Rook airstrip', bonus: 250, frac: 0.5 },
  { id: 'pass', label: 'Silence the guns in Hagen Pass', bonus: 250, frac: 0.6 },
  { id: 'bastion', label: 'Breach the Bastion', bonus: 900, hidden: true, total: 1 },
];

const SWITCHBACK_ZONES = [
  [0, 'Kessel foothills'], [SZ.ESC0 - 200, 'Brannock escarpment'], [SZ.GORGE - 500, 'Brannock gorge'],
  [SZ.STRIP0 - 400, 'Rook airstrip'], [SZ.STRIP1 + 300, 'The high road'], [SZ.PASS0, 'Hagen Pass'],
];

function switchbackInit(G) {
  G.bastion = null;
  wingInit(G);
}
// anything driving onto a dropped span goes into the gorge
function switchbackUpdate(G) {
  const gaps = G.map.gaps;
  if (!gaps.length) return;
  for (const o of G.ground) {
    if (o.road && !o.dead && gaps.some(([a, b]) => o.d > a && o.d < b)) killGround(o);
  }
}
function switchbackStartBoss(G) {
  G.showBanner('WARNING', 'Fortress at the head of the pass', 3, PC.redHi);
  spawnBastion(G);
  G.later(1.6, () => G.say('control', "That's the Bastion! The casemate guns keep the keep's armor up. Kill them, then breach the gatehouse.", 'brief'));
}
