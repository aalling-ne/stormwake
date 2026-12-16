'use strict';
// ---------------------------------------------------------------------------
// Operation Lantern (Act II, mission 7): night photo-recon over the Ashfield.
// Something behind the Kessel line has been shelling Holm's trenches from
// twenty miles away. Kestrel One flies a camera up the Ashfield spur: a
// camouflaged siding, the shell store, the sidings with their turntable and
// magazine bunkers, the firing spur in the hills, and the tunnel at Kessel
// Deep where the spur goes underground.
// New here:
//   Recon sites. Six marked sites; hold each one in the camera frame (ahead
//     of the nose) until the shutter clicks. The site scrolls on, so you slide
//     back with it. A site that leaves the screen unphotographed is missed.
//   Owl night fighters. They find you on radar and climb in from behind you,
//     guns firing; a marker on the bottom edge shows where one is coming up.
//     Past you they loop over, fire a pair of missiles and dive away.
//   The Lamplighter: a four-engine radar plane steering the Owls. Its dish
//     vectors more Owls onto you and lays its flak; its chutes drop flares
//     that light you up for every gun. Tail gun, then dish, then the hull.
// Drawn under night.js. The intercepts name Gyrfalcon for the first time.
// ---------------------------------------------------------------------------

const LZ = {
  SID0: 4000, SID1: 6700,   // the Ashfield sidings: the spur splits into three tracks
  HILLS: 6900,              // the Kessel hills
  FIRE: 8300,               // the firing spur
  DEEP: 10150,              // Kessel Deep: the ridge face and the tunnel mouth
  BOSS: 11400,              // the Lamplighter
  GEN_END: 21000,
};
// the camera frame: a box this far ahead of the nose; hold a site in it this long
const CAM_AHEAD = 105, CAM_HW = 42, CAM_HH = 34, RECON_TIME = 1.4;
const LANTERN_SITES = [
  { kind: 'netting', name: 'Ashfield siding', d: 2250 },
  { kind: 'store', name: 'Shell store', d: 3250 },
  { kind: 'turntable', name: 'Turntable', d: 4850 },
  { kind: 'bunkers', name: 'Magazine bunkers', d: 6000 },
  { kind: 'spur', name: 'Firing spur', d: LZ.FIRE },
  { kind: 'tunnel', name: 'Kessel Deep tunnel', d: LZ.DEEP },
];

const LANTERN_STOPS = [
  [-1e9, [118, 100, 68]],
  [LZ.SID0 - 300, [112, 98, 70]],
  [LZ.SID1 + 300, [108, 96, 72]],
  [LZ.DEEP - 600, [104, 94, 74]],
  [LZ.DEEP + 400, [96, 92, 76]],
  [1e9, [96, 92, 76]],
];
const ASH_COLS = [['#3b4a2a', '#4c5a32'], ['#424f2e', '#5c6b3c'], ['#4f3b2a', '#664c34'], ['#344126', '#46572f']];

