'use strict';
// ---------------------------------------------------------------------------
// Level: wave patterns and objectives shared by every mission, plus Operation
// Saltline's script (radio + waves keyed to scroll distance), ground placement
// and objectives. The cast and portraits are in cast.js, Anvil in anvil.js,
// Crucible in crucible.js; missions.js ties each one together.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Sortie script. `d` is camera distance; events fire once as it passes.
// Briefings (mission talk from our side) are placed in lulls: no air waves
// are scheduled while they play, and the map keeps shooters from scrolling
// in under them. Chatter (enemy radio, the mechanic, wingman banter) can land
// mid-fight. As a safety net, waves are held back while a briefing plays.
// ---------------------------------------------------------------------------

function buildScript() {
  const S = [];
  const brief = (d, who, text) => S.push({ d, say: [who, text, 'brief'] });
  const chat = (d, who, text) => S.push({ d, say: [who, text, 'chatter'] });
  const wave = (d, w) => S.push({ d, wave: w });

  // --- Saltline channel: open with the briefing, then the fighters arrive
  S.push({ d: 0, banner: true });
  brief(30, 'control', "Kestrel One, Harrow Control. You're over the Saltline channel. Patrol boats and fighters ahead. Weapons free.");
  wave(700, { type: 'column', x: 180, n: 4 });
  wave(950, { type: 'column', x: 420, n: 4 });
  chat(1050, 'bram', 'Mind the heat on those guns, Lead. Cook the barrels and they lock up till they cool.');
  wave(1250, { type: 'uturn', left: true, n: 5 });
  wave(1550, { type: 'hover', xs: [150, 450], drop: 'credits' });
  chat(1650, 'enemy', 'Channel patrol, hostile aircraft overhead! Bring it down before it reaches the cape!');
  wave(1900, { type: 'uturn', left: false, n: 5 });
  wave(2050, { type: 'sine', x: 300, n: 5 });
  // lull, then the Vigil set piece (see updateVigil / Game.startSetPiece)
  brief(2600, 'control', 'Heavy contact dead ahead: the destroyer Vigil, steaming north. Knock out her guns, then put her on the bottom.');

  // --- Cape Merrow
  brief(4150, 'control', 'Cape Merrow coming up. Shore batteries are dug in behind the beach. Clear them for the landing boats.');
  wave(4700, { type: 'column', x: 130, n: 3 });
  chat(4750, 'enemy', 'All batteries, enemy jet over the beach. Fill the sky!');
  wave(4760, { type: 'column', x: 470, n: 3 });
  wave(5000, { type: 'cross', left: true, n: 4 });

  // --- Merrow road and the Holloway crossing
  brief(5450, 'varga', "Armor column on the Merrow road. Every tank you stop here is one less at Harrow's gate.");
  wave(6000, { type: 'bomber', x: 300, escorts: true, drop: 'repair' });
  wave(6600, { type: 'uturn', left: true, n: 6 });
  chat(6700, 'tinker', "Tinker on the scope. Interceptors slipping out of Greywater, Lead. Wish I was up there with you!");
  wave(7000, { type: 'hover', xs: [150, 300, 450] });
  chat(7350, 'enemy', 'Column to Holloway: we are under air attack! Where is our cover?');
  wave(7500, { type: 'sine', x: 190, n: 5 });
  wave(7600, { type: 'sine', x: 410, n: 5, phase: Math.PI });
  wave(7950, { type: 'cross', left: false, n: 5 });
  wave(8150, { type: 'column', x: 300, n: 6 });

  // --- Cinder Flats depot
  brief(8420, 'varga', 'Cinder Flats depot dead ahead. That fuel keeps their whole offensive rolling. Burn it.');
  wave(9000, { type: 'bomber', x: 200, drop: 'repair' });
  chat(9150, 'enemy', 'Fire control, SAM sites free to engage. I want that jet in the sea!');
  wave(9600, { type: 'uturn', left: false, n: 6 });
  wave(10000, { type: 'hover', xs: [120, 480], drop: 'repair' });
  wave(10450, { type: 'column', x: 300, n: 6 });

  // --- Greywater airfield
  brief(10900, 'control', 'Greywater airfield is next. Catch their fighters on the ground, Kestrel. Hangars, jets, the tower.');
  wave(11550, { type: 'cross', left: true, n: 6 });
  wave(11650, { type: 'bomber', x: 420, drop: 'credits' });
  wave(12000, { type: 'hover', xs: [150, 450], drop: 'repair' });
  wave(12500, { type: 'uturn', left: true, n: 5 });
  wave(12570, { type: 'uturn', left: false, n: 5 });
  wave(12950, { type: 'cross', left: false, n: 5 });

  // --- north woods: the build-up to the Leviathan
  brief(13300, 'tinker', "Lead, something big just lifted off Greywater. I've never seen a radar return like that.");
  S.push({ d: Z.BOSS, boss: true });
  return S.sort((a, b) => a.d - b.d);
}

