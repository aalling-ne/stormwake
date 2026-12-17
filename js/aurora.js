'use strict';
// ---------------------------------------------------------------------------
// Operation Aurora (Act IV, mission 28): the end of Act IV. The test site on
// the Tann peninsula, where everything Aurora built was born.
//
// Up the neck of the peninsula past its batteries, over the labs and the
// prototype hangars, then the range. On the apron Gyrfalcon lifts off in the
// Mk1 and leaves north with it: the Bureau wants its one finished fighter
// kept whole. Down the range run the relays that feed the ring: every one
// you cut is charge the boss won't have.
// Boss: Aurora, a laser platform on a ring of rail 500 wide that runs right
// round you. Its lance locks onto a point and keeps burning through it while
// the carriage runs on, so the beam turns about where you were. At two
// thirds the counterweight across the ring lights up, and a bar of light
// links the two across the ring, turning with them. Near the end the whole
// ring discharges inward.
// ---------------------------------------------------------------------------

const AU = { BOSS: 10400, PAD: 6440 };
AU.RING_D = AU.BOSS + 430;     // the ring's centre sits at about y 450 once the ground stops
AU.GEN_END = AU.BOSS + 1700;
const AUR = {
  R: 250, HULL: 5400, GUN: 360, CTR: 780,   // (hull 6300 until missiles stopped hitting it: it is a ground target)
  P2: 0.66, P3: 0.3,
  W: [0.34, 0.46, 0.6],         // how fast it runs round the ring, by phase (rad/s)
  LANCE: { AIM: 1.3, LOCK: 0.35, FIRE: 1.8, HW: 9, TURN: 0.95, DMG: 10, EVERY: [2.8, 3.9, 2.3] },
  BAR: { CHARGE: 1.6, LIVE: 5.0, OFF: 2.8, HW: 7, DMG: 10 },
  DIS: [0, 3.6, 2.1], DIS_N: [0, 5, 7],   // the ring's discharges: how often, and from how many points
  RELAY: 0.02,                  // charge lost per relay cut
};

const AU_LAKES = [
  { x: -160, d: 3400, rx: 232, ry: 2500 },
  { x: 760, d: 3700, rx: 232, ry: 2600 },
];

function generateAurora(seed) {
  const m = act4Map(seed, {
    salt: 0xa0a0a028, end: AU.GEN_END,
    road: { x: 300, amp: 30, to: AU.RING_D - AUR.R - 30 },
    lakes: AU_LAKES,
    lots: [
      [3700, 4200, 320, 500, 'c'], [4250, 4750, 100, 270, 'c'], [4900, 5450, 320, 500, 'c'], [5350, 5800, 100, 260, 'c'],
      [AU.PAD - 90, AU.PAD + 90, 370, 530, 'c'],
    ],
    rocks: [[0, AU.BOSS - 500, 30, 20, 38]],
    craters: [[7600, AU.BOSS, 50]],
    houses: [[60, 900]],
    trees: { step: 58, dense: 0.24, skip: [[3600, 6000, 0.8], [AU.RING_D - 320, AU.GEN_END, 1]] },
  });
  return m;
}

// ---------------------------------------------------------------------------
// The labs, the hangars and the relays
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  aulab: { spr: 'auLab', hp: 110, rect: [52, 34], score: 1500, credits: 220, size: 60, sh: 5, wreck: 26 },
  auhangar: { spr: 'auHangar', hp: 140, rect: [60, 44], score: 1800, credits: 260, size: 68, sh: 6, wreck: 30 },
  aurelay: { spr: 'auRelay', hp: 34, r: 14, score: 500, credits: 90, size: 24, sh: 6, wreck: 14, spark: true },
});

function placeAurora(m, seed) {
  const { add, reserve, place, finish } = groundPlacer(m);
  const gun = (k, x, d, o) => place(k, x, d, Object.assign({ rot: Math.PI, trot: Math.PI }, o || {}));
  const bld = (k, x, d) => { add(k, x, d, { tag: 'labs' }); reserve(x, d, 36); };

  // --- the neck: batteries on both shores
  gun('aa', 150, 2450); gun('flak', 450, 2550);
  gun('lance', 120, 2800); gun('sam', 470, 2950);
  gun('wtank', 300, 3150, { road: true, dir: -1, speed: 10 });
  gun('flak', 170, 3350); gun('aa', 430, 3450); gun('lance', 460, 3600);
  // --- the labs and the prototype hangars
  bld('aulab', 380, 3820); bld('auhangar', 470, 4050);
  gun('aa', 210, 3900); add('aegis', 300, 4150, { rot: Math.PI }); reserve(300, 4150, 24);
  bld('auhangar', 150, 4400); bld('aulab', 220, 4620);
  gun('wtank', 420, 4500); gun('flak', 470, 4720);
  bld('aulab', 370, 5050); bld('auhangar', 460, 5300);
  gun('lance', 150, 5100); gun('sam', 230, 5250);
  bld('aulab', 170, 5480); bld('auhangar', 210, 5700);
  gun('aa', 450, 5600); gun('wtank', 330, 5800, { road: true, dir: -1, speed: 10 });
  // --- the apron: quiet, the relays begin, the pad where the Mk1 sits
  reserve(450, AU.PAD, 70);
  // --- the relays: two strings down the range to the ring
  let li = 0;
  for (const x of [130, 470]) {
    let k = 0;
    for (let d = 6400; d < AU.RING_D - AUR.R - 60; d += 680) {
      add('aurelay', x + (k % 2 ? 8 : -8), d, { tag: 'relays', line: li, li: k++ });
      reserve(x, d, 20);
    }
    li++;
  }
  // --- the range
  gun('flak', 260, 8500); gun('lance', 380, 8650);
  gun('aa', 200, 8950); gun('wtank', 400, 9050);
  gun('lance', 230, 9350); gun('sam', 370, 9500); gun('flak', 300, 9700);
  add('aegis', 230, 9850, { rot: Math.PI }); reserve(230, 9850, 24);
  gun('wtank', 360, 9900); gun('lance', 420, 10100); gun('aa', 180, 10150);
  return finish();
}

