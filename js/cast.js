'use strict';
// ---------------------------------------------------------------------------
// Cast: who talks on the radio and in scenes, and their portraits.
// Each portrait is a bust painted with vector shapes on a 64-unit grid and
// snapped to the palette, like the sprites. The same drawing serves three
// sizes: 28px for the HUD radio, 48px for the hub and debrief, and 200px for
// scenes, where it also has talking and blinking frames.
// ---------------------------------------------------------------------------

const CAST = {
  control: { name: 'Harrow Control', role: 'Radio operator · Harrow Field', color: '#8fb8c9', bg: ['#38545a', '#131c22'], voice: 520 },
  varga:   { name: 'Maj. Ilsa Varga', role: 'Commanding officer · Kestrel Squadron', color: '#efb055', bg: ['#5a2116', '#1b1d1a'], voice: 300 },
  tinker:  { name: 'Lt. "Tinker" Osei', role: 'Pilot · Kestrel Squadron', color: '#8fbf5c', bg: ['#2c444c', '#131c22'], voice: 640 },
  bram:    { name: 'Chief Bram', role: 'Crew chief · Hangar 2', color: '#e3c24e', bg: ['#664c34', '#2a2018'], voice: 210 },
  enemy:   { name: 'Directorate intercept', role: '', color: '#c75b26', bg: ['#5a2116', '#0e0f0d'], voice: 260 },
  ace:     { name: 'Capt. Dravik "Gyrfalcon"', role: 'Directorate ace', color: '#d3cbb4', bg: ['#3a1512', '#0e0f0d'], voice: 240 },
  holm:    { name: 'Capt. Aurel Holm', role: 'Holloway reserve battalion', color: '#a09c8d', bg: ['#4c5433', '#1b1d1a'], voice: 180 },
  sefa:    { name: 'Lt. Sefa Dunmore', role: '3rd Airborne', color: '#c79a2e', bg: ['#38545a', '#1b1d1a'], voice: 440 },
  marrick: { name: 'Capt. Joss Marrick', role: '9th Field Engineers', color: '#d79a5a', bg: ['#5c4330', '#1b1d1a'], voice: 200 },
  dustoff: { name: 'WO Ansel Pike', role: 'Pilot · Dustoff One, 4th Air Rescue', color: '#d3cbb4', bg: ['#2c444c', '#131c22'], voice: 360 },
  sand:    { name: 'Dr. Mirela Sand', role: 'Aurora engineer · defector', color: '#b9a8d0', bg: ['#3a3446', '#0e0f0d'], voice: 470 },
  brask:   { name: 'Cdr. Teo Brask', role: 'Skarnfjord task force · RNS Halvard', color: '#8fb8c9', bg: ['#2c3a4c', '#0e0f0d'], voice: 230 },
  // Act V
  juno:    { name: 'Lt. Mara "Juno" Vance', role: 'Kestrel Three · Kestrel Squadron', color: '#8fb8c9', bg: ['#2c444c', '#131c22'], voice: 560 },
  pip:     { name: 'Sub-Lt. Lev "Pip" Kasza', role: 'Kestrel Four · Kestrel Squadron', color: '#e3c24e', bg: ['#4c5433', '#131c22'], voice: 420 },
  // Juno and Pip before Kestrel: the flying school at Harrow, then Petrel squadron
  junoS:   { name: 'Lt. Mara "Juno" Vance', role: 'Chief instructor · Harrow Flying School', color: '#8fb8c9', bg: ['#3a4a40', '#131c22'], voice: 560 },
  pipC:    { name: 'Cadet Lev Kasza', role: 'Wren Four · Harrow Flying School', color: '#e3c24e', bg: ['#4c4a33', '#131c22'], voice: 420 },
  pipP:    { name: 'Sub-Lt. Lev "Pip" Kasza', role: 'Petrel Four · Petrel Squadron', color: '#e3c24e', bg: ['#3a4452', '#131c22'], voice: 420 },
  pipX:    { name: 'Sub-Lt. Lev "Pip" Kasza', role: 'Shrike conversion · Harrow Flying School', color: '#e3c24e', bg: ['#3a4452', '#131c22'], voice: 420 },
  petrel:  { name: 'Capt. Anton Rusk', role: 'Petrel Lead · Petrel Squadron', color: '#d3cbb4', bg: ['#2c3a4c', '#131c22'], voice: 250 },
  hammer:  { name: 'Maj. Oren Hale', role: 'Hammer Lead · 2nd Heavy Bomber Group', color: '#b0915f', bg: ['#4c3a2a', '#1b1d1a'], voice: 190 },
  saker:   { name: 'Capt. Adela Renz "Saker"', role: 'Falcon Wing · Directorate air force', color: '#e3c24e', bg: ['#3a1512', '#0e0f0d'], voice: 380 },
};

// ---------------------------------------------------------------------------
// Callouts: the stock lines anyone might say on any sortie (Bram on a crate
// of their ammunition, Tinker launching her pod). Each has a few wordings.
// So they don't turn up on every sortie, each one plays the first time it's
// ever triggered on this pilot file; after that, each sortie it has a
// one-in-three chance of being "on", and if it is, it plays once, the first
// time it's triggered. Warnings marked `always` (low armor, Tinker hit) play
// every time they're triggered, on every sortie. The file remembers which
// callouts it has heard (save.heard: key -> wording last used). The
// simulator rolls the same chance but doesn't count toward the file.
// None of them talk over the story: while a conversation is on the air
// (Game.talking) a callout keeps quiet and can come up the next time it's
// triggered; a warning waits its turn (and is dropped if, by then, it's no
// longer true: `still`), and a story line cuts any of them short.
// ---------------------------------------------------------------------------
const CALLOUT_CHANCE = 1 / 3;
const CALLOUTS = {
  // Bram
  // Harrow Control, when you call the air strike
  strike: { who: 'control', lines: [
    "Harrow to Kestrel One: bomber wing has your mark. They're rolling in behind you now.",
    "Bomber wing acknowledges, Kestrel. Four heavies, full racks, coming up behind you.",
    "Strike's inbound on your mark, Kestrel. Keep your nose clear of the box.",
  ] },
  ammo: { who: 'bram', lines: [
    "Ha! Their crates fit our racks. Tinker will swear it fell off a truck.",
    "Free ammunition, courtesy of the Directorate. Don't tell the quartermaster.",
    "Racks topped up from their own stores. I do love a generous enemy.",
    "That's their ammo in your racks now, Lead. Send it back to them.",
  ] },
  heat: { who: 'bram', lines: [
    "You've cooked the guns, Lead! Ease off and let them breathe.",
    "Barrels are glowing, Lead! Short bursts, I'm begging you.",
    "Guns are cooked! Give them a moment or you'll warp the lot.",
    "That's the heat cut-out, Lead. Feather the trigger. You're not watering a garden.",
  ] },
  smoke: { who: 'bram', always: true, still: G => G.player.alive && G.player.armor < G.player.maxArmor * 0.5, lines: [
    "You're trailing smoke, Lead! Don't you dare bend my airplane.",
    "That's smoke off your wing root, Lead. I only just patched that!",
    "She's hurt, Lead. Bring her home in one piece and I'll fix the rest.",
    "Your armor's going, Lead! Every hole you take, I'm the one riveting it shut.",
  ] },
  suppress: { who: 'bram', lines: [
    "Suppression's kicked in, Lead. It'll hold the fire down and seal what it can. Don't lean on it.",
    "Suppression's working, Lead. It'll patch the small stuff. Not the big stuff.",
    "Foam's flowing! That buys you a little armor back. Only a little.",
  ] },
  // Tinker
  pod: { who: 'tinker', lines: [
    "Pod is hot! Bram, I owe you a drink.",
    "Pod away! Two little presents inbound.",
    "Micro-pod firing! I'll pick off what I can, Lead.",
    "Pair away! I love this pod.",
  ] },
  flare: { who: 'tinker', lines: [
    "Flares! Got it off me.",
    "Popping flares! That missile's chasing sparks now.",
    "Flares out! Not today.",
    "Decoys away! That was close, Lead.",
  ] },
  emp: { who: 'tinker', lines: [
    "Whoa! Every gun out there just went dead for a second there. Make it count!",
    "Their guns just blinked out, Lead! Go, go!",
    "Nice pulse! They're deaf and blind for a moment. Hit them!",
    "Everything down there just went quiet. Don't waste it!",
  ] },
  rockets: { who: 'tinker', lines: [
    "Rocket artillery! They mark where they'll land, Lead. Get out of the red rings!",
    "Rocket trucks firing! Watch for the red rings, Lead!",
    "More rockets inbound! Stay out of the rings!",
    "That's a rocket battery laying on you, Lead. Keep moving!",
  ] },
  // a Hailstorm launcher's first salvo
  hail: { who: 'tinker', lines: [
    "Rockets! They burst wherever you were, Lead. Keep moving and they'll miss.",
    "Hailstorm launch! They're aimed at where you are, Lead. Don't be there.",
    "More Hailstorm rockets! Keep sliding and they'll pop behind you.",
    "Rocket pod's opened up on you, Lead! Keep jinking!",
  ] },
  wingHit: { who: 'tinker', always: true, still: G => !!G.wing && G.wing.state === 'form', lines: [
    "I'm hit! Still flying. They're putting missiles on me too, Lead!",
    "Took one! I'm okay, I'm okay. They've got missiles on me, Lead!",
    "Ow! That one rang my bell. Still with you, Lead!",
  ] },
  wingBad: { who: 'tinker', always: true, still: G => !!G.wing && G.wing.state === 'form', lines: [
    "I can't take many more of those, Lead! Watch the missiles for me!",
    "She's coming apart, Lead! Keep those missiles off me!",
    "I'm leaking everything, Lead! One more hit and I'm done!",
  ] },
  wingOut: { who: 'tinker', always: true, lines: [
    "That's it for me, Lead, she's shot to pieces! Breaking off for Harrow. Sorry!",
    "I've lost my hydraulics, Lead! Turning for home. Give them hell for me!",
    "She won't take any more, Lead! Breaking off for Harrow. Sorry!",
  ] },
};

