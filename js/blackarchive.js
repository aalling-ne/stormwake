'use strict';
// ---------------------------------------------------------------------------
// Operation Black Archive (Act IV, mission 21, the act's first): the Bureau's
// vault under the Grauwald hills north of Vossberg, where everything Aurora
// built waits for a train north. Dr. Sand rides with Holm's convoy up the
// valley road to take it before the Bureau can destroy it. Tinker flies again.
//
// The road: warded tanks (their own shields), ward projector trucks (a
// shield over everything near them), guns that lay on the convoy, and at
// the gate the first lances, laser batteries that draw a line before they
// burn. Mid-way, in two quiet stretches, Harrow relays news from the south:
// Greywater is under air attack, Petrel squadron is gone, and Command wants
// to know if Kestrel can be spared. Varga says no.
// Boss: the Furies, three Aurora drone interceptors launched from the vault.
// They take turns diving on the convoy parked at the gate: each lines up
// over a vehicle and draws a beam down on it. Hurt one enough while it
// aims and it breaks off. Two together lay crossing lines on you.
// Lose Sand's truck and the mission is lost.
// ---------------------------------------------------------------------------

const BA = {
  CONVOY: 900,                    // the convoy rolls in from below once the briefing's done
  GRAU: 2600, NEWS1: 6600, VALLEY: 7400, NEWS2: 9900, GATE0: 12200,
  BOSS: 15600,
  TRUCK_HP: 70, TANK_HP: 100, SAND_HP: 200,
  FURY_HP: 440,
};
BA.GATE = BA.BOSS + 240;          // where the convoy parks (screen y ≈ 640 once the ground stops)
BA.VAULT = BA.BOSS + 690;         // the vault doors (screen y ≈ 200)
BA.GEN_END = BA.VAULT + 900;
const BA_STOPS = [[-1e9, [88, 90, 84]], [BA.GRAU, [80, 86, 78]], [BA.GATE0, [90, 92, 88]], [1e9, [92, 94, 90]]];

// what a gun map can't move: the ward trucks, the guns that lay on the convoy, the lances
const BA_CLUSTERS = [[460, 2800], [130, 4050], [460, 5800], [140, 8850], [470, 13250], [130, 15200]];
const BA_LAYERS = [[3650, -1], [5400, 1], [8750, 1], [13100, -1], [14700, 1]];
const BA_LANCES = [[120, 13750], [480, 14150], [140, 14600], [470, 14950]];
const baLayerX = (m, d, side) => clamp(m.roadX(d) + side * 62, 40, W - 40);
const BA_FACE = BA.VAULT + 24;       // the foot of the vault's wall

function generateArchive(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0xa7c41e05, stops: BA_STOPS, end: BA.GEN_END, shade: shadeArchive, paint: paintArchive,
    road: { x: 300, amp: 70, to: BA.GATE + 40 },
    cover: d => 0.68 + 0.07 * smooth(2200, 3200, d) - 0.08 * smooth(7200, 7700, d) + 0.13 * smooth(11200, 13000, d),
    wood: d => 0.24 + 0.5 * smooth(2500, 2900, d) - 0.44 * smooth(6900, 7500, d) + 0.34 * smooth(9900, 10500, d) - 0.2 * smooth(12000, 12500, d),
  }), { prop, patch, link } = T, road = d => m.roadX(d), A = d => Math.atan2(m.roadDX(d), 1);
  for (const [x, d] of BA_CLUSTERS) m.keep(x, d, 36);
  for (const [d, s] of BA_LAYERS) m.keep(baLayerX(m, d, s), d, 24);
  for (const [x, d] of BA_LANCES) m.keep(x, d, 30);
  // the cliff the vault is cut into: sheer behind the portal, reaching forward either side
  m.ridgeS = x => { const a = Math.abs(x - 300); return BA_FACE + 12 - 92 * smooth(135, 290, a) + (9 * Math.sin(x * 0.03 + m.p1) + 6 * Math.sin(x * 0.08 + m.p2)) * smooth(118, 150, a); };
  m.ridgeN = x => BA_FACE + 420 + 24 * Math.sin(x * 0.012 + m.p2);
  m.hilly = (x, d, r) => d > m.ridgeS(x) - 16 - r && d < m.ridgeN(x) + r;

  // ---- the Steinach, and the bridge the convoy crosses it by ----
  const S = BA.VALLEY + 900;
  m.brooks.push({ at: x => S + 26 * Math.sin(x * 0.011 + m.p1) + 9 * Math.sin(x * 0.031), hw: 26 });
  { const bx = road(S), bd = m.brooks[0].at(bx); prop('roadbridge', 84, A(bd), road(bd), bd, 30); m.roadGap = (x, d) => Math.abs(d - bd) < 36 && Math.abs(x - road(d)) < 13; }

  // ---- the gate: walls of teeth, a wired camp, the apron and the vault ----
  const G0 = BA.GATE0;
  for (const d of [G0 + 40, G0 + 1010, G0 + 2300]) for (let k = 0; k < 2; k++) for (let x = 12 + k * 13; x < W; x += 26) if (Math.abs(x - road(d)) > 44 && T.isFree(x, d + k * 22, 10)) prop('tooth', 0, 0, x, d + k * 22, 9);
  for (const [d, s] of [[G0 + 84, -1], [G0 + 90, 1], [G0 + 1060, 1], [G0 + 2350, -1]]) { const x = road(d) + s * 58; if (T.isFree(x, d, 20)) { prop('pillbox', R.int(0, 5), 0, x, d, 21); link('dirt', 8, x, d - 16, road(d - 16), d - 16); } }
  patch('concrete', 392, 560, G0 + 400, G0 + 700, { c: 5, n: 3, seed: 4 }); link('road', 14, 400, G0 + 550, road(G0 + 550), G0 + 550);
  for (const [k, v, x, d, w, l] of [['bunkhut', 1, 420, 450, 11, 30], ['bunkhut', 3, 462, 450, 11, 30], ['bunkhut', 5, 504, 450, 11, 30], ['office', 1, 536, 540, 14, 27], ['hut', 1, 420, 640, 13, 22], ['lorry', 2, 460, 620, 6, 13], ['lorry', 0, 478, 622, 6, 13], ['crates', 4, 504, 650, 10, 10], ['bowser', 1, 440, 556, 6, 14]]) T.build(k, v, 0, x, G0 + d, w, l, -4);
  patch('concrete', 104, 496, BA.GATE - 96, BA.GATE + 66, { c: 7, n: 3, seed: 7 });
  patch('concrete', 208, 392, BA.GATE + 40, BA.VAULT - 120, { c: 4, n: 3, seed: 3 });
  patch('concrete', 160, 440, BA.VAULT - 150, BA_FACE + 8, { c: 6, n: 2, seed: 2 });
  prop('vault', 0, 0, 300, BA_FACE);
  for (const s of [-1, 1]) for (const [k, v, x, d, r] of [['crates', 3, 164, -70, 10], ['lampmast', 0, 148, -112, 4], ['lampmast', 0, 148, -10, 4], ['pillbox', 2, 196, -40, 20], ['bunkhut', 1, 214, -230, 30], ['lampmast', 0, 206, -470, 4], ['crates', 6, 220, -400, 10]]) prop(k, v + (s > 0 ? 1 : 0), 0, 300 + s * x, BA.VAULT + d, r);

  m.roads[0].d1 = BA.GATE - 92;

  // ---- Hohenbrücke: chalets along the road, and the fields round them ----
  northVillage(m, R, T, { v0: 320, v1: 1560, kinds: ['chalet', 'chalet', 'cabin'], church: { s: 1, v: 760 } });
  const dry = (x, d, r) => m.open(x, d, r - 2);
  const grid = (a, b, gaps) => [-1, 1].map(s => parcelGrid(R, { x: road, s, d0: a, d1: b, u0: 19, n: 3, gaps, type: (v, c, prev, t) => winterCrop(R, t) }));
  m.grids = [...grid(-120, 2460, [[300, 1580]]), ...grid(BA.VALLEY + 60, S - 60), ...grid(S + 70, 9760, [[8960, 9560]])];
  const n0 = m.props.length;
  dressParcels(m, R, m.grids, (x, d, r) => !dry(x, d, r)); winterProps(m, R, n0);
  northVillage(m, R, T, { v0: 9000, v1: 9500, kinds: ['chalet', 'barn'], back: 0.2 });
  for (const [x, d] of [[470, 7700], [110, 7780], [500, 8560], [90, 8420]]) if (m.open(x, d, 26)) { prop('barn', R.int(0, 3), R.pick([0, Math.PI / 2]), x, d, 28); patch('yard', x - 36, x + 36, d - 36, d + 34, { c: 14, n: 12 }); if (m.open(x + 42, d + 6, 10)) prop('haystack', 0, 0, x + 42, d + 6, 10); link('dirt', 8, x, d - 26, road(d - 26), d - 26); }

  // the road stays clear for the convoy; the gate apron and the vault for the fight
  m.reserve = (x, d, r) => (d > BA.CONVOY - 200 && d < BA.GATE && Math.abs(x - road(d)) < 34 + r) || (d > BA.GATE - 120 && d < BA_FACE && Math.abs(x - 300) < 240 + r);

  // ---- the Grauwald: rides cut off the road, timber stacked along them, crags ----
  for (let d = 2900; d < BA.VALLEY - 200; d += R.range(380, 620)) {
    const s = R.pick([-1, 1]), x1 = s < 0 ? -40 : W + 40, x0 = road(d), mid = lerp(x0, x1, 0.5), e = d + R.range(-60, 90); if (m.solid.some(q => segDist({ ax: x0, ad: d, bx: mid, bd: e }, q.x, q.d) < q.r + 10)) continue;
    link('dirt', 9, x0, d, mid, e); link('dirt', 9, mid, e, x1, e + R.range(-40, 60));
    for (let k = 0; k < 4; k++) { const x = lerp(x0, mid, R.range(0.35, 1.2)), q = e + R.pick([-1, 1]) * R.range(20, 30); if (m.open(x, q, 14) && Math.abs(x - road(q)) > 50) prop('logs', R.int(0, 5), R.range(-0.2, 0.2), x, q, 16); }
    if (R.chance(0.6)) { const x = lerp(x0, mid, 0.8), q = e - 46; if (m.open(x, q, 18)) { prop(R.pick(['hide', 'hut', 'chalet']), 1, 0, x, q, 20); } }
  }
  northCrags(m, R, T, BA.GRAU + 200, BA.VALLEY - 100, [190, 330], [28, 56], 170);
  northCrags(m, R, T, 9900, G0 - 100, [130, 240], [32, 62], 200); northCrags(m, R, T, G0 + 160, BA.GATE - 260, [240, 380], [26, 44], 130);
  northPoles(m, T, 40, BA.GATE - 200);
  northWoods(m, R, T, -20, BA.GEN_END, { white: 0.72, mix: 0.08 });
  return northDone(m, T);
}

