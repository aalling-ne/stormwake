'use strict';
// ---------------------------------------------------------------------------
// Operation Cloudbreak (Act V, mission 33): the long haul.
// Aurora's one finished strategic bomb is airborne in the Zenith, a flying
// wing bigger than anything the Directorate has flown, bound for the
// Nordheim bridgehead. All four Kestrels climb through the deck at dawn.
//   The picket line: radar pickets crossing high up and fast, each with a
//     fighter escort in formation. The Spark rocket fighters (a dark patch
//     on the deck, then one bursts out of it, fires a pair and is gone) come
//     thicker as a picket comes on station, and while it's in view it calls
//     them up at you in a steady stream.
//   The gunship box: Bastion gunships flying the same way you are. You
//     overtake them, so you meet the tail gunners first; abeam is quiet.
//   The Zenith, with Gyrfalcon in the Mk1 and three Falcons: Saker, Laggar,
//     Barbary. Juno and Pip take a Falcon each. Every engine you burn slows
//     the bomber; if it reaches the Nord the sortie is lost. Part way in,
//     everything eases off, Pip chases Barbary, and Gyrfalcon comes up
//     under him. No chute. (Scripted: the Zenith's hull and Gyrfalcon can't
//     be worn past a point until it has happened.)
// ---------------------------------------------------------------------------

const CB = {
  BOSS: 20900, GEN_END: 24800, LULL1: 6800, LULL2: 12800,
  PICKET_HP: 340, PICKET_SPEED: 78, STREAM: 0.8,
  GUN_HP: 380, GUN_DRIFT: 42,
  SPARK_HP: 30, SPARK_WARN: 1.1,
  RUN: 260, KM: 120,
  GYR_HP: 3600, GYR_RATE: 1.0, GYR_HOLD: 0.55,
  SAKER_HP: 1700, FAL_HP: 1300, FAL_FLOOR: 0.25,
  PIP_MIN: 20, PIP_T: 48, PIP_K: 0.74, ZEN_HOLD: 0.6,   // (Pip's scene can come 20 s in: with the lighter Zenith, 28 left its hull stuck at the hold)
  LOOP: 13,
};
const CB_STOPS = [[-1e9, [140, 158, 168]], [1e9, [136, 154, 166]]];
// high above it all at dawn: cool shadowed undersides, bone where the sun catches, a warm crown
const CB_BANDS = [
  [0.13, 0.17, 1.0, [104, 140, 160], 0],
  [0.0, 0.0, 0.95, [158, 178, 188], 0],
  [-0.15, -0.19, 0.8, [212, 204, 186], 0],
  [-0.26, -0.32, 0.5, [246, 230, 200], 0.45],
];

function generateCloudbreak(seed) {
  return generateThunderhead(seed, {
    salt: 0x5be0cd19, end: CB.GEN_END, stops: CB_STOPS, bands: CB_BANDS, shade: '58,84,104',
    gapMin: 700, gapMax: 1300, gapCol: ['#38545a', '#5c5d55', '#4a5a5a'],
  });
}

// ---------------------------------------------------------------------------
// The Spark: up out of the deck, a rocket pair, and gone
// ---------------------------------------------------------------------------
AIR_TYPES.cbspark = {
  spr: 'cbSpark', hp: CB.SPARK_HP, r: 15, score: 500, credits: 70, size: 26,
  hull: [[0, -21], [4, -8], [16, 8], [16, 12], [5, 12], [0, 17]],
};
const CB_SPARK_OFFS = [[[-120, -150], [120, -150]], [[-170, -60], [170, -60]], [[-90, -210], [0, -250], [90, -210]], [[-150, -120], [150, -120]]];
WAVE_TYPES.spark = (w, at) => (w.offs || pick(CB_SPARK_OFFS)).forEach(([dx, dy], i) => at(i * (w.gap || 0.35), () => cbSparkWarn(Game, dx, dy, i === 0 ? w.drop : null)));

