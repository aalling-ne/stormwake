'use strict';
// ---------------------------------------------------------------------------
// Operation Tripwire (Act II, mission 11): get the engineers to the Kessel
// river and their bridge across it, ahead of the Breakthrough.
//   The column. Captain Marrick's engineers drive north up the Tarn road: a
//     dozer, bridging trucks, a bridge-layer and two escort tanks. The camera
//     keeps pace with the head of the column. It stops dead at anything across
//     the road (a roadblock, a minefield, a line of dragon's teeth) until you
//     clear it, or until the engineers lose patience and blow it themselves.
//   The threats. Demolition trucks race in off the side tracks to ram the
//     column, mortar pits range on it, Ravens and Lancers make marked strikes.
//     As everywhere, ordinary fire never touches a friendly (see friendly.js).
//   The bridge. At the river the column halts and the span goes in under
//     fire, and it keeps coming until the span is across: assault guns and
//     rocket trucks drive down to the far bank, demolition boats come down
//     the river for the bridge-layer, and strikes and fighters come over.
//   The Thresher. Over the far bank a jet-lift gunship comes for the column:
//     marked rockets from its stub-wing pods (kill them and the column is
//     safe), and for you a chin gun and swarms of missiles from its hull.
// ---------------------------------------------------------------------------

const TW = {
  COL_V: 60,          // the column's road speed, px/s
  LEAD_Y: 400,        // where the camera holds the head of the column
  GAP: 44,            // between vehicles
  ACC: 40,            // px/s/s, braking and pulling away
  FRONT: 2560,        // the old front line
  OB1: 2700,          // a roadblock in the gap in their wire
  OB2: 4950,          // a minefield on the road
  VIL0: 5350, VIL1: 6300,   // Tarnholt
  OB3: 6800,          // the Tarn line: dragon's teeth across the road
  RIVER: 8500, RX: 290,     // the near bank, and where the road meets it
  RIVER_W: 104,
  BHEAD: 9500,        // the bridgehead: the column digs in here
  GEN_END: 13400,
  BRIDGE_T: 36,       // seconds to get the span across (slower without the bridge-layer)
  CLEAR_T: 26,        // seconds before the engineers clear an obstacle themselves
};
TW.STOP = TW.RIVER - 46;          // the head of the column halts at the water's edge
TW.BOSS = TW.BHEAD - TW.LEAD_Y;   // the camera, once the column has dug in

const TW_COLUMN = ['rtank', 'rdozer', 'rtruck', 'rbridge', 'rpont', 'rtruck', 'rpont', 'rtank'];

const TW_STOPS = [
  [-1e9, [84, 92, 56]],
  [TW.FRONT - 300, [88, 86, 58]],
  [TW.FRONT + 300, [82, 82, 54]],
  [TW.VIL0, [90, 88, 62]],
  [TW.VIL1 + 200, [82, 90, 56]],
  [TW.RIVER - 300, [78, 90, 58]],
  [TW.RIVER + 400, [74, 84, 52]],
  [1e9, [76, 84, 54]],
];
const TW_TREES = [['#25311c', '#3b4a2a'], ['#2a3a20', '#46572f'], ['#1f2a17', '#344326'], ['#303f22', '#4e5f33']];

