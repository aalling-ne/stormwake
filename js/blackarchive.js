'use strict';
// ---------------------------------------------------------------------------
// Operation Black Archive (Act IV, mission 21, the act's first): the Bureau's
// vault under the Grauwald hills north of Vossberg, where everything Aurora
// built waits for a train north. Dr. Sand rides with Holm's convoy up the
// valley road to take it before the Bureau can destroy it. Tinker flies again.
//
// The road: warded tanks (their own shields), ward projector trucks (a
// shield over everything near them), guns that lay on the convoy, and at
// the gate the first lances, laser batteries that draw a line before they
// burn. Mid-way, in two quiet stretches, Harrow relays news from the south:
// Greywater is under air attack, Petrel squadron is gone, and Command wants
// to know if Kestrel can be spared. Varga says no.
// Boss: the Furies, three Aurora drone interceptors launched from the vault.
// They take turns diving on the convoy parked at the gate: each lines up
// over a vehicle and draws a beam down on it. Hurt one enough while it
// aims and it breaks off. Two together lay crossing lines on you.
// Lose Sand's truck and the mission is lost.
// ---------------------------------------------------------------------------

const BA = {
  CONVOY: 900,                    // the convoy rolls in from below once the briefing's done
  GRAU: 2600, NEWS1: 6600, VALLEY: 7400, NEWS2: 9900, GATE0: 12200,
  BOSS: 15600,
  TRUCK_HP: 70, TANK_HP: 100, SAND_HP: 200,
  FURY_HP: 440,
};
BA.GATE = BA.BOSS + 240;          // where the convoy parks (screen y ≈ 640 once the ground stops)
BA.VAULT = BA.BOSS + 690;         // the vault doors (screen y ≈ 200)
BA.GEN_END = BA.VAULT + 900;
const BA_STOPS = [[-1e9, [88, 90, 84]], [BA.GRAU, [80, 86, 78]], [BA.GATE0, [90, 92, 88]], [1e9, [92, 94, 90]]];

function generateArchive(seed) {
  const m = act4Map(seed, {
    salt: 0xa7c41e05, stops: BA_STOPS, end: BA.GEN_END,
    road: { x: 300, amp: 70, to: BA.GATE + 40 },
    rivers: [{ d: BA.VALLEY + 900, hw: 30 }],
    lots: [[BA.GATE - 90, BA.GATE + 60, 110, 490, 's'], [BA.VAULT - 140, BA.VAULT + 40, 170, 430, 's'], [BA.GATE0 + 400, BA.GATE0 + 700, 380, 560, 's']],
    rocks: [[BA.GRAU, BA.VALLEY, 9, 18, 34], [BA.VALLEY + 1200, BA.GATE0, 7, 16, 30], [BA.VAULT - 400, BA.GEN_END, 10, 26, 50]],
    craters: [[BA.GATE0, BA.GATE, 14]],
    trees: { step: 56, dense: 0.34, skip: [[BA.GATE - 300, BA.GEN_END, 0.85]] },
  });
  m.paintExtra = paintArchiveExtra;
  // the road stays clear for the convoy; the gate apron and the vault for the fight
  m.reserve = (x, d, r) => (d > BA.CONVOY - 200 && d < BA.GATE && Math.abs(x - m.roadX(d)) < 34 + r) || d > BA.GATE - 120;
  return m;
}

// the hillside and the vault mouth at the top of the valley
function paintArchiveExtra(g, c) {
  const { d0, d1 } = c, V = BA.VAULT;
  if (V + 420 < d0 || V - 200 > d1) return null;
  // the hill: dark rock rising behind the vault
  g.fillStyle = 'rgba(28,30,28,0.55)'; g.beginPath(); g.ellipse(300, -V - 260, 420, 300, 0, 0, TAU); g.fill();
  g.fillStyle = '#4a4942';
  g.beginPath(); g.moveTo(80, -V - 40); g.lineTo(190, -V - 30); g.lineTo(230, -V - 60); g.lineTo(370, -V - 60); g.lineTo(410, -V - 30); g.lineTo(520, -V - 40); g.lineTo(560, -V - 420); g.lineTo(40, -V - 420); g.closePath(); g.fill();
  g.fillStyle = 'rgba(235,233,224,0.25)'; for (let k = 0; k < 40; k++) g.fillRect(60 + (k * 97) % 480, -V - 60 - (k * 53) % 340, 14, 4);
  // the portal: a concrete frame round the doors
  g.fillStyle = '#717068'; g.fillRect(210, -V - 66, 180, 44);
  g.fillStyle = '#383a35'; g.fillRect(222, -V - 58, 156, 34);
  g.fillStyle = EN_RED; g.fillRect(210, -V - 22, 180, 4);
  g.fillStyle = '#e3c24e'; for (let x = 214; x < 386; x += 16) g.fillRect(x, -V - 18, 8, 3);
  // the launch rails out onto the apron
  g.fillStyle = '#2b2c26'; for (const x of [250, 300, 350]) g.fillRect(x - 3, -V - 20, 6, 120);
  return null;
}

// ---------------------------------------------------------------------------
// A gun beside the road that lays on the convoy as it passes (two shells).
const BA_LAYER = Object.assign({}, GROUND_TYPES.htank, { update: updateBaLayer });
function updateBaLayer(o, dt) {
  const G = Game;
  if (!o.laid && G.state === 'play' && o.sy > 60 && o.sy < 380) {
    const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] });
    if (t && t.mode === 'drive') { o.laid = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.2, dur: 3.6 }); o.laidOn = t; }
  }
  if (o.laid && !o.laid.done && friendAlive(o.laidOn)) {
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(o.laidOn.x - o.sx, o.laidOn.y - o.sy), 1.6 * dt);
    return false;
  }
  return true;
}

