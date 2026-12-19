'use strict';
// ---------------------------------------------------------------------------
// Operation Thunderhead (Act II, mission 10): stop the bomber stream.
// With the Kessel line dark, the Directorate strikes back at Harrow Field.
// A stream of Thunderhead heavy bombers comes south over the cloud deck,
// led by the Colossus. Air only: there is nothing on the ground to hit, so
// bombs burst at altitude and catch aircraft instead (mission.airBurst).
//   Thunderheads fly down the screen, through you and out the bottom. The
//     nose gun covers what's ahead of it, the tail gunner what's behind;
//     abeam is the quiet side. Every one that gets out the bottom alive is a
//     bomb load on Harrow.
//   The Colossus: six engines, two dorsal flak turrets, a nose gun, a belly
//     full of bombs that burst into flak, and parasite fighters under the
//     wings. Each engine you shoot off tears a piece out of the hull.
// ---------------------------------------------------------------------------

const TH = { BOSS: 9900, STRAG: 5450, GEN_END: 13500, SCROLL: 52 };
const TH_STOPS = [[-1e9, [150, 145, 128]], [1e9, [146, 141, 126]]];

// ---------------------------------------------------------------------------
// The cloud deck: billows, and now and then a hole down to the country below
// ---------------------------------------------------------------------------
// (o: Cloudbreak's deck, higher and longer: its own length, colours and gaps)
function generateThunderhead(seed, o = {}) {
  const R = makeRng(seed ^ (o.salt || 0x71374491)), END = o.end || TH.GEN_END;
  const m = { seed, stops: o.stops || TH_STOPS, paint: paintThunderhead, onWater: () => true, onRoad: () => false, reserved: () => true, bands: o.bands, shade: o.shade, gapCol: o.gapCol };
  m.roadX = () => -999; m.roadDX = () => 0; m.road0 = 1e9; m.road1 = -1e9;
  m.gaps = [];
  for (let d = 500; d < END; d += R.range(o.gapMin || 300, o.gapMax || 620)) {
    m.gaps.push({ x: R.range(40, 560), d, rx: R.range(46, 110), ry: R.range(34, 80), a: R.range(-0.5, 0.5), s: R.int(0, 1e6) });
  }
  const inGap = (x, d, k) => m.gaps.some(g => ((x - g.x) / g.rx) ** 2 + ((d - g.d) / g.ry) ** 2 < k);
  // cloud lobes: x, d, radius, h (how high it stands), and the cloud it belongs to:
  // each cloud is painted as one soft mass, so its lobes melt together
  m.puffs = [];
  let gid = 0, gh = 0, gd = 0;
  const lobe = (x, d, r, h) => { if (!inGap(x, d, 0.9)) m.puffs.push({ x, d, r, h, g: gid, gh, gd }); };
  // low drifts filling the deck between the heads: strings of small lobes lying east-west
  for (let d = -300; d < END; d += R.range(26, 44)) {
    gid++; gh = R.range(0, 0.15); gd = d;
    const cx = R.range(-40, 640), n = R.int(4, 8), len = R.range(40, 110);
    for (let i = 0; i < n; i++) {
      const u = n > 1 ? i / (n - 1) - 0.5 : 0;
      lobe(cx + u * len + R.range(-6, 6), d + R.range(-9, 9), R.range(10, 22) * (1 - Math.abs(u) * 0.7), gh);
    }
  }
  // cumulus heads: a heap of lobes, highest in the middle, a fringe of small ones round the edge
  for (let d = -300; d < END; d += R.range(50, 85)) {
    for (let k = 0, n = R.int(1, 2); k < n; k++) {
      const cx = R.range(-40, 640), cd = d + R.range(-30, 30), rr = R.range(42, 84);
      gid++; gh = 1 + R() * 0.5; gd = cd;
      lobe(cx, cd, rr * 0.6, 1);
      for (let i = 0, n2 = R.int(7, 11); i < n2; i++) {
        const a = R() * TAU, u = R.range(0.25, 0.7);
        lobe(cx + Math.cos(a) * rr * u, cd + Math.sin(a) * rr * u * 0.85, rr * R.range(0.3, 0.5), 0.9 - u * 0.6);
      }
      for (let i = 0, n3 = R.int(9, 14); i < n3; i++) {
        const a = R() * TAU, u = R.range(0.72, 0.98);
        lobe(cx + Math.cos(a) * rr * u, cd + Math.sin(a) * rr * u * 0.85, rr * R.range(0.15, 0.27), 0.36 - (u - 0.72));
      }
    }
  }
  m.puffs.sort((a, b) => a.d - b.d);
  return m;
}