// Mission files can add their own wave types here: WAVE_TYPES.name = (w, at) => ...
const WAVE_TYPES = {};

function runWave(w) {
  const at = (t, fn) => Game.later(t, fn);
  ngpWave(w, at);   // NG+: company from later in the war, maybe (ngp.js)
  if (WAVE_TYPES[w.type]) { WAVE_TYPES[w.type](w, at); return; }
  switch (w.type) {
    case 'column':
      for (let i = 0; i < w.n; i++) at(i * 0.32, () => spawnAir('dart', Paths.dive(w.x, 250, (W / 2 - w.x) * 0.08)));
      break;
    case 'uturn':
      for (let i = 0; i < w.n; i++) at(i * 0.28, () => spawnAir('dart', Paths.uturn(w.left)));
      break;
    case 'cross':
      for (let i = 0; i < w.n; i++) at(i * 0.3, () => spawnAir('dart', Paths.cross(w.left)));
      break;
    case 'sine':
      for (let i = 0; i < w.n; i++) at(i * 0.3, () => spawnAir('dart', Paths.sine(w.x, 90, 2.2, 160, w.phase || 0)));
      break;
    case 'hover':
      w.xs.forEach((x, i) => at(i * 0.4, () => spawnAir('hornet', Paths.hover(x, 190 + (i % 2) * 40), { drop: i === 0 ? w.drop : null })));
      break;
    case 'bomber':
      spawnAir('raven', Paths.slow(w.x), { drop: w.drop || null });
      if (w.escorts) for (const s of [-1, 1]) at(1.2, () => spawnAir('dart', Paths.sine(w.x + s * 110, 40, 1.4, 120, s > 0 ? 0 : Math.PI)));
      break;
    case 'lancer':
      (w.xs || [180, 420]).forEach((x, i) => at(i * 0.5, () => spawnAir('lancer', Paths.hover(x, 165 + (i % 2) * 50, 3.5, 50))));
      break;
    case 'ace':
      // Gyrfalcon makes a pass (crucible.js)
      aceFlyby(w.side);
      break;
    case 'strike':
      // attacks on friendly units (friendly.js); the mission says which kind
      strikeWave(w);
      break;
    case 'transport':
      // armored supply hauler: slow, unarmed, drops its cargo when shot down
      // (blue stripes: missiles; orange: bombs; gold: their payroll)
      spawnAir('hauler', Paths.haul(w.x, 56, w.drift || 0), { drop: w.drop === 'credits' ? 'payroll' : w.drop, tag: 'supply', spr: w.drop === 'ammoSpecial' ? 'haulerS' : w.drop === 'ammoMain' ? 'haulerM' : 'haulerC' });
      if (w.escorts) for (const s of [-1, 1]) at(1.6, () => spawnAir('dart', Paths.sine(clamp(w.x + s * 130, 80, 520), 40, 1.4, 130, s > 0 ? 0 : Math.PI)));
      break;
  }
}

// ---------------------------------------------------------------------------
// Ground target placement for a generated map
// ---------------------------------------------------------------------------

// The Vigil holds station a fixed distance ahead; she becomes active (starts
// steaming) when this far up the map, which is just after her briefing ends.
const VIGIL_D = 4010;

