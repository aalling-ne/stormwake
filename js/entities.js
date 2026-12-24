'use strict';
// ---------------------------------------------------------------------------
// Entities: player, bullets, air enemies, ground targets, boss, pickups.
// Air things live in screen space (x, y). Ground things live in world space
// (x, d) and get a screen position (sx, sy) each frame from the camera.
// ---------------------------------------------------------------------------

// ground positions use the pixel-snapped camera so units sit still on the terrain
const groundY = d => H - (d - Game.rcam);
// how much faster enemy gunners fire while a searchlight is on you (night)
const LIT_FIRE = 1.7;

// ============================== PLAYER =====================================

// Weapons come from the hangar loadout (see weapons.js): armPlayer() fills in
// gun, heat, main and special. Airframe upgrades (upgrades.js) set the armor,
// top speed, pickup reach and the field repair kit.
function makePlayer(loadout) {
  const fr = loadout.frame || {}, armor = frameVal(fr, 'armor');
  const p = {
    x: W / 2, y: H - 150, vx: 0, vy: 0, armor, maxArmor: armor,
    speed: frameVal(fr, 'engine', PLAYER_SPEED), magnet: frameVal(fr, 'magnet'), kit: frameVal(fr, 'repair'),
    fireCD: 0, bank: 0, flash: 0, invuln: 2, alive: true,
    smokeT: 0, muzzle: 0, bumpCD: 0, warned: false,
  };
  armPlayer(p, loadout);
  return p;
}

// Top speed of the jet (before engine upgrades), the same whichever way you
// fly it: keys, pad, mouse or touch. At the end of a mission it climbs out at
// twice that.
const PLAYER_SPEED = 360;
const DEPART_SPEED = 2 * PLAYER_SPEED;

