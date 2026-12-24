'use strict';
// ---------------------------------------------------------------------------
// The aircraft themselves, built from airframe.js's parts: the Shrikes, the
// Directorate's fighters and bombers, the Republic's other aircraft. The big
// flying bosses are in airbosses.js.
// ---------------------------------------------------------------------------

// a right-hand outline [x, y] mirrored into a closed path (for paint)
const airPoly = (g, pts, col) => { both(s => { polyS(g, pts, s); g.fillStyle = col; g.fill(); }); };
const airLine = (g, pts, col, w = 0.8, twin = true) => { const one = s => { g.beginPath(); g.moveTo(pts[0][0] * s, pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0] * s, p[1]); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }; if (twin) both(one); else one(1); };
// grime: soft streaks trailing back, so big flat panels aren't flat
function airWear(g, w, h, n, seed, a = 0.16) {
  const R = makeRng(seed);
  for (let i = 0; i < n; i++) { g.fillStyle = R() < 0.6 ? `rgba(12,13,11,${a})` : `rgba(214,206,180,${a * 0.7})`; g.fillRect(R.range(-w, w), R.range(-h, h), R.range(0.6, 1.6), R.range(2, 7)); }
}

// ---- the VK-3 Shrike -------------------------------------------------------
const SHRIKE = {
  wing: [[3, -4.6], [27, 11], [28, 18], [22, 19], [3, 14.8]], tail: [[3, 15.2], [14, 24], [14.5, 29], [3, 28]],
  body: [[0.2, -33.4], [1.5, -31], [2.9, -27], [4.2, -22], [5.2, -15], [6, -7], [6.5, 5], [6.4, 20], [5.2, 28.5], [4.6, 29.6]],
  // whose: tip and band colour, roundel dot, an extra spine stripe, canopy
  you: { tip: '#e3b838', edge: '#5e4a12' },
  tinker: { tip: '#8fbf5c', edge: '#2f4a22', spine: '#c75b26' },
  k3: { tip: '#8fc2dc', edge: '#2c444c' },
  k4: { tip: '#f0d25a', edge: '#5c4330', spine: '#5c4330' },
};
function shrikePaint(who) {
  const S = SHRIKE[who];
  return Livery.get('shrike ' + who, 64, 76, g => {
    g.fillStyle = '#b4b5a8'; g.fillRect(-32, -38, 64, 76);
    // darker spine and wing roots, bare metal along the leading edges
    airPoly(g, [[0, -24], [3.6, -8], [9, 2], [12, 14], [7, 30], [0, 30]], '#8d8f84');
    airPoly(g, [[4, -5], [27, 10.6], [27, 12.6], [4, -2.6]], '#d0cebd');
    airLine(g, [[7.4, 13.2], [14.6, 14.3], [21.4, 15.4], [21.4, 19]], 'rgba(40,42,37,0.75)', 0.9);     // flaps, ailerons
    airLine(g, [[14.6, 14.2], [14.6, 17.4]], 'rgba(40,42,37,0.75)', 0.9);
    airLine(g, [[10.6, 1.2], [10.6, 13.6]], 'rgba(60,62,56,0.4)', 0.8);
    airPoly(g, [[20.6, 6.4], [30, 11], [30, 20], [23.4, 19.4]], S.edge); airPoly(g, [[21.8, 7], [30, 11], [30, 20], [24.6, 19.4]], S.tip);
    both(s => { for (const [q, c] of [[3.1, '#24404f'], [1.5, S.tip]]) { g.beginPath(); g.arc(15.2 * s, 9.6, q, 0, TAU); g.fillStyle = c; g.fill(); } });
    airPoly(g, [[12.2, 22], [15, 24], [15, 30], [12.6, 29.4]], S.tip);
    for (const y of [-21.6, -6.4, 3.6, 12.6]) { g.fillStyle = 'rgba(40,42,37,0.5)'; g.fillRect(-7, y, 14, 0.8); }
    g.fillStyle = '#4b4d46'; g.beginPath(); g.moveTo(0, -38); g.lineTo(5, -26.6); g.lineTo(-5, -26.6); g.fill();       // radome
    g.fillStyle = '#383a34'; g.fillRect(-1.7, -26.8, 3.4, 4.4);                                                  // anti-glare
    if (S.spine) { g.fillStyle = S.spine; g.fillRect(-1, -7, 2, 25); }
    g.fillStyle = S.edge; g.fillRect(-7, 18.4, 14, 4); g.fillStyle = S.tip; g.fillRect(-7, 19, 14, 2.8);
    const soot = g.createLinearGradient(0, 22, 0, 31); soot.addColorStop(0, 'rgba(27,29,26,0)'); soot.addColorStop(1, 'rgba(27,29,26,0.65)'); g.fillStyle = soot; g.fillRect(-9, 22, 18, 10);
  }, 8);
}
function shrikeAir(r, who = 'you') {
  const K = airKit(r), paint = shrikePaint(who), skin = { paint, shine: 0.3, gloss: 22 };
  K.wing(SHRIKE.wing, skin, { z: 4.4, dz: -0.6, t: 2.6, fillet: 1.4 });
  K.wing(SHRIKE.tail, skin, { z: 4.3, t: 1.6, fillet: 0.6 });
  // intakes, with a dark mouth
  for (const s of [-1, 1]) r.add((u, v) => (u * s < 4.6 || u * s > 8.4 || v < -7 + (u * s - 5) * 0.8 || v > 9 ? -1 : 7.2 - Math.max(0, v - 1) * 0.2), 14, 0, 0, 0,
    { tone: (u, v) => (v < -4.4 + (Math.abs(u) - 5) * 0.8 ? [20, 21, 19] : paint(u, v)), shine: 0.2 }, { box: [-8.5, -7.5, 8.5, 9.1], z: 6, thick: 3 });
  K.fuse(SHRIKE.body, skin, { z: 3.6, h: 6.2, p: 0.5, spine: [-9, 24, 1.2] });
  K.canopy(-15.6, 3.1, 7.4, { z: 8.2, h: 3, glass: 'blue', frames: [-3.8, 4.6] });
  both(s => K.fin(3.7 * s, 13, 7.6 * s, 26.6, 6.5, { top: ramp('#494b44', '#88867b', '#c3c0b0', '#ebe2c8') }, { z: 7, cant: 0.22 * s, w: 1.7 }));
  both(s => K.nozzle(2.75 * s, 30, 2.4, 4.6, { z: 4.2 }));
  return K;
}

