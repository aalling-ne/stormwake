'use strict';
// ---------------------------------------------------------------------------
// Act III kit: what missions 14-20 share.
//   lakes                 the wobbly ellipse every lake's shore is cut to
//   marks                 rocket and shell impact zones marked on the ground:
//                         a red ring that closes, then the blast
//   sabre                 Sabre interceptor: a fast diving pass, a twin
//                         burst, sometimes a missile, then it climbs away
//   ripsaw                rocket artillery truck that marks a salvo around you
//   flakturm              a concrete flak tower: four corner guns and a
//                         ring of rounds from the roof
//   barge                 armored canal barge with a deck gun
// Missions supply the rest in their own files.
// ---------------------------------------------------------------------------

// ============================== LAKES ======================================

// A lake's shore: an ellipse with a gentle wobble (the same shape for the
// water test and the paint)
const lakeWob = (E, a) => 1 + 0.06 * Math.sin(3 * a + E.ph[0]) + 0.04 * Math.sin(5 * a + E.ph[1]) + 0.025 * Math.sin(9 * a + E.ph[2]);
function inLakeShape(E, x, d, pad = 0) {
  const nx = (x - E.x) / Math.max(1, E.rx + pad), nd = (d - E.d) / Math.max(1, E.ry + pad);
  const k = lakeWob(E, Math.atan2(nd, nx));
  return nx * nx + nd * nd < k * k;
}
// ============================== MARKED IMPACTS =============================

// A red ring on the ground that closes over `dur` seconds; then the round
// lands and anything inside `r` takes `dmg`. src: where it was fired from, so
// the round can be drawn coming in.
function addMark(x, y, opts = {}) {
  const G = Game;
  const mk = Object.assign({ x, d: worldD(y), r: 36, t: 0, dur: 1.6, dmg: 14, src: null, fly: 0.55 }, opts);
  (G.marks || (G.marks = [])).push(mk);
  return mk;
}

function updateMarks(dt) {
  const G = Game, L = G.marks;
  if (!L || !L.length) return;
  const p = G.player;
  for (let i = L.length - 1; i >= 0; i--) {
    const mk = L[i];
    mk.t += dt;
    if (mk.t < mk.dur) continue;
    const y = groundY(mk.d);
    explosion(mk.x, y, mk.r * 0.75, { ground: true });
    smokePuff(mk.x + rand(-6, 6), y + rand(-6, 6), mk.r * 0.35, { alpha: 0.45 });
    if (!onWater(mk.x, mk.d)) Terrain.decal(mk.x, mk.d, mk.r * 0.6, mk.scorch ? decalScorch(mk.r * 0.45, mk.r * 0.4) : decalCrater(mk.r * 0.4));
    if (p.alive && dist2(p.x, p.y, mk.x, y) < (mk.r + 7) ** 2) damagePlayer(p, mk.dmg);
    if (mk.onLand) mk.onLand(mk);
    L[i] = L[L.length - 1]; L.pop();
  }
}

