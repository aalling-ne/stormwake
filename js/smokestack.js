'use strict';
// ---------------------------------------------------------------------------
// Operation Smokestack (Act III, mission 14): a night raid on what feeds the
// Vossberg front: the Ostbahn rail yards and the Leuna synthetic-fuel plant.
// Night and chain reactions together: every tank car and fuel tank that goes
// up lights the ground around it. Flakturm towers guard both.
//
// Boss: the Cauldron, the plant's hydrogenation block. Three flare stacks
// burn off gas in columns of fire straight down the screen (the lane is
// marked a moment before), and the block is armored until all three are
// down. Then it vents rings of rounds, and harder once it's burning.
// ---------------------------------------------------------------------------

const SM = {
  YARD0: 1500, YARD1: 4300,
  PLANT0: 4900, PLANT1: 8300,
  BOSS: 9500, GEN_END: 14000,
  CORE_D: 9500 + 640,     // the Cauldron's block (world d): it sits ~160px down from the top at the stop
};
const SM_STOPS = [
  [-1e9, [92, 88, 70]], [SM.YARD0 - 300, [80, 77, 66]], [SM.YARD1 + 200, [80, 77, 66]],
  [SM.PLANT0 - 300, [74, 71, 62]], [1e9, [74, 71, 62]],
];
// rail yard: four lots of sidings, each with a few tracks
const SM_YARDS = [[1650, 2250, 40, 300], [2450, 3050, 170, 430], [3250, 3800, 40, 300], [3950, 4250, 170, 430]];

function generateSmokestack(seed) {
  const lots = SM_YARDS.map(([a, b, x0, x1]) => [a, b, x0, x1, 'g']);
  lots.push([5000, 5600, 40, 420, 'c'], [5800, 6500, 40, 420, 'c'], [6700, 7400, 60, 430, 'c'], [7600, 8250, 40, 420, 'c'], [SM.BOSS + 380, SM.BOSS + 900, 20, 580, 'c']);
  const m = act3Map(seed, {
    salt: 0x5e0c57ac, stops: SM_STOPS, end: SM.GEN_END,
    road: { x: 510, amp: 12, to: SM.BOSS + 360 },
    rail: { x: 470, amp: 0, from: -200, to: SM.YARD1 + 400 },
    lots, streets: [5700, 6600, 7500],
    houses: [[100, SM.YARD0 - 120], [SM.YARD1 + 150, SM.PLANT0 - 120]],
    trees: { step: 70, skip: [[SM.YARD0, SM.PLANT1, 0.92], [SM.BOSS, SM.GEN_END, 0.95]] },
  });
  m.yards = SM_YARDS;
  m.paintExtra = paintSmokestackExtra;
  return m;
}

// siding tracks in the yards, and pipe racks through the plant
function paintSmokestackExtra(g, c) {
  const { m, d0, d1, near } = c;
  for (const [a, b, x0, x1] of m.yards) {
    if (b < d0 - 20 || a > d1 + 20) continue;
    for (let x = x0 + 30; x < x1 - 10; x += 60) {
      g.fillStyle = '#5c574e'; g.fillRect(x - 8, -b + 10, 16, b - a - 20);
      g.fillStyle = '#3b2d21'; for (let d = a + 14; d < b - 10; d += 6) if (near(d, 4)) g.fillRect(x - 6, -d, 12, 3);
      g.fillStyle = '#88867b'; g.fillRect(x - 5, -b + 10, 1.6, b - a - 20); g.fillRect(x + 3.4, -b + 10, 1.6, b - a - 20);
    }
  }
  // pipe racks along the plant streets
  for (const d of [5650, 6550, 7450]) {
    if (!near(d, 20)) continue;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(40, -d + 22, 400, 8);
    for (const off of [16, 22]) { g.fillStyle = '#383a35'; g.fillRect(40, -d + off, 400, 4); g.fillStyle = '#88867b'; g.fillRect(40, -d + off, 400, 1.2); }
  }
  return null;
}

// clusters: [kind, dx, dd]
const SM_TANKS = [['fuel', -40, 0], ['fuel', 0, 22], ['fuel', 40, 0], ['gastank', -20, -36], ['gastank', 22, -36]];
const SM_COLUMN = [['factory', 0, 0], ['gastank', -64, 40], ['gastank', 64, 40], ['fuel', -66, -36], ['fuel', 66, -36]];
const SM_TOWERS = [['cooling', -50, 0], ['cooling', 50, 0], ['xformer', 0, -50], ['xformer', 0, 50]];

