'use strict';
// ---------------------------------------------------------------------------
// Act IV kit: what missions 21-28 share.
//   act4Map            act3Map with snow, and the Nordmark's colours
//   wards              shields carried by a vehicle (wtank) or thrown over its
//                      neighbours by a projector truck (aegis): rounds burn
//                      the ward down first, and it comes back if left alone
//   beams              laser helpers: hit tests, the beam, the aim line
//   lance              a laser battery: an aim line that creeps onto its
//                      target, a moment locked, then a beam down that line.
//                      Anything in the line is hit: you, Tinker, a ship
//   mite               swarm drones: they circle you and snipe, or dive on
//                      something of ours and blow up on it
//   kite               a laser fighter: drops in, aims, burns, leaves
// Each Act IV mission calls act4Init from its init, act4Update from its
// update and act4DrawAir from its drawAir.
// ---------------------------------------------------------------------------

// Nordmark colours: snow over grey rock
const NORTH_STOPS = [[-1e9, [92, 94, 88]], [1e9, [86, 90, 86]]];
function act4Map(seed, spec) {
  return act3Map(seed, Object.assign({ snow: true, stops: NORTH_STOPS }, spec));
}

// ============================== WARDS ======================================
const WARD = { DELAY: 2.6, REGEN: 24, PROJ_R: 120, PROJ_HP: 32 };

// damageGround passes damage through here first (entities.js)
function absorbWard(o, dmg) {
  const take = Math.min(o.ward, dmg);
  o.ward -= take; o.wardT = 0; o.wardFlash = 0.1;
  if (o.ward <= 0.01) {
    o.ward = 0;
    // the ward breaks: a ring of blue sparks
    for (let k = 0; k < 10; k++) {
      const a = rand(0, TAU), sp = rand(80, 180);
      FX.add({ kind: 'spark', x: o.sx, y: o.sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, life: rand(0.25, 0.5), size: 1.6, color: PC.blueHi, ground: true, layer: 'low' });
    }
    FX.add({ kind: 'ring', x: o.sx, y: o.sy, size: wardR(o), grow: 30, life: 0.25, alpha: 0.7, ground: true, layer: 'low', color: PC.blueHi });
    Sfx.zap();
  }
  return dmg - take;
}
const wardR = o => (o.def.rect ? Math.max(o.def.rect[0], o.def.rect[1]) : o.def.r) + 9;

function tickWards(G, dt) {
  // projectors ward everything of theirs within reach
  const projs = G.ground.filter(o => o.kind === 'aegis' && !o.dead && o.active && o.sinking === undefined);
  for (const o of G.ground) {
    if (o.dead || !o.active) continue;
    if (o.wardBy && (o.wardBy.dead || dist2(o.x, o.d, o.wardBy.x, o.wardBy.d) > WARD.PROJ_R * WARD.PROJ_R * 1.3)) {
      // its projector's gone (or it drove out of reach): the borrowed ward goes
      o.wardBy = null; if (!o.ownWard) { o.wardMax = 0; o.ward = 0; }
    }
    // its own ward: the type's (a warded tank), or one fitted to this unit (an Act V Mammoth)
    const own = o.def.ward || o.wardHp;
    if (own && !o.ownWard) { o.ownWard = true; o.wardMax = own; o.ward = own; o.wardT = 9; }
    if (!o.wardMax && !o.wardBy && o.kind !== 'aegis' && !isBossPart(o) && !o.def.noWard) {
      const by = projs.find(q => dist2(o.x, o.d, q.x, q.d) < WARD.PROJ_R * WARD.PROJ_R);
      if (by) { o.wardBy = by; o.wardMax = WARD.PROJ_HP; o.ward = WARD.PROJ_HP; o.wardT = 9; }
    }
    if (!o.wardMax) continue;
    o.wardT = (o.wardT || 0) + dt; o.wardFlash = (o.wardFlash || 0) - dt;
    if (o.wardT > WARD.DELAY && o.ward < o.wardMax) o.ward = Math.min(o.wardMax, o.ward + WARD.REGEN * dt);
  }
}