// ---- Gyrfalcon and the Falcons: a Shrike's bones, canards, other paint -------
const ACE_WING = [[3, -5.6], [24, 7], [29, 12], [29, 19], [22, 20], [3, 15]], ACE_TAIL = [[3, 15.4], [14, 24], [15, 30], [3, 28.4]], ACE_CANARD = [[2.6, -23.4], [10, -16.6], [10, -14.2], [2.6, -16]];
const ACE_BODY = [[0.2, -35], [1.5, -32], [3, -28], [4.6, -20], [5.5, -8], [6.6, 5], [6.6, 20], [5.2, 28.5], [4.6, 29.6]];
const ACES = {
  gyr: { hull: '#5d5f58', dark: '#42443e', tip: '#e6ddc4', edge: '#8e2b26', spine: '#c24a3a', mark: '#f0e8d0' },
  falcon: { hull: '#5e605a', dark: '#42443e', tip: '#d2a236', edge: '#33291a', spine: '#d2a236', mark: '#d2a236' },
  lead: { hull: '#666862', dark: '#484a44', tip: '#f0cf56', edge: '#8e2b26', spine: '#c24a3a', mark: '#f0cf56' },
};
function acePaint(who) {
  const S = ACES[who];
  return Livery.get('ace ' + who, 64, 76, g => {
    g.fillStyle = S.hull; g.fillRect(-32, -38, 64, 76);
    airPoly(g, [[0, -26], [4, -8], [10, 3], [13, 14], [7, 30], [0, 30]], S.dark);
    airPoly(g, [[4, -6.4], [24, 6.6], [29, 11.6], [29, 13.6], [23, 8.8], [4, -3.4]], '#85877c');
    airLine(g, [[7, 13.4], [21, 15.6], [21, 20]], 'rgba(8,9,8,0.7)', 0.9);
    airPoly(g, [[21.6, 5], [30, 11.4], [30, 20], [24, 20.4]], S.edge); airPoly(g, [[23, 6], [30, 11.4], [30, 20], [25.4, 20.4]], S.tip);
    airPoly(g, [[13, 3.4], [18.4, 8.4], [13, 7.2], [7.8, 8.4]], S.mark);                 // the wing's chevron
    if (who === 'gyr') airLine(g, [[9, 10.6], [15, 12.6], [12, 13.6], [20, 17.4]], S.spine, 1.8);
    airPoly(g, [[12, 22.4], [15, 24.4], [15, 31], [12.4, 30]], S.tip);
    airPoly(g, [[7.6, -19.4], [10.2, -17], [10.2, -13.8], [8, -14.6]], S.tip);
    for (const y of [-6.4, 4, 13]) { g.fillStyle = 'rgba(8,9,8,0.5)'; g.fillRect(-7, y, 14, 0.8); }
    g.fillStyle = S.edge === '#33291a' ? '#2c2e29' : S.edge; g.beginPath(); g.moveTo(0, -38); g.lineTo(4.6, -28.6); g.lineTo(-4.6, -28.6); g.fill();
    g.fillStyle = S.spine; g.fillRect(-1.3, -28, 2.6, 60);
    const soot = g.createLinearGradient(0, 23, 0, 31); soot.addColorStop(0, 'rgba(10,11,9,0)'); soot.addColorStop(1, 'rgba(10,11,9,0.6)'); g.fillStyle = soot; g.fillRect(-9, 23, 18, 10);
  }, 8);
}
function aceAir(r, who) {
  const K = airKit(r), S = ACES[who], paint = acePaint(who), skin = { paint, shine: 0.34, gloss: 20 }, T = ramp('#1b1d1a', '#494b44', '#88867b');
  K.wing(ACE_WING, skin, { z: 4.4, dz: -0.8, t: 2.6, fillet: 1.4 });
  K.wing(ACE_TAIL, skin, { z: 4.3, t: 1.6 });
  K.wing(ACE_CANARD, skin, { z: 6, t: 1.1 });
  for (const s of [-1, 1]) r.add((u, v) => (u * s < 4.6 || u * s > 8.4 || v < -7 + (u * s - 5) * 0.8 || v > 9 ? -1 : 7.2 - Math.max(0, v - 1) * 0.2), 14, 0, 0, 0, { tone: (u, v) => (v < -4 ? [14, 15, 13] : paint(u, v)) }, { box: [-8.5, -7.5, 8.5, 9.1], z: 6, thick: 3 });
  K.fuse(ACE_BODY, skin, { z: 3.6, h: 6.2, spine: [-9, 24, 1.2] });
  K.canopy(-17, 3.1, 7.4, { z: 8.2, h: 3, glass: 'amber', frames: [-3.8, 4.6] });
  const tip = hexRgb(S.tip);
  both(s => K.fin(3.6 * s, 13, 7.8 * s, 27, 6.5, { top: T, tone: (u, v) => (v > 3.4 ? tip : 0.1) }, { z: 7, cant: 0.22 * s, w: 1.8 }));
  both(s => K.nozzle(2.75 * s, 30, 2.4, 4.6, { z: 4.2 }));
}
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// ---- the Directorate's fighters ---------------------------------------------
// Dart: the little interceptor, a blade of a delta with canards
function dartAir(r, elite) {
  const K = airKit(r), C = airCol(elite), paint = Livery.get('dart' + !!elite, 48, 52, g => {
    g.fillStyle = C.hull; g.fillRect(-24, -26, 48, 52);
    airPoly(g, [[0, -12], [5, -2], [8, 8], [4, 16], [0, 20]], C.hull2);
    airPoly(g, [[3, -4], [19, 11], [19, 13], [3, -1.6]], C.edge);
    airPoly(g, [[12.4, 5], [21, 12], [21, 19], [13.6, 18]], C.mark);
    airLine(g, [[4.4, 11.4], [12.6, 13.4]], C.line, 1);
    g.fillStyle = C.mark; g.beginPath(); g.moveTo(0, -26); g.lineTo(4, -16.4); g.lineTo(-4, -16.4); g.fill();
    if (elite) airPoly(g, [[6, 1.6], [10.6, 5.8], [10.6, 8.4], [6, 4.4]], C.mark);
    g.fillStyle = C.black; g.fillRect(-5, 15, 10, 8); g.fillStyle = C.line; g.fillRect(-5, -2, 10, 0.9);
  }), skin = { paint, shine: 0.3, gloss: 18 };
  K.wing([[2, -4], [19, 12], [19.5, 17], [2, 13.4]], skin, { z: 3.6, dz: -0.5, t: 2, fillet: 1 });
  K.wing([[2, -13.6], [8, -8.6], [8, -6], [2, -6.8]], skin, { z: 5, t: 0.9 });
  K.fuse([[0.2, -23], [1.6, -18], [3, -10], [4, -2], [4.2, 8], [3.6, 17], [2.6, 20]], skin, { z: 3, h: 5, spine: [-4, 20, 1] });
  K.canopy(-10, 2.4, 5.2, { z: 6.6, h: 2.2, glass: C.glass });
  both(s => K.fin(2.4 * s, 9, 5.4 * s, 20, 4.6, { top: elite ? [hexRgb(C.mark2), hexRgb(C.mark)] : ramp('#292b27', '#5c5d55', '#88867b') }, { z: 5.4, cant: 0.24 * s, w: 1.5 }));
  K.nozzle(0, 20.4, 2.5, 3.6, { z: 3 });
}
// Hornet: the twin-boom gunship, straight wing, engines on the booms
function hornetAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#717858', hull2: '#575d44', edge: '#8a9070', dark: '#363b2c' }), paint = Livery.get('hornet' + !!elite, 68, 58, g => {
    g.fillStyle = C.hull; g.fillRect(-34, -29, 68, 58);
    g.fillStyle = C.edge; g.fillRect(-34, -8, 68, 3.4); g.fillStyle = C.hull2; g.fillRect(-34, 1.4, 68, 8);
    airPoly(g, [[22.6, -8], [34, -8], [34, 10], [22.6, 10]], C.mark); airPoly(g, [[18.6, -8], [20.6, -8], [20.6, 10], [18.6, 10]], C.mark);
    for (const x of [7.6, 16.6]) airLine(g, [[x, -8], [x, 9]], C.line, 0.9);
    airPoly(g, [[9, 14], [15.4, 14], [15.4, 16.8], [9, 16.8]], C.mark);
    g.fillStyle = C.mark; g.fillRect(-5, 17, 10, 7); g.fillRect(-6, 5, 12, 2.4);
  }), skin = { paint, shine: 0.24, gloss: 18 };
  K.wing([[0, -7.4], [29, -3.4], [30, 2], [29, 6.4], [0, 8.4]], skin, { z: 4.6, dz: 1, t: 2.6 });
  K.slab(0, 20.2, 28, 5, 6.4, skin, {});                                                 // tailplane between the booms
  both(s => {
    K.pod(12 * s, 3, 4.6, 37, skin, { z: 4, h: 3.6, nose: 0.08, tail: 0.16 });             // booms
    K.pod(12 * s, -8, 6.6, 15, { tone: (u, v) => (v < -5 ? [24, 25, 22] : v < -3.8 ? hexRgb(C.edge) : hexRgb(C.dark)), shine: 0.3 }, { z: 4.6, h: 4.4, nose: 0.16, tail: 0.3 });
    K.fin(12 * s, 14, 12 * s, 23, 5, { top: elite ? [hexRgb(C.mark2), hexRgb(C.mark)] : ramp('#292b27', '#636e40', '#8c935a') }, { z: 6.6, w: 1.7 });
  });
  K.fuse([[0.6, -25], [2.6, -22], [4.4, -16], [5.8, -8], [5.4, 7], [3.4, 13], [1, 14]], skin, { z: 3.4, h: 6.6 });
  K.canopy(-13, 3, 6, { z: 8, h: 2.6, glass: C.glass, frames: [-1.6, 2.4] });
  both(s => K.barrel(2.2 * s, -22, -28, 1.5, 5));
}
// Lancer: heavy interceptor, a long missile under each wing, twin nacelles
function lancerAir(r, elite) {
  const K = airKit(r), C = airCol(elite), paint = Livery.get('lancer' + !!elite, 62, 62, g => {
    g.fillStyle = C.hull; g.fillRect(-31, -31, 62, 62);
    airPoly(g, [[0, -14], [6, -4], [11, 6], [9, 24], [0, 24]], C.hull2); airPoly(g, [[4, -9], [27, 9], [27, 11.4], [4, -6.4]], C.edge);
    airPoly(g, [[20, 3.4], [29, 9.6], [29, 18], [21, 17]], C.mark); airPoly(g, [[7.4, -16], [12, -12.8], [12, -8.6], [7.4, -9.6]], C.mark);
    airLine(g, [[9, 11.4], [20.6, 13.4]], C.line, 1); if (elite) { g.fillStyle = C.mark; g.fillRect(-1.2, -20, 2.4, 40); }
    g.fillStyle = C.mark2; g.beginPath(); g.moveTo(0, -31); g.lineTo(3.6, -21.6); g.lineTo(-3.6, -21.6); g.fill(); g.fillStyle = C.line; g.fillRect(-6, 0, 12, 0.9);
  }), skin = { paint, shine: 0.3, gloss: 18 };
  K.wing([[3, -8], [27, 10], [27.5, 16], [3, 13.4]], skin, { z: 4.2, dz: -0.8, t: 2.4, fillet: 1.2 });
  K.wing([[2, -17.6], [11, -12.2], [11, -9.2], [2, -10]], skin, { z: 5.6, t: 1 });
  both(s => {
    K.pod(6.5 * s, 9.5, 6.4, 27, { tone: (u, v) => (v < -11 ? [20, 21, 19] : Math.abs(v - 2) < 0.6 ? hexRgb(C.black) : hexRgb(C.dark)), shine: 0.34 }, { z: 4, h: 4.6, nose: 0.08, tail: 0.12 });
    K.nozzle(6.5 * s, 23, 2.7, 4, { z: 4 });
    K.missile(16.4 * s, 5.5, 18, 3.4, { z: 6, nose: hexRgb(C.mark) });
    K.fin(5.6 * s, 10, 8.4 * s, 21, 5.4, { top: elite ? [hexRgb(C.mark2), hexRgb(C.mark)] : ramp('#292b27', '#5c5d55', '#88867b') }, { z: 8, cant: 0.2 * s, w: 1.5 });
  });
  K.fuse([[0.2, -29], [1.7, -25], [3.2, -17], [4.4, -8], [4.6, 12], [3.4, 20], [1.6, 22]], skin, { z: 3.6, h: 6 });
  K.canopy(-15, 2.5, 5.8, { z: 7.8, h: 2.4, glass: C.glass, frames: [2.6] });
}
// Sabre: broad clipped wings, a missile on each tip, warm grey
function sabreAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#7a6f61', hull2: '#5a5147', edge: '#988c7a', dark: '#38322b' }), paint = Livery.get('sabre' + !!elite, 62, 64, g => {
    g.fillStyle = C.hull; g.fillRect(-31, -32, 62, 64);
    airPoly(g, [[0, -14], [6, -4], [9, 6], [9, 26], [0, 26]], C.hull2); airPoly(g, [[4, -8], [24, 7], [24, 9.4], [4, -5]], C.edge);
    airPoly(g, [[12, -3], [17.4, 1], [17.4, 16], [12, 16]], C.mark); airLine(g, [[7, 11], [23.4, 12.4]], C.line, 1);
    airPoly(g, [[10, 18], [14, 20.8], [14, 26], [10, 25.4]], C.mark);
    g.fillStyle = C.mark; g.beginPath(); g.moveTo(0, -32); g.lineTo(4, -22.4); g.lineTo(-4, -22.4); g.fill(); g.fillStyle = C.line; g.fillRect(-7, 4, 14, 0.9);
  }), skin = { paint, shine: 0.3, gloss: 18 };
  K.wing([[3, -7], [24, 8], [24, 15], [3, 14.2]], skin, { z: 4.4, dz: -0.4, t: 2.4, fillet: 1.2, tip: 0.6 });
  K.wing([[3, 14.4], [13, 21], [13, 24.8], [3, 24.4]], skin, { z: 4.4, t: 1.4 });
  K.wing([[3, -15.6], [10, -10.6], [10, -8], [3, -9.4]], skin, { z: 5.8, t: 1 });
  both(s => K.missile(25.2 * s, 8.4, 20, 3, { z: 4.4, nose: hexRgb(C.mark), body: [176, 172, 158] }));
  K.fuse([[0.2, -28], [1.6, -24], [3.4, -17], [4.8, -10], [5.6, 0], [6.6, 12], [6.6, 21], [5.2, 25]], skin, { z: 3.6, h: 6 });
  K.canopy(-15, 2.6, 5.8, { z: 7.8, h: 2.5, glass: C.glass, frames: [2.8] });
  both(s => { K.fin(4 * s, 11, 7.8 * s, 23.6, 6, { top: elite ? [hexRgb(C.mark2), hexRgb(C.mark)] : ramp('#2a2622', '#6b645a', '#a09c8d') }, { z: 7, cant: 0.26 * s, w: 1.6 }); K.nozzle(2.9 * s, 25.6, 2.5, 4, { z: 3.8 }); });
}