// ---------------------------------------------------------------------------
function generateTripwire(seed) {
  const R = makeRng(seed ^ 0x3c6ef372);
  const m = { seed, stops: TW_STOPS, paint: paintTripwire };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU;

  // the Tarn road wanders, then runs dead straight to the old bridge
  const wander = d => 300 + 105 * Math.sin(d * 0.0011 + p0) + 28 * Math.sin(d * 0.0033 + p1);
  const straight = d => smooth(TW.RIVER - 420, TW.RIVER - 160, d) * (1 - smooth(TW.RIVER + 260, TW.RIVER + 520, d));
  m.roadX = d => lerp(wander(d), TW.RX, straight(d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = TW.GEN_END;
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 15 + r;

  // the Kessel river, east to west across the map
  const wob = x => 10 * Math.sin(x * 0.013 + p2) + 6 * Math.sin(x * 0.041 + p0);
  const wobN = x => 9 * Math.sin(x * 0.017 + p3) + 5 * Math.sin(x * 0.05 + p1);
  m.riverS = x => TW.RIVER + wob(x) - wob(TW.RX);
  m.riverN = x => TW.RIVER + TW.RIVER_W + wobN(x) - wobN(TW.RX);
  m.riverMid = x => (m.riverS(x) + m.riverN(x)) / 2;
  m.onWater = (x, d) => d > m.riverS(x) - 3 && d < m.riverN(x) + 3;

  // the old front: our trench, theirs, and the wire in front of each
  const zig = (d0, amp, step, ph) => {
    const pts = [];
    for (let x = -50, i = 0; x <= 650; x += step, i++) pts.push([x, d0 + (i % 2 ? amp : -amp) + 5 * Math.sin(x * 0.04 + ph)]);
    return pts;
  };
  m.trenches = [{ pts: zig(TW.FRONT - 170, 13, 42, p0), ours: true }, { pts: zig(TW.FRONT + 40, 12, 40, p1) }];
  m.wire = m.trenches.map(t => t.pts.map(([x, d]) => [x, d + (t.ours ? 40 : -42)]));

  // shell holes: thick across the old no-man's-land, a scatter elsewhere
  m.craters = [];
  const crater = (x, d, r) => { if (!m.onRoad(x, d, r) && !m.onWater(x, d)) m.craters.push({ x, d, r }); };
  for (let i = 0; i < 80; i++) crater(R.range(-20, 620), R.range(TW.FRONT - 120, TW.FRONT + 10), R.range(6, 20));
  for (let d = 400; d < TW.GEN_END; d += R.range(70, 160)) crater(R.range(-20, 620), d, R.range(4, 11));
  m.craters.sort((a, b) => a.d - b.d);

  // Tarnholt: houses along the road and a church on the square
  m.houses = [];
  const houseOk = (x, d, w, h) => !m.onRoad(x, d, Math.max(w, h) / 2 + 6) && m.houses.every(o => Math.abs(o.x - x) > (o.w + w) / 2 + 4 || Math.abs(o.d - d) > (o.h + h) / 2 + 4);
  m.church = { x: m.roadX(TW.VIL0 + 520) + 96, d: TW.VIL0 + 520 };
  for (let d = TW.VIL0; d < TW.VIL1; d += R.range(36, 54)) {
    for (const s of [-1, 1]) {
      if (R.chance(0.18)) continue;
      for (let row = 0; row < 2; row++) {
        if (row && R.chance(0.45)) continue;
        const w = R.range(24, 38), h = R.range(18, 28);
        const x = m.roadX(d) + s * (22 + w / 2 + R.range(4, 14) + row * R.range(46, 70)), dd = d + R.range(-8, 8);
        if (Math.abs(x - m.church.x) < 46 && Math.abs(dd - m.church.d) < 56) continue;
        if (x > -20 && x < W + 20 && houseOk(x, dd, w, h)) m.houses.push({ x, d: dd, w, h, a: R.range(-0.12, 0.12), roof: R.pick(ROOFS), ruin: R.chance(0.4) });
      }
    }
  }
  const inHouse = (x, d, r) => m.houses.some(o => Math.abs(o.x - x) < o.w / 2 + r && Math.abs(o.d - d) < o.h / 2 + r) ||
    (Math.abs(x - m.church.x) < 34 + r && Math.abs(d - m.church.d) < 46 + r);

  // the Tarn line: two rows of concrete teeth from edge to edge, but for the road
  m.teeth = [];
  for (let row = 0; row < 2; row++) {
    for (let x = -8 + row * 8; x < W + 10; x += 16) {
      const d = TW.OB3 + (row ? 9 : -9);
      if (Math.abs(x - m.roadX(d)) > 44) m.teeth.push({ x, d });
    }
  }
  const nearTeeth = (d, r) => Math.abs(d - TW.OB3) < 22 + r;

  m.reserved = (x, d, r) => inHouse(x, d, r) || nearTeeth(d, r) || (d > m.riverS(x) - 30 - r && d < m.riverN(x) + 30 + r) ||
    (Math.abs(x - TW.RX) < 40 + r && d > TW.RIVER - 60 && d < TW.RIVER + TW.RIVER_W + 60);

  // fields behind our line, in the meadows by the river and on the far side
  const fieldOk = (x, d, r) => !m.onRoad(x, d, r + 8) && !m.reserved(x, d, r) && !(d > TW.FRONT - 260 && d < TW.FRONT + 120) && !(d > TW.VIL0 - 60 && d < TW.VIL1 + 40);
  m.fields = [...makeFields(R, 0, TW.FRONT - 280, fieldOk, 0.9), ...makeFields(R, TW.FRONT + 200, TW.VIL0 - 80, fieldOk, 0.5),
    ...makeFields(R, TW.OB3 + 80, TW.RIVER - 80, fieldOk, 1), ...makeFields(R, TW.RIVER + TW.RIVER_W + 60, TW.GEN_END, fieldOk, 0.8)];

  // woods and willows; stumps and rubble out on the old front
  const battle = d => d > TW.FRONT - 210 && d < TW.FRONT + 90;
  const blocked = (x, d, r) => m.onRoad(x, d, r + 3) || m.reserved(x, d, r + 2) ||
    m.fields.some(f => dist2(f.x, f.d, x, d) < (f.rad * 0.7) ** 2);
  m.trees = []; m.rocks = [];
  for (let d = 0; d < TW.GEN_END; d += R.range(28, 62)) {
    if (battle(d)) { if (R.chance(0.7)) { const x = R.range(0, W); if (!blocked(x, d, 3)) m.rocks.push({ x, d, r: R.range(1.5, 3) }); } continue; }
    const cx = R.range(-30, W + 30), rad = R.range(18, 50);
    for (let i = 0, n = Math.round(rad * 0.22); i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3.5, 7);
      if (!blocked(x, dd, r) && !battle(dd)) m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
    }
  }
  // willows along both banks
  for (let x = -10; x < W + 10; x += R.range(14, 30)) {
    if (Math.abs(x - TW.RX) < 60) continue;
    for (const [bank, s] of [[m.riverS(x), -1], [m.riverN(x), 1]]) {
      if (R.chance(0.35)) continue;
      m.trees.push({ x: x + R.range(-4, 4), d: bank + s * R.range(36, 48), r: R.range(4.5, 7), c: R.int(0, 3), o: R() * TAU });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.rocks.sort((a, b) => a.d - b.d);
  return m;
}

function paintTripwire(g, c) {
  const { m, d0, d1, near, X0, X1 } = c;
  g.lineJoin = 'round';
  // a polyline, broken wherever it crosses the road
  const gapped = pts => {
    const p = new Path2D();
    let pen = false;
    for (const [x, d] of pts) {
      if (Math.abs(x - m.roadX(d)) < 30) { pen = false; continue; }
      if (pen) p.lineTo(x, -d); else { p.moveTo(x, -d); pen = true; }
    }
    return p;
  };

  paintFields(g, m.fields, near);
  // churned mud over the old no-man's-land
  if (d1 > TW.FRONT - 220 && d0 < TW.FRONT + 80) {
    const a = TW.FRONT - 200, b = TW.FRONT + 60;
    const gr = g.createLinearGradient(0, -a, 0, -b);
    gr.addColorStop(0, 'rgba(42,32,24,0)'); gr.addColorStop(0.2, 'rgba(42,32,24,0.34)'); gr.addColorStop(0.8, 'rgba(42,32,24,0.34)'); gr.addColorStop(1, 'rgba(42,32,24,0)');
    g.fillStyle = gr; g.fillRect(X0, -b, X1 - X0, b - a);
  }
  paintCraters(g, m.craters, d0, d1);

  // the village square, paved round the church
  if (near(m.church.d, 90)) {
    const rx = m.roadX(m.church.d);
    g.fillStyle = 'rgba(136,134,123,0.32)'; g.fillRect(rx - 20, -m.church.d - 70, m.church.x - rx + 60, 140);
    g.strokeStyle = 'rgba(56,58,53,0.35)'; g.lineWidth = 1;
    for (let k = -66; k < 70; k += 9) { g.beginPath(); g.moveTo(rx - 20, -m.church.d + k); g.lineTo(m.church.x + 40, -m.church.d + k); g.stroke(); }
  }
  // the crossroads at the bridgehead
  if (near(TW.BHEAD + 70, 30)) {
    g.lineCap = 'butt';
    const p = new Path2D(); p.moveTo(X0, -(TW.BHEAD + 70)); p.bezierCurveTo(200, -(TW.BHEAD + 90), 400, -(TW.BHEAD + 50), X1, -(TW.BHEAD + 70));
    g.strokeStyle = '#5a4e3a'; g.lineWidth = 22; g.stroke(p);
    g.strokeStyle = '#47402f'; g.lineWidth = 16; g.stroke(p);
  }

  // the Tarn road, cut by the river where the bridge used to be
  for (const [a, b] of [[m.road0, TW.RIVER - 2], [TW.RIVER + TW.RIVER_W + 2, m.road1]]) {
    const rp = northLine(m.roadX, a, b, d0, d1, 16);
    if (!rp) continue;
    g.lineCap = 'butt';
    g.strokeStyle = '#5a4e3a'; g.lineWidth = 26; g.stroke(rp);
    g.strokeStyle = '#47402f'; g.lineWidth = 20; g.stroke(rp);
    g.save(); g.setLineDash([3, 9]); g.strokeStyle = 'rgba(42,32,24,0.55)'; g.lineWidth = 2; g.translate(-5, 0); g.stroke(rp); g.translate(10, 0); g.stroke(rp); g.restore();
  }

  // trenches and wire, with a gap where the road goes through
  for (const t of m.trenches) {
    if (!t.pts.some(([, d]) => near(d, 40))) continue;
    const p = gapped(t.pts);
    g.lineCap = 'butt';
    g.save(); g.translate(0, t.ours ? -6 : 6); g.strokeStyle = t.ours ? '#8c935a' : '#7d5f3f'; g.lineWidth = 6; g.stroke(p); g.restore();
    g.strokeStyle = '#1b1712'; g.lineWidth = 11; g.stroke(p);
    g.strokeStyle = '#3b2d21'; g.lineWidth = 5; g.stroke(p);
  }
  g.strokeStyle = 'rgba(160,156,141,0.55)'; g.lineWidth = 0.8;
  for (const w of m.wire) {
    if (!w.some(([, d]) => near(d, 20))) continue;
    for (let i = 0; i < w.length - 1; i++) {
      const [ax, ad] = w[i], [bx, bd] = w[i + 1];
      for (let u = 0; u < 1; u += 0.2) {
        const x = lerp(ax, bx, u), dd = lerp(ad, bd, u);
        if (Math.abs(x - m.roadX(dd)) < 30) continue;
        g.beginPath(); g.moveTo(x - 3, -dd - 3); g.lineTo(x + 3, -dd + 3); g.moveTo(x + 3, -dd - 3); g.lineTo(x - 3, -dd + 3); g.stroke();
      }
    }
  }

  // houses, and the church: a cross of roofs and a square tower
  paintHouses(g, m.houses, near);
  if (near(m.church.d, 60)) {
    const { x, d } = m.church, y = -d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 18 + 5, y - 44 + 6, 36, 88); g.fillRect(x - 34 + 5, y - 6 + 6, 68, 24);
    g.fillStyle = '#6c6b63'; g.fillRect(x - 18, y - 44, 18, 88); g.fillStyle = '#4f4e48'; g.fillRect(x, y - 44, 18, 88);
    g.fillStyle = '#6c6b63'; g.fillRect(x - 34, y - 6, 68, 12); g.fillStyle = '#4f4e48'; g.fillRect(x - 34, y + 6, 68, 12);
    g.fillStyle = '#2a2018'; g.fillRect(x - 6, y - 26, 30, 22);   // the shelled-in nave
    g.fillStyle = '#717068'; for (let i = 0; i < 6; i++) g.fillRect(x - 4 + ((i * 11) % 26), y - 24 + ((i * 7) % 18), 4, 3);
    g.fillStyle = '#88867b'; g.fillRect(x - 12, y + 30, 24, 24);
    g.fillStyle = '#5c5d55'; g.beginPath(); g.moveTo(x - 12, y + 30); g.lineTo(x, y + 42); g.lineTo(x - 12, y + 54); g.closePath(); g.fill();
  }

  // the Tarn line
  if (near(TW.OB3, 24)) for (const t of m.teeth) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(t.x - 4, -t.d - 4, 11, 11);
    g.fillStyle = '#88867b'; g.beginPath(); g.moveTo(t.x - 6, -t.d - 6); g.lineTo(t.x + 6, -t.d - 6); g.lineTo(t.x, -t.d); g.closePath(); g.fill();
    g.fillStyle = '#5c5d55'; g.beginPath(); g.moveTo(t.x + 6, -t.d - 6); g.lineTo(t.x + 6, -t.d + 6); g.lineTo(t.x, -t.d); g.closePath(); g.fill();
    g.fillStyle = '#717068'; g.beginPath(); g.moveTo(t.x - 6, -t.d - 6); g.lineTo(t.x - 6, -t.d + 6); g.lineTo(t.x, -t.d); g.closePath(); g.fill();
    g.fillStyle = '#4a4c46'; g.beginPath(); g.moveTo(t.x - 6, -t.d + 6); g.lineTo(t.x + 6, -t.d + 6); g.lineTo(t.x, -t.d); g.closePath(); g.fill();
  }

  // the river: mud banks, dark water, reeds, and the stumps of the old bridge
  if (d1 > TW.RIVER - 40 && d0 < TW.RIVER + TW.RIVER_W + 40) {
    const step = 8;
    const band = (fs, fn, pad) => {
      const p = new Path2D();
      p.moveTo(X0 - step, -(fs(X0 - step) - pad));
      for (let x = X0; x <= X1 + step; x += step) p.lineTo(x, -(fs(x) - pad));
      for (let x = X1 + step; x >= X0 - step; x -= step) p.lineTo(x, -(fn(x) + pad));
      p.closePath();
      return p;
    };
    g.fillStyle = '#5a4430'; g.fill(band(m.riverS, m.riverN, 10));
    g.fillStyle = '#3b2d21'; g.fill(band(m.riverS, m.riverN, 4));
    g.fillStyle = '#1a2830'; g.fill(band(m.riverS, m.riverN, 0));
    g.fillStyle = '#2c444c'; g.fill(band(x => m.riverS(x) + 8, x => m.riverN(x) - 8, 0));
    const r = makeRng(hashSeed(m.seed, c.k, 23));
    g.fillStyle = 'rgba(123,149,140,0.45)';
    for (let i = 0; i < 26; i++) {
      const x = r.range(X0, X1), d = lerp(m.riverS(x) + 12, m.riverN(x) - 12, r());
      g.fillRect(x, -d, r.range(6, 16), 1);
    }
    g.fillStyle = '#4c5a32';
    for (let i = 0; i < 40; i++) {
      const x = r.range(X0, X1);
      if (Math.abs(x - TW.RX) < 40) continue;
      const bank = r() < 0.5 ? m.riverS(x) + 2 : m.riverN(x) - 2;
      g.fillRect(x, -bank - 3, 1, 4); g.fillRect(x + 2, -bank - 2, 1, 3);
    }
    // the blown bridge: an abutment on each bank and two broken piers
    const bx = TW.RX;
    for (const [d, h] of [[m.riverS(bx) - 6, 16], [m.riverN(bx) + 6, 16]]) {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(bx - 20 + 4, -d - h / 2 + 5, 40, h);
      g.fillStyle = '#717068'; g.fillRect(bx - 20, -d - h / 2, 40, h);
      g.fillStyle = '#5c5d55'; for (let k = -18; k < 20; k += 8) g.fillRect(bx + k, -d - h / 2, 1, h);
    }
    for (const d of [TW.RIVER + 36, TW.RIVER + 70]) {
      g.fillStyle = '#88867b'; g.fillRect(bx - 16, -d - 5, 32, 10);
      g.fillStyle = '#4a4c46'; g.fillRect(bx - 14, -d + 1, 28, 3);
      g.fillStyle = 'rgba(143,184,201,0.4)'; g.fillRect(bx - 22, -d + 6, 44, 1);
    }
    g.fillStyle = '#5c5d55';
    for (const [ox, od, w, h] of [[-8, 18, 10, 6], [6, 52, 12, 5], [-12, 88, 8, 7]]) g.fillRect(bx + ox, -(TW.RIVER + od), w, h);
  }

  // stumps, then trees
  const j0 = lowerBound(m.rocks, d0 - 10);
  for (let i = j0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 1, rk.r * 2, rk.r * 2);
    g.fillStyle = '#2a2018'; g.fillRect(x - rk.r, y - rk.r, rk.r * 2, rk.r * 2);
    g.fillStyle = '#664c34'; g.fillRect(x - rk.r + 0.5, y - rk.r + 0.5, rk.r, rk.r);
  }
  paintTrees(g, m.trees, d0, d1, TW_TREES);
  return null;
}

