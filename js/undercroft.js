'use strict';
// ---------------------------------------------------------------------------
// Operation Undercroft (Act III, mission 19): the Directorate's weapons works,
// dug into the Vossberg hills. Tinker is back on the radar scope at Harrow
// with her leg in plaster; you fly alone.
//
// The hillside rises in steps, and each rock face is set with blast doors.
// Shut, they're armored. When their lamps flash they open to launch: a
// ripple of missiles, a fighter, or a tank rolling out. Hit them while
// they're open. Behind the halls, the air vents that keep the factory
// breathing.
//
// Boss: the Argus, a prototype laser turret under an armored dome. Its beam
// tracks you, locks, and fires; after each shot its iris opens to vent heat,
// and only then can it be hurt. Four coolant pumps keep it cool: each one you
// wreck leaves the iris open longer and slows the next shot. At half health
// it starts sweeping the beam across a wedge.
// ---------------------------------------------------------------------------

const UC = {
  ROWS: [2500, 3700, 6100, 7300],     // rock faces with blast doors (world d of the face's foot)
  HALLS0: 4300, HALLS1: 5500,
  BOSS: 8700, GEN_END: 12600,
  DOME: 9330,                         // the Argus (screen y ≈ 250 once the scroll stops)
  FACE_H: 72,
};
const UC_STOPS = [[-1e9, [86, 84, 62]], [UC.ROWS[0], [82, 80, 62]], [UC.HALLS0, [88, 86, 70]], [UC.ROWS[2], [80, 78, 60]], [1e9, [76, 74, 58]]];
const ARG = { CHARGE: 1.6, LOCK: 0.45, FIRE: 0.8, VENT: 2.1, IDLE: 1.5, HW: 15, DMG: 9, MAXA: 1.15, SWEEP: 0.55, RANGE: 1000 };

// door positions: [row index, x, load]
const UC_DOORS = [
  [0, 180, 'msl'], [0, 420, 'jet'],
  [1, 120, 'tank'], [1, 300, 'msl'], [1, 480, 'jet'],
  [2, 150, 'jet'], [2, 330, 'tank'], [2, 500, 'msl'],
  [3, 110, 'msl'], [3, 290, 'jet'], [3, 470, 'tank'],
];

function generateUndercroft(seed) {
  const lots = UC_DOORS.map(([r, x]) => [UC.ROWS[r] - 110, UC.ROWS[r] - 4, x - 38, x + 38, 'g']);
  lots.push([UC.HALLS0 + 100, UC.HALLS0 + 420, 60, 300], [UC.HALLS0 + 650, UC.HALLS0 + 980, 300, 560]);
  lots.push([UC.DOME - 260, UC.DOME - 10, 60, 540, 'g']);
  const m = act3Map(seed, {
    salt: 0x0dc20f75, stops: UC_STOPS, end: UC.GEN_END, noRoad: true,
    rail: { x: 540, amp: 8, to: UC.DOME - 120 },
    rocks: [[600, UC.ROWS[0] - 160, 14, 26, 60], [UC.ROWS[0] + 80, UC.ROWS[1] - 160, 9, 26, 56], [UC.ROWS[1] + 80, UC.HALLS0, 7, 24, 50],
      [UC.HALLS1 + 100, UC.ROWS[2] - 160, 8, 26, 56], [UC.ROWS[2] + 80, UC.ROWS[3] - 160, 9, 26, 60], [UC.ROWS[3] + 80, UC.BOSS + 200, 10, 26, 60]],
    lots,
    craters: [[1500, UC.BOSS, 50]],
    trees: { step: 64, dense: 0.2, cols: SNOW_TREES, skip: [[UC.DOME - 400, UC.DOME + 400, 0.95]] },
  });
  m.paintExtra = paintUndercroftExtra;
  // nothing grows or is placed on a rock face
  m.reserve = (x, d, r) => UC.ROWS.some(f => d > f - 12 - r && d < f + UC.FACE_H + 12 + r) || (d > UC.DOME - 30 - r);
  return m;
}

// a rock face across the valley: the step up to the next terrace
function paintUcFace(g, d, h, R) {
  const y = -d;
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-20, y - 4, W + 40, 18);   // its shadow on the ground below
  g.fillStyle = '#383a35'; g.beginPath(); g.moveTo(-20, y);
  for (let x = -20; x <= W + 20; x += 16) g.lineTo(x, y - 2 + Math.sin(x * 0.09 + d) * 3);
  for (let x = W + 20; x >= -20; x -= 16) g.lineTo(x, y - h + Math.sin(x * 0.05 + d * 0.3) * 6);
  g.closePath(); g.fill();
  // strata and cracks
  g.fillStyle = '#2b2c26';
  for (let i = 0; i < 26; i++) g.fillRect(R.range(-20, W), y - R.range(6, h - 6), R.range(16, 60), 2);
  g.fillStyle = '#4f4e48';
  for (let i = 0; i < 18; i++) g.fillRect(R.range(-20, W), y - R.range(8, h - 8), R.range(8, 30), 1.5);
  // the lip of the terrace above, catching the light
  g.strokeStyle = '#88867b'; g.lineWidth = 2.5; g.beginPath();
  for (let x = -20; x <= W + 20; x += 16) { const yy = y - h + Math.sin(x * 0.05 + d * 0.3) * 6; if (x === -20) g.moveTo(x, yy); else g.lineTo(x, yy); }
  g.stroke();
}

