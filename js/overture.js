'use strict';
// ---------------------------------------------------------------------------
// Operation Overture (Act V, mission 29, long haul): the great offensive. At
// dawn every gun the Republic has opens up along the Nordmark front, and
// Kestrel flies as a full flight for the first time: you, Tinker, and
// Juno (Kestrel Three) and Pip (Kestrel Four), in their own Shrikes at last.
//
// The start line under the barrage, with the first bombers going over high
// above. The Nordheim line: wire, trenches, bunkers, anti-tank guns, lances.
// Then Hammer flight, three heavy bombers whose escort was jumped over the
// line: close up on them, and keep the fighters' strafing runs and marked
// missiles off them until the river. They carpet the river line in front of
// you (each one bombs its own lane, so the more that get there, the less is
// left for you), and Three and Four take them home. On over the river into
// Nordheim, the Directorate's northern command: flak towers, lances, rocket
// artillery. Then Falkenhorst, Falcon Wing's home field, Sabres scrambling.
// Boss: Falcon Wing, Gyrfalcon's own squadron, home without him. Four aces in
// the same jet as his, led by Saker. They come in from behind you and fight
// as a formation: strafing dives down marked lanes, a wheel round you, pincer
// passes from both sides, and a pair up from behind while the rest dive. Each
// one lost makes the rest angrier. Saker ejects.
// ---------------------------------------------------------------------------

const OV = {
  LINE0: 1900, LINE1: 6100,      // the Nordheim line
  HAMMER: 6600, DROP: 10450,     // Hammer flight with you, then its drop
  RIVER: 11500,                  // the Nord, at Nordheim
  CITY0: 12500, CITY1: 17700,    // Nordheim
  FIELD0: 18500, RW0: 19200, RW1: 21900,   // Falkenhorst and its runway
  BOSS: 22300, GEN_END: 24600,
};
// trench lines: ours on the start line, then the three belts of theirs
const OV_DUG = 0.4;   // the river line: damage they take from you
const OV_TRENCHES = [[260, 'us'], [620, 'us'], [OV.LINE0 + 120, 'them'], [OV.LINE0 + 1450, 'them'], [OV.LINE0 + 2850, 'them'], [OV.RIVER - 347, 'belt']];
// Nordheim: its main streets, what stands in the squares, and its guns
const OV_MAINS = [12520, 13160, 13800, 14440, 14840, 15180, 15840, 16480, 17100, 17660];
const OV_PLACES = [
  [1, 12520, 12947, 'cathedral', 0], [-1, 12947, 13373, 'tower'], [-1, 13587, 14013, 'townhall'], [1, 14013, 14440, 'park', 1], [0, 14840, 15180, 'plaza'], [1, 15180, 15400, 'tower'],
  [-1, 15400, 15840, 'market'], [-1, 15840, 16267, 'park'], [1, 16480, 16893, 'museum'], [-1, 16893, 17100, 'tower'],
];
const OV_TOWERS = [[135, 13200], [460, 15300], [140, 17000]];
const OV_CITY = [
  ['lance', 460, 13700], ['lance', 140, 14500], ['lance', 470, 16100], ['ftower', 460, 14240], ['ftower', 130, 16180],
  ['aa', 250, 12700], ['flak', 380, 13000], ['sam', 460, 13350], ['aa', 230, 13900], ['ripsaw', 470, 14320], ['flak', 360, 14700],
  ['aa', 120, 15240], ['sam', 380, 15600], ['hailstorm', 120, 16050], ['flak', 240, 16500], ['aa', 380, 16800], ['ripsaw', 480, 17000],
  ['flak', 360, 17400], ['sam', 120, 17500],
];
// how badly the ground's been fought over at d: the Nordheim line, and the belt on the Nord
const ovWar = d => Math.max(smooth(640, 1000, d) * (1 - smooth(OV.LINE1 - 250, OV.LINE1 + 260, d)), 0.42 * smooth(OV.RIVER - 760, OV.RIVER - 600, d) * (1 - smooth(OV.RIVER - 90, OV.RIVER + 40, d)));

function generateOverture(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x0e29b4e1, stops: NORTH_STOPS, end: OV.GEN_END, shade: shadeOverture, paint: paintOverture,
    road: { x: 300, amp: 22, to: OV.RW0 - 210 },
    // a thaw: mud and dead grass showing through, deeper snow behind their line
    cover: d => 0.6 - 0.16 * ovWar(d) - 0.1 * smooth(OV.CITY0 - 60, OV.CITY0 + 60, d) * (1 - smooth(OV.CITY1, OV.CITY1 + 120, d)) + 0.06 * smooth(OV.RW1, OV.BOSS, d),
    wood: d => (d > OV.CITY0 && d < OV.CITY1) ? 0 : 0.34 - 0.3 * ovWar(d) + 0.1 * smooth(OV.LINE1, OV.LINE1 + 400, d) - 0.2 * smooth(OV.RIVER - 900, OV.RIVER - 700, d) + 0.2 * smooth(OV.CITY1, OV.CITY1 + 200, d) - 0.16 * smooth(OV.RW0 - 300, OV.RW0, d),
  }), { prop, patch, link } = T, road = m.roadX, RV = OV.RIVER; m.winter = true;
  const crater = (x, d, r, wet = 0.25) => { if (!m.onRoad(x, d, r) && !inTrench(x, d, r) && T.isFree(x, d, r) && !T.onLink(x, d, r) && !m.wetNear(x, d, r) && m.craters.every(k => Math.abs(k.d - d) > 40 || dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.62)) m.craters.push({ x, d, r, wet: R.chance(wet) }); };

  // ---- the trench lines: ours on the start line, three belts of theirs, one along the river ----
  const lines = OV_TRENCHES.map(([d, side], i) => { const z = R() * 9, am = side === 'belt' ? 4 : 13, pts = []; for (let x = -12; x <= W + 14; x += side === 'belt' ? 28 : 38) pts.push([x, d + am * (Math.abs((((x + 40) / 74 + z) % 2 + 2) % 2 - 1) * 2 - 1) + (side === 'belt' ? 2 : 6) * Math.sin(x * 0.012 + z)]); return { d, side, pts, w: side === 'belt' ? 3 : 3.8 }; });
  const comms = []; for (const L of lines) if (L.side === 'them') for (const s of [-1, 1]) { const x0 = [118, 140, 120][lines.indexOf(L) - 2], x = s < 0 ? x0 : W - x0, pts = []; for (let k = 0; k < 6; k++) pts.push([x + (k % 2 ? 9 : -9) * (k ? 1 : 0), L.d + 6 + k * 40]); comms.push({ d: L.d + 110, pts, w: 2.6, long: 120 }); }
  const inTrench = (x, d, r) => lines.concat(comms).some(t => Math.abs(d - t.d) < (t.long || 30) + 24 + r && distToPolyline(x, d, t.pts) < 10 + r);
  m.reserve = inTrench;
  m.trenches = trenchGaps(lines.concat(comms), (x, d) => m.onRoad(x, d, 8));
  m.wires = lines.filter(L => L.side !== 'belt').map(L => L.pts.map(([x, d]) => [x, d + (L.side === 'us' ? 42 : -44)]));
  { const dug = (x, d) => { if (!inTrench(x, d, 13) && !m.onRoad(x, d, 14) && T.isFree(x, d, 14)) { prop('dugout', R.int(0, 5), 0, x, d, 14); patch('earth', x - 18, x + 18, d - 18, d + 18, { c: 12, n: 12 }); } };
    for (const L of lines) for (let i = 0; i < 5; i++) dug(R.range(30, W - 30), L.d + (L.side === 'us' ? -1 : 1) * R.range(90, 130)); }
  // our guns behind the start line, and what the barrage has used up
  for (const x of [80, 210, 405, 530]) { prop('camonet', 70, R.range(-0.1, 0.1), x, R.range(20, 60), 34); patch('earth', x - 40, x + 40, -20, 104, { c: 24, n: 18 }); }
  for (let i = 0; i < 26; i++) { const x = R.range(20, W - 20), d = R.range(-60, 560), k = R.pick(['crates', 'crates', 'lorry', 'tent', 'crates', 'drum']), [kk, vs] = k === 'drum' ? ['cabledrum', 1] : k === 'tent' ? ['tent', 2] : [k, 6]; if (m.open(x, d, 14)) prop(kk, R.int(0, vs - 1), R.pick([0, Math.PI / 2]) + R.range(-0.2, 0.2), x, d, 13); }
  for (let i = 0; i < 26; i++) { const x = R.range(26, W - 26), d = R.range(900, OV.LINE1 - 200); if (m.open(x, d, 17) && !inTrench(x, d, 16)) prop('wreck', R.int(0, 5), R() * TAU, x, d, 17); }
  for (let i = 0; i < 250; i++) crater(R.range(-10, W + 10), R.range(720, OV.LINE1 + 160), R.range(5, 18));
  for (let i = 0; i < 40; i++) crater(R.range(-10, W + 10), R.range(RV - 700, RV + 340), R.range(5, 11));
  // farms and hamlets the front has gone over
  for (const [d0, n] of [[1080, 4], [2700, 5], [4060, 5], [5560, 4]]) for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, x = clamp(road(d0) + s * R.range(44, 130), 26, W - 26), d = d0 + i * 40 + R.range(-10, 10); if (!m.open(x, d, 20) || inTrench(x, d, 20)) continue; const k = R(); prop(k < 0.6 ? 'ruin' : k < 0.8 ? 'churchruin' : 'rubble', k < 0.6 ? R.int(0, 9) : 0, R.pick([0, Math.PI / 2, Math.PI]), x, d, k > 0.6 && k < 0.8 ? 38 : 20); patch(R.pick(['ash', 'burnt', 'earth']), x - 24, x + 24, d - 24, d + 24, { c: 14, n: 16 }); }
  for (let i = 0; i < 230; i++) { const x = R.range(0, W), d = R.range(660, OV.LINE1 + 100); if (Noise.at(x / 6 + 5, d / 6) > 0.5 && m.open(x, d, 5) && !inTrench(x, d, 6) && !m.craters.some(k => dist2(k.x, k.d, x, d) < (k.r + 5) ** 2)) prop('stump', R.int(0, 11), 0, x, d); }

  // ---- behind their line: winter fields, their dumps and camps along the road ----
  const n0 = m.props.length;
  const camp = (x0, x1, d0, d1, mat, big, small, nb, ns) => northCamp(m, R, T, { x0, x1, d0, d1, mat }, big, small, nb, ns, x1 < W / 2 ? 'e' : 'w');
  camp(386, 548, 6700, 7010, 'gravel', ['longshed', 'goods', 'bunkhut'], ['crates', 'crates', 'lorry', 'drum', 'lorry'], 4, 10);
  camp(52, 214, 7230, 7540, 'concrete', ['bunkhut', 'bunkhut', 'hut', 'office'], ['lorry', 'crates', 'car', 'lorry'], 6, 7);
  camp(388, 548, 7700, 8040, 'concrete', ['bunkhut', 'bunkhut', 'hut', 'office', 'radiomast'], ['lorry', 'crates', 'bowser', 'car'], 7, 7);
  camp(50, 210, 8130, 8480, 'gravel', ['magazine', 'igloo', 'magazine', 'hut'], ['crates', 'crates', 'lorry', 'crates'], 5, 9);
  camp(390, 546, 8640, 8940, 'gravel', ['longshed', 'hut', 'goods'], ['crates', 'drum', 'lorry', 'crates'], 4, 9);
  northVillage(m, R, T, { v0: 9560, v1: 10240, kinds: ['cabin', 'cabin', 'terrace', 'chalet'], vs: [0, 11], church: { s: 1, v: 9900 }, back: 0.8 });
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: road, s, d0: OV.LINE1 + 240, d1: RV - 720, u0: 19, n: 3, gaps: [[9540, 10260]], type: (v, k, prev, t) => winterCrop(R, t) }));
  const inBelt = (x, d, r) => d > RV - 700 - r && d < RV - 40 + r;

  // ---- the Nord, still running, ice along its banks; the bridge into town ----
  m.brooks.push({ at: x => RV + 9 * Math.sin(x * 0.011 + m.p1) + 4 * Math.sin(x * 0.03), hw: 56, open: 0.22 });
  { const bd = m.brooks[0].at(road(RV)); prop('grandbridge', 134, 0, road(bd), bd, 40); m.roadGap = (x, d) => Math.abs(d - bd) < 60 && Math.abs(x - road(d)) < 15; }
  prop('barge', 2, Math.PI / 2, 62, RV - 30); prop('barge', 4, Math.PI / 2, 548, RV + 30);
  northVillage(m, R, T, { v0: RV + 110, v1: 12470, kinds: ['cabin', 'terrace', 'cabin', 'villa'], vs: [0, 5], back: 0.9 });

  // ---- Nordheim ----
  for (const s of [-1, 1]) for (const [d0, d1] of [[OV.CITY0 - 60, OV.CITY1 + 10]]) m.keep(300 + s * 900, (d0 + d1) / 2, 1);
  cityQuarter(m, R, T, {
    streets: OV_MAINS, places: OV_PLACES, snow: true, leaf: ['bare', 'bare', 'bare', 'pineSnow'], hit: d => 0.1 + 0.12 * (1 - smooth(12600, 13600, d)),
    solid: OV_TOWERS.map(([x, d]) => [x, d, 56]), guns: OV_CITY,
    fill: (B, R2) => (B.d0 > 17080 ? (B.s > 0 ? 'works' : 'slabs') : B.d0 < 12740 ? 'terraces' : (B.x0 < 60 || B.x1 > 540) && R2.chance(0.34) ? R2.pick(['slabs', 'slabs', 'terraces', 'works']) : 'court'),
  });
  cityAvenue(m, R, T, OV.CITY0 + 20, OV.CITY1 - 30, { leaf: ['bare'], stump: 0.05, skip: d => d > 14840 && d < 15180 });
  cityWrecks(m, R, T, 40, [['car', 1], ['lorry', 2], ['tram', 2], ['car', 4], ['hedgehog', 0]]);
  northVillage(m, R, T, { v0: 17720, v1: 18560, kinds: ['cabin', 'cabin', 'villa'], vs: [0, 5], back: 0.6 });
  const nf = m.props.length;
  m.grids.push(...[-1, 1].map(s => parcelGrid(R, { x: road, s, d0: 17690, d1: OV.RW0 - 240, u0: 19, n: 3, gaps: [[17700, 18580]], type: (v, k, prev, t) => winterCrop(R, t) })));

  // ---- Falkenhorst: hangars and the apron west of the runway, shelters east of it ----
  const A = m.air = {
    x0: 16, x1: 586, d0: OV.RW0 - 214, d1: OV.RW1 + 150, runway: { x: 300, w: 62, d0: OV.RW0, d1: OV.RW1 }, taxi: { x: 240, w: 20, d0: OV.RW0 + 60, d1: OV.RW1 - 60 },
    links: [OV.RW0 + 90, OV.RW0 + 830, OV.RW0 + 1680, OV.RW1 - 90], apron: { x0: 84, x1: 214, d0: OV.RW0 + 170, d1: OV.RW1 - 260 }, stop: 178, stands: [300, 1150, 2000].flatMap(q => [70, 125].map(e => OV.RW0 + q + e)),
  };
  airfieldSurfaces(A, T);
  for (const q of [300, 1150, 2000]) m.keep(120, OV.RW0 + q, 44);
  for (const q of [650, 1500, 2350]) { const d = OV.RW0 + q; patch('concrete', 414, 490, d - 42, d + 40, { c: 5, n: 2, seed: q % 7 }); link('taxi', 18, 331, d - 6, 430, d - 6); m.keep(450, d, 44); }
  patch('concrete', 488, 552, OV.RW0 + 1016, OV.RW0 + 1086, { c: 5, n: 2, seed: 2 }); m.keep(520, OV.RW0 + 1050, 34);
  link('road', 14, 520, OV.RW0 + 30, 520, OV.RW0 + 1040); link('road', 14, 331, OV.RW0 + 40, 520, OV.RW0 + 40);
  link('road', 16, road(OV.RW0 - 214), OV.RW0 - 212, 130, OV.RW0 - 60); link('road', 16, 130, OV.RW0 - 60, 130, OV.RW0 + 180);
  const onField = (x, d, r) => d > OV.RW0 - 30 - r && d < OV.RW1 + 30 + r && ((x > 224 - r && x < 336 + r) || (x > 78 - r && x < 220 + r && d > A.apron.d0 - 6 - r && d < A.apron.d1 + 6 + r));
  const was0 = m.reserve; m.reserve = (x, d, r) => was0(x, d, r) || onField(x, d, r) || (Math.abs(d - RV) < 90 && Math.abs(x - road(d)) < 34 + r);
  for (const [k, v, x, d, r, a] of [['bunkhut', 0, 548, 330, 30, 0], ['bunkhut', 1, 578, 420, 30, 0], ['bunkhut', 2, 548, 470, 30, 0], ['office', 1, 478, 300, 26, 0], ['hut', 1, 460, 190, 22, 0], ['bunkhut', 3, 560, 860, 30, 0], ['office', 0, 470, 1140, 26, 0], ['bowser', 0, 404, 1240, 14, 0.2], ['watertower', 0, 40, 260, 16, 0], ['hut', 2, 46, 950, 22, 0], ['longshed', 7, 44, 1330, 40, 0], ['bunkhut', 1, 46, 1900, 30, 0], ['hut', 3, 560, 1680, 22, 0], ['radiomast', 0, 520, 1620, 16, 0], ['lorry', 2, 500, 960, 10, 0], ['lorry', 4, 504, 1000, 10, 0], ['bowser', 1, 196, 640, 14, 0], ['crates', 4, 170, 700, 12, 0], ['bowser', 0, 200, 1520, 14, 0.1], ['crates', 2, 104, 960, 12, 0], ['hut', 0, 548, 2200, 22, 0]]) if (T.isFree(x, OV.RW0 + d, r)) prop(k, v, a, x, OV.RW0 + d, r);
  for (let i = 0; i < 14; i++) crater(R.range(340, 560), R.range(OV.RW0 + 100, OV.RW1), R.range(5, 10));

  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2) || inBelt(x, d, r)); winterProps(m, R, n0);
  northPoles(m, T, OV.LINE1 + 200, RV - 760, 1);
  northCrags(m, R, T, OV.LINE1 + 300, RV - 900, [260, 480], [18, 34], 110); northCrags(m, R, T, OV.BOSS - 120, OV.GEN_END, [190, 330], [20, 38], 90);
  northWoods(m, R, T, -20, OV.GEN_END, { white: 0.5, mix: 0.3, rocks: [40, 110] });
  const keepOut = m.reserve; m.reserve = (x, d, r) => keepOut(x, d, r) || d > OV.BOSS - 150;      // the arena past the end of the runway stays clear
  return northDone(m, T, { road: (x, d) => (d < OV.LINE1 || (d > RV - 700 && d < OV.FIELD0) || d > OV.RW0 - 220 ? 1e4 : road(d)) });
}
function* shadeOverture(c) {
  const { m } = c;
  yield* northShade(c, {
    ground(P, o, x, d, n, gr, z) {
      if (cityGround(P, m, o, x, d, n, gr)) return;
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, k = ovWar(d); P.set(o, w > 0.52 ? [122 + z, 113 + z, 88 + z] : [101 + z, 98 + z, 68 + z]);
      if (k < 0.02) return;
      // churned to mud where it was worst; between, dead grass, and ground burnt black
      const v = Noise.at(x / 9 + m.ox, d / 9 + 77) + (n - 0.5) * 0.12, h = k * clamp(0.36 + (v - 0.36) * 2.6, 0.12, 1); battleGround(P, m, o, x, d, n, gr, h, h);
      if (v < 0.4) P.tint(o, 92 + z, 86 + z, 70 + z, k * 0.5 * smooth(0.4, 0.3, v)); const b = Noise.at(x / 4 + 200, d / 4 + 31); if (b > 0.7) P.tint(o, 58 + z * 0.6, 54 + z * 0.6, 48 + z * 0.6, k * Math.min(0.7, (b - 0.7) * 9));
    },
    bare(x, d) { const a = m.air; return a && d > a.runway.d0 - 10 && d < a.runway.d1 + 10 && x > 224 && x < 336 ? 0.4 : 0.1 * ovWar(d); },
    after(c2, P) { landTrenches(c2, P); },
  });
}
function paintOverture(g, c) {
  const { m, d0, d1 } = c, txt = paintAirfield(g, c, m.roadX(OV.RW0 - 214));
  tramLines(g, c, OV.CITY0, OV.CITY1);
  roadDashes(g, c, m.roadX, OV.LINE1 + 100, OV.CITY0 - 20, d => m.roadGap(m.roadX(d), d)); roadDashes(g, c, m.roadX, OV.CITY1 + 30, m.road1 - 6);
  for (const w of m.wires) drawWire(g, c, w, (x, d) => m.onRoad(x, d, 8));
  drawFences(g, c);
  return (g2, cd1, s) => { letterRunway(g2, c, txt, cd1, s); return Kit.paint(g2, m.props, d0, d1, 170); };
}

