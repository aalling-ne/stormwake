'use strict';
// ---------------------------------------------------------------------------
// Operation Anvil (Act II): a strike deep behind the Kessel line.
// Ashfield scrubland and the Kessel road, the Corran dam and reservoir, the
// highland heavy tank laager, the Kessel rail yard, and the armored train
// Juggernaut on the main line. Map, painter, placement, script and the train.
// ---------------------------------------------------------------------------

const AZ = {
  DAM: 4900,                // Corran dam, downstream face
  RES1: 6400,               // north end of the reservoir
  RAIL0: 6250,              // the Kessel main line comes in from the west
  LAAGER: 7350,             // heavy tank laager in the highlands
  YARD: 9800, YARD1: 11700, // Kessel rail yard
  BOSS: 12200,              // the Juggernaut pulls out
  GEN_END: 34000,
};

const ANVIL_STOPS = [
  [-1e9, [124, 104, 70]],
  [AZ.DAM - 1600, [120, 102, 70]],
  [AZ.DAM - 300, [106, 98, 72]],
  [AZ.RES1 + 100, [106, 98, 72]],
  [AZ.RES1 + 700, [114, 98, 70]],
  [AZ.YARD - 400, [108, 96, 70]],
  [AZ.YARD + 150, [84, 80, 70]],
  [AZ.YARD1 - 150, [84, 80, 70]],
  [AZ.YARD1 + 500, [112, 98, 70]],
  [1e9, [112, 98, 70]],
];
const SCRUB_COLS = [['#3b4a2a', '#4c5a32'], ['#424f2e', '#5c6b3c'], ['#4f3b2a', '#664c34'], ['#344126', '#46572f']];

