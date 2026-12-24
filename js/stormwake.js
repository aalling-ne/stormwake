'use strict';
// ---------------------------------------------------------------------------
// Operation Stormwake (Act V, mission 36: the last). Night, in the storm.
// The storm off the Nordsee has grounded every Directorate squadron, and
// Hohenwacht has refused terms. Hammer goes in anyway, under the cloud, to
// bomb the Wacht; Kestrel goes in five minutes ahead of it to clear the way:
//   - in over the sea and Sturmhaven harbour: drones, gunboats, harbour flak
//   - the radar belt: Stormeye sites that lay flak through the cloud (the
//     objective: every one you kill is a gun that can't see Hammer)
//   - the inner ring round the Wacht: flak towers, lances and rocket flak
// Boss: Gyrfalcon in the Aurora Mk2, built to fly in the storm, one on one.
// Tinker and Juno take Saker and Barbary off his wing. He calls the
// lightning down on you, closes twin lances either side of you, and from
// two-thirds health climbs into the cloud for diving passes. Beaten, he
// ejects and tells Hohenwacht to take the terms; the storm breaks.
// ---------------------------------------------------------------------------

const STW = {
  SEA_D: 1000, SEA_HW: 1600, SHORE: 2600,
  LULL1: 4300, RADAR0: 5900, RADAR1: 8500, LULL2: 8800, INNER: 9700, LULL3: 12400, BOSS: 13200,
};
STW.GEN_END = STW.BOSS + 1700;
STW.FORT_D = STW.BOSS + 630;      // the Wacht, under the duel (where the Crown stood)

// In from the sea: Sturmhaven's waterfront; the heath where the radars stand;
// then Hohenwacht's own streets, most of them burnt out, up to the Wacht.
const STW_STREETS = [[STW.SHORE + 150, 3160, 3500, 3910, 4200, 4490, 4900, 5200], [8900, 9310, 9720, 10130, 10540, 10950, 11230, 11540, 11860, 12270, 12570, STW.BOSS - 330]];
const STW_PLACES = [
  [[-1, 3160, 3500, 'tower'], [1, 3500, 3910, 'market'], [0, 4200, 4490, 'yard'], [-1, 4490, 4900, 'church0']],
  [[1, 9310, 9720, 'church0'], [-1, 9720, 10130, 'park', 1], [1, 10130, 10540, 'museum'], [-1, 10540, 10950, 'tower'], [0, 10950, 11230, 'yard'], [1, 11540, 11860, 'tower'], [-1, 11860, 12270, 'townhall'], [1, 12270, 12570, 'ministry', 1], [-1, 12270, 12570, 'ministry', 0]],
];
const STW_TOWERS = [[190, 3330], [150, 10745], [450, 11700]];
const STW_EYES = [[140, 6120], [460, 6300], [232, 6650], [110, 7000], [490, 7300], [226, 7650], [450, 8000], [150, 8350]];
const STW_GUNS = [
  // the waterfront
  ['aa', 370, 2790], ['sam', 120, 2830], ['bunker', 480, 2880], ['flak', 220, 3020], ['aa', 520, 3120], ['llsquall', 370, 3250], ['sam', 470, 3400], ['flak', 90, 3460], ['aa', 380, 3560], ['hailstorm', 160, 3700],
  ['flak', 500, 3760], ['sam', 220, 3900], ['aa', 90, 4000], ['bunker', 420, 4060],
  // the radar belt
  ['flak', 340, 6130], ['aa', 520, 6180], ['lance', 80, 6250], ['sam', 360, 6400], ['flak', 140, 6480], ['llsquall', 470, 6560], ['aa', 90, 6750], ['flak', 450, 6800], ['bunker', 360, 6900], ['sam', 200, 7100],
  ['lance', 520, 7150], ['flak', 350, 7250], ['aa', 110, 7380], ['hailstorm', 380, 7450], ['flak', 520, 7550], ['sam', 90, 7700], ['llsquall', 350, 7800], ['aa', 500, 7850], ['flak', 230, 7950], ['lance', 240, 8150],
  ['flak', 480, 8200], ['sam', 370, 8300], ['aa', 90, 8450],
  // the inner ring round the Wacht
  ['flak', 360, 10450], ['lance', 90, 10500], ['aa', 500, 10600], ['wtank', 250, 10650], ['sam', 450, 10800], ['llsquall', 120, 10900], ['flak', 400, 10900], ['lance', 520, 11080], ['aa', 240, 11150], ['hailstorm', 90, 11290],
  ['flak', 500, 11450], ['sam', 150, 11600], ['llsquall', 460, 11620], ['lance', 80, 11800], ['wtank', 370, 11900], ['flak', 200, 11950], ['aa', 520, 12000], ['llsquall', 370, 12100], ['lance', 460, 12200], ['flak', 120, 12250], ['sam', 400, 12330],
];

function generateStormwake(seed) {
  const ph = makeRng(seed ^ 0x57a3c0de)() * TAU, SH = STW.SHORE, FD = STW.FORT_D;
  const roadX = d => 300 + (22 * Math.sin(d * 0.0017 + ph) + 7 * Math.sin(d * 0.0053 + 1.3)) * (1 - smooth(STW.BOSS - 900, STW.BOSS - 330, d));
  const { m, R, T } = northLand(seed, {
    salt: 0x57a3c0de, stops: NORTH_STOPS, end: STW.GEN_END, shade: shadeStormwake, paint: paintStormwake, cover: () => 0,
    road: { fn: roadX, from: SH + 40, to: FD - 172 }, ragged: 14, lakes: [{ x: 548, d: 6920, rx: 64, ry: 90, isl: [] }, { x: 44, d: 7560, rx: 72, ry: 84, isl: [] }, { x: 90, d: 5600, rx: 84, ry: 56, isl: [] }],
    wood: d => 0.42 * smooth(5260, 5400, d) * (1 - smooth(8420, 8560, d)),
  }), { prop, patch, link } = T, A = d => Math.atan2(m.roadDX(d), 1);
  m.brookGap = (x, d) => d - SH - 14;      // the sea

  // ---- the harbour: two moles, the boom drawn back between their heads, boats at the finger piers ----
  for (const [x, s] of [[110, 0], [490, 1]]) { prop('mole', s, 0, x, SH - 118); prop('molehead', s, 0, x, SH - 260); prop('beacon', s, 0, x + (s ? 5 : -5), SH - 214); }
  prop('boom', 112, 0.1, 194, SH - 252); prop('boom', 112, -0.1, 406, SH - 252);
  for (const [x, v] of [[252, 52], [348, 44]]) prop('pier', v, 0, x, SH - v / 2 + 6);
  for (const [k, v, x, o, a] of [['trawler', 0, 268, -26, 0], ['trawler', 1, 236, -24, 0], ['trawler', 2, 364, -24, 0], ['barge', 1, 172, -16, Math.PI / 2], ['barge', 4, 430, -16, Math.PI / 2], ['barge', 2, 32, -18, Math.PI / 2], ['barge', 0, 560, -18, Math.PI / 2]]) prop(k, v, a, x, SH + o);
  for (let i = 0; i < 9; i++) { const x = i % 2 ? R.range(520, 590) : R.range(10, 78), d = SH - R.range(420, 2500); prop('rock', R.int(9, 17), 0, x, d); prop('boulder', R.int(9, 17), 0, x + R.range(-14, 14), d + R.range(-10, 10)); (m.skerries = m.skerries || []).push({ x, d }); }
  for (const [x, v] of [[70, 0], [196, 3], [410, 5], [538, 1]]) { prop('quaycrane', v, -Math.PI / 2, x, SH + 40, 20); T.solid(x, SH + 40, 26); }
  link('setts', 17, -44, SH + 88, 644, SH + 88);
  for (let i = 0; i < 26; i++) { const x = R.range(14, W - 14), d = SH + R.range(30, 74), k = R.pick(['crates', 'crates', 'crates', 'lorry', 'cabledrum']); if (m.open(x, d, 9)) prop(k, R.int(0, k === 'crates' ? 8 : k === 'lorry' ? 5 : 1), R.pick([0, Math.PI / 2]), x, d, 9); }

  // ---- the streets ----
  const gunsIn = L => STW_GUNS.filter(g => g[2] > L[0] + 12 && g[2] < L[L.length - 1] - 12), towers = L => STW_TOWERS.filter(([, d]) => d > L[0] && d < L[L.length - 1]).map(([x, d]) => [x, d, 56]);
  cityQuarter(m, R, T, { streets: STW_STREETS[0], places: STW_PLACES[0], guns: gunsIn(STW_STREETS[0]), solid: towers(STW_STREETS[0]), hit: () => 0.24, leaf: ['leafB', 'leafC', 'leaf'], fill: (B, q) => (B.d0 < 3480 ? 'dock' : B.d0 < 4100 ? q.pick(['dock', 'terraces', 'court', 'works']) : q.pick(['terraces', 'court', 'villas'])) });
  cityQuarter(m, R, T, { streets: STW_STREETS[1], places: STW_PLACES[1], guns: gunsIn(STW_STREETS[1]), solid: towers(STW_STREETS[1]), hit: d => 0.32 + 0.34 * smooth(9200, 10800, d), leaf: ['bare', 'leafC', 'leafB'], fill: (B, q) => (B.d0 < 9700 ? q.pick(['works', 'court', 'court']) : 'court') });
  cityAvenue(m, R, T, STW_STREETS[0][0] + 20, 5180, { leaf: ['leafB', 'leafC'], stump: 0.14 }); cityAvenue(m, R, T, 8920, STW.BOSS - 350, { leaf: ['bare', 'leafC', 'leafB'], stump: 0.4 });
  cityWrecks(m, R, T, 52, [['car', 1], ['lorry', 2], ['tram', 2], ['car', 4], ['hedgehog', 0], ['roadblock', 0]]);

  // ---- the heath: a radar on each rise, fenced, a track up to it; the crews' huts by the road ----
  for (const [x, d] of STW_EYES) {
    patch('concrete', x - 30, x + 30, d - 30, d + 30, { c: 8, n: 2, seed: x % 7 }); T.solid(x, d, 32); link('dirt', 9, x, d - 22, roadX(d - 60), d - 60);
    (m.fences = m.fences || []).push({ pts: [[x - 40, d - 40], [x + 40, d - 40], [x + 40, d + 40], [x - 40, d + 40], [x - 40, d - 40]], gd: d - 40 });
    const s = x < roadX(d) ? -1 : 1; for (const [k, v, dx, dd, r] of [['hut', 1, s * -58, 14, 20], ['lampmast', 0, 34, 34, 4], ['crates', 4, s * -52, -26, 10]]) if (m.open(x + dx, d + dd, r)) prop(k, v, 0, x + dx, d + dd, r);
  }
  northCamp(m, R, T, { x0: 372, x1: 520, d0: 5560, d1: 5830, mat: 'gravel' }, ['bunkhut', 'bunkhut', 'hut', 'office'], ['lorry', 'crates', 'car', 'lorry'], 5, 8, 'w');
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: roadX, s, d0: 5230, d1: 6010, u0: 19, n: 2, wide: [70, 110] }));
  northCrags(m, R, T, 6000, 8500, [240, 420], [16, 32], 200);
  for (let i = 0; i < 60; i++) { const x = R.range(14, W - 14), d = R.range(5400, 8800), r = R.range(6, 14); if (m.open(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2)) m.craters.push({ x, d, r, wet: true }); }

  wachtSite(m, R, T, FD, 1);
  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2));
  northPoles(m, T, 5230, 8860, 1); northWoods(m, R, T, 5230, 8560, { white: 0, mix: 0.3, mats: ['leafC', 'leafB', 'bare'], rocks: [40, 110] });
  const was = m.reserve; m.reserve = (x, d, r) => d > STW.BOSS - 330 || (was && was(x, d, r));
  return northDone(m, T, { road: (x, d) => (d < 5220 || d > 8890 ? 1e4 : roadX(d)) });
}

