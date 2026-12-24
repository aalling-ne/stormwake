'use strict';
// ---------------------------------------------------------------------------
// Operation Vossberg Falls (Act III, mission 20, the act's close): the city
// of Vossberg, its flak towers and its last garrison. The 3rd Airborne has
// dropped on the Hohenbrücke north of the city to close the ring.
//
// The city: flak towers in the parks, guns in the ruins, armor in the
// streets. Gyrfalcon is back, in a new jet: Tinker tracks his passes on the
// scope, until his own command recalls him north mid-fight. He argues, makes
// one more pass, and goes when Nordheim tells him the Bureau wants him.
// Varga remarks on it in a quiet stretch; more city. Then a faint voice on
// the Republic channel: Dr. Mirela Sand, a Directorate weapons engineer,
// wants to come over with the Aurora files, and asks for protection. Her
// staff car runs north up the Kaiserallee for the paratroopers' roadblock at
// the bridge; everything left in the city tries to stop it. Lose her and the
// mission is lost. Once she's safe, Varga sends you on to the citadel.
// Boss: the Citadel, the flak complex on the hill. Its radar directs box
// barrages (rings of marked shells with a gap to find); its keep is armored
// until both radars are down; four corner towers throw flak.
// ---------------------------------------------------------------------------

const VF = {
  PARK0: 1900, PARK1: 2700,
  GYR0: 3300, GYR1: 5700,
  NEU: 7700,                       // the Neustadt: more city between Gyrfalcon and Sand's call
  CALL: 9700,                      // Sand's call
  SAND: 12250, BRIDGE: 17200,
  BOSS: 18750, GEN_END: 22550,
  CITADEL: 19400,                  // the keep (screen y ≈ 230 once the scroll stops)
  CAR_HP: 350,
};
// Sand's lines that must be over before her car pulls out (it shows as she describes it)
const VF_ASK = "Republic command? They know I'm gone. I can't get out of the city on my own. Please, I need protection.";
const VF_WHERE = "Where are you, Doctor?";
const VF_STOPS = [[-1e9, [84, 82, 70]], [VF.GYR0, [80, 78, 68]], [VF.BRIDGE, [78, 80, 64]], [1e9, [74, 78, 60]]];