// ---------------------------------------------------------------------------
function placeOverture(m, seed) {
  const R = makeRng(seed ^ 0x0ebe2929);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  // Act V: their guns are dug in deeper than they used to be
  const HARD = { aa: 18, bunker: 30, flak: 45, sam: 20, atgun: 44 };
  const put = (kind, x, d, opts = {}) => digIn(kind, x, d + R.range(-14, 14), Object.assign(HARD[kind] ? { hp: HARD[kind] } : {}, opts));
  const guns = L => L.forEach(([kind, x, d, opts]) => put(kind, x, d, opts));
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6 }));
  const herd = (cx, cd, kinds, tag) => kinds.forEach((k, i) =>
    place(k, clamp(cx + (i % 3 - 1) * 60 + R.range(-10, 10), 40, W - 40), cd + Math.floor(i / 3) * 62, { rot: Math.PI, tag }));

  // --- the start line: a few positions the barrage hasn't reached
  guns([['bunker', 120, 1350], ['aa', 470, 1450], ['bunker', 400, 1700, { tag: 'line' }]]);

  // --- the Nordheim line: three belts, each a row of bunkers and guns behind the wire
  const belt = (d, xs, extra) => {
    xs.forEach((x, i) => put(i % 2 ? 'atgun' : 'bunker', x, d + 40, { tag: 'line' }));
    guns(extra);
  };
  belt(OV.LINE0 + 120, [60, 170, 430, 540], [['aa', 240, OV.LINE0 + 300], ['aa', 360, OV.LINE0 + 330], ['flak', 90, OV.LINE0 + 520]]);
  put('lance', 470, OV.LINE0 + 620, { tag: 'line' });
  herd(180, OV.LINE0 + 880, ['wtank', 'tank', 'tank'], 'line');
  guns([['sam', 470, OV.LINE0 + 1050], ['ripsaw', 110, OV.LINE0 + 1200, { tag: 'line' }]]);
  belt(OV.LINE0 + 1450, [80, 200, 400, 520], [['flak', 470, OV.LINE0 + 1650], ['aa', 130, OV.LINE0 + 1700]]);
  put('lance', 120, OV.LINE0 + 1900, { tag: 'line' });
  herd(420, OV.LINE0 + 2150, ['aegis', 'htank', 'tank', 'htank'], 'line');
  guns([['flak', 90, OV.LINE0 + 2400], ['sam', 500, OV.LINE0 + 2500], ['hailstorm', 140, OV.LINE0 + 2650, { tag: 'line' }]]);
  belt(OV.LINE0 + 2850, [60, 180, 420, 540], [['aa', 250, OV.LINE0 + 3050], ['aa', 350, OV.LINE0 + 3060], ['flak', 500, OV.LINE0 + 3250]]);
  put('lance', 460, OV.LINE0 + 3400, { tag: 'line' });
  herd(160, OV.LINE0 + 3600, ['wtank', 'wtank', 'htank'], 'line');
  guns([['ripsaw', 470, OV.LINE0 + 3800, { tag: 'line' }], ['flak', 120, OV.LINE0 + 3950], ['sam', 400, OV.LINE0 + 4100]]);
  column(OV.LINE0 + 2600, ['tank', 'truck', 'htank', 'truck']);
  // super-heavies: a pair between the first belts, then their counterattack
  // behind the third, Mammoths abreast rolling down at you
  placeMammoth(place, 230, OV.LINE0 + 1250); placeMammoth(place, 380, OV.LINE0 + 1290, true);
  armorLine(place, R, OV.LINE1 - 700, 5, { warded: [1, 3], advance: true });

  // --- behind the line, under Hammer: their reserves on the road north
  guns([['flak', 100, 6900], ['aa', 500, 7300], ['sam', 90, 7800], ['flak', 480, 8300], ['aa', 120, 8800], ['hailstorm', 470, 9200], ['flak', 110, 9700], ['aa', 480, 10100]]);
  column(7000, ['htank', 'truck', 'tank', 'truck', 'htank']);
  column(8600, ['wtank', 'truck', 'aegis', 'tank']);
  herd(440, 9400, ['tank', 'htank', 'tank']);
  placeMammoth(place, 170, 9000); placeMammoth(place, 310, 9060, true);

  // --- the river line (Hammer's target): a deep belt of guns and dumps on the near bank, all dug in
  // (`dug`: your rounds and rockets do 40% of their damage). Hammer's carpet takes them whole.
  const RIVER_BELT = [
    [-610, ['fuel', 'bunker', 'gastank', 'aa', 'fuel']],
    [-535, ['truck', 'flak', 'fuel', 'atgun', 'gastank']],
    [-460, ['aa', 'gastank', 'bunker', 'fuel', 'flak']],
    [-385, ['fuel', 'atgun', 'truck', 'gastank', 'bunker']],
    [-310, ['flak', 'fuel', 'aa', 'fuel', 'truck']],
    [-235, ['gastank', 'bunker', 'fuel', 'flak', 'gastank']],
    [-160, ['aa', 'fuel', 'atgun', 'truck', 'bunker']],
    [-85, ['fuel', 'gastank', 'flak', 'fuel', 'aa']],
  ];
  RIVER_BELT.forEach(([off, kinds], r) => kinds.forEach((k, j) => {
    const x = clamp(70 + j * 115 + (r % 2 ? 26 : -26) + R.range(-10, 10), 40, W - 40);
    put(k, x, OV.RIVER + off, { dug: OV_DUG, rot: Math.PI });
  }));
  for (const x of [170, 430]) add('boat', x, OV.RIVER + R.range(-20, 20));
  guns([['flak', 110, OV.RIVER + 220], ['sam', 470, OV.RIVER + 260], ['aa', 230, OV.RIVER + 330], ['ftower', 520, OV.RIVER + 420, { tag: 'city' }]]);

  // --- Nordheim
  const tower = (x, d) => { const o = add('flakturm', x, d, { tag: 'city', fast: 0.7 }); reserve(x, d, 52); return o; };
  for (const [x, d] of OV_TOWERS) tower(x, d);
  for (const [k, x, d] of m.guns) { add(k, x, d, Object.assign(HARD[k] ? { hp: HARD[k] } : {}, ['lance', 'ftower'].includes(k) ? { tag: 'city' } : {})); reserve(x, d, 18); }
  column(12900, ['wtank', 'tank', 'aegis', 'htank', 'truck']);
  column(14600, ['htank', 'truck', 'wtank', 'tank']);
  column(16300, ['wtank', 'aegis', 'htank', 'truck', 'tank']);
  // the city's armoured reserve, drawn up across the avenues
  armorLine(place, R, 15000, 4, { warded: [0, 3] });

  // --- Falkenhorst: Sabres on the runway, hangars and jets to the west, shelters to the east
  for (let i = 0, d = OV.RW0 + 450; d < OV.RW1 - 250; d += 270, i++)
    add('scramble', 300 + (i % 2 ? 14 : -14), d, { tag: 'field', go: R.range(120, 230) });
  for (const d of [OV.RW0 + 300, OV.RW0 + 1150, OV.RW0 + 2000]) {
    add('hangar', 120, d, { tag: 'field' }); reserve(120, d, 40);
    add('jet', 196, d + 70, { tag: 'field', rot: Math.PI * 0.5 }); add('jet', 196, d + 125, { tag: 'field', rot: Math.PI * 0.5 });
  }
  for (const d of [OV.RW0 + 650, OV.RW0 + 1500, OV.RW0 + 2350]) { add('shelter', 450, d, { tag: 'field' }); reserve(450, d, 34); }
  add('tower', 520, OV.RW0 + 1050, { tag: 'field' }); reserve(520, OV.RW0 + 1050, 22);
  guns([['aa', 60, OV.FIELD0 + 200], ['flak', 540, OV.FIELD0 + 350], ['sam', 60, OV.RW0 + 700], ['flak', 560, OV.RW0 + 1300],
    ['aa', 60, OV.RW0 + 1600], ['sam', 560, OV.RW0 + 2000], ['flak', 60, OV.RW0 + 2400]]);
  put('lance', 560, OV.RW0 + 2600);
  return finish();
}

