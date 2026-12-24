'use strict';
// ---------------------------------------------------------------------------
// Operation Prototype (Act IV, mission 27): the Ulmen power station that
// feeds the Aurora test site. A lighter one: cooling towers, turbine halls,
// the pylon lines north, and the main substation at the end, held by a
// battery of lance towers and flak guns that powers a shield over it (the
// battery is a small boss fight, with its own bar). Knock the substation out
// and the mission's won: the closing line, MISSION COMPLETE, the victory
// music... and Gyrfalcon cuts in at full speed in the Aurora Mk1.
//
// The duel: the Mk1 hovers and vectors its thrust (it can stop dead and dart
// sideways), and it fights with energy weapons: a lance that creeps after
// you and burns, a sweeping beam, plasma orbs that burst, micro-missiles and
// its guns. It isn't finished: at about a third of its health it overheats
// and he takes it home.
// ---------------------------------------------------------------------------

const PT = { FINAL: 8300, HP: 3000, BREAK: 0.35, LANCE_HP: 110, FLAK_HP: 75 };
PT.SUB_D = PT.FINAL + 520;        // the substation sits at about y 360 once the ground stops
PT.GEN_END = PT.FINAL + 4200;
const MK1 = {
  RATE: 0.85, RATE2: 0.68,
  LEAD: 0.55,      // how much of your sideways drift its gun lens leads
  LANCE: { AIM: 1.1, LOCK: 0.3, FIRE: 0.5, HW: 7, TURN: 0.75, DMG: 8 },
  SWEEP: { WIND: 0.75, FIRE: 1.1, SPAN: 0.85, HW: 6, DMG: 8 },
  ORB: { SPEED: 170, SPLIT: 0.9, N: 8 },
};
const MK1_PATTERN = ['burst', 'lance', 'plasma', 'missiles', 'vector', 'sweep', 'burst', 'plasma', 'lance', 'missiles', 'vector', 'sweep'];

// the station's targets: [kinds, x, d, which way round]
const PT_WORKS = [[CR_COOLING, 165, 1780, 1], [CR_TURBINES, 445, 2300, 1], [CR_COOLING, 445, 3330, -1], [CR_TURBINES, 165, 3850, -1]];
const ptLines = () => [110, 490].map((x, line) => { const L = []; for (let d = 4500, k = 0; d < PT.FINAL + 200; d += 330, k++) L.push([x + (k % 2 ? 6 : -6), d, line, k]); return L; });

