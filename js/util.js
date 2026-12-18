'use strict';
// ---------------------------------------------------------------------------
// Core constants & small helpers shared by every module.
// Scripts are classic (not ES modules) so the game also runs from file://.
// ---------------------------------------------------------------------------

const W = 600, H = 800;            // logical playfield size (3:4)
const BEAM_FAR = 2400;            // lasers run on past every edge of the screen
const TAU = Math.PI * 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const chance = p => Math.random() < p;
const pick = arr => arr[(Math.random() * arr.length) | 0];
const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const fmt = n => Math.floor(n).toLocaleString('en-US');

// Sprites are drawn nose-up. heading 0 = up, PI/2 = right (screen space, y down).
const headingOf = (vx, vy) => Math.atan2(vx, -vy);
const dirX = a => Math.sin(a);
const dirY = a => -Math.cos(a);
function angleDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
  return d;
}
const turnToward = (cur, target, step) => cur + clamp(angleDiff(cur, target), -step, step);
// an angle held within `max` either side of `centre` (wraps correctly, so a
// gun pointing down can still follow a target down and to the left)
const clampAround = (a, centre, max) => centre + clamp(angleDiff(centre, a), -max, max);
// ease a value toward a target at `rate` per second: for motion settings that
// change mid-fight (a boss losing an engine), so the change glides in
const approach = (cur, target, rate, dt) => cur + (target - cur) * Math.min(1, rate * dt);
// move a value toward a target at no more than `speed` per second: a real
// speed, for things that travel (approach() eases by a share of the gap each
// frame, so with a big rate a far target is reached in a few frames: a snap)
const moveToward = (cur, target, speed, dt) => cur + clamp(target - cur, -speed * dt, speed * dt);

// Seeded RNG (mulberry32) - used so terrain is reproducible per sortie seed.
function makeRng(seed) {
  let a = seed >>> 0;
  const r = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + r() * (hi - lo);
  r.int = (lo, hi) => Math.floor(lo + r() * (hi - lo + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  return r;
}
const hashSeed = (...n) => n.reduce((h, v) => Math.imul(h ^ (v | 0), 2654435761) >>> 0, 2166136261);

// Cheap smooth 1D noise
function hash1(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function noise1(x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u);
}

// Colour helpers
function mixRgb(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// Persistent save data, in three pilot files (save slots). File 1 keeps the
// original key, so saves from before slots existed open as file 1. Which file
// is in use is remembered separately. localStorage can be missing or throw
// (sandboxed frames), so fall back to memory for the session.
const Store = {
  base: 'stormwake.save.v1',
  slotKey: 'stormwake.slot',
  FILES: 3,
  slot: 1,
  mem: {},
  keyFor(n) { return n === 1 ? this.base : `${this.base}.file${n}`; },
  get key() { return this.keyFor(this.slot); },
  init() {
    try { const n = +localStorage.getItem(this.slotKey); if (n >= 1 && n <= this.FILES) this.slot = n; } catch (e) { /* ignore */ }
    for (let n = 1; n <= this.FILES; n++) this.migrate(n);
  },
  // Dec 2026: Normal was halved and Expert added between Veteran and Ace. A
  // file from before keeps the damage it had: its Normal (full damage) is
  // now Veteran, its Veteran (double) is now Expert.
  migrate(n) {
    const s = this.peek(n);
    if (!s || s.diffV >= 2) return;
    s.difficulty = { normal: 'veteran', veteran: 'expert', ace: 'ace' }[s.difficulty || 'normal'] || 'veteran';
    s.diffV = 2;
    this.mem[n] = s;
    try { localStorage.setItem(this.keyFor(n), JSON.stringify(s)); } catch (e) { /* ignore */ }
  },
  defaults() { return { credits: 0, sorties: 0, wins: 0, best: 0, kills: 0, diffV: 2 }; },
  // the raw save in file n, or null if nothing has been saved there
  peek(n = this.slot) {
    try {
      const s = localStorage.getItem(this.keyFor(n));
      if (s) return JSON.parse(s);
    } catch (e) { /* ignore */ }
    return this.mem[n] ? JSON.parse(JSON.stringify(this.mem[n])) : null;
  },
  load() { return Object.assign(this.defaults(), this.peek() || {}); },
  save(data) {
    data.savedAt = Date.now();
    this.mem[this.slot] = data;
    try { localStorage.setItem(this.key, JSON.stringify(data)); } catch (e) { /* ignore */ }
  },
  // switch to file n (it starts empty if nothing was saved there)
  use(n) {
    this.slot = clamp(n | 0, 1, this.FILES);
    try { localStorage.setItem(this.slotKey, String(this.slot)); } catch (e) { /* ignore */ }
  },
  erase(n) {
    delete this.mem[n];
    try { localStorage.removeItem(this.keyFor(n)); } catch (e) { /* ignore */ }
  },
};
