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
  // (right after Control's line, so it isn't left waiting in the queue)
  chat(9120, 'enemy', "Enemy still en route! I have an idea. Set the ignition nozzles to manual, quick. We'll have a surprise waiting for them.");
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
const CAUL = {
  HP: 840, STACK: 150,
  // ignition towers: the crews walk the nozzle onto you, then it burns a lane
  JET_WARN: 1.1, JET_BURN: 1.3, JET_HW: 24, JET_DMG: 9, LEAN: 0.3, TURN: 0.9, NOZ: 20,
  // the block's furnace mouth, and the burning slag it lobs
  AP_Y: -4, BOMB_R: 32, BOMB_DMG: 14, BOMB_DUR: 1.75, BOMB_FLY: 0.95, BOMB_GAP: 0.1,
  POOL_R: 26, POOL_LIFE: 1.6, POOL_DMG: 4,
};
// [every, near you, spread wide] for each state of the block
const CAUL_VOLLEY = { deck: [7.0, 2, 2], open: [4.6, 3, 4], ph2: [3.6, 4, 5] };
Object.assign(GROUND_TYPES, {
  cauldron: { spr: null, hp: CAUL.HP, rect: [96, 44], score: 15000, credits: 2200, size: 90, update: updateCauldron, onKill: cauldronDown },
  cstack: { spr: null, hp: CAUL.STACK, r: 18, score: 1500, credits: 220, size: 34, update: updateCstack, onKill: cstackDown },
});
for (const k of ['cauldron', 'cstack']) BOSS_PARTS.add(k);

function placeCauldron(add, reserve) {
  const D = SM.CORE_D;
  const o = add('cauldron', 300, D, { tag: 'boss', deck: true, vstate: 'idle', ringT: 3, fanT: 2, bombT: 4.5, ph2: false, iris: 0, openT: 0 });
  o.stacks = [-150, 0, 150].map((ox, i) => add('cstack', 300 + ox, D + 70, { deck: true, core: o, idx: i, jet: null, jetT: 3 + i * 1.7, lean: 0 }));
  reserve(300, D, 110);
  for (const x of [60, 540]) { add('flakturm', x, D + 30, { deck: true, cguard: true, fast: 0.55 }); reserve(x, D + 30, 50); }
}

const caulMouth = o => [o.sx, o.sy + CAUL.AP_Y];
const nozzleTip = q => [q.sx - Math.sin(q.lean || 0) * CAUL.NOZ, q.sy + Math.cos(q.lean || 0) * CAUL.NOZ];
function mouthFlash(o, size = 22) {
  const [x, y] = caulMouth(o);
  FX.add({ kind: 'glow', spr: SPR.glowY, x, y, size, grow: size * 1.4, life: 0.18, alpha: 0.9, layer: 'high' });
}

function updateCauldron(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-90, 90), o.sy + rand(-30, 30), rand(16, 30), { ground: true });
    return false;
  }
  // the iris: shut while the towers guard the block, part open once they're
  // down, wide open whenever it fires
  o.openT = Math.max(0, o.openT - dt);
  const goal = o.openT > 0 ? 1 : o.deck ? 0 : o.ph2 ? 0.55 : 0.4;
  o.iris += clamp(goal - o.iris, -dt * 4, dt * 4);
  if (o.vstate !== 'fight' || !G.bossOn || !p.alive || G.state !== 'play') return false;
  const live = o.stacks.filter(q => !q.dead).length;
  if (o.deck && live === 0) {
    o.deck = false; Sfx.alarm();
    G.say('tinker', "All three towers are down! The block's open, Lead. Pour it on!", 'chatter');
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true;
    G.shake(10);
    G.say('enemy', 'Cauldron to Leuna control: pressure in the reactor is climbing! We cannot vent it!', 'chatter');
  }
  const fighting = () => !o.dead && o.vstate === 'fight' && G.state === 'play';
  // a ring of rounds out of the furnace mouth (the iris opens for it first)
  o.ringT -= dt;
  if (o.ringT <= 0) {
    const n = o.deck ? 10 : o.ph2 ? 20 : 14, spd = o.ph2 ? 150 : 135;
    o.ringT = (o.deck ? 6 : o.ph2 ? 3.8 : 5.0) / G.diff;
    o.openT = Math.max(o.openT, 0.6);
    G.later(0.25, () => {
      if (!fighting()) return;
      const [cx, cy] = caulMouth(o), a0 = rand(0, TAU);
      for (let k = 0; k < n; k++) eShot(cx, cy, a0 + (k / n) * TAU, spd, SPR.bPink, 6, 5);
      mouthFlash(o); Sfx.eshot();
    });
  }
  if (!o.deck) {
    o.fanT -= dt;
    if (o.fanT <= 0) {
      o.fanT = (o.ph2 ? 2.2 : 2.9) / G.diff;
      const [cx, cy] = caulMouth(o);
      eFan(cx, cy, aimFrom(cx, cy), o.ph2 ? 7 : 5, o.ph2 ? 0.8 : 0.55, 195, SPR.bRed, 7);
      mouthFlash(o, 16); Sfx.eshot();
    }
  }
  // the barrage: burning slag lobbed out of the mouth onto marked rings
  o.bombT -= dt;
  if (o.bombT <= 0) {
    const [every] = CAUL_VOLLEY[o.deck ? 'deck' : o.ph2 ? 'ph2' : 'open'];
    o.bombT = every / G.diff;
    cauldronBarrage(o);
  }
  return false;
}

