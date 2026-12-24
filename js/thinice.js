'use strict';
// ---------------------------------------------------------------------------
// Operation Thin Ice (Act IV, mission 22): Lake Vessa froze a metre thick
// this winter, and the Directorate never mined it. The 2nd Armored crosses
// it to come at the Nordmark line from behind, with Holm's tanks leading.
//
// The ice: shore batteries lay shells on the column (two put a tank through
// the ice); your bombs, rockets and napalm break it under their armor coming
// the other way (guns don't), and anything over a hole goes through, however
// thick its plate. A tank going through takes the ice round it with it, so a
// bunched pack goes down together, and tanks drive into open water ahead. In a lull
// mid-lake Varga passes on the news from the south: Greywater has fallen.
// Boss: the Narwhal, an under-ice boat out of the Vessa yards. Its shadow
// moves under the ice; it breaks up through it to fire, then dives. It can
// only be hurt while it's up. Its bow tubes go for the halted column.
// ---------------------------------------------------------------------------

const TI = {
  COLUMN: 600, ICE: 1500, BATT0: 2200, NEWS: 6350, ISLES: 7700, NARROWS: 10700,
  BOSS: 14200,
  TANK_HP: 100, TRUCK_HP: 70,
  NW_HP: 2000, GUN_HP: 330, VLS_HP: 300,
};
TI.HOLD = TI.BOSS + 350;        // where the column's lead halts for the fight (screen y ≈ 540)
TI.BASIN = TI.BOSS + 560;       // the Narwhal's basin (screen y ≈ 320)
TI.GEN_END = TI.BOSS + 1700;
const TI_STOPS = [[-1e9, [90, 92, 90]], [TI.ISLES, [86, 90, 92]], [TI.NARROWS, [84, 88, 92]], [1e9, [80, 84, 90]]];
const TI_LAKES = [
  { x: 300, d: 4300, rx: 205, ry: 3000 },
  { x: 300, d: 8900, rx: 222, ry: 2400, isl: [{ x: 172, d: 8500, rx: 54, ry: 118 }, { x: 430, d: 9420, rx: 62, ry: 104 }] },
  { x: 300, d: 12500, rx: 200, ry: 2200 },
  { x: 300, d: TI.BOSS + 700, rx: 228, ry: 1150 },
];
// the column's track across the ice
const tiColX = d => 300 + 46 * Math.sin(d / 1400);

// the shore batteries and the lances: fixed, so the shore makes room for them
const TI_BATS = [[55, 2300], [548, 3400], [52, 4500], [550, 5700], [40, 9000], [538, 10200], [85, 10900], [530, 11700], [48, 12750], [520, 13600]];
const TI_LANCES = [[180, 8530], [425, 9420], [530, 11950], [64, 13050]];

function generateThinIce(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x7e1ce022, stops: TI_STOPS, end: TI.GEN_END, shade: shadeThinIce, paint: paintThinIce,
    road: { fn: tiColX, to: 1500 }, lakes: TI_LAKES,
    cover: d => 0.8 + 0.1 * smooth(TI.NARROWS, TI.BOSS, d), wood: d => 0.5 + 0.16 * smooth(1300, 2400, d),
  }), { prop, patch, link } = T, ice = (x, d) => m.depth(x, d);
  // the road runs down a ramp onto the ice
  let ramp = 1000; while (ramp < 2000 && ice(tiColX(ramp), ramp) < 6) ramp += 4;
  m.road1 = m.roads[0].d1 = ramp + 26;
  for (const [x, d] of TI_BATS) m.keep(x, d, 38);
  for (const [x, d] of TI_LANCES) m.keep(x, d, 30);

  // ---- Vessa: the village on the south shore, its jetties frozen in ----
  patch('gravel', 160, 440, 190, 380, { c: 16, n: 12 });
  for (const [k, v, x, d, w, l] of [['tent', 2, 190, 240, 14, 24], ['tent', 0, 190, 300, 14, 14], ['tent', 0, 190, 340, 14, 14], ['bowser', 1, 250, 330, 6, 14], ['bowser', 0, 228, 330, 6, 14], ['crates', 3, 236, 230, 10, 10], ['lorry', 1, 392, 250, 6, 13], ['lorry', 3, 412, 252, 6, 13], ['lorry', 0, 432, 250, 6, 13], ['crates', 6, 400, 340, 10, 10], ['fuel', 0, 0, 0, 0, 0]]) if (KIT[k]) T.build(k, v, 0, x, d, w, l, -4);
  northVillage(m, R, T, { v0: 440, v1: ramp - 150, kinds: ['cabin', 'cabin', 'chalet'], vs: [0, 11], church: { s: -1, v: 700 } });
  for (const x of [96, 160, 420, 486]) {
    let e = ramp - 200; while (e < 2200 && ice(x, e) < 0) e += 4; if (ice(x, e + 90) < 20) continue;
    if (T.isFree(x, e + 26, 14)) { prop('pier', 76, 0, x, e + 24, 14); T.solid(x, e + 50, 14); if (T.isFree(x - 32, e - 26, 18)) prop('fishshed', R.int(0, 5), 0, x - 30, e - 24, 22); prop('trawler', R.int(0, 3), R.range(-0.2, 0.2), x + 20, e + 34 + R.range(-6, 10), 16); }
  }
  for (let i = 0; i < 6; i++) { const x = R.range(60, 540), d = ramp - R.range(20, 90); if (m.open(x, d, 9)) prop(R.pick(['skiff', 'dryrack', 'skiff']), R.int(0, 3), R.range(-0.4, 0.4), x, d, 11); }

  // ---- out on the ice: fishermen's huts, and slabs shoved up where sheets have met ----
  for (const [x, d] of [[150, 1880], [462, 2150], [448, 3050], [140, 3560], [458, 4560], [150, 5180], [450, 6560], [140, 7400], [462, 8060], [150, 9900], [440, 10560], [448, 12250], [156, 12120], [140, 13900]]) for (let k = 0, n = R.int(2, 5); k < n; k++) { const px = x + R.range(-36, 36), pd = d + R.range(-60, 60); if (ice(px, pd) > 26 && T.isFree(px, pd, 15) && Math.abs(px - 300) > 108) prop('icehut', R.int(0, 9), R.range(-0.4, 0.4), px, pd, 13); }
  for (let d = 2000; d < TI.GEN_END; d += R.range(330, 620)) { const s = R.pick([-1, 1]), t = R.range(-0.5, 0.5); for (let q = 0; q < 200; q += R.range(18, 30)) { const x = 300 + s * (236 - q), D = d + q * t + R.range(-6, 6); if (Math.abs(x - 300) < 112) break; if (ice(x, D) > 6 && T.isFree(x, D, 14)) m.props.push({ k: 'icepile', v: R.int(0, 11), a: 0, x, d: D }); } }
  iceCracks(m, R, ramp + 120, TI.GEN_END, [70, 150]);

  // ---- the shores: cabins with a boat pulled up, crags, firs down to the ice ----
  for (let d = 2700; d < 13400; d += R.range(420, 760)) { const s = R.pick([-1, 1]); let x = 300 + s * 130; while (Math.abs(x - 300) < 262 && ice(x, d) > -30) x += s * 4; if (x < 24 || x > W - 24 || !m.open(x, d, 20)) continue; prop('cabin', R.int(0, 11), R.pick([0, Math.PI / 2]), x, d, 22); if (m.open(x - s * 6, d - 34, 9)) prop('skiff', R.int(0, 2), R.range(-0.5, 0.5), x - s * 6, d - 32, 10); if (m.open(x, d + 34, 10)) prop('logs', R.int(0, 3), 0, x, d + 34, 10); }
  northCrags(m, R, T, 1700, TI.ISLES, [260, 460], [20, 34], 60); northCrags(m, R, T, TI.ISLES, TI.GEN_END, [130, 260], [24, 46], 70);
  northCrags(m, R, T, 60, 1300, [260, 420], [26, 44], 110);
  northWoods(m, R, T, -20, TI.GEN_END, { white: 0.88, mix: 0.05, rocks: [16, 40] });
  // firs on the islands, round the guns
  for (const L of m.lakes) for (const I of L.isl) for (let i = 0; i < 70; i++) { const a = R() * TAU, k = Math.sqrt(R()), x = I.x + Math.cos(a) * I.rx * k, d = I.d + Math.sin(a) * I.ry * k; if (lakeDepth(I, x, d) > 9 && T.isFree(x, d, 7)) m.props.push({ k: 'pine', r: R.range(6, 9.5), v: R.int(0, 3), m: 'pineSnow', x, d }); }
  return northDone(m, T, { road: () => 1e4 });
}
function* shadeThinIce(c) { yield* northShade(c, { water: 'ice', relief: { max: 50 } }); }
function paintThinIce(g, c) {
  const { m, d0, d1 } = c;
  drawIceCracks(g, c);
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 60);
  // ski and sledge tracks out to the huts
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(98,124,132,0.6)';
  for (const p of m.props) if (p.k === 'icehut' && c.near(p.d, 160)) { const s = p.x < 300 ? -1 : 1; for (const o of [0, 4]) { g.beginPath(); g.moveTo(p.x + o, -p.d + 12); g.quadraticCurveTo(p.x + s * 20, -p.d + 60, p.x + s * 90 + o, -p.d + 84 + o); g.stroke(); } }
  return g2 => Kit.paint(g2, m.props, d0, d1, 150);
}

