'use strict';
// ---------------------------------------------------------------------------
// Operation Breakthrough (Act II, mission 12, long haul): close air support
// as the Republic's armor breaks the Kessel line. The end of Act II.
//   The armor. Nine vehicles in line abreast, low on the screen, keeping pace
//     with you all the way: tanks with Holm's infantry riding on the decks.
//     They're hurt only by marked strikes (see friendly.js): anti-tank guns
//     in the wire, Mammoth super-heavy tanks, rocket trucks, bomb runs.
//   The route. The three trench lines of the Kessel belt; the reserve line
//     with its gun pits; open country where the Mammoths counterattack; the
//     ruins of Halden; Grau airfield; and up onto the Kessel heights.
//     Enemy ground units that reach the armor's line are the armor's to deal
//     with: the nearest tank knocks them out (no pay or credit for you).
//   The Warden. The Directorate's new gun, finished on the heights: the
//     Ostara's hypersonic shell (see the shared gun in longguns.js) in a
//     concrete fortress, quicker on the trigger and harder to kill. Armored
//     except while its shutters are open to fire; at two thirds and one third
//     it buttons up and calls its fighters in. Two casemate guns mark the
//     armor, flak towers and a rocket rack look after you.
// Long haul: supply flights, munitions carriers on the road and a parked
// supply column at the field depot keep your racks full.
// ---------------------------------------------------------------------------

const BT = {
  OURS: 1150,                       // our jumping-off trench
  LINE: [2000, 2350, 2700],         // the three lines of the Kessel belt
  RES0: 4200, RES1: 6600,           // the reserve line: gun pits, dug-in Mammoths
  OPEN0: 7400, OPEN1: 11400,        // open country: the counterattack
  TOWN0: 12500, TOWN1: 15000,       // the ruins of Halden
  FIELD0: 15950, FIELD1: 19000,     // Grau airfield
  HILLS0: 20000,                    // the Kessel heights
  WARDEN: 26000,                    // the siege gun's fortress
  GEN_END: 30000,
  RWX: 450,                         // the runway's centreline
};
BT.BOSS = BT.WARDEN - 610;   // the scroll eases to a stop with the fortress about a third down

// where the armor drives, on screen: [x, y]
const BT_SLOTS = [[80, 610], [160, 660], [235, 600], [310, 655], [385, 605], [460, 660], [530, 610], [200, 712], [420, 714]];
const BT_ARMOR = ['rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtank', 'rtruck', 'rtruck'];

const BT_STOPS = [
  [-1e9, [84, 90, 56]],
  [BT.LINE[0] - 300, [88, 84, 58]],
  [BT.RES1, [84, 84, 56]],
  [BT.OPEN0 + 200, [82, 90, 56]],
  [BT.TOWN0, [90, 88, 66]],
  [BT.FIELD0, [84, 90, 60]],
  [BT.HILLS0, [96, 90, 66]],
  [BT.WARDEN - 600, [104, 98, 76]],
  [1e9, [100, 96, 76]],
];
const BT_TREES = [['#25311c', '#3b4a2a'], ['#2a3a20', '#46572f'], ['#1f2a17', '#344326'], ['#303f22', '#4e5f33']];

