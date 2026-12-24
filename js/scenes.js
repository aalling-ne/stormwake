'use strict';
// ---------------------------------------------------------------------------
// Scenes: the cutscenes that play on the menu screen before each mission.
// A scene is a list of shots, each with one or more lines of dialogue:
//   card  a title card over the dimmed war map
//   map   the war map (a view and a front), with timed marks drawn over it:
//         arrows, unit icons, target brackets, a numbered route, pings
//   talk  a large portrait of the speaker in their own setting
// Lines are [who, text]; who null is the narrator. The cast speak the
// briefings; the narrator only opens the prologue, before anyone is on screen. Marks in a map shot run
// on a clock that starts with the line they name (line 0 by default).
// The picture is a 400 x 240 pixel canvas; the words go in the box below it.
// ---------------------------------------------------------------------------

const SCENES = {
  // ---- before Operation Saltline (mission 1)
  merrow: {
    mission: 'saltline', title: 'Prologue',
    shots: [
      {
        type: 'card', front: 'stalemate', kicker: 'Merrow-Kessel theater', title: 'THE MERROW COAST', sub: 'Day 11 of the landings',
        lines: [[null, 'For six years the war between the Republic and the Directorate has been frozen in the trenches of the Kessel line.']],
      },
      {
        type: 'map', view: 'theater', front: ['stalemate', 'invasion', 3.1], caption: 'THEATER · ELEVEN DAYS AGO',
        fx: [
          { at: 0.4, arrow: [[12, 0], [11, 24], [13, 52], [19, 78], [32, 96], [49, 99]], side: 'enemy', dur: 2.6 },
          { at: 3.0, unit: 'fleet', p: [43, 97], side: 'enemy' },
          { at: 3.4, ping: [58, 92] },
          { at: 0, mark: 'harrow', color: '#e3c24e' },
        ],
        lines: [[null, 'Eleven days ago the Directorate went around it. Their fleet slipped down the coast at night and put three divisions ashore at Cape Merrow.']],
      },
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'CAPE MERROW BEACHHEAD · TODAY',
        fx: [
          { at: 0.3, unit: 'armor', p: [70, 91], side: 'enemy' },
          { at: 0.5, unit: 'armor', p: [78, 89], side: 'enemy' },
          { at: 0.7, unit: 'armor', p: [64, 97], side: 'enemy' },
          { at: 1.0, arrow: [[83, 88], [90, 86], [100, 87], [112, 88], [124, 89], [133, 89.6]], side: 'enemy', dur: 1.8 },
          { at: 1.6, unit: 'armor', p: [95, 82], side: 'us' },
          { at: 2.6, edge: 'harrow', text: 'HARROW FIELD' },
          { line: 1, at: 0.3, unit: 'fuel', p: [80, 76], side: 'enemy' },
          { line: 1, at: 0.5, mark: 'cinder' },
          { line: 1, at: 1.4, unit: 'air', p: [71, 65], side: 'enemy' },
          { line: 1, at: 1.6, mark: 'greywater' },
        ],
        lines: [
          ['varga', "Their armor is rolling up the Merrow road toward Harrow Field. Between them and us there's one regiment of reservists and the Holloway river."],
          ['varga', 'Their fuel comes in through the depot at Cinder Flats. Their fighters fly out of Greywater, which was our airfield until last Tuesday.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'invasion',
        lines: [
          ['varga', 'Kestrel Squadron came to Harrow with twelve Shrikes. Eleven days later, we have one that can still fly.'],
          ['varga', "Yours, Kestrel One. So if it sounds like I'm asking a great deal of you, I am."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Two good engines, a new canopy and more patches than a scarecrow. She'll fly, Lead."],
          ['bram', "I've racked what we've got: guns, dumbfire missiles, bomblets. Anything fancier is still in crates on a ship somewhere."],
          ['bram', "So bring her back in one piece. I'm out of spares."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Don't give me that look, Lead. I punched out over Greywater with my tail on fire. You should see the other guy."],
          ['tinker', "Bram says my jet's scrap until the parts boat comes in. Until then I'm on the scope here at Harrow Control."],
          ['tinker', "I'll be your eyes up there. But the day Bram builds me a jet, I'm on your wing."],
        ],
      },
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'OPERATION SALTLINE',
        fx: [
          { at: 0.3, route: [[50, 118], [55, 106], [61, 100], [71, 91], [80, 77], [71, 65], [69, 58]], dur: 6.5,
            stops: [[1, 'VIGIL'], [2, 'SHORE GUNS'], [3, 'ARMOR'], [4, 'DEPOT', 'left'], [5, 'AIRFIELD', 'left']] },
          { at: 0.3, unit: 'ship', p: [51, 107], side: 'enemy' },
        ],
        lines: [
          ['varga', 'Operation Saltline. You go in low over the Saltline channel, where the destroyer Vigil guards their supply lanes. Sink her.'],
          ['varga', 'Then the shore guns on the cape, the armor on the road, the depot at Cinder Flats, and Greywater itself.'],
          ['varga', 'Starve their spearhead, and it dies before it ever reaches the Holloway.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'invasion',
        lines: [['varga', 'Wheels up at 0540. Good hunting, Kestrel One.']],
      },
    ],
  },

  // ---- before Operation Holloway (mission 2)
  holloway: {
    mission: 'holloway', title: 'The river',
    shots: [
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'MERROW BEACHHEAD · DAY 12',
        fx: [
          { at: 0.4, unit: 'fuel', p: 'cinder', side: 'enemy' },
          { at: 0.6, ping: 'cinder' },
          { at: 1.2, unit: 'ship', p: [51, 109], side: 'enemy' },
          { at: 1.4, ping: [51, 109] },
          { line: 1, at: 0.3, arrow: [[72, 90], [78, 88.5], [84, 87.5], [88, 86.5]], side: 'enemy', dur: 1.4 },
          { line: 1, at: 0.5, arrow: [[76, 80], [82, 80], [88, 80.5]], side: 'enemy', dur: 1.4 },
          { line: 1, at: 1.8, unit: 'armor', p: [94, 83], side: 'us' },
          { line: 1, at: 2.0, mark: 'holloway' },
        ],
        lines: [
          ['varga', 'Saltline did its job. Cinder Flats burned, the Vigil is on the bottom, and their spearhead ran dry on the Merrow road a day short of Harrow.'],
          ['varga', "So they've stopped racing. Now they're massing on the Holloway, with guns and bridging gear, to force the river."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "Captain Holm, Holloway reserve battalion. Clerks, cooks and farmers, Kestrel, and every one of them dug in on the east bank."],
          ['holm', "We've rifles, a few old guns and two tanks older than I am. What we haven't got is anything that reaches their howitzers."],
          ['holm', "They range on a strongpoint, then they shell it flat. Whatever they're aiming at us, hit it first."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "I'll be on the scope for you, Lead. When they call fire on Holm's people, your sight will paint a red marker on the target."],
          ['tinker', 'Follow the line back to whoever called it. Gun battery, bomber, boat, whatever. Kill it before the marker closes and the strike never comes.'],
          ['tinker', "And if they send missiles at the trenches, those are marked too. They're slow. Get under them and shoot them down."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Good news, Lead. The Quartermaster's open for business. That's me."],
          ['bram', 'Every credit you bring home buys something off my shelf. A heavy gun, heatseekers, or a flare pod if you are tired of missiles up your tailpipe.'],
        ],
      },
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'OPERATION HOLLOWAY',
        fx: [
          { at: 0.3, route: [[89, 99], [89.5, 92], [90.5, 85], [92, 80], [94.5, 73], [97, 67]], dur: 5,
            stops: [[3, 'BATTERIES'], [4, 'CROSSINGS']] },
          { at: 1.2, unit: 'armor', p: [83, 85], side: 'enemy' },
          { at: 1.6, unit: 'armor', p: [86, 79.5], side: 'enemy' },
          { at: 2.4, unit: 'armor', p: [97, 89], side: 'us' },
          { line: 1, at: 0.4, ping: [94.5, 73] },
        ],
        lines: [
          ['varga', "Operation Holloway. Fly up the river from the village. Holm's trenches are on the east bank, their batteries behind the tree line on the west."],
          ['varga', 'When they try to cross, cut their bridges and sink their boats. Keep that bank standing, Kestrel.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'invasion',
        lines: [['varga', 'If the Holloway falls, there is nothing between them and Harrow. Wheels up at 0610.']],
      },
    ],
  },

  // ---- before Operation Undertow (mission 3)
  undertow: {
    mission: 'undertow', title: 'Night fleet',
    shots: [
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'THE HOLLOWAY HOLDS · DAY 14',
        fx: [
          { at: 0.5, mark: 'holloway' },
          { at: 0.7, unit: 'armor', p: [94, 83], side: 'us' },
          { line: 1, at: 0.3, arrow: [[30, 62], [33, 76], [38, 88], [46, 98], [52, 104]], side: 'enemy', dur: 2.2 },
          { line: 1, at: 2.4, unit: 'fleet', p: [52, 106], side: 'enemy' },
          { line: 1, at: 2.8, ping: [52, 106] },
        ],
        lines: [
          ['varga', 'The Holloway held, Kestrel. Their bridges are cut, their monitor is on the riverbed, and that beachhead is going no further inland.'],
          ['varga', "But their fleet still slips in to Cape Merrow every night with fuel, shells and fresh troops, and it's gone again before dawn."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "I've been tracking them on the long-range set. They come in after dark, anchor off the spit and unload on the beach all night."],
          ['tinker', "And they've brought a carrier. The Dominion. Her fighters are the ones that have been jumping our supply flights."],
        ],
      },
      {
        type: 'talk', who: 'junoS', set: 'apron',
        lines: [
          ['junoS', "Mara Vance, Lead. Juno. I run the flying school here at Harrow, and your Major tells me you need light over Merrow."],
          ['junoS', "I have two trainers that can carry flares, and two instructors who can fly them in the dark. We go in ahead of you, light up their screen and come home. The rest is yours."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Here's the part I care about, Lead. There's a convoy sitting in Port Ansel that can't sail while that fleet owns the gulf."],
          ['bram', "Tinker's new jet is in one of those holds. In crates, mind, but good crates. Sink that fleet and I'll have her flying inside a week."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'invasion',
        lines: [
          ['varga', "It's a night strike, Kestrel. Their escorts carry searchlights. If a beam catches you, every gun in the anchorage knows where you are."],
          ['varga', 'Stay out of the light, or shoot it out.'],
        ],
      },
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'OPERATION UNDERTOW',
        fx: [
          { at: 0.3, route: [[104, 113], [92, 110], [80, 106], [73, 103.5], [66, 101]], dur: 5,
            stops: [[1, 'ESCORTS'], [2, 'ANCHORAGE'], [4, 'MERROW SPIT', 'left']] },
          { at: 1.0, unit: 'ship', p: [92, 107], side: 'enemy' },
          { at: 1.8, unit: 'fleet', p: [75.5, 101.5], side: 'enemy' },
        ],
        lines: [
          ['varga', 'Operation Undertow. Come in low across the gulf, break their escort screen and sink the freighters at anchor.'],
          ['varga', 'Then burn the dumps on Merrow Spit. Whatever is left of that fleet at dawn sails home empty.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'invasion',
        lines: [['varga', 'Wheels up at 0100, lights out the whole way. Good hunting, Kestrel One.']],
      },
    ],
  },

  // ---- before Operation Greywater (mission 4)
  greywater: {
    mission: 'greywater', title: 'Two ships',
    shots: [
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'THE FLEET IS GONE · DAY 17',
        fx: [
          { at: 0.5, ping: [52, 106] },
          { at: 0.5, mark: 'merrow', color: '#c75b26' },
          { line: 1, at: 0.3, arrow: [[66, 40], [68, 48], [70, 56], [71, 62]], side: 'enemy', dur: 1.6 },
          { line: 1, at: 1.8, unit: 'air', p: 'greywater', side: 'enemy' },
          { line: 1, at: 2.0, mark: 'greywater' },
        ],
        lines: [
          ['varga', 'Undertow put their night fleet on the bottom of the gulf. That beachhead is cut off by sea now, and penned in at the Holloway.'],
          ['varga', "That leaves Greywater, our old airfield. Their transports still fly in there over the Kessel line. It's the last lifeline they have."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', 'The convoy came in at dawn, Lead. Three days, no sleep, and a great deal of bad language.'],
          ['bram', "Kestrel Two is ready. Same Shrike as yours, with a green stripe down her back so you can find her in a furball."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [
          ['tinker', "Told you, Lead. The day Bram builds me a jet, I'm on your wing."],
          ['tinker', "I'll stay tucked in and shoot what you shoot. Bullets don't worry me, I can dodge those. Missiles I can't shake."],
          ['tinker', "So if you've bought flares, use them for both of us. If I get shot up, I'll head home. Then you're on your own again."],
        ],
      },
      {
        type: 'talk', who: 'sefa', set: 'apron',
        lines: [
          ['sefa', 'Lieutenant Dunmore, 3rd Airborne. Three transports, three hundred of us, and we jump on Greywater this morning.'],
          ['sefa', 'Getting us there is your job, Kestrel. Their fighters will dive on the transports. Kill them before they close.'],
          ['sefa', "Once we're down, their armor will come for the drop zone. Stay overhead until we've dug in."],
        ],
      },
      {
        type: 'map', view: 'south', front: 'invasion', caption: 'OPERATION GREYWATER',
        fx: [
          { at: 0.3, route: [[132, 90], [117, 80], [102, 73], [86, 70.5], [72, 66]], dur: 5,
            stops: [[2, 'GREY VALLEY'], [3, 'FLAK BELT'], [4, 'DROP ZONE', 'left']] },
          { at: 0.6, unit: 'air', p: [126, 88], side: 'us' },
          { at: 4.4, unit: 'armor', p: [64, 61.5], side: 'enemy' },
          { at: 4.6, unit: 'armor', p: [79, 60.5], side: 'enemy' },
        ],
        lines: [
          ['varga', 'Operation Greywater. Escort the transports up the Grey valley and through their flak belt to the drop zone on the airfield.'],
          ['varga', 'Hold it until the 3rd has dug in. Take Greywater back and their beachhead has nothing left.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'invasion',
        lines: [['varga', "Kestrel flight. It's good to say that again. Wheels up at 0630."]],
      },
    ],
  },

  // ---- end of Act I, before Operation Anvil (Act II)
  kessel: {
    mission: 'anvil', title: 'The Kessel line',
    shots: [
      {
        type: 'card', front: 'kessel', kicker: 'End of Act I', title: 'THE KESSEL LINE', sub: 'Five weeks after the landings',
        lines: [['varga', 'Greywater is ours, their fleet is on the bottom of the gulf, and this morning the last of their beachhead surrendered on Cape Merrow.']],
      },
      {
        type: 'map', view: 'theater', front: ['pocket', 'kessel', 1.4], caption: 'THEATER · THE COAST IS CLEAR',
        fx: [
          { at: 0.3, mark: 'merrow', color: '#e3c24e' },
          { line: 1, at: 0.3, arrow: [[156, 90], [150, 76], [140, 62], [128, 52], [112, 48]], side: 'us', dur: 2.2 },
          { line: 1, at: 2.6, mark: 'yard' },
        ],
        lines: [
          ['varga', 'We have our coast back. Now Command means to finish the war the Directorate started, out on the Kessel line.'],
          ['varga', 'They want the line broken before winter. That means cutting it off from the foundries that feed it.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "Kestrel Squadron is the tip of the spear, Kestrel One. And you're still the one I'm counting on."],
        ],
      },
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'OPERATION ANVIL',
        fx: [
          { at: 0.3, arrow: [[174, 13], [158, 15], [142, 15], [128, 17], [108, 22], [98, 29], [92, 36], [88, 43]], side: 'enemy', dur: 3 },
          { at: 1.6, unit: 'armor', p: [101, 26], side: 'enemy' },
          { at: 2.2, mark: 'yard' },
          { at: 2.8, mark: 'corran' },
        ],
        lines: [['varga', "Every night the armored train Juggernaut hauls fresh heavy tanks down from the foundries to the line. Intelligence says she'll run again tonight."]],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "They've got me flying cover for the supply runs this week, Lead, so you're alone over the line. Don't make me come and get you."],
          ['tinker', 'And listen for their transports on that route. Knock one down and Bram can rack whatever falls out.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', 'Cut the Kessel line, Kestrel. Wheels up at 1840.']],
      },
    ],
  },

  // ---- before Operation Switchback (Act II, mission 6)
  highroad: {
    mission: 'switchback', title: 'The high road',
    shots: [
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'THE KESSEL LINE · NINE DAYS ON',
        fx: [
          { at: 0.4, mark: 'yard', color: '#c75b26' },
          { line: 1, at: 0.2, arrow: [[166, 11], [150, 9], [138, 10], [126, 12], [116, 16], [108, 20], [101, 26]], side: 'enemy', dur: 2.6 },
          { line: 1, at: 1.2, unit: 'armor', p: [134, 10.5], side: 'enemy' },
          { line: 1, at: 1.6, unit: 'armor', p: [112, 18], side: 'enemy' },
          { line: 1, at: 2.2, unit: 'air', p: [122, 13], side: 'enemy' },
          { line: 2, at: 0.3, mark: 'hagen' },
        ],
        lines: [
          ['varga', 'The Juggernaut is gone and the Kessel yard is ash. For the first time in six years, their line is going hungry.'],
          ['varga', "So they've turned to the only route left: the high road down from Vossberg, with an airlift flying in over it."],
          ['varga', 'Every shell they fire now comes down that road or lands at Rook. Close both, and the line starves.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "It's a long road, Kestrel. You'll be over enemy ground the whole way, with nobody to rearm you."],
          ['varga', "So you're taking two jets. And you're taking their ammunition."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', 'Their munitions carriers and transports haul the same calibre we rack. Blue stripes are missiles, orange are bombs.'],
          ['bram', "Shoot them up and the crates fall out. I've rigged the racks to take them in flight. Don't ask how."],
          ['bram', 'And look at the prices on my board, Lead. The good kit costs more these days, and so does the work.'],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [
          ['tinker', "Back on your wing, Lead. Long day, lots of road. I'll take the trucks on the left side."],
          ['tinker', "And I've heard their pilots on the radio. There's a new heavy fighter up there, the Vulture. Armored, and it throws flak."],
        ],
      },
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'OPERATION SWITCHBACK',
        fx: [
          { at: 0.3, route: [[96, 31], [100, 26], [106, 21], [114, 16], [124, 12.5], [136, 10.5], [147, 9.4]], dur: 6,
            stops: [[1, 'ESCARPMENT', 'left'], [2, 'VIADUCT'], [4, 'ROOK'], [6, 'HAGEN PASS']] },
          { at: 0.6, unit: 'air', p: [95, 33], side: 'us' },
          { line: 1, at: 0.4, unit: 'armor', p: [147, 9.4], side: 'enemy' },
        ],
        lines: [
          ['varga', 'Operation Switchback. Up the Brannock escarpment, across the gorge where the road takes a viaduct, then Rook airstrip on the plateau.'],
          ['varga', "Then the high road to Hagen Pass. They've built a wall across the pass. They call it the Bastion. Breach it."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', 'Wheels up at 0900. Bring each other home.']],
      },
    ],
  },

  // ---- before Operation Lantern (Act II, mission 7)
  lantern: {
    mission: 'lantern', title: 'Something in the dark',
    shots: [
      {
        type: 'map', view: 'ashfield', front: 'kessel', caption: 'THE KESSEL LINE · TWELVE DAYS ON',
        fx: [
          { at: 0.5, mark: 'ashfield' },
          { line: 1, at: 0.3, ping: [72, 46] },
          { line: 1, at: 1.2, ping: [78, 46.5] },
          { line: 1, at: 2.1, ping: [68, 45.5] },
        ],
        lines: [
          ['varga', 'The high road is closed, and the Kessel line is going hungry. But something on it still bites.'],
          ['varga', "For a week now, heavy shells have been landing on Captain Holm's trenches, from somewhere twenty miles behind their line."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', 'Twelve shells a night, Kestrel, regular as a church clock. Then nothing until the next night.'],
          ['holm', "My sappers measured a crater this morning. Four metres deep. Whatever fires those, it isn't on any map of yours."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', 'Three recon flights have gone over the Ashfield to find it. None of them came back.'],
          ['varga', 'Something up there finds our jets in the dark.'],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "So I've pulled the camera out of the old recon Shrike and bolted it into your nose. It looks down and a little ahead."],
          ['bram', 'Hold a target in the frame till the shutter clicks, and keep it steady. A blurred photo is no photo.'],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', 'No wing for you tonight, Lead. A camera ship flies alone and quiet.'],
          ['tinker', "But I'll be on the scope, listening to their radio. Whatever's out there, I'll hear it before you see it."],
        ],
      },
      {
        type: 'map', view: 'ashfield', front: 'kessel', caption: 'OPERATION LANTERN',
        fx: [
          { at: 0.3, route: [[70, 56], [66, 47], [61, 37], [58, 28], [58.5, 21], [62, 16], [66, 12]], dur: 6,
            stops: [[3, 'SIDINGS', 'left'], [6, 'KESSEL DEEP']] },
          { at: 0.6, unit: 'air', p: [70, 56], side: 'us' },
          { line: 1, at: 0.4, mark: 'deep' },
        ],
        lines: [
          ['varga', 'Operation Lantern. Six sites along the Ashfield spur, from the sidings up to where the line goes underground at Kessel Deep.'],
          ['varga', 'Photograph every one. If they shoot at you, you may shoot back.'],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', "Wheels up at 0220. And Kestrel: bring the film home. It's no good to us in a crater."]],
      },
    ],
  },

  longguns: {
    mission: 'longguns', title: 'The Ostara',
    shots: [
      {
        type: 'map', view: 'ashfield', front: 'kessel', caption: 'THE KESSEL LINE · FOURTEEN DAYS ON',
        fx: [
          { at: 0.4, mark: 'deep' },
          { line: 1, at: 0.2, ping: [72, 46] },
          { line: 1, at: 0.9, ping: [76, 46.4] },
          { line: 1, at: 1.6, ping: [69, 45.6] },
          { line: 1, at: 2.3, ping: [74, 46.2] },
        ],
        lines: [
          ['varga', "Your film is developed, Kestrel. That tunnel at Kessel Deep hides a railway gun. The Directorate calls her the Ostara."],
          ['varga', "She rolls out, fires, and rolls back under the mountain before anyone can answer her. And she isn't alone."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "There's a park of smaller railway guns on the spur behind their line, and self-propelled guns dug in all along it."],
          ['varga', "Last night they moved everything forward. That means an assault on Holm's sector, and it means a barrage first."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "My lads can sit out a barrage, Kestrel. It's the infantry coming over behind it that worries me, with half my guns buried."],
          ['holm', "Keep their gunners off us long enough to dig out, and we'll hold. Then go and break those guns, every one."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Railway guns are big, slow and armored, Lead. Bring your bombs, and save some for the end."],
          ['bram', "The Ostara only shows herself to shoot. When she's out of the tunnel, she's yours. When she's in it, don't waste a round on rock."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [
          ['tinker', "I'm back on your wing today, Lead. Bram says the camera ship is all yours if you miss it."],
          ['tinker', "I've been listening to their gunners all week. When she lines up to fire, she marks her lane first. Get out of it."],
        ],
      },
      {
        type: 'map', view: 'ashfield', front: 'kessel', caption: 'OPERATION LONG GUNS',
        fx: [
          { at: 0.3, route: [[74, 56], [71, 46], [66, 40], [60, 33], [58, 26], [59.5, 20], [63, 15], [66, 12]], dur: 6,
            stops: [[1, "HOLM'S LINE", 'right'], [3, 'GUN PARK', 'right'], [7, 'KESSEL DEEP']] },
          { at: 0.6, unit: 'air', p: [74, 56], side: 'us' },
          { line: 1, at: 0.4, mark: 'deep' },
        ],
        lines: [
          ['varga', "Operation Long Guns. First you hold over Holm's line and break up the barrage. Then you follow the spur north, through the gun park and the sidings."],
          ['varga', "It ends at Kessel Deep. Catch the Ostara outside her tunnel, and finish her."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', "Wheels up at 0640. Holm's men have been listening to that gun for a month. Let's give them some quiet."]],
      },
    ],
  },

  highwater: {
    mission: 'highwater', title: 'The Lattice',
    shots: [
      {
        type: 'map', view: 'ashfield', front: 'kessel', caption: 'THE KESSEL LINE · SEVENTEEN DAYS ON',
        fx: [
          { at: 0.5, mark: 'deep' },
          { line: 1, at: 0.3, mark: 'velmar' },
          { line: 1, at: 0.6, ping: [58.5, 10] },
        ],
        lines: [
          ['varga', "The Ostara is buried, and Holm's men are sleeping again. But look at the Kessel line at night: it's lit up end to end."],
          ['varga', "Searchlights, radar, the electric rail through Kessel Deep. All of it runs on one dam: Velmar, at the head of the Ash valley."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "Our bombers can't get near it. The Directorate has ringed the valley with radar-guided SAMs, and they call the network the Lattice."],
          ['varga', "So it's you, low and fast, up the valley. Break the Lattice, wreck the power station, and silence the fortress on the dam."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "I've been listening to the Lattice all week. Each site sweeps a beam. Sit in it and it locks on, and you'll hear the tone climb."],
          ['tinker', "When the tone goes solid, it fires. So keep moving, kill the site first, or flare the missile once it's away."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Those radar missiles are quick, Lead, quicker than anything you've dodged. But they're thin-skinned. One burst from your guns pops them."],
          ['bram', "And Tinker's jet stays in my shop today. I'm still picking bits of the Ostara out of her wings."],
        ],
      },
      {
        type: 'map', view: 'ashfield', front: 'kessel', caption: 'OPERATION HIGHWATER',
        fx: [
          { at: 0.3, route: [[38, 54], [37, 45], [37.5, 36], [44, 26.5], [50, 22.5], [55, 16.5], [58.5, 10]], dur: 6,
            stops: [[2, 'ASH VALLEY', 'right'], [4, 'THE LATTICE', 'right'], [6, 'VELMAR DAM', 'left']] },
          { at: 0.6, unit: 'air', p: [38, 54], side: 'us' },
          { line: 1, at: 0.4, mark: 'velmar' },
        ],
        lines: [
          ['varga', "Operation Highwater. In at the river mouth and up the Ash valley, through the Lattice to the power station below the dam."],
          ['varga', "The fortress on the crest guards the whole works. Take it down and Velmar goes dark."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', "Wheels up at 0715. You fly alone today, Kestrel. Keep moving, and turn out their lights."]],
      },
    ],
  },

  thunderhead: {
    mission: 'thunderhead', title: 'The stream',
    shots: [
      {
        type: 'map', view: 'theater', front: 'kessel', caption: 'THEATER · THE LIGHTS GO OUT',
        fx: [
          { at: 0.4, mark: 'velmar' },
          { line: 1, at: 0.2, arrow: [[150, 18], [154, 34], [156, 52], [157, 70], [156, 88]], side: 'enemy', dur: 2.6 },
          { line: 1, at: 2.4, mark: 'harrow' },
        ],
        lines: [
          ['varga', "Velmar is dark, and so is the Kessel line. Our bombers crossed it last night without a shot fired at them."],
          ['varga', "The Directorate means to answer in kind. Radar has a stream of heavy bombers forming over the highlands, and they're coming here, to Harrow."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "Thunderheads, Kestrel. Four engines, a gun in the nose and a gunner in the tail. And they're led by something bigger that Intelligence calls the Colossus."],
          ['varga', "You and Tinker will meet them above the clouds. Every bomber that gets past you puts a bomb load on this airfield."],
        ],
      },
      {
        type: 'talk', who: 'junoS', set: 'apron',
        lines: [
          ['junoS', "The flying school's going up too, Lead. Every trainer that'll start, under the cloud deck. Instructors in front, my best cadets in the back seats."],
          ['junoS', "If anything gets past you, it meets us. So try very hard not to let anything get past you."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "There's nothing to bomb up there but cloud, Lead, so I've reset your fuzes. Your bombs will burst at altitude and catch anything flying near them."],
          ['bram', "So bring them. A rack of bomblets through a bomber formation will ruin somebody's morning."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [
          ['tinker', "Heavies are easy to hit and hard to kill, Lead. Don't sit on their tails: the tail gunner will shred you."],
          ['tinker', "Come at them from the side, where neither gun can reach. I'll take the escorts off your back."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', "Wheels up at 1030, and climb hard. Harrow is counting on you both."]],
      },
    ],
  },

  tripwire: {
    mission: 'tripwire', title: 'The crossing',
    shots: [
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'THE KESSEL LINE · TWO DAYS TO THE BREAKTHROUGH',
        fx: [{ at: 0.4, mark: 'tarn' }, { at: 0.6, ping: [114, 40] }],
        lines: [
          ['varga', "The Breakthrough goes in the day after tomorrow. Six years stuck on the Kessel line, Kestrel, and at last we have what it takes to end it."],
          ['varga', "But the armor needs a way over the Kessel river, and the Directorate blew the bridge at Tarn crossing when they pulled back."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "So the Ninth Field Engineers will build us a new one. They drive up the Tarn road tomorrow, through the old front, and put a span across under fire."],
          ['varga', "They'll be slow and loud, and every gun in the sector will want them. You and Tinker are their umbrella."],
        ],
      },
      {
        type: 'talk', who: 'marrick', set: 'bridgepark',
        lines: [
          ['marrick', "Joss Marrick, Ninth Engineers. Your major says you're the best she has. Good, because I've eight vehicles and not much armor between them."],
          ['marrick', "We stop for one thing: whatever they've put across the road. You clear it, we roll. You don't, we sit there and get shelled."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Watch for demolition trucks, Lead. Old lorries packed with charges and controlled by remote."],
          ['bram', "They're soft. A short burst stops one. Just make sure you see them coming."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [['tinker', "Marked strikes again, like over Holm's trenches. I'll watch the sky, Lead. You watch the verges."]],
      },
      {
        type: 'talk', who: 'junoS', set: 'apron',
        lines: [['junoS', "Lead, a moment. The cadet who broke formation over Harrow is outside, and he has something to say to you. Kasza?"]],
      },
      {
        type: 'talk', who: 'pipC', set: 'apron',
        lines: [
          ['pipC', "Cadet Kasza, sir! Ma'am. Lead. I've read every report on Kestrel. Every single one. I tried to fly it the way you would have."],
          ['pipC', "Lieutenant Vance put me on report. The Major tore it up and says I'm getting my wings early. ...Sorry. I'll go."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "That cadet brought his trainer home sooty to the canopy, Lead. So I chalked a little bird on the nose for him."],
          ['bram', "His mother called him Pip, he says. So it's a pip, then. The other cadets are already calling him it."],
        ],
      },
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'OPERATION TRIPWIRE',
        fx: [
          { at: 0.3, route: [[121, 57], [119.5, 52], [117.5, 47.5], [116, 44], [115, 41.5], [114, 40]], dur: 5,
            stops: [[1, 'TARN ROAD', 'right'], [3, 'OLD FRONT', 'right'], [5, 'TARN CROSSING', 'left']] },
          { at: 0.6, unit: 'armor', p: [121, 57], side: 'us' },
        ],
        lines: [
          ['varga', "Operation Tripwire. Up the Tarn road, through their old wire and the village of Tarnholt, and down to the river."],
          ['varga', "Hold the crossing while the bridge goes in, then see Marrick over it. Whatever comes for that bridge, you stop."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', "Wheels up at 1400. Get them to the river, Kestrel."]],
      },
    ],
  },

  // ---- before Operation Breakthrough: the end of Act II
  breakthrough: {
    mission: 'breakthrough', title: 'The Breakthrough',
    shots: [
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'THE KESSEL LINE · THE NIGHT BEFORE',
        fx: [
          { at: 0.3, mark: 'tarn', color: '#e3c24e' },
          { at: 0.6, unit: 'armor', p: [114, 41], side: 'us' },
          { line: 1, at: 0.3, mark: 'halden' }, { line: 1, at: 0.9, mark: 'grau' }, { line: 1, at: 1.5, mark: 'warden' },
        ],
        lines: [
          ['varga', "Marrick's bridge is standing, Kestrel. The armor went over it last night, and it's sitting in the bridgehead waiting for dawn."],
          ['varga', "Ahead of it is the Kessel line itself: three belts of wire and trench, a reserve line behind them, and their counterattack force waiting beyond that."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "Six years I've looked across that wire, Kestrel. Tomorrow my battalion rides through it on the decks of those tanks."],
          ['holm', "My lads can take the trenches. It's the guns we can't touch: anti-tank guns dug into pits, and the Mammoths."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Mammoths. Super-heavy tanks, Lead, with armor like a cathedral door. Your guns will get through, but it takes a long burst or a bomb on the deck."],
          ['bram', "When one lays its gun on our armor you'll see the marker, and one shell is all it takes. Kill it, or hit it hard enough to spoil its aim."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [
          ['varga', "And at the end of the road, on the Kessel heights, the Warden: their new gun, finished last week. The Ostara was the trial piece. This is the real thing."],
          ['varga', "It's not hidden in a tunnel, but it's built tougher and fires faster, from a concrete fortress that only opens its shutters to fire. That's when you hit it."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [['tinker', "Long day ahead, Lead. Supply flights will be up the whole way, and Bram's shown me where the ammo trucks hide. I'm on your wing to the top."]],
      },
      {
        type: 'map', view: 'kessel', front: 'kessel', caption: 'OPERATION BREAKTHROUGH',
        fx: [
          { at: 0.3, route: [[114, 40], [112.5, 37.5], [109, 34], [107.5, 30.5], [106.5, 28], [110, 24.5], [114.5, 21.5]], dur: 5,
            stops: [[1, 'KESSEL BELT', 'left'], [2, 'HALDEN', 'left'], [4, 'GRAU', 'left'], [6, 'THE WARDEN', 'right']] },
          { at: 0.6, unit: 'armor', p: [114, 41], side: 'us' },
          { at: 1.6, unit: 'armor', p: [104, 32], side: 'enemy' },
        ],
        lines: [
          ['varga', "Operation Breakthrough. Through the belt and the reserve line, past the ruins of Halden and Grau airfield, and up the heights to the Warden."],
          ['varga', "Nine vehicles start. Bring as many of them to the top as you can."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'kessel',
        lines: [['varga', "Wheels up at 0500. Let's finish this line, Kestrel."]],
      },
    ],
  },

  // ---- before Operation Crucible: the start of Act III
  vossberg: {
    mission: 'crucible', title: 'Vossberg',
    shots: [
      {
        type: 'card', front: 'vossberg', kicker: 'End of Act II', title: 'VOSSBERG', sub: 'Nine days after the Breakthrough',
        lines: [['varga', "The Kessel line is gone. Nine days ago the armor went up the heights, and the Directorate hasn't stopped running since."]],
      },
      {
        type: 'map', view: 'theater', front: ['kessel', 'vossberg', 1.4], caption: 'THEATER · THE KESSEL LINE IS BROKEN',
        fx: [
          { at: 0.3, arrow: [[114, 41], [110, 35], [107, 29], [111, 23], [116, 18]], side: 'us', dur: 1.6 },
          { at: 0.5, arrow: [[96, 44], [92, 38], [90, 32]], side: 'us', dur: 1.4 },
          { line: 1, at: 0.4, mark: 'vossberg' }, { line: 1, at: 0.6, ping: [174, 13] },
        ],
        lines: [
          ['varga', "They've fallen back into the highlands, to the one line they can still hold: Vossberg, and the passes either side of it."],
          ['varga', "Vossberg is the foundry town that casts their heavy armor. Every Mammoth you killed on the Kessel came out of those works."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "I've been listening to their radio all week. The Vossberg garrison keeps begging Command for help."],
          ['tinker', "And Command keeps telling them the same thing: 'Gyrfalcon is on his way.'"],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Gyrfalcon. The same name they kept calling for over the Ashfield, the night you flew Lantern. One pilot, Lead, and they talk about him like he's a whole wing."],
          ['bram', "Good news, though: Holm's lads sent back a lorry of kit off Grau airfield. A rotary cannon, napalm, new missile rails, a jamming pod. It's all in the shop."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'vossberg',
        lines: [['varga', "Whoever he is, don't wait around to meet him. Get in, burn the works, get out. Wheels up at 0610."]],
      },
    ],
  },

  // ---- before Operation Smokestack (mission 14)
  smokestack: {
    mission: 'smokestack', title: 'Synthetic',
    shots: [
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'vossberg',
        lines: [
          ['varga', "The Vossberg works are burning, Kestrel, and their heavy armor will be a long time coming. But you met Gyrfalcon."],
          ['varga', "Command wants him grounded. We can't find his airfield yet, so we'll go after what he flies on."],
        ],
      },
      {
        type: 'map', view: 'vossberg', front: 'vossberg', caption: 'VOSSBERG · THE LEUNA PLANT', show: ['leuna'],
        fx: [
          { at: 0.3, mark: 'vossberg' }, { at: 0.9, mark: 'leuna', color: '#e08236' }, { at: 1.1, ping: 'leuna' },
          { line: 1, at: 0.3, arrow: [[174, 13], [181, 14.5], [187, 16.5]], side: 'enemy', dur: 1.4 },
          { line: 1, at: 1.2, unit: 'fuel', p: [182, 19], side: 'enemy' },
        ],
        lines: [
          ['varga', "Every jet in the Directorate burns synthetic fuel, and nearly all of it comes from one place: the Leuna plant, east of the city."],
          ['varga', "Tank trains run it out through the Ostbahn yards every night. Leuna never shuts down."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Two flak towers guard the works, Lead. Concrete, ten storeys high, and they've got radar."],
          ['tinker', "And the crews have a name for the hydrogenation block in the middle: the Cauldron. That's the heart of the plant."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "The whole place is pipes and pressure tanks, Lead. Light one and the one next to it goes up too. Mind you're not on top of it when it does."],
          ['bram', "And it's a night job. Their searchlights will be looking for you, so keep moving."],
        ],
      },
      {
        type: 'map', view: 'highlands', front: 'vossberg', caption: 'OPERATION SMOKESTACK',
        fx: [
          { at: 0.3, route: [[181, 37], [184, 31], [186.5, 25], [188, 21], [189, 17]], dur: 4,
            stops: [[1, 'OSTBAHN YARDS', 'left'], [2, 'THE PLANT', 'left'], [3, 'FLAK TOWERS', 'left'], [4, 'THE CAULDRON', 'left']] },
        ],
        lines: [
          ['varga', "Operation Smokestack. Burn the tank trains in the yards, wreck the plant, silence the flak towers, then put the Cauldron out of its misery."],
          ['varga', "Tinker flies on your wing."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'vossberg',
        lines: [['varga', "Wheels up at 0140. Light it up, Kestrel."]],
      },
    ],
  },

  // ---- before Operation Eyrie (mission 15)
  eyrie: {
    mission: 'eyrie', title: 'The Eyrie',
    shots: [
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'vossberg',
        lines: [
          ['varga', "Leuna burned for three days, Kestrel. Their air force is on rations."],
          ['varga', "And when a fuel train went north out of Vossberg last night, Tinker followed its radio traffic all the way to the end of the line."],
        ],
      },
      {
        type: 'map', view: 'vossberg', front: 'vossberg', caption: 'THE HAGEN MOUNTAINS', show: ['eyrie'],
        fx: [
          { at: 0.3, mark: 'hagen' }, { at: 0.9, mark: 'eyrie', color: '#e08236' }, { at: 1.1, ping: 'eyrie' },
          { line: 1, at: 0.4, unit: 'air', p: [155, 6.5], side: 'enemy' },
        ],
        lines: [
          ['varga', "A mountain airbase at the head of the Hagen valley. The Directorate calls it the Eyrie."],
          ['varga', "Gyrfalcon's squadron lives there: Sabres, dug into shelters in the rock above the runway. And Gyrfalcon with them."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "The Sabres scramble straight down the runway, Lead, one after another. Get there before they're up and you'll catch them nose to tail."],
          ['tinker', "Be ready for a fight with their ace, Gyrfalcon. We can't bet on catching his Shrike on the ground."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Last time he ran out of ammunition and went home. This time he'll be loaded for you, Lead, and nobody's calling him back."],
          ['bram', "Watch for his flak shells, and watch for him dropping into a hover to slug it out. He's quick, but he's one man in one jet. So are you."],
        ],
      },
      {
        type: 'map', view: 'highlands', front: 'vossberg', caption: 'OPERATION EYRIE',
        fx: [
          { at: 0.3, route: [[146, 26], [147.5, 19], [147, 13], [147, 9.4], [151, 3.5]], dur: 4,
            stops: [[1, 'HAGEN VALLEY', 'left'], [4, 'THE EYRIE', 'right']] },
        ],
        lines: [
          ['varga', "Operation Eyrie. Up the valley, over the pass and onto the field. Catch the Sabres on the runway, wreck the field and crack the shelters."],
          ['varga', "Tinker flies on your wing."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'vossberg',
        lines: [['varga', "Wheels up at 0650. It's bitter up there, Kestrel. Don't stay longer than you have to."]],
      },
    ],
  },

  // ---- before Operation Lockstep (mission 16)
  lockstep: {
    mission: 'lockstep', title: 'The Locks',
    shots: [
      {
        type: 'map', view: 'vossberg', front: 'vossberg', caption: 'VOSSBERG · THE MITTEL CANAL', show: ['eyrie', 'mittel'],
        fx: [
          { at: 0.3, mark: 'eyrie', color: '#88867b' },
          { line: 1, at: 0.3, arrow: [[141, 27.5], [148, 24], [156, 20.5], [163, 17.5], [170, 14.5]], side: 'enemy', dur: 2.2 },
          { line: 1, at: 1.4, mark: 'mittel', color: '#e08236' },
          { line: 1, at: 1.8, unit: 'fleet', p: [151, 25.5], side: 'enemy' },
        ],
        lines: [
          ['varga', "Gyrfalcon walked home through the snow, Kestrel, and his squadron is scrap. Good work."],
          ['varga', "With Leuna gone and the railways cut, Vossberg is eating out of a canal. The Mittel climbs to the city through a flight of locks, and the barge convoys queue in the pounds between them."],
        ],
      },
      {
        type: 'talk', who: 'marrick', set: 'bridgepark',
        lines: [
          ['marrick', "Marrick, Kestrel. Canals I know. Break a lock gate and every pound above it drains, and anything floating in it ends up sitting in the mud."],
          ['marrick', "Go for the gates and the winch houses that work them. Let the water do the rest."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "There's an ironclad guarding the summit lock, Lead. The Ironside. Their sailors call her the last ship of the Directorate navy."],
          ['tinker', "She can't leave the canal. So she'll be in the lock waiting for you."],
        ],
      },
      {
        type: 'map', view: 'highlands', front: 'vossberg', caption: 'OPERATION LOCKSTEP',
        fx: [
          { at: 0.3, route: [[141, 27.5], [148, 24], [156, 20.5], [163, 17.5], [168, 15.3]], dur: 4,
            stops: [[1, 'LOWER LOCKS', 'left'], [2, 'THE POUNDS', 'right'], [4, 'SUMMIT LOCK', 'left']] },
        ],
        lines: [
          ['varga', "Operation Lockstep. Up the flight from the bottom: break the gates, wreck the barges and the winch houses, and finish the Ironside in her lock."],
          ['varga', "Tinker flies on your wing. Wheels up at 1030."],
        ],
      },
    ],
  },

  // ---- before Operation Iron Tide (mission 17)
  irontide: {
    mission: 'irontide', title: 'Iron Tide',
    shots: [
      {
        type: 'map', view: 'vossberg', front: ['vossberg', 'irontide', 1.6], caption: 'THE ORLEN PLAIN · 0400 HOURS', show: ['orlen'],
        fx: [
          { at: 0.4, arrow: [[126, 10], [123, 16], [117, 21], [112, 26]], side: 'enemy', dur: 1.8 },
          { at: 0.7, arrow: [[134, 12], [130, 18], [124, 22]], side: 'enemy', dur: 1.6 },
          { at: 1.6, unit: 'armor', p: [119, 18], side: 'enemy' }, { at: 1.9, unit: 'armor', p: [128, 17], side: 'enemy' },
          { line: 1, at: 0.4, mark: 'halden' },
        ],
        lines: [
          ['varga', "They've thrown the dice, Kestrel. At four this morning every tank the Directorate has left came down out of the hills onto the Orlen plain."],
          ['varga', "They're driving for Halden. If they take it, they cut the road we've fought up since spring."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "My battalion's dug in round Halden, Kestrel. We can hold the town against tanks. Not against their rocket batteries as well."],
          ['holm', "Break up their columns before they reach us, and silence those rockets, and we'll do the rest."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "The intercepts keep naming something at the back of the column. They call it the Behemoth. Whatever it is, it makes a Mammoth look like a pram."],
          ['bram', "Anything that big runs on tracks, Lead. Break the tracks and it's a very expensive pillbox."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'apron',
        lines: [['tinker', "Long way in, and supply drops all the way. I'm on your wing the whole trip, Lead. Somebody has to keep you out of trouble."]],
      },
      {
        type: 'talk', who: 'pipP', set: 'apron',
        lines: [
          ['pipP', "Sub-Lieutenant Kasza, Lead! Petrel Four. They gave me my wings and a Gannet in the same week."],
          ['pipP', "Petrel's over the Orlen tomorrow too. If you see four old Gannets, I'm the one at the back. You don't have to wave."],
        ],
      },
      {
        type: 'map', view: 'vossberg', front: 'irontide', caption: 'OPERATION IRON TIDE',
        fx: [
          { at: 0.3, route: [[109, 34], [113, 27], [120, 19], [122.5, 15.5], [125, 12]], dur: 4,
            stops: [[1, 'THE COLUMNS', 'right'], [2, 'ROCKET BATTERIES', 'right'], [4, 'THE BEHEMOTH', 'right']] },
        ],
        lines: [
          ['varga', "Operation Iron Tide. North out of Halden into the teeth of it: break the columns, silence the rockets and find the Behemoth."],
          ['varga', "Wheels up at 0900. Stop them, Kestrel."],
        ],
      },
    ],
  },

  // ---- before Operation Lifeline (mission 18)
  lifeline: {
    mission: 'lifeline', title: 'Lifeline',
    shots: [
      {
        type: 'map', view: 'vossberg', front: 'vossberg', caption: 'BEHIND THE LINES · 0300 HOURS', show: ['orlen', 'ammer'],
        fx: [
          { at: 0.3, mark: 'orlen', color: '#88867b' },
          { line: 1, at: 0.2, unit: 'beacon', p: [137.5, 7.5], side: 'us' }, { line: 1, at: 0.3, ping: [137.5, 7.5] },
          { line: 1, at: 1.2, unit: 'armor', p: [131, 10], side: 'enemy' }, { line: 1, at: 1.5, unit: 'armor', p: [142, 9], side: 'enemy' },
        ],
        lines: [
          ['varga', "The offensive's broken, Kestrel. Halden held. And Tinker's beacon has been calling all night."],
          ['varga', "She came down in the Ammer woods, thirty miles behind their lines. She's alive. And they know where she is as well as we do."],
        ],
      },
      {
        type: 'talk', who: 'dustoff', set: 'apron',
        lines: [
          ['dustoff', "Pike, Dustoff One, 4th Air Rescue. We'll go in low over the trees and set down in the clearing next to her jet."],
          ['dustoff', "On the ground we need a minute and a bit to get her aboard, and a helicopter sitting in a clearing is the biggest target in those woods. Keep them off us and we'll bring her home."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "I built that girl a jet out of three wrecks and a lot of swearing, Lead. I'm not building her another one unless she's here to fly it."],
          ['bram', "You're on your own up there today. Fly like it."],
        ],
      },
      {
        type: 'map', view: 'vossberg', front: 'vossberg', caption: 'OPERATION LIFELINE',
        fx: [
          { at: 0.3, route: [[126, 24], [129, 18], [132, 13], [135.5, 9.5], [137.5, 7.5]], dur: 4,
            stops: [[1, 'THE RIVER', 'left'], [2, 'AMMERDORF', 'left'], [4, 'THE CLEARING', 'left']] },
          { at: 0.6, unit: 'heli', p: [126, 24], side: 'us' },
        ],
        lines: [
          ['varga', "Operation Lifeline. Take Dustoff One in over the river and past Ammerdorf to the clearing, then hold it until they lift."],
          ['varga', "If the helicopter goes down, so does the mission. Wheels up at 0600. Bring her home, Kestrel."],
        ],
      },
    ],
  },

  // ---- before Operation Undercroft (mission 19)
  undercroft: {
    mission: 'undercroft', title: 'Undercroft',
    shots: [
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Back on the scope, Lead. Leg's in plaster to the hip, so I'm your eyes from down here for a while."],
          ['tinker', "And thanks. For coming to get me. I'll say it properly when I can stand up."],
        ],
      },
      {
        type: 'map', view: 'vossberg', front: 'vossberg', caption: 'THE VOSSBERG HILLS', show: ['undercroft'],
        fx: [
          { at: 0.3, mark: 'undercroft', color: '#e08236' }, { at: 0.5, ping: 'undercroft' },
          { line: 1, at: 0.3, mark: 'vossberg' },
        ],
        lines: [
          ['varga', "The Undercroft: the Directorate's weapons works, dug into the hills north of Vossberg. The intercepts say whatever they call Aurora is being built inside."],
          ['varga', "Something in there is drawing enough power to light Vossberg twice over."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "The hillside's cut into terraces, Lead, and every rock face is set with blast doors. They're armored shut until they open to launch something."],
          ['bram', "When one opens it's soft for about three seconds. That's your moment."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'vossberg',
        lines: [
          ['varga', "Behind the halls there's a dome. Our last recon flight came back with a blurry photograph of it and a burn mark down one wing. The pilot just saw a blinding flash."],
          ['varga', "Find out what's under it, and wreck it. You fly alone. Wheels up at 1100."],
        ],
      },
    ],
  },

  // ---- before Operation Vossberg Falls (mission 20): the end of Act III
  vossbergfalls: {
    mission: 'vossbergfalls', title: 'Vossberg Falls',
    shots: [
      {
        type: 'map', view: 'vossberg', front: ['vossberg', 'ring', 1.8], caption: 'VOSSBERG · DAWN', show: ['hohen'],
        fx: [
          { at: 0.3, arrow: [[156, 26], [164, 21], [170, 18]], side: 'us', dur: 1.4 },
          { at: 0.5, arrow: [[188, 28], [182, 22], [178, 18.5]], side: 'us', dur: 1.4 },
          { line: 1, at: 0.2, unit: 'air', p: [176, 3], side: 'us' }, { line: 1, at: 0.8, unit: 'para', p: 'hohen', side: 'us' },
          { line: 1, at: 1.2, mark: 'vossberg', color: '#e08236' },
        ],
        lines: [
          ['varga', "Since the Undercroft burned, Holm's battalion and the armor have pushed up to the edge of Vossberg from the south."],
          ['varga', "And at dawn the 3rd Airborne dropped on the Hohenbrücke, the bridge north of the city. The ring is closed."],
        ],
      },
      {
        type: 'talk', who: 'sefa', set: 'apron',
        lines: [
          ['sefa', "Dunmore, 3rd Airborne, on the bridge. We're dug in, Kestrel, but we're light, and every gun on the citadel hill can reach us."],
          ['sefa', "Break the citadel and they've nothing left to hold the city with."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "My battalion goes into the streets at 1500. Every ruin in Vossberg has a gun in it, and there are flak towers in the parks."],
          ['holm', "They'll be shooting at you, not us, if you're loud enough about it."],
        ],
      },
      {
        type: 'map', view: 'city', front: 'ring', caption: 'OPERATION VOSSBERG FALLS',
        fx: [
          { at: 0.3, route: [[178.5, 23.5], [177, 19.5], [175, 15.5], [173, 11], [171.5, 8], [172, 5]], dur: 4,
            stops: [[1, 'THE PARKS', 'right'], [2, 'OLD TOWN', 'right'], [4, 'THE BRIDGE', 'left'], [5, 'THE CITADEL', 'right']] },
          { at: 0.6, unit: 'para', p: [169, 7], side: 'us' },
        ],
        lines: [
          ['varga', "Operation Vossberg Falls. Through the parks and the old town, up the Kaiserallee to the bridge, and the citadel at the far end."],
          ['varga', "It's a long run and the supply flights will be up the whole way. You fly alone."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'ring',
        lines: [['varga', "Gyrfalcon is still out there somewhere, Kestrel. Keep your eyes open. Wheels up at 1500."]],
      },
    ],
  },

  // ==== Act IV: Northlight ====
  // ---- before Operation Black Archive (mission 21)
  blackarchive: {
    mission: 'blackarchive', title: 'Black Archive',
    shots: [
      {
        type: 'card', view: 'north', front: 'north0', kicker: 'End of Act III', title: 'NORTHLIGHT', sub: 'Twelve days after Vossberg',
        lines: [['varga', "Vossberg has fallen, Kestrel. For the first time in this war, they're the ones digging in."]],
      },
      {
        type: 'map', view: 'north', front: ['ring', 'north0', 1.4], caption: 'THEATER · THE NORDMARK',
        fx: [
          { at: 0.3, arrow: [[174, 13], [171, 5], [167, 0]], side: 'us', dur: 1.2 },
          { at: 0.5, arrow: [[148, 9], [145, 2], [140, -4]], side: 'us', dur: 1.2 },
          { line: 1, at: 0.3, mark: 'nordheim', color: '#e08236' },
          { line: 1, at: 0.9, ping: 'tann' },
        ],
        lines: [
          ['varga', "They've fallen back into the Nordmark: fjords, snow, and one long line of forts from the head of Skarnfjord to Lake Vessa."],
          ['varga', "Behind it sits Nordheim, their northern command. And beyond that, Dr. Sand says, is the place Aurora was born."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "Aurora was never one weapon, Kestrel. It was a workshop. The lances, the wards, the Argus at the Undercroft: every one of them was built and tested at Tann."],
          ['sand', "And the Bureau throws nothing away. Everything that worked, and everything that nearly did, waits in a vault under the Grauwald hills for a train north."],
          ['sand', "Take the vault, and we'll know everything they have. And everything they're about to have."],
        ],
      },
      {
        type: 'map', view: 'grauwald', front: 'north0', caption: 'OPERATION BLACK ARCHIVE',
        fx: [
          { at: 0.3, route: [[174, 13], [168, 4], [164, -4], [162, -12]], dur: 3, stops: [[1, 'VALLEY ROAD', 'left'], [3, 'THE VAULT', 'right']] },
          { at: 0.6, unit: 'armor', p: [178, 8], side: 'us' },
          { line: 1, at: 0.3, unit: 'armor', p: [156, -7], side: 'enemy' },
        ],
        lines: [
          ['varga', "Operation Black Archive. Holm's convoy takes Dr. Sand up the valley road to the vault, and you keep those trucks alive."],
          ['varga', "Their armor up here carries wards now: shields that soak up some of your rounds. Break the ward first, then the tank."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "My lads have never been this far north, Kestrel. Snow to the axles, and a gun on every ridge."],
          ['holm', "Get the doctor to that door in one piece. She's the only one who can understand what's behind it."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Dr. Sand's been in my shop every night since Vossberg, drawing on anything that holds still. A pulse laser, a railgun that aims itself, things I can't pronounce."],
          ['bram', "We've built what we can. It's all in the shop, Lead, if you've the credits."],
        ],
      },
      {
        type: 'talk', who: 'pipX', set: 'apron',
        lines: [
          ['pipX', "Lead! They've pulled me out of Petrel to convert to Shrikes, with Lieutenant Vance. When there are Shrikes to convert to."],
          ['pipX', "The rest of Petrel's gone south to Greywater. The Captain says I can catch them up once I can land a jet that hovers."],
        ],
      },
      {
        type: 'talk', who: 'junoS', set: 'apron',
        lines: [
          ['junoS', "Two Shrikes are being built for us at Merrow, Lead. The Major wants a full Kestrel flight by spring, and somebody has to teach him first."],
          ['junoS', "Pray for my nerves."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "One more thing, Lead. Gyrfalcon's gone quiet. Not one word from him on their nets since Vossberg."],
          ['tinker', "Pilots like him don't go quiet. They go somewhere."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north0', pins: [[162, -12], [150, -40], [116, -57]],
        lines: [['varga', "Then we'll hear about it soon enough. Wheels up at 0700, Kestrel. Tinker flies with you."]],
      },
    ],
  },

  // ---- before Operation Thin Ice (mission 22)
  thinice: {
    mission: 'thinice', title: 'Thin Ice',
    shots: [
      {
        type: 'map', view: 'theater', front: 'north1', caption: 'THE SOUTH · GREYWATER',
        fx: [
          { at: 0.3, arrow: [[38, 30], [40, 42], [48, 52], [60, 59], [67, 63]], side: 'enemy', dur: 1.8 },
          { at: 1.0, unit: 'air', p: [62, 70], side: 'enemy' },
          { line: 1, at: 0.2, ping: 'greywater' },
          { line: 1, at: 0.4, mark: 'greywater', color: '#e08236' },
        ],
        lines: [
          ['varga', "While you were in the Grauwald, the Directorate's western group came out of the hills west of Ashfield and drove south down the coast."],
          ['varga', "Greywater is surrounded. One fighter leads every attack on it, with lasers, and drones out ahead of it. Petrel squadron never had a chance."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "I've been through every crate in the vault, Kestrel. Half of them were addressed to one place: Falcon Wing, southern front."],
          ['sand', "The lasers, the drone racks. Whatever Gyrfalcon is flying down there came out of that vault, and out of Tann before that."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north1', pins: [[122, -22], [150, -40], [116, -57]],
        lines: [
          ['varga', "Command wants you south, to hunt him. I've told them no."],
          ['varga', "Shoot Gyrfalcon down and the Bureau hands his toys to the next pilot in line. Burn Tann, and nobody gets them. We go after the source."],
        ],
      },
      {
        type: 'talk', who: 'junoS', set: 'apron',
        lines: [
          ['junoS', "Kasza heard about Petrel at breakfast. All four of them. He asked to go south and fly against Gyrfalcon, today, in a jet he can barely land."],
          ['junoS', "I said no. Two weeks, Lead. Two weeks, and he'd have been up there with them."],
        ],
      },
      {
        type: 'map', view: 'nordmark', front: 'north1', caption: 'OPERATION THIN ICE',
        fx: [
          { at: 0.3, route: [[122, -11], [123, -16], [122.5, -22], [121, -28], [120, -33]], dur: 3, stops: [[1, 'SOUTH SHORE', 'left'], [4, 'NORTH SHORE', 'right']] },
          { at: 0.7, unit: 'armor', p: [128, -10], side: 'us' },
          { line: 1, at: 0.3, mark: [96, -17], color: '#e08236' },
        ],
        lines: [
          ['varga', "The fastest road to Tann runs through the Nordmark line, and the soft spot in it is Lake Vessa. It froze a metre thick this winter, and they never mined it."],
          ['varga', "Operation Thin Ice. The 2nd Armored crosses the lake with Holm in the lead, and comes at the line from behind."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "There are shore batteries on both banks, Kestrel. Two shells and a tank goes through the ice, crew and all."],
          ['holm', "Keep their guns off us out there. You can't dig in on a lake."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [['tinker', "Their armor's coming out onto the ice to meet us, Lead. Guns won't crack it, so bring bombs or rockets. Hit one of their packs and the lake takes the lot."]],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north1', pins: [[122, -22], [150, -40], [116, -57]],
        lines: [['varga', "Wheels up at 0640. Dress warm."]],
      },
    ],
  },

  // ---- before Operation Northlight (mission 23)
  northlight: {
    mission: 'northlight', title: 'Northlight',
    shots: [
      {
        type: 'map', view: 'theater', front: ['north1', 'north2', 1.2], caption: 'THE SOUTH · GREYWATER HAS FALLEN',
        fx: [
          { at: 1.0, mark: 'greywater', color: '#e08236' },
          { line: 1, at: 0.3, unit: 'air', p: [64, 58], side: 'enemy' },
        ],
        lines: [
          ['varga', "Greywater is gone, Kestrel. Gyrfalcon's wing led them in, and now they hold the coast down to the Cinder Flats."],
          ['varga', "Command calls it a crisis. I call it a reason to finish up here faster."],
        ],
      },
      {
        type: 'map', view: 'nordmark', front: 'north2', caption: 'THE NORDMARK LINE',
        fx: [
          { at: 0.3, unit: 'armor', p: [122, -31], side: 'us' },
          { line: 1, at: 0.3, route: [[30, -26.6], [44, -26.2], [59.5, -25.45], [69, -25], [76, -24.8]], dur: 3 },
          { line: 1, at: 0.9, unit: 'fleet', p: [40, -27], side: 'us' },
        ],
        lines: [
          ['varga', "Holm's armor is across Lake Vessa and behind their line. But the line itself still holds, from the lake to the head of Skarnfjord."],
          ['varga', "So the Navy is going to land the 4th Marines at Skarnvik, at the head of the fjord, and crack the line from both sides."],
        ],
      },
      {
        type: 'talk', who: 'brask', set: 'bridge',
        lines: [
          ['brask', "Commander Brask, RNS Halvard. Three destroyers and two troopships, Kestrel, and a fjord barely a mile wide."],
          ['brask', "I'm not taking them in while the Northlight chain can see us coming. They'd have every gun on the coast waiting for us."],
        ],
      },
      {
        type: 'map', view: 'fjord', front: 'north2', caption: 'OPERATION NORTHLIGHT',
        fx: [
          { at: 0.2, ping: [33, -34] }, { at: 0.5, ping: [41, -42] }, { at: 0.8, ping: [52, -46.5] }, { at: 1.1, ping: [66, -48.2] },
          { line: 1, at: 0.3, unit: 'air', p: [58, -40], side: 'enemy' },
        ],
        lines: [
          ['varga', "Operation Northlight. A chain of radar stations along the whole coast, each one cueing the SAMs around it. Bring the chain down tonight."],
          ['varga', "Their night fighters are built to slip past radar. Watch for their exhausts."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "There's aurora forecast over the coast tonight, Lead. Green sky, black sea."],
          ['tinker', "If you go in the water up there, you've got about four minutes. So don't."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north2', pins: [[41, -42], [77, -24], [150, -40]],
        lines: [['varga', "Brask sails at dawn. Give him a dark coast. Wheels up at 0130."]],
      },
    ],
  },

  // ---- before Operation Lighthouse (mission 24)
  lighthouse: {
    mission: 'lighthouse', title: 'Lighthouse',
    shots: [
      {
        type: 'map', view: 'fjord', front: 'north2', caption: 'OPERATION LIGHTHOUSE',
        fx: [
          { at: 0.3, route: [[24, -26.6], [38, -26.3], [50, -26], [59.5, -25.45], [68, -25.1], [76, -24.8]], dur: 3.4 },
          { at: 0.6, unit: 'fleet', p: [32, -27], side: 'us' },
          { line: 1, at: 0.3, mark: 'narrows', color: '#e08236' },
        ],
        lines: [
          ['varga', "Northlight is dark. Brask's task force sails up Skarnfjord at dawn, and the 4th Marines go ashore at Skarnvik by noon."],
          ['varga', "Halfway up are the narrows, and on a rock in the narrows stands the Lighthouse, the fortress that guards them."],
        ],
      },
      {
        type: 'talk', who: 'brask', set: 'bridge',
        lines: [
          ['brask', "If my marines get ashore, Kestrel, the Nordmark line falls inside a week. Holm's armor in front of it, and us behind."],
          ['brask', "But the cliffs up there are close enough to spit at. Shore guns, torpedo boats. Keep them off my destroyers."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "The Lighthouse worries me, Kestrel. There was a drawing in the vault for a tower on that rock: a great lamp, but nothing at all about its final specifications."],
          ['sand', "I've told the commander. He says the landing can't wait for my guesses."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north2', pins: [[59.5, -25.4], [77, -24], [150, -40]],
        lines: [
          ['varga', "And down south, the western group has gone quiet behind Greywater. I don't like quiet."],
          ['varga', "Wheels up at 0610. Bring them home, Kestrel."],
        ],
      },
    ],
  },

  // ---- before Operation Hive (mission 25): the landing lost
  hive: {
    mission: 'hive', title: 'Hive',
    shots: [
      {
        type: 'talk', who: 'brask', set: 'bridge',
        lines: [
          ['brask', "Both troopships, Kestrel. Six hundred marines, gone before they ever saw the shore."],
          ['brask', "You did everything I asked of you. That light reached us from beyond sight, and nobody knew it could. That one's mine to carry, not yours."],
        ],
      },
      {
        type: 'map', view: 'theater', front: ['north2', 'north3', 1.2], caption: 'THE SOUTH · THE OLD KESSEL LINE',
        fx: [
          { at: 0.3, arrow: [[70, 64], [75, 56], [81, 49], [87, 45]], side: 'enemy', dur: 1.4 },
          { at: 0.5, arrow: [[58, 64], [57, 54], [60, 46]], side: 'enemy', dur: 1.4 },
          { line: 1, at: 0.3, mark: 'yard' },
        ],
        lines: [
          ['varga', "And while the fleet was in the fjord, the western group came north out of Greywater. Last night it reached the old Kessel line."],
          ['varga', "Behind that line is the Kessel yard. Every train that feeds our northern army runs through it."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north3', pins: [[98, 29], [60, 46], [150, -40]],
        lines: [
          ['varga', "Without the landing, the Nordmark line holds, and our northern army sits in the snow living on whatever the trains bring. If the yard goes, it starves."],
          ['varga', "So Command gets its way this time. You're going south, Kestrel, to hold the yard."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Their drone carriers have been gutting our yards behind the line all week. And something's been flying top cover for them."],
          ['tinker', "Same callsign on every raid, Lead. Falcon One."],
        ],
      },
      {
        type: 'talk', who: 'junoS', set: 'apron',
        lines: [
          ['junoS', "Wren flight's coming with you, Lead. Our Shrikes are still waiting on engines, so it's two of Petrel's old Gannets. Kasza and me."],
          ['junoS', "He's a natural, Lead. Best hands I ever taught. Excitable, though, and a Gannet's too slow to forgive much."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north3', pins: [[98, 29], [60, 46], [150, -40]],
        lines: [['varga', "If Gyrfalcon shows himself over the yard, you do not chase him. The yard comes first. Wheels up at 1340."]],
      },
    ],
  },

  // ---- before Operation Shieldwall (mission 26)
  shieldwall: {
    mission: 'shieldwall', title: 'Shieldwall',
    shots: [
      {
        type: 'map', view: 'theater', front: 'north3', caption: 'THE SOUTH · THE KESSEL LINE HOLDS',
        fx: [{ at: 0.3, mark: 'yard' }],
        lines: [['varga', "The yard held, Kestrel, and the trains are running north again. The western group has dug in south of the Kessel line."]],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "He flew right over us at the yard, Lead, close enough to see his canopy. And Nordheim called him off, same as Varga called us."],
          ['tinker', "'Next time I'll have something new to show you.' What do you think he meant by that?"],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [['sand', "I can guess. But I spent six years guessing what the Bureau wanted from Tann. Let's go and look for ourselves."]],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Merrow's finally sent engines for Juno's and Pip's Shrikes, Lead. Two more birds on my line: a blue stripe and a yellow one."],
          ['bram', "The lad's been in my hangar every night since, just looking at his. I let him sit in it. Don't tell Juno."],
        ],
      },
      {
        type: 'map', view: 'nordmark', front: 'north3', caption: 'OPERATION SHIELDWALL',
        fx: [
          { at: 0.3, mark: 'skarn', color: '#e08236' },
          { at: 0.6, arrow: [[110, -29], [100, -26], [89, -22.5]], side: 'us', dur: 1.4 },
          { line: 1, at: 0.4, arrow: [[84, -24], [90, -29], [95, -33.5]], side: 'us', dur: 1.2 },
          { line: 1, at: 0.9, ping: 'tann' },
        ],
        lines: [
          ['varga', "With no landing, we take the Nordmark line the hard way. The Skarn fortress line holds the head of the fjord, and the road north to Ulmen and Tann."],
          ['varga', "Operation Shieldwall. The Bureau has put shield domes over the guns, and nothing you fire gets through one. Kill the generators that feed a dome, and it drops."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [['holm', "My tanks are sitting at the foot of the Skarn road, Kestrel. They'll stay there until those domes come down, and not a minute longer."]],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north3', pins: [[81, -21], [98, -36], [116, -57]],
        lines: [['varga', "This is the war now, Kestrel. The source, not the south. Wheels up at 0930."]],
      },
    ],
  },

  // ---- before Operation Prototype (mission 27)
  prototype: {
    mission: 'prototype', title: 'Prototype',
    shots: [
      {
        type: 'map', view: 'nordmark', front: ['north3', 'north4', 1.2], caption: 'THE NORDMARK LINE IS BROKEN',
        fx: [
          { at: 0.3, arrow: [[84, -22], [89, -27], [93, -30.5]], side: 'us', dur: 1.2 },
          { at: 0.5, arrow: [[124, -32], [123, -35], [119, -37.5]], side: 'us', dur: 1.2 },
          { line: 1, at: 0.3, mark: 'ulmen', color: '#e08236' },
          { line: 1, at: 0.7, ping: 'tann' },
        ],
        lines: [
          ['varga', "The Skarn line is down, and Holm's armor is through it. The Nordmark line is broken from the fjord to the lake."],
          ['varga', "Ahead of us now is Ulmen, and beyond it the Tann peninsula."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "The test site draws more power than a city, Kestrel, and every watt of it comes down the lines from Ulmen."],
          ['sand', "Every lab and hangar and gun at Tann runs on that station. Cut it, and the whole peninsula is just cold steel."],
        ],
      },
      {
        type: 'map', view: 'nordmark', front: 'north4', caption: 'OPERATION PROTOTYPE',
        fx: [
          { at: 0.3, mark: 'ulmen' },
          { at: 0.6, route: [[98, -36], [106, -44], [112, -51], [116, -57]], dur: 2.6 },
        ],
        lines: [
          ['varga', "Operation Prototype. The cooling towers, the turbine halls, the lines north, and the main substation."],
          ['varga', "Most of their fighters are committed south. What's left at Ulmen is a battery of lances and flak round the substation, powering a shield over it."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Lances again. I've put fresh plates on your bird and new shielding on the belly, Lead."],
          ['bram', "Bring it back with fewer scorch marks than last time."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north4', pins: [[98, -36], [116, -57], [150, -40]],
        lines: [['varga', "Wheels up at 1500, Kestrel. When Ulmen goes dark, Tann goes dark with it."]],
      },
    ],
  },

  // ---- before Operation Aurora (mission 28)
  aurora: {
    mission: 'aurora', title: 'Aurora',
    shots: [
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north4', pins: [[116, -57], [150, -40]],
        lines: [['varga', "You met the Mk1 and came home, Kestrel. Not many pilots would be able to say that."]],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "I've been watching your gun camera film on repeat. That was the Mk1, and it isn't finished. It bled heat on every turn, and its lances wouldn't hold a charge."],
          ['sand', "Which means everything it still needs is at Tann: the labs, the spares, and the test ring that charges it."],
        ],
      },
      {
        type: 'map', view: 'nordmark', front: 'north4', caption: 'OPERATION AURORA',
        fx: [
          { at: 0.3, route: [[98, -36], [106, -44], [112, -51], [116, -57]], dur: 3, stops: [[2, 'THE LABS', 'left']] },
          { line: 1, at: 0.3, mark: 'tann', color: '#e08236' },
        ],
        lines: [
          ['varga', "Operation Aurora. With Ulmen dark, the test site is open. Destroy the labs and the prototype hangars, cut the relays to the ring, and destroy whatever runs on it."],
          ['varga', "The lances, the wards, the Mk1: all of it came from here. We finish it today."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "If the Mk1 is at Tann, Lead, he'll be there with it."],
          ['tinker', "Good. I'd hate for him to miss it."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [['bram', "Everything I've got is on your bird, Lead. Bring it back. Bring yourself back, more to the point."]],
      },
      {
        type: 'talk', who: 'varga', set: 'ops', front: 'north4', pins: [[116, -57], [150, -40]],
        lines: [['varga', "Wheels up at 0700. End it, Kestrel."]],
      },
    ],
  },
  // ---- Act V opens: the great offensive
  overture: {
    mission: 'overture', title: 'Overture',
    shots: [
      {
        type: 'card', view: 'capital', front: 'north4', kicker: 'End of Act IV', title: 'STORMWAKE', sub: 'Three weeks after Tann',
        lines: [['varga', "Tann is gone, Kestrel. All that's left of Aurora in the north is what Gyrfalcon flew away with."]],
      },
      {
        type: 'map', view: 'capital', front: 'north4', caption: 'THEATER · THE NORDMARK',
        fx: [
          { at: 0.3, arrow: [[128, -30], [131, -36], [136, -41]], side: 'us', dur: 1.2 },
          { at: 0.45, arrow: [[150, -23], [150, -31], [150, -37]], side: 'us', dur: 1.2 },
          { at: 0.6, arrow: [[176, -12], [175, -20], [172, -27]], side: 'us', dur: 1.2 },
          { at: 0.6, mark: 'nordheim', color: '#e08236' },
          { line: 1, at: 0.4, ping: 'hohenwacht' },
        ],
        lines: [
          ['varga', "Every gun, tank and aircraft the Republic has left is massing on one line, from the Vessa shore to the eastern hills. In front of it, Nordheim."],
          ['varga', "Behind Nordheim, the road to Hohenwacht. Their capital. We go at dawn, all of us, all along the front. Command is calling it Overture."],
        ],
      },
      {
        type: 'talk', who: 'juno', set: 'apron',
        lines: [
          ['juno', "Kestrel Three and Four, reporting, Lead. Two years of trainers, one run in an old Gannet, and finally a Shrike. The Major says I'm flying with grown-ups now."],
          ['juno', "I'll fly the outside of your four, with Pip on my wing, where I've always kept him."],
        ],
      },
      {
        type: 'talk', who: 'pip', set: 'apron',
        lines: [
          ['pip', "Kestrel Four, Lead! They painted the number on this morning. I keep going out to the apron to check it's still there."],
          ['pip', "Petrel would have... I won't let you down, Lead. That's all."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "A full flight, Lead. Four Shrikes. It's been a while since I could say that."],
          ['tinker', "Juno taught me to land in a crosswind, so be nice to her. And the kid's still keen. Too keen. I'll watch him."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "The Mk1 never went back to Tann, Kestrel. The Gyrfalcon flew it straight to Hohenwacht, and the Bureau's best people went after it."],
          ['sand', "Whatever they finish there, it won't be another prototype. It will be the real thing."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "The last of the doctor's drawings are on the racks, Lead. Plasma, rails, the lot."],
          ['bram', "And the heavy bomber group has given us a channel. Call them down if you've the credits. They hit like the end of the world."],
        ],
      },
      {
        type: 'map', view: 'capital', front: 'north4', caption: 'OPERATION OVERTURE', show: ['falkenhorst'],
        fx: [
          { at: 0.3, route: [[150, -22], [150, -30], [151, -40], [158, -45]], dur: 3, stops: [[1, 'THE LINE', 'left'], [2, 'NORDHEIM', 'left'], [3, 'FALKENHORST', 'right']] },
          { at: 0.6, unit: 'armor', p: [146, -22], side: 'us' },
          { line: 1, at: 0.3, unit: 'air', p: [176, -44], side: 'enemy' },
        ],
        lines: [
          ['varga', "Break the line ahead of the tanks. Hammer flight's heavies carpet the river at Nordheim, and you get them there. Then the city's guns."],
          ['varga', "Past the city is Falkenhorst. Falcon Wing's field: Gyrfalcon's own squadron. Wheels up at 0500, Kestrel."],
        ],
      },
    ],
  },
  seawall: {
    mission: 'seawall', title: 'Seawall',
    shots: [
      {
        type: 'map', view: 'capital', front: 'cap1', caption: 'THEATER · AFTER NORDHEIM',
        fx: [
          { at: 0.3, mark: 'nordheim', color: '#e3c24e' },
          { at: 0.6, arrow: [[150, -36], [160, -40], [168, -42]], side: 'us', dur: 1.2 },
          { line: 1, at: 0.3, ping: 'hohenwacht' },
        ],
        lines: [
          ['varga', "Nordheim is ours, and Falkenhorst is a field of craters. Holm's tanks are fifteen miles from Hohenwacht."],
          ['varga', "The Directorate has pulled every gun it has left into the line south of the city. Which leaves the sea side of it thin."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Intercept off the Falkenhorst net last night, Lead. Their hospital lists."],
          ['tinker', "Two of Falcon Wing are in a ward in Hohenwacht. The third... Hobby. His chute didn't open."],
        ],
      },
      {
        type: 'talk', who: 'pip', set: 'apron',
        lines: [
          ['pip', "...I had that one."],
          ['pip', "Sorry. I know. That's the job. Ever since Petrel I've wanted to hit them back, and I just thought it would feel like something else."],
        ],
      },
      {
        type: 'talk', who: 'juno', set: 'apron',
        lines: [
          ['juno', "He came at us with everything he had, and you flew it right. Both of those are true, Pip."],
          ['juno', "Sit with it tonight. Then fly on my wing tomorrow."],
        ],
      },
      {
        type: 'talk', who: 'brask', set: 'bridge',
        lines: [
          ['brask', "Kestrel. I've brought what's left of my task force all the way round the Nordmark, and every boat the 4th Marines could find."],
          ['brask', "The last time we tried this I left six hundred of them in Skarnfjord. Sturmhaven is Hohenwacht's back door. This time we go through it."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "The Bureau kept a yard at Sturmhaven, Kestrel. Boats to defend the bay, they said."],
          ['sand', "I only ever saw a name on a requisition. The Lindwurm. If it's finished, it will be waiting for the landing craft."],
        ],
      },
      {
        type: 'map', view: 'hohen', front: 'cap1', caption: 'OPERATION SEAWALL', show: ['sturmhaven'],
        fx: [
          { at: 0.2, unit: 'fleet', p: [187, -58], side: 'us' },
          { at: 0.4, route: [[187, -57], [184.5, -54], [182, -51.5]], dur: 2, stops: [[2, 'RED BEACH', 'right']] },
          { at: 0.7, arrow: [[189, -56], [188.5, -53.5], [187.5, -51]], side: 'us', dur: 1 },
          { line: 1, at: 0.3, route: [[182, -51.5], [184, -51]], dur: 1.2, stops: [[1, 'BATTERIE STURM', 'left']] },
        ],
        lines: [
          ['varga', "Two beaches, either side of the port. Red beach under the Seawall is yours and Tinker's. Three and Four fly in with you, then break off for Gold, to the east."],
          ['varga', "Get the first wave ashore, breach the wall, and silence Batterie Sturm on the point so the second wave can cross the bay into the harbor. Wheels up at 0440."],
        ],
      },
    ],
  },
  ringrail: {
    mission: 'ringrail', title: 'Ringrail',
    shots: [
      {
        type: 'map', view: 'hohen', front: 'cap2', caption: 'THEATER · AFTER STURMHAVEN',
        fx: [
          { at: 0.3, mark: 'sturmhaven', color: '#e3c24e' },
          { at: 0.6, ping: 'hohenwacht' },
          { line: 1, at: 0.2, route: [[176, -38.5], [172.4, -39.7], [170.6, -42.4], [170.6, -45.6], [172.4, -48.3], [176, -49.5], [179.6, -48.3], [181.4, -45.6], [181.4, -42.4], [179.6, -39.7], [176, -38.5]], dur: 3 },
        ],
        lines: [
          ['varga', "The Marines hold Sturmhaven. Hohenwacht has enemies on two sides now, and it answers us with trains."],
          ['varga', "Every time Holm leans on the line, the ring railway carries a train of flak round the city faster than his tanks can drive."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Lead. Come and look at Pip's nose. His aircraft's nose, I mean."],
          ['bram', "The sparrow. I chalked one on his trainer back at Harrow, and he asked very politely for a proper one. Don't let him get it shot up."],
        ],
      },
      {
        type: 'talk', who: 'pip', set: 'apron',
        lines: [
          ['pip', "It's a pip, Lead. A little bird. The chalk one washed off in the first rain."],
          ['pip', "My mother called me that. I thought, if I'm going to be Kestrel Four, I should have something on there that's mine."],
        ],
      },
      {
        type: 'talk', who: 'juno', set: 'apron',
        lines: [
          ['juno', "He's been reading the old Kestrel reports again. All of them. Out loud, in the mess."],
          ['juno', "He's good, Lead. I knew it the day he broke formation over Harrow. Don't you dare tell him."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "The ring has its own guard: three armored trains that never leave it. The Bureau fitted them with Aurora fire control."],
          ['sand', "One of them carries a lance. A small one. Small is still enough, Kestrel."],
        ],
      },
      {
        type: 'map', view: 'ring', front: 'cap2', caption: 'OPERATION RINGRAIL',
        fx: [
          { at: 0.2, route: [[176, -38.5], [172.4, -39.7], [170.6, -42.4], [170.6, -45.6], [171.8, -47.6]], dur: 3, stops: [[1, 'SIGNAL TOWERS', 'left'], [3, 'HOHEN VIADUCT', 'left'], [4, 'THE KREUZ', 'left']] },
          { line: 1, at: 0.3, unit: 'armor', p: [172, -36], side: 'us' },
        ],
        lines: [
          ['varga', "Fly the ring from the southern arc to the Kreuz junction. Wreck its signal towers, stop its trains, put the viaduct over the Hohen in the river."],
          ['varga', "All four of you, all the way round. Wheels up at 1030, Kestrel."],
        ],
      },
    ],
  },

  // ---- 32 · Scorched Earth
  scorched: {
    mission: 'scorched', title: 'Scorched Earth',
    shots: [
      {
        type: 'map', view: 'hohen', front: 'cap3', caption: 'THEATER · AFTER RINGRAIL', show: ['vorn'],
        fx: [
          { at: 0.3, mark: 'vorn', color: '#e08236' },
          { line: 1, at: 0.2, arrow: [[160.5, -32.5], [163, -35], [165, -37]], side: 'enemy', dur: 1.5 },
        ],
        lines: [
          ['varga', "The ring is cut. Hohenwacht's southern armies are pulling back up the Vorn valley, and they're burning it as they go."],
          ['varga', "Holm means to follow them. He can't if the bridges go. And if they blow the Vorn dams, the flood takes his bridgehead with it."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "Two dams, the upper and the lower. The Bureau signed the demolition order last night."],
          ['sand', "The water wouldn't stop at Holm. There are three towns of their own below the lower dam. They know that. They signed it anyway."],
        ],
      },
      {
        type: 'talk', who: 'pip', set: 'apron',
        lines: [
          ['pip', "Bram says if I scratch the sparrow he's painting a pigeon over it."],
          ['pip', "Juno told me not to scratch it, then. I think that was a joke, Lead. I've never heard her make one before."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'ops',
        lines: [
          ['sand', "One more thing. Last night's intercepts: the Aurora Mk1 has flown again. Repaired, more or less."],
          ['sand', "And Saker is back on Falcon Wing's roster. If anyone covers those pioneers, it will be them."],
        ],
      },
      {
        type: 'map', view: 'vorn', front: 'cap3', caption: 'OPERATION SCORCHED EARTH', show: ['vorn'],
        fx: [
          { at: 0.2, route: [[155, -27.5], [157.5, -30], [160.5, -33], [163, -35.5], [165, -37]], dur: 2.5, stops: [[1, 'BRIDGES', 'left'], [2, 'DEPOTS', 'left'], [4, 'LOWER DAM', 'right']] },
          { line: 0, at: 1.2, arrow: [[160.5, -33], [164.5, -33.5], [168, -36]], dur: 1.2 },
        ],
        lines: [
          ['varga', "Juno and Pip take the upper dam. Lead, you and Tinker fly the valley: the bridges, the torch crews, then the lower dam."],
          ['varga', "Nobody drowns today. Not ours, and not theirs. Wheels up at 0830."],
        ],
      },
    ],
  },
  cloudbreak: {
    mission: 'cloudbreak', title: 'Cloudbreak',
    shots: [
      {
        type: 'map', view: 'hohen', front: 'cap4', caption: 'THEATER · AFTER SCORCHED EARTH', show: ['vorn', 'wacht'],
        fx: [
          { at: 0.3, mark: 'nordheim', color: '#8fbf5c' },
        ],
        lines: [
          ['varga', "Both Vorn dams held, and Holm is across. Hohenwacht is all but surrounded."],
          ['varga', "The Bureau has one card left to play. Doctor Sand will tell you what it is."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "Aurora was never only lances and jets. There was always meant to be a bomb: one charge, the whole lance fired downward at once."],
          ['sand', "They have finished one. Only one. It flies at dawn in the Zenith, the largest aircraft they have ever built, and it is meant for Nordheim."],
        ],
      },
      {
        type: 'talk', who: 'pip', set: 'apron',
        lines: [
          ['pip', "We won't let that happen, right Lead?"],
          ['pip', "Bombing their own city just to stop us..."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops',
        lines: [
          ['varga', "Its escort is Falcon Wing. Saker, two new names, Laggar and Barbary... and Gyrfalcon, in the Mk1."],
          ['varga', "It flies above anything we have, except you. You'll climb through the deck in the dark and meet it at dawn."],
        ],
      },
      {
        type: 'map', view: 'hohen', front: 'cap4', caption: 'OPERATION CLOUDBREAK',
        fx: [
          { at: 0.2, arrow: [[176.5, -44.5], [179, -53], [168, -58], [156, -53], [150.5, -41]], side: 'enemy', dur: 2.6 },
          { line: 0, at: 0.6, route: [[150, -40], [151, -44], [154, -49], [159, -53]], dur: 2.0, stops: [[1, 'PICKETS', 'left'], [2, 'GUNSHIPS', 'left'], [3, 'ZENITH', 'right']] },
        ],
        lines: [
          ['varga', "It goes out over the coast and swings round onto Nordheim from the north. Break its screen and catch it before it reaches the Nord."],
          ['varga', "One bomber, one bomb. It does not reach Nordheim. Wheels up at 0400."],
        ],
      },
    ],
  },
  lastlight: {
    mission: 'lastlight', title: 'Last Light',
    shots: [
      {
        type: 'talk', who: 'varga', set: 'ops',
        lines: [
          ['varga', "Sub-Lieutenant Lev Kasza. Kestrel Four. His name went on the board this morning."],
          ['varga', "The Zenith came down with its bomb in one piece, and Nordheim slept through it. He bought that. I want all of you to know it."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Four's crew chief turned up at the shop at midnight with nothing left to fix. I gave her your landing gear to strip down. Some nights you need your hands busy."],
          ['bram', "It's searchlights tonight. I've blacked out every lamp on your jet that isn't a gauge, so you're a hole in the dark up there. Mind you fly back out of it."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Juno hasn't said ten words since we landed. She was out on the apron with her jet all night."],
          ['tinker', "Let me fly her wing tonight, Lead. I've been where she is. I'll talk to her up there."],
        ],
      },
      {
        type: 'map', view: 'ring', front: 'cap4', caption: 'THE LICHTGURTEL',
        fx: [
          { at: 0.2, mark: 'hohenwacht', color: '#e3c24e' },
          { line: 0, at: 0.6, route: [[175, -34.2], [175.4, -37], [175.8, -39.6], [176.1, -41.8]], dur: 2.2, stops: [[1, 'OUTER BELT', 'right'], [2, 'MIDDLE BELT', 'right'], [3, 'NACHTWACHE', 'left']] },
        ],
        lines: [
          ['varga', "Hammer goes for Hohenwacht at dawn, and they can't get through this: the Lichtgurtel. Searchlights, flak towers and night fighters, all the way round the city."],
          ['varga', "Kestrel goes in tonight and puts out the lights. Three belts of them, and at the end the Nachtwache, the great tower on the southern approach."],
        ],
      },
      {
        type: 'talk', who: 'juno', set: 'apron',
        lines: [
          ['juno', "I signed his first solo, Lead."],
          ['juno', "Bram painted a bird under my canopy last night. A little one. ...Let's go put the lights out."],
        ],
      },
    ],
  },
  hohenwacht: {
    mission: 'hohenwacht', title: 'Hohenwacht',
    shots: [
      {
        type: 'talk', who: 'varga', set: 'ops',
        lines: [
          ['varga', "Hammer went in at dawn. The ring was dark, and they got all the way to the Wacht without losing a plane."],
          ['varga', "Then something on the roof of the Wacht burned four of them out of the sky in under a minute. Hammer turned back. Twelve men didn't."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "It's called the Crown. An Aurora array: five lances round a core, built to fire straight up. Nothing that flies over the Wacht lives."],
          ['sand', "But it can only burn one thing with each lance at a time. A lance that's being torn apart can't hold its aim on a bomber."],
        ],
      },
      {
        type: 'map', view: 'ring', front: 'cap4', caption: 'OPERATION HOHENWACHT',
        fx: [
          { at: 0.2, mark: 'hohenwacht', color: '#e3c24e' },
          { line: 0, at: 0.6, route: [[176.4, -35], [176.3, -37.6], [176.1, -40], [175.9, -42.2], [175.2, -44.1]], dur: 2.4,
            stops: [[1, 'THE HOHEN', 'right'], [2, 'RING BOULEVARD', 'left'], [3, 'GOVT QUARTER', 'right'], [4, 'THE CROWN', 'left']] },
        ],
        lines: [
          ['varga', "So we go in on the ground. Marrick bridges the Hohen, Holm takes his armor up the Ring boulevard, and the 3rd Airborne drops on the government quarter."],
          ['varga', "Kestrel covers every one of them, all the way to the Wacht. Then you keep the Crown busy while Hammer bombs it."],
        ],
      },
      {
        type: 'talk', who: 'holm', set: 'dugout',
        lines: [
          ['holm', "Tanks in a city. I hate it, Kestrel. Every window's a gun and every corner's a trap."],
          ['holm', "Get us up the boulevard and I'll buy you every drink in Hohenwacht. I hear they're good."],
        ],
      },
      {
        type: 'talk', who: 'sefa', set: 'apron',
        lines: [
          ['sefa', "The 3rd jumps at noon. We've dropped onto worse, though I can't remember when."],
          ['sefa', "If you see chutes, they're mine. If you see guns near the chutes, they're yours."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Everyone's here, Lead. Holm, Marrick, Dunmore, Pike. Brask's ship is offshore. Even Sand's on the radio."],
          ['tinker', "There's weather building out at sea. Big weather. Let's be done before it gets here."],
        ],
      },
    ],
  },
  stormwake: {
    mission: 'stormwake', title: 'Stormwake',
    shots: [
      {
        type: 'talk', who: 'varga', set: 'ops',
        lines: [
          ['varga', "The storm came in off the Nordsee an hour after the Crown fell. Every Directorate squadron is on the ground, from here to the Nordmark."],
          ['varga', "They think it's grounded us too. It hasn't. Hammer goes in tonight, under the cloud, bombing on radar. The target is the Wacht."],
        ],
      },
      {
        type: 'talk', who: 'sand', set: 'lab',
        lines: [
          ['sand', "One thing they have was built to fly in weather like this: the Mk2. It's what the Mk1 was meant to be. Sealed against the storm, and the cooling finally works."],
          ['sand', "It won't overheat and limp home this time, Kestrel. And it can call the lightning down. If Gyrfalcon is flying it tonight, you'll have to bring him down."],
        ],
      },
      {
        type: 'map', view: 'ring', front: 'cap5', caption: 'OPERATION STORMWAKE',
        fx: [
          { at: 0.2, mark: 'wacht', color: '#e3c24e' },
          { line: 0, at: 0.6, route: [[187, -53.6], [184.3, -51.2], [181.5, -48.6], [178.8, -46.6], [176.8, -45.7]], dur: 2.4,
            stops: [[1, 'HARBOUR', 'right'], [2, 'RADAR BELT', 'right'], [3, 'INNER RING', 'right'], [4, 'THE WACHT', 'left']] },
        ],
        lines: [
          ['varga', "Kestrel goes in five minutes ahead of Hammer. In from the sea over Sturmhaven, through their radar belt and the inner ring, to the Wacht."],
          ['varga', "Their guns have radar that sees through cloud. Every dish you kill is a gun that can't see Hammer. Hohenwacht has until Hammer is over the city to take the terms."],
        ],
      },
      {
        type: 'talk', who: 'bram', set: 'shop',
        lines: [
          ['bram', "Three jets on the line tonight, and I keep counting four. Thirty years of this, and I still keep counting."],
          ['bram', "She's sealed against the rain as well as I can do it, Lead. Bring her back and I'll never ask you for anything again."],
        ],
      },
      {
        type: 'talk', who: 'juno', set: 'apron',
        lines: [
          ['juno', "Pip would have loved this. One last sortie, in a thunderstorm, with the whole war on it. He'd have been unbearable."],
          ['juno', "...I'm all right, Lead. Tinker made sure of it. Let's go and finish this."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "Last one, Lead. Whatever happens tonight, there's no more after this."],
          ['tinker', "I'll be on your wing the whole way. Same as always."],
        ],
      },
    ],
  },
  // after the last mission: the war's end, the flyover at Harrow, the credits
  epilogue: {
    mission: 'stormwake', title: 'Epilogue', ending: true, music: 'ending',
    shots: [
      {
        type: 'card', view: 'ring', front: 'cap6', kicker: 'Hohenwacht · The next morning', title: 'STORMWAKE', sub: 'The war is over',
        lines: [[null, "The storm blew itself out over the Nordsee before dawn. At six, in a room in the Wacht with no glass left in its windows, the Directorate signed the Republic's terms."]],
      },
      {
        type: 'map', view: 'north', front: ['cap5', 'cap6', 1.2], caption: 'THE WAR IS OVER',
        fx: [
          { at: 0.3, mark: 'hohenwacht', color: '#e3c24e' },
        ],
        lines: [
          [null, "Over the next week the Directorate's armies laid down their arms, from the Nordmark to the Kessel. The Aurora program was shut down, and its files went to a Republic commission."],
          [null, "Doctor Sand gave evidence for eleven days. Captain Dravik, callsign Gyrfalcon, was found in a field outside the Wacht with a broken arm. He asked to be the one to ground the Directorate's air force, and he was."],
        ],
      },
      {
        type: 'talk', who: 'varga', set: 'ops',
        lines: [
          ['varga', "High Command wants a parade through Hohenwacht. I told them Kestrel had somewhere else to be."],
          ['varga', "Harrow tower has cleared you for one more flight, Lead. Low over the field. Everyone's outside."],
        ],
      },
      {
        type: 'flyover',
        lines: [
          ['control', "Kestrel flight, Harrow tower. You're cleared low over the field. ...Take your time."],
          ['tinker', "Form up, Kestrel."],
          ['juno', "...For Pip."],
        ],
      },
      {
        type: 'talk', who: 'ace', set: 'apron',
        lines: [
          ['ace', "They let me out onto the apron to watch. I asked to. Your Major Varga said yes, which I didn't expect."],
          ['ace', "I carry the names of my fallen, and I will carry yours too, so that neither of us ever forgets what this peace cost."],
          ['ace', "When they let me fly again, I'd like it to be on the same side as you. I think I've had enough of the other."],
        ],
      },
      {
        type: 'talk', who: 'tinker', set: 'scope',
        lines: [
          ['tinker', "So that's it. No more sorties. I don't know what I'm meant to do with my mornings now, Lead."],
          ['tinker', "Bram says the jets are going to a museum. I told him over my dead body. ...Come on. Last one to the mess buys."],
        ],
      },
      {
        type: 'credits',
        lines: [[null, 'Thank you for flying with Kestrel.']],
      },
    ],
  },
};

// ---------------------------------------------------------------------------
// Settings for talk shots. back/front are painted once (and dithered); anim
// draws the moving parts every frame. side: where the speaker stands.
// ---------------------------------------------------------------------------
const glow = (g, x, y, r, col, a) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
};
const shash = (a, b) => { const s = Math.sin(a * 91.7 + b * 47.3) * 9631.17; return s - Math.floor(s); };

const SETTINGS = {
  // the operations room: wood panelling, a hanging lamp, the theater map on the wall
  ops: {
    side: 'left',
    back(g, front) {
      const wg = g.createLinearGradient(0, 0, 0, 160);
      wg.addColorStop(0, '#1b1d1a'); wg.addColorStop(1, '#383a35');
      g.fillStyle = wg; g.fillRect(0, 0, SCENE_W, 160);
      g.fillStyle = '#3b2d21'; g.fillRect(0, 160, SCENE_W, 80);
      g.fillStyle = '#2a2018'; for (let x = 0; x < SCENE_W; x += 40) g.fillRect(x, 162, 2, 78);
      g.fillStyle = '#4f3b2a'; g.fillRect(0, 158, SCENE_W, 4);
      glow(g, 150, 24, 190, '239,176,85', 0.2);
      // the map in its frame
      g.fillStyle = '#0e0f0d'; g.fillRect(203, 25, 188, 116);
      g.fillStyle = '#4f3b2a'; g.fillRect(204, 26, 184, 112);
      g.fillStyle = '#664c34'; g.fillRect(204, 26, 184, 2); g.fillRect(204, 26, 2, 112);
      g.imageSmoothingEnabled = true;
      g.drawImage(WarMap.base(NORTH_FRONTS.includes(front) ? 'north' : 'theater', front || 'invasion'), 208, 30, 176, 104);
      // clock
      g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(178, 40, 12, 0, TAU); g.fill();
      g.fillStyle = '#d3cbb4'; g.beginPath(); g.arc(178, 40, 10, 0, TAU); g.fill();
      g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(178, 40); g.lineTo(178, 33); g.moveTo(178, 40); g.lineTo(183, 42); g.stroke();
      // lamp
      g.fillStyle = '#1b1d1a'; g.fillRect(149, 0, 2, 12);
      g.fillStyle = '#424f2e'; g.beginPath(); g.moveTo(140, 20); g.lineTo(160, 20); g.lineTo(155, 11); g.lineTo(145, 11); g.closePath(); g.fill();
      g.fillStyle = '#f7d88a'; g.fillRect(146, 20, 8, 2);
    },
    front(g) {
      g.fillStyle = '#2a2018'; g.fillRect(0, 212, SCENE_W, 28);
      g.fillStyle = '#664c34'; g.fillRect(0, 210, SCENE_W, 3);
      g.save(); g.translate(262, 222); g.rotate(-0.08); g.fillStyle = '#b9b3a0'; g.fillRect(-22, -8, 44, 15); g.fillStyle = '#88867b'; for (let i = 0; i < 4; i++) g.fillRect(-18, -5 + i * 3, 28, 1); g.restore();
      g.save(); g.translate(310, 224); g.rotate(0.12); g.fillStyle = '#d3cbb4'; g.fillRect(-16, -7, 32, 13); g.fillStyle = '#8e2b26'; g.fillRect(-12, -4, 14, 2); g.restore();
      g.fillStyle = '#5c5d55'; g.fillRect(332, 203, 9, 10); g.fillStyle = '#383a35'; g.fillRect(341, 205, 3, 5);
      g.fillStyle = '#1b1d1a'; g.fillRect(352, 204, 30, 10); g.fillRect(350, 200, 34, 5);
      g.fillStyle = '#383a35'; g.fillRect(356, 206, 22, 2);
    },
    anim(g, t, sh) {
      // pins on the wall map: ours steady, theirs blinking
      const north = sh && NORTH_FRONTS.includes(sh.front), view = MAP_VIEWS[north ? 'north' : 'theater'];
      const pin = (wx, wy, col, on) => {
        if (!on) return;
        const x = Math.round(208 + (wx - view.x) * 0.88), y = Math.round(30 + (wy - view.y) * 0.88);
        if (x < 209 || x > 381 || y < 31 || y > 131) return;   // off the wall map
        g.fillStyle = '#0e0f0d'; g.fillRect(x, y + 1, 3, 3);
        g.fillStyle = col; g.fillRect(x - 1, y, 3, 3);
      };
      if (north) {
        // Act IV: the squadron forward at Vossberg, the Bureau's places pinned
        pin(174, 13, '#e3c24e', true);
        ((sh && sh.pins) || [[150, -40], [98, -36], [116, -57]]).forEach(([x, y], i) => pin(x, y, '#b8483a', Math.floor(t * 1.6 + i * 0.7) % 3 !== 0));
        return;
      }
      pin(156, 92, '#e3c24e', true);
      [[60, 100], [71, 65], [80, 76], [76, 90]].forEach(([x, y], i) => pin(x, y, '#b8483a', Math.floor(t * 1.6 + i * 0.7) % 3 !== 0));
    },
  },

  // the workshop in Hangar 2: corrugated wall, tool board, an engine on a stand
  shop: {
    side: 'right',
    back(g) {
      for (let x = 0; x < SCENE_W; x += 2) { g.fillStyle = (x >> 1) % 3 === 0 ? '#494b44' : (x >> 1) % 3 === 1 ? '#3b3d37' : '#2f312c'; g.fillRect(x, 0, 2, 214); }
      for (let i = 0; i < 9; i++) {
        const x = 20 + i * 43 + shash(i, 1) * 20, h = 40 + shash(i, 2) * 90;
        const gr = g.createLinearGradient(0, 18, 0, 18 + h);
        gr.addColorStop(0, 'rgba(102,76,52,0.55)'); gr.addColorStop(1, 'rgba(102,76,52,0)');
        g.fillStyle = gr; g.fillRect(x, 18, 3, h);
      }
      g.fillStyle = '#1b1d1a'; g.fillRect(0, 14, SCENE_W, 5);
      glow(g, 100, 20, 170, '239,176,85', 0.24);
      // tool board
      g.fillStyle = '#0e0f0d'; g.fillRect(13, 33, 162, 98);
      g.fillStyle = '#7d5f3f'; g.fillRect(14, 34, 160, 96);
      g.fillStyle = '#4f3b2a';
      for (let y = 38; y < 128; y += 6) for (let x = 18; x < 172; x += 6) g.fillRect(x, y, 1, 1);
      const steel = '#a09c8d';
      const wrench = (x, y, l, a) => {
        g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = steel; g.fillRect(-2, 0, 4, l);
        g.beginPath(); g.arc(0, 0, 4.5, 0, TAU); g.arc(0, l, 3.5, 0, TAU); g.fill();
        g.fillStyle = '#7d5f3f'; g.fillRect(-1.5, -5, 3, 4); g.restore();
      };
      wrench(30, 44, 44, 0); wrench(44, 46, 38, 0); wrench(56, 48, 30, 0);
      g.fillStyle = '#664c34'; g.fillRect(74, 44, 5, 52); g.fillStyle = '#5c5d55'; g.fillRect(68, 40, 17, 9);
      for (let i = 0; i < 4; i++) { g.fillStyle = ['#8e2b26', '#c79a2e', '#8e2b26', '#2c444c'][i]; g.fillRect(96 + i * 10, 44, 5, 16); g.fillStyle = steel; g.fillRect(97.5 + i * 10, 60, 2, 20 - i * 3); }
      g.strokeStyle = '#1b1d1a'; g.lineWidth = 3; g.beginPath(); g.arc(150, 70, 14, 0, TAU); g.stroke(); g.beginPath(); g.arc(150, 70, 9, 0, TAU); g.stroke();
      g.fillStyle = '#88867b'; g.fillRect(28, 100, 60, 4); g.fillRect(28, 108, 44, 4); g.fillRect(100, 98, 3, 26); g.fillRect(110, 104, 34, 3);
      // shelf and cans
      g.fillStyle = '#4f3b2a'; g.fillRect(10, 148, 170, 5);
      [['#8e2b26', 18, 18], ['#c79a2e', 34, 14], ['#5f8f4a', 50, 16], ['#8e2b26', 140, 12], ['#88867b', 154, 20]].forEach(([c, x, h]) => {
        g.fillStyle = c; g.fillRect(x, 148 - h, 12, h); g.fillStyle = 'rgba(14,15,13,0.4)'; g.fillRect(x + 8, 148 - h, 4, h); g.fillStyle = '#383a35'; g.fillRect(x + 3, 145 - h, 6, 3);
      });
      // engine on a stand
      g.fillStyle = '#383a35'; g.fillRect(40, 196, 6, 16); g.fillRect(160, 196, 6, 16);
      const eg = g.createLinearGradient(0, 160, 0, 200);
      eg.addColorStop(0, '#88867b'); eg.addColorStop(0.4, '#5c5d55'); eg.addColorStop(1, '#292b27');
      g.fillStyle = eg; g.beginPath(); g.roundRect(24, 160, 160, 40, 18); g.fill();
      g.fillStyle = '#1b1d1a'; for (let x = 48; x < 180; x += 22) g.fillRect(x, 161, 3, 38);
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(184, 180, 6, 18, 0, 0, TAU); g.fill();
      // lamp
      g.fillStyle = '#1b1d1a'; g.fillRect(99, 0, 2, 16);
      g.fillStyle = '#5c5d55'; g.beginPath(); g.moveTo(88, 26); g.lineTo(112, 26); g.lineTo(106, 15); g.lineTo(94, 15); g.closePath(); g.fill();
      g.fillStyle = '#f7d88a'; g.fillRect(95, 26, 10, 2);
    },
    front(g) {
      g.fillStyle = '#3b2d21'; g.fillRect(0, 214, SCENE_W, 26);
      g.fillStyle = '#7d5f3f'; g.fillRect(0, 212, SCENE_W, 3);
      g.fillStyle = '#383a35'; g.fillRect(36, 198, 26, 15); g.fillRect(44, 192, 10, 7); g.fillStyle = '#5c5d55'; g.fillRect(36, 198, 26, 3);
      g.fillStyle = '#8e2b26'; g.beginPath(); g.moveTo(130, 213); g.lineTo(152, 207); g.lineTo(160, 213); g.closePath(); g.fill();
      g.fillStyle = '#88867b'; g.fillRect(176, 202, 12, 11); g.fillStyle = '#5c5d55'; g.fillRect(176, 202, 12, 2);
    },
    anim(g, t) {
      // a welder somewhere behind the engine
      const k = Math.floor(t / 1.4), local = t - k * 1.4;
      if (local < 0.7) {
        const sx = 120, sy = 168;
        if (local < 0.25) { g.fillStyle = '#fff6d6'; g.fillRect(sx - 1, sy - 1, 3, 3); }
        for (let i = 0; i < 12; i++) {
          const a = -Math.PI * (0.15 + shash(k, i) * 0.7), v = 40 + shash(i, k) * 60;
          const x = sx + Math.cos(a) * v * local, y = sy + Math.sin(a) * v * local + 160 * local * local;
          if (y > 211) continue;
          g.fillStyle = i % 3 ? '#efb055' : '#fff6d6'; g.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
      }
    },
  },

  // the radar room at Harrow Control: a big scope and a console
  scope: {
    side: 'left',
    back(g) {
      g.fillStyle = '#131c22'; g.fillRect(0, 0, SCENE_W, SCENE_H);
      g.fillStyle = '#1a2830'; for (let x = 0; x < SCENE_W; x += 50) g.fillRect(x, 0, 2, 200);
      g.fillStyle = '#22353e'; for (let x = 0; x < SCENE_W; x += 50) for (let y = 8; y < 200; y += 24) g.fillRect(x + 5, y, 2, 2);
      glow(g, 300, 110, 130, '95,143,74', 0.16);
      g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(300, 108, 90, 0, TAU); g.fill();
      g.fillStyle = '#494b44'; g.beginPath(); g.arc(300, 108, 86, 0, TAU); g.fill();
      g.fillStyle = '#292b27'; g.beginPath(); g.arc(300, 108, 82, 0, TAU); g.fill();
      g.fillStyle = '#1d2616'; g.beginPath(); g.arc(300, 108, 78, 0, TAU); g.fill();
      g.strokeStyle = '#28331d'; g.lineWidth = 1;
      for (const r of [26, 52, 77]) { g.beginPath(); g.arc(300.5, 108.5, r, 0, TAU); g.stroke(); }
      g.beginPath(); g.moveTo(222, 108.5); g.lineTo(378, 108.5); g.moveTo(300.5, 30); g.lineTo(300.5, 186); g.stroke();
      g.fillStyle = '#5c5d55';
      for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; g.fillRect(Math.round(300 + Math.cos(a) * 84), Math.round(108 + Math.sin(a) * 84), 1, 1); }
      Font.draw(g, 'PPI-3', 300, 190, '#88867b', { align: 'center', shadow: false });
    },
    front(g) {
      g.fillStyle = '#292b27'; g.fillRect(0, 206, SCENE_W, 34);
      g.fillStyle = '#5c5d55'; g.fillRect(0, 204, SCENE_W, 3);
      for (let i = 0; i < 5; i++) {
        const x = 214 + i * 34;
        g.fillStyle = '#0e0f0d'; g.beginPath(); g.arc(x, 226, 6, 0, TAU); g.fill();
        g.fillStyle = '#494b44'; g.beginPath(); g.arc(x, 225, 5, 0, TAU); g.fill();
        g.fillStyle = '#d3cbb4'; g.fillRect(x - 1, 220, 2, 4);
      }
    },
    anim(g, t) {
      const cx = 300, cy = 108, a = t * 1.5;
      for (let k = 13; k >= 0; k--) {
        const ang = a - k * 0.045, col = k < 2 ? '#8fbf5c' : k < 6 ? '#5f8f4a' : '#344126';
        WarMap.line(g, cx, cy, Math.round(cx + Math.cos(ang) * 76), Math.round(cy + Math.sin(ang) * 76), col);
      }
      for (const [ang, r] of [[2.3, 40], [2.5, 58], [2.45, 66], [2.7, 50], [2.2, 70], [3.4, 30], [4.6, 62], [0.9, 48]]) {
        const d = ((a - ang) % TAU + TAU) % TAU;
        const col = d < 0.5 ? '#ebe2c8' : d < 2 ? '#8fbf5c' : d < 3.6 ? '#5f8f4a' : null;
        if (!col) continue;
        g.fillStyle = col; g.fillRect(Math.round(cx + Math.cos(ang) * r) - 1, Math.round(cy + Math.sin(ang) * r), 2, d < 2 ? 2 : 1);
      }
      for (let i = 0; i < 10; i++) {
        const on = Math.floor(t * 2 + shash(i, 3) * 6) % 4 !== 0;
        g.fillStyle = on ? ['#b8483a', '#e3c24e', '#8fbf5c'][i % 3] : '#383a35';
        g.fillRect(206 + i * 18, 212, 3, 2);
      }
    },
  },

  // Marrick's bridging park on the Tarn road: grey river light, pontoons
  // stacked on their trucks, a crane with a section swinging from its hook
  bridgepark: {
    side: 'left',
    back(g) {
      const sk = g.createLinearGradient(0, 0, 0, 112);
      sk.addColorStop(0, '#383a35'); sk.addColorStop(1, '#88867b');
      g.fillStyle = sk; g.fillRect(0, 0, SCENE_W, 112);
      g.fillStyle = 'rgba(56,58,53,0.5)';
      for (const [x, y, w] of [[0, 22, 210], [160, 40, 240], [60, 62, 180]]) g.fillRect(x, y, w, 4);
      // the far bank: a tree line and a smoke column
      g.fillStyle = '#2f3a24';
      for (let x = 0; x < SCENE_W; x += 5) { const h = 8 + shash(x, 2) * 12; g.fillRect(x, 100 - h, 6, h + 4); }
      for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(41,43,39,${0.5 - i * 0.1})`; g.beginPath(); g.ellipse(330 + i * 6, 86 - i * 18, 9 + i * 4, 10, 0.3, 0, TAU); g.fill(); }
      g.fillStyle = '#3e4a2c'; g.fillRect(0, 100, SCENE_W, 6);
      // the river
      g.fillStyle = '#38545a'; g.fillRect(0, 106, SCENE_W, 24);
      g.fillStyle = '#5f7c79';
      for (let i = 0; i < 20; i++) g.fillRect(Math.round(shash(i, 7) * SCENE_W), 109 + (i % 5) * 4, 6 + Math.round(shash(i, 3) * 14), 1);
      // the near bank, churned to mud
      g.fillStyle = '#4f3b2a'; g.fillRect(0, 130, SCENE_W, 84);
      g.fillStyle = '#5a4430';
      for (let i = 0; i < 34; i++) g.fillRect(Math.round(shash(i, 11) * SCENE_W), 134 + Math.round(shash(i, 13) * 74), 8 + Math.round(shash(i, 5) * 18), 2);
      // a pontoon truck, side on, its boat on the bed
      const tx = 300, ty = 170;
      g.fillStyle = 'rgba(14,15,13,0.45)'; g.beginPath(); g.ellipse(tx, ty + 22, 70, 5, 0, 0, TAU); g.fill();
      for (const wx of [tx - 44, tx + 10, tx + 40]) { g.fillStyle = '#0e0f0d'; g.beginPath(); g.arc(wx, ty + 16, 8, 0, TAU); g.fill(); g.fillStyle = '#383a35'; g.beginPath(); g.arc(wx, ty + 16, 3, 0, TAU); g.fill(); }
      g.fillStyle = '#1a2830'; g.fillRect(tx - 62, ty - 4, 26, 20);
      g.fillStyle = '#2c444c'; g.fillRect(tx - 61, ty - 3, 24, 18);
      g.fillStyle = '#7b958c'; g.fillRect(tx - 58, ty, 10, 6);
      g.fillStyle = '#2c444c'; g.fillRect(tx - 36, ty + 4, 96, 9);
      g.fillStyle = '#e3c24e'; g.fillRect(tx - 36, ty + 8, 96, 2);
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.moveTo(tx - 38, ty + 4); g.lineTo(tx + 58, ty + 4); g.lineTo(tx + 66, ty - 18); g.lineTo(tx - 30, ty - 18); g.closePath(); g.fill();
      g.fillStyle = '#4a6769'; g.beginPath(); g.moveTo(tx - 36, ty + 2); g.lineTo(tx + 56, ty + 2); g.lineTo(tx + 63, ty - 16); g.lineTo(tx - 29, ty - 16); g.closePath(); g.fill();
      g.fillStyle = '#38545a'; for (let k = 0; k < 8; k++) g.fillRect(tx - 26 + k * 11, ty - 15, 2, 16);
      // the crane: a lattice boom reaching out over the water
      g.fillStyle = 'rgba(14,15,13,0.45)'; g.beginPath(); g.ellipse(236, 156, 22, 3, 0, 0, TAU); g.fill();
      g.fillStyle = '#0e0f0d'; g.fillRect(218, 148, 36, 8);
      g.fillStyle = '#1b1d1a'; g.fillRect(222, 132, 28, 18);
      g.fillStyle = '#383a35'; g.fillRect(224, 134, 24, 14);
      g.fillStyle = '#c79a2e'; g.fillRect(224, 144, 24, 2);
      g.strokeStyle = '#1b1d1a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(232, 134); g.lineTo(168, 30); g.stroke();
      g.lineWidth = 1;
      for (let k = 0; k < 9; k++) { const u = k / 9, x = lerp(236, 168, u), y = lerp(134, 30, u); g.beginPath(); g.moveTo(x - 4, y + 2); g.lineTo(x + 4, y - 6); g.stroke(); }
      g.beginPath(); g.moveTo(242, 134); g.lineTo(168, 30); g.stroke();
    },
    front(g) {
      g.fillStyle = '#2a2018'; g.fillRect(0, 214, SCENE_W, 26);
      g.fillStyle = '#664c34'; for (let x = 0; x < SCENE_W; x += 26) g.fillRect(x, 212, 22, 5);
      g.fillStyle = '#3b2d21'; for (let x = 0; x < SCENE_W; x += 26) g.fillRect(x + 22, 212, 4, 5);
      // a jerrycan and a coil of cable
      g.fillStyle = '#0e0f0d'; g.fillRect(352, 192, 18, 22); g.fillStyle = '#424f2e'; g.fillRect(353, 193, 16, 20);
      g.fillStyle = '#2f3a24'; g.fillRect(356, 189, 6, 4);
      g.strokeStyle = '#1b1d1a'; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(322, 207 - k * 2, 14, 5, 0, 0, TAU); g.stroke(); }
    },
    anim(g, t) {
      // the section swinging from the hook
      const sw = Math.sin(t * 1.1) * 4, hx = 168 + sw, hy = 82;
      g.strokeStyle = '#1b1d1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(168, 30); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = '#0e0f0d'; g.fillRect(Math.round(hx - 25), hy, 50, 10);
      g.fillStyle = '#5c5d55'; g.fillRect(Math.round(hx - 24), hy + 1, 48, 8);
      g.fillStyle = '#383a35'; for (let k = 0; k < 6; k++) g.fillRect(Math.round(hx - 22 + k * 8), hy + 2, 1, 6);
    },
    animFront(g, t) {
      // drizzle
      g.fillStyle = 'rgba(160,156,141,0.5)';
      for (let i = 0; i < 40; i++) {
        const x = (shash(i, 1) * SCENE_W + t * 30) % SCENE_W, y = (shash(i, 2) * 214 + t * 160 + i * 13) % 214;
        g.fillRect(Math.round(x), Math.round(y), 1, 3);
      }
    },
  },

  // Holm's dugout on the east bank: sandbag parapet, timber revetment, a
  // trench map, a field telephone; shells landing beyond the parapet
  dugout: {
    side: 'left',
    back(g) {
      const sk = g.createLinearGradient(0, 0, 0, 64);
      sk.addColorStop(0, '#1f2426'); sk.addColorStop(1, '#4a4a40');
      g.fillStyle = sk; g.fillRect(0, 0, SCENE_W, 64);
      // smoke over the far bank
      for (let i = 0; i < 5; i++) {
        const x = 150 + i * 58 + shash(i, 4) * 26;
        const gr = g.createLinearGradient(0, 0, 0, 60);
        gr.addColorStop(0, 'rgba(56,58,53,0)'); gr.addColorStop(1, 'rgba(41,43,39,0.85)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, 34, 12 + shash(i, 5) * 12, 32, 0.15, 0, TAU); g.fill();
      }
      // sandbag parapet
      for (let row = 0; row < 3; row++) {
        for (let x = -14 + (row % 2) * 14; x < SCENE_W + 14; x += 28) {
          const y = 48 + row * 10;
          g.fillStyle = '#1b1d1a'; g.beginPath(); g.roundRect(x - 1, y - 1, 28, 12, 5); g.fill();
          g.fillStyle = row === 0 ? '#7d6a4c' : '#6b5a40'; g.beginPath(); g.roundRect(x, y, 26, 10, 4); g.fill();
          g.fillStyle = 'rgba(14,15,13,0.28)'; g.fillRect(x + 2, y + 7, 22, 2);
        }
      }
      // timber revetment
      for (let x = 0; x < SCENE_W; x += 18) {
        g.fillStyle = (x / 18) % 2 ? '#4f3b2a' : '#47352a'; g.fillRect(x, 78, 16, 136);
        g.fillStyle = '#2a2018'; g.fillRect(x + 16, 78, 2, 136);
      }
      g.fillStyle = '#2a2018'; g.fillRect(0, 94, SCENE_W, 6); g.fillRect(0, 172, SCENE_W, 6);
      g.fillStyle = '#5a4430'; g.fillRect(0, 94, SCENE_W, 2); g.fillRect(0, 172, SCENE_W, 2);
      glow(g, 300, 96, 150, '239,176,85', 0.2);
      // the trench map, pinned to the boards
      g.fillStyle = '#0e0f0d'; g.fillRect(223, 106, 78, 56);
      g.fillStyle = '#b9b3a0'; g.fillRect(224, 107, 76, 54);
      g.strokeStyle = '#5f7c79'; g.lineWidth = 4;
      g.beginPath(); g.moveTo(252, 107); g.bezierCurveTo(244, 128, 258, 140, 250, 161); g.stroke();
      g.fillStyle = '#8e2b26';
      for (let y = 110; y < 158; y += 4) g.fillRect(264 + ((y / 4) % 2 ? 2 : -1), y, 2, 3);
      g.fillStyle = '#c75b26'; for (const [x, y] of [[232, 116], [236, 134], [231, 150]]) { g.fillRect(x, y, 4, 2); g.fillRect(x + 1, y - 1, 2, 4); }
      g.fillStyle = '#2c444c'; for (const [x, y] of [[276, 118], [282, 140], [274, 152]]) g.fillRect(x, y, 3, 3);
      g.fillStyle = '#d3cbb4'; g.fillRect(260, 104, 3, 4); g.fillRect(296, 104, 3, 4);
      // field telephone on a shelf, and its cable
      g.fillStyle = '#2a2018'; g.fillRect(318, 150, 74, 5);
      g.fillStyle = '#0e0f0d'; g.fillRect(332, 124, 36, 27);
      g.fillStyle = '#424f2e'; g.fillRect(333, 125, 34, 25);
      g.fillStyle = '#1b1d1a'; g.fillRect(337, 119, 26, 6); g.fillRect(335, 117, 6, 4); g.fillRect(359, 117, 6, 4);
      g.fillStyle = '#88867b'; g.beginPath(); g.arc(342, 137, 4, 0, TAU); g.fill();
      g.fillStyle = '#1b1d1a'; g.fillRect(352, 132, 10, 2); g.fillRect(352, 137, 10, 2); g.fillRect(352, 142, 10, 2);
      g.strokeStyle = '#1b1d1a'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(367, 142); g.bezierCurveTo(392, 160, 380, 188, 399, 198); g.stroke();
      // rifles against the wall
      g.fillStyle = '#2a2018';
      for (const x of [378, 388]) { g.save(); g.translate(x, 210); g.rotate(-0.12); g.fillRect(-1, -62, 3, 62); g.fillStyle = '#1b1d1a'; g.fillRect(-1, -70, 2, 10); g.fillStyle = '#2a2018'; g.restore(); }
    },
    front(g) {
      g.fillStyle = '#2a241c'; g.fillRect(0, 212, SCENE_W, 28);
      g.fillStyle = '#4f3b2a'; for (let x = 0; x < SCENE_W; x += 12) g.fillRect(x, 215, 9, 4);
      g.fillStyle = '#1b1d1a'; g.fillRect(0, 210, SCENE_W, 3);
      // ammunition boxes and a helmet
      g.fillStyle = '#0e0f0d'; g.fillRect(246, 190, 46, 23); g.fillStyle = '#424f2e'; g.fillRect(247, 191, 44, 21);
      g.fillStyle = '#c79a2e'; g.fillRect(252, 198, 18, 2); g.fillStyle = '#2f3a24'; g.fillRect(247, 191, 44, 3);
      g.fillStyle = '#0e0f0d'; g.fillRect(296, 196, 36, 17); g.fillStyle = '#4c5433'; g.fillRect(297, 197, 34, 15);
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(268, 190, 12, 7, 0, Math.PI, TAU); g.fill();
      g.fillStyle = '#5c5d45'; g.beginPath(); g.ellipse(268, 190, 11, 6, 0, Math.PI, TAU); g.fill();
      g.fillStyle = '#383a35'; g.fillRect(255, 189, 26, 2);
      // the hanging lamp
      g.fillStyle = '#1b1d1a'; g.fillRect(300, 78, 1, 10);
      g.fillStyle = '#383a35'; g.fillRect(296, 88, 9, 3);
      g.fillStyle = '#f7d88a'; g.fillRect(297, 91, 7, 6);
      g.fillStyle = '#383a35'; g.fillRect(296, 97, 9, 2);
    },
    anim(g, t) {
      // a shell lands beyond the parapet: a flash on the skyline, then dirt pattering down
      const k = Math.floor(t / 2.6), local = t - k * 2.6;
      const x = Math.round(150 + shash(k, 7) * 230);
      if (local < 0.2) {
        g.fillStyle = 'rgba(239,176,85,0.22)'; g.fillRect(0, 0, SCENE_W, 48);
        g.fillStyle = local < 0.08 ? '#fff6d6' : '#efb055'; g.fillRect(x - 4, 42, 9, 6);
      } else if (local < 1.0) {
        const u = (local - 0.2) / 0.8;
        g.fillStyle = '#383a35'; g.fillRect(x - 6, Math.round(44 - u * 18), 13, Math.round(4 + u * 12));
      }
      if (local > 0.3 && local < 1.8) {
        for (let i = 0; i < 7; i++) {
          const fx = Math.round(210 + shash(k, i) * 180), fy = Math.round(62 + (local - 0.3) * 110 * (0.6 + shash(i, k)));
          if (fy < 208) { g.fillStyle = '#6b5a40'; g.fillRect(fx, fy, 1, 2); }
        }
      }
    },
  },

  // the flight line at Harrow at dawn: a transport warming up, troopers filing aboard
  apron: {
    side: 'left',
    back(g) {
      const sk = g.createLinearGradient(0, 0, 0, 150);
      sk.addColorStop(0, '#262d31'); sk.addColorStop(0.55, '#5c5048'); sk.addColorStop(1, '#b8703a');
      g.fillStyle = sk; g.fillRect(0, 0, SCENE_W, 150);
      glow(g, 310, 150, 130, '247,216,138', 0.32);
      g.fillStyle = 'rgba(41,43,39,0.6)';
      for (const [x, y, w] of [[0, 34, 170], [200, 24, 200], [120, 64, 160], [250, 86, 150]]) g.fillRect(x, y, w, 3);
      // the far edge of the field: low hills, a hangar, a control tower
      g.fillStyle = '#383a35'; g.beginPath(); g.moveTo(0, 150);
      for (let x = 0; x <= SCENE_W; x += 20) g.lineTo(x, 136 - 5 * Math.sin(x * 0.02) - shash(x, 2) * 4);
      g.lineTo(SCENE_W, 150); g.fill();
      g.fillStyle = '#292b27'; g.beginPath(); g.moveTo(204, 150); g.lineTo(204, 128); g.quadraticCurveTo(234, 112, 264, 128); g.lineTo(264, 150); g.fill();
      g.fillStyle = '#1b1d1a'; g.fillRect(220, 136, 28, 14);
      g.fillStyle = '#292b27'; g.fillRect(276, 116, 10, 34); g.fillRect(272, 110, 18, 7);
      g.fillStyle = '#8fb8c9'; g.fillRect(274, 112, 14, 2);
      // the apron
      const ap = g.createLinearGradient(0, 150, 0, 214);
      ap.addColorStop(0, '#5c5d55'); ap.addColorStop(1, '#383a35');
      g.fillStyle = ap; g.fillRect(0, 150, SCENE_W, 64);
      g.fillStyle = '#c79a2e'; for (let i = 0; i < 7; i++) g.fillRect(150 + i * 36, 204 - i * 5, 14, 2);
      // the transport, nose left
      const tx = 304, ty = 158;
      g.fillStyle = 'rgba(14,15,13,0.5)'; g.beginPath(); g.ellipse(tx + 2, 190, 78, 6, 0, 0, TAU); g.fill();
      g.fillStyle = '#1b1d1a'; g.fillRect(tx - 22, ty + 8, 2, 18); g.fillRect(tx + 4, ty + 8, 2, 18); g.fillRect(tx + 62, ty + 6, 2, 11);
      g.fillStyle = '#0e0f0d'; g.fillRect(tx - 25, ty + 23, 8, 7); g.fillRect(tx + 1, ty + 23, 8, 7); g.fillRect(tx + 60, ty + 15, 6, 5);
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.moveTo(tx + 48, ty - 6); g.lineTo(tx + 70, ty - 36); g.lineTo(tx + 82, ty - 36); g.lineTo(tx + 78, ty - 3); g.fill();
      g.fillStyle = '#4c575a'; g.beginPath(); g.moveTo(tx + 52, ty - 7); g.lineTo(tx + 71, ty - 34); g.lineTo(tx + 80, ty - 34); g.lineTo(tx + 76, ty - 6); g.fill();
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(tx, ty, 76, 13, 0, 0, TAU); g.fill();
      const fg = g.createLinearGradient(0, ty - 12, 0, ty + 12);
      fg.addColorStop(0, '#76817f'); fg.addColorStop(0.5, '#4c575a'); fg.addColorStop(1, '#2a3336');
      g.fillStyle = fg; g.beginPath(); g.ellipse(tx, ty, 74, 11, 0, 0, TAU); g.fill();
      g.fillStyle = '#1b1d1a'; g.fillRect(tx - 68, ty - 7, 11, 4);
      g.fillStyle = '#8fb8c9'; g.fillRect(tx - 67, ty - 6, 9, 2);
      g.fillStyle = '#1b1d1a'; for (let i = 0; i < 6; i++) g.fillRect(tx - 44 + i * 11, ty - 4, 4, 3);
      g.fillStyle = '#0e0f0d'; g.fillRect(tx + 30, ty - 6, 10, 15);   // the open door
      g.fillStyle = '#2a2018'; g.fillRect(tx + 31, ty - 5, 8, 13);
      g.fillStyle = '#d3cbb4'; g.beginPath(); g.arc(tx + 52, ty, 5, 0, TAU); g.fill();
      g.fillStyle = '#2c444c'; g.beginPath(); g.arc(tx + 52, ty, 3, 0, TAU); g.fill();
      g.fillStyle = '#0e0f0d'; g.fillRect(tx - 38, ty - 2, 44, 5);
      g.fillStyle = '#3d4a4e'; g.fillRect(tx - 37, ty - 1, 42, 3);
      for (const ex of [tx - 32, tx - 6]) {
        g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(ex, ty + 2, 10, 5, 0, 0, TAU); g.fill();
        g.fillStyle = '#5c5d55'; g.beginPath(); g.ellipse(ex, ty + 1, 9, 4, 0, 0, TAU); g.fill();
        g.fillStyle = '#1b1d1a'; g.fillRect(ex - 11, ty, 3, 3);
      }
      // the windsock's mast
      g.fillStyle = '#1b1d1a'; g.fillRect(380, 96, 2, 56);
    },
    front(g) {
      g.fillStyle = '#292b27'; g.fillRect(0, 214, SCENE_W, 26);
      g.fillStyle = '#5c5d55'; g.fillRect(0, 212, SCENE_W, 3);
      for (const [x, c] of [[214, '#8e2b26'], [231, '#424f2e']]) {
        g.fillStyle = '#0e0f0d'; g.fillRect(x - 1, 193, 16, 20);
        g.fillStyle = c; g.fillRect(x, 194, 14, 18);
        g.fillStyle = 'rgba(14,15,13,0.35)'; g.fillRect(x + 10, 194, 4, 18);
        g.fillStyle = '#1b1d1a'; g.fillRect(x, 199, 14, 1); g.fillRect(x, 206, 14, 1);
      }
    },
    anim(g, t) {
      // props turning over
      for (const ex of [272, 298]) {
        const on = Math.floor(t * 24) % 2;
        g.fillStyle = on ? '#a09c8d' : '#6f6d64';
        if (on) g.fillRect(ex - 12, 151, 1, 16); else g.fillRect(ex - 13, 156, 3, 6);
      }
      // troopers filing aboard
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.1 + i / 6) % 1;
        if (u > 0.94) continue;
        const x = Math.round(214 + u * 122), y = 186 - Math.round(u * 8), step = Math.floor(t * 6 + i) % 2;
        g.fillStyle = '#0e0f0d'; g.fillRect(x - 2, y - 11, 7, 13);
        g.fillStyle = '#4c5433'; g.fillRect(x - 1, y - 9, 5, 7);
        g.fillStyle = '#6b5a40'; g.fillRect(x + 3, y - 8, 2, 5);
        g.fillStyle = '#5c5d45'; g.fillRect(x - 1, y - 11, 5, 3);
        g.fillStyle = '#2a2018'; g.fillRect(x + (step ? 0 : 2), y - 2, 2, 4); g.fillRect(x + (step ? 2 : 0), y - 2, 2, 3);
      }
      // windsock and a blinking beacon on the tower
      const sw = Math.sin(t * 2.6);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i % 2 ? '#d3cbb4' : '#c75b26';
        g.fillRect(382 - (i + 1) * 5, 97 + i + Math.round(sw * i * 0.6), 5, 6 - Math.floor(i / 2) * 2);
      }
      if (Math.floor(t * 1.4) % 2) { g.fillStyle = '#efb055'; g.fillRect(280, 107, 2, 2); }
    },
  },

  // Dr. Sand's workroom: a concrete cellar (at Vossberg, then the Black
  // Archive itself), crates stencilled for Tann, a chalkboard of ring diagrams, and
  // a ward emitter humming on the bench
  lab: {
    side: 'right',
    back(g) {
      const wg = g.createLinearGradient(0, 0, 0, 172);
      wg.addColorStop(0, '#16191c'); wg.addColorStop(1, '#33373a');
      g.fillStyle = wg; g.fillRect(0, 0, SCENE_W, 172);
      // the vault's arch ribs and concrete pour lines
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(SCENE_W, 0); g.lineTo(SCENE_W, 14); g.quadraticCurveTo(200, -10, 0, 14); g.fill();
      for (const x of [0, 132, 264, 396]) {
        g.fillStyle = '#25282b'; g.fillRect(x - 7, 8, 14, 164);
        g.fillStyle = '#3e4245'; g.fillRect(x - 7, 8, 2, 164);
      }
      g.fillStyle = 'rgba(14,15,13,0.35)';
      for (let y = 40; y < 170; y += 34) g.fillRect(0, y, SCENE_W, 1);
      glow(g, 96, 22, 170, '239,176,85', 0.16);
      // the chalkboard: the test ring, the lance, sums
      g.fillStyle = '#0e0f0d'; g.fillRect(12, 30, 160, 72);
      g.fillStyle = '#5c4330'; g.fillRect(13, 31, 158, 70);
      g.fillStyle = '#1d2616'; g.fillRect(16, 34, 152, 64);
      g.strokeStyle = '#a09c8d'; g.lineWidth = 1;
      g.beginPath(); g.arc(52.5, 66.5, 22, 0, TAU); g.stroke();
      g.beginPath(); g.arc(52.5, 66.5, 4, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(52.5, 66.5); g.lineTo(70.5, 53.5); g.moveTo(74.5, 66.5); g.lineTo(96.5, 44.5); g.stroke();
      g.fillStyle = '#b9b3a0'; g.fillRect(71, 52, 3, 3);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 3 ? '#88867b' : '#b9b3a0'; g.fillRect(100, 42 + i * 8, 22 + shash(i, 7) * 40, 1); }
      Font.draw(g, 'TANN', 102, 86, '#a09c8d', { shadow: false });
      // crates stencilled for Tann, stacked against the far wall
      const crate = (x, y, w, h, label) => {
        g.fillStyle = '#0e0f0d'; g.fillRect(x - 1, y - 1, w + 2, h + 2);
        g.fillStyle = '#4c5433'; g.fillRect(x, y, w, h);
        g.fillStyle = '#5d6640'; g.fillRect(x, y, w, 2); g.fillRect(x, y, 2, h);
        g.fillStyle = '#383f26'; g.fillRect(x + 3, y + h / 2, w - 6, 1);
        if (label) Font.draw(g, label, x + 4, y + 4, '#b9b3a0', { shadow: false });
      };
      crate(178, 104, 46, 30, 'AUR-7'); crate(186, 74, 38, 29, 'AUR'); crate(226, 112, 40, 22, '');
      // the bench
      g.fillStyle = '#0e0f0d'; g.fillRect(0, 140, 196, 8);
      g.fillStyle = '#5c4330'; g.fillRect(0, 141, 194, 5);
      g.fillStyle = '#2a2018'; g.fillRect(8, 148, 6, 30); g.fillRect(176, 148, 6, 30);
      // on it: drawings, a lamp, the ward emitter's coil
      g.fillStyle = '#d3cbb4'; g.fillRect(16, 135, 34, 6); g.fillStyle = '#b9b3a0'; g.fillRect(24, 133, 30, 3);
      g.fillStyle = '#1b1d1a'; g.fillRect(150, 112, 2, 29); g.fillRect(142, 110, 14, 5);
      g.fillStyle = '#494b44'; g.fillRect(96, 126, 40, 15); g.fillStyle = '#292b27'; g.fillRect(100, 129, 32, 9);
      g.fillStyle = '#88867b'; for (let i = 0; i < 5; i++) g.fillRect(104 + i * 6, 118, 3, 9);
      // the floor
      g.fillStyle = '#26282a'; g.fillRect(0, 172, SCENE_W, 68);
      g.fillStyle = '#1b1d1a'; for (let x = 0; x < SCENE_W; x += 66) g.fillRect(x, 172, 1, 68);
      g.fillStyle = '#383a35'; g.fillRect(0, 172, SCENE_W, 2);
    },
    front(g) {
      // cable runs across the floor to the emitter
      g.fillStyle = '#0e0f0d'; g.fillRect(0, 226, 160, 4); g.fillRect(156, 196, 4, 34);
      g.fillStyle = '#292b27'; g.fillRect(0, 227, 158, 2);
      g.fillStyle = '#494b44'; g.fillRect(4, 212, 36, 22); g.fillStyle = '#5c5d55'; g.fillRect(4, 212, 36, 2);
      g.fillStyle = '#e3c24e'; g.fillRect(10, 218, 4, 2);
    },
    anim(g, t) {
      // the emitter's coil breathes violet, and now and then it arcs
      const k = 0.5 + Math.sin(t * 2.4) * 0.5;
      glow(g, 116, 120, 30 + k * 10, '185,168,208', 0.16 + k * 0.12);
      g.fillStyle = k > 0.5 ? '#e0d6ef' : '#b9a8d0';
      for (let i = 0; i < 5; i++) g.fillRect(104 + i * 6, 117, 3, 1);
      if (Math.floor(t * 7) % 9 === 0) {
        let x = 104, y = 116;
        g.fillStyle = '#e0d6ef';
        for (let i = 0; i < 6; i++) { const nx = x + 4, ny = 110 + Math.round(shash(Math.floor(t * 7), i) * 6); WarMap.line(g, x, y, nx, ny, '#e0d6ef'); x = nx; y = ny; }
      }
      // the bulb sways a little on its flex
      const sx = Math.round(96 + Math.sin(t * 0.9) * 2);
      g.fillStyle = '#1b1d1a'; g.fillRect(96, 0, 1, 14); g.fillRect(sx - 3, 14, 7, 4);
      g.fillStyle = '#f7d88a'; g.fillRect(sx - 2, 18, 5, 3);
      // the desk lamp's pool of light on the drawings
      glow(g, 148, 132, 26, '247,216,138', 0.2);
    },
  },

  // the bridge of the RNS Halvard: grey sea and fjord walls through the
  // windows, a radar repeater, the ship rolling gently under it all
  bridge: {
    side: 'left',
    PANES: [[8, 24, 92, 84], [106, 24, 92, 84], [204, 24, 92, 84], [302, 24, 92, 84]],
    back(g) {
      const wg = g.createLinearGradient(0, 0, 0, SCENE_H);
      wg.addColorStop(0, '#1b1d1a'); wg.addColorStop(1, '#2c3134');
      g.fillStyle = wg; g.fillRect(0, 0, SCENE_W, SCENE_H);
      g.fillStyle = '#0e0f0d'; g.fillRect(0, 0, SCENE_W, 16);
      g.fillStyle = '#383a35'; for (let x = 20; x < SCENE_W; x += 60) g.fillRect(x, 0, 3, 16);
      // window frames (the panes themselves are painted moving, in anim)
      g.fillStyle = '#0e0f0d'; g.fillRect(2, 18, 396, 96);
      for (const [x, y, w, h] of SETTINGS.bridge.PANES) { g.fillStyle = '#7d8e8e'; g.fillRect(x, y, w, h); }
      g.fillStyle = '#494b44'; g.fillRect(2, 18, 396, 2);
      // the console under the windows
      g.fillStyle = '#383a35'; g.fillRect(0, 114, SCENE_W, 44);
      g.fillStyle = '#494b44'; g.fillRect(0, 114, SCENE_W, 3);
      g.fillStyle = '#292b27'; g.fillRect(0, 156, SCENE_W, 4);
      for (let i = 0; i < 9; i++) {
        const x = 214 + i * 20;
        g.fillStyle = '#0e0f0d'; g.beginPath(); g.arc(x, 132, 6, 0, TAU); g.fill();
        g.fillStyle = '#d3cbb4'; g.beginPath(); g.arc(x, 132, 4.5, 0, TAU); g.fill();
        g.strokeStyle = '#1b1d1a'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 132); g.lineTo(x + Math.cos(i * 1.7) * 3.5, 132 + Math.sin(i * 1.7) * 3.5); g.stroke();
      }
      // the radar repeater's hood
      g.fillStyle = '#292b27'; g.fillRect(326, 190, 44, 32);
      g.fillStyle = '#0e0f0d'; g.beginPath(); g.arc(348, 170, 30, 0, TAU); g.fill();
      g.fillStyle = '#494b44'; g.beginPath(); g.arc(348, 170, 28, 0, TAU); g.fill();
      g.fillStyle = '#131c22'; g.beginPath(); g.arc(348, 170, 24, 0, TAU); g.fill();
      // the floor
      g.fillStyle = '#1b1d1a'; g.fillRect(0, 222, SCENE_W, 18);
    },
    front(g) {
      g.fillStyle = '#0e0f0d'; g.fillRect(0, 228, 300, 12);
      g.fillStyle = '#5c5d55'; g.fillRect(0, 226, 300, 3);
      // binoculars and a chart on the console's end
      g.fillStyle = '#1b1d1a'; g.fillRect(232, 214, 10, 12); g.fillRect(245, 214, 10, 12); g.fillRect(240, 217, 7, 4);
      g.save(); g.translate(276, 222); g.rotate(-0.06); g.fillStyle = '#b9b3a0'; g.fillRect(-18, -7, 36, 13); g.fillStyle = '#4a6769'; g.fillRect(-14, -4, 18, 6); g.restore();
    },
    anim(g, t) {
      // the ship rolls: the horizon tilts and lifts behind the glass
      const roll = Math.sin(t * 0.7) * 0.035, lift = Math.sin(t * 0.7 + 0.8) * 3;
      for (const [x, y, w, h] of SETTINGS.bridge.PANES) {
        g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.translate(200, 70 + lift); g.rotate(roll); g.translate(-200, -70);
        const sk = g.createLinearGradient(0, 10, 0, 80);
        sk.addColorStop(0, '#5c6466'); sk.addColorStop(1, '#8e9a98');
        g.fillStyle = sk; g.fillRect(-20, 0, 440, 90);
        // the fjord walls, snow along their tops
        g.fillStyle = '#2a2f30'; g.beginPath(); g.moveTo(-20, 82);
        for (let wx = -20; wx <= 140; wx += 12) g.lineTo(wx, 40 + wx * 0.22 + shash(wx, 1) * 8);
        g.lineTo(150, 82); g.fill();
        g.beginPath(); g.moveTo(250, 82);
        for (let wx = 250; wx <= 420; wx += 12) g.lineTo(wx, 76 - (wx - 250) * 0.24 + shash(wx, 2) * 8);
        g.lineTo(420, 82); g.fill();
        g.fillStyle = '#b9b3a0';
        for (let wx = -20; wx <= 140; wx += 12) g.fillRect(wx, 40 + wx * 0.22 + shash(wx, 1) * 8, 8, 2);
        for (let wx = 250; wx <= 420; wx += 12) g.fillRect(wx, 76 - (wx - 250) * 0.24 + shash(wx, 2) * 8, 8, 2);
        // the sea, with the swell running past
        g.fillStyle = '#38545a'; g.fillRect(-20, 80, 440, 60);
        g.fillStyle = '#5f7c79';
        for (let i = 0; i < 26; i++) {
          const wx = ((shash(i, 3) * 440 - t * (12 + shash(i, 4) * 10)) % 440 + 440) % 440 - 20;
          g.fillRect(Math.round(wx), 84 + Math.round(shash(i, 5) * 40), 6 + Math.round(shash(i, 6) * 8), 1);
        }
        // a destroyer ahead, ploughing on
        g.fillStyle = '#1b1d1a'; g.fillRect(232, 76, 30, 4); g.fillRect(242, 70, 8, 6); g.fillRect(245, 64, 2, 6);
        g.restore();
      }
      // the repeater's sweep and the fjord's echo on it
      const a = t * 1.8, cx = 348, cy = 170;
      for (let k = 10; k >= 0; k--) {
        const ang = a - k * 0.05, col = k < 2 ? '#8fb8c9' : k < 5 ? '#4a6769' : '#22353e';
        WarMap.line(g, cx, cy, Math.round(cx + Math.cos(ang) * 22), Math.round(cy + Math.sin(ang) * 22), col);
      }
      g.fillStyle = '#4a6769';
      for (let i = -3; i <= 3; i++) { g.fillRect(cx - 12 + i, cy - 18 + Math.abs(i) * 4, 2, 2); g.fillRect(cx + 10 + i, cy - 18 + Math.abs(i) * 4, 2, 2); }
      // a light on the console blinks
      if (Math.floor(t * 1.2) % 2) { g.fillStyle = '#b8483a'; g.fillRect(212, 146, 3, 2); }
    },
  },
};

// Harrow Field from above, for the epilogue's flyover: the runway up the
// middle, the apron and hangars on the right with the crowd out in front.
// The ground is painted pixel by pixel; what stands on it is modelled (kit.js).
function paintHarrow(g) {
  const GRASS = ramp('#28331d', '#3a482a', '#4c5a34', '#636e40'), TAR = ramp('#292b27', '#3e3f3a', '#4f504a', '#66665e'), SLAB = ramp('#494b44', '#5f5f57', '#77756b', '#949082'), DIRT = ramp('#3b2d21', '#5c4a36', '#7a6648', '#968260');
  const im = g.createImageData(SCENE_W, SCENE_H), D = im.data, N = (x, y, k, o = 0) => Noise.at(x / k + o, y / k + o * 1.7);
  const taxi = (x, y) => (x >= 252 && x < 266) || (x >= 228 && x < 252 && ((y >= 30 && y < 40) || (y >= 196 && y < 206))) || (x >= 266 && x < 284 && ((y >= 60 && y < 70) || (y >= 160 && y < 170)));
  for (let y = 0; y < SCENE_H; y++) for (let x = 0; x < SCENE_W; x++) {
    const fine = Noise.grain(x, y) - 0.5, wide = N(x, y, 9), mid = N(x, y, 2.6, 40);
    let c;
    if (x >= 172 && x < 228) {
      const m = Math.abs(x - 199.5), wear = N(x * 3, y * 0.4, 5, 9);
      const line = ((x === 175 || x === 224) || (m < 1.2 && (y + 18) % 22 < 11)) && wear < 0.8;
      c = line ? [196 + fine * 40, 188 + fine * 40, 164 + fine * 40] : rampAt(TAR, 0.42 + (mid - 0.5) * 0.3 + fine * 0.16 - 0.22 * Math.exp(-((m - 9) ** 2) / 30) * (0.4 + wear) - ((y + 6) % 60 < 1 ? 0.2 : 0) - (x === 172 || x === 227 ? 0.2 : 0));
    } else if (taxi(x, y)) {
      c = x >= 258 && x < 259 && y % 8 < 4 ? [188, 146, 52] : rampAt(TAR, 0.56 + (mid - 0.5) * 0.3 + fine * 0.16 - (y % 28 < 1 ? 0.14 : 0));
    } else if (x >= 284 && y >= 36 && y < 204) {
      const u = x - 284, v = y - 36, sl = shash(Math.floor(u / 14), Math.floor(v / 14) + 3), oil = smooth(0.7, 0.95, N(x, y, 5, 77));
      c = rampAt(SLAB, 0.5 + (sl - 0.5) * 0.16 + (mid - 0.5) * 0.16 + fine * 0.1 - (u % 14 === 0 || v % 14 === 0 ? 0.24 : 0) - oil * 0.4);
    } else {
      const road = Math.abs(x - 105.5 - (N(3, y, 30, 5) - 0.5) * 2), edge = Math.min(Math.abs(x - 171), Math.abs(x - 228), x > 240 && x < 284 ? Math.min(Math.abs(x - 251), Math.abs(x - 266)) : 99);
      const worn = Math.max(smooth(4, 0, edge) * 0.75, smooth(6, 2.4, road) * 0.8, smooth(0.72, 0.9, wide) * 0.5, x > 266 && (y < 60 || y > 180) ? 0.12 : 0);
      if (road < 2.6) c = rampAt(DIRT, 0.62 + (mid - 0.5) * 0.4 + fine * 0.2 - (Math.abs(road - 1.3) < 0.6 ? 0.16 : 0));
      else {
        c = rampAt(GRASS, 0.4 + (wide - 0.5) * 0.5 + (mid - 0.5) * 0.24 + fine * 0.2 + (x > 110 ? (Math.floor(x / 12) % 2 ? 0.05 : -0.05) : -0.06));
        if (N(x, y, 1.8, 90) < worn) { const d = rampAt(DIRT, 0.5 + fine * 0.3); c = [lerp(c[0], d[0], 0.6), lerp(c[1], d[1], 0.6), lerp(c[2], d[2], 0.6)]; }
      }
    }
    const o = (y * SCENE_W + x) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  // a third jet's empty stand
  g.fillStyle = '#c79a2e'; g.fillRect(300, 184, 24, 1); g.fillRect(300, 184, 1, 16); g.fillRect(323, 184, 1, 16);
  // what stands on it, north to south
  const put = [], add = (y, s, x) => put.push([y, s, x]), R = makeRng(1947);
  for (let i = 0; i < 74; i++) {      // the wood on the left, thinning toward the road
    const x = R.range(-4, 92), y = R.range(-6, SCENE_H + 8); if (Math.hypot(x - 63, y - 58) < 20 || N(x, y, 22, 3) < 0.34 + x * 0.0022) continue;
    add(y, Kit.tree(R() < 0.3 ? 'pine' : 'oak', R.range(8, 15), i % 4, ['leaf', 'leafB', 'leafC'][i % 3]), x);
  }
  for (let i = 0; i < 26; i++) add(i * 10 - 4 + R.range(-3, 3), Kit.stamp('bush', i % 7), 117 + R.range(-2, 2));
  const hangar = v => {
    const r = new Relief(150, 150);
    r.box(0, 0, 122, 104, 15, { top: MAT.tar, wall: MAT.brick });
    r.add((u, w) => (Math.abs(u) > 60 || Math.abs(w) > 51 ? -1 : 15 + 21 * Math.sqrt(1 - (w / 51.5) ** 2)), 82, 0, 0, 0, { top: MAT.hangar, wall: MAT.timber, hw: 60, hl: 51, tone: (u, w) => (((u + 600) % 10) < 1.4 ? -0.14 : 0) + (Noise.at(u / 5 + v * 9, w / 5) - 0.5) * 0.3 + (Math.abs(w) < 5 && ((u + 603) % 30) < 14 ? 0.24 : 0) + (u < -56 ? 0.16 : 0) });
    for (const u of [-34, 0, 34]) r.box(u, 0, 5, 5, 40, { top: MAT.steel });
    r.box(-62, 0, 4, 84, 13, { top: MAT.timber, wall: MAT.tar });
    return r.render();
  };
  add(76, hangar(0), 366); add(148, hangar(1), 366);
  const tower = new Relief(70, 90);   // the control tower
  tower.box(0, 4, 26, 24, 20, { top: MAT.concrete, wall: MAT.plaster }); tower.box(0, 2, 17, 16, 30, { top: MAT.concrete, wall: MAT.plaster }); tower.box(0, 2, 21, 19, 40, { top: MAT.slate, wall: ramp('#24404f', '#5d8aa0', '#8fb8c9') }); tower.box(4, 0, 1.6, 1.6, 56, { top: MAT.steel });
  add(24, tower.render(), 312);
  add(14, Kit.stamp('hut', 0, Math.PI / 2), 350); add(16, Kit.stamp('hut', 1, Math.PI / 2), 384);
  add(178, Kit.stamp('bowser', 0, 0.2), 338); add(222, Kit.stamp('office', 0), 344); add(216, Kit.stamp('lorry', 0, 1.6), 300); add(228, Kit.stamp('lorry', 1, 1.5), 316);
  for (let i = 0; i < 4; i++) add(220 + (i % 2) * 6, Kit.tree('oak', 10 + i, i, 'leaf'), 374 + i * 8);
  put.sort((a, b) => a[0] - b[0]);
  for (const [y, m, x] of put) g.drawImage(m.img, Math.round(x - m.ax), Math.round(y - m.ay));
  // two Wrens parked by the second hangar, and the windsock's mast
  for (const [x, y] of [[318, 112], [318, 142]]) { const v = SPR.wren.get(-Math.PI / 2); g.globalAlpha = 0.34; g.drawImage(SPR.wren.variant(v, 'shadow'), Math.round(x - v.img.width / 2 + 2), Math.round(y - v.img.height / 2 + 3)); g.globalAlpha = 1; g.drawImage(v.img, Math.round(x - v.img.width / 2), Math.round(y - v.img.height / 2)); }
  g.fillStyle = 'rgba(10,14,12,0.45)'; g.fillRect(64, 63, 7, 2); g.fillStyle = '#88867b'; g.fillRect(62, 56, 2, 8);
  // the crowd along the apron's edge
  const coats = ['#a09c8d', '#664c34', '#38545a', '#8e2b26', '#4c5433', '#d3cbb4', '#c79a2e'];
  for (let i = 0; i < 150; i++) {
    const x = 285 + Math.floor(shash(i, 10) * 10), y = 44 + Math.floor(shash(i, 11) * 150);
    g.fillStyle = 'rgba(10,14,12,0.5)'; g.fillRect(x + 1, y + 1, 3, 2);
    g.fillStyle = coats[Math.floor(shash(i, 12) * coats.length)]; g.fillRect(x, y, 2, 2);
  }
}

// The closing credits, in order. Names come from the cast, so they match the
// radio. The sortie count comes from the pilot file.
function creditRows() {
  const H = (text) => ({ text: text.toUpperCase(), color: '#c75b26', gap: 14 });
  const N = (text, gap = 11) => ({ text, color: '#d3cbb4', gap });
  const gap = (n) => ({ text: '', gap: n });
  const name = id => CAST[id].name;
  const s = Store.load();
  return [
    { text: 'STORMWAKE', color: '#d3cbb4', scale: 3, gap: 30 },
    { text: 'THE WAR IS OVER', color: '#e3c24e', gap: 40 },
    H('Kestrel Squadron'),
    N('Kestrel One · You'), N('Kestrel Two · ' + name('tinker')), N('Kestrel Three · ' + name('juno')),
    { text: 'Kestrel Four · ' + name('pip') + ', in memory', color: '#e3c24e', gap: 30 },
    H('Harrow Field'),
    N(name('varga') + ' · Commanding officer'), N(name('bram') + ' · Crew chief'), N('Harrow Control', 30),
    H('The Republic'),
    N(name('holm')), N(name('sefa')), N(name('marrick')), N(name('dustoff')), N(name('brask')), N(name('hammer') + ' · Hammer Lead'), N(name('sand'), 30),
    H('The Directorate air force'),
    N(name('ace')), N(name('saker')), N('Falcon Wing: Lanner, Merlin, Laggar and Barbary'), N('and Hobby', 40),
    { text: 'SORTIES FLOWN · ' + fmt(s.sorties | 0), color: '#e3c24e', gap: 30 },
    gap(20),
    { text: 'THANK YOU FOR FLYING', color: '#d3cbb4', scale: 2, gap: 20 },
  ];
}

// ---------------------------------------------------------------------------
// Scene player
// ---------------------------------------------------------------------------
const Scene = {
  cur: null,
  layers: new Map(),
  CPS: 48,                 // typing speed, characters per second

  init() {
    this.canvas = $('scene-canvas');
    this.ctx = this.canvas.getContext('2d');
    const mk = () => { const c = document.createElement('canvas'); c.width = SCENE_W; c.height = SCENE_H; return c; };
    this.lo = mk(); this.lctx = this.lo.getContext('2d', { willReadFrequently: true });
    this.prev = mk(); this.pctx = this.prev.getContext('2d', { willReadFrequently: true });
    this.mid = document.createElement('canvas'); this.mctx = this.mid.getContext('2d');
    $('scene').addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button') || !this.cur || this.cur.ended) return;
      Sfx.init();
      this.advance();
    });
    $('btn-scene-skip').addEventListener('click', e => { e.currentTarget.blur(); this.skip(); });
    $('btn-scene-launch').addEventListener('click', () => this.finish('launch'));
    $('btn-scene-hangar').addEventListener('click', () => this.finish('hangar'));
    $('btn-scene-shop').addEventListener('click', () => this.finish('shop'));
    $('btn-scene-base').addEventListener('click', () => this.finish('base'));
    // a new file's first briefing asks for a difficulty before the buttons
    $('scene-diff-opts').innerHTML = Object.entries(DIFFICULTY).map(([id, d]) =>
      `<button type="button" data-diff="${id}" aria-pressed="false"><b>${esc(d.name)}</b><span class="sub">${esc(d.short)}</span></button>`).join('');
    $('scene-diff-opts').addEventListener('click', e => {
      const b = e.target.closest('[data-diff]');
      if (b && this.cur && this.cur.picking) this.pickDiff(b.dataset.diff);
    });
    // refit when the window or the text box changes size (the box is sized
    // for the scene's longest line and keeps a row for the end buttons, so
    // within a scene it holds still)
    let pending = false;
    const refit = () => { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; if (this.cur && UI.current === 'scene') this.resize(); }); };
    if (window.ResizeObserver) { const ro = new ResizeObserver(refit); ro.observe($('scene-box')); ro.observe($('scene')); }
    window.addEventListener('resize', refit);
  },

  // opts.mode: 'campaign' marks the scene seen when it ends
  play(id, opts = {}) {
    const def = SCENES[id];
    if (!def) return false;
    const M = MISSIONS[def.mission], e = campaignEntry(def.mission);
    this.cur = { id, def, opts, shot: -1, line: 0, t: 0, fade: 0, ended: false, from: {} };
    $('scene-kicker').textContent = [Tier.ngp() ? 'NG+' : '', e ? e.act : '', M.name, def.title + (def.draft ? ' (stand-in)' : '')].filter(Boolean).join(' · ');
    $('scene-end').classList.remove('on');
    $('scene-next').hidden = false;
    $('btn-scene-skip').style.visibility = '';
    // the ending has nothing left to launch
    $('btn-scene-launch').hidden = !!def.ending;
    $('btn-scene-hangar').hidden = !!def.ending;
    $('btn-scene-shop').hidden = !!def.ending;
    // gold when there's kit new this act you can afford (campaign only)
    $('btn-scene-shop').classList.toggle('shimmer', !def.ending && !Mode.free() && Upgrades.newAffordable().length > 0);
    // the first briefing of a new file: difficulty first (its row is laid
    // out from the start, so nothing moves when it's swapped for the buttons)
    this.cur.picking = opts.mode === 'campaign' && def.mission === CAMPAIGN[0].mission && !def.ending && Difficulty.unasked();
    $('scene-diff').hidden = !this.cur.picking;
    $('scene-diff').classList.add('off');
    $('scene-acts').classList.remove('off');
    this.markDiff();
    UI.show('scene');
    if (def.music) Sfx.music(def.music);
    if (document.activeElement) document.activeElement.blur();
    this.resize();
    this.goShot(0, true);
    return true;
  },

  ended() { return !this.cur || this.cur.ended; },

  goShot(i, cut) {
    const c = this.cur;
    c.from = {};
    if (!cut) { this.pctx.drawImage(this.lo, 0, 0); c.fade = 1; }
    c.shot = i; c.t = 0; c.line = 0; c.lineT = [0]; c.flyT = null; c.flySnd = false;
    const sh = c.def.shots[i];
    $('scene-prog').textContent = `${i + 1}/${c.def.shots.length}`;
    this.canvas.setAttribute('aria-label', sh.type === 'talk' ? `${CAST[sh.who].name}, ${CAST[sh.who].role}` : sh.type === 'map' ? `War map: ${(sh.caption || '').toLowerCase()}`
      : sh.type === 'flyover' ? 'Kestrel flight passes low over Harrow Field in the missing man formation, one slot empty' : sh.type === 'credits' ? 'Credits' : sh.title);
    this.startLine();
  },

  startLine() {
    const c = this.cur, [who, text] = c.def.shots[c.shot].lines[c.line];
    c.lineT[c.line] = c.t;
    c.chars = 0; c.typing = true; c.text = text; c.who = who;
    const face = $('scene-face'), cite = $('scene-who');
    if (who) {
      face.src = PORTRAITS[who].toDataURL(); face.hidden = false;
      cite.textContent = CAST[who].name; cite.style.color = CAST[who].color; cite.hidden = false;
    } else {
      face.hidden = true; cite.hidden = true;
    }
    $('scene-box').classList.toggle('narrator', !who);
    $('scene-text').textContent = '';
    $('scene-sr').textContent = (who ? CAST[who].name + ': ' : '') + text;
    $('scene-next').classList.remove('ready');
  },

  advance() {
    const c = this.cur;
    if (!c || c.ended) return;
    if (c.typing) { c.chars = c.text.length; c.typing = false; this.syncText(); return; }
    Sfx.ui();
    const sh = c.def.shots[c.shot];
    if (c.line + 1 < sh.lines.length) { c.line++; this.startLine(); return; }
    if (c.shot + 1 < c.def.shots.length) { this.goShot(c.shot + 1); return; }
    this.end();
  },

  // straight to the last line of the last shot, then the end buttons
  skip() {
    const c = this.cur;
    if (!c || c.ended) return;
    Sfx.ui();
    const last = c.def.shots.length - 1;
    if (c.shot !== last) this.goShot(last);
    const sh = c.def.shots[last];
    while (c.line < sh.lines.length - 1) { c.line++; this.startLine(); }
    c.t = Math.max(c.t, 60);   // (past the end of the credits roll)
    c.chars = c.text.length; c.typing = false; this.syncText();
    this.end();
  },

  end() {
    const c = this.cur;
    c.ended = true;
    if (c.opts.mode === 'campaign') Progress.markSeen(c.id);
    $('scene-next').hidden = true;
    $('btn-scene-skip').style.visibility = 'hidden';   // keeps its space: nothing moves
    $('scene-end').classList.add('on');
    $('scene-acts').classList.toggle('off', !!c.picking);
    $('scene-diff').classList.toggle('off', !c.picking);
    setTimeout(() => {
      if (this.cur !== c) return;
      const f = c.picking ? document.querySelector(`#scene-diff-opts [data-diff="${Difficulty.get()}"]`) : $(c.def.ending ? 'btn-scene-base' : 'btn-scene-launch');
      f.focus({ preventScroll: true });
    }, 220);
  },

  markDiff() {
    const d = Difficulty.get();
    document.querySelectorAll('#scene-diff-opts [data-diff]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.diff === d)));
  },
  // the difficulty's chosen: on to the usual buttons
  pickDiff(id) {
    const c = this.cur;
    Sfx.ui();
    Difficulty.set(id);
    this.markDiff();
    c.picking = false;
    $('scene-diff').classList.add('off');
    $('scene-acts').classList.remove('off');
    $('btn-scene-launch').focus({ preventScroll: true });
  },

  finish(action) {
    if (!this.cur) return;
    if (!this.cur.ended) this.end();
    // (Start on the pad, while it's asking, keeps the difficulty it shows)
    if (this.cur.picking && action === 'launch') { this.pickDiff(Difficulty.get()); return; }
    this.cur = null;
    if (action === 'launch') App.launch();
    else { Sfx.ui(); UI.show(action === 'hangar' ? 'hangar' : action === 'shop' ? 'shop' : 'hub'); }
  },

  syncText() {
    const c = this.cur;
    $('scene-text').textContent = c.text.slice(0, c.chars);
    $('scene-next').classList.toggle('ready', !c.typing);
  },

  frame(dt) {
    const c = this.cur;
    if (!c) return;
    c.t += dt;
    if (c.fade > 0) c.fade = Math.max(0, c.fade - dt / 0.4);
    if (c.typing) {
      const before = Math.floor(c.chars);
      c.chars = Math.min(c.text.length, c.chars + dt * this.CPS);
      const now = Math.floor(c.chars);
      if (now !== before) {
        if (c.who && /\S/.test(c.text[now - 1] || '') && now % 2 === 0) Sfx.voice(CAST[c.who].voice);
        this.syncText();
      }
      if (c.chars >= c.text.length) { c.typing = false; this.syncText(); }
    }
    this.render();
    this.present();
  },

  // ---------------------------------------------------------------- drawing
  layer(key, paint) {
    if (!this.layers.has(key)) {
      const cv = document.createElement('canvas');
      cv.width = SCENE_W; cv.height = SCENE_H;
      const g = cv.getContext('2d', { willReadFrequently: true });
      paint(g);
      pixelize(g, SCENE_W, SCENE_H, { dither: 14, alpha: 100 });
      this.layers.set(key, cv);
    }
    return this.layers.get(key);
  },

  render() {
    const c = this.cur, g = this.lctx, sh = c.def.shots[c.shot];
    g.clearRect(0, 0, SCENE_W, SCENE_H);
    if (sh.type === 'map') this.drawMap(g, sh, c);
    else if (sh.type === 'talk') this.drawTalk(g, sh, c);
    else if (sh.type === 'flyover') this.drawFlyover(g, sh, c);
    else if (sh.type === 'credits') this.drawCredits(g, sh, c);
    else this.drawCard(g, sh, c);
    pixelize(g, SCENE_W, SCENE_H);
    if (c.fade > 0) this.dissolve(g, this.pctx, 1 - c.fade, 'shot');
  },

  // Ordered-dither dissolve: pixels whose Bayer threshold is above p still
  // show the old picture. Works in 2x2 blocks for a chunkier 90s look.
  dissolve(g, from, p, tag) {
    const c = this.cur;
    if (!c.from[tag]) c.from[tag] = from.getImageData(0, 0, SCENE_W, SCENE_H);
    const img = g.getImageData(0, 0, SCENE_W, SCENE_H);
    const a = new Uint32Array(img.data.buffer), b = new Uint32Array(c.from[tag].data.buffer);
    for (let y = 0; y < SCENE_H; y++) {
      const by = ((y >> 1) & 3) * 4;
      for (let x = 0; x < SCENE_W; x++) if (BAYER[by + ((x >> 1) & 3)] + 0.5 > p) a[y * SCENE_W + x] = b[y * SCENE_W + x];
    }
    g.putImageData(img, 0, 0);
  },

  drawCard(g, sh, c) {
    const view = sh.view || 'theater';
    g.drawImage(this.layer('card|' + view + '|' + sh.front, lg => {
      lg.drawImage(WarMap.base(view, sh.front), 0, 0);
      lg.fillStyle = 'rgba(14,15,13,0.86)'; lg.fillRect(0, 0, SCENE_W, SCENE_H);
    }), 0, 0);
    const n = Math.floor(c.t * 16);
    Font.draw(g, sh.kicker.toUpperCase(), SCENE_W / 2, 74, '#c75b26', { align: 'center' });
    Font.draw(g, sh.title, SCENE_W / 2, 94, '#d3cbb4', { align: 'center', scale: 3, max: n });
    if (c.t > 1.1) {
      g.fillStyle = '#8e2b26'; g.fillRect(SCENE_W / 2 - 60, 128, 120, 2);
      Font.draw(g, sh.sub.toUpperCase(), SCENE_W / 2, 138, '#e3c24e', { align: 'center' });
    }
  },

  // The epilogue: Kestrel low over Harrow Field in the missing man formation,
  // once, after Tinker forms them up.
  drawFlyover(g, sh, c) {
    g.drawImage(this.layer('flyover', paintHarrow), 0, 0);
    const t = c.t;
    // the windsock stirs; the crowd waves
    const sw = Math.sin(t * 1.3) * 2;
    g.fillStyle = '#c75b26'; g.fillRect(64, 58, 10 + Math.round(sw), 3); g.fillStyle = '#d3cbb4'; g.fillRect(68 + Math.round(sw / 2), 58, 2, 3);
    for (let i = 0; i < 60; i++) {
      if ((Math.floor(t * 3 + shash(i, 9) * 7)) % 4) continue;
      const x = 285 + Math.floor(shash(i, 10) * 10), y = 44 + Math.floor(shash(i, 11) * 150);
      g.fillStyle = '#efe3c2'; g.fillRect(x, y - 1, 1, 1);
    }
    // the flight: one pass, a beat after Tinker's line has typed out. A
    // finger-four with its third slot empty: lead, Tinker on the left,
    // Juno out on the far right, and the gap between them.
    if (c.flyT == null && c.line >= 1 && !c.typing) c.flyT = t + 0.5;
    const k = c.flyT == null ? -1 : t - c.flyT;
    if (k >= 1.2 && !c.flySnd) { c.flySnd = true; Sfx.flyby(); }   // (as they go over)
    const y0 = 300 - k * 95;
    if (k >= 0 && y0 > -110) {
      const slots = [['player', 184, 0], ['wing', 152, 26], ['k3', 248, 52]];
      for (const [id, x, dy] of slots) {
        const v = SPR[id].get(0, 1), img = v.img, y = y0 + dy;
        g.globalAlpha = 0.35;
        g.drawImage(SPR[id].variant(v, 'shadow'), Math.round(x - img.width / 2 + 12), Math.round(y - img.height / 2 + 10));
        g.globalAlpha = 1;
      }
      for (const [id, x, dy] of slots) {
        const img = SPR[id].get(0, 1).img, y = y0 + dy;
        // contrail and engine glow behind
        for (let j = 1; j < 10; j++) { g.fillStyle = j < 3 ? '#efb055' : 'rgba(211,203,180,' + (0.3 - j * 0.03) + ')'; g.fillRect(x - 1, Math.round(y + 16 + j * 4), 2, 3); }
        g.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height / 2));
      }
    }
  },

  // The credits roll over the map of the peace and on off the top; the last
  // line stops in the middle and stays there on its own.
  drawCredits(g, sh, c) {
    g.drawImage(this.layer('credits', lg => {
      lg.drawImage(WarMap.base('north', 'cap6'), 0, 0);
      lg.fillStyle = 'rgba(14,15,13,0.93)'; lg.fillRect(0, 0, SCENE_W, SCENE_H);
    }), 0, 0);
    const rows = creditRows();
    let total = 0;
    for (const r of rows) total += r.gap;
    const lastY = total - rows[rows.length - 1].gap;
    const roll = c.t * 16, stop = Math.min(roll, SCENE_H + 10 + lastY - SCENE_H / 2);
    let y = SCENE_H + 10;
    rows.forEach((r, i) => {
      const ry = y - (i === rows.length - 1 ? stop : roll);
      if (ry > -30 && ry < SCENE_H + 4 && r.text) Font.draw(g, r.text, SCENE_W / 2, Math.round(ry), r.color, { align: 'center', scale: r.scale || 1 });
      y += r.gap;
    });
  },

  drawTalk(g, sh, c) {
    const S = SETTINGS[sh.set], key = sh.set + '|' + (sh.front || '');
    g.drawImage(this.layer(key + '|back', lg => S.back(lg, sh.front)), 0, 0);
    // the set's own motion is part of the background: behind the speaker
    if (S.anim) S.anim(g, c.t, sh);
    // talking frames while the line types out, and a blink now and then
    const talking = c.typing && c.who === sh.who && Math.floor(c.t * 9) % 2 === 0;
    const blink = (c.t % 3.7) > 3.55;
    const frame = blink ? 'blink' : talking ? 'talk' : 'base';
    const x = S.side === 'left' ? 4 : SCENE_W - BIG_PORTRAIT - 4;
    g.drawImage(bigPortrait(sh.who, frame), x, SCENE_H - BIG_PORTRAIT - 20);
    g.drawImage(this.layer(key + '|front', lg => S.front(lg)), 0, 0);
    if (S.animFront) S.animFront(g, c.t);   // weather and the like, in front of everything
    // name plate on the far side
    const C = CAST[sh.who], role = C.role.toUpperCase(), name = C.name.toUpperCase();
    const w = Math.max(Font.width(name), Font.width(role)) + 12;
    const px = S.side === 'left' ? SCENE_W - w - 8 : 8, py = SCENE_H - 26;
    g.fillStyle = '#0e0f0d'; g.fillRect(px, py, w, 22);
    g.fillStyle = C.color; g.fillRect(px, py, 2, 22);
    Font.draw(g, name, px + 7, py + 3, C.color, { shadow: false });
    Font.draw(g, role, px + 7, py + 12, '#88867b', { shadow: false });
  },

  drawMap(g, sh, c) {
    const view = MAP_VIEWS[sh.view];
    if (Array.isArray(sh.front)) {
      const [a, b, at, dur = 0.9] = sh.front;
      g.drawImage(WarMap.base(sh.view, b, sh.show), 0, 0);
      const p = (c.t - at) / dur;
      if (p < 1) this.dissolve(g, { getImageData: () => WarMap.base(sh.view, a, sh.show).getContext('2d').getImageData(0, 0, SCENE_W, SCENE_H) }, Math.max(0, p), 'front');
    } else {
      g.drawImage(WarMap.base(sh.view, sh.front, sh.show), 0, 0);
    }
    for (const f of sh.fx || []) {
      const t0 = c.lineT[f.line || 0];
      if (t0 === undefined) continue;
      const lt = c.t - t0 - (f.at || 0);
      if (lt < 0) continue;
      this.mapFx(g, view, f, lt, c.t);
    }
    if (sh.caption) {
      const w = Font.width(sh.caption) + 10;
      g.fillStyle = '#0e0f0d'; g.fillRect(4, 4, w, 13);
      g.fillStyle = '#8e2b26'; g.fillRect(4, 4, 2, 13);
      Font.draw(g, sh.caption, 9, 7, '#e3c24e', { shadow: false });
    }
  },

  mapFx(g, view, f, lt, t) {
    const pt = p => typeof p === 'string' ? WarMap.at(p) : p;
    if (f.arrow) {
      const col = f.side === 'enemy' ? ['#5a2116', '#c75b26', '#efb055'] : ['#0e0f0d', '#e3c24e', '#fff6d6'];
      this.trace(g, view, f.arrow, clamp(lt / (f.dur || 1.5), 0, 1), col, t, true);
    } else if (f.route) {
      const prog = clamp(lt / (f.dur || 3), 0, 1);
      const segs = this.trace(g, view, f.route, prog, ['#0e0f0d', '#e3c24e', '#0e0f0d'], t, false);
      (f.stops || []).forEach(([i, label, side], k) => {
        if (segs < i) return;
        const [x, y] = WarMap.P(view, ...f.route[i]);
        g.fillStyle = '#0e0f0d'; g.fillRect(x - 5, y - 5, 11, 11);
        g.fillStyle = '#e3c24e'; g.fillRect(x - 4, y - 4, 9, 9);
        Font.draw(g, String(k + 1), x - 2, y - 3, '#0e0f0d', { shadow: false });
        if (side === 'left') Font.draw(g, label, x - 9, y - 4, '#e3c24e', { align: 'right' });
        else Font.draw(g, label, x + 9, y - 4, '#e3c24e');
      });
    } else if (f.unit) {
      if (lt < 0.5 && Math.floor(lt * 10) % 2) return;
      const [x, y] = WarMap.P(view, ...pt(f.p));
      this.unit(g, f.unit, x, y, f.side === 'enemy' ? '#e08236' : '#e3c24e');
    } else if (f.mark) {
      const [x, y] = WarMap.P(view, ...pt(f.mark));
      const r = 7 + Math.round(Math.max(0, 1 - lt * 2) * 8) + (Math.floor(t * 3) % 2);
      const col = f.color || '#e3c24e';
      g.fillStyle = col;
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const cx = x + sx * r, cy = y + sy * r;
        g.fillRect(Math.min(cx, cx - sx * 3), cy, 4, 1);
        g.fillRect(cx, Math.min(cy, cy - sy * 3), 1, 4);
      }
    } else if (f.ping) {
      const [x, y] = WarMap.P(view, ...pt(f.ping));
      const k = (lt % 1.6) / 1.6;
      g.strokeStyle = k < 0.5 ? '#efb055' : '#a3421f'; g.lineWidth = 1;
      g.beginPath(); g.arc(x + 0.5, y + 0.5, 3 + k * 22, 0, TAU); g.stroke();
    } else if (f.edge) {
      let [x, y] = WarMap.P(view, ...pt(f.edge));
      const right = x > SCENE_W - 4;
      x = clamp(x, 6, SCENE_W - 7); y = clamp(y, 10, SCENE_H - 10);
      const bob = Math.floor(t * 4) % 2;
      g.fillStyle = '#e3c24e';
      for (let i = 0; i < 5; i++) g.fillRect(right ? x - 4 + i + bob : x + 4 - i - bob, y - 4 + i, 1, 9 - i * 2);
      const w = Font.width(f.text);
      Font.draw(g, f.text, right ? x - w - 6 : x + 8, y - 3, '#e3c24e');
    }
  },

  // Draw a polyline up to fraction p of its length: a thick shaft with
  // marching dashes, and an arrowhead (arrows) or a moving tip (routes).
  // Returns how many whole segments are drawn.
  trace(g, view, pts, p, col, t, head) {
    const sp = pts.map(q => WarMap.P(view, ...q));
    const lens = [];
    let total = 0;
    for (let i = 1; i < sp.length; i++) { const l = Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]); lens.push(l); total += l; }
    let left = total * p, done = 0;
    const out = [sp[0]];
    for (let i = 1; i < sp.length && left > 0; i++) {
      const l = lens[i - 1];
      if (left >= l) { out.push(sp[i]); left -= l; done = i; } else {
        const k = left / l;
        out.push([Math.round(sp[i - 1][0] + (sp[i][0] - sp[i - 1][0]) * k), Math.round(sp[i - 1][1] + (sp[i][1] - sp[i - 1][1]) * k)]);
        left = 0;
      }
    }
    if (out.length < 2) return 0;
    const seg = (w, c, dash, phase) => { let n = phase; for (let i = 1; i < out.length; i++) n = WarMap.line(g, out[i - 1][0], out[i - 1][1], out[i][0], out[i][1], c, w, dash, n); };
    if (head) {
      seg(4, col[0]); seg(2, col[1]); seg(1, col[2], [2, 5], 1000 - Math.floor(t * 14) % 7);
      const [ax, ay] = out[out.length - 2], [bx, by] = out[out.length - 1];
      const a = Math.atan2(by - ay, bx - ax);
      g.fillStyle = col[0];
      g.beginPath(); g.moveTo(bx + Math.cos(a) * 7, by + Math.sin(a) * 7); g.lineTo(bx + Math.cos(a + 2.3) * 7, by + Math.sin(a + 2.3) * 7); g.lineTo(bx + Math.cos(a - 2.3) * 7, by + Math.sin(a - 2.3) * 7); g.fill();
      g.fillStyle = col[1];
      g.beginPath(); g.moveTo(bx + Math.cos(a) * 5, by + Math.sin(a) * 5); g.lineTo(bx + Math.cos(a + 2.3) * 5, by + Math.sin(a + 2.3) * 5); g.lineTo(bx + Math.cos(a - 2.3) * 5, by + Math.sin(a - 2.3) * 5); g.fill();
    } else {
      seg(3, col[0]); seg(1, col[1], [3, 2], 1000 - Math.floor(t * 10) % 5);
      if (p < 1) {
        const [x, y] = out[out.length - 1];
        g.fillStyle = '#fff6d6'; g.fillRect(x - 1, y - 1, 3, 3);
      }
    }
    return p >= 1 ? sp.length - 1 : done;
  },

  // map symbols for forces, drawn in pixels
  unit(g, kind, x, y, col) {
    const ink = '#0e0f0d';
    const rect = (rx, ry, w, h, c) => { g.fillStyle = c; g.fillRect(x + rx, y + ry, w, h); };
    switch (kind) {
      case 'armor':
        rect(-6, -4, 13, 9, ink); rect(-5, -3, 11, 7, col); rect(-4, -2, 9, 5, ink);
        rect(-3, -1, 7, 1, col); rect(-3, 1, 7, 1, col); rect(-4, 0, 1, 1, col); rect(4, 0, 1, 1, col);
        break;
      case 'air':
        rect(-1, -5, 3, 11, ink); rect(-6, -1, 13, 4, ink); rect(-3, 4, 7, 3, ink);
        rect(0, -4, 1, 9, col); rect(-5, 0, 11, 2, col); rect(-2, 5, 5, 1, col);
        break;
      case 'fleet':
        for (const [dx, dy] of [[-7, -3], [2, 1], [-4, 5]]) { rect(dx - 1, dy - 1, 10, 4, ink); rect(dx, dy, 8, 2, col); rect(dx + 3, dy - 1, 2, 1, col); }
        break;
      case 'ship':
        rect(-7, -2, 15, 5, ink); rect(-6, -1, 13, 3, col); rect(-2, -3, 4, 2, ink); rect(-1, -2, 2, 1, col);
        break;
      case 'fuel':
        rect(-4, -5, 9, 11, ink); rect(-3, -4, 7, 9, col); rect(-1, -3, 3, 7, ink); rect(-1, -3, 3, 1, col); rect(-1, 0, 2, 1, col);
        break;
      case 'para':
        // a canopy over a man
        rect(-6, -6, 13, 4, ink); rect(-5, -5, 11, 2, col);
        rect(-5, -3, 1, 4, ink); rect(5, -3, 1, 4, ink); rect(-2, 0, 5, 6, ink); rect(-1, 1, 3, 4, col);
        break;
      case 'heli':
        rect(-7, -5, 15, 3, ink); rect(-6, -4, 13, 1, col);
        rect(-3, -3, 7, 7, ink); rect(-2, -2, 5, 5, col); rect(3, 0, 6, 3, ink); rect(4, 1, 4, 1, col);
        break;
      case 'beacon':
        rect(-2, -2, 5, 5, ink); rect(-1, -1, 3, 3, Math.floor(performance.now() / 300) % 2 ? '#fff6d6' : col);
        break;
    }
  },

  resize() {
    // the picture takes whatever the top bar and the text box leave
    const wrap = $('scene').firstElementChild, cs = getComputedStyle(wrap);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), gap = parseFloat(cs.rowGap) || 0;
    const aw = Math.max(200, wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    // The text box is as wide as the picture (at least wide enough for the
    // end buttons on one row), and its width changes how tall it is, so
    // settle the two together before drawing anything.
    const box = $('scene-box');
    let w, h;
    for (let i = 0; i < 4; i++) {
      this.fitBox();
      const ah = Math.max(120, wrap.clientHeight - padY - 2 * gap - $('scene-top').offsetHeight - box.offsetHeight);
      w = aw; h = w * SCENE_H / SCENE_W;
      if (h > ah) { h = ah; w = h * SCENE_W / SCENE_H; }
      // whole multiples of the pixel grid when that costs little room
      const k = Math.floor(w / SCENE_W);
      if (k >= 2 && k * SCENE_W >= w * 0.88) { w = k * SCENE_W; h = k * SCENE_H; }
      w = Math.floor(w); h = Math.floor(h);
      const bw = Math.max(w, Math.min(600, window.innerWidth - 24)) + 'px';
      if (box.style.width === bw) break;
      box.style.width = bw;
    }
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    const n = Math.max(1, Math.ceil(this.canvas.height / SCENE_H));
    this.mid.width = SCENE_W * n; this.mid.height = SCENE_H * n;
    if (this.cur && this.cur.shot >= 0) { this.render(); this.present(); }
  },

  // The text box is sized once for the longest line in the scene (at its
  // current width), so the picture holds still from line to line.
  fitBox() {
    const c = this.cur, box = $('scene-box');
    box.style.minHeight = '';
    if (!c) return;
    const tx = $('scene-text'), face = $('scene-face'), cite = $('scene-who');
    const keep = [tx.textContent, box.classList.contains('narrator'), face.hidden, cite.hidden, cite.textContent];
    let max = 0;
    for (const sh of c.def.shots) {
      for (const [who, text] of sh.lines) {
        box.classList.toggle('narrator', !who); face.hidden = !who; cite.hidden = !who;
        if (who) cite.textContent = CAST[who].name;
        tx.textContent = text;
        max = Math.max(max, box.offsetHeight);
      }
    }
    tx.textContent = keep[0]; box.classList.toggle('narrator', keep[1]);
    face.hidden = keep[2]; cite.hidden = keep[3]; cite.textContent = keep[4];
    box.style.minHeight = max + 'px';
  },

  present() {
    this.mctx.imageSmoothingEnabled = false;
    this.mctx.drawImage(this.lo, 0, 0, this.mid.width, this.mid.height);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.ctx.drawImage(this.mid, 0, 0, this.canvas.width, this.canvas.height);
  },
};
