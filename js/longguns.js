'use strict';
// ---------------------------------------------------------------------------
// Operation Long Guns (Act II, mission 8): silence the guns shelling Holm.
// Lantern's film found the Ostara, a railway gun in the tunnel at Kessel
// Deep, and a battery of smaller railway guns on the Ashfield spur. This
// morning they shell Holm's trenches ahead of an assault.
//   The hold. The scroll stops over Holm's line, low on the screen. Across
//     no-man's-land the barrage arrives: self-propelled guns drive down to
//     the firing line, Howler rocket trucks ripple marked rockets, and Kessel
//     guns roll in along the lateral railway. Every one marks the trench it's
//     ranging; kill it before the marker closes. Bombers and Lancers join in.
//   The push. North over the Directorate trench belt, the artillery park and
//     the sidings where the long guns are parked.
//   The Ostara. The scroll stops with the tunnel mouth near the top of the
//     screen. The gun rolls out on its rails, tracks you with its barrel and
//     fires a hypersonic shell down a marked lane: a direct hit kills, and
//     the shockwave hammers anything in the wide cone around it. At 2/3 and
//     1/3 strength she backs into the tunnel and her fighters surge up to
//     cover her. Flak sponsons and a rocket rack ride on the carriage.
// ---------------------------------------------------------------------------

const LG = {
  LINE: 1700,               // Holm's front line
  EFRONT: 1990,             // their forward trench, across no-man's-land
  FIRE: 2070,               // where the barrage guns set up
  LAT: 2120,                // the lateral railway behind their front
  DLINE0: 3000, DLINE1: 4000,   // the Directorate's main trench belt
  PARK0: 4750, PARK1: 6700,     // the artillery park
  SPUR0: 7450, SPUR1: 9350,     // the railway-gun sidings
  DEEP: 10900,              // Kessel Deep: the ridge and the tunnel mouth
  GEN_END: 15000,
};
LG.HOLD = LG.LINE - 260;    // the scroll eases to a stop with Holm's line low on the screen
LG.BOSS = LG.DEEP - 730;    // ...and again with the tunnel mouth near the top
const LG_PORTAL = { HW: 60, H: 70, R: 40 };   // the tunnel mouth: half-width, height, arch radius

const LG_STOPS = [
  [-1e9, [86, 88, 60]],
  [LG.LINE - 300, [84, 82, 58]],
  [LG.LINE + 60, [80, 72, 54]],
  [LG.DLINE1 + 300, [82, 76, 56]],
  [LG.PARK0, [88, 86, 60]],
  [LG.SPUR0, [94, 88, 64]],
  [LG.DEEP - 600, [102, 92, 72]],
  [1e9, [98, 92, 74]],
];
const LG_TREES = [['#25311c', '#3b4a2a'], ['#2a3a20', '#46572f'], ['#303a22', '#44502f'], ['#2c3220', '#414a2d']];

// ---------------------------------------------------------------------------
function generateLongGuns(seed) {
  const R = makeRng(seed ^ 0x510e527f);
  const m = { seed, stops: LG_STOPS, paint: paintLongGuns };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;

  // our road up to the line; theirs from behind their front to the sidings
  const rear = d => 300 + 130 * Math.sin(d * 0.0013 + p1);
  const theirs = d => 210 + 100 * Math.sin(d * 0.0009 + p2) + 26 * Math.sin(d * 0.0027 + p0);
  m.roads = [{ x: rear, d0: -200, d1: LG.LINE - 110 }, { x: theirs, d0: LG.LAT + 30, d1: LG.SPUR1 + 200 }];
  m.roadX = d => (d < (LG.LINE + LG.LAT) / 2 ? rear(d) : theirs(d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = LG.SPUR1 + 200;
  m.onRoad = (x, d, r) => m.roads.some(q => d > q.d0 && d < q.d1 && Math.abs(x - q.x(d)) < 15 + r);
  m.onWater = () => false;

  // the spur: off the lateral line, through the park and the sidings, and
  // dead straight into the tunnel
  m.railX = d => lerp(410 + 60 * Math.sin(d * 0.0010 + p0), 300, smooth(LG.DEEP - 1000, LG.DEEP - 420, d));
  m.railRot = d => Math.atan2((m.railX(d + 3) - m.railX(d - 3)) / 6, 1);
  m.rail0 = LG.LAT; m.rail1 = LG.DEEP + 10;
  const fan = d => smooth(LG.SPUR0, LG.SPUR0 + 280, d) * (1 - smooth(LG.SPUR1 - 280, LG.SPUR1, d));
  m.trackX = (i, d) => m.railX(d) - i * 46 * fan(d);

  // the ridge at Kessel Deep, the tunnel mouth in its face
  m.ridgeS = x => LG.DEEP + (14 * Math.sin(x * 0.031 + p1) + 7 * Math.sin(x * 0.09 + p2)) * smooth(90, 180, Math.abs(x - 300)) + 4;
  m.ridgeN = x => LG.DEEP + 260 + 26 * Math.sin(x * 0.012 + p0) + 9 * Math.sin(x * 0.05 + p2);
  m.inRidge = (x, d, pad = 0) => d > m.ridgeS(x) - pad && d < m.ridgeN(x) + pad;

  // trench lines: Holm's, their forward trench, and three lines of their belt
  const zig = (d0, amp, step, ph) => {
    const pts = [];
    for (let x = -50, i = 0; x <= 650; x += step, i++) pts.push([x, d0 + (i % 2 ? amp : -amp) + 5 * Math.sin(x * 0.04 + ph)]);
    return pts;
  };
  m.trenches = [
    { pts: zig(LG.LINE, 14, 44, p0), ours: true },
    { pts: zig(LG.EFRONT, 12, 40, p1) },
    { pts: zig(LG.DLINE0 + 140, 16, 42, p2) },
    { pts: zig(LG.DLINE0 + 520, 14, 38, p0 + 1) },
    { pts: zig(LG.DLINE0 + 880, 16, 44, p1 + 2) },
  ];
  m.comms = [];
  for (const t of m.trenches.slice(2)) {
    const d0 = t.pts[0][1];
    for (let k = 0; k < 3; k++) {
      const x0 = R.range(60, 540), pts = [];
      for (let j = 0; j <= 6; j++) pts.push([x0 + (j % 2 ? 12 : -12), d0 + j * 34]);
      m.comms.push(pts);
    }
  }
  // wire in front of every line
  m.wire = m.trenches.map(t => t.pts.map(([x, d]) => [x, d + (t.ours ? 42 : -44)]));

  // shell holes: thick in no-man's-land, thinner through their belt
  m.craters = [];
  const crater = (x, d, r) => m.craters.push({ x, d, r, w: R.chance(0.3), o: R() * TAU });
  for (let i = 0; i < 70; i++) crater(R.range(-20, 620), R.range(LG.LINE + 30, LG.EFRONT - 30), R.range(7, 24));
  for (let i = 0; i < 60; i++) crater(R.range(-20, 620), R.range(LG.LAT + 40, LG.DLINE1), R.range(6, 20));
  for (let d = 0; d < LG.GEN_END; d += R.range(60, 140)) if (d < LG.LINE - 60 || d > LG.DLINE1) crater(R.range(-20, 620), d, R.range(5, 13));
  m.craters.sort((a, b) => a.d - b.d);

  const onTrack = (x, d, r) => {
    if (Math.abs(d - LG.LAT) < 12 + r) return true;
    if (d < m.rail0 - r || d > m.rail1 + r) return false;
    for (let i = 0; i < 3; i++) {
      if (i && (d < LG.SPUR0 - r || d > LG.SPUR1 + r)) continue;
      if (Math.abs(x - m.trackX(i, d)) < 14 + r) return true;
    }
    return false;
  };
  m.onTrack = onTrack;
  m.reserved = (x, d, r) => onTrack(x, d, r) || (d > LG.DEEP - 40 && d < LG.DEEP + 70 && Math.abs(x - 300) < 46 + r);

  // camouflage nets over the park
  m.nets = [];
  for (let d = LG.PARK0 + 100; d < LG.PARK1 - 100; d += R.range(260, 380)) {
    const x = R.chance(0.5) ? R.range(60, 200) : R.range(400, 540);
    if (!onTrack(x, d, 50) && !m.onRoad(x, d, 50)) m.nets.push({ x, d, w: R.range(50, 80), h: R.range(36, 56), o: R.range(-0.3, 0.3) });
  }

  // mesas in the hills before the ridge
  m.mesas = [];
  const mesaOk = (x, d, r) => {
    for (const dd of [-r, 0, r]) if (onTrack(x, d + dd, r + 30) || m.onRoad(x, d + dd, r + 30)) return false;
    if (d + r > LG.DEEP - 120 && d - r < LG.DEEP + 330) return false;
    return m.mesas.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 24) ** 2);
  };
  for (let d = LG.SPUR1 + 150; d < LG.GEN_END; d += R.range(170, 300)) {
    const r = d < LG.DEEP ? R.range(50, 90) : R.range(34, 60);
    for (let t = 0; t < 6; t++) {
      const x = R.range(-40, 640);
      if (mesaOk(x, d, r)) { m.mesas.push(makeBlob(R, x, d, r, 14, 0.8)); break; }
    }
  }

  // woods behind our line and round the park; shattered stumps out front
  const battle = d => d > LG.LINE - 100 && d < LG.DLINE1 + 120;
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r + 4) || m.inRidge(x, d, r + 6) ||
    m.mesas.some(o => dist2(o.x, o.d, x, d) < (o.r * 0.9 + r) ** 2) || m.nets.some(n => Math.abs(x - n.x) < n.w && Math.abs(d - n.d) < n.h);
  m.trees = []; m.rocks = [];
  for (let d = 0; d < LG.GEN_END; d += R.range(26, 60)) {
    if (!battle(d)) {
      const park = d > LG.PARK0 && d < LG.PARK1;
      const cx = park ? (R.chance(0.5) ? R.range(-30, 110) : R.range(490, 630)) : R.range(-30, W + 30), rad = R.range(18, 54);
      for (let i = 0, n = Math.round(rad * 0.22); i < n; i++) {
        const a = R() * TAU, rr = Math.sqrt(R()) * rad;
        const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3.5, 7);
        if (!blocked(x, dd, r) && !battle(dd)) m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
      }
    } else if (R.chance(0.7)) {
      const x = R.range(0, W);
      if (!blocked(x, d, 3)) m.rocks.push({ x, d, r: R.range(1.5, 3), stump: true });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.rocks.sort((a, b) => a.d - b.d);
  return m;
}

