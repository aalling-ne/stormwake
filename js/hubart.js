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
// Drawn by joints rather than modelled: a height map can only make a person a
// peg with a ball on top. Units as the jet's, feet at the origin, up is minus,
// lamp from the upper left. Each is about nine units tall, head to boots.
// ramps: [outline, shade, mid, light]
const CREW = {
  olive: ['#161c11', '#344126', '#525e36', '#7d8850'], blue: ['#101a20', '#2c444c', '#456069', '#7b958c'], dun: ['#241b12', '#57503c', '#837958', '#b09a6c'],
  hi: ['#4a1a10', '#b84f22', '#e08236', '#f3bd6c'], yel: ['#55390f', '#c79a2e', '#e3c24e', '#f7e09a'], boot: ['#0b0c0a', '#1b1d1a', '#34362f', '#5c5d55'],
  pale: ['#4a2a18', '#a8765a', '#d2a07c', '#ecc7a4'], tan: ['#3b2114', '#8a6446', '#b88a66', '#d8b090'], brown: ['#1e120a', '#4f3625', '#75513a', '#99704f'],
  white: ['#33342f', '#a09c8d', '#d3cbb4', '#fff6d6'], steel: ['#1b1d1a', '#5c5d55', '#88867b', '#c9c4b0'], dark: ['#0b0c0a', '#1b1d1a', '#383a35', '#5c5d55'], glove: ['#1b1108', '#5a4028', '#8a6a44', '#b08a5c'],
};
class CrewPen {
  constructor(g, px) { this.g = g; this.px = px; this.o = Math.max(0.17, px * 0.95); g.lineCap = g.lineJoin = 'round'; }
  line(pts, w, col, dx = 0, dy = 0) { const g = this.g; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0][0] + dx, pts[0][1] + dy); for (const p of pts.slice(1)) g.lineTo(p[0] + dx, p[1] + dy); if (pts.length === 1) g.lineTo(pts[0][0] + dx + 0.01, pts[0][1] + dy); g.stroke(); }
  // an arm or a leg, bent at its middle points
  limb(pts, w, R) {
    this.line(pts, w + this.o * 2, R[0]); this.line(pts, w, R[2]);
    this.line(pts, w * 0.36, R[1], w * 0.3, w * 0.06); this.line(pts, w * 0.3, R[3], -w * 0.27, -w * 0.05);
  }
  // a closed shape through points, lit from the left
  slab(pts, R, turn = 0.2) {
    const g = this.g, xs = pts.map(p => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), w = x1 - x0;
    const path = () => { g.beginPath(); g.moveTo((pts[0][0] + pts[pts.length - 1][0]) / 2, (pts[0][1] + pts[pts.length - 1][1]) / 2); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); g.closePath(); };
    path(); g.strokeStyle = R[0]; g.lineWidth = this.o * 2; g.stroke(); g.fillStyle = R[2]; g.fill();
    g.save(); path(); g.clip();
    const ys = pts.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), h = y1 - y0;
    g.fillStyle = R[1]; g.beginPath(); g.moveTo(x1 - w * 0.3, y0 - 1); g.quadraticCurveTo(x1 - w * (0.3 + turn), y0 + h / 2, x1 - w * 0.34, y1 + 1); g.lineTo(x1 + 1, y1 + 1); g.lineTo(x1 + 1, y0 - 1); g.fill();
    g.fillStyle = R[3]; g.beginPath(); g.moveTo(x0 - 1, y0 - 1); g.lineTo(x0 + w * 0.3, y0 - 1); g.quadraticCurveTo(x0 + w * 0.14, y0 + h * 0.4, x0 + w * 0.12, y1 + 1); g.lineTo(x0 - 1, y1 + 1); g.fill();
    g.restore();
  }
  dot(x, y, rx, ry, col) { const g = this.g; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
  ball(x, y, rx, ry, R) { const o = this.o; this.dot(x, y, rx + o, ry + o, R[0]); this.dot(x, y, rx, ry, R[2]); const g = this.g; g.save(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.clip(); this.dot(x + rx * 0.95, y + ry * 0.15, rx * 0.62, ry * 1.1, R[1]); this.dot(x - rx * 0.42, y - ry * 0.45, rx * 0.42, ry * 0.36, R[3]); g.restore(); }
  box(x, y, w, h, col) { this.g.fillStyle = col; this.g.fillRect(x, y, w, h); }
  // small marks sit on whole pixels, so eyes stay eyes at any size
  mark(x, y, w, h, col) { const q = this.px, a = Math.round((x - w / 2) / q) * q, b = Math.round((y - h / 2) / q) * q; this.g.fillStyle = col; this.g.fillRect(a, b, Math.max(1, Math.round(w / q)) * q, Math.max(1, Math.round(h / q)) * q); }
  hand(x, y, R) { this.ball(x, y, 0.42, 0.42, R); }
  boot(x, y, s = 0) { const g = this.g, o = this.o, w = 0.64 + Math.abs(s) * 0.2, B = CREW.boot; x += s * 0.28;
    g.fillStyle = B[0]; g.beginPath(); g.roundRect(x - w - o, y - 0.78 - o, (w + o) * 2, 0.86 + o * 2, [0.6, 0.6, 0.2, 0.2]); g.fill();
    g.fillStyle = B[2]; g.beginPath(); g.roundRect(x - w, y - 0.78, w * 2, 0.86, [0.5, 0.5, 0.1, 0.1]); g.fill(); this.dot(x - w * 0.35, y - 0.48, w * 0.4, 0.16, B[3]); }
  // heads. view: 'front', 'back' or 'side' (facing right)
  head(x, y, R, view = 'front') {
    this.limb([[x, y + 0.7], [x, y + 1.45]], 0.72, R);
    if (view === 'front') for (const s of [-1, 1]) this.dot(x + s * 1.02, y + 0.1, 0.24 + this.o * 0.4, 0.36, s < 0 ? R[2] : R[1]);
    this.ball(x, y, 0.98, 1.16, R);
    if (view === 'front') { for (const s of [-1, 1]) this.mark(x + s * 0.44, y + 0.18, 0.2, 0.4, '#17100b'); this.mark(x, y + 0.76, 0.5, 0.2, R[0]); }
    if (view === 'side') { this.dot(x + 1.0, y + 0.3, 0.24, 0.24, R[2]); this.mark(x + 0.56, y + 0.2, 0.2, 0.4, '#17100b'); this.mark(x + 0.72, y + 0.76, 0.4, 0.2, R[0]); this.dot(x - 0.18, y + 0.22, 0.2, 0.3, R[1]); }
  }
  // hair or a cap: the top of the head down to a line, with an optional nape
  crown(x, y, R, drop = 0, rx = 1.08, ry = 1.22) {
    const g = this.g, p = k => { g.beginPath(); g.ellipse(x, y, rx + k, ry + k, 0, Math.PI, TAU); g.quadraticCurveTo(x + rx + k, y + drop, x + rx * 0.7, y + drop); g.lineTo(x - rx * 0.7, y + drop); g.quadraticCurveTo(x - rx - k, y + drop, x - rx - k, y); g.closePath(); };
    p(this.o); g.fillStyle = R[0]; g.fill(); p(0); g.fillStyle = R[2]; g.fill();
    g.save(); p(0); g.clip(); this.dot(x + rx, y - 0.2, rx * 0.6, ry * 1.1, R[1]); this.dot(x - rx * 0.4, y - ry * 0.6, rx * 0.45, ry * 0.26, R[3]); g.restore();
  }
}
const CREW_ART = {
  // you, on the way to the ladder: helmet on, harness over a flight suit
  pilot(p) {
    const c = CREW, s = c.dun;
    p.limb([[0.62, -3.3], [0.72, -1.75], [0.95, -0.2]], 1.06, s); p.boot(1.0, 0.15);                       // trailing leg
    p.limb([[-0.55, -3.3], [-0.85, -2.15], [-0.62, -0.95]], 1.06, s); p.boot(-0.62, -0.62);                 // leading leg
    p.limb([[-1.42, -5.75], [-2.1, -4.7], [-1.95, -3.55]], 0.86, s); p.hand(-1.9, -3.2, c.glove);
    p.slab([[-1.55, -6.35], [1.55, -6.35], [1.85, -5.6], [1.15, -4.2], [1.25, -3.0], [-1.25, -3.0], [-1.15, -4.2], [-1.85, -5.6]], s);
    // harness straps, belt and the squadron patch across the shoulders
    p.line([[-0.95, -6.1], [0.75, -3.6]], 0.36, '#33352f'); p.line([[0.95, -6.1], [-0.75, -3.6]], 0.36, '#262822'); p.line([[-1.15, -3.55], [1.15, -3.55]], 0.4, '#2a2018');
    p.dot(0, -5.05, 0.66, 0.66, '#1b1d1a'); p.line([[-0.42, -5.2], [0, -4.92], [0.42, -5.2]], 0.24, '#e3c24e');
    p.limb([[1.42, -5.75], [2.15, -4.85], [2.0, -3.9]], 0.86, s); p.hand(1.98, -3.55, c.glove);
    p.slab([[1.35, -3.2], [2.75, -3.2], [2.85, -1.7], [1.25, -1.7]], c.olive); p.line([[1.7, -3.35], [2.35, -3.35]], 0.26, '#1b1d1a');   // kit bag
    p.head(0.1, -7.55, c.tan, 'back');
    p.slab([[-0.85, -6.75], [1.05, -6.75], [1.2, -5.95], [-1.0, -5.95]], s, 0.1);                               // collar
    p.crown(0.1, -7.6, c.white, 1.0, 1.22, 1.3); p.line([[0.1, -8.75], [0.1, -6.8]], 0.42, '#c79a2e'); for (const e of [-1, 1]) p.dot(0.1 + e * 1.14, -7.35, 0.34, 0.44, '#383a35');
  },
  // the chief: broad, bald, a big grey beard, goggles pushed up, reading a list
  chief(p) {
    const c = CREW, s = c.blue;
    for (const e of [-1, 1]) { p.limb([[e * 0.72, -3.1], [e * 0.92, -1.6], [e * 0.95, -0.35]], 1.22, s); p.boot(e * 1.02, 0.1, e * 0.4); }
    p.slab([[-1.75, -6.3], [1.75, -6.3], [2.15, -5.4], [1.75, -4.2], [1.6, -2.8], [-1.6, -2.8], [-1.75, -4.2], [-2.15, -5.4]], c.white);
    p.slab([[-1.2, -5.5], [1.2, -5.5], [1.75, -4.2], [1.6, -2.75], [-1.6, -2.75], [-1.75, -4.2]], s);           // bib of the overalls
    for (const e of [-1, 1]) { p.line([[e * 1.0, -5.3], [e * 1.25, -6.35]], 0.42, s[1]); p.dot(e * 1.0, -5.15, 0.2, 0.2, '#e3c24e'); }
    p.line([[-1.5, -3.35], [1.5, -3.35]], 0.42, '#2a2018');
    p.limb([[-1.85, -5.7], [-2.45, -4.6], [-1.35, -3.95]], 0.98, c.white); p.hand(-1.2, -3.9, c.pale);
    p.limb([[1.85, -5.7], [2.5, -4.7], [1.6, -4.1]], 0.98, c.white);
    p.box(-1.0, -4.95, 2.4, 2.1, '#1b1108'); p.box(-0.85, -4.8, 2.1, 1.8, '#8a6a44'); p.box(-0.6, -4.55, 1.6, 1.45, '#ebe2c8'); for (const y of [-4.15, -3.7, -3.3]) p.mark(0.15, y, 1.1, 0.16, '#717068'); p.mark(0.2, -4.75, 0.7, 0.3, '#5c5d55');
    p.hand(1.5, -3.8, c.pale);
    p.head(0, -7.35, c.pale);
    p.slab([[-1.14, -7.05], [-0.6, -6.72], [0.6, -6.72], [1.14, -7.05], [1.05, -5.85], [0, -5.15], [-1.05, -5.85]], c.steel, 0.1); p.mark(0, -6.4, 0.6, 0.2, '#4a241c');
    p.line([[-0.95, -8.15], [0.95, -8.15]], 0.3, '#1b1d1a'); for (const e of [-1, 1]) { p.dot(e * 0.46, -8.2, 0.44, 0.4, '#1b1d1a'); p.mark(e * 0.46, -8.2, 0.4, 0.36, '#8fb8c9'); }
  },
  // leaning into the trolley, seen from behind
  push(p) {
    const c = CREW, s = c.olive;
    p.limb([[0.55, -3.3], [1.35, -2.35], [1.15, -1.1]], 1.06, s); p.boot(1.2, -0.75);
    p.limb([[-0.35, -3.2], [-0.55, -1.7], [-1.35, -0.25]], 1.06, s); p.boot(-1.45, 0.12);
    p.limb([[-0.35, -5.9], [0.1, -5.6], [0.9, -4.9]], 0.84, s);
    p.slab([[-0.75, -6.05], [1.9, -6.15], [2.25, -5.2], [1.35, -3.9], [0.95, -2.8], [-1.1, -3.05], [-1.0, -4.4], [-1.05, -5.4]], c.hi);
    p.line([[-0.98, -4.55], [1.4, -4.25]], 0.36, '#fff6d6'); p.line([[-0.2, -5.95], [-0.45, -4.6]], 0.3, '#f7e09a'); p.line([[1.25, -6.0], [0.95, -4.4]], 0.3, '#e3c24e'); p.line([[-1.0, -3.2], [0.85, -3.0]], 0.34, '#2a2018');
    p.limb([[1.8, -5.6], [2.9, -4.7], [3.1, -3.55]], 0.86, s); p.hand(3.05, -3.25, c.glove);
    p.head(1.15, -7.15, c.brown, 'back'); p.crown(1.15, -7.15, ['#0b0c0a', '#141512', '#22211d', '#3b362c'], 0.35);
    p.line([[0.05, -7.2], [0.3, -8.35], [1.2, -8.62], [2.1, -8.35], [2.3, -7.2]], 0.26, '#5c5d55'); p.ball(0.05, -7.0, 0.36, 0.5, c.yel); p.ball(2.25, -7.0, 0.36, 0.5, c.yel);      // ear defenders
  },
  // fuelling: both hands on the nozzle, watching it
  fuel(p) {
    const c = CREW, s = c.olive;
    for (const e of [-1, 1]) { p.limb([[e * 0.55, -3.2], [e * 0.85, -1.7], [e * 0.85, -0.3]], 1.04, s); p.boot(e * 0.92, 0.08, e * 0.3); }
    p.slab([[-1.4, -6.15], [1.4, -6.15], [1.7, -5.4], [1.15, -4.2], [1.2, -2.9], [-1.2, -2.9], [-1.15, -4.2], [-1.7, -5.4]], c.hi);
    p.line([[-1.15, -3.95], [1.15, -3.95]], 0.36, '#fff6d6'); for (const e of [-1, 1]) p.line([[e * 0.78, -6.0], [e * 0.7, -4.1]], 0.3, e < 0 ? '#f7e09a' : '#e3c24e');
    p.limb([[-1.4, -5.6], [-2.0, -4.35], [-0.75, -3.45]], 0.84, s); p.limb([[1.4, -5.6], [2.1, -4.5], [1.0, -3.3]], 0.84, s);
    p.limb([[1.5, -3.75], [0.1, -2.95], [-0.2, -0.9]], 0.6, c.steel); p.box(-0.3, -3.6, 0.5, 0.42, '#b8483a');                   // the nozzle
    p.hand(-0.4, -3.2, c.glove); p.hand(0.85, -3.25, c.glove);
    p.head(-0.05, -7.2, c.tan);
    p.crown(-0.05, -7.4, ['#24100a', '#5a2a18', '#7a3a22', '#a85a34'], 0.02); p.dot(-1.0, -7.0, 0.26, 0.7, '#7a3a22'); p.dot(0.92, -7.0, 0.26, 0.7, '#5a2a18');
    p.line([[-1.15, -7.2], [-0.95, -8.3], [-0.05, -8.68], [0.85, -8.3], [1.05, -7.2]], 0.26, '#5c5d55'); p.ball(-1.2, -7.05, 0.34, 0.48, c.white); p.ball(1.1, -7.05, 0.34, 0.48, c.white);
  },
  // the armourer, down on one knee at the missiles, facing left (drawn facing right)
  arm(p) {
    const c = CREW, s = c.olive;
    p.limb([[-0.5, -2.7], [-0.25, -0.55], [-2.1, -0.35]], 1.08, s); p.boot(-2.35, 0.0);
    p.limb([[0.55, -4.75], [1.5, -4.15], [2.75, -3.8]], 0.8, s); p.hand(3.0, -3.8, c.tan);
    p.slab([[-0.35, -5.7], [0.95, -5.75], [1.3, -4.7], [0.75, -3.4], [0.4, -2.2], [-1.25, -2.3], [-1.3, -3.6], [-0.95, -5.0]], s);
    p.line([[-1.15, -2.95], [0.5, -2.75]], 0.4, '#2a2018'); p.slab([[-1.5, -2.9], [-0.7, -2.8], [-0.7, -1.9], [-1.5, -2.0]], ['#0b0c0a', '#2a2018', '#3b2d21', '#57503c']);               // tool pouch
    p.limb([[-0.35, -2.45], [1.25, -2.6], [1.15, -0.4]], 1.12, s); p.boot(1.35, 0.05, 0.5);
    p.limb([[0.15, -5.15], [1.0, -3.95], [2.25, -3.05]], 0.86, s); p.hand(2.5, -2.95, c.tan); p.line([[2.6, -3.0], [3.5, -3.5]], 0.3, '#c9c4b0'); p.dot(3.6, -3.55, 0.3, 0.3, '#ebe2c8');      // a spanner
    p.head(0.75, -6.85, c.tan, 'side');
    p.crown(0.68, -7.05, c.olive, -0.02, 1.1, 1.08); p.slab([[1.3, -7.35], [2.3, -7.05], [2.25, -6.85], [1.2, -6.95]], c.olive);                       // soft cap
  },
  // sat on the crates with a mug of tea, off shift
  tea(p) {
    const c = CREW, s = c.blue;
    p.slab([[-1.3, -4.9], [1.3, -4.9], [1.6, -4.2], [1.15, -3.0], [1.3, -1.7], [-1.3, -1.7], [-1.15, -3.0], [-1.6, -4.2]], s);
    p.line([[0, -4.8], [0, -2.0]], 0.2, '#1d2b30'); p.slab([[-0.9, -5.2], [0.9, -5.2], [0.6, -4.4], [-0.6, -4.4]], c.hi, 0.1);                                        // neckerchief
    for (const e of [-1, 1]) { p.limb([[e * 0.6, -1.95], [e * 0.95, -1.15], [e * 0.9, 0.55]], 1.04, s); p.boot(e * 0.95, 0.95, e * 0.3); }
    p.limb([[1.35, -4.35], [1.85, -3.2], [0.95, -1.95]], 0.82, s); p.hand(0.8, -1.75, c.brown);
    p.limb([[-1.35, -4.35], [-1.95, -3.35], [-0.75, -3.35]], 0.82, s); p.box(-0.75, -4.3, 1.2, 1.35, '#1b1d1a'); p.box(-0.58, -4.12, 0.86, 1.02, '#ebe2c8'); p.mark(-0.15, -4.05, 0.8, 0.2, '#5a3a22'); p.hand(-0.8, -3.4, c.brown);
    p.head(0, -6.15, c.brown);
    p.crown(0, -6.3, c.dark, -0.12, 1.12, 1.1);                                                                                                                      // watch cap
    p.line([[-0.95, -6.5], [0.95, -6.5]], 0.36, '#494b44');
  },
};
// one figure as a sprite with its own shadow, thrown the way the lamp throws the rest
function crewStamp(name, px, o = {}) {
  const U = 1 / px, w = Math.ceil(11 * U), h = Math.ceil(12.5 * U), ax = Math.round(5.5 * U), ay = Math.round(10.5 * U), mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const img = mk(), g = img.getContext('2d', { willReadFrequently: true });
  g.setTransform(o.flip ? -U : U, 0, 0, U, ax, ay); CREW_ART[name](new CrewPen(g, px)); g.setTransform(1, 0, 0, 1, 0, 0);
  if (o.dim) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(12,17,27,${o.dim})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  pixelize(g, w, h, { dither: 2, alpha: 120 });
  const sh = mk(), q = sh.getContext('2d'); q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#070907'; q.fillRect(0, 0, w, h);
  return { img, ax, ay, sh };
}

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
  S.pilot = crewStamp('pilot', px); S.chief = crewStamp('chief', px, { dim: 0.12 }); S.fuel = crewStamp('fuel', px, { dim: 0.06 });
  S.push = crewStamp('push', px, { dim: 0.2 }); S.arm = crewStamp('arm', px, { flip: true, dim: 0.12 }); S.tea = crewStamp('tea', px, { dim: 0.08 });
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
  const port = jet(17, 6.5), hose = [[29, -9], [29.5, -3], [27, -1.5], [24.5, -2.4], [22.4, -3.2], [21.6, -6.6], [port[0] + 0.9, port[1] - 6.4]];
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
  // people: [sprite, u, v, shadow?]; their shadows go down before anything stands on them
  const sill = jet(-3.4, -14.5), T = [-32, 25.5];
  const crew = { fuel: [port[0] - 0.7, port[1] - 2.6], pilot: [sill[0] - 11.5, sill[1] + 5.5], arm: [T[0] + 6.4, T[1] + 5], push: [T[0] - 7.9, T[1] + 12.4], chief: [19.5, 31.5] };
  for (const n in crew) { const s = S[n]; g.save(); g.globalAlpha = 0.6; g.setTransform(0.72, -0.3, -0.82, -0.44, X(crew[n][0]), Y(crew[n][1])); g.drawImage(s.sh, -s.ax, -s.ay); g.restore(); }
  const man = n => put(S[n], ...crew[n]);
  put(S.bowser, 31, -23); man('fuel');
  put(S.jet, 0, 0);
  put(S.ladder, sill[0], sill[1]); man('pilot');
  put(S.crates, -31, 2); put(S.tea, -28.2, 2.2); put(S.bottle, 13, -31);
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