// ---------------------------------------------------------------------------
function generateBreakthrough(seed) {
  const R = makeRng(seed ^ 0x6a09e667);
  const m = { seed, stops: BT_STOPS, paint: paintBreakthrough };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;

  // the Kessel road: wanders north, keeps west of the runway, and climbs the
  // heights in long bends to the fortress gate
  const wander = d => 300 + 120 * Math.sin(d * 0.0009 + p0) + 30 * Math.sin(d * 0.0029 + p1);
  const field = d => smooth(BT.FIELD0 - 300, BT.FIELD0, d) * (1 - smooth(BT.FIELD1, BT.FIELD1 + 300, d));
  const gate = d => smooth(BT.WARDEN - 700, BT.WARDEN - 200, d);
  m.roadX = d => lerp(lerp(wander(d), 190 + 40 * Math.sin(d * 0.002 + p2), field(d)), 300, gate(d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = BT.WARDEN - 80;
  m.onRoad = (x, d, r) => d < m.road1 && Math.abs(x - m.roadX(d)) < 15 + r;
  m.onWater = () => false;
  // Halden's cross streets
  m.streets = [BT.TOWN0 + 620, BT.TOWN0 + 1500];

  // trenches: ours, the three lines of the belt, and the reserve line
  const zig = (d0, amp, step, ph) => {
    const pts = [];
    for (let x = -50, i = 0; x <= 650; x += step, i++) pts.push([x, d0 + (i % 2 ? amp : -amp) + 6 * Math.sin(x * 0.04 + ph)]);
    return pts;
  };
  m.trenches = [{ pts: zig(BT.OURS, 13, 42, p0), ours: true }, ...BT.LINE.map((d, i) => ({ pts: zig(d, 14 + i, 38 + i * 4, p1 + i) })), { pts: zig(BT.RES1 - 160, 15, 44, p2) }];
  m.wire = m.trenches.map(t => t.pts.map(([x, d]) => [x, d + (t.ours ? 42 : -44)]));
  m.comms = [];
  for (const t of m.trenches.slice(1, 4)) {
    const d0 = t.pts[0][1];
    for (let k = 0; k < 3; k++) {
      const x0 = R.range(60, 540), pts = [];
      for (let j = 0; j <= 5; j++) pts.push([x0 + (j % 2 ? 12 : -12), d0 + j * 32]);
      m.comms.push(pts);
    }
  }

  // shell holes: the barrage fell on the belt; a scatter everywhere else
  m.craters = [];
  const crater = (x, d, r) => { if (!m.onRoad(x, d, r)) m.craters.push({ x, d, r }); };
  for (let i = 0; i < 140; i++) crater(R.range(-20, 620), R.range(BT.OURS + 80, BT.LINE[2] + 160), R.range(6, 22));
  for (let i = 0; i < 50; i++) crater(R.range(-20, 620), R.range(BT.RES0, BT.RES1), R.range(5, 14));
  for (let d = 0; d < BT.GEN_END; d += R.range(80, 170)) crater(R.range(-20, 620), d, R.range(4, 11));
  m.craters.sort((a, b) => a.d - b.d);

  // Halden: ruins along the main road and the cross streets
  m.houses = [];
  const houseOk = (x, d, w, h) => !m.onRoad(x, d, Math.max(w, h) / 2 + 6) && m.streets.every(s => Math.abs(d - s) > h / 2 + 16) &&
    m.houses.every(o => Math.abs(o.x - x) > (o.w + w) / 2 + 4 || Math.abs(o.d - d) > (o.h + h) / 2 + 4);
  for (let d = BT.TOWN0 + 40; d < BT.TOWN1 - 40; d += R.range(30, 46)) {
    for (let k = 0; k < 5; k++) {
      const w = R.range(22, 40), h = R.range(18, 30), x = R.range(10, W - 10);
      if (houseOk(x, d, w, h)) m.houses.push({ x, d: d + R.range(-6, 6), w, h, a: R.range(-0.08, 0.08), roof: R.pick(ROOFS), ruin: R.chance(0.7) });
    }
  }
  const inHouse = (x, d, r) => m.houses.some(o => Math.abs(o.x - x) < o.w / 2 + r && Math.abs(o.d - d) < o.h / 2 + r);

  // Grau airfield: a runway, a taxiway, earth revetments for the parked jets
  m.runway = { x: BT.RWX, d0: BT.FIELD0 + 300, d1: BT.FIELD1 - 300, hw: 24 };
  m.taxi = BT.RWX - 64;
  m.revets = [];
  for (let d = m.runway.d0 + 150; d < m.runway.d1 - 100; d += 300) m.revets.push({ x: m.taxi - 70, d }, { x: BT.RWX + 92, d: d + 150 });
  const onField = (x, d, r) => d > m.runway.d0 - 30 - r && d < m.runway.d1 + 30 + r && x > m.taxi - 12 - r && x < BT.RWX + m.runway.hw + 8 + r;

  // the Kessel heights: rocky shoulders either side of the road, and the
  // fortress on the crest
  m.hills = [];
  const hillOk = (x, d, r) => {
    for (const dd of [-r, 0, r]) if (m.onRoad(x, d + dd, r + 26)) return false;
    if (d + r > BT.WARDEN - 160) return false;
    return m.hills.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 20) ** 2);
  };
  for (let d = BT.HILLS0; d < BT.WARDEN - 200; d += R.range(140, 240)) {
    for (let t = 0; t < 8; t++) {
      const r = R.range(40, 86), x = R.chance(0.5) ? R.range(-40, 200) : R.range(400, 640);
      if (hillOk(x, d, r)) { m.hills.push(makeBlob(R, x, d, r, 14, 0.8)); break; }
    }
  }
  const inHill = (x, d, r) => m.hills.some(o => dist2(o.x, o.d, x, d) < (o.r * 0.95 + r) ** 2);
  m.inHill = inHill;
  m.fort = { d0: BT.WARDEN - 120, d1: BT.WARDEN + 170 };
  m.reserved = (x, d, r) => inHouse(x, d, r) || onField(x, d, r) || inHill(x, d, r) || (d > m.fort.d0 - r && d < m.fort.d1 + r);

  // fields, woods and stumps
  const fieldOk = (x, d, r) => !m.onRoad(x, d, r + 8) && !m.reserved(x, d, r) && !(d > BT.OURS - 100 && d < BT.LINE[2] + 200) && !(d > BT.HILLS0 - 100);
  m.fields = [...makeFields(R, 0, BT.OURS - 120, fieldOk, 0.8), ...makeFields(R, BT.RES0, BT.RES1, fieldOk, 0.35),
    ...makeFields(R, BT.OPEN0, BT.OPEN1, fieldOk, 1), ...makeFields(R, BT.TOWN1, BT.FIELD0 + 200, fieldOk, 0.8), ...makeFields(R, BT.FIELD0, BT.FIELD1, fieldOk, 0.5)];
  const battle = d => d > BT.OURS - 60 && d < BT.LINE[2] + 160;
  const blocked = (x, d, r) => m.onRoad(x, d, r + 3) || m.reserved(x, d, r + 2) || m.fields.some(f => dist2(f.x, f.d, x, d) < (f.rad * 0.7) ** 2);
  m.trees = []; m.rocks = [];
  for (let d = 0; d < BT.GEN_END; d += R.range(26, 58)) {
    if (battle(d) || (d > BT.TOWN0 && d < BT.TOWN1)) { if (R.chance(0.6)) { const x = R.range(0, W); if (!blocked(x, d, 3)) m.rocks.push({ x, d, r: R.range(1.5, 3) }); } continue; }
    const hills = d > BT.HILLS0;
    const cx = R.range(-30, W + 30), rad = hills ? R.range(10, 26) : R.range(18, 54);
    for (let i = 0, n = Math.round(rad * (hills ? 0.16 : 0.22)); i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad;
      const x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3.5, 7);
      if (!blocked(x, dd, r) && !battle(dd)) m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  m.rocks.sort((a, b) => a.d - b.d);
  return m;
}

function paintBreakthrough(g, c) {
  const { m, d0, d1, near, X0, X1 } = c;
  g.lineJoin = 'round';
  const poly = pts => { const p = new Path2D(); pts.forEach(([x, d], i) => (i ? p.lineTo(x, -d) : p.moveTo(x, -d))); return p; };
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
  // the bombarded belt, churned to mud
  if (d1 > BT.OURS && d0 < BT.LINE[2] + 220) {
    const a = BT.OURS + 40, b = BT.LINE[2] + 200;
    const gr = g.createLinearGradient(0, -a, 0, -b);
    gr.addColorStop(0, 'rgba(42,32,24,0)'); gr.addColorStop(0.12, 'rgba(42,32,24,0.38)'); gr.addColorStop(0.88, 'rgba(42,32,24,0.38)'); gr.addColorStop(1, 'rgba(42,32,24,0)');
    g.fillStyle = gr; g.fillRect(X0, -b, X1 - X0, b - a);
  }
  paintCraters(g, m.craters, d0, d1);

  // the airfield
  const rw = m.runway;
  if (d1 > rw.d0 - 80 && d0 < rw.d1 + 80) {
    g.fillStyle = '#5c5d55'; g.fillRect(rw.x - rw.hw - 3, -rw.d1, rw.hw * 2 + 6, rw.d1 - rw.d0);
    g.fillStyle = '#4a4c46'; g.fillRect(rw.x - rw.hw, -rw.d1, rw.hw * 2, rw.d1 - rw.d0);
    g.fillStyle = '#c9c0a6';
    for (let d = rw.d0 + 40; d < rw.d1 - 40; d += 50) g.fillRect(rw.x - 1.5, -d - 16, 3, 16);
    for (const end of [rw.d0 + 8, rw.d1 - 22]) for (let k = -18; k <= 14; k += 8) g.fillRect(rw.x + k, -end - 14, 4, 14);
    g.fillStyle = '#56574f'; g.fillRect(m.taxi - 9, -rw.d1 + 40, 18, rw.d1 - rw.d0 - 80);
    for (let d = rw.d0 + 120; d < rw.d1 - 60; d += 600) g.fillRect(m.taxi, -d - 9, rw.x - m.taxi, 18);
    // bomb craters on the runway from last night's raid
    const r = makeRng(hashSeed(m.seed, c.k, 31));
    for (let i = 0; i < 4; i++) {
      const d = r.range(Math.max(d0, rw.d0), Math.min(d1, rw.d1)), x = rw.x + r.range(-16, 16);
      g.fillStyle = 'rgba(125,95,63,0.6)'; g.beginPath(); g.arc(x, -d, 9, 0, TAU); g.fill();
      g.fillStyle = '#2a2018'; g.beginPath(); g.arc(x, -d, 6, 0, TAU); g.fill();
    }
    // earth revetments: horseshoes open to the taxiway
    for (const v of m.revets) {
      if (!near(v.d, 40)) continue;
      const open = v.x < rw.x ? 1 : -1;
      g.save(); g.translate(v.x, -v.d);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 9; g.beginPath(); g.arc(3, 4, 26, open > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, open > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
      g.strokeStyle = '#664c34'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 26, open > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, open > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
      g.strokeStyle = '#7d5f3f'; g.lineWidth = 3; g.stroke();
      g.restore();
    }
  }

  // roads: the Kessel road and Halden's cross streets
  const rp = northLine(m.roadX, m.road0, m.road1, d0, d1, 16);
  if (rp) {
    g.lineCap = 'butt';
    g.strokeStyle = '#5a4e3a'; g.lineWidth = 26; g.stroke(rp);
    g.strokeStyle = '#47402f'; g.lineWidth = 20; g.stroke(rp);
    g.save(); g.setLineDash([3, 9]); g.strokeStyle = 'rgba(42,32,24,0.55)'; g.lineWidth = 2; g.translate(-5, 0); g.stroke(rp); g.translate(10, 0); g.stroke(rp); g.restore();
  }
  for (const s of m.streets) {
    if (!near(s, 20)) continue;
    g.fillStyle = '#5a4e3a'; g.fillRect(X0, -s - 12, X1 - X0, 24);
    g.fillStyle = '#47402f'; g.fillRect(X0, -s - 9, X1 - X0, 18);
  }

  // trenches, saps and wire, gapped where the road goes through
  g.lineCap = 'round';
  for (const cp of m.comms) {
    if (!cp.some(([, d]) => near(d, 30))) continue;
    const p = poly(cp);
    g.strokeStyle = '#1b1712'; g.lineWidth = 8; g.stroke(p);
    g.strokeStyle = '#3b2d21'; g.lineWidth = 3; g.stroke(p);
  }
  for (const t of m.trenches) {
    if (!t.pts.some(([, d]) => near(d, 40))) continue;
    const p = gapped(t.pts);
    g.lineCap = 'butt';
    g.save(); g.translate(0, t.ours ? -6 : 6); g.strokeStyle = t.ours ? '#8c935a' : '#7d5f3f'; g.lineWidth = 6; g.stroke(p); g.restore();
    g.strokeStyle = '#1b1712'; g.lineWidth = 11; g.stroke(p);
    g.strokeStyle = '#3b2d21'; g.lineWidth = 5; g.stroke(p);
    g.save(); g.setLineDash([2, 3]); g.strokeStyle = 'rgba(160,140,100,0.45)'; g.lineWidth = 2; g.stroke(p); g.restore();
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

  paintHouses(g, m.houses, near);

  // the heights
  for (const h of m.hills) {
    if (!near(h.d, h.r * 1.3)) continue;
    g.save(); g.translate(8, 10); blobPath(g, h, 1.05); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fill(); g.restore();
    blobPath(g, h, 1.05); g.fillStyle = '#4f3b2a'; g.fill();
    blobPath(g, h, 0.92); g.fillStyle = '#6b5a40'; g.fill();
    blobPath(g, h, 0.8); g.fillStyle = '#7d6a4c'; g.fill();
    blobPath(g, h, 0.55); g.fillStyle = '#8a7a58'; g.fill();
  }
  // the fortress crest: a concrete apron cut into the hill, trenches round it
  if (d1 > m.fort.d0 - 40 && d0 < m.fort.d1 + 40) {
    const y0 = -m.fort.d1, y1 = -m.fort.d0;
    g.fillStyle = '#5a4430'; g.fillRect(X0, y0 - 20, X1 - X0, y1 - y0 + 40);
    g.fillStyle = '#717068'; g.beginPath(); g.roundRect(30, -(BT.WARDEN + 120), 540, 200, 20); g.fill();
    g.fillStyle = '#5c5d55'; g.beginPath(); g.roundRect(42, -(BT.WARDEN + 108), 516, 176, 16); g.fill();
    g.strokeStyle = 'rgba(14,15,13,0.25)'; g.lineWidth = 1;
    for (let x = 60; x < 560; x += 40) { g.beginPath(); g.moveTo(x, -(BT.WARDEN + 108)); g.lineTo(x, -(BT.WARDEN - 68)); g.stroke(); }
    // the gun's blast scar fanning out down the slope
    const gr = g.createRadialGradient(300, -(BT.WARDEN - 40), 10, 300, -(BT.WARDEN - 40), 180);
    gr.addColorStop(0, 'rgba(27,29,26,0.55)'); gr.addColorStop(1, 'rgba(27,29,26,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(300, -(BT.WARDEN - 40)); g.arc(300, -(BT.WARDEN - 40), 180, Math.PI * 0.2, Math.PI * 0.8); g.closePath(); g.fill();
    const p = poly([[-20, BT.WARDEN - 90], [80, BT.WARDEN - 110], [180, BT.WARDEN - 96], [260, BT.WARDEN - 112], [340, BT.WARDEN - 112], [420, BT.WARDEN - 96], [520, BT.WARDEN - 110], [620, BT.WARDEN - 90]]);
    g.lineCap = 'butt';
    g.strokeStyle = '#1b1712'; g.lineWidth = 10; g.stroke(p);
    g.strokeStyle = '#3b2d21'; g.lineWidth = 4; g.stroke(p);
  }

  // stumps, then trees
  const j0 = lowerBound(m.rocks, d0 - 10);
  for (let i = j0; i < m.rocks.length && m.rocks[i].d < d1 + 10; i++) {
    const rk = m.rocks[i], x = rk.x, y = -rk.d;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 1, rk.r * 2, rk.r * 2);
    g.fillStyle = '#2a2018'; g.fillRect(x - rk.r, y - rk.r, rk.r * 2, rk.r * 2);
    g.fillStyle = '#664c34'; g.fillRect(x - rk.r + 0.5, y - rk.r + 0.5, rk.r, rk.r);
  }
  paintTrees(g, m.trees, d0, d1, BT_TREES);
  return null;
}

// ---------------------------------------------------------------------------
// Art: the anti-tank gun, the Mammoth, and the Warden
// ---------------------------------------------------------------------------
function drawAtPit(g) {
  drawSandbags(g, 14, 11);
  g.fillStyle = '#2a2018'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
  g.fillStyle = 'rgba(76,90,50,0.8)'; g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, -10); g.lineTo(9, -2); g.lineTo(-9, -4); g.closePath(); g.fill();
}
function drawAtGun(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-1.4, -26, 2.8, 22);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2.2, -28, 4.4, 3);
  polyS(g, [[-8, -6], [8, -6], [7, -1], [-7, -1]]); fillStroke(g, '#4c5433', '#14150f', 0.7);
  both(s => { g.beginPath(); g.moveTo(s * 2, 0); g.lineTo(s * 8, 10); g.strokeStyle = '#3d4329'; g.lineWidth = 2; g.stroke(); });
  g.fillStyle = EN_RED; g.fillRect(-7, -4, 14, 1.5);
}
function drawMammoth(g) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 15 : -25, -34, 10, 68, 2); fillStroke(g, '#1b1d1a', '#0b0c0a', 0.8);
    for (let y = -32; y < 34; y += 4) { g.beginPath(); g.moveTo(s * 15.6, y); g.lineTo(s * 24.4, y); g.strokeStyle = '#383a35'; g.lineWidth = 1.8; g.stroke(); }
    g.beginPath(); g.roundRect(s > 0 ? 13 : -15, -28, 2, 56, 1); fillStroke(g, '#3d4329', null);
  });
  polyS(g, [[-15, -32], [15, -32], [17, -24], [17, 30], [13, 34], [-13, 34], [-17, 30], [-17, -24]]);
  fillStroke(g, linGrad(g, -17, 0, 17, 0, ['#2a2d22', '#545c3a', '#5c6640', '#3d4329', '#232519']), '#0b0c0a', 1.1);
  g.fillStyle = 'rgba(102,76,52,0.5)';
  for (const [x, y, rx, ry] of [[-8, -20, 6, 8], [9, 4, 6, 7], [-6, 22, 7, 5]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.4, 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 5; i++) g.fillRect(-12, 22 + i * 2.2, 24, 1);
  g.fillStyle = '#383a35'; g.fillRect(-10, 26, 7, 5); g.fillRect(3, 26, 7, 5);
  g.fillStyle = EN_RED; g.fillRect(-17, -8, 34, 3);
}
function drawMammothTurret(g) {
  // a very long gun with a muzzle brake, a cast turret, a cupola
  polyS(g, [[-2.6, -18], [2.6, -18], [2.4, -60], [-2.4, -60]]);
  fillStroke(g, linGrad(g, -3, 0, 3, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 0.8);
  g.beginPath(); g.roundRect(-4.2, -68, 8.4, 9, 1.5); fillStroke(g, '#383a35', '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d'; g.fillRect(-1.4, -68, 2.8, 2);
  g.beginPath(); g.moveTo(-14, -14); g.lineTo(14, -14); g.quadraticCurveTo(18, 2, 14, 18); g.lineTo(-14, 18); g.quadraticCurveTo(-18, 2, -14, -14); g.closePath();
  fillStroke(g, linGrad(g, -16, 0, 16, 0, ['#2a2d22', '#5c6640', '#3d4329']), '#0b0c0a', 1);
  g.beginPath(); g.arc(6, 6, 5, 0, TAU); fillStroke(g, '#3d4329', '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d'; g.fillRect(4, 5, 4, 2);
  g.fillStyle = EN_RED; g.fillRect(-14, 12, 28, 2.4);
}
// the Warden's casemate, embrasure facing south (down the sprite)
function drawWarden(g) {
  polyS(g, [[-78, -50], [78, -50], [84, -30], [84, 30], [56, 52], [-56, 52], [-84, 30], [-84, -30]]);
  fillStroke(g, linGrad(g, 0, -50, 0, 52, ['#88867b', '#717068', '#5c5d55', '#4a4c46']), '#1b1d1a', 1.4);
  polyS(g, [[-70, -42], [70, -42], [74, -26], [74, 24], [50, 42], [-50, 42], [-74, 24], [-74, -26]]);
  fillStroke(g, linGrad(g, -74, 0, 74, 0, ['#5c5d55', '#7a786e', '#6c6b63', '#4f4e48']), null);
  // camouflage paint, form-board seams, a red band
  g.fillStyle = 'rgba(76,90,50,0.45)';
  for (const [x, y, rx, ry] of [[-44, -22, 16, 10], [30, -28, 18, 8], [50, 10, 12, 12], [-30, 18, 14, 9]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(14,15,13,0.25)'; g.lineWidth = 1;
  for (let x = -64; x <= 64; x += 16) { g.beginPath(); g.moveTo(x, -42); g.lineTo(x, 40); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-74, -12, 148, 4);
  // vents and an observation cupola
  for (const x of [-56, -40, 40, 56]) { g.fillStyle = '#1b1d1a'; g.fillRect(x - 4, -36, 8, 6); g.fillStyle = '#383a35'; g.fillRect(x - 3, -35, 6, 2); }
  g.beginPath(); g.arc(-58, 20, 9, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-63, 22, 10, 2);
  // the embrasure: a wide notch in the south face for the gun to swing in
  g.beginPath(); WARDEN_NOTCH.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
  fillStroke(g, '#0e0f0d', '#1b1d1a', 1);
}
function drawWardenBarrel(g) {
  g.beginPath(); g.roundRect(-13, -14, 26, 34, 4); fillStroke(g, linGrad(g, -13, 0, 13, 0, ['#292b27', '#717068', '#383a35']), '#0b0c0a', 1);
  polyS(g, [[-8, -14], [8, -14], [6, -132], [-6, -132]]);
  fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#1b1d1a', '#5c5d55', '#88867b', '#383a35', '#0e0f0d']), '#0b0c0a', 1);
  g.fillStyle = '#292b27'; for (const y of [-30, -62, -98]) g.fillRect(-8, y, 16, 3);
  g.beginPath(); g.roundRect(-10, -148, 20, 18, 3); fillStroke(g, '#383a35', '#0b0c0a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-3.5, -148, 7, 4);
  for (const s of [-1, 1]) { g.fillStyle = '#0e0f0d'; g.fillRect(s * 10 - (s > 0 ? 0 : 3), -144, 3, 8); }
}
function drawCasemate(g) {
  polyS(g, [[-20, -16], [20, -16], [24, 0], [18, 18], [-18, 18], [-24, 0]]);
  fillStroke(g, linGrad(g, 0, -16, 0, 18, ['#88867b', '#5c5d55']), '#1b1d1a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-9, 8, 18, 10);
  g.fillStyle = EN_RED; g.fillRect(-20, -6, 40, 2.4);
}
function drawRackPad(g) {
  g.beginPath(); g.roundRect(-20, -18, 40, 36, 4); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#717068', '#4f4e48']), '#1b1d1a', 1);
  g.fillStyle = '#383a35'; g.fillRect(-16, -14, 32, 2);
}

function buildBreakthroughSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.atPit = P(32, 30, drawAtPit);
  SPR.atGun = P(20, 60, drawAtGun);
  SPR.mammoth = P(54, 72, drawMammoth);
  SPR.mammothTurret = P(40, 140, drawMammothTurret);
  SPR.warden = P(172, 108, drawWarden);
  SPR.wardenBarrel = P(30, 300, drawWardenBarrel, { steps: 256 });   // fine steps: it tracks you smoothly
  SPR.casemate = P(52, 40, drawCasemate);
  SPR.rackPad = P(44, 40, drawRackPad);
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
const WARDEN = {
  HP: 1050, CASE: 180, FLAK: 150, RACK: 130,
  PIVOT: 22, LEN: 148,  // the barrel's pivot below the fortress centre, and its length to the muzzle
  LANE_HW: 22, KILL_R: 18, HALF: 0.54, SPEED: 3000,
  SHOCK: 48,            // the shockwave (x difficulty); the Ostara's is 40
  LOCK: 0.55, FIRE: 1.6,   // quicker than the Ostara (0.8 and 2.2)
  TRAVERSE: 0.9,        // how far the barrel swings either side of straight down
  BUTTON: [0.67, 0.33], // it buttons up and calls its fighters at these fractions of its strength
};
WARDEN.APEX = railApex(WARDEN);
const WARDEN_QUICK = Object.assign({}, WARDEN, { LOCK: 0.4, FIRE: 1.15 });   // the follow-up round, once it's burning
const WARDEN_NOTCH = [[-54, 52], [-15, 14], [15, 14], [54, 52]];
Object.assign(GROUND_TYPES, {
  atgun: { spr: 'atPit', turret: 'atGun', hp: 34, r: 14, score: 900, credits: 110, size: 22, sh: 2, update: updateAtGun },
  mammoth: { spr: 'mammoth', turret: 'mammothTurret', hp: 240, rect: [24, 34], score: 3000, credits: 300, size: 46, sh: 3, wreck: 36, update: updateMammoth },
  warden: { spr: null, hp: WARDEN.HP, rect: [76, 46], score: 15000, credits: 2400, size: 80, update: updateWarden, onKill: wardenDown },
  wcase: { spr: 'casemate', turret: 'htankTurret', hp: WARDEN.CASE, rect: [22, 16], score: 1500, credits: 200, size: 32, sh: 3, update: updateWardenCase },
  wflak: { spr: 'ftower', turret: 'flakTurret', hp: WARDEN.FLAK, rect: [21, 21], score: 1200, credits: 160, size: 32, sh: 6, update: updateWardenFlak },
  wrack: { spr: 'rackPad', turret: 'howlerRack', hp: WARDEN.RACK, rect: [20, 18], score: 1200, credits: 160, size: 30, sh: 3, update: updateWardenRack },
});
for (const k of ['warden', 'wcase', 'wflak', 'wrack']) BOSS_PARTS.add(k);

// The heavy guns (Mammoths, the Warden's casemates) are too tough to kill in
// the time a marker gives you, so a hard enough hit while one is laying its
// gun spoils the shot: `need` damage since the marker went up.
function spoilCheck(o, need) {
  if (!o.strike || o.strike.done) return false;
  if (o.aimHp === undefined) o.aimHp = o.hp;
  if (o.aimHp - o.hp < need) return false;
  const G = Game, [x, y] = friendXY(o.strike.target);
  o.strike.done = true; o.strike = null; o.aimHp = undefined;
  scorePop(o.sx, o.sy - 30, 'AIM SPOILED', PC.greenHi);
  G.reward(x, y, 150, 20);
  G.stats.saves = (G.stats.saves || 0) + 1;
  return true;
}
const spoilBar = (ctx, o, need) => {
  // how close the shot is to being spoiled, under the gun
  if (!o.strike || o.strike.done || o.aimHp === undefined) return;
  const u = clamp((o.aimHp - o.hp) / need, 0, 1), w = 30, y = o.sy + 26;
  ctx.fillStyle = PC.ink; ctx.fillRect(o.sx - w / 2 - 1, y - 1, w + 2, 4);
  ctx.fillStyle = PC.dark; ctx.fillRect(o.sx - w / 2, y, w, 2);
  ctx.fillStyle = PC.greenHi; ctx.fillRect(o.sx - w / 2, y, w * u, 2);
};
const MAMMOTH_SPOIL = 110, CASE_SPOIL = 80;

// An anti-tank gun: ranges on a tank, two rounds, both have to hit.
function updateAtGun(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.8 * dt);
    return false;
  }
  o.strike = null;
  if (o.sy < 40 || o.sy > H - 260 || G.state !== 'play') return false;
  o.cd = (o.cd === undefined ? rand(0.5, 1.8) : o.cd) - dt;
  if (o.cd <= 0) {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: 480, maxY: H - 40, near: true });
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.1, dur: 3.4 });
      o.cd = rand(6.5, 8);
      if (!G.flags.atTalk) { G.flags.atTalk = true; G.say('enemy', 'Anti-tank guns, enemy armor in the wire! Fire at will!', 'chatter'); }
    } else o.cd = 1;
  }
  return false;
}

