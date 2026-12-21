'use strict';
// ---------------------------------------------------------------------------
// Upgrades, bought from the Quartermaster with combat pay.
//   weapon and system upgrades  two for each weapon and system, each 30-80% of
//                               its price. Bought once, always fitted. They
//                               come into stock with their weapon and need it
//                               owned first.
//   airframe upgrades           the jet itself (armor, engines, racks, cooling,
//                               pay, a repair kit, a pickup magnet, a threat
//                               radar) and Tinker's jet. Some come in tiers,
//                               each tier arriving in a later act.
// A sortie flies copies of the weapon and system data with the upgrades
// applied (weaponDef / systemDef), so the firing code reads the upgraded
// numbers straight off p.gun, p.main.def, p.special.def and p.sys.
// Freeplay keeps its own set, toggled in the hangar. PLAN.md has the pricing.
// ---------------------------------------------------------------------------

// Notional prices for the start kit (it's never sold), so its upgrades can be
// priced like everything else's.
const KIT_PRICE = { single: 1000, dumbfire: 3000, bomblets: 3000 };

// Make a gun overheat after `secs` of nonstop fire from cold.
function overheatAfter(w, secs) { w.heat = (w.cool + 100 / secs) * w.rate; }

const UPGRADES = [
  // ---- guns
  { id: 'single_hot', item: 'single', name: 'Hot loads', tag: '+25% damage per round', price: 500, mod: w => { w.dmg *= 1.25; } },
  { id: 'single_sink', item: 'single', name: 'Heat sink', tag: 'Overheats after 60s of nonstop fire instead of 35s', price: 400, mod: w => overheatAfter(w, 60) },
  { id: 'double_conv', item: 'double', name: 'Converged mounts', tag: 'Both streams meet ahead of the nose: +15% damage', price: 700, mod: w => { w.dmg *= 1.15; w.converge = 360; } },
  { id: 'double_long', item: 'double', name: 'Long barrels', tag: 'Rounds fly 20% faster', price: 1000, mod: w => { w.speed *= 1.2; } },
  { id: 'heavy_ap', item: 'heavy', name: 'AP shells', tag: 'Each shell punches through its first target into the next', price: 1750, mod: w => { w.pierce = 1; } },
  { id: 'heavy_quick', item: 'heavy', name: 'Quick-change barrels', tag: 'Fires 50% longer before it overheats', price: 1400, mod: w => { w.heat /= 1.5; w.cool /= 1.5; } },
  { id: 'auto_wide', item: 'auto', name: 'Wide gimbal', tag: 'Swings 25° either side of the nose instead of 15°', price: 3000, mod: w => { w.track = 25 * DEG; } },
  { id: 'auto_lead', item: 'auto', name: 'Radar lead', tag: 'Aims ahead of moving targets', price: 4500, mod: w => { w.lead = true; } },
  { id: 'rotary_spun', item: 'rotary', name: 'Pre-spun', tag: 'Spins up in 0.4s instead of 1s', price: 9600, mod: w => { w.spin = 0.4; } },
  { id: 'rotary_belts', item: 'rotary', name: 'Linked belts', tag: '+20% rate of fire once spun up', price: 16800, mod: w => { w.rate /= 1.2; } },
  { id: 'smart_seek', item: 'smart', name: 'Sharper seekers', tag: 'Rounds turn a third tighter and look wider', price: 9200, mod: w => { w.seekTurn *= 1.35; w.seekCone = 32 * DEG; w.seekMax = 60 * DEG; } },
  { id: 'smart_charge', item: 'smart', name: 'Shaped charges', tag: '+25% damage per round', price: 13800, mod: w => { w.dmg *= 1.25; } },
  { id: 'pulse_lens', item: 'pulse', name: 'Focusing lens', tag: '+25% damage per pulse', price: 13600, mod: w => { w.dmg *= 1.25; } },
  { id: 'pulse_cool', item: 'pulse', name: 'Coolant loop', tag: 'Fires 50% longer before it overheats', price: 11900, mod: w => { w.heat /= 1.5; w.cool /= 1.5; } },
  { id: 'rail_cap', item: 'rail', name: 'Capacitor bank', tag: 'Fires 25% faster for the same heat per second', price: 15000, mod: w => { w.rate *= 0.8; w.heat *= 0.8; } },
  { id: 'rail_over', item: 'rail', name: 'Overcharge', tag: '+35% damage per slug', price: 26000, mod: w => { w.dmg *= 1.35; } },
  // (the id is from when this was Fast servos, kept so a pilot who bought that keeps this)
  // double taps: two slugs 0.08s apart, then a wait, for 10% more slugs a second
  { id: 'tracker_servo', item: 'tracker', name: 'Secondary capacitor', tag: 'Double taps: a second slug right behind the first, then a longer wait (+10% fire rate)', price: 12600, mod: w => { w.dtap = { gap: 0.08, period: (w.rate * 2) / 1.1 }; } },
  { id: 'tracker_pen', item: 'tracker', name: 'Penetrator slugs', tag: 'Each slug goes through its first target into the next', price: 21600, mod: w => { w.pierce = 1; } },
  { id: 'burst_frag', item: 'burst', name: 'Fragmentation sleeves', tag: 'Each burst reaches 25% farther', price: 18000, mod: w => { w.airburst = Object.assign({}, w.airburst, { r: w.airburst.r * 1.25 }); } },
  { id: 'burst_heavy', item: 'burst', name: 'Heavy charges', tag: '+25% damage per shell', price: 30000, mod: w => { w.dmg *= 1.25; } },
  // ---- main weapons
  { id: 'dumbfire_deep', item: 'dumbfire', name: 'Deep pods', tag: '24 missiles instead of 18', price: 1200, mod: w => { w.ammo += 6; } },
  { id: 'dumbfire_he', item: 'dumbfire', name: 'HE warheads', tag: 'Twice the blast radius around each hit', price: 1800, mod: w => { w.splash *= 2; w.blast *= 1.3; } },
  { id: 'cluster_racks', item: 'cluster', name: 'Extra racks', tag: '84 rockets instead of 64', price: 1600, mod: w => { w.ammo += 20; } },
  { id: 'cluster_ripple', item: 'cluster', name: 'Fast ripple', tag: 'Rockets leave the pods 30% faster', price: 2400, mod: w => { w.refire /= 1.3; } },
  { id: 'seeker_rail', item: 'seeker', name: 'Extra rail', tag: '16 missiles instead of 12', price: 2700, mod: w => { w.ammo += 4; } },
  { id: 'seeker_fins', item: 'seeker', name: 'Tight-turn fins', tag: 'Turn 35% tighter and lock on a little wider', price: 2250, mod: w => { w.turn *= 1.35; w.cone *= 1.2; } },
  { id: 'flak_fuse', item: 'flak', name: 'Wide fuse', tag: 'Bursts on targets 40% farther away', price: 3600, mod: w => { w.fuse *= 1.4; } },
  { id: 'flak_heavy', item: 'flak', name: 'Heavy shells', tag: '+25% burst damage and size', price: 6300, mod: w => { w.dmg *= 1.25; w.radius *= 1.25; } },
  { id: 'micro_deep', item: 'micro', name: 'Deep magazine', tag: '56 missiles instead of 42', price: 4800, mod: w => { w.ammo += 14; } },
  { id: 'micro_triple', item: 'micro', name: 'Triple pods', tag: 'Fires three at a time instead of two', price: 7200, mod: w => { w.salvo = 3; } },
  { id: 'volley_wide', item: 'volley', name: 'Wide scan', tag: 'Paints up to 6 targets instead of 4, over a wider cone', price: 12500, mod: w => { w.locks = 6; w.paintCone = 55 * DEG; } },
  { id: 'volley_shrapnel', item: 'volley', name: 'Shrapnel warheads', tag: 'Each blast also throws shrapnel: 15 damage to aircraft in a wide area around it', price: 10000, mod: w => { w.shrapnel = 110; w.shrapDmg = 15; } },
  { id: 'arc_jumps', item: 'arc', name: 'Extra jumps', tag: 'Jumps to up to 6 more targets instead of 4', price: 16800, mod: w => { w.chains = 6; } },
  { id: 'arc_caps', item: 'arc', name: 'Fast capacitors', tag: 'A new charge every 3s instead of 4s', price: 25200, mod: w => { w.recharge = 3; } },
  { id: 'split_six', item: 'split', name: 'Six-way heads', tag: 'Each carrier breaks into six seekers instead of five', price: 16000, mod: w => { w.subs = 6; } },
  { id: 'split_dense', item: 'split', name: 'Dense warheads', tag: '+25% damage per seeker', price: 19000, mod: w => { w.dmg *= 1.25; } },
  { id: 'plasma_cell', item: 'plasma', name: 'Fourth cell', tag: 'Holds 4 charges instead of 3', price: 24000, mod: w => { w.ammo += 1; } },
  { id: 'plasma_dense', item: 'plasma', name: 'Dense plasma', tag: 'The orb is 30% bigger and burns 30% hotter', price: 32000, mod: w => { w.r *= 1.3; w.dps *= 1.3; w.burstR *= 1.2; } },
  { id: 'drones_endure', item: 'drones', name: 'Endurance', tag: 'Drones stay out 24s instead of 16s', price: 24000, mod: w => { w.life = 24; } },
  { id: 'drones_third', item: 'drones', name: 'Third drone', tag: 'Launches three drones instead of two', price: 42000, mod: w => { w.count = 3; } },
  // ---- special weapons
  { id: 'bomblets_racks', item: 'bomblets', name: 'Extra racks', tag: '8 sticks instead of 6', price: 1200, mod: w => { w.ammo += 2; } },
  { id: 'bomblets_heavy', item: 'bomblets', name: 'Heavy bomblets', tag: '+30% damage and blast radius', price: 1800, mod: w => { w.dmg *= 1.3; w.radius *= 1.3; w.blast *= 1.2; } },
  { id: 'rockets_ripple', item: 'rockets', name: 'Ripple pods', tag: '6 rockets a salvo instead of 4', price: 2700, mod: w => { w.count = 6; } },
  { id: 'rockets_pods', item: 'rockets', name: 'Extra pods', tag: '8 salvos instead of 6', price: 1800, mod: w => { w.ammo += 2; } },
  { id: 'bombs_more', item: 'bombs', name: 'Extra hardpoints', tag: '6 bombs instead of 4', price: 2750, mod: w => { w.ammo += 2; } },
  { id: 'bombs_delay', item: 'bombs', name: 'Delay fuse', tag: '+30% blast radius', price: 2200, mod: w => { w.radius *= 1.3; w.blast *= 1.2; w.crater *= 1.2; } },
  { id: 'jdam_bunker', item: 'jdam', name: 'Bunker busters', tag: '+50% damage per bomb', price: 4000, mod: w => { w.dmg *= 1.5; } },
  { id: 'jdam_twin', item: 'jdam', name: 'Twin release', tag: 'Drops a pair per press: 6 pairs instead of 8 single bombs', price: 7000, mod: w => { w.pair = true; w.ammo = Math.round(w.ammo * 0.75); } },
  { id: 'napalm_sticky', item: 'napalm', name: 'Sticky gel', tag: 'Burns for 6s instead of 4s', price: 8800, mod: w => { w.burn = 6; } },
  { id: 'napalm_cans', item: 'napalm', name: 'Extra canisters', tag: '9 canisters instead of 6', price: 13200, mod: w => { w.ammo += 3; } },
  { id: 'moab_third', item: 'moab', name: 'Fourth MOAB', tag: '4 on the rack instead of 3', price: 10500, mod: w => { w.ammo += 1; } },
  { id: 'moab_shock', item: 'moab', name: 'Shockwave', tag: 'The blast also wipes enemy shots out of the air and hits aircraft in it for 6', price: 6000, mod: w => { w.shock = true; w.shockAir = 6; } },
  { id: 'hammer_big', item: 'hammer', name: 'Bigger canisters', tag: '12 bomblets per canister instead of 8', price: 20000, mod: w => { w.subs = 12; } },
  { id: 'hammer_fifth', item: 'hammer', name: 'Fifth canister', tag: '5 canisters instead of 4', price: 28000, mod: w => { w.ammo += 1; } },
  { id: 'scythe_back', item: 'scythe', name: 'Return stroke', tag: 'Sweeps back along the same line: two cuts a press', price: 20000, mod: w => { w.twice = true; } },
  { id: 'scythe_coupler', item: 'scythe', name: 'Charge coupler', tag: 'A new charge every 6s instead of 8s', price: 15000, mod: w => { w.recharge = 6; } },
  // (ids kept from the extra-ammo upgrades these replaced, so anyone who bought one has the new one)
  { id: 'strike_third', item: 'strike', name: 'Standing order', tag: 'The bomber wing readies another flight every 90s', price: 32000, mod: w => { w.recharge = 90; } },
  { id: 'strike_heavy', item: 'strike', name: 'Heavy payload', tag: '+30% damage and blast radius per bomb', price: 22000, mod: w => { w.dmg *= 1.3; w.radius *= 1.3; w.blast *= 1.15; } },
  { id: 'emp_long', item: 'emp', name: 'Long pulse', tag: 'Enemy fire fizzles for 6s instead of 3.5s', price: 22000, mod: w => { w.stun = 6; } },
  { id: 'emp_fourth', item: 'emp', name: 'Capacitor bank', tag: 'Builds up another burst every 75s', price: 38500, mod: w => { w.recharge = 75; } },
  // ---- systems
  { id: 'flares_mag', item: 'flares', name: 'Big magazine', tag: '10 flares instead of 6', price: 2000, mod: s => { s.count = 10; } },
  { id: 'flares_auto', item: 'flares', name: 'Auto-dispense', tag: 'Pops a flare by itself when a missile closes in', price: 3500, mod: s => { s.auto = true; } },
  { id: 'ecm_better', item: 'ecm', name: 'Better jamming', tag: 'Jams one missile in three instead of one in four', price: 13000, mod: s => { s.chance = 1 / 3; } },
  { id: 'ecm_wing', item: 'ecm', name: 'Wide field', tag: "Covers the missiles fired at Tinker too", price: 10400, mod: s => { s.wing = true; } },
  { id: 'pdl_twin', item: 'pdl', name: 'Twin emitter', tag: 'A shot every 1.4s instead of 2s', price: 27000, mod: s => { s.reload = 1.4; } },
  { id: 'pdl_reach', item: 'pdl', name: 'Long reach', tag: 'Reaches 300 instead of 200', price: 18000, mod: s => { s.reach = 300; } },
];

