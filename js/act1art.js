'use strict';
// ---------------------------------------------------------------------------
// Art for Act I (missions 2-4) and the friendly forces: Republic units in
// slate with yellow recognition panels, Tinker's Shrike, the paratroop
// transports, Directorate artillery, river and fleet craft, and the three
// bosses (the monitor Bulwark, the carrier Dominion, the transport Condor).
// Same rules as sprites.js: nose-up, painted with paths, snapped later.
// ---------------------------------------------------------------------------

const REP = { dark: '#1a2830', hull: '#2c444c', mid: '#4a6769', light: '#7b958c', id: '#e3c24e', idDark: '#c79a2e' };

// ---- Republic ground units ------------------------------------------------
function drawRTankHull(g) {
  drawTankHull(g, [REP.hull, REP.mid]);
  g.fillStyle = REP.id; g.fillRect(-8.5, 9, 17, 2.4);   // recognition panel on the engine deck
}
function drawRTankTurret(g) {
  drawTankTurret(g, [REP.hull, REP.light]);
  g.fillStyle = REP.id; g.fillRect(-2, 2.5, 4, 3);
}
function drawRTruck(g) {
  g.beginPath(); g.roundRect(-7, -17, 14, 9, 2); fillStroke(g, REP.hull, '#0e0f0d', 0.6);
  g.fillStyle = '#7b958c'; g.fillRect(-5, -16, 10, 2.5);
  g.beginPath(); g.roundRect(-8, -7, 16, 24, 1.5); fillStroke(g, linGrad(g, -8, 0, 8, 0, [REP.hull, REP.mid, REP.hull]), '#0e0f0d', 0.6);
  g.fillStyle = REP.id; g.fillRect(-8, 4, 16, 2.4);
}
// anti-tank gun in a sandbag ring; the gun and shield turn
function drawRGunPit(g) {
  g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fillStyle = '#35322a'; g.fill();
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * TAU;
    if (a > 4.2 && a < 5.2) continue;   // gap where the gun points out (west)
    g.save(); g.translate(Math.cos(a) * 16, Math.sin(a) * 16); g.rotate(a + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, 4.6, 3, 0, 0, TAU); fillStroke(g, i % 2 ? '#7d5f3f' : '#664c34', '#3b2d21', 0.6);
    g.restore();
  }
  g.fillStyle = REP.id; g.fillRect(9, 8, 4, 4);
}
function drawRGun(g) {
  g.fillStyle = '#1b1d1a'; g.fillRect(-1.3, -22, 2.6, 18);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2, -23, 4, 3);
  polyS(g, [[-8, -5], [8, -5], [7, -1], [-7, -1]]); fillStroke(g, REP.mid, '#0e0f0d', 0.6);
  both(s => { g.beginPath(); g.moveTo(2 * s, 0); g.lineTo(7 * s, 9); g.strokeStyle = REP.hull; g.lineWidth = 2; g.stroke(); });
}
// infantry in a zig-zag trench with a sandbag parapet facing west
function drawRTrench(g) {
  const pts = [[-26, -10], [-14, -3], [-4, -11], [8, -3], [18, -11], [27, -4]];
  const line = (w, col, dy = 0) => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y + dy) : g.moveTo(x, y + dy)));
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  };
  g.save(); g.rotate(Math.PI / 2);
  line(11, '#664c34'); line(7, '#2a2018');
  // parapet on the west lip
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    for (let k = 0.15; k < 1; k += 0.3) {
      g.beginPath(); g.ellipse(lerp(x0, x1, k), lerp(y0, y1, k) - 6.5, 3.4, 2.2, Math.atan2(y1 - y0, x1 - x0), 0, TAU);
      fillStroke(g, '#977650', '#4f3b2a', 0.5);
    }
  }
  // helmets
  for (const [x, y] of [[-20, -7], [-9, -7], [2, -7], [12, -7], [22, -7]]) {
    g.beginPath(); g.arc(x, y + 1, 2, 0, TAU); fillStroke(g, REP.light, '#0e0f0d', 0.5);
  }
  g.restore();
  g.fillStyle = REP.id; g.fillRect(6, -24, 4, 4);
}
// paratroopers dug in where they landed, a collapsed canopy beside them
function drawParaSquad(g) {
  g.beginPath(); g.ellipse(-2, 2, 11, 8, 0, 0, TAU); fillStroke(g, '#3b2d21', '#2a2018', 0.6);
  for (const [x, y] of [[-7, 1], [-1, -2], [4, 3]]) { g.beginPath(); g.arc(x, y, 2.2, 0, TAU); fillStroke(g, REP.light, '#0e0f0d', 0.5); }
  g.beginPath(); g.moveTo(8, -9); g.quadraticCurveTo(18, -12, 17, -2); g.quadraticCurveTo(14, 4, 9, 2); g.closePath();
  fillStroke(g, '#d3cbb4', '#88867b', 0.6);
  g.fillStyle = REP.id; g.fillRect(-12, -8, 3, 3);
}
// a parachute seen from above, swinging under its canopy
function drawChute(g) {
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); fillStroke(g, '#d3cbb4', '#88867b', 0.6);
  g.strokeStyle = '#a09c8d'; g.lineWidth = 0.7;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 2.4, 0, TAU); g.fillStyle = '#88867b'; g.fill();
}

