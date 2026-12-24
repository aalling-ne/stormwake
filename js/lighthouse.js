'use strict';
// ---------------------------------------------------------------------------
// Operation Lighthouse (Act IV, mission 24): with Northlight blind, Brask's
// task force sails up Skarnfjord to land the 4th Marines at Skarnvik, behind
// the Nordmark line. Three destroyers lead two troopships.
//
// The fjord: shore batteries on the banks range on the destroyers, torpedo
// boats run down the fjord at them (kill the boat before its marker closes),
// and from the cliffs on, lasers burn at the ships and at Tinker.
// The narrows: the Lighthouse, a laser tower on a rock, fires at full charge
// from beyond sight and sinks both troopships. Nothing can stop it. The
// fleet backs out of its reach, and the fight is yours.
// Boss: the Lighthouse. Its beam turns like a lighthouse's, lit then dark
// (cross it in the dark), always clockwise; mirror buoys catch the
// light and throw it back at you; the lamp pulses rings of bolts. Below half,
// it lights a second beam opposite the first.
// ---------------------------------------------------------------------------

const LTH = {
  FLEET: 260, NEWS: 6300, CLIFFS: 7300, NARROWS: 10500, CHARGE: 12520, BOSS: 14400,
  DD_HP: 150, TROOP_HP: 200,
  TOWER_HP: 3200, GUN_HP: 340, BUOY_HP: 230,
};
LTH.ROCK = LTH.BOSS + 640;          // the Lighthouse's rock (screen y ≈ 240 once stopped)
LTH.GEN_END = LTH.BOSS + 1900;
const LAMP = {
  LIT: 2.4, DARK: 1.3, LIT2: 2.2, DARK2: 1.15,   // its characteristic: lit, then dark
  SPIN: 0.5, SPIN2: 0.62,                        // radians a second
  LEN: BEAM_FAR, HW: 11, CUE: 0.45,                   // the guide line flickers this long before it lights
  PULSE: 3.4, PULSE2: 2.5, RING: 24, RING2: 32,
  THROW_AIM: 0.65, THROW_LOCK: 0.2, THROW_FIRE: 0.32, THROW_CD: 2.0,
};
const LH_STOPS = [[-1e9, [88, 92, 92]], [LTH.CLIFFS, [84, 88, 90]], [LTH.NARROWS, [82, 86, 90]], [1e9, [80, 84, 88]]];
const LH_LAKES = [
  { x: 300, d: 300, rx: 245, ry: 1500 },
  { x: 300, d: 2800, rx: 228, ry: 2000 },
  { x: 300, d: 5400, rx: 232, ry: 2000, isl: [{ x: 112, d: 5150, rx: 34, ry: 86 }] },
  { x: 300, d: 8000, rx: 226, ry: 2000, isl: [{ x: 488, d: 8250, rx: 36, ry: 96 }] },
  { x: 300, d: 10600, rx: 222, ry: 2000 },
  // the narrows: tighter than the fjord below, but wide enough for the fleet
  // to scatter in (its outer destroyers sail about 170 out from the middle)
  { x: 300, d: 11950, rx: 206, ry: 950 },
  { x: 300, d: 12900, rx: 222, ry: 1500 },
  { x: 300, d: 13900, rx: 222, ry: 1200 },
  { x: 300, d: LTH.ROCK, rx: 262, ry: 1150, isl: [{ x: 300, d: LTH.ROCK, rx: 62, ry: 52, vis: { x: 300, d: LTH.ROCK - 24, rx: 108, ry: 72, ph: [1.2, 4.1, 2.6] } }] },      // (vis: the rock as it's drawn, wider than what the ships' water stops at)
];

// the shore batteries: [x, d], walked back out of the water by lhShore
const LH_BATS = [[70, 2300], [530, 3400], [70, 4550], [530, 5350], [536, 8450], [66, 9450], [540, 10800], [72, 11400], [530, 12100]];
const LH_LANCES = [[64, 8250], [540, 8900], [60, 10050], [548, 11050], [66, 11700]];
const lhShore = (m, x, d) => { const s = x < 300 ? -6 : 6; for (let k = 0; k < 20 && m.inLake(x, d, 26); k++) x += s; return x; };

function generateLighthouse(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x1a7e4024, stops: LH_STOPS, end: LTH.GEN_END, shade: shadeLighthouse, paint: paintLighthouse, lakes: LH_LAKES, ragged: 20,
    cover: d => 0.76 + 0.1 * smooth(LTH.NEWS, LTH.CLIFFS, d), wood: d => 0.52 - 0.16 * smooth(LTH.CLIFFS, LTH.NARROWS, d),
  }), { prop } = T;
  for (const [x, d] of LH_BATS) m.keep(lhShore(m, x, d), d, 32);
  for (const [x, d] of LH_LANCES) m.keep(lhShore(m, x, d), d, 26);
  // ---- hamlets under the hills at the mouth: a boathouse each, a jetty ----
  for (let d = 60; d < LTH.CLIFFS - 300; d += R.range(170, 420)) {
    const s = R.pick([-1, 1]), x = m.shoreX(d, s < 0 ? 0 : W, -s) + s * 19; if (x < 14 || x > W - 14 || !T.isFree(x, d, 26)) continue;
    prop(R.pick(['fishshed', 'boathouse', 'cabin', 'cabin']), R.int(0, 5), 0, x, d, 22); m.bays.push({ x, d, r: 22 });
    if (R.chance(0.6)) { const L = R.pick([36, 44]); prop('pier', L, Math.PI / 2, x - s * (L / 2 + 12), d - 26, 12); if (R.chance(0.7)) prop('trawler', R.int(0, 3), R.pick([1, -1]) * Math.PI / 2, x - s * (L / 2 + 14), d - 47); }
    if (T.isFree(x + s * 8, d + 44, 12)) { prop(R.pick(['dryrack', 'skiff', 'cabin']), R.int(0, 5), 0, x + s * 8, d + 44, 16); m.bays.push({ x: x + s * 8, d: d + 44, r: 16 }); }
  }
  // ---- skerries, boulders at the foot of the cliffs, firs on the slopes ----
  for (let d = -60; d < LTH.GEN_END; d += R.range(12, 34)) { const s = R.pick([-1, 1]), x = m.shoreX(d, s < 0 ? -6 : W + 6, -s) + s * R.range(-9, 8); if (x > -4 && x < W + 4 && T.isFree(x, d, 6)) m.props.push({ k: R.chance(0.6) ? 'boulder' : 'rock', v: R.int(9, 17), a: 0, x, d }); }
  const I = LH_LAKES[LH_LAKES.length - 1].isl[0].vis;      // the Lighthouse's own rock
  for (let i = 0; i < 64; i++) { const a = R() * TAU, k = R.range(0.93, 1.06), x = I.x + Math.cos(a) * I.rx * k, d = I.d + Math.sin(a) * I.ry * k; if (!(Math.abs(x - 300) < 22 && d < I.d)) m.props.push({ k: R.chance(0.7) ? 'boulder' : 'rock', v: R.int(9, 17), a: 0, x, d }); }
  m.reserve = (x, d, r) => Math.abs(x - I.x) < I.rx * 1.2 + r && Math.abs(d - I.d) < I.ry * 1.2 + r;
  northWoods(m, R, T, -20, LTH.GEN_END, { white: 0.85, mix: 0.05, size: [5, 9], rocks: 0 });
  return northDone(m, T, { road: () => 1e4 });
}
// the fjord's walls: hills at the mouth, cliffs in steps further in; and the low rim of the rock
function lhWalls(m) {
  return d => {
    const L = m.lakesBy(d, d), hi = 34 + 58 * smooth(LTH.CLIFFS - 700, LTH.CLIFFS + 200, d), last = m.lakes[m.lakes.length - 1].isl[0].vis, rim = Math.abs(d - last.d) < 110;
    return x => {
      if (Math.abs(x - 300) < 170) { if (!rim) return 0; const t = lakeDepth(last, x, d) + (Noise.at(x / 1.4, d / 1.4) - 0.5) * 12; return t < 4 ? 0 : 12 * smooth(4, 7, t); }
      const t = -m.depth(x, d, L) - 15 - (Noise.at(x / 2 + 30, d / 2.4) - 0.5) * 26 - (Noise.at(x / 0.8, d / 0.8 + 9) - 0.5) * 16; if (t < 0) return 0;
      const v = Noise.at(x / 5 + 60, d / 2.2), k = smooth(0.34, 0.62, v);      // here a sheer face, there a broken slope
      return hi * ((0.2 + 0.36 * k) * smooth(0, 7, t) + 0.32 * (1 - k) * smooth(16, 24, t + (v - 0.5) * 30) + 0.44 * smooth(20, 66, t) * (0.3 + Noise.at(x / 1.9, d / 1.9))) + (Noise.at(x / 1.1, d / 1.1) - 0.5) * 7;
    };
  };
}
function* shadeLighthouse(c) { yield* northShade(c, { water: 'sea', floes: d => 0.2 + 0.16 * Noise.at(d / 50, 3), relief: { max: 104, hill: lhWalls(c.m) } }); }
function paintLighthouse(g, c) { const { m, d0, d1 } = c; return g2 => Kit.paint(g2, m.props, d0, d1, 150); }

