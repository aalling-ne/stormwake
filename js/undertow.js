'use strict';
// ---------------------------------------------------------------------------
// Operation Undertow (Act I, mission 3): a night raid on the Merrow anchorage.
// The escort screen (corvettes with searchlights), the freighters at anchor,
// the supply dumps on Merrow Spit, and the fleet carrier Dominion beyond it.
// Drawn under night.js: the ground is dark except where something burns.
// ---------------------------------------------------------------------------

const UZ = {
  SCREEN: 1500, SCREEN1: 3400,   // the escort screen
  ANCH: 4200, ANCH1: 5900,       // freighters at anchor
  LAND0: 6300, LAND1: 8450,      // Merrow Spit
  BOSS: 9600,
  GEN_END: 16000,
};

const UNDERTOW_STOPS = [[-1e9, [52, 74, 78]], [UZ.LAND0, [50, 72, 76]], [UZ.LAND1, [48, 70, 76]], [1e9, [44, 64, 72]]];
const MOLE = 6072;              // the breakwaters that shelter the anchorage

// ---------------------------------------------------------------------------
// The map: open sea with skerries off to the sides, a harbour behind two
// breakwaters, and Merrow Spit: a beach, dunes, pine woods, the depot's hard
// standings along a sand track, and a fishing hamlet by the jetty.
// ---------------------------------------------------------------------------
function generateUndertow(seed) {
  const R = makeRng(seed ^ 0x1b873593);
  const m = { seed, stops: UNDERTOW_STOPS, shadeGround: shadeUndertow, paint: paintUndertow };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;
  m.ox = R() * 200; m.oy = R() * 200;
  m.shoreS = x => UZ.LAND0 + 56 * Math.sin(x * 0.0075 + p0) + 18 * Math.sin(x * 0.031 + p1);
  m.shoreN = x => UZ.LAND1 + 70 * Math.sin(x * 0.0062 + p2) + 16 * Math.sin(x * 0.027 + p0);
  m.onLand = (x, d) => d > m.shoreS(x) && d < m.shoreN(x) && !(m.pool && blobInside(m.pool, x, d) > -8);
  m.onWater = (x, d) => !m.onLand(x, d);
  // how far in from the nearest shore
  m.inland = (x, d) => Math.min(d - m.shoreS(x), m.shoreN(x) - d);
  // a sand track up the spit to the jetty on the north shore
  m.roadX = d => 430 + 28 * Math.sin(d * 0.004 + p1);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.onRoad = (x, d, r) => m.onLand(x, d) && Math.abs(x - m.roadX(d)) < 12 + r;
  const jx = m.roadX(UZ.LAND1), jd = m.shoreN(jx);
  m.roads = [{ x: m.roadX, d0: m.shoreS(m.roadX(UZ.LAND0)) + 30, d1: jd - 4, half: 9, kind: 'dirt' }];
  m.grids = [];
  const T = landTools(m), { prop, patch, link, isFree } = T;
  m.lamps = [];                                  // what's left burning in the blackout: { x, d, r, a, blink }

  // ---- skerries: clear of the fleet's stations, so out at the sides once it's in sight ----
  m.isles = [[80, 560, 56], [540, 1010, 78], [22, 1390, 62], [606, 1660, 46], [-4, 2230, 42], [606, 2650, 48], [-8, 3120, 44], [610, 3560, 50], [4, 3900, 46], [596, 4020, 34]].map(([x, d, r]) => {
    const b = landBlob(R, x + R.range(-6, 6), d + R.range(-40, 40), r, R.range(0.75, 1.2)); b.rock = r < 54; return b;
  });
  for (const b of m.isles) {
    for (let i = 0, n = b.rock ? 5 : 4; i < n; i++) {
      const a = R() * TAU, q = b.r * R.range(b.rock ? 0.1 : 0.5, b.rock ? 0.66 : 0.86), x = b.x + Math.cos(a) * q, d = b.d + Math.sin(a) * q * b.squash;
      prop('rock', R.int(0, 8), 0, x, d, 9);
    }
    if (b.rock) { if (R.chance(0.6)) prop('crag', R.int(0, 4), 0, b.x, b.d, 26); }
    else for (let i = 0; i < b.r * 0.7; i++) { const a = R() * TAU, q = b.r * R() * 0.56, x = b.x + Math.cos(a) * q, d = b.d + Math.sin(a) * q * b.squash; if (isFree(x, d, 5)) (R.chance(0.6) ? landTree(m, R, x, d, R.range(6, 11), 0.9) : prop('bush', R.int(0, 13), 0, x, d)); }
  }
  // lone rocks awash
  for (let d = 300; d < 4100; d += R.range(150, 330)) { const x = R.pick([R.range(8, 66), R.range(534, 592)]); if (m.isles.every(b => blobInside(b, x, d) < -34)) { const b = landBlob(R, x, d, 9, 0.8); b.rock = b.small = true; m.isles.push(b); prop('rock', R.int(0, 8), 0, x, d); } }

  // ---- the harbour: channel buoys, and a light at each pierhead ----
  for (let d = UZ.ANCH - 300; d < UZ.ANCH1 + 60; d += R.range(170, 260)) for (const s of [-1, 1]) if (R.chance(0.7)) {
    const x = 300 + s * R.range(196, 250), e = d + R.range(-30, 30);
    prop('buoy', s < 0 ? 0 : 1, 0, x, e); m.lamps.push({ x, d: e + 5, r: 20, a: 0.85, blink: R() * 3 });
  }
  m.moles = [{ ax: -70, ad: MOLE - 14, bx: 196, bd: MOLE + 6 }, { ax: 670, ad: MOLE - 20, bx: 404, bd: MOLE + 6 }];
  m.moleAt = (x, d) => Math.min(segDist(m.moles[0], x, d), segDist(m.moles[1], x, d));
  prop('beacon', 0, 0, 196, MOLE + 6, 9); prop('beacon', 1, 0, 404, MOLE + 6, 9);
  for (const x of [196, 404]) m.lamps.push({ x, d: MOLE + 34, r: 44, a: 0.7 });
  for (const [x, a] of [[40, 0.1], [112, -0.1], [500, 0.05], [566, 0]]) prop('skiff', R.int(0, 3), a, x, MOLE + 40);

  // ---- the depot: hard standings off the track, huts and stores round each ----
  const GUNS = [[90, 7600], [510, 7900], [250, 8250], [300, 7550], [560, 7700], [120, 7950], [470, 8200], [330, 8350]];
  const fits = (x, d, r) => x > 8 && x < W - 8 && m.onLand(x, d) && m.inland(x, d) > 54 + r && !m.onRoad(x, d, r - 6) && isFree(x, d, r) && !T.onLink(x, d, r * 0.7) && GUNS.every(g => dist2(g[0], g[1], x, d) > (r + 22) ** 2);
  m.pool = landBlob(R, 52, 7290, 62, 1.15);      // a brackish pool behind the dunes
  for (const [cx, cd] of DUMP_SITES) {
    patch('yard', cx - 48, cx + 66, cd - 30, cd + 62, { c: 24, n: 16 });
    link('dirt', 13, cx + 10, cd + 16, m.roadX(cd + 16), cd + 16);
    T.solid(cx + 9, cd + 16, 52);
  }
  for (const [cx, cd] of DUMP_SITES) {
    let huts = 0;
    for (const [ox, od, a] of [[-64, 2, 0], [86, 34, 0], [-62, 58, 0], [14, 98, Math.PI / 2], [6, -66, Math.PI / 2], [92, -26, 0]]) {
      const x = cx + ox + R.range(-5, 5), d = cd + od + R.range(-4, 4);
      if (huts > 2 || !fits(x, d, 22)) continue;
      prop('hut', R.pick([0, 1, 1, 2]), a + R.range(-0.04, 0.04), x, d, 22); patch('yard', x - 20, x + 20, d - 26, d + 26, { c: 12, n: 12 }); huts++;
    }
    for (const [k, r, n] of [['lorry', 11, 2], ['crates', 12, 2], ['bowser', 11, 1]]) for (let i = 0; i < n; i++) for (let t = 0; t < 8; t++) {
      const a = R() * TAU, q = R.range(62, 82), x = cx + 9 + Math.cos(a) * q, d = cd + 16 + Math.sin(a) * q;
      if (!fits(x, d, r)) continue;
      prop(k, R.int(0, 6), R.pick([0, Math.PI / 2, Math.PI]) + R.range(-0.1, 0.1), x, d, r); break;
    }
    const lx = cx - 34, ld = cd + 50;
    prop('lampmast', 0, 0, lx, ld, 5); m.lamps.push({ x: cx + 4, d: cd + 24, r: 92, a: 0.5 });
  }

  // ---- the north shore: the jetty, the hamlet either side of it, the light ----
  m.jetty = { x: jx, d0: jd - 22, d1: jd + 158 };
  prop('pier', 180, 0, jx, jd + 68, 12);
  for (const [ox, od, k, v] of [[-24, 96, 'barge', 1], [25, 60, 'barge', 0], [24, 134, 'skiff', 1], [-20, 30, 'skiff', 0]]) prop(k, v, R.range(-0.04, 0.04), jx + ox, jd + od);
  prop('derrick', 0, Math.PI / 2 + 0.3, jx + 3, jd + 104); prop('crates', 2, 0.1, jx - 3, jd + 62);
  m.lamps.push({ x: jx, d: jd + 140, r: 46, a: 0.6 }, { x: jx, d: jd + 20, r: 40, a: 0.5 });
  const shoreA = x => -Math.atan2(m.shoreN(x + 4) - m.shoreN(x - 4), 8);
  for (let x = 24; x < W - 10; x += R.range(31, 44)) {
    if (Math.abs(x - jx) < 34 || Math.abs(x - 552) < 34) continue;
    const near = Math.abs(x - jx) < 190, d = m.shoreN(x);
    if (R.chance(near ? 0.7 : 0.35)) prop('boathouse', R.int(0, 2), shoreA(x), x, d - 14, 15);
    else if (R.chance(0.7)) prop('skiff', R.int(0, 3), shoreA(x) + R.range(-0.5, 0.5), x, d - 13, 10);
    if (near && fits(x + 6, d - 72, 14)) { prop('shack', R.int(0, 5), shoreA(x) + (R.chance(0.5) ? Math.PI / 2 : 0), x + 6, d - 72, 15); patch('yard', x - 12, x + 24, d - 88, d - 48, { c: 12, n: 14 }); if (R.chance(0.4)) m.lamps.push({ x: x + 6, d: d - 58, r: 26, a: 0.55 }); }
  }
  const ln = m.shoreN(552) - 60;
  patch('yard', 530, 574, ln - 24, ln + 24, { c: 20, n: 12 }); prop('lighthouse', 0, 0, 552, ln, 20); link('dirt', 8, 552, ln - 6, m.roadX(ln - 6), ln - 6);
  // obstacles along the landing beach
  for (let x = 6; x < W; x += R.range(17, 24)) if (Math.abs(x - m.roadX(UZ.LAND0)) > 26) prop('hedgehog', 0, R() * 1.5, x, m.shoreS(x) + 13 + R.range(-3, 3));

  // ---- pines, thickest inland, and gorse on the dunes ----
  m.forest = (x, d) => Noise.at(x / 6 + m.ox, d / 6 + m.oy) + smooth(60, 260, m.inland(x, d)) * 0.16 - 0.1;
  const clear = (x, d, r) => m.inland(x, d) > 58 && !m.onRoad(x, d, r + 2) && isFree(x, d, r + 3) && !T.onLink(x, d, r + 1) && blobInside(m.pool, x, d) < -14;
  for (let d = UZ.LAND0; d < UZ.LAND1 + 80; d += 13) for (let x0 = -6; x0 < W + 10; x0 += 13) {
    const x = x0 + R.range(-5, 5), e = d + R.range(-5, 5), f = m.forest(x, e);
    if (f > 0.56) { const r = R.range(6.5, 11.5); if (clear(x, e, r * 0.7)) landTree(m, R, x, e, r, 0.9); }
    else if (R.chance(0.05 + (f > 0.48 ? 0.2 : 0)) && clear(x, e, 4)) prop('bush', R.int(0, 13), 0, x, e);
  }

  // keep the surf lines clear, and whatever is standing
  m.reserved = (x, d, r) => (d > m.shoreS(x) - r - 10 && d < m.shoreS(x) + 34 + r) || d > m.shoreN(x) - 34 - r || !isFree(x, d, r + 2);
  landSites(m, T, { blocked: (x, d, r) => m.reserved(x, d, r + 2) || T.onLink(x, d, r), road: (x, d) => m.roadX(d) });
  m.props.sort((a, b) => a.d - b.d);
  return m;
}
const DUMP_SITES = [[150, 6900], [330, 7150], [520, 7350], [200, 7700], [380, 8050]];

