'use strict';
// ---------------------------------------------------------------------------
// Operation Seawall (Act V, mission 30): Cape Merrow in reverse. Brask's task
// force comes round the Nordmark and puts the 4th Marines ashore at
// Sturmhaven, Hohenwacht's port, behind the capital.
//
// Up the coast with the fleet: Halvard and Torsk, and the first wave of
// landing craft in the lane between them and the shore. Headland batteries
// range on the craft, torpedo boats run at them, and a sea fort sits on its
// rock in the lane. In a lull Juno and Pip break off for Gold beach, up the
// coast. Red beach: the Seawall itself, a concrete wall of casemates behind
// the surf; the first wave turns in and lands under it. Then Sturmhaven (the
// harbor on your left, the town on your right) as the second wave comes up
// behind you, and Batterie Sturm's twin turrets shelling it.
// Boss: the Lindwurm, a ground-effect sea skimmer, out of its pen into
// Sturmhaven bay as the second wave crosses it. It runs across the bay at
// speed, down it, up it from behind, and hooks round through it: rockets on
// you, marked missiles on the craft (one from each rack: kill a rack and the
// craft live), a nose turret. Below half it lays flak mines in its wake. It
// flies so low that bombs and rockets reach it as well as missiles.
// ---------------------------------------------------------------------------

const SWL = {
  FLEET: 300, OUTER0: 2300, FORT: 3950, SPLIT: 5550, RED0: 7300, LAND: 8900, WALL1: 10300,
  WAVE2: 9750, TOWN0: 11100, TOWN1: 15100, BAT0: 15500, BAT1: 18500, BOSS: 19700,
  LC_HP: 100, DD_HP: 150,
  LEAD_UP: 170,       // where the lead destroyer sits on screen while the first wave goes in
  LAND_SCROLL: 34,    // the scroll while it does
};
SWL.GEN_END = SWL.BOSS + 1700;
// the coast: the sea on your left all the way up, then Sturmhaven bay
// the sea: a chain of overlapping ellipses keeps the shore between x 282 and
// 307 the whole way up, room for the fleet to steer round what's in its way
const SW_LAKES = [];
for (let d = -600, i = 0; d < SWL.BOSS; d += 1200, i++) SW_LAKES.push({ x: -120 + (i % 3) * 6, d, rx: 425 - (i % 2) * 6, ry: 1700 });
// the sea fort's rock: the fleet splits round it, a destroyer each side
const SW_ISLE = { x: 138, d: SWL.FORT, rx: 42, ry: 62 };
SW_LAKES.push({ x: -18, d: 9400, rx: 322, ry: 1600 });            // Red beach
SW_LAKES.push({ x: 150, d: SWL.BOSS + 520, rx: 330, ry: 1000 });  // Sturmhaven bay
for (const L of SW_LAKES) L.isl = [SW_ISLE];   // every lake that reaches the rock knows it's land

// the lie of the land, by distance: bluffs over the sea, sand, quay (0..1 each)
const swSand = d => smooth01(SWL.RED0, SWL.RED0 + 300, d) * (1 - smooth01(SWL.WALL1 - 300, SWL.WALL1, d));
const SW_QUAY0 = SWL.TOWN0 - 210, SW_QUAY1 = SWL.TOWN1 + 130;
const swQuay = d => (d > SW_QUAY0 && d < SW_QUAY1 ? 1 : 0);
const swBluff = d => 0.75 * smooth(500, 900, d) * (1 - 0.7 * smooth(5600, 6000, d)) * (1 - smooth(SWL.RED0 - 260, SWL.RED0 - 60, d))
  + 0.8 * smooth(SW_QUAY1 + 40, SWL.BAT0 + 240, d) * (1 - smooth(SWL.BOSS - 60, SWL.BOSS + 260, d)) + 0.7 * smooth(SWL.BOSS + 860, SWL.BOSS + 1000, d);
const swHeath = d => Math.max(smooth(2050, 2350, d) * (1 - smooth(5450, 5800, d)), smooth(SW_QUAY1, SWL.BAT0 + 60, d), 0.6 * swSand(d));
const SW_STREETS = [-60, 560, 1180, 1800, 2430, 3060, 3680, 4130].map(q => SWL.TOWN0 + q);
const SW_PLACES = [
  [1, SW_STREETS[1], SW_STREETS[1] + 205, 'market'], [1, SW_STREETS[2] + 205, SW_STREETS[2] + 410, 'park', 1], [1, SW_STREETS[4], SW_STREETS[4] + 210, 'townhall'], [1, SW_STREETS[5] + 210, SW_STREETS[6], 'church0'],
];
// Sturmhaven's guns, among its houses and sheds
const SW_CITY = [['aa', 370, 300], ['flak', 480, 550], ['ftower', 520, 900], ['sam', 520, 1200], ['aa', 360, 1500], ['lance', 500, 1800], ['flak', 380, 2100], ['aa', 520, 2400], ['ftower', 372, 2700],
  ['hailstorm', 500, 3000], ['sam', 380, 3300], ['flak', 520, 3600], ['lance', 380, 3850], ['swgun', 350, 380, { tag: 'coast' }], ['swgun', 350, 1300, { tag: 'coast' }], ['swgun', 350, 2200, { tag: 'coast' }], ['swgun', 350, 3100, { tag: 'coast' }]]
  .map(([k, x, d, o]) => [k, x, SWL.TOWN0 + d, o]);

Object.assign(KIT, {
  seawall(v) {      // 40 of the Seawall, the sea to its west; v 1: the bastion at its end
    const r = new Relief(80, 96, { rot: this.a }), c = MAT.concrete, seams = (u, y, h) => (Math.abs(((y + 100) % 20) - 10) > 9.3 ? -0.2 : 0) + speck(0.2)(u, y, h);
    if (v) {
      r.box(0, 0, 34, 32, 16, { top: c, tone: seams, face: (u, z) => (z > 8 && z < 12 && Math.abs(u) < 10 ? -0.75 : ((z % 5) < 0.8 ? -0.14 : 0)) }); r.box(0, 0, 26, 24, 19, { top: c, tone: speck(0.24) }); r.box(-3, -2, 9, 9, 23, { top: MAT.dark, wall: MAT.steel });
      r.box(-15, 0, 4, 26, 18, { top: c, tone: u => 0.1 }); return r;
    }
    r.add((x, y) => (Math.abs(y) > 21 ? -1 : 1.5 + (x + 6) * 0.95), 26, -10, 0, 0, { top: c, hw: 6, hl: 21, tone: (u, y) => 0.12 + (Math.abs(((y + 100) % 10) - 5) > 4.4 ? -0.16 : 0) }, { box: [6, 21] });       // the glacis the sea breaks on
    r.box(2, 0, 13, 42, 13, { top: c, tone: seams }); r.box(-5, 0, 3.4, 42, 17, { top: c, tone: () => 0.16 });
    for (const y of [-13, 0, 13]) r.box(-5, y, 4.4, 4, 16, { top: MAT.dark });
    for (const y of [-14, 6]) r.box(11, y, 5, 4.4, 10, { top: c });
    return r;
  },
  slipshed(v) {     // a building shed at the head of a slip: arched roof, its doors on the water (west)
    const r = new Relief(150, 110, { rot: this.a }); r.vault(0, 0, 58, 108, 20, 24, { top: MAT.tin, wall: MAT.brick, tone: (u, y) => ribs(6)(u, y) + (Math.abs(Math.abs(u) - 13) < 2.4 ? -0.4 : 0), face: windows(10, 5, 14, { w: 6 }) }, Math.PI / 2); return r;
  },
});

const SW_BATTERY = [[430, SWL.BAT0 + 850], [470, SWL.BAT0 + 2000]];      // Batterie Sturm's turrets: the road goes round behind them