// ---------------------------------------------------------------------------
// Brask's task force: three destroyers ahead of two troopships. It holds the
// middle of your screen up the fjord; at the narrows it backs out of reach.
// ---------------------------------------------------------------------------
const LH_SHIPS = [
  { kind: 'dd', name: 'Halvard', lane: 0, offD: 0 },
  { kind: 'dd', name: 'Torsk', lane: -96, offD: -132 },
  { kind: 'dd', name: 'Vaktel', lane: 96, offD: -132 },
  { kind: 'troop', name: 'Kasimir', lane: -48, offD: -292 },
  { kind: 'troop', name: 'Ostrava', lane: 48, offD: -292 },
];
const LH_LEAD_Y = 470;

function lhSpawnFleet(G, anchor) {
  if (G.lhFleet) return;
  const F = G.lhFleet = { anchor: anchor ?? G.rcam - 120, v: SCROLL_SPEED, back: false, leadY: LH_LEAD_Y, list: [], troops: [] };
  LH_SHIPS.forEach((s, i) => {
    const dd = s.kind === 'dd', hp = dd ? LTH.DD_HP : LTH.TROOP_HP;
    if (!dd && G.flags.lhTroopsLost) return;
    const e = {
      escort: true, fleet: true, kind: s.kind, name: s.name, tag: dd ? 'fleet' : 'troops', noStrike: !dd,
      hp, max: hp, i, lane: s.lane, offD: s.offD, lift: 0, spr: dd ? 'rDestroyer' : 'rTroopship',
      x: 300 + s.lane, y: H + 200, sx: 300 + s.lane, sy: H + 200, d: F.anchor + s.offD, rot: 0, t: rand(0, 6),
      flash: 0, smokeT: 0, aaT: rand(0, 1), guns: [Math.PI * 0.2, -Math.PI * 0.2], dead: false, leaving: false,
      beamR: dd ? 18 : 24, update: updateLhShip, draw: drawLhShip,
    };
    F.list.push(e); G.escorts.push(e);
    if (!dd) F.troops.push(e);
  });
}

function updateLhFleet(G, dt) {
  const F = G.lhFleet;
  if (!F) return;
  if (F.back) {
    // backing out of the narrows, out of the Lighthouse's reach
    F.v = approach(F.v, -60, 30, dt);
  } else {
    const want = clamp(G.scroll + (groundY(F.anchor) - F.leadY) * 0.6, 0, 150);
    F.v = approach(F.v, want, 50, dt);
  }
  F.anchor += F.v * dt;
}

function updateLhShip(e, dt) {
  const G = Game, F = G.lhFleet;
  if (e.adrift) { e.y = groundY(e.d); e.sx = e.x; e.sy = e.y; return; }
  e.d = F.anchor + e.offD;
  if (e.laneTo !== undefined) e.lane = moveToward(e.lane, e.laneTo, 30, dt);
  e.x = 300 + e.lane + 7 * Math.sin(e.t * 0.22 + e.i * 1.7);
  e.y = groundY(e.d); e.sx = e.x; e.sy = e.y;
  e.rot = 0.02 * Math.cos(e.t * 0.22 + e.i * 1.7);
  lhShipTail(G, F, e, dt);
}
// a destroyer's wake, smoke and AA, wherever it's been put (Seawall steers its own)
function lhShipTail(G, F, e, dt) {
  if (F.back && e.y > H + 140 && !e.leaving) { e.leaving = true; e.noStrike = true; }
  if (Math.abs(F.v) > 10 && e.y < H + 100) wake(e, e.kind === 'dd' ? 74 : 84, 0.8);
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) {
      e.smokeT = e.hp < e.max * 0.3 ? 0.06 : 0.13;
      smokePuff(e.x + rand(-8, 8), e.y + rand(-30, 30), rand(6, 10), { alpha: 0.5 });
      if (e.hp < e.max * 0.3 && chance(0.4)) FX.add({ kind: 'glow', spr: SPR.glowO, x: e.x + rand(-8, 8), y: e.y + rand(-30, 30), size: rand(6, 10), life: 0.3, alpha: 0.8, ground: true, layer: 'low' });
    }
  }
  // the destroyers' AA: tracers at whatever of theirs comes close (show only)
  if (e.kind === 'dd' && e.y < H - 20) {
    e.aaT -= dt;
    let best = null, bd = 300 * 300;
    for (const a of G.air) {
      if (a.dead || a.def.bossAir || a.y < 0) continue;
      const q = dist2(a.x, a.y, e.x, e.y);
      if (q < bd) { bd = q; best = a; }
    }
    for (let k = 0; k < 2; k++) {
      const want = best ? headingOf(best.x - e.x, best.y - (e.y + (k ? 40 : -40))) : (k ? Math.PI : 0);
      e.guns[k] = turnToward(e.guns[k], want, 3 * dt);
    }
    if (best && e.aaT <= 0) {
      e.aaT = rand(0.14, 0.26);
      const k = chance(0.5) ? 0 : 1, gx = e.x, gy = e.y + (k ? 40 : -40);
      const tx = best.x + rand(-26, 26), ty = best.y + rand(-26, 26), life = Math.max(0.06, Math.hypot(tx - gx, ty - gy) / 800);
      FX.add({ kind: 'spark', x: gx, y: gy, vx: (tx - gx) / life, vy: (ty - gy) / life, life, size: 1.2, color: PC.yellow, layer: 'high' });
      if (chance(0.25)) FX.add({ kind: 'glow', spr: SPR.glowO, x: tx, y: ty, size: 6, life: 0.15, delay: life, alpha: 0.7, layer: 'high' });
      e.muzzle = 0.06; e.mk = k;
    }
  }
  if (e.muzzle > 0) e.muzzle -= dt;
}

function drawLhShip(ctx, e) {
  if (e.y < -120 || e.y > H + 120) return;
  const s = SPR[e.spr];
  drawSpr(ctx, s, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.5, 1, 'white');
  if (e.kind === 'dd') {
    for (let k = 0; k < 2; k++) {
      const gy = e.y + (k ? 46 : -46);
      drawSpr(ctx, SPR.rNavalGun, e.x, gy, e.guns[k]);
      if (e.muzzle > 0 && e.mk === k) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, e.x + dirX(e.guns[k]) * 14 - 6, gy + dirY(e.guns[k]) * 14 - 6, 12, 12);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }
}

// Their boats that reach the fleet: the destroyers' guns get them (no pay)
function lhFleetFire(G) {
  const F = G.lhFleet;
  if (!F) return;
  for (const o of G.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || o.kind !== 'ltboat' || o.sy < 0) continue;
    for (const e of F.list) {
      if (e.dead || e.kind !== 'dd' || Math.abs(o.x - e.x) > 60 || Math.abs(o.sy - e.y) > 110) continue;
      e.muzzle = 0.15; e.mk = o.sy < e.y ? 0 : 1;
      Sfx.cannon();
      killGround(o, true);
      break;
    }
  }
}