function placeArchive(m, seed) {
  const R = makeRng(seed ^ 0xa7c4eed5);
  const { add, reserve, place, finish } = groundPlacer(m);
  const guns = L => L.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-14, 14), opts || {}));
  const column = (d0, kinds, speed = 15) => kinds.forEach((k, i) => add(k, 0, d0 + i * 56, { road: true, dir: -1, speed, lane: i % 2 ? 7 : -7, tag: k === 'wtank' || k === 'aegis' ? 'wards' : undefined }));
  // a ward projector and what it covers
  const cluster = (x, d, kinds) => {
    add('aegis', x, d, { tag: 'wards', rot: Math.PI }); reserve(x, d, 30);
    kinds.forEach(([k, dx, dd]) => place(k, x + dx, d + dd, { tag: k === 'wtank' ? 'wards' : undefined, rot: Math.PI, trot: Math.PI }));
  };
  const layer = (d, side) => add('htank', clamp(m.roadX(d) + side * 62, 40, W - 40), d, { def: BA_LAYER, rot: Math.PI, trot: Math.PI });

  // (nothing that shoots while the opening briefs play: no guns below 2000,
  // none from 7300 to 8100 or 10000 to 11200 while Harrow's news comes in)
  // --- the Hohenbrücke road: first wards
  guns([['aa', 110, 2000], ['flak', 490, 2100], ['wtank', 150, 2300, { tag: 'wards', rot: Math.PI }], ['aa', 470, 2500]]);
  cluster(460, 2800, [['tank', -40, 30], ['aa', 40, 50]]);
  // --- the Grauwald
  guns([['sam', 100, 3150], ['wtank', 480, 3350, { tag: 'wards', rot: Math.PI }], ['flak', 120, 3550], ['aa', 500, 3750]]);
  layer(3650, -1);
  cluster(130, 4050, [['wtank', 30, 40], ['flak', -20, -40]]);
  guns([['aa', 480, 4300], ['ripsaw', 470, 4650], ['sam', 110, 4900], ['wtank', 490, 5150, { tag: 'wards', rot: Math.PI }]]);
  column(4500, ['wtank', 'aegis', 'tank', 'htank']);
  layer(5400, 1);
  cluster(460, 5800, [['flak', -40, 20], ['wtank', 30, 50], ['aa', -10, -50]]);
  guns([['aa', 110, 6150]]);
  // --- the Steinach valley (between Harrow's two calls)
  guns([['flak', 480, 7950], ['wtank', 120, 8100, { tag: 'wards', rot: Math.PI }], ['sam', 490, 8350], ['aa', 110, 8600]]);
  cluster(140, 8850, [['htank', 30, 40], ['flak', -20, -40]]);
  layer(8750, 1);
  guns([['aa', 480, 9150], ['ripsaw', 120, 9300]]);
  // --- the climb to the gate
  guns([['aa', 480, 12400], ['wtank', 110, 12550, { tag: 'wards', rot: Math.PI }], ['flak', 490, 12750], ['sam', 100, 12950]]);
  column(12700, ['wtank', 'aegis', 'htank', 'wtank']);
  cluster(470, 13250, [['wtank', -30, 40], ['aa', 30, -30]]);
  guns([['ripsaw', 110, 13350], ['flak', 300, 13550]]);
  layer(13100, -1);
  // the first lances, guarding the gate
  for (const [x, d] of [[120, 13750], [480, 14150], [140, 14600], [470, 14950]]) { add('lance', x, d, { tag: 'lances' }); reserve(x, d, 30); }
  guns([['flak', 460, 13900], ['aa', 130, 14300], ['wtank', 470, 14450, { tag: 'wards', rot: Math.PI }], ['sam', 480, 14750]]);
  cluster(130, 15200, [['wtank', 40, 30], ['flak', -10, -50]]);
  layer(14700, 1);
  return finish();
}