// ---- Republic aircraft ----------------------------------------------------
// Tinker's Shrike: your airframe with her green trim and a kestrel flash.
function drawTinkerShrike(g) {
  drawShrike(g);
  both(s => {
    polyS(g, [[21.5, 7.6], [27, 11], [28, 18], [24.5, 18.4]], s); fillStroke(g, '#8fbf5c', '#2f4a22', 0.5);
    g.beginPath(); g.arc(15 * s, 11.5, 1.4, 0, TAU); g.fillStyle = '#8fbf5c'; g.fill();
  });
  polyS(g, [[-3.2, 21], [3.2, 21], [3.6, 23.6], [-3.6, 23.6]]); g.fillStyle = '#8fbf5c'; g.fill();
  g.fillStyle = '#c75b26'; g.fillRect(-0.8, -6, 1.6, 10);   // her rust-red spine stripe
}
// Twin-engine paratroop transport, slate with yellow ID bands.
function drawRTransport(g) {
  const skin = linGrad(g, 0, -10, 0, 12, [REP.light, REP.hull]);
  both(s => {
    polyS(g, [[6, -8], [52, -5], [54, 2], [6, 5]], s); fillStroke(g, skin, '#0e0f0d', 1);
    g.fillStyle = REP.id; g.fillRect(s > 0 ? 40 : -46, -6, 6, 10);
    g.beginPath(); g.roundRect(26 * s - 5, -18, 10, 26, 4); fillStroke(g, REP.mid, '#0e0f0d', 0.8);
    g.beginPath(); g.ellipse(26 * s, -19, 12, 2.4, 0, 0, TAU); fillStroke(g, '#a09c8d', '#494b44', 0.5);
    g.fillStyle = '#383a35'; g.beginPath(); g.arc(26 * s, -19, 2, 0, TAU); g.fill();
    g.beginPath(); g.arc(17 * s, -1, 3, 0, TAU); fillStroke(g, '#2c3f4a', '#0e0f0d', 0.5);
    g.beginPath(); g.arc(17 * s, -1, 1.3, 0, TAU); g.fillStyle = '#d9b13c'; g.fill();
    polyS(g, [[3, 28], [18, 30], [18, 35], [3, 34]], s); fillStroke(g, skin, '#0e0f0d', 0.8);
  });
  symPath(g, [[0, -36], [5.5, -32], [8.5, -20], [9, 18], [6, 30], [3, 37], [0, 38]]);
  fillStroke(g, linGrad(g, -9, 0, 9, 0, [REP.hull, REP.light, '#9fb2a6', REP.mid, REP.dark]), '#0e0f0d', 1);
  g.fillStyle = '#1a2830'; g.fillRect(-4, -32, 8, 3.5);
  g.fillStyle = '#8fb8c9'; g.fillRect(-3, -31.5, 2.4, 1.4);
  g.fillStyle = REP.id; g.fillRect(-9, 14, 18, 3);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (const y of [-14, -4, 6]) { g.beginPath(); g.moveTo(-8, y); g.lineTo(8, y); g.stroke(); }
}