// Airframe upgrades. `tiers`: bought in order; each tier has a price, the act
// it comes into stock, and its value `v` (what the upgrade sets).
const AIRFRAME = [
  {
    id: 'armor', name: 'Armor plating', tag: 'More armor on the airframe', base: 100,
    desc: 'Bolt-on plate over the cockpit tub, the fuel cells and the engine bay. Each tier raises your maximum armor by 20, so the same hits take a smaller share of it.',
    quip: "Heavier, slower to turn on the ground, and worth every kilo when the flak starts.",
    tiers: [{ price: 8000, act: 1, v: 120 }, { price: 30000, act: 2, v: 140 }, { price: 70000, act: 4, v: 160 }],
    tierText: v => `${v} maximum armor`,
    rows(v) { return [['Maximum armor', v / 160, `${v}${v === 100 ? ' (standard)' : ''}`]]; },
  },
  {
    id: 'engine', name: 'Engines', tag: 'A faster jet', base: 360,
    desc: 'Rebuilt turbines with a hotter burn. Raises your top speed in every direction, whichever way you fly: keys, pad, mouse or touch.',
    quip: "More shove. Mind you don't fly into what you're dodging.",
    tiers: [{ price: 6000, act: 1, v: 400 }, { price: 25000, act: 3, v: 440 }],
    tierText: v => `Top speed ${v}`,
    rows(v) { return [['Top speed', v / 440, `${v}${v === 360 ? ' (standard)' : ' (standard 360)'}`]]; },
  },
  {
    id: 'arming', name: 'Arming speed', tag: 'Missiles and bombs ready sooner', base: 1,
    desc: 'Faster loaders on the pylons and in the bomb bay. Every main and special weapon is ready to fire again sooner after each shot: 25% faster at the first tier, 50% at the second. The racks hold the same number of rounds.',
    quip: "Greased the loaders and filed down the latches. They'll keep up with your thumb now.",
    tiers: [{ price: 12000, act: 2, v: 1.25 }, { price: 40000, act: 4, v: 1.5 }],
    tierText: v => `Ready ${Math.round((v - 1) * 100)}% faster`,
    rows(v) { return [['Reload between shots', (v - 1) / 0.5, v === 1 ? 'Standard' : `${Math.round((v - 1) * 100)}% faster on every main and special weapon`]]; },
  },
  {
    id: 'cooling', name: 'Heat exchanger', tag: 'Every gun holds more heat', base: 1,
    desc: 'A bigger radiator plumbed into the gun bay. Every gun can soak up more heat before it locks out, so it fires longer before it overheats: 15% longer at the first tier, 30% at the second.',
    quip: "Ran the coolant past the gun breech. Smells awful, works lovely.",
    tiers: [{ price: 9000, act: 2, v: 1.15 }, { price: 32000, act: 3, v: 1.3 }],
    tierText: v => `+${Math.round((v - 1) * 100)}% gun heat capacity`,
    rows(v) { return [['Heat capacity', (v - 1) / 0.3, v === 1 ? 'Standard' : `+${Math.round((v - 1) * 100)}%: fires that much longer before overheating`]]; },
  },
  {
    id: 'salvage', name: 'Salvage contract', tag: 'More pay for every kill', base: 1,
    desc: 'Bram sells what the ground crews strip from your wrecks to a scrap dealer in Harrow, and splits it with you. Raises the pay for everything you destroy. Objective bonuses are unchanged.',
    quip: "Somebody's got to clear those wrecks off the roads. Might as well be someone who pays us.",
    tiers: [{ price: 15000, act: 2, v: 1.15 }, { price: 50000, act: 3, v: 1.3 }],
    tierText: v => `+${Math.round((v - 1) * 100)}% kill pay`,
    rows(v) { return [['Kill pay', (v - 1) / 0.3, v === 1 ? 'Standard' : `+${Math.round((v - 1) * 100)}%`]]; },
  },
  {
    id: 'repair', name: 'Field repair kit', tag: 'Patch 35 armor once a sortie', base: 0,
    desc: 'Quick-set sealant and a spare hydraulic loop. Once a sortie, press R (or Back on a gamepad) to restore 35 armor. On a touchscreen it fires by itself when your armor drops below 30%.',
    quip: "It's a bucket of goo and a prayer, but it's a bucket of goo that works.",
    tiers: [{ price: 14000, act: 2, v: 35 }],
    tierText: () => '+35 armor once a sortie',
    rows(v) { return [['Repair', v / 50, v ? '+35 armor, once a sortie' : 'None'], ['Use', v ? 0.5 : 0, 'Press R or Back']]; },
  },
  {
    // (a system until Dec 2026: its two upgrades became the second tier)
    id: 'firesup', name: 'Fire suppression', tag: 'Patches armor back up', base: 0,
    desc: 'Extinguishers in the fuel bays and self-sealing lines. When your armor is below the cap, it slowly climbs back up to it, starting a few seconds after the last hit. It never takes you above the cap. The first tier repairs up to 25%, 3 seconds after a hit; the second (Halon II and quick-start valves) up to 40%, 1.5 seconds after.',
    quip: "Won't fix a wing that isn't there. It'll keep a small fire from turning into a big one, though.",
    tiers: [{ price: 6000, act: 1, v: 25 }, { price: 5600, act: 1, v: 40 }],
    tierText: v => (v >= 40 ? 'Repairs up to 40%, 1.5s after a hit' : 'Repairs up to 25%, 3s after a hit'),
    rows(v) {
      return [['Repairs up to', v / 40, v ? `${v}% armor, no higher` : 'None'],
        ['Rate', v ? 0.5 : 0, v ? `1% a second, ${firesupDelay(v)}s after a hit` : 'None']];
    },
  },
  {
    id: 'magnet', name: 'Pickup magnet', tag: 'Crates come to you', base: 120,
    desc: 'A homing beacon the crates and credit drops lock onto. They drift to you from much farther away, and faster.',
    quip: "Stole it off one of their supply crates. Now ours come to you instead of theirs.",
    tiers: [{ price: 5000, act: 1, v: 260 }],
    tierText: v => `Pickups drift in from ${v}`,
    rows(v) { return [['Pickup reach', v / 260, `${v}${v === 120 ? ' (standard)' : ' (standard 120)'}`]]; },
  },
  {
    id: 'radar', name: 'Threat radar', tag: 'Warns of what is about to arrive', base: 0,
    desc: 'A warning receiver in the tail. Arrows on the edge of the screen show aircraft and missiles that are about to come into view, and where from.',
    quip: "Tells you what's coming before you can see it. Doesn't tell you what to do about it.",
    tiers: [{ price: 7000, act: 2, v: 1 }],
    tierText: () => 'Edge arrows for incoming aircraft and missiles',
    rows(v) { return [['Warning', v, v ? 'Aircraft and missiles about to come on screen' : 'None']]; },
  },
  {
    id: 'tHard', name: 'Tinker: micro-missile pod', tag: 'Tinker fires micro-missiles', base: 0, wing: true,
    desc: "A micro-missile pod for Tinker's Shrike. Every six seconds or so she lets a pair go at the aircraft ahead of her. They share targets with yours, so the two of you don't waste missiles on one fighter, and the pod never runs dry.",
    quip: "She asked nicely. Then she asked again with a wrench in her hand.",
    tiers: [{ price: 18000, act: 2, v: 1 }],
    tierText: () => 'A micro-missile pod for Tinker',
    rows(v) { return [['Tinker missiles', v, v ? 'A pair every 6 s, never runs dry' : 'Guns only']]; },
  },
  {
    id: 'tPlate', name: 'Tinker: plating', tag: "Tougher wingman", base: 100, wing: true,
    desc: "Armor plate for Tinker's Shrike. She can take half as much again before she has to break off for home.",
    quip: "Same plate as yours. She says it makes her jet fat. She's wrong.",
    tiers: [{ price: 12000, act: 2, v: 150 }],
    tierText: v => `Tinker's armor ${v}`,
    rows(v) { return [['Tinker armor', v / 150, `${v}${v === 100 ? ' (standard)' : ' (standard 100)'}`]]; },
  },
  {
    id: 'tFlare', name: 'Tinker: flares', tag: 'Tinker shakes off her own missiles', base: 0, wing: true,
    desc: "A flare dispenser for Tinker's jet. When a guided missile closes on her she pops a flare herself: four a sortie. Yours still cover her too.",
    quip: "Now she can stop yelling at you to pop yours.",
    tiers: [{ price: 9000, act: 3, v: 4 }],
    tierText: v => `${v} flares for Tinker`,
    rows(v) { return [['Tinker flares', v / 4, v ? `${v} a sortie, she pops them herself` : 'None']]; },
  },
];
const frameLine = id => AIRFRAME.find(a => a.id === id);
const firesupDelay = cap => (cap >= 40 ? 1.5 : 3);
const isFrame = id => !!frameLine(id);
// the value an airframe upgrade gives at the tier in `frame` (or its base)
function frameVal(frame, id, base) {
  const A = frameLine(id), t = (frame && frame[id]) | 0;
  return t > 0 ? A.tiers[Math.min(t, A.tiers.length) - 1].v : (base === undefined ? A.base : base);
}