// the ward: a pale shimmer round the unit, brighter as it's hit
function drawWard(ctx, o) {
  if (!o.wardMax || o.sy < -40 || o.sy > H + 40) return;
  const f = o.ward / o.wardMax, hit = (o.wardFlash || 0) > 0;
  if (f <= 0 && !hit) return;
  const r = wardR(o), t = Game.t;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = hit ? 0.75 : 0.18 + 0.22 * f;
  ctx.strokeStyle = hit ? PC.white : PC.blueHi; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let k = 0; k <= 6; k++) { const a = k * TAU / 6 + t * 0.6; const x = o.sx + Math.cos(a) * r, y = o.sy + Math.sin(a) * r; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.globalAlpha = (hit ? 0.35 : 0.08) + 0.08 * f;
  ctx.fillStyle = PC.blue; ctx.fill();
  // a glint running round the edge
  const a = t * 2.3 + o.x * 0.01;
  ctx.globalAlpha = 0.6 * f;
  ctx.drawImage(SPR.glowW.img, o.sx + Math.cos(a) * r - 4, o.sy + Math.sin(a) * r - 4, 8, 8);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

Object.assign(GROUND_TYPES, {
  // a heavy tank with its own ward
  wtank: { spr: 'htank', turret: 'htankTurret', hp: 100, r: 17, score: 900, credits: 260, size: 26, sh: 3, turn: 1.4, wreck: 20, ml: 26, ward: 50, draw: drawWtankMast },
  // the projector: wards whatever of theirs is near it (it has none itself)
  aegis: { spr: 'aegisTruck', hp: 50, r: 14, score: 800, credits: 220, size: 22, sh: 3, wreck: 16, update: updateAegis, draw: drawAegis },
});
// a road column of them moves like any other (`road: true`); placed ones sit still
function updateAegis(o, dt) {
  o.spin = (o.spin || 0) + dt * 2.2;
  return true;
}
function drawWtankMast(ctx, o) {
  const on = o.ward > 0;
  ctx.fillStyle = '#2b2c26'; ctx.fillRect(o.sx - 2, o.sy + 8, 4, 4);
  if (on) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowW.img, o.sx - 4, o.sy + 6, 8, 8); ctx.globalCompositeOperation = 'source-over'; }
}
function drawAegis(ctx, o) {
  // the emitter ring turning on its mast, and a faint circle on the ground for its reach
  const x = o.sx - dirX(o.rot) * 6, y = o.sy - dirY(o.rot) * 6;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.spin || 0);
  ctx.strokeStyle = '#5d8aa0'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.stroke();
  ctx.fillStyle = PC.blueHi; for (let k = 0; k < 3; k++) { const a = k * TAU / 3; ctx.fillRect(Math.cos(a) * 7 - 1.5, Math.sin(a) * 7 - 1.5, 3, 3); }
  ctx.restore();
  if (o.sy > -20 && o.sy < H + 20) {
    ctx.globalAlpha = 0.16 + 0.06 * Math.sin(Game.t * 3);
    ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.arc(o.sx, o.sy, WARD.PROJ_R, 0, TAU); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
}