function* shadeUndertow(c) {
  const { m, d0, d1, cw, ch, near } = c, U = 1 / PX, P = landPainter(c), { X, set, tint } = P;
  const spit = d1 > UZ.LAND0 - 420 && d0 < UZ.LAND1 + 420, isles = m.isles.filter(b => near(b.d, b.r * 1.4 + 150)), mole = near(MOLE, 260);
  const SS = new Float32Array(cw), SN = new Float32Array(cw), FS = new Float32Array(cw), FN = new Float32Array(cw);
  if (spit) for (let i = 0; i < cw; i++) { const x = X[i]; SS[i] = m.shoreS(x); SN[i] = m.shoreN(x); FS[i] = P.lean(m.shoreS, x); FN[i] = P.lean(m.shoreN, x); }
  // wind-blown sand: how high the dunes stand here
  const dune = (x, d) => Noise.at(x / 5.4 + Noise.at(x / 11, d / 11) * 6, d / 2.1 + m.oy);
  for (let j = 0; j < ch; j++) {
    if (j && j % 60 === 0) yield;
    const d = d1 - (j + 0.5) * U, gj = Math.floor(d * PX);
    for (let i = 0, o = j * cw * 4; i < cw; i++, o += 4) {
      const x = X[i], gr = Noise.grain(i + 71, gj + 13), n = Noise.at(x / 1.6 + m.oy, d / 1.6 + m.ox);
      let s = -300, b = null, dep;
      if (spit) { const a = d - SS[i], e = SN[i] - d, f = a < e ? FS[i] : FN[i]; s = Math.min(a, e); s *= f + (1 - f) * smooth(20, 170, -s); }
      for (const q of isles) { const v = blobInside(q, x, d); if (v > s) { s = v; b = q; } }
      s += (n - 0.5) * 9; dep = -s;
      if (mole) {
        // the breakwater: a concrete walkway along a bank of tipped stone
        const v = m.moleAt(x, d);
        if (v < 6) { const z = (gr - 0.5) * 10 + (n - 0.5) * 16 + (((x + 900) % 26) < 1.6 ? -26 : 0) + (v > 4.6 ? 18 : 0); set(o, [124 + z, 121 + z, 110 + z]); continue; }
        if (v < 19 + (n - 0.5) * 9) {
          const w = Noise.grain(Math.floor(x / 5 + n * 1.4), Math.floor(d / 5 + n)), z = (w - 0.5) * 64 + (gr - 0.5) * 16 + (d < MOLE - 4 ? -14 : 8) - (v > 15 ? 26 : 0);
          set(o, [96 + z, 95 + z, 86 + z]); continue;
        }
        dep = Math.min(dep, v - 18);
      }
      if (s < 0) { P.water(o, dep, x, d, n, gr); continue; }
      if (b && b.rock) {   // bare rock, weed at the waterline
        const w = Noise.at(x / 1.2 + 7, d / 0.9), z = (w - 0.5) * 60 + (gr - 0.5) * 16; set(o, s < 6 ? [62 + z * 0.5, 66 + z * 0.5, 52 + z * 0.4] : [112 + z, 108 + z, 96 + z]); continue;
      }
      const edge = (b ? 10 : 34) + (n - 0.5) * 22;
      if (s < edge) { P.sand(o, s, n, gr); continue; }
      const h = dune(x, d), lit = clamp((h - dune(x - 7, d + 7)) * 150, -26, 26), k = (gr - 0.5) * 14;
      const grass = Noise.at(x / 3.2 + m.ox, d / 3.2 + m.oy) + smooth(40, 190, s) * 0.3 + (n - 0.5) * 0.3 - (h > 0.62 ? 0.12 : 0);
      if (!b && s > 60) { const v = blobInside(m.pool, x, d) + (n - 0.5) * 8; if (P.lake(o, v, x, d, n, gr)) continue; }
      if (grass < 0.52 || (grass < 0.6 && gr > (grass - 0.52) * 12)) { const z = k + lit; set(o, [176 + z, 153 + z, 107 + z]); continue; }     // bare sand
      { const z = k + lit * 0.55 + (n - 0.5) * 26, t = clamp((grass - 0.6) * 3, 0, 1); set(o, [128 - t * 32 + z, 124 - t * 14 + z, 76 - t * 14 + z]); }
      if (!b && s > 50) { const f = m.forest(x, d); if (f > 0.54) tint(o, 58 + k + (n - 0.5) * 20, 58 + k + (n - 0.5) * 20, 38 + k, Math.min(0.75, (f - 0.54) * 9)); }
    }
  }
  yield;
  if (spit) { landPatches(c, P); yield; landRoads(c, X); }
}

