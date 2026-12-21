'use strict';
// ===========================================================================
// Intelligence: the enemy forces on file. Every regular Directorate type you
// destroy in the campaign goes on file in your pilot file (campaign.codex:
// kind -> how many), and the Intelligence screen on the hub lists them with
// their HP and what they carry. Bosses aren't listed. Freeplay shows the lot;
// the simulator records nothing.
// ===========================================================================

// Damage is per hit to you on Normal. "(at our units)" marks attacks that only
// go for the friendly units you're protecting.
const CODEX_UNITS = [
  // ============================== AIR ==============================
  { kind: 'dart', also: ['jet'], group: 'air', name: 'Dart', des: 'JF-1', role: 'Light fighter', hp: 3,
    attacks: [['Nose gun', 'Aimed round, 6'], ['Strafing run', 'Strafes an escorted transport once, 50 (at our units)']],
    note: 'Comes in flights of four to six: dives, U-turns, weaves and crossings. Parked Darts on airfields have 4 HP and are harmless.' },
  { kind: 'hornet', also: [], group: 'air', name: 'Hornet', des: 'SK-1', role: 'Hover gunship', hp: 11,
    attacks: [['Twin cannon', 'Fan of 3 rounds, 6 each'], ['Strafing run', 'Strafes an escorted vehicle once, 50 (at our units)']],
    note: 'Drops in, hovers and sways across the screen for a few seconds, then sinks away.' },
  { kind: 'raven', also: [], group: 'air', name: 'Raven', des: 'SK-2', role: 'Flying-wing bomber', hp: 150,
    attacks: [['Wing guns', '2 aimed rounds, 6 each'], ['Belly battery', 'Fan of 9 rounds straight down, 7 each'], ['Bomb run', 'Bombs a position of ours it passes over, 100 (at our units)']],
    note: 'Slow and tough; alternates its two gun patterns. Bomb-run Ravens are lighter (70 HP, 80 on some later missions).' },
  { kind: 'lancer', also: [], group: 'air', name: 'Lancer', des: 'SK-3', role: 'Missile strike fighter', hp: 24,
    attacks: [['Wing missiles', 'Pair of homing missiles, 16 each'], ['Guns', '2 aimed rounds, 6 each, three times between missile pairs'], ['Marked missiles', 'Pair of slow homing missiles, 50 each (at our units)']],
    note: 'Hovers high and alternates a missile pair with three gun bursts. Shoot the missiles down or flare them.' },
  { kind: 'vulture', also: [], group: 'air', name: 'Vulture', des: 'SK-5', role: 'Armored heavy fighter', hp: 70,
    attacks: [['Flak gun', 'Flak shell: 10 on a direct hit, bursts into 8 fragments of 4'], ['Twin cannon', 'Two fans of 3 rounds, 6 each'], ['Missiles', 'Pair of homing missiles, 16 each']],
    note: 'Holds a long strafing hover and cycles all three weapons. Ramming it costs 25.' },
  { kind: 'owl', also: [], group: 'air', name: 'Owl', des: 'JF-4', role: 'Night fighter', hp: 30,
    attacks: [['Guns from astern', 'Bursts of 3 aimed rounds, 6 each, while it climbs up behind you'], ['Missiles', 'Pair of homing missiles, 16 each, after it loops over'], ['Guns head-on', 'Bursts of 4 aimed rounds, 6 each']],
    note: 'Climbs in from below on radar; a marker on the bottom edge shows where. Slide sideways as it passes.' },
  { kind: 'thunder', also: [], group: 'air', name: 'Thunderhead', des: 'SK-6', role: 'Heavy bomber', hp: 260,
    attacks: [['Nose gun', 'Bursts of 3 rounds, 5 each, at anything ahead of (below) it'], ['Tail gun', 'Bursts of 4 rounds, 5 each, at anything behind (above) it']],
    note: 'Flies straight down the screen. Come at it from the side: abeam, neither gun can reach you. Ramming it costs 25.' },
  { kind: 'cbgun', also: [], group: 'air', name: 'Bastion', des: 'GB-6', role: 'Escort gunship', hp: 380,
    attacks: [['Tail gun', 'Bursts of 4 rounds, 5 each, at anything behind (below) it'], ['Nose gun', 'Bursts of 3 rounds, 5 each, at anything ahead of (above) it'], ['Dorsal turret', 'Flak shell: 10 on a direct hit, bursts into fragments']],
    note: 'Flies the same way you do, slower, so you overtake it from behind. Abeam, neither gun can reach you. Ramming it costs 25.' },
  { kind: 'cbpicket', also: [], group: 'air', name: 'Watchman', des: 'AW-9', role: 'Radar picket', hp: 340,
    attacks: [['Dorsal gun', 'Bursts of 3 aimed rounds, 6 each'], ['Radar', 'From the moment it is in view, calls a Spark up out of the cloud at you every 0.8 s']],
    note: 'Crosses the top of the screen fast, with Sabres flying escort. Sparks come up thicker as one comes on station; if it goes down, its escort breaks and comes for you.' },
  { kind: 'cbspark', also: [], group: 'air', name: 'Spark', des: 'RK-2', role: 'Rocket interceptor', hp: 30,
    attacks: [['Rockets', 'A pair of fast rockets, 6 each, straight at you']],
    note: 'A dark patch on the cloud deck marks where one will burst out. It climbs, fires once and boosts away.' },
  { kind: 'sabre', also: ['scramble'], group: 'air', name: 'Sabre', des: 'JF-6', role: 'Interceptor', hp: 40,
    attacks: [['Twin cannon', '3 quick twin bursts, 6 rounds of 6'], ['Missile', 'Sometimes one homing missile, 16']],
    note: 'One fast diving pass, a burst, then it climbs out the side. Sabres caught rolling on the runway have 30 HP and cannot fire.' },
  { kind: 'kite', also: [], group: 'air', name: 'Kite', des: 'JF-8', role: 'Laser fighter', hp: 44,
    attacks: [['Laser', 'Aim line, lock, then a 0.4 s beam: 7 every 0.14 s while you are in it; two shots a visit']],
    note: 'Drops to a spot, creeps its aim line after you, locks, burns and climbs away. Get off the line when it turns solid.' },
  { kind: 'ghost', also: [], group: 'air', name: 'Ghost', des: 'JF-9', role: 'Stealth night fighter', hp: 44,
    attacks: [['Twin cannon', 'Bursts of 4 paired shots (8 rounds, 6 each), up to 4 bursts']],
    note: 'Nearly invisible: it shows only when your radar sweep passes it, when it fires, or when it is hit.' },
  { kind: 'mite', also: [], group: 'air', name: 'Mite', des: 'UD-3', role: 'Swarm drone', hp: 5,
    attacks: [['Sniper gun', 'Aimed round, 4'], ['Collision', '6 if it rams you'], ['Suicide dive', 'Blows up on one of our units, 20 (at our units)']],
    note: 'Flocks circle you and snipe, or dive on something of ours. They leave after about ten seconds.' },
  { kind: 'drover', also: [], group: 'air', name: 'Drover', des: 'UD-6', role: 'Drone carrier', hp: 110,
    attacks: [['Drone flock', 'Releases 6 Mites that dive on a marked building, 20 each (at our units)']],
    note: 'Fat and unarmed. Bring it down before its marker closes and the flock goes down with it.' },

  // ============================== ARMOR ==============================
  { kind: 'tank', also: ['atank'], group: 'armor', name: 'Grinder', des: 'KP-2', role: 'Battle tank', hp: 24,
    attacks: [['Turret cannon', 'Aimed shell, 10'], ['Called fire', 'At Greywater: 2 marked shells, 50 each (at our units)']],
    note: 'Rolls in road columns or sits dug in. Like every ground gun, it only fires at targets ahead of it.' },
  { kind: 'htank', also: ['ahtank'], group: 'armor', name: 'Brute', des: 'KP-4', role: 'Heavy tank', hp: 90,
    attacks: [['Heavy cannon', '2 aimed shells in quick succession, 8 each'], ['Called fire', 'On some missions: 2 marked shells, 50 each (at our units)']],
    note: 'Slow turret, thick hide. Also rolls out of blast doors at the Undercroft and drives across the ice at Thin Ice.' },
  { kind: 'demo', also: [], group: 'armor', name: 'Petard', des: 'LK-4', role: 'Demolition truck', hp: 18,
    attacks: [['Ramming charge', 'Drives in and blows up on a vehicle, 100 (at our units)']],
    note: 'Loaded to the roof with charges and controlled by remote. A chevron at the screen edge warns where it will come in.' },
  { kind: 'mammoth', also: [], group: 'armor', name: 'Mammoth', des: 'KP-7', role: 'Super-heavy tank', hp: 240,
    attacks: [['Main gun', '2 heavy shells, 12 each'], ['Coaxial gun', 'Fan of 3 rounds, 5 each'], ['Gun laying', 'Marked shell, 100 (at our units); 110 damage while it aims spoils the shot']],
    note: 'Some advance on our armor, some sit dug in. Too tough to kill in time, so hit it hard to spoil its aim.' },
  { kind: 'hunter', also: [], group: 'armor', name: 'Hunter', des: 'KP-6', role: 'Tank hunter', hp: 80,
    attacks: [['Cannon', 'Aimed shell, 9, while it drives in'], ['Gun laying', '2 marked shells, 50 each, at the rescue helicopter (at our units)']],
    note: 'Drives out of the woods to a firing point around Dustoff One, then shells it.' },
  { kind: 'wtank', also: [], group: 'armor', name: 'Palisade', des: 'KP-9', role: 'Warded heavy tank', hp: 100,
    attacks: [['Heavy cannon', '2 aimed shells in quick succession, 8 each']],
    note: 'Carries its own ward (50) that soaks up damage first and recharges after a few seconds left alone.' },
  { kind: 'setorch', also: [], group: 'armor', name: 'Brand', des: 'KP-12', role: 'Torch half-track', hp: 40,
    attacks: [['Pintle gun', 'Bursts of 3 rounds, 5 each']],
    note: 'Drives off up the road setting the fields alight either side of it. Its flame tank is for the valley, not for you.' },
  { kind: 'rrcart', also: [], group: 'armor', name: 'Ferret', des: 'KP-11', role: 'Armored rail trolley', hp: 44,
    attacks: [['Quad gun', 'Bursts of 4 rounds, 5 each']],
    note: 'Runs down the ring railway at you, firing as it comes.' },

  // ============================== ARTILLERY ==============================
  { kind: 'howitzer', also: [], group: 'artillery', name: 'Hammer', des: 'HK-1', role: 'Field howitzer', hp: 40,
    attacks: [['Ranged shell', 'Marked shell, 100 (at our units)']],
    note: 'Never fires at you: it swings onto a position of ours and fires when the marker closes.' },
  { kind: 'hailstorm', also: [], group: 'artillery', name: 'Hailstorm', des: 'HK-2', role: 'Flak rocket truck', hp: 44,
    attacks: [['Rocket ripple', '4 flak rockets around where you were: 10 on a direct hit, each bursts into 6 fragments of 4']],
    note: 'The pod glows for half a second, then saturates the area you were in. Keep moving.' },
  { kind: 'spg', also: [], group: 'artillery', name: 'Bulldog', des: 'HK-3', role: 'Self-propelled gun', hp: 45,
    attacks: [['Heavy gun', '2 heavy shells, 9 each'], ['Barrage', 'Marked shell, 100 (at our units)']],
    note: 'In a barrage it ranges on our trenches or column; dug in, it fights you.' },
  { kind: 'howler', also: [], group: 'artillery', name: 'Howler', des: 'HK-4', role: 'Rocket truck', hp: 50,
    attacks: [['Seekers', 'Pair of homing missiles, 16 each'], ['Barrage', '4 marked rockets in two pairs, 50 each (at our units)']],
    note: 'Ripples marked rockets at our lines, or seekers at you when parked.' },
  { kind: 'kgun', also: ['kgunp'], group: 'artillery', name: 'Kessel', des: 'HK-5', role: 'Railway gun', hp: 150,
    attacks: [['Rail gun', '2 heavy marked shells, 100 each (at our units)']],
    note: 'Rolls in on the lateral line, brakes, fires twice and rolls away. The ones parked in the sidings are inert.' },
  { kind: 'mortar', also: [], group: 'artillery', name: 'Thumper', des: 'HK-6', role: 'Mortar pit', hp: 30,
    attacks: [['Mortar', '2 marked rounds, 50 each (at our units)']],
    note: 'Dug in beside the road, it ranges on the engineer column. Never fires at you.' },
  { kind: 'atgun', also: [], group: 'artillery', name: 'Pike', des: 'HK-7', role: 'Anti-tank gun', hp: 34,
    attacks: [['Anti-tank gun', '2 marked rounds, 50 each (at our units)']],
    note: 'Hidden in the wire, it ranges on our tanks. Never fires at you.' },
  { kind: 'ripsaw', also: [], group: 'artillery', name: 'Ripsaw', des: 'HK-8', role: 'Rocket artillery truck', hp: 60,
    attacks: [['Rocket salvo', '5 target circles around and ahead of you: 12 each when they land']],
    note: 'Marks where you are heading every 6 to 7 seconds; the rings close in about 1.5 s.' },
  { kind: 'tibat', also: [], group: 'artillery', name: 'Rampart', des: 'HK-10', role: 'Shore battery', hp: 130,
    attacks: [['Flak fan', 'Fan of 3 rounds, 6 each'], ['Shore gun', '2 marked shells, 50 each (at our units)']],
    note: 'Concrete casemate on the bank that ranges on our column or ships, and throws flak at you between.' },
  { kind: 'swgun', also: [], group: 'artillery', name: 'Breaker', des: 'HK-12', role: 'Quayside coast gun', hp: 70,
    attacks: [['Coast gun', 'A heavy round (10) between two lighter ones (6 each)'], ['Boat shelling', '2 shells at a landing craft, 50 each (at our units)']],
    note: 'Dug in along the Sturmhaven quays. It turns on the boats whenever they come in range.' },
  { kind: 'swcase', also: [], group: 'artillery', name: 'Bastion', des: 'HK-13', role: 'Seawall casemate', hp: 60,
    attacks: [['Embrasure guns', 'A fan of 4 rounds, 6 each'], ['Beach fire', '2 shells at a beaching craft, 50 each (at our units)']],
    note: 'Built into the Seawall facing the sea. It only fires at you once you are past it.' },
  { kind: 'swturret', also: [], group: 'artillery', name: 'Sturm', des: 'HK-14', role: 'Twin-gun coast turret', hp: 340,
    attacks: [['Twin flak', '2 flak shells around you: 10 on a direct hit, bursts into 10 fragments of 4'], ['Heavy shell', 'A marked shell at a landing craft that sinks it outright (at our units)']],
    note: 'Batterie Sturm, on the point at Sturmhaven. Kill it before its marker closes.' },

  // ============================== AIR DEFENCE ==============================
  { kind: 'aa', also: [], group: 'airdef', name: 'Rattler', des: 'FL-1', role: 'Light AA gun', hp: 9,
    attacks: [['Gun', 'Bursts of 3 aimed rounds, 5 each']],
    note: 'Fragile, quick-turning emplacement found everywhere.' },
  { kind: 'bunker', also: [], group: 'airdef', name: 'Burrow', des: 'FL-2', role: 'Gun bunker', hp: 15,
    attacks: [['Gun', 'Fan of 3 rounds, 6 each']],
    note: 'Concrete gun bunker on beaches and in strongpoints.' },
  { kind: 'sam', also: [], group: 'airdef', name: 'Spike', des: 'FL-3', role: 'SAM launcher', hp: 10,
    attacks: [['Missile', 'Homing missile, 16']],
    note: 'Fires every 4 to 6 seconds. Fragile, and the missile can be shot down or flared.' },
  { kind: 'flak', also: [], group: 'airdef', name: 'Scythe', des: 'FL-4', role: 'Quad flak gun', hp: 30,
    attacks: [['Quad flak', 'Bursts of 4 scattered rounds, 5 each'], ['Flak trap', 'At Lifeline: 2 marked shells, 50 each, at Dustoff One (at our units)']],
    note: 'Mobile quad gun; it often rides in armor columns.' },
  { kind: 'slight', also: ['lljlamp'], group: 'airdef', name: 'Glare', des: 'FL-5', role: 'Searchlight', hp: 7,
    attacks: [['Searchlight', 'No damage; while it holds you, every ground gun fires 1.7x faster']],
    note: 'Sweeps a cone at night and locks on if you fly into it. Break out sideways or shoot out the lamp. Corvettes carry one too.' },
  { kind: 'llmaster', also: [], group: 'airdef', name: 'Lodestar', des: 'FL-15', role: 'Master searchlight', hp: 60,
    attacks: [['Master beam', 'No damage; finds you fast and holds on, and swings every searchlight near it onto you']],
    note: 'A radar-laid blue lamp with a longer, wider beam. While any lamp holds you, every ground gun fires 1.7x faster.' },
  { kind: 'llsquall', also: [], group: 'airdef', name: 'Squall', des: 'RF-10', role: 'Rocket flak', hp: 110,
    attacks: [['Rocket ripple', 'Fan of 6 rockets, 6 each, every 4.6 to 5.4 s, faster while you are lit']],
    note: 'Fires only while you are ahead of it. The fan is aimed where you are: slide out to the side of it.' },
  { kind: 'stwradar', also: [], group: 'airdef', name: 'Stormeye', des: 'RD-12', role: 'Radar flak director', hp: 150,
    attacks: [['Radar-laid flak', 'Flak shell led to where you are heading: 10 on a direct hit, bursts into 10 fragments of 4, every 3.2 to 4 s']],
    note: 'Sees through cloud. A scan line runs from the dish to you while it holds you. Fires only while you are ahead of it.' },
  { kind: 'ftower', also: [], group: 'airdef', name: 'Steeple', des: 'FL-6', role: 'Flak tower', hp: 50,
    attacks: [['Quad flak', 'Bursts of 5 scattered rounds, 5 each']],
    note: 'A quad gun on a concrete tower, guarding dams, yards and airfields.' },
  { kind: 'rrflak', also: [], group: 'airdef', name: 'Rattle', des: 'FL-15', role: 'Flak wagon', hp: 60,
    attacks: [['Flak gun', 'Flak shell aimed near you: 10 on a direct hit, bursts into 8 fragments of 4']],
    note: 'Rides in the supply trains on the ring, and stands parked in the yards.' },
  { kind: 'rsam', also: [], group: 'airdef', name: 'Lattice', des: 'FL-9', role: 'Radar SAM', hp: 40,
    attacks: [['Radar missile', 'Fast radar-guided missile, 15, when its lock completes']],
    note: 'Sweeps a beam; sit in it for 1.6 s and it fires. A Lattice control radar nearby makes it lock faster.' },
  { kind: 'flakturm', also: [], group: 'airdef', name: 'Flakturm', des: 'FL-11', role: 'Flak fortress', hp: 340,
    attacks: [['Corner guns', 'A flak shell every 1.1 to 1.4 s: 10 on a direct hit, bursts into 8 fragments of 4'], ['Roof battery', 'Ring of 12 rounds, 6 each, every 5 to 6 s']],
    note: 'A concrete tower whose four corner guns take turns. It only fires while it is ahead of you.' },
  { kind: 'ucdoor', also: [], parts: [['ucLeaf', -12, 0, -1], ['ucLeaf', 12, 0, 1]], group: 'airdef', name: 'Hatch', des: 'FL-12', role: 'Launch bay', hp: 60,
    attacks: [['Missile bay', 'Pair of homing missiles, 16 each'], ['Hangar bay', 'Launches a Sabre'], ['Tank bay', 'Rolls out a heavy tank']],
    note: 'Armored while shut. Its lamps flash, then it opens for 3 s to launch: hit it then. The doors by the Argus have 150 HP.' },
  { kind: 'lance', also: [], group: 'airdef', name: 'Lance', des: 'FL-14', role: 'Laser battery', hp: 70,
    attacks: [['Laser', 'Aim line, lock, then a 0.5 s beam: 9 every 0.14 s while you are in it'], ['Ship strike', 'Beam on a marked ship, 50 (at our units)']],
    note: 'Its aim line creeps after you and turns solid just before it fires. It only fires at things below it.' },
  { kind: 'nlsam', also: [], group: 'airdef', name: 'Sentinel', des: 'FL-15', role: 'Radar-cued SAM', hp: 30,
    attacks: [['Missile salvo', '3 homing missiles, 16 each, when a station beam spots you']],
    note: 'Silent until a Northlight radar beam crosses you; then up to four sites fire together.' },

  // ============================== NAVAL ==============================
  { kind: 'boat', also: [], group: 'naval', name: 'Skiff', des: 'SN-1', role: 'Patrol boat', hp: 6,
    attacks: [['Deck gun', 'Bursts of 2 aimed rounds, 5 each']],
    note: 'Patrol boats steam north; moored gunboats swing on their anchors.' },
  { kind: 'aboat', also: [], group: 'naval', name: 'Wader', des: 'SN-2', role: 'Assault boat', hp: 7,
    attacks: [['Landing', 'Lands troops on a position across the river, 100 (at our units)']],
    note: 'Pushes off from the far bank once in view. Sink it before it lands.' },
  { kind: 'corvette', also: [], group: 'naval', name: 'Picket', des: 'SN-4', role: 'Corvette', hp: 60,
    attacks: [['Bow gun', 'Pairs of aimed shells, 7 each']],
    note: 'Escort ship with a searchlight. Its bow gun is a separate 18 HP target.' },
  { kind: 'dboat', also: [], group: 'naval', name: 'Fireship', des: 'SN-6', role: 'Demolition boat', hp: 20,
    attacks: [['Ramming charge', 'Puts its bow into the bank by a vehicle and blows up, 100 (at our units)']],
    note: 'Runs down the river at the bridge site; a chevron at the edge warns where.' },
  { kind: 'barge', also: [], group: 'naval', name: 'Ox', des: 'SN-7', role: 'Armored barge', hp: 160,
    attacks: [['Deck gun', 'Bursts of 4 rounds, 6 each (3 when aground)'], ['Flak', 'Every third volley a flak shell: 10 on a direct hit, bursts into 8 fragments of 4']],
    note: 'Pushes up the canal at walking pace. Break the lock gate below it and it is stranded in the mud.' },
  { kind: 'lgunboat', also: [], group: 'naval', name: 'Gar', des: 'SN-8', role: 'Lake gunboat', hp: 90,
    attacks: [['Deck gun', 'Bursts of 4 rounds, 6 each'], ['Flak', 'Every third volley a flak shell: 10 on a direct hit, bursts into 8 fragments of 4']],
    note: 'Circles its stretch of the Grauweiher lake.' },
  { kind: 'flakraft', also: [], group: 'naval', name: 'Float', des: 'SN-9', role: 'Flak raft', hp: 70,
    attacks: [['Flak gun', 'Flak shell aimed ahead of you: 10 on a direct hit, bursts into 8 fragments of 4']],
    note: 'Moored gun raft; it leads its shots, so change direction.' },
  { kind: 'ltboat', also: [], group: 'naval', name: 'Eel', des: 'SN-11', role: 'Torpedo boat', hp: 34,
    attacks: [['Torpedoes', '2 torpedoes at a marked ship, 25 each (at our units)']],
    note: 'Runs down the fjord and slows to aim. Kill it before its marker closes.' },

  // ============================== INFANTRY ==============================
  { kind: 'sesapper', also: [], group: 'infantry', name: 'Pioneers', des: 'ST-7', role: 'Demolition team', hp: 26,
    attacks: [],
    note: 'Wires bridges and dams for demolition. On a bridge they light a fuse; on a dam they wire a charge and leave it armed. Shoot the detonator before it blows.' },
  { kind: 'hsap', also: [], group: 'infantry', name: 'Sappers', des: 'ST-5', role: 'Saboteur team', hp: 10,
    attacks: [['Demolition charge', 'Plants a timed charge on a building, 100 (at our units)']],
    note: 'Three men on foot, dropped by parachute or already in the yard. Kill them before the timer runs out.' },

  // ============================== SUPPORT ==============================
  { kind: 'truck', also: [], group: 'support', name: 'Mule', des: 'LK-1', role: 'Supply truck', hp: 3,
    attacks: [],
    note: 'Brings up the tail of armor columns.' },
  { kind: 'rrloco', also: [], group: 'support', name: 'Workhorse', des: 'LZ-1', role: 'Freight engine', hp: 120,
    attacks: [],
    note: 'Pulls a supply train round the ring. Stop the engine and its cars stay where they are.' },
  { kind: 'hauler', also: ['parkedM', 'parkedC', 'parkedS'], group: 'support', name: 'Hauler', des: 'LT-2', role: 'Armored supply transport', hp: 140,
    attacks: [],
    note: 'Slow and unarmed; shoot it down for its cargo (missiles, bombs or payroll). Parked ones at Rook airstrip have 60 HP.' },
  { kind: 'mcarrier', also: ['scarrier'], group: 'support', name: 'Packhorse', des: 'LK-2', role: 'Munitions carrier', hp: 30,
    attacks: [],
    note: 'Drops its ammunition crate when destroyed, and cooks off into the enemy units around it.' },
  { kind: 'seaplane', also: [], group: 'support', name: 'Heron', des: 'LT-4', role: 'Seaplane', hp: 30,
    attacks: [],
    note: 'Moored at the Grauweiher seaplane station.' },
  { kind: 'aegis', also: [], group: 'support', name: 'Aegis', des: 'LK-8', role: 'Ward projector truck', hp: 50,
    attacks: [['Ward projector', 'No damage; wards every unit of theirs within reach (32 each)']],
    note: 'Has no ward of its own. Kill it first and its neighbours lose their wards.' },
  { kind: 'hvraven', also: [], group: 'support', name: 'Jackdaw', des: 'LT-6', role: 'Paratroop transport', hp: 80,
    attacks: [],
    note: 'A Raven airframe that crosses low and drops two saboteur teams. Down it first and nobody lands.' },
];

