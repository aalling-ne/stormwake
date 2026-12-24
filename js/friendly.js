'use strict';
// ---------------------------------------------------------------------------
// Friendly forces: Republic ground units you protect, transports you escort,
// the strikes the Directorate makes on them, and Tinker on your wing.
//
// Friendlies are never hit by ordinary enemy fire. They are hurt only by
// strikes, and every strike is telegraphed, so you can always stop it:
//   shell    an artillery battery ranges a target. A red marker counts down;
//            knock the battery out before it fires and the shell never comes.
//            Tank guns fire two lighter shells, re-arming the marker between.
//   bomb     a bomber runs in on a target: kill it before it's overhead.
//   land     assault boats cross the river and overrun a position.
//   run      fighters strafe a transport: kill them before they close in.
//   missile  a slow, marked missile homes on the target: shoot it down.
// Your own rounds and bombs pass over friendlies.
//
// Every strike is sized so that, left alone, it destroys what it aims at:
// either one heavy blow (STRIKE_KILL: a bomb run, a howitzer, a landing) or
// a pair of light ones that both have to land (STRIKE_HALF: two missiles, two
// tank shells, each fighter in a pair). Stop either half and the unit lives.
//
// The wingman holds formation off your wing with a little lag, sidesteps
// incoming rounds on her own (they never hit her anyway), and is hurt only by
// missiles, which sometimes pick her instead of you. Flares cover her too.
// When she's shot up she breaks off and heads home; she doesn't die.
// ---------------------------------------------------------------------------

const FRIEND_TYPES = {
  rtank:   { spr: 'rtank', turret: 'rtankTurret', hp: 100, r: 15, range: 330, wreck: 18, size: 22 },
  rgun:    { spr: 'rgunPit', turret: 'rgun', hp: 100, r: 16, range: 360, size: 20 },
  rtrench: { spr: 'rtrench', hp: 100, r: 20, range: 260, size: 24, trench: true },
  rtruck:  { spr: 'rtruck', hp: 60, r: 11, wreck: 14, size: 16 },
  para:    { spr: 'paraSquad', hp: 100, r: 14, range: 240, size: 18, trench: true },
};
const STRIKE_SHELL_TIME = 3.8;   // seconds of warning before a battery fires
const STRIKE_KILL = 100;         // a heavy strike: destroys any friendly at full strength
const STRIKE_HALF = 50;          // a light one: it takes two
const WING_MISSILE_SHARE = 0.4;  // chance an enemy missile goes for the wingman

// fireRot: the way the unit faces the enemy when nothing is in range
// (0 = up the screen, toward the enemy's lines; Holloway's reservists face
// west across the river). Turrets start out pointing that way too.
function makeFriend(kind, x, d, opts = {}) {
  const def = FRIEND_TYPES[kind], fr = opts.fireRot ?? 0;
  return Object.assign({
    friend: true, kind, def, x, d, hp: def.hp, max: def.hp, rot: 0, fireRot: fr, trot: fr, aimRot: fr,
    fireT: rand(0.4, 3), flash: 0, muzzle: 0, dead: false, active: false, sx: x, sy: -999, t: 0, tag: 'friends',
  }, opts);
}

// screen position of anything a strike can aim at
const friendXY = f => (f.escort || f.wingman ? [f.x, f.y] : [f.sx, f.sy]);
const friendAlive = f => f && !f.dead && f.state !== 'gone' && f.state !== 'rtb';

// ---------------------------------------------------------------------------
// ground friendlies
// ---------------------------------------------------------------------------
function updateFriends(dt) {
  const G = Game;
  for (const f of G.friends) {
    if (f.dead) continue;
    if (f.road) {
      f.d += f.speed * dt;
      f.x = G.map.roadX(f.d) + (f.lane || 0);
      f.rot = headingOf(G.map.roadDX(f.d), -1);
    }
    f.sy = groundY(f.d); f.sx = f.x;
    if (!f.active) { if (f.sy > -120) f.active = true; else continue; }
    if (f.sy > H + 120 && !f.column) { f.dead = true; f.passed = true; continue; }   // (a column moves on with you)
    f.t += dt; f.flash -= dt; f.muzzle -= dt;
    if (f.hp < f.max * 0.5 && chance(dt * 6)) smokePuff(f.sx + rand(-6, 6), f.sy + rand(-6, 6), rand(5, 8), { alpha: 0.45 });
    friendFire(f, dt);
  }
  if (G.friends.some(f => f.dead)) G.friends = G.friends.filter(f => !f.dead);
}