// ---------------------------------------------------------------------------
function generateLantern(seed) {
  const R = makeRng(seed ^ 0x6a09e667);
  const m = { seed, stops: LANTERN_STOPS, paint: paintLantern };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;

  // the Kessel road keeps to the west, then turns off over the hills
  m.roadX = d => lerp(150 + 55 * Math.sin(d * 0.0011 + p1) + 14 * Math.sin(d * 0.0031 + p2), -90, smooth(LZ.HILLS - 300, LZ.HILLS + 350, d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = LZ.HILLS + 400;
  m.onRoad = (x, d, r) => d < m.road1 && Math.abs(x - m.roadX(d)) < 16 + r;
  m.onWater = () => false;

  // the Ashfield spur: up the east side, straight through the sidings, then
  // winding into the hills and dead straight into the tunnel
  m.railX = d => {
    let x = 420 + 36 * Math.sin(d * 0.0009 + p0);
    x = lerp(x, 400, smooth(LZ.SID0 - 500, LZ.SID0 - 100, d));
    x = lerp(x, 300 + 80 * Math.sin((d - LZ.SID1) * 0.0011), smooth(LZ.SID1, LZ.SID1 + 500, d));
    return lerp(x, 300, smooth(LZ.DEEP - 700, LZ.DEEP - 250, d));
  };
  m.railRot = d => Math.atan2((m.railX(d + 3) - m.railX(d - 3)) / 6, 1);
  m.rail1 = LZ.DEEP + 10;
  const fan = d => smooth(LZ.SID0, LZ.SID0 + 260, d) * (1 - smooth(LZ.SID1 - 260, LZ.SID1, d));
  m.trackX = (i, d) => m.railX(d) - i * 42 * fan(d);
  // the camouflaged siding east of the main line, and the firing spur
  m.sidingX = d => m.railX(d) + 56 * smooth(2050, 2160, d);
  m.siding = [2050, 2440];
  m.spurX = d => m.railX(d) + 120 * smooth(LZ.FIRE - 300, LZ.FIRE, d);
  m.spur = [LZ.FIRE - 300, LZ.FIRE + 40];
  // the turntable's lead off the main line
  m.lead = [[m.railX(4690), 4690], [505, 4815]];

  // the ridge at Kessel Deep, the tunnel mouth in its face
  m.ridgeS = x => LZ.DEEP + (14 * Math.sin(x * 0.031 + p1) + 7 * Math.sin(x * 0.09 + p2)) * smooth(40, 130, Math.abs(x - 300)) + 4;
  m.ridgeN = x => LZ.DEEP + 250 + 26 * Math.sin(x * 0.012 + p0) + 9 * Math.sin(x * 0.05 + p2);
  m.inRidge = (x, d, pad = 0) => d > m.ridgeS(x) - pad && d < m.ridgeN(x) + pad;

  // the marked sites
  const siteX = {
    netting: m.sidingX(2250), store: lerp(m.roadX(3250), m.railX(3250), 0.55), turntable: 505, bunkers: 512,
    spur: m.spurX(LZ.FIRE), tunnel: 300,
  };
  m.sites = LANTERN_SITES.map((s, i) => Object.assign({}, s, { i, x: siteX[s.kind], d: s.kind === 'tunnel' ? m.ridgeS(300) : s.d }));
  const siteR = { netting: 40, store: 64, turntable: 48, bunkers: 56, spur: 50, tunnel: 40 };

  const onTrack = (x, d, r) => {
    if (d > m.rail1 + r) return false;
    for (let i = 0; i < 3; i++) if (Math.abs(x - m.trackX(i, d)) < 14 + r) return true;
    if (d > m.siding[0] - r && d < m.siding[1] + r && Math.abs(x - m.sidingX(d)) < 14 + r) return true;
    if (d > m.spur[0] - r && d < m.spur[1] + r && Math.abs(x - m.spurX(d)) < 14 + r) return true;
    const [[ax, ad], [bx, bd]] = m.lead;
    if (d > ad - r && d < bd + r && Math.abs(x - lerp(ax, bx, (d - ad) / (bd - ad))) < 14 + r) return true;
    return false;
  };
  m.reserved = (x, d, r) => onTrack(x, d, r) ||
    m.sites.some(s => dist2(s.x, s.d, x, d) < (siteR[s.kind] + r) ** 2) ||
    (d > LZ.DEEP - 40 && d < LZ.DEEP + 70 && Math.abs(x - 300) < 46 + r);

  // dry gullies across the Ashfield
  m.wadis = [];
  for (const d0 of [800 + R.range(0, 150), 2750 + R.range(0, 150)]) {
    const pts = [], a = R() * TAU, amp = R.range(30, 50), tilt = R.range(-0.15, 0.15);
    for (let x = -60; x <= 660; x += 12) pts.push([x, d0 + amp * Math.sin(x * 0.012 + a) + 10 * Math.sin(x * 0.05 + a * 2) + (x - 300) * tilt]);
    m.wadis.push(pts);
  }

  // mesas in the hills, and a few out on the plateau
  m.mesas = [];
  const mesaOk = (x, d, r) => {
    for (const dd of [-r, 0, r]) {
      if (d + dd < m.road1 && Math.abs(x - m.roadX(d + dd)) < r + 30) return false;
      if (onTrack(x, d + dd, r + 30)) return false;
    }
    if (m.sites.some(s => dist2(s.x, s.d, x, d) < (r + 90) ** 2)) return false;
    if (d + r > LZ.DEEP - 120 && d - r < LZ.DEEP + 330) return false;
    return m.mesas.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 24) ** 2);
  };
  for (let d = 600; d < LZ.GEN_END; d += R.range(170, 300)) {
    const high = d > LZ.HILLS && d < LZ.DEEP;
    if (!high && R.chance(0.6)) continue;
    const r = high ? R.range(50, 95) : R.range(34, 64);
    for (let t = 0; t < 6; t++) {
      const x = R.range(-40, 640);
      if (mesaOk(x, d, r)) { m.mesas.push(makeBlob(R, x, d, r, 14, 0.8)); break; }
    }
  }

  // scrub and boulders
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r + 4) || m.inRidge(x, d, r + 6) ||
    m.mesas.some(o => dist2(o.x, o.d, x, d) < (o.r * 0.9 + r) ** 2) ||
    (d > LZ.SID0 - 80 && d < LZ.SID1 + 80 && x > m.trackX(2, d) - 40 && x < m.railX(d) + 40);
  m.trees = []; m.rocks = [];
  for (let d = 0; d < LZ.GEN_END; d += R.range(30, 70)) {
    const cx = R.range(-30, W + 30), rad = R.range(18, 50);
    for (let i = 0, n = Math.round(rad * 0.2); i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3, 6.5);
      if (!blocked(x, dd, r)) m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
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
function paintLantern(g, c) {
  const { m, d0, d1, near } = c;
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
  const track = p => {
    if (!p) return;
    g.lineCap = 'butt';
    g.strokeStyle = '#5c574e'; g.lineWidth = 17; g.stroke(p);
    g.save(); g.setLineDash([2, 4]); g.strokeStyle = '#3b2d21'; g.lineWidth = 12; g.stroke(p); g.restore();
    for (const off of [-4, 4]) { g.save(); g.translate(off, 0); g.strokeStyle = '#88867b'; g.lineWidth = 2; g.stroke(p); g.restore(); }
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

  // mesas
  for (const ms of m.mesas) {
    if (!near(ms.d, ms.r * 1.3)) continue;
    g.save(); g.translate(7, 9); blobPath(g, ms, 1.04); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
    blobPath(g, ms, 1.04); g.fillStyle = '#4f3b2a'; g.fill();
    blobPath(g, ms, 0.9); g.fillStyle = '#7d5f3f'; g.fill();
    blobPath(g, ms, 0.8); g.fillStyle = '#977650'; g.fill();
    g.save(); g.translate(-3, -3); blobPath(g, ms, 0.8); g.strokeStyle = 'rgba(196,170,116,0.55)'; g.lineWidth = 2; g.stroke(); g.restore();
  }

  // sidings ballast apron
  if (d1 > LZ.SID0 - 60 && d0 < LZ.SID1 + 60) {
    const a = Math.max(LZ.SID0 + 60, d0 - 40), b = Math.min(LZ.SID1 - 60, d1 + 40);
    if (a < b) {
      const ap = new Path2D();
      for (let d = a, first = true; d <= b + 0.01; d += 10, first = false) { const x = m.trackX(2, d) - 26; if (first) ap.moveTo(x, -d); else ap.lineTo(x, -d); }
      for (let d = b; d >= a - 0.01; d -= 10) ap.lineTo(m.railX(d) + 26, -d);
      ap.closePath();
      g.fillStyle = '#3e3a33'; g.fill(ap);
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

  // sites that sit under the track (the turntable pit, the gun pad)
  for (const s of m.sites) if (near(s.d, 140) && (s.kind === 'turntable' || s.kind === 'spur')) paintSite(g, m, s);

  // the spur, its sidings, the siding off to the netting, the firing spur and the lead
  for (let i = 0; i < 3; i++) track(vline(d => m.trackX(i, d), i ? LZ.SID0 : -200, i ? LZ.SID1 : m.rail1, 8));
  track(vline(m.sidingX, m.siding[0], m.siding[1], 8));
  track(vline(m.spurX, m.spur[0], m.spur[1], 8));
  if (near(4750, 120)) {
    const [[ax, ad], [bx, bd]] = m.lead, p = new Path2D();
    p.moveTo(ax, -ad); p.lineTo(bx, -bd);
    track(p);
  }

  // the ridge at Kessel Deep
  if (d1 > LZ.DEEP - 40 && d0 < LZ.DEEP + 320) {
    const step = 8, X0 = c.X0, X1 = c.X1;
    const rg = new Path2D();
    rg.moveTo(X0, -m.ridgeS(X0));
    for (let x = X0; x <= X1 + step; x += step) rg.lineTo(x, -m.ridgeS(x));
    for (let x = X1 + step; x >= X0 - step; x -= step) rg.lineTo(x, -m.ridgeN(x));
    rg.closePath();
    g.save(); g.translate(6, 10); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill(rg); g.restore();
    g.fillStyle = '#4f3b2a'; g.fill(rg);
    g.save(); g.clip(rg);
    // the cliff face along the south edge, striated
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
    g.strokeStyle = 'rgba(196,170,116,0.4)'; g.lineWidth = 2;
    g.beginPath(); for (let x = X0; x <= X1; x += step) { const y = -(m.ridgeN(x) - 3); if (x === X0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
  }

  // the rest of the sites, on top of the track
  for (const s of m.sites) if (near(s.d, 140) && s.kind !== 'turntable' && s.kind !== 'spur') paintSite(g, m, s);

  // boulders and scrub
  const i0 = lowerBound(m.rocks, d0 - 10);
  for (let i = i0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(x + 2, y + 2, rk.r, 0, TAU); g.fill();
    g.fillStyle = '#717068'; g.beginPath(); g.arc(x, y, rk.r, 0, TAU); g.fill();
    g.fillStyle = '#a09c8d'; g.beginPath(); g.arc(x - rk.r * 0.3, y - rk.r * 0.3, rk.r * 0.45, 0, TAU); g.fill();
  }
  paintTrees(g, m.trees, d0, d1, ASH_COLS);
  return null;
}

// What each marked site looks like from the air.
function paintSite(g, m, s) {
  const x = s.x, y = -s.d;
  g.save();
  switch (s.kind) {
    case 'netting': {
      // a line of wagons under camouflage netting on the siding
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 18, y - 112, 40, 236);
      g.fillStyle = '#4c5a32'; g.beginPath(); g.roundRect(x - 20, y - 116, 40, 232, 6); g.fill();
      g.fillStyle = 'rgba(14,15,13,0.4)'; for (let k = 0; k < 4; k++) g.fillRect(x - 13, y - 104 + k * 56, 26, 48);
      g.strokeStyle = 'rgba(102,76,52,0.55)'; g.lineWidth = 1;
      for (let k = -116; k < 116; k += 6) { g.beginPath(); g.moveTo(x - 20, y + k); g.lineTo(x + 20, y + k + 12); g.stroke(); }
      const r = makeRng(hashSeed(s.d | 0, 3));
      for (let k = 0; k < 26; k++) { g.fillStyle = r() < 0.5 ? 'rgba(102,76,52,0.7)' : 'rgba(52,65,38,0.8)'; g.beginPath(); g.ellipse(x + r.range(-16, 16), y + r.range(-110, 110), r.range(3, 8), r.range(2, 5), r() * 3, 0, TAU); g.fill(); }
      break;
    }
    case 'store': {
      // three earth-covered shell stores with concrete doors, and a dirt track
      g.strokeStyle = '#7d5f3f'; g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x + 60, y + 70); g.lineTo(x + 30, y + 40); g.lineTo(x + 30, y - 60); g.stroke();
      for (const [ox, oy] of [[-22, -40], [-22, 6], [-22, 52]]) {
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + ox + 4, y + oy + 4, 28, 18, 0, 0, TAU); g.fill();
        g.fillStyle = '#4c5a32'; g.beginPath(); g.ellipse(x + ox, y + oy, 28, 18, 0, 0, TAU); g.fill();
        g.fillStyle = '#5c6b3c'; g.beginPath(); g.ellipse(x + ox - 4, y + oy - 4, 18, 10, 0, 0, TAU); g.fill();
        g.fillStyle = '#88867b'; g.fillRect(x + ox + 22, y + oy - 6, 10, 12);
        g.fillStyle = '#1b1d1a'; g.fillRect(x + ox + 26, y + oy - 4, 5, 8);
      }
      break;
    }
    case 'turntable': {
      // a turntable big enough for something very long, and its radiating tracks
      for (const a of [-1.2, -0.6, 0.6, 1.2, Math.PI - 0.5, Math.PI + 0.5]) {
        g.strokeStyle = '#5c574e'; g.lineWidth = 12;
        g.beginPath(); g.moveTo(x + Math.sin(a) * 40, y - Math.cos(a) * 40); g.lineTo(x + Math.sin(a) * 70, y - Math.cos(a) * 70); g.stroke();
      }
      g.fillStyle = '#2a2018'; g.beginPath(); g.arc(x, y, 42, 0, TAU); g.fill();
      g.fillStyle = '#3e3a33'; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.fill();
      g.strokeStyle = '#717068'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 38, 0, TAU); g.stroke();
      g.save(); g.translate(x, y); g.rotate(0.75);
      g.fillStyle = '#5c5d55'; g.fillRect(-7, -40, 14, 80);
      g.fillStyle = '#88867b'; g.fillRect(-4, -40, 1.5, 80); g.fillRect(2.5, -40, 1.5, 80);
      g.restore();
      break;
    }
    case 'bunkers': {
      // four magazine bunkers behind a blast wall
      g.fillStyle = '#717068'; g.fillRect(x - 52, y + 44, 104, 7);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 50, y + 51, 104, 4);
      for (const [ox, oy] of [[-24, -26], [24, -26], [-24, 18], [24, 18]]) {
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + ox - 14, y + oy - 10, 32, 26);
        g.fillStyle = '#88867b'; g.fillRect(x + ox - 17, y + oy - 14, 32, 26);
        g.fillStyle = '#5c5d55'; g.fillRect(x + ox - 17, y + oy - 14, 32, 4);
        g.fillStyle = '#1b1d1a'; g.fillRect(x + ox - 5, y + oy + 6, 10, 6);
        g.fillStyle = '#4c5a32'; g.fillRect(x + ox - 13, y + oy - 9, 24, 10);
      }
      break;
    }
    case 'spur': {
      // the end of the firing spur: a concrete pad, scorched where the gun fires
      const gr = g.createRadialGradient(x, y - 30, 4, x, y - 30, 70);
      gr.addColorStop(0, 'rgba(14,15,13,0.7)'); gr.addColorStop(1, 'rgba(14,15,13,0)');
      g.fillStyle = gr; g.fillRect(x - 70, y - 100, 140, 140);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 30, y - 34, 64, 84);
      g.fillStyle = '#88867b'; g.fillRect(x - 33, y - 38, 64, 84);
      g.fillStyle = '#717068'; for (let k = 0; k < 5; k++) g.fillRect(x - 33, y - 38 + k * 17, 64, 1);
      g.fillStyle = '#5c5d55'; for (const ox of [-26, 18]) g.fillRect(x + ox, y - 32, 6, 72);
      break;
    }
    case 'tunnel': {
      // a stone portal in the cliff, double track running in
      g.fillStyle = '#5c5d55'; g.beginPath(); g.roundRect(x - 34, y - 54, 68, 56, [26, 26, 2, 2]); g.fill();
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.roundRect(x - 24, y - 46, 48, 48, [22, 22, 0, 0]); g.fill();
      g.fillStyle = '#88867b'; for (let k = -30; k <= 26; k += 8) g.fillRect(x + k, y - 54, 5, 3);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x - 24, y - 6, 48, 8);
      break;
    }
  }
  g.restore();
}