// Some rings on and around where you're heading, the rest spread wide so
// there's less room to run to. Each one gets a glob of burning slag.
function cauldronBarrage(o) {
  const G = Game, p = G.player;
  const [, nNear, nWide] = CAUL_VOLLEY[o.deck ? 'deck' : o.ph2 ? 'ph2' : 'open'];
  const lead = 0.7, px = p.x + p.vx * lead, py = p.y + p.vy * lead;
  const near = [[0, 0], [-72, -34], [72, -34], [0, -96]].slice(0, nNear)
    .map(([ox, oy]) => [clamp(px + ox + rand(-12, 12), 40, W - 40), clamp(py + oy + rand(-12, 12), 250, H - 50)]);
  const wide = [];
  for (let tries = 0; wide.length < nWide && tries < 80; tries++) {
    const x = rand(50, W - 50), y = rand(260, H - 60);
    if (near.concat(wide).some(s => dist2(s[0], s[1], x, y) < 95 * 95)) continue;
    wide.push([x, y]);
  }
  const spots = [];
  for (let i = 0; i < Math.max(near.length, wide.length); i++) { if (near[i]) spots.push(near[i]); if (wide[i]) spots.push(wide[i]); }
  const src = [o.sx, o.d - CAUL.AP_Y];
  spots.forEach(([x, y], i) => {
    const dur = CAUL.BOMB_DUR + i * CAUL.BOMB_GAP;
    addMark(x, Math.max(40, y - G.scroll * dur), {
      r: CAUL.BOMB_R, dur, dmg: CAUL.BOMB_DMG, src, fly: CAUL.BOMB_FLY, glob: true, arc: 170, scorch: true, onLand: cauldronSplash,
    });
    G.later(dur - CAUL.BOMB_FLY, () => {
      if (o.dead || o.vstate !== 'fight') return;
      mouthFlash(o, 26);
      if (i % 2 === 0) Sfx.cannon();
    });
  });
  o.openT = Math.max(o.openT, CAUL.BOMB_DUR - CAUL.BOMB_FLY + spots.length * CAUL.BOMB_GAP + 0.3);
  if (!G.caulSlagSaid) {
    G.caulSlagSaid = true;
    G.later(0.3, () => G.say('tinker', "The block's lobbing burning slag out of that hatch, Lead! Get clear of the rings!", 'chatter'));
  }
}

// the glob bursts into a pool of fire that burns for a moment
function cauldronSplash(mk) {
  const G = Game, y = groundY(mk.d);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    FX.add({ kind: 'glow', spr: k % 2 ? SPR.glowO : SPR.glowY, x: mk.x + Math.cos(a) * 12, y: y + Math.sin(a) * 9, vx: Math.cos(a) * 70, vy: Math.sin(a) * 50, size: rand(10, 16), grow: 16, life: rand(0.3, 0.5), alpha: 0.9, ground: true, layer: 'low' });
  }
  (G.cPools || (G.cPools = [])).push({ x: mk.x, d: mk.d, r: CAUL.POOL_R, t: 0, life: CAUL.POOL_LIFE, tick: 0, fl: 0, ph: rand(0, TAU) });
  if (!G.caulHiss || G.t - G.caulHiss > 0.5) { G.caulHiss = G.t; Sfx.napalm(); }
}
const poolStrength = f => clamp(f.t / 0.12, 0, 1) * clamp((f.life - f.t) / 0.6, 0, 1);

