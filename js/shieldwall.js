'use strict';
// ---------------------------------------------------------------------------
// Operation Shieldwall (Act IV, mission 26): back north, after Aurora itself.
// The Skarn fortress line holds the head of Skarnfjord and the road to the
// Ulmen power station and the Tann test site, and the Bureau has put shield
// domes over its guns.
//
// The domes: a dome stops every round, rocket and bomb you put into it, and
// the guns under it fire out through it. Each dome draws on one or more
// generators outside it (a pylon, a cable running to the dome): kill them all
// and the dome goes down. Some generators sit in front of their dome, some
// beside it, some behind it, so the guns under it get a while to shoot.
// Boss: the Aegis, the core that powers the line, inside three turning
// shield rings. Each ring has gaps; your rounds only get through the gaps,
// and so does the core's fire. Kill a ring's three emitters and it falls (a
// knocked-out emitter rides the ring scorched and sparking until then, and
// all three blow when it drops). It's on the ground: bombs, rockets, JDAMs
// and napalm hit it, and air-to-air missiles fly over it.
// ---------------------------------------------------------------------------

const SW = { NEWS: 5700, BOSS: 12400 };
SW.CORE_D = SW.BOSS + 565;   // the core sits at about y 320 once the ground stops
SW.GEN_END = SW.BOSS + 1500;
const AEG = {
  CORE: 1600, NODE: 75, GUN: 300,
  R: [150, 108, 68], SPIN: [0.32, -0.5, 0.75], GAP: [0.5, 0.48, 0.45],
  BOLT: 135, BAND: 10,
};

// the domes: [x, d, radius, [guns under it], [generators]]
const SW_DOMES = [
  [300, 2550, 100, [['aa', 262, 2530], ['flak', 338, 2580]], [[110, 2470]]],
  [180, 3700, 110, [['sam', 150, 3680], ['lance', 220, 3740], ['aa', 130, 3770]], [[360, 3900]]],
  [420, 4950, 115, [['htank', 390, 4930], ['flak', 460, 4980], ['aa', 420, 5030]], [[230, 4800], [250, 5150]]],
  [150, 8150, 100, [['lance', 150, 8130], ['flak', 110, 8190]], [[300, 8360]]],
  [450, 8150, 100, [['sam', 450, 8130], ['aa', 490, 8190]], []],
  [300, 9550, 130, [['ripsaw', 255, 9530], ['lance', 345, 9505], ['flak', 300, 9610], ['sam', 235, 9620]], [[80, 9420], [520, 9440], [300, 9790]]],
  [300, 10950, 110, [['htank', 300, 10930], ['aa', 255, 10990], ['flak', 345, 10990]], [[110, 10800], [490, 11130]]],
];
// the road: through the first dome, between the twins, round the two big ones
const SW_ROAD = [[-300, 285], [900, 322], [1900, 290], [2450, 300], [2650, 300], [3500, 318], [3900, 314], [4880, 283], [5150, 290], [6300, 322], [7300, 285], [8000, 300], [8200, 300], [8380, 346], [8950, 326], [9400, 455], [9690, 457], [10150, 300], [10420, 300], [10770, 166], [11080, 163], [11480, 305], [12400, 300], [14000, 300]];
const swRoadX = d => { for (let i = 1; i < SW_ROAD.length; i++) { const [b, y] = SW_ROAD[i]; if (d < b) { const [a, x] = SW_ROAD[i - 1]; return lerp(x, y, smooth(a, b, d)); } } return 300; };
// the lines across the valley: a trench, wire in front of it, two rows of teeth
const SW_LINES = [2210, 3330, 4600, 7780, 9180, 10580, 11800];