// ---- helpers for the rest ---------------------------------------------------
const airSkin = (key, w, h, C, draw, o) => Object.assign({ paint: Livery.get(key, w, h, g => { g.fillStyle = C.hull; g.fillRect(-w / 2, -h / 2, w, h); draw(g); }, w > 160 ? 3 : 6), shine: 0.26, gloss: 18 }, o);
const airFin = (elite, C, ...cols) => ({ top: elite ? [hexRgb(C.mark2), hexRgb(C.mark)] : ramp(...(cols.length ? cols : ['#292b27', '#5c5d55', '#88867b'])) });
// an engine pod l long: a black mouth with a bright lip, a dark end
const podMat = (C, l, band) => { const [k, e, d, m] = [C.black, C.edge, C.dark, C.mark].map(hexRgb); return { tone: (u, v) => (v < -l / 2 + 1.7 ? k : v < -l / 2 + 3 ? e : v > l / 2 - 1.5 ? k : band !== undefined && Math.abs(v - band) < 1.1 ? m : d), shine: 0.3 }; };
const airDot = (g, x, y, r, a, b) => both(s => { for (const [q, c] of [[r, a], [r * 0.46, b]]) { g.beginPath(); g.arc(x * s, y, q, 0, TAU); g.fillStyle = c; g.fill(); } });
const pinkGlow = q => (q[0] > 150 && q[2] > q[1] * 1.2 ? 1 : 0), coldGlow = q => (q[2] > 175 && q[2] > q[0] * 1.12 ? 1 : 0);
const AIROLIVE = { hull: '#6c7549', hull2: '#4c5535', edge: '#8c935a', dark: '#363d27' }, OWLGREY = { hull: '#464840', hull2: '#2f312c', edge: '#63645b', dark: '#24261f' };
// the slate-and-yellow Republic, and Wren and Gannet's own schemes
const REPAIR = { hull: '#58757a', hull2: '#3d565d', edge: '#7b958c', dark: '#2c3f4a', mark: '#e3c24e', mark2: '#9c7a22', line: 'rgba(14,22,26,0.55)', black: '#141a1c', glass: 'blue' };

