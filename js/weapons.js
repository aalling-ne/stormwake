'use strict';
// ---------------------------------------------------------------------------
// Weapons: the loadout picked in the hangar, fixed for the whole sortie.
//   gun     - held fire, builds heat; overheating locks the gun until it cools
//   main    - air-to-air, held fire: missiles, flak, an arc projector, drones
//   special - anti-ground, one drop per press: bombs, rockets, guided bombs.
//             (The EMP burst hits everything.)
// Systems (flares, ECM, point defence) aren't picked: once bought
// they're always fitted. Late-war kit (`tier` 4 or 5) is only in stock from
// Act IV or V of the campaign; freeplay has all of it.
// Upgrades (upgrades.js) change these numbers for a sortie: the jet flies
// copies made by weaponDef() and systemDef(), never the tables below.
// The art for all of this is in weaponart.js.
// ---------------------------------------------------------------------------

const DEG = Math.PI / 180;
const OVERHEAT_RESUME = 35;   // an overheated gun unlocks once heat drops to this

// Gun heat: each round adds `heat`, the gun sheds `cool` per second while
// firing. Held down without a break, a gun overheats after
// 100 / (heat / rate - cool) seconds.
const WEAPONS = {
  gun: {
    single: {
      name: 'Single gun', short: 'SINGLE', tag: 'Runs cool for a long time',
      desc: "One nose cannon on a straight feed. Modest punch, and it warms up so slowly that it takes about 35 seconds of nonstop fire to overheat. Let go of the trigger now and then and it never will.",
      quip: "Old faithful. One barrel, one feed, nothing fancy. Give her a breather now and then and she'll never cook.",
      rate: 0.065, dmg: 2.4, speed: 980, heat: 0.836, cool: 10, barrels: [0],
    },
    double: {
      name: 'Double gun', short: 'DOUBLE', tag: 'Twin barrels, more heat',
      desc: 'Two cannons firing side by side. More lead on target than the single gun, but the heat climbs, so fire in bursts.',
      quip: 'Two barrels, twice the lead. Twice the heat as well, so feather that trigger.',
      shopQuip: "Second barrel's bolted on. Same feed, twice the lead. Mind the heat gauge.",
      rate: 0.08, dmg: 2.0, speed: 980, heat: 1.7, cool: 14, barrels: [-5, 5],
    },
    auto: {
      name: 'Auto-gun', short: 'AUTO', tag: 'Swivels onto the nearest target',
      desc: 'A single cannon on a gimbal. It swings up to 15° either side of the nose to track the nearest target in front of you, air or ground. Hits a little softer than the fixed guns and overheats after about 20 seconds of nonstop fire.',
      quip: "Gimbal mount off a scrapped gunship. It finds the closest thing in front of you and leans on it.",
      rate: 0.075, dmg: 2.2, speed: 980, heat: 1.35, cool: 13, barrels: [0], track: 15 * DEG,
    },
    heavy: {
      name: 'Heavy gun', short: 'HEAVY', tag: 'Slow, hard-hitting shells',
      desc: 'A big-bore cannon. Slow rate of fire and slower shells, but each one hits as hard as eight from the double gun. A lot of firepower, though with so few rounds in the air it is poor at swatting missiles.',
      quip: "Thirty-mil thumper. You'll feel every round in your teeth, and so will they.",
      rate: 0.22, dmg: 12, speed: 760, heat: 4.2, cool: 12, barrels: [0], shell: true,
    },
    rotary: {
      name: 'Rotary cannon', short: 'ROTARY', tag: 'Spins up into a hose of fire', tier: 3,
      desc: 'A six-barrel rotary cannon. It takes a second to spin up to speed, then pours out lead unlike anything else, scattered a little either side of the line. Short taps keep the barrels turning. Overheats quickly at full speed.',
      quip: "Six barrels off a wrecked Directorate gunship. Give her a second to wind up, then hang on.",
      shopQuip: "She's in. Squeeze and wait for the whine, then everything in front of you stops existing.",
      rate: 0.035, rate0: 0.13, spin: 1.0, dmg: 2.6, speed: 1050, heat: 0.91, cool: 16, barrels: [0], spread: 1.8 * DEG,
    },
    smart: {
      name: 'Smart gun', short: 'SMART', tag: 'Rounds steer onto targets', tier: 3,
      desc: "A cannon firing guided rounds. Each one leaves the barrel straight, then curves onto the nearest target ahead of it, air or ground, and follows it if it moves. The rounds turn wide, so a target well off to the side up close gets away, while one further out is hard to miss. Overheats after about 16 seconds of nonstop fire.",
      quip: "Every round's got a seeker the size of a fingernail. Point her roughly at them and the bullets sort out the rest.",
      shopQuip: "Smart rounds are in the bins. Get the nose near enough and they find their own way.",
      rate: 1 / 13, dmg: 3.6, speed: 900, heat: 1.56, cool: 14, barrels: [0],
      homing: true, seekDelay: 0.03, seekTurn: 2.5, seekCone: 24 * DEG, seekMax: 50 * DEG,
    },
    pulse: {
      name: 'Pulse laser', short: 'PULSE', tag: 'Hits the instant you fire', tier: 4,
      desc: 'A focused laser from the Aurora files. Each pulse strikes the first thing in line the instant it fires, all the way up the screen, so there is nothing to lead and nothing to dodge. Hits hard and fast, and runs hot.',
      quip: "Dr. Sand's drawings, my soldering. No travel time, no drop. Runs hot as a kettle, mind.",
      rate: 0.06, dmg: 4.6, heat: 1.58, cool: 18, barrels: [0], beam: true,
    },
    rail: {
      name: 'Rail cannon', short: 'RAIL', tag: 'Punches through everything', tier: 5,
      desc: 'An electromagnetic cannon. Each slug arrives the instant it fires and goes straight through everything in its path, aircraft, missiles and ground targets alike, all the way up the screen. Three heavy slugs a second, and it runs hotter than any other gun: held down, it overheats after about 7 seconds, so line them up and fire in bursts.',
      quip: "Came off a test range in an unmarked crate. Keep it fed and keep it cool.",
      // the hottest gun: overheats after 7s. Fully upgraded (145 a second at
      // the trigger) its sustained output, firing to the lockout and cooling,
      // matches the fully upgraded airburst cannon's: about 92 a second
      rate: 1 / 3, dmg: 28.6, heat: 8.6, cool: 11.1, barrels: [0], rail: true,
    },
    tracker: {
      name: 'Tracking railgun', short: 'TRACKER', tag: 'Swings onto targets, hits instantly', tier: 4,
      desc: "A railgun in a fast turret under the nose. Its targeting laser shows where it points: it swings onto the nearest target up to 15° either side, quickly but not instantly, and each slug strikes the first thing on that line the moment it fires. Slow to cycle and hits very hard.",
      quip: "Rail off a test rig, turret off a gunship, and a laser so you can see what she's thinking. Hold the trigger and let her pick.",
      shopQuip: "Tracker's mounted. Watch the laser: wherever it settles, the next slug goes.",
      rate: 0.4, dmg: 25, heat: 7.5, cool: 12, barrels: [0], trk: true, track: 15 * DEG, slew: 3.0,
    },
    // heat: overheats after about 14s of nonstop fire
    burst: {
      name: 'Airburst cannon', short: 'AIRBURST', tag: 'Shells burst beside their targets', tier: 5,
      desc: "A big-bore cannon firing programmable shells. Each one bursts the moment it passes anywhere near an aircraft or a missile, or when it hits something, and the wide burst catches everything around it, in the air and on the ground. Aim in the general direction: a near miss still counts, and a tight pack takes the hit all at once. Slower shells than the light guns. Overheats after about 14 seconds of nonstop fire.",
      quip: "Every shell's got a fuse that can count. It doesn't need to hit them. Close is plenty.",
      shopQuip: "Airburst rounds are in the bins. Spray near them, not at them. Close is enough.",
      rate: 0.12, dmg: 11, speed: 880, heat: 2.42, cool: 13, barrels: [0], airburst: { fuse: 52, r: 58 },   // (was 28 / 34: it's the late war's easy-aim gun)
    },
  },
  main: {
    dumbfire: {
      kind: 'missile', name: 'Dumbfire missiles', short: 'DUMBFIRE', tag: 'Straight ahead, lots of them',
      desc: 'Unguided air-to-air rockets. They leave the wing pods and fly dead straight, accelerating hard. Same warhead as the heatseekers and half as many again, but they only hit aircraft and pass over ground targets.',
      quip: 'Point the nose and let them go. They fly where you aimed and nowhere else.',
      ammo: 18, refire: 0.16, dmg: 66, splash: 36, splashDmg: 18, blast: 22,
      speed0: 160, accel: 2200, maxSpeed: 1000, ignite: 0.08,
      drift: -11, driftRate: 10,   // tuck in from the pods to just off the nose, then straight
    },
    seeker: {
      kind: 'missile', name: 'Heatseekers', short: 'SEEKER', tag: 'Guided, but they turn wide', stores: 'each',
      desc: 'Air-to-air missiles that lock onto the nearest aircraft ahead of them. They launch straight and turn in a wide arc, so the target needs to be mostly in front of you. A third fewer than the dumbfires, same warhead.',
      quip: "They'll chase a tailpipe, but they turn like a barge. Put the target in front of you first.",
      ammo: 12, refire: 0.4, dmg: 66, splash: 36, splashDmg: 18, blast: 22,
      speed0: 170, accel: 1000, maxSpeed: 580, ignite: 0.12, seek: true, turn: 1.6, cone: 0.9, range: 560,
      drift: 10, driftRate: 7,     // kicked a little clear of the jet first
    },
    cluster: {
      kind: 'missile', name: 'Scatter rockets', short: 'SCATTER', tag: 'A wide spray of small rockets', spr: 'pMini',
      desc: 'Pods packed with small unguided rockets. They ripple out fast and fan out a little to each side, so they cover a wide lane ahead of you. Each one hits far softer than a dumbfire, but there are a lot of them. Aircraft only.',
      quip: "Sixty-four little ones. None of them will kill a bomber on its own, but they don't need aiming much either.",
      ammo: 64, refire: 0.075, dmg: 20, splash: 26, splashDmg: 8, blast: 14,
      speed0: 220, accel: 2600, maxSpeed: 950, ignite: 0.05, fan: 9 * DEG,
      drift: -4, driftRate: 9,
    },
    flak: {
      kind: 'flak', name: 'Flak cannon', short: 'FLAK', tag: 'Shells that burst near aircraft',
      desc: 'Two pod-mounted cannons firing proximity-fused shells. A shell bursts the moment it passes close to an aircraft or a missile, or at the end of its range, and the burst hits everything around it. Softer than a missile against one big bomber, far better against a crowd.',
      quip: "Same trick their flak crews use on us. Seemed only fair to send some back.",
      ammo: 20, refire: 0.2, dmg: 50, radius: 70, fuse: 30, range: 560, speed: 660, spread: 2 * DEG,
    },
    micro: {
      kind: 'micro', name: 'Micro-missiles', short: 'MICRO', tag: 'Smart pairs that split targets', spr: 'pMicro',
      desc: 'Fires two small guided missiles at a time. Each warhead is just enough to kill a fighter, and they share targets: if one missile is enough to finish something, the other picks a different target. Agile, and they find targets well off the nose. Aircraft only.',
      quip: "Clever little things. They talk to each other on the way out, so you don't waste two on one fighter.",
      ammo: 42, salvo: 2, refire: 0.32, dmg: 14, blast: 12,
      speed0: 150, accel: 1500, maxSpeed: 640, ignite: 0.1, seek: true, smart: true, turn: 6, cone: 1.5, range: 680,
      drift: 26, driftRate: 6,
    },
    volley: {
      kind: 'lock', name: 'Volley missiles', short: 'VOLLEY', tag: 'Paint targets, let go to fire', tier: 3, spr: 'pVolley',
      desc: "Hold the trigger and the seeker sweeps the sky ahead, painting up to four aircraft, one every fifth of a second. Anything one missile won't kill gets a second lock. Let go and a missile leaves for every lock, agile enough to run down almost anything. Tap it with nothing painted and one missile goes looking on its own. Aircraft only.",
      quip: "Hold, let it paint them, let go. The missiles already know who they're for before they leave the rail.",
      shopQuip: "Volley rails are on. Hold the trigger and listen for the chirps, then let go.",
      ammo: 16, locks: 4, paint: 0.2, paintCone: 42 * DEG, reach: 640, refire: 0.07, dmg: 72, splash: 30, splashDmg: 14, blast: 20,
      speed0: 160, accel: 1700, maxSpeed: 720, ignite: 0.08, seek: true, smart: true, turn: 5, cone: 1.4, range: 700,
      drift: 18, driftRate: 6,
    },
    arc: {
      kind: 'arc', name: 'Arc projector', short: 'ARC', tag: 'Chain lightning, recharges', tier: 4,
      desc: 'Throws a bolt of lightning at the nearest aircraft or missile ahead, which then jumps to up to four more nearby. Holds three charges and makes a new one every 4 seconds, so it never runs dry for long. Aircraft and missiles only.',
      quip: "Capacitor bank off a coastal radar, wound into the pods. Don't touch the pods. I mean it.",
      ammo: 3, recharge: 4, refire: 0.35, dmg: 40, chainDmg: 30, chains: 4, reach: 430, cone: 45 * DEG, jump: 170,
      empty: 'CHARGING',
    },
    // a carrier that flies straight, then breaks into `subs` smart seekers
    // (each `dmg`) once aircraft come within `splitAt` of its nose, or after `splitT`
    split: {
      kind: 'split', name: 'Splitter missiles', short: 'SPLITTER', tag: 'Each one breaks into five seekers', tier: 4, stores: 'each', spr: 'pSplit',
      desc: "A heavy carrier missile that flies straight ahead. As soon as aircraft come within reach of its nose, or once it has flown a short way, it breaks open into five small seekers that fan out and share their targets, so a whole formation gets one each, and each one's blast catches anything close by. Twelve carriers. Aircraft only.",
      quip: "One goes out, five come down on them. Point it at the crowd, not the straggler.",
      shopQuip: "Splitters are on the rails. Point at the pack and let the little ones sort out who gets what.",
      ammo: 12, refire: 0.45, subs: 5, dmg: 45, splash: 30, splashDmg: 14, blast: 14, splitAt: 240, splitT: 1.0,
      speed0: 200, accel: 1400, maxSpeed: 620, ignite: 0.06, drift: 12, driftRate: 7,
      sub: { speed0: 300, accel: 1600, maxSpeed: 700, turn: 6, cone: Math.PI, range: 600 },   // (they'll turn round for a target behind them)
    },
    drones: {
      kind: 'drones', name: 'Hunter drones', short: 'DRONES', tag: 'Two gun drones fly with you', tier: 5,
      desc: 'Launches a pair of small gun drones that fly off your wingtips for 16 seconds. They pick their own targets, aircraft and incoming missiles first, and shoot them down. Three launches, and the rack readies another every 75 seconds.',
      quip: "They fly themselves. Better than some pilots I've patched up. Bring them home if you can.",
      ammo: 3, recharge: 75, refire: 1, life: 16, rate: 0.1, dmg: 2.4, cone: 40 * DEG, range: 520,
      empty: 'NO DRONES',
    },
    // a slow orb: `hitDmg` to each aircraft it touches, `dps` while it's inside,
    // enemy shots it touches are swallowed, `burstDmg` in `burstR` at the end
    plasma: {
      kind: 'plasma', name: 'Plasma projector', short: 'PLASMA', tag: 'A slow orb that burns through them', tier: 5,
      desc: "Throws a ball of plasma straight ahead. It drifts up the screen slowly, burning every aircraft it passes through and swallowing every enemy shell and missile it touches, then bursts at the end of its run. Holds three charges and makes a new one every 3.5 seconds. Aircraft only: it passes over the ground.",
      quip: "Dr. Sand calls it a confined plasmoid. I call it the sun on a string. Don't fly into your own.",
      shopQuip: "Projector's wired. Throw one ahead of you and hide behind it if you have to.",
      ammo: 3, recharge: 3.5, refire: 0.5, speed: 230, r: 28, life: 2.6, hitDmg: 40, dps: 340, burstR: 80, burstDmg: 70,
      empty: 'CHARGING',
    },
  },
  special: {
    bomblets: {
      kind: 'stick', name: 'Bomblets', short: 'BOMBLETS', tag: 'A line of small blasts',
      desc: 'Drops a stick of ten small bombs that land in a long line ahead of you and go off one after another, covering most of the screen. Ground targets only.',
      quip: 'Ten little ones per stick. They walk up the road in a line. Lovely on a convoy.',
      ammo: 6, cooldown: 0.9, count: 10, stagger: 0.045, near: 90, step: 52, fall: 0.5, radius: 45, dmg: 30, blast: 24,
    },
    rockets: {
      kind: 'rockets', name: 'Rocket pods', short: 'ROCKETS', tag: 'Straight-ahead ground rockets',
      desc: 'Each press ripples four unguided rockets straight ahead from the pods. They fly under aircraft and hit the first ground target in their path, or the ground at the end of their range. Six salvos.',
      quip: "Dumbfires for the mud. Line up the nose and walk them in.",
      ammo: 6, cooldown: 0.4, count: 4, stagger: 0.06, dmg: 40, splash: 30, splashDmg: 14, blast: 16, range: 500,
      speed0: 300, accel: 2600, maxSpeed: 1000,
    },
    bombs: {
      kind: 'bomb', name: 'Unguided bombs', short: 'BOMBS', tag: 'Four heavy bombs', spr: 'ironBomb',
      desc: 'Four heavy free-fall bombs. Each lands a short way ahead and flattens most things on the ground in a wide radius. Ground targets only.',
      quip: "Plain iron, nothing clever. Drop it on something and that something stops being a problem.",
      ammo: 4, cooldown: 1.2, ahead: 250, fall: 1.25, radius: 160, dmg: 100, blast: 70, crater: 50,
    },
    jdam: {
      kind: 'jdam', name: 'JDAM', short: 'JDAM', tag: 'Guided bombs, wide turns', stores: 'each',
      desc: 'Guided glide bombs. Each locks onto the nearest ground target ahead of it and steers for it, but it turns wide, so the target needs to be mostly in front of you. Hits hard enough to kill a heavy tank. Eight a sortie.',
      quip: "Bolt a brain and some fins on a bomb and it finds its own way down. Eight of them, so save them for the big stuff.",
      ammo: 8, cooldown: 0.35, dmg: 120, radius: 40, blast: 30,
      speed0: 140, accel: 600, maxSpeed: 420, turn: 1.8, cone: 0.9, range: 560, life: 1.6,
    },
    napalm: {
      kind: 'napalm', name: 'Napalm', short: 'NAPALM', tag: 'Lays a strip of fire', tier: 3, spr: 'napalmCan',
      desc: 'A tumbling canister of jellied fuel. It lands a short way ahead and splashes into a long strip of fire along your flight path. Anything on the ground in the strip burns for as long as the fire does, 4 seconds. Six canisters. Ground targets only.',
      quip: "Jellied fuel in a thin can. Lay it down a road and watch the convoy try to drive out of it.",
      shopQuip: "Napalm's racked. Lay it along the road, not across it. Stand well back from the smell.",
      ammo: 6, cooldown: 0.8, ahead: 210, fall: 0.6, len: 260, wid: 30, burn: 4, dps: 50,
    },
    moab: {
      kind: 'bomb', moab: true, name: 'MOAB', short: 'MOAB', tag: 'Flattens most of the screen', spr: 'moabBomb',
      desc: 'A single massive bomb. It lands ahead of you and destroys everything on the ground across most of the screen. Three on the rack. Ground targets only; bosses and their guns take only a fraction of the blast.',
      quip: "Three on the rack. Whatever's under it when it lands has a very bad day. So does everything near it.",
      ammo: 3, cooldown: 2.0, ahead: 270, fall: 1.4, radius: 240, dmg: 250, bossDmg: 60, blast: 110, crater: 95,
    },
    hammer: {
      kind: 'smart', name: 'Hammerfall', short: 'HAMMER', tag: 'Smart bomblets find targets', tier: 4, spr: 'canister',
      desc: 'A canister that bursts over the target area and releases eight guided bomblets. Each one picks its own ground target, and no two waste themselves on something one can kill. Four canisters. Bosses and their guns take reduced damage.',
      quip: "Eight little brains in one can. Drop it near a mess of targets and let them argue it out.",
      ammo: 4, cooldown: 1.2, ahead: 220, fall: 0.6, subs: 8, reach: 280, dmg: 60, bossDmg: 30, radius: 22, blast: 18,
    },
    // a cutting beam swept across the whole width of the ground `ahead` of the
    // jet in `sweep` seconds: `dmg` to everything on the line, once each
    scythe: {
      kind: 'scythe', name: 'Scythe beam', short: 'SCYTHE', tag: 'Sweeps a beam across the ground ahead', tier: 4,
      desc: "A belly emitter from the Aurora files. Each press sweeps a cutting beam across the whole width of the ground ahead of you, from one side to the other, burning everything on the line. Holds two charges and makes a new one every 8 seconds. Ground targets only; bosses and their guns take reduced damage.",
      quip: "Dr. Sand says it's their lance turned on its side and pointed at the dirt. Works for me.",
      shopQuip: "Scythe's wired in under the belly. One press and the whole row ahead of you goes.",
      ammo: 2, recharge: 8, cooldown: 0.7, ahead: 230, sweep: 0.45, wid: 16, dmg: 110, bossDmg: 45,
      empty: 'CHARGING',
    },
    emp: {
      kind: 'emp', name: 'EMP burst', short: 'EMP', tag: 'Fries every shot on screen', tier: 5,
      desc: 'A pulse that shorts out everything on screen. Every enemy shell and missile in the air fizzles, and for 3.5 seconds nothing they fire gets anywhere. Every enemy on screen, air and ground, takes a jolt of damage as well. Three a sortie.',
      quip: "Panic button. Press it when the sky's more bullets than air.",
      ammo: 3, cooldown: 3, dmg: 30, bossDmg: 80, stun: 3.5, empty: 'NO EMP',
    },
    // `planes` bombers in line abreast sweep up the screen `delay` seconds after
    // the call, each dropping a bomb every `step` (radius, dmg, bossDmg each)
    strike: {
      kind: 'strike', name: 'Air strike', short: 'AIRSTRIKE', tag: 'Calls in a bomber flight', tier: 5,
      desc: "A radio call to the Republic's heavy bomber wing. A couple of seconds after you call, four bombers sweep up the screen behind you in line abreast and carpet the ground across its whole width. Two calls a sortie. Ground targets only; bosses and their guns take only a fraction of it.",
      quip: "Cost me a case of brandy and a favour at the bomber wing. Call it in and keep your head down.",
      shopQuip: "The bomber wing has your callsign. Call it and they'll come, twice a sortie.",
      ammo: 2, cooldown: 6, delay: 1.6, planes: 4, speed: 520, step: 64, radius: 62, dmg: 120, bossDmg: 5, blast: 34,
      empty: 'NO STRIKES',
    },
  },
};
const SLOTS = ['gun', 'main', 'special'];
const RACKS = {
  gun: { title: 'Guns', keys: 'Hold Space, Z, J or left click' },
  main: { title: 'Main weapon', keys: 'Hold X, K or right click' },
  special: { title: 'Special weapon', keys: 'Press C, L or middle click' },
};
const DEFAULT_LOADOUT = { gun: 'single', main: 'dumbfire', special: 'bomblets' };