// Tinker can't call anything out when she's down: Lifeline is her rescue,
// and in Iron Tide (where her jet can't just be battered out of the fight) a
// wing that isn't flying has been shot down.
function tinkerSilent(G) {
  const M = G.mission, w = G.wing;
  return !!M.noTinker || (!!M.tinkerShotDown && !!w && w.state !== 'form');
}

// Say a callout (see above), now or after `delay` seconds. True if it will.
function callout(key, delay = 0) {
  const G = Game, c = CALLOUTS[key];
  if (!c || G.state !== 'play' || (c.who === 'tinker' && tinkerSilent(G))) return false;
  const all = G.flags.callouts || (G.flags.callouts = {});
  let s = all[key];
  if (!s) {   // first trigger this sortie: is it on?
    const heard = Store.load().heard || {};
    const known = Object.prototype.hasOwnProperty.call(heard, key);
    s = all[key] = { on: !!c.always || !known || Math.random() < CALLOUT_CHANCE, said: false, last: known ? heard[key] : -1, first: !known };
  }
  if (!s.on || (s.said && !c.always)) return false;
  if (!c.always && G.talking()) return false;   // not over the story: maybe next time
  // the very first time, the first wording; after that any other than the last
  let i = 0;
  if (!s.first || s.heard) {
    i = Math.floor(Math.random() * c.lines.length);
    if (c.lines.length > 1 && i === s.last) i = (i + 1) % c.lines.length;
  }
  s.said = true;
  const say = () => {
    if (G.state !== 'play' || (c.who === 'tinker' && tinkerSilent(G))) { s.said = false; return; }
    if (!c.always && G.talking()) { s.said = false; return; }
    const m = G.say(c.who, c.lines[i], 'stock');
    if (!m) { s.said = false; return; }
    m.always = !!c.always;
    if (c.still) m.still = () => c.still(G);
    // it counts once it's on the air; if it never gets there it can come up again
    m.onPlay = () => {
      s.heard = true; s.last = i;
      if (!G.mission.virtual) { const f = Store.load(); f.heard = Object.assign(f.heard || {}, { [key]: i }); Store.save(f); }
    };
    m.onDrop = () => { if (!c.always) s.said = false; };
  };
  if (delay > 0) G.later(delay, say); else say();
  return true;
}

