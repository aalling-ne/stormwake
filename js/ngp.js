'use strict';
// ===========================================================================
// NG+ (New Game Plus). Once the campaign is won, the whole war can be flown
// again, tougher (Tier, campaign.js, keeps its progress). Everything here
// sits on top of the regular game and only applies while Game.ngp is on (or,
// for the weapons, NGP.gear): with it off, every mission, weapon and boss is
// exactly as tuned. NG+ changes are multipliers and additions over the
// regular numbers, so tuning the regular game carries into NG+.
//   - weapons: the Act I-III racks are brought up to the late war's (and the
//     Act IV-V ones a touch), each with a role of its own: NGP_GEAR
//   - enemy fire: every mission's attack-rate number (Game.diff), by act
//   - elites: some of every regular type come in a Falcon Wing livery, far
//     tougher, with an attack of their own on top: NGP_ELITE
//   - escorts: air waves bring company from later in the war: NGP_ESCORT
//   - bosses: their armor (hull and parts) scaled by act: NGP_BOSS
//   - pay: everything pays half again as much
// ===========================================================================

const NGP = {
  PAY: 1.5,                                 // every kill and bonus pays this much more
  RATE: [1, 1.1, 1.1, 1.15, 1.15, 1.1],     // enemy fire rate, by act (Game.diff)
  ELITE_ACT: [0, 0.55, 0.7, 0.85, 1, 1],    // elite odds scale, by act (Ravens: `keep`, nearly always)
  BOSS: [1, 3.6, 3.4, 2.6, 2.0, 1.3],       // boss armor, by act (the late war's racks against early bosses)
  ELITE_PAY: 3,                             // an elite pays this many of its kind
  ESCORT: [0, 0.2, 0.2, 0.4, 0.35, 0.35],   // chance an air wave brings company, by act (Acts I-II have hand-made waves too, ngp2.js)
  ESCORT_GAP: 5,                            // seconds between escorts at most
  gear: false,    // NG+ weapon stats in force: the sortie's, or what the hangar shows
  force: null,    // (testing: true or false overrides the hub's track for the next sortie)
  saved: [],      // [object, key, regular value] scaled for this sortie, put back at the next
  eliteUntil: -1, // aircraft spawned before this sortie time come as elites (a hand-made wave's)
};

// Set up a sortie: called first thing from Game.start, before the map is
// placed (ground units and boss parts read their armor as they're made).
// per-mission trims on top of the act's boss multiplier, from timed test runs
// (NG+ boss fight against the same fight in regular mode, aiming for ~1.25-1.4x)
// (Acts I-II also have NG+ boss attacks, ngp2.js, which make the fights run
// longer for the same armor: they're trimmed with those in)
const NGP_BOSS_MUL = {
  saltline: 0.83, holloway: 0.95, undertow: 0.5, greywater: 0.5, anvil: 0.9,
  switchback: 0.58, lantern: 0.78, longguns: 0.48, highwater: 0.7, thunderhead: 0.55, tripwire: 0.61, breakthrough: 0.6,
  lighthouse: 0.7,
};

// Missile bosses: in NG+ their salvos are heavier (n: times as many missiles
// in each) and come round sooner (r: times as many salvos a second), by
// mission; one source can have its own numbers. A NG+ pilot flies with
// flares, the ECM pod and the point defence laser, which make the regular
// counts light. Bosses that don't lean on missiles aren't listed.
const NGP_MSL = {
  // the Juggernaut's tail battery back to its first (and much-nerfed) rate,
  // with heavier salvos; the missile car's ripples bigger and sooner
  anvil: { n: 1.4, r: 1.1, mcar: { n: 1.5, r: 1.1 } },
  switchback: { n: 3, r: 1.5 },        // the Bastion's silos
  longguns: { n: 1.75, r: 1.4 },       // the Ostara's racks
  tripwire: { n: 1.75, r: 1.3 },       // the Thresher's swarms
  breakthrough: { n: 1.75, r: 1.4 },   // the Warden's racks
  crucible: { n: 2 }, eyrie: { n: 2 },  // Gyrfalcon's pairs: fours
  irontide: { n: 1.8, r: 1.3 },        // the Behemoth's racks
  undercroft: { n: 2.5 },              // the Argus launch tubes
  vossbergfalls: { n: 2.5, keep: { n: 1.6, r: 1.3 } },   // Gyrfalcon; the Citadel's ripple
  thinice: { n: 2.5 },                 // the Narwhal's hatches (and two salvos every surfacing, thinice.js)
  northlight: { n: 1.75 },             // the Wraith (and a second salvo in its round, northlight.js)
  hive: { n: 1.5 }, prototype: { n: 2 },   // Gyrfalcon's passes
  overture: { n: 1.5 },                // four Falcons at once
  ringrail: { n: 2.5, r: 1.3 },        // the ring train's missile car and engine
  cloudbreak: { pods: { n: 2.5, r: 1.5 } },   // the Zenith's wingtip pods
  stormwake: { n: 2.5 },               // the Aurora Mk2
};
function ngpMslF(src) {
  const G = Game, e = G.ngp && G.mission && NGP_MSL[G.mission.id];
  return e ? (src && e[src]) || e : null;
}
// a salvo of n missiles, in NG+; and how many times sooner the next one comes
const ngpMslN = (n, src) => { const f = ngpMslF(src); return f && f.n ? Math.max(n, Math.round(n * f.n)) : n; };
const ngpMslR = src => { const f = ngpMslF(src); return (f && f.r) || 1; };
// a salvo's list of offsets (angles, sides), filled out to the NG+ count
// across the same span
function ngpSpread(list, src) {
  const n = ngpMslN(list.length, src);
  if (n === list.length) return list;
  const lo = Math.min(...list), hi = Math.max(...list), mid = (lo + hi) / 2, half = Math.max((hi - lo) / 2, 0.3);
  return Array.from({ length: n }, (_, i) => mid - half + 2 * half * i / (n - 1));
}