// The campaign and freeplay keep separate loadouts. In the campaign a weapon
// that isn't bought yet falls back to the default for its rack.
// The virtual hangar (the simulator) has a third, trial loadout of its own.
const Loadout = {
  field(mode = Mode.lo()) { return mode === 'freeplay' ? 'freeLoadout' : mode === 'virtual' ? 'virtLoadout' : 'loadout'; },
  allowed(slot, id, mode = Mode.lo()) {
    if (!WEAPONS[slot][id]) return false;
    return mode === 'freeplay' || (mode === 'virtual' ? Virtual.avail(id) : Progress.has(id));
  },
  // the racks, plus every system fitted (true/false), `ups` (upgrades
  // fitted) and `frame` (airframe tiers)
  get(mode = Mode.lo()) {
    const s = Store.load();
    const l = Object.assign({}, DEFAULT_LOADOUT, s[this.field(mode)] || {});
    for (const k of SLOTS) if (!this.allowed(k, l[k], mode)) l[k] = DEFAULT_LOADOUT[k];
    // systems aren't picked: once bought they're fitted unless switched off
    for (const id of Object.keys(SYSTEMS)) l[id] = systemFitted(id, mode);
    // so are upgrades; freeplay keeps its own set, toggled in the hangar
    if (mode === 'freeplay') { l.ups = (s.freeUps || []).slice(); l.frame = Object.assign({}, s.freeFrame); }
    else if (mode === 'virtual') { l.ups = Virtual.ups(); l.frame = Virtual.frame(); }
    else { const c = Progress.get(); l.ups = c.ups.filter(id => !c.off.includes(id)); l.frame = Upgrades.campaignFrame(c); }
    return l;
  },
  set(slot, id, mode = Mode.lo()) {
    if (!this.allowed(slot, id, mode)) return;
    const s = Store.load(), l = this.get(mode), keep = {};
    for (const k of SLOTS) keep[k] = l[k];
    s[this.field(mode)] = Object.assign(keep, { [slot]: id });
    Store.save(s);
  },
  systems(l) { return Object.keys(SYSTEMS).filter(id => l[id]); },
  summary(l = this.get()) {
    return SLOTS.map(k => WEAPONS[k][l[k]].name).concat(this.systems(l).map(id => SYSTEMS[id].name)).join(' · ');
  },
};

// Numbers for the hangar's stat bars: [label, 0..1, text]. Multiplied stats
// (upgrades, NG+) can leave float tails like 105.600000000001: any number
// with three or more decimals is rounded (whole above 10, else one place).
const tidyNum = s => String(s).replace(/\d+\.\d{3,}/g, m => { const v = +m; return String(Math.abs(v) >= 10 ? Math.round(v) : +v.toFixed(1)); });
function weaponStats(slot, w) {
  return weaponStatRows(slot, w).map(r => (r ? [r[0], r[1], tidyNum(r[2])] : r));
}
function weaponStatRows(slot, w) {
  if (slot === 'gun') {
    const rate = w.dtap ? w.dtap.period / 2 : w.rate;   // (double taps: the average)
    const n = w.barrels.length, rps = n / rate, dps = (w.dmg * n) / rate;
    const net = (w.heat / rate) - w.cool;
    return [
      ['Damage per hit', w.dmg / 24, w.dmg.toFixed(1) + (n > 1 ? ` x${n}` : '')],
      ['Rate of fire', rps / 30, `${rps < 10 ? +rps.toFixed(1) : Math.round(rps)} rounds/s` + (w.spin ? ' once spun up' : '')],
      ['Firepower', dps / 90, `${Math.round(dps)} per second` + (w.rail ? ', every target in line' : w.trk && w.pierce ? ', two targets in line' : w.airburst ? ', and everything near it' : w.twin ? ', two guns on two targets' : w.fire ? `, and burns ${w.fire.dps} a second` : w.jolt ? ', and jolts guns silent' : '')],
      ['Heat', net / 16, net <= 0.2 ? 'Never overheats' : `Overheats after ${Math.round(100 / net)}s of nonstop fire`],
      w.spin ? ['Spin-up', 1 - w.spin, `${w.spin}s to full speed`]
        : w.homing ? ['Guidance', w.seekTurn / 3.6, w.seekTurn > 3 ? 'Rounds curve hard onto targets' : 'Rounds curve onto targets, wide turns']
        : w.trk ? ['Tracking', w.slew / 6, `Swings up to ${Math.round(w.track / DEG)}° either side; instant hit${w.dtap ? '; double taps' : ''}`]
        : w.airburst ? ['Burst', w.airburst.r / 85, `Bursts within ${Math.round(w.airburst.fuse)} of a target, ${Math.round(w.airburst.r * 2)} across`]
        : ['Shell speed', w.beam || w.rail ? 1 : w.speed / 1000, w.rail ? 'Instant, goes through targets' : w.beam ? 'Instant' : w.speed >= 900 ? 'Fast' : 'Slower'],
    ];
  }
  if (slot === 'main') {
    switch (w.kind) {
      case 'flak': return [
        ['Burst', w.dmg / 70, `${w.dmg} to everything nearby`],
        ['Burst size', w.radius / 80, 'Wide'],
        ['Ammo', w.ammo / 64, `${w.ammo} shells`],
        ['Fuse', 0.6, 'Bursts near aircraft and missiles'],
      ];
      case 'micro': return [
        ['Warhead', w.dmg / 70, `${w.dmg}: one fighter each`],
        ['Ammo', w.ammo / 64, `${w.ammo} missiles, fired ${w.salvo === 3 ? 'three' : 'two'} at a time`],
        ['Speed', w.maxSpeed / 1000, 'Medium, very agile'],
        ['Guidance', 1, 'Smart: pairs split targets'],
      ];
      case 'arc': return [
        ['Damage', w.dmg / 70, `${w.dmg}, then ${w.chainDmg} per jump`],
        ['Targets', (w.chains + 1) / 6, `Up to ${w.chains + 1} per bolt`],
        ['Charges', 0.5, `${w.ammo}, one more every ${w.recharge}s`],
        ['Guidance', 1, 'Instant, jumps between targets'],
      ];
      case 'lock': return [
        ['Warhead', w.dmg / 70, `${w.dmg} + blast`],
        ['Ammo', w.ammo / 64, `${w.ammo} missiles`],
        ['Locks', w.locks / 6, `Paints up to ${w.locks} at a time`],
        ['Guidance', 1, 'Locked before launch, very agile'],
      ].concat(w.shrapnel ? [['Shrapnel', w.shrapDmg / 30, `${w.shrapDmg} to aircraft in a wide area`]] : []);
      case 'split': return [
        ['Warheads', (w.subs * w.dmg) / 210, `${w.subs} seekers x ${Math.round(w.dmg)}`],
        ['Ammo', w.ammo / 64, `${w.ammo} carriers`],
        ['Speed', w.maxSpeed / 1000, 'Medium; the seekers are agile'],
        ['Guidance', 1, 'Splits near aircraft; seekers share targets'],
      ];
      case 'plasma': return [
        ['Burn', w.dps / 400, `${w.hitDmg} on contact, then ${Math.round(w.dps)} a second inside it`],
        ['Burst', w.burstDmg / 70, `${w.burstDmg} at the end of its run`],
        ['Charges', w.ammo / 6, `${w.ammo}, one more every ${w.recharge}s`],
        ['Shield', 1, 'Swallows enemy shots it touches'],
      ];
      case 'drones': return [
        ['Firepower', ((w.count || 2) * w.dmg / w.rate) / 90, `${Math.round((w.count || 2) * w.dmg / w.rate)} per second, ${w.count === 3 ? 'three drones' : 'both drones'}`],
        ['Ammo', w.ammo / 6, `${w.ammo} launches of ${w.life}s, one more every ${w.recharge}s`],
        ['Guidance', 1, 'Pick their own targets'],
        ['Defence', 0.8, 'Shoot down incoming missiles'],
      ];
    }
    return [
      ['Warhead', w.dmg / 70, `${w.dmg} + blast`],
      ['Ammo', w.ammo / 64, `${w.ammo} missiles`],
      ['Speed', w.maxSpeed / 1000, w.maxSpeed >= 900 ? 'Very fast' : 'Medium'],
      ['Guidance', w.seek ? 0.5 : 0, w.seek ? 'Heat-seeking, wide turns' : w.fan ? 'None, fans out to the sides' : 'None'],
    ];
  }
  switch (w.kind) {
    case 'rockets': return [
      ['Damage', w.dmg / 120, `${w.dmg} x${w.count} per salvo`],
      ['Ammo', w.ammo / 10, `${w.ammo} salvos of ${w.count}`],
      ['Range', w.range / 600, 'Most of the screen'],
      ['Guidance', 0, 'None: hits the first target in line'],
    ];
    case 'jdam': return [
      ['Damage', w.dmg / 250, `${w.dmg}`],
      ['Blast radius', w.radius / 240, 'Small'],
      ['Ammo', w.ammo / 10, w.pair ? `${w.ammo} pairs` : `${w.ammo} bombs`],
      ['Guidance', 0.5, 'Locks on ground targets, wide turns'],
    ];
    case 'smart': return [
      ['Damage', w.dmg / 120, `${w.dmg} x${w.subs} bomblets`],
      ['Spread', w.reach / 300, 'Most of the area ahead'],
      ['Ammo', w.ammo / 10, `${w.ammo} canisters`],
      ['Guidance', 1, 'Each bomblet picks its own target'],
    ];
    case 'napalm': return [
      ['Burn', (w.dps * w.burn) / 250, `${w.dps} a second for ${w.burn}s`],
      ['Fire strip', w.len / 300, 'Long and narrow, along your path'],
      ['Ammo', w.ammo / 10, `${w.ammo} canisters`],
      ['Guidance', 0, 'None: lands ahead of you'],
    ];
    case 'scythe': return [
      ['Damage', w.dmg / 250, `${w.dmg} to everything on the line` + (w.twice ? ', twice' : '')],
      ['Reach', 1, 'The full width of the screen'],
      ['Charges', w.ammo / 6, `${w.ammo}, one more every ${w.recharge}s`],
      ['Guidance', 0, 'None: a line across the ground ahead'],
    ];
    case 'strike': return [
      ['Damage', w.dmg / 250, `${Math.round(w.dmg)} a bomb, about ${w.planes * 11} bombs`],
      ['Coverage', 1, 'The whole screen'],
      ['Ammo', w.ammo / 10, `${w.ammo} calls` + (w.recharge ? `, one more every ${w.recharge}s` : '')],
      ['Delay', 0.4, `Arrives ${w.delay}s after the call`],
    ];
    case 'emp': return [
      ['Damage', w.dmg / 120, `${w.dmg} to everything on screen`],
      ['Shield', w.stun / 5, `Enemy fire fizzles for ${w.stun}s`],
      ['Ammo', w.ammo / 10, `${w.ammo} bursts` + (w.recharge ? `, one more every ${w.recharge}s` : '')],
    ];
  }
  return [
    ['Blast damage', w.dmg / 250, w.count ? `${w.dmg} x${w.count}` : String(w.dmg)],
    ['Blast radius', w.radius / 240, w.radius >= 200 ? 'Most of the screen' : w.radius >= 100 ? 'Huge' : 'Medium'],
    ['Ammo', w.ammo / 10, w.count ? `${w.ammo} sticks of ${w.count}` : `${w.ammo} bombs`],
  ].concat(w.shock ? [['Shockwave', 1, `Wipes enemy shots in the blast, ${w.shockAir || 0} to aircraft`]] : []);
}

// ============================== FIRING =====================================