function updateCauldronPools(G, dt) {
  const L = G.cPools, p = G.player;
  if (!L) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i], y = groundY(f.d), k = poolStrength(f);
    f.t += dt;
    f.fl -= dt;
    if (f.fl <= 0) {
      f.fl = 0.05;
      FX.add({ kind: 'glow', spr: chance(0.55) ? SPR.glowO : SPR.glowY, x: f.x + rand(-0.7, 0.7) * f.r, y: y + rand(-0.5, 0.5) * f.r, vy: rand(-30, -10), size: rand(8, 15) * k, grow: 18, life: rand(0.25, 0.45), alpha: 0.85 * k, ground: true, layer: 'low' });
    }
    f.tick -= dt;
    if (f.tick <= 0 && k > 0.4 && p.alive && dist2(p.x, p.y, f.x, y) < (f.r * 0.85 + 6) ** 2) { f.tick = 0.3; damagePlayer(p, CAUL.POOL_DMG); }
    if (f.t >= f.life) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

// Towers light in turn; once two are down the last one fires twice as often.
// Between burns the crew walks the nozzle round onto you; when it lights,
// the lane is locked where the nozzle points.
function updateCstack(o, dt) {
  const G = Game, p = G.player, c = o.core;
  o.tx = o.sx; o.ty = o.sy;
  if (!c || c.vstate !== 'fight' || !G.bossOn) return false;
  if (chance(dt * 3)) { const [tx, ty] = nozzleTip(o); smokePuff(tx + rand(-4, 4), ty + rand(-4, 4), rand(6, 9), { alpha: 0.3 }); }
  if (!p.alive || G.state !== 'play') return false;
  if (o.jet) { if (cauldronJet(o.jet, dt)) o.jet = null; return false; }
  const want = clamp(angleDiff(Math.PI, headingOf(p.x - o.sx, p.y - o.sy)), -CAUL.LEAN, CAUL.LEAN);
  o.lean += clamp(want - o.lean, -CAUL.TURN * dt, CAUL.TURN * dt);
  const live = c.stacks.filter(q => !q.dead).length;
  o.jetT -= dt * (live === 1 ? 2 : live === 2 ? 1.35 : 1);
  if (o.jetT <= 0) {
    o.jetT = rand(5.0, 6.0) / G.diff;
    const [x, y] = nozzleTip(o);
    o.jet = { x, y, t: 0, lean: o.lean, src: o };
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
  o.jet = null;   // a lane it was about to burn goes with it
  G.shake(8);
  for (let k = 0; k < 4; k++) G.later(k * 0.12, () => explosion(o.sx + rand(-14, 14), o.sy + rand(-20, 10), rand(20, 30), { ground: true }));
  const left = o.core.stacks.filter(q => !q.dead && q !== o).length;
  if (left === 2) G.say('tinker', "One tower down! Two to go, Lead!", 'chatter');
  else if (left === 1) G.say('enemy', 'Cauldron: we have lost two ignition towers! Bring the last nozzle onto him!', 'chatter');
}

function cauldronDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.openT = 0; G.hazards = [];
  for (const q of o.stacks) { q.jet = null; if (!q.dead) killGround(q, true); }
  for (const q of G.ground) if (q.cguard && !q.dead) killGround(q, true);
  G.eBullets.length = 0;
  // slag still in the air comes down harmlessly
  if (G.marks) G.marks = G.marks.filter(mk => !mk.glob);
  G.cPools = [];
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

// the block, its furnace mouth, the towers and the fire pools
function smokestackDrawGround(ctx, G) {
  for (const f of G.cPools || []) {
    const y = groundY(f.d), k = poolStrength(f);
    if (y < -60 || y > H + 60) continue;
    ctx.globalCompositeOperation = 'lighter';
    const fl = 0.85 + 0.15 * Math.sin(G.t * 19 + f.ph), s = f.r * 2.2 * fl * k;
    ctx.globalAlpha = 0.6 * k;
    ctx.drawImage(SPR.glowO.img, f.x - s, y - s * 0.75, s * 2, s * 1.5);
    ctx.globalAlpha = 0.8 * k;
    ctx.drawImage(SPR.glowY.img, f.x - s * 0.45, y - s * 0.35, s * 0.9, s * 0.7);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const o = G.ground.find(q => q.kind === 'cauldron');
  if (!o || o.sy < -200 || o.sy > H + 200) return;
  drawSpr(ctx, SPR.cauldron, o.sx + 6, o.sy + 8, 0, 1, 0.34, 1, 'shadow');
  drawSpr(ctx, o.vstate === 'wreck' ? SPR.cauldronWreck : SPR.cauldron, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, SPR.cauldron, o.sx, o.sy, 0, 1, 0.2, 1, 'white');
  if (o.vstate !== 'wreck') {
    // the furnace glowing through the iris, then the iris blades over it
    const [mx, my] = caulMouth(o), hole = o.iris * 19;
    if (hole > 1) {
      ctx.globalCompositeOperation = 'lighter';
      const f = 0.8 + 0.2 * Math.sin(G.t * (o.ph2 ? 14 : 9)), s = (hole + 4) * f;
      ctx.globalAlpha = o.ph2 ? 1 : 0.85;
      ctx.drawImage(SPR.glowO.img, mx - s, my - s, s * 2, s * 2);
      ctx.drawImage(SPR.glowY.img, mx - s * 0.55, my - s * 0.55, s * 1.1, s * 1.1);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    drawSpr(ctx, SPR.cIris[Math.round(o.iris * (SPR.cIris.length - 1))], mx, my);
  }
  for (const q of o.stacks) {
    if (q.dead) { drawSpr(ctx, SPR.ctowerWreck, q.sx, q.sy); continue; }
    drawSpr(ctx, SPR.cstack, q.sx + 5, q.sy + 6, 0, 1, 0.34, 1, 'shadow');
    drawSpr(ctx, SPR.cstack, q.sx, q.sy);
    drawSpr(ctx, SPR.cnozzle, q.sx + 3, q.sy + 4, q.lean, 1, 0.3, 1, 'shadow');
    drawSpr(ctx, SPR.cnozzle, q.sx, q.sy, q.lean);
    if (q.flash > 0) drawSpr(ctx, SPR.cstack, q.sx, q.sy, 0, 1, 0.6, 1, 'white');
    // the pilot flame at the nozzle, flaring up as it's about to light
    const [tx, ty] = nozzleTip(q), warm = q.jet && q.jet.t < CAUL.JET_WARN ? 1 + q.jet.t / CAUL.JET_WARN : 1;
    ctx.globalCompositeOperation = 'lighter';
    const f = rand(0.8, 1.2) * warm;
    ctx.drawImage(SPR.glowO.img, tx - 8 * f, ty - 8 * f, 16 * f, 16 * f);
    if (warm > 1) ctx.drawImage(SPR.glowY.img, tx - 4 * f, ty - 4 * f, 8 * f, 8 * f);
    ctx.globalCompositeOperation = 'source-over';
  }
}

function caulJets(o) { return o.stacks.filter(q => !q.dead && q.jet).map(q => q.jet); }

function smokestackDrawAir(ctx, G) {
  const o = G.ground.find(q => q.kind === 'cauldron');
  if (!o) return;
  for (const j of caulJets(o)) drawCauldronJet(ctx, j);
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
  // the block: a long concrete hall, reactor vessels either side of the furnace
  g.beginPath(); g.rect(-98, -44, 196, 88); fillStroke(g, linGrad(g, 0, -44, 0, 44, wreck ? ['#3d3e39', '#292b27'] : ['#88867b', '#5c5d55', '#3d3e39']), '#1b1d1a', 1.4);
  g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = -90; x < 98; x += 18) g.fillRect(x, -44, 2, 88);
  for (const x of [-76, -50, 50, 76]) {
    g.beginPath(); g.ellipse(x, -4, 11, 26, 0, 0, TAU); fillStroke(g, wreck ? '#1b1d1a' : linGrad(g, x - 11, 0, x + 11, 0, ['#4f4e48', '#a09c8d', '#4f4e48']), '#1b1d1a', 1);
    g.fillStyle = wreck ? '#5a2116' : '#383a35'; g.fillRect(x - 11, 6, 22, 3);
  }
  // the furnace mouth: an armored collar round a deep pit
  const my = CAUL.AP_Y;
  g.beginPath();
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU; g.lineTo(Math.cos(a) * 34, my + Math.sin(a) * 34); }
  g.closePath();
  fillStroke(g, wreck ? '#2b2c28' : linGrad(g, -30, my - 34, 30, my + 34, ['#a09c8d', '#5c5d55', '#33342f']), '#1b1d1a', 1.4);
  g.beginPath(); g.arc(0, my, 27, 0, TAU); fillStroke(g, wreck ? '#1b1d1a' : '#2a2b27', '#0e0f0d', 1);
  if (!wreck) {
    g.fillStyle = '#c9a23a';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      g.save(); g.translate(Math.cos(a) * 30.5, my + Math.sin(a) * 30.5); g.rotate(a); g.fillRect(-1.5, -3, 3, 6); g.restore();
    }
  }
  g.beginPath(); g.arc(0, my, 22, 0, TAU); g.fillStyle = wreck ? '#3a1a10' : '#0e0f0d'; g.fill();
  g.fillStyle = wreck ? '#1b1d1a' : '#2f302b'; g.fillRect(-98, 30, 196, 14);
  g.fillStyle = EN_RED; g.fillRect(-98, 26, 196, 3);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.6)'; for (let i = 0; i < 10; i++) g.fillRect(-90 + i * 19, -30 + (i % 3) * 18, 10, 8); }
}

