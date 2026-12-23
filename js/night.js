'use strict';
// ---------------------------------------------------------------------------
// Night: a dark mask over the ground layer, with holes cut wherever
// something gives off light (fires, explosions, muzzle flashes, burning
// wrecks, searchlight beams, your own landing light). Aircraft, rounds and the
// HUD are drawn after the mask, so they always read clearly.
//
// Searchlights (`slight`) sweep a cone. Fly into one and it locks on and
// follows you; while you're lit every gun on the ground fires faster
// (Game.lit, see LIT_FIRE). Shoot the lamp out, or break out of the beam.
// ---------------------------------------------------------------------------

const NIGHT = { mask: null, g: null, alpha: 0.62, tint: '9,13,22' };
const SLIGHT_LEN = 330, SLIGHT_HALF = 0.16;

function nightMask() {
  if (!NIGHT.mask) {
    NIGHT.mask = document.createElement('canvas');
    NIGHT.mask.width = LW; NIGHT.mask.height = LH;
    NIGHT.g = NIGHT.mask.getContext('2d');
  }
  return NIGHT.g;
}

function drawNight(ctx, G) {
  const g = nightMask(), k = PX;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.clearRect(0, 0, LW, LH);
  g.fillStyle = `rgba(${NIGHT.tint},${G.mission.nightAlpha || NIGHT.alpha})`;
  g.fillRect(0, 0, LW, LH);
  g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a = 1) => {
    if (y < -r || y > H + r || r <= 0) return;
    g.globalAlpha = clamp(a, 0, 1);
    g.drawImage(SPR.glowW.img, (x - r) * k, (y - r) * k, r * 2 * k, r * 2 * k);
  };
  // fire and flashes
  for (const p of FX.list) {
    if (p.kind !== 'glow' || p.delay > 0) continue;
    const t = p.life / p.max;
    hole(p.x, p.y, p.size * 2.4 + 10, p.alpha * Math.min(1, t * 2.5));
  }
  for (const s of G.smokers) hole(s.x, groundY(s.d), 26 + s.size * 2, 0.55 * clamp(s.t / 3, 0.25, 1));
  // the map's own lamps (harbour lights, a depot's yard lights); some flash
  for (const l of G.map.lamps || []) if (l.blink === undefined || (G.t + l.blink) % 2.6 < 0.7) hole(l.x, groundY(l.d), l.r, l.a);
  for (const l of G.lights || []) hole(l.x, l.d !== undefined ? groundY(l.d) : l.y, l.r, l.a);
  // gun flashes on the ground light their crews up
  for (const o of G.ground) if (o.muzzle > 0 && o.active) hole(o.tx || o.sx, o.ty || o.sy, 40, 0.9);
  for (const f of G.friends) if (f.muzzle > 0 && f.active) hole(f.sx, f.sy, 30, 0.7);
  // your landing light and exhaust
  const p = G.player;
  if (p.alive) { hole(p.x, p.y - 70, 84, 0.42); hole(p.x, p.y + 24, 40, 0.5); }
  const w = G.wing;
  if (w && w.state === 'form') hole(w.x, w.y - 60, 60, 0.3);
  // searchlight cones
  const lamps = nightLamps(G);
  for (const o of lamps) {
    nightCone(g, o, 'cut');
    hole(o.sx, o.sy, o.glare || 22, 1);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  ctx.drawImage(NIGHT.mask, 0, 0);
  // the beams themselves, a faint wash of light through the haze
  ctx.globalCompositeOperation = 'lighter';
  for (const o of lamps) nightCone(ctx, o, 'beam');
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
}

// everything throwing a beam: searchlights on the ground (any kind marked
// lamp), and a mission's own (G.nightLamps: a boss's lamps, say)
function nightLamps(G) {
  const L = [];
  for (const o of G.ground) if ((o.kind === 'slight' || o.def.lamp) && o.active && !o.dead && !o.dark && o.sinking === undefined && o.beam !== undefined) L.push(o);
  if (G.nightLamps) for (const q of G.nightLamps) if (q.alive !== false && q.beam !== undefined) L.push(q);
  return L;
}

// a searchlight cone at pixel scale: cut into the mask, or the visible beam
// (a lamp may carry its own len, half and colours)
function nightCone(g, o, mode) {
  const k = PX, x = o.sx * k, y = o.sy * k, len = (o.len || SLIGHT_LEN) * k, a = o.beam, h0 = o.half || SLIGHT_HALF, half = o.lock ? h0 * 0.8 : h0;
  const gr = g.createRadialGradient(x, y, 2, x, y, len);
  if (mode === 'cut') {
    gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  } else {
    const c = o.lock ? (o.colLock || '255,236,180') : (o.col || '211,203,180');
    gr.addColorStop(0, `rgba(${c},0.32)`); gr.addColorStop(0.6, `rgba(${c},0.12)`); gr.addColorStop(1, `rgba(${c},0)`);
  }
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + Math.sin(a - half) * len, y - Math.cos(a - half) * len);
  g.lineTo(x + Math.sin(a + half) * len, y - Math.cos(a + half) * len);
  g.closePath();
  g.fill();
}

// ---- searchlights ---------------------------------------------------------
Object.assign(GROUND_TYPES, {
  slight: { spr: 'searchlight', hp: 7, r: 10, score: 300, credits: 40, size: 16, sh: 2, water: true, update: updateSearchlight },
});

function updateSearchlight(o, dt) {
  const G = Game, p = G.player;
  if (o.beam === undefined) { o.beam = Math.PI + rand(-0.8, 0.8); o.sweep = chance(0.5) ? 1 : -1; o.lock = false; o.lockT = 0; }
  const on = o.sy > -40 && o.sy < H - 60;
  const toP = headingOf(p.x - o.sx, p.y - o.sy), dd = Math.hypot(p.x - o.sx, p.y - o.sy);
  const inCone = p.alive && on && dd < SLIGHT_LEN * 0.95 && Math.abs(angleDiff(o.beam, toP)) < SLIGHT_HALF;
  if (o.lock) {
    // a lock follows you at a lamp crew's pace; outrun it sideways
    o.beam = turnToward(o.beam, toP, 0.9 * dt);
    if (!inCone) { o.lockT -= dt; if (o.lockT <= 0) o.lock = false; } else o.lockT = 0.5;
  } else {
    o.beam += o.sweep * 0.55 * dt;
    // sweep the arc facing the player's half of the screen
    const off = angleDiff(Math.PI, o.beam);
    if (Math.abs(off) > 1.15) { o.sweep = off > 0 ? 1 : -1; o.beam = Math.PI - Math.sign(off) * 1.15; }
    if (inCone) {
      o.lock = true; o.lockT = 0.5;
      if (!G.flags.spotTip && G.state === 'play') {
        G.flags.spotTip = true;
        G.showNotice('SPOTTED', 'Break out of the beam or shoot out the light', PC.amber);
        Sfx.warn();
      }
    }
  }
  if (o.lock && on) G.lit = Math.max(G.lit, 0.2);
  o.rot = o.beam;
  return false;
}