// Ulmen: a company town, its power station, then the lines carrying the
// current north through the forest to the substation, and open hills beyond
function generatePrototype(seed) {
  const S = PT.SUB_D;
  const { m, R, T } = northLand(seed, {
    salt: 0x9a07e027, stops: NORTH_STOPS, end: PT.GEN_END, shade: shadePrototype, paint: paintPrototype,
    road: { x: 300, amp: 26, to: PT.GEN_END + 200 },
    cover: d => 0.6 + 0.12 * smooth(4300, 5200, d) + 0.08 * smooth(S, S + 900, d), wood: d => 0.4 - 0.4 * smooth(1300, 1420, d) + 0.4 * smooth(4150, 4300, d) + 0.42 * smooth(4700, 5100, d) - 0.36 * smooth(S - 420, S - 260, d) + 0.16 * smooth(S + 500, S + 900, d),
  }), { prop, patch, link } = T, road = d => m.roadX(d);
  m.roadGap = (x, d) => d > S - 176 && d < S + 176;      // the substation stands across it
  m.keep(300, S, 190); for (const s of [-1, 1]) { m.keep(300 + s * 210, S, 80); for (const q of [-130, 136]) { m.keep(300 + s * 250, S + q, 58); m.keep(300 + s * 160, S + q, 58); } }
  patch('concrete', 26, 574, S - 184, S + 190, { c: 8, n: 3, seed: 4 });
  patch('gravel', 176, 424, S - 104, S + 76, { c: 4, n: 3 });
  for (const L of ptLines()) for (const [x, d] of L) { m.keep(x, d, 20); patch('concrete', x - 14, x + 14, d - 12, d + 12, { c: 3, n: 2, seed: d % 7 }); }

  // ---- the station: walled lots either side of the road, a street between each two ----
  for (const [k, x, d, s] of PT_WORKS) clusterPad(T, k, x, d, s);
  m.streets = [2100, 3040, 3560];
  for (const q of m.streets) link('road', 18, -60, q, W + 60, q);
  const lots = [];
  for (const [d0, d1] of [[1450, 2086], [2114, 3026], [3054, 3546], [3574, 4200]]) for (const s of [-1, 1]) lots.push({ x0: s < 0 ? 10 : 346, x1: s < 0 ? 254 : 590, d0: d0 + 4, d1: d1 - 4, s });
  const street = (x, d, r) => m.streets.some(q => Math.abs(d - q) < 15 + r);
  for (const L of lots) {
    wallLot(m, T, L, 'ns' + (L.s < 0 ? 'e' : 'w'), [[L.s < 0 ? 'e' : 'w', (L.d0 + L.d1) / 2]]);
    const gx = L.s < 0 ? 196 : 404, gd = (L.d0 + L.d1) / 2;
    patch('concrete', gx - 32, gx + 32, gd - 30, gd + 30, { c: 8, n: 4, seed: L.d0 % 11 });      // hardstanding inside the gate
    link('road', 14, gx, gd, road(gd), gd);
    const n = Math.round((L.d1 - L.d0) / 100);
    fillLot(m, R, T, L, ['works', 'longshed', 'conveyor', 'heap', 'bay', 'stack', 'coolers', 'heap', 'office', 'crane', 'factory'], ['bay', 'drum', 'lorry', 'mast', 'crates', 'hut', 'tower', 'drum'], n, n * 3, street);
  }
  // ---- the town the station was built for ----
  const off = (x, d, r) => d > 1430 - r;
  terraceStreets(m, R, T, { d0: 860, d1: 1420, xa: () => -50, xb: d => road(d) - 20, join: 'b', more: off });
  terraceStreets(m, R, T, { d0: 860, d1: 1420, xa: d => road(d) + 20, xb: () => W + 50, join: 'a', more: off });
  northVillage(m, R, T, { v0: 40, v1: 840, kinds: ['cabin', 'cabin', 'terrace', 'chalet'], vs: [0, 11], church: { s: -1, v: 470 }, back: 0.7 });
  northVillage(m, R, T, { v0: 4290, v1: 4720, kinds: ['cabin', 'cabin', 'barn'], vs: [0, 11], back: 0.3 });
  const n0 = m.props.length;
  m.grids = [-1, 1].flatMap(s => [[-120, 850, [[30, 840]]], [4230, 5000, [[4280, 4730]]]].map(([a, b, gaps]) => parcelGrid(R, { x: road, s, d0: a, d1: b, u0: 19, n: 3, gaps, type: (v, k, prev, t) => winterCrop(R, t) })));
  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2)); winterProps(m, R, n0);
  for (const p of m.props) if (p.k === 'oak') p.m = 'bare';

  // ---- the substation's yard: switchgear down both sides, a wire fence round it ----
  for (const s of [-1, 1]) for (const [k, v, x, d] of [['switchbay', 0, 196, 96], ['switchbay', 0, 196, 140], ['lampmast', 0, 262, 178], ['lampmast', 0, 262, -172], ['hut', 1, 246, -76], ['cabledrum', 0, 214, -152], ['cabledrum', 0, 230, -156], ['crates', 3, 60, 168]]) prop(k, v, 0, 300 + s * x, S + d);
  m.fences = [{ pts: [[18, S - 192], [582, S - 192], [582, S + 198], [18, S + 198], [18, S - 192]], gd: -1e4 }];

  // ---- the lines run in lanes cut through the firs; loggers and hill farms beyond ----
  m.reserve = (x, d, r) => (d > 4400 && d < S - 160 && (Math.abs(x - 110) < 24 + r || Math.abs(x - 490) < 24 + r)) || (d > 5000 && d < S && Math.abs(x - road(d)) < 34 + r);
  for (let d = 5150; d < PT.GEN_END; d += R.range(240, 460)) {
    const s = R.pick([-1, 1]), x0 = road(d), x1 = s < 0 ? -40 : W + 40; if (Math.abs(d - S) < 260) continue;
    link('dirt', 9, x0, d, x1, d + R.range(-50, 70));
    for (let k = 0; k < 4; k++) { const x = R.range(40, W - 40), q = d + R.pick([-1, 1]) * R.range(24, 40); if (m.open(x, q, 16) && Math.abs(x - road(q)) > 50) prop('logs', R.int(0, 5), R.range(-0.2, 0.2), x, q, 17); }
    if (R.chance(0.6)) { const x = x0 + s * R.range(58, 90), q = d - 44; if (m.open(x, q, 22)) { patch('yard', x - 28, x + 28, q - 26, q + 26, { c: 12, n: 12 }); prop(R.pick(['cabin', 'hut', 'bunkhut']), R.int(0, 5), 0, x, q, 22); } }
  }
  { const B = S + 1500; m.brooks.push({ at: x => B + 30 * Math.sin(x * 0.011 + m.p1) + 9 * Math.sin(x * 0.032), hw: 22 }); const bd = m.brooks[0].at(road(B)), gap = m.roadGap; prop('roadbridge', 76, Math.atan2(m.roadDX(bd), 1), road(bd), bd, 30); m.roadGap = (x, d) => gap(x, d) || (Math.abs(d - bd) < 32 && Math.abs(x - road(d)) < 13); }
  northVillage(m, R, T, { v0: S + 1720, v1: S + 2250, kinds: ['cabin', 'cabin', 'chalet', 'barn'], vs: [0, 5], church: { s: 1, v: S + 1980 }, back: 0.4 });
  northCrags(m, R, T, 5000, S - 260, [260, 420], [24, 46], 180); northCrags(m, R, T, S + 330, PT.GEN_END, [170, 300], [28, 58], 210);
  northPoles(m, T, 40, 1400);
  northWoods(m, R, T, -20, PT.GEN_END, { white: 0.62, mix: 0.1 });
  return northDone(m, T);
}
function* shadePrototype(c) {
  yield* northShade(c, {
    ground(P, o, x, d, n, gr, z) {
      const w = Noise.at(x / 4 + c.m.oy, d / 4 + c.m.ox) + (n - 0.5) * 0.3; P.set(o, w > 0.52 ? [126 + z, 120 + z, 104 + z] : [98 + z, 98 + z, 78 + z]);
      if (d > 1440 && d < 4210) worksGround(P, o, x, d, n, gr, smooth(1440, 1460, d) * (1 - smooth(4190, 4210, d)));
    },
    bare: (x, d) => (d > 1440 && d < 4210 ? 0.24 : Math.abs(d - PT.SUB_D) < 210 ? 0.2 : 0),
  });
}
function paintPrototype(g, c) {
  const { m, d0, d1, near } = c, S = PT.SUB_D, YEL = 'rgba(199,154,46,0.85)';
  roadDashes(g, c, m.roadX, m.road0, m.road1, d => m.roadGap(m.roadX(d), d) || m.streets.some(q => Math.abs(d - q) < 24));
  g.strokeStyle = 'rgba(160,156,141,0.45)'; g.lineWidth = 2; g.setLineDash([10, 12]);
  for (const q of m.streets) if (near(q, 20)) for (const [a, b] of [[-20, m.roadX(q) - 22], [m.roadX(q) + 22, W + 20]]) { g.beginPath(); g.moveTo(a, -q); g.lineTo(b, -q); g.stroke(); }
  g.setLineDash([]);
  if (near(S, 220)) { g.strokeStyle = YEL; g.lineWidth = 2; g.strokeRect(170, -(S + 82), 260, 192); g.setLineDash([10, 8]); g.strokeRect(38, -(S + 178), 524, 350); g.setLineDash([]); }
  drawFences(g, c);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}

// ---------------------------------------------------------------------------
// The station: pylons carrying the lines north, and the main substation
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  ptpylon: { spr: 'ptPylon', hp: 26, r: 13, score: 300, credits: 60, size: 22, sh: 6, wreck: 14, spark: true },
  ptsub: { spr: 'ptSub', hp: 380, rect: [62, 44], score: 5000, credits: 800, size: 70, sh: 6, onKill: ptSubDown },
  // the battery round the substation: lance towers and flak guns on
  // revetments, each feeding the shield over it
  ptlance: Object.assign({}, GROUND_TYPES.lance, { hp: PT.LANCE_HP, score: 1500, credits: 260, onKill: ptBatteryHit }),
  ptflak: Object.assign({}, GROUND_TYPES.flak, { hp: PT.FLAK_HP, score: 1200, credits: 220, fire: ptFlakFire, onKill: ptBatteryHit }),
});
for (const k of ['ptlance', 'ptflak']) BOSS_PARTS.add(k);