// The furnace iris: six blades that swing back from the middle. open: 0..1
function drawCauldronIris(g, open) {
  const R = 23, rh = Math.max(0.5, open * 19), tw = 0.95, n = 6;
  const P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU;
    const [ix0, iy0] = P(rh, a0), [ox0, oy0] = P(R, a0 + tw), [ox1, oy1] = P(R, a1 + tw), [ix1, iy1] = P(rh, a1);
    const [cx0, cy0] = P((rh + R) * 0.55, a0 + tw * 0.35), [cx1, cy1] = P((rh + R) * 0.55, a1 + tw * 0.35);
    g.beginPath();
    g.moveTo(ix0, iy0);
    g.quadraticCurveTo(cx0, cy0, ox0, oy0);
    g.arc(0, 0, R, a0 + tw, a1 + tw);
    g.quadraticCurveTo(cx1, cy1, ix1, iy1);
    g.arc(0, 0, rh, a1, a0, true);
    g.closePath();
    fillStroke(g, linGrad(g, -R, -R, R, R, i % 2 ? ['#7d7a6f', '#4a4b45'] : ['#6a685f', '#3d3e39']), '#1b1d1a', 1);
  }
}

// An ignition tower from above: a lattice on four legs, a turntable on top.
function drawCtower(g, wreck = false) {
  const s = 15;
  const beam = (x0, y0, x1, y1, w, c) => {
    g.lineCap = 'square';
    g.strokeStyle = '#1b1d1a'; g.lineWidth = w + 1.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  if (wreck) {
    g.fillStyle = 'rgba(20,18,16,0.7)'; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
    beam(-s, -s, s, -s + 6, 2.4, '#3d3e39'); beam(s, s, -4, -2, 2.4, '#3d3e39'); beam(-s, s, 6, 10, 2.4, '#5a2116'); beam(-s, -s, -s + 3, s, 2.4, '#3d3e39');
    for (const [x, y] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { g.beginPath(); g.rect(x - 3, y - 3, 6, 6); fillStroke(g, '#2b2c28', '#0e0f0d', 1); }
    return;
  }
  for (const [x0, y0, x1, y1] of [[-s, -s, s, -s], [s, -s, s, s], [s, s, -s, s], [-s, s, -s, -s]]) beam(x0, y0, x1, y1, 2.6, '#6e6c63');
  beam(-s, -s, s, s, 2, '#55554e'); beam(s, -s, -s, s, 2, '#55554e');
  for (const [x, y] of [[-s, -s], [s, -s], [s, s], [-s, s]]) { g.beginPath(); g.rect(x - 3.5, y - 3.5, 7, 7); fillStroke(g, '#4a4b45', '#1b1d1a', 1); }
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, linGrad(g, -11, -11, 11, 11, ['#8a877b', '#4f4e48']), '#1b1d1a', 1.2);
  g.fillStyle = '#c9a23a';
  for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; g.fillRect(Math.cos(a) * 9 - 1, Math.sin(a) * 9 - 1, 2, 2); }
}