// The jet's weapons and systems for this sortie, upgrades applied.
function armPlayer(p, l) {
  p.loadout = l;
  p.gun = weaponDef('gun', l.gun, l);
  p.heat = 0; p.overheat = false; p.coolT = 9; p.gunAng = 0; p.gunWant = 0; p.tap = false; p.autoTarget = null; p.autoMem = null; p.steamT = 0; p.spin = 0;
  p.gunAng2 = 0; p.gunWant2 = 0; p.autoTarget2 = null; p.autoMem2 = null;   // (the NG+ twin auto-gun's second gun)
  const m = weaponDef('main', l.main, l), s = weaponDef('special', l.special, l);
  p.main = { def: m, ammo: m.ammo, cd: 0, side: 1, clicked: false, rc: 0, drones: null, locks: [], paintT: 0, held: 0 };
  p.special = { def: s, ammo: s.ammo, cd: 0, side: 1, rc: 0 };
  p.sys = {};
  for (const id of Object.keys(SYSTEMS)) if (l[id]) p.sys[id] = systemDef(id, l);
  p.flares = l.flares ? { n: p.sys.flares.count, max: p.sys.flares.count, cd: 0, t: 0 } : null;
  // fire suppression: an airframe tier (its cap: 25 or 40% of your armor)
  const fsCap = frameVal(l.frame, 'firesup');
  p.firesup = fsCap ? { on: false, puffT: 0, cap: fsCap, rate: 1, delay: firesupDelay(fsCap) } : null;
  p.pdl = l.pdl ? { cd: 0 } : null;
  p.ecm = l.ecm ? p.sys.ecm : null;
  p.lastHit = -99;
}

function updateWeapons(p, dt) {
  const g = p.gun;
  if (g.track) aimAutoGun(p, dt);

  // gun: one shot per frame at most; heat drains all the time, faster once
  // the trigger has been off for a moment, fastest while locked out
  p.fireCD -= dt; p.coolT += dt;
  let rate = g.rate;
  if (g.spin) {
    // the rotary winds up while the trigger's held and runs down over 0.7s after
    const want = Input.firing() && !p.overheat;
    p.spin = clamp(p.spin + (want ? dt / g.spin : -dt / 0.7), 0, 1);
    rate = 1 / lerp(1 / g.rate0, 1 / g.rate, p.spin);
  }
  // the railgun's secondary capacitor: slugs in pairs, the second right behind
  // the first, then the rest of the pair's cycle. Letting go between the two
  // gives up the second and still waits out the cycle.
  const T = g.dtap;
  if (Input.firing() && !p.overheat) {
    if (p.fireCD <= 0) {
      fireGun(p);
      const next = !T ? rate : p.tap ? T.period - T.gap : T.gap;
      if (T) p.tap = !p.tap;
      p.fireCD = Math.max(0, p.fireCD + next);
    }
  } else {
    if (p.tap) { p.tap = false; p.fireCD += T.period - T.gap; }
    if (p.fireCD < 0) p.fireCD = 0;
  }
  const boost = p.overheat ? 2.2 : p.coolT > 0.3 ? 1.8 : 1;
  p.heat = Math.max(0, p.heat - g.cool * boost * dt);
  if (p.overheat) {
    p.steamT -= dt;
    if (p.steamT <= 0) {
      p.steamT = 0.07;
      FX.add({ kind: 'smoke', spr: SPR.steam, x: p.x + rand(-4, 4), y: p.y - 34, vx: rand(-20, 20), vy: rand(-40, -10), size: 3, grow: 14, life: 0.6, alpha: 0.6, layer: 'high' });
    }
    if (p.heat <= OVERHEAT_RESUME) { p.overheat = false; Sfx.ui(); }
  }

  // main weapon: held fire
  const m = p.main, md = m.def;
  m.cd -= dt;
  if (md.recharge && m.ammo < md.ammo) {
    m.rc += dt;
    if (m.rc >= md.recharge) { m.rc = 0; m.ammo++; }
  } else m.rc = 0;
  if (m.drones) updateDrones(p, dt);
  if (md.kind === 'lock') updateVolley(p, m, dt);
  else if (Input.mainHeld()) {
    if (m.cd <= 0) {
      if (m.ammo > 0) viaRack('main', () => fireMain(p, m));
      else if (!m.clicked) {
        m.clicked = true; Sfx.empty();
        scorePop(p.x, p.y - 44, md.empty || 'NO MISSILES', PC.ash);
      }
    }
  } else m.clicked = false;

  // special weapon: one drop per press (the scythe recharges like the arc)
  const s = p.special;
  s.cd -= dt;
  if (s.def.recharge && s.ammo < s.def.ammo) {
    s.rc += dt;
    if (s.rc >= s.def.recharge) { s.rc = 0; s.ammo++; }
  } else s.rc = 0;
  if (Input.takeSpecial()) {
    if (s.ammo <= 0) { Sfx.empty(); scorePop(p.x, p.y - 44, s.def.empty || 'NO BOMBS', PC.ash); }
    else if (s.cd <= 0) { s.ammo--; s.cd = s.def.cooldown; viaRack('special', () => dropSpecial(p, s)); }
  }

  updateSystems(p, dt);
}

// ============================== SYSTEMS ====================================

function updateSystems(p, dt) {
  // flares: one string per press, then a moment in which guided missiles
  // coming for you or your wingman are pulled off
  const f = p.flares;
  if (f) {
    f.cd -= dt;
    if (f.t > 0) { f.t -= dt; decoyMissiles(p); }
  }
  if (Input.takeFlare()) {
    if (!f) { if (!Game.flags.noFlares) { Game.flags.noFlares = true; scorePop(p.x, p.y - 44, 'NO FLARE DISPENSER', PC.ash); } }
    else if (f.n <= 0) { Sfx.empty(); scorePop(p.x, p.y - 44, 'NO FLARES', PC.ash); }
    else if (f.cd <= 0) popFlares(p);
  } else if (f && p.sys.flares.auto && f.n > 0 && f.cd <= 0 && f.t <= 0 && missileClosing(p, AUTO_FLARE_RANGE)) {
    // auto-dispense: a flare by itself when a guided missile gets close
    popFlares(p);
  }

  // fire suppression: a few seconds after the last hit, armor below the cap
  // creeps back up to it (and no further)
  const fs = p.firesup;
  if (fs) {
    const S = fs, cap = p.maxArmor * S.cap / 100;
    fs.on = p.armor < cap && Game.t - p.lastHit > S.delay && Game.state === 'play';
    if (fs.on) {
      p.armor = Math.min(cap, p.armor + S.rate * dt);
      fs.puffT -= dt;
      if (fs.puffT <= 0) {
        fs.puffT = 0.12;
        FX.add({ kind: 'smoke', spr: SPR.steam, x: p.x - 10 + rand(-3, 3), y: p.y + 6, vx: rand(-30, 30), vy: rand(10, 50), size: 2.5, grow: 12, life: 0.5, alpha: 0.55, layer: 'high' });
      }
      if (!fs.was) callout('suppress');
    }
    fs.was = fs.on;
  }

  // point-defence laser: snaps at the nearest guided missile closing on you
  const pd = p.pdl;
  if (pd) {
    pd.cd -= dt;
    if (pd.cd <= 0) {
      const S = p.sys.pdl;
      let best = null, bd = S.reach * S.reach;
      for (const b of Game.eBullets) {
        if (!b.missile || b.dead || b.strike || b.noHit) continue;
        const q = dist2(b.x, b.y, p.x, p.y);
        if (q < bd) { bd = q; best = b; }
      }
      if (best) {
        pd.cd = S.reload;
        Game.zaps.push({ kind: 'pd', pts: [[p.x, p.y + 12], [best.x, best.y]], t: 0, life: 0.09 });
        killEnemyMissile(best);
        Sfx.pd();
      }
    }
  }
}

// ============================== FLARES =====================================

const FLARE_WINDOW = 1.1, FLARE_RANGE = 360, FLARE_CD = 0.8, AUTO_FLARE_RANGE = 130;

// a guided missile within `r` of you or your wingman, still coming
function missileClosing(p, r) {
  const w = Game.wing;
  return Game.eBullets.some(b => {
    if (!b.missile || b.dead || b.strike || b.noHit || b.decoy) return false;
    const tw = b.target && b.target === w;
    return dist2(b.x, b.y, tw ? w.x : p.x, tw ? w.y : p.y) < r * r;
  });
}

function popFlares(p) {
  const f = p.flares;
  f.n--; f.cd = FLARE_CD; f.t = FLARE_WINDOW;
  for (let k = 0; k < 14; k++) {
    const side = k % 2 ? 1 : -1, sp = rand(80, 210), a = Math.PI + side * rand(0.35, 1.5);
    FX.add({ kind: 'glow', spr: k % 3 ? SPR.glowW : SPR.glowY, x: p.x + side * 6, y: p.y + 24, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp + 30, drag: 1.4, size: rand(6, 10), life: rand(0.9, 1.4), alpha: 1, layer: 'high' });
  }
  Game.stats.flares = (Game.stats.flares || 0) + 1;
  Sfx.flare();
  decoyMissiles(p);
}

// Guided missiles near you or your wingman lose their lock, veer off and burst
// harmlessly in the flare cloud. Marked strike missiles chasing ground units
// aren't fooled: you have to shoot those down.
function decoyMissiles(p) {
  const w = Game.wing;
  for (const b of Game.eBullets) {
    if (!b.missile || b.dead || b.decoy || b.strike) continue;
    const tw = b.target && b.target === w;
    const tx = tw ? w.x : p.x, ty = tw ? w.y : p.y;
    if (dist2(b.x, b.y, tx, ty) > FLARE_RANGE * FLARE_RANGE) continue;
    const side = b.x < tx ? -1 : 1;
    b.decoy = { x: tx + side * rand(140, 220), y: ty + rand(-40, 60) };
    b.noHit = true;
    b.life = Math.min(b.life, rand(0.45, 0.9));
    Game.stats.decoys = (Game.stats.decoys || 0) + 1;
    if (!Game.flags.decoyPop || Game.t - Game.flags.decoyPop > 1.5) { Game.flags.decoyPop = Game.t; scorePop(tx, ty - 52, 'DECOYED', PC.amber); }
  }
}

// an enemy missile shot down by something other than a gun round
function killEnemyMissile(m, pay = true) {
  if (m.dead) return;
  m.dead = true;
  explosion(m.x, m.y, 14);
  if (pay) Game.reward(m.x, m.y, 50, 5);
}

// ============================== GUNS =======================================

function fireGun(p) {
  const g = p.gun, G = Game;
  if (g.beam) firePulse(p, g);
  else if (g.rail) fireRail(p, g);
  else if (g.trk) fireTracker(p, g);
  else {
    const a0 = g.track ? p.gunAng : 0;
    // a turret gun fires from its barrel's muzzle, wherever it's swung to
    const T = gunTurret(g), m = T ? turretMuzzle(p, T) : null;
    for (let bi = 0; bi < g.barrels.length; bi++) {
      const ox0 = g.barrels[bi];
      // the NG+ twin auto-gun: the second gun has its own aim and muzzle
      const aT = g.twin && bi ? p.gunAng2 || 0 : a0, mT = g.twin ? turretMuzzle(p, T, aT) : m;
      // the rotary's barrels come round past the muzzle, scattering a little
      const ox = g.spread ? ox0 + rand(-1.5, 1.5) : ox0;
      // converged mounts: the barrels toe in so both streams meet ahead
      const a = aT + (g.converge ? -ox / g.converge : 0) + (g.spread ? rand(-g.spread, g.spread) : 0);
      const b = { x: mT ? mT.x + ox : p.x + ox, y: mT ? mT.y : p.y - 34, vx: Math.sin(a) * g.speed, vy: -Math.cos(a) * g.speed, rot: a, dmg: g.dmg, spr: g.shell ? SPR.shell : g.homing ? SPR.smartRound : g.airburst ? SPR.burstShell : SPR.tracer, pierce: g.pierce || 0 };
      if (g.homing) Object.assign(b, { age: 0, spd: g.speed, lock: null, seek: { delay: g.seekDelay, turn: g.seekTurn, cone: g.seekCone, max: g.seekMax } });
      if (g.airburst) b.burst = g.airburst;
      if (g.fire) b.fire = g.fire;   // (NG+ incendiaries: ngpIgnite on a hit)
      G.pBullets.push(b);
    }
    G.stats.shots += g.barrels.length;
    if (g.shell) Sfx.heavy(); else Sfx.gun();
  }
  p.muzzle = g.shell || g.rail || g.trk ? 0.07 : 0.04;
  p.heat += g.heat; p.coolT = 0;
  if (p.heat >= 100) {
    p.heat = 100; p.overheat = true; p.steamT = 0;
    Sfx.overheat();
    scorePop(p.x, p.y - 48, 'OVERHEAT', PC.redHi);
    callout('heat');
  }
}

// ---- airburst shells ----
// The fuse: a shell bursts the moment it passes close to an aircraft or a
// missile (a direct hit bursts it too: Game.collide).
// The fuse: the first thing a shell comes within reach of (an aircraft, a
// missile or a ground target), it locks onto, then it waits for its closest
// pass to that (the gap starting to open again) and bursts there, so the
// burst lands right beside the target and catches the pack round it, not on
// the fuse's outer edge. Right on top of anything, or if what it locked onto
// dies first, it goes at once. Ground targets count from their edge, and
// only ones a burst can hurt (not armored, not sinking, not a wreck).
const abGround = o => !o.dead && o.active && o.sinking === undefined && !o.armored && !deckArmored(o) && o.vstate !== 'wreck' && o.sy > 0 && o.sy < H;
const abGroundGap = (o, x, y) => o.def.rect
  ? Math.hypot(Math.max(0, Math.abs(x - o.sx) - o.def.rect[0]), Math.max(0, Math.abs(y - o.sy) - o.def.rect[1]))
  : Math.max(0, Math.hypot(x - o.sx, y - o.sy) - o.def.r);
function airburstFuse(b) {
  const f = b.burst.fuse;
  const live = o => o.ground ? abGround(o.ground)
    : !o.dead && (o.missile || (o.y >= -10 && !(o.def.stealth && !(o.reveal > 0.3)) && !(o.def.bossAir && (!Game.bossOn || o.invuln))));
  // how near, as a fraction of the fuse's reach for it (under 1: in reach)
  const near = o => o.ground ? abGroundGap(o.ground, b.x, b.y) / f
    : Math.sqrt(dist2(b.x, b.y, o.x, o.y)) / (o.missile ? f + 6 : o.def.r * 0.6 + f);
  if (b.fzE) {
    const o = b.fzE;
    if (!live(o)) return true;
    const m = near(o);
    if (m < 0.3 || m > b.fz) return true;
    b.fz = m;
    return false;
  }
  let best = null, bm = 1;
  const consider = o => { if (!live(o)) return; const m = near(o); if (m < bm) { bm = m; best = o; } };
  for (const e of Game.air) consider(e);
  for (const ms of Game.eBullets) if (ms.missile) consider(ms);
  for (const g of Game.ground) if (abGround(g)) consider({ ground: g });
  if (!best) return false;
  if (bm < 0.3) return true;
  b.fzE = best; b.fz = bm;
  return false;
}
// a mark on whatever a burst catches, so the splash shows: a spark and a flash
function splashMark(x, y) {
  FX.add({ kind: 'glow', spr: SPR.glowY, x, y, size: 12, life: 0.1, alpha: 0.9, layer: 'high' });
  for (let k = 0; k < 3; k++) {
    const a = rand(0, TAU), sp = rand(90, 180);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 6, life: rand(0.1, 0.18), size: 1.2, color: PC.amber, layer: 'high' });
  }
}
// The burst: the shell's damage to everything within r, in the air and on the
// ground, except what it hit directly (`skip`), which already took the shell.
// A boss with parts (impl.blast) takes it on whatever parts are in reach.
function airburstAt(x, y, b, skip) {
  const G = Game, r = b.burst.r, dmg = b.dmg;
  let any = false;
  for (const e of G.air) {
    if (e.dead || e === skip || e.y < -30) continue;
    if (dist2(x, y, e.x, e.y) < (r + e.def.r * 0.6) ** 2) { damageAir(e, dmg); any = true; splashMark(e.x, e.y); }
  }
  for (const m of G.eBullets) if (m.missile && !m.dead && m !== skip && dist2(x, y, m.x, m.y) < r * r) { killEnemyMissile(m); any = true; }
  for (const o of G.ground) {
    if (o === skip || o.dead || !o.active || o.sinking !== undefined || o.armored || deckArmored(o) || o.sy < -30 || o.sy > H + 30) continue;
    const dd = o.def.rect ? Math.hypot(Math.max(0, Math.abs(x - o.sx) - o.def.rect[0]), Math.max(0, Math.abs(y - o.sy) - o.def.rect[1]))
      : Math.max(0, Math.hypot(x - o.sx, y - o.sy) - o.def.r);
    if (dd < r) { damageGround(o, dmg); any = true; splashMark(o.sx, o.sy); }
  }
  const bo = G.boss;
  if (bo && bo !== skip && G.bossOn && bo.impl && bo.impl.blast) bo.impl.blast(bo, x, y, r, dmg);
  // the burst, drawn the size it hits: a white flash, an orange fireball, a
  // shock ring out to its reach, fragments flying to the edge, a flak puff
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: 16, grow: 140, life: 0.08, alpha: 1, layer: 'high' });
  FX.add({ kind: 'glow', spr: SPR.glowO, x, y, size: r * 0.6, grow: r * 3, life: 0.16, alpha: 0.85, layer: 'high' });
  FX.add({ kind: 'ring', x, y, size: r * 0.4, grow: r * 3.2, life: 0.2, alpha: 0.95, layer: 'high', color: PC.amber });
  for (let k = 0; k < 10; k++) {
    const a = k * TAU / 10 + rand(-0.25, 0.25), sp = r * rand(7.5, 10);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 6, life: rand(0.14, 0.22), size: 1.5, color: k % 2 ? PC.amber : PC.hot, layer: 'high' });
  }
  FX.add({ kind: 'smoke', x, y, vx: rand(-8, 8), vy: rand(-8, 8), size: r * rand(0.2, 0.26), grow: r * 0.4, life: rand(0.6, 0.9), alpha: 0.6, layer: 'high' });
  return any;
}