function placePrototype(m, seed) {
  const { add, reserve, digIn, finish } = groundPlacer(m), fix = (x, d, r) => { reserve(x, d, r); m.clearSoft(x, d, r); };
  const gun = (k, x, d, o) => digIn(k, x, d, Object.assign({ rot: Math.PI, trot: Math.PI }, o || {}));

  // --- the station: cooling towers and turbine halls on both sides of the road
  for (const [L, cx, cd, s] of PT_WORKS) for (const [kind, dx, dd] of L) {
    const def = GROUND_TYPES[kind];
    add(kind, cx + s * dx, cd + dd, { tag: kind === 'cooling' || kind === 'turbine' ? 'power' : null });
    reserve(cx + s * dx, cd + dd, (def.r || Math.max(...def.rect)) - 4);
  }
  gun('aa', 520, 2420); gun('flak', 80, 2350);
  gun('sam', 90, 3200); gun('aa', 510, 3900);
  add('htank', m.roadX(4250), 4250, { rot: Math.PI, trot: Math.PI, road: true, dir: -1, speed: 12 });
  // --- the lines north: two strings of pylons
  for (const L of ptLines()) for (const [x, d, line, li] of L) { add('ptpylon', x, d, { tag: 'pylons', line, li }); fix(x, d, 18); }
  gun('aa', 300, 6150); gun('flak', 250, 6550); gun('sam', 340, 7000); gun('aa', 260, 7600);
  // --- the main substation, its transformers round it, and the battery
  // shielded by the battery from the start: nothing gets through until it's silent
  add('ptsub', 300, PT.SUB_D, { tag: 'substation', armored: true }); reserve(300, PT.SUB_D, 80);
  for (const [dx, dd] of [[-96, 30], [-96, -20], [96, 30], [96, -20], [-40, -80], [40, -80]]) { add('xformer', 300 + dx, PT.SUB_D + dd, {}); reserve(300 + dx, PT.SUB_D + dd, 14); }
  PT_BATTERY.forEach(([kind, dx, dd], i) => {
    add(kind, 300 + dx, PT.SUB_D + dd, kind === 'ptlance'
      ? { tag: 'battery', every: [3.6, 4.8], first: 1.2 + i * 0.9 }
      : { tag: 'battery', rot: Math.PI, trot: Math.PI, fireT: 1.5 + i * 0.6 });
    reserve(300 + dx, PT.SUB_D + dd, 24);
  });
  return finish();
}

// a snapped line throws sparks; the cables hang between standing pylons
function drawPtLines(ctx, G) {
  for (const L of G.ptLines) {
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1];
      const ay = groundY(a.d), by = groundY(b.d);
      if (Math.max(ay, by) < -40 || Math.min(ay, by) > H + 40) continue;
      if (a.dead && b.dead) continue;
      ctx.strokeStyle = 'rgba(14,15,13,0.28)'; ctx.lineWidth = 1;
      const cable = (ox, sag) => {
        if (!a.dead && !b.dead) {
          ctx.beginPath(); ctx.moveTo(a.x + ox, ay); ctx.quadraticCurveTo((a.x + b.x) / 2 + ox + sag, (ay + by) / 2, b.x + ox, by); ctx.stroke();
        } else {
          // one end's down: the cable hangs off the standing pylon
          const s = a.dead ? b : a, sy = a.dead ? by : ay, dir = a.dead ? 1 : -1;
          ctx.beginPath(); ctx.moveTo(s.x + ox, sy); ctx.lineTo(s.x + ox + sag * 0.6, sy + dir * 70); ctx.stroke();
        }
      };
      // shadows first, then the cables
      ctx.save(); ctx.translate(6, 8); for (const o of [-6, 0, 6]) cable(o, 8); ctx.restore();
      ctx.strokeStyle = '#2b2c26';
      for (const o of [-6, 0, 6]) cable(o, 8);
      if ((a.dead || b.dead) && chance(0.08)) {
        const s = a.dead ? b : a, sy = a.dead ? by : ay;
        hitSpark(s.x + rand(-6, 6), sy + (a.dead ? 70 : -70), PC.blueHi);
      }
    }
  }
}

// [kind, dx, dd] from the substation: lance towers on the far side (higher
// up the screen), flak guns round the near side and the flanks
const PT_BATTERY = [
  ['ptlance', -128, 150], ['ptlance', 128, 150],
  ['ptflak', -236, 24], ['ptflak', 236, 24], ['ptflak', -152, -112], ['ptflak', 152, -112],
];
const ptBatteryLeft = G => G.ground.filter(o => o.tag === 'battery' && !o.dead);

// the flak guns: one aimed shell at a time, bursting into a ring
function ptFlakFire(o, dt, aim) {
  const p = Game.player;
  o.fireT -= dt;
  if (o.fireT > 0 || Math.abs(angleDiff(o.trot, aim)) > 0.3) return;
  o.fireT = rand(2.8, 3.6) / Game.diff; o.muzzle = 0.1;
  const bx = o.tx + dirX(o.trot) * 16, by = o.ty + dirY(o.trot) * 16;
  flakShell(bx, by, clamp(p.x + p.vx * 0.4, 30, W - 30), p.y, 250, 9);
  Sfx.cannon();
}

// a piece of the battery down; the last takes the shield with it
function ptBatteryHit(o) {
  const G = Game, left = ptBatteryLeft(G).filter(q => q !== o).length;
  if (left > 0) {
    if (!G.flags.ptBattHit) { G.flags.ptBattHit = true; G.later(0.4, () => G.say('tinker', "One down! The shield over the substation just flickered.", 'tip')); }
    return;
  }
  const s = G.ground.find(q => q.kind === 'ptsub' && !q.dead);
  if (s) {
    s.armored = false;
    FX.add({ kind: 'ring', x: s.sx, y: s.sy, size: 40, grow: 120, life: 0.45, alpha: 0.8, layer: 'low', color: PC.blueHi });
  }
  Sfx.zap(); G.shake(6);
  G.later(0.5, () => { if (G.state === 'play' && !G.flags.ptFake) G.say('varga', "The battery's silent and the shield is down, Kestrel. Put that substation in the ground.", 'tip'); });
}

function ptSubDown(o) {
  const G = Game;
  for (let k = 0; k < 6; k++) G.later(k * 0.16, () => explosion(o.sx + rand(-50, 50), o.sy + rand(-34, 34), rand(30, 46), { ground: true }));
  G.shake(14);
  G.later(0.9, () => ptFakeWin(G));
}

