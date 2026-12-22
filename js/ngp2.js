'use strict';
// ---------------------------------------------------------------------------
// NG+ stage 2: hand-made additions to the Act I and II missions, flown only
// on the NG+ track (Game.ngp). Each mission can have:
//   waves  - [d, wave] air waves added to its script. Any that would land in
//            a briefing's lull are dropped (dialogue keeps its room).
//            elite: true makes its aircraft elites (NGP.eliteUntil).
//   ground - [kind, d, n] n units of a kind spread across the map around d,
//            on free land (or water, for boats). Shooters that would be in
//            view while a briefing plays are left out, and so is the run-in
//            to the boss.
//   boss   - extra boss attacks: { from, atk, every, first }. `from` is where
//            it fires from: 'core' (the boss itself), 'turrets' (a flying
//            boss's guns) or a part's kind, so destroying that part stops it.
// Nothing here touches regular sorties: ngpScript, ngpPlace and
// ngpBossTick all return at once unless the sortie is NG+.
// ---------------------------------------------------------------------------

const NGP2 = {
  // ---------------------------------------------------------------- Act I
  saltline: {
    waves: [
      [1720, { type: 'sabre', xs: [140, 460] }],
      [2240, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [3360, { type: 'kite', xs: [150, 450] }],
      [6250, { type: 'vulture', xs: [180, 420] }],
      [9300, { type: 'thunder', xs: [300] }],
      [9800, { type: 'ghost', xs: [200, 400] }],
      [11800, { type: 'thunder', xs: [180, 420], escorts: true }],
      [12300, { type: 'kite', xs: [140, 460] }],
      [12750, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['ltboat', 1900, 2], ['corvette', 3000, 1], ['htank', 7050, 3], ['sam', 7600, 2], ['wtank', 8050, 2],
      ['mammoth', 9950, 1], ['flak', 10300, 2], ['rsam', 12400, 2], ['hailstorm', 12750, 1]],
    boss: [
      { from: 'turrets', atk: o => ngpOrbRow(o, 3, 34), every: 3.4, first: 2 },
      { from: 'core', atk: o => ngpRing(o, 16, 140), every: 5.5, first: 4 },
    ],
  },
  holloway: {
    waves: [
      [1200, { type: 'sabre', xs: [150, 450] }],
      [2850, { type: 'bomber', x: 200, elite: true }],
      [3550, { type: 'kite', xs: [160, 440] }],
      [4500, { type: 'vulture', xs: [300] }],
      [6200, { type: 'thunder', xs: [400] }],
      [6800, { type: 'owl', offs: [0], tag: false }],
      [7600, { type: 'sabre', xs: [130, 470] }],
      [8700, { type: 'ghost', xs: [180, 420] }],
    ],
    ground: [['htank', 3000, 2], ['flak', 3400, 2], ['wtank', 4300, 2], ['rsam', 4800, 2], ['mammoth', 6500, 1],
      ['hailstorm', 7300, 1], ['htank', 7700, 3], ['sam', 8600, 2], ['ftower', 9000, 1]],
    boss: [
      { from: 'mrack', atk: o => ngpBarrage(o, 3), every: 5.8, first: 3 },
      { from: 'core', atk: o => ngpOrbFan(o, 5, 1.0), every: 5.4, first: 2 },
    ],
  },
  undertow: {
    waves: [
      [1950, { type: 'sabre', xs: [150, 450] }],
      [3300, { type: 'owl', offs: [-90, 90], tag: false }],
      [4000, { type: 'bomber', x: 420, elite: true }],
      [4550, { type: 'kite', xs: [150, 450] }],
      [5300, { type: 'vulture', xs: [200, 400] }],
      [6600, { type: 'ghost', xs: [180, 420] }],
      [7350, { type: 'thunder', xs: [300] }],
      [7750, { type: 'sabre', xs: [120, 300, 480] }],
      [8450, { type: 'owl', offs: [0], tag: false }],
    ],
    ground: [['ltboat', 3700, 2], ['corvette', 4400, 1], ['lgunboat', 5200, 1], ['ltboat', 7400, 2], ['corvette', 8000, 1]],
    boss: [
      { from: 'csam', atk: o => ngpRipple(o, 3), every: 5.2, first: 3 },
      { from: 'core', atk: o => ngpOrbRow(o, 5, 40), every: 4.6, first: 2 },
      { from: 'core', atk: () => ngpWing('sabre', [130, 470]), every: 15, first: 8 },
    ],
  },
  greywater: {
    waves: [
      [1300, { type: 'sabre', xs: [140, 460] }],
      [2200, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [3450, { type: 'kite', xs: [150, 450] }],
      [4000, { type: 'vulture', xs: [200, 400] }],
      [5200, { type: 'thunder', xs: [180, 420] }],
      [5700, { type: 'ghost', xs: [160, 440] }],
      [6200, { type: 'sabre', xs: [120, 300, 480] }],
    ],
    ground: [['htank', 1500, 2], ['wtank', 2400, 2], ['mammoth', 3500, 1]],
    boss: [
      { from: 'core', atk: o => ngpOrbRow(o, 6, 42), every: 3.6, first: 2 },
      { from: 'core', atk: () => ngpWing('vulture', [180, 420]), every: 16, first: 9 },
    ],
  },
  // ---------------------------------------------------------------- Act II
  anvil: {
    waves: [
      [1700, { type: 'sabre', xs: [150, 450] }],
      [3000, { type: 'kite', xs: [160, 440] }],
      [4700, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [6250, { type: 'thunder', xs: [300] }],
      [7000, { type: 'ghost', xs: [180, 420] }],
      [7600, { type: 'owl', offs: [0], tag: false }],
      [9600, { type: 'vulture', xs: [160, 440] }],
      [10250, { type: 'kite', xs: [140, 300, 460] }],
      [10900, { type: 'sabre', xs: [130, 470] }],
    ],
    ground: [['htank', 1300, 3], ['rsam', 2000, 2], ['wtank', 3300, 2], ['aegis', 3350, 1], ['mammoth', 4700, 1],
      ['hailstorm', 5300, 1], ['flak', 6600, 2], ['mammoth', 7300, 1], ['ripsaw', 9200, 1], ['wtank', 10000, 2], ['rsam', 10600, 2]],
    boss: [
      { from: 'fcar', atk: o => ngpFlak(o, 2), every: 4.4, first: 3 },
      { from: 'core', atk: o => ngpSpiral(o, 2.0, 3), every: 7.5, first: 4 },
    ],
  },
  switchback: {
    waves: [
      [2300, { type: 'sabre', xs: [150, 450] }],
      [4200, { type: 'kite', xs: [160, 440] }],
      [5050, { type: 'bomber', x: 200, elite: true }],
      [6500, { type: 'thunder', xs: [400] }],
      [7100, { type: 'owl', offs: [0], tag: false }],
      [9450, { type: 'ghost', xs: [180, 420] }],
      [11600, { type: 'sabre', xs: [120, 300, 480] }],
      [12300, { type: 'kite', xs: [150, 450] }],
      [13300, { type: 'bomber', x: 400, escorts: true, elite: true }],
      [15500, { type: 'thunder', xs: [180, 420] }],
      [16200, { type: 'ghost', xs: [160, 440] }],
      [17700, { type: 'owl', offs: [-90, 90], tag: false }],
      [18700, { type: 'vulture', xs: [200, 400] }],
      [19400, { type: 'sabre', xs: [130, 470] }],
      [21200, { type: 'kite', xs: [140, 300, 460] }],
      [22100, { type: 'thunder', xs: [300], escorts: true }],
      [22900, { type: 'ghost', xs: [200, 400] }],
    ],
    ground: [['htank', 2000, 2], ['rsam', 2700, 2], ['wtank', 5000, 2], ['mammoth', 6000, 1], ['flak', 6600, 2],
      ['hailstorm', 9200, 1], ['wtank', 12000, 2], ['aegis', 12050, 1], ['mammoth', 13200, 1], ['rsam', 16000, 2],
      ['mammoth', 17000, 1], ['ripsaw', 18300, 1], ['wtank', 19400, 2], ['hailstorm', 21500, 1], ['mammoth', 22400, 1]],
    boss: [
      { from: 'bsilo', atk: o => ngpBarrage(o, 4), every: 5.2, first: 3 },
      { from: 'core', atk: o => ngpRing(o, 20, 145), every: 4.8, first: 2 },
    ],
  },
  lantern: {
    waves: [
      [1450, { type: 'sabre', xs: [150, 450] }],
      [2900, { type: 'owl', offs: [-90, 90], tag: false }],
      [3350, { type: 'kite', xs: [160, 440] }],
      [4450, { type: 'bomber', x: 300, elite: true }],
      [5450, { type: 'ghost', xs: [180, 420] }],
      [6850, { type: 'thunder', xs: [300] }],
      [7650, { type: 'owl', offs: [0], tag: false }],
      [8550, { type: 'sabre', xs: [120, 300, 480] }],
      [9150, { type: 'ghost', xs: [160, 440] }],
      [9700, { type: 'vulture', xs: [200, 400] }],
      [10100, { type: 'kite', xs: [150, 450] }],
    ],
    ground: [['htank', 1500, 2], ['rsam', 3500, 2], ['wtank', 4800, 2], ['mammoth', 5500, 1], ['flak', 7500, 2],
      ['hailstorm', 8300, 1], ['wtank', 9000, 2], ['rsam', 9600, 2]],
    boss: [
      { from: 'core', atk: o => ngpSpiral(o, 2.6, 2), every: 6.8, first: 3 },
      { from: 'core', atk: o => ngpOrbFan(o, 7, 1.3), every: 5.2, first: 5.5 },
    ],
  },
  longguns: {
    waves: [
      [1500, { type: 'sabre', xs: [150, 450] }],
      [1850, { type: 'kite', xs: [160, 440] }],
      [3650, { type: 'owl', offs: [0], tag: false }],
      [4650, { type: 'bomber', x: 420, elite: true }],
      [5350, { type: 'ghost', xs: [180, 420] }],
      [6350, { type: 'thunder', xs: [300] }],
      [7300, { type: 'sabre', xs: [120, 300, 480] }],
      [8000, { type: 'kite', xs: [150, 450] }],
      [8600, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['htank', 1300, 3], ['wtank', 2000, 2], ['rsam', 3400, 2], ['mammoth', 4300, 1], ['hailstorm', 4800, 1],
      ['flak', 6400, 2], ['wtank', 7200, 2], ['aegis', 7250, 1], ['mammoth', 7900, 1]],
    boss: [
      { from: 'orack', atk: o => ngpRipple(o, 3), every: 5.6, first: 3 },
      { from: 'core', atk: o => ngpOrbRow(o, 5, 44), every: 4.6, first: 2 },
    ],
  },
  highwater: {
    waves: [
      [1650, { type: 'sabre', xs: [150, 450] }],
      [2700, { type: 'kite', xs: [160, 440] }],
      [3250, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [4550, { type: 'owl', offs: [0], tag: false }],
      [5000, { type: 'ghost', xs: [180, 420] }],
      [6300, { type: 'thunder', xs: [400] }],
      [7100, { type: 'sabre', xs: [120, 300, 480] }],
      [7850, { type: 'kite', xs: [150, 450] }],
      [8400, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['htank', 1400, 2], ['rsam', 2300, 2], ['wtank', 3300, 2], ['mammoth', 4200, 1], ['flak', 4700, 2],
      ['hailstorm', 5100, 1], ['wtank', 7000, 2], ['rsam', 7700, 2], ['mammoth', 8300, 1]],
    boss: [
      { from: 'vcase', atk: o => ngpBarrage(o, 3), every: 4.8, first: 3 },
      { from: 'vflak', atk: o => ngpFlak(o, 2), every: 4.2, first: 2 },
      { from: 'core', atk: o => ngpRing(o, 18, 140), every: 6.2, first: 5 },
    ],
  },
  thunderhead: {
    // above the cloud deck: nothing on the ground to see
    waves: [
      [1400, { type: 'sabre', xs: [150, 450] }],
      [2100, { type: 'kite', xs: [160, 440] }],
      [3450, { type: 'ghost', xs: [180, 420] }],
      [4300, { type: 'owl', offs: [0], tag: false }],
      [4650, { type: 'bomber', x: 300, elite: true }],
      // (nothing 5400-7000: Pip's rockets and Juno's lines play there)
      [7300, { type: 'ghost', xs: [160, 440] }],
      [7650, { type: 'vulture', xs: [200, 400] }],
      [7950, { type: 'kite', xs: [150, 450] }],
      [8850, { type: 'sabre', xs: [130, 470] }],
    ],
    boss: [
      { from: 'core', atk: o => ngpOrbRow(o, 7, 40), every: 3.8, first: 2 },
      { from: 'core', atk: o => ngpSpiral(o, 2.2, 3), every: 8, first: 5 },
    ],
  },
  tripwire: {
    waves: [
      [2150, { type: 'kite', xs: [160, 440] }],
      [2500, { type: 'sabre', xs: [150, 450] }],
      [3300, { type: 'bomber', x: 420, elite: true }],
      [4800, { type: 'owl', offs: [0], tag: false }],
      [5150, { type: 'ghost', xs: [180, 420] }],
      [6550, { type: 'thunder', xs: [300] }],
      [6750, { type: 'sabre', xs: [120, 300, 480] }],
      [7150, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['htank', 1500, 2], ['rsam', 2500, 2], ['wtank', 3300, 2], ['mammoth', 4400, 1], ['flak', 5300, 2],
      ['hailstorm', 5700, 1], ['wtank', 7300, 2]],
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 6, 1.1), every: 3.9, first: 2 },
      { from: 'core', atk: o => ngpRing(o, 18, 150), every: 6.2, first: 4.5 },
    ],
  },
  breakthrough: {
    waves: [
      [1600, { type: 'sabre', xs: [150, 450] }],
      [3300, { type: 'kite', xs: [160, 440] }],
      [4500, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [5300, { type: 'ghost', xs: [180, 420] }],
      [6400, { type: 'thunder', xs: [400] }],
      [7550, { type: 'owl', offs: [0], tag: false }],
      [8350, { type: 'sabre', xs: [120, 300, 480] }],
      [9650, { type: 'kite', xs: [150, 450] }],
      [10550, { type: 'bomber', x: 200, elite: true }],
      [12200, { type: 'ghost', xs: [180, 420] }],
      [13100, { type: 'thunder', xs: [180, 420], escorts: true }],
      [14300, { type: 'vulture', xs: [200, 400] }],
      [15900, { type: 'owl', offs: [-90, 90], tag: false }],
      [16550, { type: 'kite', xs: [140, 300, 460] }],
      [17450, { type: 'ghost', xs: [160, 440] }],
      [18350, { type: 'sabre', xs: [130, 470] }],
      [20000, { type: 'thunder', xs: [300] }],
      [21200, { type: 'bomber', x: 400, escorts: true, elite: true }],
      [22150, { type: 'kite', xs: [150, 450] }],
      [23050, { type: 'ghost', xs: [180, 420] }],
      [23700, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['htank', 1400, 3], ['rsam', 2300, 2], ['wtank', 3300, 2], ['aegis', 3350, 1], ['mammoth', 4300, 1],
      ['hailstorm', 5000, 1], ['flak', 5600, 2], ['mammoth', 8000, 1], ['wtank', 9000, 2], ['rsam', 9800, 2],
      ['ripsaw', 10400, 1], ['mammoth', 12500, 1], ['wtank', 13200, 2], ['hailstorm', 14000, 1], ['mammoth', 16300, 1],
      ['rsam', 17200, 2], ['wtank', 18000, 2], ['mammoth', 20800, 1], ['hailstorm', 21600, 1], ['wtank', 22500, 2], ['rsam', 23300, 2]],
    boss: [
      { from: 'wrack', atk: o => ngpRipple(o, 4), every: 5.2, first: 3 },
      { from: 'core', atk: o => ngpOrbRow(o, 5, 44), every: 4.2, first: 2 },
      { from: 'core', atk: () => ngpWing('sabre', [130, 470]), every: 18, first: 10 },
    ],
  },
};

// ---------------------------------------------------------------------------
// Briefing lulls: where the script has our side talking. Waves land at least
// 300 before one and 400 after it ends; a shooter on the ground stays out of
// view while one plays (it shows 800 above the screen's foot), with room for
// a briefing that starts late behind another line: up to 1100 past its end.
// ---------------------------------------------------------------------------
// Each briefing as [start, end] in scroll distance: lines queue one after
// another (a line runs 2.2s + 0.042s a letter, at the normal scroll speed),
// so two scripted close together end later than either's own d suggests.
function ngpBriefs(S) {
  const out = [];
  let free = -Infinity;
  for (const e of S) {
    if (!e.say || e.say[2] !== 'brief') continue;
    const s = Math.max(e.d, free), end = s + (2.2 + e.say[1].length * 0.042 + 0.4) * SCROLL_SPEED;
    out.push([s, end]); free = end;
  }
  return out;
}
const ngpInLull = (d, briefs, before, after) => briefs.some(([s, e]) => d > s - before && d < e + after);
// one that would land in a lull moves on to just past it (or is dropped past `limit`)
function ngpPastLull(d, briefs, before, after, limit) {
  for (let k = 0; k < 8; k++) {
    const b = briefs.find(([s, e]) => d > s - before && d < e + after);
    if (b === undefined) return d <= limit ? d : null;
    d = b[1] + after + 40;
  }
  return null;
}

// add the mission's NG+ waves to its script (called from Game.start)
function ngpScript(S, M) {
  const P = Game.ngp && NGP2[M.id];
  if (!P || !P.waves) return S;
  const briefs = ngpBriefs(S), end = M.end || Infinity;
  // (stage 3, ngp3.js: only where the mission already fights, clear of its set
  // pieces and of its strikes on our side; one that lands wrong slides to the
  // nearest spot that's right, or is left out)
  const own = S.filter(e => e.wave).map(e => e.d), sets = S.filter(e => !e.wave && !e.say && !e.boss && e.d > 100).map(e => e.d);
  const strikes = S.filter(e => e.wave && e.wave.type === 'strike').map(e => e.d);
  const used = [];
  const fits = d => d <= end - 500 && !ngpInLull(d, briefs, 300, 400) && !used.some(u => Math.abs(u - d) < 220)
    && own.some(o => Math.abs(o - d) <= 450) && !sets.some(f => Math.abs(f - d) < 300) && !strikes.some(s => Math.abs(s - d) < 350);
  for (const [d0, w0] of P.waves) {
    let d = ngpPastLull(d0, briefs, 300, 400, end - 500);
    if (P.s3 && d !== null && !fits(d)) {
      let best = null;
      for (let k = 1; k <= 12 && best === null; k++) for (const s of [1, -1]) if (best === null && fits(d + s * k * 50)) best = d + s * k * 50;
      d = best;
    }
    if (d === null || used.some(u => Math.abs(u - d) < 220)) continue;   // (not on top of another moved one)
    used.push(d);
    const w = Object.assign({}, w0, { ngpEscort: true, ngpElite: !!w0.elite });   // (no auto-escort on these)
    let i = S.length;
    while (i > 0 && S[i - 1].d > d) i--;
    S.splice(i, 0, { d, wave: w });
  }
  return S;
}

// add the mission's NG+ ground units (called from Game.start, after M.place)
function ngpPlace(G, M) {
  const P = G.ngp && NGP2[M.id], m = G.map;
  if (!P || !P.ground || !m || typeof m.onWater !== 'function') return;
  const R = makeRng(M.id.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));
  const briefs = ngpBriefs(G.script), end = M.end || Infinity;
  const own = G.script.filter(e => e.wave && !e.wave.ngpEscort).map(e => e.d);   // (stage 3: near the mission's own waves)
  const others = G.ground.concat(G.friends || []);
  const r0 = o => o.def.r || Math.max(o.def.rect ? o.def.rect[0] : 10, o.def.rect ? o.def.rect[1] : 10);
  for (const [kind, dWant, n] of P.ground) {
    const def = GROUND_TYPES[kind], d0 = ngpPastLull(dWant, briefs, -100, 1100, end - 1100);
    if (!def || d0 === null || (P.s3 && !own.some(o => Math.abs(o - d0) < 700))) continue;
    const r = def.r || Math.max(def.rect ? def.rect[0] : 10, def.rect ? def.rect[1] : 10);
    const free = (x, d) => (def.water ? m.onWater(x, d) && m.onWater(x - r, d) && m.onWater(x + r, d) : !m.onWater(x, d) && !m.onWater(x - r, d) && !m.onWater(x + r, d))
      && !(m.onRoad && m.onRoad(x, d, r + 4)) && !(m.reserved && m.reserved(x, d, r))
      && others.every(o => o.d === undefined || o.dead || dist2(o.x, o.d, x, d) > (r0(o) + r + 14) ** 2);
    for (let k = 0; k < n; k++) {
      // spread across the width: each its own slice, then a few tries in it
      const lo = 50 + (W - 100) * k / n, hi = 50 + (W - 100) * (k + 1) / n;
      for (let tries = 0; tries < 14; tries++) {
        const x = R.range(lo, hi), d = d0 + R.range(-120, 120);
        if (ngpInLull(d, briefs, -100, 1100) || d > end - 1100 || !free(x, d)) continue;
        const o = makeGround(kind, x, d, { ngp: true });
        let i = G.ground.length;
        while (i > 0 && (G.ground[i - 1].parent ? G.ground[i - 1].parent.d + 0.5 : G.ground[i - 1].d) > d) i--;
        G.ground.splice(i, 0, o); others.push(o);
        break;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Boss attacks. Each fires from where its source is, every `every` seconds
// (faster with the act's NG+ fire rate), once the fight is on and the source
// is on screen. A part's attack stops when the last of that part is gone.
// ---------------------------------------------------------------------------
function ngpBossCore(G) {
  // (a stage 3 boss can say where it is: null while it can't fire, undefined for the usual search)
  const P = G.ngp && NGP2[G.mission.id];
  if (P && P.core) { const c = P.core(G); if (c !== undefined) return c; }
  for (const o of G.ground) if (NGP_BOSS_CORE.has(o.kind) && !o.dead && o.active && o.sinking === undefined) return { x: o.sx, y: o.sy };
  const b = G.boss;
  if (b && !(b.impl && b.impl.ground) && b.x !== undefined && b.state !== 'dying' && !(b.hp <= 0)) return { x: b.x, y: b.y + 10 };
  // a flying boss among the aircraft: Gyrfalcon, the Wraith, the Furies, the Falcons
  for (const e of G.air) if (e.def && (e.def.bossAir || e.def.ace) && !e.dead && !e.invuln && e.state !== 'retreat') return { x: e.x, y: e.y + 10 };
  return null;
}
function ngpBossSources(G, from) {
  const onScreen = q => q && q.y > 20 && q.y < H * 0.62 && q.x > 10 && q.x < W - 10;
  if (typeof from === 'function') return from(G).filter(onScreen);
  if (from === 'core') { const c = ngpBossCore(G); return onScreen(c) ? [c] : []; }
  if (from === 'turrets') {
    const b = G.boss;
    return b && b.turrets ? b.turrets.filter(t => t.alive).map(t => ({ x: b.x + t.ox, y: b.y + t.oy })).filter(onScreen) : [];
  }
  return G.ground.filter(o => o.kind === from && !o.dead && o.active && o.sinking === undefined).map(o => ({ x: o.sx, y: o.sy })).filter(onScreen);
}
function ngpBossTick(G, dt) {
  const P = G.ngp && NGP2[G.mission.id];
  if (!P || !P.boss || !G.bossOn || G.state !== 'play' || !G.player.alive) return;
  // (a ground boss is its units: it's alive while its core is; a flying one is Game.boss)
  const b = G.boss;
  if (b ? b.state === 'dying' || b.hp <= 0 || (b.impl && b.impl.ground && !ngpBossCore(G)) : !ngpBossCore(G)) return;
  if (P.quiet && P.quiet(G)) return;   // (its own breather: they hold too)
  if (!G.ngpBoss) G.ngpBoss = P.boss.map(a => ({ t: a.first || 2 }));
  P.boss.forEach((a, i) => {
    const T = G.ngpBoss[i];
    T.t -= dt;
    if (T.t > 0) return;
    T.t = a.every * rand(0.9, 1.1) / G.diff;
    const src = ngpBossSources(G, a.from);
    if (!src.length) return;
    // (two of a part at most fire each time: a boss with six of them isn't six times the storm)
    const use = a.from === 'core' ? src.slice(0, 1) : src.length > 2 ? src.sort(() => Math.random() - 0.5).slice(0, 2) : src;
    for (const o of use) a.atk(o);
  });
}

// ---- the attacks ----
// a row of plasma orbs falling straight down, side by side
function ngpOrbRow(o, n, gap) { for (let i = 0; i < n; i++) ngpOrb(clamp(o.x + (i - (n - 1) / 2) * gap, 12, W - 12), o.y + 12); }
// slow orbs fanned out downward
function ngpOrbFan(o, n, spread) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread);
    Game.eBullets.push({ x: o.x, y: o.y + 10, vx: Math.sin(a) * 120, vy: -Math.cos(a) * 120, spr: SPR.ngpOrb, glow: SPR.glowR, gs: 40, dmg: NGP_ORB_DMG, r: 10, orb: true });
  }
  Sfx.eshot();
}
// a ring of rounds out in every direction
function ngpRing(o, n, sp) {
  const ph = rand(0, TAU);
  for (let i = 0; i < n; i++) eShot(o.x, o.y, ph + i * TAU / n, sp, SPR.bRed, 6, 5);
  Sfx.eshot();
}
// a spinning spiral of rounds for `secs`, `arms` streams
function ngpSpiral(o, secs, arms) {
  const G = Game, step = 0.1, ph = rand(0, TAU), turn = rand(0, 1) < 0.5 ? -0.34 : 0.34;
  for (let k = 0; k * step < secs; k++) {
    G.later(k * step, () => {
      if (G.state !== 'play' || !G.bossOn) return;
      const c = ngpBossCore(G) || o;
      for (let j = 0; j < arms; j++) eShot(c.x, c.y, ph + k * turn + j * TAU / arms, 150, SPR.bRed, 6, 5);
      if (k % 3 === 0) Sfx.eshot();
    });
  }
}
// marked shells: one where you're heading, the rest close round you
function ngpBarrage(o, n) {
  const p = Game.player;
  for (let i = 0; i < n; i++) {
    const lead = i === 0, x = clamp(p.x + (lead ? p.vx * 0.9 || 0 : rand(-150, 150)), 30, W - 30), y = clamp(p.y + (lead ? 0 : rand(-140, 60)), 80, H - 30);
    addMark(x, y, { r: 34, dur: 1.5 + i * 0.18, dmg: 16, src: [o.x, worldD(o.y)] });
  }
  Sfx.eshot();
}
// missiles one after another
function ngpRipple(o, n) {
  for (let i = 0; i < n; i++) Game.later(i * 0.22, () => { if (Game.state === 'play') launchMissile(o.x + rand(-8, 8), o.y + 6, Math.PI + rand(-0.4, 0.4)); });
}
// flak shells bursting round you
function ngpFlak(o, n) {
  const p = Game.player;
  for (let i = 0; i < n; i++) flakShell(o.x, o.y, clamp(p.x + rand(-140, 140), 20, W - 20), p.y - rand(40, 180));
}
// an elite flight called in (not while four or more elites are still up)
function ngpWing(type, xs) {
  if (Game.air.filter(e => e.elite && !e.dead).length >= 4) return;
  runWave({ type, xs, ngpEscort: true, ngpElite: true });
}