// ---------------------------------------------------------------------------
function paintLongGuns(g, c) {
  const { m, d0, d1, near, X0, X1 } = c;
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
  const poly = pts => { const p = new Path2D(); pts.forEach(([x, d], i) => (i ? p.lineTo(x, -d) : p.moveTo(x, -d))); return p; };
  const track = p => {
    if (!p) return;
    g.lineCap = 'butt';
    g.strokeStyle = '#5c574e'; g.lineWidth = 17; g.stroke(p);
    g.save(); g.setLineDash([2, 4]); g.strokeStyle = '#3b2d21'; g.lineWidth = 12; g.stroke(p); g.restore();
    for (const off of [-4, 4]) { g.save(); g.translate(off, 0); g.strokeStyle = '#88867b'; g.lineWidth = 2; g.stroke(p); g.restore(); }
  };

  // our rear: old fields gone to mud
  if (d0 < LG.LINE - 100) {
    const r = makeRng(hashSeed(m.seed, c.k, 17));
    for (let i = 0; i < 5; i++) {
      const x = r.range(X0, X1), d = r.range(d0, d1), w = r.range(70, 150), h = r.range(50, 110);
      if (d > LG.LINE - 140) continue;
      g.save(); g.translate(x, -d); g.rotate(r.range(-0.2, 0.2));
      g.fillStyle = r() < 0.5 ? 'rgba(99,110,64,0.28)' : 'rgba(125,95,63,0.24)'; g.fillRect(-w / 2, -h / 2, w, h);
      g.strokeStyle = 'rgba(37,49,28,0.5)'; g.lineWidth = 3; g.strokeRect(-w / 2, -h / 2, w, h);
      g.restore();
    }
  }
  // churned mud across no-man's-land and their belt
  for (const [a, b] of [[LG.LINE + 20, LG.EFRONT + 20], [LG.DLINE0 + 60, LG.DLINE1 - 60]]) {
    if (d1 < a || d0 > b) continue;
    const gr = g.createLinearGradient(0, -a, 0, -b);
    gr.addColorStop(0, 'rgba(42,32,24,0)'); gr.addColorStop(0.15, 'rgba(42,32,24,0.32)'); gr.addColorStop(0.85, 'rgba(42,32,24,0.32)'); gr.addColorStop(1, 'rgba(42,32,24,0)');
    g.fillStyle = gr; g.fillRect(X0, -b, X1 - X0, b - a);
  }

  // shell holes
  const i0 = lowerBound(m.craters, d0 - 30);
  for (let i = i0; i < m.craters.length && m.craters[i].d < d1 + 30; i++) {
    const cr = m.craters[i], x = cr.x, y = -cr.d, r = cr.r;
    g.fillStyle = 'rgba(125,95,63,0.5)'; g.beginPath(); g.ellipse(x - 1, y - 1, r * 1.3, r * 1.12, cr.o, 0, TAU); g.fill();
    g.fillStyle = '#2a2018'; g.beginPath(); g.ellipse(x, y, r, r * 0.88, cr.o, 0, TAU); g.fill();
    g.fillStyle = cr.w ? '#34413f' : '#3b2d21'; g.beginPath(); g.ellipse(x + r * 0.15, y + r * 0.12, r * 0.6, r * 0.5, cr.o, 0, TAU); g.fill();
    if (cr.w) { g.fillStyle = 'rgba(143,184,201,0.3)'; g.fillRect(x - r * 0.3, y - r * 0.05, r * 0.45, 1.5); }
  }

  // roads
  for (const q of m.roads) {
    const rp = vline(q.x, q.d0, q.d1, 16);
    if (!rp) continue;
    g.lineCap = 'butt';
    g.strokeStyle = '#5a4e3a'; g.lineWidth = 26; g.stroke(rp);
    g.strokeStyle = '#3e3a30'; g.lineWidth = 20; g.stroke(rp);
    g.save(); g.setLineDash([6, 10]); g.strokeStyle = 'rgba(42,32,24,0.7)'; g.lineWidth = 4; g.stroke(rp); g.restore();
  }

  // camouflage nets in the park
  for (const n of m.nets) {
    if (!near(n.d, n.h + 10)) continue;
    g.save(); g.translate(n.x, -n.d); g.rotate(n.o);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-n.w + 5, -n.h + 6, n.w * 2, n.h * 2);
    g.fillStyle = '#4c5a32'; g.beginPath(); g.roundRect(-n.w, -n.h, n.w * 2, n.h * 2, 10); g.fill();
    g.strokeStyle = 'rgba(37,49,28,0.6)'; g.lineWidth = 1;
    for (let k = -n.w; k < n.w; k += 7) { g.beginPath(); g.moveTo(k, -n.h); g.lineTo(k + n.h, n.h); g.stroke(); }
    const r = makeRng(hashSeed(n.d | 0, 5));
    for (let k = 0; k < 14; k++) { g.fillStyle = r() < 0.5 ? 'rgba(102,76,52,0.6)' : 'rgba(52,65,38,0.8)'; g.beginPath(); g.ellipse(r.range(-n.w, n.w), r.range(-n.h, n.h), r.range(5, 11), r.range(3, 7), r() * 3, 0, TAU); g.fill(); }
    g.restore();
  }

  // the railways: the lateral line, the spur and its sidings
  if (near(LG.LAT, 20)) { const p = new Path2D(); p.moveTo(X0, -LG.LAT); p.lineTo(X1, -LG.LAT); track(p); }
  track(vline(d => m.trackX(0, d), m.rail0, m.rail1, 8));
  for (let i = 1; i < 3; i++) track(vline(d => m.trackX(i, d), LG.SPUR0, LG.SPUR1, 8));

  // trenches: a dark cut with duckboards, the parapet on the side facing the enemy
  g.lineCap = 'round';
  for (const cpts of m.comms) {
    if (!cpts.some(([, d]) => near(d, 30))) continue;
    const p = poly(cpts);
    g.strokeStyle = '#1b1712'; g.lineWidth = 8; g.stroke(p);
    g.strokeStyle = '#3b2d21'; g.lineWidth = 3; g.stroke(p);
  }
  for (const t of m.trenches) {
    if (!t.pts.some(([, d]) => near(d, 40))) continue;
    const p = poly(t.pts);
    g.lineCap = 'butt';
    g.save(); g.translate(0, t.ours ? -6 : 6); g.strokeStyle = t.ours ? '#8c935a' : '#7d5f3f'; g.lineWidth = 6; g.stroke(p); g.restore();
    g.strokeStyle = '#1b1712'; g.lineWidth = 11; g.stroke(p);
    g.strokeStyle = '#3b2d21'; g.lineWidth = 5; g.stroke(p);
    g.save(); g.setLineDash([2, 3]); g.strokeStyle = 'rgba(160,140,100,0.45)'; g.lineWidth = 2; g.stroke(p); g.restore();
  }
  // wire belts
  g.strokeStyle = 'rgba(160,156,141,0.55)'; g.lineWidth = 0.8;
  for (const w of m.wire) {
    if (!w.some(([, d]) => near(d, 20))) continue;
    for (let i = 0; i < w.length - 1; i++) {
      const [ax, ad] = w[i], [bx, bd] = w[i + 1];
      for (let u = 0; u < 1; u += 0.2) {
        const x = lerp(ax, bx, u), y = -lerp(ad, bd, u);
        g.beginPath(); g.moveTo(x - 3, y - 3); g.lineTo(x + 3, y + 3); g.moveTo(x + 3, y - 3); g.lineTo(x - 3, y + 3); g.stroke();
      }
    }
  }

  // mesas
  for (const ms of m.mesas) {
    if (!near(ms.d, ms.r * 1.3)) continue;
    g.save(); g.translate(7, 9); blobPath(g, ms, 1.04); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
    blobPath(g, ms, 1.04); g.fillStyle = '#4f3b2a'; g.fill();
    blobPath(g, ms, 0.9); g.fillStyle = '#7d5f3f'; g.fill();
    blobPath(g, ms, 0.8); g.fillStyle = '#977650'; g.fill();
  }

  // the ridge at Kessel Deep, with the tunnel mouth in its face
  if (d1 > LG.DEEP - 40 && d0 < LG.DEEP + 320) {
    const step = 8;
    const rg = new Path2D();
    rg.moveTo(X0, -m.ridgeS(X0));
    for (let x = X0; x <= X1 + step; x += step) rg.lineTo(x, -m.ridgeS(x));
    for (let x = X1 + step; x >= X0 - step; x -= step) rg.lineTo(x, -m.ridgeN(x));
    rg.closePath();
    g.save(); g.translate(6, 10); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(rg); g.restore();
    g.fillStyle = '#4f3b2a'; g.fill(rg);
    g.save(); g.clip(rg);
    const face = new Path2D();
    face.moveTo(X0, -m.ridgeS(X0));
    for (let x = X0; x <= X1 + step; x += step) face.lineTo(x, -m.ridgeS(x));
    for (let x = X1 + step; x >= X0 - step; x -= step) face.lineTo(x, -(m.ridgeS(x) + 34 + 6 * Math.sin(x * 0.07)));
    face.closePath();
    g.fillStyle = '#2a2018'; g.fill(face);
    g.strokeStyle = 'rgba(102,76,52,0.6)'; g.lineWidth = 1.5;
    for (let x = X0; x < X1; x += 7) { const s = m.ridgeS(x); g.beginPath(); g.moveTo(x, -s); g.lineTo(x + 2, -s - 30); g.stroke(); }
    const r = makeRng(hashSeed(m.seed, c.k, 41));
    for (let i = 0; i < 30; i++) {
      const x = r.range(X0, X1), d = m.ridgeS(x) + r.range(60, 230), rad = r.range(16, 44);
      g.fillStyle = r() < 0.5 ? 'rgba(125,95,63,0.6)' : 'rgba(42,32,24,0.4)';
      g.beginPath(); g.ellipse(x, -d, rad, rad * 0.55, r.range(-0.5, 0.5), 0, TAU); g.fill();
    }
    g.restore();
    // the portal: a great stone arch, wide enough for the Ostara and her sponsons
    const x = 300, y = -m.ridgeS(300), hw = LG_PORTAL.HW, ph = LG_PORTAL.H;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.roundRect(x - hw - 10, y - ph - 6, (hw + 18) * 2, ph + 14, [hw, hw, 2, 2]); g.fill();
    g.fillStyle = '#5c5d55'; g.beginPath(); g.roundRect(x - hw - 14, y - ph - 10, (hw + 14) * 2, ph + 12, [hw + 10, hw + 10, 2, 2]); g.fill();
    g.strokeStyle = 'rgba(14,15,13,0.45)'; g.lineWidth = 1;
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x - hw - 14, y - k * 17); g.lineTo(x - hw, y - k * 17); g.moveTo(x + hw, y - k * 17); g.lineTo(x + hw + 14, y - k * 17); g.stroke(); }
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.roundRect(x - hw, y - ph, hw * 2, ph + 2, [LG_PORTAL.R, LG_PORTAL.R, 0, 0]); g.fill();
    g.fillStyle = '#88867b'; for (let k = -hw - 8; k <= hw + 4; k += 9) g.fillRect(x + k, y - ph - 9, 5, 3);
    g.fillStyle = '#c79a2e'; for (let k = -hw; k < hw; k += 8) g.fillRect(x + k, y - 2, 4, 3);
  }

  // stumps, then trees
  const j0 = lowerBound(m.rocks, d0 - 10);
  for (let i = j0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 1, rk.r * 2, rk.r * 2);
    g.fillStyle = '#2a2018'; g.fillRect(x - rk.r, y - rk.r, rk.r * 2, rk.r * 2);
    g.fillStyle = '#664c34'; g.fillRect(x - rk.r + 0.5, y - rk.r + 0.5, rk.r, rk.r);
  }
  paintTrees(g, m.trees, d0, d1, LG_TREES);
  return null;
}