const CODEX_GROUPS = [
  ['air', 'Aircraft'], ['armor', 'Armour'], ['artillery', 'Artillery'], ['airdef', 'Air defence'],
  ['naval', 'Naval'], ['infantry', 'Infantry'], ['support', 'Support and transport'],
];

const Codex = {
  on: false, run: {}, alias: null,
  // the entry a kind is filed under (variants share their parent's)
  key(kind) {
    if (!this.alias) {
      this.alias = {};
      for (const u of CODEX_UNITS) { this.alias[u.kind] = u.kind; for (const a of u.also || []) this.alias[a] = u.kind; }
    }
    return this.alias[kind];
  },
  begin(M) { this.on = !M.virtual && !Mode.free(); this.run = {}; },
  // (an NG+ elite goes on file as its type, and as the elite: key ':elite')
  kill(kind, elite) {
    if (!this.on) return;
    const k = this.key(kind);
    if (!k) return;
    const file = Progress.get().codex || {};
    let fresh = false;
    for (const key of elite ? [k, k + ':elite'] : [k]) {
      // a new type goes on file at once; the tallies wait for the end of the sortie
      if (!this.run[key] && !file[key]) fresh = true;
      this.run[key] = (this.run[key] || 0) + 1;
    }
    if (fresh) this.flush();
  },
  flush() {
    const ks = Object.keys(this.run);
    if (!ks.length) return;
    const c = Progress.get();
    c.codex = c.codex || {};
    for (const k of ks) c.codex[k] = (c.codex[k] || 0) + this.run[k];
    Progress.put(c);
    this.run = {};
  },
  onFile() { return Progress.get().codex || {}; },
};