// ---------------------------------------------------------------------------
// Art: Marrick's vehicles, the obstacles, the demolition teams, the mortar
// pits and the Thresher
// ---------------------------------------------------------------------------
function drawRDozer(g) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 6 : -12, -12, 6, 28, 2); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.6);
    for (let y = -10; y < 16; y += 4) { g.fillStyle = '#383a35'; g.fillRect(s > 0 ? 6.5 : -11.5, y, 5, 1.4); }
  });
  g.beginPath(); g.roundRect(-7, -10, 14, 25, 2); fillStroke(g, linGrad(g, -7, 0, 7, 0, [REP.hull, REP.mid, REP.hull]), '#0e0f0d', 0.6);
  g.beginPath(); g.roundRect(-5, 1, 10, 9, 1.5); fillStroke(g, REP.dark, '#0e0f0d', 0.5);
  g.fillStyle = '#7b958c'; g.fillRect(-4, 2, 8, 2);
  // the blade, out front on its arms
  g.strokeStyle = '#2a2018'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, -10); g.lineTo(-8, -14); g.moveTo(6, -10); g.lineTo(8, -14); g.stroke();
  g.beginPath(); g.moveTo(-14, -18); g.quadraticCurveTo(0, -14, 14, -18); g.lineTo(14, -14); g.quadraticCurveTo(0, -10, -14, -14); g.closePath();
  fillStroke(g, '#c79a2e', '#3b2d21', 0.6);
  g.fillStyle = '#1b1d1a'; for (let x = -12; x < 13; x += 6) g.fillRect(x, -15.6, 3, 1.4);
  g.fillStyle = REP.id; g.fillRect(-7, 12, 14, 2);
}
function drawRBridge(g) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 8 : -15, -22, 7, 46, 2); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.6);
    for (let y = -20; y < 24; y += 4) { g.fillStyle = '#383a35'; g.fillRect(s > 0 ? 8.5 : -14.5, y, 6, 1.4); }
  });
  g.beginPath(); g.roundRect(-9, -20, 18, 44, 2); fillStroke(g, linGrad(g, -9, 0, 9, 0, [REP.hull, REP.mid, REP.hull]), '#0e0f0d', 0.6);
  // the folded scissor span, longer than the hull
  g.beginPath(); g.roundRect(-11, -28, 22, 50, 1.5); fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#4a4c46', '#88867b', '#5c5d55']), '#0e0f0d', 0.7);
  g.strokeStyle = '#383a35'; g.lineWidth = 0.8;
  for (let y = -26; y < 20; y += 8) { g.beginPath(); g.moveTo(-10, y); g.lineTo(10, y + 8); g.moveTo(10, y); g.lineTo(-10, y + 8); g.stroke(); }
  g.fillStyle = '#1b1d1a'; g.fillRect(-1, -28, 2, 50);
  g.fillStyle = REP.id; g.fillRect(-9, 22, 18, 2);
  g.beginPath(); g.roundRect(-5, 22, 10, 5, 1); fillStroke(g, REP.dark, '#0e0f0d', 0.5);
}
function drawRPont(g) {
  g.beginPath(); g.roundRect(-7, -20, 14, 9, 2); fillStroke(g, REP.hull, '#0e0f0d', 0.6);
  g.fillStyle = '#7b958c'; g.fillRect(-5, -19, 10, 2.5);
  g.beginPath(); g.roundRect(-8, -10, 16, 30, 1.5); fillStroke(g, REP.mid, '#0e0f0d', 0.6);
  // the pontoon on the bed: a blunt steel boat, ribbed
  g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, -9); g.lineTo(9, 14); g.quadraticCurveTo(0, 21, -9, 14); g.closePath();
  fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#38545a', '#5f7c79', '#38545a']), '#0e0f0d', 0.7);
  g.fillStyle = '#1a2830'; for (let y = -6; y < 14; y += 4) g.fillRect(-7, y, 14, 1);
  g.fillStyle = REP.id; g.fillRect(-8, -12, 16, 2);
}
function drawRoadblock(g) {
  // concrete blocks across the road, steel hedgehogs between them
  for (let i = -3; i <= 3; i++) {
    const x = i * 11;
    g.beginPath(); g.roundRect(x - 5, -6 + (i % 2) * 2, 10, 9, 1); fillStroke(g, linGrad(g, x - 5, 0, x + 5, 0, ['#88867b', '#a09c8d', '#5c5d55']), '#2a2b27', 0.7);
  }
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.6;
  for (const x of [-38, 38, -16, 16]) { g.beginPath(); g.moveTo(x - 4, -4); g.lineTo(x + 4, 4); g.moveTo(x + 4, -4); g.lineTo(x - 4, 4); g.moveTo(x, -5); g.lineTo(x, 5); g.stroke(); }
  g.strokeStyle = 'rgba(160,156,141,0.8)'; g.lineWidth = 0.6;
  for (let x = -40; x < 40; x += 4) { g.beginPath(); g.moveTo(x, 7); g.lineTo(x + 3, 10); g.moveTo(x + 3, 7); g.lineTo(x, 10); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-2, -8, 4, 2);
}
function drawTooth(g) {
  g.fillStyle = '#a09c8d'; g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, -8); g.lineTo(0, 0); g.closePath(); g.fill();
  g.fillStyle = '#6c6b63'; g.beginPath(); g.moveTo(8, -8); g.lineTo(8, 8); g.lineTo(0, 0); g.closePath(); g.fill();
  g.fillStyle = '#88867b'; g.beginPath(); g.moveTo(-8, -8); g.lineTo(-8, 8); g.lineTo(0, 0); g.closePath(); g.fill();
  g.fillStyle = '#4a4c46'; g.beginPath(); g.moveTo(-8, 8); g.lineTo(8, 8); g.lineTo(0, 0); g.closePath(); g.fill();
  g.strokeStyle = '#2a2b27'; g.lineWidth = 0.6; g.strokeRect(-8, -8, 16, 16);
}
function drawMine(g) {
  g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); fillStroke(g, '#4c5433', '#14150f', 0.7);
  g.fillStyle = '#717068'; g.beginPath(); g.arc(-0.5, -0.5, 2, 0, TAU); g.fill();
  g.fillStyle = '#1b1d1a'; g.fillRect(-0.5, -0.5, 1, 1);
}
function drawDemoTruck(g) {
  both(s => { g.fillStyle = '#1b1d1a'; for (const y of [-12, 6, 13]) g.fillRect(s > 0 ? 7 : -10, y, 3, 5); });
  g.beginPath(); g.roundRect(-7, -17, 14, 10, 2.5); fillStroke(g, '#4c5433', '#0e0f0d', 0.7);
  g.fillStyle = '#2c444c'; g.fillRect(-5, -15, 10, 2.5);
  g.beginPath(); g.roundRect(-8, -6, 16, 24, 1.5); fillStroke(g, '#3d4329', '#0e0f0d', 0.7);
  // a bed full of charges, hazard-striped
  for (const [x, y] of [[-4, -2], [4, -2], [-4, 6], [4, 6], [0, 13]]) {
    g.beginPath(); g.roundRect(x - 3.4, y - 3, 6.8, 6, 1); fillStroke(g, '#c79a2e', '#2a2018', 0.5);
    g.fillStyle = '#1b1d1a'; g.fillRect(x - 3, y - 0.6, 6, 1.2);
  }
  g.fillStyle = EN_RED; g.fillRect(-8, -7, 16, 2);
}
function drawDemoBoat(g) {
  g.beginPath(); g.moveTo(0, -18); g.quadraticCurveTo(8, -10, 8, 4); g.lineTo(7, 16); g.lineTo(-7, 16); g.lineTo(-8, 4); g.quadraticCurveTo(-8, -10, 0, -18); g.closePath();
  fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#2a2d22', '#4c5433', '#2a2d22']), '#0e0f0d', 0.8);
  g.fillStyle = '#1b1d1a'; g.fillRect(-4, 8, 8, 6);
  for (const [x, y] of [[-3, -6], [3, -6], [0, -11], [-3, 0], [3, 0]]) {
    g.beginPath(); g.roundRect(x - 2.6, y - 2.4, 5.2, 4.8, 0.8); fillStroke(g, '#c79a2e', '#2a2018', 0.5);
  }
  g.fillStyle = EN_RED; g.fillRect(-7, 4, 14, 1.6);
}
function drawMortarPit(g) {
  drawSandbags(g, 13, 11);
  g.fillStyle = '#2a2018'; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill();
  for (const [x, y] of [[-6, 7], [-2, 8], [2, 8]]) { g.beginPath(); g.roundRect(x - 1.6, y - 1.4, 3.2, 2.8, 0.6); fillStroke(g, '#664c34', '#2a2018', 0.4); }
}
function drawMortarTube(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-2, -10, 4, 13);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2.6, -11, 5.2, 2);
  g.beginPath(); g.arc(0, 4, 4, 0, TAU); fillStroke(g, '#4a4c46', '#0e0f0d', 0.6);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-1, -2); g.lineTo(-5, 4); g.moveTo(1, -2); g.lineTo(5, 4); g.stroke();
}