function generateSeawall(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x5ea3a1e0, stops: NORTH_STOPS, end: SWL.GEN_END, shade: shadeSeawall, paint: paintSeawall, ragged: 9,
    road: { x: 440, amp: 22, from: -200, to: SWL.BOSS - 200 }, lakes: SW_LAKES, cover: () => 0,
    wood: d => (d > SW_QUAY0 && d < SW_QUAY1 ? 0 : 0.42 - 0.24 * swHeath(d) - 0.12 * swSand(d) + 0.3 * smooth(SWL.BOSS - 300, SWL.BOSS + 200, d)),
  }), { prop, patch, link } = T;
  // one rock, one shape: every stretch of sea that reaches it agrees where it is
  for (const L of m.lakes) for (const i of L.isl) i.ph = m.lakes[0].isl[0].ph;
  // where the sea comes in, the road keeps back from it (worked out once, every 50)
  { const base = m.roadX, need = [], N = Math.ceil(SWL.GEN_END / 50) + 12, at = (L, i) => L[clamp(i, 0, N - 1)]; for (let i = 0; i < N; i++) need.push(Math.max(0, swShoreX(m, Math.min(i * 50, SWL.BOSS - 700)) + 128 - base(i * 50), ...SW_BATTERY.map(([x, d]) => (Math.abs(i * 50 - d) < 80 ? x + 64 - base(i * 50) : 0))));
    const far = need.map((_, i) => { let v = 0; for (let k = -5; k <= 5; k++) v = Math.max(v, at(need, i + k)); return v; }), push = far.map((_, i) => { let v = 0; for (let k = -5; k <= 5; k++) v += at(far, i + k) / 11; return v; });
    m.roadX = d => { const q = d / 50, i = Math.floor(q); return base(d) + lerp(at(push, i), at(push, i + 1), q - i); }; m.roads[0].x = m.roadX; }
  const road = m.roadX, shore = d => swShoreX(m, d), out = { a: d => Math.atan2(shore(d + 16) - shore(d - 16), 32) };
  const crater = (x, d, r, wet = 0.3) => { if (!m.onRoad(x, d, r) && T.isFree(x, d, r) && !T.onLink(x, d, r) && !m.wetNear(x, d, r) && m.craters.every(k => Math.abs(k.d - d) > 40 || dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.62)) m.craters.push({ x, d, r, wet: R.chance(wet) }); };

  // ---- rocks: crags along the headlands' waterline, a rocky point at each end of the sand ----
  const stack = (a, b, step) => { for (let d = a; d < b; d += R.range(...step)) { const r = R.range(15, 27), x = shore(d) + R.range(0, 18); if (m.crags.every(o => dist2(o.x, o.d, x, d) > (o.r + r + 8) ** 2)) m.crags.push(Object.assign(landBlob(R, x, d, r, 0.8), { h: r * R.range(0.55, 0.9) })); } };
  stack(240, SWL.RED0 - 230, [90, 190]); stack(SW_QUAY1 + 90, SWL.BOSS - 160, [80, 170]); stack(SWL.BOSS + 900, SWL.GEN_END, [70, 130]);
  m.swBoulders = [];
  const point = (a, b) => {
    for (let d = a; d < b; d += R.range(12, 22)) {
      const f = 1 - Math.abs((d - (a + b) / 2) / ((b - a) / 2)), sx = shore(d);
      for (let n = 0; n < 1 + (f > 0.4) + (f > 0.75); n++) {
        const r = R.range(7, 11) + f * 3, x = sx + R.range(-30, 18) * (0.5 + f * 0.6), dd = d + R.range(-8, 8);
        if (m.swBoulders.some(k => dist2(k.x, k.d, x, dd) < (k.r + r - 6) ** 2)) continue;
        m.swBoulders.push({ x, d: dd, r, wet: x < sx + 2 }); m.props.push({ k: R.chance(0.6) ? 'boulder' : 'rock', v: R.int(9, 17), a: 0, x, d: dd });
      }
    }
    const d = (a + b) / 2; for (const [dx, dd, r] of [[6, 0, 26], [14, 52, 20], [12, -56, 19]]) m.crags.push(Object.assign(landBlob(R, shore(d + dd) + dx, d + dd, r, 0.8), { h: r * 0.8 }));
  };
  point(SWL.RED0 - 200, SWL.RED0 + 230); point(SWL.WALL1 - 230, SWL.WALL1 + 170);
  m.rocks = m.crags.slice();      // (what the fleet steers round)
  const onBoulder = (x, d, r) => m.swBoulders.some(k => dist2(k.x, k.d, x, d) < (k.r + r) ** 2), arena = (x, d) => d > SWL.BOSS - 120 && x < 470;

  // ---- the sea fort: a gun platform cast onto its rock ----
  { const { x, d } = SW_ISLE; patch('concrete', x - 26, x + 26, d - 53, d + 52, { c: 18, n: 2, seed: 3 }); for (const [k, v, dx, dd, a] of [['pillbox', 1, 13, -34, 0], ['hut', 2, -13, 38, 0], ['lampmast', 0, 20, 8, 0], ['crates', 3, -18, 4, 0.2]]) prop(k, v, a, x + dx, d + dd); }

  // ---- Red beach: the wall, stakes and hedgehogs on the sand, wire and a trench behind ----
  const W0 = SWL.RED0 + 190, W1 = SWL.WALL1 - 190, B0 = SWL.RED0 - 60, B1 = SWL.WALL1 + 60, along = (a, b, step, off, wob = 0) => { const p = []; for (let d = a, i = 0; d <= b; d += step, i++) p.push([shore(d) + off + (i % 2 ? wob : -wob), d]); return p; };
  for (let d = W0 + 20; d < W1; d += 40) { prop('seawall', 0, out.a(d), shore(d) + 63, d); for (const e of [-12, 12]) T.solid(shore(d) + 63, d + e, 15); }
  for (const d of [W0 - 4, W1 + 4]) prop('seawall', 1, out.a(d), shore(d) + 62, d, 22);
  for (let d = W0 + 10; d < W1; d += R.range(27, 38)) { prop('hedgehog', R.int(0, 3), 0, shore(d) + 14 + R.range(-6, 6), d); if (R.chance(0.4)) prop('hedgehog', R.int(0, 3), 0, shore(d + 9) + 34 + R.range(-5, 5), d + 9); }
  const ditch = along(W0 + 20, W1 - 20, 34, 108, 8); m.trenches = trenchGaps([{ d: (W0 + W1) / 2, pts: ditch, w: 3.4, long: (W1 - W0) / 2 }], (x, d) => m.onRoad(x, d, 8));
  const inTrench = (x, d, r) => d > W0 - r && d < W1 + r && distToPolyline(x, d, ditch.filter(p => Math.abs(p[1] - d) < 80)) < 10 + r;
  m.wires = [along(W0, W1, 40, 84), along(SWL.BAT0 + 200, SWL.BAT1 - 100, 60, 96)];
  m.reserve = (x, d, r) => onBoulder(x, d, r) || arena(x, d) || inTrench(x, d, r);
  // what was a resort: villas behind the sand, most of them shelled out
  for (let d = B0 + 80; d < B1; d += R.range(120, 210)) { const x = road(d) + R.pick([62, 66, 116, -58]); if (x < 30 || x > 574 || !m.open(x, d, 24)) continue; const g = R.chance(0.6); patch(g ? 'ash' : 'lawn', x - 29, x + 29, d - 30, d + 30, { c: 7, n: 7 }); prop(g ? 'ruin' : 'villa', g ? R.int(0, 9) : R.int(0, 5), R.pick([0, Math.PI / 2]), x, d, 23); }
  for (let i = 0; i < 50; i++) crater(R.range(330, W + 10), R.range(B0, B1), R.range(6, 14));

  // ---- the coast road: villages, a hamlet's jetties, fields inland of the bluffs ----
  const A = d => Math.atan2(m.roadDX(d), 1), fits = (x, d, r) => m.open(x, d, r) && x < W + 10;
  landVillage(m, R, T, { x: road, a: A, v0: 1020, v1: 1700, church: { s: 1, v: 1330, k: 1 }, fits });
  landVillage(m, R, T, { x: road, a: A, v0: 5900, v1: 6420, big: 0.2, fits });
  for (const [d, n] of [[1130, 4], [6040, 3]]) for (let i = 0; i < n; i++) {       // (the jetties end well inshore of the fleet)
    const q = d + i * 86, x = shore(q); prop('pier', 40, Math.PI / 2, x - 12, q); m.rocks.push({ x: x - 16, d: q, r: 20 }); T.solid(x + 8, q, 14); if (R.chance(0.85)) prop('trawler', R.int(0, 3), R.pick([1, -1]) * Math.PI / 2, x - 18, q + 20);
    if (m.open(x + 32, q + 2, 20)) { prop('fishshed', R.int(0, 5), Math.PI, x + 32, q + 4, 22); patch('gravel', x + 2, x + 56, q - 26, q + 32, { c: 8, n: 9 }); } if (m.open(x + 40, q - 38, 12)) prop('dryrack', i, 0.1, x + 40, q - 38, 13);
  }
  const west = d => road(d) - shore(d) - 52 - 26 * swBluff(d), crop = (v, k, prev, t) => (swHeath(v) > 0.4 ? R.pick(['rough', 'pasture', 'rough', 'hay']) : t);
  m.grids = [parcelGrid(R, { x: road, s: 1, d0: -60, d1: SW_QUAY0 - 40, u0: 19, n: 2, gaps: [[980, 1730], [5870, 6450]], type: crop }),
    parcelGrid(R, { x: road, s: -1, d0: -60, d1: 2050, u0: 19, n: 1, max: west, gaps: [[980, 1730]], type: crop }), parcelGrid(R, { x: road, s: -1, d0: 5600, d1: SWL.RED0 - 240, u0: 19, n: 1, max: west, gaps: [[5870, 6450]], type: crop })];
  for (const [G, i] of [[m.grids[0], 1], [m.grids[0], 4]]) { const p = G.cols[0].ps.filter(q => q.type !== 'village' && q.v1 - q.v0 > 120 && swHeath((q.v0 + q.v1) / 2) < 0.2)[i]; if (p && fits(road((p.v0 + p.v1) / 2) + 80, (p.v0 + p.v1) / 2, 40)) landFarm(m, R, T, G, p, A); }

  // ---- Sturmhaven: the quay with its cranes and wagons, sheds behind it, the town uphill ----
  const railX = d => shore(d) + 17; m.tracks.push({ x: railX, d0: SW_QUAY0 + 24, d1: SW_QUAY1 - 26 });
  for (let d = SW_QUAY0 + 90, i = 0; d < SW_QUAY1 - 60; i++) {
    const k = i % 3; if (k === 0) prop('quaycrane', R.int(0, 9), Math.PI - out.a(d), railX(d), d); else { const n = R.int(1, 3); for (let q = 0; q < n; q++) prop('wagon', R.int(0, 3), out.a(d + q * 38), railX(d + q * 38), d + q * 38); d += (n - 1) * 38; }
    d += R.range(76, 120);
  }
  for (let d = SW_QUAY0 + 40; d < SW_QUAY1 - 30; d += R.range(24, 60)) prop(R.pick(['crates', 'crates', 'cabledrum', 'crates', 'lorry']), 0 + R.int(0, 0), R.range(-0.2, 0.2), shore(d) + 2.5, d);
  for (let d = SW_QUAY0 + 150; d < SW_QUAY1 - 90; d += R.range(210, 330)) if ([700, 1600, 2600, 3400].every(q => Math.abs(SWL.TOWN0 + q - d) > 95)) { const b = R.chance(0.4); prop(b ? 'barge' : 'trawler', R.int(0, 3), out.a(d), shore(d) - (b ? 19 : 16), d); m.rocks.push({ x: shore(d) - 16, d, r: 13 }); }
  cityQuarter(m, R, T, {
    streets: SW_STREETS, places: SW_PLACES, guns: SW_CITY, xa: d => shore(d) + 33, half: 30, step: 206, hit: d => 0.1 + 0.08 * Math.sin(d * 0.004),
    fill: (B, R2) => (B.s < 0 ? (R2.chance(0.8) ? 'dock' : 'court') : B.d0 > SWL.TOWN1 - 420 ? 'terraces' : R2.pick(['court', 'court', 'terraces', 'slabs', 'court'])),
  });
  cityAvenue(m, R, T, SWL.TOWN0, SWL.TOWN1 - 60, { half: 30 }); cityWrecks(m, R, T, 12, [['car', 1], ['lorry', 2], ['hedgehog', 0]], x => x > 340);

  // ---- Batterie Sturm: two turrets on their aprons, magazines dug in behind, barracks, wire ----
  const BT = [[430, SWL.BAT0 + 850], [470, SWL.BAT0 + 2000]];
  for (const [x, d] of BT) { m.keep(x, d, 52); patch('concrete', x - 60, x + 60, d - 58, d + 58, { c: 40, n: 3, seed: 5 }); link('road', 13, x + 30, d - 30, road(d - 30), d - 30); }
  for (const [k, v, x, d, r, a] of [['magazine', 0, 545, 800, 28, 0], ['magazine', 0, 545, 900, 28, 0], ['igloo', 0, 365, 1010, 27, 0], ['magazine', 0, 376, 2110, 28, 0], ['igloo', 0, 565, 1960, 27, 0], ['magazine', 0, 565, 2060, 28, 0], ['radiomast', 0, 352, 680, 16, 0], ['hut', 1, 530, 700, 22, 0], ['pillbox', 2, 350, 1400, 20, 0], ['pillbox', 4, 372, 2380, 20, 0]]) {
    const D = SWL.BAT0 + d; if (!m.open(x, D, r - 6)) continue; patch(k === 'hut' ? 'gravel' : 'concrete', x - r, x + r, D - r - 8, D + r, { c: 8, n: 4 }); prop(k, v, a, x, D, r); }
  northCamp(m, R, T, { x0: 484, x1: 592, d0: SWL.BAT0 + 110, d1: SWL.BAT0 + 420, mat: 'gravel' }, ['bunkhut', 'bunkhut', 'hut', 'office'], ['lorry', 'crates', 'car'], 4, 6, 'w');
  northCamp(m, R, T, { x0: 488, x1: 592, d0: SWL.BAT0 + 1540, d1: SWL.BAT0 + 1840, mat: 'gravel' }, ['longshed', 'bunkhut', 'hut'], ['lorry', 'crates', 'bowser'], 3, 7, 'w');
  for (const [x, d] of [[395, 1210], [530, 1330], [400, 2520], [520, 2700]]) if (m.open(x, SWL.BAT0 + d, 26)) { prop('camonet', 60, R.range(-0.2, 0.2), x, SWL.BAT0 + d, 28); patch('earth', x - 32, x + 32, SWL.BAT0 + d - 30, SWL.BAT0 + d + 30, { c: 20, n: 14 }); }
  for (let i = 0; i < 26; i++) crater(R.range(330, 590), R.range(SWL.BAT0, SWL.BAT1 + 200), R.range(6, 12));

  // ---- the head of the bay: the Lindwurm's slip and the yard that built it ----
  { const S = SWL.BOSS + 640; patch('concrete', 474, 646, S - 64, S + 70, { c: 6, n: 4, seed: 6 }); patch('cinder', 486, 646, S - 190, S - 64, { c: 8, n: 8 }); patch('cinder', 486, 646, S + 70, S + 190, { c: 8, n: 8 }); m.keep(540, S, 62); m.keep(470, S, 46);
    prop('slipshed', 0, 0, 556, S - 124, 58); prop('longshed', 4, Math.PI / 2, 560, S + 118, 56); prop('quaycrane', 2, Math.PI, 498, S + 60, 14); prop('quaycrane', 5, Math.PI, 498, S - 62, 14);
    for (const [k, v, x, d] of [['crates', 1, 505, S + 100], ['crates', 5, 508, S + 160], ['cabledrum', 0, 498, S - 170], ['lorry', 2, 590, S + 172], ['crates', 7, 600, S - 58]]) if (T.isFree(x, d, 6)) prop(k, v, 0.1, x, d, 9); }

  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2));
  northPoles(m, T, -100, SW_QUAY0 - 60, 1); northPoles(m, T, SW_QUAY1 + 40, SWL.BOSS - 260, 1);
  for (const [a, b] of [[2050, 5700], [SWL.RED0 - 300, SW_QUAY0 - 40], [SW_QUAY1, SWL.GEN_END]]) for (let d = a; d < b; d += R.range(5, 11)) {      // gorse and broom on the heath
    const x = R.range(300, W), r = 5; if (Noise.at(x / 5 + 8, d / 5) > 0.5 && m.open(x, d, r) && !parcelIn(m.grids, x, d)) prop(R.chance(0.2) ? 'rock' : 'bush', R.chance(0.2) ? R.int(9, 17) : R.int(0, 5), 0, x, d); }
  northWoods(m, R, T, -20, SWL.GEN_END, { white: 0, mix: 0.45, mats: ['leaf', 'leafB', 'leafC'], rocks: [70, 170] });
  m.props = m.props.filter(p => !(p.k === 'rock' && p.v < 9));
  return northDone(m, T, { road: (x, d) => (d > SW_QUAY0 - 30 && d < SW_QUAY1 + 20 ? 1e4 : d < m.road1 ? road(d) : 1e4) });
}

// where the land starts (the waterline) at d: the sea is everything left of it.
// Worked out once for every two units, as each row of the ground asks (kept
// inside a function, so checkpoints don't copy it).
const swShoreX = (m, d) => (m.shoreline || (m.shoreline = swShoreline(m)))(d);
function swShoreline(m) {
  const T = new Map(), at = k => { let v = T.get(k); if (v === undefined) T.set(k, v = swShoreFind(m, k * 2)); return v; };
  return d => { const i = Math.floor(d / 2), f = d / 2 - i; return f ? at(i) * (1 - f) + at(i + 1) * f : at(i); };
}
function swShoreFind(m, d) {
  if (!m.inLake(4, d)) return 0;
  let lo = 4, hi = W;
  if (m.inLake(hi, d)) return W;
  for (let i = 0; i < 11; i++) { const mid = (lo + hi) / 2; if (m.inLake(mid, d)) lo = mid; else hi = mid; }
  return lo;
}