// ---- Directorate ground and river units -----------------------------------
// towed howitzer in a horseshoe pit, trails splayed behind it
function drawHowitzerPit(g) {
  g.beginPath(); g.arc(0, 2, 14, 0, TAU); g.fillStyle = '#35322a'; g.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    if (a > 4.3 && a < 5.15) continue;
    g.save(); g.translate(Math.cos(a) * 17, Math.sin(a) * 15 + 2); g.rotate(a + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, 4.6, 3, 0, 0, TAU); fillStroke(g, i % 2 ? '#86693f' : '#977650', '#4f3b2a', 0.6);
    g.restore();
  }
  g.fillStyle = '#5a2116'; g.fillRect(-12, 10, 6, 4); g.fillRect(-4, 11, 6, 4);   // shell crates
}
function drawHowitzerGun(g) {
  g.fillStyle = '#1e2017'; g.fillRect(-1.8, -30, 3.6, 26);
  g.fillStyle = '#0e0f0d'; g.fillRect(-2.8, -32, 5.6, 4);
  polyS(g, [[-9, -6], [9, -6], [8, 0], [-8, 0]]); fillStroke(g, '#4c5433', '#14150f', 0.7);
  both(s => { g.beginPath(); g.moveTo(2 * s, 1); g.lineTo(9 * s, 14); g.strokeStyle = '#33372c'; g.lineWidth = 2.6; g.stroke(); });
  g.fillStyle = EN_RED; g.fillRect(-3, -3, 6, 2);
}
// a pontoon bridge section across the river: boats under a plank deck
function drawPontoon(g) {
  for (const x of [-48, -24, 0, 24, 48]) {
    g.beginPath(); g.roundRect(x - 8, -11, 16, 22, 6); fillStroke(g, '#33372c', '#0e0f0d', 0.8);
  }
  g.fillStyle = '#7d5f3f'; g.fillRect(-58, -6, 116, 12);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
  for (let x = -54; x < 58; x += 6) { g.beginPath(); g.moveTo(x, -6); g.lineTo(x, 6); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(-58, -7, 4, 14); g.fillRect(54, -7, 4, 14);
}
// assault boat crossing the river
function drawAssaultBoat(g) {
  symPath(g, [[0, -16], [5, -11], [6.5, 4], [6, 14], [0, 15]]);
  fillStroke(g, linGrad(g, -6, 0, 6, 0, ['#33372c', '#5e6450', '#33372c']), '#0e0f0d', 0.8);
  for (const y of [-6, 0, 6]) both(s => { g.beginPath(); g.arc(2.6 * s, y, 1.8, 0, TAU); g.fillStyle = '#4c5433'; g.fill(); });
  g.fillStyle = EN_RED; g.fillRect(-3, 10, 6, 2);
}

// River monitor Bulwark: a low, wide armored barge with two big gun houses
// and a rocket casemate amidships. Bows north.
function drawMonitor(g) {
  symPath(g, [[0, -112], [14, -104], [30, -70], [34, -20], [34, 70], [30, 100], [18, 112], [0, 114]]);
  fillStroke(g, linGrad(g, -34, 0, 34, 0, ['#2e302b', '#5c5d55', '#6c6e64', '#4a4c46', '#25271f']), '#0b0c0a', 1.4);
  symPath(g, [[0, -100], [11, -94], [25, -64], [28, -20], [28, 66], [24, 94], [14, 104], [0, 106]]);
  g.fillStyle = '#45473f'; g.fill();
  // armor belt rivets and plate seams
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2;
  for (let y = -88; y < 100; y += 12) { g.beginPath(); g.moveTo(-26, y); g.lineTo(26, y); g.stroke(); }
  g.fillStyle = '#88867b';
  for (let y = -80; y < 96; y += 16) both(s => g.fillRect(s * 30 - 1, y, 2, 2));
  // rust streaks
  g.fillStyle = 'rgba(126,47,27,0.5)';
  for (const y of [-60, -10, 40, 84]) { g.fillRect(-33, y, 3, 12); g.fillRect(30, y + 14, 3, 10); }
  // casemate
  g.beginPath(); g.roundRect(-20, -18, 40, 40, 5); fillStroke(g, linGrad(g, -20, 0, 20, 0, ['#383a35', '#717068', '#383a35']), '#0b0c0a', 1.2);
  // funnel and the red band
  g.beginPath(); g.ellipse(0, 36, 8, 10, 0, 0, TAU); fillStroke(g, '#292b27', '#0b0c0a', 1);
  g.beginPath(); g.ellipse(0, 36, 5, 7, 0, 0, TAU); g.fillStyle = '#0e0f0d'; g.fill();
  g.fillStyle = EN_RED; g.fillRect(-8, 28, 16, 3);
  // barbettes
  for (const y of [-64, 70]) { g.beginPath(); g.arc(0, y, 17, 0, TAU); fillStroke(g, '#292b27', '#0b0c0a', 1); }
  for (const y of [-38, 46]) both(s => { g.beginPath(); g.arc(20 * s, y, 7, 0, TAU); g.fillStyle = '#292b27'; g.fill(); });
}
function drawMonitorTurret(g) {
  both(s => { g.fillStyle = '#1b1d1a'; g.fillRect(s * 5 - 2.2, -34, 4.4, 26); g.fillStyle = '#0b0c0a'; g.fillRect(s * 5 - 2.8, -36, 5.6, 4); });
  polyS(g, [[-13, -10], [-9, -15], [9, -15], [13, -10], [14, 10], [10, 15], [-10, 15], [-14, 10]]);
  fillStroke(g, linGrad(g, -14, -15, 14, 15, ['#88867b', '#383a35']), '#0b0c0a', 1.2);
  g.fillStyle = EN_RED; g.fillRect(-10, 8, 20, 3);
  g.beginPath(); g.arc(-5, 1, 3, 0, TAU); fillStroke(g, '#292b27', '#0b0c0a', 0.6);
}
// box launcher for marked rockets
function drawRocketRack(g) {
  g.beginPath(); g.roundRect(-10, -12, 20, 24, 2); fillStroke(g, '#4c5433', '#14150f', 0.8);
  g.fillStyle = '#0e0f0d';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { g.beginPath(); g.arc(-5.5 + c * 5.5, -6 + r * 6, 1.8, 0, TAU); g.fill(); }
  g.fillStyle = EN_RED; g.fillRect(-10, 9, 20, 3);
}

// ---- the fleet (Operation Undertow) ---------------------------------------
// Cargo ship at anchor: four hatches, derricks, bridge aft.
function drawFreighter(g) {
  symPath(g, [[0, -104], [12, -92], [26, -60], [28, -10], [28, 80], [24, 98], [14, 104], [0, 105]]);
  fillStroke(g, linGrad(g, -28, 0, 28, 0, ['#2a2018', '#5a4a33', '#664c34', '#4f3b2a', '#2a2018']), '#0e0f0d', 1.2);
  g.fillStyle = '#3b2d21'; g.fillRect(-22, -70, 44, 136);
  for (const y of [-60, -28, 4, 36]) {
    g.beginPath(); g.rect(-15, y, 30, 22); fillStroke(g, '#4c5433', '#14150f', 0.8);
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
    for (let x = -12; x < 15; x += 5) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke(); }
  }
  for (const y of [-34, 30]) both(s => { g.beginPath(); g.moveTo(0, y); g.lineTo(18 * s, y - 10); g.strokeStyle = '#88867b'; g.lineWidth = 1.6; g.stroke(); });
  g.beginPath(); g.roundRect(-20, 66, 40, 26, 3); fillStroke(g, '#a09c8d', '#383a35', 1);
  g.fillStyle = '#22353e'; g.fillRect(-16, 68, 32, 3);
  g.beginPath(); g.ellipse(0, 82, 6, 7, 0, 0, TAU); fillStroke(g, '#292b27', '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-6, 76, 12, 2.5);
  g.fillStyle = 'rgba(126,47,27,0.55)';
  for (const y of [-80, -30, 20, 70]) { g.fillRect(-27, y, 3, 12); g.fillRect(24, y + 8, 3, 10); }
}
// Corvette: small escort with a gun forward and a searchlight tower.
function drawCorvette(g) {
  symPath(g, [[0, -66], [8, -52], [15, -24], [16, 30], [13, 54], [7, 64], [0, 65]]);
  fillStroke(g, linGrad(g, -16, 0, 16, 0, ['#383a35', '#717068', '#88867b', '#5c5d55', '#292b27']), '#0e0f0d', 1.1);
  g.fillStyle = '#4a4c46'; g.fillRect(-11, -40, 22, 90);
  g.beginPath(); g.roundRect(-10, -12, 20, 26, 3); fillStroke(g, '#a09c8d', '#383a35', 0.9);
  g.fillStyle = '#22353e'; g.fillRect(-8, -10, 16, 3);
  g.beginPath(); g.ellipse(0, 26, 5, 7, 0, 0, TAU); fillStroke(g, '#292b27', '#0e0f0d', 0.8);
  g.fillStyle = EN_RED; g.fillRect(-5, 20, 10, 2.4);
  g.beginPath(); g.arc(0, -42, 8, 0, TAU); g.fillStyle = '#383a35'; g.fill();
  g.beginPath(); g.arc(0, 44, 6, 0, TAU); g.fillStyle = '#383a35'; g.fill();
}
function drawSearchlight(g) {
  g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); fillStroke(g, '#5c5d55', '#0e0f0d', 0.8);
  g.beginPath(); g.ellipse(0, -3, 5, 3, 0, 0, TAU); fillStroke(g, '#ebe2c8', '#88867b', 0.6);
}
// Supply dump on the beach: crate stacks under a camouflage net.
function drawDump(g) {
  for (const [x, y, w, h] of [[-18, -14, 16, 12], [0, -16, 18, 14], [-16, 2, 14, 14], [2, 2, 16, 12], [-4, -2, 10, 8]]) {
    g.beginPath(); g.rect(x, y, w, h); fillStroke(g, '#5c5f4a', '#14150f', 0.8);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
  }
  g.strokeStyle = 'rgba(66,79,46,0.85)'; g.lineWidth = 1.2;
  for (let i = -20; i <= 20; i += 5) { g.beginPath(); g.moveTo(i, -18); g.lineTo(i + 8, 16); g.stroke(); g.beginPath(); g.moveTo(-20, i); g.lineTo(20, i - 4); g.stroke(); }
  g.fillStyle = EN_RED; g.fillRect(4, -12, 6, 3);
}

