'use strict';
// ---------------------------------------------------------------------------
// Operation Lifeline (Act III, mission 18): Tinker punched out over the Orlen
// plain and her beacon has been calling from the Ammer woods all night, thirty
// miles behind their lines. You fly alone, as cover for the rescue
// helicopter Dustoff One.
//
// The way in: Dustoff One flies with you. Flak traps on the ground lay their
// guns on it (marked, like every strike on a friendly), fighter pairs make
// strafing runs and Lancers fire marked missiles at it.
// The clearing: Dustoff One lands by Tinker's wreck and the medics go into
// the trees for her. Hunter tanks close in from the woods and stop to shell
// the helicopter. Hold until the medics have her aboard and it can lift.
// If Dustoff One is lost, so is the mission.
// ---------------------------------------------------------------------------

const LF = {
  RIVER: 3000, VILL0: 3900, VILL1: 4700,
  BOSS: 6900, GEN_END: 10400,
  HP: 350, HOLD: 75, HEAL: 50,
  LAND_Y: 560,                 // where Dustoff One sets down (screen)
  WRECK: [150, 7400],          // Tinker's Shrike, in the clearing (world x, d)
  CHUTE: [96, 7490],           // her parachute, caught in a tree
};
const LF_STOPS = [[-1e9, [82, 90, 58]], [LF.RIVER, [78, 86, 56]], [LF.VILL0, [92, 90, 64]], [LF.VILL1 + 200, [76, 86, 54]], [1e9, [76, 86, 54]]];
const LF_GLADE = [300, LF.BOSS + 440];                 // the middle of the clearing
const LF_FURROW = [[318, 7622], [262, 7534], [214, 7470], [176, 7428], [154, 7404]];   // where her jet came in

