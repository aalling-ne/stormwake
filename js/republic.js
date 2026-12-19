'use strict';
// ---------------------------------------------------------------------------
// The rest of the Republic's little air force, seen now and then along the
// way: the Harrow flying school's Wren trainers (Juno and her cadets, Pip
// among them) and the old Gannet fighters of Petrel squadron (Pip again,
// once he has his wings).
//
// A flight is a handful of scripted jets (Game.flights). Each one either
// flies a course of waypoints up the screen, holds a spot on the screen,
// holds a slot beside you (like Kestrel Three and Four), or is steered by
// its mission. Their guns fire at whatever crosses their noses, and those
// kills pay nothing (Game.noPay). Nothing hits them unless a mission says
// so. `low` jets fly under a cloud deck: smaller and dimmer, drawn under the
// aircraft and the wisps, and out of reach of your rounds.
// Also here: the Wrens' parachute flares (Undertow), which light the ground
// at night, and rockets (a Wren's practice rockets, a Gannet's pair).
// ---------------------------------------------------------------------------

// ---- art (nose up) ---------------------------------------------------------
const RP_GLASS = ['#8fb8c9', '#2c444c'];
const RP_ROUNDEL = (g, x, y, r) => {
  g.beginPath(); g.arc(x, y, r, 0, TAU); fillStroke(g, '#2c3f4a', '#111', 0.4);
  g.beginPath(); g.arc(x, y, r * 0.45, 0, TAU); g.fillStyle = '#d9b13c'; g.fill();
};

// The Wren: the school's two-seat jet trainer. Straight wings with tip
// tanks, a tandem canopy, a T-tail, training-yellow bands, and a pod of
// practice rockets under each wing.
function drawWrenSpr(g) {
  const skin = linGrad(g, -20, 0, 20, 0, ['#7d7f6c', '#b5b39c', '#7d7f6c']);
  both(s => {
    // rocket pods (under the wing, so drawn first)
    g.beginPath(); g.roundRect(s * 11 - 1.7, -6, 3.4, 10, 1.4); fillStroke(g, '#494b44', '#1b1d1a', 0.4);
    g.fillStyle = '#c75b26'; g.fillRect(s * 11 - 1.1, -6.6, 2.2, 1.2);
    // straight wing, a little taper
    polyS(g, [[3, -2.5], [20, -0.8], [20, 5.6], [3, 7.5]], s); fillStroke(g, skin, '#1b1d1a', 0.6);
    polyS(g, [[15.5, -1.2], [20, -0.8], [20, 5.6], [15.5, 6.1]], s); g.fillStyle = '#d9b13c'; g.fill();
    // tip tank
    g.beginPath(); g.ellipse(s * 21, 2.4, 1.9, 6.4, 0, 0, TAU); fillStroke(g, '#d9b13c', '#1b1d1a', 0.5);
    // T-tail
    polyS(g, [[1.5, 16.5], [9.5, 18], [9.5, 21], [1.5, 21]], s); fillStroke(g, skin, '#1b1d1a', 0.5);
    polyS(g, [[7, 17.6], [9.5, 18], [9.5, 21], [7, 21]], s); g.fillStyle = '#d9b13c'; g.fill();
    RP_ROUNDEL(g, s * 11.5, 2.6, 2.2);
  });
  symPath(g, [[0, -23], [2.1, -19.5], [3.4, -12], [3.8, 0], [3.4, 12], [2.2, 20], [0, 22]]);
  fillStroke(g, linGrad(g, -4, 0, 4, 0, ['#6c6e5d', '#c4c2aa', '#6c6e5d']), '#1b1d1a', 0.7);
  g.fillStyle = '#d9b13c'; g.fillRect(-2.6, -19.6, 5.2, 2.2);
  g.fillStyle = '#1b1d1a'; g.fillRect(-0.6, 13, 1.2, 9);
  canopy(g, 0, -11.6, 2.1, 3.6, RP_GLASS);
  canopy(g, 0, -5.4, 2.1, 3.4, RP_GLASS);
  g.beginPath(); g.arc(0, 21.4, 1.5, 0, TAU); g.fillStyle = '#121310'; g.fill();
}

