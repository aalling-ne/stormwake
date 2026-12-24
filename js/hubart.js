'use strict';
// ---------------------------------------------------------------------------
// Hub backdrop: the Shrike on a floodlit apron at night, just after rain.
// Everything solid is modelled (relief.js) and lit by the same lamp: the jet
// takes its paint from a flat livery drawing and its shape from height
// functions, so the light, the shadows and the glints are all real. The ground
// is painted pixel by pixel. Shown at a third of the window size with hard
// pixel edges (CSS image-rendering: pixelated).
// ---------------------------------------------------------------------------
const HUB_PIXEL = 3;

// Pip's sparrow, seen from above with its wings out, head toward the nose.
function drawNoseSparrow(g, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k);
  g.lineWidth = 0.14; g.strokeStyle = '#2a1e12';
  // wings, dark-tipped
  both(s => {
    polyS(g, [[0.15, -0.2], [1.15, -0.45], [1.05, -0.05], [0.8, 0.3], [0.2, 0.3]], s); fillStroke(g, '#7a4f2a', '#2a1e12', 0.14);
    polyS(g, [[0.8, -0.38], [1.15, -0.45], [1.05, -0.05], [0.85, 0.08]], s); g.fillStyle = '#4a301a'; g.fill();
  });
  // tail fan
  polyS(g, [[-0.22, 0.6], [0.22, 0.6], [0.32, 1.15], [0, 1.0], [-0.32, 1.15]]); fillStroke(g, '#5a3a1e', '#2a1e12', 0.14);
  // body, chestnut cap, beak
  g.beginPath(); g.ellipse(0, 0.12, 0.34, 0.72, 0, 0, TAU); fillStroke(g, '#9a6a3c', '#2a1e12', 0.14);
  g.beginPath(); g.arc(0, -0.62, 0.34, 0, TAU); fillStroke(g, '#8a4e28', '#2a1e12', 0.14);
  g.fillStyle = '#d8c8a0'; g.fillRect(-0.12, -0.42, 0.24, 0.5);
  polyS(g, [[-0.12, -0.9], [0.12, -0.9], [0, -1.12]]); g.fillStyle = '#d9b13c'; g.fill();
  g.restore();
}

// The Shrike's paint, seen flat from above: x -32..32, y -40..36, ten dots a
// unit. No shading in here; the light does that.
const LIV = { K: 10, W: 64, H: 76, X: 32, Y: 40, img: null, won: null };
function shrikeLivery(won) {
  if (LIV.img && LIV.won === won) return LIV.img;
  const c = document.createElement('canvas'); c.width = LIV.W * LIV.K; c.height = LIV.H * LIV.K;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(LIV.K, 0, 0, LIV.K, LIV.X * LIV.K, LIV.Y * LIV.K); g.lineJoin = g.lineCap = 'round';
  const R = makeRng(404), ln = (pts, col, w = 0.24) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke(); };
  const SEAM = 'rgba(44,46,41,0.62)', SEAM2 = 'rgba(52,54,48,0.36)';
  g.fillStyle = '#b3b4a6'; g.fillRect(-32, -40, 64, 76);
  // two-tone: darker spine and wing roots, soft-edged
  g.filter = 'blur(9px)';
  g.fillStyle = '#8f9187'; g.beginPath(); g.moveTo(0, -26); g.lineTo(3.4, -8); g.lineTo(9, 2); g.lineTo(13, 13); g.lineTo(7, 30); g.lineTo(-7, 30); g.lineTo(-13, 13); g.lineTo(-9, 2); g.lineTo(-3.4, -8); g.fill();
  g.fillStyle = 'rgba(200,199,184,0.8)'; both(s => { g.beginPath(); g.ellipse(18.5 * s, 9.5, 3.4, 2.4, 0.5 * s, 0, TAU); g.fill(); });
  g.filter = 'none';
  both(s => {
    // leading edge: bare metal, worn
    polyS(g, [[4, -4], [27, 11], [27, 12.2], [4, -2.3]], s); g.fillStyle = '#84867b'; g.fill();
    // panel lines: spars, ribs, access hatches
    ln([[7.6 * s, 2.2], [26 * s, 13.4]], SEAM2); ln([[7 * s, 6.4], [22 * s, 13.6]], SEAM2);
    for (const x of [10.4, 19.6]) ln([[x * s, 0.8 + (x - 5) * 0.62], [x * s, 15.4 + (x - 5) * 0.1]], SEAM2);
    // flaps and ailerons, cut deep
    ln([[7.4 * s, 13.3], [14.6 * s, 14.4], [14.6 * s, 17]], SEAM, 0.34); ln([[7.4 * s, 13.3], [7.4 * s, 15.6]], SEAM, 0.34);
    ln([[15.2 * s, 14.5], [21.4 * s, 15.4], [21.4 * s, 18.7]], SEAM, 0.34);
    g.strokeStyle = SEAM2; g.lineWidth = 0.22; g.strokeRect(8.6 * s - (s < 0 ? 1.6 : 0), 8.6, 1.6, 2.2);
    // walkway: dashed, with a step box
    g.setLineDash([0.9, 0.7]); ln([[7.7 * s, 0.4], [7.7 * s, 12.2]], '#a3421f', 0.26); g.setLineDash([]);
    // squadron yellow, black edged
    polyS(g, [[21.1, 7.3], [30, 11], [30, 20], [24.1, 19]], s); g.fillStyle = '#33352f'; g.fill();
    polyS(g, [[21.8, 7.4], [30, 11], [30, 20], [24.8, 19]], s); g.fillStyle = '#e0b73c'; g.fill();
    // roundel
    for (const [r, col] of [[3.15, '#d3cbb4'], [2.75, '#28465a'], [1.35, '#e3c24e']]) { g.beginPath(); g.arc(15.2 * s, 9.6, r, 0, TAU); g.fillStyle = col; g.fill(); }
    // tailplane hinge and tip
    ln([[4.4 * s, 19.2], [13 * s, 26.2]], SEAM2); polyS(g, [[12.4, 22.4], [15, 24], [15, 30], [13, 29.4]], s); g.fillStyle = '#5c5d55'; g.fill();
    // chine line down the fuselage, gun troughs, soot
    ln([[4.1 * s, -20], [5.0 * s, -7], [5.7 * s, 5], [5.8 * s, 19]], SEAM2);
    polyS(g, [[3.3, -13.5], [4.6, -13.2], [4.9, -7.6], [3.9, -7.6]], s); g.fillStyle = '#292b27'; g.fill();
  });
  // number on the wing, stencils
  g.fillStyle = '#2c2e29'; g.font = '700 3.5px "Silkscreen", "Courier New", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(-9.5, 10.4); g.rotate(0.02); g.fillText('01', 0, 0); g.restore();
  // fuselage seams, spine hatches, the yellow band
  for (const [y, w] of [[-26.4, 2.8], [-21.6, 4], [-6.2, 5.6], [3.4, 6.5], [12.6, 6.6]]) ln([[-w, y], [0, y - 0.25], [w, y]], SEAM);
  g.strokeStyle = SEAM; g.lineWidth = 0.24; g.strokeRect(-1.6, -3.4, 3.2, 4.4); g.strokeRect(-1.2, 5.4, 2.4, 5.4);
  g.fillStyle = '#494b44'; for (let i = 0; i < 5; i++) g.fillRect(-0.9, 6.1 + i * 0.9, 1.8, 0.42);
  g.fillStyle = '#e0b73c'; g.fillRect(-7, 19.2, 14, 2.5); g.fillStyle = '#33352f'; g.fillRect(-7, 18.8, 14, 0.4); g.fillRect(-7, 21.7, 14, 0.4);
  // radome and its pitot
  g.fillStyle = '#4b4d46'; g.beginPath(); g.moveTo(0, -40); g.lineTo(4, -26.8); g.lineTo(-4, -26.8); g.fill();
  // anti-glare panel ahead of the windscreen, rescue marks beside it
  g.fillStyle = '#33352f'; g.beginPath(); g.moveTo(-1.1, -26.6); g.lineTo(1.1, -26.6); g.lineTo(2.1, -22.4); g.lineTo(-2.1, -22.4); g.fill();
  g.fillStyle = '#b8483a'; both(s => { polyS(g, [[3.5, -15.4], [4.3, -14.2], [3.4, -14.2]], s); g.fill(); });
  // soot round the tail
  const soot = g.createLinearGradient(0, 21, 0, 31); soot.addColorStop(0, 'rgba(27,29,26,0)'); soot.addColorStop(1, 'rgba(27,29,26,0.72)'); g.fillStyle = soot; g.fillRect(-9, 21, 18, 12);
  // wear: streaks trailing back from hatches and rivets, chipped edges
  for (let i = 0; i < 90; i++) { const x = R.range(-26, 26), y = R.range(-20, 26), l = R.range(0.8, 3.4); g.fillStyle = R() < 0.6 ? 'rgba(40,40,34,0.16)' : 'rgba(225,220,200,0.2)'; g.fillRect(x, y, 0.26, l); }
  both(s => { for (let i = 0; i < 34; i++) { const t = R(), x = lerp(5, 27, t), y = lerp(-3.4, 11, t) + R.range(-0.2, 1.4); g.fillStyle = R() < 0.5 ? '#d3cbb4' : '#5c5d55'; g.fillRect(x * s, y, R.range(0.2, 0.6), 0.24); } });
  if (won) drawNoseSparrow(g, -1.7, -24.6, 1.15);     // Pip's sparrow, once the war's won
  LIV.won = won;
  return (LIV.img = g.getImageData(0, 0, c.width, c.height).data);
}

