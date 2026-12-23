'use strict';
// ---------------------------------------------------------------------------
// Operation Vossberg Falls (Act III, mission 20, the act's close): the city
// of Vossberg, its flak towers and its last garrison. The 3rd Airborne has
// dropped on the Hohenbrücke north of the city to close the ring.
//
// The city: flak towers in the parks, guns in the ruins, armor in the
// streets. Gyrfalcon is back, in a new jet: Tinker tracks his passes on the
// scope, until his own command recalls him north mid-fight. He argues, makes
// one more pass, and goes when Nordheim tells him the Bureau wants him.
// Varga remarks on it in a quiet stretch; more city. Then a faint voice on
// the Republic channel: Dr. Mirela Sand, a Directorate weapons engineer,
// wants to come over with the Aurora files, and asks for protection. Her
// staff car runs north up the Kaiserallee for the paratroopers' roadblock at
// the bridge; everything left in the city tries to stop it. Lose her and the
// mission is lost. Once she's safe, Varga sends you on to the citadel.
// Boss: the Citadel, the flak complex on the hill. Its radar directs box
// barrages (rings of marked shells with a gap to find); its keep is armored
// until both radars are down; four corner towers throw flak.
// ---------------------------------------------------------------------------

const VF = {
  PARK0: 1900, PARK1: 2700,
  GYR0: 3300, GYR1: 5700,
  NEU: 7700,                       // the Neustadt: more city between Gyrfalcon and Sand's call
  CALL: 9700,                      // Sand's call
  SAND: 12250, BRIDGE: 17200,
  BOSS: 18750, GEN_END: 22550,
  CITADEL: 19400,                  // the keep (screen y ≈ 230 once the scroll stops)
  CAR_HP: 350,
};
// Sand's lines that must be over before her car pulls out (it shows as she describes it)
const VF_ASK = "Republic command? They know I'm gone. I can't get out of the city on my own. Please, I need protection.";
const VF_WHERE = "Where are you, Doctor?";
const VF_STOPS = [[-1e9, [84, 82, 70]], [VF.GYR0, [80, 78, 68]], [VF.BRIDGE, [78, 80, 64]], [1e9, [74, 78, 60]]];

function generateVossberg(seed) {
  const m = act3Map(seed, {
    salt: 0xf0115bb6, stops: VF_STOPS, end: VF.GEN_END,
    road: { x: 300, amp: 22, to: VF.CITADEL - 140 },
    rivers: [{ d: VF.BRIDGE - 60, hw: 44 }],
    houses: [[500, VF.BRIDGE - 160]], ruin: true,
    streets: [1300, 2950, 4400, 5900, 7300, 8700, 10100, 11500, 13550, 14950, 16350],
    lots: [[VF.PARK0, VF.PARK1, 40, 250], [VF.PARK0 + 200, VF.PARK1 + 300, 360, 570], [10300, 10900, 340, 570], [14150, 14650, 30, 230], [VF.CITADEL - 260, VF.CITADEL + 300, 30, 570, 'g']],
    craters: [[400, VF.BRIDGE, 120], [VF.BRIDGE + 100, VF.CITADEL, 50]],
    trees: { step: 70, dense: 0.18, skip: [[500, VF.BRIDGE - 160, 0.8]] },
  });
  m.paintExtra = paintVossbergExtra;
  // the Kaiserallee stays clear for Sand's car; the citadel hill for the Citadel
  m.reserve = (x, d, r) => (d > VF.SAND - 200 && d < VF.BRIDGE && Math.abs(x - m.roadX(d)) < 40 + r) || (d > VF.CITADEL - 280 && d < VF.CITADEL + 320);
  return m;
}

// the citadel's walls on its hill, and the paratroopers' roadblock at the bridge
function paintVossbergExtra(g, c) {
  const { m, d0, d1 } = c;
  const b = VF.BRIDGE + 40;
  if (b + 60 > d0 && b - 60 < d1) {
    const x = m.roadX(b);
    g.fillStyle = '#7d6a4c';
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + s * (26 + k * 9), -b, 5, 4, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#5a4a33'; for (const s of [-1, 1]) g.fillRect(x + s * 22 - 2, -b - 6, 4, 12);
  }
  const C = VF.CITADEL;
  if (C + 330 > d0 && C - 280 < d1) {
    // the hill: a darker mound, then the star-shaped wall around the keep
    g.fillStyle = 'rgba(30,28,22,0.35)'; g.beginPath(); g.ellipse(300, -C - 20, 300, 260, 0, 0, TAU); g.fill();
    const pts = [];
    for (let k = 0; k < 10; k++) { const a = k * TAU / 10 - Math.PI / 2, r = k % 2 ? 150 : 225; pts.push([300 + Math.cos(a) * r * 1.15, -C + Math.sin(a) * r * 0.82]); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 6, y + 8) : g.moveTo(x + 6, y + 8))); g.closePath(); g.fill();
    g.fillStyle = '#5d5c55'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.strokeStyle = '#88867b'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#4a4942';
    g.beginPath(); pts.forEach(([x, y], i) => { const xx = 300 + (x - 300) * 0.86, yy = -C + (y + C) * 0.86; if (i) g.lineTo(xx, yy); else g.moveTo(xx, yy); }); g.closePath(); g.fill();
    g.fillStyle = EN_RED; g.fillRect(296, -C + 170, 8, 50);
  }
  return null;
}

