'use strict';
// ---------------------------------------------------------------------------
// Act V kit: the heavy metal missions 29-36 add on top of Act IV's.
//   placeMammoth  the Breakthrough super-heavy, alone or in pairs. These fight
//                 you (heavy shells, two at a time) and never lay their gun on
//                 our units: each mission's strike load is set as it is
//   armorLine     super-heavies abreast across the whole map, some warded: too
//                 much armour to gun down in passing, a job for the bomber
//                 wing, a MOAB or Hammerfall
//   heavy air     the Bastion gunship box (cloudbreak.js's `gunbox` wave) in
//                 the quiet stretches, worth a rack of missiles
// act4Update calls act5Tick for the first-sighting calls.
// ---------------------------------------------------------------------------
const A5 = { WARD: 100, X0: 70, X1: 530 };

function placeMammoth(place, x, d, warded = false, opts = {}) {
  return place('mammoth', x, d, Object.assign({ rot: Math.PI, trot: Math.PI, noMark: true }, warded ? { wardHp: A5.WARD } : {}, opts));
}

// n abreast at d, evenly across x0..x1 (the whole map unless the land is
// narrower); `warded` lists which of them carry a ward, `advance` rolls them
// down at you once they're in view
function armorLine(place, R, d, n, o = {}) {
  const x0 = o.x0 ?? A5.X0, x1 = o.x1 ?? A5.X1, warded = o.warded || [], got = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (n - 1);
    const q = placeMammoth(place, x + R.range(-10, 10), d + R.range(-26, 26), warded.includes(i), { a5line: true, advance: !!o.advance });
    if (q) got.push(q);
  }
  return got;
}

// the first line of them in view gets a word from Tinker: the bomber wing if
// you've a call left, everything you've got if you haven't
function act5Tick(G) {
  if (G.flags.a5LineSeen || !G.player.alive || G.state !== 'play') return;
  const q = G.ground.find(o => o.a5line && !o.dead && o.sy > 60 && o.sy < H * 0.5);
  if (!q) return;
  G.flags.a5LineSeen = true;
  const sp = G.player.special, call = sp && sp.def.kind === 'strike' && sp.ammo > 0;
  G.say('tinker', call ? "Mammoths, Lead, a whole line of them abreast! If you've a call left for the bomber wing, now's the time!"
    : "Mammoths abreast, Lead! That's more armour than the guns will chew through in passing. Hit them with everything!", 'chatter');
}