// The Mammoth: a super-heavy tank. Every so often it marks one of ours for
// its main gun; the rest of the time it fights you, with heavy shells and a
// coaxial gun. Some roll south to meet the armor; some sit dug in.
function updateMammoth(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.advance && G.state === 'play' && o.sy > -60 && o.sy < 330) {
    o.d -= 22 * dt; o.sy = groundY(o.d);
    if (chance(dt * 8)) FX.add({ kind: 'smoke', x: o.sx + rand(-14, 14), y: o.sy - 34, size: 5, grow: 14, life: 1, alpha: 0.3, ground: true, layer: 'ground' });
  }
  if (o.strike && !o.strike.done) {
    if (spoilCheck(o, MAMMOTH_SPOIL)) { o.scd = rand(7, 9); return false; }
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.1 * dt);
    return false;
  }
  o.strike = null; o.aimHp = undefined;
  if (o.sy < 30 || o.sy > H - 200 || G.state !== 'play' || !p.alive) return false;
  o.scd = (o.scd === undefined ? rand(2, 4) : o.scd) - dt;
  if (o.scd <= 0) {
    // Act V's (noMark) only ever fight you
    const t = o.noMark ? null : pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: Math.max(480, o.sy + 80), maxY: H - 40 });
    o.scd = t ? rand(11, 13) : 1.5;
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL, dur: 5 });
      o.aimHp = o.hp;
      if (!G.flags.mammothTalk) { G.flags.mammothTalk = true; G.say('holm', "That's a Mammoth laying its gun on one of ours! Hit it hard, Kestrel, and spoil its aim!", 'chatter'); }
      return false;
    }
  }
  const aim = headingOf(p.x - o.sx, p.y - o.sy);
  o.trot = turnToward(o.trot, aim, 0.9 * dt);
  if (o.sy > p.y - 60) return false;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.2, mx = o.sx + dirX(o.trot) * 60, my = o.sy + dirY(o.trot) * 60;
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) { o.burst--; o.burstT = 0.32; o.muzzle = 0.12; eShot(mx, my, o.trot, 165, SPR.bRed, 12, 7); Sfx.cannon(); G.shake(2); }
  } else if (o.fireT <= 0 && aligned) { o.burst = 2; o.burstT = 0; o.fireT = rand(3.8, 4.6) / G.diff; }
  o.mgT = (o.mgT === undefined ? 1.5 : o.mgT) - dt;
  if (o.mgT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.4) {
    o.mgT = rand(2.4, 3.0) / G.diff;
    const cx = o.sx + dirX(o.trot) * 18 + dirY(o.trot) * 6, cy = o.sy + dirY(o.trot) * 18 - dirX(o.trot) * 6;
    eFan(cx, cy, o.trot, 3, 0.16, 230, SPR.bOrange, 5);
    Sfx.eshot();
  }
  return false;
}