// A gun on the Kaiserallee whose crew lays it on Sand's car as it comes
// into view: a heavy tank parked across the road.
const VF_BLOCK = Object.assign({}, GROUND_TYPES.htank, { update: updateVfBlock });
function updateVfBlock(o, dt) {
  const car = Game.vfCar;
  if (!o.laid && car && friendAlive(car) && car.mode === 'drive' && o.sy > 60 && o.sy < 340 && Game.state === 'play') {
    o.laid = addStrike('shell', o, car, { dmg: STRIKE_HALF, shots: 2, gap: 2.2, dur: 3.6 });
  }
  if (o.laid && !o.laid.done) {
    o.tx = o.sx; o.ty = o.sy;
    o.trot = turnToward(o.trot, headingOf(car.x - o.sx, car.y - o.sy), 1.6 * dt);
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
function placeVossberg(m, seed) {
  const R = makeRng(seed ^ 0xf0115eed);
  const { list, add, reserve, place, finish } = groundPlacer(m);
  const guns = L => L.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-14, 14), opts || {}));
  const column = (d0, kinds, speed = 16) => kinds.forEach((k, i) => add(k, 0, d0 + i * 54, { road: true, dir: -1, speed, lane: i % 2 ? 6 : -6, tag: 'garrison' }));
  const block = (d, lane) => add('htank', m.roadX(d) + lane, d, { def: VF_BLOCK, rot: Math.PI, trot: Math.PI, tag: 'garrison' });

  // (nothing that shoots on screen while a briefing plays: no guns below
  // 2100; none from 7300 to 8700 while Varga talks; none from 9700 to 14600
  // while Sand makes her call)
  // --- the outer city
  guns([['aa', 120, 2120, { tag: 'garrison' }], ['flak', 470, 2100], ['sam', 90, 2350], ['htank', 200, 2500, { rot: Math.PI, tag: 'garrison' }]]);
  add('flakturm', 140, VF.PARK0 + 420, { tag: 'towers' }); reserve(140, VF.PARK0 + 420, 50);
  add('flakturm', 470, VF.PARK0 + 760, { tag: 'towers' }); reserve(470, VF.PARK0 + 760, 50);
  guns([['aa', 420, 3000], ['ripsaw', 120, 3150], ['flak', 480, 3300], ['aa', 160, 3450]]);
  column(3100, ['tank', 'htank', 'truck', 'htank']);
  // --- the old town (Gyrfalcon's hunting ground: lighter on the ground)
  guns([['flak', 90, 3900], ['aa', 500, 4050], ['sam', 130, 4400], ['htank', 470, 4600, { rot: Math.PI, tag: 'garrison' }], ['aa', 80, 4900],
    ['flak', 500, 5150], ['hailstorm', 120, 5400], ['aa', 470, 5650], ['flak', 100, 5850]]);
  column(4800, ['htank', 'tank', 'truck', 'htank']);
  // --- while Gyrfalcon argues with Nordheim (quiet: he's still about)
  guns([['aa', 470, 6250], ['flak', 120, 6800]]);
  // --- the Neustadt (a breather after Gyrfalcon: lighter)
  guns([['flak', 100, 8880], ['aa', 480, 9100], ['ripsaw', 120, 9380], ['htank', 500, 9600, { rot: Math.PI, tag: 'garrison' }]]);
  column(9000, ['tank', 'htank', 'truck']);
  // --- the Kaiserallee: Sand's run north
  add('flakturm', 110, 15250, { tag: 'towers' }); reserve(110, 15250, 50);
  guns([['aa', 480, 14630], ['flak', 90, 14750], ['sam', 500, 14900], ['aa', 470, 15100], ['ripsaw', 490, 15500],
    ['aa', 110, 15800], ['flak', 480, 16000], ['sam', 100, 16250], ['aa', 490, 16550]]);
  block(14700, 0); block(15950, 8); block(16850, 0);
  // --- the paratroopers holding the bridge (cosmetic fire up the screen)
  const x0 = m.roadX(VF.BRIDGE + 60);
  for (const [dx, dd, kind] of [[-70, 60, 'para'], [70, 70, 'para'], [-150, 110, 'para'], [150, 100, 'para'], [-40, 150, 'rtank'], [40, 160, 'rtank']]) {
    list.push(makeFriend(kind, x0 + dx, VF.BRIDGE + dd, { tag: 'paras' }));
  }
  // (and quiet past the bridge while Dunmore, Sand and Varga talk)

  // --- the Citadel
  const keep = add('vfkeep', 300, VF.CITADEL, { tag: 'boss', deck: true, vstate: 'idle', ph2: false, curT: 3, fanT: 2, rktT: 5, pat: 0 });
  keep.radars = [[175, VF.CITADEL + 30], [425, VF.CITADEL + 30]].map(([x, d]) => add('vfradar', x, d, { tag: 'radars', keep }));
  keep.towers = [[95, VF.CITADEL - 70], [505, VF.CITADEL - 70], [140, VF.CITADEL + 120], [460, VF.CITADEL + 120]].map(([x, d]) =>
    add('vftower', x, d, { tag: 'ctowers', keep, trot: Math.PI, fireT: rand(1.5, 3) }));
  const out = finish();
  out.splice(out.indexOf(keep), 1); out.push(keep);
  return out;
}