// ---------------------------------------------------------------------------
// Art: the Hammer self-propelled gun, the Howler rocket truck, the Kessel
// railway gun, the ammunition dump, and the Ostara herself
// ---------------------------------------------------------------------------
function drawSpgHull(g) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 8 : -16, -20, 8, 40, 2); fillStroke(g, '#1e201c', '#0b0c0a', 0.7);
    for (let y = -18; y < 20; y += 4) { g.beginPath(); g.moveTo(s * 8.6, y); g.lineTo(s * 15.4, y); g.strokeStyle = '#383a35'; g.lineWidth = 1.6; g.stroke(); }
  });
  polyS(g, [[-9, -18], [9, -18], [10, -12], [10, 19], [-10, 19], [-10, -12]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#3d4329', '#6a7445', '#3d4329']), '#0e0f0d', 0.9);
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 4; i++) g.fillRect(-7, 9 + i * 2.2, 14, 1);
  g.fillStyle = EN_RED; g.fillRect(-10, 3, 20, 2.4);
}
function drawSpgGun(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-2, -34, 4, 26);
  g.fillStyle = '#0e0f0d'; g.fillRect(-3, -37, 6, 4);
  polyS(g, [[-9, -10], [9, -10], [10, 8], [-10, 8]]); fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#4c5433', '#76804c', '#4c5433']), '#14150f', 0.8);
  g.fillStyle = '#33372c'; g.fillRect(-6, -4, 5, 5);
  g.fillStyle = EN_RED; g.fillRect(-10, 4, 20, 2);
}
function drawHowlerTruck(g) {
  g.beginPath(); g.roundRect(-8, -24, 16, 12, 3); fillStroke(g, '#4c5433', '#0e0f0d', 0.7);
  g.fillStyle = '#2c444c'; g.fillRect(-6, -22, 12, 3);
  g.fillStyle = '#1b1d1a'; for (const y of [-20, -6, 6, 17]) { g.fillRect(-12, y, 3, 6); g.fillRect(9, y, 3, 6); }
  g.beginPath(); g.roundRect(-10, -11, 20, 36, 2); fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#3d4329', '#5c6640', '#3d4329']), '#0e0f0d', 0.7);
  g.fillStyle = EN_RED; g.fillRect(-10, -11, 20, 2);
}
function drawHowlerRack(g) {
  g.beginPath(); g.roundRect(-10, -17, 20, 28, 2); fillStroke(g, '#33372c', '#0e0f0d', 0.7);
  for (let i = 0; i < 6; i++) {
    const x = -7.5 + i * 3;
    g.fillStyle = '#4a4c46'; g.fillRect(x - 1.2, -15, 2.4, 22);
    g.fillStyle = '#c75b26'; g.fillRect(x - 1.2, -16, 2.4, 2.5);
  }
  g.fillStyle = '#5c5d55'; g.fillRect(-2, 9, 4, 6);
}
function drawKgunTrain(g) {
  // the engine up front
  g.beginPath(); g.roundRect(-11, -76, 22, 60, 5); fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#1b1d1a', '#4a4c46', '#1b1d1a']), '#0b0c0a', 0.9);
  g.fillStyle = '#292b27'; g.fillRect(-8, -70, 16, 14);
  g.fillStyle = '#0e0f0d'; g.beginPath(); g.arc(0, -63, 3, 0, TAU); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-11, -32, 22, 2.5);
  g.fillStyle = '#383a35'; g.fillRect(-2, -16, 4, 8);
  // the gun car: a long well car with jacks and a turntable mount
  g.beginPath(); g.roundRect(-14, -8, 28, 84, 3); fillStroke(g, linGrad(g, -14, 0, 14, 0, ['#2a2d22', '#545c3a', '#2a2d22']), '#0b0c0a', 0.9);
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s > 0 ? 14 : -18, 20, 4, 30); });
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < 72; y += 12) g.fillRect(-13, y, 26, 1);
  g.fillStyle = '#383a35'; g.beginPath(); g.arc(0, 34, 12, 0, TAU); g.fill();
  g.strokeStyle = '#717068'; g.lineWidth = 1; g.beginPath(); g.arc(0, 34, 12, 0, TAU); g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-14, 66, 28, 2.5);
}
function drawKgunBarrel(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-2.6, -54, 5.2, 50);
  g.fillStyle = '#0e0f0d'; g.fillRect(-3.6, -58, 7.2, 5);
  g.fillStyle = '#292b27'; for (const y of [-20, -36]) g.fillRect(-3, y, 6, 2);
  polyS(g, [[-8, -8], [8, -8], [9, 12], [-9, 12]]); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#383a35', '#6c6e64', '#383a35']), '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-9, 6, 18, 2);
}
function drawAmmoDump(g) {
  drawSandbags(g, 14, 12);
  for (const [x, y] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) {
    g.beginPath(); g.roundRect(x - 4.5, y - 4.5, 9, 9, 1.5); fillStroke(g, '#664c34', '#2a2018', 0.6);
    g.fillStyle = '#c79a2e'; g.fillRect(x - 3, y - 1, 6, 2);
  }
  g.fillStyle = 'rgba(76,90,50,0.85)'; g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, -10); g.lineTo(10, -1); g.lineTo(-10, 2); g.closePath(); g.fill();
}
// the Ostara's carriage, barrel end (south) down the sprite
function drawOstara(g) {
  for (const y0 of [-92, -64, 64, 92]) both(s => {
    g.beginPath(); g.roundRect(s * 20 - 8, y0 - 12, 16, 24, 3); fillStroke(g, '#1b1d1a', '#0b0c0a', 0.8);
    g.fillStyle = '#383a35'; g.fillRect(s * 20 - 6, y0 - 10, 12, 2); g.fillRect(s * 20 - 6, y0 + 8, 12, 2);
  });
  polyS(g, [[-30, -102], [30, -102], [34, -72], [34, 72], [30, 102], [-30, 102], [-34, 72], [-34, -72]]);
  fillStroke(g, linGrad(g, -34, 0, 34, 0, ['#232519', '#4c5433', '#5c6640', '#3d4329', '#1b1d1a']), '#0b0c0a', 1.2);
  // camouflage
  g.fillStyle = 'rgba(102,76,52,0.55)';
  for (const [x, y, rx, ry] of [[-18, -70, 10, 16], [14, -30, 12, 9], [-14, 40, 9, 14], [18, 80, 10, 12], [0, -96, 14, 5]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.4, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
  for (let y = -96; y < 100; y += 12) { g.beginPath(); g.moveTo(-32, y); g.lineTo(32, y); g.stroke(); }
  // walkways and rails along each side
  g.fillStyle = '#717068'; g.fillRect(-33, -70, 1.5, 140); g.fillRect(31.5, -70, 1.5, 140);
  // the rocket platform at the back, and the sponsons either side of the cradle
  g.beginPath(); g.roundRect(-16, -82, 32, 30, 3); fillStroke(g, '#33372c', '#0b0c0a', 0.9);
  both(s => { g.beginPath(); g.arc(s * 38, 6, 13, 0, TAU); fillStroke(g, '#33372c', '#0b0c0a', 0.9); });
  // the cradle round the breech
  g.beginPath(); g.roundRect(-21, 2, 42, 52, 6); fillStroke(g, linGrad(g, -21, 0, 21, 0, ['#292b27', '#5c5d55', '#383a35']), '#0b0c0a', 1);
  g.fillStyle = '#1b1d1a'; g.fillRect(-16, 10, 32, 32);
  g.fillStyle = EN_RED; g.fillRect(-34, -44, 68, 4);
  g.fillStyle = '#d3cbb4'; g.fillRect(-26, -43, 6, 2); g.fillRect(20, -43, 6, 2);
}
function drawOstaraBarrel(g) {
  g.beginPath(); g.roundRect(-11, -6, 22, 26, 3); fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#292b27', '#717068', '#383a35']), '#0b0c0a', 1);
  polyS(g, [[-7, -6], [7, -6], [5, -128], [-5, -128]]);
  fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#1b1d1a', '#5c5d55', '#88867b', '#383a35', '#0e0f0d']), '#0b0c0a', 1);
  g.fillStyle = '#292b27'; for (const y of [-20, -48, -80]) g.fillRect(-7, y, 14, 3);
  g.beginPath(); g.roundRect(-8, -142, 16, 16, 2); fillStroke(g, '#383a35', '#0b0c0a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-3, -142, 6, 4);
}

function buildLongGunsSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.spg = P(32, 44, drawSpgHull);
  SPR.spgGun = P(22, 78, drawSpgGun);
  SPR.howler = P(26, 52, drawHowlerTruck);
  SPR.howlerRack = P(22, 40, drawHowlerRack);
  SPR.kgunTrain = P(38, 156, drawKgunTrain);
  SPR.kgunBarrel = P(20, 124, drawKgunBarrel);
  SPR.ammoDump = P(34, 34, drawAmmoDump);
  SPR.ostara = P(104, 212, drawOstara);
  SPR.ostaraBarrel = P(24, 300, drawOstaraBarrel, { steps: 256 });   // fine steps: she tracks you smoothly
  SPR.bigShell = ballSprite('#e08236', '#fff6d6', 11);
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  spg: { spr: 'spg', turret: 'spgGun', hp: 45, r: 16, score: 600, credits: 80, size: 26, sh: 3, wreck: 20, ml: 30, update: updateSpg },
  howler: { spr: 'howler', turret: 'howlerRack', hp: 50, r: 15, score: 900, credits: 160, size: 26, sh: 3, wreck: 20, update: updateHowler },
  kgun: { spr: 'kgunTrain', turret: 'kgunBarrel', hp: 150, rect: [72, 14], score: 2000, credits: 400, size: 44, sh: 3, update: updateKgun },
  kgunp: { spr: 'kgunTrain', turret: 'kgunBarrel', hp: 150, rect: [14, 72], score: 1500, credits: 300, size: 44, sh: 3, wreck: 60, update: updateParkedGun },
  ammo: { spr: 'ammoDump', hp: 14, r: 15, score: 200, credits: 30, size: 30, sh: 2, chain: 70, chainDmg: 20 },
});

// drive along a list of ground points; true on arrival
function driveAlong(o, dt) {
  const [tx, td] = o.route[o.ri];
  const dx = tx - o.x, dd = td - o.d, L = Math.hypot(dx, dd), step = o.speed * dt;
  if (L <= step) { o.x = tx; o.d = td; if (++o.ri >= o.route.length) return true; }
  else { o.x += dx / L * step; o.d += dd / L * step; o.rot = turnToward(o.rot, headingOf(dx, -dd), 4 * dt); }
  o.sx = o.x; o.sy = groundY(o.d);
  if (chance(dt * 7)) FX.add({ kind: 'smoke', x: o.sx - dirX(o.rot) * 18, y: o.sy - dirY(o.rot) * 18, size: 3, grow: 10, life: 0.8, alpha: 0.3, ground: true, layer: 'ground' });
  return false;
}

// Barrage units call strikes on Holm's line; the rest shoot at you.
function barrageTarget(o) {
  return pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 300, maxY: H - 40, near: true });
}