// ---------------------------------------------------------------------------
function auroraScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. This is Tann. Everything Aurora ever built came off this peninsula: the lances, the wards, the Mk1. We finish it today.");
  brief(40, 'sand', "The labs and the hangars are on the neck. Past them is the range, and the ring. That's where they test the big emitter. They named it after the programme: Aurora.");
  brief(50, 'tinker', "Last stop up north, Lead. Let's make it count.");
  wave(1300, { type: 'cross', left: true, n: 5 });
  wave(1700, { type: 'sabre', xs: [200, 400] });
  chat(2100, 'enemy', 'Tann control to all stations: enemy aircraft over the neck. Get the range staff into the shelters.');
  wave(2300, { type: 'kite', xs: [180, 420] });
  wave(2800, { type: 'swarm', n: 8, x: 420 });
  wave(3200, { type: 'uturn', left: false, n: 6 });
  wave(3600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(4000, { type: 'sabre', xs: [150, 300, 450] });
  wave(4400, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(4800, { type: 'kite', xs: [200, 400] });
  wave(5150, { type: 'cross', left: false, n: 6 });
  wave(5450, { type: 'swarm', n: 8, x: 200 });
  // a lull over the apron: the Mk1 leaves
  fn(5900, G => auMk1Out(G));
  wave(7700, { type: 'sabre', xs: [180, 420] });
  wave(8100, { type: 'kite', xs: [150, 450] });
  wave(8450, { type: 'swarm', n: 9, x: 300 });
  wave(8800, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(9150, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(9450, { type: 'cross', left: true, n: 6 });
  chat(9750, 'enemy', 'Tann control: bring Aurora to full charge. Clear the ring.');
  S.push({ d: AU.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const AURORA_OBJECTIVES = [
  { id: 'labs', label: 'Destroy the Aurora labs and hangars', bonus: 400, frac: 0.6 },
  { id: 'relays', label: "Cut the ring's power relays", bonus: 300, frac: 0.6 },
];
const AURORA_ZONES = [
  [0, 'Tann peninsula'], [1900, 'The neck'], [3600, 'The Aurora labs'], [5900, 'The test apron'], [7900, 'The range'], [AU.BOSS - 200, 'The ring'],
];

// ---------------------------------------------------------------------------
// The Mk1 leaves: up off its pad, a moment in the hover, then north
// ---------------------------------------------------------------------------
function auMk1Out(G) {
  if (G.flags.auMk1 || G.flags.bossAt) return;
  G.flags.auMk1 = true;
  const y = groundY(AU.PAD);
  if (y < -40 || y > H) return;
  spawnAir('ace', () => [450, y], {
    ai: auMk1OutAI, draw: mk1Draw, invuln: true, st: 0, duel: true, state: 'lift', vx: 0, vy: 0, rot: Math.PI * 1.5, bank: 0,
    trailT: 0, shadowOff: [4, 6], ghosts: [], beam: null, lift: 0,
    def: Object.assign({}, AIR_TYPES.ace),
  });
  G.say('tinker', "Lead, something's lifting off the far pad. VTOL... It's the Mk1!", 'brief');
  G.say('ace', "Not today, Kestrel. They've ordered me north with it before you burn the rest. Go on, burn it all. I won't miss this place.", 'brief');
  G.say('varga', "Let him go, Kestrel. The ring is the target.", 'brief');
  G.say('sand', "If he's taking it out, it's the only one they have. Without Tann, they'll never build another.", 'brief');
}

function auMk1OutAI(e, dt) {
  const G = Game;
  e.st += dt;
  e.ghosts.length = 0;
  if (e.state === 'lift') {
    // up off the pad (which scrolls away under him), then a hover where he is
    if (e.lift < 1) {
      e.lift = Math.min(1, e.lift + dt * 0.75);
      e.x = 450; e.y = groundY(AU.PAD) - e.lift * 26; e.hy = e.y;
    } else e.y = e.hy + Math.sin(e.st * 2.2) * 3;
    e.shadowOff = [4 + 14 * e.lift, 6 + 20 * e.lift];
    // he turns to look at you while he talks, then goes
    const p = G.player, r = G.radio.cur;
    if (e.lift > 0.5) e.rot = turnToward(e.rot, headingOf(p.x - e.x, p.y - e.y), 1.1 * dt);
    if (r && r.who === 'ace') e.heard = (e.heard || 0) + dt;
    if (chance(dt * 14)) {
      const a = rand(0, TAU);
      FX.add({ kind: 'smoke', spr: SPR.steam, x: 450 + Math.cos(a) * 16, y: groundY(AU.PAD) + Math.sin(a) * 12, vx: Math.cos(a) * 80, vy: Math.sin(a) * 60, drag: 1.5, size: 4, grow: 18, life: 0.7, alpha: 0.3, layer: 'low' });
    }
    if ((e.heard || 0) > 3.2 || e.st > 14) { e.state = 'go'; e.duel = false; e.st = 0; Sfx.flyby(); G.shake(6); }
  } else {
    // nose north and away
    e.rot = turnToward(e.rot, 0, 3 * dt);
    e.vy -= 420 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    aceTrail(e, dt);
    if (e.y < -140) e.dead = true;
  }
}

// ---------------------------------------------------------------------------
// Aurora
// ---------------------------------------------------------------------------
// where on the ring: angle th from the top, clockwise
const auRingXY = (b, th, r = AUR.R) => [b.cx + Math.sin(th) * r, b.cy - Math.cos(th) * r];
const auTan = th => [Math.cos(th), Math.sin(th)];     // the way the rail runs (clockwise)
const auIn = th => [-Math.sin(th), Math.cos(th)];     // in toward the centre
const auEye = b => auRingXY(b, b.th, AUR.R - 16);
const auCtrEye = b => auRingXY(b, b.th + Math.PI, AUR.R - 12);
function auGunXY(b, q) {
  const [px, py] = auRingXY(b, b.th), [tx, ty] = auTan(b.th), [ix, iy] = auIn(b.th);
  return [px + tx * 38 * q.side + ix * 6, py + ty * 38 * q.side + iy * 6];
}
// before the fight the platform idles round the ring
const auIdleTh = t => 0.9 + t * 0.06;

// (dead ground units leave G.ground, so count them off the objective)
function auRelaysCut(G) {
  const o = G.objectives.find(q => q.id === 'relays');
  return o ? o.count : 0;
}

function spawnAurora(G) {
  const charge = Math.max(0.5, 1 - AUR.RELAY * auRelaysCut(G));
  const hull = Math.round(AUR.HULL * charge);
  G.boss = {
    impl: AURORA, cx: W / 2, d: AU.RING_D, cy: groundY(AU.RING_D), x: W / 2, y: groundY(AU.RING_D),
    th: auIdleTh(G.t), w: 0.06, dir: 1, t: 0, state: 'enter', phase: 1, charge,
    hp: hull, maxHp: hull, flash: 0, noBump: true, armT: 0, dyingT: 0, glow: 0,
    guns: [-1, 1].map(side => ({ side, hp: AUR.GUN, max: AUR.GUN, alive: true, flash: 0, muzzle: 0, rot: Math.PI, fireT: rand(1.6, 2.4), k: 0 })),
    ctr: { hp: AUR.CTR, max: AUR.CTR, alive: true, lit: false, flash: 0 },
    eyeRot: 0, lance: null, lanceT: 2.2, bar: { st: 'off', t: 0 }, revT: 11, brake: 0,
    disT: 3, dis: [], sparkT: 0,
  };
  G.boss.eyeRot = G.boss.th + Math.PI;
}

const AURORA = {
  ground: true,   // (a ground target: see groundBoss in weapons.js)
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    b.cy = groundY(b.d);
    for (const q of b.guns) { q.flash -= dt; q.muzzle -= dt; }
    b.ctr.flash -= dt;
    b.glow = approach(b.glow, b.state === 'fight' ? 1 : b.state === 'arming' ? 0.6 : 0.2, 2, dt);
    // running round the ring, reversing now and then from the second phase on
    const want = b.state === 'fight' ? b.dir * AUR.W[b.phase - 1] : b.state === 'dying' ? 0 : b.dir * 0.12;
    const acc = (b.phase > 1 ? 0.55 : 0.4) * dt;
    b.w += clamp(want - b.w, -acc, acc);
    b.th += b.w * dt;
    // (b.x, b.y: where the platform is, for anything that wants the boss's position)
    [b.x, b.y] = auRingXY(b, b.th);
    b.brake = Math.sign(b.w) !== b.dir && Math.abs(b.w) > 0.02 ? 1 : Math.max(0, b.brake - dt * 3);
    if (b.brake > 0.5) {
      b.sparkT -= dt;
      if (b.sparkT <= 0) {
        b.sparkT = 0.04;
        const [px, py] = auRingXY(b, b.th + rand(-0.1, 0.1));
        hitSpark(px, py, PC.yellow);
      }
    }
    if (b.state === 'enter') {
      if (G.scroll < 1) { b.state = 'arming'; b.armT = 0; }
    } else if (b.state === 'arming') {
      b.armT += dt;
      if (b.armT > 1.2 && !G.briefActive()) { b.state = 'fight'; b.t = 0; }
    } else if (b.state === 'fight') {
      if (b.phase > 1) {
        b.revT -= dt;
        if (b.revT <= 0) {
          b.revT = rand(9, 14); b.dir = -b.dir;
          Sfx.warn();
          if (!G.flags.auRev) { G.flags.auRev = true; G.say('tinker', "It's reversing! Watch it!", 'chatter'); }
        }
      }
      if (p.alive && G.state === 'play') auAttacks(b, dt);
    } else if (b.state === 'dying') {
      auDying(b, dt);
      return;
    }
    // the lens turns to what it's doing
    const [ex, ey] = auEye(b);
    const goal = b.lance ? b.lance.a : b.state === 'fight' ? headingOf(p.x - ex, p.y - ey) : b.th + Math.PI;
    b.eyeRot = turnToward(b.eyeRot, goal, 4 * dt);
    auUpdateBolts(b, dt);
  },

  hit(b, x, y, dmg) {
    if (b.state === 'dying') return false;
    const live = b.state === 'fight';
    for (const q of b.guns) {
      if (!q.alive) continue;
      const [gx, gy] = auGunXY(b, q);
      if ((x - gx) ** 2 + (y - gy) ** 2 < 15 * 15) { if (live) auGunHit(b, q, dmg); else Sfx.ping(); return true; }
    }
    const c = b.ctr;
    // (dark, the counterweight isn't in it yet: rounds go over it)
    if (c.alive && c.lit) {
      const [cx, cy] = auRingXY(b, b.th + Math.PI);
      if ((x - cx) ** 2 + (y - cy) ** 2 < 24 * 24) { if (live) auCtrHit(b, dmg); else Sfx.ping(); return true; }
    }
    // the carriage: a long box along the rail
    const [px, py] = auRingXY(b, b.th), [tx, ty] = auTan(b.th), [ix, iy] = auIn(b.th);
    const dx = x - px, dy = y - py, u = dx * tx + dy * ty, v = dx * ix + dy * iy;
    if (Math.abs(u) < 46 && Math.abs(v) < 22) { if (live) this.damage(b, dmg); else Sfx.ping(); return true; }
    return false;
  },

  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of b.guns) if (q.alive) { const [gx, gy] = auGunXY(b, q); if (Math.hypot(x - gx, y - gy) < r + 14) auGunHit(b, q, dmg); }
    if (b.ctr.alive && b.ctr.lit) { const [cx, cy] = auRingXY(b, b.th + Math.PI); if (Math.hypot(x - cx, y - cy) < r + 22) auCtrHit(b, dmg); }
    const [px, py] = auRingXY(b, b.th);
    if (Math.hypot(x - px, y - py) < r + 30) this.damage(b, dmg);
  },

  damage(b, dmg) {
    if (b.state !== 'fight') return;
    const G = Game;
    b.hp -= dmg; b.flash = 0.04;
    if (b.hp <= 0) { auDown(b); return; }
    const f = b.hp / b.maxHp;
    if (b.phase === 1 && f < AUR.P2) auPhase2(b);
    if (b.phase === 2 && f < AUR.P3) auPhase3(b);
  },

  shadow(ctx, b) {},

  draw(ctx, b) {
    const G = Game;
    // the counterweight across the ring
    const c = b.ctr, ctTh = b.th + Math.PI, [cx, cy] = auRingXY(b, ctTh);
    if (c.alive) {
      drawSpr(ctx, SPR.auCounter, cx, cy, ctTh + Math.PI);
      if (c.flash > 0) drawSpr(ctx, SPR.auCounter, cx, cy, ctTh + Math.PI, 1, 0.6, 1, 'white');
      const [ex, ey] = auCtrEye(b);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = c.lit ? 0.6 + 0.4 * Math.sin(b.t * 8) : 0.15;
      ctx.drawImage(SPR.glowC.img, ex - 10, ey - 10, 20, 20);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    } else {
      ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, TAU); ctx.fill();
      if (chance(0.3)) smokePuff(cx + rand(-8, 8), cy + rand(-8, 8), rand(5, 9), { alpha: 0.4 });
    }
    // the platform
    const [px, py] = auRingXY(b, b.th);
    drawSpr(ctx, SPR.auCarriage, px, py, b.th + Math.PI);
    if (b.flash > 0) drawSpr(ctx, SPR.auCarriage, px, py, b.th + Math.PI, 1, 0.6, 1, 'white');
    for (const q of b.guns) {
      const [gx, gy] = auGunXY(b, q);
      if (!q.alive) { ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.arc(gx, gy, 8, 0, TAU); ctx.fill(); continue; }
      drawSpr(ctx, SPR.nwGun, gx, gy, q.rot, 0.8);
      if (q.flash > 0) drawSpr(ctx, SPR.nwGun, gx, gy, q.rot, 0.8, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, gx + dirX(q.rot) * 16 - 7, gy + dirY(q.rot) * 16 - 7, 14, 14); ctx.globalCompositeOperation = 'source-over'; }
    }
    // the lens on its mount
    const [ex, ey] = auEye(b);
    drawSpr(ctx, SPR.auLens, ex, ey, b.eyeRot);
    const L = b.lance, heat = L ? (L.st === 'fire' ? 1 : 0.4 + 0.5 * clamp(L.t / AUR.LANCE.AIM, 0, 1)) : 0.25 + 0.2 * b.glow;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = heat;
    const lx = ex + dirX(b.eyeRot) * 12, ly = ey + dirY(b.eyeRot) * 12;
    ctx.drawImage(SPR.glowC.img, lx - 11, ly - 11, 22, 22);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (b.phase === 3 && chance(0.25)) smokePuff(px + rand(-30, 30), py + rand(-14, 14), rand(5, 9), { alpha: 0.4 });
  },

  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const q of b.guns) if (q.alive) { const [gx, gy] = auGunXY(b, q); L.push({ ref: q, x: gx, y: gy, seek: true }); }
    if (b.ctr.alive && b.ctr.lit) { const [cx, cy] = auRingXY(b, b.th + Math.PI); L.push({ ref: b.ctr, x: cx, y: cy, seek: true }); }
    const [px, py] = auRingXY(b, b.th);
    L.push({ ref: b, x: px, y: py, seek: true });
  },
};