// The laser hits whatever is first in line above the nose, the moment it fires.
function firePulse(p, g) {
  const G = Game, x = p.x, y0 = p.y - 36, targets = G.shotTargets();
  let y = y0, hit = false;
  for (; y > 0; y -= 5) {
    const h = G.shotHit(x, y, g.dmg, targets);
    if (h) { hit = true; if (g.jolt) ngpJolt(h, g.jolt); break; }   // (NG+: the jolt silences what it hit)
  }
  G.beams.push({ x, y0, y1: Math.max(0, y), t: 0, life: 0.045 });
  G.stats.shots++;
  if (hit) { G.stats.hits++; hitSpark(x, y, PC.blueHi); Sfx.hit(); }
  Sfx.laser();
}

// The rail slug goes through everything in its column, each thing once:
// aircraft, missiles, ground targets, and the boss (once).
function fireRail(p, g) {
  const G = Game, x = p.x, y0 = p.y - 40, targets = G.shotTargets(), done = new Set();
  let bossHit = false, any = false;
  const spark = y => { hitSpark(x, y, PC.blueHi); any = true; };
  for (let y = y0; y > -8; y -= 4) {
    const b = G.boss;
    if (b && !bossHit && hitBoss(b, x, y, g.dmg)) { bossHit = true; spark(y); }
    for (const e of G.air) {
      if (e.dead || done.has(e) || !airHit(e, x, y, 3)) continue;
      done.add(e); damageAir(e, g.dmg); spark(y);
    }
    for (const m of G.eBullets) {
      if (!m.missile || m.dead || dist2(x, y, m.x, m.y) >= 12 * 12) continue;
      killEnemyMissile(m);
    }
    for (const o of targets) {
      if (done.has(o) || !hitGround(o, x, y)) continue;
      done.add(o);
      if (o.armored) { Sfx.ping(); o.flash = 0.03; } else damageGround(o, g.dmg);
      spark(y);
    }
  }
  G.beams.push({ x, y0, y1: 0, t: 0, life: 0.16, rail: true });
  G.stats.shots++;
  if (any) { G.stats.hits++; Sfx.hit(); }
  Sfx.rail();
  G.shake(2);
}

// Things worth pointing at this frame. `seek`: a guided air-to-air weapon may
// chase it. `ground`: a ground target. `missile`: an enemy missile.
function buildAimList() {
  const G = Game, L = [];
  // (stealth aircraft only once something shows them: your sweep, a hit, their own fire)
  // (and a flying boss only once its fight has begun: until then nothing hurts it)
  for (const e of G.air) {
    if (e.dead || e.y <= -10 || e.y >= H || e.x <= -10 || e.x >= W + 10 || (e.def.stealth && !(e.reveal > 0.3))) continue;
    if (e.def.bossAir && (!G.bossOn || e.invuln)) continue;
    L.push({ ref: e, x: e.x, y: e.y, seek: true });
  }
  const b = G.bossOn ? G.boss : null;   // (nothing to lock on to before the fight begins)
  const n0 = L.length, onGround = !!(b && b.impl && b.impl.ground);
  if (b && b.impl) b.impl.aims(b, L);
  else if (b && b.state !== 'dying' && b.y > -60) {
    for (const t of b.turrets) if (t.alive) L.push({ ref: t, x: b.x + t.ox, y: b.y + t.oy, seek: true });
    L.push({ ref: b, x: b.x, y: b.y + 10, seek: true });
  }
  if (onGround || gbParts.size) groundBossAims(L, onGround ? n0 : L.length);
  for (const m of G.eBullets) if (m.missile && !m.dead) L.push({ ref: m, x: m.x, y: m.y, seek: false, missile: true });
  for (const o of G.ground) {
    if (!o.active || o.dead || o.sinking !== undefined || o.sy < 0 || o.sy > H) continue;
    if (deckArmored(o) || o.def.noAim) continue;   // armoured until her guns are gone (or a dome's skin)
    L.push({ ref: o, x: o.sx, y: o.sy, seek: false, ground: true });
  }
  return L;
}

// Auto-gun: swing toward the nearest target inside the cone, else back to centre.
// With radar lead it watches how the target moves and aims where it will be
// when the rounds get there.
// The NG+ twin auto-gun picks a second target for its second gun (anything
// but the first gun's), and the left gun takes whichever of the two is
// further left, so the barrels don't cross.
function aimAutoGun(p, dt) {
  const g = p.gun, sticky = g.trk || g.twin;
  const r1 = autoPick(p, g, dt, null, sticky && p.autoTarget ? p.autoTarget.ref : null);
  if (!g.twin) {
    p.autoMem = r1.mem;
    p.autoTarget = r1.best; p.gunWant = r1.best ? r1.a : 0;
    p.gunAng = turnToward(p.gunAng, p.gunWant, (g.slew || 6) * dt);
    return;
  }
  const r2 = autoPick(p, g, dt, r1.best ? r1.best.ref : null, p.autoTarget2 ? p.autoTarget2.ref : null);
  p.autoMem = r1.mem; p.autoMem2 = r2.mem;
  let A = r1, B = r2.best ? r2 : r1;
  if (r2.best && r2.a < r1.a) { A = r2; B = r1; }
  p.autoTarget = r1.best; p.autoTarget2 = r2.best;
  p.gunWant = A.best ? A.a : 0; p.gunWant2 = B.best ? B.a : 0;
  p.gunAng = turnToward(p.gunAng, p.gunWant, (g.slew || 6) * dt);
  p.gunAng2 = turnToward(p.gunAng2 || 0, p.gunWant2, (g.slew || 6) * dt);
}
// the nearest target inside the gun's swing (not `skip`); `held` (what it's
// already on) counts as nearer, so the turret doesn't flick between two.
// With radar lead it remembers how the target moves (mem, by target).
function autoPick(p, g, dt, skip, held) {
  const mx = p.x, my = p.y - 34;
  let best = null, bd = Infinity, ba = 0, raw = 0;
  for (const t of Game.aimList) {
    if (t.ref === skip || t.y > my - 8 || t.y < 4) continue;
    const a = headingOf(t.x - mx, t.y - my);
    if (Math.abs(a) > g.track) continue;
    const d0 = dist2(t.x, t.y, mx, my), d = d0 * (t.ref === held ? 0.45 : 1);
    if (d < bd) { bd = d; best = t; ba = a; raw = d0; }
  }
  if (!best || !g.lead) return { best, a: ba, mem: null };
  const M = [p.autoMem, p.autoMem2].find(q => q && q.ref === best.ref);
  if (M && dt > 0) {
    const k = 1 - Math.exp(-8 * dt);
    M.vx = lerp(M.vx, (best.x - M.x) / dt, k); M.vy = lerp(M.vy, (best.y - M.y) / dt, k);
  }
  const mem = M || { ref: best.ref, vx: 0, vy: Game.scroll };
  mem.x = best.x; mem.y = best.y;
  const tt = Math.sqrt(raw) / g.speed;
  return { best, a: clamp(headingOf(best.x + mem.vx * tt - mx, best.y + mem.vy * tt - my), -g.track, g.track), mem };
}

// Smart-gun rounds: straight out of the barrel, then each one curves onto the
// nearest target inside a cone ahead of it, at a limited turn rate, so a
// target close in and off to the side gets away but one further out doesn't.
function steerSmartRound(b, dt) {
  b.age += dt;
  if (b.age < b.seek.delay) return;
  const h = b.rot, S = b.seek;
  let best = null, bd = Infinity;
  for (const t of Game.aimList) {
    const dx = t.x - b.x, dy = t.y - b.y;
    if (Math.abs(angleDiff(headingOf(dx, dy), h)) > S.cone) continue;
    const d = (dx * dx + dy * dy) * (t.ref === b.lock ? 0.5 : 1);
    if (d < bd) { bd = d; best = t; }
  }
  b.lock = best ? best.ref : null;
  if (!best) return;
  const a = clamp(turnToward(h, headingOf(best.x - b.x, best.y - b.y), S.turn * dt), -S.max, S.max);
  b.rot = a; b.vx = Math.sin(a) * b.spd; b.vy = -Math.cos(a) * b.spd;
}

// The tracking railgun: an instant slug along the turret's line that stops in
// the first thing it meets (with penetrators, goes on into the next).
function fireTracker(p, g) {
  const G = Game, a = p.gunAng, dx = Math.sin(a), dy = -Math.cos(a);
  const m = turretMuzzle(p, GUN_TURRET.tracker), x0 = m.x, y0 = m.y, targets = G.shotTargets(), skip = new Set();
  let n = g.pierce || 0, x = x0, y = y0, any = false;
  for (let s = 0; s < 1400; s += 5) {
    x = x0 + dx * s; y = y0 + dy * s;
    if (y < -8 || x < -8 || x > W + 8) break;
    const hit = G.shotHit(x, y, g.dmg, targets, skip);
    if (!hit) continue;
    any = true; hitSpark(x, y, PC.blueHi); hitSpark(x, y, PC.hot);
    if (n > 0 && !hit.armored) { n--; skip.add(hit); continue; }
    break;
  }
  G.beams.push({ x0, y0, x1: x, y1: y, t: 0, life: 0.16, trk: true });
  G.stats.shots++;
  if (any) { G.stats.hits++; Sfx.hit(); }
  Sfx.rail();
  G.shake(1.2);
}

// ============================== MAIN WEAPON ================================

function fireMain(p, m) {
  const d = m.def;
  switch (d.kind) {
    case 'missile':
      launchPlayerMissile(p, d, m.side);
      m.side = -m.side; m.ammo--; m.cd = d.refire;
      break;
    case 'micro':
      // a pair at a time, one off each pod (triple pods: a third off the spine)
      for (const s of d.salvo === 3 ? [-1, 1, 0] : [-1, 1]) { if (m.ammo > 0) { launchMicro(p, d, s); m.ammo--; } }
      m.cd = d.refire;
      Sfx.launch();
      break;
    case 'flak':
      fireFlakShell(p, d, m.side);
      m.side = -m.side; m.ammo--; m.cd = d.refire;
      break;
    case 'arc':
      if (fireArc(p, d)) { m.ammo--; m.cd = d.refire; }
      else {
        m.cd = 0.15;
        if (!m.clicked) { m.clicked = true; scorePop(p.x, p.y - 44, 'NO TARGET', PC.ash); }
      }
      break;
    case 'drones':
      if (!m.drones) { deployDrones(p, d); m.ammo--; }
      m.cd = d.refire;
      break;
    case 'split':
      launchSplitter(p, d, m.side);
      m.side = -m.side; m.ammo--; m.cd = d.refire;
      break;
    case 'plasma':
      launchOrb(p, d);
      m.ammo--; m.cd = d.refire;
      break;
  }
}

// From the wing pod on `side`. def.drift: how far it slides sideways after
// launch (outward is positive), over about 3/def.driftRate seconds.
// def.fan: scatter rockets leave at an angle, up to this far off the nose.
function launchPlayerMissile(p, def, side) {
  const rot = def.fan ? side * rand(def.fan * 0.12, def.fan) : 0;
  Game.pMissiles.push({
    def, kind: 'msl', x: p.x + side * 19, y: p.y + 6, rot, speed: def.speed0, drift: side * def.drift * def.driftRate,
    t: 0, smokeT: 0, lock: null, lx: 0, ly: 0,
  });
  Sfx.launch();
}

// Micro-missiles pick a target on the rail, so the second of a pair already
// knows what the first is going for.
function launchMicro(p, def, side) {
  const m = {
    def, kind: 'msl', x: p.x + side * 19, y: p.y + 6, rot: side * 0.3, speed: def.speed0, drift: side * def.drift * def.driftRate,
    t: 0, smokeT: 0, lock: null, lx: 0, ly: 0, wingM: !!p.wingman,
  };
  const t = smartAcquire(m, Game.aimList);
  if (t) { m.lock = t.ref; m.lx = t.x; m.ly = t.y; }
  Game.pMissiles.push(m);
}

// ---- volley missiles: paint while the trigger's held, fire on release ----

// Locks follow their targets; one whose target is gone drops off.
function updateVolley(p, m, dt) {
  const d = m.def, list = Game.aimList;
  m.locks = m.locks.filter(L => {
    const t = list.find(q => q.ref === L.ref);
    if (t) { L.x = t.x; L.y = t.y; L.t += dt; }
    return !!t;
  });
  if (Input.mainHeld()) {
    m.held += dt;
    if (m.ammo <= 0) {
      if (!m.clicked) { m.clicked = true; Sfx.empty(); scorePop(p.x, p.y - 44, d.empty || 'NO MISSILES', PC.ash); }
      return;
    }
    m.paintT -= dt;
    if (m.paintT <= 0 && m.locks.length < Math.min(d.locks, m.ammo)) {
      const t = volleyPick(p, m);
      if (t) {
        m.locks.push({ ref: t.ref, x: t.x, y: t.y, t: 0 });
        m.paintT = d.paint;
        Sfx.paint(m.locks.length / d.locks);
      }
    }
    return;
  }
  if (m.held > 0) {
    if (m.ammo > 0 && m.cd <= 0) {
      const shots = m.locks.length ? m.locks.map(L => L.ref) : [null];
      shots.forEach((ref, i) => Game.later(i * d.refire, () => {
        const q = Game.player;
        if (!q.alive || q.departing || q.main !== m || m.ammo <= 0) return;
        m.side = -m.side; m.ammo--;
        launchVolley(q, d, m.side, ref);
      }));
      m.cd = shots.length * d.refire + 0.12;
    }
    m.locks = [];
  }
  m.held = 0; m.paintT = 0.08; m.clicked = false;
}

// The next thing to paint: aircraft in the cone ahead that the locks so far
// won't already kill, nearest and closest to the nose first.
function volleyPick(p, m) {
  const d = m.def, mx = p.x, my = p.y - 20;
  let best = null, bs = Infinity;
  for (const t of Game.aimList) {
    if (!t.seek || t.y > my - 10) continue;
    const dx = t.x - mx, dy = t.y - my, dist = Math.hypot(dx, dy);
    if (dist > d.reach) continue;
    const off = Math.abs(headingOf(dx, dy));
    if (off > d.paintCone) continue;
    const n = m.locks.reduce((k, L) => k + (L.ref === t.ref), 0);
    if (n * d.dmg >= targetHp(t.ref) - pendingOn(t.ref)) continue;
    const s = dist * (1 + off) + n * 500;
    if (s < bs) { bs = s; best = t; }
  }
  return best;
}

function launchVolley(p, def, side, ref) {
  const m = {
    def, kind: 'msl', x: p.x + side * 19, y: p.y + 6, rot: side * 0.22, speed: def.speed0, drift: side * def.drift * def.driftRate,
    t: 0, smokeT: 0, lock: null, lx: 0, ly: 0,
  };
  const t = ref && Game.aimList.find(q => q.ref === ref);
  if (t) { m.lock = t.ref; m.lx = t.x; m.ly = t.y; }
  Game.pMissiles.push(m);
  Sfx.launch();
}

function seekerAcquire(m, list) {
  let best = null, bs = Infinity;
  for (const t of list) {
    if (!t.seek) continue;
    const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy);
    if (d > m.def.range) continue;
    const off = Math.abs(angleDiff(m.rot, headingOf(dx, dy)));
    if (off > m.def.cone) continue;
    const s = d * (1 + 1.5 * off);
    if (s < bs) { bs = s; best = t; }
  }
  return best;
}

// What it would take to kill a target, and how much is already on its way.
function targetHp(ref) {
  if (ref.def && ref.def.ace) return Infinity;
  return typeof ref.hp === 'number' && ref.hp > 0 ? ref.hp : Infinity;
}
function pendingOn(ref, except) {
  let n = 0;
  for (const L of [Game.pMissiles, Game.pOrd]) for (const m of L) if (m !== except && m.lock === ref) n += m.def.dmg;
  return n;
}
// Like seekerAcquire, but passes over a target that is already getting
// enough to kill it, unless there's nothing else. ground: ground targets.
function smartAcquire(m, list, ground = false) {
  const d = m.def;
  let best = null, bs = Infinity, spare = null, ss = Infinity;
  for (const t of list) {
    if (ground ? !t.ground || t.ref.armored : !t.seek) continue;
    if (m.wingM && wingHold(t.ref)) continue;   // Tinker's pod leaves a boss alone until its fight
    const dx = t.x - m.x, dy = t.y - m.y, dist = Math.hypot(dx, dy);
    if (dist > d.range) continue;
    const off = Math.abs(angleDiff(m.rot, headingOf(dx, dy)));
    if (off > d.cone) continue;
    const s = dist * (1 + 1.5 * off);
    if (pendingOn(t.ref, m) >= targetHp(t.ref)) { if (s < ss) { ss = s; spare = t; } }
    else if (s < bs) { bs = s; best = t; }
  }
  return best || spare;
}