function ngpBegin(G, M, missionId) {
  for (let i = NGP.saved.length - 1; i >= 0; i--) { const [o, k, v] = NGP.saved[i]; if (o.set) o.set(v); else o[k] = v; }
  NGP.saved.length = 0;
  const virt = missionId === 'virtual', on = NGP.force != null ? !!NGP.force : Tier.ngp();
  NGP.gear = on;                // (the simulator flies NG+ weapons too, against regular targets)
  G.ngp = on && !virt;
  G.ngpAct = (campaignEntry(M.id) || { actN: 1 }).actN;
  G.ngpEscortT = -99; G.ngpWaveN = 0; NGP.eliteUntil = -1; G.ngpBoss = null;
  if (!G.ngp) return;
  const k = (NGP.BOSS[G.ngpAct] || 1) * (NGP_BOSS_MUL[M.id] || 1);
  const tables = NGP_BOSS[M.id] ? NGP_BOSS[M.id]() : [];
  for (const t of tables) {
    // a plain number (a top-level let): { get, set }
    if (t.set) { const v = t.get(); NGP.saved.push([t, null, v]); t.set(Math.round(v * k * (t.mul || 1))); continue; }
    const [o, keys, mul = 1] = t;
    for (const key of keys) {
      if (!o || typeof o[key] !== 'number') continue;
      NGP.saved.push([o, key, o[key]]);
      o[key] = Math.round(o[key] * k * mul);
    }
  }
}

// ---------------------------------------------------------------------------
// Weapons: tag says what NG+ does to it (shown in the hangar and shop), mod
// changes the built stats, after its upgrades (so upgrades still count).
// ---------------------------------------------------------------------------
const NGP_GEAR = {
  // guns
  single: { tag: 'Incendiary rounds: every hit sets its target burning, 40 a second for 2.5 seconds.',
    mod: w => { w.dmg *= 1.00; w.fire = { dps: 40, t: 2.5 }; } },
  double: { tag: 'Heavier feed through converged mounts, in a liquid-cooled jacket: it never overheats.',
    mod: w => { w.dmg *= 1.8; w.converge = w.converge || 360; w.heat = 0; } },
  // two gimbal guns side by side, each swinging onto its own target, 45 a
  // second apiece whatever upgrades are fitted
  auto: { tag: 'A second gimbal gun beside the first, a wider swing and radar lead: each gun picks its own target, 45 a second apiece.',
    mod: w => { w.track += 20 * DEG; w.lead = true; w.twin = true; w.barrels = [-2.5, 2.5]; w.dmg = 45 * w.rate; } },
  heavy: { tag: 'Tungsten shells: much heavier, and each punches through one more target.',
    mod: w => { w.dmg *= 2.2; w.pierce = (w.pierce || 0) + 1; w.heat *= 0.85; } },
  smart: { tag: 'Bigger rounds with sharper seekers: hits hard wherever you point it.',
    mod: w => { w.dmg *= 1.55; w.seekCone *= 1.3; w.seekMax *= 1.2; } },
  rotary: { tag: 'Heavier rounds and a quicker spin-up: the hardest-hitting gun once it\'s turning.',
    mod: w => { w.dmg *= 1.63; w.spin *= 0.7; } },
  // jolt: what a pulse hits fires nothing for this long (ngpJolt)
  pulse: { tag: 'Tuned emitters with an arc discharge: each hit jolts its target\'s guns silent for a second. On a boss it silences the gun or launcher it hits, not the hull.',
    mod: w => { w.dmg *= 1.1; w.jolt = 1; } },
  tracker: { tag: 'Heavier slugs on bigger capacitors: much harder hitting.', mod: w => { w.dmg *= 1.38; } },
  // missiles
  // the limited racks are tuned so one full load into a single big target
  // lands near the splitter's (about 4,000-4,750): unguided ones a bit more,
  // guided ones a bit less, flak least on one target as it hits the whole burst
  dumbfire: { tag: 'Twice the warhead, bigger blasts, and pods half as deep again.',
    mod: w => { w.dmg *= 2; w.splash *= 1.3; w.splashDmg *= 2; w.ammo += 12; } },
  seeker: { tag: 'Far bigger warheads, much tighter turns and a wider lock, and ten more on the rails.',
    mod: w => { w.dmg *= 2.4; w.turn *= 1.8; w.cone *= 1.25; w.ammo += 10; } },
  cluster: { tag: 'Much heavier rockets with bigger blasts, and more racks.',
    mod: w => { w.dmg *= 2.2; w.splash *= 1.25; w.splashDmg *= 2.2; w.ammo += 16; } },
  flak: { tag: 'Twice the charge in much bigger bursts, and ten more shells.',
    mod: w => { w.dmg *= 2; w.radius *= 1.3; w.ammo += 10; } },
  micro: { tag: 'Two more missiles a salvo, with twice the warhead, and a magazine two and a half times as deep.',
    mod: w => { w.salvo += 2; w.dmg *= 2; w.ammo = Math.round(w.ammo * 2.5); } },
  volley: { tag: 'Paints four more targets, with twice the warhead and twelve more missiles.',
    mod: w => { w.locks += 4; w.dmg *= 2; w.ammo += 12; } },
  split: { tag: 'Bigger sub-munitions.', mod: w => { w.dmg *= 1.1; } },
  // bombs
  bomblets: { tag: 'Longer sticks of heavier bomblets.',
    mod: w => { w.count += 4; w.dmg *= 1.75; w.radius *= 1.15; } },
  rockets: { tag: 'Two more rockets a salvo, with heavier warheads.',
    mod: w => { w.count += 2; w.dmg *= 1.55; w.splashDmg *= 1.5; } },
  bombs: { tag: 'Much heavier bombs with bigger blasts, and two more on the racks.',
    mod: w => { w.dmg *= 2.6; w.radius *= 1.15; w.ammo += 2; } },
  jdam: { tag: 'Heavier bombs, and two more of them.', mod: w => { w.dmg *= 1.6; w.ammo += 2; } },
  moab: { tag: 'A heavier charge, and Bram finds you another one every 50 seconds.',
    mod: w => { w.dmg *= 1.5; w.recharge = w.recharge ? Math.min(w.recharge, 50) : 50; } },
  napalm: { tag: 'Hotter gel over a longer strip, burning half as long again.',
    mod: w => { w.dps *= 1.7; w.len *= 1.3; w.burn *= 1.5; } },
  hammer: { tag: 'Heavier sub-munitions.', mod: w => { w.dmg *= 1.1; } },
};
// a mission's best score is kept for each track
const bestKey = (id, ngp) => (ngp ? 'ngp:' + id : id);