function auAttacks(b, dt) {
  const G = Game, p = G.player, diff = G.diff, A = AUR.LANCE;
  // the lance: an aim line that creeps onto you, then it locks a point and
  // burns through it; the carriage keeps running, so the beam turns about it
  const [ex, ey] = auEye(b);
  if (b.lance) {
    const L = b.lance;
    L.t += dt;
    if (L.st === 'aim') {
      L.a = turnToward(L.a, headingOf(p.x - ex, p.y - ey), A.TURN * dt);
      if (L.tick <= 0) { L.tick = 0.25; Sfx.lock(clamp(L.t / A.AIM, 0, 1)); }
      L.tick -= dt;
      if (L.t > A.AIM / diff) {
        const r = Math.hypot(p.x - ex, p.y - ey);
        L.px = ex + dirX(L.a) * r; L.py = ey + dirY(L.a) * r;
        L.st = 'lock'; L.t = 0; Sfx.lock(1);
      }
    } else {
      L.a = headingOf(L.px - ex, L.py - ey);
      if (L.st === 'lock' && L.t > A.LOCK) { L.st = 'fire'; L.t = 0; b.once = null; Sfx.beamOn(); G.shake(3); }
      else if (L.st === 'fire') {
        burnLine(b, ex, ey, L.a, A.HW, dt, { dmg: A.DMG, tick: 0.2, wingDmg: 20 });
        if (chance(dt * 30)) { const s = rand(60, 700); hitSpark(ex + dirX(L.a) * s, ey + dirY(L.a) * s, PC.hot); }
        if (L.t > A.FIRE) { b.lance = null; b.lanceT = A.EVERY[b.phase - 1] / diff; }
      }
    }
  } else if (b.bar.st !== 'charge') {
    b.lanceT -= dt;
    if (b.lanceT <= 0) {
      b.lance = { st: 'aim', t: 0, tick: 0, a: headingOf(p.x - ex, p.y - ey) + (chance(0.5) ? -1 : 1) * rand(0.35, 0.5) };
    }
  }
  // the bar between the carriages, once the counterweight's lit
  const B = b.bar, R = AUR.BAR;
  if (b.ctr.alive && b.ctr.lit) {
    B.t += dt;
    if (B.st === 'off' && B.t > R.OFF / diff && (!b.lance || b.phase === 3)) { B.st = 'charge'; B.t = 0; Sfx.warn(); }
    else if (B.st === 'charge' && B.t > R.CHARGE) { B.st = 'live'; B.t = 0; b.barOnce = null; Sfx.beamOn(); G.shake(4); }
    else if (B.st === 'live') {
      const [ax, ay] = auEye(b), [cx, cy] = auCtrEye(b);
      const src = b.barSrc || (b.barSrc = {});
      burnLine(src, ax, ay, headingOf(cx - ax, cy - ay), R.HW, dt, { dmg: R.DMG, tick: 0.2, len: Math.hypot(cx - ax, cy - ay), wingDmg: 20 });
      if (B.t > R.LIVE) { B.st = 'off'; B.t = 0; src.once = null; }
    }
  } else if (B.st !== 'off') { B.st = 'off'; B.t = 0; }
  // the guns on the carriage
  for (const q of b.guns) {
    if (!q.alive) continue;
    const [gx, gy] = auGunXY(b, q), aim = headingOf(p.x - gx, p.y - gy);
    q.rot = turnToward(q.rot, aim, 2.2 * dt);
    q.fireT -= dt;
    if (q.fireT <= 0 && Math.abs(angleDiff(q.rot, aim)) < 0.35) {
      q.k++; q.fireT = rand(1.3, 1.65) / diff; q.muzzle = 0.12;
      const mx = gx + dirX(q.rot) * 16, my = gy + dirY(q.rot) * 16;
      if (q.k % 4 === 0) flakShell(mx, my, p.x, p.y, 250, 9);
      else for (const s of [-1, 1]) eShot(mx + Math.cos(q.rot) * 4 * s, my + Math.sin(q.rot) * 4 * s, q.rot, 240, SPR.bRed, 7, 5);
      Sfx.cannon();
    }
  }
  // from the second phase the ring discharges inward from points round it
  if (b.phase > 1) {
    b.disT -= dt;
    if (b.disT <= 0) {
      const n = AUR.DIS_N[b.phase - 1];
      b.disT = AUR.DIS[b.phase - 1] / diff;
      const a0 = rand(0, TAU);
      for (let k = 0; k < n; k++) b.dis.push({ th: a0 + k * TAU / n + rand(-0.15, 0.15), t: 0 });
      Sfx.zap();
    }
  }
}