// ---------------------------------------------------------------------------
// The ice
// ---------------------------------------------------------------------------
const tiOnIce = o => Game.map.inLake(o.x, o.d);

// A hole: dark water inside a broken rim, with slush round it and plates of
// ice floating in it. Its shape is kept (offsets from its centre), and all
// the holes are drawn together each frame, layer by layer, so where two
// overlap they open into one stretch of water instead of rims over water.
function tiMakeHole(x, d, rx, ry, seed = Math.random() * 1e9) {
  const R = makeRng(seed | 0), pts = [], plates = [], cracks = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU, k = R.range(0.82, 1.12);
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k]);
  }
  for (let i = 0; i < Math.max(2, (rx * ry) / 260); i++) {
    const a = R() * TAU, u = R.range(0.1, 0.7), s = R.range(3, 7);
    plates.push({ x: Math.cos(a) * rx * u, y: Math.sin(a) * ry * u, s, c: R() < 0.5 ? '#9fb4b9' : '#c9d3d2' });
  }
  for (let i = 0; i < 6; i++) {
    const a = R() * TAU, L = [];
    let cx = Math.cos(a) * rx * 1.05, cy = Math.sin(a) * ry * 1.05, h = a;
    L.push([cx, cy]);
    for (let s = 0; s < 3; s++) { h += R.range(-0.5, 0.5); cx += Math.cos(h) * R.range(6, 14); cy += Math.sin(h) * R.range(6, 14); L.push([cx, cy]); }
    cracks.push(L);
  }
  return { x, d, rx, ry, pts, plates, cracks };
}

function drawTiHoles(ctx, G) {
  const I = G.tiIce;
  if (!I || !I.holes.length) return;
  const vis = [];
  for (const h of I.holes) { const y = groundY(h.d); if (y > -h.ry * 1.3 - 50 && y < H + h.ry * 1.3 + 50) vis.push([h, y]); }
  if (!vis.length) return;
  // cracks out across the ice (water drawn later covers any that run into a hole)
  ctx.strokeStyle = 'rgba(40,62,72,0.6)'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const [h, y] of vis) for (const L of h.cracks) L.forEach(([px, py], i) => (i ? ctx.lineTo(h.x + px, y + py) : ctx.moveTo(h.x + px, y + py)));
  ctx.stroke();
  // each layer is one path of every hole, filled once: overlaps merge
  const layer = (grow, fill) => {
    ctx.beginPath();
    for (const [h, y] of vis) {
      h.pts.forEach(([px, py], i) => (i ? ctx.lineTo(h.x + px * grow, y + py * grow) : ctx.moveTo(h.x + px * grow, y + py * grow)));
      ctx.closePath();
    }
    ctx.fillStyle = fill; ctx.fill();
  };
  layer(1.18, 'rgba(214,222,220,0.55)');   // churned snow round it
  layer(1.0, '#5c7680');                    // the broken edge
  layer(0.9, '#14222a');                    // open water
  layer(0.6, 'rgba(46,72,84,0.7)');
  for (const [h, y] of vis) {
    for (const q of h.plates) {
      const px = h.x + q.x, py = y + q.y, s = q.s;
      ctx.fillStyle = q.c;
      ctx.beginPath(); ctx.moveTo(px - s, py - s * 0.4); ctx.lineTo(px + s * 0.6, py - s * 0.7); ctx.lineTo(px + s, py + s * 0.5); ctx.lineTo(px - s * 0.4, py + s * 0.6); ctx.closePath(); ctx.fill();
    }
  }
  // the Narwhal's oil, on the water where it went down
  if (I.slick) decalSlick(60)(ctx, I.slick.x, groundY(I.slick.d));
}
// cracks where a shell landed close
function decalIceCrack(r, seed = Math.random() * 1e9) {
  return (g, x, y) => {
    const R = makeRng(seed | 0);
    g.strokeStyle = 'rgba(36,58,68,0.65)'; g.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) {
      let cx = x, cy = y, h = R() * TAU;
      g.beginPath(); g.moveTo(cx, cy);
      for (let s = 0; s < 4; s++) { h += R.range(-0.6, 0.6); cx += Math.cos(h) * r * R.range(0.15, 0.35); cy += Math.sin(h) * r * R.range(0.15, 0.35); g.lineTo(cx, cy); }
      g.stroke();
    }
    g.fillStyle = 'rgba(214,222,220,0.5)'; g.beginPath(); g.arc(x, y, r * 0.25, 0, TAU); g.fill();
  };
}

const TI_CHAIN = 40;   // the ice a tank takes with it as it goes through

// is ground unit o over the hole h?
const tiOver = (o, h) => {
  const r = (o.def.r || 14) * 0.4, nx = (o.x - h.x) / (h.rx + r), nd = (o.d - h.d) / (h.ry + r);
  return nx * nx + nd * nd < 1;
};

// Break the ice at (x, d): rx/ry its size. Anything of theirs over it goes
// through. (quiet: no spray, for one of ours settling into its own hole)
function tiHole(x, d, rx, ry = rx, quiet = false) {
  const G = Game, I = G.tiIce;
  if (!I) return;
  I.holes.push(tiMakeHole(x, d, rx, ry));
  const sy = groundY(d);
  if (!quiet) {
    for (let k = 0; k < Math.min(14, 4 + (rx * ry) / 300); k++) {
      const a = rand(0, TAU), u = rand(0.2, 1);
      FX.add({ kind: 'smoke', spr: SPR.steam, x: x + Math.cos(a) * rx * u, y: sy + Math.sin(a) * ry * u, vx: Math.cos(a) * rand(10, 40), vy: Math.sin(a) * rand(10, 40) - 20, size: rand(6, 12), grow: 14, life: rand(0.7, 1.3), alpha: 0.6, ground: true, layer: 'low' });
    }
  }
  for (const o of G.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || o.deck || isBossPart(o) || o.def.rect || !tiOnIce(o)) continue;
    if (tiOver(o, { x, d, rx, ry })) tiSink(o);
  }
}

// a hole where we don't mind one: kept clear of the column and the ice it's
// about to drive onto (only cracks if it's right there) and off the Narwhal
function tiBreak(G, x, d, hr) {
  const C = G.tiCol;
  if (C) {
    let near = Infinity;
    const ahead = C.halted ? 0 : 90;
    for (const e of C.list) if (!e.dead) near = Math.min(near, Math.hypot(e.x - x, e.d + clamp(d - e.d, 0, ahead) - d));
    if (near - 30 < Math.min(hr, 30)) { Terrain.decal(x, d, hr + 10, decalIceCrack(hr)); return; }
    hr = Math.min(hr, near - 30);
  }
  if (G.narwhal && G.narwhal.ns !== 'wait' && G.narwhal.ns !== 'wreck' && Math.hypot(G.narwhal.x - x, G.narwhal.d - d) < hr + 40) return;
  tiHole(x, d, hr);
}