function ngpGear(id, w) {
  const g = NGP.gear && NGP_GEAR[id];
  if (g) g.mod(w);
}
const ngpGearTag = id => (NGP.gear && NGP_GEAR[id] ? NGP_GEAR[id].tag : '');

// ---------------------------------------------------------------------------
// Burning and jolted units (the NG+ single gun's incendiaries, the NG+ pulse
// laser's jolt). Both mark the unit (o.ngpFx) and Game.update runs
// ngpFxTick after the unit's own update, with where the enemy shot list stood
// before it: anything the unit fired while jolted is struck off.
// A boss's hull or core, and the aces, can't be jolted; the guns and
// launchers mounted on a boss can, since they fire for themselves.
// ---------------------------------------------------------------------------
const NGP_BOSS_CORE = new Set(['destroyer', 'monitor', 'carrier', 'loco', 'bastion', 'ostara', 'vfort', 'warden', 'cauldron',
  'ironside', 'behemoth', 'argus', 'vfkeep', 'narwhal', 'lhtower']);
const ngpJoltable = o => !!o && !o.missile && !o.dead && o !== Game.boss && o.tag !== 'boss' && !!o.def
  && !o.def.bossAir && !o.def.ace && !NGP_BOSS_CORE.has(o.kind);
function ngpJolt(o, secs) {
  if (!ngpJoltable(o)) return;
  if (!(o.jolt > 0)) empSparks(o.sx !== undefined ? o.sx : o.x, o.sy !== undefined ? o.sy : o.y);
  o.jolt = Math.max(o.jolt || 0, secs); o.ngpFx = true;
}
// set alight: a fresh hit restarts the clock (burns don't stack)
function ngpIgnite(o, fire) {
  if (!o || o.missile || o.dead || o === Game.boss || !o.def || o.armored || o.sinking !== undefined) return;
  o.burnT = fire.t; o.burnDps = fire.dps; o.burnTick = o.burnTick || 0; o.ngpFx = true;
}
function ngpFxTick(o, n0, dt, ground) {
  const G = Game, x = ground ? o.sx : o.x, y = ground ? o.sy : o.y;
  if (o.jolt > 0) {
    if (G.eBullets.length > n0) {
      for (let i = n0; i < G.eBullets.length; i++) hitSpark(G.eBullets[i].x, G.eBullets[i].y, PC.blueHi);
      G.eBullets.length = n0;
    }
    o.jolt -= dt;
    if (!o.dead && chance(dt * 12)) {
      const a = rand(0, TAU), sp = rand(60, 160);
      FX.add({ kind: 'spark', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.12, 0.25), size: 1.3, color: PC.blueHi, layer: 'high' });
    }
  }
  if (o.burnT > 0) {
    o.burnT -= dt; o.burnTick += dt;
    while (o.burnTick >= 0.1 && !o.dead) {
      o.burnTick -= 0.1;
      if (ground) { if (!o.armored && o.sinking === undefined) damageGround(o, o.burnDps * 0.1); }
      else damageAir(o, o.burnDps * 0.1);
    }
    if (!o.dead && chance(dt * 22) && y > -20 && y < H + 20) {
      const r = o.def.rect ? Math.min(o.def.rect[0], 14) : Math.min(o.def.r || 10, 14);
      FX.add({ kind: 'glow', spr: chance(0.55) ? SPR.glowO : SPR.glowY, x: x + rand(-r, r), y: y + rand(-r, r), vy: rand(-30, -10), size: rand(6, 11), grow: 14, life: rand(0.2, 0.35), alpha: 0.85, layer: 'high' });
      if (chance(0.3)) FX.add({ kind: 'smoke', x, y, vx: rand(-8, 8), vy: rand(-30, -14), size: rand(3, 5), grow: 10, life: rand(0.4, 0.7), alpha: 0.4, layer: 'high' });
    }
  }
  if (o.dead || (!(o.jolt > 0) && !(o.burnT > 0))) o.ngpFx = false;
}