function* shadeSeawall(c) {
  const { m } = c; let at = NaN, sx = 0, sand = 0, quay = 0, heath = 0; const row = d => { if (d !== at) { at = d; sx = swShoreX(m, d); sand = swSand(d); quay = swQuay(d); heath = swHeath(d); } };
  yield* northShade(c, {
    green: true,
    first(P, o, x, d, n, gr, wet) {
      row(d); const q = x - sx;
      if (quay && q > -7 && q < 35 && x > 200) {      // the quay: granite kerb, then setts
        const j = ((d + 900) % 15) < 1.1, z = (gr - 0.5) * 12 + (n - 0.5) * 22;
        if (q < -5) P.set(o, [74 + z, 72 + z, 64 + z]); else if (q < 0) P.set(o, [148 + z - (j ? 40 : 0), 143 + z - (j ? 40 : 0), 127 + z - (j ? 38 : 0)]); else P.set(o, patchColor('setts', x, d, -9, n, gr, null, 0, 0)); return true;
      }
      if (wet > 0) { P.water(o, wet + (quay && x > 160 ? 26 : 0), x, d, n, gr); if (quay && q > -15 && x > 200) P.tint(o, 22, 34, 38, 0.6 * smooth(-15, -7, q)); return true; }
      if (sand > 0.02 && q < 56 * sand + (n - 0.5) * 14 && x > 230) { P.sand(o, Math.max(0, -wet), n, gr); return true; }
      if (x < 230 && Math.abs(d - SWL.FORT) < 110) { const z = (gr - 0.5) * 20 + (Noise.at(x / 1.2 + 7, d / 0.9) - 0.5) * 60; P.set(o, wet > -5 ? [62 + z * 0.5, 66 + z * 0.5, 52 + z * 0.4] : [112 + z, 108 + z, 96 + z]); return true; }
      return wet > -18 && shoreRock(P, m, o, -wet, x, d, n, gr, 13);
    },
    ground(P, o, x, d, n, gr, z) {
      if (cityGround(P, m, o, x, d, n, gr)) return;
      row(d); const q = x - sx, w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, v = Noise.at(x / 6 + 60, d / 6 + m.oy) + (n - 0.5) * 0.24, y = z * 0.8;
      P.set(o, w > 0.52 ? [124 + y, 126 + y, 74 + y] : [102 + y, 112 + y, 62 + y]);
      if (heath > 0) { if (v > 0.56) P.tint(o, 112 + y, 92 + y, 74 + y, 0.8 * heath); else if (v < 0.4) P.tint(o, 134 + y, 128 + y, 84 + y, 0.7 * heath); }
      const sea = smooth(110, 26, q); if (sea > 0) P.tint(o, 148 + y, 140 + y, 94 + y, 0.65 * sea);       // salt grass along the edge
      if (sand > 0.05 && q < 150 && w + smooth(150, 60, q) * 0.24 > 0.62) P.tint(o, 178 + y, 156 + y, 108 + y, 0.9 * sand);      // blown sand
    },
    relief: {
      max: 40,
      hill(d) { const k = swBluff(d) * 25 * (0.7 + 0.5 * Noise.at(d / 34, 3)); if (k < 1.5) return null; const s0 = swShoreX(m, d); return x => { const s = x - s0 + (Noise.at(x / 2.2, d / 2.2 + 40) - 0.5) * 15; return s < 5 || s > 96 ? 0 : k * (0.85 + 0.3 * Noise.at(x / 3 + 9, d / 3)) * smooth(5, 10, s) * (1 - smooth(18, 94, s)); }; },
      top(x, d, h, n, gr, g2, z) { return g2 < 0.3 && !m.crags.some(b => b.h && Math.abs(b.d - d) < b.r * 1.2 && Math.abs(b.x - x) < b.r * 1.2 && blobInside(b, x, d) > -4) ? null : [128 + z, 122 + z, 106 + z]; },
    },
    after(c2, P) { landTrenches(c2, P); },
  });
}

function paintSeawall(g, c) {
  const { m, d0, d1, near } = c;
  roadDashes(g, c, m.roadX, -100, SW_QUAY0 - 40); roadDashes(g, c, m.roadX, SW_QUAY1 + 40, SWL.BOSS - 210);
  for (const w of m.wires) drawWire(g, c, w, (x, d) => m.onRoad(x, d, 8));
  drawFences(g, c);
  // foam round the rocks standing in the water
  for (const k of m.swBoulders) if (k.wet && near(k.d, k.r + 10)) for (const [r, a] of [[k.r + 5, 0.22], [k.r + 2, 0.45]]) { g.fillStyle = `rgba(226,218,198,${a})`; g.beginPath(); g.ellipse(k.x, -k.d + 2, r, r * 0.72, 0, 0, TAU); g.fill(); }
  // bollards and ladders along the quay
  if (d1 > SW_QUAY0 && d0 < SW_QUAY1) for (let d = Math.ceil(Math.max(SW_QUAY0 + 10, d0 - 10) / 30) * 30; d < Math.min(SW_QUAY1 - 6, d1 + 10); d += 30) {
    const x = swShoreX(m, d); g.fillStyle = 'rgba(14,15,13,0.4)'; g.fillRect(x - 2, -d, 4, 3); g.fillStyle = '#292b27'; g.fillRect(x - 3.4, -d - 2, 3.4, 3.4); g.fillStyle = '#88867b'; g.fillRect(x - 3.4, -d - 2, 1.4, 1.4);
    if (d % 90 === 0) { g.fillStyle = '#3f3024'; g.fillRect(x - 8, -d - 8, 2, 14); }
  }
  // the slip: a concrete ramp running down under the water, rails and rollers on it
  const S = SWL.BOSS + 640;
  if (near(S, 90)) {
    const sx = swShoreX(m, S), x1 = 530, x0 = sx - 46, h = x => 24 + (x - x0) * 0.09, y = -S;
    const ramp = g.createLinearGradient(x0, 0, x1, 0), wet = clamp((sx - x0) / (x1 - x0), 0.02, 0.9); ramp.addColorStop(0, 'rgba(46,70,76,0)'); ramp.addColorStop(wet * 0.8, 'rgba(70,88,88,0.85)'); ramp.addColorStop(wet, '#5d5f57'); ramp.addColorStop(Math.min(1, wet + 0.2), '#84827a'); ramp.addColorStop(1, '#9a978b');
    g.fillStyle = 'rgba(14,15,13,0.4)'; g.beginPath(); g.moveTo(sx, y - h(sx) + 5); g.lineTo(x1 + 4, y - h(x1) + 5); g.lineTo(x1 + 4, y + h(x1) + 6); g.lineTo(sx, y + h(sx) + 6); g.fill();
    g.fillStyle = ramp; g.beginPath(); g.moveTo(x0, y - h(x0)); g.lineTo(x1, y - h(x1)); g.lineTo(x1, y + h(x1)); g.lineTo(x0, y + h(x0)); g.fill();
    for (let x = sx - 20; x < x1; x += 11) { g.fillStyle = 'rgba(30,28,24,0.35)'; g.fillRect(x, y - h(x), 1.4, h(x) * 2); }
    for (const e of [-1, 1]) { g.fillStyle = '#c4bfae'; for (let x = sx; x < x1; x += 4) g.fillRect(x, y + e * h(x) - (e > 0 ? 3 : 0), 4, 3); g.fillStyle = '#3b3a35'; g.fillRect(sx - 30, y + e * 11 - 1, x1 - sx + 30, 3); g.fillStyle = '#a09c8d'; g.fillRect(sx - 10, y + e * 11 - 1, x1 - sx + 10, 1); }
    g.fillStyle = '#292b27'; for (let x = sx - 6; x < x1; x += 22) g.fillRect(x, y - 4, 5, 8);
    g.strokeStyle = 'rgba(226,218,198,0.7)'; g.lineWidth = 1.6; g.beginPath(); for (let q = -h(sx); q <= h(sx); q += 3) g.lineTo(sx + 2 * Math.sin(q * 0.4), y + q); g.stroke();
  }
  return (g2, cd1, s) => Kit.paint(g2, m.props, d0, d1, 170);
}

// ---------------------------------------------------------------------------
// The Seawall's guns
// ---------------------------------------------------------------------------
//   swgun     a headland battery: shells the craft (two light rounds, marked),
//             or puts a heavy round at you
//   swcase    a casemate in the wall: fans of rounds at you, and while craft
//             are coming in to land, shells them
//   swturret  Batterie Sturm: a twin naval turret. A heavy shell for the
//             second wave (one marker, one kill), flak for you
GROUND_TYPES.swgun = { spr: 'swGunPit', turret: 'swGunBarrel', hp: 70, r: 18, score: 900, credits: 160, size: 30, sh: 3, turn: 1.3, ml: 26, update: updateSwGun, fire: fireSwGun };
GROUND_TYPES.swcase = { spr: 'swCase', hp: 60, rect: [20, 17], score: 700, credits: 120, size: 36, sh: 4, update: updateSwCase };
GROUND_TYPES.swturret = { spr: 'swTurretBase', turret: 'swTurretGuns', hp: 340, r: 34, score: 3000, credits: 450, size: 64, sh: 6, turn: 0.7, ml: 44, update: updateSwTurret, fire: fireSwTurret };

const swCraftNear = (o, kinds = ['lc'], minY = 60) => {
  const G = Game;
  return G.escorts.filter(e => friendAlive(e) && kinds.includes(e.kind) && !e.noStrike && !e.leaving && e.y > minY && e.y < H - 40 && Math.abs(e.y - o.sy) < 520);
};

function updateSwGun(o, dt) {
  const G = Game;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.4 * dt);
    return false;
  }
  o.strike = null;
  if (o.cd === undefined) o.cd = rand(0.8, 2.4);
  if (o.sy < 60 || o.sy > H - 160 || G.state !== 'play') return true;
  o.cd -= dt;
  if (o.cd <= 0) {
    o.cd = 1.2;
    if (swCraftNear(o).length) {
      const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'], near: true });
      if (t && t.kind === 'lc') { o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.2, dur: 3.6 }); o.cd = rand(6.5, 8); return false; }
    }
  }
  return true;
}
function fireSwGun(o, dt, aim) {
  o.fireT -= dt;
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.2) return;
  o.fireT = rand(2.0, 2.7) / Game.diff; o.muzzle = 0.12;
  const bx = o.tx + dirX(o.trot) * 26, by = o.ty + dirY(o.trot) * 26;
  eShot(bx, by, o.trot, 190, SPR.bRed, 10, 6.5);
  eShot(bx, by, o.trot + 0.12, 175, SPR.bOrange, 6);
  eShot(bx, by, o.trot - 0.12, 175, SPR.bOrange, 6);
  smokePuff(bx, by, 8, { alpha: 0.5 });
  Sfx.cannon();
}

// the casemate faces the sea (its embrasure on its left); it has no turret
function updateSwCase(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx - 14; o.ty = o.sy;
  if (o.strike && o.strike.done) o.strike = null;
  if (G.state !== 'play' || o.sy < 40 || o.sy > H - 120) return false;
  // craft coming in under the wall
  o.cd = (o.cd ?? rand(0.5, 2)) - dt;
  if (!o.strike && o.cd <= 0) {
    o.cd = 1;
    const t = G.escorts.find(e => friendAlive(e) && e.kind === 'lc' && (e.st === 'turn' || e.st === 'beach') && Math.abs(e.y - o.sy) < 300 && strikePending(e) < e.hp);
    if (t) { o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.0, dur: 3.2 }); o.trot = headingOf(t.x - o.sx, t.y - o.sy); o.cd = rand(5.5, 7); }
  }
  // a fan of rounds at you when you're ahead of it and off to the sea side
  o.fireT -= dt;
  if (p.alive && o.fireT <= 0 && o.sy < p.y - 40) {
    o.fireT = rand(2.2, 3.0) / G.diff; o.muzzle = 0.08;
    const a = aimFrom(o.sx - 14, o.sy);
    o.trot = a;
    eFan(o.sx - 14, o.sy, a, 4, 0.5, 190, SPR.bPink, 6);
    Sfx.eshot();
  }
  return false;
}

function updateSwTurret(o, dt) {
  const G = Game;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 0.9 * dt);
    if (o.strike.t > o.strike.dur - 0.5 && !o.cued) { o.cued = true; Sfx.warn(); }
    return false;
  }
  o.strike = null; o.cued = false;
  if (o.cd === undefined) o.cd = rand(1.5, 3.5);
  if (o.sy < 40 || o.sy > H - 150 || G.state !== 'play') return true;
  o.cd -= dt;
  if (o.cd <= 0) {
    o.cd = 1.5;
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'], near: false });
    if (t && t.kind === 'lc') {
      o.strike = addStrike('shell', o, t, { dmg: STRIKE_KILL, dur: 5.2 });
      o.cd = rand(7, 8.5);
      if (!G.flags.swSturm) { G.flags.swSturm = true; G.later(0.3, () => G.say('brask', "Batterie Sturm's laying on the second wave! One of those shells and the boat's gone, Kestrel!", 'tip')); }
      return false;
    }
  }
  return true;
}
function fireSwTurret(o, dt, aim) {
  o.fireT -= dt;
  if (o.fireT > 0) return;
  const p = Game.player;
  o.fireT = rand(3.4, 4.2) / Game.diff; o.muzzle = 0.14;
  for (const k of [-1, 1]) {
    const bx = o.tx + dirX(o.trot) * 40 + Math.cos(o.trot) * 7 * k, by = o.ty + dirY(o.trot) * 40 + Math.sin(o.trot) * 7 * k;
    flakShell(bx, by, p.x + k * 50 + rand(-20, 20), p.y + rand(-50, 30), 280, 10);
  }
  Sfx.cannon();
}