// ---------------------------------------------------------------------------
// The armor: line abreast, low on the screen, keeping pace with the camera
// ---------------------------------------------------------------------------
function armorUpdate(G, dt) {
  for (const f of G.friends) {
    if (!f.armor || f.dead) continue;
    f.roll = Math.max(0, f.roll - dt * 70);   // rolling up into line at the start
    const [sx, sy] = BT_SLOTS[f.slot];
    const x = sx + 16 * Math.sin(G.t * 0.25 + f.ph), y = sy + f.roll + 6 * Math.sin(G.t * 0.4 + f.ph * 2);
    const nd = G.cam + H - y, vx = (x - f.x) / Math.max(dt, 1e-3);
    f.x = x; f.d = nd; f.sx = x; f.sy = y;
    f.rot = clamp(vx * 0.01, -0.25, 0.25);
    const moving = G.scroll > 10 || f.roll > 0;
    if (moving && chance(dt * 5)) FX.add({ kind: 'smoke', x: f.sx + rand(-6, 6), y: f.sy + 18, size: 4, grow: 14, life: 1.1, alpha: 0.28, ground: true, layer: 'ground' });
  }
}

// Enemy ground units that reach the line are the armor's business: the
// nearest tank puts a round into them. Nothing for you: no pay, no credit
// toward objectives, no cargo, and no chain reaction into the neighbours.
const ARMOR_LINE = 585;   // the front of the leading tanks, on screen
function armorClear(G) {
  let tanks = null;
  for (const o of G.ground) {
    if (o.dead || !o.active || o.crushed || o.sinking !== undefined || o.fort || o.tag === 'boss' || isBossPart(o)) continue;
    const hh = o.def.rect ? o.def.rect[1] : (o.def.r || o.def.size * 0.5);
    if (o.sy + hh < ARMOR_LINE || o.sy > H + 40) continue;
    tanks = tanks || G.friends.filter(f => f.armor && !f.dead);
    if (!tanks.length) return;
    let f = tanks[0], bd = Infinity;
    for (const t of tanks) { const dd = dist2(t.sx, t.sy, o.sx, o.sy); if (dd < bd) { bd = dd; f = t; } }
    armorKill(G, f, o);
  }
}
function armorKill(G, f, o) {
  o.crushed = true;
  if (o.strike) { o.strike.done = true; o.strike = null; }
  for (const s of G.strikes) if (s.src === o) s.done = true;
  f.aimRot = headingOf(o.sx - f.sx, o.sy - f.sy); f.muzzle = 0.1; f.fireT = rand(1.4, 2.4);
  const mx = f.sx + dirX(f.aimRot) * 16, my = f.sy + dirY(f.aimRot) * 16;
  const life = clamp(Math.hypot(o.sx - mx, o.sy - my) / 900, 0.04, 0.14);
  FX.add({ kind: 'spark', x: mx, y: my, vx: (o.sx - mx) / life, vy: (o.sy - my) / life, life, size: 1.8, color: PC.hot, ground: true, layer: 'low' });
  FX.add({ kind: 'glow', spr: SPR.glowY, x: mx, y: my, size: 10, life: 0.08, alpha: 0.9, ground: true, layer: 'low' });
  G.later(life, () => { if (!o.dead) killGround(o, true, true); });
}