function paintUndertow(g, c) {
  const { m, d0, d1 } = c;
  return g2 => Kit.paint(g2, m.props, d0, d1);
}

// ---------------------------------------------------------------------------
// Units: corvettes, freighters, beach dumps, and the carrier Dominion.
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  corvette: { spr: 'corvette', hp: 60, rect: [13, 60], score: 900, credits: 130, size: 40, sh: 0, water: true, bigShip: true, sink: 2.2, update: updateCorvette },
  cgun: { spr: null, turret: 'navalTurret', hp: 18, r: 12, score: 250, credits: 35, size: 20, turn: 1.8, ml: 18, water: true, fire: fireCorvetteGun },
  freighter: { spr: 'freighter', hp: 75, rect: [26, 100], score: 1500, credits: 220, size: 60, sh: 0, water: true, bigShip: true, sink: 3, onKill: freighterSunk },
  dump: { spr: 'dump', hp: 14, r: 18, score: 300, credits: 45, size: 34, sh: 4, chain: 72, chainDmg: 20 },
  carrier: { spr: 'carrier', hp: 640, rect: [46, 200], score: 9000, credits: 1300, size: 90, sh: 0, water: true, bigShip: true, sink: 4, update: updateCarrier, onKill: carrierSunk },
  cisland: { spr: 'cisland', hp: 300, rect: [10, 38], score: 1500, credits: 200, size: 40, water: true },
  csam: { spr: 'samBase', turret: 'samLauncher', hp: 110, r: 15, score: 700, credits: 90, size: 24, turn: 2.0, water: true, fire: fireCarrierSam },
  cjet: { spr: 'deckJet', hp: 12, r: 15, score: 200, credits: 30, size: 22, water: true },
  cciws: { spr: null, turret: 'aaTurret', hp: 80, r: 12, score: 600, credits: 80, size: 20, turn: 3.5, ml: 14, water: true, fire: fireCarrierCiws },
});