// ---- bombers, gunships, haulers ---------------------------------------------
// Raven: the flying-wing bomber
function ravenAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#4f5049', hull2: '#393b35', edge: '#6a6b61', dark: '#2a2c27' }), P = [[0, -42], [12, -37], [60, 4], [60, 11], [47, 15], [38, 9], [27, 17], [14, 11], [0, 19]];
  const skin = airSkin('raven' + !!elite, 126, 66, C, g => {
    airPoly(g, [[0, -40], [12, -30], [30, -8], [34, 8], [26, 18], [0, 20]], C.hull2);
    airPoly(g, [[11, -38.4], [61, 3], [61, 8.4], [11, -31.6]], C.mark); airLine(g, [[11, -30.8], [59, 9]], C.line, 1);
    airLine(g, [[20, -21], [45, 0.4], [45, 14]], C.line, 0.9); airLine(g, [[38, 8.4], [38, 3], [59, 9]], C.line, 0.9); airLine(g, [[14, 11], [14, 4.4], [27, 10.4], [27, 17]], C.line, 0.9);
    if (elite) { airPoly(g, [[24, 2], [31, 7], [24, 5.6], [17, 7]], C.mark); g.fillStyle = C.mark; g.fillRect(-1.2, -24, 2.4, 40); }
    airWear(g, 58, 30, 40, 5);
  });
  K.wing(P, skin, { z: 3.4, dz: 0.6, t: 5, tip: 0.35, fillet: 1.5, thick: 2.6 });
  K.fuse([[1, -42], [5, -38], [8.6, -30], [10, 0], [7, 14], [3, 19]], skin, { z: 4, h: 7, p: 0.6 });
  for (const [x, y] of [[13.6, -9], [26.4, 0]]) both(s => K.pod(x * s, y, 8.6, 21, podMat(C, 21), { z: 6.4 - x * 0.05, h: 4.4, nose: 0.12, tail: 0.3 }));
  K.canopy(-33, 4.6, 3.8, { z: 8.6, h: 2.2, glass: C.glass, frames: [0.4] });
}
// Hauler: the armoured transport, four propellers and a coloured cargo pack
const HAULER_PROPS = [[-43, -23], [-24, -23], [24, -23], [43, -23]].map(p => [...p, 11]);
function haulerAir(r, elite, cargo) {
  const K = airKit(r), C = airCol(elite, AIROLIVE), col = hexRgb(cargo);
  const skin = airSkin('hauler' + !!elite, 124, 84, C, g => {
    g.fillStyle = C.edge; g.fillRect(-62, -12.6, 124, 3); g.fillStyle = C.hull2; g.fillRect(-62, -2.6, 124, 8);
    both(s => { g.save(); polyS(g, [[14, -12], [20, -12], [20, 4], [14, 4]], s); g.clip(); for (let y = -16; y < 8; y += 4) { g.fillStyle = (y / 4) % 2 ? '#e3c24e' : '#1b1d1a'; g.beginPath(); g.moveTo(12 * s, y + 3); g.lineTo(22 * s, y); g.lineTo(22 * s, y + 4); g.lineTo(12 * s, y + 7); g.fill(); } g.restore(); });
    airPoly(g, [[52, -12], [60, -12], [60, 4], [52, 4]], C.mark);
    for (const x of [33, 50]) airLine(g, [[x, -12], [x, 3]], C.line, 0.9);
    airPoly(g, [[14, 28], [22, 28], [22, 37], [14, 37]], C.mark);
    for (const y of [-24, -14, 20, 28]) { g.fillStyle = C.line; g.fillRect(-12, y, 24, 0.9); }
    g.fillStyle = C.mark; g.fillRect(-13, 21, 26, 3); airWear(g, 56, 36, 36, 9);
  });
  K.fuse([[2, -38], [7, -34], [11.5, -22], [12.6, 0], [12.5, 16], [10, 28], [5, 37], [2, 38]], skin, { z: 1.4, h: 11, p: 0.42 });
  K.wing([[4, -12.4], [58, -9], [58, 1], [4, 4]], skin, { z: 9, dz: 1, t: 3, tip: 0.6, thick: 2 });
  K.wing([[2, 27.6], [20, 30], [20, 36], [2, 35.4]], skin, { z: 9.6, t: 1.4 });
  for (const [x] of HAULER_PROPS) { K.pod(x, -8, 8.4, 27, podMat(C, 27, 6), { z: 8.6, h: 5.4, nose: 0.2, tail: 0.3 }); K.disc(x, -22.6, 2, 11.5, { tone: () => [46, 47, 42] }, { dome: 1.4 }); }
  // the pack on its back
  r.add((u, v) => (Math.abs(u) > 7.6 || Math.abs(v) > 12.6 ? -1 : 14.6 - Math.max(0, Math.abs(u) - 6.2) * 1.1), 16, 0, 4, 0, { tone: (u, v) => (Math.abs(Math.abs(v) - 8) < 2.1 ? col : Math.abs(u) < 1.6 && Math.abs(v) < 3.2 ? [235, 226, 200] : [104, 106, 96]), wall: ramp('#292b27', '#494b44') }, { z: 13, thick: 4 });
  K.fin(0, 22, 0, 37, 8, airFin(elite, C, '#344126', '#636e40', '#a3a46c'), { z: 9, w: 2 });
  K.canopy(-30.6, 6, 4.4, { z: 9, h: 2.4, glass: 'blue', frames: [1.8] });
}
// Vulture: the ground-attack twin
function vultureAir(r, elite) {
  const K = airKit(r), C = airCol(elite, AIROLIVE), skin = airSkin('vulture' + !!elite, 76, 70, C, g => {
    airPoly(g, [[0, -10], [8, -6], [14, 4], [12, 14], [0, 24]], C.hull2); airPoly(g, [[7, -7.6], [35, 9], [35, 11.6], [7, -4.4]], C.edge);
    airPoly(g, [[25, 3], [36, 9.4], [36, 18], [25, 18]], C.mark); airLine(g, [[10, 9.4], [25, 13.6], [25, 18]], C.line, 1); airPoly(g, [[13, 22], [18, 25], [18, 32], [13, 31]], C.mark);
    g.fillStyle = C.mark; g.fillRect(-7, 4, 14, 2.6); g.fillRect(-7, -27, 14, 2.4); if (elite) g.fillRect(-1.1, 6, 2.2, 24);
    airWear(g, 32, 30, 22, 13);
  });
  K.wing([[5, -7.6], [34, 10], [34, 16], [26, 17], [5, 12.6]], skin, { z: 4, dz: 1.4, t: 2.8, fillet: 1 });
  K.wing([[3, 17], [17, 25.4], [17, 31], [3, 29.4]], skin, { z: 5, t: 1.4 });
  K.fuse([[1.2, -31], [4, -25], [5.6, -16], [6.2, -6], [6.2, 18], [5, 28], [2.6, 31.6]], skin, { z: 3, h: 6.8, spine: [-8, 28, 0.8] });
  both(s => {
    K.pod(12 * s, 0.6, 9.6, 34, podMat(C, 34, 8), { z: 4.6, h: 6, nose: 0.1, tail: 0.22 }); K.nozzle(12 * s, 17.6, 3, 3.6, { z: 5 });
    K.fin(14.6 * s, 20, 15.6 * s, 31, 5.4, airFin(elite, C, '#344126', '#636e40', '#8c935a'), { z: 6, cant: 0.1 * s, w: 1.7 });
    K.barrel(2.6 * s, -27, -34, 1.8, 4.6); K.missile(21 * s, 7, 13, 2.8, { z: 6.4, nose: hexRgb(C.mark) }); K.missile(27.4 * s, 10.6, 13, 2.8, { z: 7, nose: hexRgb(C.mark) });
  });
  K.canopy(-17.6, 3.2, 6.4, { z: 7.6, h: 2.8, glass: C.glass, frames: [-1.2, 3] });
}
// Owl: the night fighter, antlers on its nose and two eyes for a canopy
function owlAir(r, elite) {
  const K = airKit(r), C = airCol(elite, OWLGREY), skin = airSkin('owl' + !!elite, 66, 74, C, g => {
    airPoly(g, [[5, -8], [30, 6], [30, 8.6], [5, -5]], C.edge); airPoly(g, [[22, 0], [32, 6], [32, 15], [22, 15]], C.mark); airLine(g, [[7, 7.4], [22, 10.4]], C.line, 1);
    airPoly(g, [[9.4, 20], [14, 22], [14, 30], [9.4, 29]], C.mark); g.fillStyle = C.mark; g.fillRect(-6, 7, 12, 3); g.fillStyle = C.line; g.fillRect(-6, -4, 12, 0.9);
    g.fillStyle = 'rgba(180,176,160,0.22)'; for (const [x, y] of [[-14, 5], [16, 3], [-3, 0], [2, 14], [20, 9], [-22, 9], [8, 0], [-9, 9]]) g.fillRect(x, y, 3.4, 2.2);
  });
  K.wing([[3, -7.4], [29, 7], [30, 13], [22, 14], [3, 10.6]], skin, { z: 4, dz: 0.8, t: 2.6, fillet: 1 });
  K.wing([[2, 18], [13, 23.6], [13, 28], [2, 27.4]], skin, { z: 4.6, t: 1.3 });
  K.fuse([[3, -27.4], [4.6, -24], [5.4, -16], [5.8, -6], [5.8, 18], [4, 27], [2, 29.6]], skin, { z: 3, h: 6.4, spine: [-4, 27, 0.8] });
  both(s => {
    K.pod(12 * s, 2.4, 7.4, 23, podMat(C, 23), { z: 4.4, h: 4.8, nose: 0.1, tail: 0.25 }); K.nozzle(12 * s, 14, 2.4, 3, { z: 4.8 });
    for (const [x, l] of [[2.4, 9], [5, 5.6]]) { K.barrel(x * s, -25, -25 - l, 1.1, 6.4); K.slab(x * s, -25 - l, 4, 1.1, 6.6, { tone: () => [170, 166, 150] }, { thick: 1 }); }
    K.canopy(-13.4, 2.3, 3.9, { x: 2.5 * s, z: 7.4, h: 2.4, glass: elite ? 'amber' : 'blue' });
  });
  K.disc(0, -24, 4, 6.6, { tone: () => [112, 112, 102] }, { dome: 2 });
  K.fin(0, 16, 0, 28.6, 6, airFin(elite, C, '#24261f', '#494b44', '#717068'), { z: 7, w: 1.7 });
}
// Mite: a throwaway delta with a fan in its middle
function miteAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#66675c', hull2: '#4a4b43' }), skin = airSkin('mite' + !!elite, 26, 24, C, g => { airPoly(g, [[6.4, 0], [12, 6], [12, 10], [6.4, 9]], C.mark); airPoly(g, [[2, -6], [10.4, 5], [10.4, 6.4], [2, -3.6]], C.edge); });
  K.wing([[0, -10], [3, -4], [10, 6], [9.4, 8.4], [3, 6.4], [0, 8.4]], skin, { z: 3, t: 2.6, tip: 0.5 });
  K.disc(0, 1.2, 3.7, 6.2, { tone: (u, v) => (Math.hypot(u, v) > 2.5 ? hexRgb(C.edge) : [20, 21, 19]) }, {});
  K.disc(0, -6.4, 1.6, 6, { tone: () => [226, 108, 146], glow: 1 }, { dome: 1 });
}
// Kite: Aurora's test-range fighter, laser light along its leading edges
function kiteAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#4c5d65', hull2: '#333f45', edge: '#6f838b', dark: '#232c30', glass: 'blue' }), P = [[0, -24], [3, -18], [25, 14], [25, 17.5], [13, 15.5], [8, 19.5], [0, 18.5]];
  const skin = airSkin('kite' + !!elite, 54, 66, C, g => {
    airPoly(g, [[0, -10], [9, 4], [9, 20], [0, 20]], C.hull2); airPoly(g, [[18, 2], [27, 14], [27, 20], [19.4, 17]], C.mark);
    airLine(g, [[4.6, -14], [22.6, 11.4]], '#e0719c', 2.4); airLine(g, [[9, 11], [22, 14.8]], C.line, 1); if (elite) g.fillStyle = C.mark, g.fillRect(-1.2, -4, 2.4, 22);
  }, { lum: pinkGlow });
  K.wing(P, skin, { z: 3.6, t: 3, tip: 0.4 });
  K.fuse([[0.4, -26], [2.4, -18], [3.8, -6], [3.8, 12], [2.6, 19]], skin, { z: 4, h: 4.6 });
  both(s => r.add((u, v) => (u * s < 3.4 || u * s > 7.2 || v < -4 + (u * s - 3.4) * 1.2 || v > 8 ? -1 : 6.8), 12, 0, 0, 0, { tone: (u, v) => (v < -1.6 + (Math.abs(u) - 3.4) * 1.2 ? [16, 18, 19] : [44, 54, 59]) }, { z: 6, thick: 1.6 }));
  K.canopy(-12, 2.2, 5, { z: 7, h: 2, glass: C.glass });
  K.barrel(0, -20, -30, 3, 4.6); K.disc(0, -30.6, 1.7, 5, { tone: () => [240, 138, 176], glow: 1 }, { dome: 0.8 });
  K.disc(0, 19.4, 2.2, 5, { tone: () => [240, 138, 176], glow: 1 }, {});
}
// Fury: nobody aboard; swept blades and a lens for a nose
function furyAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#54505f', hull2: '#393643', edge: '#777086', dark: '#25232b' }), skin = airSkin('fury' + !!elite, 66, 66, C, g => {
    airPoly(g, [[5, -14], [29, 1], [29, 3.4], [5, -10.6]], C.edge); airPoly(g, [[20, -4], [30, 2], [30, 9], [20, 9]], C.mark); airLine(g, [[7, 4.6], [20, 5.6]], C.line, 1);
    g.fillStyle = elite ? C.mark : '#9a7aa6'; g.fillRect(-1.2, -14, 2.4, 30); airPoly(g, [[7, 15], [12, 18], [12, 23], [7, 22]], C.mark);
  });
  K.wing([[3, -15.4], [28, 2], [28, 7], [12, 8.4], [3, 8]], skin, { z: 4.4, dz: -1, t: 2.4, fillet: 1.2 });
  K.fuse([[0.6, -28], [3.2, -22], [6, -10], [6.2, 8], [4.4, 18]], skin, { z: 3.6, h: 5.8, spine: [-8, 18, 1] });
  both(s => { K.pod(7 * s, 8, 6.4, 20, podMat(C, 20), { z: 4.4, h: 4.2, nose: 0.1 }); K.nozzle(7 * s, 17.4, 2.5, 3.4, { z: 4.4 }); K.fin(7.4 * s, 8, 10.6 * s, 20, 5, airFin(elite, C, '#25232b', '#54505f', '#8a8298'), { z: 7, cant: 0.3 * s, w: 1.6 }); });
  K.disc(0, -22, 3.4, 7, { tone: (u, v) => (Math.hypot(u, v) > 2.2 ? [30, 28, 34] : [240, 128, 164]), glow: 0.8, shine: 0.6 }, { dome: 1.6 });
}
// Ghost: flat facets, no curves
function ghostAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#322f3b', hull2: '#201e26', edge: '#5d5669', dark: '#1b191f' }), P = [[0, -24], [7, -8], [22, 8], [21, 12], [8, 9], [9, 18], [0, 16]];
  const skin = airSkin('ghost' + !!elite, 48, 50, C, g => { airPoly(g, [[7, -8], [22, 8], [12, 6]], C.edge); if (elite) { airPoly(g, [[15, 0.6], [23, 8], [22, 13], [15.6, 10.6]], C.mark); airPoly(g, [[5, 11], [9.4, 18.4], [5, 18]], C.mark); } else airPoly(g, [[19, 4.6], [23, 8], [22, 13], [19, 11.6]], C.mark); g.fillStyle = C.mark; g.fillRect(-1.1, 2, 2.2, 7); }, { shine: 0.05, gloss: 9 });
  r.add((u, v) => { const a = Math.abs(u), e = K.span(P, a); if (!e || v < e[0] || v > e[1]) return -1; return 3 + Math.min(1.1 + (v - e[0]) * 0.42, 1.1 + (e[1] - v) * 0.5, 7.4 - a * 0.52, 3.8 - a * 0.06 + (a < 8 ? (8 - a) * 0.42 : 0)); }, 27, 0, 0, 0, skin, { z: 5, thick: 1.8 });
  both(s => K.fin(4.6 * s, 7, 8.4 * s, 17.4, 4.6, airFin(elite, C, '#232029', '#4b4656', '#7c7490'), { z: 5, cant: 0.4 * s, w: 1.4 }));
  r.add((u, v) => (v < -8 || v > 5 || Math.abs(u) > (v + 8) * 0.32 ? -1 : 9 - Math.abs(u) * 0.6), 10, 0, -8, 0, { tone: () => (elite ? [214, 128, 52] : [122, 108, 142]), shine: 0.6, gloss: 14 }, { z: 9, thick: 0.8 });
}
// Drover: a fat carrier, the drone hatch glowing down its middle
function droverAir(r, elite) {
  const K = airKit(r), C = airCol(elite), skin = airSkin('drover' + !!elite, 94, 64, C, g => {
    airPoly(g, [[8, -3], [45, 5], [45, 7.4], [8, 0.4]], C.edge); airPoly(g, [[33, 2], [46, 5], [46, 14], [33, 14]], C.mark); airLine(g, [[23, 2], [23, 13]], C.line, 1);
    g.fillStyle = C.hull2; g.fillRect(-13, -4, 26, 26); g.fillStyle = C.mark; g.fillRect(-13, 20, 26, 3); airWear(g, 42, 26, 26, 21);
  });
  K.fuse([[2, -30], [8, -22], [12, -4], [12.4, 18], [8, 26], [2, 28.6]], skin, { z: 2, h: 10, p: 0.42 });
  K.wing([[6, -3], [44, 6], [44, 13], [6, 12.6]], skin, { z: 8, dz: 0.6, t: 2.8 });
  both(s => { K.pod(24 * s, 3, 8.4, 19, podMat(C, 19), { z: 7, h: 5, nose: 0.12, tail: 0.28 }); K.nozzle(24 * s, 12.4, 2.6, 3, { z: 7.4 }); K.wing([[4, 20.6], [14, 28], [14, 31], [4, 30]], skin, { z: 8, t: 1.2, side: s }); K.fin(5 * s, 17, 9 * s, 29, 6, airFin(elite, C), { z: 9, cant: 0.3 * s, w: 1.7 }); });
  r.add((u, v) => (Math.abs(u) > 6 || Math.abs(v) > 9.4 ? -1 : 12), 12, 0, 7, 0, { tone: (u, v) => (Math.abs(u) < 3.4 && Math.abs(((v + 60) % 6) - 3) < 1.3 ? [240, 122, 160] : [36, 37, 33]), glow: 0.5 }, { z: 12, thick: 1 });
  K.canopy(-20.6, 3.8, 4.8, { z: 9.4, h: 2.4, glass: elite ? 'amber' : 'blue', frames: [1.4] });
}
// Picket: the radar plane; its dome turns, drawn on top
function picketAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#5c5d55', hull2: '#464842' }), skin = airSkin('picket' + !!elite, 118, 78, C, g => {
    g.fillStyle = C.edge; g.fillRect(-60, -9, 120, 3); g.fillStyle = C.hull2; g.fillRect(-60, 0, 120, 8); airPoly(g, [[41, -9], [58, -9], [58, 8], [41, 8]], C.mark);
    for (const x of [14, 34]) airLine(g, [[x, -8], [x, 5]], C.line, 0.9); airPoly(g, [[14, 25], [22, 25], [22, 37], [14, 37]], C.mark); g.fillStyle = C.mark; g.fillRect(-7, 18, 14, 3); airWear(g, 54, 34, 26, 31);
  });
  K.wing([[0, -9], [54, -6], [56, 0], [54, 4], [0, 6.6]], skin, { z: 5.4, dz: 1.4, t: 3 });
  K.wing([[0, 25.4], [20, 29.6], [20, 35], [0, 34.6]], skin, { z: 5.4, t: 1.4 });
  K.fuse([[1.4, -36], [5, -31], [6.6, -20], [6.6, 0], [5.4, 26], [3, 36]], skin, { z: 3, h: 7.4 });
  both(s => { K.pod(24 * s, -5, 9.6, 24, podMat(C, 24, 5), { z: 5.4, h: 5.6, nose: 0.12, tail: 0.3 }); K.fin(16 * s, 26, 18 * s, 36, 5.4, airFin(elite, C), { z: 6.4, w: 1.7 }); });
  K.canopy(-28.6, 3.6, 4.6, { z: 8, h: 2, glass: elite ? 'amber' : 'blue', frames: [1] });
}
function domeAir(r, elite) {
  const K = airKit(r), C = airCol(elite), m = hexRgb(C.mark);
  r.add((u, v) => { const q = Math.hypot(u, v) / 21; return q > 1 ? -1 : 12 + 3.4 * Math.pow(1 - q * q, 0.6); }, 22, 0, 0, 0, { tone: (u, v) => (Math.hypot(u, v) < 4 ? [44, 46, 41] : Math.abs(v) < 3.8 ? (Math.abs(u) > 7 && Math.abs(u) < 18 ? m : [58, 60, 54]) : Math.abs(Math.hypot(u, v) - 14) < 0.7 ? [92, 92, 84] : [124, 122, 111]), shine: 0.24, gloss: 12, wall: ramp('#292b27', '#494b44') }, { z: 14, thick: 4 });
}
// Spark: a stub-winged rocket, mostly motor
function sparkAir(r, elite) {
  const K = airKit(r), C = airCol(elite, { hull: '#716f63', hull2: '#525148', edge: '#a09c8d' }), skin = airSkin('spark' + !!elite, 36, 46, C, g => { g.fillStyle = C.mark; g.fillRect(-6, 3, 12, 3); g.fillRect(-6, -22, 12, 7); airPoly(g, [[11, 3], [18, 6], [18, 14], [11, 14]], elite ? C.mark : '#c4aa74'); airPoly(g, [[3, -3], [17, 7.4], [17, 9], [3, -0.6]], C.edge); });
  K.wing([[2, -4], [16, 8], [16, 12], [2, 12.4]], skin, { z: 3.6, t: 1.8 });
  K.fuse([[0.3, -21], [2.6, -17], [4.8, -8], [5.2, 2], [4.2, 15]], skin, { z: 2.6, h: 6 });
  K.canopy(-9.6, 2.4, 4, { z: 7, h: 1.8, glass: C.glass });
  K.fin(0, 6, 0, 15.6, 5, airFin(elite, C), { z: 7, w: 1.6 }); K.nozzle(0, 16.4, 3.4, 3.6, { z: 2.8 });
}
// ---- the heavy gunships (Thunderhead's escorts, Cloudbreak's blue ones) -------
const THUNDER_BODY = [[2, -56], [6, -51], [9, -40], [9.4, -26], [8.4, 30], [6, 48], [2, 57]];
function thunderAir(r, elite, gun) {
  const K = airKit(r), C = airCol(elite, gun ? { hull: '#5d6b72', hull2: '#434f56', edge: '#82929a', dark: '#2b3338' } : AIROLIVE), skin = airSkin((gun ? 'cbgun' : 'thunder') + !!elite, 164, 120, C, g => {
    airPoly(g, [[0, -15], [78, -1], [78, 2.4], [0, -10]], C.edge); airPoly(g, [[0, 5], [79, 6], [79, 13], [0, 18]], C.hull2);
    airPoly(g, [[58, -5], [80, -1], [80, 13], [58, 14]], C.mark); airPoly(g, [[63.6, -4], [66.4, -4], [66.4, 13], [63.6, 13]], gun ? '#d3cbb4' : C.hull2);
    for (const x of [34, 56]) airLine(g, [[x, -8], [x, 14]], C.line, 1); airPoly(g, [[21, 40], [32, 42], [32, 53], [21, 53]], C.mark);
    g.fillStyle = C.mark; g.fillRect(-11, 19, 22, 4); if (gun) { g.fillStyle = '#d3cbb4'; g.fillRect(-11, 36, 22, 4); } if (elite) { g.fillStyle = C.mark; g.fillRect(-1.3, -34, 2.6, 52); }
    for (const y of [-34, -16, 8, 30]) { g.fillStyle = C.line; g.fillRect(-11, y, 22, 0.9); } airWear(g, 74, 52, 54, 17);
  });
  K.wing([[0, -15.4], [76, 0], [78, 6], [76, 11], [0, 17]], skin, { z: 5.4, dz: 1.4, t: 4.4, tip: 0.4, thick: 2.4 });
  K.wing([[0, 37], [30, 44], [30, 51], [0, 51]], skin, { z: 6, t: 2 });
  for (const x of TH_ENG) both(s => { const y = -12 + x * 0.16; K.pod(x * s, y + 3, 11, 29, podMat(C, 29, 8), { z: 5.4, h: 6.4, nose: 0.12, tail: 0.28 }); K.nozzle(x * s, y + 17, 3, 3.4, { z: 6 }); });
  K.fuse(THUNDER_BODY, skin, { z: 2.6, h: 10.4 });
  K.fin(0, 28, 0, 52, 9, airFin(elite, C, C.dark, C.hull, C.edge), { z: 10, w: 2.2 });
  K.canopy(-47, 5.4, 6.8, { z: 8, h: 3, glass: elite ? 'amber' : 'blue', frames: [-2.2, 2.4] });
  const T = [[0, -4, 5.4], ...(gun ? [[0, -34, 4.6], [0, 13, 5], [-9, 27, 3.6], [9, 27, 3.6]] : [])];
  for (const [x, y, q] of T) { both(s => K.barrel(x + 1.3 * s, y - q * 0.4, y - q - 6, 1.3, 15.4)); K.disc(x, y, q, 13, { tone: (u, v) => (Math.hypot(u, v) < 1.4 ? hexRgb(C.mark) : hexRgb(C.edge)), shine: 0.3 }, { dome: 2.6, thick: 3 }); }
  K.canopy(52.6, 3.8, 3.8, { z: 8, h: 2.6, glass: 'dark' });
}