function* shadeArchive(c) {
  yield* northShade(c, { relief: { max: 128, ridge: { d0: BA_FACE - 130, d1: BA_FACE + 470, high: 126, cut: 120 } } });
}

function paintArchive(g, c) {
  const { m, d0, d1, near } = c, YEL = 'rgba(199,154,46,0.85)', V = BA.VAULT;
  const line = (col, w, pts, dash) => { g.save(); if (dash) g.setLineDash(dash); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, d], i) => (i ? g.lineTo(x, -d) : g.moveTo(x, -d))); g.stroke(); g.restore(); };
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 110, m.roadGap ? d => m.roadGap(m.roadX(d), d) : undefined);
  if (near(BA.GATE, 120)) { line(YEL, 2, [[112, BA.GATE - 88], [488, BA.GATE - 88], [488, BA.GATE + 58], [112, BA.GATE + 58], [112, BA.GATE - 88]]); for (const x of BA_PARK) line('rgba(211,203,180,0.6)', 2, [[x - 24, BA.GATE - 40], [x - 24, BA.GATE + 44]]); }
  if (d1 > V - 330 && d0 < V + 40) {
    // the launch rails out onto the apron: sleepers, a slot, two rails
    for (const x of FURY_DOORS) {
      g.fillStyle = 'rgba(56,58,53,0.9)'; g.fillRect(x - 9, -BA_FACE, 18, 142);
      g.fillStyle = '#5c5d55'; for (let y = 2; y < 138; y += 8) g.fillRect(x - 11, -BA_FACE + y, 22, 3);
      g.fillStyle = '#1b1d1a'; g.fillRect(x - 2, -BA_FACE, 4, 138);
      g.fillStyle = '#a09c8d'; for (const s of [-6, 5]) g.fillRect(x + s, -BA_FACE, 2, 140);
      g.fillStyle = '#c79a2e'; g.fillRect(x - 11, -BA_FACE + 138, 22, 4);
    }
    line(YEL, 2, [[220, V - 300], [220, V - 130]], [14, 10]); line(YEL, 2, [[380, V - 300], [380, V - 130]], [14, 10]);
  }
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// the vault: a concrete wall let into the cliff, a hole for its doors (x 222 to
// 378, drawn live between the foot of the wall and 34 above it)
KIT.vault = function () {
  const r = new Relief(300, 70, { noShadow: true }), HI = 34 / TILT, dirt = (u, z) => (Noise.at(u / 1.6 + 40, z / 7) - 0.5) * 0.5 - Math.max(0, Noise.at(u * 1.4, 3) - 0.6) * 0.7, jt = (u, z) => ((z * TILT) % 9 < 1 ? -0.16 : 0) + ((u + 300) % 19 < 1 ? -0.12 : 0);
  const face = (u, z) => {
    const a = Math.abs(u);
    if (a < 78 && z < HI) return [15, 15, 13];
    if (a < 85 && z < HI + 17) return ((u + z * TILT + 300) % 12) < 6 ? [186, 146, 52] : [38, 37, 33];
    if (z > 108 && z < 114 && a < 100) return [142, 43, 38];
    if (z > 118 && z < 128 && ((a + 6) % 30) < 6) return [250, 226, 160];
    return jt(u, z) + dirt(u, z);
  };
  const snow = (x, y) => (Noise.at(x / 1.2 + 9, y * 2) > 0.34 ? [214, 220, 218] : 0);
  r.box(0, -9, 232, 18, 134, { top: MAT.concrete, wall: MAT.concrete, tone: snow, face });
  for (const s of [-1, 1]) {
    r.box(s * 98, -5, 17, 24, 152, { top: MAT.concrete, wall: MAT.concrete, tone: snow, face: (u, z) => (Math.abs(u) < 3 && z > 60 && z < 96 ? [16, 16, 14] : jt(u, z) + dirt(u + s * 60, z) + 0.06) });
    r.box(s * 121, -7, 15, 14, 108, { top: MAT.concrete, wall: MAT.concrete, tone: snow, face: (u, z) => jt(u, z) + dirt(u, z) });
    r.cyl(s * 48, -10, 8, 146, { top: MAT.steel, wall: MAT.steel, tone: (x, y) => ((x + 40) % 4 < 1.6 ? -0.5 : 0) });
    r.box(s * 90, 9, 8, 6, 14, { top: MAT.redPaint, wall: MAT.concrete });
  }
  r.box(0, -12, 26, 12, 150, { top: MAT.steel, wall: MAT.concrete, tone: snow, face: windows(7, 138, 145, { w: 4 }) });
  return r;
};

