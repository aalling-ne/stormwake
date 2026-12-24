'use strict';
// ---------------------------------------------------------------------------
// Operation Northlight (Act IV, mission 23): night under the aurora, up the
// Nordmark coast along the radar chain that watches the sea. While it stands
// the fleet can't sail into Skarnfjord unseen.
//
// Each station sweeps a red beam across the sky; if it crosses you, the SAMs
// around it fire. Their night fighters are coated to drink radar: they show
// only when your own radar's sweep passes them, when they fire, or when
// they're hit. Mid-way, in a lull, news from the south: Gyrfalcon's wing has
// hit the Ashfield bridges and the western group is moving again.
// Boss: the Wraith, a stealth flying wing. It prowls unseen, shows itself to
// fire, and from half strength jams your radar; Tinker marks it when she can.
// ---------------------------------------------------------------------------

const NL = {
  CHAIN0: 2300, NEWS: 6700, CHAIN1: 7700, CAPE: 10600,
  BOSS: 13400,
  RADAR_HP: 150, WRAITH_HP: 3400,
  SWEEP: 2.2, SWEEP_R: 560,             // your radar: one turn every 2.2 s, out to 560
  BEAM_R: 560, BEAM_W: 0.045,           // their radars: reach and half-width of the beam
  BEAM_ARC: 1.1, BEAM_SPEED: 0.85,      // ...the arc either side of straight down, and how fast it sweeps it
  CUE: 0.7, SPOT_CD: 2.8,               // seconds from a spot to the SAMs firing, and before the next spot
  SCROLL: 40,                           // the ground under the boss fight
};
NL.GEN_END = NL.BOSS + 5600;
const NL_STOPS = [[-1e9, [84, 88, 94]], [NL.CHAIN1, [82, 86, 94]], [1e9, [80, 84, 94]]];

// the coast: the sea down the right-hand side, two islands off it
const NL_SEA = [
  { x: 770, d: 3200, rx: 300, ry: 4300, isl: [{ x: 532, d: 4400, rx: 40, ry: 62, vis: { x: 532, d: 4394, rx: 52, ry: 72 } }] },
  { x: 730, d: 9000, rx: 300, ry: 4300, isl: [{ x: 498, d: 10300, rx: 44, ry: 66, vis: { x: 498, d: 10294, rx: 54, ry: 76 } }] },
  { x: 780, d: 15200, rx: 320, ry: 4600 },
];
const NL_STATIONS = [[250, 2900], [532, 4400], [150, 5650], [330, 8700], [498, 10300], [170, 10950], [330, 11950], [220, 13000]];

function generateNorthlight(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x4e0e7123, stops: NL_STOPS, end: NL.GEN_END, shade: shadeNorthlight, paint: paintNorthlight,
    road: { x: 170, amp: 60, to: NL.GEN_END + 200 }, lakes: NL_SEA, ragged: 44,
    cover: d => 0.74 + 0.08 * smooth(NL.CHAIN1, NL.CAPE, d), wood: d => 0.4 - 0.12 * smooth(NL.CAPE - 600, NL.CAPE + 200, d),
  }), { prop, patch, link } = T, road = d => m.roadX(d), A = d => Math.atan2(m.roadDX(d), 1);
  const isle = i => i === 1 || i === 4;
  // (a station that would stand in the road is moved over beside it)
  m.stations = NL_STATIONS.map(([x, d], i) => { const rx = road(d); if (isle(i) || Math.abs(x - rx) > 62) return [x, d]; const s = x < rx && rx - 62 > 50 ? -1 : 1; return [rx + s * 62, d]; });
  // ---- the stations: each on a gravel pad inside its wire, a track to it ----
  m.stations.forEach(([x, d], i) => {
    m.keep(x, d, 34); patch('gravel', x - 37, x + 37, d - 34, d + 34, { c: 10, n: 5, seed: i });
    if (isle(i)) return;
    link('dirt', 9, x, d - 24, road(d - 24), d - 24);
    (m.fences = m.fences || []).push({ pts: [[x - 42, d - 38], [x + 42, d - 38], [x + 42, d + 40], [x - 42, d + 40], [x - 42, d - 38]], gd: d - 24 });
    for (const [k, dx, dd, r] of [['hut', 56, 18, 20], ['radiomast', -60, 10, 18]]) for (const s of [1, -1]) { const px = x + s * dx, pd = d + dd; if (px > 24 && px < W - 24 && m.open(px, pd, r)) { prop(k, 1, 0, px, pd, r); break; } }
  });

  // ---- the river, and the coast road over it ----
  { const S = NL.CHAIN1 - 420; m.brooks.push({ at: x => S + 20 * Math.sin(x * 0.012 + m.p1) + 8 * Math.sin(x * 0.033), hw: 22 }); const bd = m.brooks[0].at(road(S)); prop('roadbridge', 76, A(bd), road(bd), bd, 30); m.roadGap = (x, d) => Math.abs(d - bd) < 32 && Math.abs(x - road(d)) < 13; }

  // ---- fishing villages: Sandvik, Ytre Holm, and a few houses under the cape ----
  const land = (x, d, r) => m.depth(x, d) < -r - 14;
  northHarbour(m, R, T, 860, 5, 330); northHarbour(m, R, T, 9330, 4, 330);
  northVillage(m, R, T, { v0: 560, v1: 1480, kinds: ['cabin', 'cabin', 'cabin', 'fishshed'], vs: [0, 11], church: { s: -1, v: 1010 }, fits: land });
  northVillage(m, R, T, { v0: 7620, v1: 8240, kinds: ['cabin'], vs: [0, 11], back: 0.3, fits: land });
  northVillage(m, R, T, { v0: 9240, v1: 9660, kinds: ['cabin', 'cabin', 'fishshed'], vs: [0, 11], back: 0.8, fits: land });
  for (let d = 1700; d < NL.GEN_END; d += R.range(420, 760)) { const s = R.pick([-1, 1]), x = road(d) + s * R.range(56, 150); if (!m.open(x, d, 26) || !land(x, d, 24)) continue; prop('cabin', R.int(0, 11), R.pick([0, Math.PI / 2]), x, d, 22); patch('yard', x - 28, x + 28, d - 27, d + 26, { c: 12, n: 12 }); link('dirt', 7, x, d - 18, road(d - 18), d - 18); if (m.open(x + s * 38, d, 12)) prop(R.pick(['shedbox', 'dryrack', 'logs', 'skiff']), R.int(0, 3), 0, x + s * 38, d, 12); }
  // ---- the garrison's camps, and a fuel wharf ----
  const camp = (d0, d1, x0, x1, big, n) => { const rx = Math.min(road(d0), road(d1)); if (x1 > rx - 26) { const q = x1 - (rx - 26); x1 -= q; } if (x1 - x0 > 60) northCamp(m, R, T, { x0, x1, d0, d1 }, big, ['lorry', 'crates', 'car', 'drum', 'lorry'], n, 8); };
  camp(5140, 5420, 24, 200, ['bunkhut', 'office', 'bunkhut', 'hut'], 5); camp(12180, 12440, 22, 200, ['bunkhut', 'pillbox', 'radiomast', 'bunkhut'], 5);

  // ---- rocks, moor and thin woods; the cape's crags ----
  for (let d = -40; d < NL.GEN_END; d += R.range(26, 60)) { const x = m.shoreX(d, 300, 1) - R.range(-6, 16); if (x < W + 8 && T.isFree(x, d, 9)) m.props.push({ k: R.chance(0.5) ? 'boulder' : 'rock', v: R.int(9, 17), a: 0, x, d }); }
  northCrags(m, R, T, 1700, NL.CHAIN1 - 600, [240, 420], [22, 40], 120); northCrags(m, R, T, NL.CHAIN1, NL.CAPE - 100, [220, 380], [24, 44], 150);
  for (let d = NL.CAPE - 200; d < NL.GEN_END; d += R.range(90, 190)) { const r = R.range(26, 46), x = m.shoreX(d, 330, 1) - r - R.range(4, 26); if (x > road(d) + 40 + r && x < W + 10 && T.isFree(x, d, r + 6) && m.crags.every(o => dist2(o.x, o.d, x, d) > (o.r + r - 6) ** 2)) m.crags.push(Object.assign(landBlob(R, x, d, r, 0.85), { h: r * R.range(0.7, 1) })); }      // headlands
  northCrags(m, R, T, NL.CAPE, NL.GEN_END, [170, 300], [28, 54], 90);
  northPoles(m, T, 60, NL.GEN_END, -1);
  northWoods(m, R, T, -20, NL.GEN_END, { white: 0.76, mix: 0.16, size: [5, 9.5], rocks: [18, 46] });
  return northDone(m, T);
}
function* shadeNorthlight(c) { yield* northShade(c, { water: 'sea', floes: d => 0.34 + 0.3 * Noise.at(d / 60, 3), relief: { max: 56 } }); }
function paintNorthlight(g, c) {
  const { m, d0, d1 } = c;
  roadDashes(g, c, m.roadX, m.road0, m.road1, d => m.roadGap(m.roadX(d), d));
  drawFences(g, c);
  return g2 => Kit.paint(g2, m.props, d0, d1, 150);
}