function updateCorvette(o, dt) {
  o.d += 15 * dt;
  const nx = o.x0 + 26 * Math.sin(o.t * 0.25 + o.x0);
  o.rot = headingOf((nx - o.x) / Math.max(dt, 1e-4), -15);
  o.x = nx; o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 64, 0.7);
}

// the corvette's bow gun: a pair of shells, aimed
function fireCorvetteGun(o, dt, aim) {
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.25;
  const bx = o.tx + dirX(o.trot) * 18, by = o.ty + dirY(o.trot) * 18;
  o.fireT -= dt * (Game.lit > 0 ? LIT_FIRE : 1);
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) { o.burst--; o.burstT = 0.22; o.muzzle = 0.08; eShot(bx, by, aim + rand(-0.05, 0.05), 190, SPR.bRed, 7, 6); Sfx.cannon(); }
  } else if (o.fireT <= 0 && aligned) {
    o.burst = 2; o.burstT = 0; o.fireT = rand(2.2, 3.0) / Game.diff;
  }
}

// a freighter goes down burning, which lights up the anchorage
function freighterSunk(o) {
  const G = Game;
  for (let k = 0; k < 2; k++) G.later(0.2 + k * 0.3, () => explosion(o.sx + rand(-16, 16), o.sy + rand(-70, 70), rand(26, 36), { ground: true, quiet: k > 0 }));
  G.smokers.push({ x: o.x, d: o.d, t: 14, rate: 0.05, size: 16, cd: 0 });
  G.smokers.push({ x: o.x + rand(-10, 10), d: o.d + rand(-60, 60), t: 10, rate: 0.08, size: 12, cd: 0 });
  G.shake(10);
}