// Shape of the airframe. Heights are above the tyres' contact point.
const SHRIKE_W = [[-33.4, 0.1], [-31, 1.1], [-28, 2.3], [-23.5, 3.5], [-19, 4.4], [-12, 5.2], [-7, 5.6], [5, 6.4], [20, 6.4], [28.5, 5.2], [30, 4.9]];
function shrikeHalf(y) {
  const at = v => { for (let i = 1; i < SHRIKE_W.length; i++) if (v <= SHRIKE_W[i][0]) { const [a, p] = SHRIKE_W[i - 1], [b, q] = SHRIKE_W[i]; return lerp(p, q, clamp((v - a) / (b - a), 0, 1)); } return 4.9; };
  return (at(y - 1.2) + at(y) * 2 + at(y + 1.2)) / 4;
}
function shrikeModel(px, rot, won, ss) {
  const L = shrikeLivery(won), K = LIV.K, SW = LIV.W * K;
  const r = new Relief(94, 100, { px, ss, rot, base: 3.1, hover: true, dither: 7, edge: 1.35, fill: { dir: [0.72, 0.42, 0.55], c: [0.03, 0.05, 0.09] } });
  const paint = (x, y) => { const o = (clamp((y + LIV.Y) * K | 0, 0, LIV.H * K - 1) * SW + clamp((x + LIV.X) * K | 0, 0, SW - 1)) * 4; return [L[o], L[o + 1], L[o + 2]]; };
  const skin = { top: MAT.steel, wall: ramp('#1b1d1a', '#292b27', '#494b44', '#717068'), tone: paint, shine: 0.42, gloss: 26, round: 6 };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const foil = t => 2.6 * Math.sqrt(t) * (1 - t);
  const WING = [[3, -4.6], [27, 11], [28, 18], [22, 19], [3, 14.8]], TAIL = [[3, 15.2], [14, 24], [14.5, 29], [3, 28]];
  // wings: an aerofoil section thinning to the tip, with a fillet at the root
  r.add((x, y) => {
    const a = Math.abs(x); if (!inPoly(WING, a, y)) return -1;
    const le = -4 + (a - 4) * 15 / 23, te = a < 22 ? 15 + (a - 5) * 4 / 17 : 19 - (a - 22) / 6, t = clamp((y - le) / (te - le), 0, 1), s = clamp((a - 5) / 23, 0, 1);
    const cut = y > 13.4 + (a - 7) * 0.14 && a > 7.2 && a < 21.6 ? 0.18 : 0;       // flaps droop when parked
    return 4.6 - s * 0.7 + foil(t) * 1.9 * (1 - s * 0.62) + 1.5 * Math.exp(-(a - 5) / 2.4) - cut - (cut ? (y - 13.4) * 0.16 : 0);
  }, 44, 0, 0, 0, skin, { box: [-28.2, -5, 28.2, 19.2] });
  r.add((x, y) => {
    const a = Math.abs(x); if (!inPoly(TAIL, a, y)) return -1;
    const le = 16 + (a - 4) * 0.8, te = 28 + (a - 3) * 0.09, t = clamp((y - le) / (te - le), 0, 1);
    return 4.5 + foil(t) * 1.1 + 0.8 * Math.exp(-(a - 5) / 2);
  }, 36, 0, 0, 0, skin, { box: [-14.6, 15, 14.6, 29.1] });
  // intakes: boxy, with a dark mouth
  for (const s of [-1, 1]) r.add((x, y) => {
    const a = x * s; if (a < 4.6 || a > 8.3 || y < -7 + (a - 5.3) * 0.85 || y > 8 + (8.3 - a) * 1.6) return -1;
    return 6.9 - Math.max(0, y - 1) * 0.16 - ((a - 6) / 3.4) ** 2 * 0.7;
  }, 16, 0, 0, 0, Object.assign({}, skin, { tone: (x, y) => (y < -4.9 + (Math.abs(x) - 5.3) * 0.85 ? [16, 17, 15] : Math.abs(y + 2.6) < 0.3 ? [184, 72, 58] : paint(x, y)) }), { box: [-8.4, -7.5, 8.4, 14] });
  // fuselage with a raised spine
  r.add((x, y) => {
    if (y < -33.4 || y > 29.6) return -1;
    const w = shrikeHalf(y), q = x / w; if (q * q >= 1) return -1;
    const hh = Math.min(w, 5.4) * 0.92;
    return 4.4 + hh * Math.pow(1 - q * q, 0.52) + (y > -9 ? 0.9 * Math.exp(-x * x / 2.2) * smooth(-9, -4, y) * smooth(30, 20, y) : 0);
  }, 34, 0, 0, 0, skin, { box: [-6.7, -33.5, 6.7, 29.7] });
  // canopy: smoked glass, three frames, the ejection seat showing through
  r.add((x, y) => {
    const u = x / 3.05, v = (y + 15.6) / 7.5, q = u * u + v * v; if (q >= 1) return -1;
    return 8.1 + (y > -16 ? 0.5 : 0) + 2.9 * Math.pow(1 - q, 0.55) + (y < -19 ? (y + 19) * 0.16 : 0);
  }, 24, 0, 0, 0, { top: MAT.glass, wall: MAT.dark, round: 3, shine: 1.1, gloss: 60, tone: (x, y) => {
    const u = x / 3.05, v = (y + 15.6) / 7.5, q = u * u + v * v;
    if (q > 0.86 || Math.abs(y + 19.4) < 0.34 || Math.abs(y + 10.9) < 0.3) return [70, 72, 65];
    if (Math.abs(x) < 1.15 && y > -15.6 && y < -11.6) return y < -14.4 ? [116, 52, 42] : [52, 54, 48];   // headrest, seat
    if (Math.abs(x) < 1.5 && y > -18.6 && y < -17.4) return [40, 60, 62];                                  // the dash glow
    const k = 0.5 + 0.5 * Math.sin((x * 0.8 + y) * 0.42 + 0.6);
    return [lerp(44, 96, k), lerp(74, 142, k), lerp(90, 166, k)];
  } }, { box: [-3.1, -23.2, 3.1, -8] });
  // twin fins, canted out: thin, tall, and caught by the light
  for (const s of [-1, 1]) r.add((x, y) => {
    const t = (y - 12.4) / 14.4; if (t < 0 || t > 1) return -1;
    const cx = (3.6 + 4.4 * t) * s, w = 0.62 - 0.2 * t; if (Math.abs(x - cx) > w) return -1;
    return 8.2 + 4.6 * smooth(0, 0.55, t) - 0.8 * smooth(0.86, 1, t);
  }, 30, 0, 0, 0, { top: ramp('#383a35', '#717068', '#a09c8d', '#d3cbb4'), wall: ramp('#1b1d1a', '#383a35', '#5c5d55', '#717068', '#88867b'), hw: 8, hl: 27, shine: 0.2, face: (u, z) => (z > 10.6 && z < 11.5 ? [217, 172, 56] : 0) }, { box: [-9, 12, 9, 27] });
  // engines: burnt petals round a black hole
  for (const s of [-1, 1]) r.add((x, y) => {
    const dx = x - 2.75 * s, w = 2.35 - Math.max(0, y - 29) * 0.16; if (Math.abs(dx) > w || y < 27.6 || y > 32.6) return -1;
    return 4.6 + 3.1 * Math.sqrt(1 - (dx / w) ** 2);
  }, 34, 0, 0, 0, { top: MAT.steel, wall: MAT.dark, round: 2, shine: 0.3, tone: (x, y) => { const a = Math.abs(Math.asin(clamp((Math.abs(x) - 2.75) / 2.3, -1, 1))); return y > 31.9 ? [14, 15, 13] : (a * 3.2 % 1) < 0.24 ? [36, 34, 30] : y > 30.2 ? [98, 74, 58] : [104, 100, 90]; } }, { box: [-5.6, 27.5, 5.6, 32.7] });
  // pitot boom and guns
  r.box(0, -35, 0.42, 4.6, 5.4, { top: MAT.white, wall: MAT.steel });
  for (const s of [-1, 1]) r.box(4.1 * s, -13.6, 0.7, 3.4, 8.6, { top: MAT.dark, wall: MAT.dark });
  return r.render();
}