function updateSpg(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.route) { if (driveAlong(o, dt)) { o.route = null; o.deployT = 1.3; } o.trot = o.rot; return false; }
  if (o.deployT > 0) { o.deployT -= dt; return false; }
  if (o.barrage) {
    if (o.strike && !o.strike.done) {
      const [x, y] = friendXY(o.strike.target);
      o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.4 * dt);
      return false;
    }
    o.strike = null;
    if (o.sy < 40 || o.sy > H - 160 || G.state !== 'play') return false;
    o.cd -= dt;
    if (o.cd <= 0) {
      const t = barrageTarget(o);
      if (t) { o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL }); o.cd = rand(6.5, 8); } else o.cd = 1;
    }
    return false;
  }
  // a dug-in gun in the park: two heavy shells at you
  const aim = headingOf(p.x - o.sx, p.y - o.sy);
  o.trot = turnToward(o.trot, aim, 1.0 * dt);
  if (!p.alive || G.state !== 'play' || o.sy < 30 || o.sy > H - 160 || o.sy > p.y - 60) return false;
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.26; o.muzzle = 0.1;
      eShot(o.sx + dirX(o.trot) * 30, o.sy + dirY(o.trot) * 30, o.trot, 180, SPR.bRed, 9, 6.5);
      Sfx.cannon();
    }
  } else if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.25) { o.burst = 2; o.burstT = 0; o.fireT = rand(3.6, 4.6) / G.diff; }
  return false;
}

function updateHowler(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx + dirX(o.rot) * -6; o.ty = o.sy + dirY(o.rot) * -6;
  if (o.route) { if (driveAlong(o, dt)) { o.route = null; o.deployT = 1.5; } o.trot = o.rot; return false; }
  if (o.deployT > 0) { o.deployT -= dt; return false; }
  if (o.sy < 40 || o.sy > H - 160 || G.state !== 'play' || !p.alive) return false;
  o.cd = (o.cd === undefined ? 1 : o.cd) - dt;
  if (o.barrage) {
    // a ripple of four marked rockets: a pair for each of two positions
    const t = o.aimAt && friendAlive(o.aimAt) ? o.aimAt : null;
    if (t) { const [x, y] = friendXY(t); o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.6 * dt); }
    if (o.cd <= 0) {
      const t1 = barrageTarget(o);
      if (!t1) { o.cd = 1; return false; }
      for (const s of [-1, 1]) strikeMissile(o.tx + s * 5, o.ty, o.trot + s * 0.25, t1, STRIKE_HALF);
      const t2 = barrageTarget(o) || t1;
      G.later(0.35, () => { if (!o.dead && friendAlive(t2)) for (const s of [-1, 1]) strikeMissile(o.tx + s * 5, o.ty, o.trot + s * 0.25, t2, STRIKE_HALF); });
      o.aimAt = t1; o.cd = rand(11, 13); o.muzzle = 0.2;
    }
    return false;
  }
  // in the park: a pair of seekers at you
  const aim = headingOf(p.x - o.sx, p.y - o.sy);
  o.trot = turnToward(o.trot, aim, 1.4 * dt);
  if (o.cd <= 0 && o.sy < p.y - 80 && o.sy < H * 0.62) {
    o.cd = rand(6, 7.5) / G.diff; o.muzzle = 0.15;
    for (const s of [-1, 1]) launchMissile(o.tx + s * 5, o.ty, o.trot + s * 0.3);
  }
  return false;
}

// A Kessel gun rolls in along the lateral line, brakes, fires two heavy
// shells on Holm's trenches (a long marker each) and rolls away.
function updateKgun(o, dt) {
  const G = Game;
  o.tx = o.sx - dirX(o.rot) * 34; o.ty = o.sy - dirY(o.rot) * 34;
  if (o.vstate === 'roll' || o.vstate === 'leave') {
    o.x += o.dir * 80 * dt; o.sx = o.x;
    if (o.vstate === 'roll' && (o.dir > 0 ? o.x >= o.stopX : o.x <= o.stopX)) { o.vstate = 'brake'; o.st = 0.8; }
    if (o.vstate === 'leave' && (o.x < -170 || o.x > W + 170)) { o.dead = true; o.gone = true; }
    if (chance(dt * 9)) smokePuff(o.sx + dirX(o.rot) * 64, o.sy + dirY(o.rot) * 64, rand(4, 7), { alpha: 0.4 });
  } else if (o.vstate === 'brake') {
    o.st -= dt;
    if (o.st <= 0) { o.vstate = 'fire'; o.cd = 0.4; }
  } else if (o.vstate === 'fire') {
    if (o.strike && !o.strike.done) {
      const [x, y] = friendXY(o.strike.target);
      o.trot = turnToward(o.trot, headingOf(x - o.tx, y - o.ty), 0.9 * dt);
    } else {
      o.strike = null;
      o.trot = turnToward(o.trot, Math.PI, 0.6 * dt);
      if (o.shots >= 2) { o.cd -= dt; if (o.cd <= -1.2) o.vstate = 'leave'; }
      else if (G.state === 'play') {
        o.cd -= dt;
        if (o.cd <= 0) {
          const t = pickStrikeTarget(o.tx, o.ty, { kinds: ['ground'], minY: 300, maxY: H - 40 });
          if (t) {
            o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL, dur: o.shots ? 4.4 : 5.2 });
            o.shots++; o.cd = 1.2;
            if (!G.flags.kgunTalk) { G.flags.kgunTalk = true; G.say('enemy', 'Kessel gun one in position on the lateral. Fire for effect!', 'chatter'); }
          } else o.cd = 1;
        }
      }
    }
  }
  return false;
}
function updateParkedGun(o, dt) { o.tx = o.sx - dirX(o.rot) * 34; o.ty = o.sy - dirY(o.rot) * 34; return false; }