// ---------------------------------------------------------------------------
// Art: the Owl night fighter, the Lamplighter, its dish, a parachute flare
// ---------------------------------------------------------------------------
function drawOwl(g) {
  const skin = linGrad(g, -26, 0, 26, 0, ['#1b1d1a', '#383a35', '#494b44', '#383a35', '#1b1d1a']);
  both(s => {
    polyS(g, [[5, -6], [29, 7], [30, 13], [22, 14], [6, 10]], s); fillStroke(g, skin, '#0b0c0a', 0.9);
    polyS(g, [[4, 19], [13, 24], [13, 28], [4, 27]], s); fillStroke(g, skin, '#0b0c0a', 0.8);
    g.beginPath(); g.roundRect(s * 12 - 3.5, -8, 7, 21, 3); fillStroke(g, '#292b27', '#0b0c0a', 0.7);
    g.fillStyle = EN_RED; g.fillRect(s > 0 ? 25 : -29, 9, 4, 3);
    // the antler aerials on the nose: the radar that finds you
    g.strokeStyle = '#a09c8d'; g.lineWidth = 0.9;
    for (const [bx, len] of [[2.5, 9], [5.5, 6]]) {
      g.beginPath(); g.moveTo(s * bx, -24); g.lineTo(s * bx, -24 - len);
      g.moveTo(s * (bx - 2), -24 - len); g.lineTo(s * (bx + 2), -24 - len); g.stroke();
    }
  });
  symPath(g, [[0, -27], [4, -24], [5.5, -14], [5.5, 20], [3, 29], [0, 29]]);
  fillStroke(g, skin, '#0b0c0a', 1);
  g.beginPath(); g.ellipse(0, -23, 4.5, 4, 0, 0, TAU); fillStroke(g, '#5c5d55', '#0b0c0a', 0.6);
  // two canopy panes, like a pair of eyes
  both(s => { g.beginPath(); g.ellipse(s * 2.3, -13, 1.9, 3.3, 0, 0, TAU); fillStroke(g, '#8fb8c9', '#0b0c0a', 0.5); });
  g.fillStyle = EN_RED; g.fillRect(-5.5, 8, 11, 2);
  g.fillStyle = 'rgba(160,156,141,0.2)';
  for (const [x, y] of [[-14, 6], [16, 4], [-3, 0], [2, 14], [20, 10], [-22, 10]]) g.fillRect(x, y, 3, 2);
}