// through the ice: it counts as a kill, and as one for the ice
function tiSink(o) {
  const G = Game;
  G.reward(o.sx, o.sy, o.def.score, o.def.credits);
  G.stats.groundKills++;
  Codex.kill(o.kind);
  if (o.tag) G.objectiveHit(o.tag);
  G.objectiveHit('sunk');
  o.sinking = 2.6; o.iceSunk = true;
  scorePop(o.sx, o.sy - 22, 'THROUGH THE ICE', PC.blueHi);
  for (let k = 0; k < 6; k++) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx + rand(-10, 10), y: o.sy + rand(-10, 10), vy: -rand(10, 30), size: rand(5, 9), grow: 10, life: rand(0.8, 1.4), alpha: 0.55, ground: true, layer: 'low' });
  if (!G.flags.tiSunk) { G.flags.tiSunk = true; G.later(0.6, () => G.say('tinker', "Ha! Straight through! Do that again, Lead!", 'tip')); }
  // it takes the ice round it down too: the next tank over goes after it
  const x = o.x, d = o.d;
  G.later(0.2, () => { if (G.tiIce) tiBreak(G, x, d, TI_CHAIN); });
}

// your bombs, rockets, napalm and the like: a hole a little over half the
// blast, never smaller than a tank and its neighbours, unless something of
// ours is right there (then just cracks). It opens before the blast lands,
// so a tank over it goes through rather than blowing up.
function thinIceBlast(G, x, y, r) {
  const I = G.tiIce;
  if (!I) return;
  const d = G.rcam + H - y;
  if (!G.map.inLake(x, d, -6)) return;
  tiBreak(G, x, d, clamp(r * 0.55, 34, 110));
}

// ---------------------------------------------------------------------------
// Their armor on the ice: it drives south to meet the column
// ---------------------------------------------------------------------------
function tiDrive(o, dt) {
  if (o.sy > -30 && !o.stopped) {
    o.d -= (o.vd || 20) * dt; o.sy = groundY(o.d);
    // straight into open water
    const I = Game.tiIce;
    if (I && I.holes.some(h => tiOver(o, h))) { tiSink(o); return false; }
    o.rot = turnToward(o.rot, Math.PI, 2 * dt);
    if (chance(dt * 5)) FX.add({ kind: 'smoke', x: o.sx - dirX(o.rot) * 16, y: o.sy - dirY(o.rot) * 16, size: 3, grow: 10, life: 0.8, alpha: 0.25, ground: true, layer: 'ground' });
  }
  return true;
}
const TI_DRV = {};
for (const k of ['tank', 'htank', 'wtank']) TI_DRV[k] = Object.assign({}, GROUND_TYPES[k], { update: tiDrive });

// ---------------------------------------------------------------------------
// Shore batteries: casemates on both banks that range on the column (two
// shells to put a vehicle through), and loose a little flak at you between
// ---------------------------------------------------------------------------
GROUND_TYPES.tibat = { spr: 'tiBattery', hp: 130, rect: [20, 17], score: 1300, credits: 260, size: 32, sh: 4, update: updateTiBattery, draw: drawTiBattery };

function updateTiBattery(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (!o.init) { o.init = true; o.trot = o.sx < W / 2 ? Math.PI * 0.75 : Math.PI * 1.25; o.layT = rand(1.4, 2.4); o.flakT = rand(2, 3); }
  const busy = o.laid && !o.laid.done && friendAlive(o.laidOn);
  if (busy) o.trot = turnToward(o.trot, headingOf(o.laidOn.x - o.sx, o.laidOn.y - o.sy), 1.4 * dt);
  if (G.state !== 'play' || !p.alive || o.sy < 40 || o.sy > 470) return false;
  if (!busy) {
    o.layT -= dt;
    if (o.layT <= 0) {
      const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] });
      if (t && (t.tag === 'column' || t.tag === 'fleet') && !t.halted) {
        o.laid = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.0, dur: 3.8 }); o.laidOn = t;
        if (!G.flags.tiBat) { G.flags.tiBat = true; if (t.tag === 'column') G.say('holm', "Battery on the shore is ranging on us! Kestrel, silence it!", 'tip'); else G.say('brask', "Shore battery ranging on us, Kestrel! Silence it!", 'tip'); }
      }
      o.layT = rand(6.0, 7.5) / G.diff;
    }
  }
  o.flakT -= dt;
  if (o.flakT <= 0 && p.y > o.sy + 60) {
    o.flakT = rand(2.6, 3.4) / G.diff;
    eFan(o.sx, o.sy, aimFrom(o.sx, o.sy), 3, 0.34, 200, SPR.bOrange, 6);
    Sfx.eshot();
  }
  return false;
}
function drawTiBattery(ctx, o) {
  drawSpr(ctx, SPR.tiBatGun, o.sx, o.sy - 2, o.trot);
  if (o.flash > 0) drawSpr(ctx, SPR.tiBatGun, o.sx, o.sy - 2, o.trot, 1, 0.6, 1, 'white');
  if (o.muzzle > 0) {
    const mx = o.sx + dirX(o.trot) * 30, my = o.sy - 2 + dirY(o.trot) * 30;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, mx - 11, my - 11, 22, 22);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
function placeThinIce(m, seed) {
  const R = makeRng(seed ^ 0x7e1cee22);
  const { add, reserve, digIn, finish } = groundPlacer(m), fix = (x, d, r) => { reserve(x, d, r); m.clearSoft(x, d, r); };
  const guns = L => L.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-14, 14), opts || {}));
  const bat = (x, d) => { add('tibat', x, d, { tag: 'batteries', rot: 0 }); fix(x, d, 34); };
  // a pack of armor out on the ice, driving south (bunched: one good bomb
  // takes several)
  const pack = (x, d, kinds, vd = 20) => kinds.forEach((k, i) => add(k, x + ((i % 3) - 1) * 34, d + Math.floor(i / 3) * 40, { def: TI_DRV[k], vd, rot: Math.PI, trot: Math.PI, tag: k === 'wtank' ? 'wards' : undefined }));
  const lance = (x, d, col) => { add('lance', x, d, { tag: 'lances', colAim: col }); fix(x, d, 26); };

  // (nothing that fires comes into view while the opening briefs play, or
  // from 6300 to 8450 while Varga's news comes in)
  // --- the south shore and onto the ice
  guns([['aa', 90, 2200], ['flak', 520, 2400]]);
  bat(55, 2300);
  pack(300, 2900, ['tank', 'tank', 'tank']);
  guns([['sam', 540, 2650], ['aa', 60, 3100]]);
  bat(548, 3400);
  pack(240, 3800, ['htank', 'tank', 'htank'], 18);
  guns([['flak', 55, 3950], ['aa', 545, 4200]]);
  bat(52, 4500);
  pack(360, 4900, ['tank', 'wtank', 'tank', 'tank', 'htank', 'tank'], 22);
  guns([['sam', 548, 5150], ['flak', 56, 5400]]);
  bat(550, 5700);
  pack(260, 6050, ['htank', 'htank', 'wtank'], 18);
  guns([['aa', 54, 6200]]);
  // --- the islands
  guns([['flak', 172, 8460], ['aa', 166, 8600], ['sam', 430, 9345], ['flak', 438, 9500]]);
  lance(180, 8530, true);
  lance(425, 9420, true);
  pack(300, 8650, ['tank', 'tank', 'htank', 'tank', 'tank', 'tank'], 22);
  bat(40, 9000);
  pack(320, 9900, ['wtank', 'htank', 'wtank'], 18);
  bat(538, 10200);
  guns([['aa', 70, 10350]]);
  // --- the narrows
  bat(85, 10900);
  guns([['flak', 520, 11050], ['sam', 80, 11300]]);
  pack(300, 11400, ['htank', 'tank', 'htank', 'tank', 'wtank', 'tank'], 22);
  bat(530, 11700);
  lance(530, 11950, true);
  guns([['aa', 85, 12150], ['flak', 515, 12400]]);
  pack(280, 12600, ['wtank', 'wtank', 'htank'], 18);
  bat(48, 12750);
  lance(64, 13050, true);
  guns([['sam', 515, 13200], ['flak', 90, 13450]]);
  pack(320, 13350, ['tank', 'htank', 'tank', 'htank', 'tank', 'tank'], 22);
  bat(520, 13600);

  // --- the Narwhal: deep under the basin until its fight
  const hull = add('narwhal', 300, TI.BASIN, { tag: 'boss', deck: true, armored: true, ns: 'wait', face: 1, rise: 0, srot: 0, nt: 0, vlsT: 0, tubeT: 0 });
  const part = (kind, oy) => add(kind, 300, TI.BASIN + oy, { deck: true, armored: true, hull, oy, trot: Math.PI, fireT: rand(1, 2) });
  hull.guns = [part('nwgun', 68), part('nwgun', -62)];
  hull.vls = part('nwvls', -10);
  const out = finish();
  // the hull goes last, so rounds find its guns before its deck
  out.splice(out.indexOf(hull), 1); out.push(hull);
  return out;
}