// ---------------------------------------------------------------------------
// Your radar: a sweep round you that shows their stealth aircraft as it
// passes them (and leaves a blip where it saw them)
// ---------------------------------------------------------------------------
function nlSweep(G, dt) {
  const R = G.nl, p = G.player;
  if (!p.alive) return;
  const jam = R.jam, period = NL.SWEEP * (jam ? 2.2 : 1), reach = NL.SWEEP_R * (jam ? 0.62 : 1);
  const a0 = R.a, a1 = R.a + (TAU / period) * dt;
  R.a = a1 % TAU;
  for (const e of G.air) {
    if (e.dead || !e.def.stealth) continue;
    if (dist2(e.x, e.y, p.x, p.y) > reach * reach) continue;
    // did the line pass over it this frame?
    let u = headingOf(e.x - p.x, e.y - p.y) - a0;
    u = ((u % TAU) + TAU) % TAU;
    if (u <= a1 - a0) nlReveal(e, 1, true);
  }
}
function nlReveal(e, k, blip = false) {
  e.reveal = Math.max(e.reveal || 0, k);
  e.seen = [e.x, e.y];
  if (blip) Game.nl.blips.push({ x: e.x, y: e.y, t: 1.3, big: e.kind === 'wraith' });
}
function tickStealth(G, dt) {
  for (const e of G.air) {
    if (e.dead || !e.def.stealth) continue;
    if (e.flash > 0) nlReveal(e, 0.95);
    e.reveal = Math.max(0, (e.reveal || 0) - dt * (e.kind === 'wraith' ? 0.75 : 1.1));
    if (e.reveal > 0.4) e.seen = [e.x, e.y];
  }
  for (const b of G.nl.blips) b.t -= dt;
  G.nl.blips = G.nl.blips.filter(b => b.t > 0);
}
const cloakAlpha = e => { const r = clamp(e.reveal || 0, 0, 1); return 0.06 + 0.94 * r * r * (3 - 2 * r); };

// ---------------------------------------------------------------------------
// The Northlight stations: a dish that sweeps a beam; caught in it, every
// radar-laid SAM on screen fires
// ---------------------------------------------------------------------------
GROUND_TYPES.nlradar = { spr: 'nlStation', hp: NL.RADAR_HP, rect: [22, 20], score: 1500, credits: 300, size: 34, sh: 5, update: updateNlRadar, draw: drawNlRadar };
GROUND_TYPES.nlsam = Object.assign({}, GROUND_TYPES.sam, { hp: 30, score: 500, credits: 90, update: updateNlSam });

function updateNlRadar(o, dt) {
  const G = Game, p = G.player;
  o.tx = o.sx; o.ty = o.sy;
  if (o.beam === undefined) { o.beam = Math.PI + rand(-0.6, 0.6); o.sw = chance(0.5) ? 1 : -1; o.dish = rand(0, TAU); o.hot = 0; }
  o.dish += dt * 2.6;
  o.hot = Math.max(0, o.hot - dt);
  const on = o.sy > -20 && o.sy < H - 110 && G.state === 'play';
  // it sweeps an arc either side of straight down
  o.beam += o.sw * NL.BEAM_SPEED * dt;
  const off = angleDiff(Math.PI, o.beam);
  if (Math.abs(off) > NL.BEAM_ARC) { o.sw = off > 0 ? 1 : -1; o.beam = Math.PI - Math.sign(off) * NL.BEAM_ARC; }
  if (!on || !p.alive || o.sy > p.y - 50) return false;   // (once you're past it, it can't see you)
  const dd = Math.hypot(p.x - o.sx, p.y - o.sy);
  if (dd < NL.BEAM_R && Math.abs(angleDiff(o.beam, headingOf(p.x - o.sx, p.y - o.sy))) < NL.BEAM_W + 9 / Math.max(dd, 40)) nlSpotted(G, o);
  return false;
}

