'use strict';
// ---------------------------------------------------------------------------
// Operation Smokestack (Act III, mission 14): a night raid on what feeds the
// Vossberg front: the Ostbahn rail yards and the Leuna synthetic-fuel plant.
// Night and chain reactions together: every tank car and fuel tank that goes
// up lights the ground around it. Flakturm towers guard both.
//
// Boss: the Cauldron, the plant's hydrogenation block. Three flare stacks
// burn off gas in columns of fire straight down the screen (the lane is
// marked a moment before), and the block is armored until all three are
// down. Then it vents rings of rounds, and harder once it's burning.
// ---------------------------------------------------------------------------

const SM = {
  YARD0: 1500, YARD1: 4300,
  PLANT0: 4900, PLANT1: 8300,
  BOSS: 9500, GEN_END: 14000,
  CORE_D: 9500 + 640,     // the Cauldron's block (world d): it sits ~160px down from the top at the stop
};
const SM_STOPS = [
  [-1e9, [92, 88, 70]], [SM.YARD0 - 300, [80, 77, 66]], [SM.YARD1 + 200, [80, 77, 66]],
  [SM.PLANT0 - 300, [74, 71, 62]], [1e9, [74, 71, 62]],
];
// rail yard: four lots of sidings, each with a few tracks
const SM_YARDS = [[1650, 2250, 40, 300], [2450, 3050, 170, 430], [3250, 3800, 40, 300], [3950, 4250, 170, 430]];

// clusters: [kind, dx, dd]
const SM_TANKS = [['fuel', -40, 0], ['fuel', 0, 22], ['fuel', 40, 0], ['gastank', -20, -36], ['gastank', 22, -36]];
const SM_COLUMN = [['factory', 0, 0], ['gastank', -64, 40], ['gastank', 64, 40], ['fuel', -66, -36], ['fuel', 66, -36]];
const SM_TOWERS = [['cooling', -50, 0], ['cooling', 50, 0], ['xformer', 0, -50], ['xformer', 0, 50]];

// where they stand in the plant, and the guns round the yards and the plant
const SM_CLUSTERS = [[SM_TANKS, 140, 5150], [SM_COLUMN, 300, 5420], [SM_TOWERS, 160, 6000], [SM_TANKS, 330, 6300], [SM_COLUMN, 200, 6900], [SM_TANKS, 360, 7200], [SM_TOWERS, 300, 7820], [SM_TANKS, 130, 8100]];
const SM_SHEDS = [[320, 2300], [130, 3150], [330, 3880]];
const SM_FLAKTURMS = [[552, 3560], [552, 7550]];
const SM_GUNS = [
  ['slight', 540, 1980], ['slight', 40, 2600], ['slight', 540, 3400], ['slight', 40, 4100], ['slight', 560, 5300], ['slight', 480, 6150], ['slight', 560, 6850], ['slight', 480, 7700],
  ['flak', 560, 1960], ['aa', 440, 2080], ['flak', 20, 2250], ['ripsaw', 560, 2550], ['aa', 470, 2900],
  ['flak', 560, 3100], ['sam', 450, 3350], ['aa', 30, 3700], ['ripsaw', 560, 4000], ['flak', 440, 4200],
  ['flak', 560, 5050], ['aa', 470, 5760], ['ripsaw', 560, 5900], ['sam', 480, 6000], ['flak', 20, 6450],
  ['aa', 560, 6650], ['ripsaw', 20, 7050], ['flak', 560, 7350], ['sam', 470, 7900], ['aa', 20, 8200], ['ripsaw', 560, 8250],
];

