'use strict';
// ---------------------------------------------------------------------------
// Operation Greywater (Act I, mission 4, the end of Act I): retake Greywater
// airfield. Tinker flies on your wing in her new Shrike. You escort three
// transports carrying the 3rd Airborne to the drop zone, cover the
// paratroopers against the armored counterattack (the scroll slows right down
// while they dig in), then run down the heavy transport Condor as it tries to
// fly the Directorate's staff out. If the Condor escapes the mission still
// counts: Greywater is what we came for.
// ---------------------------------------------------------------------------

const GZ = {
  FIELD: 5050, FIELD1: 7700,    // Greywater airfield
  DROP: 4750,                   // cam distance where the transports open their doors
  RUNWAY_X: 300, TAXI_X: 418,
  END: 6600,                    // for the HUD progress bar
  GEN_END: 26000,               // the Condor chase covers a lot of ground
};
const DZ_SCROLL = 11, DZ_TIME = 44;

const GREYWATER_STOPS = [[-1e9, [80, 88, 54]], [GZ.FIELD - 600, [84, 90, 56]], [GZ.FIELD, [88, 92, 60]], [GZ.FIELD1 + 300, [74, 84, 50]], [1e9, [64, 76, 46]]];

// ---------------------------------------------------------------------------
function generateGreywater(seed) {
  const R = makeRng(seed ^ 0x27d4eb2f);
  const m = { seed, stops: GREYWATER_STOPS, paint: paintGreywater };
  const p0 = R() * TAU, p1 = R() * TAU;
  // the river road from the south, swinging round the airfield's west side
  m.roadX = d => d < GZ.FIELD - 500 ? 160 + 80 * Math.sin(d * 0.0009 + p0) : lerp(160 + 80 * Math.sin(d * 0.0009 + p0), 70, smooth(GZ.FIELD - 500, GZ.FIELD - 100, d));
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -200; m.road1 = GZ.GEN_END;
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < 16 + r;
  // the Grey, a small river the road follows in the south
  m.riverX = d => m.roadX(d) + 120 + 30 * Math.sin(d * 0.0021 + p1);
  m.onWater = (x, d) => d < GZ.FIELD - 700 && Math.abs(x - m.riverX(d)) < 20;
  m.inField = (x, d, pad = 0) => d > GZ.FIELD - pad && d < GZ.FIELD1 + pad && x > 150 - pad && x < 560 + pad;
  m.reserved = (x, d, r) => (d > GZ.FIELD - 30 && d < GZ.FIELD1 + 30 && (Math.abs(x - GZ.RUNWAY_X) < 40 + r || Math.abs(x - GZ.TAXI_X) < 16 + r));

  const clear = (x, d, r) => m.onRoad(x, d, r + 6) || Math.abs(x - m.riverX(d)) < r + 34 && d < GZ.FIELD - 600 || m.inField(x, d, r + 30);
  m.fields = makeFields(R, -100, GZ.GEN_END, (x, d, r) => !clear(x, d, r));
  m.houses = [];
  for (const [cd, cx] of [[1300, m.roadX(1300) + 60], [2900, m.roadX(2900) - 50], [4300, m.roadX(4300) + 70]]) {
    for (let i = 0; i < 9; i++) {
      const d = cd + R.range(-120, 120), x = cx + R.range(-70, 70);
      if (m.onRoad(x, d, 14) || m.onWater(x, d) || m.houses.some(o => dist2(o.x, o.d, x, d) < 28 * 28)) continue;
      m.houses.push({ x, d, w: R.range(18, 28), h: R.range(14, 20), a: R.range(-0.1, 0.1), roof: R.pick(ROOFS), ruin: R.chance(0.2) });
    }
  }
  // bomb craters on the airfield from the Saltline raid
  m.craters = [];
  for (let i = 0; i < 50; i++) {
    const d = R.range(GZ.FIELD, GZ.FIELD1), x = R.range(170, 550);
    m.craters.push({ x, d, r: R.range(5, 11) });
  }
  m.craters.sort((a, b) => a.d - b.d);
  m.trees = [];
  for (let d = 0; d < GZ.GEN_END; d += R.range(30, 70)) {
    const cx = R.range(-30, W + 30), rad = R.range(18, 60);
    for (let i = 0, n = Math.round(rad * 0.3); i < n; i++) {
      const a = R() * TAU, rr = Math.sqrt(R()) * rad, x = cx + Math.cos(a) * rr, dd = d + Math.sin(a) * rr, r = R.range(4.5, 9);
      if (clear(x, dd, r) || m.houses.some(o => dist2(o.x, o.d, x, dd) < 22 * 22) || m.fields.some(f => dist2(f.x, f.d, x, dd) < (f.rad * 0.7) ** 2)) continue;
      m.trees.push({ x, d: dd, r, c: R.int(0, 3), o: R() * TAU });
    }
  }
  m.trees.sort((a, b) => a.d - b.d);
  return m;
}