function updatePlayerMissiles(dt) {
  const L = Game.pMissiles, list = Game.aimList;
  for (let i = L.length - 1; i >= 0; i--) {
    const m = L[i];
    const gone = m.kind === 'flak' ? updateFlakShell(m, dt) : m.kind === 'split' ? updateSplitter(m, dt, list) : updateMissile(m, dt, list);
    if (gone) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

function updateMissile(m, dt, list) {
  const d = m.def;
  m.t += dt;
  if (m.t > d.ignite) m.speed = Math.min(d.maxSpeed, m.speed + d.accel * dt);
  if (m.decoyT > 0) m.decoyT -= dt;   // chasing a flare
  else if (d.seek && m.t > d.ignite) {
    let tgt = m.lock ? list.find(t => t.ref === m.lock) : null;
    if (!tgt) {
      tgt = d.smart ? smartAcquire(m, list) : seekerAcquire(m, list);
      m.lock = tgt ? tgt.ref : null;
    }
    if (tgt) {
      const want = headingOf(tgt.x - m.x, tgt.y - m.y);
      if (Math.abs(angleDiff(m.rot, want)) > 1.7 && !d.smart) m.lock = null;   // overshot: fly on
      else { m.rot = turnToward(m.rot, want, d.turn * dt); m.lx = tgt.x; m.ly = tgt.y; }
    }
  }
  m.drift *= Math.exp(-d.driftRate * dt);
  m.x += (Math.sin(m.rot) * m.speed + m.drift) * dt;
  m.y += -Math.cos(m.rot) * m.speed * dt;
  m.smokeT -= dt;
  if (m.t > d.ignite && m.smokeT <= 0) {
    const small = d.spr === 'pMini' || d.spr === 'pMicro';
    m.smokeT = small ? 0.04 : 0.024;
    FX.add({ kind: 'smoke', spr: SPR.steam, x: m.x - Math.sin(m.rot) * 13, y: m.y + Math.cos(m.rot) * 13, vx: rand(-6, 6), size: small ? 2 : 3, grow: small ? 8 : 12, life: small ? 0.35 : 0.5, alpha: 0.45, layer: 'low' });
  }
  return missileHit(m) || m.t > 5 || m.y < -50 || m.y > H + 50 || m.x < -50 || m.x > W + 50;
}

// Air-to-air: only aircraft and the gunship. Ground targets are flown over.
function missileHit(m) {
  const d = m.def, b = airBoss();
  let hit = null;
  if (b && hitBoss(b, m.x, m.y, d.dmg)) hit = b;
  else {
    for (const e of Game.air) {
      if (!e.dead && airHit(e, m.x, m.y, 5)) { damageAir(e, d.dmg); hit = e; break; }
    }
  }
  if (!hit) return false;
  explosion(m.x, m.y, d.blast);
  const done = d.shrapnel ? new Set([hit]) : null;
  if (d.splash) {
    for (const e of Game.air) {
      if (!e.dead && dist2(m.x, m.y, e.x, e.y) < (d.splash + e.def.r) ** 2) { damageAir(e, d.splashDmg); if (done) done.add(e); }
    }
  }
  if (d.shrapnel) shrapnelBurst(m.x, m.y, d, done);
  return true;
}

// Shrapnel warheads: a wide spray around the blast that hits every aircraft
// the warhead and its blast didn't (`done`).
function shrapnelBurst(x, y, d, done) {
  for (const e of Game.air) {
    if (e.dead || done.has(e) || e.y < -30 || e.y > H + 30) continue;
    if (dist2(x, y, e.x, e.y) < (d.shrapnel + e.def.r) ** 2) { damageAir(e, d.shrapDmg); hitSpark(e.x, e.y, PC.bone); }
  }
  FX.add({ kind: 'ring', x, y, size: 8, grow: d.shrapnel * 2, life: 0.22, alpha: 0.45, layer: 'high', color: PC.bone });
  for (let k = 0; k < 14; k++) {
    const a = rand(0, TAU), sp = rand(380, 560);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 2.5, life: rand(0.2, 0.32), size: 1.3, color: k % 3 ? PC.bone : PC.amber, layer: 'high' });
  }
}

// ---- splitter missiles ----

function launchSplitter(p, d, side) {
  Game.pMissiles.push({ def: d, kind: 'split', x: p.x + side * 19, y: p.y + 6, rot: 0, speed: d.speed0, drift: side * d.drift * d.driftRate, t: 0, smokeT: 0, lock: null });
  Sfx.launch();
}

// Straight ahead until aircraft come within reach of its nose (or it touches
// one, or it has flown long enough), then it breaks open.
function updateSplitter(m, dt, list) {
  const d = m.def;
  m.t += dt;
  if (m.t > d.ignite) m.speed = Math.min(d.maxSpeed, m.speed + d.accel * dt);
  m.drift *= Math.exp(-d.driftRate * dt);
  m.x += m.drift * dt; m.y -= m.speed * dt;
  m.smokeT -= dt;
  if (m.t > d.ignite && m.smokeT <= 0) {
    m.smokeT = 0.022;
    FX.add({ kind: 'smoke', spr: SPR.steam, x: m.x, y: m.y + 15, vx: rand(-6, 6), size: 3.4, grow: 13, life: 0.5, alpha: 0.45, layer: 'low' });
  }
  let go = m.t > d.splitT;
  for (const t of list) {
    if (go) break;
    if (!t.seek) continue;
    const dx = t.x - m.x, dy = t.y - m.y;
    if (dy > 12) continue;   // (already behind it)
    if (dx * dx + dy * dy < d.splitAt * d.splitAt && Math.abs(headingOf(dx, dy)) < 1.0) go = true;
  }
  for (const e of Game.air) { if (go) break; if (!e.dead && airHit(e, m.x, m.y, 4)) go = true; }
  if (go) { splitCarrier(m); return true; }
  return m.y < -50 || m.x < -50 || m.x > W + 50;
}

// Five small seekers fan out, each picking a target the ones before it
// aren't already going to kill.
function splitCarrier(m) {
  const d = m.def;
  const S = d.subDef || (d.subDef = Object.assign({ kind: 'missile', spr: 'pMicro', dmg: d.dmg, splash: d.splash, splashDmg: d.splashDmg, blast: d.blast, ignite: 0.02, seek: true, smart: true, drift: 0, driftRate: 6 }, d.sub));
  for (let i = 0; i < d.subs; i++) {
    const a = d.subs > 1 ? lerp(-0.9, 0.9, i / (d.subs - 1)) : 0;
    const s = { def: S, kind: 'msl', x: m.x, y: m.y, rot: a, speed: S.speed0, drift: 0, t: 0, smokeT: 0, lock: null, lx: 0, ly: 0 };
    const t = smartAcquire(s, Game.aimList);
    if (t) { s.lock = t.ref; s.lx = t.x; s.ly = t.y; }
    Game.pMissiles.push(s);
  }
  FX.add({ kind: 'glow', spr: SPR.glowW, x: m.x, y: m.y, size: 12, grow: 40, life: 0.12, alpha: 0.9, layer: 'high' });
  FX.add({ kind: 'ring', x: m.x, y: m.y, size: 6, grow: 120, life: 0.2, alpha: 0.5, layer: 'high', color: PC.bone });
  for (let k = 0; k < 6; k++) {
    const a = rand(0, TAU), sp = rand(80, 200);
    FX.add({ kind: 'smoke', spr: SPR.steam, x: m.x, y: m.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, size: 3, grow: 10, life: 0.4, alpha: 0.5, layer: 'low' });
  }
  Sfx.launch();
}

// ---- plasma projector ----

function launchOrb(p, d) {
  Game.orbs.push({ def: d, x: p.x, y: p.y - 44, t: 0, tick: 0, hit: new Set(), spin: rand(0, TAU) });
  FX.add({ kind: 'glow', spr: SPR.glowV, x: p.x, y: p.y - 40, size: 20, grow: 50, life: 0.15, alpha: 0.9, layer: 'high' });
  Sfx.zap();
}

// It drifts up the screen, swells to full size as it leaves the emitter,
// swallows enemy shots it touches and burns every aircraft inside it.
const orbR = o => o.def.r * Math.min(1, 0.45 + o.t * 3);
function updateOrbs(dt) {
  const G = Game, L = G.orbs;
  for (let i = L.length - 1; i >= 0; i--) {
    const o = L[i], d = o.def;
    o.t += dt; o.spin += dt * 5;
    o.y -= d.speed * dt;
    const R = orbR(o);
    for (const b of G.eBullets) {
      if (b.dead || dist2(b.x, b.y, o.x, o.y) >= (R + (b.r || 3)) ** 2) continue;
      if (b.missile) killEnemyMissile(b);
      else { b.dead = true; FX.add({ kind: 'glow', spr: SPR.glowV, x: b.x, y: b.y, size: 6, grow: 12, life: 0.15, alpha: 0.9, layer: 'high' }); }
    }
    o.tick -= dt;
    if (o.tick <= 0) {
      o.tick += 0.1;
      for (const e of G.air) {
        if (e.dead || e.y < -30 || dist2(e.x, e.y, o.x, o.y) >= (R + e.def.r * 0.7) ** 2) continue;
        if (!o.hit.has(e)) { o.hit.add(e); damageAir(e, d.hitDmg); }
        damageAir(e, d.dps * 0.1);
        for (let k = 0; k < 2; k++) FX.add({ kind: 'spark', x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), vx: rand(-120, 120), vy: rand(-120, 120), drag: 5, life: rand(0.15, 0.3), size: 1.4, color: k ? PC.pink : PC.violet, layer: 'high' });
      }
      const b = airBoss();
      if (b) hitBoss(b, o.x, o.y, d.dps * 0.1);
    }
    if (chance(dt * 30)) {
      const a = rand(0, TAU);
      FX.add({ kind: 'spark', x: o.x + Math.cos(a) * R, y: o.y + Math.sin(a) * R, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 + 60, drag: 3, life: rand(0.2, 0.4), size: 1.3, color: chance(0.5) ? PC.violet : PC.pink, layer: 'high' });
    }
    if (o.t >= d.life || o.y < 24) { orbBurst(o); L[i] = L[L.length - 1]; L.pop(); }
  }
}

function orbBurst(o) {
  const G = Game, d = o.def, R = d.burstR, x = o.x, y = o.y;
  for (const e of G.air) {
    if (e.dead || e.y < -30) continue;
    if (dist2(x, y, e.x, e.y) < (R + e.def.r * 0.6) ** 2) damageAir(e, d.burstDmg);
  }
  for (const b of G.eBullets) {
    if (b.dead || dist2(b.x, b.y, x, y) >= R * R) continue;
    if (b.missile) killEnemyMissile(b); else b.dead = true;
  }
  const b = airBoss();
  if (b && b.impl && b.impl.blast) onBoss(d.burstDmg, k => b.impl.blast(b, x, y, R * 0.5, k));
  else if (b) hitBoss(b, x, y, d.burstDmg);
  FX.add({ kind: 'glow', spr: SPR.glowV, x, y, size: 40, grow: R * 3, life: 0.3, alpha: 0.95, layer: 'high' });
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: 20, grow: 60, life: 0.14, alpha: 0.9, layer: 'high' });
  FX.add({ kind: 'ring', x, y, size: 10, grow: R * 2.6, life: 0.3, alpha: 0.7, layer: 'high', color: PC.violet });
  for (let k = 0; k < 12; k++) {
    const a = rand(0, TAU), sp = rand(150, 320);
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 4, life: rand(0.2, 0.4), size: 1.5, color: k % 3 ? PC.violet : PC.hot, layer: 'high' });
  }
  Sfx.flak();
}

function drawOrbs(ctx) {
  for (const o of Game.orbs) {
    const R = orbR(o), fl = 0.92 + 0.08 * Math.sin(Game.t * 40 + o.spin);
    // a soft halo, then the plasma itself in solid layers (a glow alone washes
    // out to grey on the palette), then a white-hot heart
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5; ctx.drawImage(SPR.glowV.img, o.x - R * 2.1 * fl, o.y - R * 2.1 * fl, R * 4.2 * fl, R * 4.2 * fl);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.6; ctx.fillStyle = PC.violet;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * fl, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.fillStyle = PC.pink;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 0.66 * fl, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = PC.white;
    ctx.beginPath(); ctx.arc(o.x, o.y, R * 0.36, 0, TAU); ctx.fill();
    ctx.fillStyle = PC.hot;
    ctx.beginPath(); ctx.arc(o.x - R * 0.06, o.y - R * 0.08, R * 0.2, 0, TAU); ctx.fill();
    // the containment field: arcs of light turning round it
    for (let k = 0; k < 3; k++) {
      const a0 = o.spin * (k === 1 ? -1.3 : 1) + k * 2.1;
      ctx.strokeStyle = k === 2 ? PC.hot : k ? PC.pink : PC.violet; ctx.lineWidth = k === 2 ? 1.2 : 2.2;
      ctx.beginPath(); ctx.ellipse(o.x, o.y, R * (1.15 - k * 0.08), R * (0.75 + k * 0.12), a0 * 0.25, a0, a0 + 1.9); ctx.stroke();
    }
  }
}

// ---- flak: proximity-fused shells ----

function fireFlakShell(p, d, side) {
  Game.pMissiles.push({ def: d, kind: 'flak', x: p.x + side * 19, y: p.y - 6, rot: rand(-d.spread, d.spread), t: 0, life: d.range / d.speed, lock: null, near: Infinity });
  Game.stats.shots++;
  Sfx.cannon();
}

function updateFlakShell(m, dt) {
  const d = m.def, G = Game;
  m.t += dt;
  m.x += Math.sin(m.rot) * d.speed * dt;
  m.y -= Math.cos(m.rot) * d.speed * dt;
  // The fuse: once something is inside its reach, the shell waits for the
  // closest point of its pass (or a direct hit) and bursts there, so a big
  // bomber takes the burst on its hull rather than off its nose.
  let go = m.t >= m.life;
  const b = airBoss();
  if (!go && b && hitBoss(b, m.x, m.y, d.dmg * 0.8)) go = true;
  let near = Infinity;
  if (!go) {
    for (const e of G.air) {
      if (e.dead) continue;
      const q = Math.sqrt(dist2(m.x, m.y, e.x, e.y)) - e.def.r * 0.6;
      if (q < e.def.r * 0.4 + d.fuse) near = Math.min(near, q);
    }
    for (const e of G.eBullets) {
      if (!e.missile || e.dead) continue;
      const q = Math.sqrt(dist2(m.x, m.y, e.x, e.y));
      if (q < d.fuse + 8) near = Math.min(near, q);
    }
    if (near < 10 || (near > m.near && m.near < Infinity)) go = true;
    m.near = near;
  }
  if (go) { flakBurstP(m.x, m.y, d); return true; }
  return m.y < -30 || m.x < -30 || m.x > W + 30;
}

// The burst: full damage in the inner half, less toward the edge. Clears
// enemy missiles inside it too.
function flakBurstP(x, y, d) {
  const G = Game;
  let hit = false;
  for (const e of G.air) {
    if (e.dead) continue;
    const dd = Math.sqrt(dist2(x, y, e.x, e.y)) - e.def.r * 0.6;
    if (dd < d.radius) { damageAir(e, dd < d.radius * 0.5 ? d.dmg : d.dmg * 0.6); hit = true; }
  }
  for (const m of G.eBullets) if (m.missile && !m.dead && dist2(x, y, m.x, m.y) < d.radius * d.radius) { killEnemyMissile(m); hit = true; }
  if (hit) G.stats.hits++;
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: 26, grow: 60, life: 0.12, alpha: 0.9, layer: 'high' });
  FX.add({ kind: 'ring', x, y, size: 10, grow: d.radius * 2.4, life: 0.3, alpha: 0.6, layer: 'high', color: PC.amber });
  for (let k = 0; k < 8; k++) {
    const a = rand(0, TAU), r = rand(8, d.radius * 0.7);
    FX.add({ kind: 'smoke', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * 20, vy: Math.sin(a) * 20, drag: 1, size: rand(7, 12), grow: 10, life: rand(0.6, 1.1), alpha: 0.7, layer: 'high', delay: rand(0, 0.08) });
    FX.add({ kind: 'spark', x, y, vx: Math.cos(a) * rand(150, 320), vy: Math.sin(a) * rand(150, 320), drag: 4, life: rand(0.2, 0.4), size: 1.5, color: PC.amber, layer: 'high' });
  }
  Sfx.flak();
}

// ---- arc projector ----

// Nearest aircraft or enemy missile in a cone ahead, then up to `chains`
// jumps to whatever is nearest the last one hit. False if nothing's in reach.
function fireArc(p, d) {
  const G = Game, list = G.aimList, x0 = p.x, y0 = p.y - 30;
  const ok = t => t.seek || t.missile;
  let first = null, best = Infinity;
  for (const t of list) {
    if (!ok(t)) continue;
    const dx = t.x - x0, dy = t.y - y0, dist = Math.hypot(dx, dy);
    if (dist > d.reach || dy > 0) continue;
    const off = Math.abs(headingOf(dx, dy));
    if (off > d.cone) continue;
    const s = dist * (1 + off);
    if (s < best) { best = s; first = t; }
  }
  if (!first) return false;
  const hit = new Set(), pts = [[x0, y0]];
  let cur = first, dmg = d.dmg;
  for (let k = 0; cur && k <= d.chains; k++) {
    hit.add(cur.ref); pts.push([cur.x, cur.y]);
    arcStrike(cur, dmg);
    dmg = d.chainDmg;
    let next = null, nd = d.jump * d.jump;
    for (const t of list) {
      if (!ok(t) || hit.has(t.ref)) continue;
      const q = dist2(t.x, t.y, cur.x, cur.y);
      if (q < nd) { nd = q; next = t; }
    }
    cur = next;
  }
  G.zaps.push({ kind: 'arc', pts, t: 0, life: 0.18, fromJet: true });
  G.stats.shots++; G.stats.hits++;
  Sfx.zap();
  return true;
}

function arcStrike(t, dmg) {
  const r = t.ref, G = Game;
  if (t.missile) killEnemyMissile(r);
  else if (G.air.includes(r)) damageAir(r, dmg);
  else if (G.boss && !hitBoss(G.boss, t.x, t.y, dmg)) damageBoss(G.boss, dmg * 0.5);
  FX.add({ kind: 'glow', spr: SPR.glowC, x: t.x, y: t.y, size: 16, grow: 30, life: 0.16, alpha: 1, layer: 'high' });
  for (let k = 0; k < 4; k++) {
    const a = rand(0, TAU), sp = rand(100, 240);
    FX.add({ kind: 'spark', x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.15, 0.3), size: 1.4, color: PC.blueHi, layer: 'high' });
  }
}

// ---- hunter drones ----