// Cosmetic fire: tracers and shell bursts on the enemy across the way. It
// doesn't hurt anyone, it just keeps the battle alive around you.
function friendFire(f, dt) {
  const def = f.def;
  if (!def.range || f.sy < 20 || f.sy > H - 40) return;
  let best = null, bd = def.range * def.range;
  for (const o of Game.ground) {
    if (!o.active || o.dead || o.sinking !== undefined || o.sy < 10 || o.sy > H) continue;
    const dd = dist2(o.sx, o.sy, f.sx, f.sy);
    // only targets on the enemy's side of them, never back over their shoulder
    if (dd < bd && Math.abs(angleDiff(f.fireRot, headingOf(o.sx - f.sx, o.sy - f.sy))) < 1.75) { bd = dd; best = o; }
  }
  // nothing in range: fire toward the enemy's side at a spot picked per burst
  if (!best && !f.idle) f.idle = [f.fireRot + rand(-0.45, 0.45), rand(160, 260)];
  const tx = best ? best.sx : f.sx + dirX(f.idle[0]) * f.idle[1], ty = best ? best.sy : f.sy + dirY(f.idle[0]) * f.idle[1];
  if (def.turret) f.aimRot = turnToward(f.aimRot, headingOf(tx - f.sx, ty - f.sy), 1.6 * dt);
  f.fireT -= dt;
  if (f.fireT > 0) return;
  f.fireT = def.trench ? rand(0.5, 1.4) : rand(1.8, 3.4);
  f.idle = null;
  if (!best && chance(0.5)) return;
  const len = def.turret ? 16 : 6;
  const mx = f.sx + (def.turret ? dirX(f.aimRot) * len : rand(-12, 12)), my = f.sy + (def.turret ? dirY(f.aimRot) * len : rand(-6, 6));
  const jx = tx + rand(-16, 16), jy = ty + rand(-16, 16);
  const dd = Math.hypot(jx - mx, jy - my), sp = def.trench ? 700 : 900, life = Math.max(0.06, dd / sp);
  FX.add({ kind: 'spark', x: mx, y: my, vx: (jx - mx) / life, vy: (jy - my) / life, life, size: 1.4, color: def.trench ? PC.amber : PC.hot, ground: true, layer: 'low' });
  FX.add({ kind: 'glow', spr: SPR.glowY, x: mx, y: my, size: def.trench ? 4 : 8, life: 0.06, alpha: 0.9, ground: true, layer: 'low' });
  f.muzzle = 0.07;
  if (!def.trench) {
    FX.add({ kind: 'glow', spr: SPR.glowO, x: jx, y: jy, size: 10, grow: 18, life: 0.22, delay: life, alpha: 0.9, ground: true, layer: 'low' });
    FX.add({ kind: 'smoke', x: jx, y: jy, size: 6, grow: 10, life: 1.1, delay: life, alpha: 0.4, ground: true, layer: 'low' });
  }
}