function paintGreywater(g, c) {
  const { m, d0, d1, near } = c;
  g.lineJoin = 'round';
  paintFields(g, m.fields, near);
  // the Grey
  const rv = northLine(m.riverX, -200, GZ.FIELD - 650, d0, d1, 10);
  if (rv) {
    g.lineCap = 'round';
    g.strokeStyle = '#5a4a33'; g.lineWidth = 50; g.stroke(rv);
    g.strokeStyle = '#2c444c'; g.lineWidth = 36; g.stroke(rv);
    g.strokeStyle = 'rgba(74,103,105,0.6)'; g.lineWidth = 16; g.stroke(rv);
  }
  // the airfield: grass apron, runway, taxiway, hardstands
  if (d1 > GZ.FIELD - 80 && d0 < GZ.FIELD1 + 80) {
    const a = Math.max(GZ.FIELD, d0 - 20), b = Math.min(GZ.FIELD1, d1 + 20);
    g.fillStyle = 'rgba(92,95,74,0.55)'; g.fillRect(150, -b, 410, b - a);
    g.save(); g.setLineDash([3, 5]); g.strokeStyle = 'rgba(136,134,123,0.7)'; g.lineWidth = 1.4;
    g.strokeRect(150, -GZ.FIELD1, 410, GZ.FIELD1 - GZ.FIELD); g.restore();
    const rx = GZ.RUNWAY_X;
    g.fillStyle = '#383a35'; g.fillRect(rx - 34, -b, 68, b - a);
    g.fillStyle = '#4a4c46'; g.fillRect(rx - 30, -b, 60, b - a);
    g.fillStyle = 'rgba(211,203,180,0.8)';
    for (let d = Math.ceil(a / 60) * 60; d < b; d += 60) g.fillRect(rx - 1.5, -d - 18, 3, 18);
    g.fillRect(rx - 30, -b, 2, b - a); g.fillRect(rx + 28, -b, 2, b - a);
    for (const td of [GZ.FIELD + 40, GZ.FIELD1 - 70]) {
      if (td < a - 40 || td > b + 40) continue;
      for (let i = 0; i < 6; i++) g.fillRect(rx - 26 + i * 9 + (i > 2 ? 2 : 0), -td - 30, 4, 30);
    }
    g.fillStyle = '#4a4c46'; g.fillRect(GZ.TAXI_X - 10, -b, 20, b - a);
    g.fillStyle = 'rgba(199,154,46,0.8)';
    for (let d = Math.ceil(a / 24) * 24; d < b; d += 24) g.fillRect(GZ.TAXI_X - 1, -d - 10, 2, 10);
    for (const sd of [GZ.FIELD + 400, GZ.FIELD + 1200, GZ.FIELD + 2000]) {
      if (sd < a - 120 || sd > b + 120) continue;
      g.fillStyle = '#4a4c46'; g.fillRect(GZ.TAXI_X - 10, -sd - 10, 120, 20); g.fillRect(rx + 30, -sd - 10, GZ.TAXI_X - rx - 30, 20);
      g.fillStyle = '#5c5d55'; g.fillRect(GZ.TAXI_X + 40, -sd - 70, 100, 140);
      g.fillStyle = 'rgba(14,15,13,0.6)'; g.fillRect(GZ.TAXI_X + 52, -sd - 50, 76, 100);   // a burnt-out hangar's floor
      g.fillStyle = '#717068'; g.fillRect(GZ.TAXI_X + 52, -sd - 52, 76, 4); g.fillRect(GZ.TAXI_X + 52, -sd + 48, 76, 4);
    }
    paintCraters(g, m.craters, d0, d1);
  }
  // the road
  const rd = northLine(m.roadX, m.road0, m.road1, d0, d1, 14);
  if (rd) {
    g.lineCap = 'butt';
    g.strokeStyle = '#625843'; g.lineWidth = 28; g.stroke(rd);
    g.strokeStyle = '#34352f'; g.lineWidth = 22; g.stroke(rd);
    g.save(); g.setLineDash([12, 12]); g.strokeStyle = 'rgba(199,154,46,0.7)'; g.lineWidth = 2; g.stroke(rd); g.restore();
  }
  paintHouses(g, m.houses, near);
  paintTrees(g, m.trees, d0, d1, TREE_COLS);
  return null;
}