function placeSmokestack(m, seed) {
  const R = makeRng(seed ^ 0x77a1e0d5);
  const { add, reserve, place, finish } = groundPlacer(m);
  const radius = def => def.r || Math.max(def.rect[0], def.rect[1]);
  const cluster = (T, cx, cd, tag) => {
    for (const [kind, dx, dd] of T) {
      add(kind, cx + dx, cd + dd, { tag });
      reserve(cx + dx, cd + dd, radius(GROUND_TYPES[kind]) - 4);
    }
  };

  // --- the Ostbahn yards: trains standing on the sidings
  for (const [a, b, x0, x1] of SM_YARDS) {
    for (let x = x0 + 30; x < x1 - 10; x += 60) {
      if (R.chance(0.25)) continue;
      let d = a + R.range(40, 80);
      while (d < b - 50) {
        const kind = R.pick(['boxcar', 'tankcar', 'tankcar', 'flatcar']);
        add(kind, x, d, { tag: 'yards' }); reserve(x, d, 30);
        d += R.chance(0.2) ? 110 : 70;
      }
    }
  }
  for (const [x, d] of [[320, 2300], [130, 3150], [330, 3880]]) { add('shed', x, d, { tag: 'yards' }); reserve(x, d, 46); }
  for (const [x, d] of [[540, 1980], [40, 2600], [540, 3400], [40, 4100]]) place('slight', x, d, {});
  const guns = list => list.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-12, 12), opts || {}));
  guns([
    ['flak', 560, 1960], ['aa', 440, 2080], ['flak', 20, 2250], ['ripsaw', 560, 2550], ['aa', 470, 2900],
    ['flak', 560, 3100], ['sam', 450, 3350], ['aa', 30, 3700], ['ripsaw', 560, 4000], ['flak', 440, 4200],
  ]);
  add('flakturm', 530, 3560, { tag: 'flakturm' }); reserve(530, 3560, 50);

  // --- the Leuna plant
  cluster(SM_TANKS, 140, 5150, 'plant');
  cluster(SM_COLUMN, 300, 5420, 'plant');
  cluster(SM_TOWERS, 160, 6000, 'plant');
  cluster(SM_TANKS, 330, 6300, 'plant');
  cluster(SM_COLUMN, 200, 6900, 'plant');
  cluster(SM_TANKS, 360, 7200, 'plant');
  cluster(SM_TOWERS, 300, 7820, 'plant');
  cluster(SM_TANKS, 130, 8100, 'plant');
  for (const [x, d] of [[560, 5300], [480, 6150], [560, 6850], [480, 7700]]) place('slight', x, d, {});
  guns([
    ['flak', 560, 5050], ['aa', 470, 5760], ['ripsaw', 560, 5900], ['sam', 480, 6000], ['flak', 20, 6450],
    ['aa', 560, 6650], ['ripsaw', 20, 7050], ['flak', 560, 7350], ['sam', 470, 7900], ['aa', 20, 8200], ['ripsaw', 560, 8250],
  ]);
  add('flakturm', 530, 7550, { tag: 'flakturm' }); reserve(530, 7550, 50);

  // --- the Cauldron
  placeCauldron(add, reserve);
  return finish();
}

