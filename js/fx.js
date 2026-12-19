'use strict';
// ---------------------------------------------------------------------------
// FX: particle effects. Ground-attached particles (`ground: true`) drift down
// with the scrolling terrain; air particles stay in screen space.
// Layers: 'ground' (under ground units), 'low' (over ground units, under
// aircraft) and 'high' (over everything but the HUD).
// ---------------------------------------------------------------------------

const FX = {
  list: [],
  MAX: 1800,

  clear() { this.list.length = 0; },

  // Ground-layer dressing (wakes, dust, steam) may only fill part of the
  // list, so there's always room left for explosions and hits.
  GROUND_SHARE: 0.65,

  add(p) {
    if (this.list.length >= this.MAX) return null;
    if (p.layer === 'ground' && this.list.length >= this.MAX * this.GROUND_SHARE) return null;
    p.max = p.life;
    p.vx = p.vx || 0; p.vy = p.vy || 0;
    p.grow = p.grow || 0; p.drag = p.drag || 0;
    p.alpha = p.alpha === undefined ? 1 : p.alpha;
    p.layer = p.layer || 'high';
    p.delay = p.delay || 0;
    this.list.push(p);
    return p;
  },

  // camStep: how far the (pixel-snapped) ground moved this frame
  update(dt, camStep) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      if (p.ground) p.y += camStep;
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.life -= dt;
      if (p.life <= 0) { L[i] = L[L.length - 1]; L.pop(); continue; }
      if (p.drag) { const f = Math.max(0, 1 - p.drag * dt); p.vx *= f; p.vy *= f; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.size += p.grow * dt;
      if (p.vr) p.rot += p.vr * dt;
    }
  },

  draw(ctx, layer) {
    const L = this.list;
    // pass 1: normal blend (smoke, debris, rings, wake)
    for (const p of L) {
      if (p.layer !== layer || p.delay > 0) continue;
      const t = p.life / p.max;
      switch (p.kind) {
        case 'smoke': {
          ctx.globalAlpha = p.alpha * Math.min(1, t * 1.6) * Math.min(1, (1 - t) * 6 + 0.2);
          const spr = p.spr || SPR.smoke;
          ctx.drawImage(spr.img, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
          break;
        }
        case 'debris': {
          ctx.globalAlpha = Math.min(1, t * 3);
          ctx.fillStyle = p.color || '#2a2018';
          const s = Math.max(2, Math.round(p.size * (0.5 + 0.5 * t)));
          ctx.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, s + 2, s);
          break;
        }
        case 'ring': {
          ctx.globalAlpha = p.alpha * t;
          ctx.strokeStyle = p.color || '#f7d88a';
          ctx.lineWidth = 2 + 5 * t;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.stroke();
          break;
        }
      }
    }
    // pass 2: additive glows and sparks
    ctx.globalCompositeOperation = 'lighter';
    for (const p of L) {
      if (p.layer !== layer || p.delay > 0) continue;
      const t = p.life / p.max;
      if (p.kind === 'glow') {
        ctx.globalAlpha = p.alpha * (p.fadeIn ? Math.min(1, (1 - t) * 8) : 1) * Math.pow(t, p.fade || 1);
        ctx.drawImage(p.spr.img, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
      } else if (p.kind === 'spark') {
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.strokeStyle = p.color || '#f7d88a';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    // pass 3: floating text, in the bitmap font at pixel coordinates
    let pixelMode = false;
    for (const p of L) {
      if (p.layer !== layer || p.kind !== 'text' || p.delay > 0) continue;
      if (!pixelMode) { ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy); pixelMode = true; }
      const t = p.life / p.max;
      ctx.globalAlpha = Math.min(1, t * 2.5);
      Font.draw(ctx, p.text, p.x * PX, p.y * PX - 4, p.color || '#f7d88a', { align: 'center' });
    }
    if (pixelMode) ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
    ctx.globalAlpha = 1;
  },
};

// ---- presets ---------------------------------------------------------------

function explosion(x, y, size, opts = {}) {
  const ground = !!opts.ground;
  const layer = opts.layer || (ground ? 'low' : 'high');
  const k = size / 20;
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: size * 1.7, grow: size * 3, life: 0.13, alpha: 0.95, ground, layer });
  const n = Math.round(5 + size * 0.45);
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(10, 80) * k;
    FX.add({
      kind: 'glow', spr: pick([SPR.glowY, SPR.glowO, SPR.glowO, SPR.glowR]),
      x: x + rand(-0.3, 0.3) * size, y: y + rand(-0.3, 0.3) * size,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.5,
      size: rand(0.35, 0.75) * size, grow: rand(0.2, 0.7) * size,
      life: rand(0.35, 0.8), fade: 1.3, delay: rand(0, 0.12) * k, ground, layer,
    });
  }
  for (let i = 0; i < n * 0.7; i++) {
    const a = rand(0, TAU), sp = rand(8, 40) * k;
    FX.add({
      kind: 'smoke', x: x + rand(-0.4, 0.4) * size, y: y + rand(-0.4, 0.4) * size,
      vx: Math.cos(a) * sp + 8, vy: Math.sin(a) * sp - 6, drag: 1.2,
      size: rand(0.4, 0.7) * size, grow: rand(0.4, 0.9) * size,
      life: rand(1.0, 2.2), alpha: 0.75, delay: rand(0.1, 0.3), ground, layer,
    });
  }
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(120, 380) * Math.sqrt(k);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3.5, life: rand(0.25, 0.6), size: rand(1, 2), ground, layer });
  }
  if (size >= 18) {
    for (let i = 0; i < n * 0.6; i++) {
      const a = rand(0, TAU), sp = rand(60, 220) * Math.sqrt(k);
      FX.add({ kind: 'debris', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, life: rand(0.5, 1.1), size: rand(2, 4), color: pick(['#1b1d1a', '#383a35', '#4f3b2a', '#5a2116']), ground, layer });
    }
  }
  if (size >= 24) FX.add({ kind: 'ring', x, y, size: size * 0.4, grow: size * 6, life: 0.32, alpha: 0.55, ground, layer });
  if (opts.quiet) return;   // (a secondary blast: no boom of its own, no shake)
  Game.shake(Math.min(14, size * 0.16));
  Sfx.explode(size);
}

function hitSpark(x, y, color) {
  FX.add({ kind: 'glow', spr: SPR.glowY, x, y, size: 7, life: 0.07, alpha: 0.9, layer: 'high' });
  for (let i = 0; i < 2; i++) {
    const a = rand(-Math.PI * 0.9, -Math.PI * 0.1), sp = rand(120, 260);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.12, 0.25), size: 1.2, color, layer: 'high' });
  }
}

function smokePuff(x, y, size, opts = {}) {
  FX.add({
    kind: 'smoke', x: x + rand(-3, 3), y: y + rand(-3, 3),
    vx: rand(4, 16) + (opts.vx || 0), vy: rand(-18, -6) + (opts.vy || 0), drag: 0.5,
    size, grow: size * rand(0.8, 1.6), life: opts.life || rand(1.2, 2.2),
    alpha: opts.alpha || 0.55, ground: opts.ground !== false, layer: opts.layer || 'low', spr: opts.spr,
  });
}

function scorePop(x, y, text, color = '#f7d88a') {
  FX.add({ kind: 'text', x, y, vy: -38, drag: 1.5, text, size: 15, life: 0.9, color, layer: 'high' });
}
