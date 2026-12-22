'use strict';
// ---------------------------------------------------------------------------
// NG+ stage 3: hand-made additions to the Act III, IV and V missions, in the
// same form as stage 2 (ngp2.js: waves, ground, boss). These missions are
// already busy and full of story, so two more rules hold for them (s3):
//   - a wave lands only inside a stretch the mission already fights in
//     (within 450 of one of its own waves), and never within 300 of one of
//     its set pieces (an ace's pass, a train, a scripted scene)
//   - ground units go only where the mission already fights (within 700 of
//     one of its waves)
// A boss that isn't one of the stage 2 kinds can say where it is (core) and
// when its extra attacks hold off (quiet); `from` can be a function giving
// the points to fire from. Later bosses get less: Act V's fights carry
// their own set pieces, and Cloudbreak gets none.
// ---------------------------------------------------------------------------

// where a mission's own boss object is, while it's fighting
const ngp3BossAt = G => {
  const b = G.boss;
  return b && b.x !== undefined && b.state !== 'dying' && b.state !== 'dormant' && !(b.hp <= 0) ? { x: b.x, y: b.y } : null;
};
const ngp3Guns = G => {
  const b = G.boss;
  return b && b.guns && b.state !== 'dying' ? b.guns.filter(g => g.alive).map(g => ({ x: b.x + g.ox, y: b.y + g.oy })) : [];
};
// the Narwhal, only while it's up through the ice
const ngp3Narwhal = G => {
  const o = G.ground.find(q => q.kind === 'narwhal' && !q.dead);
  return o && o.ns === 'up' && o.rise >= 1 ? o : null;
};
// the ring trains' engines, wherever they are on the ring
const ngp3Engines = G => {
  const b = G.boss;
  return b && b.trains ? b.trains.map(t => t.engine).filter(e => e.alive && e.x !== undefined).map(e => ({ x: e.x, y: e.y })) : [];
};

