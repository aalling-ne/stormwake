'use strict';
// ---------------------------------------------------------------------------
// Checkpoint: a sortie that reaches its boss fight can be restarted from just
// before the boss came on, with everything as it stood then: armor, ammo,
// heat, objectives, score and pay so far, Tinker, the enemies about.
//
// On the approach to the boss (the last CP_AHEAD of the map before the
// mission's `end`, where every boss comes in) and while no boss fight is on,
// the sortie is snapshotted every CP_EVERY seconds (the last CP_KEEP are kept). When a boss fight is set up (Game.startBoss,
// Game.engageWhen) the latest snapshot at least CP_LEAD seconds old with no
// boss in sight becomes the checkpoint, and it counts (is armed) once the
// fight goes live (Game.bossOn). The debrief of a sortie lost after that
// offers the restart.
//
// A snapshot is a shallow copy of every plain object, array, Set, Map and
// typed array reachable from the Game (and the terrain's craters), keyed by
// the object itself. Restoring writes each copy back into its own object, so
// every reference between them (a timer's closure, a part's hull, Tinker's
// target) stays good, and whatever was made since is simply left behind.
// Functions, sprites, canvases and the game's own singletons are left alone,
// and so are the map's long lists of scenery (trees, rocks, cloud puffs: over
// CP_SCENERY items), which are only ever painted into the terrain.
// ---------------------------------------------------------------------------

const CP_EVERY = 2;      // seconds of play between snapshots
const CP_KEEP = 6;       // ...and how many are kept (the last 12 s)
const CP_LEAD = 2;       // the checkpoint is at least this far ahead of the boss
const CP_SHIELD = 2.5;   // seconds you can't be hit on resuming (the jet blinks)
const CP_SCENERY = 200;  // a map list longer than this is scenery: not snapshotted
const CP_AHEAD = 1800;   // snapshots start this far short of the boss (~25 s of scrolling)

let CP_SKIP = null;
const cpSkip = () => CP_SKIP || (CP_SKIP = new Set([UI, App, Sfx, Input, Terrain, FX, Store, Codex, Loadout, Mode, Progress, Freeplay, Virtual, Upgrades, Difficulty, Scene, SPR, MISSIONS, CAMPAIGN, CAST, PORTRAITS, AIR_TYPES, GROUND_TYPES, Font, Checkpoint]));
const cpPlain = o => { const p = Object.getPrototypeOf(o); return p === Object.prototype || p === null; };
const cpHas = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function cpTake(roots, scenery) {
  const copies = new Map(), skip = cpSkip(), stack = roots.slice();
  const push = v => { if (v !== null && typeof v === 'object' && !copies.has(v)) stack.push(v); };
  while (stack.length) {
    const o = stack.pop();
    if (copies.has(o) || skip.has(o) || (scenery && scenery.has(o))) continue;
    let c;
    if (Array.isArray(o)) { c = o.slice(); for (let i = 0; i < c.length; i++) push(c[i]); }
    else if (ArrayBuffer.isView(o)) { if (o instanceof DataView) continue; c = o.slice(); }
    else if (o instanceof Map) { c = [...o]; for (const [k, v] of c) { push(k); push(v); } }
    else if (o instanceof Set) { c = [...o]; for (const v of c) push(v); }
    else if (cpPlain(o)) { c = Object.assign({}, o); for (const k in c) push(c[k]); }
    else continue;   // a sprite, a canvas, an audio node...: not the sortie's
    copies.set(o, c);
  }
  return copies;
}

function cpRestore(copies) {
  for (const [o, c] of copies) {
    if (Array.isArray(o)) { o.length = c.length; for (let i = 0; i < c.length; i++) o[i] = c[i]; }
    else if (ArrayBuffer.isView(o)) o.set(c);
    else if (o instanceof Map) { o.clear(); for (const [k, v] of c) o.set(k, v); }
    else if (o instanceof Set) { o.clear(); for (const v of c) o.add(v); }
    else { for (const k of Object.keys(o)) if (!cpHas(c, k)) delete o[k]; Object.assign(o, c); }
  }
}