// ---------------------------------------------------------------------------
function archiveScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Black Archive is go. Holm's convoy has Dr. Sand aboard, and it's on the valley road for the vault. Keep that road clear.");
  brief(40, 'sand', "Everything Aurora has built is in that vault, waiting for a train north. If they can't move it, they'll destroy it. Please hurry.");
  chat(1300, 'tinker', "And I'm back on your wing, Lead. Bram built my new jet out of Bureau crates. If it starts glowing, tell me.");
  fn(BA.CONVOY, G => baSpawnConvoy(G));
  wave(1250, { type: 'cross', left: true, n: 5 });
  wave(1600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  fn(1950, G => G.say('tinker', "Lead, that tank's wearing some kind of shield! Your rounds are burning it down. Keep at it, it comes back if you let up.", 'chatter'));
  wave(2050, { type: 'sabre', xs: [180, 420] });
  fn(2400, G => G.say('sand', "The truck with the ring on its mast is a ward projector. It shields everything near it. Kill the truck first!", 'chatter'));

  // the Grauwald
  wave(2700, { type: 'uturn', left: false, n: 6 });
  wave(3000, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  chat(3200, 'enemy', 'Grauwald post to Archive: Republic column on the valley road, with air cover. They are coming for the vault.');
  wave(3450, { type: 'cross', left: false, n: 6 });
  wave(3800, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4100, { type: 'sabre', xs: [150, 300, 450] });
  wave(4450, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(4800, { type: 'vulture', xs: [300] });
  wave(5100, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(5400, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  wave(5750, { type: 'uturn', left: true, n: 6 });
  chat(6000, 'enemy', 'Archive to all posts: hold the valley! The trains need two more hours!');

  // news from the south (a lull)
  brief(BA.NEWS1, 'control', "Kestrel, Harrow Control, relaying for Major Varga. Greywater is under air attack. Petrel squadron is up to meet it.");
  chat(BA.NEWS1 + 500, 'control', "...Greywater, Harrow, say again? All four? ...Kestrel, we've lost contact with Petrel squadron. All four aircraft.");
  chat(BA.NEWS1 + 640, 'tinker', "Petrel. That was Pip's squadron, Lead. Two weeks ago he'd have been up there with them.");

  // the Steinach valley
  wave(7700, { type: 'sabre', xs: [180, 420] });
  wave(7950, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8250, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(8550, { type: 'cross', left: true, n: 6 });
  wave(8850, { type: 'vulture', xs: [180, 420] });
  wave(9200, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(9500, { type: 'kite', xs: [200, 400] });
  brief(BA.NEWS2, 'varga', "Kestrel, Varga. One fighter took Petrel apart. Greywater says it hit them with lasers, and drones came in ahead of it.");
  brief(BA.NEWS2 + 10, 'tinker', "One fighter... Lead, that's Gyrfalcon. That's where Nordheim sent him.");
  brief(BA.NEWS2 + 20, 'control', "Kestrel, Command is asking whether you can be spared for the south.");
  brief(BA.NEWS2 + 30, 'varga', "Not today. Whatever he's flying came out of a vault like this one. Get Sand inside, Kestrel.");

  // the climb to the gate
  wave(11500, { type: 'cross', left: false, n: 6 });
  wave(11800, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(12150, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(12450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(12600, { type: 'kite', xs: [160, 440] });
  wave(12750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  fn(13250, G => G.say('sand', "Lances ahead! Laser batteries. They draw a line before they fire. Stay out of it, and kill them while they aim!", 'chatter'));
  wave(13450, { type: 'uturn', left: true, n: 6 });
  wave(13750, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 440] });
  fn(14050, G => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] }); if (t) strikeBomber('raven', t, { dmg: STRIKE_KILL, speed: 135, air: { hp: 80 } }); });
  wave(14300, { type: 'sabre', xs: [180, 420] });
  wave(14450, { type: 'kite', xs: [150, 300, 450], gap: 0.8 });
  wave(14600, { type: 'vulture', xs: [300] });
  chat(14750, 'enemy', 'Archive to Nordheim: the column is at the gate. We cannot hold. Request permission to release the Furies.');
  chat(15200, 'enemy', 'Nordheim to Archive. Granted. Leave nothing for them.');
  S.push({ d: BA.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const ARCHIVE_OBJECTIVES = [
  { id: 'convoy', label: "Get Holm's convoy to the vault", bonus: 450, protect: true, total: 4, need: 3, hud: 'CONVOY' },
  { id: 'wards', label: 'Break the warded armor', bonus: 400, frac: 0.6 },
  { id: 'lances', label: 'Knock out the lances at the gate', bonus: 250, frac: 0.75 },
];
const ARCHIVE_ZONES = [
  [0, 'The Hohenbrücke road'], [BA.GRAU, 'The Grauwald'], [BA.VALLEY, 'The Steinach valley'], [BA.GATE0, 'The Archive gate'], [BA.BOSS - 100, 'The Black Archive'],
];

// ---------------------------------------------------------------------------
// Holm's convoy: two tanks and two trucks, with Sand's truck in the middle.
// It drives up the road holding the lower middle of your screen, and at the
// gate pulls off onto the apron in a line.
// ---------------------------------------------------------------------------
const BA_ORDER = [['rtank', 'convoy'], ['rtruck', 'convoy'], ['sand', 'sand'], ['rtruck', 'convoy'], ['rtank', 'convoy']];
const BA_PARK = [150, 225, 300, 375, 450];

function baSpawnConvoy(G) {
  if (G.baConvoy) return;
  const C = G.baConvoy = { anchor: G.rcam - 60, v: SCROLL_SPEED, parked: false, list: [] };
  BA_ORDER.forEach(([k, tag], i) => {
    const hp = k === 'sand' ? BA.SAND_HP : k === 'rtank' ? BA.TANK_HP : BA.TRUCK_HP;
    const e = {
      escort: true, conv: true, kind: k, tag, hp, max: hp, i, offD: -i * 54, lane: i % 2 ? 6 : -6,
      x: 300, y: H + 60, sx: 300, sy: H + 60, d: C.anchor - i * 54, rot: 0, aim: 0, lift: 0, t: 0, flash: 0, smokeT: 0,
      dead: false, leaving: false, mode: 'drive', beamR: 14,
      spr: k === 'rtank' ? 'rtank' : k === 'sand' ? 'baSandTruck' : 'rtruck', update: updateBaVehicle, draw: drawBaVehicle,
    };
    C.list.push(e); G.escorts.push(e);
  });
  const look = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.4, look); return; }
    G.say('tinker', "There's the convoy, Lead, coming up behind us. Sand's in the middle truck, the one with the pennant.", 'chatter');
  };
  G.later(2, look);
}

function updateBaConvoy(G, dt) {
  const C = G.baConvoy;
  if (!C) return;
  if (!C.parked) {
    // hold the convoy's middle about 560 down your screen, never faster than it can go
    const midY = groundY(C.anchor - 108);
    const want = clamp(G.scroll + (midY - 560) * 0.6, 0, 150);
    C.v = approach(C.v, want, 60, dt);
    C.anchor += C.v * dt;
    if (C.anchor >= BA.GATE) { C.anchor = BA.GATE; C.parked = true; baParked(G); }
  }
}

function updateBaVehicle(e, dt) {
  const G = Game, m = G.map, C = G.baConvoy;
  if (e.mode === 'drive') {
    e.d = C.anchor + e.offD;
    e.x = m.roadX(e.d) + e.lane;
    e.rot = headingOf(m.roadDX(e.d), -1);
    if (C.parked) { e.mode = 'park'; e.p0 = [e.x, e.d]; e.pt = 0; }
  } else if (e.mode === 'park') {
    // off the road onto the apron, into a line abreast
    e.pt = Math.min(1, e.pt + dt / 2.4);
    const u = easeOutCubic(e.pt), tx = BA_PARK[e.i], td = BA.GATE + 10;
    const nx = lerp(e.p0[0], tx, u), nd = lerp(e.p0[1], td, u);
    if (e.pt < 1) e.rot = turnToward(e.rot, headingOf(nx - e.x, -(nd - e.d) - 0.01), 6 * dt);
    else e.rot = turnToward(e.rot, 0, 3 * dt);
    e.x = nx; e.d = nd;
  }
  e.y = groundY(e.d); e.sx = e.x; e.sy = e.y;
  e.aim = turnToward(e.aim, 0, 2 * dt);
  if (e.mode === 'drive' && chance(dt * 5)) FX.add({ kind: 'smoke', x: e.x - dirX(e.rot) * 14, y: e.y - dirY(e.rot) * 14, size: 3, grow: 9, life: 0.7, alpha: 0.25, ground: true, layer: 'ground' });
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.06 : 0.14; smokePuff(e.x + rand(-4, 4), e.y + rand(-4, 4), rand(4, 7), { alpha: 0.5 }); }
  }
}

function drawBaVehicle(ctx, e) {
  const s = SPR[e.spr];
  drawSpr(ctx, s, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.7, 1, 'white');
  if (e.kind === 'rtank') drawSpr(ctx, SPR.rtankTurret, e.x, e.y, e.rot + e.aim);
  if (e.kind === 'sand') {
    // her pennant: Republic yellow, streaming back off the cab
    const ax = e.x + dirX(e.rot) * 10, ay = e.y + dirY(e.rot) * 10, bx = -dirX(e.rot), by = -dirY(e.rot), w = Math.sin(Game.t * 12) * 2;
    ctx.fillStyle = PC.yellow;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + bx * 12 + by * w, ay + by * 12 - bx * w); ctx.lineTo(ax + by * 4, ay - bx * 4); ctx.closePath(); ctx.fill();
  }
}

// at the gate: everyone who made it counts
function baParked(G) {
  G.say('sefa', "Kestrel, Dunmore. We've got the gate. Holm's men are setting charges on the vault doors.", 'brief');
}

// ---------------------------------------------------------------------------
// The Furies: three Aurora drone interceptors
// ---------------------------------------------------------------------------
AIR_TYPES.fury = {
  spr: 'fury', hp: BA.FURY_HP, r: 18, score: 6000, credits: 900, size: 40, noFire: true, bossAir: true, bumpDmg: 14, onDamage: furyDamage, onKill: furyDown,
  hull: [[0, -28], [6, -14], [28, 2], [28, 7], [12, 8], [10, 20], [0, 18]],
};
const FURY = { AIM: 1.9, LOCK: 0.3, FIRE: 0.45, HW: 8, BREAK: 45, PINCER: 1.2 };
const FURY_DOORS = [250, 300, 350];

function spawnFuries(G) {
  const F = G.furies = { list: [], t: 0, atkT: 3.0, diveT: 7.0, rage: 1, k: 0 };
  FURY_DOORS.forEach((x, i) => {
    const e = spawnAir('fury', () => [x, groundY(BA.VAULT) + 30], {
      ai: furyAI, draw: drawFury, fs: 'launch', st: -i * 0.7, lift: 0, vx: 0, vy: 0, tx: x, ty: 200, wpT: 0,
      la: Math.PI, rot: Math.PI, bank: 0, invuln: true, boltT: rand(1, 2), i, shadowOff: [6, 10],
    });
    e.x = x; e.y = groundY(BA.VAULT) + 30;
    F.list.push(e);
  });
}

function furyPickSpot(e) {
  const p = Game.player;
  e.tx = clamp(p.x + rand(-220, 220), 60, W - 60);
  e.ty = rand(100, 300);
  e.wpT = rand(1.1, 2.0);
}

function furyAI(e, dt) {
  const G = Game, F = G.furies, p = G.player;
  e.st += dt;
  if (e.fs === 'launch') {
    // out of the vault doors along the rails, lifting off as it goes
    if (e.st < 0) return;
    e.lift = Math.min(1, e.st / 1.6);
    e.y = groundY(BA.VAULT) + 30 + e.lift * 70;
    if (e.st > 1.6) { e.fs = 'climb'; e.st = 0; e.ty = 150 + e.i * 30; e.tx = [140, 300, 460][e.i]; }
    return;
  }
  e.lift = 1;
  if (e.fs === 'climb') {
    furySteer(e, e.tx, e.ty, 260, 700, dt);
    if (e.st > 1.4) { e.fs = 'fight'; e.st = 0; e.invuln = false; furyPickSpot(e); }
  } else if (e.fs === 'fight') {
    e.wpT -= dt;
    if (e.wpT <= 0) furyPickSpot(e);
    furyJink(e, dt);
    furySteer(e, e.tx, e.ty, 300 * F.rage, 900, dt);
    e.la = turnToward(e.la, headingOf(p.x - e.x, p.y - e.y), 3 * dt);
    // loose bolts while it moves
    e.boltT -= dt * F.rage;
    if (e.boltT <= 0 && G.state === 'play' && p.alive && e.y < p.y - 80) { e.boltT = rand(1.6, 2.4) / G.diff; eShot(e.x, e.y + 14, aimFrom(e.x, e.y), 330, SPR.bPink, 6, 4.5); Sfx.eshot(); }
  } else if (e.fs === 'bolts') {
    // a burst of six fast bolts at you
    furySteer(e, e.tx, e.ty, 120, 600, dt);
    e.boltT -= dt;
    if (e.boltT <= 0) {
      e.boltT = 0.09; e.n++;
      if (p.alive) { const a = aimFrom(e.x, e.y); for (const k of [-1, 1]) eShot(e.x + k * 6, e.y + 14, a + k * 0.06, 360, SPR.bPink, 6, 4.5); Sfx.eshot(); }
      if (e.n >= 9) { e.fs = 'fight'; e.st = 0; e.boltT = 1.2; }
    }
  } else if (e.fs === 'dive' || e.fs === 'daim' || e.fs === 'dlock' || e.fs === 'dfire') {
    furyDive(e, dt);
  } else if (e.fs === 'paim' || e.fs === 'plock' || e.fs === 'pfire') {
    // the pincer: two of them, lines laid on you from either side
    furySteer(e, e.tx, e.ty, 160, 600, dt);
    if (e.fs === 'paim') { e.la = turnToward(e.la, headingOf(p.x - e.x, p.y - e.y), 1.3 * dt); if (e.st > FURY.PINCER) { e.fs = 'plock'; e.st = 0; Sfx.lock(1); } }
    else if (e.fs === 'plock') { if (e.st > FURY.LOCK) { e.fs = 'pfire'; e.st = 0; e.once = null; Sfx.beamOn(); } }
    else { burnLine(e, e.x + dirX(e.la) * 18, e.y + dirY(e.la) * 18, e.la, FURY.HW, dt, { dmg: 8 }); if (e.st > FURY.FIRE) { e.fs = 'fight'; e.st = 0; furyPickSpot(e); } }
  }
  e.bank = lerp(e.bank, clamp(e.vx / 360, -1, 1), 1 - Math.exp(-8 * dt));
  const face = e.fs.startsWith('d') || e.fs.startsWith('p') ? e.la : Math.PI + clamp(angleDiff(Math.PI, e.la), -0.6, 0.6);
  e.rot = turnToward(e.rot, face, 5 * dt);
  e.entered = true;
}

// a stream of rounds lined up on it: a sharp sidestep (every couple of seconds at most)
function furyJink(e, dt) {
  e.jinkCD = (e.jinkCD || 0) - dt;
  if (e.jinkCD > 0) return;
  let threat = 0;
  for (const b of Game.pBullets) {
    if (b.y < e.y || b.y > e.y + 300 || b.vy >= 0) continue;
    if (Math.abs(b.x + b.vx * (b.y - e.y) / -b.vy - e.x) < 22) threat++;
  }
  if (threat < 5) return;
  const dir = e.x < 120 ? 1 : e.x > W - 120 ? -1 : (chance(0.5) ? -1 : 1);
  e.tx = clamp(e.x + dir * rand(110, 170), 50, W - 50); e.vx = dir * 320; e.wpT = rand(0.8, 1.2);
  e.jinkCD = rand(1.8, 2.6) / Game.furies.rage;
}

function furySteer(e, tx, ty, maxV, acc, dt) {
  let dvx = (tx - e.x) * 3, dvy = (ty - e.y) * 3;
  const l = Math.hypot(dvx, dvy);
  if (l > maxV) { dvx *= maxV / l; dvy *= maxV / l; }
  let ax = dvx - e.vx, ay = dvy - e.vy;
  const al = Math.hypot(ax, ay), lim = acc * dt;
  if (al > lim) { ax *= lim / al; ay *= lim / al; }
  e.vx += ax; e.vy += ay;
  e.x = clamp(e.x + e.vx * dt, 30, W - 30); e.y = clamp(e.y + e.vy * dt, 60, 420);
}

// A dive on the convoy: over the vehicle, a line down onto it, then the beam.
// Enough damage while it's aiming and it breaks off.
function furyDive(e, dt) {
  const G = Game, f = e.diveAt;
  const end = () => { e.fs = 'fight'; e.st = 0; furyPickSpot(e); if (e.strike) e.strike.done = true; e.strike = null; };
  if (!friendAlive(f)) { end(); return; }
  const [fx, fy] = friendXY(f);
  if (e.fs === 'dive') {
    furySteer(e, fx, clamp(fy - 330, 90, 330), 380, 1100, dt);
    e.la = turnToward(e.la, headingOf(fx - e.x, fy - e.y), 3 * dt);
    if (e.st > 1.2 || dist2(e.x, e.y, fx, clamp(fy - 330, 90, 330)) < 20 * 20) {
      e.fs = 'daim'; e.st = 0; e.taken = 0; e.tick = 0;
      // (marked like any strike: a reticle on the vehicle, a line back to the Fury)
      e.strike = addStrike('beam', e, f, { dur: 99, dmg: STRIKE_HALF });
    }
  } else if (e.fs === 'daim') {
    furySteer(e, fx, clamp(fy - 330, 90, 330), 60, 400, dt);
    e.la = turnToward(e.la, headingOf(fx - e.x, fy - e.y), 2 * dt);
    e.tick -= dt;
    if (e.tick <= 0) { e.tick = 0.3; Sfx.lock(e.st / FURY.AIM); }
    if (e.taken >= FURY.BREAK) {
      // driven off
      end(); e.ty = 120;
      scorePop(e.x, e.y - 30, 'DRIVEN OFF', PC.greenHi);
      G.reward(e.x, e.y, 300, 40);
      if (!G.flags.baDriven) { G.flags.baDriven = true; G.say('tinker', "That broke its run! Hit them while they line up, Lead!", 'chatter'); }
    } else if (e.st > FURY.AIM) { e.fs = 'dlock'; e.st = 0; Sfx.lock(1); }
  } else if (e.fs === 'dlock') {
    if (e.st > FURY.LOCK) { e.fs = 'dfire'; e.st = 0; e.once = null; Sfx.beamOn(); G.shake(3); }
  } else {
    burnLine(e, e.x + dirX(e.la) * 18, e.y + dirY(e.la) * 18, e.la, FURY.HW, dt, { dmg: 8, friendDmg: STRIKE_HALF, target: f });
    if (e.st > FURY.FIRE) { end(); e.ty = rand(100, 180); }
  }
}

// the three of them take turns: bolts, a pincer, and a dive on the convoy
function updateFuries(G, dt) {
  const F = G.furies;
  if (!F) return;
  const live = F.list.filter(e => !e.dead);
  if (!live.length || G.state !== 'play' || !G.player.alive || !G.bossOn) return;
  const idle = live.filter(e => e.fs === 'fight');
  F.diveT -= dt * F.rage;
  if (F.diveT <= 0 && idle.length && !live.some(e => e.fs.startsWith('d'))) {
    // Sand's truck takes one dive in three at most, while anything else is left to go for
    F.dives = (F.dives || 0) + 1;
    const C = G.baConvoy, others = C ? C.list.filter(q => friendAlive(q) && q.kind !== 'sand') : [];
    const sand = C && C.list.find(q => q.kind === 'sand' && friendAlive(q));
    const t = others.length && (F.dives % 3 || !sand) ? pick(others) : sand || pickStrikeTarget(W / 2, 200, { kinds: ['escort'] });
    if (t) {
      const e = idle.reduce((a, b) => (Math.abs(a.x - t.x) < Math.abs(b.x - t.x) ? a : b));
      e.fs = 'dive'; e.st = 0; e.diveAt = t;
      if (!G.flags.baDive) { G.flags.baDive = true; G.say('sand', "It's lining up on the convoy! Hit it before it fires!", 'chatter'); }
    }
    F.diveT = (live.length === 1 ? 8.5 : 10) / G.diff;
    return;
  }
  F.atkT -= dt * F.rage;
  if (F.atkT > 0 || !idle.length) return;
  F.k++;
  if (F.k % 3 === 0 && idle.length >= 2) {
    // two of them, either side of you
    const p = G.player, pair = idle.slice(0, 2);
    pair.forEach((e, j) => { e.fs = 'paim'; e.st = 0; e.tx = clamp(p.x + (j ? 1 : -1) * rand(150, 220), 50, W - 50); e.ty = rand(120, 240); });
    F.atkT = 3.4 / G.diff;
  } else if (F.k % 3 === 1) {
    // a fan of slow bolts from one of them
    const e = pick(idle), p = G.player;
    eFan(e.x, e.y + 14, aimFrom(e.x, e.y), live.length === 1 ? 11 : 9, 1.1, 220, SPR.bPink, 7);
    Sfx.eshot();
    F.atkT = (live.length === 1 ? 1.1 : 1.5) / G.diff;
  } else {
    const e = pick(idle);
    e.fs = 'bolts'; e.st = 0; e.n = 0; e.boltT = 0.2;
    F.atkT = (live.length === 1 ? 1.2 : 1.6) / G.diff;
  }
}

function furyDamage(e, dmg) {
  // (damageAir calls this for the Furies, after the boss resist)
  if (e.fs === 'daim') e.taken = (e.taken || 0) + dmg;
}

function furyDown(e) {
  const G = Game, F = G.furies;
  explosion(e.x, e.y, 50); explosion(e.x + rand(-16, 16), e.y + rand(-16, 16), 30);
  G.shake(10);
  const left = F.list.filter(q => !q.dead && q !== e).length;
  F.rage = 1 + (3 - left) * 0.22;
  if (left === 2) G.say('enemy', 'Fury Two is lost! Furies, close up. Destroy the column!', 'chatter');
  else if (left === 1) G.later(0.8, () => G.say('tinker', "One left, Lead! It's getting faster. Finish it!", 'chatter'));
  else if (left === 0) {
    G.eBullets.length = 0;
    G.later(1.6, () => G.onBossKilled());
  }
}

function drawFury(ctx, e) {
  const lift = e.lift ?? 1, sc = 0.7 + 0.3 * lift, s = SPR.fury;
  ctx.globalCompositeOperation = 'lighter';
  const f = rand(0.8, 1.2) * lift;
  for (const k of [-1, 1]) {
    const x = e.x - dirX(e.rot) * 18 * sc + Math.cos(e.rot) * 7 * k * sc, y = e.y - dirY(e.rot) * 18 * sc + Math.sin(e.rot) * 7 * k * sc;
    ctx.drawImage(SPR.glowO.img, x - 7 * f, y - 7 * f, 14 * f, 14 * f);
  }
  ctx.globalCompositeOperation = 'source-over';
  const sx = 1 - Math.abs(e.bank || 0) * 0.3;
  drawSpr(ctx, s, e.x, e.y, e.rot, sc, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, sc, 0.75, sx, 'white');
  // its eye: brighter as it aims
  const aiming = e.fs === 'daim' || e.fs === 'paim' || e.fs === 'dlock' || e.fs === 'plock';
  const ex = e.x + dirX(e.rot) * 20 * sc, ey = e.y + dirY(e.rot) * 20 * sc, r = aiming ? 9 + 4 * Math.sin(Game.t * 30) : 5;
  ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage((aiming ? SPR.glowW : SPR.glowR).img, ex - r, ey - r, r * 2, r * 2);
  ctx.globalCompositeOperation = 'source-over';
}

// lines and beams over everything else
function drawFuryLines(ctx, G) {
  const F = G.furies;
  if (!F) return;
  for (const e of F.list) {
    if (e.dead) continue;
    const ex = e.x + dirX(e.la) * 18, ey = e.y + dirY(e.la) * 18;
    if (e.fs === 'daim' || e.fs === 'paim') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, false, clamp(e.st / (e.fs === 'daim' ? FURY.AIM : FURY.PINCER) + 0.3, 0.3, 1));
    else if (e.fs === 'dlock' || e.fs === 'plock') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, true);
    else if (e.fs === 'dfire' || e.fs === 'pfire') drawBeam(ctx, ex, ey, e.la, BEAM_FAR, FURY.HW, clamp((FURY.FIRE - e.st) / 0.1, 0, 1));
  }
}