// ---------------------------------------------------------------------------
// A gun beside the road that lays on the convoy as it passes (two shells).
const BA_LAYER = Object.assign({}, GROUND_TYPES.htank, { update: updateBaLayer });
function updateBaLayer(o, dt) {
  const G = Game;
  if (!o.laid && G.state === 'play' && o.sy > 60 && o.sy < 380) {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] });
    if (t && t.mode === 'drive') { o.laid = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.2, dur: 3.6 }); o.laidOn = t; }
  }
  if (o.laid && !o.laid.done && friendAlive(o.laidOn)) {
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(o.laidOn.x - o.sx, o.laidOn.y - o.sy), 1.6 * dt);
    return false;
  }
  return true;
}

function placeArchive(m, seed) {
  const R = makeRng(seed ^ 0xa7c4eed5);
  const { add, reserve, digIn, finish } = groundPlacer(m), fix = (x, d, r) => { reserve(x, d, r); m.clearSoft(x, d, r); };
  const guns = L => L.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-14, 14), opts || {}));
  const column = (d0, kinds, speed = 15) => kinds.forEach((k, i) => add(k, 0, d0 + i * 56, { road: true, dir: -1, speed, lane: i % 2 ? 7 : -7, tag: k === 'wtank' || k === 'aegis' ? 'wards' : undefined }));
  // a ward projector and what it covers
  const cluster = (x, d, kinds) => {
    add('aegis', x, d, { tag: 'wards', rot: Math.PI }); fix(x, d, 30);
    kinds.forEach(([k, dx, dd]) => digIn(k, x + dx, d + dd, { tag: k === 'wtank' ? 'wards' : undefined, rot: Math.PI, trot: Math.PI }));
  };
  const layer = (d, side) => { const x = baLayerX(m, d, side); add('htank', x, d, { def: BA_LAYER, rot: Math.PI, trot: Math.PI }); fix(x, d, 20); };

  // (nothing that shoots while the opening briefs play: no guns below 2000,
  // none from 7300 to 8100 or 10000 to 11200 while Harrow's news comes in)
  // --- the Hohenbrücke road: first wards
  guns([['aa', 110, 2000], ['flak', 490, 2100], ['wtank', 150, 2300, { tag: 'wards', rot: Math.PI }], ['aa', 470, 2500]]);
  cluster(460, 2800, [['tank', -40, 30], ['aa', 40, 50]]);
  // --- the Grauwald
  guns([['sam', 100, 3150], ['wtank', 480, 3350, { tag: 'wards', rot: Math.PI }], ['flak', 120, 3550], ['aa', 500, 3750]]);
  layer(3650, -1);
  cluster(130, 4050, [['wtank', 30, 40], ['flak', -20, -40]]);
  guns([['aa', 480, 4300], ['ripsaw', 470, 4650], ['sam', 110, 4900], ['wtank', 490, 5150, { tag: 'wards', rot: Math.PI }]]);
  column(4500, ['wtank', 'aegis', 'tank', 'htank']);
  layer(5400, 1);
  cluster(460, 5800, [['flak', -40, 20], ['wtank', 30, 50], ['aa', -10, -50]]);
  guns([['aa', 110, 6150]]);
  // --- the Steinach valley (between Harrow's two calls)
  guns([['flak', 480, 7950], ['wtank', 120, 8100, { tag: 'wards', rot: Math.PI }], ['sam', 490, 8350], ['aa', 110, 8600]]);
  cluster(140, 8850, [['htank', 30, 40], ['flak', -20, -40]]);
  layer(8750, 1);
  guns([['aa', 480, 9150], ['ripsaw', 120, 9300]]);
  // --- the climb to the gate
  guns([['aa', 480, 12400], ['wtank', 110, 12550, { tag: 'wards', rot: Math.PI }], ['flak', 490, 12750], ['sam', 100, 12950]]);
  column(12700, ['wtank', 'aegis', 'htank', 'wtank']);
  cluster(470, 13250, [['wtank', -30, 40], ['aa', 30, -30]]);
  guns([['ripsaw', 110, 13350], ['flak', 300, 13550]]);
  layer(13100, -1);
  // the first lances, guarding the gate
  for (const [x, d] of BA_LANCES) { add('lance', x, d, { tag: 'lances' }); fix(x, d, 26); }
  guns([['flak', 460, 13900], ['aa', 130, 14300], ['wtank', 470, 14450, { tag: 'wards', rot: Math.PI }], ['sam', 480, 14750]]);
  cluster(130, 15200, [['wtank', 40, 30], ['flak', -10, -50]]);
  layer(14700, 1);
  return finish();
}