// ---------------------------------------------------------------------------
function overtureScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'control', "All stations, this is Harrow. Overture. I say again: Overture.");
  brief(40, 'varga', "That's every gun in the Republic opening up behind you, Kestrel. Six years we've waited for this morning. Lead them in.");
  brief(50, 'juno', "Kestrel Three, in position. Four's on my wing.");
  brief(60, 'pip', "Four! Lead, I can see the shells landing from up here. That's... that is a lot of shells.");
  brief(70, 'tinker', "Stay on Juno's wing, Pip, and don't chase anything shiny.");
  // --- the Nordheim line (the talk above runs about 28 seconds)
  chat(2000, 'enemy', 'Nordheim line, all sectors! Barrage on the whole front! Stand to! Stand to!');
  wave(2050, { type: 'column', x: 180, n: 5 });
  wave(2200, { type: 'column', x: 420, n: 5 });
  wave(2400, { type: 'sabre', xs: [200, 400] });
  wave(2600, { type: 'hover', xs: [170, 430] });
  wave(2800, { type: 'cross', left: true, n: 6 });
  wave(3050, { type: 'kite', xs: [180, 420] });
  chat(3300, 'pip', "Got one! Lead, I got one!");
  chat(3420, 'juno', "Lovely. Now get back on my wing.");
  wave(3400, { type: 'uturn', left: false, n: 6 });
  wave(3700, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(4000, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(4150, { type: 'lancer', xs: [160, 300, 440] });
  wave(4300, { type: 'swarm', n: 8, x: 420 });
  wave(4575, { type: 'gunbox', n: 2, x: 300 });   // (once the line below is well on screen)
  chat(4800, 'enemy', 'Second belt is falling back! The jets are on top of us! Where is our air cover?');
  wave(4950, { type: 'cross', left: false, n: 6 });
  wave(5250, { type: 'vulture', xs: [300] });
  wave(5450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  // --- a lull: Hammer flight comes up behind you (about 23 seconds of talk)
  brief(6000, 'control', "Kestrel, Harrow. Hammer flight is coming up behind you: the heavies for the river line. Their escort was jumped over the line. You're all they've got.");
  brief(6010, 'hammer', "Kestrel, Hammer Lead. Glad of the company. We're slow, we're big and we're not stopping, so keep their fighters off us till the river.");
  brief(6015, 'hammer', "That river line's dug in too deep for your guns. Get us there and we'll dig it out for you.");
  brief(6020, 'varga', "Close up on the bombers, Kestrel. Nothing touches them before the drop.");
  fn(OV.HAMMER, G => ovHammerIn(G));
  wave(7650, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  chat(7800, 'hammer', "Fighters, ten o'clock low! Somebody get them off us!");
  wave(7800, { type: 'cross', left: true, n: 5 });
  wave(8000, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  fn(8200, G => ovSideRun(G));
  wave(8400, { type: 'sabre', xs: [200, 400] });
  wave(8600, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(8700, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [300] });
  wave(8800, { type: 'hover', xs: [170, 430], drop: 'repair' });
  fn(9050, G => ovSideRun(G));
  wave(9100, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [140, 460] });
  chat(9150, 'pip', "They're all over the bombers, Lead!");
  wave(9300, { type: 'kite', xs: [180, 420] });
  fn(9450, G => ovSideRun(G));
  fn(9470, G => ovSideRun(G));
  chat(9650, 'enemy', 'All fighters, the bombers! Stop the bombers before the river!');
  wave(9700, { type: 'uturn', left: false, n: 6 });
  wave(9800, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [150, 450] });
  wave(10000, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(10150, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  chat(10180, 'tinker', "Lead, that river line's dug in deep! Our rounds are barely scratching it!");
  fn(OV.DROP, G => ovDrop(G));
  // --- over the river into Nordheim (Three and Four leave with Hammer)
  wave(11600, { type: 'sabre', xs: [180, 420], missile: true });
  wave(11700, { type: 'swarm', n: 9, x: 200 });
  wave(12000, { type: 'kite', xs: [150, 450] });
  wave(12250, { type: 'cross', left: true, n: 6 });
  chat(12400, 'enemy', 'Nordheim command to all batteries: the enemy is over the river. Every gun, fire!');
  wave(12500, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(12750, { type: 'vulture', xs: [170, 430] });
  wave(13050, { type: 'lancer', xs: [160, 300, 440] });
  wave(13350, { type: 'sabre', xs: [150, 300, 450] });
  wave(13650, { type: 'hover', xs: [170, 300, 430] });
  wave(13950, { type: 'swarm', n: 9, x: 420 });
  wave(14100, { type: 'gunbox', n: 2, x: 300 });
  wave(14250, { type: 'uturn', left: false, n: 6 });
  wave(14550, { type: 'kite', xs: [200, 400] });
  chat(14700, 'enemy', 'Falcon Wing, Falcon Wing, this is Nordheim. We need you over the city. Where are you?');
  chat(14800, 'saker', "Nordheim, Falcon Wing. We're over Hohenwacht on the Gyrfalcon's orders. Hold on. We're coming.");
  wave(15000, { type: 'transport', x: 160, drop: 'credits', escorts: true });
  wave(15300, { type: 'vulture', xs: [300] });
  wave(15550, { type: 'sabre', xs: [180, 420], missile: true });
  wave(15800, { type: 'cross', left: false, n: 6 });
  wave(16100, { type: 'swarm', n: 10, x: 300 });
  wave(16400, { type: 'lancer', xs: [160, 440] });
  wave(16700, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(17000, { type: 'kite', xs: [150, 300, 450] });
  wave(17100, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(17300, { type: 'uturn', left: true, n: 6 });
  // --- a lull, then Falkenhorst
  brief(17750, 'tinker', "Lead, that's Falkenhorst past the city. Falcon Wing's home field.");
  brief(17760, 'varga', "Gyrfalcon's own squadron. If they're coming home, Kestrel, give them nowhere to land.");
  wave(18700, { type: 'sabre', xs: [200, 400] });
  wave(19000, { type: 'cross', left: false, n: 6 });
  wave(19300, { type: 'kite', xs: [180, 420] });
  wave(19600, { type: 'hover', xs: [170, 300, 430] });
  wave(19900, { type: 'swarm', n: 8, x: 420 });
  wave(20200, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(20500, { type: 'sabre', xs: [150, 300, 450], missile: true });
  chat(20700, 'saker', "Falkenhorst, Falcon Wing. We're coming home. Keep the runway clear for us.");
  wave(20800, { type: 'vulture', xs: [170, 430] });
  chat(21000, 'enemy', "Falcon Wing, Falkenhorst! The runway's under attack! The Republic is over the field!");
  chat(21150, 'saker', "Then we'll land after.");
  wave(21100, { type: 'lancer', xs: [160, 300, 440] });
  wave(21400, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(21700, { type: 'cross', left: true, n: 6 });
  S.push({ d: OV.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const OVERTURE_OBJECTIVES = [
  { id: 'line', label: 'Break the Nordheim line', bonus: 400, frac: 0.6 },
  { id: 'hammer', label: 'Cover Hammer flight to the river', bonus: 450, protect: true, total: 3, need: 2, hud: 'BOMBERS', from: 'ovHammer', until: 'ovDrop' },
  { id: 'city', label: "Silence Nordheim's flak towers and lances", bonus: 400, frac: 0.7 },
  { id: 'field', label: 'Wreck Falkenhorst airfield', bonus: 350, frac: 0.6 },
];
const OVERTURE_ZONES = [
  [0, 'The start line'], [OV.LINE0 - 250, 'The Nordheim line'], [OV.LINE1 + 300, 'Behind the line'], [OV.RIVER - 600, 'The Nord'],
  [OV.CITY0 - 100, 'Nordheim'], [OV.FIELD0 - 200, 'Falkenhorst'], [OV.BOSS - 200, 'Falcon Wing'],
];

// ---------------------------------------------------------------------------
// The opening: the barrage walking over their lines, the heavies going over
// ---------------------------------------------------------------------------
function ovBarrage(G, dt) {
  if (G.rcam > OV.LINE0 + 200 || G.state !== 'play') return;
  G.ovBarT = (G.ovBarT || 0) - dt;
  if (G.ovBarT > 0) return;
  // it thins out as the front of it moves on past the line
  G.ovBarT = rand(0.12, 0.26) * (G.rcam > OV.LINE0 - 400 ? 2.2 : 1);
  const x = rand(20, W - 20), y = rand(40, G.rcam > OV.LINE0 - 400 ? 160 : 400), d = worldD(y);
  if (Game.map.onWater(x, d)) return;
  ovBurst(x, y, rand(10, 18));
  Terrain.decal(x, d, 18, decalCrater(rand(7, 11)));
  if (chance(0.3)) Sfx.explode(rand(12, 22));
}
// a shell or bomb burst on the ground: lighter on effects than explosion()
function ovBurst(x, y, s) {
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: s * 1.6, grow: s * 2.6, life: 0.12, alpha: 0.9, ground: true, layer: 'low' });
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y, size: s * 1.2, grow: s * 1.4, life: 0.32, alpha: 0.8, ground: true, layer: 'low' });
  for (let i = 0; i < 6; i++) {
    const a = rand(0, TAU), sp = rand(10, 40);
    FX.add({ kind: 'smoke', x: x + rand(-4, 4), y: y + rand(-4, 4), vx: Math.cos(a) * sp + 6, vy: Math.sin(a) * sp - 6, drag: 1.2, size: s * rand(0.35, 0.6), grow: s * rand(0.5, 0.9), life: rand(0.9, 1.7), alpha: 0.65, delay: rand(0.03, 0.15), ground: true, layer: 'low' });
  }
  for (let i = 0; i < 5; i++) {
    const a = rand(0, TAU), sp = rand(60, 170);
    FX.add({ kind: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, life: rand(0.4, 0.8), size: rand(1.5, 3), color: pick(['#1b1d1a', '#4f3b2a', '#383a35']), ground: true, layer: 'low' });
  }
  if (s > 16) FX.add({ kind: 'ring', x, y, size: s * 0.4, grow: s * 5, life: 0.28, alpha: 0.5, ground: true, layer: 'low' });
}

// vics of heavies going over the start line, full size like Hammer flight:
// scenery, high overhead (their shadows fall well off to one side)
const OV_VIC = [[0, 0], [-80, 48], [80, 48]];
function ovStreamTick(G, dt) {
  const L = G.ovStream || (G.ovStream = []);
  if (G.rcam < 1500 && G.state === 'play') {
    G.ovStreamT = (G.ovStreamT ?? 0.2) - dt;
    if (G.ovStreamT <= 0 && L.length < 2) {
      G.ovStreamT = rand(5.5, 7);
      L.push({ x: [190, 410, 300][G.ovBoxes = ((G.ovBoxes || 0) + 1) % 3], y: H + 90, ph: rand(0, TAU), trailT: 0 });
      Sfx.flyby();
    }
  }
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    b.y -= 120 * dt;
    b.trailT -= dt;
    if (b.trailT <= 0 && b.y < H + 60 && b.y > -100) {
      b.trailT = 0.04;
      for (const [ox, oy] of OV_VIC) for (const ex of [-27, -13, 13, 27])
        FX.add({ kind: 'smoke', spr: SPR.steam, x: b.x + ox + ex, y: b.y + oy + 14, vx: rand(-4, 4), vy: 24, size: 2.4, grow: 9, life: 0.8, alpha: 0.32, layer: 'low' });
    }
    if (b.y < -170) L.splice(i, 1);
  }
}
function ovDrawStream(ctx, G) {
  const L = G.ovStream;
  if (!L || !L.length) return;
  for (const b of L) for (const [ox, oy] of OV_VIC) drawSpr(ctx, SPR.rBomber, b.x + ox + 46, b.y + oy + 70, 0, 0.92, 0.26, 1, 'shadow');
  for (const b of L) for (const [ox, oy] of OV_VIC) {
    const x = b.x + ox, y = b.y + oy + Math.sin(G.t * 1.6 + b.ph + ox) * 1.5;
    ctx.globalCompositeOperation = 'lighter';
    const fl = rand(0.8, 1.2);
    for (const ex of [-27, -13, 13, 27]) ctx.drawImage(SPR.glowO.img, x + ex - 5 * fl, y + 13 - 5 * fl, 10 * fl, 10 * fl);
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.rBomber, x, y, 0);
  }
}

// sandbag revetments round the river line's dug-in positions (painted into the ground)
const decalRevet = r => (g, x, y) => {
  g.fillStyle = 'rgba(28,24,18,0.6)'; g.beginPath(); g.ellipse(x, y, r + 4, r + 3, 0, 0, TAU); g.fill();
  const n = Math.max(10, Math.round((r + 7) * 1.1));
  for (let i = 0; i < n; i++) {
    if (i % 8 === 6) continue;   // (a gap for the crew)
    const a = i / n * TAU, bx = x + Math.cos(a) * (r + 7), by = y + Math.sin(a) * (r + 6);
    g.fillStyle = i % 2 ? '#75684f' : '#5e533f'; g.fillRect(bx - 2.8, by - 2, 5.6, 4);
    g.strokeStyle = 'rgba(15,12,8,0.7)'; g.lineWidth = 0.6; g.strokeRect(bx - 2.8, by - 2, 5.6, 4);
  }
};

// ---------------------------------------------------------------------------
// Kestrel Three and Four: the rest of the flight. They fly the outside of a
// finger-four off the side of you Tinker isn't on, fire at whatever crosses
// their noses, and sidestep rounds like she does. Nothing hits them; after
// the drop they take Hammer home, and they're back for the climb-out.
// ---------------------------------------------------------------------------
function ovFlightInit(G) {
  const p = G.player;
  G.ovFlight = [['k3', 96, 46], ['k4', 160, 90]].map(([spr, ox, oy], i) => ({
    spr, ox, oy, i, x: p.x + ox, y: H + 90 + i * 50, vx: 0, vy: -220, dx: 0, dy: 0, bank: 0, fireCD: rand(0.2, 0.8), muzzle: 0,
    state: 'form', t: rand(0, 6), smokeT: 0,
  }));
}
function ovFlightSlot(f) {
  const G = Game, p = G.player, w = G.wing;
  const tink = w && w.state === 'form' ? w.side : -1;
  let s = -tink;
  // no room on that side: out past Tinker instead
  if (p.x + s * (f.ox + 34) < 26 || p.x + s * (f.ox + 34) > W - 26) return [p.x - s * (f.ox + 40), p.y + f.oy + 10];
  return [p.x + s * f.ox, p.y + f.oy];
}
function ovFlightTick(G, dt) {
  const L = G.ovFlight;
  if (!L) return;
  const p = G.player;
  for (const f of L) {
    if (f.state === 'gone') continue;
    f.t += dt; f.muzzle -= dt;
    const ox = f.x;
    if (f.state === 'form') {
      if (p.departing && !f.departAt) f.departAt = G.t + 0.8 + f.i * 0.3;
      if (f.departAt && G.t >= f.departAt) { f.state = 'depart'; Sfx.woosh(0.5); }
      const [sx, sy] = ovFlightSlot(f);
      const tx = clamp(sx, 26, W - 26), ty = clamp(sy, 100, H - 30);
      // sidestep rounds about to pass through (they never hit)
      let ax = 0, ay = 0;
      for (const b of G.eBullets) {
        if (b.missile || b.flak) continue;
        const dx = f.x - b.x, dy = f.y - b.y;
        if (dx * dx + dy * dy > 80 * 80 || b.vx * dx + b.vy * dy <= 0) continue;
        const sp = Math.hypot(b.vx, b.vy) || 1, px = -b.vy / sp, py = b.vx / sp, side = dx * px + dy * py >= 0 ? 1 : -1;
        ax += px * side * 26; ay += py * side * 26;
      }
      const k = 1 - Math.exp(-9 * dt);
      f.dx = lerp(f.dx, clamp(ax, -24, 24), k); f.dy = lerp(f.dy, clamp(ay, -24, 24), k);
      f.vx += ((tx + f.dx - f.x) * 22 - f.vx * 9) * dt;
      f.vy += ((ty + f.dy - f.y) * 22 - f.vy * 9) * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      ovFlightGuns(f, dt);
    } else if (f.state === 'leave' || f.state === 'depart') {
      departJet(f, dt);
      if (f.y < -110) f.state = 'gone';
    } else if (f.state === 'join') {
      // back in from behind for the climb-out
      const [sx, sy] = ovFlightSlot(f);
      f.vx += ((clamp(sx, 26, W - 26) - f.x) * 10 - f.vx * 6) * dt;
      f.vy += ((clamp(sy, 100, H - 30) - f.y) * 10 - f.vy * 6) * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (Math.abs(f.y - sy) < 30) f.state = 'form';
    } else if (f.state === 'duel') {
      ovDuelTick(G, f, dt);
    }
    if (f.state !== 'leave' && f.state !== 'depart') f.bank = lerp(f.bank, clamp((f.x - ox) / Math.max(dt, 1e-4) / 420, -1, 1), 1 - Math.exp(-10 * dt));
    if (f.state === 'form' || f.state === 'join' || f.state === 'duel') shrikeDownwash(f, dt);
  }
}
function ovFlightGuns(f, dt) {
  const G = Game;
  f.fireCD -= dt;
  if (f.fireCD > 0 || G.state !== 'play') return;
  let ok = false;
  for (const e of G.air) if (!e.dead && !wingHold(e) && e.y > f.y - 320 && e.y < f.y - 40 && Math.abs(e.x - f.x) < airSpan(e.def) + 10) { ok = true; break; }
  if (!ok) for (const o of G.ground) if (o.active && !o.dead && o.sinking === undefined && !wingHold(o) && o.sy > f.y - 320 && o.sy < f.y - 60 && Math.abs(o.sx - f.x) < 20) { ok = true; break; }
  if (!ok) return;
  f.fireCD = 0.16;
  G.pBullets.push({ x: f.x, y: f.y - 32, vx: 0, vy: -980, rot: 0, dmg: 1.0, spr: SPR.tracer, wing: true, skip: G.fwFloor || undefined });
  f.muzzle = 0.04;
}

// ---------------------------------------------------------------------------
// The 4v4: between Falcon Wing's set pieces, Three and Four each break off
// after a Falcon and dogfight it round the top of the screen. That one fights
// them instead of you. Their rounds wear it down to FW.FLOOR of its armor and
// no further (they skip anything in G.fwFloor): the kill is yours. When a set
// piece starts, everyone goes back to their slots.
// ---------------------------------------------------------------------------
const OV_DUEL_LINES = {
  juno: { first: n => `Four on four. I like those odds. I've got ${n}!`, again: n => `Back on ${n}.`, swap: n => `Switching to ${n}.`,
    floor: n => `${n}'s smoking, Lead! Finish the job!`, kill: n => `Splash ${n}. Nice shooting, Lead.` },
  pip: { first: n => `${n}'s mine! ...okay. ${n}'s mine.`, again: n => `Here we go again, ${n}!`, swap: n => `${n}! You're with me now!`,
    floor: n => `${n}'s hurting! All yours, Lead!`, kill: n => `Hey, I had that one! ...nice shot, Lead.` },
};
const ovPilot = f => f.i ? 'pip' : 'juno';

function ovDuelAssign(G, F, live) {
  const L = G.ovFlight;
  if (!L || !G.player.alive) return;
  // (F.cap: a mission's own limit, e.g. Cloudbreak's three Falcons for two Shrikes; never the last one)
  const cap = F.cap != null ? Math.min(F.cap, live.length - 1) : live.length >= 4 ? 2 : live.length >= 2 ? 1 : 0;
  let n = L.filter(f => f.state === 'duel').length;
  for (const f of L) {
    if (n >= cap) return;
    if (f.state !== 'form') continue;
    const free = live.filter(e => !e.duel && e.fs === 'loose' && !G.fwFloor.has(e) && e.y > -120);
    if (!free.length) return;
    // each has a favourite (Juno: Merlin, Pip: Hobby); Saker only if nothing else is left
    const pref = f.i ? [3, 2, 1, 0] : [2, 3, 1, 0];
    free.sort((a, b) => pref.indexOf(a.i) - pref.indexOf(b.i));
    const e = f.foe && free.includes(f.foe) ? f.foe : free[0];
    // its own patch of sky: away from you, and from the other pair
    const other = L.find(q => q !== f && q.state === 'duel' && q.foe);
    e.zx = other ? (other.foe.zx < W / 2 ? 450 : 150) : (G.player.x < W / 2 ? 450 : 150);
    e.duel = f; e.wpT = 0; e.dshotT = rand(0.7, 1.2); e.dburst = 0;
    const who = ovPilot(f), Lines = OV_DUEL_LINES[who];
    // (the second of a pair speaks up a beat later)
    if (!f.foe) G.later(n ? 2.6 : 0, () => G.say(who, Lines.first(e.name), 'talk'));
    else if (f.foe !== e) G.say(who, Lines.swap(e.name), 'chatter');
    else if (chance(0.3) && G.t > (f.againT || 0)) { G.say(who, Lines.again(e.name), 'chatter'); f.againT = G.t + 30; }
    f.state = 'duel'; f.foe = e; f.fireCD = 0.3;
    n++;
  }
}
// back to the slots (a set piece is starting)
function ovDuelRelease(G) {
  for (const f of G.ovFlight || []) {
    if (f.state !== 'duel') continue;
    f.state = 'join';
    if (f.foe) f.foe.duel = null;
  }
}

// on its tail: under it and a little behind, jinking, guns when it's in front
function ovDuelTick(G, f, dt) {
  const e = f.foe, p = G.player;
  if (!e || e.dead || e.duel !== f) { f.state = 'join'; if (e && e.duel === f) e.duel = null; return; }
  const jig = Math.sin(f.t * 1.9 + f.i * 2) * 26;
  let tx = clamp(e.x + (e.vx || 0) * 0.22 + jig, 26, W - 26), ty = clamp(e.y + 150 + f.i * 12, 170, H - 60);
  // never parked on top of Lead
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 95) { tx += dx / (d || 1) * (95 - d); ty += dy / (d || 1) * (95 - d); }
  f.vx += ((tx - f.x) * 14 - f.vx * 6.5) * dt;
  f.vy += ((ty - f.y) * 14 - f.vy * 6.5) * dt;
  f.x = clamp(f.x + f.vx * dt, 20, W - 20); f.y = clamp(f.y + f.vy * dt, 120, H - 30);
  f.fireCD -= dt;
  if (f.fireCD > 0 || G.state !== 'play' || !fwOn(e) || G.fwFloor.has(e)) return;
  const ax = e.x - f.x, ay = e.y - f.y;
  if (ay > -60) return;
  const a = headingOf(ax, ay);
  if (Math.abs(angleDiff(0, a)) > 0.5) return;
  f.fireCD = 0.1;
  const r = a + rand(-0.05, 0.05);
  G.pBullets.push({ x: f.x + dirX(r) * 30, y: f.y + dirY(r) * 30, vx: dirX(r) * 980, vy: dirY(r) * 980, rot: r, dmg: FW.WING_DMG, spr: SPR.tracer, wing: true, skip: G.fwFloor });
  f.muzzle = 0.04;
}

// the Falcon it's after: weaves about its own patch of sky, breaks when the
// Shrike lines up under it, and fires back at it (rounds that fly only at
// the Shrike and hit no one). It leaves you alone.
function fwDuel(e, dt) {
  const G = Game, F = G.fw, f = e.duel;
  e.wpT -= dt;
  if (e.wpT <= 0) {
    e.tx = clamp(e.zx + rand(-110, 110), 50, W - 50);
    e.ty = rand(100, 320);
    e.wpT = rand(0.7, 1.3);
  }
  if (Math.abs(f.x - e.x) < 30 && f.y > e.y && chance(dt * 1.4)) {
    const dir = e.x < 120 ? 1 : e.x > W - 120 ? -1 : (chance(0.5) ? -1 : 1);
    e.tx = clamp(e.x + dir * rand(120, 170), 50, W - 50); e.vx += dir * 160; e.wpT = rand(0.6, 1.0);
  }
  fwJink(e);
  fwSteer(e, e.tx, e.ty, 360 * F.rage, 1100, dt);
  const want = headingOf(f.x - e.x, f.y - e.y);
  e.rot = turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, want), -0.9, 0.9), 5 * dt);
  e.dshotT -= dt;
  if (e.dshotT <= 0 && G.state === 'play' && fwOn(e)) { e.dburst = 3; e.dburstT = 0; e.dshotT = rand(1.3, 2.0); }
  if (e.dburst > 0) {
    e.dburstT -= dt;
    if (e.dburstT <= 0) {
      e.dburst--; e.dburstT = 0.1;
      const d = Math.hypot(f.x - e.x, f.y - e.y), a = headingOf(f.x - e.x, f.y - e.y) + rand(-0.1, 0.1), sp = 360;
      const c = Math.cos(e.rot), s = Math.sin(e.rot);
      for (const k of [-1, 1]) G.ovDuelShots.push({ x: e.x + c * 6 * k, y: e.y + s * 6 * k, vx: dirX(a) * sp, vy: dirY(a) * sp, life: (d + 40) / sp, tgt: f });
      if (chance(0.5)) Sfx.eshot();
    }
  }
}
function ovDuelShotsTick(G, dt) {
  const L = G.ovDuelShots;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    // (rattling off the Shrike they were aimed at)
    if (b.tgt && dist2(b.x, b.y, b.tgt.x, b.tgt.y) < 16 * 16) { if (chance(0.35)) hitSpark(b.x, b.y, '#c2577a'); b.tgt = null; }
    if (b.life <= 0) { L[i] = L[L.length - 1]; L.pop(); }
  }
}
function ovDrawDuelShots(ctx, G) {
  for (const b of G.ovDuelShots) drawSpr(ctx, SPR.bRed, b.x, b.y, 0, 1, 0.85);
}
function ovDrawFlight(ctx, G, shadows) {
  const L = G.ovFlight;
  if (!L) return;
  for (const f of L) {
    if (f.state === 'gone' || f.y > H + 80) continue;
    const sx = 1 - Math.abs(f.bank) * 0.2, roll = bankSx(f.bank);
    if (shadows) { drawSpr(ctx, SPR[f.spr], f.x + 22, f.y + 36, 0, 0.82, 0.3, roll, 'shadow'); continue; }
    const v = f.state === 'form' || f.state === 'duel' ? G.vtol || 0 : 0;
    drawShrikeThrust(ctx, f.x, f.y, sx, v, true, departBoost(f));
    if (f.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, f.x - 7, f.y - 45, 14, 14); ctx.globalCompositeOperation = 'source-over'; }
    drawSpr(ctx, SPR[f.spr], f.x, f.y, 0, 1, 1, roll);
    drawShrikeRcs(ctx, f.x, f.y, sx, v);
  }
}

