'use strict';
// ---------------------------------------------------------------------------
// Missions: everything Game needs to run one operation (map, placement,
// script, objectives, boss, HUD bar, win and debrief lines) plus the hub
// briefing. campaign.js puts them in story order.
// ---------------------------------------------------------------------------

const MISSIONS = {
  saltline: {
    id: 'saltline', name: 'Operation Saltline', banner: 'OPERATION SALTLINE', sub: 'Strike Cape Merrow',
    diff: 1, end: Z.BOSS, zones: ZONES, objectives: OBJECTIVES,
    generate: generateSaltline, place: placeGround, script: buildScript,
    startBoss(G) {
      G.showBanner('WARNING', 'Heavy gunship inbound', 3, PC.redHi);
      G.targetScroll = BOSS_SCROLL;
      G.objectives.find(o => o.id === 'boss').hidden = false;
      UI.updateObjectives(G);
      G.later(1.4, () => G.say('control', "That's a Leviathan gunship! Take out its wing turrets first, Kestrel!", 'brief'));
      G.later(2.0, spawnBoss);
    },
    bar(G) {
      const b = G.boss;
      if (b && b.state !== 'dying') return ['LEVIATHAN HEAVY GUNSHIP', b.hp / b.maxHp];
      const v = G.vigil;
      if (v && v.active && !v.dead && v.sinking === undefined && v.vstate !== 'escape' && v.sy > -140) {
        // hull plus main guns, so the bar moves while you work on the guns
        const guns = G.ground.filter(g => g.parent === v && g.kind === 'dturret');
        const hp = Math.max(0, v.hp) + guns.reduce((s, g) => s + (g.dead ? 0 : Math.max(0, g.hp)), 0);
        const max = v.def.hp + guns.length * GROUND_TYPES.dturret.hp;
        return ['DESTROYER VIGIL', hp / max, v.guns ? `MAIN GUNS ${v.guns}` : 'HULL EXPOSED'];
      }
      return null;
    },
    win: { who: 'varga', text: 'Leviathan is down! Outstanding work, Kestrel One. Bring her home.', sub: 'Greywater is burning. Return to base.' },
    debrief: {
      lost: ['bram', "Rescue fished you out of the drink. The airframe... well, I've rebuilt worse. Barely. Go see the Major once you're dry, and then we go again."],
      all: ['varga', "Every target on the board, and a Leviathan to boot. Greywater won't launch anything for a week. Get some sleep, Kestrel. The Directorate will want payback."],
      some: ['varga', "The Leviathan is scrap, and that's what matters tonight. But some of what we sent you for is still standing. We'll have to go back for it."],
    },
    hub: {
      act: 'Act I', tab: 'Saltline',
      where: 'Cape Merrow coast · 0540 hours · Weather clear',
      story: 'Eleven days ago the Directorate came ashore at Cape Merrow. Their armor is rolling up the Merrow road toward Harrow Field, fed by the fuel depot at Cinder Flats and covered by fighters out of Greywater. Kestrel Squadron is down to one flyable jet. Yours.',
      objectives: [
        'Sink the destroyer <em>Vigil</em> in the Saltline channel',
        'Silence the shore batteries on Cape Merrow',
        'Stop the armor column before Holloway bridge',
        'Torch the Cinder Flats fuel depot',
        'Wreck Greywater airfield',
      ],
    },
  },

  holloway: {
    id: 'holloway', name: 'Operation Holloway', banner: 'OPERATION HOLLOWAY', sub: 'Hold the river line',
    diff: 1, end: HZ.BOSS, zones: HOLLOWAY_ZONES, objectives: HOLLOWAY_OBJECTIVES,
    generate: generateHolloway, place: placeHolloway, script: hollowayScript,
    init: hollowayInit, startBoss: hollowayStartBoss, bar: hollowayBar,
    lostLines: {
      ground: [
        ['holm', "We've lost a strongpoint! Kestrel, stop those strikes!"],
        ['holm', 'Another position gone. Hold on, lads, hold on!'],
        ['control', 'Kestrel, the reservists are taking losses. Watch the markers.'],
      ],
    },
    win: { who: 'varga', text: "The Bulwark is on the bottom of the Holloway, and the east bank held! Bring her home, Kestrel.", sub: 'The Holloway line holds. Return to base.' },
    debrief: {
      lost: ['bram', "Holm's lads dragged you out of the river and sent you back in a hay cart. The jet came back in a bucket. We go again."],
      all: ['varga', "Holm sends his compliments, and a bottle of something I won't let you drink before a sortie. The river line held, all of it. Well flown."],
      some: ['varga', "The monitor is sunk and the line held, mostly. Holm buried some good people this morning. We'll do better for him next time."],
    },
    hub: {
      act: 'Act I', tab: 'Holloway',
      where: 'Holloway river · 0620 hours · Ground mist',
      story: "Saltline broke the landings, but the armor already ashore has turned on the Holloway. Captain Holm's reservists hold the east bank with old tanks and older rifles. The Directorate is shelling them, and bridging the river to finish them off.",
      objectives: [
        'Keep Holm\'s reservists standing: kill the attackers before the strike markers close',
        'Silence the howitzer batteries on the west bank',
        'Cut the pontoon bridges and sink the assault boats',
        'Sink the river monitor <em>Bulwark</em>',
      ],
    },
  },

  undertow: {
    id: 'undertow', name: 'Operation Undertow', banner: 'OPERATION UNDERTOW', sub: 'Break the Merrow blockade',
    diff: 1, end: UZ.BOSS, zones: UNDERTOW_ZONES, objectives: UNDERTOW_OBJECTIVES, night: true,
    generate: generateUndertow, place: placeUndertow, script: undertowScript,
    init: undertowInit, startBoss: undertowStartBoss, bar: undertowBar, drawGround: undertowDrawGround,
    win: { who: 'varga', text: "The Dominion is going down! The anchorage is burning, Kestrel. The convoy sails at first light. Bring her home.", sub: 'The Merrow blockade is broken. Return to base.' },
    debrief: {
      lost: ['bram', "A trawler fished you out of the anchorage at dawn, smelling of fuel oil and very cross. The jet's on the bottom. I'll build another. Again."],
      all: ['varga', "The anchorage is a scrapyard and the Dominion is on the bottom. The convoy sails at first light, Kestrel, and Tinker's new jet with it."],
      some: ['varga', "The Dominion is sunk, and that's enough to let the convoy sail. Some of their fleet slipped away in the dark. We'll meet it again."],
    },
    hub: {
      act: 'Act I', tab: 'Undertow',
      where: 'Merrow anchorage · 0130 hours · Moonless',
      story: "The Directorate holds Merrow by sea now. Their supply fleet anchors off the spit every night behind a screen of escort ships. At Port Ansel a Republic convoy waits with Tinker's new jet aboard, and it can't sail until that fleet is gone.",
      objectives: [
        'Break the escort screen: corvettes with searchlights',
        'Sink the freighters at anchor',
        'Burn the supply dumps on Merrow Spit',
        'Stay out of the searchlights, or shoot them out',
      ],
    },
  },

  greywater: {
    id: 'greywater', name: 'Operation Greywater', banner: 'OPERATION GREYWATER', sub: 'Retake the airfield',
    diff: 1, end: GZ.END, zones: GREYWATER_ZONES, objectives: GREYWATER_OBJECTIVES,
    generate: generateGreywater, place: placeGreywater, script: greywaterScript,
    init: greywaterInit, update: greywaterUpdate, jumped: greywaterJumped, drawAir: drawChutes,
    startBoss: greywaterStartBoss, bar: condorBar,
    lostLines: {
      escort: [
        ['sefa', "We've lost a transport! Kestrel, keep them off us!"],
        ['tinker', 'Transport down, Lead! Watch for the marked ones!'],
      ],
      ground: [
        ['sefa', "Squad down! I need that armor stopped, Kestrel!"],
        ['sefa', "I've lost another squad! Kestrel!"],
      ],
    },
    win: { who: 'varga', text: "The Condor's down and Greywater is ours! That's the Merrow coast cleared, Kestrel. Bring them home.", sub: 'Greywater is retaken. Return to base.' },
    debrief: {
      lost: ['bram', "Tinker circled you till the rescue boys found you. She wouldn't land till they did. The jet, though. Give me a week."],
      all: ['varga', "Greywater is ours, the Condor is a smear on the north strip, and the 3rd Airborne want to buy you both a drink. The Merrow coast is clear. Next stop, the Kessel line."],
      some: ['varga', "Greywater is ours. It cost more than it should have, but the Merrow coast is clear. Next stop, the Kessel line."],
    },
    hub: {
      act: 'Act I', tab: 'Greywater',
      where: 'Greywater airfield · 0700 hours · Broken cloud',
      story: "With the blockade broken, Bram has Tinker flying again, and the Republic is taking Greywater back. Three transports of the 3rd Airborne will drop on the field. Kestrel flight escorts them in and covers the paratroopers until the airfield is ours.",
      objectives: [
        'Get the transports to the drop zone (Tinker flies on your wing)',
        'Hold the drop zone against the armored counterattack',
        'Silence the flak belt around the field',
      ],
    },
  },

  anvil: {
    id: 'anvil', name: 'Operation Anvil', banner: 'OPERATION ANVIL', sub: 'Cut the Kessel line',
    diff: 1, end: AZ.BOSS, zones: ANVIL_ZONES, objectives: ANVIL_OBJECTIVES,
    generate: generateAnvil, place: placeAnvil, script: anvilScript,
    startBoss(G) {
      G.showBanner('WARNING', 'Armored train on the main line', 3, PC.redHi);
      spawnTrain(G);
      G.later(1.4, () => G.say('control', "That's the Juggernaut! Knock out her gun cars and the engine's armor goes with them.", 'brief'));
    },
    bar: trainBar,
    win: { who: 'varga', text: 'The Juggernaut is off the rails! Outstanding, Kestrel One. Bring her home.', sub: 'The Kessel line is cut. Return to base.' },
    debrief: {
      lost: ['bram', "Rescue found you in the rocks with half a seat and all your teeth. The airframe's another story. Rest up, and then we go again."],
      all: ['varga', "Every target on the board, and the Juggernaut is scrap at the bottom of a cutting. The Kessel line won't move a tank for a month. Good work, Kestrel."],
      some: ['varga', "The Juggernaut is finished, and that's what counts. But parts of the Kessel line are still standing. We'll be back for them."],
    },
    hub: {
      act: 'Act II', tab: 'Anvil',
      where: 'Kessel highlands · 1840 hours · Dust haze',
      story: "The coast is ours again. Now the Directorate is digging in along the Kessel line, and every night the armored train Juggernaut hauls fresh heavy tanks down from the foundries. Intelligence says she runs again tonight. Their supply transports are flying the same route, and their ammunition fits our racks.",
      objectives: [
        'Break the armor column on the Kessel road',
        'Silence the flak towers on the Corran dam',
        'Down the armored supply transports and take their cargo',
        'Hit the heavy tank laager in the highlands',
        'Wreck the Kessel rail yard',
        'Derail the armored train <em>Juggernaut</em>',
      ],
    },
  },

  switchback: {
    id: 'switchback', name: 'Operation Switchback', banner: 'OPERATION SWITCHBACK', sub: 'Close the high road',
    diff: 1, end: SZ.BOSS, zones: SWITCHBACK_ZONES, objectives: SWITCHBACK_OBJECTIVES,
    generate: generateSwitchback, place: placeSwitchback, script: switchbackScript,
    init: switchbackInit, update: switchbackUpdate, startBoss: switchbackStartBoss, bar: bastionBar,
    win: { who: 'varga', text: 'The Bastion is breached and the high road is closed! Outstanding, both of you. Bring them home.', sub: 'Hagen Pass is closed. Return to base.' },
    debrief: {
      lost: ['bram', "Tinker flew top cover over your chute for twenty minutes, Lead. Long way to walk out of the highlands, though. Rest up, and then we go again."],
      all: ['varga', "The viaduct's in the river, Rook is a scrapyard, and the Bastion is a hole in the pass. Nothing reaches the Kessel line now. That was a long day, Kestrel. Well flown."],
      some: ['varga', "The Bastion is breached and the high road is closed. Some of what we sent you for is still standing, but the line is starving either way."],
    },
    hub: {
      act: 'Act II', tab: 'Switchback',
      where: 'Vossberg high road · 0900 hours · Cold, clear',
      story: "With the Juggernaut gone, the Directorate is feeding the Kessel line over the Vossberg high road: switchbacks up the escarpment, a viaduct over the Brannock gorge, an airlift strip at Rook, and the Bastion at Hagen Pass. It's a long way, so you'll be living off what you take from them. Tinker flies on your wing.",
      objectives: [
        'Break the convoys on the high road (munitions carriers drop ammo crates)',
        'Drop the Brannock viaduct',
        'Wreck Rook airstrip and the cargo planes parked on it',
        'Silence the guns in Hagen Pass',
      ],
    },
  },

  lantern: {
    id: 'lantern', name: 'Operation Lantern', banner: 'OPERATION LANTERN', sub: 'Photograph the Ashfield',
    diff: 1, end: LZ.BOSS, zones: LANTERN_ZONES, objectives: LANTERN_OBJECTIVES, night: true, nightAlpha: 0.72,
    generate: generateLantern, place: placeLantern, script: lanternScript,
    init: lanternInit, update: lanternUpdate, startBoss: lanternStartBoss, bar: lanternBar,
    drawAir: lanternDrawAir, drawHud: lanternDrawHud, jumped: lanternJumped,
    win: { who: 'varga', text: 'Lamplighter is down and the film is coming home! Outstanding, Kestrel. Bring her home.', sub: 'The Ashfield is on film. Return to base.' },
    debrief: {
      lost: ['bram', "They found you in the scrub at dawn, Lead, and the camera in about forty pieces. The film's ruined. We'll have to go back for it."],
      all: ['varga', "Every site on film, and the tunnel at Kessel Deep is the prize. Intelligence says it's a railway gun, and the Directorate calls it the Ostara. Get some sleep, Kestrel. Captain Holm will want to thank you."],
      some: ['varga', "Lamplighter is down and you brought film home. Not every site, but enough for Intelligence to start on. Get some sleep, Kestrel."],
    },
    hub: {
      act: 'Act II', tab: 'Lantern',
      where: 'The Ashfield · 0220 hours · Overcast, no moon',
      story: "For a week heavy shells have been falling on Capt. Holm's trenches from somewhere behind the Kessel line, and nobody can find the gun. Three recon flights have gone over the Ashfield to look, and none came back. Tonight Bram has bolted a camera into your nose.",
      objectives: [
        'Photograph the marked sites (hold each one in the camera frame)',
        'Shoot out the searchlights',
        'Wreck the shell trains on the Ashfield sidings',
        'Down the Owl night fighters',
      ],
    },
  },

  longguns: {
    id: 'longguns', name: 'Operation Long Guns', banner: 'OPERATION LONG GUNS', sub: 'Silence the railway guns',
    diff: 1, end: LG.BOSS, zones: LONGGUNS_ZONES, objectives: LONGGUNS_OBJECTIVES,
    generate: generateLongGuns, place: placeLongGuns, script: longGunsScript,
    init: longGunsInit, update: longGunsUpdate, startBoss: longGunsStartBoss, bar: longGunsBar,
    drawGround: longGunsDrawGround, drawAir: longGunsDrawAir, jumped: longGunsJumped,
    lostLines: {
      ground: [
        ['holm', "Direct hit on the line! Kestrel, get those guns!"],
        ['holm', "We've lost another dugout. Hold on, lads!"],
        ['tinker', "Trench hit, Lead! Watch the markers!"],
      ],
    },
    win: { who: 'varga', text: "The Ostara is finished, and the tunnel's coming down on top of her! Holm's men can sleep tonight. Bring them home, Kestrel.", sub: 'Kessel Deep is silenced. Return to base.' },
    debrief: {
      lost: ['bram', "Holm's sappers carried you back through the wire on a door, Lead. The jet stayed out there. We go again."],
      all: ['varga', "Every gun on the spur is scrap, the Ostara is buried in her own tunnel, and Holm's line is still standing. He says the silence is the loudest thing he's heard in a month. Well flown."],
      some: ['varga', "The Ostara is buried, and that's the gun that mattered. Holm paid for this morning, and some of the batteries are still out there. We'll finish them."],
    },
    hub: {
      act: 'Act II', tab: 'Long Guns',
      where: "Holm's sector, Kessel line · 0640 hours · Ground fog",
      story: "Lantern's film found it: a railway gun the Directorate calls the Ostara, hidden in the tunnel at Kessel Deep, and a battery of smaller railway guns on the Ashfield spur. This morning they shell Holm's trenches ahead of an assault. Hold over his line through the barrage, then go north and silence every one of them. Tinker flies on your wing.",
      objectives: [
        "Hold over Holm's line: kill the guns before their markers close",
        'Break the Directorate trench line',
        'Wreck the artillery park',
        'Destroy the railway guns on the spur',
      ],
    },
  },

  highwater: {
    id: 'highwater', name: 'Operation Highwater', banner: 'OPERATION HIGHWATER', sub: 'Turn out the lights on the Kessel line',
    diff: 1, end: HW.BOSS, zones: HIGHWATER_ZONES, objectives: HIGHWATER_OBJECTIVES,
    generate: generateHighwater, place: placeHighwater, script: highwaterScript,
    init: highwaterInit, update: highwaterUpdate, startBoss: highwaterStartBoss, bar: highwaterBar,
    drawGround: highwaterDrawGround, drawHud: highwaterDrawHud,
    win: { who: 'varga', text: "The fortress is burning and the turbines have stopped! Velmar is dark, Kestrel, and so is the Kessel line. Come home.", sub: 'Velmar is dark. Return to base.' },
    debrief: {
      lost: ['bram', "A shepherd found you in the reeds below Velmar, Lead, and walked you to our line. The jet's at the bottom of the Ash. We go again."],
      all: ['varga', "Velmar is dark, the Lattice is scrap, and the whole Kessel line went black at 0820. Our bombers crossed it tonight and nobody switched on a single searchlight. Outstanding."],
      some: ['varga', "The fortress is down and Velmar is dark, and that's what mattered. Some of the Lattice is still running on batteries. We'll mop it up."],
    },
    hub: {
      act: 'Act II', tab: 'Highwater',
      where: 'Velmar dam, Ash valley · 0715 hours · Low cloud',
      story: "The Kessel line runs on electricity: its searchlights, its radar, the electric rail through Kessel Deep. All of it comes from the Velmar dam at the head of the Ash valley, and the Directorate has ringed the valley with radar-guided SAMs they call the Lattice. Fly up the valley, break the Lattice, wreck the power station and silence the fortress on the dam. Tinker's jet is still in the shop, so you fly alone.",
      objectives: [
        'Break the Lattice radar SAM belt',
        'Wreck the Velmar power station',
        'Stop the convoys on the valley road',
      ],
    },
  },

  thunderhead: {
    id: 'thunderhead', name: 'Operation Thunderhead', banner: 'OPERATION THUNDERHEAD', sub: 'Stop the bomber stream',
    diff: 1, end: TH.BOSS, zones: THUNDERHEAD_ZONES, objectives: THUNDERHEAD_OBJECTIVES, airBurst: true,
    generate: generateThunderhead, place: () => [], script: thunderheadScript,
    init: thunderheadInit, update: thunderheadUpdate, startBoss: thunderheadStartBoss, bar: thunderheadBar,
    drawGround: thunderheadDrawGround, drawAir: drawWisps, drawHud: thunderheadDrawHud,
    win: { who: 'varga', text: "The Colossus is down and the stream is turning for home! Harrow is still standing, Kestrel. Bring her in.", sub: 'The stream is broken. Return to base.' },
    debrief: {
      lost: ['bram', "You came down through the clouds on a parachute, Lead, and landed in a turnip field. The jet landed in the next county. We go again."],
      all: ['varga', "The stream is broken, the Colossus is in pieces across the highlands, and not one bomb hit Harrow worth the name. The ground crews want to buy you a drink. Let them."],
      some: ['varga', "The Colossus is down and the stream turned back. Some of them got through, and we'll be filling craters all week. But Harrow is still flying."],
    },
    hub: {
      act: 'Act II', tab: 'Thunderhead',
      where: 'Over the Kessel highlands · 1030 hours · Solid cloud below',
      story: "With the Kessel line dark, the Directorate is striking back at Harrow Field. A stream of Thunderhead heavy bombers is coming south over the clouds, led by a six-engine giant they call the Colossus. Meet them above the cloud deck and stop as many as you can. There's nothing on the ground up there, so your bombs will burst at altitude. Tinker flies on your wing.",
      objectives: [
        'Stop the bomber stream before it reaches Harrow',
        'Shoot down their supply transports',
      ],
    },
  },

  tripwire: {
    id: 'tripwire', name: 'Operation Tripwire', banner: 'OPERATION TRIPWIRE', sub: 'Get the engineers to the Kessel',
    diff: 1, end: TW.BOSS, zones: TRIPWIRE_ZONES, objectives: TRIPWIRE_OBJECTIVES,
    generate: generateTripwire, place: placeTripwire, script: tripwireScript,
    init: tripwireInit, update: tripwireUpdate, startBoss: tripwireStartBoss, bar: tripwireBar,
    drawUnder: tripwireDrawUnder, drawHud: tripwireDrawHud, jumped: tripwireJumped,
    lostLines: {
      ground: [
        ['marrick', "We've lost a vehicle! Keep them off us, Kestrel!"],
        ['tinker', "They got one of the trucks, Lead! Watch the markers!"],
        ['marrick', "Another one gone. Close up, close up and keep moving!"],
      ],
    },
    win: { who: 'varga', text: "The Thresher's down, the bridge is standing and Marrick holds the crossroads. The armor goes over tonight. Come home, Kestrel.", sub: 'The Kessel is bridged. Return to base.' },
    debrief: {
      lost: ['bram', "Marrick's lads fished you out of the Kessel, Lead, half drowned and swearing. The jet's on the riverbed. We go again."],
      all: ['varga', "Every vehicle across, a bridge over the Kessel, and that gunship scattered over the far bank. Marrick says he'll name the bridge after you. I told him not to encourage you."],
      some: ['varga', "The bridge is in and the Thresher is down. Marrick lost good people on the Tarn road getting there, but the armor has its crossing. That's what tonight needed."],
    },
    hub: {
      act: 'Act II', tab: 'Tripwire',
      where: 'The Tarn road, Kessel river · 1400 hours · Overcast',
      story: "The Breakthrough needs a crossing over the Kessel river, and the Directorate blew the only bridge. Captain Marrick's engineers will drive up the Tarn road through the old front and build a new one under fire. They stop for anything across the road, and demolition teams will be waiting. Clear the way, stop the strikes, and hold the crossing while the span goes in. Tinker flies on your wing.",
      objectives: [
        "Keep Marrick's column rolling: stop the strikes on it",
        'Clear the road ahead of the column',
        'Knock out the mortar pits',
        'Hold the crossing while the bridge goes in',
      ],
    },
  },

  breakthrough: {
    id: 'breakthrough', name: 'Operation Breakthrough', banner: 'OPERATION BREAKTHROUGH', sub: 'Break the Kessel line',
    diff: 1, end: BT.BOSS, zones: BREAKTHROUGH_ZONES, objectives: BREAKTHROUGH_OBJECTIVES,
    generate: generateBreakthrough, place: placeBreakthrough, script: breakthroughScript,
    init: breakthroughInit, update: breakthroughUpdate, startBoss: breakthroughStartBoss, bar: breakthroughBar,
    drawGround: breakthroughDrawGround, drawAir: breakthroughDrawAir, jumped: breakthroughJumped,
    lostLines: {
      ground: [
        ['holm', "We've lost a tank! Keep them off us, Kestrel!"],
        ['tinker', "They got one of ours, Lead! Watch the markers!"],
        ['holm', "Another one burning. Close up and keep rolling!"],
      ],
    },
    win: { who: 'varga', text: "The Warden is silent! All units, the Kessel line is broken. Six years, Kestrel. Six years, and it's done. Come home.", sub: 'The Kessel line is broken. Return to base.' },
    debrief: {
      lost: ['bram', "Holm's lads pulled you out of the wreck on the heights, Lead. You're in one piece. The jet isn't. We go again."],
      all: ['varga', "Every tank up the heights, the Warden in pieces and the Kessel line behind us. Holm is buying the whole squadron dinner in Halden, once someone finds him a building with a roof."],
      some: ['varga', "The line is broken and the Warden is a crater. We left good crews in the wire and on the heights getting there. But six years of war on that line ended today. Get some rest, Kestrel."],
    },
    hub: {
      act: 'Act II', tab: 'Breakthrough',
      where: 'The Kessel line to the Kessel heights · 0500 hours · Clear',
      story: "Everything Act II has done comes down to this. The bridge is in, the line is starving, and the Republic's armor goes through the Kessel line at dawn. Fly close support for nine vehicles, Holm's battalion riding on the decks, through the trench belt, the reserve line, the ruins of Halden and Grau airfield, and up the Kessel heights to the Warden, the Directorate's newly finished gun. Long haul: supply drops on the way. Tinker flies on your wing.",
      objectives: [
        'Keep the armor rolling: stop the strikes on it',
        'Break the Kessel belt',
        'Knock out the anti-tank guns',
        'Destroy the Mammoth tanks',
        'Wreck Grau airfield',
      ],
    },
  },

  crucible: {
    id: 'crucible', name: 'Operation Crucible', banner: 'OPERATION CRUCIBLE', sub: 'Burn the Vossberg works',
    music: 'gyrMellow', bossMusic: 'gyrfalconBoss',   // his theme takes over at the first flyby
    diff: 1, end: CZ.BOSS, zones: CRUCIBLE_ZONES, objectives: CRUCIBLE_OBJECTIVES,
    generate: generateCrucible, place: placeCrucible, script: crucibleScript,
    init: crucibleInit, update: crucibleUpdate, jumped: crucibleJumped,
    startBoss: crucibleStartBoss,
    bar: aceBar,
    win: { who: 'varga', text: "He's bugging out! Let him go, Kestrel. Vossberg is burning, and that's the job done.", sub: 'The Vossberg works are burning. Return to base.' },
    debrief: {
      lost: ['bram', "They pulled you out of a slag heap, Lead. The jet's in more pieces than Vossberg. Rest up. Gyrfalcon will still be out there."],
      all: ['varga', "Every target on the board, and Gyrfalcon went home with empty racks. Vossberg won't pour steel for months. Outstanding, Kestrel."],
      some: ['varga', "You sent Gyrfalcon home, and that counts for a lot. But parts of Vossberg are still standing. We'll be back for them."],
    },
    hub: {
      act: 'Act III', tab: 'Crucible',
      where: 'Vossberg works · 0610 hours · Smoke haze',
      story: "The Kessel line is broken, and the Directorate is pouring everything into Vossberg, the foundry town that casts their heavy armor. The garrison has had nine days to dig in, and it knows we're coming. Intercepts say they've begged Command for help, and that help is already on its way. Tinker flies on your wing.",
      objectives: [
        'Break the Vossberg garrison',
        'Blow the holders at the gasworks',
        'Burn the foundry halls',
        'Knock out the power station',
      ],
    },
  },

  smokestack: {
    id: 'smokestack', name: 'Operation Smokestack', banner: 'OPERATION SMOKESTACK', sub: 'Put out the Leuna fires',
    diff: 1, end: SM.BOSS, zones: SMOKESTACK_ZONES, objectives: SMOKESTACK_OBJECTIVES, night: true, nightAlpha: 0.62,
    generate: generateSmokestack, place: placeSmokestack, script: smokestackScript,
    init: smokestackInit, update: smokestackUpdate, startBoss: smokestackStartBoss, bar: smokestackBar,
    drawGround: smokestackDrawGround, drawAir: smokestackDrawAir, jumped: smokestackJumped,
    win: { who: 'varga', text: "The Cauldron's gone up and Leuna is burning from end to end! Their jets will be running on fumes by the weekend. Come home, Kestrel.", sub: 'Leuna is burning. Return to base.' },
    debrief: {
      lost: ['bram', "Holm's patrol found you in a ditch by the Ostbahn sidings, Lead, singed but whole. The jet wasn't so lucky. We go again."],
      all: ['varga', "The yards, the plant, both flak towers and the Cauldron. The glow from Leuna was visible from Harrow, Kestrel. Their air force is on rations as of tonight."],
      some: ['varga', "The Cauldron is down, and that's the heart of the plant. Some of Leuna is still standing, and they'll limp along on it for a while."],
    },
    hub: {
      act: 'Act III', tab: 'Smokestack',
      where: 'Leuna, east of Vossberg · 0140 hours · Clear, no moon',
      story: "Gyrfalcon left the Vossberg works burning, and every jet he flies burns synthetic fuel from one place: the Leuna plant, east of the city, fed by the trains through the Ostbahn yards. Go in at night, burn the tank trains in the yards, wreck the plant and bring down the hydrogenation block the crews call the Cauldron. Two concrete flak towers guard the works. Tinker flies on your wing.",
      objectives: [
        'Burn the trains in the Ostbahn yards',
        'Wreck the Leuna fuel plant',
        'Silence the flak towers',
      ],
    },
  },

  eyrie: {
    id: 'eyrie', name: 'Operation Eyrie', banner: 'OPERATION EYRIE', sub: "Raid Gyrfalcon's nest",
    bossMusic: 'gyrfalconBoss',
    diff: 1, end: EY.BOSS, zones: EYRIE_ZONES, objectives: EYRIE_OBJECTIVES,
    generate: generateEyrie, place: placeEyrie, script: eyrieScript,
    init: eyrieInit, update: eyrieUpdate, startBoss: eyrieStartBoss, bar: eyrieBar,
    drawAir: eyrieDrawAir, jumped: eyrieJumped,
    win: { who: 'varga', text: "Let him walk, Kestrel. The Eyrie is burning and his squadron is scrap. Come home.", sub: 'The Eyrie is burning. Return to base.' },
    debrief: {
      lost: ['bram', "Mountain troops dug you out of a snowdrift, Lead, half frozen and swearing. The jet's somewhere under the Hagen glacier. We go again."],
      all: ['varga', "His squadron caught on the ground, the field and the shelters burning, and Gyrfalcon walking home through the snow. The Directorate's best pilot hasn't got an airfield, Kestrel."],
      some: ['varga', "Gyrfalcon is down and walking, and that's what matters. A few of his Sabres got away. We'll meet them again."],
    },
    hub: {
      act: 'Act III', tab: 'Eyrie',
      where: 'The Eyrie, Hagen mountains · 0650 hours · Clear and bitter cold',
      story: "Intelligence has found where Gyrfalcon lives: a mountain airbase at the head of the Hagen valley, with his Sabre squadron dug into the rock above it. Hit the field before they're airborne: the Sabres scramble straight up the runway. Gyrfalcon will get off the ground. This time he's fully armed, and nobody is going to call him home. Tinker flies on your wing.",
      objectives: [
        'Catch the Sabres on the runway',
        'Wreck the Eyrie airfield',
        'Crack the hardened shelters',
      ],
    },
  },

  lockstep: {
    id: 'lockstep', name: 'Operation Lockstep', banner: 'OPERATION LOCKSTEP', sub: 'Drain the Mittel canal',
    diff: 1, end: LS.BOSS, zones: LOCKSTEP_ZONES, objectives: LOCKSTEP_OBJECTIVES,
    generate: generateLockstep, place: placeLockstep, script: lockstepScript,
    init: lockstepInit, update: lockstepUpdate, startBoss: lockstepStartBoss, bar: lockstepBar,
    drawUnder: lockstepDrawUnder, jumped: lockstepJumped,
    win: { who: 'varga', text: "The Ironside's gone up in her own lock! The Mittel canal is a ditch from end to end. Come home, Kestrel.", sub: 'The canal is dry. Return to base.' },
    debrief: {
      lost: ['bram', "A lock-keeper fished you out of the Mittel, Lead, and gave you his dinner. The jet's on the bottom of the canal, what's left of the bottom. We go again."],
      all: ['varga', "Every gate broken, the barges aground in the mud and the Ironside burning in the summit lock. Vossberg's guns are going to run short of shells by the end of the week."],
      some: ['varga', "The Ironside is finished and the summit lock with her. Some of the barges got through to Vossberg, but not many more will."],
    },
    hub: {
      act: 'Act III', tab: 'Lockstep',
      where: 'The Mittel canal · 1030 hours · Bright, haze over the water',
      story: "With Leuna burning and the railways cut, the Directorate is feeding Vossberg by canal. The Mittel climbs to the city through a flight of locks, and the barge convoys queue in the pounds between them. Break the gates: every pound above a broken gate drains, and anything floating in it ends up in the mud. An ironclad, the Ironside, guards the summit lock. Tinker flies on your wing.",
      objectives: [
        'Break the lock gates',
        'Destroy the barge convoys',
        'Wreck the winch houses',
      ],
    },
  },

  irontide: {
    id: 'irontide', name: 'Operation Iron Tide', banner: 'OPERATION IRON TIDE', sub: 'Stop the last offensive',
    tinkerShotDown: true,   // her jet can only be lost here by being shot down: then she's silent
    diff: 1, end: IT.BOSS, zones: IRONTIDE_ZONES, objectives: IRONTIDE_OBJECTIVES,
    generate: generateIronTide, place: placeIronTide, script: ironTideScript,
    init: ironTideInit, update: ironTideUpdate, startBoss: ironTideStartBoss, bar: ironTideBar,
    drawUnder: ironTideDrawUnder, drawAir: ironTideDrawAir,
    win: { who: 'varga', text: "The Behemoth is dead on the plain and their offensive with it. Kestrel... Tinker's beacon is live. She's down behind their lines. Come home. We'll get her back.", sub: 'The Behemoth is down. Return to base.' },
    debrief: {
      lost: ['bram', "They found you face down in a beet field, Lead, a mile from the Behemoth's tracks. No sign of the jet. We'll have to go again."],
      all: ['varga', "The columns broken, the rocket batteries silent and the Behemoth burnt out on the Orlen plain. Halden held. But Tinker is somewhere out there with a broken jet and their whole army between her and us."],
      some: ['varga', "The Behemoth is dead and the offensive has stalled. Some of their armor made it to Halden, and Holm's men are still fighting. And Tinker is down behind their lines."],
    },
    hub: {
      act: 'Act III', tab: 'Iron Tide',
      where: 'The Orlen plain, north of Halden · 0900 hours · Dust and smoke',
      story: "The Directorate has thrown everything it has left into one last offensive: armor columns rolling south across the Orlen plain for Halden, rocket artillery behind them, and somewhere at the back the thing the intercepts call the Behemoth. It's a long way in, and the supply planes and munitions carriers on the roads will have to keep your racks full. Tinker flies on your wing.",
      objectives: [
        'Break up the armored columns',
        'Silence the rocket artillery',
        "Wreck the Behemoth's tracks",
      ],
    },
  },

  lifeline: {
    id: 'lifeline', name: 'Operation Lifeline', banner: 'OPERATION LIFELINE', sub: 'Bring Tinker home',
    noTinker: true,   // she's the one on the ground: none of her stock callouts
    diff: 1, end: LF.BOSS, zones: LIFELINE_ZONES, objectives: LIFELINE_OBJECTIVES,
    generate: generateLifeline, place: placeLifeline, script: lifelineScript,
    init: lifelineInit, update: lifelineUpdate, startBoss: lifelineStartBoss, bar: lifelineBar,
    drawUnder: lifelineDrawUnder, drawGround: lifelineDrawGround, drawHud: lifelineDrawHud, onRepair: lifelineOnRepair,
    win: { who: 'varga', text: "Dustoff One is clear of the woods with Tinker aboard. Well flown, Kestrel. Bring them both home.", sub: 'Tinker is safe. Return to base.' },
    debrief: {
      lost: ['bram', "They pulled you out of the Ammer woods an hour after Dustoff turned back. Tinker's still out there. Patch up and we go again."],
      failed: ['varga', "Dustoff One went down in the clearing. We'll find another crew, Kestrel, and we'll go back for all of them."],
      all: ['varga', "Tinker's in the hospital at Harrow with a broken leg and a temper. The doctors say she'll fly again. Dustoff's crew are buying your drinks for a month."],
      some: ['varga', "Tinker's home, Kestrel. Dustoff One came back with more holes than airframe, but it came back. That's what matters."],
    },
    hub: {
      act: 'Act III', tab: 'Lifeline',
      where: 'The Ammer woods, behind enemy lines · 0600 hours · Low cloud',
      story: "Tinker punched out over the Orlen plain, and her beacon has been calling from the Ammer woods all night, thirty miles behind their lines. Dustoff One, a rescue helicopter, is going in for her. You fly alone, as its cover: get it to the crash site, then hold the clearing until the medics have her aboard. If the helicopter is lost, so is the mission.",
      objectives: [
        'Knock out the flak traps',
        'Stop the hunter tanks',
        'Bring Dustoff One home above half strength',
      ],
    },
  },

  undercroft: {
    id: 'undercroft', name: 'Operation Undercroft', banner: 'OPERATION UNDERCROFT', sub: 'Close the weapons works',
    diff: 1, end: UC.BOSS, zones: UNDERCROFT_ZONES, objectives: UNDERCROFT_OBJECTIVES,
    generate: generateUndercroft, place: placeUndercroft, script: undercroftScript,
    init: undercroftInit, startBoss: undercroftStartBoss, bar: undercroftBar, drawAir: undercroftDrawAir,
    win: { who: 'tinker', text: "That heat source just went out like a candle, Lead. The whole hillside's smoking. Come on home, Varga's buying.", sub: 'The Argus is down. Return to base.' },
    debrief: {
      lost: ['bram', "The recovery team found you on the north slope, Lead, under a blast door they'd blown off its rails. Get some sleep. We go again tomorrow."],
      all: ['varga', "The Undercroft is burning from the halls to the test bay, and their laser with it. Whatever Aurora was going to be, it won't be built in those hills."],
      some: ['varga', "The Argus is wrecked and the Undercroft is damaged, Kestrel, but some of those galleries are still working. It will have to do."],
    },
    hub: {
      act: 'Act III', tab: 'Undercroft',
      where: 'The Undercroft, in the Vossberg hills · 1100 hours · Overcast',
      story: "The Undercroft is the Directorate's weapons works, dug into the Vossberg hills, and the intercepts say whatever they call Aurora is built inside. The hillside rises in terraces, each rock face set with blast doors that are armored shut until they open to launch. Behind the halls, intelligence has seen a dome they won't name. You fly alone; Tinker is back on the radar scope at Harrow.",
      objectives: [
        'Blow in the blast doors',
        'Crack the air shafts',
        "Wreck the Argus's coolant pumps",
      ],
    },
  },

  vossbergfalls: {
    id: 'vossbergfalls', name: 'Operation Vossberg Falls', banner: 'OPERATION VOSSBERG FALLS', sub: 'Take the city',
    diff: 1, end: VF.BOSS, zones: VOSSBERG_ZONES, objectives: VOSSBERG_OBJECTIVES,
    generate: generateVossberg, place: placeVossberg, script: vossbergScript,
    init: vossbergInit, update: vossbergUpdate, jumped: vossbergJumped, startBoss: vossbergStartBoss, bar: vossbergBar, drawHud: vossbergDrawHud,
    win: { who: 'varga', text: "The citadel is down. Vossberg's garrison is surrendering street by street. Kestrel... the city is ours. Come home.", sub: 'Vossberg has fallen. Return to base.' },
    debrief: {
      lost: ['bram', "They dug you out of a square in the old town, Lead. The city's still theirs and the citadel's still shooting. We go again."],
      failed: ['varga', "We lost her, Kestrel. Her car burned on the Kaiserallee with whatever she was carrying. Get some rest. We take the city anyway."],
      all: ['varga', "Vossberg has fallen. The flak towers are rubble, the garrison has surrendered, and Dr. Sand is in a room at Harrow with a briefcase she won't open for anyone but me."],
      some: ['varga', "The citadel is down and Vossberg is ours, though Holm's men will be clearing cellars for a week. And Dr. Sand made it over. Now we find out what Aurora is."],
    },
    hub: {
      act: 'Act III', tab: 'Vossberg Falls',
      where: 'Vossberg · 1500 hours · Smoke over the city',
      story: "The 3rd Airborne has dropped on the Hohenbrücke north of Vossberg and the ring around the city is closed. What's left is its flak: towers in the parks, guns in every ruin, and the citadel complex on its hill at the far end. Break it and the city falls. It's a long run, and the supply planes will keep your racks full. You fly alone.",
      objectives: [
        'Bring down the flak towers',
        'Break the garrison',
      ],
    },
  },

  // ---------------------------------------------------------------- Act IV
  blackarchive: {
    id: 'blackarchive', name: 'Operation Black Archive', banner: 'OPERATION BLACK ARCHIVE', sub: 'Into the vault',
    diff: 1, end: BA.BOSS, zones: ARCHIVE_ZONES, objectives: ARCHIVE_OBJECTIVES,
    generate: generateArchive, place: placeArchive, script: archiveScript,
    init: archiveInit, update: archiveUpdate, jumped: archiveJumped, startBoss: archiveStartBoss, bar: archiveBar,
    drawAir: archiveDrawAir, drawUnder: archiveDrawUnder, drawHud: archiveDrawHud,
    lostLines: { escort: [['tinker', "We lost a truck, Lead! Keep them off the rest!"], ['sefa', "Kestrel, one of Holm's vehicles is burning on the road!"], ['tinker', "There goes one of the tanks! Cover the column, Lead!"]] },
    win: { who: 'sand', text: "They're all gone. Kestrel, the vault is open, and it's all still here. Everything Aurora built, still in its crates.", sub: 'The Black Archive is taken. Return to base.' },
    debrief: {
      lost: ['bram', "They pulled you out of the snow in the Grauwald, Lead. The convoy turned back without you. We go again before the trains do."],
      failed: ['varga', "Sand's truck burned on the valley road, and nobody else can read what's in that vault. We go again, Kestrel, and this time we keep her alive."],
      all: ['varga', "The Black Archive is ours, Kestrel, every crate of it, and the whole convoy came through. Sand is already arguing with Bram about where to put it all."],
      some: ['varga', "The vault is ours and Sand is inside it, cataloguing. We paid for the road, but what's in those crates will pay us back."],
    },
    hub: {
      act: 'Act IV', tab: 'Black Archive',
      where: 'The Grauwald · 0700 hours · Snow on the hills',
      story: "North of Vossberg the Bureau has a vault under the Grauwald hills, and Dr. Sand says everything Aurora has built is inside it, waiting for a train north. Holm's convoy is taking her up the valley road to seize it. Their armor carries wards now: shields that soak up rounds. Cover the convoy all the way to the vault doors. Tinker flies with you again.",
      objectives: [
        "Get Holm's convoy to the vault",
        'Break the warded armor',
        'Knock out the lances at the gate',
      ],
    },
  },
  thinice: {
    id: 'thinice', name: 'Operation Thin Ice', banner: 'OPERATION THIN ICE', sub: 'Across Lake Vessa',
    diff: 1, end: TI.BOSS, zones: THINICE_ZONES, objectives: THINICE_OBJECTIVES,
    generate: generateThinIce, place: placeThinIce, script: thinIceScript,
    init: thinIceInit, update: thinIceUpdate, jumped: thinIceJumped, startBoss: thinIceStartBoss, bar: thinIceBar,
    drawUnder: thinIceDrawUnder, drawAir: thinIceDrawAir, onBlast: thinIceBlast,
    lostLines: { escort: [['holm', "We've lost a tank through the ice! Kestrel, keep them off us!"], ['tinker', "One of the trucks went through, Lead!"], ['holm', "Another one gone under. Cover the rest of us!"]] },
    win: { who: 'holm', text: "It's gone under for good. Column, move out! Kestrel, the 2nd Armored is across Lake Vessa.", sub: 'The column is across. Return to base.' },
    debrief: {
      lost: ['bram', "They found your chute on the ice, Lead, and the column turned back for the south shore. We'll try the lake again while it's still frozen."],
      all: ['varga', "The whole 2nd Armored came across, Kestrel, every tank of Holm's lead company with it. The Nordmark line has armor behind it this morning, and it's ours."],
      some: ['varga', "The 2nd Armored is across Lake Vessa. Holm left tanks under the ice to get there, but the Nordmark line has our armor behind it now."],
    },
    hub: {
      act: 'Act IV', tab: 'Thin Ice',
      where: 'Lake Vessa · 0640 hours · Clear and very cold',
      story: "Lake Vessa froze a metre thick this winter, and the Directorate never mined it. The 2nd Armored is crossing to come at the Nordmark line from behind, with Holm's tanks in the lead. Shore batteries on both banks can put a tank through the ice with two shells. Your bombs can do the same to their armor out on the lake.",
      objectives: [
        'Get the 2nd Armored across',
        'Silence the shore batteries',
        'Send 8 of their tanks through the ice',
      ],
    },
  },
  northlight: {
    id: 'northlight', name: 'Operation Northlight', banner: 'OPERATION NORTHLIGHT', sub: 'The radar chain',
    diff: 1, end: NL.BOSS, zones: NORTHLIGHT_ZONES, objectives: NORTHLIGHT_OBJECTIVES, night: true, nightAlpha: 0.7,
    generate: generateNorthlight, place: placeNorthlight, script: northlightScript,
    init: northlightInit, update: northlightUpdate, startBoss: northlightStartBoss, bar: northlightBar,
    drawSky: northlightDrawSky, drawAir: northlightDrawAir,
    win: { who: 'varga', text: "The Wraith is down and Northlight is dark from end to end. Good work, Kestrel. The fleet sails at dawn.", sub: 'The coast is blind. Return to base.' },
    debrief: {
      lost: ['bram', "A trawler fished you out of the sea off the cape, Lead. Northlight's still watching. We go again tomorrow night."],
      all: ['varga', "Every station on the chain is dark, Kestrel, and their night fighters with it. Commander Brask's fleet sails at dawn, and nobody on that coast will see it coming."],
      some: ['varga', "Northlight is down, near enough. A station or two may still be listening, but the fleet sails at dawn either way."],
    },
    hub: {
      act: 'Act IV', tab: 'Northlight',
      where: 'The Nordmark coast · 0130 hours · Clear, aurora',
      story: "The Northlight radar chain watches the whole Nordmark coast. While it stands, Commander Brask's fleet can't sail into Skarnfjord unseen. Each station sweeps a beam across the sky and cues the SAMs around it, and their night fighters are built to hide from radar. Bring the chain down tonight.",
      objectives: [
        'Bring down the Northlight chain',
        'Shoot down 14 night fighters',
        'Knock out the radar-laid SAMs',
      ],
    },
  },
  lighthouse: {
    id: 'lighthouse', name: 'Operation Lighthouse', banner: 'OPERATION LIGHTHOUSE', sub: 'Up Skarnfjord',
    diff: 1, end: LTH.BOSS, zones: LIGHTHOUSE_ZONES, objectives: LIGHTHOUSE_OBJECTIVES,
    generate: generateLighthouse, place: placeLighthouse, script: lighthouseScript,
    init: lighthouseInit, update: lighthouseUpdate, jumped: lighthouseJumped, startBoss: lighthouseStartBoss, bar: lighthouseBar,
    drawUnder: lighthouseDrawUnder, drawAir: lighthouseDrawAir,
    lostLines: { escort: [['brask', "We've lost a destroyer! Kestrel, keep them off the rest of us!"], ['tinker', "There goes another ship, Lead!"], ['brask', "She's going down. Kestrel, we need you on those guns!"]] },
    win: { who: 'brask', text: "The light's out. The narrows are open, Kestrel, and we've nobody left to put ashore. Task force, recover survivors.", sub: 'The narrows are open. The landing is off.' },
    debrief: {
      lost: ['bram', "Brask's people pulled you out of the fjord, Lead. The fleet's turned for home, and the Lighthouse is still burning on its rock."],
      all: ['varga', "You put the light out and kept every destroyer afloat, Kestrel. It wasn't enough. The landing is off, and the western group reached the old Kessel line last night."],
      some: ['varga', "The Lighthouse is down, and Brask brought most of his destroyers home. It wasn't enough. The landing is off, and the western group reached the old Kessel line last night."],
    },
    hub: {
      act: 'Act IV', tab: 'Lighthouse',
      where: 'Skarnfjord · 0610 hours · Overcast, sea mist',
      story: "With Northlight blind, Commander Brask's task force sails up Skarnfjord to land the 4th Marines at Skarnvik, behind the Nordmark line. Three destroyers lead two troopships up a fjord barely a mile wide. Shore batteries and torpedo boats will go for the destroyers. Kill a torpedo boat before its marker closes.",
      objectives: [
        'Keep the destroyers afloat',
        'Silence the shore batteries and cliff lasers',
        'Sink the torpedo boats',
      ],
    },
  },
  hive: {
    id: 'hive', name: 'Operation Hive', banner: 'OPERATION HIVE', sub: 'The Kessel yard',
    diff: 1, end: HV.HOLD, zones: HIVE_ZONES, objectives: HIVE_OBJECTIVES,
    generate: generateHive, place: placeHive, script: hiveScript,
    init: hiveInit, update: hiveUpdate, jumped: hiveJumped, startBoss: hiveStartBoss, bar: hiveBar,
    drawGround: hiveDrawGround, drawSky: hiveDrawSky, drawAir: hiveDrawAir,
    lostLines: { ground: [['varga', "We've lost part of the yard, Kestrel. Keep them off the rest of it."], ['bram', "There goes another one. That's months of supply, Lead!"], ['tinker', "They got through to the yard, Lead!"]] },
    win: { who: 'varga', text: "The Hive is down and the yard is still standing. Good work, Kestrel. The trains will run north tonight.", sub: 'The Kessel yard holds.' },
    debrief: {
      lost: ['bram', "They pulled you out of the sidings, Lead. The yard's still burning. We'll get you back up there."],
      all: ['varga', "Every shed and tank in that yard is still standing, Kestrel. The northern army eats tonight. And now we know what's been carrying their drones."],
      some: ['varga', "The yard took damage, but the hump and the roundhouse came through. The trains will run. And now we know what's been carrying their drones."],
    },
    hub: {
      act: 'Act IV', tab: 'Hive',
      where: 'The Kessel yard · 1340 hours · Clear, haze',
      story: "Back on our side of the line. The Bureau's drone carriers have been gutting the Republic's rail yards behind the front, and the Kessel yard feeds the whole northern army. Hold it. Shoot down the drone carriers before they release their flocks, and kill saboteurs before their charges go off.",
      objectives: [
        'Hold the Kessel yard',
        'Shoot down the drone carriers',
        'Stop the saboteurs',
      ],
    },
  },
  shieldwall: {
    id: 'shieldwall', name: 'Operation Shieldwall', banner: 'OPERATION SHIELDWALL', sub: 'The Skarn fortress line',
    diff: 1, end: SW.BOSS, zones: SHIELDWALL_ZONES, objectives: SHIELDWALL_OBJECTIVES,
    generate: generateShieldwall, place: placeShieldwall, script: shieldwallScript,
    init: shieldwallInit, update: shieldwallUpdate, jumped: shieldwallJumped, startBoss: shieldwallStartBoss, bar: shieldwallBar,
    drawUnder: shieldwallDrawUnder, drawGround: shieldwallDrawGround, drawAir: shieldwallDrawAir, onBlast: shieldwallOnBlast,
    win: { who: 'varga', text: "The Aegis is down, and every dome on the line went dark with it. The road to Ulmen is open, Kestrel.", sub: 'The Shieldwall is broken.' },
    debrief: {
      lost: ['bram', "We got you out from under the domes, Lead. The line's still standing. We'll find another way through."],
      all: ['varga', "Every dome on the Skarn line is down, and the Aegis with them. The road to Ulmen is open. Sand says the power station is next."],
      some: ['varga', "The Aegis is down and the line's broken, even with a few domes left standing. The road to Ulmen is open. Sand says the power station is next."],
    },
    hub: {
      act: 'Act IV', tab: 'Shieldwall',
      where: 'The Skarn line · 0930 hours · Overcast, light snow',
      story: "With the landing called off, the Skarn fortress line still holds the head of the fjord and the road to Ulmen and the Aurora test site. The Bureau has put shield domes over its guns. A dome stops anything you fire into it. Kill the generators that feed it, and it goes down.",
      objectives: [
        'Bring down the shield domes',
        'Destroy the fortress guns',
      ],
    },
  },
  prototype: {
    id: 'prototype', name: 'Operation Prototype', banner: 'OPERATION PROTOTYPE', sub: 'The Ulmen power station',
    diff: 1, end: PT.FINAL, zones: PROTOTYPE_ZONES, objectives: PROTOTYPE_OBJECTIVES,
    generate: generatePrototype, place: placePrototype, script: prototypeScript,
    init: prototypeInit, update: prototypeUpdate, jumped: prototypeJumped, startBoss: prototypeStartBoss, bar: prototypeBar,
    drawUnder: prototypeDrawUnder, drawGround: prototypeDrawGround, drawAir: prototypeDrawAir,
    bossMusic: 'gyrfalconBoss',
    win: { who: 'varga', text: "He's breaking off. You just met the Mk1 and walked away from it, Kestrel. Ulmen is dark. Now come home.", sub: 'Ulmen is dark. Return to base.' },
    debrief: {
      lost: ['bram', "We pulled you out of the snow at Ulmen, Lead. Whatever he was flying, it isn't a Shrike. We'll get you back up there."],
      all: ['varga', "Ulmen is dark, and the Mk1 limped home. Sand says it's months from ready. We'll have to make sure it never gets them."],
      some: ['varga', "Ulmen is dark, and the Mk1 limped home. Sand says it's months from ready. We'll have to make sure it never gets them."],
    },
    hub: {
      act: 'Act IV', tab: 'Prototype',
      where: 'Ulmen · 1500 hours · Clear, cold',
      story: "The Ulmen power station feeds the Aurora test site on the Tann peninsula. Knock out its cooling towers and turbine halls, cut the pylon lines running north, and destroy the main substation. It's lightly defended. It should be a quiet day.",
      objectives: [
        'Knock out the cooling towers and turbine halls',
        'Cut the lines north',
        'Destroy the main substation',
      ],
    },
  },
  aurora: {
    id: 'aurora', name: 'Operation Aurora', banner: 'OPERATION AURORA', sub: 'The Tann test site',
    diff: 1, end: AU.BOSS, zones: AURORA_ZONES, objectives: AURORA_OBJECTIVES,
    generate: generateAurora, place: placeAurora, script: auroraScript,
    init: auroraInit, update: auroraUpdate, jumped: auroraJumped, startBoss: auroraStartBoss, bar: auroraBar,
    drawUnder: auroraDrawUnder, drawGround: auroraDrawGround, drawAir: auroraDrawAir,
    win: { who: 'varga', text: "The Mk0's gone, Kestrel, and Tann with it. Whatever the Bureau builds next, it won't be built here. Come home.", sub: 'The Tann test site is destroyed.' },
    debrief: {
      lost: ['bram', "We got you off the peninsula, Lead. The ring's still turning out there. We go back when you're ready."],
      all: ['varga', "The test site is rubble, the labs with it, and the ring cut to pieces. Aurora is finished in the north. Sand says there's nothing left there to build another Mk1."],
      some: ['varga', "The Mk0 is down and the ring with it, even with some of the labs still standing. The test site's finished. Sand says there's nothing left there to build another Mk1."],
    },
    hub: {
      act: 'Act IV', tab: 'Aurora',
      where: 'The Tann peninsula · 0700 hours · Clear, bitter cold',
      story: "Everything the Aurora programme built came off the Tann peninsula: the lances, the wards, the Mk1. With Ulmen dark, the test site is open. Destroy the labs and the prototype hangars, cut the relays that feed the test ring, and destroy what runs on it.",
      objectives: [
        'Destroy the Aurora labs and hangars',
        "Cut the ring's power relays",
        'Destroy the Aurora Mk0',
      ],
    },
  },
  overture: {
    id: 'overture', name: 'Operation Overture', banner: 'OPERATION OVERTURE', sub: 'The Nordheim line',
    diff: 1, end: OV.BOSS, zones: OVERTURE_ZONES, objectives: OVERTURE_OBJECTIVES,
    generate: generateOverture, place: placeOverture, script: overtureScript,
    init: overtureInit, update: overtureUpdate, jumped: overtureJumped, startBoss: overtureStartBoss, bar: overtureBar,
    drawGround: overtureDrawGround, drawSky: overtureDrawSky, drawAir: overtureDrawAir, drawHud: overtureDrawHud,
    lostLines: {
      escort: [
        ['control', "Kestrel, Harrow. Hammer flight is gone. All three of them."],
        ['hammer', "We've lost one! I count four chutes... Kestrel, we need you on them, now!"],
        ['hammer', "Another one's going in... no chutes. Close it up, Hammer! Keep going!"],
      ],
    },
    win: { who: 'varga', text: "Falcon Wing is finished and Nordheim is open. That's the overture, Kestrel. Now the rest of it. Bring them home.", sub: 'The Nordheim line is broken.' },
    debrief: {
      lost: ['bram', "We dragged you out of the mud south of Nordheim, Lead. The guns are still going. So are we, once you're patched up."],
      all: ['varga', "The line's broken, Nordheim has fallen and Falcon Wing will never fly again. Our tanks are across the Nord by noon. The road to Hohenwacht is open."],
      some: ['varga', "Falcon Wing is gone and the line is broken, even with some of their guns still firing in Nordheim. Our tanks are across the Nord. The road to Hohenwacht is open."],
    },
    hub: {
      act: 'Act V', tab: 'Overture',
      where: 'The Nordheim line · 0500 hours · Dawn, frost',
      story: "The great offensive. At dawn every gun the Republic owns opens up on the Nordheim line, and Kestrel flies as a full flight for the first time. Break the line, see Hammer flight's heavies to the river, and silence Nordheim's guns. Past the city is Falkenhorst, home of Gyrfalcon's own squadron.",
      objectives: [
        'Break the Nordheim line',
        'Cover Hammer flight to the river',
        "Silence Nordheim's flak towers and lances",
        'Wreck Falkenhorst airfield',
        'Destroy Falcon Wing',
      ],
    },
  },
  seawall: {
    id: 'seawall', name: 'Operation Seawall', banner: 'OPERATION SEAWALL', sub: 'The landings at Sturmhaven',
    diff: 1, end: SWL.BOSS, zones: SEAWALL_ZONES, objectives: SEAWALL_OBJECTIVES,
    generate: generateSeawall, place: placeSeawall, script: seawallScript,
    init: seawallInit, update: seawallUpdate, jumped: seawallJumped, startBoss: seawallStartBoss, bar: seawallBar, onBlast: seawallOnBlast,
    drawGround: seawallDrawGround, drawSky: seawallDrawSky, drawAir: seawallDrawAir, drawHud: seawallDrawHud,
    lostLines: {
      escort: [
        ['brask', "We've lost a boat! Thirty Marines on that one, Kestrel!"],
        ['brask', "Another boat's gone under. Keep them off the rest!"],
        ['tinker', "Boat down, Lead! I can see them in the water!"],
      ],
    },
    win: { who: 'varga', text: "The Lindwurm's on the bottom of the bay and the Marines are in Sturmhaven. Hohenwacht has us on both sides now, Kestrel. Come home.", sub: 'The Marines are ashore at Sturmhaven.' },
    debrief: {
      lost: ['bram', "Halvard fished you out of the bay, Lead. Brask says the boats are going in again tomorrow. With you or without you, he says, so best be with."],
      all: ['varga', "Both beaches are ours and the 4th Marines hold Sturmhaven. Brask lost no ships this time. For the first time in this war, the Directorate has an enemy behind its capital."],
      some: ['varga', "The Marines are ashore at Sturmhaven, even with some of the boats lost and guns still firing on the point. It's a foothold. The Directorate has an enemy behind its capital."],
    },
    hub: {
      act: 'Act V', tab: 'Seawall',
      where: 'Sturmhaven · 0600 hours · Overcast, heavy swell',
      story: "Cape Merrow in reverse. Brask's task force has come round the Nordmark to put the 4th Marines ashore at Sturmhaven, Hohenwacht's port, behind the capital. Cover the first wave onto Red beach under the Seawall, silence the guns on Sturm point, and see the second wave across the bay into the harbor.",
      objectives: [
        'Get the first wave onto Red beach',
        'Breach the Seawall',
        'Silence Batterie Sturm',
        'Get the second wave into Sturmhaven',
        'Destroy whatever guards the bay',
      ],
    },
  },
  ringrail: {
    id: 'ringrail', name: 'Operation Ringrail', banner: 'OPERATION RINGRAIL', sub: 'The ring railway round Hohenwacht',
    diff: 1, end: RRL.BOSS, zones: RR_ZONES, objectives: RINGRAIL_OBJECTIVES,
    generate: generateRingrail, place: placeRingrail, script: ringrailScript,
    init: ringrailInit, update: ringrailUpdate, jumped: ringrailJumped, startBoss: ringrailStartBoss, bar: ringrailBar,
    drawSky: ringrailDrawSky, drawAir: ringrailDrawAir,
    win: { who: 'varga', text: "The Ring Guard's scrap and the ring is cut in four places. Hohenwacht can't move a gun tonight without carrying it. Come home, Kestrel.", sub: 'The ring railway is cut.' },
    debrief: {
      lost: ['bram', "Holm's lads found you by the line, Lead. The trains are still running. We'll go again."],
      all: ['varga', "Every tower down, the viaduct in the river, and three armored trains burning at the Kreuz. Holm says he can hear the city's guns going quiet one sector at a time."],
      some: ['varga', "The Ring Guard is finished, even if a few trains got through. The ring is broken. Hohenwacht's guns are where they are now, and they'll stay there."],
    },
    hub: {
      act: 'Act V', tab: 'Ringrail',
      where: 'The ring railway · 1100 hours · Clear, cold',
      story: "Hohenwacht moves its guns round the city on a ring railway: wherever Holm leans on the line, a train of flak turns up in front of him. All four of Kestrel fly the ring from the southern arc to the Kreuz junction. Wreck its signal towers, stop the supply trains, put the Hohen viaduct in the river, and break whatever guards the junction.",
      objectives: [
        'Wreck the signal towers',
        'Stop the supply trains',
        'Drop the Hohen viaduct',
        'Destroy the Ring Guard',
      ],
    },
  },
  scorched: {
    id: 'scorched', name: 'Operation Scorched Earth', banner: 'OPERATION SCORCHED EARTH', sub: 'The Vorn valley and its dams',
    diff: 1, end: SE.BOSS, zones: SE_ZONES, objectives: SCORCHED_OBJECTIVES,
    generate: generateScorched, place: placeScorched, script: scorchedScript,
    init: scorchedInit, update: scorchedUpdate, jumped: scorchedJumped, startBoss: scorchedStartBoss, bar: scorchedBar, botAim: scorchedBotAim,
    drawGround: scorchedDrawGround, drawSky: scorchedDrawSky, drawAir: scorchedDrawAir, drawHud: scorchedDrawHud,
    win: { who: 'varga', text: "Both Vorn dams are standing, Kestrel, and Holm's bridges with them. Three towns downstream will never know how close it was. Come home.", sub: 'The Vorn dams are standing.' },
    debrief: {
      lost: ['bram', "They pulled you out of the valley, Lead. The water didn't get you, at least. We'll go again."],
      failed: ['varga', "The lower dam is gone, and half the valley with it. We go again, Kestrel. This time it holds."],
      all: ['varga', "Every bridge on the Vorn standing, the torch crews stopped, both dams whole. Holm crossed at dawn without getting his boots wet. And Gyrfalcon went home without the thing he came for."],
      some: ['varga', "The dams held. That's what mattered. Holm will make do with the bridges he has."],
    },
    hub: {
      act: 'Act V', tab: 'Scorched Earth',
      where: 'The Vorn valley · 0900 hours · Smoke, light wind',
      story: "Hohenwacht's southern armies are falling back up the Vorn valley and burning it behind them. Holm needs the valley's bridges to follow, and if the Vorn dams are blown the flood takes his bridgehead and three of the Directorate's own towns. Juno and Pip take the upper dam. You and Tinker save the bridges, stop the torch crews, and hold the lower dam against its pioneers.",
      objectives: [
        'Save the Vorn bridges',
        'Stop the torch crews',
        'Hold the lower Vorn dam',
      ],
    },
  },

  cloudbreak: {
    id: 'cloudbreak', name: 'Operation Cloudbreak', banner: 'OPERATION CLOUDBREAK', sub: 'The long haul',
    diff: 1, end: CB.BOSS, zones: CLOUDBREAK_ZONES, objectives: CLOUDBREAK_OBJECTIVES, airBurst: true,
    generate: generateCloudbreak, place: () => [], script: cloudbreakScript,
    init: cloudbreakInit, update: cloudbreakUpdate, jumped: cloudbreakJumped, startBoss: cloudbreakStartBoss, bar: cloudbreakBar,
    drawGround: cloudbreakDrawGround, drawSky: cloudbreakDrawSky, drawAir: cloudbreakDrawAir, drawHud: cloudbreakDrawHud,
    win: { who: 'varga', text: "The Zenith is down, Kestrel, and Nordheim never knew it was coming. ...Bring them home.", sub: 'The Zenith is down.' },
    debrief: {
      lost: ['bram', "You came down through the deck on a chute, Lead, a long way from anywhere. There'll be a jet ready by the time they find you. Then we go again."],
      failed: ['varga', "It got past us, Kestrel. That can't happen, not with that bomb aboard. We go again."],
      all: ['varga', "The Zenith came down in the hills with its bomb in one piece, and Sand's people are already there. Every picket and gunship it brought is down too. ...Kestrel Four's name goes on the board tonight. Fly the next one for him."],
      some: ['varga', "The Zenith is down and the bomb never reached the Nord. That's what mattered today. ...Kestrel Four's name goes on the board tonight. Fly the next one for him."],
    },
    hub: {
      act: 'Act V', tab: 'Cloudbreak',
      where: 'Above the Hohen plain · 0500 hours · Solid cloud below, dawn',
      story: "Aurora's one finished strategic bomb is airborne in the Zenith, the largest aircraft the Directorate has ever built, and it is bound for the Nordheim bridgehead. All four Kestrels climb through the cloud deck at dawn. Break its screen of radar pickets and gunships, then bring the Zenith down before it crosses the Nord. Falcon Wing flies its escort, and Gyrfalcon with them.",
      objectives: [
        'Shoot down the radar pickets',
        'Break the gunship box',
        'Bring down the Zenith before it reaches the Nord',
      ],
    },
  },
  lastlight: {
    id: 'lastlight', name: 'Operation Last Light', banner: 'OPERATION LAST LIGHT', sub: 'Put out the lights',
    diff: 1, end: LL.BOSS, zones: LASTLIGHT_ZONES, objectives: LASTLIGHT_OBJECTIVES, night: true, nightAlpha: 0.68,
    generate: generateLastLight, place: placeLastLight, script: lastLightScript,
    init: lastLightInit, update: lastLightUpdate, jumped: lastLightJumped, startBoss: lastLightStartBoss, bar: lastLightBar,
    drawGround: lastLightDrawGround, drawSky: lastLightDrawSky, drawAir: lastLightDrawAir,
    win: { who: 'varga', text: "The ring is dark from end to end, Kestrel. Hammer flies at dawn. ...Bring them home, and get some sleep.", sub: 'The ring is dark.' },
    debrief: {
      lost: ['bram', "You put down in the dark inside their ring, Lead. Took them all night to find you and us half the morning to get you out. We go again tonight."],
      failed: ['varga', "The ring's still lit, Kestrel. Hammer can't go in through that. We go again tonight."],
      all: ['varga', "Every light in the belt is out and every tower is silent. Hammer will fly through it at dawn and not lose a plane to it. ...And Kestrel came home as three. Well flown, all of you."],
      some: ['varga', "The Nachtwache is down and the ring is dark enough for Hammer. Some lights are still burning out there, and they'll pay for them at dawn. ...Kestrel came home as three. That's what I wanted."],
    },
    hub: {
      act: 'Act V', tab: 'Last Light',
      where: 'Hohenwacht, the southern approach · 0100 hours · Night, clear',
      story: "Hammer flight goes for Hohenwacht at dawn, and it can't get through the Lichtgurtel: the belt of searchlights, flak towers and night fighters round the capital. Kestrel flies tonight, three of them now, to put out the lights, all the way in to the Nachtwache, the great flak tower on the southern approach.",
      objectives: [
        'Put out the searchlights',
        'Silence the flak towers',
        'Bring down the Nachtwache and its L-tower',
      ],
    },
  },
  hohenwacht: {
    id: 'hohenwacht', name: 'Operation Hohenwacht', banner: 'OPERATION HOHENWACHT', sub: 'Everyone goes in',
    diff: 1, end: HO.BOSS, zones: HOHENWACHT_ZONES, objectives: HOHENWACHT_OBJECTIVES,
    generate: generateHohenwacht, place: placeHohenwacht, script: hohenwachtScript,
    init: hohenwachtInit, update: hohenwachtUpdate, jumped: hohenwachtJumped, startBoss: hohenwachtStartBoss, bar: hohenwachtBar,
    drawGround: hohenwachtDrawGround, drawSky: hohenwachtDrawSky, drawAir: hohenwachtDrawAir,
    lostLines: {
      ground: [
        ['tinker', "We're losing people down there, Lead! Watch the markers!"],
        ['dustoff', "Dustoff One. I see the smoke. Going in for them."],
        ['varga', "Kestrel, they're getting through to our people. Kill what's marking them."],
      ],
    },
    win: { who: 'juno', text: "Look out to sea, Lead. The sky's black from end to end out there.", sub: 'The Crown is down. Hohenwacht refuses terms.' },
    debrief: {
      lost: ['bram', "They pulled you out of the Hohen with a boat hook, Lead. The jet's still in it. We go again tomorrow, if the weather lets us."],
      failed: ['varga', "The Crown is still burning on the Wacht, and Hammer can't go in under it. We go again tomorrow."],
      all: ['varga', "Bridges, armor, the 3rd, Hammer: everyone you covered today is home or holding, and the Crown is gone. And they still said no. ...Get some sleep. We're not done."],
      some: ['varga', "The Crown is down, and the Wacht is open to Hammer the moment the weather lifts. We paid for it on the ground today. And they still said no."],
    },
    hub: {
      act: 'Act V', tab: 'Hohenwacht',
      where: 'Hohenwacht, the capital · 1100 hours · Clear, a storm out at sea',
      story: "Hammer went for Hohenwacht at dawn and got as far as the Wacht, the Directorate's command fortress, before something on its roof burned four bombers out of the sky: the Crown. So the Republic goes in on the ground. Marrick bridges the Hohen, Holm takes his armor up the Ring boulevard, Dunmore drops on the government quarter, and Kestrel covers all of them, all the way to the Wacht.",
      objectives: [
        "Keep Marrick's bridges standing",
        "Get Holm's armor up the Ring boulevard",
        'Cover the 3rd Airborne in the government quarter',
        "Get Hammer's bombers through the Crown to the Wacht",
      ],
    },
  },
  stormwake: {
    id: 'stormwake', name: 'Operation Stormwake', banner: 'OPERATION STORMWAKE', sub: 'Under the storm',
    diff: 1, end: STW.BOSS, zones: STORMWAKE_ZONES, objectives: STORMWAKE_OBJECTIVES,
    generate: generateStormwake, place: placeStormwake, script: stormwakeScript,
    init: stormwakeInit, update: stormwakeUpdate, jumped: stormwakeJumped, startBoss: stormwakeStartBoss, bar: stormwakeBar,
    drawGround: stormwakeDrawGround, drawSky: stormwakeDrawSky, drawAir: stormwakeDrawAir,
    win: { who: 'tinker', text: "Let's go home, Lead.", sub: 'Hohenwacht accepts the terms. The war is over.' },
    debrief: {
      lost: ['bram', "Rescue found you in Sturmhaven harbour hanging onto a buoy, Lead. The jet's on the bottom. Hammer turned back. We go again the moment you can stand."],
      failed: ['varga', "Hammer couldn't go in blind, so I turned them round. The storm won't last forever, Kestrel, and neither will this chance."],
      all: ['varga', "Every dish down, Gyrfalcon out of the sky, and not one bomb dropped on Hohenwacht. ...It's over, Kestrel. It's really over."],
      some: ['varga', "Gyrfalcon is down, Hohenwacht took the terms, and Hammer never had to drop. ...It's over, Kestrel."],
    },
    hub: {
      act: 'Act V', tab: 'Stormwake',
      where: 'Hohenwacht · 0200 hours · A storm off the Nordsee',
      story: "The storm came in off the Nordsee an hour after the Crown fell, and it has grounded every Directorate squadron from here to the Nordmark. Hohenwacht still refuses terms. Tonight Hammer goes in under the cloud to bomb the Wacht, and Kestrel goes in five minutes ahead of them: over Sturmhaven harbour, through the radar belt and the inner ring, to the Wacht. Hohenwacht has until Hammer is over the city to take the terms.",
      objectives: [
        'Clear the way in over Sturmhaven',
        'Knock out the Stormeye radar sites',
        'Get through the inner ring to the Wacht',
        'Bring down whatever comes up to meet you',
      ],
    },
  },
};

// Difficulty only changes how hard enemy hits land on you. Enemies, waves and
// pay are the same on every setting.
// (Veteran is the game as tuned: enemy damage as written. Saves from before
// Normal was halved and Expert added are moved up one in Store.init, so they
// keep the damage they had.)
const DIFFICULTY = {
  normal: { name: 'Normal', dmg: 0.5, note: 'You take reduced damage.', short: 'Reduced damage' },
  veteran: { name: 'Veteran', dmg: 1, note: 'You take full damage.', short: 'Full damage' },
  expert: { name: 'Expert', dmg: 2, note: 'You take double damage.', short: 'Double damage' },
  ace: { name: 'Ace', dmg: 4, note: 'You take four times the damage.', short: 'Four times the damage' },
};
const Difficulty = {
  get() { const id = Store.load().difficulty; return DIFFICULTY[id] ? id : 'normal'; },
  // (once a file's had its difficulty chosen, by you, its first briefing doesn't ask)
  set(id) { const s = Store.load(); s.difficulty = id; s.diffPicked = true; Store.save(s); },
  // a brand-new file: nothing flown and no difficulty chosen yet
  unasked() { const s = Store.load(); return !s.diffPicked && !s.sorties; },
};