// the discharge points: a moment's glow on the rail, then a fan in at the middle
function auUpdateBolts(b, dt) {
  if (!b.dis.length) return;
  for (const s of b.dis) {
    s.t += dt;
    if (s.t >= 0.65 && !s.done) {
      s.done = true;
      if (b.state !== 'fight' || Game.state !== 'play') continue;
      const [x, y] = auRingXY(b, s.th), a = headingOf(b.cx - x, b.cy - y);
      for (const k of [-1, 0, 1]) eShot(x, y, a + k * 0.22, 150, SPR.bViolet, 6, 5);
    }
  }
  b.dis = b.dis.filter(s => s.t < 0.9);
}

function auPhase2(b) {
  const G = Game;
  b.phase = 2; b.ctr.lit = true; b.bar.st = 'off'; b.bar.t = AUR.BAR.OFF - 1.5; b.revT = rand(5, 8); b.disT = 3;
  Sfx.zap(); G.shake(6);
  G.say('tinker', "Lead, the carriage across the ring just lit up!", 'chatter');
  G.later(1.4, () => G.say('sand', "The counterweight! It's an emitter too. When they link, that beam runs right across the ring. Stay ahead of it, or get outside the ring!", 'chatter'));
}

function auPhase3(b) {
  const G = Game;
  b.phase = 3; b.disT = 1.5;
  G.say('enemy', 'Tann control, Aurora is past safe limits! The ring can\'t take—', 'chatter');
  G.later(1.6, () => G.say('sand', "They're overcharging it. The whole ring's discharging. Stay out of the middle!", 'chatter'));
}

function auGunHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const [gx, gy] = auGunXY(b, q);
  explosion(gx, gy, 30, { ground: true });
  G.reward(gx, gy, 1200, 180);
  AURORA.damage(b, 80);
}

function auCtrHit(b, dmg) {
  const G = Game, c = b.ctr;
  c.hp -= dmg; c.flash = 0.05;
  if (c.hp > 0) return;
  c.alive = false;
  const [cx, cy] = auRingXY(b, b.th + Math.PI);
  for (let k = 0; k < 4; k++) G.later(k * 0.12, () => explosion(cx + rand(-20, 20), cy + rand(-14, 14), rand(24, 36), { ground: true }));
  G.reward(cx, cy, 3000, 450);
  G.shake(8);
  AURORA.damage(b, 150);
  G.say('tinker', "Counterweight's down! No more bar.", 'chatter');
}

function auDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 3.4; b.hp = 0; b.lance = null; b.bar.st = 'off'; b.dis.length = 0;
  b.chain = [0, 0];
  G.eBullets.length = 0;
  G.reward(...auRingXY(b, b.th), 30000, 4200);
  G.stats.groundKills++;
  G.say('enemy', 'Aurora is losing containment! Everyone off the range—', 'chatter');
}

// the ring goes up a section at a time, out both ways from the carriage,
// and then the carriage itself
function auDying(b, dt) {
  const G = Game;
  b.dyingT -= dt;
  const k = clamp(1 - b.dyingT / 3.0, 0, 1), reach = k * Math.PI;
  while (b.chain[0] < reach) {
    b.chain[0] += 0.26;
    for (const s of [-1, 1]) {
      const [x, y] = auRingXY(b, b.th + s * b.chain[0] + rand(-0.05, 0.05), AUR.R + rand(-6, 6));
      explosion(x, y, rand(18, 30), { ground: true });
    }
    G.shake(3);
  }
  if (chance(dt * 12)) { const [px, py] = auRingXY(b, b.th); explosion(px + rand(-40, 40), py + rand(-20, 20), rand(16, 28), { ground: true }); }
  if (b.dyingT <= 0) {
    const [px, py] = auRingXY(b, b.th);
    for (let i = 0; i < 8; i++) explosion(px + rand(-50, 50), py + rand(-30, 30), rand(34, 56), { ground: true });
    explosion(px, py, 140, { ground: true });
    G.whiteout = 0.7; G.shake(26);
    Terrain.decal(px, b.d + (b.cy - py), 90, decalCrater(80));
    b.dead = true;
    G.auWreck = { th: b.th };
    G.boss = null;
    G.onBossKilled();
  }
}