// --- art ----------------------------------------------------------------------
function drawFurySpr(g) {
  // a pilotless interceptor: swept blades, twin engines, a lens for a nose
  const metal = linGrad(g, 0, -10, 0, 20, ['#4a4552', '#1e1c22']);
  both(s => {
    polyS(g, [[5, -14], [28, 2], [28, 7], [12, 8]], s); fillStroke(g, metal, '#0e0f0d');
    polyS(g, [[22, 1], [28, 2], [28, 7], [23, 7]], s); g.fillStyle = EN_RED; g.fill();
    polyS(g, [[5, 6], [10, 20], [6, 21]], s); fillStroke(g, '#2b2930', '#0e0f0d', 0.6);
    g.beginPath(); g.arc(7 * s, 14, 3, 0, TAU); fillStroke(g, '#1b1a1e', '#0e0f0d', 0.6);
  });
  symPath(g, [[0, -28], [3, -22], [6, -10], [6, 8], [4, 18], [0, 19]]);
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#232127', '#6a6474', '#232127']), '#0e0f0d');
  g.fillStyle = '#9a7aa6'; g.fillRect(-1, -12, 2, 18);
  g.beginPath(); g.arc(0, -22, 2.6, 0, TAU); fillStroke(g, '#c2577a', '#0e0f0d', 0.6);
}
function drawBaSandTruck(g) {
  // a Republic staff truck: olive canvas over the bed, a yellow stripe
  g.beginPath(); g.roundRect(-9, -20, 18, 40, 3); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#3d4329', '#6b7448', '#3d4329']), '#0e0f0d', 1);
  g.fillStyle = '#4c5433'; g.fillRect(-7, -18, 14, 9);
  g.fillStyle = '#5d8aa0'; g.fillRect(-6, -17, 12, 3);
  g.fillStyle = '#5c5f4a'; g.fillRect(-8, -6, 16, 24);
  g.fillStyle = 'rgba(14,15,13,0.35)'; for (let y = -3; y < 18; y += 5) g.fillRect(-8, y, 16, 1.2);
  g.fillStyle = PC.yellow; g.fillRect(-8, 4, 16, 2);
  g.fillStyle = '#1b1d1a'; for (const s of [-1, 1]) for (const y of [-12, 4, 13]) g.fillRect(s * 9 - 1.5, y, 3, 6);
}
function buildArchiveSprites() {
  SPR.fury = new PSprite(64, 64, drawFurySpr);
  SPR.baSandTruck = new PSprite(22, 44, drawBaSandTruck);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function archiveInit(G) {
  G.baConvoy = null; G.furies = null;
  act4Init(G);
  wingInit(G);
}

function archiveUpdate(G, dt) {
  act4Update(G, dt);
  updateBaConvoy(G, dt);
  updateFuries(G, dt);
  const F = G.furies;
  if (F) for (const e of F.list) {
    if (e.dead) continue;
    if (e.fs === 'daim' || e.fs === 'dlock' || e.fs === 'dfire' || e.fs === 'paim' || e.fs === 'plock' || e.fs === 'pfire') {
      if (e.fs !== 'daim' || e.st > FURY.AIM * 0.4) G.hazards.push({ lane: true, x: e.x, y: e.y, ang: e.la, hw: FURY.HW + 14 });
    }
  }
  // a convoy vehicle lost: its wreck stays on the road
  const C = G.baConvoy;
  if (C) for (const e of C.list) {
    if (e.dead && !e.wrecked) { e.wrecked = true; Terrain.decal(e.x, e.d, 30, decalWreck(SPR[e.spr], e.rot, 16)); G.smokers.push({ x: e.x, d: e.d, t: 9, rate: 0.1, size: 7, cd: 0 }); }
  }
  // Sand's truck destroyed: the mission goes with it
  const s = C && C.list.find(e => e.kind === 'sand');
  if (s && s.dead && G.state === 'play') {
    G.outcome = 'lost'; G.state = 'dead'; G.endT = 5.5;
    G.failReason = "Dr. Sand's truck lost";
    G.radio.queue.length = 0; G.radio.cur = null;
    G.player.invuln = 99;
    G.say('varga', "We've lost Sand's truck, Kestrel. Without her we'd never know what we were looking at in there. Come home.", 'brief');
    G.later(0.9, () => G.showBanner('MISSION FAILED', "Dr. Sand's truck is destroyed", 3.6, PC.redHi));
    Sfx.music(null);
  }
}

// debug jumps: the convoy where it would be
function archiveJumped(G, d) {
  const C = G.baConvoy;
  if (C) { for (const e of C.list) e.dead = true; G.escorts = G.escorts.filter(e => !e.conv); G.baConvoy = null; }
  if (d > BA.CONVOY + 600) {
    baSpawnConvoy(G);
    G.baConvoy.anchor = Math.min(BA.GATE, G.rcam + 240);
  }
}

function archiveStartBoss(G) {
  G.targetScroll = 0;
  G.showBanner('WARNING', 'The vault doors are opening', 3.5, PC.redHi);
  G.later(1.4, () => G.say('sand', "Those are Furies! Aurora interceptors, no pilots. They'll go for the convoy. Kill them!", 'brief'));
  G.later(2.6, () => spawnFuries(G));
  G.engageWhen(() => G.furies && G.furies.list.every(e => e.dead || e.fs !== 'launch' && e.fs !== 'climb'));
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'kite', xs: [200, 400] }, { type: 'cross', left: true, n: 5 },
    { type: 'transport', x: 160, drop: 'ammoMain', escorts: true }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'kite', xs: [150, 450] }, { type: 'uturn', left: false, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true },
  ], 10, () => G.furies && G.furies.list.some(e => !e.dead), 14);
}