function drawFriend(ctx, f) {
  if (f.sy < -60 || f.sy > H + 60) return;
  const def = f.def, s = SPR[def.spr];
  if (s.model) { if (s.get(f.rot).cast) drawSpr(ctx, s, f.sx, f.sy, f.rot, 1, 1, 1, 'cast'); }
  else drawSpr(ctx, s, f.sx + 3, f.sy + 4, f.rot, 1, 0.34, 1, 'shadow');
  drawSpr(ctx, s, f.sx, f.sy, f.rot);
  if (f.flash > 0) drawSpr(ctx, s, f.sx, f.sy, f.rot, 1, 0.7, 1, 'white');
  if (def.turret) {
    const ts = SPR[def.turret];
    drawSpr(ctx, ts, f.sx + 2, f.sy + 3, f.aimRot, 1, 0.3, 1, 'shadow');
    drawSpr(ctx, ts, f.sx, f.sy, f.aimRot);
    if (f.muzzle > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, f.sx + dirX(f.aimRot) * 18 - 7, f.sy + dirY(f.aimRot) * 18 - 7, 14, 14);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

function hurtFriend(f, dmg) {
  if (!friendAlive(f)) return;
  if (f.wingman) { damageWing(f, dmg); return; }
  if (f.onHurt) { f.onHurt(f, dmg); return; }   // (a target that handles its own hits: Hammer at the Crown)
  f.hp -= dmg; f.flash = 0.12;
  if (f.hp > 0.5) return;   // (a bomb run lands in thirds)
  f.hp = 0; f.dead = true; f.lost = true;
  const [x, y] = friendXY(f);
  if (f.escort) {
    explosion(x, y, 46); explosion(x - 26, y + 8, 26); explosion(x + 24, y - 6, 24);
  } else {
    explosion(x, y, f.def.size + 6, { ground: true });
    if (f.def.wreck) Terrain.decal(f.x, f.d, 30, decalWreck(SPR[f.def.spr], f.rot, f.def.wreck));
    else Terrain.decal(f.x, f.d, f.def.size + 10, decalCrater(f.def.size * 0.9));
    Game.smokers.push({ x: f.x, d: f.d, t: rand(5, 8), rate: 0.1, size: 7, cd: 0 });
  }
  friendLostObjective(f);
}

function friendLostObjective(f) {
  const G = Game, ob = G.objectives.find(o => o.id === f.tag);
  if (ob) {
    ob.count = Math.max(0, ob.count - 1);
    if (ob.count === ob.need - 1) { G.showNotice('OBJECTIVE FAILED', ob.label, PC.redHi); Sfx.warn(); }
    UI.updateObjectives(G);
  }
  const lines = G.mission.lostLines && G.mission.lostLines[f.escort ? 'escort' : 'ground'];
  if (lines && (!G.flags.lostT || G.t - G.flags.lostT > 6)) {
    G.flags.lostT = G.t;
    const [who, text] = lines[(G.flags.lostN = (G.flags.lostN || 0) + 1) % lines.length];
    G.say(who, text, 'chatter');
  }
}

// Damage already on its way to a friendly: strikes in progress and marked
// missiles in the air.
function strikePending(f) {
  const G = Game;
  let n = 0;
  for (const s of G.strikes) {
    if (s.done || s.target !== f) continue;
    if (s.group) n += s.dmg * s.group.filter(e => !e.ran && !srcGone(e)).length;
    else n += s.dmg * (s.shots || 1);
  }
  for (const b of G.eBullets) if (b.strike && !b.dead && b.target === f) n += b.dmg;
  return n;
}

// Something that can be struck, on screen with time to spare, preferring
// targets nobody is already going for, and never piling onto one that's
// already doomed while there's anything else. `kinds`: 'ground', 'escort'.
function pickStrikeTarget(fromX, fromY, opts = {}) {
  const G = Game, list = [];
  const kinds = opts.kinds || ['ground', 'escort'];
  const ok = f => !opts.filter || opts.filter(f);
  if (kinds.includes('ground')) for (const f of G.friends) if (friendAlive(f) && f.active && f.sy > (opts.minY || 90) && f.sy < (opts.maxY || H - 150) && ok(f)) list.push(f);
  if (kinds.includes('escort')) for (const e of G.escorts) if (friendAlive(e) && !e.leaving && !e.noStrike && ok(e)) list.push(e);
  if (!list.length) return null;
  let best = null, bs = Infinity;
  for (const f of list) {
    const [x, y] = friendXY(f), pend = strikePending(f);
    const s = (pend >= f.hp ? 4000 : pend > 0 ? 900 : 0) + Math.hypot(x - fromX, y - fromY) * (opts.near ? 1 : 0.2) + rand(0, 160);
    if (s < bs) { bs = s; best = f; }
  }
  return best;
}

// ---------------------------------------------------------------------------
// strikes
// ---------------------------------------------------------------------------
// opts.shots / opts.gap (shells only): fire that many rounds, re-arming the
// marker for `gap` seconds between them.
function addStrike(kind, src, target, opts = {}) {
  const s = Object.assign({ kind, src, target, t: 0, dur: STRIKE_SHELL_TIME, dmg: STRIKE_KILL, shots: 1, gap: 2.2, done: false }, opts);
  Game.strikes.push(s);
  if (!Game.flags.strikeTip) {
    Game.flags.strikeTip = true;
    Game.later(0.6, () => Game.showNotice('INCOMING STRIKE', 'Kill the attacker before the marker closes', PC.redHi));
  }
  return s;
}

const srcGone = o => !o || o.dead || o.gone || o.sinking !== undefined || o.vstate === 'wreck';

function updateStrikes(dt) {
  const G = Game;
  for (const s of G.strikes) {
    if (s.done) continue;
    s.t += dt;
    if (!friendAlive(s.target)) { s.done = true; continue; }
    // a fighter pair keeps coming while any of them still has to make its pass
    if (s.group) s.src = s.group.find(e => !e.ran && !srcGone(e)) || s.src;
    if (srcGone(s.src) || (s.group && s.src.ran)) {
      // the attacker (or one of a pair) is gone before it could strike: the
      // rest isn't enough, so the target lives
      s.done = true;
      if (s.group && s.group.every(e => e.ran)) continue;
      const [x, y] = friendXY(s.target);
      scorePop(x, y - 30, 'STRIKE STOPPED', PC.greenHi);
      G.reward(x, y, 150, 20);
      G.stats.saves = (G.stats.saves || 0) + 1;
      continue;
    }
    const [tx, ty] = friendXY(s.target);
    if (s.kind === 'shell') {
      if (s.t >= s.dur) {
        fireShell(s);
        if (--s.shots > 0) { s.t = 0; s.dur = s.gap; } else s.done = true;
      }
    } else if (s.kind === 'bomb') {
      const e = s.src;
      if (e.y >= ty - 12 && Math.abs(e.x - tx) < 70) { s.done = true; dropStrikeBombs(s); }
      else if (e.y > ty + 80) s.done = true;   // overshot
    } else if (s.kind === 'run') {
      // each fighter strafes once as it comes through
      for (const e of s.group) {
        if (e.ran || srcGone(e) || dist2(e.x, e.y, tx, ty) >= 120 * 120) continue;
        e.ran = true; gunRun(e, s.target, s.dmg);
      }
      if (s.t > 9) s.done = true;
    }
  }
  if (G.strikes.some(s => s.done)) G.strikes = G.strikes.filter(s => !s.done);
}

function fireShell(s) {
  const o = s.src, f = s.target;
  o.muzzle = 0.18;
  if (o.sx !== undefined) {
    const mx = (o.tx || o.sx) + dirX(o.trot) * 26, my = (o.ty || o.sy) + dirY(o.trot) * 26;
    FX.add({ kind: 'glow', spr: SPR.glowY, x: mx, y: my, size: 22, life: 0.12, alpha: 1, ground: true, layer: 'low' });
    smokePuff(mx, my, 10, { alpha: 0.5 });
  }
  Sfx.cannon();
  Game.later(0.5, () => {
    if (!friendAlive(f)) return;
    const [x, y] = friendXY(f);
    explosion(x + rand(-6, 6), y + rand(-6, 6), 30, { ground: !f.escort });
    hurtFriend(f, s.dmg);
  });
}

function dropStrikeBombs(s) {
  const f = s.target;
  Sfx.bombDrop();
  for (let k = 0; k < 3; k++) {
    Game.later(0.35 + k * 0.12, () => {
      if (!friendAlive(f)) return;
      const [x, y] = friendXY(f);
      explosion(x + rand(-14, 14), y + rand(-14, 14), 24, { ground: true });
      hurtFriend(f, s.dmg / 3);
    });
  }
}

function gunRun(e, f, dmg) {
  for (let k = 0; k < 6; k++) {
    Game.later(k * 0.06, () => {
      if (!friendAlive(f) || e.dead) return;
      const [x, y] = friendXY(f);
      const jx = x + rand(-18, 18), jy = y + rand(-12, 12), life = Math.max(0.05, Math.hypot(jx - e.x, jy - e.y) / 900);
      FX.add({ kind: 'spark', x: e.x, y: e.y + 10, vx: (jx - e.x) / life, vy: (jy - e.y - 10) / life, life, size: 1.4, color: PC.orange, layer: 'high' });
      FX.add({ kind: 'glow', spr: SPR.glowY, x: jx, y: jy, size: 6, life: 0.08, delay: life, alpha: 0.9, layer: 'high' });
    });
  }
  Sfx.eshot();
  Game.later(0.4, () => hurtFriend(f, dmg));
}

// A bomber that runs straight at a ground friendly from the top of the screen.
function strikeBomber(kind = 'raven', target, opts = {}) {
  if (!target) return null;
  const x0 = clamp(target.sx + rand(-60, 60), 60, W - 60), sp = opts.speed || 135;
  const path = t => [lerp(x0, target.sx, clamp(t / 2.6, 0, 1)), -70 + sp * t];
  const e = spawnAir(kind, path, Object.assign({ striking: true }, opts.air || {}));
  addStrike('bomb', e, target, { dmg: opts.dmg || STRIKE_KILL });
  return e;
}

// Fighters that dive on an escorted transport. Each one strafes it once, and
// between them they carry just enough to bring it down.
function strikeRun(target, n = 2, opts = {}) {
  if (!target) return [];
  const side = target.x < W / 2 ? 1 : -1, out = [];
  for (let i = 0; i < n; i++) {
    const x0 = clamp(target.x + side * (90 + i * 46), 40, W - 40);
    const P0 = [x0, -60 - i * 30];
    const path = t => {
      const u = clamp(t / 3.2, 0, 1);
      if (u < 1) return bez(P0, [target.x + side * 30, target.y - 220], [target.x - side * 20, target.y + 10], u);
      const e = t - 3.2;
      return [target.x - side * (20 + 160 * e), target.y + 10 + 260 * e];
    };
    const e = spawnAir(opts.kind || 'dart', path, { striking: true, fireT: 99 });
    out.push(e);
  }
  addStrike('run', out[0], target, { dmg: opts.dmg || Math.ceil(STRIKE_KILL / n), group: out });
  return out;
}

// Marked missiles for a ground friendly or a transport: slow, sturdy, and
// they always get through unless you shoot them down. Fired in pairs, each
// half of a kill.
function strikeMissile(x, y, rot, target, dmg = STRIKE_HALF) {
  if (!target) return null;
  return launchMissile(x, y, rot, { target, strike: true, dmg });
}

// Target position for a homing enemy missile, or null to fly straight.
function missileGoal(b) {
  const t = b.target;
  if (!t) { const p = Game.player; return [p.x, p.y]; }
  if (!friendAlive(t)) return null;
  return friendXY(t);
}

// Strike missiles that reach their target.
function strikeMissileHits() {
  const G = Game;
  for (const b of G.eBullets) {
    if (!b.strike || b.dead || !friendAlive(b.target)) continue;
    const [x, y] = friendXY(b.target), r = b.target.escort ? 26 : 16;
    if (dist2(b.x, b.y, x, y) < r * r) {
      b.dead = true;
      explosion(b.x, b.y, 24, { ground: !b.target.escort });
      hurtFriend(b.target, b.dmg);
    }
  }
}

// ---- marks: drawn at pixel resolution over the playfield -----------------
function drawStrikeMarks(ctx) {
  const G = Game;
  if (!G.strikes.length && !G.eBullets.some(b => b.strike)) return;
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  const blink = Math.floor(G.t * 6) % 2 === 0;
  // marching dashes from the attacker to its target, crawling toward the target
  const crawl = Math.floor(G.t * 14) % 4;
  const dotted = (x0, y0, x1, y1, color) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 8) return;
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
    for (let t = 6 + crawl; t < len - 6; t += 4) {
      const x = Math.round(x0 + ux * t), y = Math.round(y0 + uy * t);
      ctx.fillStyle = PC.ink; ctx.fillRect(x + 1, y + 1, 1, 1);
      ctx.fillStyle = color; ctx.fillRect(x, y, 1, 1);
      if (t % 8 < 4) { ctx.fillRect(x + Math.round(ux), y + Math.round(uy), 1, 1); }
    }
  };
  for (const s of G.strikes) {
    if (!friendAlive(s.target)) continue;
    const [fx, fy] = friendXY(s.target), x = Math.round(fx * PX), y = Math.round(fy * PX);
    const frac = s.kind === 'shell' || s.kind === 'torp' || s.timed ? clamp(1 - s.t / s.dur, 0, 1) : null;
    const r = s.target.escort ? 20 : 12;
    reticle(ctx, x, y, r, blink || (frac !== null && frac < 0.35) ? PC.redHi : PC.red, frac);
    for (const src of s.group || [s.src]) {
      if (srcGone(src) || src.ran) continue;
      const ground = src.d !== undefined;
      const sx = Math.round((ground ? src.sx : src.x) * PX), sy = Math.round((ground ? src.sy : src.y) * PX);
      dotted(sx, sy, x, y, PC.redHi);
      bracket(ctx, sx, sy, markSize(src) + 2, blink ? PC.redHi : PC.amber);
    }
  }
  for (const b of G.eBullets) {
    if (!b.strike || b.dead) continue;
    const x = Math.round(b.x * PX), y = Math.round(b.y * PX);
    bracket(ctx, x, y, 6, blink ? PC.redHi : PC.amber);
    if (friendAlive(b.target)) {
      const [fx, fy] = friendXY(b.target);
      dotted(x, y, Math.round(fx * PX), Math.round(fy * PX), PC.red);
      reticle(ctx, Math.round(fx * PX), Math.round(fy * PX), b.target.escort ? 20 : 12, PC.red, null);
    }
  }
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
}