// ---------------------------------------------------------------------------
// Hammer flight: three heavies at your height, in the escort slots. Fighters
// make strafing runs on them and Lancers fire marked missiles; their own
// gunners shoot back. At the river they open up and lay a carpet ahead of
// you, each down its own lane.
// ---------------------------------------------------------------------------
const OV_HAMMER_HP = 200;
// the carpet: a pair of bombs every STEP up the screen from each bomber; each
// takes whatever's within R of it (dug in or not), with the Air strike's burst
const OV_CARPET = { STEP: 50, R: 50, BLAST: 34 };
const OV_HAMMER_SLOTS = [[130, 500], [300, 455], [470, 500]];
function ovHammerIn(G) {
  if (G.flags.ovHammer) return;
  G.flags.ovHammer = true;
  OV_HAMMER_SLOTS.forEach(([hx, hy], i) => {
    G.escorts.push({
      escort: true, x: hx, y: H + 120 + i * 50, hx, hy, hp: OV_HAMMER_HP, max: OV_HAMMER_HP, t: rand(0, 6), flash: 0, dead: false, leaving: false,
      tag: 'hammer', smokeT: 0, rot: 0, i, spr: 'rBomber', draw: ovDrawBomber, gunT: rand(0.3, 1), hammer: true,
    });
  });
  Sfx.flyby();
}
function ovHammerTick(G, dt) {
  for (const e of G.escorts) {
    if (!e.hammer || e.dead) continue;
    // their gunners fire at fighters close to them
    e.gunT -= dt;
    if (e.gunT <= 0 && G.state === 'play' && !e.leaving) {
      e.gunT = rand(0.5, 0.75);
      let best = null, bd = 200 * 200;
      for (const a of G.air) { if (a.dead || wingHold(a)) continue; const d2 = dist2(a.x, a.y, e.x, e.y); if (d2 < bd) { bd = d2; best = a; } }
      if (best) {
        const ang = headingOf(best.x - e.x, best.y - e.y) + rand(-0.05, 0.05), sp = 900;
        G.pBullets.push({ x: e.x + dirX(ang) * 20, y: e.y + dirY(ang) * 20, vx: dirX(ang) * sp, vy: dirY(ang) * sp, rot: ang, dmg: 1.0, spr: SPR.tracer, wing: true });
      }
    }
    // the drop: bombs down its lane while it climbs away up the screen
    if (e.leaving && e.bombY !== undefined) {
      while (e.y <= e.bombY && e.bombY > 40) {
        for (const k of [-1, 1]) {
          const x = e.x + k * 26 + rand(-6, 6);
          (G.ovBombs || (G.ovBombs = [])).push({ x, y: e.y + 8, tx: x + rand(-10, 10), d: worldD(e.y - 40), t: 0, dur: 0.55 });
        }
        e.bombY -= OV_CARPET.STEP;
      }
      // contrails off the engines as they climb out, like the bomber wing's
      e.trailT = (e.trailT || 0) - dt;
      if (e.trailT <= 0 && e.y < H + 40 && e.y > -60) {
        e.trailT = 0.03;
        for (const ex of [-27, -13, 13, 27]) FX.add({ kind: 'smoke', spr: SPR.steam, x: e.x + ex, y: e.y + 14, vx: rand(-4, 4), vy: 20, size: 2.4, grow: 9, life: 0.7, alpha: 0.35, layer: 'high' });
      }
    }
  }
  // falling bombs, then the carpet: it takes what's under it (no credit to you)
  const B = G.ovBombs;
  if (!B) return;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i];
    b.t += dt;
    if (b.t < b.dur) continue;
    const y = groundY(b.d), water = Game.map.onWater(b.tx, b.d);
    // the bomber wing's burst (the Air strike special's)
    explosion(b.tx, y, OV_CARPET.BLAST, { ground: true });
    if (water) FX.add({ kind: 'ring', x: b.tx, y, size: 6, grow: 60, life: 0.5, alpha: 0.6, ground: true, layer: 'ground', color: PC.bone });
    else Terrain.decal(b.tx, b.d, 18, decalCrater(11));
    if (chance(0.4)) Sfx.explode(30);
    G.shake(3);
    for (const o of G.ground) {
      if (o.dead || !o.active || o.sinking !== undefined || isBossPart(o)) continue;
      const r = OV_CARPET.R + (o.def.r || Math.max(...(o.def.rect || [0]))) * 0.5;
      if (dist2(o.sx, o.sy, b.tx, y) < r * r) killGround(o, true);
    }
    B[i] = B[B.length - 1]; B.pop();
  }
}
// a pair of Sabres cutting in across the bombers from the far side: harder to
// catch with guns that fire up the screen than a dive from the top
function ovSideRun(G, n = 2) {
  const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] });
  if (!t) return;
  const side = t.x < W / 2 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) {
    const P0 = [side > 0 ? W + 60 + i * 44 : -60 - i * 44, t.y - 170 - i * 30], P1 = [t.x + side * 150, t.y - 70], P2 = [t.x - side * 30, t.y + 14];
    const path = tt => {
      const u = clamp(tt / 2.4, 0, 1);
      if (u < 1) return bez(P0, P1, P2, u);
      const e = tt - 2.4;
      return [t.x - side * (30 + 340 * e), t.y + 14 + 90 * e];
    };
    out.push(spawnAir('sabre', path, { striking: true, fireT: 99 }));
  }
  addStrike('run', out[0], t, { dmg: Math.ceil(STRIKE_KILL / n), group: out });
  if (!G.flags.ovSide) { G.flags.ovSide = true; G.later(0.8, () => G.say('juno', "Sabres coming across from the side, Lead! Swing over or they'll get the bombers!", 'tip')); }
}