function updatePlayer(p, dt) {
  if (!p.alive) return;
  if (p.departing) {
    // mission over: hands off the stick, she climbs out (Game.depart)
    departJet(p, dt);
    p.muzzle -= dt; p.flash -= dt;
    jetSmoke(p, p.armor / p.maxArmor, dt);
    return;
  }
  const ox = p.x, oy = p.y;
  if (Input.mode === 'mouse') {
    // fly toward the cursor, no faster than the keys would take you
    const tx = clamp(Input.mouse.x, 26, W - 26), ty = clamp(Input.mouse.y, 70, H - 40);
    const dx = tx - p.x, dy = ty - p.y, dd = Math.hypot(dx, dy);
    const step = Math.min(dd, p.speed * dt);
    if (dd > 0.01) { p.x += dx / dd * step; p.y += dy / dd * step; }
  } else if (Input.mode === 'touch') {
    // follow the drag, catching up at top speed if the finger outruns it
    const [dx, dy] = Input.takeTouchMove(p.speed * dt, 1.3);
    p.x += dx; p.y += dy;
  } else {
    let [ax, ay] = Input.axis();
    const len = Math.hypot(ax, ay);
    if (len > 1) { ax /= len; ay /= len; }
    const sp = p.speed, acc = 3200 * dt;
    p.vx += clamp(ax * sp - p.vx, -acc, acc);
    p.vy += clamp(ay * sp - p.vy, -acc, acc);
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
  p.x = clamp(p.x, 26, W - 26);
  p.y = clamp(p.y, 70, H - 40);
  const realVx = (p.x - ox) / Math.max(dt, 1e-4);
  if (Input.mode !== 'keys' && Input.mode !== 'pad') { p.vx = realVx; p.vy = (p.y - oy) / Math.max(dt, 1e-4); }
  p.bank = lerp(p.bank, clamp(realVx / 420, -1, 1), 1 - Math.exp(-10 * dt));

  updateWeapons(p, dt);
  p.muzzle -= dt; p.flash -= dt; p.invuln -= dt; p.bumpCD -= dt;
  // field repair kit: once a sortie, on R (by itself on a touchscreen)
  const useKit = Input.takeRepair() || (Input.mode === 'touch' && p.armor < p.maxArmor * 0.3);
  if (useKit && p.kit > 0 && Game.state === 'play') fieldRepair(p);

  // damage smoke, and the downwash while hovering
  const f = p.armor / p.maxArmor;
  jetSmoke(p, f, dt);
  // (Bram again, maybe, if she's patched up and then shot up again)
  if (f < 0.5 && !p.warned) { p.warned = true; callout('smoke'); }
  else if (f > 0.6) p.warned = false;
  shrikeDownwash(p, dt);
}

// Where the mouse is, while it has the stick and the jet hasn't caught up with
// it (the browser's own pointer is hidden over the game). Four pale ticks round
// a dot: warnings are red and locks amber, so it can't pass for either. It fades
// in as the two part and out as the jet comes to sit on it. It's an even number
// of pixels across, like the jet, so the two share a centre to the pixel.
const MOUSE_MARK = { a: 0, t: 0, on: false, FADE: 0.07 };
function drawMouseMark(ctx) {
  const p = Game.player, K = MOUSE_MARK, m = Input.mouse, dt = clamp(Game.t - K.t, 0, 0.05);
  K.t = Game.t;
  if (Input.mode !== 'mouse' || Game.state !== 'play' || !p.alive || p.departing) { K.a = 0; K.on = false; return; }
  const mx = clamp(m.x, 0, W), my = clamp(m.y, 0, H), off = Math.hypot(mx - p.x, my - p.y);
  K.on = off > (K.on ? 1.5 : 4);
  K.a = clamp(K.a + (K.on ? dt : -dt) / K.FADE, 0, 1);
  if (!K.a) return;
  const x = Math.round(mx * PX), y = Math.round(my * PX);   // the line between two pixels
  ctx.globalAlpha = K.a;
  const tick = (c, g) => {
    ctx.fillStyle = c;
    const box = (x0, y0, w, h) => ctx.fillRect(x + x0 - g, y + y0 - g, w + 2 * g, h + 2 * g);
    box(-1, -1, 2, 2);
    box(-7, -1, 3, 2); box(4, -1, 3, 2); box(-1, -7, 2, 3); box(-1, 4, 2, 3);
  };
  tick(PC.ink, 1); tick(PC.white, 0);
  ctx.globalAlpha = 1;
}

function fieldRepair(p) {
  const n = p.kit;
  p.kit = 0;
  p.armor = Math.min(p.maxArmor, p.armor + n);
  if (p.armor > p.maxArmor * 0.45) p.warned = false;
  Sfx.pickup();
  scorePop(p.x, p.y - 44, `FIELD REPAIR +${n}`, '#8fbf5c');
  for (let k = 0; k < 12; k++) {
    const a = rand(0, TAU), sp = rand(40, 120);
    FX.add({ kind: 'spark', x: p.x + rand(-10, 10), y: p.y + rand(-14, 14), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, life: rand(0.3, 0.6), size: 1.6, color: '#8fbf5c', layer: 'high' });
  }
  Game.stats.repairs = (Game.stats.repairs || 0) + 1;
}

// Climb-out at the end of a mission, for you and Tinker: throttle up, wings
// level, straight off the top of the screen.
function departJet(o, dt) {
  o.departT = (o.departT || 0) + dt;
  const acc = 1600 * dt;
  o.vy += clamp(-DEPART_SPEED - o.vy, -acc, acc);
  o.vx *= Math.exp(-4 * dt);
  o.x += o.vx * dt; o.y += o.vy * dt;
  o.bank = lerp(o.bank, clamp(o.vx / 420, -1, 1), 1 - Math.exp(-10 * dt));
}
// 0..1: how hard the burners are lit on the way out
const departBoost = o => (o.departT ? clamp(o.departT * 4, 0, 1) : 0);

// ---- Shrike details shared by you and Tinker (see drawWing) ----
// Hover (VTOL) mode: while the ground is (nearly) still the main nozzles
// throttle right back, and a pair of lift jets at the intake lips, angled out
// past the nose, hold her up. Game.vtol eases between the two
// (0 = flying, 1 = hovering; see Game.update).
// boost (0..1): the climb-out, with the burners lit and a longer flame.
function drawShrikeThrust(ctx, x, y, sx, v, small, boost = 0) {
  const fl = rand(0.85, 1.15), k = small ? 0.86 : 1, rear = 1 - 0.72 * v;
  ctx.globalCompositeOperation = 'lighter';
  for (const s of [-1, 1]) {
    const gx = x + s * 2.7 * sx, gy = y + 31, w = 14 * k * fl * rear * (1 + 0.35 * boost), h = 22 * k * fl * rear * (1 + 1.1 * boost);
    ctx.globalAlpha = 0.9 * (0.55 + 0.45 * rear);
    ctx.drawImage(SPR.glowO.img, gx - w / 2, gy - 5 * fl * rear, w, h);
    if (!small || boost) ctx.drawImage(SPR.glowY.img, gx - 3.5 * rear, gy - 3 * rear, 7 * rear, 10 * fl * rear * (1 + boost));
  }
  if (v > 0.02) {
    for (const s of [-1, 1]) {
      const f = rand(0.8, 1.2), len = 18 * v * f * k, wid = 9 * v * k;
      ctx.globalAlpha = 0.9 * v;
      ctx.save(); ctx.translate(x + s * 8 * sx, y - 5); ctx.rotate(s * 0.62);
      ctx.drawImage(SPR.glowO.img, -wid / 2, -len, wid, len);
      ctx.drawImage(SPR.glowY.img, -wid * 0.3, -len * 0.5, wid * 0.6, len * 0.5);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
// reaction jets blipping at the wingtips and nose while she holds a hover
function drawShrikeRcs(ctx, x, y, sx, v) {
  if (v < 0.3 || !chance(0.3)) return;
  const [ox, oy] = pick([[-27, 15], [27, 15], [0, -33]]);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = v;
  ctx.drawImage(SPR.glowW.img, x + ox * sx - 4, y + oy - 4, 8, 8);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// Damage smoke from a hit behind the left wing root: a thin grey wisp below
// half armor, thick and burning below a quarter (or when `heavy`). It streams
// back in forward flight and billows round her in a hover.
function jetSmoke(o, f, dt, heavy = false) {
  if (f >= 0.5 && !heavy) return;
  o.smokeT -= dt;
  if (o.smokeT > 0) return;
  heavy = heavy || f < 0.25;
  const v = Game.vtol || 0, sx = 1 - Math.abs(o.bank || 0) * 0.3;
  const x = o.x - 10 * sx, y = o.y + 9;
  o.smokeT = heavy ? 0.035 : 0.07;
  // in a hover there's no slipstream, so it drifts off on the breeze instead
  FX.add({
    kind: 'smoke', spr: heavy && chance(0.25) ? SPR.smoke : SPR.dmgSmoke, x: x + rand(-1.5, 1.5), y: y + rand(-1.5, 1.5),
    vx: rand(-8, 8) - 38 * v, vy: lerp(150, 50, v) + rand(-12, 12), drag: lerp(0.3, 0.8, v),
    size: heavy ? rand(4, 6) : rand(3, 4.5), grow: heavy ? rand(16, 22) : rand(10, 15),
    life: heavy ? rand(0.8, 1.1) : rand(0.6, 0.85), alpha: (heavy ? 0.88 : 0.7) * (1 - 0.25 * v), layer: 'high',
  });
  if (heavy && chance(0.35)) FX.add({ kind: 'glow', spr: SPR.glowO, x: x + rand(-2, 2), y: y + rand(-2, 2), vy: lerp(120, 20, v), size: rand(3, 6), life: 0.12, alpha: 0.9, layer: 'high' });
}
// in a hover the lift jets kick up dust (or spray) under her shadow
function shrikeDownwash(o, dt) {
  const v = Game.vtol || 0;
  if (v < 0.4) return;
  o.dustT = (o.dustT || 0) - dt;
  if (o.dustT > 0) return;
  o.dustT = 0.07;
  const a = rand(0, TAU), x = o.x + 22, y = o.y + 36;
  FX.add({ kind: 'smoke', spr: SPR.steam, x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 9, vx: Math.cos(a) * 64, vy: Math.sin(a) * 46, drag: 1.5, size: 4, grow: 15, life: 0.55, alpha: 0.2 * v, layer: 'low' });
}

function damagePlayer(p, dmg) {
  if (!p.alive || Game.state !== 'play') return;
  // the simulator counts what would have hit you, and that's all
  if (Game.mission.virtual) { if (p.invuln <= 0) virtualHit(p, dmg); return; }
  if (p.invuln > 0) return;
  dmg *= Game.dmgMul;
  p.armor -= dmg; p.lastHit = Game.t;
  p.flash = 0.1;
  Game.hurt = Math.min(1, Game.hurt + dmg / 30);
  Game.shake(4 + dmg * 0.3);
  Sfx.playerHit();
  if (p.armor <= 0) {
    p.armor = 0; p.alive = false;
    explosion(p.x, p.y, 60);
    explosion(p.x + 12, p.y - 10, 34);
    Game.onPlayerDown();
  }
}

function drawPlayerShadow(ctx, p) {
  if (!p.alive) return;
  drawSpr(ctx, playerSprite(p), p.x + 22, p.y + 36, 0, 0.82, 0.3, bankSx(p.bank), 'shadow');
}

function drawPlayer(ctx, p) {
  if (!p.alive) return;
  const spr = playerSprite(p);
  const sx = 1 - Math.abs(p.bank) * 0.2, roll = bankSx(p.bank);   // (how far in the wingtips come; the view she's drawn from)
  const blink = p.invuln > 0 && p.invuln < 50 && Math.floor(p.invuln * 12) % 2 === 0;
  const v = Game.vtol || 0;
  drawShrikeThrust(ctx, p.x, p.y, sx, v, false, departBoost(p));
  // a turret gun's barrel swings on its own to where the gun is aiming. It
  // isn't squeezed with the bank: it's on the centreline, and thin enough
  // that squeezing it would wipe it out of the pixel art.
  const T = p.loadout && p.gun ? gunTurret(p.gun) : null;
  const barrel = T && SPR.gunBarrel[p.gun.trk ? 'tracker' : 'auto'];
  // (the NG+ twin auto-gun: two barrels side by side, each on its own aim)
  // They're drawn from the jet's own pixel, two either side, so they can't drift against it.
  const bars = !barrel ? [] : p.gun.twin ? [[-2 / PX, p.gunAng], [2 / PX, p.gunAng2 || 0]] : [[0, p.gunAng]], bx = Math.round(p.x * PX) / PX;
  if (!blink) {
    drawSpr(ctx, spr, p.x, p.y, 0, 1, 1, roll);
    for (const [ox, a] of bars) drawSpr(ctx, barrel, bx + ox, p.y + T.y, a);
    if (p.flash > 0) {
      drawSpr(ctx, spr, p.x, p.y, 0, 1, 0.8, roll, 'white');
      for (const [ox, a] of bars) drawSpr(ctx, barrel, bx + ox, p.y + T.y, a, 1, 0.8, 1, 'white');
    }
  }
  drawShrikeRcs(ctx, p.x, p.y, sx, v);
  if (p.muzzle > 0) {
    ctx.globalCompositeOperation = 'lighter';
    const g = p.gun, glow = g.beam ? SPR.glowC : SPR.glowY, s = g.shell ? 22 : 14;
    if (T) for (const [ox, a] of bars.length ? bars : [[0, p.gunAng]]) { const m = turretMuzzle(p, T, a); ctx.drawImage(glow.img, m.x + ox - s / 2, m.y - s / 2, s, s); }
    else for (const ox of g.barrels) ctx.drawImage(glow.img, p.x + ox * sx - s / 2, p.y - 38 - s / 2, s, s);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ============================== BULLETS ====================================

function aimFrom(x, y) { const p = Game.player; return headingOf(p.x - x, p.y - y); }

function eShot(x, y, ang, speed, spr = SPR.bOrange, dmg = 6, r = 4.5) {
  Game.eBullets.push({ x, y, vx: Math.sin(ang) * speed, vy: -Math.cos(ang) * speed, spr, dmg, r });
}
function eFan(x, y, ang, n, spread, speed, spr, dmg) {
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? ang : ang - spread / 2 + spread * (i / (n - 1));
    eShot(x, y, a, speed, spr, dmg);
  }
}
// opts.target: what it homes on (default the player; with a wingman flying,
// sometimes her). opts.strike: a marked missile for a friendly unit (see
// friendly.js): slower, tougher, never fooled by flares.
function launchMissile(x, y, rot, opts = {}) {
  let target = opts.target;
  if (target === undefined) {
    const w = Game.wing;
    target = w && w.state === 'form' && chance(WING_MISSILE_SHARE) ? w : null;
  }
  const m = { missile: true, x, y, rot, speed: 150, accel: 120, maxSpeed: 250, turn: 1.7, life: 5.5, hp: 2, dmg: 16, r: 6, smokeT: 0, flash: 0, target };
  if (opts.strike) Object.assign(m, { strike: true, speed: 60, accel: 40, maxSpeed: 112, turn: 1.5, life: 14, hp: 3, dmg: opts.dmg || STRIKE_HALF });
  else ecmJam(m);
  Game.eBullets.push(m);
  Sfx.missile();
  return m;
}

// ECM pod: a guided missile coming for you (or Tinker, with the upgrade) may
// lose its lock as it leaves the rail. It wanders off and burns out.
function ecmJam(m) {
  const e = Game.player && Game.player.ecm;
  if (!e || (m.target && !e.wing) || !chance(e.chance)) return;
  m.jam = rand(0.5, 0.9) * (chance(0.5) ? 1 : -1);
  m.life = rand(1.6, 2.4);
  m.maxSpeed *= 0.8;
  Game.stats.jammed = (Game.stats.jammed || 0) + 1;
  if (!Game.flags.jamPop || Game.t - Game.flags.jamPop > 2) {
    Game.flags.jamPop = Game.t;
    scorePop(clamp(m.x, 40, W - 40), clamp(m.y, 60, H - 40), 'JAMMED', PC.blueHi);
  }
}

// Aimed flak: a shell that flies to where you were and bursts into a ring.
function flakShell(x, y, tx, ty, speed = 250, n = 10) {
  const ang = headingOf(tx - x, ty - y), dist = Math.hypot(tx - x, ty - y);
  Game.eBullets.push({
    flak: true, x, y, vx: Math.sin(ang) * speed, vy: -Math.cos(ang) * speed,
    fuse: clamp(dist / speed, 0.35, 2.4), n, spr: SPR.flakShell, dmg: 10, r: 6,
  });
  Sfx.eshot();
}
function flakBurst(b) {
  const a0 = rand(0, TAU);
  for (let k = 0; k < b.n; k++) {
    const a = a0 + (k / b.n) * TAU;
    // start a little way out, so a jet sitting on the burst point isn't hit by the whole ring at once
    Game.eBullets.push({ x: b.x + Math.sin(a) * 12, y: b.y - Math.cos(a) * 12, vx: Math.sin(a) * 150, vy: -Math.cos(a) * 150, spr: SPR.bOrange, dmg: 4, r: 4.5 });
  }
  FX.add({ kind: 'glow', spr: SPR.glowY, x: b.x, y: b.y, size: 22, grow: 34, life: 0.18, alpha: 0.95, layer: 'high' });
  FX.add({ kind: 'ring', x: b.x, y: b.y, size: 6, grow: 120, life: 0.25, alpha: 0.6, layer: 'high' });
  for (let k = 0; k < 4; k++) FX.add({ kind: 'smoke', x: b.x + rand(-5, 5), y: b.y + rand(-5, 5), size: 7, grow: 14, life: rand(0.6, 1.0), alpha: 0.5, layer: 'high' });
  Sfx.flak();
}

function updateEnemyBullets(dt) {
  const L = Game.eBullets;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    if (b.dead) { L[i] = L[L.length - 1]; L.pop(); continue; }   // shot down
    if (b.missile) {
      b.life -= dt;
      if (b.decoy) b.rot = turnToward(b.rot, headingOf(b.decoy.x - b.x, b.decoy.y - b.y), 4 * dt);
      else if (b.jam) { b.rot += b.jam * dt * (1 + Math.sin(b.life * 9)); }
      else if (b.life > 1 || b.strike) {
        const goal = missileGoal(b);
        if (goal) b.rot = turnToward(b.rot, headingOf(goal[0] - b.x, goal[1] - b.y), b.turn * dt);
      }
      b.speed = Math.min(b.maxSpeed, b.speed + b.accel * dt);
      b.vx = Math.sin(b.rot) * b.speed; b.vy = -Math.cos(b.rot) * b.speed;
      b.smokeT -= dt;
      if (b.smokeT <= 0) {
        b.smokeT = 0.03;
        FX.add({ kind: 'smoke', spr: SPR.steam, x: b.x - b.vx * 0.04, y: b.y - b.vy * 0.04, size: 4, grow: 14, life: 0.7, alpha: 0.5, layer: 'low' });
      }
      b.flash -= dt;
      if (b.life <= 0) { explosion(b.x, b.y, b.decoy ? 16 : 12); L[i] = L[L.length - 1]; L.pop(); continue; }
    }
    if (b.flak) {
      b.fuse -= dt;
      if (b.fuse <= 0) { L[i] = L[L.length - 1]; L.pop(); flakBurst(b); continue; }
    }
    // (some shots burn out where they were meant to: a fizzle, and gone)
    if (b.ttl !== undefined) {
      b.ttl -= dt;
      if (b.ttl <= 0) { FX.add({ kind: 'glow', spr: b.glow || SPR.glowW, x: b.x, y: b.y, size: 10, life: 0.15, alpha: 0.7, layer: 'high' }); L[i] = L[L.length - 1]; L.pop(); continue; }
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    const m = b.strike ? 90 : 0;   // marked missiles may loop back in from just off screen
    if (b.x < -30 - m || b.x > W + 30 + m || b.y < -40 - m || b.y > H + 30 + m) { L[i] = L[L.length - 1]; L.pop(); }
  }
  strikeMissileHits();
}

function drawEnemyBullets(ctx) {
  for (const b of Game.eBullets) {
    if (b.missile) {
      const spr = b.strike ? SPR.strikeMissile : b.mspr || SPR.missile;
      drawSpr(ctx, spr, b.x + 10, b.y + 16, b.rot, 1, 0.28, 1, 'shadow');
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage((b.strike ? SPR.glowR : b.jam ? SPR.glowC : SPR.glowO).img, b.x - Math.sin(b.rot) * 12 - 7, b.y + Math.cos(b.rot) * 12 - 7, 14, 14);
      ctx.globalCompositeOperation = 'source-over';
      drawSpr(ctx, spr, b.x, b.y, b.rot);
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const b of Game.eBullets) {
    if (b.glow) { const s = (b.gs || 15) + 3 * Math.sin(Game.t * 30 + b.x); ctx.globalAlpha = 0.8; ctx.drawImage(b.glow.img, b.x - s / 2, b.y - s / 2, s, s); ctx.globalAlpha = 1; }
    if (!b.flak) continue;
    const s = 14 + 6 * Math.sin(b.fuse * 30);
    ctx.drawImage(SPR.glowO.img, b.x - s / 2, b.y - s / 2, s, s);
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const b of Game.eBullets) if (b.orb) drawNgpOrb(ctx, b); else if (!b.missile) drawSpr(ctx, b.spr, b.x, b.y);
}

function updatePlayerBullets(dt) {
  const L = Game.pBullets;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    if (b.seek) steerSmartRound(b, dt);
    b.x += b.vx * dt; b.y += b.vy * dt;
    // an airburst shell going past something close enough bursts there
    if (b.burst && airburstFuse(b)) {
      if (airburstAt(b.x, b.y, b, null)) Game.stats.hits++;
      L[i] = L[L.length - 1]; L.pop(); continue;
    }
    if (b.y < -30 || b.x < -20 || b.x > W + 20) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

function drawPlayerBullets(ctx) {
  for (const b of Game.pBullets) drawSpr(ctx, b.spr || SPR.tracer, b.x, b.y, b.rot);
}

// ============================== AIR ENEMIES ================================

// r: the round hit area. hull: for planes wider than that, the right half of
// the airframe's outline in sprite space (nose up, mirrored for the left), so
// rounds and missiles hit the wings out to the tips. See airHit.
const AIR_TYPES = {
  dart:   { spr: 'dart',   hp: 3,  r: 15, score: 100, credits: 15, size: 24 },
  hornet: { spr: 'hornet', hp: 11, r: 21, score: 250, credits: 40, size: 30, faceDown: true,
            hull: [[0, -25], [6, -8], [29, -4], [30, 2], [29, 7], [14, 9], [15, 22.5], [0, 22.5]] },
  raven:  { spr: 'raven',  hp: 150, r: 36, score: 900, credits: 120, size: 50, faceDown: true, big: true, noGlow: true,
            hull: [[0, -42], [12, -37], [60, 4], [60, 11], [47, 15], [27, 17], [0, 19]] },
  lancer: { spr: 'lancer', hp: 24, r: 22, score: 450, credits: 60, size: 34, faceDown: true,
            hull: [[0, -29], [3, -17], [11, -12], [11, -9], [6, -7], [27, 10], [27.5, 16], [9, 24], [0, 22]] },
  // armored supply transport: slow, harmless, drops whatever it carries
  hauler: { spr: 'haulerM', hp: 140, r: 34, score: 800, credits: 120, size: 60, big: true, noGlow: true, noFire: true,
            hull: [[0, -38], [7, -34], [11.5, -25], [55, -25], [58, -9], [58, 1], [12.5, 4], [12.5, 16], [11, 28], [20, 30], [20, 36], [5, 37], [0, 38]] },
  // Gyrfalcon, the Directorate ace (Operation Crucible): flown by crucible.js,
  // health kept in Game.ace so it carries from his flybys into the duel
  ace:    { spr: 'ace', hp: 1, r: 17, score: 0, credits: 0, size: 30, ace: true },
};

// Does a point touch aircraft e? Its round area, or for wide planes the
// airframe outline itself. pad: how much bigger the thing hitting it is.
function airHit(e, x, y, pad = 0) {
  const d = e.def, dx = x - e.x, dy = y - e.y, dd = dx * dx + dy * dy, r = d.r + pad;
  if (dd < r * r) return true;
  if (!d.hull) return false;
  if (!d.hullPoly) {
    const half = d.hull;
    d.hullPoly = half.concat(half.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
    d.hullR = Math.max(...half.map(([x, y]) => Math.hypot(x, y)));
  }
  if (dd > (d.hullR + pad) ** 2) return false;
  // into the sprite's frame (it's drawn turned by e.rot)
  const c = Math.cos(e.rot), s = Math.sin(e.rot);
  const lx = dx * c + dy * s, ly = -dx * s + dy * c, P = d.hullPoly;
  let inside = false, near = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > ly) !== (yj > ly) && lx < (xj - xi) * (ly - yi) / (yj - yi) + xi) inside = !inside;
    if (pad > 0) {
      const ex = xj - xi, ey = yj - yi, u = clamp(((lx - xi) * ex + (ly - yi) * ey) / (ex * ex + ey * ey || 1), 0, 1);
      near = Math.min(near, (lx - xi - ex * u) ** 2 + (ly - yi - ey * u) ** 2);
    }
  }
  return inside || near < pad * pad;
}
// half its width across the wings, for lining up a shot
const airSpan = def => def.hull ? Math.max(...def.hull.map(p => p[0])) : def.r;

function bez(p0, p1, p2, u) {
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
  return [a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]];
}
function bezPath(p0, p1, p2, dur) {
  return t => {
    const u = t / dur;
    if (u <= 1) return bez(p0, p1, p2, u);
    const e = u - 1;
    return [p2[0] + 2 * (p2[0] - p1[0]) * e, p2[1] + 2 * (p2[1] - p1[1]) * e];
  };
}

const Paths = {
  dive: (x, speed = 250, drift = 0) => t => [x + drift * t, -40 + speed * t],
  sine: (x, amp = 100, freq = 2.0, speed = 150, phase = 0) => t => [x + amp * Math.sin(t * freq + phase), -40 + speed * t],
  uturn: (left, depth = 520, dur = 4.2) => {
    const x0 = left ? 90 : W - 90, x2 = left ? W - 90 : 90;
    return bezPath([x0, -50], [W / 2, depth * 2 + 50], [x2, -50], dur);
  },
  cross: (left, dur = 3.6) => {
    const x0 = left ? -50 : W + 50, x2 = left ? W + 60 : -60;
    return bezPath([x0, 90], [W / 2, 160], [x2, 620], dur);
  },
  hover: (x, y, hold = 5.5, amp = 70) => t => {
    if (t < 1.5) return [x, lerp(-50, y, easeOutCubic(t / 1.5))];
    const ts = t - 1.5;
    if (ts < hold) return [x + amp * Math.sin(ts * 1.1), y + 10 * Math.sin(ts * 2.2)];
    const te = ts - hold;
    return [x + amp * Math.sin(hold * 1.1), y + 10 * Math.sin(hold * 2.2) + 150 * te * te];
  },
  slow: (x, speed = 44) => t => [x + 30 * Math.sin(t * 0.55), -80 + speed * t],
  haul: (x, speed = 56, drift = 0) => t => [x + drift * t + 18 * Math.sin(t * 0.4), -90 + speed * t],
};

function spawnAir(kind, path, opts = {}) {
  const def = AIR_TYPES[kind];
  const [x, y] = path(0);
  const e = Object.assign({
    kind, def, path, x, y, t: 0, hp: def.hp, rot: Math.PI, flash: 0,
    fireT: rand(0.8, 1.8), entered: false, dead: false, drop: null, volley: 0,
  }, opts);
  ngpMaybeElite(e, kind, opts);   // (NG+: some come in Falcon Wing colours)
  Game.air.push(e);
  return e;
}

function updateAir(e, dt) {
  if (e.elite) ngpEliteTick(e, dt, false);
  if (e.ai) { e.t += dt; e.flash -= dt; e.ai(e, dt); return; }
  e.t += dt;
  const [nx, ny] = e.path(e.t);
  const vx = (nx - e.x) / dt, vy = (ny - e.y) / dt;
  e.x = nx; e.y = ny;
  if (e.def.faceDown) e.rot = Math.PI - clamp(vx * 0.002, -0.3, 0.3);
  else if (vx * vx + vy * vy > 400) e.rot = turnToward(e.rot, headingOf(vx, vy), 7 * dt);
  e.flash -= dt;

  const onScreen = e.x > -20 && e.x < W + 20 && e.y > -20 && e.y < H + 20;
  if (onScreen) e.entered = true;
  if ((e.entered && !onScreen && (e.y > H + 60 || e.y < -70 || e.x < -70 || e.x > W + 70)) || e.t > 40) { e.dead = true; return; }

  const diff = Game.diff;
  if (e.def.noFire) return;
  const canFire = Game.player.alive && e.y > 30 && e.y < H * 0.62 && e.x > 10 && e.x < W - 10;
  if (!canFire) return;
  e.fireT -= dt * (Game.lit > 0 ? LIT_FIRE : 1);
  if (e.fireT > 0) return;
  if (e.kind === 'dart') {
    e.fireT = rand(1.7, 2.8) / diff;
    eShot(e.x, e.y + 12, aimFrom(e.x, e.y), 230, SPR.bOrange, 6);
    Sfx.eshot();
  } else if (e.kind === 'hornet') {
    e.fireT = rand(1.3, 1.7) / diff;
    eFan(e.x, e.y + 16, aimFrom(e.x, e.y), 3, 0.42, 210, SPR.bPink, 6);
    Sfx.eshot();
  } else if (e.kind === 'raven') {
    e.volley++;
    if (e.volley % 2) {
      e.fireT = 1.2 / diff;
      for (const s of [-1, 1]) eShot(e.x + s * 26, e.y + 10, aimFrom(e.x + s * 26, e.y), 240, SPR.bOrange, 6);
    } else {
      e.fireT = 1.3 / diff;
      eFan(e.x, e.y + 20, Math.PI, 9, 1.5, 150, SPR.bPink, 7);
    }
    Sfx.eshot();
  } else if (e.kind === 'lancer') {
    // a missile off each wing, then three aimed bursts, and again
    e.volley++;
    const ft = e.strikeAt && e.volley % 4 === 1 ? pickStrikeTarget(e.x, e.y, { kinds: e.strikeAt }) : null;
    if (ft) {
      e.fireT = 2.2 / diff;
      for (const s of [-1, 1]) strikeMissile(e.x + s * 16, e.y + 8, Math.PI + s * 0.35, ft);
    } else if (e.volley % 4 === 1) {
      e.fireT = 2.2 / diff;
      for (const s of [-1, 1]) launchMissile(e.x + s * 16, e.y + 8, Math.PI + s * 0.35);
    } else {
      e.fireT = 1.1 / diff;
      for (const s of [-1, 1]) eShot(e.x + s * 6, e.y + 14, aimFrom(e.x + s * 6, e.y), 250, SPR.bOrange, 6);
      Sfx.eshot();
    }
  } else if (e.def.fire) {
    e.def.fire(e);   // mission-specific aircraft bring their own pattern
  }
}

function drawAirShadow(ctx, e) {
  const s = SPR[e.spr || e.def.spr], o = e.shadowOff || [20, 34];   // lower fliers cast nearer shadows
  drawSpr(ctx, s, e.x + o[0], e.y + o[1], e.rot, 0.8, 0.28, e.lean ? e.lean.sx : 1, 'shadow');
}
function drawAir(ctx, e) {
  if (e.elite) { Render.elite = true; drawAirBody(ctx, e); Render.elite = false; } else drawAirBody(ctx, e);
}
function drawAirBody(ctx, e) {
  if (e.draw) { e.draw(ctx, e); return; }
  const s = SPR[e.spr || e.def.spr];
  ctx.globalCompositeOperation = 'lighter';
  const tx = e.x - dirX(e.rot) * s.h * 0.45, ty = e.y - dirY(e.rot) * s.h * 0.45;
  const gs = e.def.noGlow ? 0 : rand(9, 12);
  if (gs) ctx.drawImage(SPR.glowO.img, tx - gs / 2, ty - gs / 2, gs, gs);
  ctx.globalCompositeOperation = 'source-over';
  const sx = s.opt && s.opt.bank ? airBank(e, 0.15) : 1;
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.75, sx, 'white');
  // the transport's tail beacon blinks so it reads at a glance
  if (e.kind === 'hauler' && Math.floor(e.t * 2.5) % 2 === 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowR.img, tx - 9, ty - 9, 18, 18);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function damageAir(e, dmg) {
  if (e.dead) return;
  if (e.def.ace) { onBoss(dmg, k => aceDamage(e, k)); return; }
  // a flying boss (Act IV): untouchable until its fight begins, and it shrugs off half of what the racks throw
  if (e.def.bossAir) {
    if (!Game.bossOn || e.invuln) return;
    if (e.hold) { e.flash = 0.05; return; }   // (a scene playing out: the hit shows, the armor doesn't move)
    if (rackHit()) { onBoss(dmg, k => damageAir(e, k)); return; }
    if (e.def.onDamage) e.def.onDamage(e, dmg);
  }
  if (Game.dealt) Game.dealt(Math.min(dmg, Math.max(0, e.hp)));
  e.hp -= dmg; e.flash = 0.05;
  if (e.hp <= 0) killAir(e);
}

function killAir(e) {
  e.dead = true;
  const def = e.def;
  explosion(e.x, e.y, def.size);
  if (def.big) { explosion(e.x - 30, e.y, 30); explosion(e.x + 30, e.y + 6, 30); }
  const k = e.elite ? NGP.ELITE_PAY : 1;
  Game.reward(e.x, e.y, def.score * k, def.credits * k);
  Game.stats.airKills++;
  Codex.kill(e.kind, !!e.elite);
  if (e.tag) Game.objectiveHit(e.tag);
  if (def.onKill) def.onKill(e);
  if (e.drop) spawnPickup(e.drop, e.x, e.y);
  else if (e.kind !== 'dart' && !def.noDrop && !Game.noPay && chance(0.3)) spawnPickup(chance(0.5) ? 'repair' : 'credits', e.x, e.y);
}

// ============================== GROUND TARGETS =============================

const GROUND_TYPES = {
  tank:      { spr: 'tank', turret: 'tankTurret', hp: 24, r: 15, score: 200, credits: 30, size: 22, sh: 3, turn: 1.6, wreck: 18 },
  truck:     { spr: 'truck', hp: 3, r: 11, score: 80, credits: 12, size: 16, sh: 3, wreck: 14 },
  aa:        { spr: 'aaBase', turret: 'aaTurret', hp: 9, r: 16, score: 250, credits: 35, size: 20, sh: 2, turn: 3.2 },
  bunker:    { spr: 'bunker', turret: 'aaTurret', hp: 15, r: 19, score: 300, credits: 45, size: 26, sh: 4, turn: 2.4 },
  sam:       { spr: 'samBase', turret: 'samLauncher', hp: 10, r: 17, score: 350, credits: 50, size: 22, sh: 2, turn: 2.0 },
  fuel:      { spr: 'fuel', hp: 5, r: 15, score: 120, credits: 20, size: 36, sh: 5, chain: 52 },
  warehouse: { spr: 'warehouse', hp: 18, rect: [35, 23], score: 300, credits: 45, size: 36, sh: 6 },
  hangar:    { spr: 'hangar', hp: 26, rect: [43, 31], score: 500, credits: 80, size: 44, sh: 7 },
  jet:       { spr: 'dart', hp: 4, r: 16, score: 150, credits: 25, size: 22, sh: 2, wreck: 16 },
  tower:     { spr: 'tower', hp: 22, r: 16, score: 600, credits: 90, size: 30, sh: 9 },
  radar:     { spr: 'radarBase', hp: 12, r: 17, score: 400, credits: 60, size: 26, sh: 3, dish: true },
  boat:      { spr: 'boat', turret: 'aaTurret', hp: 6, r: 13, score: 150, credits: 25, size: 22, sh: 0, turn: 2.6, water: true, tOff: -13 },
  destroyer: { spr: 'destroyer', hp: 160, rect: [28, 128], score: 2000, credits: 300, size: 60, sh: 0, water: true },
  dturret:   { spr: null, turret: 'navalTurret', hp: 100, r: 14, score: 250, credits: 35, size: 22, turn: 1.6, water: true },
  daa:       { spr: null, turret: 'aaTurret', hp: 6, r: 10, score: 150, credits: 20, size: 16, turn: 3.2, water: true },
  // Kessel units (Operation Anvil). ml: muzzle distance from the turret pivot
  htank:     { spr: 'htank', turret: 'htankTurret', hp: 90, r: 19, score: 600, credits: 90, size: 30, sh: 3, turn: 1.1, wreck: 22, ml: 26 },
  flak:      { spr: 'flak', turret: 'flakTurret', hp: 30, r: 15, score: 300, credits: 45, size: 22, sh: 3, turn: 3.0, wreck: 18 },
  ftower:    { spr: 'ftower', turret: 'flakTurret', hp: 50, rect: [21, 21], score: 500, credits: 70, size: 32, sh: 6, turn: 3.0 },
  boxcar:    { spr: 'boxcar', hp: 22, rect: [12, 33], score: 150, credits: 20, size: 26, sh: 2, wreck: 22 },
  tankcar:   { spr: 'tankcar', hp: 16, rect: [11, 31], score: 150, credits: 20, size: 30, sh: 2, wreck: 22, chain: 64 },
  flatcar:   { spr: 'flatcar', hp: 26, rect: [12, 33], score: 250, credits: 35, size: 26, sh: 2, wreck: 22 },
  shed:      { spr: 'shed', hp: 70, rect: [42, 36], score: 800, credits: 120, size: 44, sh: 7 },
  wtower:    { spr: 'wtower', hp: 24, r: 15, score: 300, credits: 40, size: 26, sh: 9 },
  // the Juggernaut armored train: engine plus three weapon cars
  loco:      { spr: 'loco', hp: 300, rect: [16, 57], score: 5000, credits: 800, size: 50, sh: 3 },
  gcar:      { spr: 'gunCar', turret: 'trainCannon', hp: 250, rect: [15, 42], score: 1200, credits: 150, size: 36, sh: 3, turn: 1.8, ml: 24 },
  mcar:      { spr: 'missileCar', turret: 'samLauncher', hp: 200, rect: [15, 42], score: 1200, credits: 150, size: 36, sh: 3, turn: 2.0 },
  fcar:      { spr: 'flakCar', turret: 'flakTurret', hp: 220, rect: [15, 42], score: 1200, credits: 150, size: 36, sh: 3, turn: 3.0 },
  // Vossberg industry (Operation Crucible). chain: radius that sets the
  // neighbours off, chainDmg: how hard (default 6). stack: chimney mouths
  // (sprite offsets) that smoke, or steam for the cooling towers.
  gasometer: { spr: 'gasometer', hp: 60, r: 34, score: 900, credits: 130, size: 62, sh: 8, chain: 150, chainDmg: 70 },
  gastank:   { spr: 'gastank', hp: 8, r: 13, score: 150, credits: 20, size: 30, sh: 4, chain: 75, chainDmg: 16 },
  furnace:   { spr: 'furnace', hp: 55, r: 24, score: 900, credits: 130, size: 46, sh: 10, chain: 105, chainDmg: 60, stack: [[0, -13]], stackRate: 5 },
  factory:   { spr: 'factory', hp: 50, rect: [44, 30], score: 700, credits: 100, size: 46, sh: 7, chain: 105, chainDmg: 60, stack: [[-37, -34], [-37, -21]], stackRate: 4 },
  turbine:   { spr: 'turbine', hp: 70, rect: [46, 26], score: 900, credits: 130, size: 48, sh: 7, chain: 105, chainDmg: 60, stack: [[38, -26]], stackRate: 3 },
  cooling:   { spr: 'cooling', hp: 85, r: 36, score: 1000, credits: 150, size: 56, sh: 10, chain: 110, chainDmg: 90, steam: true, stack: [[0, -4]], stackRate: 6 },
  xformer:   { spr: 'xformer', hp: 10, r: 11, score: 200, credits: 25, size: 22, sh: 3, chain: 72, chainDmg: 14, spark: true },
};

// The destroyer Vigil: steams into view, then holds station ahead of the
// player (the scroll slows right down) until it is sunk or makes its escape.
const VIGIL_HOLD_Y = 250, VIGIL_HOLD_TIME = 50;

function updateVigil(o, dt) {
  const G = Game;
  // her armoured deck shrugs off gunfire until the three main guns are gone
  const guns = G.ground.reduce((n, g) => n + (g.parent === o && g.kind === 'dturret' && !g.dead ? 1 : 0), 0);
  if (o.guns > 0 && guns === 0 && G.state === 'play') G.say('control', 'Her main guns are silent! Now put her on the bottom, Kestrel!', 'tip');
  o.guns = guns;
  if (o.vstate === 'approach') {
    o.d += 12 * dt;
    if (groundY(o.d) >= VIGIL_HOLD_Y && !G.setPiece) {
      o.vstate = 'hold'; o.holdT = 0; o.misT = 5; o.x0 = o.x;
      G.startSetPiece(o);
    }
  } else if (o.vstate === 'hold') {
    o.holdT += dt;
    o.d = G.rcam + (H - VIGIL_HOLD_Y);
    o.x = o.x0 + 58 * Math.sin(o.holdT * 0.3);
    o.misT -= dt;
    if (o.misT <= 0 && G.player.alive && G.state === 'play') {
      o.misT = rand(6.5, 7.5) / G.diff;
      for (const s of [-1, 1]) launchMissile(o.x + s * 12, groundY(o.d) + 30, Math.PI + s * 0.55);
    }
    if (o.holdT > VIGIL_HOLD_TIME) { o.vstate = 'escape'; o.esc = 20; G.endSetPiece('escaped'); }
  } else if (o.vstate === 'escape') {
    o.esc = Math.min(180, o.esc + 70 * dt);
    o.d += o.esc * dt;
    if (groundY(o.d) < -180) { o.dead = true; o.gone = true; return; }
  }
  o.sx = o.x; o.sy = groundY(o.d);
  wake(o, 136, 1);
  if (chance(dt * 5)) smokePuff(o.sx, o.sy + 36, rand(6, 9), { layer: 'low', alpha: 0.35 });
}

function makeGround(kind, x, d, opts = {}) {
  const def = GROUND_TYPES[kind];
  const o = Object.assign({
    kind, def, x, d, x0: x, hp: def.hp, rot: 0, trot: Math.PI, fireT: rand(0.6, 2.0),
    flash: 0, t: 0, active: false, dead: false, sx: x, sy: -999, muzzle: 0, burst: 0, burstT: 0,
  }, opts);
  ngpMaybeElite(o, kind, opts);   // (NG+: some come in Falcon Wing colours)
  return o;
}

function updateGround(o, dt) {
  const def = o.def;
  if (o.parent) {
    if (o.parent.gone) { o.dead = true; o.gone = true; return; }
    if (o.parent.dead || o.parent.sinking !== undefined) { killGround(o, true); return; }
    if (o.rail) {   // a train car: follows the engine along the track
      o.d = o.parent.d + o.offD; o.x = Game.map.railX(o.d); o.rot = Game.map.railRot(o.d);
    } else { o.x = o.parent.x + (o.offX || 0); o.d = o.parent.d + o.offD; }
  }
  o.sy = groundY(o.d); o.sx = o.x;
  if (!o.active) {
    if (o.sy > -160) o.active = true; else return;
  }
  if (o.sy > H + 170) { o.dead = true; o.gone = true; return; }
  o.t += dt; o.flash -= dt; o.muzzle -= dt;

  if (o.sinking !== undefined) { updateSinking(o, dt); return; }
  if (def.stack && chance(dt * def.stackRate)) {
    const [ox, oy] = pick(def.stack), c = Math.cos(o.rot), s = Math.sin(o.rot);
    const x = o.sx + ox * c - oy * s, y = o.sy + ox * s + oy * c;
    if (y > -30 && y < H + 30) {
      if (def.steam) smokePuff(x + rand(-12, 12), y + rand(-12, 12), rand(16, 24), { spr: SPR.steam, alpha: 0.28, vy: -4, life: rand(1.6, 2.6) });
      else smokePuff(x, y, rand(6, 10), { alpha: 0.5 });
    }
  }

  // movement
  if (o.road) {
    // on a map whose road can run steeply across the screen, speed is along the road
    o.d += o.dir * o.speed * dt / (Game.map.roadArc ? Math.hypot(1, Game.map.roadDX(o.d)) : 1);
    o.x = Game.map.roadX(o.d) + (o.lane || 0);
    o.rot = headingOf(Game.map.roadDX(o.d) * o.dir, -o.dir);
    o.sy = groundY(o.d); o.sx = o.x;
    if (chance(dt * 6)) FX.add({ kind: 'smoke', x: o.sx - dirX(o.rot) * 16, y: o.sy - dirY(o.rot) * 16, size: 3, grow: 10, life: 0.8, alpha: 0.25, ground: true, layer: 'ground' });
  } else if (o.kind === 'boat') {
    // patrol boats steam north; moored gunboats just swing on their anchor
    o.d += (o.moored ? 0 : 20) * dt;
    const nx = o.x0 + (o.moored ? 7 : 34) * Math.sin(o.t * (o.moored ? 0.3 : 0.5) + o.x0);
    o.rot = headingOf((nx - o.x) / dt, o.moored ? -14 : -20);
    o.x = nx; o.sx = o.x; o.sy = groundY(o.d);
    wake(o, 26, o.moored ? 0.15 : 0.5);
  } else if (o.kind === 'destroyer') {
    updateVigil(o, dt);
    if (o.dead) return;
  } else if (o.kind === 'loco') {
    updateTrain(o, dt);
    if (o.dead) return;
  }
  if (o.elite) ngpEliteTick(o, dt, true);
  // mission-specific units bring their own behaviour (and may skip the rest)
  if (def.update) { if (def.update(o, dt) === false || o.dead) return; }

  // turret aim + fire
  const p = Game.player;
  if (def.turret) {
    const tx = o.sx + (def.tOff ? -dirX(o.rot) * def.tOff : 0), ty = o.sy + (def.tOff ? -dirY(o.rot) * def.tOff : 0);
    o.tx = tx; o.ty = ty;
    const aim = headingOf(p.x - tx, p.y - ty);
    o.trot = turnToward(o.trot, aim, def.turn * dt);
    // ground guns only engage targets ahead of them (no point-blank shots from
    // behind); the Vigil's guns cover every direction once she holds station
    const ahead = o.sy < p.y - 50 || (o.anyDir && o.parent && o.parent.vstate === 'hold' && dist2(p.x, p.y, tx, ty) > 110 * 110);
    if (o.parent && o.parent.vstate === 'wreck') return;
    const canFire = p.alive && o.sy > 30 && o.sy < H - 140 && ahead && Game.state === 'play' && !bossGated(o);
    if (canFire) { if (def.fire) def.fire(o, dt, aim); else fireGround(o, dt, aim); }
  }
  if (def.dish) o.dishRot = (o.dishRot || 0) + dt * 1.6;
}

function fireGround(o, dt, aim) {
  const diff = Game.diff;
  const aligned = Math.abs(angleDiff(o.trot, aim)) < 0.22;
  const ml = o.def.ml || 16, bx = o.tx + dirX(o.trot) * ml, by = o.ty + dirY(o.trot) * ml;
  o.fireT -= dt * (Game.lit > 0 ? LIT_FIRE : 1);   // a searchlight on you speeds them up
  switch (o.kind) {
    case 'tank':
      if (o.fireT <= 0 && aligned) {
        o.fireT = rand(2.4, 3.6) / diff; o.muzzle = 0.08;
        eShot(bx, by, o.trot, 170, SPR.bRed, 10, 6);
        Sfx.cannon();
      }
      break;
    case 'aa': case 'boat': case 'daa':
      if (o.burst > 0) {
        o.burstT -= dt;
        if (o.burstT <= 0) {
          o.burst--; o.burstT = 0.1; o.muzzle = 0.05;
          eShot(bx, by, o.trot + rand(-0.05, 0.05), o.kind === 'boat' ? 220 : 250, SPR.bOrange, 5);
          Sfx.eshot();
        }
      } else if (o.fireT <= 0 && aligned) {
        o.burst = o.kind === 'boat' ? 2 : o.kind === 'daa' ? 4 : 3; o.burstT = 0;
        o.fireT = rand(2.0, 3.0) / diff;
      }
      break;
    case 'bunker':
      if (o.fireT <= 0 && aligned) {
        o.fireT = rand(2.4, 3.0) / diff; o.muzzle = 0.08;
        eFan(bx, by, o.trot, 3, 0.5, 180, SPR.bPink, 6);
        Sfx.eshot();
      }
      break;
    case 'sam':
      if (o.fireT <= 0 && aligned && o.sy < H * 0.62) {
        o.fireT = rand(4.2, 5.6) / diff; o.muzzle = 0.15;
        launchMissile(bx, by, o.trot);
      }
      break;
    case 'wtank':   // the warded tank carries the heavy tank's gun
    case 'htank':
      // two heavy shells in quick succession
      if (o.burst > 0) {
        o.burstT -= dt;
        if (o.burstT <= 0) {
          o.burst--; o.burstT = 0.24; o.muzzle = 0.1;
          eShot(bx, by, o.trot, 185, SPR.bRed, 8, 6.5);
          Sfx.cannon();
        }
      } else if (o.fireT <= 0 && aligned) {
        o.burst = 2; o.burstT = 0;
        o.fireT = rand(3.6, 4.6) / diff;
      }
      break;
    case 'flak': case 'ftower': case 'fcar':
      // quad flak: a fast, slightly scattered burst
      if (o.burst > 0) {
        o.burstT -= dt;
        if (o.burstT <= 0) {
          o.burst--; o.burstT = 0.08; o.muzzle = 0.05;
          eShot(bx, by, o.trot + rand(-0.09, 0.09), 260, SPR.bOrange, 5);
          Sfx.eshot();
        }
      } else if (o.fireT <= 0 && aligned) {
        o.burst = o.kind === 'fcar' ? 8 : o.kind === 'ftower' ? 5 : 4; o.burstT = 0;
        o.fireT = (o.kind === 'flak' ? rand(2.2, 3.0) : o.kind === 'ftower' ? rand(2.3, 2.9) : rand(1.1, 1.5)) / diff;
      }
      break;
    case 'mcar':
      // a ripple of six seekers fanned around the aim
      if (o.fireT <= 0 && aligned) {
        o.fireT = rand(5.2, 6.4) / diff / ngpMslR('mcar'); o.muzzle = 0.15;
        for (const a of ngpSpread([-1.1, -0.65, -0.22, 0.22, 0.65, 1.1], 'mcar')) launchMissile(o.tx + a * 6, o.ty, o.trot + a);
      }
      break;
    case 'gcar':
      // four aimed twin-barrel salvos of heavy shells
      if (o.burst > 0) {
        o.burstT -= dt;
        if (o.burstT <= 0) {
          o.burst--; o.burstT = 0.2; o.muzzle = 0.08;
          for (const s of [-1, 1]) {
            const ox = Math.cos(o.trot) * 3.6 * s, oy = Math.sin(o.trot) * 3.6 * s;
            eShot(bx + ox, by + oy, aim + rand(-0.04, 0.04), 195, SPR.bRed, 6, 6);
          }
          Sfx.cannon();
        }
      } else if (o.fireT <= 0 && aligned) {
        o.burst = 4; o.burstT = 0;
        o.fireT = rand(1.4, 1.8) / diff;
      }
      break;
    case 'dturret':
      // three aimed twin-barrel salvos
      if (o.burst > 0) {
        o.burstT -= dt;
        if (o.burstT <= 0) {
          o.burst--; o.burstT = 0.2; o.muzzle = 0.08;
          for (const s of [-1, 1]) {
            const ox = Math.cos(o.trot) * 3.2 * s, oy = Math.sin(o.trot) * 3.2 * s;
            eShot(bx + ox, by + oy, aim + rand(-0.04, 0.04), 190, SPR.bRed, 7, 6);
          }
          Sfx.cannon();
        }
      } else if (o.fireT <= 0 && aligned) {
        o.burst = 3; o.burstT = 0;
        o.fireT = rand(2.2, 2.8) / diff;
      }
      break;
  }
}

// (as many a second at any frame rate: at 144 Hz a per-frame wake would fill
// the effects list and leave no room for explosions)
function wake(o, len, k) {
  // (fewer, fatter puffs than it once had: a fleet's wakes stay inside the ground budget)
  if (!chance(k * 0.45 * (Game.dt || 1 / 60) * 60)) return;
  const bx = o.sx + dirX(o.rot) * len * 0.92, by = o.sy + dirY(o.rot) * len * 0.92;
  for (const s of [-1, 1]) {
    FX.add({ kind: 'smoke', spr: SPR.steam, x: bx, y: by, vx: s * rand(18, 30) * k + rand(-4, 4), vy: 10, size: 3.6 * k + 2.4, grow: 8 * k, life: 2.6, alpha: 0.5, ground: true, layer: 'ground' });
  }
  FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx - dirX(o.rot) * len + rand(-4, 4) * k, y: o.sy - dirY(o.rot) * len, vx: rand(-8, 8) * k, size: 3.6 * k + 2.4, grow: 6 * k + 2, life: 2.6, alpha: 0.3, ground: true, layer: 'ground' });
}

function updateSinking(o, dt) {
  o.sinking -= dt;
  const big = o.kind === 'destroyer' || o.def.bigShip, hx = o.def.rect ? o.def.rect[0] * 0.8 : 14, hy = o.def.rect ? o.def.rect[1] * 0.85 : 20;
  // a big ship goes down with a few blasts along the hull, most of them heard only as part of the first
  if (big && chance(dt * 2.6)) {
    explosion(o.sx + rand(-hx, hx), o.sy + rand(-hy, hy), rand(16, 28), { ground: true, quiet: !chance(0.3) });
  }
  if (chance(dt * (big ? 20 : 8))) smokePuff(o.sx + rand(-hx, hx), o.sy + rand(-hy, hy), rand(8, 14), { alpha: 0.5 });
  if (o.sinking <= 0) {
    o.dead = true;
    Terrain.decal(o.x, o.d, Math.max(40, hy + 20), decalSlick(big ? hy * 0.9 : 26));
  }
}

function drawGround(ctx, o) {
  if (o.elite && !o.dead) { Render.elite = true; drawGroundBody(ctx, o); Render.elite = false; } else drawGroundBody(ctx, o);
}
function drawGroundBody(ctx, o) {
  const def = o.def;
  if (o.sy < -160 || o.sy > H + 170) return;
  const sink = o.sinking !== undefined ? clamp(o.sinking / 2.6, 0, 1) : 1;
  if (def.spr) {
    const s = SPR[def.spr];
    if (s.model) { if (sink === 1 && s.get(o.rot).cast) drawSpr(ctx, s, o.sx, o.sy, o.rot, 1, 1, 1, 'cast'); }
    else if (def.sh) drawSpr(ctx, s, o.sx + def.sh, o.sy + def.sh * 1.2, o.rot, 1, 0.34, 1, 'shadow');
    if (sink < 1) {
      drawSpr(ctx, s, o.sx, o.sy, o.rot, 1, 0.25 + 0.75 * sink);
      drawSpr(ctx, s, o.sx, o.sy, o.rot, 1, (1 - sink) * 0.65, 1, 'dark');
    } else {
      drawSpr(ctx, s, o.sx, o.sy, o.rot);
      if (o.flash > 0) drawSpr(ctx, s, o.sx, o.sy, o.rot, 1, def.rect ? 0.25 : 0.6, 1, 'white');
    }
  }
  if (def.turret && sink === 1) {
    const ts = SPR[def.turret];
    const tx = o.tx !== undefined ? o.tx : o.sx, ty = o.ty !== undefined ? o.ty : o.sy;
    drawSpr(ctx, ts, tx + 2, ty + 3, o.trot, 1, 0.3, 1, 'shadow');
    drawSpr(ctx, ts, tx, ty, o.trot);
    if (o.flash > 0) drawSpr(ctx, ts, tx, ty, o.trot, 1, 0.65, 1, 'white');
    if (o.muzzle > 0) {
      const mx = tx + dirX(o.trot) * ts.h * 0.48, my = ty + dirY(o.trot) * ts.h * 0.48;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, mx - 9, my - 9, 18, 18);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  if (def.draw && sink === 1) def.draw(ctx, o);
  if (o.wardMax && sink === 1) drawWard(ctx, o);
  if (def.dish) {
    drawSpr(ctx, SPR.radarDish, o.sx + 6, o.sy + 7, o.dishRot || 0, 1, 0.3, 1, 'shadow');
    drawSpr(ctx, SPR.radarDish, o.sx, o.sy - 2, o.dishRot || 0);
  }
}

// Armored decks: the Vigil until her guns are gone, and anything a mission
// marks with `deck` (rounds and bombs skip off it).
const deckArmored = o => (o.kind === 'destroyer' && o.guns > 0) || !!o.deck || !!o.shield || bossGated(o);

function hitGround(o, x, y) {
  if (o.dead || !o.active || o.sinking !== undefined || o.sy < 0 || o.sy > H || o.vstate === 'wreck') return false;
  if (deckArmored(o)) return false;   // rounds skip off the deck
  if (o.def.rect) {
    const [hx, hy] = o.def.rect;
    return Math.abs(x - o.sx) < hx && Math.abs(y - o.sy) < hy;
  }
  const r = o.def.r + 2;
  return dist2(x, y, o.sx, o.sy) < r * r;
}

// silent: no pay, kill count or objective credit. bare: no kill hook (cargo
// drops and the like) and no chain reaction either
function killGround(o, silent = false, bare = false) {
  if (o.dead || o.sinking !== undefined) return;
  const def = o.def;
  if (!silent) {
    const k = o.elite ? NGP.ELITE_PAY : 1;
    Game.reward(o.sx, o.sy, def.score * k, def.credits * k);
    Game.stats.groundKills++;
    Codex.kill(o.kind, !!o.elite);
    if (o.tag) Game.objectiveHit(o.tag);
  }
  if (!bare && def.onKill && def.onKill(o) === false) return;
  if (def.water) {
    explosion(o.sx, o.sy, def.size, { ground: true });
    if (o.kind === 'destroyer') {
      o.sinking = 2.8;
      Game.shake(14);
      Game.endSetPiece('sunk');
    } else if (o.kind === 'boat' || def.sink) {
      o.sinking = def.sink || 1.4;
    } else {
      o.dead = true;
    }
    return;
  }
  o.dead = true;
  explosion(o.sx, o.sy, def.size, { ground: true });
  if (def.rect && def.size >= 26) explosion(o.sx + rand(-8, 8), o.sy + rand(-def.rect[1], def.rect[1]) * 0.6, def.size * 0.7, { ground: true });
  if (def.wreck) Terrain.decal(o.x, o.d, Math.max(30, def.rect ? def.rect[1] + 8 : 0), decalWreck(SPR[def.spr], o.rot, def.wreck, SPR[def.turret], o.trot));
  else if (def.rect) Terrain.decal(o.x, o.d, def.rect[0] + 20, decalRubble(def.rect[0], def.rect[1]));
  else Terrain.decal(o.x, o.d, def.size + 10, decalCrater(def.size * 0.9));
  Game.smokers.push({ x: o.x, d: o.d, t: rand(4, 8), rate: def.size > 30 ? 0.06 : 0.12, size: def.size * 0.35, cd: 0 });
  if (def.chain && !bare) {
    explosion(o.sx + rand(-10, 10), o.sy + rand(-10, 10), 30, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowO, x: o.sx, y: o.sy, size: 60 + def.chain * 0.4, grow: 40 + def.chain * 0.5, life: 0.5, alpha: 0.7, ground: true, layer: 'low' });
    if (def.size >= 56) {
      // a gas holder or a cooling tower: a fireball that rolls outwards
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + rand(-0.3, 0.3), r = rand(26, 46);
        Game.later(0.05 + k * 0.04, () => explosion(o.sx + Math.cos(a) * r, o.sy + Math.sin(a) * r, rand(26, 38), { ground: true }));
      }
      Game.whiteout = Math.max(Game.whiteout, 0.25);
      Game.shake(14);
    }
    if (def.spark) {
      for (let k = 0; k < 12; k++) {
        const a = rand(0, TAU), sp = rand(120, 300);
        FX.add({ kind: 'spark', x: o.sx, y: o.sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, life: rand(0.3, 0.6), size: 1.6, color: '#8fb8c9', ground: true, layer: 'low' });
      }
      FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 30, grow: 50, life: 0.2, alpha: 0.9, ground: true, layer: 'low' });
    }
    // the blast reaches the neighbours a beat later, nearest first
    const dmg = def.chainDmg || 6;
    for (const g of Game.ground) {
      if (g === o || g.dead || !g.active) continue;
      const dd = dist2(g.x, g.d, o.x, o.d);
      if (dd < def.chain * def.chain) Game.later(0.12 + Math.sqrt(dd) / 500, () => damageGround(g, dmg));
    }
  }
  if (!silent && !Game.noPay && chance(0.08)) spawnPickup('credits', o.sx, o.sy);
}