// ---------------------------------------------------------------------------
function thinIceScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Lake Vessa froze a metre thick this winter, and the Directorate never mined it. The 2nd Armored is going across this morning to take the Nordmark line from behind.");
  brief(40, 'holm', "Holm, leading them over. Kestrel, it's the shore batteries that worry me. Out on the ice, two shells is all it takes to put a tank through. Keep them off us.");
  fn(TI.COLUMN, G => tiSpawnColumn(G));
  wave(1150, { type: 'cross', left: true, n: 5 });
  wave(1500, { type: 'hover', xs: [170, 430], drop: 'repair' });
  brief(1700, 'tinker', "Lead, if their tanks come out on the ice, guns won't crack it. A bomb or rockets will. Hit one of their packs and the whole lot goes under, and any that drive into the hole follow."); 
  wave(1950, { type: 'sabre', xs: [180, 420] });
  wave(2500, { type: 'uturn', left: false, n: 6 });
  wave(2900, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  chat(3150, 'enemy', 'Vessa shore to Nordheim: Republic armor on the lake! A whole division, on the ice!');
  wave(3300, { type: 'kite', xs: [200, 400] });
  wave(3650, { type: 'cross', left: false, n: 6 });
  wave(4000, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(4300, { type: 'sabre', xs: [150, 300, 450] });
  wave(4650, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(4950, { type: 'transport', x: 160, drop: 'ammoSpecial', escorts: true });
  wave(5250, { type: 'vulture', xs: [300] });
  chat(5450, 'enemy', 'Nordheim to Vessa shore: hold them on the ice. Break it under them if you have to.');
  wave(5600, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [160, 300, 440] });
  wave(5950, { type: 'uturn', left: true, n: 6 });

  // news from the south (a lull)
  brief(TI.NEWS, 'varga', "Kestrel, Varga. News from the south: Greywater fell last night. Gyrfalcon's wing led them in.");
  brief(TI.NEWS + 10, 'tinker', "Greywater. We took that field back twice, Major.");
  brief(TI.NEWS + 20, 'varga', "We'll take it a third time. Command's holding to the plan: everything he flies is built up here. Get the 2nd Armored across."); 

  // the islands
  wave(7900, { type: 'sabre', xs: [180, 420] });
  fn(8150, G => G.say('holm', "Lasers on those islands! They're turning on the column!", 'tip'));
  wave(8250, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8550, { type: 'cross', left: true, n: 6 });
  wave(8850, { type: 'kite', xs: [160, 440] });
  wave(9150, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  wave(9500, { type: 'transport', x: 440, drop: 'credits', escorts: true });
  wave(9800, { type: 'uturn', left: false, n: 6 });
  fn(10050, G => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] }); if (t) strikeBomber('raven', t, { dmg: STRIKE_KILL, speed: 135, air: { hp: 80 } }); });
  wave(10350, { type: 'sabre', xs: [150, 300, 450], missile: true });

  // the narrows
  wave(10800, { type: 'cross', left: false, n: 6 });
  wave(11150, { type: 'kite', xs: [200, 400] });
  wave(11450, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(11750, { type: 'strike', kind: 'run', plane: 'hornet' });
  wave(12050, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(12300, { type: 'sabre', xs: [180, 420] });
  wave(12650, { type: 'kite', xs: [150, 300, 450], gap: 0.8 });
  fn(12900, G => { const t = pickStrikeTarget(W / 2, 0, { kinds: ['escort'] }); if (t) strikeBomber('raven', t, { dmg: STRIKE_KILL, speed: 135, air: { hp: 80 } }); });
  wave(13200, { type: 'uturn', left: true, n: 6 });
  chat(13450, 'enemy', 'Vessa yard to Narwhal. The Republic column is on the north basin. Go up and engage.');
  chat(13900, 'enemy', 'Narwhal acknowledges. Going up.');
  S.push({ d: TI.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const THINICE_OBJECTIVES = [
  { id: 'column', label: 'Get the 2nd Armored across', bonus: 500, protect: true, total: 6, need: 4, hud: 'COLUMN' },
  { id: 'batteries', label: 'Silence the shore batteries', bonus: 400, frac: 0.7 },
  { id: 'sunk', label: 'Bomb 8 of their tanks through the ice', bonus: 350, total: 8, need: 8 },
];
const THINICE_ZONES = [
  [0, 'The south shore'], [TI.ICE, 'Lake Vessa'], [TI.ISLES, 'The Vessa islands'], [TI.NARROWS, 'The narrows'], [TI.BOSS - 100, 'The north basin'],
];

// ---------------------------------------------------------------------------
// Holm's column: six vehicles in two files. It drives up the ice holding the
// lower middle of your screen, steering round holes, and halts for the fight.
// ---------------------------------------------------------------------------
const TI_ORDER = ['rtank', 'rtank', 'rtruck', 'rtank', 'rtruck', 'rtank'];

function tiSpawnColumn(G) {
  if (G.tiCol) return;
  const C = G.tiCol = { anchor: G.rcam - 80, v: SCROLL_SPEED, halted: false, list: [] };
  TI_ORDER.forEach((k, i) => {
    const hp = k === 'rtank' ? TI.TANK_HP : TI.TRUCK_HP, lane = i % 2 ? 30 : -30;
    const e = {
      escort: true, conv: true, kind: k, tag: 'column', hp, max: hp, i, lastHp: hp,
      offD: -Math.floor(i / 2) * 64 - (i % 2) * 30, lane0: lane, lane,
      x: 300, y: H + 60, sx: 300, sy: H + 60, d: C.anchor, rot: 0, aim: 0, lift: 0, t: 0, flash: 0, smokeT: 0,
      dead: false, leaving: false, beamR: 14, spr: k, update: updateTiVehicle, draw: drawTiVehicle,
    };
    C.list.push(e); G.escorts.push(e);
  });
  const look = () => {
    if (G.state !== 'play') return;
    if (G.briefActive()) { G.later(0.4, look); return; }
    G.say('tinker', "There's the 2nd Armored, Lead, coming down onto the ice behind us. Holm's tanks have the lead.", 'talk');
  };
  G.later(2, look);
}

function updateTiColumn(G, dt) {
  const C = G.tiCol;
  if (!C || C.halted) return;
  const midY = groundY(C.anchor - 96);
  const want = clamp(G.scroll + (midY - 600) * 0.6, 0, 150);
  C.v = approach(C.v, want, 60, dt);
  C.anchor += C.v * dt;
  if (C.anchor >= TI.HOLD) {
    C.anchor = TI.HOLD; C.halted = true;
    for (const e of C.list) e.halted = true;
  }
}

// how hard a vehicle of the column takes up a sideways drift of v px/s
const tiLaneAcc = v => (v > 90 ? v * 3 : Math.max(24, v * 1.6));

// How badly vehicle e would run into open water if it drifted from its lane
// toward lane L at v px/s: for each hole ahead, how far inside its margin it
// would be by the time it reaches the hole's near edge (getting up to speed
// first). Near holes count for far more than distant ones, which it can
// still weave round later.
function tiLaneOver(e, L, v, holes, sp, tcap = Infinity, margin = 22) {
  let pen = 0;
  const move = L - e.lane, s = Math.sign(move), m = Math.abs(move), a = tiLaneAcc(v), tu = v / a;
  for (const h of holes) {
    const t = (h.d - h.ry - 16 - e.d) / sp;
    if (t <= 0 || t > tcap) continue;   // alongside it already: nothing to choose
    const went = t < tu ? 0.5 * a * t * t : v * t - 0.5 * v * tu;
    const x = tiColX(h.d) + e.lane + s * Math.min(m, went);
    const over = h.rx + margin - Math.abs(x - h.x);
    if (over > 0) pen += over * 50 * clamp(1.6 - t / 2.5, 0.2, 1);
  }
  return pen;
}

// Pick the lane to drift to: clear of every hole ahead at the slowest drift
// that gets there in time, near where it is now and its place in the file.
// (Moving costs less than being out of place, so it eases home once clear.)
// blocked: even that runs into water in the next second or so (a hole opened
// just in front, like the wreck of the vehicle ahead): time to brake.
function tiPlanLane(e, G, C, I) {
  // halted: nowhere to steer for. Back to its own place if that's solid ice.
  if (C.halted) {
    const x = tiColX(e.d) + e.lane0, wet = I.holes.some(h => { const nx = (x - h.x) / (h.rx + 14), nd = (e.d - h.d) / (h.ry + 14); return nx * nx + nd * nd < 1; });
    return { lane: wet ? e.lane : e.lane0, v: 18, blocked: false };
  }
  const holes = I.holes.filter(h => { const dd = h.d - e.d; return dd > -h.ry - 20 && dd < 420; });
  if (!holes.length) return { lane: e.lane0, v: 18, blocked: false };
  // the vehicle alongside in the other file: don't drift into its lane
  // unless the only other way is through open water
  const beside = C.list.filter(q => q !== e && !q.dead && Math.abs(q.d - e.d) < 44);
  const sp = Math.max((C.halted ? 0 : C.v) - (e.lagV || 0), 30);
  let best = { lane: e.lane, v: 18 }, bestCost = Infinity;
  // (its own place in the file is always allowed, near the shore or not)
  const tryLane = L => {
    if (L !== e.lane0 && !G.map.inLake(tiColX(e.d + 80) + L, e.d + 80, -16)) return;
    let base = Math.abs(L - e.lane) * 0.3 + Math.abs(L - e.lane0) * 0.4;
    for (const q of beside) base += Math.max(0, 26 - Math.abs(L - q.lane)) * 12;
    for (const v of [18, 32, 55, 90, 150]) {
      const cost = base + tiLaneOver(e, L, v, holes, sp) + (v - 18) * 0.8;
      if (cost < bestCost) { bestCost = cost; best = { lane: L, v }; }
    }
  };
  tryLane(e.lane); tryLane(e.lane0);
  for (let L = -150; L <= 150; L += 6) tryLane(L);
  best.blocked = tiLaneOver(e, best.lane, best.v, holes, sp, 1.2, 4) > 0;
  return best;
}

function updateTiVehicle(e, dt) {
  const G = Game, C = G.tiCol, I = G.tiIce;
  const d0 = e.d;
  e.lag = e.lag || 0; e.lagV = e.lagV || 0;
  e.d = C.anchor + e.offD - e.lag;
  // steer round open water ahead: planned from well back, so the drift
  // across is slow and steady, a heavy vehicle easing over, not a swerve.
  // A hole opened close in front hurries it only as much as it needs.
  const plan = tiPlanLane(e, G, C, I), gap = plan.lane - e.lane;
  e.lv = e.lv || 0;
  e.lv = moveToward(e.lv, clamp(gap * (plan.v > 90 ? 3 : 0.8), -plan.v, plan.v), tiLaneAcc(Math.max(plan.v, Math.abs(e.lv))), dt);
  e.lane += e.lv * dt;
  // too close to get round: it brakes short of the water, eases round, then
  // closes back up to its place. The one behind it in the file keeps its
  // distance.
  const brake = plan.blocked && e.lag < 160, fwd = C.halted ? 0 : C.v;
  e.lagV = moveToward(e.lagV, brake ? fwd : e.lag > 0 ? -28 : 0, brake ? 160 : 60, dt);
  e.lag = Math.max(0, e.lag + e.lagV * dt);
  if (e.lag === 0 && e.lagV < 0) e.lagV = 0;
  const ahead = C.list[e.i - 2];
  if (ahead && !ahead.dead && ahead.lag > e.lag + 24) e.lag = ahead.lag - 24;
  const nx = tiColX(e.d) + e.lane;
  const dx = nx - e.x, dd = e.d - d0;
  if (dd > 0.05 || Math.abs(dx) > 0.05) e.rot = turnToward(e.rot, headingOf(dx, -Math.max(dd, 0.4)), 5 * dt);
  else e.rot = turnToward(e.rot, 0, 2 * dt);
  e.x = nx;
  e.y = groundY(e.d); e.sx = e.x; e.sy = e.y;
  e.aim = turnToward(e.aim, 0, 2 * dt);
  if (!C.halted && chance(dt * 5)) FX.add({ kind: 'smoke', x: e.x - dirX(e.rot) * 14, y: e.y - dirY(e.rot) * 14, size: 3, grow: 9, life: 0.7, alpha: 0.25, ground: true, layer: 'ground' });
  // hit: the ice cracks round it
  if (e.hp < e.lastHp) { e.lastHp = e.hp; Terrain.decal(e.x + rand(-8, 8), e.d + rand(-8, 8), 30, decalIceCrack(26)); }
  if (e.hp < e.max * 0.55) {
    e.smokeT -= dt;
    if (e.smokeT <= 0) { e.smokeT = e.hp < e.max * 0.3 ? 0.06 : 0.14; smokePuff(e.x + rand(-4, 4), e.y + rand(-4, 4), rand(4, 7), { alpha: 0.5 }); }
  }
}

function drawTiVehicle(ctx, e) {
  const s = SPR[e.spr];
  drawSpr(ctx, s, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.7, 1, 'white');
  if (e.kind === 'rtank') {
    drawSpr(ctx, SPR.rtankTurret, e.x, e.y, e.rot + e.aim);
    if (e.muzzle > 0) {
      const a = e.rot + e.aim, mx = e.x + dirX(a) * 22, my = e.y + dirY(a) * 22;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowY.img, mx - 9, my - 9, 18, 18);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
}

// their armor that reaches the column: our tanks get it first (no pay)
function tiColumnFire(G, dt) {
  const C = G.tiCol;
  if (!C) return;
  for (const e of C.list) if (e.muzzle > 0) e.muzzle -= dt;
  for (const o of G.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || o.deck || o.def.rect || o.sy < 0) continue;
    for (const e of C.list) {
      if (e.dead || Math.abs(o.x - e.x) > 60 || Math.abs(o.sy - e.y) > 60) continue;
      if (dist2(o.x, o.sy, e.x, e.y) > 54 * 54) continue;
      const gun = C.list.find(q => q.kind === 'rtank' && !q.dead) || e;
      gun.aim = angleDiff(gun.rot, headingOf(o.sx - gun.x, o.sy - gun.y)); gun.muzzle = 0.15;
      Sfx.cannon();
      killGround(o, true);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// The Narwhal
// ---------------------------------------------------------------------------
const NW = {
  MOVE: [1.5, 2.1], MOVE2: [1.1, 1.5],   // seconds under the ice between surfacings (less under 50%)
  BREACH: 1.2, UP: 7.0, UP2: 6.2, DIVE: 1.0, SPEED: 170,
  RING: 20, RING2: 28,                     // ice shards thrown out as it breaks through
  SALVO: 6, SALVO2: 7,                     // missiles from its hatches, once (twice under 50%) per surfacing
  TORP: [2.0, 2.6], TORP2: [1.4, 1.8],     // under the ice: torpedoes up through it, this often...
  TORP_N: 2, TORP_N2: 3,                   // ...this many at a time, on marked rings round you
};
Object.assign(GROUND_TYPES, {
  narwhal: { spr: null, hp: TI.NW_HP, rect: [24, 100], score: 22000, credits: 3200, size: 90, update: updateNarwhal, onKill: narwhalDown },
  nwgun: { spr: null, hp: TI.GUN_HP, r: 15, score: 2000, credits: 260, size: 30, update: updateNwGun, draw: drawNwPart },
  nwvls: { spr: null, hp: TI.VLS_HP, rect: [13, 17], score: 2400, credits: 300, size: 34, update: updateNwVls, draw: drawNwPart },
});
for (const k of ['narwhal', 'nwgun', 'nwvls']) BOSS_PARTS.add(k);

const nwParts = o => [o, ...o.guns, o.vls];
function nwFrac(o) {
  const L = nwParts(o);
  return L.reduce((s, q) => s + (q.dead ? 0 : Math.max(0, q.hp)), 0) / L.reduce((s, q) => s + q.def.hp, 0);
}
// under the ice nothing reaches it: rounds pass over, seekers won't lock
function nwArmor(o, on) {
  for (const q of nwParts(o)) if (!q.dead) { q.deck = on; q.armored = on; }
}
function nwFollow(q) {
  const h = q.hull;
  q.x = h.x; q.d = h.d + q.oy * h.face; q.sx = q.x; q.sy = groundY(q.d);
  q.tx = q.sx; q.ty = q.sy;
  return h.ns === 'up' && h.rise >= 1 && Game.bossOn && Game.player.alive && Game.state === 'play';
}

// its next spot: somewhere in the basin, near your side of it, away from the last
function nwPick(o) {
  const G = Game, p = G.player;
  for (let k = 0; k < 24; k++) {
    const x = clamp(p.x + rand(-170, 170), 150, 450), y = rand(170, 360), d = G.rcam + H - y;
    if (!G.map.inLake(x, d + 112, -20) || !G.map.inLake(x, d - 112, -20)) continue;
    if (Math.hypot(x - o.x, d - o.d) < 150) continue;
    o.gx = x; o.gd = d; return;
  }
  o.gx = 300; o.gd = G.rcam + H - 260;
}

function updateNarwhal(o, dt) {
  const G = Game;
  o.tx = o.sx; o.ty = o.sy;
  if (o.ns === 'wait' || o.ns === 'wreck') return false;
  o.nt -= dt;
  const ph2 = o.hp < o.def.hp * 0.5;
  if (ph2 && !o.ph2) {
    o.ph2 = true; G.shake(8); Sfx.alarm();
    G.say('enemy', 'Narwhal, flooding aft! ...We stay in the fight. Surface, surface!', 'talk');
    G.later(1.4, () => G.say('holm', "It's hurt, Kestrel! It's coming up faster now. Keep on it!", 'tip'));
  }
  if (o.ns === 'under' || o.ns === 'breach') nwTorpedoes(o, dt, ph2);
  if (o.ns === 'under') {
    const dx = o.gx - o.x, dd = o.gd - o.d, l = Math.hypot(dx, dd), sp = Math.min(NW.SPEED, l * 2.2);
    if (l > 1) { o.x += (dx / l) * sp * dt; o.d += (dd / l) * sp * dt; o.srot = turnToward(o.srot, headingOf(dx, -dd), 2.4 * dt); }
    if (chance(dt * 8)) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.x - dirX(o.srot) * 90 + rand(-10, 10), y: groundY(o.d) - dirY(o.srot) * 90, size: 3, grow: 6, life: 0.8, alpha: 0.2, ground: true, layer: 'ground' });
    if (o.nt <= 0 && l < 30) {
      o.ns = 'breach'; o.nt = NW.BREACH; o.face = chance(0.5) ? 1 : -1;
      Sfx.warn(); Sfx.explode(26);
    }
  } else if (o.ns === 'breach') {
    o.srot = turnToward(o.srot, o.face > 0 ? 0 : Math.PI, 4 * dt);
    if (chance(dt * 12)) G.shake(1.5);
    if (o.nt <= 0) nwSurface(o, ph2);
  } else if (o.ns === 'up') {
    o.rise = Math.min(1, o.rise + dt / 0.45);
    if (o.rise >= 1 && G.player.alive && G.state === 'play') nwFire(o, dt, ph2);
    if (o.nt <= 0) {
      o.ns = 'dive'; o.nt = NW.DIVE; Sfx.woosh(0.6);
      if (!G.flags.nwDive) { G.flags.nwDive = true; G.say('tinker', "It's going down again! Watch the ice for its shadow!", 'tip'); }
    }
  } else if (o.ns === 'dive') {
    o.rise = Math.max(0, o.rise - dt / NW.DIVE);
    if (o.rise < 0.6 && !o.deck) nwArmor(o, true);
    if (chance(dt * 16)) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.x + rand(-20, 20), y: groundY(o.d) + rand(-90, 90), vy: -rand(5, 20), size: rand(5, 9), grow: 10, life: 1, alpha: 0.45, ground: true, layer: 'low' });
    if (o.nt <= 0) { o.ns = 'under'; o.nt = rand(...(ph2 ? NW.MOVE2 : NW.MOVE)) / G.diff; nwPick(o); }
  }
  o.sx = o.x; o.sy = groundY(o.d);
  return false;
}

// Under the ice it fires torpedoes straight up through it: rings marked on
// and around you, then the ice bursts there, throwing shards and leaving a hole.
function nwTorpedoes(o, dt, ph2) {
  const G = Game, p = G.player;
  o.torpT = (o.torpT === undefined ? 1.2 : o.torpT) - dt;
  if (o.torpT > 0 || !p.alive || G.state !== 'play') return;
  o.torpT = rand(...(ph2 ? NW.TORP2 : NW.TORP)) / G.diff;
  const n = ph2 ? NW.TORP_N2 : NW.TORP_N, a0 = rand(0, TAU);
  for (let k = 0; k < n; k++) {
    // the first on you, the rest round you
    const a = a0 + (k / Math.max(1, n - 1)) * TAU, r = k ? rand(70, 110) : rand(0, 18);
    const x = clamp(p.x + Math.cos(a) * r, 40, W - 40), y = clamp(p.y + Math.sin(a) * r * 0.8, 120, H - 40);
    G.later(k * 0.15, () => {
      if (G.state !== 'play' || o.ns === 'wreck') return;
      addMark(x, y, { r: 34, dur: 1.3, dmg: 14, onLand: mk => {
        const sy = groundY(mk.d), b0 = rand(0, TAU);
        for (let j = 0; j < 8; j++) eShot(mk.x, sy, b0 + (j / 8) * TAU, 150, SPR.bViolet, 6, 5);
        if (G.map.inLake(mk.x, mk.d, -6)) tiBreak(G, mk.x, mk.d, 28);
      } });
    });
  }
  Sfx.launch();
  if (!G.flags.nwTorp) { G.flags.nwTorp = true; G.later(0.5, () => G.say('holm', "It's firing up through the ice, Kestrel! Get out of those rings!", 'tip')); }
}

// up through the ice: a hole its own shape, shards thrown out all round
function nwSurface(o, ph2) {
  const G = Game;
  o.ns = 'up'; o.nt = ph2 ? NW.UP2 : NW.UP; o.rise = 0; o.srot = o.face > 0 ? 0 : Math.PI;
  o.sx = o.x; o.sy = groundY(o.d);
  nwArmor(o, false);
  for (const q of [...o.guns, o.vls]) nwFollow(q);
  tiHole(o.x, o.d, 40, 124);
  G.shake(10); Sfx.explode(60);
  const n = ph2 ? NW.RING2 : NW.RING, a0 = rand(0, TAU);
  for (let k = 0; k < n; k++) eShot(o.sx, o.sy, a0 + (k / n) * TAU, 150, SPR.bViolet, 6, 5);
  for (let k = 0; k < 14; k++) FX.add({ kind: 'smoke', spr: SPR.steam, x: o.sx + rand(-30, 30), y: o.sy + rand(-110, 110), vx: rand(-40, 40), vy: rand(-40, 10), size: rand(8, 14), grow: 16, life: rand(0.8, 1.4), alpha: 0.6, ground: true, layer: 'low' });
  o.vlsT = 1.0; o.vls2 = ph2 || G.ngp; o.tubeT = 2.0;   // (two salvos a surfacing from half strength; always in NG+)
  o.ups = (o.ups || 0) + 1;
  if (o.ups === 1) G.later(0.6, () => G.say('tinker', "There it is! Hit it, Lead!", 'tip'));
}

// once up: a missile salvo from its hatches, and its bow tubes on the column
function nwFire(o, dt, ph2) {
  const G = Game;
  if (o.vlsT > 0) {
    o.vlsT -= dt;
    if (o.vlsT <= 0 && !o.vls.dead) {
      nwSalvo(o, ph2 ? NW.SALVO2 : NW.SALVO);
      if (o.vls2) { o.vls2 = false; o.vlsT = 3.0; }
      if (!G.flags.nwVls) { G.flags.nwVls = true; G.later(1.2, () => G.say('tinker', "Missiles out of the hatches behind its sail! Wreck that deck and it can't do that.", 'tip')); }
    }
  }
  if (o.tubeT > 0) {
    o.tubeT -= dt;
    if (o.tubeT <= 0) {
      const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] });
      if (t) {
        const bx = o.sx, by = o.sy - o.face * 112;
        for (let k = 0; k < 2; k++) G.later(k * 0.35, () => {
          if (o.ns !== 'up' || !friendAlive(t)) return;
          strikeMissile(bx + (k ? 6 : -6), by, headingOf(t.x - bx, t.y - by) + (k ? 0.25 : -0.25), t, STRIKE_HALF);
          Sfx.launch();
        });
        if (!G.flags.nwTube) { G.flags.nwTube = true; G.later(0.6, () => G.say('holm', "Torpedoes, skating at us across the ice! Kestrel, knock them down!", 'tip')); }
      }
    }
  }
}
function nwSalvo(o, n) {
  const G = Game, v = o.vls;
  n = ngpMslN(n);
  v.muzzle = 0.25;
  for (let k = 0; k < n; k++) G.later(k * 0.14, () => {
    if (v.dead || o.ns !== 'up' || G.state !== 'play') return;
    launchMissile(v.sx + (k % 2 ? 7 : -7), v.sy + rand(-6, 6), (k / (n - 1) - 0.5) * 2.6 + Math.PI);
  });
}