// ---------------------------------------------------------------------------
// The hold over Holm's line. Timed from when the scroll stops.
// ---------------------------------------------------------------------------
// [time, kind, x, fight]: fight = a gun that shoots at you instead of the trenches
const HOLD_SEQ = [
  [7, 'spg', 150], [7.6, 'spg', 450],
  [13, 'howler', 300], [14, 'spg', 540, true],
  [20, 'kgun', -1], [21, 'spg', 90],
  [27, 'spg', 230], [27.5, 'spg', 470], [28, 'howler', 560, true],
  [35, 'howler', 180], [35.4, 'howler', 420],
  [42, 'kgun', 1], [43, 'spg', 320],
  [49, 'spg', 120], [49.5, 'spg', 540], [50, 'howler', 330, true],
  [57, 'howler', 240], [57.4, 'spg', 470],
  [63, 'kgun', -1], [64, 'howler', 500], [64.6, 'spg', 140],
];
const HOLD_BARRAGE = HOLD_SEQ.filter(u => !u[3]).length;
const HOLD_AIR = [
  [10, { type: 'vulture', xs: [300] }],
  [17, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 6 }],
  [23, { type: 'cross', left: true, n: 6 }],
  [30, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] }],
  [33, { type: 'lancer', xs: [300] }],
  [39, { type: 'hover', xs: [150, 450], drop: 'repair' }],
  [45, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 6 }],
  [48, { type: 'vulture', xs: [160, 440] }],
  [55, { type: 'uturn', left: false, n: 6 }],
  [60, { type: 'transport', x: 300, drop: 'ammoSpecial' }],
  [66, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [200, 400] }],
  [70, { type: 'lancer', xs: [150, 450] }],
];

function startHold(G) {
  if (G.flags.holdOver || G.hold) return;
  G.hold = { t: 0, units: [] };
  G.targetScroll = 0;
  G.showBanner('HOLD THE LINE', "Kill the guns ranging on Holm's trenches", 3.2, PC.amber);
  G.say('holm', "Kestrel, Holm. They're ranging on us now. Here it comes! Every gun you kill is a dugout still standing tonight.", 'brief');
  for (const [t, kind, x, fight] of HOLD_SEQ) G.later(t, () => holdUnit(G, kind, x, fight));
  for (const [t, w] of HOLD_AIR) G.later(t, () => { if (G.hold && G.state === 'play') runWave(w); });
  G.later(13, () => { if (G.hold) G.say('tinker', "Marker on a trench! Kill the gun that's ranging it before it closes, Lead!", 'chatter'); });
  G.later(39, () => { if (G.hold) G.say('enemy', 'Rocket battery, ripple fire on the trench line. All tubes!', 'chatter'); });
}

function holdUnit(G, kind, x, fight) {
  if (!G.hold || G.state !== 'play') return;
  let o;
  if (kind === 'kgun') {
    o = makeGround('kgun', x < 0 ? -130 : W + 130, LG.LAT, {
      tag: 'barrage', barrage: true, active: true, dir: x < 0 ? 1 : -1, stopX: rand(200, 400),
      rot: x < 0 ? Math.PI / 2 : -Math.PI / 2, trot: Math.PI, vstate: 'roll', shots: 0, st: 0,
    });
  } else {
    const x0 = clamp(x + rand(-25, 25), 50, W - 50);
    o = makeGround(kind, x0, LG.LINE + 700, {
      tag: fight ? 'hold' : 'barrage', barrage: !fight, active: true, route: [[x0, LG.FIRE + rand(-10, 25)]], ri: 0, speed: 46,
      rot: Math.PI, trot: Math.PI, cd: rand(0.6, 1.4),
    });
  }
  G.ground.push(o); G.hold.units.push(o);
}

function holdUpdate(G, dt) {
  const h = G.hold;
  h.t += dt;
  const last = HOLD_SEQ[HOLD_SEQ.length - 1][0];
  const busy = h.units.some(o => !o.dead && !o.gone && o.vstate !== 'leave');
  if ((h.t > last + 8 && !busy) || h.t > last + 30) endHold(G);
}

function endHold(G) {
  if (!G.hold) return;
  G.hold = null; G.flags.holdOver = true;
  UI.updateObjectives(G);
  if (G.state !== 'play') return;
  G.targetScroll = SCROLL_SPEED;
  const ob = G.objectives.find(o => o.id === 'friends');
  G.say('holm', ob && ob.count >= ob.need
    ? "That's the barrage lifting! I've men alive this morning because of you two. Now go and find the guns that did this."
    : "It's lifting. We've taken a pounding, Kestrel, but the line held. Go and find the guns that did this.", 'brief');
}

// ---------------------------------------------------------------------------
// The Ostara. Rolls out of the tunnel and stays out, laying her barrel on you
// and firing a hypersonic shell down a marked lane. The shell itself kills
// outright; its shockwave fills a wide cone either side of the lane and tears
// up any aircraft caught in it, so the cone is what really pens you in. At
// two thirds and one third strength she backs into the tunnel to reload, and
// every fighter at Kessel Deep comes up to cover her while she's inside.
// ---------------------------------------------------------------------------
const OST = {
  HP: 1100, OUT: LG.DEEP - 140, IN: LG.DEEP + 190, PIVOT: 26, LEN: 140,
  LANE_HW: 22,          // the shell's own path, as marked
  KILL_R: 18,           // a direct hit from the shell is the end of you
  HALF: 0.54,           // the shockwave cone's half-angle
  SHOCK: 40,            // what the shockwave does to an aircraft caught in it (x difficulty)
  SPEED: 2600,          // the shell, px/s
  TRAVERSE: 0.62,       // how far the barrel swings either side of straight down
  LOCK: 0.8, FIRE: 2.2, // after the lane goes down: when it stops tracking, when it fires
  RETREAT: [0.67, 0.33],
};
OST.APEX = railApex(OST);
Object.assign(GROUND_TYPES, {
  ostara: { spr: null, hp: OST.HP, rect: [30, 84], score: 15000, credits: 2000, size: 90, sh: 0, update: updateOstara, onKill: ostaraDown },
  oflak: { spr: null, hp: 140, r: 14, score: 1500, credits: 200, size: 28, update: updateOstaraPart },
  orack: { spr: null, hp: 120, r: 14, score: 1200, credits: 160, size: 26, update: updateOstaraPart },
});
for (const k of ['ostara', 'oflak', 'orack']) BOSS_PARTS.add(k);

function spawnOstara(G) {
  const o = makeGround('ostara', 300, OST.IN, {
    tag: 'boss', active: true, deck: true, vstate: 'hidden', st: 4.5, laneT: 1.5, fanT: 2, recoil: 0, phase: 0, ph2: false,
    retreats: 0, retreat: false, hideT: 0, outs: 0, ang: Math.PI, lane: null,
  });
  const part = (kind, ox, od, fireT) => makeGround(kind, 300 + ox, OST.IN + od, { parent: o, offX: ox, offD: od, active: true, deck: true, fireT, trot: Math.PI });
  o.parts = [part('oflak', -38, -6, 2.5), part('oflak', 38, -6, 3.8), part('orack', 0, 66, 4.5)];
  G.ground.push(o, ...o.parts);
  G.ostara = o; G.ostaraShell = null;
}

const ostaraPivot = o => [o.sx, o.sy + OST.PIVOT - o.recoil];
function ostaraMuzzle(o) {
  const [px, py] = ostaraPivot(o);
  return [px + Math.sin(o.ang) * OST.LEN, py - Math.cos(o.ang) * OST.LEN];
}
// her strength as the bar shows it: carriage and guns together
function ostaraFrac(o) {
  const parts = [o, ...o.parts];
  return parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0) / parts.reduce((s, q) => s + q.def.hp, 0);
}
// hostile aircraft still about (the supply haulers don't count)
const ostaraAirLeft = G => G.air.filter(e => !e.dead && e.tag !== 'supply').length;

function updateOstara(o, dt) {
  const G = Game, p = G.player;
  o.sx = o.x; o.sy = groundY(o.d);
  G.hazards = [];
  if (o.vstate === 'wreck') {
    if (chance(dt * 14)) explosion(o.sx + rand(-30, 30), o.sy + rand(-80, 80), rand(18, 36), { ground: true });
    return false;
  }
  o.st -= dt; o.recoil = Math.max(0, o.recoil - dt * 24);
  if (o.vstate === 'hidden') {
    o.deck = true; o.hideT += dt;
    // after a retreat she waits for her air cover to do its work
    const ready = !o.retreat || (o.hideT > 14 && ostaraAirLeft(G) <= 1) || o.hideT > 32;
    if (o.st <= 0 && ready) {
      o.vstate = 'emerge'; o.st = 3.6; o.dur = 3.6; Sfx.alarm();
      if (o.retreat) ostaraBackOut(G, o);
      o.retreat = false;
    }
  } else if (o.vstate === 'emerge') {
    const u = 1 - clamp(o.st / o.dur, 0, 1);
    o.d = lerp(OST.IN, OST.OUT, easeInOut(u));
    o.deck = u < 0.75;
    if (chance(dt * 14)) smokePuff(300 + rand(-50, 50), groundY(G.map.ridgeS(300)) + rand(-6, 6), rand(8, 14), { alpha: 0.5 });
    if (o.st <= 0) {
      o.vstate = 'fight'; o.deck = false; o.laneT = 1.3; o.outs++;
      bossEngage();
      if (o.outs === 1) G.say('enemy', 'Ostara to Kessel Deep: rolling out. Main gun loaded, crews to the flak!', 'chatter');
    }
  } else if (o.vstate === 'fight') {
    o.deck = false;
    if (p.alive && G.state === 'play') ostaraFire(o, dt);
    const next = OST.RETREAT[o.retreats];
    if (next !== undefined && ostaraFrac(o) < next) ostaraRetreat(G, o);
  } else if (o.vstate === 'withdraw') {
    o.deck = true;
    const u = 1 - clamp(o.st / o.dur, 0, 1);
    o.d = lerp(OST.OUT, OST.IN, easeInOut(u));
    if (o.st <= 0) { o.vstate = 'hidden'; o.st = 4; o.hideT = 0; }
  }
  if (o.phase >= 1 && chance(dt * (o.phase >= 2 ? 10 : 3))) smokePuff(o.sx + rand(-20, 20), o.sy + rand(-60, 40), rand(6, 11), { alpha: 0.5 });
  // the bot keeps out of a marked lane and its blast cone
  if (o.lane && o.lane.t > 0.6) railHazards(G, OST, ...ostaraMuzzle(o), o.ang);
  return false;
}