// ---- the Republic's other aircraft --------------------------------------------
// Wren: the trainer, yellow tips and tanks
function wrenAir(r) {
  const C = { hull: '#a8a690', hull2: '#8b8a77', edge: '#cbc8b2', dark: '#5c5d55', black: '#1b1d1a', mark: '#e0b83e', mark2: '#9c7a22', line: 'rgba(40,42,37,0.6)' }, K = airKit(r);
  const skin = airSkin('wren', 50, 52, C, g => { g.fillStyle = C.edge; g.fillRect(-25, -3, 50, 2); airPoly(g, [[14.6, -3], [25, -3], [25, 8], [14.6, 8]], C.mark); airPoly(g, [[6.4, 16], [11, 16], [11, 22], [6.4, 22]], C.mark); airDot(g, 11, 2.6, 2.6, '#24404f', '#e0b83e'); g.fillStyle = C.mark; g.fillRect(-5, -25, 10, 7.6); g.fillRect(-5, 10, 10, 2.6); airLine(g, [[4, 4.6], [14, 4.2]], C.line, 0.9); });
  both(s => K.pod(11 * s, -1.6, 3.6, 11, { tone: (u, v) => (v < -3.4 ? [206, 98, 44] : [84, 85, 77]) }, { z: 2.4, h: 2 }));
  K.wing([[2, -3], [20, -0.8], [20, 5.6], [2, 8]], skin, { z: 4.4, dz: 0.6, t: 2 });
  both(s => K.pod(21 * s, 2.4, 4, 14, { tone: () => hexRgb(C.mark), shine: 0.4 }, { z: 4.2, h: 2.4, nose: 0.4, tail: 0.4 }));
  K.fuse([[0.4, -23], [2.3, -19.5], [3.6, -12], [4, 0], [3.4, 12], [2, 21.6]], skin, { z: 2.8, h: 5.4 });
  K.fin(0, 11, 0, 21.4, 5, { top: ramp('#5c5d55', '#a09c8d', '#ebe2c8') }, { z: 6.4, w: 1.5 }); K.wing([[0, 16.4], [9.5, 18], [9.5, 21], [0, 21.2]], skin, { z: 10, t: 1 });
  K.canopy(-8.4, 2.3, 7, { z: 7, h: 2, glass: 'blue', frames: [0] }); K.nozzle(0, 21.8, 1.8, 2.4, { z: 3.4 });
}
// Gannet: the stout old fighter; band: whose it is
function gannetAir(r, who, band) {
  const C = { hull: '#6d7350', hull2: '#4f5539', edge: '#8c926a', dark: '#3a4029', black: '#121310', mark: band, mark2: band, line: 'rgba(18,19,16,0.6)' }, K = airKit(r);
  const skin = airSkin('gannet' + who, 58, 58, C, g => { airPoly(g, [[4, -7], [25, -3.6], [25, -1.4], [4, -4]], C.edge); airPoly(g, [[4, 3], [25, 2.4], [25, 9], [4, 9]], C.hull2); airPoly(g, [[17.4, -5], [26, -4], [26, 8], [17.4, 8]], C.mark); airDot(g, 12.4, 1.6, 3, '#24404f', '#e0b83e'); g.fillStyle = C.mark; g.fillRect(-7, 6.4, 14, 4.4); g.fillRect(-7, -22, 14, 2.6); airPoly(g, [[8, 16], [13, 18], [13, 24], [8, 24]], C.mark); });
  K.wing([[3, -7], [23, -3], [23.5, 4.5], [3, 7.6]], skin, { z: 4, dz: 0.4, t: 2.4, fillet: 0.8 });
  both(s => K.pod(24.4 * s, 0.6, 5, 15.4, { tone: (u, v) => (Math.abs(v) > 5 ? hexRgb(C.mark) : hexRgb(C.edge)), shine: 0.36 }, { z: 3.6, h: 3, nose: 0.4, tail: 0.4 }));
  K.wing([[1.6, 16.4], [11.5, 18.8], [11.5, 22.6], [1.6, 22.8]], skin, { z: 5, t: 1.2 });
  K.fuse([[3, -25], [4.4, -23.4], [5.9, -16], [6.4, -4], [5.8, 10], [4.2, 20], [2.6, 24.6]], skin, { z: 2.4, h: 7.4 });
  K.disc(0, -24, 2.8, 5.6, { tone: () => [18, 19, 16] }, {});
  K.fin(0, 12, 0, 24.4, 6, { top: ramp('#33382a', '#6b7046', '#a3a46c') }, { z: 7.4, w: 1.8 }); K.canopy(-11, 3, 5.8, { z: 8, h: 2.6, glass: 'blue', frames: [-1.4, 2.4] }); K.nozzle(0, 24.4, 2.5, 3, { z: 3.4 });
}
const RTRANS_PROPS = [[-26, -20, 12], [26, -20, 12]];
function rtransportAir(r) {
  const C = REPAIR, K = airKit(r), skin = airSkin('rtransport', 114, 82, C, g => {
    g.fillStyle = C.edge; g.fillRect(-57, -9, 114, 3); g.fillStyle = C.hull2; g.fillRect(-57, 0, 114, 7); airPoly(g, [[39, -9], [47, -9], [47, 6], [39, 6]], C.mark); airDot(g, 34, -1.4, 3.6, '#24404f', '#e0b83e');
    airPoly(g, [[11, 27], [19, 27], [19, 36], [11, 36]], C.mark); g.fillStyle = C.mark; g.fillRect(-10, 13.4, 20, 3.4); for (const y of [-22, -12, 4]) { g.fillStyle = C.line; g.fillRect(-10, y, 20, 0.9); } airWear(g, 52, 36, 24, 41);
  });
  K.fuse([[1.6, -36], [5.5, -32], [8.6, -20], [9.2, 0], [9, 18], [6, 30], [2, 38]], skin, { z: 1.6, h: 10, p: 0.45 });
  K.wing([[3, -8.6], [52, -5], [54, 2], [3, 5.4]], skin, { z: 8.4, dz: 1, t: 2.8 }); K.wing([[1, 27.4], [18, 30], [18, 35], [1, 34.6]], skin, { z: 8, t: 1.4 });
  for (const [x, y] of RTRANS_PROPS) { K.pod(x, -6, 9.4, 27, podMat(C, 27, 7), { z: 7.6, h: 5.6, nose: 0.2, tail: 0.3 }); K.disc(x, y + 0.6, 2.2, 11, { tone: () => [58, 60, 56] }, { dome: 1.4 }); }
  K.fin(0, 22, 0, 37, 8, { top: ramp('#2c444c', '#58757a', '#9fb2a6') }, { z: 8, w: 1.9 }); K.canopy(-29.6, 4.8, 4.2, { z: 8.4, h: 2.2, glass: 'blue', frames: [1.6] });
}
// the Republic's bomber: four jets under a long straight wing
function rbomberAir(r) {
  const C = Object.assign({}, REPAIR, { hull: '#7a8064', hull2: '#5a6049', edge: '#9ba083', dark: '#454a38' }), K = airKit(r), skin = airSkin('rbomber', 110, 76, C, g => {
    airPoly(g, [[3, -7], [52, 1.4], [52, 3.8], [3, -4]], C.edge); airPoly(g, [[3, 4], [52, 5], [52, 9], [3, 11]], C.hull2); airDot(g, 37, 4.2, 4, '#24404f', '#e0b83e'); airPoly(g, [[44, -1], [52, 0], [52, 9], [44, 9]], C.mark);
    for (const x of [20, 32]) airLine(g, [[x, -3], [x, 9]], C.line, 0.9); g.fillStyle = C.mark; g.fillRect(-6, 13, 12, 3); airPoly(g, [[13, 27], [19, 27], [19, 35], [13, 35]], C.mark); airWear(g, 48, 32, 24, 43);
  });
  K.wing([[3, -7], [50, 2], [50, 7], [3, 9.6]], skin, { z: 5, dz: 1, t: 2.6 }); K.wing([[2, 25.4], [18, 30], [18, 33], [2, 33.4]], skin, { z: 5, t: 1.3 });
  for (const x of [13, 27]) both(s => K.pod(x * s, -3.6 + x * 0.05, 6.4, 19, podMat(C, 19), { z: 4, h: 4.4, nose: 0.12, tail: 0.28 }));
  K.fuse([[1.4, -32], [3.8, -29], [5, -20], [5.2, 10], [3.8, 26], [2, 34]], skin, { z: 2.6, h: 7 }); K.fin(0, 20, 0, 34, 7, { top: ramp('#454a38', '#7a8064', '#c3c0a0') }, { z: 7, w: 1.8 }); K.canopy(-26.6, 3.2, 5, { z: 7.4, h: 2.2, glass: 'blue', frames: [-0.6, 2.2] });
}
function droneAir(r) {
  const C = { hull: '#8b897d', edge: '#b5b2a2', mark: '#d9ae36' }, K = airKit(r), skin = airSkin('drone', 28, 24, C, g => { airPoly(g, [[7, 2], [12, 3], [12, 9], [7, 8]], C.mark); airPoly(g, [[2, -5], [11, 4], [11, 5.4], [2, -2.6]], C.edge); });
  K.wing([[0, -10], [3.3, -2.2], [11, 4.4], [11, 7.2], [2.8, 6], [0, 8.8]], skin, { z: 3, t: 2.6, tip: 0.5 }); K.disc(0, -4, 1.8, 6, { tone: () => [120, 190, 220], glow: 0.7 }, { dome: 1 });
}
// the rescue helicopter (its rotors are drawn turning, on top)
function rheliAir(r) {
  const K = airKit(r), q = 0.78, white = [212, 206, 188], skin = airSkin('rheli', 34, 90, { hull: '#d3cbb4' }, g => {
    g.scale(q, q); g.fillStyle = '#e3c24e'; g.fillRect(-14, 11, 28, 4); g.fillRect(-5, 29, 10, 5); g.fillStyle = '#a09c8d'; g.fillRect(-5, 34, 10, 20);
    both(s => { g.fillStyle = '#c23c30'; g.fillRect(s * 8.6 - 1.2, -4.6, 2.4, 8); g.fillRect(s * 8.6 - 3.8, -1.8, 7.6, 2.4); });
  }), S = p => p.map(([x, y]) => [x * q, y * q]);
  both(s => { K.barrel(13.6 * q * s, 12 * q, -22 * q, 2, 0.4); for (const y of [-12, 4]) K.slab(10 * q * s, y * q, 7 * q, 1.2, 1.6, { tone: () => [44, 46, 41] }); });
  K.wing(S([[0, 45], [11, 46], [11, 51], [0, 51]]), skin, { z: 6, t: 1.2 });
  K.fuse(S([[3.6, 4], [3.4, 30], [2.2, 52]]), skin, { z: 5, h: 3.6 });
  K.fuse(S([[3, -30], [9, -25], [13, -14], [13.6, -4], [12, 10], [5, 18]]), skin, { z: 2, h: 9, p: 0.45 });
  K.fin(0, 41 * q, 0, 53 * q, 5, { top: [white, white] }, { z: 7, w: 1.6 });
  r.add((u, v) => (Math.abs(u) > 4.6 || Math.abs(v) > 8 ? -1 : 12.4 - (Math.abs(u) > 3.4 ? 0.8 : 0)), 10, 0, 1, 0, { tone: (u, v) => (v > 4.6 && Math.abs(Math.abs(u) - 2) < 1.2 ? [22, 23, 21] : [104, 105, 96]) }, { z: 12, thick: 2 });
  K.canopy(-21 * q, 9 * q, 7.4 * q, { z: 6.4, h: 3.4, glass: 'blue', frames: [2.6] });
}