// ---------------------------------------------------------------------------
// Brask's task force: Halvard and Torsk, and the landing craft in the lane
// between them. They keep the lower half of your screen up the coast.
// ---------------------------------------------------------------------------
const SW_LEAD_Y = 360;
function swFleetInit(G) {
  const F = G.swFleet = G.lhFleet = { anchor: G.rcam + (H - SW_LEAD_Y) - 220, v: SCROLL_SPEED, back: false, leadY: SW_LEAD_Y, list: [] };
  G.lhTorps = [];
  const ship = (name, x, offD) => {
    const e = {
      escort: true, fleet: true, kind: 'dd', name, tag: 'fleet', noStrike: true, hp: SWL.DD_HP, max: SWL.DD_HP, i: F.list.length,
      lane: x - 300, home: x, pri: F.list.length, vx: 0, offD, lift: 0, spr: 'rDestroyer', x, y: H + 200, sx: x, sy: H + 200, d: F.anchor + offD, rot: 0, t: rand(0, 6),
      flash: 0, smokeT: 0, aaT: rand(0, 1), guns: [Math.PI * 0.2, -Math.PI * 0.2], dead: false, leaving: false, beamR: 18,
      update: updateSwShip, draw: drawLhShip,
    };
    F.list.push(e); G.escorts.push(e);
  };
  ship('Halvard', 70, 0); ship('Torsk', 205, -70);
  swSpawnWave(G, 'craft', -190);
}
// a wave of six landing craft, two abreast, astern of the destroyers
function swSpawnWave(G, tag, off0, catchUp = 0) {
  const F = G.swFleet;
  for (let i = 0; i < 6; i++) {
    const lane = i % 2 ? 168 : 106, offD = off0 - Math.floor(i / 2) * 82;
    const e = {
      escort: true, fleet: true, kind: 'lc', tag, hp: SWL.LC_HP, max: SWL.LC_HP, i, lane, home: lane, pri: 2 + i + (tag === 'wave2' ? 10 : 0), vx: 0, offD, lag: catchUp, lift: 0, spr: 'rLanding',
      x: lane, y: H + 80, sx: lane, sy: H + 80, d: F.anchor + offD - catchUp, rot: 0, t: rand(0, 6), st: 'sail', flash: 0, smokeT: 0,
      dead: false, leaving: false, beamR: 12, update: updateSwCraft, draw: drawSwCraft,
    };
    G.escorts.push(e);
  }
}

function updateSwShip(e, dt) {
  // Lighthouse's destroyers, steering their own way up this coast
  const G = Game, F = G.swFleet;
  if (e.adrift) { e.y = groundY(e.d); e.sx = e.x; e.sy = e.y; return; }
  e.d = F.anchor + e.offD;
  // while the first wave goes in, the destroyers stand off to seaward
  e.home = F.standOff ? (e.pri ? 150 : 52) : e.pri ? 205 : 70;
  swSteer(G, e, dt);
  e.rot += 0.015 * Math.cos(e.t * 0.22 + e.i * 1.7);
  e.y = groundY(e.d); e.sx = e.x; e.sy = e.y;
  lhShipTail(G, F, e, dt);
}

// ---------------------------------------------------------------------------
// Steering. Each hull keeps its station in the formation when it can. A few
// times a second it looks up its lane ahead; if land, a rock, an enemy boat
// or one of its own ships is in the way it picks the nearest clear line and
// eases across to it, at a boat's pace. The destroyers have right of way,
// then the craft in order, so two hulls never want the same water.
// ---------------------------------------------------------------------------
const SWS = { LOOK: 560, VMAX: 26, ACC: 15, CLEAR: 10, EDGE: 12, PLAN: 0.3, MAXX: 345 };
const swHull = e => (e.kind === 'dd' ? [22, 78] : [13, 24]);
const swOnIsle = (x, d) => ((x - SW_ISLE.x) / SW_ISLE.rx) ** 2 + ((d - SW_ISLE.d) / SW_ISLE.ry) ** 2 < 1;
// The sea, one row every 30 down the map, sampled every 3 across: it never
// changes, so each row is worked out once and kept on the map
function swWaterRow(m, k) {
  const c = m.swWater || (m.swWater = new Map());
  let r = c.get(k);
  if (!r) {
    const w = new Uint8Array(201), dry = new Uint16Array(202), d = k * 30;
    for (let i = 0; i <= 200; i++) { w[i] = m.inLake(i * 3, d) && !swOnIsle(i * 3, d) ? 1 : 0; dry[i + 1] = dry[i] + 1 - w[i]; }
    r = { w, dry };
    c.set(k, r);
  }
  return r;
}
const swWet = (r, x) => x >= 0 && x <= 600 && r.w[Math.round(x / 3)] === 1;
// any land at all between a and b on this row
const swDryIn = (r, a, b) => a < 0 || b > 600 || r.dry[Math.round(b / 3) + 1] - r.dry[Math.round(a / 3)] > 0;
// what a plan has to steer round, gathered once for the whole sweep across:
// the shore row by row, rocks and anything afloat, and our own hulls alongside
function swPlanCtx(G, e, hw, hl) {
  const m = G.map, d0 = e.d - hl - 10, d1 = e.d + hl + SWS.LOOK, near = e.d + hl + 150;
  // something right ahead is a must-avoid; something far up the lane just a nudge
  const pen = d => (d < near ? 5000 : 260 + 500 * (1 - (d - near) / (d1 - near)));
  const rows = [], obs = [], fleet = [];
  // the last figure: how soon the bow gets there. Anything it reaches before it
  // could finish a sideways run can't be cut across in front of
  const bow = e.d + hl, v = Math.max(40, G.swFleet.v), eta = d => Math.max(0, d - bow) / v;
  for (let k = Math.floor(d0 / 30); k * 30 <= d1; k++) rows.push([swWaterRow(m, k), pen(Math.max(d0, k * 30)), eta(k * 30)]);
  for (const L of [m.rocks, m.swBoulders || []]) for (const k of L) {
    if (k.d + k.r < d0 || k.d - k.r > d1) continue;
    obs.push([k.x, k.r * 0.9, pen(clamp(k.d, d0, d1)), eta(k.d - k.r)]);
  }
  // enemy boats and wrecks, anything afloat
  for (const o of G.ground) {
    if (o.dead || !o.def.water) continue;
    const rw = o.def.rect ? o.def.rect[0] : o.def.r || 12, rl = o.def.rect ? o.def.rect[1] : rw;
    if (o.d + rl < d0 || o.d - rl > d1) continue;
    obs.push([o.x, rw, pen(clamp(o.d, d0, d1)), eta(o.d - rl)]);
  }
  for (const q of G.escorts) {
    if (q === e || !q.fleet || q.dead || q.adrift || q.pri === undefined) continue;
    if (q.kind === 'lc' && q.st !== 'sail') continue;
    const [qw, ql] = swHull(q);
    if (Math.abs(q.d - e.d) > hl + ql + 16) continue;
    fleet.push([q, qw]);
  }
  return { rows, obs, fleet };
}
function swCost(e, x, hw, c) {
  if (x - hw < SWS.EDGE) return 1e9;
  let cost = Math.abs(x - e.home);
  const xa = x - hw - SWS.CLEAR, xb = x + hw + SWS.CLEAR, lo = Math.min(e.x, x), hi = Math.max(e.x, x);
  const run = (hi - lo) / (SWS.VMAX * 0.7) + 1.2;   // how long the sideways run takes, near enough
  for (const [r, p, t] of c.rows) {
    if (!swWet(r, xa) || !swWet(r, x) || !swWet(r, xb) || (t < run && swDryIn(r, lo - hw, hi + hw))) cost += p;
  }
  // in the way where it ends up, or (if it'd get there first) across the line
  // it'd have to cut; backing away from something already alongside is fine
  for (const [ox, ow, p, t] of c.obs) {
    if (Math.abs(ox - x) < hw + ow + SWS.CLEAR || (t < run && ox > lo && ox < hi)) cost += p;
  }
  // keep the formation's order across (a hull that belongs to seaward stays to
  // seaward), and keep clear of where a hull with right of way is going
  for (const [q, qw] of c.fleet) {
    const gap = hw + qw + 12;
    // a hull that gives way to this one has read where it wants to go and is
    // already clearing it: follow it over, never into where it still is
    const qt = q.pri > e.pri ? q.tx ?? q.x : q.x;
    if (q.home < e.home ? x < Math.max(q.x, qt) + gap : q.home > e.home ? x > Math.min(q.x, qt) - gap : Math.abs(q.x - x) < gap || Math.abs(qt - x) < gap) cost += 4000;
    if (q.pri < e.pri && (Math.abs((q.tx ?? q.x) - x) < gap || (q.want != null && Math.abs(q.want - x) < gap))) cost += 4000;
  }
  return cost;
}
// A torpedo boat's line on this coast: as near the one it wants as it can get
// without running through Brask's hulls in the water just ahead of it.
// Coming down, it reads the whole column below it (it can launch from beside a
// lane, it needn't sit in one), so it never boxes a hull in against the shore
// or an anchored freighter.
function swBoatLine(G, o, want, lo, hi, up) {
  const d0 = up ? o.d - 40 : o.d - 600, d1 = up ? o.d + 260 : o.d + 40;
  let best = clamp(want, lo, hi), bc = 1e9;
  for (let x = lo; x <= hi; x += 8) {
    let c = Math.abs(x - want) * 0.3;
    for (const q of G.escorts) {
      if (!q.fleet || q.dead || q.adrift || (q.kind === 'lc' && q.st !== 'sail')) continue;
      const [qw, ql] = swHull(q);
      if (q.d + ql < d0 || q.d - ql > d1) continue;
      // where it is, and the lane it's turning into
      if (Math.abs(q.x - x) < qw + 22) c += 1000;
      if (q.tx != null && Math.abs(q.tx - x) < qw + 22) c += 1000;
      if (q.want != null && Math.abs(q.want - x) < qw + 22) c += 600;
    }
    if (c < bc) { bc = c; best = x; }
  }
  return best;
}

function swPlan(G, e) {
  const [hw, hl] = swHull(e), ctx = swPlanCtx(G, e, hw, hl);
  const sweep = (c, from) => {
    let best = from, bc = swCost(e, best, hw, c) - 8;   // a little loyalty to the line it's on
    for (let x = SWS.EDGE + hw; x <= SWS.MAXX; x += 6) {
      const k = swCost(e, x, hw, c);
      if (k < bc) { bc = k; best = x; }
    }
    return best;
  };
  // where it would go if the hulls that give way to it weren't there: they
  // read this and clear that lane early, so it isn't boxed in when it needs it
  const ahead = ctx.fleet.filter(([q]) => q.pri < e.pri);
  e.want = ahead.length < ctx.fleet.length ? sweep({ rows: ctx.rows, obs: ctx.obs, fleet: ahead }, e.want ?? e.tx ?? e.x) : null;
  e.tx = sweep(ctx, e.tx ?? e.x);
}
function swSteer(G, e, dt) {
  e.planT = (e.planT ?? Math.random() * SWS.PLAN) - dt;
  if (e.planT <= 0) { e.planT = SWS.PLAN; swPlan(G, e); }
  // full rudder until it's time to ease off, so it's on its new line in time
  const dx = (e.tx ?? e.x) - e.x, ax = Math.abs(dx);
  const want = Math.sign(dx) * Math.min(SWS.VMAX, Math.sqrt(2 * SWS.ACC * ax) * 0.85, ax * 2);
  e.vx = approach(e.vx || 0, want, SWS.ACC, dt);
  e.x += e.vx * dt;
  e.rot = Math.atan2(e.vx, Math.max(40, G.swFleet.v)) * 0.9;
}