// ============================== BEAMS ======================================
// is (x, y) inside the beam from (ex, ey) along heading a, hw wide each side?
function beamHit(x, y, ex, ey, a, hw, len = BEAM_FAR) {
  const dx = x - ex, dy = y - ey, along = dx * dirX(a) + dy * dirY(a);
  return along > 0 && along < len && Math.abs(dx * dirY(a) - dy * dirX(a)) < hw;
}
// the beam: a soft glow, a hot core, flickering. k: 0..1 how hard it's burning
function drawBeam(ctx, ex, ey, a, len, hw, k = 1, warm = true) {
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
  ctx.globalCompositeOperation = 'lighter';
  const fl = rand(0.85, 1.15) * k;
  ctx.globalAlpha = 0.35 * fl; ctx.fillStyle = warm ? PC.redHi : PC.blue;
  ctx.fillRect(-hw * 1.9, -len, hw * 3.8, len);
  ctx.globalAlpha = 0.8 * fl; ctx.fillStyle = warm ? PC.orange : PC.blueHi;
  ctx.fillRect(-hw, -len, hw * 2, len);
  ctx.globalAlpha = Math.min(1, fl); ctx.fillStyle = PC.hot;
  ctx.fillRect(-hw * 0.4, -len, hw * 0.8, len);
  ctx.globalAlpha = Math.min(1, fl);
  ctx.drawImage(SPR.glowW.img, -hw * 2.6, -hw * 2.6, hw * 5.2, hw * 5.2);
  ctx.restore();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// the aim line: dashed and faint while it searches, solid and bright when locked
function drawAimLine(ctx, ex, ey, a, len, locked, alpha = 1) {
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(a);
  ctx.globalAlpha = alpha * (locked ? (Math.floor(Game.t * 14) % 2 ? 1 : 0.7) : 0.55 + 0.2 * Math.sin(Game.t * 20));
  ctx.fillStyle = 'rgba(14,15,13,0.6)'; ctx.fillRect(-2.5, -len, 5, len);
  ctx.fillStyle = locked ? PC.hot : PC.redHi;
  if (locked) ctx.fillRect(-1.5, -len, 3, len);
  else for (let y = 0; y < len; y += 14) ctx.fillRect(-1, -y - 8, 2, 8);
  ctx.restore(); ctx.globalAlpha = 1;
}

// A beam burning along a line this frame: you and Tinker, if you're in it,
// and the one thing of ours it was aimed at (opts.target), if that's in it.
// Nothing else of ours on the ground is hurt by a beam meant for someone
// else: friendlies only take the attacks marked for them. `src.hitT` paces
// the hits on you; `once` holds who it has already hit.
function burnLine(src, ex, ey, a, hw, dt, opts = {}) {
  const G = Game, p = G.player;
  src.hitT = (src.hitT || 0) - dt;
  if (p.alive && src.hitT <= 0 && beamHit(p.x, p.y, ex, ey, a, hw + 6, opts.len)) { src.hitT = opts.tick || 0.14; damagePlayer(p, opts.dmg || 8); }
  const once = src.once || (src.once = new Set());
  const w = G.wing;
  if (w && w.state === 'form' && !once.has(w) && beamHit(w.x, w.y, ex, ey, a, hw + 8, opts.len)) { once.add(w); damageWing(w, opts.wingDmg || 22); }
  const f = opts.target;
  if (f && friendAlive(f) && !once.has(f) && !f.leaving) {
    const [fx, fy] = friendXY(f);
    if (beamHit(fx, fy, ex, ey, a, hw + (f.beamR || 12), opts.len)) { once.add(f); hurtFriend(f, opts.friendDmg || STRIKE_HALF); explosion(fx, fy, 22, { ground: !f.escort }); }
  }
}

// A sweep about to run (or running) from `from` to `to`: the line it starts
// on, a faint red fan over the ground it will cover that fades off the way
// it will go, and chevrons running round the arc in that direction. k: 0..1
// how far the warning has come in. opts.firing: the beam is burning (it's
// drawn by the caller; this shows what's still ahead of it).
// The frame is palette-snapped, which would band a smooth fade, so the fan
// is stippled instead: dense red dots where it starts, thinning out the way
// it goes (each dot one game pixel, on a 4x4 ordered-dither grid).
const SWEEP_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const sweepDots = [];
function sweepDotPattern(ctx, level) {
  if (sweepDots[level]) return sweepDots[level];
  const c = document.createElement('canvas'); c.width = c.height = 8;   // 4x4 game pixels
  const g = c.getContext('2d');
  g.fillStyle = '#c04a3a';
  for (let i = 0; i < 16; i++) if (SWEEP_BAYER[i] < level) g.fillRect((i % 4) * 2, Math.floor(i / 4) * 2, 2, 2);
  return (sweepDots[level] = ctx.createPattern(c, 'repeat'));
}
function drawSweepWarn(ctx, ex, ey, from, to, k = 1, opts = {}) {
  const span = to - from, dir = Math.sign(span) || 1, f = Math.abs(span);
  if (f < 0.02 || k <= 0) return;
  const len = opts.len || 1100, fire = !!opts.firing;
  // the fan, in slices: thick where it starts, thin where it ends
  const n = Math.max(2, Math.ceil(f / 0.11)), top = (fire ? 5 : 7) * k;
  ctx.save();
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) / n, level = Math.round(top * (1 - s) + (s < 0.999 ? 1 : 0) * k);
    if (level < 1) continue;
    const a0 = from + span * i / n, a1 = from + span * (i + 1) / n;
    ctx.fillStyle = sweepDotPattern(ctx, Math.min(16, level));
    ctx.beginPath(); ctx.moveTo(ex, ey);
    ctx.arc(ex, ey, len, Math.min(a0, a1) - Math.PI / 2, Math.max(a0, a1) - Math.PI / 2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // the far edge: a dotted line, so you know where it stops
  ctx.fillStyle = PC.redHi; ctx.globalAlpha = 0.6 * k;
  for (let d = 40; d < 900; d += 16) ctx.fillRect(ex + dirX(to) * d - 1.5, ey + dirY(to) * d - 1.5, 3, 3);
  // chevrons running round the arc the way it will go
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!opts.noChev) for (const R of [140, 260, 380, 500]) {
    for (let j = 0; j < 3; j++) {
      const u = (Game.t * 0.8 + j / 3 + R * 0.0007) % 1, a = from + span * u;
      const px = ex + dirX(a) * R, py = ey + dirY(a) * R;
      const tx = Math.cos(a) * dir, ty = Math.sin(a) * dir, nx = dirX(a), ny = dirY(a);
      const s = 9;
      ctx.globalAlpha = k * Math.min(1, Math.sin(Math.PI * u) * 1.6) * (fire ? 0.75 : 1);
      for (const [w, c] of [[7, 'rgba(14,15,13,0.75)'], [3, '#e0634a']]) {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(px - tx * s * 0.6 + nx * s, py - ty * s * 0.6 + ny * s);
        ctx.lineTo(px + tx * s * 0.7, py + ty * s * 0.7);
        ctx.lineTo(px - tx * s * 0.6 - nx * s, py - ty * s * 0.6 - ny * s);
        ctx.stroke();
      }
    }
  }
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  ctx.globalAlpha = 1;
  // the line it starts on (bright, flickering) while it winds up
  if (!fire) drawAimLine(ctx, ex, ey, from, BEAM_FAR, false, 0.5 + 0.5 * k);
}