// ---- the Dominion ---------------------------------------------------------
// She's steaming north away from you; you run her down from astern. While
// her island stands she launches the fighters parked on her deck, one every
// few seconds, and her flight deck shrugs off your guns. Shoot the parked
// jets to stop the launches; destroy the island to open her up.
// Her stern is the dangerous end: sit in her wake (lined up on her) and the
// stern guns and rocket rack open up on you, so make passes instead.
const CARRIER_HOLD_Y = 330, CARRIER_SCROLL = 18;
const CARRIER_PARTS = [
  ['cisland', 39, 2],
  ['csam', -38, 150], ['csam', -38, -120],
  ['daa', 40, 150], ['daa', 40, -110], ['daa', -40, 10], ['daa', 40, -165],
  ['cjet', -22, -60], ['cjet', -22, -90], ['cjet', -22, -120], ['cjet', 8, -60], ['cjet', 8, -90], ['cjet', 8, -120],
  ['cciws', -26, -184], ['cciws', 26, -184],
];
const CARRIER_PART_HP = {};   // per-part overrides of GROUND_TYPES hp
// "in her wake": lined up on her, astern. lineT builds while you sit there
// and drains twice as fast once you're out; past WAKE_HEAVY the stern guns
// hose the wake, past WAKE_ROCKETS the stern rack joins in.
const WAKE_HALF = 60, WAKE_HEAVY = 1.2, WAKE_ROCKETS = 2.0;

function spawnCarrier(G) {
  const d = G.rcam + H + 130;
  const o = makeGround('carrier', 300, d, { vstate: 'approach', active: true, rot: 0, deck: true, tag: 'boss', holdT: 0, launchT: 2, fanT: 3, x0: 300, side: 1, lineT: 0, sternT: 1 });
  o.parts = CARRIER_PARTS.map(([kd, ox, od]) => makeGround(kd, 300 + ox, d + od, { parent: o, offX: ox, offD: od, anyDir: true, active: true, hp: CARRIER_PART_HP[kd] || GROUND_TYPES[kd].hp }));
  G.ground.push(o, ...o.parts);
  G.carrier = o;
}

function updateCarrier(o, dt) {
  const G = Game;
  const island = o.parts.find(p => p.kind === 'cisland');
  o.deck = !!island && !island.dead;
  // she comes up from ahead as you close on her from astern (the scroll is
  // quick until she's in position), and starts launching once her deck is in view
  if (o.vstate === 'approach') {
    o.d += 4 * dt;
    if (groundY(o.d) > 60 && G.state === 'play') carrierLaunches(o, dt);
    if (groundY(o.d) >= CARRIER_HOLD_Y) {
      o.vstate = 'hold'; o.holdT = 0; o.dHold = o.d - G.rcam;
      bossEngage();
      G.targetScroll = CARRIER_SCROLL;
      G.say('enemy', 'Dominion to air group: scramble, scramble! Get every fighter off my deck!', 'talk');
      carrierEscorts(G);
    }
  } else if (o.vstate === 'hold') {
    o.holdT += dt;
    o.d = G.rcam + o.dHold + 22 * Math.sin(o.holdT * 0.22);
    o.x = o.x0 + 70 * Math.sin(o.holdT * 0.16);
    if (G.state === 'play') carrierLaunches(o, dt);
    if (!o.deck && chance(dt * 12)) {
      smokePuff(o.sx + 39 + rand(-6, 6), o.sy + rand(-34, 30), rand(7, 11), { layer: 'low', alpha: 0.55 });
      FX.add({ kind: 'glow', spr: SPR.glowO, x: o.sx + 39 + rand(-6, 6), y: o.sy + rand(-30, 30), size: rand(8, 14), life: 0.25, alpha: 0.9, layer: 'low' });
    }
    if (!o.deck && !o.opened) {
      o.opened = true;
      G.say('tinker', "Her island's burning! No more launches, Lead. Now put her under!", 'tip');
    }
    if (G.player.alive && G.state === 'play') carrierBatteries(o, dt);
  }
  o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 196, 1.1);
  if (chance(dt * 7)) smokePuff(o.sx + 39, o.sy - 14, rand(6, 10), { layer: 'low', alpha: 0.4 });
  // deck lights
  G.lights.length = 0;
  if (!o.dead && o.sinking === undefined) {
    for (const oy of [-180, -100, -20, 60, 140]) G.lights.push({ x: o.sx - 6, y: o.sy + oy, r: 26, a: 0.45 });
    if (o.deck) G.lights.push({ x: o.sx + 39, y: o.sy - 2, r: 40, a: 0.6 });
  }
  return false;
}