// four corner ticks and a centre pip; with `frac`, a countdown bar under it
function reticle(ctx, x, y, r, color, frac) {
  ctx.fillStyle = color;
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = x + sx * r, cy = y + sy * r;
    ctx.fillRect(sx < 0 ? cx : cx - 3, cy, 4, 1);
    ctx.fillRect(cx, sy < 0 ? cy : cy - 3, 1, 4);
  }
  ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
  if (frac !== null && frac !== undefined) {
    const w = r * 2;
    ctx.fillStyle = PC.coal; ctx.fillRect(x - r, y + r + 3, w, 2);
    ctx.fillStyle = color; ctx.fillRect(x - r, y + r + 3, Math.round(w * frac), 2);
  }
}

// ---------------------------------------------------------------------------
// escorted transports (screen space, flying north with you)
// ---------------------------------------------------------------------------
const ESCORT_SLOTS = [[-150, 30], [0, -10], [150, 30]];

function spawnEscorts(G, n = 3, y0 = 470) {
  for (let i = 0; i < n; i++) {
    const [ox, oy] = ESCORT_SLOTS[i];
    G.escorts.push({
      escort: true, x: W / 2 + ox, y: H + 120 + i * 40, hx: W / 2 + ox, hy: y0 + oy, hp: 100, max: 100,
      t: rand(0, 6), flash: 0, dead: false, leaving: false, tag: 'escort', smokeT: 0, rot: 0, i,
    });
  }
}