function cbSparkWarn(G, dx, dy, drop) {
  const p = G.player;
  G.cbRise.push({ x: clamp(p.x + dx, 50, W - 50), y: clamp(p.y + dy, 110, H - 140), t: 0, dur: CB.SPARK_WARN, drop });
  if (!G.flags.cbSpark) { G.flags.cbSpark = true; G.say('tinker', "Contacts climbing out of the deck below us! Rocket fighters!", 'tip'); }
}
function cbRiseTick(G, dt) {
  for (const r of G.cbRise) {
    r.t += dt; r.y += G.scroll * dt;   // (a patch of the deck: it scrolls by)
    if (r.t >= r.dur && !r.done) { r.done = true; cbSparkSpawn(G, r); }
  }
  G.cbRise = G.cbRise.filter(r => r.t < r.dur + 0.3);
}
function cbSparkSpawn(G, r) {
  if (G.state !== 'play') return;
  spawnAir('cbspark', () => [r.x, r.y], {
    ai: cbSparkAI, draw: cbSparkDraw, ph: 'climb', st: 0, sc: 0.5, rot: aimFrom(r.x, r.y), vx: 0, vy: 0, drop: r.drop || null, shadowOff: [10, 16], noBump: true,
  });
  for (let i = 0; i < 7; i++) {
    const a = rand(0, TAU);
    FX.add({ kind: 'smoke', spr: SPR.steam, x: r.x + Math.cos(a) * 8, y: r.y + Math.sin(a) * 6, vx: Math.cos(a) * rand(50, 110), vy: Math.sin(a) * rand(40, 80), drag: 2, size: rand(8, 12), grow: 26, life: rand(0.5, 0.8), alpha: 0.55, layer: 'high' });
  }
  Sfx.woosh(0.35);
}
function cbSparkAI(e, dt) {
  const G = Game;
  e.st += dt;
  if (e.ph === 'climb') {
    e.sc = lerp(0.5, 1, clamp(e.st / 0.45, 0, 1));
    e.y -= 40 * dt;
    e.rot = turnToward(e.rot, aimFrom(e.x, e.y), 4 * dt);
    if (e.st > 0.45) { e.ph = 'aim'; e.st = 0; e.noBump = false; }   // (up level with you now: it can be flown into)
  } else if (e.ph === 'aim') {
    e.rot = turnToward(e.rot, aimFrom(e.x, e.y), 5 * dt);
    if (e.st > 0.35) {
      if (G.state === 'play' && G.player.alive) {
        const c = Math.cos(e.rot), s = Math.sin(e.rot);
        for (const k of [-1, 1]) eShot(e.x + c * 7 * k + dirX(e.rot) * 14, e.y + s * 7 * k + dirY(e.rot) * 14, e.rot + k * 0.06, 330, SPR.bOrange, 6, 6);
        Sfx.eshot();
      }
      e.ph = 'boost'; e.st = 0;
    }
  } else {
    // lit, straight up and away
    e.vy = Math.max(-660, e.vy - 1400 * dt);
    e.rot = turnToward(e.rot, 0, 5 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.y < -60) e.dead = true;
  }
  e.entered = true;
}
function cbSparkDraw(ctx, e) {
  const s = SPR.cbSpark, k = e.ph === 'boost' ? 1.6 : e.ph === 'climb' ? 1.3 : 0.8;
  ctx.globalCompositeOperation = 'lighter';
  const tx = e.x - dirX(e.rot) * 20 * e.sc, ty = e.y - dirY(e.rot) * 20 * e.sc, f = rand(0.8, 1.2) * k * e.sc;
  ctx.drawImage(SPR.glowO.img, tx - 9 * f, ty - 9 * f, 18 * f, 18 * f);
  ctx.drawImage(SPR.glowW.img, tx - 4 * f, ty - 4 * f, 8 * f, 8 * f);
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, s, e.x, e.y, e.rot, e.sc);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, e.sc, 0.75, 1, 'white');
}
// the patch of deck it comes out of: a shadow swelling under the cloud tops
function cbDrawRise(ctx, G) {
  for (const r of G.cbRise) {
    const k = clamp(r.t / r.dur, 0, 1);
    ctx.globalAlpha = 0.25 + 0.35 * k;
    ctx.fillStyle = '#38545a';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 8 + 12 * k, 6 + 9 * k, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = (0.5 + 0.5 * Math.sin(r.t * 22)) * (0.4 + 0.6 * k);
    ctx.strokeStyle = PC.orange; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, 26 - 10 * k, 20 - 8 * k, 0, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// The radar picket: across the top of the screen, calling Sparks up at you
// ---------------------------------------------------------------------------
AIR_TYPES.cbpicket = {
  spr: 'cbPicket', hp: CB.PICKET_HP, r: 24, score: 2200, credits: 320, size: 56, big: true, noGlow: true,
  hull: [[0, -36], [6, -24], [54, -8], [56, 0], [6, 4], [5, 24], [20, 30], [20, 35], [0, 36]],
};
WAVE_TYPES.picket = (w, at) => at(0, () => {
  const pk = cbPicketSpawn(w);
  for (let i = 0; i < (w.esc || 2); i++) cbEscortSpawn(pk, i);
});
function cbPicketSpawn(w) {
  const left = !!w.left, y0 = w.y || 150, x0 = left ? -90 : W + 90, x1 = left ? W + 90 : -90;
  const dur = (W + 180) / CB.PICKET_SPEED;
  return spawnAir('cbpicket', t => [lerp(x0, x1, t / dur), y0 + 22 * Math.sin(t * 0.7)], {
    tag: 'pickets', ai: cbPicketAI, draw: cbPicketDraw, dur, left, dome: rand(0, TAU), vecT: 0, side: chance(0.5) ? 1 : -1, gunT: 1.6, burst: 0, burstT: 0, muz: 0,
    rot: left ? Math.PI / 2 : -Math.PI / 2, shadowOff: [30, 46], drop: w.drop || null,
  });
}
// Where it calls the next Spark up: somewhere out in front of you, on
// alternating sides, never right under you
function cbStreamSpark(G, pk) {
  pk.side = -pk.side;
  const a = -Math.PI / 2 + pk.side * rand(0.35, 1.25), r = rand(130, 210);
  cbSparkWarn(G, Math.cos(a) * r, Math.sin(a) * r, null);
}
function cbPicketAI(e, dt) {
  const G = Game, p = G.player;
  const [nx, ny] = e.path(e.t);
  e.x = nx; e.y = ny;
  e.dome += dt * 2.4; e.muz -= dt;
  if (e.x > -40 && e.x < W + 40) e.entered = true;
  if (e.t > e.dur + 1) { e.dead = true; return; }
  if (!p.alive || G.state !== 'play') return;
  const on = e.x > 30 && e.x < W - 30;
  // from the moment it's in view it calls their rocket fighters up at you, one after another
  if (on) {
    e.vecT -= dt;
    if (e.vecT <= 0) {
      e.vecT = CB.STREAM * rand(0.85, 1.15) / G.diff;
      cbStreamSpark(G, e);
      if (!G.flags.cbVec) { G.flags.cbVec = true; G.say('tinker', "That radar plane is calling them up at us! Take the picket down, Lead!", 'tip'); }
    }
  }
  // its dorsal gun: aimed threes
  if (e.burst > 0) {
    e.burstT -= dt;
    if (e.burstT <= 0) { e.burst--; e.burstT = 0.12; e.muz = 0.05; eShot(e.x, e.y - 4, aimFrom(e.x, e.y) + rand(-0.05, 0.05), 250, SPR.bOrange, 6); Sfx.eshot(); }
  } else if (on) {
    e.gunT -= dt;
    if (e.gunT <= 0) { e.burst = 3; e.burstT = 0; e.gunT = rand(2.2, 2.8) / G.diff; }
  }
}
// Its escort: Sabres holding station on it, ahead of the wing and below,
// guns on you. If the picket goes down they break and come for you.
const CB_ESC_SLOTS = [[66, 46], [-60, 60], [8, 92]];   // [ahead, below] the picket, along its line of flight
function cbEscortSpawn(pk, i) {
  const [a, b] = CB_ESC_SLOTS[i % CB_ESC_SLOTS.length], dir = pk.left ? 1 : -1;
  return spawnAir('sabre', () => [pk.x + dir * a, pk.y + b], {
    ai: cbEscortAI, pk, slotA: a, slotB: b, ph: Math.random() * TAU, rot: pk.rot, fireT: rand(1.2, 2.0), volley: 0, shadowOff: [16, 24],
  });
}
function cbEscortAI(e, dt) {
  const G = Game, p = G.player, pk = e.pk, dir = pk.left ? 1 : -1;
  if (pk.dead) {
    // the picket flew on out of sight: so do they
    if (pk.t > pk.dur + 0.5 || e.x < -60 || e.x > W + 60) { e.dead = true; return; }
    cbEscortBreak(e);
    return;
  }
  e.ph += dt;
  const tx = pk.x + dir * e.slotA + Math.sin(e.ph * 1.3) * 7, ty = pk.y + e.slotB + Math.cos(e.ph * 1.1) * 5;
  const k = 1 - Math.exp(-7 * dt);
  e.x = lerp(e.x, tx, k); e.y = lerp(e.y, ty, k);
  e.rot = turnToward(e.rot, pk.rot, 4 * dt);
  if (e.x > -20 && e.x < W + 20) e.entered = true;
  if (!p.alive || G.state !== 'play' || e.x < 20 || e.x > W - 20) return;
  // twin bursts of three, aimed
  e.fireT -= dt * (G.lit > 0 ? LIT_FIRE : 1);
  if (e.fireT > 0) return;
  if (e.volley < 3) {
    e.volley++; e.fireT = e.volley < 3 ? 0.11 : rand(1.9, 2.5) / G.diff;
    const aim = aimFrom(e.x, e.y);
    for (const s of [-1, 1]) eShot(e.x + s * 5, e.y + 8, aim + rand(-0.03, 0.03), 300, SPR.bRed, 6, 5);
    Sfx.eshot();
    if (e.volley === 3) e.volley = 0;
  }
}
// a Sabre's pass from where it is: down at you, a burst, and out the far side
function cbEscortBreak(e) {
  const p = Game.player, side = e.x < W / 2 ? -1 : 1;
  const P1 = [clamp(p.x + rand(-70, 70), 70, W - 70), clamp(p.y - rand(110, 170), 260, 520)];
  const bz = bezPath([e.x, e.y], P1, [P1[0] - side * 560, rand(80, 220)], 2.5), t0 = e.t;
  e.path = t => bz(t - t0);
  e.ai = null; e.volley = 0; e.fireT = rand(0.3, 0.6); e.missile = chance(0.3);
}

function cbPicketDraw(ctx, e) {
  ctx.globalCompositeOperation = 'lighter';
  for (const k of [-1, 1]) {
    const c = Math.cos(e.rot), s = Math.sin(e.rot), ex = e.x + c * 24 * k - dirX(e.rot) * 18, ey = e.y + s * 24 * k - dirY(e.rot) * 18, f = rand(0.8, 1.2);
    ctx.drawImage(SPR.glowO.img, ex - 6 * f, ey - 6 * f, 12 * f, 12 * f);
  }
  if (e.muz > 0) ctx.drawImage(SPR.glowY.img, e.x - 7, e.y - 11, 14, 14);
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, SPR.cbPicket, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, SPR.cbPicket, e.x, e.y, e.rot, 1, 0.75, 1, 'white');
  // the radome turning on its pylon, a little aft of the wing
  const dx = e.x - dirX(e.rot) * 6, dy = e.y - dirY(e.rot) * 6;
  drawSpr(ctx, SPR.cbDome, dx, dy, e.dome);
  if (e.flash > 0) drawSpr(ctx, SPR.cbDome, dx, dy, e.dome, 1, 0.75, 1, 'white');
  if (e.hp < e.def.hp * 0.5 && chance(0.3)) smokePuff(e.x + rand(-20, 20), e.y + rand(-8, 8), rand(5, 8), { layer: 'high', alpha: 0.5 });
}

// ---------------------------------------------------------------------------
// The Bastion gunship: a heavy flying your way, slower than you. You come up
// behind it, so its tail gunner sees you first; past it, the nose gun.
// ---------------------------------------------------------------------------
AIR_TYPES.cbgun = {
  spr: 'cbGun', hp: CB.GUN_HP, r: 30, score: 2600, credits: 380, size: 70, big: true, noGlow: true,
  hull: AIR_TYPES.thunder.hull,
};
const CB_BOX = { 2: [[-110, 0], [110, -60]], 3: [[0, -110], [-125, 0], [125, 0]], 4: [[-90, -120], [90, -120], [-185, 30], [185, 30]] };
WAVE_TYPES.gunbox = (w, at) => {
  const offs = CB_BOX[w.n || 3], cx = w.x || W / 2, ph = rand(0, TAU);
  offs.forEach(([ox, oy]) => at(0, () => spawnAir('cbgun', () => [cx + ox, -120 + oy], {
    tag: 'gunships', ai: cbGunAI, draw: cbGunDraw, bx: cx + ox, ph, rot: 0, shadowOff: [34, 56],
    noseT: rand(1.2, 2.0), tailT: rand(0.6, 1.4), flakT: rand(2.5, 4.5), nb: 0, nbT: 0, tb: 0, tbT: 0, muzN: 0, muzT: 0, muzF: 0,
  })));
};
function cbGunAI(e, dt) {
  const G = Game, p = G.player;
  e.y += CB.GUN_DRIFT * dt;   // you're overtaking it
  e.x = e.bx + 24 * Math.sin(e.t * 0.35 + e.ph);
  e.rot = 0;
  e.muzN -= dt; e.muzT -= dt; e.muzF -= dt;
  if (e.y > -40) e.entered = true;
  if (e.entered && e.y > H + 130) { e.dead = true; return; }
  if (!p.alive || G.state !== 'play' || e.y < -20) return;
  // the tail gun covers the cone behind it (below), the nose gun the cone ahead
  const tX = e.x, tY = e.y + 54, nX = e.x, nY = e.y - 50;
  const toT = aimFrom(tX, tY), toN = aimFrom(nX, nY);
  if (e.tb > 0) {
    e.tbT -= dt;
    if (e.tbT <= 0) { e.tb--; e.tbT = 0.1; e.muzT = 0.05; eShot(tX, tY, toT + rand(-0.05, 0.05), 260, SPR.bOrange, 5); Sfx.eshot(); }
  } else {
    e.tailT -= dt;
    if (e.tailT <= 0 && Math.abs(angleDiff(toT, Math.PI)) < 0.9) {
      e.tb = 4; e.tbT = 0; e.tailT = rand(2.2, 2.7) / G.diff;
      if (!G.flags.cbTail) { G.flags.cbTail = true; G.say('tinker', "Tail gunners on us! Get alongside them, Lead, or get past and take them head-on!", 'tip'); }
    }
  }
  if (e.nb > 0) {
    e.nbT -= dt;
    if (e.nbT <= 0) { e.nb--; e.nbT = 0.13; e.muzN = 0.06; eShot(nX, nY, toN + rand(-0.04, 0.04), 230, SPR.bOrange, 5); Sfx.eshot(); }
  } else {
    e.noseT -= dt;
    if (e.noseT <= 0 && Math.abs(angleDiff(toN, 0)) < 0.9) { e.nb = 3; e.nbT = 0; e.noseT = rand(2.4, 3.0) / G.diff; }
  }
  // the dorsal turret: flak at you wherever you are
  e.flakT -= dt;
  if (e.flakT <= 0 && e.y > 30 && e.y < H - 60) {
    e.flakT = rand(5.0, 6.0) / G.diff; e.muzF = 0.1;
    flakShell(e.x, e.y - 4, p.x + rand(-30, 30), p.y + rand(-24, 16), 250, 10);
    Sfx.cannon();
  }
}
function cbGunDraw(ctx, e) {
  ctx.globalCompositeOperation = 'lighter';
  for (const ex of TH_ENG) for (const s of [-1, 1]) {
    const fl = rand(0.8, 1.2);
    ctx.drawImage(SPR.glowO.img, e.x + s * ex - 5 * fl, e.y + 14 - 6 * fl, 10 * fl, 14 * fl);
  }
  if (e.muzT > 0) ctx.drawImage(SPR.glowY.img, e.x - 8, e.y + 48, 16, 16);
  if (e.muzN > 0) ctx.drawImage(SPR.glowY.img, e.x - 8, e.y - 66, 16, 16);
  if (e.muzF > 0) ctx.drawImage(SPR.glowY.img, e.x - 9, e.y - 14, 18, 18);
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, SPR.cbGun, e.x, e.y, 0);
  if (e.flash > 0) drawSpr(ctx, SPR.cbGun, e.x, e.y, 0, 1, 0.5, 1, 'white');
  if (e.hp < e.def.hp * 0.5 && chance(0.25)) smokePuff(e.x + pick([-48, -24, 24, 48]), e.y + 10, rand(5, 9), { layer: 'high', vy: 60, alpha: 0.5 });
}