// ============================== LANCE ======================================
const LANCE = { AIM: 1.5, LOCK: 0.4, FIRE: 0.5, COOL: 1.2, HW: 8, TURN: 1.3 };
GROUND_TYPES.lance = { spr: 'lanceBase', hp: 70, r: 16, score: 900, credits: 200, size: 26, sh: 2, update: updateLance, draw: drawLance };

// o.aimAt: something of ours to burn (a ship) instead of you
function lanceTarget(o) {
  const t = o.aimAt;
  if (t && friendAlive(t)) return friendXY(t);
  if (t) o.aimAt = null;
  const p = Game.player;
  return p.alive ? [p.x, p.y] : null;
}
const lanceEye = o => [o.sx + dirX(o.la) * 14, o.sy + dirY(o.la) * 14];

function updateLance(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.la === undefined) { o.la = Math.PI; o.lm = 'idle'; o.lt = o.first ?? rand(1.2, 2.6); }
  const tg = lanceTarget(o);
  const live = G.state === 'play' && G.player.alive && !bossGated(o) && o.sy > 30 && o.sy < H - 130;
  o.lt -= dt;
  switch (o.lm) {
    case 'idle':
      if (tg) o.la = turnToward(o.la, headingOf(tg[0] - o.sx, tg[1] - o.sy), 0.6 * dt);
      // only at something below it: no shots back over its shoulder
      if (o.lt <= 0 && live && tg && tg[1] > o.sy + 40) {
        o.lm = 'aim'; o.lt = o.aimDur || LANCE.AIM; o.tick = 0;
        // burning something of ours: marked like any strike
        if (o.aimAt) o.strike = addStrike('beam', o, o.aimAt, { dur: 99, dmg: STRIKE_HALF });
      }
      break;
    case 'aim':
      if (tg) o.la = turnToward(o.la, headingOf(tg[0] - o.sx, tg[1] - o.sy), (o.turn || LANCE.TURN) * dt);
      o.tick -= dt;
      if (o.tick <= 0) { o.tick = 0.3; if (o.sy > 0) Sfx.lock(1 - o.lt / (o.aimDur || LANCE.AIM)); }
      if (!live) { o.lm = 'idle'; o.lt = 1; if (o.strike) o.strike.done = true; o.strike = null; }
      else if (o.lt <= 0) { o.lm = 'lock'; o.lt = LANCE.LOCK; }
      break;
    case 'lock':
      if (o.lt <= 0) { o.lm = 'fire'; o.lt = LANCE.FIRE; o.once = null; Sfx.beamOn(); G.shake(3); }
      break;
    case 'fire': {
      const [ex, ey] = lanceEye(o);
      burnLine(o, ex, ey, o.la, LANCE.HW, dt, { dmg: 9, target: o.aimAt });
      if (chance(dt * 20)) lanceScorch(ex, ey, o.la);
      if (o.lt <= 0) { o.lm = 'cool'; o.lt = LANCE.COOL; o.aimAt = o.nextAim || null; o.nextAim = null; if (o.strike) o.strike.done = true; o.strike = null; }
      break;
    }
    case 'cool':
      if (chance(dt * 6)) smokePuff(o.sx + rand(-6, 6), o.sy + rand(-6, 6), rand(5, 8), { spr: SPR.steam, alpha: 0.35, vy: -10 });
      if (o.lt <= 0) { o.lm = 'idle'; o.lt = (o.every ? rand(o.every[0], o.every[1]) : rand(2.6, 3.8)) / G.diff; }
      break;
  }
  return false;
}
function lanceScorch(ex, ey, a) {
  const u = rand(30, 600), x = ex + dirX(a) * u, y = ey + dirY(a) * u;
  if (y < 0 || y > H) return;
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y, size: rand(6, 10), life: 0.25, alpha: 0.8, layer: 'high' });
}
function drawLance(ctx, o) {
  // the emitter head on its ring, glowing as it charges
  drawSpr(ctx, SPR.lanceHead, o.sx, o.sy, o.la ?? Math.PI);
  if (o.flash > 0) drawSpr(ctx, SPR.lanceHead, o.sx, o.sy, o.la ?? Math.PI, 1, 0.6, 1, 'white');
  if (o.lm === 'aim' || o.lm === 'lock' || o.lm === 'fire') {
    const [ex, ey] = lanceEye(o), k = o.lm === 'aim' ? 1 - o.lt / (o.aimDur || LANCE.AIM) : 1, s = 6 + 10 * k;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage((o.lm === 'fire' ? SPR.glowW : SPR.glowO).img, ex - s, ey - s, s * 2, s * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ============================== MITES ======================================
// Swarm drones. A flock shares a goal: `harass` circles you and snipes; `dive`
// goes for something of ours (f) and blows up on it.
AIR_TYPES.mite = { spr: 'mite', hp: 5, r: 10, score: 60, credits: 12, size: 14, noGlow: true, bumpDmg: 6, noFire: true, noDrop: true };

function spawnSwarm(w) {
  const G = Game, n = w.n || 8;
  const flock = { mode: w.mode || 'harass', target: w.target || null, t: 0, life: w.life || rand(9, 12) };
  const side = w.from || 'top';
  for (let i = 0; i < n; i++) {
    let x, y;
    if (side === 'left') { x = -30 - rand(0, 60); y = (w.y || 200) + rand(-80, 80); }
    else if (side === 'right') { x = W + 30 + rand(0, 60); y = (w.y || 200) + rand(-80, 80); }
    else { x = (w.x || W / 2) + rand(-90, 90); y = -30 - rand(0, 90); }
    const e = spawnAir('mite', () => [x, y], {
      ai: miteAI, flock, vx: 0, vy: 150, rot: Math.PI, orb: rand(0, TAU), orbR: rand(130, 200), fireT: rand(1.5, 4), drop: null,
      dmg: w.dmg || 20, spr: w.spr,
    });
    e.x = x; e.y = y;
  }
  Sfx.flyby();
}
WAVE_TYPES.swarm = (w, at) => at(0, () => spawnSwarm(w));

function miteAI(e, dt) {
  const G = Game, F = e.flock, p = G.player;
  F.t += dt / 8;   // (each member adds its share; the flock's clock runs at about real time for 8)
  let tx, ty, sp = 200;
  const f = F.mode === 'dive' && F.target && friendAlive(F.target) ? F.target : null;
  if (F.mode === 'dive' && !f) F.mode = 'harass';
  if (e.swing) {
    // launched wide (the Hive's flocks): out to the side and round first
    e.swing.t -= dt;
    if (e.swing.t <= 0 || dist2(e.x, e.y, e.swing.x, e.swing.y) < 40 * 40) e.swing = null;
  }
  if (e.swing) { tx = e.swing.x; ty = e.swing.y; sp = 250; }
  else if (f) {
    [tx, ty] = friendXY(f); sp = 230;
    if (dist2(e.x, e.y, tx, ty) < 18 * 18) {
      e.dead = true; explosion(e.x, e.y, 20, { ground: !f.escort });
      hurtFriend(f, e.dmg);
      return;
    }
  } else if (e.t > F.life || !p.alive) {
    // spent: off the nearest side
    tx = e.x < W / 2 ? -120 : W + 120; ty = e.y - 60; sp = 240;
  } else {
    e.orb += dt * 0.9;
    tx = p.x + Math.cos(e.orb) * e.orbR; ty = clamp(p.y - 120 + Math.sin(e.orb) * e.orbR * 0.6, 60, H - 160);
  }
  // steer, and keep a little apart from the others
  let ax = tx - e.x, ay = ty - e.y;
  const l = Math.hypot(ax, ay) || 1;
  ax = ax / l * sp; ay = ay / l * sp;
  for (const o of G.air) {
    if (o === e || o.kind !== 'mite' || o.dead) continue;
    const dx = e.x - o.x, dy = e.y - o.y, dd = dx * dx + dy * dy;
    if (dd < 26 * 26 && dd > 0.01) { const k = 90 / Math.sqrt(dd); ax += dx * k; ay += dy * k; }
  }
  const kk = 1 - Math.exp(-3.2 * dt);
  e.vx = lerp(e.vx, ax, kk); e.vy = lerp(e.vy, ay, kk);
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.rot = turnToward(e.rot, headingOf(e.vx, e.vy), 8 * dt);
  const on = e.x > -20 && e.x < W + 20 && e.y > -20 && e.y < H + 20;
  if (on) e.entered = true;
  if (e.entered && !on && (e.x < -100 || e.x > W + 100 || e.y > H + 100 || e.y < -140)) { e.dead = true; return; }
  // a harassing mite snipes now and then
  if (F.mode === 'harass' && p.alive && G.state === 'play' && e.y > 30 && e.y < p.y - 60) {
    e.fireT -= dt;
    if (e.fireT <= 0) { e.fireT = rand(2.6, 4.2) / G.diff; eShot(e.x, e.y + 6, aimFrom(e.x, e.y), 240, SPR.bPink, 4, 4); }
  }
}
// a diving mite: marching dashes to whatever it's going for, drawn like a
// strike's (at pixel resolution, shadowed), and a reticle on the target
function drawMiteLines(ctx, G) {
  const divers = G.air.filter(e => e.kind === 'mite' && !e.dead && e.flock.mode === 'dive' && friendAlive(e.flock.target));
  if (!divers.length) return;
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  const crawl = Math.floor(G.t * 14) % 4, blink = Math.floor(G.t * 6) % 2 === 0;
  const marked = new Set();
  for (const e of divers) {
    const f = e.flock.target, [fx, fy] = friendXY(f);
    const x0 = Math.round(e.x * PX), y0 = Math.round(e.y * PX), x1 = Math.round(fx * PX), y1 = Math.round(fy * PX);
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len >= 8) {
      const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
      for (let t = 5 + crawl; t < len - 4; t += 4) {
        const x = Math.round(x0 + ux * t), y = Math.round(y0 + uy * t);
        ctx.fillStyle = PC.ink; ctx.fillRect(x + 1, y + 1, 1, 1);
        ctx.fillStyle = PC.redHi; ctx.fillRect(x, y, 1, 1);
        if (t % 8 < 4) ctx.fillRect(x + Math.round(ux), y + Math.round(uy), 1, 1);
      }
    }
    if (!marked.has(f)) { marked.add(f); reticle(ctx, x1, y1, f.escort ? 20 : 12, blink ? PC.redHi : PC.red, null); }
  }
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
}

// ============================== KITE =======================================
// A laser fighter: drops in to a spot, aims at you (the line creeps after
// you), locks, burns, and climbs away. One or two shots a visit.
AIR_TYPES.kite = {
  spr: 'kite', hp: 44, r: 16, score: 800, credits: 170, size: 28, noFire: true,
  hull: [[0, -26], [3, -18], [25, 14], [25, 17.5], [13, 15.5], [8, 19.5], [0, 18.5]],
};
const KITE = { AIM: 1.0, LOCK: 0.28, FIRE: 0.4, HW: 6 };
function spawnKite(x, w = {}) {
  const e = spawnAir('kite', () => [x, -40], {
    ai: kiteAI, km: 'in', kt: 0, hx: clamp(x + rand(-40, 40), 60, W - 60), hy: w.y || rand(120, 220),
    la: Math.PI, shots: w.shots || 2, vx: 0, vy: 0, drop: w.drop || null, rot: Math.PI,
  });
  e.x = x; e.y = -40;
  return e;
}
WAVE_TYPES.kite = (w, at) => (w.xs || [200, 400]).forEach((x, i) => at(i * (w.gap || 0.6), () => spawnKite(x, i === 0 ? w : Object.assign({}, w, { drop: null }))));

function kiteAI(e, dt) {
  const G = Game, p = G.player;
  e.kt += dt;
  const toYou = headingOf(p.x - e.x, p.y - e.y);
  if (e.km === 'in') {
    e.x = lerp(e.x, e.hx, 1 - Math.exp(-2.5 * dt)); e.y = lerp(e.y, e.hy, 1 - Math.exp(-2.5 * dt));
    if (e.kt > 1.2) { e.km = 'aim'; e.kt = 0; e.la = toYou; }
  } else if (e.km === 'aim') {
    e.la = turnToward(e.la, toYou, 1.5 * dt);
    e.x += Math.sin(e.kt * 2) * 20 * dt;
    if (e.kt > KITE.AIM) { e.km = 'lock'; e.kt = 0; Sfx.lock(1); }
  } else if (e.km === 'lock') {
    if (e.kt > KITE.LOCK) { e.km = 'fire'; e.kt = 0; e.once = null; Sfx.beamOn(); }
  } else if (e.km === 'fire') {
    burnLine(e, e.x + dirX(e.la) * 16, e.y + dirY(e.la) * 16, e.la, KITE.HW, dt, { dmg: 7 });
    if (e.kt > KITE.FIRE) {
      e.shots--; e.kt = 0;
      if (e.shots > 0 && p.alive) { e.km = 'aim'; e.hx = clamp(e.x + rand(-90, 90), 60, W - 60); }
      else { e.km = 'out'; e.vx = (e.x < W / 2 ? 1 : -1) * 60; }
    }
  } else {
    // climb away out the top
    e.vy -= 260 * dt; e.vx *= 1.01;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.y < -80) { e.dead = true; return; }
  }
  if (e.km === 'aim' || e.km === 'lock') { e.x = lerp(e.x, e.hx, 1 - Math.exp(-1.2 * dt)); }
  if (!G.player.alive && e.km !== 'out') { e.km = 'out'; e.vx = 0; }
  if (e.y > -20) e.entered = true;
  e.rot = e.km === 'out' ? turnToward(e.rot, 0, 2 * dt) : turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, e.la), -0.6, 0.6), 4 * dt);
}