function updateEscorts(dt) {
  const G = Game;
  for (const e of G.escorts) {
    if (e.dead) continue;
    e.t += dt; e.flash -= dt;
    if (e.update) { e.update(e, dt); continue; }   // (Lifeline's helicopter flies itself)
    let tx, ty;
    if (e.leaving) { e.vyOut = Math.min(220, (e.vyOut || 40) + 80 * dt); tx = e.x; ty = e.y - e.vyOut * dt * 6; }
    else { tx = e.hx + 14 * Math.sin(e.t * 0.5 + e.i); ty = e.hy + 8 * Math.sin(e.t * 0.8 + e.i * 2); }
    const k = 1 - Math.exp(-(e.leaving ? 6 : 1.4) * dt);
    const ox = e.x;
    e.x = lerp(e.x, tx, k); e.y = lerp(e.y, ty, k);
    e.rot = clamp((e.x - ox) / Math.max(dt, 1e-4) * 0.004, -0.2, 0.2);
    if (e.hp < e.max * 0.55) {
      e.smokeT -= dt;
      if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.05 : 0.11; smokePuff(e.x + pick([-34, 34]), e.y + 4, rand(5, 9), { ground: false, layer: 'low', vy: 70, alpha: 0.5 }); }
    }
    if (e.leaving && e.y < -120) { e.dead = true; e.gone = true; }
  }
}

function drawEscortShadows(ctx) {
  for (const e of Game.escorts) if (!e.dead) {
    const lift = e.lift ?? 1;   // a helicopter on the ground sits on its shadow
    const sc = (e.drawS ?? 1) * (0.82 + 0.18 * (1 - lift));
    drawSpr(ctx, e.spr ? SPR[e.spr] : SPR.rtransport, e.x + 4 + 22 * lift, e.y + 6 + 34 * lift, e.rot, sc, 0.28, 1, 'shadow');
  }
}
function drawEscorts(ctx) {
  for (const e of Game.escorts) {
    if (e.dead) continue;
    if (e.draw) { e.draw(ctx, e); continue; }
    ctx.globalCompositeOperation = 'lighter';
    for (const ox of [-26, 26]) ctx.drawImage(SPR.glowO.img, e.x + ox - 5, e.y + 18, 10, 12);
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.rtransport, e.x, e.y, e.rot);
    if (e.flash > 0) drawSpr(ctx, SPR.rtransport, e.x, e.y, e.rot, 1, 0.7, 1, 'white');
  }
}