function* shadeStormwake(c) {
  const { m } = c, SH = STW.SHORE, SK = (m.skerries || []).filter(s => s.d > c.d0 - 60 && s.d < c.d1 + 60);
  yield* northShade(c, {
    green: true,
    first(P, o, x, d, n, gr, wet) {
      const q = d - SH;
      if (q < 0) {
        P.water(o, 34 - q, x, d, n, gr);
        // the swell: long crests across the wind, broken white; quieter behind the moles
        const lee = smooth(-290, -250, q) * smooth(96, 124, x) * smooth(504, 476, x), v = Noise.at(x / 9 + d / 60 + 7, (d + 16 * Math.sin(x * 0.017 + 1)) / 1.9), b = Noise.at(x / 1.7 + 50, d / 1.3);
        P.tint(o, 22, 40, 48, 0.34 * (1 - lee)); const h = (v - 0.56) * (1 - lee * 0.92); if (h > 0) P.tint(o, 74, 104, 110, Math.min(0.6, h * 4)); if (h > 0.09 && b > 0.44) P.tint(o, 190, 204, 198, Math.min(0.85, (h - 0.09) * 9 * (b - 0.3)));
        for (const s of SK) { const e = Math.hypot(x - s.x, (d - s.d) * 1.1) + (b - 0.5) * 16; if (e < 26) P.tint(o, 196, 208, 200, 0.8 * smooth(26, 15, e)); }
        for (const mx of [110, 490]) { const e = q > -262 ? Math.abs(x - mx) - 17 : Math.hypot(x - mx, q + 260) - 22, out = (x - mx) * (mx < 300 ? -1 : 1) > 0 || q < -262; if (out && e < 20 + b * 18) P.tint(o, 202, 212, 204, 0.85 * smooth(18 + b * 18, 5, e)); }
        if (q > -14) P.tint(o, 14, 24, 28, 0.6 * smooth(-14, -3, q)); return true;
      }
      if (q < 28) return embankment(P, o, q, true, x, d, 0, n, gr);
      return wet > -40 && P.lake(o, wet, x, d, n, gr);
    },
    ground(P, o, x, d, n, gr, z) {
      if (cityGround(P, m, o, x, d, n, gr) || wachtGround(P, m, o, x, d, n, gr, z, STW.FORT_D, 0.85)) return;
      if (d < SH + 160) { P.set(o, patchColor(d < SH + 78 ? 'concrete' : 'setts', x, d, -9, n, gr, { x0: 0, d0: SH + 4, seed: 3 }, 0, 0)); return; }
      const w = Noise.at(x / 4 + m.oy, d / 4 + m.ox) + (n - 0.5) * 0.3, v = Noise.at(x / 6 + 60, d / 6 + m.oy) + (n - 0.5) * 0.24, y = z * 0.8, k = smooth(5700, 6000, d);
      P.set(o, w > 0.52 ? [112 + y, 116 + y, 72 + y] : [92 + y, 102 + y, 60 + y]); if (v > 0.56) P.tint(o, 104 + y, 86 + y, 74 + y, 0.75 * k); else if (v < 0.4) P.tint(o, 120 + y, 114 + y, 80 + y, 0.7 * k);
    },
  });
}
function paintStormwake(g, c) {
  const { m, d0, d1, near } = c, SH = STW.SHORE;
  if (near(SH + 40, 40)) { g.strokeStyle = 'rgba(24,24,21,0.6)'; g.lineWidth = 1.6; for (const o of [27, 53]) { g.beginPath(); g.moveTo(-40, -SH - o); g.lineTo(640, -SH - o); g.stroke(); } g.fillStyle = '#262722'; for (let x = 18; x < W; x += 46) { g.fillRect(x, -SH - 17, 5, 5); g.fillStyle = '#6a695f'; g.fillRect(x, -SH - 18, 4, 2); g.fillStyle = '#262722'; } }
  tramLines(g, c, STW_STREETS[0][0], 5200); tramLines(g, c, 8900, STW.BOSS - 330); roadDashes(g, c, m.roadX, 5210, 8890); roadDashes(g, c, m.roadX, STW.BOSS - 316, m.road1 - 6);
  drawFences(g, c);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}
Object.assign(KIT, {
  mole(v) {      // a harbour mole, 290 long: a stone causeway, its wall and rock armour to seaward (v 0 west, 1 east)
    const r = new Relief(100, 360), s = v ? 1 : -1, R = makeRng(77 + v); r.box(0, 0, 28, 290, 9, { top: MAT.stone, wall: MAT.stone, tone: (x, y) => (((y + 900) % 16) < 1 || (Math.abs(x) % 9) < 0.9 ? -0.18 : (Noise.at(x, y) - 0.5) * 0.3) });
    r.box(s * 11.5, 0, 5, 290, 17, { top: MAT.lime, wall: MAT.stone, tone: (x, y) => (((y + 900) % 24) < 1.4 ? -0.2 : 0) });
    for (let y = -142; y < 142; y += 8) r.mound(s * (18 + R() * 5), y, 5 + R() * 3, 5 + R() * 3, { top: MAT.stone, tone: speck(0.4) }, { seed: y + 500, rough: 0.7 });
    for (let y = -120; y < 130; y += 48) r.box(-s * 11, y, 3, 3, 13, { top: MAT.dark });
    return r;
  },
  molehead() { const r = new Relief(90, 90); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (Math.sin(a) < -0.7) continue; r.mound(Math.cos(a) * 25, Math.sin(a) * 25, 6, 6, { top: MAT.stone, tone: speck(0.4) }, { seed: i, rough: 0.7 }); } r.cyl(0, 0, 22, 10, { top: MAT.stone, wall: MAT.stone, tone: (x, y) => { const q = Math.hypot(x, y); return q > 19 ? 0.24 : ((Math.atan2(y, x) / TAU * 20 + 20) % 1) < 0.08 || q % 8 < 0.8 ? -0.2 : 0; } }); return r; },
});

// ---------------------------------------------------------------------------
// Stormeye: a radar dish that sees through the cloud and lays flak where
// you're going. It sweeps until it finds you, then holds on you.
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  stwradar: { spr: 'radarBase', hp: 150, r: 18, score: 1500, credits: 260, size: 30, sh: 3, dish: true, wreck: 20, update: updateStormeye, draw: drawStormeye },
});

function updateStormeye(o, dt) {
  const G = Game, p = G.player;
  o.pulse = Math.max(0, (o.pulse || 0) - dt);
  const live = o.sy > 40 && o.sy < H - 150 && G.state === 'play' && p.alive && o.sy < p.y - 60;
  o.lockK = clamp((o.lockK || 0) + (live ? dt * 1.4 : -dt * 2), 0, 1);
  // the dish sweeps round, and settles on you once it has you
  const aim = headingOf(p.x - o.sx, p.y - o.sy);
  o.dishRot = o.lockK > 0.3 ? turnToward(o.dishRot || 0, aim, 5 * dt) : (o.dishRot || 0) + dt * 1.6;
  if (!live) return false;
  o.cd = (o.cd === undefined ? rand(1.2, 2.2) : o.cd) - dt;
  if (o.cd <= 0) {
    o.cd = rand(3.2, 4.0) / G.diff; o.pulse = 0.35;
    // laid where you'll be: a lead on your drift
    flakShell(o.sx, o.sy - 6, clamp(p.x + (p.vx || 0) * 0.7, 30, W - 30), clamp(p.y + (p.vy || 0) * 0.5, 80, H - 40), 280, 10);
    if (!G.flags.stwEyeTip) { G.flags.stwEyeTip = true; G.say('tinker', "That flak's coming in right on us! It's the radar laying it. Kill the dishes, Lead!", 'tip'); }
  }
  return false;
}