// ---- the Aurora Mk1 and Mk2: Gyrfalcon's prototypes ----------------------------
function mkAir(r, two) {
  const K = airKit(r), C = two ? { hull: '#4b5057', hull2: '#33373d', edge: '#6d747d', dark: '#23262a' } : { hull: '#50534b', hull2: '#383b34', edge: '#71746a', dark: '#24271f' }, lit = two ? '#a8dff0' : '#8fc4dc';
  const W = two ? [[3, 3], [29, -6], [33, -2], [32, 6], [3, 24]] : [[3, 4], [27, -4], [31, 0], [30, 6], [3, 22]], T = two ? [[2, 20], [16, 28], [16, 33], [2, 31.6]] : [[2, 18.6], [15, 27], [15, 31], [2, 29.4]], Q = two ? [[2, -23], [13, -16], [13, -13], [2, -15]] : [[2, -21], [12, -14], [12, -11.6], [2, -14]];
  const B = two ? [[0.4, -41], [2.6, -34], [5.4, -23], [6.8, -10], [7.8, 6], [7.8, 24], [5.4, 32]] : [[0.4, -38], [2.4, -32], [5, -21], [6.4, -8], [7.3, 6], [7.3, 22], [5, 30]];
  const skin = airSkin('mk' + (two ? 2 : 1), 72, 88, C, g => {
    airPoly(g, [[0, -20], [6, -6], [14, 8], [12, 22], [0, 34]], C.hull2); airPoly(g, two ? [[23.4, -9], [36, -8], [36, 10], [24.6, 12]] : [[21.6, -6], [34, -6], [34, 10], [23.4, 12]], '#8e2b26'); airPoly(g, two ? [[25, -9], [36, -8], [36, 10], [26.4, 12]] : [[23.4, -6], [34, -6], [34, 10], [25, 12]], '#e2d9c0');
    airLine(g, two ? [[8, 13.4], [27, -0.4]] : [[8, 12.6], [25, 1.6]], lit, 2); if (two) airLine(g, [[9, 19], [27, 5.6]], '#5d8aa0', 1.4);
    airPoly(g, [[15, 3.4], [19.6, 7.4], [15, 6.4], [10.4, 7.4]], '#ebe2c8'); airPoly(g, [[11.6, 24], [17, 27], [17, 34], [12, 33]], '#8e2b26'); airPoly(g, [[9, -20], [14, -16], [14, -11], [9, -12]], '#8e2b26');
    g.fillStyle = '#c24a3a'; g.fillRect(-1.3, -30, 2.6, 66); for (const y of [-6, 5, 16]) { g.fillStyle = 'rgba(6,7,6,0.55)'; g.fillRect(-8, y, 16, 0.9); }
  }, { lum: coldGlow, shine: 0.36, gloss: 16 });
  K.wing(W, skin, { z: 4.4, dz: 0.4, t: 3, fillet: 1.4 }); K.wing(T, skin, { z: 4.2, t: 1.5 }); K.wing(Q, skin, { z: 6, t: 1.1 });
  K.fuse(B, skin, { z: 3.4, h: 6.6, p: 0.62, spine: [-6, 26, 1.2] });
  both(s => {
    r.add((u, v) => (u * s < 5.6 || u * s > 9.4 || v < -8 + (u * s - 5.6) * 1.1 || v > 10 ? -1 : 7.6 - Math.max(0, v) * 0.2), 15, 0, 0, 0, { tone: (u, v) => (v < -5 + (Math.abs(u) - 5.6) * 1.1 ? [14, 15, 14] : hexRgb(C.dark)) }, { z: 6, thick: 3 });
    K.disc(13.4 * s, 14.4, 3.6, 8.4, { tone: (u, v) => { const q = Math.hypot(u, v); return q > 2.7 ? [96, 98, 92] : q > 1.8 ? [18, 19, 18] : [150, 214, 236]; }, glow: 0.7 }, {});
    K.fin(4.4 * s, 13, 9 * s, two ? 30 : 28, 7, { top: ramp('#1b1d1a', '#494b44', '#88867b'), tone: (u, v) => (v > 3.6 ? [226, 217, 192] : v > 2.4 ? [142, 43, 38] : 0.08) }, { z: 7, cant: 0.3 * s, w: 1.8 });
    K.nozzle(3 * s, two ? 32 : 30, 2.6, 4.4, { z: 4 });
    if (two) K.pod(32 * s, -5, 6, 20, { tone: (u, v) => (v < -7.4 ? [190, 232, 244] : v < -6 || Math.abs(v - 4) < 0.8 ? [142, 43, 38] : [220, 211, 188]), shine: 0.4, glow: 0.1 }, { z: 4, h: 4, nose: 0.25, tail: 0.3 });
  });
  K.disc(0, two ? -35 : -32.6, two ? 3 : 2.5, 6.6, { tone: (u, v) => (Math.hypot(u, v) > (two ? 2.1 : 1.8) ? [26, 28, 26] : [184, 230, 244]), glow: 0.8, shine: 0.5 }, { dome: 1.4 });
  K.canopy(two ? -17 : -16, 3.2, 7.6, { z: 8, h: 3, glass: two ? 'blue' : 'amber', frames: [-3.6, 4.4] });
}