// A ship lost (or the troopships, burned through): it stops where it is,
// burns and goes down, drifting astern as the fjord goes by
function lhSinkShip(G, e) {
  if (e.sunkT) return;
  e.sunkT = G.t;
  e.dead = true;
  G.lhSinkers.push({ spr: SPR[e.spr], x: e.x, d: e.d, rot: e.rot, t0: G.t, big: e.kind === 'troop', fireT: 0 });
  Terrain.decal(e.x, e.d, 110, decalSlick(e.kind === 'troop' ? 70 : 56));
}
function updateLhSinkers(G, dt) {
  for (const q of G.lhSinkers) {
    const k = (G.t - q.t0) / (q.big ? 8 : 5.5), y = groundY(q.d);
    if (k >= 1 || y > H + 120) continue;
    q.fireT -= dt;
    if (q.fireT <= 0) {
      q.fireT = q.big ? 0.05 : 0.09;
      const L = q.big ? 70 : 60;
      smokePuff(q.x + rand(-14, 14), y + rand(-L, L), rand(8, 14), { alpha: 0.55 });
      if (chance(0.5)) FX.add({ kind: 'glow', spr: SPR.glowO, x: q.x + rand(-12, 12), y: y + rand(-L, L), size: rand(8, 14), life: 0.35, alpha: 0.85, ground: true, layer: 'low' });
      if (k < 0.6 && chance(0.12)) explosion(q.x + rand(-12, 12), y + rand(-L, L), rand(14, 26), { ground: true });
    }
  }
}
function drawLhSinkers(ctx, G) {
  for (const q of G.lhSinkers) {
    const k = clamp((G.t - q.t0) / (q.big ? 8 : 5.5), 0, 1), y = groundY(q.d);
    if (k >= 1 || y < -120 || y > H + 120) continue;
    const roll = q.rot + (q.big ? 0.18 : -0.22) * k;
    drawSpr(ctx, q.spr, q.x, y, roll, 1 - k * 0.12, 1 - k * 0.9);
    drawSpr(ctx, q.spr, q.x, y, roll, 1 - k * 0.12, 0.4 + k * 0.5, 1, 'dark');
  }
}

// ---------------------------------------------------------------------------
// Torpedo boats: they run down the fjord at the fleet, mark a destroyer and
// slow to aim; when the marker closes two torpedoes go, and they turn away
// ---------------------------------------------------------------------------
GROUND_TYPES.ltboat = { spr: 'ltBoat', hp: 34, r: 13, score: 900, credits: 180, size: 24, sh: 0, water: true, sink: 1.2, update: updateTorpBoat };
const TB = { RUN: 62, AIM: 3.4, SLOW: -42, OFF: -160, TORP: 125, SIDE: 55, BRAKE: 90 };

function updateTorpBoat(o, dt) {
  const G = Game, F = G.lhFleet;
  o.tx = o.sx; o.ty = o.sy;
  if (o.tb === undefined) { o.tb = 'run'; o.vd = TB.RUN; o.rot = Math.PI; }
  // once it's away off the top it's gone (it used to hang just above the
  // screen, in the fleet's way, for the rest of the stretch)
  if (o.sy < -40) { if (o.tb === 'off') { o.dead = true; o.gone = true; } return false; }
  const live = G.state === 'play' && G.player.alive;
  if (o.tb === 'run') {
    // in toward the fleet's lane
    const t = o.strike && o.strike.target;
    const gx = t ? t.x + (o.x < t.x ? -50 : 50) : (o.lane ?? o.x);
    // the fjord, or Seawall's coast: stay on the water, and out of the fleet's way
    // (at a boat's speed across: it used to close most of the gap each frame and snap over)
    const x0 = o.x;
    if (G.mission.id === 'seawall') o.x = moveToward(o.x, swBoatLine(G, o, gx, 24, swShoreX(G.map, o.d) - 24, false), TB.SIDE, dt);
    else o.x = moveToward(o.x, clamp(gx, 135, 465), TB.SIDE, dt);
    // the bow leans the way it's heading
    o.rot = turnToward(o.rot, headingOf((o.x - x0) / Math.max(dt, 1e-4), Math.max(30, G.scroll + o.vd)), 2.4 * dt);
    if (live && !o.strike && o.sy > 70 && F) {
      const tg = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] });
      if (tg && tg.fleet && tg.y > o.sy + 140) {
        o.strike = addStrike('torp', o, tg, { dmg: STRIKE_HALF, dur: TB.AIM / G.diff });
        o.tb = 'aim';
        if (!G.flags.lhTorp) { G.flags.lhTorp = true; G.later(0.4, () => G.say('brask', G.mission.id === 'seawall' ? "Torpedo boats, coming down the coast at us! Kestrel, get them before they launch!" : "Torpedo boats, coming down the fjord at us! Kestrel, get them before they launch!", 'tip')); }
      }
    }
    if (o.sy > H - 220 && !o.strike) { o.tb = 'off'; o.side = o.x < 300 ? -1 : 1; }
  } else if (o.tb === 'aim') {
    o.vd = moveToward(o.vd, TB.SLOW, TB.BRAKE, dt);
    // on Seawall's narrow coast it keeps edging out of the fleet's way as it aims
    if (G.mission.id === 'seawall') o.x = moveToward(o.x, swBoatLine(G, o, o.x, 24, swShoreX(G.map, o.d) - 24, false), TB.SIDE * 0.6, dt);
    const s = o.strike;
    if (s && !s.done && friendAlive(s.target)) {
      const t = s.target;
      o.rot = turnToward(o.rot, headingOf(t.x - o.sx, t.y - o.sy), 1.5 * dt);
      if (s.t >= s.dur) {
        s.done = true;
        for (const k of [-1, 1]) lhTorpedo(G, o.sx + k * 6, o.sy + 10, t, o.rot + k * 0.12);
        Sfx.launch();
        o.tb = 'off'; o.side = o.x < 300 ? -1 : 1;
      }
    } else { o.tb = 'off'; o.side = o.x < 300 ? -1 : 1; }
  } else {
    // away up the fjord, hugging a bank
    o.vd = moveToward(o.vd, TB.OFF, TB.BRAKE * 1.4, dt);
    o.x = moveToward(o.x, G.mission.id === 'seawall' ? swBoatLine(G, o, o.x, 24, swShoreX(G.map, o.d) - 24, true) : o.side < 0 ? 140 : 460, TB.SIDE * 1.3, dt);
    o.rot = turnToward(o.rot, 0, 2.2 * dt);
  }
  o.d -= o.vd * dt;
  o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 22, 0.9);
  return false;
}

// torpedoes: low in the water, a white line behind each; they can't be shot
function lhTorpedo(G, x, y, target, rot) {
  G.lhTorps.push({ x, y, target, rot, t: 0, dmg: STRIKE_HALF / 2 });
}
function updateLhTorps(G, dt) {
  for (const q of G.lhTorps) {
    if (q.dead) continue;
    q.t += dt;
    if (friendAlive(q.target)) {
      const [tx, ty] = friendXY(q.target);
      q.rot = turnToward(q.rot, headingOf(tx - q.x, ty - q.y), 1.4 * dt);
      if (Math.abs(tx - q.x) < 22 && Math.abs(ty - q.y) < 70) {
        q.dead = true;
        explosion(q.x, q.y, 28, { ground: true });
        for (let k = 0; k < 6; k++) FX.add({ kind: 'smoke', spr: SPR.steam, x: q.x + rand(-8, 8), y: q.y + rand(-8, 8), vy: -rand(20, 50), size: rand(5, 9), grow: 12, life: rand(0.6, 1.1), alpha: 0.7, ground: true, layer: 'low' });
        hurtFriend(q.target, q.dmg);
        continue;
      }
    }
    q.x += dirX(q.rot) * TB.TORP * dt; q.y += dirY(q.rot) * TB.TORP * dt + G.scroll * dt;
    if (chance(dt * 30)) FX.add({ kind: 'smoke', spr: SPR.steam, x: q.x - dirX(q.rot) * 6, y: q.y - dirY(q.rot) * 6, size: 2, grow: 4, life: 1.4, alpha: 0.5, ground: true, layer: 'ground' });
    if (q.t > 8 || q.y > H + 60 || q.y < -60) q.dead = true;
  }
  if (G.lhTorps.some(q => q.dead)) G.lhTorps = G.lhTorps.filter(q => !q.dead);
}
function drawLhTorps(ctx, G) {
  for (const q of G.lhTorps) drawSpr(ctx, SPR.ltTorp, q.x, q.y, q.rot);
}