function drawMarks(ctx) {
  const L = Game.marks;
  if (!L || !L.length) return;
  for (const mk of L) {
    const y = groundY(mk.d), u = clamp(mk.t / mk.dur, 0, 1);
    if (y < -60 || y > H + 60) continue;
    const blink = mk.dur - mk.t < 0.4 ? Math.floor(Game.t * 16) % 2 === 0 : true;
    // a dark rim under the ring so it reads on any ground, then the ring
    ctx.strokeStyle = '#000'; ctx.lineWidth = 6; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = blink ? PC.redHi : PC.yellow; ctx.lineWidth = 3; ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r, 0, TAU); ctx.stroke();
    ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r * (1 - u) + 3, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.3; ctx.fillStyle = PC.redHi;
    ctx.beginPath(); ctx.arc(mk.x, y, mk.r * u, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    // the round coming in over the last part of the countdown
    const left = mk.dur - mk.t;
    if (mk.src && left < mk.fly) {
      const v = 1 - left / mk.fly, sx = mk.src[0], sy = groundY(mk.src[1]), arc = mk.arc || 120;
      const at = q => [lerp(sx, mk.x, q), lerp(sy, y, q) - Math.sin(q * Math.PI) * arc];
      const [bx, by] = at(v);
      if (mk.glob) {
        // a glob of burning slag: its shadow runs straight along the ground
        // while the glob arcs over, trailing flame, bigger at the top
        ctx.globalAlpha = 0.4; ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(lerp(sx, mk.x, v), lerp(sy, y, v), 7, 4, 0, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 1; k <= 5; k++) {
          const q = v - k * 0.045;
          if (q <= 0) break;
          const [tx, ty] = at(q), s = 16 - k * 2.4;
          ctx.globalAlpha = 0.85 - k * 0.14;
          ctx.drawImage(SPR.glowO.img, tx - s, ty - s, s * 2, s * 2);
        }
        const lift = Math.sin(v * Math.PI), s = 18 + lift * 8;
        ctx.globalAlpha = 0.9;
        ctx.drawImage(SPR.glowO.img, bx - s, by - s, s * 2, s * 2);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
        const r = 6 + lift * 4;
        ctx.fillStyle = PC.rust; ctx.beginPath(); ctx.arc(bx, by, r + 2, 0, TAU); ctx.fill();
        ctx.fillStyle = PC.orange; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
        ctx.fillStyle = PC.hot; ctx.beginPath(); ctx.arc(bx - 1, by - 1, r * 0.45, 0, TAU); ctx.fill();
        continue;
      }
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowO.img, bx - 8, by - 8, 16, 16);
      ctx.drawImage(SPR.glowY.img, bx - 3, by - 3, 6, 6);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

// ============================== UNITS ======================================

// --- Sabre interceptor ------------------------------------------------------
AIR_TYPES.sabre = {
  spr: 'sabre', hp: 40, r: 19, score: 900, credits: 120, size: 32, fire: fireSabre,
  hull: [[0, -28], [5, -6], [26.5, 8], [26.5, 17], [13, 21], [13, 24.5], [0, 25.5]],
};
// A pass: down at you fast, a twin burst, sometimes a missile, then it banks
// away and climbs out the side.
function spawnSabre(x, w = {}) {
  const p = Game.player, tx = clamp(p.x + rand(-70, 70), 70, W - 70), side = w.side || (x < W / 2 ? -1 : 1);
  const P0 = [x, -50], P1 = [tx, clamp(p.y - rand(110, 180), 260, 520)], P2 = [tx - side * 560, rand(80, 240)];
  return spawnAir('sabre', bezPath(P0, P1, P2, w.dur || 2.7), { fireT: 0.6, volley: 0, missile: w.missile ?? chance(0.4), drop: w.drop || null });
}
WAVE_TYPES.sabre = (w, at) => (w.xs || [200, 400]).forEach((x, i) => at(i * (w.gap || 0.35), () => spawnSabre(x, i === 0 ? w : Object.assign({}, w, { drop: null }))));
function fireSabre(e) {
  e.volley++;
  if (e.volley <= 3) {
    e.fireT = 0.11;
    const aim = aimFrom(e.x, e.y);
    for (const s of [-1, 1]) eShot(e.x + s * 5, e.y + 10, aim + rand(-0.03, 0.03), 300, SPR.bRed, 6, 5);
    Sfx.eshot();
  } else if (e.volley === 4 && e.missile && e.y < Game.player.y - 80) {
    e.fireT = 9;
    launchMissile(e.x, e.y + 8, aimFrom(e.x, e.y));
  } else e.fireT = 9;
}

// --- Ripsaw rocket artillery ----------------------------------------------
Object.assign(GROUND_TYPES, {
  ripsaw: { spr: 'ripsaw', turret: 'ripsawRack', hp: 60, r: 16, score: 900, credits: 160, size: 26, sh: 3, turn: 1.6, wreck: 22, fire: fireRipsaw },
  flakturm: { spr: 'flakturm', hp: 340, rect: [36, 36], score: 4000, credits: 500, size: 60, sh: 0, update: updateFlakturm, draw: drawFlakturmGuns },
  barge: { spr: 'barge', turret: 'flakTurret', hp: 160, rect: [13, 44], score: 1500, credits: 180, size: 40, sh: 0, water: true, sink: 2.4, turn: 2.2, update: updateBarge, fire: fireBarge },
});

// Marks five spots around where you are (and where you're heading); the
// rockets come in on them a second and a half later.
function fireRipsaw(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.fireT > 0 || o.sy > H * 0.6) return;
  o.fireT = rand(6.2, 7.4) / G.diff; o.muzzle = 0.4;
  // The salvo lands where you're heading and out in front of you: one just
  // ahead of where you'll be, one straight ahead, two on the diagonals and
  // one further out. The rings are painted on the ground and scroll down as
  // they count, so each is laid that much higher to land on its spot.
  const spots = [[0, -20], [0, -110], [-80, -70], [80, -70], [rand(-120, 120), rand(-190, -140)]];
  spots.forEach(([ox, oy], i) => G.later(i * 0.12, () => {
    if (G.state !== 'play') return;
    const dur = 1.5 + i * 0.12, lead = dur * 0.5;
    const lx = clamp(p.x + p.vx * lead + ox, 40, W - 40);
    const ly = clamp(p.y + p.vy * lead + oy, 110, H - 70);
    addMark(lx, Math.max(40, ly - G.scroll * dur), { r: 34, dur, dmg: 12, src: [o.sx, o.d] });
    smokePuff(o.sx + rand(-6, 6), o.sy + rand(-6, 6), 8, { alpha: 0.5 });
  }));
  Sfx.missile();
  // (each battery's first salvo may get a call from Tinker)
  if (!o.called) { o.called = true; callout('rockets', 1.2); }
}

// --- Flakturm ---------------------------------------------------------------
// The four corner guns take turns: aimed flak, one after another; every few
// seconds a ring of rounds from the roof.
function updateFlakturm(o, dt) {
  const G = Game, p = G.player;
  o.guns = o.guns || [Math.PI, Math.PI, Math.PI, Math.PI];
  o.gi = o.gi || 0; o.gunT = o.gunT ?? rand(0.8, 1.6); o.ringT = o.ringT ?? rand(3, 5);
  for (let i = 0; i < 4; i++) {
    const [gx, gy] = flakturmCorner(o, i);
    o.guns[i] = turnToward(o.guns[i], headingOf(p.x - gx, p.y - gy), 3 * dt);
  }
  o.tx = o.sx; o.ty = o.sy;
  if (o.deck || !p.alive || G.state !== 'play' || o.sy < 20 || o.sy > H - 120 || o.sy > p.y - 40) return false;
  const fast = o.fast || 1;
  o.gunT -= dt * fast * (G.lit > 0 ? LIT_FIRE : 1);
  if (o.gunT <= 0) {
    o.gunT = rand(1.1, 1.4) / G.diff;
    const i = o.gi++ % 4, [gx, gy] = flakturmCorner(o, i);
    o.muzzle = 0.1; o.gm = i;
    flakShell(gx + dirX(o.guns[i]) * 12, gy + dirY(o.guns[i]) * 12, p.x + rand(-30, 30), p.y + rand(-24, 16), 260, 8);
    Sfx.cannon();
  }
  o.ringT -= dt * fast;
  if (o.ringT <= 0) {
    o.ringT = rand(5, 6) / G.diff;
    const a0 = rand(0, TAU);
    for (let k = 0; k < 12; k++) eShot(o.sx, o.sy, a0 + (k / 12) * TAU, 140, SPR.bPink, 6, 5);
    Sfx.eshot();
  }
  return false;
}
const flakturmCorner = (o, i) => [o.sx + (i % 2 ? 26 : -26), o.sy + (i < 2 ? -26 : 26)];
function drawFlakturmGuns(ctx, o) {
  if (!o.guns) return;
  for (let i = 0; i < 4; i++) {
    const [gx, gy] = flakturmCorner(o, i);
    drawSpr(ctx, SPR.flakTurret, gx, gy, o.guns[i]);
    if (o.flash > 0) drawSpr(ctx, SPR.flakTurret, gx, gy, o.guns[i], 1, 0.6, 1, 'white');
    if (o.muzzle > 0 && o.gm === i) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, gx + dirX(o.guns[i]) * 14 - 9, gy + dirY(o.guns[i]) * 14 - 9, 18, 18);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

// --- armored barge ------------------------------------------------------------
// Pushes up the canal at walking pace (a mission can strand it: o.stranded).
function updateBarge(o, dt) {
  const m = Game.map;
  if (!o.stranded && m.canalX) {
    o.d += (o.speed ?? 14) * dt;
    o.x = m.canalX(o.d) + (o.lane || 0);
    o.sx = o.x; o.sy = groundY(o.d);
    if (chance(dt * 8)) FX.add({ kind: 'ring', x: o.sx + rand(-10, 10), y: o.sy + 46, size: 4, grow: 26, life: 0.7, alpha: 0.35, ground: true, layer: 'ground', color: PC.bone });
  }
  if (o.stranded) o.rot = approach(o.rot, o.tilt || 0.08, 0.05, dt);
  return true;
}
function fireBarge(o, dt, aim) {
  const G = Game, p = G.player;
  o.fireT -= dt;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.25;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.12; o.muzzle = 0.06;
      eShot(o.tx + dirX(o.trot) * 14, o.ty + dirY(o.trot) * 14, o.trot + rand(-0.05, 0.05), 230, SPR.bOrange, 6);
      Sfx.eshot();
    }
  } else if (o.fireT <= 0 && aligned) {
    o.volley = (o.volley || 0) + 1;
    if (o.volley % 3 === 0) {
      o.fireT = rand(2.6, 3.2) * (o.slow || 1) / G.diff; o.muzzle = 0.12;
      flakShell(o.tx, o.ty, p.x, p.y, 250, 8);
    } else { o.burst = o.stranded ? 3 : 4; o.burstT = 0; o.fireT = rand(1.8, 2.4) * (o.slow || 1) * (o.stranded ? 1.5 : 1) / G.diff; }
  }
}

// ============================== HELPERS ====================================

// Waves on a loop while `alive()` holds, every `every` seconds, starting
// after `delay`.
function loopWaves(G, seq, every, alive, delay = 6) {
  let i = 0;
  const next = () => {
    if (!alive() || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(typeof every === 'function' ? every() : every, next);
  };
  G.later(delay, next);
}

// Air-to-air boss parts: a part list → seeker targets
function pushParts(L, b, parts) {
  for (const q of parts) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
}