function buildAirModels() {
  const A = (w, h, make, o) => new AirModel(w, h, make, Object.assign({ zref: AIR_AXIS }, o)), UP = { rolls: [0] }, BOTH = { rolls: [0, Math.PI] };
  SPR.player = A(60, 68, r => shrikeAir(r, 'you'));
  SPR.wing = A(60, 68, r => shrikeAir(r, 'tinker'), UP);
  SPR.k3 = A(60, 68, r => shrikeAir(r, 'k3'), UP);
  SPR.k4 = A(60, 68, r => shrikeAir(r, 'k4'), UP);
  SPR.ace = A(62, 70, r => aceAir(r, 'gyr'), BOTH);
  SPR.falcon = A(62, 70, r => aceAir(r, 'falcon'), BOTH);
  SPR.falconLead = A(62, 70, r => aceAir(r, 'lead'), BOTH);
  SPR.dart = A(44, 48, dartAir, { bank: true });
  SPR.hornet = A(64, 54, hornetAir, { bank: true });
  SPR.lancer = A(60, 58, lancerAir, { bank: true });
  SPR.sabre = A(58, 60, sabreAir, { bank: true });
  SPR.raven = A(124, 66, ravenAir);
  for (const [k, c] of [['haulerM', '#8fb8c9'], ['haulerS', '#e08236'], ['haulerC', '#e3c24e']]) SPR[k] = A(122, 82, (r, e) => haulerAir(r, e, c), { props: HAULER_PROPS });
  SPR.vulture = A(74, 68, vultureAir, { bank: true });
  SPR.owl = A(64, 72, owlAir, { bank: true });
  SPR.mite = A(24, 22, miteAir, { bank: true });
  SPR.kite = A(52, 64, kiteAir, { bank: true });
  SPR.fury = A(64, 64, furyAir, BOTH);
  SPR.ghost = A(50, 46, ghostAir, { bank: true });
  SPR.hvDrover = A(92, 62, droverAir);
  SPR.cbPicket = A(116, 76, picketAir);
  SPR.cbDome = A(46, 46, domeAir);
  SPR.cbSpark = A(36, 46, sparkAir);
  SPR.thunder = A(162, 118, (r, e) => thunderAir(r, e, false));
  SPR.cbGun = A(162, 118, (r, e) => thunderAir(r, e, true));
  SPR.deckJet = SPR.dart;
  SPR.wren = A(48, 50, wrenAir, UP);
  SPR.gannet = A(54, 56, r => gannetAir(r, 'P', '#ddd5be'), UP);     // Petrel: white
  SPR.gannetJ = A(54, 56, r => gannetAir(r, 'J', '#8fc2dc'), UP);    // Juno's blue
  SPR.gannetP = A(54, 56, r => gannetAir(r, 'Y', '#edcb52'), UP);    // Pip's yellow
  SPR.rtransport = A(112, 80, rtransportAir, { props: RTRANS_PROPS });
  SPR.rBomber = A(108, 74, rbomberAir);
  SPR.drone = A(26, 22, droneAir);
  SPR.rheli = A(32, 88, rheliAir);
  SPR.mk1 = A(66, 74, r => mkAir(r, false), BOTH);
  SPR.mk2 = A(74, 86, r => mkAir(r, true), BOTH);
  buildAirBits();
}