// ---------------------------------------------------------------------------
// The counterattack: tanks that roll down on the drop zone and call fire on
// the paratroopers (telegraphed: kill the tank before its marker closes).
// ---------------------------------------------------------------------------
Object.assign(GROUND_TYPES, {
  atank: { spr: 'tank', turret: 'tankTurret', hp: 24, r: 15, score: 250, credits: 35, size: 22, sh: 3, turn: 1.6, wreck: 18, update: updateAssaultTank },
  ahtank: { spr: 'htank', turret: 'htankTurret', hp: 90, r: 19, score: 650, credits: 95, size: 30, sh: 3, turn: 1.1, wreck: 22, ml: 26, update: updateAssaultTank },
});

function updateAssaultTank(o, dt) {
  const G = Game;
  if (!o.halted) {
    o.d -= 15 * dt;
    o.rot = Math.PI;
    if (chance(dt * 6)) FX.add({ kind: 'smoke', x: o.sx, y: o.sy - 16, size: 3, grow: 10, life: 0.8, alpha: 0.25, ground: true, layer: 'ground' });
    if (groundY(o.d) >= o.haltY) { o.halted = true; o.cd = rand(1.2, 2.6); }
    o.sx = o.x; o.sy = groundY(o.d);
  }
  o.tx = o.sx; o.ty = o.sy;
  if (o.strike && !o.strike.done) {
    const [x, y] = friendXY(o.strike.target);
    o.trot = turnToward(o.trot, headingOf(x - o.sx, y - o.sy), 1.8 * dt);
    return false;
  }
  o.strike = null;
  if (o.halted && G.state === 'play' && o.sy > 40 && o.sy < H - 200) {
    o.cd -= dt;
    if (o.cd <= 0) {
      const t = pickStrikeTarget(o.sx, o.sy, { kinds: ['ground'], minY: o.sy + 40, maxY: H - 120, near: true });
      if (t && Math.hypot(t.sx - o.sx, t.sy - o.sy) < 420) {
        // two lighter rounds; knock the tank out between them and the paras live
        o.strike = addStrike('shell', o, t, { dmg: STRIKE_HALF, shots: 2, gap: 2.4, dur: 3.4 });
        o.cd = rand(7, 9);
        return false;
      }
      o.cd = 1;
    }
  }
  // otherwise it's an ordinary tank and shoots at you
}

