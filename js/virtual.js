'use strict';
// ---------------------------------------------------------------------------
// Virtual sortie: the flight simulator in the hangar.
//   The virtual loadout. A switch in the hangar swaps your real loadout for
//     a trial one: any weapon, system, upgrade or airframe tier that is in
//     stock by the act the campaign has reached, bought or not (in freeplay,
//     everything). It is kept separately and never touches the real one.
//   The sortie. An endless run over a neon grid with random enemies, air and
//     ground. You can't be hurt, racks refill when they run dry, and nothing
//     is paid or counted. A readout shows time, kills, damage per second and
//     the damage you would have taken. Pause (Esc) to leave.
//   The look. The whole frame goes through a vaporwave palette swap: the
//     usual palette is mapped onto a purple-to-cyan ramp, with anything warm
//     (fire, tracers, enemy markings) onto a magenta-to-gold sunset ramp.
// ---------------------------------------------------------------------------

const Virtual = {
  on: false,

  // what can be tried: in freeplay everything, in the campaign whatever the
  // Quartermaster has in stock by now
  all() { return Mode.free(); },
  avail(id) { return this.all() || START_KIT.includes(id) || Progress.inStock(id); },
  availUp(u) { return this.all() || Upgrades.act(u) <= Progress.act(); },
  maxTier(A) { return this.all() ? A.tiers.length : A.tiers.filter(T => T.act <= Progress.act()).length; },

  data() { return Store.load().virt || { ups: [], frame: {}, off: [] }; },
  put(fn) { const s = Store.load(); s.virt = Object.assign({ ups: [], frame: {}, off: [] }, s.virt); fn(s.virt); Store.save(s); },

  // the first time in, the virtual loadout starts as a copy of the real one
  enter() {
    const s = Store.load();
    if (!s.virt) {
      const real = Loadout.get(Mode.get());
      s.virt = { ups: real.ups.slice(), frame: Object.assign({}, real.frame), off: Object.keys(SYSTEMS).filter(id => !real[id]) };
      s.virtLoadout = { gun: real.gun, main: real.main, special: real.special };
      Store.save(s);
    }
    this.on = true;
  },
  exit() { this.on = false; },

  // the loadout's upgrades, airframe and systems, as Loadout.get wants them
  ups() { return this.data().ups.filter(id => { const u = Upgrades.get(id); return u && this.availUp(u); }); },
  frame() {
    const f = {}, src = this.data().frame || {};
    for (const A of AIRFRAME) { const t = Math.min(src[A.id] | 0, this.maxTier(A)); if (t) f[A.id] = t; }
    return f;
  },
  sysOn(id) { return this.avail(id) && !this.data().off.includes(id); },

  // hangar toggles
  has(id) { const u = Upgrades.get(id); return !!u && this.availUp(u) && this.data().ups.includes(id); },
  toggle(id) {
    const u = Upgrades.get(id);
    if (!u || !this.availUp(u)) return;
    this.put(v => { v.ups = v.ups.includes(id) ? v.ups.filter(x => x !== id) : v.ups.concat(id); });
  },
  sysToggle(id) {
    if (!this.avail(id)) return;
    this.put(v => { v.off = v.off.includes(id) ? v.off.filter(x => x !== id) : v.off.concat(id); });
  },
  tier(id) { return Math.min(this.data().frame[id] | 0, this.maxTier(frameLine(id))); },
  setTier(id, t) {
    const n = clamp(t | 0, 0, this.maxTier(frameLine(id)));
    this.put(v => { v.frame = Object.assign({}, v.frame, { [id]: n }); });
  },
};

// ---------------------------------------------------------------------------
// The vaporwave palette swap (used in place of the normal frame snap)
// ---------------------------------------------------------------------------
const VAPOR_COOL = ['#0d0221', '#1a0938', '#2a1052', '#3d176c', '#552489', '#6d35a8', '#5c5fd6', '#3f97ec', '#43d2f2', '#a6f6ff', '#f2fdff'];
const VAPOR_WARM = ['#2b0a3d', '#5e0f5f', '#9c1871', '#d92a7f', '#ff4f8b', '#ff7a72', '#ffa65e', '#ffd36e', '#fff1c9'];
let VAPOR_LUT = null;
function vaporLUT() {
  if (VAPOR_LUT) return VAPOR_LUT;
  const swap = new Map();
  for (const [r, g, b] of PAL_RGB) {
    const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const warm = r > b + 30 && r >= g && mx - mn > 50;
    const ramp = warm ? VAPOR_WARM : VAPOR_COOL;
    const i = Math.round(clamp(Math.pow(L, 0.85), 0, 1) * (ramp.length - 1));
    swap.set(((255 << 24) | (b << 16) | (g << 8) | r) >>> 0, hexToU32(ramp[i]));
  }
  VAPOR_LUT = new Uint32Array(32768);
  for (let i = 0; i < VAPOR_LUT.length; i++) VAPOR_LUT[i] = swap.get(LUT[i]) || LUT[i];
  return VAPOR_LUT;
}