function paintUndercroftExtra(g, c) {
  const { m, d0, d1 } = c;
  for (const f of UC.ROWS) {
    if (f + UC.FACE_H + 20 < d0 || f - 30 > d1) continue;
    paintUcFace(g, f, UC.FACE_H, makeRng(f * 7 + 3));
    // where the rail runs into the face: a tunnel portal
    const rx = m.railX(f);
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.roundRect(rx - 13, -f - 26, 26, 26, [12, 12, 0, 0]); g.fill();
    g.strokeStyle = '#717068'; g.lineWidth = 3; g.beginPath(); g.arc(rx, -f - 13, 14, Math.PI, TAU); g.stroke();
  }
  // the great face over the Argus, and the dome's ring of concrete
  const top = UC.DOME + 40;
  if (top + 360 > d0 && top - 120 < d1) {
    paintUcFace(g, top, 340, makeRng(0xa49a5));
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(306, -UC.DOME + 10, 82, 66, 0, 0, TAU); g.fill();
    g.fillStyle = '#5d5c55'; g.beginPath(); g.ellipse(300, -UC.DOME, 78, 62, 0, 0, TAU); g.fill();
    g.fillStyle = '#4a4942'; g.beginPath(); g.ellipse(300, -UC.DOME, 64, 50, 0, 0, TAU); g.fill();
    g.fillStyle = PC.yellow; for (let a = 0; a < TAU; a += TAU / 16) g.fillRect(300 + Math.cos(a) * 71 - 2, -UC.DOME + Math.sin(a) * 56 - 2, 4, 4);
    // coolant pipes from the pumps into the dome
    g.strokeStyle = '#2c444c'; g.lineWidth = 6;
    for (const [px, pd] of UC_PUMPS) { g.beginPath(); g.moveTo(px, -pd); g.lineTo(300 + Math.sign(px - 300) * 50, -UC.DOME + 20); g.stroke(); }
    g.strokeStyle = '#4a6769'; g.lineWidth = 2;
    for (const [px, pd] of UC_PUMPS) { g.beginPath(); g.moveTo(px, -pd - 1); g.lineTo(300 + Math.sign(px - 300) * 50, -UC.DOME + 19); g.stroke(); }
  }
  return null;
}

const UC_PUMPS = [[120, UC.DOME - 70], [480, UC.DOME - 70], [205, UC.DOME - 175], [395, UC.DOME - 175]];

// clusters for the halls: [kind, dx, dd]
const UC_POWER = [['turbine', 0, 0], ['xformer', -58, 36], ['xformer', 58, 36], ['xformer', 0, -40]];
const UC_FUEL = [['fuel', -40, 0], ['fuel', 0, 22], ['fuel', 40, 0], ['gastank', 0, -34]];