// ---------------------------------------------------------------------------
// The drop: each transport puts out three sticks; every chute lands as a
// squad. Then the scroll slows while the counterattack comes in.
// ---------------------------------------------------------------------------
function startDrop(G) {
  G.flags.dropped = true;
  G.chutes = [];
  const live = G.escorts.filter(e => !e.dead);
  // squads that went down with a lost transport never reach the ground
  const ob = G.objectives.find(o => o.id === 'paras');
  const lost = (3 - live.length) * 3;
  if (ob && lost) {
    ob.count = Math.max(0, ob.count - lost);
    if (ob.count < ob.need) G.showNotice('OBJECTIVE FAILED', ob.label, PC.redHi);
    UI.updateObjectives(G);
  }
  live.forEach((e, i) => {
    for (let k = 0; k < 3; k++) {
      G.later(0.3 + k * 0.55 + i * 0.2, () => {
        if (e.dead) return;
        const land = rand(250, 370), u0 = 3.2;
        const tx = clamp(e.x + rand(-60, 60) + (k - 1) * 40, 70, 530);
        G.chutes.push({ x0: e.x + rand(-10, 10), y0: e.y + 20, tx, d: G.rcam + H - land + DZ_SCROLL * u0 + 40, t: 0, dur: u0 });
      });
    }
  });
  G.say('sefa', 'Green light! Go, go, go!', 'talk');
  G.later(4, () => { for (const e of G.escorts) e.leaving = true; });
  G.later(5.5, () => G.say('tinker', "Transports are clear and heading home. Nice flying, Lead!", 'talk'));
  // the drop zone set piece
  G.targetScroll = DZ_SCROLL;
  G.dz = { t: 0 };
  G.later(5, () => G.say('control', "Troops on the ground. Their armor is moving on the drop zone from the north. Cover the paratroopers, Kestrel.", 'brief'));
  const waves = [
    [12, ['atank', 150], ['atank', 450]],
    [17, ['atank', 260], ['atank', 520]],
    [22, ['ahtank', 300]],
    [27, ['atank', 110], ['ahtank', 470]],
    [32, ['atank', 220], ['atank', 380]],
    [37, ['ahtank', 160], ['atank', 500]],
  ];
  for (const [t, ...units] of waves) {
    G.later(t, () => {
      if (G.state !== 'play') return;
      units.forEach(([kind, x], j) => {
        const o = makeGround(kind, x + rand(-20, 20), G.rcam + H + 50 + j * 40, { tag: 'armor', haltY: rand(120, 210), rot: Math.PI, trot: Math.PI });
        G.ground.push(o);
      });
    });
  }
  G.later(14, () => runWave({ type: 'strike', kind: 'bomber' }));
  G.later(18, () => runWave({ type: 'lancer', xs: [300] }));
  G.later(19, () => runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [170, 430] }));
  G.later(24, () => runWave({ type: 'strike', kind: 'bomber' }));
  G.later(29, () => runWave({ type: 'strike', kind: 'bomber' }));
  G.later(31, () => runWave({ type: 'strike', kind: 'lancer', at: ['ground'], xs: [140, 460] }));
  G.later(34, () => runWave({ type: 'hover', xs: [150, 450], drop: 'repair' }));
  G.later(16, () => G.say('sefa', "Armor on the runway! We've got rifles and harsh language down here, Kestrel. The rest is up to you.", 'talk'));
  G.later(DZ_TIME, () => endDrop(G));
}

function endDrop(G) {
  if (!G.dz || G.state !== 'play') return;
  G.dz = null;
  G.targetScroll = SCROLL_SPEED;
  const ob = G.objectives.find(o => o.id === 'paras');
  if (ob && ob.count >= ob.need) G.say('sefa', "Greywater is ours! Tower, hangars, the lot. Thank you, Kestrel. Drinks are on the 3rd.", 'brief');
  else G.say('control', "The 3rd has a foothold, Kestrel, but they've paid for it. Greywater is ours.", 'brief');
  G.later(9, () => G.say('tinker', "Lead! Big four-engine job lifting off the north strip behind us. That's their staff running for it!", 'brief'));
  G.later(14, () => { if (G.state === 'play') G.startBoss(); });
}

function updateChutes(G, dt) {
  if (!G.chutes) return;
  for (const c of G.chutes) {
    c.t += dt;
    if (c.t >= c.dur && !c.landed) {
      c.landed = true;
      const f = makeFriend('para', c.tx, c.d, { tag: 'paras', active: true });
      G.friends.push(f);
      smokePuff(c.tx, groundY(c.d), 8, { alpha: 0.4 });
    }
  }
  G.chutes = G.chutes.filter(c => !c.landed);
}
function drawChutes(ctx, G) {
  if (!G.chutes) return;
  for (const c of G.chutes) {
    const u = clamp(c.t / c.dur, 0, 1), e = easeOutCubic(u);
    const gy = groundY(c.d), x = lerp(c.x0, c.tx, e) + 6 * Math.sin(c.t * 2.4), y = lerp(c.y0, gy, u);
    const sc = lerp(1.5, 0.9, u);
    drawSpr(ctx, SPR.chute, x + 20 * (1 - u), y + 30 * (1 - u), 0, sc * 0.9, 0.25, 1, 'shadow');
    drawSpr(ctx, SPR.chute, x, y - 10 * (1 - u), 0, sc);
  }
}

// ---------------------------------------------------------------------------
// The Condor: four engines, a tail gun, two dorsal guns and a missile pod.
// She overtakes you from behind and climbs away north. Knock out engines to
// slow her (each one buys time); bring her down before she's out of reach.
// ---------------------------------------------------------------------------
let CONDOR_HP = 820, CONDOR_ENGINE_HP = 130, CONDOR_TIME = 70, CONDOR_Y = 190;   // (let: NG+ scales the HP, ngp.js)
// a flat-out chase: the ground streams past at about twice the usual rate
const CONDOR_SCROLL = 140;

