'use strict';
// ---------------------------------------------------------------------------
// Operation Ringrail (Act V, mission 31). The ring railway round Hohenwacht
// carries the capital's guns to wherever the Republic presses. All four of
// Kestrel fly it from the southern arc to the Kreuz junction: signal towers
// to wreck, freight trains to stop, armored trolleys and flak wagons on the
// line, the Hohen viaduct, the ring yards, and on the way the first sight of
// the city itself.
// Boss: the Ring Guard, three armored trains (Erz, Eisen and Stahl) on three
// lines that cross at the Kreuz. Each engine is armored until its cars are
// gone; each train lost makes the others faster and angrier.
// ---------------------------------------------------------------------------

const RRL = {
  RAIL0: 1300, TOWER1: 3700, TOWER2: 6000, SIGHT: 7100, RIVER: 10300, TOWER3: 12700,
  YARD0: 13400, TOWER4: 16100, YARD1: 17000, FORK: 18500, BOSS: 19400,
};
RRL.GEN_END = RRL.BOSS + 1700;
const RR_STOPS = [[-1e9, [70, 74, 62]], [RRL.SIGHT, [74, 72, 64]], [RRL.YARD0, [68, 66, 60]], [1e9, [66, 64, 58]]];

function generateRingrail(seed) {
  const m = act3Map(seed, {
    salt: 0x41a6a11, stops: RR_STOPS, end: RRL.GEN_END,
    road: { x: 510, amp: 16, from: -200, to: RRL.BOSS - 300 },
    rail: { x: 250, amp: 58, from: RRL.RAIL0, to: RRL.FORK },
    rivers: [{ d: RRL.RIVER, hw: 78 }],
    fields: [[0, 700], [2700, 6300]],
    houses: [[700, 2500], [6700, 9800], [10600, 11600]],
    streets: [1200, 1900, 7000, 7700, 8500, 9300, 11000],
    lots: [[RRL.YARD0, RRL.YARD1, 120, 390, 'g'], [RRL.FORK - 300, RRL.BOSS + 1000, 0, 600, 'g'], [8000, 8600, 380, 470, 'c']],
    rocks: [[3000, 6000, 5, 14, 26]],
    craters: [[2600, 6400, 26], [RRL.FORK - 600, RRL.BOSS + 900, 30]],
    trees: { step: 56, dense: 0.3, skip: [[RRL.YARD0 - 100, RRL.YARD1 + 100, 1], [RRL.FORK - 400, RRL.BOSS + 1200, 1], [6700, 9800, 0.7]] },
  });
  m.paintExtra = paintRingrailExtra;
  return m;
}

// the Kreuz: the three lines the Ring Guard runs on, in world (x, d). (On the
// two that run up the screen the engine's always the top end of its train, so
// from below you come to its cars first.)
const RG_TRACKS = {
  ring: { L: 1600, at: s => [-500 + s, RRL.BOSS + 640 + 58 * Math.sin(Math.PI * s / 1600)] },
  west: { L: 1700, at: s => [140 + 30 * Math.sin(s * 0.0037), RRL.BOSS - 450 + s] },
  east: { L: 1700, at: s => [462 + 30 * Math.sin(s * 0.0037 + 2), RRL.BOSS - 450 + s] },
};
const rgHead = (tr, s) => { const [x0, d0] = tr.at(s - 2), [x1, d1] = tr.at(s + 2); return headingOf(x1 - x0, -(d1 - d0)); };

// a track along points [x, d]: ballast, sleepers, two rails
function rrPaintTrack(g, pts) {
  if (pts.length < 2) return;
  const path = o => {
    const p = new Path2D();
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = -(b[1] - a[1]), l = Math.hypot(dx, dy) || 1;
      const x = pts[i][0] - dy / l * o, y = -pts[i][1] + dx / l * o;
      i ? p.lineTo(x, y) : p.moveTo(x, y);
    }
    return p;
  };
  const mid = path(0);
  g.lineCap = 'butt';
  g.strokeStyle = '#5c574e'; g.lineWidth = 17; g.stroke(mid);
  g.save(); g.setLineDash([2, 4]); g.strokeStyle = '#3b2d21'; g.lineWidth = 12; g.stroke(mid); g.restore();
  g.strokeStyle = '#88867b'; g.lineWidth = 2;
  g.stroke(path(-4)); g.stroke(path(4));
}

function paintRingrailExtra(g, c) {
  const { m, near, d0, d1 } = c;
  const seg = (fx, a, b, step = 8) => {
    const pts = [], lo = Math.max(a, d0 - 60), hi = Math.min(b, d1 + 60);
    for (let d = lo; d <= hi + 0.1; d += step) pts.push([fx(Math.min(d, hi)), Math.min(d, hi)]);
    return pts;
  };
  // the ring yards: sidings either side of the main line, with points at the ends
  if (near((RRL.YARD0 + RRL.YARD1) / 2, (RRL.YARD1 - RRL.YARD0) / 2 + 80)) {
    const k = d => smooth(RRL.YARD0, RRL.YARD0 + 300, d) * (1 - smooth(RRL.YARD1 - 300, RRL.YARD1, d));
    for (const off of [-76, -38, 38, 76]) rrPaintTrack(g, seg(d => m.railX(d) + off * k(d), RRL.YARD0, RRL.YARD1));
    // platforms and lamp posts between the tracks
    g.fillStyle = '#6e6a5e';
    for (let d = RRL.YARD0 + 500; d < RRL.YARD1 - 500; d += 380) if (d > d0 - 100 && d < d1 + 100) {
      const x = m.railX(d);
      g.fillRect(x + 54, -d - 60, 6, 120); g.fillRect(x - 60, -d - 60, 6, 120);
    }
  }
  // the Hohen viaduct: stone piers in the water, a deck across
  if (near(RRL.RIVER, 140)) {
    const x = m.railX(RRL.RIVER), top = -(RRL.RIVER + 110), bot = -(RRL.RIVER - 110);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 14, top + 6, 36, bot - top);
    for (const pd of [-56, 0, 56]) {
      g.fillStyle = '#4a463e'; g.fillRect(x - 18, -(RRL.RIVER + pd) - 7, 36, 14);
      g.fillStyle = '#6e6a5e'; g.fillRect(x - 16, -(RRL.RIVER + pd) - 5, 32, 10);
    }
    g.fillStyle = '#3b3a35'; g.fillRect(x - 13, top, 26, bot - top);
    g.fillStyle = '#5c5d55'; g.fillRect(x - 11, top, 22, bot - top);
    rrPaintTrack(g, [[x, RRL.RIVER - 112], [x, RRL.RIVER + 112]]);
    g.fillStyle = '#2a2c28'; for (let y = top; y < bot; y += 12) { g.fillRect(x - 13, y, 2, 6); g.fillRect(x + 11, y, 2, 6); }
  }
  // the city coming up on the right: the edge of Hohenwacht's terraces, the
  // ring boulevard, tall blocks throwing long shadows
  if (near((RRL.SIGHT + RRL.YARD0) / 2, (RRL.YARD0 - RRL.SIGHT) / 2 + 200)) {
    const R = makeRng(0x40e2);
    for (let d = RRL.SIGHT - 100; d < RRL.YARD0 + 200; d += R.range(46, 70)) {
      if (d < d0 - 120 || d > d1 + 120 || Math.abs(d - RRL.RIVER) < 110) continue;
      const w = R.range(40, 70), h = R.range(30, 52), x = 600 - R.range(0, 40);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x - w / 2 - 14, -d - h / 2 + 10, w, h);
      g.fillStyle = R() < 0.5 ? '#6a5c4a' : '#5c574e'; g.fillRect(x - w / 2, -d - h / 2, w, h);
      g.fillStyle = 'rgba(255,240,200,0.12)'; g.fillRect(x - w / 2, -d - h / 2, w, 3);
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 6; i < w; i += 9) g.fillRect(x - w / 2 + i, -d - h / 2 + 4, 2, h - 8);
    }
  }
  // the Kreuz: the main line forks into the west and east lines, and the
  // ring crosses both
  if (near(RRL.BOSS + 300, 1200)) {
    const rx = m.railX(RRL.FORK);
    const fork = (x1, d1) => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; pts.push([u * u * rx + 2 * u * t * rx + t * t * x1, u * u * RRL.FORK + 2 * u * t * (RRL.FORK + 260) + t * t * d1]); } return pts; };
    const W0 = RG_TRACKS.west.at(0), E0 = RG_TRACKS.east.at(0);
    rrPaintTrack(g, fork(W0[0], W0[1]));
    rrPaintTrack(g, fork(E0[0], E0[1]));
    for (const id of ['west', 'east', 'ring']) {
      const tr = RG_TRACKS[id], pts = [];
      for (let s = 0; s <= tr.L; s += 12) pts.push(tr.at(s));
      rrPaintTrack(g, pts);
    }
    // the signal box at the crossing and a footbridge
    const bx = 300, bd = RRL.BOSS + 380;
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(bx - 20, -bd - 12, 46, 30);
    g.fillStyle = '#5a3a2a'; g.fillRect(bx - 24, -bd - 16, 46, 30);
    g.fillStyle = '#7a4c34'; g.fillRect(bx - 24, -bd - 16, 46, 4);
    g.fillStyle = '#2a2c28'; for (let i = 0; i < 5; i++) g.fillRect(bx - 20 + i * 9, -bd - 6, 5, 6);
  }
}