// ---------------------------------------------------------------------------
function placeLighthouse(m, seed) {
  const R = makeRng(seed ^ 0x1a7e44);
  const { add, reserve, digIn, finish } = groundPlacer(m), fix = (x, d, r) => { reserve(x, d, r); m.clearSoft(x, d, r); };
  const guns = L => L.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-14, 14), opts || {}));
  // shore batteries sit at the water's edge, the bank behind them
  const shore = (x, d) => lhShore(m, x, d);
  const bat = (x, d) => { const px = shore(x, d); add('tibat', px, d, { tag: 'batteries', rot: 0 }); fix(px, d, 32); };
  const lance = (x, d) => { const px = shore(x, d); add('lance', px, d, { tag: 'batteries', shipAim: true }); fix(px, d, 26); };
  const boats = (d, xs) => xs.forEach((x, i) => add('ltboat', x, d + i * 70, { tag: 'boats', lane: x }));

  // (nothing that fires comes into view while the opening briefs play, from
  // 6250 to 8200 while Varga's news comes in, or from 12150 on)
  // --- the mouth and the outer fjord
  guns([['aa', 60, 2200], ['flak', 545, 2360]]);
  bat(70, 2300);
  boats(2700, [250]);
  guns([['sam', 548, 2850], ['aa', 52, 3150]]);
  bat(530, 3400);
  boats(3800, [340, 220]);
  guns([['flak', 50, 4000], ['aa', 552, 4300]]);
  bat(70, 4550);
  guns([['sam', 50, 4900]]);
  boats(5050, [380]);
  bat(530, 5350);
  guns([['flak', 548, 5650], ['aa', 56, 5900]]);
  boats(5950, [230, 370]);
  // --- the cliffs
  guns([['aa', 54, 8260], ['flak', 546, 8380]]);
  lance(64, 8250);
  boats(8250, [300]);
  bat(536, 8450);
  guns([['sam', 50, 8700]]);
  lance(540, 8900);
  boats(9200, [250, 350]);
  bat(66, 9450);
  guns([['flak', 548, 9650], ['aa', 52, 9900]]);
  lance(60, 10050);
  // --- the narrows approach
  boats(10650, [300]);
  bat(540, 10800);
  lance(548, 11050);
  guns([['sam', 60, 11100], ['flak', 540, 11350]]);
  bat(72, 11400);
  boats(11500, [230, 370]);
  lance(66, 11700);
  guns([['aa', 540, 11800], ['flak', 64, 12050]]);
  bat(530, 12100);

  // --- the Lighthouse: its rock, two casemates, three mirror buoys
  const hull = add('lhtower', 300, LTH.ROCK, { tag: 'boss', la: Math.PI, spin: 0, dir: 1, cyc: 0, lit: false, armed: false });
  const part = (kind, x, oy, opts = {}) => add(kind, x, LTH.ROCK + oy, Object.assign({ hull, ox: x - 300, oy }, opts));
  hull.guns = [part('lhgun', 228, -34, { trot: Math.PI, fireT: rand(1, 2) }), part('lhgun', 372, -34, { trot: Math.PI, fireT: rand(1.5, 2.5) })];
  hull.buoys = [part('lhbuoy', 118, -196, { ph: 0 }), part('lhbuoy', 482, -214, { ph: 2 }), part('lhbuoy', 300, -350, { ph: 4 })];
  const out = finish();
  out.splice(out.indexOf(hull), 1); out.push(hull);
  return out;
}