function spawnCondor(G) {
  G.boss = {
    impl: CONDOR, x: W / 2 + 60, y: H + 180, t: 0, state: 'enter', hp: CONDOR_HP, maxHp: CONDOR_HP, flash: 0,
    engines: CONDOR_ENGINES.map(ox => ({ ox, oy: -6, hp: CONDOR_ENGINE_HP, alive: true, flash: 0, smokeT: 0 })),
    guns: [
      { ox: 0, oy: 64, rot: Math.PI, fireT: 2.2, burst: 0, burstT: 0, kind: 'tail', muzzle: 0 },
      { ox: -15, oy: -22, rot: Math.PI, fireT: 3.0, kind: 'dorsal', muzzle: 0 },
      { ox: 15, oy: -22, rot: Math.PI, fireT: 4.4, kind: 'dorsal', muzzle: 0 },
    ],
    turrets: [], podT: 4, escapeT: CONDOR_TIME, noBump: true, bump: [105, 34], dyingT: 0,
  };
  Sfx.flyby();
}

const CONDOR = {
  update(b, dt) {
    const G = Game, p = G.player;
    b.t += dt; b.flash -= dt;
    for (const e of b.engines) e.flash -= dt;
    for (const gn of b.guns) gn.muzzle -= dt;
    const alive = b.engines.filter(e => e.alive).length;
    if (b.state === 'enter') {
      const u = clamp(b.t / 5.5, 0, 1);
      b.y = lerp(H + 180, CONDOR_Y, easeOutCubic(u)); b.x = lerp(W / 2 + 60, W / 2, u);
      if (u >= 1) { b.state = 'fight'; b.t = 0; b.noBump = false; condorEscorts(G); }
    } else if (b.state === 'fight') {
      b.escapeT -= dt;
      const lag = 1 - b.escapeT / CONDOR_TIME;
      // down to two engines her sway narrows: glide into it, don't jump
      b.swayA = approach(b.swayA ?? 120, alive > 2 ? 120 : 72, 0.7, dt);
      b.x = W / 2 + b.swayA * Math.sin(b.t * 0.28);
      b.y = CONDOR_Y - 50 * clamp(lag, 0, 1) + 8 * Math.sin(b.t * 0.9);
      if (G.player.alive && G.state === 'play') condorGuns(b, dt, alive);
      if (b.escapeT <= 12 && !b.warned) { b.warned = true; G.say('control', "She's nearly out of reach, Kestrel! Ten seconds!", 'tip'); }
      if (b.escapeT <= 0) { b.state = 'escape'; b.t = 0; b.noBump = true; G.objectives.find(o => o.id === 'condor').escaped = true; G.showNotice('OBJECTIVE FAILED', 'The Condor escaped', PC.redHi); }
    } else if (b.state === 'escape') {
      b.y -= (40 + b.t * 90) * dt;
      if (b.y < -220) {
        G.boss = null;
        G.onBossKilled({ who: 'varga', text: "The Condor's away. Let it go, Kestrel. Greywater is ours, and that's the job done.", sub: 'Greywater is retaken. The Condor escaped.' });
        return;
      }
    } else if (b.state === 'dying') {
      b.dyingT -= dt;
      b.y += 50 * dt; b.x += 30 * dt * Math.sign(b.x - W / 2 || 1);
      if (chance(dt * 16)) explosion(b.x + rand(-100, 100), b.y + rand(-30, 40), rand(20, 40));
      if (b.dyingT <= 0) {
        for (let k = 0; k < 7; k++) explosion(b.x + rand(-110, 110), b.y + rand(-50, 50), rand(34, 60));
        explosion(b.x, b.y, 110);
        G.whiteout = 0.6; G.shake(22);
        G.boss = null;
        G.onBossKilled();
        return;
      }
    }
    // smoke and fire from dead engines
    for (const e of b.engines) {
      if (e.alive) continue;
      e.smokeT -= dt;
      if (e.smokeT <= 0) {
        e.smokeT = 0.05;
        smokePuff(b.x + e.ox + rand(-4, 4), b.y + e.oy + 14, rand(6, 10), { ground: false, layer: 'high', vy: 110, alpha: 0.55 });
        if (chance(0.4)) FX.add({ kind: 'glow', spr: SPR.glowO, x: b.x + e.ox, y: b.y + e.oy + 6, size: rand(8, 14), life: 0.12, alpha: 0.9, layer: 'high' });
      }
    }
  },

  hit(b, x, y, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return false;
    const dx = x - b.x, dy = y - b.y;
    for (const e of b.engines) {
      if (!e.alive) continue;
      // a round anywhere in the nacelle's column, from the wing's trailing edge up, hits the engine
      if (Math.abs(dx - e.ox) < 11 && dy > e.oy - 26 && dy < 16) { condorEngineHit(b, e, dmg); return true; }
    }
    if ((dx * dx) / (17 * 17) + (dy * dy) / (72 * 72) < 1) { this.damage(b, dmg); return true; }
    if (Math.abs(dx) < 112 && dy > -18 + Math.max(0, Math.abs(dx) - 20) * 0.1 && dy < 14) { this.damage(b, dmg * 0.5); return true; }
    if (Math.abs(dx) < 40 && dy > 50 && dy < 68) { this.damage(b, dmg * 0.6); return true; }
    return false;
  },

  damage(b, dmg) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    b.hp -= dmg; b.flash = 0.04;
    if (b.hp <= 0) condorDown(b);
  },

  shadow(ctx, b) {
    drawSpr(ctx, SPR.condor, b.x + 44, b.y + 70, 0, 0.86, 0.3, 1, 'shadow');
  },

  draw(ctx, b) {
    ctx.globalCompositeOperation = 'lighter';
    for (const e of b.engines) {
      if (!e.alive) continue;
      const fl = rand(0.8, 1.2);
      ctx.drawImage(SPR.glowO.img, b.x + e.ox - 7 * fl, b.y + e.oy + 10, 14 * fl, 18 * fl);
    }
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.condor, b.x, b.y);
    if (b.flash > 0) drawSpr(ctx, SPR.condor, b.x, b.y, 0, 1, 0.16, 1, 'white');
    for (const e of b.engines) {
      const ex = b.x + e.ox, ey = b.y + e.oy;
      if (!e.alive) {
        ctx.fillStyle = '#0e0f0d'; ctx.beginPath(); ctx.ellipse(ex, ey, 8, 14, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5a2116'; ctx.beginPath(); ctx.ellipse(ex, ey + 2, 4, 7, 0, 0, TAU); ctx.fill();
        continue;
      }
      drawSpr(ctx, SPR.condorEngine, ex, ey);
      if (e.flash > 0) drawSpr(ctx, SPR.condorEngine, ex, ey, 0, 1, 0.7, 1, 'white');
    }
    for (const gn of b.guns) {
      const gx = b.x + gn.ox, gy = b.y + gn.oy;
      drawSpr(ctx, SPR.bossTurret, gx, gy, gn.rot, 0.7);
      if (gn.muzzle > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(SPR.glowY.img, gx + dirX(gn.rot) * 17 - 8, gy + dirY(gn.rot) * 17 - 8, 16, 16);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  },

  aims(b, L) {
    if (b.state !== 'fight' && b.state !== 'enter') return;
    for (const e of b.engines) if (e.alive) L.push({ ref: e, x: b.x + e.ox, y: b.y + e.oy, seek: true });
    L.push({ ref: b, x: b.x, y: b.y, seek: true });
  },
};

function condorEngineHit(b, e, dmg) {
  const G = Game;
  e.hp -= dmg; e.flash = 0.05;
  if (e.hp > 0) return;
  e.alive = false;
  explosion(b.x + e.ox, b.y + e.oy, 36);
  G.reward(b.x + e.ox, b.y + e.oy, 800, 100);
  b.hp -= 30;
  // a dead engine slows her down: more time to catch her
  b.escapeT = Math.min(CONDOR_TIME, b.escapeT + 12);
  const n = b.engines.filter(x => x.alive).length;
  if (n === 3) G.say('tinker', "One engine gone! She's slowing down, Lead!", 'tip');
  else if (n === 2) G.say('control', "She's down to two engines, Kestrel! She can't stay up much longer.", 'tip');
  if (n <= 1 || b.hp <= 0) condorDown(b);
}

function condorDown(b) {
  const G = Game;
  if (b.state === 'dying') return;
  b.state = 'dying'; b.dyingT = 2.8; b.hp = 0; b.noBump = true;
  G.eBullets.length = 0;
  G.reward(b.x, b.y, 10000, 1400);
  G.objectiveHit('condor');
  G.stats.airKills++;
  G.say('tinker', "She's going in! The Condor's going in!", 'talk');
}

function condorGuns(b, dt, alive) {
  const G = Game, p = G.player, sp = alive <= 2 ? 1.3 : 1;
  for (const gn of b.guns) {
    const gx = b.x + gn.ox, gy = b.y + gn.oy, aim = aimFrom(gx, gy);
    gn.rot = turnToward(gn.rot, aim, 2.6 * dt);
    gn.fireT -= dt * sp;
    if (gn.kind === 'tail') {
      if (gn.burst > 0) {
        gn.burstT -= dt;
        if (gn.burstT <= 0) { gn.burst--; gn.burstT = 0.11; gn.muzzle = 0.05; eShot(gx + dirX(gn.rot) * 16, gy + dirY(gn.rot) * 16, gn.rot + rand(-0.05, 0.05), 250, SPR.bOrange, 6); Sfx.eshot(); }
      } else if (gn.fireT <= 0) { gn.burst = 5; gn.burstT = 0; gn.fireT = rand(1.7, 2.2) / G.diff; }
    } else if (gn.fireT <= 0) {
      gn.fireT = rand(2.8, 3.4) / G.diff; gn.muzzle = 0.08;
      eFan(gx, gy, gn.rot, 5, 0.6, 175, SPR.bPink, 7);
      Sfx.eshot();
    }
  }
  b.podT -= dt * sp;
  if (b.podT <= 0) {
    b.podT = rand(4.6, 5.4) / G.diff;
    for (const s of [-1, 1]) launchMissile(b.x + s * 30, b.y + 20, Math.PI + s * 0.5);
    if (alive <= 2) launchMissile(b.x, b.y + 40, Math.PI);
  }
}

// Her escort falls back to cover her: a wave every few seconds while she runs.
function condorEscorts(G) {
  const seq = [
    { type: 'sine', x: 300, n: 4 }, { type: 'lancer', xs: [150, 450] }, { type: 'cross', left: true, n: 4 },
    { type: 'hover', xs: [150, 450], drop: 'repair' }, { type: 'uturn', left: false, n: 5 },
    { type: 'column', x: 180, n: 4 }, { type: 'lancer', xs: [300] }, { type: 'cross', left: false, n: 5 },
  ];
  let i = 0;
  const next = () => {
    const b = G.boss;
    if (!b || b.impl !== CONDOR || b.state !== 'fight' || G.state !== 'play') return;
    runWave(seq[i++ % seq.length]);
    G.later(i === 1 ? 6 : 7.5, next);
  };
  G.later(3, next);
  G.later(5, () => G.say('enemy', 'Condor to all fighters: we are under attack! Form on us, form on us!', 'talk'));
}

function condorBar(G) {
  const b = G.boss;
  if (!b || !b.engines || b.state === 'dying' || b.state === 'escape') return null;
  const eng = b.engines.reduce((s, e) => s + Math.max(0, e.hp), 0);
  const frac = (Math.max(0, b.hp) + eng) / (b.maxHp + CONDOR_ENGINE_HP * 4);
  const n = b.engines.filter(e => e.alive).length;
  return ['CONDOR TRANSPORT', frac, b.state === 'fight' ? `ENGINES ${n} · ESCAPE ${Math.max(0, Math.ceil(b.escapeT))}S` : `ENGINES ${n}`];
}

// ---------------------------------------------------------------------------
// Placement. Briefing lulls: 780-1480, 3650-4350, 4850-5550.
// ---------------------------------------------------------------------------
function placeGreywater(m, seed) {
  const R = makeRng(seed ^ 0x165667b1);
  const { add, place, finish } = groundPlacer(m);
  const busy = d => (d > 780 && d < 1480) || (d > 3650 && d < 4350) || (d > 4850 && d < 5550);
  // the flak belt along the road
  for (let d = 1550; d < 3600; d += R.range(230, 320)) {
    if (busy(d)) continue;
    const s = R.chance(0.5) ? -1 : 1;
    place(R.chance(0.4) ? 'sam' : R.chance(0.4) ? 'flak' : 'aa', clamp(m.roadX(d) + s * R.range(70, 150), 35, W - 35), d, { tag: 'flak' });
  }
  for (const [kind, x, d] of [['sam', 480, 2300], ['sam', 90, 3300], ['flak', 520, 4500], ['aa', 90, 4650], ['sam', 300, 4800]]) place(kind, x, d, { tag: 'flak' });
  // the airfield's own guns, which the counterattack falls back on
  // (all of it scrolls in during the drop zone fight, none during the briefings around it)
  for (const [kind, x, d] of [['aa', 180, 5800], ['flak', 540, 5900], ['aa', 520, 5980], ['sam', 175, 6050]]) place(kind, x, d, { tag: 'flak' });
  // armor parked on the road outside the field
  for (const d of [1600, 2650, 3450]) add('tank', m.roadX(d) + 4, d, { road: true, dir: -1, speed: 10, lane: 5 });
  return finish();
}

// ---------------------------------------------------------------------------
function greywaterScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel flight, Harrow Control. Three transports with the 3rd Airborne aboard, bound for Greywater. Get them to the drop zone.");
  chat(470, 'tinker', "Kestrel Two on your wing, Lead! Feels good to be flying again. I'll stay tucked in. You lead.");
  chat(700, 'sefa', "Dunmore, 3rd Airborne. My people are packed in like sardines back here, Kestrel. Keep the fighters off us.");
  wave(900, { type: 'column', x: 200, n: 4 });
  wave(1150, { type: 'strike', kind: 'run', n: 2 });
  chat(1220, 'tinker', "Fighters diving on the transports! Get them before they're in gun range, Lead!");
  wave(1500, { type: 'uturn', left: true, n: 5 });
  wave(1650, { type: 'lancer', xs: [300] });
  wave(1750, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [170, 430] });
  chat(1820, 'sefa', "Missile coming for us! Kestrel, shoot it down!");
  wave(2050, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(2350, { type: 'strike', kind: 'run', n: 2 });
  wave(2450, { type: 'lancer', xs: [160, 440] });
  wave(2600, { type: 'sine', x: 300, n: 5 });
  chat(2700, 'enemy', 'Greywater control to all flights: enemy transports inbound. Stop them before the field!');

  brief(2900, 'varga', "Greywater's flak belt is ahead. Their seekers will go for Tinker as readily as you, Kestrel. Flares if you've got them.");
  wave(3600, { type: 'strike', kind: 'run', n: 3 });
  wave(3800, { type: 'cross', left: false, n: 5 });
  wave(3700, { type: 'lancer', xs: [300] });
  wave(3950, { type: 'strike', kind: 'lancer', at: ['escort'], xs: [200, 400] });

  brief(4100, 'sefa', "Drop zone in sight. Stand up, hook up! Once we're down, Kestrel, their armor will come for us from the north.");
  S.push({ d: GZ.DROP, fn: startDrop });
  return S.sort((a, b) => a.d - b.d);
}