// ---------------------------------------------------------------------------
// The ring itself, the pad, and the beams
// ---------------------------------------------------------------------------
function drawAuRing(ctx, G) {
  const cy = groundY(AU.RING_D), cx = W / 2, R = AUR.R;
  if (cy < -R - 60 || cy > H + R + 60) return;
  // painted range marks in the middle: a target, faded
  ctx.globalAlpha = 0.22;
  for (const [r, c] of [[150, '#c79a2e'], [100, '#ebe2c8'], [50, '#c79a2e']]) { ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;
  // a blockhouse at the centre
  ctx.fillStyle = '#4a4942'; ctx.fillRect(cx - 14, cy - 10, 28, 20);
  ctx.fillStyle = '#6f6d64'; ctx.fillRect(cx - 12, cy - 8, 24, 16);
  ctx.fillStyle = '#1b1d1a'; ctx.fillRect(cx - 9, cy - 3, 18, 3);
  // the bed, the sleepers and the rails
  ctx.strokeStyle = '#2b2c26'; ctx.lineWidth = 28; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#5c5d55'; ctx.lineWidth = 24; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#383a35'; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let k = 0; k < 140; k++) {
    const a = k * TAU / 140, c = Math.cos(a), s = Math.sin(a);
    ctx.moveTo(cx + c * (R - 9), cy + s * (R - 9)); ctx.lineTo(cx + c * (R + 9), cy + s * (R + 9));
  }
  ctx.stroke();
  for (const r of [R - 5, R + 5]) {
    ctx.strokeStyle = '#1b1d1a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#9a988c'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
  }
  // power in the rail: a faint glow running round it, brighter in the fight
  const b = G.boss && G.boss.impl === AURORA ? G.boss : null;
  if (!G.auWreck) {
    const lit = b ? 0.25 + 0.5 * b.glow : 0.15;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) {
      const a = G.t * (b && b.phase === 3 ? 2.2 : 0.9) + k * TAU / 6;
      ctx.globalAlpha = lit; ctx.beginPath(); ctx.arc(cx, cy, R, a, a + 0.35); ctx.stroke();
    }
    // discharge points warming up
    if (b) for (const s of b.dis) {
      const [x, y] = auRingXY(b, s.th), k = clamp(s.t / 0.65, 0, 1);
      ctx.globalAlpha = 0.4 + 0.6 * k;
      const r = 6 + 14 * k;
      ctx.drawImage(SPR.glowW.img, x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // junction boxes round it
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * TAU / 8, x = cx + Math.cos(a) * (R + 22), y = cy + Math.sin(a) * (R + 22);
    ctx.fillStyle = '#0e0f0d'; ctx.fillRect(x - 6, y - 5, 12, 10);
    ctx.fillStyle = '#5c5d55'; ctx.fillRect(x - 5, y - 4, 10, 8);
    ctx.fillStyle = EN_RED; ctx.fillRect(x - 5, y + 2, 10, 2);
  }
}

function drawAuPad(ctx, G) {
  const y = groundY(AU.PAD), x = 450;
  if (y < -60 || y > H + 60) return;
  ctx.fillStyle = '#2b2c26'; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6f6d64'; ctx.beginPath(); ctx.arc(x, y, 31, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c79a2e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 25, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ebe2c8';
  ctx.fillRect(x - 9, y - 10, 3, 20); ctx.fillRect(x + 6, y - 10, 3, 20); ctx.fillRect(x - 9, y - 1.5, 18, 3);
  // the Mk1 sits on it until it goes
  if (!G.flags.auMk1) {
    drawSpr(ctx, SPR.mk1, x + 3, y + 4, Math.PI * 1.5, 1, 0.35, 1, 'shadow');
    drawSpr(ctx, SPR.mk1, x, y, Math.PI * 1.5);
  }
}

// before the fight the platform sits dim on the ring, idling round
function drawAuIdle(ctx, G) {
  if (G.boss || G.auWreck) return;
  const cy = groundY(AU.RING_D);
  if (cy < -AUR.R - 60 || cy > H + AUR.R + 60) return;
  const b = { cx: W / 2, cy }, th = auIdleTh(G.t);
  const [px, py] = auRingXY(b, th), [cx, cy2] = auRingXY(b, th + Math.PI);
  drawSpr(ctx, SPR.auCounter, cx, cy2, th);
  drawSpr(ctx, SPR.auCarriage, px, py, th + Math.PI);
  const [ex, ey] = auRingXY(b, th, AUR.R - 16);
  drawSpr(ctx, SPR.auLens, ex, ey, th + Math.PI);
  for (const s of [-1, 1]) {
    const [tx, ty] = auTan(th), [ix, iy] = auIn(th);
    drawSpr(ctx, SPR.nwGun, px + tx * 38 * s + ix * 6, py + ty * 38 * s + iy * 6, th + Math.PI, 0.8);
  }
}

function drawAuBeams(ctx, G) {
  const b = G.boss;
  if (!b || b.impl !== AURORA) return;
  const [ex, ey] = auEye(b), L = b.lance;
  if (L) {
    if (L.st === 'aim') drawAimLine(ctx, ex, ey, L.a, BEAM_FAR, false, clamp(L.t / 0.4 + 0.3, 0.3, 1));
    else if (L.st === 'lock') {
      drawAimLine(ctx, ex, ey, L.a, BEAM_FAR, true);
      auPivotMark(ctx, L.px, L.py, 1);
    } else {
      drawBeam(ctx, ex, ey, L.a, BEAM_FAR, AUR.LANCE.HW, clamp((AUR.LANCE.FIRE - L.t) / 0.12, 0, 1) * clamp(L.t / 0.08, 0, 1), false);
      auPivotMark(ctx, L.px, L.py, 0.6);
    }
  }
  const B = b.bar;
  if (B.st !== 'off' && b.ctr.alive) {
    const [cx, cy] = auCtrEye(b), a = headingOf(cx - ex, cy - ey), len = Math.hypot(cx - ex, cy - ey);
    if (B.st === 'charge') {
      // a thin flicker linking them, brightening
      const k = clamp(B.t / AUR.BAR.CHARGE, 0, 1);
      drawAimLine(ctx, ex, ey, a, len, k > 0.6, 0.35 + 0.65 * k);
    } else drawBeam(ctx, ex, ey, a, len, AUR.BAR.HW, clamp((AUR.BAR.LIVE - B.t) / 0.15, 0, 1), false);
  }
}
// where the lance has locked: a ring on the ground it turns about
function auPivotMark(ctx, x, y, k) {
  ctx.globalAlpha = k * (Math.floor(Game.t * 12) % 2 ? 1 : 0.6);
  ctx.strokeStyle = PC.redHi; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 12, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x - 7, y); ctx.moveTo(x + 7, y); ctx.lineTo(x + 18, y);
  ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 7); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 18); ctx.stroke();
  ctx.globalAlpha = 1;
}