function nlSpotted(G, o) {
  const R = G.nl;
  o.hot = 1.2;
  if (R.spotCD > 0) return;
  R.spotCD = NL.SPOT_CD;
  Sfx.lock(1); Sfx.warn();
  if (!G.flags.nlSpot) { G.flags.nlSpot = true; G.showNotice('SPOTTED', 'Their radar cues the SAMs: stay out of the red beams', PC.redHi); }
  G.later(NL.CUE, () => nlCue(G));
}
// the SAMs fire on the station's word (no more than three sites at once)
function nlCue(G) {
  const p = G.player;
  if (G.state !== 'play' || !p.alive) return;
  const sites = G.ground.filter(o => o.kind === 'nlsam' && !o.dead && o.active && o.sinking === undefined && o.sy > 0 && o.sy < p.y - 40)
    .sort((a, b) => dist2(a.sx, a.sy, p.x, p.y) - dist2(b.sx, b.sy, p.x, p.y)).slice(0, 4);
  sites.forEach((o, i) => {
    for (let k = 0; k < 3; k++) G.later(i * 0.18 + k * 0.28, () => {
      if (o.dead || G.state !== 'play') return;
      o.muzzle = 0.18;
      launchMissile(o.sx, o.sy, o.trot);
    });
  });
}
function updateNlSam(o, dt) {
  o.tx = o.sx; o.ty = o.sy;
  o.trot = turnToward(o.trot, aimFrom(o.sx, o.sy), 2 * dt);
  return false;
}

function drawNlRadar(ctx, o) {
  drawSpr(ctx, SPR.nlDish, o.sx, o.sy - 6, o.dish);
  if (o.flash > 0) drawSpr(ctx, SPR.nlDish, o.sx, o.sy - 6, o.dish, 1, 0.6, 1, 'white');
}

// the beams, over the dark: a bright line and a fading wedge behind it
function drawNlBeams(ctx, G) {
  ctx.globalCompositeOperation = 'lighter';
  for (const o of G.ground) {
    if (o.kind !== 'nlradar' || o.dead || !o.active || o.beam === undefined || o.sy < -30 || o.sy > H - 100) continue;
    const x = o.sx, y = o.sy - 6, len = NL.BEAM_R, hot = o.hot > 0;
    // the trail
    for (let k = 1; k <= 6; k++) {
      const a = o.beam - o.sw * k * 0.05;
      ctx.globalAlpha = (hot ? 0.22 : 0.13) * (1 - k / 7);
      ctx.fillStyle = PC.redHi;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + dirX(a - 0.03) * len, y + dirY(a - 0.03) * len); ctx.lineTo(x + dirX(a + 0.03) * len, y + dirY(a + 0.03) * len);
      ctx.closePath(); ctx.fill();
    }
    // the beam itself
    ctx.globalAlpha = hot ? 0.75 : 0.5;
    ctx.fillStyle = hot ? '#ff8a6a' : PC.redHi;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + dirX(o.beam - NL.BEAM_W) * len, y + dirY(o.beam - NL.BEAM_W) * len); ctx.lineTo(x + dirX(o.beam + NL.BEAM_W) * len, y + dirY(o.beam + NL.BEAM_W) * len);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// your sweep: a green line and its afterglow, and blips where it saw them