// a unit's picture: its sprite (and turret) blown up, nose down as you meet it.
// u.parts: [sprite, x, y, mirror] pieces for a unit drawn in parts.
function drawCodexUnit(cv, u) {
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cv.width, cv.height);
  const air = !!AIR_TYPES[u.kind], def = AIR_TYPES[u.kind] || GROUND_TYPES[u.kind];
  if (!def) return false;
  const rot = air || !def.rect ? Math.PI : 0;
  // (an elite: the same sprites in the Falcon Wing livery)
  const im = (s, a, m) => { const v = s.get(a, m); return u.elite ? s.variant(v, 'elite') : v.img; };
  let parts = (u.parts || []).map(([k, x, y, m]) => SPR[k] && { img: im(SPR[k], 0, m || 1), x, y }).filter(Boolean);
  if (!u.parts) {
    const base = def.spr && SPR[def.spr], tur = def.turret && SPR[def.turret];
    if (base) parts.push({ img: im(base, rot, 1), x: 0, y: 0 });
    const t = def.tOff || 0;
    if (tur) parts.push({ img: im(tur, Math.PI, 1), x: -dirX(rot) * t, y: -dirY(rot) * t });
  }
  if (!parts.length) return false;
  // fit the lot, in whole-pixel steps
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const p of parts) {
    x0 = Math.min(x0, p.x * PX - p.img.width / 2); x1 = Math.max(x1, p.x * PX + p.img.width / 2);
    y0 = Math.min(y0, p.y * PX - p.img.height / 2); y1 = Math.max(y1, p.y * PX + p.img.height / 2);
  }
  const k = Math.max(1, Math.min(4, Math.floor((cv.width - 8) / Math.max(x1 - x0, y1 - y0))));
  const cx = cv.width / 2 - (x0 + x1) / 2 * k, cy = cv.height / 2 - (y0 + y1) / 2 * k;
  for (const p of parts) {
    g.drawImage(p.img, Math.round(cx + p.x * PX * k - p.img.width * k / 2), Math.round(cy + p.y * PX * k - p.img.height * k / 2), p.img.width * k, p.img.height * k);
  }
  return true;
}