// (for the test pilot: G.hazards is rebuilt each frame in act4Update, so these go in after it)
function auHazards(G) {
  const b = G.boss;
  if (!b || b.impl !== AURORA || b.state !== 'fight') return;
  const [ex, ey] = auEye(b), L = b.lance;
  if (L && (L.st !== 'aim' || L.t > AUR.LANCE.AIM * 0.5)) G.hazards.push({ lane: true, x: ex, y: ey, ang: L.a, hw: AUR.LANCE.HW + 14 });
  if (b.bar.st !== 'off' && b.ctr.alive) {
    const [cx, cy] = auCtrEye(b);
    G.hazards.push({ lane: true, x: ex, y: ey, ang: headingOf(cx - ex, cy - ey), hw: AUR.BAR.HW + 14 });
  }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function auroraInit(G) {
  aceInit(G);
  G.ptLines = [0, 1].map(li => G.ground.filter(o => o.kind === 'aurelay' && o.line === li).sort((a, b) => a.li - b.li));
  G.auWreck = null;
  act4Init(G);
  wingInit(G);
}

function auroraUpdate(G, dt) {
  act4Update(G, dt);
  auHazards(G);
  // a relay in sight, once the Mk1's gone: Sand says what they're for
  if (!G.flags.auRelayTip && G.flags.auMk1 && !G.radio.cur && !G.radio.queue.length) {
    const r = G.ground.find(o => o.kind === 'aurelay' && !o.dead && o.sy > 140 && o.sy < H - 100);
    if (r && !G.briefActive()) {
      G.flags.auRelayTip = true;
      G.say('sand', "Those relays feed the ring. Every one you cut is charge Aurora won't have when we get there.", 'chatter');
    }
  }
}

function auroraJumped(G, d) {
  if (d > AU.PAD + 400) G.flags.auMk1 = true;
}

function auroraStartBoss(G) {
  G.targetScroll = 0;
  spawnAurora(G);
  const b = G.boss;
  G.showBanner('WARNING', 'Aurora', 3.5, PC.redHi);
  G.later(1.0, () => G.say('sand', "That's Aurora. It runs the whole ring, Kestrel, so it can fire on you from any side. Keep it in front of your guns, and save your missiles: it's on the rails, not in the air.", 'brief'));
  G.later(1.2, () => G.say('tinker', b.charge < 0.995 ? `It's running at ${Math.round(b.charge * 100)} percent. The relays did that. Still a big one.` : "It's going to get behind us. I just know it.", 'brief'));
  G.engageWhen(() => G.boss && G.boss.impl === AURORA && G.boss.state === 'fight');
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'swarm', n: 6, x: 300 }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'kite', xs: [150, 450] }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 16, () => G.boss && G.boss.impl === AURORA && G.boss.state !== 'dying', 16);
}

function auroraBar(G) {
  const b = G.boss;
  if (!b || b.impl !== AURORA || b.state === 'dying') return null;
  let hp = Math.max(0, b.hp), max = b.maxHp;
  for (const q of b.guns) { max += q.max; if (q.alive) hp += Math.max(0, q.hp); }
  max += b.ctr.max; if (b.ctr.alive) hp += Math.max(0, b.ctr.hp);
  const sub = b.phase === 3 ? 'OVERCHARGED' : b.phase === 2 && b.ctr.alive ? 'LINKED' : `CHARGE ${Math.round(b.charge * 100)}%`;
  return ['AURORA', hp / max, sub];
}

function auroraDrawUnder(ctx, G) {
  drawAuRing(ctx, G);
  drawAuPad(ctx, G);
}
function auroraDrawGround(ctx, G) {
  drawPtLines(ctx, G);
  drawAuIdle(ctx, G);
}
function auroraDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawAuBeams(ctx, G);
}