function damageGround(o, dmg) {
  if (o.dead || o.sinking !== undefined || o.armored || o.shield || bossGated(o)) return;
  if (rackHit() && isBossPart(o)) return onBoss(dmg, k => damageGround(o, k));
  // dug in deep (Overture's river line): rounds and rockets do only part of their damage
  if (o.dug) dmg *= o.dug;
  // a ward (Act IV) soaks it up first
  if (o.ward > 0) { dmg = absorbWard(o, dmg); if (dmg <= 0) return; }
  if (Game.dealt) Game.dealt(Math.min(dmg, Math.max(0, o.hp - (o.hpFloor || 0))));
  o.hp -= dmg; o.flash = 0.05;
  if (o.hpFloor !== undefined && o.hp < o.hpFloor) o.hp = o.hpFloor;   // (held up for a scripted moment)
  if (o.hp <= 0) { if (o.kind === 'loco') trainWrecked(o); else killGround(o); }
}

function decalRubble(hx, hy) {
  const crater = decalCrater(Math.max(hx, hy) * 0.9);
  return (g, x, y) => {
    crater(g, x, y);
    g.fillStyle = 'rgba(40,36,30,0.75)';
    g.fillRect(x - hx * 0.9, y - hy * 0.9, hx * 1.8, hy * 1.8);
    g.strokeStyle = 'rgba(15,12,8,0.8)'; g.lineWidth = 1.2;
    g.strokeRect(x - hx, y - hy, hx * 2, hy * 2);
    g.fillStyle = 'rgba(110,104,92,0.7)';
    for (let i = 0; i < hx * 0.8; i++) g.fillRect(x + rand(-hx, hx), y + rand(-hy, hy), rand(2, 5), rand(2, 4));
  };
}

