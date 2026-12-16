'use strict';
// ---------------------------------------------------------------------------
// Operation Iron Tide (Act III, mission 17, long haul): the Directorate's last
// offensive rolls south across the Orlen plain toward Halden. Armor columns
// on every road, rocket artillery in the fields, and behind them the
// Behemoth: a land battleship on four tracks, the size of a city block.
//
// The Behemoth creeps down the screen and stops to fight. Two triple main
// turrets mark where their shells will land; four secondaries fire aimed
// pairs; a missile battery on the stern ripples seekers. Its hull is armored
// until both main turrets and the battery are gone. Partway through, the
// battery's big launcher knocks Tinker out of the sky (scripted: she ejects).
// ---------------------------------------------------------------------------

const IT = {
  RIVER1: 5400, RIVER2: 15200,
  TIDE0: 6400, TIDE1: 12400,
  GRENZ0: 13000, GRENZ1: 16800,
  BOSS: 19600, GEN_END: 24000,
};
const IT_STOPS = [[-1e9, [96, 92, 66]], [IT.TIDE0, [90, 86, 62]], [IT.GRENZ0, [86, 84, 64]], [IT.GRENZ1 + 400, [92, 86, 64]], [1e9, [92, 86, 64]]];

function generateIronTide(seed) {
  const m = act3Map(seed, {
    salt: 0x170e71de, stops: IT_STOPS, end: IT.GEN_END,
    road: { x: 470, amp: 26, to: IT.BOSS + 200 },
    rivers: [{ d: IT.RIVER1, hw: 46 }, { d: IT.RIVER2, hw: 36 }],
    fields: [[200, IT.RIVER1 - 120], [IT.RIVER1 + 140, IT.TIDE1], [IT.GRENZ1 + 200, IT.BOSS + 100]],
    houses: [[1600, 2100], [IT.GRENZ0, IT.GRENZ1]], ruin: false,
    craters: [[IT.TIDE0, IT.TIDE1, 70], [IT.GRENZ1, IT.BOSS + 600, 90]],
    trees: { step: 70, dense: 0.18, skip: [[IT.BOSS - 400, IT.BOSS + 900, 0.92]] },
  });
  m.paintExtra = paintIronTideExtra;
  m.reserve = (x, d, r) => d > IT.BOSS + 100 && Math.abs(x - 300) < 200 + r;
  return m;
}