function archiveBar(G) {
  const F = G.furies;
  if (!F) return null;
  const live = F.list.filter(e => !e.dead);
  if (!live.length) return null;
  const hp = live.reduce((s, e) => s + Math.max(0, e.hp), 0);
  return ['THE FURIES', hp / (BA.FURY_HP * 3), live.length + ' LEFT'];
}

function archiveDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawFuryLines(ctx, G);
}

// the vault doors: shut, then sliding apart as the Furies come out
function archiveDrawUnder(ctx, G) {
  const y = groundY(BA.VAULT);
  if (y < -120 || y > H + 120) return;
  const open = G.furies ? clamp((G.t - G.furies.t0) / 1.5, 0, 1) : 0;
  if (G.furies && G.furies.t0 === undefined) G.furies.t0 = G.t;
  ctx.fillStyle = '#0e0f0d'; ctx.fillRect(222, y - 58, 156, 34);
  if (open > 0) { ctx.fillStyle = 'rgba(194,87,122,0.35)'; ctx.fillRect(300 - 70 * open, y - 54, 140 * open, 26); }
  ctx.fillStyle = '#5d5c55';
  ctx.fillRect(222 - 70 * open, y - 58, 78, 34); ctx.fillRect(300 + 70 * open, y - 58, 78, 34);
  ctx.fillStyle = '#383a35';
  for (let k = 0; k < 4; k++) { ctx.fillRect(226 - 70 * open, y - 54 + k * 8, 70, 2); ctx.fillRect(304 + 70 * open, y - 54 + k * 8, 70, 2); }
  ctx.fillStyle = EN_RED; ctx.fillRect(296 - 70 * open, y - 58, 4, 34); ctx.fillRect(300 + 70 * open, y - 58, 4, 34);
}

// Sand's truck in the status row while the convoy runs
function archiveDrawHud(ctx, G) {
  const C = G.baConvoy, s = C && C.list.find(e => e.kind === 'sand');
  if (!s || s.dead) return;
  const sy = LH - 31, sh = 12, bw = 96, bx = Math.round((LW - bw) / 2);
  hudBox(ctx, bx, sy, bw, sh);
  const f = clamp(s.hp / s.max, 0, 1), col = f > 0.55 ? PC.greenHi : f > 0.3 ? PC.yellow : PC.redHi;
  const hot = (G.strikes.some(q => q.target === s) || (G.furies && G.furies.list.some(e => !e.dead && e.diveAt === s && e.fs[0] === 'd'))) && Math.floor(G.t * 6) % 2 === 0;
  ctx.fillStyle = hot ? PC.redHi : CAST.sand.color; ctx.fillRect(bx + 1, sy + 1, 2, sh - 2);
  Font.draw(ctx, 'DR. SAND', bx + 6, sy + 3, hot ? PC.redHi : PC.bone);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.ceil(f * 10) ? col : '#383a35'; ctx.fillRect(bx + 52 + i * 4, sy + 4, 3, 4); }
}