// The Thresher, nose down the sprite (it faces the column): an armored
// lifting body held up on four downward-blowing lift thrusters. The jets'
// glow and the fans turning in the ducts are drawn live.
const THR_JETS = [[-32, 34, 10], [32, 34, 10], [-35, -32, 12], [35, -32, 12]];   // x, y, duct radius
function drawThresher(g) {
  // pylons out to the lift thrusters
  for (const [x, y] of THR_JETS) {
    g.beginPath(); g.moveTo(0, y - 5); g.lineTo(x, y - 4); g.lineTo(x, y + 4); g.lineTo(0, y + 5); g.closePath();
    fillStroke(g, linGrad(g, 0, y - 5, 0, y + 5, ['#4c5433', '#232519']), '#0b0c0a', 0.8);
  }
  // stub wings carrying the rocket pods
  polyS(g, [[-52, 0], [52, 0], [48, 12], [-48, 12]]);
  fillStroke(g, linGrad(g, 0, 0, 0, 12, ['#545c3a', '#33372c']), '#0b0c0a', 0.8);
  // the hull: an armored lifting body, faceted
  polyS(g, [[0, 66], [12, 58], [22, 34], [27, 4], [24, -30], [14, -52], [6, -58], [-6, -58], [-14, -52], [-24, -30], [-27, 4], [-22, 34], [-12, 58]]);
  fillStroke(g, linGrad(g, -27, 0, 27, 0, ['#1b1d1a', '#3d4329', '#5c6640', '#4c5433', '#232519']), '#0b0c0a', 1.1);
  g.fillStyle = 'rgba(102,76,52,0.45)';
  for (const [x, y, rx, ry] of [[-14, -20, 6, 11], [13, 18, 7, 7], [-12, 40, 5, 6], [12, -40, 5, 6]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.4, 0, TAU); g.fill(); }
  // panel seams and the raised spine
  g.strokeStyle = 'rgba(11,12,10,0.55)'; g.lineWidth = 0.8;
  for (const y of [-40, -16, 24]) { g.beginPath(); g.moveTo(-22, y); g.lineTo(22, y); g.stroke(); }
  g.beginPath(); g.moveTo(-9, -56); g.lineTo(-13, 46); g.moveTo(9, -56); g.lineTo(13, 46); g.stroke();
  g.beginPath(); g.roundRect(-6, -52, 12, 44, 3); fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#2a2d22', '#6b7548', '#2a2d22']), '#0b0c0a', 0.7);
  // missile bays either side of the spine, and the turbine intakes
  both(s => {
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.roundRect(s * 16 - 5, -30, 10, 20, 2); g.fill();
    g.fillStyle = '#383a35'; for (let k = 0; k < 4; k++) g.fillRect(s * 16 - 4, -28 + k * 5, 8, 1.4);
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(s * 9, -55, 3.4, 2, 0, 0, TAU); g.fill();
  });
  // one long tinted canopy, gunner forward
  g.beginPath(); g.moveTo(0, 55); g.bezierCurveTo(9, 51, 10, 31, 8, 19); g.lineTo(-8, 19); g.bezierCurveTo(-10, 31, -9, 51, 0, 55); g.closePath();
  fillStroke(g, linGrad(g, -9, 19, 9, 55, ['#8fb8c9', '#38545a', '#131c22']), '#0b0c0a', 0.8);
  g.strokeStyle = 'rgba(14,15,13,0.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-8, 37); g.lineTo(8, 37); g.stroke();
  // sensor ball under the nose, and the markings
  g.beginPath(); g.arc(0, 61, 2.6, 0, TAU); fillStroke(g, '#131c22', '#0b0c0a', 0.6);
  g.fillStyle = EN_RED; g.fillRect(-24, 5, 48, 3);
  g.fillStyle = '#d3cbb4'; g.fillRect(-19, 5.5, 4, 2); g.fillRect(15, 5.5, 4, 2);
  // the lift thrusters: armored ducts, fan faces up
  for (const [x, y, r] of THR_JETS) {
    g.beginPath(); g.arc(x, y, r + 3, 0, TAU);
    fillStroke(g, linGrad(g, x - r, y - r, x + r, y + r, ['#6b7548', '#3d4329', '#1b1d1a']), '#0b0c0a', 0.9);
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
    g.fillStyle = EN_RED; g.fillRect(x - 1, y - r - 3, 2, 2);
  }
}
function drawThrPod(g) {
  g.beginPath(); g.roundRect(-6, -14, 12, 28, 5); fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#2a2d22', '#5c6640', '#2a2d22']), '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d';
  for (const [x, y] of [[-2.6, 10], [2.6, 10], [0, 7], [-2.6, 4.5], [2.6, 4.5]]) { g.beginPath(); g.arc(x, y, 1.4, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-6, -8, 12, 2);
}

function buildTripwireSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.rdozer = P(32, 40, drawRDozer);
  SPR.rbridge = P(34, 64, drawRBridge);
  SPR.rpont = P(22, 46, drawRPont);
  SPR.roadblock = P(90, 26, drawRoadblock);
  SPR.tooth = P(20, 20, drawTooth);
  SPR.mine = P(12, 12, drawMine);
  SPR.demo = P(24, 40, drawDemoTruck);
  SPR.dboat = P(20, 40, drawDemoBoat);
  SPR.mortarPit = P(32, 30, drawMortarPit);
  SPR.mortarTube = P(14, 26, drawMortarTube);
  SPR.thresher = P(112, 136, drawThresher);
  SPR.thrPod = P(16, 32, drawThrPod);
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
Object.assign(FRIEND_TYPES, {
  rdozer: { spr: 'rdozer', hp: 100, r: 13, wreck: 16, size: 20 },
  rbridge: { spr: 'rbridge', hp: 100, r: 16, wreck: 24, size: 26 },
  rpont: { spr: 'rpont', hp: 60, r: 12, wreck: 15, size: 18 },
});
Object.assign(GROUND_TYPES, {
  roadblock: { spr: 'roadblock', hp: 240, rect: [42, 11], score: 800, credits: 120, size: 32, sh: 2 },
  tooth: { spr: 'tooth', hp: 55, r: 9, score: 200, credits: 25, size: 16, sh: 2 },
  mine: { spr: 'mine', hp: 4, r: 6, score: 100, credits: 10, size: 14, chain: 24, chainDmg: 2 },
  demo: { spr: 'demo', hp: 18, r: 12, score: 700, credits: 90, size: 22, sh: 2, chain: 44, chainDmg: 14, update: updateDemo },
  dboat: { spr: 'dboat', hp: 20, r: 12, score: 700, credits: 90, size: 22, water: true, sink: 1.2, update: updateDemoBoat },
  mortar: { spr: 'mortarPit', turret: 'mortarTube', hp: 30, r: 13, score: 800, credits: 100, size: 22, sh: 2, update: updateMortar },
});

// A demolition truck: picks a vehicle in the column, drives in off a side
// track and rams it. It carries a marked strike, so killing it in time saves
// the vehicle. A chevron at the edge of the screen gives a second's warning
// where it'll appear. Trucks keep to the bank they came in on: they never
// start in the Kessel or drive into it, and leave the span alone.
const DEMO_WARN = 1.3, DEMO_CLOSE = 60, DEMO_TURN = 2.4;
// which side of the Kessel a point is: -1 the near bank, 1 the far, 0 in the water
function twBank(x, d) { const m = Game.map; return d < m.riverS(x) - 3 ? -1 : d > m.riverN(x) + 3 ? 1 : 0; }
// where along the screen edge a truck can come in for target t, or null: on
// the target's bank, well clear of the water, with dry ground all the way in
function demoSpawnD(G, side, t, off) {
  const m = G.map, bank = twBank(t.x, t.d), x0 = side < 0 ? -22 : W + 22;
  if (!bank) return null;
  let d = t.d + off;
  if (bank < 0) d = Math.min(d, m.riverS(x0) - 34, m.riverS(clamp(x0, 0, W)) - 34);
  else d = Math.max(d, m.riverN(x0) + 34, m.riverN(clamp(x0, 0, W)) + 34);
  const y = groundY(d);
  if (y < 50 || y > H - 60) return null;
  for (let k = 1; k < 12; k++) {
    const f = k / 12;
    if (twBank(lerp(x0, t.x, f), lerp(d, t.d, f)) !== bank) return null;
  }
  return d;
}
function spawnDemo(G, side) {
  if (!G.col || G.state !== 'play') return;
  // (not the tail of the column, low on the screen: you couldn't get under it)
  const t = pickStrikeTarget(side < 0 ? 0 : W, TW.LEAD_Y, { kinds: ['ground'], minY: 300, maxY: H - 130,
    filter: f => demoSpawnD(G, side, f, 180) !== null });
  if (!t) return;
  const w = { side, d: demoSpawnD(G, side, t, rand(130, 230)) ?? demoSpawnD(G, side, t, 180) };
  G.demoWarn.push(w);
  if (!G.flags.demoWarnSfx || G.t - G.flags.demoWarnSfx > 1) { G.flags.demoWarnSfx = G.t; Sfx.warn(); }
  G.later(DEMO_WARN, () => {
    G.demoWarn = G.demoWarn.filter(e => e !== w);
    if (G.state === 'play' && friendAlive(t)) demoTruck(G, side, t, w.d);
  });
}
function demoTruck(G, side, t, d) {
  const x0 = side < 0 ? -22 : W + 22;
  // (it comes in square off the side track, and turns onto its target from there)
  const o = makeGround('demo', x0, d, {
    active: true, rot: side < 0 ? Math.PI / 2 : -Math.PI / 2, speed: 45, target: t, shore: twBank(x0, d),
  });
  o.strike = addStrike('ram', o, t);
  G.ground.push(o);
  if (!G.flags.demoTip) {
    G.flags.demoTip = true;
    // (not once it's gone: then it's no use, and the next truck can have it)
    G.later(0.8, () => {
      const m = G.say('tinker', "Truck coming in off the side track, Lead, loaded to the roof with charges! Stop it before it reaches them!", 'tip');
      if (m) { m.still = () => !o.dead; m.onDrop = () => { G.flags.demoTip = false; }; }
    });
  }
}

function updateDemo(o, dt) {
  const G = Game, m = G.map;
  if (o.target && !friendAlive(o.target)) { o.target = null; o.strike = null; }
  // its target's gone over the water (onto the span, or across): it gives up on it
  if (o.target && twBank(o.target.x, o.target.d) !== o.shore) {
    if (o.strike) o.strike.done = true;
    o.target = null; o.strike = null;
  }
  if (!o.target && !o.fleeing && G.state === 'play') {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 200, maxY: H - 130, near: true,
      filter: f => twBank(f.x, f.d) === o.shore });
    if (t) { o.target = t; o.strike = addStrike('ram', o, t); } else o.fleeing = true;
  }
  // It drives where it points, on the ground: it steers for an intercept,
  // matching the column's pace up the road and closing on its target at its
  // own, and turns onto that heading at a truck's rate. Fleeing, it drives
  // off the side of the map.
  let vx, vd;
  if (o.target) {
    const dx = o.target.x - o.x, dd = o.target.d - o.d, r = Math.hypot(dx, dd) || 1;
    vx = dx / r * DEMO_CLOSE; vd = dd / r * DEMO_CLOSE + (G.col && o.target.column ? G.col.v : 0);
    if (Math.hypot(vx, vd) < 30) { vx = dx / r * 30; vd = dd / r * 30; }   // (never stalls in front of it)
  } else { vx = (o.x < W / 2 ? -1 : 1) * 70; vd = 25; }
  o.rot = turnToward(o.rot, headingOf(vx, -vd), DEMO_TURN * dt);
  o.speed = moveToward(o.speed, Math.hypot(vx, vd), 80, dt);
  o.x += dirX(o.rot) * o.speed * dt; o.d -= dirY(o.rot) * o.speed * dt;
  // it can't drive into the Kessel: it runs along the bank instead
  if (o.shore < 0) o.d = Math.min(o.d, m.riverS(o.x) - 5);
  else if (o.shore > 0) o.d = Math.max(o.d, m.riverN(o.x) + 5);
  const [tx, td] = o.target ? [o.target.x, o.target.d] : [0, 0];
  o.sx = o.x; o.sy = groundY(o.d);
  if (chance(dt * 10)) FX.add({ kind: 'smoke', x: o.sx - dirX(o.rot) * 16 + rand(-3, 3), y: o.sy - dirY(o.rot) * 16, size: 4, grow: 12, life: 0.9, alpha: 0.35, ground: true, layer: 'ground' });
  if (o.target && dist2(o.x, o.d, tx, td) < 24 * 24) demoBlast(o);
  else if (o.fleeing && (o.x < -70 || o.x > W + 70 || o.sy > H + 60)) { o.dead = true; o.gone = true; }
  return false;
}