const RR_ZONES = [
  [0, 'The southern arc'], [RRL.RAIL0, 'The ring railway'], [RRL.SIGHT - 300, 'Hohenwacht'], [RRL.RIVER - 300, 'The Hohen viaduct'],
  [RRL.YARD0 - 200, 'The ring yards'], [RRL.FORK - 200, 'The Kreuz'],
];
const RINGRAIL_OBJECTIVES = [
  { id: 'towers', label: 'Wreck the signal towers', bonus: 2500, frac: 1 },
  { id: 'trains', label: 'Stop the supply trains', bonus: 2000, total: 7, need: 5 },
  { id: 'viaduct', label: 'Drop the Hohen viaduct', bonus: 2000 },
];

// ---------------------------------------------------------------------------
// On the line: freight engines (they pull their cars until they're stopped),
// flak wagons, armored trolleys, the signal towers and the viaduct's span.
// ---------------------------------------------------------------------------
GROUND_TYPES.rrloco = { spr: 'loco', hp: 120, rect: [16, 57], score: 1500, credits: 220, size: 48, sh: 3, update: updateRrLoco };
GROUND_TYPES.rrflak = { spr: 'flakCar', turret: 'flakTurret', hp: 60, rect: [15, 42], score: 600, credits: 90, size: 34, sh: 3, turn: 3, fire: fireRrFlak };
GROUND_TYPES.rrcart = { spr: 'rrCart', turret: 'rrCartGun', hp: 44, rect: [12, 20], score: 500, credits: 80, size: 26, sh: 2, turn: 2.6, ml: 14, update: updateRrCart, fire: fireRrCart };
GROUND_TYPES.rrtower = { spr: 'rrTower', hp: 130, rect: [24, 20], score: 1200, credits: 180, size: 44, sh: 8, onKill: o => rrTowerDown(o) };
GROUND_TYPES.rrspan = { spr: 'rrSpan', hp: 420, rect: [14, 56], score: 3000, credits: 400, size: 70, sh: 0, onKill: o => rrSpanDown(o) };

// a freight train: an engine pulling (or pushing) its cars along the ring
function rrSpawnTrain(w) {
  const G = Game, m = G.map;
  const cars = w.cars || ['boxcar', 'tankcar', 'rrflak', 'boxcar'];
  // (one you overtake starts with its last car just out of sight)
  const dir = w.dir || -1, d = G.rcam + H + (dir < 0 ? 200 : 150 + 82 * (cars.length - 1));
  const loco = makeGround('rrloco', m.railX(d), d, { dir, speed: w.speed || (dir < 0 ? 34 : 24), tag: 'trains', cars: [], active: false });
  cars.forEach((k, i) => {
    const off = (dir < 0 ? 1 : -1) * (100 + i * 82);
    const car = makeGround(k, m.railX(d + off), d + off, { offD: off, train: loco });
    loco.cars.push(car);
  });
  G.ground.push(loco, ...loco.cars);
}
WAVE_TYPES.rrtrain = (w, at) => at(0, () => rrSpawnTrain(w));

function updateRrLoco(o, dt) {
  const G = Game, m = G.map;
  o.d += o.dir * o.speed * dt;
  o.x = m.railX(o.d); o.rot = m.railRot(o.d) + (o.dir < 0 ? Math.PI : 0);
  o.sx = o.x; o.sy = groundY(o.d);
  for (const c of o.cars) {
    if (c.dead) continue;
    c.d = o.d + c.offD; c.x = m.railX(c.d); c.rot = m.railRot(c.d);
  }
  if (chance(dt * 9)) smokePuff(o.sx + dirX(o.rot) * 30, o.sy + dirY(o.rot) * 30, rand(6, 10), { layer: 'low', alpha: 0.45, vy: 16 });
  if (!G.flags.rrTrainSeen && o.sy > 40 && o.sy < H - 100) {
    G.flags.rrTrainSeen = true;
    G.say('tinker', "Train on the ring, Lead! Hit the engine and the whole thing stops dead.", 'tip');
  }
  return false;
}

function fireRrFlak(o, dt, aim) {
  o.fireT -= dt;
  if (o.fireT > 0) return;
  const p = Game.player;
  o.fireT = rand(2.6, 3.4) / Game.diff; o.muzzle = 0.1;
  flakShell(o.sx + dirX(o.trot) * 16, o.sy + dirY(o.trot) * 16, p.x + rand(-40, 40), p.y + rand(-50, 20), 260, 8);
  Sfx.cannon();
}

// the trolley runs down the line at you, firing
function updateRrCart(o, dt) {
  const m = Game.map;
  o.d -= (o.speed || 46) * dt;
  o.x = m.railX(o.d); o.rot = m.railRot(o.d) + Math.PI;
  o.sx = o.x; o.sy = groundY(o.d);
  return true;
}
function fireRrCart(o, dt, aim) {
  o.fireT -= dt;
  if (o.burst > 0) {
    o.burstT -= dt;
    if (o.burstT <= 0) {
      o.burst--; o.burstT = 0.1; o.muzzle = 0.05;
      eShot(o.sx + dirX(o.trot) * 14, o.sy + dirY(o.trot) * 14, o.trot + rand(-0.05, 0.05), 230, SPR.bOrange, 5);
      Sfx.eshot();
    }
    return;
  }
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.25 || o.sy > Game.player.y - 40) return;
  o.fireT = rand(1.8, 2.4) / Game.diff; o.burst = 4; o.burstT = 0;
}