// ---- things standing round the jet (units as the jet's: about 26 cm) ----
const HUBKIT = {
  // a fuel bowser, nose down-screen
  bowser(r) {
    const body = ramp('#1d2616', '#28331d', '#424f2e', '#636e40', '#8c935a');
    for (const y of [-10, -5.5, 10.5]) for (const s of [-1, 1]) r.box(s * 4.6, y, 1.6, 3.8, 2.6, { top: MAT.dark });
    r.box(0, 0, 9, 32, 2.8, { top: MAT.dark, wall: MAT.dark });
    r.add((x, y) => (Math.abs(x) > 4.7 || Math.abs(y + 4.5) > 11.5 ? -1 : 5 + 5.2 * Math.sqrt(1 - (x / 4.75) ** 2) * (1 - 0.1 * smooth(10, 11.5, Math.abs(y + 4.5)))), 20, 0, 0, 0, { top: body, wall: body, hw: 4.7, hl: 16, shine: 0.2,
      tone: (x, y) => (Math.abs((y + 24.5) % 7.6 - 3.8) < 0.3 ? -0.22 : Math.abs(y + 4.5) < 1.4 && Math.abs(x) > 1.2 ? [205, 160, 50] : Math.abs(x) < 0.9 ? 0.12 : 0) });
    for (const y of [-11, -4.5, 2]) r.cyl(0, y, 1.3, 11.2, { top: MAT.steel, tone: (u, v) => (Math.hypot(u, v) < 0.6 ? -0.4 : 0.1) });
    r.box(0, 11.6, 8.8, 7.4, 7.6, { top: body, wall: body, shine: 0.15, tone: (x, y) => (Math.abs(x) > 3.9 ? -0.15 : 0.02), face: (u, z, side) => (z > 4.4 && z < 7 && Math.abs(u) < 3.7 ? [110, 150, 160] : z < 3.4 && Math.abs(Math.abs(u) - 3) < 0.8 && side === 2 ? [250, 220, 150] : 0) });
    r.box(0, 9.4, 3, 1, 8.8, { top: ramp('#7e2f1b', '#c75b26', '#e08236', '#efb055') });
  },
  // missile trolley with three rounds aboard
  trolley(r) {
    for (const y of [-6, 6]) for (const s of [-1, 1]) r.box(s * 3.9, y, 1, 2.2, 1.6, { top: MAT.dark });
    r.box(0, 0, 7.4, 15, 1.9, { top: MAT.rusty, wall: MAT.dark, tone: (x, y) => (Math.abs(x) > 3 || Math.abs(Math.abs(y) - 6.4) < 0.5 ? 0.18 : -0.2) });
    r.box(0, 9.6, 0.6, 5, 1.6, { top: MAT.steel }); r.box(0, 12, 3, 0.7, 2.2, { top: MAT.steel });
    for (const x of [-2.4, 0, 2.4]) {
      r.add((u, v) => { const w = v < -8 ? 0.82 * Math.sqrt(Math.max(0, 1 - ((v + 8) / 2.2) ** 2)) : 0.82; return v < -10.2 || v > 8.6 || Math.abs(u) > w ? -1 : 2.6 + 1.3 * Math.sqrt(1 - (u / (w + 0.01)) ** 2); }, 11, x, 0, 0, { top: MAT.white, wall: MAT.steel, hw: 1, hl: 10, shine: 0.25,
        tone: (u, v) => (v < -8 ? [150, 66, 44] : Math.abs(v + 5.6) < 0.45 ? [214, 170, 56] : Math.abs(v - 1) < 0.3 ? [60, 62, 56] : [196, 192, 176]) });
      for (const [y, l] of [[-3.4, 1.4], [6.8, 2.2]]) r.box(x, y, 2.3, l, 3.2, { top: MAT.steel });
    }
  },
  // red tool chest, a drawer out, tools on top
  tools(r) {
    const red = ramp('#3a1612', '#7e2f1b', '#a3421f', '#b8483a', '#d08070');
    r.box(0, 0, 8, 4.6, 5.2, { top: red, wall: red, shine: 0.12, tone: (x, y) => (Math.abs(x) > 3.6 || Math.abs(y) > 1.9 ? -0.16 : Noise.grain(x * 2 + 50, y * 2 + 50) > 0.72 ? [180, 176, 160] : -0.04), face: (u, z) => (z % 1.5 < 0.35 ? -0.3 : Math.abs(u) < 1 && z % 1.5 < 0.8 ? 0.35 : 0) });
    r.box(0.6, 3.2, 5.6, 2.2, 3.2, { top: MAT.dark, wall: red, tone: (x, y) => (Math.abs(x) > 2.4 ? 0.3 : Math.sin(x * 5) > 0.2 ? [168, 164, 150] : 0) });
  },
  crates(r) {
    const lid = { top: MAT.canvas, wall: MAT.timber, tone: (x, y) => (Math.abs(((x + 40) % 1.9) - 0.95) < 0.12 ? -0.18 : 0), face: (u, z) => (Math.abs(z - 1.4) < 0.3 ? -0.2 : 0) };
    r.box(-3.4, 0.6, 6, 5, 3.4, lid, 0.12); r.box(3.2, -0.8, 5.4, 5.4, 3.2, lid, -0.2); r.box(-2.8, 0.2, 5, 4, 6.2, lid, -0.1);
    r.box(3.4, 5.4, 6.4, 2.6, 2.2, { top: MAT.olive, wall: MAT.olive, tone: (x, y) => (Math.abs(x) < 0.4 ? 0.3 : Math.abs(y) < 0.2 ? -0.3 : 0) }, 0.3);
  },
  bottle(r) { r.box(0, 1.4, 2.6, 1, 1.2, { top: MAT.dark }); r.tank(0, 0, 1.35, 4.6, 1, { top: ramp('#5a2116', '#a3421f', '#b8483a', '#d08070'), shine: 0.5 }, true); r.box(0, 2.8, 0.5, 4, 2.4, { top: MAT.steel }); },
  // boarding ladder, hooked over the cockpit sill at -y
  ladder(r) {
    const y0 = ramp('#5e4a12', '#a07a22', '#d9b13c', '#f7d88a');
    for (const s of [-1, 1]) r.add((x, y) => (Math.abs(x - s * 1.25) > 0.32 || y < 0 || y > 8.6 ? -1 : 9.4 - y * 1.06), 10, 0, 0, 0, { top: y0, wall: y0, hw: 2, hl: 9, open: true });
    for (let i = 0; i < 6; i++) r.box(0, 0.7 + i * 1.45, 2.3, 0.44, 9.1 - (0.7 + i * 1.45) * 1.06, { top: y0, wall: MAT.dark, open: true });
  },
  // a lamp mast: four hooded floods on a tripod (the heads are their own model)
  mast(r) {
    for (const a of [0.5, 2.6, 4.7]) r.box(Math.cos(a) * 1.9, Math.sin(a) * 1.9, 0.6, 4, 1.3, { top: MAT.steel, wall: MAT.dark }, a + Math.PI / 2);
    r.box(1.9, 2.6, 3.4, 2.4, 2.2, { top: MAT.olive, wall: MAT.olive });
    r.cyl(0, 0, 0.42, 19.5, { top: MAT.steel, wall: MAT.steel });
  },
  heads(r) {
    r.box(0, 0, 6.6, 0.7, 19.6, { top: MAT.steel, wall: MAT.dark }, -0.7);
    for (const [x, y] of [[-1.9, 0.5], [0.4, -1.7], [-0.4, 2], [1.9, -0.2]]) r.box(x, y, 2, 1.7, 20.4, { top: MAT.dark, wall: ramp('#fff6d6', '#fff6d6'), tone: (u, v) => (v > 0.1 ? [470, 450, 380] : 0) }, -0.7);
  },
};
// ---- the ground crew ----
// Seen from overhead like everything else on the apron and lit by the same
// lamp, in worn, quiet colours: they're there to be noticed second. Built from
// rounded limbs, never boxes. Facing -y; limbs are `open`, so they aren't
// carried down to the ground as walls.
const CREW = {
  olive: ramp('#161c11', '#28331d', '#3a4528', '#525e36'), blue: ramp('#131c22', '#22353e', '#2c444c', '#4a6769'), dun: ramp('#2a2018', '#45402f', '#6b6248', '#8a7c58'),
  vest: ramp('#2a2018', '#4a2a20', '#744032', '#9c5a3e'), boot: ramp('#0e0f0d', '#1b1d1a', '#292b27', '#494b44'), bone: ramp('#383a35', '#717068', '#a09c8d', '#c8bda2'),
  pale: ramp('#4a2a18', '#8a6446', '#b88a66', '#d2a07c'), tan: ramp('#3b2114', '#664c34', '#977650', '#b88a66'), brown: ramp('#1e120a', '#3b2a1c', '#5c4430', '#75513a'),
  dark: ramp('#0e0f0d', '#1b1d1a', '#292b27', '#494b44'), grey: ramp('#383a35', '#5c5d55', '#88867b', '#a09c8d'),
};
class Crew {
  constructor(r) { this.r = r; }
  // a limb between two points [x, y, height], round all the way along
  limb(a, b, w, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-6;
    this.r.add((x, y) => { const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2, 0, 1), d = (x - a[0] - dx * t) ** 2 + (y - a[1] - dy * t) ** 2; return d > w * w ? -1 : a[2] + (b[2] - a[2]) * t + Math.sqrt(w * w - d); },
      Math.max(Math.hypot(a[0], a[1]), Math.hypot(b[0], b[1])) + w + 0.5, 0, 0, 0, { top: col, open: true });
    return this;
  }
  arm(pts, col, skin) { this.limb(pts[0], pts[1], 0.44, col).limb(pts[1], pts[2], 0.36, col); const h = pts[2]; return this.ball(h[0], h[1], h[2], 0.36, 0.36, 0.36, skin); }
  ball(x, y, z, rx, ry, rz, col, tone, a = 0) { this.r.add((u, v) => { const q = (u / rx) ** 2 + (v / ry) ** 2; return q > 1 ? -1 : z + rz * Math.sqrt(1 - q); }, Math.max(rx, ry) + 0.5, x, y, a, { top: col, tone, round: rx }); return this; }
  boot(x, y, a = 0) { return this.ball(x, y, 0.1, 0.42, 0.8, 0.5, CREW.boot, null, a); }
  // face and ears first, then the hair or hat a little behind them
  head(x, y, z, skin, hair, back = 0.16) {
    for (const s of [-1, 1]) this.ball(x + s * 0.64, y, z - 0.1, 0.18, 0.24, 0.2, skin);
    return this.ball(x, y - 0.06, z, 0.64, 0.84, 0.6, skin).ball(x, y + back, z + 0.12, 0.68, 0.72, 0.66, hair);
  }
  muffs(x, y, z, col) { for (const s of [-1, 1]) this.ball(x + s * 0.72, y, z + 0.1, 0.24, 0.34, 0.3, col); return this.limb([x - 0.62, y, z + 0.55], [x + 0.62, y, z + 0.55], 0.12, CREW.grey); }
}
const CREW_ART = {
  // you, walking to the ladder in your helmet
  pilot(p) {
    const c = CREW, s = c.olive;
    p.limb([-0.5, 0, 0.8], [-0.55, -1.3, 0.6], 0.5, s).boot(-0.55, -1.8).limb([0.5, 0.2, 0.8], [0.6, 1.5, 0.4], 0.5, s).boot(0.6, 2.0);
    p.arm([[-1.6, 0.1, 1.5], [-1.95, 0.8, 1.2], [-1.75, 1.5, 1]], s, c.dark).arm([[1.6, 0.1, 1.5], [1.95, -0.7, 1.2], [1.6, -1.5, 1.1]], s, c.dark);
    p.ball(0, 0.15, 1.5, 1.8, 0.82, 0.8, s, x => (Math.abs(Math.abs(x) - 0.95) < 0.16 ? -0.35 : 0));      // harness straps
    p.ball(0, -0.1, 2.2, 0.8, 0.94, 0.8, c.bone, x => (Math.abs(x) < 0.14 ? [150, 118, 48] : 0));
  },
  // Chief Bram: broad, bald, grey-bearded, reading his list
  chief(p) {
    const c = CREW;
    p.boot(-0.6, -0.7, -0.15).boot(0.6, -0.7, 0.15);
    p.arm([[-1.75, 0.1, 1.5], [-1.8, -0.9, 1.3], [-0.8, -1.8, 1.4]], c.grey, c.pale).arm([[1.75, 0.1, 1.5], [1.8, -0.9, 1.3], [0.8, -1.8, 1.4]], c.grey, c.pale);
    p.ball(0, 0.2, 1.5, 1.95, 0.95, 0.85, c.blue, x => (Math.abs(x) > 1.2 ? [118, 116, 104] : 0));
    p.r.add((x, y) => (Math.abs(x) > 0.6 || Math.abs(y) > 0.7 ? -1 : 1.9), 1.2, 0, -2.05, 0, { top: c.bone, open: true, tone: (x, y) => (Math.abs(x) > 0.44 || Math.abs(y) > 0.54 ? -0.45 : -0.1) });
    p.ball(0, -0.75, 1.9, 0.5, 0.45, 0.4, c.grey).head(0, -0.1, 2.2, c.pale, c.pale, 0.1);
  },
  // leaning into the trolley
  push(p) {
    const c = CREW, s = c.olive;
    p.limb([-0.5, 0.7, 0.8], [-0.55, 2.1, 0.4], 0.52, s).boot(-0.55, 2.6).limb([0.5, 0.6, 0.8], [0.65, 1.2, 0.5], 0.52, s).boot(0.65, 1.5);
    p.arm([[-1.5, -0.4, 1.5], [-1.6, -1.4, 1.3], [-1.1, -2.4, 1.3]], s, c.brown).arm([[1.5, -0.4, 1.5], [1.6, -1.4, 1.3], [1.1, -2.4, 1.3]], s, c.brown);
    p.ball(0, 0.05, 1.4, 1.7, 1.15, 0.8, c.vest, (x, y) => (Math.abs(y - 0.4) < 0.14 ? [140, 132, 104] : 0));
    p.head(0, -1.0, 2, c.brown, c.dark).muffs(0, -0.95, 2, c.dun);
  },
  // both hands on the fuel nozzle
  fuel(p) {
    const c = CREW, s = c.olive;
    p.boot(-0.55, -0.7, -0.1).boot(0.55, -0.7, 0.1);
    p.limb([1.3, 0.9, 1], [0.15, -1.8, 1.3], 0.24, c.dark).limb([0.15, -1.7, 1.3], [0, -2.7, 1.2], 0.2, c.grey);
    p.arm([[-1.6, 0.05, 1.5], [-1.6, -0.95, 1.3], [-0.4, -1.8, 1.4]], s, c.tan).arm([[1.6, 0.05, 1.5], [1.65, -0.8, 1.3], [0.55, -1.5, 1.4]], s, c.tan);
    p.ball(0, 0.15, 1.5, 1.75, 0.85, 0.8, c.vest, x => (Math.abs(Math.abs(x) - 0.95) < 0.13 ? [140, 132, 104] : 0));
    p.head(0, -0.2, 2.2, c.tan, c.dark).muffs(0, -0.1, 2.2, c.grey);
  },
  // the armourer, down on one knee
  arm(p) {
    const c = CREW, s = c.olive;
    p.limb([-0.6, 0.4, 0.8], [-0.7, -1.1, 0.9], 0.55, s).boot(-0.7, -1.5).limb([0.6, 0.5, 0.6], [0.75, 2.1, 0.2], 0.52, s).boot(0.75, 2.6);
    p.arm([[-1.5, 0, 1.4], [-1.5, -1.1, 1.3], [-0.6, -2.2, 1.3]], s, c.tan).arm([[1.5, 0, 1.4], [1.6, -1.2, 1.3], [0.8, -2.5, 1.4]], s, c.tan);
    p.ball(0, 0.2, 1.3, 1.7, 0.95, 0.8, s);
    p.head(0, -0.4, 1.9, c.tan, c.dun).ball(0, -0.95, 2.1, 0.5, 0.34, 0.15, c.dun);       // soft cap and its peak
  },
};