// ---------------------------------------------------------------------------
function generateAnvil(seed) {
  const R = makeRng(seed ^ 0x2c1b3c6d);
  const m = { seed, stops: ANVIL_STOPS, paint: paintAnvil };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;

  // the Kessel road winds up the Ashfield, then keeps to the east bank
  const west = d => 340 + 88 * Math.sin(d * 0.00105 + p1) + 24 * Math.sin(d * 0.0034 + 1.3);
  const east = d => 516 + 20 * Math.sin(d * 0.0012 + p2);
  m.roadX = d => lerp(west(d), east(d), smooth(AZ.DAM - 1500, AZ.DAM - 800, d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = AZ.GEN_END;
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 16 + r;

  // spillway river below the dam, running dry into a wadi
  m.riverX = d => 150 + 26 * Math.sin((AZ.DAM - d) * 0.0045 + p0);
  m.river0 = AZ.DAM - 1300; m.wadi0 = AZ.DAM - 2700;
  m.onRiver = (x, d, pad = 0) => d < AZ.DAM && d > m.river0 && Math.abs(x - m.riverX(d)) < 20 + pad;
  // the Corran reservoir: two ragged shores pinching together to the north
  const shoreL = d => 40 + 30 * Math.sin(d * 0.0047 + p0) + 12 * Math.sin(d * 0.013 + p2);
  const shoreR = d => 420 + 20 * Math.sin(d * 0.0039 + p3) + 8 * Math.sin(d * 0.016 + p1);
  const pinch = d => Math.sqrt(Math.max(0, 1 - clamp((d - AZ.DAM) / (AZ.RES1 - AZ.DAM), 0, 1) ** 4));
  m.resC = d => (shoreL(d) + shoreR(d)) / 2;
  m.resL = d => m.resC(d) - (m.resC(d) - shoreL(d)) * pinch(d);
  m.resR = d => m.resC(d) + (shoreR(d) - m.resC(d)) * pinch(d);
  m.inRes = (x, d, pad = 0) => d > AZ.DAM + 20 && d < AZ.RES1 && x > m.resL(d) - pad && x < m.resR(d) + pad;
  m.onWater = (x, d) => m.inRes(x, d) || m.onRiver(x, d);
  m.dam = { d: AZ.DAM, x0: -40, x1: 474 };

  // the main line: in from the west, straight through the yard, then out
  // across the middle of the valley where the Juggernaut makes her run
  m.railX = d => {
    let x = 128 + 30 * Math.sin(d * 0.0011 + p1);
    x = lerp(x, 120, smooth(AZ.YARD - 500, AZ.YARD - 100, d));
    x = lerp(x, 300 + 64 * Math.sin((d - AZ.YARD1) * 0.0008), smooth(AZ.YARD1, AZ.YARD1 + 800, d));
    return lerp(-80, x, smooth(AZ.RAIL0, AZ.RAIL0 + 500, d));
  };
  m.railRot = d => Math.atan2((m.railX(d + 3) - m.railX(d - 3)) / 6, 1);
  // yard sidings fan out to the east of the main line
  m.trackX = (i, d) => m.railX(d) + i * 46 * smooth(AZ.YARD, AZ.YARD + 280, d) * (1 - smooth(AZ.YARD1 - 280, AZ.YARD1, d));
  m.inYard = (x, d, pad = 0) => d > AZ.YARD - 60 && d < AZ.YARD1 + 60 && x > m.trackX(0, d) - 36 - pad && x < m.trackX(4, d) + 36 + pad;
  m.reserved = (x, d, r) =>
    (d > AZ.RAIL0 - 100 && Math.abs(x - m.railX(d)) < 16 + r) || m.inYard(x, d, r) ||
    (d > AZ.DAM - 70 && d < AZ.DAM && x < m.dam.x1 + 10);

  // heavy tank revetments in the highlands
  m.revets = [];
  for (let i = 0; i < 6; i++) {
    const d = AZ.LAAGER + 70 + i * 170 + R.range(-20, 20);
    const lo = m.railX(d) + 80, hi = m.roadX(d) - 80;
    m.revets.push({ x: lerp(lo, hi, i % 2 ? R.range(0.55, 0.85) : R.range(0.15, 0.45)), d, a: R.range(-0.2, 0.2) });
  }

  // dry gullies across the Ashfield
  m.wadis = [];
  for (const d0 of [950 + R.range(0, 200), 2150 + R.range(0, 200), 3150 + R.range(0, 150)]) {
    const pts = [], a = R() * TAU, amp = R.range(30, 60), tilt = R.range(-0.2, 0.2);
    for (let x = -60; x <= 660; x += 12) pts.push([x, d0 + amp * Math.sin(x * 0.012 + a) + 12 * Math.sin(x * 0.05 + a * 2) + (x - 300) * tilt]);
    m.wadis.push(pts);
  }

  // mesas: flat-topped rock outcrops, big in the highlands
  m.mesas = [];
  const mesaOk = (x, d, r) => {
    for (const dd of [-r, 0, r]) {
      if (Math.abs(x - m.roadX(d + dd)) < r + 36) return false;
      if (d + dd > AZ.RAIL0 - 150 && Math.abs(x - m.railX(d + dd)) < r + 36) return false;
    }
    if (d + r > AZ.DAM - 350 && d - r < AZ.RES1 + 150) return false;
    if (d + r > AZ.YARD - 200 && d - r < AZ.YARD1 + 200) return false;
    if (m.revets.some(v => dist2(v.x, v.d, x, d) < (r + 50) ** 2)) return false;
    return m.mesas.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 24) ** 2);
  };
  for (let d = 500; d < AZ.GEN_END; d += R.range(170, 300)) {
    const high = d > AZ.RES1 && d < AZ.YARD;
    if (!high && R.chance(0.45)) continue;
    const r = high ? R.range(55, 105) : R.range(38, 72);
    for (let t = 0; t < 6; t++) {
      const x = R.range(-40, 640);
      if (mesaOk(x, d, r)) { m.mesas.push(makeBlob(R, x, d, r, 14, 0.8)); break; }
    }
  }

  // scrub and boulders
  const blocked = (x, d, r) =>
    m.onRoad(x, d, r + 2) || m.reserved(x, d, r) || m.inRes(x, d, r + 4) || m.onRiver(x, d, r + 12) ||
    (d > AZ.DAM - 70 && d < AZ.DAM + 40 && x < m.dam.x1 + 10) ||
    (d > AZ.YARD - 80 && d < AZ.YARD1 + 80 && x > m.trackX(0, d) - 40 - r && x < 480) ||
    m.revets.some(v => dist2(v.x, v.d, x, d) < (36 + r) ** 2);
  m.trees = []; m.rocks = [];
  for (let d = 0; d < AZ.GEN_END; d += R.range(30, 70)) {
    const cx = R.range(-30, W + 30), rad = R.range(18, 55);
    const wet = m.onRiver(cx, d, 70) || m.inRes(cx, d, 60);
    const n = Math.round(rad * (wet ? 0.45 : 0.2));
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3, wet ? 8 : 6.5);
      if (!blocked(x, dd, r)) m.trees.push({ x, d: dd, r, c: wet ? R.pick([0, 1, 3]) : R.int(0, 3), o: R() * TAU });
    }
    if (R.chance(0.6)) {
      const x = R.range(0, W), r = R.range(2.5, 6);
      if (!blocked(x, d, r)) m.rocks.push({ x, d, r });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.rocks.sort((a, b) => a.d - b.d);
  return m;
}

