'use strict';
// ---------------------------------------------------------------------------
// Operation Eyrie (Act III, mission 15): Gyrfalcon's home field, high in the
// Hagen mountains. His Sabre squadron scrambles straight up the runway (catch
// them rolling and they never get airborne); he gets off the ground and makes
// tracked passes all the way up the valley; then he comes back fully armed
// and fights to the end. At two-thirds health his wingmen join him, at a third
// he starts climbing out for diving passes between rounds. At zero he ejects:
// he'll be back.
// ---------------------------------------------------------------------------

const EY = {
  FIELD0: 2600, FIELD1: 5700, RW0: 2750, RW1: 5600,
  SHELT0: 6100, SHELT1: 8300,
  BOSS: 8800, GEN_END: 13000,
  HP: 975,    // half as much again as Crucible's duel takes off him
};
const EY_STOPS = [[-1e9, [172, 174, 166]], [EY.FIELD0 - 200, [162, 165, 158]], [EY.FIELD1 + 300, [166, 168, 160]], [1e9, [176, 178, 170]]];

function generateEyrie(seed) {
  const m = act3Map(seed, {
    salt: 0x0e1e1e15, stops: EY_STOPS, end: EY.GEN_END, snow: true,
    road: { x: 520, amp: 18, to: EY.FIELD1 + 200 },
    runway: { x: 300, d0: EY.RW0, d1: EY.RW1, hw: 34 },
    lots: [[EY.RW0 + 40, EY.RW1 - 40, 70, 222, 's'], [EY.RW0 + 200, EY.RW1 - 200, 378, 470, 's'], [EY.SHELT0 + 60, EY.SHELT1 - 60, 60, 480, 's']],
    rocks: [[200, EY.FIELD0 - 150, 16, 30, 70], [EY.FIELD1 + 100, EY.SHELT0 - 40, 4, 30, 50], [EY.SHELT1 + 80, EY.BOSS + 200, 6, 30, 60],
      [EY.BOSS + 200, EY.GEN_END, 10, 40, 80]],
    trees: { step: 40, dense: 0.26, skip: [[EY.FIELD0, EY.SHELT1, 0.8]] },
  });
  m.paintExtra = paintEyrieExtra;
  m.reserve = (x, d, r) => d > EY.BOSS + 380 && d < EY.BOSS + 760 && Math.abs(x - 300) < 200 + r;
  return m;
}

// taxiways off the runway, and the cliff with Gyrfalcon's hangar cut into it
function paintEyrieExtra(g, c) {
  const { d0, d1, near } = c;
  for (let d = EY.RW0 + 200; d < EY.RW1 - 100; d += 520) {
    if (!near(d, 20)) continue;
    g.fillStyle = '#6a6c67'; g.fillRect(222, -d - 9, 44, 18); g.fillRect(334, -d - 9, 44, 18);
    g.fillStyle = PC.yellow; g.fillRect(222, -d - 1, 44, 2); g.fillRect(334, -d - 1, 44, 2);
  }
  const top = EY.BOSS + 640;
  if (top + 140 > d0 && top - 40 < d1) {
    // a rock face across the head of the valley
    g.fillStyle = '#383a35'; g.beginPath(); g.moveTo(-20, -top + 40);
    for (let x = -20; x <= W + 20; x += 20) g.lineTo(x, -top + 20 + Math.sin(x * 0.07) * 10 + Math.sin(x * 0.19) * 5);
    g.lineTo(W + 20, -top - 160); g.lineTo(-20, -top - 160); g.closePath(); g.fill();
    // boulders and ledges, snow lying on their tops
    const r = makeRng(0x5eed15);
    for (let i = 0; i < 46; i++) {
      const x = r.range(-20, W + 20), y = -top - r.range(-10, 150), rr = r.range(12, 30);
      g.fillStyle = '#4f4e48'; g.beginPath(); g.ellipse(x, y, rr, rr * 0.7, 0, 0, TAU); g.fill();
      g.fillStyle = '#717068'; g.beginPath(); g.ellipse(x - rr * 0.2, y - rr * 0.15, rr * 0.7, rr * 0.45, 0, 0, TAU); g.fill();
      g.fillStyle = '#ebe9e0'; g.beginPath(); g.ellipse(x - rr * 0.25, y - rr * 0.3, rr * 0.55, rr * 0.25, 0, 0, TAU); g.fill();
    }
    // the hangar mouth
    g.fillStyle = '#1b1d1a'; g.fillRect(230, -top - 10, 140, 34);
    g.fillStyle = '#3d3e39'; g.fillRect(226, -top - 14, 148, 6);
    g.fillStyle = EN_RED; g.fillRect(226, -top - 8, 148, 2);
    g.fillStyle = PC.yellow; for (let x = 236; x < 370; x += 16) g.fillRect(x, -top + 22, 8, 3);
    // the apron below it
    g.fillStyle = '#6a6c67'; g.fillRect(240, -top + 24, 120, 120);
    g.fillStyle = '#d3cbb4'; g.fillRect(298, -top + 30, 4, 110);
  }
  return null;
}