const LAMP_ENGINES = [-84, -44, 44, 84];
function drawLamplighter(g) {
  const skin = linGrad(g, 0, -20, 0, 26, ['#494b44', '#1b1d1a']);
  both(s => {
    polyS(g, [[14, -14], [112, -4], [114, 6], [104, 10], [14, 12]], s); fillStroke(g, skin, '#0b0c0a', 1.2);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(s > 0 ? 14 : -112, 6, 98, 4);
    // nacelles with their props
    for (const ex of [44, 84]) {
      g.beginPath(); g.roundRect(s * ex - 6, -26, 12, 40, 4); fillStroke(g, linGrad(g, s * ex - 6, 0, s * ex + 6, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 0.9);
      g.fillStyle = '#717068'; g.beginPath(); g.ellipse(s * ex, -27, 15, 2.4, 0, 0, TAU); g.fill();
    }
    // the H-tail
    polyS(g, [[6, 56], [44, 60], [44, 68], [6, 68]], s); fillStroke(g, skin, '#0b0c0a', 1);
    g.beginPath(); g.roundRect(s * 44 - 3, 50, 6, 24, 2); fillStroke(g, '#383a35', '#0b0c0a', 0.8);
    // wingtip lamps
    g.fillStyle = s > 0 ? '#5f8f4a' : EN_RED; g.fillRect(s > 0 ? 108 : -112, -2, 4, 4);
  });
  symPath(g, [[0, -74], [8, -66], [15, -44], [16, 44], [11, 66], [5, 76], [0, 77]]);
  fillStroke(g, linGrad(g, -16, 0, 16, 0, ['#1b1d1a', '#494b44', '#5c5d55', '#383a35', '#0e0f0d']), '#0b0c0a', 1.3);
  g.fillStyle = '#2c444c'; g.fillRect(-7, -64, 14, 6);
  g.fillStyle = '#8fb8c9'; g.fillRect(-5, -63, 3, 2);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2;
  for (let y = -46; y < 60; y += 14) { g.beginPath(); g.moveTo(-14, y); g.lineTo(14, y); g.stroke(); }
  // the dish's pylon, and the flare chutes either side of it
  g.fillStyle = '#292b27'; g.fillRect(-4, -4, 8, 22);
  for (const s of [-1, 1]) { g.fillStyle = '#0e0f0d'; g.fillRect(s * 9 - 3, 36, 6, 8); g.fillStyle = '#e3c24e'; g.fillRect(s * 9 - 3, 36, 6, 1.5); }
  g.fillStyle = EN_RED; g.fillRect(-16, 24, 32, 3);
  // aerials along the spine
  g.fillStyle = '#a09c8d'; for (const y of [-40, -28, 50]) g.fillRect(-0.5, y, 1, 6);
}
function drawRotodome(g) {
  g.beginPath(); g.ellipse(0, 0, 26, 26, 0, 0, TAU); fillStroke(g, linGrad(g, -26, 0, 26, 0, ['#383a35', '#88867b', '#5c5d55', '#292b27']), '#0b0c0a', 1);
  g.beginPath(); g.ellipse(0, 0, 19, 19, 0, 0, TAU); g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-26, -3, 52, 6);
  g.fillStyle = '#d3cbb4'; g.fillRect(-26, -1, 8, 2); g.fillRect(18, -1, 8, 2);
}
function drawFlareChute(g) {
  g.beginPath(); g.arc(0, -4, 6, Math.PI, TAU); fillStroke(g, '#d3cbb4', '#5c5d55', 0.6);
  g.strokeStyle = '#a09c8d'; g.lineWidth = 0.6;
  for (const x of [-6, 0, 6]) { g.beginPath(); g.moveTo(x, -4); g.lineTo(0, 5); g.stroke(); }
  g.fillStyle = '#fff6d6'; g.fillRect(-1.5, 4, 3, 3);
}

function buildLanternSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.owl = P(64, 72, drawOwl);
  SPR.lamplighter = P(236, 160, drawLamplighter);
  SPR.rotodome = P(56, 56, drawRotodome);
  SPR.flareChute = P(16, 16, drawFlareChute);
}

// ---------------------------------------------------------------------------
// The Owl: in from behind on radar, guns firing; past you it loops over,
// fires a pair of missiles and dives away to one side.
// ---------------------------------------------------------------------------
const OWL_WARN = 1.6, OWL_CLIMB = 190;
AIR_TYPES.owl = {
  spr: 'owl', hp: 30, r: 18, score: 600, credits: 90, size: 32,
  hull: [[0, -27], [5.5, -14], [29, 7], [30, 13], [13, 28], [0, 29]],
};
// offs: where each comes up, relative to you when it's called
WAVE_TYPES.owl = (w, at) => {
  (w.offs || [0]).forEach((off, i) => at(i * 1.0, () => owlWarn(off, w.tag === false ? null : 'owls')));
};

function owlWarn(off, tag) {
  const G = Game, p = G.player;
  if (G.state !== 'play' || !p.alive) return;
  const x = clamp(p.x + off, 50, W - 50);
  G.owlWarns.push({ x, t: 0, dur: OWL_WARN, tag });
  Sfx.owl();
  if (!G.flags.owlTip) {
    G.flags.owlTip = true;
    G.showNotice('OWL BEHIND YOU', 'A night fighter is climbing in from below', PC.amber);
  }
}

function spawnOwl(x, tag) {
  const G = Game, p = G.player;
  return spawnAir('owl', () => [x, H + 40], {
    ai: owlAI, tag, state: 'climb', vx: 0, vy: -OWL_CLIMB, rot: 0, side: x < p.x ? -1 : 1, fireT: 0.5, burst: 0, burstT: 0, st: 0,
  });
}

function owlAI(e, dt) {
  const G = Game, p = G.player, lit = G.lit > 0 ? LIT_FIRE : 1;
  e.st += dt;
  if (e.state === 'climb') {
    // slide toward a spot just beside you (you can outrun it sideways), and
    // hold the line while it overtakes you, so it doesn't swerve into you
    const tx = p.alive ? clamp(p.x + e.side * 60, 30, W - 30) : e.x;
    const passing = p.alive && Math.abs(e.y - p.y) < 90;
    e.vx += clamp((passing ? 0 : clamp((tx - e.x) * 1.6, -80, 80)) - e.vx, -200 * dt, 200 * dt);
    e.vy = -OWL_CLIMB;
    e.rot = headingOf(e.vx, -OWL_CLIMB);
    // guns from astern while it's behind you
    if (p.alive && G.state === 'play' && e.y > p.y + 50 && e.y < H - 6) owlGuns(e, dt * lit, 3, 1.1);
    if (e.y < 150 || (p.alive && e.y < p.y - 260)) { e.state = 'loop'; e.st = 0; }
  } else if (e.state === 'loop') {
    // half a loop: up and over, coming back down to face you
    const u = clamp(e.st / 0.9, 0, 1);
    e.vy = lerp(-OWL_CLIMB, 40, u); e.vx *= 1 - 2 * dt;
    e.rot = lerp(0, Math.PI * (e.side > 0 ? -1 : 1), u);
    if (u >= 1) {
      e.state = 'attack'; e.st = 0; e.rot = Math.PI;
      if (p.alive && G.state === 'play') for (const s of [-1, 1]) launchMissile(e.x + s * 14, e.y + 10, Math.PI + s * 0.35);
    }
  } else if (e.state === 'attack') {
    e.vy = 40; e.vx = 60 * Math.sin(e.st * 2.2) * e.side;
    e.rot = Math.PI;
    if (p.alive && G.state === 'play' && e.st > 0.9) owlGuns(e, dt * lit, 4, 9);
    if (e.st > 2.4) { e.state = 'exit'; e.st = 0; e.vx = (e.x < W / 2 ? -1 : 1) * 60; }
  } else {
    // away to the side it's nearest, diving under you
    e.vx += (e.x < W / 2 ? -1 : 1) * 260 * dt; e.vy = Math.min(e.vy + 260 * dt, 260);
    e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 3 * dt);
  }
  e.x += e.vx * dt; e.y += e.vy * dt;
  const on = e.x > -20 && e.x < W + 20 && e.y > -20 && e.y < H + 20;
  if (on) e.entered = true;
  if ((e.entered && !on && e.state === 'exit') || e.t > 20) e.dead = true;
}

// a burst of aimed rounds, then a wait
function owlGuns(e, dt, n, wait) {
  if (e.burst > 0) {
    e.burstT -= dt;
    if (e.burstT <= 0) {
      e.burst--; e.burstT = 0.1;
      const ny = e.y + dirY(e.rot) * 22, nx = e.x + dirX(e.rot) * 22;
      eShot(nx, ny, aimFrom(nx, ny) + rand(-0.04, 0.04), 260, SPR.bOrange, 6);
      Sfx.eshot();
    }
  } else {
    e.fireT -= dt;
    if (e.fireT <= 0) { e.burst = n; e.burstT = 0; e.fireT = wait / Game.diff; }
  }
}