// ---------------------------------------------------------------------------
function vossbergScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, this is Vossberg. The 3rd Airborne dropped on the Hohenbrücke at dawn: the ring is closed. Break the flak over the city and the citadel, and Vossberg falls.");
  brief(300, 'tinker', "Scope's busy today, Lead. Flak towers in the parks, guns in every ruin, and the citadel on its hill at the far end. I'll call what I see.");
  wave(1250, { type: 'cross', left: true, n: 6 });
  wave(1550, { type: 'sabre', xs: [180, 420] });
  wave(1850, { type: 'hover', xs: [170, 430], drop: 'repair' });
  chat(2000, 'enemy', 'Vossberg command to all flak: enemy aircraft over the Stadtpark. Fire at will.');
  wave(2200, { type: 'lancer', xs: [160, 300, 440] });
  wave(2550, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });
  wave(2850, { type: 'uturn', left: false, n: 6 });

  // Gyrfalcon, in a new jet
  // (every pass doubles back on itself; the third crosses three times)
  fn(3100, G => G.say('tinker', "Lead! Fast mover on the scope, coming in high. That's Gyrfalcon. They gave him a new jet. I'll mark his passes.", 'talk'));
  fn(3350, () => aceFlyby('L', { back: 1 }));
  wave(3800, { type: 'sabre', xs: [150, 450] });
  fn(3900, () => aceFlyby('BR', { back: 1 }));
  fn(4400, () => aceFlyby('R', { back: 2 }));
  wave(4450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  fn(5000, () => aceFlyby('BL', { back: 1 }));
  wave(5050, { type: 'cross', left: false, n: 5 });
  // the recall: he argues, and goes when he hears who wants him
  chat(5400, 'enemy', 'Gyrfalcon, this is Nordheim. You are recalled north. Break off and return at once. Acknowledge.');
  chat(5850, 'ace', "Negative, Nordheim! I nearly have him. Two more minutes and Kestrel is finished.");
  chat(6300, 'enemy', 'Gyrfalcon, this order comes from the Bureau, not from me. You are needed north tonight, and I will not say why on an open channel. Return. Now.');
  fn(6900, G => {
    G.ace.recalled = true; G.aceWarn = null;
    G.say('ace', "...Understood, Nordheim. Kestrel! It seems we finish this another day.", 'talk');
    G.later(2.2, () => vfAceSalute(G));
    G.later(5.4, () => { if (G.state === 'play') Sfx.music('vossbergfalls', { bar: true }); });   // he's gone: the city's music again
  });
  brief(7300, 'varga', "Recalled in the middle of a fight? Whatever Nordheim wants him for, it couldn't wait. I'll pass that up the line. Eyes on the city, Kestrel.");

  // the Neustadt
  wave(8050, { type: 'cross', left: true, n: 6 });
  wave(8300, { type: 'sabre', xs: [180, 420] });
  wave(8550, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8800, { type: 'lancer', xs: [170, 430] });
  chat(8950, 'sand', "...hello? Is anyone on this channel? Can anybody hear me?");
  wave(9050, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  chat(9280, 'tinker', "Lead, there's someone on our channel. Not one of ours. Major, are you getting this?");

  // Dr. Sand's call, in two quiet stretches with a scrap between
  brief(VF.CALL, 'varga', "Unknown station, this is Republic command. We hear you. Identify yourself.");
  brief(VF.CALL + 10, 'sand', "My name is Mirela Sand. Doctor Sand, Directorate Weapons Bureau. I want to come over to you, and I'm bringing the Aurora files.");
  brief(VF.CALL + 20, 'tinker', "Aurora... Major, that's the name from the Undercroft intercepts.");
  brief(VF.CALL + 30, 'varga', "Stay on this channel, Doctor. Kestrel, keep their heads down while we work this out.");
  wave(11450, { type: 'cross', left: false, n: 5 });
  wave(11600, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(11750, { type: 'uturn', left: true, n: 6 });
  brief(12150, 'sand', VF_ASK);
  brief(12160, 'varga', VF_WHERE);
  brief(12170, 'sand', "A grey staff car, white cloth on the aerial. I'll come north up the Kaiserallee, to your paratroopers at the bridge. Please don't shoot me.");
  brief(12180, 'varga', "Kestrel, cover that car. I want her alive.");
  fn(12200, G => vfCarCue(G));
  // (one attack on the car every five seconds or so, never two at once)
  wave(13550, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(13800, { type: 'sabre', xs: [180, 420] });
  chat(14150, 'enemy', 'All units, a staff car on the Kaiserallee is carrying a traitor. Destroy it. Destroy it!');
  wave(14400, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(14600, { type: 'hover', xs: [170, 430], drop: 'repair' });
  fn(14800, G => vfBomberStrike(G));
  wave(15050, { type: 'cross', left: true, n: 6 });
  wave(15550, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  chat(15700, 'sand', "They're shooting at me from everywhere! Is that you up there? Please, keep doing whatever you're doing!");
  wave(15750, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  fn(16000, G => vfBomberStrike(G));
  wave(16100, { type: 'sabre', xs: [150, 300, 450], missile: true });
  wave(16350, { type: 'transport', x: 440, drop: 'ammoMain', escorts: true });

  // the citadel
  wave(VF.BRIDGE + 900, { type: 'hover', xs: [180, 420], drop: 'repair' });
  S.push({ d: VF.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const VOSSBERG_OBJECTIVES = [
  { id: 'towers', label: 'Bring down the flak towers', bonus: 450, frac: 0.67 },
  { id: 'garrison', label: 'Break the garrison', bonus: 400, frac: 0.6 },
  { id: 'sand', label: 'Get Dr. Sand to the bridge', bonus: 600, total: 1, hidden: true },
];
const VOSSBERG_ZONES = [
  [0, 'Vossberg'], [VF.PARK0 - 200, 'The Stadtpark'], [VF.GYR0 - 100, 'The old town'], [VF.NEU, 'The Neustadt'], [VF.SAND + 300, 'The Kaiserallee'],
  [VF.BRIDGE - 200, 'The Hohenbrücke'], [VF.BOSS - 100, 'The Citadel'],
];

// ---------------------------------------------------------------------------
// Gyrfalcon's last pass: no shots, a waggle of the wings, gone north
// ---------------------------------------------------------------------------
// Gyrfalcon at his most dangerous: the new jet crosses the screen faster,
// every pass doubles back with less warning than at the Eyrie, and each
// carries more than any pass before it, including a stick of bombs laid
// across your path.
const VF_ACE = { passDur: 1.75, quickWarn: 0.9, burstN: 6 };
function vfShots(k, six) {
  if (six) return [[0.2, 'flak'], [0.32, 'burst'], [0.44, 'stick'], [0.56, 'flak'], [0.66, 'missiles'], [0.8, 'fan']];
  if (k <= 3) return [[0.14, 'missiles'], [0.26, 'flak'], [0.36, 'stick'], [0.46, 'burst'], [0.56, 'fan'], [0.68, 'missiles']];
  return [[0.12, 'missiles'], [0.22, 'flak'], [0.32, 'burst'], [0.42, 'stick'], [0.5, 'fan'], [0.6, 'flak'], [0.7, 'missiles'], [0.8, 'burst']];
}
function vfAceInit(G) {
  aceInit(G);
  const A = G.ace;
  A.tracked = true; A.passFloor = 0.6;
  A.passDur = VF_ACE.passDur; A.quickWarn = VF_ACE.quickWarn; A.burstN = VF_ACE.burstN;
  A.flak2 = true; A.passShots = vfShots;
  A.lines = { 2: "Kestrel. You thought the Eyrie was the end of me? They build jets faster than you can shoot them down.", 6: "Still you fly like a farmer. A very lucky farmer." };
}

function vfAceSalute(G) {
  if (G.state !== 'play') return;
  const P0 = [-80, 360], P1 = [300, 300], P2 = [W + 80, -60];
  spawnAir('ace', bezPath(P0, P1, P2, 3.0), {
    ai: vfSaluteAI, draw: aceDraw, dur: 3.0, shots: [], si: 0, first: false, trailT: 0, flareCD: 0, burst: 0, burstT: 0,
    rot: headingOf(P1[0] - P0[0], P1[1] - P0[1]), bank: 0, vx: 0, vy: 0, invuln: true,
  });
  Sfx.flyby();
}
function vfSaluteAI(e, dt) {
  aceFlybyAI(e, dt);
  // the waggle
  e.bank = Math.sin(e.t * 9) * 0.7 * Math.sin(clamp(e.t / e.dur, 0, 1) * Math.PI);
}

// ---------------------------------------------------------------------------
// Dr. Sand's car
// ---------------------------------------------------------------------------
// it pulls out as she describes it: once her plea and Varga's question are over
function vfCarCue(G) {
  if (G.state !== 'play' || G.vfCar) return;
  const R = G.radio, waiting = [R.cur, ...R.queue].some(m => m && (m.text === VF_ASK || m.text === VF_WHERE));
  if (waiting) G.later(0.25, () => vfCarCue(G)); else vfSpawnCar(G);
}

function vfSpawnCar(G) {
  const d = G.rcam + H - 230, x = G.map.roadX(d);
  G.vfCar = {
    escort: true, car: true, x: -40, y: 230, sx: -40, sy: 230, hp: VF.CAR_HP, max: VF.CAR_HP,
    spr: 'vfCar', lift: 0, t: 0, flash: 0, dead: false, leaving: false, tag: 'sand', smokeT: 0, rot: Math.PI / 2, i: 0,
    mode: 'enter', d, update: updateVfCar, draw: drawVfCar, flag: 0,
  };
  G.escorts.push(G.vfCar);
  const ob = G.objectives.find(q => q.id === 'sand');
  if (ob && ob.hidden) { ob.hidden = false; UI.updateObjectives(G); G.showNotice('NEW OBJECTIVE', ob.label, PC.yellow); }
  // (it pulls out while she's still talking: this follows Varga's order)
  const spot = () => {
    if (G.state !== 'play' || !friendAlive(G.vfCar)) return;
    if (G.briefActive()) { G.later(0.25, spot); return; }
    G.say('tinker', "There she is, Lead, out of the side street on your left! The grey car with the white flag.", 'tip');
  };
  G.later(1.0, spot);
}

function updateVfCar(e, dt) {
  const G = Game, m = G.map;
  e.flag += dt;
  if (e.mode === 'enter') {
    // out of a side street, onto the avenue
    const tx = m.roadX(e.d) + 7;
    e.x = Math.min(tx, e.x + 150 * dt);
    e.d += G.scroll * dt * 0.6;
    e.y = groundY(e.d);
    e.rot = headingOf(tx - e.x + 0.01, -Math.max(4, (tx - e.x) * 0.05));
    if (e.x >= tx - 1) e.mode = 'drive';
  } else if (e.mode === 'drive') {
    // north up the avenue, as fast as it can while keeping near the middle of your screen
    const want = clamp(G.scroll + (e.y - 470) * 0.6, 30, 140);
    e.v = e.v === undefined ? want : approach(e.v, want, 2, dt);
    e.d += e.v * dt;
    if (e.d >= VF.BRIDGE + 30) { e.d = VF.BRIDGE + 30; e.mode = 'safe'; vfCarSafe(G, e); }
    e.x = m.roadX(e.d) + 7; e.y = groundY(e.d);
    e.rot = headingOf(m.roadDX(e.d), -1);
    if (chance(dt * 6)) FX.add({ kind: 'smoke', x: e.x - dirX(e.rot) * 12, y: e.y - dirY(e.rot) * 12, size: 3, grow: 9, life: 0.7, alpha: 0.3, ground: true, layer: 'ground' });
  } else {
    // at the roadblock, with the paratroopers
    e.y = groundY(e.d);
    if (e.y > H + 60) { e.dead = true; e.gone = true; }
  }
  e.sx = e.x; e.sy = e.y;
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.06 : 0.14; smokePuff(e.x + rand(-4, 4), e.y + rand(-4, 4), rand(4, 7), { alpha: 0.5 }); }
  }
}

function vfCarSafe(G, e) {
  e.leaving = true;   // (no longer a target)
  for (const s of G.strikes) if (s.target === e) s.done = true;
  G.objectiveHit('sand');
  G.say('sefa', "Kestrel, Dunmore at the bridge. We've got her! One very nervous scientist and a briefcase she won't let go of.", 'brief');
  G.say('sand', "Thank you, whoever you are up there. Thank you. I didn't think I would get out of that city.", 'brief');
  G.say('varga', "A Bureau engineer, walking in with the Aurora files. That's a gift I didn't expect today. Dunmore, get her to the rear. Kestrel, back to work: the citadel's still up, and Vossberg doesn't fall until it does.", 'brief');
}

// a Raven runs in on the car
function vfBomberStrike(G) {
  const c = G.vfCar;
  if (c && friendAlive(c) && c.mode === 'drive') strikeBomber('raven', c, { dmg: STRIKE_KILL, speed: 130, air: { hp: 70 } });
}

// ---------------------------------------------------------------------------
// The Citadel
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  vfkeep: { spr: null, hp: 1150, rect: [62, 54], score: 25000, credits: 3500, size: 100, update: updateVfKeep, draw: drawVfKeep, onKill: vfKeepDown },
  vfradar: { spr: 'vfRadarBase', hp: 200, r: 20, score: 2000, credits: 260, size: 36, sh: 3, dish: true, update: updateVfRadar, onKill: vfRadarDown },
  vftower: { spr: 'vfTower', turret: 'vfTowerGun', hp: 230, rect: [26, 26], score: 2500, credits: 300, size: 50, sh: 4, turn: 2.2, update: updateVfTower, fire: fireVfTower, onKill: vfTowerDown },
});
for (const k of ['vfkeep', 'vfradar', 'vftower']) BOSS_PARTS.add(k);

function updateVfRadar(o, dt) { o.tx = o.sx; o.ty = o.sy; return true; }
function vfRadarDown(o) {
  const G = Game, k = o.keep;
  if (!k || k.dead) return;
  const left = k.radars.filter(q => !q.dead && q !== o).length;
  if (left === 1) G.say('tinker', "One radar down! Their barrages are getting sloppy. Get the other one!", 'tip');
  else if (left === 0) {
    k.deck = false; Sfx.alarm();
    G.say('enemy', 'Citadel fire control is blind! Both radars are gone!', 'talk');
    G.later(1.4, () => G.say('varga', "The keep's open, Kestrel! Bring it down!", 'tip'));
  }
}

// a fallen tower's sector passes to the keep (vfSectorSalvo)
function vfTowerDown(o) {
  const k = o.keep;
  if (!k || k.dead || k.vstate !== 'fight' || k.towerCalled) return;
  k.towerCalled = true;
  Game.say('enemy', 'Tower down! Keep batteries, take over its sector!', 'chatter');
}

// corner towers: twin heavy flak, a shell where you are and one where you're going
function updateVfTower(o, dt) {
  o.tx = o.sx; o.ty = o.sy;
  return !!Game.flags.vfFight;
}
function fireVfTower(o, dt, aim) {
  const p = Game.player;
  o.fireT -= dt;
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.3) return;
  o.fireT = rand(2.9, 3.6) / Game.diff; o.muzzle = 0.15;
  flakShell(o.sx, o.sy, p.x, p.y, 280, 10);
  Game.later(0.3, () => { if (!o.dead && p.alive) flakShell(o.sx, o.sy, clamp(p.x + p.vx * 0.7, 40, W - 40), clamp(p.y + p.vy * 0.7, 120, H - 60), 280, 10); });
  Sfx.flak();
}

// A fallen tower's sector, fired from the keep: three marked shells, one where
// you are, one where you're heading and one beside you
function vfSectorSalvo(o) {
  const G = Game, p = G.player;
  const lx = clamp(p.x + p.vx * 0.6, 40, W - 40), ly = clamp(p.y + p.vy * 0.6, 300, H - 50);
  const side = chance(0.5) ? -1 : 1;
  [[p.x, p.y], [lx, ly], [p.x + side * 80, p.y + rand(-50, 50)]].forEach(([x, y], i) =>
    G.later(i * 0.12, () => addMark(clamp(x, 24, W - 24), clamp(y, 300, H - 30), { r: 34, dur: 1.5, dmg: 14, src: [o.x, o.d] })));
  Sfx.flak();
}

// Box barrages: marked shells that land in a wall, a ring or a column, always
// with a gap to slip through. Aimed at you while either radar is up.
function vfBarrage(o) {
  const G = Game, p = G.player;
  const blind = o.radars.every(q => q.dead);
  const px = blind ? clamp(p.x + rand(-140, 140), 60, W - 60) : clamp(p.x + p.vx * 0.4, 40, W - 40);
  const py = blind ? clamp(p.y + rand(-120, 120), 320, H - 70) : clamp(p.y + p.vy * 0.4, 320, H - 70);
  const pat = ['wall', 'ring', 'column', 'wall', 'ring'][o.pat++ % 5];
  const dur = o.ph2 ? 1.7 : 1.95, spots = [];
  if (pat === 'wall') {
    const n = 8, slot = clamp(Math.round((px - 37) / 75), 0, n - 1);
    const gap = clamp(slot + Math.round(rand(-2, 2)), 0, n - 2);
    for (let k = 0; k < n; k++) if (k !== gap && k !== gap + 1) spots.push([37 + k * 75, py]);
  } else if (pat === 'ring') {
    const n = 9, gap = Math.floor(rand(0, n));
    for (let k = 0; k < n; k++) if (k !== gap && k !== (gap + 1) % n) { const a = k * TAU / n; spots.push([px + Math.cos(a) * 92, py + Math.sin(a) * 92]); }
    spots.push([px, py]);
  } else {
    const n = 7, gap = 1 + Math.floor(rand(0, n - 2));
    for (let k = 0; k < n; k++) if (k !== gap) spots.push([px, 300 + k * 72]);
    for (const dx of [-70, 70]) spots.push([clamp(px + dx, 30, W - 30), clamp(py + rand(-40, 40), 300, H - 40)]);
  }
  spots.forEach(([x, y], i) => G.later(i * 0.05, () => addMark(clamp(x, 20, W - 20), clamp(y, 60, H - 20), { r: 36, dur, dmg: 16, src: [o.x, o.d] })));
  Sfx.flak();
}

// The keep's tempo: a fifth slower than it was while all four towers stand,
// and 10% quicker for each tower that falls (1.12x the old rate with none
// left). Each fallen tower's sector also passes to the keep, which shells it
// with small marked salvos (vfSectorSalvo), so the fight doesn't slacken once
// the towers are gone.
function vfTempo(o) {
  const down = o.towers ? o.towers.filter(q => q.dead).length : 0;
  return 0.8 * (1 + 0.1 * down);
}

function updateVfKeep(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.vstate === 'wreck') {
    if (chance(dt * 12)) explosion(o.sx + rand(-70, 70), o.sy + rand(-60, 60), rand(18, 34), { ground: true });
    return false;
  }
  if (o.vstate !== 'fight' || !p.alive || G.state !== 'play') return false;
  if (!o.ph2 && o.hp < o.def.hp * 0.5) {
    o.ph2 = true; G.shake(12);
    G.say('enemy', 'The keep is burning! Rocket batteries, fire everything!', 'talk');
  }
  const blind = o.radars.every(q => q.dead), tempo = vfTempo(o);
  o.curT -= dt;
  if (o.curT <= 0) { o.curT = (blind ? 6.8 : o.ph2 ? 4.4 : 5.2) / G.diff / tempo; vfBarrage(o); }
  const down = o.towers.filter(q => q.dead).length;
  if (down) {
    o.flakT = (o.flakT == null ? 1.2 : o.flakT) - dt;
    if (o.flakT <= 0) { o.flakT = rand(3.6, 4.4) / down / G.diff; vfSectorSalvo(o); }
  }
  if (!o.deck) {
    o.fanT -= dt;
    if (o.fanT <= 0) { o.fanT = (o.ph2 ? 2.1 : 2.7) / G.diff / tempo; eFan(o.sx, o.sy + 50, aimFrom(o.sx, o.sy + 50), o.ph2 ? 7 : 6, 0.72, 195, SPR.bRed, 7); Sfx.eshot(); }
  }
  if (o.ph2) {
    o.rktT -= dt;
    if (o.rktT <= 0) {
      o.rktT = 5.3 / G.diff / tempo / ngpMslR('keep');
      const n = ngpMslN(7, 'keep');   // (7 across 96px and 1.56 rad; more in NG+, the same fan)
      for (let k = 0; k < n; k++) G.later(k * 0.14 * 7 / n, () => { if (!o.dead && o.vstate === 'fight') launchMissile(o.sx + (k / (n - 1) - 0.5) * 96, o.sy + 40, Math.PI + (k / (n - 1) - 0.5) * 1.56, {}); });
      Sfx.missile();
    }
    if (chance(dt * 5)) smokePuff(o.sx + rand(-50, 50), o.sy + rand(-40, 40), rand(10, 14), { alpha: 0.45 });
  }
  return false;
}

function vfKeepDown(o) {
  const G = Game;
  o.vstate = 'wreck'; o.deck = true;
  for (const q of [...o.radars, ...o.towers]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0; G.marks = [];
  G.say('enemy', 'Citadel to Vossberg command... the keep is lost. Vossberg is... ', 'talk');
  for (let k = 0; k < 18; k++) G.later(k * 0.14, () => explosion(o.sx + rand(-80, 80), o.sy + rand(-70, 70), rand(24, 44), { ground: true }));
  G.later(2.6, () => {
    explosion(o.sx, o.sy, 150, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 220, grow: 300, life: 0.6, alpha: 0.9, ground: true, layer: 'high' });
    G.whiteout = 0.65; G.shake(26);
  });
  G.later(3.2, () => {
    o.dead = true;
    Terrain.decal(o.x, o.d, 120, decalRubble(70, 60));
    for (const dx of [-40, 0, 40]) G.smokers.push({ x: o.x + dx, d: o.d + rand(-20, 20), t: 50, rate: 0.05, size: 18, cd: 0 });
    G.onBossKilled();
  });
  return false;
}

function drawVfKeep(ctx, o) {
  const wreck = o.vstate === 'wreck';
  drawSpr(ctx, SPR.vfKeep, o.sx + 10, o.sy + 12, 0, 1, 0.34, 1, 'shadow');
  drawSpr(ctx, wreck ? SPR.vfKeepWreck : SPR.vfKeep, o.sx, o.sy);
  if (o.flash > 0) drawSpr(ctx, SPR.vfKeep, o.sx, o.sy, 0, 1, 0.2, 1, 'white');
  // armored: the roof shutters closed; open: the flak pits on the roof show
  if (!wreck && !o.deck) {
    ctx.fillStyle = '#1b1d1a';
    for (const [x, y] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) ctx.fillRect(o.sx + x - 9, o.sy + y - 9, 18, 18);
    if (Math.floor(Game.t * 4) % 2) { ctx.fillStyle = PC.redHi; ctx.fillRect(o.sx - 3, o.sy - 3, 6, 6); }
  }
}

// --- art ----------------------------------------------------------------------
function drawVfCarSpr(g) {
  // a grey Directorate staff car, nose up, white cloth on the aerial
  g.beginPath(); g.roundRect(-8, -16, 16, 32, 5); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#4a4942', '#88867b', '#4a4942']), '#0e0f0d', 1);
  g.fillStyle = '#2b2c26'; g.fillRect(-6, -7, 12, 6); g.fillRect(-6, 6, 12, 4);
  g.fillStyle = '#5d8aa0'; g.fillRect(-5, -6, 10, 4);
  g.fillStyle = '#1b1d1a'; for (const s of [-1, 1]) { g.fillRect(s * 8 - 1.5, -12, 3, 6); g.fillRect(s * 8 - 1.5, 7, 3, 6); }
  g.fillStyle = '#e3c24e'; g.fillRect(-6, -16, 3, 2); g.fillRect(3, -16, 3, 2);
}
function drawVfCar(ctx, e) {
  drawSpr(ctx, SPR.vfCar, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, SPR.vfCar, e.x, e.y, e.rot, 1, 0.7, 1, 'white');
  // the white flag streaming off the aerial
  const ax = e.x + dirX(e.rot) * 8 + Math.cos(e.rot) * 6, ay = e.y + dirY(e.rot) * 8 + Math.sin(e.rot) * 6;
  const bx = -dirX(e.rot), by = -dirY(e.rot), w = Math.sin(e.flag * 14) * 2;
  ctx.fillStyle = '#ebe9e0';
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + bx * 12 + by * w, ay + by * 12 - bx * w); ctx.lineTo(ax + bx * 10 + by * (w + 5), ay + by * 10 - bx * (w + 5)); ctx.lineTo(ax + by * 5, ay - bx * 5); ctx.closePath(); ctx.fill();
}
function drawVfKeepSpr(g, wreck = false) {
  // a square flak keep: thick walls, four roof gun pits, a fire-control top
  g.beginPath(); g.rect(-62, -54, 124, 108);
  fillStroke(g, wreck ? '#2b2c26' : linGrad(g, -62, -54, 62, 54, ['#88867b', '#5d5c55', '#383a35']), '#0e0f0d', 2);
  g.fillStyle = 'rgba(14,15,13,0.35)'; for (let y = -46; y < 54; y += 12) g.fillRect(-60, y, 120, 1.5);
  for (const [x, y] of [[-30, -24], [30, -24], [-30, 24], [30, 24]]) {
    g.beginPath(); g.rect(x - 13, y - 13, 26, 26); fillStroke(g, wreck ? '#1b1d1a' : '#4a4942', '#0e0f0d', 1.2);
    if (!wreck) { g.fillStyle = '#717068'; g.fillRect(x - 10, y - 10, 20, 20); g.fillStyle = '#5d5c55'; for (let k = -8; k < 10; k += 4) g.fillRect(x - 10, y + k, 20, 1); }
  }
  g.beginPath(); g.rect(-14, -14, 28, 28); fillStroke(g, wreck ? '#5a2116' : '#3d3e37', '#0e0f0d', 1.2);
  g.fillStyle = EN_RED; g.fillRect(-62, 50, 124, 4);
  if (wreck) { g.fillStyle = 'rgba(90,33,22,0.7)'; for (let i = 0; i < 14; i++) g.fillRect(-56 + (i * 31) % 110, -48 + (i * 43) % 96, 12, 9); }
}
function drawVfTowerSpr(g) {
  g.beginPath(); g.rect(-26, -26, 52, 52); fillStroke(g, linGrad(g, -26, -26, 26, 26, ['#717068', '#4a4942']), '#0e0f0d', 1.6);
  g.fillStyle = '#383a35'; for (const [x, y] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) g.fillRect(x - 4, y - 4, 8, 8);
  g.fillStyle = EN_RED; g.fillRect(-26, 22, 52, 3);
}
function drawVfTowerGun(g) {
  g.beginPath(); g.arc(0, 0, 13, 0, TAU); fillStroke(g, '#4f4e48', '#0e0f0d', 1.2);
  g.fillStyle = '#121310'; g.fillRect(-6, -32, 4, 22); g.fillRect(2, -32, 4, 22);
  g.fillStyle = '#717068'; g.fillRect(-8, -12, 16, 6);
}
function drawVfRadarBase(g) {
  g.beginPath(); g.arc(0, 0, 18, 0, TAU); fillStroke(g, '#5d5c55', '#0e0f0d', 1.2);
  g.fillStyle = '#383a35'; g.fillRect(-3, -3, 6, 6);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1; for (const a of [0.6, 2.2, 3.9, 5.4]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); g.stroke(); }
}
function buildVossbergSprites() {
  SPR.vfCar = new PSprite(24, 40, drawVfCarSpr);
  SPR.vfKeep = new PSprite(136, 120, g => drawVfKeepSpr(g));
  SPR.vfKeepWreck = new PSprite(136, 120, g => drawVfKeepSpr(g, true));
  SPR.vfTower = new PSprite(60, 60, drawVfTowerSpr);
  SPR.vfTowerGun = new PSprite(30, 70, drawVfTowerGun);
  SPR.vfRadarBase = new PSprite(40, 40, drawVfRadarBase);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function vossbergInit(G) {
  G.vfCar = null; G.vfKeep = null;
  vfAceInit(G);
}

function vossbergUpdate(G, dt) {
  // Gyrfalcon's marked approach
  const w = G.aceWarn;
  if (w) {
    w.t += dt;
    if (w.t >= w.dur) { G.aceWarn = null; if (G.state === 'play' && !G.flags.bossAt && !G.ace.recalled) launchAce(w.P, false, w.opts); }
  }
  // Sand's car destroyed: the mission goes with it
  const c = G.vfCar;
  if (c && c.dead && !c.gone && G.state === 'play') {
    G.outcome = 'lost'; G.state = 'dead'; G.endT = 5.5;
    G.failReason = 'Dr. Sand lost';
    G.radio.queue.length = 0; G.radio.cur = null;
    G.player.invuln = 99;
    G.say('varga', "Her car's gone, Kestrel. And whatever she was carrying with it. Come home.", 'brief');
    G.later(0.9, () => G.showBanner('MISSION FAILED', "Dr. Sand's car is destroyed", 3.6, PC.redHi));
    Sfx.music(null);
  }
}

// debug jumps: put Sand's car on the avenue when jumping into her run
function vossbergJumped(G, d) {
  G.aceWarn = null;
  if (d > 3350 && d < 6900) aceTheme(G);
  else { G.flags.gyrTheme = d >= 6900; Sfx.music('vossbergfalls', { bar: true }); }
  if (d >= 6900 && G.ace) G.ace.recalled = true;
  if (G.vfCar) { G.vfCar.dead = G.vfCar.gone = true; G.escorts = G.escorts.filter(e => e !== G.vfCar); G.vfCar = null; }
  if (d > VF.SAND + 650 && d < VF.BRIDGE - 400) {
    vfSpawnCar(G);
    const c = G.vfCar;
    c.mode = 'drive'; c.d = G.rcam + H - 470; c.x = G.map.roadX(c.d) + 7; c.y = groundY(c.d);
  }
}

function vossbergStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'vfkeep' && !q.dead);
  if (!o) return;
  G.vfKeep = o;
  G.showBanner('WARNING', 'The Citadel', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.2, () => G.say('tinker', "That's the citadel, Lead. The keep's armored, and those two radar dishes put the barrages around you. Look for the gap in every one, and knock the dishes out.", 'brief'));
  G.later(8.5, () => {
    if (o.dead) return;
    o.vstate = 'fight'; o.curT = 1.5;
    G.flags.vfFight = true; bossEngage();
  });
  loopWaves(G, [
    { type: 'sabre', xs: [160, 300, 440], missile: true }, { type: 'vulture', xs: [170, 430] }, { type: 'cross', left: false, n: 6 },
    { type: 'transport', x: 160, drop: 'ammoMain', escorts: true }, { type: 'sabre', xs: [150, 300, 450], missile: true },
    { type: 'uturn', left: true, n: 6 }, { type: 'hover', xs: [170, 300, 430], drop: 'repair' }, { type: 'vulture', xs: [300] },
    { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true },
  ], 10, () => !o.dead && o.vstate !== 'wreck', 12);
}