// ---------------------------------------------------------------------------
// the wingman
// ---------------------------------------------------------------------------
// Her airframe upgrades (upgrades.js): plating, a micro-missile pod, flares.
function wingInit(G) {
  const p = G.player, fr = (G.loadout && G.loadout.frame) || {}, hp = frameVal(fr, 'tPlate');
  G.wing = {
    wingman: true, x: p.x - 70, y: H + 60, vx: 0, vy: -200, hp, max: hp, state: 'form', side: -1,
    dx: 0, dy: 0, fireCD: 0.5, bank: 0, flash: 0, smokeT: 0, t: 0, warned: 0, muzzle: 0, kills: 0,
    micro: frameVal(fr, 'tHard') > 0, mslCD: 3, flares: frameVal(fr, 'tFlare'), flareCD: 0,
    lx: 0, lu: null, luT: 0, luX: 0, luVx: 0,
  };
}

function updateWing(dt) {
  const G = Game, w = G.wing, p = G.player;
  if (!w || w.state === 'gone') return;
  w.t += dt; w.flash -= dt; w.muzzle -= dt;
  const ox = w.x;
  if (w.state === 'form') {
    // tuck in on the left; swap sides when you hug that edge
    if (p.x < 150) w.side = 1; else if (p.x > W - 150) w.side = -1;
    // she slides across her own side of you to put her guns on a target:
    // never closer than 38 px to you, never more than 40 px further out
    const base = p.x + w.side * 64, a = p.x + w.side * 38, b = p.x + w.side * 104;
    const lo = Math.max(26, Math.min(a, b)), hi = Math.min(W - 26, Math.max(a, b));
    const goal = wingLineup(w, lo, hi, dt);
    w.lx = lerp(w.lx, goal == null ? 0 : goal - base, 1 - Math.exp((goal == null ? -3 : -5.5) * dt));
    w.lx = clamp(w.lx, Math.min(a, b) - base, Math.max(a, b) - base);
    const tx = clamp(base + w.lx, 26, W - 26), ty = clamp(p.y + 34, 90, H - 36);
    // sidestep rounds that are about to pass through her (cosmetic: they never hit)
    let ax = 0, ay = 0;
    for (const b of G.eBullets) {
      if (b.missile || b.flak) continue;
      const dx = w.x - b.x, dy = w.y - b.y;
      if (dx * dx + dy * dy > 80 * 80 || b.vx * dx + b.vy * dy <= 0) continue;
      const sp = Math.hypot(b.vx, b.vy) || 1, px = -b.vy / sp, py = b.vx / sp;
      const side = dx * px + dy * py >= 0 ? 1 : -1;
      ax += px * side * 26; ay += py * side * 26;
    }
    const k = 1 - Math.exp(-9 * dt);
    w.dx = lerp(w.dx, clamp(ax, -24, 24), k); w.dy = lerp(w.dy, clamp(ay, -24, 24), k);
    // critically damped follow, so she trails you a touch
    const gx = tx + w.dx, gy = ty + w.dy;
    w.vx += ((gx - w.x) * 26 - w.vx * 10) * dt;
    w.vy += ((gy - w.y) * 26 - w.vy * 10) * dt;
    w.x += w.vx * dt; w.y += w.vy * dt;
    wingGuns(w, dt);
    if (w.micro) wingMissiles(w, dt);
    if (w.flares > 0) wingFlares(w, dt);
  } else if (w.state === 'rtb') {
    w.vy = Math.min(260, w.vy + 120 * dt); w.vx *= Math.exp(-1.5 * dt);
    w.x += w.vx * dt; w.y += w.vy * dt;
    if (w.y > H + 80) w.state = 'gone';
  } else if (w.state === 'depart') {
    // mission over: she climbs out after you (Game.depart)
    departJet(w, dt);
    if (w.y < -100) w.state = 'gone';
  }
  w.bank = lerp(w.bank, clamp((w.x - ox) / Math.max(dt, 1e-4) / 420, -1, 1), 1 - Math.exp(-10 * dt));
  // damage smoke, and the downwash while hovering
  jetSmoke(w, w.hp / w.max, dt, w.state === 'rtb');
  if (w.state === 'form') shrikeDownwash(w, dt);
}