// ============================== BOSS =======================================

// tuned for the fixed hangar guns (25-36 dps) rather than stacked gun pickups
let BOSS_HP = 620, BOSS_TURRET_HP = 70;   // (let: NG+ scales them, ngp.js)

function spawnBoss() {
  Game.boss = {
    x: W / 2, y: -150, t: 0, state: 'enter', hp: BOSS_HP, maxHp: BOSS_HP, flash: 0,
    turrets: [-92, 92].map(ox => ({ ox, oy: 12, hp: BOSS_TURRET_HP, rot: Math.PI, fireT: rand(1.5, 2.5), burst: 0, burstT: 0, alive: true, flash: 0, muzzle: 0 })),
    patIndex: 0, patT: 2.5, patRun: null, dyingT: 0, smokeT: 0,
  };
}

function bossPhase2(b) { return b.hp < b.maxHp * 0.5 || b.turrets.every(t => !t.alive); }

// A mission can bring its own boss: `impl` supplies update, hit, damage,
// draw, shadow and aims (seeker targets) in place of the Leviathan's.
function updateBoss(b, dt) {
  if (b.impl) { b.impl.update(b, dt); return; }
  b.t += dt; b.flash -= dt;
  if (b.state === 'enter') {
    const u = clamp(b.t / 4, 0, 1);
    b.y = lerp(-150, 170, easeOutCubic(u));
    if (u >= 1) { b.state = 'fight'; b.t = 0; }
  } else if (b.state === 'fight') {
    // the sway's phase is accumulated, so speeding up never jumps her sideways
    b.sway = (b.sway || 0) + dt * 0.42 * (bossPhase2(b) ? 1.35 : 1);
    b.x = W / 2 + 150 * Math.sin(b.sway);
    b.y = 170 + 24 * Math.sin(b.t * 0.8);
  } else if (b.state === 'dying') {
    b.dyingT -= dt;
    b.y += 18 * dt;
    if (chance(dt * 14)) explosion(b.x + rand(-130, 130), b.y + rand(-60, 60), rand(18, 40));
    if (b.dyingT <= 0) {
      for (let i = 0; i < 6; i++) explosion(b.x + rand(-120, 120), b.y + rand(-50, 50), rand(40, 70));
      explosion(b.x, b.y, 130);
      Game.whiteout = 1;
      Game.shake(24);
      Game.boss = null;
      Game.onBossKilled();
    }
    return;
  }

  const p = Game.player;
  const ph2 = bossPhase2(b);
  const diff = Game.diff * (ph2 ? 1.25 : 1);

  // engine damage smoke when hurt
  if (b.hp < b.maxHp * 0.6) {
    b.smokeT -= dt;
    if (b.smokeT <= 0) {
      b.smokeT = b.hp < b.maxHp * 0.3 ? 0.04 : 0.09;
      const ex = b.x + pick([-118, -62, 62, 118]);
      smokePuff(ex, b.y - 20, rand(8, 14), { ground: false, layer: 'low', vy: -40, alpha: 0.5 });
    }
  }

  // wing turrets
  for (const t of b.turrets) {
    if (!t.alive) {
      if (chance(dt * 12)) smokePuff(b.x + t.ox + rand(-4, 4), b.y + t.oy, rand(4, 8), { ground: false, layer: 'high', vy: -30, alpha: 0.4, life: 0.8 });
      continue;
    }
    t.flash -= dt; t.muzzle -= dt;
    const tx = b.x + t.ox, ty = b.y + t.oy;
    const aim = headingOf(p.x - tx, p.y - ty);
    t.rot = turnToward(t.rot, aim, 2.2 * dt);
    if (b.state !== 'fight' || !p.alive) continue;
    if (t.burst > 0) {
      t.burstT -= dt;
      if (t.burstT <= 0) {
        t.burst--; t.burstT = 0.12; t.muzzle = 0.06;
        eShot(tx + dirX(t.rot) * 22, ty + dirY(t.rot) * 22, t.rot, 245, SPR.bOrange, 6);
        Sfx.eshot();
      }
    } else {
      t.fireT -= dt;
      if (t.fireT <= 0) { t.burst = 3; t.burstT = 0; t.fireT = rand(1.6, 2.2) / diff; }
    }
  }
  if (b.state !== 'fight' || !p.alive) return;

  // core attack patterns
  const cx = b.x, cy = b.y + 40;
  if (b.patRun) {
    const r = b.patRun;
    r.t += dt; r.cd -= dt;
    if (r.cd <= 0) {
      r.n++;
      switch (r.kind) {
        case 'fan':
          eFan(cx, cy, aimFrom(cx, cy), ph2 ? 9 : 7, ph2 ? 1.2 : 0.95, 190, SPR.bPink, 7);
          r.cd = 0.5; Sfx.eshot();
          if (r.n >= 3) b.patRun = null;
          break;
        case 'ring': {
          const n = ph2 ? 22 : 18, off = r.n * 0.17;
          for (let i = 0; i < n; i++) eShot(cx, cy, off + (i / n) * TAU, 145, SPR.bViolet, 7);
          r.cd = 0.55; Sfx.cannon();
          if (r.n >= (ph2 ? 3 : 2)) b.patRun = null;
          break;
        }
        case 'spiral':
          r.a = (r.a || 0) + 0.31;
          for (let k = 0; k < (ph2 ? 3 : 2); k++) eShot(cx, cy, r.a + (k * TAU) / (ph2 ? 3 : 2), 165, SPR.bViolet, 6);
          r.cd = 0.075;
          if (r.n % 4 === 0) Sfx.eshot();
          if (r.t > 2.6) b.patRun = null;
          break;
        case 'missiles':
          for (const ox of [-118, 118]) launchMissile(b.x + ox, b.y + 30, Math.PI + Math.sign(ox) * 0.6);
          r.cd = 0.9;
          if (r.n >= 2) b.patRun = null;
          break;
      }
      if (!b.patRun) b.patT = (ph2 ? 0.9 : 1.4);
    }
  } else {
    b.patT -= dt;
    if (b.patT <= 0) {
      const cycle = ph2 ? ['fan', 'spiral', 'missiles', 'ring', 'fan', 'spiral'] : ['fan', 'ring', 'spiral'];
      b.patRun = { kind: cycle[b.patIndex % cycle.length], t: 0, cd: 0, n: 0 };
      b.patIndex++;
    }
  }
}