// is any of the boss in sight? (a flying boss is only made once its fight is
// set up; a ground one like the Crown may be made early, far up the map)
function cpBossInSight(G) {
  const b = G.boss;
  if (b && !(typeof b.y === 'number' && b.y < -180)) return true;
  for (const o of G.ground) {
    if (o.dead || !(isBossPart(o) || o.tag === 'boss' || o.tag === 'battery')) continue;
    if (groundY(o.d) > -120) return true;
  }
  return false;
}

const Checkpoint = {
  ring: [], lastT: -1e9, scenery: null, from: -Infinity,
  pending: null,   // chosen for the boss fight being set up
  armed: null,     // ...and once that fight is live: what the debrief offers
  resumed: null,   // once restarted: the kills already counted by a lost debrief

  // a new sortie: nothing carried over
  reset() {
    this.ring = []; this.lastT = -1e9; this.pending = this.armed = this.resumed = null;
    const M = Game.mission, m = Game.map;
    this.from = typeof M.end === 'number' ? M.end - CP_AHEAD : -Infinity;
    this.scenery = new Set(m ? Object.values(m).filter(v => Array.isArray(v) && v.length > CP_SCENERY) : []);
  },
  // the testing jump (Game.debugJump): snapshots from before it are no use
  jumped() { this.ring = []; this.lastT = -1e9; },

  take(G) {
    return {
      t: G.t, copies: cpTake([G, Terrain.decals], this.scenery), song: Sfx.playing,
      sight: cpBossInSight(G), kills: G.stats.airKills + G.stats.groundKills,
    };
  },

  // every frame, at the end of Game.update
  tick(G) {
    if (G.mission.virtual) return;
    if (this.pending && G.bossOn) { this.armed = this.pending; this.pending = null; }
    if (G.state !== 'play' || G.cam < this.from || G.bossOn || G.engage || G.setPiece || G.flags.bossAt || this.pending) return;
    if (G.t - this.lastT < CP_EVERY) return;
    this.lastT = G.t;
    this.ring.push(this.take(G));
    if (this.ring.length > CP_KEEP) this.ring.shift();
  },

  // a boss fight is being set up: pick the moment to come back to
  mark(G) {
    if (G.mission.virtual || this.pending) return;
    const clear = this.ring.filter(s => !s.sight);
    let pick = null;
    for (let i = clear.length - 1; i >= 0 && !pick; i--) if (G.t - clear[i].t >= CP_LEAD) pick = clear[i];
    this.pending = pick || clear[0] || this.ring[0] || null;
  },

  ready() { return !!this.armed; },

  // the debrief's "Restart from checkpoint"
  restore() {
    const cp = this.armed, G = Game;
    if (!cp) return false;
    // The lost sortie's debrief counted the sortie and every kill (and paid
    // nothing). This is the same sortie going on: its debrief won't count it
    // again, or the kills from before the checkpoint, which come back with it.
    this.resumed = cp.kills;

    cpRestore(cp.copies);
    gbParts = new Set();
    Terrain.chunks.clear(); Terrain.lastCam = undefined;   // repainted with the craters as they were
    FX.clear();
    // nothing already in the air when you come back, and a moment's grace
    G.eBullets.length = 0;
    const p = G.player;
    p.invuln = Math.max(p.invuln || 0, CP_SHIELD);
    p.vx = p.vy = 0;
    G.state = G.prevState = 'play';
    this.ring = [cp]; this.lastT = G.t; this.pending = null;
    Input.hold();
    Sfx.init();
    Sfx.music(cp.song || null);
    UI.gameStarted(G);
    UI.show('game');
    G.showBanner('CHECKPOINT', 'Back before the boss', 2.4, PC.yellow);
    if (document.activeElement) document.activeElement.blur();
    return true;
  },
};