// Shared placement helpers. Fixed emplacements never overlap each other, sit
// on the road, on water, or on anything the map reserves (rails, the dam
// face): if the spot is taken, try a few nearby ones, otherwise leave it out.
const UNDERFOOT = { bush: 2, stump: 3, crates: 7, lorry: 7, car: 5, cabledrum: 4, hedgehog: 5, lampmast: 3, streetlamp: 3, telepole: 3, washing: 6, shedbox: 5, rubble: 7, logs: 7, haystack: 5, rock: 6, boulder: 5, wreck: 10 };
function groundPlacer(m) {
  const list = [], statics = [];
  const add = (kind, x, d, opts = {}) => { const o = makeGround(kind, x, d, opts); list.push(o); return o; };
  const radius = def => def.r || Math.max(def.rect[0], def.rect[1]);
  const reserve = (x, d, r) => statics.push({ x, d, r });
  const place = (kind, x, d, opts = {}) => {
    const r = radius(GROUND_TYPES[kind]);
    const free = (px, pd) => !m.onRoad(px, pd, r + 4) && !m.onWater(px, pd) && !(m.reserved && m.reserved(px, pd, r)) &&
      statics.every(s => dist2(s.x, s.d, px, pd) > (s.r + r + 12) ** 2);
    const step = r + 16;
    for (const [sx, sd] of [[0, 0], [1, 0], [-1, 0], [0, 1], [2, 0], [-2, 0], [1, 1], [-1, 1], [0, -1]]) {
      const px = clamp(x + sx * step, 30, W - 30), pd = d + sd * step;
      if (free(px, pd)) {
        reserve(px, pd, r);
        if (m.onPlace) m.onPlace(kind, px, pd, r);   // the map can clear trees and wear the ground
        return add(kind, px, pd, opts);
      }
    }
    return null;
  };
  // by distance, with mounted guns right after (so drawn over) their ship
  const finish = () => {
    // nothing small left lying under a gun, a tank or a wagon
    if (m.props) {
      const by = {}, row = d => Math.floor(d / 80); for (const o of list) if (!o.parent && !o.road && !GROUND_TYPES[o.kind]?.water) (by[row(o.d)] = by[row(o.d)] || []).push(o);
      m.props = m.props.filter(p => { const s = TREE_KINDS[p.k] ? (p.r || 8) * 0.6 : UNDERFOOT[p.k]; return !s || ![-1, 0, 1].some(i => (by[row(p.d) + i] || []).some(o => { const f = GROUND_TYPES[o.kind]; return f && dist2(p.x, p.d, o.x, o.d) < (radius(f) * 0.72 + s) ** 2; })); });
    }
    const key = o => (o.parent ? o.parent.d + 0.5 : o.d);
    return list.sort((a, b) => key(a) - key(b));
  };
  const clear = (x, d, r) => statics.every(s => dist2(s.x, s.d, x, d) > (s.r + r + 12) ** 2);
  // a gun dug in on the nearest open ground to (x, d), on maps that know theirs (landSites)
  const digIn = (kind, x, d, opts) => { const r = radius(GROUND_TYPES[kind]), q = m.openSpot && (m.openSpot(x, d, r, clear) || m.openSpot(x, d, r, clear, 230) || m.openSpot(x, d, r, clear, 130, true)); return q ? place(kind, q[0], q[1], opts) : place(kind, x, d, opts); };
  return { list, add, reserve, clear, place, digIn, finish };
}