function ovDrop(G) {
  if (G.flags.ovDrop) return;
  G.flags.ovDrop = true;
  const live = G.escorts.filter(e => e.hammer && !e.dead);
  for (const e of live) { e.leaving = true; e.bombY = e.y - 20; }
  // Three and Four get their orders once the carpet's down, not while you're watching it
  const orders = () => {
    if (live.length) G.say('varga', "Beautiful. Three, Four: see Hammer home. One and Two, push on to Nordheim.", 'brief');
    else G.say('varga', "Hammer's gone, Kestrel. The river line's all yours. Three, Four: go back for the next box. One and Two, push on.", 'brief');
    G.say('juno', "Wilco. Leave some for us, Lead.", 'brief');
    const go = () => {
      if (G.briefActive()) { G.later(0.3, go); return; }
      for (const f of G.ovFlight || []) if (f.state === 'form') { f.state = 'leave'; Sfx.woosh(0.5); }
      G.later(1.6, () => G.say('pip', "Aw. Good luck, Lead! Tinker!", 'talk'));
    };
    G.later(1.0, go);
  };
  if (live.length) {
    G.say('hammer', live.length === 3 ? "All three of us, Kestrel. Hammer flight, bomb doors open... bombs away! Bombs away!" : "Hammer flight, bomb doors open... bombs away! Bombs away!", 'talk');
    Sfx.bombDrop(); Sfx.flyby();
    const wait = () => {
      if (G.state !== 'play') return;
      const bombing = (G.ovBombs || []).length || G.escorts.some(e => e.hammer && !e.dead && e.leaving && e.bombY > 40);
      if (bombing) G.later(0.3, wait); else G.later(1.5, orders);
    };
    G.later(1.0, wait);
  } else G.later(0.5, orders);
}
function ovDrawBomber(ctx, e) {
  const y = e.y + Math.sin(e.t * 1.6 + e.i) * 1.5;
  ctx.globalCompositeOperation = 'lighter';
  const fl = rand(0.8, 1.2) * (e.leaving ? 1.4 : 1);
  for (const ex of [-27, -13, 13, 27]) ctx.drawImage(SPR.glowO.img, e.x + ex - 5 * fl, y + 13 - 5 * fl, 10 * fl, 10 * fl);
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, SPR.rBomber, e.x, y, e.rot);
  if (e.flash > 0) drawSpr(ctx, SPR.rBomber, e.x, y, e.rot, 1, 0.7, 1, 'white');
}
function ovDrawBombs(ctx, G) {
  for (const b of G.ovBombs || []) {
    const u = b.t / b.dur, x = lerp(b.x, b.tx, u), y = lerp(b.y, groundY(b.d), u);
    drawSpr(ctx, SPR.ironBomb, x, y, 0, 1 - u * 0.5);
  }
}