// The Gannet: the Republic's last generation of straight-winged fighter.
// A fat body round a nose intake, tip tanks, olive drab, four guns in the
// nose, and the squadron's colour round its waist and wingtips.
function drawGannetSpr(g, band, dark) {
  const metal = linGrad(g, -24, 0, 24, 0, ['#3d4329', '#6b7046', '#3d4329']);
  both(s => {
    polyS(g, [[4.5, -6], [23, -3], [23.5, 4.5], [4.5, 7]], s); fillStroke(g, metal, '#121310', 0.7);
    polyS(g, [[18.5, -3.7], [23, -3], [23.5, 4.5], [18.5, 5.2]], s); g.fillStyle = band; g.fill();
    g.beginPath(); g.ellipse(s * 24.4, 0.6, 2.3, 7, 0, 0, TAU); fillStroke(g, band, dark, 0.6);
    polyS(g, [[2.8, 17], [11.5, 18.8], [11.5, 22.6], [2.8, 22.6]], s); fillStroke(g, metal, '#121310', 0.6);
    RP_ROUNDEL(g, s * 13, 1.6, 2.6);
    // gun ports either side of the intake
    g.fillStyle = '#121310'; g.fillRect(s * 3.2 - 0.5, -21.5, 1, 2.6);
  });
  symPath(g, [[0, -25], [3.6, -23.4], [5.6, -16], [6.1, -4], [5.6, 10], [4, 20], [2.4, 24], [0, 24.6]]);
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#33382a', '#7a8053', '#33382a']), '#0e0f0d', 0.8);
  g.beginPath(); g.ellipse(0, -24, 2.7, 1.5, 0, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
  polyS(g, [[-5.8, 7], [5.8, 7], [5.4, 10.5], [-5.4, 10.5]]); g.fillStyle = band; g.fill();
  g.fillStyle = '#121310'; g.fillRect(-0.7, 15, 1.4, 9.5);
  canopy(g, 0, -11.5, 2.8, 5.2, RP_GLASS);
  g.beginPath(); g.arc(0, 24, 2, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
}

function buildRepublicSprites() {
  const P = (w, h, fn) => new PSprite(w, h, fn);
  SPR.wren = P(48, 50, drawWrenSpr);
  SPR.gannet = P(54, 56, g => drawGannetSpr(g, '#d3cbb4', '#5c5d55'));    // Petrel: white
  SPR.gannetJ = P(54, 56, g => drawGannetSpr(g, '#8fb8c9', '#2c444c'));   // Juno's blue
  SPR.gannetP = P(54, 56, g => drawGannetSpr(g, '#e3c24e', '#5c4330'));   // Pip's yellow
}

// ---- the flight ------------------------------------------------------------
const RP_LEN = { wren: 21, gannet: 24, gannetJ: 24, gannetP: 24 };   // centre to tailpipe

// o: spr, x, y, rot, v (speed), turn (rad/s), state ('course' | 'hold' | 'form' | 'steer' | 'leave'),
// wp (waypoints [[x, y], ...] for 'course'), tx/ty ('hold'), ox/oy ('form' slot), then (state once
// the course is flown; default: fly on and off the screen), gun ({ rate, dmg, lane }), low, sc, al,
// who (radio id), steer (fn(f, dt) for 'steer')
function flightJet(o) {
  const f = Object.assign({
    x: W / 2, y: H + 80, rot: 0, v: 200, turn: 2.4, state: 'course', wp: [], bank: 0, sc: 1, al: 1,
    vx: 0, vy: 0, dx: 0, dy: 0, muzzle: 0, t: 0, side: 1, smokeT: 0,
  }, o);
  if (f.gun) f.gun = Object.assign({ rate: 0.13, dmg: 1, lane: 18, cd: rand(0.1, 0.5) }, f.gun);
  Game.flights.push(f);
  return f;
}

// fly toward a point on a heading, turning no faster than f.turn
function flightFly(f, tx, ty, dt) {
  const want = headingOf(tx - f.x, ty - f.y), d = angleDiff(f.rot, want);
  f.rot = turnToward(f.rot, want, f.turn * dt);
  f.vx = Math.sin(f.rot) * f.v; f.vy = -Math.cos(f.rot) * f.v;
  f.x += f.vx * dt; f.y += f.vy * dt;
  f.bank = lerp(f.bank, clamp(d * 1.6, -1, 1), 1 - Math.exp(-6 * dt));
}
// ease toward a spot on the screen, nose up (a spring, like Three and Four)
function flightSpring(f, tx, ty, dt, k = 10, damp = 6) {
  const ox = f.x;
  f.vx += ((tx - f.x) * k - f.vx * damp) * dt;
  f.vy += ((ty - f.y) * k - f.vy * damp) * dt;
  f.x += f.vx * dt; f.y += f.vy * dt;
  f.rot = turnToward(f.rot, 0, 3 * dt);
  f.bank = lerp(f.bank, clamp((f.x - ox) / Math.max(dt, 1e-4) / 420, -1, 1), 1 - Math.exp(-10 * dt));
}
// a slot off the side of you Tinker isn't on (out past her if there's no room)
function flightSlot(f) {
  const p = Game.player, w = Game.wing;
  const s = -(w && w.state === 'form' ? w.side : -1);
  if (p.x + s * (f.ox + 34) < 26 || p.x + s * (f.ox + 34) > W - 26) return [p.x - s * (f.ox + 40), p.y + f.oy + 10];
  return [p.x + s * f.ox, p.y + f.oy];
}

function updateFlights(dt) {
  const G = Game, L = G.flights;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i];
    f.t += dt; f.muzzle -= dt;
    if (f.state === 'course') {
      // (a waypoint it can't turn tight enough to reach is given up after a few seconds)
      f.wpT = (f.wpT || 0) + dt;
      while (f.wp.length && (dist2(f.x, f.y, f.wp[0][0], f.wp[0][1]) < 26 * 26 || f.wpT > 5)) { f.wp.shift(); f.wpT = 0; }
      if (f.wp.length) flightFly(f, f.wp[0][0], f.wp[0][1], dt);
      else if (f.then) { f.state = f.then; f.then = null; }
      else flightFly(f, f.x + Math.sin(f.rot) * 100, f.y - Math.cos(f.rot) * 100, dt);
    } else if (f.state === 'hold') {
      flightSpring(f, f.tx, f.ty, dt, f.k || 6, f.damp || 5);
    } else if (f.state === 'form' || f.state === 'join') {
      const [sx, sy] = flightSlot(f);
      const tx = clamp(sx, 26, W - 26), ty = clamp(sy, 100, H - 30);
      if (f.state === 'join') {
        flightSpring(f, tx, ty, dt, 10, 6);
        if (dist2(f.x, f.y, tx, ty) < 30 * 30) f.state = 'form';
      } else {
        // sidestep rounds about to pass through (they never hit)
        let ax = 0, ay = 0;
        for (const b of G.eBullets) {
          if (b.missile || b.flak) continue;
          const dx = f.x - b.x, dy = f.y - b.y;
          if (dx * dx + dy * dy > 80 * 80 || b.vx * dx + b.vy * dy <= 0) continue;
          const sp = Math.hypot(b.vx, b.vy) || 1, px = -b.vy / sp, py = b.vx / sp, side = dx * px + dy * py >= 0 ? 1 : -1;
          ax += px * side * 26; ay += py * side * 26;
        }
        const k = 1 - Math.exp(-9 * dt);
        f.dx = lerp(f.dx, clamp(ax, -24, 24), k); f.dy = lerp(f.dy, clamp(ay, -24, 24), k);
        flightSpring(f, tx + f.dx, ty + f.dy, dt, 22, 9);
      }
    } else if (f.state === 'steer') {
      f.steer(f, dt);
    } else if (f.state === 'leave') {
      departJet(f, dt);
    }
    if (f.gun && !f.low && G.state === 'play') flightGuns(f, dt);
    if (f.smoke && (f.smokeT -= dt) <= 0) {
      f.smokeT = 0.07;
      smokePuff(f.x - Math.sin(f.rot) * 14, f.y + Math.cos(f.rot) * 14, rand(3, 6) * f.sc, { layer: f.low ? 'low' : 'high', vy: 20, alpha: f.low ? 0.3 : 0.5 });
    }
    const m = 140;
    if (f.state !== 'hold' && f.state !== 'form' && f.state !== 'join' && f.t > 0.5 && (f.y < -m || f.y > H + m || f.x < -m || f.x > W + m)) L.splice(i, 1);
  }
  updateRockets(dt);
  updateWrenFlares(dt);
}