// Skarnfjord's head: the old town, then a valley under snow held in depth
function generateShieldwall(seed) {
  const { m, R, T } = northLand(seed, {
    salt: 0x5e1d2026, stops: NORTH_STOPS, end: SW.GEN_END, shade: shadeShieldwall, paint: paintShieldwall,
    road: { fn: swRoadX, to: SW.CORE_D - 236 },
    cover: d => 0.72 + 0.08 * smooth(5600, 6400, d), wood: d => 0.46 - 0.2 * smooth(1700, 2100, d) + 0.26 * smooth(5600, 5900, d) - 0.24 * smooth(7300, 7600, d),
  }), { prop, patch, link } = T, road = swRoadX, A = d => Math.atan2(m.roadDX(d), 1);

  // ---- each dome stands over a round of concrete; its generators on slabs, with a track to each ----
  for (const [x, d, r, , gens] of SW_DOMES) {
    m.keep(x, d, r + 10); patch('concrete', x - r * 0.9, x + r * 0.9, d - r * 0.9, d + r * 0.9, { c: r * 0.9, n: 5, seed: d % 9 });
    if (Math.abs(road(d) - x) > r) link('road', 15, x + Math.sign(road(d) - x) * r * 0.8, d - 6, road(d - 6), d - 6);
    for (const [gx, gd] of gens) { m.keep(gx, gd, 27); patch('concrete', gx - 23, gx + 23, gd - 23, gd + 23, { c: 5, n: 2, seed: gx % 7 }); if (Math.abs(road(gd) - gx) < 190) link('dirt', 9, gx, gd - 22, road(gd - 22), gd - 22); }
  }
  m.keep(140, 5450, 36); patch('concrete', 104, 176, 5414, 5486, { c: 8, n: 2, seed: 3 }); link('road', 14, 150, 5450, road(5450), 5450);
  patch('concrete', 34, 566, SW.CORE_D - 262, SW.CORE_D + 236, { c: 110, n: 6, seed: 5 }); m.keep(300, SW.CORE_D, 262);
  // the walls of the valley
  const edge = (s, d) => (16 + 34 * Noise.at(d / 4 + 9, s * 40 + 90)) * (0.5 + 0.5 * smooth(1500, 2300, d)) + 150 * smooth(SW.CORE_D + 170, SW.CORE_D + 330, d);
  m.wall = (x, d) => (x < W / 2 ? edge(-1, d) - x : x - W + edge(1, d)) - (Noise.at(x / 1.7 + 30, d / 1.7) - 0.5) * 16;
  m.hilly = (x, d, r) => m.wall(x, d) > -r - 3;

  // ---- the Skarna, and its bridge ----
  { const S = 6420; m.brooks.push({ at: x => S + 24 * Math.sin(x * 0.012 + m.p1) + 8 * Math.sin(x * 0.034), hw: 24 }); const bd = m.brooks[0].at(road(S)); prop('roadbridge', 80, A(bd), road(bd), bd, 30); m.roadGap = (x, d) => Math.abs(d - bd) < 34 && Math.abs(x - road(d)) < 13; }

  // ---- the town ----
  northVillage(m, R, T, { v0: 40, v1: 1640, kinds: ['cabin', 'cabin', 'cabin', 'chalet', 'terrace'], vs: [0, 11], church: { s: 1, v: 860 }, back: 0.85 });
  northVillage(m, R, T, { x: d => road(d) - 150, v0: 300, v1: 1300, kinds: ['cabin', 'cabin', 'barn'], vs: [0, 11], back: 0, sides: [-1] });
  const n0 = m.props.length;
  m.grids = [-1, 1].map(s => parcelGrid(R, { x: road, s, d0: -120, d1: 2080, u0: 19, n: 3, gaps: [[30, 1660]], type: (v, k, prev, t) => winterCrop(R, t) }));
  dressParcels(m, R, m.grids, (x, d, r) => !m.open(x, d, r - 2)); winterProps(m, R, n0);

  // ---- the lines: teeth, a trench behind them, pillboxes either side of the road ----
  const hole = (x, d) => m.onRoad(x, d, 9) || !T.isFree(x, d, 8) || m.wall(x, d) > 4 || T.onLink(x, d, 4);
  m.trenches = []; m.wires = [];
  for (const L of SW_LINES) {
    const z = R() * 9, at = x => L + 78 + 15 * (Math.abs((((x + 40) / 74 + z) % 2 + 2) % 2 - 1) - 0.5) * 2 + 7 * Math.sin(x * 0.011 + z), pts = [];
    for (const s of [-1, 1]) { const x = road(L + 40) + s * 60; if (T.isFree(x, L + 44, 19) && m.wall(x, L + 44) < -16) { prop('pillbox', R.int(0, 5), 0, x, L + 44, 21); link('dirt', 8, x, L + 26, road(L + 26), L + 26); } }
    for (let x = -10; x <= W + 10; x += 37) pts.push([x, at(x)]);
    m.trenches.push(...trenchGaps([{ pts, w: 3.8 }], hole));
    m.wires.push([[-10, L + 30], [W / 2, L + 26], [W + 10, L + 31]]);
    for (let k = 0; k < 2; k++) for (let x = 12 + k * 13; x < W; x += 26) if (Math.abs(x - road(L + k * 20)) > 40 && T.isFree(x, L + k * 20, 9) && m.wall(x, L + k * 20) < -6) prop('tooth', 0, 0, x, L + k * 20, 9);
  }
  const inTrench = (x, d, r) => SW_LINES.some(L => d > L + 40 - r && d < L + 108 + r);
  m.reserve = (x, d, r) => inTrench(x, d, r);

  // ---- behind the front: camps, dumps and a gun park, wired in ----
  const camp = (x0, x1, d0, d1, mat, big, small, nb, ns) => northCamp(m, R, T, { x0, x1, d0, d1, mat }, big, small, nb, ns, x1 < W / 2 ? 'e' : 'w');
  camp(66, 246, 5880, 6190, 'concrete', ['bunkhut', 'bunkhut', 'bunkhut', 'office', 'hut'], ['lorry', 'crates', 'lorry', 'car'], 7, 8);
  camp(372, 540, 5700, 5960, 'gravel', ['longshed', 'goods', 'bunkhut'], ['crates', 'crates', 'lorry', 'drum'], 3, 10);
  camp(384, 546, 6640, 7010, 'concrete', ['bunkhut', 'bunkhut', 'hut', 'office', 'radiomast'], ['lorry', 'crates', 'car', 'lorry'], 8, 7);
  camp(64, 226, 7090, 7400, 'gravel', ['hut', 'longshed', 'bunkhut', 'hut'], ['crates', 'drum', 'lorry', 'lorry', 'crates'], 5, 10);
  camp(420, 546, 4180, 4420, 'gravel', ['hut', 'bunkhut'], ['crates', 'lorry', 'crates'], 3, 5);
  camp(70, 214, 8640, 8960, 'concrete', ['bunkhut', 'bunkhut', 'hut'], ['lorry', 'crates', 'car'], 5, 6);
  camp(410, 544, 11380, 11640, 'concrete', ['bunkhut', 'hut', 'bunkhut'], ['lorry', 'crates'], 4, 5);
  camp(396, 548, 12080, 12420, 'concrete', ['bunkhut', 'bunkhut', 'office', 'hut'], ['lorry', 'crates', 'bowser', 'car'], 6, 7);
  camp(54, 210, 12100, 12440, 'gravel', ['longshed', 'goods', 'hut'], ['crates', 'crates', 'lorry', 'drum'], 4, 9);
  for (let i = 0; i < 30; i++) { const x = R.range(40, W - 40), d = R.range(2350, SW.BOSS), k = R.pick(['wreck', 'dugout', 'camonet', 'dugout', 'wreck']), v = k === 'camonet' ? 70 : R.int(0, 9), r = k === 'camonet' ? 34 : 17; if (m.open(x, d, r) && Math.abs(x - road(d)) > r + 20) { prop(k, v, k === 'wreck' ? R() * TAU : 0, x, d, r); patch('earth', x - r - 4, x + r + 4, d - r - 4, d + r + 4, { c: 14, n: 14 }); } }

  // ---- shell holes, crags under the walls, firs ----
  const sq = (x, d, r) => { if (m.open(x, d, r) && m.craters.every(k => dist2(k.x, k.d, x, d) > (k.r + r) ** 2 * 0.7)) m.craters.push({ x, d, r, wet: false }); };
  for (let i = 0; i < 190; i++) { const d = R.range(1900, SW.BOSS - 100); if (d < 5650 || d > 7600) sq(R.range(20, W - 20), d, R.range(5, 16)); }
  northCrags(m, R, T, 1900, 12300, [150, 290], [20, 38], 130);
  northPoles(m, T, 40, 2150, 1);
  northWoods(m, R, T, -20, SW.GEN_END, { white: 0.75, mix: 0.16, rocks: [30, 70] });
  return northDone(m, T);
}
function* shadeShieldwall(c) {
  const { m } = c;
  yield* northShade(c, {
    // the snow has gone where the ground's been fought over, and in a ring round every dome
    bare(x, d) {
      let k = 0;
      for (const L of SW_LINES) if (Math.abs(d - L - 60) < 90) k = Math.max(k, 0.32 * (1 - smooth(30, 84, Math.abs(d - L - 60))));
      for (const [gx, gd, r] of SW_DOMES) if (Math.abs(d - gd) < r + 40) k = Math.max(k, 0.5 * (1 - smooth(r + 4, r + 30, Math.hypot(x - gx, d - gd))));
      return k;
    },
    after(c2, P) { landTrenches(c2, P); },
    relief: { max: 74, hill: d => (d < -300 ? null : x => { const t = m.wall(x, d); if (t < 0) return 0; const v = Noise.at(x / 4 + 60, d / 2.6), h = 34 + 34 * smooth(1500, 2500, d); return h * (0.42 * smooth(0, 6, t) + 0.58 * smooth(8 + v * 14, 26 + v * 40, t)) + (Noise.at(x / 1.1, d / 1.1) - 0.5) * 5; }) },
  });
}
function paintShieldwall(g, c) {
  const { m, d0, d1, near } = c, YEL = 'rgba(199,154,46,0.8)';
  roadDashes(g, c, m.roadX, m.road0, m.road1 - 14, d => m.roadGap(m.roadX(d), d));
  for (const [x, d, r] of SW_DOMES) if (near(d, r + 10)) {      // the edge the field comes down on, and its anchor blocks
    g.strokeStyle = YEL; g.lineWidth = 2; g.setLineDash([12, 9]); g.beginPath(); g.arc(x, -d, r * 0.8, 0, TAU); g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 16; k++) { const a = k * TAU / 16, px = x + Math.cos(a) * r * 0.94, y = -d + Math.sin(a) * r * 0.94; g.fillStyle = 'rgba(10,14,12,0.45)'; g.fillRect(px - 2, y - 1, 8, 7); g.fillStyle = '#6f6d64'; g.fillRect(px - 4, y - 4, 8, 7); g.fillStyle = '#5d8aa0'; g.fillRect(px - 1.5, y - 3, 3, 3); }
  }
  for (const w of m.wires) drawWire(g, c, w, (x, d) => m.onRoad(x, d, 5) || !T_free(m, x, d) || m.wall(x, d) > -2);
  drawFences(g, c);
  return g2 => Kit.paint(g2, m.props, d0, d1, 170);
}
const T_free = (m, x, d) => m.solid.every(q => dist2(q.x, q.d, x, d) > (q.r + 3) ** 2);