// ---------------------------------------------------------------------------
// Falcon Wing: Gyrfalcon's own squadron, four of them, led by Saker
// ---------------------------------------------------------------------------
const FW = {
  HP: 1350, LEAD: 1800,
  FLOOR: 0.3,         // Three and Four wear a Falcon down this far, no further
  WING_DMG: 3.0,      // a round of theirs (10 a second when lined up)
  NAMES: ['Saker', 'Lanner', 'Merlin', 'Hobby'],
  LANE_WARN: 1.0, SIX_WARN: 1.4, SIDE_WARN: 1.1,
  DIVE: 560,          // px/s down a strafing lane
  WHEEL: 6.5,         // seconds round the wheel
};
AIR_TYPES.falcon = {
  spr: 'falcon', hp: 1350, r: 19, score: 6000, credits: 900, size: 40, noFire: true, noDrop: true, bossAir: true, bumpDmg: 16,
  onKill: falconDown,
  hull: [[0, -35], [5, -10], [29, 10], [29, 19], [8, 22], [15, 28], [15, 30], [0, 30]],
};
const fwOn = e => e.x > 20 && e.x < W - 20 && e.y > 20 && e.y < H - 30;

// They come in from behind you, a finger-four up past you, and spread out
// along the top of the screen.
function fwArrive(G) {
  const p = G.player, cx = p.x < W / 2 ? clamp(p.x + 190, 330, 450) : clamp(p.x - 190, 150, 270);
  const F = G.fw = { list: [], k: 0, man: null, manT: 8.0, rage: 1, warns: [], lanes: null, total: FW.LEAD + FW.HP * 3, said: {} };
  F.warns.push({ edge: 'B', x: cx, t: 0, dur: 1.6, label: 'FALCON WING' });
  Sfx.warn();
  G.later(1.6, () => {
    const slots = [[0, 0], [-60, 36], [62, 40], [118, 76]], holds = [[300, 150], [180, 200], [420, 200], [520, 250]];
    slots.forEach(([ox, oy], i) => {
      const x0 = clamp(cx + ox, 40, W - 40), [hx, hy] = holds[i];
      const path = bezPath([x0, H + 90 + oy], [x0, 300 + oy * 0.5], [hx, hy], 2.3);
      const e = spawnAir('falcon', path, {
        ai: falconAI, draw: falconDraw, i, lead: i === 0, name: FW.NAMES[i], hp: i === 0 ? FW.LEAD : FW.HP, mhp: i === 0 ? FW.LEAD : FW.HP, spr: i === 0 ? 'falconLead' : 'falcon', duel: null, smokeT: 0,
        fs: 'enter', st: 0, pt: 0, dur: 2.3, shots: [], si: 0, vx: 0, vy: -500, rot: 0, bank: 0, invuln: true,
        trailT: 0, flareCD: 0, burst: 0, burstT: 0, shotT: rand(1.2, 2.2), shotK: i, jinkCD: 1, wpT: 0, tx: hx, ty: hy, streamT: 0, shadowOff: [16, 28],
      });
      F.list.push(e);
    });
    Sfx.flyby(); G.shake(6);
  });
}

function falconAI(e, dt) {
  const G = Game;
  e.st += dt;
  const fs = e.fs;
  if (fs === 'enter' || fs === 'pass') fwFollow(e, dt);
  else if (fs === 'loose') (e.duel ? fwDuel : fwLoose)(e, dt);
  else if (fs === 'stage') fwStage(e, dt);
  else if (fs === 'wheel') fwWheel(e, dt);
  // ('ready' and 'out': off the screen, waiting)
  falconGuns(e, dt);
  if (fs !== 'ready' && fs !== 'out') {
    aceTrail(e, dt); aceFlares(e, dt);
    // badly hurt: trailing smoke
    if (e.hp < e.mhp * (FW.FLOOR + 0.03)) {
      e.smokeT -= dt;
      if (e.smokeT <= 0) {
        e.smokeT = 0.045;
        const x = e.x - dirX(e.rot) * 24 + rand(-2, 2), y = e.y - dirY(e.rot) * 24 + rand(-2, 2);
        FX.add({ kind: 'smoke', spr: chance(0.3) ? SPR.smoke : SPR.dmgSmoke, x, y, vx: rand(-10, 10), vy: rand(-10, 10), drag: 0.6, size: rand(3.5, 5), grow: rand(12, 18), life: rand(0.7, 1.0), alpha: 0.8, layer: 'high' });
        if (chance(0.25)) FX.add({ kind: 'glow', spr: SPR.glowO, x, y, size: rand(3, 5), life: 0.1, alpha: 0.9, layer: 'high' });
      }
    }
  }
  e.bank = lerp(e.bank, clamp((e.vx || 0) / 380, -1, 1), 1 - Math.exp(-8 * dt));
  e.entered = true;
}

// along a path (the way in, or a pass); shots go off at set points of it
function fwFollow(e, dt) {
  const G = Game;
  if (e.pt < 0) { e.pt += dt; return; }   // (holding off-screen for its turn)
  e.pt += dt;
  const [nx, ny] = e.path(e.pt);
  e.vx = (nx - e.x) / dt; e.vy = (ny - e.y) / dt;
  e.x = nx; e.y = ny;
  if (e.vx * e.vx + e.vy * e.vy > 400) e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 9 * dt);
  const u = e.pt / e.dur;
  while (e.si < e.shots.length && u >= e.shots[e.si][0]) fwShot(e, e.shots[e.si++][1]);
  // a strafing dive: both guns straight down the lane
  if (e.stream && G.state === 'play') {
    e.streamT -= dt;
    if (e.streamT <= 0 && e.y > -30 && e.y < H - 120) {
      e.streamT = 0.075;
      for (const k of [-1, 1]) eShot(e.x + k * 7, e.y + 26, Math.PI, 720, SPR.bRed, 5, 4.5);
      if (chance(0.5)) Sfx.eshot();
    }
  }
  if (e.fs === 'enter') {
    if (e.pt >= e.dur) { e.fs = 'loose'; e.st = 0; e.wpT = 0; e.vx = 0; e.vy = 0; e.invuln = false; }
  } else if (e.pt > e.dur + 0.1 && (e.x < -40 || e.x > W + 40 || e.y < -40 || e.y > H + 40) || e.pt > e.dur + 2) {
    e.fs = 'out'; e.stream = false;
  }
}

function fwSteer(e, tx, ty, maxV, acc, dt, keepIn = true) {
  const ox = e.x, oy = e.y;
  let dvx = (tx - e.x) * 3, dvy = (ty - e.y) * 3;
  const l = Math.hypot(dvx, dvy);
  if (l > maxV) { dvx *= maxV / l; dvy *= maxV / l; }
  let ax = dvx - e.vx, ay = dvy - e.vy;
  const al = Math.hypot(ax, ay), lim = acc * dt;
  if (al > lim) { ax *= lim / al; ay *= lim / al; }
  e.vx += ax; e.vy += ay;
  e.x += e.vx * dt; e.y += e.vy * dt;
  // kept to the top of the screen; one already outside it (low after the wheel)
  // isn't snapped back, it just can't go any further out while it climbs back
  if (keepIn) { e.x = clamp(e.x, Math.min(30, ox), Math.max(W - 30, ox)); e.y = clamp(e.y, Math.min(-80, oy), Math.max(430, oy)); }
}

// free fighting: weave about the top of the screen, sidestep streams of
// rounds lined up on it, and shoot (aimed pairs, seekers, flak; Saker fans)
function fwLoose(e, dt) {
  const G = Game, F = G.fw, p = G.player;
  e.wpT -= dt;
  if (e.wpT <= 0) {
    // each keeps to its own stretch of the top of the screen, drifting toward your side
    const live = F.list.filter(q => !q.dead && !q.duel), n = live.length, j = live.indexOf(e);
    const span = Math.min(130, 420 / Math.max(1, n)), cx = lerp(W / 2, p.x, 0.35);
    e.tx = clamp(cx + (j - (n - 1) / 2) * span + rand(-45, 45), 50, W - 50);
    e.ty = rand(90, 300);
    e.wpT = rand(1.0, 1.8);
  }
  fwJink(e);
  fwSteer(e, e.tx, e.ty, 330 * F.rage, 950, dt);
  // keep their spacing
  for (const q of F.list) {
    if (q === e || q.dead || q.fs !== 'loose') continue;
    const dx = e.x - q.x, dy = e.y - q.y, d2 = dx * dx + dy * dy;
    if (d2 < 100 * 100 && d2 > 1) { const d = Math.sqrt(d2); e.vx += dx / d * 900 * dt; e.vy += dy / d * 900 * dt; }
  }
  const want = headingOf(p.x - e.x, p.y - e.y);
  e.rot = turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, want), -0.7, 0.7), 5 * dt);
  e.shotT -= dt * F.rage;
  if (e.shotT <= 0 && G.state === 'play' && p.alive && fwOn(e) && e.y < p.y - 90) {
    e.shotK++;
    const kinds = e.lead ? ['burst', 'flak', 'fan', 'missiles', 'burst'] : ['burst', 'flak', 'burst', 'missiles'];
    fwShot(e, kinds[e.shotK % kinds.length]);
    e.shotT = rand(2.3, 3.1) / G.diff;
  }
}
// (F.evade: a scene's playing and they can't be hurt; they sidestep anything
// lined up on them, quicker and sooner, so it doesn't look like they're sitting there)
function fwJink(e) {
  const ev = Game.fw.evade;
  e.jinkCD -= 1 / 60;
  if (e.jinkCD > 0) return;
  let threat = 0;
  for (const b of Game.pBullets) {
    if (b.y < e.y || b.y > e.y + 300 || b.vy >= 0) continue;
    if (Math.abs(b.x + b.vx * (b.y - e.y) / -b.vy - e.x) < (ev ? 34 : 24)) threat++;
  }
  if (threat < (ev ? 2 : 5)) return;
  const dir = e.x < 120 ? 1 : e.x > W - 120 ? -1 : (chance(0.5) ? -1 : 1);
  e.tx = clamp(e.x + dir * rand(110, 170), 50, W - 50); e.vx = dir * 330; e.wpT = rand(0.8, 1.2);
  e.jinkCD = ev ? rand(0.5, 0.8) : rand(1.6, 2.4) / Game.fw.rage;
}

// out of the screen the quickest way, to start a pass from somewhere else
function fwStage(e, dt) {
  const ex = e.exit === 'L' ? -160 : e.exit === 'R' ? W + 160 : e.x, ey = e.exit === 'L' || e.exit === 'R' ? e.y : -160;
  fwSteer(e, ex, ey, 600, 1700, dt, false);
  e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 7 * dt);
  if (e.x < -50 || e.x > W + 50 || e.y < -50) e.fs = 'ready';
}

// the wheel: round you, all of them, firing in as they go
function fwWheel(e, dt) {
  const G = Game, M = G.fw.man;
  if (!M || M.kind !== 'wheel') { e.fs = 'loose'; return; }
  const live = M.who.filter(q => !q.dead), n = live.length, j = live.indexOf(e);
  const a = M.a + j * TAU / Math.max(1, n), R = lerp(M.R0, M.R1, clamp(M.st / M.dur, 0, 1));
  const tx = clamp(M.cx + Math.cos(a) * R, 34, W - 34), ty = clamp(M.cy + Math.sin(a) * R * 0.8, 50, H - 40);
  fwSteer(e, tx, ty, 640, 1700, dt, false);
  if (e.vx * e.vx + e.vy * e.vy > 400) e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 8 * dt);
  e.shotT -= dt;
  if (e.shotT <= 0 && G.state === 'play' && fwOn(e) && dist2(e.x, e.y, G.player.x, G.player.y) > 120 * 120) {
    e.burst = 3; e.burstT = 0; e.shotT = 1.8 / G.diff;
  }
}

function fwShot(e, kind) {
  const G = Game, p = G.player;
  if (G.state !== 'play' || !p.alive || !fwOn(e)) return;
  const aim = aimFrom(e.x, e.y), c = Math.cos(e.rot), s = Math.sin(e.rot);
  if (kind === 'burst') { e.burst = 3; e.burstT = 0; }
  else if (kind === 'missiles') {
    if (e.y > p.y - 100) return;   // never into your back
    for (const k of ngpSpread([-1, 1])) launchMissile(e.x + c * 18 * k, e.y + s * 18 * k, aim + k * 0.5);
  } else if (kind === 'flak') flakShell(e.x, e.y, p.x, p.y, 300, 10);
  else if (kind === 'fan') { eFan(e.x, e.y + 14, aim, 7, 0.9, 210, SPR.bPink, 6); Sfx.eshot(); }
}
// twin aimed rounds off the wing roots, three pairs to a burst
function falconGuns(e, dt) {
  if (e.burst <= 0) return;
  e.burstT -= dt;
  if (e.burstT > 0) return;
  e.burst--; e.burstT = 0.1;
  if (Game.state !== 'play' || !Game.player.alive || !fwOn(e)) return;
  const aim = aimFrom(e.x, e.y), c = Math.cos(e.rot), s = Math.sin(e.rot);
  for (const k of [-1, 1]) eShot(e.x + c * 6 * k, e.y + s * 6 * k, aim + rand(-0.03, 0.03), 330, SPR.bRed, 6, 5);
  Sfx.eshot();
}