const VG = { tag: 'garrison' }, VGT = { rot: Math.PI, tag: 'garrison' };
const VF_GUNS = [
  // the outer city
  ['aa', 120, 2120, VG], ['flak', 470, 2100], ['sam', 90, 2350 + 180], ['htank', 200, 2500, VGT],
  ['aa', 420, 3000], ['ripsaw', 120, 3150], ['flak', 480, 3300], ['aa', 160, 3450],
  // the old town (Gyrfalcon's hunting ground: lighter on the ground)
  ['flak', 90, 3900], ['aa', 500, 4050], ['sam', 130, 4400], ['htank', 470, 4600, VGT], ['aa', 80, 4900],
  ['flak', 500, 5150], ['hailstorm', 120, 5400], ['aa', 470, 5650], ['flak', 100, 5850],
  // while Gyrfalcon argues with Nordheim (quiet: he's still about)
  ['aa', 470, 6250], ['flak', 120, 6800],
  // the Neustadt (a breather after Gyrfalcon: lighter)
  ['flak', 100, 8880], ['aa', 480, 9100], ['ripsaw', 120, 9380], ['htank', 500, 9600, VGT],
  // the Kaiserallee
  ['aa', 480, 14630], ['flak', 90, 14750], ['sam', 500, 14900], ['aa', 470, 15100], ['ripsaw', 490, 15500],
  ['aa', 110, 15800], ['flak', 480, 16000], ['sam', 100, 16250], ['aa', 490, 16550],
];
const VF_TOWERS = [[140, VF.PARK0 + 420], [470, VF.PARK0 + 760], [110, 15250]];
// the city: main cross streets, and how badly each quarter was hit
const VF_MAIN = [[500, 0.3], [1300, 0.4], [2950, 0.5], [4400, 0.6], [5900, 0.5], [7300, 0.28], [8700, 0.36], [10100, 0.4], [11500, 0.42], [13550, 0.52], [14950, 0.6], [16350, 0.55], [17036, 0]];
// what isn't tenements: [side, d0, d1, kind], drawn out to the nearest streets
const VF_PLACES = [
  [-1, 1900, 2720, 'park'], [1, 2080, 2960, 'park'], [-1, 5020, 5330, 'cathedral'], [1, 7520, 8150, 'opera'], [-1, 7980, 8500, 'market'],
  [1, 10300, 10940, 'gardens'], [-1, 10700, 11120, 'museum'], [1, 12880, 13310, 'townhall'], [-1, 14130, 14660, 'depot'], [-1, 15130, 15390, 'towerlot'],
];
// the citadel's trace: four arrowhead bastions round the keep (offsets from it, south first)
const VF_STAR = [[-42, -178], [42, -178], [116, -158], [172, -206], [272, -142], [264, -36], [228, 0], [228, 62], [254, 112], [238, 208], [130, 226], [88, 192], [-88, 192], [-130, 226], [-238, 208], [-254, 112], [-228, 62], [-228, 0], [-264, -36], [-272, -142], [-172, -206], [-116, -158]];
// how far (x, d) is inside the citadel's walls (outside: negative)
function vfInFort(x, d) {
  const px = x - 300, py = d - VF.CITADEL; let q = 1e9, inside = false;
  for (let i = 0, j = VF_STAR.length - 1; i < VF_STAR.length; j = i++) {
    const [ax, ay] = VF_STAR[j], [bx, by] = VF_STAR[i], ex = bx - ax, ey = by - ay, t = clamp(((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey), 0, 1), dx = px - ax - ex * t, dy = py - ay - ey * t, k = dx * dx + dy * dy;
    if (k < q) q = k;
    if ((ay > py) !== (by > py) && px < ex * (py - ay) / ey + ax) inside = !inside;
  }
  q = Math.sqrt(q); return inside ? q : -q;
}

function generateVossberg(seed) {
  const R = makeRng(seed ^ 0xf0115bb6), m = { seed, stops: VF_STOPS, shadeGround: shadeVossberg, paint: paintVossberg, end: VF.GEN_END };
  const p1 = R() * TAU, RV = VF.BRIDGE - 60, CD = VF.CITADEL;
  m.ox = R() * 200; m.oy = R() * 200;
  m.roadX = d => 300 + (22 * Math.sin(d * 0.0009 + p1) + 6 * Math.sin(d * 0.0031 + 1.1)) * (1 - smooth01(CD - 900, CD - 300, d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = CD - 140;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1, half: 16 }];
  m.onRoad = (x, d, r) => d < m.road1 + r && Math.abs(x - m.roadX(d)) < 19 + r;
  m.onWater = (x, d) => Math.abs(d - RV) < 44;
  // the Kaiserallee stays clear for Sand's car; the citadel hill for the Citadel
  m.reserve = (x, d, r) => (d > VF.SAND - 200 && d < VF.BRIDGE && Math.abs(x - m.roadX(d)) < 40 + r) || (d > CD - 280 && d < CD + 320);
  const roadA = d => Math.atan2(m.roadDX(d), 1), T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;

  // ---- streets: the main ones, cobbled ones between, a back street down each side ----
  m.streets = []; const rows = [];
  VF_MAIN.slice(0, -1).forEach(([a, hit], i) => {
    const b = VF_MAIN[i + 1][0], n = Math.max(1, Math.round((b - a) / 205)), xW = R.range(122, 142), xE = R.range(458, 480);
    for (let k = 0; k < n; k++) { const s = a + (b - a) * k / n; m.streets.push({ d: s, main: k === 0 }); rows.push({ d0: s, d1: a + (b - a) * (k + 1) / n, xW, xE, hit }); }
  });
  m.streets.push({ d: VF_MAIN[VF_MAIN.length - 1][0], main: false });
  const snap = d => m.streets.reduce((q, s) => (Math.abs(s.d - d) < Math.abs(q - d) ? s.d : q), 0);
  const places = VF_PLACES.map(([s, a, b, kind]) => ({ s, d0: snap(a), d1: snap(b), kind })), inPlace = (s, d) => places.find(p => p.s === s && d > p.d0 + 2 && d < p.d1 - 2);
  for (const q of m.streets) for (const s of [-1, 1]) if (!inPlace(s, q.d)) link(q.main ? 'road' : 'setts', q.main ? 18 : 15, m.roadX(q.d), q.d, s < 0 ? -44 : 644, q.d);
  const blocks = [];
  for (const r of rows) for (const s of [-1, 1]) {
    const mid = (r.d0 + r.d1) / 2; if (inPlace(s, mid)) continue;
    const alley = s < 0 ? r.xW : r.xE, e = s * Math.max(Math.abs(m.roadX(r.d0) - 300) * 0 + 34, 34), inner = s < 0 ? Math.min(m.roadX(r.d0), m.roadX(mid), m.roadX(r.d1)) + e : Math.max(m.roadX(r.d0), m.roadX(mid), m.roadX(r.d1)) + e;
    link('setts', 13, alley, r.d0, alley, r.d1);
    const h = 10; blocks.push({ x0: s < 0 ? -34 : inner, x1: s < 0 ? alley - 8 : alley - 8, d0: r.d0 + h, d1: r.d1 - h, hit: r.hit }, { x0: alley + 8, x1: s < 0 ? inner : 634, d0: r.d0 + h, d1: r.d1 - h, hit: r.hit });
  }
  for (const p of places) p.box = { x0: p.s < 0 ? -34 : m.roadX((p.d0 + p.d1) / 2) + 40, x1: p.s < 0 ? m.roadX((p.d0 + p.d1) / 2) - 40 : 634, d0: p.d0 + 11, d1: p.d1 - 11 };
  // the guns first, each on cleared ground inside a block or a park
  m.reserved = (x, d, r) => m.reserve(x, d, r);
  for (const [x, d] of VF_TOWERS) { T.solid(x, d, 60); patch('concrete', x - 58, x + 58, d - 58, d + 58, { c: 6, n: 2, seed: x % 7 }); }
  const lots = blocks.concat(places.map(p => p.box));
  m.guns = gunPads(m, T, R, VF_GUNS, { mat: 'ash', jitter: 14, reach: 150, clear: (x, d, r) => { const b = lots.find(q => x - r > q.x0 + 4 && x + r < q.x1 - 4 && d - r > q.d0 + 4 && d + r < q.d1 - 4); if (b) b.gun = true; return !!b; } });
  const pad = (x, d, r) => m.guns.some(g => dist2(g[1], g[2], x, d) < (r + 25) ** 2) || VF_TOWERS.some(t => Math.max(Math.abs(t[0] - x), Math.abs(t[1] - d)) < 58 + r);

  // ---- a block: tenements round a court. Some of it, or all of it, is gone ----
  m.craters = [];
  const crater = (x, d, r) => { if (!pad(x, d, r - 8) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.7)) m.craters.push({ x, d, r, wet: R.chance(0.2) }); };
  const row = (B, vert, at, a, b) => {
    for (let q = a; q < b - 44;) {
      let v = R.int(0, 34), h = TEN_L[v % 3] / 2; if (q + h * 2 > b) { v -= v % 3; h = TEN_L[0] / 2; } if (q + h * 2 > b + 1) break;
      const c = q + h, x = vert ? at : c, d = vert ? c : at, an = vert ? 0 : Math.PI / 2, w = vert ? 15 : h, l = vert ? h : 15; q += h * 2 + R.range(1.5, 5);
      if (!T.fits(x, d, w - 1, l - 1, 0, pad)) continue;
      const f = R();
      if (f < B.hit * 0.24) { for (let i = 0; i < 4; i++) prop('rubble', R.int(0, 9), R() * 3, x + R.range(-w + 9, w - 9), d + R.range(-l + 9, l - 9)); patch('burnt', x - w, x + w, d - l, d + l, { c: 4, n: 6 }); }
      else prop(f < B.hit ? 'gutted' : 'tenement', v, an, x, d);
      T.claim(x, d, w - 1, l - 1);
    }
  };
  for (const B of blocks) {
    if (B.gun) B.hit = Math.min(0.95, B.hit + 0.35);
    const ix0 = Math.max(B.x0, -40) + 34, ix1 = B.x1 - 34, wide = B.x1 - B.x0 > 92;
    row(B, true, B.x0 + 17, B.d0 + 2, B.d1 - 2); if (wide || B.x1 - B.x0 > 74) row(B, true, B.x1 - 17, B.d0 + 2, B.d1 - 2);
    if (wide) for (const at of [B.d0 + 17, B.d1 - 17]) row(B, false, at, B.x0 + 34, B.x1 - 34 + 1);
    if (ix1 - ix0 < 14) continue;
    patch(B.gun ? 'ash' : R.pick(['yard', 'yard', 'lawn', 'setts', 'earth', 'ash']), ix0, ix1, B.d0 + 34, B.d1 - 34, { c: 4, n: 5, seed: B.d0 % 7 });
    for (let i = 0; i < 9; i++) {
      const x = R.range(ix0 + 4, ix1 - 4), d = R.range(B.d0 + 38, B.d1 - 38), k = R(); if (!isFree(x, d, 9) || pad(x, d, 8)) continue;
      if (R.chance(B.hit * 0.8)) { if (k < 0.6) prop('rubble', R.int(0, 9), R() * 3, x, d, 8); else crater(x, d, R.range(5, 11)); }
      else if (k < 0.45) landTree(m, R, x, d, R.range(6, 9), 0); else if (k < 0.6) prop('washing', R.int(0, 20), 0, x, d, 7); else if (k < 0.8) prop('shedbox', R.int(0, 3), R.pick([0, Math.PI / 2]), x, d, 9); else prop('car', R.int(0, 4), R() * 3, x, d, 7);
    }
    if (B.hit > 0.7) for (let i = 0; i < 4; i++) crater(R.range(Math.max(8, B.x0 + 10), Math.min(592, B.x1 - 10)), R.range(B.d0 + 12, B.d1 - 12), R.range(7, 13));
  }

  // ---- the parks, squares and great buildings ----
  const trees = (B, n, mats, r0 = 7, r1 = 11) => { for (let i = 0; i < n; i++) { const x = R.range(B.x0 + 8, B.x1 - 8), d = R.range(B.d0 + 8, B.d1 - 8), r = R.range(r0, r1); if (isFree(x, d, r + 2) && !pad(x, d, r) && !T.onLink(x, d, r)) { m.props.push({ k: 'oak', r, v: R.int(0, 3), m: R.pick(mats), x, d }); if (n < 60) T.solid(x, d, r - 2); } } };
  const leafy = ['leaf', 'leafB', 'leafC', 'leaf'];
  for (const p of places) {
    const B = p.box, x = clamp((Math.max(B.x0, 0) + Math.min(B.x1, 600)) / 2, 0, 600), d = (B.d0 + B.d1) / 2, put = (k, v, w, l, dx = 0, dd = 0) => { const X = x + dx, D = d + dd; if (T.fits(X, D, w, l, 0, pad)) { prop(k, v, 0, X, D); T.claim(X, D, w, l); return true; } return false; };
    const edge = n => { for (let q = B.d0 + 12; q < B.d1 - 8; q += n) for (const e of [B.x0 + 8, B.x1 - 8]) if (isFree(e, q, 6) && !pad(e, q, 6)) m.props.push({ k: 'oak', r: R.range(6.4, 8), v: R.int(0, 3), m: 'leafB', x: e, d: q }); };
    if (p.kind === 'park' || p.kind === 'gardens') {
      patch('lawn', B.x0, B.x1, B.d0, B.d1, { c: 6, n: 5, seed: 3 });
      if (p.kind === 'gardens') { put('fountain', 0, 20, 20); for (const s of [-1, 1]) for (const e of [-1, 1]) patch('veg', x + s * 34 + (s < 0 ? -36 : 0), x + s * 34 + (s < 0 ? 0 : 36), d + e * 40 + (e < 0 ? -60 : 0), d + e * 40 + (e < 0 ? 0 : 60), { c: 3, n: 2, seed: 5 }); patch('gravel', x - 26, x + 26, B.d0 + 8, B.d1 - 8, { c: 4, n: 3 }); patch('gravel', B.x0 + 8, B.x1 - 8, d - 24, d + 24, { c: 4, n: 3 }); }
      else { link('dirt', 9, B.p ? 0 : B.x0 + 20, B.d0 + 40, x, d - 130); link('dirt', 9, x, d - 130, B.x1 - 20, B.d0 + 30); link('dirt', 9, x, d - 130, B.x1 - 40, d + 60); link('dirt', 9, B.x1 - 40, d + 60, B.x0 + 60, B.d1 - 40); link('dirt', 9, B.x1 - 40, d + 60, B.x1 - 10, B.d1 - 60); put('statue', 0, 8, 8, 0, -106); }
      edge(26); if (p.kind === 'gardens') trees(B, 60, leafy);
      else for (let D = B.d0 + 8; D < B.d1 - 6; D += 14) for (let X = B.x0 + 8; X < B.x1 - 6; X += 14) { const qx = X + R.range(-5, 5), qd = D + R.range(-5, 5), f = Noise.at(qx / 6 + m.oy, qd / 6 + m.ox) * 0.7 + Noise.at(qx / 1.8, qd / 1.8) * 0.3, r = R.range(6.5, 11.5); if ((f > 0.53 || R.chance(0.03)) && isFree(qx, qd, r - 2) && !pad(qx, qd, r) && !T.onLink(qx, qd, r)) m.props.push({ k: 'oak', r, v: R.int(0, 3), m: R.pick(leafy), x: qx, d: qd }); }
      for (let i = 0; i < (p.kind === 'park' ? 16 : 5); i++) { const X = R.range(Math.max(10, B.x0), Math.min(590, B.x1)), D = R.range(B.d0 + 14, B.d1 - 14); crater(X, D, R.range(6, 12)); if (R.chance(0.5) && isFree(X, D, 8)) prop('stump', R.int(0, 11), 0, X + 14, D + 6); }
    } else if (p.kind === 'depot') {
      patch('cinder', B.x0, B.x1, B.d0, B.d1, { c: 4, n: 4 }); m.depot = { x0: 24, x1: B.x1 - 30, d0: B.d0 + 16, d1: B.d1 - 20 };
      put('longshed', 7, 30, 58, -40, 110); put('longshed', 11, 30, 58, 32, 110);
      for (const [dx, dd, v] of [[-62, -30, 0], [-62, 12, 2], [-22, -60, 1], [-22, -14, 5], [18, -96, 2], [18, -40, 0], [58, -70, 1]]) put('tram', v, 6, 19, dx, dd);
      trees({ x0: B.x0, x1: B.x1, d0: B.d0, d1: B.d0 + 40 }, 8, leafy);
    } else if (p.kind === 'towerlot') { patch('yard', B.x0, B.x1, B.d0, B.d1, { c: 5, n: 6 }); for (let i = 0; i < 12; i++) crater(R.range(8, B.x1), R.range(B.d0 + 10, B.d1 - 10), R.range(5, 10)); for (let i = 0; i < 9; i++) { const X = R.range(8, B.x1), D = R.range(B.d0, B.d1); if (isFree(X, D, 9)) prop('rubble', i, i, X, D, 8); } }
    else {
      patch('setts', B.x0, B.x1, B.d0, B.d1, { c: 3, n: 2, seed: 2 });
      const [k, v, w, l] = { cathedral: ['cathedral', 1, 40, 66], opera: ['opera', 0, 46, 62], market: ['markethall', 0, 58, 54], museum: ['museum', 0, 74, 56], townhall: ['townhall', 0, 62, 58] }[p.kind];
      for (let q = 0; q < 9; q++) if (put(k, v, w, l, (q % 3 - 1) * 20 * (q > 2 ? 1 : 0), Math.floor(q / 3) * 30 * (q % 2 ? 1 : -1))) break;
      put('statue', 0, 9, 9, 0, -(B.d1 - B.d0) / 2 + 40); edge(30);
      const vis0 = Math.max(B.x0, -10) + 18, vis1 = Math.min(B.x1, 610) - 18, high = (B.d1 - B.d0) / 2;
      if (p.kind === 'market') for (let r = 0; r < 5; r++) for (let q = vis0 + 12; q < vis1 - 8; q += 25) { const D = B.d0 + 96 + r * 27 + (r > 1 ? 10 : 0); if (D < d - 66 && R.chance(0.78)) put('stall', R.int(0, 3), 9, 8, q - x + R.range(-2, 2), D - d); }
      else for (const s of [-1, 1]) for (const e of [-1, 1]) {      // four beds of lawn, limes round each
        const cx = (vis0 + vis1) / 2 + s * (vis1 - vis0) * 0.26, bw = (vis1 - vis0) * 0.19, y0 = e < 0 ? -high + 72 : l + 22, y1 = e < 0 ? -l - 24 : high - 74; if (y1 - y0 < 40) continue;
        patch('lawn', cx - bw, cx + bw, d + y0, d + y1, { c: 3, n: 1.5, seed: 1 });
        for (let q = y0 + 8; q < y1; q += 19) for (const w2 of [-bw + 7, bw - 7]) if (isFree(cx + w2, d + q, 6) && !pad(cx + w2, d + q, 6)) m.props.push({ k: 'oak', r: R.range(6, 7.4), v: R.int(0, 3), m: R.pick(['leaf', 'leafC']), x: cx + w2, d: d + q });
      }
      for (const [dx, dd, kk, vv, ww, ll] of [[-70, -90, 'tram', 2, 6, 19], [60, -96, 'car', 2, 6, 9], [40, -110, 'car', 0, 6, 9], [-50, 100, 'lorry', 1, 6, 13], [70, 104, 'rubble', 3, 9, 9]]) put(kk, vv, ww, ll, dx, dd);
      if (B.d1 - B.d0 > 420) for (const e of [B.d0 + 44, B.d1 - 44]) for (let q = Math.max(B.x0, -30) + 34; q < B.x1 - 34; q += 66) { const vv = R.int(0, 11) * 3 + 1; if (T.fits(q, e, 29, 14, 0, pad)) { prop(R.chance(0.3) ? 'gutted' : 'tenement', vv, Math.PI / 2, q, e); T.claim(q, e, 29, 14); } }
      for (let i = 0; i < 6; i++) crater(R.range(Math.max(8, B.x0), Math.min(592, B.x1)), R.range(B.d0 + 10, B.d1 - 10), R.range(5, 10));
    }
  }
  // the avenue: limes and lamps down both pavements, wreckage in the gutters south of Sand's stretch
  for (let d = -80; d < CD - 330; d += 22) for (const s of [-1, 1]) {
    if (Math.abs(d - RV) < 70 || m.streets.some(q => Math.abs(q.d - d) < 15)) continue; const x = m.roadX(d) + s * 27, i = Math.round((d + 80) / 22);
    if (i % 4 === 0) prop('streetlamp', 0, 0, x, d, 3); else if (R.chance(0.8)) m.props.push({ k: 'oak', r: R.range(5.4, 6.8), v: R.int(0, 3), m: R.pick(['leafB', 'leafC']), x, d }); else prop('stump', R.int(0, 11), 0, x, d);
  }
  for (let i = 0; i < 60; i++) { const q = R.pick(m.streets), s = R.pick([-1, 1]), x = 300 + s * R.range(60, 280), d = q.d + R.range(-3, 3); if (!inPlace(s, q.d) && isFree(x, d, 6) && !(s < 0 && d > VF.SAND && d < VF.SAND + 1900)) prop(...R.pick([['car', R.int(0, 4)], ['tram', 2], ['lorry', R.int(0, 5)], ['hedgehog', 0], ['rubble', R.int(0, 9)], ['car', R.int(0, 4)]]), Math.PI / 2 + R.range(-0.4, 0.4), x, d, 12); }

  // ---- outside: suburbs to the south; over the river the hill, villas, and the paratroopers' drop ----
  prop('grandbridge', 108, 0, m.roadX(RV), RV); prop('roadblock', 0, 0, m.roadX(VF.BRIDGE + 40), VF.BRIDGE + 40, 60);
  for (const [x, dd] of [[90, -24], [470, 22], [550, -26]]) prop('barge', R.int(0, 5), Math.PI / 2, x, RV + dd);
  m.grids = [];
  for (const s of [-1, 1]) { m.grids.push(parcelGrid(R, { x: m.roadX, s, d0: -100, d1: 484, u0: 130, n: 2 }), parcelGrid(R, { x: m.roadX, s, d0: 17460, d1: 18330, u0: 132, n: 2, type: (v, q) => ['pasture', 'orchard', 'rough', 'hay', 'orchard'][Math.abs(v * 3 + q | 0) % 5] })); }
  const yards = (x, d, r) => x > -12 && x < W + 12;
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: -110, v1: 484, ruin: 0.2, big: 0.2, fits: yards });
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: 17470, v1: 18330, ruin: 0.3, fits: yards });
  for (let i = 0, t = 0; i < 12 && t < 90; t++) { const x = R.range(30, 570), d = R.range(VF.BRIDGE + 60, 18500); if (m.onRoad(x, d, 40) || !isFree(x, d, 20) || (d < VF.BRIDGE + 210 && Math.abs(x - 300) < 190)) continue; prop('canopy', i, R() * TAU, x, d, 18); i++; }
  for (let i = 0; i < 46; i++) { const x = R.range(0, W), d = R.range(VF.BRIDGE + 90, CD - 290), r = R.range(5, 13); if (!m.onRoad(x, d, r + 8) && isFree(x, d, r)) crater(x, d, r); }
  // the citadel
  prop('fortgate', 0, 0, 300, CD - 178); patch('setts', 60, 540, CD - 170, CD + 196, { c: 40, n: 6 });
  for (const [k, v, an, x, d] of [['terrace', 6, 1, 208, -128], ['terrace', 9, 1, 392, -128], ['block', 6, 0, 300, 128], ['terrace', 6, 1, 222, 158], ['terrace', 9, 1, 378, 158], ['lampmast', 0, 0, 250, -96], ['lampmast', 0, 0, 350, -96], ['crates', 3, 0, 240, 92], ['crates', 5, 0, 360, 88], ['lorry', 2, 0, 262, -110], ['tank', 0, 0, 0, 0]]) if (k !== 'tank') prop(k, v, an * Math.PI / 2, x, CD + d);

  m.reserved = (x, d, r) => m.reserve(x, d, r) || Math.abs(d - RV) < 60 + r || !isFree(x, d, r + 1) || T.onLink(x, d, r);
  const blocked = (x, d, r) => m.onRoad(x, d, r + 12) || Math.abs(d - RV) < 60 + r || !isFree(x, d, r) || T.onLink(x, d, r) || (d > CD - 330 && vfInFort(x, d) > -70);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r), road: () => 1e4 });
  dressParcels(m, R, m.grids, blocked);
  m.onPlace = (kind, x, d, r) => m.clearSoft(x, d, r);
  m.wood = (x, d) => Noise.at(x / 4.6 + m.ox, d / 4.6 + m.oy) * 0.66 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.34 - 0.06 - 0.3 * (1 - smooth(60, 130, Math.abs(x - m.roadX(d))));
  for (let d = 18360; d < CD + 600; d += 16) for (let x = -10; x < W + 12; x += 16) { const X = x + R.range(-6, 6), D = d + R.range(-6, 6), f = m.wood(X, D), r = R.range(6.5, 11); if (blocked(X, D, r - 2)) continue; if (f > 0.5) landTree(m, R, X, D, r, 0.25); else if (f > 0.34 && R.chance(0.14)) m.props.push({ k: 'bush', v: R.int(0, 5), a: 0, x: X, d: D }); }
  m.props.sort((q, w2) => q.d - w2.d);
  return m;
}