// the Behemoth's track marks, ploughed down the plain ahead of the boss
function paintIronTideExtra(g, c) {
  const { d0, d1 } = c, a = Math.max(IT.GRENZ1 + 300, d0 - 20), b = Math.min(IT.BOSS + 1200, d1 + 20);
  if (a < b) {
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(30,24,16,0.5)'; g.fillRect(300 + s * 112 - 12, -b, 24, b - a);
      g.fillStyle = 'rgba(14,12,8,0.4)';
      for (let d = Math.ceil(a / 10) * 10; d < b; d += 10) g.fillRect(300 + s * 112 - 12, -d, 24, 3);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
function placeIronTide(m, seed) {
  const R = makeRng(seed ^ 0x17ad1de5);
  const { list, add, reserve, place, finish } = groundPlacer(m);
  const guns = L => L.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-14, 14), opts || {}));
  // a column on the road, heading south at you
  const column = (d0, kinds, speed = 18) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6, tag: ['tank', 'htank'].includes(k) ? 'armor' : null }));
  // tanks deployed in the open, nose south
  const herd = (cx, cd, kinds) => kinds.forEach((k, i) => place(k, cx + (i % 3 - 1) * 60 + R.range(-10, 10), cd + Math.floor(i / 3) * 60, { rot: Math.PI, tag: 'armor' }));

  // --- the Orlen plain
  guns([['aa', 130, 1950], ['aa', 360, 2000], ['flak', 90, 2150], ['sam', 380, 2400], ['ripsaw', 160, 2800, { tag: 'arty' }],
    ['aa', 330, 3200], ['flak', 120, 3600], ['hailstorm', 360, 4000, { tag: 'arty' }], ['sam', 80, 4300], ['aa', 380, 4700]]);
  column(2050, ['tank', 'truck', 'tank', 'scarrier', 'tank']);
  herd(220, 2600, ['tank', 'tank', 'tank']);
  column(3300, ['htank', 'tank', 'mcarrier', 'tank', 'htank']);
  herd(250, 4400, ['tank', 'htank', 'tank']);

  // --- the Tarn crossing (the river at RIVER1)
  guns([['flak', 80, IT.RIVER1 + 600], ['aa', 380, IT.RIVER1 + 640], ['ripsaw', 150, IT.RIVER1 + 800, { tag: 'arty' }]]);

  // --- the iron tide
  column(IT.TIDE0 + 100, ['htank', 'htank', 'scarrier', 'tank', 'htank', 'tank']);
  herd(200, IT.TIDE0 + 500, ['htank', 'tank', 'htank', 'tank']);
  guns([['hailstorm', 110, IT.TIDE0 + 800, { tag: 'arty' }], ['flak', 370, IT.TIDE0 + 900], ['sam', 60, IT.TIDE0 + 1150]]);
  column(IT.TIDE0 + 1500, ['tank', 'htank', 'mcarrier', 'htank', 'tank']);
  guns([['ripsaw', 150, IT.TIDE0 + 1900, { tag: 'arty' }], ['ripsaw', 330, IT.TIDE0 + 2050, { tag: 'arty' }], ['aa', 90, IT.TIDE0 + 2300], ['ftower', 370, IT.TIDE0 + 2500]]);
  herd(240, IT.TIDE0 + 2700, ['htank', 'tank', 'tank', 'htank']);
  column(IT.TIDE0 + 3200, ['htank', 'scarrier', 'htank', 'tank', 'htank']);
  guns([['hailstorm', 130, IT.TIDE0 + 3500, { tag: 'arty' }], ['flak', 370, IT.TIDE0 + 3700], ['sam', 80, IT.TIDE0 + 3950],
    ['ripsaw', 330, IT.TIDE0 + 4300, { tag: 'arty' }], ['aa', 110, IT.TIDE0 + 4500]]);
  herd(220, IT.TIDE0 + 4700, ['tank', 'htank', 'tank', 'tank']);
  column(IT.TIDE0 + 5100, ['htank', 'tank', 'mcarrier', 'htank', 'tank']);
  guns([['hailstorm', 340, IT.TIDE0 + 5400, { tag: 'arty' }], ['flak', 90, IT.TIDE0 + 5600]]);

  // --- Grenz: the village and its garrison
  guns([['aa', 90, IT.GRENZ0 + 900], ['flak', 380, IT.GRENZ0 + 1100], ['sam', 120, IT.GRENZ0 + 1400], ['ripsaw', 360, IT.GRENZ0 + 1700, { tag: 'arty' }],
    ['hailstorm', 370, IT.GRENZ0 + 2300, { tag: 'arty' }], ['flak', 110, IT.GRENZ0 + 2600]]);
  add('flakturm', 160, IT.GRENZ0 + 3300, { fast: 0.7 }); reserve(160, IT.GRENZ0 + 3300, 50);
  column(IT.GRENZ0 + 1200, ['tank', 'htank', 'scarrier', 'htank']);
  column(IT.GRENZ0 + 2500, ['htank', 'tank', 'mcarrier', 'htank']);
  // --- in the Behemoth's wake
  herd(200, IT.GRENZ1 + 400, ['htank', 'htank', 'tank', 'tank']);
  guns([['ripsaw', 380, IT.GRENZ1 + 1250, { tag: 'arty' }], ['flak', 80, IT.GRENZ1 + 1300], ['sam', 400, IT.GRENZ1 + 1500], ['hailstorm', 120, IT.GRENZ1 + 1800, { tag: 'arty' }]]);
  column(IT.GRENZ1 + 1400, ['htank', 'scarrier', 'htank', 'mcarrier']);

  // --- the Behemoth (it creeps in from above when the fight starts)
  const hull = add('behemoth', 300, IT.BOSS + 1000, { tag: 'boss', deck: true, vstate: 'idle', ph2: false, ringT: 3, fanT: 2, trackT: 0 });
  const part = (kind, ox, oy, o = {}) => add(kind, 300 + ox, IT.BOSS + 1000 - oy, Object.assign({ deck: true, hull, ox, oy, trot: Math.PI, fireT: rand(1.5, 3.5) }, o));
  hull.mains = [part('bmain', 0, 96), part('bmain', 0, -70)];
  hull.secs = [part('bsec', -64, 34), part('bsec', 64, 34), part('bsec', -64, -118), part('bsec', 64, -118)];
  hull.battery = part('bmsl', 0, -140);
  hull.tracks = [[-114, -88], [114, -88], [-114, 84], [114, 84]].map(([ox, oy]) => part('btrack', ox, oy, { tag: 'tracks' }));
  const out = finish();
  // the hull goes last, so rounds find its turrets before its deck
  out.splice(out.indexOf(hull), 1); out.push(hull);
  return out;
}