// ---------------------------------------------------------------------------
// Domes and their generators
// ---------------------------------------------------------------------------
// The dome's skin is a ground object of its own: it takes rounds (and stops
// them) but nothing hurts it; the guns under it are shielded while it stands.
Object.assign(GROUND_TYPES, {
  swdome: { spr: null, hp: 1, r: 100, score: 0, credits: 0, size: 20, noAim: true, update: () => false, draw: () => {} },
  swgen: { spr: 'swGen', hp: 60, r: 16, score: 700, credits: 160, size: 26, sh: 3, wreck: 18, update: updateSwGen, onKill: swGenDown },
});

function updateSwGen(o, dt) {
  o.spin = (o.spin || 0) + dt * 3;
  return false;
}

function swGenDown(o) {
  const G = Game, dm = o.dome;
  if (!dm) return;
  if (dm.gens.some(g => g !== o && !g.dead)) {
    G.say('tinker', "One generator down, Lead. That dome's still drawing on another.", 'tip');
    return;
  }
  swDomeDown(G, dm);
}

function swDomeDown(G, dm) {
  if (!dm.up) return;
  dm.up = false; dm.fall = 0;
  dm.skin.dead = true;
  for (const o of dm.under) o.shield = false;
  G.objectiveHit('domes');
  Sfx.zap();
  if (dm.twin) swDomeDown(G, dm.twin);
  const n = (G.flags.swDomes = (G.flags.swDomes || 0) + 1);
  if (n === 1) G.later(0.4, () => G.say('sand', "That's it! The dome's down. Everything under it is open to you now.", 'tip'));
}

// a dome at (x, d), radius R, over `under` (ground units), fed by `gens`
function swMakeDome(add, reserve, x, d, R, under, gens) {
  const skin = add('swdome', x, d, { armored: true });
  skin.def = Object.assign({}, GROUND_TYPES.swdome, { r: R });
  const dm = { x, d, R, skin, under: [], gens: [], up: true, fall: 0, flash: 0, t: rand(0, TAU) };
  skin.dome = dm;
  reserve(x, d, R + 10);
  for (const [k, ux, ud, opts] of under) {
    const o = add(k, ux, ud, Object.assign({ tag: 'forts', rot: Math.PI, trot: Math.PI, shield: true }, opts || {}));
    o.domeOf = dm; dm.under.push(o);
  }
  for (const [gx, gd] of gens) {
    const g = add('swgen', gx, gd, { tag: 'gens' });
    g.dome = dm; dm.gens.push(g);
    reserve(gx, gd, 26);
  }
  return dm;
}

function updateSwDomes(G, dt) {
  for (const dm of G.swDomes) {
    dm.t += dt; dm.flash -= dt;
    if (dm.skin.flash > 0) { dm.flash = 0.08; dm.skin.flash = 0; }
    if (!dm.up) dm.fall += dt;
    // first sight of a dome: Sand explains it
    const y = groundY(dm.d);
    if (dm.up && !G.flags.swDomeTip && y > 120 && y < H) {
      G.flags.swDomeTip = true;
      G.later(0.3, () => G.say('sand', "There's a dome, Kestrel. It'll stop anything you fire into it. Follow the cable to its generator and kill that.", 'tip'));
    }
  }
}

// bombs and rockets burst on the skin: a ripple
function shieldwallOnBlast(G, x, y, r) {
  for (const dm of G.swDomes || []) {
    if (!dm.up) continue;
    const sy = groundY(dm.d);
    if (Math.hypot(x - dm.x, y - sy) < dm.R + r) dm.flash = 0.15;
  }
}

