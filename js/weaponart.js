'use strict';
// ---------------------------------------------------------------------------
// Weapon art: the stores bolted onto the Shrike (in flight and in the hangar),
// the player's projectile sprites, and the hangar / Quartermaster icons.
// Stores are drawn nose-up in the Shrike's own units (it is about 60 wide):
// main-weapon pods at (±19.5, 11), special-weapon stores at (±11.5, 5) or on
// the centreline.
// ---------------------------------------------------------------------------

function vRocket(g, x, y, len = 12, w = 2.6, band = '#c79a2e') {
  g.beginPath(); g.roundRect(x - w / 2, y - len / 2, w, len, w / 2); fillStroke(g, '#a09c8d', '#383a35', 0.4);
  g.fillStyle = band; g.fillRect(x - w / 2, y - len / 2 + 1.6, w, 1.6);
  both(s => { polyS(g, [[x + s * w / 2, y + len / 2 - 3], [x + s * (w / 2 + 1.8), y + len / 2], [x + s * w / 2, y + len / 2]]); g.fillStyle = '#383a35'; g.fill(); });
}
function vSeeker(g, x, y, len = 16, w = 2.4) {
  g.beginPath(); g.roundRect(x - w / 2, y - len / 2, w, len, w / 2); fillStroke(g, '#d3cbb4', '#5c5d55', 0.4);
  g.beginPath(); g.arc(x, y - len / 2 + 1.2, w / 2, 0, TAU); g.fillStyle = '#8fb8c9'; g.fill();
  both(s => {
    polyS(g, [[x + s * w / 2, y - len / 2 + 4], [x + s * (w / 2 + 1.3), y - len / 2 + 5.5], [x + s * w / 2, y - len / 2 + 6]]); g.fillStyle = '#5c5d55'; g.fill();
    polyS(g, [[x + s * w / 2, y + len / 2 - 4], [x + s * (w / 2 + 2.2), y + len / 2], [x + s * w / 2, y + len / 2]]); g.fill();
  });
}
const holes = (g, x, y, pts, r, color = '#1b1d1a') => {
  g.fillStyle = color;
  for (const [dx, dy] of pts) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, TAU); g.fill(); }
};
function vPod(g, x, y) {
  g.beginPath(); g.roundRect(x - 2.6, y - 6.5, 5.2, 13, 2); fillStroke(g, '#4c5433', '#1b1d1a', 0.5);
  holes(g, x, y, [[-1.1, -5], [1.1, -5], [0, -3.6]], 0.8);
  g.fillStyle = '#c79a2e'; g.fillRect(x - 2.6, y + 2, 5.2, 1.2);
}
function vClusterPod(g, x, y) {
  g.beginPath(); g.roundRect(x - 3.2, y - 7, 6.4, 14, 2.4); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
  holes(g, x, y, [[-1.5, -5.4], [0, -5.4], [1.5, -5.4], [-0.8, -4], [0.8, -4], [-1.5, -2.6], [0, -2.6], [1.5, -2.6]], 0.55);
  g.fillStyle = '#e3c24e'; g.fillRect(x - 3.2, y + 2.4, 6.4, 1);
}
function vFlakPod(g, x, y) {
  g.fillStyle = '#1b1d1a'; g.fillRect(x - 0.8, y - 13, 1.6, 7);
  g.fillStyle = '#383a35'; g.fillRect(x - 1.3, y - 13.5, 2.6, 1.6);
  g.beginPath(); g.roundRect(x - 2.8, y - 6.5, 5.6, 13, 2); fillStroke(g, '#636e40', '#1b1d1a', 0.5);
  g.fillStyle = '#a3421f'; g.fillRect(x - 2.8, y + 1, 5.6, 1.2);
}
function vMicroBox(g, x, y) {
  g.beginPath(); g.rect(x - 3, y - 6, 6, 12); fillStroke(g, '#4c5433', '#1b1d1a', 0.5);
  for (let r = 0; r < 3; r++) for (const c of [-1.4, 1.4]) {
    g.fillStyle = '#1b1d1a'; g.fillRect(x + c - 0.9, y - 5 + r * 2.6, 1.8, 1.8);
    g.fillStyle = '#8fb8c9'; g.fillRect(x + c - 0.5, y - 4.6 + r * 2.6, 1, 1);
  }
}
function vArcCoil(g, x, y) {
  g.beginPath(); g.roundRect(x - 1.6, y - 9, 3.2, 17, 1.4); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
  g.fillStyle = '#c75b26'; for (let i = 0; i < 4; i++) g.fillRect(x - 2.4, y - 5 + i * 2.6, 4.8, 1.2);
  g.beginPath(); g.arc(x, y - 9.5, 1.8, 0, TAU); fillStroke(g, '#8fb8c9', '#2c444c', 0.4);
}
function vDrone(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  polyS(g, [[0, -9], [3, -2], [10, 4], [10, 6.5], [2.5, 5.5], [0, 8], [-2.5, 5.5], [-10, 6.5], [-10, 4], [-3, -2]]);
  fillStroke(g, linGrad(g, -10, 0, 10, 0, ['#5c5d55', '#88867b', '#5c5d55']), '#1b1d1a', 0.6);
  g.fillStyle = '#5d8aa0'; g.fillRect(-1.2, -5, 2.4, 3);
  g.fillStyle = '#c79a2e'; g.fillRect(-9.5, 4.2, 2, 1.2); g.fillRect(7.5, 4.2, 2, 1.2);
  g.restore();
}
function vRocketPod(g, x, y) {
  g.beginPath(); g.roundRect(x - 3, y - 7, 6, 14, 2.6); fillStroke(g, '#383a35', '#1b1d1a', 0.5);
  holes(g, x, y, [[-1.3, -5.3], [1.3, -5.3], [0, -4], [-1.3, -2.7], [1.3, -2.7]], 0.7, '#0e0f0d');
  g.fillStyle = '#b8483a'; g.fillRect(x - 3, y + 1.5, 6, 1.3);
}
function vBomblet(g, x, y, s = 1) {
  g.beginPath(); g.ellipse(x, y, 1.5 * s, 2.8 * s, 0, 0, TAU); fillStroke(g, '#636e40', '#1b1d1a', 0.4);
  g.fillStyle = '#383a35'; g.fillRect(x - 1.6 * s, y + 2.2 * s, 3.2 * s, 1.2 * s);
}
function vBombletRack(g, x, y) {
  g.fillStyle = '#292b27'; g.fillRect(x - 3.6, y - 5.6, 7.2, 11.2);
  for (const [dx, dy] of [[-1.8, -2.8], [1.8, -2.8], [-1.8, 2.8], [1.8, 2.8]]) vBomblet(g, x + dx, y + dy, 0.9);
}
function vMoab(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  both(k => { polyS(g, [[k * 3, 10], [k * 7, 16], [k * 7, 18], [k * 2, 16]]); fillStroke(g, '#4c5433', '#1b1d1a', 0.4); });
  g.beginPath(); g.roundRect(-4.4, -14, 8.8, 30, 4.2); fillStroke(g, linGrad(g, -4.4, 0, 4.4, 0, ['#4c5433', '#76804c', '#4c5433']), '#1b1d1a', 0.6);
  g.fillStyle = '#c79a2e'; g.fillRect(-4.4, -9, 8.8, 1.8);
  g.fillStyle = '#383a35'; g.fillRect(-4.4, 9, 8.8, 1.2);
  g.restore();
}
function vIronBomb(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  both(k => { polyS(g, [[k * 2.5, 8], [k * 6, 13], [k * 6, 14.5], [k * 1.5, 13]]); fillStroke(g, '#383a35', '#1b1d1a', 0.5); });
  g.beginPath(); g.ellipse(0, 0, 4, 11.5, 0, 0, TAU); fillStroke(g, linGrad(g, -4, 0, 4, 0, ['#383a35', '#5c5d55', '#383a35']), '#1b1d1a', 0.6);
  g.fillStyle = '#e3c24e'; g.fillRect(-3.6, -6.5, 7.2, 1.4);
  g.restore();
}
function vJdam(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  both(k => { polyS(g, [[k * 2, 7], [k * 7, 12], [k * 7, 14], [k * 1.5, 13]]); fillStroke(g, '#88867b', '#1b1d1a', 0.5); });
  g.beginPath(); g.roundRect(-3.2, -11, 6.4, 22, 3); fillStroke(g, linGrad(g, -3.2, 0, 3.2, 0, ['#5c5d55', '#a09c8d', '#5c5d55']), '#1b1d1a', 0.6);
  both(k => { g.fillStyle = '#5c5d55'; g.fillRect(k > 0 ? 3.2 : -4.6, -2, 1.4, 7); });
  g.fillStyle = '#e3c24e'; g.fillRect(-3.2, -8, 6.4, 1.3);
  g.beginPath(); g.arc(0, -10, 1.6, 0, TAU); g.fillStyle = '#8fb8c9'; g.fill();
  g.restore();
}
function vCanister(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  both(k => { polyS(g, [[k * 2.5, 9], [k * 6.5, 14], [k * 6.5, 15.5], [k * 1.5, 14]]); fillStroke(g, '#4c5433', '#1b1d1a', 0.4); });
  g.beginPath(); g.roundRect(-3.8, -13, 7.6, 26, 3.5); fillStroke(g, linGrad(g, -3.8, 0, 3.8, 0, ['#4c5433', '#8c935a', '#4c5433']), '#1b1d1a', 0.6);
  g.fillStyle = '#1b1d1a'; for (const yy of [-5, 0, 5]) g.fillRect(-3.8, yy, 7.6, 0.8);
  g.fillStyle = '#e3c24e'; g.fillRect(-3.8, -10, 7.6, 1.4);
  g.restore();
}
// a long rail with four missile noses peeking out of its front
function vVolleyRail(g, x, y, n = 2) {
  g.beginPath(); g.roundRect(x - 3.2, y - 6, 6.4, 13, 1.6); fillStroke(g, '#383a35', '#1b1d1a', 0.5);
  for (const dx of [-1.5, 1.5]) for (let k = 0; k < n; k++) {
    g.beginPath(); g.roundRect(x + dx - 0.9, y - 9 + k * 2.2, 1.8, 5, 0.9); fillStroke(g, '#ebe2c8', '#5c5d55', 0.3);
    g.fillStyle = '#b8483a'; g.fillRect(x + dx - 0.9, y - 6.6 + k * 2.2, 1.8, 0.8);
  }
  g.fillStyle = '#b8483a'; g.fillRect(x - 3.2, y + 3, 6.4, 1.2);
}
function vNapalmCan(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.ellipse(0, 0, 3.4, 9.5, 0, 0, TAU); fillStroke(g, linGrad(g, -3.4, 0, 3.4, 0, ['#76787a', '#c3c0b0', '#76787a']), '#1b1d1a', 0.5);
  g.fillStyle = '#383a35'; g.fillRect(-3.2, 5.5, 6.4, 1.2);
  g.fillStyle = '#c75b26'; g.fillRect(-3.2, -4.5, 6.4, 1.4);
  g.restore();
}
// a jamming pod on a wingtip: a cylinder with a pair of blade aerials
function vEcmPod(g, x, y) {
  g.beginPath(); g.roundRect(x - 1.6, y - 6, 3.2, 12, 1.4); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
  g.fillStyle = '#8fb8c9'; g.fillRect(x - 1.6, y - 6, 3.2, 1.6);
  g.fillStyle = '#1b1d1a'; g.fillRect(x - 0.4, y + 1, 0.8, 4);
}
function vEmpPod(g, x, y) {
  g.beginPath(); g.ellipse(x, y, 5.2, 9, 0, 0, TAU); fillStroke(g, '#383a35', '#1b1d1a', 0.6);
  g.beginPath(); g.ellipse(x, y - 1, 3.2, 5.6, 0, 0, TAU); fillStroke(g, '#5d8aa0', '#2c444c', 0.4);
  g.strokeStyle = '#8fb8c9'; g.lineWidth = 0.6;
  g.beginPath(); g.moveTo(x - 1.6, y - 4); g.lineTo(x + 0.8, y - 1.5); g.lineTo(x - 0.8, y + 0.5); g.lineTo(x + 1.6, y + 3); g.stroke();
  g.fillStyle = '#ebe2c8'; g.fillRect(x - 0.6, y - 5.4, 1.2, 1.2);
}