// ---------------------------------------------------------------------------
function archiveScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Black Archive is go. Holm's convoy has Dr. Sand aboard, and it's on the valley road for the vault. Keep that road clear.");
  brief(40, 'sand', "Everything Aurora has built is in that vault, waiting for a train north. If they can't move it, they'll destroy it. Please hurry.");
  chat(1300, 'tinker', "And I'm back on your wing, Lead. Bram built my new jet out of Bureau crates. If it starts glowing, tell me.");
  fn(BA.CONVOY, G => baSpawnConvoy(G));
  wave(1250, { type: 'cross', left: true, n: 5 });
  wave(1600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  fn(1950, G => G.say('tinker', "Lead, that tank's wearing some kind of shield! Your rounds are burning it down. Keep at it, it comes back if you let up.", 'tip'));
  wave(2050, { type: 'sabre', xs: [180, 420] });
  fn(2400, G => G.say('sand', "The truck with the ring on its mast is a ward projector. It shields everything near it. Kill the truck first!", 'tip'));

  // the Grauwald
  wave(2700, { type: 'uturn', left: false, n: 6 });
  wave(3000, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  chat(3200, 'enemy', 'Grauwald post to Archive: Republic column on the valley road, with air cover. They are coming for the vault.');
  wave(3450, { type: 'cross', left: false, n: 6 });
  wave(3800, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4100, { type: 'sabre', xs: [150, 300, 450] });
  wave(4450, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(4800, { type: 'vulture', xs: [300] });
  wave(5100, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(5400, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  wave(5750, { type: 'uturn', left: true, n: 6 });
  chat(6000, 'enemy', 'Archive to all posts: hold the valley! The trains need two more hours!');

  // news from the south (a lull)
  brief(BA.NEWS1, 'control', "Kestrel, Harrow Control, relaying for Major Varga. Greywater is under air attack. Petrel squadron is up to meet it.");
  chat(BA.NEWS1 + 500, 'control', "...Greywater, Harrow, say again? All four? ...Kestrel, we've lost contact with Petrel squadron. All four aircraft.");
  chat(BA.NEWS1 + 640, 'tinker', "Petrel. That was Pip's squadron, Lead. Two weeks ago he'd have been up there with them.");

  // the Steinach valley
  wave(7700, { type: 'sabre', xs: [180, 420] });
  wave(7950, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8250, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(8550, { type: 'cross', left: true, n: 6 });
  wave(8850, { type: 'vulture', xs: [180, 420] });
  wave(9200, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(9500, { type: 'kite', xs: [200, 400] });
  brief(BA.NEWS2, 'varga', "Kestrel, Varga. One fighter took Petrel apart. Greywater says it hit them with lasers, and drones came in ahead of it.");
  brief(BA.NEWS2 + 10, 'tinker', "One fighter... Lead, that's Gyrfalcon. That's where Nordheim sent him.");
  brief(BA.NEWS2 + 20, 'control', "Kestrel, Command is asking whether you can be spared for the south.");
  brief(BA.NEWS2 + 30, 'varga', "Not today. Whatever he's flying came out of a vault like this one. Get Sand inside, Kestrel.");

  // the climb to the gate
  wave(11500, { type: 'cross', left: false, n: 6 });
  wave(11800, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(12150, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(12450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(12600, { type: 'kite', xs: [160, 440] });
  wave(12750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  fn(13250, G => G.say('sand', "Lances ahead! Laser batteries. They draw a line before they fire. Stay out of it, and kill them while they aim!", 'tip'));
  wave(13450, { type: 'uturn', left: true, n: 6 });
  wave(13750, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 440] });
  fn(14050, G => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] }); if (t) strikeBomber('raven', t, { dmg: STRIKE_KILL, speed: 135, air: { hp: 80 } }); });
  wave(14300, { type: 'sabre', xs: [180, 420] });
  wave(14450, { type: 'kite', xs: [150, 300, 450], gap: 0.8 });
  wave(14600, { type: 'vulture', xs: [300] });
  chat(14750, 'enemy', 'Archive to Nordheim: the column is at the gate. We cannot hold. Request permission to release the Furies.');
  chat(15200, 'enemy', 'Nordheim to Archive. Granted. Leave nothing for them.');
  S.push({ d: BA.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const ARCHIVE_OBJECTIVES = [
  { id: 'convoy', label: "Get Holm's convoy to the vault", bonus: 450, protect: true, total: 4, need: 3, hud: 'CONVOY' },
  { id: 'wards', label: 'Break the warded armor', bonus: 400, frac: 0.6 },
  { id: 'lances', label: 'Knock out the lances at the gate', bonus: 250, frac: 0.75 },
];
const ARCHIVE_ZONES = [
  [0, 'The Hohenbrücke road'], [BA.GRAU, 'The Grauwald'], [BA.VALLEY, 'The Steinach valley'], [BA.GATE0, 'The Archive gate'], [BA.BOSS - 100, 'The Black Archive'],
];

// ---------------------------------------------------------------------------
// Holm's convoy: two tanks and two trucks, with Sand's truck in the middle.
// It drives up the road holding the lower middle of your screen, and at the
// gate pulls off onto the apron in a line.
// ---------------------------------------------------------------------------
const BA_ORDER = [['rtank', 'convoy'], ['rtruck', 'convoy'], ['sand', 'sand'], ['rtruck', 'convoy'], ['rtank', 'convoy']];
const BA_PARK = [150, 225, 300, 375, 450];

function baSpawnConvoy(G) {
  if (G.baConvoy) return;
  const C = G.baConvoy = { anchor: G.rcam - 60, v: SCROLL_SPEED, parked: false, list: [] };
  BA_ORDER.forEach(([k, tag], i) => {
    const hp = k === 'sand' ? BA.SAND_HP : k === 'rtank' ? BA.TANK_HP : BA.TRUCK_HP;
    const e = {
      escort: true, conv: true, kind: k, tag, hp, max: hp, i, offD: -i * 54, lane: i % 2 ? 6 : -6,
      x: 300, y: H + 60, sx: 300, sy: H + 60, d: C.anchor - i * 54, rot: 0, aim: 0, lift: 0, t: 0, flash: 0, smokeT: 0,
      dead: false, leaving: false, mode: 'drive', beamR: 14,
      spr: k === 'rtank' ? 'rtank' : k === 'sand' ? 'baSandTruck' : 'rtruck', update: updateBaVehicle, draw: drawBaVehicle,
    };
    C.list.push(e); G.escorts.push(e);
  });
  const look = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.4, look); return; }
    G.say('tinker', "There's the convoy, Lead, coming up behind us. Sand's in the middle truck, the one with the pennant.", 'tip');
  };
  G.later(2, look);
}

function updateBaConvoy(G, dt) {
  const C = G.baConvoy;
  if (!C) return;
  if (!C.parked) {
    // hold the convoy's middle about 560 down your screen, never faster than it can go
    const midY = groundY(C.anchor - 108);
    const want = clamp(G.scroll + (midY - 560) * 0.6, 0, 150);
    C.v = approach(C.v, want, 60, dt);
    C.anchor += C.v * dt;
    if (C.anchor >= BA.GATE) { C.anchor = BA.GATE; C.parked = true; baParked(G); }
  }
}

function updateBaVehicle(e, dt) {
  const G = Game, m = G.map, C = G.baConvoy;
  if (e.mode === 'drive') {
    e.d = C.anchor + e.offD;
    e.x = m.roadX(e.d) + e.lane;
    e.rot = headingOf(m.roadDX(e.d), -1);
    if (C.parked) { e.mode = 'park'; e.p0 = [e.x, e.d]; e.pt = 0; }
  } else if (e.mode === 'park') {
    // off the road onto the apron, into a line abreast
    e.pt = Math.min(1, e.pt + dt / 2.4);
    const u = easeOutCubic(e.pt), tx = BA_PARK[e.i], td = BA.GATE + 10;
    const nx = lerp(e.p0[0], tx, u), nd = lerp(e.p0[1], td, u);
    if (e.pt < 1) e.rot = turnToward(e.rot, headingOf(nx - e.x, -(nd - e.d) - 0.01), 6 * dt);
    else e.rot = turnToward(e.rot, 0, 3 * dt);
    e.x = nx; e.d = nd;
  }
  e.y = groundY(e.d); e.sx = e.x; e.sy = e.y;
  e.aim = turnToward(e.aim, 0, 2 * dt);
  if (e.mode === 'drive' && chance(dt * 5)) FX.add({ kind: 'smoke', x: e.x - dirX(e.rot) * 14, y: e.y - dirY(e.rot) * 14, size: 3, grow: 9, life: 0.7, alpha: 0.25, ground: true, layer: 'ground' });
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.06 : 0.14; smokePuff(e.x + rand(-4, 4), e.y + rand(-4, 4), rand(4, 7), { alpha: 0.5 }); }
  }
}

function drawBaVehicle(ctx, e) {
  const s = SPR[e.spr];
  drawSpr(ctx, s, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.7, 1, 'white');
  if (e.kind === 'rtank') drawSpr(ctx, SPR.rtankTurret, e.x, e.y, e.rot + e.aim);
  if (e.kind === 'sand') {
    // her pennant: Republic yellow, streaming back off the cab
    const ax = e.x + dirX(e.rot) * 10, ay = e.y + dirY(e.rot) * 10, bx = -dirX(e.rot), by = -dirY(e.rot), w = Math.sin(Game.t * 12) * 2;
    ctx.fillStyle = PC.yellow;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + bx * 12 + by * w, ay + by * 12 - bx * w); ctx.lineTo(ax + by * 4, ay - bx * 4); ctx.closePath(); ctx.fill();
  }
}

// at the gate: everyone who made it counts
function baParked(G) {
  G.say('sefa', "Kestrel, Dunmore. We've got the gate. Holm's men are setting charges on the vault doors.", 'brief');
}

// ---------------------------------------------------------------------------
// The Furies: three Aurora drone interceptors
// ---------------------------------------------------------------------------
AIR_TYPES.fury = {
  spr: 'fury', hp: BA.FURY_HP, r: 18, score: 6000, credits: 900, size: 40, noFire: true, bossAir: true, bumpDmg: 14, onDamage: furyDamage, onKill: furyDown,
  hull: [[0, -28], [6, -14], [28, 2], [28, 7], [12, 8], [10, 20], [0, 18]],
};
const FURY = { AIM: 1.9, LOCK: 0.3, FIRE: 0.45, HW: 8, BREAK: 45, PINCER: 1.2 };
const FURY_DOORS = [250, 300, 350];

function spawnFuries(G) {
  const F = G.furies = { list: [], t: 0, atkT: 3.0, diveT: 7.0, rage: 1, k: 0 };
  FURY_DOORS.forEach((x, i) => {
    const e = spawnAir('fury', () => [x, groundY(BA.VAULT) + 30], {
      ai: furyAI, draw: drawFury, fs: 'launch', st: -i * 0.7, lift: 0, vx: 0, vy: 0, tx: x, ty: 200, wpT: 0,
      la: Math.PI, rot: Math.PI, bank: 0, invuln: true, boltT: rand(1, 2), i, shadowOff: [6, 10],
    });
    e.x = x; e.y = groundY(BA.VAULT) + 30;
    F.list.push(e);
  });
}

function furyPickSpot(e) {
  const p = Game.player;
  e.tx = clamp(p.x + rand(-220, 220), 60, W - 60);
  e.ty = rand(100, 300);
  e.wpT = rand(1.1, 2.0);
}

function furyAI(e, dt) {
  const G = Game, F = G.furies, p = G.player;
  e.st += dt;
  if (e.fs === 'launch') {
    // out of the vault doors along the rails, lifting off as it goes
    if (e.st < 0) return;
    e.lift = Math.min(1, e.st / 1.6);
    e.y = groundY(BA.VAULT) + 30 + e.lift * 70;
    if (e.st > 1.6) { e.fs = 'climb'; e.st = 0; e.ty = 150 + e.i * 30; e.tx = [140, 300, 460][e.i]; }
    return;
  }
  e.lift = 1;
  if (e.fs === 'climb') {
    furySteer(e, e.tx, e.ty, 260, 700, dt);
    if (e.st > 1.4) { e.fs = 'fight'; e.st = 0; e.invuln = false; furyPickSpot(e); }
  } else if (e.fs === 'fight') {
    e.wpT -= dt;
    if (e.wpT <= 0) furyPickSpot(e);
    furyJink(e, dt);
    furySteer(e, e.tx, e.ty, 300 * F.rage, 900, dt);
    e.la = turnToward(e.la, headingOf(p.x - e.x, p.y - e.y), 3 * dt);
    // loose bolts while it moves
    e.boltT -= dt * F.rage;
    if (e.boltT <= 0 && G.state === 'play' && p.alive && e.y < p.y - 80) { e.boltT = rand(1.6, 2.4) / G.diff; eShot(e.x, e.y + 14, aimFrom(e.x, e.y), 330, SPR.bPink, 6, 4.5); Sfx.eshot(); }
  } else if (e.fs === 'bolts') {
    // a burst of six fast bolts at you
    furySteer(e, e.tx, e.ty, 120, 600, dt);
    e.boltT -= dt;
    if (e.boltT <= 0) {
      e.boltT = 0.09; e.n++;
      if (p.alive) { const a = aimFrom(e.x, e.y); for (const k of [-1, 1]) eShot(e.x + k * 6, e.y + 14, a + k * 0.06, 360, SPR.bPink, 6, 4.5); Sfx.eshot(); }
      if (e.n >= 9) { e.fs = 'fight'; e.st = 0; e.boltT = 1.2; }
    }
  } else if (e.fs === 'dive' || e.fs === 'daim' || e.fs === 'dlock' || e.fs === 'dfire') {
    furyDive(e, dt);
  } else if (e.fs === 'paim' || e.fs === 'plock' || e.fs === 'pfire') {
    // the pincer: two of them, lines laid on you from either side
    furySteer(e, e.tx, e.ty, 160, 600, dt);
    if (e.fs === 'paim') { e.la = turnToward(e.la, headingOf(p.x - e.x, p.y - e.y), 1.3 * dt); if (e.st > FURY.PINCER) { e.fs = 'plock'; e.st = 0; Sfx.lock(1); } }
    else if (e.fs === 'plock') { if (e.st > FURY.LOCK) { e.fs = 'pfire'; e.st = 0; e.once = null; Sfx.beamOn(); } }
    else { burnLine(e, e.x + dirX(e.la) * 18, e.y + dirY(e.la) * 18, e.la, FURY.HW, dt, { dmg: 8 }); if (e.st > FURY.FIRE) { e.fs = 'fight'; e.st = 0; furyPickSpot(e); } }
  }
  e.bank = lerp(e.bank, clamp(e.vx / 360, -1, 1), 1 - Math.exp(-8 * dt));
  const face = e.fs.startsWith('d') || e.fs.startsWith('p') ? e.la : Math.PI + clamp(angleDiff(Math.PI, e.la), -0.6, 0.6);
  e.rot = turnToward(e.rot, face, 5 * dt);
  e.entered = true;
}

// a stream of rounds lined up on it: a sharp sidestep (every couple of seconds at most)
function furyJink(e, dt) {
  e.jinkCD = (e.jinkCD || 0) - dt;
  if (e.jinkCD > 0) return;
  let threat = 0;
  for (const b of Game.pBullets) {
    if (b.y < e.y || b.y > e.y + 300 || b.vy >= 0) continue;
    if (Math.abs(b.x + b.vx * (b.y - e.y) / -b.vy - e.x) < 22) threat++;
  }
  if (threat < 5) return;
  const dir = e.x < 120 ? 1 : e.x > W - 120 ? -1 : (chance(0.5) ? -1 : 1);
  e.tx = clamp(e.x + dir * rand(110, 170), 50, W - 50); e.vx = dir * 320; e.wpT = rand(0.8, 1.2);
  e.jinkCD = rand(1.8, 2.6) / Game.furies.rage;
}

function furySteer(e, tx, ty, maxV, acc, dt) {
  let dvx = (tx - e.x) * 3, dvy = (ty - e.y) * 3;
  const l = Math.hypot(dvx, dvy);
  if (l > maxV) { dvx *= maxV / l; dvy *= maxV / l; }
  let ax = dvx - e.vx, ay = dvy - e.vy;
  const al = Math.hypot(ax, ay), lim = acc * dt;
  if (al > lim) { ax *= lim / al; ay *= lim / al; }
  e.vx += ax; e.vy += ay;
  e.x = clamp(e.x + e.vx * dt, 30, W - 30); e.y = clamp(e.y + e.vy * dt, 60, 420);
}

// A dive on the convoy: over the vehicle, a line down onto it, then the beam.
// Enough damage while it's aiming and it breaks off.
function furyDive(e, dt) {
  const G = Game, f = e.diveAt;
  const end = () => { e.fs = 'fight'; e.st = 0; furyPickSpot(e); if (e.strike) e.strike.done = true; e.strike = null; };
  if (!friendAlive(f)) { end(); return; }
  const [fx, fy] = friendXY(f);
  if (e.fs === 'dive') {
    furySteer(e, fx, clamp(fy - 330, 90, 330), 380, 1100, dt);
    e.la = turnToward(e.la, headingOf(fx - e.x, fy - e.y), 3 * dt);
    if (e.st > 1.2 || dist2(e.x, e.y, fx, clamp(fy - 330, 90, 330)) < 20 * 20) {
      e.fs = 'daim'; e.st = 0; e.taken = 0; e.tick = 0;
      // (marked like any strike: a reticle on the vehicle, a line back to the Fury)
      e.strike = addStrike('beam', e, f, { dur: 99, dmg: STRIKE_HALF });
    }
  } else if (e.fs === 'daim') {
    furySteer(e, fx, clamp(fy - 330, 90, 330), 60, 400, dt);
    e.la = turnToward(e.la, headingOf(fx - e.x, fy - e.y), 2 * dt);
    e.tick -= dt;
    if (e.tick <= 0) { e.tick = 0.3; Sfx.lock(e.st / FURY.AIM); }
    if (e.taken >= FURY.BREAK) {
      // driven off
      end(); e.ty = 120;
      scorePop(e.x, e.y - 30, 'DRIVEN OFF', PC.greenHi);
      G.reward(e.x, e.y, 300, 40);
      if (!G.flags.baDriven) { G.flags.baDriven = true; G.say('tinker', "That broke its run! Hit them while they line up, Lead!", 'tip'); }
    } else if (e.st > FURY.AIM) { e.fs = 'dlock'; e.st = 0; Sfx.lock(1); }
  } else if (e.fs === 'dlock') {
    if (e.st > FURY.LOCK) { e.fs = 'dfire'; e.st = 0; e.once = null; Sfx.beamOn(); G.shake(3); }
  } else {
    burnLine(e, e.x + dirX(e.la) * 18, e.y + dirY(e.la) * 18, e.la, FURY.HW, dt, { dmg: 8, friendDmg: STRIKE_HALF, target: f });
    if (e.st > FURY.FIRE) { end(); e.ty = rand(100, 180); }
  }
}

// the three of them take turns: bolts, a pincer, and a dive on the convoy
function updateFuries(G, dt) {
  const F = G.furies;
  if (!F) return;
  const live = F.list.filter(e => !e.dead);
  if (!live.length || G.state !== 'play' || !G.player.alive || !G.bossOn) return;
  const idle = live.filter(e => e.fs === 'fight');
  F.diveT -= dt * F.rage;
  if (F.diveT <= 0 && idle.length && !live.some(e => e.fs.startsWith('d'))) {
    // Sand's truck takes one dive in three at most, while anything else is left to go for
    F.dives = (F.dives || 0) + 1;
    const C = G.baConvoy, others = C ? C.list.filter(q => friendAlive(q) && q.kind !== 'sand') : [];
    const sand = C && C.list.find(q => q.kind === 'sand' && friendAlive(q));
    const t = others.length && (F.dives % 3 || !sand) ? pick(others) : sand || pickStrikeTarget(W / 2, 200, { kinds: ['escort'] });
    if (t) {
      const e = idle.reduce((a, b) => (Math.abs(a.x - t.x) < Math.abs(b.x - t.x) ? a : b));
      e.fs = 'dive'; e.st = 0; e.diveAt = t;
      if (!G.flags.baDive) { G.flags.baDive = true; G.say('sand', "It's lining up on the convoy! Hit it before it fires!", 'tip'); }
    }
    F.diveT = (live.length === 1 ? 8.5 : 10) / G.diff;
    return;
  }
  F.atkT -= dt * F.rage;
  if (F.atkT > 0 || !idle.length) return;
  F.k++;
  if (F.k % 3 === 0 && idle.length >= 2) {
    // two of them, either side of you
    const p = G.player, pair = idle.slice(0, 2);
    pair.forEach((e, j) => { e.fs = 'paim'; e.st = 0; e.tx = clamp(p.x + (j ? 1 : -1) * rand(150, 220), 50, W - 50); e.ty = rand(120, 240); });
    F.atkT = 3.4 / G.diff;
  } else if (F.k % 3 === 1) {
    // a fan of slow bolts from one of them
    const e = pick(idle), p = G.player;
    eFan(e.x, e.y + 14, aimFrom(e.x, e.y), live.length === 1 ? 11 : 9, 1.1, 220, SPR.bPink, 7);
    Sfx.eshot();
    F.atkT = (live.length === 1 ? 1.1 : 1.5) / G.diff;
  } else {
    const e = pick(idle);
    e.fs = 'bolts'; e.st = 0; e.n = 0; e.boltT = 0.2;
    F.atkT = (live.length === 1 ? 1.2 : 1.6) / G.diff;
  }
}

function furyDamage(e, dmg) {
  // (damageAir calls this for the Furies, after the boss resist)
  if (e.fs === 'daim') e.taken = (e.taken || 0) + dmg;
}

function furyDown(e) {
  const G = Game, F = G.furies;
  explosion(e.x, e.y, 50); explosion(e.x + rand(-16, 16), e.y + rand(-16, 16), 30);
  G.shake(10);
  const left = F.list.filter(q => !q.dead && q !== e).length;
  F.rage = 1 + (3 - left) * 0.22;
  if (left === 2) G.say('enemy', 'Fury Two is lost! Furies, close up. Destroy the column!', 'talk');
  else if (left === 1) G.later(0.8, () => G.say('tinker', "One left, Lead! It's getting faster. Finish it!", 'tip'));
  else if (left === 0) {
    G.eBullets.length = 0;
    G.later(1.6, () => G.onBossKilled());
  }
}

function drawFury(ctx, e) {
  const lift = e.lift ?? 1, sc = 0.7 + 0.3 * lift, s = SPR.fury;
  ctx.globalCompositeOperation = 'lighter';
  const f = rand(0.8, 1.2) * lift;
  for (const k of [-1, 1]) {
    const x = e.x - dirX(e.rot) * 18 * sc + Math.cos(e.rot) * 7 * k * sc, y = e.y - dirY(e.rot) * 18 * sc + Math.sin(e.rot) * 7 * k * sc;
    ctx.drawImage(SPR.glowO.img, x - 7 * f, y - 7 * f, 14 * f, 14 * f);
  }
  ctx.globalCompositeOperation = 'source-over';
  const sx = 1 - Math.abs(e.bank || 0) * 0.3;
  drawSpr(ctx, s, e.x, e.y, e.rot, sc, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, sc, 0.75, sx, 'white');
  // its eye: brighter as it aims
  const aiming = e.fs === 'daim' || e.fs === 'paim' || e.fs === 'dlock' || e.fs === 'plock';
  const ex = e.x + dirX(e.rot) * 20 * sc, ey = e.y + dirY(e.rot) * 20 * sc, r = aiming ? 9 + 4 * Math.sin(Game.t * 30) : 5;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage((aiming ? SPR.glowW : SPR.glowR).img, ex - r, ey - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}

// lines and beams over everything else
function drawFuryLines(ctx, G) {
  const F = G.furies;
  if (!F) return;
  for (const e of F.list) {
    if (e.dead) continue;
    const ex = e.x + dirX(e.la) * 18, ey = e.y + dirY(e.la) * 18;
    if (e.fs === 'daim' || e.fs === 'paim') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, false, clamp(e.st / (e.fs === 'daim' ? FURY.AIM : FURY.PINCER) + 0.3, 0.3, 1));
    else if (e.fs === 'dlock' || e.fs === 'plock') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, true);
    else if (e.fs === 'dfire' || e.fs === 'pfire') drawBeam(ctx, ex, ey, e.la, BEAM_FAR, FURY.HW, clamp((FURY.FIRE - e.st) / 0.1, 0, 1));
  }
}