function generateLifeline(seed) {
  const R = makeRng(seed ^ 0x11fe11e5), m = { seed, stops: LF_STOPS, shadeGround: shadeLifeline, paint: paintLifeline, end: LF.GEN_END };
  const p1 = R() * TAU, p2 = R() * TAU, p3 = R() * TAU, V0 = LF.VILL0, V1 = LF.VILL1;
  m.ox = R() * 200; m.oy = R() * 200;
  // a forest road; it leaves to the east before the clearing
  m.roadX = d => 470 + 34 * Math.sin(d * 0.0009 + p1) + 6 * Math.sin(d * 0.0031 + 1.1) + 260 * smooth01(6480, 7150, d);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = 7300;
  m.roads = [{ x: m.roadX, d0: -200, d1: m.road1, half: 11, arc: true }];
  m.onRoad = (x, d, r) => d < m.road1 + r && Math.abs(x - m.roadX(d)) < 16 + r;
  const roadA = d => Math.atan2(m.roadDX(d), 1);
  const wob = x => 11 * Math.sin(x * 0.012 + p2) + 6 * Math.sin(x * 0.037 + p3);
  m.riverS = x => LF.RIVER - 40 + wob(x); m.riverN = x => LF.RIVER + 40 + wob(x + 40) * 0.9;
  const bank = (x, d) => Math.max(m.riverS(x) - d, d - m.riverN(x));
  m.ponds = [landBlob(R, 150, 1240, 74, 0.8), landBlob(R, 224, 6460, 60, 0.9)];
  m.onWater = (x, d) => bank(x, d) < 2 || m.ponds.some(b => blobInside(b, x, d) > -4);
  m.inGlade = (x, d, r) => ((x - LF_GLADE[0]) / (175 + r)) ** 2 + ((d - LF_GLADE[1]) / (230 + r)) ** 2 < 1;
  m.reserve = m.inGlade;

  const T = boxTools(m, landTools(m)), { prop, patch, link, isFree } = T;
  const bx = m.roadX(LF.RIVER); prop('roadbridge', 106, 0, bx, (m.riverS(bx) + m.riverN(bx)) / 2);

  // ---- forest rides, timber stacked where they meet the road, a forester's house ----
  for (const [d, s, dy] of [[620, -1, 60], [1660, -1, -70], [1980, 1, 40], [2620, -1, 90], [3420, -1, -40], [5230, -1, 70], [5600, 1, -30], [5820, -1, -60], [6240, -1, 40]]) {
    const x0 = m.roadX(d), x1 = s > 0 ? 640 : 250 + R.range(-40, 40), y1 = d + dy * 0.6; link('dirt', 9, x0, d, x1, y1); if (s < 0) link('dirt', 9, x1, y1, -40, d + dy + R.range(-50, 50));
    for (let i = 0; i < 3; i++) { const x = x0 + s * (44 + i * 34), q = d + dy * 0.6 * (44 + i * 34) / Math.abs(x1 - x0) + (i % 2 ? 24 : -24); if (x > 10 && x < 590 && isFree(x, q, 16) && !m.onRoad(x, q, 14) && bank(x, q) > 26) { prop('logs', R.int(0, 5), R.range(-0.15, 0.15), x, q, 18); patch('earth', x - 22, x + 22, q - 16, q + 16, { c: 8, n: 9 }); } }
  }
  prop('house', 5, 0, m.roadX(900) - 62, 900, 24); prop('shedbox', 1, 0.1, m.roadX(900) - 96, 884, 10); patch('lawn', m.roadX(900) - 116, m.roadX(900) - 34, 862, 940, { c: 12, n: 8 }); link('dirt', 8, m.roadX(894), 894, m.roadX(900) - 44, 894);
  for (const [x, d] of [[210, 420], [90, 1980], [330, 3560], [120, 5320], [330, 6320]]) if (isFree(x, d, 12)) prop('hide', 0, R.range(-0.5, 0.5), x, d, 9);

  // ---- Ammerdorf, burnt out, in fields gone wild ----
  const wild = ['rough', 'pasture', 'rough', 'hay', 'stubble', 'pasture'], type = (v, col) => wild[Math.abs(v * 7 + col * 3 | 0) % 6];
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: m.roadX, s, d0: V0 - 440, d1: V1 + 310, n: s < 0 ? 3 : 1, gaps: [[V0 - 20, V1 + 20]], type }));
  landVillage(m, R, T, { x: m.roadX, a: roadA, v0: V0 - 20, v1: V1 + 20, ruin: 0.72, big: 0.1, church: { s: -1, v: V0 + 380, k: 0, ruin: true }, fits: (x, d, r) => x > 8 && x < W - 8 });
  m.craters = [];
  for (let i = 0; i < 46; i++) { const x = R.range(0, W), d = R.range(V0 - 260, V1 + 240), r = R.range(5, 14); if (!m.onRoad(x, d, r) && isFree(x, d, r)) m.craters.push({ x, d, r, wet: R.chance(0.3) }); }
  for (let i = 0; i < 8; i++) { const x = R.range(30, 440), d = R.range(V0 - 200, V1 + 200); if (isFree(x, d, 22) && !m.onRoad(x, d, 22)) prop('wreck', R.int(0, 11), R() * TAU, x, d, 20); }

  m.reserved = (x, d, r) => bank(x, d) < 22 + r || m.ponds.some(b => blobInside(b, x, d) > -14 - r) || m.reserve(x, d, r) || !isFree(x, d, r + 2);
  const blocked = (x, d, r) => m.onRoad(x, d, r + 1) || bank(x, d) < 8 + r || m.ponds.some(b => blobInside(b, x, d) > -8 - r) || !isFree(x, d, r) || T.onLink(x, d, r);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 1) || T.onLink(x, d, r), road: (x, d) => m.roadX(d) });
  dressParcels(m, R, m.grids, blocked);

  // ---- the Ammer woods: beech and oak in the south, pine in the north; glades; and the clearing ----
  const swath = { ax: 318, ad: 7622, bx: 470, bd: 7920 };      // the trees she took the tops off, coming in
  m.wood = (x, d) => {
    const f = 1 - smooth(V0 - 500, V0 - 430, d) * (1 - smooth(V1 + 300, V1 + 370, d)); if (f < 0.05) return -1;
    const e = Math.hypot((x - LF_GLADE[0]) / 182, (d - LF_GLADE[1]) / 238), g = Noise.at(x / 9 + m.oy, d / 11 + m.ox);
    return Noise.at(x / 5 + m.ox, d / 5 + m.oy) * 0.6 + Noise.at(x / 1.7 + m.oy, d / 1.7) * 0.3 + 0.2 - (1 - f) - 0.55 * (1 - smooth(18, 42, Math.abs(x - m.roadX(d)))) - 0.5 * smooth(0.6, 0.68, g) - 0.6 * (1 - smooth(20, 60, bank(x, d))) + 0.3 * smooth(6900, 7100, d) - 3 * (1 - smooth(0.94, 1.12, e));
  };
  for (let d = -80; d < LF.GEN_END; d += 15) for (let x = -10; x < W + 12; x += 15) {
    const X = x + R.range(-6, 6), D = d + R.range(-6, 6), f = m.wood(X, D), r = R.range(6.5, 12);
    if (f < 0.42) { if (f > 0.16 && R.chance(0.12) && !blocked(X, D, 5) && !m.inGlade(X, D, 0)) m.props.push({ k: 'bush', v: R.int(0, 5), a: 0, x: X, d: D }); continue; }
    if (blocked(X, D, r - 3)) continue;
    if (segDist(swath, X, D) < 24) { if (R.chance(0.5)) prop('stump', R.int(0, 11), 0, X, D); continue; }
    landTree(m, R, X, D, r, D < LF.RIVER ? 0.3 : D < V0 ? 0.45 : 0.78);
  }
  for (const [x, d, r] of [[LF.CHUTE[0], LF.CHUTE[1] - 6, 13], [LF.CHUTE[0] - 22, LF.CHUTE[1] + 12, 11], [LF.CHUTE[0] + 14, LF.CHUTE[1] + 20, 12]]) m.props.push({ k: 'pine', r, v: 1, m: 'pine', x, d });
  for (let i = 0; i < 26; i++) { const a = R() * TAU, q = R.range(0.55, 0.96), x = LF_GLADE[0] + Math.cos(a) * 175 * q, d = LF_GLADE[1] + Math.sin(a) * 230 * q; if (dist2(x, d, 300, LF.BOSS + 330) > 84 ** 2 && dist2(x, d, ...LF.WRECK) > 56 ** 2 && LF_FURROW.every(p => dist2(x, d, ...p) > 40 ** 2)) m.props.push(R.chance(0.6) ? { k: 'bush', v: R.int(0, 5), a: 0, x, d } : { k: 'stump', v: R.int(0, 11), a: 0, x, d }); }
  for (let x = -14; x < W + 14; x += 10) for (const [e, s] of [[m.riverS(x), -1], [m.riverN(x), 1]]) { const r = R.range(6, 10), d = e + s * R.range(15, 24); if (Math.abs(x - bx) > 44 && Noise.at(x / 4 + s * 50 + m.ox, 44) > 0.45 && isFree(x, d, r)) landTree(m, R, x, d, r, 0); }
  m.props.sort((q, w) => q.d - w.d);
  return m;
}

