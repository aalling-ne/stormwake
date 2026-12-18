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
// right-hand outline (x >= 0) from nose to tail, mirrored into a closed shape
function symPath(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  for (let i = pts.length - 1; i >= 0; i--) g.lineTo(-pts[i][0], pts[i][1]);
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

// ---------------------------------------------------------------------------
// The player's VK-3 Shrike: weathered grey with squadron yellow.
// ---------------------------------------------------------------------------
function drawShrike(g) {
  const metal = linGrad(g, 0, -6, 0, 20, ['#a8aa9c', '#6e7166']);
  both(s => {
    polyS(g, [[4, -4], [27, 11], [28, 18], [22, 19], [5, 15]], s); fillStroke(g, metal, '#2c2e29');
    polyS(g, [[4, 16], [14, 24], [14.5, 29], [3, 28]], s); fillStroke(g, metal, '#2c2e29');
    g.beginPath(); g.moveTo(8 * s, 13.5); g.lineTo(24 * s, 16.5);
    g.strokeStyle = 'rgba(30,30,25,0.5)'; g.lineWidth = 1; g.stroke();
    // squadron yellow wingtips
    polyS(g, [[21.5, 7.6], [27, 11], [28, 18], [24.5, 18.4]], s); fillStroke(g, '#d9b13c', '#5e4a12', 0.5);
    // roundel
    g.beginPath(); g.arc(15 * s, 11.5, 3, 0, TAU); fillStroke(g, '#2c3f4a', '#111', 0.4);
    g.beginPath(); g.arc(15 * s, 11.5, 1.4, 0, TAU); g.fillStyle = '#d9b13c'; g.fill();
  });
  // fuselage
  symPath(g, [[0, -33], [2.4, -28], [4.5, -19], [5.6, -7], [6.6, 5], [6.6, 20], [5.2, 28.5], [0, 29.5]]);
  fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#55574f', '#8e9085', '#c3c0b0', '#7f8176', '#4e5048']), '#25271f', 0.9);
  // intakes
  both(s => { polyS(g, [[5.3, -7], [8.2, -4.5], [8.2, 6], [6.6, 6]], s); fillStroke(g, '#24251f', '#111', 0.4); });
  // twin tails
  both(s => {
    g.beginPath(); g.moveTo(3.5 * s, 13); g.lineTo(8 * s, 27);
    g.strokeStyle = '#3a3c35'; g.lineWidth = 2.6; g.stroke();
  });
  symPath(g, [[0, -33], [1.7, -29.5], [2.6, -27]]); g.fillStyle = '#33352f'; g.fill();
  canopy(g, 0, -16, 3.1, 7.4, ['#8fb8c9', '#22353e']);
  both(s => { g.beginPath(); g.arc(2.7 * s, 28.3, 2.2, 0, TAU); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.5); });
  polyS(g, [[-3.2, 21], [3.2, 21], [3.6, 23.6], [-3.6, 23.6]]); g.fillStyle = '#d9b13c'; g.fill();
}

// ---- enemy livery: Directorate charcoal with oxblood ----
const EN_RED = '#8e2b26';

function drawDart(g) {
  const metal = linGrad(g, 0, -4, 0, 18, ['#5c5d55', '#2c2e29']);
  both(s => {
    polyS(g, [[3, -3], [19, 12], [19.5, 17], [4, 13]], s); fillStroke(g, metal, '#121310');
    polyS(g, [[3, -13], [8, -8.5], [8, -6.5], [3, -7.5]], s); fillStroke(g, metal, '#121310', 0.6);
    polyS(g, [[14.5, 8], [19, 12], [19.5, 17], [15.5, 16.2]], s); g.fillStyle = EN_RED; g.fill();
    g.beginPath(); g.moveTo(2.5 * s, 12); g.lineTo(6 * s, 21);
    g.strokeStyle = '#1e201c'; g.lineWidth = 2.2; g.stroke();
  });
  symPath(g, [[0, -23], [2.2, -17], [3.8, -6], [4.2, 8], [3.6, 19], [0, 21]]);
  fillStroke(g, linGrad(g, -4, 0, 4, 0, ['#292b27', '#6a6b62', '#2e302b']), '#0e0f0d');
  canopy(g, 0, -10, 2.3, 5, ['#e08236', '#5a2116']);
  g.beginPath(); g.arc(0, 20, 2.2, 0, TAU); g.fillStyle = '#121310'; g.fill();
}

function drawHornet(g) {
  const metal = linGrad(g, 0, -8, 0, 10, ['#5e6450', '#33372c']);
  symPath(g, [[0, -7], [29, -3], [30, 2], [29, 6], [0, 8]]); fillStroke(g, metal, '#121310');
  both(s => {
    polyS(g, [[24, -3.6], [29, -3], [30, 2], [29, 6], [24, 6.4]], s); g.fillStyle = EN_RED; g.fill();
    polyS(g, [[10.5, -15], [13.5, -15], [14, 21], [10, 21]], s); fillStroke(g, '#3a3e33', '#121310', 0.6);
    g.beginPath(); g.arc(12 * s, -14, 2.8, 0, TAU); fillStroke(g, '#262922', '#121310', 0.5);
  });
  polyS(g, [[-15, 18], [15, 18], [15, 22.5], [-15, 22.5]]); fillStroke(g, metal, '#121310');
  symPath(g, [[0, -25], [3.5, -20], [6, -8], [5.5, 8], [3, 13], [0, 13.5]]);
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#2e3229', '#737a64', '#33372c']), '#0e0f0d');
  canopy(g, 0, -13, 2.8, 5.6, ['#e08236', '#5a2116']);
}