// ---------------------------------------------------------------------------
// The Warden: the Directorate's new gun in its fortress on the heights. The
// Ostara's hypersonic shell, laid faster: the shutters open as it lays its
// lane, and close again a moment after the shot. At two thirds and one third
// of its strength it buttons up and calls every fighter it has.
// ---------------------------------------------------------------------------
function placeWarden(add) {
  const o = add('warden', 300, BT.WARDEN, {
    tag: 'boss', deck: true, vstate: 'idle', brot: Math.PI, shutter: 0, recoil: 0,
    laneT: 0, lane: null, openT: 0, wakeT: 0, hideT: 0, buttons: 0, phase: 0,
  });
  const parts = [
    ['wcase', 170, BT.WARDEN - 30, {}], ['wcase', 430, BT.WARDEN - 30, {}],
    ['wflak', 70, BT.WARDEN + 40, {}], ['wflak', 530, BT.WARDEN + 40, {}],
    ['wrack', 300, BT.WARDEN + 92, {}],
  ];
  for (const [k, x, d, opts] of parts) add(k, x, d, Object.assign({ fort: o, deck: true, trot: Math.PI, rot: 0 }, opts));
  return o;
}

const wardenAwake = o => !!o && (o.vstate === 'fight' || o.vstate === 'buttoned');
const wardenPivot = o => [o.sx, o.sy + WARDEN.PIVOT];
function wardenMuzzle(o) {
  const [px, py] = wardenPivot(o);
  return [px + dirX(o.brot) * WARDEN.LEN, py + dirY(o.brot) * WARDEN.LEN];
}
// its strength as the bar shows it: the gun and its guard together
function wardenFrac(o) {
  const all = [o, ...Game.ground.filter(q => q.fort === o)];
  return all.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0) / (WARDEN.HP + 2 * WARDEN.CASE + 2 * WARDEN.FLAK + WARDEN.RACK);
}
const wardenAirLeft = G => G.air.filter(e => !e.dead && e.tag !== 'supply').length;

function wardenStart(G) {
  const o = G.ground.find(q => q.kind === 'warden');
  if (!o) return;
  G.warden = o; G.wardenShell = null;
  o.vstate = 'waking'; o.wakeT = 9.5;   // Control's warning first
  for (const q of G.ground) if (q.fort === o) q.deck = false;
}

function updateWarden(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  o.recoil = Math.max(0, o.recoil - dt * 30);
  if (o.vstate === 'idle' || o.vstate === 'wreck') { o.deck = true; return false; }
  G.hazards = [];
  const [px, py] = wardenPivot(o);
  const aim = clampAround(headingOf(p.x - px, p.y - py), Math.PI, WARDEN.TRAVERSE);
  o.openT = Math.max(0, o.openT - dt);
  if (o.vstate === 'waking') {
    o.brot = turnToward(o.brot, aim, 0.8 * dt);
    o.wakeT -= dt;
    if (o.wakeT <= 0 && G.state === 'play') {
      o.vstate = 'fight'; o.laneT = 0.6;
      bossEngage();
      G.say('enemy', 'Warden to all batteries: the enemy is on the heights. Open the shutters. Let us see what she can do.', 'chatter');
    }
  } else if (o.vstate === 'buttoned') {
    // shutters locked; the barrel keeps following you behind them
    o.lane = null; o.hideT += dt;
    o.brot = turnToward(o.brot, aim, 0.8 * dt);
    const ready = (o.hideT > 12 && wardenAirLeft(G) <= 1) || o.hideT > 28;
    if (ready && G.state === 'play') { o.vstate = 'fight'; o.laneT = 1.2; wardenOpen(G, o); }
  } else if (G.state === 'play' && p.alive) {
    wardenGun(o, dt, aim);
    const next = WARDEN.BUTTON[o.buttons];
    if (next !== undefined && wardenFrac(o) < next) wardenButtonUp(G, o);
  }
  // the shutters are open while the gun is laid, and a moment after it fires
  const open = o.vstate === 'fight' && (o.lane || o.openT > 0);
  o.shutter = clamp(o.shutter + (open ? 4 : -2.2) * dt, 0, 1);
  o.deck = o.shutter < 0.5;
  if (o.lane && o.lane.t > 0.4) railHazards(G, WARDEN, ...wardenMuzzle(o), o.brot);
  if (o.phase >= 1 && chance(dt * (o.phase >= 2 ? 10 : 3))) smokePuff(o.sx + rand(-60, 60), o.sy + rand(-36, 30), rand(7, 12), { alpha: 0.5 });
  return false;
}

// track you, lay the lane, lock, fire; once it's burning, a quick second round follows
function wardenGun(o, dt, aim) {
  const G = Game, ph = o.phase;
  if (!o.lane) {
    o.brot = turnToward(o.brot, aim, [1.3, 1.45, 1.6][ph] * dt);
    o.laneT -= dt;
    if (o.laneT <= 0) {
      o.lane = { t: 0, fired: false, quick: false }; Sfx.warn();
      if (!o.warned) { o.warned = true; G.say('tinker', "Same gun as the Ostara, Lead, only quicker! Clear the whole cone, and hit her while the shutters are open!", 'chatter'); }
    }
    return;
  }
  const L = o.lane, cfg = L.quick ? WARDEN_QUICK : WARDEN;
  L.t += dt;
  if (L.t < cfg.LOCK) o.brot = turnToward(o.brot, aim, 1.8 * dt);
  if (L.t >= cfg.FIRE && !L.fired) {
    L.fired = true;
    G.wardenShell = railShot(G, ...wardenMuzzle(o), o.brot);
    o.recoil = 18;
  }
  if (L.t >= cfg.FIRE + 0.25) {
    o.openT = 1.0;
    if (ph >= 2 && !L.quick) { o.lane = { t: 0, fired: false, quick: true }; Sfx.warn(); }
    else { o.lane = null; o.laneT = [rand(2.6, 3.2), rand(2.2, 2.7), rand(2.4, 2.9)][ph]; }
  }
}

function wardenShellUpdate(G, dt) {
  const s = G.wardenShell;
  if (s && !railShellUpdate(G, s, WARDEN, dt, direct => {
    if (direct) railDirectHit(G);
    else if (railShockHit(G, WARDEN.SHOCK) && !G.flags.wardenShock) {
      G.flags.wardenShock = true;
      G.later(0.8, () => G.say('bram', "She hits harder than the Ostara did, Lead! One more like that and I'm building you a new jet!", 'chatter'));
    }
  })) G.wardenShell = null;
}