const HUB_ART = { key: '', stamps: null };
function hubStamps(px, rot, won) {
  const key = [px.toFixed(4), won].join();
  if (HUB_ART.key === key) return HUB_ART.stamps;
  const S = {};
  const F = { dir: [0.72, 0.42, 0.55], c: [0.02, 0.06, 0.12] };
  const mk = (w, h, a, fn, o = {}) => { const r = new Relief(w, h, Object.assign({ px, ss: px < 0.16 ? 1 : px < 0.24 ? 2 : 3, rot: a, dither: 5, edge: 1.2, fill: F }, o)); fn(r); return r.render(); };
  S.jet = shrikeModel(px, rot, won, px < 0.16 ? 1 : 2);     // very large windows: fewer samples a pixel
  S.bowser = mk(62, 62, 0.16, HUBKIT.bowser); S.trolley = mk(36, 36, 0.62, HUBKIT.trolley);
  S.tools = mk(26, 24, -0.42, HUBKIT.tools); S.crates = mk(30, 28, 0.08, HUBKIT.crates); S.bottle = mk(16, 16, 0.5, HUBKIT.bottle);
  S.ladder = mk(36, 36, rot + Math.PI / 2 + 0.06, HUBKIT.ladder); S.mast = mk(30, 30, 0, HUBKIT.mast); S.heads = mk(16, 16, 0, HUBKIT.heads, { base: 18.9, noShadow: true });
  for (const [n, a] of [['pilot', 1.2], ['chief', -0.7], ['fuel', Math.PI], ['arm', -0.95], ['push', 0.62]]) S[n] = mk(16, 16, a, r => CREW_ART[n](new Crew(r)), { px: px * 0.92, dither: 2 });
  HUB_ART.key = key; HUB_ART.stamps = S;
  return S;
}