function drawNlSweep(ctx, G) {
  const R = G.nl, p = G.player;
  if (!p.alive) return;
  const reach = NL.SWEEP_R * (R.jam ? 0.62 : 1);
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 8; k++) {
    const a = R.a - k * 0.07;
    ctx.globalAlpha = (R.jam ? 0.08 : 0.16) * (1 - k / 8);
    ctx.fillStyle = PC.greenHi;
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + dirX(a - 0.07) * reach, p.y + dirY(a - 0.07) * reach); ctx.lineTo(p.x + dirX(a) * reach, p.y + dirY(a) * reach);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = R.jam ? 0.3 : 0.55; ctx.strokeStyle = PC.greenHi; ctx.lineWidth = 1.5;
  const jx = R.jam ? rand(-6, 6) : 0;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + dirX(R.a) * reach + jx, p.y + dirY(R.a) * reach); ctx.stroke();
  // blips
  for (const b of R.blips) {
    const s = b.big ? 16 : 8, a = clamp(b.t / 1.3, 0, 1);
    ctx.globalAlpha = 0.8 * a; ctx.strokeStyle = PC.greenHi; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(b.x, b.y - s); ctx.lineTo(b.x + s, b.y); ctx.lineTo(b.x, b.y + s); ctx.lineTo(b.x - s, b.y); ctx.closePath(); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// the aurora: slow green and violet curtains across the sky
function drawAurora(ctx, G) {
  if (!NL_AURORA.img) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(143,191,92,0)'); gr.addColorStop(0.15, 'rgba(143,191,92,0.9)'); gr.addColorStop(0.5, 'rgba(120,170,120,0.45)');
    gr.addColorStop(0.8, 'rgba(154,122,166,0.25)'); gr.addColorStop(1, 'rgba(154,122,166,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
    NL_AURORA.img = c;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const b of NL_AURORA.bands) {
    const t = G.t * b.s;
    for (let x = -10; x < W + 10; x += 12) {
      const y = b.y + Math.sin(x * b.f + t + b.ph) * 34 + Math.sin(x * b.f * 2.3 - t * 1.3) * 12;
      const h = b.h * (0.75 + 0.25 * Math.sin(x * 0.02 + t * 2.1 + b.ph));
      ctx.globalAlpha = b.a * (0.7 + 0.3 * Math.sin(x * 0.013 - t * 1.7));
      ctx.drawImage(NL_AURORA.img, x, y, 13, h);
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const NL_AURORA = {
  img: null,
  bands: [
    { y: 40, h: 190, f: 0.011, s: 0.22, ph: 0.0, a: 0.3 },
    { y: 230, h: 150, f: 0.008, s: -0.17, ph: 2.1, a: 0.22 },
    { y: 440, h: 130, f: 0.014, s: 0.14, ph: 4.0, a: 0.16 },
  ],
};

// ---------------------------------------------------------------------------
// Ghosts: stealth night fighters
// ---------------------------------------------------------------------------
AIR_TYPES.ghost = {
  spr: 'ghost', hp: 44, r: 16, score: 700, credits: 150, size: 26, noFire: true, stealth: true,
  hull: [[0, -24], [7, -8], [22, 8], [21, 12], [8, 9], [9, 18], [0, 16]],
};
function spawnGhost(x, w = {}) {
  const e = spawnAir('ghost', () => [x, -40], {
    ai: ghostAI, draw: drawGhost, gs: 'in', gt: 0, hx: clamp(x + rand(-60, 60), 60, W - 60), hy: w.y || rand(120, 240),
    shots: w.shots || 4, reveal: 0, rot: Math.PI, vx: 0, vy: 0, drop: w.drop || null, tag: 'ghosts', burst: 0, bt: rand(0.8, 1.4),
  });
  e.x = x; e.y = -40;
  return e;
}
WAVE_TYPES.ghost = (w, at) => (w.xs || [200, 400]).forEach((x, i) => at(i * (w.gap || 0.5), () => spawnGhost(x, i === 0 ? w : Object.assign({}, w, { drop: null }))));

function ghostAI(e, dt) {
  const G = Game, p = G.player;
  e.gt += dt;
  if (e.gs === 'in') {
    e.x = lerp(e.x, e.hx, 1 - Math.exp(-2 * dt)); e.y = lerp(e.y, e.hy, 1 - Math.exp(-2 * dt));
    if (e.gt > 1.4) { e.gs = 'hunt'; e.gt = 0; }
  } else if (e.gs === 'hunt') {
    // weave, and fire three-round bursts at you (each one shows it)
    e.x += Math.sin(e.gt * 1.6 + e.hx) * 90 * dt;
    e.x = clamp(lerp(e.x, p.x, 0.25 * dt), 40, W - 40);
    e.bt -= dt;
    if (e.bt <= 0 && p.alive && G.state === 'play' && e.y < p.y - 60) {
      e.burst++;
      const a0 = aimFrom(e.x, e.y);
      for (let k = 0; k < 4; k++) G.later(k * 0.09, () => { if (e.dead) return; for (const s of [-1, 1]) eShot(e.x + s * 5, e.y + 14, a0 + s * 0.05, 300, SPR.bViolet, 6, 5); nlReveal(e, 0.75); });
      Sfx.eshot();
      e.bt = rand(1.0, 1.3) / G.diff;
      if (e.burst >= e.shots) { e.gs = 'out'; e.gt = 0; e.vx = (e.x < W / 2 ? 1 : -1) * 50; }
    }
  } else {
    e.vy -= 240 * dt;
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e.y < -80) { e.dead = true; return; }
  }
  if (!p.alive && e.gs !== 'out') { e.gs = 'out'; e.vx = 0; }
  if (e.y > -20) e.entered = true;
  e.rot = e.gs === 'out' ? turnToward(e.rot, 0, 2.5 * dt) : turnToward(e.rot, Math.PI + clamp((p.x - e.x) * 0.002, -0.4, 0.4), 4 * dt);
}

function drawGhost(ctx, e) {
  const a = cloakAlpha(e), s = SPR.ghost;
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, a);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.6, 1, 'white');
  if (a > 0.3) {
    ctx.globalCompositeOperation = 'lighter';
    for (const k of [-1, 1]) {
      const x = e.x - dirX(e.rot) * 15 + Math.cos(e.rot) * 5 * k, y = e.y - dirY(e.rot) * 15 + Math.sin(e.rot) * 5 * k;
      ctx.globalAlpha = a * 0.7; ctx.drawImage(SPR.glowO.img, x - 4, y - 4, 8, 8);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
function placeNorthlight(m, seed) {
  const R = makeRng(seed ^ 0x4e0eee23);
  const { add, reserve, digIn, finish } = groundPlacer(m);
  const guns = L => L.forEach(([kind, x, d, opts]) => digIn(kind, x, d + R.range(-14, 14), opts || {}));
  // a station and the SAMs it lays
  const station = (x0, d, sams) => {
    const [x] = m.stations.find(q => q[1] === d);
    add('nlradar', x, d, { tag: 'radars', rot: 0 }); reserve(x, d, 36); m.clearSoft(x, d, 30);
    sams.forEach(([dx, dd]) => digIn('nlsam', x + dx, d + dd, { tag: 'sams', rot: Math.PI, trot: Math.PI }));
  };
  const slight = (x, d) => digIn('slight', x, d);

  // (nothing that fires comes into view while the opening briefs play, or
  // from 6650 to 8550 while the news comes in)
  // --- the coast road
  guns([['aa', 120, 2720], ['flak', 300, 2800]]);
  station(250, 2900, [[-90, 60], [80, -40]]);
  guns([['aa', 90, 3300], ['slight', 330, 3450], ['flak', 140, 3650], ['htank', 360, 3800]]);
  station(532, 4400, [[-120, -60], [-150, 80]]);
  guns([['tank', 200, 4150], ['aa', 320, 4700], ['sam', 90, 4950], ['slight', 260, 5100]]);
  station(150, 5650, [[90, 50], [100, -70], [-60, -90]]);
  guns([['flak', 330, 5900], ['aa', 110, 6150], ['flak', 250, 5300], ['aa', 380, 5450]]);
  // --- past the river: the second string
  guns([['aa', 100, 8600], ['slight', 300, 8650]]);
  station(330, 8700, [[-90, 60], [-110, -60]]);
  guns([['flak', 140, 9000], ['htank', 240, 9250], ['aa', 380, 9500], ['flak', 300, 9700]]);
  station(498, 10300, [[-130, -40], [-150, 90]]);
  guns([['sam', 120, 9900], ['slight', 330, 10100]]);
  // --- the cape
  station(170, 10950, [[100, 40], [-60, 80], [90, -80]]);
  guns([['flak', 320, 11200], ['aa', 90, 11450], ['slight', 260, 11600], ['htank', 400, 11700], ['flak', 140, 11800]]);
  station(330, 11950, [[-110, 50], [-90, -70], [60, -90]]);
  guns([['htank', 160, 12250], ['flak', 360, 12500], ['aa', 120, 12700]]);
  station(220, 13000, [[110, 40], [-90, 60]]);
  return finish();
}

// ---------------------------------------------------------------------------
function northlightScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Northlight is the radar chain that watches the Nordmark coast. While it stands, the fleet can't get into Skarnfjord unseen. It comes down tonight.");
  brief(40, 'sand', "Each station sweeps a beam across the sky. If it crosses you, every SAM it's laying fires. Stay out of the red, or kill the station first.");
  brief(50, 'tinker', "And watch your scope, Lead. Their night fighters soak up radar. Our sets only catch them when the sweep passes right over, so keep an eye on that green line.");
  wave(1300, { type: 'cross', left: true, n: 5 });
  wave(1700, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(2150, { type: 'ghost', xs: [200, 400] });
  fn(2250, G => G.say('tinker', "Contact on the sweep... and gone. They're out there, Lead.", 'talk'));
  wave(2700, { type: 'sabre', xs: [180, 420] });
  wave(3100, { type: 'ghost', xs: [150, 300, 450], gap: 0.6 });
  chat(3350, 'enemy', 'Northlight Two to Nordheim: aircraft in the chain! Searching... searching...');
  wave(3600, { type: 'kite', xs: [200, 400] });
  wave(3950, { type: 'cross', left: false, n: 6 });
  wave(4300, { type: 'ghost', xs: [180, 420], drop: 'repair' });
  wave(4650, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(4950, { type: 'uturn', left: true, n: 6 });
  wave(5300, { type: 'ghost', xs: [140, 300, 460], gap: 0.5 });
  chat(5550, 'enemy', 'Nordheim to Northlight. Raise the night fighters. All of them.');
  wave(5800, { type: 'sabre', xs: [150, 300, 450], missile: true });

  // news from the south (a lull)
  brief(NL.NEWS, 'control', "Kestrel, Harrow Control. From the south: Gyrfalcon's wing hit the Ashfield bridges at dusk. The western group is moving again.");
  brief(NL.NEWS + 10, 'varga', "Then this chain comes down tonight, Kestrel. The fleet sails at dawn whatever happens down south, and it can't sail blind.");

  // the second string
  wave(8150, { type: 'ghost', xs: [200, 400] });
  wave(8500, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(8800, { type: 'kite', xs: [160, 440] });
  wave(9100, { type: 'ghost', xs: [150, 300, 450], gap: 0.6 });
  wave(9450, { type: 'cross', left: true, n: 6 });
  wave(9750, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(10050, { type: 'ghost', xs: [180, 420] });
  wave(10350, { type: 'sabre', xs: [180, 420] });
  chat(10600, 'enemy', 'Northlight Five is off the air! Six, Seven, you are all that is left on the cape.');
  wave(10750, { type: 'ghost', xs: [140, 300, 460], gap: 0.5 });
  wave(11100, { type: 'uturn', left: false, n: 6 });
  wave(11400, { type: 'kite', xs: [150, 300, 450], gap: 0.8 });
  wave(11750, { type: 'ghost', xs: [200, 400], drop: 'repair' });
  wave(12050, { type: 'cross', left: false, n: 6 });
  wave(12350, { type: 'ghost', xs: [160, 300, 440], gap: 0.5 });
  chat(12700, 'enemy', 'Nordheim to Wraith. The chain is going dark. Find them and finish them.');
  chat(13150, 'enemy', 'Wraith acknowledges. I have them.');
  S.push({ d: NL.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const NORTHLIGHT_OBJECTIVES = [
  { id: 'radars', label: 'Bring down the Northlight chain', bonus: 500, frac: 0.75 },
  { id: 'ghosts', label: 'Shoot down 14 night fighters', bonus: 400, total: 14, need: 14 },
  { id: 'sams', label: 'Knock out the radar-laid SAMs', bonus: 250, frac: 0.6 },
];
const NORTHLIGHT_ZONES = [
  [0, 'The Nordmark coast'], [NL.CHAIN0, 'Northlight chain'], [NL.CHAIN1 - 500, 'The second string'], [NL.CAPE, 'Cape Vardø'], [NL.BOSS - 100, 'Off Cape Vardø'],
];

// ---------------------------------------------------------------------------
// The Wraith: a stealth flying wing
// ---------------------------------------------------------------------------
const WR = {
  FAN: 19, SALVO: 10, AIM: 1.1, LOCK: 0.3, FIRE: 0.7, HW: 11, PASS: 340,
  JAM: 0.5,            // at this much health left it jams your radar
  MARK: [6.5, 8.0],    // Tinker marks it this often while it does
};
AIR_TYPES.wraith = {
  spr: 'wraith', hp: NL.WRAITH_HP, r: 34, score: 24000, credits: 3400, size: 110, noFire: true, bossAir: true, stealth: true,
  bumpDmg: 22, noDrop: true, onDamage: wraithDamage, onKill: wraithDown,
  hull: [[0, -44], [30, -22], [118, 18], [118, 28], [86, 26], [62, 40], [30, 30], [0, 42]],
};

function spawnWraith(G) {
  const e = spawnAir('wraith', () => [W / 2, -130], {
    ai: wraithAI, draw: drawWraith, ws: 'enter', wt: 0, reveal: 1, invuln: true, rot: Math.PI, vx: 0, vy: 0,
    tx: W / 2, ty: 170, wpT: 0, atkT: 2.4, k: 0, la: Math.PI, bank: 0, markT: 4,
  });
  e.x = W / 2; e.y = -130;
  G.wraith = e;
  return e;
}

function wraithPick(e) {
  const p = Game.player;
  e.tx = clamp(p.x + rand(-200, 200), 120, W - 120);
  e.ty = rand(110, 260);
  e.wpT = rand(1.6, 2.6);
}
function wraithSteer(e, tx, ty, maxV, acc, dt) {
  let dvx = (tx - e.x) * 2, dvy = (ty - e.y) * 2;
  const l = Math.hypot(dvx, dvy);
  if (l > maxV) { dvx *= maxV / l; dvy *= maxV / l; }
  let ax = dvx - e.vx, ay = dvy - e.vy;
  const al = Math.hypot(ax, ay), lim = acc * dt;
  if (al > lim) { ax *= lim / al; ay *= lim / al; }
  e.vx += ax; e.vy += ay;
  e.x += e.vx * dt; e.y += e.vy * dt;
}

function wraithAI(e, dt) {
  const G = Game, p = G.player, R = G.nl;
  e.wt += dt;
  const live = G.state === 'play' && p.alive;
  const ph2 = e.hp < e.def.hp * WR.JAM;
  if (ph2 && !e.ph2 && e.ws !== 'enter') {
    e.ph2 = true; R.jam = true; Sfx.alarm();
    G.say('enemy', 'Wraith, engaging jammers.', 'talk');
    G.later(1.0, () => G.say('tinker', "My scope's full of snow, Lead! It's jamming us! I'll put a marker on it whenever I get a look.", 'tip'));
  }
  switch (e.ws) {
    case 'enter':
      // it comes down out of the dark in plain sight, then fades
      wraithSteer(e, W / 2, 170, 200, 400, dt);
      if (e.wt < 3.2) e.reveal = 1;
      if (e.wt > 4.2) { e.ws = 'prowl'; e.wt = 0; e.invuln = false; wraithPick(e); }
      break;
    case 'prowl':
      e.wpT -= dt;
      if (e.wpT <= 0) wraithPick(e);
      wraithSteer(e, e.tx, e.ty, 140, 260, dt);
      e.la = turnToward(e.la, aimFrom(e.x, e.y), 1.5 * dt);
      e.atkT -= dt;
      if (e.atkT <= 0 && live) wraithAttack(e, ph2);
      break;
    case 'fan':
      wraithSteer(e, e.tx, e.ty, 60, 200, dt);
      nlReveal(e, Math.min(1, e.wt / 0.4));
      if (e.wt > 0.45 && !e.f1) { e.f1 = true; eFan(e.x, e.y + 24, aimFrom(e.x, e.y), WR.FAN + (ph2 ? 4 : 0), 1.5, 200, SPR.bViolet, 7); Sfx.eshot(); }
      if (e.wt > 1.0 && !e.f2) { e.f2 = true; eFan(e.x, e.y + 24, aimFrom(e.x, e.y) + 0.06, WR.FAN + (ph2 ? 4 : 0) - 1, 1.4, 170, SPR.bViolet, 7); Sfx.eshot(); }
      if (e.wt > 1.5) wraithDone(e, ph2);
      break;
    case 'aim': case 'lock': case 'beam': {
      // the beam: an aim line from its nose (which gives it away), then fire
      wraithSteer(e, e.tx, e.ty, 50, 200, dt);
      if (e.ws === 'aim') {
        e.la = turnToward(e.la, aimFrom(e.x, e.y), 1.2 * dt);
        nlReveal(e, 0.45);
        if (e.wt > WR.AIM) { e.ws = 'lock'; e.wt = 0; Sfx.lock(1); }
      } else if (e.ws === 'lock') {
        nlReveal(e, 0.6);
        if (e.wt > WR.LOCK) { e.ws = 'beam'; e.wt = 0; e.once = null; Sfx.beamOn(); G.shake(4); }
      } else {
        nlReveal(e, 0.9);
        burnLine(e, e.x + dirX(e.la) * 40, e.y + dirY(e.la) * 40, e.la, WR.HW, dt, { dmg: 11 });
        if (e.wt > WR.FIRE) wraithDone(e, ph2);
      }
      break;
    }
    case 'salvo':
      wraithSteer(e, e.tx, e.ty, 60, 200, dt);
      nlReveal(e, 0.7);
      if (e.wt > 0.5 && !e.f1) {
        e.f1 = true;
        const n = ngpMslN(WR.SALVO + (ph2 ? 2 : 0));
        for (let k = 0; k < n; k++) G.later(k * 0.13, () => { if (!e.dead && G.state === 'play') launchMissile(e.x + (k % 2 ? 22 : -22), e.y + 10, Math.PI + (k / (n - 1) - 0.5) * 2.4); });
      }
      if (e.wt > 1.6) wraithDone(e, ph2);
      break;
    case 'climb':
      // off the top for a pass down the screen
      wraithSteer(e, e.x, -200, 320, 600, dt);
      if (e.y < -150) { e.ws = 'warn'; e.wt = 0; e.px = clamp(p.x + p.vx * 0.6, 80, W - 80); e.x = e.px; e.vx = 0; e.vy = 0; Sfx.warn(); }
      break;
    case 'warn':
      // a mark at the top where it'll come through
      if (e.wt > 1.1) { e.ws = 'pass'; e.wt = 0; e.vy = WR.PASS; e.y = -120; e.gunT = 0; Sfx.flyby(); }
      break;
    case 'pass':
      e.y += e.vy * dt;
      e.x = lerp(e.x, e.px, 1 - Math.exp(-1.2 * dt));
      nlReveal(e, 0.4);
      e.gunT -= dt;
      if (e.gunT <= 0 && e.y > -40 && e.y < p.y - 40) {
        e.gunT = 0.07;
        for (const s of [-1, 1]) eShot(e.x + s * 70, e.y + 20, Math.PI + s * 0.05, 360, SPR.bViolet, 7, 4.5);
        if (Math.floor(e.wt / 0.07) % 4 === 0) eFan(e.x, e.y + 30, aimFrom(e.x, e.y), 3, 0.5, 240, SPR.bViolet, 7);
      }
      if (e.y > H + 140) { e.ws = 'return'; e.wt = 0; e.y = -130; e.x = rand(150, 450); e.vy = 0; }
      break;
    case 'return':
      wraithSteer(e, W / 2, 180, 240, 500, dt);
      if (e.wt > 1.8) wraithDone(e, ph2);
      break;
  }
  // jammed: Tinker marks it now and then
  if (e.ph2 && G.wing && G.wing.state === 'form' && live) {
    e.markT -= dt;
    if (e.markT <= 0 && e.y > 0 && e.y < H) {
      e.markT = rand(...WR.MARK);
      e.marked = 2.4;
      if (!G.flags.wrMark) { G.flags.wrMark = true; G.say('tinker', "Marker on it! There, Lead!", 'tip'); }
    }
  }
  if (e.marked > 0) { e.marked -= dt; nlReveal(e, 0.85); }
  e.bank = lerp(e.bank, clamp(e.vx / 300, -1, 1), 1 - Math.exp(-5 * dt));
  e.rot = turnToward(e.rot, Math.PI + clamp(angleDiff(Math.PI, e.la), -0.35, 0.35), 2 * dt);
  e.entered = true;
}

function wraithAttack(e, ph2) {
  const G = Game;
  e.k++;
  e.wt = 0; e.f1 = e.f2 = false;
  const seq = G.ngp ? ['fan', 'aim', 'salvo', 'fan', 'climb', 'salvo', 'aim']   // (NG+: a second salvo in the round)
    : ['fan', 'aim', 'salvo', 'fan', 'climb', 'aim'];
  e.ws = seq[e.k % seq.length];
  if (e.ws === 'aim') e.la = aimFrom(e.x, e.y);
  // night fighters come in now and then, more often from half strength
  if (e.k % (ph2 ? 2 : 4) === 0) runWave({ type: 'ghost', xs: [150, 450], shots: 3 });
}
function wraithDone(e, ph2) {
  e.ws = 'prowl'; e.wt = 0; wraithPick(e);
  e.atkT = (ph2 ? rand(0.6, 0.9) : rand(0.9, 1.25)) / Game.diff;
}
function wraithDamage(e, dmg) { nlReveal(e, 0.95); }

function wraithDown(e) {
  const G = Game;
  G.nl.jam = false;
  G.eBullets.length = 0; G.hazards = [];
  G.say('enemy', 'Wraith is hit... I am going in...', 'talk');
  for (let k = 0; k < 12; k++) G.later(k * 0.12, () => explosion(e.x + rand(-110, 110), e.y + rand(-30, 30) + k * 6, rand(20, 38)));
  G.shake(14);
  G.later(1.8, () => G.onBossKilled());
}

function drawWraith(ctx, e) {
  const a = cloakAlpha(e), s = SPR.wraith, sx = 1 - Math.abs(e.bank) * 0.15;
  drawSpr(ctx, s, e.x, e.y, e.rot, 1, a, sx);
  if (e.flash > 0) drawSpr(ctx, s, e.x, e.y, e.rot, 1, 0.5, sx, 'white');
  if (a > 0.25) {
    ctx.globalCompositeOperation = 'lighter';
    for (const k of [-26, -10, 10, 26]) {
      const x = e.x - dirX(e.rot) * 32 + Math.cos(e.rot) * k, y = e.y - dirY(e.rot) * 32 + Math.sin(e.rot) * k;
      ctx.globalAlpha = a * 0.6; ctx.drawImage(SPR.glowV ? SPR.glowV.img : SPR.glowO.img, x - 5, y - 5, 10, 10);
    }
    // its eye, brighter as it aims
    const aiming = e.ws === 'aim' || e.ws === 'lock' || e.ws === 'beam';
    const ex = e.x + dirX(e.la) * 40, ey = e.y + dirY(e.la) * 40, r = aiming ? 9 + 3 * Math.sin(Game.t * 30) : 4;
    ctx.globalAlpha = Math.max(a, aiming ? 1 : 0);
    ctx.drawImage((aiming ? SPR.glowW : SPR.glowR).img, ex - r, ey - r, r * 2, r * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
function drawWraithLines(ctx, G) {
  const e = G.wraith;
  if (!e || e.dead) return;
  const ex = e.x + dirX(e.la) * 40, ey = e.y + dirY(e.la) * 40;
  if (e.ws === 'aim') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, false, clamp(e.wt / WR.AIM + 0.3, 0.3, 1));
  else if (e.ws === 'lock') drawAimLine(ctx, ex, ey, e.la, BEAM_FAR, true);
  else if (e.ws === 'beam') drawBeam(ctx, ex, ey, e.la, BEAM_FAR, WR.HW, clamp((WR.FIRE - e.wt) / 0.12, 0, 1));
  else if (e.ws === 'warn' && Math.floor(G.t * 8) % 2 === 0) {
    // where it'll come through
    ctx.fillStyle = PC.redHi; ctx.globalAlpha = 0.85;
    for (const s of [-70, 70]) { ctx.beginPath(); ctx.moveTo(e.px + s - 9, 6); ctx.lineTo(e.px + s + 9, 6); ctx.lineTo(e.px + s, 20); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 0.18; ctx.fillRect(e.px - 80, 0, 160, H);
    ctx.globalAlpha = 1;
  }
}

// --- art ----------------------------------------------------------------------
function drawNlStationSpr(g) {
  // a squat radar block on the rocks: concrete, snow on the roof, a red stripe
  g.beginPath(); g.roundRect(-22, -20, 44, 40, 4); fillStroke(g, linGrad(g, 0, -20, 0, 20, ['#77786f', '#3f403b']), '#0e0f0d', 1);
  g.fillStyle = 'rgba(235,233,224,0.75)'; g.fillRect(-22, -20, 44, 6);
  g.fillStyle = '#2b2c26'; g.fillRect(-14, -10, 28, 20);
  g.beginPath(); g.arc(0, -6, 8, 0, TAU); fillStroke(g, '#4c4d46', '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-22, 12, 44, 3);
  for (const x of [-17, 17]) { g.fillStyle = '#1b1d1a'; g.fillRect(x - 1, 2, 2, 10); }
}
function drawNlDishSpr(g) {
  // a long bar antenna on a mast
  g.beginPath(); g.roundRect(-19, -4, 38, 7, 2); fillStroke(g, linGrad(g, 0, -4, 0, 4, ['#8a8a80', '#4c4c46']), '#0e0f0d', 0.8);
  g.fillStyle = '#2b2c26'; for (let x = -16; x < 17; x += 4) g.fillRect(x, -2, 2, 3);
  g.beginPath(); g.arc(0, 1, 3, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.6);
  g.fillStyle = PC.redHi; g.fillRect(17, -3, 2, 2);
}
function drawGhostSpr(g) {
  // a faceted night fighter, nose up: flat angles, no curves
  both(s => {
    polyS(g, [[0, -24], [7, -8], [22, 8], [21, 12], [8, 9], [9, 18], [0, 16]], s);
    fillStroke(g, linGrad(g, 0, -24, 0, 18, ['#3e3a46', '#1a181e']), '#0e0f0d', 0.8);
    polyS(g, [[7, -8], [22, 8], [12, 6]], s); g.fillStyle = 'rgba(120,110,140,0.25)'; g.fill();
    polyS(g, [[5, 10], [9, 18], [6, 18]], s); fillStroke(g, '#24222a', '#0e0f0d', 0.5);
  });
  g.fillStyle = '#5a4f66'; g.beginPath(); g.moveTo(0, -18); g.lineTo(3, -9); g.lineTo(-3, -9); g.closePath(); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-1, 2, 2, 6);
}
function drawWraithSpr(g) {
  // a flying wing, nose up: saw-tooth trailing edge, engines buried on top
  symPath(g, [[0, -44], [30, -22], [118, 18], [118, 28], [86, 26], [62, 40], [30, 30], [0, 42]]);
  fillStroke(g, linGrad(g, 0, -44, 0, 42, ['#3a3642', '#1c1a20', '#121115']), '#0e0f0d', 1.2);
  // facets: a ridge down the middle and panel lines out along each wing
  g.strokeStyle = 'rgba(120,110,140,0.35)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, -40); g.lineTo(0, 38); g.stroke();
  both(s => {
    g.beginPath(); g.moveTo(10 * s, -26); g.lineTo(100 * s, 20); g.stroke();
    g.beginPath(); g.moveTo(18 * s, 6); g.lineTo(80 * s, 22); g.stroke();
    // intakes and exhaust slots on top
    polyS(g, [[14, -8], [28, -2], [28, 4], [14, 0]], s); fillStroke(g, '#0e0f0d', '#0e0f0d', 0.5);
    polyS(g, [[8, 26], [26, 22], [28, 28], [10, 32]], s); fillStroke(g, '#2a1e30', '#0e0f0d', 0.5);
  });
  g.fillStyle = '#6a5c78'; g.beginPath(); g.moveTo(0, -36); g.lineTo(6, -24); g.lineTo(-6, -24); g.closePath(); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-2, -4, 4, 14);
}
function buildNorthlightSprites() {
  SPR.nlStation = new PSprite(48, 44, drawNlStationSpr);
  SPR.nlDish = new PSprite(42, 12, drawNlDishSpr);
  SPR.ghost = new PSprite(50, 46, drawGhostSpr);
  SPR.wraith = new PSprite(242, 92, drawWraithSpr);
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function northlightInit(G) {
  G.nl = { a: 0, blips: [], spotCD: 0, jam: false };
  G.wraith = null;
  G.lights = [];
  act4Init(G);
  wingInit(G);
}

function northlightUpdate(G, dt) {
  act4Update(G, dt);
  const R = G.nl;
  R.spotCD = Math.max(0, R.spotCD - dt);
  nlSweep(G, dt);
  tickStealth(G, dt);
  // lamps: the stations' red beacons, blinking
  G.lights = [];
  for (const o of G.ground) {
    if (o.kind !== 'nlradar' || o.dead || !o.active || o.sy < -40 || o.sy > H + 40) continue;
    G.lights.push({ x: o.sx, y: o.sy, r: 46, a: Math.floor(G.t * 1.5 + o.x) % 2 ? 0.75 : 0.35 });
  }
  // (for the test pilot: the line each beam is about to sweep)
  for (const o of G.ground) if (o.kind === 'nlradar' && !o.dead && o.active && o.beam !== undefined && o.sy > -20 && o.sy < H - 110) G.hazards.push({ lane: true, x: o.sx, y: o.sy, ang: o.beam + o.sw * 0.12, hw: 22 });
  const e = G.wraith;
  if (e && !e.dead && (e.ws === 'aim' && e.wt > WR.AIM * 0.4 || e.ws === 'lock' || e.ws === 'beam')) G.hazards.push({ lane: true, x: e.x, y: e.y, ang: e.la, hw: WR.HW + 16 });
  if (e && !e.dead && (e.ws === 'warn' || e.ws === 'pass')) G.hazards.push({ lane: true, x: e.px, y: -40, ang: Math.PI, hw: 90 });
}

function northlightStartBoss(G) {
  G.targetScroll = NL.SCROLL;
  G.showBanner('WARNING', 'The Wraith', 3.5, PC.redHi);
  Sfx.alarm();
  G.later(1.0, () => G.say('tinker', "Something huge on the sweep, Lead. It was there, then it wasn't.", 'brief'));
  G.later(2.4, () => spawnWraith(G));
  G.later(3.2, () => G.say('sand', "That's the Wraith, a flying wing the radar can't see. It shows itself when it fires, so hit it then. And keep your sweep on it.", 'brief'));
  G.engageWhen(() => G.wraith && G.wraith.ws !== 'enter');
  loopWaves(G, [
    { type: 'ghost', xs: [180, 420] }, { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'kite', xs: [200, 400] },
    { type: 'hover', xs: [170, 430], drop: 'repair' }, { type: 'ghost', xs: [150, 450] }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 11, () => G.wraith && !G.wraith.dead, 14);
}

function northlightBar(G) {
  const e = G.wraith;
  if (!e || e.dead) return null;
  return ['THE WRAITH', e.hp / e.def.hp, G.nl.jam ? 'JAMMING' : e.reveal > 0.5 ? 'VISIBLE' : 'CLOAKED'];
}

function northlightDrawSky(ctx, G) {
  drawAurora(ctx, G);
  drawNlBeams(ctx, G);
  drawNlSweep(ctx, G);
  // jammed: snow across the picture
  if (G.nl.jam && G.state === 'play') {
    ctx.fillStyle = 'rgba(143,191,92,0.18)';
    for (let k = 0; k < 40; k++) ctx.fillRect(rand(0, W), rand(0, H), rand(4, 18), 1.5);
  }
}
function northlightDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
  drawWraithLines(ctx, G);
}
