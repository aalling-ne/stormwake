'use strict';
// ---------------------------------------------------------------------------
// The big flying bosses and the parts bolted to them, built from airframe.js.
// Each keeps the outline and the gun positions of its mission's file; what can
// be shot off (turrets, engines, pods, racks) is its own model, drawn on top.
// Leviathan, Colossus and Thresher face down the screen, the rest up it.
// ---------------------------------------------------------------------------

function buildAirBosses() {
  const A = (w, h, make, o) => new AirModel(w, h, make, Object.assign({ flat: true, fixed: true }, o));
  const EN = AIRCOL.en, bossC = o => Object.assign({}, EN, o);
  const seamsY = (g, C, w, y0, y1, step) => { for (let y = y0; y < y1; y += step) { g.fillStyle = C.line; g.fillRect(-w, y, w * 2, 1); } };
  const hatch = (K, x, y, w, l, z, c = [58, 60, 53]) => K.slab(x, y, w, l, z, { tone: (u, v) => (Math.abs(u) > w / 2 - 0.8 || Math.abs(v) > l / 2 - 0.8 ? [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5] : c) }, { thick: 0.8 });
  const grille = (K, x, y, w, l, z) => K.slab(x, y, w, l, z, { tone: (u, v) => (Math.abs(((v + 60) % 3) - 1.5) < 0.7 ? [84, 85, 77] : [20, 21, 19]) }, { thick: 0.8 });
  const well = (K, x, y, r, z) => K.disc(x, y, r, z, { tone: (u, v) => { const q = Math.hypot(u, v) / r, a = Math.atan2(v, u) / TAU * 12; return q > 0.84 ? (Math.abs(a - Math.round(a)) < 0.1 ? [34, 35, 31] : [104, 105, 95]) : q > 0.72 ? [22, 23, 21] : [48, 50, 45]; } }, { thick: 2.4 });
  const pane = (K, x, y, w, l, z, c = [250, 160, 74]) => K.slab(x, y, w, l, z, { tone: (u, v) => (v < -l * 0.1 ? c : c.map(q => q * 0.62)), glow: 0.8 }, { thick: 0.6 });

  // ---- the turret nearly all of them carry: twin guns, a riveted dome ----
  SPR.bossTurret = A(30, 52, r => {
    const K = airKit(r);
    both(s => { K.pod(s * 3.7, -14, 4, 22, { tone: (u, v) => (v < -8.4 ? [16, 17, 15] : v < -6.6 ? [104, 105, 95] : [60, 62, 55]), shine: 0.3 }, { z: 6.4, h: 3, nose: 0, tail: 0 }); });
    K.disc(0, 0, 12.8, 4, { tone: () => [44, 46, 41] }, { thick: 3 });
    r.add((u, v) => { const q = Math.hypot(u, v) / 11.4; return q > 1 ? -1 : 6 + 5.6 * Math.sqrt(1 - q * q); }, 12, 0, 0, 0, { tone: (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) / TAU * 10; return q < 3.6 ? [170, 52, 44] : q < 4.8 ? [30, 31, 28] : q > 8.4 && q < 9.6 && Math.abs(a - Math.round(a)) < 0.12 ? [40, 41, 37] : [116, 117, 106]; }, shine: 0.36, gloss: 16 }, { z: 8, thick: 3 });
  }, { fixed: false, steps: 32 });

  // ---- Saltline: the Leviathan ----
  SPR.leviathan = A(304, 192, r => {
    const K = airKit(r), C = bossC({ hull: '#5a5b52', hull2: '#42443c' }), skin = airSkin('leviathan', 306, 194, C, g => {
      airPoly(g, [[24, 8], [150, 20], [150, 40], [24, 34]], C.hull2); airPoly(g, [[24, -46], [152, 4], [152, 11], [24, -36]], C.mark); airLine(g, [[24, -35], [150, 12.4]], C.line, 1.4);
      for (let x = 50; x < 145; x += 18) airLine(g, [[x, -40], [x, 36]], C.line, 1.2); airPoly(g, [[134, 0], [152, 4], [152, 34], [134, 36]], C.mark2); airPoly(g, [[139, 0], [144, 1], [144, 36], [139, 36]], '#d3cbb4');
      airPoly(g, [[18, -90], [42, -60], [44, 80], [26, 90], [26, -60]], C.hull2); seamsY(g, C, 44, -72, 88, 16); airLine(g, [[14, -88], [22, -50], [24, 50], [14, 86]], C.line, 1.2);
      g.fillStyle = C.mark; g.fillRect(-5, -94, 10, 120); g.fillStyle = C.mark2; g.fillRect(-42, 52, 84, 5); airWear(g, 148, 92, 190, 3, 0.2);
    });
    K.wing([[24, -44], [150, 6], [150, 28], [122, 36], [24, 33]], skin, { z: 3, t: 10, tip: 0.35, thick: 4 });
    for (const x of [62, 118]) both(s => { K.pod(x * s, 4, 19, 56, { tone: (u, v) => (v < -25 ? [18, 19, 17] : v < -22.6 ? [150, 146, 130] : v > 24 ? [30, 26, 22] : Math.abs(v - 9) < 2 ? hexRgb(C.mark) : Math.abs(v + 8) < 0.7 ? [40, 41, 37] : [86, 87, 79]), shine: 0.36, gloss: 16 }, { z: x > 100 ? 4 : 5.6, h: 11, nose: 0.1, tail: 0.24, thick: 4 }); K.disc(x * s, -21.6, 6, 16.4, { tone: (u, v) => (Math.hypot(u, v) < 2 ? [120, 118, 106] : [16, 17, 15]) }, {}); });
    both(s => well(K, 92 * s, 12, 17.4, 12));
    K.fuse([[4, -92], [22, -86], [36, -54], [41, 18], [32, 70], [18, 88], [4, 93]], skin, { z: 1, h: 24, p: 0.4, thick: 6 });
    // spine deck, vents, catwalks, the glazed bridge in the nose, and the reactor well
    K.slab(0, -44, 17, 74, 26.4, { ...skin, shine: 0 }, { thick: 1.6 }); for (const y of [-70, -52]) both(s => grille(K, 14.6 * s, y, 7, 12, 25)); both(s => { hatch(K, 20 * s, -20, 9, 13, 25); hatch(K, 22 * s, 6, 9, 9, 24.6); hatch(K, 15 * s, 22, 7, 7, 25); });
    for (let i = -3; i <= 3; i++) pane(K, i * 6.4, 69 - Math.abs(i) * 2.2, 4.8, 7, 25.4 - Math.abs(i) * 0.7); for (let i = -2; i <= 2; i++) pane(K, i * 5.6, 79.6 - Math.abs(i) * 1.6, 4, 4, 21 - Math.abs(i) * 0.6);
    K.disc(0, 40, 14, 25.6, { tone: (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) / TAU * 8; return q > 11.6 ? (Math.abs(a - Math.round(a)) < 0.12 ? [40, 41, 37] : [122, 120, 108]) : q > 7 ? (Math.abs(a - Math.round(a)) < 0.16 ? [70, 71, 64] : [20, 20, 18]) : q > 5 ? [90, 34, 28] : [226, 92, 48]; }, glow: 0.4 }, { thick: 2 });
    K.fin(0, -90, 0, -62, 9, { top: ramp('#292b27', '#5c5d55', '#a09c8d') }, { z: 22, w: 3.4 });
  }, { ss: 2 });

  // ---- Lantern: the Lamplighter and its dish ----
  const LAMP_PROPS = [[-84, -27], [-44, -27], [44, -27], [84, -27]].map(p => [...p, 15]);
  SPR.lamplighter = A(236, 160, r => {
    const K = airKit(r), C = bossC({ hull: '#4d4f48', hull2: '#34362f', edge: '#6a6b61', dark: '#2a2c27' }), skin = airSkin('lamplighter', 238, 162, C, g => {
      airPoly(g, [[8, -17], [115, -6], [115, -2], [8, -11]], C.edge); airPoly(g, [[8, 4], [115, 4], [115, 14], [8, 14]], C.hull2); airPoly(g, [[98, -8], [116, -6], [116, 14], [98, 14]], C.mark2);
      for (const x of [30, 64, 97]) airLine(g, [[x, -14], [x, 11]], C.line, 1.2); airPoly(g, [[34, 56], [46, 56], [46, 70], [34, 70]], C.mark2); seamsY(g, C, 18, -46, 62, 14); g.fillStyle = C.mark; g.fillRect(-18, 23, 36, 5); airWear(g, 112, 74, 90, 51);
    });
    K.wing([[8, -15], [112, -4], [114, 6], [104, 10], [8, 13]], skin, { z: 6, dz: 1, t: 6, tip: 0.4, thick: 3 });
    K.wing([[2, 55], [44, 60], [44, 68], [2, 68.6]], skin, { z: 9, t: 2.6 });
    for (const [x, y] of LAMP_PROPS) { K.pod(x, -5, 13, 43, podMat(C, 43, 10), { z: 6.4, h: 8, nose: 0.2, tail: 0.32 }); K.disc(x, y + 1, 3, 11, { tone: () => [58, 60, 54] }, { dome: 2 }); }
    K.fuse([[3, -74], [8, -67], [15, -44], [16.4, 0], [16, 44], [11, 66], [4, 77]], skin, { z: 2, h: 15, p: 0.45, thick: 4 });
    both(s => { K.fin(44 * s, 50, 44 * s, 74, 9, { top: ramp('#24261f', '#494b44', '#88867b') }, { z: 11, w: 2.6 }); K.disc(110.6 * s, 0, 2.6, 13, { tone: () => (s > 0 ? [130, 220, 110] : [230, 74, 56]), glow: 1 }, { dome: 1 }); hatch(K, 9 * s, 40, 6.4, 9, 17, [70, 60, 34]); K.slab(9 * s, 36.6, 6.4, 1.6, 17.6, { tone: () => [227, 194, 78] }, { thick: 0.6 }); });
    K.canopy(-60, 8, 6.6, { z: 12.4, h: 3, glass: 'blue', frames: [-1.6, 2.4] }); for (const y of [-40, -28, 52]) K.barrel(0, y + 6, y, 1.2, 21);
    K.slab(0, 7, 9, 24, 20, { tone: () => [52, 54, 48] }, { thick: 3 });
  }, { props: LAMP_PROPS });
  SPR.rotodome = A(56, 56, r => {
    const K = airKit(r), m = hexRgb(EN.mark); K.disc(0, 0, 4, 11, { tone: () => [40, 41, 37] }, {});
    r.add((u, v) => { const q = Math.hypot(u, v) / 26; return q > 1 ? -1 : 13 + 4.4 * Math.pow(1 - q * q, 0.55); }, 27, 0, 0, 0, { tone: (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) / TAU * 12; return q < 5 ? [40, 42, 37] : Math.abs(v) < 3.6 ? (Math.abs(u) > 19 && Math.abs(v) < 1.6 ? [211, 203, 180] : m) : Math.abs(q - 18.6) < 0.8 || (q > 18.6 && Math.abs(a - Math.round(a)) < 0.05) ? [66, 68, 61] : [118, 118, 107]; }, shine: 0.3, gloss: 12 }, { z: 15, thick: 4 });
  }, { fixed: false });

  // ---- Greywater: the Condor and its engines ----
  SPR.condor = A(228, 150, r => {
    const K = airKit(r), C = bossC({ hull: '#5c5d54', hull2: '#43453d' }), skin = airSkin('condor', 230, 152, C, g => {
      airPoly(g, [[8, -18], [112, -4], [112, 3], [8, -9]], C.mark); airLine(g, [[8, -8.4], [112, 3.8]], C.line, 1.2); airPoly(g, [[8, 3], [114, 5], [114, 14], [8, 14]], C.hull2); for (const x of [30, 65, 100]) airLine(g, [[x, -16], [x, 12]], C.line, 1.2);
      airPoly(g, [[28, 52], [40, 56], [40, 68], [28, 68]], C.mark); seamsY(g, C, 19, -46, 58, 13); g.fillStyle = C.mark; g.fillRect(-19, 19, 38, 5); g.fillStyle = C.mark2; g.fillRect(-19, 26, 38, 2); airPoly(g, [[9, -70], [20, -40], [20, 60], [13, 60], [13, -40]], C.hull2); airWear(g, 108, 70, 110, 61);
    });
    for (const x of [46, 84]) both(s => K.pod(x * s, 0, 12, 30, { tone: () => [60, 61, 55], shine: 0.3 }, { z: 5, h: 7, nose: 0.1, tail: 0.4 }));
    K.fuse([[2.6, -72], [9, -65], [16, -40], [17.4, 0], [17, 40], [12, 62], [5, 73]], skin, { z: 1.4, h: 17, p: 0.42, thick: 5 });
    K.wing([[2, -16.6], [110, -2], [112, 8], [102, 12], [2, 13]], skin, { z: 12, dz: -3, t: 6.4, tip: 0.35, thick: 3 }); K.wing([[1, 51], [38, 58], [38, 66], [1, 65]], skin, { z: 14, t: 2.6 });
    K.slab(0, 60, 17, 17, 16.6, { tone: (u, v) => (Math.abs(u) > 7.4 || Math.abs(v) > 7.4 ? [30, 31, 28] : Math.abs(((v + 60) % 4) - 2) < 0.6 ? [44, 46, 41] : [76, 77, 70]) }, { thick: 1 }); K.fin(0, 44, 0, 70, 11, { top: ramp('#292b27', '#5c5d55', '#a09c8d') }, { z: 17, w: 2.8 });
    K.canopy(-60.4, 8, 5.4, { z: 12, h: 3, glass: 'amber', frames: [1.4] }); both(s => { hatch(K, 8 * s, -36, 7, 10, 18.6); well(K, 15 * s, -22, 7.6, 17.4); });
  });
  SPR.condorEngine = A(34, 50, r => { const K = airKit(r); K.pod(0, -5, 15, 36, { tone: (u, v) => (v < -15 ? [150, 146, 130] : v > 15 ? [18, 19, 17] : Math.abs(v + 6) < 0.8 || Math.abs(v - 5) < 0.8 ? [46, 47, 42] : Math.abs(v) < 1.6 ? hexRgb(EN.mark) : [98, 98, 89]), shine: 0.4, gloss: 16 }, { z: 6, h: 8.4, nose: 0.14, tail: 0.24, thick: 3 }); both(s => grille(K, 3.4 * s, 7, 3.4, 7, 14.4)); K.disc(0, -22.4, 3.6, 12, { tone: () => [52, 53, 48] }, { dome: 2.4 }); }, { props: [[0, -23, 16]] });

  // ---- Thunderhead: the Colossus, nose down the screen ----
  SPR.colossus = A(372, 184, r => {
    const K = airKit(r), C = bossC({ hull: '#6a7348', hull2: '#4a5334', edge: '#8c935a', dark: '#343b26' }), S = COL.SPAN, skin = airSkin('colossus', 374, 186, C, g => {
      airPoly(g, [[10, 26], [S, -1], [S, 7], [10, 36]], C.edge); airPoly(g, [[10, -18], [S + 2, -13], [S + 2, -5], [10, -4]], C.hull2); for (const x of [40, 84, 130]) airLine(g, [[x, -16], [x, 32]], C.line, 1.3); airLine(g, [[22, -6], [172, -6]], C.line, 1);
      airPoly(g, [[156, -14], [S + 4, -14], [S + 4, 8], [156, 10]], C.mark); airPoly(g, [[161, -14], [165, -14], [165, 10], [161, 10]], '#d3cbb4');
      both(s => { for (const [q, c] of [[7, C.mark], [3, '#d3cbb4']]) { g.fillStyle = c; g.beginPath(); g.arc(130 * s, -1, q, 0, TAU); g.fill(); } });
      airPoly(g, [[54, -60], [68, -60], [68, -86], [54, -86]], C.mark); airPoly(g, [[12, -90], [22, -70], [22, 60], [14, 74], [13, 0]], C.hull2); seamsY(g, C, 20, -78, 62, 14); g.fillStyle = C.mark; g.fillRect(-20, -42, 40, 7); g.fillStyle = '#d3cbb4'; g.fillRect(-20, -33, 40, 1.6);
      g.fillStyle = 'rgba(102,76,52,0.45)'; for (const [x, y, a, b] of [[-120, 4, 26, 5], [72, 8, 22, 6], [104, -6, 14, 4], [-42, 12, 14, 7]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); } airWear(g, 180, 88, 190, 71, 0.18);
    });
    K.wing([[6, -14.6], [S, -10], [S + 2, -4], [S, 4], [6, 35]], skin, { z: 5, dz: 2, t: 10, tip: 0.3, thick: 4, down: true }); K.wing([[2, -83], [66, -82], [66, -72], [2, -60]], skin, { z: 9, t: 3.4, down: true });
    K.fuse([[4, -90], [11, -87], [16, -70], [17.6, -10], [18.4, 34], [18, 50], [13, 68], [4, 80]], skin, { z: 1.4, h: 18, p: 0.44, thick: 5 });
    K.fin(0, -86, 0, -56, 12, { top: ramp('#2a2d22', '#5c6640', '#a3a46c') }, { z: 17, w: 3 }); both(s => K.fin(60 * s, -84, 60 * s, -68, 7, { top: ramp('#2a2d22', '#5c6640', '#a3a46c') }, { z: 11, w: 2.2 }));
    K.canopy(55, 10.4, 8, { z: 15, h: 4, glass: 'blue', frames: [-2.6, 2.4] }); K.canopy(71, 6.6, 6, { z: 12, h: 3.4, glass: 'dark', frames: [0] });
    r.add((u, v) => (Math.abs(u) > 5 || Math.abs(v) > 24 ? -1 : 20.6), 26, 0, -6, 0, { tone: (u, v) => (Math.abs(u) > 4 ? [58, 66, 42] : Math.abs(((v + 60) % 8) - 4) < 0.7 ? [50, 56, 36] : [104, 112, 72]) }, { z: 20, thick: 1.6 }); both(s => { hatch(K, 11 * s, 12, 6, 10, 19, [82, 90, 58]); hatch(K, 11 * s, -22, 6, 10, 19, [82, 90, 58]); });
  }, { ss: 2 });
  SPR.colEngine = A(18, 36, r => { const K = airKit(r); K.pod(0, -1, 15, 32, { tone: (u, v) => (v > 13.4 ? [16, 17, 15] : v > 11.4 ? [170, 166, 150] : v < -13 ? [44, 34, 28] : Math.abs(v - 3) < 1.4 ? hexRgb(EN.mark) : Math.abs(v + 6) < 0.7 ? [40, 41, 37] : [88, 90, 80]), shine: 0.4, gloss: 16 }, { z: 9, h: 8, nose: 0.24, tail: 0.08, thick: 3 }); grille(K, 0, -8, 6, 6, 17); });

  // ---- Tripwire: the Thresher, nose down the screen ----
  SPR.thresher = A(112, 136, r => {
    const K = airKit(r), C = bossC({ hull: '#656e45', hull2: '#454d30', edge: '#8a9258', dark: '#30361f' }), skin = airSkin('thresher', 114, 138, C, g => {
      airPoly(g, [[14, -56], [30, -30], [30, 40], [14, 60], [16, 20], [15, -30]], C.hull2); g.fillStyle = C.hull2; airPoly(g, [[27, 0], [54, 0], [54, 4], [27, 4]], C.edge); airPoly(g, [[43, 0], [54, 0], [54, 13], [43, 13]], C.mark);
      for (const y of [-40, -8, 24]) { g.fillStyle = C.line; g.fillRect(-28, y, 56, 1.1); } airLine(g, [[9, -56], [13, 46]], C.line, 1.1); g.fillStyle = C.mark; g.fillRect(-29, 4, 58, 5); g.fillStyle = '#d3cbb4'; g.fillRect(-22, 5.4, 6, 2.4); g.fillRect(16, 5.4, 6, 2.4);
      g.fillStyle = 'rgba(102,76,52,0.45)'; for (const [x, y, a, b] of [[-19, -20, 6, 11], [19, 18, 6, 7], [-16, 40, 5, 6]]) { g.beginPath(); g.ellipse(x, y, a, b, 0.4, 0, TAU); g.fill(); } airWear(g, 50, 64, 70, 81, 0.2);
    });
    for (const [x, y] of THR_JETS) K.slab(x / 2, y, Math.abs(x), 10, 6.4, { tone: (u, v) => (Math.abs(v) > 3.6 ? hexRgb(C.dark) : Math.abs(((u + 60) % 8) - 4) < 0.6 ? [60, 68, 42] : [92, 100, 64]) }, { thick: 3 });
    K.wing([[10, 0], [52, 0], [48, 12], [10, 12]], skin, { z: 5, t: 3, down: true });
    for (const [x, y, q] of THR_JETS) {
      r.add((u, v) => { const d = Math.hypot(u, v); return d > q + 3.4 || d < q - 0.4 ? -1 : 11.4 - Math.abs(d - q - 1.4) * 0.8; }, q + 5, x, y, 0, { tone: (u, v) => { const a = Math.atan2(v, u) / TAU * 8; return Math.abs(a - Math.round(a)) < 0.09 ? [40, 45, 28] : v < -q - 0.6 && Math.abs(u) < 2.4 ? hexRgb(C.mark) : [112, 121, 78]; }, shine: 0.34 }, { z: 9, thick: 6 });
      K.disc(x, y, q, 3.6, { tone: (u, v) => { const a = (Math.atan2(v, u) + Math.hypot(u, v) * 0.09) / TAU * 7; return Math.hypot(u, v) < 2.6 ? [96, 97, 88] : Math.abs(a - Math.round(a)) < 0.24 ? [54, 56, 50] : [18, 19, 17]; } }, { thick: 1 });
    }
    // a faceted armoured hull: flat plates down from a flat deck
    const H = [[6, -58], [14, -52], [24, -30], [27, 4], [22, 34], [12, 58], [3, 66]], half = y => { for (let i = 1; i < H.length; i++) if (y <= H[i][1]) return lerp(H[i - 1][0], H[i][0], (y - H[i - 1][1]) / (H[i][1] - H[i - 1][1])); return 0; };
    r.add((u, v) => { if (v < -58 || v > 66) return -1; const w = half(v), a = Math.abs(u); if (a > w) return -1; return 2 + Math.min(16, (w - a) * 1.7 + 4, (v + 58) * 1.1 + 6, (66 - v) * 0.6 + 4); }, 68, 0, 0, 0, Object.assign({}, skin, { shine: 0.3, gloss: 12 }), { z: 10, thick: 6 });
    r.add((u, v) => (Math.abs(u) > 6 - Math.max(0, Math.abs(v) - 18) || Math.abs(v) > 22 ? -1 : 21.4 - Math.max(0, Math.abs(u) - 3.4) * 0.7), 24, 0, -30, 0, { tone: (u, v) => (Math.abs(((v + 60) % 9) - 4.5) < 0.6 ? [52, 58, 36] : [120, 129, 84]), shine: 0.3 }, { z: 20, thick: 3 });
    both(s => { K.slab(16 * s, -20, 10.4, 21, 18.6, { tone: (u, v) => (Math.abs(u) > 4.2 || Math.abs(v) > 9.4 ? [74, 81, 51] : Math.abs(((v + 60) % 5) - 2.5) < 0.9 ? [96, 97, 88] : [16, 17, 15]) }, { thick: 1 }); K.disc(9 * s, -53, 4, 12, { tone: (u, v) => (Math.hypot(u, v) > 2.9 ? [120, 129, 84] : [14, 15, 13]) }, { thick: 2 }); });
    K.canopy(36, 8.6, 18.4, { z: 15, h: 6, glass: 'blue', frames: [-7, 4] }); K.disc(0, 61.4, 3, 9, { tone: () => [60, 84, 92], shine: 0.7 }, { dome: 2 });
  });
  SPR.thrPod = A(16, 32, r => { const K = airKit(r); K.pod(0, 0, 13, 29, { tone: (u, v) => { if (v > 8) for (const [x, y] of [[-3, 12], [3, 12], [0, 9.4]]) if (Math.hypot(u - x, v - y) < 1.7) return [18, 18, 16]; return v > 7.4 ? [150, 146, 130] : Math.abs(v + 6) < 1.6 ? hexRgb(EN.mark) : Math.abs(v - 1) < 0.7 ? [48, 54, 34] : [104, 112, 72]; }, shine: 0.34 }, { z: 8, h: 7.4, nose: 0.3, tail: 0, thick: 3 }); });

  // ---- Northlight: the Wraith, all flat facets ----
  SPR.wraith = A(242, 92, r => {
    const K = airKit(r), C = bossC({ hull: '#2b2833', hull2: '#1b1a21', edge: '#5d5669', dark: '#17151b' }), P = [[0, -44], [30, -22], [118, 18], [118, 28], [86, 26], [62, 40], [30, 30], [0, 42]], skin = airSkin('wraith', 244, 94, C, g => {
      airPoly(g, [[0, -12], [30, 6], [118, 26], [118, 30], [62, 42], [0, 44]], C.hull2); airLine(g, [[4, -40], [30, -20], [118, 20.4]], C.edge, 2.4); airLine(g, [[10, -24], [102, 21]], C.line, 1.1); airLine(g, [[18, 7], [80, 22], [62, 39]], C.line, 1.1); airLine(g, [[40, -14], [40, 30]], C.line, 1); airLine(g, [[72, 2], [72, 30]], C.line, 1);
      airPoly(g, [[104, 12], [120, 19], [120, 30], [104, 29]], C.mark); g.fillStyle = C.mark; g.fillRect(-2.4, -4, 4.8, 16); airWear(g, 110, 42, 90, 91, 0.14);
    }, { shine: 0.05, gloss: 9 });
    r.add((u, v) => { const a = Math.abs(u), e = K.span(P, a); if (!e || v < e[0] || v > e[1]) return -1; return 3 + Math.min(1.2 + (v - e[0]) * 0.42, 1.2 + (e[1] - v) * 0.5, a < 30 ? 13 - a * 0.22 : 7.4 - (a - 30) * 0.05); }, 122, 0, 0, 0, skin, { z: 6, thick: 3 });
    both(s => {
      r.add((u, v) => (Math.abs(u) > 8 || Math.abs(v) > 13 || v < -13 + Math.abs(u) * 0.5 ? -1 : 14 - Math.abs(u) * 0.5 - Math.max(0, v) * 0.16), 16, 21 * s, 6, 0.1 * s, { tone: (u, v) => (v < -9.6 + Math.abs(u) * 0.5 ? [14, 13, 17] : v < -8 + Math.abs(u) * 0.5 ? [128, 118, 146] : [78, 73, 88]), shine: 0.3, gloss: 10 }, { z: 12, thick: 3 });
      K.slab(18 * s, 26.6, 18, 5.6, 9.6, { tone: (u, v) => (Math.abs(((u + 60) % 4) - 2) < 0.6 ? [52, 46, 60] : [196, 108, 164]), glow: 0.4 }, { a: 0.12 * s, thick: 1 });
    });
    r.add((u, v) => (v < -9 || v > 8 || Math.abs(u) > (v + 9) * 0.42 ? -1 : 14.6 - Math.abs(u) * 0.7), 14, 0, -26, 0, { tone: (u, v) => (Math.abs(u) < 0.6 ? [60, 52, 70] : [142, 126, 164]), shine: 0.7, gloss: 14 }, { z: 14, thick: 1 });
  }, { flat: false });

  // ---- Seawall: the Lindwurm, its engines and racks ----
  SPR.lindwurm = A(140, 166, r => {
    const K = airKit(r), C = bossC({ hull: '#62645c', hull2: '#484a43', edge: '#85877b' }), skin = airSkin('lindwurm', 142, 168, C, g => {
      airPoly(g, [[14, 12], [61, 23], [61, 27], [14, 17]], C.edge); airPoly(g, [[12, -50], [42, -41], [42, -38], [12, -46]], C.edge); airPoly(g, [[54, 20], [68, 22], [68, 50], [54, 50]], C.mark); airPoly(g, [[33, -44], [44, -41], [44, -30], [33, -30]], C.mark); airPoly(g, [[22, 66], [32, 68], [32, 78], [22, 78]], C.mark);
      airLine(g, [[18, 32], [56, 37]], C.line, 1.2); airLine(g, [[38, 20], [38, 42]], C.line, 1.1); airPoly(g, [[14, -66], [22, -40], [22, 60], [12, 76], [14, 30]], C.hull2); seamsY(g, C, 21, -44, 70, 13); g.fillStyle = C.mark; g.fillRect(-21, -24, 42, 5); g.fillRect(-21, 48, 42, 3.4);
      g.fillStyle = '#efe6cc'; for (let y = -40; y < 34; y += 7) { g.fillRect(-16.4, y, 2.4, 3.4); g.fillRect(14, y, 2.4, 3.4); } airWear(g, 62, 78, 90, 95, 0.2);
    });
    K.wing([[10, 12.4], [60, 24], [64, 34], [62, 44], [10, 40.6]], skin, { z: 5, dz: -2, t: 6, tip: 0.5, thick: 3 }); K.wing([[8, -50], [40, -40], [42, -32], [8, -29.6]], skin, { z: 9, t: 3 });
    K.fuse([[2.6, -80], [8, -74], [15, -60], [19, -40], [20.4, 0], [19, 40], [14, 62], [8, 75], [4, 78]], skin, { z: 1, h: 18, p: 0.45, thick: 5 });
    both(s => { K.pod(62 * s, 35, 9, 30, { tone: (u, v) => (v < -11 ? hexRgb(C.mark) : Math.abs(v - 3) < 0.7 ? [46, 47, 42] : [94, 95, 86]), shine: 0.34 }, { z: 1, h: 7, nose: 0.4, tail: 0.3, thick: 3 }); hatch(K, 9 * s, -8, 7, 11, 19); });
    K.fin(0, 26, 0, 78, 13, { top: ramp('#292b27', '#5c5d55', '#a09c8d'), tone: (u, v) => (v > 16 ? hexRgb(C.mark) : 0) }, { z: 17, w: 3.4 }); K.wing([[0, 61], [30, 70], [30, 76], [0, 78]], skin, { z: 17, t: 2 });
    K.canopy(-58, 8, 8.4, { z: 13.4, h: 3.8, glass: 'amber', frames: [-2.6, 2.4] }); grille(K, 0, 6, 8, 12, 20);
  }, { fixed: false });
  SPR.lwEngine = A(22, 34, r => { const K = airKit(r); K.pod(0, 1, 19, 31, { tone: (u, v) => (v < -13.4 ? [16, 17, 15] : v < -11.4 ? [180, 176, 160] : v > 13 ? [40, 30, 24] : Math.abs(v - 1) < 1.5 ? hexRgb(EN.mark) : Math.abs(v - 8) < 0.7 || Math.abs(v + 6) < 0.7 ? [46, 47, 42] : [104, 105, 96]), shine: 0.4, gloss: 16 }, { z: 9, h: 9.4, nose: 0.08, tail: 0.2, thick: 3 }); }, { fixed: false });
  SPR.lwRack = A(18, 26, r => { const K = airKit(r); K.slab(0, 0, 17, 25, 18, { tone: (u, v) => { if (v > 8.4) return hexRgb(EN.mark); for (const x of [-3.8, 3.8]) for (const y of [-8, -1.8, 4.4]) { const d = Math.hypot(u - x, v - y); if (d < 2) return [168, 56, 46]; if (d < 2.9) return [16, 17, 15]; } return Math.abs(u) > 7.4 || Math.abs(v) > 11.4 ? [60, 61, 55] : [112, 112, 102]; } }, { thick: 5 }); }, { fixed: false });

  // ---- Hive: the airship and what hangs on it ----
  const HV_HULL = [[3, -158], [22, -148], [44, -118], [58, -70], [62, -10], [60, 50], [52, 100], [36, 136], [16, 154], [3, 158]];
  SPR.hvHive = A(150, 322, r => {
    const K = airKit(r), C = bossC({ hull: '#66675d', hull2: '#4b4d45', edge: '#86877b' }), skin = airSkin('hive', 152, 324, C, g => {
      for (let y = -154; y < 160; y += 22) { g.fillStyle = (Math.round((y + 154) / 22) % 2) ? 'rgba(20,21,19,0.16)' : 'rgba(210,204,184,0.06)'; g.fillRect(-64, y, 128, 22); g.fillStyle = C.line; g.fillRect(-64, y, 128, 1.2); }
      for (const x of [20, 40]) airLine(g, [[x * 0.4, -156], [x * 0.8, -110], [x, -50], [x, 50], [x * 0.8, 110], [x * 0.4, 156]], C.line, 1.2);
      for (const [y, h] of [[-116, 7], [114, 7]]) { g.fillStyle = C.mark; g.fillRect(-64, y, 128, h); g.fillStyle = '#d3cbb4'; g.fillRect(-64, y + h + 1.4, 128, 1.4); }
      both(s => { for (const [q, c] of [[9, C.mark], [4, '#d3cbb4']]) { g.fillStyle = c; g.beginPath(); g.arc(30 * s, 76, q, 0, TAU); g.fill(); } }); airWear(g, 60, 154, 170, 101, 0.16);
    }, { shine: 0.2, gloss: 12 });
    // tail fins (up the screen), engine cars out on struts
    both(s => {
      K.wing([[20, -132], [66, -150], [62, -137], [20, -106]], skin, { z: 12, t: 3.4, side: s }); K.fin(36 * s, -134, 60 * s, -146, 5, { top: [hexRgb(C.mark2), hexRgb(C.mark)] }, { z: 14, w: 2 });
      K.slab(60 * s, 26, 14, 4, 11, { tone: () => [52, 54, 48] }, { thick: 2 }); K.pod(66 * s, 26, 17, 34, { tone: (u, v) => (v < -14 ? [18, 19, 17] : v < -12 ? [150, 146, 130] : v > 13 ? [40, 30, 24] : Math.abs(v) < 1.6 ? hexRgb(C.mark) : [82, 83, 75]), shine: 0.36 }, { z: 9, h: 9, nose: 0.12, tail: 0.24, thick: 4 });
    });
    K.fuse(HV_HULL, skin, { z: 2, h: 30, p: 0.5, thick: 8 });
    // the walkway down its back, hatches off it, and the honeycomb round the core
    K.slab(0, 4, 11, 290, 32.4, { tone: (u, v) => (Math.abs(u) > 4.2 ? [128, 126, 114] : Math.abs(((v + 600) % 6) - 3) < 0.8 ? [40, 42, 37] : [66, 68, 61]) }, { thick: 1.4 });
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; r.add((u, v) => { const q = Math.max(Math.abs(u) * 0.87 + Math.abs(v) * 0.5, Math.abs(v)); return q > 9.4 ? -1 : 33.6 - (q > 7.4 ? 0 : 1); }, 12, Math.cos(a) * 31, -10 + Math.sin(a) * 31, 0, { tone: (u, v) => { const q = Math.max(Math.abs(u) * 0.87 + Math.abs(v) * 0.5, Math.abs(v)); return q > 7.4 ? [104, 105, 96] : q > 5.4 ? [30, 28, 30] : [178, 78, 114]; }, glow: 0.4 }, { z: 33, thick: 1.4 }); }
    for (const y of [-96, -70, 60, 92]) both(s => hatch(K, 12 * s, y, 7, 9, 31.4)); K.canopy(140, 13, 8, { z: 17, h: 4, glass: 'amber', frames: [-2.4, 2.2] });
  }, { zref: 22, ss: 2 });
  SPR.hvBay = A(28, 32, r => { const K = airKit(r); K.slab(0, 0, 27, 31, 8, { tone: (u, v) => (v > 12.4 ? hexRgb(EN.mark) : Math.abs(u) > 11.6 || Math.abs(v) > 13.4 ? [128, 126, 114] : Math.abs(u) > 9.6 || Math.abs(v) > 11.6 ? [58, 60, 53] : Math.abs(((v + 60) % 5) - 2.5) < 0.7 ? [54, 42, 50] : [20, 20, 19]) }, { thick: 3 }); });
  SPR.hvPod = A(20, 28, r => { const K = airKit(r); K.pod(0, -2, 19, 25, { tone: (u, v) => (Math.abs(v + 5) < 1.7 ? hexRgb(EN.mark) : Math.abs(v + 1) < 0.6 ? [46, 47, 42] : [92, 93, 84]), shine: 0.34 }, { z: 6, h: 8, nose: 0.4, tail: 0.4, thick: 3 }); K.disc(0, 6, 6.4, 13.6, { tone: (u, v) => { const q = Math.hypot(u, v); return q > 5 ? [120, 119, 108] : q > 3.4 ? [20, 20, 20] : [226, 108, 146]; }, glow: 0.5, shine: 0.6 }, { dome: 1.6 }); });
  SPR.hvCore = A(44, 44, r => { const K = airKit(r); K.disc(0, 0, 21, 8, { tone: (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) / TAU * 6; const e = Math.abs(a - Math.round(a)); return q > 18.4 ? [132, 130, 118] : q > 16.6 ? [26, 26, 25] : q > 8.6 ? (e < 0.05 ? [22, 22, 21] : e > 0.42 ? [84, 85, 77] : [106, 106, 97]) : q > 6.8 ? [30, 26, 29] : [232, 112, 150]; }, glow: 0.35, shine: 0.3 }, { dome: 3, thick: 4 }); }, { fixed: false });

  // ---- Cloudbreak: the Zenith ----
  SPR.cbZenith = A(432, 132, r => {
    const K = airKit(r), C = bossC({ hull: '#5b5d56', hull2: '#43453f', edge: '#8a8b80' }), skin = airSkin('zenith', 434, 134, C, g => {
      const L = [[0, -64], [40, -44], [100, -14], [160, 10], [206, 22]]; airPoly(g, [[0, 4], [60, 10], [120, 22], [212, 29], [196, 34], [140, 40], [116, 44], [0, 54]], C.hull2);
      airLine(g, L.map(([x, y]) => [x, y + 2.6]), C.edge, 3.6); airLine(g, L.map(([x, y]) => [x, y + 6]), C.line, 1.2); for (const x of [30, 70, 118, 150, 182]) airLine(g, [[x, zenLead(x)], [x, zenTrail(x)]], C.line, 1.2); airLine(g, [[24, 24], [66, 12], [128, 25], [200, 28]], C.line, 1.1);
      airPoly(g, [[186, 14], [212, 22], [212, 34], [186, 30]], C.mark); both(s => { for (const [q, c] of [[8.6, C.mark], [3.8, '#d3cbb4']]) { g.fillStyle = c; g.beginPath(); g.arc(150 * s, 16, q, 0, TAU); g.fill(); } });
      g.fillStyle = C.mark; g.fillRect(-32, 26, 64, 5); airLine(g, [[10, 12], [14, 30], [4, 50]], '#a8dff0', 2.2); g.strokeStyle = C.line; g.lineWidth = 1.2; g.strokeRect(-15, -24, 30, 36); g.beginPath(); g.moveTo(0, -24); g.lineTo(0, 12); g.stroke(); for (const y of [-14, -2]) { g.fillStyle = C.line; g.fillRect(-15, y, 30, 1); } airWear(g, 200, 62, 190, 111, 0.18);
    }, { lum: coldGlow });
    K.wing(ZEN_HALF, skin, { z: 3, dz: 2, t: 10, tip: 0.3, thick: 4 });
    for (const x of [46, 92]) both(s => { const y = x > 60 ? 8 : 14; K.pod(x * s, y - 3, 25, 48, { tone: (u, v) => (v < -20.4 ? [16, 17, 15] : v < -18 ? [150, 147, 132] : Math.abs(v - 4) < 1.8 ? hexRgb(C.mark) : Math.abs(v + 8) < 0.7 || Math.abs(v - 13) < 0.7 ? [44, 45, 40] : [90, 91, 83]), shine: 0.34, gloss: 14 }, { z: 6, h: 10, nose: 0.14, tail: 0.4, thick: 3 }); K.slab(x * s, zenTrail(x) - 3, 20, 5, 8, { tone: (u, v) => (v < -1.4 ? [140, 137, 124] : [20, 19, 18]) }, { thick: 2 }); });
    K.fuse([[4, -62], [16, -52], [25, -34], [28, -8], [25, 20], [16, 40], [5, 47]], skin, { z: 5, h: 15, p: 0.44, thick: 4 });
    K.canopy(-47, 12, 7.6, { z: 15, h: 3.6, glass: 'blue', frames: [-1.6, 2.4] }); both(s => { hatch(K, 20.4 * s, -16, 6, 12, 17); grille(K, 20 * s, 6, 6, 12, 17); });
  }, { fixed: false, ss: 2 });
  SPR.cbPod = A(16, 28, r => { const K = airKit(r); K.pod(0, -1, 13, 25, { tone: (u, v) => { for (const y of [7.6, 2]) for (const x of [-2.9, 2.9]) if (Math.hypot(u - x, v - y) < 1.8) return [18, 18, 16]; return Math.abs(v + 7) < 1.7 ? hexRgb(EN.mark) : Math.abs(v + 2) < 0.6 ? [48, 49, 44] : [100, 101, 92]; }, shine: 0.34 }, { z: 9, h: 7, nose: 0.3, tail: 0.06, thick: 3 }); });
  SPR.cbLance = A(24, 24, r => { const K = airKit(r); K.disc(0, 0, 10.6, 12, { tone: (u, v) => { const q = Math.hypot(u, v), a = Math.atan2(v, u) / TAU * 8; return q > 8.6 ? (Math.abs(a - Math.round(a)) < 0.13 ? [40, 41, 37] : [128, 127, 115]) : q > 6.4 ? [120, 190, 214] : q > 4.4 ? [22, 24, 25] : [196, 234, 246]; }, glow: 0.5, shine: 0.4 }, { dome: 2.6, thick: 4 }); });
}