// Fleet carrier Dominion: a long flight deck, the island to starboard, a
// deck park of fighters forward. Bows north.
function drawCarrier(g) {
  // hull under the deck overhang
  symPath(g, [[0, -200], [26, -186], [48, -130], [54, -40], [54, 150], [46, 196], [0, 204]]);
  fillStroke(g, linGrad(g, -54, 0, 54, 0, ['#25271f', '#494b44', '#5c5d55', '#383a35', '#1b1d1a']), '#0b0c0a', 1.4);
  // flight deck
  g.beginPath(); g.moveTo(-14, -205); g.lineTo(14, -205); g.lineTo(44, -170); g.lineTo(48, 198); g.lineTo(-48, 198); g.lineTo(-44, -170); g.closePath();
  fillStroke(g, '#3e3f39', '#0e0f0d', 1.2);
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
  for (let y = -190; y < 196; y += 14) { g.beginPath(); g.moveTo(-46, y); g.lineTo(46, y); g.stroke(); }
  // deck markings
  g.setLineDash([10, 8]); g.strokeStyle = '#d3cbb4'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(-6, -190); g.lineTo(-6, 190); g.stroke(); g.setLineDash([]);
  g.strokeStyle = '#c79a2e'; g.lineWidth = 1.4;
  for (const y of [150, 162, 174]) { g.beginPath(); g.moveTo(-36, y); g.lineTo(24, y); g.stroke(); }
  g.fillStyle = '#d3cbb4'; g.fillRect(-30, 186, 48, 4);
  // elevators
  for (const y of [-120, 40]) { g.fillStyle = '#2e302b'; g.fillRect(-36, y, 28, 26); g.strokeStyle = '#c79a2e'; g.strokeRect(-36, y, 28, 26); }
  // island
  g.beginPath(); g.roundRect(30, -40, 18, 76, 3); fillStroke(g, linGrad(g, 30, 0, 48, 0, ['#717068', '#a09c8d', '#5c5d55']), '#1b1d1a', 1);
  g.fillStyle = '#22353e'; g.fillRect(32, -36, 14, 4);
  g.beginPath(); g.ellipse(39, 14, 6, 9, 0, 0, TAU); fillStroke(g, '#292b27', '#0b0c0a', 0.8);
  g.fillStyle = EN_RED; g.fillRect(33, 6, 12, 3);
  // red deck stripe and the big white number
  g.fillStyle = EN_RED; g.fillRect(-48, -170, 4, 360); g.fillRect(44, -170, 4, 360);
}
// a fighter parked on the deck (static, part of the carrier's ground units)
function drawDeckJet(g) {
  drawDart(g);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-19, -2, 38, 2);
}