function placeGround(m, seed) {
  const R = makeRng(seed ^ 0x5bd1e995);
  const { add, reserve, clear, place, finish } = groundPlacer(m);
  // dug-in guns go on open ground, never in the crops' hedges, a garden or a wood
  const digIn = (kind, x, d, opts) => { const r = GROUND_TYPES[kind].r, q = m.openSpot(x, d, r, clear); return q && place(kind, q[0], q[1], opts); };
  const clearOfIslands = (x, d) => m.islands.every(i => dist2(i.x, i.d, x, d) > (i.r * 1.4 + 30) ** 2);
  const boat = d => {
    let x = 300;
    for (let t = 0; t < 20; t++) { x = R.range(90, 510); if (clearOfIslands(x, d)) break; }
    add('boat', x, d);
  };

  // --- Saltline channel: patrol boats, then the destroyer Vigil ---
  for (const d of [1500, 1800, 2150, 2450]) boat(d);
  const dst = add('destroyer', 300, VIGIL_D, { tag: 'navy', vstate: 'approach' });
  for (const off of [82, 50, -86]) add('dturret', 300, VIGIL_D + off, { parent: dst, offD: off, offX: 0, anyDir: true });
  for (const s of [-1, 1]) add('daa', 300 + s * 17, VIGIL_D - 62, { parent: dst, offD: -62, offX: s * 17, anyDir: true, hp: 20 });
  // escorts that steam in with her, and stragglers beyond
  add('boat', 150, VIGIL_D + 110); add('boat', 450, VIGIL_D + 160);
  for (const d of [4700, 4880]) boat(d);

  // --- Cape Merrow shore batteries, dug in behind the beach ---
  [70, 190, 300, 420, 530].forEach((x, i) => {
    digIn(i % 2 ? 'aa' : 'bunker', x, m.shoreD(x) + R.range(108, 140), { tag: 'coast' });
  });
  digIn('aa', clamp(m.dock.x + 64, 40, 560), m.road0 + 110, { tag: 'coast' });

  // --- Holloway armour column on the Merrow road (keeps clear of the
  //     armor briefing window, d 6250-6750) ---
  for (const [d0, n] of [[6800, 3], [7450, 4], [7950, 4], [8450, 3]]) {
    for (let i = 0; i < n; i++) {
      const truck = i === n - 1;
      add(truck ? 'truck' : 'tank', 0, d0 + i * 44, { road: true, dir: -1, speed: 16, lane: (i % 2 ? 5 : -5), tag: truck ? null : 'armor' });
    }
  }
  // AA and bunkers around the farmland
  for (let d = Z.COAST + 450; d < 9100; d += R.range(280, 380)) {
    if (d > 6230 && d < 6780) continue;
    const s = R.chance(0.5) ? -1 : 1;
    const x = clamp(m.roadX(d) + s * R.range(80, 160), 35, W - 35);
    if (Math.abs(d - m.riverD(x)) < 70) continue;
    digIn(R.chance(0.25) ? 'bunker' : 'aa', x, d);
  }

  // --- Cinder Flats depot ---
  m.pads.forEach((p, i) => {
    if (i % 2 === 0) {
      const cols = p.w > 165 ? 3 : 2;
      for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < 2; cy++) {
        const fx = p.x - (cols - 1) * 21 + cx * 42, fd = p.d - 21 + cy * 42;
        add('fuel', fx, fd, { tag: 'depot' }); reserve(fx, fd, 15);
      }
      // a gun in the corner of the pad, or just outside the wire if the tanks fill it
      const gx = p.x > 300 ? -1 : 1;
      if (cols === 2) place('aa', p.x + (p.w / 2 - 20) * gx, p.d + p.h / 2 - 18); else place('aa', p.x + (p.w / 2 - 24) * gx, p.d + p.h / 2 + 34);
    } else {
      place('warehouse', p.x, p.d + p.h / 4);
      for (const s of [-1, 1]) { add('fuel', p.x + s * 26, p.d - p.h / 4, { tag: 'depot' }); reserve(p.x + s * 26, p.d - p.h / 4, 15); }
    }
  });
  for (const off of [650, 1400]) {
    const d = Z.IND + off, rx = m.roadX(d);
    digIn('sam', rx > 300 ? rx - 70 : rx + 70, d);
  }
  place('tank', clamp(m.roadX(Z.IND + 1070) + 40, 40, 560), Z.IND + 1070, { rot: Math.PI / 2 });
  place('tank', clamp(m.roadX(Z.IND + 1770) - 40, 40, 560), Z.IND + 1770, { rot: -Math.PI / 2 });

  // --- Greywater airfield ---
  const A = m.air, ap = A.apron;
  for (const d of [ap.d0 + 90, ap.d0 + 380, ap.d0 + 640, ap.d0 + 880]) place('hangar', ap.x0 + 46, d, { tag: 'field' });
  for (let d = ap.d0 + 40; d < ap.d1 - 20; d += 105) place('jet', ap.x1 - 38, d, { rot: Math.PI / 2, tag: 'field' });
  place('tower', 46, (ap.d0 + ap.d1) / 2 + 60, { tag: 'field' });
  place('radar', 520, Z.AIR + 520, { tag: 'field' });
  place('aa', 520, Z.AIR + 200);
  place('aa', 335, Z.AIR + 650);
  place('aa', 520, Z.AIR + 1150);
  place('aa', 335, Z.AIR + 1450);
  place('sam', 530, Z.AIR + 860);
  place('sam', 330, Z.AIR + 1100);
  for (const [x, d] of [[505, Z.AIR_END - 200], [545, Z.AIR_END - 240], [520, Z.AIR_END - 150]]) { add('fuel', x, d); reserve(x, d, 15); }

  return finish();
}

const OBJECTIVES = [
  { id: 'navy',  label: 'Sink the destroyer Vigil', bonus: 250 },
  { id: 'coast', label: 'Silence the shore batteries', bonus: 150 },
  { id: 'armor', label: 'Stop the Holloway armor column', bonus: 200 },
  { id: 'depot', label: 'Torch Cinder Flats fuel depot', bonus: 200 },
  { id: 'field', label: 'Wreck Greywater airfield', bonus: 250 },
  { id: 'boss',  label: 'Down the Leviathan gunship', bonus: 600, hidden: true, total: 1 },
];

// total: fixed count, or the ground targets carrying that tag. A single
// target must be hit; otherwise 70% of them.
// Protect objectives (`protect: true`) count the friendlies with that tag
// that are still standing: they start full and go down as you lose them.
// `maxLoss`: how many can be lost before it fails.
function buildObjectives(ground, defs, friends = []) {
  return defs.map(o => {
    const src = o.protect ? friends : ground;
    const total = o.total || src.filter(g => g.tag === o.id).length;
    const need = o.need || (o.maxLoss !== undefined ? Math.max(1, total - o.maxLoss) : total <= 1 ? 1 : Math.ceil(total * (o.frac || 0.7)));
    return Object.assign({}, o, { total, need, count: o.protect ? total : 0 });
  });
}

const ZONES = [
  [0, 'Saltline channel'], [Z.COAST - 250, 'Cape Merrow'], [Z.RIVER - 500, 'Holloway crossing'],
  [Z.IND - 300, 'Cinder Flats depot'], [Z.AIR - 300, 'Greywater airfield'], [Z.AIR_END + 100, 'North woods'],
];
function zoneName(cam, zones = ZONES) {
  let n = zones[0][1];
  for (const [d, name] of zones) if (cam + H * 0.5 >= d) n = name;
  return n;
}