// Shared parts. Light comes from the upper left.
const PA = {
  body(g, col, rx = 27, ry = 18) { g.fillStyle = col; g.beginPath(); g.ellipse(32, 66, rx, ry, 0, Math.PI, TAU); g.fill(); },
  neck(g, skin, shade, x = 27, w = 10) {
    g.fillStyle = skin; g.fillRect(x, 37, w, 13);
    g.fillStyle = shade; g.fillRect(x, 40, w, 3); g.fillRect(x + w - 3, 37, 3, 13);
  },
  head(g, skin, shade, rx = 11, ry = 13) {
    g.fillStyle = skin;
    g.beginPath(); g.ellipse(32 - rx, 31, 2.2, 3.4, 0, 0, TAU); g.ellipse(32 + rx, 31, 2.2, 3.4, 0, 0, TAU); g.fill();
    g.fillStyle = shade;
    g.beginPath(); g.ellipse(32 + rx, 31.5, 1, 2, 0, 0, TAU); g.fill();
    g.fillStyle = skin;
    g.beginPath(); g.ellipse(32, 30, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = shade;
    g.beginPath(); g.ellipse(32 + rx * 0.5, 32, rx * 0.5, ry * 0.78, 0, -1.25, 1.55); g.fill();
    g.beginPath(); g.ellipse(32, 41, rx * 0.55, 2, 0, 0, Math.PI); g.fill();
  },
  // tilt > 0 brings the inner end of the brows down (stern); < 0 lifts it
  eyes(g, o, e) {
    const y = e.y || 30, gap = e.gap || 4.7;
    for (const s of [-1, 1]) {
      const x = 32 + s * gap;
      if (o.blink) {
        g.fillStyle = e.lash || '#1b1d1a'; g.fillRect(x - 1.9, y - 0.1, 3.8, 0.9);
      } else {
        g.fillStyle = e.white || '#d3cbb4'; g.beginPath(); g.ellipse(x, y, 2.05, 1.3, 0, 0, TAU); g.fill();
        g.fillStyle = e.iris || '#1b1d1a'; g.beginPath(); g.ellipse(x + 0.35, y + 0.1, 1, 1.2, 0, 0, TAU); g.fill();
        g.fillStyle = e.lash || '#1b1d1a'; g.fillRect(x - 2.1, y - 1.45, 4.2, 0.7);
        if (e.lid) { g.fillStyle = e.lid; g.fillRect(x - 2.1, y - 2.2, 4.2, 0.8); }
      }
      g.save(); g.translate(x, y - (e.browY || 3.2)); g.rotate(-s * (e.tilt || 0));
      g.fillStyle = e.brow || '#1b1d1a'; g.fillRect(-2.5, -(e.browH || 1.1) / 2, 5, e.browH || 1.1);
      g.restore();
    }
  },
  nose(g, shade, y = 30, w = 1) {
    g.fillStyle = shade;
    g.beginPath(); g.moveTo(32.4, y + 0.5); g.lineTo(33.6 + w, y + 5.6); g.lineTo(31.2 - w * 0.4, y + 6); g.closePath(); g.fill();
  },
  mouth(g, o, m) {
    const y = m.y || 38.4, w = m.w || 5;
    if (o.talk) {
      g.fillStyle = m.open || '#2a2018';
      g.beginPath(); g.ellipse(32, y + 0.5, w / 2 - 0.3, 1.5, 0, 0, TAU); g.fill();
      g.fillStyle = '#d3cbb4'; g.fillRect(30.6, y - 0.8, 2.8, 0.6);
    } else {
      const sm = m.smile || 0;
      g.strokeStyle = m.lip || '#7e2f1b'; g.lineWidth = 0.95; g.lineCap = 'round';
      g.beginPath(); g.moveTo(32 - w / 2, y - sm); g.quadraticCurveTo(32, y + sm * 1.3, 32 + w / 2, y - sm); g.stroke();
    }
  },
};

const PORTRAIT_ART = {
  // Major Varga: red peaked cap, grey-streaked hair in a bun, olive service
  // tunic with shoulder boards and a ribbon bar. Stern.
  varga(g, o) {
    const skin = '#c4976f', shade = '#977650', hair = '#3b2418';
    PA.body(g, '#4b5236', 28, 18);
    g.fillStyle = '#b0915f'; g.beginPath(); g.moveTo(26, 47); g.lineTo(32, 58); g.lineTo(38, 47); g.closePath(); g.fill();
    g.fillStyle = '#2a2018'; g.fillRect(31, 50, 2, 10); g.fillRect(30.5, 49, 3, 2);
    g.fillStyle = '#3d4329';
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(32 + s * 6, 47); g.lineTo(32 + s * 1.5, 60); g.lineTo(32 + s * 5, 64); g.lineTo(32 + s * 13, 64); g.closePath(); g.fill();
    }
    g.fillStyle = '#3a1612'; g.fillRect(9, 51, 11, 3); g.fillRect(44, 51, 11, 3);
    g.fillStyle = '#e3c24e'; g.fillRect(12, 51.5, 2, 2); g.fillRect(15.5, 51.5, 2, 2); g.fillRect(47, 51.5, 2, 2); g.fillRect(50.5, 51.5, 2, 2);
    [['#8e2b26', 40], ['#5d8aa0', 42.5], ['#e3c24e', 45]].forEach(([col, x]) => { g.fillStyle = col; g.fillRect(x, 57, 2.4, 2); });
    // hair behind the head and the bun at the nape
    g.fillStyle = hair;
    g.beginPath(); g.ellipse(32, 27, 13, 13, 0, Math.PI * 0.8, Math.PI * 2.2); g.fill();
    g.beginPath(); g.ellipse(44, 33, 3.4, 3.6, 0, 0, TAU); g.fill();
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade);
    PA.eyes(g, o, { tilt: 0.2, brow: hair, browH: 1.2 });
    PA.nose(g, shade);
    g.strokeStyle = shade; g.lineWidth = 0.6;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 3.4, 35); g.quadraticCurveTo(32 + s * 4.8, 37.5, 32 + s * 4, 40); g.stroke(); }
    PA.mouth(g, o, { lip: '#7e2f1b', smile: -0.35, w: 4.6 });
    // hair swept back under the cap, with a grey streak at the temple
    g.fillStyle = hair;
    g.beginPath(); g.moveTo(20.5, 30); g.quadraticCurveTo(20, 20, 27, 18.5); g.lineTo(24, 25); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(43.5, 30); g.quadraticCurveTo(44, 20, 37, 18.5); g.lineTo(40.5, 25); g.closePath(); g.fill();
    g.fillStyle = '#a09c8d';
    g.beginPath(); g.moveTo(21.2, 27); g.quadraticCurveTo(21, 21, 25.5, 19); g.lineTo(23.2, 23.5); g.closePath(); g.fill();
    // peaked cap
    g.fillStyle = '#6b1f1f'; g.beginPath(); g.ellipse(31, 16.5, 14.5, 5.8, -0.1, 0, TAU); g.fill();
    g.fillStyle = '#8e2b26'; g.beginPath(); g.ellipse(28, 14.6, 8, 2.4, -0.1, 0, TAU); g.fill();
    g.fillStyle = '#3a1612'; g.fillRect(19.5, 18, 25, 2.8);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.ellipse(32, 20.8, 11.5, 2.4, 0.04, 0, Math.PI); g.fill();
    g.fillStyle = '#e3c24e'; g.beginPath(); g.ellipse(31.5, 16.4, 2, 1.7, 0, 0, TAU); g.fill();
    g.fillStyle = '#c79a2e'; g.fillRect(24, 18.6, 15, 0.8);
  },

  // Tinker: flight suit, rust scarf, short twists, a radar headset (she's on
  // the scope until she has a jet again) and a plaster over her brow from
  // punching out over Greywater. Grinning.
  tinker(g, o) {
    const skin = '#6b4a30', shade = '#4f3b2a';
    PA.body(g, '#56603a', 27, 18);
    g.fillStyle = '#424f2e';
    g.beginPath(); g.moveTo(24, 47); g.lineTo(30, 52); g.lineTo(22, 55); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(40, 47); g.lineTo(34, 52); g.lineTo(42, 55); g.closePath(); g.fill();
    g.fillStyle = '#2a2018'; g.fillRect(31.5, 51, 1, 13);
    g.fillStyle = '#88867b'; g.fillRect(31, 52, 2, 2);
    // kestrel patch on the shoulder
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(15.5, 57, 3.6, 0, TAU); g.fill();
    g.fillStyle = '#e3c24e'; g.beginPath(); g.moveTo(12.8, 56.4); g.lineTo(15.5, 58); g.lineTo(18.2, 56.4); g.lineTo(15.5, 57.2); g.closePath(); g.fill();
    g.fillRect(15, 55, 1, 3.5);
    PA.neck(g, skin, shade);
    // scarf
    g.fillStyle = '#a3421f'; g.beginPath(); g.moveTo(34, 47); g.lineTo(40, 48); g.lineTo(38, 58); g.lineTo(35, 57); g.closePath(); g.fill();
    g.fillStyle = '#c75b26'; g.beginPath(); g.ellipse(32, 47.5, 9.5, 3.4, 0, 0, TAU); g.fill();
    g.fillStyle = '#e08236'; g.fillRect(25, 46, 8, 1);
    PA.head(g, skin, shade, 10.6, 12.8);
    PA.eyes(g, o, { tilt: -0.14, white: '#ebe2c8', brow: '#0e0f0d', browY: 3.5 });
    if (!o.blink) { g.fillStyle = '#0e0f0d'; g.fillRect(24.6, 28.2, 1.2, 0.8); g.fillRect(38.2, 28.2, 1.2, 0.8); }
    PA.nose(g, shade, 30, 1.4);
    PA.mouth(g, o, { lip: '#2a2018', smile: 0.85, w: 5.6, y: 38.2 });
    if (!o.talk) { g.fillStyle = '#d3cbb4'; g.fillRect(30.3, 38.1, 3.4, 0.6); }
    // short twists, gathered into a puff on top
    g.fillStyle = '#0e0f0d';
    g.beginPath(); g.arc(36.5, 10.5, 5, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(32, 22, 12.4, 8.8, 0, Math.PI * 0.92, Math.PI * 2.08); g.fill();
    for (const [x, y, r] of [[21.5, 24, 2.4], [24, 18.6, 2.6], [28.5, 15.6, 2.7], [33.5, 15, 2.8], [38.5, 16.4, 2.6], [42.3, 20.4, 2.4], [43, 25, 2]]) {
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.fillStyle = '#292b27';
    for (const [x, y] of [[24, 17.8], [28.6, 14.6], [33.4, 14], [38, 15.4]]) g.fillRect(x - 0.6, y - 0.6, 1.4, 1);
    // plaster across the brow
    g.save(); g.translate(37.6, 24.6); g.rotate(-0.4);
    g.fillStyle = '#d3cbb4'; g.fillRect(-4, -1.2, 8, 2.4);
    g.fillStyle = '#a09c8d'; g.fillRect(-1.2, -1.2, 2.4, 2.4);
    g.restore();
    // headset: band, cup over her right ear, boom mic
    g.strokeStyle = '#383a35'; g.lineWidth = 1.3;
    g.beginPath(); g.arc(32, 29, 13.2, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
    g.fillStyle = '#292b27'; g.beginPath(); g.roundRect(17.6, 26, 5, 9, 1.6); g.fill();
    g.fillStyle = '#494b44'; g.fillRect(18.4, 27, 1.2, 6);
    g.strokeStyle = '#292b27'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(20, 34.5); g.quadraticCurveTo(21, 40, 26.6, 39.6); g.stroke();
    g.fillStyle = '#383a35'; g.fillRect(26.4, 38.8, 2.2, 1.6);
    g.fillStyle = '#e3c24e'; g.fillRect(42.6, 34.2, 1.1, 1.1);
  },

  // Chief Bram: broad, bald, big grey beard, welding goggles pushed up,
  // faded overalls over a grey undershirt, a smear of grease.
  bram(g, o) {
    const skin = '#b88a66', shade = '#977650';
    PA.body(g, '#2c444c', 31, 19);
    g.fillStyle = '#88867b'; g.beginPath(); g.ellipse(32, 49, 10, 4.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#38545a'; g.fillRect(22, 54, 20, 12);
    g.fillStyle = '#2c444c';
    g.beginPath(); g.moveTo(15, 50); g.lineTo(20, 49); g.lineTo(25, 56); g.lineTo(21, 57); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(49, 50); g.lineTo(44, 49); g.lineTo(39, 56); g.lineTo(43, 57); g.closePath(); g.fill();
    g.fillStyle = '#c79a2e'; g.beginPath(); g.arc(23.5, 56.5, 1.2, 0, TAU); g.arc(40.5, 56.5, 1.2, 0, TAU); g.fill();
    g.fillStyle = '#8e2b26'; g.fillRect(36, 59, 3, 5);
    PA.neck(g, skin, shade, 25, 14);
    PA.head(g, skin, shade, 12, 13);
    // grey fringe above the ears
    g.fillStyle = '#88867b';
    g.beginPath(); g.ellipse(21, 27, 2.4, 4.6, 0.2, 0, TAU); g.ellipse(43, 27, 2.4, 4.6, -0.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(184,72,58,0.35)';
    g.beginPath(); g.ellipse(26, 34, 3, 2, 0, 0, TAU); g.ellipse(38, 34, 3, 2, 0, 0, TAU); g.fill();
    PA.eyes(g, o, { tilt: 0.06, brow: '#a09c8d', browH: 1.8, browY: 3.4, lid: shade, gap: 5 });
    g.fillStyle = shade; g.beginPath(); g.ellipse(32.6, 34, 2.8, 2.3, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(184,72,58,0.4)'; g.beginPath(); g.ellipse(32.2, 33.6, 2, 1.6, 0, 0, TAU); g.fill();
    // beard and moustache
    g.fillStyle = '#a09c8d';
    g.beginPath();
    g.moveTo(20.4, 31); g.quadraticCurveTo(20, 44, 26, 49); g.quadraticCurveTo(32, 53, 38, 49); g.quadraticCurveTo(44, 44, 43.6, 31);
    g.quadraticCurveTo(41, 37, 37, 37.5); g.lineTo(27, 37.5); g.quadraticCurveTo(23, 37, 20.4, 31); g.fill();
    g.fillStyle = '#88867b';
    for (const [x, y] of [[24, 43], [29, 47], [35, 47], [40, 43], [27, 41], [37, 41]]) g.fillRect(x, y, 1, 2);
    PA.mouth(g, o, { y: 39.6, w: 4.4, lip: '#3b2d21', open: '#1b1d1a' });
    g.fillStyle = '#b9b3a0'; g.beginPath(); g.ellipse(32, 37.4, 5.8, 1.9, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(41,43,39,0.55)'; g.beginPath(); g.ellipse(24.5, 36, 2, 1.1, -0.4, 0, TAU); g.fill();
    // goggles pushed up on the forehead
    g.fillStyle = '#292b27'; g.fillRect(20, 19.4, 24, 2.6);
    for (const x of [27, 37]) {
      g.fillStyle = '#5c5d55'; g.beginPath(); g.arc(x, 20.5, 3.5, 0, TAU); g.fill();
      g.fillStyle = '#4a6769'; g.beginPath(); g.arc(x, 20.5, 2.4, 0, TAU); g.fill();
      g.fillStyle = '#8fb8c9'; g.fillRect(x - 1.4, 19, 1.2, 1);
    }
  },

  // Harrow Control: round glasses, neat side-parted hair, a big headset,
  // khaki shirt and a dark tie.
  control(g, o) {
    const skin = '#b0835e', shade = '#8a6446';
    PA.body(g, '#977650', 26, 18);
    g.fillStyle = '#c4aa74';
    g.beginPath(); g.moveTo(25, 47); g.lineTo(31, 52); g.lineTo(27, 55); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(39, 47); g.lineTo(33, 52); g.lineTo(37, 55); g.closePath(); g.fill();
    g.fillStyle = '#5a2116'; g.fillRect(31, 51, 2, 13); g.fillRect(30.5, 50, 3, 2);
    g.fillStyle = '#7d5f3f'; g.fillRect(40, 56, 6, 4);
    g.fillStyle = '#c79a2e'; g.fillRect(12, 51, 6, 1.4);
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade, 10.8, 12.8);
    PA.eyes(g, o, { tilt: 0, brow: '#2a2018', white: '#d3cbb4' });
    PA.nose(g, shade);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: 0.15, w: 4.4 });
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 0.8;
    g.beginPath(); g.arc(27.3, 30, 3, 0, TAU); g.moveTo(39.7, 30); g.arc(36.7, 30, 3, 0, TAU); g.moveTo(30.3, 29.6); g.lineTo(33.7, 29.6); g.stroke();
    g.fillStyle = 'rgba(143,184,201,0.3)'; g.beginPath(); g.arc(27.3, 30, 2.6, 0, TAU); g.arc(36.7, 30, 2.6, 0, TAU); g.fill();
    g.fillStyle = '#ebe2c8'; g.fillRect(25.6, 28.4, 1.2, 0.8); g.fillRect(35, 28.4, 1.2, 0.8);
    g.fillStyle = '#2a2018';
    g.beginPath(); g.ellipse(32, 21.5, 11.6, 6.8, 0, Math.PI, TAU); g.fill();
    g.beginPath(); g.moveTo(20.6, 22); g.quadraticCurveTo(24, 16, 36, 17.5); g.quadraticCurveTo(30, 19, 27, 23.5); g.closePath(); g.fill();
    g.fillRect(20.6, 21, 2.6, 7); g.fillRect(40.8, 21, 2.6, 7);
    g.fillStyle = '#3b2d21'; g.fillRect(26, 16, 1, 4);
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 2;
    g.beginPath(); g.arc(32, 28, 13.8, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.fillStyle = '#292b27';
    g.beginPath(); g.roundRect(16.4, 25, 6, 10, 2); g.roundRect(41.6, 25, 6, 10, 2); g.fill();
    g.fillStyle = '#494b44'; g.fillRect(17.4, 26.5, 1.4, 7); g.fillRect(42.6, 26.5, 1.4, 7);
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(19.5, 34.5); g.quadraticCurveTo(21, 41.5, 28.4, 40.4); g.stroke();
    g.fillStyle = '#383a35'; g.fillRect(28, 39.6, 2.4, 1.8);
  },

  // Gyrfalcon: white scarf, flight helmet with the visor up and a red stripe,
  // oxygen mask hanging loose, a scar.
  ace(g, o) {
    const skin = '#c9a88a', shade = '#a0806a';
    PA.body(g, '#1b1d1a', 27, 18);
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade);
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.ellipse(32, 50, 12, 5, 0, 0, TAU); g.fill();
    g.fillRect(36, 50, 5, 10);
    PA.eyes(g, o, { tilt: 0.24, white: '#b9b3a0', iris: '#38545a', brow: '#2a2018', lid: shade, y: 30.5 });
    PA.nose(g, shade, 30.5);
    PA.mouth(g, o, { lip: '#664c34', smile: -0.2, w: 4.4 });
    g.fillStyle = '#2c2e29'; g.beginPath(); g.ellipse(32, 26, 14.5, 15, 0, Math.PI * 0.92, Math.PI * 2.08); g.fill();
    g.fillRect(17, 25, 5, 15); g.fillRect(42, 25, 5, 15);
    g.fillStyle = '#b8483a'; g.fillRect(30, 11, 4, 14);
    g.fillStyle = '#c79a2e'; g.beginPath(); g.ellipse(32, 15, 10, 3, 0, 0, TAU); g.fill();
    g.strokeStyle = '#8e2b26'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(38.5, 32); g.lineTo(41, 37.5); g.stroke();
    g.fillStyle = '#383a35'; g.beginPath(); g.roundRect(39, 36, 8, 7, 2); g.fill();
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(43, 43); g.quadraticCurveTo(46, 50, 41, 56); g.stroke();
  },

  // Captain Holm: a reservist old enough to have fought the last war. Steel
  // brodie helmet with a yellow recognition stripe, walrus moustache, mud on
  // his greatcoat, slate collar tabs.
  holm(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#5c5f4a', 29, 18);
    g.fillStyle = '#4c5433';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 4, 47); g.lineTo(32 + s * 12, 50); g.lineTo(32 + s * 9, 60); g.closePath(); g.fill(); }
    g.fillStyle = '#2c444c'; g.fillRect(22, 48, 5, 3); g.fillRect(37, 48, 5, 3);
    g.fillStyle = '#c79a2e'; g.fillRect(23.4, 48.8, 1.2, 1.2); g.fillRect(39.4, 48.8, 1.2, 1.2);
    g.fillStyle = '#664c34'; g.beginPath(); g.ellipse(18, 60, 5, 3, 0.3, 0, TAU); g.fill();
    g.fillStyle = '#7d5f3f'; g.fillRect(30.5, 53, 3, 3); g.fillRect(30.5, 59, 3, 3);
    PA.neck(g, skin, shade, 26, 12);
    PA.head(g, skin, shade, 11.4, 12.6);
    g.strokeStyle = shade; g.lineWidth = 0.6;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 6, 33); g.lineTo(32 + s * 8.5, 35); g.stroke(); }
    PA.eyes(g, o, { tilt: 0.12, brow: '#88867b', browH: 1.6, lid: shade, y: 30.5 });
    PA.nose(g, shade, 30.5, 1.6);
    PA.mouth(g, o, { y: 39.6, w: 4.4, lip: '#5a2116' });
    // walrus moustache
    g.fillStyle = '#a09c8d';
    g.beginPath(); g.moveTo(25.5, 39); g.quadraticCurveTo(28, 35.6, 32, 36.6); g.quadraticCurveTo(36, 35.6, 38.5, 39);
    g.quadraticCurveTo(35, 38.4, 32, 39); g.quadraticCurveTo(29, 38.4, 25.5, 39); g.fill();
    // chin strap
    g.strokeStyle = '#3b2d21'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(21.5, 26); g.quadraticCurveTo(23, 41, 32, 43.5); g.quadraticCurveTo(41, 41, 42.5, 26); g.stroke();
    // brodie helmet: a wide shallow dish with a stripe
    g.fillStyle = '#3e3f39'; g.beginPath(); g.ellipse(32, 22.5, 18.5, 4.4, -0.05, 0, TAU); g.fill();
    g.fillStyle = '#5c5f4a'; g.beginPath(); g.ellipse(32, 19.5, 12.5, 8, 0, Math.PI, TAU); g.fill();
    g.fillStyle = '#4c5433'; g.fillRect(19.5, 19, 25, 2.4);
    g.fillStyle = '#e3c24e'; g.fillRect(29.6, 11.8, 4.8, 9.4);
    g.fillStyle = '#76804c'; g.beginPath(); g.ellipse(27, 15, 4, 2, -0.3, 0, TAU); g.fill();
  },

  // Lieutenant Dunmore: paratrooper's padded helmet with goggles, a field
  // dressing on her cheek, smock collar, a jump-wing badge. Focused.
  sefa(g, o) {
    const skin = '#8a6446', shade = '#664c34';
    PA.body(g, '#5a4a33', 27, 18);
    g.fillStyle = '#4c5433';
    for (const [x, y, r] of [[18, 56, 4], [26, 61, 3.4], [44, 55, 3.6], [38, 62, 3]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    g.fillStyle = '#3b2d21'; g.fillRect(22, 47, 20, 3);
    g.fillStyle = '#88867b'; g.fillRect(41, 54, 8, 2.4); g.fillStyle = '#e3c24e'; g.fillRect(44, 53.4, 2, 3.6);
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade, 10.4, 12.6);
    PA.eyes(g, o, { tilt: 0.1, brow: '#1b1d1a', white: '#ebe2c8', browY: 3.3 });
    PA.nose(g, shade, 30, 1.1);
    PA.mouth(g, o, { lip: '#4f3b2a', smile: 0.1, w: 4.6 });
    g.fillStyle = '#d3cbb4'; g.fillRect(36.6, 33, 4, 3);
    g.fillStyle = '#a09c8d'; g.fillRect(37.6, 33.8, 2, 1.4);
    // padded jump helmet, ear flaps, chin cup
    g.fillStyle = '#3e3f39';
    g.beginPath(); g.ellipse(32, 23, 13.4, 11, 0, Math.PI * 0.94, Math.PI * 2.06); g.fill();
    g.fillRect(18.8, 22, 4.4, 13); g.fillRect(40.8, 22, 4.4, 13);
    g.fillStyle = '#4a4c46'; g.beginPath(); g.ellipse(27, 16, 5, 2.4, -0.3, 0, TAU); g.fill();
    g.strokeStyle = '#2a2018'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(21, 34.5); g.quadraticCurveTo(24, 42.5, 32, 43.8); g.quadraticCurveTo(40, 42.5, 43, 34.5); g.stroke();
    // goggles on the helmet brow
    g.fillStyle = '#1b1d1a'; g.fillRect(20, 18.2, 24, 2.2);
    for (const x of [27, 37]) {
      g.fillStyle = '#5c5d55'; g.beginPath(); g.arc(x, 19.4, 3.2, 0, TAU); g.fill();
      g.fillStyle = '#7b958c'; g.beginPath(); g.arc(x, 19.4, 2.1, 0, TAU); g.fill();
    }
  },

  // Captain Marrick: broad and weathered, a khaki side cap tipped over one
  // ear, stubble, a pencil behind the other ear and a coil of det cord over
  // his shoulder. Cheerful about it.
  marrick(g, o) {
    const skin = '#c48b6a', shade = '#9a6a4c';
    PA.body(g, '#6b5a40', 30, 18);
    g.fillStyle = '#4f3b2a';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 3, 47); g.lineTo(32 + s * 11, 49); g.lineTo(32 + s * 6, 58); g.closePath(); g.fill(); }
    g.fillStyle = shade; g.beginPath(); g.moveTo(28.5, 47); g.lineTo(32, 54); g.lineTo(35.5, 47); g.closePath(); g.fill();
    g.strokeStyle = '#c75b26'; g.lineWidth = 1.3;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(46, 53 + k * 1.3, 6, 3.4, 0.5, 0, TAU); g.stroke(); }
    g.fillStyle = '#2c444c'; g.fillRect(16, 50, 7, 3);
    g.fillStyle = '#e3c24e'; g.fillRect(17, 50.8, 1.4, 1.4); g.fillRect(19.8, 50.8, 1.4, 1.4);
    PA.neck(g, skin, shade, 25, 14);
    PA.head(g, skin, shade, 12.2, 12.6);
    g.fillStyle = 'rgba(59,45,33,0.45)';
    g.beginPath(); g.ellipse(32, 38, 9.6, 5.8, 0, 0, Math.PI); g.fill();
    PA.eyes(g, o, { tilt: -0.08, brow: '#3b2d21', browH: 1.5, y: 30.5 });
    PA.nose(g, shade, 30.5, 1.8);
    PA.mouth(g, o, { y: 39, w: 5.4, lip: '#5a2116', smile: 0.45 });
    g.fillStyle = '#d8b090'; g.fillRect(35, 40.6, 0.9, 3);
    // cropped hair at the sides, the cap over it
    g.fillStyle = '#3b2d21'; g.fillRect(19.8, 23, 2.6, 8); g.fillRect(41.6, 23, 2.6, 8);
    g.fillStyle = '#7d6a4c';
    g.beginPath(); g.moveTo(18.5, 22.5); g.quadraticCurveTo(30, 11, 45.5, 18.5); g.lineTo(44.5, 23); g.quadraticCurveTo(31, 18, 19.5, 25.5); g.closePath(); g.fill();
    g.fillStyle = '#5a4a33'; g.beginPath(); g.moveTo(19.5, 25.5); g.quadraticCurveTo(31, 18, 44.5, 23); g.lineTo(44.5, 21.4); g.quadraticCurveTo(31, 16.4, 19.2, 23.8); g.closePath(); g.fill();
    g.fillStyle = '#c79a2e'; g.fillRect(24, 19, 2.4, 2.4);
    // the pencil
    g.save(); g.translate(44.5, 26.5); g.rotate(-0.9);
    g.fillStyle = '#e3c24e'; g.fillRect(-4, -0.8, 8, 1.6); g.fillStyle = '#2a2018'; g.fillRect(4, -0.5, 1.4, 1);
    g.restore();
  },

  // Warrant Officer Pike, Dustoff One: a rescue pilot's helmet with the visor
  // down, a boom mic, a red cross on the helmet and a moustache under it.
  dustoff(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#4c5433', 27, 18);
    g.fillStyle = '#3d4329'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 5, 47); g.lineTo(32 + s * 13, 50); g.lineTo(32 + s * 8, 60); g.closePath(); g.fill(); }
    g.fillStyle = '#d3cbb4'; g.fillRect(14, 54, 7, 7); g.fillStyle = '#b8483a'; g.fillRect(16.6, 55, 1.8, 5); g.fillRect(15, 56.6, 5, 1.8);
    g.fillStyle = '#e3c24e'; g.fillRect(42, 53, 6, 2);
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade, 11, 12.8);
    PA.nose(g, shade, 31, 1.4);
    PA.mouth(g, o, { y: 39.4, w: 4.6, lip: '#5a2116', smile: 0.15 });
    g.fillStyle = '#3b2d21';
    g.beginPath(); g.moveTo(26.5, 38.6); g.quadraticCurveTo(29, 35.8, 32, 36.8); g.quadraticCurveTo(35, 35.8, 37.5, 38.6); g.quadraticCurveTo(32, 37.6, 26.5, 38.6); g.fill();
    // flight helmet, visor down
    g.fillStyle = '#5c5f4a'; g.beginPath(); g.ellipse(32, 25, 15, 15.5, 0, Math.PI * 0.9, Math.PI * 2.1); g.fill();
    g.fillRect(17, 24, 5, 15); g.fillRect(42, 24, 5, 15);
    g.fillStyle = '#4c5433'; g.beginPath(); g.ellipse(27, 15, 6, 3, -0.3, 0, TAU); g.fill();
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.moveTo(20, 24); g.quadraticCurveTo(32, 21, 44, 24); g.lineTo(43, 33); g.quadraticCurveTo(32, 35.5, 21, 33); g.closePath(); g.fill();
    g.fillStyle = '#5d8aa0'; g.beginPath(); g.moveTo(23, 25); g.lineTo(30, 24); g.lineTo(26, 32); g.lineTo(22.5, 31.5); g.closePath(); g.fill();
    g.fillStyle = 'rgba(235,233,224,0.5)'; g.fillRect(24, 25.5, 3, 1.2);
    g.fillStyle = '#d3cbb4'; g.fillRect(29, 12, 6, 6); g.fillStyle = '#b8483a'; g.fillRect(31.1, 12.8, 1.8, 4.4); g.fillRect(29.8, 14.1, 4.4, 1.8);
    // boom mic
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(43, 35); g.quadraticCurveTo(42, 40.5, 36.5, 40.5); g.stroke();
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.ellipse(36, 40.5, 1.8, 1.4, 0, 0, TAU); g.fill();
  },

  // Dr. Sand: a Directorate engineer. Ash-blonde hair pinned up, wire
  // spectacles, a black high-collared tunic with red piping under a grey
  // laboratory coat, and an identity tag on a lanyard. Tired, watchful.
  sand(g, o) {
    const skin = '#d2a986', shade = '#a8805e', hair = '#b9ad8a';
    PA.body(g, '#a09c8d', 27, 18);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.moveTo(25, 46); g.lineTo(32, 64); g.lineTo(39, 46); g.closePath(); g.fill();
    g.fillStyle = '#8e2b26'; g.fillRect(25.5, 46, 13, 1.2);
    g.fillStyle = '#88867b'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 7, 47); g.lineTo(32 + s * 3, 64); g.lineTo(32 + s * 9, 64); g.lineTo(32 + s * 13, 50); g.closePath(); g.fill(); }
    g.strokeStyle = '#2b2c26'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(29, 47); g.lineTo(34, 57); g.stroke();
    g.fillStyle = '#d3cbb4'; g.fillRect(33, 56, 6, 4); g.fillStyle = '#8e2b26'; g.fillRect(33, 56, 6, 1.2);
    // hair behind, pinned up
    g.fillStyle = hair; g.beginPath(); g.ellipse(32, 26, 12.5, 12.5, 0, Math.PI * 0.85, Math.PI * 2.15); g.fill();
    g.beginPath(); g.ellipse(32, 14, 6, 4, 0, 0, TAU); g.fill();
    PA.neck(g, skin, shade, 28, 8);
    // the collar
    g.fillStyle = '#1b1d1a'; g.fillRect(26, 43, 12, 5); g.fillStyle = '#8e2b26'; g.fillRect(26, 43, 12, 0.9);
    PA.head(g, skin, shade, 10.2, 12.8);
    PA.eyes(g, o, { tilt: 0.06, brow: '#88786a', white: '#ebe2c8', iris: '#38545a', lid: shade });
    PA.nose(g, shade, 30, 0.8);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: -0.15, w: 4.2 });
    g.fillStyle = 'rgba(80,50,40,0.25)'; for (const s of [-1, 1]) g.fillRect(32 + s * 4.7 - 2, 32, 4, 1);
    // wire spectacles
    g.strokeStyle = '#c79a2e'; g.lineWidth = 0.7;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 4.7, 30, 3, 2.4, 0, 0, TAU); g.stroke(); }
    g.beginPath(); g.moveTo(30.4, 29.6); g.lineTo(33.6, 29.6); g.stroke();
    // hair swept back over the forehead
    g.fillStyle = hair;
    g.beginPath(); g.moveTo(21.5, 29); g.quadraticCurveTo(21, 17, 32, 16.5); g.quadraticCurveTo(43, 17, 42.5, 29); g.quadraticCurveTo(40, 21, 32, 20.5); g.quadraticCurveTo(25, 21, 21.5, 29); g.fill();
    g.fillStyle = '#d8ccaa'; g.fillRect(27, 17.5, 6, 1);
  },

  // Commander Brask: a navy officer's peaked cap with a white top, a dark
  // reefer jacket with gold buttons, a short grey beard, weathered. Calm.
  brask(g, o) {
    const skin = '#c49a76', shade = '#94704f';
    PA.body(g, '#262c38', 28, 18);
    // shirt, tie and lapels
    g.fillStyle = '#ebe2c8'; g.beginPath(); g.moveTo(27, 46); g.lineTo(32, 58); g.lineTo(37, 46); g.closePath(); g.fill();
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.moveTo(31, 48); g.lineTo(32, 58); g.lineTo(33, 48); g.closePath(); g.fill();
    g.fillStyle = '#323a48'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 5, 46); g.lineTo(32 + s * 3, 60); g.lineTo(32 + s * 12, 52); g.closePath(); g.fill(); }
    // buttons and a ribbon bar
    g.fillStyle = '#c79a2e'; for (const y of [54, 60]) { g.fillRect(24, y, 1.6, 1.6); g.fillRect(38.4, y, 1.6, 1.6); }
    g.fillStyle = '#8e2b26'; g.fillRect(19.5, 51, 5, 1.4); g.fillStyle = '#5d8aa0'; g.fillRect(19.5, 52.4, 5, 1.4);
    PA.neck(g, skin, shade, 27, 10);
    g.fillStyle = '#ebe2c8'; g.fillRect(27, 43, 10, 3);
    PA.head(g, skin, shade, 11, 12.8);
    g.strokeStyle = shade; g.lineWidth = 0.5;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 7.5, 29); g.lineTo(32 + s * 9.5, 30.5); g.stroke(); }
    PA.eyes(g, o, { tilt: 0.04, brow: '#88867b', browH: 1.4, lid: shade, iris: '#38545a', y: 30.5 });
    PA.nose(g, shade, 30.5, 1.2);
    // a short grey beard and moustache
    g.fillStyle = '#a09c8d';
    g.beginPath(); g.moveTo(22, 32); g.quadraticCurveTo(22, 43, 32, 44.5); g.quadraticCurveTo(42, 43, 42, 32); g.quadraticCurveTo(39, 40, 32, 40.5); g.quadraticCurveTo(25, 40, 22, 32); g.fill();
    g.beginPath(); g.moveTo(27, 37.6); g.quadraticCurveTo(32, 35.6, 37, 37.6); g.quadraticCurveTo(32, 37.2, 27, 37.6); g.fill();
    PA.mouth(g, o, { y: 38.9, w: 4, lip: '#5a2116' });
    // the peaked cap
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.ellipse(32, 18.5, 15, 5.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#1b1d1a'; g.fillRect(20, 18.5, 24, 4.5);
    g.fillStyle = '#c79a2e'; g.beginPath(); g.ellipse(32, 20.6, 2.4, 2, 0, 0, TAU); g.fill();
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(32, 23.4, 11.5, 2.4, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#c79a2e'; g.fillRect(25, 22.8, 14, 0.8);
  },

  // Juno (Kestrel Three): chief instructor at the Harrow flying school for
  // most of the war. Olive flight helmet with the visor up, auburn hair
  // cropped short at the sides, a light-blue stripe on the helmet. Level,
  // unhurried. (o.school: the school's yellow wren patch, not Kestrel's.)
  juno(g, o) {
    const skin = '#c99a76', shade = '#9a7254', hair = '#7a3a22';
    PA.body(g, '#56603a', 27, 18);
    g.fillStyle = '#424f2e'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 8, 47); g.lineTo(32 + s * 2, 53); g.lineTo(32 + s * 10, 56); g.closePath(); g.fill(); }
    g.fillStyle = '#2a2018'; g.fillRect(31.5, 51, 1, 13);
    // kestrel patch (or the school's), and an instructor's bar under it
    g.fillStyle = o.school ? '#d9b13c' : '#1b1d1a'; g.beginPath(); g.arc(15.5, 57, 3.6, 0, TAU); g.fill();
    g.fillStyle = o.school ? '#1b1d1a' : '#8fb8c9'; g.beginPath(); g.moveTo(12.8, 56.4); g.lineTo(15.5, 58); g.lineTo(18.2, 56.4); g.lineTo(15.5, 57.2); g.closePath(); g.fill();
    g.fillStyle = '#c79a2e'; g.fillRect(12.5, 61.4, 6, 1.2);
    PA.neck(g, skin, shade);
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.ellipse(32, 47.4, 8.5, 2.6, 0, 0, TAU); g.fill();
    PA.head(g, skin, shade, 10.6, 12.8);
    PA.eyes(g, o, { tilt: 0.05, white: '#ebe2c8', iris: '#38545a', brow: hair, browH: 1.0, lid: shade });
    PA.nose(g, shade, 30, 0.9);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: 0.2, w: 4.4 });
    // cropped hair showing under the helmet rim
    g.fillStyle = hair;
    g.beginPath(); g.moveTo(21.4, 31); g.quadraticCurveTo(21, 24, 24, 21); g.lineTo(24.6, 27); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(42.6, 31); g.quadraticCurveTo(43, 24, 40, 21); g.lineTo(39.4, 27); g.closePath(); g.fill();
    // flight helmet, visor raised, element stripe
    g.fillStyle = '#5c5f4a'; g.beginPath(); g.ellipse(32, 23, 14, 12.6, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.fillRect(18.2, 22, 4, 12); g.fillRect(41.8, 22, 4, 12);
    g.fillStyle = '#8fb8c9'; g.fillRect(30.4, 10.6, 3.2, 11);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.ellipse(32, 17.2, 11.5, 3.4, 0, Math.PI, TAU); g.fill();
    g.fillStyle = '#2c444c'; g.fillRect(21.5, 16, 21, 2.2);
    g.fillStyle = 'rgba(235,233,224,0.45)'; g.fillRect(24, 16.4, 4, 0.9);
    g.fillStyle = '#383a35'; g.beginPath(); g.arc(19.6, 30, 2.2, 0, TAU); g.arc(44.4, 30, 2.2, 0, TAU); g.fill();
  },

  // Pip (Kestrel Four): the youngest pilot on the station. A leather flying
  // cap with goggles pushed up, fair hair escaping, freckles, a wide grin.
  // o.era: 'cadet' (a school flight suit and scarf, the school's patch) or
  // 'petrel' (his first squadron's patch); Kestrel's otherwise.
  pip(g, o) {
    const skin = '#dcae88', shade = '#b0845e', hair = '#d9b86a';
    PA.body(g, o.era === 'cadet' ? '#6c6e5d' : '#56603a', 27, 18);
    if (o.era === 'cadet') {
      // a cadet's white scarf, tucked in
      g.fillStyle = '#ebe2c8'; g.beginPath(); g.ellipse(32, 47.6, 10.5, 3.2, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(29, 49); g.lineTo(35, 49); g.lineTo(33.4, 58); g.lineTo(30.2, 57); g.closePath(); g.fill();
      g.strokeStyle = '#a09c8d'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(31, 50); g.lineTo(31.6, 57); g.stroke();
    } else {
      g.fillStyle = '#7a5434'; g.beginPath(); g.ellipse(32, 48.5, 13, 4.6, 0, 0, TAU); g.fill();   // sheepskin collar
      g.fillStyle = '#d3cbb4'; g.beginPath(); g.ellipse(32, 47.4, 11, 2.8, 0, 0, TAU); g.fill();
      g.fillStyle = '#2a2018'; g.fillRect(31.5, 51, 1, 13);
    }
    const patch = o.era === 'cadet' ? ['#d9b13c', '#1b1d1a'] : o.era === 'petrel' ? ['#2c3f4a', '#ebe2c8'] : ['#1b1d1a', '#e3c24e'];
    g.fillStyle = patch[0]; g.beginPath(); g.arc(48.5, 57, 3.6, 0, TAU); g.fill();
    g.fillStyle = patch[1]; g.beginPath(); g.moveTo(45.8, 56.4); g.lineTo(48.5, 58); g.lineTo(51.2, 56.4); g.lineTo(48.5, 57.2); g.closePath(); g.fill();
    PA.neck(g, skin, shade, 27.5, 9);
    PA.head(g, skin, shade, 10.4, 12.6);
    PA.eyes(g, o, { tilt: -0.18, white: '#ebe2c8', iris: '#5d8aa0', brow: '#a08048', browH: 1.0, browY: 3.6 });
    PA.nose(g, shade, 30.2, 0.8);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: 1.0, w: 5.8 });
    if (!o.talk) { g.fillStyle = '#ebe2c8'; g.fillRect(30, 38, 4, 0.7); }
    // freckles
    g.fillStyle = '#b0845e'; for (const [x, y] of [[26, 33], [27.6, 34.2], [25, 34.6], [38, 33], [36.4, 34.2], [39, 34.6]]) g.fillRect(x, y, 0.9, 0.9);
    // hair sticking out under the cap
    g.fillStyle = hair;
    for (const [x, y, r] of [[22, 26, 2.4], [24, 22.6, 2.2], [41.6, 25, 2.2], [26.6, 21, 2]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
    // leather cap with ear flaps
    g.fillStyle = '#6a4a2e'; g.beginPath(); g.ellipse(32, 23, 13.6, 12.2, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.fillRect(19, 22, 4.4, 15); g.fillRect(40.6, 22, 4.4, 15);
    g.fillStyle = '#7f5c3a'; g.beginPath(); g.ellipse(28, 14.6, 6, 2.6, -0.2, 0, TAU); g.fill();
    g.strokeStyle = '#3b2d21'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(32, 11); g.lineTo(32, 20); g.stroke();
    // goggles pushed up on the cap
    g.fillStyle = '#383a35'; g.fillRect(20.6, 17.4, 22.8, 2.4);
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 5, 18.4, 4.2, 3.2, 0, 0, TAU); fillStroke(g, '#5d8aa0', '#1b1d1a', 0.8); }
    g.fillStyle = 'rgba(235,233,224,0.6)'; g.fillRect(25.4, 16.8, 2, 1); g.fillRect(35.4, 16.8, 2, 1);
    // chin strap hanging loose
    g.strokeStyle = '#3b2d21'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(21, 36); g.quadraticCurveTo(22, 42, 25, 43); g.stroke();
  },

  // Hammer Lead: a bomber pilot. Leather helmet, goggles up, an oxygen mask
  // hanging off one side, sheepskin jacket, a heavy moustache. Unflappable.
  hammer(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#5c4330', 28, 18);
    g.fillStyle = '#d3cbb4'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 4, 46); g.lineTo(32 + s * 15, 49); g.lineTo(32 + s * 11, 60); g.lineTo(32 + s * 6, 56); g.closePath(); g.fill(); }
    g.fillStyle = '#2a2018'; g.fillRect(31, 52, 2, 12);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(16, 58, 3.6, 0, TAU); g.fill();
    g.fillStyle = '#d9b13c'; g.beginPath(); g.arc(16, 58, 1.8, 0, TAU); g.fill();
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade, 11.4, 13);
    PA.eyes(g, o, { tilt: 0.08, brow: '#3b2d21', browH: 1.5, lid: shade });
    PA.nose(g, shade, 30, 1.6);
    PA.mouth(g, o, { y: 39.2, w: 4.6, lip: '#5a2116' });
    g.fillStyle = '#3b2d21';
    g.beginPath(); g.moveTo(25, 38.4); g.quadraticCurveTo(28, 35, 32, 36.4); g.quadraticCurveTo(36, 35, 39, 38.4); g.quadraticCurveTo(35.5, 38.6, 32, 37.6); g.quadraticCurveTo(28.5, 38.6, 25, 38.4); g.fill();
    // leather helmet and flaps
    g.fillStyle = '#5c4330'; g.beginPath(); g.ellipse(32, 23, 14.2, 12.6, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
    g.fillRect(18.2, 22, 4.6, 16); g.fillRect(41.2, 22, 4.6, 16);
    g.fillStyle = '#6a4a2e'; g.beginPath(); g.ellipse(27, 14.6, 6, 2.6, -0.2, 0, TAU); g.fill();
    g.fillStyle = '#383a35'; g.fillRect(20.6, 17.2, 22.8, 2.4);
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(32 + s * 5, 18.2, 4, 3, 0, 0, TAU); fillStroke(g, '#2c3f4a', '#1b1d1a', 0.8); }
    // the oxygen mask, unclipped and hanging by his left cheek
    g.fillStyle = '#494b44'; g.beginPath(); g.roundRect(41, 33, 7, 8, 2); g.fill();
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(45, 41); g.quadraticCurveTo(48, 48, 44, 55); g.stroke();
  },

  // Saker: Falcon Wing, Gyrfalcon's second. Black helmet with a gold stripe,
  // visor up, a gold scarf, hard eyes. Formal on the radio.
  saker(g, o) {
    const skin = '#d2a986', shade = '#a8805e';
    PA.body(g, '#1b1d1a', 27, 18);
    g.fillStyle = '#2b2c26'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(32 + s * 6, 47); g.lineTo(32 + s * 2, 56); g.lineTo(32 + s * 12, 58); g.closePath(); g.fill(); }
    g.fillStyle = '#c79a2e'; g.beginPath(); g.moveTo(44, 53); g.lineTo(49, 55); g.lineTo(44, 57); g.closePath(); g.fill();   // the falcon flash
    PA.neck(g, skin, shade, 28, 8);
    g.fillStyle = '#d9b13c'; g.beginPath(); g.ellipse(32, 48, 10.5, 3.4, 0, 0, TAU); g.fill();
    g.fillRect(25, 48, 4, 9);
    PA.head(g, skin, shade, 10.2, 12.8);
    PA.eyes(g, o, { tilt: 0.22, white: '#d3cbb4', iris: '#5a2116', brow: '#2a2018', lid: shade, y: 30.4 });
    PA.nose(g, shade, 30.4, 0.8);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: -0.25, w: 4.2 });
    g.fillStyle = '#2c2e29'; g.beginPath(); g.ellipse(32, 25, 14.5, 14.6, 0, Math.PI * 0.92, Math.PI * 2.08); g.fill();
    g.fillRect(17.4, 24, 4.8, 15); g.fillRect(41.8, 24, 4.8, 15);
    g.fillStyle = '#c79a2e'; g.fillRect(30.2, 10.6, 3.6, 13);
    g.fillStyle = '#8e2b26'; g.beginPath(); g.ellipse(32, 14.6, 9.6, 2.8, 0, 0, TAU); g.fill();   // visor, raised
    g.fillStyle = '#383a35'; g.beginPath(); g.roundRect(39.4, 36, 7, 6.6, 2); g.fill();
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(43, 42.6); g.quadraticCurveTo(46, 50, 41, 56); g.stroke();
  },

  // Petrel Lead: visor down and mask on, the way he lives in the cockpit.
  // A white petrel on his helmet.
  petrel(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#4c5433', 28, 18);
    g.fillStyle = '#7a5434'; g.beginPath(); g.ellipse(32, 48.5, 13, 4.4, 0, 0, TAU); g.fill();
    g.fillStyle = '#2c3f4a'; g.beginPath(); g.arc(16, 57, 3.6, 0, TAU); g.fill();
    g.fillStyle = '#ebe2c8'; g.beginPath(); g.moveTo(13.3, 56.4); g.lineTo(16, 58); g.lineTo(18.7, 56.4); g.lineTo(16, 57.2); g.closePath(); g.fill();
    PA.neck(g, skin, shade);
    PA.head(g, skin, shade, 11.2, 13);
    // helmet, visor down
    g.fillStyle = '#5c5f4a'; g.beginPath(); g.ellipse(32, 24, 14.6, 13.4, 0, Math.PI * 0.92, Math.PI * 2.08); g.fill();
    g.fillRect(17.6, 23, 4.6, 13); g.fillRect(41.8, 23, 4.6, 13);
    g.fillStyle = '#ebe2c8'; g.beginPath(); g.moveTo(27, 14); g.lineTo(32, 17); g.lineTo(37, 14); g.lineTo(32, 15.6); g.closePath(); g.fill();
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.roundRect(21, 21.5, 22, 9.5, 3.5); g.fill();
    g.fillStyle = 'rgba(143,184,201,0.5)'; g.fillRect(24, 23, 6, 1.2);
    if (o.blink) { g.fillStyle = 'rgba(143,184,201,0.25)'; g.fillRect(31, 26, 8, 1); }
    // oxygen mask and hose
    g.fillStyle = '#494b44'; g.beginPath(); g.roundRect(26.5, 31, 11, 10, 3.5); g.fill();
    g.fillStyle = '#2a2b27'; g.beginPath(); g.arc(32, 38.4, o.talk ? 2.2 : 1.6, 0, TAU); g.fill();
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(32, 41); g.quadraticCurveTo(34, 50, 40, 56); g.stroke();
  },
  junoS(g, o) { PORTRAIT_ART.juno(g, Object.assign({}, o, { school: true })); },
  pipC(g, o) { PORTRAIT_ART.pip(g, Object.assign({}, o, { era: 'cadet' })); },
  pipP(g, o) { PORTRAIT_ART.pip(g, Object.assign({}, o, { era: 'petrel' })); },
  pipX(g, o) { PORTRAIT_ART.pip(g, Object.assign({}, o, { era: 'petrel' })); },

  // anonymous Directorate voice: gas mask
  enemy(g) {
    PA.body(g, '#262626', 27, 18);
    g.fillStyle = '#717068'; g.fillRect(27, 40, 10, 10);
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(32, 28, 13.5, 15, 0, 0, TAU); g.fill();
    g.fillStyle = '#ff4a3a'; g.beginPath(); g.ellipse(27, 28, 3.5, 2.5, 0, 0, TAU); g.ellipse(37, 28, 3.5, 2.5, 0, 0, TAU); g.fill();
    g.fillStyle = '#333'; g.beginPath(); g.arc(32, 37, 4, 0, TAU); g.fill();
  },
};