function drawRaven(g) {
  // flying-wing bomber
  symPath(g, [[0, -42], [12, -37], [60, 4], [60, 11], [47, 15], [38, 9], [27, 17], [14, 11], [0, 19]]);
  fillStroke(g, linGrad(g, 0, -42, 0, 19, ['#575850', '#292b27']), '#0e0f0d', 1);
  both(s => {
    polyS(g, [[12, -37], [60, 4], [60, 7], [11, -33]], s); g.fillStyle = EN_RED; g.fill();
    for (const [x, y] of [[13, -10], [26, -1]]) {
      g.beginPath(); g.ellipse(x * s, y, 4.5, 9, 0, 0, TAU);
      fillStroke(g, '#22231f', '#0b0c0a', 0.7);
      g.beginPath(); g.arc(x * s, y + 8, 2.6, 0, TAU); g.fillStyle = '#121310'; g.fill();
    }
    g.beginPath(); g.moveTo(20 * s, -21); g.lineTo(50 * s, 7);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
  });
  symPath(g, [[0, -42], [8, -34], [10, 0], [6, 16], [0, 19]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#2c2e29', '#6e6f66', '#31332e']), '#0e0f0d', 0.8);
  for (let i = -1; i <= 1; i++) {
    g.beginPath(); g.ellipse(i * 2.8, -33, 1.3, 2.2, 0, 0, TAU); g.fillStyle = '#e08236'; g.fill();
  }
}

// Boss: Leviathan heavy gunship. Drawn facing DOWN (toward the player).
function drawLeviathan(g) {
  const plate = linGrad(g, 0, -50, 0, 50, ['#55564e', '#2a2c27']);
  both(s => {
    polyS(g, [[30, -42], [150, 6], [150, 28], [122, 36], [32, 32]], s); fillStroke(g, plate, '#0b0c0a', 1.2);
    polyS(g, [[30, -42], [150, 6], [150, 13], [31, -33]], s); g.fillStyle = EN_RED; g.fill();
    for (let x = 50; x < 145; x += 18) {
      g.beginPath(); g.moveTo(x * s, -32 + (x - 30) * 0.38); g.lineTo(x * s, 33);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2; g.stroke();
    }
    for (const x of [62, 118]) {
      g.beginPath(); g.roundRect(x * s - 9, -22, 18, 52, 6);
      fillStroke(g, linGrad(g, x * s - 9, 0, x * s + 9, 0, ['#232520', '#676860', '#232520']), '#0b0c0a', 1);
      g.beginPath(); g.arc(x * s, -22, 6, 0, TAU); g.fillStyle = '#121310'; g.fill();
    }
    g.beginPath(); g.arc(92 * s, 12, 17, 0, TAU); fillStroke(g, '#22231f', '#0a0b09', 1.2);
  });
  symPath(g, [[0, -92], [22, -86], [36, -54], [41, 18], [32, 70], [17, 88], [0, 93]]);
  fillStroke(g, linGrad(g, -41, 0, 41, 0, ['#292b27', '#6b6d64', '#868579', '#595b53', '#25271f']), '#0b0c0a', 1.4);
  for (let y = -60; y < 80; y += 22) {
    g.beginPath(); g.moveTo(-34, y); g.lineTo(34, y);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.4; g.stroke();
  }
  polyS(g, [[-5, -88], [5, -88], [5, 40], [-5, 40]]); g.fillStyle = EN_RED; g.fill();
  for (let i = -3; i <= 3; i++) {
    g.beginPath(); g.roundRect(i * 6 - 2, 64 - Math.abs(i) * 2, 4, 6, 1);
    g.fillStyle = '#e08236'; g.fill();
  }
  g.beginPath(); g.arc(0, 40, 13, 0, TAU); fillStroke(g, '#1b1d1a', '#050605', 1.2);
  g.beginPath(); g.arc(0, 40, 6, 0, TAU); g.fillStyle = '#3a1612'; g.fill();
}

// ---- ground units (nose-up = north) ----
function drawTankHull(g, col) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 6.5 : -13.5, -17, 7, 34, 2); fillStroke(g, '#24251f', '#111210', 0.6);
    for (let y = -15; y < 17; y += 4) {
      g.beginPath(); g.moveTo(s * 7, y); g.lineTo(s * 13, y);
      g.strokeStyle = '#3d3e35'; g.lineWidth = 1.6; g.stroke();
    }
  });
  g.beginPath(); g.roundRect(-8.5, -15, 17, 30, 3);
  fillStroke(g, linGrad(g, -8, 0, 8, 0, [col[0], col[1], col[0]]), '#14150f', 0.8);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  for (let i = 0; i < 3; i++) g.fillRect(-5, 8 + i * 2.4, 10, 1.2);
}
function drawTankTurret(g, col) {
  g.beginPath(); g.roundRect(-1.8, -18, 3.6, 16, 1); fillStroke(g, '#2b2d22', '#111210', 0.5);
  g.fillStyle = '#1e2017'; g.fillRect(-2.4, -19, 4.8, 3);
  g.beginPath(); g.ellipse(0, 1, 6.8, 7.8, 0, 0, TAU);
  const rg = g.createRadialGradient(-2, -2, 1, 0, 1, 8);
  rg.addColorStop(0, col[1]); rg.addColorStop(1, col[0]);
  fillStroke(g, rg, '#14150f', 0.8);
}
function drawTruck(g) {
  g.beginPath(); g.roundRect(-7, -17, 14, 9, 2); fillStroke(g, '#4a4e33', '#14150f', 0.6);
  g.fillStyle = '#7b958c'; g.fillRect(-5, -16, 10, 2.5);
  g.beginPath(); g.roundRect(-8, -7, 16, 24, 1.5); fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#545a3b', '#757b52', '#545a3b']), '#14150f', 0.6);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2;
  for (let y = -3; y < 17; y += 5) { g.beginPath(); g.moveTo(-8, y); g.lineTo(8, y); g.stroke(); }
}
function drawSandbags(g, r, n) {
  g.beginPath(); g.arc(0, 0, r - 3, 0, TAU); g.fillStyle = '#35322a'; g.fill();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.rotate(a + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, 4.8, 3, 0, 0, TAU);
    fillStroke(g, i % 2 ? '#977650' : '#86693f', '#4f3b2a', 0.6);
    g.restore();
  }
}
function drawAATurret(g) {
  both(s => { g.fillStyle = '#23251d'; g.fillRect(s * 2.6 - 1.2, -17, 2.4, 13); g.fillRect(s * 2.6 - 1.5, -18, 3, 2.5); });
  g.beginPath(); g.roundRect(-6, -6, 12, 12, 2.5);
  fillStroke(g, linGrad(g, -6, -6, 6, 6, ['#76804c', '#424f2e']), '#14150f', 0.8);
  g.beginPath(); g.arc(0, 0, 2.4, 0, TAU); g.fillStyle = '#28331d'; g.fill();
}
function drawBunker(g) {
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 8; pts.push([Math.cos(a) * 19, Math.sin(a) * 17]); }
  polyS(g, pts); fillStroke(g, linGrad(g, -19, -17, 19, 17, ['#a09c8d', '#5c5d55']), '#383a35', 1);
  g.beginPath(); g.arc(0, 0, 11, 0, TAU); fillStroke(g, '#717068', '#3e3f39', 0.8);
  g.fillStyle = '#0e0f0d'; g.fillRect(-8, 13, 16, 2.6);
}
function drawSamBase(g) {
  g.beginPath(); g.roundRect(-17, -17, 34, 34, 4); fillStroke(g, '#494b44', '#292b27', 1);
  g.strokeStyle = 'rgba(199,154,46,0.8)'; g.lineWidth = 2; g.setLineDash([4, 4]);
  g.strokeRect(-13, -13, 26, 26); g.setLineDash([]);
}
function drawSamLauncher(g) {
  g.beginPath(); g.roundRect(-9, -10, 18, 20, 2); fillStroke(g, '#5c5f4a', '#1e2017', 0.8);
  both(s => {
    g.beginPath(); g.roundRect(s * 4.5 - 2.2, -20, 4.4, 22, 1.5); fillStroke(g, '#d3cbb4', '#494b44', 0.5);
    g.fillStyle = EN_RED; g.fillRect(s * 4.5 - 2.2, -20, 4.4, 4);
  });
}
function drawFuelTank(g) {
  g.beginPath(); g.arc(0, 0, 15, 0, TAU);
  const rg = g.createRadialGradient(-5, -5, 2, 0, 0, 16);
  rg.addColorStop(0, '#d3cbb4'); rg.addColorStop(1, '#88867b');
  fillStroke(g, rg, '#494b44', 1);
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 1.2; g.stroke();
  g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fillStyle = '#5c5d55'; g.fill();
  g.beginPath(); g.arc(0, 0, 14.5, -0.45, 0.45); g.strokeStyle = EN_RED; g.lineWidth = 2.4; g.stroke();
  // rust streak
  g.beginPath(); g.moveTo(-6, 4); g.lineTo(-9, 10); g.strokeStyle = 'rgba(126,47,27,0.6)'; g.lineWidth = 2; g.stroke();
}
function drawWarehouse(g) {
  g.beginPath(); g.rect(-34, -22, 68, 22); g.fillStyle = '#7b7970'; g.fill();
  g.beginPath(); g.rect(-34, 0, 68, 22); g.fillStyle = '#5c5d55'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.2;
  for (let x = -30; x < 34; x += 6) { g.beginPath(); g.moveTo(x, -22); g.lineTo(x, 22); g.stroke(); }
  g.strokeStyle = '#383a35'; g.lineWidth = 1.6; g.strokeRect(-34, -22, 68, 44);
  g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.strokeStyle = '#a09c8d'; g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-6, -14, 12, 5);
  g.fillStyle = 'rgba(126,47,27,0.5)'; g.fillRect(14, -20, 8, 14);
}
function drawHangar(g) {
  g.beginPath(); g.rect(-42, -30, 84, 60);
  g.fillStyle = linGrad(g, -42, 0, 42, 0, ['#383a30', '#6e7262', '#8b8d7c', '#5f6355', '#30332b']); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1.2;
  for (let y = -26; y < 30; y += 6) { g.beginPath(); g.moveTo(-42, y); g.lineTo(42, y); g.stroke(); }
  g.strokeStyle = '#22241f'; g.lineWidth = 1.6; g.strokeRect(-42, -30, 84, 60);
  g.fillStyle = '#1b1d1a'; g.fillRect(-36, 27, 72, 4);
}
function drawTower(g) {
  g.beginPath(); g.rect(-13, -13, 26, 26); fillStroke(g, '#88867b', '#494b44', 1);
  const pts = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + Math.PI / 8; pts.push([Math.cos(a) * 10, Math.sin(a) * 10]); }
  polyS(g, pts); fillStroke(g, linGrad(g, -10, -10, 10, 10, ['#8fb8c9', '#2c444c']), '#1a2830', 1);
  g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fillStyle = '#5c5d55'; g.fill();
}
function drawRadarBase(g) {
  g.beginPath(); g.arc(0, 0, 16, 0, TAU); fillStroke(g, '#717068', '#3e3f39', 1);
  g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fillStyle = '#33352f'; g.fill();
}
function drawRadarDish(g) {
  g.fillStyle = '#292b27'; g.fillRect(-1.5, 0, 3, 7);
  g.beginPath(); g.ellipse(0, 0, 18, 6, 0, 0, TAU);
  fillStroke(g, linGrad(g, -18, 0, 18, 0, ['#88867b', '#d3cbb4', '#7b7970']), '#383a35', 0.8);
}
function drawBoat(g) {
  symPath(g, [[0, -27], [5.5, -17], [8.5, -2], [8.5, 20], [7, 26], [0, 26.5]]);
  fillStroke(g, linGrad(g, -8, 0, 8, 0, ['#4a4c46', '#85877c', '#4a4c46']), '#1e201c', 0.9);
  g.beginPath(); g.roundRect(-5, -4, 10, 14, 2); fillStroke(g, '#a09c8d', '#383a35', 0.6);
  g.fillStyle = '#22353e'; g.fillRect(-4, -3, 8, 2.5);
  g.fillStyle = '#3e3f39'; g.fillRect(-4, 14, 8, 8);
}
function drawDestroyer(g) {
  symPath(g, [[0, -136], [11, -110], [27, -55], [33, -5], [33, 80], [29, 120], [21, 134], [0, 135]]);
  fillStroke(g, linGrad(g, -33, 0, 33, 0, ['#45473f', '#7b7d72', '#8f8f82', '#6c6e64', '#40423b']), '#1b1d1a', 1.2);
  symPath(g, [[0, -120], [8, -100], [23, -55], [28, -5], [28, 80], [25, 116], [18, 128], [0, 129]]);
  g.fillStyle = '#5e5d52'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1.2;
  for (let y = -110; y < 128; y += 8) { g.beginPath(); g.moveTo(-26, y); g.lineTo(26, y); g.stroke(); }
  // rust bleeding from the scuppers
  g.fillStyle = 'rgba(126,47,27,0.45)';
  for (const y of [-70, -20, 40, 100]) { g.fillRect(-31, y, 3, 10); g.fillRect(28, y + 12, 3, 9); }
  // superstructure
  g.beginPath(); g.roundRect(-18, -22, 36, 44, 4); fillStroke(g, linGrad(g, -18, 0, 18, 0, ['#7b7d72', '#aaa696', '#76786d']), '#2c2e29', 1);
  g.beginPath(); g.roundRect(-12, -18, 24, 14, 3); fillStroke(g, '#939184', '#2c2e29', 0.8);
  g.fillStyle = '#22353e'; g.fillRect(-10, -17, 20, 3.5);
  // funnel
  g.beginPath(); g.ellipse(0, 36, 8, 12, 0, 0, TAU); fillStroke(g, '#45473f', '#1b1d1a', 1);
  g.beginPath(); g.ellipse(0, 36, 5, 8.5, 0, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
  polyS(g, [[-8, 27], [8, 27], [8, 31], [-8, 31]]); g.fillStyle = EN_RED; g.fill();
  g.beginPath(); g.moveTo(-20, 8); g.lineTo(20, 8); g.strokeStyle = '#262822'; g.lineWidth = 1.8; g.stroke();
  g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 18); g.stroke();
  for (const y of [-82, -50, 86]) { g.beginPath(); g.arc(0, y, 11.5, 0, TAU); g.fillStyle = '#383a35'; g.fill(); }
  for (const s of [-1, 1]) { g.beginPath(); g.arc(17 * s, 62, 7.5, 0, TAU); g.fillStyle = '#383a35'; g.fill(); }
  g.beginPath(); g.arc(0, 114, 10, 0, TAU); g.strokeStyle = 'rgba(211,203,180,0.55)'; g.lineWidth = 1.6; g.stroke();
}
function drawNavalTurret(g) {
  both(s => { g.fillStyle = '#292b27'; g.fillRect(s * 3.2 - 1.4, -22, 2.8, 18); });
  symPath(g, [[0, -11], [7, -8], [9, 4], [7, 9], [0, 10]]);
  fillStroke(g, linGrad(g, -9, 0, 9, 0, ['#55574f', '#9a988a', '#55574f']), '#1b1d1a', 0.9);
}
function drawBossTurret(g) {
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 3.6 - 1.8, -24, 3.6, 20); g.fillStyle = '#0b0c0a'; g.fillRect(s * 3.6 - 2.2, -25, 4.4, 3); });
  g.beginPath(); g.arc(0, 0, 12.5, 0, TAU);
  const rg = g.createRadialGradient(-4, -4, 1, 0, 0, 13);
  rg.addColorStop(0, '#7b7d72'); rg.addColorStop(1, '#2c2e29');
  fillStroke(g, rg, '#0b0c0a', 1.2);
  g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fillStyle = EN_RED; g.fill();
}
// ---- Kessel units (Operation Anvil) ----