function vossbergBar(G) {
  const o = G.vfKeep;
  if (!o || o.dead || o.vstate === 'wreck') return null;
  const radars = o.radars.filter(q => !q.dead).length;
  return ['THE CITADEL', o.hp / o.def.hp, o.deck ? 'RADARS ' + radars : o.ph2 ? 'BURNING' : 'KEEP OPEN'];
}

// Sand's car, in the status row while it's running
function vossbergDrawHud(ctx, G) {
  const c = G.vfCar;
  if (!c || c.gone || c.mode === 'safe') return;
  const sy = LH - 31, sh = 12, bw = 96, bx = Math.round((LW - bw) / 2);
  hudBox(ctx, bx, sy, bw, sh);
  const f = clamp(c.hp / c.max, 0, 1), col = f > 0.55 ? PC.greenHi : f > 0.3 ? PC.yellow : PC.redHi;
  const hot = G.strikes.some(s => s.target === c) && Math.floor(G.t * 6) % 2 === 0;
  ctx.fillStyle = hot ? PC.redHi : CAST.sand.color; ctx.fillRect(bx + 1, sy + 1, 2, sh - 2);
  Font.draw(ctx, 'DR. SAND', bx + 6, sy + 3, hot ? PC.redHi : PC.bone);
  for (let i = 0; i < 10; i++) { ctx.fillStyle = i < Math.ceil(f * 10) ? col : '#383a35'; ctx.fillRect(bx + 52 + i * 4, sy + 4, 3, 4); }
}