function updateNwGun(q, dt) {
  const G = Game, h = q.hull, p = G.player;
  const live = nwFollow(q);
  q.trot = turnToward(q.trot, aimFrom(q.sx, q.sy), 2.0 * dt);
  if (!live) return false;
  q.fireT -= dt;
  if (q.fireT <= 0 && Math.abs(angleDiff(q.trot, aimFrom(q.sx, q.sy))) < 0.35) {
    q.k = (q.k || 0) + 1;
    q.fireT = rand(1.0, 1.2) / (G.diff * (h.ph2 ? 1.2 : 1)); q.muzzle = 0.12;
    const mx = q.sx + dirX(q.trot) * 18, my = q.sy + dirY(q.trot) * 18;
    if (q.k % 3 === 0) flakShell(mx, my, p.x, p.y, 250, 9);
    else for (const s of [-1, 1]) eShot(mx + Math.cos(q.trot) * 4 * s, my + Math.sin(q.trot) * 4 * s, q.trot, 240, SPR.bRed, 7, 5);
    Sfx.cannon();
  }
  return false;
}
function updateNwVls(q, dt) { nwFollow(q); q.trot = 0; return false; }

function narwhalDown(o) {
  const G = Game;
  o.ns = 'wreck'; nwArmor(o, true); o.deck = true;
  for (const q of [...o.guns, o.vls]) if (!q.dead) killGround(q, true);
  G.eBullets.length = 0; G.hazards = [];
  G.say('enemy', 'Narwhal... blowing all tanks... we cannot...', 'talk');
  for (let k = 0; k < 14; k++) G.later(k * 0.15, () => explosion(o.sx + rand(-26, 26), o.sy + rand(-100, 100), rand(22, 40), { ground: true }));
  G.later(2.2, () => {
    explosion(o.sx, o.sy, 120, { ground: true });
    FX.add({ kind: 'glow', spr: SPR.glowW, x: o.sx, y: o.sy, size: 160, grow: 220, life: 0.5, alpha: 0.85, ground: true, layer: 'high' });
    G.shake(22); Sfx.moab();
    o.sinkT = G.t;
  });
  G.later(4.0, () => {
    o.dead = true;
    G.tiIce.slick = { x: o.x, d: o.d };
    G.onBossKilled();
  });
  return false;
}