function updateSwCraft(e, dt) {
  const G = Game, F = G.swFleet, m = G.map;
  if (e.st === 'sail') {
    e.lag = Math.max(0, (e.lag || 0) - 60 * dt);
    e.d = F.anchor + e.offD - e.lag;
    swSteer(G, e, dt);
    e.rot += 0.03 * Math.cos(e.t * 0.5 + e.i * 1.3);
    // the first wave turns in for Red beach, a ripple down the column
    if (e.tag === 'craft' && G.flags.swLand && !G.swSpotsDone) swAssignSpots(G);
    if (e.turnAt !== undefined && G.t >= e.turnAt) { e.st = 'turn'; e.tv = 0; }
  } else if (e.st === 'turn') {
    // in toward the sand under way, picking up speed (a real speed: it sails
    // there, it doesn't jump), the bow swinging round onto its course
    e.tv = Math.min(1, e.tv + dt * 0.6);
    const dx = e.bx - e.x, dd = e.bd - e.d, l = Math.hypot(dx, dd);
    const step = Math.min(l, (42 + 30 * e.tv) * dt);
    if (l > 0.01) { e.x += dx / l * step; e.d += dd / l * step; }
    e.rot = turnToward(e.rot, headingOf(dx + 0.01, -Math.max(dd, 0) - 8), 1.6 * dt);
    if (l < 2) { e.st = 'beach'; e.bt = 0; Sfx.thud && Sfx.thud(); }
  } else if (e.st === 'beach') {
    // the ramp drops and they go up the sand
    e.bt += dt;
    if (e.bt > 0.4 && e.bt < 2.2 && chance(dt * 10)) swMarine(G, e);
    if (e.bt > 2.4) { e.st = 'landed'; e.noStrike = true; G.flags.swLanded = (G.flags.swLanded || 0) + 1; }
  } else if (e.st === 'cross') {
    // the second wave, across Sturmhaven bay to the quays beyond
    e.y -= 44 * dt;
    e.x = moveToward(e.x, e.lane + 10 * Math.sin(e.t * 0.6 + e.i), 30, dt);
    e.rot = turnToward(e.rot, 0.06 * Math.cos(e.t * 0.6 + e.i), 0.8 * dt);
    e.d = worldD(e.y);
    if (e.y < -40) { e.st = 'landed'; e.noStrike = true; e.dead = true; e.gone = true; swCrossed(G, e); return; }
  } else if (e.st === 'hold') {
    // sailing round to the mouth of the bay, then waiting there for its turn
    // to cross (a real speed, so it slides into place)
    const hx = e.lane + 10 * Math.sin(e.t * 0.6 + e.i), dx = hx - e.x, dy = e.hy - e.y, l = Math.hypot(dx, dy);
    const step = Math.min(l, 46 * dt);
    if (l > 0.01) { e.x += dx / l * step; e.y += dy / l * step; }
    e.d = worldD(e.y);
    const lean = l > 6 ? clamp(dx / l, -1, 1) * 0.5 : 0.04 * Math.cos(e.t * 0.5 + e.i);
    e.rot = turnToward(e.rot, lean, 1 * dt);
  }
  if (e.st !== 'cross' && e.st !== 'hold') e.y = groundY(e.d);
  e.sx = e.x; e.sy = e.y;
  if (e.st !== 'landed' && e.st !== 'beach' && e.y < H + 60) wake(e, 24, 0.55);
  if (e.y > H + 160 && e.st === 'landed') { e.dead = true; e.gone = true; }
  if (e.hp < e.max * 0.55 && chance(dt * 6)) smokePuff(e.x + rand(-4, 4), e.y + rand(-8, 8), rand(5, 8), { alpha: 0.5, ground: true, layer: 'low' });
}
// Each boat of the first wave gets its own stretch of Red beach: a line of
// spots down the sand, centred on where the column is, the outer boat of each
// pair further up so no two paths cross.
function swAssignSpots(G) {
  G.swSpotsDone = true;
  const m = G.map, GAP = 54;
  const L = G.escorts.filter(e => e.kind === 'lc' && e.tag === 'craft' && friendAlive(e) && e.st === 'sail')
    .map(e => ({ e, d: e.d + 60 + (e.i % 2 ? 0 : 75) })).sort((a, b) => b.d - a.d);
  if (!L.length) return;
  L.forEach((q, k) => { q.s = k ? Math.min(q.d, L[k - 1].s - GAP) : q.d; });
  // centre the line on the column, but never behind a boat
  const up = Math.max(L.reduce((a, q) => a + q.d - q.s, 0) / L.length, ...L.map(q => q.e.d + 30 - q.s));
  L.forEach((q, k) => {
    const bd = q.s + up;
    Object.assign(q.e, { bd, bx: swShoreX(m, bd) - 8, turnAt: G.t + Math.floor(q.e.i / 2) * 0.35 });
  });
}
function swMarine(G, e) {
  const n = 2 + (Math.random() * 2 | 0);
  for (let k = 0; k < n; k++) {
    const y = e.y - 10 + rand(-8, 8);
    G.swMarines.push({ x: e.x + 12, d: worldD(y), vx: rand(22, 34), t: 0, life: rand(2.2, 3.2) });
  }
}
function swCrossed(G, e) {
  G.swCrossed = (G.swCrossed || 0) + 1;
  const left = G.escorts.filter(q => q.kind === 'lc' && q.tag === 'wave2' && friendAlive(q) && q.st !== 'landed').length;
  if (!left) { G.flags.swWave2Done = true; G.later(0.6, () => G.say('brask', "That's the second wave at the quays, Kestrel! The Marines are in Sturmhaven!", 'talk')); }
}

function drawSwCraft(ctx, e) {
  if (e.y < -60 || e.y > H + 60) return;
  const s = SPR.rLanding;
  drawSpr(ctx, s, e.x, e.y, e.rot);
  if (e.st === 'beach' || e.st === 'landed') {
    // the ramp, down on the sand
    const c = Math.cos(e.rot), sn = Math.sin(e.rot), fx = e.x + sn * 22, fy = e.y - c * 22;
    ctx.fillStyle = '#5c5d55'; ctx.save(); ctx.translate(fx, fy); ctx.rotate(e.rot); ctx.fillRect(-7, -9, 14, 9); ctx.fillStyle = '#3b3a35'; ctx.fillRect(-7, -9, 14, 2); ctx.restore();
  }
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.6, 1, 'white');
}

// Marines going up the beach (ground figures)
function updateSwMarines(G, dt) {
  const L = G.swMarines;
  for (const q of L) { q.t += dt; q.x += q.vx * dt; q.d += rand(-4, 4) * dt; }
  if (L.some(q => q.t > q.life)) G.swMarines = L.filter(q => q.t <= q.life);
}
function drawSwMarines(ctx, G) {
  for (const q of G.swMarines) {
    const y = groundY(q.d);
    if (y < -10 || y > H + 10) continue;
    const step = Math.floor(q.t * 8) % 2;
    ctx.fillStyle = '#2a2c28'; ctx.fillRect(q.x - 1.5, y - 2, 3, 4);
    ctx.fillStyle = '#4c5433'; ctx.fillRect(q.x - 1, y - 2 + step, 2, 2);
  }
}

// ---------------------------------------------------------------------------
function placeSeawall(m, seed) {
  const R = makeRng(seed ^ 0x5eaa11);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  const HARD = { aa: 18, bunker: 30, flak: 45, sam: 20, atgun: 44 }, hard = (kind, opts) => Object.assign(HARD[kind] ? { hp: HARD[kind] } : {}, opts);
  const put = (kind, x, d, opts = {}) => digIn(kind, x, d + R.range(-14, 14), hard(kind, opts));
  for (const [k, x, d, o] of m.guns) { add(k, x, d, hard(k, o)); reserve(x, d, 26); }
  const guns = L => L.forEach(([kind, x, d, opts]) => put(kind, x, d, opts));
  const onShore = (d, off) => clamp(swShoreX(m, d) + off, 30, W - 30);
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6 }));
  const boats = (d, n, gap = 260) => { for (let i = 0; i < n; i++) add('ltboat', R.range(70, 200), d + i * gap); };

  // --- the coast: headland batteries above the waterline, gun pits and flak behind
  for (const d of [2500, 3000, 3500, 4600, 5100]) put('swgun', onShore(d, 46), d, { tag: 'coast' });
  guns([['aa', 470, 2650], ['flak', 400, 2950], ['sam', 520, 3300], ['aa', 380, 4100], ['bunker', 470, 4500], ['flak', 520, 4950], ['aa', 400, 5250]]);
  // the sea fort, on its rock in the lane
  add('ftower', SW_ISLE.x, SWL.FORT, { hp: 70, tag: 'coast' }); reserve(SW_ISLE.x, SWL.FORT, 40);
  add('flak', SW_ISLE.x - 18, SWL.FORT - 40, { hp: 45 }); add('flak', SW_ISLE.x + 18, SWL.FORT + 38, { hp: 45 });
  // torpedo boats coming down the coast at the craft
  boats(2800, 2, 320); boats(4300, 3, 240);
  add('flakraft', 150, 3100); add('flakraft', 90, 4900);

  // --- Red beach: the Seawall's casemates on the wall, pillboxes and flak behind
  for (let d = SWL.RED0 + 260, i = 0; d < SWL.WALL1 - 150; d += 300, i++) {
    const x = clamp(swShoreX(m, d) + 62, 40, W - 40);
    add('swcase', x, d, { tag: 'wall' }); reserve(x, d, 26);
  }
  guns([['bunker', 400, SWL.RED0 + 400], ['aa', 520, SWL.RED0 + 700], ['flak', 440, SWL.RED0 + 1100], ['bunker', 520, SWL.RED0 + 1500], ['sam', 400, SWL.RED0 + 1900],
    ['hailstorm', 520, SWL.RED0 + 2300, { tag: 'wall' }], ['flak', 420, SWL.RED0 + 2700], ['bunker', 520, SWL.RED0 + 3000]]);
  column(SWL.RED0 + 1400, ['tank', 'htank', 'truck', 'tank']);
  column(SWL.RED0 + 2600, ['wtank', 'truck', 'htank']);
  boats(SWL.RED0 + 600, 2, 400);

  // --- Sturmhaven: its guns stand among the houses (the map has set them out); gunboats in the harbor
  // gunboats tied up along the quays, freighters and flak rafts out in the
  // roads: the fleet edges round them, never boxed in where the harbor narrows
  for (const d of [SWL.TOWN0 + 700, SWL.TOWN0 + 1600, SWL.TOWN0 + 2600, SWL.TOWN0 + 3400]) add('boat', swShoreX(m, d) - 24, d, { moored: true });
  add('freighter', 34, SWL.TOWN0 + 1100, { rot: 0.05 }); add('freighter', 30, SWL.TOWN0 + 2900, { rot: -0.04 });
  add('flakraft', 34, SWL.TOWN0 + 2000); add('flakraft', 30, SWL.TOWN0 + 3700);
  boats(SWL.TOWN0 + 1000, 2, 900); boats(SWL.TOWN1 - 400, 2, 300);
  column(SWL.TOWN0 + 1200, ['htank', 'truck', 'wtank', 'tank']);
  column(SWL.TOWN0 + 2900, ['aegis', 'htank', 'tank', 'truck']);

  // --- Batterie Sturm: the two turrets, their flak and their magazines
  const tur = (x, d) => { add('swturret', x, d, { tag: 'battery' }); reserve(x, d, 46); };
  for (const [x, d] of SW_BATTERY) tur(x, d);
  for (const [x, d] of [[390, SWL.BAT0 + 650], [530, SWL.BAT0 + 1050], [395, SWL.BAT0 + 1800], [545, SWL.BAT0 + 2200]]) put('fuel', x, d);
  guns([['ftower', 370, SWL.BAT0 + 300], ['flak', 540, SWL.BAT0 + 500], ['sam', 370, SWL.BAT0 + 1300], ['aa', 520, SWL.BAT0 + 1450], ['flak', 370, SWL.BAT0 + 1650],
    ['ftower', 540, SWL.BAT0 + 2500], ['sam', 390, SWL.BAT0 + 2600], ['bunker', 480, SWL.BAT0 + 2800]]);
  for (const d of [SWL.BAT0 + 400, SWL.BAT0 + 1500, SWL.BAT0 + 2500]) put('swgun', onShore(d, 40), d, { tag: 'coast' });
  boats(SWL.BAT0 + 1200, 3, 280);
  column(SWL.BAT0 + 1600, ['wtank', 'htank', 'aegis', 'htank']);
  // super-heavies: a pair dug in behind Red beach, and the point's armour
  // drawn up across its neck, as wide as the land allows
  placeMammoth(place, 430, SWL.RED0 + 2150); placeMammoth(place, 535, SWL.RED0 + 2200, true);
  armorLine(place, R, SWL.BAT0 + 2350, 3, { x0: Math.max(360, swShoreX(m, SWL.BAT0 + 2350) + 70), x1: 560, warded: [1] });
  // the Lindwurm's pen above the bay
  add('shed', 540, SWL.BOSS + 640, { rot: Math.PI * 0.5 });
  return finish();
}