// ---------------------------------------------------------------------------
function prototypeScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. The Ulmen power station feeds the Aurora test site on the Tann peninsula. Shut it down and Tann goes dark before we hit it.");
  brief(40, 'sand', "Cooling towers, turbine halls, and the lines north to the main substation. The substation is the one that matters, and it's the one they'll fight for.");
  brief(50, 'tinker', "Station in sight, Lead. Let's turn out the lights.");
  wave(1150, { type: 'cross', left: true, n: 5 });
  wave(1600, { type: 'hover', xs: [180, 420] });
  wave(2100, { type: 'uturn', left: false, n: 5 });
  chat(2500, 'enemy', 'Ulmen to Nordheim: enemy aircraft over the station. Requesting fighters.');
  wave(2800, { type: 'sabre', xs: [200, 400] });
  wave(3350, { type: 'cross', left: false, n: 5 });
  wave(3900, { type: 'hover', xs: [170, 430], drop: 'repair' });
  // a lull over the lines north
  brief(4500, 'sand', "Strange, flying over this place. I helped lay out these lines. I never thought I'd be the one telling you where to cut them.");
  brief(4510, 'tinker', "We'll cut them neatly, Doc.");
  wave(5500, { type: 'sabre', xs: [160, 440] });
  wave(5900, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(6300, { type: 'kite', xs: [200, 400] });
  chat(6600, 'enemy', 'Nordheim to Ulmen: no fighters to spare. Your battery will have to hold them.');
  wave(6800, { type: 'uturn', left: true, n: 6 });
  wave(7300, { type: 'sabre', xs: [180, 420] });
  chat(7450, 'enemy', 'Ulmen battery, they are coming up the lines. Charge the lances. Nothing reaches the substation.');
  wave(7700, { type: 'cross', left: true, n: 5 });
  fn(PT.FINAL, G => ptFinal(G));
  return S.sort((a, b) => a.d - b.d);
}

const PROTOTYPE_OBJECTIVES = [
  { id: 'power', label: 'Knock out the cooling towers and turbine halls', bonus: 300, frac: 0.6 },
  { id: 'pylons', label: 'Cut the lines north', bonus: 300, frac: 0.6 },
  { id: 'battery', label: 'Silence the substation battery', bonus: 300, frac: 1 },
  { id: 'substation', label: 'Destroy the main substation', bonus: 400 },
  { id: 'ace', label: 'Drive off the Aurora Mk1', bonus: 900, hidden: true, total: 1 },
];
const PROTOTYPE_ZONES = [
  [0, 'Ulmen'], [1400, 'Ulmen power station'], [4300, 'The lines north'], [PT.FINAL - 100, 'The main substation'],
];

// The ground stops over the substation, and the battery round it opens up:
// a short boss fight with its own bar (grey until it's all in view and Varga
// has finished). The battery's shield keeps the substation whole until the
// last gun is gone.
function ptFinal(G) {
  if (G.flags.ptFinal || G.flags.ptFake) return;
  G.flags.ptFinal = true;
  G.targetScroll = 0;
  G.ptBattery = true;
  Sfx.alarm(); Sfx.music('prototypeBoss');
  G.showBanner('WARNING', 'The Ulmen battery', 3.2, PC.redHi);
  G.say('varga', "That's the main substation, Kestrel. The battery round it powers a shield over it: silence the battery, then take it down.", 'brief');
  G.engageWhen(() => {
    const go = bossInView(ptBatteryLeft(G)) && !G.briefActive();
    if (go) G.say('tinker', "Lance towers up top, flak on the flanks. Here we go, Lead!", 'tip');
    return go;
  });
  loopWaves(G, [
    { type: 'cross', left: true, n: 4 }, { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'uturn', left: false, n: 4 },
  ], 6, () => G.ptBattery && !G.flags.ptFake && ptBatteryLeft(G).length > 0, 14);
}

// ---------------------------------------------------------------------------
// The win that isn't
// ---------------------------------------------------------------------------
function ptFakeWin(G) {
  if (G.flags.ptFake || G.state !== 'play') return;
  G.flags.ptFake = true; G.ptBattery = false;
  G.bossOn = false;   // the battery's fight is over (a checkpoint can be taken before the real one)
  G.eBullets.length = 0;
  for (const e of G.air) e.fireT = 99;
  // the garrison's done too: it looks every bit like a won sortie
  for (const o of G.ground) if (!o.dead) o.fireT = 99;
  G.targetScroll = 60;
  Sfx.music('victory');
  G.say('varga', "That's the substation gone, and Tann with it. Nice work, Kestrel. Bring it home.", 'brief');
  G.later(1.6, () => { if (!G.flags.bossAt) G.showBanner('MISSION COMPLETE', 'Return to base', 4.5, PC.yellow); });
  // ...and in the middle of it
  G.later(4.2, () => { if (G.state === 'play' && !G.flags.bossAt) G.startBoss(); });
}

function prototypeStartBoss(G) {
  // cut off the closing line, the banner and the music: he's here
  G.radio.queue.length = 0; G.radio.cur = null;
  G.showBanner('WARNING', 'Unknown aircraft, closing fast', 3, PC.redHi);
  G.targetScroll = BOSS_SCROLL;
  const o = G.objectives.find(q => q.id === 'ace');
  if (o && o.hidden) { o.hidden = false; UI.updateObjectives(G); }
  // the pass: in from behind you at full burner, across your nose
  const p = G.player, side = p.x < W / 2 ? 1 : -1;
  const P0 = [W / 2 - side * 260, H + 90], P1 = [p.x + side * 40, p.y - 150], P2 = [W / 2 + side * 340, -90];
  spawnAir('ace', bezPath(P0, P1, P2, 1.3), {
    ai: ptPassAI, draw: mk1Draw, dur: 1.3, invuln: true, trailT: 0, rot: headingOf(P1[0] - P0[0], P1[1] - P0[1]), bank: 0, def: Object.assign({}, AIR_TYPES.ace),
  });
  Sfx.flyby(); G.shake(10);
  G.later(1.4, () => G.say('ace', "Leaving so soon, Kestrel? I promised you something new.", 'brief'));
  G.later(1.5, () => G.say('tinker', "Lead, that's no Shrike! What is that?", 'brief'));
  G.later(1.6, () => G.say('sand', "It's the Aurora Mk1. Lasers, and vectored thrust: it can stop dead in the air. Be careful, Kestrel.", 'brief'));
  // he drops in during Sand's line
  const wait = () => {
    if (G.state !== 'play') return;
    const r = G.radio.cur;
    if ((r && r.who === 'sand') || !G.briefActive()) spawnMk1(G); else G.later(0.2, wait);
  };
  G.later(2.0, wait);
}

function ptPassAI(e, dt) {
  const [nx, ny] = e.path(e.t);
  e.rot = turnToward(e.rot, headingOf(nx - e.x, ny - e.y), 8 * dt);
  e.x = nx; e.y = ny;
  aceTrail(e, dt);
  if (e.t > e.dur) e.dead = true;
}