// ---------------------------------------------------------------------------
function lighthouseScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });
  const bomb = d => fn(d, G => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] }); if (t) strikeBomber('raven', t, { dmg: STRIKE_KILL, speed: 135, air: { hp: 80 } }); });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Northlight's blind, and Commander Brask's task force is going up Skarnfjord. Two troopships with the 4th Marines aboard, to land at Skarnvik behind the Nordmark line.");
  brief(40, 'brask', "Brask, on the Halvard. Glad to have you overhead, Kestrel. Three destroyers ahead of the troopships, and the fjord's narrow. Keep their guns off my ships.");
  fn(LTH.FLEET, G => lhSpawnFleet(G));
  wave(1250, { type: 'cross', left: true, n: 5 });
  wave(1600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(2000, { type: 'sabre', xs: [180, 420] });
  wave(2450, { type: 'uturn', left: false, n: 6 });
  chat(2600, 'enemy', 'Skarn control: Republic warships in the fjord mouth! Batteries, open fire!');
  wave(2950, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(3350, { type: 'kite', xs: [200, 400] });
  wave(3700, { type: 'cross', left: false, n: 6 });
  bomb(4100);
  wave(4400, { type: 'sabre', xs: [150, 300, 450] });
  wave(4750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(5050, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(5300, { type: 'vulture', xs: [300] });
  chat(5500, 'enemy', 'Skarn control to all boats: go for the destroyers. The troopships are spoken for.');
  wave(5650, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  wave(5900, { type: 'uturn', left: true, n: 6 });

  // news from the south (a lull)
  brief(LTH.NEWS, 'varga', "Kestrel, news from the south. The western group is moving again, north out of Greywater. Gyrfalcon's wing is out in front of it.");
  brief(LTH.NEWS + 10, 'tinker', "And we're up here.");
  brief(LTH.NEWS + 20, 'varga', "Up here, where everything he flies is built. Stay on the fleet, Kestrel.");

  // the cliffs
  wave(7500, { type: 'sabre', xs: [180, 420] });
  fn(7900, G => G.say('brask', "Lasers on the cliffs! They're turning on my ships!", 'tip'));
  wave(8100, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8400, { type: 'cross', left: true, n: 6 });
  wave(8700, { type: 'kite', xs: [160, 440] });
  bomb(8950);
  wave(9250, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(9500, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(9800, { type: 'uturn', left: false, n: 6 });
  wave(10150, { type: 'sabre', xs: [150, 300, 450], missile: true });

  // the narrows approach
  chat(10550, 'enemy', 'Skarn control: they are through the cliffs. Hold them at the narrows.');
  wave(10700, { type: 'cross', left: false, n: 6 });
  wave(11000, { type: 'kite', xs: [200, 400] });
  wave(11450, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(11650, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(11850, { type: 'kite', xs: [150, 300, 450], gap: 0.8 });

  // the Lighthouse: from beyond sight, at full charge
  chat(11950, 'enemy', 'Skarn control to Lighthouse. Republic fleet in the narrows approach, two troopships astern.');
  chat(12230, 'enemy', 'Lighthouse. Charging to full. Give me the troopships.');
  fn(LTH.CHARGE, G => lhLongShots(G));
  S.push({ d: LTH.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const LIGHTHOUSE_OBJECTIVES = [
  { id: 'fleet', label: 'Keep the destroyers afloat', bonus: 500, protect: true, total: 3, need: 2, hud: 'FLEET' },
  { id: 'batteries', label: 'Silence the shore batteries and cliff lasers', bonus: 400, frac: 0.7 },
  { id: 'boats', label: 'Sink the torpedo boats', bonus: 350, frac: 0.75 },
];
const LIGHTHOUSE_ZONES = [
  [0, 'The mouth of Skarnfjord'], [1600, 'Skarnfjord'], [LTH.CLIFFS, 'The Skarn cliffs'], [LTH.NARROWS, 'The narrows approach'], [LTH.BOSS - 100, 'The Skarn narrows'],
];

// ---------------------------------------------------------------------------
// The long shots: the Lighthouse, still out of sight up the fjord, burns
// through both troopships. Nothing you can do stops it.
// ---------------------------------------------------------------------------
function lhLongShots(G) {
  const F = G.lhFleet;
  if (!F || G.state !== 'play') return;
  const [a, b] = F.troops;
  G.showBanner('WARNING', 'Laser charging up the fjord', 3.2, PC.redHi);
  Sfx.alarm();
  G.say('sand', "Commander, that's the Lighthouse! At full charge it reaches the length of the fjord. Get your troopships out of line!", 'brief');
  G.say('brask', "Troopships, full ahead and scatter! All ships, make smoke!", 'brief');
  // the fleet scatters and runs for it, the troopships up the middle
  F.smoke = true; F.leadY = 350;
  const lanes = { Halvard: 64, Torsk: -138, Vaktel: 138, Kasimir: -62, Ostrava: 62 };
  for (const e of F.list) e.laneTo = lanes[e.name];
  // it fires once they've had their say: nothing they do makes a difference
  const fire = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.3, fire); return; }
    lhLongShot(G, a, 2.6, () => G.later(2.4, () => lhLongShot(G, b, 2.2, () => G.later(1.6, () => {
      G.flags.lhTroopsLost = true;
      G.say('brask', "The Ostrava too. Both of them. ...Get boats in the water. Everyone, boats in the water!", 'brief');
    }))));
  };
  G.later(1.0, fire);
}

function lhLongShot(G, t, aim, then) {
  if (!t || t.dead || G.state !== 'play') return;
  G.lhLong = { t, phase: 'aim', time: aim, aim0: aim, then };
}

function updateLhLong(G, dt) {
  const L = G.lhLong;
  if (!L) return;
  const tx = L.t.x, ty = L.t.dead ? groundY(L.t.d) : L.t.y;
  L.ex = 300; L.ey = groundY(LTH.ROCK);
  L.ang = headingOf(tx - L.ex, ty - L.ey);
  L.len = BEAM_FAR;
  L.time -= dt;
  if (L.phase === 'aim') {
    L.tick = (L.tick || 0) - dt;
    if (L.tick <= 0) { L.tick = 0.25; Sfx.lock(1 - L.time / L.aim0); }
    if (L.time <= 0) {
      L.phase = 'fire'; L.time = 1.1; L.hitP = false;
      Sfx.beamOn(); G.shake(12);
      // the troopship: burned through end to end
      const e = L.t;
      for (let k = 0; k < 8; k++) G.later(k * 0.12, () => explosion(e.x + rand(-16, 16), e.y + rand(-70, 70), rand(22, 40), { ground: true }));
      G.later(0.3, () => { explosion(e.x, e.y, 70, { ground: true }); Sfx.explode(80); G.shake(16); });
      e.leaving = true;
      lhSinkShip(G, e);
      if (L.then) L.then();
      if (e.name === 'Kasimir') G.later(1.3, () => G.say('brask', "Kasimir's hit! She's breaking up!", 'talk'));
    }
  } else if (L.phase === 'fire') {
    const p = G.player;
    if (!L.hitP && p.alive && beamHit(p.x, p.y, L.ex, L.ey, L.ang, 26, L.len)) { L.hitP = true; damagePlayer(p, 25); }
    if (chance(dt * 30)) lanceScorch(L.ex, L.ey, L.ang);
    if (L.time <= 0) G.lhLong = null;
  }
  if (G.lhLong) G.hazards.push({ lane: true, x: L.ex, y: L.ey, ang: L.ang, hw: 40 });
}

function drawLhLong(ctx, G) {
  const L = G.lhLong;
  if (!L || L.ex === undefined) return;
  if (L.phase === 'aim') {
    const k = 1 - L.time / L.aim0;
    drawAimLine(ctx, L.ex, L.ey, L.ang, L.len, k > 0.7, clamp(0.4 + k, 0.4, 1));
    // the light gathering beyond the top of the screen
    const x = L.ex + dirX(L.ang) * Math.max(0, -L.ey / Math.max(0.2, dirY(L.ang)));
    ctx.globalCompositeOperation = 'lighter';
    const s = 14 + 30 * k;
    ctx.globalAlpha = 0.5 + 0.5 * k;
    ctx.drawImage(SPR.glowW.img, x - s, -s, s * 2, s * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  } else drawLampBeam(ctx, L.ex, L.ey, L.ang, L.len, 18, clamp(L.time / 0.25, 0, 1));
}

// the lamp's light: white-gold, a wide soft glow round a hot core
function drawLampBeam(ctx, ex, ey, a, len, hw, k = 1) {
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
  ctx.globalCompositeOperation = 'lighter';
  const fl = rand(0.88, 1.12) * k;
  ctx.globalAlpha = 0.3 * fl; ctx.fillStyle = PC.amber;
  ctx.fillRect(-hw * 2.2, -len, hw * 4.4, len);
  ctx.globalAlpha = 0.75 * fl; ctx.fillStyle = PC.yellow;
  ctx.fillRect(-hw, -len, hw * 2, len);
  ctx.globalAlpha = Math.min(1, fl); ctx.fillStyle = PC.hot;
  ctx.fillRect(-hw * 0.45, -len, hw * 0.9, len);
  ctx.drawImage(SPR.glowW.img, -hw * 3, -hw * 3, hw * 6, hw * 6);
  ctx.restore();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// the dark beam's path: a faint line, flickering when it's about to light
function drawLampGuide(ctx, ex, ey, a, len, cue) {
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
  const on = cue > 0 ? (Math.floor(Game.t * 16) % 2 ? 0.95 : 0.55) : 0.32;
  ctx.globalAlpha = on;
  ctx.fillStyle = 'rgba(14,15,13,0.5)'; ctx.fillRect(-2, -len, 4, len);
  ctx.fillStyle = cue > 0 ? PC.amber : PC.mustard;
  for (let y = 0; y < len; y += 12) ctx.fillRect(-1, -y - 7, 2, 7);
  ctx.restore(); ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// The Lighthouse
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  lhtower: { spr: null, hp: LTH.TOWER_HP, r: 34, score: 24000, credits: 3400, size: 80, update: updateLhTower, onKill: lighthouseDown },
  lhgun: { spr: null, hp: LTH.GUN_HP, r: 15, score: 2000, credits: 260, size: 30, update: updateLhGun, draw: drawLhGun },
  lhbuoy: { spr: null, hp: LTH.BUOY_HP, r: 14, score: 1800, credits: 240, size: 26, water: true, sink: 1.4, update: updateLhBuoy, draw: drawLhBuoy },
});
for (const k of ['lhtower', 'lhgun', 'lhbuoy']) BOSS_PARTS.add(k);

const lhParts = o => [o, ...o.guns, ...o.buoys];
function lhFrac(o) {
  const L = lhParts(o);
  return L.reduce((s, q) => s + (q.dead || q.sinking !== undefined ? 0 : Math.max(0, q.hp)), 0) / L.reduce((s, q) => s + q.def.hp, 0);
}
const lhLive = () => Game.bossOn && Game.player.alive && Game.state === 'play';
// the beams it has lit: one, or two opposite below half
const lhBeams = o => (o.ph2 ? [o.la, o.la + Math.PI] : [o.la]);

function updateLhTower(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.wreck) return false;
  if (!o.armed) {
    // charging back up: the lamp turns slowly, dark
    o.la += 0.3 * dt;
    o.lit = false;
    return false;
  }
  const ph2 = o.hp < o.def.hp * 0.5;
  if (ph2 && !o.ph2) {
    o.ph2 = true; G.shake(8); Sfx.alarm(); o.cyc = 0;
    G.say('enemy', 'Lighthouse, lamp housing damaged! ...Light the second lens. Light everything.', 'talk');
    G.later(1.6, () => G.say('sand', "Two beams now, Kestrel, back to back. Same rhythm: cross them in the dark.", 'tip'));
  }
  if (!lhLive()) { o.lit = false; return false; }
  // the turn: clockwise, all the way round, like any lighthouse
  o.spin = approach(o.spin, (ph2 ? LAMP.SPIN2 : LAMP.SPIN) * G.diff, 0.8, dt);
  o.la += o.spin * dt;
  // lit, then dark
  const lit = ph2 ? LAMP.LIT2 : LAMP.LIT, dark = ph2 ? LAMP.DARK2 : LAMP.DARK;
  o.cyc += dt;
  if (o.cyc >= lit + dark) o.cyc -= lit + dark;
  const was = o.lit;
  o.lit = o.cyc < lit;
  o.cue = !o.lit && o.cyc > lit + dark - LAMP.CUE;
  if (o.lit && !was) { o.srcA.once = null; o.srcB.once = null; Sfx.beamOn(); }
  if (o.lit) {
    lhBeams(o).forEach((a, i) => {
      burnLine(i ? o.srcB : o.srcA, o.sx, o.sy, a, LAMP.HW, dt, { dmg: 9, len: LAMP.LEN, wingDmg: 12 });
      if (chance(dt * 18)) lanceScorch(o.sx, o.sy, a);
    });
    // the light crossing a mirror buoy: it catches it
    for (const q of o.buoys) {
      if (q.dead || q.sinking !== undefined || q.cd > 0 || q.tm !== 'idle') continue;
      const ang = headingOf(q.sx - o.sx, q.sy - o.sy), dd = Math.hypot(q.sx - o.sx, q.sy - o.sy);
      if (lhBeams(o).some(a => Math.abs(angleDiff(a, ang)) < 22 / dd + Math.abs(o.spin) * dt)) lhCatch(q);
    }
  }
  // the lamp pulses a ring of bolts
  o.pulseT -= dt;
  if (o.pulseT <= 0) {
    o.pulseT = (ph2 ? LAMP.PULSE2 : LAMP.PULSE) / G.diff;
    const n = ph2 ? LAMP.RING2 : LAMP.RING, a0 = rand(0, TAU);
    for (let k = 0; k < n; k++) eShot(o.sx, o.sy, a0 + (k / n) * TAU, 145, SPR.bOrange, 6, 5);
    FX.add({ kind: 'ring', x: o.sx, y: o.sy, size: 20, grow: 120, life: 0.35, alpha: 0.7, layer: 'high', color: PC.yellow });
    Sfx.zap();
  }
  return false;
}

function lhCatch(q) {
  const G = Game;
  q.tm = 'aim'; q.tt = LAMP.THROW_AIM; q.cd = LAMP.THROW_CD;
  q.ta = aimFrom(q.sx, q.sy);
  FX.add({ kind: 'glow', spr: SPR.glowW, x: q.sx, y: q.sy, size: 26, life: 0.3, alpha: 0.9, layer: 'high' });
  if (!G.flags.lhMirror) { G.flags.lhMirror = true; G.later(0.8, () => G.say('tinker', "Those buoys are mirrors, Lead! They catch the light and throw it back at you!", 'tip')); }
}

function updateLhBuoy(q, dt) {
  const G = Game, h = q.hull;
  // moored: it bobs round its anchor, its mirror turning
  q.t = (q.t || 0) + dt;
  q.x = 300 + q.ox + 10 * Math.sin(q.t * 0.6 + q.ph);
  q.d = h.d + q.oy + 8 * Math.cos(q.t * 0.5 + q.ph);
  q.sx = q.x; q.sy = groundY(q.d); q.tx = q.sx; q.ty = q.sy;
  q.mrot = (q.mrot || q.ph) + 0.8 * dt;
  if (q.tm === undefined) { q.tm = 'idle'; q.cd = 0; }
  q.cd -= dt;
  if (!lhLive() || h.wreck) { q.tm = 'idle'; return false; }
  q.tt -= dt;
  if (q.tm === 'aim') {
    q.ta = turnToward(q.ta, aimFrom(q.sx, q.sy), 2.2 * dt);
    q.tick = (q.tick || 0) - dt;
    if (q.tick <= 0) { q.tick = 0.25; Sfx.lock(1 - q.tt / LAMP.THROW_AIM); }
    if (q.tt <= 0) { q.tm = 'lock'; q.tt = LAMP.THROW_LOCK; }
  } else if (q.tm === 'lock') {
    if (q.tt <= 0) { q.tm = 'fire'; q.tt = LAMP.THROW_FIRE; q.once = null; Sfx.beamOn(); }
  } else if (q.tm === 'fire') {
    burnLine(q, q.sx, q.sy, q.ta, 7, dt, { dmg: 8, wingDmg: 12 });
    if (q.tt <= 0) q.tm = 'idle';
  }
  return false;
}
function drawLhBuoy(ctx, q) {
  drawSpr(ctx, SPR.lhBuoy, q.sx, q.sy, 0);
  drawSpr(ctx, SPR.lhMirror, q.sx, q.sy - 1, q.mrot || 0);
  if (q.flash > 0) drawSpr(ctx, SPR.lhBuoy, q.sx, q.sy, 0, 1, 0.6, 1, 'white');
  if (q.tm === 'aim' || q.tm === 'lock') {
    ctx.globalCompositeOperation = 'lighter';
    const s = 8 + 8 * (q.tm === 'lock' ? 1 : 1 - q.tt / LAMP.THROW_AIM);
    ctx.drawImage(SPR.glowW.img, q.sx - s, q.sy - s, s * 2, s * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function updateLhGun(q, dt) {
  const G = Game, h = q.hull, p = G.player;
  q.x = 300 + q.ox; q.d = h.d + q.oy; q.sx = q.x; q.sy = groundY(q.d); q.tx = q.sx; q.ty = q.sy;
  q.trot = turnToward(q.trot, aimFrom(q.sx, q.sy), 2.0 * dt);
  if (!lhLive() || h.wreck) return false;
  q.fireT -= dt;
  if (q.fireT <= 0 && Math.abs(angleDiff(q.trot, aimFrom(q.sx, q.sy))) < 0.35) {
    q.k = (q.k || 0) + 1;
    q.fireT = rand(1.05, 1.3) / (G.diff * (h.ph2 ? 1.2 : 1)); q.muzzle = 0.12;
    const mx = q.sx + dirX(q.trot) * 18, my = q.sy + dirY(q.trot) * 18;
    if (q.k % 3 === 0) flakShell(mx, my, p.x, p.y, 250, 9);
    else for (const s of [-1, 1]) eShot(mx + Math.cos(q.trot) * 4 * s, my + Math.sin(q.trot) * 4 * s, q.trot, 240, SPR.bRed, 7, 5);
    Sfx.cannon();
  }
  return false;
}
function drawLhGun(ctx, q) {
  drawSpr(ctx, SPR.nwGun, q.sx, q.sy, q.trot);
  if (q.flash > 0) drawSpr(ctx, SPR.nwGun, q.sx, q.sy, q.trot, 1, 0.6, 1, 'white');
  if (q.muzzle > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, q.sx + dirX(q.trot) * 20 - 10, q.sy + dirY(q.trot) * 20 - 10, 20, 20);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function lighthouseDown(o) {
  const G = Game;
  o.wreck = true; o.lit = false; o.deck = true;
  G.lhLong = null;
  for (const q of [...o.guns, ...o.buoys]) if (!q.dead && q.sinking === undefined) killGround(q, true);
  G.eBullets.length = 0; G.hazards = [];
  G.say('enemy', 'Lighthouse... lens is gone... the whole lamp room is—', 'talk');
  for (let k = 0; k < 14; k++) G.later(k * 0.15, () => explosion(o.sx + rand(-30, 30), o.sy + rand(-30, 30), rand(22, 40), { ground: true }));
  G.later(2.2, () => {
    explosion(o.sx, o.sy, 120, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 160, grow: 240, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    for (let k = 0; k < 16; k++) { const a = rand(0, TAU), sp = rand(120, 260); FX.add({ kind: 'spark', x: o.sx, y: o.sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2, life: rand(0.5, 1), size: 2, color: PC.hot, layer: 'high' }); }
    G.shake(22); Sfx.moab();
    o.fell = G.t;
    Terrain.decal(o.x, o.d, 90, decalCrater(60));
  });
  G.later(4.2, () => { o.dead = true; G.onBossKilled(); });
  return false;
}

// the rock, the tower's long shadow and the tower, under everything else
function drawLighthouse(ctx, G) {
  const o = G.lhTower;
  if (!o) return;
  // placed from the ground, not o.sy: once the wreck is dead nothing updates
  // that, and the stump would ride up the screen as you fly on
  const x = o.x, y = groundY(o.d);
  if (y < -260 || y > H + 200) return;
  drawSpr(ctx, SPR.lhRock, x, y + 6, 0);
  if (o.fell) {
    drawSpr(ctx, SPR.lhStump, x, y, 0);
    return;
  }
  drawSpr(ctx, SPR.lhTower, x, y, 0);
  if (o.flash > 0) drawSpr(ctx, SPR.lhTower, x, y, 0, 1, 0.4, 1, 'white');
  for (const a of lhBeams(o)) drawSpr(ctx, SPR.lhLens, x, y, a);
  // the lamp: brightening as it charges, or as a pulse gathers
  const gather = o.armed && o.pulseT < 0.6 ? 1 - o.pulseT / 0.6 : 0;
  const k = o.wreck ? 0 : o.lit ? 1 : !o.armed ? 0.35 + 0.25 * Math.sin(G.t * 3) : o.cue ? 0.7 : 0.3;
  const s = 16 + 14 * Math.max(k, gather);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.max(k, gather);
  ctx.drawImage(SPR.glowW.img, x - s, y - s, s * 2, s * 2);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
function drawLighthouseBeams(ctx, G) {
  const o = G.lhTower;
  if (o && !o.wreck && o.armed && G.bossOn) {
    for (const a of lhBeams(o)) {
      if (o.lit) drawLampBeam(ctx, o.sx, o.sy, a, LAMP.LEN, LAMP.HW, clamp(o.cyc / 0.08, 0, 1));
      else drawLampGuide(ctx, o.sx, o.sy, a, LAMP.LEN, o.cue ? 1 : 0);
    }
    for (const q of o.buoys) {
      if (q.dead || q.sinking !== undefined) continue;
      if (q.tm === 'aim') drawAimLine(ctx, q.sx, q.sy, q.ta, BEAM_FAR, false, clamp(1.3 - q.tt / LAMP.THROW_AIM, 0.35, 1));
      else if (q.tm === 'lock') drawAimLine(ctx, q.sx, q.sy, q.ta, BEAM_FAR, true);
      else if (q.tm === 'fire') drawLampBeam(ctx, q.sx, q.sy, q.ta, BEAM_FAR, 7, clamp(q.tt / 0.1, 0, 1));
    }
  }
  drawLhLong(ctx, G);
}
// for the test pilot: the lit beams and where they're swinging; buoy throws
function lhHazards(G) {
  const o = G.lhTower;
  if (!o || o.wreck || !o.armed || !G.bossOn) return;
  if (o.lit || o.cue) for (const a of lhBeams(o)) {
    if (o.lit) G.hazards.push({ lane: true, x: o.sx, y: o.sy, ang: a, hw: LAMP.HW + 12 });
    if (Math.abs(o.spin) > 0.05) G.hazards.push({ sweep: true, x: o.sx, y: o.sy, ang: a, dir: Math.sign(o.spin), span: 0.5 });
  }
  for (const q of o.buoys) {
    if (q.dead || q.sinking !== undefined) continue;
    if ((q.tm === 'aim' && q.tt < LAMP.THROW_AIM * 0.6) || q.tm === 'lock' || q.tm === 'fire') G.hazards.push({ lane: true, x: q.sx, y: q.sy, ang: q.ta, hw: 7 + 14 });
  }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function lighthouseInit(G) {
  G.lhFleet = null; G.lhTower = null; G.lhLong = null;
  G.lhTorps = []; G.lhSinkers = [];
  act4Init(G);
  wingInit(G);
}

function lighthouseUpdate(G, dt) {
  act4Update(G, dt);
  if (!G.lhTower) G.lhTower = G.ground.find(q => q.kind === 'lhtower') || null;
  updateLhFleet(G, dt);
  lhFleetFire(G);
  updateLhTorps(G, dt);
  updateLhLong(G, dt);
  updateLhSinkers(G, dt);
  const F = G.lhFleet;
  if (F) {
    for (const e of F.list) {
      if (e.dead && !e.sunkT) lhSinkShip(G, e);
      // making smoke: it doesn't save them
      if (F.smoke && !e.dead && e.y < H + 60 && chance(dt * 6)) smokePuff(e.x + rand(-10, 10), e.y + rand(20, 60), rand(10, 16), { alpha: 0.4 });
    }
  }
  // the cliff lances: about half their burns go for a destroyer
  for (const o of G.ground) {
    if (o.kind !== 'lance' || !o.shipAim || o.dead) continue;
    if (o.lm !== 'idle') { o.rolled = false; continue; }
    if (o.rolled || o.aimAt || o.lt > 0.15) continue;
    o.rolled = true;
    if (chance(0.45)) { const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] }); if (t && t.fleet && t.y > o.sy + 60) o.aimAt = t; }
  }
  lhHazards(G);
}

function lighthouseJumped(G, d) {
  const F = G.lhFleet;
  if (F) { for (const e of F.list) e.dead = true; G.escorts = G.escorts.filter(e => !e.fleet); G.lhFleet = null; }
  if (d > LTH.CHARGE) G.flags.lhTroopsLost = true;
  if (d > LTH.FLEET + 300) lhSpawnFleet(G, G.rcam + H - LH_LEAD_Y);
}

function lighthouseStartBoss(G) {
  G.targetScroll = 0;
  const o = G.lhTower = G.ground.find(q => q.kind === 'lhtower' && !q.dead);
  if (!o) return;
  const F = G.lhFleet;
  G.showBanner('WARNING', 'The Lighthouse', 3.5, PC.redHi);
  Sfx.alarm();
  o.srcA = {}; o.srcB = {};
  o.spin = 0; o.pulseT = 3.0; o.cyc = 0;
  G.later(0.8, () => {
    G.say('brask', "There it is, on the rock. All ships, full astern! Kestrel, put that light out.", 'brief');
    if (F) { F.back = true; F.smoke = false; }
  });
  G.later(1.6, () => G.say('sand', "Its beam can't reach the fleet now, but it'll reach you. It turns like any lighthouse: lit, then dark. Cross it in the dark.", 'brief'));
  // it lights as she explains it
  G.later(9.0, () => {
    if (o.dead || o.wreck) return;
    // it lights pointing up the fjord, and comes round to you clockwise
    o.armed = true; o.la = 0;
  });
  G.engageWhen(() => o.armed);
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'kite', xs: [200, 400] }, { type: 'transport', x: 160, drop: 'ammoMain' },
    { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'cross', left: true, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 12, () => !o.dead && !o.wreck, 16);
}

function lighthouseBar(G) {
  const o = G.lhTower;
  if (!o || o.dead || o.wreck || !G.flags.bossAt) return null;
  return ['THE LIGHTHOUSE', lhFrac(o), !o.armed ? 'CHARGING' : o.lit ? 'LAMP LIT' : 'LAMP DARK'];
}

function lighthouseDrawUnder(ctx, G) {
  drawLhSinkers(ctx, G);
  drawLhTorps(ctx, G);
  drawLighthouse(ctx, G);
}
function lighthouseDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawLighthouseBeams(ctx, G);
}

// --- art ----------------------------------------------------------------------
function drawRDestroyerSpr(g) {
  // a long slate hull, bow up: a gun fore and aft (drawn on top), the bridge,
  // a funnel, and the yellow recognition panel on the foredeck
  symPath(g, [[0, -76], [9, -60], [17, -30], [19, 10], [18, 52], [14, 68], [8, 74], [0, 75]]);
  fillStroke(g, linGrad(g, -19, 0, 19, 0, [REP.dark, REP.hull, REP.mid, REP.hull, REP.dark]), '#0e0f0d', 1.1);
  g.fillStyle = '#34464a'; g.fillRect(-13, -50, 26, 112);
  g.fillStyle = 'rgba(14,15,13,0.25)'; for (let y = -46; y < 60; y += 10) g.fillRect(-13, y, 26, 1);
  g.fillStyle = REP.id; g.fillRect(-7, -60, 14, 3);
  g.beginPath(); g.roundRect(-10, -30, 20, 20, 3); fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#5d7470', REP.light, '#5d7470']), '#0e0f0d', 0.9);
  g.fillStyle = '#1a2830'; g.fillRect(-8, -29, 16, 3);
  g.fillStyle = '#88867b'; g.fillRect(-1, -38, 2, 9);
  g.beginPath(); g.ellipse(0, 2, 6, 8, 0, 0, TAU); fillStroke(g, '#292b27', '#0e0f0d', 0.8);
  g.fillStyle = REP.id; g.fillRect(-6, -2, 12, 2);
  g.beginPath(); g.roundRect(-9, 16, 18, 16, 2); fillStroke(g, REP.mid, '#0e0f0d', 0.8);
  // AA tubs and depth-charge rails astern
  both(s => { g.beginPath(); g.arc(s * 13, -12, 3.5, 0, TAU); fillStroke(g, '#2c444c', '#0e0f0d', 0.6); g.fillStyle = '#5c5d55'; g.fillRect(s * 10 - 1, 62, 2, 8); });
}
function drawRNavalGunSpr(g) {
  for (const s of [-1, 1]) { g.fillStyle = '#3d4248'; g.fillRect(s * 2.5 - 1, -16, 2, 11); }
  g.beginPath(); g.roundRect(-7, -7, 14, 13, 4); fillStroke(g, linGrad(g, -7, 0, 7, 0, [REP.hull, REP.light, REP.hull]), '#0e0f0d', 0.8);
  g.fillStyle = REP.id; g.fillRect(-2, 2, 4, 2);
}
function drawRTroopshipSpr(g) {
  // a broad liner hull in grey, landing craft slung along both sides, the
  // bridge and two funnels aft, recognition panel across the bow
  symPath(g, [[0, -86], [12, -72], [24, -40], [27, 0], [27, 60], [23, 78], [13, 85], [0, 86]]);
  fillStroke(g, linGrad(g, -27, 0, 27, 0, ['#232b2d', '#4b5655', '#5f6b68', '#4b5655', '#232b2d']), '#0e0f0d', 1.2);
  g.fillStyle = '#414b49'; g.fillRect(-19, -60, 38, 132);
  g.fillStyle = REP.id; g.fillRect(-10, -70, 20, 3.5);
  for (const y of [-54, -32, -10, 12, 34]) both(s => {
    g.beginPath(); g.roundRect(s * 21 - 4, y, 8, 18, 2); fillStroke(g, '#5c6a52', '#0e0f0d', 0.6);
    g.fillStyle = '#3b4434'; g.fillRect(s * 21 - 2.5, y + 3, 5, 12);
  });
  g.beginPath(); g.roundRect(-15, 18, 30, 44, 4); fillStroke(g, linGrad(g, -15, 0, 15, 0, ['#8a948c', '#b9c0b4', '#8a948c']), '#0e0f0d', 0.9);
  g.fillStyle = '#22353e'; for (const y of [22, 30]) g.fillRect(-12, y, 24, 2.5);
  for (const y of [40, 54]) { g.beginPath(); g.ellipse(0, y, 6, 7, 0, 0, TAU); fillStroke(g, '#292b27', '#0e0f0d', 0.8); g.fillStyle = REP.id; g.fillRect(-6, y - 3, 12, 2); }
  g.fillStyle = '#88867b'; for (const y of [-40, 0]) { g.fillRect(-1, y, 2, 16); g.fillRect(-12, y + 8, 24, 1.4); }
}
function drawLtBoatSpr(g) {
  // a Directorate torpedo boat: a narrow grey hull, a tube each side, red stripe
  symPath(g, [[0, -24], [5, -16], [8, -2], [8, 16], [6, 22], [0, 23]]);
  fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#383a35', '#717068', '#383a35']), '#0e0f0d', 0.9);
  both(s => { g.fillStyle = '#2b2c26'; g.fillRect(s * 5.5 - 1.6, -2, 3.2, 18); g.fillStyle = '#88867b'; g.fillRect(s * 5.5 - 1, -3, 2, 2); });
  g.beginPath(); g.roundRect(-4, -9, 8, 10, 2); fillStroke(g, '#88867b', '#0e0f0d', 0.6);
  g.fillStyle = '#22353e'; g.fillRect(-3, -8, 6, 2);
  g.fillStyle = EN_RED; g.fillRect(-6, 14, 12, 2);
}
function drawLtTorpSpr(g) {
  g.fillStyle = '#1b1d1a'; g.beginPath(); g.ellipse(0, 0, 1.8, 6, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(235,233,224,0.8)'; g.fillRect(-0.8, -6, 1.6, 2);
}
function drawLhRockSpr(g) {
  // a dark rock in the narrows, snow in its hollows; a concrete apron round
  // the tower, two gun pads, a jetty on the south side
  const R = makeRng(4024);
  g.beginPath();
  for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU, r = (i % 28 === 0 ? 1 : R.range(0.86, 1.08)); const x = Math.cos(a) * 112 * r, y = Math.sin(a) * 76 * r; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
  g.closePath(); fillStroke(g, linGrad(g, -60, -60, 60, 60, ['#5c5d55', '#383a35']), '#0e0f0d', 1.4);
  g.fillStyle = 'rgba(235,233,224,0.7)';
  for (const [x, y, rx, ry] of [[-70, -30, 18, 8], [64, -36, 14, 6], [-40, 40, 16, 6], [76, 30, 12, 5], [-90, 6, 8, 4], [20, -56, 14, 5]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  g.beginPath(); g.arc(0, 0, 44, 0, TAU); fillStroke(g, '#717068', '#383a35', 1);
  both(s => { g.beginPath(); g.arc(s * 72, 34, 18, 0, TAU); fillStroke(g, '#5d5c55', '#2b2c26', 1); });
  g.fillStyle = '#4a4942'; g.fillRect(-6, 40, 12, 40);
  g.fillStyle = EN_RED; g.fillRect(-30, 46, 60, 2.5);
}
function drawLhTowerSpr(g) {
  // the tower from above: a white-and-red banded drum, the gallery rail, the
  // lamp room's glass and, on top, the emitter (drawn turning, separately)
  for (let k = 0; k < 12; k++) {
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 30, (k / 12) * TAU, ((k + 1) / 12) * TAU); g.closePath();
    g.fillStyle = k % 2 ? '#d3cbb4' : EN_RED; g.fill();
  }
  g.strokeStyle = '#0e0f0d'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, 30, 0, TAU); g.stroke();
  g.beginPath(); g.arc(0, 0, 24, 0, TAU); fillStroke(g, '#292b27', '#0e0f0d', 1);
  g.strokeStyle = '#88867b'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke();
  for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; g.fillStyle = '#88867b'; g.fillRect(Math.cos(a) * 21 - 0.6, Math.sin(a) * 21 - 0.6, 1.2, 1.2); }
  g.beginPath(); g.arc(0, 0, 16, 0, TAU); fillStroke(g, '#3d5a64', '#0e0f0d', 0.8);
  g.fillStyle = 'rgba(143,184,201,0.5)'; for (let k = 0; k < 8; k++) { g.save(); g.rotate((k / 8) * TAU); g.fillRect(-0.6, -16, 1.2, 9); g.restore(); }
}
function drawLhLensSpr(g) {
  // the emitter: a squat housing with its lens up the sprite
  g.beginPath(); g.roundRect(-9, -8, 18, 18, 4); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#383a35', '#88867b', '#383a35']), '#0e0f0d', 1);
  g.beginPath(); g.moveTo(-7, -8); g.lineTo(-5, -18); g.lineTo(5, -18); g.lineTo(7, -8); g.closePath(); fillStroke(g, '#2b2c26', '#0e0f0d', 0.8);
  g.fillStyle = '#efb055'; g.fillRect(-4, -19, 8, 3);
  g.fillStyle = '#5c5d55'; g.fillRect(-7, 4, 14, 3);
}
function drawLhShadowSpr(g) {
  // the tower's long shadow down the rock and onto the water
  g.beginPath(); g.moveTo(-34, -46); g.lineTo(-10, -66); g.lineTo(40, 50); g.lineTo(18, 66); g.closePath(); g.fillStyle = '#000'; g.fill();
}
function drawLhStumpSpr(g) {
  g.beginPath(); g.arc(0, 0, 30, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 1.2);
  g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fillStyle = '#1b1d1a'; g.fill();
  g.fillStyle = '#5c5d55'; for (const [x, y, s] of [[-12, -8, 6], [8, 6, 7], [10, -12, 4], [-6, 12, 5]]) g.fillRect(x, y, s, s * 0.7);
  g.fillStyle = EN_RED; for (const a of [0.4, 2.1, 3.9]) g.fillRect(Math.cos(a) * 27 - 2, Math.sin(a) * 27 - 2, 4, 4);
}
function drawLhBuoySpr(g) {
  // a moored float: red and dark bands, a lamp-glass ring for the mirror
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.strokeStyle = EN_RED; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 9.5, 0, TAU); g.stroke();
  g.beginPath(); g.arc(0, 0, 6, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 0.6);
}
function drawLhMirrorSpr(g) {
  g.beginPath(); g.roundRect(-9, -2.5, 18, 5, 1); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#8fb8c9', '#fff6d6', '#8fb8c9']), '#0e0f0d', 0.6);
}
function buildLighthouseSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.rDestroyer = P(44, 156, drawRDestroyerSpr);
  SPR.rNavalGun = P(18, 36, drawRNavalGunSpr);
  SPR.rTroopship = P(60, 176, drawRTroopshipSpr);
  SPR.ltBoat = P(20, 50, drawLtBoatSpr);
  SPR.ltTorp = P(6, 14, drawLtTorpSpr);
  SPR.lhRock = P(236, 164, drawLhRockSpr);
  SPR.lhTower = P(64, 64, drawLhTowerSpr);
  SPR.lhLens = P(22, 40, drawLhLensSpr);
  SPR.lhShadow = P(80, 136, drawLhShadowSpr);
  SPR.lhStump = P(64, 64, drawLhStumpSpr);
  SPR.lhBuoy = P(28, 28, drawLhBuoySpr);
  SPR.lhMirror = P(22, 8, drawLhMirrorSpr);
}