function paintThunderhead(g, c) {
  const { m, d0, d1, near } = c;
  // holes in the deck: dark country far below, fields and a road
  for (const gp of m.gaps) {
    if (!near(gp.d, gp.ry + 20)) continue;
    g.save(); g.translate(gp.x, -gp.d); g.rotate(gp.a);
    g.beginPath(); g.ellipse(0, 0, gp.rx, gp.ry, 0, 0, TAU);
    const gc = m.gapCol || ['#2f3a28', '#3b4a2a', '#364024'];
    g.fillStyle = gc[0]; g.fill();
    g.clip();
    const r = makeRng(gp.s);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = r() < 0.5 ? gc[1] : gc[2];
      g.fillRect(r.range(-gp.rx, gp.rx), r.range(-gp.ry, gp.ry), r.range(14, 30), r.range(10, 22));
    }
    g.strokeStyle = '#4a4c46'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-gp.rx, r.range(-gp.ry, gp.ry)); g.lineTo(gp.rx, r.range(-gp.ry, gp.ry)); g.stroke();
    if (r() < 0.5) { g.strokeStyle = '#2c444c'; g.lineWidth = 3; g.beginPath(); g.moveTo(r.range(-gp.rx, gp.rx), -gp.ry); g.quadraticCurveTo(0, 0, r.range(-gp.rx, gp.rx), gp.ry); g.stroke(); }
    // the edge of the hole is in the cloud's own shadow
    g.strokeStyle = 'rgba(14,15,13,0.35)'; g.lineWidth = 14;
    g.beginPath(); g.ellipse(0, 0, gp.rx, gp.ry, 0, 0, TAU); g.stroke();
    g.restore();
  }
  // the clouds, low drifts first and the tallest heads last
  const groups = new Map();
  for (let i = lowerBound(m.puffs, d0 - 100); i < m.puffs.length && m.puffs[i].d < d1 + 100; i++) {
    const q = m.puffs[i];
    let grp = groups.get(q.g);
    if (!grp) groups.set(q.g, grp = { g: q.g, gh: q.gh, gd: q.gd, lobes: [] });
    grp.lobes.push(q);
  }
  const list = [...groups.values()].sort((a, b) => a.gh - b.gh || a.gd - b.gd || a.g - b.g);
  // a soft shadow the heads cast on the deck, down-sun
  for (const [off, a] of [[18, 0.14], [10, 0.2]]) {
    const sh = new Path2D();
    for (const grp of list) if (grp.gh >= 1) for (const q of grp.lobes) { sh.moveTo(q.x + off + q.r, -q.d + off * 1.2); sh.arc(q.x + off, -q.d + off * 1.2, q.r, 0, TAU); }
    g.fillStyle = `rgba(${m.shade || '88,84,72'},${a})`; g.fill(sh);
  }
  // each cloud lit from the north-west, in flat bands laid over the whole mass:
  // shaded underside, body, sunlit side, and a bright crown on the tall lobes.
  // The bands follow the outline of the heap, not each lobe, so it reads as
  // one fluffy cloud instead of a bunch of balls.
  const BANDS = m.bands || [
    // dx, dy, radius (all × r), colour, lowest lobe that gets it
    [0.13, 0.17, 1.0, [134, 129, 114], 0],
    [0.0, 0.0, 0.95, [174, 168, 150], 0],
    [-0.15, -0.19, 0.8, [206, 200, 181], 0],
    [-0.26, -0.32, 0.5, [232, 226, 206], 0.45],
  ];
  const col = (c, k) => `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
  for (const grp of list) {
    const k = grp.gh >= 1 ? 1 : 0.93;
    for (const [dx, dy, rk, c, hMin] of BANDS) {
      const p = new Path2D();
      let any = false;
      for (const q of grp.lobes) {
        if (q.h < hMin) continue;
        const r = q.r * rk, x = q.x + dx * q.r, y = -q.d + dy * q.r;
        p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); any = true;
      }
      if (any) { g.fillStyle = col(c, k); g.fill(p); }
    }
  }
  return null;
}

// thin cloud drifting past between you and the deck (drawn over the aircraft)
function wispUpdate(G, dt) {
  if (!G.wisps) G.wisps = [];
  while (G.wisps.length < 5) G.wisps.push(newWisp(rand(-H, H)));
  for (const w of G.wisps) {
    w.y += (G.scroll * w.v + 30) * dt;
    if (w.y > H + 80) Object.assign(w, newWisp(rand(-280, -80)));
  }
}
// a wisp is a loose string of soft puffs
function newWisp(y) {
  const w = rand(70, 150), n = Math.round(w / 22) + 2, blobs = [];
  for (let i = 0; i < n; i++) blobs.push([rand(-w, w), rand(-12, 12), rand(26, 46), rand(0.6, 1)]);
  return { x: rand(-60, W + 60), y, v: rand(1.5, 2.2), blobs };
}
function drawWisps(ctx, G) {
  const img = SPR.glowW.img;
  for (const w of G.wisps || []) {
    for (const [dx, dy, r, a] of w.blobs || []) {
      ctx.globalAlpha = 0.2 * a;
      ctx.drawImage(img, w.x + dx - r, w.y + dy - r * 0.7, r * 2, r * 1.4);
    }
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Art: the Thunderhead heavy bomber and the Colossus (both nose toward +y on
// screen; the Thunderhead is drawn nose-up and turned, the Colossus as is)
// ---------------------------------------------------------------------------
const TH_ENG = [24, 48];
function drawThunder(g) {
  const hull = linGrad(g, -9, 0, 9, 0, ['#2a2d22', '#5c6640', '#3d4329']);
  // wings: leading edge swept a little back
  symPath(g, [[0, -14], [76, 0], [78, 6], [76, 11], [0, 16]]);
  fillStroke(g, linGrad(g, 0, -12, 0, 16, ['#4c5433', '#3d4329', '#2a2d22']), '#0b0c0a', 1);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.8;
  for (const x of [34, 58]) both(s => { g.beginPath(); g.moveTo(s * x, -6 + x * 0.14); g.lineTo(s * x, 13); g.stroke(); });
  // engines and nacelles, forward of the leading edge
  for (const ex of TH_ENG) both(s => {
    const x = s * ex, y = -12 + ex * 0.16;
    g.beginPath(); g.roundRect(x - 5, y - 10, 10, 26, 3); fillStroke(g, linGrad(g, x - 5, 0, x + 5, 0, ['#1b1d1a', '#4a4c46', '#1b1d1a']), '#0b0c0a', 0.7);
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(x, y - 9, 6, 2.4, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(160,156,141,0.6)'; g.fillRect(x - 6, y - 10, 12, 1);
  });
  // tailplane and fin
  symPath(g, [[0, 38], [30, 44], [30, 51], [0, 50]]);
  fillStroke(g, '#3d4329', '#0b0c0a', 0.8);
  // fuselage
  g.beginPath(); g.moveTo(0, -56); g.quadraticCurveTo(10, -46, 9, -26); g.lineTo(8, 46); g.quadraticCurveTo(4, 56, 0, 57);
  g.quadraticCurveTo(-4, 56, -8, 46); g.lineTo(-9, -26); g.quadraticCurveTo(-10, -46, 0, -56); g.closePath();
  fillStroke(g, hull, '#0b0c0a', 1);
  g.fillStyle = '#5c6640'; g.fillRect(-1, 30, 2, 22);
  // glazed nose, dorsal turret, tail turret
  g.fillStyle = '#2c444c'; g.beginPath(); g.ellipse(0, -48, 5, 6, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(143,184,201,0.6)'; g.fillRect(-2, -52, 2, 4);
  g.fillStyle = '#383a35'; g.beginPath(); g.arc(0, -4, 5, 0, TAU); g.fill();
  g.fillStyle = '#1b1d1a'; g.fillRect(-1, -12, 2, 8);
  g.fillStyle = '#2c444c'; g.beginPath(); g.arc(0, 52, 4, 0, TAU); g.fill();
  // the Directorate band and wing markings
  g.fillStyle = EN_RED; g.fillRect(-9, 20, 18, 3);
  both(s => { g.fillStyle = EN_RED; g.fillRect(s * 64 - 3, 0, 6, 8); g.fillStyle = '#d3cbb4'; g.fillRect(s * 64 - 1, 2, 2, 4); });
}

// Colossus geometry, in screen space with the nose toward +y
const COL = {
  HULL: 1400, ENG: 120, TUR: 150, NOSE: 160, ENG_HULL: 100,
  SPAN: 178, Y: 200,
  lead: x => lerp(30, 2, clamp((Math.abs(x) - 22) / 156, 0, 1)),
  trail: x => lerp(-12, -10, clamp((Math.abs(x) - 22) / 156, 0, 1)),
  engX: [-150, -108, -60, 60, 108, 150],
  turX: [-30, 30],
};
function drawColossus(g) {
  // wings, swept back toward the tail (-y)
  g.beginPath();
  g.moveTo(-22, 32); g.lineTo(-COL.SPAN, 4); g.lineTo(-COL.SPAN - 2, -4); g.lineTo(-COL.SPAN, -10); g.lineTo(-22, -14);
  g.lineTo(22, -14); g.lineTo(COL.SPAN, -10); g.lineTo(COL.SPAN + 2, -4); g.lineTo(COL.SPAN, 4); g.lineTo(22, 32); g.closePath();
  fillStroke(g, linGrad(g, 0, 30, 0, -14, ['#5c6640', '#3d4329', '#232519']), '#0b0c0a', 1.2);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (const x of [40, 84, 130, 164]) both(s => { g.beginPath(); g.moveTo(s * x, COL.lead(x) - 2); g.lineTo(s * x, COL.trail(x) + 1); g.stroke(); });
  g.fillStyle = 'rgba(102,76,52,0.5)';
  for (const [x, y, rx, ry] of [[-120, 6, 26, 6], [70, 10, 22, 7], [150, 0, 14, 5], [-40, 14, 12, 8]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  // tailplane
  g.beginPath(); g.moveTo(-10, -62); g.lineTo(-66, -72); g.lineTo(-66, -82); g.lineTo(66, -82); g.lineTo(66, -72); g.lineTo(10, -62); g.closePath();
  fillStroke(g, linGrad(g, 0, -62, 0, -82, ['#4c5433', '#2a2d22']), '#0b0c0a', 1);
  // fuselage
  g.beginPath(); g.moveTo(0, 80); g.quadraticCurveTo(19, 66, 18, 30); g.lineTo(16, -70); g.quadraticCurveTo(10, -88, 0, -90);
  g.quadraticCurveTo(-10, -88, -16, -70); g.lineTo(-18, 30); g.quadraticCurveTo(-19, 66, 0, 80); g.closePath();
  fillStroke(g, linGrad(g, -18, 0, 18, 0, ['#232519', '#4c5433', '#6a7445', '#3d4329', '#1b1d1a']), '#0b0c0a', 1.2);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
  for (let y = -60; y < 60; y += 14) { g.beginPath(); g.moveTo(-15, y); g.lineTo(15, y); g.stroke(); }
  // the flight deck glazing near the nose
  g.fillStyle = '#2c444c'; g.beginPath(); g.ellipse(0, 54, 10, 7, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(143,184,201,0.55)'; for (const x of [-6, -2, 2]) g.fillRect(x, 50, 2, 5);
  // bands and markings
  g.fillStyle = EN_RED; g.fillRect(-18, -40, 36, 5);
  both(s => {
    g.fillStyle = EN_RED; g.beginPath(); g.arc(s * 140, -3, 7, 0, TAU); g.fill();
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.arc(s * 140, -3, 3, 0, TAU); g.fill();
  });
}
function drawColEngine(g) {
  g.beginPath(); g.roundRect(-7, -16, 14, 30, 4); fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#1b1d1a', '#5c5d55', '#1b1d1a']), '#0b0c0a', 0.8);
  g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(0, 13, 7, 3, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(160,156,141,0.7)'; g.fillRect(-7, 11, 14, 1.2);
  g.fillStyle = '#383a35'; g.fillRect(-5, -14, 10, 4);
}

function buildThunderheadSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.thunder = P(162, 118, drawThunder);
  SPR.colossus = P(372, 184, drawColossus);
  SPR.colEngine = P(18, 36, drawColEngine);
}

// ---------------------------------------------------------------------------
// The Thunderhead: down the screen and out, nose gun ahead, tail gun behind
// ---------------------------------------------------------------------------
AIR_TYPES.thunder = {
  spr: 'thunder', hp: 260, r: 30, score: 2500, credits: 350, size: 70, faceDown: true, big: true, noGlow: true,
  hull: [[0, -56], [9, -42], [9, -14], [76, 0], [78, 6], [76, 11], [8, 16], [8, 38], [30, 44], [30, 51], [8, 52], [0, 57]],
};

function spawnThunder(x, speed = 48) {
  return spawnAir('thunder', Paths.slow(x, speed), {
    tag: 'stream', ai: thunderAI, draw: drawThunderAir, shadowOff: [34, 56],
    noseT: rand(0.8, 1.6), tailT: rand(0.8, 1.6), nb: 0, nbT: 0, tb: 0, tbT: 0, muzN: 0, muzT: 0,
  });
}

function thunderAI(e, dt) {
  const G = Game, p = G.player;
  const [nx, ny] = e.path(e.t);
  e.x = nx; e.y = ny; e.rot = Math.PI;
  e.muzN -= dt; e.muzT -= dt;
  if (e.y > -40 && e.y < H + 40) e.entered = true;
  if (e.entered && e.y > H + 100) { e.dead = true; if (G.mission.id === 'thunderhead') streamLeak(G, e); return; }
  if (!p.alive || G.state !== 'play') return;
  const sp = G.lit > 0 ? LIT_FIRE : 1;
  // the nose gun covers the cone ahead (below); the tail gunner the cone behind
  const nX = e.x, nY = e.y + 50, tX = e.x, tY = e.y - 52;
  const toN = aimFrom(nX, nY), toT = aimFrom(tX, tY);
  if (e.nb > 0) {
    e.nbT -= dt;
    if (e.nbT <= 0) { e.nb--; e.nbT = 0.13; e.muzN = 0.06; eShot(nX, nY, toN + rand(-0.04, 0.04), 230, SPR.bOrange, 5); Sfx.eshot(); }
  } else {
    e.noseT -= dt * sp;
    if (e.noseT <= 0 && e.y > 10 && Math.abs(angleDiff(toN, Math.PI)) < 0.9) { e.nb = 3; e.nbT = 0; e.noseT = rand(2.5, 3.1) / G.diff; }
  }
  if (e.tb > 0) {
    e.tbT -= dt;
    if (e.tbT <= 0) { e.tb--; e.tbT = 0.1; e.muzT = 0.05; eShot(tX, tY, toT + rand(-0.05, 0.05), 260, SPR.bOrange, 5); Sfx.eshot(); }
  } else {
    e.tailT -= dt * sp;
    if (e.tailT <= 0 && e.y < H - 30 && Math.abs(angleDiff(toT, 0)) < 0.9) {
      e.tb = 4; e.tbT = 0; e.tailT = rand(2.4, 2.9) / G.diff;
      if (!G.flags.tailTip) { G.flags.tailTip = true; G.say('tinker', "Tail gunner's on you, Lead! Don't sit behind them. Come at them from the side!", 'chatter'); }
    }
  }
}

function drawThunderAir(ctx, e) {
  ctx.globalCompositeOperation = 'lighter';
  for (const ex of TH_ENG) for (const s of [-1, 1]) {
    const fl = rand(0.8, 1.2);
    ctx.drawImage(SPR.glowO.img, e.x + s * ex - 5 * fl, e.y - 18 - 8 * fl, 10 * fl, 14 * fl);
  }
  if (e.muzN > 0) ctx.drawImage(SPR.glowY.img, e.x - 8, e.y + 48, 16, 16);
  if (e.muzT > 0) ctx.drawImage(SPR.glowY.img, e.x - 8, e.y - 66, 16, 16);
  ctx.globalCompositeOperation = 'source-over';
  drawSpr(ctx, SPR.thunder, e.x, e.y, e.rot);
  if (e.flash > 0) drawSpr(ctx, SPR.thunder, e.x, e.y, e.rot, 1, 0.5, 1, 'white');
  if (e.hp < e.def.hp * 0.5 && chance(0.25)) smokePuff(e.x + pick([-48, -24, 24, 48]), e.y - 14, rand(5, 9), { layer: 'high', vy: -60, alpha: 0.5 });
}

function streamLeak(G, e) {
  if (G.state !== 'play') return;
  G.leaks = (G.leaks || 0) + 1;
  const n = G.leaks;
  if (n === 1) G.say('tinker', "One's through, Lead! Harrow, you've got a heavy coming your way!", 'chatter');
  else if (n === 3) G.say('control', "Kestrel, three heavies are past you. Harrow is taking bombs. Stop the rest!", 'chatter');
  else if (n === 5) G.say('control', "Five through! The runway's cratered, Kestrel. We can't take many more.", 'chatter');
}

WAVE_TYPES.thunder = (w, at) => {
  w.xs.forEach((x, i) => at(i * 0.9, () => spawnThunder(x, w.speed || 48)));
  if (w.escorts) for (const s of [-1, 1]) at(1.4, () => spawnAir('dart', Paths.sine(clamp(W / 2 + s * 200, 60, 540), 50, 1.4, 130, s > 0 ? 0 : Math.PI)));
};

// ---------------------------------------------------------------------------
// The Colossus
// ---------------------------------------------------------------------------
function spawnColossus(G) {
  const part = (hp, ox, oy, extra) => Object.assign({ hp, max: hp, ox, oy, alive: true, flash: 0, muzzle: 0 }, extra);
  G.boss = {
    impl: COLOSSUS, x: W / 2, y: -220, t: 0, state: 'enter', hp: COL.HULL, maxHp: COL.HULL, flash: 0,
    engines: COL.engX.map(x => part(COL.ENG, x, COL.lead(x) - 4, { eng: true })),
    turrets: COL.turX.map((x, i) => part(COL.TUR, x, -2, { rot: Math.PI, fireT: 3 + i * 1.6 })),
    nose: part(COL.NOSE, 0, 68, { rot: Math.PI, fireT: 2, burst: 0, burstT: 0 }),
    bombT: 5, paraT: 9, fanT: 2.6, side: 1, ph2: false, noBump: true, bump: [176, 36], dyingT: 0,
  };
  Sfx.flyby();
}

const colParts = b => [...b.engines, ...b.turrets, b.nose];

const COLOSSUS = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    for (const q of colParts(b)) { q.flash -= dt; q.muzzle -= dt; }
    const lost = b.engines.filter(q => !q.alive).length;
    if (b.state === 'enter') {
      const u = clamp(b.t / 5, 0, 1);
      b.y = lerp(-220, COL.Y, easeOutCubic(u));
      if (u >= 1) { b.state = 'fight'; b.t = 0; b.noBump = false; colEscorts(G); }
    } else if (b.state === 'fight') {
      // each engine lost narrows her sway and drops her lower: glide into it
      // (and accumulate the sway's phase), so nothing jumps when a part goes
      b.sway = (b.sway || 0) + dt * 0.24 * (b.ph2 ? 1.3 : 1);
      b.swayA = approach(b.swayA ?? 120, 120 - lost * 10, 0.7, dt);
      b.sag = approach(b.sag || 0, lost * 8, 0.7, dt);
      b.x = W / 2 + b.swayA * Math.sin(b.sway);
      b.y = COL.Y + b.sag + 12 * Math.sin(b.t * 0.6);
      if (p.alive && G.state === 'play') colAttacks(b, dt);
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      b.y += 46 * dt; b.x += 20 * dt * Math.sign(b.x - W / 2 || 1);
      if (chance(dt * 18)) explosion(b.x + rand(-160, 160), b.y + rand(-60, 60), rand(20, 44));
      if (b.dyingT <= 0) {
        for (let k = 0; k < 8; k++) explosion(b.x + rand(-150, 150), b.y + rand(-60, 60), rand(36, 64));
        explosion(b.x, b.y, 130);
        G.whiteout = 0.7; G.shake(24);
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    // burning engines trail smoke and fire
    for (const q of b.engines) {
      if (q.alive) continue;
      if (chance(dt * 16)) smokePuff(b.x + q.ox + rand(-4, 4), b.y + q.oy - 10, rand(6, 12), { layer: 'high', vy: -80, alpha: 0.55 });
      if (chance(dt * 8)) FX.add({ kind: 'glow', spr: SPR.glowO, x: b.x + q.ox, y: b.y + q.oy - 4, size: rand(8, 14), life: 0.15, alpha: 0.9, layer: 'high' });
    }
  },

  hit(b, x, y, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return false;
    const dx = x - b.x, dy = y - b.y;
    for (const q of colParts(b)) {
      if (!q.alive) continue;
      const r = q.eng ? 13 : 12;
      if ((dx - q.ox) ** 2 + (dy - q.oy) ** 2 < r * r) { colPartHit(b, q, dmg); return true; }
    }
    if ((dx * dx) / (18 * 18) + (dy * dy) / (84 * 84) < 1) { this.damage(b, dmg); return true; }
    if (Math.abs(dx) < COL.SPAN && dy < COL.lead(dx) && dy > COL.trail(dx)) { this.damage(b, dmg * 0.5); return true; }
    if (Math.abs(dx) < 66 && dy > -82 && dy < -62) { this.damage(b, dmg * 0.5); return true; }
    return false;
  },

  // a bomb bursting at altitude near it (Thunderhead's bombs air-burst)
  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of colParts(b)) if (q.alive && Math.hypot(x - b.x - q.ox, y - b.y - q.oy) < r + 12) colPartHit(b, q, dmg);
    if (Math.abs(x - b.x) < COL.SPAN + r && Math.abs(y - b.y) < 40 + r) this.damage(b, dmg * 0.5);
  },

  damage(b, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    b.hp -= dmg; b.flash = 0.04;
    if (!b.ph2 && b.hp < b.maxHp * 0.5) {
      b.ph2 = true;
      Game.say('tinker', "She's on fire from wing to wing, Lead! Keep pouring it on!", 'chatter');
      Game.later(2.5, () => Game.say('enemy', 'Colossus to the stream: we are hit hard. Bomb bay, release everything!', 'chatter'));
    }
    if (b.hp <= 0) colDown(b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.colossus, b.x + 50, b.y + 80, 0, 0.86, 0.28, 1, 'shadow');
  },

  draw(ctx, b) {
    ctx.globalCompositeOperation = 'lighter';
    for (const q of b.engines) {
      if (!q.alive) continue;
      const fl = rand(0.8, 1.2);
      ctx.drawImage(SPR.glowO.img, b.x + q.ox - 6 * fl, b.y + q.oy - 30 - 10 * fl, 12 * fl, 18 * fl);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.colossus, b.x, b.y);
    if (b.flash > 0) drawSpr(ctx, SPR.colossus, b.x, b.y, 0, 1, 0.16, 1, 'white');
    for (const q of b.engines) {
      const x = b.x + q.ox, y = b.y + q.oy;
      if (!q.alive) { drawPartWreck(ctx, x, y, 11, 0, q.ox * 0.05 + q.oy * 0.03); continue; }
      drawSpr(ctx, SPR.colEngine, x, y);
      if (q.flash > 0) drawSpr(ctx, SPR.colEngine, x, y, 0, 1, 0.7, 1, 'white');
    }
    for (const q of [...b.turrets, b.nose]) {
      const x = b.x + q.ox, y = b.y + q.oy, sc = q === b.nose ? 0.55 : 0.62;
      if (!q.alive) { drawPartWreck(ctx, x, y, 9, q.rot, q.ox * 0.05 + q.oy * 0.03 + 1); continue; }
      drawSpr(ctx, SPR.bossTurret, x, y, q.rot, sc);
      if (q.flash > 0) drawSpr(ctx, SPR.bossTurret, x, y, q.rot, sc, 0.7, 1, 'white');
      if (q.muzzle > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, x + dirX(q.rot) * 15 - 8, y + dirY(q.rot) * 15 - 8, 16, 16);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    for (const q of colParts(b)) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
    L.push({ ref: b, x: b.x, y: b.y + 10, seek: true });
  },
};

function colPartHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  const x = b.x + q.ox, y = b.y + q.oy;
  explosion(x, y, q.eng ? 34 : 28);
  G.reward(x, y, q.eng ? 1200 : 1000, q.eng ? 160 : 140);
  if (q.eng) {
    COLOSSUS.damage(b, COL.ENG_HULL);
    const lost = b.engines.filter(e => !e.alive).length;
    if (lost === 1) G.say('tinker', "Engine one's burning! She's got five left, Lead!", 'chatter');
    else if (lost === 3) G.say('enemy', 'Colossus: three engines gone, we are losing height! Escort, close in!', 'chatter');
    else if (lost === 6) G.say('tinker', "That's all six! She's gliding, Lead. Finish her!", 'chatter');
  } else if (q === b.nose) G.say('control', "Her nose gun's out, Kestrel!", 'chatter');
}

function colDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 3.2; b.hp = 0; b.noBump = true;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 12000, 1800);
  G.objectiveHit('boss');
  G.stats.airKills++;
  G.say('enemy', 'Colossus is going down! All bombers, jettison and turn for home!', 'chatter');
}

function colAttacks(b, dt) {
  const G = Game, p = G.player, sp = (b.ph2 ? 1.25 : 1) * (G.lit > 0 ? LIT_FIRE : 1);
  // nose gun: aimed bursts of four
  const n = b.nose;
  if (n.alive) {
    const nx = b.x + n.ox, ny = b.y + n.oy;
    n.rot = turnToward(n.rot, aimFrom(nx, ny), 2.4 * dt);
    if (n.burst > 0) {
      n.burstT -= dt;
      if (n.burstT <= 0) { n.burst--; n.burstT = 0.11; n.muzzle = 0.05; eShot(nx + dirX(n.rot) * 14, ny + dirY(n.rot) * 14, n.rot + rand(-0.04, 0.04), 240, SPR.bOrange, 6); Sfx.eshot(); }
    } else {
      n.fireT -= dt * sp;
      if (n.fireT <= 0) { n.burst = 4; n.burstT = 0; n.fireT = rand(2.1, 2.5) / G.diff; }
    }
  }
  // dorsal turrets: aimed flak
  for (const q of b.turrets) {
    if (!q.alive) continue;
    const x = b.x + q.ox, y = b.y + q.oy;
    q.rot = turnToward(q.rot, aimFrom(x, y), 2 * dt);
    q.fireT -= dt * sp;
    if (q.fireT <= 0) {
      q.fireT = rand(4.6, 5.4) / G.diff; q.muzzle = 0.12;
      flakShell(x + dirX(q.rot) * 14, y + dirY(q.rot) * 14, p.x + rand(-30, 30), p.y + rand(-24, 16), 250, 10);
      Sfx.cannon();
    }
  }
  // the bomb bay: bombs that fall and burst into flak
  b.bombT -= dt * sp;
  if (b.bombT <= 0) {
    b.bombT = (b.ph2 ? 4.8 : 6.5) / G.diff;
    const xs = b.ph2 ? [-75, -25, 25, 75] : [-50, 0, 50];
    xs.forEach((ox, i) => G.later(i * 0.18, () => {
      if (!G.boss || G.boss !== b || b.state !== 'fight') return;
      const bx = b.x + ox, by = b.y + 10;
      flakShell(bx, by, bx + rand(-24, 24), by + rand(230, 320), 150, 10);
    }));
    Sfx.bombDrop();
  }
  // parasite fighters off the wing roots
  b.paraT -= dt;
  if (b.paraT <= 0) {
    b.paraT = rand(10, 12);
    for (const s of [-1, 1]) {
      const x0 = b.x + s * 40, y0 = b.y + 20;
      spawnAir('dart', t => [x0 + s * 70 * t + 40 * Math.sin(t * 2), y0 + 220 * t], {});
    }
    if (!G.flags.paraTip) { G.flags.paraTip = true; G.say('tinker', "She's launching fighters off her wings! Little ones, but they bite.", 'chatter'); }
  }
  // burning: fans from the waist, one side then the other
  if (b.ph2) {
    b.fanT -= dt;
    if (b.fanT <= 0) {
      b.fanT = 2.6 / G.diff; b.side = -b.side;
      const gx = b.x + b.side * 20, gy = b.y + 30;
      eFan(gx, gy, aimFrom(gx, gy), 5, 0.55, 185, SPR.bPink, 7);
      Sfx.eshot();
    }
  }
}

// its escort, and transports to keep the racks full
function colEscorts(G) {
  const seq = [
    { type: 'hover', xs: [160, 440], drop: 'repair' }, { type: 'cross', left: true, n: 5 }, { type: 'transport', x: 300, drop: 'ammoMain' },
    { type: 'lancer', xs: [140, 460] }, { type: 'uturn', left: false, n: 5 }, { type: 'transport', x: 200, drop: 'ammoSpecial' },
    { type: 'vulture', xs: [300], drop: 'repair' },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (!b || b.impl !== COLOSSUS || b.state !== 'fight' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(12, next);
  };
  G.later(7, next);
  G.later(2.5, () => G.say('enemy', 'Colossus to escort: the intruders are coming for me. Close up on my wings!', 'chatter'));
}

function thunderheadBar(G) {
  const b = G.boss;
  if (!b || b.impl !== COLOSSUS || b.state === 'dying') return null;
  const parts = colParts(b);
  const hp = Math.max(0, b.hp) + parts.reduce((s, q) => s + (q.alive ? Math.max(0, q.hp) : 0), 0);
  const max = COL.HULL + parts.reduce((s, q) => s + q.max, 0);
  return ['COLOSSUS', hp / max, `ENGINES ${b.engines.filter(q => q.alive).length}/6`];
}

// how many heavies have got past you
function thunderheadDrawHud(ctx, G) {
  const n = G.leaks || 0;
  if (G.state !== 'play' && !n) return;
  const col = n >= 5 ? PC.redHi : n >= 3 ? PC.amber : PC.bone;
  Font.draw(ctx, `PAST YOU: ${n}`, LW - 5, 14, col, { align: 'right' });
}

// ---------------------------------------------------------------------------
// Script
// ---------------------------------------------------------------------------
function thunderheadScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. Radar has the stream: heavy bombers forming up over the highlands, and every one of them is bound for Harrow.");
  brief(40, 'varga', "They'll come through in pairs and threes. Every one that gets past you is a bomb load on our runway. Stop as many as you can.");
  brief(50, 'junoS', "Harrow, Wren flight. Every trainer that'll start is up under the deck, Major. If anything gets past Kestrel, it meets us.");
  chat(1150, 'tinker', "Kestrel Two on your wing. Bram says the bombs will burst at altitude up here, Lead, so they'll still bite.");
  wave(1250, { type: 'column', x: 200, n: 5 });
  wave(1500, { type: 'sine', x: 420, n: 6 });
  wave(1800, { type: 'thunder', xs: [200, 400], escorts: true });
  chat(1900, 'enemy', 'Stream leader to all bombers: fighters ahead. Close up, gunners stand by.');
  wave(2300, { type: 'cross', left: true, n: 6 });
  wave(2600, { type: 'thunder', xs: [300] });
  wave(2700, { type: 'lancer', xs: [150, 450] });
  wave(2950, { type: 'hover', xs: [160, 440], drop: 'repair' });
  wave(3200, { type: 'thunder', xs: [150, 300, 450] });
  wave(3550, { type: 'vulture', xs: [300] });
  wave(3850, { type: 'transport', x: 420, drop: 'ammoMain' });
  wave(4100, { type: 'thunder', xs: [180, 420], escorts: true });
  wave(4500, { type: 'uturn', left: false, n: 6 });
  wave(4800, { type: 'thunder', xs: [120, 480] });
  wave(5050, { type: 'lancer', xs: [300] });
  wave(5300, { type: 'transport', x: 200, drop: 'credits', escorts: true });
  // a straggler slips under the deck, and Wren flight meets it
  S.push({ d: TH.STRAG, fn: thStraggler });
  brief(6800, 'control', "Kestrel, Harrow Control. A second wave is right behind the first, and radar has something very large leading it.");
  wave(7150, { type: 'cross', left: false, n: 6 });
  wave(7400, { type: 'thunder', xs: [150, 300, 450], escorts: true });
  wave(7750, { type: 'vulture', xs: [170, 430], drop: 'repair' });
  wave(8050, { type: 'thunder', xs: [200, 400] });
  wave(8250, { type: 'lancer', xs: [150, 450] });
  wave(8500, { type: 'uturn', left: true, n: 6 });
  wave(8700, { type: 'thunder', xs: [140, 460], escorts: true });
  wave(9000, { type: 'hover', xs: [200, 400], drop: 'repair' });
  brief(9200, 'tinker', "There she is, Lead: the Colossus. Six engines and a gun on every corner. Take her engines off one at a time.");
  S.push({ d: TH.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}
const TH_STREAM = thunderheadScript().reduce((n, s) => n + (s.wave && s.wave.type === 'thunder' ? s.wave.xs.length : 0), 0);

const THUNDERHEAD_OBJECTIVES = [
  { id: 'stream', label: 'Stop the bomber stream', bonus: 400, total: TH_STREAM, frac: 0.7 },
  { id: 'supply', label: 'Shoot down their supply transports', bonus: 100, total: 2, frac: 1 },
  { id: 'boss', label: 'Bring down the Colossus', bonus: 1100, hidden: true, total: 1 },
];

const THUNDERHEAD_ZONES = [[0, 'Over the cloud deck'], [1500, 'The bomber stream'], [6700, 'The second wave'], [9400, 'The Colossus']];

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function thunderheadInit(G) {
  G.leaks = 0; G.wisps = []; G.thStrag = null; G.thPip = null; G.thWrens = null;
  wingInit(G);
}
function thunderheadUpdate(G, dt) {
  wispUpdate(G, dt);
  thStragTick(G, dt);
}

// ---------------------------------------------------------------------------
// Wren flight: the Harrow flying school's trainers, flying the last line
// under the cloud deck. Between the waves a smoking straggler slips down
// under the deck, out of your reach, diving for Harrow. Juno starts to send
// her flight after it, and one of her cadets doesn't wait: he breaks
// formation and brings it down with practice rockets. It doesn't count
// among the bombers that get past you. Under the deck everything is drawn
// smaller and dimmer, under the aircraft and the wisps.
// ---------------------------------------------------------------------------
const TH_LOW = { SC: 0.8, AL: 0.72, HAZE: 0.36 };   // under the deck: scale, alpha, and a wash of cloud over it
function thStraggler(G) {
  if (G.state !== 'play' || G.thStrag) return;
  const p = G.player, x = p.x < W / 2 ? rand(400, 450) : rand(150, 200);
  G.thStrag = { x, y: -70, vx: (W / 2 - x) * 0.04, vy: 46, t: 0, state: 'dive', sc: 0.95, al: 0.95, rot: Math.PI, spin: 0, smokeT: 0 };
  const live = () => G.state === 'play' && G.thStrag;
  // Wren flight comes up into view below you
  G.later(1.6, () => {
    if (!live()) return;
    G.thWrens = [W / 2 - 110, W / 2, W / 2 + 110].map((tx, i) => flightJet({
      spr: 'wren', x: tx, y: H + 60 + Math.abs(i - 1) * 24, state: 'hold', tx, ty: H - 70 + Math.abs(i - 1) * 22, k: 3, damp: 3.4, low: true, sc: TH_LOW.SC, al: TH_LOW.AL, haze: TH_LOW.HAZE,
    }));
  });
  radioCue(G, [
    ['tinker', "Lead, one's slipped under the deck! A straggler, smoking, diving for Harrow. I can't get down to him!"],
  ], () => {
    if (!live()) return;
    // Juno starts to give the order, and Pip cuts in
    const m = G.say('junoS', "Wren flight has him. Wrens, hold your line, I'll take—", 'brief');
    const cut = () => {
      if (!live()) return;
      const R = G.radio;
      if (m && R.cur === m && m.t < m.dur * 0.72) { G.later(0.05, cut); return; }
      if (m && R.cur !== m && R.queue.includes(m)) { G.later(0.05, cut); return; }
      if (m && R.cur === m) m.t = m.dur;
      G.say('pipC', "I've got him!", 'brief');
      thPipBreak(G);
    };
    G.later(0.1, cut);
  }, live);
}
// the cadet on the straggler's side breaks out of the line and climbs at it
function thPipBreak(G) {
  const S = G.thStrag, W3 = G.thWrens;
  if (!S || !W3) return;
  const f = S.x < W / 2 ? W3[0] : W3[2];
  G.thPip = f;
  f.state = 'steer'; f.v = 250; f.turn = 3.4; f.rot = 0;
  f.steer = (f, dt) => {
    const S = G.thStrag;
    if (!S || S.state !== 'dive') { f.state = 'hold'; f.k = 2.2; f.damp = 2.8; return; }   // (back to his place in the line)
    flightFly(f, S.x, S.y + 150, dt);
    if (!f.fired && (S.y > f.y - 190 || S.y > H - 200)) {
      f.fired = true;
      flightRockets(f, S.x, S.y + S.vy * 0.3, 6, () => thStragHit(G), 0.06);
    }
  };
}
function thStragHit(G) {
  const S = G.thStrag;
  if (!S || S.state !== 'dive') return;
  S.state = 'fall'; S.t = 0; S.spin = S.x < W / 2 ? -1.6 : 1.6;
  explosion(S.x, S.y, 34, { layer: 'low' });
  explosion(S.x + 24 * S.sc, S.y - 8, 18, { layer: 'low' });
  Sfx.explode(40);
  const f = G.thPip;
  if (f) { f.fired = true; }
  radioCue(G, [
    () => {},
    ['junoS', "Kasza, you are not cleared to— ...Well. Splash one."],
    [['tinker', "Who was that?"], ['junoS', "One of my cadets. Kasza. ...He's going to be trouble."]],
    () => {
      // Wren flight turns for home
      for (const w of G.thWrens || []) { const s = w.x < W / 2 - 20 ? -1 : w.x > W / 2 + 20 ? 1 : (G.player.x < W / 2 ? 1 : -1); w.state = 'course'; w.v = 150; w.turn = 1.6; w.wp = [[w.x + s * 120, w.y - 190], [w.x + s * 170, H + 220]]; }
    },
  ], null, () => G.state === 'play');
}
function thStragTick(G, dt) {
  const S = G.thStrag;
  if (!S || S.state === 'gone') return;   // (kept, so the scene never plays twice)
  S.t += dt;
  if (S.state === 'dive') {
    // going down through the deck
    const u = clamp(S.t / 3, 0, 1);
    S.sc = lerp(0.95, 0.74, u); S.al = lerp(0.95, 0.66, u); S.haze = lerp(0, TH_LOW.HAZE, u);
    S.x += S.vx * dt; S.y += S.vy * dt;
    // (it levels off under the deck and waits for Pip, so he has room to climb at it)
    if (!G.thPip && S.y > 360) S.vy = Math.max(8, S.vy - 40 * dt);
    else if (G.thPip) S.vy = Math.min(40, S.vy + 30 * dt);
  } else {
    S.rot += S.spin * dt; S.sc *= Math.exp(-0.3 * dt); S.al = Math.max(0, S.al - 0.22 * dt);
    S.x += S.vx * dt * 0.5; S.y += 30 * dt;
    // burning as it goes down: fire bursting along the wing every so often, one more boom as a tank goes
    S.fireT = (S.fireT ?? 0.15) - dt;
    if (S.fireT <= 0) {
      S.fireT = rand(0.18, 0.32);
      explosion(S.x + rand(-20, 20) * S.sc, S.y + rand(-14, 14) * S.sc, rand(6, 12), { layer: 'low', quiet: true });
    }
    if (!S.boom && S.t > 1.1) { S.boom = true; explosion(S.x + 18 * S.sc, S.y, 22, { layer: 'low' }); }
    if (S.al <= 0.02 || S.y > H + 60) S.state = 'gone';
  }
  if (S.state !== 'gone' && (S.smokeT -= dt) <= 0) {
    S.smokeT = S.state === 'fall' ? 0.03 : 0.07;
    for (const ex of S.state === 'fall' ? [-48, -24, 24] : [-48]) {
      const a = S.rot, ox = ex * S.sc, oy = -14 * S.sc;
      smokePuff(S.x + ox * Math.cos(a) - oy * Math.sin(a), S.y + ox * Math.sin(a) + oy * Math.cos(a), rand(5, 9) * S.sc, { layer: 'low', vy: -20, alpha: S.state === 'fall' ? 0.5 : 0.38 });
    }
  }
}
function thunderheadDrawGround(ctx, G) {
  const S = G.thStrag;
  if (!S || S.state === 'gone' || S.y > H + 120) return;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = S.al * 0.7;
  for (const ex of TH_ENG) for (const s of [-1, 1]) {
    if (S.state === 'dive' && s < 0 && ex === TH_ENG[1]) continue;   // (one engine's dead)
    const fl = rand(0.8, 1.2) * S.sc;
    ctx.drawImage(SPR.glowO.img, S.x - s * ex * S.sc - 5 * fl, S.y - 18 * S.sc - 8 * fl, 10 * fl, 14 * fl);
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  drawSpr(ctx, SPR.thunder, S.x, S.y, S.rot, S.sc, S.al);
  if (S.haze) drawSpr(ctx, SPR.thunder, S.x, S.y, S.rot, S.sc, S.haze * S.al / 0.66, 1, 'white');
}
function thunderheadStartBoss(G) {
  G.showBanner('WARNING', 'Six-engine bomber ahead', 3, PC.redHi);
  G.targetScroll = TH.SCROLL;
  spawnColossus(G);
  G.later(1.4, () => G.say('control', "That's the Colossus, Kestrel, the stream leader. Bring her down and the rest will turn for home.", 'brief'));
}