function* shadeVossberg(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, set } = P, RV = VF.BRIDGE - 60, C0 = VF_MAIN[0][0] - 14;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d), city = d > C0 && d < RV - 44, quay = Math.abs(d - RV) < 70, rx = d < m.road1 ? m.roadX(d) : 1e4;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox), u = Math.abs(x - rx);
      if (quay && canalAcross(P, o, d - RV, 44, x, d, n, gr)) continue;
      if (u < 33 && d < VF.CITADEL - 300) {      // the avenue's pavements: kerb, flagstones
        const z = (gr - 0.5) * 12 + (n - 0.5) * 26 + (((d + 900) % 9) < 1.2 || ((u + 2) % 8) < 1.2 ? -16 : 0); set(o, u < 18 ? [158 + z * 0.4, 154 + z * 0.4, 138 + z * 0.4] : [128 + z, 122 + z, 106 + z]); continue;
      }
      if (city) {      // paving, dust and broken brick over it
        const w = Noise.at(x / 3 + 17, d / 3 + m.oy), z = (gr - 0.5) * 16 + (n - 0.5) * 26, jt = ((x + 900) % 9) < 1.2 || ((d + 900) % 9) < 1.2 ? -13 : 0;
        set(o, w > 0.6 ? [124 + z, 107 + z, 85 + z] : w < 0.34 ? [84 + z, 80 + z, 70 + z] : [108 + z + jt, 103 + z + jt, 90 + z + jt]); if (gr > 0.985) set(o, [142, 84, 60]);
        continue;
      }
      { const w = Noise.at(x / 3 + 17, d / 3 + m.oy), z = (gr - 0.5) * 14 + (n - 0.5) * 24; set(o, w > 0.58 ? [112 + z, 101 + z, 70 + z] : [92 + z, 104 + z, 56 + z]); }
      if (!P.fields(o, rows, x, d, n, gr)) heathGround(P, m, o, x, d, n, gr, d > 18300 ? m.wood(x, d) : 0, 0);
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  landCraters(c, P);
  yield;
  if (m.depot) landRails(c, P, [-62, -22, 18, 58].map(q => ({ x: () => (m.depot.x0 + m.depot.x1) / 2 + q, d0: m.depot.d0, d1: m.depot.d1 - 90 })));
  // the citadel: ditch and glacis, a wall of dressed stone with a walk along it, a bank behind
  const C = VF.CITADEL;
  if (d1 > C - 330 && d0 < C + 340) yield* landRelief(c, P, {
    max: 52, near: () => true,
    at: d => (Math.abs(d - C) > 320 ? null : x => {
      if (Math.abs(x - 300) < 20 && d < C - 120) return 0;
      const s = vfInFort(x, d); if (s < -62) return 0;
      return s < -21 ? 13 * smooth(-62, -24, s) * smooth(20, 40, Math.abs(x - 300) + (d > C ? 40 : 0)) : s < 0 ? 0 : s < 3.4 ? 50 : s < 17 ? 44 : 44 * (1 - smooth(17, 31, s));
    }),
    top(x, d, h, n, gr) { const z = (gr - 0.5) * 16 + (n - 0.5) * 24, s = vfInFort(x, d); return s > 0 && s < 17 ? [150 + z + (((x + d + 900) % 10) < 1.2 ? -20 : 0), 142 + z, 122 + z] : [96 + z, 108 + z, 60 + z]; },
    wall: (x, d, z, n, gr) => { const k = z * TILT, b = Math.floor(k / 4), q = (gr - 0.5) * 16 + (n - 0.5) * 24 + (k % 4 < 0.9 ? -26 : 0) + ((x + (b & 1) * 5 + 900) % 10 < 1.1 ? -20 : 0) + (k > 18 ? 18 : 0); return [184 + q, 164 + q, 130 + q]; },
  });
}