// at two thirds and one third: shutters down, and up come the fighters
function wardenButtonUp(G, o) {
  o.buttons++; o.phase = o.buttons;
  o.lane = null; o.openT = 0; o.vstate = 'buttoned'; o.hideT = 0;
  if (o.buttons === 1) {
    G.say('enemy', 'Warden to all squadrons: shutters down, we are taking hits! Every fighter you have, over the heights, now!', 'chatter');
    G.later(2.6, () => G.say('tinker', "She's buttoned up tight, Lead! Here comes her air cover, and it's a lot of it!", 'chatter'));
  } else {
    G.say('enemy', 'The Warden is burning! Shutters down! All fighters, protect the gun!', 'chatter');
    G.later(2.6, () => G.say('control', "Another wave inbound, Kestrel. Hold on. She has to open up to fire.", 'chatter'));
  }
  wardenSurge(G, o.buttons);
}
function wardenOpen(G, o) {
  Sfx.alarm();
  if (o.buttons === 1) G.say('tinker', "Shutters opening, Lead! Watch that cone!", 'chatter');
  else {
    G.say('enemy', 'Warden: open up! Fire until the barrel melts!', 'chatter');
    G.later(3, () => G.say('holm', "She's burning, Kestrel! Every man on these tanks is cheering you. Finish her!", 'chatter'));
  }
}

const WARDEN_SURGE = [
  [[0, { type: 'cross', left: true, n: 5 }], [1.6, { type: 'cross', left: false, n: 5 }], [4, { type: 'lancer', xs: [150, 450] }],
    [6.5, { type: 'hover', xs: [140, 300, 460], drop: 'repair' }], [8.5, { type: 'vulture', xs: [300] }],
    [10.5, { type: 'bomber', x: 200, escorts: true }], [12, { type: 'transport', x: 420, drop: 'ammoMain', escorts: true }],
    [14, { type: 'uturn', left: true, n: 6 }]],
  [[0, { type: 'uturn', left: true, n: 6 }], [1, { type: 'uturn', left: false, n: 6 }], [3.5, { type: 'vulture', xs: [170, 430] }],
    [6, { type: 'lancer', xs: [120, 300, 480] }], [8, { type: 'cross', left: true, n: 6 }], [9.5, { type: 'bomber', x: 400, escorts: true }],
    [11, { type: 'hover', xs: [160, 440], drop: 'repair' }], [12.5, { type: 'transport', x: 180, drop: 'ammoSpecial', escorts: true }],
    [14, { type: 'cross', left: false, n: 6 }]],
];
function wardenSurge(G, n) {
  G.later(1, () => G.showBanner('WARNING', 'Enemy fighters inbound', 2.5, PC.redHi));
  for (const [t, w] of WARDEN_SURGE[n - 1]) G.later(1.5 + t, () => { if (G.state === 'play' && wardenAwake(G.warden)) runWave(w); });
}

function updateWardenCase(o, dt) {
  const G = Game, f = o.fort, p = G.player;
  o.tx = o.sx; o.ty = o.sy + 4;
  if (!wardenAwake(f) || G.state !== 'play') return false;
  // between shots at the armor, the casemate's machine guns work you over
  o.mgT = (o.mgT === undefined ? rand(1, 2.5) : o.mgT) - dt;
  if (o.mgT <= 0 && p.alive) {
    o.mgT = rand(2.2, 2.8) / G.diff;
    eFan(o.sx + (o.sx < W / 2 ? 14 : -14), o.sy + 16, aimFrom(o.sx, o.sy + 16), 3, 0.14, 210, SPR.bOrange, 6);
    Sfx.eshot();
  }
  if (o.strike && !o.strike.done) {
    if (spoilCheck(o, CASE_SPOIL)) { o.cd = rand(6, 8); return false; }
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.tx, y - o.ty), 1.2 * dt);
    return false;
  }
  o.strike = null; o.aimHp = undefined;
  o.cd = (o.cd === undefined ? rand(3, 6) : o.cd) - dt * (f.phase >= 2 ? 1.3 : 1);
  if (o.cd <= 0) {
    const t = pickStrikeTarget(o.tx, o.ty, { kinds: ['ground'], minY: 480, maxY: H - 40 });
    o.cd = t ? rand(10, 12) : 1.5;
    if (t) {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL, dur: 5 });
      o.aimHp = o.hp;
      if (!G.flags.caseTalk) { G.flags.caseTalk = true; G.say('holm', "The casemate guns are laying on our tanks! Hit them hard and spoil their aim, Kestrel!", 'chatter'); }
    }
  }
  return false;
}
function updateWardenFlak(o, dt) {
  const G = Game, p = G.player, f = o.fort;
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 2.4 * dt);
  if (!wardenAwake(f) || G.state !== 'play' || !p.alive) return false;
  o.cd = (o.cd === undefined ? rand(2, 4) : o.cd) - dt * (f.phase >= 2 ? 1.25 : 1);
  if (o.cd <= 0) {
    o.cd = rand(4.0, 4.6) / G.diff; o.muzzle = 0.12;
    flakShell(o.sx + dirX(o.trot) * 16, o.sy + dirY(o.trot) * 16, p.x + rand(-30, 30), p.y + rand(-24, 16), 250, 10);
  }
  return false;
}
function updateWardenRack(o, dt) {
  const G = Game, p = G.player, f = o.fort;
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 1.6 * dt);
  if (!wardenAwake(f) || G.state !== 'play' || !p.alive) return false;
  o.cd = (o.cd === undefined ? 4 : o.cd) - dt;
  if (o.cd <= 0) {
    o.cd = (f.phase >= 2 ? 5.4 : rand(6, 6.8)) / G.diff; o.muzzle = 0.15;
    const spread = f.phase ? [-0.6, -0.2, 0.2, 0.6] : [-0.35, 0, 0.35];
    for (const a of spread) launchMissile(o.sx + a * 10, o.sy + 10, o.trot + a);
  }
  return false;
}

function wardenDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.shutter = 0; o.lane = null; G.hazards = []; G.wardenShell = null;
  for (const q of G.ground) if (q.fort === o && !q.dead) G.later(rand(0.2, 1.4), () => { if (!q.dead) killGround(q, true); });
  G.eBullets.length = 0;
  G.say('enemy', 'The Warden is hit! Magazine fire! Abandon the gun, abandon the gun!', 'chatter');
  for (let k = 0; k < 14; k++) G.later(k * 0.18, () => explosion(o.sx + rand(-80, 80), o.sy + rand(-50, 50), rand(30, 56), { ground: true }));
  G.later(2.6, () => {
    explosion(o.sx, o.sy, 150, { ground: true });
    G.whiteout = 0.6; G.shake(24);
    Terrain.decal(o.x, o.d, 110, decalCrater(70));
    G.smokers.push({ x: o.x, d: o.d, t: 30, rate: 0.05, size: 26, cd: 0 });
    G.warden = null;
    G.onBossKilled();
  });
  return false;
}

function breakthroughBar(G) {
  const o = G.warden;
  if (!o || o.vstate === 'idle' || o.vstate === 'wreck') return null;
  const tag = o.vstate === 'buttoned' ? 'BUTTONED UP' : o.phase >= 2 ? 'BURNING' : o.deck ? 'SHUTTERS CLOSED' : 'SHUTTERS OPEN';
  return ['THE WARDEN', wardenFrac(o), tag];
}

// the embrasure, as a path, for clipping the gun and its shutters
function wardenNotchPath(ctx, o) {
  WARDEN_NOTCH.forEach(([x, y], i) => (i ? ctx.lineTo(o.sx + x, o.sy + y) : ctx.moveTo(o.sx + x, o.sy + y)));
  ctx.closePath();
}