function deployDrones(p, d) {
  const sides = d.count === 3 ? [-1, 1, 0] : [-1, 1];   // a third drone flies ahead of the nose
  p.main.drones = { t: d.life, list: sides.map(side => ({ side, x: p.x + side * 19, y: p.y + 11, cd: rand(0.1, 0.3), rot: 0, flash: 0 })) };
  Sfx.launch();
  scorePop(p.x, p.y - 52, 'DRONES OUT', PC.blueHi);
}

function updateDrones(p, dt) {
  const m = p.main, D = m.drones, d = m.def;
  D.t -= dt;
  if (D.t <= 0 || !p.alive || p.departing) {
    // home they go
    for (const dr of D.list) FX.add({ kind: 'glow', spr: SPR.glowC, x: dr.x, y: dr.y, size: 12, grow: 30, life: 0.2, alpha: 0.9, layer: 'high' });
    m.drones = null;
    return;
  }
  const k = 1 - Math.exp(-7 * dt);
  for (const dr of D.list) {
    const tx = clamp(p.x + dr.side * 46, 14, W - 14), ty = p.y - (dr.side ? 22 : 64) + Math.sin(Game.t * 3 + dr.side) * 5;
    dr.x += (tx - dr.x) * k; dr.y += (ty - dr.y) * k;
    // aircraft and missiles in a cone ahead; incoming missiles first
    let best = null, bs = Infinity;
    for (const t of Game.aimList) {
      if (t.ground) continue;
      const dx = t.x - dr.x, dy = t.y - dr.y;
      if (dy > -8) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > d.range) continue;
      const off = Math.abs(headingOf(dx, dy));
      if (off > d.cone) continue;
      const s = dist * (1 + off) * (t.missile ? 0.5 : 1);
      if (s < bs) { bs = s; best = t; }
    }
    const want = best ? headingOf(best.x - dr.x, best.y - dr.y) : 0;
    dr.rot = turnToward(dr.rot, want, 9 * dt);
    dr.cd -= dt; dr.flash -= dt;
    if (best && dr.cd <= 0 && Math.abs(angleDiff(dr.rot, want)) < 0.12) {
      dr.cd = d.rate; dr.flash = 0.04;
      Game.pBullets.push({ x: dr.x + Math.sin(dr.rot) * 12, y: dr.y - Math.cos(dr.rot) * 12, vx: Math.sin(dr.rot) * 950, vy: -Math.cos(dr.rot) * 950, rot: dr.rot, dmg: d.dmg, spr: SPR.dTracer, wing: true, src: 'main' });
      Sfx.gun();
    }
  }
}

// ============================== SPECIAL WEAPON =============================

function dropSpecial(p, s) {
  const def = s.def;
  switch (def.kind) {
    case 'bomb': case 'smart':
      Game.bombs.push(makeBomb(p.x, p.y + 10, p.x, p.y - def.ahead, def));
      Sfx.bombDrop();
      return;
    case 'jdam':
      s.side = -s.side;
      launchJdam(p, def, s.side);
      // twin release: the other wing's bomb a beat later
      if (def.pair) Game.later(0.08, () => { const q = Game.player; if (q.alive && !q.departing) launchJdam(q, def, -s.side); });
      return;
    case 'rockets':
      for (let i = 0; i < def.count; i++) {
        Game.later(i * def.stagger, () => { const q = Game.player; if (q.alive && !q.departing) launchRocket(q, def, i % 2 ? 1 : -1); });
      }
      return;
    case 'emp':
      empBurst(p, def);
      return;
    case 'napalm':
      Game.bombs.push(Object.assign(makeBomb(p.x, p.y + 10, p.x, p.y - def.ahead, def), { spin: rand(-9, 9) }));
      Sfx.bombDrop();
      return;
    case 'scythe': {
      // each press sweeps the other way from the last
      s.side = -s.side;
      const x = s.side > 0 ? -12 : W + 12;
      Game.scythes.push({ def, d: worldD(p.y - def.ahead), dir: s.side, x, x0: x, nx: x + s.side * 20, t: 0, done: new Set(), twice: !!def.twice, back: false });
      Sfx.beamOn();
      return;
    }
    case 'strike':
      Game.airStrikes.push({ def, t: 0, planes: null });
      scorePop(p.x, p.y - 52, 'STRIKE INBOUND', PC.amber);
      Sfx.radio();
      callout('strike', 0.3);
      return;
  }
  // a stick of bomblets
  for (let i = 0; i < def.count; i++) {
    Game.later(i * def.stagger, () => {
      const q = Game.player;
      if (!q.alive) return;
      const side = i % 2 ? 1 : -1;
      Game.bombs.push(makeBomb(q.x + side * 8, q.y + 8, q.x + side * rand(3, 11), q.y - (def.near + i * def.step), def));
      if (i % 2 === 0) Sfx.bombDrop();
    });
  }
}

// Bombs aim at a spot on the ground, so they track it as the map scrolls.
function makeBomb(x0, y0, tx, ty, def) {
  return { def, x0, y0, tx, d: Game.rcam + H - ty, t: 0, x: x0, y: y0, u: 0 };
}

function updateBombs(dt) {
  const L = Game.bombs;
  for (let i = L.length - 1; i >= 0; i--) {
    const b = L[i];
    b.t += dt;
    b.u = Math.min(1, b.t / b.def.fall);
    const e = 1 - (1 - b.u) * (1 - b.u);
    b.x = lerp(b.x0, b.tx, e);
    b.y = lerp(b.y0, groundY(b.d), e);
    if (b.u >= 1) { bombImpact(b); L[i] = L[L.length - 1]; L.pop(); }
  }
}

const onWater = (x, d) => Game.map.onWater(x, d);
const worldD = y => Game.rcam + H - y;

function bombImpact(b) {
  const def = b.def, x = b.tx, y = groundY(b.d), water = onWater(x, b.d);
  if (def.kind === 'smart') { canisterBurst(x, y, def); return; }
  if (def.kind === 'napalm') { napalmSplash(x, y, b.d, def); return; }
  if (def.moab) moabBlast(x, y, b.d, water, def);
  else if (def.kind === 'bomb') heavyBlast(x, y, b.d, water, def);
  else {
    explosion(x, y, def.blast, { ground: true });
    if (water) FX.add({ kind: 'ring', x, y, size: 6, grow: 60, life: 0.5, alpha: 0.6, ground: true, layer: 'ground', color: PC.bone });
    else Terrain.decal(x, b.d, 16, decalCrater(9));
  }
  blastGround(x, y, def.radius, def.dmg, def.bossDmg);
}

function heavyBlast(x, y, d, water, def) {
  explosion(x, y, def.blast, { ground: true });
  FX.add({ kind: 'ring', x, y, size: 18, grow: (def.radius - 18) / 0.4, life: 0.4, alpha: 0.7, ground: true, layer: 'low', color: PC.bone });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + rand(-0.3, 0.3), r = rand(30, def.radius * 0.7);
    Game.later(rand(0.05, 0.3), () => explosion(x + Math.cos(a) * r, groundY(d) + Math.sin(a) * r * 0.8, rand(20, 34), { ground: true }));
  }
  Game.whiteout = Math.max(Game.whiteout, 0.15);
  Game.shake(12);
  if (water) FX.add({ kind: 'ring', x, y, size: 10, grow: 160, life: 0.7, alpha: 0.6, ground: true, layer: 'ground', color: PC.bone });
  else Terrain.decal(x, d, def.crater + 10, decalCrater(def.crater));
}

function moabBlast(x, y, d, water, def) {
  const R = def.radius;
  explosion(x, y, def.blast, { ground: true });
  FX.add({ kind: 'glow', spr: SPR.glowW, x, y, size: R * 0.7, grow: R * 1.6, life: 0.36, alpha: 0.95, ground: true, layer: 'high' });
  // the shock front runs out to the edge of the kill zone, then a faint one past it
  FX.add({ kind: 'ring', x, y, size: 30, grow: (R - 30) / 0.45, life: 0.45, alpha: 0.9, ground: true, layer: 'low', color: PC.bone });
  FX.add({ kind: 'ring', x, y, size: R * 0.8, grow: R * 1.6, life: 0.6, alpha: 0.35, ground: true, layer: 'low', color: PC.white });
  for (let k = 0; k < 20; k++) {
    const a = (k / 20) * TAU + rand(-0.2, 0.2), r = rand(40, R * 0.92);
    Game.later(rand(0.06, 0.55), () => explosion(x + Math.cos(a) * r, groundY(d) + Math.sin(a) * r * 0.85, rand(26, 46), { ground: true }));
  }
  Game.whiteout = Math.max(Game.whiteout, 0.65);
  Game.shake(18);
  Sfx.moab();
  // shockwave: enemy shots inside the blast are swept out of the air, and
  // aircraft caught in it take a jolt (enough for mites and the lightest jets)
  if (def.shock) {
    for (const b of Game.eBullets) {
      if (b.dead || dist2(b.x, b.y, x, y) > R * R) continue;
      if (b.missile) killEnemyMissile(b); else b.dead = true;
    }
    if (def.shockAir) for (const e of Game.air) {
      if (e.dead || e.y < -20 || dist2(e.x, e.y, x, y) > R * R) continue;
      damageAir(e, def.shockAir);
    }
  }
  if (!water) Terrain.decal(x, d, def.crater + 14, decalCrater(def.crater));
}

// Bosses take half damage from missiles and bombs (the main and special
// racks), so emptying both racks the moment one shows up isn't the whole
// answer; guns hit them in full. WEAPON_SRC names the rack whose hits are
// being resolved (viaRack). Every function that damages a boss or a part of
// one passes its damage through onBoss, which makes the cut once and clears
// the source for whatever it calls in turn.
const BOSS_RESIST = 0.5;
let WEAPON_SRC = null;
function viaRack(src, fn) {
  const was = WEAPON_SRC;
  WEAPON_SRC = src;
  try { return fn(); } finally { WEAPON_SRC = was; }
}
const rackHit = () => WEAPON_SRC === 'main' || WEAPON_SRC === 'special';
const onBoss = (dmg, fn) => (rackHit() ? viaRack(null, () => fn(dmg * BOSS_RESIST)) : fn(dmg));

// A boss built on the ground (impl.ground: the Aegis, Aurora) is a ground
// target like any other: bombs, rockets, JDAMs and napalm hit it and what's
// mounted on it, and air-to-air weapons (missiles, flak, the arc, drones) fly
// over it. Guns and the rail hit either kind.
const groundBoss = () => { const b = Game.boss; return b && b.impl && b.impl.ground && Game.bossOn ? b : null; };
const airBoss = () => { const b = Game.boss; return b && !(b.impl && b.impl.ground) ? b : null; };
// Its aim points become ground targets, and each part they name gets what a
// JDAM needs to follow it (sx, sy, active). A part that drops off the list
// (destroyed, or out of reach for now) is switched off (gbOff).
let gbParts = new Set();
function groundBossAims(L, n0) {
  const now = new Set();
  for (let i = n0; i < L.length; i++) {
    const t = L[i], o = t.ref;
    t.seek = false; t.ground = true;
    o.sx = t.x; o.sy = t.y; o.active = true; o.gbOff = false;
    now.add(o);
  }
  for (const o of gbParts) if (!now.has(o)) o.gbOff = true;
  gbParts = now;
}

// Bosses and the guns on them: what the big area weapons can do to them.
const BOSS_PARTS = new Set(['destroyer', 'dturret', 'daa', 'monitor', 'mturret', 'mrack', 'carrier', 'cisland', 'csam', 'cciws', 'loco', 'gcar', 'mcar', 'fcar']);
const isBossPart = o => BOSS_PARTS.has(o.kind);
// Until its fight begins (Game.bossOn) a boss and everything mounted on it
// can't be hurt: rounds pass over it and seekers won't lock on. ('daa' also
// arms ordinary ships, so it only counts when mounted on a boss.)
const bossKind = k => BOSS_PARTS.has(k) && k !== 'daa';
const bossGated = o => !Game.bossOn && (bossKind(o.kind) || (!!o.parent && bossKind(o.parent.kind)) || (!!o.hull && bossKind(o.hull.kind)));
// every live piece of it is on screen, top edge clear by m
const bossInView = (list, m = 6) => list.every(q => !q || q.dead || q.sy - (q.def.rect ? q.def.rect[1] : (q.def.r || 0)) >= m);
function bossEngage() {
  const G = Game;
  if (G.bossOn) return;
  G.bossOn = true; G.engage = null;
}

// Damage every ground target within r of (x, y): full in the inner half,
// a bit less toward the edge. bossDmg (optional) caps it on boss parts.
function blastGround(x, y, r, dmg, bossDmg) {
  if (Game.mission.onBlast) Game.mission.onBlast(Game, x, y, r, dmg, bossDmg);   // (Thin Ice: the ice breaks first, so tanks over it go through; Seawall: the Lindwurm flies low enough to catch it)
  for (const o of Game.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || o.sy < -60 || o.sy > H + 60) continue;
    if (deckArmored(o)) continue;   // armoured deck
    let dd;
    if (o.def.rect) {
      const [hx, hy] = o.def.rect;
      dd = Math.hypot(Math.max(0, Math.abs(x - o.sx) - hx), Math.max(0, Math.abs(y - o.sy) - hy));
    } else dd = Math.max(0, Math.hypot(x - o.sx, y - o.sy) - o.def.r);
    if (dd >= r) continue;
    let k = dd < r * 0.5 ? dmg : dmg * 0.6;
    if (bossDmg !== undefined && isBossPart(o)) k = Math.min(k, bossDmg);
    damageGround(o, k);
  }
  const gb = groundBoss();
  if (gb && gb.impl.blast) onBoss(bossDmg !== undefined ? Math.min(dmg, bossDmg) : dmg, k => gb.impl.blast(gb, x, y, r, k));
  if (Game.mission.airBurst) blastAir(x, y, r, dmg, bossDmg);
}

// Above the clouds there's no ground to hit: on a mission marked airBurst,
// bombs go off at altitude and catch any aircraft (and the boss) nearby.
function blastAir(x, y, r, dmg, bossDmg) {
  const G = Game;
  for (const e of G.air) {
    if (e.dead || e.y < -30 || e.y > H + 30 || e.def.ace) continue;
    const dd = Math.max(0, Math.hypot(x - e.x, y - e.y) - e.def.r);
    if (dd < r) damageAir(e, dd < r * 0.5 ? dmg : dmg * 0.6);
  }
  const b = G.boss;
  if (b && b.impl && b.impl.blast) onBoss(bossDmg !== undefined ? Math.min(dmg, bossDmg) : dmg, k => b.impl.blast(b, x, y, r, k));
}

// ---- rockets, JDAMs and Hammerfall bomblets: the ground ordnance ----

function launchRocket(p, d, side) {
  Game.pOrd.push({ def: d, kind: 'rocket', x: p.x + side * 11.5, y: p.y + 2, rot: rand(-1.5, 1.5) * DEG, speed: d.speed0, t: 0, dist: 0, smokeT: 0 });
  Sfx.launch();
}

function launchJdam(p, d, side) {
  const j = { def: d, kind: 'jdam', x: p.x + side * 11.5, y: p.y + 6, rot: 0, speed: d.speed0, t: 0, drift: side * 50, smokeT: 0, lock: null, lx: 0, ly: 0 };
  const t = smartAcquire(j, Game.aimList, true);
  if (t) { j.lock = t.ref; j.lx = t.x; j.ly = t.y; }
  Game.pOrd.push(j);
  Sfx.bombDrop();
}

// Each bomblet picks the nearest ground target to the burst that isn't
// already getting enough to kill it; with none left, a spot on the ground.
function canisterBurst(x, y, def) {
  const G = Game;
  explosion(x, y, 16);
  FX.add({ kind: 'ring', x, y, size: 8, grow: 220, life: 0.3, alpha: 0.7, layer: 'high', color: PC.amber });
  for (let i = 0; i < def.subs; i++) {
    const a = (i / def.subs) * TAU + rand(-0.25, 0.25);
    const s = { def, kind: 'sub', x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, rot: 0, t: 0, lock: null, lx: 0, ly: 0 };
    let best = null, bs = Infinity;
    for (const t of G.aimList) {
      if (!t.ground || t.ref.armored) continue;
      const q = Math.sqrt(dist2(t.x, t.y, x, y));
      if (q > def.reach) continue;
      const sc = q + (pendingOn(t.ref) >= targetHp(t.ref) ? 10000 : 0);
      if (sc < bs) { bs = sc; best = t; }
    }
    if (best && bs < 10000) { s.lock = best.ref; s.lx = best.x; s.ly = best.y; }
    else { s.spot = worldD(y + Math.sin(a) * rand(50, 130)); s.spotX = x + Math.cos(a) * rand(60, 160); }
    G.pOrd.push(s);
  }
  Sfx.bombDrop();
}

const groundValid = o => o && !o.dead && !o.gbOff && o.active && o.sinking === undefined && !deckArmored(o) && o.sy > -30 && o.sy < H + 30;