const GREYWATER_OBJECTIVES = [
  { id: 'escort', label: 'Get the transports to the drop zone', bonus: 300, protect: true, total: 3, need: 2, hud: 'TRANSPORTS', until: 'dropped' },
  { id: 'paras', label: 'Hold the drop zone', bonus: 300, protect: true, total: 9, need: 6, hud: 'PARAS' },
  { id: 'flak', label: 'Silence the flak belt', bonus: 150, frac: 0.6 },
  { id: 'armor', label: 'Break the counterattack', bonus: 200, total: 11, frac: 0.6 },
  { id: 'condor', label: 'Bring down the Condor', bonus: 800, total: 1 },
];

const GREYWATER_ZONES = [
  [0, 'Grey valley'], [GZ.FIELD - 1400, 'Greywater flak belt'], [GZ.FIELD - 300, 'Greywater airfield'], [GZ.FIELD1, 'North strip'],
];

function greywaterInit(G) {
  G.chutes = null; G.dz = null;
  spawnEscorts(G, 3, 470);
  wingInit(G);
}
function greywaterUpdate(G, dt) {
  updateChutes(G, dt);
  if (G.dz) G.dz.t += dt;
}
function greywaterStartBoss(G) {
  G.showBanner('WARNING', 'Heavy transport escaping', 3, PC.redHi);
  G.targetScroll = CONDOR_SCROLL;
  spawnCondor(G);
  G.later(2.5, () => G.say('control', "That's a Condor heavy transport, Kestrel, carrying their staff. Go for the engines. Every one you kill slows her down.", 'brief'));
}
function greywaterJumped(G, d) {
  G.chutes = null;
  if (d >= GZ.DROP && !G.flags.dropped) { for (const e of G.escorts) { e.leaving = true; } G.flags.dropped = true; }
  // past the drop zone: straight to the Condor (for testing)
  if (d >= GZ.DROP + 900) G.later(1, () => { if (G.state === 'play' && !G.boss) G.startBoss(); });
}