// ---------------------------------------------------------------------------
function paintAnvil(g, c) {
  const { m, d0, d1, X0, X1, near } = c;
  g.lineJoin = 'round';
  // a polyline running north, sampled only near this chunk
  const vline = (fx, a, b, step = 10) => {
    const p = new Path2D(), lo = Math.max(a, d0 - 60), hi = Math.min(b, d1 + 60);
    if (lo > hi) return null;
    for (let d = lo, first = true; d <= hi + 0.01; d += step, first = false) {
      const x = fx(Math.min(d, hi));
      if (first) p.moveTo(x, -d); else p.lineTo(x, -d);
    }
    return p;
  };

  // dry gullies
  g.lineCap = 'round';
  for (const w of m.wadis) {
    if (!w.some(([, d]) => near(d, 30))) continue;
    const p = new Path2D();
    w.forEach(([x, d], i) => (i ? p.lineTo(x, -d) : p.moveTo(x, -d)));
    g.strokeStyle = '#4f3b2a'; g.lineWidth = 18; g.stroke(p);
    g.strokeStyle = '#977650'; g.lineWidth = 10; g.stroke(p);
    g.strokeStyle = 'rgba(176,145,95,0.6)'; g.lineWidth = 3; g.stroke(p);
  }

  // spillway river below the dam, drying out into a wadi
  if (d0 < AZ.DAM + 60 && d1 > m.wadi0 - 40) {
    const dry = vline(m.riverX, m.wadi0, m.river0 + 60);
    if (dry) {
      g.strokeStyle = '#4f3b2a'; g.lineWidth = 30; g.stroke(dry);
      g.strokeStyle = '#977650'; g.lineWidth = 20; g.stroke(dry);
    }
    const wet = vline(m.riverX, m.river0, AZ.DAM + 10);
    if (wet) {
      g.strokeStyle = '#5a4a33'; g.lineWidth = 58; g.stroke(wet);
      g.strokeStyle = '#22353e'; g.lineWidth = 40; g.stroke(wet);
      g.strokeStyle = 'rgba(56,84,90,0.6)'; g.lineWidth = 18; g.stroke(wet);
      g.save(); g.setLineDash([6, 18]); g.strokeStyle = 'rgba(123,149,140,0.4)'; g.lineWidth = 2;
      g.translate(-8, 0); g.stroke(wet); g.translate(14, 9); g.stroke(wet); g.restore();
    }
  }

  // mesas
  for (const ms of m.mesas) {
    if (!near(ms.d, ms.r * 1.3)) continue;
    g.save(); g.translate(7, 9); blobPath(g, ms, 1.04); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
    blobPath(g, ms, 1.04); g.fillStyle = '#4f3b2a'; g.fill();
    blobPath(g, ms, 0.9); g.fillStyle = '#7d5f3f'; g.fill();
    blobPath(g, ms, 0.8); g.fillStyle = '#977650'; g.fill();
    blobPath(g, ms, 0.6); g.strokeStyle = 'rgba(79,59,42,0.5)'; g.lineWidth = 2; g.stroke();
    g.save(); g.translate(-3, -3); blobPath(g, ms, 0.8); g.strokeStyle = 'rgba(196,170,116,0.55)'; g.lineWidth = 2; g.stroke(); g.restore();
  }

  // the Corran reservoir
  if (d1 > AZ.DAM - 20 && d0 < AZ.RES1 + 40) {
    const a = Math.max(AZ.DAM + 10, d0 - 40), b = Math.min(AZ.RES1, d1 + 40);
    if (a < b) {
      const L = [], Rt = [];
      for (let d = a; d <= b + 0.01; d += 10) { L.push([m.resL(d), d]); Rt.push([m.resR(d), d]); }
      const water = new Path2D();
      L.forEach(([x, d], i) => (i ? water.lineTo(x, -d) : water.moveTo(x, -d)));
      for (let i = Rt.length - 1; i >= 0; i--) water.lineTo(Rt[i][0], -Rt[i][1]);
      water.closePath();
      g.strokeStyle = '#664c34'; g.lineWidth = 18; g.stroke(water);
      g.strokeStyle = '#4f3b2a'; g.lineWidth = 8; g.stroke(water);
      g.fillStyle = '#2c444c'; g.fill(water);
      g.save(); g.clip(water);
      const deep = vline(d => m.resC(d) + 30 * Math.sin(d * 0.006), AZ.DAM, AZ.RES1 - 300, 20);
      if (deep) { g.lineCap = 'round'; g.strokeStyle = 'rgba(26,40,48,0.3)'; g.lineWidth = 150; g.stroke(deep); }
      const r = makeRng(hashSeed(m.seed, c.k, 13));
      for (let i = 0; i < 60; i++) {
        const x = r.range(X0, X1), d = d0 + r() * (d1 - d0), len = r.range(8, 24);
        g.strokeStyle = `rgba(123,149,140,${r.range(0.12, 0.3)})`; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, -d); g.quadraticCurveTo(x + len / 2, -d - 3, x + len, -d); g.stroke();
      }
      g.strokeStyle = 'rgba(74,103,105,0.55)'; g.lineWidth = 30; g.stroke(water);
      g.restore();
      g.strokeStyle = 'rgba(211,203,180,0.55)'; g.lineWidth = 1.6; g.stroke(water);
    }
  }

  // the Corran dam
  const dm = m.dam;
  if (near(dm.d, 140)) {
    const x0 = dm.x0, x1 = dm.x1, dd = dm.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0, -dd + 52, x1 - x0, 8);
    const face = g.createLinearGradient(0, -dd + 52, 0, -dd);
    face.addColorStop(0, '#494b44'); face.addColorStop(1, '#88867b');
    g.fillStyle = face; g.fillRect(x0, -dd, x1 - x0, 52);
    g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1.5;
    for (let x = x0 + 30; x < x1; x += 36) { g.beginPath(); g.moveTo(x, -dd); g.lineTo(x, -dd + 52); g.stroke(); }
    g.fillStyle = 'rgba(126,47,27,0.35)';
    for (let x = x0 + 50; x < x1; x += 90) g.fillRect(x, -dd + 6, 4, 26);
    g.fillStyle = '#b9b3a0'; g.fillRect(x0, -dd - 24, x1 - x0, 24);
    g.fillStyle = '#5c5d55'; g.fillRect(x0, -dd - 24, x1 - x0, 3); g.fillRect(x0, -dd - 2, x1 - x0, 3);
    g.save(); g.setLineDash([10, 8]); g.strokeStyle = 'rgba(56,58,53,0.6)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, -dd - 12); g.lineTo(x1, -dd - 12); g.stroke(); g.restore();
    // spillway gates over the river, white water tumbling down the face
    const gx = m.riverX(dd);
    for (const o of [-24, 0, 24]) {
      g.fillStyle = '#1b1d1a'; g.fillRect(gx + o - 8, -dd - 22, 16, 20);
      g.fillStyle = '#d3cbb4'; g.fillRect(gx + o - 7, -dd, 14, 52);
      g.fillStyle = 'rgba(123,149,140,0.8)'; g.fillRect(gx + o - 3, -dd + 4, 3, 48);
    }
    const fg = g.createRadialGradient(gx, -dd + 70, 4, gx, -dd + 70, 48);
    fg.addColorStop(0, 'rgba(235,226,200,0.9)'); fg.addColorStop(1, 'rgba(235,226,200,0)');
    g.fillStyle = fg; g.fillRect(gx - 52, -dd + 22, 104, 96);
    // concrete abutment block where the wall meets the east bank
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x1 - 2, -dd - 28, 14, 86);
    g.fillStyle = '#717068'; g.fillRect(x1 - 6, -dd - 32, 14, 86);
    g.fillStyle = '#a09c8d'; g.fillRect(x1 - 6, -dd - 32, 14, 3);
  }

  // rail yard apron, then the tracks
  if (d1 > AZ.YARD - 120 && d0 < AZ.YARD1 + 120) {
    const a = Math.max(AZ.YARD - 70, d0 - 40), b = Math.min(AZ.YARD1 + 70, d1 + 40);
    const wide = d => 140 * smooth(AZ.YARD + 150, AZ.YARD + 400, d) * (1 - smooth(AZ.YARD1 - 400, AZ.YARD1 - 150, d));
    const ap = new Path2D();
    for (let d = a, first = true; d <= b + 0.01; d += 10, first = false) {
      const x = m.trackX(0, d) - 34;
      if (first) ap.moveTo(x, -d); else ap.lineTo(x, -d);
    }
    for (let d = b; d >= a - 0.01; d -= 10) ap.lineTo(m.trackX(4, d) + 34 + wide(d), -d);
    ap.closePath();
    g.fillStyle = '#3e3a33'; g.fill(ap);
    g.save(); g.clip(ap);
    const r = makeRng(hashSeed(m.seed, c.k, 17));
    for (let i = 0; i < 26; i++) {
      const x = r.range(80, 480), d = d0 + r() * (d1 - d0), rr = r.range(10, 34);
      const gr = g.createRadialGradient(x, -d, 0, x, -d, rr);
      gr.addColorStop(0, r() < 0.3 ? 'rgba(90,33,22,0.35)' : 'rgba(14,15,13,0.45)'); gr.addColorStop(1, 'rgba(14,15,13,0)');
      g.fillStyle = gr; g.fillRect(x - rr, -d - rr, rr * 2, rr * 2);
    }
    g.restore();
    g.save(); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(27,29,26,0.7)'; g.lineWidth = 2; g.stroke(ap); g.restore();
  }
  if (d1 > AZ.RAIL0 - 60) {
    const inYard = d1 > AZ.YARD && d0 < AZ.YARD1;
    g.lineCap = 'butt';
    for (let i = 0; i < (inYard ? 5 : 1); i++) {
      const p = vline(d => m.trackX(i, d), i ? AZ.YARD : AZ.RAIL0 - 40, i ? AZ.YARD1 : 1e9, 8);
      if (!p) continue;
      g.strokeStyle = '#5c574e'; g.lineWidth = 17; g.stroke(p);
      g.save(); g.setLineDash([2, 4]); g.strokeStyle = '#3b2d21'; g.lineWidth = 12; g.stroke(p); g.restore();
      for (const off of [-4, 4]) { g.save(); g.translate(off, 0); g.strokeStyle = '#88867b'; g.lineWidth = 2; g.stroke(p); g.restore(); }
    }
  }

  // the Kessel road
  const rp = vline(m.roadX, m.road0, m.road1, 16);
  if (rp) {
    g.lineCap = 'butt';
    g.strokeStyle = '#625843'; g.lineWidth = 28; g.stroke(rp);
    g.strokeStyle = '#34352f'; g.lineWidth = 22; g.stroke(rp);
    g.save(); g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.85)'; g.lineWidth = 2; g.stroke(rp); g.restore();
  }

  // laager revetments: horseshoe berms open to the south
  for (const v of m.revets) {
    if (!near(v.d, 46)) continue;
    g.save(); g.translate(v.x, -v.d); g.rotate(v.a); g.lineCap = 'round';
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 12;
    g.beginPath(); g.arc(3, 4, 28, Math.PI / 2 + 0.7, Math.PI / 2 - 0.7 + TAU); g.stroke();
    g.strokeStyle = '#664c34'; g.lineWidth = 11;
    g.beginPath(); g.arc(0, 0, 28, Math.PI / 2 + 0.7, Math.PI / 2 - 0.7 + TAU); g.stroke();
    g.strokeStyle = '#977650'; g.lineWidth = 3;
    g.beginPath(); g.arc(-1, -1, 29, Math.PI + 0.2, TAU - 0.2); g.stroke();
    g.restore();
  }

  // boulders
  const i0 = lowerBound(m.rocks, d0 - 10);
  for (let i = i0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x + 2, y + 2, rk.r, 0, TAU); g.fill();
    g.fillStyle = '#717068'; g.beginPath(); g.arc(x, y, rk.r, 0, TAU); g.fill();
    g.fillStyle = '#a09c8d'; g.beginPath(); g.arc(x - rk.r * 0.3, y - rk.r * 0.3, rk.r * 0.45, 0, TAU); g.fill();
  }

  paintTrees(g, m.trees, d0, d1, SCRUB_COLS);
  return null;
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots scrolls into view
// while one is on the radio, so emplacements keep clear of these stretches.
// ---------------------------------------------------------------------------
function placeAnvil(m, seed) {
  const R = makeRng(seed ^ 0x7f4a7c15);
  const { add, reserve, place, finish } = groundPlacer(m);

  // armor on the Kessel road, driving south toward the front
  const column = (d0, kinds, speed = 13) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 50, { road: true, dir: -1, speed, lane: i % 2 ? 5 : -5, tag: k === 'truck' ? null : 'column' }));
  column(1500, ['tank', 'htank', 'tank', 'truck']);
  column(2150, ['flak', 'tank', 'htank', 'tank', 'truck']);
  column(3790, ['htank', 'htank', 'flak', 'tank', 'truck']);
  column(5700, ['tank', 'htank', 'flak', 'tank', 'truck']);
  column(8600, ['htank', 'flak', 'tank', 'truck']);
  column(11600, ['flak', 'htank', 'tank', 'htank']);

  // gun pits around the Ashfield (clear of the supply-transport briefing)
  for (let d = 1450; d < 4150; d += R.range(260, 360)) {
    if (d > 3150 && d < 3800) continue;
    const s = R.chance(0.5) ? -1 : 1;
    place(R.chance(0.3) ? 'bunker' : 'aa', clamp(m.roadX(d) + s * R.range(85, 170), 35, W - 35), d);
  }

  // the Corran dam: flak towers on the crest, guns on the east abutment
  const gx = m.riverX(AZ.DAM);
  for (let x of [50, 175, 305, 430]) {
    if (Math.abs(x - gx) < 50) x += x < gx ? -40 : 50;
    place('ftower', x, AZ.DAM + 12, { tag: 'dam' });
  }
  place('aa', 470, AZ.DAM - 140);
  place('aa', 560, AZ.DAM + 260);
  // gunboats moored on the reservoir
  for (const d of [5150, 5450, 5800]) {
    add('boat', lerp(m.resL(d), m.resR(d), R.range(0.25, 0.75)), d, { moored: true });
  }
  place('aa', 565, 5600);
  place('sam', 565, 6050);

  // the heavy tank laager up in the rocks
  m.revets.forEach(v => { add('htank', v.x, v.d, { rot: Math.PI + v.a, trot: Math.PI, tag: 'laager' }); reserve(v.x, v.d, 34); });
  place('bunker', lerp(m.railX(AZ.LAAGER + 380), m.roadX(AZ.LAAGER + 380), 0.5), AZ.LAAGER + 380, { tag: 'laager' });
  place('bunker', lerp(m.railX(AZ.LAAGER + 900), m.roadX(AZ.LAAGER + 900), 0.5), AZ.LAAGER + 900, { tag: 'laager' });
  place('sam', m.roadX(AZ.LAAGER + 600) - 60, AZ.LAAGER + 600);
  for (const d of [AZ.LAAGER + 250, AZ.LAAGER + 1300, AZ.LAAGER + 1650]) place('aa', m.roadX(d) - R.range(70, 120), d);

  // the Kessel rail yard: rolling stock on the sidings, the engine shed
  for (let i = 1; i <= 4; i++) {
    for (const [a, b] of [[AZ.YARD + 340, AZ.YARD + 900], [AZ.YARD + 1050, AZ.YARD1 - 330]]) {
      if (R.chance(0.25)) continue;
      const n = R.int(2, 4);
      let d = R.range(a, Math.max(a, b - n * 74));
      for (let j = 0; j < n && d < b; j++, d += 74) {
        const kind = R.chance(0.35) ? 'tankcar' : R.chance(0.35) ? 'flatcar' : 'boxcar';
        const x = m.trackX(i, d);
        add(kind, x, d, { tag: 'yard' }); reserve(x, d, 30);
      }
    }
  }
  place('wtower', 400, AZ.YARD + 380, { tag: 'yard' });
  place('shed', 410, AZ.YARD + 840, { tag: 'yard' });
  place('aa', 455, AZ.YARD + 150);
  place('aa', 452, AZ.YARD + 1320);
  place('aa', 45, AZ.YARD + 700);
  place('sam', 455, AZ.YARD + 600);
  place('sam', 45, AZ.YARD + 1500);
  return finish();
}