// hardened aircraft shelters: a concrete arch, door facing down the valley
function drawShelter(g, wreck = false) {
  g.beginPath(); g.moveTo(-26, 30); g.lineTo(-26, -6); g.quadraticCurveTo(-26, -30, 0, -30); g.quadraticCurveTo(26, -30, 26, -6); g.lineTo(26, 30); g.closePath();
  fillStroke(g, linGrad(g, -26, 0, 26, 0, wreck ? ['#3d3e39', '#292b27'] : ['#5c5d55', '#a09c8d', '#5c5d55']), '#1b1d1a', 1.2);
  g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = -20; x < 26; x += 8) g.fillRect(x, -24, 1.5, 54);
  if (!wreck) { g.fillStyle = 'rgba(235,233,224,0.8)'; g.beginPath(); g.ellipse(0, -14, 20, 13, 0, 0, TAU); g.fill(); }
  g.fillStyle = wreck ? '#5a2116' : '#1b1d1a'; g.fillRect(-18, 18, 36, 12);
  g.fillStyle = EN_RED; g.fillRect(-26, 28, 52, 2);
}

function buildEyrieSprites() {
  SPR.shelter = new PSprite(56, 64, g => drawShelter(g));
}

// ---------------------------------------------------------------------------
// Sabres on the runway: they sit until you're close, then roll. Kill one
// rolling and it never flies; let it go and it comes back round at you.
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  scramble: { spr: null, hp: 30, r: 15, score: 900, credits: 160, size: 28, sh: 0, update: updateScramble, draw: drawScramble },
  shelter: { spr: 'shelter', hp: 140, rect: [24, 28], score: 1500, credits: 240, size: 46, sh: 6, onKill: shelterDown },
});

function updateScramble(o, dt) {
  const G = Game;
  o.rot = 0; o.v = o.v || 0;
  if (!o.rolling) {
    if (o.sy > (o.go || 100) && G.state === 'play') {
      o.rolling = true;
      if (!G.flags.scrambleTip) { G.flags.scrambleTip = true; G.say('tinker', "Sabres rolling! Hit them before they get their wheels up!", 'chatter'); }
    }
    return true;
  }
  o.v += 140 * dt;
  o.d += o.v * dt;
  o.sy = groundY(o.d);
  o.lift = clamp((o.v - 150) / 110, 0, 1);
  if (chance(dt * 30)) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx + rand(-6, 6), y: o.sy + 26, vy: 30, size: 4, grow: 14, life: 0.5, alpha: 0.3, layer: 'low' });
  if (o.sy < -40) {
    // airborne and away: it'll be back
    o.dead = true; o.gone = true;
    const x = clamp(o.x + rand(-60, 60), 80, W - 80);
    // most come back round for a pass (the rest go to guard the shelters)
    if (chance(0.6)) G.later(1.4, () => { if (G.state === 'play') spawnSabre(x, { missile: false }); });
  }
  return true;
}
function drawScramble(ctx, o) {
  const lift = o.lift || 0, s = 1 + lift * 0.22, off = 3 + lift * 16;
  drawSpr(ctx, SPR.sabre, o.sx + off, o.sy + off * 1.2, 0, s * 0.95, 0.34, 1, 'shadow');
  if (o.rolling) {
    ctx.globalCompositeOperation = 'lighter';
    const f = rand(0.8, 1.2);
    ctx.drawImage(SPR.glowO.img, o.sx - 9 * f, o.sy + 22 * s - 9 * f, 18 * f, 18 * f);
    ctx.globalCompositeOperation = 'source-over';
  }
  drawSpr(ctx, SPR.sabre, o.sx, o.sy, 0, s);
  if (o.flash > 0) drawSpr(ctx, SPR.sabre, o.sx, o.sy, 0, s, 0.6, 1, 'white');
}