// ---------------------------------------------------------------------------
// The Aurora Mk1
// ---------------------------------------------------------------------------
function spawnMk1(G) {
  const A = G.ace;
  if (A.duel) return;
  A.duel = spawnAir('ace', () => [W / 2, -70], {
    ai: mk1AI, draw: mk1Draw, duel: true, mk1: true, state: 'enter', invuln: true, st: 0, vx: 0, vy: 170, rot: Math.PI, bank: 0,
    tx: W / 2, ty: 180, wpT: 0, atkT: 1.0, atk: 0, dodgeCD: 0.8, evadeCD: 0, flareCD: 0, burst: 0, burstT: 0,
    strafeT: 0, streamT: 0, dustT: 0, trailT: 0, shadowOff: [12, 20], beam: null, ghosts: [], heat: 0,
    def: Object.assign({}, AIR_TYPES.ace, { r: 19 }),
  });
}

const mk1Eye = e => [e.x + dirX(e.rot) * 30, e.y + dirY(e.rot) * 30];

function mk1AI(e, dt) {
  const G = Game, A = G.ace, p = G.player;
  e.st += dt; e.dodgeCD -= dt; e.evadeCD -= dt; e.wpT -= dt;
  for (const g of e.ghosts) g.t += dt;
  if (e.ghosts.length && e.ghosts[0].t > 0.35) e.ghosts.shift();
  if (e.state === 'retreat') {
    e.vy -= 380 * dt; e.vx *= Math.exp(-2 * dt);
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.rot = turnToward(e.rot, 0, 2.2 * dt);
    e.bank = Math.sin(e.st * 9) * 0.6;
    aceTrail(e, dt);
    if (chance(dt * 20)) smokePuff(e.x - dirX(e.rot) * 18 + rand(-5, 5), e.y - dirY(e.rot) * 18, rand(6, 10), { alpha: 0.6, layer: 'high' });
    if (e.y < -140) e.dead = true;
    return;
  }
  if (e.state === 'enter') {
    aceSteer(e, W / 2, 175, 240, 600, dt);
    if (e.st > 2.4) { e.state = 'fight'; e.st = 0; e.atkT = 0.8; e.invuln = false; }
  } else {
    if (e.beam) mk1Beam(e, dt);
    else {
      mk1SeeLaser(e, dt);
      aceDodge(e);
      if (e.wpT <= 0) {
        acePickSpot(e);
        // hang back and he comes down after you
        if (p.y - e.ty > 340) e.ty = clamp(p.y - rand(230, 320), 110, 380);
      }
      // vectored thrust: quicker to start and stop than the old jet
      aceSteer(e, e.tx, e.ty, e.dash > 0 ? 760 : 300, e.dash > 0 ? 4000 : 1200, dt);
      e.dash = (e.dash || 0) - dt;
      if (e.dash > 0) e.ghosts.push({ x: e.x, y: e.y, rot: e.rot, bank: e.bank, t: 0 });
      e.y = clamp(e.y, 80, 380);
      if (G.state === 'play' && p.alive) mk1Attack(e, dt);
    }
  }
  if (!e.beam || e.beam.st === 'aim' || e.beam.st === 'wind') e.rot = turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, aimFrom(e.x, e.y)), -0.8, 0.8), 3.4 * dt);
  e.bank = lerp(e.bank, clamp(e.vx / 380, -1, 1), 1 - Math.exp(-8 * dt));
  if (e.y > -20) e.entered = true;
  mk1Guns(e, dt);
  aceFlares(e, dt);
  // the station's last sparks and the snow kicked up under the nozzles
  e.dustT -= dt;
  if (e.dustT <= 0 && e.y > 0) {
    e.dustT = 0.05;
    const a = rand(0, TAU), sx = e.x + e.shadowOff[0], sy = e.y + e.shadowOff[1];
    FX.add({ kind: 'smoke', spr: SPR.steam, x: sx + Math.cos(a) * 14, y: sy + Math.sin(a) * 10, vx: Math.cos(a) * 70, vy: Math.sin(a) * 50, drag: 1.5, size: 4, grow: 16, life: 0.6, alpha: 0.22, layer: 'low' });
  }
  if (A.hp / A.max < 0.6 && chance(dt * 8)) smokePuff(e.x - dirX(e.rot) * 18 + rand(-4, 4), e.y - dirY(e.rot) * 18, rand(4, 7), { alpha: 0.4, layer: 'high' });
}

// the old jet's guns, but the nose lens leads you: part of the way to where
// you're going
function mk1Guns(e, dt) {
  if (e.burst <= 0) return;
  e.burstT -= dt;
  if (e.burstT > 0) return;
  e.burst--; e.burstT = 0.11;
  const G = Game, p = G.player;
  if (G.state !== 'play' || !p.alive) return;
  const t = Math.hypot(p.x - e.x, p.y - e.y) / 330;
  const aim = headingOf(p.x + (p.vx || 0) * t * MK1.LEAD - e.x, p.y + (p.vy || 0) * t * MK1.LEAD * 0.5 - e.y);
  const c = Math.cos(e.rot), s = Math.sin(e.rot);
  for (const k of [-1, 1]) eShot(e.x + c * 6 * k, e.y + s * 6 * k, aim + rand(-0.03, 0.03), 330, SPR.bRed, 6, 5);
  Sfx.eshot();
}

// He can see your targeting laser: a railgun's held on him for a moment
// and he vectors out from under it
function mk1SeeLaser(e, dt) {
  const G = Game, p = G.player;
  e.dashCD = (e.dashCD || 0) - dt;
  const on = p.loadout && p.loadout.gun === 'tracker' && p.autoTarget && p.autoTarget.ref === e &&
    Math.abs(angleDiff(p.gunAng, headingOf(e.x - p.x, e.y - (p.y - 34)))) < 0.07;
  e.seenT = on ? (e.seenT || 0) + dt : Math.max(0, (e.seenT || 0) - dt * 2);
  if (e.seenT < 0.3 || e.dashCD > 0) return;
  const dir = e.x < 140 ? 1 : e.x > W - 140 ? -1 : (chance(0.5) ? -1 : 1);
  e.tx = clamp(e.x + dir * rand(140, 190), 60, W - 60); e.ty = clamp(e.y + rand(-40, 40), 100, 330);
  e.wpT = 0.7; e.dash = 0.26; e.dashCD = rand(1.5, 1.9); e.seenT = 0;
  Sfx.woosh(0.4);
}