function paintVossberg(g, c) {
  const { m, d0, d1 } = c, RV = VF.BRIDGE - 60;
  // tram lines down the avenue
  g.save(); g.lineWidth = 1.4;
  for (const u of [-10, -5, 5, 10]) { g.strokeStyle = 'rgba(24,24,21,0.5)'; g.beginPath(); for (let d = Math.max(-60, d0 - 20); d < Math.min(d1 + 20, 17000); d += 12) g.lineTo(m.roadX(d) + u, -d); g.stroke(); }
  g.restore();
  roadDashes(g, c, m.roadX, VF.BRIDGE + 90, m.road1 - 40);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// A gun on the Kaiserallee whose crew lays it on Sand's car as it comes
// into view: a heavy tank parked across the road.
const VF_BLOCK = Object.assign({}, GROUND_TYPES.htank, { update: updateVfBlock });
function updateVfBlock(o, dt) {
  const car = Game.vfCar;
  if (!o.laid && car && friendAlive(car) && car.mode === 'drive' && o.sy > 60 && o.sy < 340 && Game.state === 'play') {
    o.laid = addStrike('shell', o, car, { dmg: STRIKE_HALF, shots: 2, gap: 2.2, dur: 3.6 });
  }
  if (o.laid && !o.laid.done) {
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(car.x - o.sx, car.y - o.sy), 1.6 * dt);
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
function placeVossberg(m, seed) {
  const R = makeRng(seed ^ 0xf0115eed);
  const { list, add, reserve, finish } = groundPlacer(m);
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) => add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6, tag: 'garrison' }));
  const block = (d, lane) => add('htank', m.roadX(d) + lane, d, { def: VF_BLOCK, rot: Math.PI, trot: Math.PI, tag: 'garrison' });

  // (nothing that shoots on screen while a briefing plays: no guns below
  // 2100; none from 7300 to 8700 while Varga talks; none from 9700 to 14600
  // while Sand makes her call)
  for (const [k, x, d, opts] of m.guns) { add(k, x, d, opts); reserve(x, d, 20); m.clearSoft(x, d, 18); }
  for (const [x, d] of VF_TOWERS) { add('flakturm', x, d, { tag: 'towers' }); reserve(x, d, 50); }
  column(3100, ['tank', 'htank', 'truck', 'htank']);      // the outer city
  column(4800, ['htank', 'tank', 'truck', 'htank']);      // the old town
  column(9000, ['tank', 'htank', 'truck']);               // the Neustadt
  // --- the Kaiserallee: Sand's run north
  block(14700, 0); block(15950, 8); block(16850, 0);
  // --- the paratroopers holding the bridge (cosmetic fire up the screen)
  const x0 = m.roadX(VF.BRIDGE + 60);
  for (const [dx, dd, kind] of [[-70, 60, 'para'], [70, 70, 'para'], [-150, 110, 'para'], [150, 100, 'para'], [-40, 150, 'rtank'], [40, 160, 'rtank']]) {
    list.push(makeFriend(kind, x0 + dx, VF.BRIDGE + dd, { tag: 'paras' }));
    if (kind === 'rtank') m.props = m.props.filter(p => !(TREE_KINDS[p.k] || p.k === 'streetlamp') || dist2(p.x, p.d, x0 + dx, VF.BRIDGE + dd) > 26 ** 2);
  }
  // (and quiet past the bridge while Dunmore, Sand and Varga talk)

  // --- the Citadel
  const keep = add('vfkeep', 300, VF.CITADEL, { tag: 'boss', deck: true, vstate: 'idle', ph2: false, curT: 3, fanT: 2, rktT: 5, pat: 0 });
  keep.radars = [[175, VF.CITADEL + 30], [425, VF.CITADEL + 30]].map(([x, d]) => add('vfradar', x, d, { tag: 'radars', keep }));
  keep.towers = [[95, VF.CITADEL - 70], [505, VF.CITADEL - 70], [140, VF.CITADEL + 120], [460, VF.CITADEL + 120]].map(([x, d]) =>
    add('vftower', x, d, { tag: 'ctowers', keep, trot: Math.PI, fireT: rand(1.5, 3) }));
  const out = finish();
  out.splice(out.indexOf(keep), 1); out.push(keep);
  return out;
}