// ---------------------------------------------------------------------------
// Parachute flares (the Lamplighter's chutes): they hang and drift, light up
// the ground, and light you up for every gun while you're in one. Shoot them.
// ---------------------------------------------------------------------------
const FLARE_R = 120;
function dropFlare(x, y, vx) {
  Game.flares.push({ x, y, vx, vy: 34, life: 10, hp: 1 });
}
function updateFlares(G, dt) {
  const p = G.player, P = G.pBullets;
  for (let i = G.flares.length - 1; i >= 0; i--) {
    const f = G.flares[i];
    f.life -= dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - 0.5 * dt;
    let shot = false;
    for (let j = P.length - 1; j >= 0; j--) {
      const b = P[j];
      if (dist2(b.x, b.y, f.x, f.y) < 10 * 10) { P[j] = P[P.length - 1]; P.pop(); shot = true; break; }
    }
    if (shot) { hitSpark(f.x, f.y); G.reward(f.x, f.y, 50, 5); }
    if (shot || f.life <= 0 || f.y > H + 40) { G.flares.splice(i, 1); continue; }
    if (p.alive && dist2(p.x, p.y, f.x, f.y) < (FLARE_R * 0.8) ** 2) G.lit = Math.max(G.lit, 0.2);
  }
}
function drawFlares(ctx, G) {
  for (const f of G.flares) {
    const fl = rand(0.85, 1.15), a = clamp(f.life / 1.5, 0, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.drawImage(SPR.glowY.img, f.x - 18 * fl, f.y + 2 - 18 * fl, 36 * fl, 36 * fl);
    ctx.drawImage(SPR.glowW.img, f.x - 7, f.y - 5, 14, 14);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    drawSpr(ctx, SPR.flareChute, f.x, f.y - 4, Math.sin(G.t * 2 + f.x) * 0.15);
  }
}

// ---------------------------------------------------------------------------
// The Lamplighter: four engines, a tail gun, the radar dish on its back and
// two flare chutes. Rounds up the middle meet the tail gun first, then the
// dish; the hull only takes full damage once the dish is gone (the wings
// take half). The dish vectors Owls onto you and lays the flak tight.
// ---------------------------------------------------------------------------
const LAMP_HP = 950, LAMP_DOME_HP = 240, LAMP_TAIL_HP = 130, LAMP_Y = 205, LAMP_SCROLL = 52;

function spawnLamplighter(G) {
  G.boss = {
    impl: LAMPLIGHTER, x: W / 2, y: -180, t: 0, state: 'enter', hp: LAMP_HP, maxHp: LAMP_HP, flash: 0,
    dome: { hp: LAMP_DOME_HP, alive: true, flash: 0, rot: 0, smokeT: 0 },
    tail: { hp: LAMP_TAIL_HP, alive: true, flash: 0, rot: Math.PI, fireT: 2, burst: 0, burstT: 0, muzzle: 0, smokeT: 0 },
    flakT: 3.5, flareT: 5, owlT: 7, fanT: 2.5, side: 1, noBump: true, bump: [112, 40], dyingT: 0, smokeT: 0, ph2: false,
  };
  Sfx.flyby();
}

const LAMPLIGHTER = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    b.dome.flash -= dt; b.tail.flash -= dt; b.tail.muzzle -= dt;
    if (b.dome.alive) b.dome.rot += dt * 1.4;
    if (b.state === 'enter') {
      const u = clamp(b.t / 4.5, 0, 1);
      b.y = lerp(-180, LAMP_Y, easeOutCubic(u));
      if (u >= 1) { b.state = 'fight'; b.t = 0; b.noBump = false; lampEscorts(G); }
    } else if (b.state === 'fight') {
      // the sway's phase is accumulated, so speeding up never jumps her sideways
      b.sway = (b.sway || 0) + dt * 0.3 * (b.ph2 ? 1.35 : 1);
      b.x = W / 2 + 115 * Math.sin(b.sway);
      b.y = LAMP_Y + 14 * Math.sin(b.t * 0.7);
      if (p.alive && G.state === 'play') lampAttacks(b, dt);
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      b.y += 40 * dt; b.x += 26 * dt * Math.sign(b.x - W / 2 || 1);
      if (chance(dt * 16)) explosion(b.x + rand(-100, 100), b.y + rand(-50, 50), rand(20, 40));
      if (b.dyingT <= 0) {
        for (let k = 0; k < 7; k++) explosion(b.x + rand(-110, 110), b.y + rand(-60, 60), rand(34, 60));
        explosion(b.x, b.y, 110);
        G.whiteout = 0.6; G.shake(22);
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    // smoke from what's been shot off, and from the engines once it's burning
    const smoke = (ox, oy, k, big) => {
      if (chance(dt * k)) smokePuff(b.x + ox + rand(-4, 4), b.y + oy, rand(5, big ? 12 : 8), { ground: false, layer: 'high', vy: 90, alpha: 0.5 });
    };
    if (!b.dome.alive) smoke(0, 8, 14, true);
    if (!b.tail.alive) smoke(0, 74, 10);
    if (b.ph2) for (const ex of [LAMP_ENGINES[0], LAMP_ENGINES[3]]) {
      smoke(ex, 10, 12, true);
      if (chance(dt * 6)) FX.add({ kind: 'glow', spr: SPR.glowO, x: b.x + ex, y: b.y + 4, size: rand(8, 13), life: 0.15, alpha: 0.9, layer: 'high' });
    }
  },

  hit(b, x, y, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return false;
    const dx = x - b.x, dy = y - b.y;
    if (b.tail.alive && Math.abs(dx) < 13 && dy > 52 && dy < 92) { lampPartHit(b, b.tail, dmg); return true; }
    if (b.dome.alive && Math.abs(dx) < 26 && dy > -20 && dy < 52) { lampPartHit(b, b.dome, dmg); return true; }
    if ((dx * dx) / (16 * 16) + (dy * dy) / (78 * 78) < 1) { this.damage(b, dmg); return true; }
    if (Math.abs(dx) < 114 && dy > -16 && dy < 14) { this.damage(b, dmg * 0.5); return true; }
    if (Math.abs(dx) < 46 && dy > 54 && dy < 70) { this.damage(b, dmg * 0.5); return true; }
    return false;
  },

  damage(b, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    b.hp -= dmg; b.flash = 0.04;
    if (!b.ph2 && b.hp < b.maxHp * 0.5) {
      b.ph2 = true;
      Game.say('tinker', "Two engines burning! She's coming apart, Lead. Keep on her!", 'chatter');
    }
    if (b.hp <= 0) lampDown(b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.lamplighter, b.x + 44, b.y + 70, 0, 0.86, 0.3, 1, 'shadow');
  },

  draw(ctx, b) {
    const G = Game;
    ctx.globalCompositeOperation = 'lighter';
    for (const ex of LAMP_ENGINES) {
      const fl = rand(0.8, 1.2);
      ctx.drawImage(SPR.glowO.img, b.x + ex - 6 * fl, b.y + 8, 12 * fl, 14 * fl);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.lamplighter, b.x, b.y);
    if (b.flash > 0) drawSpr(ctx, SPR.lamplighter, b.x, b.y, 0, 1, 0.16, 1, 'white');
    // the dish
    const d = b.dome;
    if (d.alive) {
      drawSpr(ctx, SPR.rotodome, b.x, b.y + 8, d.rot);
      if (d.flash > 0) drawSpr(ctx, SPR.rotodome, b.x, b.y + 8, d.rot, 1, 0.7, 1, 'white');
    } else {
      ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 10, 8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5a2116'; ctx.fillRect(b.x - 4, b.y + 5, 8, 6);
    }
    // the tail gun
    const tl = b.tail, tx = b.x, ty = b.y + 74;
    if (tl.alive) {
      drawSpr(ctx, SPR.bossTurret, tx, ty, tl.rot, 0.6);
      if (tl.flash > 0) drawSpr(ctx, SPR.bossTurret, tx, ty, tl.rot, 0.6, 0.7, 1, 'white');
      if (tl.muzzle > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, tx + dirX(tl.rot) * 15 - 8, ty + dirY(tl.rot) * 15 - 8, 16, 16);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else {
      ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.ellipse(tx, ty, 7, 6, 0, 0, TAU); ctx.fill();
    }
    // navigation lamps blink: it isn't trying to hide
    if (Math.floor(G.t * 2) % 2 === 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowR.img, b.x - 118, b.y - 6, 12, 12);
      ctx.drawImage(SPR.glowB.img, b.x + 106, b.y - 6, 12, 12);
      ctx.globalCompositeOperation = 'source-over';
    }
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    if (b.tail.alive) L.push({ ref: b.tail, x: b.x, y: b.y + 74, seek: true });
    if (b.dome.alive) L.push({ ref: b.dome, x: b.x, y: b.y + 8, seek: true });
    L.push({ ref: b, x: b.x, y: b.y - 20, seek: true });
  },
};

function lampPartHit(b, part, dmg) {
  const G = Game;
  part.hp -= dmg; part.flash = 0.05;
  if (part.hp > 0) return;
  part.alive = false;
  if (part === b.dome) {
    explosion(b.x, b.y + 8, 44);
    G.reward(b.x, b.y + 8, 1500, 220);
    b.hp -= 60;
    if (b.hp <= 0) { lampDown(b); return; }
    G.say('tinker', "Her dish is gone! The Owls are flying blind now, Lead!", 'chatter');
    G.say('enemy', 'Lamplighter to all Owls: radar is down! You are on your own!', 'chatter');
  } else {
    explosion(b.x, b.y + 74, 30);
    G.reward(b.x, b.y + 74, 900, 130);
    G.say('control', "Tail gun's out! Now the dish on her back, Kestrel.", 'chatter');
  }
}

function lampDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 2.8; b.hp = 0; b.noBump = true;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 10000, 1500);
  G.objectiveHit('boss');
  G.stats.airKills++;
  G.say('enemy', 'Lamplighter is hit! Lamplighter is going down!', 'chatter');
}