function mk1Attack(e, dt) {
  const G = Game, A = G.ace;
  e.atkT -= dt;
  if (e.atkT > 0 || e.burst > 0) return;
  e.atkT = (A.rate || (A.hp / A.max < 0.7 ? MK1.RATE2 : MK1.RATE)) / G.diff;
  const pat = A.pattern || MK1_PATTERN, kind = pat[e.atk++ % pat.length], p = G.player;
  if (kind === 'lance') {
    // a lance: the line starts off to one side of you and creeps across
    e.beam = { kind, st: 'aim', t: 0, a: aimFrom(e.x, e.y) + (chance(0.5) ? -1 : 1) * rand(0.45, 0.6) };
    e.vx *= 0.3; e.vy *= 0.3;
    Sfx.lock(0.3);
  } else if (kind === 'sweep') {
    const aim = aimFrom(e.x, e.y), dir = p.x < e.x ? 1 : -1;
    e.beam = { kind, st: 'wind', t: 0, a0: aim - dir * MK1.SWEEP.SPAN, a1: aim + dir * MK1.SWEEP.SPAN };
    e.beam.a = e.beam.a0;
    e.vx *= 0.3; e.vy *= 0.3;
    Sfx.warn();
  } else if (kind === 'plasma') {
    const aim = aimFrom(e.x, e.y);
    for (const k of [-1, 0, 1]) G.ptOrbs.push({ x: e.x + dirX(e.rot) * 22, y: e.y + dirY(e.rot) * 22, vx: dirX(aim + k * 0.38) * MK1.ORB.SPEED, vy: dirY(aim + k * 0.38) * MK1.ORB.SPEED, t: 0 });
    Sfx.zap();
  } else if (kind === 'vector') {
    // thrust vectored hard to one side, then the guns
    const dir = e.x < 140 ? 1 : e.x > W - 140 ? -1 : (chance(0.5) ? -1 : 1);
    e.tx = clamp(e.x + dir * rand(150, 210), 60, W - 60); e.ty = clamp(e.y + rand(-40, 40), 100, 330);
    e.wpT = 0.8; e.dash = 0.28;
    Sfx.woosh(0.5);
    G.later(0.3, () => { if (!e.dead && e.state === 'fight') aceFire(e, 'burst'); });
  } else aceFire(e, kind);
}

// the lance and the sweep: he holds still (well, nearly) while they burn
function mk1Beam(e, dt) {
  const G = Game, p = G.player, b = e.beam, L = MK1.LANCE, S = MK1.SWEEP;
  b.t += dt;
  e.vx *= Math.exp(-6 * dt); e.vy *= Math.exp(-6 * dt);
  e.x += e.vx * dt; e.y += e.vy * dt;
  const [ex, ey] = mk1Eye(e);
  if (b.kind === 'lance') {
    if (b.st === 'aim') {
      b.a = turnToward(b.a, headingOf(p.x - ex, p.y - ey), L.TURN * dt);
      e.rot = b.a;
      if (b.t > L.AIM / G.diff) { b.st = 'lock'; b.t = 0; }
    } else if (b.st === 'lock') {
      if (b.t > L.LOCK) { b.st = 'fire'; b.t = 0; e.once = null; Sfx.beamOn(); }
    } else if (b.st === 'fire') {
      burnLine(e, ex, ey, b.a, L.HW, dt, { dmg: L.DMG, tick: 0.2, wingDmg: 18 });
      if (b.t > L.FIRE) e.beam = null;
    }
  } else {
    if (b.st === 'wind') {
      e.rot = b.a0;
      if (b.t > S.WIND) { b.st = 'fire'; b.t = 0; e.once = null; Sfx.beamOn(); }
    } else {
      const k = clamp(b.t / S.FIRE, 0, 1);
      b.a = lerp(b.a0, b.a1, k); e.rot = b.a;
      burnLine(e, ex, ey, b.a, S.HW, dt, { dmg: S.DMG, tick: 0.2, wingDmg: 18 });
      if (k >= 1) e.beam = null;
    }
  }
}
// (for the test pilot: G.hazards is rebuilt each frame in act4Update, so these go in after it)
function mk1Hazards(G) {
  const e = G.ace && G.ace.duel;
  if (!e || e.dead || !e.beam) return;
  const b = e.beam, [ex, ey] = mk1Eye(e);
  if (b.kind === 'lance') G.hazards.push({ lane: true, x: ex, y: ey, ang: b.a, hw: MK1.LANCE.HW + 14 });
  else G.hazards.push({ sweep: true, x: ex, y: ey, ang: b.a, dir: Math.sign(b.a1 - b.a0), span: Math.abs(b.a1 - b.a) + 0.15 });
}

// plasma orbs: slow, fat, and after a moment they burst into a ring of bolts
function updatePtOrbs(G, dt) {
  for (const o of G.ptOrbs) {
    o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt;
    const p = G.player;
    if (p.alive && G.state === 'play' && dist2(o.x, o.y, p.x, p.y) < 15 * 15) { damagePlayer(p, 10); o.dead = true; explosion(o.x, o.y, 16); continue; }
    if (o.t >= MK1.ORB.SPLIT) {
      o.dead = true;
      const a0 = rand(0, TAU);
      for (let k = 0; k < MK1.ORB.N; k++) eShot(o.x, o.y, a0 + k * TAU / MK1.ORB.N, 180, SPR.bViolet, 6, 5);
      FX.add({ kind: 'ring', x: o.x, y: o.y, size: 6, grow: 40, life: 0.2, alpha: 0.8, layer: 'high', color: PC.violet });
    }
    if (G.state === 'play') G.hazards.push({ x: o.x, y: o.y, r: 30 });
  }
  if (G.ptOrbs.some(o => o.dead)) G.ptOrbs = G.ptOrbs.filter(o => !o.dead);
}

// The Mk1's damage: hits until it's down to a third of its health; then it
// overheats and he breaks off
function mk1Damage(e) {
  const G = Game, A = G.ace;
  if (A.down || !A.duel) return;
  if (!A.half && A.hp <= A.max * 0.7) {
    A.half = true;
    G.say('ace', "Ha! You see what it can do, Kestrel? This is what the Bureau's been building while you burned its cities.", 'talk');
  }
  if (A.hp <= A.max * PT.BREAK) mk1Retreat(e);
}

function mk1Retreat(e) {
  const G = Game, A = G.ace;
  if (e.state === 'retreat' || A.down) return;
  A.down = true; A.hp = A.max * PT.BREAK;
  e.state = 'retreat'; e.st = 0; e.invuln = true; e.beam = null; e.burst = 0; e.vy = Math.min(e.vy, -40);
  for (const b of G.eBullets) if (b.missile) explosion(b.x, b.y, 12);
  G.eBullets.length = 0; G.ptOrbs.length = 0;
  G.objectiveHit('ace');
  G.reward(e.x, e.y, 6000, 800);
  G.say('ace', "...Heat's in the red across the board. All right, Kestrel, you've seen it. It isn't finished yet. When it is, we finish this.", 'brief');
  G.later(1.5, () => G.say('sand', "He's overheating it. The cooling loop never worked at full load. It still doesn't.", 'tip'));
  const done = () => {
    if (G.state !== 'play') return;
    if (G.briefActive() || !e.dead) G.later(0.3, done); else G.onBossKilled();
  };
  G.later(3, done);
}