// ---------------------------------------------------------------------------
// The grid
// ---------------------------------------------------------------------------
const VIRT = { GRID: 50, MAJOR: 200, ROAD_HW: 22, SLOT: 640 };
// these are palette colours picked for what the swap turns them into
const VC = {
  base: [24, 20, 30],
  minorV: '#5d8aa0', majorV: '#8fb8c9',    // purple and blue
  minorH: '#6b4e73', majorH: '#c2577a',    // violet and magenta
  road: '#0e0f0d', edge: '#d3cbb4', dash: '#efb055',
  wire: '#8fb8c9', wireHi: '#ebe2c8', plinth: '#494b44',
  sun: ['#f7d88a', '#efb055', '#e08236', '#c75b26', '#c2577a'],
};

function generateVirtual(seed) {
  const R = makeRng(seed ^ 0x51ed270b);
  const p0 = R() * TAU, p1 = R() * TAU;
  const m = { seed, stops: [[-1e9, VC.base], [1e9, VC.base]], plain: true, paint: paintVirtual };
  // a neon highway that wanders down the middle, for the convoys
  m.roadX = d => 300 + 150 * Math.sin(d * 0.00055 + p0) + 40 * Math.sin(d * 0.0017 + p1);
  m.roadDX = d => (m.roadX(d + 1) - m.roadX(d - 1)) / 2;
  m.road0 = -1e9; m.road1 = 1e9;
  m.onRoad = (x, d, r) => Math.abs(x - m.roadX(d)) < VIRT.ROAD_HW + 6 + r;
  m.onWater = () => false;
  return m;
}

// Everything is drawn after the chunk is dithered, straight onto its pixels,
// so the lines stay one pixel wide and crisp.
function paintVirtual(g0, c) {
  const { m, d0, d1 } = c;
  return (g, top, s) => {
    const Wp = g.canvas.width, Hp = g.canvas.height;
    const px = x => Math.round((x + CHUNK_PAD) * s), py = d => Math.round((top - d) * s);
    // the grid
    for (let x = -VIRT.GRID; x <= W + VIRT.GRID; x += VIRT.GRID) {
      g.fillStyle = x % VIRT.MAJOR === 0 ? VC.majorV : VC.minorV;
      g.fillRect(px(x), 0, 1, Hp);
    }
    for (let d = Math.ceil(d0 / VIRT.GRID) * VIRT.GRID; d < d1; d += VIRT.GRID) {
      g.fillStyle = d % VIRT.MAJOR === 0 ? VC.majorH : VC.minorH;
      g.fillRect(0, py(d), Wp, 1);
    }
    // floor art: striped suns, wireframe pyramids, plinths (one per slot)
    for (let n = Math.floor(d0 / VIRT.SLOT) - 1; n <= Math.floor(d1 / VIRT.SLOT) + 1; n++) {
      const r = makeRng(hashSeed(m.seed, n, 91)), kind = r.pick(['sun', 'pyramid', 'pyramid', 'plinth', 'none']);
      const d = n * VIRT.SLOT + r.range(80, VIRT.SLOT - 80), rad = kind === 'sun' ? r.range(70, 100) : r.range(28, 48);
      const rx = m.roadX(d), x = rx < 300 ? r.range(rx + VIRT.ROAD_HW + rad + 20, W + 20) : r.range(-20, rx - VIRT.ROAD_HW - rad - 20);
      if (d + rad < d0 - 4 || d - rad > d1 + 4) continue;
      if (kind === 'sun') vSun(g, px(x), py(d), Math.round(rad * s));
      else if (kind === 'pyramid') vPyramid(g, px(x), py(d), Math.round(rad * s));
      else if (kind === 'plinth') vPlinth(g, px(x), py(d), Math.round(rad * s));
    }
    // the highway: a dark band, bright edges, a dashed centre line
    for (let y = 0; y < Hp; y++) {
      const d = top - y / s, cx = px(m.roadX(d)), hw = Math.round(VIRT.ROAD_HW * s);
      g.fillStyle = VC.road; g.fillRect(cx - hw, y, hw * 2, 1);
      g.fillStyle = VC.edge; g.fillRect(cx - hw - 1, y, 1, 1); g.fillRect(cx + hw, y, 1, 1);
      if (Math.floor(d / 24) % 2 === 0) { g.fillStyle = VC.dash; g.fillRect(cx - 1, y, 2, 1); }
    }
  };
}