// ---------------------------------------------------------------------------
function smokestackScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, the Ostbahn yards are dead ahead. Every train for the Vossberg front stops there to take on fuel. Burn the tank cars.");
  brief(250, 'tinker', "Searchlights, Lead. If one catches you, everything on the ground starts shooting faster. Break out of the beam or shoot the lamp.");
  wave(1180, { type: 'cross', left: false, n: 6 });
  chat(1250, 'enemy', 'Ostbahn control, air raid! Lights up, all batteries stand to!');
  wave(1350, { type: 'owl', offs: [-60] });
  wave(1650, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(1950, { type: 'sabre', xs: [160, 440] });
  wave(2250, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(2550, { type: 'uturn', left: true, n: 6 });
  chat(2650, 'bram', "Those tank cars are full of synthetic fuel, Lead. One goes, the whole siding goes.");
  wave(2900, { type: 'owl', offs: [-70, 70] });
  wave(3200, { type: 'vulture', xs: [300] });
  chat(3450, 'enemy', 'Flak tower Ost, the intruder is over the yards! All guns, barrage fire!');
  wave(3700, { type: 'sabre', xs: [140, 300, 460] });
  wave(4000, { type: 'transport', x: 200, drop: 'ammoSpecial', escorts: true });

  // a breath between the yards and the plant
  brief(4350, 'control', "Yards are burning, Kestrel. North of them is the Leuna plant: coal in, aviation fuel out. Every drop their jets burn comes from there.");
  wave(5000, { type: 'cross', left: true, n: 6 });
  chat(5150, 'enemy', 'Leuna works to all sections: the raid is turning toward the plant! Douse the lights in the cracking halls!');
  wave(5400, { type: 'owl', offs: [60] });
  wave(5700, { type: 'lancer', xs: [160, 300, 440] });
  wave(6000, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(6250, { type: 'sabre', xs: [200, 400] });
  wave(6550, { type: 'transport', x: 420, drop: 'ammoMain', escorts: true });
  wave(6800, { type: 'owl', offs: [-60, 60] });
  wave(7100, { type: 'vulture', xs: [170, 430] });
  chat(7300, 'tinker', "Another flak tower, Lead, right on the plant's north edge. Give it room or give it everything.");
  wave(7600, { type: 'uturn', left: false, n: 6 });
  wave(7900, { type: 'sabre', xs: [150, 450], missile: true });
  wave(8150, { type: 'hover', xs: [200, 400], drop: 'repair' });

  brief(8550, 'control', "Kestrel, the hydrogenation block is at the north end of the plant. The crews call it the Cauldron. Bring it down and Leuna goes dark for good.");
  S.push({ d: SM.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const SMOKESTACK_OBJECTIVES = [
  { id: 'yards', label: 'Burn the trains in the Ostbahn yards', bonus: 300, frac: 0.5 },
  { id: 'plant', label: 'Wreck the Leuna fuel plant', bonus: 350, frac: 0.5 },
  { id: 'flakturm', label: 'Silence the flak towers', bonus: 300 },
];
const SMOKESTACK_ZONES = [
  [0, 'Vossberg-Ost'], [SM.YARD0 - 250, 'Ostbahn yards'], [SM.YARD1 + 150, 'Leuna road'],
  [SM.PLANT0 - 250, 'Leuna fuel plant'], [SM.BOSS - 200, 'The Cauldron'],
];

// ---------------------------------------------------------------------------
// The Cauldron
// ---------------------------------------------------------------------------
const CAUL = { HP: 840, STACK: 150, JET_WARN: 1.1, JET_BURN: 1.3, JET_HW: 24, JET_DMG: 9 };
Object.assign(GROUND_TYPES, {
  cauldron: { spr: null, hp: CAUL.HP, rect: [96, 44], score: 15000, credits: 2200, size: 90, update: updateCauldron, onKill: cauldronDown },
  cstack: { spr: null, hp: CAUL.STACK, r: 18, score: 1500, credits: 220, size: 34, update: updateCstack, onKill: cstackDown },
});
for (const k of ['cauldron', 'cstack']) BOSS_PARTS.add(k);

function placeCauldron(add, reserve) {
  const D = SM.CORE_D;
  const o = add('cauldron', 300, D, { tag: 'boss', deck: true, vstate: 'idle', ringT: 3, fanT: 2, ph2: false });
  o.stacks = [-150, 0, 150].map((ox, i) => add('cstack', 300 + ox, D + 70, { deck: true, core: o, idx: i, jet: null, jetT: 3 + i * 1.7 }));
  reserve(300, D, 110);
  for (const x of [60, 540]) { add('flakturm', x, D + 30, { deck: true, cguard: true, fast: 0.55 }); reserve(x, D + 30, 50); }
}

function updateCauldron(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-90, 90), o.sy + rand(-30, 30), rand(16, 30), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight' || !p.alive || G.state !== 'play') return false;
  const live = o.stacks.filter(q => !q.dead).length;
  if (o.deck && live === 0) {
    o.deck = false; Sfx.alarm();
    G.say('tinker', "All three stacks are down! The block's open, Lead. Pour it on!", 'chatter');
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true;
    G.shake(10);
    G.say('enemy', 'Cauldron to Leuna control: pressure in the reactor is climbing! We cannot vent it!', 'chatter');
  }
  const cx = o.sx, cy = o.sy + 30;
  o.ringT -= dt;
  if (o.ringT <= 0) {
    const n = o.deck ? 10 : o.ph2 ? 20 : 14;
    o.ringT = (o.deck ? 6 : o.ph2 ? 3.8 : 5.0) / G.diff;
    const a0 = rand(0, TAU);
    for (let k = 0; k < n; k++) eShot(cx, cy, a0 + (k / n) * TAU, o.ph2 ? 150 : 135, SPR.bPink, 6, 5);
    Sfx.eshot();
  }
  if (!o.deck) {
    o.fanT -= dt;
    if (o.fanT <= 0) {
      o.fanT = (o.ph2 ? 2.2 : 2.9) / G.diff;
      eFan(cx, cy, aimFrom(cx, cy), o.ph2 ? 7 : 5, o.ph2 ? 0.8 : 0.55, 195, SPR.bRed, 7);
      Sfx.eshot();
    }
    // burning: it lights its own jets in the gaps between the old stacks
    if (o.ph2) {
      o.jetT = (o.jetT ?? 2) - dt;
      if (o.jetT <= 0 && !o.jet) {
        o.jetT = 4.6 / G.diff;
        o.jet = { x: clamp(p.x + rand(-40, 40), 60, W - 60), y: o.sy + 50, t: 0 };
      }
      if (o.jet && cauldronJet(o.jet, dt)) o.jet = null;
    }
  }
  return false;
}

// a stack lights in turn; once two are down the last one fires twice as often
function updateCstack(o, dt) {
  const G = Game, p = G.player, c = o.core;
  o.tx = o.sx; o.ty = o.sy;
  if (!c || c.vstate !== 'fight') return false;
  if (chance(dt * 6)) smokePuff(o.sx + rand(-6, 6), o.sy - 8, rand(8, 12), { alpha: 0.4 });
  if (!p.alive || G.state !== 'play') return false;
  if (o.jet) { if (cauldronJet(o.jet, dt)) o.jet = null; return false; }
  const live = c.stacks.filter(q => !q.dead).length;
  o.jetT -= dt * (live === 1 ? 2 : live === 2 ? 1.35 : 1);
  if (o.jetT <= 0) {
    o.jetT = rand(5.0, 6.0) / G.diff;
    // it leans a touch toward you before it lights
    o.jet = { x: o.sx, y: o.sy + 16, t: 0, lean: clamp(angleDiff(Math.PI, headingOf(p.x - o.sx, p.y - o.sy)), -0.16, 0.16), src: o };
  }
  return false;
}

// One column of fire: warning, then a burn. Returns true when it's done.
function cauldronJet(j, dt) {
  const G = Game, p = G.player;
  j.t += dt;
  const ang = Math.PI + (j.lean || 0);
  if (j.t > CAUL.JET_WARN && j.t < CAUL.JET_WARN + CAUL.JET_BURN) {
    if (!j.lit) { j.lit = true; Sfx.napalm(); G.shake(5); }
    j.tick = (j.tick || 0) - dt;
    // in the column: a tick of burn every quarter second
    const dx = p.x - j.x, dy = p.y - j.y, ax = Math.sin(ang), ay = -Math.cos(ang);
    if (j.tick <= 0 && p.alive && dx * ax + dy * ay > 0 && Math.abs(dx * ay - dy * ax) < CAUL.JET_HW + 6) {
      j.tick = 0.25;
      damagePlayer(p, CAUL.JET_DMG);
    }
    if (chance(dt * 30)) {
      const u = rand(0.05, 1), x = j.x + ax * u * 800, y = j.y + ay * u * 800;
      FX.add({ kind: 'glow', spr: chance(0.5) ? SPR.glowO : SPR.glowY, x: x + rand(-10, 10), y, size: rand(16, 26), grow: 20, life: 0.3, alpha: 0.9, layer: 'high' });
    }
  }
  return j.t >= CAUL.JET_WARN + CAUL.JET_BURN;
}

function cstackDown(o) {
  const G = Game;
  G.shake(8);
  for (let k = 0; k < 4; k++) G.later(k * 0.12, () => explosion(o.sx + rand(-14, 14), o.sy + rand(-20, 10), rand(20, 30), { ground: true }));
  const left = o.core.stacks.filter(q => !q.dead && q !== o).length;
  if (left === 2) G.say('tinker', "One stack down! Two to go, Lead!", 'chatter');
  else if (left === 1) G.say('enemy', 'Cauldron: we have lost two flare stacks! Burn off through the last one!', 'chatter');
}

function cauldronDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.jet = null; G.hazards = [];
  for (const q of o.stacks) if (!q.dead) killGround(q, true);
  for (const q of G.ground) if (q.cguard && !q.dead) killGround(q, true);
  G.eBullets.length = 0;
  G.say('enemy', 'The reactor is going! Get out, get out of the block!', 'chatter');
  for (let k = 0; k < 14; k++) G.later(k * 0.16, () => explosion(rand(80, 520), o.sy + rand(-40, 40), rand(26, 48), { ground: true }));
  G.later(2.2, () => {
    explosion(o.sx, o.sy, 140, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 200, grow: 260, life: 0.5, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.6; G.shake(24);
  });
  G.later(2.8, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 130, decalRubble(80, 40));
    for (const dx of [-70, 0, 70]) G.smokers.push({ x: o.x + dx, d: o.d, t: 40, rate: 0.05, size: 16, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

// the block, the stacks and the burning columns
function smokestackDrawGround(ctx, G) {
  const o = G.ground.find(q => q.kind === 'cauldron');
  if (o && o.sy > -200 && o.sy < H + 200) {
    drawSpr(ctx, SPR.cauldron, o.sx + 6, o.sy + 8, 0, 1, 0.34, 1, 'shadow');
    drawSpr(ctx, o.vstate === 'wreck' ? SPR.cauldronWreck : SPR.cauldron, o.sx, o.sy);
    if (o.flash > 0) drawSpr(ctx, SPR.cauldron, o.sx, o.sy, 0, 1, 0.2, 1, 'white');
    if (!o.deck && o.vstate !== 'wreck') {
      // the reactor's open: a hot glow through the vents
      ctx.globalCompositeOperation = 'lighter';
      const f = 0.7 + 0.3 * Math.sin(G.t * 9);
      ctx.globalAlpha = o.ph2 ? 0.9 : 0.6;
      ctx.drawImage(SPR.glowO.img, o.sx - 40 * f, o.sy - 30 * f, 80 * f, 60 * f);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    for (const q of o.stacks) {
      if (q.dead) { ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.arc(q.sx, q.sy, 12, 0, TAU); ctx.fill(); continue; }
      drawSpr(ctx, SPR.cstack, q.sx + 5, q.sy + 6, 0, 1, 0.34, 1, 'shadow');
      drawSpr(ctx, SPR.cstack, q.sx, q.sy);
      if (q.flash > 0) drawSpr(ctx, SPR.cstack, q.sx, q.sy, 0, 1, 0.6, 1, 'white');
      // the pilot flame on top
      ctx.globalCompositeOperation = 'lighter';
      const f = rand(0.8, 1.2);
      ctx.drawImage(SPR.glowO.img, q.sx - 8 * f, q.sy - 10 - 8 * f, 16 * f, 16 * f);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

function smokestackDrawAir(ctx, G) {
  const o = G.ground.find(q => q.kind === 'cauldron');
  if (!o) return;
  const jets = o.stacks.map(q => q.jet).concat(o.jet ? [o.jet] : []).filter(Boolean);
  for (const j of jets) drawCauldronJet(ctx, j);
}

function drawCauldronJet(ctx, j) {
  const ang = Math.PI + (j.lean || 0), ax = Math.sin(ang), ay = -Math.cos(ang), len = 900, hw = CAUL.JET_HW;
  const nx = -ay, ny = ax;
  if (j.t < CAUL.JET_WARN) {
    // the lane: dashed edges, blinking faster as it's about to light
    const on = Math.floor(j.t * (j.t > CAUL.JET_WARN - 0.4 ? 16 : 8)) % 2 === 0;
    ctx.strokeStyle = on ? PC.redHi : PC.amber; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(j.x + nx * hw * s, j.y + ny * hw * s); ctx.lineTo(j.x + nx * hw * s + ax * len, j.y + ny * hw * s + ay * len); ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.12; ctx.fillStyle = PC.redHi;
    ctx.beginPath(); ctx.moveTo(j.x + nx * hw, j.y + ny * hw); ctx.lineTo(j.x + nx * hw + ax * len, j.y + ny * hw + ay * len);
    ctx.lineTo(j.x - nx * hw + ax * len, j.y - ny * hw + ay * len); ctx.lineTo(j.x - nx * hw, j.y - ny * hw); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // the burn: a roaring column, brightest at the root
  const u = (j.t - CAUL.JET_WARN) / CAUL.JET_BURN, k = clamp(Math.min(u * 6, (1 - u) * 5), 0, 1);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {
    const v = i / 22, x = j.x + ax * v * len + rand(-4, 4), y = j.y + ay * v * len, w = hw * 2.6 * (1 - v * 0.3) * k * rand(0.85, 1.1);
    ctx.globalAlpha = 0.75 * k;
    ctx.drawImage(SPR.glowO.img, x - w / 2, y - w / 2, w, w);
    if (i % 2 === 0) ctx.drawImage(SPR.glowY.img, x - w / 4, y - w / 4, w / 2, w / 2);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// --- art ----------------------------------------------------------------------
function drawCauldron(g, wreck = false) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-100, -40, 210, 96);
  // the block: a long concrete hall with reactor vessels in a row
  g.beginPath(); g.rect(-98, -44, 196, 88); fillStroke(g, linGrad(g, 0, -44, 0, 44, wreck ? ['#3d3e39', '#292b27'] : ['#88867b', '#5c5d55', '#3d3e39']), '#1b1d1a', 1.4);
  g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = -90; x < 98; x += 18) g.fillRect(x, -44, 2, 88);
  for (const x of [-60, -20, 20, 60]) {
    g.beginPath(); g.ellipse(x, -4, 15, 26, 0, 0, TAU); fillStroke(g, wreck ? '#1b1d1a' : linGrad(g, x - 15, 0, x + 15, 0, ['#4f4e48', '#a09c8d', '#4f4e48']), '#1b1d1a', 1);
    g.fillStyle = wreck ? '#5a2116' : '#383a35'; g.fillRect(x - 15, 6, 30, 3);
  }
  g.fillStyle = wreck ? '#1b1d1a' : '#2f302b'; g.fillRect(-98, 30, 196, 14);
  g.fillStyle = EN_RED; g.fillRect(-98, 26, 196, 3);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.6)'; for (let i = 0; i < 10; i++) g.fillRect(-90 + i * 19, -30 + (i % 3) * 18, 10, 8); }
}
function drawCstack(g) {
  g.beginPath(); g.arc(0, 0, 17, 0, TAU); fillStroke(g, linGrad(g, -17, 0, 17, 0, ['#4f4e48', '#88867b', '#4f4e48']), '#1b1d1a', 1.2);
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, '#383a35', '#1b1d1a', 1);
  g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
  g.fillStyle = '#c75b26'; g.fillRect(-17, -2, 4, 4); g.fillRect(13, -2, 4, 4);
}
function buildSmokestackSprites() {
  SPR.cauldron = new PSprite(212, 100, g => drawCauldron(g));
  SPR.cauldronWreck = new PSprite(212, 100, g => drawCauldron(g, true));
  SPR.cstack = new PSprite(40, 40, drawCstack);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function smokestackInit(G) { G.cauldron = null; wingInit(G); }

function smokestackUpdate(G, dt) {
  // the columns, as marked danger for the test pilot
  const o = G.cauldron;
  if (!o) return;
  G.hazards = [];
  const jets = o.stacks.map(q => q.jet).concat(o.jet ? [o.jet] : []).filter(Boolean);
  for (const j of jets) G.hazards.push({ lane: true, x: j.x, y: j.y, ang: Math.PI + (j.lean || 0), hw: CAUL.JET_HW + 6 });
}

function smokestackStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'cauldron' && !q.dead);
  if (!o) return;
  G.cauldron = o;
  G.showBanner('WARNING', 'The Cauldron', 3, PC.redHi);
  o.vstate = 'fight';
  for (const q of o.stacks) q.deck = false;
  for (const q of G.ground) if (q.cguard) q.deck = false;
  G.later(1.4, () => G.say('tinker', "Those stacks burn off gas straight down the screen, Lead! Watch for the marked lanes and stay out of them!", 'brief'));
  loopWaves(G, [
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'owl', offs: [-60, 60] }, { type: 'transport', x: 300, drop: 'ammoMain' },
    { type: 'sabre', xs: [180, 420] }, { type: 'uturn', left: true, n: 6 }, { type: 'transport', x: 200, drop: 'ammoSpecial' },
  ], 10, () => !o.dead && o.vstate === 'fight', 8);
}

function smokestackBar(G) {
  const o = G.cauldron;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const parts = [o, ...o.stacks];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  return ['THE CAULDRON', hp / max, o.deck ? 'STACKS BURNING: ARMORED' : o.ph2 ? 'OVERPRESSURE' : 'BLOCK OPEN'];
}

function smokestackJumped(G, d) { }