function generateSmokestack(seed) {
  const R = makeRng(seed ^ 0x5e0c57ac);
  const m = { seed, stops: SM_STOPS, shadeGround: shadeSmokestack, paint: paintSmokestack, end: SM.GEN_END };
  const p1 = R() * TAU, p2 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;
  // the road north, the Ostbahn main line beside it as far as the plant
  m.roadX = d => 487 + 4 * Math.sin(d * 0.0021 + p1); m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = SM.CORE_D - 210;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1, half: 11 }];
  m.onRoad = (x, d, r) => d < m.road1 + r && Math.abs(x - m.roadX(d)) < 16 + r;
  m.railX = () => 452; m.railRot = () => headingOf(0, -2); m.rail0 = -200; m.rail1 = 8420;
  m.onWater = () => false;
  m.streets = [5700, 6600, 7500];

  // the yards: sidings every 60, fanning out from the main line at one end
  m.yards = SM_YARDS; m.sidings = []; m.leads = [];
  SM_YARDS.forEach(([a, b, x0, x1], i) => {
    const north = i === 3, xs = []; for (let x = x0 + 30; x < x1 - 10; x += 60) xs.push(x);
    const e = north ? b : a, s = north ? 1 : -1, L = { ax: 452, ad: e + s * 204, bx: xs[0], bd: e - s * 4 };      // the lead crosses to the far siding
    m.leads.push(L);
    for (const x of xs) { const j = lerp(L.ad, L.bd, (x - L.ax) / (L.bx - L.ax)); m.sidings.push(north ? { x, d0: a + 8, d1: j, buf: a + 8 } : { x, d0: j, d1: b - 6, buf: b - 6 }); }
  });
  m.tracks = [{ x: m.railX, d0: -200, d1: m.rail1 }, ...m.sidings.map(t => ({ x: () => t.x, d0: t.d0, d1: t.d1 }))];
  const onLead = (x, d, r) => m.leads.some(l => segDist(l, x, d) < 9 + r), inYard = (x, d, r) => SM_YARDS.some(([a, b, x0, x1]) => x > x0 - r && x < x1 + r && d > a - r && d < b + r);
  m.reserved = (x, d, r) => (d < m.rail1 + 10 && Math.abs(x - 452) < 12 + r) || onLead(x, d, r) || inYard(x, d, r) || m.streets.some(s => (Math.abs(d - s) < 13 + r || Math.abs(d - s + 21) < 10 + r) && x < m.roadX(d) + 10);
  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;
  for (const s of m.streets) link('road', 20, -70, s, m.roadX(s), s);
  m.crossings = m.streets.slice();

  // ---- the targets' ground ----
  for (const [k, x, d] of SM_CLUSTERS) clusterPad(T, k, x, d);
  for (const [x, d] of SM_SHEDS) { T.solid(x, d, 44); patch('cinder', x - 50, x + 50, d - 50, d + 50, { c: 16, n: 12 }); }
  for (const [x, d] of SM_FLAKTURMS) { T.solid(x, d, 44); patch('concrete', x - 46, x + 46, d - 46, d + 46, { c: 5, n: 2, seed: 3 }); link('road', 13, x - 30, d - 40, m.roadX(d - 40), d - 40); }
  T.solid(300, SM.CORE_D, 150); T.solid(60, SM.CORE_D + 30, 50); T.solid(540, SM.CORE_D + 30, 50);
  m.guns = gunPads(m, T, R, SM_GUNS, { track: (x, d) => (x > m.roadX(d) ? m.roadX(d) : null) });

  // ---- the Ostbahn yards ----
  for (const [a, b, x0, x1] of SM_YARDS) patch('cinder', x0 - 6, x1 + 6, a - 4, b + 4, { c: 12, n: 14 });
  const off = (x, d, r) => m.reserved(x, d, r) || T.onLink(x, d, r - 2);
  for (const L of [[310, 428, 1600, 2260], [8, 158, 2350, 3060], [312, 428, 3220, 3800], [8, 158, 3900, 4400]].map(([x0, x1, d0, d1]) => ({ x0, x1, d0, d1 }))) fillLot(m, R, T, L, ['goods', 'turntable', 'stage', 'goods', 'longshed', 'heap', 'office'], ['wagon', 'crates', 'tower', 'mast', 'hut', 'drum', 'lorry', 'heap'], 7, 16, off);
  for (const t of m.sidings) if (R.chance(0.5)) prop('lampmast', 0, 0, t.x + 30, (t.d0 + t.d1) / 2 + R.range(-90, 90));
  for (const d of [1470, 2240, 3040, 4500]) T.build('signalbox', 0, 0, 424, d, 11, 13, 0, off);

  // ---- the Leuna plant ----
  const lots = [[4960, 5660], [5715, 6560], [6615, 7460], [7515, 8300]].map(([d0, d1]) => ({ x0: 8, x1: 426, d0, d1 }));
  m.lots = lots;
  for (const L of lots) {
    wallLot(m, T, { x0: L.x0, x1: L.x1 + 6, d0: L.d0 + (L.d0 === 4960 ? 0 : 6), d1: L.d1 - 6 }, L.d0 === 4960 ? 's' : '', [['s', 330]]);
    fillLot(m, R, T, L, ['still', 'works', 'coolers', 'stack', 'still', 'longshed', 'bay', 'works', 'heap', 'office'], ['drum', 'crates', 'mast', 'lorry', 'tower', 'drum', 'hut'], 20, 26, off);
  }
  for (const s of m.streets) for (let x = 60; x < 440; x += 76) prop('piperack', 78, Math.PI / 2, x, s - 21);
  for (let d = 5010; d < 8400; d += 38) if (R.chance(0.34) && !m.streets.some(s => Math.abs(d - s) < 44)) prop('wagon', 2, 0, 452, d);      // tank cars at the loading racks
  // the strip east of the road, and the ground up to the Cauldron
  const east = (x, d, r) => x < m.roadX(d) + 20 + r || T.onLink(x, d, r);
  for (let d = SM.YARD0 - 60; d < SM.BOSS + 300; d += R.range(38, 70)) { const [k, vs, w, l] = PLANT[R.chance(0.55) ? R.pick(['office', 'goods', 'heap', 'hut', 'stack', 'works']) : R.pick(['crates', 'lorry', 'drum', 'mast', 'shed', 'tower', 'car'])]; T.build(k, R.int(0, vs - 1), 0, R.range(m.roadX(d) + 24 + w, 598), d, w, l, 2, east); }
  fillLot(m, R, T, { x0: 8, x1: 460, d0: 8440, d1: SM.CORE_D - 250 }, ['coke', 'heap', 'longshed', 'stack', 'conveyor', 'crane', 'coke', 'works', 'heap', 'factory', 'still'], ['crates', 'drum', 'mast', 'lorry', 'wagon', 'heap', 'tower'], 34, 40, off);

  // ---- the hydrogenation yard round the Cauldron ----
  const C = SM.CORE_D;
  patch('concrete', 14, 586, C - 240, C + 260, { c: 8, n: 4, seed: 5 });
  for (const s of [-1, 1]) for (const [k, v, x, d, w, l] of [['works', 0, 232, -196, 38, 25], ['still', s > 0 ? 1 : 2, 240, -120, 32, 30], ['coolers', 2, 158, -186, 11, 42], ['heap', 2, 250, -40, 32, 26]]) if (!m.onRoad(300 + s * x, C + d, w - 6)) T.build(PLANT[k] ? PLANT[k][0] : k, v, 0, 300 + s * x, C + d, w, l);
  for (const [k, v, x, d] of [['still', 0, 210, 190], ['still', 2, 392, 188], ['works', 2, 300, 214], ['stack', 0, 120, 176], ['stack', 1, 486, 176], ['works', 3, 40, 200], ['works', 4, 560, 206]]) prop(k, v, 0, x, C + d);
  for (const [x, d] of [[176, 34], [424, 34]]) prop('piperack', 60, Math.PI / 2, x, C + d);

  // ---- workers' streets, south of the yards and between them and the plant ----
  const homes = (x, d, r) => m.reserved(x, d, r + 6);
  for (const [a, b] of [[-60, SM.YARD0 - 60], [SM.YARD1 + 230, SM.PLANT0 - 10]]) {
    terraceStreets(m, R, T, { d0: a, d1: b, xa: () => -50, xb: () => 432, join: 'b', more: homes });
    terraceStreets(m, R, T, { d0: a, d1: b, xa: d => m.roadX(d) + 20, xb: () => W + 50, join: 'a', more: homes });
  }
  for (const l of m.links) if (l.kind === 'setts' && l.bx > 460 && l.ax < 440) m.crossings.push(l.ad);

  // ---- weeds and thorn ----
  m.grids = [];
  const blocked = (x, d, r) => m.onRoad(x, d, r + 2) || m.reserved(x, d, r) || !isFree(x, d, r) || T.onLink(x, d, r) || Math.abs(d - C) < 260;
  for (let d = -20; d < SM.GEN_END; d += 16) for (let x = -12; x < W + 14; x += 16) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6);
    if (R.chance(D > C ? 0.12 : 0.05) && Noise.at(X / 2.2 + 9, D / 2.2) > 0.5 && !blocked(X, D, 6)) m.props.push({ k: 'oak', r: R.range(3.4, 5.8), v: R.int(0, 3), m: R.pick(['sage', 'dryleaf', 'thorn', 'leafC']), x: X, d: D });
  }
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 1) || !isFree(x, d, r), road: (x, d) => m.roadX(d) });
  m.onPlace = (kind, x, d, r) => m.clearSoft(x, d, r);
  m.props.sort((a, b) => a.d - b.d);
  return m;
}