// ============================== HOOKS ======================================
function act4Init(G) {
  G.hazards = [];
  G.act4 = true;   // (so Game doesn't run these hooks a second time in NG+)
}

// The lances' and kites' lines go into G.hazards (the test pilot's warnings);
// a mission's own boss adds its after this.
function act4Update(G, dt) {
  G.hazards = [];
  tickWards(G, dt);
  act5Tick(G);
  for (const o of G.ground) {
    if (o.kind !== 'lance' || o.dead || !o.active) continue;
    if ((o.lm === 'aim' && o.lt < (o.aimDur || LANCE.AIM) * 0.5) || o.lm === 'lock' || o.lm === 'fire') {
      const [ex, ey] = lanceEye(o);
      G.hazards.push({ lane: true, x: ex, y: ey, ang: o.la, hw: LANCE.HW + 14 });
    }
  }
  for (const e of G.air) {
    if (e.kind !== 'kite' || e.dead) continue;
    if ((e.km === 'aim' && e.kt > KITE.AIM * 0.4) || e.km === 'lock' || e.km === 'fire') G.hazards.push({ lane: true, x: e.x, y: e.y, ang: e.la, hw: KITE.HW + 14 });
  }
}

function act4DrawAir(ctx, G) {
  drawMiteLines(ctx, G);
  for (const o of G.ground) {
    if (o.kind !== 'lance' || o.dead || !o.active || o.sy < -40 || o.sy > H + 40) continue;
    const [ex, ey] = lanceEye(o);
    if (o.lm === 'aim') drawAimLine(ctx, ex, ey, o.la, BEAM_FAR, false, clamp(1.4 - o.lt / (o.aimDur || LANCE.AIM), 0.3, 1));
    else if (o.lm === 'lock') drawAimLine(ctx, ex, ey, o.la, BEAM_FAR, true);
    else if (o.lm === 'fire') drawBeam(ctx, ex, ey, o.la, BEAM_FAR, LANCE.HW, clamp(o.lt / 0.12, 0, 1));
  }
  for (const e of G.air) {
    if (e.kind !== 'kite' || e.dead) continue;
    const ex = e.x + dirX(e.la) * 16, ey = e.y + dirY(e.la) * 16;
    if (e.km === 'aim') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, false, clamp(e.kt / KITE.AIM + 0.3, 0.3, 1));
    else if (e.km === 'lock') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, true);
    else if (e.km === 'fire') drawBeam(ctx, ex, ey, e.la, BEAM_FAR, KITE.HW, clamp((KITE.FIRE - e.kt) / 0.1, 0, 1));
  }
}