// --- art ----------------------------------------------------------------------
function drawFurySpr(g) {
  // a pilotless interceptor: swept blades, twin engines, a lens for a nose
  const metal = linGrad(g, 0, -10, 0, 20, ['#4a4552', '#1e1c22']);
  both(s => {
    polyS(g, [[5, -14], [28, 2], [28, 7], [12, 8]], s); fillStroke(g, metal, '#0e0f0d');
    polyS(g, [[22, 1], [28, 2], [28, 7], [23, 7]], s); g.fillStyle = EN_RED; g.fill();
    polyS(g, [[5, 6], [10, 20], [6, 21]], s); fillStroke(g, '#2b2930', '#0e0f0d', 0.6);
    g.beginPath(); g.arc(7 * s, 14, 3, 0, TAU); fillStroke(g, '#1b1a1e', '#0e0f0d', 0.6);
  });
  symPath(g, [[0, -28], [3, -22], [6, -10], [6, 8], [4, 18], [0, 19]]);
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#232127', '#6a6474', '#232127']), '#0e0f0d');
  g.fillStyle = '#9a7aa6'; g.fillRect(-1, -12, 2, 18);
  g.beginPath(); g.arc(0, -22, 2.6, 0, TAU); fillStroke(g, '#c2577a', '#0e0f0d', 0.6);
}
function drawBaSandTruck(g) {
  // a Republic staff truck: olive canvas over the bed, a yellow stripe
  g.beginPath(); g.roundRect(-9, -20, 18, 40, 3); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#3d4329', '#6b7448', '#3d4329']), '#0e0f0d', 1);
  g.fillStyle = '#4c5433'; g.fillRect(-7, -18, 14, 9);
  g.fillStyle = '#5d8aa0'; g.fillRect(-6, -17, 12, 3);
  g.fillStyle = '#5c5f4a'; g.fillRect(-8, -6, 16, 24);
  g.fillStyle = 'rgba(14,15,13,0.35)'; for (let y = -3; y < 18; y += 5) g.fillRect(-8, y, 16, 1.2);
  g.fillStyle = PC.yellow; g.fillRect(-8, 4, 16, 2);
  g.fillStyle = '#1b1d1a'; for (const s of [-1, 1]) for (const y of [-12, 4, 13]) g.fillRect(s * 9 - 1.5, y, 3, 6);
}
function buildArchiveSprites() {
  SPR.fury = new PSprite(64, 64, drawFurySpr);
  SPR.baSandTruck = new PSprite(22, 44, drawBaSandTruck);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function archiveInit(G) {
  G.baConvoy = null; G.furies = null;
  act4Init(G);
  wingInit(G);
}

function archiveUpdate(G, dt) {
  act4Update(G, dt);
  updateBaConvoy(G, dt);
  updateFuries(G, dt);
  const F = G.furies;
  if (F) for (const e of F.list) {
    if (e.dead) continue;
    if (e.fs === 'daim' || e.fs === 'dlock' || e.fs === 'dfire' || e.fs === 'paim' || e.fs === 'plock' || e.fs === 'pfire') {
      if (e.fs !== 'daim' || e.st > FURY.AIM * 0.4) G.hazards.push({ lane: true, x: e.x, y: e.y, ang: e.la, hw: FURY.HW + 14 });
    }
  }
  // a convoy vehicle lost: its wreck stays on the road
  const C = G.baConvoy;
  if (C) for (const e of C.list) {
    if (e.dead && !e.wrecked) { e.wrecked = true; Terrain.decal(e.x, e.d, 30, decalWreck(SPR[e.spr], e.rot, 16)); G.smokers.push({ x: e.x, d: e.d, t: 9, rate: 0.1, size: 7, cd: 0 }); }
  }
  // Sand's truck destroyed: the mission goes with it
  const s = C && C.list.find(e => e.kind === 'sand');
  if (s && s.dead && G.state === 'play') {
    G.outcome = 'lost'; G.state = 'dead'; G.endT = 5.5;
    G.failReason = "Dr. Sand's truck lost";
    G.radio.queue.length = 0; G.radio.cur = null;
    G.player.invuln = 99;
    G.say('varga', "We've lost Sand's truck, Kestrel. Without her we'd never know what we were looking at in there. Come home.", 'brief');
    G.later(0.9, () => G.showBanner('MISSION FAILED', "Dr. Sand's truck is destroyed", 3.6, PC.redHi));
    Sfx.music(null);
  }
}

// debug jumps: the convoy where it would be
function archiveJumped(G, d) {
  const C = G.baConvoy;
  if (C) { for (const e of C.list) e.dead = true; G.escorts = G.escorts.filter(e => !e.conv); G.baConvoy = null; }
  if (d > BA.CONVOY + 600) {
    baSpawnConvoy(G);
    G.baConvoy.anchor = Math.min(BA.GATE, G.rcam + 240);
  }
}

function archiveStartBoss(G) {
  G.targetScroll = 0;
  G.showBanner('WARNING', 'The vault doors are opening', 3.5, PC.redHi);
  G.later(1.4, () => G.say('sand', "Those are Furies! Aurora interceptors, no pilots. They'll go for the convoy. Kill them!", 'brief'));
  G.later(2.6, () => spawnFuries(G));
  G.engageWhen(() => G.furies && G.furies.list.every(e => e.dead || e.fs !== 'launch' && e.fs !== 'climb'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'kite', xs: [200, 400] }, { type: 'cross', left: true, n: 5 },
    { type: 'transport', x: 160, drop: 'ammoMain', escorts: true }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'kite', xs: [150, 450] }, { type: 'uturn', left: false, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true },
  ], 10, () => G.furies && G.furies.list.some(e => !e.dead), 14);
}