function shelterDown(o) {
  // the jet inside goes up too
  Game.later(0.2, () => explosion(o.sx, o.sy + 10, 30, { ground: true }));
  Terrain.decal(o.x, o.d, 30, decalRubble(22, 26));
}

// ---------------------------------------------------------------------------
function placeEyrie(m, seed) {
  const R = makeRng(seed ^ 0x3e7e1e15);
  const { add, reserve, place, finish } = groundPlacer(m);
  const guns = list => list.forEach(([kind, x, d, opts]) => place(kind, x, d + R.range(-12, 12), opts || {}));

  // --- up the valley
  guns([
    ['aa', 120, 1960], ['aa', 470, 2050], ['sam', 90, 2150], ['radar', 180, 2200], ['flak', 450, 2250],
    ['aa', 430, 2300], ['sam', 520, 2450], ['flak', 70, 2500],
  ]);

  // --- the Eyrie: Sabres on the runway, parked jets and hangars either side
  [2900, 3200, 3550, 3850, 4200, 4500, 4850, 5150, 5450].forEach((d, i) => {
    add('scramble', 300 + (i % 2 ? 14 : -14), d, { tag: 'scramble', go: R.range(120, 230) });
  });
  for (let d = EY.RW0 + 120; d < EY.RW1 - 100; d += 300) {
    add('hangar', 130, d, { tag: 'field' }); reserve(130, d, 40);
    add('jet', 196, d + 60, { tag: 'field', rot: Math.PI * 0.5 }); add('jet', 196, d + 110, { tag: 'field', rot: Math.PI * 0.5 });
    reserve(196, d + 85, 40);
  }
  for (const d of [EY.RW0 + 320, EY.RW0 + 1200, EY.RW0 + 2100]) {
    for (const [dx, dd] of [[-16, 0], [16, 0], [0, 26]]) { add('fuel', 424 + dx, d + dd, { tag: 'field' }); reserve(424 + dx, d + dd, 16); }
  }
  add('tower', 440, EY.RW0 + 760, { tag: 'field' }); reserve(440, EY.RW0 + 760, 20);
  add('radar', 440, EY.RW0 + 1650, { tag: 'field' }); reserve(440, EY.RW0 + 1650, 20);
  guns([
    ['flak', 560, 2900], ['aa', 30, 3300], ['ripsaw', 560, 3700], ['sam', 30, 4100], ['flak', 560, 4400],
    ['aa', 30, 4800], ['ripsaw', 560, 5100], ['sam', 520, 5400],
  ]);

  // --- the shelters dug into the mountainside
  for (const [x, d] of [[120, 6250], [300, 6420], [470, 6600], [180, 6900], [400, 7150], [110, 7450], [320, 7650], [480, 7900], [200, 8150]]) {
    add('shelter', x, d, { tag: 'shelters' }); reserve(x, d, 34);
  }
  guns([
    ['flak', 560, 7080], ['sam', 30, 7150], ['ripsaw', 560, 7250], ['aa', 30, 7400],
    ['flak', 560, 7550], ['ripsaw', 30, 7850], ['sam', 560, 8050], ['aa', 40, 8250],
  ]);
  return finish();
}