Object.assign(NGP2, {
  // -------------------------------------------------------------- Act III
  crucible: {
    waves: [
      [1150, { type: 'sabre', xs: [150, 450] }],
      [1800, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2450, { type: 'kite', xs: [160, 440] }],
      [3700, { type: 'thunder', xs: [300], escorts: true }],
      [4200, { type: 'ghost', xs: [180, 420] }],
      [7150, { type: 'vulture', xs: [200, 400] }],
      [7800, { type: 'bomber', x: 420, elite: true }],
      [8550, { type: 'owl', offs: [0], tag: false }],
      [9250, { type: 'sabre', xs: [120, 300, 480] }],
      [11150, { type: 'kite', xs: [150, 450] }],
    ],
    ground: [['mammoth', 1600, 1], ['wtank', 2200, 2], ['aegis', 2250, 1], ['hailstorm', 2900, 1], ['rsam', 3900, 2],
      ['htank', 7300, 2], ['mammoth', 8200, 1], ['flak', 8900, 2], ['lance', 9800, 1], ['wtank', 10500, 2]],
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 5, 1.0), every: 5.2, first: 3 },
      { from: 'core', atk: () => ngpWing('sabre', [130, 470]), every: 18, first: 9 },
    ],
  },
  smokestack: {
    waves: [
      [1450, { type: 'sabre', xs: [150, 450] }],
      [2100, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2750, { type: 'kite', xs: [160, 440] }],
      [3450, { type: 'thunder', xs: [300] }],
      [3850, { type: 'ghost', xs: [180, 420] }],
      [5250, { type: 'owl', offs: [0], tag: false }],
      [5850, { type: 'vulture', xs: [200, 400] }],
      [6400, { type: 'bomber', x: 200, elite: true }],
      [7000, { type: 'sabre', xs: [120, 300, 480] }],
      [7550, { type: 'thunder', xs: [180, 420] }],
      [8000, { type: 'kite', xs: [150, 450] }],
    ],
    ground: [['mammoth', 1500, 1], ['wtank', 2300, 2], ['rsam', 3000, 2], ['hailstorm', 3600, 1], ['htank', 5200, 2],
      ['aegis', 5900, 1], ['wtank', 5950, 2], ['flak', 6700, 2], ['mammoth', 7400, 1], ['rsam', 7900, 2]],
    boss: [
      { from: 'cstack', atk: o => ngpFlak(o, 1), every: 4.6, first: 3 },
      { from: 'core', atk: o => ngpRing(o, 20, 140), every: 5.6, first: 2 },
    ],
  },
  eyrie: {
    waves: [
      // (Gyrfalcon's passes at 3500, 4400, 5250, 6900 and 7600 keep their room)
      [1650, { type: 'kite', xs: [160, 440] }],
      [2150, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2650, { type: 'sabre', xs: [150, 450] }],
      [3100, { type: 'owl', offs: [0], tag: false }],
      [4050, { type: 'thunder', xs: [300] }],
      [4750, { type: 'ghost', xs: [180, 420] }],
      [7250, { type: 'sabre', xs: [120, 300, 480] }],
      [8100, { type: 'thunder', xs: [180, 420] }],
    ],
    ground: [['mammoth', 1400, 1], ['wtank', 1900, 2], ['rsam', 2200, 2], ['hailstorm', 4000, 1], ['htank', 4800, 2],
      ['flak', 5300, 2], ['mammoth', 7000, 1], ['wtank', 7500, 2]],
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 7, 1.2), every: 4.8, first: 3 },
      { from: 'core', atk: () => ngpWing('ghost', [150, 450]), every: 17, first: 8 },
    ],
  },
  lockstep: {
    waves: [
      [1300, { type: 'sabre', xs: [150, 450] }],
      [1850, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2600, { type: 'kite', xs: [160, 440] }],
      [3250, { type: 'thunder', xs: [300] }],
      [3650, { type: 'ghost', xs: [180, 420] }],
      [5350, { type: 'owl', offs: [0], tag: false }],
      [6050, { type: 'vulture', xs: [200, 400] }],
      [6800, { type: 'bomber', x: 420, elite: true }],
      [7500, { type: 'sabre', xs: [120, 300, 480] }],
      [8150, { type: 'thunder', xs: [180, 420], escorts: true }],
      [8900, { type: 'kite', xs: [150, 450] }],
      [10200, { type: 'ghost', xs: [160, 440] }],
      [10700, { type: 'bomber', x: 200, elite: true }],
      [11250, { type: 'vulture', xs: [200, 400] }],
      [11900, { type: 'sabre', xs: [130, 470] }],
    ],
    ground: [['htank', 1500, 3], ['mammoth', 2200, 1], ['rsam', 2900, 2], ['wtank', 3500, 2], ['aegis', 3550, 1],
      ['hailstorm', 5500, 1], ['mammoth', 6400, 1], ['flak', 7100, 2], ['wtank', 8000, 2], ['rsam', 9300, 2],
      ['mammoth', 10200, 1], ['hailstorm', 10900, 1], ['wtank', 11600, 2]],
    boss: [
      { from: 'iturret', atk: o => ngpOrbRow(o, 3, 30), every: 4.2, first: 2 },
      { from: 'core', atk: o => ngpSpiral(o, 2.2, 3), every: 7.5, first: 4 },
    ],
  },
  irontide: {
    waves: [
      [1350, { type: 'sabre', xs: [150, 450] }],
      [1950, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2650, { type: 'kite', xs: [160, 440] }],
      [3300, { type: 'thunder', xs: [300] }],
      [3700, { type: 'ghost', xs: [180, 420] }],
      [5600, { type: 'owl', offs: [0], tag: false }],
      [6300, { type: 'vulture', xs: [200, 400] }],
      [7100, { type: 'bomber', x: 420, elite: true }],
      [7900, { type: 'sabre', xs: [120, 300, 480] }],
      [8600, { type: 'thunder', xs: [180, 420] }],
      [9300, { type: 'kite', xs: [150, 450] }],
      [10000, { type: 'ghost', xs: [160, 440] }],
      [10750, { type: 'bomber', x: 200, escorts: true, elite: true }],
      [11550, { type: 'vulture', xs: [200, 400] }],
      [13450, { type: 'thunder', xs: [300], escorts: true }],
      [14200, { type: 'sabre', xs: [130, 470] }],
      [14900, { type: 'kite', xs: [140, 300, 460] }],
      [15700, { type: 'ghost', xs: [180, 420] }],
      [16400, { type: 'bomber', x: 400, elite: true }],
      [17700, { type: 'vulture', xs: [200, 400] }],
      [18350, { type: 'sabre', xs: [120, 300, 480] }],
    ],
    ground: [['htank', 1500, 3], ['mammoth', 2300, 1], ['rsam', 3000, 2], ['wtank', 3800, 2], ['aegis', 3850, 1],
      ['hailstorm', 5800, 1], ['mammoth', 6800, 1], ['flak', 7400, 2], ['wtank', 8300, 2], ['rsam', 9100, 2],
      ['mammoth', 10000, 1], ['ripsaw', 10900, 1], ['hailstorm', 11600, 1], ['mammoth', 13600, 1], ['wtank', 14400, 2],
      ['rsam', 15200, 2], ['mammoth', 16000, 1], ['hailstorm', 17800, 1], ['wtank', 18200, 2]],
    // (it eases off at 40% while a railgun takes Tinker: so do these)
    quiet: G => G.ground.some(o => o.kind === 'behemoth' && !o.dead && o.lullT > 0),
    boss: [
      { from: 'bsec', atk: o => ngpFlak(o, 1), every: 4.4, first: 3 },
      { from: 'core', atk: o => ngpOrbFan(o, 6, 1.1), every: 5.2, first: 2 },
    ],
  },
  lifeline: {
    // (no boss: Dustoff One's hold, with its armor already raised)
    waves: [
      [1350, { type: 'sabre', xs: [150, 450] }],
      [1950, { type: 'kite', xs: [160, 440] }],
      [2450, { type: 'thunder', xs: [300] }],
      [4100, { type: 'ghost', xs: [180, 420] }],
      [4650, { type: 'vulture', xs: [200, 400] }],
      [5300, { type: 'owl', offs: [0], tag: false }],
      [5750, { type: 'sabre', xs: [120, 300, 480] }],
    ],
    ground: [['htank', 1500, 2], ['rsam', 2200, 2], ['mammoth', 4200, 1], ['wtank', 4800, 2], ['hailstorm', 5500, 1]],
  },
  undercroft: {
    waves: [
      [1600, { type: 'sabre', xs: [150, 450] }],
      [2150, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2800, { type: 'kite', xs: [160, 440] }],
      [3400, { type: 'thunder', xs: [300] }],
      [3750, { type: 'ghost', xs: [180, 420] }],
      [4850, { type: 'owl', offs: [0], tag: false }],
      [5450, { type: 'vulture', xs: [200, 400] }],
      [6050, { type: 'bomber', x: 420, elite: true }],
      [6650, { type: 'sabre', xs: [120, 300, 480] }],
      [7250, { type: 'thunder', xs: [180, 420] }],
      [7500, { type: 'kite', xs: [150, 450] }],
    ],
    ground: [['mammoth', 1700, 1], ['wtank', 2400, 2], ['rsam', 3100, 2], ['hailstorm', 3600, 1], ['htank', 4900, 3],
      ['aegis', 5500, 1], ['wtank', 5550, 2], ['flak', 6300, 2], ['mammoth', 7000, 1]],
    boss: [
      { from: 'ucpump', atk: o => ngpBarrage(o, 2), every: 5.4, first: 3 },
      { from: 'core', atk: o => ngpOrbRow(o, 5, 40), every: 4.6, first: 2 },
    ],
  },
  vossbergfalls: {
    // (Gyrfalcon's passes, his argument and the doctor's crossing all keep their room)
    waves: [
      [1750, { type: 'kite', xs: [160, 440] }],
      [2050, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [2400, { type: 'sabre', xs: [150, 450] }],
      [2700, { type: 'thunder', xs: [300] }],
      [8150, { type: 'vulture', xs: [200, 400] }],
      [8650, { type: 'sabre', xs: [120, 300, 480] }],
      // (nothing in the air while Sand's car runs for the bridge, 12200-17200:
      // the strikes on it need your guns)
      [17700, { type: 'thunder', xs: [180, 420] }],
    ],
    ground: [['htank', 1400, 3], ['rsam', 2000, 2], ['mammoth', 2600, 1], ['wtank', 8200, 2], ['hailstorm', 8800, 1],
      ['mammoth', 13800, 1], ['flak', 14400, 2], ['wtank', 15200, 2], ['rsam', 16200, 2]],
    boss: [
      { from: 'vftower', atk: o => ngpOrbFan(o, 3, 0.6), every: 4.4, first: 2 },
      { from: 'core', atk: o => ngpRing(o, 22, 140), every: 6, first: 4 },
    ],
  },
  // --------------------------------------------------------------- Act IV
  blackarchive: {
    waves: [
      [1650, { type: 'kite', xs: [160, 440] }],
      [2750, { type: 'thunder', xs: [300], escorts: true }],
      [3200, { type: 'ghost', xs: [180, 420] }],
      [3650, { type: 'owl', offs: [0], tag: false }],
      [4250, { type: 'vulture', xs: [200, 400] }],
      [4950, { type: 'gunbox', n: 2 }],
      [5550, { type: 'bomber', x: 300, elite: true }],
      [7850, { type: 'sabre', xs: [120, 300, 480] }],
      [8350, { type: 'kite', xs: [150, 450] }],
      [9000, { type: 'thunder', xs: [180, 420] }],
      [12150, { type: 'ghost', xs: [180, 420] }],
      [12450, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [12850, { type: 'swarm', n: 8 }],
      [13600, { type: 'gunbox', n: 2 }],
      [14400, { type: 'kite', xs: [140, 300, 460] }],
    ],
    ground: [['mammoth', 1500, 1], ['wtank', 2200, 2], ['aegis', 2250, 1], ['rsam', 3300, 2], ['hailstorm', 4000, 1],
      ['lance', 4600, 1], ['mammoth', 5200, 1], ['flak', 7900, 2], ['wtank', 8600, 2], ['rsam', 9300, 2],
      ['mammoth', 11800, 1], ['lance', 12500, 1], ['hailstorm', 13300, 1], ['wtank', 14000, 2]],
    boss: [
      { from: 'core', atk: o => ngpOrbRow(o, 3, 30), every: 4.4, first: 3 },
      { from: 'core', atk: () => ngpWing('kite', [160, 440]), every: 18, first: 9 },
    ],
  },
  thinice: {
    waves: [
      [2900, { type: 'thunder', xs: [300], escorts: true }],
      [3300, { type: 'ghost', xs: [180, 420] }],
      [3700, { type: 'owl', offs: [0], tag: false }],
      [4100, { type: 'vulture', xs: [200, 400] }],
      [4500, { type: 'gunbox', n: 2 }],
      [5100, { type: 'bomber', x: 300, elite: true }],
      [5800, { type: 'swarm', n: 8 }],
      [8500, { type: 'sabre', xs: [120, 300, 480] }],
      [9000, { type: 'kite', xs: [150, 450] }],
      [9450, { type: 'thunder', xs: [180, 420] }],
      [10450, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [10900, { type: 'ghost', xs: [160, 440] }],
      [11400, { type: 'gunbox', n: 2 }],
      [12500, { type: 'vulture', xs: [200, 400] }],
      [13250, { type: 'kite', xs: [140, 300, 460] }],
    ],
    // (the lake's ice is the column's road: guns on the shores only)
    ground: [['htank', 1500, 3], ['wtank', 3200, 2], ['rsam', 4300, 2], ['hailstorm', 5000, 1], ['flak', 8200, 2],
      ['wtank', 9000, 2], ['rsam', 9800, 2], ['hailstorm', 11000, 1], ['flak', 12000, 2], ['rsam', 12800, 2]],
    // (only while it's up through the ice)
    core: G => { const o = ngp3Narwhal(G); return o ? { x: o.sx, y: o.sy } : null; },
    boss: [
      { from: 'core', atk: o => ngpRing(o, 20, 140), every: 5, first: 2 },
      { from: G => { const o = ngp3Narwhal(G); return o ? o.guns.filter(g => !g.dead).map(g => ({ x: g.sx, y: g.sy })) : []; },
        atk: o => ngpOrbRow(o, 2, 24), every: 4, first: 3 },
    ],
  },
  northlight: {
    waves: [
      [2650, { type: 'thunder', xs: [300], escorts: true }],
      [3050, { type: 'kite', xs: [160, 440] }],
      [3450, { type: 'ghost', xs: [180, 420] }],
      [3850, { type: 'owl', offs: [0], tag: false }],
      [4250, { type: 'vulture', xs: [200, 400] }],
      [4800, { type: 'gunbox', n: 2 }],
      [5200, { type: 'bomber', x: 300, elite: true }],
      [5650, { type: 'swarm', n: 8 }],
      [8300, { type: 'sabre', xs: [120, 300, 480] }],
      [8950, { type: 'kite', xs: [150, 450] }],
      [9600, { type: 'thunder', xs: [180, 420] }],
      [10200, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [10900, { type: 'ghost', xs: [160, 440] }],
      [11550, { type: 'gunbox', n: 2 }],
      [12200, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['htank', 1500, 3], ['rsam', 2600, 2], ['mammoth', 3500, 1], ['wtank', 4200, 2], ['aegis', 4250, 1],
      ['hailstorm', 5000, 1], ['flak', 8400, 2], ['mammoth', 9200, 1], ['lance', 9900, 1], ['wtank', 10600, 2],
      ['rsam', 11400, 2], ['hailstorm', 12000, 1]],
    // (only while it shows itself: nothing gives away a hidden Wraith)
    core: G => { const e = G.wraith; return e && !e.dead && e.reveal > 0.5 ? { x: e.x, y: e.y + 10 } : null; },
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 7, 1.4), every: 5, first: 3 },
      { from: 'core', atk: () => ngpWing('ghost', [150, 450]), every: 16, first: 8 },
    ],
  },
  lighthouse: {
    waves: [
      [1850, { type: 'kite', xs: [160, 440] }],
      [2250, { type: 'thunder', xs: [300], escorts: true }],
      [2700, { type: 'ghost', xs: [180, 420] }],
      [3150, { type: 'owl', offs: [0], tag: false }],
      [3550, { type: 'vulture', xs: [200, 400] }],
      [4550, { type: 'gunbox', n: 2 }],
      [5200, { type: 'bomber', x: 300, elite: true }],
      [5650, { type: 'swarm', n: 8 }],
      [8250, { type: 'sabre', xs: [120, 300, 480] }],
      [8600, { type: 'kite', xs: [150, 450] }],
      [9350, { type: 'thunder', xs: [180, 420] }],
      [10300, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [10850, { type: 'ghost', xs: [160, 440] }],
      [11250, { type: 'gunbox', n: 2 }],
      [11700, { type: 'vulture', xs: [200, 400] }],
    ],
    // (the fjord's water is the fleet's: guns on the shores only)
    ground: [['rsam', 1500, 2], ['flak', 2300, 2], ['hailstorm', 3000, 1], ['wtank', 3600, 2], ['rsam', 4300, 2],
      ['flak', 5000, 2], ['hailstorm', 7700, 1], ['wtank', 8600, 2], ['rsam', 9500, 2], ['flak', 10500, 2], ['hailstorm', 11500, 1]],
    boss: [
      { from: 'lhgun', atk: o => ngpFlak(o, 1), every: 4.6, first: 3 },
      { from: 'core', atk: o => ngpOrbRow(o, 5, 42), every: 5, first: 2 },
    ],
  },
  hive: {
    // (our own yard: no enemy guns placed in it, only more in the air)
    waves: [
      [2650, { type: 'kite', xs: [160, 440] }],
      [3550, { type: 'owl', offs: [0], tag: false }],
      [3900, { type: 'vulture', xs: [200, 400] }],
      [6200, { type: 'gunbox', n: 2 }],
      [6700, { type: 'bomber', x: 300, elite: true }],
      [7300, { type: 'ghost', xs: [180, 420] }],
      [8350, { type: 'sabre', xs: [120, 300, 480] }],
      [8800, { type: 'kite', xs: [150, 450] }],
      [9200, { type: 'thunder', xs: [180, 420] }],
    ],
    boss: [
      { from: 'core', atk: o => ngpRing(o, 18, 140), every: 6.2, first: 4 },
      { from: 'core', atk: o => ngpOrbFan(o, 5, 1.0), every: 5.4, first: 2 },
    ],
  },
  shieldwall: {
    waves: [
      [2200, { type: 'kite', xs: [160, 440] }],
      [2600, { type: 'thunder', xs: [300], escorts: true }],
      [3300, { type: 'ghost', xs: [180, 420] }],
      [3700, { type: 'owl', offs: [0], tag: false }],
      [4100, { type: 'vulture', xs: [200, 400] }],
      [4500, { type: 'gunbox', n: 2 }],
      [5000, { type: 'bomber', x: 300, elite: true }],
      [7500, { type: 'sabre', xs: [120, 300, 480] }],
      [8000, { type: 'kite', xs: [150, 450] }],
      [8500, { type: 'thunder', xs: [180, 420] }],
      [9400, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [10000, { type: 'ghost', xs: [160, 440] }],
      [10700, { type: 'gunbox', n: 2 }],
      [11200, { type: 'vulture', xs: [200, 400] }],
    ],
    ground: [['mammoth', 2000, 1], ['wtank', 2600, 2], ['rsam', 3400, 2], ['hailstorm', 4200, 1], ['lance', 4800, 1],
      ['flak', 7600, 2], ['mammoth', 8400, 1], ['wtank', 9200, 2], ['rsam', 10000, 2], ['hailstorm', 10800, 1]],
    core: ngp3BossAt,
    boss: [
      { from: ngp3Guns, atk: o => ngpOrbRow(o, 2, 26), every: 4.6, first: 3 },
      { from: 'core', atk: o => ngpSpiral(o, 2.2, 3), every: 8, first: 5 },
    ],
  },
  prototype: {
    waves: [
      [2150, { type: 'kite', xs: [160, 440] }],
      [2850, { type: 'thunder', xs: [300] }],
      [3350, { type: 'ghost', xs: [180, 420] }],
      [3850, { type: 'vulture', xs: [200, 400] }],
      [5750, { type: 'owl', offs: [0], tag: false }],
      [6050, { type: 'gunbox', n: 2 }],
      [6600, { type: 'bomber', x: 300, elite: true }],
      [7200, { type: 'sabre', xs: [120, 300, 480] }],
      [7700, { type: 'kite', xs: [150, 450] }],
    ],
    ground: [['wtank', 2300, 2], ['rsam', 3000, 2], ['hailstorm', 3700, 1], ['flak', 5800, 2], ['mammoth', 6500, 1], ['wtank', 7000, 2]],
    // (the battery's substation while it stands; then Gyrfalcon's Mk1)
    core: G => { const s = G.ground.find(o => o.kind === 'ptsub' && !o.dead && o.active !== false); return s ? { x: s.sx, y: s.sy } : undefined; },
    boss: [
      { from: 'ptflak', atk: o => ngpFlak(o, 1), every: 5, first: 3 },
      { from: 'core', atk: o => ngpOrbFan(o, 5, 1.0), every: 5.5, first: 2 },
    ],
  },
  aurora: {
    waves: [
      [2050, { type: 'kite', xs: [160, 440] }],
      [2550, { type: 'thunder', xs: [300] }],
      [3050, { type: 'ghost', xs: [180, 420] }],
      [3450, { type: 'owl', offs: [0], tag: false }],
      [4250, { type: 'vulture', xs: [200, 400] }],
      [4650, { type: 'gunbox', n: 2 }],
      [5250, { type: 'bomber', x: 300, elite: true }],
      [7850, { type: 'sabre', xs: [120, 300, 480] }],
      [8350, { type: 'kite', xs: [150, 450] }],
      [8950, { type: 'thunder', xs: [180, 420] }],
      [9400, { type: 'ghost', xs: [160, 440] }],
    ],
    ground: [['mammoth', 2100, 1], ['wtank', 2800, 2], ['rsam', 3600, 2], ['hailstorm', 4400, 1], ['flak', 7900, 2],
      ['mammoth', 8600, 1], ['wtank', 9200, 2]],
    core: ngp3BossAt,
    boss: [
      { from: 'core', atk: o => ngpOrbRow(o, 4, 40), every: 5.5, first: 3 },
    ],
  },
  // ---------------------------------------------------------------- Act V
  overture: {
    waves: [
      [2350, { type: 'bomber', x: 300, escorts: true, elite: true }],
      [3150, { type: 'thunder', xs: [300], escorts: true }],
      [3850, { type: 'gunbox', n: 2 }],
      [5150, { type: 'swarm', n: 8 }],
      [8250, { type: 'sabre', xs: [120, 300, 480] }],
      [9900, { type: 'thunder', xs: [180, 420] }],
      [11850, { type: 'gunbox', n: 2 }],
      [12900, { type: 'bomber', x: 420, elite: true }],
      [14800, { type: 'thunder', xs: [300], escorts: true }],
      [15700, { type: 'gunbox', n: 2 }],
      [19400, { type: 'bomber', x: 200, elite: true }],
      [20300, { type: 'gunbox', n: 2 }],
      [21000, { type: 'thunder', xs: [180, 420] }],
    ],
    ground: [['mammoth', 2500, 2], ['aegis', 2550, 1], ['wtank', 3300, 2], ['hailstorm', 4100, 1], ['rsam', 4900, 2],
      ['mammoth', 8000, 1], ['flak', 9000, 2], ['mammoth', 12000, 1], ['aegis', 12050, 1], ['hailstorm', 13000, 1],
      ['wtank', 14000, 2], ['rsam', 15000, 2], ['mammoth', 16200, 1], ['wtank', 19300, 2], ['hailstorm', 20200, 1]],
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 4, 0.8), every: 7, first: 4 },
    ],
  },
  seawall: {
    waves: [
      [2650, { type: 'thunder', xs: [300], escorts: true }],
      [3350, { type: 'gunbox', n: 2 }],
      [4300, { type: 'kite', xs: [140, 300, 460] }],
      [4750, { type: 'bomber', x: 300, elite: true }],
      // (nothing while the fleet runs in to the beach, 7800-9770)
      [7450, { type: 'sabre', xs: [120, 300, 480] }],
      [9250, { type: 'thunder', xs: [180, 420] }],
      [11100, { type: 'gunbox', n: 2 }],
      [11650, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [12050, { type: 'swarm', n: 8 }],
      [13300, { type: 'swarm', n: 8 }],
      [15650, { type: 'thunder', xs: [300], escorts: true }],
      [16300, { type: 'gunbox', n: 2 }],
      [17100, { type: 'bomber', x: 200, elite: true }],
    ],
    // (the sea is the fleet's: guns along the shore)
    ground: [['mammoth', 2700, 1], ['wtank', 3500, 2], ['rsam', 4300, 2], ['hailstorm', 7300, 1], ['flak', 8300, 2],
      ['mammoth', 10800, 1], ['wtank', 12000, 2], ['rsam', 13500, 2], ['mammoth', 15500, 1], ['wtank', 16000, 2],
      ['aegis', 16050, 1], ['hailstorm', 17000, 1]],
    boss: [
      { from: 'core', atk: o => ngpRing(o, 18, 140), every: 6.5, first: 4 },
    ],
  },
  ringrail: {
    waves: [
      [2500, { type: 'thunder', xs: [300], escorts: true }],
      [3200, { type: 'gunbox', n: 2 }],
      [4500, { type: 'bomber', x: 300, elite: true }],
      [5100, { type: 'swarm', n: 8 }],
      [8600, { type: 'sabre', xs: [120, 300, 480] }],
      [9250, { type: 'thunder', xs: [180, 420] }],
      [10000, { type: 'gunbox', n: 2 }],
      [10800, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [12200, { type: 'swarm', n: 8 }],
      [14150, { type: 'thunder', xs: [300], escorts: true }],
      [14900, { type: 'gunbox', n: 2 }],
      [15700, { type: 'bomber', x: 200, elite: true }],
      [16400, { type: 'kite', xs: [140, 300, 460] }],
    ],
    ground: [['mammoth', 2600, 2], ['aegis', 2650, 1], ['wtank', 3400, 2], ['hailstorm', 4200, 1], ['rsam', 5000, 2],
      ['mammoth', 8800, 2], ['flak', 9600, 2], ['wtank', 10400, 2], ['hailstorm', 11200, 1], ['mammoth', 14300, 2],
      ['aegis', 14350, 1], ['rsam', 15200, 2], ['wtank', 16000, 2], ['hailstorm', 16800, 1]],
    // (the three trains are the boss: their engines fire these)
    core: G => ngp3Engines(G)[0] || null,
    boss: [
      { from: ngp3Engines, atk: o => ngpOrbRow(o, 3, 30), every: 5, first: 3 },
    ],
  },
  scorched: {
    waves: [
      [2150, { type: 'thunder', xs: [300], escorts: true }],
      [2850, { type: 'gunbox', n: 2 }],
      [4250, { type: 'bomber', x: 300, elite: true }],
      [4900, { type: 'swarm', n: 8 }],
      [7650, { type: 'sabre', xs: [120, 300, 480] }],
      [8300, { type: 'thunder', xs: [180, 420] }],
      [8950, { type: 'gunbox', n: 2 }],
      [9700, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [12400, { type: 'swarm', n: 8 }],
      [13000, { type: 'thunder', xs: [300], escorts: true }],
      [13700, { type: 'gunbox', n: 2 }],
      [14300, { type: 'bomber', x: 200, elite: true }],
    ],
    ground: [['mammoth', 2300, 2], ['aegis', 2350, 1], ['wtank', 3100, 2], ['hailstorm', 3900, 1], ['rsam', 4700, 2],
      ['mammoth', 7800, 2], ['flak', 8600, 2], ['wtank', 9400, 2], ['mammoth', 11900, 2], ['aegis', 11950, 1],
      ['hailstorm', 12800, 1], ['rsam', 13600, 2]],
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 4, 0.8), every: 7, first: 4 },
    ],
  },
  cloudbreak: {
    // (above the cloud: nothing on the ground; the Zenith's fight is busy
    // enough with the Falcons in it, so no extra attacks there)
    waves: [
      [2650, { type: 'thunder', xs: [300], escorts: true }],
      [3850, { type: 'gunbox', n: 2 }],
      [4850, { type: 'bomber', x: 300, elite: true }],
      [8650, { type: 'thunder', xs: [180, 420] }],
      [9650, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [10700, { type: 'gunbox', n: 2 }],
      [14350, { type: 'thunder', xs: [300], escorts: true }],
      [15450, { type: 'bomber', x: 200, elite: true }],
      [16400, { type: 'gunbox', n: 2 }],
      [18300, { type: 'thunder', xs: [180, 420] }],
    ],
  },
  lastlight: {
    waves: [
      [1800, { type: 'thunder', xs: [300], escorts: true }],
      [2400, { type: 'gunbox', n: 2 }],
      [3600, { type: 'bomber', x: 300, elite: true }],
      [4550, { type: 'sabre', xs: [120, 300, 480] }],
      [7250, { type: 'thunder', xs: [180, 420] }],
      [7750, { type: 'gunbox', n: 2 }],
      [8250, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [13550, { type: 'kite', xs: [140, 300, 460] }],
      [14300, { type: 'thunder', xs: [300], escorts: true }],
      [15000, { type: 'gunbox', n: 2 }],
      [15700, { type: 'bomber', x: 200, elite: true }],
      [16300, { type: 'swarm', n: 8 }],
      [17600, { type: 'thunder', xs: [180, 420] }],
    ],
    ground: [['mammoth', 1900, 2], ['aegis', 1950, 1], ['wtank', 2700, 2], ['hailstorm', 3500, 1], ['rsam', 4300, 2],
      ['mammoth', 7300, 2], ['flak', 8000, 2], ['mammoth', 13900, 2], ['aegis', 13950, 1], ['wtank', 14700, 2],
      ['hailstorm', 15500, 1], ['rsam', 16300, 2], ['wtank', 17100, 2]],
    core: ngp3BossAt,
    boss: [
      { from: ngp3Guns, atk: o => ngpOrbRow(o, 2, 26), every: 5, first: 3 },
      { from: 'core', atk: o => ngpRing(o, 20, 140), every: 7, first: 5 },
    ],
  },
  hohenwacht: {
    waves: [
      [2350, { type: 'thunder', xs: [300], escorts: true }],
      [2900, { type: 'gunbox', n: 2 }],
      [4400, { type: 'bomber', x: 300, elite: true }],
      [6700, { type: 'swarm', n: 8 }],
      [7100, { type: 'sabre', xs: [120, 300, 480] }],
      [7600, { type: 'thunder', xs: [180, 420] }],
      [8250, { type: 'gunbox', n: 2 }],
      [9500, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [12800, { type: 'thunder', xs: [300], escorts: true }],
      [13950, { type: 'gunbox', n: 2 }],
      [14600, { type: 'bomber', x: 200, elite: true }],
      [18000, { type: 'thunder', xs: [180, 420] }],
    ],
    ground: [['mammoth', 2500, 2], ['aegis', 2550, 1], ['wtank', 3600, 2], ['hailstorm', 4300, 1], ['rsam', 6600, 2],
      ['mammoth', 7400, 2], ['flak', 8400, 2], ['wtank', 9600, 2], ['mammoth', 12700, 2], ['aegis', 12750, 1],
      ['hailstorm', 13800, 1], ['rsam', 14600, 2], ['wtank', 17300, 2]],
    // (the Crown: only Hammer can bring it down, and your guns are for what
    // goes after Hammer, so nothing more to shoot here: orbs to dodge)
    core: ngp3BossAt,
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 5, 1.0), every: 6.5, first: 4 },
    ],
  },
  stormwake: {
    waves: [
      [1650, { type: 'thunder', xs: [300], escorts: true }],
      [2300, { type: 'gunbox', n: 2 }],
      [3500, { type: 'bomber', x: 300, elite: true }],
      [3950, { type: 'swarm', n: 8 }],
      [5650, { type: 'sabre', xs: [120, 300, 480] }],
      [6300, { type: 'thunder', xs: [180, 420] }],
      [6900, { type: 'gunbox', n: 2 }],
      [7500, { type: 'bomber', x: 420, escorts: true, elite: true }],
      [9950, { type: 'thunder', xs: [300], escorts: true }],
      [10600, { type: 'gunbox', n: 2 }],
      [11200, { type: 'bomber', x: 200, elite: true }],
    ],
    ground: [['mammoth', 1800, 2], ['aegis', 1850, 1], ['wtank', 2600, 2], ['hailstorm', 3300, 1], ['rsam', 3900, 2],
      ['mammoth', 5800, 2], ['flak', 6600, 2], ['wtank', 7400, 2], ['mammoth', 10000, 2], ['aegis', 10050, 1],
      ['hailstorm', 10800, 1], ['rsam', 11400, 2]],
    // (his duel stays one on one: only a fan of orbs now and then)
    boss: [
      { from: 'core', atk: o => ngpOrbFan(o, 5, 1.0), every: 6.5, first: 4 },
    ],
  },
});
for (const id of ['crucible', 'smokestack', 'eyrie', 'lockstep', 'irontide', 'lifeline', 'undercroft', 'vossbergfalls',
  'blackarchive', 'thinice', 'northlight', 'lighthouse', 'hive', 'shieldwall', 'prototype', 'aurora',
  'overture', 'seawall', 'ringrail', 'scorched', 'cloudbreak', 'lastlight', 'hohenwacht', 'stormwake']) NGP2[id].s3 = true;