// ---- Greywater: the heavy transport Condor --------------------------------
// Four-engine heavy transport climbing out to the north. The engines are
// separate targets (drawn on top), so the airframe here has bare nacelles.
const CONDOR_ENGINES = [-84, -46, 46, 84];
function drawCondor(g) {
  const skin = linGrad(g, 0, -20, 0, 26, ['#5c5d55', '#292b27']);
  both(s => {
    polyS(g, [[12, -16], [110, -2], [112, 8], [102, 12], [12, 12]], s); fillStroke(g, skin, '#0b0c0a', 1.2);
    polyS(g, [[12, -16], [110, -2], [110, 3], [12, -10]], s); g.fillStyle = EN_RED; g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
    for (const x of [30, 64, 96]) { g.beginPath(); g.moveTo(x * s, -14 + (x - 12) * 0.13); g.lineTo(x * s, 11); g.stroke(); }
    polyS(g, [[5, 52], [38, 58], [38, 66], [5, 64]], s); fillStroke(g, skin, '#0b0c0a', 1);
  });
  symPath(g, [[0, -72], [9, -64], [16, -40], [17, 40], [12, 62], [5, 72], [0, 73]]);
  fillStroke(g, linGrad(g, -17, 0, 17, 0, ['#25271f', '#5c5d55', '#717068', '#494b44', '#1b1d1a']), '#0b0c0a', 1.3);
  g.fillStyle = '#1b1d1a'; g.fillRect(-8, -64, 16, 5);
  g.fillStyle = '#efb055'; g.fillRect(-6, -63, 4, 2);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2;
  for (let y = -46; y < 60; y += 14) { g.beginPath(); g.moveTo(-15, y); g.lineTo(15, y); g.stroke(); }
  // loading ramp at the tail
  g.fillStyle = '#383a35'; g.fillRect(-9, 56, 18, 12);
  g.fillStyle = EN_RED; g.fillRect(-17, 20, 34, 3);
}
function drawCondorEngine(g) {
  g.beginPath(); g.roundRect(-7, -22, 14, 34, 5); fillStroke(g, linGrad(g, -7, 0, 7, 0, ['#292b27', '#717068', '#292b27']), '#0b0c0a', 1);
  g.beginPath(); g.ellipse(0, -23, 16, 3, 0, 0, TAU); fillStroke(g, '#88867b', '#383a35', 0.6);
  g.beginPath(); g.arc(0, -23, 3, 0, TAU); g.fillStyle = '#1b1d1a'; g.fill();
  g.fillStyle = '#0e0f0d'; g.fillRect(-3, 9, 6, 4);
}