// the casemate, the gun showing through its embrasure, the shutters, the lane
function breakthroughDrawGround(ctx, G) {
  for (const q of G.ground) {
    if (q.dead || !q.active) continue;
    if (q.kind === 'mammoth') spoilBar(ctx, q, MAMMOTH_SPOIL);
    else if (q.kind === 'wcase') spoilBar(ctx, q, CASE_SPOIL);
  }
  const o = G.ground.find(q => q.kind === 'warden');
  if (!o || o.sy < -200 || o.sy > H + 260) return;
  const wreck = o.vstate === 'wreck';
  drawSpr(ctx, SPR.warden, o.sx + 6, o.sy + 8, 0, 1, 0.34, 1, 'shadow');
  drawSpr(ctx, SPR.warden, o.sx, o.sy);
  if (o.flash > 0 && !o.deck) drawSpr(ctx, SPR.warden, o.sx, o.sy, 0, 1, 0.25, 1, 'white');
  // the gun runs out as the shutters open, and back in behind them as they
  // close; it shows only through the embrasure and beyond the south wall
  const [px, py] = wardenPivot(o);
  const back = (1 - (wreck ? 0.35 : o.shutter)) * 136 + o.recoil;
  const bx = px - dirX(o.brot) * back, by = py - dirY(o.brot) * back;
  ctx.save();
  ctx.beginPath(); ctx.rect(-60, o.sy + 52, W + 120, H + 400); wardenNotchPath(ctx, o); ctx.clip();
  drawSpr(ctx, SPR.wardenBarrel, bx + 4, by + 6, o.brot, 1, 0.3, 1, 'shadow');
  drawSpr(ctx, SPR.wardenBarrel, bx, by, o.brot);
  if (o.flash > 0 && !o.deck) drawSpr(ctx, SPR.wardenBarrel, bx, by, o.brot, 1, 0.25, 1, 'white');
  if (wreck) drawSpr(ctx, SPR.wardenBarrel, bx, by, o.brot, 1, 0.6, 1, 'dark');
  ctx.restore();
  if (wreck) {
    drawSpr(ctx, SPR.warden, o.sx, o.sy, 0, 1, 0.55, 1, 'dark');
    if (chance(0.3)) FX.add({ kind: 'glow', spr: SPR.glowO, x: o.sx + rand(-60, 60), y: o.sy + rand(-30, 30), size: rand(14, 26), life: 0.2, alpha: 0.8, ground: true, layer: 'low' });
    return;
  }
  // the shutters: two steel leaves that slide apart into the walls
  ctx.save();
  ctx.beginPath(); wardenNotchPath(ctx, o); ctx.clip();
  const slide = 56 * o.shutter;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? o.sx - 56 - slide : o.sx + slide;
    ctx.fillStyle = '#1b1d1a'; ctx.fillRect(x0, o.sy + 12, 56, 42);
    ctx.fillStyle = o.deck ? '#717068' : '#88867b'; ctx.fillRect(x0 + 1, o.sy + 13, 54, 40);
    ctx.fillStyle = '#5c5d55'; ctx.fillRect(x0 + 1, o.sy + 29, 54, 2);
    ctx.fillStyle = '#c79a2e'; for (let k = 0; k < 4; k++) ctx.fillRect(x0 + 5 + k * 13, o.sy + 45, 7, 3);
  }
  ctx.restore();
  if (wardenAwake(o) && o.deck) {
    // armored: a faint shimmer so it reads as closed up
    ctx.globalAlpha = 0.18 + 0.1 * Math.sin(G.t * 6);
    ctx.fillStyle = '#efb055'; ctx.fillRect(o.sx - 76, o.sy - 46, 152, 4);
    ctx.globalAlpha = 1;
  }
  // the lane the gun is laid on, and its blast cone
  if (o.lane && o.vstate === 'fight') railDrawLane(ctx, G, o.lane.quick ? WARDEN_QUICK : WARDEN, ...wardenMuzzle(o), o.brot, o.lane.t);
}

// over the aircraft: the Warden's shell
function breakthroughDrawAir(ctx, G) {
  if (G.wardenShell) railDrawShell(ctx, G.wardenShell, WARDEN);
}

// escorts while it fights (its surges cover the times it's buttoned up)
function wardenEscorts(G) {
  const seq = [
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] },
    { type: 'cross', left: true, n: 5 }, { type: 'lancer', xs: [140, 460] },
    { type: 'transport', x: 300, drop: 'ammoMain' }, { type: 'vulture', xs: [300] },
    { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 3 }, { type: 'uturn', left: false, n: 6 },
    { type: 'transport', x: 200, drop: 'ammoSpecial' }, { type: 'bomber', x: 300, escorts: true }, { type: 'cross', left: false, n: 5 },
  ];
  let i = 0;
  const next = () => {
    const o = G.warden;
    if (!o || o.vstate === 'wreck' || G.state !== 'play') return;
    if (o.vstate === 'fight') runWave(seq[i++ % seq.length]);
    G.later(8, next);
  };
  G.later(10, next);
}