// guns: fire up the lane ahead at anything in it (no pay for what they kill)
function flightGuns(f, dt) {
  const G = Game, g = f.gun;
  g.cd -= dt;
  if (g.cd > 0 || Math.abs(f.rot) > 0.35) return;
  let ok = false;
  for (const e of G.air) if (!e.dead && !wingHold(e) && e.y > f.y - 320 && e.y < f.y - 40 && Math.abs(e.x - f.x) < airSpan(e.def) + 10) { ok = true; break; }
  if (!ok) for (const o of G.ground) if (o.active && !o.dead && o.sinking === undefined && !wingHold(o) && o.sy > f.y - 320 && o.sy < f.y - 60 && Math.abs(o.sx - f.x) < g.lane) { ok = true; break; }
  if (!ok) return;
  g.cd = g.rate;
  g.alt = !g.alt;
  const ox = g.pair ? (g.alt ? g.pair : -g.pair) : 0, l = RP_LEN[f.spr] || 22;
  G.pBullets.push({ x: f.x + ox, y: f.y - l, vx: Math.sin(f.rot) * 980, vy: -Math.cos(f.rot) * 980, rot: f.rot, dmg: g.dmg, spr: SPR.tracer, wing: true, ally: true });
  f.muzzle = 0.04;
}

// ---- rockets -----------------------------------------------------------------
// r: x, y, tx, ty, v, onHit, low. They fly straight to the point and call onHit there.
function flightRockets(f, tx, ty, n, onHit, gap = 0.07) {
  const G = Game;
  for (let i = 0; i < n; i++) {
    G.later(i * gap, () => {
      if (!G.flights.includes(f)) return;
      const s = i % 2 ? 1 : -1, l = RP_LEN[f.spr] || 22;
      const x = f.x + s * 10 * f.sc, y = f.y - 4 * f.sc;
      G.rpRockets.push({ x, y, x0: x, y0: y, tx: tx + rand(-8, 8) * f.sc, ty: ty + rand(-8, 8) * f.sc, v: 560, onHit: i === n - 1 ? onHit : null, low: f.low, sc: f.sc, al: f.al, t: 0, trailT: 0 });
      Sfx.missile && Sfx.missile();
    });
  }
}
function updateRockets(dt) {
  const L = Game.rpRockets;
  for (let i = L.length - 1; i >= 0; i--) {
    const r = L[i];
    r.t += dt;
    const dx = r.tx - r.x, dy = r.ty - r.y, d = Math.hypot(dx, dy), step = r.v * dt;
    if ((r.trailT -= dt) <= 0) { r.trailT = 0.03; FX.add({ kind: 'smoke', x: r.x, y: r.y, vx: rand(-6, 6), vy: rand(-6, 6), size: 2.2 * r.sc, grow: 6 * r.sc, life: 0.5, alpha: r.low ? 0.25 : 0.45, layer: r.low ? 'low' : 'high' }); }
    if (d <= step) {
      L.splice(i, 1);
      explosion(r.tx, r.ty, 10 * r.sc, { layer: r.low ? 'low' : 'high' });
      if (r.onHit) r.onHit(r);
      continue;
    }
    r.x += dx / d * step; r.y += dy / d * step; r.rot = headingOf(dx, dy);
  }
}