// the sun: bands of colour, sliced by gaps that widen toward the bottom
function vSun(g, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const u = (dy + r) / (2 * r), hw = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
    if (u > 0.5) {
      const k = (u - 0.5) * 2, period = 7, gap = Math.round(1 + k * 4);
      if (((dy + r) % period) < gap) continue;
    }
    g.fillStyle = VC.sun[Math.min(VC.sun.length - 1, Math.floor(u * VC.sun.length))];
    g.fillRect(cx - hw, cy + dy, hw * 2, 1);
  }
}
function vLine(g, x0, y0, x1, y1) {
  // one-pixel line, no smoothing
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
}
function vPyramid(g, cx, cy, r) {
  g.fillStyle = VC.wire;
  vLine(g, cx - r, cy - r, cx + r, cy - r); vLine(g, cx + r, cy - r, cx + r, cy + r);
  vLine(g, cx + r, cy + r, cx - r, cy + r); vLine(g, cx - r, cy + r, cx - r, cy - r);
  g.fillStyle = VC.wireHi;
  vLine(g, cx - r, cy - r, cx + r, cy + r); vLine(g, cx + r, cy - r, cx - r, cy + r);
  g.fillRect(cx - 1, cy - 1, 3, 3);
}
function vPlinth(g, cx, cy, r) {
  g.fillStyle = VC.plinth; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.fillStyle = VC.majorH;
  vLine(g, cx - r, cy - r, cx + r, cy - r); vLine(g, cx - r, cy - r, cx - r, cy + r);
  g.fillStyle = VC.wire;
  vLine(g, cx + r, cy - r, cx + r, cy + r); vLine(g, cx - r, cy + r, cx + r, cy + r);
}

// ---------------------------------------------------------------------------
// Random traffic: air waves on a timer, ground clusters as the grid scrolls
// ---------------------------------------------------------------------------
const VIRT_AIR = [
  [5, () => ({ type: 'column', x: rand(120, 480), n: 5 })],
  [5, () => ({ type: 'uturn', left: chance(0.5), n: 5 })],
  [5, () => ({ type: 'cross', left: chance(0.5), n: 5 })],
  [5, () => ({ type: 'sine', x: rand(150, 450), n: 6 })],
  [4, () => ({ type: 'hover', xs: [rand(120, 260), rand(340, 480)] })],
  [3, () => ({ type: 'bomber', x: rand(150, 450) })],
  [3, () => ({ type: 'lancer', xs: [rand(140, 260), rand(340, 460)] })],
  [3, () => ({ type: 'vulture', xs: [rand(160, 440)] })],
  [2, () => ({ type: 'transport', x: rand(150, 450), drop: chance(0.5) ? 'ammoMain' : 'ammoSpecial' })],
  [1, () => ({ type: 'thunder', xs: [rand(160, 440)] })],
];
const VIRT_STATIC = [[4, 'aa'], [3, 'bunker'], [3, 'flak'], [2, 'sam'], [3, 'htank'], [2, 'hailstorm'], [2, 'ftower'], [2, 'warehouse'], [1, 'hangar'], [1, 'radar'], [1, 'mammoth']];
const VIRT_CONVOY = [['tank', 'truck', 'tank'], ['htank', 'mcarrier', 'tank'], ['truck', 'scarrier', 'truck', 'tank'], ['tank', 'hailstorm', 'tank']];
const weighted = list => { let t = rand(0, list.reduce((s, [w]) => s + w, 0)); for (const [w, v] of list) if ((t -= w) <= 0) return v; return list[0][1]; };