// the nozzle on its turntable, pointing down the sprite
function drawCnozzle(g) {
  g.beginPath(); g.moveTo(-5, 2); g.lineTo(5, 2); g.lineTo(3.6, 19); g.lineTo(-3.6, 19); g.closePath();
  fillStroke(g, linGrad(g, -5, 0, 5, 0, ['#3d3e39', '#8a877b', '#3d3e39']), '#1b1d1a', 1);
  g.beginPath(); g.rect(-5.5, 18, 11, 5); fillStroke(g, '#2f302b', '#0e0f0d', 1);
  g.fillStyle = '#c75b26'; g.fillRect(-4.5, 10, 9, 2.5);
  g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); fillStroke(g, linGrad(g, -7, -7, 7, 7, ['#9a978a', '#55554e']), '#1b1d1a', 1);
  g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fillStyle = '#2f302b'; g.fill();
}

function buildSmokestackSprites() {
  SPR.cauldron = new PSprite(212, 100, g => drawCauldron(g));
  SPR.cauldronWreck = new PSprite(212, 100, g => drawCauldron(g, true));
  SPR.cIris = [0, 1, 2, 3, 4, 5, 6].map(k => new PSprite(56, 56, g => drawCauldronIris(g, k / 6)));
  SPR.cstack = new PSprite(44, 44, g => drawCtower(g));
  SPR.ctowerWreck = new PSprite(44, 44, g => drawCtower(g, true));
  SPR.cnozzle = new PSprite(30, 52, drawCnozzle, { steps: 128 });
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function smokestackInit(G) { G.cauldron = null; G.cPools = []; G.caulSlagSaid = false; wingInit(G); }

function smokestackUpdate(G, dt) {
  updateCauldronPools(G, dt);
  // the block's lights in the dark: the furnace, the pilot flames, the pools
  G.lights.length = 0;
  const o = G.cauldron || G.ground.find(q => q.kind === 'cauldron');
  if (o && !o.dead && o.vstate !== 'wreck' && o.sy > -150 && o.sy < H + 150) {
    const [mx, my] = caulMouth(o);
    G.lights.push({ x: mx, y: my, r: 26 + 50 * o.iris, a: 0.3 + 0.6 * o.iris });
    for (const q of o.stacks) if (!q.dead) { const [tx, ty] = nozzleTip(q); G.lights.push({ x: tx, y: ty, r: q.jet && !q.jet.lit ? 50 : 30, a: 0.75 }); }
  }
  for (const f of G.cPools) G.lights.push({ x: f.x, d: f.d, r: f.r * 2.6, a: 0.85 * poolStrength(f) });
  // the lanes and pools, as marked danger for the test pilot
  if (!G.cauldron) return;
  G.hazards = [];
  for (const j of caulJets(G.cauldron)) G.hazards.push({ lane: true, x: j.x, y: j.y, ang: Math.PI + (j.lean || 0), hw: CAUL.JET_HW + 6 });
  for (const f of G.cPools) G.hazards.push({ x: f.x, y: groundY(f.d), r: f.r });
}

function smokestackStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'cauldron' && !q.dead);
  if (!o) return;
  G.cauldron = o;
  G.showBanner('WARNING', 'The Cauldron', 3, PC.redHi);
  o.vstate = 'fight';
  G.engageWhen(() => bossInView([o, ...o.stacks]));
  for (const q of o.stacks) q.deck = false;
  for (const q of G.ground) if (q.cguard) q.deck = false;
  G.later(2.2, () => G.say('tinker', "They've turned those ignition towers on us, Lead! The nozzles burn a lane where they point. Watch for the markings and stay out!", 'brief'));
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
  return ['THE CAULDRON', hp / max, o.deck ? 'TOWERS BURNING: ARMORED' : o.ph2 ? 'OVERPRESSURE' : 'BLOCK OPEN'];
}

function smokestackJumped(G, d) { }
