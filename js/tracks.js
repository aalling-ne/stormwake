'use strict';
// ---------------------------------------------------------------------------
// The mission scores. Each is compiled by the sequencer in js/audio.js into
// a song for the sortie and, unless noBoss, a boss variant (id + 'Boss') with
// every part playing, a faster tempo and whatever boss.add brings.
//
//   prog   chords, one bar each ('Am F:2 C G': F holds two bars)
//   parts  bass / drum / pad / arp / mel / stab (see compile() in audio.js)
//   on     which passes through the progression a part plays in: '.xx.'
//          sits out the first and last of every four
//   echo   how much of the soft echo the track gets
//
// Melodies are 'NOTE:sixteenths' ('D5:4 A5:2 .:2'), a bar to every 16.
// ---------------------------------------------------------------------------

const rep = (s, n) => s.repeat(n);
// a pattern that only fires on the last bar of every n: fills and rolls
const lastBar = (n, fill, rest = '................') => rep(rest, n - 1) + fill;

const K4 = 'x...x...x...x...';           // four on the floor
const BB = '....x.......x...';           // backbeat
const H8 = '.x.x.x.x.x.x.x.x';           // off-beat eighths
const H16 = 'xoxoxoxoxoxoxoxo';          // running sixteenths
const CRASH = { kind: 'drum', inst: 'crash', cycle: true };