// ---------------------------------------------------------------------------
function vossbergScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is Vossberg. The 3rd Airborne dropped on the Hohenbrücke at dawn: the ring is closed. Break the flak over the city and the citadel, and Vossberg falls.");
  brief(300, 'tinker', "Scope's busy today, Lead. Flak towers in the parks, guns in every ruin, and the citadel on its hill at the far end. I'll call what I see.");
  wave(1250, { type: 'cross', left: true, n: 6 });
  wave(1550, { type: 'sabre', xs: [180, 420] });
  wave(1850, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(2000, 'enemy', 'Vossberg command to all flak: enemy aircraft over the Stadtpark. Fire at will.');
  wave(2200, { type: 'lancer', xs: [160, 300, 440] });
  wave(2550, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(2850, { type: 'uturn', left: false, n: 6 });

  // Gyrfalcon, in a new jet
  // (every pass doubles back on itself; the third crosses three times)
  fn(3100, G => G.say('tinker', "Lead! Fast mover on the scope, coming in high. That's Gyrfalcon. They gave him a new jet. I'll mark his passes.", 'talk'));
  fn(3350, () => aceFlyby('L', { back: 1 }));
  wave(3800, { type: 'sabre', xs: [150, 450] });
  fn(3900, () => aceFlyby('BR', { back: 1 }));
  fn(4400, () => aceFlyby('R', { back: 2 }));
  wave(4450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  fn(5000, () => aceFlyby('BL', { back: 1 }));
  wave(5050, { type: 'cross', left: false, n: 5 });
  // the recall: he argues, and goes when he hears who wants him
  chat(5400, 'enemy', 'Gyrfalcon, this is Nordheim. You are recalled north. Break off and return at once. Acknowledge.');
  chat(5850, 'ace', "Negative, Nordheim! I nearly have him. Two more minutes and Kestrel is finished.");
  chat(6300, 'enemy', 'Gyrfalcon, this order comes from the Bureau, not from me. You are needed north tonight, and I will not say why on an open channel. Return. Now.');
  fn(6900, G => {
    G.ace.recalled = true; G.aceWarn = null;
    G.say('ace', "...Understood, Nordheim. Kestrel! It seems we finish this another day.", 'talk');
    G.later(2.2, () => vfAceSalute(G));
    G.later(5.4, () => { if (G.state === 'play') Sfx.music('vossbergfalls', { bar: true }); });   // he's gone: the city's music again
  });
  brief(7300, 'varga', "Recalled in the middle of a fight? Whatever Nordheim wants him for, it couldn't wait. I'll pass that up the line. Eyes on the city, Kestrel.");

  // the Neustadt
  wave(8050, { type: 'cross', left: true, n: 6 });
  wave(8300, { type: 'sabre', xs: [180, 420] });
  wave(8550, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8800, { type: 'lancer', xs: [170, 430] });
  chat(8950, 'sand', "...hello? Is anyone on this channel? Can anybody hear me?");
  wave(9050, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  chat(9280, 'tinker', "Lead, there's someone on our channel. Not one of ours. Major, are you getting this?");

  // Dr. Sand's call, in two quiet stretches with a scrap between
  brief(VF.CALL, 'varga', "Unknown station, this is Republic command. We hear you. Identify yourself.");
  brief(VF.CALL + 10, 'sand', "My name is Mirela Sand. Doctor Sand, Directorate Weapons Bureau. I want to come over to you, and I'm bringing the Aurora files.");
  brief(VF.CALL + 20, 'tinker', "Aurora... Major, that's the name from the Undercroft intercepts.");
  brief(VF.CALL + 30, 'varga', "Stay on this channel, Doctor. Kestrel, keep their heads down while we work this out.");
  wave(11450, { type: 'cross', left: false, n: 5 });
  wave(11600, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(11750, { type: 'uturn', left: true, n: 6 });
  brief(12150, 'sand', VF_ASK);
  brief(12160, 'varga', VF_WHERE);
  brief(12170, 'sand', "A grey staff car, white cloth on the aerial. I'll come north up the Kaiserallee, to your paratroopers at the bridge. Please don't shoot me.");
  brief(12180, 'varga', "Kestrel, cover that car. I want her alive.");
  fn(12200, G => vfCarCue(G));
  // (one attack on the car every five seconds or so, never two at once)
  wave(13550, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(13800, { type: 'sabre', xs: [180, 420] });
  chat(14150, 'enemy', 'All units, a staff car on the Kaiserallee is carrying a traitor. Destroy it. Destroy it!');
  wave(14400, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(14600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  fn(14800, G => vfBomberStrike(G));
  wave(15050, { type: 'cross', left: true, n: 6 });
  wave(15550, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  chat(15700, 'sand', "They're shooting at me from everywhere! Is that you up there? Please, keep doing whatever you're doing!");
  wave(15750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  fn(16000, G => vfBomberStrike(G));
  wave(16100, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(16350, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });

  // the citadel
  wave(VF.BRIDGE + 900, { type: 'hover', xs: [180, 420], drop: 'repair' });
  S.push({ d: VF.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const VOSSBERG_OBJECTIVES = [
  { id: 'towers', label: 'Bring down the flak towers', bonus: 450, frac: 0.67 },
  { id: 'garrison', label: 'Break the garrison', bonus: 400, frac: 0.6 },
  { id: 'sand', label: 'Get Dr. Sand to the bridge', bonus: 600, total: 1, hidden: true },
];
const VOSSBERG_ZONES = [
  [0, 'Vossberg'], [VF.PARK0 - 200, 'The Stadtpark'], [VF.GYR0 - 100, 'The old town'], [VF.NEU, 'The Neustadt'], [VF.SAND + 300, 'The Kaiserallee'],
  [VF.BRIDGE - 200, 'The Hohenbrücke'], [VF.BOSS - 100, 'The Citadel'],
];

// ---------------------------------------------------------------------------
// Gyrfalcon's last pass: no shots, a waggle of the wings, gone north
// ---------------------------------------------------------------------------
// Gyrfalcon at his most dangerous: the new jet crosses the screen faster,
// every pass doubles back with less warning than at the Eyrie, and each
// carries more than any pass before it, including a stick of bombs laid
// across your path.
const VF_ACE = { passDur: 1.75, quickWarn: 0.9, burstN: 6 };
function vfShots(k, six) {
  if (six) return [[0.2, 'flak'], [0.32, 'burst'], [0.44, 'stick'], [0.56, 'flak'], [0.66, 'missiles'], [0.8, 'fan']];
  if (k <= 3) return [[0.14, 'missiles'], [0.26, 'flak'], [0.36, 'stick'], [0.46, 'burst'], [0.56, 'fan'], [0.68, 'missiles']];
  return [[0.12, 'missiles'], [0.22, 'flak'], [0.32, 'burst'], [0.42, 'stick'], [0.5, 'fan'], [0.6, 'flak'], [0.7, 'missiles'], [0.8, 'burst']];
}
function vfAceInit(G) {
  aceInit(G);
  const A = G.ace;
  A.tracked = true; A.passFloor = 0.6;
  A.passDur = VF_ACE.passDur; A.quickWarn = VF_ACE.quickWarn; A.burstN = VF_ACE.burstN;
  A.flak2 = true; A.passShots = vfShots;
  A.lines = { 2: "Kestrel. You thought the Eyrie was the end of me? They build jets faster than you can shoot them down.", 6: "Still you fly like a farmer. A very lucky farmer." };
}

function vfAceSalute(G) {
  if (G.state !== 'play') return;
  const P0 = [-80, 360], P1 = [300, 300], P2 = [W + 80, -60];
  spawnAir('ace', bezPath(P0, P1, P2, 3.0), {
    ai: vfSaluteAI, draw: aceDraw, dur: 3.0, shots: [], si: 0, first: false, trailT: 0, flareCD: 0, burst: 0, burstT: 0,
    rot: headingOf(P1[0] - P0[0], P1[1] - P0[1]), bank: 0, vx: 0, vy: 0, invuln: true,
  });
  Sfx.flyby();
}
function vfSaluteAI(e, dt) {
  aceFlybyAI(e, dt);
  // the waggle
  e.bank = Math.sin(e.t * 9) * 0.7 * Math.sin(clamp(e.t / e.dur, 0, 1) * Math.PI);
}

// ---------------------------------------------------------------------------
// Dr. Sand's car
// ---------------------------------------------------------------------------
// it pulls out as she describes it: once her plea and Varga's question are over
function vfCarCue(G) {
  if (G.state !== 'play' || G.vfCar) return;
  const R = G.radio, waiting = [R.cur, ...R.queue].some(m => m && (m.text === VF_ASK || m.text === VF_WHERE));
  if (waiting) G.later(0.25, () => vfCarCue(G)); else vfSpawnCar(G);
}

function vfSpawnCar(G) {
  const at = G.rcam + H - 230, d = G.map.streets.reduce((q, s) => (Math.abs(s.d - at) < Math.abs(q - at) ? s.d : q), -1e9), y = groundY(d);     // the nearest side street
  G.vfCar = {
    escort: true, car: true, x: -40, y, sx: -40, sy: y, hp: VF.CAR_HP, max: VF.CAR_HP,
    spr: 'vfCar', lift: 0, t: 0, flash: 0, dead: false, leaving: false, tag: 'sand', smokeT: 0, rot: Math.PI / 2, i: 0,
    mode: 'enter', d, update: updateVfCar, draw: drawVfCar, flag: 0,
  };
  G.escorts.push(G.vfCar);
  const ob = G.objectives.find(q => q.id === 'sand');
  if (ob && ob.hidden) { ob.hidden = false; UI.updateObjectives(G); G.showNotice('NEW OBJECTIVE', ob.label, PC.yellow); }
  // (it pulls out while she's still talking: this follows Varga's order)
  const spot = () => {
    if (G.state !== 'play' || !friendAlive(G.vfCar)) return;
    if (G.briefActive()) { G.later(0.25, spot); return; }
    G.say('tinker', "There she is, Lead, out of the side street on your left! The grey car with the white flag.", 'tip');
  };
  G.later(1.0, spot);
}

function updateVfCar(e, dt) {
  const G = Game, m = G.map;
  e.flag += dt;
  if (e.mode === 'enter') {
    // out of a side street, onto the avenue
    const tx = m.roadX(e.d) + 7;
    e.x = Math.min(tx, e.x + 150 * dt);
    if (tx - e.x < 26) e.d += 60 * dt;      // turning north as it reaches the avenue
    e.y = groundY(e.d);
    e.rot = tx - e.x < 26 ? headingOf(tx - e.x + 0.01, -14) : Math.PI / 2;
    if (e.x >= tx - 1) e.mode = 'drive';
  } else if (e.mode === 'drive') {
    // north up the avenue, as fast as it can while keeping near the middle of your screen
    const want = clamp(G.scroll + (e.y - 470) * 0.6, 30, 140);
    e.v = e.v === undefined ? want : approach(e.v, want, 2, dt);
    e.d += e.v * dt;
    if (e.d >= VF.BRIDGE + 30) { e.d = VF.BRIDGE + 30; e.mode = 'safe'; vfCarSafe(G, e); }
    e.x = m.roadX(e.d) + 7; e.y = groundY(e.d);
    e.rot = headingOf(m.roadDX(e.d), -1);
    if (chance(dt * 6)) FX.add({ kind: 'smoke', x: e.x - dirX(e.rot) * 12, y: e.y - dirY(e.rot) * 12, size: 3, grow: 9, life: 0.7, alpha: 0.3, ground: true, layer: 'ground' });
  } else {
    // at the roadblock, with the paratroopers
    e.y = groundY(e.d);
    if (e.y > H + 60) { e.dead = true; e.gone = true; }
  }
  e.sx = e.x; e.sy = e.y;
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.06 : 0.14; smokePuff(e.x + rand(-4, 4), e.y + rand(-4, 4), rand(4, 7), { alpha: 0.5 }); }
  }
}

function vfCarSafe(G, e) {
  e.leaving = true;   // (no longer a target)
  for (const s of G.strikes) if (s.target === e) s.done = true;
  G.objectiveHit('sand');
  G.say('sefa', "Kestrel, Dunmore at the bridge. We've got her! One very nervous scientist and a briefcase she won't let go of.", 'brief');
  G.say('sand', "Thank you, whoever you are up there. Thank you. I didn't think I would get out of that city.", 'brief');
  G.say('varga', "A Bureau engineer, walking in with the Aurora files. That's a gift I didn't expect today. Dunmore, get her to the rear. Kestrel, back to work: the citadel's still up, and Vossberg doesn't fall until it does.", 'brief');
}

// a Raven runs in on the car
function vfBomberStrike(G) {
  const c = G.vfCar;
  if (c && friendAlive(c) && c.mode === 'drive') strikeBomber('raven', c, { dmg: STRIKE_KILL, speed: 130, air: { hp: 70 } });
}

// ---------------------------------------------------------------------------
// The Citadel
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  vfkeep: { spr: null, hp: 1150, rect: [62, 54], score: 25000, credits: 3500, size: 100, update: updateVfKeep, draw: drawVfKeep, onKill: vfKeepDown },
  vfradar: { spr: 'vfRadarBase', hp: 200, r: 20, score: 2000, credits: 260, size: 36, sh: 3, dish: true, update: updateVfRadar, onKill: vfRadarDown },
  vftower: { spr: 'vfTower', turret: 'vfTowerGun', hp: 230, rect: [26, 26], score: 2500, credits: 300, size: 50, sh: 4, turn: 2.2, update: updateVfTower, fire: fireVfTower, onKill: vfTowerDown },
});
for (const k of ['vfkeep', 'vfradar', 'vftower']) BOSS_PARTS.add(k);

function updateVfRadar(o, dt) { o.tx = o.sx; o.ty = o.sy; return true; }
function vfRadarDown(o) {
  const G = Game, k = o.keep;
  if (!k || k.dead) return;
  const left = k.radars.filter(q => !q.dead && q !== o).length;
  if (left === 1) G.say('tinker', "One radar down! Their barrages are getting sloppy. Get the other one!", 'tip');
  else if (left === 0) {
    k.deck = false; Sfx.alarm();
    G.say('enemy', 'Citadel fire control is blind! Both radars are gone!', 'talk');
    G.later(1.4, () => G.say('varga', "The keep's open, Kestrel! Bring it down!", 'tip'));
  }
}

// a fallen tower's sector passes to the keep (vfSectorSalvo)
function vfTowerDown(o) {
  const k = o.keep;
  if (!k || k.dead || k.vstate !== 'fight' || k.towerCalled) return;
  k.towerCalled = true;
  Game.say('enemy', 'Tower down! Keep batteries, take over its sector!', 'chatter');
}

// corner towers: twin heavy flak, a shell where you are and one where you're going
function updateVfTower(o, dt) {
  o.tx = o.sx; o.ty = o.sy;
  return !!Game.flags.vfFight;
}
function fireVfTower(o, dt, aim) {
  const p = Game.player;
  o.fireT -= dt;
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.3) return;
  o.fireT = rand(2.9, 3.6) / Game.diff; o.muzzle = 0.15;
  flakShell(o.sx, o.sy, p.x, p.y, 280, 10);
  Game.later(0.3, () => { if (!o.dead && p.alive) flakShell(o.sx, o.sy, clamp(p.x + p.vx * 0.7, 40, W - 40), clamp(p.y + p.vy * 0.7, 120, H - 60), 280, 10); });
  Sfx.flak();
}

// A fallen tower's sector, fired from the keep: three marked shells, one where
// you are, one where you're heading and one beside you
function vfSectorSalvo(o) {
  const G = Game, p = G.player;
  const lx = clamp(p.x + p.vx * 0.6, 40, W - 40), ly = clamp(p.y + p.vy * 0.6, 300, H - 50);
  const side = chance(0.5) ? -1 : 1;
  [[p.x, p.y], [lx, ly], [p.x + side * 80, p.y + rand(-50, 50)]].forEach(([x, y], i) =>
    G.later(i * 0.12, () => addMark(clamp(x, 24, W - 24), clamp(y, 300, H - 30), { r: 34, dur: 1.5, dmg: 14, src: [o.x, o.d] })));
  Sfx.flak();
}

// Box barrages: marked shells that land in a wall, a ring or a column, always
// with a gap to slip through. Aimed at you while either radar is up.
function vfBarrage(o) {
  const G = Game, p = G.player;
  const blind = o.radars.every(q => q.dead);
  const px = blind ? clamp(p.x + rand(-140, 140), 60, W - 60) : clamp(p.x + p.vx * 0.4, 40, W - 40);
  const py = blind ? clamp(p.y + rand(-120, 120), 320, H - 70) : clamp(p.y + p.vy * 0.4, 320, H - 70);
  const pat = ['wall', 'ring', 'column', 'wall', 'ring'][o.pat++ % 5];
  const dur = o.ph2 ? 1.7 : 1.95, spots = [];
  if (pat === 'wall') {
    const n = 8, slot = clamp(Math.round((px - 37) / 75), 0, n - 1);
    const gap = clamp(slot + Math.round(rand(-2, 2)), 0, n - 2);
    for (let k = 0; k < n; k++) if (k !== gap && k !== gap + 1) spots.push([37 + k * 75, py]);
  } else if (pat === 'ring') {
    const n = 9, gap = Math.floor(rand(0, n));
    for (let k = 0; k < n; k++) if (k !== gap && k !== (gap + 1) % n) { const a = k * TAU / n; spots.push([px + Math.cos(a) * 92, py + Math.sin(a) * 92]); }
    spots.push([px, py]);
  } else {
    const n = 7, gap = 1 + Math.floor(rand(0, n - 2));
    for (let k = 0; k < n; k++) if (k !== gap) spots.push([px, 300 + k * 72]);
    for (const dx of [-70, 70]) spots.push([clamp(px + dx, 30, W - 30), clamp(py + rand(-40, 40), 300, H - 40)]);
  }
  spots.forEach(([x, y], i) => G.later(i * 0.05, () => addMark(clamp(x, 20, W - 20), clamp(y, 60, H - 20), { r: 36, dur, dmg: 16, src: [o.x, o.d] })));
  Sfx.flak();
}

// The keep's tempo: a fifth slower than it was while all four towers stand,
// and 10% quicker for each tower that falls (1.12x the old rate with none
// left). Each fallen tower's sector also passes to the keep, which shells it
// with small marked salvos (vfSectorSalvo), so the fight doesn't slacken once
// the towers are gone.
function vfTempo(o) {
  const down = o.towers ? o.towers.filter(q => q.dead).length : 0;
  return 0.8 * (1 + 0.1 * down);
}

function updateVfKeep(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-70, 70), o.sy + rand(-60, 60), rand(18, 34), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight' || !p.alive || G.state !== 'play') return false;
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; G.shake(12);
    G.say('enemy', 'The keep is burning! Rocket batteries, fire everything!', 'talk');
  }
  const blind = o.radars.every(q => q.dead), tempo = vfTempo(o);
  o.curT -= dt;
  if (o.curT <= 0) { o.curT = (blind ? 6.8 : o.ph2 ? 4.4 : 5.2) / G.diff / tempo; vfBarrage(o); }
  const down = o.towers.filter(q => q.dead).length;
  if (down) {
    o.flakT = (o.flakT == null ? 1.2 : o.flakT) - dt;
    if (o.flakT <= 0) { o.flakT = rand(3.6, 4.4) / down / G.diff; vfSectorSalvo(o); }
  }
  if (!o.deck) {
    o.fanT -= dt;
    if (o.fanT <= 0) { o.fanT = (o.ph2 ? 2.1 : 2.7) / G.diff / tempo; eFan(o.sx, o.sy + 50, aimFrom(o.sx, o.sy + 50), o.ph2 ? 7 : 6, 0.72, 195, SPR.bRed, 7); Sfx.eshot(); }
  }
  if (o.ph2) {
    o.rktT -= dt;
    if (o.rktT <= 0) {
      o.rktT = 5.3 / G.diff / tempo / ngpMslR('keep');
      const n = ngpMslN(7, 'keep');   // (7 across 96px and 1.56 rad; more in NG+, the same fan)
      for (let k = 0; k < n; k++) G.later(k * 0.14 * 7 / n, () => { if (!o.dead && o.vstate === 'fight') launchMissile(o.sx + (k / (n - 1) - 0.5) * 96, o.sy + 40, Math.PI + (k / (n - 1) - 0.5) * 1.56, {}); });
      Sfx.missile();
    }
    if (chance(dt * 5)) smokePuff(o.sx + rand(-50, 50), o.sy + rand(-40, 40), rand(10, 14), { alpha: 0.45 });
  }
  return false;
}

function vfKeepDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true;
  for (const q of [...o.radars, ...o.towers]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0; G.marks = [];
  G.say('enemy', 'Citadel to Vossberg command... the keep is lost. Vossberg is... ', 'talk');
  for (let k = 0; k < 18; k++) G.later(k * 0.14, () => explosion(o.sx + rand(-80, 80), o.sy + rand(-70, 70), rand(24, 44), { ground: true }));
  G.later(2.6, () => {
    explosion(o.sx, o.sy, 150, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 220, grow: 300, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.65; G.shake(26);
  });
  G.later(3.2, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 120, decalRubble(70, 60));
    for (const dx of [-40, 0, 40]) G.smokers.push({ x: o.x + dx, d: o.d + rand(-20, 20), t: 50, rate: 0.05, size: 18, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

function drawVfKeep(ctx, o) {
  const wreck = o.vstate === 'wreck';
  drawSpr(ctx, SPR.vfKeep, o.sx, o.sy, 0, 1, 1, 1, 'cast');
  drawSpr(ctx, wreck ? SPR.vfKeepWreck : SPR.vfKeep, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, SPR.vfKeep, o.sx, o.sy, 0, 1, 0.2, 1, 'white');
  // armored: the roof shutters closed; open: the flak pits on the roof show
  if (!wreck && !o.deck) {
    for (const [x, y] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) drawSpr(ctx, SPR.vfPit, o.sx + x, o.sy + y);
    if (Math.floor(Game.t * 4) % 2) { ctx.fillStyle = PC.redHi; ctx.fillRect(o.sx - 3, o.sy - 3, 6, 6); }
  }
}

// --- art ----------------------------------------------------------------------
function drawVfCarSpr(g) {
  // a grey Directorate staff car, nose up, white cloth on the aerial
  g.beginPath(); g.roundRect(-8, -16, 16, 32, 5); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#4a4942', '#88867b', '#4a4942']), '#0e0f0d', 1);
  g.fillStyle = '#2b2c26'; g.fillRect(-6, -7, 12, 6); g.fillRect(-6, 6, 12, 4);
  g.fillStyle = '#5d8aa0'; g.fillRect(-5, -6, 10, 4);
  g.fillStyle = '#1b1d1a'; for (const s of [-1, 1]) { g.fillRect(s * 8 - 1.5, -12, 3, 6); g.fillRect(s * 8 - 1.5, 7, 3, 6); }
  g.fillStyle = '#e3c24e'; g.fillRect(-6, -16, 3, 2); g.fillRect(3, -16, 3, 2);
}
function drawVfCar(ctx, e) {
  drawSpr(ctx, SPR.vfCar, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, SPR.vfCar, e.x, e.y, e.rot, 1, 0.7, 1, 'white');
  // the white flag streaming off the aerial
  const ax = e.x + dirX(e.rot) * 8 + Math.cos(e.rot) * 6, ay = e.y + dirY(e.rot) * 8 + Math.sin(e.rot) * 6;
  const bx = -dirX(e.rot), by = -dirY(e.rot), w = Math.sin(e.flag * 14) * 2;
  ctx.fillStyle = '#ebe9e0';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + bx * 12 + by * w, ay + by * 12 - bx * w); ctx.lineTo(ax + bx * 10 + by * (w + 5), ay + by * 10 - bx * (w + 5)); ctx.lineTo(ax + by * 5, ay - bx * 5); ctx.closePath(); ctx.fill();
}
function drawVfKeepSpr(g, wreck = false) {
  // a square flak keep: thick walls, four roof gun pits, a fire-control top
  g.beginPath(); g.rect(-62, -54, 124, 108);
  fillStroke(g, wreck ? '#2b2c26' : linGrad(g, -62, -54, 62, 54, ['#88867b', '#5d5c55', '#383a35']), '#0e0f0d', 2);
  g.fillStyle = 'rgba(14,15,13,0.35)'; for (let y = -46; y < 54; y += 12) g.fillRect(-60, y, 120, 1.5);
  for (const [x, y] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) {
    g.beginPath(); g.rect(x - 13, y - 13, 26, 26); fillStroke(g, wreck ? '#1b1d1a' : '#4a4942', '#0e0f0d', 1.2);
    if (!wreck) { g.fillStyle = '#717068'; g.fillRect(x - 10, y - 10, 20, 20); g.fillStyle = '#5d5c55'; for (let k = -8; k < 10; k += 4) g.fillRect(x - 10, y + k, 20, 1); }
  }
  g.beginPath(); g.rect(-14, -14, 28, 28); fillStroke(g, wreck ? '#5a2116' : '#3d3e37', '#0e0f0d', 1.2);
  g.fillStyle = EN_RED; g.fillRect(-62, 50, 124, 4);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.7)'; for (let i = 0; i < 14; i++) g.fillRect(-56 + (i * 31) % 110, -48 + (i * 43) % 96, 12, 9); }
}
function drawVfTowerSpr(g) {
  g.beginPath(); g.rect(-26, -26, 52, 52); fillStroke(g, linGrad(g, -26, -26, 26, 26, ['#717068', '#4a4942']), '#0e0f0d', 1.6);
  g.fillStyle = '#383a35'; for (const [x, y] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) g.fillRect(x - 4, y - 4, 8, 8);
  g.fillStyle = EN_RED; g.fillRect(-26, 22, 52, 3);
}
function drawVfTowerGun(g) {
  g.beginPath(); g.arc(0, 0, 13, 0, TAU); fillStroke(g, '#4f4e48', '#0e0f0d', 1.2);
  g.fillStyle = '#121310'; g.fillRect(-6, -32, 4, 22); g.fillRect(2, -32, 4, 22);
  g.fillStyle = '#717068'; g.fillRect(-8, -12, 16, 6);
}
function drawVfRadarBase(g) {
  g.beginPath(); g.arc(0, 0, 18, 0, TAU); fillStroke(g, '#5d5c55', '#0e0f0d', 1.2);
  g.fillStyle = '#383a35'; g.fillRect(-3, -3, 6, 6);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1; for (const a of [0.6, 2.2, 3.9, 5.4]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); g.stroke(); }
}
function buildVossbergSprites() {
  SPR.vfCar = new PSprite(24, 40, drawVfCarSpr);
  SPR.vfKeep = new PSprite(136, 120, g => drawVfKeepSpr(g));
  SPR.vfKeepWreck = new PSprite(136, 120, g => drawVfKeepSpr(g, true));
  SPR.vfTower = new PSprite(60, 60, drawVfTowerSpr);
  SPR.vfTowerGun = new PSprite(30, 70, drawVfTowerGun);
  SPR.vfRadarBase = new PSprite(40, 40, drawVfRadarBase);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function vossbergInit(G) {
  G.vfCar = null; G.vfKeep = null;
  vfAceInit(G);
}

function vossbergUpdate(G, dt) {
  // Gyrfalcon's marked approach
  const w = G.aceWarn;
  if (w) {
    w.t += dt;
    if (w.t >= w.dur) { G.aceWarn = null; if (G.state === 'play' && !G.flags.bossAt && !G.ace.recalled) launchAce(w.P, false, w.opts); }
  }
  // Sand's car destroyed: the mission goes with it
  const c = G.vfCar;
  if (c && c.dead && !c.gone && G.state === 'play') {
    G.outcome = 'lost'; G.state = 'dead'; G.endT = 5.5;
    G.failReason = 'Dr. Sand lost';
    G.radio.queue.length = 0; G.radio.cur = null;
    G.player.invuln = 99;
    G.say('varga', "Her car's gone, Kestrel. And whatever she was carrying with it. Come home.", 'brief');
    G.later(0.9, () => G.showBanner('MISSION FAILED', "Dr. Sand's car is destroyed", 3.6, PC.redHi));
    Sfx.music(null);
  }
}

// debug jumps: put Sand's car on the avenue when jumping into her run
function vossbergJumped(G, d) {
  G.aceWarn = null;
  if (d > 3350 && d < 6900) aceTheme(G);
  else { G.flags.gyrTheme = d >= 6900; Sfx.music('vossbergfalls', { bar: true }); }
  if (d >= 6900 && G.ace) G.ace.recalled = true;
  if (G.vfCar) { G.vfCar.dead = G.vfCar.gone = true; G.escorts = G.escorts.filter(e => e !== G.vfCar); G.vfCar = null; }
  if (d > VF.SAND + 650 && d < VF.BRIDGE - 400) {
    vfSpawnCar(G);
    const c = G.vfCar;
    c.mode = 'drive'; c.d = G.rcam + H - 470; c.x = G.map.roadX(c.d) + 7; c.y = groundY(c.d);
  }
}

function vossbergStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'vfkeep' && !q.dead);
  if (!o) return;
  G.vfKeep = o;
  G.showBanner('WARNING', 'The Citadel', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.2, () => G.say('tinker', "That's the citadel, Lead. The keep's armored, and those two radar dishes put the barrages around you. Look for the gap in every one, and knock the dishes out.", 'brief'));
  G.later(8.5, () => {
    if (o.dead) return;
    o.vstate = 'fight'; o.curT = 1.5;
    G.flags.vfFight = true; bossEngage();
  });
  loopWaves(G, [
    { type: 'sabre', xs: [160, 300, 440], missile: true }, { type: 'vulture', xs: [170, 430] }, { type: 'cross', left: false, n: 6 },
    { type: 'transport', x: 160, drop: 'ammoMain', escorts: true }, { type: 'sabre', xs: [150, 300, 450], missile: true },
    { type: 'uturn', left: true, n: 6 }, { type: 'hover', xs: [170, 300, 430], drop: 'repair' }, { type: 'vulture', xs: [300] },
    { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true },
  ], 10, () => !o.dead && o.vstate !== 'wreck', 12);
}

function vossbergBar(G) {
  const o = G.vfKeep;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const radars = o.radars.filter(q => !q.dead).length;
  return ['THE CITADEL', o.hp / o.def.hp, o.deck ? 'RADARS ' + radars : o.ph2 ? 'BURNING' : 'KEEP OPEN'];
}

// Sand's car, in the status row while it's running
function vossbergDrawHud(ctx, G) {
  const c = G.vfCar;
  if (!c || c.gone || c.mode === 'safe') return;
  const sy = LH - 31, sh = 12, bw = 96, bx = Math.round((LW - bw) / 2);
  hudBox(ctx, bx, sy, bw, sh);
  const f = clamp(c.hp / c.max, 0, 1), col = f > 0.55 ? PC.greenHi : f > 0.3 ? PC.yellow : PC.redHi;
  const hot = G.strikes.some(s => s.target === c) && Math.floor(G.t * 6) % 2 === 0;
  ctx.fillStyle = hot ? PC.redHi : CAST.sand.color; ctx.fillRect(bx + 1, sy + 1, 2, sh - 2);
  Font.draw(ctx, 'DR. SAND', bx + 6, sy + 3, hot ? PC.redHi : PC.bone);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.ceil(f * 10) ? col : '#383a35'; ctx.fillRect(bx + 52 + i * 4, sy + 4, 3, 4); }
}
