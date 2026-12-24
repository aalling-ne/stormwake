'use strict';
// ---------------------------------------------------------------------------
// Sprites: every piece of art is drawn with canvas paths at start-up, then
// rendered at game resolution, snapped to the palette and outlined (PSprite,
// see pixel.js). Air sprites are drawn nose-up. Glows and smoke stay soft and
// get posterised by the per-frame palette pass instead.
// ---------------------------------------------------------------------------

const SPR = {};

// Soft (non-pixel) sprite: glows, smoke, and big hub art.
function makeSprite(w, h, draw, scale = 1) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * scale)); c.height = Math.max(1, Math.ceil(h * scale));
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(scale, 0, 0, scale, (w * scale) / 2, (h * scale) / 2);
  g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g, w, h);
  return { img: c, w, h };
}

// ---- path helpers ----
function polyS(g, pts, s = 1) {
  g.beginPath();
  g.moveTo(pts[0][0] * s, pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * s, pts[i][1]);
  g.closePath();
}
function both(fn) { fn(1); fn(-1); }
function fillStroke(g, fill, stroke, lw = 0.8) {
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
}
function linGrad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
}
function canopy(g, x, y, rx, ry, tint) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU);
  const cg = g.createRadialGradient(x - rx * 0.3, y - ry * 0.45, 0.3, x, y, ry);
  cg.addColorStop(0, '#ebe2c8');
  cg.addColorStop(0.3, tint[0]);
  cg.addColorStop(1, tint[1]);
  g.fillStyle = cg; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 0.6; g.stroke();
}

// ---- enemy livery: Directorate charcoal with oxblood ----
const EN_RED = '#8e2b26';

// ---- effects sprites (soft, posterised later) ----
function glowSprite(rgbStr, size = 64, core = 0.15) {
  return makeSprite(size, size, g => {
    const r = size / 2;
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${rgbStr},1)`);
    gr.addColorStop(core, `rgba(${rgbStr},0.85)`);
    gr.addColorStop(0.45, `rgba(${rgbStr},0.28)`);
    gr.addColorStop(1, `rgba(${rgbStr},0)`);
    g.fillStyle = gr; g.fillRect(-r, -r, size, size);
  });
}
// enemy bullet: coloured ball with a hot core and a dark outline
function ballSprite(rim, core, r) {
  return new PSprite(r * 2 + 2, r * 2 + 2, g => {
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = rim; g.fill();
    g.beginPath(); g.arc(-r * 0.2, -r * 0.2, r * 0.5, 0, TAU); g.fillStyle = core; g.fill();
  }, { dither: 0 });
}

// Draw a knocked-out boss part in place of its sprite: the wreck, sized to
// the part (r is its radius in world units), turned with the hull, with an
// ember that glows and fades and now and then a spark off the torn metal.
// seed varies the shape and the timing between parts.
function drawPartWreck(ctx, x, y, r, rot = 0, seed = 0) {
  const t = Game.t || 0, k = ((seed | 0) % 3 + 3) % 3;
  drawSpr(ctx, SPR.partWreck[k], x, y, rot + seed * 0.7, Math.max(0.45, r / 12));
  ctx.globalCompositeOperation = 'lighter';
  const f = 0.45 + 0.3 * Math.sin(t * 5.3 + seed * 2.1) + 0.15 * Math.sin(t * 13.7 + seed);
  ctx.globalAlpha = clamp(f, 0.1, 1);
  const gs = r * 1.1;
  ctx.drawImage(SPR.glowO.img, x - gs / 2, y - gs / 2, gs, gs);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = f > 0.6 ? '#efb055' : '#a3421f'; ctx.fillRect(x - 1, y - 1, 2, 2);
  // sparks: short-lived flecks flying off the edge
  for (let j = 0; j < 2; j++) {
    const ph = (t * (1.9 + j * 0.7) + seed * 0.37 + j * 0.5) % 1;
    if (ph > 0.16) continue;
    const a = Math.floor(t * (1.9 + j * 0.7) + seed + j * 3) * 2.399, d = r * (0.6 + ph * 4);
    ctx.fillStyle = ph < 0.06 ? '#fff6d6' : '#efb055';
    ctx.fillRect(x + Math.cos(a) * d - 0.75, y + Math.sin(a) * d - 0.75, 1.5, 1.5);
  }
}

function buildSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);

  const olive = ['#4c5433', '#76804c'];

  // Kessel units (Operation Anvil)
  // Operation Crucible

  // a boss part knocked out (see drawPartWreck), three ways round

  SPR.glowW = glowSprite('255,246,214');
  SPR.glowY = glowSprite('247,216,138');
  SPR.glowO = glowSprite('224,130,54');
  SPR.glowR = glowSprite('163,66,31');
  SPR.glowB = glowSprite('143,191,92');
  SPR.smoke = makeSprite(64, 64, g => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    gr.addColorStop(0, 'rgba(56,58,53,0.9)');
    gr.addColorStop(0.6, 'rgba(56,58,53,0.4)');
    gr.addColorStop(1, 'rgba(56,58,53,0)');
    g.fillStyle = gr; g.fillRect(-32, -32, 64, 64);
  });
  // a damaged jet's smoke: mid grey, so it reads over dark ground and pale runway alike
  SPR.dmgSmoke = makeSprite(64, 64, g => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    gr.addColorStop(0, 'rgba(132,132,122,0.95)');
    gr.addColorStop(0.55, 'rgba(112,112,104,0.55)');
    gr.addColorStop(1, 'rgba(112,112,104,0)');
    g.fillStyle = gr; g.fillRect(-32, -32, 64, 64);
  });
  SPR.steam = makeSprite(64, 64, g => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 32);
    gr.addColorStop(0, 'rgba(211,203,180,0.75)');
    gr.addColorStop(1, 'rgba(211,203,180,0)');
    g.fillStyle = gr; g.fillRect(-32, -32, 64, 64);
  });

  SPR.bOrange = ballSprite('#e08236', '#fff6d6', 5);
  SPR.bPink = ballSprite('#c2577a', '#ebe2c8', 4.6);
  SPR.bRed = ballSprite('#b8483a', '#efb055', 6.5);
  SPR.bViolet = ballSprite('#9a7aa6', '#ebe2c8', 5.5);
  SPR.flakShell = ballSprite('#c79a2e', '#fff6d6', 6.5);
  SPR.tracer = P(6, 24, g => {
    g.fillStyle = '#c75b26'; g.fillRect(-2, -12, 4, 24);
    g.fillStyle = '#efb055'; g.fillRect(-2, -12, 4, 16);
    g.fillStyle = '#fff6d6'; g.fillRect(-2, -12, 4, 8);
  }, { outline: null, dither: 0 });
  // the smart gun's guided round: a shorter, green-tinged tracer
  SPR.smartRound = P(6, 18, g => {
    g.fillStyle = '#5f8f4a'; g.fillRect(-2, -9, 4, 18);
    g.fillStyle = '#8fbf5c'; g.fillRect(-2, -9, 4, 11);
    g.fillStyle = '#fff6d6'; g.fillRect(-2, -9, 4, 5);
  }, { outline: null, dither: 0 });
}
