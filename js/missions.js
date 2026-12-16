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
    drawAir: drawWisps, drawHud: thunderheadDrawHud,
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
    drawGround: tripwireDrawGround, drawHud: tripwireDrawHud, jumped: tripwireJumped,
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
    diff: 1, end: CZ.BOSS, zones: CRUCIBLE_ZONES, objectives: CRUCIBLE_OBJECTIVES,
    generate: generateCrucible, place: placeCrucible, script: crucibleScript,
    init: aceInit, update: crucibleUpdate, jumped: crucibleJumped,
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
      story: "With the Kessel line cut, the Directorate is pouring everything into Vossberg, the foundry town that casts their heavy armor. The garrison knows we're coming. Intercepts say they've begged Command for help, and that help is already on its way.",
      objectives: [
        'Break the Vossberg garrison',
        'Blow the holders at the gasworks',
        'Burn the foundry halls',
        'Knock out the power station',
      ],
    },
  },
};

// Difficulty only changes how hard enemy hits land on you. Enemies, waves and
// pay are the same on every setting.
const DIFFICULTY = {
  normal: { name: 'Normal', dmg: 1, note: 'You take normal damage.' },
  veteran: { name: 'Veteran', dmg: 2, note: 'You take double damage.' },
  ace: { name: 'Ace', dmg: 4, note: 'You take four times the damage.' },
};
const Difficulty = {
  get() { const id = Store.load().difficulty; return DIFFICULTY[id] ? id : 'normal'; },
  set(id) { const s = Store.load(); s.difficulty = id; Store.save(s); },
};