// ---------------------------------------------------------------------------
// Placement. Briefings play in lulls: nothing that shoots comes into view
// during them (see the script for where they fall).
// ---------------------------------------------------------------------------
function placeBreakthrough(m, seed) {
  const R = makeRng(seed ^ 0xbb67ae85);
  const { list, add, reserve, place, finish } = groundPlacer(m);
  const side = (d, lo, hi) => clamp(m.roadX(d) + (R.chance(0.5) ? -1 : 1) * R.range(lo, hi), 40, W - 40);
  const facing = k => (k === 'tank' || k === 'htank' || k === 'mammoth' ? { rot: Math.PI, trot: Math.PI } : { trot: Math.PI });
  const P = (k, d, opts = {}, lo = 60, hi = 240) => place(k, side(d, lo, hi), d, Object.assign(facing(k), opts));

  // the armor, rolling up from behind into line
  BT_ARMOR.forEach((k, i) => {
    const [x, y] = BT_SLOTS[i];
    list.push(makeFriend(k, x, H - y - 320, { tag: 'armor', armor: true, column: true, slot: i, roll: 320, ph: R() * TAU }));
  });

  // the Kessel belt: three trench lines of guns, wire and dug-in armor
  BT.LINE.forEach((d, i) => {
    for (let x = R.range(40, 90); x < W - 30; x += R.range(100, 150)) {
      const k = R.chance(0.3) ? 'atgun' : R.chance(0.35) ? 'bunker' : R.chance(0.4) ? 'aa' : 'flak';
      place(k, x, d + R.range(-6, 12), Object.assign(facing(k), { tag: k === 'atgun' ? 'atgun' : 'line' }));
    }
    if (i === 1) P('htank', d + 120, { tag: 'line' });
  });
  P('sam', BT.LINE[2] + 160, { tag: 'line' });

  // the reserve line
  for (const [k, d] of [['atgun', 4400], ['flak', 4550], ['htank', 4750], ['atgun', 4950], ['aa', 5100], ['mammoth', 5350], ['hailstorm', 5550],
    ['atgun', 5750], ['flak', 5900], ['htank', 6100], ['sam', 6250], ['atgun', 6450], ['aa', 6600]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : k === 'mammoth' ? { tag: 'mammoth' } : {});
  for (const x of [120, 300, 480]) place('bunker', x, BT.RES1 - 150, { trot: Math.PI, tag: 'line' });

  // open country: the counterattack rolls south to meet us, and a supply depot
  for (const [k, d, o] of [['mammoth', 8350, { advance: true, tag: 'mammoth' }], ['tank', 8400, {}], ['tank', 8500, {}], ['aa', 8650, {}], ['atgun', 8850, { tag: 'atgun' }],
    ['hailstorm', 9100, {}], ['mammoth', 9450, { advance: true, tag: 'mammoth' }], ['htank', 9550, {}], ['flak', 9700, {}], ['atgun', 10000, { tag: 'atgun' }],
    ['mammoth', 10550, { advance: true, tag: 'mammoth' }], ['tank', 10600, {}], ['sam', 10750, {}], ['aa', 10950, {}], ['atgun', 11150, { tag: 'atgun' }]]) P(k, d, o);
  // a supply column parked under the trees
  for (const [k, x, d] of [['parkedM', 470, 9850], ['parkedC', 530, 9980]]) { const o = place(k, x, d, { rot: Math.PI }); if (o) reserve(o.x, o.d, 50); }
  const convoy = (d0, kinds) => kinds.forEach((k, i) => add(k, 0, d0 + i * 50, { road: true, dir: -1, speed: 14, lane: i % 2 ? 5 : -5 }));
  convoy(8750, ['truck', 'truck', 'truck', 'truck']);

  // Halden
  for (const [k, d] of [['bunker', 12650], ['aa', 12800], ['atgun', 12950], ['ftower', 13050], ['htank', 13150], ['flak', 13300], ['sam', 13400], ['mammoth', 13550], ['atgun', 13800],
    ['aa', 13950], ['ftower', 14050], ['hailstorm', 14150], ['bunker', 14350], ['hailstorm', 14450], ['atgun', 14600], ['flak', 14800]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : k === 'mammoth' ? { tag: 'mammoth' } : {}, 40, 260);
  convoy(13700, ['truck', 'truck', 'scarrier', 'truck']);

  // Grau airfield: jets in their revetments, hangars and the tower to the west
  for (const v of m.revets) add('jet', v.x + (v.x < BT.RWX ? 6 : -6), v.d, { tag: 'field', rot: v.x < BT.RWX ? Math.PI / 2 : -Math.PI / 2 });
  for (const [k, x, d] of [['hangar', 90, 16700], ['hangar', 80, 17300], ['tower', 140, 17700], ['radar', 70, 18050], ['hangar', 90, 18400], ['fuel', 150, 18700], ['fuel', 110, 18750]]) {
    const o = place(k, x, d, { tag: 'field' }); if (o) reserve(o.x, o.d, 40);
  }
  for (const [k, d] of [['flak', 16400], ['aa', 16600], ['hailstorm', 16800], ['sam', 17000], ['ftower', 17450], ['atgun', 17600], ['aa', 17900], ['hailstorm', 18100], ['flak', 18250], ['ftower', 18450], ['atgun', 18600], ['sam', 18850]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : {}, 40, 200);

  // the Kessel heights: guns on the shoulders, Mammoths hull-down on the bends
  for (const [k, d] of [['bunker', 20550], ['flak', 20750], ['atgun', 20950], ['mammoth', 21350], ['aa', 21550], ['ftower', 21850], ['atgun', 22150],
    ['hailstorm', 22400], ['mammoth', 22750], ['bunker', 23000], ['flak', 23250], ['atgun', 23550], ['sam', 23800], ['ftower', 24050], ['aa', 24350]]) P(k, d, k === 'atgun' ? { tag: 'atgun' } : k === 'mammoth' ? { tag: 'mammoth' } : {}, 40, 200);

  placeWarden(add);
  return finish();
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function breakthroughScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // the jump-off
  S.push({ d: 0, banner: true });
  brief(20, 'varga', "All units, Varga. The Breakthrough is go. Kestrel, Two: the armor is yours, all the way up the Kessel heights.");
  brief(30, 'holm', "Holm, riding the lead tank. Six years we've looked at that line, Kestrel. Let's go through it.");
  chat(1150, 'tinker', "Two on your wing. Nine vehicles, Lead. Let's keep the count there.");
  wave(1200, { type: 'column', x: 180, n: 5 });
  wave(1450, { type: 'sine', x: 420, n: 6 });

  // the Kessel belt
  wave(1700, { type: 'cross', left: true, n: 5 });
  wave(1950, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(2200, { type: 'hover', xs: [160, 440] });
  chat(2300, 'enemy', 'Kessel line to all sectors: enemy armor in the wire! This is not a raid. Hold every trench!');
  wave(2450, { type: 'lancer', xs: [300] });
  wave(2650, { type: 'uturn', left: false, n: 6 });
  wave(2850, { type: 'transport', x: 250, drop: 'ammoMain' });
  brief(2950, 'holm', "We're through the first lines! Their reserve line is next: gun pits, and something big dug in behind. Keep them off us, Kestrel.");

  // the reserve line
  wave(3550, { type: 'vulture', xs: [300] });
  wave(3800, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(4100, { type: 'sine', x: 200, n: 6 });
  wave(4350, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(4650, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(4900, { type: 'cross', left: false, n: 5 });
  wave(5150, { type: 'transport', x: 350, drop: 'ammoSpecial', escorts: true });
  wave(5450, { type: 'lancer', xs: [180, 420] });
  wave(5800, { type: 'uturn', left: true, n: 6 });
  wave(6150, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  brief(6750, 'control', "Kestrel, Harrow Control. The belt is broken. Recon has Mammoth tanks forming up in the open country beyond. They're coming to meet you.");

  // open country
  wave(7400, { type: 'uturn', left: true, n: 6 });
  chat(7500, 'enemy', 'Panzer regiment Kessel, advance! Throw them back into the wire!');
  wave(7700, { type: 'vulture', xs: [170, 430] });
  wave(8000, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  wave(8550, { type: 'cross', left: true, n: 5 });
  wave(8800, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(9200, { type: 'hover', xs: [160, 440], drop: 'repair' });
  chat(9450, 'tinker', "Supply trucks parked under the trees, Lead! Crack them open if your racks are low.");
  wave(9500, { type: 'sine', x: 380, n: 6 });
  wave(9800, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(10100, { type: 'column', x: 200, n: 4 });
  wave(10400, { type: 'lancer', xs: [180, 420] });
  wave(10700, { type: 'cross', left: false, n: 5 });
  brief(11300, 'holm', "The counterattack's broken! Halden is ahead, what's left of it. Watch the ruins for guns, Kestrel.");

  // Halden
  wave(11850, { type: 'column', x: 400, n: 5 });
  wave(12050, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  wave(12350, { type: 'cross', left: false, n: 6 });
  wave(12650, { type: 'vulture', xs: [160, 440] });
  wave(12950, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(13250, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(13400, { type: 'thunder', xs: [200, 400] });
  wave(13550, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(13850, { type: 'uturn', left: true, n: 6 });
  wave(14150, { type: 'sine', x: 220, n: 6 });
  wave(14450, { type: 'lancer', xs: [160, 440] });
  brief(14950, 'varga', "Grau airfield is next, Kestrel. Their fighters will try to get off the ground. Catch them in their revetments.");

  // Grau airfield
  wave(15500, { type: 'column', x: 200, n: 6 });
  wave(15750, { type: 'sine', x: 420, n: 6 });
  chat(15900, 'enemy', 'Grau tower, scramble everything! The enemy is over the field!');
  wave(16100, { type: 'cross', left: true, n: 6 });
  wave(16400, { type: 'lancer', xs: [180, 420] });
  wave(16700, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(17150, { type: 'thunder', xs: [150, 450], escorts: true });
  wave(17300, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(17600, { type: 'uturn', left: false, n: 6 });
  wave(17900, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [150, 450] });
  wave(18200, { type: 'cross', left: false, n: 5 });
  wave(18500, { type: 'hover', xs: [160, 440] });
  brief(19000, 'holm', "There's the heights, Kestrel, and the Warden on top. Their new gun, finished last week, and our tanks are what they built it for. We're going up.");

  // the Kessel heights
  wave(19600, { type: 'cross', left: false, n: 5 });
  wave(19850, { type: 'hover', xs: [160, 440], drop: 'repair' });
  wave(20150, { type: 'vulture', xs: [170, 430] });
  wave(20450, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(20750, { type: 'column', x: 350, n: 4 });
  wave(21050, { type: 'sine', x: 200, n: 6 });
  wave(21350, { type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] });
  chat(21500, 'enemy', 'Warden to the heights: enemy armor on the lower slopes. Load the main gun.');
  wave(21700, { type: 'uturn', left: true, n: 6 });
  wave(22000, { type: 'vulture', xs: [300], drop: 'repair' });
  wave(22300, { type: 'transport', x: 250, drop: 'credits' });
  wave(22450, { type: 'thunder', xs: [300] });
  wave(22600, { type: 'lancer', xs: [150, 450] });
  wave(22900, { type: 'cross', left: true, n: 5 });
  wave(23200, { type: 'strike', kind: 'bomber', minY: 500, maxY: 700, wait: 4 });
  wave(23500, { type: 'hover', xs: [160, 440] });
  wave(23850, { type: 'uturn', left: false, n: 6 });
  brief(24450, 'varga', "This is it, Kestrel. Silence that gun and the Kessel line is finished. Everything since the coast comes down to this.");
  S.push({ d: BT.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const BREAKTHROUGH_OBJECTIVES = [
  { id: 'armor', label: 'Keep the armor rolling', bonus: 400, protect: true, maxLoss: 4, hud: 'ARMOR' },
  { id: 'line', label: 'Break the Kessel belt', bonus: 200, frac: 0.6 },
  { id: 'atgun', label: 'Knock out the anti-tank guns', bonus: 200, frac: 0.7 },
  { id: 'mammoth', label: 'Destroy the Mammoth tanks', bonus: 250, frac: 0.5 },
  { id: 'field', label: 'Wreck Grau airfield', bonus: 150, frac: 0.6 },
  { id: 'boss', label: 'Silence the Warden', bonus: 1200, hidden: true, total: 1 },
];

const BREAKTHROUGH_ZONES = [
  [0, 'The jump-off'], [BT.LINE[0] - 300, 'The Kessel belt'], [BT.RES0 + 100, 'The reserve line'], [BT.OPEN0 + 200, 'Open country'],
  [BT.TOWN0, 'Halden'], [BT.FIELD0 + 100, 'Grau airfield'], [BT.HILLS0 + 200, 'The Kessel heights'], [BT.WARDEN - 300, 'The Warden'],
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function breakthroughInit(G) {
  G.warden = null; G.wardenShell = null; G.hazards = [];
  wingInit(G);
}
function breakthroughUpdate(G, dt) {
  armorUpdate(G, dt);
  armorClear(G);
  wardenShellUpdate(G, dt);
}
function breakthroughJumped(G, d) {
  for (const f of G.friends) if (f.armor && !f.lost) { f.dead = false; f.passed = false; f.roll = 0; }
}
function breakthroughStartBoss(G) {
  G.showBanner('WARNING', 'The Warden: their new gun on the heights', 3, PC.redHi);
  G.targetScroll = 0;
  wardenStart(G);
  wardenEscorts(G);
  G.later(1.4, () => G.say('control', "That's the Warden! The Ostara's gun, lane and cone, but quicker. It's armored until the shutters open to fire, and its casemates are laying on our tanks!", 'brief'));
}