// ---------------------------------------------------------------------------
// The Zenith: a flying wing, nose up, flying away from you toward the Nord.
// Four buried engines (each one lost slows it and tears at the hull), two
// tail guns, two dorsal flak turrets, a missile pod at each wingtip, and an
// Aurora lance in the tail that finds you, holds, and fires straight down the
// line. Below half, its bomb bay opens: it's arming, and it fights harder.
// While Kestrel Four's scene plays it pulls ahead, up off the top of the
// screen and out of reach, and you catch it up again afterwards.
// ---------------------------------------------------------------------------
const ZEN = {
  HULL: 2660, ENG: 224, TUR: 210, FLAK: 210, POD: 182, LANCE: 336, ENG_HULL: 98,   // (all 70% of the first cut: the fight's long enough with the Falcons in it)
  Y: 228, SWAY: 70, HW: 10, DMG: 12,
  // the lance: tracking you (slower and slower), held, then burning straight
  AIM: 1.5, LOCK: 0.45, BURN: 0.6, TRACK: 1.3, ARC: 1.0,
  // pulling ahead off the screen, and caught up again
  GONE: -320, AWAY: 3.6, BACK: 4.5,
};
// half the outline (x ≥ 0), nose at the top, the sawtooth trailing edge below
const ZEN_HALF = [[0, -64], [40, -44], [100, -14], [160, 10], [206, 22], [210, 28], [196, 32], [170, 24], [140, 36], [116, 42], [86, 28], [60, 24], [34, 40], [0, 52]];
const ZEN_POLY = ZEN_HALF.concat(ZEN_HALF.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
const zenLead = x => { const P = [[0, -64], [40, -44], [100, -14], [160, 10], [206, 22]], a = Math.abs(x); for (let i = 1; i < P.length; i++) if (a <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (a - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return 22; };
const zenTrail = x => { const P = [[0, 52], [34, 40], [60, 24], [86, 28], [116, 42], [140, 36], [170, 24], [196, 32], [210, 28]], a = Math.abs(x); for (let i = 1; i < P.length; i++) if (a <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (a - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return 28; };
function zenInside(x, y) {
  let inside = false;
  for (let i = 0, j = ZEN_POLY.length - 1; i < ZEN_POLY.length; j = i++) {
    const [xi, yi] = ZEN_POLY[i], [xj, yj] = ZEN_POLY[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function spawnZenith(G) {
  const part = (kind, hp, ox, oy, extra) => Object.assign({ kind, hp, max: hp, ox, oy, alive: true, flash: 0, muzzle: 0 }, extra);
  G.boss = {
    impl: ZENITH, x: W / 2, y: -170, t: 0, st: 0, state: 'enter', hp: ZEN.HULL, maxHp: ZEN.HULL, flash: 0,
    engines: [-92, -46, 46, 92].map(x => part('eng', ZEN.ENG, x, Math.abs(x) > 60 ? 8 : 14)),
    guns: [-1, 1].map((s, i) => part('gun', ZEN.TUR, s * 19, 45, { rot: Math.PI, fireT: 2.0 + i * 1.3, burst: 0, burstT: 0 })),
    flak: [-1, 1].map((s, i) => part('flak', ZEN.FLAK, s * 70, -4, { rot: Math.PI, fireT: 3.5 + i * 2.4 })),
    pods: [-1, 1].map(s => part('pod', ZEN.POD, s * 188, 20)),
    lance: part('lance', ZEN.LANCE, 0, 56, { beam: null, fireT: 6 }),
    run: CB.RUN, sway: 0, swayA: ZEN.SWAY, sag: 0, ph2: false, bay: 0, podT: 4, podK: 0, noBump: true, bump: [196, 36], fall: 0, sc: 1, rot: 0,
  };
  Sfx.flyby();
}
const zenParts = b => [...b.engines, ...b.guns, ...b.flak, ...b.pods, b.lance];
const zenTotal = b => b.maxHp + zenParts(b).reduce((s, q) => s + q.max, 0);
const zenFrac = b => (Math.max(0, b.hp) + zenParts(b).reduce((s, q) => s + (q.alive ? Math.max(0, q.hp) : 0), 0)) / zenTotal(b);
const zenLanceEye = b => [b.x, b.y + 62];

const ZENITH = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.st += dt; b.flash -= dt;
    for (const q of zenParts(b)) { q.flash -= dt; q.muzzle -= dt; }
    const lost = b.engines.filter(q => !q.alive).length;
    if (b.state === 'enter') {
      // you catch it up: down out of the haze ahead into its station
      const u = clamp(b.st / 5, 0, 1);
      b.y = lerp(-170, ZEN.Y, easeOutCubic(u));
      if (u >= 1) { b.state = 'fight'; b.st = 0; b.noBump = false; }
    } else if (b.state === 'fight' || b.state === 'away' || b.state === 'back') {
      b.sway += dt * 0.22;
      b.swayA = approach(b.swayA, ZEN.SWAY - lost * 8, 0.7, dt);
      b.sag = approach(b.sag, lost * 6 + (b.ph2 ? 10 : 0), 0.7, dt);
      b.x = W / 2 + b.swayA * Math.sin(b.sway);
      const station = ZEN.Y + b.sag + 8 * Math.sin(b.t * 0.5);
      b.bay = approach(b.bay, b.ph2 ? 1 : 0, 0.8, dt);
      if (b.state === 'away') {
        // opening the throttles while Four's scene plays: up off the top of
        // the screen and out of reach (the run to the Nord waits for you)
        const u = clamp(b.st / ZEN.AWAY, 0, 1);
        b.y = lerp(b.y0, ZEN.GONE, u * u);
        b.burn = approach(b.burn || 0, 1, 2.5, dt);
        if (b.st > 60) zenReturn(b);   // (never left out there)
      } else if (b.state === 'back') {
        // and you catch it up: down out of the haze ahead into its station
        const u = clamp(b.st / ZEN.BACK, 0, 1);
        b.y = lerp(ZEN.GONE, station, easeOutCubic(u));
        b.burn = approach(b.burn || 0, 0, 1.2, dt);
        if (u >= 1) { b.state = 'fight'; b.st = 0; b.noBump = false; zenRearm(b); }
      } else {
        b.y = station;
        if (G.state === 'play' && G.bossOn) {
          b.run -= dt * (1 - lost * 0.1);
          if (b.run <= 0) { zenThrough(G, b); return; }
          if (p.alive && !G.cbEase) zenAttacks(b, dt);
        }
        zenLance(b, dt);
      }
    } else if (b.state === 'dying') {
      // rolling over and falling away through the deck
      b.fall += dt;
      b.y += (26 + b.fall * 34) * dt; b.x += 16 * dt * b.rollDir;
      b.sc = Math.max(0.3, 1 - b.fall * 0.13);
      b.rot = b.rollDir * b.fall * 0.1;
      if (chance(dt * 20)) explosion(b.x + rand(-150, 150) * b.sc, b.y + rand(-40, 40) * b.sc, rand(18, 40) * b.sc);
      if (b.fall > 5.4) {
        for (let i = 0; i < 16; i++) {
          const a = rand(0, TAU);
          FX.add({ kind: 'smoke', spr: SPR.steam, x: b.x + Math.cos(a) * 40, y: b.y + Math.sin(a) * 20, vx: Math.cos(a) * rand(40, 120), vy: Math.sin(a) * rand(30, 70), drag: 1.5, size: rand(14, 22), grow: 40, life: rand(0.8, 1.3), alpha: 0.6, layer: 'high' });
        }
        G.boss = null;
        return;
      }
    }
    // burning engines trail smoke
    if (b.state !== 'enter') for (const q of b.engines) {
      if (q.alive) continue;
      const [x, y] = zenPartXY(b, q);
      if (chance(dt * 16)) smokePuff(x + rand(-4, 4), y + 20, rand(6, 12), { layer: 'high', vy: 70, alpha: 0.55 });
      if (chance(dt * 8)) FX.add({ kind: 'glow', spr: SPR.glowO, x, y: y + 10, size: rand(8, 14), life: 0.15, alpha: 0.9, layer: 'high' });
    }
  },

  hit(b, x, y, dmg) {
    if (b.state === 'dying') return false;
    const dx = x - b.x, dy = y - b.y;
    if (Math.abs(dx) > 215 || dy < -70 || dy > 66) return false;
    // anything flying over it takes the round first (they're above it)
    for (const e of Game.air) if (!e.dead && airHit(e, x, y, 2)) return false;
    for (const q of zenParts(b)) {
      if (!q.alive) continue;
      const r = q.kind === 'eng' ? 15 : q.kind === 'lance' ? 13 : 11;
      if ((dx - q.ox) ** 2 + (dy - q.oy) ** 2 < r * r) {
        // (pulling away: the hit shows, and that's all)
        if (b.state === 'away') q.flash = 0.05; else zenPartHit(b, q, dmg);
        return true;
      }
    }
    if (dy > 52 && dy < 66 && Math.abs(dx) < 10) return false;
    if (!zenInside(dx, dy)) return false;
    this.damage(b, Math.abs(dx) < 44 ? dmg : dmg * 0.55);
    return true;
  },

  // a bomb bursting near it (bombs air-burst up here)
  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight' && b.state !== 'back') return;
    for (const q of zenParts(b)) if (q.alive && Math.hypot(x - b.x - q.ox, y - b.y - q.oy) < r + 12) zenPartHit(b, q, dmg);
    if (Math.abs(x - b.x) < 210 + r && y - b.y > -64 - r && y - b.y < 52 + r) this.damage(b, dmg * 0.5);
  },

  damage(b, dmg) {
    const G = Game;
    if (b.state === 'away') { b.flash = 0.04; return; }
    if (b.state !== 'fight' && b.state !== 'enter' && b.state !== 'back') return;
    b.hp -= dmg; b.flash = 0.04;
    // (not past this until Kestrel Four has gone)
    if (!G.cbPipDone) b.hp = Math.max(b.hp, b.maxHp * CB.ZEN_HOLD);
    if (!b.ph2 && b.hp < b.maxHp * 0.5) {
      b.ph2 = true;
      G.say('sand', "Its bomb bay's open! It's arming the bomb. It won't turn back now.", 'tip');
      G.later(2.6, () => G.say('enemy', 'Zenith: arming sequence running. All escorts, close on me!', 'talk'));
    }
    if (b.hp <= 0) zenDown(G, b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.cbZenith, b.x + 60 * b.sc, b.y + 96 * b.sc, b.rot, 0.86 * b.sc, 0.24, 1, 'shadow');
  },

  draw(ctx, b) {
    const sc = b.sc;
    if (b.state !== 'dying') {
      ctx.globalCompositeOperation = 'lighter';
      const burn = b.burn || 0;
      for (const q of b.engines) {
        if (!q.alive) continue;
        const x = b.x + q.ox, y = b.y + zenTrail(q.ox) + 2, fl = rand(0.8, 1.2) * (1 + burn * 0.7);
        ctx.drawImage(SPR.glowO.img, x - 9 * fl, y - 4, 18 * fl, 18 * fl);
        ctx.drawImage(SPR.glowW.img, x - 4, y - 2, 8, 6);
        // (throttles open: a long flame out of each)
        if (burn > 0.05) { ctx.globalAlpha = burn; ctx.drawImage(SPR.glowO.img, x - 5 * fl, y + 2, 10 * fl, 34 * fl); ctx.globalAlpha = 1; }
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    drawSpr(ctx, SPR.cbZenith, b.x, b.y, b.rot, sc);
    if (b.flash > 0) drawSpr(ctx, SPR.cbZenith, b.x, b.y, b.rot, sc, 0.16, 1, 'white');
    if (b.state === 'dying') {
      ctx.globalCompositeOperation = 'lighter';
      for (const q of b.engines) { const fl = rand(0.7, 1.3) * sc; ctx.drawImage(SPR.glowO.img, b.x + q.ox * sc - 10 * fl, b.y + q.oy * sc - 10 * fl, 20 * fl, 20 * fl); }
      ctx.globalCompositeOperation = 'source-over';
      return;
    }
    // the bomb bay, opening: the bomb's casing and its blue arming light
    if (b.bay > 0.02) {
      const w = 15 * b.bay;
      ctx.fillStyle = '#0e0f0d'; ctx.fillRect(b.x - w, b.y - 24, w * 2, 36);
      ctx.fillStyle = '#5c5d55'; ctx.fillRect(b.x - Math.min(w, 9), b.y - 20, Math.min(w, 9) * 2, 28);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(b.t * 9);
      ctx.drawImage(SPR.glowC.img, b.x - 9, b.y - 13, 18, 18);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    for (const q of b.engines) {
      const [x, y] = zenPartXY(b, q);
      if (!q.alive) { drawPartWreck(ctx, x, y, 12, 0, 1 + (q.i || 0)); continue; }
      if (q.flash > 0) { ctx.globalAlpha = 0.6; ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.ellipse(x, y, 11, 8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    }
    for (const q of [...b.guns, ...b.flak]) {
      const [x, y] = zenPartXY(b, q), sc2 = q.kind === 'gun' ? 0.5 : 0.6;
      if (!q.alive) { drawPartWreck(ctx, x, y, 8, q.rot, q.wseed ??= Math.random() * 9); continue; }
      drawSpr(ctx, SPR.bossTurret, x, y, q.rot, sc2);
      if (q.flash > 0) drawSpr(ctx, SPR.bossTurret, x, y, q.rot, sc2, 0.7, 1, 'white');
      if (q.muzzle > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, x + dirX(q.rot) * 12 - 7, y + dirY(q.rot) * 12 - 7, 14, 14);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    for (const q of b.pods) {
      const [x, y] = zenPartXY(b, q);
      if (!q.alive) { drawPartWreck(ctx, x, y, 10, 0, q.wseed ??= Math.random() * 9); continue; }
      drawSpr(ctx, SPR.cbPod, x, y);
      if (q.flash > 0) drawSpr(ctx, SPR.cbPod, x, y, 0, 1, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowO.img, x - 9, y + 4, 18, 18); ctx.globalCompositeOperation = 'source-over'; }
    }
    const L = b.lance, [lx, ly] = zenPartXY(b, L);
    if (!L.alive) drawPartWreck(ctx, lx, ly, 10, 0, 5);
    else {
      drawSpr(ctx, SPR.cbLance, lx, ly);
      if (L.flash > 0) drawSpr(ctx, SPR.cbLance, lx, ly, 0, 1, 0.7, 1, 'white');
      const k = L.beam ? (L.beam.st === 'aim' ? 0.4 + 0.6 * clamp(L.beam.t / ZEN.AIM, 0, 1) : 1) : 0.25 + 0.1 * Math.sin(b.t * 3);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k;
      ctx.drawImage(SPR.glowC.img, lx - 12, ly - 6, 24, 24);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'back') return;
    pushParts(L, b, zenParts(b));
    L.push({ ref: b, x: b.x, y: b.y + 10, seek: true });
  },
};
const zenPartXY = (b, q) => [b.x + q.ox, b.y + q.oy];

function zenPartHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const [x, y] = zenPartXY(b, q);
  explosion(x, y, q.kind === 'eng' ? 36 : 28);
  G.reward(x, y, q.kind === 'eng' ? 1400 : 1100, q.kind === 'eng' ? 180 : 150);
  if (q.kind === 'eng') {
    ZENITH.damage(b, ZEN.ENG_HULL);
    const lost = b.engines.filter(e => !e.alive).length;
    if (lost === 1) G.say('tinker', "One engine's burning! It's slowing, Lead!", 'tip');
    else if (lost === 2) G.say('sand', "Two engines gone. Every one you take off it buys Nordheim more time.", 'tip');
    else if (lost === 4) G.say('tinker', "That's all four! It's gliding, Lead. Finish it!", 'tip');
  } else if (q.kind === 'lance') {
    q.beam = null;
    G.say('sand', "Its tail lance is gone! Nothing can reach you behind it now but the guns.", 'tip');
  } else if (q.kind === 'pod' && !G.flags.cbPod) { G.flags.cbPod = true; G.say('tinker', "One of its missile pods is gone!", 'tip'); }
}

function zenAttacks(b, dt) {
  const G = Game, p = G.player, sp = b.ph2 ? 1.2 : 1;
  // tail guns: aimed threes at anything behind (below) it
  for (const q of b.guns) {
    if (!q.alive) continue;
    const [x, y] = zenPartXY(b, q);
    q.rot = turnToward(q.rot, aimFrom(x, y), 2.6 * dt);
    if (q.burst > 0) {
      q.burstT -= dt;
      if (q.burstT <= 0) { q.burst--; q.burstT = 0.1; q.muzzle = 0.05; eShot(x + dirX(q.rot) * 12, y + dirY(q.rot) * 12, q.rot + rand(-0.04, 0.04), 270, SPR.bOrange, 6); Sfx.eshot(); }
    } else {
      q.fireT -= dt * sp;
      if (q.fireT <= 0 && p.y > y) { q.burst = 3; q.burstT = 0; q.fireT = rand(3.3, 3.9) / G.diff; }
    }
  }
  // dorsal turrets: aimed flak
  for (const q of b.flak) {
    if (!q.alive) continue;
    const [x, y] = zenPartXY(b, q);
    q.rot = turnToward(q.rot, aimFrom(x, y), 2 * dt);
    q.fireT -= dt * sp;
    if (q.fireT <= 0) {
      q.fireT = rand(8.2, 9.4) / G.diff; q.muzzle = 0.12;
      flakShell(x + dirX(q.rot) * 12, y + dirY(q.rot) * 12, p.x + rand(-30, 30), p.y + rand(-24, 16), 260, 10);
      Sfx.cannon();
    }
  }
  // wingtip pods: a pair of seekers, one wing then the other
  b.podT -= dt * sp;
  if (b.podT <= 0) {
    b.podT = rand(6.2, 7.0) / G.diff / ngpMslR('pods');
    const live = b.pods.filter(q => q.alive);
    if (live.length) {
      const q = live[b.podK++ % live.length], [x, y] = zenPartXY(b, q);
      for (const k of ngpSpread([-1, 1], 'pods')) launchMissile(x + k * 5, y + 10, Math.PI + k * 0.4);
      q.muzzle = 0.15;
    }
  }
  // the tail lance: one shot at a time, straight at you
  const L = b.lance;
  if (L.alive && !L.beam) {
    L.fireT -= dt * sp;
    if (L.fireT <= 0) {
      L.fireT = (b.ph2 ? 10 : 12) / G.diff;
      L.beam = { st: 'aim', t: 0, a: zenLanceWant(b) };
      Sfx.warn();
      if (!G.flags.cbLance) { G.flags.cbLance = true; G.say('tinker', "Its tail's lighting up... that's a lance! Don't sit on that red line, Lead!", 'tip'); }
    }
  }
}
// where the lance would point to be on you (it can't swing round past its arc)
function zenLanceWant(b) {
  const [ex, ey] = zenLanceEye(b);
  return Math.PI + clamp(angleDiff(Math.PI, aimFrom(ex, ey)), -ZEN.ARC, ZEN.ARC);
}
// it finds you, turning slower and slower as it settles, holds, and burns
// straight down the line it settled on
function zenLance(b, dt) {
  const L = b.lance, B = L.beam;
  if (!B) return;
  if (!L.alive || b.state !== 'fight') { L.beam = null; return; }
  B.t += dt;
  const [ex, ey] = zenLanceEye(b);
  if (B.st === 'aim') {
    B.a = turnToward(B.a, zenLanceWant(b), ZEN.TRACK * (1 - clamp(B.t / ZEN.AIM, 0, 1)) * dt);
    if (B.t > ZEN.AIM) { B.st = 'lock'; B.t = 0; }
  } else if (B.st === 'lock') {
    if (B.t > ZEN.LOCK) { B.st = 'fire'; B.t = 0; L.once = null; Sfx.beamOn(); }
  } else {
    burnLine(L, ex, ey, B.a, ZEN.HW, dt, { dmg: ZEN.DMG, tick: 0.2, wingDmg: 18 });
    if (B.t > ZEN.BURN) L.beam = null;
  }
}
function zenHazards(G) {
  const b = G.boss;
  if (!b || b.impl !== ZENITH || !b.lance.beam) return;
  const B = b.lance.beam, [ex, ey] = zenLanceEye(b);
  G.hazards.push({ lane: true, x: ex, y: ey, ang: B.a, hw: ZEN.HW + 14 });
}
function zenDrawLance(ctx, G) {
  const b = G.boss;
  if (!b || b.impl !== ZENITH || !b.lance.beam) return;
  const B = b.lance.beam, [ex, ey] = zenLanceEye(b);
  if (B.st !== 'fire') {
    // the aim line: searching while it tracks you, solid once it holds
    drawAimLine(ctx, ex, ey, B.a, 1100, B.st === 'lock', B.st === 'aim' ? clamp(B.t / 0.3, 0.3, 1) : 1);
  } else {
    drawBeam(ctx, ex, ey, B.a, BEAM_FAR, ZEN.HW, 1, false);
    // the emitter glaring and crackling as it burns
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowC.img, ex - 20, ey - 20, 40, 40);
    ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.8;
    ctx.beginPath();
    let x = ex, y = ey;
    ctx.moveTo(x, y);
    for (let i = 1; i <= 6; i++) { const d = i * 46, j = rand(-1, 1) * 12; x = ex + dirX(B.a) * d + dirY(B.a) * j; y = ey + dirY(B.a) * d - dirX(B.a) * j; ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// Four's scene: it opens the throttles and pulls ahead, off the top of the
// screen, where nothing can reach it; then you catch it up again
function zenPullAway(b) {
  if (b.state !== 'fight') return;
  b.state = 'away'; b.st = 0; b.y0 = b.y; b.noBump = true;
  b.lance.beam = null;
  for (const q of b.guns) q.burst = 0;
}
function zenReturn(b) {
  if (b.state !== 'away') return;
  b.state = 'back'; b.st = 0;
}
// (back in its station: a moment before it opens up again)
function zenRearm(b) {
  for (const q of b.guns) { q.fireT = Math.max(q.fireT, rand(1.6, 2.6)); q.burst = 0; }
  for (const q of b.flak) q.fireT = Math.max(q.fireT, rand(3.5, 5));
  b.podT = Math.max(b.podT, 3.5);
  b.lance.fireT = Math.max(b.lance.fireT, 6);
}

// It reached the release point over the Nord
function zenThrough(G, b) {
  if (G.state !== 'play') return;
  b.lance.beam = null;
  G.outcome = 'lost'; G.state = 'dead'; G.endT = 6;
  G.failReason = 'The Zenith reached the Nord';
  G.radio.queue.length = 0; G.radio.cur = null;
  G.player.invuln = 99;
  G.say('varga', "It's over the Nord... it's at the release point. All Kestrels, break off. Break off now.", 'brief');
  G.later(0.9, () => G.showBanner('MISSION FAILED', 'The Zenith reached the Nord', 3.6, PC.redHi));
  Sfx.music(null);
}

function zenDown(G, b) {
  if (b.state === 'dying') return;
  b.state = 'dying'; b.fall = 0; b.hp = 0; b.noBump = true; b.rollDir = b.x < W / 2 ? -1 : 1;
  b.lance.beam = null;
  G.eBullets.length = 0; G.ptOrbs.length = 0;
  G.reward(b.x, b.y, 15000, 2200);
  G.objectiveHit('boss');
  G.stats.airKills++;
  for (let k = 0; k < 10; k++) G.later(k * 0.12, () => explosion(b.x + rand(-160, 160), b.y + rand(-40, 40), rand(26, 50)));
  G.whiteout = 0.5; G.shake(20);
  G.say('enemy', "Zenith is going down... the bomb is not armed, repeat, the bomb is safe...", 'brief');
  G.later(1.6, () => G.say('sand', "It's falling safe, Kestrel. Without its arming run that bomb is only metal. It won't go off.", 'brief'));
  G.later(3.0, () => cbAcesHome(G));
  const done = () => {
    if (G.state !== 'play') return;
    if (G.briefActive() || G.boss) G.later(0.3, done); else G.onBossKilled();
  };
  G.later(6.5, done);
}

// ---------------------------------------------------------------------------
// The escort: Gyrfalcon in the Mk1, and Saker, Laggar and Barbary on
// Overture's Falcon AI. Juno and Pip duel two of them. A Falcon worn down
// to a quarter breaks off for home.
// ---------------------------------------------------------------------------
// the Zenith fills the top of the sky, so the Falcons' runs pass closer to you
// than over Falkenhorst: a glancing pass costs less than a full ram
AIR_TYPES.cbfalcon = Object.assign({}, AIR_TYPES.falcon, { onKill: null, onDamage: cbFalconDamage, bumpDmg: 10 });

function cbFalconsArrive(G) {
  const defs = [['Saker', 0, CB.SAKER_HP, 'falconLead', 160, 140], ['Laggar', 2, CB.FAL_HP, 'falcon', 440, 190], ['Barbary', 3, CB.FAL_HP, 'falcon', 300, 250]];
  const F = G.fw = { list: [], k: 0, man: null, manT: 7, rage: 1.1, warns: [], lanes: null, total: CB.SAKER_HP + CB.FAL_HP * 2, said: {}, cap: 2 };
  defs.forEach(([name, i, hp, spr, hx, hy], j) => {
    const x0 = clamp(hx + (j - 1) * 40, 60, W - 60);
    const e = spawnAir('cbfalcon', bezPath([x0, -100], [x0, 280], [hx, hy], 2.2), {
      ai: falconAI, draw: falconDraw, i, lead: i === 0, name, hp, mhp: hp, spr, duel: null, smokeT: 0,
      fs: 'enter', st: 0, pt: -j * 0.35, dur: 2.2, shots: [], si: 0, vx: 0, vy: 300, rot: Math.PI, bank: 0, invuln: true,
      trailT: 0, flareCD: 0, burst: 0, burstT: 0, shotT: rand(1.4, 2.4), shotK: i, jinkCD: 1, wpT: 0, tx: hx, ty: hy, streamT: 0, shadowOff: [16, 28],
    });
    F.list.push(e);
  });
  Sfx.flyby(); G.shake(5);
}

function cbFalconDamage(e, dmg) {
  const floor = e.mhp * CB.FAL_FLOOR;
  if (e.out || e.hp - dmg > floor) return;
  e.hp = floor + dmg;
  cbFalconOut(Game, e);
}
function cbFalconOut(G, e, quiet) {
  e.out = true; e.invuln = true; e.stream = false; e.burst = 0;
  const F = G.fw;
  if (F) {
    F.list = F.list.filter(q => q !== e);
    if (F.man) { F.man.plan = F.man.plan.filter(q => q.e !== e); F.man.who = F.man.who.filter(q => q !== e); }
    F.rage += 0.12;
  }
  if (e.duel) { const f = e.duel; if (f.state === 'duel') f.state = 'join'; e.duel = null; }
  if (!quiet) {
    G.reward(e.x, e.y, e.lead ? 4000 : 3000, e.lead ? 600 : 450);
    const gyr = G.ace && G.ace.duel && !G.ace.duel.dead && !G.ace.down;
    if (e.lead) {
      G.say('saker', "I'm hit... I can't stay with it. Breaking off.", 'talk');
      if (gyr) G.later(1.6, () => G.say('ace', "Go home, Saker. That's an order.", 'talk'));
    } else if (e.name === 'Laggar') G.say('enemy', "Laggar: I'm hit, I'm hit! Pulling out!", 'talk');
    else G.say('enemy', "Barbary here... engine's burning. I'm out of it.", 'talk');
    if (G.cbPipDone && !G.flags.cbJunoOut) { G.flags.cbJunoOut = true; G.later(2.4, () => G.say('juno', "That's one. Who's next?", 'talk')); }
  }
  // (off the screen between passes: it just doesn't come back)
  if (e.fs === 'ready' || e.fs === 'out' || (e.fs === 'pass' && e.pt < 0) || e.fs === 'enter') { e.dead = true; return; }
  e.fs = 'leave'; e.ai = cbFalconLeaveAI;
}
function cbFalconLeaveAI(e, dt) {
  e.vy = Math.max(-560, e.vy - 420 * dt); e.vx *= Math.exp(-2 * dt);
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.rot = turnToward(e.rot, 0, 3 * dt);
  e.bank = lerp(e.bank, Math.sin(e.t * 7) * 0.4, 1 - Math.exp(-6 * dt));
  aceTrail(e, dt);
  if (e.hp <= e.mhp * CB.FAL_FLOOR + 1 && chance(dt * 20)) smokePuff(e.x - dirX(e.rot) * 22 + rand(-3, 3), e.y - dirY(e.rot) * 22, rand(5, 8), { alpha: 0.6, layer: 'high' });
  if (e.y < -140) e.dead = true;
}

function cbGyrSpawn(G) {
  spawnMk1(G);
  const e = G.ace.duel;
  if (e) e.ai = cbGyrAI;
}
function cbGyrAI(e, dt) {
  const G = Game;
  e.dustT = 9;   // (no ground to kick up under him up here)
  if (e.state === 'hunt') { cbGyrHunt(e, dt); return; }
  // while it all eases off he holds his fire
  if (G.cbEase && e.state === 'fight') { e.atkT = Math.max(e.atkT, 0.6); e.burst = 0; }
  mk1AI(e, dt);
  // he fights you from under the bomber, not on top of it
  if (e.state === 'fight') e.y = Math.max(e.y, 300);
}
function cbGyrHit(e) {
  const G = Game, A = G.ace;
  if (e.state !== 'fight' || A.down) return;
  if (!G.cbPipDone) { A.hp = Math.max(A.hp, A.max * CB.GYR_HOLD); return; }
  if (A.hp <= 0) { A.hp = 0; cbGyrDriven(G, e); return; }
  if (!A.half && A.hp <= A.max * 0.5) {
    A.half = true;
    G.say('ace', "You fly angrier today, Kestrel. I don't blame you.", 'talk');
  }
}
function cbGyrDriven(G, e) {
  const A = G.ace;
  A.down = true;
  G.reward(e.x, e.y, 6000, 800);
  const sak = G.fw && G.fw.list.some(q => q.lead);
  G.say('ace', sak ? "Enough. The Mk1 is holed through and through. Saker, the Zenith is yours." : "Enough. The Mk1 is holed through and through. Falcons, the Zenith is yours.", 'talk');
  G.later(2.2, () => G.say('sand', "He's breaking off! The Mk1's leaking coolant all over the sky.", 'talk'));
  cbGyrLeave(e);
}
function cbGyrLeave(e) {
  const G = Game;
  if (e.state === 'retreat') return;
  e.state = 'retreat'; e.st = 0; e.invuln = true; e.beam = null; e.burst = 0; e.vy = Math.min(e.vy, -40);
  G.ptOrbs.length = 0;
}
// the bomber's gone: he calls his wing home
function cbAcesHome(G) {
  const e = G.ace && G.ace.duel, gyr = e && !e.dead && !G.ace.down;
  const F = G.fw;
  if (gyr) {
    G.say('ace', "It's over. Falcons, break off. Go home.", 'brief');
    if (F && F.list.some(q => q.lead)) {
      G.say('saker', "Gyrfalcon, they're still...", 'brief');
      G.say('ace', "Home, Saker. Enough people have died up here today.", 'brief');
    }
    G.later(1.2, () => cbGyrLeave(e));
  } else if (F && F.list.length) G.say('saker', "The Zenith's gone. Falcons, we're going home.", 'brief');
  if (F) for (const q of F.list.slice()) cbFalconOut(G, q, true);
}

// ---------------------------------------------------------------------------
// Kestrel Four. When the moment comes everything eases off: Pip goes after
// Barbary, and Gyrfalcon swings round under him.
// ---------------------------------------------------------------------------
function cbPipReady(G) {
  const b = G.boss, e = G.ace && G.ace.duel, F = G.fw, pip = G.ovFlight && G.ovFlight[1];
  if (G.cbPip || !G.bossOn || !G.cbFightT || !b || b.impl !== ZENITH || b.state !== 'fight' || G.state !== 'play') return false;
  if (!pip || pip.state === 'gone' || !e || e.dead || e.state !== 'fight' || e.beam || !F) return false;
  const ft = G.t - G.cbFightT;
  if (ft < CB.PIP_MIN || (ft < CB.PIP_T && zenFrac(b) > CB.PIP_K)) return false;
  // (and a clear channel: every line of what follows has to be heard, in order)
  if (G.briefActive()) return false;
  // (let the set piece in the air finish, and start no more)
  F.manT = Math.max(F.manT, 2);
  return !F.man;
}
function cbPipBegin(G) {
  const F = G.fw, pip = G.ovFlight[1], p = G.player;
  G.cbEase = true;
  F.manT = 99;
  const zx = p.x < W / 2 ? 430 : 170;
  G.cbPip = { t: 0, zx, phase: 'chase', t0: G.t };
  if (pip.state === 'duel' && pip.foe && pip.foe.duel === pip) pip.foe.duel = null;
  pip.state = 'last'; pip.fireCD = 0.3;
  const bar = F.list.find(q => q.name === 'Barbary' && q.fs === 'loose');
  if (bar) {
    if (bar.duel && bar.duel !== pip) bar.duel.state = 'join';
    bar.duel = pip; bar.zx = zx; bar.wpT = 0; bar.dshotT = 0.8;
  }
  G.cbPip.foe = bar || null;
  cbHush(G);
  zenPullAway(G.boss);
  G.say('pip', bar ? "Barbary's breaking off! I've got him, Lead, I've got him!" : "I'm going after their wingman, Lead! I've got him!", 'brief');
  // the Mk1 comes round once Pip has had his say, so Juno's warning plays
  // while it swings in (each step waits for the radio: the lines queue, and
  // fixed timers had the shots land while she was still calling the break)
  const turn = () => {
    if (G.cbPipDone || G.cbPip.turned) return;
    if (G.state === 'play' && G.briefActive() && G.t - G.cbPip.t0 < 10) { G.later(0.1, turn); return; }
    G.cbPip.turned = true;
    cbGyrTurn(G);
  };
  G.later(1.4, turn);
}
// (clear the channel of chatter, so the next line of the scene plays at once,
// and hold it: no new chatter until the scene's over)
function cbHush(G) {
  const R = G.radio;
  R.hush = true;
  for (let i = R.queue.length - 1; i >= 0; i--) if (R.queue[i].kind !== 'brief') R.queue.splice(i, 1);
  if (R.cur && R.cur.kind !== 'brief') R.cur.t = R.cur.dur;
}
// he breaks away from you and swings down and round, under Pip
function cbGyrTurn(G) {
  const e = G.ace && G.ace.duel, pip = G.ovFlight[1];
  if (!e || e.dead || !pip || pip.state === 'gone' || G.state !== 'play') { cbPipHit(G); return; }
  pip.state = 'last';
  const side = e.x < pip.x ? -1 : 1;
  // (not invulnerable: the scene holds everyone's armor where it is, so your hits show but don't count)
  e.state = 'hunt'; e.st = 0; e.beam = null; e.burst = 0; e.ghosts.length = 0;
  e.hunt = { p0: [e.x, e.y], p1: [clamp(pip.x + side * 190, 40, W - 40), clamp(pip.y + 320, 200, H + 40)], dur: 2.8, phase: 'swing', fireT: 0, shots: 0, said: false, sayT: 0 };
  Sfx.woosh(0.6);
  cbHush(G);
  G.say('juno', "Pip, the Mk1's coming round under you! Break! Break off!", 'brief');
}
function cbGyrHunt(e, dt) {
  const G = Game, h = e.hunt, pip = G.ovFlight[1];
  e.st += dt;
  const tx = pip.x + (pip.vx || 0) * 0.15, ty = pip.y + 120;
  if (h.phase === 'swing') {
    const u = clamp(e.st / h.dur, 0, 1), [x, y] = bez(h.p0, h.p1, [tx, ty], u);
    e.vx = (x - e.x) / dt; e.vy = (y - e.y) / dt; e.x = x; e.y = y;
    e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 8 * dt);
    e.ghosts.push({ x: e.x, y: e.y, rot: e.rot, bank: e.bank, t: 0 });
    if (u >= 1) { h.phase = 'track'; e.st = 0; }
  } else if (h.phase === 'track') {
    aceSteer(e, tx, ty, 520, 3000, dt);
    e.rot = turnToward(e.rot, headingOf(pip.x - e.x, pip.y - e.y), 6 * dt);
    // Pip, not hearing it, once Juno's call is done; the burst near the end of his line
    if (!h.said) {
      if (!G.briefActive() || e.st > 6) { h.said = true; cbHush(G); G.say('pip', "One more second... he's right there...", 'brief'); }
    } else h.sayT += dt;
    // the burst: tracers into Four
    if (h.said && h.sayT > 2.6 && pip.state === 'last') {
      h.fireT -= dt;
      if (h.fireT <= 0) {
        h.fireT = 0.07; h.shots++;
        const a = headingOf(pip.x - e.x, pip.y - e.y), c = Math.cos(e.rot), s = Math.sin(e.rot), d = Math.hypot(pip.x - e.x, pip.y - e.y), sp = 520;
        for (const k of [-1, 1]) G.ovDuelShots.push({ x: e.x + c * 6 * k, y: e.y + s * 6 * k, vx: dirX(a) * sp, vy: dirY(a) * sp, life: (d + 30) / sp, tgt: pip });
        Sfx.eshot();
        if (h.shots >= 10) cbPipHit(G);
      }
    }
    // (Four lost some other way: the scene still has to happen, or the Zenith never comes down)
    if (pip.state !== 'last' && e.st > 1.0) { cbPipHit(G); h.phase = 'climb'; e.st = 0; }
  } else {
    // up past where Four was, and back into it
    aceSteer(e, clamp(e.x + (e.x < W / 2 ? 120 : -120), 80, W - 80), 260, 420, 1400, dt);
    e.rot = turnToward(e.rot, Math.PI, 3 * dt);
    if (e.st > 2.2) { e.state = 'fight'; e.st = 0; e.invuln = false; e.atkT = 2.5; e.wpT = 0; e.hunt = null; }
  }
  e.bank = lerp(e.bank, clamp((e.vx || 0) / 380, -1, 1), 1 - Math.exp(-8 * dt));
  for (const g of e.ghosts) g.t += dt;
  while (e.ghosts.length && e.ghosts[0].t > 0.35) e.ghosts.shift();
  aceTrail(e, dt);
}
// Pip on his last chase: after Barbary, or weaving out on the far side
function cbPipTick(G, dt) {
  const P = G.cbPip, pip = G.ovFlight && G.ovFlight[1];
  if (!P || !pip || pip.state !== 'last') return;
  P.t += dt;
  const foe = P.foe && !P.foe.dead && !P.foe.out && P.foe.duel === pip ? P.foe : null;
  const tx = foe ? clamp(foe.x + (foe.vx || 0) * 0.2, 40, W - 40) : clamp(P.zx + Math.sin(P.t * 1.6) * 60, 40, W - 40);
  const ty = foe ? clamp(foe.y + 140, 230, 470) : 330 + Math.sin(P.t * 2.3) * 30;
  pip.vx += ((tx - pip.x) * 10 - pip.vx * 5.5) * dt;
  pip.vy += ((ty - pip.y) * 10 - pip.vy * 5.5) * dt;
  pip.x = clamp(pip.x + pip.vx * dt, 24, W - 24); pip.y = clamp(pip.y + pip.vy * dt, 160, H - 60);
  ovFlightGuns(pip, dt);
}
function cbPipHit(G) {
  const pip = G.ovFlight && G.ovFlight[1];
  if (G.cbPipDone) return;
  G.cbPipDone = true;
  const F = G.fw;
  if (F) F.cap = 1;
  if (pip && pip.state !== 'gone') {
    explosion(pip.x, pip.y, 30); G.shake(8);
    G.cbFall = { x: pip.x, y: pip.y, vx: (pip.vx || 0) * 0.2 + (pip.x < W / 2 ? -22 : 22), vy: 6, rot: 0, spin: (pip.x < W / 2 ? -1 : 1) * 1.8, t: 0, sc: 1 };
    pip.state = 'gone';
  }
  for (const q of (F ? F.list : [])) if (q.duel === pip) q.duel = null;
  // (his last words cut off by the hit)
  const R = G.radio;
  if (R.cur && R.cur.who === 'pip') R.cur.t = R.cur.dur;
  cbHush(G);
  Sfx.playerHit();
  Sfx.music(null);
  G.showNotice('KESTREL FOUR IS HIT', 'Pip is going down', PC.redHi);
  G.say('pip', "I'm hit! She won't answer, she won't...", 'brief');
  G.later(2.6, () => G.say('juno', "Pip! Pip, get out! Pull the handle!", 'brief'));
  G.later(5.6, () => G.say('tinker', "...No chute. Lead, there's no chute.", 'brief'));
  G.later(8.6, () => G.say('juno', "...Pip.", 'brief'));
  G.later(10.6, () => G.say('ace', "Kestrel. Your number four was the boy in the old Gannet at the Kessel yard. He flew well. Another year and I'd never have caught him. A shame.", 'brief'));
  // (and as she says it, you catch the Zenith up again)
  G.later(18.6, () => {
    G.say('varga', "Kestrel, Varga. ...The Zenith is still flying. Stay on it. All of you.", 'brief');
    const b = G.boss;
    if (b && b.impl === ZENITH) zenReturn(b);
  });
  G.later(20.6, () => {
    G.radio.hush = false;
    if (G.state !== 'play') return;
    G.cbEase = false;
    if (G.fw) G.fw.manT = 3;
    Sfx.music('cloudbreakBoss');
  });
}
// Four going down: burning, spinning slowly, falling away toward the deck,
// long enough on the screen for you to see what's happened
const CB_FALL = 8.5;
function cbFallTick(G, dt) {
  const f = G.cbFall;
  if (!f) return;
  f.t += dt; f.vy += 7 * dt; f.vx *= Math.exp(-0.6 * dt);
  f.x = clamp(f.x + f.vx * dt, 40, W - 40); f.y = Math.min(f.y + f.vy * dt, H - 50); f.rot += f.spin * dt;
  f.sc = Math.max(0.45, 1 - f.t * 0.065);
  // a thick black trail hanging in the sky behind it, and the fire
  f.smokeT = (f.smokeT || 0) - dt;
  if (f.smokeT <= 0) {
    f.smokeT = 0.03;
    FX.add({ kind: 'smoke', spr: chance(0.25) ? SPR.smoke : SPR.dmgSmoke, x: f.x + rand(-3, 3), y: f.y + rand(-3, 3), vx: rand(-8, 8), vy: rand(-14, -4), drag: 0.5,
      size: rand(5, 7) * f.sc, grow: rand(14, 20) * f.sc, life: rand(1.4, 2.0), alpha: 0.85, layer: 'high' });
  }
  if (chance(dt * 30)) FX.add({ kind: 'glow', spr: SPR.glowO, x: f.x + rand(-3, 3), y: f.y + rand(-3, 3), size: rand(10, 18) * f.sc, life: 0.18, alpha: 1, layer: 'high' });
  if (f.t > CB_FALL) {
    for (let i = 0; i < 8; i++) {
      const a = rand(0, TAU);
      FX.add({ kind: 'smoke', spr: SPR.steam, x: f.x + Math.cos(a) * 6, y: f.y + Math.sin(a) * 4, vx: Math.cos(a) * rand(30, 70), vy: Math.sin(a) * rand(20, 40), drag: 2, size: rand(8, 12), grow: 22, life: rand(0.6, 1.0), alpha: 0.5, layer: 'high' });
    }
    G.cbFall = null;
  }
}
function cbDrawFall(ctx, G) {
  const f = G.cbFall;
  if (!f) return;
  ctx.globalCompositeOperation = 'lighter';
  const fl = rand(0.8, 1.2) * f.sc * clamp((CB_FALL - f.t) / 1.4, 0, 1);
  ctx.drawImage(SPR.glowO.img, f.x - 16 * fl, f.y - 16 * fl, 32 * fl, 32 * fl);
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, SPR.k4, f.x, f.y, f.rot, f.sc, clamp((CB_FALL - f.t) / 1.4, 0, 1), 1 - Math.abs(Math.sin(f.t * 3.6)) * 0.4);
}

// during the boss: what comes in to keep the racks full, and to bother you
function cbLoop(G) {
  const seq = [
    { type: 'transport', x: 160, drop: 'ammoMain', escorts: true }, { type: 'spark' }, { type: 'cross', left: true, n: 6 },
    { type: 'transport', x: 440, drop: 'repair' }, { type: 'sabre', xs: [150, 450] }, { type: 'transport', x: 300, drop: 'ammoSpecial', escorts: true },
    { type: 'kite', xs: [150, 450] },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (G.state !== 'play' || !b || b.impl !== ZENITH || b.state === 'dying') return;
    if (!G.cbEase) runWave(seq[i++ % seq.length]);
    G.later(G.cbEase ? 1.5 : CB.LOOP, next);
  };
  G.later(14, next);
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function cloudbreakScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  // a picket coming on station: the Sparks come up thicker for six seconds before it's in sight
  const picket = (d, w) => {
    wave(d - 430, { type: 'spark', offs: pick([[[-130, -150], [130, -150]], [[-160, -70], [160, -70]]]) });
    wave(d - 280, { type: 'spark', offs: [[-100, -200], [0, -240], [100, -200]], gap: 0.3 });
    wave(d - 130, { type: 'spark', offs: pick([[[-170, -110], [-60, -220], [170, -110]], [[170, -110], [60, -220], [-170, -110]]]), gap: 0.25 });
    wave(d, Object.assign({ type: 'picket' }, w));
  };

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. The Zenith is airborne. One bomber, one bomb, and everything they have left flying in front of it.");
  brief(40, 'varga', "Radar pickets, rocket fighters, gunships. Break through its screen, find the bomber, and bring it down before it crosses the Nord.");
  brief(50, 'juno', "Four Shrikes against one bomber. I've flown worse odds.");
  brief(60, 'pip', "Name one.");
  brief(70, 'juno', "Teaching you to land, Four.");
  // --- the picket line
  wave(1800, { type: 'cross', left: true, n: 6 });
  chat(2000, 'enemy', "Zenith screen, picket line: Republic fighters climbing through the deck. Vector the rocket flights.");
  wave(2050, { type: 'sine', x: 420, n: 6 });
  wave(2500, { type: 'sabre', xs: [150, 450], missile: true });
  picket(2700, { left: true, y: 215 });
  wave(3000, { type: 'uturn', left: false, n: 6 });
  wave(3500, { type: 'kite', xs: [150, 450] });
  picket(3700, { left: false, y: 245 });
  wave(4000, { type: 'swarm', n: 10, x: 300 });
  wave(4250, { type: 'sabre', xs: [150, 300, 450] });
  wave(4500, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  picket(4700, { left: true, y: 205 });
  wave(5000, { type: 'cross', left: false, n: 8 });
  wave(5200, { type: 'lancer', xs: [150, 450] });
  picket(5600, { left: false, y: 235, esc: 3 });
  wave(6050, { type: 'kite', xs: [150, 300, 450] });
  wave(6250, { type: 'sine', x: 180, n: 6 });
  // --- a lull: Kestrel Four
  brief(CB.LULL1, 'pip', "Lead, Four. Bram told me he's not repainting it if I bring the sparrow home scratched again.");
  brief(CB.LULL1 + 10, 'juno', "Stay close and keep your head up. Nobody's getting scratched on my watch.");
  brief(CB.LULL1 + 20, 'pip', "Yes ma'am. This time she comes home with a bomber painted under her.");
  brief(CB.LULL1 + 30, 'varga', "Heavies ahead, Kestrel, flying your way. Gunships: no bombs, all guns. Stay off their tails.");
  // --- the gunship box
  wave(8100, { type: 'gunbox', n: 3 });
  wave(8500, { type: 'cross', left: true, n: 6 });
  wave(8800, { type: 'spark' });
  wave(9100, { type: 'sabre', xs: [150, 450], missile: true });
  wave(9400, { type: 'gunbox', n: 4 });
  wave(9900, { type: 'kite', xs: [150, 450] });
  wave(10150, { type: 'swarm', n: 10, x: 420 });
  wave(10300, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(10500, { type: 'gunbox', n: 3 });
  wave(10900, { type: 'spark' });
  wave(11200, { type: 'uturn', left: true, n: 8 });
  wave(11450, { type: 'lancer', xs: [150, 300, 450] });
  wave(11700, { type: 'sabre', xs: [150, 300, 450] });
  wave(11950, { type: 'sine', x: 420, n: 6 });
  // --- a lull: what it carries
  brief(CB.LULL2, 'sand', "Kestrel, Sand. That bomb is everything Aurora was ever for: a lance fired straight down, all at once. Over Nordheim it would leave nothing.");
  brief(CB.LULL2 + 10, 'varga', "Then it doesn't get to Nordheim. It's twenty minutes out. Push on.");
  // --- the close escort
  wave(13800, { type: 'cross', left: false, n: 8 });
  chat(14000, 'enemy', "Zenith escort: they're through the pickets. Close up on the bomber. Nobody gets near it.");
  picket(14100, { left: true, y: 225, esc: 3 });
  wave(14700, { type: 'kite', xs: [150, 300, 450] });
  wave(15000, { type: 'swarm', n: 12, x: 300 });
  wave(15300, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(15600, { type: 'gunbox', n: 2 });
  wave(15900, { type: 'transport', x: 160, drop: 'repair', escorts: true });
  picket(16300, { left: false, y: 215, esc: 3 });
  wave(16600, { type: 'uturn', left: false, n: 8 });
  wave(16850, { type: 'gunbox', n: 2, x: 300 });
  wave(16900, { type: 'lancer', xs: [150, 450] });
  wave(17200, { type: 'kite', xs: [150, 450] });
  wave(17500, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(17700, { type: 'spark' });
  wave(17900, { type: 'sabre', xs: [150, 300, 450] });
  wave(18200, { type: 'cross', left: true, n: 8 });
  wave(18500, { type: 'swarm', n: 10, x: 420 });
  wave(18750, { type: 'kite', xs: [150, 300, 450] });
  picket(18900, { left: true, y: 170, esc: 3 });
  wave(19000, { type: 'sine', x: 300, n: 6 });
  // --- the bomber
  chat(19900, 'enemy', "Zenith to Falcon Leader: fighters closing from astern.");
  chat(20000, 'ace', "I see them. Falcons, with me.");
  brief(20150, 'tinker', "Lead... there it is. The Zenith. And that's the Mk1 on top of it, with Falcon Wing.");
  S.push({ d: CB.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}
const CB_GUNS = cloudbreakScript().reduce((n, s) => n + (s.wave && s.wave.type === 'gunbox' ? (s.wave.n || 3) : 0), 0);
const CB_PICKETS = cloudbreakScript().filter(s => s.wave && s.wave.type === 'picket').length;

const CLOUDBREAK_OBJECTIVES = [
  { id: 'pickets', label: 'Shoot down the radar pickets', bonus: 300, total: CB_PICKETS, need: 4 },
  { id: 'gunships', label: 'Break the gunship box', bonus: 350, total: CB_GUNS, frac: 0.7 },
  { id: 'boss', label: 'Bring down the Zenith', bonus: 1500, hidden: true, total: 1 },
];
const CLOUDBREAK_ZONES = [[0, 'Above the deck'], [1800, 'The picket line'], [8000, 'The gunship box'], [13700, 'The close escort'], [20500, 'The Zenith']];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function cloudbreakInit(G) {
  aceInit(G);
  const A = G.ace;
  A.hp = A.max = CB.GYR_HP;
  A.full = true; A.onHit = cbGyrHit; A.burstN = 5; A.rate = CB.GYR_RATE;
  // (one sweep a cycle, not two: there's enough on screen up here already)
  let swept = 0;
  A.pattern = MK1_PATTERN.filter(k => k !== 'sweep' || swept++ === 0);
  G.ptOrbs = [];
  act4Init(G);
  wingInit(G);
  // (she can't be knocked out of this one)
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.4);
  ovFlightInit(G);
  G.fw = null; G.fwFloor = new Set(); G.ovDuelShots = [];
  G.wisps = []; G.cbRise = []; G.cbFall = null; G.cbPip = null; G.cbPipDone = false; G.cbEase = false; G.cbFightT = 0;
  G.cbFog = 1;
}

function cloudbreakUpdate(G, dt) {
  act4Update(G, dt);
  wispUpdate(G, dt);
  cbRiseTick(G, dt);
  ovFlightTick(G, dt);
  fwUpdate(G, dt);
  ovDuelShotsTick(G, dt);
  updatePtOrbs(G, dt);
  mk1Hazards(G);
  zenHazards(G);
  if (G.bossOn && !G.cbFightT) G.cbFightT = G.t;
  if (cbPipReady(G)) cbPipBegin(G);
  cbPipTick(G, dt);
  cbFallTick(G, dt);
  if (G.cbEase && G.fw) {
    for (const e of G.fw.list) { e.shotT = Math.max(e.shotT, 0.6); e.burst = 0; }
    G.fw.manT = Math.max(G.fw.manT, 2);
  }
  // Four's scene: the Falcons' and Gyrfalcon's armor holds where it is while
  // it plays (your hits still show), and the Falcons dodge your fire
  const hold = !!G.cbEase, gy = G.ace && G.ace.duel;
  if (G.fw) { G.fw.evade = hold; for (const e of G.fw.list) e.hold = hold; }
  if (gy) gy.hold = hold;
  G.cbFog = Math.max(0, G.cbFog - dt * 0.4);
  const F = G.fw;
  if (F && F.lanes) for (const x of F.lanes.xs) G.hazards.push({ lane: true, x, y: 0, ang: Math.PI, hw: 30 });
}

function cloudbreakJumped(G) { G.cbFog = 0; }

function cloudbreakStartBoss(G) {
  G.targetScroll = 56;
  G.showBanner('WARNING', 'The Zenith', 3.4, PC.redHi);
  spawnZenith(G);
  G.later(1.2, () => G.say('varga', "That's the Zenith, Kestrel. It does not reach the Nord. Whatever it takes.", 'brief'));
  const arrive = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.3, arrive); return; }
    cbFalconsArrive(G);
    G.later(0.9, () => cbGyrSpawn(G));
    G.say('ace', "Kestrel. I had hoped the next time would be somewhere else.", 'brief');
    G.say('saker', "Laggar, Barbary: take their Three and Four. The Gyrfalcon has their lead.", 'brief');
    G.say('tinker', "The Mk1 and three Falcons, Lead. And stay off that bomber's tail!", 'brief');
  };
  G.later(5.4, arrive);
  cbLoop(G);
}

function cloudbreakBar(G) {
  const b = G.boss;
  if (!b || b.impl !== ZENITH || b.state === 'dying') return null;
  return ['ZENITH', zenFrac(b), `ENGINES ${b.engines.filter(q => q.alive).length}/4`];
}

function cloudbreakDrawGround(ctx, G) { cbDrawRise(ctx, G); }
function cloudbreakDrawSky(ctx, G) { ovDrawFlight(ctx, G, true); }
function cloudbreakDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  fwDrawLanes(ctx, G);
  ovDrawFlight(ctx, G, false);
  ovDrawDuelShots(ctx, G);
  cbDrawFall(ctx, G);
  drawMk1Beams(ctx, G);
  zenDrawLance(ctx, G);
  drawWisps(ctx, G);
  if (G.cbFog > 0) { ctx.globalAlpha = G.cbFog; ctx.fillStyle = '#ebe2c8'; ctx.fillRect(-20, -20, W + 40, H + 40); ctx.globalAlpha = 1; }
}
// how far the Zenith has to go
function cloudbreakDrawHud(ctx, G) {
  fwDrawWarns(ctx, G);
  const b = G.boss;
  if (!b || b.impl !== ZENITH || b.state === 'enter' || b.state === 'dying' || !G.bossOn) return;
  const k = clamp(b.run / CB.RUN, 0, 1), km = Math.ceil(CB.KM * k);
  const col = k < 0.2 ? (Math.floor(G.t * 4) % 2 ? PC.redHi : PC.bone) : k < 0.4 ? PC.amber : PC.bone;
  Font.draw(ctx, `THE NORD ${km} KM`, LW - 5, 14, col, { align: 'right' });
}

// ---------------------------------------------------------------------------
// Art (all nose-up)
// ---------------------------------------------------------------------------
function drawCbZenith(g) {
  // the wing
  symPath(g, ZEN_HALF);
  fillStroke(g, linGrad(g, 0, -64, 0, 52, ['#5c5d55', '#4a4c46', '#383a35', '#292b27']), '#0b0c0a', 1.2);
  // the leading edge catching the light, panel lines across the span
  g.strokeStyle = 'rgba(211,203,180,0.35)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-206, 22); for (const [x, y] of [[-160, 10], [-100, -14], [-40, -44], [0, -64], [40, -44], [100, -14], [160, 10], [206, 22]]) g.lineTo(x, y + 1.5); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (const x of [30, 70, 118, 150, 182]) both(s => { g.beginPath(); g.moveTo(s * x, zenLead(x) + 2); g.lineTo(s * x, zenTrail(x) - 1); g.stroke(); });
  // the raised centre body and the crew glazing in the nose
  g.beginPath(); g.ellipse(0, -8, 28, 54, 0, 0, TAU);
  fillStroke(g, linGrad(g, -28, 0, 28, 0, ['#292b27', '#4a4c46', '#6a6b62', '#4a4c46', '#292b27']), '#0b0c0a', 1);
  g.fillStyle = '#2c444c'; g.beginPath(); g.ellipse(0, -48, 11, 7, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(143,184,201,0.55)'; for (const x of [-7, -3, 1, 5]) g.fillRect(x, -52, 2, 5);
  // the bomb bay doors
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1;
  g.strokeRect(-15, -24, 30, 36); g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 12); g.stroke();
  // engine humps, intakes at the front, exhaust slots in the trailing edge
  for (const ex of [46, 92]) both(s => {
    const x = s * ex, y = ex > 60 ? 8 : 14;
    g.beginPath(); g.ellipse(x, y - 4, 12, 22, 0, 0, TAU);
    fillStroke(g, linGrad(g, x - 12, 0, x + 12, 0, ['#292b27', '#5c5d55', '#292b27']), '#0b0c0a', 0.8);
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(x, y - 22, 8, 3, 0, 0, TAU); g.fill();
    const ty = zenTrail(ex);
    g.fillStyle = '#0e0f0d'; g.fillRect(x - 9, ty - 4, 18, 4);
    g.fillStyle = 'rgba(160,156,141,0.6)'; g.fillRect(x - 9, ty - 5, 18, 1);
  });
  // Aurora conduits: faint blue runs from the bomb bay out to the lance in the tail
  g.strokeStyle = 'rgba(143,184,201,0.55)'; g.lineWidth = 1.4;
  both(s => { g.beginPath(); g.moveTo(s * 10, 12); g.quadraticCurveTo(s * 14, 34, s * 3, 50); g.stroke(); });
  // Directorate markings
  both(s => {
    g.fillStyle = EN_RED; g.beginPath(); g.arc(s * 150, 14, 8, 0, TAU); g.fill();
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.arc(s * 150, 14, 3.4, 0, TAU); g.fill();
  });
  g.fillStyle = EN_RED; g.fillRect(-28, 26, 56, 4);
}
function drawCbPod(g) {
  g.beginPath(); g.roundRect(-6, -12, 12, 22, 3);
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d'; for (const [x, y] of [[-3, 6], [3, 6], [-3, 1], [3, 1]]) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-6, -10, 12, 2);
}
function drawCbLance(g) {
  g.beginPath(); g.arc(0, 0, 10, 0, TAU);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 1);
  g.strokeStyle = '#5d8aa0'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.stroke();
  g.fillStyle = '#8fb8c9'; g.beginPath(); g.moveTo(0, -2); g.lineTo(3, 3); g.lineTo(0, 8); g.lineTo(-3, 3); g.closePath(); g.fill();
}
function drawCbPicket(g) {
  // straight wings, two engines, a long tail
  symPath(g, [[0, -8], [54, -6], [56, 0], [54, 4], [0, 6]]);
  fillStroke(g, linGrad(g, 0, -8, 0, 6, ['#5c5d55', '#4a4c46', '#292b27']), '#0b0c0a', 1);
  for (const x of [24]) both(s => {
    g.beginPath(); g.roundRect(s * x - 5, -16, 10, 22, 3);
    fillStroke(g, linGrad(g, s * x - 5, 0, s * x + 5, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 0.7);
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(s * x, -15, 5, 2, 0, 0, TAU); g.fill();
  });
  symPath(g, [[0, 26], [20, 30], [20, 35], [0, 34]]);
  fillStroke(g, '#4a4c46', '#0b0c0a', 0.8);
  g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(7, -30, 6, -18); g.lineTo(5, 30); g.quadraticCurveTo(3, 36, 0, 36);
  g.quadraticCurveTo(-3, 36, -5, 30); g.lineTo(-6, -18); g.quadraticCurveTo(-7, -30, 0, -36); g.closePath();
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#292b27', '#6a6b62', '#383a35']), '#0b0c0a', 1);
  g.fillStyle = '#2c444c'; g.beginPath(); g.ellipse(0, -29, 3.5, 4, 0, 0, TAU); g.fill();
  both(s => { g.fillStyle = EN_RED; g.fillRect(s * 44 - 3, -4, 6, 6); });
}
function drawCbDome(g) {
  g.beginPath(); g.arc(0, 0, 21, 0, TAU);
  fillStroke(g, linGrad(g, -21, -21, 21, 21, ['#a09c8d', '#5c5d55', '#383a35']), '#0b0c0a', 1);
  g.fillStyle = 'rgba(14,15,13,0.5)'; g.fillRect(-21, -3, 42, 6);
  g.fillStyle = EN_RED; g.fillRect(-18, -2, 8, 4); g.fillRect(10, -2, 8, 4);
  g.fillStyle = '#383a35'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
}
function drawCbGun(g) {
  drawThunder(g);
  // gunship grey over the Thunderhead's olive, with a white band on the tail
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(70,82,96,0.45)'; g.fillRect(-90, -70, 180, 140);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#d3cbb4'; g.fillRect(-8, 38, 16, 3); g.fillRect(-30, 46, 60, 2);
  // extra turrets: a chin turret, a second dorsal, and waist blisters
  for (const [x, y, r] of [[0, -38, 4.5], [0, 14, 5], [-9, 28, 3.2], [9, 28, 3.2]]) {
    g.fillStyle = '#383a35'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = '#0b0c0a'; g.lineWidth = 0.7; g.stroke();
    g.fillStyle = '#1b1d1a'; g.fillRect(x - 0.8, y - r - 5, 1.6, 5);
  }
}
function drawCbSpark(g) {
  // a stub-winged rocket fighter: a fuselage that is mostly motor
  symPath(g, [[0, -4], [16, 8], [16, 12], [5, 12]]);
  fillStroke(g, linGrad(g, 0, -4, 0, 12, ['#6a6b62', '#4a4c46']), '#0b0c0a', 0.8);
  g.beginPath(); g.moveTo(0, -21); g.quadraticCurveTo(5, -14, 5, -2); g.lineTo(4, 15); g.lineTo(-4, 15); g.lineTo(-5, -2); g.quadraticCurveTo(-5, -14, 0, -21); g.closePath();
  fillStroke(g, linGrad(g, -5, 0, 5, 0, ['#292b27', '#88867b', '#383a35']), '#0b0c0a', 0.8);
  g.fillStyle = '#2c444c'; g.beginPath(); g.ellipse(0, -10, 2.4, 3.6, 0, 0, TAU); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-4, 4, 8, 2);
  both(s => { g.fillStyle = '#c4aa74'; g.fillRect(s * 12 - 1, 7, 2, 4); });
}
function buildCloudbreakSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.cbZenith = P(432, 132, drawCbZenith);
  SPR.cbPod = P(16, 28, drawCbPod);
  SPR.cbLance = P(24, 24, drawCbLance);
  SPR.cbPicket = P(116, 76, drawCbPicket);
  SPR.cbDome = P(46, 46, drawCbDome);
  SPR.cbGun = P(162, 118, drawCbGun);
  SPR.cbSpark = P(36, 44, drawCbSpark);
}