function buildAct1Sprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.rtank = P(30, 38, drawRTankHull);
  SPR.rtankTurret = P(18, 40, drawRTankTurret);
  SPR.rtruck = P(20, 38, drawRTruck);
  SPR.rgunPit = P(42, 42, drawRGunPit);
  SPR.rgun = P(20, 50, drawRGun);
  SPR.rtrench = P(34, 62, drawRTrench);
  SPR.paraSquad = P(40, 30, drawParaSquad);
  SPR.chute = P(24, 24, drawChute, { dither: 0 });
  SPR.wing = P(60, 68, drawTinkerShrike);
  SPR.rtransport = P(112, 80, drawRTransport);
  SPR.howBase = P(42, 40, drawHowitzerPit);
  SPR.howGun = P(22, 66, drawHowitzerGun);
  SPR.pontoon = P(122, 26, drawPontoon);
  SPR.aboat = P(16, 34, drawAssaultBoat);
  SPR.monitor = P(72, 232, drawMonitor);
  SPR.monTurret = P(32, 74, drawMonitorTurret);
  SPR.rocketRack = P(24, 28, drawRocketRack);
  SPR.freighter = P(60, 214, drawFreighter);
  SPR.corvette = P(36, 134, drawCorvette);
  SPR.searchlight = P(16, 16, drawSearchlight);
  SPR.dump = P(44, 40, drawDump);
  SPR.carrier = P(112, 414, drawCarrier);
  SPR.deckJet = P(44, 48, drawDeckJet);
  SPR.condor = P(228, 150, drawCondor);
  SPR.condorEngine = P(34, 50, drawCondorEngine);
  SPR.strikeMissile = P(12, 32, g => {
    g.beginPath(); g.roundRect(-3, -14, 6, 26, 2.5); fillStroke(g, '#d3cbb4', '#494b44', 0.5);
    g.fillStyle = EN_RED; g.fillRect(-3, -14, 6, 6); g.fillRect(-3, -2, 6, 3);
    both(s => { polyS(g, [[2.6, 5], [7, 12], [2.6, 12]], s); g.fillStyle = '#5c5d55'; g.fill(); });
  });
}