function updateOrdnance(dt) {
  const L = Game.pOrd, list = Game.aimList, targets = Game.shotTargets();
  for (let i = L.length - 1; i >= 0; i--) {
    const m = L[i];
    const gone = m.kind === 'rocket' ? updateRocket(m, dt, targets) : m.kind === 'jdam' ? updateJdam(m, dt, list) : updateSub(m, dt);
    if (gone) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

function updateRocket(m, dt, targets) {
  const d = m.def;
  m.t += dt;
  m.speed = Math.min(d.maxSpeed, m.speed + d.accel * dt);
  // two half-steps a frame so a fast rocket can't hop over a small target
  for (let s = 0; s < 2; s++) {
    const step = m.speed * dt / 2;
    m.x += Math.sin(m.rot) * step; m.y -= Math.cos(m.rot) * step; m.dist += step;
    for (const o of targets) {
      if (!hitGround(o, m.x, m.y)) continue;
      // (the burst first: on Thin Ice it opens the hole the target falls into)
      groundBurst(m.x, m.y, d);
      if (o.armored) { Sfx.ping(); o.flash = 0.03; } else damageGround(o, d.dmg);
      Game.stats.hits++;
      return true;
    }
    const gb = groundBoss();
    if (gb && hitBoss(gb, m.x, m.y, d.dmg)) { groundBurst(m.x, m.y, d); Game.stats.hits++; return true; }
    if (m.dist > d.range) { groundBurst(m.x, m.y, d); return true; }
  }
  m.smokeT -= dt;
  if (m.smokeT <= 0) {
    m.smokeT = 0.03;
    FX.add({ kind: 'smoke', spr: SPR.steam, x: m.x - Math.sin(m.rot) * 10, y: m.y + Math.cos(m.rot) * 10, vx: rand(-6, 6), size: 2.5, grow: 10, life: 0.4, alpha: 0.45, layer: 'low' });
  }
  return m.y < -40;
}

function updateJdam(m, dt, list) {
  const d = m.def;
  m.t += dt;
  m.speed = Math.min(d.maxSpeed, m.speed + d.accel * dt);
  let tgt = groundValid(m.lock) ? m.lock : null;
  if (!tgt) {
    const t = smartAcquire(m, list, true);
    m.lock = tgt = t ? t.ref : null;
  }
  if (tgt) {
    const want = headingOf(tgt.sx - m.x, tgt.sy - m.y);
    if (Math.abs(angleDiff(m.rot, want)) > 1.9) m.lock = tgt = null;   // overshot: glide on
    else { m.rot = turnToward(m.rot, want, d.turn * dt); m.lx = tgt.sx; m.ly = tgt.sy; }
  }
  m.drift *= Math.exp(-5 * dt);
  m.x += (Math.sin(m.rot) * m.speed + m.drift) * dt;
  m.y -= Math.cos(m.rot) * m.speed * dt;
  m.smokeT -= dt;
  if (m.smokeT <= 0) {
    m.smokeT = 0.05;
    FX.add({ kind: 'smoke', spr: SPR.steam, x: m.x - Math.sin(m.rot) * 12, y: m.y + Math.cos(m.rot) * 12, size: 2, grow: 6, life: 0.35, alpha: 0.3, layer: 'low' });
  }
  const there = tgt && dist2(m.x, m.y, tgt.sx, tgt.sy) < 14 * 14;
  if (there || m.t > d.life) { groundBurst(m.x, m.y, d); return true; }
  return m.y < -40 || m.x < -40 || m.x > W + 40;
}

function updateSub(m, dt) {
  const d = m.def;
  m.t += dt;
  let tx, ty;
  if (m.lock && groundValid(m.lock)) { tx = m.lock.sx; ty = m.lock.sy; m.lx = tx; m.ly = ty; }
  else if (m.lock) { m.lock = null; m.spot = worldD(m.ly); m.spotX = m.lx; }
  if (!m.lock) { tx = m.spotX; ty = groundY(m.spot); }
  const dx = tx - m.x, dy = ty - m.y, dist = Math.hypot(dx, dy) || 1;
  const sp = 300 + 500 * Math.min(1, m.t * 2);
  const k = Math.min(1, 7 * dt);
  m.vx += (dx / dist * sp - m.vx) * k; m.vy += (dy / dist * sp - m.vy) * k;
  m.x += m.vx * dt; m.y += m.vy * dt;
  m.rot = headingOf(m.vx, m.vy);
  if (dist < 12 || m.t > 1.4) { groundBurst(m.x, m.y, d); return true; }
  return false;
}

// a small warhead going off on the ground (or the water) at (x, y)
function groundBurst(x, y, d) {
  const wd = worldD(y), water = onWater(x, wd);
  explosion(x, y, d.blast, { ground: true });
  if (water) FX.add({ kind: 'ring', x, y, size: 5, grow: 50, life: 0.45, alpha: 0.6, ground: true, layer: 'ground', color: PC.bone });
  else Terrain.decal(x, wd, 14, decalCrater(d.radius > 30 ? 14 : 8));
  if (d.kind === 'rockets') blastGround(x, y, d.splash, d.splashDmg);
  else blastGround(x, y, d.radius, d.dmg, d.bossDmg);
}

// ---- scythe beam: a cut across the ground ahead ----

function updateScythes(dt) {
  const G = Game, L = G.scythes;
  for (let i = L.length - 1; i >= 0; i--) {
    const c = L[i], d = c.def;
    c.t += dt;
    if (c.t <= d.sweep + dt) {
      const xa = c.x, u = clamp(c.t / d.sweep, 0, 1);
      c.x = c.dir > 0 ? lerp(-12, W + 12, u) : lerp(W + 12, -12, u);
      scytheCut(c, xa, c.x);
    }
    if (c.t >= d.sweep && c.twice && !c.back) {
      // the return stroke: back along the same line
      Object.assign(c, { back: true, t: 0, dir: -c.dir, x0: c.x, nx: c.x - c.dir * 20, done: new Set() });
      continue;
    }
    if (c.t >= d.sweep + 0.6) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

// Everything on the line between xa and xb takes the cut (once a stroke).
// Every 40 along it: a scorch mark, smoke, and (on a boss built on the
// ground) a blast's worth; above the clouds it cuts aircraft instead; on
// Thin Ice the ice melts along it, before anything on it burns.
function scytheCut(c, xa, xb) {
  const G = Game, d = c.def, y = groundY(c.d), lo = Math.min(xa, xb), hi = Math.max(xa, xb);
  // (the ice melts first, so a tank on the line goes through rather than burning)
  if (G.mission.onBlast) for (let x = Math.ceil(lo / 40) * 40; x <= hi; x += 40) G.mission.onBlast(G, x, y, 26);
  for (const o of G.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || c.done.has(o) || deckArmored(o)) continue;
    const hx = o.def.rect ? o.def.rect[0] : o.def.r, hy = o.def.rect ? o.def.rect[1] : o.def.r;
    if (Math.abs(o.sy - y) > hy + d.wid || o.sx + hx < lo || o.sx - hx > hi) continue;
    c.done.add(o);
    if (o.armored) { Sfx.ping(); o.flash = 0.03; continue; }
    damageGround(o, isBossPart(o) ? d.bossDmg : d.dmg);
    hitSpark(o.sx, o.sy, PC.amber);
  }
  if (G.mission.airBurst) {
    for (const e of G.air) {
      if (e.dead || c.done.has(e) || Math.abs(e.y - y) > e.def.r + d.wid || e.x + e.def.r < lo || e.x - e.def.r > hi) continue;
      c.done.add(e); damageAir(e, d.dmg); hitSpark(e.x, e.y, PC.amber);
    }
  }
  const gb = groundBoss();
  while (c.dir > 0 ? c.nx <= xb : c.nx >= xb) {
    const x = c.nx;
    c.nx += c.dir * 40;
    if (x < -6 || x > W + 6) continue;
    if (gb && gb.impl.blast) onBoss(d.bossDmg, k => gb.impl.blast(gb, x, y, 22, k));
    if (!G.mission.airBurst) {
      if (!onWater(x, c.d)) Terrain.decal(x, c.d, 26, decalScorch(20, 7));
      FX.add({ kind: 'smoke', x: x + rand(-6, 6), y: y + rand(-4, 4), vx: rand(-10, 10), vy: rand(-30, -10), size: rand(6, 9), grow: 16, life: rand(0.6, 1.0), alpha: 0.45, layer: 'low' });
    }
    FX.add({ kind: 'glow', spr: chance(0.5) ? SPR.glowO : SPR.glowY, x, y, size: 14, grow: 20, life: 0.3, alpha: 0.9, ground: !G.mission.airBurst, layer: 'low' });
  }
}

// Where the Scythe will cut: a faint line across the ground ahead of the jet,
// about a third of the screen wide, fading out toward its ends (dimmer while
// it has no charge)
function drawScytheGuide(ctx) {
  const p = Game.player, s = p.special;
  if (!p.alive || p.departing || !s || s.def.kind !== 'scythe') return;
  const y = Math.round(p.y - s.def.ahead), half = W / 4.8, n = 20, a0 = s.ammo > 0 ? 0.36 : 0.13;
  ctx.fillStyle = PC.amber;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * 2 - 1;
    ctx.globalAlpha = a0 * (1 - Math.abs(u) ** 3);
    ctx.fillRect(p.x - half + i * (2 * half / n), y - 1, 2 * half / n + 0.5, 2);
  }
  ctx.globalAlpha = a0;
  ctx.fillRect(p.x - 1, y - 4, 2, 8);
  ctx.globalAlpha = 1;
}

// The beam from the jet's belly to where it's cutting, and the cut itself:
// a white-hot line behind it that cools to orange and fades.
function drawScythes(ctx) {
  const G = Game, p = G.player;
  ctx.globalCompositeOperation = 'lighter';
  for (const c of G.scythes) {
    const d = c.def, y = groundY(c.d);
    // the cut: hot where the beam is, cooling behind it (time since the beam passed)
    const n = 14;
    for (let k = 0; k < n; k++) {
      const xa = lerp(c.x0, c.x, k / n), xb = lerp(c.x0, c.x, (k + 1) / n);
      const passed = (1 - (k + 0.5) / n) * Math.min(c.t, d.sweep) + Math.max(0, c.t - d.sweep);
      const f = clamp(1 - passed / 0.6, 0, 1);
      if (f <= 0) continue;
      ctx.globalAlpha = f * 0.8; ctx.strokeStyle = PC.orange; ctx.lineWidth = 7 * f + 2;
      ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
      ctx.globalAlpha = f; ctx.strokeStyle = f > 0.6 ? PC.hot : PC.amber; ctx.lineWidth = 2.5 * f + 0.5;
      ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
    }
    // the beam itself, while it sweeps
    if (c.t < d.sweep && p.alive && !p.departing) {
      const bx = p.x, by = p.y + 2, fl = rand(0.85, 1.15);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = PC.orange; ctx.lineWidth = 7 * fl;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(c.x, y); ctx.stroke();
      ctx.globalAlpha = 0.9; ctx.strokeStyle = PC.amber; ctx.lineWidth = 3.5 * fl;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(c.x, y); ctx.stroke();
      ctx.globalAlpha = 1; ctx.strokeStyle = PC.hot; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(c.x, y); ctx.stroke();
      ctx.drawImage(SPR.glowO.img, c.x - 22 * fl, y - 22 * fl, 44 * fl, 44 * fl);
      ctx.drawImage(SPR.glowY.img, c.x - 10, y - 10, 20, 20);
      ctx.drawImage(SPR.glowO.img, bx - 9, by - 9, 18, 18);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// ---- air strike: a flight of Republic bombers carpets the screen ----

function updateAirStrikes(dt) {
  const G = Game, L = G.airStrikes;
  for (let i = L.length - 1; i >= 0; i--) {
    const k = L[i], d = k.def;
    k.t += dt;
    if (!k.planes) {
      if (k.t < d.delay) continue;
      // line abreast across the screen, the middle pair a little ahead
      k.planes = Array.from({ length: d.planes }, (_, j) => ({
        x: (j + 0.5) * W / d.planes, y: H + 70 + Math.abs(j - (d.planes - 1) / 2) * 34, next: H - 30, ph: rand(0, TAU), trailT: 0,
      }));
      Sfx.flyby(); Sfx.woosh();
      G.shake(4);
    }
    const B = d.bomb || (d.bomb = { kind: 'stick', spr: 'ironBomb', fall: 0.55, radius: d.radius, dmg: d.dmg, bossDmg: d.bossDmg, blast: d.blast });
    let flying = false;
    for (const q of k.planes) {
      q.y -= d.speed * dt;
      if (q.y > -110) flying = true;
      while (q.y <= q.next && q.next > 24) {
        G.bombs.push(makeBomb(q.x + rand(-8, 8), q.y + 4, q.x + rand(-14, 14), q.next - 36, B));
        q.next -= d.step;
      }
      q.trailT -= dt;
      if (q.trailT <= 0 && q.y < H + 40 && q.y > -60) {
        q.trailT = 0.03;
        for (const ex of [-27, -13, 13, 27]) FX.add({ kind: 'smoke', spr: SPR.steam, x: q.x + ex, y: q.y + 14, vx: rand(-4, 4), vy: 20, size: 2.4, grow: 9, life: 0.7, alpha: 0.35, layer: 'high' });
      }
    }
    if (!flying) { L[i] = L[L.length - 1]; L.pop(); }
  }
}

// High overhead: their shadows sweep the ground well off to one side.
function drawAirStrikeShadows(ctx) {
  for (const k of Game.airStrikes) {
    if (!k.planes) continue;
    for (const q of k.planes) drawSpr(ctx, SPR.rBomber, q.x + 46, q.y + 70, 0, 0.92, 0.26, 1, 'shadow');
  }
}
function drawAirStrikes(ctx) {
  for (const k of Game.airStrikes) {
    if (!k.planes) continue;
    for (const q of k.planes) {
      if (q.y < -100 || q.y > H + 100) continue;
      ctx.globalCompositeOperation = 'lighter';
      const fl = rand(0.8, 1.2);
      for (const ex of [-27, -13, 13, 27]) ctx.drawImage(SPR.glowO.img, q.x + ex - 5 * fl, q.y + 13 - 5 * fl, 10 * fl, 10 * fl);
      ctx.globalCompositeOperation = 'source-over';
      drawSpr(ctx, SPR.rBomber, q.x, q.y + Math.sin(Game.t * 2 + q.ph) * 1.5, 0);
    }
  }
}

// ---- EMP ----

function empBurst(p, d) {
  const G = Game;
  G.empT = d.stun; G.empFlash = 0.7;
  FX.add({ kind: 'glow', spr: SPR.glowC, x: p.x, y: p.y, size: 60, grow: 700, life: 0.4, alpha: 0.9, layer: 'high' });
  FX.add({ kind: 'ring', x: p.x, y: p.y, size: 20, grow: 1500, life: 0.6, alpha: 0.95, layer: 'high', color: PC.blueHi });
  FX.add({ kind: 'ring', x: p.x, y: p.y, size: 10, grow: 1000, life: 0.75, alpha: 0.6, layer: 'high', color: PC.white });
  fizzleEnemyFire();
  // everything on screen takes a jolt; a boss and its guns take a heavier one (bossDmg)
  for (const e of G.air) if (!e.dead && e.y > -20 && e.y < H + 20) { damageAir(e, d.dmg); empSparks(e.x, e.y); }
  for (const o of G.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || o.sy < -20 || o.sy > H + 20 || deckArmored(o)) continue;
    damageGround(o, isBossPart(o) ? d.bossDmg : d.dmg); empSparks(o.sx, o.sy);
  }
  const b = G.boss;
  if (b && b.state !== 'dying' && b.y > -60) damageBoss(b, d.bossDmg);
  callout('emp');
  Sfx.emp(); G.shake(9);
}

function empSparks(x, y) {
  for (let k = 0; k < 5; k++) {
    const a = rand(0, TAU), sp = rand(60, 200);
    FX.add({ kind: 'spark', x: x + rand(-8, 8), y: y + rand(-8, 8), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 5, life: rand(0.2, 0.4), size: 1.4, color: PC.blueHi, layer: 'high', delay: rand(0, 0.15) });
  }
}

// Every enemy shell and missile in the air shorts out.
function fizzleEnemyFire() {
  for (const b of Game.eBullets) {
    if (b.dead) continue;
    b.dead = true;
    if (b.missile) explosion(b.x, b.y, 10);
    else FX.add({ kind: 'glow', spr: SPR.glowC, x: b.x, y: b.y, size: 6, grow: 10, life: 0.15, alpha: 0.8, layer: 'high' });
  }
}

// While the EMP lasts, whatever they fire fizzles as it leaves the barrel,
// and their machines spit sparks.
// ---- napalm: a strip of fire anchored to the ground ----

// The canister splashes forward along your path: a little behind where it
// lands, most of the strip ahead of it.
function napalmSplash(x, y, d, def) {
  const G = Game;
  if (G.mission.airBurst) {
    // no ground up here: it goes off as a fireball at altitude
    explosion(x, y, 44);
    for (let k = 0; k < 10; k++) FX.add({ kind: 'glow', spr: k % 2 ? SPR.glowO : SPR.glowY, x: x + rand(-40, 40), y: y + rand(-40, 40), size: rand(14, 24), grow: 30, life: rand(0.5, 0.9), alpha: 0.9, layer: 'high' });
    blastAir(x, y, 100, def.dps * def.burn * 0.6);
    Sfx.napalm();
    return;
  }
  const d0 = d - def.len * 0.2, d1 = d + def.len * 0.8;
  G.fires.push({ def, x, d0, d1, t: 0, life: def.burn, tickT: 0.05, flameT: 0, smokeT: 0, ph: rand(0, TAU) });
  explosion(x, y, 24, { ground: true });
  Sfx.napalm();
  G.shake(4);
  const seg = 5;
  for (let k = 0; k < seg; k++) {
    const dd = lerp(d0, d1, (k + 0.5) / seg);
    if (!onWater(x, dd)) Terrain.decal(x, dd, def.wid + def.len / seg, decalScorch(def.wid, def.len / seg / 2 + 6));
  }
  // (Thin Ice: the fuel burns straight through, along the strip)
  if (G.mission.onBlast) for (let k = 0; k < 4; k++) G.mission.onBlast(G, x, groundY(lerp(d0, d1, (k + 0.5) / 4)), def.wid * 1.6);
}

function updateFires(dt) {
  const L = Game.fires;
  for (let i = L.length - 1; i >= 0; i--) {
    const f = L[i], def = f.def;
    f.t += dt;
    const top = groundY(f.d1), bot = groundY(f.d0), k = fireStrength(f);
    f.flameT -= dt;
    if (f.flameT <= 0 && bot > -20 && top < H + 20) {
      f.flameT = 0.035;
      for (let j = 0; j < 3; j++) {
        const y = rand(top, bot), x = f.x + rand(-def.wid, def.wid) * 0.85;
        FX.add({ kind: 'glow', spr: chance(0.55) ? SPR.glowO : SPR.glowY, x, y, vy: rand(-30, -10), size: rand(8, 16) * k, grow: 18, life: rand(0.25, 0.5), alpha: 0.85 * k, ground: true, layer: 'low' });
      }
      f.smokeT -= 0.035;
      if (f.smokeT <= 0) {
        f.smokeT = 0.12;
        FX.add({ kind: 'smoke', x: f.x + rand(-def.wid, def.wid), y: rand(top, bot), vx: rand(-10, 10), vy: rand(-25, -5), size: 8, grow: 22, life: rand(0.9, 1.5), alpha: 0.45 * k, layer: 'high' });
      }
    }
    f.tickT -= dt;
    if (f.tickT <= 0) { f.tickT += 0.2; burnStrip(f, def.dps * 0.2); }
    if (f.t >= f.life) { L[i] = L[L.length - 1]; L.pop(); }
  }
}
// flares up fast, burns steady, dies down over the last second
const fireStrength = f => clamp(f.t / 0.15, 0, 1) * clamp((f.life - f.t) / 1.0, 0, 1);

// Everything on the ground inside the strip takes a tick of burn.
function burnStrip(f, dmg) {
  const top = groundY(f.d1), bot = groundY(f.d0), w = f.def.wid;
  for (const o of Game.ground) {
    if (o.dead || !o.active || o.sinking !== undefined || deckArmored(o)) continue;
    const hx = o.def.rect ? o.def.rect[0] : o.def.r, hy = o.def.rect ? o.def.rect[1] : o.def.r;
    if (Math.abs(o.sx - f.x) > w + hx * 0.8 || o.sy < top - hy * 0.8 || o.sy > bot + hy * 0.8) continue;
    damageGround(o, dmg);
  }
  // a boss on the ground burns along the strip, a blast's worth at a time
  const gb = groundBoss();
  if (gb && gb.impl.blast) {
    for (let y = Math.max(top, -40); y <= Math.min(bot, H + 40); y += w * 1.5) onBoss(dmg, k => gb.impl.blast(gb, f.x, y, w * 0.75, k));
  }
}

function drawFires(ctx) {
  ctx.globalCompositeOperation = 'lighter';
  for (const f of Game.fires) {
    const top = groundY(f.d1), bot = groundY(f.d0), k = fireStrength(f), w = f.def.wid;
    if (bot < -40 || top > H + 40) continue;
    const n = Math.ceil((bot - top) / 22);
    for (let i = 0; i <= n; i++) {
      const y = lerp(top, bot, i / n), fl = 0.75 + 0.25 * Math.sin(Game.t * 17 + i * 1.9 + f.ph);
      const s = w * 2.3 * fl * k;
      ctx.globalAlpha = 0.55 * k;
      ctx.drawImage(SPR.glowO.img, f.x - s / 2 + Math.sin(i * 2.3 + f.ph) * 5, y - s / 2, s, s);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// a long smear of soot along a burned strip
function decalScorch(hw, hl, seed = Math.random() * 1e9) {
  return (g, x, y) => {
    const R = makeRng(seed | 0);
    g.save(); g.translate(x, y); g.scale(1, hl / hw);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, hw * 1.2);
    gr.addColorStop(0, 'rgba(16,12,8,0.75)');
    gr.addColorStop(0.6, 'rgba(26,19,11,0.45)');
    gr.addColorStop(1, 'rgba(26,19,11,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, hw * 1.2, 0, TAU); g.fill();
    g.restore();
    g.fillStyle = 'rgba(12,9,6,0.7)';
    for (let i = 0; i < hl * 0.5; i++) g.fillRect(x + R.range(-hw, hw), y + R.range(-hl, hl), R.range(2, 4), R.range(2, 4));
  };
}

function updateEmp(dt) {
  const G = Game;
  G.empFlash = Math.max(0, (G.empFlash || 0) - dt);
  if (!(G.empT > 0)) return;
  G.empT -= dt;
  fizzleEnemyFire();
  if (chance(dt * 14)) {
    const pool = G.air.filter(e => !e.dead && e.y > 0 && e.y < H);
    for (const o of G.ground) if (o.active && !o.dead && o.sy > 0 && o.sy < H) pool.push({ x: o.sx, y: o.sy });
    if (pool.length) { const e = pick(pool); empSparks(e.x, e.y); }
  }
}

// ============================== DRAWING ====================================

function drawPlayerMissiles(ctx) {
  for (const m of Game.pMissiles) {
    if (m.kind === 'flak') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowO.img, m.x - 7, m.y - 7, 14, 14);
      ctx.globalCompositeOperation = 'source-over';
      drawSpr(ctx, SPR.pFlak, m.x, m.y, m.rot);
      continue;
    }
    const spr = SPR[m.def.spr] || (m.def.seek ? SPR.pSeeker : SPR.pRocket);
    // point it along its actual track while it's still sliding sideways
    const rot = m.rot + clamp(Math.atan2(m.drift, m.speed), -0.45, 0.45);
    const small = spr === SPR.pMini || spr === SPR.pMicro;
    drawSpr(ctx, spr, m.x + 12, m.y + 18, rot, 0.9, 0.28, 1, 'shadow');
    if (m.t > m.def.ignite) drawFlame(ctx, m.x, m.y, rot, small ? 10 : 14, small ? 0.7 : 1);
    drawSpr(ctx, spr, m.x, m.y, rot);
  }
}

function drawFlame(ctx, x, y, rot, back, s) {
  ctx.globalCompositeOperation = 'lighter';
  const fl = rand(0.8, 1.2) * s, tx = x - Math.sin(rot) * back, ty = y + Math.cos(rot) * back;
  ctx.drawImage(SPR.glowO.img, tx - 8 * fl, ty - 8 * fl, 16 * fl, 16 * fl);
  ctx.drawImage(SPR.glowY.img, tx - 4 * s, ty - 4 * s, 8 * s, 8 * s);
  ctx.globalCompositeOperation = 'source-over';
}

function drawOrdnance(ctx) {
  for (const m of Game.pOrd) {
    if (m.kind === 'rocket') {
      drawSpr(ctx, SPR.pGRocket, m.x + 10, m.y + 14, m.rot, 0.9, 0.28, 1, 'shadow');
      drawFlame(ctx, m.x, m.y, m.rot, 12, 0.9);
      drawSpr(ctx, SPR.pGRocket, m.x, m.y, m.rot);
    } else if (m.kind === 'jdam') {
      // a glide bomb dropping toward the ground: its shadow closes in under it
      const u = clamp(m.t / m.def.life, 0, 1), off = 1 - u;
      drawSpr(ctx, SPR.pJdam, m.x + 16 * off + 3, m.y + 26 * off + 4, m.rot, 0.9, 0.3, 1, 'shadow');
      drawSpr(ctx, SPR.pJdam, m.x, m.y, m.rot, 1 - 0.25 * u);
    } else {
      drawSpr(ctx, SPR.sub, m.x, m.y, m.rot);
    }
  }
}

function drawBombs(ctx) {
  for (const b of Game.bombs) {
    const spr = SPR[b.def.spr] || SPR.bomblet;
    const sc = 1 - 0.45 * b.u, off = 1 - b.u;
    const rot = b.spin ? b.spin * b.t : 0;   // a napalm can tumbles
    drawSpr(ctx, spr, b.x + 14 * off + 2, b.y + 22 * off + 3, rot, sc, 0.32, 1, 'shadow');
    drawSpr(ctx, spr, b.x, b.y, rot, sc);
  }
}

function drawDrones(ctx) {
  const p = Game.player, D = p.alive && p.main.drones;
  if (!D) return;
  for (const dr of D.list) {
    if (D.t < 2 && Math.floor(D.t * 10) % 2) continue;   // about to head home
    drawSpr(ctx, SPR.drone, dr.x + 14, dr.y + 22, dr.rot, 0.85, 0.3, 1, 'shadow');
    ctx.globalCompositeOperation = 'lighter';
    const fl = rand(0.8, 1.2), bx = dr.x - Math.sin(dr.rot) * 10, by = dr.y + Math.cos(dr.rot) * 10;
    ctx.drawImage(SPR.glowC.img, bx - 6 * fl, by - 6 * fl, 12 * fl, 12 * fl);
    if (dr.flash > 0) ctx.drawImage(SPR.glowY.img, dr.x + Math.sin(dr.rot) * 13 - 6, dr.y - Math.cos(dr.rot) * 13 - 6, 12, 12);
    ctx.globalCompositeOperation = 'source-over';
    drawSpr(ctx, SPR.drone, dr.x, dr.y, dr.rot);
  }
}

// ============================== BEAMS & MARKS ==============================

function updateBeams(dt) {
  for (const L of [Game.beams, Game.zaps]) {
    for (let i = L.length - 1; i >= 0; i--) { L[i].t += dt; if (L[i].t > L[i].life) L.splice(i, 1); }
  }
}

function drawBeams(ctx) {
  drawTrackerLaser(ctx);
  for (const b of Game.beams) {
    const f = b.t / b.life;
    if (b.trk) {
      // the tracking railgun's slug: a white-hot line along the turret's angle
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (1 - f) * 0.8; ctx.strokeStyle = PC.blue; ctx.lineWidth = 9 * (1 - f) + 2;
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke();
      ctx.globalAlpha = 1 - f; ctx.strokeStyle = f < 0.4 ? PC.hot : PC.blueHi; ctx.lineWidth = 3 * (1 - f) + 1.5;
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(b.x1, b.y1); ctx.stroke();
      ctx.drawImage(SPR.glowC.img, b.x0 - 14, b.y0 - 14, 28, 28);
      ctx.drawImage(SPR.glowC.img, b.x1 - 16, b.y1 - 16, 32, 32);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      continue;
    }
    const x = Math.round(b.x / 2) * 2, h = b.y0 - b.y1;
    if (b.rail) {
      // a white-hot line that thins to a fading blue trace
      ctx.globalAlpha = 1 - f;
      const k = f < 0.3 ? 3 : f < 0.6 ? 1 : 0;
      ctx.fillStyle = PC.blue; ctx.fillRect(x - 3 - k, b.y1, 6 + k * 2, h);
      ctx.fillStyle = PC.blueHi; ctx.fillRect(x - 2 - k, b.y1, 4 + k * 2, h);
      if (f < 0.5) { ctx.fillStyle = PC.hot; ctx.fillRect(x - 1 - (k > 1 ? 1 : 0), b.y1, 2 + (k > 1 ? 2 : 0), h); }
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(SPR.glowC.img, x - 18, b.y0 - 18, 36, 36);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      continue;
    }
    // each pulse starts fat and thins out as it fades
    const k = f < 0.5 ? 2 : 0;
    ctx.globalAlpha = 1 - 0.6 * f;
    ctx.fillStyle = PC.blue; ctx.fillRect(x - 4 - k, b.y1, 8 + k * 2, h);
    ctx.fillStyle = PC.blueHi; ctx.fillRect(x - 2 - k, b.y1, 4 + k * 2, h);
    ctx.fillStyle = PC.white; ctx.fillRect(x - 1, b.y1 + 2, 2, h - 2);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(SPR.glowC.img, x - 12, b.y0 - 12, 24, 24);
    if (b.y1 > 0) ctx.drawImage(SPR.glowC.img, x - 14, b.y1 - 14, 28, 28);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  drawZaps(ctx);
}

// The tracking railgun's targeting laser: a thin blue line from the turret to
// its target (or the top of the screen), brightening as it settles on it and
// as the next slug comes ready.
function drawTrackerLaser(ctx) {
  const G = Game, p = G.player;
  if (!p || !p.alive || !p.gun || !p.gun.trk || G.state === 'complete' || p.departing) return;
  const a = p.gunAng, dx = Math.sin(a), dy = -Math.cos(a), m = turretMuzzle(p, GUN_TURRET.tracker), x0 = m.x, y0 = m.y;
  const t = p.autoTarget;
  const on = t && Math.abs(angleDiff(headingOf(t.x - x0, t.y - y0), a)) < 0.05;
  const len = on ? Math.hypot(t.x - x0, t.y - y0) : 1400;
  const ready = p.overheat ? 0 : clamp(1 - p.fireCD / p.gun.rate, 0, 1);
  const x1 = x0 + dx * len, y1 = y0 + dy * len;
  ctx.globalAlpha = 0.4; ctx.strokeStyle = '#000'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.globalAlpha = p.overheat ? 0.35 : on ? 0.95 : 0.7;
  ctx.strokeStyle = on ? PC.blueHi : PC.blue; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.globalAlpha = 1;
  if (on) {
    ctx.globalCompositeOperation = 'lighter';
    if (!p.overheat) {
      // a soft glow along the line as the next slug comes ready
      ctx.globalAlpha = 0.15 + 0.3 * ready; ctx.strokeStyle = PC.blueHi; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const s = 8 + 6 * ready;
    ctx.drawImage(SPR.glowC.img, t.x - s, t.y - s, s * 2, s * 2);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Lightning from the arc projector (jagged, redrawn every frame) and the
// point-defence laser's snap (a straight red line).
function drawZaps(ctx) {
  for (const z of Game.zaps) {
    const f = z.t / z.life;
    ctx.globalAlpha = 1 - f * 0.7;
    if (z.kind === 'pd') {
      const [[x0, y0], [x1, y1]] = z.pts;
      ctx.strokeStyle = PC.redHi; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = PC.hot; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.globalAlpha = 1;
      continue;
    }
    // the bolt stays rooted on the jet if you move while it's still lit
    const p = Game.player;
    if (z.fromJet && p.alive) z.pts[0] = [p.x, p.y - 30];
    const path = [];
    for (let i = 1; i < z.pts.length; i++) {
      const [ax, ay] = z.pts[i - 1], [bx, by] = z.pts[i];
      const len = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(len / 22));
      const nx = -(by - ay) / (len || 1), ny = (bx - ax) / (len || 1);
      for (let k = 0; k < n; k++) {
        const u = k / n, j = k === 0 ? 0 : rand(-12, 12);
        path.push([ax + (bx - ax) * u + nx * j, ay + (by - ay) * u + ny * j]);
      }
    }
    path.push(z.pts[z.pts.length - 1]);
    for (const [w, c] of [[8, PC.blue], [4, PC.blueHi], [2, PC.hot]]) {
      ctx.strokeStyle = c; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(path[0][0], path[0][1]);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y] of z.pts) ctx.drawImage(SPR.glowC.img, x - 14, y - 14, 28, 28);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
}

// Target brackets: amber for the auto-gun, red diamonds for missile locks,
// amber diamonds for guided bombs.
function drawAimMarks(ctx) {
  const p = Game.player;
  if (!p.alive) return;
  ctx.setTransform(1, 0, 0, 1, Render.ox, Render.oy);
  if (p.gun.track && !p.gun.trk && p.autoTarget) bracket(ctx, p.autoTarget.x * PX, p.autoTarget.y * PX, markSize(p.autoTarget.ref), PC.amber);
  // volley locks: a box that snaps in onto the target, a pip for each lock on it
  const painted = new Map();
  for (const L of p.main.locks || []) {
    const n = (painted.get(L.ref) || 0) + 1;
    painted.set(L.ref, n);
    const r = markSize(L.ref) + 1, snap = Math.round(clamp(1 - L.t / 0.12, 0, 1) * 8);
    const cx = Math.round(L.x * PX), cy = Math.round(L.y * PX);
    if (n === 1) {
      ctx.fillStyle = PC.redHi;
      const R = r + snap;
      ctx.fillRect(cx - R, cy - R, R * 2 + 1, 1); ctx.fillRect(cx - R, cy + R, R * 2 + 1, 1);
      ctx.fillRect(cx - R, cy - R, 1, R * 2 + 1); ctx.fillRect(cx + R, cy - R, 1, R * 2 + 1);
    }
    ctx.fillStyle = PC.yellow;
    ctx.fillRect(cx - r + (n - 1) * 3, cy + r + 2, 2, 2);
  }
  const seen = new Set();
  for (const m of Game.pMissiles) {
    if (!m.lock || seen.has(m.lock)) continue;
    seen.add(m.lock);
    diamond(ctx, m.lx * PX, m.ly * PX, markSize(m.lock) + 2, PC.redHi);
  }
  for (const m of Game.pOrd) {
    if (!m.lock || seen.has(m.lock)) continue;
    seen.add(m.lock);
    diamond(ctx, m.lx * PX, m.ly * PX, markSize(m.lock) + 2, PC.amber);
  }
  ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
}
// half-size of a target in game pixels, so marks sit just outside it
function markSize(ref) {
  const d = ref.def;
  const r = !d ? (ref.turrets ? 24 : 13) : d.rect ? Math.max(d.rect[0], d.rect[1]) * 0.6 : d.r;
  return Math.round(clamp(r * PX + 3, 7, 26));
}
function bracket(ctx, cx, cy, r, color) {
  cx = Math.round(cx); cy = Math.round(cy);
  ctx.fillStyle = color;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const x = cx + sx * r, y = cy + sy * r;
    ctx.fillRect(sx < 0 ? x : x - 2, y, 3, 1);
    ctx.fillRect(x, sy < 0 ? y : y - 2, 1, 3);
  }
}
function diamond(ctx, cx, cy, r, color) {
  cx = Math.round(cx); cy = Math.round(cy);
  ctx.fillStyle = color;
  for (let i = -r; i <= r; i++) {
    const k = r - Math.abs(i);
    // just the four tips of the diamond
    if (Math.abs(i) > r - 4 || Math.abs(i) < 3) { ctx.fillRect(cx + i, cy - k, 1, 1); ctx.fillRect(cx + i, cy + k, 1, 1); }
  }
}
