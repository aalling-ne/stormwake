'use strict';
// ---------------------------------------------------------------------------
// Act I's aircraft, drawn flat: Tinker's Shrike, the paratroop transports and
// their parachutes, a fighter on the Dominion's deck, and the transport
// Condor. (Its ground units and ships are models: act1models.js.)
// Same rules as sprites.js: nose-up, painted with paths, snapped later.
// ---------------------------------------------------------------------------

const REP = { dark: '#1a2830', hull: '#2c444c', mid: '#4a6769', light: '#7b958c', id: '#e3c24e', idDark: '#c79a2e' };

// ---- Republic ground units ------------------------------------------------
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

// ---- the fleet (Operation Undertow) ---------------------------------------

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
  SPR.chute = P(24, 24, drawChute, { dither: 0 });
  SPR.wing = P(60, 68, drawTinkerShrike);
  SPR.rtransport = P(112, 80, drawRTransport);
  SPR.deckJet = P(44, 48, drawDeckJet);
  SPR.condor = P(228, 150, drawCondor);
  SPR.condorEngine = P(34, 50, drawCondorEngine);
  SPR.strikeMissile = P(12, 32, g => {
    g.beginPath(); g.roundRect(-3, -14, 6, 26, 2.5); fillStroke(g, '#d3cbb4', '#494b44', 0.5);
    g.fillStyle = EN_RED; g.fillRect(-3, -14, 6, 6); g.fillRect(-3, -2, 6, 3);
    both(s => { polyS(g, [[2.6, 5], [7, 12], [2.6, 12]], s); g.fillStyle = '#5c5d55'; g.fill(); });
  });
}