// parts: drawn only once it's up
function drawNwPart(ctx, q) {
  const h = q.hull;
  if (!h || h.rise < 0.5 || h.ns === 'wreck' && h.sinkT) return;
  const s = q.kind === 'nwgun' ? SPR.nwGun : SPR.nwVls, rot = q.kind === 'nwgun' ? q.trot : h.srot;
  const a = clamp((h.rise - 0.5) * 2, 0, 1);
  drawSpr(ctx, s, q.sx, q.sy, rot, 1, a);
  if (q.flash > 0) drawSpr(ctx, s, q.sx, q.sy, rot, 1, 0.6, 1, 'white');
  if (q.muzzle > 0) {
    const r = q.kind === 'nwgun' ? 20 : 4;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowY.img, q.sx + dirX(rot) * r - 10, q.sy + dirY(rot) * r - 10, 20, 20);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// the hull (under everything else on the ground): a shadow under the ice,
// cracks spreading as it breaks through, then the boat itself
function drawNarwhal(ctx, G) {
  const o = G.narwhal;
  if (!o || o.dead || o.ns === 'wait') return;
  const s = SPR.narwhal, x = o.sx, y = o.sy;
  if (o.ns === 'under' || o.ns === 'breach') {
    drawSpr(ctx, s, x, y, o.srot, 1, 0.42, 1, 'shadow');
    if (o.ns === 'breach') {
      const k = 1 - o.nt / NW.BREACH;
      // a ring on the ice where it'll come up, and cracks racing out
      ctx.strokeStyle = PC.redHi; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(G.t * 24); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 46, 130, 0, 0, TAU); ctx.stroke();
      ctx.globalAlpha = 0.8; ctx.strokeStyle = '#1c2c34'; ctx.lineWidth = 1.5;
      const R = makeRng((o.x * 7 + o.d) | 0);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + R.range(-0.2, 0.2), len = (60 + R.range(0, 70)) * k;
        let cx = x, cy = y, h = a;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        for (let t = 0; t < 4; t++) { h += R.range(-0.4, 0.4); cx += Math.cos(h) * len / 4; cy += Math.sin(h) * len / 4 * 1.6; ctx.lineTo(cx, cy); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    return;
  }
  const sink = o.ns === 'wreck' && o.sinkT ? clamp((G.t - o.sinkT) / 1.8, 0, 1) : 0;
  const k = o.ns === 'wreck' ? 1 - sink : o.rise;
  if (k <= 0) return;
  const sc = 0.92 + 0.08 * k;
  drawSpr(ctx, s, x, y, o.srot, sc, 0.3 + 0.7 * k);
  if (k < 1) drawSpr(ctx, s, x, y, o.srot, sc, (1 - k) * 0.7, 1, 'dark');
  if (o.flash > 0) drawSpr(ctx, s, x, y, o.srot, sc, 0.3, 1, 'white');
}

// the column's lost vehicles go through the ice
function drawTiSinkers(ctx, G) {
  for (const q of G.tiIce.sinkers) {
    const k = clamp((G.t - q.t0) / 2.4, 0, 1), y = groundY(q.d);
    if (k >= 1 || y < -40 || y > H + 40) continue;
    drawSpr(ctx, q.spr, q.x, y, q.rot + k * 0.3, 1 - k * 0.15, 1 - k);
    drawSpr(ctx, q.spr, q.x, y, q.rot + k * 0.3, 1 - k * 0.15, k * 0.8, 1, 'dark');
  }
}

// --- art ----------------------------------------------------------------------
function drawTiBatterySpr(g) {
  // a concrete casemate dug into the bank, snow on its roof
  g.beginPath(); g.roundRect(-21, -18, 42, 36, 5); fillStroke(g, linGrad(g, 0, -18, 0, 18, ['#8a8a80', '#4c4c46']), '#0e0f0d', 1);
  g.fillStyle = '#383a35'; g.fillRect(-15, -12, 30, 22);
  g.fillStyle = 'rgba(235,233,224,0.8)'; g.fillRect(-21, -18, 42, 5); g.fillRect(-19, 13, 12, 4); g.fillRect(8, 14, 10, 3);
  g.fillStyle = EN_RED; g.fillRect(-21, 10, 42, 2);
  g.beginPath(); g.arc(0, -1, 9, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 0.8);
}
function drawTiBatGunSpr(g) {
  // a long single barrel on its trunnion, pointing up the sprite
  g.fillStyle = '#4a4b44'; g.fillRect(-3, -30, 6, 26);
  g.fillStyle = '#2b2c26'; g.fillRect(-4, -32, 8, 5);
  g.beginPath(); g.arc(0, 0, 8, 0, TAU); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#3d3e38', '#6f7067', '#3d3e38']), '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-2, -3, 4, 3);
}
function drawNarwhalSpr(g, wreck = false) {
  // a long dark hull with a tusk of an ice-breaker at the bow (up), a low sail,
  // planes, and the Directorate stripe; snow and ice still on the deck
  g.fillStyle = '#c9d3d2'; g.beginPath(); g.moveTo(-2, -100); g.lineTo(0, -116); g.lineTo(2, -100); g.closePath(); g.fill();
  g.strokeStyle = '#0e0f0d'; g.lineWidth = 0.8; g.stroke();
  g.fillStyle = '#8a9a9c'; g.fillRect(-3, -102, 6, 10);
  symPath(g, [[0, -98], [12, -82], [20, -50], [22, 0], [21, 60], [17, 90], [9, 104], [0, 108]]);
  fillStroke(g, linGrad(g, -22, 0, 22, 0, ['#1f262b', '#4b5862', '#2a333a', '#1f262b']), '#0e0f0d', 1.2);
  g.fillStyle = 'rgba(14,15,13,0.35)'; for (let y = -70; y < 96; y += 14) g.fillRect(-18, y, 36, 1);
  // planes at the stern
  both(s => { polyS(g, [[14, 78], [30, 92], [28, 100], [12, 96]], s); fillStroke(g, '#2a333a', '#0e0f0d', 0.8); });
  // the sail
  g.beginPath(); g.roundRect(-9, 14, 18, 34, 6); fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#2a333a', '#5d6a72', '#2a333a']), '#0e0f0d', 1);
  both(s => { polyS(g, [[8, 26], [22, 28], [22, 32], [8, 32]], s); fillStroke(g, '#2a333a', '#0e0f0d', 0.6); });
  g.fillStyle = EN_RED; g.fillRect(-9, 40, 18, 3);
  // ice and snow on the deck
  g.fillStyle = wreck ? 'rgba(40,40,36,0.6)' : 'rgba(225,230,226,0.75)';
  for (const [x, y, w, h] of [[-12, -84, 9, 4], [5, -60, 10, 3], [-15, -30, 7, 5], [9, 6, 8, 4], [-14, 60, 9, 3], [6, 82, 7, 4], [-4, -96, 6, 3]]) g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(140,165,170,0.6)'; for (const [x, y] of [[-17, -10], [16, 40], [-16, 78]]) g.fillRect(x, y, 3, 8);
}
function drawNwGunSpr(g) {
  // a twin deck gun, barrels up the sprite
  for (const s of [-1, 1]) { g.fillStyle = '#3d4248'; g.fillRect(s * 4 - 1.5, -22, 3, 16); }
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#252b30', '#5d6a72', '#252b30']), '#0e0f0d', 1);
  g.fillStyle = '#1b1f23'; g.fillRect(-5, -4, 10, 6);
  g.fillStyle = EN_RED; g.fillRect(-2, 4, 4, 3);
}
function drawNwVlsSpr(g) {
  // the missile deck: six hatches in two rows
  g.beginPath(); g.roundRect(-13, -17, 26, 34, 3); fillStroke(g, '#2a333a', '#0e0f0d', 1);
  for (const x of [-6, 6]) for (const y of [-11, 0, 11]) { g.beginPath(); g.arc(x, y, 3.6, 0, TAU); fillStroke(g, '#4b5862', '#0e0f0d', 0.6); g.fillStyle = EN_RED; g.fillRect(x - 1, y - 1, 2, 2); }
}
function buildThinIceSprites() {
  SPR.tiBattery = new PSprite(48, 42, drawTiBatterySpr);
  SPR.tiBatGun = new PSprite(20, 70, drawTiBatGunSpr);
  SPR.narwhal = new PSprite(70, 240, g => drawNarwhalSpr(g));
  SPR.nwGun = new PSprite(30, 48, drawNwGunSpr);
  SPR.nwVls = new PSprite(30, 38, drawNwVlsSpr);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function thinIceInit(G) {
  G.tiCol = null; G.narwhal = null;
  G.tiIce = { holes: [], sinkers: [] };
  act4Init(G);
  wingInit(G);
}

function thinIceUpdate(G, dt) {
  act4Update(G, dt);
  updateTiColumn(G, dt);
  tiColumnFire(G, dt);
  const I = G.tiIce, C = G.tiCol;
  // a vehicle of ours lost: it goes through the ice where it stood
  if (C) for (const e of C.list) {
    if (e.dead && !e.sunk) {
      e.sunk = true;
      tiHole(e.x, e.d, 26, 26, true);
      I.sinkers.push({ spr: SPR[e.spr], x: e.x, d: e.d, rot: e.rot, t0: G.t });
    }
  }
  // their wrecks crack the ice they lie on (only blasts open it)
  for (const o of G.ground) {
    if (!o.dead || o.iceDone || o.iceSunk || o.gone || o.def.rect || isBossPart(o) || o.kind === 'lance') continue;
    o.iceDone = true;
    if (tiOnIce(o)) Terrain.decal(o.x, o.d, (o.def.r || 14) * 2 + 10, decalIceCrack((o.def.r || 14) * 1.8));
  }
  // the island lances: about half their burns go for the column
  for (const o of G.ground) {
    if (o.kind !== 'lance' || !o.colAim || o.dead) continue;
    if (o.lm !== 'idle') { o.rolled = false; continue; }
    if (o.rolled || o.aimAt || o.lt > 0.15) continue;
    o.rolled = true;
    if (chance(0.35)) { const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['escort'] }); if (t && t.y > o.sy + 60) o.aimAt = t; }
  }
  // the first of their armor on the ice
  if (!G.flags.tiPack && G.ground.some(o => o.def.update === tiDrive && !o.dead && o.sy > 60 && o.sy < 300)) {
    G.flags.tiPack = true;
    G.say('tinker', "Tanks on the ice, coming for the column! Bomb the middle of the pack, Lead!", 'tip');
    G.showNotice('THIN ICE', 'Bombs and rockets break it. Tanks over a hole go under', PC.blueHi);
  }
  const o = G.narwhal;
  if (o && !o.dead && (o.ns === 'breach' || (o.ns === 'up' && o.rise < 1))) G.hazards.push({ x: o.sx, y: o.sy, r: 90 });
}

function thinIceJumped(G, d) {
  const C = G.tiCol;
  if (C) { for (const e of C.list) e.dead = e.sunk = true; G.escorts = G.escorts.filter(e => !e.conv); G.tiCol = null; }
  if (d > TI.COLUMN + 600) {
    tiSpawnColumn(G);
    G.tiCol.anchor = Math.min(TI.HOLD, G.rcam + 300);
  }
}

function thinIceStartBoss(G) {
  G.targetScroll = 0;
  const o = G.ground.find(q => q.kind === 'narwhal' && !q.dead);
  if (!o) return;
  G.narwhal = o;
  G.showBanner('WARNING', 'Something under the ice', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.0, () => G.say('holm', "Column, halt! Halt! Kestrel, something big just went under us. Under the ice!", 'brief'));
  G.later(2.0, () => {
    // its shadow sweeps in under the column, then out to the basin
    o.active = true; o.ns = 'under'; o.x = -140; o.d = G.rcam + H - 600; o.srot = Math.PI / 2;
    o.gx = 300; o.gd = G.rcam + H - 280; o.nt = 5.0;
    for (const q of [...o.guns, o.vls]) q.active = true;
  });
  G.later(3.0, () => G.say('sand', "That's the Narwhal, out of the Vessa yards. Nothing can reach it under the ice. Wait for it to break through, then hit it with everything before it dives.", 'brief'));
  G.engageWhen(() => o.ns === 'up' && o.rise >= 1);
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'kite', xs: [200, 400] }, { type: 'transport', x: 160, drop: 'ammoMain' },
    { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'cross', left: true, n: 5 }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 11, () => !o.dead && o.ns !== 'wreck', 14);
}

function thinIceBar(G) {
  const o = G.narwhal;
  if (!o || o.dead || o.ns === 'wreck' || o.ns === 'wait') return null;
  return ['THE NARWHAL', nwFrac(o), o.ns === 'up' ? 'SURFACED' : o.ns === 'breach' ? 'BREAKING THROUGH' : o.ns === 'dive' ? 'DIVING' : 'UNDER THE ICE'];
}

function thinIceDrawUnder(ctx, G) {
  drawTiHoles(ctx, G);
  drawTiSinkers(ctx, G);
  drawNarwhal(ctx, G);
}
function thinIceDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
}