// the splitter's carrier: a fat body with a petalled nose
function vSplitter(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  both(k => { polyS(g, [[k * 2.6, 6], [k * 5.6, 11], [k * 5.6, 12.5], [k * 2, 11.5]]); fillStroke(g, '#5c5d55', '#1b1d1a', 0.4); });
  g.beginPath(); g.roundRect(-2.8, -11, 5.6, 23, 2.6); fillStroke(g, linGrad(g, -2.8, 0, 2.8, 0, ['#88867b', '#d3cbb4', '#88867b']), '#383a35', 0.5);
  g.strokeStyle = '#5c5d55'; g.lineWidth = 0.5;
  for (const dx of [-1.2, 0, 1.2]) { g.beginPath(); g.moveTo(dx, -10.6); g.lineTo(dx * 1.3, -5.5); g.stroke(); }
  g.fillStyle = '#e3c24e'; g.fillRect(-2.8, -4.6, 5.6, 1.3);
  g.fillStyle = '#383a35'; g.fillRect(-2.8, 5, 5.6, 1);
  g.restore();
}
// the plasma projector's containment pods
function vPlasmaPod(g, x, y) {
  g.beginPath(); g.roundRect(x - 3.2, y - 7.5, 6.4, 15, 2.8); fillStroke(g, '#383a35', '#1b1d1a', 0.5);
  g.beginPath(); g.ellipse(x, y - 2.5, 2, 3.6, 0, 0, TAU); fillStroke(g, '#9a7aa6', '#2c2030', 0.4);
  g.fillStyle = '#ebe2c8'; g.fillRect(x - 0.6, y - 4, 1.2, 1.6);
  g.fillStyle = '#c2577a'; for (const dy of [3, 5]) g.fillRect(x - 3.2, y + dy, 6.4, 0.9);
}
// the scythe's emitter: a long lens bar under the belly
function vScytheEmitter(g, x, y) {
  g.beginPath(); g.roundRect(x - 2.6, y - 9, 5.2, 18, 1.6); fillStroke(g, '#383a35', '#1b1d1a', 0.5);
  g.beginPath(); g.roundRect(x - 1.4, y - 7.5, 2.8, 11, 1.2); fillStroke(g, '#e08236', '#5a2116', 0.4);
  g.fillStyle = '#fff6d6'; g.fillRect(x - 0.5, y - 7, 1, 9);
  g.fillStyle = '#5c5d55'; g.fillRect(x - 2.6, y + 5, 5.2, 1.2);
}
// the air strike's beacon: a slim pod with a whip aerial and a red strobe
function vBeaconPod(g, x, y) {
  g.beginPath(); g.roundRect(x - 1.8, y - 7, 3.6, 14, 1.6); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
  g.fillStyle = '#b8483a'; g.fillRect(x - 1.1, y - 6.6, 2.2, 2);
  g.strokeStyle = '#1b1d1a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x + 1.2, y + 2); g.lineTo(x + 4.5, y + 9); g.stroke();
  g.fillStyle = '#d9b13c'; g.fillRect(x - 1.8, y + 1.5, 3.6, 1);
}
// A Republic heavy bomber, nose up: four podded jets on a long straight wing.
function drawRBomberSpr(g) {
  const metal = linGrad(g, -50, 0, 50, 0, ['#4f5442', '#7b8063', '#4f5442']);
  // wings and tailplane
  both(s => {
    polyS(g, [[4, -6], [50, 2], [50, 7], [4, 9]], s); fillStroke(g, metal, '#1b1d1a', 0.7);
    polyS(g, [[3, 26], [18, 30], [18, 33], [3, 33]], s); fillStroke(g, metal, '#1b1d1a', 0.6);
  });
  // engine pods hung ahead of the wing
  both(s => {
    for (const ex of [13, 27]) {
      g.beginPath(); g.roundRect(s * ex - 2.8, -12, 5.6, 17, 2.4); fillStroke(g, '#5c5d55', '#1b1d1a', 0.6);
      g.fillStyle = '#1b1d1a'; g.fillRect(s * ex - 2, -12, 4, 2);
      g.fillStyle = '#383a35'; g.fillRect(s * ex - 2.4, 3, 4.8, 1.4);
    }
  });
  // fuselage
  g.beginPath(); g.roundRect(-4.6, -32, 9.2, 66, 4.4); fillStroke(g, linGrad(g, -4.6, 0, 4.6, 0, ['#4f5442', '#8c935a', '#4f5442']), '#1b1d1a', 0.7);
  g.beginPath(); g.ellipse(0, -28, 3, 4.4, 0, 0, TAU); fillStroke(g, '#8fb8c9', '#2c444c', 0.5);
  g.fillStyle = '#ebe2c8'; g.fillRect(-1, -30, 1.4, 2.4);
  polyS(g, [[0, 24], [1.6, 26], [1.6, 35], [-1.6, 35], [-1.6, 26]]); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
  // roundels and a pale band
  both(s => {
    g.beginPath(); g.arc(38 * s, 3.5, 3.4, 0, TAU); fillStroke(g, '#2c3f4a', '#111', 0.5);
    g.beginPath(); g.arc(38 * s, 3.5, 1.5, 0, TAU); g.fillStyle = '#d9b13c'; g.fill();
  });
  g.fillStyle = '#c4aa74'; g.fillRect(-4.6, 14, 9.2, 2);
}