function hitBoss(b, x, y, dmg) {
  if (!Game.bossOn) return false;   // still moving into position: rounds pass by
  if (rackHit()) return onBoss(dmg, k => hitBoss(b, x, y, k));
  if (b.impl) return b.impl.hit(b, x, y, dmg);
  if (b.state === 'dying') return false;
  const dx = x - b.x, dy = y - b.y;
  for (const t of b.turrets) {
    if (!t.alive) continue;
    // Bullets climb ~16px a frame, so a plain circle let the wing armour in
    // front of the turret soak them. Any round in the turret's column, from
    // the wing's trailing edge up to the mount, counts as a turret hit.
    if (Math.abs(dx - t.ox) < 20 && dy > t.oy - 22 && dy < 40) {
      t.hp -= dmg; t.flash = 0.05;
      if (t.hp <= 0) {
        t.alive = false;
        explosion(b.x + t.ox, b.y + t.oy, 40);
        Game.reward(b.x + t.ox, b.y + t.oy, 1000, 150);
        if (b.turrets.every(tt => !tt.alive)) Game.say('tinker', "Both turrets are scrap! Now hit the core, Lead!", 'tip');
      }
      return true;
    }
  }
  if ((dx * dx) / (40 * 40) + (dy * dy) / (90 * 90) < 1) {
    damageBoss(b, dmg);
    return true;
  }
  if (Math.abs(dx) < 150 && dy > -22 + Math.max(0, Math.abs(dx) - 30) * 0.2 && dy < 34) {
    damageBoss(b, dmg * 0.3);
    Sfx.ping();
    return true;
  }
  return false;
}