function* shadeLifeline(c) {
  const { m, d1, cw, ch } = c, U = 1 / PX, P = landPainter(c), { X, tint, set } = P, [gx, gd] = LF_GLADE, [wx, wd] = LF.WRECK, ld = LF.BOSS + 330;
  const S = Array.from(X, x => m.riverS(x)), N = Array.from(X, x => m.riverN(x));
  for (let j = 0; j < ch; j++) {
    if (j && j % 40 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX), rows = P.rows(m.grids, d), wet = Math.abs(d - LF.RIVER) < 110, ponds = m.ponds.filter(b => Math.abs(b.d - d) < b.r + 20), glade = Math.abs(d - gd) < 290;
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      if (wet && P.river(o, Math.max(S[i] - d, d - N[i]) + (n - 0.5) * 5, x, d - (S[i] + N[i]) / 2, x, d, n, gr)) continue;
      if (ponds.length && P.lake(o, Math.max(...ponds.map(b => blobInside(b, x, d))) + (n - 0.5) * 8, x, d, n, gr)) continue;
      if (P.fields(o, rows, x, d, n, gr)) continue;
      const w = m.wood(x, d), z = (gr - 0.5) * 14 + (n - 0.5) * 26;
      if (w < 0.42) tint(o, 92 + z, 104 + z, 54 + z, 0.6);
      heathGround(P, m, o, x, d, n, gr, w + 0.06);
      if (!glade) continue;
      const e = Math.hypot((x - gx) / 180, (d - gd) / 236) + (n - 0.5) * 0.1; if (e > 1.06) continue;
      // long grass, gone to seed
      const k = 1 - smooth(0.86, 1.06, e), t = Noise.at(x / 1.2 + d / 7, d / 3.4), y = (t - 0.5) * 44 + (gr - 0.5) * 16; tint(o, 112 + y, 122 + y, 66 + y * 0.8, 0.86 * k); if (gr > 0.988 && t > 0.5) tint(o, 190, 178, 104, 0.55 * k); else if (gr < 0.006) tint(o, 186, 180, 166, 0.5 * k);
      // laid flat in a whorl under the helicopter
      const lq = Math.hypot(x - 300, d - ld); if (lq < 58 + n * 10) { const a = Math.atan2(d - ld, x - 300), v = Math.sin(a * 13 + lq * 0.13 + n * 11) * 3.5 + (n - 0.5) * 26 + (gr - 0.5) * 12; tint(o, 132 + v, 132 + v, 80 + v, 0.75 * (1 - smooth(34, 62, lq + (n - 0.5) * 24))); }
      // the furrow, earth thrown up along it, and the burnt ground round the wreck
      if (d > 7380 && d < 7650) {
        const f = distToPolyline(x, d, LF_FURROW) + (n - 0.5) * 7;
        if (f < 11) { const v = (gr - 0.5) * 24 + (n - 0.5) * 34 - (f < 5 ? 14 : 0); set(o, [90 + v, 77 + v, 54 + v]); } else if (f < 18) { const v = (gr - 0.5) * 24 + (n - 0.5) * 20; tint(o, 132 + v, 112 + v, 78 + v, 0.85); }
      }
      const b = Math.hypot(x - wx, (d - wd) * 1.1) + (n - 0.5) * 26 + (Noise.at(x / 2, d / 2) - 0.5) * 22; if (b < 50) { const v = (gr - 0.5) * 14 + (n - 0.5) * 16; tint(o, 42 + v, 38 + v, 32 + v, 0.9 * (1 - smooth(30, 50, b))); }
    }
  }
  landPatches(c, P);
  yield;
  landRoads(c, X);
  landCraters(c, P);
  yield;
}

function paintLifeline(g, c) {
  const { m, d0, d1 } = c;
  roadDashes(g, c, m.roadX, m.road0, m.road1, d => Math.abs(d - LF.RIVER) < 60 || Math.sin(d * 0.013) > 0.6, 'rgba(199,154,46,0.6)');
  return g2 => Kit.paint(g2, m.props, d0, d1, 130);
}

// A flak gun whose crew lays it on Dustoff One as it passes: kill it while
// the marker closes. (Same kind as a flak gun, so it fires at you as one.)
const LF_TRAP = Object.assign({}, GROUND_TYPES.flak, { hp: 40, score: 500, credits: 70, update: updateLfTrap });
function updateLfTrap(o, dt) {
  const h = Game.heli;
  if (!o.laid && h && friendAlive(h) && h.mode === 'fly' && o.sy > 60 && o.sy < 320 && Game.state === 'play') {
    o.laid = addStrike('shell', o, h, { dmg: STRIKE_HALF, shots: 2, gap: 2.2, dur: 3.6 });
  }
  if (o.laid && !o.laid.done) {
    // swing round onto the helicopter until both rounds are away
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(h.x - o.sx, h.y - o.sy), 2.4 * dt);
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
function placeLifeline(m, seed) {
  const R = makeRng(seed ^ 0x11fe5eed);
  const { add, digIn, finish } = groundPlacer(m);
  const guns = L => L.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-14, 14), opts || {}));
  const trap = (x, d) => digIn('flak', x, d, { def: LF_TRAP, tag: 'traps' });
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) => add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6 }));

  // (nothing that shoots comes on screen until the two opening briefings are
  // done, or during Dustoff's at the river: no guns from 4100 to 4650)
  // --- the Ammer woods
  guns([['aa', 120, 1950], ['flak', 380, 2100], ['sam', 360, 2400], ['aa', 160, 2550], ['htank', 300, 2650, { rot: Math.PI }], ['flak', 400, 2820]]);
  trap(200, 2250); trap(330, 2720);
  column(2450, ['htank', 'tank', 'truck', 'tank']);
  // --- the Ammer crossing
  guns([['flak', 90, LF.RIVER + 200], ['aa', 360, LF.RIVER + 260], ['sam', 150, LF.RIVER + 550]]);
  trap(300, LF.RIVER + 400);
  // --- Ammerdorf
  guns([['aa', 90, LF.VILL0 + 20], ['hailstorm', 330, LF.VILL0 + 120],
    ['flak', 140, LF.VILL1 + 20], ['aa', 380, LF.VILL1 + 90], ['sam', 90, LF.VILL1 + 260], ['htank', 270, LF.VILL1 + 220, { rot: Math.PI }]]);
  trap(230, LF.VILL1 + 150);
  column(5400, ['htank', 'scarrier', 'htank', 'tank']);
  // --- the deep woods
  guns([['aa', 130, 5150], ['flak', 380, 5300], ['sam', 100, 5600], ['htank', 330, 5720, { rot: Math.PI }], ['aa', 380, 5900], ['flak', 140, 6150]]);
  trap(260, 5450); trap(160, 6000);
  column(6000, ['tank', 'htank', 'truck', 'htank']);
  return finish();
}