function rrTowerDown(o) {
  const G = Game;
  explosion(o.sx, o.sy, 46, { ground: true });
  for (let i = 0; i < 10; i++) FX.add({ kind: 'spark', spr: SPR.glowY, x: o.sx, y: o.sy, vx: rand(-120, 120), vy: rand(-120, 120), size: 2, life: 0.6, alpha: 0.9 });
  const n = (G.rrTowers = (G.rrTowers || 0) + 1);
  const lines = [
    ['tinker', "Signal tower's down. That's one break in the ring!"],
    ['juno', "Two towers out. They'll be routing trains by hand now."],
    ['pip', "Three! The whole southern arc's gone dark, Lead!"],
    ['varga', "That's the last of them, Kestrel. The ring is cut."],
  ];
  const [who, text] = lines[Math.min(n, 4) - 1];
  G.later(0.4, () => G.say(who, text, 'talk'));
}

function rrSpanDown(o) {
  const G = Game;
  for (let i = 0; i < 6; i++) G.later(i * 0.12, () => explosion(o.sx + rand(-12, 12), o.sy + rand(-50, 50), rand(26, 40), { ground: true }));
  Terrain.decal(o.x, o.d, 70, (g, x, y) => {
    g.fillStyle = '#2b3c3e'; g.fillRect(x - 16, y - 34, 32, 68);
    g.fillStyle = '#5c5d55'; for (let i = 0; i < 8; i++) g.fillRect(x - 14 + rand(0, 26), y - 30 + rand(0, 60), rand(4, 8), rand(3, 6));
  });
  for (let i = 0; i < 12; i++) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx + rand(-20, 20), y: o.sy + rand(-50, 50), vy: -rand(10, 40), size: rand(8, 14), grow: 26, life: 1.4, alpha: 0.5, layer: 'low' });
  G.shake(12);
  G.later(0.8, () => G.say('varga', "The viaduct's in the river. Nothing crosses the Hohen on that line any time soon. Good.", 'talk'));
}

function placeRingrail(m, seed) {
  const R = makeRng(seed ^ 0x41ac1e);
  const { add, reserve, place, finish } = groundPlacer(m);
  const HARD = { aa: 18, bunker: 30, flak: 45, sam: 20, atgun: 44 };
  const put = (kind, x, d, opts = {}) => place(kind, x, d + R.range(-14, 14), Object.assign(HARD[kind] ? { hp: HARD[kind] } : {}, opts));
  const guns = L => L.forEach(([kind, x, d, opts]) => put(kind, x, d, opts));
  const side = (d, off) => clamp(m.railX(d) + off, 40, W - 40);
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) =>
    add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6 }));
  const tower = d => { const x = side(d, m.railX(d) > 300 ? -70 : 70); add('rrtower', x, d, { tag: 'towers' }); reserve(x, d, 34); };
  const parked = (d0, off, kinds) => kinds.forEach((k, i) => {
    const d = d0 + i * 82, x = m.railX(d) + off;
    add(k, x, d, { rot: m.railRot(d) });
  });

  // --- the southern arc: suburbs, then the line out across the fields
  guns([['aa', 380, 2750], ['flak', 140, 2950], ['sam', 420, 3200], ['bunker', 120, 3450]]);
  tower(RRL.TOWER1);
  guns([['ftower', side(3900, -120), 3950], ['aa', 440, 4300], ['lance', side(4600, 110), 4600], ['flak', 120, 4900],
    ['sam', 430, 5300], ['ftower', side(5600, 120), 5600], ['aa', 140, 5800]]);
  tower(RRL.TOWER2);
  column(4200, ['tank', 'htank', 'truck', 'ripsaw']);
  // super-heavies out in the fields, abreast across the line, coming at you
  armorLine(place, R, RRL.TOWER2 + 250, 5, { warded: [2], advance: true });
  // --- the outskirts: the first sight of the city
  guns([['ftower', 360, 8900], ['sam', 140, 9150], ['flak', 400, 9400], ['aa', 130, 9600], ['lance', 380, 9800], ['ftower', 140, 9950]]);
  column(9000, ['wtank', 'truck', 'htank', 'ripsaw']);
  // --- the Hohen viaduct and its guns
  const vx = m.railX(RRL.RIVER);
  add('rrspan', vx, RRL.RIVER, { tag: 'viaduct', rot: m.railRot(RRL.RIVER) }); reserve(vx, RRL.RIVER, 70);
  for (const [dx, dd] of [[-90, -150], [90, -150], [-90, 150], [90, 150]]) put('flak', vx + dx, RRL.RIVER + dd);
  guns([['aa', vx - 140, RRL.RIVER - 220], ['aa', vx + 140, RRL.RIVER + 220], ['sam', 470, RRL.RIVER + 260], ['bunker', vx + 60, RRL.RIVER + 320]]);
  // --- the northern arc
  guns([['ftower', 130, 11000], ['flak', 420, 11400], ['lance', 130, 11800], ['sam', 440, 12100], ['aa', 150, 12400]]);
  tower(RRL.TOWER3);
  add('flakturm', 470, 13000);
  column(11500, ['wtank', 'aegis', 'htank', 'truck']);
  placeMammoth(place, 160, 10950, true); placeMammoth(place, 440, 11000);
  // --- the ring yards: parked trains (the tank wagons go up together), sheds, flak
  parked(RRL.YARD0 + 500, -76, ['tankcar', 'tankcar', 'tankcar', 'boxcar']);
  parked(RRL.YARD0 + 900, 38, ['boxcar', 'flatcar', 'tankcar', 'tankcar', 'tankcar']);
  parked(RRL.YARD0 + 1600, 76, ['tankcar', 'tankcar', 'boxcar', 'boxcar']);
  parked(RRL.YARD0 + 2200, -38, ['flatcar', 'tankcar', 'tankcar', 'tankcar']);
  parked(RRL.YARD0 + 2900, -76, ['boxcar', 'tankcar', 'tankcar', 'flatcar']);
  for (const [off, d] of [[38, RRL.YARD0 + 900], [-38, RRL.YARD0 + 1300], [76, RRL.YARD0 + 2400], [-76, RRL.YARD0 + 3300]]) add('rrflak', m.railX(d) + off, d, { rot: m.railRot(d) });
  for (const d of [RRL.YARD0 + 700, RRL.YARD0 + 2000, RRL.YARD0 + 3100]) add('shed', clamp(m.railX(d) - 150, 50, W - 60), d, { rot: 0 });
  add('wtower', clamp(m.railX(RRL.YARD0 + 1100) - 130, 40, W - 40), RRL.YARD0 + 1100);
  add('wtower', clamp(m.railX(RRL.YARD0 + 2700) + 130, 40, W - 40), RRL.YARD0 + 2700);
  tower(RRL.TOWER4);
  guns([['ftower', 520, RRL.YARD0 + 1000], ['sam', 520, RRL.YARD0 + 1500], ['aa', 520, RRL.YARD0 + 2300], ['ftower', 520, RRL.YARD0 + 3200]]);
  // the yards' guard: Mammoths drawn up across the throat of the yard
  armorLine(place, R, RRL.YARD1 + 300, 4, { warded: [0, 3] });
  // --- the Kreuz
  guns([['flak', 120, RRL.FORK - 400], ['ftower', 480, RRL.FORK - 200], ['sam', 300, RRL.FORK + 100], ['aa', 470, RRL.FORK + 400]]);
  return finish();
}