// the formation's moves, in turn, with a spell of free fighting between
function fwUpdate(G, dt) {
  const F = G.fw;
  if (!F) return;
  for (const w of F.warns) w.t += dt;
  F.warns = F.warns.filter(w => w.t < w.dur);
  if (F.lanes) F.lanes.t += dt;
  const live = F.list.filter(e => !e.dead);
  if (!live.length) return;
  // the floor for Three and Four's rounds: worn down this far, they pass it by
  const S = G.fwFloor || (G.fwFloor = new Set());
  S.clear();
  for (const e of live) if (e.hp <= e.mhp * FW.FLOOR + FW.WING_DMG) S.add(e);
  if (G.state !== 'play') return;
  if (!G.bossOn) return;
  // one of theirs worn down to the floor: "it's yours", and back to the slot
  for (const e of live) {
    // (not Pip on his last chase in Cloudbreak: that one plays out on its own)
    if (!e.duel || !S.has(e) || e.smoked || e.duel.state === 'last') continue;
    e.smoked = true;
    const f = e.duel, who = ovPilot(f);
    const m = G.say(who, OV_DUEL_LINES[who].floor(e.name), 'tip');
    if (m) m.still = () => !e.dead;   // (smoking: only worth saying while it's still flying)
    f.state = 'join'; e.duel = null;
  }
  if (F.man) { fwRun(G, F, dt); return; }
  F.looseT = (F.looseT || 0) + dt;
  if (F.looseT > (F.duelled ? 0.4 : 2.5)) { ovDuelAssign(G, F, live); F.duelled = true; }
  F.manT -= dt;
  if (F.manT > 0 || !G.player.alive) return;
  const n = live.length;
  const seq = n >= 3 ? ['strafe', 'wheel', 'pincer', 'hammer'] : n === 2 ? ['strafe', 'six', 'pincer', 'wheel'] : ['pincer', 'strafe', 'six'];
  fwBegin(G, F, live, seq[F.k++ % seq.length]);
}

// lanes for a strafing dive, bracketing you (one lane: right on you)
function fwLaneXs(px, n) {
  const offs = { 1: [0], 2: [-62, 62], 3: [-118, 0, 118], 4: [-176, -60, 60, 176] }[n];
  let xs = offs.map(o => px + o);
  const lo = Math.min(...xs), hi = Math.max(...xs);
  if (lo < 44) xs = xs.map(x => x + 44 - lo);
  if (hi > W - 44) xs = xs.map(x => x - (hi - (W - 44)));
  return xs;
}

function fwBegin(G, F, live, kind) {
  const p = G.player, n = live.length;
  // (for a set piece from off the screen, Three and Four chase theirs out first)
  if (kind === 'wheel') ovDuelRelease(G);
  const M = F.man = { kind, st: 0, phase: 'stage', who: live.slice(), plan: [] };
  if (kind === 'wheel') {
    M.phase = 'wheel'; M.dur = FW.WHEEL; M.a = rand(0, TAU); M.w = (F.k % 2 ? 1 : -1) * 0.9;
    M.cx = p.x; M.cy = clamp(p.y, 330, 560); M.R0 = 290; M.R1 = 185;
    live.forEach((e, j) => { e.fs = 'wheel'; e.shotT = 0.7 + j * 0.45; });
    if (!F.said.wheel) { F.said.wheel = true; G.say('tinker', "They're circling us, Lead! Don't let them box you in!", 'tip'); }
    return;
  }
  const plan = M.plan;
  const lanes = (who, at) => { const xs = fwLaneXs(at, who.length); who.forEach((e, j) => plan.push({ e, run: 'lane', x: xs[j], exit: 'T' })); };
  const sixes = who => who.forEach((e, j) => {
    const side = who.length === 1 ? (p.x < W / 2 ? 1 : -1) : (j ? 1 : -1);
    plan.push({ e, run: 'six', side, x: clamp(p.x + side * rand(100, 130), 40, W - 40), exit: 'T' });
  });
  if (kind === 'strafe') lanes(live, p.x);
  else if (kind === 'six') sixes(live);
  else if (kind === 'hammer') {
    // the two lowest come up from behind you; the rest dive from in front
    const order = live.slice().sort((a, b) => b.y - a.y);
    sixes(order.slice(0, 2)); lanes(order.slice(2), p.x);
  } else if (kind === 'pincer') {
    const a = live.slice(0, Math.ceil(n / 2)), b = live.slice(Math.ceil(n / 2));
    const y0 = clamp(p.y - rand(300, 360), 110, 380);
    a.forEach((e, j) => plan.push({ e, run: 'side', side: -1, y: y0 + j * 40, delay: j * 0.25, exit: 'L' }));
    b.forEach((e, j) => plan.push({ e, run: 'side', side: 1, y: y0 + 60 + j * 40, delay: 0.75 + j * 0.25, exit: 'R' }));
  }
  for (const q of plan) { q.e.fs = 'stage'; q.e.exit = q.exit; q.e.stream = false; }
}

function fwRun(G, F, dt) {
  const M = F.man, p = G.player;
  M.st += dt;
  const plan = M.plan.filter(q => !q.e.dead);
  if (M.kind === 'wheel') {
    M.a += M.w * dt;
    M.cx = lerp(M.cx, p.x, 1 - Math.exp(-1.2 * dt)); M.cy = lerp(M.cy, clamp(p.y, 330, 560), 1 - Math.exp(-1.2 * dt));
    if (M.st >= M.dur || !M.who.some(e => !e.dead)) fwEnd(G, F);
    return;
  }
  if (!plan.length) { fwEnd(G, F); return; }
  if (M.phase === 'stage') {
    if (plan.every(q => q.e.fs === 'ready') || M.st > 2.6) {
      // all off the screen: put each where its pass starts, and warn
      ovDuelRelease(G);
      M.phase = 'warn'; M.st = 0; M.warnDur = 0;
      const xs = [];
      for (const q of plan) {
        q.e.fs = 'ready';
        if (q.run === 'lane') { q.e.x = q.x; q.e.y = -110; xs.push(q.x); M.warnDur = Math.max(M.warnDur, FW.LANE_WARN); }
        else if (q.run === 'six') { q.e.x = q.x; q.e.y = H + 110; F.warns.push({ edge: 'B', x: q.x, t: 0, dur: FW.SIX_WARN, label: q.e.name.toUpperCase() }); M.warnDur = Math.max(M.warnDur, FW.SIX_WARN); }
        else { q.e.x = q.side < 0 ? -110 : W + 110; q.e.y = q.y; F.warns.push({ edge: q.side < 0 ? 'L' : 'R', y: q.y, t: 0, dur: FW.SIDE_WARN + q.delay, label: q.e.name.toUpperCase() }); M.warnDur = Math.max(M.warnDur, FW.SIDE_WARN); }
      }
      if (xs.length) F.lanes = { xs, t: 0, dur: M.warnDur };
      // with a pair from behind and a dive at once, both arrive together
      if (M.kind === 'hammer') { M.warnDur = FW.SIX_WARN; if (F.lanes) F.lanes.dur = FW.SIX_WARN; }
      Sfx.warn();
      if (M.kind === 'strafe' && !F.said.strafe) { F.said.strafe = true; G.say('tinker', "Strafing run! Get between the lanes!", 'tip'); }
      if ((M.kind === 'six' || M.kind === 'hammer') && !F.said.six) { F.said.six = true; G.say('tinker', "Lead, check six! They're coming up behind us!", 'tip'); }
    }
  } else if (M.phase === 'warn') {
    if (M.st >= M.warnDur) {
      M.phase = 'run'; M.st = 0;
      for (const q of plan) {
        const e = q.e;
        e.fs = 'pass'; e.pt = -(q.delay || 0); e.si = 0; e.streamT = 0; e.stream = false;
        if (q.run === 'lane') {
          const x = q.x;
          e.path = t => [x, -110 + FW.DIVE * t]; e.dur = (H + 240) / FW.DIVE; e.shots = []; e.stream = true; e.rot = Math.PI;
        } else if (q.run === 'six') {
          const P0 = [q.x, H + 110], P1 = [q.x + q.side * 12, p.y - 40], P2 = [clamp(q.x + q.side * 130, -60, W + 60), -130];
          e.path = bezPath(P0, P1, P2, 2.1); e.dur = 2.1; e.shots = [[0.56, 'flak'], [0.72, 'missiles']]; e.rot = 0;
        } else {
          const P0 = [q.side < 0 ? -110 : W + 110, q.y], P1 = [clamp(p.x, 120, W - 120), clamp(p.y - 250, 140, 470)], P2 = [q.side < 0 ? W + 110 : -110, q.y + 170];
          e.path = bezPath(P0, P1, P2, 2.5); e.dur = 2.5; e.shots = [[0.3, 'missiles'], [0.46, 'burst'], [0.62, 'flak']];
          e.rot = q.side < 0 ? Math.PI * 0.5 : Math.PI * 1.5;
        }
      }
      Sfx.flyby();
    }
  } else if (M.phase === 'run') {
    if (plan.every(q => q.e.fs === 'out') || M.st > 6) fwEnd(G, F);
  }
}

// back in over the top, into free fighting
function fwEnd(G, F) {
  const M = F.man;
  F.man = null; F.lanes = null; F.looseT = 0;
  const live = F.list.filter(e => !e.dead);
  for (const e of live) {
    if (e.fs !== 'loose' && e.fs !== 'wheel') { e.x = clamp(e.x, 80, W - 80); e.y = -80; e.vx = 0; e.vy = 220; e.rot = Math.PI; }
    e.fs = 'loose'; e.wpT = 0; e.stream = false; e.shotT = rand(0.8, 1.6);
  }
  const n = live.length;
  F.manT = (n >= 3 ? rand(2.7, 3.7) : n === 2 ? rand(2.4, 3.1) : rand(1.9, 2.4)) / F.rage;
  if (M && M.kind === 'wheel') F.manT *= 0.8;
}

function falconDown(e) {
  const G = Game, F = G.fw;
  explosion(e.x, e.y, 50); explosion(e.x + rand(-16, 16), e.y + rand(-16, 16), 30);
  G.shake(10);
  const left = F.list.filter(q => !q.dead);
  F.rage = 1 + (4 - left.length) * 0.16;
  const saker = F.list[0];
  // the one Three or Four was on: back to the slot, with a word
  let wingSaid = false;
  if (e.duel) {
    const f = e.duel, who = ovPilot(f), last = f.state === 'last';
    if (!last) f.state = 'join';
    e.duel = null;
    if (left.length && !last) { G.later(1.0, () => G.say(who, OV_DUEL_LINES[who].kill(e.name), 'tip')); wingSaid = true; }
  }
  if (e.lead) {
    // Saker punches out: a chute over the field, pinned to the ground
    G.ovChute = { x: clamp(e.x, 60, W - 60), y: clamp(e.y, 120, H - 220), vx: (e.vx || 0) * 0.3, vy: -30, t: 0, ground: true, fall: 0 };
    G.say('saker', left.length ? "I'm hit... I'm out! Falcons, finish it!" : "I'm hit. I'm out. Tell the Gyrfalcon I kept you busy, Kestrel.", 'talk');
    if (left.length) G.later(1.4, () => G.say('enemy', "Saker's out! Falcons, on me! Make them pay for that!", 'talk'));
  } else if (!saker.dead) {
    const lines = {
      3: `${e.name} is down! Falcons, close up. Fly it the way he taught us.`,
      2: "Two of us left. Very well, Kestrel. Let's see what you're really made of.",
      1: "Just me, then. Four on one, Kestrel? He said you were good. He never said you were this good.",
    };
    G.say('saker', lines[left.length], 'talk');
  } else if (!left.length) {
    G.say('enemy', 'This is ' + e.name + '... I am hit! I am going in!', 'talk');
  }
  if (left.length === 3 && !wingSaid) G.later(1.2, () => G.say('tinker', "One down, Lead! Three to go!", 'tip'));
  if (!left.length) {
    G.eBullets.length = 0;
    G.flags.fwDown = true;
    ovDuelRelease(G);
    G.later(2.0, () => ovVictory(G));
    const done = () => {
      if (G.state !== 'play') return;
      if (G.briefActive()) G.later(0.3, done); else G.onBossKilled();
    };
    G.later(2.8, done);
  }
}