// a thin scan line from the dish to you while it holds you
function drawStormeye(ctx, o) {
  const p = Game.player, k = o.lockK || 0;
  if (k <= 0.05 || !p.alive) return;
  const dx = p.x - o.sx, dy = p.y - o.sy, len = Math.hypot(dx, dy) || 1;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = PC.blueHi;
  ctx.globalAlpha = 0.25 * k + (o.pulse > 0 ? 0.4 : 0);
  for (let u = (Game.t * 120) % 14; u < len - 20; u += 14) ctx.fillRect(o.sx + dx * u / len - 1, o.sy + dy * u / len - 1, 2, 2);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------------------
// Placement
// ---------------------------------------------------------------------------
function placeStormwake(m, seed) {
  const R = makeRng(seed ^ 0x57a11e55);
  const { list, add, reserve, digIn, finish } = groundPlacer(m);
  const facing = k => (['tank', 'htank', 'wtank', 'mammoth'].includes(k) ? { rot: Math.PI, trot: Math.PI } : { trot: Math.PI });

  // the sea off Sturmhaven: gunboats in the swell, flak on the mole heads
  for (const [x, d] of [[180, 2200], [420, 2260], [300, 2400], [200, 2500]]) add('boat', x, d, {});
  for (const x of [110, 490]) add('flak', x, STW.SHORE - 260, { trot: Math.PI });
  // the towers and the radars, then the guns dug in round them (the lulls are clear: d 5200 to 6000, 9600 to 10400)
  for (const [x, d] of STW_TOWERS) { add('flakturm', x, d, {}); reserve(x, d, 52); }
  for (const [x, d] of STW_EYES) { add('stwradar', x, d, { tag: 'radar' }); reserve(x, d, 30); }
  for (const [k, x, d] of m.guns) { add(k, x, d, facing(k)); reserve(x, d, 20); }
  for (const [k, x, d] of STW_GUNS) if (!STW_STREETS.some(L => d > L[0] + 12 && d < L[L.length - 1] - 12)) digIn(k, x, d + R.range(-12, 12), facing(k));
  // super-heavies: the harbour's armour abreast behind the waterfront, a line
  // rolling down off the heath, three across the inner ring
  armorLine(digIn, R, 4345, 5, { warded: [1, 3] });
  armorLine(digIn, R, 8650, 4, { warded: [0, 2], advance: true });
  placeMammoth(digIn, 190, 11090, true); placeMammoth(digIn, 420, 11080, true);
  add('mammoth', m.roadX(11400), 11400, facing('mammoth'));
  return finish();
}

// ---------------------------------------------------------------------------
// The storm: a darker wash over the ground, rain over everything, and
// lightning now and then (a soft flash, a fork in the cloud, the thunder a
// moment later). G.stwStorm runs 1 → 0 when it breaks at the end.
// ---------------------------------------------------------------------------
function stwFlash(G, k, near = false) {
  G.stwFlash = Math.max(G.stwFlash, k);
  G.later(0.12, () => { G.stwFlash = Math.max(G.stwFlash, k * 0.6); });
  // a fork somewhere in the cloud
  const pts = [];
  let x = rand(60, W - 60), y = -20;
  const ey = rand(H * 0.35, H * 0.75);
  while (y < ey) { pts.push([x, y]); x += rand(-34, 34); y += rand(30, 60); }
  pts.push([x, y]);
  const branch = pts.length > 3 ? { i: 2 + Math.floor(rand(0, pts.length - 3)), dx: pick([-1, 1]) } : null;
  G.stwFork = { pts, branch, t: 0 };
  G.later(near ? 0.05 : rand(0.3, 1.2), () => Sfx.thunder(near ? 1 : rand(0.4, 0.7)));
}

function stwWash(ctx, G) {
  const k = G.stwStorm;
  if (k <= 0.01) return;
  ctx.fillStyle = `rgba(16,20,28,${0.34 * k})`; ctx.fillRect(0, 0, W, H);
}

function stwRain(ctx, G) {
  const k = G.stwStorm, t = G.t;
  if (k > 0.01) {
    ctx.strokeStyle = `rgba(170,182,194,${0.3 * k})`; ctx.lineWidth = 1.2;
    ctx.beginPath();
    const n = Math.floor(90 * k);
    for (let i = 0; i < n; i++) {
      const s = Math.sin(i * 91.7) * 9631.17, f = s - Math.floor(s);
      const x = ((f * W + t * 110 + i * 37) % (W + 80)) - 40, y = ((i * 131 + t * 980) % (H + 60)) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 24);
    }
    ctx.stroke();
  }
  // the flash, and the fork that made it
  const fl = G.stwFlash;
  if (fl > 0.01) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(200,214,230,${0.2 * fl})`; ctx.fillRect(0, 0, W, H);
    const F = G.stwFork;
    if (F) {
      const line = (pts, wdt, a) => {
        ctx.strokeStyle = `rgba(220,232,244,${a})`; ctx.lineWidth = wdt;
        ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      };
      line(F.pts, 6, 0.18 * fl); line(F.pts, 2, 0.8 * fl);
      if (F.branch) {
        const [bx, by] = F.pts[F.branch.i];
        const bp = [[bx, by], [bx + F.branch.dx * 30, by + 34], [bx + F.branch.dx * 52, by + 60]];
        line(bp, 1.5, 0.6 * fl);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
// The Aurora Mk2
// ---------------------------------------------------------------------------
const MK2 = {
  HP: 5600,
  RATE: [0.72, 0.62, 0.52],     // seconds between attacks, by phase
  BURST: 7,
  LANCE: { AIM: 1.0, LOCK: 0.28, FIRE: 0.6, HW: 7, TURN: 0.85, DMG: 9 },
  // twin lances off the wingtip pods: open wide either side of you, then
  // close in and stop just short (sit still between them)
  TWIN: { AIM: 1.1, LOCK: 0.3, FIRE: 1.2, HOLD: 0.35, HW: 6, DMG: 9, OPEN: 0.62, SHUT: 0.1, TURN: 1.2 },
  SWEEP: { WIND: 0.7, FIRE: 1.0, SPAN: 0.9, HW: 6, DMG: 8 },
  // stormcall: rings marked on and round you, and the lightning follows
  CALL: { R: 44, DMG: 45, DUR: 1.15, N: [4, 6, 7] },   // (every strike of his hits hard: 45)
  // tempest: rings of strikes round you that close in, the widest first, a
  // beat apart (stay in the middle), then one on you (get out). RINGS:
  // [radius, strike radius, seconds to strike]
  TEMPEST: { RINGS: [[280, 36, 0.85], [200, 36, 1.2], [120, 44, 1.55]], RIPPLE: 0.08, EYE: 3.15, EYE_R: 54 },
  SWOOP: [[20, 24], [15, 18]],  // seconds between climbs into the cloud, phases 2 and 3
  AWAY_CALL: 2.4,               // while he's up there, a strike on you this often
  PHASE: [0.66, 0.33],
  PASS_DUR: 1.8,
};
const MK2_PATTERN = [
  ['burst', 'lance', 'call', 'plasma', 'missiles', 'vector', 'sweep', 'burst', 'call', 'lance', 'plasma', 'missiles'],
  ['twin', 'burst', 'call', 'plasma', 'lance', 'vector', 'missiles', 'call', 'sweep', 'burst', 'twin', 'plasma'],
  ['tempest', 'twin', 'burst', 'call', 'plasma', 'lance', 'vector', 'missiles', 'call', 'sweep', 'burst', 'twin'],
];

// the passes from the cloud: everything he has, on the way through
function stwPassShots(k, six) {
  if (six) return [[0.2, 'flak'], [0.34, 'burst'], [0.48, 'flak'], [0.62, 'missiles'], [0.78, 'fan']];
  return [[0.14, 'missiles'], [0.26, 'flak'], [0.36, 'burst'], [0.48, 'fan'], [0.58, 'flak'], [0.7, 'missiles'], [0.8, 'burst']];
}

const mk2Eye = e => [e.x + dirX(e.rot) * 35, e.y + dirY(e.rot) * 35];
// the wingtip pods (k: +1 or -1, the side in the sprite's own frame)
const mk2Tip = (e, k) => [e.x + Math.cos(e.rot) * 32 * k + dirX(e.rot) * 13, e.y + Math.sin(e.rot) * 32 * k + dirY(e.rot) * 13];

function stwSpawnMk2(G) {
  const A = G.ace;
  if (A.duel) return A.duel;
  A.duel = spawnAir('ace', () => [W / 2, -90], {
    ai: mk2AI, draw: mk2Draw, duel: true, mk2: true, state: 'enter', invuln: true, st: 0, vx: 0, vy: 150, rot: Math.PI, bank: 0,
    tx: W / 2, ty: 170, wpT: 0, atkT: 1.0, atk: 0, dodgeCD: 0.8, evadeCD: 0, flareCD: 0, burst: 0, burstT: 0,
    strafeT: 0, streamT: 0, trailT: 0, shadowOff: [12, 20], beam: null, ghosts: [], swoopT: 99, callT: 0, go: false,
    def: Object.assign({}, AIR_TYPES.ace, { r: 20 }),
  });
  return A.duel;
}

function mk2AI(e, dt) {
  const G = Game, A = G.ace, p = G.player;
  e.st += dt; e.dodgeCD -= dt; e.evadeCD -= dt; e.wpT -= dt;
  for (const g of e.ghosts) g.t += dt;
  while (e.ghosts.length && e.ghosts[0].t > 0.35) e.ghosts.shift();
  if (e.state === 'climb') {
    // burner lit, straight up into the cloud
    e.vy -= 760 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.rot = turnToward(e.rot, 0, 4 * dt); e.bank = Math.sin(e.st * 6) * 0.4;
    aceTrail(e, dt);
    if (e.y < -140) { e.state = 'away'; e.st = 0; e.y = -400; e.vx = e.vy = 0; e.callT = 1.4; stwSwoop(G, e); }
    return;
  }
  if (e.state === 'away') {
    // up in the cloud he calls the lightning down on you
    e.st += dt; e.callT -= dt;
    if (e.callT <= 0 && G.state === 'play' && p.alive) { e.callT = MK2.AWAY_CALL; stwCall(G, 1); }
    return;
  }
  if (e.state === 'enter') {
    aceSteer(e, W / 2, 170, 240, 600, dt);
    // (he holds here through the opening lines: e.go is set when they're done)
    if (e.go && e.st > 1.2) { e.state = 'fight'; e.st = 0; e.atkT = 0.9; e.invuln = false; e.wpT = 0; }
  } else if (e.state === 'fight') {
    if (e.beam) mk2Beam(e, dt);
    else {
      mk1SeeLaser(e, dt);
      aceDodge(e);
      if (e.wpT <= 0) {
        acePickSpot(e);
        if (p.y - e.ty > 340) e.ty = clamp(p.y - rand(230, 320), 110, 380);
      }
      aceSteer(e, e.tx, e.ty, e.dash > 0 ? 800 : 320, e.dash > 0 ? 4200 : 1300, dt);
      e.dash = (e.dash || 0) - dt;
      if (e.dash > 0) e.ghosts.push({ x: e.x, y: e.y, rot: e.rot, bank: e.bank, t: 0 });
      e.y = clamp(e.y, 80, 380);
      if (G.state === 'play' && p.alive) mk2Attack(e, dt);
      if (A.phase >= 2) {
        e.swoopT -= dt;
        if (e.swoopT <= 0 && !e.beam && e.burst <= 0) stwClimb(G, e);
      }
    }
  }
  if (e.state !== 'climb' && (!e.beam || e.beam.st === 'aim' || e.beam.st === 'wind')) {
    e.rot = turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, aimFrom(e.x, e.y)), -0.8, 0.8), 3.6 * dt);
  }
  e.bank = lerp(e.bank, clamp(e.vx / 380, -1, 1), 1 - Math.exp(-8 * dt));
  if (e.y > -20) e.entered = true;
  mk1Guns(e, dt);
  aceFlares(e, dt);
  if (A.hp / A.max < 0.5 && chance(dt * 9)) smokePuff(e.x - dirX(e.rot) * 18 + rand(-4, 4), e.y - dirY(e.rot) * 18, rand(4, 7), { alpha: 0.4, layer: 'high' });
}

function stwTip(G, key, who, text) {
  if (G.flags[key]) return;
  G.flags[key] = true;
  G.say(who, text, 'tip');
}

function mk2Attack(e, dt) {
  const G = Game, A = G.ace, p = G.player;
  e.atkT -= dt;
  if (e.atkT > 0 || e.burst > 0) return;
  const ph = clamp(A.phase - 1, 0, 2);
  e.atkT = MK2.RATE[ph] / G.diff;
  const pat = MK2_PATTERN[ph], kind = pat[e.atk++ % pat.length];
  if (kind === 'lance') {
    e.beam = { kind, st: 'aim', t: 0, a: aimFrom(e.x, e.y) + (chance(0.5) ? -1 : 1) * rand(0.45, 0.6) };
    e.vx *= 0.3; e.vy *= 0.3;
    Sfx.lock(0.3);
  } else if (kind === 'twin') {
    e.beam = { kind, st: 'aim', t: 0, c: aimFrom(e.x, e.y), half: MK2.TWIN.OPEN };
    e.vx *= 0.3; e.vy *= 0.3;
    Sfx.lock(0.5);
    stwTip(G, 'stwTwinTip', 'sand', "Twin lances, off the wingtips! They close in either side of you and stop short. Sit still between them!");
  } else if (kind === 'sweep') {
    const aim = aimFrom(e.x, e.y), dir = p.x < e.x ? 1 : -1;
    e.beam = { kind, st: 'wind', t: 0, a0: aim - dir * MK2.SWEEP.SPAN, a1: aim + dir * MK2.SWEEP.SPAN };
    e.beam.a = e.beam.a0;
    e.vx *= 0.3; e.vy *= 0.3;
    Sfx.warn();
  } else if (kind === 'plasma') {
    const aim = aimFrom(e.x, e.y), ks = ph >= 2 ? [-2, -1, 0, 1, 2] : [-1, 0, 1], sp = ph >= 2 ? 0.3 : 0.38;
    for (const k of ks) G.ptOrbs.push({ x: e.x + dirX(e.rot) * 22, y: e.y + dirY(e.rot) * 22, vx: dirX(aim + k * sp) * MK1.ORB.SPEED, vy: dirY(aim + k * sp) * MK1.ORB.SPEED, t: 0 });
    Sfx.zap();
  } else if (kind === 'vector') {
    const dir = e.x < 140 ? 1 : e.x > W - 140 ? -1 : (chance(0.5) ? -1 : 1);
    e.tx = clamp(e.x + dir * rand(150, 210), 60, W - 60); e.ty = clamp(e.y + rand(-40, 40), 100, 330);
    e.wpT = 0.8; e.dash = 0.28;
    Sfx.woosh(0.5);
    G.later(0.3, () => { if (!e.dead && e.state === 'fight') aceFire(e, 'burst'); });
  } else if (kind === 'call') {
    stwCall(G, MK2.CALL.N[ph]);
  } else if (kind === 'tempest') {
    stwTempest(G);
  } else aceFire(e, kind);
}

// the lance, the twin lances and the sweep: he holds nearly still while they burn
function mk2Beam(e, dt) {
  const G = Game, p = G.player, b = e.beam;
  b.t += dt;
  e.vx *= Math.exp(-6 * dt); e.vy *= Math.exp(-6 * dt);
  e.x += e.vx * dt; e.y += e.vy * dt;
  const [ex, ey] = mk2Eye(e);
  if (b.kind === 'lance') {
    const L = MK2.LANCE;
    if (b.st === 'aim') {
      b.a = turnToward(b.a, headingOf(p.x - ex, p.y - ey), L.TURN * dt);
      e.rot = b.a;
      if (b.t > L.AIM / G.diff) { b.st = 'lock'; b.t = 0; }
    } else if (b.st === 'lock') {
      if (b.t > L.LOCK) { b.st = 'fire'; b.t = 0; e.once = null; Sfx.beamOn(); }
    } else {
      burnLine(e, ex, ey, b.a, L.HW, dt, { dmg: L.DMG, tick: 0.2, wingDmg: 18 });
      if (b.t > L.FIRE) e.beam = null;
    }
  } else if (b.kind === 'twin') {
    const T = MK2.TWIN;
    if (b.st === 'aim') {
      b.c = turnToward(b.c, headingOf(p.x - e.x, p.y - e.y), T.TURN * dt);
      e.rot = b.c;
      if (b.t > T.AIM / G.diff) { b.st = 'lock'; b.t = 0; }
    } else if (b.st === 'lock') {
      e.rot = b.c;
      if (b.t > T.LOCK) { b.st = 'fire'; b.t = 0; e.once = null; Sfx.beamOn(); }
    } else {
      e.rot = b.c;
      const u = clamp(b.t / T.FIRE, 0, 1);
      b.half = lerp(T.OPEN, T.SHUT, 1 - (1 - u) * (1 - u));
      for (const k of [-1, 1]) {
        const [tx, ty] = mk2Tip(e, k);
        burnLine(e, tx, ty, b.c + k * b.half, T.HW, dt, { dmg: T.DMG, tick: 0.2, wingDmg: 18 });
      }
      if (b.t > T.FIRE + T.HOLD) e.beam = null;
    }
  } else {
    const S = MK2.SWEEP;
    if (b.st === 'wind') {
      e.rot = b.a0;
      if (b.t > S.WIND) { b.st = 'fire'; b.t = 0; e.once = null; Sfx.beamOn(); }
    } else {
      const k = clamp(b.t / S.FIRE, 0, 1);
      b.a = lerp(b.a0, b.a1, k); e.rot = b.a;
      burnLine(e, ex, ey, b.a, S.HW, dt, { dmg: S.DMG, tick: 0.2, wingDmg: 18 });
      if (k >= 1) e.beam = null;
    }
  }
}

// ---------------------------------------------------------------------------
// Lightning: marked rings, and the strike when the mark runs out
// ---------------------------------------------------------------------------
function stwBolt(G, x, y, dur, r = MK2.CALL.R, dmg = MK2.CALL.DMG) {
  G.stwBolts.push({ x: clamp(x, 24, W - 24), y: clamp(y, 70, H - 30), r, dmg, t: 0, dur, hit: -1 });
}
// one on where you're heading, the rest round you
function stwCall(G, n) {
  const p = G.player, C = MK2.CALL;
  if (!p.alive) return;
  stwBolt(G, p.x + (p.vx || 0) * 0.55, p.y + (p.vy || 0) * 0.4, C.DUR);
  const used = [[p.x, p.y]];
  for (let i = 1; i < n; i++) {
    let x = 0, y = 0;
    for (let tries = 0; tries < 8; tries++) {
      const a = rand(0, TAU), d = rand(84, 190);
      x = p.x + Math.cos(a) * d; y = p.y + Math.sin(a) * d * 0.8;
      if (used.every(([ux, uy]) => dist2(ux, uy, x, y) > 84 * 84)) break;
    }
    used.push([x, y]);
    stwBolt(G, x, y, C.DUR + i * 0.08);
  }
  Sfx.zap();
  stwTip(G, 'stwCallTip', 'sand', "He's calling the lightning down! The Mk2 seeds a charge where you are, and the storm follows it. Get out of the rings!");
}
function stwTempest(G) {
  const p = G.player, T = MK2.TEMPEST, C = MK2.CALL;
  if (!p.alive) return;
  for (const [R, r, at] of T.RINGS) {
    // close enough together that there's no slipping between two of them
    const n = Math.ceil(TAU * R / (2 * r + 6)), a0 = rand(0, TAU);
    for (let i = 0; i < n; i++) {
      const a = a0 + i * TAU / n, x = p.x + Math.cos(a) * R, y = p.y + Math.sin(a) * R;
      // (any off the screen are left out, not piled up along its edge)
      if (x < -r || x > W + r || y < 20 - r || y > H + r) continue;
      G.stwBolts.push({ x, y, r, dmg: C.DMG, t: 0, dur: at + T.RIPPLE * i / n, hit: -1, tp: true, noDecal: n > 12 && i % 2 });
    }
  }
  G.stwBolts.push({ x: p.x, y: p.y, r: T.EYE_R, dmg: C.DMG, t: 0, dur: T.EYE, hit: -1, tp: true });
  Sfx.warn();
  stwTip(G, 'stwTempestTip', 'sand', "The storm's closing in on you! Stay in the middle till the last ring strikes, Kestrel. Then get out!");
}

function stwBoltTick(G, dt) {
  const p = G.player, L = G.stwBolts;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    b.t += dt;
    if (b.hit < 0 && b.t >= b.dur) {
      b.hit = 0;
      if (p.alive && G.state === 'play' && dist2(p.x, p.y, b.x, b.y) < (b.r + 7) ** 2) damagePlayer(p, b.dmg);
      FX.add({ kind: 'glow', spr: SPR.glowW, x: b.x, y: b.y, size: b.r * 2.4, life: 0.4, alpha: 1, layer: 'high' });
      FX.add({ kind: 'glow', spr: SPR.glowC, x: b.x, y: b.y, size: b.r * 3.4, life: 0.55, alpha: 0.55, layer: 'high' });
      FX.add({ kind: 'ring', x: b.x, y: b.y, size: 8, grow: b.r * 4, life: 0.3, alpha: 1, layer: 'high', color: '#ffffff' });
      FX.add({ kind: 'ring', x: b.x, y: b.y, size: b.r * 0.6, grow: b.r * 2.6, life: 0.45, alpha: 0.8, layer: 'high', color: PC.blueHi });
      for (let k = 0; k < 10; k++) {
        const a = rand(0, TAU), sp = rand(110, 280);
        FX.add({ kind: 'glow', spr: SPR.glowW, x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, size: rand(3, 6), life: rand(0.25, 0.5), alpha: 1, layer: 'high' });
      }
      if (!b.noDecal) Terrain.decal(b.x, worldD(b.y), b.r * 0.6, decalScorch(b.r * 0.4, b.r * 0.35));
      // a fork from the cloud straight down onto the mark
      const pts = [];
      let x = b.x + rand(-60, 60), y = b.y - rand(240, 320);
      while (y < b.y - 20) { pts.push([x, y]); x = lerp(x, b.x, 0.35) + rand(-16, 16); y += rand(26, 44); }
      pts.push([b.x, b.y]);
      b.pts = pts;
      G.stwFlash = Math.max(G.stwFlash, 0.55);
      if (!G.stwThunderT || G.t - G.stwThunderT > 0.25) { G.stwThunderT = G.t; Sfx.thunder(0.8); }
    }
    if (b.hit >= 0) { b.hit += dt; if (b.hit > STW_STRIKE_LIFE) { L[i] = L[L.length - 1]; L.pop(); } }
  }
}

// the rings (under the aircraft): pale blue, a dark rim, crackling
function stwDrawMarks(ctx, G) {
  for (const b of G.stwBolts) {
    if (b.hit >= 0) continue;
    const u = clamp(b.t / b.dur, 0, 1), blink = b.dur - b.t < 0.35 ? Math.floor(G.t * 18) % 2 === 0 : true;
    ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = blink ? '#ffffff' : PC.blueHi; ctx.lineWidth = 3; ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 - u) + 3, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.28; ctx.fillStyle = PC.blueHi;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r * u, 0, TAU); ctx.fill();
    // the charge crackling round the rim
    ctx.globalAlpha = 0.9; ctx.strokeStyle = '#e8f4fa'; ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      const a = rand(0, TAU), r1 = b.r * rand(0.5, 1);
      ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * r1, b.y + Math.sin(a) * r1);
      ctx.lineTo(b.x + Math.cos(a + 0.3) * (r1 + 6), b.y + Math.sin(a + 0.3) * (r1 + 6)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
// the strikes themselves (over everything): the fork, and a white-hot burst
// filling the ring it struck
const STW_STRIKE_LIFE = 0.3;
function stwDrawStrikes(ctx, G) {
  ctx.globalCompositeOperation = 'lighter';
  for (const b of G.stwBolts) {
    if (b.hit < 0 || !b.pts) continue;
    const a = 1 - b.hit / STW_STRIKE_LIFE, flick = b.hit < 0.12 ? 1 : (Math.floor(G.t * 30) % 2 ? 1 : 0.55);
    for (const [wdt, al] of [[14, 0.18], [7, 0.35], [3, 1]]) {
      ctx.strokeStyle = `rgba(214,236,248,${al * a * flick})`; ctx.lineWidth = wdt;
      ctx.beginPath(); b.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    }
    // the burst on the ground: the whole ring goes white, then fades
    const k = clamp(1 - b.hit / 0.22, 0, 1);
    if (k > 0) {
      ctx.globalAlpha = 0.75 * k;
      ctx.fillStyle = '#eef6fb';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (0.85 + 0.25 * (1 - k)), 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9 * k;
      ctx.drawImage(SPR.glowW.img, b.x - b.r * 1.5, b.y - b.r * 1.5, b.r * 3, b.r * 3);
      ctx.globalAlpha = 1;
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------------------
// Into the cloud: he climbs out, makes tracked passes (doubling back), and
// drops back in to hover and fight
// ---------------------------------------------------------------------------
function stwClimb(G, e) {
  e.state = 'climb'; e.st = 0; e.invuln = true; e.vy = Math.min(e.vy, -80); e.beam = null; e.burst = 0;
  Sfx.woosh(0.6);
  if (!G.flags.stwClimbTip) {
    G.flags.stwClimbTip = true;
    G.later(1.4, () => G.say('sand', "He's gone up into the storm! I'm on Harrow's radar. I'll mark his runs for you.", 'tip'));
  }
}

function stwSwoop(G, e) {
  const A = G.ace, side = pick(['L', 'R', 'BL', 'BR']);
  const ph = clamp(A.phase - 2, 0, 1);
  const reenter = () => {
    if (G.state !== 'play' || e.dead || e.state !== 'away' || A.down) return;
    if (G.aceWarn || G.air.some(a => a.ai === aceFlybyAI && !a.dead)) { G.later(0.5, reenter); return; }
    Object.assign(e, { state: 'enter', go: true, st: 0, x: W / 2, y: -80, vx: 0, vy: 180, rot: Math.PI, invuln: true, swoopT: rand(...MK2.SWOOP[ph]) });
  };
  G.stwSwoopEnd = reenter;
  G.later(0.5, () => {
    if (G.state !== 'play' || e.dead || e.state !== 'away' || A.down) return;
    G.aceWarn = { P: acePath(side), side, t: 0, dur: ACE_WARN, opts: { back: ACE_OPP[side], backN: A.phase >= 3 ? 2 : 1 } };
    Sfx.warn();
  });
  // in case the passes never finish (he's brought down mid-dive, say)
  G.later(16, reenter);
}

// the Mk2's health: phases, and down at zero
function mk2OnHit(e) {
  const G = Game, A = G.ace;
  if (A.down) return;
  if (A.hp <= 0) { stwEject(G, e); return; }
  const f = A.hp / A.max, d = A.duel;
  if (A.phase === 1 && f <= MK2.PHASE[0]) {
    A.phase = 2;
    G.say('ace', "Since Crucible I've wondered how this would end, Kestrel. I never thought it would be over my own city.", 'talk');
    if (d && d.state === 'fight') d.swoopT = 0.8;
  }
  if (A.phase === 2 && f <= MK2.PHASE[1]) {
    A.phase = 3;
    G.say('ace', "I was sorry about your number four, Kestrel. I still am. It changes nothing tonight.", 'talk');
    if (d && d.state === 'fight') d.swoopT = 0.8;
  }
}

// ---------------------------------------------------------------------------
// The end: the Mk2 goes in, a chute opens over the Wacht, and he tells his
// own command to take the terms. The storm breaks.
// ---------------------------------------------------------------------------
function stwEject(G, e) {
  const A = G.ace;
  A.down = true; A.hp = 0; G.aceWarn = null;
  const d = A.duel;
  for (const q of [e, d]) if (q && !q.dead) { q.invuln = true; q.ai = eyrieCrashAI; q.ct = 0; q.vy = Math.max(q.vy || 0, 20); q.beam = null; q.burst = 0; }
  if (d && d !== e && (d.state === 'away' || d.state === 'climb')) d.dead = true;
  for (const b of G.eBullets) if (b.missile) explosion(b.x, b.y, 12);
  G.eBullets.length = 0; G.ptOrbs.length = 0; G.stwBolts.length = 0;
  for (const a of G.air) if (a !== e && a !== d && !a.dead) a.ai = eyrieFleeAI;
  G.stwChute = { x: clamp(e.x, 60, W - 60), y: clamp(e.y, 140, H - 280), vx: (e.vx || 0) * 0.3, vy: -30, t: 0, ground: true, fall: 5 };
  G.objectiveHit('ace');
  G.reward(e.x, e.y, 9000, 1200);
  G.shake(12);
  Sfx.music(null);
  // (briefs, so the surrender that follows doesn't jump ahead of them)
  G.say('ace', "...She's finished. Ejecting.", 'brief');
  G.later(1.4, () => G.say('enemy', "Gyrfalcon is down! A chute... there's a chute over the Wacht!", 'brief'));
  G.later(2.6, () => { G.say('tinker', "Good chute, Lead. He's out. We're coming back to you.", 'brief'); stwFlightHome(G); });
  G.later(2.8, () => G.say('ace', "Command, Gyrfalcon. On the open channel. The sky is theirs. Take the terms.", 'brief'));
  G.later(3.0, () => G.say('varga', "All stations, Varga. Hohenwacht has accepted our terms. Hammer, stand down. I say again, stand down.", 'brief'));
  G.later(3.2, () => G.say('hammer', "Hammer Lead. Standing down. Bombs safe, and turning for home.", 'brief'));
  G.later(3.4, () => G.say('juno', "Lead... look up. The storm's breaking.", 'brief'));
  // the storm goes as Juno says it
  const clear = () => { if (G.state !== 'play' && G.state !== 'complete') return; const r = G.radio.cur; if (r && r.who === 'juno') G.stwClear = true; else if (!G.briefActive()) G.stwClear = true; else G.later(0.2, clear); };
  G.later(3.6, clear);
  const done = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.3, done); return; }
    G.stwClear = true;
    G.onBossKilled();
  };
  G.later(5, done);
}

// ---------------------------------------------------------------------------
// Saker and Barbary on his wing, and Tinker and Juno going after them
// ---------------------------------------------------------------------------
function stwPairSpawn(G) {
  G.stwPair = [
    { name: 'Saker', spr: 'falconLead', hx: 140, hy: 150, path: bezPath([170, -100], [140, 300], [140, 150], 2.4), t: -0.2, st: 'enter', x: 170, y: -100, rot: Math.PI },
    { name: 'Barbary', spr: 'falcon', hx: 460, hy: 170, path: bezPath([430, -100], [460, 300], [460, 170], 2.4), t: -0.45, st: 'enter', x: 430, y: -100, rot: Math.PI },
  ];
}
function stwPairBreak(G) {
  if (G.stwBroke) return;
  G.stwBroke = true;
  for (const f of G.stwPair || []) {
    const s = f.hx < W / 2 ? -1 : 1;
    f.st = 'break'; f.t = 0; f.path = bezPath([f.x, f.y], [f.x + s * 160, f.y + 220], [f.x + s * 260, -120], 2.2);
  }
  Sfx.woosh(0.7);
  // Tinker and Juno after them
  const w = G.wing;
  if (w && w.state !== 'gone') { w.state = 'stwChase'; w.foe = G.stwPair && G.stwPair[0]; }
  for (const f of G.ovFlight || []) if (f.state !== 'gone') { f.state = 'stwChase'; f.foe = G.stwPair && G.stwPair[1]; }
}
function stwPairTick(G, dt) {
  for (const f of G.stwPair || []) {
    if (f.st === 'gone') continue;
    f.t += dt;
    if (f.st === 'hold') {
      const x = f.hx + Math.sin(G.t * 1.3 + f.hx) * 14, y = f.hy + Math.sin(G.t * 1.7 + f.hy) * 8;
      f.x = lerp(f.x, x, 1 - Math.exp(-3 * dt)); f.y = lerp(f.y, y, 1 - Math.exp(-3 * dt));
      f.rot = turnToward(f.rot, Math.PI, 3 * dt);
      continue;
    }
    if (f.t < 0) continue;
    const dur = f.st === 'enter' ? 2.4 : 2.2, [nx, ny] = f.path(Math.min(f.t, dur));
    if (Math.hypot(nx - f.x, ny - f.y) > 0.5) f.rot = turnToward(f.rot, headingOf(nx - f.x, ny - f.y), 8 * dt);
    f.x = nx; f.y = ny;
    aceTrail(f, dt);
    if (f.t >= dur) { if (f.st === 'enter') { f.st = 'hold'; f.rot = Math.PI; } else f.st = 'gone'; }
  }
  // the chase: up after them and out of sight
  const chase = (o, dt2) => {
    const foe = o.foe && o.foe.st !== 'gone' ? o.foe : null;
    if (foe) o.vx += ((foe.x - o.x) * 5 - o.vx * 3) * dt2; else o.vx *= Math.exp(-2 * dt2);
    o.vy = Math.max(-620, Math.min(o.vy, -150) - 480 * dt2);
    o.x = clamp(o.x + o.vx * dt2, 20, W - 20); o.y += o.vy * dt2;
    if (o.y < -140) o.state = 'stwAway';
  };
  const w = G.wing;
  if (w && w.state === 'stwChase') { chase(w, dt); w.trailT = (w.trailT || 0) - dt; if (w.trailT <= 0) { w.trailT = 0.04; departTrail(w); } }
  for (const f of G.ovFlight || []) if (f.state === 'stwChase') { chase(f, dt); f.trailT = (f.trailT || 0) - dt; if (f.trailT <= 0) { f.trailT = 0.04; departTrail(f); } }
}
function departTrail(o) {
  for (const k of [-1, 1]) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.x + k * 22, y: o.y + 18, size: 2.5, grow: 9, life: 0.6, alpha: 0.35, layer: 'high' });
}
// back in from behind once it's over
function stwFlightHome(G) {
  const p = G.player, w = G.wing;
  if (w && w.state === 'stwAway') Object.assign(w, { state: 'form', x: clamp(p.x - 70, 30, W - 30), y: H + 60, vx: 0, vy: -200 });
  for (const f of G.ovFlight || []) if (f.state === 'stwAway' || f.state === 'stwChase') Object.assign(f, { state: 'join', x: clamp(p.x + f.ox, 30, W - 30), y: H + 90, vx: 0, vy: -240 });
}
function stwDrawPair(ctx, G) {
  for (const f of G.stwPair || []) {
    if (f.st === 'gone' || f.y < -80 || f.y > H + 80 || f.t < 0) continue;
    drawSpr(ctx, SPR[f.spr], f.x + 16, f.y + 28, f.rot, 1, 0.3, 1, 'shadow');
    ctx.globalCompositeOperation = 'lighter';
    const tx = f.x - dirX(f.rot) * 30, ty = f.y - dirY(f.rot) * 30, fl = rand(0.85, 1.2);
    ctx.drawImage(SPR.glowO.img, tx - 9 * fl, ty - 9 * fl, 18 * fl, 18 * fl);
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR[f.spr], f.x, f.y, f.rot);
  }
}

// ---------------------------------------------------------------------------
// Hammer's spare pallets: a bomber passes high over the fight and kicks one out
// ---------------------------------------------------------------------------
function stwSupply(G) {
  // ('spare': armor, and special ammo as well if you're carrying the EMP)
  const kinds = ['ammoMain', 'repair', 'spare', 'ammoMain'];
  let i = 0;
  const next = () => {
    const A = G.ace;
    if (G.state !== 'play' || !A || A.down) return;
    G.stwDrops.push({ x: pick([150, 300, 450]), y: H + 100, t: 0, i: i % 3, rot: 0, flash: 0, kind: kinds[i++ % kinds.length], dropped: false });
    if (!G.flags.stwPallet) { G.flags.stwPallet = true; G.later(0.8, () => G.say('hammer', "Hammer Six, kicking a pallet out over you, Kestrel. Don't say we never gave you anything.", 'talk')); }
    G.later(34, next);
  };
  G.later(22, next);
}
function stwDropTick(G, dt) {
  const L = G.stwDrops;
  for (const e of L) {
    e.t += dt; e.y -= 150 * dt;
    if (!e.dropped && e.y < 440) {
      e.dropped = true;
      if (e.kind !== 'spare') spawnPickup(e.kind, e.x, e.y + 20);
      else if (G.player.loadout && ['emp', 'moab'].includes(G.player.loadout.special)) { spawnPickup('repair', e.x - 18, e.y + 20); spawnPickup('ammoSpecial', e.x + 18, e.y + 20); }
      else spawnPickup('repair', e.x, e.y + 20);
    }
  }
  if (L.some(e => e.y < -160)) G.stwDrops = L.filter(e => e.y >= -160);
}

// ---------------------------------------------------------------------------
// The Wacht under the duel: the fortress, the Crown in pieces on its roof
// ---------------------------------------------------------------------------
function stwDrawWacht(ctx, G) { crnDrawWreck(ctx, G, CRN.X, groundY(STW.FORT_D)); }   // (as Hohenwacht left it: hohenwacht.js)

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function stormwakeScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(40, 'varga', "All Kestrel, Varga. Every squadron they have is on the ground tonight. The storm's done that for us.");
  brief(60, 'hammer', "Hammer Lead. Twelve heavies, five minutes behind you, under the cloud. Find us a way in to the Wacht, Kestrel.");
  brief(80, 'tinker', "Coming in over Sturmhaven, Lead. I can barely see the water.");

  // --- the sea and Sturmhaven
  wave(1450, { type: 'swarm', n: 8 });
  chat(1500, 'tinker', "Drones! Nothing with a pilot's flying in this, but they don't need to see.");
  wave(1700, { type: 'swarm', n: 8, from: 'left', y: 260 });
  wave(1950, { type: 'kite', xs: [200, 400] });
  chat(2050, 'enemy', "Sturmhaven to all batteries. Aircraft over the harbour. In this? They're mad.");
  wave(2150, { type: 'swarm', n: 10 });
  wave(2250, { type: 'gunbox', n: 2, x: 300 });
  wave(2450, { type: 'kite', xs: [150, 300, 450] });
  wave(2750, { type: 'swarm', n: 8, from: 'right', y: 240 });
  wave(3000, { type: 'transport', x: 300, drop: 'repair', escorts: true });
  wave(3250, { type: 'sabre', xs: [150, 450] });
  chat(3320, 'juno', "Sabres! Somebody's flying after all.");
  wave(3550, { type: 'swarm', n: 10 });
  wave(3800, { type: 'kite', xs: [200, 400] });
  wave(4000, { type: 'swarm', n: 8, from: 'left', y: 300 });

  // --- lull 1
  brief(STW.LULL1, 'sand', "Kestrel, Sand. The guns ahead are laid by Stormeye radar. They can see you through the cloud, and they'll see Hammer.");
  brief(STW.LULL1 + 20, 'hammer', "Every one of those dishes you knock out is a gun that's blind when we come over. Take out all you can.");

  // --- the radar belt
  wave(5350, { type: 'swarm', n: 10 });
  chat(5420, 'tinker', "Dishes marked, Lead. Big ones. You can't miss them, even in this.");
  wave(5550, { type: 'kite', xs: [150, 450] });
  chat(5900, 'enemy', "Stormeye stations, you have them. Lay it on them.");
  wave(5850, { type: 'swarm', n: 8, from: 'right', y: 220 });
  wave(6100, { type: 'sabre', xs: [150, 300, 450] });
  wave(6250, { type: 'gunbox', n: 3, x: 300 });
  wave(6400, { type: 'swarm', n: 10, from: 'left', y: 280 });
  wave(6650, { type: 'kite', xs: [200, 400] });
  wave(6900, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(7150, { type: 'swarm', n: 10 });
  wave(7400, { type: 'kite', xs: [150, 300, 450] });
  wave(7650, { type: 'sabre', xs: [150, 450] });
  wave(7900, { type: 'swarm', n: 10, from: 'right', y: 260 });
  wave(8100, { type: 'kite', xs: [200, 400] });

  // --- lull 2
  brief(STW.LULL2, 'hammer', "Hammer Lead, three minutes out. Whatever you're doing up there, Kestrel, keep doing it.");
  brief(STW.LULL2 + 20, 'varga', "Still nothing from Hohenwacht. Keep going.");

  // --- the inner ring
  chat(9660, 'juno', "Inner ring's ahead, Lead. Towers on every corner.");
  wave(9700, { type: 'swarm', n: 10 });
  chat(10000, 'enemy', "All guns round the Wacht. They're coming straight for us.");
  wave(9950, { type: 'kite', xs: [150, 450] });
  wave(10200, { type: 'sabre', xs: [150, 300, 450] });
  wave(10300, { type: 'gunbox', n: 3, x: 300 });
  wave(10450, { type: 'swarm', n: 12, from: 'left', y: 240 });
  wave(10700, { type: 'kite', xs: [150, 300, 450] });
  wave(10950, { type: 'transport', x: 440, drop: 'repair', escorts: true });
  wave(11200, { type: 'swarm', n: 12 });
  wave(11450, { type: 'sabre', xs: [150, 450] });
  wave(11650, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(11800, { type: 'kite', xs: [200, 400] });
  wave(12000, { type: 'swarm', n: 10, from: 'right', y: 260 });

  // --- lull 3: the Wacht
  brief(STW.LULL3, 'varga', "Kestrel, Varga. Hammer is two minutes out. Hohenwacht still hasn't answered.");
  brief(STW.LULL3 + 20, 'tinker', "There's the Wacht, Lead. What's left of the Crown is still smoking on the roof.");
  brief(STW.LULL3 + 40, 'sand', "Kestrel... something's coming down out of the cloud over the Wacht. It's the Mk2.");
  S.push({ d: STW.BOSS, boss: true });
  return S;
}

const STORMWAKE_ZONES = [[0, 'The Nordsee'], [STW.SHORE - 300, 'Sturmhaven'], [STW.LULL1 + 800, 'The radar belt'], [STW.INNER, 'The inner ring'], [STW.LULL3, 'The Wacht']];
const STORMWAKE_OBJECTIVES = [
  { id: 'radar', label: 'Knock out the Stormeye radar sites', bonus: 800, total: 8, need: 6 },
  { id: 'ace', label: 'Bring down Gyrfalcon', bonus: 3000, hidden: true, total: 1 },
];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function stormwakeInit(G) {
  aceInit(G);
  const A = G.ace;
  A.hp = A.max = MK2.HP;
  A.full = true; A.onHit = mk2OnHit; A.burstN = MK2.BURST; A.phase = 1;
  A.passFloor = 0; A.flak2 = true; A.passShots = stwPassShots; A.passDur = MK2.PASS_DUR; A.lines = {}; A.tracked = true;
  G.ptOrbs = [];
  act4Init(G);
  wingInit(G);
  // (Tinker has lines to the end)
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.4);
  ovFlightInit(G);
  G.ovFlight = G.ovFlight.filter(f => f.i === 0);   // Kestrel flies as three
  G.stwStorm = 1; G.stwClear = false; G.stwFlash = 0; G.stwFork = null; G.stwFlashT = 4;
  G.stwBolts = []; G.stwPair = null; G.stwBroke = false; G.stwDrops = []; G.stwChute = null;
}

function stormwakeUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  updatePtOrbs(G, dt);
  stwBoltTick(G, dt);
  stwPairTick(G, dt);
  stwDropTick(G, dt);
  if (G.stwChute && !tickPilotChute(G.stwChute, dt)) G.stwChute = null;
  for (const e of G.eBullets) if (e.llr && chance(G.dt * 30)) FX.add({ kind: 'smoke', x: e.x - e.vx * 0.02, y: e.y - e.vy * 0.02, size: 2.5, grow: 7, life: 0.5, alpha: 0.4, layer: 'low' });
  // his passes from the cloud
  const w = G.aceWarn;
  if (w) {
    w.t += dt;
    if (w.t >= w.dur) {
      G.aceWarn = null;
      if (G.state === 'play' && !G.ace.down) {
        const extra = Object.assign({ draw: mk2Draw }, w.opts);
        if (!extra.back) extra.onExit = () => G.later(0.5, () => G.stwSwoopEnd && G.stwSwoopEnd());
        launchAce(w.P, false, extra);
      }
    }
  }
  // the storm: lightning now and then; it breaks at the very end
  G.stwFlash = Math.max(0, G.stwFlash - dt * 4);
  if (G.stwClear) G.stwStorm = Math.max(0, G.stwStorm - dt / 8);
  G.stwFlashT -= dt;
  if (G.stwFlashT <= 0 && G.stwStorm > 0.5) { G.stwFlashT = rand(6, 11); stwFlash(G, rand(0.5, 0.9)); }
  // for the test pilot: G.hazards is rebuilt in act4Update, so these go in after it
  // (the tempest's rings only once they're about to strike: as a pilot sees them, closing in)
  for (const b of G.stwBolts) if (b.hit < 0 && (!b.tp || b.dur - b.t < 0.6)) G.hazards.push({ x: b.x, y: b.y, r: b.r + 12 });
  const e = G.ace && G.ace.duel;
  if (e && !e.dead && e.beam) {
    const b = e.beam, [ex, ey] = mk2Eye(e);
    if (b.kind === 'lance') G.hazards.push({ lane: true, x: ex, y: ey, ang: b.a, hw: MK2.LANCE.HW + 14 });
    else if (b.kind === 'twin') for (const k of [-1, 1]) { const [tx, ty] = mk2Tip(e, k); G.hazards.push({ lane: true, x: tx, y: ty, ang: b.c + k * b.half, hw: MK2.TWIN.HW + 12 }); }
    else G.hazards.push({ sweep: true, x: ex, y: ey, ang: b.a, dir: Math.sign(b.a1 - b.a0), span: Math.abs(b.a1 - b.a) + 0.15 });
  }
}

function stormwakeJumped(G) { G.aceWarn = null; }

function stormwakeStartBoss(G) {
  G.targetScroll = 0;
  G.aceWarn = null;
  const o = G.objectives.find(q => q.id === 'ace');
  if (o && o.hidden) { o.hidden = false; UI.updateObjectives(G); }
  G.showBanner('WARNING', 'Aurora Mk2', 3.4, PC.redHi);
  stwFlash(G, 1, true);
  G.later(0.4, () => { stwSpawnMk2(G); stwPairSpawn(G); });
  G.say('ace', "Two million people under this storm, Kestrel. I'm what's left over them.", 'brief');
  G.say('tinker', "Saker's on his wing, and Barbary with her. Juno, they're ours.", 'brief');
  G.say('juno', "Right behind you.", 'brief');
  G.say('tinker', "He's yours, Lead.", 'brief');
  // Saker and Barbary break as Juno answers, and Tinker and Juno go after them
  const brk = () => {
    if (G.state !== 'play') return;
    const r = G.radio.cur;
    if ((r && r.who === 'juno') || !G.briefActive()) stwPairBreak(G); else G.later(0.15, brk);
  };
  G.later(1.5, brk);
  // the fight begins once the radio's quiet
  const go = () => {
    if (G.state !== 'play') return;
    const e = G.ace.duel;
    if (!e || G.briefActive()) { G.later(0.25, go); return; }
    stwPairBreak(G);
    e.go = true;
    stwFightOn(G);
  };
  G.later(3, go);
}

// once it's on: Hammer's pallets, and word of the fight out of sight
function stwFightOn(G) {
  const A = G.ace;
  stwSupply(G);
  const live = () => G.state === 'play' && !A.down;
  G.later(30, () => { if (live()) G.say('juno', "Barbary's hit! He's out of it, Lead. Good chute.", 'talk'); });
  G.later(58, () => { if (live()) G.say('saker', "Gyrfalcon, I'm hit. I can't stay with them.", 'talk'); });
  G.later(60.6, () => { if (live()) G.say('ace', "Go home, Saker. That's an order.", 'talk'); });
  G.later(64, () => { if (live()) G.say('tinker', "Saker's heading home, Lead. We'll keep the sky clear round you. He's all yours.", 'talk'); });
}

function stormwakeBar(G) {
  const A = G.ace, e = A && A.duel;
  if (!e || A.down) return null;
  return ['GYRFALCON  AURORA MK2', A.hp / A.max, A.phase === 1 ? 'STORMCALL' : A.phase === 2 ? 'INTO THE CLOUD' : 'EVERYTHING'];
}

function stormwakeDrawGround(ctx, G) { stwDrawWacht(ctx, G); }
function stormwakeDrawSky(ctx, G) {
  stwWash(ctx, G);
  stwDrawMarks(ctx, G);
  ovDrawFlight(ctx, G, true);
}
function stormwakeDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  for (const e of G.stwDrops) { drawSpr(ctx, SPR.rBomber, e.x + 30, e.y + 46, 0, 0.9, 0.25, 1, 'shadow'); ovDrawBomber(ctx, e); }
  ovDrawFlight(ctx, G, false);
  stwDrawPair(ctx, G);
  stwDrawBeams(ctx, G);
  if (G.stwChute) drawPilotChute(ctx, G.stwChute);
  stwDrawStrikes(ctx, G);
  stwRain(ctx, G);
}

// the beams, the orbs
function stwDrawBeams(ctx, G) {
  const A = G.ace, e = A && A.duel;
  if (e && !e.dead && e.beam) {
    const b = e.beam, [ex, ey] = mk2Eye(e);
    if (b.kind === 'lance') {
      if (b.st === 'aim') drawAimLine(ctx, ex, ey, b.a, BEAM_FAR, false, clamp(b.t / 0.4 + 0.3, 0.3, 1));
      else if (b.st === 'lock') drawAimLine(ctx, ex, ey, b.a, BEAM_FAR, true);
      else drawBeam(ctx, ex, ey, b.a, BEAM_FAR, MK2.LANCE.HW, clamp((MK2.LANCE.FIRE - b.t) / 0.1, 0, 1), false);
    } else if (b.kind === 'twin') {
      for (const k of [-1, 1]) {
        const [tx, ty] = mk2Tip(e, k);
        if (b.st === 'aim') {
          // both lines open wide, and dots where they'll close to
          drawAimLine(ctx, tx, ty, b.c + k * b.half, BEAM_FAR, false, clamp(b.t / 0.4 + 0.3, 0.3, 1));
          ctx.fillStyle = PC.redHi; ctx.globalAlpha = 0.6 * clamp(b.t / 0.5, 0, 1);
          for (let u = 60; u < 700; u += 26) ctx.fillRect(tx + dirX(b.c + k * MK2.TWIN.SHUT) * u - 1, ty + dirY(b.c + k * MK2.TWIN.SHUT) * u - 1, 2, 2);
          ctx.globalAlpha = 1;
        } else if (b.st === 'lock') drawAimLine(ctx, tx, ty, b.c + k * b.half, BEAM_FAR, true);
        else drawBeam(ctx, tx, ty, b.c + k * b.half, BEAM_FAR, MK2.TWIN.HW, clamp((MK2.TWIN.FIRE + MK2.TWIN.HOLD - b.t) / 0.1, 0, 1), false);
      }
    } else if (b.st === 'wind') {
      drawSweepWarn(ctx, ex, ey, b.a0, b.a1, clamp(b.t / 0.35 + 0.25, 0.25, 1));
    } else {
      drawSweepWarn(ctx, ex, ey, b.a, b.a1, 1, { firing: true });
      drawBeam(ctx, ex, ey, b.a, BEAM_FAR, MK2.SWEEP.HW, 1, false);
    }
  }
  for (const o of G.ptOrbs) {
    const k = o.t / MK1.ORB.SPLIT, r = 7 + 3 * Math.sin(o.t * 30) * k;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 + 0.4 * k;
    ctx.drawImage(SPR.glowW.img, o.x - r * 1.6, o.y - r * 1.6, r * 3.2, r * 3.2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.ptOrb, o.x, o.y, o.t * 6);
  }
}

// the Mk2: afterimages when it darts, the lenses glowing as it charges,
// hover nozzles in the fight and the burner on its passes
function mk2Draw(ctx, e) {
  if (e.state === 'away') return;
  const s = SPR.mk2, hover = e.duel && (e.state === 'fight' || e.state === 'enter') && e.ai !== eyrieCrashAI;
  for (const g of e.ghosts || []) drawSpr(ctx, s, g.x, g.y, g.rot, 1, 0.35 * (1 - g.t / 0.35), 1 - Math.abs(g.bank || 0) * 0.3, 'white');
  ctx.globalCompositeOperation = 'lighter';
  const f = rand(0.8, 1.15);
  if (!hover) {
    const tx = e.x - dirX(e.rot) * 34, ty = e.y - dirY(e.rot) * 34;
    ctx.drawImage(SPR.glowC.img, tx - 13 * f, ty - 13 * f, 26 * f, 26 * f);
    ctx.drawImage(SPR.glowW.img, tx - 5, ty - 5, 10, 10);
  } else {
    const c = Math.cos(e.rot), sn = Math.sin(e.rot);
    for (const k of [-1, 1]) {
      const nx = e.x + c * 14 * k, ny = e.y + sn * 14 * k;
      ctx.drawImage(SPR.glowC.img, nx - 10 * f, ny - 10 * f, 20 * f, 20 * f);
    }
  }
  const b = e.beam, charge = b ? (b.st === 'fire' ? 1 : 0.4 + 0.5 * clamp(b.t / 0.8, 0, 1)) : 0.25;
  const [ex, ey] = mk2Eye(e);
  ctx.globalAlpha = b && b.kind === 'twin' ? 0.3 : charge;
  ctx.drawImage(SPR.glowC.img, ex - 9, ey - 9, 18, 18);
  ctx.globalAlpha = b && b.kind === 'twin' ? charge : 0.25;
  for (const k of [-1, 1]) { const [tx, ty] = mk2Tip(e, k); ctx.drawImage(SPR.glowC.img, tx - 7, ty - 7, 14, 14); }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const sx = 1 - Math.abs(e.bank || 0) * 0.3;
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.75, sx, 'white');
}

// ---------------------------------------------------------------------------
// Art (nose-up)
// ---------------------------------------------------------------------------
function drawMk2Spr(g) {
  // the Aurora Mk2: the Mk1's forward-swept planform, longer in the wing,
  // sealed and storm-grey, with a lens pod on each wingtip for the twin
  // lances. Gyrfalcon's colours still: the crimson spine, bone-white tips.
  const metal = linGrad(g, 0, -12, 0, 30, ['#41454b', '#15171a']);
  both(s => {
    polyS(g, [[5, 6], [29, -6], [33, -2], [32, 6], [7, 22]], s); fillStroke(g, metal, '#08090a');
    // two energy lines along the wing
    g.beginPath(); g.moveTo(8 * s, 13); g.lineTo(28 * s, -1); g.strokeStyle = '#a8d8e8'; g.lineWidth = 1.4; g.stroke();
    g.beginPath(); g.moveTo(9 * s, 18); g.lineTo(27 * s, 5); g.strokeStyle = '#5d8aa0'; g.lineWidth = 0.9; g.stroke();
    // the wingtip pod and its lens
    const px = 32 * s;
    g.beginPath(); g.roundRect(px - 3, -14, 6, 18, 2); fillStroke(g, '#d3cbb4', '#5a2116', 0.7);
    g.beginPath(); g.arc(px, -13, 2, 0, TAU); fillStroke(g, '#bfe3ee', '#08090a', 0.5);
    // tail planes
    polyS(g, [[4, 22], [16, 28], [16, 33], [4, 31]], s); fillStroke(g, metal, '#08090a');
    // canards
    polyS(g, [[3.6, -22], [13, -16], [13, -13], [3.6, -15]], s); fillStroke(g, metal, '#08090a', 0.6);
    // vector nozzles at the wing roots
    g.beginPath(); g.arc(13.5 * s, 15, 3.4, 0, TAU); fillStroke(g, '#1b1d1a', '#050605', 0.6);
    g.fillStyle = '#8fd0e6'; g.fillRect(13.5 * s - 1.2, 13.8, 2.4, 2.4);
  });
  symPath(g, [[0, -41], [2.4, -34], [5, -23], [6.4, -8], [7.4, 6], [7.4, 24], [5.4, 32], [0, 33]]);
  fillStroke(g, linGrad(g, -7.4, 0, 7.4, 0, ['#101215', '#33373c', '#5a5f66', '#2e3236', '#0d0e10']), '#050605', 0.9);
  both(s => { polyS(g, [[2.4, -34], [6.8, -15], [6.4, -8], [5, -23]], s); fillStroke(g, '#202328', '#050605', 0.4); });
  // the nose lens, ringed
  g.beginPath(); g.arc(0, -35, 3.2, 0, TAU); fillStroke(g, '#1b1d1a', '#050605', 0.5);
  g.beginPath(); g.arc(0, -35, 2.1, 0, TAU); fillStroke(g, '#bfe3ee', '#050605', 0.5);
  g.fillStyle = '#b8483a'; g.fillRect(-0.9, -28, 1.8, 58);
  canopy(g, 0, -16, 3, 7, ['#a8d8e8', '#2c444c']);
  both(s => { g.beginPath(); g.arc(3 * s, 32, 2.3, 0, TAU); fillStroke(g, '#0e0f0d', '#050605', 0.5); });
  // his mark
  both(s => { polyS(g, [[16, 4], [20, 7], [16, 6.6], [12, 7]], s); g.fillStyle = '#ebe2c8'; g.fill(); });
}

function buildStormwakeSprites() {
  SPR.mk2 = new PSprite(74, 86, drawMk2Spr);
}