// ---- the Wrens' parachute flares (Undertow) ----------------------------------
// They hang over the ground and drift, lighting it up for you (not for their
// guns: these are ours).
function dropWrenFlare(x, y) {
  Game.rpFlares.push({ x, d: Game.rcam + (H - y), vx: rand(-10, 10), life: 0, max: rand(17, 20), r: rand(140, 165) });
}
function updateWrenFlares(dt) {
  const G = Game, L = G.rpFlares;
  if (!L.length && !G.rpLit) return;
  if (G.lights) for (let i = G.lights.length - 1; i >= 0; i--) if (G.lights[i].wren) G.lights.splice(i, 1);
  G.rpLit = false;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i];
    f.life += dt; f.x += f.vx * dt; f.vx *= 1 - 0.3 * dt;
    if (f.life > f.max || groundY(f.d) > H + 160) { L.splice(i, 1); continue; }
    const a = clamp(f.life / 0.6, 0, 1) * clamp((f.max - f.life) / 2, 0, 1) * rand(0.88, 1);
    G.lights.push({ x: f.x, d: f.d - 20, r: f.r, a: 0.9 * a, wren: true });
    G.rpLit = true;
  }
}

// ---- drawing -----------------------------------------------------------------
// low: the jets under a cloud deck (drawn on the ground layer); else the rest
function drawFlights(ctx, low) {
  const G = Game;
  if (!low) {
    // the flares hang in the air: over the ground, under the aircraft
    for (const f of G.rpFlares) {
      const y = groundY(f.d), a = clamp(f.life / 0.6, 0, 1) * clamp((f.max - f.life) / 2, 0, 1), fl = rand(0.85, 1.15);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a;
      ctx.drawImage(SPR.glowY.img, f.x - 20 * fl, y + 2 - 20 * fl, 40 * fl, 40 * fl);
      ctx.drawImage(SPR.glowW.img, f.x - 7, y - 5, 14, 14);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      drawSpr(ctx, SPR.flareChute, f.x, y - 4, Math.sin(G.t * 2 + f.x) * 0.15, 1, a);
    }
  }
  for (const r of G.rpRockets) {
    if (!!r.low !== low) continue;
    ctx.globalAlpha = Math.min(1, r.al + 0.2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowO.img, r.x - 7 * r.sc, r.y - 7 * r.sc, 14 * r.sc, 14 * r.sc);
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#ebe2c8'; ctx.lineWidth = 2.4 * r.sc;
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - Math.sin(r.rot || 0) * 9 * r.sc, r.y + Math.cos(r.rot || 0) * 9 * r.sc); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const f of G.flights) {
    if (!!f.low !== low || f.y > H + 90 || f.y < -90) continue;
    const sx = 1 - Math.abs(f.bank) * 0.3, l = (RP_LEN[f.spr] || 22) * f.sc;
    const tx = f.x - Math.sin(f.rot) * l, ty = f.y + Math.cos(f.rot) * l;
    ctx.globalAlpha = f.al;
    ctx.globalCompositeOperation = 'lighter';
    const fl = rand(0.8, 1.2) * f.sc;
    ctx.drawImage(SPR.glowO.img, tx - 6 * fl, ty - 6 * fl, 12 * fl, 12 * fl);
    if (f.muzzle > 0) ctx.drawImage(SPR.glowY.img, f.x + Math.sin(f.rot) * l - 6, f.y - Math.cos(f.rot) * l - 6, 12, 12);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    drawSpr(ctx, SPR[f.spr], f.x, f.y, f.rot, f.sc, f.al, sx);
    if (f.haze) drawSpr(ctx, SPR[f.spr], f.x, f.y, f.rot, f.sc, f.haze, sx, 'white');   // (seen through cloud)
  }
}
function drawFlightShadows(ctx) {
  for (const f of Game.flights) {
    if (f.low || f.y > H + 90 || f.y < -90) continue;
    drawSpr(ctx, SPR[f.spr], f.x + 22, f.y + 36, f.rot, 0.82 * f.sc, 0.3, 1 - Math.abs(f.bank) * 0.3, 'shadow');
  }
}

// Lines said one after another, each once the radio is free and the last has
// finished, then `then`. Each entry: [who, text, kind = 'brief'], or a
// function to run at that point.
function radioCue(G, lines, then, live = () => G.state === 'play') {
  let i = 0, cur = null;
  const step = () => {
    if (!live()) return;
    const R = G.radio;
    if ((cur && (R.cur === cur || R.queue.includes(cur))) || (R.cur && R.cur.kind === 'brief') || R.queue.some(m => m.kind === 'brief')) { G.later(0.15, step); return; }
    if (i >= lines.length) { if (then) then(); return; }
    const l = lines[i++];
    if (typeof l === 'function') { cur = null; l(); G.later(0.05, step); return; }
    // (an entry of several lines queues them together, so nothing scripted cuts in between)
    if (Array.isArray(l[0])) { for (const m of l) cur = G.say(m[0], m[1], m[2] || 'brief') || cur; }
    else cur = G.say(l[0], l[1], l[2] || 'brief') || null;
    G.later(0.15, step);
  };
  step();
}