// a demolition charge going off on a vehicle (truck or boat)
function demoBlast(o) {
  const G = Game, t = o.target;
  if (o.strike) o.strike.done = true;
  o.dead = true; o.gone = true;
  explosion(o.sx, o.sy, 46, { ground: true });
  G.later(0.08, () => explosion(o.sx + rand(-14, 14), o.sy + rand(-14, 14), 30, { ground: true }));
  FX.add({ kind: 'glow', spr: SPR.glowO, x: o.sx, y: o.sy, size: 60, grow: 60, life: 0.4, alpha: 0.8, ground: true, layer: 'low' });
  if (!G.map.onWater(o.x, o.d)) Terrain.decal(o.x, o.d, 30, decalCrater(18));
  G.shake(8);
  if (friendAlive(t)) hurtFriend(t, STRIKE_KILL);
}

// A demolition boat: runs down the river to the bridge site, then puts its
// bow into the bank beside a vehicle and goes off.
function spawnDemoBoat(G, side) {
  if (!G.col || G.state !== 'play') return;
  const x = side < 0 ? -20 : W + 20, w = { side, d: G.map.riverMid(x) };
  G.demoWarn.push(w);
  Sfx.warn();
  G.later(DEMO_WARN, () => { G.demoWarn = G.demoWarn.filter(e => e !== w); if (G.state === 'play') demoBoat(G, side, x, w.d); });
}
function demoBoat(G, side, x, d) {
  const o = makeGround('dboat', x, d, { active: true, rot: side < 0 ? Math.PI / 2 : -Math.PI / 2, speed: 46, side });
  const t = pickStrikeTarget(TW.RX, TW.LEAD_Y, { kinds: ['ground'], minY: 300, maxY: H - 40, near: true });
  if (t) { o.target = t; o.strike = addStrike('ram', o, t); }
  G.ground.push(o);
  if (!G.flags.boatTip) { G.flags.boatTip = true; G.later(0.6, () => G.say('tinker', "Boats on the river, Lead! Coming down on the bridge site!", 'tip')); }
}

function updateDemoBoat(o, dt) {
  const G = Game, m = G.map;
  if (o.target && !friendAlive(o.target)) { o.target = null; o.strike = null; }
  if (!o.target && G.state === 'play') {
    const t = pickStrikeTarget(TW.RX, TW.LEAD_Y, { kinds: ['ground'], minY: 300, maxY: H - 30, near: true });
    if (t) { o.target = t; o.strike = addStrike('ram', o, t); }
  }
  // down the middle of the river to the site, then in to the near bank
  const gx = o.target ? o.target.x : TW.RX;
  const close = Math.abs(o.x - gx) < 56;
  const tx = gx + (close ? 0 : -o.side * 40), td = close ? m.riverS(gx) + 6 : m.riverMid(o.x + o.side * 30);
  o.rot = turnToward(o.rot, headingOf(tx - o.x, -(td - o.d)), 2.6 * dt);
  o.x += dirX(o.rot) * o.speed * dt; o.d -= dirY(o.rot) * o.speed * dt;
  o.d = clamp(o.d, m.riverS(o.x) + 5, m.riverN(o.x) - 5);
  o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 20, 0.6);
  if (close && o.d < m.riverS(o.x) + 9) {
    if (o.target) demoBlast(o);
    else { o.dead = true; o.gone = true; explosion(o.sx, o.sy, 30, { ground: true }); }
  }
  return false;
}

// A mortar pit: ranges on the column, two light rounds a time.
function updateMortar(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 2 * dt);
    return false;
  }
  o.strike = null;
  if (o.sy < 40 || o.sy > H - 220 || G.state !== 'play') return false;
  o.cd = (o.cd === undefined ? rand(0.8, 2) : o.cd) - dt;
  if (o.cd <= 0) {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: Math.max(300, o.sy + 40), maxY: H - 40 });
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.4, dur: 3.8 });
      o.cd = rand(8, 10);
      if (!G.flags.mortarTalk) { G.flags.mortarTalk = true; G.say('enemy', 'Mortar section, the column is on the Tarn road. Range on the trucks!', 'talk'); }
    } else o.cd = 1;
  }
  return false;
}

// ---------------------------------------------------------------------------
// The column: where it is, when it stops, and the camera that keeps pace
// ---------------------------------------------------------------------------
function columnInit(G) {
  const units = G.friends.filter(f => f.column).sort((a, b) => a.idx - b.idx);
  G.col = { d: TW.LEAD_Y, v: TW.COL_V, units, halt: null, haltT: 0, gone: false };
  // the obstacles, in order up the road
  const R = makeRng(G.seed ^ 0x2545f491);
  G.obst = [
    { kind: 'roadblock', d: TW.OB1, units: G.ground.filter(o => o.obst === 0), revealed: true },
    { kind: 'mines', d: TW.OB2, units: [], revealed: false,
      spots: Array.from({ length: 8 }, (_, k) => { const d = TW.OB2 + k * 12 + R.range(-3, 3); return [G.map.roadX(d) + R.range(-11, 11), d]; }) },
    { kind: 'teeth', d: TW.OB3, units: G.ground.filter(o => o.obst === 2), revealed: true },
  ];
  for (const g of G.obst) { g.cleared = false; g.forced = false; g.max = g.units.reduce((s, o) => s + o.def.hp, 0); }
  G.bridge = null;
}

// the first thing still across the road, and where the head of the column stops for it
function columnStop(G) {
  const c = G.col;
  let stopAt = TW.BHEAD, why = 'head';
  if (c.gone) return [stopAt, why];
  for (const g of G.obst) {
    if (g.cleared) continue;
    if (g.d - 64 < stopAt) { stopAt = g.d - 64; why = g; }
    break;
  }
  if (!(G.bridge && G.bridge.done) && TW.STOP < stopAt) { stopAt = TW.STOP; why = 'river'; }
  return [stopAt, why];
}

function columnUpdate(G, dt) {
  const c = G.col;
  if (!c) return;
  // obstacles cleared, by you or by the engineers
  for (const g of G.obst) {
    if (g.cleared) continue;
    if (g.kind === 'mines' && !g.revealed && c.d > g.d - 270 && !c.gone) revealMines(G, g);
    if (g.revealed && g.units.length && g.units.every(o => o.dead)) obstacleCleared(G, g);
  }
  if (!c.gone && !c.units.some(friendAlive)) columnLost(G);

  const [stopAt, why] = columnStop(G);
  const dist = stopAt - c.d;
  const want = Math.min(TW.COL_V, Math.sqrt(Math.max(0, 2 * TW.ACC * dist)));
  c.v = Math.min(want, c.v + TW.ACC * dt);
  c.d = Math.min(stopAt, c.d + c.v * dt);
  const halted = dist < 1.5 && why !== 'head';
  if (halted && c.halt !== why) { c.halt = why; c.haltT = 0; onHalt(G, why); }
  else if (!halted && c.halt) { c.halt = null; }
  if (c.halt) c.haltT += dt;
  if (c.halt && c.halt.kind && c.haltT > TW.CLEAR_T && !c.halt.forcing) forceObstacle(G, c.halt);

  // the vehicles, nose to tail along the road
  c.units.forEach((f, i) => {
    if (f.dead) return;
    f.d = c.d - i * TW.GAP;
    f.x = G.map.roadX(f.d);
    f.rot = headingOf(G.map.roadDX(f.d), -1);
    if (c.v > 8 && chance(dt * 4)) FX.add({ kind: 'smoke', x: f.sx - dirX(f.rot) * 16 + rand(-4, 4), y: f.sy - dirY(f.rot) * 16, size: 3, grow: 12, life: 0.9, alpha: 0.25, ground: true, layer: 'ground' });
  });

  // the camera keeps the head of the column where it should be on screen
  if (G.state === 'play' && !G.flags.bossDown) {
    const e = H - (c.d - G.cam) - TW.LEAD_Y;
    const s = clamp(c.v - 2 * e, 0, 140);
    G.scroll = G.targetScroll = s;
  }
}

function onHalt(G, why) {
  const c = G.col;
  if (why === 'river') { startBridge(G); return; }
  if (!why.kind) return;
  // what comes for a column that sits still
  const g = why, live = () => c.halt === g && G.state === 'play';
  const pack = {
    roadblock: [[2, () => G.say('marrick', "All stop! Block across the road. Shift it for us, Kestrel. We're sitting ducks here.", 'tip')],
      [4, () => spawnDemo(G, -1)], [10, () => spawnDemo(G, 1)], [15, () => runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] })], [20, () => spawnDemo(G, -1)]],
    mines: [[4, () => spawnDemo(G, 1)], [5, () => spawnDemo(G, -1)], [11, () => runWave({ type: 'strike', kind: 'bomber', minY: 380, maxY: 650, wait: 3 })], [18, () => spawnDemo(G, 1)]],
    teeth: [[2, () => G.say('marrick', "Tank traps! Can't go round, the verges are mined. Knock them flat, Kestrel!", 'tip')],
      [4, () => spawnDemo(G, 1)], [9, () => runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] })], [14, () => spawnDemo(G, -1)], [19, () => spawnDemo(G, 1)]],
  }[g.kind];
  for (const [t, fn] of pack) G.later(t, () => { if (live()) fn(); });
}

function revealMines(G, g) {
  g.revealed = true;
  for (const [x, d] of g.spots) {
    const o = makeGround('mine', x, d, { active: true, obst: 1 });
    G.ground.push(o); g.units.push(o);
  }
  g.max = g.units.reduce((s, o) => s + o.def.hp, 0);
  G.showNotice('MINES ON THE ROAD', 'Shoot them clear so the column can pass', PC.amber);
  Sfx.warn();
  G.say('marrick', "Detector's screaming! Mines on the road ahead. All stop! Kestrel, shoot them off the road for us.", 'tip');
}

function obstacleCleared(G, g) {
  g.cleared = true;
  if (!g.forced) {
    G.objectiveHit('road');
    const c = G.col;
    if (c.halt === g) G.say('marrick', pick(["Road's clear! Column, forward!", "That's it gone. Move, move!", "Clear! Thank you, Kestrel. Rolling."]), 'talk');
  }
}

// the engineers run out of patience and blow it themselves
function forceObstacle(G, g) {
  g.forcing = true;
  G.say('marrick', "We can't sit here any longer. Sappers forward, charges on it! Heads down!", 'talk');
  G.later(3.5, () => {
    if (g.cleared) return;
    g.forced = true;
    g.units.forEach((o, i) => G.later(i * 0.12, () => { if (!o.dead) killGround(o, true); }));
  });
}

function columnLost(G) {
  const c = G.col;
  c.gone = true;
  if (G.bridge && !G.bridge.done) G.bridge.done = true;
  G.say('varga', "We've lost the column. Every vehicle. Damn it. Push on to the crossing, Kestrel, and make them pay for it.", 'talk');
}