// Heavy tank: Directorate charcoal, wide tracks, sloped glacis, side skirts.
function drawHeavyHull(g) {
  both(s => {
    g.beginPath(); g.roundRect(s > 0 ? 9 : -18, -22, 9, 44, 2); fillStroke(g, '#1e201c', '#0b0c0a', 0.7);
    for (let y = -20; y < 22; y += 4) {
      g.beginPath(); g.moveTo(s * 9.6, y); g.lineTo(s * 17.4, y);
      g.strokeStyle = '#383a35'; g.lineWidth = 1.8; g.stroke();
    }
    g.fillStyle = '#4a4c46'; g.fillRect(s > 0 ? 9 : -12, -17, 3, 34);
  });
  polyS(g, [[-11, -15], [-7, -21], [7, -21], [11, -15], [11, 20], [-11, 20]]);
  fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#383a35', '#6c6e64', '#383a35']), '#0e0f0d', 0.9);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-10, -14); g.lineTo(10, -14); g.stroke();
  g.fillStyle = EN_RED; g.fillRect(-11, 11, 22, 2.6);
  g.fillStyle = 'rgba(0,0,0,0.4)';
  for (let i = 0; i < 3; i++) g.fillRect(-7, 15 + i * 1.8, 14, 1);
}
function drawHeavyTurret(g) {
  g.fillStyle = '#1e201c'; g.fillRect(-1.9, -27, 3.8, 21);
  g.fillStyle = '#0e0f0d'; g.fillRect(-3, -28.5, 6, 3.6);
  polyS(g, [[-8, -6], [-5, -10], [5, -10], [8, -6], [9, 6], [6, 10], [-6, 10], [-9, 6]]);
  fillStroke(g, linGrad(g, -9, -10, 9, 10, ['#7b7d72', '#45473f']), '#0e0f0d', 0.9);
  g.beginPath(); g.arc(3, 3, 2.6, 0, TAU); fillStroke(g, '#2c2e29', '#0e0f0d', 0.5);
  g.fillStyle = EN_RED; g.fillRect(-7.5, 5, 3, 3);
}
// Flak track: light hull in sand camo, open mount with four thin barrels.
function drawFlakTurret(g) {
  for (const x of [-4.5, -1.5, 1.5, 4.5]) { g.fillStyle = '#1e2017'; g.fillRect(x - 0.8, -18, 1.6, 13); }
  g.fillStyle = '#0e0f0d'; g.fillRect(-5.5, -19, 11, 2);
  g.beginPath(); g.roundRect(-7.5, -6, 15, 13, 2.5);
  fillStroke(g, linGrad(g, -7, -6, 7, 6, ['#977650', '#5a4a33']), '#14150f', 0.8);
  g.fillStyle = '#1b1d1a'; g.fillRect(-4, -1, 8, 5);
}
// Lancer: heavy interceptor with a missile under each wing.
function drawLancer(g) {
  const metal = linGrad(g, 0, -10, 0, 20, ['#5c5d55', '#292b27']);
  both(s => {
    polyS(g, [[5, -7], [27, 10], [27.5, 16], [6, 13]], s); fillStroke(g, metal, '#0e0f0d');
    polyS(g, [[22, 6.5], [27, 10], [27.5, 16], [23, 15.2]], s); g.fillStyle = EN_RED; g.fill();
    g.beginPath(); g.roundRect(16 * s - 1.7, -1, 3.4, 15, 1.5); fillStroke(g, '#d3cbb4', '#494b44', 0.4);
    g.fillStyle = EN_RED; g.fillRect(16 * s - 1.7, -1, 3.4, 3.2);
    polyS(g, [[3, -17], [11, -12], [11, -9.5], [3, -11]], s); fillStroke(g, metal, '#0e0f0d', 0.5);
    g.beginPath(); g.roundRect(6.5 * s - 3, -4, 6, 27, 2.5); fillStroke(g, '#33352f', '#0e0f0d', 0.6);
    g.beginPath(); g.arc(6.5 * s, 22.5, 2.5, 0, TAU); g.fillStyle = '#121310'; g.fill();
  });
  symPath(g, [[0, -29], [2.6, -22], [4.4, -9], [4.6, 12], [3.4, 20], [0, 22]]);
  fillStroke(g, linGrad(g, -5, 0, 5, 0, ['#2a2c27', '#6e6f66', '#2e302b']), '#0e0f0d');
  canopy(g, 0, -15, 2.4, 5.6, ['#e08236', '#5a2116']);
}
// Armored supply transport: fat olive-drab hauler with four props, hazard
// chevrons and a cargo pod whose stripes show what it carries.
function drawHauler(g, cargo) {
  const skin = linGrad(g, 0, -20, 0, 10, ['#8c935a', '#525e36']);
  both(s => {
    polyS(g, [[9, -12], [58, -9], [58, 1], [9, 4]], s); fillStroke(g, skin, '#1d2616', 1);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(s > 0 ? 12 : -58, -2, 46, 2);
    for (const x of [24, 43]) {
      g.beginPath(); g.roundRect(x * s - 4.5, -22, 9, 26, 3.5); fillStroke(g, '#636e40', '#1d2616', 0.8);
      g.fillStyle = '#1b1d1a'; g.fillRect(x * s - 2, 1, 4, 3);
      g.beginPath(); g.ellipse(x * s, -23, 11, 2.2, 0, 0, TAU); fillStroke(g, '#a09c8d', '#494b44', 0.5);
      g.fillStyle = '#383a35'; g.beginPath(); g.arc(x * s, -23, 2, 0, TAU); g.fill();
    }
    // hazard chevrons on the wing roots
    g.save(); polyS(g, [[10, -11.5], [20, -11], [20, -5], [10, -5.5]], s); g.clip();
    for (let x = 4; x < 24; x += 4) {
      g.fillStyle = (x / 4) % 2 ? '#e3c24e' : '#1b1d1a';
      g.beginPath(); g.moveTo(x * s, -12); g.lineTo((x + 4) * s, -12); g.lineTo((x + 1) * s, -4); g.lineTo((x - 3) * s, -4); g.fill();
    }
    g.restore();
    polyS(g, [[4, 28], [20, 30], [20, 36], [4, 35]], s); fillStroke(g, skin, '#1d2616', 0.8);
  });
  symPath(g, [[0, -38], [7, -34], [11.5, -22], [12.5, 16], [10, 28], [5, 37], [0, 38]]);
  fillStroke(g, linGrad(g, -12, 0, 12, 0, ['#424f2e', '#8c935a', '#a3a46c', '#76804c', '#344126']), '#1d2616', 1.1);
  // riveted armor plates
  g.strokeStyle = 'rgba(29,38,22,0.6)'; g.lineWidth = 1;
  for (const y of [-24, -14, 20, 28]) { g.beginPath(); g.moveTo(-11, y); g.lineTo(11, y); g.stroke(); }
  // cockpit glazing
  g.fillStyle = '#2c444c'; g.fillRect(-5.5, -33, 11, 4);
  g.fillStyle = '#8fb8c9'; g.fillRect(-4.5, -32.5, 3, 1.5);
  // cargo pod with coloured stripes
  g.beginPath(); g.roundRect(-8, -9, 16, 26, 2); fillStroke(g, '#5c5d55', '#1b1d1a', 0.8);
  g.fillStyle = cargo; g.fillRect(-8, -5, 16, 3.5); g.fillRect(-8, 9, 16, 3.5);
  g.fillStyle = '#ebe2c8'; g.fillRect(-1.5, 0, 3, 6);
  g.fillStyle = EN_RED; g.fillRect(-12.5, 22, 25, 2.4);
}
// Concrete flak tower on the Corran dam crest.
function drawFlakTower(g) {
  polyS(g, [[-16, -21], [16, -21], [21, -16], [21, 16], [16, 21], [-16, 21], [-21, 16], [-21, -16]]);
  fillStroke(g, linGrad(g, -21, -21, 21, 21, ['#b9b3a0', '#717068']), '#383a35', 1.2);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.2; g.strokeRect(-14, -14, 28, 28);
  for (const [x, y] of [[-15, -15], [15, -15], [-15, 15], [15, 15]]) {
    g.beginPath(); g.arc(x, y, 3.2, 0, TAU); fillStroke(g, '#383a35', '#1b1d1a', 0.6);
  }
  g.fillStyle = 'rgba(126,47,27,0.5)'; g.fillRect(8, 16, 3, 5); g.fillRect(-19, -6, 2, 8);
}
// Rail rolling stock (nose-up = the end facing north).
function drawBogies(g, len) {
  g.fillStyle = '#1b1d1a';
  for (const y of [-len * 0.34, len * 0.34]) both(s => g.fillRect(s * 12 - 3, y - 7, 6, 14));
  g.fillStyle = '#383a35'; g.fillRect(-2, -len / 2 - 4, 4, 5); g.fillRect(-2, len / 2 - 1, 4, 5);
}
function drawBoxcar(g) {
  drawBogies(g, 66);
  g.beginPath(); g.rect(-11, -33, 22, 66); fillStroke(g, linGrad(g, -11, 0, 11, 0, ['#5a2116', '#7e2f1b', '#5a2116']), '#2a2018', 1);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (let y = -27; y < 33; y += 6) { g.beginPath(); g.moveTo(-11, y); g.lineTo(11, y); g.stroke(); }
  g.fillStyle = '#88867b'; g.fillRect(-1, -33, 2, 66);
}
function drawTankcar(g) {
  drawBogies(g, 62);
  g.fillStyle = '#292b27'; g.fillRect(-11, -31, 22, 62);
  g.beginPath(); g.roundRect(-10, -30, 20, 60, 9);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#1b1d1a', '#5c5d55', '#88867b', '#383a35']), '#0e0f0d', 1);
  g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); fillStroke(g, '#383a35', '#0e0f0d', 0.6);
  g.fillStyle = EN_RED; g.fillRect(-10, -14, 20, 3); g.fillRect(-10, 11, 20, 3);
}
function drawFlatcar(g) {
  drawBogies(g, 66);
  g.beginPath(); g.rect(-12, -33, 24, 66); fillStroke(g, '#4f3b2a', '#1b1d1a', 1);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
  for (let x = -8; x < 12; x += 4) { g.beginPath(); g.moveTo(x, -33); g.lineTo(x, 33); g.stroke(); }
  // a crated light tank riding it
  g.save(); g.scale(0.82, 0.82); drawTankHull(g, ['#4c5433', '#76804c']); g.restore();
  g.beginPath(); g.ellipse(0, 1, 5.5, 6.4, 0, 0, TAU); fillStroke(g, '#76804c', '#14150f', 0.7);
}
function drawEngineShed(g) {
  g.beginPath(); g.rect(-42, -36, 84, 72);
  g.fillStyle = linGrad(g, -42, 0, 42, 0, ['#383a35', '#5c5d55', '#717068', '#5c5d55', '#33352f']); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2;
  for (let x = -36; x < 42; x += 12) { g.beginPath(); g.moveTo(x, -36); g.lineTo(x, 36); g.stroke(); }
  for (const x of [-21, 0, 21]) {
    g.fillStyle = '#2c444c'; g.fillRect(x - 3, -30, 6, 60);
    g.fillStyle = 'rgba(143,184,201,0.35)'; g.fillRect(x - 3, -30, 2, 60);
  }
  for (const x of [-30, 10]) { g.beginPath(); g.arc(x, -26, 3.6, 0, TAU); fillStroke(g, '#1b1d1a', '#0e0f0d', 0.6); }
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.8; g.strokeRect(-42, -36, 84, 72);
  g.fillStyle = 'rgba(126,47,27,0.45)'; g.fillRect(30, -34, 8, 20);
}
function drawWaterTower(g) {
  both(s => { g.fillStyle = '#292b27'; g.fillRect(s * 10 - 1.5, -12, 3, 24); });
  g.beginPath(); g.arc(0, 0, 13.5, 0, TAU);
  const rg = g.createRadialGradient(-4, -4, 2, 0, 0, 14);
  rg.addColorStop(0, '#7b958c'); rg.addColorStop(1, '#38545a');
  fillStroke(g, rg, '#1a2830', 1.2);
  g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fillStyle = '#22353e'; g.fill();
  g.strokeStyle = 'rgba(126,47,27,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-5, 7); g.lineTo(-7, 12); g.stroke();
}
// The Juggernaut: armored locomotive and its weapon cars.
function drawLoco(g) {
  g.fillStyle = '#1b1d1a';
  for (const y of [-40, -22, 22, 40]) both(s => g.fillRect(s * 13 - 3, y - 6, 6, 12));
  polyS(g, [[-14, -48], [-8, -58], [8, -58], [14, -48], [15, 54], [-15, 54]]);
  fillStroke(g, linGrad(g, -15, 0, 15, 0, ['#25271f', '#5c5d55', '#88867b', '#55574f', '#1e201c']), '#0b0c0a', 1.2);
  g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1.2;
  for (let y = -44; y < 52; y += 10) { g.beginPath(); g.moveTo(-14, y); g.lineTo(14, y); g.stroke(); }
  // plough and headlamp
  polyS(g, [[-13, -52], [0, -61], [13, -52], [13, -49], [0, -56], [-13, -49]]); g.fillStyle = '#383a35'; g.fill();
  g.fillStyle = '#efb055'; g.fillRect(-2, -57, 4, 2.5);
  g.fillStyle = EN_RED; g.fillRect(-2.2, -44, 4.4, 90);
  for (const y of [-30, -12]) { g.beginPath(); g.arc(0, y, 4.6, 0, TAU); fillStroke(g, '#121310', '#050605', 0.8); }
  // armored cab with vision slits
  g.beginPath(); g.roundRect(-12, 30, 24, 20, 2); fillStroke(g, '#6c6e64', '#1b1d1a', 1);
  g.fillStyle = '#0e0f0d'; g.fillRect(-9, 32, 18, 2); g.fillRect(-9, 44, 18, 2);
}
function drawWeaponCar(g, kind) {
  drawBogies(g, 80);
  g.beginPath(); g.roundRect(-14, -40, 28, 80, 2);
  fillStroke(g, linGrad(g, -14, 0, 14, 0, ['#292b27', '#5c5d55', '#717068', '#494b44', '#25271f']), '#0b0c0a', 1.1);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (const y of [-30, 30]) { g.beginPath(); g.moveTo(-14, y); g.lineTo(14, y); g.stroke(); }
  g.fillStyle = '#88867b';
  for (const y of [-36, -24, 24, 36]) both(s => g.fillRect(s * 11 - 1, y, 2, 2));
  g.beginPath(); g.arc(0, 0, 12, 0, TAU); fillStroke(g, '#1b1d1a', '#0b0c0a', 1);
  if (kind === 'missile') {
    g.save(); g.beginPath(); g.rect(-14, 30, 28, 8); g.clip();
    for (let x = -18; x < 18; x += 6) { g.fillStyle = '#e3c24e'; g.beginPath(); g.moveTo(x, 38); g.lineTo(x + 3, 38); g.lineTo(x + 7, 30); g.lineTo(x + 4, 30); g.fill(); }
    g.restore();
  } else if (kind === 'flak') {
    both(s => { g.fillStyle = '#4f3b2a'; g.fillRect(s * 8 - 4, -37, 8, 9); g.fillRect(s * 8 - 4, 28, 8, 9); });
  } else {
    g.fillStyle = EN_RED; g.fillRect(-14, -3, 3, 6); g.fillRect(11, -3, 3, 6);
  }
}
function drawTrainCannon(g) {
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 3.6 - 1.7, -26, 3.4, 22); g.fillStyle = '#0b0c0a'; g.fillRect(s * 3.6 - 2.2, -27, 4.4, 3); });
  symPath(g, [[0, -11], [8, -8], [10.5, 4], [8, 10], [0, 11]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#45473f', '#88867b', '#45473f']), '#0b0c0a', 1);
  g.beginPath(); g.arc(0, 3, 2.6, 0, TAU); g.fillStyle = EN_RED; g.fill();
}

// ---------------------------------------------------------------------------
// Operation Crucible
// ---------------------------------------------------------------------------
// Gyrfalcon's jet: a Shrike airframe like yours, with canards, gunmetal paint,
// a crimson spine stripe and bone-white wingtips.
function drawGyrfalcon(g) {
  const metal = linGrad(g, 0, -6, 0, 22, ['#55574f', '#25271f']);
  both(s => {
    polyS(g, [[4, -5], [24, 7], [29, 12], [29, 19], [22, 20], [5, 15]], s); fillStroke(g, metal, '#0b0c0a');
    polyS(g, [[4, 16], [14, 24], [15, 30], [3, 28]], s); fillStroke(g, metal, '#0b0c0a');
    // canards by the cockpit
    polyS(g, [[3.2, -23], [10, -16.5], [10, -14.5], [3.2, -16.5]], s); fillStroke(g, metal, '#0b0c0a', 0.6);
    // bone-white wingtips edged in red, and a red flash on each wing
    polyS(g, [[23.5, 6.5], [29, 12], [29, 19], [25.5, 19.4]], s); fillStroke(g, '#d3cbb4', '#5a2116', 0.6);
    g.beginPath(); g.moveTo(9 * s, 9); g.lineTo(15 * s, 12); g.lineTo(12 * s, 13); g.lineTo(20 * s, 17.5);
    g.strokeStyle = '#b8483a'; g.lineWidth = 1.6; g.stroke();
    // the ace's mark: a white chevron
    polyS(g, [[13, 5], [17, 8], [13, 7.6], [9, 8]], s); g.fillStyle = '#ebe2c8'; g.fill();
  });
  symPath(g, [[0, -35], [2.4, -29], [4.6, -20], [5.6, -7], [6.6, 5], [6.6, 20], [5.2, 28.5], [0, 29.5]]);
  fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#171815', '#3e4039', '#6c6e64', '#383a35', '#121310']), '#050605', 0.9);
  both(s => { polyS(g, [[5.3, -7], [8.2, -4.5], [8.2, 6], [6.6, 6]], s); fillStroke(g, '#0e0f0d', '#050605', 0.4); });
  both(s => {
    g.beginPath(); g.moveTo(3.5 * s, 13); g.lineTo(8 * s, 27);
    g.strokeStyle = '#1e201c'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.moveTo(7 * s, 24.5); g.lineTo(8 * s, 27); g.strokeStyle = '#b8483a'; g.lineWidth = 2.6; g.stroke();
  });
  // crimson spine stripe, nose to tail
  g.fillStyle = '#b8483a'; g.fillRect(-0.9, -30, 1.8, 58);
  symPath(g, [[0, -35], [1.7, -31.5], [2.6, -29]]); g.fillStyle = '#8e2b26'; g.fill();
  canopy(g, 0, -17, 3.1, 7.4, ['#efb055', '#5a2116']);
  both(s => { g.beginPath(); g.arc(2.7 * s, 28.3, 2.2, 0, TAU); fillStroke(g, '#0e0f0d', '#050605', 0.5); });
}

// Gas holder: a telescoping drum inside a ring of guide columns.
function drawGasometer(g) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    g.fillStyle = '#1b1d1a'; g.fillRect(Math.cos(a) * 35 - 2.2, Math.sin(a) * 35 - 2.2, 4.4, 4.4);
  }
  g.beginPath(); g.arc(0, 0, 35, 0, TAU); g.strokeStyle = '#383a35'; g.lineWidth = 1.4; g.stroke();
  g.beginPath(); g.arc(0, 0, 31, 0, TAU);
  const rg = g.createRadialGradient(-9, -9, 3, 0, 0, 32);
  rg.addColorStop(0, '#8e9a76'); rg.addColorStop(1, '#3c4636');
  fillStroke(g, rg, '#1d2616', 1.2);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.4;
  for (const r of [24, 17]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 5, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 0.8);
  g.beginPath(); g.arc(0, 0, 29.5, -0.35, 0.35); g.strokeStyle = EN_RED; g.lineWidth = 3; g.stroke();
  g.strokeStyle = 'rgba(126,47,27,0.55)'; g.lineWidth = 2.4;
  for (const [x, y, l] of [[-14, 12, 9], [8, 18, 7], [18, -6, 6]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + l); g.stroke(); }
}
// Spherical gas tank on legs.
function drawGasTank(g) {
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; g.fillStyle = '#1b1d1a'; g.fillRect(Math.cos(a) * 12.5 - 1.5, Math.sin(a) * 12.5 - 1.5, 3, 3); }
  g.beginPath(); g.arc(0, 0, 11.5, 0, TAU);
  const rg = g.createRadialGradient(-4, -4, 1, 0, 0, 12);
  rg.addColorStop(0, '#ebe2c8'); rg.addColorStop(0.5, '#a09c8d'); rg.addColorStop(1, '#5c5d55');
  fillStroke(g, rg, '#292b27', 1);
  g.beginPath(); g.arc(0, 0, 11.3, 0.9, 1.7); g.strokeStyle = EN_RED; g.lineWidth = 2.2; g.stroke();
}
// Blast furnace from above: the glowing throat, bustle pipe, stoves and dust catcher.
function drawFurnace(g) {
  for (const [x, y] of [[-22, 16], [-8, 20], [8, 20], [22, 16]]) {
    g.beginPath(); g.arc(x, y, 6.5, 0, TAU);
    fillStroke(g, linGrad(g, x - 6, y - 6, x + 6, y + 6, ['#88867b', '#45473f']), '#1b1d1a', 1);
    g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fillStyle = '#292b27'; g.fill();
  }
  g.strokeStyle = '#45473f'; g.lineWidth = 3; g.beginPath(); g.moveTo(-22, 10); g.lineTo(-8, -2); g.moveTo(22, 10); g.lineTo(8, -2); g.stroke();
  // downcomer to the dust catcher
  g.strokeStyle = '#383a35'; g.lineWidth = 4; g.beginPath(); g.moveTo(6, -10); g.lineTo(20, -20); g.stroke();
  g.beginPath(); g.arc(22, -21, 6, 0, TAU); fillStroke(g, '#6c6b63', '#1b1d1a', 1);
  g.beginPath(); g.arc(0, -4, 17, 0, TAU); g.strokeStyle = '#5c5d55'; g.lineWidth = 3.2; g.stroke();
  g.beginPath(); g.arc(0, -4, 13, 0, TAU);
  fillStroke(g, linGrad(g, -13, -17, 13, 9, ['#6c6e64', '#383a35', '#1b1d1a']), '#0e0f0d', 1.2);
  g.beginPath(); g.arc(-1, -6, 6.5, 0, TAU);
  const hot = g.createRadialGradient(-1, -6, 0, -1, -6, 6.5);
  hot.addColorStop(0, '#fff6d6'); hot.addColorStop(0.45, '#e08236'); hot.addColorStop(1, '#5a2116');
  g.fillStyle = hot; g.fill();
}
// Factory hall with a north-light sawtooth roof and twin brick stacks.
function drawFactory(g) {
  g.beginPath(); g.rect(-44, -30, 88, 60); g.fillStyle = '#4f4e48'; g.fill();
  for (let x = -28; x < 44; x += 9) {
    g.fillStyle = '#717068'; g.fillRect(x, -29, 5, 58);
    g.fillStyle = '#2c444c'; g.fillRect(x + 5, -29, 2, 58);
    g.fillStyle = 'rgba(143,184,201,0.3)'; g.fillRect(x + 5, -29, 1, 58);
  }
  g.fillStyle = '#5c5d55'; g.fillRect(-44, -30, 14, 60);
  g.fillStyle = 'rgba(126,47,27,0.5)'; g.fillRect(6, -22, 12, 16); g.fillRect(-20, 6, 9, 14);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.8; g.strokeRect(-44, -30, 88, 60);
  for (const y of [-19, -5]) {
    g.beginPath(); g.arc(-36, y, 5, 0, TAU); fillStroke(g, '#7e2f1b', '#2a2018', 1);
    g.beginPath(); g.arc(-36, y, 2.4, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
  }
  g.fillStyle = EN_RED; g.fillRect(-42, 14, 10, 4);
  g.fillStyle = '#1b1d1a'; g.fillRect(-20, 27, 40, 4);
}
// Turbine hall: long gabled roof with a skylight ridge and one tall stack.
function drawTurbineHall(g) {
  g.beginPath(); g.rect(-46, -26, 92, 26); g.fillStyle = '#7b7970'; g.fill();
  g.beginPath(); g.rect(-46, 0, 92, 26); g.fillStyle = '#55574f'; g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1;
  for (let x = -40; x < 46; x += 7) { g.beginPath(); g.moveTo(x, -26); g.lineTo(x, 26); g.stroke(); }
  g.fillStyle = '#2c444c'; g.fillRect(-40, -2, 72, 4);
  g.fillStyle = 'rgba(143,184,201,0.4)'; g.fillRect(-40, -2, 72, 1.5);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.8; g.strokeRect(-46, -26, 92, 52);
  g.fillStyle = 'rgba(126,47,27,0.45)'; g.fillRect(-30, 8, 14, 12);
  g.beginPath(); g.arc(38, -12, 6, 0, TAU); fillStroke(g, '#88867b', '#1b1d1a', 1.2);
  g.beginPath(); g.arc(38, -12, 3, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
  g.fillStyle = EN_RED; g.fillRect(-12, -22, 18, 5);
}
// Cooling tower seen from above: a concrete lip round a dark throat.
function drawCoolingTower(g) {
  g.beginPath(); g.arc(0, 0, 36, 0, TAU);
  const rg = g.createRadialGradient(-10, -10, 8, 0, 0, 37);
  rg.addColorStop(0, '#c4bfae'); rg.addColorStop(1, '#6c6b63');
  fillStroke(g, rg, '#383a35', 1.4);
  g.beginPath(); g.arc(0, 0, 26, 0, TAU);
  const ig = g.createRadialGradient(4, 4, 4, 0, 0, 27);
  ig.addColorStop(0, '#45473f'); ig.addColorStop(1, '#1b1d1a');
  fillStroke(g, ig, '#a09c8d', 1.6);
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
  for (const r of [30, 33]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.fillStyle = 'rgba(90,33,22,0.35)'; g.fillRect(-30, 6, 4, 14);
}
// Substation transformer: tank, cooling fins and three bushings.
function drawTransformer(g) {
  g.beginPath(); g.rect(-8, -10, 16, 20); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  g.strokeStyle = '#383a35'; g.lineWidth = 1;
  for (let y = -7; y <= 7; y += 3.5) { g.beginPath(); g.moveTo(-11, y); g.lineTo(11, y); g.stroke(); }
  for (const x of [-4.5, 0, 4.5]) { g.beginPath(); g.arc(x, -5, 2, 0, TAU); fillStroke(g, '#c4aa74', '#4f3b2a', 0.6); }
  g.fillStyle = EN_RED; g.fillRect(-6, 5, 12, 2.5);
}

function drawPickupHex(color) {
  return g => {
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); }
    g.closePath();
    g.fillStyle = '#1b1d1a'; g.fill();
    g.strokeStyle = color; g.lineWidth = 3.2; g.stroke();
  };
}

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

// A boss part shot away: a scorch on the hull, the mounting plate torn open
// round a burned-out hole, bent stubs of whatever stood there.
function drawPartWreckSpr(g, k) {
  const h = (i, j) => { const s = Math.sin((i + 1) * 12.9898 + (j + k * 7) * 78.233) * 43758.5453; return s - Math.floor(s); };
  const sc = g.createRadialGradient(0, 0, 2, 0, 0, 16);
  sc.addColorStop(0, 'rgba(14,15,13,0.85)'); sc.addColorStop(0.65, 'rgba(14,15,13,0.45)'); sc.addColorStop(1, 'rgba(14,15,13,0)');
  g.fillStyle = sc; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill();
  // the torn plate
  const N = 11;
  g.beginPath();
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU + h(i, 1) * 0.3, r = 8 + h(i, 2) * 4 * (i % 2 ? 1 : 0.55);
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath(); g.fillStyle = '#3b3a35'; g.fill(); g.strokeStyle = '#0b0c0a'; g.lineWidth = 1; g.stroke();
  // heat-blued edge and the burned inside
  g.beginPath();
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU + h(i, 3) * 0.4, r = 5 + h(i, 4) * 2.2;
    i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath(); g.fillStyle = '#1b1d1a'; g.fill(); g.strokeStyle = '#5a2116'; g.lineWidth = 0.8; g.stroke();
  g.fillStyle = '#0b0c0a'; g.beginPath(); g.arc(h(5, 5) * 1.5 - 0.7, h(6, 6) * 1.5 - 0.7, 3, 0, TAU); g.fill();
  // bent stubs
  for (let i = 0; i < 3; i++) {
    const a = h(i, 7) * TAU, a2 = a + (h(i, 8) - 0.5) * 0.9;
    const x0 = Math.cos(a) * 4, y0 = Math.sin(a) * 4, x1 = x0 + Math.cos(a2) * (5 + h(i, 9) * 4), y1 = y0 + Math.sin(a2) * (5 + h(i, 9) * 4);
    g.strokeStyle = '#0b0c0a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = '#6b6a62'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  }
  // a couple of rivets left on the plate, and soot streaks
  g.fillStyle = '#88867b';
  for (let i = 0; i < 4; i++) { const a = h(i, 10) * TAU; g.fillRect(Math.cos(a) * 9 - 0.7, Math.sin(a) * 9 - 0.7, 1.4, 1.4); }
  g.strokeStyle = 'rgba(14,15,13,0.6)'; g.lineWidth = 1.5;
  for (let i = 0; i < 2; i++) { const a = h(i, 11) * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14); g.stroke(); }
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
  SPR.player = P(60, 68, drawShrike);
  SPR.dart = P(44, 48, drawDart);
  SPR.hornet = P(64, 54, drawHornet);
  SPR.raven = P(124, 66, drawRaven);
  SPR.leviathan = P(304, 192, drawLeviathan);
  SPR.bossTurret = P(30, 52, drawBossTurret);

  const olive = ['#4c5433', '#76804c'];
  SPR.tank = P(30, 38, g => drawTankHull(g, olive));
  SPR.tankTurret = P(18, 40, g => drawTankTurret(g, olive));
  SPR.truck = P(20, 38, drawTruck);
  SPR.aaBase = P(42, 42, g => drawSandbags(g, 16, 14));
  SPR.aaTurret = P(16, 38, drawAATurret);
  SPR.bunker = P(42, 38, drawBunker);
  SPR.samBase = P(38, 38, drawSamBase);
  SPR.samLauncher = P(22, 44, drawSamLauncher);
  SPR.fuel = P(34, 34, drawFuelTank);
  SPR.warehouse = P(72, 48, drawWarehouse);
  SPR.hangar = P(88, 66, drawHangar);
  SPR.tower = P(30, 30, drawTower);
  SPR.radarBase = P(36, 36, drawRadarBase);
  SPR.radarDish = P(40, 16, drawRadarDish);
  SPR.boat = P(20, 56, drawBoat);
  SPR.destroyer = P(70, 276, drawDestroyer);
  SPR.navalTurret = P(22, 48, drawNavalTurret);
  SPR.missile = P(10, 26, g => {
    g.beginPath(); g.roundRect(-2.4, -11, 4.8, 20, 2); fillStroke(g, '#d3cbb4', '#494b44', 0.5);
    g.fillStyle = EN_RED; g.fillRect(-2.4, -11, 4.8, 4.5);
    both(s => { polyS(g, [[2, 3], [5.5, 9], [2, 9]], s); g.fillStyle = '#5c5d55'; g.fill(); });
  });
  SPR.pk_repair = P(32, 32, drawPickupHex('#8fbf5c'), { dither: 0 });
  SPR.pk_credits = P(32, 32, drawPickupHex('#e3c24e'), { dither: 0 });
  SPR.pk_ammoMain = P(32, 32, drawPickupHex('#8fb8c9'), { dither: 0 });
  SPR.pk_ammoSpecial = P(32, 32, drawPickupHex('#e08236'), { dither: 0 });

  // Kessel units (Operation Anvil)
  SPR.htank = P(40, 50, drawHeavyHull);
  SPR.htankTurret = P(24, 60, drawHeavyTurret);
  SPR.flak = P(30, 38, g => drawTankHull(g, ['#5a4a33', '#977650']));
  SPR.flakTurret = P(18, 42, drawFlakTurret);
  SPR.lancer = P(60, 58, drawLancer);
  SPR.haulerM = P(122, 82, g => drawHauler(g, '#8fb8c9'));
  SPR.haulerS = P(122, 82, g => drawHauler(g, '#e08236'));
  SPR.haulerC = P(122, 82, g => drawHauler(g, '#e3c24e'));
  SPR.ftower = P(46, 46, drawFlakTower);
  SPR.boxcar = P(28, 78, drawBoxcar);
  SPR.tankcar = P(28, 74, drawTankcar);
  SPR.flatcar = P(28, 78, drawFlatcar);
  SPR.shed = P(88, 76, drawEngineShed);
  SPR.wtower = P(32, 32, drawWaterTower);
  SPR.loco = P(34, 126, drawLoco);
  SPR.gunCar = P(32, 92, g => drawWeaponCar(g, 'gun'));
  SPR.missileCar = P(32, 92, g => drawWeaponCar(g, 'missile'));
  SPR.flakCar = P(32, 92, g => drawWeaponCar(g, 'flak'));
  SPR.trainCannon = P(24, 56, drawTrainCannon);
  // Operation Crucible
  SPR.ace = P(62, 70, drawGyrfalcon);
  SPR.gasometer = P(76, 76, drawGasometer);
  SPR.gastank = P(30, 30, drawGasTank);
  SPR.furnace = P(62, 60, drawFurnace);
  SPR.factory = P(92, 64, drawFactory);
  SPR.turbine = P(96, 56, drawTurbineHall);
  SPR.cooling = P(78, 78, drawCoolingTower);
  SPR.xformer = P(26, 24, drawTransformer);

  // a boss part knocked out (see drawPartWreck), three ways round
  SPR.partWreck = [0, 1, 2].map(k => P(34, 34, g => drawPartWreckSpr(g, k)));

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