const TRACKS = {
  // ---- 1 · Saltline: the first strike. A minor, bright and heroic.
  saltline: {
    bpm: 132, prog: 'Am F C G Am F G E',
    parts: [
      { kind: 'bass', pat: 'r.r.r.o.r.r.r.or' },
      { kind: 'drum', inst: 'kick', pat: 'x.......x.x.....' },
      { kind: 'drum', inst: 'snare', pat: BB },
      { kind: 'drum', inst: 'hat', pat: 'xoxoxoxoxoxoxoxo', gain: 0.8 },
      { kind: 'pad', cut: 1400, gain: 0.85 },
      { kind: 'arp', pat: '0.1.2.1.0.1.2.1.', inst: 'lead', gain: 0.55, on: 'x..x' },
      { kind: 'mel', inst: 'lead', gain: 0.75, on: '.xx.', notes:
        'A4:3 C5:3 E5:2 D5:2 C5:2 B4:2 C5:2 | A4:6 F4:2 A4:2 C5:2 F5:4 | E5:3 D5:3 C5:2 G4:4 C5:4 | D5:6 B4:2 G4:4 B4:4 | ' +
        'C5:3 E5:3 A5:4 G5:2 E5:4 | F5:3 E5:3 C5:2 A4:4 C5:4 | D5:3 G5:3 F5:2 D5:4 B4:4 | G#4:4 B4:4 E5:8' },
    ],
    boss: { bpm: 148, add: [CRASH, { kind: 'stab', pat: 'X.....x...x.....', gain: 0.8 }, { kind: 'drum', inst: 'kick', pat: '..........x...x.' }] },
  },

  // ---- 2 · Holloway: holding the river. D minor, a stately march.
  holloway: {
    bpm: 112, prog: 'Dm C Bb A Dm F Gm A', echo: 0.14,
    parts: [
      { kind: 'bass', pat: 'r...r.r.r...f.r.' },
      { kind: 'drum', inst: 'kick', pat: 'x.......x.......' },
      { kind: 'drum', inst: 'snare', pat: 'x.ox.ox.x.oxx.xo', gain: 0.7 },
      { kind: 'drum', inst: 'roll', pat: lastBar(8, '........xxxxxxxx'), gain: 0.6 },
      { kind: 'drum', inst: 'tom', pat: '............x.x.', gain: 0.6, on: '.x' },
      { kind: 'pad', cut: 900 },
      { kind: 'mel', inst: 'brass', gain: 0.8, on: '.xx.', notes:
        'D5:4 D5:2 E5:2 F5:4 A5:4 | G5:4 E5:4 C5:4 E5:4 | F5:4 D5:2 F5:2 Bb5:6 A5:2 | A5:8 E5:4 C#5:4 | ' +
        'D5:2 F5:2 A5:4 D6:6 C6:2 | A5:4 F5:4 C5:4 F5:4 | Bb5:4 A5:2 G5:2 F5:4 E5:4 | E5:4 C#5:4 A4:8' },
      { kind: 'mel', inst: 'tri', gain: 0.5, oct: -12, on: '..x.', notes:
        'D5:4 D5:2 E5:2 F5:4 A5:4 | G5:4 E5:4 C5:4 E5:4 | F5:4 D5:2 F5:2 Bb5:6 A5:2 | A5:8 E5:4 C#5:4 | ' +
        'D5:2 F5:2 A5:4 D6:6 C6:2 | A5:4 F5:4 C5:4 F5:4 | Bb5:4 A5:2 G5:2 F5:4 E5:4 | E5:4 C#5:4 A4:8' },
    ],
    boss: { bpm: 126, vol: 0.85, add: [CRASH, { kind: 'drum', inst: 'timp', pat: 'X.......x.......' }, { kind: 'stab', pat: 'X.......x.x.....', gain: 0.7 }] },
  },

  // ---- 3 · Undertow: the night fleet. E minor, dark water and sonar.
  undertow: {
    bpm: 104, prog: 'Em Em C D Em Em Am B', echo: 0.3,
    parts: [
      { id: 'slowbass', kind: 'bass', pat: 'r-------r--r----', gain: 0.8 },
      { kind: 'drum', inst: 'kick', pat: 'x.....x...x.....', gain: 0.75 },
      { kind: 'drum', inst: 'rim', pat: '....x.......x...', gain: 0.8 },
      { kind: 'drum', inst: 'hat', pat: '..x...x...x...x.', gain: 0.5 },
      { kind: 'drum', inst: 'sonar', pat: 'x' + rep('.', 31) },
      { kind: 'pad', cut: 600, every: 2 },
      { kind: 'arp', pat: '0..2..1..0..2...', inst: 'glass', gain: 0.5, on: 'x.xx' },
      { kind: 'mel', inst: 'flute', gain: 0.8, on: '.xx.', notes:
        'E5:6 G5:2 F#5:4 E5:4 | B4:12 .:4 | C5:4 E5:4 G5:6 F#5:2 | F#5:8 D5:4 A4:4 | ' +
        'G5:6 F#5:2 E5:4 D5:4 | E5:8 B4:8 | A4:4 C5:4 E5:4 A5:4 | D#5:8 F#5:4 B4:4' },
    ],
    boss: { bpm: 118, drop: ['slowbass'], add: [
      { kind: 'bass', pat: 'r.r.r.r.r.r.o.r.' }, { kind: 'drum', inst: 'snare', pat: BB }, { kind: 'drum', inst: 'kick', pat: K4 }, CRASH] },
  },

  // ---- 4 · Greywater: the drop, and Tinker on the wing. G mixolydian, lifting.
  greywater: {
    bpm: 128, prog: 'G F C G G F C D',
    parts: [
      { kind: 'bass', pat: 'r.r.f.r.r.o.f.r.' },
      { kind: 'drum', inst: 'kick', pat: K4, gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: BB },
      { kind: 'drum', inst: 'hat', pat: H8 },
      { kind: 'drum', inst: 'shaker', pat: 'xxxxxxxxxxxxxxxx', gain: 0.6, on: '.xxx' },
      { kind: 'pad', cut: 1700, gain: 0.8 },
      { kind: 'arp', pat: '0.1.2.3.2.1.0.1.', inst: 'pluck', gain: 0.7 },
      { kind: 'mel', inst: 'lead', gain: 0.7, on: '.xx.', notes:
        'B4:2 D5:2 G5:4 F5:2 D5:2 B4:4 | C5:2 F5:2 A5:4 G5:2 F5:2 C5:4 | E5:4 G5:4 C6:4 B5:2 G5:2 | D5:12 .:4 | ' +
        'G5:3 G5:1 A5:2 B5:2 D6:4 B5:4 | A5:3 A5:1 G5:2 F5:2 C5:4 F5:4 | E5:4 G5:2 E5:2 C5:4 E5:4 | F#5:4 A5:4 D6:8' },
    ],
    boss: { bpm: 140, add: [CRASH, { kind: 'stab', pat: 'X..X..X.........', gain: 0.6 }] },
  },

  // ---- 5 · Anvil: the railway. C minor, a locomotive rhythm.
  anvil: {
    bpm: 140, prog: 'Cm Cm Ab Bb Cm Cm Fm G',
    parts: [
      { kind: 'bass', pat: 'rr.rr.rorr.rr.ro', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x..x..x.x..x..x.' },
      { kind: 'drum', inst: 'snare', pat: '....X.......X...' },
      { kind: 'drum', inst: 'shaker', pat: H16, gain: 1.2 },
      { kind: 'drum', inst: 'clank', pat: '..x...........x.', gain: 0.5, on: '.x' },
      { kind: 'pad', cut: 1300, gain: 0.8 },
      { kind: 'mel', inst: 'saw', gain: 0.7, on: '.xx.', notes:
        'C5:4 Eb5:2 G5:2 C6:4 Bb5:2 G5:2 | Ab5:2 G5:2 F5:2 Eb5:2 G5:8 | Ab5:4 C6:4 Eb6:4 C6:4 | D6:8 Bb5:4 F5:4 | ' +
        'G5:4 C6:2 Bb5:2 G5:4 Eb5:4 | F5:2 Eb5:2 D5:2 C5:2 Eb5:8 | F5:4 Ab5:4 C6:4 Ab5:4 | B5:4 D6:4 G5:8' },
      { kind: 'stab', pat: 'X.......X.......', gain: 0.6, on: 'x..x' },
    ],
    boss: { bpm: 152, vol: 0.8, add: [CRASH, { kind: 'drum', inst: 'timp', pat: 'X.......X.......' }] },
  },

  // ---- 6 · Switchback: the long road up the escarpment. F minor, onward.
  switchback: {
    bpm: 124, prog: 'Fm Db Eb Cm Fm Db Bb C', echo: 0.12,
    parts: [
      { kind: 'bass', pat: 'r.r..rr.r.o..ro.' },
      { kind: 'drum', inst: 'kick', pat: 'x.....x.x.......' },
      { kind: 'drum', inst: 'snare', pat: BB },
      { kind: 'drum', inst: 'hat', pat: '..x...x...x...x.' },
      { kind: 'drum', inst: 'shaker', pat: 'x.xxx.xxx.xxx.xx', gain: 0.6 },
      { kind: 'pad', cut: 1200 },
      { kind: 'arp', pat: '0.2.1.2.0.2.1.2.', inst: 'pluck', gain: 0.7 },
      { kind: 'mel', inst: 'lead', gain: 0.65, on: '.xx.x.', notes:
        'F5:4 Ab5:2 C6:2 Bb5:4 Ab5:4 | F5:6 Eb5:2 Db5:4 F5:4 | G5:4 Bb5:4 Eb6:4 D6:2 Bb5:2 | C6:8 G5:4 Eb5:4 | ' +
        'Ab5:4 G5:2 F5:2 C6:6 Ab5:2 | Ab5:4 F5:4 Db5:4 F5:4 | D5:4 F5:4 Bb5:4 D6:4 | E6:4 C6:4 G5:8' },
    ],
    boss: { bpm: 136, vol: 0.9, add: [CRASH, { kind: 'drum', inst: 'timp', pat: 'X.......x.......' }, { kind: 'stab', pat: 'X.....X.....X...', gain: 0.6 }] },
  },

  // ---- 7 · Lantern: night recon over the Ashfield spur. F# minor, hushed.
  lantern: {
    bpm: 72, prog: 'F#m:2 D:2 Bm:2 C#sus4 C#', echo: 0.38, vol: 1.35,
    parts: [
      { id: 'drone', kind: 'bass', pat: 'r---------------', gain: 0.45 },
      { kind: 'drum', inst: 'hat', pat: '..x...x...x...x.', gain: 0.25 },
      { kind: 'drum', inst: 'rim', pat: '........x.......', gain: 0.35, on: '.x' },
      { kind: 'pad', cut: 650, gain: 0.8 },
      { kind: 'arp', pat: '0.......2.......', inst: 'glass', gain: 0.45 },
      { kind: 'mel', inst: 'flute', gain: 0.65, on: '.x.x', notes:
        'C#5:8 A4:4 B4:4 | C#5:12 .:4 | D5:8 F#5:4 E5:4 | D5:12 .:4 | B4:4 D5:4 F#5:8 | E5:4 D5:4 B4:8 | F#5:8 E5:8 | F5:16' },
    ],
    boss: { bpm: 88, drop: ['drone'], add: [
      { kind: 'bass', pat: 'r.r.r.r.r.r.r.r.', gain: 0.7, len: 1.2 }, { kind: 'drum', inst: 'kick', pat: 'x.......x.......', gain: 0.7 },
      { kind: 'drum', inst: 'rim', pat: '....x.......x...', gain: 0.6 }] },
  },

  // ---- 8 · Long Guns: the barrage. D minor, grim, low brass and timpani.
  longguns: {
    bpm: 90, prog: 'Dm:2 Bb:2 Gm:2 A:2', echo: 0.16, vol: 0.85,
    parts: [
      { id: 'slowbass', kind: 'bass', pat: 'r-------r.r-----' },
      { kind: 'drum', inst: 'timp', pat: 'X.......x...x...' },
      { kind: 'drum', inst: 'kick', pat: 'x...............', gain: 0.7 },
      { kind: 'drum', inst: 'roll', pat: lastBar(8, 'xxxxxxxxxxxxxxxx'), gain: 0.5 },
      { kind: 'drum', inst: 'snare', pat: '............x...', gain: 0.6, on: '.xx.' },
      { kind: 'pad', cut: 800, every: 2 },
      { kind: 'mel', inst: 'brass', gain: 0.85, oct: -12, on: '.xxx', notes:
        'D5:6 F5:2 A5:8 | G5:4 F5:4 E5:4 D5:4 | F5:6 Bb5:2 D6:8 | C6:4 Bb5:4 A5:4 F5:4 | ' +
        'G5:6 Bb5:2 D6:6 C6:2 | Bb5:4 A5:4 G5:8 | A5:4 C#6:4 E6:8 | E6:4 D6:4 C#6:8' },
    ],
    boss: { bpm: 104, drop: ['slowbass'], add: [
      { kind: 'bass', pat: 'r.r.r.r.r.r.o.r.' }, { kind: 'drum', inst: 'snare', pat: BB }, CRASH] },
  },

  // ---- 9 · Highwater: alone under the radar. B minor, a pulsing sweep.
  highwater: {
    bpm: 122, prog: 'Bm G D A Bm G Em F#',
    parts: [
      { kind: 'bass', pat: '.r.r.r.r.r.r.r.o', len: 1.1 },
      { kind: 'drum', inst: 'kick', pat: K4, gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: BB, on: '.xxx' },
      { kind: 'drum', inst: 'hat', pat: 'xxxxxxxxxxxxxxxx', gain: 0.4 },
      { kind: 'pad', cut: 1000 },
      { kind: 'arp', pat: '0.0.1.0.2.0.1.0.', inst: 'glass', gain: 0.55 },
      { kind: 'mel', inst: 'lead', gain: 0.65, on: '.xx.', notes:
        'F#5:6 D5:2 B4:4 C#5:4 | D5:6 B4:2 G4:4 B4:4 | A5:6 F#5:2 D5:4 E5:4 | C#5:8 E5:4 A5:4 | ' +
        'B5:4 A5:2 F#5:2 D5:4 F#5:4 | G5:4 F#5:2 D5:2 B4:8 | E5:4 G5:4 B5:4 G5:4 | A#5:8 F#5:8' },
    ],
    boss: { bpm: 134, add: [CRASH, { kind: 'stab', pat: 'X.......X...X...', gain: 0.6 }] },
  },

  // ---- 10 · Thunderhead: above the clouds. E-flat lydian, soaring.
  thunderhead: {
    bpm: 112, prog: 'Ebmaj7 F Gm7 Bbsus4 Ebmaj7 F Ab Bb', echo: 0.32,
    parts: [
      { kind: 'bass', pat: 'r.......r...f...', gain: 0.85 },
      { kind: 'drum', inst: 'kick', pat: 'x.....x.x.......' },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.9 },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.7 },
      { kind: 'drum', inst: 'wind', pat: 'x' + rep('.', 63), gain: 0.8 },
      { kind: 'pad', cut: 2000, gain: 0.9 },
      { kind: 'arp', pat: '0123', inst: 'glass', gain: 0.35 },
      { kind: 'mel', inst: 'saw', gain: 0.65, vib: 12, on: '.xx.', notes:
        'G5:8 Bb5:4 D6:4 | C6:8 A5:4 F5:4 | Bb5:6 A5:2 G5:4 F5:4 | Eb5:8 F5:8 | ' +
        'G5:4 Bb5:4 Eb6:8 | D6:4 C6:4 A5:8 | C6:6 Bb5:2 Ab5:4 Eb5:4 | F5:4 D5:4 Bb4:8' },
    ],
    boss: { bpm: 126, add: [CRASH, { kind: 'bass', pat: '..r...r...r...r.', gain: 0.7 }, { kind: 'drum', inst: 'timp', pat: 'X...............' }] },
  },

  // ---- 11 · Tripwire: the engineers' column. A dorian, busy and working.
  tripwire: {
    bpm: 126, prog: 'Am7 D Am7 D Fmaj7 G Em7 Am7',
    parts: [
      { kind: 'bass', pat: 'r..r..r.r.o..f..' },
      { kind: 'drum', inst: 'kick', pat: 'x..x..x...x..x..' },
      { kind: 'drum', inst: 'snare', pat: '....x.......x..x' },
      { kind: 'drum', inst: 'rim', pat: '..x...x...x...x.', gain: 0.6 },
      { kind: 'drum', inst: 'clank', pat: '......x.......x.', gain: 0.4, on: 'x.x.' },
      { kind: 'pad', cut: 1200, gain: 0.8 },
      { kind: 'arp', pat: '0.12.0.21.0.2.1.', inst: 'pluck', gain: 0.65 },
      { kind: 'mel', inst: 'lead', gain: 0.65, on: '.xx.', notes:
        'E5:2 A5:2 G5:2 E5:2 D5:2 E5:2 G5:4 | F#5:4 A5:2 F#5:2 D5:4 F#5:4 | E5:2 A5:2 C6:2 B5:2 A5:2 G5:2 E5:4 | F#5:8 D5:8 | ' +
        'A5:4 C6:2 A5:2 E5:4 F5:4 | G5:4 B5:2 G5:2 D5:4 B4:4 | D5:4 E5:2 G5:2 B5:4 G5:4 | A5:8 E5:8' },
    ],
    boss: { bpm: 138, add: [CRASH, { kind: 'stab', pat: 'X..X......X.....', gain: 0.6 }] },
  },

  // ---- 12 · Breakthrough: the armor goes through. C minor, all guns.
  breakthrough: {
    bpm: 144, prog: 'Cm Ab Eb Bb Cm Ab Fm G', echo: 0.14, vol: 0.78,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rrr.or', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x.x.' },
      { kind: 'drum', inst: 'snare', pat: rep(BB, 3) + '....X...X.xxXXXX' },
      { kind: 'drum', inst: 'hat', pat: H8 },
      { kind: 'drum', inst: 'timp', pat: 'X.......X.......', gain: 0.9 },
      CRASH,
      { kind: 'pad', cut: 1500 },
      { kind: 'stab', pat: 'X..X..X...X.X...', gain: 0.7, on: 'x..x' },
      { kind: 'mel', inst: 'brass', gain: 0.85, on: '.xx.', notes:
        'G4:4 C5:4 Eb5:4 G5:4 | Ab5:6 G5:2 F5:4 Eb5:4 | G5:4 Bb5:4 Eb6:6 D6:2 | D6:8 Bb5:4 F5:4 | ' +
        'Eb6:4 D6:2 C6:2 G5:4 C6:4 | C6:4 Bb5:2 Ab5:2 Eb5:4 Ab5:4 | Ab5:4 G5:2 F5:2 C6:4 Ab5:4 | B5:4 D6:4 G6:8' },
      { kind: 'mel', inst: 'saw', gain: 0.45, oct: -12, on: '..x.', notes:
        'G4:4 C5:4 Eb5:4 G5:4 | Ab5:6 G5:2 F5:4 Eb5:4 | G5:4 Bb5:4 Eb6:6 D6:2 | D6:8 Bb5:4 F5:4 | ' +
        'Eb6:4 D6:2 C6:2 G5:4 C6:4 | C6:4 Bb5:2 Ab5:2 Eb5:4 Ab5:4 | Ab5:4 G5:2 F5:2 C6:4 Ab5:4 | B5:4 D6:4 G6:8' },
    ],
    boss: { bpm: 156, add: [{ kind: 'drum', inst: 'kick', pat: '..x.......x.....', gain: 0.8 }] },
  },

  // ---- Gyrfalcon, mellow: Crucible before he arrives. D minor, a shadow.
  gyrMellow: {
    bpm: 80, prog: 'Dm Bb C A Dm Bb Gm7 A7', echo: 0.3, vol: 1.2, noBoss: true,
    parts: [
      { kind: 'bass', pat: 'r-------f-------', gain: 0.55 },
      { kind: 'drum', inst: 'rim', pat: '....x.......x...', gain: 0.5 },
      { kind: 'drum', inst: 'shaker', pat: '..x...x...x...x.', gain: 0.6 },
      { kind: 'drum', inst: 'kick', pat: 'x.........x.....', gain: 0.5, on: '.xxx' },
      { kind: 'pad', cut: 800, gain: 0.85 },
      { kind: 'arp', pat: '0..1..2..1..0...', inst: 'pluck', gain: 0.55 },
      { kind: 'mel', inst: 'flute', gain: 0.6, on: '.x.x', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' },
      { kind: 'mel', inst: 'bell', gain: 0.4, oct: 12, on: '...x', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' },
    ],
  },

  // ---- Gyrfalcon: his theme. The same falcon's call, at full speed.
  gyrfalcon: {
    bpm: 144, prog: 'Dm Bb C A Dm Bb Gm7 A7', echo: 0.12,
    parts: [
      { kind: 'bass', pat: 'r.r.r.r.o.r.r.f.' },
      { kind: 'drum', inst: 'kick', pat: 'x..x..x...x..x..', on: 'xx.x' },
      { kind: 'drum', inst: 'snare', pat: rep(BB, 7) + '....x...x.x.xxxx' },
      { kind: 'drum', inst: 'hat', pat: H8 },
      { kind: 'drum', inst: 'ohat', pat: '..............x.' },
      { kind: 'pad', cut: 1500 },
      { kind: 'stab', pat: 'X...............', gain: 0.6 },
      { kind: 'arp', pat: '0120', inst: 'pluck', gain: 0.55, on: 'x.xx' },
      { kind: 'mel', inst: 'saw', gain: 0.7, vib: 10, on: 'xx.x', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' },
      { kind: 'mel', inst: 'bell', gain: 0.5, on: '..x.', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' },
    ],
    // the duel: everything in, timpani and brass under the call
    boss: { bpm: 152, vol: 0.8, add: [CRASH, { kind: 'drum', inst: 'timp', pat: 'X.......x.......' },
      { kind: 'mel', inst: 'brass', gain: 0.5, oct: -12, notes:
        'D5:8 F5:8 | D5:8 Bb4:8 | C5:8 E5:8 | C#5:8 E5:8 | D5:8 A4:8 | Bb4:8 D5:8 | G4:8 Bb4:8 | A4:8 C#5:8' }] },
  },

  // ---- 14 · Smokestack: Leuna at night. F# minor, machinery and fire.
  smokestack: {
    bpm: 112, prog: 'F#m F#m D E F#m F#m Bm C#', echo: 0.2,
    parts: [
      { kind: 'bass', pat: 'rrrrrrrrrrrrrrro', len: 0.8, gain: 0.7 },
      { kind: 'drum', inst: 'kick', pat: 'x..x....x..x....' },
      { kind: 'drum', inst: 'clap', pat: BB, gain: 0.8 },
      { kind: 'drum', inst: 'clank', pat: '..x...x..x....x.', gain: 0.55 },
      { kind: 'drum', inst: 'hat', pat: '..x...x...x...x.', gain: 0.6 },
      { kind: 'pad', cut: 700, gain: 0.9 },
      { kind: 'mel', inst: 'saw', gain: 0.6, vib: 6, cut: 1600, on: '.xx.', notes:
        'F#4:4 A4:4 C#5:8 | D5:4 C#5:4 A4:8 | F#5:6 E5:2 D5:4 A4:4 | B4:8 G#4:8 | ' +
        'C#5:4 F#5:4 A5:8 | G#5:4 F#5:4 E5:4 C#5:4 | D5:4 F#5:4 B5:8 | E#5:8 C#5:8' },
    ],
    boss: { bpm: 124, add: [CRASH, { kind: 'drum', inst: 'snare', pat: BB }, { kind: 'stab', pat: 'X.......X..X....', gain: 0.6 }] },
  },

  // ---- 15 · Eyrie: the mountain field. A minor, cold air and glass.
  eyrie: {
    bpm: 120, prog: 'Am Em F C Am Em Dm E', echo: 0.3, noBoss: true,
    parts: [
      { kind: 'bass', pat: 'r.....r.r.......' },
      { kind: 'drum', inst: 'kick', pat: 'x.......x..x....' },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.85 },
      { kind: 'drum', inst: 'hat', pat: '..x...x...x...x.', gain: 0.7 },
      { kind: 'drum', inst: 'wind', pat: 'x' + rep('.', 63) },
      { kind: 'pad', cut: 1000 },
      { kind: 'arp', pat: '0.2.1.2.0.2.1.2.', inst: 'glass', gain: 0.5 },
      { kind: 'mel', inst: 'flute', gain: 0.7, on: '.xx.', notes:
        'E5:6 A5:2 B5:4 C6:4 | B5:8 G5:4 E5:4 | A5:6 C6:2 F5:8 | G5:8 E5:4 C5:4 | ' +
        'A5:4 C6:4 E6:8 | D6:4 B5:4 G5:8 | F5:4 A5:4 D6:4 C6:4 | B5:8 G#5:8' },
    ],
  },

  // ---- 16 · Lockstep: the canal in the haze. G dorian, a jaunty walk.
  lockstep: {
    bpm: 122, prog: 'Gm C Gm C Eb F Gm D',
    parts: [
      { kind: 'bass', pat: 'r.f.o.f.r.f.o.t.', len: 1.4 },
      { kind: 'drum', inst: 'kick', pat: 'x.....x.x.......' },
      { kind: 'drum', inst: 'snare', pat: BB },
      { kind: 'drum', inst: 'shaker', pat: 'x.x.x.x.x.x.x.x.', gain: 0.8 },
      { kind: 'pad', cut: 1300, gain: 0.75 },
      { kind: 'arp', pat: '0.1.2.1.0.2.1.2.', inst: 'pluck', gain: 0.7 },
      { kind: 'mel', inst: 'lead', gain: 0.6, on: '.xx.', notes:
        'D5:2 G5:2 Bb5:2 A5:2 G5:2 F5:2 G5:4 | E5:4 G5:2 E5:2 C5:4 E5:4 | D5:2 G5:2 Bb5:2 D6:2 C6:2 Bb5:2 A5:4 | G5:8 E5:8 | ' +
        'G5:4 Bb5:2 G5:2 Eb5:4 G5:4 | A5:4 C6:2 A5:2 F5:4 A5:4 | Bb5:4 A5:2 G5:2 D5:4 G5:4 | F#5:8 A5:4 D5:4' },
    ],
    boss: { bpm: 134, add: [CRASH, { kind: 'drum', inst: 'hat', pat: H8 }, { kind: 'stab', pat: 'X.....X.........', gain: 0.6 }] },
  },

  // ---- 17 · Iron Tide: their last offensive. D minor, relentless.
  irontide: {
    bpm: 136, prog: 'Dm:2 C:2 Bb:2 A:2', echo: 0.12,
    parts: [
      { kind: 'bass', pat: 'r.r.r.r.r.r.r.o.' },
      { kind: 'drum', inst: 'kick', pat: K4 },
      { kind: 'drum', inst: 'snare', pat: 'x..x.xx.x..x.xx.', gain: 0.55 },
      { kind: 'drum', inst: 'timp', pat: 'X' + rep('.', 31) },
      { kind: 'drum', inst: 'tom', pat: lastBar(8, '........x.x.xxxx'), gain: 0.6 },
      { kind: 'pad', cut: 1000, every: 2 },
      { kind: 'mel', inst: 'brass', gain: 0.85, on: '.xx.', notes:
        'A4:4 D5:4 F5:4 E5:4 | D5:12 A4:4 | G4:4 C5:4 E5:4 D5:4 | C5:12 G4:4 | ' +
        'F4:4 Bb4:4 D5:4 F5:4 | E5:4 D5:4 C5:4 Bb4:4 | A4:4 C#5:4 E5:4 G5:4 | F5:4 E5:4 C#5:8' },
    ],
    boss: { bpm: 148, add: [CRASH, { kind: 'stab', pat: 'X...X...X...X...', gain: 0.5 }, { kind: 'drum', inst: 'hat', pat: H8 }] },
  },

  // ---- 18 · Lifeline: going back for Tinker. A minor to C, hope under pressure.
  lifeline: {
    bpm: 100, prog: 'Am F C G F C Dm E', echo: 0.24,
    parts: [
      { kind: 'bass', pat: 'r...r.r.r...r.o.' },
      { kind: 'drum', inst: 'kick', pat: 'x.......x.x.....', gain: 0.75 },
      { kind: 'drum', inst: 'rim', pat: BB, gain: 0.7 },
      { kind: 'drum', inst: 'shaker', pat: '..x...x...x...x.', gain: 0.6 },
      { kind: 'pad', cut: 1100 },
      { kind: 'arp', pat: '0.1.2.1.3.1.2.1.', inst: 'pluck', gain: 0.6 },
      { kind: 'mel', inst: 'flute', gain: 0.75, on: '.x..', notes:
        'C5:4 E5:4 A5:6 G5:2 | F5:8 C5:4 A4:4 | G5:4 E5:4 C5:6 D5:2 | D5:8 B4:8 | ' +
        'A5:4 C6:4 F5:6 G5:2 | E5:8 G5:4 C6:4 | D6:4 C6:2 A5:2 F5:4 D5:4 | E5:4 G#5:4 B5:8' },
      { kind: 'mel', inst: 'lead', gain: 0.6, on: '..x.', notes:
        'C5:4 E5:4 A5:6 G5:2 | F5:8 C5:4 A4:4 | G5:4 E5:4 C5:6 D5:2 | D5:8 B4:8 | ' +
        'A5:4 C6:4 F5:6 G5:2 | E5:8 G5:4 C6:4 | D6:4 C6:2 A5:2 F5:4 D5:4 | E5:4 G#5:4 B5:8' },
    ],
    // holding the clearing: the same tune, urgent
    boss: { bpm: 116, add: [CRASH, { kind: 'drum', inst: 'snare', pat: BB }, { kind: 'drum', inst: 'hat', pat: H8 }, { kind: 'drum', inst: 'kick', pat: '....x.......x...', gain: 0.6 }] },
  },

  // ---- 19 · Undercroft: what they build in the hills. B-flat phrygian, menace.
  undercroft: {
    bpm: 108, prog: 'Bbm B Bbm B Gb Ab Fm A', echo: 0.28,
    parts: [
      { kind: 'bass', pat: 'r.r.r.r.r.r.r.r.', len: 1.2, gain: 0.85 },
      { kind: 'drum', inst: 'kick', pat: 'x.......x.......' },
      { kind: 'drum', inst: 'rim', pat: '....x.......x..x', gain: 0.6 },
      { kind: 'drum', inst: 'clank', pat: '..........x.....', gain: 0.4 },
      { kind: 'pad', wave: 'choir', gain: 0.9 },
      { kind: 'arp', pat: '0..2..1..0..2..3', inst: 'glass', gain: 0.45 },
      { kind: 'mel', inst: 'flute', gain: 0.6, oct: -12, on: '.xx.', notes:
        'F5:8 Db5:4 Bb4:4 | B4:8 D#5:4 F#5:4 | F5:4 Gb5:4 F5:8 | F#5:12 .:4 | ' +
        'Bb5:8 Gb5:4 Db5:4 | C6:8 Ab5:4 Eb5:4 | F5:4 Ab5:4 C6:8 | C#6:8 A5:4 E5:4' },
    ],
    boss: { bpm: 124, add: [CRASH, { kind: 'drum', inst: 'snare', pat: BB }, { kind: 'drum', inst: 'hat', pat: H16, gain: 0.6 },
      { kind: 'stab', pat: 'X.......x.......', inst: 'saw', gain: 0.5 }] },
  },

  // ---- 20 · Vossberg Falls: the city, the end of Act III. E minor to G, epic.
  vossbergfalls: {
    bpm: 138, prog: 'Em C G D Em C Am B', echo: 0.14, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rrr.or', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x.x.' },
      { kind: 'drum', inst: 'snare', pat: rep(BB, 7) + '....X...X.xxXXXX' },
      { kind: 'drum', inst: 'hat', pat: H8 },
      { kind: 'drum', inst: 'timp', pat: 'X...............' },
      CRASH,
      { kind: 'pad', cut: 1500 },
      { kind: 'stab', pat: 'X..X..X.........', gain: 0.6, on: 'x..x' },
      { kind: 'mel', inst: 'brass', gain: 0.85, on: '.xx.', notes:
        'B4:4 E5:4 G5:4 F#5:2 E5:2 | G5:6 E5:2 C5:4 E5:4 | D5:4 G5:4 B5:6 A5:2 | A5:8 F#5:4 D5:4 | ' +
        'E6:4 D6:2 B5:2 G5:4 B5:4 | C6:4 B5:2 G5:2 E5:4 G5:4 | A5:4 C6:4 E6:4 C6:4 | D#6:8 B5:8' },
      { kind: 'mel', inst: 'saw', gain: 0.4, oct: -12, on: '..x.', notes:
        'B4:4 E5:4 G5:4 F#5:2 E5:2 | G5:6 E5:2 C5:4 E5:4 | D5:4 G5:4 B5:6 A5:2 | A5:8 F#5:4 D5:4 | ' +
        'E6:4 D6:2 B5:2 G5:4 B5:4 | C6:4 B5:2 G5:2 E5:4 G5:4 | A5:4 C6:4 E6:4 C6:4 | D#6:8 B5:8' },
    ],
    boss: { bpm: 150, add: [{ kind: 'drum', inst: 'timp', pat: '........x.......' }] },
  },

  // ---- 21 · Black Archive: up the cold valley to the vault. D minor, driving.
  blackarchive: {
    bpm: 128, prog: 'Dm Bb F C Dm Bb Gm A', echo: 0.2,
    parts: [
      { kind: 'bass', pat: 'r.rr.rr.r.rr.ro.', len: 0.8 },
      { kind: 'drum', inst: 'kick', pat: 'x.....x...x.....' },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.8 },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.8 },
      { kind: 'drum', inst: 'clank', pat: '..............x.', gain: 0.35 },
      { kind: 'pad', cut: 1300 },
      { kind: 'arp', pat: '0.2.1.2.0.2.3.2.', inst: 'glass', gain: 0.5 },
      { kind: 'mel', inst: 'saw', gain: 0.55, on: '.xx.', cut: 2000, notes:
        'D5:4 F5:4 A5:6 G5:2 | F5:8 D5:4 Bb4:4 | C5:4 F5:4 A5:4 C6:4 | G5:12 E5:4 | ' +
        'D6:4 C6:2 A5:2 F5:4 A5:4 | Bb5:6 A5:2 F5:4 D5:4 | G5:4 Bb5:4 D6:4 C6:4 | C#6:8 A5:8' },
      { kind: 'mel', inst: 'bell', gain: 0.35, on: '..x.', notes:
        'D5:4 F5:4 A5:6 G5:2 | F5:8 D5:4 Bb4:4 | C5:4 F5:4 A5:4 C6:4 | G5:12 E5:4 | ' +
        'D6:4 C6:2 A5:2 F5:4 A5:4 | Bb5:6 A5:2 F5:4 D5:4 | G5:4 Bb5:4 D6:4 C6:4 | C#6:8 A5:8' },
    ],
    // the Furies: faster, the arp doubled, a stab on the one
    boss: { bpm: 144, add: [CRASH, { kind: 'stab', pat: 'X.......X..X....', inst: 'saw', gain: 0.45 }, { kind: 'drum', inst: 'hat', pat: H16, gain: 0.5 }] },
  },
  // ---- 22 · Thin Ice: across the frozen lake. C minor, cold glass and wind,
  // a sonar ping under it all.
  thinice: {
    bpm: 116, prog: 'Cm Ab Eb Bb Cm Ab Fm G', echo: 0.32,
    parts: [
      { kind: 'bass', pat: 'r...r.r.r...r.o.', len: 1.2 },
      { kind: 'drum', inst: 'kick', pat: 'x.......x.x.....' },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.7 },
      { kind: 'drum', inst: 'shaker', pat: H8, gain: 0.6 },
      { kind: 'drum', inst: 'sonar', pat: 'x' + rep('.', 31), gain: 0.7 },
      { kind: 'drum', inst: 'wind', pat: 'x' + rep('.', 63), gain: 0.7 },
      { kind: 'pad', wave: 'choir', cut: 1100 },
      { kind: 'arp', pat: '0.1.2.3.2.1.0.1.', inst: 'glass', gain: 0.55 },
      { kind: 'mel', inst: 'flute', gain: 0.6, on: '.xx.', notes:
        'G5:6 F5:2 Eb5:4 C5:4 | C5:8 Eb5:4 Ab5:4 | G5:4 Bb5:4 G5:4 Eb5:4 | F5:12 D5:4 | ' +
        'C6:6 Bb5:2 G5:4 Eb5:4 | Ab5:6 G5:2 Eb5:4 C5:4 | F5:4 Ab5:4 C6:4 Ab5:4 | B5:8 G5:8' },
      { kind: 'mel', inst: 'bell', gain: 0.3, on: '...x', notes:
        'G5:6 F5:2 Eb5:4 C5:4 | C5:8 Eb5:4 Ab5:4 | G5:4 Bb5:4 G5:4 Eb5:4 | F5:12 D5:4 | ' +
        'C6:6 Bb5:2 G5:4 Eb5:4 | Ab5:6 G5:2 Eb5:4 C5:4 | F5:4 Ab5:4 C6:4 Ab5:4 | B5:8 G5:8' },
    ],
    // the Narwhal: heavier, timpani under it and the ping coming faster
    boss: { bpm: 132, add: [CRASH, { kind: 'drum', inst: 'timp', pat: 'x.....x...x.....', gain: 0.7 }, { kind: 'drum', inst: 'sonar', pat: 'x' + rep('.', 15), gain: 0.6 }, { kind: 'stab', pat: 'X.......X.......', inst: 'brass', gain: 0.4 }] },
  },
  // ---- 23 · Northlight: night under the aurora. B minor, hushed: a choir,
  // glass, a plucked line, the beat held back.
  northlight: {
    bpm: 100, prog: 'Bm G D A Bm G Em F#', echo: 0.38,
    parts: [
      { kind: 'bass', pat: 'r.......r...r...', len: 1.6 },
      { kind: 'drum', inst: 'kick', pat: 'x.........x.....', gain: 0.8 },
      { kind: 'drum', inst: 'rim', pat: '....x.......x..x', gain: 0.5 },
      { kind: 'drum', inst: 'shaker', pat: H8, gain: 0.4 },
      { kind: 'drum', inst: 'wind', pat: 'x' + rep('.', 63), gain: 0.6 },
      { kind: 'pad', wave: 'choir', cut: 900 },
      { kind: 'arp', pat: '0..1..2..1..0.3.', inst: 'glass', gain: 0.5 },
      { kind: 'mel', inst: 'pluck', gain: 0.5, on: '.xxx', notes:
        'F#5:6 E5:2 D5:4 B4:4 | D5:8 B4:4 G5:4 | F#5:4 A5:4 F#5:4 D5:4 | E5:12 C#5:4 | ' +
        'B5:6 A5:2 F#5:4 D5:4 | G5:6 F#5:2 D5:4 B4:4 | E5:4 G5:4 B5:4 G5:4 | A#5:8 F#5:8' },
      { kind: 'mel', inst: 'flute', gain: 0.4, on: '..x.', notes:
        'B5:16 | G5:16 | A5:16 | E5:16 | D6:16 | B5:16 | G5:16 | F#5:16' },
    ],
    // the Wraith: the beat comes in, toms and a low saw
    boss: { bpm: 120, add: [CRASH, { kind: 'drum', inst: 'snare', pat: BB, gain: 0.7 }, { kind: 'drum', inst: 'tom', pat: '..........x.x.x.', gain: 0.6 }, { kind: 'stab', pat: 'X.....X.....X...', inst: 'saw', gain: 0.35 }] },
  },
  // Lighthouse: a fleet going up a grey fjord. Low brass over a rolling timp
  // and a bell like a buoy's; the minor key never quite resolves
  lighthouse: {
    bpm: 108, prog: 'Dm Bb F C Dm Bb Gm A', echo: 0.32,
    parts: [
      { kind: 'bass', pat: 'r...r.r.r...r.r.', len: 1.2 },
      { kind: 'drum', inst: 'kick', pat: 'x.......x.......', gain: 0.8 },
      { kind: 'drum', inst: 'timp', pat: 'x.....x.x.......', gain: 0.55 },
      { kind: 'drum', inst: 'rim', pat: '....x.......x...', gain: 0.45 },
      { kind: 'drum', inst: 'shaker', pat: H8, gain: 0.3 },
      { kind: 'mel', inst: 'bell', gain: 0.3, on: 'x.x.', notes: 'A5:16 | .:16 | A5:16 | .:16 | A5:16 | .:16 | D6:16 | .:16' },
      { kind: 'pad', wave: 'choir', cut: 800 },
      { kind: 'arp', pat: '0.2.1.2.0.2.3.2.', inst: 'pluck', gain: 0.4 },
      { kind: 'mel', inst: 'brass', gain: 0.45, on: '.xxx', notes:
        'D5:6 E5:2 F5:4 A5:4 | F5:8 D5:8 | C5:4 F5:4 A5:6 G5:2 | E5:12 C5:4 | ' +
        'D5:6 F5:2 A5:4 D6:4 | Bb5:8 F5:8 | G5:4 Bb5:4 D6:4 Bb5:4 | C#6:8 A5:8' },
      { kind: 'mel', inst: 'flute', gain: 0.35, on: '..x.', notes:
        'A5:16 | F5:16 | A5:16 | G5:16 | F5:16 | D5:16 | G5:16 | E5:16' },
    ],
    // the Lighthouse: snare and toms, a slow hammering stab
    boss: { bpm: 126, add: [CRASH, { kind: 'drum', inst: 'snare', pat: BB, gain: 0.7 }, { kind: 'drum', inst: 'tom', pat: '........x.x.xx..', gain: 0.6 }, { kind: 'stab', pat: 'X.......X...X...', inst: 'brass', gain: 0.4 }] },
  },
  // Hive: home ground, a rail yard under attack. Clanking iron, a steady
  // marching pulse, a determined saw line over it.
  hive: {
    bpm: 122, prog: 'Em C G D Em C Am B', echo: 0.2,
    parts: [
      { kind: 'bass', pat: 'r.r.r.rrr.r.r.ro', len: 0.8 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x...', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.6 },
      { kind: 'drum', inst: 'clank', pat: '..x...x...x..xx.', gain: 0.45 },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.5 },
      { kind: 'pad', cut: 1100 },
      { kind: 'arp', pat: '0.1.2.1.0.1.2.3.', inst: 'pluck', gain: 0.35 },
      { kind: 'mel', inst: 'saw', gain: 0.5, on: '.xxx', notes:
        'E5:4 G5:4 B5:6 A5:2 | G5:8 E5:8 | D5:4 G5:4 B5:4 D6:4 | A5:12 F#5:4 | ' +
        'E5:4 G5:4 B5:4 E6:4 | C6:8 G5:8 | A5:4 C6:4 E6:6 D6:2 | D#6:8 B5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.4, oct: -12, on: '..x.', notes:
        'B4:16 | G4:16 | B4:16 | A4:16 | B4:16 | G4:16 | A4:16 | F#4:16' },
    ],
    // the Hive: a choir and glass over the march, toms rolling under it
    boss: { bpm: 132, add: [CRASH, { kind: 'pad', wave: 'choir', cut: 900 }, { kind: 'drum', inst: 'tom', pat: '....x.x.....xxx.', gain: 0.6 },
      { kind: 'mel', inst: 'glass', gain: 0.3, on: 'x.x.', notes: 'E6:16 | .:16 | G6:16 | .:16 | E6:16 | .:16 | F#6:16 | .:16' }] },
  },
  // Shieldwall: cold and mechanical, a fortress humming with power. A low
  // pulsing bass, clanking hits, a glassy figure turning over it.
  shieldwall: {
    bpm: 116, prog: 'F#m D A E F#m D Bm C#', echo: 0.28,
    parts: [
      { kind: 'bass', pat: 'r..r..r.r..r..r.', len: 1.0 },
      { kind: 'drum', inst: 'kick', pat: 'x.....x...x.....', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.5 },
      { kind: 'drum', inst: 'clank', pat: '...x.......x..x.', gain: 0.4 },
      { kind: 'drum', inst: 'shaker', pat: H8, gain: 0.3 },
      { kind: 'pad', cut: 900 },
      { kind: 'arp', pat: '0.1.2.3.2.1.0.1.', inst: 'glass', gain: 0.28 },
      { kind: 'mel', inst: 'lead', gain: 0.42, on: '.xxx', notes:
        'C#5:6 E5:2 F#5:8 | D5:8 A4:8 | E5:4 A5:4 C#6:6 B5:2 | B5:12 G#5:4 | ' +
        'C#6:6 B5:2 A5:4 F#5:4 | F#5:8 D5:8 | D5:4 F#5:4 B5:6 A5:2 | G#5:8 F5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.38, oct: -12, on: '..x.', notes:
        'F#4:16 | D4:16 | E4:16 | E4:16 | F#4:16 | D4:16 | D4:16 | C#4:16' },
    ],
    // the Aegis: a choir over it, the toms rolling, the glass figure faster
    boss: { bpm: 128, add: [CRASH, { kind: 'pad', wave: 'choir', cut: 1000 }, { kind: 'drum', inst: 'tom', pat: '........x.x.xxx.', gain: 0.6 },
      { kind: 'stab', pat: 'X.....X.....X...', inst: 'brass', gain: 0.35 }] },
  },
  // Prototype: the push on Ulmen with the north finally open. Heroic and
  // bright, D major: a long brass call over driving drums, the strings
  // running underneath. The battery at the substation brings in the timpani
  // and toms.
  prototype: {
    bpm: 138, prog: 'D A Bm G D A G A', echo: 0.16, vol: 0.8,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rrr.or', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x.x.', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: rep(BB, 3) + '....X...X.x.XXXX', gain: 0.6 },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.35 },
      CRASH,
      { kind: 'pad', cut: 1500 },
      { kind: 'arp', pat: '0121012101210121', inst: 'pluck', gain: 0.3 },
      { kind: 'stab', pat: 'X..X..X...X.X...', gain: 0.5, on: 'x..x' },
      // the call: a low horn line first, then the full melody
      { kind: 'mel', inst: 'brass', gain: 0.55, oct: -12, on: 'x...', notes:
        'F#5:8 A5:8 | E5:8 C#5:8 | D5:8 F#5:8 | B4:8 D5:8 | F#5:8 A5:8 | E5:8 A5:8 | D5:8 G5:8 | E5:8 C#5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.8, on: '.xxx', notes:
        'A4:2 D5:2 F#5:4 A5:6 F#5:2 | E5:4 A5:4 C#6:6 B5:2 | B5:4 F#5:2 D5:2 B4:4 D5:4 | G5:6 F#5:2 E5:4 D5:4 | ' +
        'D5:2 F#5:2 A5:4 D6:6 C#6:2 | C#6:4 B5:2 A5:2 E5:4 A5:4 | B5:4 A5:2 G5:2 D6:4 B5:4 | A5:4 C#6:4 E6:8' },
      { kind: 'mel', inst: 'saw', gain: 0.4, oct: -12, on: '..x.', notes:
        'A4:2 D5:2 F#5:4 A5:6 F#5:2 | E5:4 A5:4 C#6:6 B5:2 | B5:4 F#5:2 D5:2 B4:4 D5:4 | G5:6 F#5:2 E5:4 D5:4 | ' +
        'D5:2 F#5:2 A5:4 D6:6 C#6:2 | C#6:4 B5:2 A5:2 E5:4 A5:4 | B5:4 A5:2 G5:2 D6:4 B5:4 | A5:4 C#6:4 E6:8' },
    ],
    // the Ulmen battery: faster, timpani and toms under the brass
    boss: { bpm: 150, add: [{ kind: 'drum', inst: 'timp', pat: 'X.......X...x...', gain: 0.9 },
      { kind: 'drum', inst: 'tom', pat: '............xxx.', gain: 0.6 }, { kind: 'drum', inst: 'kick', pat: '..x.......x.....', gain: 0.7 }] },
  },
  // Aurora: the end of the northern campaign. Driving and cold, a long line
  // over a pulsing bass, the glass figure from the Bureau's labs under it.
  aurora: {
    bpm: 126, prog: 'Bm G D A Bm G Em F#', echo: 0.26,
    parts: [
      { kind: 'bass', pat: 'r.r.r..rr.r.r..r', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x.x.', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.55 },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.35 },
      { kind: 'pad', cut: 1100 },
      { kind: 'arp', pat: '0.1.2.3.4.3.2.1.', inst: 'glass', gain: 0.26 },
      { kind: 'mel', inst: 'lead', gain: 0.44, on: '.xxx', notes:
        'F#5:6 D5:2 B4:8 | G5:4 F#5:4 D5:8 | A5:6 F#5:2 D5:4 E5:4 | E5:8 C#5:8 | ' +
        'F#5:4 B5:4 A5:6 F#5:2 | G5:8 D5:8 | E5:4 G5:4 B5:6 A5:2 | A#5:8 F#5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.36, oct: -12, on: '..x.', notes:
        'B4:16 | G4:16 | D4:16 | A4:16 | B4:16 | G4:16 | E4:16 | F#4:16' },
    ],
    // Aurora itself: choir and timpani, brass hits, everything at once
    boss: { bpm: 140, add: [CRASH, { kind: 'pad', wave: 'choir', cut: 1100 }, { kind: 'drum', inst: 'timp', pat: 'X.......x...x...' },
      { kind: 'stab', pat: 'X.....X.....X.X.', inst: 'brass', gain: 0.4 }, { kind: 'drum', inst: 'tom', pat: '............xxx.', gain: 0.6 }] },
  },
  // ---- 29 · Overture: the great offensive. E minor, a march that keeps
  // gathering: snare and timpani under the barrage, then the brass tune,
  // then everything. Falcon Wing brings Gyrfalcon's call in on the horns.
  overture: {
    bpm: 132, prog: 'Em C G D Em C Am B', echo: 0.14, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rrr.or', len: 0.85 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x.x.', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: rep('x.x.x..xx.x.x.xx', 7) + 'x.xxx.xxX.X.XXXX', gain: 0.45 },
      { kind: 'drum', inst: 'timp', pat: 'X.......x.......', gain: 0.7, on: 'x..x' },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.3, on: '.xxx' },
      CRASH,
      { kind: 'pad', cut: 1300 },
      { kind: 'arp', pat: '0121012101210121', inst: 'pluck', gain: 0.28, on: '.xxx' },
      { kind: 'stab', pat: 'X.....X...X.....', inst: 'brass', gain: 0.45, on: 'xx.x' },
      // the horns state it low, then the full tune over the top
      { kind: 'mel', inst: 'brass', gain: 0.55, oct: -12, on: 'x...', notes:
        'B4:8 G4:8 | C5:8 E5:8 | D5:8 B4:8 | A4:8 F#4:8 | B4:8 E5:8 | E5:8 G5:8 | A4:8 C5:8 | B4:8 D#5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.8, on: '.xxx', notes:
        'E5:2 G5:2 B5:4 B5:2 A5:2 G5:4 | C6:6 B5:2 A5:4 G5:4 | B5:4 D6:4 G5:8 | A5:2 F#5:2 D5:4 F#5:4 A5:4 | ' +
        'E6:6 D6:2 B5:4 G5:4 | C6:4 B5:2 A5:2 G5:4 E5:4 | A5:4 C6:4 E6:4 D6:2 C6:2 | D#6:4 B5:4 F#5:8' },
      { kind: 'mel', inst: 'saw', gain: 0.38, oct: -12, on: '..xx', notes:
        'E5:2 G5:2 B5:4 B5:2 A5:2 G5:4 | C6:6 B5:2 A5:4 G5:4 | B5:4 D6:4 G5:8 | A5:2 F#5:2 D5:4 F#5:4 A5:4 | ' +
        'E6:6 D6:2 B5:4 G5:4 | C6:4 B5:2 A5:2 G5:4 E5:4 | A5:4 C6:4 E6:4 D6:2 C6:2 | D#6:4 B5:4 F#5:8' },
    ],
    // Falcon Wing: faster, choir and toms, and the falcon call on the horns
    boss: { bpm: 146, add: [{ kind: 'pad', wave: 'choir', cut: 1200 }, { kind: 'drum', inst: 'tom', pat: '............xxx.', gain: 0.6 },
      { kind: 'mel', inst: 'brass', gain: 0.6, oct: -12, on: 'x.x.', notes:
        'E5:2 B5:6 A5:1 G5:1 F#5:2 E5:4 | G5:2 E5:2 C5:4 D5:2 E5:2 G5:4 | F#5:2 A5:6 G5:1 F#5:1 E5:2 D5:4 | D#5:4 F#5:4 B5:8 | ' +
        'E6:4 B5:2 G5:2 E5:4 B4:4 | C5:2 E5:2 G5:2 C6:6 B5:2 A5:2 | A5:4 G5:2 F#5:2 E5:4 C5:4 | B4:2 D#5:2 F#5:2 A5:2 B5:8' }] },
  },
  // Seawall: grey swell under a rolling glass arp, the horns going in with the boats
  seawall: {
    bpm: 128, prog: 'Dm Bb F C Dm Bb Gm A', echo: 0.2, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r..rr.r.r..rr.or', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x.....x.x.......', gain: 0.8 },
      { kind: 'drum', inst: 'snare', pat: rep('....x.......x...', 7) + '....x.....x.xxxx', gain: 0.45, on: '.xxx' },
      { kind: 'drum', inst: 'timp', pat: 'X.......X.......', gain: 0.55, on: 'x.x.' },
      { kind: 'drum', inst: 'hat', pat: H16, gain: 0.18, on: '.xxx' },
      CRASH,
      { kind: 'pad', cut: 1100 },
      { kind: 'arp', pat: '0123210123210121', inst: 'glass', gain: 0.26 },
      { kind: 'mel', inst: 'brass', gain: 0.5, oct: -12, on: 'x.x.', notes:
        'D5:8 F5:8 | D5:8 Bb4:8 | C5:8 A4:8 | C5:8 E5:8 | F5:8 A5:8 | F5:8 D5:8 | G5:8 D5:8 | E5:8 C#5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.75, on: '.xxx', notes:
        'A4:4 D5:4 F5:6 E5:2 | F5:4 D5:2 Bb4:2 D5:8 | C5:4 F5:4 A5:6 G5:2 | E5:4 G5:4 C6:4 G5:4 | ' +
        'A5:6 F5:2 D6:4 A5:4 | Bb5:4 A5:2 G5:2 F5:4 D5:4 | G5:4 Bb5:4 D6:4 C6:2 Bb5:2 | A5:4 C#6:4 E6:4 A5:4' },
      { kind: 'mel', inst: 'flute', gain: 0.3, on: '..xx', notes:
        'A5:4 D6:4 F6:6 E6:2 | F6:4 D6:2 Bb5:2 D6:8 | C6:4 F6:4 A6:6 G6:2 | E6:4 G6:4 C7:4 G6:4 | ' +
        'A6:6 F6:2 D7:4 A6:4 | Bb6:4 A6:2 G6:2 F6:4 D6:4 | G6:4 Bb6:4 D7:4 C7:2 Bb6:2 | A6:4 C#7:4 E7:4 A6:4' },
    ],
    // the Lindwurm: faster, choir, toms and stabs, the tune pushed up an octave
    boss: { bpm: 144, add: [{ kind: 'pad', wave: 'choir', cut: 1200 }, { kind: 'drum', inst: 'tom', pat: '..........x.xxx.', gain: 0.6 },
      { kind: 'stab', pat: 'X..X..X...X..X..', inst: 'brass', gain: 0.4, on: 'x.xx' },
      { kind: 'mel', inst: 'saw', gain: 0.4, on: 'xxxx', notes:
        'D5:2 F5:2 A5:4 D6:4 C6:2 A5:2 | Bb5:4 F5:4 D5:4 F5:4 | A5:2 C6:2 F6:4 E6:2 C6:2 A5:4 | G5:4 E5:2 C5:2 E5:4 G5:4 | ' +
        'A5:4 D6:4 F6:4 E6:2 D6:2 | D6:4 Bb5:4 F5:4 D6:4 | G5:2 Bb5:2 D6:4 G6:4 F6:2 E6:2 | E6:4 C#6:4 A5:8' }] },
  },
  // Ringrail: a running engine of a tune, the hats chugging like wheels on rail joints
  ringrail: {
    bpm: 140, prog: 'Am F C G Am F E E', echo: 0.12, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rrr.rr', len: 0.7 },
      { kind: 'drum', inst: 'kick', pat: 'x..x..x.x..x..x.', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: rep('....x.......x...', 7) + '....x...x.x.xxxx', gain: 0.5 },
      { kind: 'drum', inst: 'hat', pat: 'xoxoxoxoxoxoxoxo', gain: 0.3 },
      { kind: 'drum', inst: 'timp', pat: 'X...............', gain: 0.6, on: 'x...' },
      CRASH,
      { kind: 'pad', cut: 1200 },
      { kind: 'arp', pat: '0120012001200120', inst: 'pluck', gain: 0.26, on: '.xxx' },
      { kind: 'mel', inst: 'brass', gain: 0.5, oct: -12, on: 'x.x.', notes:
        'A4:8 C5:8 | F4:8 A4:8 | E4:8 G4:8 | D4:8 B4:8 | A4:8 E5:8 | F4:8 C5:8 | E4:8 B4:8 | G#4:8 E4:8' },
      { kind: 'mel', inst: 'brass', gain: 0.78, on: '.xxx', notes:
        'E5:4 A5:4 C6:4 B5:2 A5:2 | C6:6 A5:2 F5:4 A5:4 | G5:4 C6:4 E6:4 D6:2 C6:2 | D6:6 B5:2 G5:8 | ' +
        'E6:4 C6:2 A5:2 E5:4 A5:4 | F5:4 A5:4 C6:4 F6:4 | E6:4 D6:2 C6:2 B5:4 G#5:4 | E5:4 G#5:4 B5:8' },
    ],
    // the Ring Guard: faster, choir, toms and stabs, a saw on the tune
    boss: { bpm: 154, add: [{ kind: 'pad', wave: 'choir', cut: 1200 }, { kind: 'drum', inst: 'tom', pat: '............xxxx', gain: 0.6 },
      { kind: 'stab', pat: 'X..X..X.X..X..X.', inst: 'brass', gain: 0.4, on: 'x.xx' },
      { kind: 'mel', inst: 'saw', gain: 0.38, oct: -12, on: 'xxxx', notes:
        'E5:4 A5:4 C6:4 B5:2 A5:2 | C6:6 A5:2 F5:4 A5:4 | G5:4 C6:4 E6:4 D6:2 C6:2 | D6:6 B5:2 G5:8 | ' +
        'E6:4 C6:2 A5:2 E5:4 A5:4 | F5:4 A5:4 C6:4 F6:4 | E6:4 D6:2 C6:2 B5:4 G#5:4 | E5:4 G#5:4 B5:8' }] },
  },

  // ---- 32 · Scorched Earth: the Vorn valley burning. C minor, smouldering
  // and martial; at the dam Gyrfalcon's call comes in over it, a step down.
  scorched: {
    bpm: 132, prog: 'Cm Ab Bb G Cm Ab Fm G', echo: 0.18, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r..r..r.r..r.ro.', len: 0.8 },
      { kind: 'drum', inst: 'kick', pat: 'x..x....x..x....', gain: 0.8 },
      { kind: 'drum', inst: 'snare', pat: rep(BB, 7) + '....x...x.xxxxxx', gain: 0.45, on: '.xxx' },
      { kind: 'drum', inst: 'timp', pat: 'X.......X..X....', gain: 0.55 },
      { kind: 'drum', inst: 'shaker', pat: H16, gain: 0.25, on: 'x.xx' },
      CRASH,
      { kind: 'pad', cut: 900 },
      { kind: 'arp', pat: '0..1..2.0..1..2.', inst: 'pluck', gain: 0.3 },
      { kind: 'mel', inst: 'brass', gain: 0.5, oct: -12, on: 'x.x.', notes:
        'G4:8 C5:8 | Ab4:8 C5:8 | Bb4:8 D5:8 | B4:8 D5:8 | G4:8 Eb5:8 | Ab4:8 Eb5:8 | F4:8 Ab4:8 | G4:8 B4:8' },
      { kind: 'mel', inst: 'brass', gain: 0.75, on: '.xxx', notes:
        'C5:4 Eb5:4 G5:6 F5:2 | Eb5:4 C5:4 Ab4:8 | Bb4:4 D5:4 F5:6 Eb5:2 | D5:4 B4:4 G4:8 | ' +
        'C5:4 G5:4 C6:6 Bb5:2 | Ab5:4 G5:2 F5:2 Eb5:8 | F5:4 Ab5:4 C6:4 Ab5:4 | G5:4 F5:2 D5:2 B4:8' },
    ],
    // the dam: faster, choir and toms, and his theme on a saw
    boss: { bpm: 148, add: [{ kind: 'pad', wave: 'choir', cut: 1200 }, { kind: 'drum', inst: 'tom', pat: '............xxxx', gain: 0.6 },
      { kind: 'mel', inst: 'saw', gain: 0.55, vib: 10, on: 'x.xx', notes:
        'C5:2 G5:6 F5:1 Eb5:1 D5:2 C5:4 | Eb5:2 C5:2 Ab4:4 Bb4:2 C5:2 Eb5:4 | D5:2 F5:6 Eb5:1 D5:1 C5:2 Bb4:4 | B4:4 D5:4 G5:8 | ' +
        'C6:4 G5:2 Eb5:2 C5:4 G4:4 | Ab4:2 C5:2 Eb5:2 Ab5:6 G5:2 F5:2 | F5:4 Eb5:2 D5:2 C5:4 Ab4:4 | G4:2 B4:2 D5:2 F5:2 G5:8' }] },
  },
  // Cloudbreak: high and cold at dawn, a long soaring line over open chords
  cloudbreak: {
    bpm: 120, prog: 'Dm7 Bbmaj7 Fmaj7 A Dm7 Gm7 Bbmaj7 A', echo: 0.34, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r.......r.r.....', len: 0.9 },
      { kind: 'drum', inst: 'kick', pat: 'x.......x..x....', gain: 0.75 },
      { kind: 'drum', inst: 'snare', pat: BB, gain: 0.5, on: '.xxx' },
      { kind: 'drum', inst: 'hat', pat: H8, gain: 0.25, on: '.xxx' },
      { kind: 'drum', inst: 'shaker', pat: H16, gain: 0.18, on: '..xx' },
      CRASH,
      { kind: 'pad', cut: 1600 },
      { kind: 'arp', pat: '0121012101210121', inst: 'pluck', gain: 0.24 },
      { kind: 'mel', inst: 'brass', gain: 0.5, oct: -12, on: 'x.x.', notes:
        'D5:8 F5:8 | D5:8 F5:8 | C5:8 A4:8 | E5:8 C#5:8 | F5:8 A5:8 | G5:8 D5:8 | F5:8 D5:8 | E5:8 C#5:8' },
      { kind: 'mel', id: 'lead', inst: 'saw', gain: 0.6, vib: 8, on: '.xxx', notes:
        'A5:6 F5:2 D5:4 E5:4 | F5:6 D5:2 Bb4:8 | C5:4 F5:4 A5:6 G5:2 | E5:8 C#5:4 A4:4 | ' +
        'D6:6 C6:2 A5:4 F5:4 | Bb5:6 A5:2 G5:4 D5:4 | F5:4 G5:2 A5:2 Bb5:4 D6:4 | C#6:6 A5:2 E5:8' },
      { kind: 'mel', id: 'leadBell', inst: 'bell', gain: 0.25, on: '..xx', notes:
        'A5:6 F5:2 D5:4 E5:4 | F5:6 D5:2 Bb4:8 | C5:4 F5:4 A5:6 G5:2 | E5:8 C#5:4 A4:4 | ' +
        'D6:6 C6:2 A5:4 F5:4 | Bb5:6 A5:2 G5:4 D5:4 | F5:4 G5:2 A5:2 Bb5:4 D6:4 | C#6:6 A5:2 E5:8' },
    ],
    // the Zenith and Falcon Wing: faster, choir and toms, and his theme on the
    // horns (the sortie's own soaring line steps aside for it: the two at once
    // sounded like two tracks playing)
    boss: { bpm: 144, drop: ['lead', 'leadBell'], add: [{ kind: 'pad', wave: 'choir', cut: 1300 }, { kind: 'drum', inst: 'tom', pat: '............xxxx', gain: 0.6 },
      { kind: 'mel', inst: 'brass', gain: 0.6, on: 'x.x.', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' }] },
  },  // Last Light: night over Hohenwacht. A heartbeat and a grieving flute that
  // turns to resolve; the Nachtwache brings the choir and the toms
  lastlight: {
    bpm: 96, prog: 'Bm:2 G:2 D:2 F#sus4 F#', echo: 0.4, vol: 1.1,
    parts: [
      { id: 'pulse', kind: 'bass', pat: 'r...r...r...r...', len: 0.6, gain: 0.7 },
      { kind: 'drum', inst: 'kick', pat: 'x..x....x..x....', gain: 0.6 },
      { kind: 'drum', inst: 'rim', pat: '....x.......x...', gain: 0.35, on: '.xxx' },
      { kind: 'drum', inst: 'hat', pat: '..x...x...x...x.', gain: 0.22, on: '..xx' },
      { kind: 'pad', cut: 800, gain: 0.8 },
      { kind: 'arp', pat: '0.2.1.2.0.2.1.2.', inst: 'glass', gain: 0.32 },
      { kind: 'mel', inst: 'flute', gain: 0.6, on: 'x.x.', notes:
        'F#5:8 D5:4 E5:4 | F#5:12 .:4 | G5:8 B5:4 A5:4 | G5:12 .:4 | F#5:4 A5:4 D6:8 | C#6:4 B5:4 A5:8 | B5:8 A5:8 | A#5:16' },
      { kind: 'mel', inst: 'brass', gain: 0.5, oct: -12, on: '.x.x', notes:
        'B4:16 | D5:16 | B4:16 | G4:16 | A4:16 | F#4:16 | B4:16 | A#4:16' },
      { kind: 'mel', inst: 'saw', gain: 0.4, vib: 6, on: '.x.x', notes:
        'F#5:8 D5:4 E5:4 | F#5:12 .:4 | G5:8 B5:4 A5:4 | G5:12 .:4 | F#5:4 A5:4 D6:8 | C#6:4 B5:4 A5:8 | B5:8 A5:8 | A#5:16' },
    ],
    boss: { bpm: 126, drop: ['pulse'], add: [
      { kind: 'bass', pat: 'r.r.r.r.r.r.r.r.', gain: 0.8, len: 0.8 },
      { kind: 'drum', inst: 'snare', pat: '....x.......x...', gain: 0.55 },
      { kind: 'drum', inst: 'tom', pat: '............xxxx', gain: 0.55 },
      { kind: 'pad', wave: 'choir', cut: 1200 },
      { kind: 'mel', inst: 'brass', gain: 0.55, on: 'x.x.', notes:
        'B4:4 D5:4 F#5:8 | E5:4 D5:4 B4:8 | B4:4 D5:4 G5:8 | F#5:4 E5:4 D5:8 | A4:4 D5:4 F#5:8 | A5:4 G5:4 F#5:8 | E5:8 F#5:8 | A#4:4 C#5:4 F#5:8' }] },
  },
  // Hohenwacht: everyone goes in. C minor, the full band, horns over timpani
  hohenwacht: {
    bpm: 140, prog: 'Cm Ab Eb Bb Cm Ab Fm G', echo: 0.14, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rrr.or', len: 0.85 },
      { kind: 'drum', inst: 'kick', pat: 'x...x...x...x.x.', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: rep('....x.......x..x', 7) + '....x.x.xxXXXXXX', gain: 0.5 },
      { kind: 'drum', inst: 'timp', pat: 'X.......X...x...', gain: 0.7, on: 'x.xx' },
      { kind: 'drum', inst: 'hat', pat: H16, gain: 0.2, on: '.xxx' },
      CRASH,
      { kind: 'pad', cut: 1300 },
      { kind: 'arp', pat: '0121012101210121', inst: 'pluck', gain: 0.26, on: '.xxx' },
      { kind: 'stab', pat: 'X.....X...X.....', inst: 'brass', gain: 0.45, on: 'x.xx' },
      { kind: 'mel', inst: 'brass', gain: 0.55, oct: -12, on: 'x...', notes:
        'C5:8 G4:8 | Ab4:8 C5:8 | Eb5:8 Bb4:8 | D5:8 F4:8 | C5:8 Eb5:8 | Ab4:8 C5:8 | F4:8 Ab4:8 | G4:8 B4:8' },
      { kind: 'mel', inst: 'brass', gain: 0.8, on: '.xxx', notes:
        'G5:4 C6:4 D6:2 Eb6:2 D6:4 | C6:6 Bb5:2 Ab5:4 G5:4 | Bb5:4 Eb6:4 G5:8 | F5:2 G5:2 Bb5:4 D6:8 | ' +
        'C6:4 G5:2 Ab5:2 Bb5:4 C6:4 | Eb6:6 D6:2 C6:4 Ab5:4 | F5:4 Ab5:4 C6:4 Bb5:2 Ab5:2 | B5:4 D6:4 G5:8' },
      { kind: 'mel', inst: 'saw', gain: 0.36, oct: -12, on: '..xx', notes:
        'G5:4 C6:4 D6:2 Eb6:2 D6:4 | C6:6 Bb5:2 Ab5:4 G5:4 | Bb5:4 Eb6:4 G5:8 | F5:2 G5:2 Bb5:4 D6:8 | ' +
        'C6:4 G5:2 Ab5:2 Bb5:4 C6:4 | Eb6:6 D6:2 C6:4 Ab5:4 | F5:4 Ab5:4 C6:4 Bb5:2 Ab5:2 | B5:4 D6:4 G5:8' },
    ],
    // the Crown: faster, choir, toms, and the horns answering the tune
    boss: { bpm: 152, add: [{ kind: 'pad', wave: 'choir', cut: 1200 }, { kind: 'drum', inst: 'tom', pat: '............xxxx', gain: 0.6 },
      { kind: 'mel', inst: 'brass', gain: 0.6, oct: -12, on: 'x.x.', notes:
        'C5:2 Eb5:2 G5:4 C6:4 G5:4 | Ab5:4 G5:2 F5:2 Eb5:8 | Eb5:2 G5:2 Bb5:4 Eb6:8 | D6:4 Bb5:4 F5:8 | ' +
        'C6:4 Bb5:2 Ab5:2 G5:4 Eb5:4 | C5:2 Eb5:2 Ab5:4 C6:8 | Ab5:4 F5:2 Ab5:2 C6:8 | B5:2 G5:2 D5:4 G5:8' }] },
  },
  // ---- 36 · Stormwake: the last night. D minor, the storm in the drums. At
  // the Wacht the tune drops out and Gyrfalcon's call comes in over it all,
  // with the choir.
  stormwake: {
    bpm: 146, prog: 'Dm Bb F C Dm Bb Gm A', echo: 0.16, vol: 0.85,
    parts: [
      { kind: 'bass', pat: 'r.rrr.rrr.rro.rr', len: 0.8 },
      { kind: 'drum', inst: 'kick', pat: 'x..x..x.x..x..x.', gain: 0.85 },
      { kind: 'drum', inst: 'snare', pat: rep('....x.......x...', 7) + '....x.x.xxXXxxXX', gain: 0.5 },
      { kind: 'drum', inst: 'timp', pat: 'X.......X.......', gain: 0.7, on: 'x.xx' },
      { kind: 'drum', inst: 'hat', pat: H16, gain: 0.18, on: '.xxx' },
      CRASH,
      { kind: 'pad', cut: 1100 },
      { kind: 'arp', pat: '0120012001200120', inst: 'pluck', gain: 0.28, on: '.xxx' },
      { kind: 'stab', pat: 'X.......X.....X.', inst: 'brass', gain: 0.4, on: 'x.xx' },
      { id: 'tune', kind: 'mel', inst: 'brass', gain: 0.75, on: '.xxx', notes:
        'A5:4 D6:4 E6:2 F6:2 E6:4 | D6:6 C6:2 Bb5:4 A5:4 | C6:4 F6:4 A5:8 | G5:2 A5:2 C6:4 E6:8 | ' +
        'D6:4 A5:2 Bb5:2 C6:4 D6:4 | F6:6 E6:2 D6:4 Bb5:4 | G5:4 Bb5:4 D6:4 C6:2 Bb5:2 | C#6:4 E6:4 A5:8' },
      { id: 'tune2', kind: 'mel', inst: 'saw', gain: 0.34, oct: -12, on: '..xx', notes:
        'A5:4 D6:4 E6:2 F6:2 E6:4 | D6:6 C6:2 Bb5:4 A5:4 | C6:4 F6:4 A5:8 | G5:2 A5:2 C6:4 E6:8 | ' +
        'D6:4 A5:2 Bb5:2 C6:4 D6:4 | F6:6 E6:2 D6:4 Bb5:4 | G5:4 Bb5:4 D6:4 C6:2 Bb5:2 | C#6:4 E6:4 A5:8' },
    ],
    // the Mk2: his chords and his call, the choir and toms under it
    boss: { bpm: 154, prog: 'Dm Bb C A Dm Bb Gm7 A7', drop: ['tune', 'tune2'], add: [{ kind: 'pad', wave: 'choir', cut: 1200 },
      { kind: 'drum', inst: 'tom', pat: '............xxxx', gain: 0.6 },
      { kind: 'mel', inst: 'saw', gain: 0.7, vib: 10, notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' },
      { kind: 'mel', inst: 'brass', gain: 0.55, oct: -12, on: 'x.x.', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' },
      { kind: 'mel', inst: 'bell', gain: 0.4, on: '.x.x', notes:
        'D5:2 A5:6 G5:1 F5:1 E5:2 D5:4 | F5:2 D5:2 Bb4:4 C5:2 D5:2 F5:4 | E5:2 G5:6 F5:1 E5:1 D5:2 C5:4 | C#5:4 E5:4 A5:8 | ' +
        'D6:4 A5:2 F5:2 D5:4 A4:4 | Bb4:2 D5:2 F5:2 Bb5:6 A5:2 G5:2 | G5:4 F5:2 E5:2 D5:4 Bb4:4 | A4:2 C#5:2 E5:2 G5:2 A5:8' }] },
  },

  // ---- The ending: Harrow, the morning after. D major and slow; a flute,
  // bells, the horns holding long notes underneath.
  ending: {
    bpm: 72, prog: 'D A Bm G D A G A', echo: 0.35, vol: 1.1, noBoss: true,
    parts: [
      { kind: 'bass', pat: 'r-------o-------', gain: 0.5 },
      { kind: 'drum', inst: 'timp', pat: 'X...............', gain: 0.4, on: '..xx' },
      { kind: 'drum', inst: 'shaker', pat: '..x...x...x...x.', gain: 0.4, on: '.xxx' },
      { kind: 'pad', cut: 900, gain: 0.9 },
      { kind: 'arp', pat: '0..1..2..1..0...', inst: 'pluck', gain: 0.5 },
      { kind: 'mel', inst: 'flute', gain: 0.6, notes:
        'F#5:4 A5:4 D6:8 | E6:4 C#6:4 A5:8 | B5:4 D6:4 F#6:6 E6:2 | D6:4 B5:4 G5:8 | ' +
        'A5:4 F#5:4 D5:4 F#5:4 | E5:4 A5:4 C#6:8 | B5:2 A5:2 G5:4 B5:4 D6:4 | C#6:8 E6:4 A5:4' },
      { kind: 'mel', inst: 'bell', gain: 0.35, oct: 12, on: '.x.x', notes:
        'F#5:4 A5:4 D6:8 | E6:4 C#6:4 A5:8 | B5:4 D6:4 F#6:6 E6:2 | D6:4 B5:4 G5:8 | ' +
        'A5:4 F#5:4 D5:4 F#5:4 | E5:4 A5:4 C#6:8 | B5:2 A5:2 G5:4 B5:4 D6:4 | C#6:8 E6:4 A5:4' },
      { kind: 'mel', inst: 'brass', gain: 0.32, oct: -12, on: '..xx', notes:
        'D5:16 | C#5:16 | B4:16 | G4:16 | D5:16 | E5:16 | D5:16 | C#5:16' },
    ],
  },
};