// What she slides over to line up on: the nearest aircraft ahead of her that
// she can reach from her band [lo, hi], else the boss, else something on the
// ground. She holds a target a moment before switching, so she doesn't twitch.
// Returns the x she wants to fly at, or null to sit at her usual spot.
function wingLineup(w, lo, hi, dt) {
  const G = Game;
  w.luT -= dt;
  const cur = w.lu, keep = cur && w.luT > 0 && wingCanLine(cur, w, lo, hi);
  if (!keep) {
    let best = null, bs = Infinity;
    for (const e of G.air) {
      if (!wingCanLine(e, w, lo, hi)) continue;
      const s = (w.y - e.y) + Math.abs(clamp(e.x, lo, hi) - w.x) * 2;
      if (s < bs) { bs = s; best = e; }
    }
    if (!best) {
      for (const o of G.ground) {
        if (!wingCanLine(o, w, lo, hi)) continue;
        const s = (w.y - o.sy) + Math.abs(clamp(o.sx, lo, hi) - w.x) * 2 + 120;
        if (s < bs) { bs = s; best = o; }
      }
    }
    if (best !== cur) { w.lu = best; w.luX = best ? onGround(best) ? best.sx : best.x : 0; w.luVx = 0; }
    w.luT = best ? 0.7 : 0;
  }
  const t = w.lu;
  if (t) {
    const ground = onGround(t), x = ground ? t.sx : t.x, y = ground ? t.sy : t.y;
    // lead an aircraft by its sideways speed over the rounds' flight time
    w.luVx = lerp(w.luVx, (x - w.luX) / Math.max(dt, 1e-4), 1 - Math.exp(-6 * dt)); w.luX = x;
    const lead = ground ? 0 : clamp(w.luVx * Math.max(0, w.y - 32 - y) / 980, -40, 40);
    return clamp(x + lead, lo, hi);
  }
  if (G.bossOn && G.boss && G.boss.state === 'fight' && G.boss.y < w.y - 60) return clamp(G.boss.x, lo, hi);
  return null;
}
const onGround = o => o.sx !== undefined && o.sy !== undefined;
// A boss, or a piece of one, before its fight begins (Gyrfalcon's flybys
// included): it can't be hurt yet, so she doesn't waste rounds on it.
function wingHold(o) {
  if (!o) return false;
  if (onGround(o)) return bossGated(o);
  const d = o.def;
  return !!d && !!(d.bossAir || d.ace) && (!Game.bossOn || !!o.invuln);
}
// Is this something ahead of her that she can bring her guns onto?
function wingCanLine(o, w, lo, hi) {
  if (!o || o.dead) return false;
  if (wingHold(o)) return false;
  if (onGround(o)) {
    if (!o.active || o.sinking !== undefined) return false;
    return o.sy > 40 && o.sy < w.y - 70 && o.sx > lo - 14 && o.sx < hi + 14;
  }
  if (o.def && o.def.ace) return false;
  const span = airSpan(o.def) * 0.6;
  return o.y > 30 && o.y < w.y - 50 && o.x > lo - span && o.x < hi + span;
}

// She fires at whatever is lined up in front of her, air before ground.
function wingGuns(w, dt) {
  const G = Game;
  w.fireCD -= dt;
  if (w.fireCD > 0 || G.state !== 'play') return;
  let ok = false;
  for (const e of G.air) if (!e.dead && !wingHold(e) && e.y > 20 && e.y < w.y - 40 && Math.abs(e.x - w.x) < airSpan(e.def) + 10) { ok = true; break; }
  if (!ok && G.bossOn && G.boss && G.boss.state === 'fight' && Math.abs(G.boss.x - w.x) < 140 && G.boss.y < w.y) ok = true;
  if (!ok) for (const o of G.ground) if (o.active && !o.dead && o.sinking === undefined && !wingHold(o) && o.sy > 40 && o.sy < w.y - 60 && Math.abs(o.sx - w.x) < 20) { ok = true; break; }
  if (!ok) return;
  w.fireCD = 0.11;
  G.pBullets.push({ x: w.x, y: w.y - 32, vx: 0, vy: -980, rot: 0, dmg: 1.8, spr: SPR.tracer, wing: true });
  w.muzzle = 0.04;
  if (chance(0.3)) Sfx.gun();
}

// Micro-missile pod: a pair every few seconds at aircraft ahead of her.
// Same missiles as yours (stock, no upgrades), and they share targets with
// yours. The pod never runs dry.
const WING_MICRO_EVERY = 6;
function wingMissiles(w, dt) {
  const G = Game;
  w.mslCD -= dt;
  if (w.mslCD > 0 || G.state !== 'play') return;
  const def = WEAPONS.main.micro;
  if (!smartAcquire({ def, x: w.x, y: w.y, rot: 0, wingM: true }, G.aimList)) { w.mslCD = 0.5; return; }
  for (const s of [-1, 1]) launchMicro(w, def, s);
  Sfx.launch();
  w.mslCD = WING_MICRO_EVERY;
  callout('pod');
}

// Her own flares: when a guided missile closes on her, she pops one.
function wingFlares(w, dt) {
  const G = Game;
  w.flareCD -= dt;
  if (w.flareCD > 0 || G.state !== 'play') return;
  const hot = G.eBullets.some(b => b.missile && b.target === w && !b.dead && !b.strike && !b.noHit && !b.decoy && dist2(b.x, b.y, w.x, w.y) < 130 * 130);
  if (!hot) return;
  w.flares--; w.flareCD = 1;
  for (let k = 0; k < 10; k++) {
    const side = k % 2 ? 1 : -1, sp = rand(80, 200), a = Math.PI + side * rand(0.35, 1.5);
    FX.add({ kind: 'glow', spr: k % 3 ? SPR.glowW : SPR.glowY, x: w.x + side * 5, y: w.y + 20, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp + 30, drag: 1.4, size: rand(5, 9), life: rand(0.8, 1.3), alpha: 1, layer: 'high' });
  }
  Sfx.flare();
  for (const b of G.eBullets) {
    if (!b.missile || b.dead || b.decoy || b.strike || b.target !== w) continue;
    if (dist2(b.x, b.y, w.x, w.y) > FLARE_RANGE * FLARE_RANGE) continue;
    const side = b.x < w.x ? -1 : 1;
    b.decoy = { x: w.x + side * rand(140, 220), y: w.y + rand(-40, 60) };
    b.noHit = true;
    b.life = Math.min(b.life, rand(0.45, 0.9));
    G.stats.decoys = (G.stats.decoys || 0) + 1;
  }
  callout('flare');
}