// ---------------------------------------------------------------------------
function eyrieScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const pass = (d, side, back = false) => S.push({ d, fn: () => aceFlyby(side, { back }) });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, the Eyrie is at the head of this valley: Gyrfalcon's home field. His whole squadron is on the ground this morning. Catch them there.");
  brief(250, 'tinker', "Their Sabres scramble straight up the runway, Lead. Hit them while they're rolling and they never get off the ground.");
  wave(1250, { type: 'cross', left: true, n: 6 });
  wave(1500, { type: 'sabre', xs: [180, 420] });
  wave(1750, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(2000, { type: 'lancer', xs: [160, 300, 440] });
  chat(2150, 'enemy', 'Eyrie tower, raid in the valley! Scramble Falke flight! Somebody wake Captain Dravik!');
  wave(2350, { type: 'vulture', xs: [300] });

  // the field
  chat(3000, 'enemy', 'Tower, Falke Lead. Rolling. Clear the runway.');
  chat(3150, 'tinker', "That's his transponder, Lead. Gyrfalcon's up, and his racks are full this time. I'll mark his passes.");
  pass(3500, 'L');
  wave(3300, { type: 'transport', x: 450, drop: 'ammoMain', escorts: true });
  wave(3900, { type: 'sabre', xs: [160, 440], missile: true });
  pass(4400, 'BR', true);
  wave(4650, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4950, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  pass(5250, 'R');
  wave(5450, { type: 'uturn', left: false, n: 6 });

  brief(5700, 'control', "The field's burning, Kestrel. Above it the rest of his squadron is dug into the mountain in hardened shelters. Crack them open.");
  wave(6650, { type: 'sabre', xs: [200, 400] });
  pass(6900, 'BL', true);
  wave(7050, { type: 'vulture', xs: [170, 430] });
  pass(7600, 'L', true);
  wave(7550, { type: 'transport', x: 300, drop: 'ammoMain', escorts: true });
  wave(7800, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(8200, { type: 'sabre', xs: [180, 420] });

  brief(8450, 'tinker', "He's broken off, Lead. He's circling back over his hangar. No more passes. He's coming in to finish it.");
  S.push({ d: EY.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const EYRIE_OBJECTIVES = [
  { id: 'scramble', label: 'Catch the Sabres on the runway', bonus: 350, frac: 0.5 },
  { id: 'field', label: 'Wreck the Eyrie airfield', bonus: 300, frac: 0.6 },
  { id: 'shelters', label: 'Crack the hardened shelters', bonus: 300, frac: 0.6 },
];
const EYRIE_ZONES = [[0, 'Hagen valley'], [EY.FIELD0 - 200, 'The Eyrie airfield'], [EY.SHELT0 - 200, 'The shelters'], [EY.BOSS - 200, "Gyrfalcon's hangar"]];

// ---------------------------------------------------------------------------
// The duel, fully armed
// ---------------------------------------------------------------------------
const EY_LINES = { 2: "Kestrel. You came to my home. Bold.", 5: "My mechanics will be weeks cleaning up after you.", 8: "Enough of this. Let's settle it." };

// Gyrfalcon at home, fully armed: a step up from Crucible everywhere. Heavier
// passes (some doubling straight back), flyby hits only take him to 90%,
// about half as much health again to strip in the duel as Crucible had, and
// a faster, heavier duel.
const EY_ACE = { passFloor: 0.9, rate: 0.72, rate3: 0.66, burstN: 6, supply: 9, swoop: [18, 22] };
const EY_ACE_PATTERN = ['burst', 'missiles', 'flak', 'fan', 'burst', 'strafe', 'missiles', 'flak', 'fan', 'burst', 'missiles', 'flak'];
// as many attacks a pass as Crucible's (the double-backs are the step up)
function eyrieShots(k, six) {
  if (six) return [[0.2, 'flak'], [0.34, 'burst'], [0.48, 'flak'], [0.62, 'missiles'], [0.78, 'fan']];
  if (k <= 3) return [[0.16, 'missiles'], [0.28, 'flak'], [0.4, 'burst'], [0.54, 'fan'], [0.7, 'missiles']];
  return [[0.14, 'missiles'], [0.26, 'flak'], [0.36, 'burst'], [0.48, 'fan'], [0.58, 'flak'], [0.7, 'missiles'], [0.8, 'burst']];
}

function eyrieInit(G) {
  aceInit(G);
  wingInit(G);
  const A = G.ace;
  A.hp = A.max = EY.HP;
  A.full = true; A.tracked = true; A.lines = EY_LINES; A.phase = 1; A.onHit = eyrieOnHit;
  A.passFloor = EY_ACE.passFloor; A.rate = EY_ACE.rate; A.burstN = EY_ACE.burstN;
  A.flak2 = true; A.passShots = eyrieShots; A.pattern = EY_ACE_PATTERN;
  G.eyChute = null;
}

function spawnEyrieDuel(G) {
  const A = G.ace;
  if (A.duel) return;
  A.duel = spawnAir('ace', () => [W / 2, -60], {
    ai: eyrieDuelAI, draw: eyrieAceDraw, duel: true, state: 'enter', invuln: true, st: 0, vx: 0, vy: 160, rot: Math.PI, bank: 0,
    tx: W / 2, ty: 180, wpT: 0, atkT: 1.0, atk: 0, dodgeCD: 0.8, evadeCD: 0, flareCD: 0, burst: 0, burstT: 0,
    strafeT: 0, streamT: 0, dustT: 0, trailT: 0, shadowOff: [12, 20], swoopT: 99,
    def: Object.assign({}, AIR_TYPES.ace, { r: 19 }),
  });
}

function eyrieDuelAI(e, dt) {
  const G = Game, A = G.ace;
  if (e.state === 'climb') {
    // burner lit, straight up off the top of the screen
    e.st += dt; e.vy -= 700 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.rot = turnToward(e.rot, 0, 4 * dt); e.bank = Math.sin(e.st * 6) * 0.4;
    aceTrail(e, dt);
    if (e.y < -140) { e.state = 'away'; e.st = 0; e.y = -400; e.vx = e.vy = 0; eyrieSwoop(G, e); }
    return;
  }
  if (e.state === 'away') { e.st += dt; return; }
  aceDuelAI(e, dt);
  if (A.hp / A.max < 0.5) eyrieSmoke(e, dt);
  if (e.state === 'fight' && A.phase >= 3) {
    e.swoopT -= dt;
    if (e.swoopT <= 0 && e.strafeT <= 0 && e.burst <= 0) {
      e.state = 'climb'; e.st = 0; e.invuln = true; e.vy = -80;
      G.say('tinker', "He's climbing out! Watch the marks, he'll dive on you!", 'chatter');
    }
  }
}

function eyrieSmoke(e, dt) {
  if (chance(dt * 14)) smokePuff(e.x - dirX(e.rot) * 18 + rand(-4, 4), e.y - dirY(e.rot) * 18, rand(5, 8), { alpha: 0.5 });
}

// a tracked diving pass that doubles straight back from the other side,
// then he drops back in to hover and fight
function eyrieSwoop(G, e) {
  const side = pick(['L', 'R', 'BL', 'BR']);
  const reenter = () => {
    if (G.state !== 'play' || e.dead || e.state !== 'away' || G.ace.down) return;
    if (G.aceWarn || G.air.some(a => a.ai === aceFlybyAI && !a.dead)) { G.later(0.5, reenter); return; }
    Object.assign(e, { state: 'enter', st: 0, x: W / 2, y: -60, vx: 0, vy: 160, rot: Math.PI, swoopT: rand(...EY_ACE.swoop) });
  };
  G.later(0.5, () => {
    if (G.state !== 'play' || e.dead || e.state !== 'away' || G.ace.down) return;
    G.aceWarn = { P: acePath(side), side, t: 0, dur: ACE_WARN, opts: { back: ACE_OPP[side], backOpts: { onExit: () => G.later(0.4, reenter) } } };
    Sfx.warn();
  });
  // in case the second pass never shows (he's shot down mid-dive, say)
  G.later(12, reenter);
}

function eyrieOnHit(e) {
  const G = Game, A = G.ace;
  if (A.down) return;
  if (A.hp <= 0) { eyrieEject(e); return; }
  if (!A.duel) return;
  const f = A.hp / A.max;
  if (A.phase === 1 && f <= 0.66) {
    A.phase = 2;
    G.say('ace', 'Falke Two, Falke Three: on me. We finish him together.', 'chatter');
    G.later(1.2, () => G.say('tinker', "Two more Sabres joining him, Lead! Keep your head on a swivel!", 'chatter'));
    loopWaves(G, [{ type: 'sabre', xs: [140, 460], missile: true }, { type: 'sabre', xs: [460, 140] }],
      () => rand(11, 13), () => !A.down && G.state === 'play', 2.0);
  }
  if (A.phase === 2 && f <= 0.33) {
    A.phase = 3; A.rate = EY_ACE.rate3;
    A.duel.swoopT = 4;
    G.say('ace', "You're better than they said, Kestrel. So am I.", 'chatter');
  }
}

// out of the fight: his Shrike spins in, a chute blossoms over the snow
function eyrieEject(e) {
  const G = Game, A = G.ace;
  A.down = true; A.hp = 0; G.aceWarn = null;
  const d = A.duel;
  for (const q of [e, d]) if (q && !q.dead) { q.invuln = true; q.ai = eyrieCrashAI; q.ct = 0; q.vy = Math.max(q.vy || 0, 20); }
  if (d && d.state === 'away') d.dead = true;
  G.eBullets.length = 0;
  // pinned to the ground: once it's open it hangs over one spot and scrolls away below you
  G.eyChute = { x: clamp(e.x, 60, W - 60), y: clamp(e.y, 150, H - 200), vx: (e.vx || 0) * 0.3, vy: -30, t: 0, ground: true, fall: 0 };
  // his wingmen break off
  for (const a of G.air) if (a !== e && a !== d && !a.dead) a.ai = eyrieFleeAI;
  G.reward(e.x, e.y, 6000, 800);
  G.shake(12);
  G.say('enemy', 'Gyrfalcon is hit! He is out... a chute, I see a chute!', 'chatter');
  G.later(1.6, () => G.say('tinker', "He punched out, Lead! Good chute. He'll live to hate you.", 'brief'));
  const done = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) G.later(0.3, done); else G.onBossKilled();
  };
  G.later(3.2, done);
}

function eyrieCrashAI(e, dt) {
  e.ct += dt;
  e.vx *= Math.exp(-0.8 * dt); e.vy += 160 * dt;
  e.x += e.vx * dt; e.y += e.vy * dt;
  e.rot += 3.4 * dt; e.bank = Math.sin(e.ct * 8) * 0.9;
  if (chance(dt * 40)) smokePuff(e.x + rand(-5, 5), e.y + rand(-5, 5), rand(6, 10), { alpha: 0.6 });
  if (chance(dt * 20)) FX.add({ kind: 'glow', spr: SPR.glowO, x: e.x, y: e.y, size: rand(10, 16), life: 0.25, alpha: 0.9, layer: 'high' });
  if (e.ct > 1.7 || e.y > H + 30) {
    explosion(e.x, e.y, 60, { ground: true });
    if (e.y > 0 && e.y < H) Terrain.decal(e.x, worldD(e.y), 26, decalCrater(18));
    e.dead = true;
  }
}

function eyrieFleeAI(e, dt) {
  e.vy = Math.min((e.vy || 0) - 500 * dt, -150);
  e.y += e.vy * dt;
  e.rot = turnToward(e.rot, 0, 4 * dt);
  if (e.y < -80) e.dead = true;
}

function eyrieAceDraw(ctx, e) {
  const st = e.state;
  if (st === 'away') return;
  if (st === 'climb' || e.ai === eyrieCrashAI) { e.state = 'retreat'; aceDraw(ctx, e); e.state = st; }
  else aceDraw(ctx, e);
}

function drawEyrieChute(ctx, G) { if (G.eyChute) drawPilotChute(ctx, G.eyChute); }
// a pilot under a parachute (shared: Iron Tide uses it for Tinker).
// ground: vy is movement over the ground, so it scrolls with the terrain.
function tickPilotChute(c, dt) {
  c.t += dt;
  if (c.t > 0.5) {
    c.vy = lerp(c.vy, c.fall ?? 26, 1 - Math.exp(-2 * dt));
    c.vx = c.wind !== undefined ? lerp(c.vx, c.wind, 1 - Math.exp(-1.2 * dt)) : c.vx * Math.exp(-1.5 * dt);
  }
  c.x += c.vx * dt;
  if (c.ground) {
    if (c.d === undefined) c.d = worldD(c.y);
    c.d -= c.vy * dt; c.y = groundY(c.d);
  } else c.y += c.vy * dt;
  return c.y < H + 40 && c.y > -60 && c.x > -40 && c.x < W + 40;
}
function drawPilotChute(ctx, c) {
  const open = clamp((c.t - 0.5) / 0.5, 0, 1), sway = Math.sin(c.t * 2.2) * 0.25 * open;
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(sway);
  if (open > 0) {
    const w = 22 * open;
    ctx.strokeStyle = 'rgba(40,40,36,0.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-w, -20 * open); ctx.lineTo(0, 0); ctx.lineTo(w, -20 * open); ctx.stroke();
    ctx.fillStyle = '#d3cbb4'; ctx.beginPath(); ctx.ellipse(0, -22 * open, w, 10 * open, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = EN_RED; ctx.fillRect(-w * 0.2, -32 * open, w * 0.4, 10 * open);
  }
  ctx.fillStyle = '#2f302b'; ctx.fillRect(-2, -3, 4, 7);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function eyrieUpdate(G, dt) {
  const w = G.aceWarn;
  if (w) {
    w.t += dt;
    if (w.t >= w.dur) {
      G.aceWarn = null;
      const swooping = G.ace.duel && G.ace.duel.state === 'away';
      if (G.state === 'play' && (!G.flags.bossAt || swooping) && !G.ace.down) launchAce(w.P, false, w.opts);
    }
  }
  if (G.eyChute && !tickPilotChute(G.eyChute, dt)) G.eyChute = null;
}

function eyrieDrawAir(ctx, G) { drawEyrieChute(ctx, G); }

function eyrieStartBoss(G) {
  const A = G.ace;
  G.targetScroll = BOSS_SCROLL;
  G.aceWarn = null;
  A.passFloor = 0;
  G.showBanner('WARNING', 'Gyrfalcon, fully armed', 3, PC.redHi);
  G.say('ace', "You've burned my home, Kestrel. This time my racks are full, and nobody is calling me back.", 'brief');
  G.say('tinker', "He's gone VTOL again, Lead, and he's not leaving early this time! Keep moving!", 'brief');
  const wait = () => {
    if (G.state !== 'play') return;
    const r = G.radio.cur;
    if ((r && r.who === 'tinker') || !G.briefActive()) spawnEyrieDuel(G); else G.later(0.2, wait);
  };
  G.later(1.0, wait);
  // supplies while it lasts: it's a long fight, so a repair every other drop
  loopWaves(G, [{ type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'hover', xs: [180, 420], drop: 'repair' }, { type: 'transport', x: 440, drop: 'ammoSpecial' }],
    () => EY_ACE.supply, () => !A.down && G.state === 'play', 10);
}

function eyrieBar(G) {
  const A = G.ace, e = A && A.duel;
  if (!e || A.down) return null;
  return ['GYRFALCON', A.hp / A.max, A.phase === 1 ? 'FULLY ARMED' : A.phase === 2 ? 'FALKE FLIGHT' : 'DIVING'];
}

function eyrieJumped(G, d) { G.aceWarn = null; if (d > 3500) aceTheme(G); }