// ---------------------------------------------------------------------------
// The bridge: the column halts at the water and the span goes across.
// An opening set [time, what, x], then it keeps coming, air and ground in
// turn, until the span is across (a little faster past halfway).
// ---------------------------------------------------------------------------
const BRIDGE_OPEN = [
  [3, 'boat', -1], [5, 'spg', 170], [7, 'cross'], [9, 'lancer'], [11, 'boat', 1], [12.5, 'howler', 430], [14, 'uturn'],
];
const BRIDGE_CYCLE = [
  ['bomber'], ['spg', 470], ['boats'], ['sine'], ['howler', 160], ['demo'], ['lancer'], ['boat', -1], ['vulture'],
  ['spg', 300], ['cross'], ['transport'], ['boats'], ['uturn'], ['demo'], ['bomber'], ['sine'], ['howler', 440],
];

function startBridge(G) {
  if (G.bridge) return;
  G.bridge = { p: 0, t: 0, done: false, on: true };
  G.showBanner('BRIDGE THE KESSEL', 'Hold the crossing while the span goes in', 3.2, PC.amber);
  G.say('marrick', "Here's the river. Bridge-layer forward, and get that span across! Kestrel, keep them off us for half a minute.", 'brief');
  for (const [t, what, x] of BRIDGE_OPEN) G.later(t, () => { if (G.bridge && !G.bridge.done && G.state === 'play') bridgeThreat(G, what, x); });
  let i = 0;
  const next = () => {
    const b = G.bridge;
    if (!b || b.done || G.state !== 'play') return;
    const [what, x] = BRIDGE_CYCLE[i++ % BRIDGE_CYCLE.length];
    bridgeThreat(G, what, x);
    G.later(rand(2.4, 3.2) * (b.p > 0.5 ? 0.85 : 1), next);
  };
  G.later(16, next);
  G.later(10, () => { if (G.bridge && !G.bridge.done) G.say('enemy', 'Engineers at the Tarn crossing! Assault guns to the north bank, fire on the bridge!', 'talk'); });
}

function bridgeThreat(G, what, x) {
  const m = G.map;
  if (what === 'boat') spawnDemoBoat(G, x);
  else if (what === 'boats') { spawnDemoBoat(G, -1); G.later(0.8, () => spawnDemoBoat(G, 1)); }
  else if (what === 'demo') { spawnDemo(G, -1); G.later(1.4, () => spawnDemo(G, 1)); }
  else if (what === 'spg' || what === 'howler') {
    const x0 = clamp(x + rand(-20, 20), 50, W - 50), d0 = G.cam + H + 60;
    G.ground.push(makeGround(what, x0, d0, {
      barrage: true, active: true, route: [[x0, m.riverN(x0) + rand(60, 90)]], ri: 0, speed: 50,
      rot: Math.PI, trot: Math.PI, cd: rand(0.6, 1.4), tag: 'bridgeguns',
    }));
  } else if (what === 'lancer') runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [160, 440] });
  else if (what === 'bomber') runWave({ type: 'strike', kind: 'bomber', minY: 380, maxY: 650, wait: 3 });
  else if (what === 'cross') runWave({ type: 'cross', left: chance(0.5), n: 5 });
  else if (what === 'uturn') runWave({ type: 'uturn', left: chance(0.5), n: 6 });
  else if (what === 'sine') runWave({ type: 'sine', x: rand(160, 440), n: 6 });
  else if (what === 'vulture') runWave({ type: 'vulture', xs: [chance(0.5) ? 170 : 430] });
  else if (what === 'transport') runWave({ type: 'transport', x: 300, drop: 'credits', escorts: true });
}

function bridgeUpdate(G, dt) {
  const b = G.bridge;
  if (!b || b.done || !b.on) return;
  b.t += dt;
  const layer = G.col.units.find(f => f.kind === 'rbridge');
  const rate = friendAlive(layer) ? 1 : 0.62;
  if (!friendAlive(layer) && !b.slowTalk) { b.slowTalk = true; G.say('marrick', "Bridge-layer's gone! Pontoons in the water, we'll float it across by hand. It'll take longer!", 'talk'); }
  b.p = Math.min(1, b.p + dt * rate / TW.BRIDGE_T);
  if (b.p >= 0.5 && !b.half) { b.half = true; G.say('marrick', "Halfway across! Keep it up, Kestrel!", 'talk'); }
  if (b.p >= 1) {
    b.done = true; b.on = false;
    G.showBanner('BRIDGE IN', 'The column is crossing', 2.6, PC.greenHi);
    G.objectiveHit('bridge');
    Sfx.pickup();
    G.say('marrick', "Span's across and she's holding! Column, over the bridge, and don't stop on it!", 'talk');
  }
}

// ---------------------------------------------------------------------------
// The Thresher: a jet-lift gunship. Pods fire marked rockets at the column
// (destroy both and it can't); the chin gun, pod salvos and the missile
// swarms from its hull bays are for you, and the swarms keep coming
// whatever you take off it.
// ---------------------------------------------------------------------------
const THR = { HULL: 1500, POD: 160, CHIN: 140, Y: 225 };

function spawnThresher(G) {
  const part = (hp, ox, oy, extra) => Object.assign({ hp, max: hp, ox, oy, alive: true, flash: 0, muzzle: 0 }, extra);
  G.boss = {
    impl: THRESHER, x: W / 2, y: -170, t: 0, state: 'enter', hp: THR.HULL, maxHp: THR.HULL, flash: 0,
    pods: [-1, 1].map(s => part(THR.POD, s * 46, 8, { side: s })),
    chin: part(THR.CHIN, 0, 58, { rot: Math.PI, fireT: 2.5, burst: 0, burstT: 0 }),
    rotor: 0, spin: 0, vx: 0, vy: 0, tx: W / 2, ty: THR.Y, moveT: 0,
    strikeT: 5, salvoT: 3.5, swarmT: 4, doorT: 2, door: 1, salvoSide: 1, ph2: false, noBump: true, bump: [44, 50], dyingT: 0,
  };
  Sfx.flyby();
}

const thrParts = b => [...b.pods, b.chin];

const THRESHER = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    b.rotor += dt * (b.state === 'dying' ? 9 : 26);   // the lift fans
    for (const q of thrParts(b)) { q.flash -= dt; q.muzzle -= dt; }
    if (b.state === 'enter') {
      const u = clamp(b.t / 4, 0, 1);
      b.y = lerp(-170, THR.Y, easeOutCubic(u));
      if (u >= 1) { b.state = 'fight'; b.t = 0; b.noBump = false; thrEscorts(G); }
    } else if (b.state === 'fight') {
      // hover from point to point, sliding over to line up rocket runs
      b.moveT -= dt;
      if (b.moveT <= 0) {
        b.moveT = rand(3.2, 4.6) / (b.ph2 ? 1.3 : 1);
        b.tx = clamp(p.x + rand(-160, 160), 110, W - 110);
        b.ty = rand(200, b.ph2 ? 320 : 285);   // low enough to stay clear of the radio box
      }
      const k = b.ph2 ? 3.2 : 2.4;
      b.vx += ((b.tx - b.x) * k * k - 2 * k * b.vx) * dt;
      b.vy += ((b.ty - b.y) * k * k - 2 * k * b.vy) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (p.alive && G.state === 'play') thrAttacks(b, dt);
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      b.spin += dt * 5; b.y += 40 * dt; b.x += 30 * dt * Math.sign(W / 2 - b.x || 1);
      if (chance(dt * 16)) explosion(b.x + rand(-40, 40), b.y + rand(-50, 50), rand(16, 30));
      if (b.dyingT <= 0) {
        for (let k = 0; k < 6; k++) explosion(b.x + rand(-50, 50), b.y + rand(-50, 50), rand(30, 50));
        explosion(b.x, b.y, 100);
        G.whiteout = 0.5; G.shake(20);
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    // the lift jets kick up dust from the ground below her
    if (b.state !== 'dying' && chance(dt * 9)) {
      const [ox, oy] = pick(THR_JETS);
      smokePuff(b.x + 46 + ox + rand(-8, 8), b.y + 80 + oy + rand(-8, 8), rand(7, 12), { alpha: 0.28, vy: rand(-10, 10), vx: (ox > 0 ? 1 : -1) * 20 });
    }
    // damage smoke
    if (b.hp < b.maxHp * 0.5 && chance(dt * 12)) smokePuff(b.x + rand(-10, 10), b.y - 16, rand(6, 11), { layer: 'high', vy: -60, alpha: 0.5 });
    for (const q of b.pods) if (!q.alive && chance(dt * 8)) smokePuff(b.x + q.ox, b.y + q.oy, rand(5, 8), { layer: 'high', vy: -50, alpha: 0.5 });
  },

  hit(b, x, y, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return false;
    const dx = x - b.x, dy = y - b.y;
    for (const q of thrParts(b)) {
      if (q.alive && (dx - q.ox) ** 2 + (dy - q.oy) ** 2 < 13 * 13) { thrPartHit(b, q, dmg); return true; }
    }
    if ((dx * dx) / (26 * 26) + ((dy - 4) ** 2) / (60 * 60) < 1) { this.damage(b, dmg); return true; }
    for (const [ox, oy, r] of THR_JETS) if ((dx - ox) ** 2 + (dy - oy) ** 2 < (r + 3) ** 2) { this.damage(b, dmg); return true; }
    if (Math.abs(dx) < 52 && dy > 0 && dy < 12) { this.damage(b, dmg * 0.5); return true; }
    return false;
  },

  damage(b, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    b.hp -= dmg; b.flash = 0.04;
    if (!b.ph2 && b.hp < b.maxHp * 0.5) {
      b.ph2 = true;
      Game.say('tinker', "She's smoking, Lead! Watch the doors, the gunners are opening up!", 'tip');
      Game.later(2.2, () => Game.say('enemy', 'Thresher is hit! Going in low. I will finish that column if it is the last thing I do!', 'talk'));
    }
    if (b.hp <= 0) thrDown(b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.thresher, b.x + 46, b.y + 80, b.spin, 0.9, 0.3, 1, 'shadow');
    // the jets' downwash scouring the ground
    if (b.state === 'dying') return;
    for (const [ox, oy, r] of THR_JETS) {
      const x = b.x + 46 + ox * 0.9, y = b.y + 80 + oy * 0.9, k = 1 + 0.08 * Math.sin(b.t * 7 + ox);
      ctx.fillStyle = 'rgba(160,156,141,0.1)'; ctx.beginPath(); ctx.arc(x, y, r * 2.4 * k, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(211,203,180,0.14)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r * 2.4 * k, 0, TAU); ctx.stroke();
    }
  },

  draw(ctx, b) {
    drawSpr(ctx, SPR.thresher, b.x, b.y, b.spin);
    if (b.flash > 0) drawSpr(ctx, SPR.thresher, b.x, b.y, b.spin, 1, 0.16, 1, 'white');
    if (b.state === 'dying') { thrJets(ctx, b); return; }
    for (const q of b.pods) {
      const x = b.x + q.ox, y = b.y + q.oy + 4;
      if (!q.alive) { drawPartWreck(ctx, x, y, 9, 0, q.ox * 0.05 + q.oy * 0.03); continue; }
      drawSpr(ctx, SPR.thrPod, x, y);
      if (q.flash > 0) drawSpr(ctx, SPR.thrPod, x, y, 0, 1, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, x - 8, y + 6, 16, 16); ctx.globalCompositeOperation = 'source-over'; }
    }
    const n = b.chin, nx = b.x + n.ox, ny = b.y + n.oy;
    if (n.alive) {
      drawSpr(ctx, SPR.bossTurret, nx, ny, n.rot, 0.5);
      if (n.flash > 0) drawSpr(ctx, SPR.bossTurret, nx, ny, n.rot, 0.5, 0.7, 1, 'white');
      if (n.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, nx + dirX(n.rot) * 13 - 7, ny + dirY(n.rot) * 13 - 7, 14, 14); ctx.globalCompositeOperation = 'source-over'; }
    } else { ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.ellipse(nx, ny, 7, 6, 0, 0, TAU); ctx.fill(); }
    thrJets(ctx, b);
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    for (const q of thrParts(b)) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
    L.push({ ref: b, x: b.x, y: b.y + 18, seek: true });
  },
};