// ============================== ART ========================================
function drawAegisTruck(g) {
  // a Directorate truck carrying a ward projector: cab forward, the mast on the bed
  g.beginPath(); g.roundRect(-9, -20, 18, 40, 3); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#383a35', '#5d5c55', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = '#2b2c26'; g.fillRect(-7, -18, 14, 9);
  g.fillStyle = '#5d8aa0'; g.fillRect(-6, -17, 12, 3);
  g.fillStyle = '#1b1d1a'; for (const s of [-1, 1]) for (const y of [-12, 4, 13]) g.fillRect(s * 9 - 1.5, y, 3, 6);
  g.beginPath(); g.arc(0, 6, 7.5, 0, TAU); fillStroke(g, '#4a4942', '#0e0f0d', 0.8);
  g.fillStyle = '#88867b'; g.fillRect(-1.5, 0, 3, 12);
  g.fillStyle = EN_RED; g.fillRect(-9, 18, 18, 2);
}
function drawLanceBase(g) {
  // a round concrete pad, a ring of cooling fins
  g.beginPath(); g.arc(0, 0, 18, 0, TAU); fillStroke(g, linGrad(g, -18, -18, 18, 18, ['#717068', '#4a4942']), '#0e0f0d', 1.2);
  g.fillStyle = '#383a35'; for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.save(); g.rotate(a); g.fillRect(-1.2, -17, 2.4, 5); g.restore(); }
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-18, 15, 36, 2.4);
}
function drawLanceHead(g) {
  // the emitter: a squat housing with a lens at the front (up the sprite)
  g.beginPath(); g.roundRect(-7, -6, 14, 14, 3); fillStroke(g, '#5c5d55', '#0e0f0d', 0.9);
  g.beginPath(); g.moveTo(-5, -6); g.lineTo(-3.5, -15); g.lineTo(3.5, -15); g.lineTo(5, -6); g.closePath(); fillStroke(g, '#383a35', '#0e0f0d', 0.8);
  g.fillStyle = '#c2577a'; g.fillRect(-2.5, -16, 5, 2.5);
  g.fillStyle = '#88867b'; g.fillRect(-6, 2, 12, 2);
}
function drawMite(g) {
  // a small delta drone with a ducted fan in the middle
  symPath(g, [[0, -10], [3, -4], [10, 6], [9, 8], [3, 6], [0, 8]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#2b2c26', '#5d5c55', '#2b2c26']), '#0e0f0d', 0.8);
  g.beginPath(); g.arc(0, 1, 3.2, 0, TAU); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.6);
  g.fillStyle = '#c2577a'; g.fillRect(-1, -8, 2, 2.5);
  g.fillStyle = EN_RED; g.fillRect(-9, 6, 3, 1.6); g.fillRect(6, 6, 3, 1.6);
}
function drawKite(g) {
  // Aurora's fighter: a tailless delta in dark test-range steel, the laser's
  // pink glowing along its leading edges, and the pod slung under the nose
  symPath(g, [[0, -26], [3, -18], [25, 14], [25, 17.5], [13, 15.5], [8, 19.5], [0, 18.5]]);
  fillStroke(g, linGrad(g, 0, -20, 0, 20, ['#55656c', '#222a2e']), '#0e0f0d', 0.9);
  both(s => {
    polyS(g, [[20.5, 7.5], [25, 14], [25, 17.5], [21.5, 17]], s); g.fillStyle = EN_RED; g.fill();
    g.beginPath(); g.moveTo(3.6 * s, -16); g.lineTo(22.5 * s, 12); g.strokeStyle = '#c2577a'; g.lineWidth = 1.6; g.stroke();
    g.beginPath(); g.moveTo(13 * s, 15.5); g.lineTo(21 * s, 16.6); g.strokeStyle = '#121518'; g.lineWidth = 1.2; g.stroke();
    polyS(g, [[3.6, -4], [7, 1], [7, 8], [3.6, 8]], s); fillStroke(g, '#1a2023', '#0e0f0d', 0.5);
  });
  symPath(g, [[0, -24], [2.2, -17], [3.6, -4], [3.6, 12], [2.4, 19], [0, 20]]);
  fillStroke(g, linGrad(g, -3.6, 0, 3.6, 0, ['#2c3539', '#7f9298', '#2c3539']), '#0e0f0d', 0.7);
  canopy(g, 0, -12, 2.1, 4.6, ['#8fb8c9', '#2c444c']);
  g.fillStyle = '#383a35'; g.fillRect(-1.6, -31, 3.2, 10);
  g.fillStyle = '#c2577a'; g.fillRect(-1.2, -32, 2.4, 2.5);
  g.beginPath(); g.arc(0, 19.6, 2.1, 0, TAU); g.fillStyle = '#c2577a'; g.fill();
}
function buildAct4Sprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.aegisTruck = P(22, 44, drawAegisTruck);
  SPR.lanceBase = P(40, 40, drawLanceBase);
  SPR.lanceHead = P(18, 36, drawLanceHead);
  SPR.mite = P(24, 22, drawMite);
  SPR.kite = P(52, 64, drawKite);
}