// ---------------------------------------------------------------------------
// The small things in the air: missiles and bombs, parachutes, the crates you
// pick up, and what's left where a boss's gun was shot away.
// ---------------------------------------------------------------------------
// a round with cruciform fins: len long, w wide, its nose and bands in col
const roundAir = (len, w, o) => r => {
  const K = airKit(r), body = o.body || [211, 203, 180], col = o.col || [158, 40, 33], fin = o.fin || [92, 93, 85], L = len / 2;
  both(s => K.wing([[w * 0.3, L * 0.22], [w * 1.1, L * 0.7], [w * 1.1, L * 0.92], [w * 0.3, L * 0.88]], { tone: () => fin }, { z: 4.6, t: 0.6, side: s, thick: 1 }));
  if (o.canard) both(s => K.wing([[w * 0.3, -L * 0.5], [w * 0.95, -L * 0.24], [w * 0.3, -L * 0.18]], { tone: () => fin }, { z: 4.6, t: 0.5, side: s, thick: 1 }));
  K.pod(0, -0.5, w, len - 1, { tone: (u, v) => (v < -L * 0.46 ? col : o.band !== undefined && Math.abs(v - o.band) < o.bw ? col : v > L * 0.86 ? [36, 36, 33] : body), shine: 0.12, gloss: 14 }, { z: 3, h: w * 0.62, nose: 0.24, tail: 0.04, thick: 2 });
  K.slab(0, L * 0.64, 1.2, L * 0.5, 5.6 + w * 0.3, { tone: () => fin }, { thick: 1 });
};
// a canopy of n gores, R across, scalloped at the hem
const chuteAir = (R, n, a, b) => r => {
  r.add((u, v) => {
    const q = Math.hypot(u, v), t = (Math.atan2(v, u) / TAU * n + n) % 1, hem = R * (1 - 0.09 * Math.sin(t * Math.PI)); if (q > hem) return -1;
    return 6 + R * 0.62 * Math.sqrt(1 - (q / (R * 1.04)) ** 2) + Math.sin(t * Math.PI) * 1.1 * q / R - (q < R * 0.16 ? 2 : 0);
  }, R + 1, 0, 0, 0, { tone: (u, v) => { const q = Math.hypot(u, v), i = Math.floor((Math.atan2(v, u) / TAU * n + n) % n); return q < R * 0.16 ? [84, 82, 74] : i % 2 ? b : a; } }, { z: 9, thick: 2 });
};
// torn plating round a burnt-out hole: petals curled up, stubs, a glow inside
const partWreckAir = k => r => {
  const h = (i, j) => { const s = Math.sin((i + 1) * 12.9898 + (j + k * 7) * 78.233) * 43758.5453; return s - Math.floor(s); }, N = 7 + k, soot = ramp('#0b0c0a', '#1b1d1a', '#33302b', '#5c5348', '#8a8172', '#b9b3a0');
  const K = airKit(r);
  r.add((u, v) => (Math.hypot(u, v) > 9 ? -1 : 0.4), 10, 0, 0, 0, { tone: (u, v) => { const q = Math.hypot(u - h(5, 5) * 2 + 1, v - h(6, 6) * 2 + 1); return q < 1.8 ? [150, 62, 30] : q < 3.4 ? [74, 30, 20] : [16, 15, 13]; }, glow: 0.7 }, { z: 0.4, thick: 0.5 });
  r.add((u, v) => {
    const q = Math.hypot(u, v), a = (Math.atan2(v, u) / TAU + 1) * N, i = Math.floor(a) % N, t = a % 1, gap = 0.1 + h(i, 1) * 0.1, out = 9.4 + h(i, 2) * 4.6;
    const edge = out - Math.abs(t - 0.5) * (4 + h(i, 3) * 5); if (q < 5 + h(i, 4) * 1.6 || q > edge || q > 7.4 && (t < gap || t > 1 - gap)) return -1;
    return 1.6 + (1 - (q - 5) / (out - 5)) ** 2 * (2 + h(i, 5) * 3.4) + h(i, 6) * 0.8;
  }, 16, 0, 0, 0, { top: soot, tone: (u, v) => clamp((Math.hypot(u, v) - 9) * 0.09, -0.5, 0.05) }, { z: 3, thick: 1.6 });
  for (let i = 0; i < 3; i++) { const a = h(i, 7) * TAU, q = 5.4; K.slab(Math.cos(a) * q, Math.sin(a) * q, 1.9, 5 + h(i, 9) * 4, 5.4 + i * 0.6, { top: soot, tone: 0 }, { a: a + (h(i, 8) - 0.5), thick: 2 }); }
};
// a pickup: a hexagonal case with a painted rim round a dark lid
const crateAir = col => r => {
  const hex = (u, v) => { let q = 0; for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU; q = Math.max(q, u * Math.cos(a) + v * Math.sin(a)); } return q; };
  r.add((u, v) => (hex(u, v) > 9 ? -1 : 3.6), 11, 0, 0, 0, { tone: (u, v) => (hex(u, v) > 7.8 ? [10, 11, 9] : Math.abs((u + v + 90) % 5 - 2.5) < 0.5 ? [34, 36, 32] : [22, 24, 21]) }, { z: 3, thick: 1 });
  r.add((u, v) => { const q = hex(u, v); return q > 12.6 || q < 8.6 ? -1 : 7.4 - Math.abs(q - 10.4) * 1.1; }, 15, 0, 0, 0,
    { tone: (u, v) => { const a = Math.atan2(v, u) / TAU * 6; return Math.abs(a - Math.round(a)) < 0.07 ? [44, 45, 40] : col; }, shine: 0.18, gloss: 14, glow: 0.62 }, { z: 5, thick: 3 });
};
function buildAirBits() {
  const A = (w, h, make, o) => new AirModel(w, h, make, Object.assign({ flat: true, ss: 4 }, o));
  // (hits and pickups test against their own radii, so these can fill out a little)
  SPR.missile = A(12, 26, roundAir(23, 5.2, { band: 1.5, bw: 1 }));
  SPR.strikeMissile = A(16, 32, roundAir(28, 6.8, { band: 0.5, bw: 1.6, canard: true }));
  SPR.rmissile = A(12, 24, roundAir(20, 4.4, { band: -2.6, bw: 1.2, col: [150, 36, 30], body: [232, 226, 204], fin: [27, 29, 26], canard: true }));
  for (const [n, w, h, t] of [['pJdam', 16, 30, 3.4], ['ironBomb', 16, 32, 3.6], ['moabBomb', 22, 40, 5], ['canister', 18, 36, 4], ['napalmCan', 14, 26, 3.6], ['pSplit', 14, 30, 3]]) {
    const draw = SPR[n].draw || SPR[n].fn; SPR[n] = A(w, h, r => { airKit(r).solid(n, w, h, draw, { z: 3.4, t, round: t * 0.9, shine: 0.25 }); });
  }
  SPR.chute = A(24, 24, chuteAir(11, 10, [220, 211, 188], [176, 171, 154]));
  SPR.pilotChute = A(46, 46, chuteAir(20, 12, [220, 211, 188], [158, 44, 36]), { ss: 3 });
  SPR.hvChute = A(28, 30, r => { chuteAir(11.5, 8, [160, 156, 141], [104, 103, 95])(r); const K = airKit(r); K.pod(0, 14.4, 5, 7, { tone: (u, v) => (Math.abs(v) < 0.8 ? [184, 72, 58] : [70, 72, 65]), shine: 0.3 }, { z: 0, h: 3 }); });
  SPR.partWreck = [0, 1, 2].map(k => A(34, 34, partWreckAir(k), { ss: 3 }));
  for (const [n, c] of [['repair', '#8fbf5c'], ['credits', '#e3c24e'], ['ammoMain', '#8fb8c9'], ['ammoSpecial', '#e08236']]) SPR['pk_' + n] = A(32, 32, crateAir(hexRgb(c)));
}