// the lift thrusters, live: a hot glow round each duct where the jet blows
// down past the rim, and the fan turning inside it
function thrJets(ctx, b) {
  const c = Math.cos(b.spin), s = Math.sin(b.spin), dying = b.state === 'dying';
  const at = ([ox, oy]) => [b.x + ox * c - oy * s, b.y + ox * s + oy * c];
  ctx.globalCompositeOperation = 'lighter';
  THR_JETS.forEach((j, i) => {
    if (dying && i % 2) return;   // half of them out as she goes down
    const [x, y] = at(j), r = j[2], f = 0.75 + 0.25 * Math.sin(b.t * 31 + i * 1.9);
    ctx.globalAlpha = 0.5 * f; ctx.drawImage(SPR.glowO.img, x - r * 2, y - r * 2, r * 4, r * 4);
    ctx.globalAlpha = 0.7 * f; ctx.drawImage(SPR.glowY.img, x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  });
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  THR_JETS.forEach((j, i) => {
    const [x, y] = at(j), r = j[2];
    ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5c5d55'; ctx.lineWidth = 1.3;
    for (let k = 0; k < 4; k++) {
      const a = b.rotor * (i % 2 ? -1 : 1) + k * TAU / 4;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3); ctx.lineTo(x + Math.cos(a + 0.35) * r * 0.82, y + Math.sin(a + 0.35) * r * 0.82); ctx.stroke();
    }
    ctx.fillStyle = '#4a4c46'; ctx.beginPath(); ctx.arc(x, y, r * 0.28, 0, TAU); ctx.fill();
  });
}

function thrPartHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const x = b.x + q.ox, y = b.y + q.oy;
  explosion(x, y, 28);
  G.reward(x, y, 1000, 150);
  THRESHER.damage(b, 80);
  if (q === b.chin) G.say('control', "Her chin gun's out, Kestrel!", 'tip');
  else if (b.pods.every(e => !e.alive)) G.say('marrick', "Both her rocket pods are gone! She can't touch us now. Thank you, Kestrel!", 'talk');
  else G.say('tinker', "One pod down! Take the other and she's got nothing for the column!", 'tip');
}

function thrDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 2.8; b.hp = 0; b.noBump = true;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 10000, 1600);
  G.objectiveHit('boss');
  G.stats.airKills++;
  G.say('enemy', 'Thresher is going down! Lift jets failing, I cannot hold her!', 'talk');
}

function thrAttacks(b, dt) {
  const G = Game, p = G.player, sp = b.ph2 ? 1.25 : 1;
  // chin gun: aimed bursts of five
  const n = b.chin;
  if (n.alive) {
    const nx = b.x + n.ox, ny = b.y + n.oy;
    n.rot = turnToward(n.rot, aimFrom(nx, ny), 2.6 * dt);
    if (n.burst > 0) {
      n.burstT -= dt;
      if (n.burstT <= 0) { n.burst--; n.burstT = 0.1; n.muzzle = 0.05; eShot(nx + dirX(n.rot) * 12, ny + dirY(n.rot) * 12, n.rot + rand(-0.05, 0.05), 245, SPR.bOrange, 6); Sfx.eshot(); }
    } else {
      n.fireT -= dt * sp;
      if (n.fireT <= 0) { n.burst = 5; n.burstT = 0; n.fireT = rand(2.1, 2.6) / G.diff; }
    }
  }
  const pods = b.pods.filter(q => q.alive);
  // rocket salvos at you, one pod then the other
  b.salvoT -= dt * sp;
  if (b.salvoT <= 0 && pods.length) {
    b.salvoT = rand(4.4, 5.2) / G.diff;
    b.salvoSide = -b.salvoSide;
    const q = pods.find(e => e.side === b.salvoSide) || pods[0];
    const x = b.x + q.ox, y = b.y + q.oy + 14, aim = aimFrom(x, y);
    for (let k = 0; k < 4; k++) G.later(k * 0.12, () => {
      if (G.boss !== b || b.state !== 'fight' || !q.alive) return;
      q.muzzle = 0.06;
      eShot(b.x + q.ox, b.y + q.oy + 14, aim + (k - 1.5) * 0.09, 230, SPR.bRed, 8, 5.5);
    });
    Sfx.missile();
  }
  // missile swarms from the bays in her hull: they fan out wide and curl in
  // on you, and taking her pods off doesn't stop them
  b.swarmT -= dt * sp;
  if (b.swarmT <= 0) {
    b.swarmT = (b.ph2 ? rand(3.0, 3.5) : rand(3.8, 4.4)) / G.diff / ngpMslR();
    const n = ngpMslN(b.ph2 ? 8 : 6);
    for (let k = 0; k < n; k++) G.later(k * 0.09, () => {
      if (G.boss !== b || b.state !== 'fight') return;
      const s = k % 2 ? 1 : -1, u = (Math.floor(k / 2) + 0.5) / (n / 2);
      launchMissile(b.x + s * 16, b.y - 20, Math.PI + s * (0.5 + u * 1.1));
    });
    if (!G.flags.thrSwarmTip) { G.flags.thrSwarmTip = true; G.later(1, () => G.say('tinker', "Missile swarm off her back, Lead! Flares, or cut a hole through them!", 'tip')); }
  }
  // marked rockets at the column: a pair, both from one pod if it has to
  b.strikeT -= dt;
  if (b.strikeT <= 0 && pods.length) {
    b.strikeT = rand(9, 11) / sp;
    const t = pickStrikeTarget(b.x, b.y, { kinds: ['ground'], minY: 340, maxY: H - 40 });
    if (t) {
      const from = pods.length === 2 ? pods : [pods[0], pods[0]];
      from.forEach((q, i) => G.later(i * 0.25, () => {
        if (G.boss !== b || b.state !== 'fight' || !q.alive || !friendAlive(t)) return;
        q.muzzle = 0.1;
        strikeMissile(b.x + q.ox, b.y + q.oy + 14, Math.PI + (i ? 0.3 : -0.3) * q.side, t, STRIKE_HALF);
      }));
      if (!G.flags.thrStrikeTip) { G.flags.thrStrikeTip = true; G.later(1.2, () => G.say('tinker', "Marked rockets on the column! Shoot them down, Lead, or take out the pods!", 'tip')); }
    }
  }
  // burning: the door gunners spray fans, one side then the other
  if (b.ph2) {
    b.doorT -= dt;
    if (b.doorT <= 0) {
      b.doorT = 2.3 / G.diff; b.door = -b.door;
      const gx = b.x + b.door * 18, gy = b.y + 26;
      eFan(gx, gy, aimFrom(gx, gy), 5, 0.6, 190, SPR.bPink, 7);
      Sfx.eshot();
    }
  }
}

// the Thresher's escort, and transports to keep the racks full
function thrEscorts(G) {
  const seq = [
    { type: 'cross', left: true, n: 5 }, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] },
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'transport', x: 300, drop: 'ammoMain' },
    'demo', { type: 'uturn', left: false, n: 5 }, { type: 'strike', kind: 'bomber', minY: 380, maxY: 650, wait: 3 },
    { type: 'transport', x: 200, drop: 'ammoSpecial' }, { type: 'vulture', xs: [300] }, 'demo',
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (!b || b.impl !== THRESHER || b.state !== 'fight' || G.state !== 'play') return;
    const w = seq[i++ % seq.length];
    if (w === 'demo') { spawnDemo(G, -1); G.later(1.5, () => spawnDemo(G, 1)); } else runWave(w);
    G.later(9, next);
  };
  G.later(6, next);
}

function tripwireBar(G) {
  const b = G.boss;
  if (b && b.impl === THRESHER && b.state !== 'dying') {
    const parts = thrParts(b);
    const hp = Math.max(0, b.hp) + parts.reduce((s, q) => s + (q.alive ? Math.max(0, q.hp) : 0), 0);
    const max = THR.HULL + parts.reduce((s, q) => s + q.max, 0);
    return ['THRESHER', hp / max, `PODS ${b.pods.filter(q => q.alive).length}/2`];
  }
  const br = G.bridge;
  if (br && br.on && !br.done) return ['BRIDGE', br.p, `${Math.floor(br.p * 100)}%`];
  const c = G.col;
  if (c && c.halt && c.halt.kind && G.state === 'play') {
    const g = c.halt, left = g.units.reduce((s, o) => s + (o.dead ? 0 : Math.max(0, o.hp)), 0);
    return ['ROAD BLOCKED', g.max ? left / g.max : 0, 'COLUMN HALTED'];
  }
  return null;
}

// brackets on whatever is holding the column up
function tripwireDrawHud(ctx, G) {
  const c = G.col;
  if (!c || G.state !== 'play') return;
  const blink = Math.floor(G.t * 4) % 2 === 0;
  // where a demolition truck is about to come in
  for (const w of G.demoWarn) {
    const y = Math.round(clamp(groundY(w.d), 60, H - 120) * PX), x = w.side < 0 ? 3 : LW - 4, s = -w.side;
    if (!blink) continue;
    ctx.fillStyle = PC.redHi;
    for (let k = 0; k < 4; k++) { ctx.fillRect(x + s * k, y - k, 1, 1 + k * 2); ctx.fillRect(x + s * (k + 4), y - k, 1, 1 + k * 2); }
  }
  for (const g of G.obst) {
    if (g.cleared || !g.revealed || g.d - c.d > 520) continue;
    for (const o of g.units) {
      if (o.dead || o.sy < 0 || o.sy > H) continue;
      bracket(ctx, Math.round(o.sx * PX), Math.round(o.sy * PX), markSize(o) + 1, c.halt === g && blink ? PC.redHi : PC.amber);
    }
  }
}