function damageWing(w, dmg) {
  const G = Game;
  if (!w || w.state !== 'form' || G.state !== 'play') return;
  w.hp = Math.max(w.floor || 0, w.hp - dmg); w.flash = 0.12;
  Sfx.playerHit();
  const f = w.hp / w.max;
  if (w.hp <= 0) {
    w.state = 'rtb'; w.vy = 40;
    explosion(w.x, w.y, 26);
    callout('wingOut');
    G.showNotice('WINGMAN DOWN', 'Tinker is heading home', PC.amber);
    G.flags.wingLost = true;
  } else if (f < 0.3 && w.warned < 2) {
    w.warned = 2; callout('wingBad');
  } else if (f < 0.7 && w.warned < 1) {
    w.warned = 1; callout('wingHit');
  }
}

// missiles that run into her
function wingCollide() {
  const G = Game, w = G.wing;
  if (!w || w.state !== 'form') return;
  for (const b of G.eBullets) {
    if (!b.missile || b.dead || b.strike || b.noHit) continue;
    if (dist2(b.x, b.y, w.x, w.y) < 18 * 18) { b.dead = true; explosion(b.x, b.y, 20); damageWing(w, b.dmg); }
  }
}

function drawWingShadow(ctx) {
  const w = Game.wing;
  if (!w || w.state === 'gone') return;
  drawSpr(ctx, SPR.wing, w.x + 22, w.y + 36, 0, 0.82, 0.3, bankSx(w.bank), 'shadow');
}
function drawWing(ctx) {
  const w = Game.wing;
  if (!w || w.state === 'gone') return;
  const sx = 1 - Math.abs(w.bank) * 0.2, roll = bankSx(w.bank), v = w.state === 'form' ? Game.vtol || 0 : 0;
  // same airframe as yours, so the same hover jets (entities.js)
  drawShrikeThrust(ctx, w.x, w.y, sx, v, true, departBoost(w));
  if (w.muzzle > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, w.x - 7, w.y - 45, 14, 14);
    ctx.globalCompositeOperation = 'source-over';
  }
  drawSpr(ctx, SPR.wing, w.x, w.y, 0, 1, 1, roll);
  if (w.flash > 0) drawSpr(ctx, SPR.wing, w.x, w.y, 0, 1, 0.8, roll, 'white');
  drawShrikeRcs(ctx, w.x, w.y, sx, v);
}

// a repair crate patches her up too
function wingRepair(n) {
  const w = Game.wing;
  if (w && w.state === 'form') w.hp = Math.min(w.max, w.hp + n);
}

// ---------------------------------------------------------------------------
// shared per-frame hooks, called from Game
// ---------------------------------------------------------------------------
function updateAllies(dt) {
  updateFriends(dt);
  updateEscorts(dt);
  updateWing(dt);
  updateStrikes(dt);
}

// Script waves that go for friendlies (`{ type: 'strike', kind: ... }`):
//   bomber  a Raven runs in on a ground unit
//   lancer  Lancers that fire marked missiles at friendlies (`at`: what at)
//   run     a fighter pair strafes an escorted transport
// With nothing to strike they fall back to an ordinary wave.
function strikeWave(w) {
  const G = Game;
  if (w.kind === 'bomber') {
    // minY / maxY: how far down the screen the target must be (a high one
    // leaves no time to catch the bomber); wait: tries, 1.2s apart
    const t = pickStrikeTarget(W / 2, 0, { kinds: ['ground'], minY: w.minY || 70, maxY: w.maxY || 430 });
    // a lighter Raven than the line bombers: it has to be killable in one run
    if (t) strikeBomber('raven', t, { dmg: w.dmg || STRIKE_KILL, speed: 140, air: { drop: w.drop || null, hp: w.hp || 70 } });
    // nothing in reach yet: wait for the next strongpoint to scroll in
    else if ((w.tries || 0) < (w.wait || 4)) G.later(1.2, () => { if (G.state === 'play') strikeWave(Object.assign({}, w, { tries: (w.tries || 0) + 1 })); });
    else spawnAir('raven', Paths.slow(w.x || 300), { drop: w.drop || null, hp: w.hp || 70 });
  } else if (w.kind === 'lancer') {
    (w.xs || [180, 420]).forEach((x, i) => G.later(i * 0.5, () =>
      spawnAir('lancer', Paths.hover(x, 165 + (i % 2) * 50, w.hold || 4.5, 50), { strikeAt: w.at || ['ground', 'escort'] })));
  } else if (w.kind === 'run') {
    const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] });
    if (t) strikeRun(t, w.n || 2, { kind: w.plane || 'dart', dmg: w.dmg });
    else runWave({ type: 'column', x: w.x || 300, n: 3 });
  }
}