// ---------------------------------------------------------------------------
// Elites: a Falcon Wing livery on a regular type, much more armor, and an
// attack or two on top of its own. chance: how many of the type come elite.
// kit: [attack, seconds between]. Bosses, objectives and set pieces never do.
// ---------------------------------------------------------------------------
const NGP_ELITE = {
  // aircraft
  dart:    { hp: 22, chance: 0.25, kit: [['triple', 2.3]] },
  hornet:  { hp: 70, chance: 0.35, kit: [['orb', 2.8]] },
  raven:   { hp: 560, chance: 0.65, keep: true, kit: [['orbs', 3.7], ['missiles', 6.5]] },
  lancer:  { hp: 120, chance: 0.35, kit: [['orb', 2.6]] },
  vulture: { hp: 260, chance: 0.45, kit: [['orbs', 3.8]] },
  owl:     { hp: 130, chance: 0.35, kit: [['triple', 2.2]] },
  thunder: { hp: 720, chance: 0.3, kit: [['orbs', 3.4], ['missiles', 6]] },
  sabre:   { hp: 150, chance: 0.3, kit: [['missiles', 5]] },
  kite:    { hp: 160, chance: 0.3, kit: [['orb', 3.4]] },
  ghost:   { hp: 160, chance: 0.3, kit: [['triple', 2.4]] },
  // armour
  tank:    { hp: 110, chance: 0.3, kit: [['gtriple', 2.6]] },
  atank:   { hp: 110, chance: 0.3, kit: [['gtriple', 2.6]] },
  htank:   { hp: 300, chance: 0.35, kit: [['gflak', 4.2]] },
  ahtank:  { hp: 300, chance: 0.35, kit: [['gflak', 4.2]] },
  hunter:  { hp: 260, chance: 0.3, kit: [['gtriple', 2.6]] },
  mammoth: { hp: 640, chance: 0.35, kit: [['gflak', 3.8], ['gmissile', 6]] },
  wtank:   { hp: 300, chance: 0.3, kit: [['gflak', 4.2]] },
  // guns and launchers
  aa:      { hp: 45, chance: 0.3, kit: [['gtriple', 2.4]] },
  bunker:  { hp: 70, chance: 0.3, kit: [['gflak', 4.4]] },
  sam:     { hp: 50, chance: 0.3, kit: [['gmissile', 5.5]] },
  flak:    { hp: 120, chance: 0.3, kit: [['gtriple', 2.6]] },
  ftower:  { hp: 180, chance: 0.3, kit: [['gmissile', 6]] },
  rsam:    { hp: 140, chance: 0.3, kit: [['gtriple', 2.6]] },
  nlsam:   { hp: 110, chance: 0.3, kit: [['gtriple', 2.6]] },
  howitzer: { hp: 150, chance: 0.3, kit: [['gflak', 4.4]] },
  spg:     { hp: 160, chance: 0.3, kit: [['gflak', 4.4]] },
  howler:  { hp: 170, chance: 0.3, kit: [['gflak', 4.4]] },
  mortar:  { hp: 110, chance: 0.3, kit: [['gtriple', 2.8]] },
  atgun:   { hp: 120, chance: 0.3, kit: [['gtriple', 2.6]] },
  hailstorm: { hp: 150, chance: 0.3, kit: [['gmissile', 6]] },
  ripsaw:  { hp: 200, chance: 0.3, kit: [['gflak', 4.4]] },
  // boats
  boat:    { hp: 40, chance: 0.3, kit: [['gtriple', 2.6]] },
  aboat:   { hp: 40, chance: 0.3, kit: [['gtriple', 2.6]] },
  corvette: { hp: 220, chance: 0.3, kit: [['gflak', 4.4]] },
  lgunboat: { hp: 280, chance: 0.3, kit: [['gflak', 4.4]] },
  ltboat:  { hp: 120, chance: 0.3, kit: [['gtriple', 2.6]] },
};
// what each extra attack is, for the intelligence file
const NGP_ATK_INFO = {
  triple: ['Elite triple shot', '3 aimed rounds at once, 6 each'],
  orb: ['Plasma orb', 'A slow red orb straight down, 18'],
  orbs: ['Plasma salvo', 'Three slow red orbs straight down, side by side, 18 each'],
  missiles: ['Elite missiles', 'Pair of homing missiles, 16 each'],
  gtriple: ['Elite triple shot', '3 aimed rounds at once, 6 each'],
  gflak: ['Elite flak', 'Flak shell: 10 on a direct hit, bursts into 10 fragments of 4'],
  gmissile: ['Elite missile', 'One homing missile, 16'],
};
const NGP_ORB_DMG = 18;