function lampAttacks(b, dt) {
  const G = Game, p = G.player, lit = G.lit > 0 ? LIT_FIRE : 1, sp = (b.ph2 ? 1.25 : 1) * lit;
  // tail gun: aimed bursts of five
  const tl = b.tail;
  if (tl.alive) {
    const tx = b.x, ty = b.y + 74;
    tl.rot = turnToward(tl.rot, aimFrom(tx, ty), 2.6 * dt);
    if (tl.burst > 0) {
      tl.burstT -= dt;
      if (tl.burstT <= 0) {
        tl.burst--; tl.burstT = 0.1; tl.muzzle = 0.05;
        eShot(tx + dirX(tl.rot) * 15, ty + dirY(tl.rot) * 15, tl.rot + rand(-0.04, 0.04), 255, SPR.bOrange, 6);
        Sfx.eshot();
      }
    } else {
      tl.fireT -= dt * sp;
      if (tl.fireT <= 0) { tl.burst = 5; tl.burstT = 0; tl.fireT = rand(1.8, 2.2) / G.diff; }
    }
  }
  // flak from the waist guns: laid tight by the radar, wild once it's gone
  b.flakT -= dt * sp;
  if (b.flakT <= 0) {
    b.flakT = rand(4.2, 5.0) / G.diff;
    const spread = b.dome.alive ? 30 : 90;
    for (const s of [-1, 1]) flakShell(b.x + s * 34, b.y + 20, p.x + s * spread + rand(-12, 12), p.y + rand(-spread, spread) * 0.6, 250, 8);
    Sfx.cannon();
  }
  // flares out of the chutes
  b.flareT -= dt;
  if (b.flareT <= 0) {
    b.flareT = rand(7.5, 8.5);
    for (const s of [-1, 1]) dropFlare(b.x + s * 9, b.y + 44, s * rand(30, 55));
    if (!Game.flags.flareTip) {
      Game.flags.flareTip = true;
      G.later(1.2, () => G.say('tinker', "Flares! Stay out of the light, Lead, or shoot them out. Every gun up here can see you in it.", 'chatter'));
    }
  }
  // the dish vectors Owls in behind you
  if (b.dome.alive) {
    b.owlT -= dt;
    if (b.owlT <= 0) {
      b.owlT = rand(9.5, 11);
      if (!G.air.some(e => e.kind === 'owl' && !e.dead) && !G.owlWarns.length) owlWarn(chance(0.5) ? -60 : 60, null);
    }
  }
  // burning: fans from the waist, one side then the other
  if (b.ph2) {
    b.fanT -= dt * lit;
    if (b.fanT <= 0) {
      b.fanT = 2.4 / G.diff; b.side = -b.side;
      const gx = b.x + b.side * 34, gy = b.y + 20;
      eFan(gx, gy, aimFrom(gx, gy), 5, 0.55, 185, SPR.bPink, 7);
      Sfx.eshot();
    }
  }
}