// ---------------------------------------------------------------------------
function placeUndercroft(m, seed) {
  const R = makeRng(seed ^ 0x0dc2a11);
  const { add, reserve, place, finish } = groundPlacer(m);
  const radius = def => def.r || Math.max(def.rect[0], def.rect[1]);
  const guns = L => L.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-12, 12), opts || {}));
  const cluster = (T, cx, cd, tag) => {
    for (const [kind, dx, dd] of T) { add(kind, cx + dx, cd + dd, { tag }); reserve(cx + dx, cd + dd, radius(GROUND_TYPES[kind]) - 4); }
  };
  // blast doors, set in the foot of each face
  for (const [r, x, load] of UC_DOORS) {
    add('ucdoor', x, UC.ROWS[r] + 20, { load, tag: 'doors', ph: 'shut', cd: rand(0.6, 2.4), every: [6, 9], deck: true, slide: 0 });
  }

  // (nothing that shoots comes on screen during the opening briefings: no
  // guns below 2250; none from 4900 to 5450 or above 8700 but the Argus's own)
  // --- the north slope
  guns([['aa', 120, 2280], ['flak', 400, 2330], ['sam', 260, 2420]]);
  guns([['flak', 90, 2750], ['ripsaw', 330, 2900], ['aa', 470, 3050], ['sam', 150, 3250], ['htank', 380, 3400, { rot: Math.PI }], ['aa', 230, 3550]]);
  // --- the second terrace, then the halls
  guns([['flak', 420, 3950], ['aa', 160, 4050], ['hailstorm', 300, 4200]]);
  cluster(UC_POWER, 180, UC.HALLS0 + 260, null);
  cluster(UC_FUEL, 430, UC.HALLS0 + 820, null);
  for (const [x, d] of [[440, UC.HALLS0 + 180], [90, UC.HALLS0 + 500], [330, UC.HALLS0 + 560], [150, UC.HALLS0 + 900], [520, UC.HALLS0 + 1100], [260, UC.HALLS0 + 1180]]) {
    add('ucvent', x, d, { tag: 'vents' }); reserve(x, d, 22);
  }
  guns([['aa', 60, UC.HALLS0 + 380], ['flak', 520, UC.HALLS0 + 460]]);
  guns([['aa', 120, 5480], ['flak', 460, 5560], ['sam', 300, 5700], ['ripsaw', 90, 5880]]);
  // --- the upper terraces
  guns([['flak', 430, 6350], ['aa', 230, 6450], ['htank', 100, 6600, { rot: Math.PI }], ['sam', 470, 6750], ['hailstorm', 300, 6950], ['aa', 60, 7100]]);
  guns([['flak', 160, 7550], ['aa', 420, 7650], ['ripsaw', 290, 7800], ['sam', 100, 7950], ['flak', 480, 8050]]);

  // --- the Argus and its coolant pumps
  const argus = add('argus', 300, UC.DOME, { tag: 'boss', deck: true, vstate: 'idle', mode: 'idle', st: 0, idle: 2.5, aim: Math.PI, fa: Math.PI, sweep: 0, fanT: 2, tick: 0, ph2: false });
  reserve(300, UC.DOME, 80);
  argus.pumps = UC_PUMPS.map(([x, d]) => { const q = add('ucpump', x, d, { tag: 'pumps', argus }); reserve(x, d, 28); return q; });
  argus.doors = [[160, 'jet'], [440, 'msl']].map(([x, load]) => add('ucdoor', x, UC.DOME + 52, { load, ph: 'shut', cd: rand(2, 4), every: [5, 7.5], deck: true, slide: 0, boss: true }));
  argus.towers = [[50, UC.DOME - 140], [550, UC.DOME - 140], [40, UC.DOME - 20], [560, UC.DOME - 20]].map(([x, d], i) => { const q = add(i < 2 ? 'flak' : 'aa', x, d, {}); reserve(x, d, 24); return q; });
  const out = finish();
  out.splice(out.indexOf(argus), 1); out.push(argus);
  return out;
}

