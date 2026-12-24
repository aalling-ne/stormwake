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
    "Ha! Their crates fit our racks. Lock and load, Lead.",
    "Free ammunition, courtesy of the Directorate. Don't tell the accounting department.",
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
    "You're trailing smoke, Lead! Don't you dare break my airplane.",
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

// Shared parts. Light comes from the upper left. Everything is in a 64-unit
// square: the head is centred on 32,30, the chin is at 43 and the neck meets
// the collar near 48.
const PA = {
  // a closed path from [x, y] corners and [cx, cy, x, y] curves
  path(g, pts) { g.beginPath(); pts.forEach((p, i) => (i === 0 ? g.moveTo(p[0], p[1]) : p.length === 2 ? g.lineTo(p[0], p[1]) : g.quadraticCurveTo(p[0], p[1], p[2], p[3]))); g.closePath(); },
  shape(g, col, pts) { this.path(g, pts); g.fillStyle = col; g.fill(); },
  // the same shape on both sides; pts are [out from the middle, y]. The right side can be darker.
  pair(g, col, pts, right = col) {
    for (const s of [-1, 1]) this.shape(g, s < 0 ? col : right, pts.map(p => p.map((v, i) => (i % 2 ? v : 32 + s * v))));
  },
  stroke(g, col, w, pts) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i === 0 ? g.moveTo(p[0], p[1]) : p.length === 2 ? g.lineTo(p[0], p[1]) : g.quadraticCurveTo(p[0], p[1], p[2], p[3]))); g.stroke(); },
  // shoulders: a slope off the neck, round over the top of the arm
  body(g, col, rx = 27, ry = 18) {
    const y = 18 - ry, p = () => {
      g.beginPath(); g.moveTo(32 - rx, 66);
      g.bezierCurveTo(32 - rx + 0.2, 59.5 + y, 32 - rx * 0.92, 54.4 + y, 32 - rx * 0.66, 52 + y);
      g.bezierCurveTo(32 - rx * 0.5, 50.6 + y, 32 - 9.6, 49.8 + y, 32 - 6, 46.8 + y); g.lineTo(38, 46.8 + y);
      g.bezierCurveTo(32 + 9.6, 49.8 + y, 32 + rx * 0.5, 50.6 + y, 32 + rx * 0.66, 52 + y);
      g.bezierCurveTo(32 + rx * 0.92, 54.4 + y, 32 + rx - 0.2, 59.5 + y, 32 + rx, 66); g.closePath();
    };
    p(); g.fillStyle = col; g.fill();
    g.save(); p(); g.clip();
    // the far side falls into shade, and each sleeve has a seam
    g.fillStyle = 'rgba(14,15,13,0.2)'; g.beginPath(); g.moveTo(32 + rx * 0.62, 50); g.quadraticCurveTo(32 + rx * 0.44, 58, 32 + rx * 0.52, 67); g.lineTo(66, 67); g.lineTo(66, 50); g.fill();
    for (const s of [-1, 1]) this.stroke(g, 'rgba(14,15,13,0.38)', 0.7, [[32 + s * rx * 0.7, 55.5 + y], [32 + s * rx * 0.6, 60, 32 + s * rx * 0.62, 66]]);
    g.restore();
  },
  // hw: half the neck's width. Straight under the jaw, spreading into the
  // shoulders, with a soft dip where a collar would sit.
  neck(g, skin, shade, hw = 5) {
    const p = [[32 - hw, 34], [32 - hw, 42], [32 - hw - 0.2, 46.4, 32 - hw - 3.6, 48.4], [32, 54.4, 32 + hw + 3.6, 48.4], [32 + hw + 0.2, 46.4, 32 + hw, 42], [32 + hw, 34]];
    this.shape(g, skin, p);
    g.save(); this.path(g, p); g.clip();
    // the shadow of the jaw, curved with it, and the side turned from the light
    g.fillStyle = shade; g.beginPath(); g.ellipse(33, 38.6, hw + 2.6, 6.6, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(32 + hw * 0.42, 40); g.quadraticCurveTo(32 + hw * 0.5, 46, 32 + hw * 0.9, 52); g.lineTo(48, 52); g.lineTo(48, 40); g.fill();
    g.restore();
  },
  head(g, skin, shade, rx = 11, ry = 13) {
    g.fillStyle = skin;
    g.beginPath(); g.ellipse(32 - rx, 31, 2.2, 3.4, 0, 0, TAU); g.ellipse(32 + rx, 31, 2.2, 3.4, 0, 0, TAU); g.fill();
    g.fillStyle = shade;
    g.beginPath(); g.ellipse(32 + rx, 31.5, 1, 2, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(32 - rx - 0.2, 31.4, 0.7, 1.6, 0, 0, TAU); g.fill();
    g.fillStyle = skin;
    g.beginPath(); g.ellipse(32, 30, rx, ry, 0, 0, TAU); g.fill();
    g.fillStyle = shade;
    g.beginPath(); g.ellipse(32 + rx * 0.5, 32, rx * 0.5, ry * 0.78, 0, -1.25, 1.55); g.fill();
    // under the chin, curved with the jaw
    g.save(); g.beginPath(); g.ellipse(32, 30, rx, ry, 0, 0, TAU); g.clip();
    this.shape(g, shade, [[32 - rx, 28 + ry * 0.7], [32, 29.6 + ry * 1.08, 32 + rx, 28 + ry * 0.7], [32 + rx, 48], [32 - rx, 48]]); g.restore();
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
  // The only part that differs between a talking frame and a quiet one, so it
  // must leave the pen as it found it: whatever is drawn next has to match.
  mouth(g, o, m) {
    const y = m.y || 38.4, w = m.w || 5;
    g.save();
    if (o.talk) {
      g.fillStyle = m.open || '#2a2018';
      g.beginPath(); g.ellipse(32, y + 0.5, w / 2 - 0.3, 1.5, 0, 0, TAU); g.fill();
      g.fillStyle = '#d3cbb4'; g.fillRect(30.6, y - 0.8, 2.8, 0.6);
    } else {
      const sm = m.smile || 0;
      g.strokeStyle = m.lip || '#7e2f1b'; g.lineWidth = 0.95; g.lineCap = 'round';
      g.beginPath(); g.moveTo(32 - w / 2, y - sm); g.quadraticCurveTo(32, y + sm * 1.3, 32 + w / 2, y - sm); g.stroke();
    }
    g.restore();
  },
  // A flying helmet or leather cap in one piece: a dome, cheek flaps with round
  // corners and an arched opening for the face. rx: half width; top; cy: where
  // the dome meets the flaps; brow and inn: the opening; bot: the flaps' ends.
  helmet(g, col, k) {
    const { rx = 14, top = 10.5, cy = 24, brow = 25, inn = 9.8, bot = 35, rim = 'rgba(14,15,13,0.5)', hi = 'rgba(255,240,205,0.14)' } = k;
    const p = () => {
      g.beginPath(); g.moveTo(32 - rx, bot - 4); g.lineTo(32 - rx, cy); g.ellipse(32, cy, rx, cy - top, 0, Math.PI, TAU); g.lineTo(32 + rx, bot - 4);
      g.quadraticCurveTo(32 + rx - 0.2, bot, 32 + rx - 2.6, bot + 0.3); g.quadraticCurveTo(32 + inn, bot + 0.2, 32 + inn, bot - 2.4); g.lineTo(32 + inn, brow + 3.4);
      g.quadraticCurveTo(32 + inn - 0.1, brow, 32 + inn - 3.6, brow - 0.6); g.quadraticCurveTo(32, brow - 1.9, 32 - inn + 3.6, brow - 0.6); g.quadraticCurveTo(32 - inn + 0.1, brow, 32 - inn, brow + 3.4);
      g.lineTo(32 - inn, bot - 2.4); g.quadraticCurveTo(32 - inn, bot + 0.2, 32 - rx + 2.6, bot + 0.3); g.quadraticCurveTo(32 - rx + 0.2, bot, 32 - rx, bot - 4); g.closePath();
    };
    p(); g.fillStyle = col; g.fill();
    g.save(); p(); g.clip();
    g.fillStyle = 'rgba(14,15,13,0.24)'; g.beginPath(); g.moveTo(32 + rx * 0.3, top - 1); g.quadraticCurveTo(32 + rx * 0.86, top + (cy - top) * 0.6, 32 + rx * 0.76, bot + 2); g.lineTo(66, bot + 2); g.lineTo(66, top - 1); g.fill();
    g.fillStyle = hi; g.beginPath(); g.ellipse(32 - rx * 0.42, top + (cy - top) * 0.42, rx * 0.36, (cy - top) * 0.26, -0.5, 0, TAU); g.fill();
    // the padded edge round the face
    this.stroke(g, rim, 1.5, [[32 - inn, bot], [32 - inn, brow + 3.4], [32 - inn + 0.1, brow, 32 - inn + 3.6, brow - 0.6], [32, brow - 1.9, 32 + inn - 3.6, brow - 0.6], [32 + inn - 0.1, brow, 32 + inn, brow + 3.4], [32 + inn, bot]]);
    g.restore();
  },
  // a visor slid up over the dome: a tinted crescent with a glint
  visorUp(g, col, k) {
    const { w = 12.4, y = 21.4, h = 8.2, glint = 'rgba(255,246,214,0.5)' } = k || {};
    this.shape(g, '#1b1d1a', [[32 - w - 0.8, y + 0.6], [32 - w * 0.86, y - h - 0.6, 32, y - h - 0.7], [32 + w * 0.86, y - h - 0.6, 32 + w + 0.8, y + 0.6], [32, y - h * 0.42 + 0.9, 32 - w - 0.8, y + 0.6]]);
    this.shape(g, col, [[32 - w, y - 0.4], [32 - w * 0.8, y - h + 0.2, 32, y - h + 0.1], [32 + w * 0.8, y - h + 0.2, 32 + w, y - 0.4], [32, y - h * 0.5 + 0.1, 32 - w, y - 0.4]]);
    this.stroke(g, glint, 0.9, [[32 - w * 0.74, y - h * 0.42], [32 - w * 0.55, y - h * 0.78, 32 - w * 0.16, y - h * 0.84]]);
  },
  // goggles pushed up, on a strap that goes round the head
  goggles(g, k) {
    const { y = 18.4, w = 13, lens = '#5d8aa0', rx = 4.1, ry = 3.1, gap = 5, strap = '#292b27', frame = '#1b1d1a', drop = 3 } = k;
    this.stroke(g, strap, 2.3, [[32 - w, y + drop], [32 - w * 0.6, y - 0.4, 32, y - 0.4], [32 + w * 0.6, y - 0.4, 32 + w, y + drop]]);
    for (const s of [-1, 1]) {
      g.beginPath(); g.ellipse(32 + s * gap, y, rx + 0.7, ry + 0.7, 0, 0, TAU); g.fillStyle = frame; g.fill();
      g.beginPath(); g.ellipse(32 + s * gap, y, rx - 0.3, ry - 0.3, 0, 0, TAU); g.fillStyle = lens; g.fill();
      this.stroke(g, 'rgba(235,233,224,0.65)', 0.8, [[32 + s * gap - rx * 0.5, y - ry * 0.1], [32 + s * gap - rx * 0.4, y - ry * 0.55, 32 + s * gap, y - ry * 0.55]]);
    }
  },
  // an oxygen mask unclipped on one side, hanging by his or her left cheek
  maskHung(g, x = 43, y = 39) {
    this.shape(g, '#383a35', [[x - 3.6, y - 2.6], [x - 3, y - 4, x - 0.6, y - 3.9], [x + 3.4, y - 3.8, x + 3.8, y - 1.2], [x + 3.6, y + 2.6, x + 0.8, y + 3.6], [x - 2.6, y + 3.4, x - 3.6, y - 2.6]]);
    this.shape(g, '#5c5d55', [[x - 2.6, y - 2.4], [x - 1.6, y - 3.2, x + 0.6, y - 3], [x - 1.2, y - 1.6, x - 1.8, y + 0.8]]);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(x + 0.7, y + 0.6, 1.5, 0, TAU); g.fill();
  },
  hose(g, w, pts) { this.stroke(g, '#1b1d1a', w, pts); g.save(); g.setLineDash([0.5, 1.1]); g.lineCap = 'butt'; this.stroke(g, '#494b44', w * 0.7, pts); g.restore(); },
  // a round squadron patch with a bird on it
  patch(g, x, y, back, bird) {
    g.fillStyle = 'rgba(14,15,13,0.45)'; g.beginPath(); g.arc(x + 0.3, y + 0.4, 4, 0, TAU); g.fill();
    g.fillStyle = back; g.beginPath(); g.arc(x, y, 3.7, 0, TAU); g.fill();
    if (bird) this.shape(g, bird, [[x - 2.8, y - 0.9], [x - 0.9, y - 0.8, x, y + 0.6], [x + 0.9, y - 0.8, x + 2.8, y - 0.9], [x + 1.2, y + 0.2, x, y + 2], [x - 1.2, y + 0.2, x - 2.8, y - 0.9]]);
  },
  zip(g, y = 50.5) { this.stroke(g, '#1b1d1a', 1.1, [[32, y], [32, 66]]); g.fillStyle = '#88867b'; g.beginPath(); g.roundRect(31.2, y + 1, 1.7, 2.6, 0.6); g.fill(); },
};

const PORTRAIT_ART = {
  // Major Varga: red peaked cap, grey-streaked hair in a bun, olive service
  // tunic with shoulder boards and a ribbon bar. Stern.
  varga(g, o) {
    const skin = '#c4976f', shade = '#977650', hair = '#3b2418';
    PA.body(g, '#4b5236', 28, 18);
    // hair behind the head and the bun at the nape
    g.fillStyle = hair;
    g.beginPath(); g.ellipse(32, 27, 13, 13, 0, Math.PI * 0.8, Math.PI * 2.2); g.fill();
    g.beginPath(); g.ellipse(44, 33, 3.4, 3.6, 0, 0, TAU); g.fill();
    PA.neck(g, skin, shade);
    // shirt and tie in the opening of the tunic
    PA.shape(g, '#a09c8d', [[24.4, 46.6], [32, 52.6, 39.6, 46.6], [40, 52], [33, 66], [31, 66], [24, 52]]);
    PA.shape(g, '#2a2018', [[30.4, 50.4], [32, 49.8, 33.6, 50.4], [33.2, 53], [34.2, 66], [29.8, 66], [30.8, 53]]);
    PA.pair(g, '#d3cbb4', [[6.4, 44.2], [6, 47.6, 1, 50.6], [3.6, 54.4], [8.2, 48.8], [8.2, 46, 6.4, 44.2]], '#b9b3a0');
    PA.pair(g, '#3d4329', [[8, 47.2], [7.2, 52, 1, 63], [1, 66], [12, 66], [14.6, 57.4], [11.6, 56.2], [13.4, 53.2], [11, 50.2, 8, 47.2]], '#343a23');
    // shoulder boards, laid along the slope of the shoulder
    for (const s of [-1, 1]) {
      g.save(); g.translate(32 + s * 16.4, 52.4); g.rotate(s * 0.27);
      g.fillStyle = '#3a1612'; g.beginPath(); g.roundRect(-5.8, -1.7, 11.6, 3.4, 1.3); g.fill();
      g.fillStyle = '#e3c24e'; for (const x of [-2.6, 1.2]) { g.beginPath(); g.arc(x * s, 0, 1.05, 0, TAU); g.fill(); }
      g.restore();
    }
    [['#8e2b26', 46.2], ['#5d8aa0', 48.7], ['#e3c24e', 51.2]].forEach(([col, x]) => { g.fillStyle = col; g.fillRect(x, 58.6, 2.5, 2); });
    PA.head(g, skin, shade);
    PA.eyes(g, o, { tilt: 0.2, brow: hair, browH: 1.2 });
    PA.nose(g, shade);
    for (const s of [-1, 1]) PA.stroke(g, shade, 0.6, [[32 + s * 3.4, 35], [32 + s * 4.8, 37.5, 32 + s * 4, 40]]);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: -0.35, w: 4.6 });
    // hair swept back under the cap, with a grey streak at the temple
    g.fillStyle = hair;
    g.beginPath(); g.moveTo(20.5, 30); g.quadraticCurveTo(20, 20, 27, 18.5); g.lineTo(24, 25); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(43.5, 30); g.quadraticCurveTo(44, 20, 37, 18.5); g.lineTo(40.5, 25); g.closePath(); g.fill();
    g.fillStyle = '#a09c8d';
    g.beginPath(); g.moveTo(21.2, 27); g.quadraticCurveTo(21, 21, 25.5, 19); g.lineTo(23.2, 23.5); g.closePath(); g.fill();
    // peaked cap: a soft crown pulled to one side, the band curved round the head, the peak
    PA.shape(g, '#6b1f1f', [[20, 19.4], [14.6, 17.6, 17, 13.6], [20.4, 9.4, 29, 9.8], [42, 10, 46.2, 14.4], [47.6, 17.4, 43.8, 19], [32, 22, 20, 19.4]]);
    PA.shape(g, '#8e2b26', [[19, 15], [22, 11, 30, 11.4], [35, 11.6, 35.6, 13.4], [32, 15.8, 26, 15.6], [21, 16, 19, 15]]);
    PA.shape(g, '#3a1612', [[20, 17.6], [32, 20.6, 43.8, 17.4], [43.5, 21], [32, 24.4, 20.6, 21.2]]);
    PA.shape(g, '#1b1d1a', [[21.4, 20.8], [32, 23.6, 42.8, 20.6], [41.4, 24.4, 32.2, 24.9], [23, 24.6, 21.4, 20.8]]);
    PA.stroke(g, '#c79a2e', 0.9, [[22.6, 21], [32, 23.2, 41.6, 20.8]]);
    PA.stroke(g, '#5c5d55', 0.6, [[26, 23.7], [29, 24.2, 31, 24.1]]);
    g.fillStyle = '#e3c24e'; g.beginPath(); g.ellipse(31.8, 17.6, 1.9, 1.9, 0, 0, TAU); g.fill();
    PA.stroke(g, '#c79a2e', 0.8, [[28, 17], [31.8, 19.8, 35.6, 17]]);
  },

  // Tinker: flight suit, rust scarf, short twists, a radar headset (she's on
  // the scope until she has a jet again) and a plaster over her brow from
  // punching out over Greywater. Grinning.
  tinker(g, o) {
    const skin = '#6b4a30', shade = '#4f3b2a';
    PA.body(g, '#56603a', 27, 18);
    PA.pair(g, '#424f2e', [[7.6, 46.8], [9, 51, 3.6, 57.6], [1, 52.4], [6, 49, 7.6, 46.8]]);
    PA.zip(g, 52.5);
    PA.patch(g, 15.5, 58, '#1b1d1a', '#e3c24e');
    PA.neck(g, skin, shade);
    // scarf: a loop round the neck, one end hanging from the knot
    PA.shape(g, '#a3421f', [[34, 48.6], [38.6, 48.4, 40, 50], [40.6, 54, 38.6, 59.4], [37, 58.4], [35.8, 59], [35, 57.8], [34, 53, 34, 48.6]]);
    PA.stroke(g, '#7e2f1b', 0.6, [[36.6, 51], [37.4, 54, 36.8, 57.6]]);
    PA.shape(g, '#c75b26', [[23.4, 45.4], [22.2, 47.6, 24.4, 49.6], [32, 53.4, 39.8, 49.8], [42, 47.6, 40.4, 45.2], [32, 50, 23.4, 45.4]]);
    PA.stroke(g, '#e08236', 0.9, [[24.4, 47], [28, 49.4, 32, 49.7]]); PA.stroke(g, '#a3421f', 0.7, [[27, 50], [32, 51.8, 37.4, 50.2]]);
    g.fillStyle = '#c75b26'; g.beginPath(); g.ellipse(36.4, 49.8, 2.4, 1.9, 0.3, 0, TAU); g.fill();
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
    for (const [x, y, r] of [[21.5, 24, 2.4], [24, 18.6, 2.6], [28.5, 15.6, 2.7], [33.5, 15, 2.8], [38.5, 16.4, 2.6], [42.3, 20.4, 2.4], [43, 25, 2], [25.4, 23.6, 1.9], [29.6, 23.2, 1.9], [34, 23, 1.9], [38.4, 23.4, 1.9], [33.6, 7.4, 2], [39, 7.2, 2.1], [41, 10.6, 1.8]]) {
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.fillStyle = '#292b27';
    for (const [x, y] of [[24, 17.8], [28.6, 14.6], [33.4, 14], [38, 15.4], [35, 8], [38.4, 8.8]]) g.fillRect(x - 0.6, y - 0.6, 1.4, 1);
    // plaster across the brow
    g.save(); g.translate(37.6, 24.6); g.rotate(-0.4);
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.roundRect(-4, -1.2, 8, 2.4, 0.9); g.fill();
    g.fillStyle = '#a09c8d'; g.fillRect(-1.2, -1.2, 2.4, 2.4);
    g.restore();
    // headset: band, cup over her right ear, boom mic
    PA.stroke(g, '#1b1d1a', 1.9, [[19.4, 27.4], [19.2, 14.6, 32, 14.4], [44.4, 14.6, 44.8, 25.6]]);
    PA.stroke(g, '#494b44', 0.7, [[19.4, 25], [20.2, 15.4, 31, 14.4]]);
    g.fillStyle = '#292b27'; g.beginPath(); g.roundRect(17.2, 25.8, 5.6, 9.4, 2.6); g.fill();
    g.fillStyle = '#494b44'; g.beginPath(); g.roundRect(18.2, 27.4, 1.5, 6, 0.7); g.fill();
    PA.stroke(g, '#292b27', 1.1, [[20, 34.6], [20.8, 40, 26.6, 39.8]]);
    g.fillStyle = '#383a35'; g.beginPath(); g.ellipse(27.2, 39.7, 1.6, 1.1, 0, 0, TAU); g.fill();
    g.fillStyle = '#e3c24e'; g.fillRect(42.6, 34.2, 1.1, 1.1);
  },

  // Chief Bram: broad, bald, big grey beard, welding goggles pushed up,
  // faded overalls over a grey undershirt, a smear of grease.
  bram(g, o) {
    const skin = '#b88a66', shade = '#977650';
    PA.body(g, '#88867b', 31, 19);
    PA.neck(g, skin, shade, 7);
    PA.stroke(g, '#a09c8d', 1.4, [[21.6, 48.4], [32, 54.6, 42.4, 48.4]]);
    // overalls: a bib, straps over the shoulders, brass buttons
    PA.pair(g, '#2c444c', [[13, 49], [17.6, 50.6], [15.6, 55, 11.6, 58], [8.2, 57], [11.6, 53, 13, 49]], '#263b42');
    PA.shape(g, '#38545a', [[20.4, 57.4], [20.6, 55.4, 22.8, 55.2], [32, 57, 41.2, 55.2], [43.4, 55.4, 43.6, 57.4], [47, 66], [17, 66]]);
    PA.stroke(g, '#2c444c', 0.8, [[21.6, 57.4], [32, 59.2, 42.4, 57.4]]);
    PA.pair(g, '#2c444c', [[14, 59.6], [22, 62, 27, 66], [15, 66]], '#263b42');
    g.fillStyle = '#c79a2e'; for (const x of [22.6, 41.4]) { g.beginPath(); g.arc(x, 57.2, 1.4, 0, TAU); g.fill(); }
    g.fillStyle = '#8e2b26'; g.beginPath(); g.roundRect(35.4, 60.6, 4, 6, 0.8); g.fill(); g.fillStyle = '#b8483a'; g.fillRect(36, 61, 1, 4);
    PA.head(g, skin, shade, 12, 13);
    PA.stroke(g, '#d8b090', 1, [[25.6, 19.6], [28.4, 17.8, 31.4, 17.8]]);                                  // lamplight on a bald head
    // grey fringe above the ears
    g.fillStyle = '#88867b';
    g.beginPath(); g.ellipse(21, 27, 2.4, 4.6, 0.2, 0, TAU); g.ellipse(43, 27, 2.4, 4.6, -0.2, 0, TAU); g.fill();
    g.fillStyle = 'rgba(184,72,58,0.35)';
    g.beginPath(); g.ellipse(26, 34, 3, 2, 0, 0, TAU); g.ellipse(38, 34, 3, 2, 0, 0, TAU); g.fill();
    PA.eyes(g, o, { tilt: 0.06, brow: '#a09c8d', browH: 1.8, browY: 3.4, lid: shade, gap: 5 });
    g.fillStyle = shade; g.beginPath(); g.ellipse(32.6, 34, 2.8, 2.3, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(184,72,58,0.4)'; g.beginPath(); g.ellipse(32.2, 33.6, 2, 1.6, 0, 0, TAU); g.fill();
    // beard and moustache
    PA.shape(g, '#a09c8d', [[20.2, 30], [19.2, 38, 21.4, 43], [23, 47.6, 27, 49.6], [29, 52.2, 32, 52.4], [35.4, 52, 37.4, 49.4], [41.4, 47.4, 42.8, 43], [44.8, 38, 43.8, 30], [41.4, 37, 37, 37.5], [27, 37.5], [23, 37, 20.2, 30]]);
    PA.shape(g, '#88867b', [[43.8, 30], [44.8, 38, 42.8, 43], [41.4, 47.4, 37.4, 49.4], [35.4, 52, 32, 52.4], [38, 48, 39, 42], [41.6, 37, 43.8, 30]]);
    for (const [x, y, d] of [[23.4, 40, -0.4], [26.4, 44, -0.3], [30, 47, 0], [34, 47.6, 0.2], [27.8, 40.6, -0.3], [36.6, 41.4, 0.3]]) PA.stroke(g, '#717068', 0.7, [[x, y], [x + d, y + 2.4]]);
    PA.mouth(g, o, { y: 39.6, w: 4.4, lip: '#3b2d21', open: '#1b1d1a' });
    PA.shape(g, '#b9b3a0', [[25.4, 38.8], [27.6, 35, 32, 36.4], [36.4, 35, 38.6, 38.8], [35, 39.2, 32, 38.4], [29, 39.2, 25.4, 38.8]]);
    g.fillStyle = 'rgba(41,43,39,0.55)'; g.beginPath(); g.ellipse(24.5, 36, 2, 1.1, -0.4, 0, TAU); g.fill();
    PA.goggles(g, { y: 20.6, w: 10.6, lens: '#4a6769', rx: 3.5, ry: 3.4, frame: '#5c5d55', drop: 2.6 });
  },

  // Harrow Control: round glasses, neat side-parted hair, a big headset,
  // khaki shirt and a dark tie.
  control(g, o) {
    const skin = '#b0835e', shade = '#8a6446';
    PA.body(g, '#977650', 26, 18);
    PA.neck(g, skin, shade);
    // tie, then the collar folded over it
    PA.shape(g, '#5a2116', [[30.2, 50.6], [32, 49.8, 33.8, 50.6], [33.2, 53.2], [34.6, 66], [29.4, 66], [30.8, 53.2]]);
    PA.stroke(g, '#7e2f1b', 0.6, [[31.2, 54.4], [30.6, 64]]);
    PA.pair(g, '#c4aa74', [[6.2, 44.4], [6, 47.8, 1.2, 50.8], [4.8, 56], [9, 49.4], [8.4, 46.4, 6.2, 44.4]], '#a98f5e');
    PA.shape(g, '#7d5f3f', [[40.4, 57.6], [47.4, 57.6], [47.4, 62.6], [46.8, 63.6, 43.9, 64], [41, 63.6, 40.4, 62.6]]); PA.stroke(g, '#664c34', 0.7, [[40.4, 59.4], [43.9, 60.8, 47.4, 59.4]]);
    for (const s of [-1, 1]) { g.save(); g.translate(32 + s * 15.4, 52.2); g.rotate(s * 0.26); g.fillStyle = '#7d5f3f'; g.beginPath(); g.roundRect(-5, -1.3, 10, 2.6, 1.1); g.fill(); g.fillStyle = '#c79a2e'; g.fillRect(s * 2 - 0.6, -1.3, 1.2, 2.6); g.restore(); }
    PA.head(g, skin, shade, 10.8, 12.8);
    PA.eyes(g, o, { tilt: 0, brow: '#2a2018', white: '#d3cbb4' });
    PA.nose(g, shade);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: 0.15, w: 4.4 });
    g.strokeStyle = '#1b1d1a'; g.lineWidth = 0.8;
    g.beginPath(); g.arc(27.3, 30, 3, 0, TAU); g.moveTo(39.7, 30); g.arc(36.7, 30, 3, 0, TAU); g.moveTo(30.3, 29.6); g.lineTo(33.7, 29.6); g.stroke();
    g.fillStyle = 'rgba(143,184,201,0.3)'; g.beginPath(); g.arc(27.3, 30, 2.6, 0, TAU); g.arc(36.7, 30, 2.6, 0, TAU); g.fill();
    g.fillStyle = '#ebe2c8'; g.fillRect(25.6, 28.4, 1.2, 0.8); g.fillRect(35, 28.4, 1.2, 0.8);
    // hair, parted on his left, with sideburns that taper
    PA.shape(g, '#2a2018', [[20.4, 29.4], [19.6, 21, 23, 17.8], [27, 13.8, 33, 14.2], [41, 14.4, 43.4, 20], [44.6, 24, 43.6, 29.4], [42, 28.6, 41.8, 24.6], [40.4, 21.6, 36.6, 20.6], [30.6, 20.6, 27, 23.6], [24.4, 23.8, 22.6, 23.4], [22.2, 28.4, 20.4, 29.4]]);
    PA.stroke(g, '#4f3b2a', 0.9, [[24.6, 19.6], [28, 16.4, 33.6, 16.6]]); PA.stroke(g, '#4f3b2a', 0.7, [[27.6, 21.4], [31, 18.8, 36.4, 18.8]]);
    // headset
    PA.stroke(g, '#1b1d1a', 2.2, [[18.8, 27], [18.6, 13.4, 32, 13.2], [45.4, 13.4, 45.2, 27]]);
    PA.stroke(g, '#494b44', 0.7, [[19, 22.4], [20.4, 14.4, 30, 13.1]]);
    g.fillStyle = '#292b27';
    g.beginPath(); g.roundRect(16, 24.8, 6.4, 10.4, 2.8); g.roundRect(41.6, 24.8, 6.4, 10.4, 2.8); g.fill();
    g.fillStyle = '#494b44'; g.beginPath(); g.roundRect(17.2, 26.6, 1.6, 6.8, 0.8); g.roundRect(42.6, 26.6, 1.4, 6.8, 0.7); g.fill();
    PA.stroke(g, '#1b1d1a', 1.2, [[19.5, 34.5], [21, 41.5, 28.4, 40.6]]);
    g.fillStyle = '#383a35'; g.beginPath(); g.ellipse(29, 40.5, 1.7, 1.2, 0, 0, TAU); g.fill();
  },

  // Gyrfalcon: white scarf, flight helmet with the visor up and a red stripe,
  // oxygen mask hanging loose, a scar.
  ace(g, o) {
    const skin = '#c9a88a', shade = '#a0806a';
    PA.body(g, '#1b1d1a', 27, 18);
    PA.pair(g, '#2b2c26', [[12, 51], [15, 53.4], [11, 60, 9, 66], [5, 66], [10, 56, 12, 51]]);
    PA.neck(g, skin, shade);
    // white silk, folded over once
    PA.shape(g, '#b9b3a0', [[34.6, 50], [40.8, 49.6], [42.6, 56, 41, 62.8], [39.8, 61.8], [38.4, 63], [37, 61.8], [35.6, 62.4], [36.4, 56, 34.6, 50]]);
    PA.shape(g, '#d3cbb4', [[34, 49.6], [39.4, 49.6], [40.4, 55, 38.6, 61.2], [37, 60.6], [35.8, 61.4], [35.6, 55, 34, 49.6]]);
    PA.shape(g, '#d3cbb4', [[22.6, 44.6], [19.4, 47.6, 21.6, 50.8], [32, 56.4, 42.4, 50.8], [44.6, 47.4, 41.4, 44.4], [32, 50.6, 22.6, 44.6]]);
    PA.stroke(g, '#ebe2c8', 1, [[22, 47.4], [26, 50.8, 32, 51]]); PA.stroke(g, '#a09c8d', 0.7, [[23.4, 50], [32, 54, 41, 50]]); PA.stroke(g, '#a09c8d', 0.6, [[36.8, 52.6], [37.8, 56, 37, 60]]);
    PA.head(g, skin, shade);
    PA.eyes(g, o, { tilt: 0.24, white: '#b9b3a0', iris: '#38545a', brow: '#2a2018', lid: shade, y: 30.5 });
    PA.nose(g, shade, 30.5);
    PA.mouth(g, o, { lip: '#664c34', smile: -0.2, w: 4.4 });
    PA.stroke(g, '#8e2b26', 1.1, [[37.6, 32.2], [38.6, 35, 40.2, 37]]);
    PA.helmet(g, '#2c2e29', { rx: 14.6, top: 10.6, cy: 26, brow: 26.8, inn: 10, bot: 39.4 });
    PA.shape(g, '#b8483a', [[29.8, 24.4], [30, 10.8], [32, 10.3, 34, 10.8], [34.2, 24.4], [32, 24, 29.8, 24.4]]);
    PA.visorUp(g, '#c79a2e', { w: 12.2, y: 22, h: 8.6 });
    PA.maskHung(g, 43.4, 39.6);
    PA.hose(g, 1.7, [[44, 43], [46.4, 50, 41.6, 57]]);
  },

  // Captain Holm: a reservist old enough to have fought the last war. Steel
  // brodie helmet with a yellow recognition stripe, walrus moustache, mud on
  // his greatcoat, slate collar tabs.
  holm(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#5c5f4a', 29, 18);
    PA.neck(g, skin, shade, 5.8);
    PA.shape(g, '#494b38', [[24, 48], [32, 54, 40, 48], [35.4, 66], [28.6, 66]]);
    PA.stroke(g, '#3b3d2e', 0.8, [[33.6, 54], [33.8, 66]]);
    // greatcoat collar, turned down, with tabs
    PA.pair(g, '#4c5433', [[7.4, 43.8], [11, 47, 14, 52], [11.4, 60.6], [1.8, 52.6], [6.6, 49.4, 7.4, 43.8]], '#414829');
    PA.pair(g, '#2c444c', [[6.4, 49.8], [9.8, 48.8], [11.4, 52.4], [6.6, 53.6]]);
    g.fillStyle = '#c79a2e'; for (const s of [-1, 1]) { g.beginPath(); g.arc(32 + s * 8.6, 51.2, 0.9, 0, TAU); g.fill(); }
    g.fillStyle = '#7d5f3f'; for (const y of [57.4, 63]) { g.beginPath(); g.arc(31.4, y, 1.5, 0, TAU); g.fill(); }
    g.fillStyle = '#664c34'; g.beginPath(); g.ellipse(17.4, 60.4, 4.6, 2.6, 0.3, 0, TAU); g.ellipse(21.6, 62.6, 2.4, 1.4, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(13.4, 57.6, 0.9, 0, TAU); g.arc(47.6, 61, 1.3, 0, TAU); g.fill();
    PA.head(g, skin, shade, 11.4, 12.6);
    for (const s of [-1, 1]) PA.stroke(g, shade, 0.6, [[32 + s * 6, 33], [32 + s * 8.5, 35]]);
    PA.eyes(g, o, { tilt: 0.12, brow: '#88867b', browH: 1.6, lid: shade, y: 30.5 });
    PA.nose(g, shade, 30.5, 1.6);
    PA.mouth(g, o, { y: 39.6, w: 4.4, lip: '#5a2116' });
    // walrus moustache
    PA.shape(g, '#a09c8d', [[24.6, 39.8], [26.4, 35.4, 32, 36.6], [37.6, 35.4, 39.4, 39.8], [36, 39.6, 32, 38.8], [28, 39.6, 24.6, 39.8]]);
    PA.stroke(g, '#b9b3a0', 0.7, [[26.6, 38], [28.4, 36.8, 31.4, 37.2]]);
    // chin strap
    PA.stroke(g, '#3b2d21', 0.9, [[21.5, 26], [23, 41, 32, 43.5], [41, 41, 42.5, 26]]);
    // brodie helmet: a wide shallow dish with a stripe
    g.fillStyle = '#3e3f39'; g.beginPath(); g.ellipse(32, 22.5, 18.5, 4.4, -0.05, 0, TAU); g.fill();
    PA.stroke(g, '#5c5d55', 0.8, [[14.4, 22.6], [17, 19.6, 22, 19.2]]);
    PA.shape(g, '#5c5f4a', [[19.4, 21.4], [19, 11.4, 32, 11.2], [45, 11.2, 44.6, 20.6], [32, 24.4, 19.4, 21.4]]);
    g.save(); PA.path(g, [[19.4, 21.4], [19, 11.4, 32, 11.2], [45, 11.2, 44.6, 20.6], [32, 24.4, 19.4, 21.4]]); g.clip();
    PA.stroke(g, '#4c5433', 2.6, [[18, 20.4], [32, 23.6, 46, 19.6]]);
    g.fillStyle = 'rgba(14,15,13,0.2)'; g.beginPath(); g.ellipse(45, 18, 6, 10, 0, 0, TAU); g.fill();
    g.restore();
    PA.shape(g, '#e3c24e', [[29.6, 22.4], [29.8, 11.3], [32, 11.1, 34.2, 11.4], [34.5, 22.2], [32, 22.6, 29.6, 22.4]]);
    g.fillStyle = '#76804c'; g.beginPath(); g.ellipse(25.4, 15.4, 3, 1.7, -0.5, 0, TAU); g.fill();
  },

  // Lieutenant Dunmore: paratrooper's padded helmet with goggles, a field
  // dressing on her cheek, smock collar, a jump-wing badge. Focused.
  sefa(g, o) {
    const skin = '#8a6446', shade = '#664c34';
    PA.body(g, '#5a4a33', 27, 18);
    g.fillStyle = '#4c5433';
    for (const pts of [[[12, 55], [16, 51.6, 21, 53.6], [23, 57, 19, 59.4], [14, 60.4, 12, 55]], [[23, 61], [27, 57.6, 31, 60], [31, 65, 26, 65], [22, 65, 23, 61]], [[41, 60], [45, 56.6, 48.4, 60], [48, 65, 43, 64.4], [40, 63, 41, 60]]]) { PA.path(g, pts); g.fill(); }
    PA.neck(g, skin, shade);
    // smock collar, open at the throat
    PA.shape(g, '#2a2018', [[26, 48.4], [32, 53, 38, 48.4], [32.6, 60], [31.4, 60]]);
    PA.pair(g, '#3b2d21', [[6.4, 43.6], [10.4, 45.6, 12.4, 50], [8, 56.4], [0.6, 53.4], [5.4, 49.6, 6.4, 43.6]], '#32261c');
    PA.stroke(g, '#5a4a33', 0.7, [[21, 49.6], [24, 53, 25, 54.8]]);
    PA.shape(g, '#88867b', [[40.6, 55.8], [44, 56.2, 45.6, 57.4], [47.2, 56.2, 50.6, 55.8], [49.6, 58.4, 46.4, 58.6], [44.8, 58.6], [41.6, 58.4, 40.6, 55.8]]); g.fillStyle = '#e3c24e'; g.beginPath(); g.ellipse(45.6, 57.2, 1, 1.7, 0, 0, TAU); g.fill();
    PA.head(g, skin, shade, 10.4, 12.6);
    PA.eyes(g, o, { tilt: 0.1, brow: '#1b1d1a', white: '#ebe2c8', browY: 3.3 });
    PA.nose(g, shade, 30, 1.1);
    PA.mouth(g, o, { lip: '#4f3b2a', smile: 0.1, w: 4.6 });
    g.save(); g.translate(38.4, 34.6); g.rotate(-0.12); g.fillStyle = '#d3cbb4'; g.beginPath(); g.roundRect(-2.2, -1.7, 4.4, 3.4, 0.7); g.fill(); g.fillStyle = '#a09c8d'; g.fillRect(-1, -0.8, 2, 1.6); g.restore();
    // padded jump helmet, ear flaps, chin cup
    PA.stroke(g, '#2a2018', 1, [[21, 34.5], [24, 42.5, 32, 43.8], [40, 42.5, 43, 34.5]]);
    PA.helmet(g, '#3e3f39', { rx: 13.6, top: 11.8, cy: 23, brow: 25.4, inn: 9.4, bot: 35.4 });
    for (const x of [-7, 7]) PA.stroke(g, 'rgba(14,15,13,0.35)', 0.7, [[32 + x * 0.5, 12.4], [32 + x, 15, 32 + x * 1.25, 23]]);     // padded ribs
    PA.goggles(g, { y: 19.2, w: 12.8, lens: '#7b958c', rx: 3.7, ry: 3 });
  },

  // Captain Marrick: broad and weathered, a khaki side cap tipped over one
  // ear, stubble, a pencil behind the other ear and a coil of det cord over
  // his shoulder. Cheerful about it.
  marrick(g, o) {
    const skin = '#c48b6a', shade = '#9a6a4c';
    PA.body(g, '#6b5a40', 30, 18);
    PA.neck(g, skin, shade, 6.8);
    PA.shape(g, shade, [[29, 50.8], [32, 52, 35, 50.8], [32.4, 57.4], [31.6, 57.4]]);
    PA.stroke(g, '#4f3b2a', 0.9, [[32, 57], [32.2, 66]]);
    PA.pair(g, '#57442f', [[8.4, 45], [11.8, 47.4, 13, 52], [7.4, 59.6], [0.8, 56], [6.6, 51, 8.4, 45]], '#4a3927');
    for (let k = 0; k < 3; k++) { g.strokeStyle = k === 1 ? '#a3421f' : '#c75b26'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(48.4, 55 + k * 1.5, 6, 3.6, 0.42, 0, TAU); g.stroke(); }
    g.save(); g.translate(14.8, 53.8); g.rotate(-0.3); g.fillStyle = '#2c444c'; g.beginPath(); g.roundRect(-4, -1.5, 8, 3, 1.1); g.fill(); g.fillStyle = '#e3c24e'; for (const x of [-1.8, 1.4]) { g.beginPath(); g.arc(x, 0, 0.85, 0, TAU); g.fill(); } g.restore();
    PA.head(g, skin, shade, 12.2, 12.6);
    // stubble along the jaw
    PA.shape(g, 'rgba(59,45,33,0.42)', [[20.8, 33], [21.6, 42.4, 32, 42.7], [42.4, 42.4, 43.2, 33], [41.4, 37.4, 37.6, 37.4], [32, 35.6, 26.4, 37.4], [22.6, 37.4, 20.8, 33]]);
    PA.eyes(g, o, { tilt: -0.08, brow: '#3b2d21', browH: 1.5, y: 30.5 });
    PA.nose(g, shade, 30.5, 1.8);
    PA.mouth(g, o, { y: 39, w: 5.4, lip: '#5a2116', smile: 0.45 });
    PA.stroke(g, '#d8b090', 0.8, [[35.6, 40], [36.2, 41.8]]);
    // cropped hair at the sides, the cap over it
    PA.shape(g, '#3b2d21', [[19.6, 22], [23.4, 22], [22.6, 26, 22.4, 30.6], [20.4, 30.6, 19.8, 28.6], [19, 25, 19.6, 22]]);
    PA.shape(g, '#3b2d21', [[44.4, 21], [40.6, 21], [41.4, 26, 41.6, 30.6], [43.6, 30.6, 44.2, 28.6], [45, 25, 44.4, 21]]);
    PA.shape(g, '#7d6a4c', [[18.3, 23], [21, 14.6, 30, 12.8], [39, 11.4, 45.8, 17.6], [46, 21, 44.7, 23.2], [31, 18, 19.4, 25.7], [18, 25, 18.3, 23]]);
    PA.shape(g, '#5a4a33', [[19.4, 25.7], [31, 18, 44.7, 23.2], [45.3, 21.6], [31, 15.6, 18.6, 23.6], [18.4, 25, 19.4, 25.7]]);
    PA.stroke(g, '#94805e', 0.8, [[21.6, 19], [25, 15.4, 31, 14.6]]);
    g.fillStyle = '#c79a2e'; g.beginPath(); g.arc(25, 19.8, 1.5, 0, TAU); g.fill();
    // the pencil
    g.save(); g.translate(44.5, 26.5); g.rotate(-0.9);
    g.fillStyle = '#e3c24e'; g.fillRect(-4, -0.8, 8, 1.6); PA.shape(g, '#d8b090', [[4, -0.8], [5.8, 0], [4, 0.8]]); g.fillStyle = '#2a2018'; g.fillRect(5, -0.35, 0.9, 0.7);
    g.restore();
  },

  // Warrant Officer Pike, Dustoff One: a rescue pilot's helmet with the visor
  // down, a boom mic, a red cross on the helmet and a moustache under it.
  dustoff(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#4c5433', 27, 18);
    PA.neck(g, skin, shade);
    PA.pair(g, '#3d4329', [[7, 45.4], [11, 48, 12.8, 52], [8, 58.6], [0.8, 54.4], [6, 50, 7, 45.4]], '#343a23');
    PA.zip(g, 54);
    g.save(); g.translate(15.6, 58.6); g.rotate(-0.1); g.fillStyle = '#d3cbb4'; g.beginPath(); g.roundRect(-3.7, -3.6, 7.4, 7.2, 1.2); g.fill(); g.fillStyle = '#b8483a'; g.fillRect(-0.95, -2.7, 1.9, 5.4); g.fillRect(-2.7, -0.95, 5.4, 1.9); g.restore();
    g.fillStyle = '#e3c24e'; g.beginPath(); g.roundRect(44, 58, 6, 1.8, 0.8); g.fill();
    PA.head(g, skin, shade, 11, 12.8);
    PA.nose(g, shade, 31, 1.4);
    PA.mouth(g, o, { y: 39.6, w: 4.6, lip: '#5a2116', smile: 0.15 });
    PA.shape(g, '#3b2d21', [[26, 39.2], [28.4, 35.8, 32, 36.9], [35.6, 35.8, 38, 39.2], [34.6, 38.9, 32, 38.2], [29.4, 38.9, 26, 39.2]]);
    // flight helmet, visor down
    PA.helmet(g, '#5c5f4a', { rx: 15, top: 9.5, cy: 25, brow: 26, inn: 10.2, bot: 38.8 });
    PA.shape(g, '#1b1d1a', [[20, 24.4], [21, 22.4, 24, 22], [32, 20.6, 40, 22], [43, 22.4, 44, 24.4], [43.8, 31, 41, 33.4], [32, 35.6, 23, 33.4], [20.2, 31, 20, 24.4]]);
    PA.shape(g, '#5d8aa0', [[22.4, 25.4], [25.4, 23.6, 30, 23.4], [27.6, 28, 26, 32.6], [22.8, 32, 22.4, 25.4]]);
    PA.stroke(g, 'rgba(235,233,224,0.6)', 0.9, [[23.8, 26], [25.4, 24.9, 27.6, 24.7]]);
    g.fillStyle = '#d3cbb4'; g.beginPath(); g.roundRect(28.8, 12, 6.4, 6.4, 1.2); g.fill(); g.fillStyle = '#b8483a'; g.fillRect(31.1, 12.9, 1.8, 4.6); g.fillRect(29.7, 14.3, 4.6, 1.8);
    // boom mic
    PA.stroke(g, '#1b1d1a', 1.3, [[43.6, 35.6], [42.4, 40.8, 37, 40.9]]);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.ellipse(36.4, 40.9, 1.9, 1.4, 0, 0, TAU); g.fill();
  },

  // Dr. Sand: a Directorate engineer. Ash-blonde hair pinned up, wire
  // spectacles, a black high-collared tunic with red piping under a grey
  // laboratory coat, and an identity tag on a lanyard. Tired, watchful.
  sand(g, o) {
    const skin = '#d2a986', shade = '#a8805e', hair = '#b9ad8a';
    PA.body(g, '#a09c8d', 27, 18);
    // hair behind, pinned up
    g.fillStyle = hair; g.beginPath(); g.ellipse(32, 26, 12.5, 12.5, 0, Math.PI * 0.85, Math.PI * 2.15); g.fill();
    g.beginPath(); g.ellipse(32, 14, 6, 4, 0, 0, TAU); g.fill();
    PA.stroke(g, '#99906f', 0.8, [[27.4, 13.6], [31, 11.4, 35.6, 12.6]]);
    PA.neck(g, skin, shade, 4.2);
    // tunic front and a high collar standing round the neck
    PA.shape(g, '#1b1d1a', [[25, 48], [32, 51, 39, 48], [40.6, 51], [33.4, 66], [30.6, 66], [23.4, 51]]);
    PA.shape(g, '#242622', [[25.8, 43], [32, 47.4, 38.2, 43], [39.6, 49.8], [32, 54, 24.4, 49.8]]);
    PA.stroke(g, '#8e2b26', 1, [[25.8, 43.4], [32, 47.8, 38.2, 43.4]]); PA.stroke(g, '#8e2b26', 0.7, [[32.4, 46.6], [32.6, 66]]);
    PA.pair(g, '#88867b', [[7.6, 47], [8.8, 50, 2.4, 66], [10, 66], [15, 55.4], [11.4, 54.2], [13, 51], [9.6, 49, 7.6, 47]], '#7a786d');
    PA.stroke(g, '#2b2c26', 0.6, [[27.4, 50], [29, 56, 34.6, 58.6]]);
    g.save(); g.translate(36, 60.4); g.rotate(0.08); g.fillStyle = '#d3cbb4'; g.beginPath(); g.roundRect(-3.2, -2, 6.4, 4.6, 0.7); g.fill(); g.fillStyle = '#8e2b26'; g.fillRect(-3.2, -2, 6.4, 1.4); g.fillStyle = '#717068'; g.fillRect(-2.2, 0.6, 3.6, 0.7); g.restore();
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
    PA.stroke(g, '#d8ccaa', 0.9, [[25, 20], [28, 17.8, 32.6, 17.8]]); PA.stroke(g, '#99906f', 0.6, [[35, 18.4], [39, 19.4, 40.6, 23]]);
  },

  // Commander Brask: a navy officer's peaked cap with a white top, a dark
  // reefer jacket with gold buttons, a short grey beard, weathered. Calm.
  brask(g, o) {
    const skin = '#c49a76', shade = '#94704f';
    PA.body(g, '#262c38', 28, 18);
    PA.neck(g, skin, shade);
    // shirt, tie, stiff collar and lapels
    PA.shape(g, '#d3cbb4', [[24.6, 47.4], [32, 52, 39.4, 47.4], [38.6, 52], [32.8, 64], [31.2, 64], [25.4, 52]]);
    PA.shape(g, '#1b1d1a', [[30.2, 50.6], [32, 49.8, 33.8, 50.6], [33.2, 53.2], [33.8, 64], [30.2, 64], [30.8, 53.2]]);
    PA.pair(g, '#ebe2c8', [[6.2, 43.4], [6, 47.2, 0.8, 50.4], [3.6, 54.4], [8.2, 48.6], [8, 45.4, 6.2, 43.4]], '#c9c1aa');
    PA.pair(g, '#323a48', [[8, 47], [7.4, 52, 1.6, 61], [2.6, 66], [8, 66], [15.4, 55.6], [12, 54.6], [13.4, 51.8], [10.6, 49.6, 8, 47]], '#2b323f');
    // buttons and a ribbon bar
    g.fillStyle = '#c79a2e'; for (const x of [21, 43]) { g.beginPath(); g.arc(x, 62.4, 1.4, 0, TAU); g.fill(); }
    g.save(); g.translate(48.4, 58.8); g.rotate(0.05); [['#8e2b26', -3.6], ['#5d8aa0', -1.2], ['#c79a2e', 1.2]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x, -1, 2.4, 2); }); g.restore();
    PA.head(g, skin, shade, 11, 12.8);
    for (const s of [-1, 1]) PA.stroke(g, shade, 0.5, [[32 + s * 7.5, 29], [32 + s * 9.5, 30.5]]);
    PA.eyes(g, o, { tilt: 0.04, brow: '#88867b', browH: 1.4, lid: shade, iris: '#38545a', y: 30.5 });
    PA.nose(g, shade, 30.5, 1.2);
    // a short grey beard and moustache
    PA.shape(g, '#a09c8d', [[21, 30], [20.8, 42, 32, 44.6], [43.2, 42, 43, 30], [41.4, 36, 38, 37], [36, 41.6, 32, 41.6], [28, 41.6, 26, 37], [22.6, 36, 21, 30]]);
    PA.shape(g, '#88867b', [[43, 30], [43.2, 42, 32, 44.6], [38.6, 41.4, 39.6, 36.6], [42, 34.6, 43, 30]]);
    PA.shape(g, '#a09c8d', [[25.8, 38.4], [28.4, 35.4, 32, 36.4], [35.6, 35.4, 38.2, 38.4], [35, 38.2, 32, 37.7], [29, 38.2, 25.8, 38.4]]);
    PA.mouth(g, o, { y: 39.2, w: 4, lip: '#5a2116' });
    // the peaked cap: white top, black band round the head, gold cord, peak
    PA.shape(g, '#d3cbb4', [[20.2, 20], [15.4, 18.6, 17.2, 15], [21, 11.6, 32, 11.6], [43, 11.6, 46.8, 15], [48.6, 18.6, 43.8, 20], [32, 22.6, 20.2, 20]]);
    PA.shape(g, '#ebe2c8', [[18.8, 15.8], [22.6, 12.8, 31, 12.8], [35, 13, 34, 14.2], [27, 14.4, 23, 16.4], [20, 17.4, 18.8, 15.8]]);
    PA.shape(g, '#1b1d1a', [[20.2, 18.2], [32, 21.2, 43.8, 18.2], [43.4, 22.4], [32, 25.6, 20.6, 22.4]]);
    PA.shape(g, '#0e0f0d', [[21.2, 22], [32, 24.8, 42.8, 22], [41.4, 26, 32, 26.4], [22.6, 26, 21.2, 22]]);
    PA.stroke(g, '#c79a2e', 0.9, [[22.4, 22.3], [32, 24.6, 41.6, 22.3]]);
    g.fillStyle = '#c79a2e'; g.beginPath(); g.ellipse(32, 20.2, 2.4, 2.1, 0, 0, TAU); g.fill(); g.fillStyle = '#f7d88a'; g.beginPath(); g.arc(31.5, 19.6, 0.8, 0, TAU); g.fill();
  },

  // Juno (Kestrel Three): chief instructor at the Harrow flying school for
  // most of the war. Olive flight helmet with the visor up, auburn hair
  // cropped short at the sides, a light-blue stripe on the helmet. Level,
  // unhurried. (o.school: the school's yellow wren patch, not Kestrel's.)
  juno(g, o) {
    const skin = '#c99a76', shade = '#9a7254', hair = '#7a3a22';
    PA.body(g, '#56603a', 27, 18);
    PA.neck(g, skin, shade);
    // a roll-neck under the flight suit
    PA.shape(g, '#d3cbb4', [[25.6, 43.6], [23.4, 47, 24.4, 50], [32, 54.4, 39.6, 50], [40.6, 47, 38.4, 43.6], [32, 48.6, 25.6, 43.6]]);
    PA.stroke(g, '#a09c8d', 0.7, [[24.8, 47.6], [32, 52, 39.2, 47.6]]);
    PA.pair(g, '#424f2e', [[8.6, 47], [12, 50, 12.6, 53.4], [8.4, 59], [0.8, 54.8], [7.6, 51.4, 8.6, 47]], '#3a4528');
    PA.zip(g, 54.6);
    // kestrel patch (or the school's), and an instructor's bar under it
    PA.patch(g, 15.5, 57.2, o.school ? '#d9b13c' : '#1b1d1a', o.school ? '#1b1d1a' : '#8fb8c9');
    g.fillStyle = '#c79a2e'; g.beginPath(); g.roundRect(12.4, 62, 6.2, 1.4, 0.6); g.fill();
    PA.head(g, skin, shade, 10.6, 12.8);
    PA.eyes(g, o, { tilt: 0.05, white: '#ebe2c8', iris: '#38545a', brow: hair, browH: 1.0, lid: shade });
    PA.nose(g, shade, 30, 0.9);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: 0.2, w: 4.4 });
    // cropped hair showing under the helmet rim
    PA.shape(g, hair, [[21.4, 32], [20.6, 25, 23, 22], [28, 23.4], [24.6, 25, 23.6, 28], [23, 31, 21.4, 32]]);
    PA.shape(g, hair, [[42.6, 32], [43.4, 25, 41, 22], [36, 23.4], [39.4, 25, 40.4, 28], [41, 31, 42.6, 32]]);
    // flight helmet, visor raised, element stripe
    PA.helmet(g, '#5c5f4a', { rx: 14, top: 10.4, cy: 23.4, brow: 25.4, inn: 10, bot: 34.6 });
    PA.shape(g, '#8fb8c9', [[30.3, 23], [30.5, 10.6], [32, 10.2, 33.5, 10.6], [33.7, 23], [32, 22.7, 30.3, 23]]);
    PA.visorUp(g, '#2c444c', { w: 11.6, y: 20.6, h: 7.4, glint: 'rgba(143,184,201,0.8)' });
    g.fillStyle = '#383a35'; g.beginPath(); g.arc(19.8, 30.4, 2.3, 0, TAU); g.arc(44.2, 30.4, 2.3, 0, TAU); g.fill(); g.fillStyle = '#5c5d55'; g.beginPath(); g.arc(19.4, 30, 1, 0, TAU); g.fill();
  },

  // Pip (Kestrel Four): the youngest pilot on the station. A leather flying
  // cap with goggles pushed up, fair hair escaping, freckles, a wide grin.
  // o.era: 'cadet' (a school flight suit and scarf, the school's patch) or
  // 'petrel' (his first squadron's patch); Kestrel's otherwise.
  pip(g, o) {
    const skin = '#dcae88', shade = '#b0845e', hair = '#c79a2e', cadet = o.era === 'cadet';
    PA.body(g, cadet ? '#6c6e5d' : '#56603a', 27, 18);
    if (!cadet) PA.shape(g, '#a09c8d', [[21, 48], [23, 43.6, 32, 44], [41, 43.6, 43, 48], [32, 54, 21, 48]]);      // the collar behind his neck
    PA.neck(g, skin, shade, 4.6);
    if (cadet) {
      // a cadet's white scarf, tucked in
      PA.pair(g, '#5a5c4c', [[9, 47.6], [12.4, 50.6, 12.8, 53.8], [8.4, 59.4], [1.4, 55], [8, 52, 9, 47.6]]);
      PA.shape(g, '#d3cbb4', [[29, 50.6], [35.4, 50.6], [34.8, 56, 33.4, 60], [31, 60], [29.2, 56, 29, 50.6]]);
      PA.shape(g, '#ebe2c8', [[25, 44.4], [21.8, 47, 23.4, 50.4], [32, 55, 40.6, 50.4], [42.2, 47, 39, 44.4], [32, 50.6, 25, 44.4]]);
      PA.stroke(g, '#b9b3a0', 0.7, [[24.4, 48.6], [32, 53.2, 39.6, 48.6]]); PA.stroke(g, '#a09c8d', 0.6, [[31.8, 53.6], [32, 59]]);
    } else {
      // sheepskin collar, leather outside
      PA.zip(g, 54.4);
      PA.pair(g, '#7a5434', [[9.6, 43.8], [15.4, 47, 15, 51.4], [10, 58.4], [0.6, 54.6], [9, 50.4, 9.6, 43.8]], '#664428');
      PA.pair(g, '#d3cbb4', [[8.4, 43.8], [13.4, 47, 13.2, 51], [9, 56.2], [1.4, 53.4], [7.8, 50, 8.4, 43.8]], '#b9b3a0');
      for (const [x, y] of [[21.6, 48.6], [23.6, 51.4], [25.6, 53], [40, 49], [38.4, 52]]) { g.fillStyle = '#ebe2c8'; g.beginPath(); g.arc(x, y, 0.8, 0, TAU); g.fill(); }
    }
    const patch = cadet ? ['#d9b13c', '#1b1d1a'] : o.era === 'petrel' ? ['#2c3f4a', '#ebe2c8'] : ['#1b1d1a', '#e3c24e'];
    PA.patch(g, 49, 58.6, patch[0], patch[1]);
    PA.head(g, skin, shade, 10.4, 12.6);
    PA.eyes(g, o, { tilt: -0.18, white: '#ebe2c8', iris: '#5d8aa0', brow: '#a08048', browH: 1.0, browY: 3.6 });
    PA.nose(g, shade, 30.2, 0.8);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: 1.0, w: 5.8 });
    if (!o.talk) { g.fillStyle = '#ebe2c8'; g.fillRect(30, 38, 4, 0.7); }
    // freckles
    g.fillStyle = '#b0845e'; for (const [x, y] of [[26, 33], [27.6, 34.2], [25, 34.6], [38, 33], [36.4, 34.2], [39, 34.6]]) g.fillRect(x, y, 0.9, 0.9);
    // leather cap with ear flaps, goggles, and hair getting out from under it
    PA.helmet(g, '#6a4a2e', { rx: 13.6, top: 10.6, cy: 23, brow: 24.8, inn: 9.6, bot: 37.2, rim: '#4a321e' });
    PA.stroke(g, '#4a321e', 0.7, [[32, 10.8], [32.2, 17, 32, 23]]);
    PA.shape(g, hair, [[23, 29], [22, 24.6, 25, 22.9], [31.4, 22], [30.2, 24.6, 27.6, 25.2], [28, 26.4, 26, 26], [24.4, 26.6, 23, 29]]);
    PA.shape(g, hair, [[41.4, 28], [41.8, 24.6, 39, 23.2], [36, 22.8], [37, 24.6, 39, 25], [40.8, 26, 41.4, 28]]);
    PA.stroke(g, '#e3c24e', 0.7, [[24, 26.2], [25.6, 24.2, 28.6, 23.8]]); PA.stroke(g, '#e3c24e', 0.6, [[38.2, 24], [40.4, 24.8, 41, 26.4]]);
    PA.goggles(g, { y: 18.2, w: 12.6, rx: 4.1, ry: 3.2 });
    // chin strap hanging loose
    PA.stroke(g, '#3b2d21', 0.9, [[20.6, 36.6], [21.4, 42, 24.4, 43.4]]); g.fillStyle = '#c79a2e'; g.beginPath(); g.arc(24.6, 43.5, 0.8, 0, TAU); g.fill();
  },

  // Hammer Lead: a bomber pilot. Leather helmet, goggles up, an oxygen mask
  // hanging off one side, sheepskin jacket, a heavy moustache. Unflappable.
  hammer(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#5c4330', 28, 18);
    PA.neck(g, skin, shade, 5.6);
    PA.zip(g, 56);
    PA.pair(g, '#d3cbb4', [[8.8, 44], [15.6, 46.8, 16.4, 51.6], [11.4, 60.4], [0.8, 55.4], [8.2, 50.4, 8.8, 44]], '#b9b3a0');
    for (const [x, y, c] of [[19, 50.6, '#ebe2c8'], [21.6, 54, '#ebe2c8'], [24.6, 55.6, '#b9b3a0'], [23.4, 49, '#ebe2c8'], [42.6, 50, '#d3cbb4'], [40, 54.6, '#d3cbb4'], [44.6, 53, '#a09c8d']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 0.9, 0, TAU); g.fill(); }
    PA.patch(g, 13.8, 60, '#1b1d1a'); g.fillStyle = '#d9b13c'; g.beginPath(); g.arc(13.8, 60, 1.9, 0, TAU); g.fill();
    PA.head(g, skin, shade, 11.4, 13);
    PA.eyes(g, o, { tilt: 0.08, brow: '#3b2d21', browH: 1.5, lid: shade });
    PA.nose(g, shade, 30, 1.6);
    PA.mouth(g, o, { y: 39.4, w: 4.6, lip: '#5a2116' });
    PA.shape(g, '#3b2d21', [[24.4, 38.8], [27.6, 34.8, 32, 36.4], [36.4, 34.8, 39.6, 38.8], [35.6, 38.9, 32, 37.9], [28.4, 38.9, 24.4, 38.8]]);
    // leather helmet and flaps
    PA.helmet(g, '#5c4330', { rx: 14.2, top: 10.4, cy: 23, brow: 24.6, inn: 10.2, bot: 38.2, rim: '#3b2a1c' });
    PA.stroke(g, '#3b2a1c', 0.7, [[32, 10.6], [32.2, 17, 32, 22.8]]);
    PA.goggles(g, { y: 18.2, w: 13.2, rx: 4, ry: 3.1, lens: '#2c3f4a' });
    // the oxygen mask, unclipped and hanging by his left cheek
    PA.maskHung(g, 44, 37.4);
    PA.hose(g, 1.7, [[44.8, 41], [48, 48.6, 44, 56]]);
  },

  // Saker: Falcon Wing, Gyrfalcon's second. Black helmet with a gold stripe,
  // visor up, a gold scarf, hard eyes. Formal on the radio.
  saker(g, o) {
    const skin = '#d2a986', shade = '#a8805e';
    PA.body(g, '#1b1d1a', 27, 18);
    PA.pair(g, '#2b2c26', [[10, 49.6], [14, 52, 14.6, 55], [10, 61.4], [2, 57], [8.6, 54, 10, 49.6]]);
    PA.shape(g, '#c79a2e', [[45, 57], [50.6, 58.6], [51, 59.2, 50.6, 59.8], [45, 61.4], [46.6, 59.2]]);   // the falcon flash
    PA.neck(g, skin, shade, 4.4);
    // gold scarf, one end tucked down the front
    PA.shape(g, '#c79a2e', [[26, 50], [30.6, 51.4], [30.8, 56, 29.6, 60.6], [28, 59.8], [26.4, 60.6], [25.4, 55, 26, 50]]);
    PA.shape(g, '#d9b13c', [[24.6, 44.4], [21.2, 47, 22.6, 50.4], [32, 55.4, 41.4, 50.4], [42.8, 47, 39.4, 44.4], [32, 50.8, 24.6, 44.4]]);
    PA.stroke(g, '#f7d88a', 0.8, [[23.4, 47.2], [27, 50.6, 31.4, 51]]); PA.stroke(g, '#a07a22', 0.7, [[24, 49.8], [32, 53.6, 40.2, 49.8]]); PA.stroke(g, '#a07a22', 0.6, [[28.2, 53.4], [28.4, 58.6]]);
    PA.head(g, skin, shade, 10.2, 12.8);
    PA.eyes(g, o, { tilt: 0.22, white: '#d3cbb4', iris: '#5a2116', brow: '#2a2018', lid: shade, y: 30.4 });
    PA.nose(g, shade, 30.4, 0.8);
    PA.mouth(g, o, { lip: '#7e2f1b', smile: -0.25, w: 4.2 });
    PA.helmet(g, '#2c2e29', { rx: 14.5, top: 10.4, cy: 25, brow: 26.2, inn: 9.7, bot: 38.6 });
    PA.shape(g, '#c79a2e', [[30, 23.8], [30.2, 10.6], [32, 10.1, 33.8, 10.6], [34, 23.8], [32, 23.4, 30, 23.8]]);
    PA.visorUp(g, '#8e2b26', { w: 12, y: 21.6, h: 8.4 });
    PA.maskHung(g, 43.2, 39.2);
    PA.hose(g, 1.7, [[43.8, 42.8], [46.2, 50, 41.6, 57]]);
  },

  // Petrel Lead: visor down and mask on, the way he lives in the cockpit.
  // A white petrel on his helmet.
  petrel(g, o) {
    const skin = '#b88a66', shade = '#8a6446';
    PA.body(g, '#4c5433', 28, 18);
    PA.shape(g, '#5c4330', [[20.4, 48.4], [23, 43.4, 32, 44], [41, 43.4, 43.6, 48.4], [32, 54, 20.4, 48.4]]);
    PA.neck(g, skin, shade);
    PA.zip(g, 55);
    PA.pair(g, '#7a5434', [[8.8, 44], [15, 47, 15, 51.4], [10.4, 58.6], [0.6, 54.8], [8.2, 50.4, 8.8, 44]], '#664428');
    PA.stroke(g, '#94704f', 0.8, [[18.6, 50], [21, 54, 23, 56.4]]);
    PA.patch(g, 14.6, 59.6, '#2c3f4a', '#ebe2c8');
    PA.head(g, skin, shade, 11.2, 13);
    // helmet, visor down
    PA.helmet(g, '#5c5f4a', { rx: 14.6, top: 10.6, cy: 24, brow: 26, inn: 10.2, bot: 36.8 });
    PA.shape(g, '#ebe2c8', [[26.4, 14.6], [30, 14.4, 32, 16.6], [34, 14.4, 37.6, 14.6], [34.6, 16, 32, 19], [29.4, 16, 26.4, 14.6]]);
    PA.shape(g, '#1b1d1a', [[20.6, 24], [21.4, 21.6, 25, 21.3], [32, 20.4, 39, 21.3], [42.6, 21.6, 43.4, 24], [43.2, 30, 39.6, 31.2], [32, 32.2, 24.4, 31.2], [20.8, 30, 20.6, 24]]);
    PA.stroke(g, 'rgba(143,184,201,0.65)', 1.1, [[23.2, 25.6], [24.4, 23.2, 30, 22.9]]);
    if (o.blink) { g.fillStyle = 'rgba(143,184,201,0.25)'; g.fillRect(31, 26, 8, 1); }
    // oxygen mask and hose
    PA.shape(g, '#494b44', [[26, 32], [27, 30.4, 32, 30.2], [37, 30.4, 38, 32], [38.4, 38, 35, 41.4], [32, 42.6, 29, 41.4], [25.6, 38, 26, 32]]);
    PA.shape(g, '#5c5d55', [[27, 32.4], [29, 31.2, 32, 31.2], [29.4, 34, 29.2, 39], [26.8, 37, 27, 32.4]]);
    g.fillStyle = '#1b1d1a'; g.beginPath(); g.arc(32, 38, o.talk ? 2.3 : 1.7, 0, TAU); g.fill();
    PA.stroke(g, '#292b27', 1.2, [[22, 33.4], [26.2, 34.2]]); PA.stroke(g, '#292b27', 1.2, [[42, 33.4], [37.8, 34.2]]);
    PA.hose(g, 1.9, [[32.2, 41.4], [34, 51, 40.4, 58]]);
  },
  junoS(g, o) { PORTRAIT_ART.juno(g, Object.assign({}, o, { school: true })); },
  pipC(g, o) { PORTRAIT_ART.pip(g, Object.assign({}, o, { era: 'cadet' })); },
  pipP(g, o) { PORTRAIT_ART.pip(g, Object.assign({}, o, { era: 'petrel' })); },
  pipX(g, o) { PORTRAIT_ART.pip(g, Object.assign({}, o, { era: 'petrel' })); },

  // anonymous Directorate voice: a hood and a gas mask
  enemy(g) {
    PA.body(g, '#262626', 27, 18);
    PA.shape(g, '#1a1a1a', [[21, 36], [20, 46, 15.6, 52], [32, 60, 48.4, 52], [44, 46, 43, 36]]);
    PA.stroke(g, '#383a35', 0.8, [[18.4, 51.4], [32, 57.4, 45.6, 51.4]]);
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.ellipse(32, 28, 13.5, 15, 0, 0, TAU); g.fill();
    PA.shape(g, '#292b27', [[22.6, 25], [24, 20.4, 32, 20.2], [40, 20.4, 41.4, 25], [41, 35, 36, 40.4], [32, 42.4, 28, 40.4], [23, 35, 22.6, 25]]);
    PA.stroke(g, '#383a35', 0.8, [[24, 23], [27, 21.2, 31.4, 21.2]]);
    for (const x of [27, 37]) { g.fillStyle = '#0e0f0d'; g.beginPath(); g.ellipse(x, 28, 4.3, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(x, 28, 3.4, 2.5, 0, 0, TAU); g.fill(); g.fillStyle = '#ff7a4a'; g.beginPath(); g.ellipse(x - 0.8, 27.3, 1.6, 1, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#0e0f0d'; g.beginPath(); g.arc(32, 37.4, 4.6, 0, TAU); g.fill();
    g.fillStyle = '#494b44'; g.beginPath(); g.arc(32, 37.4, 3.7, 0, TAU); g.fill();
    g.fillStyle = '#1a1a1a'; for (const [x, y] of [[0, 0], [-1.7, 0], [1.7, 0], [0, -1.7], [0, 1.7]]) { g.beginPath(); g.arc(32 + x, 37.4 + y, 0.55, 0, TAU); g.fill(); }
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
  g.lineJoin = g.lineCap = 'round';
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