// ---------------------------------------------------------------------------
function ironTideScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is the Directorate's last throw. Everything they have left is rolling south across the Orlen plain for Halden.");
  brief(260, 'holm', "My lads are dug in at Halden, Kestrel, and we can hear their engines from here. Thin them out before they reach us.");
  wave(1250, { type: 'cross', left: true, n: 6 });
  wave(1500, { type: 'sabre', xs: [180, 420] });
  wave(1800, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(2100, { type: 'lancer', xs: [160, 300, 440] });
  wave(2450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  chat(2600, 'enemy', 'Armored Group Orlen to all columns: enemy aircraft over the plain. Keep moving. Halden by nightfall.');
  wave(2800, { type: 'uturn', left: false, n: 6 });
  wave(3150, { type: 'vulture', xs: [300] });
  wave(3500, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(3850, { type: 'sabre', xs: [150, 300, 450] });
  wave(4200, { type: 'cross', left: false, n: 6 });

  brief(4650, 'control', "That's the Tarn ahead, Kestrel. Beyond it the main body of their armor. Our people are calling it the iron tide.");
  wave(5450, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(5750, { type: 'sabre', xs: [200, 400], missile: true });
  wave(6100, { type: 'vulture', xs: [170, 430] });
  wave(6500, { type: 'transport', x: 300, drop: 'ammoSpecial', escorts: true });
  chat(6700, 'tinker', "Lead, there's armor as far as I can see. Pick your shots. We won't get all of it.");
  wave(6900, { type: 'lancer', xs: [160, 440] });
  wave(7300, { type: 'uturn', left: true, n: 6 });
  wave(7700, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(8050, { type: 'sabre', xs: [160, 440] });
  wave(8400, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(8750, { type: 'vulture', xs: [300] });
  wave(9100, { type: 'cross', left: true, n: 6 });
  wave(9500, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(9850, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(10200, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(10550, { type: 'lancer', xs: [160, 300, 440] });
  wave(10950, { type: 'uturn', left: false, n: 6 });
  wave(11350, { type: 'vulture', xs: [170, 430] });
  wave(11750, { type: 'sabre', xs: [200, 400] });

  brief(12450, 'holm', "Kestrel, Holm. Whatever you did out there, the columns hitting Halden are half what they were. My lads are holding.");
  wave(13300, { type: 'cross', left: true, n: 6 });
  wave(13650, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(14000, { type: 'sabre', xs: [160, 440], missile: true });
  wave(14350, { type: 'hover', xs: [180, 420], drop: 'repair' });
  chat(14500, 'enemy', 'Behemoth, this is Grenz. The enemy aircraft is coming your way. Grenz cannot hold.');
  wave(14700, { type: 'vulture', xs: [300] });
  wave(15100, { type: 'uturn', left: false, n: 6 });
  wave(15500, { type: 'lancer', xs: [160, 300, 440] });
  wave(15850, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(16200, { type: 'sabre', xs: [150, 450] });

  brief(16700, 'tinker', "Lead... those aren't road ruts down there. Something wider than a house went through here. Something on tracks.");
  wave(17600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(17950, { type: 'cross', left: true, n: 6 });
  wave(18300, { type: 'vulture', xs: [170, 430] });
  wave(18650, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(19000, { type: 'sabre', xs: [200, 400] });
  S.push({ d: IT.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const IRONTIDE_OBJECTIVES = [
  { id: 'armor', label: 'Break up the armored columns', bonus: 450, frac: 0.5 },
  { id: 'arty', label: 'Silence the rocket artillery', bonus: 400, frac: 0.6 },
  { id: 'tracks', label: "Wreck the Behemoth's tracks", bonus: 400, frac: 0.75 },
];
const IRONTIDE_ZONES = [
  [0, 'The Orlen plain'], [IT.RIVER1 - 300, 'The Tarn crossing'], [IT.TIDE0 - 200, 'The iron tide'],
  [IT.GRENZ0 - 200, 'Grenz'], [IT.GRENZ1 + 200, "The Behemoth's track"], [IT.BOSS - 200, 'The Behemoth'],
];

// ---------------------------------------------------------------------------
// The Behemoth
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  behemoth: { spr: null, hp: 780, rect: [96, 150], score: 20000, credits: 3000, size: 100, update: updateBehemoth, onKill: behemothDown },
  bmain: { spr: null, hp: 200, r: 22, score: 2500, credits: 300, size: 40, update: updateBmain, draw: drawBpart },
  bsec: { spr: null, hp: 90, r: 14, score: 1200, credits: 150, size: 28, update: updateBsec, draw: drawBpart },
  bmsl: { spr: null, hp: 180, rect: [26, 18], score: 2500, credits: 300, size: 40, update: updateBmsl, draw: drawBpart },
  btrack: { spr: null, hp: 160, rect: [12, 54], score: 1500, credits: 200, size: 36, update: updateBtrack, onKill: btrackDown },
});
for (const k of ['behemoth', 'bmain', 'bsec', 'bmsl', 'btrack']) BOSS_PARTS.add(k);

// parts ride on the hull
function bFollow(o) {
  const h = o.hull;
  o.x = h.x + o.ox; o.d = h.d - o.oy; o.sx = o.x; o.sy = groundY(o.d);
  o.tx = o.sx; o.ty = o.sy;
  return h.vstate === 'fight' && Game.player.alive && Game.state === 'play' && h.sy > 120;
}

function updateBehemoth(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 14)) explosion(o.sx + rand(-100, 100), o.sy + rand(-140, 140), rand(18, 34), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight') return false;
  // it rolls down to meet you, slower with each track gone
  const lost = o.tracks.filter(q => q.dead).length;
  if (o.sy < 290 - lost * 30) {
    o.d -= 15 * (1 - lost * 0.22) * dt; o.sy = groundY(o.d);
    o.moving = true;
    o.trackT -= dt;
    if (o.trackT <= 0) {
      o.trackT = 0.25;
      for (const s of [-1, 1]) FX.add({ kind: 'smoke', x: o.sx + s * 112 + rand(-10, 10), y: o.sy - 150, size: 7, grow: 20, life: 1.2, alpha: 0.35, ground: true, layer: 'ground' });
    }
  } else o.moving = false;
  if (!p.alive || G.state !== 'play') return false;
  o.ft = (o.ft || 0) + dt;
  // the big launcher takes Tinker out (once, partway in)
  if (!G.flags.lance && (o.ft > 22 || o.mains.some(q => q.dead)) && o.sy > 150) itLance(G, o);
  if (o.deck && o.mains.every(q => q.dead) && o.battery.dead) {
    o.deck = false; Sfx.alarm();
    G.say('enemy', 'Behemoth, the main battery is lost! The citadel is exposed!', 'chatter');
    G.later(1.2, () => G.say('varga', "Her armor's open, Kestrel! Hit the citadel!", 'chatter'));
  }
  if (!o.ph2 && o.hp < o.def.hp * 0.5) { o.ph2 = true; G.shake(12); G.say('enemy', 'Fire in the engine rooms! Keep firing, keep firing!', 'chatter'); }
  if (!o.deck) {
    o.ringT -= dt;
    if (o.ringT <= 0) {
      o.ringT = (o.ph2 ? 3.2 : 4.2) / G.diff;
      const n = o.ph2 ? 18 : 14, a0 = rand(0, TAU);
      for (let k = 0; k < n; k++) eShot(o.sx, o.sy + 10, a0 + (k / n) * TAU, 140, SPR.bPink, 6, 5);
      Sfx.eshot();
    }
    o.fanT -= dt;
    if (o.fanT <= 0) {
      o.fanT = (o.ph2 ? 2.4 : 3.2) / G.diff;
      eFan(o.sx, o.sy + 40, aimFrom(o.sx, o.sy + 40), o.ph2 ? 7 : 5, 0.7, 200, SPR.bRed, 7);
      Sfx.eshot();
    }
    if (chance(dt * 5)) smokePuff(o.sx + rand(-40, 40), o.sy + rand(-60, 60), rand(10, 14), { alpha: 0.45 });
  }
  return false;
}

// triple main turrets: three marked shells around you
function updateBmain(o, dt) {
  const G = Game, p = G.player;
  const live = bFollow(o);
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 0.9 * dt);
  if (!live) return false;
  o.fireT -= dt;
  if (o.fireT <= 0) {
    o.fireT = rand(4.8, 5.6) / G.diff; o.muzzle = 0.2;
    const spots = [[p.x, p.y], [clamp(p.x + p.vx * 0.8, 40, W - 40), clamp(p.y + p.vy * 0.8, 140, H - 60)], [clamp(p.x + rand(-110, 110), 40, W - 40), clamp(p.y + rand(-80, 60), 140, H - 60)]];
    spots.forEach(([x, y], i) => G.later(i * 0.14, () => { if (G.state === 'play') addMark(x, y, { r: 42, dur: 1.9 + i * 0.1, dmg: 20, src: [o.sx, o.d] }); }));
    G.shake(5); Sfx.cannon();
  }
  return false;
}
function updateBsec(o, dt) {
  const G = Game, p = G.player;
  const live = bFollow(o);
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 1.8 * dt);
  if (!live) return false;
  o.fireT -= dt;
  if (o.fireT <= 0 && Math.abs(angleDiff(o.trot, aimFrom(o.sx, o.sy))) < 0.3) {
    o.k = (o.k || 0) + 1;
    o.fireT = rand(2.6, 3.2) / G.diff; o.muzzle = 0.1;
    const mx = o.sx + dirX(o.trot) * 16, my = o.sy + dirY(o.trot) * 16;
    if (o.k % 3 === 0) flakShell(mx, my, p.x, p.y, 260, 8);
    else for (const k of [-1, 1]) eShot(mx + Math.cos(o.trot) * 3 * k, my + Math.sin(o.trot) * 3 * k, o.trot, 230, SPR.bRed, 7, 5);
    Sfx.cannon();
  }
  return false;
}
function updateBmsl(o, dt) {
  const G = Game;
  const live = bFollow(o);
  o.trot = Math.PI;
  if (!live) return false;
  o.fireT -= dt;
  if (o.fireT <= 0) {
    o.fireT = rand(8.0, 9.0) / G.diff; o.muzzle = 0.2;
    for (let k = 0; k < 3; k++) G.later(k * 0.2, () => {
      if (o.dead || G.state !== 'play') return;
      launchMissile(o.sx + (k % 2 ? 9 : -9), o.sy + 6, Math.PI + (k % 2 ? 0.7 : -0.7));
    });
  }
  return false;
}
function updateBtrack(o, dt) { bFollow(o); return false; }
function btrackDown(o) {
  const G = Game, h = o.hull;
  o.dead = true;
  for (let k = 0; k < 3; k++) G.later(k * 0.15, () => explosion(o.sx + rand(-8, 8), o.sy + rand(-40, 40), rand(18, 26), { ground: true }));
  const n = h.tracks.filter(q => q.dead || q === o).length;
  if (n === 1) G.say('tinker', "Track's off! She's limping, Lead!", 'chatter');
  if (n === 4) G.say('enemy', 'Behemoth is immobilised! All tracks are gone!', 'chatter');
  return false;
}

// Tinker's shot down: a warning, a streak off the stern, a hit she can't shake
function itLance(G, o) {
  G.flags.lance = true;
  const w = G.wing;
  if (!w || w.state !== 'form') return;
  const src = !o.battery.dead ? o.battery : o;
  G.say('tinker', "Big launch off the stern! It's on me. Breaking!", 'chatter');
  G.later(0.9, () => {
    if (G.state !== 'play' || w.state !== 'form') return;
    G.itLance = { x0: src.sx, y0: src.sy, t: 0, dur: 0.55 };
  });
}
function itLanceHit(G) {
  const w = G.wing;
  if (!w || w.state !== 'form') return;
  explosion(w.x, w.y, 34); G.shake(10);
  w.state = 'shot'; w.st = 0; w.vx = (w.x < Game.player.x ? -1 : 1) * 70; w.vy = 50; w.hp = 0;
  Sfx.playerHit();
  G.showNotice('TINKER IS HIT', 'Her jet is going down', PC.redHi);
  G.say('tinker', "I'm hit, I'm hit! She won't answer the stick... I'm punching out!", 'chatter');
  G.later(1.0, () => {
    G.itChute = { x: clamp(w.x, 50, W - 50), y: clamp(w.y, 120, H - 160), vx: w.vx * 0.2, vy: -40, t: 0, fall: 34 };
    G.say('varga', "Tinker's out, she's got a good chute! Kestrel, nobody can reach her while that thing is rolling. Kill it.", 'brief');
  });
}
function updateShotWing(G, dt) {
  const w = G.wing;
  if (!w || w.state !== 'shot') return;
  w.st += dt; w.vy += 120 * dt;
  w.x += w.vx * dt; w.y += w.vy * dt; w.bank = Math.sin(w.st * 9) * 0.9;
  if (chance(dt * 40)) smokePuff(w.x + rand(-5, 5), w.y + rand(-5, 5), rand(6, 10), { alpha: 0.6 });
  if (chance(dt * 20)) FX.add({ kind: 'glow', spr: SPR.glowO, x: w.x, y: w.y, size: rand(10, 16), life: 0.25, alpha: 0.9, layer: 'high' });
  if (w.st > 2.0 || w.y > H + 40) {
    explosion(w.x, w.y, 44, { ground: true });
    if (w.y > 0 && w.y < H) Terrain.decal(w.x, worldD(w.y), 22, decalCrater(16));
    w.state = 'gone';
  }
}

function behemothDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true;
  for (const q of [...o.mains, ...o.secs, o.battery, ...o.tracks]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0; G.marks = [];
  G.say('enemy', 'Behemoth to Orlen... the magazines... ', 'chatter');
  for (let k = 0; k < 18; k++) G.later(k * 0.14, () => explosion(o.sx + rand(-110, 110), o.sy + rand(-150, 150), rand(26, 48), { ground: true }));
  G.later(2.6, () => {
    explosion(o.sx, o.sy, 160, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 220, grow: 300, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.65; G.shake(26);
  });
  G.later(3.2, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 170, decalRubble(110, 150));
    for (const dy of [-90, 0, 90]) G.smokers.push({ x: o.x + rand(-30, 30), d: o.d + dy, t: 50, rate: 0.05, size: 18, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

// --- art ----------------------------------------------------------------------
function drawBehemothHull(g, wreck = false) {
  // bow down: the hull between two track assemblies
  for (const s of [-1, 1]) {
    g.beginPath(); g.roundRect(s * 112 - 15, -160, 30, 320, 8); fillStroke(g, '#1b1d1a', '#0e0f0d', 1.2);
    g.fillStyle = '#383a35'; for (let y = -156; y < 156; y += 9) g.fillRect(s * 112 - 13, y, 26, 4);
    g.beginPath(); g.roundRect(s * 112 - 18, -150, 8 * (s < 0 ? 1 : 1), 300, 3); g.fillStyle = '#2b2c26'; g.fill();
  }
  polyS(g, [[0, 168], [60, 150], [96, 110], [100, -140], [84, -160], [-84, -160], [-100, -140], [-96, 110], [-60, 150]]);
  fillStroke(g, linGrad(g, -100, 0, 100, 0, wreck ? ['#2b2c26', '#3d3e37', '#2b2c26'] : ['#2f3424', '#5d6440', '#2f3424']), '#0e0f0d', 1.6);
  g.fillStyle = 'rgba(0,0,0,0.2)';
  for (let y = -150; y < 150; y += 16) g.fillRect(-92, y, 184, 1.5);
  for (let x = -80; x <= 80; x += 40) g.fillRect(x, -156, 1.5, 300);
  // citadel and bridge
  g.beginPath(); g.roundRect(-34, -22, 68, 60, 6); fillStroke(g, linGrad(g, 0, -22, 0, 38, wreck ? ['#3d3e37', '#1b1d1a'] : ['#717068', '#3d3e37']), '#0e0f0d', 1.2);
  g.beginPath(); g.roundRect(-20, -6, 40, 28, 4); fillStroke(g, '#4f4e48', '#0e0f0d', 1);
  g.fillStyle = wreck ? '#5a2116' : '#2c444c'; g.fillRect(-16, 14, 32, 4);
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 22, -16, 7, 9, 0, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1); g.fillStyle = '#121310'; g.beginPath(); g.ellipse(s * 22, -16, 4, 5, 0, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-100, 60, 200, 4); g.fillRect(-6, 120, 12, 30);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.6)'; for (let i = 0; i < 16; i++) g.fillRect(-80 + (i * 37) % 160, -140 + (i * 53) % 280, 14, 10); }
}
function drawBmainSpr(g) {
  g.beginPath(); g.arc(0, 0, 22, 0, TAU); fillStroke(g, linGrad(g, -22, 0, 22, 0, ['#2f3424', '#6b7349', '#2f3424']), '#0e0f0d', 1.2);
  g.fillStyle = '#121310'; for (const x of [-9, -1.5, 6]) g.fillRect(x, -46, 3.5, 30);
  g.fillStyle = '#3d4230'; g.fillRect(-14, -18, 28, 8);
  g.fillStyle = EN_RED; g.fillRect(-4, 8, 8, 6);
}
function drawBsecSpr(g) {
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#2f3424', '#6b7349', '#2f3424']), '#0e0f0d', 1);
  g.fillStyle = '#121310'; g.fillRect(-4.5, -24, 3, 15); g.fillRect(1.5, -24, 3, 15);
}
function drawBmslSpr(g) {
  g.beginPath(); g.roundRect(-26, -18, 52, 36, 4); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#4c5433', '#2f3424']), '#0e0f0d', 1.2);
  g.fillStyle = '#121310';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { g.beginPath(); g.arc(-19 + c * 7.6, -9 + r * 9, 2.4, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-26, 15, 52, 2);
}
function buildIronTideSprites() {
  SPR.behemoth = new PSprite(240, 340, g => drawBehemothHull(g));
  SPR.behemothWreck = new PSprite(240, 340, g => drawBehemothHull(g, true));
  SPR.bmainSpr = new PSprite(48, 96, drawBmainSpr);
  SPR.bsecSpr = new PSprite(28, 52, drawBsecSpr);
  SPR.bmslSpr = new PSprite(56, 40, drawBmslSpr);
}
function drawBpart(ctx, o) {
  const s = o.kind === 'bmain' ? SPR.bmainSpr : o.kind === 'bsec' ? SPR.bsecSpr : SPR.bmslSpr;
  const rot = o.kind === 'bmsl' ? 0 : o.trot;
  drawSpr(ctx, s, o.sx + 2, o.sy + 3, rot, 1, 0.3, 1, 'shadow');
  drawSpr(ctx, s, o.sx, o.sy, rot);
  if (o.flash > 0) drawSpr(ctx, s, o.sx, o.sy, rot, 1, 0.6, 1, 'white');
  if (o.muzzle > 0) {
    const r = o.kind === 'bmain' ? 46 : 22;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, o.sx + dirX(rot) * r - 12, o.sy + dirY(rot) * r - 12, 24, 24);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function ironTideInit(G) {
  G.behemoth = null; G.itLance = null; G.itChute = null;
  wingInit(G);
  // Tinker can be battered before the Behemoth, but not lost: that's its job
  if (G.wing) G.wing.floor = Math.ceil(G.wing.max * 0.2);
}

function ironTideUpdate(G, dt) {
  const L = G.itLance;
  if (L) {
    L.t += dt;
    const w = G.wing;
    if (w && L.t < L.dur && chance(dt * 60)) {
      const u = L.t / L.dur;
      FX.add({ kind: 'smoke', spr: SPR.steam, x: lerp(L.x0, w.x, u), y: lerp(L.y0, w.y, u), size: 4, grow: 10, life: 0.6, alpha: 0.5, layer: 'high' });
    }
    if (L.t >= L.dur) { G.itLance = null; itLanceHit(G); }
  }
  updateShotWing(G, dt);
  if (G.itChute && !tickPilotChute(G.itChute, dt)) G.itChute = null;
}

function ironTideDrawUnder(ctx, G) {
  const o = G.behemoth || G.ground.find(q => q.kind === 'behemoth');
  if (!o || o.dead || o.sy < -260 || o.sy > H + 260) return;
  const spr = o.vstate === 'wreck' ? SPR.behemothWreck : SPR.behemoth;
  drawSpr(ctx, spr, o.sx + 10, o.sy + 14, 0, 1, 0.34, 1, 'shadow');
  drawSpr(ctx, spr, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, spr, o.sx, o.sy, 0, 1, 0.18, 1, 'white');
  // the treads crawl while she rolls
  if (o.moving) {
    ctx.fillStyle = 'rgba(14,15,13,0.6)';
    const ph = (G.t * 40) % 9;
    for (const s of [-1, 1]) for (let y = -156 + ph; y < 156; y += 9) ctx.fillRect(o.sx + s * 112 - 13, o.sy + y, 26, 2);
  }
  for (const q of o.tracks) if (q.dead) { ctx.fillStyle = 'rgba(14,15,13,0.85)'; ctx.fillRect(q.sx - 15, q.sy - 50, 30, 100); }
}

function ironTideDrawAir(ctx, G) {
  const L = G.itLance, w = G.wing;
  if (L && w) {
    const u = clamp(L.t / L.dur, 0, 1), x = lerp(L.x0, w.x, u), y = lerp(L.y0, w.y, u);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowW.img, x - 9, y - 9, 18, 18);
    ctx.drawImage(SPR.glowO.img, x - 14, y - 14, 28, 28);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (G.itChute) drawPilotChute(ctx, G.itChute);
}

function ironTideStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'behemoth' && !q.dead);
  if (!o) return;
  G.behemoth = o;
  // it starts above the screen and rolls down into view
  o.d = G.rcam + H + 230; o.vstate = 'fight';
  for (const q of [...o.mains, ...o.secs, o.battery, ...o.tracks]) { q.deck = false; bFollow(q); q.active = true; }
  o.active = true;
  G.showBanner('WARNING', 'The Behemoth', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.2, () => G.say('control', "Kestrel, that's a land battleship. Its main guns mark where they'll land: keep out of the rings. The citadel's armored until the main turrets and the missile battery are gone.", 'brief'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'cross', left: false, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial' }, { type: 'vulture', xs: [300] },
  ], 11, () => !o.dead && o.vstate === 'fight', 10);
}

function ironTideBar(G) {
  const o = G.behemoth;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const parts = [o, ...o.mains, ...o.secs, o.battery];
  const hp = parts.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0);
  const max = parts.reduce((s, q) => s + q.def.hp, 0);
  return ['THE BEHEMOTH', hp / max, o.deck ? 'MAIN BATTERY: ARMORED' : o.ph2 ? 'BURNING' : 'CITADEL OPEN'];
}