// ---------------------------------------------------------------------------
function lifelineScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Dustoff One is on your wing. Her beacon's still calling from the Ammer woods. Get that helicopter to her and get them both out.");
  brief(300, 'dustoff', "Dustoff One. I'm a big slow target, Kestrel, so watch my back. Anything that marks me, kill it before it fires.");
  wave(1200, { type: 'cross', left: true, n: 5 });
  wave(1500, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(1800, { type: 'sabre', xs: [180, 420] });
  wave(2100, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(2300, { type: 'hover', xs: [180, 420], drop: 'repair' });
  chat(2450, 'enemy', 'Ammer post to sector: an enemy helicopter with fighter cover, low over the woods. Heading north.');
  wave(2600, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(2850, { type: 'uturn', left: false, n: 5 });

  brief(3300, 'dustoff', "That's the Ammer below. Beacon's past the village. Tinker, if you can hear me, we're coming. Hang on.");
  wave(3850, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(4050, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(4300, { type: 'vulture', xs: [300] });
  wave(4500, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  wave(4800, { type: 'hover', xs: [170, 430], drop: 'repair' });
  S.push({ d: 4950, fn: G => lfBomberStrike(G) });
  chat(5000, 'enemy', 'Sector to all units: the helicopter is going for the pilot. Find that wreck before they do.');
  wave(5250, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(5500, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(5750, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(5950, { type: 'cross', left: false, n: 5 });

  brief(6300, 'dustoff', "Beacon's dead ahead, the clearing past this ridge. Going in to land. Kestrel, it's all yours.");
  S.push({ d: LF.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

// a Raven runs in on the helicopter
function lfBomberStrike(G) {
  const h = G.heli;
  if (h && friendAlive(h) && h.mode !== 'away') strikeBomber('raven', h, { dmg: STRIKE_KILL, speed: 130, air: { hp: 70 } });
}

const LIFELINE_OBJECTIVES = [
  { id: 'traps', label: 'Knock out the flak traps', bonus: 400, frac: 0.75 },
  { id: 'hunters', label: 'Stop the hunter tanks', bonus: 450, total: 21, frac: 0.7 },
  { id: 'clean', label: 'Bring Dustoff One home above half strength', bonus: 500, total: 1 },
];
const LIFELINE_ZONES = [
  [0, 'The Ammer woods'], [LF.RIVER - 300, 'The Ammer crossing'], [LF.VILL0 - 200, 'Ammerdorf'], [LF.VILL1 + 200, 'The deep woods'], [LF.BOSS - 100, 'The crash site'],
];

// ---------------------------------------------------------------------------
// Dustoff One
// ---------------------------------------------------------------------------
function spawnDustoff(G) {
  G.heli = {
    escort: true, heli: true, x: 300, y: H + 150, hx: 300, hy: 500, sx: 300, sy: H + 150, hp: LF.HP, max: LF.HP,
    spr: 'rheli', lift: 1, spin: 1, rotor: 0, t: 0, flash: 0, dead: false, leaving: false, tag: 'dustoff',
    smokeT: 0, rot: 0, i: 0, mode: 'fly', update: updateDustoff, draw: drawDustoff,
  };
  G.escorts.push(G.heli);
}

function updateDustoff(e, dt) {
  const G = Game;
  e.rotor += dt * (4 + 22 * e.spin);
  const ox = e.x;
  if (e.mode === 'fly') {
    // weaves a little across the middle of the screen
    const tx = e.hx + 70 * Math.sin(e.t * 0.16), ty = e.hy + 10 * Math.sin(e.t * 0.7);
    const k = 1 - Math.exp(-1.1 * dt);
    e.x = lerp(e.x, tx, k); e.y = lerp(e.y, ty, k);
  } else if (e.mode === 'land') {
    // over the clearing; settles once the ground stops moving under it
    const k = 1 - Math.exp(-1.6 * dt);
    e.x = lerp(e.x, 300, k);
    if (G.scroll < 8) e.y = lerp(e.y, LF.LAND_Y, k);
    if (Math.abs(e.x - 300) < 6 && Math.abs(e.y - LF.LAND_Y) < 6 && G.scroll < 4) {
      e.lift = Math.max(0, e.lift - dt * 0.45);
      e.spin = Math.max(0.35, e.spin - dt * 0.3);
      if (e.lift <= 0) { e.mode = 'ground'; lfLanded(G); }
    }
    if (e.lift < 0.6 && chance(dt * 30)) lfDownwash(e);
  } else if (e.mode === 'ground') {
    e.y += G.scroll * dt;
    if (chance(dt * 4)) lfDownwash(e);
  } else if (e.mode === 'lift') {
    e.lift = Math.min(1, e.lift + dt * 0.5); e.spin = Math.min(1, e.spin + dt * 0.6);
    if (chance(dt * 30 * (1 - e.lift))) lfDownwash(e);
    if (e.lift >= 1) { e.mode = 'away'; e.leaving = true; e.vyOut = 0; }
  } else if (e.mode === 'away') {
    // home is south: off the bottom of the screen
    e.vyOut = Math.min(240, e.vyOut + 90 * dt);
    e.y += e.vyOut * dt; e.x = lerp(e.x, 300, 1 - Math.exp(-0.5 * dt));
    if (e.y > H + 140) { e.dead = true; e.gone = true; }
  }
  // it banks into its sideways drift, and turns for home once it's up
  e.turn = (e.mode === 'away' || (e.mode === 'lift' && e.lift > 0.7)) ? Math.min(Math.PI, (e.turn || 0) + dt * 1.4) : 0;
  e.rot = clamp((e.x - ox) / Math.max(dt, 1e-4) * 0.006, -0.25, 0.25) + e.turn;
  e.sx = e.x; e.sy = e.y;
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.05 : 0.11; smokePuff(e.x + rand(-4, 4), e.y + 5, rand(4, 7), { ground: false, layer: 'low', vy: 70, alpha: 0.5 }); }
  }
}

function lfDownwash(e) {
  const a = rand(0, TAU), r = rand(18, 30);
  FX.add({ kind: 'smoke', x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * 0.8, vx: Math.cos(a) * 50, vy: Math.sin(a) * 40, size: 5, grow: 14, life: 0.8, alpha: 0.3, ground: true, layer: 'ground' });
}

// ---------------------------------------------------------------------------
// The clearing: hold until the medics have her aboard
// ---------------------------------------------------------------------------
// Hunter tanks: they drive out of the woods to a firing point around the
// helicopter, then lay their guns on it (two marked rounds, each half a
// kill). On the way in, they shoot at you.
GROUND_TYPES.hunter = Object.assign({}, GROUND_TYPES.htank, { hp: 80, score: 700, credits: 100, update: updateHunter, fire: fireHunter });

function spawnHunter(G, side) {
  const h = G.heli;
  // where it stops: on an arc above and around the helicopter
  const a = side === 'top' ? rand(-0.55, 0.55) : side === 'left' ? rand(-1.25, -0.75) : rand(0.75, 1.25);
  const gx = clamp(h.x + Math.sin(a) * 250, 50, W - 50), gy = clamp(h.y - Math.cos(a) * 250, 150, LF.LAND_Y - 40);
  const x = side === 'top' ? clamp(gx + rand(-60, 60), 40, W - 40) : side === 'left' ? -40 : W + 40;
  const y = side === 'top' ? -50 : gy + rand(-80, 40);
  const o = makeGround('hunter', x, worldD(y), {
    tag: 'hunters', state: 'drive', gx, gy, cool: rand(0.4, 1.4), rot: headingOf(gx - x, gy - y), trot: headingOf(gx - x, gy - y), fireT: rand(1.5, 2.5),
  });
  o.sx = x; o.sy = y;
  G.ground.push(o);
  return o;
}

function updateHunter(o, dt) {
  const G = Game, h = G.heli;
  if (o.state === 'drive') {
    const dx = o.gx - o.x, dy = o.gy - o.sy, dd = Math.hypot(dx, dy);
    if (dd < 4) o.state = 'lay';
    else {
      const sp = Math.min(dd, 34 * dt);
      o.rot = turnToward(o.rot, headingOf(dx, dy), 2.2 * dt);
      o.x += dirX(o.rot) * sp; o.d -= dirY(o.rot) * sp;
      o.sx = o.x; o.sy = groundY(o.d);
      if (chance(dt * 8)) FX.add({ kind: 'smoke', x: o.sx - dirX(o.rot) * 18, y: o.sy - dirY(o.rot) * 18, size: 3, grow: 10, life: 0.8, alpha: 0.3, ground: true, layer: 'ground' });
    }
    return true;   // (the default turret: it shoots at you on the way in)
  }
  if (!h || !friendAlive(h) || h.mode === 'lift' || h.mode === 'away') return true;
  if (!o.strike || o.strike.done) {
    o.cool -= dt;
    if (o.cool <= 0 && G.state === 'play') {
      o.strike = addStrike('shell', o, h, { dmg: STRIKE_HALF, shots: 2, gap: 2.6, dur: 3.8 });
      o.cool = rand(4.0, 5.5);
    }
  }
  if (o.strike && !o.strike.done) {
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(h.x - o.sx, h.y - o.sy), 1.4 * dt);
    return false;
  }
  return true;
}
function fireHunter(o, dt, aim) {
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aim)) < 0.25) {
    o.fireT = rand(2.6, 3.6) / Game.diff; o.muzzle = 0.1;
    eShot(o.tx + dirX(o.trot) * 26, o.ty + dirY(o.trot) * 26, o.trot, 185, SPR.bRed, 9, 6.5);
    Sfx.cannon();
  }
}

// what the woods send, by seconds on the ground
const LF_HOLD_SCRIPT = [
  [5, G => { spawnHunter(G, 'top'); spawnHunter(G, 'top'); }],
  [12, G => { G.lfMortar = 2; G.say('control', 'Mortars in the treeline, Kestrel. They have the range of the clearing. Keep moving.', 'tip'); }],
  [14, G => { spawnHunter(G, 'left'); spawnHunter(G, 'right'); }],
  [22, G => { spawnHunter(G, 'top'); spawnHunter(G, 'top'); }],
  [25, G => G.say('dustoff', "Medics have her! Leg's broken, they're bringing her out on a litter. Give them time, Kestrel.", 'talk')],
  [30, G => { spawnHunter(G, 'top'); spawnHunter(G, 'left'); spawnHunter(G, 'right'); }],
  [35, G => { spawnHunter(G, 'top'); spawnHunter(G, 'top'); }],
  [38, G => G.say('enemy', 'All units, the helicopter is on the ground in the Ammer clearing. Destroy it!', 'talk')],
  [41, G => { spawnHunter(G, 'top'); spawnHunter(G, 'right'); spawnHunter(G, 'left'); }],
  [47, G => lfBomberStrike(G)],
  [52, G => G.say('tinker', "Lead, I'm on the litter. Don't let them shoot this helicopter. I am not walking home.", 'talk')],
  [54, G => { spawnHunter(G, 'left'); spawnHunter(G, 'top'); spawnHunter(G, 'right'); }],
  [60, G => { spawnHunter(G, 'top'); }],
  [64, G => { spawnHunter(G, 'top'); spawnHunter(G, 'left'); spawnHunter(G, 'right'); }],
];

// mortar rounds walked in on you: one where you are, two either side
function lfMortars(G, dt) {
  const p = G.player, h = G.heli;
  G.lfMortar -= dt;
  if (G.lfMortar > 0 || !p.alive) return;
  G.lfMortar = (G.lfHold.t > 40 ? 3.0 : 3.8) / G.diff;
  const n = G.lfHold.t > 40 ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const a = rand(0, TAU), r = k ? rand(40, 90) : rand(0, 16);
    const x = clamp(p.x + p.vx * 0.5 + Math.cos(a) * r, 20, W - 20), y = clamp(p.y + p.vy * 0.5 + Math.sin(a) * r, 60, H - 20);
    if (h && dist2(x, y, h.x, h.y) < 60 * 60) continue;   // (they're not aiming at their own prize)
    G.later(k * 0.22, () => addMark(x, y, { r: 30, dur: 1.7, dmg: 12 }));
  }
  Sfx.cannon();
}

function lfLanded(G) {
  G.lfHold = { t: 0, i: 0 };
  G.say('dustoff', "Dustoff One, wheels down. Medics are out. Kestrel, keep their armor off my bird.", 'talk');
  G.later(7, () => G.say('tinker', "Lead? Lead, is that you up there? I can hear your engine...", 'talk'));
  // the medics run for the treeline by the wreck
  G.lfMedics = { t: 0 };
}

function lifelineStartBoss(G) {
  G.targetScroll = 0;
  bossEngage();   // (no boss here: the bar is the extraction clock)
  const h = G.heli;
  if (h && friendAlive(h)) h.mode = 'land';
  G.showBanner('THE CRASH SITE', 'Hold until Dustoff One lifts', 3.4, PC.yellow);
  G.later(1.4, () => G.say('control', "Kestrel, armor is moving through the woods toward that clearing. Their tanks will stop and lay their guns on the helicopter. Kill every one that marks it.", 'brief'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] }, { type: 'hover', xs: [180, 420], drop: 'repair' },
    { type: 'cross', left: true, n: 5 }, { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'sabre', xs: [150, 300, 450], missile: true },
    { type: 'strike', kind: 'lancer', at: ['escort'], xs: [200, 400] }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 7, () => !G.flags.lifted && G.heli && friendAlive(G.heli), 12);
}

function lifelineInit(G) {
  G.heli = null; G.lfHold = undefined; G.lfMedics = null; G.lfMortar = undefined;
  spawnDustoff(G);
}

function lifelineUpdate(G, dt) {
  const h = G.heli;
  if (!h) return;
  // Dustoff One down: the mission goes with it
  if (h.dead && !h.gone && G.state === 'play') {
    G.outcome = 'lost'; G.state = 'dead'; G.endT = 5.5;
    G.failReason = 'Dustoff One lost';
    G.radio.queue.length = 0; G.radio.cur = null;
    G.player.invuln = 99;
    G.say('varga', "Dustoff One is down. Kestrel... break off and come home.", 'brief');
    G.later(0.9, () => G.showBanner('MISSION FAILED', 'Dustoff One is down', 3.6, PC.redHi));
    Sfx.music(null);
    return;
  }
  const L = G.lfHold;
  if (!L || G.flags.lifted || G.state !== 'play') return;
  L.t += dt;
  while (L.i < LF_HOLD_SCRIPT.length && L.t >= LF_HOLD_SCRIPT[L.i][0]) LF_HOLD_SCRIPT[L.i++][1](G);
  if (G.lfMortar !== undefined) lfMortars(G, dt);
  if (G.lfMedics) G.lfMedics.t += dt;
  if (L.t >= LF.HOLD) {
    G.flags.lifted = true;
    h.mode = 'lift';
    // anything still laying a gun on it has missed its chance
    for (const s of G.strikes) if (s.target === h) s.done = true;
    G.say('dustoff', "She's aboard! Dustoff One lifting, heading home!", 'talk');
    if (h.hp >= h.max / 2) G.objectiveHit('clean');
    G.later(4.5, () => {
      if (G.state !== 'play') return;
      for (const o of G.ground) if (o.kind === 'hunter' && !o.dead) killGround(o, true);
      G.onBossKilled();
    });
  }
}

function lifelineOnRepair(G, n) {
  const h = G.heli;
  if (h && friendAlive(h)) h.hp = Math.min(h.max, h.hp + LF.HEAL);
}

function lifelineBar(G) {
  const L = G.lfHold;
  if (L && !G.flags.lifted) {
    const left = Math.max(0, Math.ceil(LF.HOLD - L.t));
    return ['EXTRACTION', 1 - L.t / LF.HOLD, 'LIFT IN ' + left + 's'];
  }
  return null;
}

// Dustoff One's health, in the status row
function lifelineDrawHud(ctx, G) {
  const h = G.heli;
  if (!h || h.gone) return;
  const sy = LH - 31, sh = 12, bw = 96, bx = Math.round((LW - bw) / 2);
  hudBox(ctx, bx, sy, bw, sh);
  const f = clamp(h.hp / h.max, 0, 1), c = f > 0.55 ? PC.greenHi : f > 0.3 ? PC.yellow : PC.redHi;
  const hot = G.strikes.some(s => s.target === h) && Math.floor(G.t * 6) % 2 === 0;
  ctx.fillStyle = hot ? PC.redHi : PC.blueHi; ctx.fillRect(bx + 1, sy + 1, 2, sh - 2);
  Font.draw(ctx, 'DUSTOFF', bx + 6, sy + 3, hot ? PC.redHi : PC.bone);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.ceil(f * 10) ? c : '#383a35'; ctx.fillRect(bx + 52 + i * 4, sy + 4, 3, 4); }
}

// Tinker's wreck and her chute, under everything
function lifelineDrawUnder(ctx, G) {
  const [wx, wd] = LF.WRECK, wy = groundY(wd);
  if (wy < -80 || wy > H + 80) return;
  drawSpr(ctx, SPR.lfWreck, wx, wy, 0.5);
  if (chance(0.25) && G.state !== 'paused') smokePuff(wx + rand(-8, 8), wy + rand(-6, 6), rand(6, 9), { alpha: 0.35, vy: -10 });
  const [cx, cd] = LF.CHUTE, cy = groundY(cd);
  drawSpr(ctx, SPR.lfChute, cx, cy, 0.3);
}

// the medics, out to the treeline and back with Tinker on a litter
function lifelineDrawGround(ctx, G) {
  const M = G.lfMedics, h = G.heli;
  if (!M || !h || h.mode === 'away') return;
  const [wx, wd] = LF.WRECK, wy = groundY(wd);
  const door = [h.x - 12, h.y + 3], site = [wx + 40, wy + 34];
  const out = clamp((M.t - 2) / 9, 0, 1), back = clamp((M.t - (LF.HOLD - 12)) / 10, 0, 1);
  if (back >= 1) return;
  const u = back > 0 ? 1 - back : out, x = lerp(door[0], site[0], u), y = lerp(door[1], site[1], u);
  const step = Math.floor(G.t * 8) % 2;
  const man = (mx, my) => {
    ctx.fillStyle = '#0e0f0d'; ctx.fillRect(mx - 2, my - 2, 5, 6);
    ctx.fillStyle = '#4c5433'; ctx.fillRect(mx - 1.5, my - 1.5, 4, 5);
    ctx.fillStyle = '#d3cbb4'; ctx.fillRect(mx - 0.5, my - 0.5, 2, 2);   // the red-cross armband
    ctx.fillStyle = '#b8483a'; ctx.fillRect(mx, my, 1, 1);
    ctx.fillStyle = '#383a35'; ctx.fillRect(mx - 1 + step, my + 3, 1.5, 2);
  };
  if (back > 0) {
    // two medics and the litter between them
    ctx.fillStyle = '#0e0f0d'; ctx.fillRect(x - 3, y - 12, 7, 24);
    ctx.fillStyle = '#88867b'; ctx.fillRect(x - 2, y - 11, 5, 22);
    ctx.fillStyle = '#c75b26'; ctx.fillRect(x - 2, y - 4, 5, 3);   // her scarf
    ctx.fillStyle = '#6b4a30'; ctx.fillRect(x - 1, y - 9, 3, 3);
    man(x, y - 15); man(x, y + 14);
  } else if (out < 1) { man(x - 4, y); man(x + 4, y + 6); }
  else if (Math.floor(G.t * 2) % 2) { man(site[0] - 6, site[1] - 4); man(site[0] + 4, site[1] - 10); }   // working at the treeline
}

// --- art ----------------------------------------------------------------------
// rescue colours: pale grey with yellow bands and red crosses, to be seen
const HELI = { dark: '#5c5d55', mid: '#a09c8d', light: '#d3cbb4', band: '#e3c24e' };
function drawRHeli(g) {
  g.scale(0.78, 0.78);   // (about the length of a Shrike in the air)
  // tail boom, fin and tail rotor housing (nose up)
  g.beginPath(); g.roundRect(-3.2, 8, 6.4, 44, 3); fillStroke(g, HELI.mid, '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-11, 46, 22, 5, 2); fillStroke(g, HELI.dark, '#0e0f0d', 0.8);
  g.fillStyle = HELI.band; g.fillRect(-3.2, 30, 6.4, 4);
  // skids
  g.fillStyle = '#1b1d1a'; for (const s of [-1, 1]) g.fillRect(s * 15 - 1.5, -22, 3, 34);
  // fuselage
  g.beginPath(); g.ellipse(0, -6, 13.5, 24, 0, 0, TAU);
  fillStroke(g, linGrad(g, -13, 0, 13, 0, [HELI.dark, HELI.light, HELI.mid]), '#0e0f0d', 1.2);
  g.fillStyle = HELI.band; g.fillRect(-13, 12, 26, 3);
  // canopy
  g.beginPath(); g.ellipse(0, -21, 9.5, 8.5, 0, Math.PI, TAU); g.lineTo(9.5, -18); g.lineTo(-9.5, -18); g.closePath();
  fillStroke(g, linGrad(g, 0, -30, 0, -18, ['#8fb8c9', '#2c444c']), '#0e0f0d', 0.8);
  g.fillStyle = 'rgba(235,233,224,0.5)'; g.fillRect(-6, -27, 4, 2);
  // engine deck
  g.beginPath(); g.roundRect(-6, -10, 12, 22, 3); fillStroke(g, HELI.dark, '#0e0f0d', 0.8);
  g.fillStyle = '#1b1d1a'; g.fillRect(-4, 8, 3, 3); g.fillRect(1, 8, 3, 3);
  // rescue markings: a white panel with a red cross either side
  for (const s of [-1, 1]) {
    g.fillStyle = '#d3cbb4'; g.fillRect(s * 9.5 - 3.5, -4, 7, 7);
    g.fillStyle = '#b8483a'; g.fillRect(s * 9.5 - 0.9, -3, 1.8, 5); g.fillRect(s * 9.5 - 2.5, -1.4, 5, 1.8);
  }
}
function drawLfWreck(g) {
  // her Shrike on its belly, the right wing torn off and blackened
  const dark = '#1b1d1a', burnt = '#2b2c26';
  polyS(g, [[0, -30], [5, -14], [6, 14], [0, 22], [-6, 14], [-5, -14]]); fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#383a35', '#5c5d55', burnt]), dark, 1);
  polyS(g, [[-5, -2], [-30, 10], [-30, 16], [-5, 12]]); fillStroke(g, '#4a4c46', dark, 1);
  polyS(g, [[5, -2], [14, 3], [11, 9], [5, 10]]); fillStroke(g, burnt, dark, 1);
  g.fillStyle = 'rgba(14,15,13,0.7)'; g.beginPath(); g.ellipse(2, 4, 7, 12, 0.2, 0, TAU); g.fill();
  g.fillStyle = '#1b1d1a'; g.fillRect(-2.5, -20, 5, 7);   // the empty cockpit
  g.fillStyle = '#c75b26'; g.fillRect(-26, 11, 4, 3);
  // the torn-off wing, further back
  polyS(g, [[18, 24], [36, 30], [34, 36], [18, 32]]); fillStroke(g, '#383a35', dark, 0.8);
}
function drawLfChute(g) {
  // a canopy caught in the treetops, cords trailing
  g.beginPath(); g.ellipse(0, 0, 16, 10, 0, 0, TAU); fillStroke(g, linGrad(g, -16, 0, 16, 0, ['#d3cbb4', '#a09c8d']), '#3b2d21', 1);
  g.strokeStyle = '#88867b'; g.lineWidth = 0.6;
  for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * 4, 0); g.lineTo(k * 1.5, 14); g.stroke(); }
  g.fillStyle = '#c75b26'; g.fillRect(-16, -1, 32, 2);
}
function buildLifelineSprites() {
  SPR.rheli = new PSprite(32, 88, drawRHeli);
  SPR.lfWreck = new PSprite(80, 80, drawLfWreck);
  SPR.lfChute = new PSprite(40, 32, drawLfChute);
}

function drawDustoff(ctx, e) {
  // (smaller on the ground, further from the eye: its shadow uses this too)
  const s = e.drawS = 0.8 + 0.2 * e.lift;
  drawSpr(ctx, SPR.rheli, e.x, e.y, e.rot, s);
  if (e.flash > 0) drawSpr(ctx, SPR.rheli, e.x, e.y, e.rot, s, 0.7, 1, 'white');
  // the main rotor: a blur disc when it's turning fast, blades when it idles
  const R = 28 * s, cx = e.x + Math.sin(e.rot) * 5 * s, cy = e.y - Math.cos(e.rot) * 5 * s;
  ctx.globalAlpha = 0.16 * e.spin; ctx.fillStyle = '#383a35';
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.95 - 0.45 * e.spin; ctx.strokeStyle = '#0e0f0d'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k < 4; k++) { const a = e.rotor + k * Math.PI / 2; ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
  ctx.stroke();
  ctx.globalAlpha = 1; ctx.fillStyle = '#1b1d1a'; ctx.beginPath(); ctx.arc(cx, cy, 2, 0, TAU); ctx.fill();
  // tail rotor
  const tx = e.x - Math.sin(e.rot) * 37 * s, ty = e.y + Math.cos(e.rot) * 37 * s;
  ctx.globalAlpha = 0.5; ctx.strokeStyle = '#0e0f0d'; ctx.lineWidth = 1.2;
  const tl = (6 * Math.abs(Math.cos(e.rotor * 1.7)) + 1) * s, c = Math.cos(e.rot), sn = Math.sin(e.rot);
  ctx.beginPath(); ctx.moveTo(tx - c * tl, ty - sn * tl); ctx.lineTo(tx + c * tl, ty + sn * tl); ctx.stroke();
  ctx.globalAlpha = 1; ctx.lineCap = 'butt';
}