// opts: bg (default true) paints the speaker's backdrop; talk / blink pick a frame.
function drawPortrait(g, id, S, opts = {}) {
  const c = CAST[id];
  g.save();
  g.scale(S / 64, S / 64);
  if (opts.bg !== false) {
    const bg = g.createLinearGradient(0, 0, 0, 64);
    bg.addColorStop(0, c.bg[0]); bg.addColorStop(1, c.bg[1]);
    g.fillStyle = bg; g.fillRect(0, 0, 64, 64);
  }
  g.lineJoin = 'round';
  PORTRAIT_ART[id](g, opts);
  g.restore();
}

// Portraits: a 48px set for the hub and debrief, a 28px set for the HUD radio.
const PORTRAITS = {}, PORTRAITS_HUD = {};
function buildPortraits() {
  for (const id of Object.keys(CAST)) {
    for (const [set, S] of [[PORTRAITS, 48], [PORTRAITS_HUD, 28]]) {
      const c = document.createElement('canvas');
      c.width = c.height = S;
      const g = c.getContext('2d', { willReadFrequently: true });
      drawPortrait(g, id, S);
      pixelize(g, S, S, { dither: 14 });
      set[id] = c;
    }
  }
}

// Scene-sized busts on a transparent background, outlined, built on first use.
// frame: 'base' | 'talk' | 'blink'
const BIG_PORTRAIT = 200;
const bigPortraits = {};
function bigPortrait(id, frame = 'base') {
  const key = id + ':' + frame;
  if (!bigPortraits[key]) {
    const S = BIG_PORTRAIT, c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true });
    drawPortrait(g, id, S, { bg: false, talk: frame === 'talk', blink: frame === 'blink' });
    pixelize(g, S, S, { dither: 12, alpha: 120, outline: PC.ink });
    bigPortraits[key] = c;
  }
  return bigPortraits[key];
}