function renderCodex() {
  const free = Mode.free(), file = Codex.onFile();
  const list = document.getElementById('codex-list');
  const seen = u => free || file[u.kind] > 0;
  const n = CODEX_UNITS.filter(seen).length;
  document.getElementById('codex-desc').textContent = free
    ? `Freeplay: every Directorate type, ${CODEX_UNITS.length} in all. Damage is per hit on Veteran (half on Normal, double on Expert, four times on Ace); ramming an aircraft costs 16, a big one 25.`
    : `${n} of ${CODEX_UNITS.length} Directorate types on file. A type goes on file the first time you destroy one. Damage is per hit on Veteran (half on Normal, double on Expert, four times on Ace); ramming an aircraft costs 16, a big one 25.`;
  list.textContent = '';
  if (!n) {
    const p = document.createElement('p');
    p.className = 'codex-empty';
    p.textContent = 'Nothing on file yet. Destroy something and Intelligence will write it up.';
    list.append(p);
    return;
  }
  for (const [gid, gname] of CODEX_GROUPS) {
    const all = CODEX_UNITS.filter(u => u.group === gid), us = all.filter(seen);
    if (!us.length) continue;
    const sec = document.createElement('section');
    const h = document.createElement('h3');
    h.className = 'codex-group';
    h.textContent = gname;
    const sm = document.createElement('small');
    sm.textContent = free ? `${all.length}` : `${us.length} of ${all.length}`;
    h.append(sm);
    const grid = document.createElement('div');
    grid.className = 'codex-grid';
    for (const u of us) {
      grid.append(codexCard(u, free ? 0 : file[u.kind]));
      // its NG+ elite, once you've met one (freeplay: once NG+ is open)
      const ek = u.kind + ':elite';
      if (NGP_ELITE[u.kind] && (free ? Tier.open() : file[ek] > 0)) grid.append(codexCard(codexElite(u), free ? 0 : file[ek]));
    }
    sec.append(h, grid);
    list.append(sec);
  }
}