function* shadeSmokestack(c) {
  const { m, d0, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint } = P, C = SM.CORE_D;
  for (let j = 0; j < ch; j++) {
    if (j && j % 50 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), plant = smooth(4900, 4980, d) * (1 - smooth(8300, 8420, d));
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      worksGround(P, o, x, d, n, gr);
      if (plant > 0.5 && x < 440) { const k = Noise.at(x / 4.4 + 33, d / 4.4 + m.oy) + (n - 0.5) * 0.2; if (k > 0.44) P.set(o, patchColor(k > 0.6 ? 'gravel' : 'cinder', x, d, -9, n, gr)); }
      else if (Math.abs(x - 452) < 22 && d < m.rail1) { const z = (gr - 0.5) * 26 + (n - 0.5) * 18; tint(o, 92 + z, 86 + z, 74 + z, 0.7); }
    }
  }
  landPatches(c, P);
  yield;
  // the Cauldron has burnt its yard black in front
  if (d1 > C - 230 && d0 < C + 60) for (let j = 0; j < ch; j++) { const d = d1 - (j + 0.5) * U, q = C - 30 - d; if (q < -20 || q > 200) continue; for (let i = 0; i < cw; i++) { const a = Math.abs(X[i] - 300) / (q * 0.4 + 70); if (a > 1.3) continue; const n = Noise.at(X[i] / 1.5, d / 3); tint((j * cw + i) * 4, 38, 35, 30, clamp((1.2 - a) * 0.8 + (n - 0.5) * 0.7, 0, 0.7) * (1 - Math.max(0, q) / 210)); } }
  yield;
  landRoads(c, X);
  yield;
  landRails(c, P);
}

function paintSmokestack(g, c) {
  const { m, d0, d1, near } = c, C = SM.CORE_D;
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 20, d => m.streets.some(s => Math.abs(d - s) < 24));
  g.strokeStyle = 'rgba(160,156,141,0.45)'; g.lineWidth = 2; g.setLineDash([10, 12]);
  for (const s of m.streets) if (near(s, 20)) { g.beginPath(); g.moveTo(-40, -s); g.lineTo(436, -s); g.stroke(); }
  g.setLineDash([]);
  for (const l of m.leads) if (Math.min(l.ad, l.bd) < d1 + 30 && Math.max(l.ad, l.bd) > d0 - 30) {
    const s = Math.sign(l.bd - l.ad), pts = [[l.ax, l.ad - s * 34], [l.ax - 5, l.ad - s * 8]];
    for (let t = 0.05; t < 0.95; t += 0.09) pts.push([lerp(l.ax, l.bx, t), lerp(l.ad, l.bd, t)]);
    pts.push([l.bx + 6, l.bd - s * 1], [l.bx, l.bd + s * 18]); drawTrack(g, pts);
  }
  for (const t of m.sidings) if (near(t.buf, 12)) drawBuffer(g, t.x, t.buf);
  if (near(m.rail1, 12)) drawBuffer(g, 452, m.rail1);
  // hazard lines round the Cauldron's yard, and the drains into it
  if (near(C, 280)) {
    g.strokeStyle = 'rgba(199,154,46,0.75)'; g.lineWidth = 2.4; g.setLineDash([9, 6]);
    g.strokeRect(150, -C - 120, 300, 190); g.setLineDash([]);
    g.strokeStyle = 'rgba(27,29,26,0.6)'; g.lineWidth = 3; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(300 + s * 120, -C + 90); g.lineTo(300 + s * 270, -C + 90); g.moveTo(300 + s * 60, -C + 70); g.lineTo(300 + s * 60, -C + 236); } g.stroke();
  }
  return g2 => Kit.paint(g2, m.props, d0, d1, 160);
}

function placeSmokestack(m, seed) {
  const R = makeRng(seed ^ 0x77a1e0d5);
  const { add, reserve, place, finish } = groundPlacer(m);
  // --- the Ostbahn yards: trains standing on the sidings
  for (const [a, b, x0, x1] of SM_YARDS) {
    for (let x = x0 + 30; x < x1 - 10; x += 60) {
      if (R.chance(0.25)) continue;
      let d = a + R.range(40, 80);
      while (d < b - 50) {
        const kind = R.pick(['boxcar', 'tankcar', 'tankcar', 'flatcar']);
        add(kind, x, d, { tag: 'yards' }); reserve(x, d, 30);
        d += R.chance(0.2) ? 110 : 70;
      }
    }
  }
  for (const [x, d] of SM_SHEDS) { add('shed', x, d, { tag: 'yards' }); reserve(x, d, 40); }

  // --- the Leuna plant, and the guns round both
  for (const [kinds, x, d] of SM_CLUSTERS) for (const [kind, dx, dd] of kinds) { const def = GROUND_TYPES[kind]; add(kind, x + dx, d + dd, { tag: 'plant' }); reserve(x + dx, d + dd, (def.r || Math.max(...def.rect)) - 4); }
  for (const [x, d] of SM_FLAKTURMS) { add('flakturm', x, d, { tag: 'flakturm' }); reserve(x, d, 42); }
  for (const [kind, x, d, opts] of m.guns) place(kind, x, d, opts);

  // --- the Cauldron
  placeCauldron(add, reserve);
  return finish();
}