// ---------------------------------------------------------------------------
function ringrailScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, the ring railway is how Hohenwacht moves its guns. Every time Holm leans on the line, a train full of flak turns up in front of him.");
  brief(40, 'varga', "Cut it. Signal towers, trains, the viaduct over the Hohen. All four of you, all the way round to the Kreuz.");
  brief(50, 'pip', "Kestrel Four, in. Bram painted a sparrow on my nose last night, Lead. For luck.");
  brief(60, 'juno', "He painted it so I can find you in a furball, Pip. Stay where I can see it.");
  // --- the southern arc
  chat(1900, 'enemy', 'Ring control, south arc. Enemy fighters over the line. Four of them. Hold all traffic.');
  wave(2200, { type: 'cross', left: true, n: 8 });
  wave(2400, { type: 'sabre', xs: [150, 300, 450] });
  wave(2600, { type: 'rrtrain', dir: -1, cars: ['boxcar', 'rrflak', 'tankcar', 'boxcar'] });
  wave(2800, { type: 'swarm', n: 10, x: 420 });
  wave(3050, { type: 'kite', xs: [150, 300, 450] });
  wave(3300, { type: 'uturn', left: false, n: 8 });
  wave(3500, { type: 'rrcart', x: 0 });
  wave(3700, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(3950, { type: 'vulture', xs: [200, 400] });
  wave(4150, { type: 'rrtrain', dir: 1, cars: ['tankcar', 'tankcar', 'rrflak', 'tankcar'] });
  wave(4350, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(4600, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4800, { type: 'swarm', n: 12, x: 300 });
  wave(5000, { type: 'rrcart', x: 0 });
  wave(5150, { type: 'kite', xs: [150, 300, 450] });
  wave(5350, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(5550, { type: 'rrtrain', dir: -1, cars: ['boxcar', 'boxcar', 'rrflak', 'flatcar'] });
  wave(5800, { type: 'cross', left: false, n: 8 });
  // --- a lull: the first sight of the city
  brief(6650, 'tinker', "Lead, look right. Past the terraces. That's Hohenwacht.");
  brief(6660, 'pip', "It's just... a city. There's washing on the lines. Somebody's got a garden on a roof.");
  brief(6670, 'juno', "Somebody always does, Pip. Eyes on the guns.");
  brief(6680, 'varga', "That's as close as you go today, Kestrel. Keep to the ring.");
  wave(8300, { type: 'sabre', xs: [150, 300, 450] });
  chat(8450, 'enemy', 'Ring control, all trains north of the Hohen: hold at signals. Fighters on the viaduct approach.');
  wave(8500, { type: 'rrtrain', dir: -1, cars: ['rrflak', 'boxcar', 'tankcar', 'tankcar', 'rrflak'] });
  wave(8700, { type: 'swarm', n: 10, x: 420 });
  wave(8900, { type: 'strike', kind: 'run', n: 2, plane: 'sabre' });
  wave(9100, { type: 'kite', xs: [150, 300, 450] });
  wave(9300, { type: 'rrcart', x: 0 });
  wave(9500, { type: 'uturn', left: true, n: 8 });
  chat(9650, 'tinker', "Viaduct coming up, Lead. Put the middle span in the river and we cut the ring in two.");
  wave(9800, { type: 'vulture', xs: [200, 400] });
  wave(10050, { type: 'cross', left: true, n: 8 });
  wave(10150, { type: 'gunbox', n: 2, x: 300 });   // (once the mammoths below are well on screen)
  wave(10300, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(10500, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(10700, { type: 'rrtrain', dir: 1, cars: ['boxcar', 'rrflak', 'boxcar', 'tankcar'] });
  wave(10900, { type: 'swarm', n: 12, x: 300 });
  wave(11150, { type: 'kite', xs: [150, 300, 450] });
  wave(11350, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(11550, { type: 'rrcart', x: 0 });
  wave(11750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(11950, { type: 'vulture', xs: [200, 400] });
  wave(12150, { type: 'cross', left: false, n: 8 });
  wave(12350, { type: 'sabre', xs: [150, 300, 450] });
  // --- a lull before the yards
  brief(12700, 'pip', "Lead? When this is over... do you think they'd ever let me lead a flight? Not now. Someday.");
  brief(12710, 'tinker', "Ask again after the war, kid.");
  wave(14000, { type: 'swarm', n: 12, x: 420 });
  chat(14150, 'enemy', 'Ring yards, Ring yards! Get the tank trains out! Move them, move them!');
  wave(14200, { type: 'rrtrain', dir: -1, cars: ['tankcar', 'tankcar', 'tankcar', 'rrflak', 'tankcar'] });
  wave(14300, { type: 'gunbox', n: 3, x: 300 });
  wave(14400, { type: 'kite', xs: [150, 300, 450] });
  wave(14600, { type: 'strike', kind: 'run', n: 3, plane: 'sabre' });
  wave(14800, { type: 'rrcart', x: 0 });
  wave(15000, { type: 'vulture', xs: [200, 400] });
  wave(15200, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(15400, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(15600, { type: 'uturn', left: false, n: 8 });
  wave(15800, { type: 'rrtrain', dir: 1, cars: ['rrflak', 'tankcar', 'tankcar', 'boxcar'] });
  wave(16000, { type: 'swarm', n: 12, x: 300 });
  wave(16250, { type: 'kite', xs: [150, 300, 450] });
  wave(16450, { type: 'rrcart', x: 0 });
  wave(16650, { type: 'cross', left: true, n: 8 });
  wave(16850, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(17050, { type: 'sabre', xs: [150, 300, 450] });
  // --- the Kreuz
  chat(17700, 'enemy', 'Ring Guard, Ring Guard. All three trains to the Kreuz. Erz, Eisen, Stahl. Box them in.');
  brief(18200, 'tinker', "Three armored trains coming for the junction, Lead. Three lines, and they cross in the middle.");
  brief(18210, 'juno', "Pip and I will keep the fighters off you, Lead. Trains are yours.");
  S.push({ d: RRL.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}
WAVE_TYPES.rrcart = (w, at) => at(0, () => {
  const G = Game, d = G.rcam + H + 120;
  G.ground.push(makeGround('rrcart', G.map.railX(d), d, { speed: w.speed || 46 }));
});

// ---------------------------------------------------------------------------
// The Ring Guard. Three armored trains on the three lines of the Kreuz:
// Erz on the ring across the top, Eisen up the west line, Stahl down the
// east. Each runs in, stops and fights, runs on out of sight, and comes back
// the other way, pushing its cars. Trains wait at the crossings for each
// other. An engine is armored until its three cars are gone; then it fights
// back itself. Each train wrecked makes the others faster and angrier.
// ---------------------------------------------------------------------------
const RG = { CAR: 340, ENGINE: 600, SPEED: 72, OFF: [-108, -200, -292], RAGE: 0.25 };
const RG_DEFS = [
  { id: 'erz', name: 'ERZ', track: 'ring', cars: ['gun', 'flak', 'gun'], stripe: '#c79a2e', enter: 0 },
  { id: 'eisen', name: 'EISEN', track: 'west', cars: ['rocket', 'gun', 'missile'], stripe: '#8fb8c9', enter: 6 },
  { id: 'stahl', name: 'STAHL', track: 'east', cars: ['flak', 'lance', 'flak'], stripe: '#a3421f', enter: 12, top: true },
];
const RG_CAR = {
  gun: { spr: 'gunCar', tur: 'trainCannon', cd: 2.6 },
  flak: { spr: 'flakCar', tur: 'flakTurret', cd: 3.0 },
  missile: { spr: 'missileCar', tur: 'samLauncher', cd: 4.6 },
  rocket: { spr: 'missileCar', tur: 'rrRocketRack', cd: 3.2 },
  lance: { spr: 'rrLanceCar', tur: 'rrLanceHead', cd: 4.4 },
};

function spawnRingGuard(G) {
  const trains = RG_DEFS.map(def => {
    const tr = RG_TRACKS[def.track];
    const t = {
      def, tr, s: def.top ? tr.L - 40 : 300, dir: def.top ? -1 : 1, st: 'wait', wait: def.enter + 0.5, leg: 0, target: 0, dead: false, wreckT: 0, rage: 1,
      engine: { kind: 'engine', hp: RG.ENGINE, max: RG.ENGINE, alive: true, flash: 0, off: 0, hw: 16, hl: 60, fanT: 2, fanK: 0 },
      cars: def.cars.map((k, i) => ({ kind: k, hp: RG.CAR, max: RG.CAR, alive: true, flash: 0, off: RG.OFF[i], hw: 15, hl: 44, cd: rand(1, 2.5), trot: Math.PI, muzzle: 0, beam: null })),
    };
    t.parts = [t.engine, ...t.cars];
    for (const q of t.parts) { q.train = t; q.x = -999; q.y = -999; q.rot = 0; }
    return t;
  });
  // where the lines cross, in each line's own measure
  const cross = [];
  for (const [a, b] of [['ring', 'west'], ['ring', 'east']]) {
    let best = [1e9, 0, 0];
    for (let sa = 0; sa < RG_TRACKS[a].L; sa += 6) {
      const [ax, ad] = RG_TRACKS[a].at(sa);
      for (let sb = 0; sb < RG_TRACKS[b].L; sb += 6) {
        const [bx, bd] = RG_TRACKS[b].at(sb), dd = (ax - bx) ** 2 + (ad - bd) ** 2;
        if (dd < best[0]) best = [dd, sa, sb];
      }
    }
    cross.push({ a, sa: best[1], b, sb: best[2] });
  }
  G.boss = { impl: RINGGUARD, x: W / 2, y: H / 2, t: 0, state: 'enter', hp: 1, maxHp: 1, flash: 0, noBump: true, trains, cross, said: {}, dyingT: 0 };
  for (const t of trains) rgPlace(t);
}

// a train's span along its line, and where each piece of it is
const rgSpan = (t, s = t.s) => [s + RG.OFF[2] - 50, s + 66];
function rgPlace(t) {
  for (const q of t.parts) {
    const s = t.s + q.off, [x, d] = t.tr.at(s);
    q.x = x; q.y = groundY(d); q.rot = rgHead(t.tr, s);
  }
}
const rgOnScreen = q => q.x > 12 && q.x < W - 12 && q.y > 24 && q.y < H - 30;

// may this train move to s without fouling a crossing someone else is on?
function rgFree(b, t, s) {
  const [n0, n1] = rgSpan(t, s), [o0, o1] = rgSpan(t);
  for (const c of b.cross) {
    const mine = c.a === t.def.track ? c.sa : c.b === t.def.track ? c.sb : null;
    if (mine === null) continue;
    const entering = n1 > mine - 26 && n0 < mine + 26 && !(o1 > mine - 26 && o0 < mine + 26);
    if (!entering) continue;
    const otherTrack = c.a === t.def.track ? c.b : c.a, theirs = c.a === t.def.track ? c.sb : c.sa;
    for (const u of b.trains) {
      if (u === t || u.def.track !== otherTrack || u.dead && u.wreckT <= 0) continue;
      const [u0, u1] = rgSpan(u);
      if (u1 > theirs - 30 && u0 < theirs + 30) return false;
    }
  }
  return true;
}

// where a train goes next: in to a stop on screen, then on out of sight, and back
function rgNextLeg(t) {
  const tr = t.tr, lo = 300, hi = tr.L - 40;
  // the stretch where most of the train is in view
  const vis = [];
  for (let s = lo; s <= hi; s += 20) { const [x, d] = tr.at(s), y = groundY(d); if (x > 90 && x < W - 90 && y > 110 && y < H - 160) vis.push(s); }
  const v0 = vis.length ? vis[0] : (lo + hi) / 2, v1 = vis.length ? vis[vis.length - 1] : (lo + hi) / 2;
  t.leg++;
  if (t.leg % 2) {   // a stop in view, on the way across
    t.target = t.dir > 0 ? rand(lerp(v0, v1, 0.35), v1) : rand(v0, lerp(v0, v1, 0.65));
  } else {           // run on out the far side, and come back the other way after
    t.target = t.dir > 0 ? hi : lo;
  }
}

function rgTrainTick(G, b, t, dt) {
  if (t.dead) {
    if (t.wreckT > 0) {
      t.wreckT -= dt;
      if (chance(dt * 12)) { const q = pick(t.parts); explosion(q.x + rand(-12, 12), q.y + rand(-30, 30), rand(16, 28), { ground: true }); }
      if (t.wreckT <= 0) rgWreckDone(G, b, t);
    }
    return;
  }
  const sp = RG.SPEED * t.rage * (0.8 + 0.2 * Math.min(1, G.diff));
  if (t.st === 'wait') {
    t.wait -= dt;
    if (t.wait <= 0) { t.st = 'run'; rgNextLeg(t); }
  } else {
    const ds = Math.sign(t.target - t.s) * Math.min(Math.abs(t.target - t.s), sp * dt);
    if (ds && rgFree(b, t, t.s + ds)) t.s += ds;
    if (Math.abs(t.target - t.s) < 0.5) {
      t.st = 'wait';
      const atEnd = t.s <= 301 || t.s >= t.tr.L - 41;
      t.wait = atEnd ? rand(1.4, 2.4) / t.rage : rand(1.6, 2.6);
      if (atEnd) t.dir = t.s > t.tr.L / 2 ? -1 : 1;
    }
  }
  rgPlace(t);
  // smoke from the engine, steam from the brakes when it stops
  const e = t.engine;
  if (rgOnScreen(e) && chance(dt * (e.alive && t.cars.some(c => c.alive) ? 8 : 14)))
    smokePuff(e.x + dirX(e.rot) * 26, e.y + dirY(e.rot) * 26, rand(6, 10), { layer: 'low', alpha: 0.5, vy: 16 });
}

function rgAttacks(G, b, t, dt) {
  const p = G.player;
  if (t.dead || !p.alive || G.state !== 'play' || b.state !== 'fight') return;
  const k = G.diff * t.rage;
  for (const q of t.cars) {
    if (!q.alive) continue;
    q.muzzle -= dt;
    const aim = aimFrom(q.x, q.y);
    if (q.kind !== 'lance' || !q.beam) q.trot = turnToward(q.trot, aim, (q.kind === 'gun' ? 1.8 : 2.6) * dt);
    if (q.beam) { rgBeamTick(G, q, dt); continue; }
    q.cd -= dt;
    if (q.cd > 0 || !rgOnScreen(q)) continue;
    const C = RG_CAR[q.kind];
    q.cd = rand(0.9, 1.1) * C.cd / k / (q.kind === 'missile' ? ngpMslR() : 1); q.muzzle = 0.12;
    const mx = q.x + dirX(q.trot) * 20, my = q.y + dirY(q.trot) * 20;
    if (q.kind === 'gun') {
      eShot(mx, my, q.trot, 210, SPR.bRed, 10, 6.5);
      for (const a of [-0.26, -0.12, 0.12, 0.26]) eShot(mx, my, q.trot + a, 190, SPR.bOrange, 6);
      smokePuff(mx, my, 8, { alpha: 0.5 }); Sfx.cannon();
    } else if (q.kind === 'flak') {
      flakShell(mx, my, p.x + (p.vx || 0) * 0.4 + rand(-30, 30), p.y + rand(-40, 20), 270, 8);
      if (t.rage > 1.2) flakShell(mx, my, p.x + rand(-90, 90), p.y + rand(-60, 30), 260, 8);
      Sfx.cannon();
    } else if (q.kind === 'missile') {
      for (const s of ngpSpread([-1, 0, 1])) launchMissile(q.x + s * 8, q.y, q.trot + s * 0.5);
      Sfx.missile();
    } else if (q.kind === 'rocket') {
      const pts = [[p.x + (p.vx || 0) * 0.5, p.y]];
      for (let i = 1; i < 6; i++) { const a = rand(0, TAU), d = rand(60, 130); pts.push([p.x + Math.cos(a) * d, p.y + Math.sin(a) * d]); }
      for (const [x, y] of pts) addMark(clamp(x, 20, W - 20), clamp(y, 60, H - 20), { r: 30, dur: 1.4, dmg: 14, src: [q.x, worldD(q.y)], fly: 0.5, arc: 60 });
      Sfx.missile();
    } else if (q.kind === 'lance') {
      q.beam = { t: 0, charge: 1.25 / Math.sqrt(k), fire: 0.55, ang: q.trot, hit: false };
      if (!b.said.lance) { b.said.lance = true; G.later(0.2, () => G.say('tinker', "Stahl's got a lance car! Watch the red line, Lead, it fires down it!", 'tip')); }
    }
  }
  // the engine, once its cars are gone: fans from the cab, a seeker pair with every other
  const e = t.engine;
  if (e.alive && !t.cars.some(c => c.alive) && rgOnScreen(e)) {
    e.fanT -= dt;
    if (e.fanT <= 0) {
      e.fanT = 1.8 / k;
      eFan(e.x, e.y, aimFrom(e.x, e.y), 9, 1.2, 180, SPR.bPink, 7);
      if ((e.fanK = (e.fanK || 0) + 1) % 2) for (const s of ngpSpread([-1, 1])) launchMissile(e.x + s * 12, e.y, e.rot + s * 1.3);
      Sfx.cannon();
    }
  }
}

// the lance: a red line that tracks you, then holds, then fires down it
function rgBeamTick(G, q, dt) {
  const B = q.beam, p = G.player;
  B.t += dt;
  if (B.t < B.charge) {
    if (B.t < B.charge - 0.35) B.ang = turnToward(B.ang, aimFrom(q.x, q.y), 0.9 * dt);
    q.trot = B.ang;
  } else if (B.t < B.charge + B.fire) {
    if (!B.hit && p.alive && !p.invuln) {
      const dx = p.x - q.x, dy = p.y - q.y, along = dx * dirX(B.ang) + dy * dirY(B.ang);
      const across = Math.abs(dx * Math.cos(B.ang) + dy * Math.sin(B.ang));
      if (along > 0 && across < 10) { B.hit = true; damagePlayer(p, 24); }
    }
    if (!B.sfx) { B.sfx = true; Sfx.laser ? Sfx.laser() : Sfx.cannon(); }
  } else { q.beam = null; q.cd = RG_CAR.lance.cd / (G.diff * q.train.rage); }
  // the bot's warning
  G.hazards.push({ seg: true, x0: q.x, y0: q.y, x1: q.x + dirX(B.ang) * 1200, y1: q.y + dirY(B.ang) * 1200, hw: 16 });
}

function rgPartHit(G, b, q, dmg) {
  if (!q.alive) return;
  const t = q.train;
  if (q.kind === 'engine' && t.cars.some(c => c.alive)) { q.flash = 0.03; if (chance(0.3)) Sfx.ping(); return; }
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false; q.beam = null;
  explosion(q.x, q.y, 38, { ground: true });
  G.shake(6);
  if (q.kind !== 'engine') {
    G.reward(q.x, q.y, 1500, 200);
    if (!t.cars.some(c => c.alive)) {
      G.later(0.3, () => G.say(b.said.exposed ? 'juno' : 'tinker', b.said.exposed ? `${t.def.name[0] + t.def.name.slice(1).toLowerCase()}'s engine is open, Lead!` : "That's all its cars! The engine's naked, Lead. Hit it!", 'tip'));
      b.said.exposed = true;
    }
    return;
  }
  // the engine: the train's finished
  t.dead = true; t.wreckT = 2.2;
  for (const c of t.cars) c.beam = null;
  G.reward(q.x, q.y, 5000, 700);
  explosion(q.x, q.y - 10, 56, { ground: true });
  G.shake(14);
  const live = b.trains.filter(u => !u.dead);
  for (const u of live) u.rage += RG.RAGE;
  const name = t.def.name[0] + t.def.name.slice(1).toLowerCase();
  if (live.length === 2) G.later(0.6, () => G.say('enemy', `${name} is lost! Ring Guard, close up! Full speed, all guns!`, 'talk'));
  else if (live.length === 1) G.later(0.6, () => G.say('pip', `${name}'s off the rails! One left, Lead! Get it!`, 'tip'));
}

function rgWreckDone(G, b, t) {
  for (const q of t.parts) {
    explosion(q.x, q.y, q.kind === 'engine' ? 60 : 40, { ground: true });
    const spr = q.kind === 'engine' ? SPR.loco : SPR[RG_CAR[q.kind].spr];
    Terrain.decal(q.x, worldD(q.y), q.kind === 'engine' ? 60 : 46, decalWreck(spr, q.rot, q.kind === 'engine' ? 40 : 30));
  }
  G.smokers.push({ x: t.engine.x, d: worldD(t.engine.y), t: 10, rate: 0.06, size: 16, cd: 0 });
  G.shake(16);
  t.parts.forEach(q => { q.alive = false; });
  t.gone = true;
  if (b.trains.every(u => u.gone)) rgDown(G, b);
}

function rgDown(G, b) {
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 1.4;
  G.eBullets.length = 0; G.marks = [];
  G.whiteout = 0.4;
}

const RINGGUARD = {
  ground: true,   // (a ground target: see groundBoss in weapons.js)
  update(b, dt) {
    const G = Game;
    b.t += dt;
    if (b.state === 'dying') {
      b.dyingT -= dt;
      if (b.dyingT <= 0) {
        G.boss = null;
        const done = () => { if (G.state !== 'play') return; if (G.briefActive()) G.later(0.3, done); else G.onBossKilled(); };
        G.later(1.2, done);
      }
      return;
    }
    for (const t of b.trains) rgTrainTick(G, b, t, dt);
    for (const t of b.trains) for (const q of t.parts) q.flash -= dt;
    // the fight begins once Erz is in the open
    if (b.state === 'enter' && rgOnScreen(b.trains[0].engine) && b.trains[0].engine.x > 120) {
      b.state = 'fight';
      G.say('enemy', 'Erz at the Kreuz. Eisen, Stahl, close in. Nobody leaves the junction.', 'talk');
      G.later(5, () => G.say('tinker', "The engines are armored till their cars are scrap, Lead. Cars first!", 'tip'));
    }
    for (const t of b.trains) rgAttacks(G, b, t, dt);
    const tot = b.trains.reduce((s, t) => s + t.parts.reduce((a, q) => a + q.max, 0), 0);
    const now = b.trains.reduce((s, t) => s + t.parts.reduce((a, q) => a + (q.alive ? Math.max(0, q.hp) : 0), 0), 0);
    b.maxHp = tot; b.hp = now;
  },
  hit(b, x, y, dmg) {
    if (b.state !== 'fight') return false;
    for (const t of b.trains) {
      if (t.dead) continue;
      for (const q of t.parts) {
        if (!q.alive) continue;
        const dx = x - q.x, dy = y - q.y;
        const along = dx * dirX(q.rot) + dy * dirY(q.rot), across = dx * Math.cos(q.rot) + dy * Math.sin(q.rot);
        if (Math.abs(along) < q.hl && Math.abs(across) < q.hw) { rgPartHit(Game, b, q, dmg); return true; }
      }
    }
    return false;
  },
  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const t of b.trains) {
      if (t.dead) continue;
      for (const q of t.parts) if (q.alive && Math.hypot(x - q.x, y - q.y) < r + q.hl * 0.6) rgPartHit(Game, b, q, dmg);
    }
  },
  damage(b, dmg) {
    // (something that just names the boss: give it to the nearest live car in view)
    const p = Game.player;
    let best = null, bd = 1e12;
    for (const t of b.trains) for (const q of t.parts) {
      if (!q.alive || !rgOnScreen(q) || (q.kind === 'engine' && t.cars.some(c => c.alive))) continue;
      const dd = dist2(q.x, q.y, p.x, p.y);
      if (dd < bd) { bd = dd; best = q; }
    }
    if (best) rgPartHit(Game, b, best, dmg);
  },
  // (the test pilot: the nearest car it can hurt)
  botAim(b) {
    const p = Game.player;
    let best = null, bs = 1e12;
    for (const t of b.trains) {
      if (t.dead) continue;
      const open = !t.cars.some(c => c.alive);
      for (const q of t.parts) {
        if (!q.alive || !rgOnScreen(q) || q.y > p.y - 60 || (q.kind === 'engine' && !open)) continue;
        const s = Math.abs(q.x - p.x) + (p.y - q.y) * 0.3;
        if (s < bs) { bs = s; best = [q.x, q.y]; }
      }
    }
    return best;
  },
  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const t of b.trains) {
      if (t.dead) continue;
      const open = !t.cars.some(c => c.alive);
      for (const q of t.parts) if (q.alive && rgOnScreen(q) && (q.kind !== 'engine' || open)) L.push({ ref: q, x: q.x, y: q.y, seek: true });
    }
  },
  shadow(ctx, b) {
    for (const t of b.trains) for (const q of t.parts) {
      if (t.gone || q.y < -80 || q.y > H + 80) continue;
      const spr = q.kind === 'engine' ? SPR.loco : SPR[RG_CAR[q.kind].spr];
      drawSpr(ctx, spr, q.x + 3, q.y + 4, q.rot, 1, 0.34, 1, 'shadow');
    }
  },
  draw(ctx, b) {
    for (const t of b.trains) {
      if (t.gone) continue;
      for (let i = t.parts.length - 1; i >= 0; i--) {
        const q = t.parts[i];
        if (q.y < -80 || q.y > H + 80 || q.x < -80 || q.x > W + 80) continue;
        const spr = q.kind === 'engine' ? SPR.loco : SPR[RG_CAR[q.kind].spr];
        const dark = !q.alive || t.dead;
        drawSpr(ctx, spr, q.x, q.y, q.rot);
        if (dark) drawSpr(ctx, spr, q.x, q.y, q.rot, 1, 0.55, 1, 'dark');
        if (q.flash > 0) drawSpr(ctx, spr, q.x, q.y, q.rot, 1, 0.3, 1, 'white');
        if (q.kind === 'engine') {
          // the train's colours, a band across the cab roof
          ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot);
          ctx.fillStyle = t.def.stripe; ctx.fillRect(-13, -8, 26, 5);
          ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-13, -3, 26, 1);
          ctx.restore();
        } else if (q.alive) {
          const ts = SPR[RG_CAR[q.kind].tur];
          if (ts) {
            drawSpr(ctx, ts, q.x + 2, q.y + 3, q.trot, 1, 0.3, 1, 'shadow');
            drawSpr(ctx, ts, q.x, q.y, q.trot);
            if (q.flash > 0) drawSpr(ctx, ts, q.x, q.y, q.trot, 1, 0.6, 1, 'white');
          }
        }
        // smoke off a wrecked car
        if (!q.alive && chance(0.08)) smokePuff(q.x + rand(-8, 8), q.y + rand(-20, 20), rand(5, 8), { layer: 'low', alpha: 0.45, vy: 14 });
      }
    }
    // the lances' lines and beams
    for (const t of b.trains) for (const q of t.cars) {
      const B = q.beam;
      if (!B || !q.alive) continue;
      const x1 = q.x + dirX(B.ang) * 1200, y1 = q.y + dirY(B.ang) * 1200;
      ctx.save();
      if (B.t < B.charge) {
        const k = B.t / B.charge, lock = B.t > B.charge - 0.35;
        ctx.globalAlpha = lock ? (Math.floor(B.t * 20) % 2 ? 0.9 : 0.5) : 0.25 + 0.4 * k;
        ctx.strokeStyle = lock ? '#ff6a4a' : '#c0392b'; ctx.lineWidth = lock ? 1.6 : 1;
        ctx.setLineDash([6, 4]); ctx.lineDashOffset = -B.t * 40;
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x1, y1); ctx.stroke();
      } else {
        const f = 1 - (B.t - B.charge) / B.fire;
        ctx.globalAlpha = 0.35 * f; ctx.strokeStyle = '#e08236'; ctx.lineWidth = 16;
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.globalAlpha = 0.8 * f; ctx.strokeStyle = '#f7d88a'; ctx.lineWidth = 7; ctx.stroke();
        ctx.globalAlpha = f; ctx.strokeStyle = '#fff6d6'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      ctx.restore();
    }
  },
};

// ---------------------------------------------------------------------------
// Sprites
// ---------------------------------------------------------------------------
function buildRingrailSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  // armored trolley: a low riveted box on four wheels
  SPR.rrCart = P(24, 40, g => {
    g.fillStyle = '#1b1d1a'; g.fillRect(-11, -18, 4, 8); g.fillRect(7, -18, 4, 8); g.fillRect(-11, 10, 4, 8); g.fillRect(7, 10, 4, 8);
    fillStroke(g, '#4f5a3a', '#1b1d1a', 1); g.beginPath(); g.moveTo(-9, -17); g.lineTo(9, -17); g.lineTo(10, 17); g.lineTo(-10, 17); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6a7550'; g.fillRect(-7, -15, 14, 4);
    g.fillStyle = '#2a2c28'; for (const y of [-6, 4, 12]) { g.fillRect(-8, y, 2, 2); g.fillRect(6, y, 2, 2); }
  });
  SPR.rrCartGun = P(16, 26, g => {
    g.fillStyle = '#2a2c28'; g.fillRect(-4, -12, 2, 9); g.fillRect(2, -12, 2, 9);
    fillStroke(g, '#5a6540', '#1b1d1a', 1); g.beginPath(); g.arc(0, 2, 6, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#7a8560'; g.fillRect(-2, -1, 4, 2);
  });
  // a signal tower: brick, a long glazed upper floor, a gantry of signals
  SPR.rrTower = P(52, 44, g => {
    fillStroke(g, '#6a3a28', '#1b1d1a', 1.2); g.fillRect(-23, -18, 46, 36); g.strokeRect(-23, -18, 46, 36);
    g.fillStyle = '#7f4a32'; g.fillRect(-23, -18, 46, 5);
    g.fillStyle = '#3d4a4a'; g.fillRect(-20, -10, 40, 9);
    g.fillStyle = 'rgba(160,190,190,0.55)'; for (let i = 0; i < 6; i++) g.fillRect(-19 + i * 6.6, -9, 4, 7);
    g.fillStyle = '#2a2c28'; g.fillRect(-20, 4, 40, 2);
    g.fillStyle = '#1b1d1a'; g.fillRect(-25, 12, 50, 3);
    for (const x of [-18, -6, 6, 18]) { g.fillStyle = '#1b1d1a'; g.fillRect(x - 2, 9, 4, 4); g.fillStyle = x % 12 ? '#8fbf5c' : '#c0392b'; g.fillRect(x - 1, 10, 2, 2); }
  });
  // the viaduct's middle span: a girder deck
  SPR.rrSpan = P(30, 116, g => {
    g.fillStyle = '#3b3a35'; g.fillRect(-13, -56, 26, 112);
    g.fillStyle = '#5c5d55'; g.fillRect(-11, -56, 22, 112);
    g.strokeStyle = '#2a2c28'; g.lineWidth = 1;
    for (let y = -56; y < 56; y += 14) { g.beginPath(); g.moveTo(-13, y); g.lineTo(13, y + 14); g.moveTo(13, y); g.lineTo(-13, y + 14); g.stroke(); }
    g.fillStyle = '#88867b'; g.fillRect(-5, -56, 2, 112); g.fillRect(3, -56, 2, 112);
    g.fillStyle = '#2a2c28'; g.fillRect(-14, -56, 2, 112); g.fillRect(12, -56, 2, 112);
  });
  // a box of rocket tubes
  SPR.rrRocketRack = P(24, 30, g => {
    fillStroke(g, '#4a4a3a', '#1b1d1a', 1); g.fillRect(-10, -12, 20, 22); g.strokeRect(-10, -12, 20, 22);
    g.fillStyle = '#1b1d1a'; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.beginPath(), g.arc(-5 + i * 5, -7 + j * 6, 1.8, 0, TAU), g.fill();
    g.fillStyle = '#c79a2e'; g.fillRect(-10, 8, 20, 2);
  });
  // the lance car: an armored flat with a domed emitter housing
  SPR.rrLanceCar = P(32, 92, g => {
    fillStroke(g, '#3b3e38', '#1b1d1a', 1.2); g.fillRect(-14, -44, 28, 88); g.strokeRect(-14, -44, 28, 88);
    g.fillStyle = '#4d514a'; g.fillRect(-12, -42, 24, 84);
    g.fillStyle = '#2a2c28'; for (let y = -38; y < 40; y += 10) { g.fillRect(-13, y, 2, 4); g.fillRect(11, y, 2, 4); }
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill();
    g.fillStyle = '#5c5d55'; g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fill();
    g.fillStyle = '#a3421f'; g.fillRect(-12, 26, 24, 3); g.fillRect(-12, -30, 24, 3);
  });
  SPR.rrLanceHead = P(20, 40, g => {
    g.fillStyle = '#1b1d1a'; g.fillRect(-3, -18, 6, 14);
    g.fillStyle = '#6e6a5e'; g.fillRect(-2, -18, 4, 13);
    g.fillStyle = '#ff6a4a'; g.fillRect(-1.5, -19, 3, 3);
    fillStroke(g, '#4d514a', '#1b1d1a', 1); g.beginPath(); g.arc(0, 2, 7, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,106,74,0.7)'; g.beginPath(); g.arc(0, 2, 3, 0, TAU); g.fill();
  });
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function ringrailInit(G) {
  act4Init(G);
  wingInit(G);
  ovFlightInit(G);
  G.rrTowers = 0;
}

function ringrailUpdate(G, dt) {
  act4Update(G, dt);
  ovFlightTick(G, dt);
  // the first engine stopped
  if (!G.flags.rrFirstTrain) {
    const ob = G.objectives.find(o => o.id === 'trains');
    if (ob && ob.count > 0) {
      G.flags.rrFirstTrain = true;
      G.later(0.5, () => G.say('pip', "Engine's down! Did you see that, Juno? Did you see that?", 'talk'));
      G.later(3.2, () => G.say('juno', "I saw it, Pip. Now watch your six.", 'talk'));
    }
  }
}

function ringrailJumped(G, d) {
  G.rrTowers = G.ground.filter(o => o.tag === 'towers' && o.d < d).length;
}

function ringrailStartBoss(G) {
  G.targetScroll = 0;
  G.later(1.0, () => {
    G.showBanner('WARNING', 'The Ring Guard', 3.5, PC.redHi);
    spawnRingGuard(G);
    loopWaves(G, [
      { type: 'sabre', xs: [150, 300, 450], missile: true }, { type: 'swarm', n: 10, x: 420 }, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true },
      { type: 'kite', xs: [150, 450] }, { type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'vulture', xs: [200, 400] },
      { type: 'cross', left: true, n: 8 }, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true },
    ], 11, () => G.boss && G.boss.impl === RINGGUARD && G.boss.state !== 'dying', 14);
  });
}

function ringrailBar(G) {
  const b = G.boss;
  if (!b || b.impl !== RINGGUARD) return null;
  const left = b.trains.filter(t => !t.dead).length;
  return ['THE RING GUARD', b.maxHp > 1 ? b.hp / b.maxHp : 1, `${left}/3 TRAINS`];
}

function ringrailDrawSky(ctx, G) { ovDrawFlight(ctx, G, true); }
function ringrailDrawAir(ctx, G) { act4DrawAir(ctx, G); ovDrawFlight(ctx, G, false); }