// the Mk1: forward-swept wings, the lens in its nose, vector nozzles at the
// wing roots, afterimages when it darts
function mk1Draw(ctx, e) {
  const s = SPR.mk1, vtol = e.duel && e.state !== 'retreat';
  for (const g of e.ghosts || []) {
    drawSpr(ctx, s, g.x, g.y, g.rot, 1, 0.35 * (1 - g.t / 0.35), 1 - Math.abs(g.bank || 0) * 0.3, 'white');
  }
  ctx.globalCompositeOperation = 'lighter';
  const f = rand(0.8, 1.15);
  if (!vtol) {
    const tx = e.x - dirX(e.rot) * 32, ty = e.y - dirY(e.rot) * 32;
    ctx.drawImage(SPR.glowC.img, tx - 12 * f, ty - 12 * f, 24 * f, 24 * f);
    ctx.drawImage(SPR.glowW.img, tx - 5, ty - 5, 10, 10);
  } else {
    const c = Math.cos(e.rot), sn = Math.sin(e.rot);
    for (const k of [-1, 1]) {
      const nx = e.x + c * 14 * k, ny = e.y + sn * 14 * k;
      ctx.drawImage(SPR.glowC.img, nx - 10 * f, ny - 10 * f, 20 * f, 20 * f);
    }
  }
  // the lens in the nose glows while a beam's up
  const [ex, ey] = mk1Eye(e), b = e.beam;
  const lens = b ? (b.st === 'fire' ? 1 : 0.4 + 0.5 * clamp(b.t / 0.8, 0, 1)) : 0.25;
  ctx.globalAlpha = lens;
  ctx.drawImage(SPR.glowC.img, ex - 9, ey - 9, 18, 18);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const sx = 1 - Math.abs(e.bank || 0) * 0.3;
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, 1, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.75, sx, 'white');
}