// Make o (an aircraft or ground unit just made) an elite, maybe. Never one
// whose armor its mission set itself, or one sent after a friendly unit
// (a strike has to be stoppable in one run).
function ngpMaybeElite(o, kind, opts) {
  const E = Game.ngp && NGP_ELITE[kind];
  if (!E || opts.boss || opts.noElite || o.friend || o.parent || o.tag === 'boss') return;
  // (a hand-made NG+ wave can ask for elites: NGP.eliteUntil, ngp2.js)
  const force = Game.t < NGP.eliteUntil && o.d === undefined;   // (aircraft only)
  const odds = E.keep ? E.chance : E.chance * (NGP.ELITE_ACT[Game.ngpAct] || 1);
  if (opts.hp !== undefined || opts.strikeAt || opts.strike || opts.striking || opts.target || !(force || chance(odds))) return;
  ngpMakeElite(o, kind);
}
function ngpMakeElite(o, kind) {
  const E = NGP_ELITE[kind];
  if (!E) return;
  o.elite = { kit: E.kit.map(([k, every]) => ({ k, every, t: every * rand(0.5, 1.0) })) };
  o.hp = Math.max(o.hp, E.hp);
  o.eliteMax = o.hp;
}

// An elite's extra attacks: on top of whatever its type does.
function ngpEliteTick(e, dt, ground) {
  const G = Game, p = G.player, E = e.elite;
  if (!E || !p.alive || G.state !== 'play' || e.dead) return;
  const x = ground ? e.sx : e.x, y = ground ? e.sy : e.y;
  // the same windows its own guns use
  if (ground ? !(y > 30 && y < H - 140 && y < p.y - 50) || bossGated(e) : !(y > 30 && y < H * 0.62 && x > 10 && x < W - 10)) return;
  if (!ground && e.def.stealth && !(e.reveal > 0.3)) return;   // (a Ghost fires only when it shows itself)
  for (const a of E.kit) {
    a.t -= dt * (G.lit > 0 ? LIT_FIRE : 1);
    if (a.t > 0) continue;
    a.t = a.every * rand(0.85, 1.15) / G.diff;
    NGP_ATK[a.k](e, x, y);
  }
}
const NGP_ATK = {
  triple(e, x, y) { eFan(x, y + 12, aimFrom(x, y), 3, 0.2, 250, SPR.bOrange, 6); Sfx.eshot(); },
  gtriple(e, x, y) { eFan(x, y, aimFrom(x, y), 3, 0.2, 240, SPR.bOrange, 6); Sfx.eshot(); },
  orb(e, x, y) { ngpOrb(x, y + 14); },
  orbs(e, x, y) { const s = e.def.big ? 30 : 22; for (const k of [-1, 0, 1]) ngpOrb(x + k * s, y + 14 - Math.abs(k) * 6); },
  missiles(e, x, y) { for (const s of [-1, 1]) launchMissile(x + s * 14, y + 8, Math.PI + s * 0.35); },
  gflak(e, x, y) { const p = Game.player; flakShell(x, y, p.x + rand(-20, 20), p.y + rand(-20, 20), 250, 10); },
  gmissile(e, x, y) { launchMissile(x, y, aimFrom(x, y)); },
};
// a plasma orb: slow, big, straight down, not aimed: it takes the space under
// whatever fired it away from you
function ngpOrb(x, y) {
  Game.eBullets.push({ x, y, vx: 0, vy: 125, spr: SPR.ngpOrb, glow: SPR.glowR, gs: 40, dmg: NGP_ORB_DMG, r: 10, orb: true });
  Sfx.eshot();
}

// The Falcon Wing livery: a sprite's hull in dark gunmetal, its markings in
// gold. Greys, greens, sands and blues go to a darker grey; reds and rusts to
// gold; bright highlights, ambers, glows and canopies stay as they were.
const ELITE_GREYS = [PC.ink, PC.coal, PC.dark, PC.iron, PC.steel, PC.grey, PC.ash].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const ELITE_GOLD_LO = [0xc7, 0x9a, 0x2e], ELITE_GOLD_HI = [0xe3, 0xc2, 0x4e], ELITE_GOLD_DK = [0x7a, 0x5a, 0x22];
const eliteMap = new Map();
function eliteColor(r, g, b) {
  const key = (r << 16) | (g << 8) | b;
  let v = eliteMap.get(key);
  if (v) return v;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : d / (255 - Math.abs(mx + mn - 255));
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  let out = [r, g, b];
  if (l > 205) out = [r, g, b];                                         // highlights, white
  else if (s > 0.35 && (h < 22 || h > 335)) out = l < 70 ? ELITE_GOLD_DK : l < 115 ? ELITE_GOLD_LO : ELITE_GOLD_HI;   // red markings: gold
  else if (s > 0.45 && h >= 22 && h < 60 && l > 110) out = [r, g, b];   // ambers, oranges, yellows (glows, canopies)
  else if (s > 0.3 && h >= 290 && h <= 335) out = [r, g, b];            // pinks
  else {
    const t = l * 0.74;
    let best = ELITE_GREYS[0], bd = 1e9;
    for (const c of ELITE_GREYS) { const cl = (c[0] + c[1] + c[2]) / 3, dd = Math.abs(cl - t); if (dd < bd) { bd = dd; best = c; } }
    out = best;
  }
  v = out;
  eliteMap.set(key, v);
  return v;
}
function eliteRecolor(img) {
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  if (!c.width || !c.height) return c;
  const id = g.getImageData(0, 0, c.width, c.height), D = id.data;
  for (let i = 0; i < D.length; i += 4) {
    if (D[i + 3] < 8) continue;
    const o = eliteColor(D[i], D[i + 1], D[i + 2]);
    D[i] = o[0]; D[i + 1] = o[1]; D[i + 2] = o[2];
  }
  g.putImageData(id, 0, 0);
  return c;
}