// its escort, and the transports that keep you in ammunition
function lampEscorts(G) {
  const seq = [
    { type: 'lancer', xs: [140, 460] }, { type: 'cross', left: true, n: 4 }, { type: 'hover', xs: [160, 440], drop: 'repair' },
    { type: 'transport', x: 300, drop: 'ammoMain' }, { type: 'uturn', left: false, n: 5 }, { type: 'sine', x: 300, n: 4 },
    { type: 'transport', x: 200, drop: 'ammoSpecial' },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (!b || b.impl !== LAMPLIGHTER || b.state !== 'fight' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(11, next);
  };
  G.later(6, next);
  G.later(2.5, () => G.say('enemy', 'Lamplighter to all Owls: the intruder is coming for me. Form on me!', 'chatter'));
}

function lanternBar(G) {
  const b = G.boss;
  if (!b || b.impl !== LAMPLIGHTER || b.state === 'dying') return null;
  const hp = Math.max(0, b.hp) + Math.max(0, b.dome.hp) + Math.max(0, b.tail.hp);
  return ['LAMPLIGHTER RADAR PLANE', hp / (LAMP_HP + LAMP_DOME_HP + LAMP_TAIL_HP), b.dome.alive ? 'RADAR ON' : 'RADAR DOWN'];
}

// ---------------------------------------------------------------------------
// Recon: hold a site in the camera frame until the shutter clicks.
// ---------------------------------------------------------------------------
function reconUpdate(G, dt) {
  const p = G.player, cx = p.x, cy = p.y - CAM_AHEAD;
  for (const s of G.recon) {
    s.sy = groundY(s.d);
    if (s.done || s.missed) { s.doneT += dt; continue; }
    if (s.sy > -30 && !G.flags.reconTip && G.state === 'play') {
      G.flags.reconTip = true;
      G.showNotice('RECON SITE', 'Hold it in the camera frame till it clicks', PC.amber);
    }
    if (s.sy > H + 20) {
      s.missed = true; s.doneT = 0;
      if (G.state === 'play') G.showNotice('SITE MISSED', s.name, PC.redHi);
      continue;
    }
    s.inFrame = p.alive && G.state === 'play' && Math.abs(s.x - cx) < CAM_HW && Math.abs(s.sy - cy) < CAM_HH;
    if (s.inFrame) {
      if (s.t === 0) Sfx.ui();
      s.t += dt;
    } else s.t = Math.max(0, s.t - dt * 0.5);
    if (s.t >= RECON_TIME) photograph(G, s);
  }
}

function photograph(G, s) {
  s.done = true; s.doneT = 0;
  G.flashes.push({ x: s.x, d: s.d, t: 0.6 });
  G.whiteout = Math.max(G.whiteout, 0.18);
  Sfx.shutter();
  G.reward(s.x, s.sy, 400, 40);
  const n = G.recon.filter(q => q.done).length;
  G.showNotice('PHOTO TAKEN', `${s.name}  ·  ${n} of ${G.recon.length}`, PC.greenHi);
  G.objectiveHit('recon');
  if (n === 1) G.later(0.8, () => G.say('bram', "That's a picture! Nice and steady. Five more like that, Lead.", 'chatter'));
  if (s.kind === 'tunnel') lanternTunnel(G);
}

// whether or not you got the photo, Kessel Deep knows you were there
function lanternTunnel(G) {
  if (G.flags.tunnelTalk || G.state !== 'play') return;
  G.flags.tunnelTalk = true;
  const got = G.recon.some(s => s.kind === 'tunnel' && s.done);
  G.say('enemy', got
    ? 'Kessel Deep to Command: the intruder has photographed the Ostara! Request Gyrfalcon, urgent!'
    : 'Kessel Deep to Command: the intruder is right over the Ostara! Request Gyrfalcon, urgent!', 'chatter');
  G.later(5.4, () => G.say('enemy', 'Command to Kessel Deep: Gyrfalcon stays at Vossberg. Lamplighter will finish it.', 'chatter'));
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: no shooters at 830-2010, 3350-3940,
// 4750-5420, 7050-7720 or past 10800.
// ---------------------------------------------------------------------------
function placeLantern(m, seed) {
  const R = makeRng(seed ^ 0x3c6ef372);
  const { add, reserve, place, finish } = groundPlacer(m);
  const lulls = [[780, 2010], [3350, 3940], [4750, 5420], [7050, 7720]];
  const quiet = d => lulls.some(([a, b]) => d > a && d < b) || d > 10800;
  const near = (x, d, lo, hi) => clamp(x + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi), 40, W - 40);

  // convoys on the Kessel road, driving south to the line
  const convoy = (d0, kinds, speed = 13) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 50, { road: true, dir: -1, speed, lane: i % 2 ? 5 : -5 }));
  convoy(2500, ['truck', 'tank', 'truck', 'tank']);
  convoy(3150, ['flak', 'truck', 'htank']);
  convoy(4500, ['tank', 'truck', 'tank']);
  convoy(6150, ['htank', 'flak', 'truck', 'tank']);

  // the Ashfield: gun pits by the road and the spur, searchlights
  for (let d = 2100; d < 3400; d += R.range(240, 320)) {
    if (quiet(d)) continue;
    place(R.chance(0.3) ? 'bunker' : 'aa', near(R.chance(0.5) ? m.roadX(d) : m.railX(d), d, 80, 150), d);
  }
  for (const [x, d] of [[60, 2350], [300, 2850], [540, 3300]]) place('slight', x, d, { tag: 'lights' });
  place('sam', 560, 2700);

  // the sidings: wagons on the outer tracks, the engine shed, guns and lights
  const train = (i, a, n) => {
    for (let j = 0, d = a; j < n; j++, d += 74) {
      const kind = R.chance(0.35) ? 'tankcar' : R.chance(0.3) ? 'flatcar' : 'boxcar';
      const x = m.trackX(i, d);
      add(kind, x, d, { tag: 'trains' }); reserve(x, d, 30);
    }
  };
  train(2, 4200, 4); train(1, 4400, 3); train(2, 5250, 4); train(1, 5650, 3); train(2, 6050, 3);
  place('shed', 515, 5000);
  place('wtower', 470, 4400);
  for (const [x, d] of [[230, 4300], [560, 5550], [220, 6350]]) place('slight', x, d, { tag: 'lights' });
  for (const [k, x, d] of [['aa', 480, 4150], ['flak', 210, 4600], ['aa', 470, 5520], ['ftower', 220, 5750], ['flak', 560, 6250], ['aa', 470, 6500]]) {
    if (!quiet(d)) place(k, x, d);
  }
  place('sam', 140, 5900);

  // the hills: rocket trucks, flak, lights round the firing spur
  for (const [x, d] of [[120, 7950], [520, 8650], [180, 9500]]) place('slight', x, d, { tag: 'lights' });
  const hill = [['flak', 7800], ['hailstorm', 8050], ['aa', 8250], ['bunker', 8550], ['hailstorm', 8800], ['flak', 9100], ['aa', 9300], ['hailstorm', 9600], ['bunker', 9800]];
  for (const [k, d] of hill) if (!quiet(d)) place(k, near(m.railX(d), d, 110, 210), d, k === 'hailstorm' ? { trot: Math.PI } : {});
  place('sam', 60, 8400); place('sam', 540, 9250);
  // flak towers up on the ridge, either side of the tunnel
  for (const x of [130, 470]) place('ftower', x, m.ridgeS(x) + 120);
  return finish();
}