function drawMk1Beams(ctx, G) {
  const A = G.ace, e = A && A.duel;
  if (e && !e.dead && e.beam) {
    const b = e.beam, [ex, ey] = mk1Eye(e);
    if (b.kind === 'lance') {
      if (b.st === 'aim') drawAimLine(ctx, ex, ey, b.a, BEAM_FAR, false, clamp(b.t / 0.4 + 0.3, 0.3, 1));
      else if (b.st === 'lock') drawAimLine(ctx, ex, ey, b.a, BEAM_FAR, true);
      else drawBeam(ctx, ex, ey, b.a, BEAM_FAR, MK1.LANCE.HW, clamp((MK1.LANCE.FIRE - b.t) / 0.1, 0, 1), false);
    } else if (b.st === 'wind') {
      // where the sweep starts, and which way it will run
      drawSweepWarn(ctx, ex, ey, b.a0, b.a1, clamp(b.t / 0.35 + 0.25, 0.25, 1));
    } else {
      drawSweepWarn(ctx, ex, ey, b.a, b.a1, 1, { firing: true });
      drawBeam(ctx, ex, ey, b.a, BEAM_FAR, MK1.SWEEP.HW, 1, false);
    }
  }
  for (const o of G.ptOrbs) {
    const k = o.t / MK1.ORB.SPLIT, r = 7 + 3 * Math.sin(o.t * 30) * k;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 + 0.4 * k;
    ctx.drawImage(SPR.glowW.img, o.x - r * 1.6, o.y - r * 1.6, r * 3.2, r * 3.2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.ptOrb, o.x, o.y, o.t * 6);
  }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function prototypeInit(G) {
  aceInit(G);
  const A = G.ace;
  A.hp = A.max = PT.HP;
  A.full = true; A.onHit = mk1Damage; A.burstN = 6;
  G.ptOrbs = [];
  G.ptLines = [0, 1].map(li => G.ground.filter(o => o.kind === 'ptpylon' && o.line === li).sort((a, b) => a.li - b.li));
  act4Init(G);
  wingInit(G);
}

function prototypeUpdate(G, dt) {
  act4Update(G, dt);
  updatePtOrbs(G, dt);
  mk1Hazards(G);
}

function prototypeJumped(G, d) {
  // past the substation: knock it out and go straight to the fake win
  if (d >= PT.FINAL + 40) {
    G.flags.ptFinal = true; G.targetScroll = 0;
    for (const o of ptBatteryLeft(G)) killGround(o, true, true);
    const s = G.ground.find(o => o.kind === 'ptsub');
    if (s && !s.dead) killGround(s, true, true);
    G.later(0.5, () => ptFakeWin(G));
  }
}

function prototypeBar(G) {
  const e = G.ace && G.ace.duel;
  if (e && !e.dead && e.state !== 'retreat') return ['GYRFALCON  AURORA MK1', (G.ace.hp - G.ace.max * PT.BREAK) / (G.ace.max * (1 - PT.BREAK))];
  if (!G.ptBattery) return null;
  // the battery, then the substation it was guarding
  const parts = G.ground.filter(o => o.tag === 'battery');
  const left = parts.filter(o => !o.dead);
  if (left.length) {
    const max = parts.reduce((t, o) => t + o.def.hp, 0), hp = left.reduce((t, o) => t + Math.max(0, o.hp), 0);
    return ['ULMEN BATTERY', hp / max, `GUNS ${left.length}/${parts.length}`];
  }
  const s = G.ground.find(o => o.kind === 'ptsub' && !o.dead);
  return s ? ['MAIN SUBSTATION', s.hp / s.def.hp] : null;
}

// under everything: the battery's revetments, and the power running from
// each piece of it to the shield over the substation
function prototypeDrawUnder(ctx, G) {
  const s = G.ground.find(o => o.kind === 'ptsub');
  if (!s) return;
  const sy = groundY(s.d);
  if (sy < -300 || sy > H + 300) return;
  for (const o of G.ground) {
    if (o.tag !== 'battery') continue;
    const y = groundY(o.d);
    ctx.fillStyle = '#4a4942'; ctx.beginPath(); ctx.arc(o.x, y, 25, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6f6d64'; ctx.beginPath(); ctx.arc(o.x, y, 21, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(14,15,13,0.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(o.x, y, 25, 0, TAU); ctx.stroke();
    if (o.dead || !s.armored) continue;
    // a conduit to the substation, power pulsing along it toward the shield
    const dx = s.x - o.x, dy = sy - y, len = Math.hypot(dx, dy);
    ctx.strokeStyle = '#2b2c26'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(o.x, y); ctx.lineTo(s.x, sy); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = PC.blueHi; ctx.globalAlpha = G.bossOn ? 0.8 : 0.35;
    for (let u = (G.t * 90) % 28; u < len - 50; u += 28) ctx.fillRect(o.x + dx * u / len - 1.5, y + dy * u / len - 1.5, 3, 3);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// the shield over the substation, while the battery stands
function drawPtShield(ctx, G) {
  const s = G.ground.find(o => o.kind === 'ptsub' && !o.dead);
  if (!s || !s.armored || s.sy < -120 || s.sy > H + 120) return;
  const k = 0.3 + 0.12 * Math.sin(G.t * 3) + (s.flash > 0 ? 0.4 : 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = k * 0.5; ctx.fillStyle = PC.blue;
  ctx.beginPath(); ctx.ellipse(s.sx, s.sy, 84, 66, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = k + 0.25; ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(s.sx, s.sy, 84, 66, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = k; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(s.sx, s.sy, 84, 66, 0, G.t * 1.5, G.t * 1.5 + 1.2); ctx.stroke();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

function prototypeDrawGround(ctx, G) {
  drawPtLines(ctx, G);
  drawPtShield(ctx, G);
}
function prototypeDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawMk1Beams(ctx, G);
}

// --- art ----------------------------------------------------------------------
function drawPtPylonSpr(g) {
  // a lattice pylon from above: the square base, the cross-arm, insulators
  g.strokeStyle = '#2b2c26'; g.lineWidth = 1.4;
  g.strokeRect(-7, -7, 14, 14);
  g.beginPath(); g.moveTo(-7, -7); g.lineTo(7, 7); g.moveTo(7, -7); g.lineTo(-7, 7); g.stroke();
  g.fillStyle = '#4a4942'; g.fillRect(-13, -2, 26, 4);
  g.strokeStyle = '#0e0f0d'; g.lineWidth = 0.6; g.strokeRect(-13, -2, 26, 4);
  g.fillStyle = '#8fb8c9'; for (const x of [-12, 0, 12]) g.fillRect(x - 1, -3, 2, 6);
}
function drawPtSubSpr(g) {
  // the main substation: a fenced concrete yard, three big transformers,
  // busbars running north, the control house
  g.fillStyle = '#5c5d55'; g.fillRect(-64, -46, 128, 92);
  g.strokeStyle = '#2b2c26'; g.lineWidth = 1.2; g.setLineDash([3, 2]); g.strokeRect(-62, -44, 124, 88); g.setLineDash([]);
  g.strokeStyle = '#88867b'; g.lineWidth = 1.2;
  for (const x of [-40, 0, 40]) { g.beginPath(); g.moveTo(x, -44); g.lineTo(x, 10); g.stroke(); }
  g.beginPath(); g.moveTo(-50, -30); g.lineTo(50, -30); g.stroke();
  for (const x of [-40, 0, 40]) {
    g.beginPath(); g.roundRect(x - 13, -4, 26, 30, 3); fillStroke(g, linGrad(g, x - 13, 0, x + 13, 0, ['#383a35', '#717068', '#383a35']), '#0e0f0d', 1);
    g.fillStyle = '#2b2c26'; for (let y = 0; y < 24; y += 4) g.fillRect(x - 15, y, 2, 2), g.fillRect(x + 13, y, 2, 2);
    g.fillStyle = '#8fb8c9'; for (const dx of [-6, 0, 6]) g.fillRect(x + dx - 1, -8, 2, 5);
  }
  g.beginPath(); g.rect(-24, 30, 48, 14); fillStroke(g, '#4a3b2c', '#0e0f0d', 1);
  g.fillStyle = EN_RED; g.fillRect(-24, 42, 48, 2);
}
function drawMk1Spr(g) {
  // the Aurora Mk1: forward-swept wings, a long chined nose with the lens in
  // it, canards, glowing lines along the wings. Gyrfalcon's colours: a
  // crimson spine and bone-white wingtips edged in red.
  const metal = linGrad(g, 0, -10, 0, 26, ['#4a4c46', '#1d1f1b']);
  both(s => {
    // forward-swept wing
    polyS(g, [[5, 6], [27, -4], [31, 0], [30, 6], [7, 20]], s); fillStroke(g, metal, '#0b0c0a');
    polyS(g, [[26, -3.5], [31, 0], [30, 6], [27, 5]], s); fillStroke(g, '#d3cbb4', '#5a2116', 0.6);
    // the energy line along the wing
    g.beginPath(); g.moveTo(8 * s, 12); g.lineTo(25 * s, 1); g.strokeStyle = '#8fb8c9'; g.lineWidth = 1.4; g.stroke();
    // tail planes
    polyS(g, [[4, 20], [15, 27], [15, 31], [4, 29]], s); fillStroke(g, metal, '#0b0c0a');
    // canards
    polyS(g, [[3.4, -20], [12, -14], [12, -12], [3.4, -14]], s); fillStroke(g, metal, '#0b0c0a', 0.6);
    // vector nozzles at the wing roots
    g.beginPath(); g.arc(13 * s, 14, 3.2, 0, TAU); fillStroke(g, '#1b1d1a', '#050605', 0.6);
    g.fillStyle = '#5d8aa0'; g.fillRect(13 * s - 1.2, 12.8, 2.4, 2.4);
  });
  symPath(g, [[0, -38], [2.2, -32], [4.6, -22], [6, -8], [7, 6], [7, 22], [5, 30], [0, 31]]);
  fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#141512', '#3a3c35', '#64665d', '#34362f', '#10110e']), '#050605', 0.9);
  // the chines along the nose
  both(s => { polyS(g, [[2.2, -32], [6.4, -14], [6, -8], [4.6, -22]], s); fillStroke(g, '#25271f', '#050605', 0.4); });
  // the lens
  g.beginPath(); g.arc(0, -33, 2.2, 0, TAU); fillStroke(g, '#8fb8c9', '#050605', 0.5);
  g.fillStyle = '#b8483a'; g.fillRect(-0.9, -27, 1.8, 55);
  canopy(g, 0, -15, 3, 7, ['#8fb8c9', '#2c444c']);
  both(s => { g.beginPath(); g.arc(2.8 * s, 30, 2.2, 0, TAU); fillStroke(g, '#0e0f0d', '#050605', 0.5); });
  // his mark
  both(s => { polyS(g, [[15, 4], [19, 7], [15, 6.6], [11, 7]], s); g.fillStyle = '#ebe2c8'; g.fill(); });
}
function drawPtOrbSpr(g) {
  g.beginPath(); g.arc(0, 0, 6, 0, TAU); fillStroke(g, '#9a7aa6', '#3b2a44', 1);
  g.beginPath(); g.arc(-1.5, -1.5, 2.6, 0, TAU); g.fillStyle = '#ebe2c8'; g.fill();
}
function buildPrototypeSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.ptPylon = P(30, 18, drawPtPylonSpr);
  SPR.ptSub = P(132, 96, drawPtSubSpr);
  SPR.mk1 = P(66, 74, drawMk1Spr);
  SPR.ptOrb = P(16, 16, drawPtOrbSpr);
}