// A weapon's numbers with the loadout's upgrades and airframe applied.
function weaponDef(slot, id, l) {
  const w = Object.assign({}, WEAPONS[slot][id]);
  if (w.barrels) w.barrels = w.barrels.slice();
  const ups = (l && l.ups) || [], frame = (l && l.frame) || {};
  for (const u of UPGRADES) if (u.item === id && ups.includes(u.id)) u.mod(w);
  if (slot === 'gun') {
    // a bigger heat capacity: the same bar fills and drains in proportion,
    // so every gun fires exactly that much longer before it overheats
    const k = frameVal(frame, 'cooling');
    w.heat /= k; w.cool /= k;
  } else {
    // quicker loaders: ready to fire again sooner after each shot
    const k = frameVal(frame, 'arming');
    if (w.refire) w.refire /= k;
    if (w.cooldown) w.cooldown /= k;
  }
  ngpGear(id, w);   // NG+: the racks brought up to the late war's (ngp.js)
  return w;
}
function systemDef(id, l) {
  const s = Object.assign({}, SYSTEMS[id]), ups = (l && l.ups) || [];
  for (const u of UPGRADES) if (u.item === id && ups.includes(u.id)) u.mod(s);
  return s;
}

const Upgrades = {
  get(id) { return UPGRADES.find(u => u.id === id); },
  list(item) { return UPGRADES.filter(u => u.item === item); },
  // an upgrade comes into stock with its weapon
  act(u) { const it = shopItem(u.item); return (it && it.act) || 1; },
  itemName(item) { return itemInfo(item).name; },

  // ---- campaign
  owned(id) { return Progress.get().ups.includes(id); },
  tier(id) { return Progress.get().frame[id] | 0; },
  // 'owned', 'later' (not in stock yet), 'need' (buy the weapon first), 'ok' or 'poor'
  canBuy(id) {
    const u = this.get(id);
    if (!u) return 'none';
    if (this.owned(id)) return 'owned';
    if (this.act(u) > Progress.act()) return 'later';
    if (!Progress.owns(u.item)) return 'need';
    return Store.load().credits >= u.price ? 'ok' : 'poor';
  },
  buy(id) {
    if (this.canBuy(id) !== 'ok') return false;
    const s = Store.load(), u = this.get(id), c = Object.assign(Progress.fresh(), s.campaign || {});
    s.credits -= u.price;
    c.ups = (c.ups || []).concat(id);
    s.campaign = c;
    Store.save(s);
    return true;
  },
  // the next tier of an airframe line: 'max', 'later', 'ok' or 'poor'
  nextTier(id) { const A = frameLine(id), t = this.tier(id); return t < A.tiers.length ? A.tiers[t] : null; },
  canBuyFrame(id) {
    const T = this.nextTier(id);
    if (!T) return 'max';
    if (T.act > Progress.act()) return 'later';
    return Store.load().credits >= T.price ? 'ok' : 'poor';
  },
  buyFrame(id) {
    if (this.canBuyFrame(id) !== 'ok') return false;
    const s = Store.load(), T = this.nextTier(id), c = Object.assign(Progress.fresh(), s.campaign || {});
    s.credits -= T.price;
    c.frame = Object.assign({}, c.frame);
    c.frame[id] = (c.frame[id] | 0) + 1;
    // a new tier goes straight on, even if the line was flown lower
    c.fit = Object.assign({}, c.fit); delete c.fit[id];
    s.campaign = c;
    Store.save(s);
    return true;
  },

  // Everything the Quartermaster could sell you right now, with its price:
  // weapons and systems, upgrades for kit you own, the next airframe tiers.
  buyables() {
    const out = [];
    // (act: the act it first came into stock)
    for (const it of SHOP) if (!Progress.owns(it.id) && Progress.inStock(it.id)) out.push({ id: it.id, sel: it.id, icon: it.id, name: itemInfo(it.id).name, price: it.price, act: it.act || 1, buy: () => Progress.buy(it.id) });
    for (const u of UPGRADES) {
      const st = this.canBuy(u.id);
      if (st === 'ok' || st === 'poor') out.push({ id: u.id, sel: u.item, icon: u.item, name: `${u.name} (${this.itemName(u.item)})`, price: u.price, act: this.act(u), buy: () => this.buy(u.id) });
    }
    for (const A of AIRFRAME) {
      const st = this.canBuyFrame(A.id), T = this.nextTier(A.id);
      if (st === 'ok' || st === 'poor') out.push({ id: A.id, sel: A.id, icon: A.id, name: A.tiers.length > 1 ? `${A.name} ${ROMAN[this.tier(A.id) + 1]}` : A.name, price: T.price, act: T.act || 1, buy: () => this.buyFrame(A.id) });
    }
    return out;
  },
  affordable() { const c = Store.load().credits; return this.buyables().filter(b => b.price <= c); },
  // what you can afford among kit that first came into stock this act
  newAffordable() { const a = Progress.act(); return this.affordable().filter(b => b.act === a); },

  // ---- what's fitted, in either mode. The hangar can switch off anything
  // bought (campaign) or anything at all (freeplay), for testing without it.
  fitted(id) {
    if (Virtual.on) return Virtual.has(id);
    if (Mode.free()) return this.freeHas(id);
    const c = Progress.get();
    return c.ups.includes(id) && !c.off.includes(id);
  },
  // flip an upgrade (campaign: only one you own)
  toggle(id) {
    if (Virtual.on) return Virtual.toggle(id);
    if (Mode.free()) return this.freeToggle(id);
    const c = Progress.get();
    if (!c.ups.includes(id)) return;
    c.off = c.off.includes(id) ? c.off.filter(x => x !== id) : c.off.concat(id);
    Progress.put(c);
  },
  sysToggle(id) {
    if (Virtual.on) return Virtual.sysToggle(id);
    if (Mode.free()) {
      const s = Store.load(), L = s.freeOff || [];
      s.freeOff = L.includes(id) ? L.filter(x => x !== id) : L.concat(id);
      Store.save(s);
      return;
    }
    const c = Progress.get();
    if (!Progress.owns(id)) return;
    c.off = c.off.includes(id) ? c.off.filter(x => x !== id) : c.off.concat(id);
    Progress.put(c);
  },
  // the airframe tier flown: freeplay's setting, or the campaign's bought
  // tier unless the hangar set it lower
  fitTier(id) {
    if (Virtual.on) return Virtual.tier(id);
    if (Mode.free()) return this.freeTier(id);
    const c = Progress.get(), t = c.frame[id] | 0;
    return c.fit[id] === undefined ? t : Math.min(t, c.fit[id] | 0);
  },
  setTier(id, t) {
    if (Virtual.on) return Virtual.setTier(id, t);
    if (Mode.free()) return this.freeSet(id, t);
    const c = Progress.get(), own = c.frame[id] | 0;
    t = clamp(t | 0, 0, own);
    if (t === own) delete c.fit[id]; else c.fit[id] = t;
    Progress.put(c);
  },
  // the campaign's fitted airframe: bought tiers, less any set lower
  campaignFrame(c = Progress.get()) {
    const f = {};
    for (const [id, t] of Object.entries(c.frame)) f[id] = c.fit[id] === undefined ? t : Math.min(t, c.fit[id] | 0);
    return f;
  },

  // ---- freeplay: fit anything, toggled in the hangar
  freeHas(id) { return (Store.load().freeUps || []).includes(id); },
  freeToggle(id) {
    const s = Store.load(), L = s.freeUps || [];
    s.freeUps = L.includes(id) ? L.filter(x => x !== id) : L.concat(id);
    Store.save(s);
  },
  freeTier(id) { return (Store.load().freeFrame || {})[id] | 0; },
  freeSet(id, t) {
    const s = Store.load();
    s.freeFrame = Object.assign({}, s.freeFrame, { [id]: clamp(t | 0, 0, frameLine(id).tiers.length) });
    Store.save(s);
  },
};
const ROMAN = ['', 'I', 'II', 'III', 'IV'];