// at two thirds and one third: back into the tunnel, and up come the fighters
function ostaraRetreat(G, o) {
  o.retreats++; o.phase = o.retreats; o.ph2 = true;
  o.lane = null; o.vstate = 'withdraw'; o.st = 2.8; o.dur = 2.8; o.deck = true; o.retreat = true;
  if (o.retreats === 1) {
    G.say('enemy', 'Ostara to Kessel Deep: taking hits, pulling back to reload. All fighters, cover the mouth!', 'chatter');
    G.later(2.6, () => G.say('tinker', "She's backing into the tunnel! Here comes her air cover, Lead, and it's a lot of it!", 'chatter'));
  } else {
    G.say('enemy', 'Ostara is burning! Back inside! Every fighter at Kessel Deep, up, now!', 'chatter');
    G.later(2.6, () => G.say('control', "Second wave inbound, Kestrel. Hold on. She'll have to come out again.", 'chatter'));
  }
  ostaraSurge(G, o.retreats);
}
function ostaraBackOut(G, o) {
  if (o.retreats === 1) G.say('tinker', "She's rolling out again, Lead! Watch that cone!", 'chatter');
  else {
    G.say('enemy', 'Ostara to Kessel Deep: keep the door open, we fight from the mouth!', 'chatter');
    G.later(3, () => G.say('tinker', "She's burning, Lead! Keep on her!", 'chatter'));
  }
}

const OST_SURGE = [
  [[0, { type: 'cross', left: true, n: 5 }], [1.6, { type: 'cross', left: false, n: 5 }], [4, { type: 'lancer', xs: [150, 450] }],
    [6.5, { type: 'hover', xs: [140, 300, 460], drop: 'repair' }], [9, { type: 'bomber', x: 200, escorts: true }],
    [11, { type: 'transport', x: 420, drop: 'ammoMain', escorts: true }], [13, { type: 'uturn', left: true, n: 6 }]],
  [[0, { type: 'uturn', left: true, n: 6 }], [1, { type: 'uturn', left: false, n: 6 }], [3.5, { type: 'vulture', xs: [170, 430] }],
    [6, { type: 'lancer', xs: [120, 300, 480] }], [8, { type: 'cross', left: true, n: 6 }], [9.5, { type: 'bomber', x: 400, escorts: true }],
    [11, { type: 'hover', xs: [160, 440], drop: 'repair' }], [12.5, { type: 'transport', x: 180, drop: 'ammoSpecial', escorts: true }],
    [14, { type: 'cross', left: false, n: 6 }]],
];
function ostaraSurge(G, n) {
  G.later(1, () => G.showBanner('WARNING', 'Enemy fighters inbound', 2.5, PC.redHi));
  for (const [t, w] of OST_SURGE[n - 1]) G.later(1.5 + t, () => { const o = G.ostara; if (G.state === 'play' && o && !o.dead && o.vstate !== 'wreck') runWave(w); });
}

function ostaraFire(o, dt) {
  const G = Game, [px, py] = ostaraPivot(o);
  const aim = clampAround(aimFrom(px, py), Math.PI, OST.TRAVERSE);
  // the main gun: track you, lay the lane, lock, and a long beat later fire
  if (!o.lane) {
    o.ang = turnToward(o.ang, aim, [0.9, 1.05, 1.2][o.phase] * dt);
    o.laneT -= dt;
    if (o.laneT <= 0) {
      o.lane = { t: 0, fired: false }; Sfx.warn();
      if (!o.warned) { o.warned = true; G.say('tinker', "Lead, that red wedge is her blast cone! Get clear of the whole thing, not just the line of the shell!", 'chatter'); }
    }
  } else {
    const L = o.lane;
    L.t += dt;
    if (L.t < 0.8) o.ang = turnToward(o.ang, aim, 1.5 * dt);
    if (L.t >= 2.2 && !L.fired) { L.fired = true; ostaraShot(o); }
    if (L.t >= 2.5) { o.lane = null; o.laneT = [rand(4.6, 5.6), rand(3.8, 4.6), rand(3.2, 3.8)][o.phase]; }
  }
  // the crew's guns along the carriage, once she's been hurt
  if (o.phase >= 1) {
    o.fanT -= dt;
    if (o.fanT <= 0) {
      o.fanT = (o.phase >= 2 ? 1.8 : 2.3) / G.diff;
      const fx = o.sx + (chance(0.5) ? -24 : 24), fy = o.sy + 70;
      eFan(fx, fy, aimFrom(fx, fy), 5, 0.6, 180, SPR.bPink, 7);
      Sfx.eshot();
    }
  }
}

function ostaraShot(o) {
  const G = Game;
  G.ostaraShell = railShot(G, ...ostaraMuzzle(o), o.ang);
  o.recoil = 14;
}
function updateOstaraShell(G, dt) {
  const s = G.ostaraShell;
  if (s && !railShellUpdate(G, s, OST, dt, direct => {
    if (direct) railDirectHit(G);
    else if (railShockHit(G, OST.SHOCK) && !G.flags.ostShock) {
      G.flags.ostShock = true;
      G.later(0.8, () => G.say('bram', "That blast wave near peeled the skin off her, Lead! Stay out of that cone!", 'chatter'));
    }
  })) G.ostaraShell = null;
}

function updateOstaraPart(o, dt) {
  const G = Game, p = G.player, b = o.parent;
  o.deck = b.deck;
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, headingOf(p.x - o.sx, p.y - o.sy), 2.4 * dt);
  if (b.vstate !== 'fight' || !p.alive || G.state !== 'play') return false;
  o.fireT -= dt;
  if (o.fireT > 0) return false;
  o.muzzle = 0.12;
  if (o.kind === 'oflak') {
    o.fireT = (b.ph2 ? rand(2.8, 3.4) : rand(3.4, 4.2)) / G.diff;
    flakShell(o.sx + dirX(o.trot) * 14, o.sy + dirY(o.trot) * 14, p.x + rand(-30, 30), p.y + rand(-24, 16), 250, 10);
  } else {
    o.fireT = (b.ph2 ? 5.5 : 6.5) / G.diff;
    const spread = b.ph2 ? [-0.6, -0.2, 0.2, 0.6] : [-0.35, 0.35];
    for (const a of spread) launchMissile(o.sx + a * 10, o.sy, o.trot + a);
  }
  return false;
}

function ostaraDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.lane = null; G.hazards = [];
  for (const q of o.parts) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0;
  G.say('enemy', 'Ostara is hit! The magazine... get out, get out!', 'chatter');
  for (let k = 0; k < 9; k++) G.later(k * 0.22, () => explosion(o.sx + rand(-30, 30), o.sy + rand(-90, 90), rand(30, 52), { ground: true }));
  G.later(1.8, () => {
    explosion(o.sx, o.sy, 110, { ground: true });
    for (let k = 0; k < 10; k++) smokePuff(300 + rand(-60, 60), groundY(G.map.ridgeS(300)) + rand(-20, 10), rand(16, 26), { alpha: 0.6 });
    G.whiteout = 0.5; G.shake(20);
  });
  G.later(2.4, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 120, decalRubble(30, 90));
    G.smokers.push({ x: o.x, d: o.d, t: 30, rate: 0.05, size: 14, cd: 0 }, { x: 300, d: G.map.ridgeS(300) + 10, t: 30, rate: 0.07, size: 16, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

function longGunsBar(G) {
  const o = G.ostara;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const tag = o.vstate === 'withdraw' ? 'WITHDRAWING' : o.deck ? 'IN THE TUNNEL' : o.phase >= 2 ? 'BURNING' : 'OUT OF THE TUNNEL';
  return ['OSTARA RAILWAY GUN', ostaraFrac(o), tag];
}

// drawn over the ground units: the Ostara (clipped at the tunnel mouth) and her lane
function longGunsDrawGround(ctx, G) {
  const o = G.ostara;
  if (!o || o.dead) return;
  const base = groundY(G.map.ridgeS(300)), hw = LG_PORTAL.HW, ph = LG_PORTAL.H;
  ctx.save();
  // everything south of the ridge face, and whatever shows inside the open mouth
  ctx.beginPath();
  ctx.rect(-60, base - 4, W + 120, H + 200);
  ctx.roundRect(300 - hw + 1, base - ph + 1, (hw - 1) * 2, ph, [LG_PORTAL.R - 1, LG_PORTAL.R - 1, 0, 0]);
  ctx.clip();
  drawSpr(ctx, SPR.loco, o.sx, o.sy - 102 - 64, Math.PI);
  drawSpr(ctx, SPR.loco, o.sx, o.sy - 102 - 192, Math.PI);
  drawSpr(ctx, SPR.ostara, o.sx + 4, o.sy + 5, 0, 1, 0.3, 1, 'shadow');
  drawSpr(ctx, SPR.ostara, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, SPR.ostara, o.sx, o.sy, 0, 1, 0.22, 1, 'white');
  for (const q of o.parts) {
    if (q.dead) { ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.ellipse(q.sx, q.sy, 8, 7, 0, 0, TAU); ctx.fill(); continue; }
    const s = q.kind === 'oflak' ? SPR.flakTurret : SPR.samLauncher;
    drawSpr(ctx, s, q.sx, q.sy, q.trot);
    if (q.flash > 0) drawSpr(ctx, s, q.sx, q.sy, q.trot, 1, 0.7, 1, 'white');
  }
  const [px, py] = ostaraPivot(o);
  drawSpr(ctx, SPR.ostaraBarrel, px, py, o.ang);
  // the tunnel's shadow over whatever is still inside it
  const gr = ctx.createLinearGradient(0, base - ph, 0, base + 14);
  gr.addColorStop(0, 'rgba(8,9,7,0.96)'); gr.addColorStop(0.75, 'rgba(8,9,7,0.6)'); gr.addColorStop(1, 'rgba(8,9,7,0)');
  ctx.fillStyle = gr; ctx.fillRect(300 - hw, base - ph, hw * 2, ph + 14);
  ctx.restore();
  // the lane the barrel is laid on, and the blast cone either side of it
  if (o.lane && o.vstate === 'fight') railDrawLane(ctx, G, OST, ...ostaraMuzzle(o), o.ang, o.lane.t);
}

// over the aircraft: the shell, a white-hot streak, and its blast wave
function longGunsDrawAir(ctx, G) {
  if (G.ostaraShell) railDrawShell(ctx, G.ostaraShell, OST);
}

// escorts while she fights, and the transports that keep your racks full
function ostaraEscorts(G) {
  const seq = [
    { type: 'lancer', xs: [140, 460] }, { type: 'cross', left: true, n: 5 }, { type: 'hover', xs: [160, 440], drop: 'repair' },
    { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'uturn', left: false, n: 6 }, { type: 'vulture', xs: [440] },
    { type: 'cross', left: false, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial' }, { type: 'bomber', x: 300, escorts: true },
  ];
  let i = 0;
  const next = () => {
    const o = G.ostara;
    if (!o || o.dead || o.vstate === 'wreck' || G.state !== 'play') return;
    if (!o.retreat) runWave(seq[i++ % seq.length]);   // (her surge covers the retreats)
    G.later(8, next);
  };
  G.later(9, next);
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots comes into view
// during them (no shooters at 2320-2900, 4100-4740, 6800-7440, 9700-10300).
// ---------------------------------------------------------------------------
function placeLongGuns(m, seed) {
  const R = makeRng(seed ^ 0x9b05688c);
  const { list, add, reserve, place, finish } = groundPlacer(m);
  const friend = (kind, x, d, opts) => { const f = makeFriend(kind, x, d, opts); list.push(f); reserve(x, d, f.def.r + 6); return f; };
  const near = (x, d, lo, hi) => clamp(x + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi), 40, W - 40);

  // Holm's line: ten positions across the screen, low down while you hold
  [['rtrench', 60], ['rgun', 118], ['rtrench', 178], ['rtank', 238], ['rtrench', 300],
    ['rgun', 360], ['rtrench', 420], ['rtank', 480], ['rtrench', 540], ['rgun', 585]].forEach(([k, x], i) => {
    friend(k, x, LG.LINE + (i % 2 ? 12 : -12), { rot: k === 'rtrench' ? Math.PI / 2 : 0 });
  });

  // their forward trench across no-man's-land
  for (const x of [110, 300, 490]) place('aa', x + R.range(-20, 20), LG.EFRONT + 4, { tag: 'trench' });

  // the trench belt: guns along each line, dug-in heavy tanks
  for (const t of m.trenches.slice(2)) {
    for (let x = R.range(50, 110); x < W - 40; x += R.range(110, 160)) {
      const d = t.pts[0][1] + R.range(-6, 10);
      place(R.chance(0.35) ? 'bunker' : R.chance(0.3) ? 'flak' : 'aa', x, d, { tag: 'trench' });
    }
  }
  place('htank', 150, LG.DLINE0 + 340, { rot: Math.PI, trot: Math.PI, tag: 'trench' });
  place('htank', 460, LG.DLINE0 + 720, { rot: Math.PI, trot: Math.PI, tag: 'trench' });
  place('howler', 520, LG.DLINE0 + 300, { rot: Math.PI, trot: Math.PI, tag: 'trench' });
  place('sam', 80, LG.DLINE0 + 600);

  // the artillery park: gun pits, dug-in guns, rocket trucks, ammunition
  const parkGuns = [[140, 4850], [460, 5000], [200, 5300], [520, 5550], [120, 5850], [430, 6100], [260, 6450]];
  parkGuns.forEach(([x, d], i) => place(i % 2 ? 'howitzer' : 'spg', x, d, { tag: 'park', rot: Math.PI, trot: Math.PI }));
  for (const [x, d] of [[330, 5150], [90, 5600], [500, 6300]]) {
    for (const [ox, od] of [[-18, 0], [18, 0], [0, 26]]) { add('ammo', x + ox, d + od, { tag: 'park' }); reserve(x + ox, d + od, 15); }
  }
  place('howler', 560, 5250, { rot: Math.PI, trot: Math.PI, tag: 'park' });
  place('howler', 60, 6200, { rot: Math.PI, trot: Math.PI, tag: 'park' });
  place('hailstorm', 400, 5420, { trot: Math.PI });
  place('hailstorm', 110, 6560, { trot: Math.PI });
  for (const [k, x, d] of [['flak', 300, 4900], ['aa', 560, 5100], ['flak', 330, 5700], ['aa', 60, 5950], ['sam', 540, 5800], ['flak', 380, 6550]]) place(k, x, d);
  const convoy = (d0, kinds) => kinds.forEach((k, i) => add(k, 0, d0 + i * 50, { road: true, dir: -1, speed: 13, lane: i % 2 ? 5 : -5 }));
  convoy(5400, ['truck', 'mcarrier', 'tank', 'truck']);
  convoy(6300, ['scarrier', 'truck', 'htank']);

  // the sidings: the long guns parked on the outer tracks, a shed, the guns that guard them
  for (const [i, d] of [[1, 7700], [2, 8050], [1, 8500], [2, 8900]]) {
    const x = m.trackX(i, d);
    add('kgunp', x, d, { tag: 'kguns', rot: Math.PI, trot: 0 }); reserve(x, d, 74);
  }
  place('shed', 540, 8250);
  place('hailstorm', 80, 8640, { trot: Math.PI });
  place('wtower', 520, 7700);
  for (const [k, x, d] of [['ftower', 90, 7650], ['flak', 560, 7950], ['aa', 120, 8300], ['ftower', 560, 8700], ['aa', 90, 9000], ['sam', 540, 9200], ['flak', 150, 9300]]) place(k, x, d);
  convoy(8300, ['truck', 'truck', 'flak', 'truck']);

  // the hills, and the guns on the ridge either side of the tunnel
  for (const [k, d] of [['hailstorm', 9450], ['flak', 9550], ['bunker', 9650]]) place(k, near(m.railX(d), d, 120, 220), d, k === 'hailstorm' ? { trot: Math.PI } : {});
  for (const x of [215, 385]) place('bunker', x, m.ridgeS(x) + 40, { trot: Math.PI });
  for (const x of [90, 510]) place('ftower', x, m.ridgeS(x) + 130);
  return finish();
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function longGunsScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- Holm's sector
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel flight, Harrow Control. You're over Captain Holm's sector. Their barrage is due any minute. Hold over his trenches till it lifts.");
  chat(470, 'tinker', "Kestrel Two on your wing. Holm's lads have been under this for a week, Lead. Let's buy them a quiet morning.");
  wave(700, { type: 'column', x: 200, n: 5 });
  wave(900, { type: 'lancer', xs: [420] });
  wave(1100, { type: 'sine', x: 400, n: 6 });
  wave(1250, { type: 'uturn', left: true, n: 5 });
  S.push({ d: LG.HOLD, fn: startHold });

  // --- north over their line (after the hold)
  wave(2350, { type: 'cross', left: false, n: 5 });
  wave(2650, { type: 'hover', xs: [160, 440] });
  chat(2800, 'enemy', 'Line command to all batteries: the barrage has failed! Enemy aircraft over the trenches!');
  wave(2950, { type: 'vulture', xs: [300] });
  wave(3150, { type: 'lancer', xs: [180, 420] });
  brief(3300, 'varga', "That was the small stuff, Kestrel. Their artillery park is next: gun pits, rocket trucks and the shells that feed them. Wreck it.");
  wave(3850, { type: 'uturn', left: true, n: 5 });
  wave(4100, { type: 'transport', x: 250, drop: 'ammoMain' });
  wave(4400, { type: 'vulture', xs: [300], drop: 'repair' });
  chat(4850, 'enemy', 'Park battery, rocket trucks free to fire on the aircraft!');
  wave(4900, { type: 'sine', x: 200, n: 6 });
  wave(5050, { type: 'bomber', x: 420, escorts: true });
  wave(5200, { type: 'lancer', xs: [150, 450] });
  wave(5500, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(5750, { type: 'vulture', xs: [170, 430] });
  brief(6000, 'control', "Rail sidings ahead. Those are the long guns that have been shelling Holm, parked on the spur. Every one of them, Kestrel.");
  wave(6550, { type: 'column', x: 420, n: 5 });
  wave(6800, { type: 'transport', x: 350, drop: 'ammoSpecial', escorts: true });
  wave(7100, { type: 'vulture', xs: [180, 420] });
  chat(7350, 'enemy', 'Kessel Deep, the intruders are over the spur! Roll out the Ostara!');
  wave(7550, { type: 'uturn', left: false, n: 6 });
  wave(7700, { type: 'bomber', x: 200, escorts: true });
  wave(7850, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(8150, { type: 'lancer', xs: [200, 400] });
  wave(8450, { type: 'vulture', xs: [300], drop: 'repair' });
  brief(8900, 'tinker', "Kessel Deep dead ahead, Lead. I'm hearing them on the radio: they're rolling the Ostara out to meet us.");
  wave(9450, { type: 'cross', left: false, n: 4 });
  S.push({ d: LG.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const LONGGUNS_OBJECTIVES = [
  { id: 'friends', label: "Keep Holm's line standing", bonus: 300, protect: true, maxLoss: 4, hud: "HOLM'S LINE", until: 'holdOver' },
  { id: 'barrage', label: 'Silence the barrage guns', bonus: 250, total: HOLD_BARRAGE, frac: 0.7 },
  { id: 'trench', label: 'Break the Directorate trench line', bonus: 150, frac: 0.6 },
  { id: 'park', label: 'Wreck the artillery park', bonus: 200, frac: 0.6 },
  { id: 'kguns', label: 'Destroy the railway guns on the spur', bonus: 250, frac: 0.75 },
  { id: 'boss', label: 'Destroy the Ostara', bonus: 900, hidden: true, total: 1 },
];

const LONGGUNS_ZONES = [
  [0, "Holm's sector"], [LG.LINE - 300, "Holm's line"], [LG.LINE + 200, "No-man's-land"], [LG.DLINE0 - 200, 'The Kessel line'],
  [LG.PARK0 - 200, 'Artillery park'], [LG.SPUR0 - 200, 'Ashfield spur'], [LG.DEEP - 900, 'Kessel Deep'],
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function longGunsInit(G) {
  G.hold = null; G.ostara = null; G.ostaraShell = null;
  wingInit(G);
}
function longGunsUpdate(G, dt) {
  if (G.hold) holdUpdate(G, dt);
  if (G.ostaraShell) updateOstaraShell(G, dt);
}
function longGunsJumped(G, d) {
  if (d > LG.HOLD + 10 && !G.flags.holdOver) { G.hold = null; G.flags.holdOver = true; UI.updateObjectives(G); }
}
function longGunsStartBoss(G) {
  G.showBanner('WARNING', 'Railway gun in the tunnel mouth', 3, PC.redHi);
  G.targetScroll = 0;
  spawnOstara(G);
  ostaraEscorts(G);
  G.later(1.4, () => G.say('control', "That's the Ostara! Stay well clear of that barrel, Kestrel. The shockwave off one of her shells alone can tear an aircraft apart.", 'brief'));
}

// ---------------------------------------------------------------------------
// The hypersonic gun, shared by the Ostara and the Warden. The barrel lays a
// lane (the shell's own path: in it you're dead) with a blast cone either
// side (the shockwave: caught in it, you're badly hurt). The shell crosses
// the screen in a fraction of a second. cfg: LANE_HW, KILL_R, HALF, SPEED,
// LOCK and FIRE (seconds after the lane goes down), and APEX (railApex).
// ---------------------------------------------------------------------------
function railApex(cfg) { return cfg.LANE_HW / Math.tan(cfg.HALF); }   // the cone's apex, behind the muzzle

// what the test pilot steers clear of
function railHazards(G, cfg, mx, my, ang) {
  const ax = Math.sin(ang), ay = -Math.cos(ang);
  G.hazards.push({ lane: true, x: mx, y: my, ang, hw: cfg.LANE_HW + 6 });
  G.hazards.push({ cone: true, x: mx - ax * cfg.APEX, y: my - ay * cfg.APEX, ang, half: cfg.HALF, len: 1400 });
}

// the gun fires: the muzzle blast, and the shell on its way
function railShot(G, mx, my, ang) {
  G.shake(18); G.whiteout = Math.max(G.whiteout, 0.22);
  explosion(mx, my, 46);
  FX.add({ kind: 'ring', x: mx, y: my, size: 12, grow: 220, life: 0.35, alpha: 0.7, layer: 'high' });
  for (let k = 0; k < 8; k++) smokePuff(mx + rand(-16, 16), my + rand(-12, 12), rand(12, 18), { alpha: 0.55 });
  Sfx.cannon(); Sfx.explode();
  return { x: mx, y: my, ax: Math.sin(ang), ay: -Math.cos(ang), s: 0, age: 0, checked: false };
}

// You're judged once, as the shell passes: hit(true) in its path, hit(false)
// in the cone. Returns false once the shell is spent.
function railShellUpdate(G, s, cfg, dt, hit) {
  const prev = s.s, tan = Math.tan(cfg.HALF);
  s.age += dt; s.s += cfg.SPEED * dt;
  // the blast wave tears up the ground down the cone as it goes
  if (prev < 1100) {
    const reach = Math.min(s.s, 1100);
    for (let k = 0; k < 4; k++) {
      const t = rand(prev, reach), w = (t + cfg.APEX) * tan * rand(-0.95, 0.95);
      smokePuff(s.x + s.ax * t - s.ay * w, s.y + s.ay * t + s.ax * w, rand(9, 16), { alpha: 0.38 });
    }
  }
  const p = G.player;
  if (!s.checked && p.alive) {
    const dx = p.x - s.x, dy = p.y - s.y, t = dx * s.ax + dy * s.ay, n = Math.abs(dy * s.ax - dx * s.ay);
    if (t < -20) s.checked = true;   // up beside the gun, behind the muzzle
    else if (s.s >= t) {
      s.checked = true;
      if (n < cfg.KILL_R) hit(true);
      else if (n < (t + cfg.APEX) * tan) hit(false);
    }
  }
  return s.age <= 0.9;
}
function railDirectHit(G) {
  const p = G.player;
  if (p.invuln > 0) return;
  explosion(p.x, p.y, 80);
  G.whiteout = Math.max(G.whiteout, 0.5);
  damagePlayer(p, 1e6);
}
// true if it landed (and you lived)
function railShockHit(G, dmg) {
  const p = G.player;
  if (p.invuln > 0) return false;
  damagePlayer(p, dmg);
  G.shake(14);
  FX.add({ kind: 'ring', x: p.x, y: p.y, size: 8, grow: 90, life: 0.25, alpha: 0.7, layer: 'high' });
  return p.alive;
}

// the lane the barrel is laid on, and the blast cone either side of it
function railDrawLane(ctx, G, cfg, mx, my, ang, lt) {
  const locked = lt >= cfg.LOCK, blink = Math.floor(G.t * (lt > cfg.FIRE - 0.6 ? 14 : 7)) % 2 === 0;
  const ax = Math.sin(ang), ay = -Math.cos(ang), nx = -ay, ny = ax, hw2 = cfg.LANE_HW, len = 1100;
  const tan = Math.tan(cfg.HALF), cw = (len + cfg.APEX) * tan;
  const P = (t, w) => [mx + ax * t + nx * w, my + ay * t + ny * w];
  const poly = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  const grow = clamp(lt / cfg.LOCK, 0, 1);
  // the cone
  ctx.globalAlpha = locked ? (blink ? 0.3 : 0.2) : 0.08 + 0.12 * grow;
  ctx.fillStyle = PC.redHi;
  poly([P(0, hw2), P(len, cw), P(len, -cw), P(0, -hw2)]); ctx.fill();
  ctx.globalAlpha = locked ? 1 : 0.45;
  ctx.strokeStyle = PC.redHi; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -G.t * 50;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(...P(0, s * hw2)); ctx.lineTo(...P(len, s * cw)); ctx.stroke(); }
  // the lane: the shell's own path
  ctx.globalAlpha = locked ? (blink ? 0.5 : 0.34) : 0.1 + 0.16 * grow;
  poly([P(0, hw2), P(len, hw2), P(len, -hw2), P(0, -hw2)]); ctx.fill();
  ctx.lineWidth = 2;
  ctx.globalAlpha = locked ? 0.95 : 0.4;
  ctx.setLineDash([10, 8]); ctx.lineDashOffset = -G.t * 60;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(...P(0, s * hw2)); ctx.lineTo(...P(len, s * hw2)); ctx.stroke(); }
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
  if (locked) {
    ctx.fillStyle = PC.yellow;
    for (let k = ((G.t * 220) % 70); k < 900; k += 70) {
      const cx = mx + ax * k, cy = my + ay * k;
      ctx.beginPath(); ctx.moveTo(cx + nx * 10, cy + ny * 10); ctx.lineTo(cx + ax * 9, cy + ay * 9); ctx.lineTo(cx - nx * 10, cy - ny * 10);
      ctx.lineTo(cx - nx * 10 + ax * 4, cy - ny * 10 + ay * 4); ctx.lineTo(cx + ax * 13, cy + ay * 13); ctx.lineTo(cx + nx * 10 + ax * 4, cy + ny * 10 + ay * 4);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// over the aircraft: the shell, a white-hot streak, and its blast wave
function railDrawShell(ctx, s, cfg) {
  const tan = Math.tan(cfg.HALF), nx = -s.ay, ny = s.ax, head = Math.min(s.s, 1300);
  const P = (t, w) => [s.x + s.ax * t + nx * w, s.y + s.ay * t + ny * w];
  // the trail it leaves, hanging in the air a moment
  const trail = clamp(1 - s.age / 0.9, 0, 1);
  ctx.globalAlpha = 0.3 * trail; ctx.strokeStyle = PC.white; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(...P(0, 0)); ctx.lineTo(...P(head, 0)); ctx.stroke();
  // the blast wave: a pale wedge racing down the cone, fading fast
  const fade = clamp(1 - s.age / 0.5, 0, 1);
  if (fade > 0) {
    const t0 = Math.max(0, head - 280), w0 = (t0 + cfg.APEX) * tan, w1 = (head + cfg.APEX) * tan;
    ctx.globalAlpha = 0.2 * fade; ctx.fillStyle = PC.white;
    ctx.beginPath(); ctx.moveTo(...P(t0, w0)); ctx.lineTo(...P(head, w1)); ctx.lineTo(...P(head, -w1)); ctx.lineTo(...P(t0, -w0)); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.65 * fade; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(...P(head, w1)); ctx.lineTo(...P(head, -w1)); ctx.stroke();
  }
  // the shell itself
  if (s.s < 1300) {
    const tail = Math.max(0, s.s - 260);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const streak = (from, col, a, w) => { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...P(from, 0)); ctx.lineTo(...P(head, 0)); ctx.stroke(); };
    streak(tail, PC.orange, 0.5, 10);
    streak(Math.min(head, tail + 70), PC.amber, 0.85, 6);
    streak(Math.min(head, tail + 140), PC.hot, 1, 3);
    const [hx, hy] = P(head, 0);
    ctx.globalAlpha = 1; ctx.drawImage(SPR.glowW.img, hx - 18, hy - 18, 36, 36);
    ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt';
  }
  ctx.globalAlpha = 1;
}