// The auto-gun and the tracking railgun sit in a chin turret at the nose
// tip, clear of the canopy; their barrels are drawn apart from the jet so
// they can swing to where the gun is really aiming. y: the turret's pivot
// below the jet's centre; len: pivot to muzzle.
const GUN_TURRET = { auto: { y: -30, len: 10.5 }, tracker: { y: -30, len: 13.5 } };
function gunTurret(g) { return g.trk ? GUN_TURRET.tracker : g.track ? GUN_TURRET.auto : null; }
// where a turret gun's rounds leave the muzzle
function turretMuzzle(p, T, a = p.gunAng) { return { x: p.x + Math.sin(a) * T.len, y: p.y + T.y - Math.cos(a) * T.len }; }

// a turret's barrel, pointing up from its pivot
function drawGunBarrel(g, id) {
  if (id === 'auto') {
    g.fillStyle = '#5c5d55'; g.fillRect(-1.2, -10.5, 1.2, 9);          // lit down one side, so it shows against its own outline
    g.fillStyle = '#292b27'; g.fillRect(0, -10.5, 1.2, 9);
    g.fillStyle = '#88867b'; g.fillRect(-1.4, -10.8, 1.4, 1.8);
    g.fillStyle = '#5c5d55'; g.fillRect(0, -10.8, 1.4, 1.8);
  } else if (id === 'tracker') {
    both(s => { g.fillStyle = '#383a35'; g.fillRect(1.15 * s - 0.75, -13.5, 1.5, 12); });
    g.fillStyle = '#5d8aa0'; g.fillRect(-1.8, -10.5, 3.6, 1.2); g.fillRect(-1.8, -6.5, 3.6, 1.2);
    g.fillStyle = '#8fb8c9'; g.fillRect(-0.5, -14.5, 1, 1.6);
  }
}

