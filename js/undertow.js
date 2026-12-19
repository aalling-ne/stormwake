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
const SPIT_COLS = [['#3b4a2a', '#4c5a32'], ['#424f2e', '#5c6b3c'], ['#344126', '#46572f'], ['#4f3b2a', '#664c34']];

// ---------------------------------------------------------------------------
function generateUndertow(seed) {
  const R = makeRng(seed ^ 0x1b873593);
  const m = { seed, stops: UNDERTOW_STOPS, paint: paintUndertow };
  const p0 = R() * TAU, p1 = R() * TAU, p2 = R() * TAU;
  m.shoreS = x => UZ.LAND0 + 56 * Math.sin(x * 0.0075 + p0) + 18 * Math.sin(x * 0.031 + p1);
  m.shoreN = x => UZ.LAND1 + 70 * Math.sin(x * 0.0062 + p2) + 16 * Math.sin(x * 0.027 + p0);
  m.onLand = (x, d) => d > m.shoreS(x) && d < m.shoreN(x);
  m.onWater = (x, d) => !m.onLand(x, d);
  // a sand track up the spit to the jetty on the north shore
  m.roadX = d => 430 + 28 * Math.sin(d * 0.004 + p1);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.onRoad = (x, d, r) => m.onLand(x, d) && Math.abs(x - m.roadX(d)) < 12 + r;
  m.reserved = (x, d, r) => d > m.shoreS(x) - r - 10 && d < m.shoreS(x) + 34 + r;   // keep the surf line clear

  // dunes and scrub on the spit
  m.trees = [];
  for (let d = UZ.LAND0 - 100; d < UZ.LAND1 + 100; d += R.range(26, 60)) {
    const cx = R.range(-20, W + 20), rad = R.range(14, 40);
    for (let i = 0, n = Math.round(rad * 0.3); i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(3, 7);
      if (!m.onLand(x, dd - 40) || !m.onLand(x, dd + 40) || m.onRoad(x, dd, r + 6)) continue;
      m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  // marker buoys in the anchorage
  m.buoys = [];
  for (let d = UZ.ANCH - 300; d < UZ.ANCH1 + 200; d += R.range(140, 260)) m.buoys.push({ x: R.chance(0.5) ? R.range(40, 110) : R.range(490, 560), d });
  return m;
}

function paintUndertow(g, c) {
  const { m, k, d0, d1, X0, X1, near } = c;
  g.lineJoin = 'round';
  // the sea: slow swell and wind ripples (the whole map is water but the spit)
  for (let j = k - 1; j <= k + 1; j++) {
    const r = makeRng(hashSeed(m.seed, j, 23));
    for (let i = 0; i < 10; i++) {
      const x = r.range(X0, X1), d = j * CHUNK + r() * CHUNK, rad = r.range(50, 120);
      if (!near(d, rad)) continue;
      const rg = g.createRadialGradient(x, -d, 0, x, -d, rad);
      rg.addColorStop(0, `rgba(${r() < 0.55 ? '19,28,34' : '95,124,121'},0.2)`); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(x - rad, -d - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 80; i++) {
      const x = r.range(X0, X1), d = j * CHUNK + r() * CHUNK, len = r.range(8, 24);
      if (!near(d, 4)) continue;
      g.strokeStyle = `rgba(123,149,140,${r.range(0.1, 0.26)})`; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, -d); g.quadraticCurveTo(x + len / 2, -d - 3, x + len, -d); g.stroke();
    }
  }
  for (const b of m.buoys) {
    if (!near(b.d, 8)) continue;
    g.fillStyle = '#e3c24e'; g.beginPath(); g.arc(b.x, -b.d, 3.4, 0, TAU); g.fill();
    g.fillStyle = '#8e2b26'; g.fillRect(b.x - 3.4, -b.d - 1, 6.8, 2);
  }

  // Merrow Spit
  if (d1 > UZ.LAND0 - 120 && d0 < UZ.LAND1 + 120) {
    const land = new Path2D(), step = 8;
    land.moveTo(X0, -m.shoreS(X0));
    for (let x = X0; x <= X1 + step; x += step) land.lineTo(x, -m.shoreS(x));
    for (let x = X1 + step; x >= X0 - step; x -= step) land.lineTo(x, -m.shoreN(x));
    land.closePath();
    g.strokeStyle = 'rgba(95,124,121,0.45)'; g.lineWidth = 46; g.stroke(land);
    g.strokeStyle = 'rgba(211,203,180,0.5)'; g.lineWidth = 16; g.stroke(land);
    g.fillStyle = '#a3895a'; g.fill(land);
    // dune grass inland, leaving a sand margin on both shores
    const inner = new Path2D();
    inner.moveTo(X0, -(m.shoreS(X0) + 44));
    for (let x = X0; x <= X1 + step; x += step) inner.lineTo(x, -(m.shoreS(x) + 44 + 10 * Math.sin(x * 0.05)));
    for (let x = X1 + step; x >= X0 - step; x -= step) inner.lineTo(x, -(m.shoreN(x) - 40 - 8 * Math.sin(x * 0.06)));
    inner.closePath();
    g.fillStyle = '#5c5f4a'; g.fill(inner);
    g.save(); g.clip(inner);
    const r = makeRng(hashSeed(m.seed, k, 29));
    for (let i = 0; i < 40; i++) {
      const x = r.range(X0, X1), d = d0 + r() * (d1 - d0), rad = r.range(14, 40);
      g.fillStyle = r() < 0.5 ? 'rgba(163,137,90,0.35)' : 'rgba(66,79,46,0.4)';
      g.beginPath(); g.ellipse(x, -d, rad, rad * 0.5, r.range(-0.4, 0.4), 0, TAU); g.fill();
    }
    g.restore();
    g.strokeStyle = 'rgba(102,76,52,0.7)'; g.lineWidth = 4; g.stroke(land);
    g.strokeStyle = 'rgba(235,226,200,0.8)'; g.lineWidth = 2; g.stroke(land);
    // the sand track and the jetty on the north shore
    const tr = new Path2D();
    for (let d = Math.max(UZ.LAND0 - 80, d0 - 40), first = true; d <= Math.min(UZ.LAND1 + 140, d1 + 40); d += 12, first = false) {
      if (first) tr.moveTo(m.roadX(d), -d); else tr.lineTo(m.roadX(d), -d);
    }
    g.strokeStyle = '#b9a073'; g.lineWidth = 18; g.stroke(tr);
    g.save(); g.setLineDash([3, 7]); g.strokeStyle = 'rgba(79,59,42,0.5)'; g.lineWidth = 10; g.stroke(tr); g.restore();
    const jx = m.roadX(UZ.LAND1), jd = m.shoreN(jx);
    if (near(jd + 80, 120)) {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(jx - 8, -jd - 160, 22, 170);
      g.fillStyle = '#664c34'; g.fillRect(jx - 11, -jd - 164, 22, 170);
      g.strokeStyle = 'rgba(42,32,24,0.6)'; g.lineWidth = 1.4;
      for (let y = -jd - 160; y < -jd; y += 7) { g.beginPath(); g.moveTo(jx - 11, y); g.lineTo(jx + 11, y); g.stroke(); }
    }
    paintTrees(g, m.trees, d0, d1, SPIT_COLS);
  }
  return null;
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
  cisland: { spr: null, hp: 300, rect: [10, 38], score: 1500, credits: 200, size: 40, water: true },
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
      G.say('enemy', 'Dominion to air group: scramble, scramble! Get every fighter off my deck!', 'chatter');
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
      G.say('tinker', "Her island's burning! No more launches, Lead. Now put her under!", 'chatter');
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
    G.say('tinker', "Get out of her wake, Lead! Her stern guns cover it. Make passes, don't sit there!", 'chatter');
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
  const { add, reserve, place, finish } = groundPlacer(m);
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
  for (const [cx, cd] of [[150, 6900], [330, 7150], [520, 7350], [200, 7700], [380, 8050]]) {
    for (const [ox, od] of [[0, 0], [38, 16], [-20, 34]]) dumpAt(cx + ox, cd + od);
  }
  place('slight', 90, 7600, { tag: 'lights' });
  place('slight', 510, 7900, { tag: 'lights' });
  place('slight', 250, 8250, { tag: 'lights' });
  place('aa', 300, 7550); place('aa', 560, 7700);
  place('sam', 120, 7950); place('sam', 470, 8200);
  place('aa', 330, 8350);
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
  G.later(3.6, () => { if (G.state === 'play') G.say('junoS', "Flares away! They're all yours, Kestrel. Wrens, home we go.", 'chatter'); });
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

  brief(8900, 'tinker', "Lead, there's a carrier north of the spit! The Dominion, and she's putting fighters on her deck. If they get up, the convoy never sails.");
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

// the island once it's burnt out (the carrier sprite still has it standing)
function undertowDrawGround(ctx, G) {
  const o = G.carrier;
  if (!o || o.dead || o.sinking !== undefined || o.deck) return;
  ctx.fillStyle = 'rgba(14,15,13,0.85)'; ctx.fillRect(o.sx + 29, o.sy - 41, 20, 78);
  ctx.fillStyle = '#5a2116'; ctx.fillRect(o.sx + 33, o.sy - 22, 12, 32);
  ctx.fillStyle = '#2a2018'; ctx.fillRect(o.sx + 31, o.sy + 12, 16, 10);
}
function undertowInit(G) { G.carrier = null; }

function undertowStartBoss(G) {
  G.showBanner('WARNING', 'Fleet carrier under way', 3, PC.redHi);
  G.targetScroll = 44;   // closing on her; she sets the pace once she's in position
  spawnCarrier(G);
  G.later(1.4, () => G.say('control', "That's the Dominion! Her deck shrugs off your guns. Kill the island to stop the launches, Kestrel.", 'brief'));
}