// the cables, then (over the guns) the domes themselves
function drawSwCables(ctx, G) {
  for (const dm of G.swDomes) {
    const sy = groundY(dm.d);
    if (sy < -dm.R - 200 || sy > H + dm.R + 200) continue;
    for (const g of dm.gens) {
      if (g.dead) continue;
      const gy = groundY(g.d), a = Math.atan2(sy - gy, dm.x - g.x), l = Math.hypot(dm.x - g.x, sy - gy) - dm.R;
      if (l <= 0) continue;
      const ex = g.x + Math.cos(a) * l, ey = gy + Math.sin(a) * l;
      ctx.strokeStyle = '#2b2c26'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(g.x, gy); ctx.lineTo(ex, ey); ctx.stroke();
      if (!dm.up) continue;
      // power running up it to the dome
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = PC.blueHi;
      for (let u = (G.t * 90) % 22; u < l; u += 22) {
        ctx.globalAlpha = 0.65;
        ctx.fillRect(g.x + Math.cos(a) * u - 1.5, gy + Math.sin(a) * u - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
  }
}

function drawSwDomes(ctx, G) {
  for (const dm of G.swDomes) {
    const sy = groundY(dm.d);
    if (sy < -dm.R - 20 || sy > H + dm.R + 20) continue;
    if (!dm.up) {
      // it goes down: rings of light collapsing inward
      if (dm.fall > 0.9) continue;
      const k = dm.fall / 0.9;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.7 * (1 - k); ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 2;
      for (const f of [1, 0.75, 0.5]) { ctx.beginPath(); ctx.arc(dm.x, sy, dm.R * f * (1 - 0.6 * k), 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      continue;
    }
    const hit = dm.flash > 0;
    ctx.globalCompositeOperation = 'lighter';
    // the skin: a faint fill, brighter toward the rim (a dome seen from above)
    const gr = ctx.createRadialGradient(dm.x - dm.R * 0.25, sy - dm.R * 0.3, dm.R * 0.1, dm.x, sy, dm.R);
    gr.addColorStop(0, hit ? 'rgba(235,226,200,0.22)' : 'rgba(143,184,201,0.05)');
    gr.addColorStop(0.8, hit ? 'rgba(143,184,201,0.28)' : 'rgba(93,138,160,0.12)');
    gr.addColorStop(1, hit ? 'rgba(235,226,200,0.5)' : 'rgba(143,184,201,0.32)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(dm.x, sy, dm.R, 0, TAU); ctx.fill();
    // a hex lattice that drifts over it
    ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 1; ctx.globalAlpha = hit ? 0.4 : 0.14;
    ctx.save(); ctx.beginPath(); ctx.arc(dm.x, sy, dm.R, 0, TAU); ctx.clip();
    const s = 22, off = (dm.t * 6) % (s * 1.5);
    for (let yy = sy - dm.R - s; yy < sy + dm.R + s; yy += s * 0.87) {
      const row = Math.round((yy - sy) / (s * 0.87));
      for (let xx = dm.x - dm.R - s + (row & 1 ? s * 0.75 : 0) + off; xx < dm.x + dm.R + s; xx += s * 1.5) {
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) { const a = k * TAU / 6; const px = xx + Math.cos(a) * s * 0.5, py = yy + Math.sin(a) * s * 0.5; if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
        ctx.stroke();
      }
    }
    ctx.restore();
    // the rim, and a glint running round it
    ctx.globalAlpha = hit ? 0.9 : 0.55; ctx.lineWidth = 2; ctx.strokeStyle = hit ? PC.white : PC.blueHi;
    ctx.beginPath(); ctx.arc(dm.x, sy, dm.R, 0, TAU); ctx.stroke();
    const a = dm.t * 1.4;
    ctx.globalAlpha = 0.8;
    ctx.drawImage(SPR.glowW.img, dm.x + Math.cos(a) * dm.R - 6, sy + Math.sin(a) * dm.R - 6, 12, 12);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------------------
function placeShieldwall(m, seed) {
  const { add, reserve, digIn, finish } = groundPlacer(m), fix = (x, d, r) => { reserve(x, d, r); m.clearSoft(x, d, r); };
  const domes = SW_DOMES.map(([x, d, R, under, gens]) => { m.clearSoft(x, d, R - 6); gens.forEach(g => m.clearSoft(g[0], g[1], 24)); return swMakeDome(add, reserve, x, d, R, under, gens); });
  const gun = (k, x, d, o) => digIn(k, x, d, Object.assign({ tag: 'forts', rot: Math.PI, trot: Math.PI }, o || {}));
  // the twins are both on the one generator
  domes[4].gens = domes[3].gens; domes[3].twin = domes[4];

  // --- the first dome, its generator beside it, in plain view; the second, its generator behind it
  gun('sam', 500, 2900); gun('aa', 110, 3050); gun('flak', 480, 3600);
  gun('wtank', 470, 4150);
  // --- the third: two generators, one ahead of it, one behind
  add('aegis', 140, 5450, { tag: 'forts', rot: Math.PI }); fix(140, 5450, 30);
  gun('wtank', 190, 5550); gun('aa', 90, 5380);
  // --- the news, then the line proper: the twin domes
  gun('flak', 60, 7960); gun('aa', 540, 7980);
  gun('ripsaw', 470, 8750);
  // --- the big one, three generators round it; and the last before the bastion
  gun('flak', 100, 10150); gun('wtank', 480, 10300);
  gun('aa', 110, 11500); gun('flak', 490, 11550);

  const out = finish();
  // (the skins go first, so a round meets the dome before anything under it)
  const skins = out.filter(o => o.kind === 'swdome');
  const rest = out.filter(o => o.kind !== 'swdome');
  out.length = 0; out.push(...skins, ...rest);
  return out;
}

// ---------------------------------------------------------------------------
function shieldwallScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });
  const fn = (d, f) => S.push({ d, fn: f });

  S.push({ d: 0, banner: true });
  brief(30, 'varga', "Kestrel, Varga. With the landing off, the Skarn fortress line still holds the head of the fjord, and the road to Ulmen and the Aurora test site behind it. Time we opened it.");
  brief(40, 'sand', "The Bureau's put shield domes over the guns. Nothing you fire will go through one. Each dome draws on generators outside it. Kill those, and the dome goes down.");
  brief(50, 'tinker', "So we knock on the back door first. Got it.");
  wave(1000, { type: 'cross', left: true, n: 5 });
  wave(1400, { type: 'sabre', xs: [200, 400] });
  wave(1900, { type: 'uturn', left: false, n: 6 });
  chat(2250, 'enemy', 'Shieldwall control to all batteries: the domes will hold. Let them waste their ammunition.');
  wave(2700, { type: 'kite', xs: [180, 420] });
  wave(3100, { type: 'swarm', n: 8, x: 420 });
  wave(3450, { type: 'hover', xs: [170, 430], drop: 'repair' });
  wave(3900, { type: 'sabre', xs: [150, 300, 450] });
  wave(4300, { type: 'transport', x: 160, drop: 'ammoMain', escorts: true });
  wave(4650, { type: 'kite', xs: [200, 400] });
  wave(5150, { type: 'cross', left: false, n: 6 });
  wave(5450, { type: 'swarm', n: 8, x: 200 });

  // a lull: news from the south, and what the Bureau's building up here
  brief(SW.NEWS, 'varga', "Kestrel, word from the south. The Kessel line is holding and the trains are running. And Gyrfalcon's wing has pulled out of the line.");
  brief(SW.NEWS + 10, 'sand', "Pulled north, then. If the Bureau wants him up here, it's for the Mk1, Aurora's first fighter. It was nearly finished when I left.");
  brief(SW.NEWS + 20, 'tinker', "Something new to show us. Just like he promised.");
  wave(7300, { type: 'uturn', left: true, n: 6 });
  wave(7700, { type: 'sabre', xs: [180, 420] });
  wave(8300, { type: 'kite', xs: [150, 450] });
  wave(8700, { type: 'swarm', n: 9, x: 300 });
  wave(9100, { type: 'hover', xs: [180, 420], drop: 'repair' });
  wave(9750, { type: 'sabre', xs: [150, 300, 450] });
  wave(10150, { type: 'transport', x: 440, drop: 'ammoSpecial', escorts: true });
  wave(10500, { type: 'kite', xs: [180, 420] });
  wave(11150, { type: 'cross', left: true, n: 6 });
  wave(11450, { type: 'swarm', n: 8, x: 300 });
  chat(11700, 'enemy', 'Shieldwall control: they are through the line. Bring the Aegis to full power.');
  S.push({ d: SW.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

const SHIELDWALL_OBJECTIVES = [
  { id: 'domes', label: 'Bring down the shield domes', bonus: 500, total: 7, need: 5 },
  { id: 'forts', label: 'Destroy the fortress guns', bonus: 400, frac: 0.55 },
];
const SHIELDWALL_ZONES = [
  [0, 'Head of Skarnfjord'], [2000, 'The Skarn line'], [7200, 'The Shieldwall'], [SW.BOSS - 200, 'The Aegis bastion'],
];

// ---------------------------------------------------------------------------
// The Aegis
// ---------------------------------------------------------------------------
const AEG_GUNS = [[-205, 40], [205, 40]];

function spawnAegisCore(G) {
  const ring = (i) => ({
    i, R: AEG.R[i], rot: rand(0, TAU), spin: AEG.SPIN[i], gap: AEG.GAP[i], alive: true, fall: 0,
    nodes: [0, 1, 2].map(k => ({ k, hp: AEG.NODE, max: AEG.NODE, alive: true, flash: 0 })),
  });
  G.boss = {
    impl: AEGIS, x: W / 2, d: SW.CORE_D, y: groundY(SW.CORE_D), t: 0, state: 'enter', hp: AEG.CORE, maxHp: AEG.CORE, flash: 0,
    rings: [ring(0), ring(1), ring(2)],
    guns: AEG_GUNS.map(([ox, oy]) => ({ ox, oy, hp: AEG.GUN, max: AEG.GUN, alive: true, flash: 0, muzzle: 0, rot: Math.PI, fireT: rand(2, 3), k: 0 })),
    volT: 2, spin: 0, spiralT: 0, burstT: 3, armT: 0, noBump: true, dyingT: 0, glow: 0,
  };
}

const aegRingsUp = b => b.rings.filter(r => r.alive).length;
const aegNodeXY = (b, r, n) => { const a = r.rot + n.k * TAU / 3; return [b.x + Math.cos(a) * r.R, b.y + Math.sin(a) * r.R]; };
// is angle a covered by the ring's wall (not in one of its three gaps)?
function aegCovered(r, a) {
  for (let k = 0; k < 3; k++) if (Math.abs(angleDiff(a, r.rot + (k + 0.5) * TAU / 3)) < r.gap) return false;
  return true;
}

const AEGIS = {
  ground: true,   // (a ground target: see groundBoss in weapons.js)
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    b.y = groundY(b.d);
    const up = aegRingsUp(b);
    for (const r of b.rings) {
      // (the fewer rings left, the faster the rest turn)
      r.rot += r.spin * (1 + (3 - up) * 0.25) * dt;
      if (!r.alive) r.fall += dt;
      for (const n of r.nodes) {
        n.flash -= dt;
        // a knocked-out emitter sparks and smokes as it rides the ring
        if (!r.alive || n.alive) continue;
        const [nx, ny] = aegNodeXY(b, r, n);
        if (chance(dt * 9)) {
          for (let k = 0; k < 3; k++) { const a = rand(0, TAU), sp = rand(70, 200); FX.add({ kind: 'spark', x: nx, y: ny, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.12, 0.3), size: 1.2, color: chance(0.5) ? PC.blueHi : PC.hot, layer: 'high' }); }
          n.zap = 0.08;
        }
        if (chance(dt * 3)) smokePuff(nx, ny, rand(4, 7), { layer: 'low', vy: -20, alpha: 0.45 });
        n.zap = (n.zap || 0) - dt;
      }
    }
    for (const q of b.guns) { q.flash -= dt; q.muzzle -= dt; }
    b.glow = approach(b.glow, b.state === 'fight' ? 1 : b.state === 'arming' ? 0.6 : 0.25, 2, dt);
    if (b.state === 'enter') {
      if (G.scroll < 1) { b.state = 'arming'; b.armT = 0; }
    } else if (b.state === 'arming') {
      b.armT += dt;
      if (b.armT > 1.5 && !G.briefActive()) { b.state = 'fight'; b.t = 0; }
    } else if (b.state === 'fight') {
      if (p.alive && G.state === 'play') aegAttacks(b, dt);
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      if (chance(dt * 14)) explosion(b.x + rand(-90, 90), b.y + rand(-80, 80), rand(18, 34), { ground: true });
      if (b.dyingT <= 0) {
        for (let k = 0; k < 8; k++) explosion(b.x + rand(-70, 70), b.y + rand(-70, 70), rand(36, 60), { ground: true });
        explosion(b.x, b.y, 150, { ground: true });
        G.whiteout = 0.6; G.shake(24);
        Terrain.decal(b.x, b.d, 120, decalCrater(110));
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    // its bolts break on the rings' walls (they get out only through the gaps)
    for (const e of G.eBullets) {
      if (!e.aeg || e.dead) continue;
      const dx = e.x - b.x, dy = e.y - b.y, dd = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      for (const r of b.rings) {
        if (!r.alive || Math.abs(dd - r.R) > 6) continue;
        if (aegCovered(r, a)) { e.dead = true; if (chance(0.3)) hitSpark(e.x, e.y, PC.blueHi); break; }
      }
      if (dd > AEG.R[0] + 20) e.aeg = false;   // (out: an ordinary round from here)
    }
  },

  hit(b, x, y, dmg) {
    if (b.state === 'dying') return false;
    const dx = x - b.x, dy = y - b.y, dd = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    for (const q of b.guns) {
      if (q.alive && (dx - q.ox) ** 2 + (dy - q.oy) ** 2 < 17 * 17) { if (b.state === 'fight') aegGunHit(b, q, dmg); else Sfx.ping(); return true; }
    }
    for (const r of b.rings) {
      if (!r.alive) continue;
      for (const n of r.nodes) {
        if (!n.alive) continue;
        const [nx, ny] = aegNodeXY(b, r, n);
        if ((x - nx) ** 2 + (y - ny) ** 2 < 13 * 13) { if (b.state === 'fight') aegNodeHit(b, r, n, dmg); else Sfx.ping(); return true; }
      }
      if (Math.abs(dd - r.R) < AEG.BAND && aegCovered(r, a)) {
        // the ring's wall soaks it up
        r.flash = 0.05; if (chance(0.25)) Sfx.ping();
        return true;
      }
    }
    if (dd < 30) { if (b.state === 'fight') this.damage(b, dmg); else Sfx.ping(); return true; }
    return false;
  },

  blast(b, x, y, r, dmg) {
    if (b.state !== 'fight') return;
    for (const q of b.guns) if (q.alive && Math.hypot(x - b.x - q.ox, y - b.y - q.oy) < r + 14) aegGunHit(b, q, dmg);
    const dd = Math.hypot(x - b.x, y - b.y);
    // a blast reaches what's on its side of the innermost wall standing
    let inside = Infinity;
    for (const rg of b.rings) if (rg.alive && dd < rg.R) inside = Math.min(inside, rg.R);
    for (const rg of b.rings) {
      if (!rg.alive) continue;
      for (const n of rg.nodes) {
        if (!n.alive) continue;
        const [nx, ny] = aegNodeXY(b, rg, n);
        if (Math.hypot(x - nx, y - ny) < r + 10) aegNodeHit(b, rg, n, dmg);
      }
    }
    if (dd < r + 30 && (inside === Infinity || inside <= Math.min(...b.rings.filter(q => q.alive).map(q => q.R)))) this.damage(b, dmg);
  },

  damage(b, dmg) {
    if (b.state !== 'fight') return;
    b.hp -= dmg; b.flash = 0.04;
    if (b.hp <= 0) aegDown(b);
  },

  shadow(ctx, b) {},

  draw(ctx, b) {
    const G = Game;
    // the flank guns on their pads
    for (const q of b.guns) {
      const x = b.x + q.ox, y = b.y + q.oy;
      if (!q.alive) { drawPartWreck(ctx, x, y, 11, q.rot, q.ox * 0.05); continue; }
      drawSpr(ctx, SPR.nwGun, x, y, q.rot, 0.85);
      if (q.flash > 0) drawSpr(ctx, SPR.nwGun, x, y, q.rot, 0.85, 0.7, 1, 'white');
      if (q.muzzle > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(SPR.glowY.img, x + dirX(q.rot) * 18 - 8, y + dirY(q.rot) * 18 - 8, 16, 16); ctx.globalCompositeOperation = 'source-over'; }
    }
    // the core
    drawSpr(ctx, SPR.swCore, b.x, b.y, b.t * 0.3);
    if (b.flash > 0) drawSpr(ctx, SPR.swCore, b.x, b.y, b.t * 0.3, 1, 0.6, 1, 'white');
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35 + 0.4 * b.glow + 0.15 * Math.sin(b.t * 5);
    ctx.drawImage(SPR.glowW.img, b.x - 28, b.y - 28, 56, 56);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // the rings: walls of light with their gaps, emitters riding them
    for (const r of b.rings) {
      if (!r.alive && r.fall > 0.7) continue;
      const k = r.alive ? 1 : 1 - r.fall / 0.7, lit = r.alive ? 0.35 + 0.55 * b.glow : 0.8 * k;
      const hit = (r.flash || 0) > 0; r.flash = (r.flash || 0) - 1 / 60;
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 3; s++) {
        const a0 = r.rot + (s + 0.5) * TAU / 3 + r.gap, a1 = r.rot + (s + 1.5) * TAU / 3 - r.gap;
        ctx.strokeStyle = PC.blue; ctx.globalAlpha = lit * 0.5; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(b.x, b.y, r.R * (r.alive ? 1 : 1 + 0.3 * (1 - k)), a0, a1); ctx.stroke();
        ctx.strokeStyle = hit ? PC.white : PC.blueHi; ctx.globalAlpha = lit; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(b.x, b.y, r.R * (r.alive ? 1 : 1 + 0.3 * (1 - k)), a0, a1); ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (!r.alive) continue;
      for (const n of r.nodes) {
        const [nx, ny] = aegNodeXY(b, r, n), a = r.rot + n.k * TAU / 3;
        if (!n.alive) {
          // scorched and split, its lens shattered; now and then it arcs
          // (knocked askew on its mount)
          drawSpr(ctx, SPR.swNodeDead, nx, ny, a + Math.PI / 2 + 0.35);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = n.zap > 0 ? 1 : 0.25 + 0.2 * Math.sin(b.t * 13 + n.k * 2);
          ctx.drawImage((n.zap > 0 ? SPR.glowC : SPR.glowO).img, nx - 8, ny - 8, 16, 16);
          ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          continue;
        }
        drawSpr(ctx, SPR.swNode, nx, ny, a + Math.PI / 2);
        if (n.flash > 0) drawSpr(ctx, SPR.swNode, nx, ny, a + Math.PI / 2, 1, 0.7, 1, 'white');
      }
    }
  },

  aims(b, L) {
    if (b.state !== 'fight') return;
    for (const q of b.guns) if (q.alive) L.push({ ref: q, x: b.x + q.ox, y: b.y + q.oy, seek: true });
    for (const r of b.rings) if (r.alive) for (const n of r.nodes) if (n.alive) { const [nx, ny] = aegNodeXY(b, r, n); L.push({ ref: n, x: nx, y: ny, seek: true }); }
    L.push({ ref: b, x: b.x, y: b.y, seek: true });
  },
};

function aegAttacks(b, dt) {
  const G = Game, p = G.player, diff = G.diff, up = aegRingsUp(b);
  // the core: radial volleys, thinned to what gets out through the gaps
  if (up > 0) {
    b.volT -= dt;
    if (b.volT <= 0) {
      const n = [8, 8, 14, 21][up], every = [0, 0.46, 0.42, 0.35][up];
      b.volT = every / diff;
      const a0 = rand(0, TAU);
      for (let k = 0; k < n; k++) {
        const a = a0 + k * TAU / n;
        eShot(b.x + Math.cos(a) * 26, b.y + Math.sin(a) * 26, a + Math.PI / 2, AEG.BOLT, SPR.swBolt, 7, 5);
        G.eBullets[G.eBullets.length - 1].aeg = true;
      }
    }
  } else {
    // every ring down: it overloads, a four-armed spiral and aimed bursts
    b.spiralT -= dt;
    if (b.spiralT <= 0) {
      b.spiralT = 0.14 / diff; b.spin += 0.19;
      for (let k = 0; k < 4; k++) eShot(b.x, b.y, b.spin + k * TAU / 4, 125, SPR.swBolt, 7, 5);
    }
    b.burstT -= dt;
    if (b.burstT <= 0) {
      b.burstT = 1.8 / diff;
      const aim = headingOf(p.x - b.x, p.y - b.y);
      for (let k = -3; k <= 3; k++) eShot(b.x, b.y, aim + k * 0.11, 200, SPR.swBolt, 8, 5);
      Sfx.zap();
    }
  }
  // the flank guns
  for (const q of b.guns) {
    if (!q.alive) continue;
    const x = b.x + q.ox, y = b.y + q.oy, aim = headingOf(p.x - x, p.y - y);
    q.rot = turnToward(q.rot, aim, 2.2 * dt);
    q.fireT -= dt;
    if (q.fireT <= 0 && Math.abs(angleDiff(q.rot, aim)) < 0.35) {
      q.k++; q.fireT = rand(1.8, 2.25) / diff; q.muzzle = 0.12;
      const mx = x + dirX(q.rot) * 18, my = y + dirY(q.rot) * 18;
      if (q.k % 4 === 0) flakShell(mx, my, p.x, p.y, 250, 9);
      else for (const s of [-1, 1]) eShot(mx + Math.cos(q.rot) * 4 * s, my + Math.sin(q.rot) * 4 * s, q.rot, 240, SPR.bRed, 7, 5);
      Sfx.cannon();
    }
  }
}

function aegNodeHit(b, r, n, dmg) {
  const G = Game;
  n.hp -= dmg; n.flash = 0.05;
  if (n.hp > 0) return;
  n.alive = false;
  const [x, y] = aegNodeXY(b, r, n);
  // knocked out, not gone: a flash and a shower of sparks (it blows with its ring)
  hitSpark(x, y, PC.blueHi); hitSpark(x, y, PC.hot);
  FX.add({ kind: 'glow', spr: SPR.glowC, x, y, size: 14, grow: 30, life: 0.18, alpha: 0.9, layer: 'high' });
  smokePuff(x, y, 8, { layer: 'low', vy: -20, alpha: 0.6 });
  Sfx.zap();
  G.reward(x, y, 800, 120);
  AEGIS.damage(b, 40);
  if (r.nodes.some(q => q.alive)) {
    if (!G.flags.aegNode) { G.flags.aegNode = true; G.say('tinker', "Got an emitter! Two more on that ring and it should drop.", 'tip'); }
    return;
  }
  r.alive = false; r.fall = 0;
  Sfx.zap(); G.shake(8);
  // and down it comes: its three emitters blow, one after another
  r.nodes.forEach((q, k) => G.later(k * 0.12, () => {
    if (G.boss !== b) return;
    const [qx, qy] = aegNodeXY(b, r, q);
    explosion(qx, qy, 26, { ground: true });
  }));
  FX.add({ kind: 'ring', x: b.x, y: b.y, size: r.R, grow: 80, life: 0.4, alpha: 0.8, layer: 'low', color: PC.blueHi });
  const left = aegRingsUp(b);
  if (left === 2) G.say('sand', "The outer ring's down! It's firing through fewer walls now, Kestrel. Expect more of it to get out.", 'tip');
  else if (left === 1) G.say('tinker', "One ring left, Lead!", 'tip');
  else {
    G.say('enemy', 'Aegis, containment is gone! The core is overloading—', 'talk');
    G.later(1.6, () => G.say('sand', "Nothing's holding it in now. Hit the core, and mind the spiral!", 'tip'));
  }
}

function aegGunHit(b, q, dmg) {
  const G = Game;
  q.hp -= dmg; q.flash = 0.05;
  if (q.hp > 0) return;
  q.alive = false;
  explosion(b.x + q.ox, b.y + q.oy, 34, { ground: true });
  G.reward(b.x + q.ox, b.y + q.oy, 1200, 180);
  AEGIS.damage(b, 60);
}

function aegDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 3.0; b.hp = 0;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 24000, 3400);
  G.stats.groundKills++;
  G.say('enemy', 'The Aegis is breached! Every dome on the line is going dark—', 'talk');
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function shieldwallInit(G) {
  G.swDomes = G.ground.filter(o => o.kind === 'swdome').map(o => o.dome);
  act4Init(G);
  wingInit(G);
}

function shieldwallUpdate(G, dt) {
  act4Update(G, dt);
  updateSwDomes(G, dt);
}

function shieldwallJumped(G, d) {
  // domes you skipped past are gone as far as the objective goes
  for (const dm of G.swDomes) if (dm.d < d - 200 && dm.up) { dm.up = false; dm.fall = 9; dm.skin.dead = true; for (const o of dm.under) o.shield = false; }
}

function shieldwallStartBoss(G) {
  G.targetScroll = 0;
  spawnAegisCore(G);
  G.showBanner('WARNING', 'The Aegis', 3.5, PC.redHi);
  G.later(1.0, () => G.say('sand', "That's the Aegis, the core that powers the line. Shoot through the gaps in its rings, or kill the emitters on them. Its fire comes out through the same gaps.", 'brief'));
  G.later(1.5, () => G.say('tinker', "So when we can hit it, it can hit us. Fair enough.", 'brief'));
  G.engageWhen(() => G.boss && G.boss.impl === AEGIS && G.boss.state === 'fight');
  loopWaves(G, [
    { type: 'sabre', xs: [160, 440] }, { type: 'cross', left: true, n: 5 }, { type: 'hover', xs: [170, 430], drop: 'repair' },
    { type: 'transport', x: 160, drop: 'ammoMain' }, { type: 'swarm', n: 6, x: 300 }, { type: 'transport', x: 440, drop: 'ammoSpecial' },
  ], 15, () => G.boss && G.boss.impl === AEGIS && G.boss.state !== 'dying', 16);
}

function shieldwallBar(G) {
  const b = G.boss;
  if (!b || b.impl !== AEGIS || b.state === 'dying') return null;
  let hp = Math.max(0, b.hp), max = AEG.CORE;
  for (const q of b.guns) { max += q.max; if (q.alive) hp += Math.max(0, q.hp); }
  for (const r of b.rings) for (const n of r.nodes) { max += n.max; if (n.alive) hp += Math.max(0, n.hp); }
  return ['THE AEGIS', hp / max, `RINGS ${aegRingsUp(b)}/3`];
}

function shieldwallDrawUnder(ctx, G) {
  // the bastion's floor, under everything (it scrolls in with the ground)
  const y = groundY(SW.CORE_D);
  if (y > -200 && y < H + 200) drawSpr(ctx, SPR.swBastion, W / 2, y, 0);
  drawSwCables(ctx, G);
}
function shieldwallDrawGround(ctx, G) {
  drawSwDomes(ctx, G);
  // before the fight, the core sits dim in the bastion
  if (!G.boss) {
    const y = groundY(SW.CORE_D);
    if (y > -60 && y < H + 60) drawSpr(ctx, SPR.swCore, W / 2, y, 0);
  }
}
function shieldwallDrawAir(ctx, G) {
  act4DrawAir(ctx, G);
}

// --- art ----------------------------------------------------------------------
function drawSwGenSpr(g) {
  // a squat generator: a concrete pad, a drum, a glowing coil on top
  g.beginPath(); g.rect(-15, -15, 30, 30); fillStroke(g, '#5c5d55', '#0e0f0d', 1);
  g.fillStyle = '#383a35'; for (const [x, y] of [[-11, -11], [11, -11], [-11, 11], [11, 11]]) g.fillRect(x - 2, y - 2, 4, 4);
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); fillStroke(g, linGrad(g, -10, -10, 10, 10, ['#88867b', '#383a35']), '#0e0f0d', 1);
  g.strokeStyle = '#8fb8c9'; g.lineWidth = 1.5;
  for (const r of [7, 4.5]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = '#ebe2c8'; g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fill();
  g.fillStyle = EN_RED; g.fillRect(-15, 13, 30, 2);
}
function drawSwCoreSpr(g) {
  // the core: a sphere on a ring of clamps
  for (let k = 0; k < 8; k++) {
    g.save(); g.rotate(k * TAU / 8);
    g.beginPath(); g.rect(-4, -30, 8, 9); fillStroke(g, '#4a4942', '#0e0f0d', 0.8);
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 22, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1.2);
  const gr = g.createRadialGradient(-6, -7, 2, 0, 0, 19);
  gr.addColorStop(0, '#ebe2c8'); gr.addColorStop(0.35, '#8fb8c9'); gr.addColorStop(1, '#2c444c');
  g.beginPath(); g.arc(0, 0, 18, 0, TAU); g.fillStyle = gr; g.fill();
  g.strokeStyle = 'rgba(14,15,13,0.5)'; g.lineWidth = 1;
  g.beginPath(); g.ellipse(0, 0, 18, 6, 0, 0, TAU); g.stroke();
  g.beginPath(); g.ellipse(0, 0, 6, 18, 0, 0, TAU); g.stroke();
}
function drawSwNodeSpr(g) {
  g.beginPath(); g.rect(-6, -7, 12, 14); fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#383a35', '#717068', '#383a35']), '#0e0f0d', 0.8);
  g.fillStyle = '#8fb8c9'; g.fillRect(-2, -5, 4, 10);
  g.fillStyle = EN_RED; g.fillRect(-6, 5, 12, 2);
}
function drawSwNodeDeadSpr(g) {
  // a burnt-out emitter: the housing scorched and split, its lens in shards
  g.beginPath(); g.moveTo(-6, -7); g.lineTo(4, -7); g.lineTo(6, -3); g.lineTo(5, 7); g.lineTo(-6, 7); g.closePath();
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#2b2c26', '#5c5d55', '#2b2c26']), '#0e0f0d', 0.8);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2, -5, 4, 10);
  g.fillStyle = '#8fb8c9'; g.fillRect(-2, -4, 1, 3); g.fillRect(1, 1, 1, 2); g.fillRect(-1, 3, 1, 1);
  g.fillStyle = '#e0823a'; g.fillRect(0, -2, 1, 1);
  g.fillStyle = '#5a2116'; g.fillRect(-6, 5, 12, 2);
  g.fillStyle = 'rgba(14,15,13,0.5)'; g.beginPath(); g.arc(3, -4, 2.5, 0, TAU); g.fill();
  g.strokeStyle = '#0e0f0d'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, -1); g.lineTo(-2, 1); g.lineTo(1, -2); g.lineTo(6, 0); g.stroke();
}
function drawSwBastionSpr(g) {
  // the bastion from above: an octagonal concrete floor, gun pads at its
  // shoulders, a road coming in from the south
  const oct = (r) => { g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) * TAU / 8; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
  g.fillStyle = '#5c574e'; g.fillRect(-12, 120, 24, 60);
  oct(176); fillStroke(g, '#4a4942', '#0e0f0d', 1.4);
  oct(166); fillStroke(g, '#6f6d64', '#383a35', 1);
  g.strokeStyle = 'rgba(14,15,13,0.25)'; g.lineWidth = 1;
  for (const r of [60, 100, 140]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.beginPath(); g.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); g.lineTo(Math.cos(a) * 160, Math.sin(a) * 160); g.stroke(); }
  // gun pads (at ±205, +40: just outside the floor)
  both(s => { g.beginPath(); g.arc(s * 205, 40, 24, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 1); g.fillStyle = '#383a35'; g.beginPath(); g.arc(s * 205, 40, 15, 0, TAU); g.fill(); });
  // hazard bands round the core well
  g.beginPath(); g.arc(0, 0, 36, 0, TAU); fillStroke(g, '#2b2c26', '#0e0f0d', 1);
  g.fillStyle = '#c79a2e'; for (let k = 0; k < 12; k += 2) { g.beginPath(); g.arc(0, 0, 36, k * TAU / 12, (k + 1) * TAU / 12); g.arc(0, 0, 31, (k + 1) * TAU / 12, k * TAU / 12, true); g.closePath(); g.fill(); }
}
function buildShieldwallSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.swGen = P(36, 36, drawSwGenSpr);
  SPR.swCore = P(66, 66, drawSwCoreSpr);
  SPR.swNode = P(16, 18, drawSwNodeSpr);
  SPR.swNodeDead = P(16, 18, drawSwNodeDeadSpr);
  SPR.swBastion = P(470, 380, drawSwBastionSpr);
  SPR.swBolt = ballSprite('#5d8aa0', '#ebe2c8', 5.2);
}