// The NG+ elite of a type: Falcon Wing colours, its armor, its extra attacks
function codexElite(u) {
  const E = NGP_ELITE[u.kind];
  const extra = [...new Set(E.kit.map(([k]) => k))].map(k => NGP_ATK_INFO[k]);
  return Object.assign({}, u, {
    name: 'Elite ' + u.name, des: u.des + 'E', hp: E.hp, elite: true, attacks: u.attacks.concat(extra),
    note: E.keep ? `NG+ only, in Falcon Wing colours. About ${Math.round(E.chance * 100)}% of the ${u.name}s you meet in NG+ are elites, and each pays ${NGP.ELITE_PAY} times as much.`
      : `NG+ only, in Falcon Wing colours. Up to ${Math.round(E.chance * 100)}% of the ${u.name}s you meet in NG+ are elites (fewer early in the war), and each pays ${NGP.ELITE_PAY} times as much.`,
  });
}

function codexCard(u, count) {
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const card = el('article', 'unit');
  const cv = el('canvas');
  cv.width = 88; cv.height = 88;
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', u.name);
  drawCodexUnit(cv, u);
  const body = el('div');
  const head = el('header');
  head.append(el('b', '', u.name), el('em', '', u.des));
  const role = el('p', 'role');
  role.append(u.role + ' · HP ', el('b', '', fmt(u.hp)));
  if (count) role.append(' · destroyed ', el('b', '', fmt(count)));
  const ul = el('ul');
  if (!u.attacks.length) ul.append(el('li', 'none', 'Unarmed'));
  for (const [name, what] of u.attacks) {
    const li = el('li');
    li.append(el('b', '', name + ': '), what);
    ul.append(li);
  }
  body.append(head, role, ul);
  if (u.note) body.append(el('p', 'note', u.note));
  card.append(cv, body);
  return card;
}