// ---- icons for the airframe upgrades (drawn like the weapon icons) ----
Object.assign(WEAPON_ICONS, {
  armor: g => {
    g.beginPath(); g.moveTo(-13, -14); g.lineTo(13, -14); g.lineTo(13, 2); g.quadraticCurveTo(13, 12, 0, 17); g.quadraticCurveTo(-13, 12, -13, 2); g.closePath();
    fillStroke(g, '#717068', '#1b1d1a', 1);
    g.beginPath(); g.moveTo(-9, -10); g.lineTo(9, -10); g.lineTo(9, 1); g.quadraticCurveTo(9, 8, 0, 12); g.quadraticCurveTo(-9, 8, -9, 1); g.closePath();
    fillStroke(g, '#a09c8d', '#494b44', 1);
    g.fillStyle = '#1b1d1a';
    for (const [x, y] of [[-10, -11], [10, -11], [-10, 3], [10, 3], [0, 14]]) g.fillRect(x - 1, y - 1, 2, 2);
  },
  engine: g => {
    g.fillStyle = '#e08236'; g.beginPath(); g.moveTo(-6, 6); g.lineTo(6, 6); g.lineTo(0, 19); g.closePath(); g.fill();
    g.fillStyle = '#fff6d6'; g.beginPath(); g.moveTo(-3, 6); g.lineTo(3, 6); g.lineTo(0, 13); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(-8, -16); g.lineTo(8, -16); g.lineTo(10, 0); g.lineTo(7, 7); g.lineTo(-7, 7); g.lineTo(-10, 0); g.closePath();
    fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#383a35'; for (const y of [-11, -6, -1]) g.fillRect(-8, y, 16, 2);
  },
  arming: g => {
    // a missile on its rail with speed chevrons behind it
    g.beginPath(); g.roundRect(-3, -15, 6, 24, 3); fillStroke(g, '#ebe2c8', '#5c5d55', 1);
    g.fillStyle = '#b8483a'; g.fillRect(-3, -10, 6, 2.5);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, 4); g.lineTo(s * 7, 10); g.lineTo(s * 3, 10); g.closePath(); g.fillStyle = '#5c5d55'; g.fill(); }
    g.fillStyle = '#383a35'; g.fillRect(-11, 11, 22, 3);
    g.strokeStyle = '#efb055'; g.lineWidth = 2;
    for (const y of [-6, 0]) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 7, y - 4); g.lineTo(s * 11, y); g.lineTo(s * 7, y + 4); g.stroke(); }
  },
  cooling: g => {
    g.beginPath(); g.roundRect(-13, -12, 26, 24, 2); fillStroke(g, '#5c5d55', '#1b1d1a', 1);
    g.fillStyle = '#8fb8c9'; for (let x = -10; x <= 8; x += 4) g.fillRect(x, -9, 2, 18);
    g.fillStyle = '#fff6d6'; for (let x = -10; x <= 8; x += 4) g.fillRect(x, -9, 2, 4);
  },
  salvage: g => {
    g.beginPath(); g.arc(0, 0, 14, 0, TAU); fillStroke(g, '#c79a2e', '#5a2116', 1.2);
    g.beginPath(); g.arc(0, 0, 10, 0, TAU); fillStroke(g, '#e3c24e', '#8a6a1c', 1);
    g.strokeStyle = '#5a2116'; g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, 5, 0.6, TAU - 0.6); g.stroke();
    g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke();
  },
  repair: g => {
    g.save(); g.rotate(-0.7);
    g.beginPath(); g.roundRect(-2.5, -4, 5, 20, 1.5); fillStroke(g, '#a09c8d', '#1b1d1a', 1);
    g.beginPath(); g.arc(0, -8, 6.5, 0, TAU); fillStroke(g, '#a09c8d', '#1b1d1a', 1);
    g.fillStyle = '#1b1d1a'; g.fillRect(-2, -16, 4, 8);
    g.restore();
    g.fillStyle = '#5a7a33'; g.fillRect(5, -16, 10, 4); g.fillRect(8, -19, 4, 10);
    g.fillStyle = '#8fbf5c'; g.fillRect(6, -15, 8, 2); g.fillRect(9, -18, 2, 8);
  },
  magnet: g => {
    g.lineWidth = 7; g.strokeStyle = '#1b1d1a';
    g.beginPath(); g.arc(0, -3, 9, Math.PI, 0); g.lineTo(9, 10); g.moveTo(-9, -3); g.lineTo(-9, 10); g.stroke();
    g.lineWidth = 5; g.strokeStyle = '#b8483a';
    g.beginPath(); g.arc(0, -3, 9, Math.PI, 0); g.lineTo(9, 8); g.moveTo(-9, -3); g.lineTo(-9, 8); g.stroke();
    g.fillStyle = '#ebe2c8'; g.fillRect(-11.5, 7, 5, 5); g.fillRect(6.5, 7, 5, 5);
    g.fillStyle = '#e3c24e'; g.fillRect(-2, 13, 4, 4);
  },
  radar: g => {
    g.beginPath(); g.arc(0, 0, 15, 0, TAU); fillStroke(g, '#1f2a1d', '#1b1d1a', 1.2);
    g.strokeStyle = '#3f6a35'; g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.moveTo(-15, 0); g.lineTo(15, 0); g.moveTo(0, -15); g.lineTo(0, 15); g.stroke();
    g.fillStyle = 'rgba(143,191,92,0.55)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 14, -1.6, -0.7); g.closePath(); g.fill();
    g.fillStyle = '#e2412e'; g.fillRect(6, -10, 3, 3); g.fillRect(-9, 4, 3, 3);
  },
  tHard: g => {
    WEAPON_ICONS.micro(g);
    g.fillStyle = '#b5541f'; g.fillRect(-14, 18, 28, 3);
  },
  tPlate: g => {
    WEAPON_ICONS.armor(g);
    g.fillStyle = '#b5541f'; g.fillRect(-9, -3, 18, 4);
  },
  tFlare: g => {
    WEAPON_ICONS.flares(g);
    g.fillStyle = '#b5541f'; g.fillRect(-5, 15, 10, 2);
  },
});