function virtualSpawnGround(G, d) {
  const m = G.map, taken = [];
  const free = (x, dd, r) => !m.onRoad(x, dd, r) && taken.every(([tx, td, tr]) => dist2(tx, td, x, dd) > (tr + r + 16) ** 2);
  const roll = Math.random();
  if (roll < 0.22) {
    // a convoy on the highway, driving down toward you
    pick(VIRT_CONVOY).forEach((k, i) => G.ground.push(makeGround(k, m.roadX(d + i * 50), d + i * 50, { road: true, dir: -1, speed: 22, lane: i % 2 ? 7 : -7, rot: Math.PI })));
    return;
  }
  if (roll < 0.34) {
    // a fuel farm: tanks that set each other off
    const x0 = m.roadX(d) < 300 ? rand(400, 540) : rand(60, 200);
    for (let i = 0; i < 4; i++) { const x = x0 + (i % 2) * 34, dd = d + Math.floor(i / 2) * 34; if (free(x, dd, 15)) { taken.push([x, dd, 15]); G.ground.push(makeGround('fuel', x, dd, {})); } }
    return;
  }
  for (let i = 0, n = 1 + Math.floor(rand(0, 3)); i < n; i++) {
    const k = weighted(VIRT_STATIC), def = GROUND_TYPES[k], r = def.r || Math.max(def.rect[0], def.rect[1]);
    for (let t = 0; t < 10; t++) {
      const x = rand(40, W - 40), dd = d + rand(-60, 60);
      if (!free(x, dd, r)) continue;
      taken.push([x, dd, r]);
      G.ground.push(makeGround(k, x, dd, { rot: k === 'htank' || k === 'mammoth' ? Math.PI : 0, trot: Math.PI }));
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Mission hooks
// ---------------------------------------------------------------------------
function virtualInit(G) {
  G.vt = { airT: 4, nextD: H + 380, log: [], dealt: 0, taken: 0, refill: { main: 0, special: 0, flares: 0 } };
  G.dealt = n => { G.vt.log.push([G.t, n]); G.vt.dealt += n; };
}

function virtualUpdate(G, dt) {
  const v = G.vt, p = G.player;
  if (G.state !== 'play') return;
  // air: a wave every few seconds, now and then two close together
  v.airT -= dt;
  if (v.airT <= 0) {
    runWave(weighted(VIRT_AIR)());
    v.airT = chance(0.2) ? rand(1, 2) : rand(4, 6.5);
  }
  // ground: a cluster every few hundred units of grid
  while (G.cam + H + 260 > v.nextD) { virtualSpawnGround(G, v.nextD); v.nextD += rand(200, 340); }
  // racks refill a couple of seconds after they run dry
  const refill = (key, empty, fill) => {
    if (!empty) { v.refill[key] = 0; return; }
    v.refill[key] += dt;
    if (v.refill[key] > 2.2) { fill(); v.refill[key] = 0; scorePop(p.x, p.y - 40, 'RESUPPLY', PC.blueHi); Sfx.pickup && Sfx.pickup(); }
  };
  if (!p.main.def.recharge) refill('main', p.main.ammo <= 0, () => { p.main.ammo = p.main.def.ammo; });
  refill('special', p.special.ammo <= 0, () => { p.special.ammo = p.special.def.ammo; });
  if (p.flares) refill('flares', p.flares.n <= 0, () => { p.flares.n = p.flares.max; });
  p.armor = p.maxArmor;
  // keep five seconds of damage for the readout
  while (v.log.length && v.log[0][0] < G.t - 5) v.log.shift();
}

// what would have hurt you: counted, flashed, and then ignored
function virtualHit(p, dmg) {
  Game.vt.taken += dmg;
  p.flash = 0.1;
  Game.hurt = Math.min(0.5, Game.hurt + dmg / 60);
}

function virtualDrawHud(ctx, G) {
  const v = G.vt, secs = Math.floor(G.t), win = Math.min(5, Math.max(1, G.t));
  const dps = v.log.reduce((s, [, n]) => s + n, 0) / win;
  const rows = [
    ['TIME', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
    ['KILLS', fmt(G.stats.airKills + G.stats.groundKills)],
    ['DPS', fmt(Math.round(dps))],
    ['DEALT', fmt(Math.round(v.dealt))],
    ['TAKEN', fmt(Math.round(v.taken))],
  ];
  // right edge, below where the radio box can reach
  const x = LW - 74, y = 80, h = rows.length * 9 + 14;
  hudBox(ctx, x, y, 70, h);
  Font.draw(ctx, 'SIMULATOR', x + 35, y + 3, PC.pink, { align: 'center' });
  rows.forEach(([k, val], i) => {
    Font.draw(ctx, k, x + 4, y + 13 + i * 9, PC.ash);
    Font.draw(ctx, val, x + 66, y + 13 + i * 9, PC.white, { align: 'right' });
  });
}

MISSIONS.virtual = {
  id: 'virtual', name: 'Virtual sortie', banner: 'VIRTUAL SORTIE', sub: 'Simulation',
  virtual: true, endless: true, music: 'virtual', lut: vaporLUT,
  diff: 1, end: 1e9, zones: [[0, 'Simulator']], objectives: [],
  generate: generateVirtual, place: () => [],
  script: () => [{ d: 0, fn: G => G.showBanner('VIRTUAL SORTIE', 'Simulation running  ·  Esc to end', 3.4) }],
  init: virtualInit, update: virtualUpdate, drawHud: virtualDrawHud,
  startBoss() {}, bar: () => null,
};