// ---------------------------------------------------------------------------
function smokestackScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, the Ostbahn yards are dead ahead. Every train for the Vossberg front stops there to take on fuel. Burn the tank cars.");
  brief(250, 'tinker', "Searchlights, Lead. If one catches you, everything on the ground starts shooting faster. Break out of the beam or shoot the lamp.");
  wave(1180, { type: 'cross', left: false, n: 6 });
  chat(1250, 'enemy', 'Ostbahn control, air raid! Lights up, all batteries stand to!');
  wave(1350, { type: 'owl', offs: [-60] });
  wave(1650, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(1950, { type: 'sabre', xs: [160, 440] });
  wave(2250, { type: 'transport', x: 300, drop: 'credits', escorts: true });
  wave(2550, { type: 'uturn', left: true, n: 6 });
  chat(2650, 'bram', "Those tank cars are full of synthetic fuel, Lead. One goes, the whole siding goes.");
  wave(2900, { type: 'owl', offs: [-70, 70] });
  wave(3200, { type: 'vulture', xs: [300] });
  chat(3450, 'enemy', 'Flak tower Ost, the intruder is over the yards! All guns, barrage fire!');
  wave(3700, { type: 'sabre', xs: [140, 300, 460] });
  wave(4000, { type: 'transport', x: 200, drop: 'ammoSpecial', escorts: true });

  // a breath between the yards and the plant
  brief(4350, 'control', "Yards are burning, Kestrel. North of them is the Leuna plant: coal in, aviation fuel out. Every drop their jets burn comes from there.");
  wave(5000, { type: 'cross', left: true, n: 6 });
  chat(5150, 'enemy', 'Leuna works to all sections: the raid is turning toward the plant! Douse the lights in the cracking halls!');
  wave(5400, { type: 'owl', offs: [60] });
  wave(5700, { type: 'lancer', xs: [160, 300, 440] });
  wave(6000, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(6250, { type: 'sabre', xs: [200, 400] });
  wave(6550, { type: 'transport', x: 420, drop: 'credits', escorts: true });
  wave(6800, { type: 'owl', offs: [-60, 60] });
  wave(7100, { type: 'vulture', xs: [170, 430] });
  chat(7300, 'tinker', "Another flak tower, Lead, right on the plant's north edge. Give it room or give it everything.");
  wave(7600, { type: 'uturn', left: false, n: 6 });
  wave(7900, { type: 'sabre', xs: [150, 450], missile: true });
  wave(8150, { type: 'hover', xs: [200, 400], drop: 'repair' });

  brief(8550, 'control', "Kestrel, the hydrogenation block is at the north end of the plant. The crews call it the Cauldron. Bring it down and Leuna goes dark for good.");
  // (right after Control's line, so it isn't left waiting in the queue)
  chat(9120, 'enemy', "Enemy still en route! I have an idea. Set the ignition nozzles to manual, quick. We'll have a surprise waiting for them.");
  S.push({ d: SM.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const SMOKESTACK_OBJECTIVES = [
  { id: 'yards', label: 'Burn the trains in the Ostbahn yards', bonus: 300, frac: 0.5 },
  { id: 'plant', label: 'Wreck the Leuna fuel plant', bonus: 350, frac: 0.5 },
  { id: 'flakturm', label: 'Silence the flak towers', bonus: 300 },
];
const SMOKESTACK_ZONES = [
  [0, 'Vossberg-Ost'], [SM.YARD0 - 250, 'Ostbahn yards'], [SM.YARD1 + 150, 'Leuna road'],
  [SM.PLANT0 - 250, 'Leuna fuel plant'], [SM.BOSS - 200, 'The Cauldron'],
];

// ---------------------------------------------------------------------------
// The Cauldron
// ---------------------------------------------------------------------------
const CAUL = {
  HP: 840, STACK: 150,
  // ignition towers: the crews walk the nozzle onto you, then it burns a lane
  JET_WARN: 1.1, JET_BURN: 1.3, JET_HW: 24, JET_DMG: 9, LEAN: 0.3, TURN: 0.9, NOZ: 20,
  // the block's furnace mouth, and the burning slag it lobs
  AP_Y: -4, BOMB_R: 32, BOMB_DMG: 14, BOMB_DUR: 1.75, BOMB_FLY: 0.95, BOMB_GAP: 0.1,
  POOL_R: 26, POOL_LIFE: 1.6, POOL_DMG: 4,
};
// [every, near you, spread wide] for each state of the block
const CAUL_VOLLEY = { deck: [7.0, 2, 2], open: [4.6, 3, 4], ph2: [3.6, 4, 5] };
Object.assign(GROUND_TYPES, {
  cauldron: { spr: null, hp: CAUL.HP, rect: [96, 44], score: 15000, credits: 2200, size: 90, update: updateCauldron, onKill: cauldronDown },
  cstack: { spr: null, hp: CAUL.STACK, r: 18, score: 1500, credits: 220, size: 34, update: updateCstack, onKill: cstackDown },
});
for (const k of ['cauldron', 'cstack']) BOSS_PARTS.add(k);

function placeCauldron(add, reserve) {
  const D = SM.CORE_D;
  const o = add('cauldron', 300, D, { tag: 'boss', deck: true, vstate: 'idle', ringT: 3, fanT: 2, bombT: 4.5, ph2: false, iris: 0, openT: 0 });
  o.stacks = [-150, 0, 150].map((ox, i) => add('cstack', 300 + ox, D + 70, { deck: true, core: o, idx: i, jet: null, jetT: 3 + i * 1.7, lean: 0 }));
  reserve(300, D, 110);
  for (const x of [60, 540]) { add('flakturm', x, D + 30, { deck: true, cguard: true, fast: 0.55 }); reserve(x, D + 30, 50); }
}

const caulMouth = o => [o.sx, o.sy + CAUL.AP_Y];
const nozzleTip = q => [q.sx - Math.sin(q.lean || 0) * CAUL.NOZ, q.sy + Math.cos(q.lean || 0) * CAUL.NOZ];
function mouthFlash(o, size = 22) {
  const [x, y] = caulMouth(o);
  FX.add({ kind: 'glow', spr: SPR.glowY, x, y, size, grow: size * 1.4, life: 0.18, alpha: 0.9, layer: 'high' });
}

function updateCauldron(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-90, 90), o.sy + rand(-30, 30), rand(16, 30), { ground: true });
    return false;
  }
  // the iris: shut while the towers guard the block, part open once they're
  // down, wide open whenever it fires
  o.openT = Math.max(0, o.openT - dt);
  const goal = o.openT > 0 ? 1 : o.deck ? 0 : o.ph2 ? 0.55 : 0.4;
  o.iris += clamp(goal - o.iris, -dt * 4, dt * 4);
  if (o.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  const live = o.stacks.filter(q => !q.dead).length;
  if (o.deck && live === 0) {
    o.deck = false; Sfx.alarm();
    G.say('tinker', "All three towers are down! The block's open, Lead. Pour it on!", 'tip');
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true;
    G.shake(10);
    G.say('enemy', 'Cauldron to Leuna control: pressure in the reactor is climbing! We cannot vent it!', 'talk');
  }
  const fighting = () => !o.dead && o.vstate === 'fight' && G.state === 'play';
  // a ring of rounds out of the furnace mouth (the iris opens for it first)
  o.ringT -= dt;
  if (o.ringT <= 0) {
    const n = o.deck ? 10 : o.ph2 ? 20 : 14, spd = o.ph2 ? 150 : 135;
    o.ringT = (o.deck ? 6 : o.ph2 ? 3.8 : 5.0) / G.diff;
    o.openT = Math.max(o.openT, 0.6);
    G.later(0.25, () => {
      if (!fighting()) return;
      const [cx, cy] = caulMouth(o), a0 = rand(0, TAU);
      for (let k = 0; k < n; k++) eShot(cx, cy, a0 + (k / n) * TAU, spd, SPR.bPink, 6, 5);
      mouthFlash(o); Sfx.eshot();
    });
  }
  if (!o.deck) {
    o.fanT -= dt;
    if (o.fanT <= 0) {
      o.fanT = (o.ph2 ? 2.2 : 2.9) / G.diff;
      const [cx, cy] = caulMouth(o);
      eFan(cx, cy, aimFrom(cx, cy), o.ph2 ? 7 : 5, o.ph2 ? 0.8 : 0.55, 195, SPR.bRed, 7);
      mouthFlash(o, 16); Sfx.eshot();
    }
  }
  // the barrage: burning slag lobbed out of the mouth onto marked rings
  o.bombT -= dt;
  if (o.bombT <= 0) {
    const [every] = CAUL_VOLLEY[o.deck ? 'deck' : o.ph2 ? 'ph2' : 'open'];
    o.bombT = every / G.diff;
    cauldronBarrage(o);
  }
  return false;
}

// Some rings on and around where you're heading, the rest spread wide so
// there's less room to run to. Each one gets a glob of burning slag.
function cauldronBarrage(o) {
  const G = Game, p = G.player;
  const [, nNear, nWide] = CAUL_VOLLEY[o.deck ? 'deck' : o.ph2 ? 'ph2' : 'open'];
  const lead = 0.7, px = p.x + p.vx * lead, py = p.y + p.vy * lead;
  const near = [[0, 0], [-72, -34], [72, -34], [0, -96]].slice(0, nNear)
    .map(([ox, oy]) => [clamp(px + ox + rand(-12, 12), 40, W - 40), clamp(py + oy + rand(-12, 12), 250, H - 50)]);
  const wide = [];
  for (let tries = 0; wide.length < nWide && tries < 80; tries++) {
    const x = rand(50, W - 50), y = rand(260, H - 60);
    if (near.concat(wide).some(s => dist2(s[0], s[1], x, y) < 95 * 95)) continue;
    wide.push([x, y]);
  }
  const spots = [];
  for (let i = 0; i < Math.max(near.length, wide.length); i++) { if (near[i]) spots.push(near[i]); if (wide[i]) spots.push(wide[i]); }
  const src = [o.sx, o.d - CAUL.AP_Y];
  spots.forEach(([x, y], i) => {
    const dur = CAUL.BOMB_DUR + i * CAUL.BOMB_GAP;
    addMark(x, Math.max(40, y - G.scroll * dur), {
      r: CAUL.BOMB_R, dur, dmg: CAUL.BOMB_DMG, src, fly: CAUL.BOMB_FLY, glob: true, arc: 170, scorch: true, onLand: cauldronSplash,
    });
    G.later(dur - CAUL.BOMB_FLY, () => {
      if (o.dead || o.vstate !== 'fight') return;
      mouthFlash(o, 26);
      if (i % 2 === 0) Sfx.cannon();
    });
  });
  o.openT = Math.max(o.openT, CAUL.BOMB_DUR - CAUL.BOMB_FLY + spots.length * CAUL.BOMB_GAP + 0.3);
  if (!G.caulSlagSaid) {
    G.caulSlagSaid = true;
    G.later(0.3, () => G.say('tinker', "The block's lobbing burning slag out of that hatch, Lead! Get clear of the rings!", 'tip'));
  }
}

// the glob bursts into a pool of fire that burns for a moment
function cauldronSplash(mk) {
  const G = Game, y = groundY(mk.d);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    FX.add({ kind: 'glow', spr: k % 2 ? SPR.glowO : SPR.glowY, x: mk.x + Math.cos(a) * 12, y: y + Math.sin(a) * 9, vx: Math.cos(a) * 70, vy: Math.sin(a) * 50, size: rand(10, 16), grow: 16, life: rand(0.3, 0.5), alpha: 0.9, ground: true, layer: 'low' });
  }
  (G.cPools || (G.cPools = [])).push({ x: mk.x, d: mk.d, r: CAUL.POOL_R, t: 0, life: CAUL.POOL_LIFE, tick: 0, fl: 0, ph: rand(0, TAU) });
  if (!G.caulHiss || G.t - G.caulHiss > 0.5) { G.caulHiss = G.t; Sfx.napalm(); }
}
const poolStrength = f => clamp(f.t / 0.12, 0, 1) * clamp((f.life - f.t) / 0.6, 0, 1);

function updateCauldronPools(G, dt) {
  const L = G.cPools, p = G.player;
  if (!L) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i], y = groundY(f.d), k = poolStrength(f);
    f.t += dt;
    f.fl -= dt;
    if (f.fl <= 0) {
      f.fl = 0.05;
      FX.add({ kind: 'glow', spr: chance(0.55) ? SPR.glowO : SPR.glowY, x: f.x + rand(-0.7, 0.7) * f.r, y: y + rand(-0.5, 0.5) * f.r, vy: rand(-30, -10), size: rand(8, 15) * k, grow: 18, life: rand(0.25, 0.45), alpha: 0.85 * k, ground: true, layer: 'low' });
    }
    f.tick -= dt;
    if (f.tick <= 0 && k > 0.4 && p.alive && dist2(p.x, p.y, f.x, y) < (f.r * 0.85 + 6) ** 2) { f.tick = 0.3; damagePlayer(p, CAUL.POOL_DMG); }
    if (f.t >= f.life) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

// Towers light in turn; once two are down the last one fires twice as often.
// Between burns the crew walks the nozzle round onto you; when it lights,
// the lane is locked where the nozzle points.
function updateCstack(o, dt) {
  const G = Game, p = G.player, c = o.core;
  o.tx = o.sx; o.ty = o.sy;
  if (!c || c.vstate !== 'fight' || !G.bossOn) return false;
  if (chance(dt * 3)) { const [tx, ty] = nozzleTip(o); smokePuff(tx + rand(-4, 4), ty + rand(-4, 4), rand(6, 9), { alpha: 0.3 }); }
  if (!p.alive || G.state !== 'play') return false;
  if (o.jet) { if (cauldronJet(o.jet, dt)) o.jet = null; return false; }
  const want = clamp(angleDiff(Math.PI, headingOf(p.x - o.sx, p.y - o.sy)), -CAUL.LEAN, CAUL.LEAN);
  o.lean += clamp(want - o.lean, -CAUL.TURN * dt, CAUL.TURN * dt);
  const live = c.stacks.filter(q => !q.dead).length;
  o.jetT -= dt * (live === 1 ? 2 : live === 2 ? 1.35 : 1);
  if (o.jetT <= 0) {
    o.jetT = rand(5.0, 6.0) / G.diff;
    const [x, y] = nozzleTip(o);
    o.jet = { x, y, t: 0, lean: o.lean, src: o };
  }
  return false;
}

// One column of fire: warning, then a burn. Returns true when it's done.
function cauldronJet(j, dt) {
  const G = Game, p = G.player;
  j.t += dt;
  const ang = Math.PI + (j.lean || 0);
  if (j.t > CAUL.JET_WARN && j.t < CAUL.JET_WARN + CAUL.JET_BURN) {
    if (!j.lit) { j.lit = true; Sfx.napalm(); G.shake(5); }
    j.tick = (j.tick || 0) - dt;
    // in the column: a tick of burn every quarter second
    const dx = p.x - j.x, dy = p.y - j.y, ax = Math.sin(ang), ay = -Math.cos(ang);
    if (j.tick <= 0 && p.alive && dx * ax + dy * ay > 0 && Math.abs(dx * ay - dy * ax) < CAUL.JET_HW + 6) {
      j.tick = 0.25;
      damagePlayer(p, CAUL.JET_DMG);
    }
    if (chance(dt * 30)) {
      const u = rand(0.05, 1), x = j.x + ax * u * 800, y = j.y + ay * u * 800;
      FX.add({ kind: 'glow', spr: chance(0.5) ? SPR.glowO : SPR.glowY, x: x + rand(-10, 10), y, size: rand(16, 26), grow: 20, life: 0.3, alpha: 0.9, layer: 'high' });
    }
  }
  return j.t >= CAUL.JET_WARN + CAUL.JET_BURN;
}

function cstackDown(o) {
  const G = Game;
  o.jet = null;   // a lane it was about to burn goes with it
  G.shake(8);
  for (let k = 0; k < 4; k++) G.later(k * 0.12, () => explosion(o.sx + rand(-14, 14), o.sy + rand(-20, 10), rand(20, 30), { ground: true }));
  const left = o.core.stacks.filter(q => !q.dead && q !== o).length;
  if (left === 2) G.say('tinker', "One tower down! Two to go, Lead!", 'tip');
  else if (left === 1) G.say('enemy', 'Cauldron: we have lost two ignition towers! Bring the last nozzle onto him!', 'talk');
}

function cauldronDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.openT = 0; G.hazards = [];
  for (const q of o.stacks) { q.jet = null; if (!q.dead) killGround(q, true); }
  for (const q of G.ground) if (q.cguard && !q.dead) killGround(q, true);
  G.eBullets.length = 0;
  // slag still in the air comes down harmlessly
  if (G.marks) G.marks = G.marks.filter(mk => !mk.glob);
  G.cPools = [];
  G.say('enemy', 'The reactor is going! Get out, get out of the block!', 'talk');
  for (let k = 0; k < 14; k++) G.later(k * 0.16, () => explosion(rand(80, 520), o.sy + rand(-40, 40), rand(26, 48), { ground: true }));
  G.later(2.2, () => {
    explosion(o.sx, o.sy, 140, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 200, grow: 260, life: 0.5, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.6; G.shake(24);
  });
  G.later(2.8, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 130, decalRubble(80, 40));
    for (const dx of [-70, 0, 70]) G.smokers.push({ x: o.x + dx, d: o.d, t: 40, rate: 0.05, size: 16, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

// the block, its furnace mouth, the towers and the fire pools
function smokestackDrawGround(ctx, G) {
  for (const f of G.cPools || []) {
    const y = groundY(f.d), k = poolStrength(f);
    if (y < -60 || y > H + 60) continue;
    ctx.globalCompositeOperation = 'lighter';
    const fl = 0.85 + 0.15 * Math.sin(G.t * 19 + f.ph), s = f.r * 2.2 * fl * k;
    ctx.globalAlpha = 0.6 * k;
    ctx.drawImage(SPR.glowO.img, f.x - s, y - s * 0.75, s * 2, s * 1.5);
    ctx.globalAlpha = 0.8 * k;
    ctx.drawImage(SPR.glowY.img, f.x - s * 0.45, y - s * 0.35, s * 0.9, s * 0.7);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const o = G.ground.find(q => q.kind === 'cauldron');
  if (!o || o.sy < -200 || o.sy > H + 200) return;
  drawSpr(ctx, SPR.cauldron, o.sx, o.sy, 0, 1, 1, 1, 'cast');
  drawSpr(ctx, o.vstate === 'wreck' ? SPR.cauldronWreck : SPR.cauldron, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, SPR.cauldron, o.sx, o.sy, 0, 1, 0.2, 1, 'white');
  if (o.vstate !== 'wreck') {
    // the furnace glowing through the iris, then the iris blades over it
    const [mx, my] = caulMouth(o), hole = o.iris * 19;
    if (hole > 1) {
      ctx.globalCompositeOperation = 'lighter';
      const f = 0.8 + 0.2 * Math.sin(G.t * (o.ph2 ? 14 : 9)), s = (hole + 4) * f;
      ctx.globalAlpha = o.ph2 ? 1 : 0.85;
      ctx.drawImage(SPR.glowO.img, mx - s, my - s, s * 2, s * 2);
      ctx.drawImage(SPR.glowY.img, mx - s * 0.55, my - s * 0.55, s * 1.1, s * 1.1);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    drawSpr(ctx, SPR.cIris[Math.round(o.iris * (SPR.cIris.length - 1))], mx, my);
  }
  for (const q of o.stacks) {
    if (q.dead) { drawSpr(ctx, SPR.ctowerWreck, q.sx, q.sy); continue; }
    drawSpr(ctx, SPR.cstack, q.sx, q.sy, 0, 1, 1, 1, 'cast');
    drawSpr(ctx, SPR.cstack, q.sx, q.sy);
    drawSpr(ctx, SPR.cnozzle, q.sx, q.sy, q.lean);
    if (q.flash > 0) drawSpr(ctx, SPR.cstack, q.sx, q.sy, 0, 1, 0.6, 1, 'white');
    // the pilot flame at the nozzle, flaring up as it's about to light
    const [tx, ty] = nozzleTip(q), warm = q.jet && q.jet.t < CAUL.JET_WARN ? 1 + q.jet.t / CAUL.JET_WARN : 1;
    ctx.globalCompositeOperation = 'lighter';
    const f = rand(0.8, 1.2) * warm;
    ctx.drawImage(SPR.glowO.img, tx - 8 * f, ty - 8 * f, 16 * f, 16 * f);
    if (warm > 1) ctx.drawImage(SPR.glowY.img, tx - 4 * f, ty - 4 * f, 8 * f, 8 * f);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function caulJets(o) { return o.stacks.filter(q => !q.dead && q.jet).map(q => q.jet); }

function smokestackDrawAir(ctx, G) {
  const o = G.ground.find(q => q.kind === 'cauldron');
  if (!o) return;
  for (const j of caulJets(o)) drawCauldronJet(ctx, j);
}

function drawCauldronJet(ctx, j) {
  const ang = Math.PI + (j.lean || 0), ax = Math.sin(ang), ay = -Math.cos(ang), len = 900, hw = CAUL.JET_HW;
  const nx = -ay, ny = ax;
  if (j.t < CAUL.JET_WARN) {
    // the lane: dashed edges, blinking faster as it's about to light
    const on = Math.floor(j.t * (j.t > CAUL.JET_WARN - 0.4 ? 16 : 8)) % 2 === 0;
    ctx.strokeStyle = on ? PC.redHi : PC.amber; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(j.x + nx * hw * s, j.y + ny * hw * s); ctx.lineTo(j.x + nx * hw * s + ax * len, j.y + ny * hw * s + ay * len); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.12; ctx.fillStyle = PC.redHi;
    ctx.beginPath(); ctx.moveTo(j.x + nx * hw, j.y + ny * hw); ctx.lineTo(j.x + nx * hw + ax * len, j.y + ny * hw + ay * len);
    ctx.lineTo(j.x - nx * hw + ax * len, j.y - ny * hw + ay * len); ctx.lineTo(j.x - nx * hw, j.y - ny * hw); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // the burn: a roaring column, brightest at the root
  const u = (j.t - CAUL.JET_WARN) / CAUL.JET_BURN, k = clamp(Math.min(u * 6, (1 - u) * 5), 0, 1);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {
    const v = i / 22, x = j.x + ax * v * len + rand(-4, 4), y = j.y + ay * v * len, w = hw * 2.6 * (1 - v * 0.3) * k * rand(0.85, 1.1);
    ctx.globalAlpha = 0.75 * k;
    ctx.drawImage(SPR.glowO.img, x - w / 2, y - w / 2, w, w);
    if (i % 2 === 0) ctx.drawImage(SPR.glowY.img, x - w / 4, y - w / 4, w / 2, w / 2);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// --- art ----------------------------------------------------------------------
function drawCauldron(g, wreck = false) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-100, -40, 210, 96);
  // the block: a long concrete hall, reactor vessels either side of the furnace
  g.beginPath(); g.rect(-98, -44, 196, 88); fillStroke(g, linGrad(g, 0, -44, 0, 44, wreck ? ['#3d3e39', '#292b27'] : ['#88867b', '#5c5d55', '#3d3e39']), '#1b1d1a', 1.4);
  g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = -90; x < 98; x += 18) g.fillRect(x, -44, 2, 88);
  for (const x of [-76, -50, 50, 76]) {
    g.beginPath(); g.ellipse(x, -4, 11, 26, 0, 0, TAU); fillStroke(g, wreck ? '#1b1d1a' : linGrad(g, x - 11, 0, x + 11, 0, ['#4f4e48', '#a09c8d', '#4f4e48']), '#1b1d1a', 1);
    g.fillStyle = wreck ? '#5a2116' : '#383a35'; g.fillRect(x - 11, 6, 22, 3);
  }
  // the furnace mouth: an armored collar round a deep pit
  const my = CAUL.AP_Y;
  g.beginPath();
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; g.lineTo(Math.cos(a) * 34, my + Math.sin(a) * 34); }
  g.closePath();
  fillStroke(g, wreck ? '#2b2c28' : linGrad(g, -30, my - 34, 30, my + 34, ['#a09c8d', '#5c5d55', '#33342f']), '#1b1d1a', 1.4);
  g.beginPath(); g.arc(0, my, 27, 0, TAU); fillStroke(g, wreck ? '#1b1d1a' : '#2a2b27', '#0e0f0d', 1);
  if (!wreck) {
    g.fillStyle = '#c9a23a';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      g.save(); g.translate(Math.cos(a) * 30.5, my + Math.sin(a) * 30.5); g.rotate(a); g.fillRect(-1.5, -3, 3, 6); g.restore();
    }
  }
  g.beginPath(); g.arc(0, my, 22, 0, TAU); g.fillStyle = wreck ? '#3a1a10' : '#0e0f0d'; g.fill();
  g.fillStyle = wreck ? '#1b1d1a' : '#2f302b'; g.fillRect(-98, 30, 196, 14);
  g.fillStyle = EN_RED; g.fillRect(-98, 26, 196, 3);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.6)'; for (let i = 0; i < 10; i++) g.fillRect(-90 + i * 19, -30 + (i % 3) * 18, 10, 8); }
}

// The furnace iris: six blades that swing back from the middle. open: 0..1
function drawCauldronIris(g, open) {
  const R = 23, rh = Math.max(0.5, open * 19), tw = 0.95, n = 6;
  const P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    const [ix0, iy0] = P(rh, a0), [ox0, oy0] = P(R, a0 + tw), [ox1, oy1] = P(R, a1 + tw), [ix1, iy1] = P(rh, a1);
    const [cx0, cy0] = P((rh + R) * 0.55, a0 + tw * 0.35), [cx1, cy1] = P((rh + R) * 0.55, a1 + tw * 0.35);
    g.beginPath();
    g.moveTo(ix0, iy0);
    g.quadraticCurveTo(cx0, cy0, ox0, oy0);
    g.arc(0, 0, R, a0 + tw, a1 + tw);
    g.quadraticCurveTo(cx1, cy1, ix1, iy1);
    g.arc(0, 0, rh, a1, a0, true);
    g.closePath();
    fillStroke(g, linGrad(g, -R, -R, R, R, i % 2 ? ['#7d7a6f', '#4a4b45'] : ['#6a685f', '#3d3e39']), '#1b1d1a', 1);
  }
}

// An ignition tower from above: a lattice on four legs, a turntable on top.
function drawCtower(g, wreck = false) {
  const s = 15;
  const beam = (x0, y0, x1, y1, w, c) => {
    g.lineCap = 'square';
    g.strokeStyle = '#1b1d1a'; g.lineWidth = w + 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  if (wreck) {
    g.fillStyle = 'rgba(20,18,16,0.7)'; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
    beam(-s, -s, s, -s + 6, 2.4, '#3d3e39'); beam(s, s, -4, -2, 2.4, '#3d3e39'); beam(-s, s, 6, 10, 2.4, '#5a2116'); beam(-s, -s, -s + 3, s, 2.4, '#3d3e39');
    for (const [x, y] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { g.beginPath(); g.rect(x - 3, y - 3, 6, 6); fillStroke(g, '#2b2c28', '#0e0f0d', 1); }
    return;
  }
  for (const [x0, y0, x1, y1] of [[-s, -s, s, -s], [s, -s, s, s], [s, s, -s, s], [-s, s, -s, -s]]) beam(x0, y0, x1, y1, 2.6, '#6e6c63');
  beam(-s, -s, s, s, 2, '#55554e'); beam(s, -s, -s, s, 2, '#55554e');
  for (const [x, y] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { g.beginPath(); g.rect(x - 3.5, y - 3.5, 7, 7); fillStroke(g, '#4a4b45', '#1b1d1a', 1); }
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, linGrad(g, -11, -11, 11, 11, ['#8a877b', '#4f4e48']), '#1b1d1a', 1.2);
  g.fillStyle = '#c9a23a';
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.fillRect(Math.cos(a) * 9 - 1, Math.sin(a) * 9 - 1, 2, 2); }
}

// the nozzle on its turntable, pointing down the sprite
function drawCnozzle(g) {
  g.beginPath(); g.moveTo(-5, 2); g.lineTo(5, 2); g.lineTo(3.6, 19); g.lineTo(-3.6, 19); g.closePath();
  fillStroke(g, linGrad(g, -5, 0, 5, 0, ['#3d3e39', '#8a877b', '#3d3e39']), '#1b1d1a', 1);
  g.beginPath(); g.rect(-5.5, 18, 11, 5); fillStroke(g, '#2f302b', '#0e0f0d', 1);
  g.fillStyle = '#c75b26'; g.fillRect(-4.5, 10, 9, 2.5);
  g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); fillStroke(g, linGrad(g, -7, -7, 7, 7, ['#9a978a', '#55554e']), '#1b1d1a', 1);
  g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fillStyle = '#2f302b'; g.fill();
}

function buildSmokestackSprites() {
  SPR.cauldron = new PSprite(212, 100, g => drawCauldron(g));
  SPR.cauldronWreck = new PSprite(212, 100, g => drawCauldron(g, true));
  SPR.cIris = [0, 1, 2, 3, 4, 5, 6].map(k => new PSprite(56, 56, g => drawCauldronIris(g, k / 6)));
  SPR.cstack = new PSprite(44, 44, g => drawCtower(g));
  SPR.ctowerWreck = new PSprite(44, 44, g => drawCtower(g, true));
  SPR.cnozzle = new PSprite(30, 52, drawCnozzle, { steps: 128 });
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function smokestackInit(G) { G.cauldron = null; G.cPools = []; G.caulSlagSaid = false; wingInit(G); }

function smokestackUpdate(G, dt) {
  updateCauldronPools(G, dt);
  // the block's lights in the dark: the furnace, the pilot flames, the pools
  G.lights.length = 0;
  const o = G.cauldron || G.ground.find(q => q.kind === 'cauldron');
  if (o && !o.dead && o.vstate !== 'wreck' && o.sy > -150 && o.sy < H + 150) {
    const [mx, my] = caulMouth(o);
    G.lights.push({ x: mx, y: my, r: 26 + 50 * o.iris, a: 0.3 + 0.6 * o.iris });
    for (const q of o.stacks) if (!q.dead) { const [tx, ty] = nozzleTip(q); G.lights.push({ x: tx, y: ty, r: q.jet && !q.jet.lit ? 50 : 30, a: 0.75 }); }
  }
  for (const f of G.cPools) G.lights.push({ x: f.x, d: f.d, r: f.r * 2.6, a: 0.85 * poolStrength(f) });
  // the lanes and pools, as marked danger for the test pilot
  if (!G.cauldron) return;
  G.hazards = [];
  for (const j of caulJets(G.cauldron)) G.hazards.push({ lane: true, x: j.x, y: j.y, ang: Math.PI + (j.lean || 0), hw: CAUL.JET_HW + 6 });
  for (const f of G.cPools) G.hazards.push({ x: f.x, y: groundY(f.d), r: f.r });
}

function smokestackStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'cauldron' && !q.dead);
  if (!o) return;
  G.cauldron = o;
  G.showBanner('WARNING', 'The Cauldron', 3, PC.redHi);
  o.vstate = 'fight';
  G.engageWhen(() => bossInView([o, ...o.stacks]));
  for (const q of o.stacks) q.deck = false;
  for (const q of G.ground) if (q.cguard) q.deck = false;
  G.later(2.2, () => G.say('tinker', "They've turned those ignition towers on us, Lead! The nozzles burn a lane where they point. Watch for the markings and stay out!", 'brief'));
  loopWaves(G, [
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'owl', offs: [-60, 60] }, { type: 'transport', x: 300, drop: 'ammoMain' },
    { type: 'sabre', xs: [180, 420] }, { type: 'uturn', left: true, n: 6 }, { type: 'transport', x: 200, drop: 'ammoSpecial' },
  ], 10, () => !o.dead && o.vstate === 'fight', 8);
}

function smokestackBar(G) {
  const o = G.cauldron;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const parts = [o, ...o.stacks];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  return ['THE CAULDRON', hp / max, o.deck ? 'TOWERS BURNING: ARMORED' : o.ph2 ? 'OVERPRESSURE' : 'BLOCK OPEN'];
}

function smokestackJumped(G, d) { }