function damageBoss(b, dmg) {
  if (!Game.bossOn) return;
  if (rackHit()) return onBoss(dmg, k => damageBoss(b, k));
  if (b.impl) { b.impl.damage(b, dmg); return; }
  if (b.state !== 'fight' && b.state !== 'enter') return;
  const wasPh2 = bossPhase2(b);
  b.hp -= dmg; b.flash = 0.04;
  if (!wasPh2 && bossPhase2(b)) Game.say('control', "It's venting fuel! Keep hammering it, Kestrel!", 'tip');
  if (b.hp <= 0) {
    b.hp = 0; b.state = 'dying'; b.dyingT = 2.6; b.patRun = null;
    Game.eBullets.length = 0;
    Game.reward(b.x, b.y, 10000, 1500);
    Game.objectiveHit('boss');
    Game.stats.airKills++;
  }
}

function drawBossShadow(ctx, b) {
  if (b.impl) { b.impl.shadow(ctx, b); return; }
  drawSpr(ctx, SPR.leviathan, b.x + 34, b.y + 52, 0, 0.86, 0.32, 1, 'shadow');
}
function drawBoss(ctx, b) {
  if (b.impl) { b.impl.draw(ctx, b); return; }
  const s = SPR.leviathan;
  // engine exhaust (rear = top since it faces down)
  ctx.globalCompositeOperation = 'lighter';
  for (const ox of [-118, -62, 62, 118]) {
    const fl = rand(0.8, 1.2);
    ctx.drawImage(SPR.glowO.img, b.x + ox - 10 * fl, b.y - 46 - 16 * fl, 20 * fl, 32 * fl);
    ctx.drawImage(SPR.glowY.img, b.x + ox - 5, b.y - 36 - 8 * fl, 10, 16 * fl);
  }
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, s, b.x, b.y);
  if (b.flash > 0) drawSpr(ctx, s, b.x, b.y, 0, 1, 0.16, 1, 'white');
  for (const t of b.turrets) {
    const tx = b.x + t.ox, ty = b.y + t.oy;
    if (!t.alive) {
      ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.arc(tx, ty, 13, 0, TAU); ctx.fill();
      ctx.fillStyle = '#5a2116'; ctx.beginPath(); ctx.arc(tx, ty, 6, 0, TAU); ctx.fill();
      continue;
    }
    drawSpr(ctx, SPR.bossTurret, tx, ty, t.rot);
    if (t.flash > 0) drawSpr(ctx, SPR.bossTurret, tx, ty, t.rot, 1, 0.7, 1, 'white');
    if (t.muzzle > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, tx + dirX(t.rot) * 25 - 10, ty + dirY(t.rot) * 25 - 10, 20, 20);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // charging glow of the main cannon
  if (b.patRun || b.state === 'fight') {
    const pulse = 0.5 + 0.5 * Math.sin(b.t * 8);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.4 * pulse;
    ctx.drawImage(SPR.glowR.img, b.x - 16, b.y + 24, 32, 32);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ============================== PICKUPS ====================================

// Weapons are fixed by the hangar loadout. Drops: repairs, credits, and ammo
// crates (from supply transports) that refill a third of a rack, rounded up.
// A payroll crate (from a gold-striped transport or hauler) is a big credit drop.
const PICKUPS = {
  repair: { color: '#8fbf5c', glow: 'glowB', label: '+' },
  credits: { color: '#e3c24e', glow: 'glowY', label: '¢' },
  payroll: { color: '#e3c24e', glow: 'glowY', label: '¢', spr: 'pk_credits' },
  ammoMain: { color: '#8fb8c9', glow: 'glowC', label: 'M' },
  ammoSpecial: { color: '#e08236', glow: 'glowO', label: 'B' },
};
const AMMO_REFILL = 0.33;
const PAYROLL = 500;

function spawnPickup(kind, x, y) {
  if (!PICKUPS[kind]) kind = 'credits';
  Game.pickups.push({ kind, x: clamp(x, 30, W - 30), y, t: 0, vy: -60 });
}

function updatePickups(dt) {
  const p = Game.player;
  const L = Game.pickups;
  for (let i = L.length - 1; i >= 0; i--) {
    const k = L[i];
    k.t += dt;
    k.vy = Math.min(55, k.vy + 120 * dt);
    k.y += k.vy * dt;
    if (p.alive) {
      // pickups drift to you once you're close (the magnet reaches farther)
      const d2 = dist2(k.x, k.y, p.x, p.y), reach = p.magnet || 120;
      if (d2 < reach * reach) {
        const d = Math.sqrt(d2) || 1, pull = (reach > 120 ? 520 : 380) * dt;
        k.x += (p.x - k.x) / d * pull; k.y += (p.y - k.y) / d * pull;
      }
      if (d2 < 28 * 28) { collectPickup(k); L.splice(i, 1); continue; }
    }
    if (k.y > H + 30) L.splice(i, 1);
  }
}

function collectPickup(k) {
  const p = Game.player;
  Sfx.pickup();
  if (k.kind === 'repair') {
    p.armor = Math.min(p.maxArmor, p.armor + 25);
    if (p.armor > p.maxArmor * 0.45) p.warned = false;
    wingRepair(20);
    if (Game.mission.onRepair) Game.mission.onRepair(Game, 20);
    scorePop(p.x, p.y - 40, 'ARMOR +25', '#8fbf5c');
  } else if (k.kind === 'ammoMain' || k.kind === 'ammoSpecial') {
    const rack = k.kind === 'ammoMain' ? p.main : p.special, max = rack.def.ammo;
    const got = Math.min(Math.ceil(max * AMMO_REFILL), max - rack.ammo);
    if (got > 0) {
      rack.ammo += got; rack.flashUntil = Game.t + 1.2;
      scorePop(p.x, p.y - 40, `+${got} ${rack.def.short}`, PICKUPS[k.kind].color);
    } else {
      Game.stats.credits += 50;
      scorePop(p.x, p.y - 40, 'RACK FULL +50 ¢', '#e3c24e');
    }
    callout('ammo');
  } else if (k.kind === 'payroll') {
    Game.stats.credits += PAYROLL;
    scorePop(p.x, p.y - 40, `PAYROLL +${PAYROLL} ¢`, '#e3c24e');
  } else {
    Game.stats.credits += 100;
    scorePop(p.x, p.y - 40, '+100 ¢', '#e3c24e');
  }
}

function drawPickups(ctx) {
  for (const k of Game.pickups) {
    const d = PICKUPS[k.kind];
    const bob = Math.round(Math.sin(k.t * 6) * 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(k.t * 8);
    ctx.drawImage(SPR[d.glow].img, k.x - 22, k.y + bob - 22, 44, 44);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR[d.spr || 'pk_' + k.kind], k.x, k.y + bob, k.t * 1.5);
    ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
    Font.draw(ctx, d.label, Math.round(k.x * PX) + 0.5, Math.round((k.y + bob) * PX) - 4, d.color, { align: 'center' });
    ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
  }
}