// Deck guns fire broadsides (one side at a time while the island stands,
// both once it's down). Sit in her wake and the stern opens up as well.
function carrierBatteries(o, dt) {
  const G = Game, p = G.player;
  o.fanT -= dt;
  if (o.fanT <= 0) {
    o.side = -o.side;
    o.fanT = (o.deck ? 2.8 : 2.0) / G.diff;
    for (const s of o.deck ? [o.side] : [-1, 1]) {
      const x = o.sx + s * 44, y = o.sy + 60;
      eFan(x, y, aimFrom(x, y), o.deck ? 5 : 6, 0.8, 175, SPR.bPink, 5);
    }
    Sfx.cannon();
  }
  const inWake = Math.abs(p.x - o.sx) < WAKE_HALF && p.y > o.sy + 150;
  o.lineT = clamp(o.lineT + (inWake ? dt : -2 * dt), 0, 3.5);
  if (o.lineT > WAKE_HEAVY && !G.flags.wakeTip) {
    G.flags.wakeTip = true;
    G.say('tinker', "Get out of her wake, Lead! Her stern guns cover it. Make passes, don't sit there!", 'tip');
    G.showNotice('IN HER WAKE', 'Her stern guns cover it: strafe across', PC.amber);
  }
  // stern rocket rack: a ripple of seekers up the wake
  o.sternT -= dt;
  if (o.lineT > WAKE_ROCKETS && o.sternT <= 0) {
    o.sternT = rand(1.5, 1.9) / G.diff;
    for (const s of [-1, 0, 1]) launchMissile(o.sx + s * 14, o.sy + 196, Math.PI + s * 0.4, { target: null });
  } else if (o.lineT <= WAKE_ROCKETS) o.sternT = Math.max(o.sternT, 0.5);
}

// stern guns: short bursts normally, long hosing streams into the wake
function fireCarrierCiws(o, dt, aim) {
  const c = o.parent, heavy = c && c.lineT > WAKE_HEAVY;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.3;
  const bx = o.tx + dirX(o.trot) * 14, by = o.ty + dirY(o.trot) * 14;
  o.fireT -= dt * (Game.lit > 0 ? LIT_FIRE : 1);
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.065; o.muzzle = 0.05;
      eShot(bx, by, o.trot + rand(-0.07, 0.07), 270, SPR.bOrange, 4);
      Sfx.eshot();
    }
  } else if (o.fireT <= 0 && aligned) {
    o.burst = heavy ? 8 : 4; o.burstT = 0;
    o.fireT = (heavy ? rand(0.9, 1.2) : rand(2.2, 2.8)) / Game.diff;
  }
}

// launches: a parked jet taxis to the bow and climbs out to meet you
function carrierLaunches(o, dt) {
  if (!o.deck) return;
  o.launchT -= dt;
  if (o.launchT > 0) return;
  const jet = o.parts.find(p => p.kind === 'cjet' && !p.dead);
  if (jet) { carrierLaunch(o, jet); o.launchT = rand(4.6, 5.6) / Game.diff; } else o.launchT = 99;
}

function carrierLaunch(o, jet) {
  const G = Game, x = jet.sx, y = jet.sy, side = x < W / 2 ? 1 : -1;
  jet.dead = true; jet.gone = true;
  const path = bezPath([x, y], [x + side * 30, y - 300], [clamp(x + side * 230, 60, W - 60), y + 240], 2.6);
  spawnAir('dart', path, { fireT: rand(2.2, 2.8) });
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y: y + 12, size: 12, life: 0.25, alpha: 0.9, layer: 'low' });
  smokePuff(x, y + 16, 8, { alpha: 0.5 });
  Sfx.launch();
}

// SAMs on the flight deck: a pair of seekers at a time
function fireCarrierSam(o, dt, aim) {
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.3;
  o.fireT -= dt * (Game.lit > 0 ? LIT_FIRE : 1);
  if (o.fireT <= 0 && aligned && o.sy < H * 0.7) {
    o.fireT = rand(3.4, 4.2) / Game.diff; o.muzzle = 0.15;
    for (const s of [-1, 1]) launchMissile(o.tx + s * 6, o.ty, o.trot + s * 0.3);
  }
}