// ---------------------------------------------------------------------------
// Script. Briefings sit in lulls (no waves while they play); chatter can land
// mid-fight.
// ---------------------------------------------------------------------------
function anvilScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the Ashfield and the Kessel road
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. You're over the Ashfield, forty miles behind the Kessel line. Their new heavy armor is on the road below you. Weapons free.");
  wave(700, { type: 'column', x: 160, n: 4 });
  wave(950, { type: 'column', x: 440, n: 4 });
  chat(1050, 'bram', "Those heavy tanks are proper brutes, Lead. Near four times the armor of the light ones. Lean on the trigger.");
  wave(1250, { type: 'uturn', left: true, n: 6 });
  wave(1550, { type: 'lancer', xs: [180, 420] });
  chat(1600, 'enemy', 'Lancer flight, intruder over the Ashfield. Missiles free!');
  chat(1750, 'tinker', "Their Lancers fire missiles, Lead. Shoot the missiles down, or just don't be where they're going.");
  wave(1900, { type: 'sine', x: 300, n: 5 });
  wave(2150, { type: 'hover', xs: [150, 450], drop: 'repair' });
  brief(2400, 'tinker', "Lead, Tinker. Armored supply transport coming down from the north. Slow and tough, but bring it down and its cargo is yours.");
  wave(3000, { type: 'transport', x: 170, drift: 4, drop: 'ammoMain', escorts: true });
  wave(3250, { type: 'cross', left: false, n: 5 });

  // --- the Corran dam and reservoir
  brief(3500, 'varga', 'Corran dam is dead ahead. Flak towers on the crest cover the reservoir road. Silence them.');
  wave(4150, { type: 'column', x: 130, n: 4 });
  wave(4200, { type: 'column', x: 470, n: 4 });
  chat(4250, 'enemy', 'Corran tower to all batteries! Enemy jet over the dam. Barrage fire!');
  wave(4400, { type: 'bomber', x: 300, escorts: true, drop: 'repair' });
  wave(4950, { type: 'uturn', left: false, n: 5 });
  wave(5300, { type: 'lancer', xs: [150, 450] });
  wave(5650, { type: 'hover', xs: [180, 420] });

  // --- the highlands and the laager
  brief(5900, 'control', "Past the reservoir you're into the Kessel highlands. Their heavy tank laager is dug in up there, with SAM cover.");
  wave(6550, { type: 'transport', x: 505, drop: 'ammoSpecial', escorts: true });
  wave(6800, { type: 'hover', xs: [190, 410], drop: 'repair' });
  chat(7000, 'enemy', 'Laager, wake up! The intruder is over the high ground!');
  wave(7300, { type: 'bomber', x: 200, drop: 'repair' });
  wave(7900, { type: 'lancer', xs: [200, 400] });

  // --- the Kessel rail yard
  brief(8500, 'varga', 'Kessel rail yard. Burn the rolling stock and the engine shed. The Juggernaut is in there somewhere.');
  wave(9150, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(9400, { type: 'uturn', left: true, n: 5 });
  wave(9470, { type: 'uturn', left: false, n: 5 });
  chat(9600, 'enemy', 'Yard control, get the Juggernaut moving! Now, before that jet finds her!');
  wave(9800, { type: 'hover', xs: [120, 480], drop: 'repair' });
  wave(10100, { type: 'lancer', xs: [160, 440] });
  wave(10400, { type: 'transport', x: 460, drift: -3, drop: 'credits' });
  chat(10500, 'bram', "Gold stripes on that one, Lead. That's their payroll. Grab it, I'm not loading the next sortie out of my own pocket.");
  wave(10700, { type: 'column', x: 300, n: 4 });
  wave(11000, { type: 'bomber', x: 420, drop: 'repair' });
  wave(11250, { type: 'cross', left: false, n: 5 });

  // --- the main line: the Juggernaut
  brief(11500, 'tinker', "Lead, she's moving! The Juggernaut just pulled out of the yard, heading north on the main line!");
  S.push({ d: AZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const ANVIL_OBJECTIVES = [
  { id: 'column', label: 'Break the Kessel road armor', bonus: 250, frac: 0.5 },
  { id: 'dam', label: 'Silence the Corran dam flak towers', bonus: 200 },
  { id: 'supply', label: 'Down the supply transports', bonus: 200, total: 4 },
  { id: 'laager', label: 'Hit the heavy tank laager', bonus: 250, frac: 0.6 },
  { id: 'yard', label: 'Wreck the Kessel rail yard', bonus: 250, frac: 0.5 },
  { id: 'train', label: 'Derail the Juggernaut', bonus: 800, total: 1 },
];

const ANVIL_ZONES = [
  [0, 'Ashfield'], [AZ.DAM - 700, 'Corran dam'], [AZ.DAM + 250, 'Corran reservoir'],
  [AZ.RES1 - 100, 'Kessel highlands'], [AZ.YARD - 300, 'Kessel rail yard'], [AZ.YARD1 + 200, 'Kessel main line'],
];

// ---------------------------------------------------------------------------
// The Juggernaut. She pulls out ahead of you, you catch her up from behind,
// then she holds the middle of the screen (the scroll slows to her speed)
// until she's wrecked. The engine is armored until her three weapon cars are
// gone; then it fights back with spreads from the cab. A rear battery fires
// seekers off her tail the whole time, faster if you sit right behind her.
// ---------------------------------------------------------------------------
const TRAIN_HOLD_Y = 205, TRAIN_SCROLL = 40;
const TRAIN_CARS = [['gcar', -108], ['mcar', -200], ['fcar', -292]];   // offset behind the engine

function spawnTrain(G) {
  const d = G.rcam + H + 380;   // just past the top of the screen, tail first
  const loco = makeGround('loco', G.map.railX(d), d, {
    vstate: 'approach', speed: 24, armored: true, active: true, holdT: 0, fanT: 2.5, rearT: 2.5, wreckT: 0, rot: G.map.railRot(d),
  });
  loco.cars = TRAIN_CARS.map(([kind, off]) => makeGround(kind, G.map.railX(d + off), d + off, { parent: loco, offD: off, rail: true, anyDir: true, active: true }));
  G.ground.push(loco, ...loco.cars);
  G.train = loco;
}

function updateTrain(o, dt) {
  const G = Game, p = G.player;
  if (o.vstate === 'approach') {
    o.d += o.speed * dt;
    if (groundY(o.d) >= TRAIN_HOLD_Y) {
      o.vstate = 'hold'; o.holdT = 0;
      bossEngage();
      G.targetScroll = TRAIN_SCROLL;
      G.say('enemy', 'Juggernaut to all cars: enemy jet on our tail. Every gun, fire!', 'talk');
      G.later(5, () => G.say('tinker', "Don't sit on her tail, Lead! She's got missile racks facing backwards. Swing wide and hit her from the side!", 'tip'));
      trainEscorts(G);
    }
  } else if (o.vstate === 'hold') {
    o.holdT += dt;
    o.d = G.rcam + (H - TRAIN_HOLD_Y) + 34 * Math.sin(o.holdT * 0.32);
    if (o.armored && o.cars.every(c => c.dead)) {
      o.armored = false;
      G.say('control', "Her gun cars are gone! The engine's wide open, Kestrel. Hit it!", 'tip');
    }
    if (p.alive && G.state === 'play') {
      // rear battery: seekers off the last car still standing (or the engine)
      o.rearT -= dt;
      if (o.rearT <= 0) {
        const tail = [...o.cars].reverse().find(c => !c.dead) || o;
        const back = o.rot + Math.PI, half = tail === o ? 62 : 44;
        const rx = tail.sx + dirX(back) * half, ry = tail.sy + dirY(back) * half;
        const behind = p.y > ry && Math.abs(p.x - rx) < 110;
        const spread = ngpSpread(behind ? [-0.5, -0.17, 0.17, 0.5] : [-0.6, 0, 0.6]);
        for (const a of spread) launchMissile(rx + a * 14, ry, back + a);
        o.rearT = (behind ? 2.0 : 3.8) / G.diff / ngpMslR();
      }
    }
    if (!o.armored && p.alive && G.state === 'play') {
      o.fanT -= dt;
      if (o.fanT <= 0) {
        o.fanT = 1.6 / G.diff;
        const fx = o.sx + dirX(o.rot) * 40, fy = o.sy + 40;
        eFan(fx, fy, aimFrom(fx, fy), 9, 1.2, 175, SPR.bPink, 7);
        // its own pair of seekers with every other fan
        o.fanK = (o.fanK || 0) + 1;
        if (o.fanK % 2) for (const s of ngpSpread([-1, 1])) launchMissile(o.sx + s * 14, o.sy, o.rot + s * 1.3);
        Sfx.cannon();
      }
    }
  } else if (o.vstate === 'wreck') {
    o.wreckT -= dt;
    if (chance(dt * 14)) explosion(o.sx + rand(-14, 14), o.sy + rand(-50, 50), rand(16, 30), { ground: true });
    if (o.wreckT <= 0) {
      for (let i = 0; i < 5; i++) explosion(o.sx + rand(-20, 20), o.sy + rand(-55, 55), rand(30, 50), { ground: true });
      explosion(o.sx, o.sy, 90, { ground: true });
      Terrain.decal(o.x, o.d, 70, decalWreck(SPR.loco, o.rot, 40));
      G.smokers.push({ x: o.x, d: o.d, t: 10, rate: 0.05, size: 18, cd: 0 });
      G.whiteout = 0.6; G.shake(22);
      o.dead = true;
      G.onBossKilled();
      return;
    }
  }
  o.x = G.map.railX(o.d); o.rot = G.map.railRot(o.d);
  o.sx = o.x; o.sy = groundY(o.d);
  // exhaust from the stacks
  if (chance(dt * (o.vstate === 'wreck' ? 20 : o.armored ? 9 : 16))) {
    const k = rand(0.1, 0.35);
    smokePuff(o.sx + dirX(o.rot) * 30 * k, o.sy - 30 + 18 * k, rand(6, 10), { layer: 'low', alpha: o.armored ? 0.4 : 0.6, vy: 20 });
  }
}

// Air cover while she runs: a fresh wave every 14 seconds.
function trainEscorts(G) {
  const seq = [{ type: 'lancer', xs: [140, 460] }, { type: 'cross', left: true, n: 5 }, { type: 'hover', xs: [150, 450], drop: 'repair' }, { type: 'uturn', left: false, n: 5 }];
  let i = 0;
  const next = () => {
    const tr = G.train;
    if (!tr || tr.vstate !== 'hold' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(14, next);
  };
  G.later(9, next);
}

function trainWrecked(o) {
  const G = Game;
  if (o.vstate === 'wreck') return;
  o.vstate = 'wreck'; o.armored = true; o.hp = 0; o.wreckT = 2.6;
  G.reward(o.sx, o.sy, o.def.score, o.def.credits);
  G.stats.groundKills++;
  G.objectiveHit('train');
  G.eBullets.length = 0;
  explosion(o.sx, o.sy - 30, 50, { ground: true });
  G.shake(16);
}

function trainBar(G) {
  const t = G.train;
  if (!t || t.dead || t.vstate === 'wreck' || t.sy < -400) return null;
  const parts = [t, ...t.cars];
  const hp = parts.reduce((s, o) => s + (o.dead ? 0 : Math.max(0, o.hp)), 0);
  const max = parts.reduce((s, o) => s + o.def.hp, 0);
  const n = t.cars.filter(c => !c.dead).length;
  return ['JUGGERNAUT ARMORED TRAIN', hp / max, n ? `GUN CARS ${n}` : 'ENGINE EXPOSED'];
}