// aim: the turret barrel's angle; null leaves it off (drawn on its own)
function drawGunMount(g, id, aim = 0) {
  const barrel = (x, y0, y1, w) => { g.fillStyle = '#1b1d1a'; g.fillRect(x - w / 2, y1, w, y0 - y1); };
  // the nose drawn on out into the barrel: radome grey tapering to its bore
  const fair = (y0, w0, y1, w1) => {
    g.beginPath(); g.moveTo(-w0, y0); g.lineTo(-w1, y1); g.lineTo(w1, y1); g.lineTo(w0, y0); g.closePath();
    g.fillStyle = linGrad(g, 0, y0, 0, y1, ['#33352f', '#1f211d']); g.fill();
  };
  const turret = (r, T) => {
    g.beginPath(); g.arc(0, T.y, r, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
    g.fillStyle = '#7d7e74'; g.fillRect(-r * 0.5, T.y - r * 0.6, r * 0.5, r * 0.35);
    // (the NG+ auto-gun is a twin: two barrels side by side on the one turret)
    const twin = id === 'auto' && typeof NGP !== 'undefined' && NGP.gear;
    if (aim !== null) for (const ox of twin ? [-2.5, 2.5] : [0]) { g.save(); g.translate(ox, T.y); g.rotate(aim); drawGunBarrel(g, id); g.restore(); }
  };
  switch (id) {
    case 'single': fair(-28, 2.4, -34, 0.75); barrel(0, -33.5, -38, 1.4); break;
    case 'double': both(s => barrel(5 * s, -14, -26, 1.4)); break;
    case 'auto': turret(2.6, GUN_TURRET.auto); break;
    case 'heavy':
      fair(-27, 2.6, -35, 1.3); barrel(0, -34.5, -40, 2.6);
      g.fillStyle = '#383a35'; g.fillRect(-1.7, -41.4, 3.4, 2);
      break;
    case 'pulse':
      g.strokeStyle = '#5d8aa0'; g.lineWidth = 0.8;
      both(s => { g.beginPath(); g.moveTo(2.2 * s, -22); g.lineTo(1 * s, -32); g.stroke(); });
      polyS(g, [[0, -38], [2, -35], [0, -32], [-2, -35]]); fillStroke(g, '#8fb8c9', '#2c444c', 0.4);
      g.fillStyle = '#ebe2c8'; g.fillRect(-0.6, -35.6, 1.2, 1.2);
      break;
    case 'rotary':
      // a drum of six short barrels at the nose tip, ahead of the canopy
      g.beginPath(); g.roundRect(-2.6, -33.5, 5.2, 5.6, 1.4); fillStroke(g, '#5c5d55', '#1b1d1a', 0.5);
      g.fillStyle = '#1b1d1a'; for (const x of [-1.8, 0, 1.8]) g.fillRect(x - 0.5, -41, 1, 8);
      g.fillStyle = '#383a35'; g.fillRect(-2.5, -38.6, 5, 1.2);
      break;
    case 'smart':
      // one barrel with a guidance-uplink blister beside it
      fair(-28, 2.4, -34, 0.85); barrel(0, -33.5, -38, 1.6);
      g.beginPath(); g.ellipse(2.6, -27, 1.6, 2.6, 0, 0, TAU); fillStroke(g, '#5f8f4a', '#1b1d1a', 0.4);
      g.fillStyle = '#8fbf5c'; g.fillRect(2.1, -28.6, 1, 1.2);
      break;
    case 'tracker': turret(2.9, GUN_TURRET.tracker); break;
    case 'burst':
      // a big-bore barrel with a fuse-setter ring and a muzzle brake
      fair(-27, 2.6, -35, 1.25); barrel(0, -34.5, -40, 2.4);
      g.fillStyle = '#c79a2e'; g.fillRect(-1.7, -36.4, 3.4, 1.2);
      g.fillStyle = '#383a35'; g.fillRect(-1.8, -42, 3.6, 2.2);
      g.beginPath(); g.roundRect(2, -31, 2.6, 4, 0.8); fillStroke(g, '#5c5d55', '#1b1d1a', 0.4);
      break;
    case 'rail':
      // twin rails along the nose with coil bands
      both(s => { g.fillStyle = '#383a35'; g.fillRect(1.6 * s - 0.7, -44, 1.4, 22); });
      g.fillStyle = '#5d8aa0'; for (let i = 0; i < 3; i++) g.fillRect(-2.8, -40 + i * 5.5, 5.6, 1.4);
      g.fillStyle = '#8fb8c9'; g.fillRect(-0.5, -45, 1, 2);
      break;
  }
}

// What each weapon hangs on the jet. n: main stores still aboard (0-2).
const MAIN_STORES = {
  dumbfire: (g, n) => { if (n) both(s => vPod(g, 19.5 * s, 11)); },
  seeker: (g, n) => { if (n >= 1) vSeeker(g, 19.5, 11); if (n >= 2) vSeeker(g, -19.5, 11); },
  cluster: (g, n) => { if (n) both(s => vClusterPod(g, 19.5 * s, 11)); },
  flak: g => both(s => vFlakPod(g, 19.5 * s, 11)),
  micro: (g, n) => { if (n) both(s => vMicroBox(g, 19.5 * s, 11)); },
  arc: g => both(s => vArcCoil(g, 19.5 * s, 10)),
  volley: (g, n) => both(s => vVolleyRail(g, 19.5 * s, 11, n ? 2 : 0)),
  drones: (g, n) => {
    both(s => { g.fillStyle = '#383a35'; g.fillRect(19.5 * s - 1, 6, 2, 10); });
    if (n) both(s => vDrone(g, 19.5 * s, 11, 0.62));
  },
  split: (g, n) => { if (n >= 1) vSplitter(g, 19.5, 11, 0.78); if (n >= 2) vSplitter(g, -19.5, 11, 0.78); },
  plasma: g => both(s => vPlasmaPod(g, 19.5 * s, 10)),
};
// n: special stores still aboard (0-2)
const SPECIAL_STORES = {
  bomblets: g => both(s => vBombletRack(g, 11.5 * s, 5)),
  rockets: g => both(s => vRocketPod(g, 11.5 * s, 5)),
  bombs: (g, n) => { if (n >= 1) vIronBomb(g, 11.5, 6, 0.62); if (n >= 2) vIronBomb(g, -11.5, 6, 0.62); },
  jdam: (g, n) => { if (n >= 1) vJdam(g, 11.5, 6, 0.62); if (n >= 2) vJdam(g, -11.5, 6, 0.62); },
  moab: g => vMoab(g, 0, 7, 0.9),
  hammer: g => vCanister(g, 0, 7, 0.85),
  napalm: (g, n) => { if (n >= 1) vNapalmCan(g, 11.5, 6, 0.8); if (n >= 2) vNapalmCan(g, -11.5, 6, 0.8); },
  emp: g => vEmpPod(g, 0, 8),
  scythe: g => vScytheEmitter(g, 0, 8),
  strike: g => vBeaconPod(g, 0, 8),
};

const LOADED_SPR = new Map();
function playerSprite(p) {
  const l = p.loadout;
  if (!l) return SPR.player;
  const m = p.main, md = m.def, s = p.special;
  const mainN = md.stores === 'each' ? Math.min(2, m.ammo) : md.kind === 'drones' ? (m.drones || m.ammo <= 0 ? 0 : 2) : m.ammo > 0 ? 2 : 0;
  const specN = s.def.recharge ? 2 : s.def.stores === 'each' || s.def.kind === 'napalm' || s.def.kind === 'bomb' && !s.def.moab ? Math.min(2, s.ammo) : s.ammo > 0 ? 2 : 0;
  const key = `${l.gun}|${l.main}|${l.special}|${mainN}|${specN}|${!!l.flares}|${!!l.pdl}|${!!l.ecm}|${twinAuto(l.gun)}`;
  let spr = LOADED_SPR.get(key);
  if (!spr) { spr = new AirModel(62, 96, r => shrikeLoaded(r, l, mainN, specN, true), { zref: AIR_AXIS, stamp: noseGun(l.gun) }); LOADED_SPR.set(key, spr); }
  return spr;
}
// every angle of bank she'll be drawn at, ready before the sortie starts
function warmPlayer(p) {
  const s = playerSprite(p);
  for (let q = -AIR_ROLLS; q <= AIR_ROLLS; q++) s.build(0, 1 + q / AIR_ROLLS * 0.3);
}
// Your jet as a model, with what's hung on it: the nose gun, a store under each
// wing (mainN of them left), the special on the belly or the inner racks. Each is
// its flat drawing below, made solid. g's origin stays the jet's centre.
// The gun in flight is set pixel by pixel instead: a barrel is thinner than a
// pixel, so as a model it came and went, and changed length, as she banked. It
// sits on her centreline, which banking doesn't move. Each picture replaces
// everything ahead of the canopy: the radome and the gun growing out of it.
// Columns run either side of the centreline, `top` is the first row, counted in
// game pixels from the jet's centre; '.' is clear ahead of row -12, untouched after.
const NOSE_INK = { k: 'coal', d: 'dark', i: 'iron', s: 'steel', g: 'grey', a: 'ash', b: 'bone', w: 'white', G: 'green', H: 'greenHi', B: 'blue', C: 'blueHi', m: 'mustard', y: 'yellow' };
const NOSE_GUNS = {
  single: { top: -19, art: ['..ik..', '..ik..', '..ik..', '..gs..', '..si..', '.gsid.', '.asid.'] },
  double: { top: -16, art: ['..gs..', 'k.gs.k', 's.gs.i', 'sasidi', 's....i', 's....i', 's....i', 'i....d', 'i....d'] },
  heavy: { top: -21, art: ['.siik.', '.ikkk.', '..si..', '..si..', '..si..', '.gsik.', '.gsid.', '.gsid.', '.asid.'] },
  auto: { top: -17, art: ['..gs..', '.gsii.', '.siid.', '.sidd.', '.asid.'] },
  twin: { top: -17, art: ['.gssi.', 'gsiiid', 'ssiidd', '.sidd.', '.asid.'] },
  smart: { top: -19, art: ['..ik..', '..ik..', '..ik..', '..gs..', '..siHG', '..siGG', '.asiGG'] },
  rotary: { top: -21, art: ['.skks.', '.skks.', '.iiik.', '.skks.', '.gsii.', '.gsii.', '.siid.', '.gsid.', '.asid.'] },
  pulse: { top: -19, art: ['..CB..', '.CwCB.', '.CCBB.', '..BB..', '..gs..', '.BgsB.', '.BsiB.', '.B..B.', '.B..B.'] },
  tracker: { top: -17, art: ['.gssi.', '.gsii.', '.siid.', '.sidd.', '.asid.'] },
  rail: { top: -22, art: ['.sCCi.', '.skki.', '.CCBB.', '.skki.', '.skki.', '.CCBB.', '.skki.', '.skki.', '.CCBB.', '.sssi.'] },
  burst: { top: -21, art: ['.siik.', '.ikkk.', '..si..', '.ymmm.', '..si..', '.gsik.', '.gsids', '.gsids', '.asid.'] },
};
const twinAuto = gun => gun === 'auto' && typeof NGP !== 'undefined' && !!NGP.gear;
function noseGun(gun) {
  const N = NOSE_GUNS[twinAuto(gun) ? 'twin' : gun];
  return set => {
    for (let y = -24; y < -12; y++) for (let x = -6; x < 6; x++) set(x, y, 0);
    N.art.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') set(i - row.length / 2, N.top + j, snapRgb(...hexRgb(PC[NOSE_INK[row[i]]]))); });
  };
}
const BELLY = { moab: 1, hammer: 1, emp: 1, scythe: 1, strike: 1 };
function shrikeLoaded(r, l, mainN, specN, flying) {
  const K = shrikeAir(r, 'you');
  const part = (key, x, y, w, h, draw, o) => K.solid(key, w, h, g => { g.translate(-x, -y); draw(g); }, { x, y, K: 6, ...o });
  const twin = l.gun === 'auto' && typeof NGP !== 'undefined' && NGP.gear ? '2' : '';
  if (!flying) part('gun ' + l.gun + twin, 0, -30, 12, 34, g => drawGunMount(g, l.gun, null), { z: l.gun === 'double' ? 7 : 6, t: 1.6, round: 1.2 });
  for (const s of [-1, 1]) part(`main ${l.main} ${mainN} ${s}`, 19.5 * s, 11, 13, 36, g => MAIN_STORES[l.main](g, mainN), { z: 6, t: 2.4, round: 1.8 });
  if (specN) {
    if (BELLY[l.special]) part(`spec ${l.special} ${specN}`, 0, 7, 20, 38, g => SPECIAL_STORES[l.special](g, specN), { z: 10.6, t: 3, round: 2.4 });
    else for (const s of [-1, 1]) part(`spec ${l.special} ${specN} ${s}`, 11.5 * s, 6, 10, 32, g => SPECIAL_STORES[l.special](g, specN), { z: 6.6, t: 2.4, round: 1.6 });
  }
  if (l.flares) both(s => K.slab(4.6 * s, 23.8, 2.8, 4.6, 9.4, { tone: (u, v) => (Math.abs(v) < 0.5 || Math.abs(v - 1.6) < 0.3 ? [27, 29, 26] : [104, 105, 96]) }));
  if (l.ecm) for (const s of [-1, 1]) part('ecm ' + s, 28.4 * s, 13, 8, 24, g => vEcmPod(g, 28.4 * s, 13), { z: 4.6, t: 2, round: 1.4 });
  if (l.pdl) {
    K.disc(0, 15, 2.6, 10.6, { tone: () => [104, 105, 96], shine: 0.4 }, { dome: 1.6 });
    K.slab(0, 13.2, 1.4, 1.8, 12.6, { tone: () => [214, 78, 60], glow: 0.6 });
  }
}

function buildWeaponSprites() {
  const P = (w, h, fn, o) => new PSprite(w, h, fn, o);
  SPR.glowC = glowSprite('143,184,201');
  SPR.gunBarrel = {};
  for (const id of ['auto', 'tracker']) SPR.gunBarrel[id] = P(8, 32, g => drawGunBarrel(g, id), { steps: 128 });
  SPR.shell = P(10, 30, g => {
    g.fillStyle = '#a3421f'; g.fillRect(-3, -14, 6, 28);
    g.fillStyle = '#e08236'; g.fillRect(-3, -14, 6, 20);
    g.fillStyle = '#efb055'; g.fillRect(-3, -14, 6, 12);
    g.fillStyle = '#fff6d6'; g.fillRect(-2, -14, 4, 7);
  }, { dither: 0 });
  SPR.dTracer = P(6, 18, g => {
    g.fillStyle = '#5d8aa0'; g.fillRect(-2, -9, 4, 18);
    g.fillStyle = '#8fb8c9'; g.fillRect(-2, -9, 4, 11);
    g.fillStyle = '#ebe2c8'; g.fillRect(-1, -9, 2, 6);
  }, { outline: null, dither: 0 });
  SPR.pRocket = P(10, 18, g => vRocket(g, 0, 0, 14, 3.4));
  SPR.pSeeker = P(12, 22, g => vSeeker(g, 0, 0, 18, 3.2));
  SPR.pMini = P(8, 14, g => vRocket(g, 0, 0, 11, 2.8, '#e3c24e'));
  SPR.pMicro = P(8, 16, g => vSeeker(g, 0, 0, 13, 2.6));
  SPR.pGRocket = P(10, 18, g => vRocket(g, 0, 0, 14, 3.4, '#b8483a'));
  SPR.pFlak = P(10, 14, g => {
    g.beginPath(); g.roundRect(-2.6, -5, 5.2, 10, 2.4); g.fillStyle = '#e08236'; g.fill();
    g.fillStyle = '#efb055'; g.fillRect(-2, -5, 4, 6);
    g.fillStyle = '#fff6d6'; g.fillRect(-1.2, -5, 2.4, 3);
  }, { dither: 0 });
  SPR.pJdam = P(16, 30, g => vJdam(g, 0, 0, 1.05));
  SPR.sub = P(8, 10, g => vBomblet(g, 0, 0, 1.4));
  SPR.bomblet = P(10, 14, g => vBomblet(g, 0, 0, 1.7));
  SPR.ironBomb = P(16, 32, g => vIronBomb(g, 0, 0, 1.1));
  SPR.moabBomb = P(22, 40, g => vMoab(g, 0, -1, 1.15));
  SPR.canister = P(18, 36, g => vCanister(g, 0, 0, 1.1));
  SPR.pVolley = P(10, 20, g => {
    g.beginPath(); g.roundRect(-1.4, -8, 2.8, 16, 1.4); fillStroke(g, '#ebe2c8', '#5c5d55', 0.4);
    g.fillStyle = '#b8483a'; g.fillRect(-1.4, -5.4, 2.8, 1.2);
    both(s => { polyS(g, [[s * 1.4, 4], [s * 3.6, 8], [s * 1.4, 8]]); g.fillStyle = '#5c5d55'; g.fill(); });
  });
  SPR.napalmCan = P(14, 26, g => vNapalmCan(g, 0, 0, 1.1));
  SPR.glowV = glowSprite('154,122,166');
  SPR.burstShell = P(8, 18, g => {
    g.fillStyle = '#a3421f'; g.fillRect(-2.5, -8, 5, 16);
    g.fillStyle = '#e08236'; g.fillRect(-2.5, -8, 5, 11);
    g.fillStyle = '#efb055'; g.fillRect(-2.5, -8, 5, 6);
    g.fillStyle = '#b8483a'; g.fillRect(-2.5, -1.5, 5, 1.4);
    g.fillStyle = '#fff6d6'; g.fillRect(-1.5, -8, 3, 3);
  }, { dither: 0 });
  SPR.pSplit = P(14, 30, g => vSplitter(g, 0, 0, 1.15));
}

// ---- hangar art --------------------------------------------------------------

function tracerIcon(g, x, y, w) {
  g.fillStyle = '#c75b26'; g.fillRect(x - w / 2, y - 10, w, 20);
  g.fillStyle = '#efb055'; g.fillRect(x - w / 2, y - 10, w, 13);
  g.fillStyle = '#fff6d6'; g.fillRect(x - w / 2, y - 10, w, 6);
}
function boltIcon(g, pts, w = 2.4) {
  for (const [lw, c] of [[w + 2.4, '#5d8aa0'], [w, '#8fb8c9'], [Math.max(1, w - 1.4), '#fff6d6']]) {
    g.strokeStyle = c; g.lineWidth = lw;
    g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.stroke();
  }
}
function burstIcon(g, x, y, r) {
  g.fillStyle = '#e08236'; g.beginPath(); g.arc(x, y, r + 2, 0, TAU); g.fill();
  g.fillStyle = '#efb055'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(x, y, r * 0.5, 0, TAU); g.fill();
}

const WEAPON_ICONS = {
  single: g => { g.fillStyle = '#1b1d1a'; g.fillRect(-2, 4, 4, 12); tracerIcon(g, 0, -6, 4); },
  double: g => { g.fillStyle = '#1b1d1a'; g.fillRect(-8, 4, 4, 12); g.fillRect(4, 4, 4, 12); tracerIcon(g, -6, -6, 4); tracerIcon(g, 6, -6, 4); },
  auto: g => {
    g.beginPath(); g.arc(-3, 10, 6, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.save(); g.translate(-3, 10); g.rotate(0.35); g.fillStyle = '#1b1d1a'; g.fillRect(-1.5, -14, 3, 10); g.restore();
    g.save(); g.translate(3, -5); g.rotate(0.35); tracerIcon(g, 0, -2, 3.5); g.restore();
    g.fillStyle = '#efb055';
    for (const [x, y, w, h] of [[6, -16, 4, 1.5], [6, -16, 1.5, 4], [12, -16, 4, 1.5], [14.5, -16, 1.5, 4]]) g.fillRect(x, y, w, h);
  },
  heavy: g => {
    g.fillStyle = '#1b1d1a'; g.fillRect(-3.5, 2, 7, 14); g.fillStyle = '#383a35'; g.fillRect(-5, 1, 10, 3);
    g.beginPath(); g.roundRect(-4, -17, 8, 15, 3); fillStroke(g, '#e08236', '#5a2116', 1);
    g.fillStyle = '#fff6d6'; g.fillRect(-2, -16, 4, 6);
  },
  pulse: g => {
    g.fillStyle = '#5d8aa0'; g.fillRect(-4, -17, 8, 24);
    g.fillStyle = '#8fb8c9'; g.fillRect(-2.5, -17, 5, 24);
    g.fillStyle = '#ebe2c8'; g.fillRect(-1, -17, 2, 24);
    polyS(g, [[0, 4], [6, 10], [0, 16], [-6, 10]]); fillStroke(g, '#8fb8c9', '#2c444c', 1);
    g.fillStyle = '#ebe2c8'; g.fillRect(-1.5, 8.5, 3, 3);
  },
  rotary: g => {
    // a barrel drum and a hose of tracers
    g.beginPath(); g.roundRect(-6, 6, 12, 11, 3); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; for (const x of [-3.5, 0, 3.5]) g.fillRect(x - 1, -2, 2, 9);
    for (const [x, y] of [[-6, -8], [0, -14], [6, -9], [-2, -2], [4, -3]]) tracerIcon(g, x, y, 2.4);
  },
  smart: g => {
    // a round leaving straight, then curving onto a target off to the side
    g.beginPath(); g.arc(9, -12, 5, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; g.fillRect(-7, 6, 4, 11);
    g.strokeStyle = '#5f8f4a'; g.lineWidth = 2.4;
    g.beginPath(); g.moveTo(-5, 5); g.lineTo(-5, -2); g.quadraticCurveTo(-5, -11, 4, -12); g.stroke();
    g.strokeStyle = '#8fbf5c'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-5, 5); g.lineTo(-5, -2); g.quadraticCurveTo(-5, -11, 4, -12); g.stroke();
    g.fillStyle = '#fff6d6'; g.fillRect(2, -13.5, 3, 3);
  },
  tracker: g => {
    // a turret with its laser on a target off to the side, and the slug's line
    g.beginPath(); g.arc(-3, 11, 6, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.beginPath(); g.arc(9, -13, 4.5, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.strokeStyle = '#5d8aa0'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-1, 6); g.lineTo(8, -11); g.stroke();
    g.strokeStyle = '#ebe2c8'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(-1, 6); g.lineTo(8, -11); g.stroke();
    g.fillStyle = '#8fb8c9'; g.fillRect(7, -15, 4, 4);
  },
  rail: g => {
    // a slug punching through two targets
    for (const [x, y] of [[-7, -6], [7, -10]]) { g.beginPath(); g.arc(x, y, 4.5, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1); }
    g.fillStyle = '#5d8aa0'; g.fillRect(-2.5, -18, 5, 34);
    g.fillStyle = '#ebe2c8'; g.fillRect(-1, -18, 2, 34);
    g.fillStyle = '#383a35'; g.fillRect(-6, 8, 2, 9); g.fillRect(4, 8, 2, 9);
    g.fillStyle = '#5d8aa0'; for (const y of [10, 14]) g.fillRect(-6, y, 12, 1.5);
  },
  burst: g => {
    // a shell bursting beside a target it never touched
    g.beginPath(); g.arc(10, -12, 5, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; g.fillRect(-9, 5, 5, 12); g.fillStyle = '#c79a2e'; g.fillRect(-9, 8, 5, 1.6);
    g.strokeStyle = '#efb055'; g.lineWidth = 1.4; g.setLineDash([2, 2.5]);
    g.beginPath(); g.moveTo(-6.5, 3); g.lineTo(-1, -9); g.stroke(); g.setLineDash([]);
    burstIcon(g, -1, -9, 4.5);
    g.fillStyle = '#efb055';
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.fillRect(-1 + Math.cos(a) * 10 - 1, -9 + Math.sin(a) * 10 - 1, 2, 2); }
  },
  split: g => {
    // a carrier breaking into five seekers
    g.strokeStyle = '#a09c8d'; g.lineWidth = 1.2; g.setLineDash([2, 2]);
    const fan = [[-14, -12], [-7, -16], [0, -18], [7, -16], [14, -12]];
    for (const [x, y] of fan) { g.beginPath(); g.moveTo(0, 2); g.lineTo(x, y + 4); g.stroke(); }
    g.setLineDash([]);
    fan.forEach(([x, y], i) => { g.save(); g.translate(x, y); g.rotate((i - 2) * 0.35); vSeeker(g, 0, 0, 9, 2.2); g.restore(); });
    g.save(); g.translate(0, 9); g.scale(1.1, 0.75); vSplitter(g, 0, 0, 1); g.restore();
    g.fillStyle = '#fff6d6'; g.fillRect(-1.5, 0, 3, 3);
  },
  plasma: g => {
    // an orb in its field, swallowing shots
    g.fillStyle = '#9a7aa6'; g.beginPath(); g.arc(0, -2, 12, 0, TAU); g.fill();
    g.fillStyle = '#c2577a'; g.beginPath(); g.arc(0, -2, 8, 0, TAU); g.fill();
    g.fillStyle = '#ebe2c8'; g.beginPath(); g.arc(0, -2, 5, 0, TAU); g.fill();
    g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(-1, -3, 2.4, 0, TAU); g.fill();
    g.strokeStyle = '#ebe2c8'; g.lineWidth = 1.2;
    g.beginPath(); g.ellipse(0, -2, 15, 7, 0.4, 0.3, 2.6); g.stroke();
    g.beginPath(); g.ellipse(0, -2, 15, 7, 0.4, 3.4, 5.6); g.stroke();
    g.fillStyle = '#c2577a'; for (const [x, y] of [[-14, -15], [13, -16], [15, 9]]) g.fillRect(x - 1.5, y - 1.5, 3, 3);
    g.beginPath(); g.roundRect(-4, 12, 8, 6, 2); fillStroke(g, '#383a35', '#1b1d1a', 1);
  },
  scythe: g => {
    // the beam from the belly, and the cut across the ground ahead
    for (const [x, y] of [[-12, -8], [-2, -8], [9, -8]]) { g.fillStyle = '#5c5d55'; g.fillRect(x - 3, y - 4, 6, 6); }
    g.strokeStyle = '#e08236'; g.lineWidth = 4; g.beginPath(); g.moveTo(-17, -6); g.lineTo(9, -6); g.stroke();
    g.strokeStyle = '#fff6d6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-6, -6); g.lineTo(9, -6); g.stroke();
    g.strokeStyle = '#efb055'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 12); g.lineTo(9, -6); g.stroke();
    g.strokeStyle = '#fff6d6'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 12); g.lineTo(9, -6); g.stroke();
    burstIcon(g, 9, -6, 2.6);
    g.save(); g.translate(0, 14); g.rotate(Math.PI / 2); g.scale(0.9, 0.9); vScytheEmitter(g, 0, 0); g.restore();
  },
  strike: g => {
    // a flight of bombers and the carpet under it
    for (const [x, y] of [[-11, 4], [0, 9], [11, 4]]) { burstIcon(g, x, y + 8, 2.4); }
    for (const [x, y] of [[-11, -10], [0, -14], [11, -10]]) { g.save(); g.translate(x, y); g.scale(0.2, 0.2); drawRBomberSpr(g); g.restore(); }
    g.fillStyle = '#383a35'; for (const [x, y] of [[-11, -1], [0, -4], [11, -1], [-11, 4], [11, 4]]) g.fillRect(x - 1, y - 2, 2, 4);
  },
  dumbfire: g => {
    for (const [x, y] of [[-6, 2], [6, -3]]) {
      g.fillStyle = '#e08236'; g.beginPath(); g.arc(x, y + 13, 3, 0, TAU); g.fill();
      g.fillStyle = '#efb055'; g.beginPath(); g.arc(x, y + 12, 1.6, 0, TAU); g.fill();
      g.save(); g.translate(x, y); g.scale(1.25, 1.25); vRocket(g, 0, 0, 16, 3.6); g.restore();
    }
  },
  seeker: g => {
    g.strokeStyle = '#a09c8d'; g.lineWidth = 2; g.setLineDash([2, 2.5]);
    g.beginPath(); g.moveTo(-12, 16); g.quadraticCurveTo(-10, -2, 2, -6); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(6, -8); g.rotate(1.0); g.scale(1.35, 1.35); vSeeker(g, 0, 0, 16, 3); g.restore();
  },
  cluster: g => {
    for (const [a, x, y] of [[-0.45, -11, -2], [-0.2, -5, -9], [0, 0, -12], [0.2, 5, -9], [0.45, 11, -2]]) {
      g.save(); g.translate(x, y + 6); g.rotate(a); vRocket(g, 0, 0, 11, 2.8, '#e3c24e'); g.restore();
    }
    g.beginPath(); g.roundRect(-4, 9, 8, 8, 2); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  },
  flak: g => {
    burstIcon(g, 5, -8, 5);
    g.fillStyle = '#efb055';
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.fillRect(5 + Math.cos(a) * 10 - 1, -8 + Math.sin(a) * 10 - 1, 2, 2); }
    g.fillStyle = '#1b1d1a'; g.fillRect(-8, 2, 2.5, 13);
    g.beginPath(); g.roundRect(-10, 10, 7, 8, 2); fillStroke(g, '#636e40', '#1b1d1a', 1);
  },
  micro: g => {
    g.strokeStyle = '#a09c8d'; g.lineWidth = 1.6; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(-4, 16); g.quadraticCurveTo(-12, 2, -10, -10); g.stroke();
    g.beginPath(); g.moveTo(4, 16); g.quadraticCurveTo(12, 2, 10, -10); g.stroke(); g.setLineDash([]);
    for (const [x, a] of [[-10, -0.15], [10, 0.15]]) { g.save(); g.translate(x, -11); g.rotate(a); g.scale(1.1, 1.1); vSeeker(g, 0, 0, 12, 2.6); g.restore(); }
    for (const x of [-10, 10]) { g.strokeStyle = '#b8483a'; g.lineWidth = 1.2; g.strokeRect(x - 4, -20, 8, 5); }
  },
  volley: g => {
    // three painted targets, each with its own missile on the way
    for (const [x, y] of [[-12, -14], [0, -17], [12, -12]]) {
      g.strokeStyle = '#e2412e'; g.lineWidth = 1.4; g.strokeRect(x - 4, y - 4, 8, 8);
      g.fillStyle = '#5c5d55'; g.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    g.strokeStyle = '#a09c8d'; g.lineWidth = 1.4; g.setLineDash([2, 2]);
    for (const [x, tx] of [[-6, -12], [0, 0], [6, 12]]) { g.beginPath(); g.moveTo(x, 14); g.quadraticCurveTo(x, 0, tx, -8); g.stroke(); }
    g.setLineDash([]);
    g.save(); g.translate(0, 12); g.scale(1.6, 0.9); vVolleyRail(g, 0, 0, 2); g.restore();
  },
  arc: g => {
    for (const [x, y] of [[-10, -12], [9, -6], [-2, 6]]) { g.beginPath(); g.arc(x, y, 3.5, 0, TAU); fillStroke(g, '#5c5d55', '#1b1d1a', 1); }
    boltIcon(g, [[-2, 17], [1, 11], [-3, 8], [-2, 6], [3, 1], [6, -2], [9, -6], [3, -8], [-4, -10], [-10, -12]]);
  },
  drones: g => {
    vDrone(g, -7, -4, 1.1); vDrone(g, 8, 4, 1.1);
    tracerIcon(g, -7, -18, 2); g.save(); g.translate(8, -11); g.scale(1, 0.6); tracerIcon(g, 0, 0, 2); g.restore();
  },
  bomblets: g => {
    for (const [x, y] of [[-9, -11], [3, -9], [-4, 0], [8, 2], [-1, 11]]) vBomblet(g, x, y, 1.6);
  },
  rockets: g => {
    g.strokeStyle = '#b8483a'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-14, -16); g.lineTo(-6, -8); g.moveTo(-6, -16); g.lineTo(-14, -8); g.stroke();
    for (const x of [-4, 4]) { g.save(); g.translate(x, -2); g.scale(1.2, 1.2); vRocket(g, 0, 0, 13, 3.2, '#b8483a'); g.restore(); }
    g.save(); g.translate(0, 14); g.scale(1.6, 0.8); vRocketPod(g, 0, 0); g.restore();
  },
  bombs: g => { g.save(); g.rotate(0.5); vIronBomb(g, -6, -2, 1.0); vIronBomb(g, 7, 4, 1.0); g.restore(); },
  jdam: g => {
    g.strokeStyle = '#a09c8d'; g.lineWidth = 2; g.setLineDash([2, 2.5]);
    g.beginPath(); g.moveTo(-12, -16); g.quadraticCurveTo(-8, 4, 6, 8); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#efb055'; g.lineWidth = 1.5; g.strokeRect(5, 9, 10, 8);
    g.save(); g.translate(-6, -6); g.rotate(-0.6); vJdam(g, 0, 0, 1.05); g.restore();
  },
  moab: g => { g.save(); g.rotate(0.55); vMoab(g, 0, -1, 1.05); g.restore(); },
  napalm: g => {
    // a strip of fire with the can tumbling in
    for (let i = 0; i < 6; i++) {
      const y = 16 - i * 5.5, r = 3.6 + (i % 2) * 1.4;
      g.fillStyle = '#c75b26'; g.beginPath(); g.arc(4 + (i % 2 ? 2 : -2), y, r + 1.6, 0, TAU); g.fill();
      g.fillStyle = '#efb055'; g.beginPath(); g.arc(4 + (i % 2 ? 2 : -2), y, r, 0, TAU); g.fill();
      g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(4 + (i % 2 ? 2 : -2), y, r * 0.4, 0, TAU); g.fill();
    }
    g.save(); g.translate(-9, -8); g.rotate(-0.8); vNapalmCan(g, 0, 0, 1.0); g.restore();
  },
  hammer: g => {
    g.save(); g.translate(-8, -4); g.rotate(0.3); vCanister(g, 0, 0, 0.85); g.restore();
    for (const [x, y] of [[6, -14], [12, -6], [14, 4], [8, 12], [-2, 14]]) vBomblet(g, x, y, 1.3);
    g.strokeStyle = '#efb055'; g.lineWidth = 1; g.setLineDash([1.5, 2]);
    g.beginPath(); g.arc(-8, -4, 19, -1.2, 1.9); g.stroke(); g.setLineDash([]);
  },
  emp: g => {
    for (const [r, c] of [[16, '#2c444c'], [12, '#5d8aa0'], [8, '#8fb8c9']]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    boltIcon(g, [[-3, -9], [2, -2], [-2, 1], [3, 9]], 2);
  },
  flares: g => {
    // a canister pod and a fan of burning flares
    for (const [x, y, r] of [[-11, -8, 3.4], [-3, -14, 3.8], [7, -12, 3.2], [13, -4, 2.8], [-14, 2, 2.6]]) {
      g.fillStyle = '#e08236'; g.beginPath(); g.arc(x, y, r + 1.6, 0, TAU); g.fill();
      g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.beginPath(); g.roundRect(-5, 4, 10, 13, 2); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; for (const x of [-2.5, 0, 2.5]) g.fillRect(x - 0.8, 5, 1.6, 4);
    g.fillStyle = '#c79a2e'; g.fillRect(-5, 12, 10, 1.6);
  },
  firesup: g => {
    // an extinguisher bottle with a spray of foam
    for (const [x, y, r] of [[-9, -12, 4], [-3, -15, 3.4], [-12, -5, 3], [-6, -8, 2.6]]) {
      g.fillStyle = '#a09c8d'; g.beginPath(); g.arc(x, y, r + 1, 0, TAU); g.fill();
      g.fillStyle = '#ebe2c8'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.beginPath(); g.roundRect(0, -6, 10, 22, 4); fillStroke(g, '#b8483a', '#5a2116', 1);
    g.fillStyle = '#1b1d1a'; g.fillRect(2, -10, 6, 4); g.fillRect(-2, -9, 5, 2);
    g.fillStyle = '#ebe2c8'; g.fillRect(2, 2, 6, 5);
  },
  ecm: g => {
    // a jamming pod throwing a missile off course
    for (const r of [7, 11, 15]) { g.strokeStyle = r === 7 ? '#8fb8c9' : '#5d8aa0'; g.lineWidth = 1.6; g.beginPath(); g.arc(-6, 8, r, -1.5, -0.1); g.stroke(); }
    g.beginPath(); g.roundRect(-10, 4, 8, 13, 3); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#8fb8c9'; g.fillRect(-10, 4, 8, 3);
    g.strokeStyle = '#a09c8d'; g.lineWidth = 1.4; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(14, 16); g.quadraticCurveTo(10, 0, 15, -10); g.stroke(); g.setLineDash([]);
    g.save(); g.translate(13, -12); g.rotate(0.6); vSeeker(g, 0, 0, 13, 2.8); g.restore();
    g.fillStyle = '#efb055'; g.fillRect(4, -18, 2, 2); g.fillRect(8, -19, 2, 2);
  },
  pdl: g => {
    // a turret snapping a missile out of the air
    g.save(); g.translate(9, -9); g.rotate(2.4); vSeeker(g, 0, 0, 14, 3); g.restore();
    burstIcon(g, 6, -6, 3);
    g.strokeStyle = '#b8483a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 8); g.lineTo(5, -5); g.stroke();
    g.strokeStyle = '#fff6d6'; g.lineWidth = 1; g.beginPath(); g.moveTo(-6, 8); g.lineTo(5, -5); g.stroke();
    g.beginPath(); g.arc(-8, 11, 6, Math.PI, TAU); g.lineTo(-2, 16); g.lineTo(-14, 16); g.closePath(); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
  },
};

function drawWeaponIcon(c, id) {
  const g = c.getContext('2d', { willReadFrequently: true });
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  g.save(); g.translate(c.width / 2, c.height / 2); g.lineJoin = 'round'; g.lineCap = 'round';
  WEAPON_ICONS[id](g);
  g.restore();
  pixelize(g, c.width, c.height, { alpha: 100, dither: 6, outline: PC.ink });
}

// The jet on the hangar floor with the chosen loadout bolted on.
// aim: a turret gun's barrel angle (it follows the pointer in the bay)
let HANGAR_BAY = null;
const HANGAR_JET = { key: '', m: null };
const HANGAR_JET_Y = 99;   // the jet's centre on the bay canvas, drawn at 2x
function drawHangarJet(c, l, aim = 0) {
  const w = 150, h = 190;
  if (c.width !== w) c.width = w;
  if (c.height !== h) c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!HANGAR_BAY) HANGAR_BAY = drawHangarBay(w, h);
  g.drawImage(HANGAR_BAY, 0, 0);

  const j = document.createElement('canvas');
  j.width = w; j.height = h;
  const jg = j.getContext('2d', { willReadFrequently: true });
  // the model she flies as, four times the size; kept until the loadout changes
  const key = [l.gun, l.main, l.special, !!l.flares, !!l.ecm, !!l.pdl, typeof NGP !== 'undefined' && !!NGP.gear].join('|');
  if (HANGAR_JET.key !== key) {
    const r = new AirRelief(76, 92, { px: 0.5, ss: 3, outline: PC.ink });
    shrikeLoaded(r, l, 2, 2);
    HANGAR_JET.key = key; HANGAR_JET.m = r.render();
  }
  const M = HANGAR_JET.m, T = gunTurret(weaponDef('gun', l.gun, l));
  jg.drawImage(M.img, Math.round(w / 2 - M.ax), Math.round(HANGAR_JET_Y - M.ay));
  if (T) {
    const b = document.createElement('canvas'); b.width = w; b.height = h;
    const bg = b.getContext('2d', { willReadFrequently: true });
    bg.translate(w / 2, HANGAR_JET_Y - 2); bg.scale(2, 2);
    for (const ox of l.gun === 'auto' && typeof NGP !== 'undefined' && NGP.gear ? [-2.5, 2.5] : [0]) { bg.save(); bg.translate(ox, T.y); bg.rotate(aim); drawGunBarrel(bg, l.gun); bg.restore(); }
    pixelize(bg, w, h, { alpha: 110, dither: 0, outline: PC.ink });
    jg.drawImage(b, 0, 0);
  }
  g.globalAlpha = 0.5; g.drawImage(silhouette(j, '#000000'), 5, 7); g.globalAlpha = 1;
  g.drawImage(j, 0, 0);
}

// the empty bay behind the jet (drawn once)
function drawHangarBay(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  const R = makeRng(77);
  g.fillStyle = '#2e302b'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 44) for (let x = 0; x < w; x += 50) {
    const v = R.range(-0.06, 0.06);
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v * 1.5})`;
    g.fillRect(x, y, 50, 44);
  }
  g.fillStyle = 'rgba(0,0,0,0.5)';
  for (let x = 0; x < w; x += 50) g.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += 44) g.fillRect(0, y, w, 1);
  for (let i = 0; i < 6; i++) {
    const x = R() * w, y = R() * h, r = R.range(8, 22);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(14,15,13,0.45)'); gr.addColorStop(1, 'rgba(14,15,13,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // parking box and hazard stripes
  g.strokeStyle = 'rgba(199,154,46,0.8)'; g.lineWidth = 2; g.setLineDash([6, 4]);
  g.strokeRect(9, 12, w - 18, h - 24); g.setLineDash([]);
  g.save(); g.beginPath(); g.rect(9, 4, w - 18, 6); g.clip();
  for (let x = 0; x < w + 10; x += 8) {
    g.fillStyle = '#8e2b26';
    g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 4, 10); g.lineTo(x + 10, 4); g.lineTo(x + 6, 4); g.fill();
  }
  g.restore();
  const lg = g.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.5, w * 0.8);
  lg.addColorStop(0, 'rgba(255,220,160,0.12)'); lg.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = lg; g.fillRect(0, 0, w, h);
  pixelize(g, w, h, { dither: 14 });
  Font.draw(g, 'K-01', w / 2, h - 23, '#c79a2e', { align: 'center' });
  return c;
}