// ---------------------------------------------------------------------------
function seawallScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'brask', "Kestrel, Halvard. Good to see you over us again. Last time we came in behind a coast, it didn't end well.");
  brief(40, 'varga', "This time the Lighthouse is a stump and the Marines are going ashore. Keep the boats alive, Kestrel. All the way in.");
  brief(50, 'pip', "Four, in. Lead, that's a lot of little boats.");
  brief(60, 'juno', "Then it's a lot of little boats to look after. Eyes outboard, Pip.");
  // --- the coast (the talk above runs about 23 seconds)
  chat(1900, 'enemy', 'Sturmhaven, coast watch! Ships off the point! A whole fleet, coming south along the coast!');
  wave(2300, { type: 'cross', left: true, n: 8 });
  wave(2500, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [300, 470] });
  wave(2700, { type: 'sabre', xs: [150, 300, 450] });
  wave(2900, { type: 'swarm', n: 10, x: 420 });
  wave(3100, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(3250, { type: 'uturn', left: false, n: 8 });
  chat(3300, 'tinker', "Sea fort on the rock dead ahead, Lead. It's sitting right in their lane.");
  wave(3500, { type: 'hover', xs: [170, 430] });
  wave(3700, { type: 'transport', x: 420, drop: 'ammoMain', escorts: true });
  wave(3950, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [320, 480] });
  wave(4150, { type: 'sabre', xs: [150, 300, 450], missile: true });
  chat(4350, 'pip', "Boats! Little fast ones, coming down the shore!");
  wave(4500, { type: 'cross', left: false, n: 8 });
  wave(4650, { type: 'vulture', xs: [200, 400] });
  wave(4800, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(4950, { type: 'kite', xs: [150, 300, 450] });
  wave(5100, { type: 'hover', xs: [180, 420], drop: 'repair' });
  // --- a lull: Three and Four break for Gold beach (about 15 seconds of talk)
  brief(SWL.SPLIT, 'varga', "Kestrel, Harrow says Gold beach is under fire from a battery nobody knew was there. Three, Four, take Gold. Lead and Two stay on Red.");
  brief(SWL.SPLIT + 10, 'juno', "Three and Four, breaking for Gold. Red beach is yours, Lead. Bring them in.");
  brief(SWL.SPLIT + 20, 'pip', "See you on the beach, Lead! ...not on the beach. Over it. You know what I mean.");
  fn(SWL.SPLIT + 30, G => swSplit(G));
  // --- Red beach
  wave(7100, { type: 'gunbox', n: 2, x: 300 });
  wave(7300, { type: 'cross', left: true, n: 8 });
  chat(7450, 'enemy', 'Seawall, all casemates! Landing craft off Red sector! Hold them in the surf!');
  wave(7600, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(7850, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(8100, { type: 'kite', xs: [150, 300, 450] });
  wave(8350, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [320, 480] });
  // the fleet comes up the screen ahead of the landing, so you see it go in
  fn(SWL.LAND - 1100, G => { G.swFleet.leadY = SWL.LEAD_UP; G.swFleet.standOff = true; });
  chat(SWL.LAND - 380, 'brask', "First wave, turn in. Red beach, all boats. Kestrel, they're on their own once the ramps go down. Keep the wall's heads down.");
  fn(SWL.LAND - 300, G => {
    G.flags.swLand = true; G.swLandT = G.t; G.targetScroll = SWL.LAND_SCROLL;
    G.showNotice('FIRST WAVE', 'Cover the craft onto Red beach', PC.amber);
  });
  wave(SWL.LAND, { type: 'uturn', left: false, n: 8 });
  wave(SWL.LAND + 250, { type: 'hover', xs: [170, 430] });
  chat(SWL.LAND + 500, 'pip', "Lead, Four! Gold's battery is down! We've got Marines on the beach up here!");
  wave(SWL.LAND + 380, { type: 'swarm', n: 10, x: 420 });
  wave(10500, { type: 'transport', x: 420, drop: 'ammoSpecial', escorts: true });
  wave(10750, { type: 'cross', left: false, n: 8 });
  // --- the second wave, and Sturmhaven
  brief(SWL.WAVE2, 'brask', "Second wave coming up behind you, Kestrel. Six more boats, straight into Sturmhaven bay. Through the town's guns.");
  brief(SWL.WAVE2 + 10, 'tinker', "On them, Halvard. Lead, I'll take the right side of the harbor.");
  fn(SWL.WAVE2 + 20, G => swWave2(G));
  wave(11400, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(11650, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [320, 480] });
  wave(11900, { type: 'kite', xs: [150, 300, 450] });
  chat(12100, 'enemy', 'Sturmhaven command to all guns: they are in the harbor! Sink the boats! Every gun on the boats!');
  wave(12200, { type: 'cross', left: true, n: 8 });
  wave(12450, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(12700, { type: 'vulture', xs: [170, 430] });
  wave(12950, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(13200, { type: 'swarm', n: 12, x: 300 });
  wave(13450, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [300, 460] });
  wave(13700, { type: 'sabre', xs: [150, 300, 450] });
  wave(13800, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  // --- Batterie Sturm
  brief(14080, 'tinker', "Lead, two big turrets on the point ahead. That's Batterie Sturm. They'll be ranging on the boats.");
  brief(14090, 'varga', "Then silence them, Kestrel. The second wave doesn't reach the bay until they're quiet.");
  wave(15200, { type: 'kite', xs: [150, 300, 450] });
  wave(15350, { type: 'gunbox', n: 2, x: 330 });
  wave(15500, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(15800, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(16050, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [300, 470] });
  wave(16300, { type: 'cross', left: false, n: 8 });
  wave(16550, { type: 'swarm', n: 12, x: 420 });
  wave(16800, { type: 'hover', xs: [170, 300, 430] });
  wave(17050, { type: 'kite', xs: [150, 300, 450] });
  wave(17300, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(17550, { type: 'transport', x: 420, drop: 'ammoSpecial', escorts: true });
  wave(17800, { type: 'vulture', xs: [200, 400] });
  wave(18050, { type: 'uturn', left: false, n: 8 });
  // --- the bay: something in the pen
  chat(18350, 'enemy', 'Sturmhaven to the pen. Lindwurm, you are cleared. Get out there and finish the boats.');
  brief(18700, 'brask', "Kestrel, Halvard. There's a wake coming off that slipway at the head of the bay. Something big. Something fast.");
  brief(18710, 'tinker', "That's no boat, Lead. It's flying. Just. It's skimming the water.");
  S.push({ d: SWL.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const SEAWALL_OBJECTIVES = [
  { id: 'craft', label: 'Get the first wave onto Red beach', bonus: 450, protect: true, total: 6, need: 4, hud: 'FIRST WAVE', from: 'swFleet', until: 'swLanded6' },
  { id: 'wall', label: 'Breach the Seawall', bonus: 400, frac: 0.7 },
  { id: 'battery', label: 'Silence Batterie Sturm', bonus: 400, frac: 1 },
  { id: 'wave2', label: 'Get the second wave into Sturmhaven', bonus: 450, protect: true, total: 6, need: 4, hud: 'SECOND WAVE', from: 'swWave2', until: 'swWave2Done' },
];
const SEAWALL_ZONES = [
  [0, 'The Nordmark coast'], [SWL.OUTER0, 'Sturm point'], [SWL.RED0 - 200, 'Red beach'], [SWL.TOWN0 - 200, 'Sturmhaven'],
  [SWL.BAT0 - 100, 'Batterie Sturm'], [SWL.BOSS - 200, 'Sturmhaven bay'],
];

// Three and Four go up the coast for Gold beach
function swSplit(G) {
  for (const f of G.ovFlight || []) if (f.state === 'form' || f.state === 'join') { f.state = 'leave'; f.vx = -40; }
  Sfx.flyby();
}
// the second wave comes up from astern
function swWave2(G) {
  if (G.flags.swWave2) return;
  G.flags.swWave2 = true;
  swSpawnWave(G, 'wave2', -190, 420);
  UI.updateObjectives(G);
}

// ---------------------------------------------------------------------------
// The Lindwurm: a ground-effect sea skimmer, a long hull on stubby wings with
// two turbofans up on the canards blowing under them. It flies a few feet off
// the water at better than 300 knots and can't hover; it makes runs.
// ---------------------------------------------------------------------------
const LWM = {
  HULL: 3200, RACK: 420, ENGINE: 520, NOSE: 380,
  SPEED: 330, SPEED2: 395, HOOK: 230,
  WARN: 1.25, WARN2: 0.85, GAP: 1.1,
  SALVO: 2.1, BURST: 1.1, MINE_FUSE: 1.8, POD: 1.7,
};
// parts, in the hull's own frame (nose up)
const LW_PARTS = [
  { id: 'nose', ox: 0, oy: -64, r: 12, hp: LWM.NOSE },
  { id: 'engL', ox: -30, oy: -36, r: 13, hp: LWM.ENGINE }, { id: 'engR', ox: 30, oy: -36, r: 13, hp: LWM.ENGINE },
  { id: 'rackL', ox: -13, oy: 10, r: 11, hp: LWM.RACK }, { id: 'rackR', ox: 13, oy: 10, r: 11, hp: LWM.RACK },
];
const lwLocal = (b, ox, oy) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return [b.x + ox * c - oy * s, b.y + ox * s + oy * c]; };
const lwPart = (b, id) => b.parts.find(q => q.id === id);
const lwOn = b => b.x > -60 && b.x < W + 60 && b.y > -60 && b.y < H + 60;
const lwRacks = b => b.parts.filter(q => q.id.startsWith('rack') && q.alive);

function spawnLindwurm(G) {
  G.boss = {
    impl: LINDWURM, x: 520, y: -260, rot: Math.PI, t: 0, state: 'enter', hp: LWM.HULL, maxHp: LWM.HULL, flash: 0, noBump: true, bump: [34, 64],
    parts: LW_PARTS.map(q => Object.assign({}, q, { max: q.hp, alive: true, flash: 0, muzzle: 0, rot: Math.PI })),
    run: null, k: 0, gapT: 0, warns: [], ph2: false, vx: 0, vy: 0, salvoT: 1.2, burstT: 1.0, burst: 0, burstGap: 0, mineT: 0, said: {}, dyingT: 0, spray: 0,
  };
  G.swMines = [];
  lwQueue(G, G.boss, 'down', 2.2);
}

// what comes next: a warning on the edge it'll come in from, then the run
const LW_SEQ = ['down', 'hook', 'up', 'across', 'down', 'hook', 'up'];
function lwQueue(G, b, kind, warn) {
  const p = G.player;
  let P0, P1, P2, dur, sp = (b.ph2 ? LWM.SPEED2 : LWM.SPEED) * lwPace(b), edge, wx, wy;
  if (kind === 'down') {
    const x = clamp(p.x + rand(-60, 60), 60, 420);
    P0 = [x + rand(-40, 40), -170]; P1 = [x, H * 0.5]; P2 = [clamp(x + rand(-90, 90), 40, 440), H + 170];
    edge = 'T'; wx = x;
  } else if (kind === 'up') {
    const x = clamp(p.x + (p.x < 240 ? rand(40, 110) : rand(-110, -40)), 50, 430);
    P0 = [x, H + 170]; P1 = [x + rand(-30, 30), H * 0.45]; P2 = [clamp(x + rand(-80, 80), 40, 440), -170];
    edge = 'B'; wx = x;
  } else if (kind === 'across') {
    const y = clamp(p.y - rand(60, 160), 330, 600);
    P0 = [-170, y]; P1 = [W * 0.55, y + rand(-40, 60)]; P2 = [-170, clamp(y + rand(-260, -160), 120, 500)];
    edge = 'L'; wy = y; sp *= 0.92;
  } else {
    // the hook: in over the top, round the bay through a wide turn, out the side
    kind = 'hook';
    const cx = clamp(p.x, 160, 330), cy = clamp(p.y - 140, 360, 520), dir = chance(0.5) ? 1 : -1;
    b.hookC = [cx, cy, dir];
    P0 = [cx - dir * 150, -170]; P1 = [cx + dir * 260, cy - 40]; P2 = [-170, cy + 220];
    edge = 'T'; wx = P0[0]; sp = LWM.HOOK * lwPace(b) * (b.ph2 ? 1.12 : 1);
  }
  // a quadratic's length, near enough
  const len = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) + Math.hypot(P2[0] - P1[0], P2[1] - P1[1]);
  dur = len / sp;
  b.run = { kind, path: bezPath(P0, P1, P2, dur), dur, t: -warn, P0, fired: false, mines: 0 };
  b.warns.push({ edge, x: wx, y: wy, t: 0, dur: warn, label: 'LINDWURM' });
  b.x = P0[0]; b.y = P0[1];
  Sfx.warn();
}
// a turbofan lost slows it down
const lwPace = b => 1 - 0.13 * b.parts.filter(q => q.id.startsWith('eng') && !q.alive).length;

const LINDWURM = {
  // it skims a few feet over the water, so it and its shadow pass over the boats
  overEscorts: true,
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    for (const q of b.parts) { q.flash -= dt; q.muzzle -= dt; }
    for (const w of b.warns) w.t += dt;
    b.warns = b.warns.filter(w => w.t < w.dur);
    if (b.state === 'dying') { lwDying(G, b, dt); return; }
    const R = b.run;
    if (R) {
      R.t += dt;
      if (R.t >= 0) {
        if (b.state === 'enter') {
          b.state = 'fight'; b.noBump = false;
          G.say('enemy', 'Lindwurm, in the bay. I see the boats. Beginning my run.', 'talk');
        }
        const [nx, ny] = R.path(R.t);
        b.vx = (nx - b.x) / dt; b.vy = (ny - b.y) / dt;
        b.x = nx; b.y = ny;
        if (b.vx * b.vx + b.vy * b.vy > 100) b.rot = turnToward(b.rot, headingOf(b.vx, b.vy), 6 * dt);
        if (G.state === 'play' && p.alive) lwAttacks(G, b, dt);
        // spray: it runs so low the water boils behind it
        b.spray -= dt;
        if (b.spray <= 0 && lwOn(b)) {
          b.spray = 0.03;
          for (const s of [-1, 1]) {
            const [x, y] = lwLocal(b, s * 34, 40);
            FX.add({ kind: 'smoke', spr: SPR.steam, x, y, vx: s * rand(30, 60) * Math.cos(b.rot), vy: s * rand(30, 60) * Math.sin(b.rot), drag: 1.5, size: rand(5, 8), grow: 22, life: rand(0.7, 1.1), alpha: 0.6, layer: 'low' });
          }
          const [tx, ty] = lwLocal(b, 0, 74);
          FX.add({ kind: 'smoke', spr: SPR.steam, x: tx + rand(-6, 6), y: ty + rand(-6, 6), size: rand(6, 9), grow: 18, life: 1.4, alpha: 0.45, ground: true, layer: 'ground' });
        }
        if (R.t > R.dur + 0.15 && !lwOn(b)) {
          b.run = null;
          b.gapT = (b.ph2 ? LWM.GAP * 0.75 : LWM.GAP);
          // below half: often straight back the other way, on short warning
          if (b.ph2 && (R.kind === 'down' || R.kind === 'up') && !R.double && chance(0.6)) { lwQueue(G, b, R.kind === 'down' ? 'up' : 'down', LWM.WARN2); b.run.double = true; }
        }
      }
    } else {
      b.gapT -= dt;
      if (b.gapT <= 0 && G.state === 'play') lwQueue(G, b, LW_SEQ[b.k++ % LW_SEQ.length], b.ph2 ? LWM.WARN2 * 1.2 : LWM.WARN);
    }
    // the nose turret tracks you between bursts
    const n = lwPart(b, 'nose');
    if (n.alive) { const [nx, ny] = lwLocal(b, n.ox, n.oy); n.rot = turnToward(n.rot, aimFrom(nx, ny), 4 * dt); }
    if (b.hp < b.maxHp * 0.5 && chance(dt * 14) && lwOn(b)) { const [x, y] = lwLocal(b, rand(-8, 8), rand(-20, 40)); smokePuff(x, y, rand(6, 10), { layer: 'high', alpha: 0.5 }); }
    for (const q of b.parts) if (!q.alive && chance(dt * 7) && lwOn(b)) { const [x, y] = lwLocal(b, q.ox, q.oy); smokePuff(x, y, rand(5, 8), { layer: 'high', alpha: 0.55 }); }
  },

  hit(b, x, y, dmg) {
    if (b.state !== 'fight') return false;
    const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dy = y - b.y;
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    for (const q of b.parts) if (q.alive && (lx - q.ox) ** 2 + (ly - q.oy) ** 2 < (q.r + 2) ** 2) { lwPartHit(b, q, dmg); return true; }
    if ((lx * lx) / (20 * 20) + (ly * ly) / (76 * 76) < 1) { this.damage(b, dmg); return true; }
    if (Math.abs(lx) < 64 && ly > 14 && ly < 46) { this.damage(b, dmg * 0.6); return true; }
    if (Math.abs(lx) < 34 && ly > -46 && ly < -26) { this.damage(b, dmg * 0.6); return true; }
    return false;
  },
  // a blast in reach of it (bombs, rockets: it flies that low)
  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    let hitPart = false;
    for (const q of b.parts) {
      if (!q.alive) continue;
      const [px, py] = lwLocal(b, q.ox, q.oy);
      if (dist2(px, py, x, y) < (r + q.r) ** 2) { lwPartHit(b, q, dmg * 0.6); hitPart = true; }
    }
    if (dist2(b.x, b.y, x, y) < (r + 48) ** 2) this.damage(b, dmg * (hitPart ? 0.5 : 1));
  },
  damage(b, dmg) {
    if (b.state !== 'fight') return;
    b.hp -= dmg; b.flash = 0.04;
    if (!b.ph2 && b.hp < b.maxHp * 0.5) {
      b.ph2 = true;
      Game.say('enemy', 'Lindwurm is hit! Going to war power. Mines away!', 'talk');
      Game.later(2.2, () => Game.say('tinker', "It's dropping something in its wake, Lead! Mines! Stay off its track!", 'tip'));
    }
    if (b.hp <= 0) lwDown(b);
  },
  shadow(ctx, b) {
    if (b.state === 'dying' && b.sunk) return;
    if (!lwOn(b)) return;
    // right underneath it: it's only a few feet up
    drawSpr(ctx, SPR.lindwurm, b.x + 6, b.y + 9, b.rot, 0.98, 0.34, 1, 'shadow');
  },
  draw(ctx, b) {
    if (!lwOn(b) || (b.run && b.run.t < 0 && b.state !== 'dying')) return;
    const s = SPR.lindwurm;
    // the turbofans' glow, blowing back under the wings
    if (b.state !== 'dying') {
      ctx.globalCompositeOperation = 'lighter';
      for (const id of ['engL', 'engR']) {
        const q = lwPart(b, id);
        if (!q.alive) continue;
        const [x, y] = lwLocal(b, q.ox, q.oy + 18), f = rand(0.85, 1.2);
        ctx.drawImage(SPR.glowO.img, x - 9 * f, y - 9 * f, 18 * f, 18 * f);
        ctx.drawImage(SPR.glowY.img, x - 4, y - 4, 8, 8);
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    drawSpr(ctx, s, b.x, b.y, b.rot);
    if (b.flash > 0) drawSpr(ctx, s, b.x, b.y, b.rot, 1, 0.16, 1, 'white');
    for (const q of b.parts) {
      const [x, y] = lwLocal(b, q.ox, q.oy);
      if (!q.alive) { drawPartWreck(ctx, x, y, q.r, b.rot, q.ox * 0.1 + q.oy * 0.03); continue; }
      const spr = q.id === 'nose' ? SPR.bossTurret : q.id.startsWith('eng') ? SPR.lwEngine : SPR.lwRack;
      const rot = q.id === 'nose' ? q.rot : b.rot, sc = q.id === 'nose' ? 0.5 : 1;
      drawSpr(ctx, spr, x, y, rot, sc);
      if (q.flash > 0) drawSpr(ctx, spr, x, y, rot, sc, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, x - 8, y - 8, 16, 16); ctx.globalCompositeOperation = 'source-over'; }
    }
  },
  aims(b, L) {
    if (b.state !== 'fight' || !lwOn(b)) return;
    for (const q of b.parts) if (q.alive) { const [x, y] = lwLocal(b, q.ox, q.oy); L.push({ ref: q, x, y, seek: true }); }
    L.push({ ref: b, x: b.x, y: b.y, seek: true });
  },
};

function lwPartHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const [x, y] = lwLocal(b, q.ox, q.oy);
  explosion(x, y, 30);
  G.reward(x, y, 1200, 180);
  LINDWURM.damage(b, 100);
  if (q.id === 'nose') G.say('tinker', "Its nose gun's gone, Lead!", 'tip');
  else if (q.id.startsWith('eng')) G.say('tinker', b.parts.some(e => e.id.startsWith('eng') && e.alive) ? "One of its fans is gone! It's slowing down!" : "Both fans out! It's wallowing, Lead!", 'tip');
  else G.say('brask', lwRacks(b).length ? "One of its racks is gone! That's half the missiles off my boats, Kestrel!" : "Both racks gone! It can't touch the boats now. Finish it!", 'tip');
}

function lwAttacks(G, b, dt) {
  const p = G.player, R = b.run, on = lwOn(b) && b.y > -20 && b.y < H - 10;
  if (!on) return;
  const n = lwPart(b, 'nose');
  // nose turret: aimed bursts
  if (n.alive) {
    const [nx, ny] = lwLocal(b, n.ox, n.oy);
    if (b.burst > 0) {
      b.burstGap -= dt;
      if (b.burstGap <= 0) {
        b.burst--; b.burstGap = 0.09; n.muzzle = 0.05;
        eShot(nx + dirX(n.rot) * 12, ny + dirY(n.rot) * 12, n.rot + rand(-0.04, 0.04), 260, SPR.bOrange, 6);
        Sfx.eshot();
      }
    } else {
      b.burstT -= dt;
      if (b.burstT <= 0 && dist2(nx, ny, p.x, p.y) > 140 * 140) { b.burst = b.ph2 ? 8 : 6; b.burstGap = 0; b.burstT = LWM.BURST / G.diff; }
    }
  }
  // the engine pods: a fan of three each, at you
  b.podT = (b.podT ?? 0.8) - dt;
  if (b.podT <= 0) {
    b.podT = LWM.POD / G.diff;
    for (const q of b.parts) {
      if (!q.alive || !q.id.startsWith('eng')) continue;
      const [ex, ey] = lwLocal(b, q.ox, q.oy);
      if (ey < 30 || ey > H - 40 || dist2(ex, ey, p.x, p.y) < 110 * 110) continue;
      eFan(ex, ey, aimFrom(ex, ey), 3, 0.32, 210, SPR.bPink, 6);
    }
    Sfx.eshot();
  }
  // the racks: rockets on marks round you, and once a run, marked missiles at a boat
  const racks = lwRacks(b);
  if (racks.length) {
    b.salvoT -= dt;
    if (b.salvoT <= 0) {
      b.salvoT = (R.kind === 'hook' ? LWM.SALVO * 0.7 : LWM.SALVO) / G.diff;
      const n2 = racks.length * 3 + (b.ph2 ? 2 : 0);
      const pts = [[p.x + (p.vx || 0) * 0.5, p.y]];
      for (let k = 1; k < n2; k++) { const a = rand(0, TAU), d = rand(70, 140); pts.push([p.x + Math.cos(a) * d, p.y + Math.sin(a) * d]); }
      for (const [k, [x, y]] of pts.entries()) {
        const q = racks[k % racks.length], [rx, ry] = lwLocal(b, q.ox, q.oy);
        q.muzzle = 0.1;
        addMark(clamp(x, 20, W - 20), clamp(y, 60, H - 20), { r: 32, dur: 1.45, dmg: 14, src: [rx, worldD(ry)], fly: 0.55, arc: 70 });
      }
      Sfx.missile();
    }
    if (!R.fired && R.t > R.dur * 0.25) {
      const t = pickStrikeTarget(b.x, b.y, { kinds: ['escort'] });
      if (t && t.kind === 'lc' && t.st === 'cross') {
        R.fired = true;
        for (const q of racks) { const [rx, ry] = lwLocal(b, q.ox, q.oy); strikeMissile(rx, ry, headingOf(t.x - rx, t.y - ry), t, STRIKE_HALF); q.muzzle = 0.12; }
        if (!b.said.boats) { b.said.boats = true; G.later(0.4, () => G.say('brask', "Missiles on my boats! Kestrel, shoot them down! And go for its racks!", 'tip')); }
      }
    }
  }
  // a line of flak mines dropped in its wake, over the water (more below half)
  if (R.kind !== 'hook' && R.mines < (b.ph2 ? 9 : 5)) {
    b.mineT -= dt;
    if (b.mineT <= 0) {
      b.mineT = 0.34;
      const [x, y] = lwLocal(b, 0, 70);
      if (x > 20 && x < W - 20 && y > 40 && y < H - 30 && G.map.onWater(x, worldD(y))) {
        R.mines++;
        G.swMines.push({ x, y, t: 0, fuse: LWM.MINE_FUSE / Math.sqrt(G.diff) });
      }
    }
  }
}

// flak mines: bob on the water, blink faster, and burst into a ring
function updateSwMines(G, dt) {
  const L = G.swMines;
  if (!L || !L.length) return;
  for (const m of L) {
    m.t += dt;
    m.y += G.scroll * dt;
    if (m.t >= m.fuse) {
      m.dead = true;
      const a0 = rand(0, TAU);
      for (let k = 0; k < 8; k++) {
        const a = a0 + k * TAU / 8;
        G.eBullets.push({ x: m.x + Math.sin(a) * 10, y: m.y - Math.cos(a) * 10, vx: Math.sin(a) * 140, vy: -Math.cos(a) * 140, spr: SPR.bOrange, dmg: 4, r: 4.5 });
      }
      FX.add({ kind: 'glow', spr: SPR.glowY, x: m.x, y: m.y, size: 20, grow: 30, life: 0.16, alpha: 0.95, layer: 'high' });
      FX.add({ kind: 'ring', x: m.x, y: m.y, size: 6, grow: 110, life: 0.25, alpha: 0.6, layer: 'high' });
      for (let k = 0; k < 4; k++) FX.add({ kind: 'smoke', spr: SPR.steam, x: m.x + rand(-6, 6), y: m.y + rand(-6, 6), vy: -rand(20, 40), size: 6, grow: 14, life: 0.8, alpha: 0.6, layer: 'low' });
      Sfx.flak();
    }
    if (!m.dead) G.hazards.push({ x: m.x, y: m.y, r: 44 });
  }
  G.swMines = L.filter(m => !m.dead);
}
function drawSwMines(ctx, G) {
  for (const m of G.swMines || []) {
    const bob = Math.sin(m.t * 6) * 0.6, u = m.t / m.fuse;
    drawSpr(ctx, SPR.swMine, m.x, m.y + bob);
    const on = Math.floor(m.t * (u > 0.6 ? 14 : 6)) % 2 === 0;
    if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowO.img, m.x - 6, m.y - 6 + bob, 12, 12); ctx.globalCompositeOperation = 'source-over'; }
    ctx.strokeStyle = u > 0.6 && on ? PC.redHi : 'rgba(184,72,58,0.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(m.x, m.y, 44 * clamp(u, 0.3, 1), 0, TAU); ctx.stroke();
  }
}

function lwDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 3.2; b.hp = 0; b.noBump = true; b.run = null; b.warns = [];
  G.eBullets.length = 0; G.marks = [];
  G.reward(b.x, b.y, 12000, 1800);
  G.objectiveHit('boss');
  G.stats.airKills++;
  // (keep it on the screen to go in)
  b.x = clamp(b.x, 80, W - 80); b.y = clamp(b.y, 120, H - 160);
  G.say('enemy', 'Lindwurm is hit! I cannot hold her up... going in!', 'talk');
}
function lwDying(G, b, dt) {
  b.dyingT -= dt;
  // it ploughs into the bay: slewing, slowing, shedding pieces
  const sp = Math.max(0, b.dyingT * 40);
  b.x += dirX(b.rot) * sp * dt; b.y += dirY(b.rot) * sp * dt;
  b.rot += dt * 0.35;
  if (chance(dt * 14)) { const [x, y] = lwLocal(b, rand(-40, 40), rand(-60, 60)); explosion(x, y, rand(16, 30)); }
  if (chance(dt * 20)) FX.add({ kind: 'smoke', spr: SPR.steam, x: b.x + rand(-50, 50), y: b.y + rand(-60, 60), vy: -rand(20, 60), size: rand(8, 14), grow: 30, life: 1.2, alpha: 0.6, layer: 'low' });
  if (b.dyingT <= 0) {
    for (let k = 0; k < 7; k++) explosion(b.x + rand(-60, 60), b.y + rand(-70, 70), rand(30, 50), { ground: true });
    explosion(b.x, b.y, 100, { ground: true });
    Terrain.decal(b.x, worldD(b.y), 130, decalSlick(90));
    G.whiteout = 0.5; G.shake(20);
    G.boss = null;
    const done = () => {
      if (G.state !== 'play') return;
      if (G.briefActive()) G.later(0.3, done); else G.onBossKilled();
    };
    G.later(1.6, done);
  }
}

// the edge warnings, Falcon Wing's style
function lwDrawWarns(ctx, G) {
  const b = G.boss;
  if (b && b.impl === LINDWURM) drawEdgeWarns(ctx, G, b.warns);
}

// ---------------------------------------------------------------------------
// The second wave crosses the bay in pairs while the Lindwurm hunts it
// ---------------------------------------------------------------------------
function swBayInit(G) {
  const L = G.escorts.filter(e => e.kind === 'lc' && e.tag === 'wave2' && friendAlive(e));
  L.forEach((e, j) => {
    e.st = 'hold'; e.hy = H - 64 - (j % 2) * 30; e.lane = 250 + Math.floor(j / 2) * 62 + (j % 2) * 16;
    e.y = groundY(e.d);
  });
  G.swBayT = 7;
  // the destroyers stand off at the mouth of the bay
  if (G.swFleet) G.swFleet.hold = true;
}
function swBayTick(G, dt) {
  if (!G.bossOn && !G.swBayGo) return;
  G.swBayGo = true;
  G.swBayT -= dt;
  if (G.swBayT > 0) return;
  const hold = G.escorts.filter(e => e.kind === 'lc' && e.tag === 'wave2' && friendAlive(e) && e.st === 'hold');
  if (!hold.length) return;
  G.swBayT = G.boss && G.boss.state === 'fight' ? 15 : 6;
  hold.slice(0, 2).forEach(e => { e.st = 'cross'; });
  if (!G.flags.swCross) { G.flags.swCross = true; G.say('brask', "Second wave, go! Across the bay, two at a time! Kestrel, keep that thing off them!", 'talk'); }
}

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
// The Lindwurm, nose up: long slab-sided hull, stubby wings aft, canards up
// front carrying the turbofans, a big tail with a T-plane
function drawLindwurmSpr(g) {
  const hull = linGrad(g, -20, 0, 20, 0, ['#2e302b', '#5c5e58', '#7a7c74', '#4a4c46', '#24261f']);
  const wing = linGrad(g, 0, 12, 0, 48, ['#5a5c56', '#33352f']);
  both(s => {
    polyS(g, [[16, 14], [60, 24], [64, 34], [62, 44], [18, 40]], s); fillStroke(g, wing, '#0b0c0a', 1);
    polyS(g, [[56, 26], [64, 34], [62, 44], [57, 43]], s); fillStroke(g, '#8e2b26', '#3a1512', 0.6);
    // endplate float
    polyS(g, [[58, 22], [66, 24], [66, 48], [58, 48]], s); fillStroke(g, '#3a3c36', '#0b0c0a', 0.7);
    // canard
    polyS(g, [[14, -48], [40, -40], [42, -32], [16, -30]], s); fillStroke(g, wing, '#0b0c0a', 0.9);
    // T-tail plane
    polyS(g, [[3, 62], [30, 70], [30, 76], [3, 74]], s); fillStroke(g, wing, '#0b0c0a', 0.8);
  });
  symPath(g, [[0, -80], [8, -74], [15, -60], [19, -40], [20, 0], [19, 40], [14, 62], [8, 76], [0, 80]]);
  fillStroke(g, hull, '#050605', 1.1);
  // chine line, windows along the flight deck, the red band
  both(s => { g.fillStyle = 'rgba(14,15,13,0.45)'; g.fillRect(s > 0 ? 15 : -17, -50, 2, 100); });
  canopy(g, 0, -60, 7, 8, ['#efb055', '#5a2116']);
  g.fillStyle = '#b8483a'; g.fillRect(-19, -22, 38, 4);
  g.fillStyle = '#d3cbb4'; for (let y = -40; y < 30; y += 7) { g.fillRect(-15, y, 2, 3); g.fillRect(13, y, 2, 3); }
  // the spine fairing and the tail fin seen from above
  g.fillStyle = '#383a35'; g.fillRect(-4, 24, 8, 54);
  g.fillStyle = '#6b6a62'; g.fillRect(-2, 26, 4, 50);
  g.fillStyle = '#8e2b26'; g.fillRect(-2, 66, 4, 8);
}
function drawLwEngineSpr(g) {
  g.fillStyle = '#2a2c28'; g.fillRect(-9, -14, 18, 30);
  g.fillStyle = linGrad(g, -9, 0, 9, 0, ['#3d3f39', '#7a7c74', '#3d3f39']); g.fillRect(-8, -13, 16, 28);
  g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(0, -12, 7, 3, 0, 0, TAU); g.fill();
  g.strokeStyle = '#5c5d55'; g.lineWidth = 1; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(k * 3, -14); g.lineTo(k * 3.5, -10); g.stroke(); }
  g.fillStyle = '#1b1d1a'; g.fillRect(-6, 13, 12, 3);
}
function drawLwRackSpr(g) {
  g.fillStyle = '#292b27'; g.fillRect(-8, -12, 16, 24);
  g.fillStyle = '#5c5d55'; g.fillRect(-7, -11, 14, 22);
  g.fillStyle = '#0e0f0d'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(-3.5 + j * 7, -6 + i * 6, 2.2, 0, TAU); g.fill(); }
  g.fillStyle = '#b8483a'; g.fillRect(-7, 9, 14, 2);
}
function buildSeawallSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.lindwurm = P(140, 166, drawLindwurmSpr);
  SPR.lwEngine = P(22, 34, drawLwEngineSpr);
  SPR.lwRack = P(18, 26, drawLwRackSpr);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function seawallInit(G) {
  act4Init(G);
  wingInit(G);
  G.swMarines = []; G.swMines = []; G.swCrossed = 0; G.swBayT = 0; G.swBayGo = false; G.swSpotsDone = false; G.swLandT = undefined;
  ovFlightInit(G);
  swFleetInit(G);
  G.flags.swFleet = true;
}

function seawallUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  const F = G.swFleet;
  if (F && F.hold) {
    // standing off at the mouth of the bay: easing down to a stop there as the
    // ground stops, not jumping to it
    const want = clamp(G.scroll + (G.rcam + (H - 560) - F.anchor) * 0.6, -30, 150);
    F.v = moveToward(F.v, want, 30, dt);
    F.anchor += F.v * dt;
  } else updateLhFleet(G, dt);
  updateLhTorps(G, dt);
  lhFleetFire(G);
  updateSwMarines(G, dt);
  updateSwMines(G, dt);
  swBayTick(G, dt);
  // the first wave's count stops showing once every live boat is ashore
  if (!G.flags.swLanded6) {
    const left = G.escorts.filter(e => e.kind === 'lc' && e.tag === 'craft' && friendAlive(e) && e.st !== 'landed').length;
    if (G.flags.swLand && !left) {
      G.flags.swLanded6 = true;
      swLandDone(G);
      const ob = G.objectives.find(o => o.id === 'craft');
      if (ob && ob.count >= ob.need) G.later(0.5, () => G.say('brask', "First wave's ashore on Red! The Marines are over the wall, Kestrel!", 'talk'));
    }
  }
  // the bot: the Lindwurm's run line is dangerous from its warning on
  const b = G.boss;
  if (b && b.impl === LINDWURM && b.run) {
    const R = b.run, [x0, y0] = R.path(Math.max(0, R.t)), [x1, y1] = R.path(Math.min(R.dur, Math.max(0, R.t) + 1.2));
    G.hazards.push({ seg: true, x0, y0, x1, y1, hw: 56 });
  }
}