function archiveBar(G) {
  const F = G.furies;
  if (!F) return null;
  const live = F.list.filter(e => !e.dead);
  if (!live.length) return null;
  const hp = live.reduce((s, e) => s + Math.max(0, e.hp), 0);
  return ['THE FURIES', hp / (BA.FURY_HP * 3), live.length + ' LEFT'];
}

function archiveDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawFuryLines(ctx, G);
}

// the vault doors: shut, then sliding apart as the Furies come out
// one leaf of the vault's doors: ribbed plate, braced, its meeting edge (right) striped red
function drawVaultLeaf(g) {
  g.fillStyle = linGrad(g, 0, -17, 0, 17, ['#717068', '#5c5d55', '#383a35']); g.fillRect(-39, -17, 78, 34);
  g.fillStyle = 'rgba(14,15,13,0.5)'; for (let x = -39; x < 34; x += 14) g.fillRect(x, -17, 2, 34);
  g.fillStyle = '#88867b'; for (let x = -37; x < 34; x += 14) g.fillRect(x, -17, 1.6, 34);
  g.fillStyle = '#383a35'; g.fillRect(-39, -6, 78, 3); g.fillRect(-39, 7, 78, 3);
  g.fillStyle = '#a09c8d'; g.fillRect(-39, -7.4, 78, 1.6); g.fillRect(-39, 5.6, 78, 1.6);
  g.fillStyle = EN_RED; g.fillRect(30, -17, 9, 34); g.fillStyle = '#1b1d1a'; g.fillRect(37, -17, 2, 34);
  g.fillStyle = '#c79a2e'; for (let y = -15; y < 17; y += 8) g.fillRect(31, y, 5, 3);
  g.fillStyle = 'rgba(14,15,13,0.55)'; g.fillRect(-39, -17, 78, 3);
}
function archiveDrawUnder(ctx, G) {
  const y = groundY(BA.VAULT);
  if (y < -120 || y > H + 120) return;
  const open = G.furies ? clamp((G.t - G.furies.t0) / 1.5, 0, 1) : 0;
  if (G.furies && G.furies.t0 === undefined) G.furies.t0 = G.t;
  if (!archiveDrawUnder.leaf) archiveDrawUnder.leaf = new PSprite(78, 34, drawVaultLeaf);
  const leaf = archiveDrawUnder.leaf;
  ctx.save(); ctx.beginPath(); ctx.rect(222, y - 58, 156, 34); ctx.clip();
  if (open > 0) {      // the hall behind: rails running back into Aurora's light
    ctx.fillStyle = '#1b1d1a'; ctx.fillRect(222, y - 58, 156, 34);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(194,87,122,${0.4 - k * 0.09})`; ctx.fillRect(234 + k * 9, y - 56 + k * 5, 132 - k * 18, 5); }
    ctx.fillStyle = '#383a35'; for (const x of FURY_DOORS) ctx.fillRect(lerp(300, x, 0.7), y - 40, 2, 6), ctx.fillRect(x - 1, y - 34, 3, 10);
  }
  const slide = 76 * open;
  drawSpr(ctx, leaf, 261 - slide, y - 41, 0); drawSpr(ctx, leaf, 339 + slide, y - 41, 0, 1, 1, -1);
  ctx.restore();
}

// Sand's truck in the status row while the convoy runs
function archiveDrawHud(ctx, G) {
  const C = G.baConvoy, s = C && C.list.find(e => e.kind === 'sand');
  if (!s || s.dead) return;
  const sy = LH - 31, sh = 12, bw = 96, bx = Math.round((LW - bw) / 2);
  hudBox(ctx, bx, sy, bw, sh);
  const f = clamp(s.hp / s.max, 0, 1), col = f > 0.55 ? PC.greenHi : f > 0.3 ? PC.yellow : PC.redHi;
  const hot = (G.strikes.some(q => q.target === s) || (G.furies && G.furies.list.some(e => !e.dead && e.diveAt === s && e.fs[0] === 'd'))) && Math.floor(G.t * 6) % 2 === 0;
  ctx.fillStyle = hot ? PC.redHi : CAST.sand.color; ctx.fillRect(bx + 1, sy + 1, 2, sh - 2);
  Font.draw(ctx, 'DR. SAND', bx + 6, sy + 3, hot ? PC.redHi : PC.bone);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.ceil(f * 10) ? col : '#383a35'; ctx.fillRect(bx + 52 + i * 4, sy + 4, 3, 4); }
}