// the span going across, drawn over the river
// (under the column, which drives over it)
function tripwireDrawUnder(ctx, G) {
  const b = G.bridge;
  if (!b) return;
  const m = G.map, x = TW.RX, d0 = m.riverS(x) - 8, d1 = m.riverN(x) + 8;
  const len = (d1 - d0) * (b.done ? 1 : b.p);
  if (len < 1) return;
  const y0 = groundY(d0), y1 = groundY(d0 + len);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 13 + 4, y1 + 5, 26, y0 - y1);
  ctx.fillStyle = '#5c5d55'; ctx.fillRect(x - 13, y1, 26, y0 - y1);
  ctx.fillStyle = '#88867b'; ctx.fillRect(x - 13, y1, 3, y0 - y1); ctx.fillRect(x + 10, y1, 3, y0 - y1);
  ctx.fillStyle = '#383a35';
  for (let y = y0 - 6; y > y1; y -= 7) ctx.fillRect(x - 10, Math.round(y), 20, 1);
  if (!b.done) {
    // the end of the span, still being pushed out
    ctx.fillStyle = '#c79a2e'; ctx.fillRect(x - 13, y1 - 2, 26, 2);
    if (Math.floor(G.t * 8) % 2) { ctx.fillStyle = '#fff6d6'; ctx.fillRect(x + rand(-10, 10), y1 + rand(0, 4), 2, 2); }
  }
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots comes into view
// during them (camera 1370-1900, 4050-4650, 5750-6170, 7650-8060, 8550-9066).
// ---------------------------------------------------------------------------
function placeTripwire(m, seed) {
  const R = makeRng(seed ^ 0x1f83d9ab);
  const { list, add, reserve, place, finish } = groundPlacer(m);
  const side = (d, lo, hi) => clamp(m.roadX(d) + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi), 40, W - 40);
  const facing = k => (k === 'tank' || k === 'htank' ? { rot: Math.PI, trot: Math.PI } : k === 'mortar' ? { tag: 'mortars', trot: Math.PI } : { trot: Math.PI });

  // Marrick's column, nose to tail on the road
  TW_COLUMN.forEach((k, i) => {
    const d = TW.LEAD_Y - i * TW.GAP;
    list.push(makeFriend(k, m.roadX(d), d, { tag: 'column', column: true, idx: i, rot: headingOf(m.roadDX(d), -1) }));
  });

  // the old front: a roadblock in the gap, a bunker either side
  const rb = add('roadblock', m.roadX(TW.OB1), TW.OB1, { obst: 0 });
  reserve(rb.x, rb.d, 46);
  for (const s of [-1, 1]) place('bunker', m.roadX(TW.OB1 + 40) + s * 96, TW.OB1 + 40, { trot: Math.PI });
  place('aa', side(TW.OB1 + 90, 170, 250), TW.OB1 + 90);

  // Tarn heath
  for (const [k, d] of [['mortar', 3100], ['aa', 3200], ['tank', 3350], ['flak', 3450], ['mortar', 3600], ['hailstorm', 3750],
    ['aa', 3900], ['mortar', 4050], ['htank', 4200], ['flak', 4320], ['mortar', 4450], ['aa', 4560]]) place(k, side(d, 80, 230), d, facing(k));

  // the minefield is laid at the start (see columnInit); Tarnholt beyond it
  for (const [k, d] of [['bunker', 5500], ['aa', 5580], ['mortar', 5680], ['tank', 5900], ['flak', 6000], ['htank', 6110], ['aa', 6220], ['bunker', 6290]]) place(k, side(d, 60, 200), d, facing(k));
  place('howler', m.church.x - 4, m.church.d - 70, { barrage: true, rot: Math.PI, trot: Math.PI, tag: 'village' });

  // the Tarn line: teeth across the road
  [-32, -16, 0, 16, 32].forEach((ox, i) => {
    const d = TW.OB3 + (i % 2 ? 8 : -8), x = m.roadX(d) + ox;
    add('tooth', x, d, { obst: 2 }); reserve(x, d, 10);
  });

  // the meadows down to the river
  for (const [k, d] of [['mortar', 7020], ['aa', 7140], ['tank', 7280], ['sam', 7400], ['flak', 7540], ['mortar', 7680], ['hailstorm', 7820], ['aa', 7930], ['tank', 8030]]) place(k, side(d, 80, 240), d, facing(k));

  // the far bank, out of sight while the bridge goes in
  for (const [k, d] of [['aa', 8890], ['bunker', 8970], ['flak', 9060], ['tank', 9150], ['aa', 9250]]) place(k, side(d, 70, 220), d, facing(k));
  return finish();
}

// ---------------------------------------------------------------------------
// Script. Camera positions: the camera keeps pace with the column, so these
// come round more slowly than on other missions, and not at all while it's halted.
// ---------------------------------------------------------------------------
function tripwireScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const demo = (d, sides) => S.push({ d, fn: G => sides.forEach((s, i) => G.later(i * 1.4, () => spawnDemo(G, s))) });

  S.push({ d: 0, banner: true });
  brief(20, 'varga', "Kestrel, Varga. That's Captain Marrick's engineers on the Tarn road below you. The Breakthrough needs a bridge over the Kessel by tonight, and Marrick is going to build it. Get him there.");
  brief(30, 'marrick', "Marrick, Ninth Field Engineers. Glad of the company. We stop for nothing but what's across the road. If something is, you shift it, or we sit there and get shelled.");
  chat(520, 'tinker', "Kestrel Two on your wing. Eight vehicles down there, Lead. Let's bring back eight.");
  wave(700, { type: 'column', x: 200, n: 5 });
  wave(900, { type: 'sine', x: 420, n: 6 });
  demo(1000, [1]);
  wave(1200, { type: 'cross', left: true, n: 5 });
  brief(1370, 'marrick', "That's the old front ahead. There's a block across the gap in their wire. Clear it before we get there and we won't even slow down.");

  // Tarn heath
  wave(1950, { type: 'uturn', left: false, n: 5 });
  wave(2350, { type: 'cross', left: false, n: 5 });
  wave(2600, { type: 'hover', xs: [160, 440] });
  demo(2800, [-1]);
  wave(3000, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(3200, { type: 'vulture', xs: [300] });
  demo(3400, [1, -1]);
  wave(3450, { type: 'strike', kind: 'bomber', minY: 380, maxY: 650, wait: 3 });
  wave(3600, { type: 'transport', x: 250, drop: 'ammoSpecial' });
  wave(3900, { type: 'uturn', left: true, n: 5 });
  chat(3850, 'enemy', 'Tarn sector to all teams: the engineer column is through the old line. Stop it before the river!');
  brief(4000, 'control', "Kestrel, Harrow Control. Our sappers think the road's mined past the old line. Marrick's dozer carries a detector. Watch the road for them.");

  // Tarnholt
  wave(4650, { type: 'sine', x: 180, n: 6 });
  demo(4850, [-1]);
  wave(5050, { type: 'strike', kind: 'bomber', minY: 380, maxY: 650, wait: 4 });
  wave(5200, { type: 'vulture', xs: [440], drop: 'repair' });
  chat(5300, 'enemy', 'Rocket battery in Tarnholt church square. The column is in range. Fire!');
  demo(5400, [1]);
  wave(5500, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  wave(5620, { type: 'cross', left: true, n: 5 });
  brief(5750, 'tinker', "Lead, there's a line of concrete teeth across the whole valley past the village. The road's plugged with them too.");

  // the meadows
  wave(6450, { type: 'uturn', left: false, n: 6 });
  demo(6650, [1, -1]);
  wave(6850, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(7000, { type: 'strike', kind: 'bomber', minY: 380, maxY: 650, wait: 4 });
  wave(7200, { type: 'lancer', xs: [200, 400] });
  wave(7350, { type: 'transport', x: 350, drop: 'ammoMain', escorts: true });
  demo(7450, [-1]);
  wave(7550, { type: 'vulture', xs: [160] });
  brief(7580, 'marrick', "There's the Kessel. Bridge-layer goes in first. Half a minute and she spans it. Keep them off the far bank while she's working.");

  // over the river (after the bridge)
  chat(8300, 'enemy', 'They are across the Tarn! Send the Thresher. All of it, now!');
  brief(8550, 'varga', "Bridge is in, Kestrel. Well done. Marrick digs in at the crossroads beyond and holds it for the armor. Stay over him. Someone will come for that bridge.");
  chat(8950, 'tinker', "Jet noise, Lead. Something big coming in low from the north, and it's hovering.");
  S.push({ d: TW.BOSS - 6, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const TRIPWIRE_OBJECTIVES = [
  { id: 'column', label: "Keep Marrick's column rolling", bonus: 350, protect: true, maxLoss: 3, hud: 'COLUMN' },
  { id: 'road', label: 'Clear the road ahead of the column', bonus: 200, total: 3, frac: 1 },
  { id: 'mortars', label: 'Knock out the mortar pits', bonus: 150, frac: 0.7 },
  { id: 'bridge', label: 'Get the bridge across the Kessel', bonus: 250, total: 1 },
  { id: 'boss', label: 'Shoot down the Thresher', bonus: 1000, hidden: true, total: 1 },
];

const TRIPWIRE_ZONES = [
  [0, 'The Tarn road'], [TW.FRONT - 350, 'The old front'], [TW.FRONT + 300, 'Tarn heath'], [TW.VIL0 - 100, 'Tarnholt'],
  [TW.OB3 - 200, 'The Tarn line'], [TW.RIVER - 500, 'The Kessel river'], [TW.RIVER + 300, 'The far bank'],
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function tripwireInit(G) {
  G.demoWarn = [];
  columnInit(G);
  wingInit(G);
}
function tripwireUpdate(G, dt) {
  columnUpdate(G, dt);
  bridgeUpdate(G, dt);
}
// Game.debugJump: put the column where the camera has gone
function tripwireJumped(G, d) {
  const c = G.col;
  c.d = d + TW.LEAD_Y; c.v = TW.COL_V; c.halt = null;
  for (const f of c.units) if (!f.lost) { f.dead = false; f.passed = false; }
  for (const g of G.obst) {
    if (g.d - 64 > c.d - 1) continue;   // only what's behind the head of the column
    g.cleared = g.forced = true; g.revealed = true;
    for (const o of g.units) { o.dead = true; o.gone = true; }
  }
  if (c.d > TW.STOP + 2) { G.bridge = { p: 1, t: 0, done: true, on: false }; }
  else if (c.d > TW.STOP - 2) c.d = TW.STOP - 2;
}
function tripwireStartBoss(G) {
  G.showBanner('WARNING', 'Gunship inbound on the column', 3, PC.redHi);
  spawnThresher(G);
  G.later(1.4, () => G.say('control', "That's a Thresher gunship! Its pods carry rockets for the column. Take them off and it can only shoot at you.", 'brief'));
}