// Gold paint for the ground elites (an aircraft's is in its livery, airmodels.js).
// By sprite, in the model's own axes, nose up: [x, y, width, length, height] is a
// band, { r: [inner, outer], n, z } a ring in n dashes. ±x is written once.
const ELITE_TRIM = {
  tank: [[0, -12.5, 15, 2.6, 8.6], [0, 13.6, 15, 2.6, 10]], tankTurret: [[0, 3.4, 2.4, 10, 15]],
  htank: [[0, -17.6, 24, 2.8, 10]], htankTurret: [[0, 4, 2.8, 11, 19]],
  mammoth: [[0, -28, 40, 3.4, 12], [20, 0, 3, 26, 12]], mammothTurret: [[9, 2, 3, 16, 24]],
  aaBase: [{ r: [13, 19], n: 4, z: 4 }], aaTurret: [[4.6, 3, 2.4, 9, 11]], bunker: [[15.4, 0, 3.4, 14, 9]],
  samBase: [[13, -15.4, 7, 3, 4], [13, 15.4, 7, 3, 4]], samLauncher: [[0, 12, 14, 2.6, 8]],
  flak: [[0, -15, 20, 2.8, 8], [0, 15.4, 20, 2.8, 8]], flakTurret: [[5.4, 4, 2.4, 10, 16]],
  ftower: [[17.6, 0, 3.2, 18, 12]], rsamBase: [{ r: [12, 18], n: 4, z: 4 }], howBase: [{ r: [13, 19], n: 4, z: 4 }], howGun: [[0, 6, 9, 2.6, 10]],
  spg: [[0, -17, 22, 2.8, 9]], howler: [[0, -21, 16, 2.8, 9]], mortarPit: [{ r: [10, 15], n: 4, z: 4 }], atPit: [{ r: [10, 15], n: 4, z: 4 }],
  hailBase: [[0, -19, 16, 2.8, 9]], ripsaw: [[0, -23, 20, 2.8, 9]], ripsawRack: [[0, 12, 16, 2.6, 16], [0, -12, 16, 2.6, 16]],
  boat: [[0, -17, 9, 3, 6], [0, 21, 13, 2.8, 5]], aboat: [[0, -9, 8, 2.4, 5]], corvette: [[0, -45, 16, 4, 8], [0, 46, 22, 4, 8]], lgunboat: [[0, -19, 14, 3, 6]], ltBoat: [[0, -14, 11, 2.8, 6]],
};
function eliteTrim(c, rot, trims, opt) {
  if (!trims || !c.width || !c.height) return c;
  const g = c.getContext('2d'), w = c.width, h = c.height, id = g.getImageData(0, 0, w, h), D = id.data, ca = Math.cos(rot), sa = Math.sin(rot), lift = opt.lift || 0, base = opt.base || 0;
  for (const T of trims) {
    const ring = T.r, z = (ring ? T.z : T[4]) - base;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4; if (D[o + 3] < 128) continue;
      const wx = (x + 0.5 - w / 2) / PX, wy = (y + 0.5 - h / 2) / PX + z * TILT - lift, u = wx * ca + wy * sa, v = -wx * sa + wy * ca;
      if (ring) { const q = Math.hypot(u, v), a = (Math.atan2(v, u) / TAU + 1.125) * T.n; if (q < ring[0] || q > ring[1] || a % 1 > 0.42) continue; }
      else if (Math.abs(Math.abs(u) - T[0]) > T[2] / 2 || Math.abs(v - T[1]) > T[3] / 2) continue;
      const l = (D[o] + D[o + 1] + D[o + 2]) / 3; if (l < 32) continue;         // (ink and black gaps stay)
      const q = l < 52 ? ELITE_GOLD_DK : l < 84 ? ELITE_GOLD_LO : ELITE_GOLD_HI;
      D[o] = q[0]; D[o + 1] = q[1]; D[o + 2] = q[2];
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}

// ---------------------------------------------------------------------------
// Escorts: an air wave in NG+ may bring company from later in the war, a
// second or two behind it. By act: what can come.
// ---------------------------------------------------------------------------
const NGP_ESCORT = [null,
  [x => ({ type: 'sabre', xs: [x, W - x] }), x => ({ type: 'lancer', xs: [x, W - x] }), x => ({ type: 'vulture', xs: [x] }), x => ({ type: 'hover', xs: [x, W - x] })],
  [x => ({ type: 'sabre', xs: [x, W - x] }), x => ({ type: 'vulture', xs: [x] }), x => ({ type: 'kite', xs: [x, W - x] }), () => ({ type: 'owl', offs: [0], tag: false })],
  [x => ({ type: 'kite', xs: [x, W - x] }), () => ({ type: 'owl', offs: [0], tag: false }), x => ({ type: 'ghost', xs: [x, W - x] }), x => ({ type: 'vulture', xs: [x, W - x] })],
  [x => ({ type: 'ghost', xs: [x, W - x] }), x => ({ type: 'kite', xs: [x, W / 2, W - x] }), () => ({ type: 'owl', offs: [-90, 90], tag: false }), x => ({ type: 'sabre', xs: [x, W / 2, W - x] })],
  [x => ({ type: 'ghost', xs: [x, W / 2, W - x] }), x => ({ type: 'kite', xs: [x, W - x] }), x => ({ type: 'vulture', xs: [x, W - x] }), () => ({ type: 'owl', offs: [-90, 90], tag: false })],
];
// the waves that can bring one (air waves of the regular kinds)
const NGP_ESCORTED = new Set(['column', 'uturn', 'cross', 'sine', 'hover', 'bomber', 'lancer', 'transport', 'sabre', 'kite', 'ghost', 'vulture', 'thunder', 'swarm', 'drover', 'owl']);
function ngpWave(w, at) {
  const G = Game;
  if (G.ngp && w.ngpElite) NGP.eliteUntil = G.t + 4;   // (its aircraft spawn over the next few seconds)
  if (!G.ngp || w.ngpEscort || !NGP_ESCORTED.has(w.type)) return;
  if (G.boss && G.bossOn) return;   // (a boss fight is its own: NGP_BOSS toughens it)
  if (G.t - G.ngpEscortT < NGP.ESCORT_GAP) return;
  const n = G.ngpWaveN++;
  // (the same waves get company every time you fly it)
  const h = Math.sin((n + 1) * 12.9898 + G.ngpAct * 78.233) * 43758.5453, u = h - Math.floor(h);
  if (u > (NGP.ESCORT[G.ngpAct] || 0)) return;
  const opts = NGP_ESCORT[G.ngpAct], make = opts[Math.floor(u * 97) % opts.length];
  const e = make(pick([110, 140, 170]));
  e.ngpEscort = true;
  G.ngpEscortT = G.t;
  at(1.6, () => runWave(e));
}

// The enemy plasma orb: the player's Plasma projector ball, smaller and in
// reds. A see-through red shell, a hot core, and a containment field of arcs
// turning round it (two rings spun opposite ways). The shell and both rings
// are put together once into 24 frames, so each orb costs one image (and its
// glow) however many are on screen.
const NGP_ORB_R = 10;   // (its hit radius: a third of the player's ball)
function buildNgpSprites() {
  const R = NGP_ORB_R;
  SPR.ngpOrb = new PSprite(26, 26, g => {
    g.globalAlpha = 0.62; g.fillStyle = PC.redHi;
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.globalAlpha = 0.92; g.fillStyle = '#e0674a';
    g.beginPath(); g.arc(0, 0, R * 0.66, 0, TAU); g.fill();
    g.globalAlpha = 1; g.fillStyle = PC.white;
    g.beginPath(); g.arc(0, 0, R * 0.36, 0, TAU); g.fill();
    g.fillStyle = PC.hot;
    g.beginPath(); g.arc(-R * 0.06, -R * 0.08, R * 0.2, 0, TAU); g.fill();
  }, { dither: 0, outline: null });
  // the field's arcs: one sprite turning one way, one the other
  const arcs = ks => g => {
    for (const k of ks) {
      const a0 = k * 2.1;
      g.strokeStyle = k === 2 ? PC.hot : k ? '#e0674a' : PC.redHi; g.lineWidth = k === 2 ? 1.2 : 2.2;
      g.beginPath(); g.ellipse(0, 0, R * (1.15 - k * 0.08), R * (0.75 + k * 0.12), a0 * 0.25, a0, a0 + 1.9); g.stroke();
    }
  };
  SPR.ngpOrbFieldA = new PSprite(28, 28, arcs([0, 2]), { dither: 0, outline: null });
  SPR.ngpOrbFieldB = new PSprite(28, 28, arcs([1]), { dither: 0, outline: null });
}
let ngpOrbFrames = null;
function buildNgpOrbFrames() {
  const N = 24, out = [];
  for (let k = 0; k < N; k++) {
    const a = k * TAU / N;
    // (the second ring turns twice as fast the other way, so the loop closes)
    const parts = [SPR.ngpOrb.get(0).img, SPR.ngpOrbFieldA.get(a).img, SPR.ngpOrbFieldB.get(1 - 2 * a).img];
    const w = Math.max(...parts.map(p => p.width)), h = Math.max(...parts.map(p => p.height));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    for (const p of parts) g.drawImage(p, Math.round((w - p.width) / 2), Math.round((h - p.height) / 2));
    out.push(c);
  }
  return out;
}
function drawNgpOrb(ctx, b) {
  const F = ngpOrbFrames || (ngpOrbFrames = buildNgpOrbFrames());
  const ph = b.ph === undefined ? (b.ph = Math.random() * TAU) : b.ph;
  const u = (((Game.t * 5 + ph) / TAU) % 1 + 1) % 1, img = F[Math.floor(u * F.length) % F.length];
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  ctx.drawImage(img, Math.round(b.x * PX - img.width / 2), Math.round(b.y * PX - img.height / 2));
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
}

// ---------------------------------------------------------------------------
// Bosses: which numbers make up each boss's armor (hull, parts, and the aces
// flying with it), by mission: [table, keys] or { get, set } for a plain
// number. Scaled by NGP.BOSS for the act when the sortie starts, and put back
// at the next start. Where a type's armor was copied from a constant when
// the game loaded, both are listed (the constant may feed its health bar).
// Shared types (daa, flak, flakturm, ucdoor) stay as they are: they're
// regular units elsewhere in the same mission.
// ---------------------------------------------------------------------------
const GT = k => [GROUND_TYPES[k], ['hp']], AT = k => [AIR_TYPES[k], ['hp']];
const NGP_BOSS = {
  saltline: () => [{ get: () => BOSS_HP, set: v => { BOSS_HP = v; } }, { get: () => BOSS_TURRET_HP, set: v => { BOSS_TURRET_HP = v; } }, [GROUND_TYPES.destroyer, ['hp'], 0.5], [GROUND_TYPES.dturret, ['hp'], 0.5]],   // (the Vigil, mid-mission: half the boss's scale)
  holloway: () => [GT('monitor'), GT('mturret'), GT('mrack')],
  undertow: () => [GT('carrier'), GT('cisland'), GT('csam'), GT('cciws'), GT('cjet')],
  greywater: () => [{ get: () => CONDOR_HP, set: v => { CONDOR_HP = v; } }, { get: () => CONDOR_ENGINE_HP, set: v => { CONDOR_ENGINE_HP = v; } }],
  anvil: () => [GT('loco'), GT('gcar'), GT('mcar'), GT('fcar')],
  switchback: () => [GT('bastion'), GT('bgun'), GT('bflak'), GT('bsilo')],
  lantern: () => [{ get: () => LAMP_HP, set: v => { LAMP_HP = v; } }, { get: () => LAMP_DOME_HP, set: v => { LAMP_DOME_HP = v; } }, { get: () => LAMP_TAIL_HP, set: v => { LAMP_TAIL_HP = v; } }],
  longguns: () => [GT('ostara'), [OST, ['HP']], GT('oflak'), GT('orack')],
  highwater: () => [GT('vfort'), [FORT, ['HP']], GT('vmast'), GT('vflak'), GT('vcase')],
  thunderhead: () => [[COL, ['HULL', 'ENG', 'TUR', 'NOSE', 'ENG_HULL']]],
  tripwire: () => [[THR, ['HULL', 'POD', 'CHIN']]],
  breakthrough: () => [GT('warden'), GT('wcase'), GT('wflak'), GT('wrack'), [WARDEN, ['HP', 'CASE', 'FLAK', 'RACK']]],
  crucible: () => [[CR_ACE, ['HP']]],
  smokestack: () => [GT('cauldron'), GT('cstack'), [CAUL, ['HP', 'STACK']]],
  eyrie: () => [[EY, ['HP']]],
  lockstep: () => [GT('ironside'), GT('iturret'), GT('sgate')],
  irontide: () => [GT('behemoth'), GT('bmain'), GT('bsec'), GT('bmsl'), GT('btrack')],
  undercroft: () => [GT('argus'), GT('ucpump')],
  vossbergfalls: () => [GT('vfkeep'), GT('vfradar'), GT('vftower')],
  blackarchive: () => [AT('fury'), [BA, ['FURY_HP']]],
  thinice: () => [GT('narwhal'), GT('nwgun'), GT('nwvls'), [TI, ['NW_HP', 'GUN_HP', 'VLS_HP']]],
  northlight: () => [AT('wraith'), [NL, ['WRAITH_HP']]],
  lighthouse: () => [GT('lhtower'), GT('lhgun'), GT('lhbuoy'), [LTH, ['TOWER_HP', 'GUN_HP', 'BUOY_HP']]],
  hive: () => [[HV, ['HULL', 'POD', 'GUN']]],
  shieldwall: () => [[AEG, ['CORE', 'NODE', 'GUN']]],
  prototype: () => [[PT, ['HP', 'LANCE_HP', 'FLAK_HP']], GT('ptlance'), GT('ptflak'), GT('ptsub')],
  aurora: () => [[AUR, ['HULL', 'GUN', 'CTR', 'NODE_HP', 'NODE_HULL']]],
  overture: () => [[FW, ['LEAD', 'HP']]],
  seawall: () => [[LWM, ['HULL']], ...LW_PARTS.map(p => [p, ['hp']])],
  ringrail: () => [[RG, ['ENGINE', 'CAR']]],
  scorched: () => [[SE, ['GYR_HP', 'SAKER_HP']], AT('sesaker')],
  cloudbreak: () => [[ZEN, ['HULL', 'ENG', 'TUR', 'FLAK', 'POD', 'LANCE', 'ENG_HULL']], [CB, ['GYR_HP', 'SAKER_HP', 'FAL_HP']]],
  lastlight: () => [[NCH, ['HULL', 'GUN', 'LAMP', 'MLAMP', 'LT']]],
  // (no boss: Dustoff One's armor instead, against the tougher hold)
  lifeline: () => [[LF, ['HP'], 0.6]],
  // (hohenwacht: the Crown has no armor; only Hammer can bring it down)
  stormwake: () => [[MK2, ['HP']]],
};