// the first wave is ashore (or gone): back to work
function swLandDone(G) {
  const F = G.swFleet;
  if (F) { F.leadY = SW_LEAD_Y; F.standOff = false; }
  if (G.state === 'play' && !G.boss) G.targetScroll = SCROLL_SPEED;
}

function seawallJumped(G, d) {
  // the fleet where it'd be: the first wave ashore past Red beach, the second
  // wave with you past the town
  const F = G.swFleet;
  if (F) F.anchor = G.rcam + (H - SW_LEAD_Y);
  if (F && d >= SWL.LAND - 1100 && d < SWL.LAND) { F.leadY = SWL.LEAD_UP; F.standOff = true; F.anchor = G.rcam + (H - SWL.LEAD_UP); }
  if (d >= SWL.LAND) {
    G.flags.swLand = true; G.flags.swLanded6 = true;
    for (const e of G.escorts) if (e.kind === 'lc' && e.tag === 'craft') { e.dead = true; e.gone = true; e.st = 'landed'; }
  }
  if (d >= SWL.SPLIT + 200) for (const f of G.ovFlight || []) f.state = 'gone';
  if (d >= SWL.WAVE2 + 100 && !G.flags.swWave2) {
    G.flags.swWave2 = true;
    swSpawnWave(G, 'wave2', -190, 0);
  }
  for (const e of G.escorts) if (e.fleet) { e.d = F.anchor + (e.offD || 0); e.tx = undefined; e.want = null; e.planT = 0; }
}

function seawallStartBoss(G) {
  G.targetScroll = 0;
  swBayInit(G);
  G.later(1.0, () => {
    G.showBanner('WARNING', 'Lindwurm inbound', 3.5, PC.redHi);
    G.say('varga', "Whatever that is, Kestrel, it's between the second wave and the quays. Sink it.", 'brief');
    G.later(1.2, () => spawnLindwurm(G));
    loopWaves(G, [
      { type: 'sabre', xs: [150, 300, 450], missile: true }, { type: 'swarm', n: 10, x: 420 }, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true },
      { type: 'kite', xs: [150, 300, 450] }, { type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'vulture', xs: [200, 400] },
      { type: 'sabre', xs: [150, 450] }, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true },
    ], 10, () => G.boss && G.boss.impl === LINDWURM && G.boss.state !== 'dying', 12);
  });
}

function seawallBar(G) {
  const b = G.boss;
  if (!b || b.impl !== LINDWURM) return null;
  const tot = b.maxHp + b.parts.reduce((s, q) => s + q.max, 0), now = Math.max(0, b.hp) + b.parts.reduce((s, q) => s + (q.alive ? Math.max(0, q.hp) : 0), 0);
  const dead = b.parts.filter(q => !q.alive).length;
  return ['LINDWURM', now / tot, dead ? `${dead}/5 PARTS` : null];
}

// bombs and rockets reach it: it flies that low (weapons.js blastGround)
function seawallOnBlast(G, x, y, r, dmg, bossDmg) {
  const b = G.boss;
  if (dmg === undefined || !b || b.impl !== LINDWURM || !G.bossOn) return;
  onBoss(bossDmg !== undefined ? Math.min(dmg, bossDmg) : dmg, k => LINDWURM.blast(b, x, y, r, k));
}

function seawallDrawGround(ctx, G) {
  drawSwMarines(ctx, G);
  drawLhTorps(ctx, G);
  drawSwMines(ctx, G);
}
function seawallDrawSky(ctx, G) {
  ovDrawFlight(ctx, G, true);
}
function seawallDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  ovDrawFlight(ctx, G, false);
}
function seawallDrawHud(ctx, G) {
  lwDrawWarns(ctx, G);
}