// --- art ----------------------------------------------------------------------
function drawAuLabSpr(g) {
  // a lab block: flat roof, a dish on it, vents and a cold-store annex
  g.beginPath(); g.rect(-26, -17, 52, 34); fillStroke(g, '#6f6d64', '#0e0f0d', 1.2);
  g.fillStyle = '#5c5d55'; g.fillRect(-24, -15, 30, 30);
  g.fillStyle = '#4a4942'; g.fillRect(8, -15, 16, 30);
  g.fillStyle = '#383a35'; for (let k = 0; k < 4; k++) g.fillRect(-21 + k * 7, 9, 4, 3);
  g.beginPath(); g.arc(-9, -3, 9, 0, TAU); fillStroke(g, linGrad(g, -16, -10, -2, 4, ['#ebe2c8', '#88867b']), '#0e0f0d', 0.8);
  g.beginPath(); g.arc(-9, -3, 2, 0, TAU); g.fillStyle = '#383a35'; g.fill();
  g.strokeStyle = '#8fb8c9'; g.lineWidth = 1; g.beginPath(); g.moveTo(12, -10); g.lineTo(20, -10); g.moveTo(12, -4); g.lineTo(20, -4); g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-26, 15, 52, 2);
}
function drawAuHangarSpr(g) {
  // a prototype hangar: a curved roof seen from above, ribs across it,
  // the doors at the south end with a sliver of a jet's nose
  g.beginPath(); g.rect(-30, -22, 60, 44); fillStroke(g, '#4a4942', '#0e0f0d', 1.2);
  g.fillStyle = linGrad(g, -28, 0, 28, 0, ['#5c5d55', '#88867b', '#5c5d55']); g.fillRect(-28, -20, 56, 38);
  g.strokeStyle = 'rgba(14,15,13,0.4)'; g.lineWidth = 1;
  for (let y = -16; y < 18; y += 6) { g.beginPath(); g.moveTo(-28, y); g.lineTo(28, y); g.stroke(); }
  g.fillStyle = '#1b1d1a'; g.fillRect(-20, 18, 40, 4);
  g.fillStyle = '#383a35'; g.beginPath(); g.moveTo(-4, 22); g.lineTo(0, 17); g.lineTo(4, 22); g.closePath(); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-30, -22, 60, 2);
  g.fillStyle = '#8fb8c9'; g.fillRect(-2, -14, 4, 4);
}
function drawAuRelaySpr(g) {
  // a relay: a lattice mast from above with a coil on top, glowing
  g.strokeStyle = '#2b2c26'; g.lineWidth = 1.4;
  g.strokeRect(-10, -10, 20, 20);
  g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, 10); g.moveTo(10, -10); g.lineTo(-10, 10); g.stroke();
  g.beginPath(); g.arc(0, 0, 7, 0, TAU); fillStroke(g, '#4a4942', '#0e0f0d', 1);
  g.strokeStyle = '#8fb8c9'; g.lineWidth = 1.5;
  for (const r of [5, 2.5]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-12, -1, 3, 2); g.fillRect(9, -1, 3, 2);
}
function drawAuCarriageSpr(g) {
  // the carriage, long along the rail (x); "up" points in at the ring's middle.
  // Bogies at both ends, an armoured hull, the gun pads, the lens well.
  for (const s of [-1, 1]) {
    g.beginPath(); g.rect(s * 40 - 9, -12, 18, 24); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
    g.fillStyle = '#5c5d55'; for (const y of [-9, 5]) { g.fillRect(s * 40 - 7, y, 5, 4); g.fillRect(s * 40 + 2, y, 5, 4); }
  }
  g.beginPath();
  g.moveTo(-46, 8); g.lineTo(-40, -16); g.lineTo(-14, -22); g.lineTo(14, -22); g.lineTo(40, -16); g.lineTo(46, 8); g.lineTo(34, 20); g.lineTo(-34, 20); g.closePath();
  fillStroke(g, linGrad(g, 0, -22, 0, 20, ['#717068', '#4a4942', '#383a35']), '#0e0f0d', 1.3);
  g.strokeStyle = 'rgba(14,15,13,0.4)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-30, -14); g.lineTo(-30, 16); g.moveTo(30, -14); g.lineTo(30, 16); g.stroke();
  // capacitor banks along the back
  g.fillStyle = '#383a35'; g.fillRect(-26, 8, 52, 9);
  g.fillStyle = '#8fb8c9'; for (let k = 0; k < 6; k++) g.fillRect(-23 + k * 8.5, 10, 5, 5);
  // the lens well
  g.beginPath(); g.arc(0, -6, 13, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  // gun pads
  for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 38, -6, 10, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 1); }
  g.fillStyle = EN_RED; g.fillRect(-40, 18, 80, 2);
  g.fillStyle = '#c79a2e'; for (let k = -3; k <= 3; k += 2) g.fillRect(k * 5 - 2, -21, 4, 2);
}
function drawAuCounterSpr(g) {
  // the counterweight: a heavy block on two bogies, a smaller lens facing in
  for (const s of [-1, 1]) {
    g.beginPath(); g.rect(s * 26 - 8, -10, 16, 20); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  }
  g.beginPath(); g.rect(-30, -14, 60, 28); fillStroke(g, linGrad(g, 0, -14, 0, 14, ['#5c5d55', '#383a35']), '#0e0f0d', 1.2);
  g.strokeStyle = 'rgba(14,15,13,0.45)'; g.lineWidth = 1;
  for (let x = -22; x <= 22; x += 11) { g.beginPath(); g.moveTo(x, -12); g.lineTo(x, 12); g.stroke(); }
  g.beginPath(); g.arc(0, -12, 7, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.fillStyle = '#8fb8c9'; g.beginPath(); g.arc(0, -13, 3, 0, TAU); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-30, 12, 60, 2);
}
function drawAuLensSpr(g) {
  // the emitter head: a squat barrel with fins, the lens at its tip ("up")
  g.beginPath(); g.arc(0, 4, 9, 0, TAU); fillStroke(g, '#4a4942', '#0e0f0d', 1);
  g.beginPath(); g.rect(-5, -14, 10, 16); fillStroke(g, linGrad(g, -5, 0, 5, 0, ['#383a35', '#88867b', '#383a35']), '#0e0f0d', 1);
  g.fillStyle = '#2b2c26'; for (const y of [-10, -5]) g.fillRect(-7, y, 14, 2);
  g.beginPath(); g.arc(0, -14, 4, 0, TAU); fillStroke(g, '#c9d8de', '#0e0f0d', 0.8);
}
function buildAuroraSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.auLab = P(56, 38, drawAuLabSpr);
  SPR.auHangar = P(64, 48, drawAuHangarSpr);
  SPR.auRelay = P(28, 28, drawAuRelaySpr);
  SPR.auCarriage = P(100, 48, drawAuCarriageSpr);
  SPR.auCounter = P(70, 36, drawAuCounterSpr);
  SPR.auLens = P(22, 34, drawAuLensSpr);
}