// ---------------------------------------------------------------------------
// Script. Briefings in the lulls above; chatter may land mid-fight. Nine Owls
// come up from behind on the way in; more come during the fight.
// ---------------------------------------------------------------------------
function lanternScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- the Ashfield
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. You're over the Ashfield. Six sites are marked on your scope. Fly the camera over each one and hold it there till the shutter clicks.");
  brief(60, 'tinker', "And I'm on the scope tonight, Lead, listening to their radio. If anything's hunting you in the dark, I'll hear it first.");
  wave(1250, { type: 'column', x: 200, n: 4 });
  wave(1600, { type: 'uturn', left: true, n: 5 });
  wave(1900, { type: 'sine', x: 420, n: 5 });
  chat(2050, 'enemy', 'Ashfield control to all posts: intruder over the spur. Lights up! Find him!');
  wave(2200, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(2450, { type: 'cross', left: false, n: 5 });
  brief(2550, 'tinker', "Lead, their night fighters just went up. They call them Owls. They find you on radar and come up from behind. I'll mark them as they come.");
  wave(3200, { type: 'owl', offs: [-60] });
  chat(3250, 'enemy', 'Owl One, contact. Radar lock, closing from astern.');
  wave(3500, { type: 'column', x: 420, n: 4 });
  wave(3750, { type: 'transport', x: 300, drop: 'ammoMain' });

  // --- the Ashfield sidings
  brief(3950, 'varga', "The Ashfield sidings. They've been busy every night this month, and nobody can say with what. Photograph the turntable and the bunkers, and burn any shell trains you find.");
  wave(4700, { type: 'owl', offs: [-70, 70] });
  chat(4900, 'enemy', 'Owl Leader to Lamplighter: we keep losing him in the ground clutter. Request Gyrfalcon.');
  chat(5050, 'enemy', "Lamplighter to Owl Leader: Gyrfalcon is at Vossberg, and he doesn't fly for you. Find the intruder yourself.");
  wave(5000, { type: 'lancer', xs: [180, 420] });
  wave(5300, { type: 'uturn', left: true, n: 5 });
  wave(5600, { type: 'owl', offs: [60] });
  wave(5750, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(5950, { type: 'transport', x: 200, drop: 'ammoSpecial', escorts: true });
  wave(6100, { type: 'hover', xs: [170, 430] });

  // --- the Kessel hills
  brief(6250, 'control', "The spur climbs into the Kessel hills from here and goes underground at Kessel Deep. Whatever they're hiding lives in that tunnel. Get the tunnel mouth on film, Kestrel.");
  wave(7000, { type: 'owl', offs: [-50, 50] });
  wave(7300, { type: 'column', x: 300, n: 5 });
  wave(7550, { type: 'sine', x: 200, n: 5 });
  chat(7700, 'enemy', 'Hailstorm battery, the intruder is over the firing spur. Saturate it!');
  wave(7800, { type: 'lancer', xs: [150, 450] });
  wave(8100, { type: 'owl', offs: [-80, 80] });
  wave(8400, { type: 'hover', xs: [140, 460], drop: 'repair' });
  wave(8700, { type: 'cross', left: true, n: 5 });
  wave(9000, { type: 'vulture', xs: [180, 420] });
  wave(9300, { type: 'owl', offs: [70] });
  wave(9450, { type: 'uturn', left: false, n: 5 });
  S.push({ d: 10150, fn: lanternTunnel });

  // --- over the ridge: the Lamplighter
  brief(10650, 'tinker', "Gyrfalcon again. Whoever he is, they're scared of him. And that big radar return dead ahead is Lamplighter, the plane steering the Owls onto you. Bring it down.");
  S.push({ d: LZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const LANTERN_OBJECTIVES = [
  { id: 'recon', label: 'Photograph the marked sites', bonus: 450, total: LANTERN_SITES.length, need: 4 },
  { id: 'lights', label: 'Shoot out the searchlights', bonus: 150, frac: 0.5 },
  { id: 'trains', label: 'Wreck the shell trains on the sidings', bonus: 250, frac: 0.6 },
  { id: 'owls', label: 'Down the Owl night fighters', bonus: 200, total: 9, frac: 0.5 },
  { id: 'boss', label: 'Bring down the Lamplighter', bonus: 900, hidden: true, total: 1 },
];

const LANTERN_ZONES = [
  [0, 'The Ashfield'], [LZ.SID0 - 300, 'Ashfield sidings'], [LZ.HILLS, 'Kessel hills'], [LZ.DEEP - 200, 'Kessel Deep'], [LZ.DEEP + 500, 'Kessel plateau'],
];

// ---------------------------------------------------------------------------
// Mission hooks (see missions.js)
// ---------------------------------------------------------------------------
function lanternInit(G) {
  G.recon = G.map.sites.map(s => Object.assign({}, s, { t: 0, done: false, missed: false, inFrame: false, doneT: 0, sy: -999 }));
  G.flares = []; G.flashes = [];
}

function lanternUpdate(G, dt) {
  reconUpdate(G, dt);
  updateFlares(G, dt);
  for (let i = G.flashes.length - 1; i >= 0; i--) { G.flashes[i].t -= dt; if (G.flashes[i].t <= 0) G.flashes.splice(i, 1); }
  // what lights the dark: flares and the camera's flash
  G.lights.length = 0;
  for (const f of G.flares) G.lights.push({ x: f.x, y: f.y + 30, r: FLARE_R, a: 0.85 * clamp(f.life / 1.5, 0, 1) });
  for (const f of G.flashes) G.lights.push({ x: f.x, d: f.d, r: 170, a: clamp(f.t / 0.4, 0, 1) });
}

function lanternDrawAir(ctx, G) { drawFlares(ctx, G); }

function lanternJumped(G, d) {
  for (const s of G.recon) if (s.d < d + 300 && !s.done) { s.missed = true; s.doneT = 9; }
  G.owlWarns.length = 0; G.flares.length = 0;
}

function lanternStartBoss(G) {
  G.showBanner('WARNING', 'Radar plane dead ahead', 3, PC.redHi);
  G.targetScroll = LAMP_SCROLL;
  G.owlWarns.length = 0;
  spawnLamplighter(G);
  G.later(1.4, () => G.say('control', "That's Lamplighter! The dish on its back steers the Owls. Shoot out the dish and they're blind, then bring it down.", 'brief'));
}

// Overlays at pixel scale: the camera frame, the marked sites, Owl markers.
function lanternDrawHud(ctx, G) {
  const p = G.player, k = PX, blink = Math.floor(G.t * 4) % 2 === 0;
  const corners = (x0, y0, x1, y1, len, col) => {
    ctx.fillStyle = col;
    for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
      ctx.fillRect(sx > 0 ? x : x - len + 1, y, len, 1);
      ctx.fillRect(x, sy > 0 ? y : y - len + 1, 1, len);
    }
  };
  // marked sites
  let any = false, framing = false;
  for (const s of G.recon) {
    const px = Math.round(s.x * k), py = Math.round(s.sy * k);
    if (py < -20 || py > LH + 20) continue;
    if (s.done) {
      if (s.doneT < 1.6) { corners(px - 11, py - 11, px + 11, py + 11, 5, PC.greenHi); Font.draw(ctx, 'PHOTO', px, py - 21, PC.greenHi, { align: 'center' }); }
      continue;
    }
    if (s.missed) continue;
    any = true;
    if (s.inFrame) framing = true;
    const r = s.inFrame ? 9 : blink ? 12 : 11, col = s.inFrame ? PC.greenHi : PC.amber;
    corners(px - r, py - r, px + r, py + r, 5, col);
    ctx.fillStyle = col; ctx.fillRect(px, py, 1, 1);
    if (!s.inFrame) Font.draw(ctx, `SITE ${s.i + 1}`, px, py - r - 9, col, { align: 'center' });
    if (s.t > 0) {
      ctx.fillStyle = '#383a35'; ctx.fillRect(px - 10, py + r + 3, 21, 2);
      ctx.fillStyle = PC.greenHi; ctx.fillRect(px - 10, py + r + 3, Math.round(21 * clamp(s.t / RECON_TIME, 0, 1)), 2);
    }
  }
  // the camera frame, while there's something to photograph
  if (any && p.alive && G.state === 'play') {
    const cx = p.x * k, cy = (p.y - CAM_AHEAD) * k;
    const x0 = Math.round(cx - CAM_HW * k), x1 = Math.round(cx + CAM_HW * k), y0 = Math.round(cy - CAM_HH * k), y1 = Math.round(cy + CAM_HH * k);
    corners(x0, y0, x1, y1, 6, framing ? PC.greenHi : 'rgba(211,203,180,0.7)');
    if (framing && blink) { ctx.fillStyle = PC.redHi; ctx.fillRect(x0, y1 + 4, 3, 3); Font.draw(ctx, 'REC', x0 + 5, y1 + 3, PC.redHi); }
  }
}

// Owls climbing in from below (any mission): counted down here, then spawned
function tickOwlWarns(G, dt) {
  for (let i = G.owlWarns.length - 1; i >= 0; i--) {
    const w = G.owlWarns[i];
    w.t += dt;
    if (w.t >= w.dur) { G.owlWarns.splice(i, 1); if (G.state === 'play') spawnOwl(w.x, w.tag); }
  }
}

// the warning: the line it will climb, a chevron on the bottom edge and a
// countdown
function drawOwlWarns(ctx, G) {
  const k = PX, blink = Math.floor(G.t * 4) % 2 === 0;
  for (const w of G.owlWarns) {
    const x = clamp(Math.round(w.x * k), 12, LW - 13), y = LH - 30, col = blink ? PC.redHi : PC.yellow;
    const fade = clamp(w.t / 0.25, 0, 1);
    ctx.fillStyle = PC.redHi;
    for (let i = 0; i < 26; i++) { ctx.globalAlpha = fade * 0.8 * (1 - i / 26); ctx.fillRect(x, y - 16 - i * 5, 1, 2); }
    ctx.globalAlpha = 1;
    // pointing up: it's climbing in from below
    ctx.fillStyle = PC.ink;
    for (let r = -1; r < 8; r++) ctx.fillRect(x - Math.max(0, r) - 1, y + r, 3 + Math.max(0, r) * 2, 1);
    ctx.fillStyle = col;
    for (let r = 0; r < 7; r++) ctx.fillRect(x - r, y + r, 1 + r * 2, 1);
    ctx.fillRect(x - 16, LH - 21, 33, 2);
    Font.draw(ctx, 'OWL', x, y - 12, col, { align: 'center' });
    ctx.fillStyle = '#383a35'; ctx.fillRect(x - 8, y - 3, 17, 1);
    ctx.fillStyle = PC.redHi; ctx.fillRect(x - 8, y - 3, Math.round(17 * clamp(1 - w.t / w.dur, 0, 1)), 1);
  }
}