function drawHubBg() {
  const cv = $('hub-bg'), w = window.innerWidth, h = window.innerHeight, k = HUB_PIXEL;
  if (w < 50 || h < 50) return;
  const cw = cv.width = Math.ceil(w / k), ch = cv.height = Math.ceil(h / k);
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  const narrow = w < 900, rot = -0.3, won = Tier.open();
  const size = Math.min(h * 0.76 / 68, (narrow ? w * 0.95 : w * 0.42) / 60), U = size / k;      // U: canvas pixels a unit
  const jx = Math.round((narrow ? w * 0.5 : w - Math.max(size * 38, w * 0.232)) / k), jy = Math.round((narrow ? h * 0.34 : h * 0.54) / k);
  const S = hubStamps(1 / U, rot, won);
  const X = u => Math.round(jx + u * U), Y = v => Math.round(jy + v * U);
  const ca = Math.cos(rot), sa = Math.sin(rot);
  const jet = (x, y) => [x * ca - y * sa, x * sa + y * ca];     // jet's own axes to the apron's

  // ---- painted lines, on their own sheet so they can be worn away ----
  const mc = document.createElement('canvas'); mc.width = cw; mc.height = ch;
  const mg = mc.getContext('2d', { willReadFrequently: true });
  mg.setTransform(U, 0, 0, U, jx, jy);
  mg.save(); mg.rotate(rot);
  const YEL = '#d9ac38';
  mg.strokeStyle = YEL; mg.lineWidth = 0.85;
  mg.beginPath(); mg.moveTo(0, -8); mg.lineTo(0, 46); mg.bezierCurveTo(0, 60, 14, 66, 40, 70); mg.stroke();        // lead-in line
  mg.strokeStyle = '#c9c2ac'; mg.lineWidth = 0.7;
  for (const s of [-1, 1]) { mg.beginPath(); mg.moveTo(s * 34, -40); mg.lineTo(s * 34, 44); mg.stroke(); }         // stand edges
  mg.strokeStyle = YEL; mg.lineWidth = 0.8; mg.beginPath(); mg.moveTo(-5, -20.5); mg.lineTo(5, -20.5); mg.stroke();   // nosewheel stop
  mg.fillStyle = '#c9c2ac'; mg.font = '700 7px "Silkscreen", "Courier New", monospace'; mg.textAlign = 'center'; mg.textBaseline = 'middle';
  mg.fillText('K-01', 19.5, -13);
  mg.beginPath(); mg.rect(-34, -46.5, 68, 5); mg.clip();                                                    // blast line across the head
  for (let x = -40; x < 40; x += 5) { mg.fillStyle = '#b8483a'; mg.beginPath(); mg.moveTo(x, -41.5); mg.lineTo(x + 2.5, -41.5); mg.lineTo(x + 7.5, -46.5); mg.lineTo(x + 5, -46.5); mg.fill(); }
  mg.restore();
  const M = mg.getImageData(0, 0, cw, ch).data;

  // ---- the apron, pixel by pixel ----
  const im = g.createImageData(cw, ch), B = im.data, slab = 21;
  // pools of light on wet concrete: [x, y, reach, strength, r, g, b] in units
  const LAMPS = [[-22, -24, 76, 1.04, 1, 0.9, 0.7], [30, 34, 34, 0.3, 1, 0.82, 0.6], [32, -4, 26, 0.26, 1, 0.84, 0.62]];
  const POOLS = [[-12, -33, 8, 5], [-18, 11, 9, 5], [12, 27, 7, 4], [21, -34, 6, 4], [-38, -6, 7, 5]];
  const stains = [], R = makeRng(1234);
  for (let i = 0; i < 46; i++) stains.push([R.range(-110, 40), R.range(-52, 50), R.range(1.5, 7), R.range(0.15, 0.5), R() < 0.3]);
  for (const s of [-1, 1]) { const [a, b] = jet(2.7 * s, 38); stains.push([a, b, 8, 0.5, false]); }       // scorched where the lift jets blow
  for (let y = 0, o = 0; y < ch; y++) for (let x = 0; x < cw; x++, o += 4) {
    const u = (x - jx) / U, v = (y - jy) / U;
    // slabs, each poured its own shade, with tarred joints
    const su = u / slab + 40, sv = v / slab + 40, iu = Math.floor(su), iv = Math.floor(sv), fu = (su - iu) * slab, fv = (sv - iv) * slab;
    const n1 = Noise.at(u * 0.9 + 60, v * 0.9 + 90), n2 = Noise.at(u * 4 + 11, v * 4 + 47), gr = Noise.grain(x, y);
    let c = 104 + (Noise.grain(iu, iv) - 0.5) * 20 + (n1 - 0.5) * 34 + (n2 - 0.5) * 12 + (gr - 0.5) * 9;
    if (gr > 0.985) c += 22;
    const wob = (n2 - 0.5) * 0.5, j = Math.min(Math.abs(fu + wob - 0.3), Math.abs(fv + wob - 0.3)), px = 1 / U;
    if (j < 0.42) c = 42 + n2 * 14; else if (Math.min(fu, fv) < 0.42 + px * 1.3) c += 12;
    else if (Noise.grain(iu + 7, iv + 3) > 0.66) { const cr = Math.abs(Noise.at(u * 1.7 + iu * 31, v * 1.7 + iv * 17) - 0.5); if (cr < 0.011) c -= 34; }     // cracked slabs
    let r = c * 1.02, q = c * 1.0, b = c * 0.92;
    for (const s of stains) { const dx = u - s[0], dy = v - s[1]; if (Math.abs(dx) > s[2] || Math.abs(dy) > s[2]) continue; const e = (1 - Math.sqrt(dx * dx + dy * dy) / s[2] + (n2 - 0.5) * 0.7) * s[3]; if (e > 0) { const f = Math.min(0.7, e * 1.6); r += ((s[4] ? 96 : 22) - r) * f; q += ((s[4] ? 62 : 23) - q) * f; b += ((s[4] ? 40 : 21) - b) * f; } }
    // paint, scuffed through to the concrete
    const ma = M[o + 3] / 255; if (ma > 0.3) { const wear = n2 * 0.7 + gr * 0.34; if (wear < 0.9) { const f = ma * (0.92 - wear * 0.3); r += (M[o] - r) * f; q += (M[o + 1] - q) * f; b += (M[o + 2] - b) * f; } }
    // light: a cold night, warm lamps
    let lr = 0.17, lg = 0.21, lb = 0.27;
    for (const L of LAMPS) { const dx = u - L[0], dy = (v - L[1]) * 1.12, d = Math.sqrt(dx * dx + dy * dy) / L[2]; if (d < 1) { const f = L[3] * (1 - d * d) * (1 - d * d); lr += f * L[4]; lg += f * L[5]; lb += f * L[6]; } }
    // puddles lie in the hollows and hold the lamps and the sky
    let wet = Noise.at(u * 1.15 + 140, v * 1.5 + 20) + (n2 - 0.5) * 0.08 - 0.68;
    for (const p of POOLS) { const dx = (u - p[0]) / p[2], dy = (v - p[1]) / p[3], q = dx * dx + dy * dy; if (q < 2) wet = Math.max(wet, (0.62 - q) * 0.11 + (n1 - 0.5) * 0.2 + (n2 - 0.5) * 0.06); }
    if (wet > 0) {
      const f = Math.min(1, wet * 26), dx = u + 26, dy = v + 24, gl = Math.exp(-(dx * dx * 0.7 + dy * dy) / 1500), rip = Noise.at(u * 9 + v * 2, v * 14) - 0.5;
      const wr = 26 + 74 * gl * (0.7 + rip * 1.3), wg = 34 + 70 * gl * (0.7 + rip * 1.3), wb = 42 + 56 * gl * (0.7 + rip * 1.3);
      r += (wr / Math.max(0.3, lr) - r) * 0.82 * f; q += (wg / Math.max(0.3, lg) - q) * 0.82 * f; b += (wb / Math.max(0.3, lb) - b) * 0.82 * f;
      if (wet < 0.012) { r *= 0.72; q *= 0.72; b *= 0.72; }
    }
    B[o] = r * lr; B[o + 1] = q * lg; B[o + 2] = b * lb; B[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);

  // ---- hoses and cables ----
  const line = (pts, col, wd) => { g.strokeStyle = col; g.lineWidth = wd; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(pts[0][0]), Y(pts[0][1])); for (let i = 1; i + 2 < pts.length; i += 3) g.bezierCurveTo(X(pts[i][0]), Y(pts[i][1]), X(pts[i + 1][0]), Y(pts[i + 1][1]), X(pts[i + 2][0]), Y(pts[i + 2][1])); g.stroke(); };
  const port = jet(17, 6.5), hose = [[29, -9], [29.5, -3], [27, -2.5], [24, -4.4], [22, -6.6], [20.6, -7.6], [port[0] - 1.4, port[1] - 7]];
  line(hose.map(p => [p[0] + 0.5, p[1] + 0.6]), 'rgba(8,9,8,0.6)', U * 1.1); line(hose, '#1b1d1a', U * 0.95); line(hose.map(p => [p[0] - 0.14, p[1] - 0.16]), '#5c5d55', U * 0.3);
  const cab = [[-29, -22], [-35, -14], [-37, -6], [-33, 2], [-34, 14], [-30, 40], [-38, 60]];
  line(cab, 'rgba(8,9,8,0.55)', U * 0.6); line(cab, '#292b27', U * 0.42);

  // ---- the legibility gradient under the panels, before anything crisp ----
  const shade = () => {
    let lg;
    if (narrow) { lg = g.createLinearGradient(0, ch * 0.25, 0, ch * 0.7); lg.addColorStop(0, 'rgba(13,16,18,0)'); lg.addColorStop(1, 'rgba(13,16,18,0.92)'); } else { lg = g.createLinearGradient(0, 0, cw * 0.56, 0); lg.addColorStop(0, 'rgba(13,16,18,0.92)'); lg.addColorStop(0.5, 'rgba(13,16,18,0.7)'); lg.addColorStop(1, 'rgba(13,16,18,0)'); }
    g.fillStyle = lg; g.fillRect(0, 0, cw, ch);
  };
  shade();
  pixelize(g, cw, ch, { dither: 13 });

  // ---- everything solid, north to south ----
  const put = (s, u, v) => g.drawImage(s.img, X(u) - s.ax, Y(v) - s.ay);
  const sill = jet(-3.4, -14.5), T = [-32, 25.5];
  const crew = { fuel: [port[0] - 0.4, port[1] - 5.8], pilot: [sill[0] - 9.4, sill[1] + 4.6], arm: [T[0] + 6, T[1] + 4.4], push: [T[0] - 8, T[1] + 11.6], chief: [20, 30] };
  const man = n => put(S[n], ...crew[n]);
  put(S.bowser, 31, -23); man('fuel');
  put(S.jet, 0, 0);
  put(S.ladder, sill[0], sill[1]); man('pilot');
  put(S.crates, -31, 2); put(S.bottle, 13, -31);
  put(S.trolley, ...T); man('arm'); man('push');
  man('chief'); put(S.tools, 27, 33);
  put(S.mast, -31, -24); put(S.heads, -31, -24);
  // the lamps' bloom
  g.globalCompositeOperation = 'lighter';
  const bx = X(-31), by = Y(-24 - 19.5 * TILT);
  for (const [r0, a] of [[U * 5, 0.5], [U * 15, 0.2]]) { const gr = g.createRadialGradient(bx, by, 0, bx, by, r0); gr.addColorStop(0, `rgba(255,228,170,${a})`); gr.addColorStop(1, 'rgba(255,228,170,0)'); g.fillStyle = gr; g.fillRect(bx - r0, by - r0, r0 * 2, r0 * 2); }
  g.globalCompositeOperation = 'source-over';
  if (narrow) shade();
  pixelize(g, cw, ch, { dither: 8 });
}