function carrierEscorts(G) {
  const seq = [{ type: 'lancer', xs: [130, 470] }, { type: 'cross', left: true, n: 4 }, { type: 'hover', xs: [150, 450], drop: 'repair' }, { type: 'uturn', left: false, n: 5 }];
  let i = 0;
  const next = () => {
    const c = G.carrier;
    if (!c || c.dead || c.sinking !== undefined || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(12, next);
  };
  G.later(9, next);
}

function carrierSunk(o) {
  const G = Game;
  G.eBullets.length = 0;
  G.lights.length = 0;
  for (let k = 0; k < 9; k++) G.later(k * 0.2, () => explosion(o.sx + rand(-40, 40), o.sy + rand(-180, 180), rand(34, 54), { ground: true }));
  for (let k = 0; k < 3; k++) G.smokers.push({ x: o.x + rand(-30, 30), d: o.d + rand(-150, 150), t: 14, rate: 0.05, size: 18, cd: 0 });
  G.whiteout = 0.6; G.shake(22);
  G.later(1.6, () => G.onBossKilled());
}

function undertowBar(G) {
  const o = G.carrier;
  if (!o || o.dead || o.sinking !== undefined || o.sy < -260) return null;
  const parts = [o, ...o.parts.filter(p => p.kind === 'cisland' || p.kind === 'csam')];
  const hp = parts.reduce((s, p) => s + (p.dead ? 0 : Math.max(0, p.hp)), 0);
  const max = parts.reduce((s, p) => s + p.def.hp, 0);
  const jets = o.parts.filter(p => p.kind === 'cjet' && !p.dead).length;
  return ['FLEET CARRIER DOMINION', hp / max, o.deck ? `JETS ON DECK ${jets}` : 'ISLAND DOWN'];
}

// ---------------------------------------------------------------------------
// Placement. Briefing lulls: 0-1200 (Control, then Wren flight), 3450-4150, 6750-7450, 9650+.
// ---------------------------------------------------------------------------
function placeUndertow(m, seed) {
  const R = makeRng(seed ^ 0x85ebca6b);
  const { add, reserve, place, digIn, finish } = groundPlacer(m);
  const corvette = (x, d, tag) => {
    const o = add('corvette', x, d, { tag, x0: x });
    add('cgun', x, d + 42, { parent: o, offX: 0, offD: 42 });
    add('slight', x, d - 1, { parent: o, offX: 0, offD: -1, tag: 'lights' });
    add('daa', x, d - 44, { parent: o, offX: 0, offD: -44 });
    return o;
  };

  // --- the escort screen
  // (it starts past the opening, so Control and Wren flight have the radio before a gun shows)
  [[160, 2040], [440, 2330], [250, 2670], [470, 3010], [140, 3350]].forEach(([x, d]) => corvette(x, d, 'screen'));
  for (const d of [2180, 2480, 2820, 3170, 3430]) add('boat', R.range(90, 510), d);

  // --- the anchorage: two lines of freighters, corvettes between them
  [[150, 4300], [450, 4500], [160, 4950], [440, 5200], [150, 5600], [450, 5800]].forEach(([x, d]) => {
    const f = add('freighter', x + R.range(-20, 20), d, { tag: 'freighters' });
    add('daa', f.x, d - 40, { parent: f, offX: 0, offD: -40 });
  });
  corvette(300, 4700, 'screen');
  corvette(310, 5450, 'screen');
  for (const d of [4400, 5050, 5700]) add('boat', R.range(260, 340), d, { moored: true });

  // --- Merrow Spit: guns on the south beach, dumps inland, lights and SAMs north
  for (const x of [80, 230, 380, 520]) place(x === 230 ? 'flak' : 'bunker', x, m.shoreS(x) + R.range(60, 90));
  const dumpAt = (x, d) => { if (m.onLand(x, d - 30) && m.onLand(x, d + 30) && !m.onRoad(x, d, 20)) { add('dump', x, d, { tag: 'dumps' }); reserve(x, d, 20); } };
  for (const [cx, cd] of DUMP_SITES) {
    for (const [ox, od] of [[0, 0], [38, 16], [-20, 34]]) dumpAt(cx + ox, cd + od);
  }
  digIn('slight', 90, 7600, { tag: 'lights' });
  digIn('slight', 510, 7900, { tag: 'lights' });
  digIn('slight', 250, 8250, { tag: 'lights' });
  digIn('aa', 300, 7550); digIn('aa', 560, 7700);
  digIn('sam', 120, 7950); digIn('sam', 470, 8200);
  digIn('aa', 330, 8350);
  return finish();
}

// ---------------------------------------------------------------------------
// Wren flight: two of the Harrow flying school's trainers, Juno leading, go
// in ahead of you while she's talking, hang flares over the first of the
// escort screen, and turn for home.
// ---------------------------------------------------------------------------
function uzWrens(G) {
  if (G.state !== 'play') return;
  [220, 380].forEach((x, i) => {
    const s = i ? 1 : -1, f = flightJet({ spr: 'wren', x, y: H + 70 + i * 40, v: 240, turn: 2.2, wp: [[x, 140], [x + s * 60, 40], [x + s * 260, -120]] });
    // two flares each, as they pass over the top of the screen
    for (const [t, dx] of [[2.65 + i * 0.17, s * 60], [3.05 + i * 0.17, -s * 40]]) G.later(t, () => { if (G.flights.includes(f) && G.state === 'play') { dropWrenFlare(clamp(f.x + dx, 60, W - 60), f.y - 30); Sfx.missile(); } });
  });
  Sfx.flyby();
  G.later(3.6, () => { if (G.state === 'play') G.say('junoS', "Flares away! They're all yours, Kestrel. Wrens, home we go.", 'talk'); });
}

// ---------------------------------------------------------------------------
function undertowScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. Their supply fleet is anchored off Merrow tonight. The escort ships carry searchlights. Stay out of the beams.");
  brief(40, 'junoS', "Kestrel One, Wren Lead. Two trainers from the Harrow school, full of flares. We'll light up their screen for you, then we're going home.");
  S.push({ d: 1230, fn: uzWrens });
  chat(3150, 'bram', "Every ship you sink tonight is one less between me and my spares, Lead. Tinker's new jet is sitting in a ship's hold at Port Ansel.");
  wave(1220, { type: 'column', x: 200, n: 4 });
  wave(1400, { type: 'column', x: 400, n: 4 });
  wave(1580, { type: 'sine', x: 300, n: 5 });
  chat(1500, 'enemy', 'Screen to all ships: enemy aircraft reported. Lights on! Sweep the sky!');
  wave(1700, { type: 'uturn', left: true, n: 5 });
  chat(1850, 'tinker', "If a beam catches you, every gun down there knows where you are. Jink out of it, or shoot out the lamp.");
  wave(2050, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(2350, { type: 'lancer', xs: [180, 420] });
  wave(2550, { type: 'cross', left: false, n: 5 });

  brief(2700, 'varga', "The anchorage is dead ahead. Those freighters carry everything their army eats. Send them to the bottom.");
  wave(3500, { type: 'column', x: 300, n: 5 });
  wave(3800, { type: 'bomber', x: 200, drop: 'repair' });
  chat(4000, 'enemy', 'Anchorage control: raid in progress! Freighters, douse your lights!');
  wave(4300, { type: 'uturn', left: false, n: 4 });
  wave(4750, { type: 'lancer', xs: [300] });
  wave(5100, { type: 'hover', xs: [180, 420], drop: 'credits' });
  wave(5500, { type: 'sine', x: 300, n: 4 });

  brief(6000, 'control', "Merrow Spit coming up. Their supply dumps are stacked on the beach under SAM cover. Burn them.");
  wave(6800, { type: 'column', x: 180, n: 4 });
  wave(7100, { type: 'bomber', x: 400, drop: 'repair' });
  chat(7300, 'enemy', 'Spit battery, illuminate! Light that jet up!');
  wave(7500, { type: 'lancer', xs: [200, 400] });
  wave(7900, { type: 'uturn', left: true, n: 5 });
  wave(8200, { type: 'hover', xs: [150, 300, 450] });

  brief(8900, 'tinker', "Lead, there's a carrier north of the spit! The Dominion, and she's putting fighters on her deck. Take them out before they get up in the air.");
  S.push({ d: UZ.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const UNDERTOW_OBJECTIVES = [
  { id: 'screen', label: 'Break the escort screen', bonus: 200, frac: 0.5 },
  { id: 'freighters', label: 'Sink the supply freighters', bonus: 300, frac: 0.5 },
  { id: 'dumps', label: 'Burn the dumps on Merrow Spit', bonus: 200, frac: 0.6 },
  { id: 'lights', label: 'Shoot out the searchlights', bonus: 150, frac: 0.5 },
  { id: 'boss', label: 'Sink the carrier Dominion', bonus: 900, total: 1 },
];

const UNDERTOW_ZONES = [
  [0, 'Merrow roads'], [UZ.SCREEN - 400, 'Escort screen'], [UZ.ANCH - 400, 'Merrow anchorage'],
  [UZ.LAND0 - 300, 'Merrow Spit'], [UZ.LAND1 + 200, 'Open sea'],
];

function undertowInit(G) { G.carrier = null; }

function undertowStartBoss(G) {
  G.showBanner('WARNING', 'Fleet carrier under way', 3, PC.redHi);
  G.targetScroll = 44;   // closing on her; she sets the pace once she's in position
  spawnCarrier(G);
  G.later(1.4, () => G.say('control', "That's the Dominion! Her deck shrugs off your guns. Kill the island to stop the launches, Kestrel.", 'brief'));
}