// ---------------------------------------------------------------------------
function undercroftScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is the Undercroft: their weapons works, dug into the Vossberg hills. Whatever the intercepts call Aurora is built in there. Close it down.");
  brief(300, 'tinker', "Lead, it's Tinker, on the scope at Harrow with my leg up. Those hills are full of blast doors. They're armored shut, but when the lamps flash they open to launch: hit them then.");
  wave(1500, { type: 'cross', left: true, n: 5 });
  wave(1750, { type: 'sabre', xs: [180, 420] });
  wave(2000, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(2050, 'enemy', 'Undercroft control: enemy aircraft over the north slope. Launch bays only. All other doors stay shut.');
  wave(2300, { type: 'lancer', xs: [160, 300, 440] });
  wave(2650, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(2950, { type: 'uturn', left: false, n: 5 });
  wave(3250, { type: 'cross', left: true, n: 5 });
  wave(3550, { type: 'vulture', xs: [300] });
  wave(3850, { type: 'cross', left: false, n: 5 });

  brief(4100, 'tinker', "You're over the halls now, Lead. See those grates? Air shafts for the factory floor. Every one you crack, the night shift works in the dark.");
  wave(4700, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(5000, { type: 'sabre', xs: [180, 420] });
  chat(5150, 'enemy', 'Halls three and four, ventilation is failing. Shift supervisors, move your people to the lower galleries.');
  wave(5300, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(5600, { type: 'lancer', xs: [180, 420] });
  wave(5900, { type: 'uturn', left: true, n: 6 });
  wave(6250, { type: 'hover', xs: [200, 400] });
  chat(6400, 'enemy', 'Control to the Argus test bay. Bring it up. I do not care what Dr. Sand says about the coolant. Bring it up now.');
  wave(6550, { type: 'vulture', xs: [170, 430] });
  wave(6850, { type: 'transport', x: 300, drop: 'ammoSpecial', escorts: true });
  wave(7150, { type: 'cross', left: true, n: 6 });
  wave(7450, { type: 'sabre', xs: [200, 400] });
  wave(7700, { type: 'hover', xs: [180, 420], drop: 'repair' });

  brief(7850, 'tinker', "Lead, there's a heat source dead ahead like nothing I've seen on this scope. Something under a dome... and it's getting hotter.");
  S.push({ d: UC.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const UNDERCROFT_OBJECTIVES = [
  { id: 'doors', label: 'Blow in the blast doors', bonus: 450, frac: 0.5 },
  { id: 'vents', label: 'Crack the air shafts', bonus: 350, frac: 0.6 },
  { id: 'pumps', label: "Wreck the Argus's coolant pumps", bonus: 400, frac: 0.75 },
];
const UNDERCROFT_ZONES = [
  [0, 'The Vossberg hills'], [UC.ROWS[0] - 300, 'The north slope'], [UC.HALLS0 - 200, 'The halls'], [UC.ROWS[2] - 300, 'The upper terraces'], [UC.BOSS - 100, 'The Argus'],
];

// ---------------------------------------------------------------------------
// Blast doors
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  ucdoor: { spr: null, hp: 60, rect: [26, 11], score: 1200, credits: 160, size: 34, update: updateUcDoor, draw: drawUcDoor, onKill: ucDoorDown },
  ucvent: { spr: 'ucVent', hp: 45, r: 17, score: 600, credits: 90, size: 30, sh: 2, chain: 60, chainDmg: 18, stack: [[0, 0]], stackRate: 2.5, steam: true },
  ucpump: { spr: null, hp: 150, r: 22, score: 2000, credits: 260, size: 38, update: updateUcPump, draw: drawUcPump, onKill: ucPumpDown },
  argus: { spr: null, hp: 760, r: 40, score: 25000, credits: 3500, size: 90, update: updateArgus, draw: drawArgus, onKill: argusDown },
});
for (const k of ['ucpump', 'argus']) BOSS_PARTS.add(k);

// a tank rolling out of its door, then fighting as any heavy tank
const UC_ROLL = Object.assign({}, GROUND_TYPES.htank, {
  update(o, dt) {
    if (o.roll > 0) {
      const s = 34 * dt;
      o.d -= s; o.roll -= s; o.sy = groundY(o.d);
      if (chance(dt * 10)) FX.add({ kind: 'smoke', x: o.sx + rand(-8, 8), y: o.sy - 18, size: 4, grow: 12, life: 0.8, alpha: 0.35, ground: true, layer: 'ground' });
    }
    return true;
  },
});

function updateUcDoor(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  o.slide = approach(o.slide, o.ph === 'open' ? 1 : 0, 7, dt);
  const live = G.player.alive && G.state === 'play' && o.sy > 50 && o.sy < 470 && (!o.boss || G.flags.ucFight);
  o.cd -= dt;
  if (o.ph === 'shut') {
    o.deck = true;
    if (live && o.cd <= 0) { o.ph = 'warn'; o.cd = 1.2; }
  } else if (o.ph === 'warn') {
    if (o.cd <= 0) { o.ph = 'open'; o.cd = 3.0; o.deck = false; o.fired = false; o.openT = 0; }
  } else if (o.ph === 'open') {
    o.openT += dt;
    if (!o.fired && o.openT > 0.6) { o.fired = true; if (live) ucLaunch(o); }
    if (o.cd <= 0) { o.ph = 'shut'; o.deck = true; o.cd = rand(o.every[0], o.every[1]); }
  }
  return false;
}

function ucLaunch(o) {
  const G = Game;
  if (o.load === 'msl') {
    for (let k = 0; k < 2; k++) G.later(k * 0.25, () => { if (!o.dead) launchMissile(o.sx + (k ? 10 : -10), o.sy + 8, Math.PI + (k ? 0.35 : -0.35), {}); });
    Sfx.missile();
  } else if (o.load === 'jet') {
    const side = o.sx < W / 2 ? 1 : -1;
    spawnAir('sabre', bezPath([o.sx, o.sy + 4], [o.sx + side * 30, o.sy + 220], [o.sx + side * 250, H + 90], 2.9), { fireT: 0.8, volley: 0, missile: false });
    Sfx.flyby();
  } else if (o.load === 'tank') {
    G.ground.push(makeGround('htank', o.x, o.d - 4, { def: UC_ROLL, active: true, rot: Math.PI, trot: Math.PI, roll: 64, sx: o.x, sy: o.sy + 4 }));
  }
}

function ucDoorDown(o) {
  o.dead = true;
  explosion(o.sx, o.sy, 34, { ground: true });
  explosion(o.sx + rand(-14, 14), o.sy + 4, 22, { ground: true });
  Terrain.decal(o.x, o.d, 40, decalBlownDoor);
  Game.smokers.push({ x: o.x, d: o.d, t: rand(8, 12), rate: 0.08, size: 9, cd: 0 });
  return false;
}
function decalBlownDoor(g, x, y) {
  g.fillStyle = '#0e0f0d'; g.fillRect(x - 24, y - 10, 48, 20);
  g.fillStyle = '#5a2116'; g.fillRect(x - 18, y - 6, 36, 8);
  g.fillStyle = '#2b2c26'; g.fillRect(x - 30, y + 6, 14, 6); g.fillRect(x + 14, y + 4, 16, 7);
  g.fillStyle = 'rgba(14,12,8,0.5)'; g.beginPath(); g.ellipse(x, y + 18, 30, 12, 0, 0, TAU); g.fill();
}

function drawUcDoor(ctx, o) {
  const s = o.slide;
  // the bay behind the doors
  if (s > 0.02) {
    ctx.fillStyle = '#0e0f0d'; ctx.fillRect(o.sx - 24, o.sy - 10, 48, 20);
    ctx.fillStyle = 'rgba(199,91,38,0.5)'; ctx.fillRect(o.sx - 18 * s, o.sy - 6, 36 * s, 10);
  }
  // two leaves sliding apart
  const off = s * 22;
  for (const side of [-1, 1]) drawSpr(ctx, SPR.ucLeaf, o.sx + side * (12 + off), o.sy, 0, 1, 1, side);
  if (o.flash > 0) for (const side of [-1, 1]) drawSpr(ctx, SPR.ucLeaf, o.sx + side * (12 + off), o.sy, 0, 1, 0.5, side, 'white');
  // warning lamps either side of the frame
  const lit = o.ph === 'warn' ? Math.floor(Game.t * 10) % 2 === 0 : o.ph === 'open';
  ctx.fillStyle = '#2b2c26'; ctx.fillRect(o.sx - 30, o.sy - 12, 4, 6); ctx.fillRect(o.sx + 26, o.sy - 12, 4, 6);
  if (lit) {
    ctx.fillStyle = PC.amber; ctx.fillRect(o.sx - 29, o.sy - 11, 2, 4); ctx.fillRect(o.sx + 27, o.sy - 11, 2, 4);
    ctx.globalCompositeOperation = 'lighter';
    for (const x of [o.sx - 28, o.sx + 28]) ctx.drawImage(SPR.glowO.img, x - 9, o.sy - 18, 18, 18);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
// The Argus
// ---------------------------------------------------------------------------
function updateUcPump(o, dt) {
  o.spin = (o.spin || 0) + dt * 7;
  o.tx = o.sx; o.ty = o.sy;
  if (chance(dt * 2)) smokePuff(o.sx + rand(-6, 6), o.sy + rand(-6, 6), rand(6, 9), { spr: SPR.steam, alpha: 0.3, vy: -6 });
  return false;
}
function ucPumpDown(o) {
  const G = Game, a = o.argus;
  Terrain.decal(o.x, o.d + 10, 40, (g, x, y) => {
    g.fillStyle = 'rgba(123,149,140,0.45)'; g.beginPath(); g.ellipse(x + 6, y + 8, 30, 18, 0.4, 0, TAU); g.fill();
  });
  for (let k = 0; k < 6; k++) G.later(k * 0.1, () => smokePuff(o.sx + rand(-14, 14), o.sy + rand(-14, 14), rand(12, 18), { spr: SPR.steam, alpha: 0.5, vy: -10 }));
  if (a && !a.dead) {
    const n = a.pumps.filter(q => q.dead || q === o).length;
    if (n === 1) G.say('tinker', "That's one pump down! It'll run hotter now. The iris should stay open longer.", 'chatter');
    else if (n === 4) G.say('tinker', "All four pumps gone, Lead! It's cooking itself. Hit it every time that iris opens!", 'chatter');
  }
}

function argusEmitter(o, a) { return [o.sx + dirX(a) * 30, o.sy + dirY(a) * 30]; }

function updateArgus(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 10)) explosion(o.sx + rand(-50, 50), o.sy + rand(-40, 40), rand(16, 30), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight') return false;
  const dead = o.pumps.filter(q => q.dead).length;
  const live = p.alive && G.state === 'play';
  o.st += dt;
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; G.shake(10);
    G.say('enemy', 'Argus bay: emitter at full power. Sweep the beam!', 'chatter');
    G.later(1.6, () => G.say('tinker', "It's sweeping now, Lead! Watch the wedge and get clear of all of it!", 'chatter'));
  }
  // its point-defence guns, whenever the beam isn't firing
  o.fanT -= dt;
  if (live && o.fanT <= 0 && o.mode !== 'fire') {
    o.fanT = (o.ph2 ? 2.1 : 2.7) / G.diff;
    eFan(o.sx, o.sy + 36, aimFrom(o.sx, o.sy + 36), o.ph2 ? 7 : 5, 0.65, 190, SPR.bRed, 7);
    Sfx.eshot();
  }
  const [ex, ey] = argusEmitter(o, o.mode === 'fire' ? o.fa : o.aim);
  const toYou = clampAround(headingOf(p.x - ex, p.y - ey), Math.PI, ARG.MAXA);
  // what the test pilot steers clear of: the beam (or its wedge) once it's plain where it will go
  G.hazards = [];
  if ((o.mode === 'charge' && o.st > 0.9) || o.mode === 'lock' || o.mode === 'fire') {
    const a0 = o.mode === 'fire' ? o.fa : o.aim, a1 = o.aim + o.sweep;
    G.hazards.push({ lane: true, x: ex, y: ey, ang: a0, hw: ARG.HW + 6 });
    if (o.sweep) {
      G.hazards.push({ lane: true, x: ex, y: ey, ang: a1, hw: ARG.HW + 6 });
      G.hazards.push({ cone: true, x: ex, y: ey, ang: (a0 + a1) / 2, half: Math.abs(a1 - a0) / 2, len: 1400 });
    }
  }
  switch (o.mode) {
    case 'idle':
      o.deck = true;
      o.aim = turnToward(o.aim, toYou, 1.0 * dt);
      if (o.st >= o.idle && live) {
        o.mode = 'charge'; o.st = 0;
        o.sweep = o.ph2 ? (p.x > o.sx ? -1 : 1) * ARG.SWEEP : 0;
        Sfx.lock(0);
      }
      break;
    case 'charge': {
      // the wedge's middle follows you (a straight beam is all middle)
      const want = clampAround(toYou - o.sweep / 2, Math.PI, ARG.MAXA);
      o.aim = turnToward(o.aim, want, 1.5 * dt);
      if (o.st >= (o.ph2 ? 1.35 : ARG.CHARGE)) { o.mode = 'lock'; o.st = 0; Sfx.lock(1); }
      break;
    }
    case 'lock':
      if (o.st >= ARG.LOCK) { o.mode = 'fire'; o.st = 0; o.tick = 0; o.fa = o.aim; G.shake(6); Sfx.rail(); }
      break;
    case 'fire': {
      o.fa = o.aim + o.sweep * clamp(o.st / ARG.FIRE, 0, 1);
      o.tick -= dt;
      if (live && o.tick <= 0 && argusHits(p.x, p.y, ex, ey, o.fa)) { o.tick = 0.2; damagePlayer(p, ARG.DMG); }
      if (chance(dt * 30)) {
        const u = rand(60, 700);
        FX.add({ kind: 'glow', spr: SPR.glowO, x: ex + dirX(o.fa) * u, y: ey + dirY(o.fa) * u, size: rand(8, 14), life: 0.2, alpha: 0.8, layer: 'high' });
      }
      if (o.st >= ARG.FIRE) {
        o.aim = o.fa;
        o.mode = 'vent'; o.st = 0; o.deck = false;
        o.ventDur = ARG.VENT + 0.75 * dead;
        if (!G.flags.ucIris) { G.flags.ucIris = true; G.say('tinker', "Iris is open! Now, Lead, hit it now!", 'chatter'); }
        // venting: in its second phase it blows off a ring of slow plasma
        if (o.ph2) { const n = 14, a0 = rand(0, TAU); for (let k = 0; k < n; k++) eShot(o.sx, o.sy, a0 + (k / n) * TAU, 120, SPR.bPink, 6, 5); }
      }
      break;
    }
    case 'vent':
      o.deck = false;
      if (chance(dt * 18)) smokePuff(o.sx + rand(-30, 30), o.sy + rand(-24, 24), rand(10, 16), { spr: SPR.steam, alpha: 0.45, vy: -14 });
      if (o.st >= o.ventDur) { o.mode = 'idle'; o.st = 0; o.deck = true; o.idle = ARG.IDLE + 0.4 * dead; }
      break;
  }
  return false;
}

// is (x, y) inside the beam from (ex, ey) along heading a?
function argusHits(x, y, ex, ey, a) {
  const dx = x - ex, dy = y - ey, along = dx * dirX(a) + dy * dirY(a);
  return along > 0 && Math.abs(dx * dirY(a) - dy * dirX(a)) < ARG.HW + 7;
}

function argusDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true; o.mode = 'dead'; G.hazards = [];
  for (const q of [...o.pumps, ...o.doors, ...o.towers]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0;
  G.say('enemy', 'Argus bay, the emitter is breaking up! Get out, get everyone out!', 'chatter');
  for (let k = 0; k < 16; k++) G.later(k * 0.13, () => explosion(o.sx + rand(-60, 60), o.sy + rand(-50, 50), rand(20, 40), { ground: true }));
  G.later(2.3, () => {
    explosion(o.sx, o.sy, 130, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 200, grow: 280, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.6; G.shake(24);
  });
  G.later(2.9, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 100, decalCrater(70));
    for (const dx of [-30, 30]) G.smokers.push({ x: o.x + dx, d: o.d, t: 50, rate: 0.05, size: 16, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

function drawUcPump(ctx, o) {
  drawSpr(ctx, SPR.ucPump, o.sx + 3, o.sy + 4, 0, 1, 0.3, 1, 'shadow');
  drawSpr(ctx, SPR.ucPump, o.sx, o.sy);
  drawSpr(ctx, SPR.ucFly, o.sx, o.sy - 2, o.spin || 0);
  if (o.flash > 0) drawSpr(ctx, SPR.ucPump, o.sx, o.sy, 0, 1, 0.6, 1, 'white');
}

function drawArgus(ctx, o) {
  const wreck = o.vstate === 'wreck';
  drawSpr(ctx, wreck ? SPR.argusWreck : SPR.argusDome, o.sx, o.sy);
  if (wreck) return;
  const a = o.mode === 'fire' ? o.fa : o.aim;
  // the iris: shut plates, or the glowing core while it vents
  if (o.mode === 'vent') {
    const k = 0.7 + 0.3 * Math.sin(Game.t * 20);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowO.img, o.sx - 34, o.sy - 34, 68, 68);
    ctx.globalAlpha = k; ctx.drawImage(SPR.glowW.img, o.sx - 16, o.sy - 16, 32, 32); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  drawSpr(ctx, SPR.argusHead, o.sx, o.sy, a);
  if (o.flash > 0) drawSpr(ctx, SPR.argusDome, o.sx, o.sy, 0, 1, 0.3, 1, 'white');
  // the emitter heats up as it charges
  const heat = o.mode === 'charge' ? o.st / ARG.CHARGE : o.mode === 'lock' || o.mode === 'fire' ? 1 : 0;
  if (heat > 0) {
    const [ex, ey] = argusEmitter(o, a);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.4 + 0.6 * heat;
    ctx.drawImage((o.mode === 'lock' || o.mode === 'fire' ? SPR.glowW : SPR.glowO).img, ex - 14, ey - 14, 28, 28);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// the beam and its warning lines (over the ground, under you)
function undercroftDrawAir(ctx, G) {
  const o = G.argus;
  if (!o || o.dead || o.vstate !== 'fight') return;
  const L = ARG.RANGE, hw = ARG.HW;
  const ray = (a, off, len = L) => {
    const [ex, ey] = argusEmitter(o, a), px = -dirY(a) * off, py = dirX(a) * off;
    return [ex + px, ey + py, ex + px + dirX(a) * len, ey + py + dirY(a) * len];
  };
  const line = (seg, color, width, dash) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = -G.t * 40; }
    ctx.beginPath(); ctx.moveTo(seg[0], seg[1]); ctx.lineTo(seg[2], seg[3]); ctx.stroke();
    ctx.setLineDash([]);
  };
  if (o.mode === 'charge' || o.mode === 'lock') {
    const lock = o.mode === 'lock', blink = Math.floor(G.t * 12) % 2 === 0;
    const col = lock ? (blink ? PC.white : PC.redHi) : PC.red;
    const a0 = o.aim, a1 = o.aim + o.sweep;
    if (o.sweep) {
      // the wedge it will sweep: shaded, edged
      ctx.globalAlpha = lock ? 0.32 : 0.2; ctx.fillStyle = PC.red;
      const s0 = ray(a0, -Math.sign(o.sweep) * hw), s1 = ray(a1, Math.sign(o.sweep) * hw);
      ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s0[2], s0[3]); ctx.lineTo(s1[2], s1[3]); ctx.lineTo(s1[0], s1[1]); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      line(s0, col, lock ? 4 : 2, lock ? null : [10, 8]);
      line(s1, col, lock ? 4 : 2, lock ? null : [10, 8]);
    } else {
      ctx.globalAlpha = lock ? 0.34 : 0.2; ctx.fillStyle = PC.red;
      const s0 = ray(a0, -hw), s1 = ray(a0, hw);
      ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.lineTo(s0[2], s0[3]); ctx.lineTo(s1[2], s1[3]); ctx.lineTo(s1[0], s1[1]); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      line(s0, col, lock ? 4 : 2, lock ? null : [10, 8]);
      line(s1, col, lock ? 4 : 2, lock ? null : [10, 8]);
    }
  } else if (o.mode === 'fire') {
    const f = 1 - Math.max(0, (o.st - ARG.FIRE + 0.15) / 0.15);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'butt';
    line(ray(o.fa, 0), 'rgba(199,91,38,0.55)', (hw * 2 + 12) * f);
    line(ray(o.fa, 0), 'rgba(239,176,85,0.8)', hw * 2 * f);
    line(ray(o.fa, 0), 'rgba(255,250,235,1)', hw * 0.9 * f);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// --- art ----------------------------------------------------------------------
function drawUcLeaf(g) {
  // one door leaf (the left one; mirrored for the right)
  g.beginPath(); g.rect(-12, -10, 24, 20); fillStroke(g, linGrad(g, 0, -10, 0, 10, ['#717068', '#4a4942']), '#0e0f0d', 1);
  g.fillStyle = '#383a35'; for (let y = -6; y < 10; y += 5) g.fillRect(-11, y, 22, 1);
  g.fillStyle = PC.yellow; for (let x = -10; x < 12; x += 6) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 3, 10); g.lineTo(x + 6, 6); g.lineTo(x + 3, 6); g.closePath(); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(10, -10, 2, 20);
}
function drawUcVent(g) {
  g.beginPath(); g.arc(0, 0, 16, 0, TAU); fillStroke(g, '#5d5c55', '#0e0f0d', 1.2);
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fillStyle = '#1b1d1a'; g.fill();
  g.fillStyle = '#717068'; for (let x = -10; x <= 10; x += 4) g.fillRect(x - 0.8, -11, 1.6, 22);
  g.fillStyle = '#2b2c26'; g.fillRect(-12, -1, 24, 2);
}
function drawUcPumpSpr(g) {
  g.beginPath(); g.roundRect(-20, -18, 40, 36, 5); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#4a6769', '#2c444c']), '#0e0f0d', 1.2);
  g.fillStyle = '#1a2830'; g.fillRect(-16, 12, 32, 4);
  g.beginPath(); g.arc(0, -2, 13, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 1);
  for (const s of [-1, 1]) { g.fillStyle = '#7b958c'; g.fillRect(s * 20 - (s > 0 ? 0 : 6), 2, 6, 6); }
  g.fillStyle = EN_RED; g.fillRect(-20, -18, 40, 2);
}
function drawUcFly(g) {
  g.strokeStyle = '#88867b'; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.stroke();
  g.fillStyle = '#c79a2e'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill();
}
function drawArgusDome(g, wreck = false) {
  // armored dome in segmented plates, light from the upper left
  g.beginPath(); g.arc(0, 0, 46, 0, TAU);
  fillStroke(g, wreck ? '#2b2c26' : linGrad(g, -40, -40, 40, 40, ['#88867b', '#4f4e48', '#2b2c26']), '#0e0f0d', 1.6);
  g.strokeStyle = 'rgba(14,15,13,0.6)'; g.lineWidth = 1.2;
  for (let k = 0; k < 12; k++) { const a = k * TAU / 12; g.beginPath(); g.moveTo(Math.cos(a) * 18, Math.sin(a) * 18); g.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 32, 0, TAU); g.stroke();
  // the iris ring
  g.beginPath(); g.arc(0, 0, 18, 0, TAU); fillStroke(g, wreck ? '#5a2116' : '#1b1d1a', '#0e0f0d', 1.2);
  if (!wreck) {
    g.fillStyle = '#383a35';
    for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(16, -6); g.lineTo(16, 6); g.closePath(); g.fill(); g.restore(); }
  } else {
    g.fillStyle = 'rgba(90,33,22,0.7)'; for (let i = 0; i < 10; i++) g.fillRect(-36 + (i * 23) % 70, -36 + (i * 37) % 70, 10, 8);
  }
  g.fillStyle = EN_RED; g.fillRect(-46, 40, 92, 3);
}
function drawArgusHead(g) {
  // the emitter: a long prism on a yoke, lens at the end (nose up)
  g.beginPath(); g.roundRect(-10, -12, 20, 24, 4); fillStroke(g, '#4a4942', '#0e0f0d', 1);
  g.beginPath(); g.roundRect(-6, -36, 12, 28, 3); fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#5d5c55', '#a09c8d', '#4a4942']), '#0e0f0d', 1);
  g.fillStyle = '#2b2c26'; for (let y = -32; y < -10; y += 5) g.fillRect(-6, y, 12, 1.5);
  g.beginPath(); g.arc(0, -36, 5, 0, TAU); fillStroke(g, '#c75b26', '#0e0f0d', 1);
  g.fillStyle = '#efb055'; g.fillRect(-1.5, -38, 3, 3);
}
function buildUndercroftSprites() {
  SPR.ucLeaf = new PSprite(28, 24, drawUcLeaf);
  SPR.ucVent = new PSprite(36, 36, drawUcVent);
  SPR.ucPump = new PSprite(48, 40, drawUcPumpSpr);
  SPR.ucFly = new PSprite(24, 24, drawUcFly);
  SPR.argusDome = new PSprite(100, 100, g => drawArgusDome(g));
  SPR.argusWreck = new PSprite(100, 100, g => drawArgusDome(g, true));
  SPR.argusHead = new PSprite(28, 92, drawArgusHead);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function undercroftInit(G) { G.argus = null; }

function undercroftStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'argus' && !q.dead);
  if (!o) return;
  G.argus = o;
  G.showBanner('WARNING', 'The Argus', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.2, () => G.say('control', "Kestrel, that's a laser turret. A prototype. It tracks you, locks, then fires: when it locks, get out of the line. It's armored until it vents after a shot.", 'brief'));
  G.later(9.5, () => {
    if (o.dead) return;
    o.vstate = 'fight'; o.mode = 'idle'; o.st = 0; o.idle = 1.0;
    G.flags.ucFight = true; bossEngage();
    G.say('tinker', "And those four pumps keep it cool, Lead. Wreck them and it'll stay open longer after every shot.", 'chatter');
  });
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'cross', left: true, n: 5 },
    { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'sabre', xs: [150, 300, 450], missile: true }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 10, () => !o.dead && o.vstate === 'fight', 14);
}

function undercroftBar(G) {
  const o = G.argus;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const pumps = o.pumps.filter(q => !q.dead).length;
  const note = o.vstate !== 'fight' ? 'WARMING UP' : !o.deck ? 'IRIS OPEN' : o.mode === 'lock' ? 'LOCKED ON' : pumps ? 'PUMPS ' + pumps : 'OVERHEATING';
  return ['THE ARGUS', o.hp / o.def.hp, note];
}