// Three and Four come back up from behind before Falcon Wing arrives
function ovReturn(G) {
  const L = G.ovFlight;
  if (!L) return;
  const p = G.player, hammer = G.escorts.filter(e => e.hammer && !e.lost).length;
  for (const f of L) {
    if (f.state === 'form' || f.state === 'join') continue;
    f.state = 'join'; f.x = clamp(p.x + (f.i ? 160 : 96), 30, W - 30); f.y = H + 80 + f.i * 40; f.vx = 0; f.vy = -260; f.departAt = 0; f.foe = null;
  }
  Sfx.flyby();
  G.say('juno', hammer ? "Lead, Three and Four on your six. Hammer's home. Heard you've got company." : "Lead, Three and Four on your six. Heard you've got company.", 'brief');
  G.say('pip', "Told you we wouldn't miss it.", 'brief');
  G.say('varga', "All four of you. Good. Falcon Wing's coming home. Meet them.", 'brief');
}
// and when it's over
function ovVictory(G) {
  G.say('juno', "That's all four. Falcon Wing's grounded, Lead.", 'talk');
  G.later(2.8, () => G.say('pip', "Did you see that? Tell me somebody saw that!", 'talk'));
}

function falconDraw(ctx, e) {
  if (e.fs === 'ready' || e.fs === 'out' || (e.fs === 'pass' && e.pt < 0)) return;
  const s = SPR[e.spr];
  ctx.globalCompositeOperation = 'lighter';
  const tx = e.x - dirX(e.rot) * 34, ty = e.y - dirY(e.rot) * 34, f = rand(0.85, 1.2) * (e.fs === 'pass' || e.fs === 'stage' ? 1.25 : 1);
  ctx.drawImage(SPR.glowO.img, tx - 11 * f, ty - 11 * f, 22 * f, 22 * f);
  ctx.drawImage(SPR.glowY.img, tx - 5, ty - 5, 10, 10);
  ctx.globalCompositeOperation = 'source-over';
  const sx = airBank(e);
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.75, sx, 'white');
}

// marked lanes for a strafing dive (world space)
function fwDrawLanes(ctx, G) {
  const F = G.fw;
  if (!F || !F.lanes) return;
  const L = F.lanes, k = clamp(L.t / Math.max(0.01, L.dur), 0, 1), run = L.t >= L.dur;
  const on = Math.floor(G.t * (k > 0.6 ? 16 : 8)) % 2 === 0;
  for (const x of L.xs) {
    ctx.fillStyle = run ? 'rgba(199,91,38,0.18)' : on ? 'rgba(232,74,58,0.5)' : 'rgba(232,74,58,0.25)';
    for (let y = (G.t * 260) % 24 - 24; y < H; y += 24) { ctx.fillRect(x - 15, y, 2, 12); ctx.fillRect(x + 13, y, 2, 12); }
    if (!run) { ctx.fillStyle = on ? 'rgba(232,74,58,0.22)' : 'rgba(232,74,58,0.12)'; ctx.fillRect(x - 13, 0, 26, H); }
  }
}

// edge warnings: where each of them is about to come in (HUD space)
function fwDrawWarns(ctx, G) {
  if (G.fw) drawEdgeWarns(ctx, G, G.fw.warns);
}
// (shared: any list of { edge: 'T'|'B'|'L'|'R', x | y, t, dur, label })
function drawEdgeWarns(ctx, G, warns) {
  const top = 24, bot = LH - 20;
  for (const w of warns) {
    const on = Math.floor(G.t * 10) % 2 === 0, col = on ? PC.redHi : PC.yellow;
    let ex, ey, dir;
    if (w.edge === 'B') { ex = clamp(w.x * PX, 8, LW - 9); ey = bot - 8; dir = 0; }
    else if (w.edge === 'T') { ex = clamp(w.x * PX, 8, LW - 9); ey = top + 8; dir = Math.PI; }
    else if (w.edge === 'L') { ex = 8; ey = clamp(w.y * PX, top + 8, bot - 8); dir = Math.PI * 0.5; }
    else { ex = LW - 9; ey = clamp(w.y * PX, top + 8, bot - 8); dir = Math.PI * 1.5; }
    ctx.fillStyle = col;
    if (w.edge === 'B') ctx.fillRect(ex - 12, bot - 2, 24, 2);
    else if (w.edge === 'L') ctx.fillRect(0, ey - 12, 2, 24);
    else if (w.edge === 'R') ctx.fillRect(LW - 2, ey - 12, 2, 24);
    const dx = dirX(dir), dy = dirY(dir);
    ctx.beginPath();
    ctx.moveTo(ex + dx * 8, ey + dy * 8);
    ctx.lineTo(ex - dx * 5 - dy * 7, ey - dy * 5 + dx * 7);
    ctx.lineTo(ex - dx, ey - dy);
    ctx.lineTo(ex - dx * 5 + dy * 7, ey - dy * 5 - dx * 7);
    ctx.closePath(); ctx.fill();
    let lx = ex, ly = ey - 18, align = 'center';
    if (w.edge === 'L') { lx = ex + 10; ly = ey - 3; align = 'left'; }
    else if (w.edge === 'R') { lx = ex - 10; ly = ey - 3; align = 'right'; }
    Font.draw(ctx, w.label, lx, ly, col, { align });
    const bw = Font.width(w.label), bx = align === 'left' ? lx : align === 'right' ? lx - bw : lx - bw / 2;
    ctx.fillStyle = '#383a35'; ctx.fillRect(Math.round(bx), ly + 8, bw, 2);
    ctx.fillStyle = PC.redHi; ctx.fillRect(Math.round(bx), ly + 8, Math.round(bw * clamp(1 - w.t / w.dur, 0, 1)), 2);
  }
}

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
// Falcon Wing's jets: Gyrfalcon's airframe in the squadron's slate and gold.
// Saker's has a red spine and red-edged wingtips.
function drawFalconSpr(g, lead) {
  const metal = linGrad(g, 0, -6, 0, 22, ['#5a5c58', '#2a2c28']);
  const tip = lead ? '#e3c24e' : '#c79a2e', edge = lead ? '#8e2b26' : '#3b2d21';
  both(s => {
    polyS(g, [[4, -5], [24, 7], [29, 12], [29, 19], [22, 20], [5, 15]], s); fillStroke(g, metal, '#0b0c0a');
    polyS(g, [[4, 16], [14, 24], [15, 30], [3, 28]], s); fillStroke(g, metal, '#0b0c0a');
    polyS(g, [[3.2, -23], [10, -16.5], [10, -14.5], [3.2, -16.5]], s); fillStroke(g, metal, '#0b0c0a', 0.6);
    polyS(g, [[23.5, 6.5], [29, 12], [29, 19], [25.5, 19.4]], s); fillStroke(g, tip, edge, 0.6);
    polyS(g, [[12, 6], [17, 9.5], [12, 9], [8, 9.5]], s); g.fillStyle = tip; g.fill();
  });
  symPath(g, [[0, -35], [2.4, -29], [4.6, -20], [5.6, -7], [6.6, 5], [6.6, 20], [5.2, 28.5], [0, 29.5]]);
  fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#1a1b18', '#43453f', '#6e706a', '#3a3c37', '#141512']), '#050605', 0.9);
  both(s => { polyS(g, [[5.3, -7], [8.2, -4.5], [8.2, 6], [6.6, 6]], s); fillStroke(g, '#0e0f0d', '#050605', 0.4); });
  both(s => {
    g.beginPath(); g.moveTo(3.5 * s, 13); g.lineTo(8 * s, 27); g.strokeStyle = '#1e201c'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.moveTo(7 * s, 24.5); g.lineTo(8 * s, 27); g.strokeStyle = tip; g.lineWidth = 2.6; g.stroke();
  });
  g.fillStyle = lead ? '#b8483a' : tip; g.fillRect(-0.9, -30, 1.8, 58);
  canopy(g, 0, -17, 3.1, 7.4, ['#efb055', '#5a2116']);
  both(s => { g.beginPath(); g.arc(2.7 * s, 28.3, 2.2, 0, TAU); fillStroke(g, '#0e0f0d', '#050605', 0.5); });
}
// Kestrel Three and Four: Shrikes in the element's colours
function drawKestrelShrike(g, col, dark) {
  drawShrike(g);
  both(s => {
    polyS(g, [[21.5, 7.6], [27, 11], [28, 18], [24.5, 18.4]], s); fillStroke(g, col, dark, 0.5);
    g.beginPath(); g.arc(15 * s, 11.5, 1.4, 0, TAU); g.fillStyle = col; g.fill();
  });
  polyS(g, [[-3.2, 21], [3.2, 21], [3.6, 23.6], [-3.6, 23.6]]); g.fillStyle = col; g.fill();
}
function buildOvertureSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.falcon = P(62, 70, g => drawFalconSpr(g, false));
  SPR.falconLead = P(62, 70, g => drawFalconSpr(g, true));
  SPR.k3 = P(60, 68, g => drawKestrelShrike(g, '#8fb8c9', '#2c444c'));
  SPR.k4 = P(60, 68, g => drawKestrelShrike(g, '#e3c24e', '#5c4330'));
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function overtureInit(G) {
  G.fw = null; G.ovStream = []; G.ovBombs = []; G.ovChute = null; G.ovBarT = 0; G.ovStreamT = 0.2;
  act4Init(G);
  wingInit(G);
  // (she can't be knocked out of this one)
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.4);
  G.fwFloor = new Set(); G.ovDuelShots = [];
  for (const o of G.ground) if (o.dug) { const r = o.def.r || Math.max(...o.def.rect); Terrain.decal(o.x, o.d, r + 12, decalRevet(r)); }
  ovFlightInit(G);
}

function overtureUpdate(G, dt) {
  act4Update(G, dt);
  ovBarrage(G, dt);
  ovStreamTick(G, dt);
  ovFlightTick(G, dt);
  ovHammerTick(G, dt);
  fwUpdate(G, dt);
  ovDuelShotsTick(G, dt);
  if (G.ovChute && !tickPilotChute(G.ovChute, dt)) G.ovChute = null;
  // the bot reads these: a strafing lane is dangerous from its warning on
  const F = G.fw;
  if (F && F.lanes) for (const x of F.lanes.xs) G.hazards.push({ lane: true, x, y: 0, ang: Math.PI, hw: 30 });
}

// debug jumps: the flight and the bombers where they'd be
function overtureJumped(G, d) {
  G.escorts = G.escorts.filter(e => !e.hammer);
  G.flags.ovHammer = false; G.flags.ovDrop = false;
  G.ovStream = [];
  if (d > OV.HAMMER + 200 && d < OV.DROP - 300) ovHammerIn(G);
  if (d >= OV.DROP) {
    G.flags.ovHammer = true; G.flags.ovDrop = true;
    for (const f of G.ovFlight || []) f.state = 'gone';
  }
}

function overtureStartBoss(G) {
  G.targetScroll = 0;
  G.engageWhen(() => G.fw && G.fw.list.length === 4 && G.fw.list.every(e => e.dead || e.fs !== 'enter'));
  // Three and Four first; Falcon Wing once they've had their say
  ovReturn(G);
  const go = () => {
    if (G.briefActive()) { G.later(0.3, go); return; }
    G.showBanner('WARNING', 'Falcon Wing inbound', 3.5, PC.redHi);
    G.say('saker', "Kestrel flight. Four of you, four of us. The Gyrfalcon would have liked to be here.", 'brief');
    G.later(2.0, () => fwArrive(G));
    G.later(4.2, () => G.say('tinker', "Four of them, Lead! Gyrfalcon isn't with them!", 'talk'));
    loopWaves(G, [
      { type: 'transport', x: 160, drop: 'ammoMain', escorts: true }, { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'cross', left: true, n: 5 },
      { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true }, { type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'uturn', left: false, n: 5 },
    ], 11, () => G.fw && G.fw.list.some(e => !e.dead), 14);
  };
  G.later(1.0, go);
}

function overtureBar(G) {
  const F = G.fw;
  if (!F || !F.list.length) return null;
  const live = F.list.filter(e => !e.dead);
  if (!live.length) return null;
  const hp = live.reduce((s, e) => s + Math.max(0, e.hp), 0);
  return ['FALCON WING', hp / F.total, live.length + ' LEFT'];
}

function overtureDrawGround(ctx, G) {
  ovDrawBombs(ctx, G);
}
function overtureDrawSky(ctx, G) {
  ovDrawStream(ctx, G);
  ovDrawFlight(ctx, G, true);
}
function overtureDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  fwDrawLanes(ctx, G);
  ovDrawFlight(ctx, G, false);
  ovDrawDuelShots(ctx, G);
  if (G.ovChute) drawPilotChute(ctx, G.ovChute);
}
function overtureDrawHud(ctx, G) {
  fwDrawWarns(ctx, G);
}
