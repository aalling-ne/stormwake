'use strict';
// ---------------------------------------------------------------------------
// Sfx: every sound and the music are synthesized with Web Audio (no files).
// The AudioContext is created on the first click (browsers require a gesture).
// ---------------------------------------------------------------------------

const Sfx = (() => {
  let ac = null, master, sfxBus, musBus, noiseBuf, echoSend;
  let muted = false;
  try { muted = localStorage.getItem('stormwake.muted') === '1'; } catch (e) { /* ignore */ }
  const last = {};
  const VOL = 0.8;

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    master = ac.createGain();
    master.gain.value = muted ? 0 : VOL;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    musBus = ac.createGain(); musBus.gain.value = 0.3; musBus.connect(master);
    // a soft echo under the music: each track sets how much (echo in its score)
    echoSend = ac.createGain(); echoSend.gain.value = 0;
    const dl = ac.createDelay(1), fb = ac.createGain(), damp = ac.createBiquadFilter(), wet = ac.createGain();
    dl.delayTime.value = 0.31; fb.gain.value = 0.34; damp.type = 'lowpass'; damp.frequency.value = 2200; wet.gain.value = 0.7;
    musBus.connect(echoSend); echoSend.connect(dl); dl.connect(damp); damp.connect(fb); fb.connect(dl); damp.connect(wet); wet.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(tickMusic, 25);
  }

  function ok(key, gapMs) {
    const t = performance.now();
    if (last[key] && t - last[key] < gapMs) return false;
    last[key] = t;
    return true;
  }

  function noise(dur, type, freq, q, gain, t0, freqEnd, bus = sfxBus) {
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t0, Math.random() * 1.5); src.stop(t0 + dur + 0.05);
  }

  function tone(type, f0, f1, dur, gain, t0, bus = sfxBus, attack = 0.005) {
    const o = ac.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }

  // ---------------- music: tiny step sequencer ----------------
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  let song = null, songName = null, step = 0, nextT = 0;
  let pending;   // a song waiting for the next bar line (undefined: none)

  function bass(t, m, dur, gain = 0.32) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6;
    f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(260, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function kick(t, gain = 0.9) { tone('sine', 140, 42, 0.16, gain, t, musBus, 0.002); }
  function snare(t, gain = 0.32) {
    noise(0.13, 'highpass', 1400, 0.6, gain, t, null, musBus);
    tone('triangle', 200, 120, 0.08, gain * 0.5, t, musBus);
  }
  function hat(t, gain = 0.07, dur = 0.035) { noise(dur, 'highpass', 7500, 0.5, gain, t, null, musBus); }
  function pad(t, notes, dur, gain = 0.035, cutoff = 1000) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.7;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.6, dur * 0.3));
    g.gain.setValueAtTime(gain, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g); g.connect(musBus);
    for (const m of notes) {
      for (const det of [-7, 7]) {
        const o = ac.createOscillator(); o.type = 'sawtooth';
        o.frequency.value = mtof(m); o.detune.value = det;
        o.connect(f); o.start(t); o.stop(t + dur + 0.05);
      }
    }
  }
  function lead(t, m, dur, gain = 0.05) {
    const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = mtof(m);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function bell(t, m, gain = 0.05) {
    tone('sine', mtof(m), null, 1.6, gain, t, musBus, 0.004);
    tone('sine', mtof(m) * 2.01, null, 0.7, gain * 0.4, t, musBus, 0.004);
  }

  // --- more voices for the mission scores (see js/tracks.js)
  // a held melody note: a square, saw or triangle with an optional vibrato
  function voice(t, m, dur, gain, wave = 'square', vib = 0, cutoff = 2600, attack = 0.012) {
    const o = ac.createOscillator(); o.type = wave; o.frequency.value = mtof(m);
    if (vib) {
      const l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + Math.min(0.35, dur * 0.6));
      l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + dur + 0.05);
    }
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + Math.max(attack, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); f.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.03);
  }
  // brass: two detuned saws through a filter that opens as the note speaks
  function brass(t, m, dur, gain) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1.5;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2600, t + 0.07);
    f.frequency.exponentialRampToValueAtTime(1300, t + Math.max(0.12, dur * 0.8));
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.035);
    g.gain.setValueAtTime(gain * 0.8, t + Math.max(0.05, dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    f.connect(g); g.connect(musBus);
    for (const det of [-9, 9]) {
      const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 0.08);
    }
  }
  // a soft, breathy flute: sine and a little triangle, slow attack, vibrato
  function flute(t, m, dur, gain) {
    voice(t, m, dur, gain, 'sine', 14, 3000, 0.07);
    voice(t, m, dur, gain * 0.25, 'triangle', 14, 1800, 0.09);
    if (dur > 0.2) noise(Math.min(0.12, dur), 'bandpass', mtof(m) * 2, 3, gain * 0.25, t, null, musBus);
  }
  // plucked string: a triangle that falls away quickly
  function pluck(t, m, dur, gain) {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
    const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = mtof(m);
    const f = ac.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.25);
    const g = ac.createGain(), g2 = ac.createGain(); g2.gain.value = 0.25;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.18, Math.min(dur, 0.6)));
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(musBus);
    o.start(t); o2.start(t); o.stop(t + 0.65); o2.stop(t + 0.65);
  }
  // glass: a pure tone with a ghostly twelfth, cold and short
  function glass(t, m, gain) {
    tone('sine', mtof(m), null, 0.9, gain, t, musBus, 0.003);
    tone('sine', mtof(m) * 3, null, 0.35, gain * 0.3, t, musBus, 0.003);
  }
  // choir: a slow wash of triangles with vibrato and a vowel-ish band
  function choir(t, notes, dur, gain) {
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(1.0, dur * 0.4));
    g.gain.setValueAtTime(gain, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    f.connect(g); g.connect(musBus);
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 4.6; lg.gain.value = 9;
    l.connect(lg); l.start(t); l.stop(t + dur + 0.05);
    for (const m of notes) for (const det of [-6, 6]) {
      const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m); o.detune.value = det;
      lg.connect(o.detune); o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  // percussion
  const DRUM = {
    kick: (t, g) => kick(t, 0.9 * g),
    snare: (t, g) => snare(t, 0.32 * g),
    hat: (t, g) => hat(t, 0.06 * g),
    ohat: (t, g) => hat(t, 0.05 * g, 0.2),
    shaker: (t, g) => noise(0.05, 'highpass', 9000, 0.4, 0.035 * g, t, null, musBus),
    rim: (t, g) => { noise(0.025, 'bandpass', 1900, 5, 0.18 * g, t, null, musBus); tone('square', 820, 600, 0.02, 0.025 * g, t, musBus, 0.001); },
    clap: (t, g) => { for (let k = 0; k < 3; k++) noise(0.05 + k * 0.02, 'bandpass', 1300, 1.2, 0.2 * g, t + k * 0.011, null, musBus); },
    tom: (t, g) => tone('sine', 170, 82, 0.28, 0.6 * g, t, musBus, 0.002),
    timp: (t, g) => { tone('sine', 92, 68, 0.75, 0.75 * g, t, musBus, 0.004); noise(0.18, 'lowpass', 400, 0.7, 0.2 * g, t, null, musBus); },
    clank: (t, g) => { noise(0.07, 'bandpass', 3100, 9, 0.35 * g, t, null, musBus); tone('square', 630, 540, 0.05, 0.03 * g, t, musBus, 0.001); },
    crash: (t, g) => noise(1.4, 'highpass', 4800, 0.5, 0.09 * g, t, null, musBus),
    roll: (t, g, spb) => { snare(t, 0.22 * g); snare(t + spb / 2, 0.26 * g); },
    sonar: (t, g) => { tone('sine', mtof(88), null, 2.4, 0.05 * g, t, musBus, 0.004); tone('sine', mtof(88) * 1.5, null, 0.6, 0.012 * g, t, musBus, 0.004); },
    riser: (t, g, spb) => noise(spb * 16, 'bandpass', 300, 1.5, 0.05 * g, t, 3800, musBus),
    wind: (t, g, spb) => noise(spb * 32, 'lowpass', 500, 0.8, 0.05 * g, t, 1400, musBus),
  };
  const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pcOf = s => (NOTE_PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12;
  function noteNum(s) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(s);
    if (!m) throw new Error('bad note ' + s);
    return 12 * (+m[3] + 1) + NOTE_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const QUAL = {
    '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7],
    dim: [0, 3, 6], aug: [0, 4, 8], 5: [0, 7, 12], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9],
  };
  // 'F#m7' -> a bass root between E2 and Eb3 and the chord voiced from G3 up
  function chordOf(sym) {
    const m = /^([A-G][#b]?)([a-z0-9]*)$/.exec(sym);
    if (!m || !QUAL[m[2]]) throw new Error('bad chord ' + sym);
    const pc = pcOf(m[1]), iv = QUAL[m[2]];
    let base = 48 + pc; while (base < 55) base += 12;
    return { root: 40 + ((pc - 4 + 12) % 12), iv, notes: iv.map(i => base + i) };
  }
  // 'Am F:2 C G' -> one chord per bar
  function progOf(s) {
    const out = [];
    for (const tok of s.trim().split(/\s+/)) { const [c, n] = tok.split(':'); for (let k = 0; k < (+n || 1); k++) out.push(chordOf(c)); }
    return out;
  }
  // 'D5:4 A5:2 .:2 | ...' -> notes keyed by their starting sixteenth
  function melOf(s) {
    const ev = new Map(); let at = 0;
    for (const tok of s.trim().split(/\s+/)) {
      if (tok === '|') continue;
      const [n, l] = tok.split(':'), len = +l || 2;
      if (n !== '.') ev.set(at, { m: noteNum(n), len });
      at += len;
    }
    return { ev, len: at };
  }
  const MEL = {
    lead: (t, m, d, g, p) => voice(t, m, d, g, 'square', p.vib || 0, p.cut || 2600),
    saw: (t, m, d, g, p) => voice(t, m, d, g, 'sawtooth', p.vib == null ? 10 : p.vib, p.cut || 2400),
    tri: (t, m, d, g, p) => voice(t, m, d, g, 'triangle', p.vib || 0, 4000),
    brass: (t, m, d, g) => brass(t, m, d, g),
    flute: (t, m, d, g) => flute(t, m, d, g),
    pluck: (t, m, d, g) => pluck(t, m, d, g),
    bell: (t, m, d, g) => bell(t, m, g),
    glass: (t, m, d, g) => glass(t, m, g),
  };
  const onIn = (p, cyc) => !p.on || p.on[cyc % p.on.length] === 'x';

  // A score from js/tracks.js -> a song for the sequencer. Parts:
  //   bass  pat: r root, o octave, f fifth, F fifth up, t third, 7 seventh, - hold
  //   drum  inst + pat: x hit, X accent, o ghost
  //   pad   the bar's chord held (wave saw or choir), every n bars
  //   arp   pat of chord-tone digits (0 1 2 3 ...), rate in sixteenths
  //   mel   a melody line (see melOf) on a voice
  //   stab  the chord, short, on the pattern's hits
  //   on    which cycles of the progression a part plays in, e.g. '.xx.'
  function compile(def) {
    const bars = progOf(def.prog), nb = bars.length;
    const parts = def.parts.map(p => p.kind === 'mel' ? Object.assign({}, p, { M: melOf(p.notes) }) : p);
    return {
      bpm: def.bpm, echo: def.echo == null ? 0.12 : def.echo, vol: def.vol || 1, bars: nb, mels: parts.filter(p => p.M).map(p => p.M.len),
      step(s, t, spb) {
        const bar = Math.floor(s / 16), i = s % 16, c = bars[bar % nb], cyc = Math.floor(bar / nb);
        for (const p of parts) {
          if (!onIn(p, cyc)) continue;
          const g = p.gain == null ? 1 : p.gain;
          switch (p.kind) {
            case 'bass': {
              const pat = p.pat, k = s % pat.length, ch = pat[k];
              if (ch === '.' || ch === '-') break;
              let hold = 0; while (pat[(k + hold + 1) % pat.length] === '-' && hold < pat.length) hold++;
              const off = { r: 0, o: 12, f: 7, F: 19, t: c.iv[1], 7: c.iv[3] || 10 }[ch] || 0;
              const dur = hold ? (hold + 1) * spb * 0.95 : (p.len || 1.6) * spb;
              bass(t, c.root + (p.oct == null ? -12 : p.oct) + off, dur, 0.3 * g);
              break;
            }
            case 'drum': {
              if (p.cycle) { if (s % (nb * 16) === 0) DRUM[p.inst](t, g, spb); break; }
              const ch = p.pat[s % p.pat.length];
              if (ch === 'x' || ch === 'X' || ch === 'o') DRUM[p.inst](t, g * (ch === 'X' ? 1.4 : ch === 'o' ? 0.45 : 1), spb);
              break;
            }
            case 'pad': {
              const ev = p.every || 1;
              if (i !== 0 || bar % ev) break;
              const notes = c.notes.map(n => n + (p.oct || 0)), dur = spb * 16 * ev;
              if (p.wave === 'choir') choir(t, notes, dur, 0.03 * g);
              else pad(t, notes, dur, 0.026 * g, p.cut || 1100);
              break;
            }
            case 'arp': {
              const rate = p.rate || 1;
              if (s % rate) break;
              const ch = p.pat[(s / rate) % p.pat.length];
              if (ch === '.') break;
              const d = +ch, n = c.notes, m = n[d % n.length] + 12 * Math.floor(d / n.length) + (p.oct == null ? 12 : p.oct);
              MEL[p.inst || 'pluck'](t, m, (p.len || 1.5) * spb * rate, 0.04 * g, p);
              break;
            }
            case 'mel': {
              const e = p.M.ev.get(s % p.M.len);
              if (e) MEL[p.inst || 'lead'](t, e.m + (p.oct || 0), e.len * spb * (p.legato || 0.92), 0.04 * g, p);
              break;
            }
            case 'stab': {
              const ch = p.pat[s % p.pat.length];
              if (ch !== 'x' && ch !== 'X') break;
              const gg = 0.03 * g * (ch === 'X' ? 1.3 : 1);
              for (const n of c.notes) MEL[p.inst || 'brass'](t, n + (p.oct || 0), (p.len || 1.5) * spb, gg, p);
              break;
            }
          }
        }
      },
    };
  }
  // the boss variant: everything in, a little faster, plus what the score adds
  function bossOf(def) {
    const b = def.boss || {}, drop = b.drop || [];
    return {
      bpm: b.bpm || Math.round(def.bpm * 1.1), prog: b.prog || def.prog, echo: def.echo, vol: b.vol || def.vol,
      parts: [...def.parts.filter(p => !drop.includes(p.id)).map(p => Object.assign({}, p, { on: p.bossOn || null })), ...(b.add || [])],
    };
  }

  const SONGS = {
    hub: {
      bpm: 72,
      chords: [[45, [57, 60, 64]], [41, [53, 57, 60]], [48, [55, 60, 64]], [43, [55, 59, 62]]],
      step(s, t, spb) {
        const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
        if (i === 0) { pad(t, ch, spb * 16, 0.03, 800); bass(t, root - 12, spb * 14, 0.18); }
        if (i === 6 || i === 10 || i === 14) { if (Math.random() < 0.55) bell(t, pick(ch) + 12, 0.025); }
      },
    },
    mission: {
      bpm: 132,
      chords: [[45, [57, 60, 64]], [41, [57, 60, 65]], [48, [55, 60, 64]], [43, [55, 59, 62]]],
      bassPat: [1, 0, 1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0, 2, 1],
      step(s, t, spb) {
        const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
        const b = this.bassPat[i];
        if (b) bass(t, root - 12 + (b === 2 ? 12 : 0), spb * 1.6);
        if (i === 0 || i === 8 || (i === 10 && bar % 2)) kick(t);
        if (i === 4 || i === 12) snare(t);
        if (i % 2 === 1) hat(t, i % 4 === 3 ? 0.07 : 0.04);
        if (i === 0) pad(t, ch, spb * 16, 0.022, 1400);
        const phrase = Math.floor(s / 64) % 2;
        if (phrase === 1 && i % 2 === 0) lead(t, ch[(i / 2) % 3] + 12, spb * 1.5, 0.025);
      },
    },
    boss: {
      bpm: 150,
      chords: [[38, [62, 65, 69]], [46, [62, 65, 70]], [48, [64, 67, 72]], [45, [61, 64, 69]]],
      step(s, t, spb) {
        const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
        bass(t, root - 12 + (i % 4 === 2 ? 12 : 0), spb * 1.2, 0.3);
        if (i % 4 === 0) kick(t);
        if (i === 4 || i === 12) snare(t, 0.36);
        hat(t, i % 2 ? 0.05 : 0.03);
        lead(t, ch[i % 3] + (i >= 8 ? 12 : 0), spb * 0.9, 0.03);
        if (i === 0) pad(t, ch, spb * 16, 0.02, 1800);
      },
    },
    // under the scenes: slow, low, a drum roll into each bar
    brief: {
      bpm: 66,
      chords: [[45, [57, 60, 64]], [43, [55, 59, 62]], [41, [57, 60, 65]], [40, [56, 59, 64]]],
      step(s, t, spb) {
        const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
        if (i === 0) { pad(t, ch, spb * 16, 0.026, 700); bass(t, root - 12, spb * 15, 0.15); }
        if (i === 13 || i === 14 || i === 15) snare(t, 0.03 + (i - 13) * 0.015);
        if (i % 4 === 2) hat(t, 0.02);
        if (i === 8 && bar % 2 === 1) bell(t, ch[2] + 12, 0.02);
      },
    },
    // the simulator: slow synthwave, seventh chords, a running arpeggio
    virtual: {
      bpm: 100,
      chords: [[41, [53, 57, 60, 64]], [40, [52, 55, 59, 62]], [38, [53, 57, 60, 62]], [36, [52, 55, 59, 60]]],
      step(s, t, spb) {
        const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
        if (i % 2 === 0) bass(t, root - 12 + (i % 4 === 2 ? 12 : 0), spb * 1.7, 0.2);
        if (i % 4 === 0) kick(t, 0.7);
        if (i === 4 || i === 12) snare(t, 0.24);
        if (i % 2 === 1) hat(t, 0.035);
        if (i === 0) pad(t, ch, spb * 16, 0.028, 1600);
        lead(t, ch[i % 4] + 12 + (Math.floor(i / 4) % 2 ? 12 : 0), spb * 0.9, 0.016);
        if (Math.floor(s / 64) % 2 && (i === 0 || i === 6 || i === 10)) bell(t, ch[3] + 24, 0.02);
      },
    },
    victory: {
      bpm: 100,
      chords: [[48, [60, 64, 67]], [43, [59, 62, 67]], [45, [60, 64, 69]], [41, [60, 65, 69]]],
      step(s, t, spb) {
        const bar = Math.floor(s / 16) % 4, i = s % 16, [root, ch] = this.chords[bar];
        if (i === 0) { pad(t, ch, spb * 16, 0.03, 1200); bass(t, root - 12, spb * 8, 0.22); }
        if (i % 4 === 0) bell(t, ch[(i / 4) % 3] + 12, 0.035);
      },
    },
  };

  // the mission scores, compiled once (each with its boss variant)
  let scored = false;
  function score() {
    if (scored || typeof TRACKS === 'undefined') return;
    scored = true;
    for (const [id, def] of Object.entries(TRACKS)) {
      SONGS[id] = compile(def);
      if (!def.noBoss) SONGS[id + 'Boss'] = compile(bossOf(def));
    }
  }

  function setSong(s) {
    song = s; step = 0;
    if (ac && echoSend) echoSend.gain.setTargetAtTime(s ? s.echo || 0 : 0, ac.currentTime, 0.3);
    if (ac && musBus) musBus.gain.setTargetAtTime(0.3 * (s && s.vol || 1), ac.currentTime, 0.05);   // per-track trim (vol in the score)
  }

  function tickMusic() {
    if (!ac || ac.state !== 'running') return;
    if (!song && pending !== undefined) { setSong(pending); pending = undefined; nextT = Math.max(nextT, ac.currentTime + 0.05); }
    if (!song) return;
    if (nextT < ac.currentTime - 0.1) nextT = ac.currentTime + 0.05;   // tab was asleep
    while (song && nextT < ac.currentTime + 0.15) {
      // a queued change waits for the bar line
      if (pending !== undefined && step % 16 === 0) { setSong(pending); pending = undefined; if (!song) break; }
      const spb = 60 / song.bpm / 4;
      song.step(step, nextT, spb);
      step++; nextT += spb;
    }
  }

  const live = () => ac && ac.state === 'running';

  return {
    init,
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('stormwake.muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
      if (ac) master.gain.setTargetAtTime(muted ? 0 : VOL, ac.currentTime, 0.02);
      return muted;
    },
    // music(name): change now. music(name, { bar: true }): at the next bar line.
    music(name, opts) {
      score();
      if (songName === name) return;
      songName = name;
      const s = SONGS[name] || null;
      if (opts && opts.bar && song) { pending = s; return; }
      pending = undefined; setSong(s);
      if (ac) nextT = ac.currentTime + 0.1;
    },
    has(name) { score(); return !!SONGS[name]; },
    get playing() { return songName; },
    // for testing: what a score compiles to, and a level meter on the mix
    _songs() { score(); return SONGS; },
    _meter() {
      if (!ac) return null;
      const an = ac.createAnalyser(); an.fftSize = 2048; master.connect(an);
      const buf = new Float32Array(an.fftSize);
      let sum = 0, n = 0, peak = 0;
      const id = setInterval(() => { an.getFloatTimeDomainData(buf); for (const v of buf) { sum += v * v; n++; peak = Math.max(peak, Math.abs(v)); } }, 40);
      return { read() { const r = { rms: Math.sqrt(sum / Math.max(1, n)), peak, state: ac.state }; sum = 0; n = 0; peak = 0; return r; }, stop() { clearInterval(id); master.disconnect(an); } };
    },
    gun() {
      if (!live() || !ok('gun', 50)) return;
      const t = ac.currentTime;
      noise(0.055, 'bandpass', 2200 + Math.random() * 700, 0.8, 0.16, t);
      tone('square', 170, 60, 0.045, 0.035, t);
    },
    heavy() {
      if (!live() || !ok('heavy', 90)) return;
      const t = ac.currentTime;
      noise(0.13, 'lowpass', 1400, 0.8, 0.3, t, 180);
      tone('sine', 150, 50, 0.13, 0.2, t);
    },
    laser() {
      if (!live() || !ok('laser', 60)) return;
      const t = ac.currentTime;
      tone('square', 1900, 380, 0.07, 0.03, t);
      tone('sine', 950, 240, 0.06, 0.035, t);
    },
    overheat() {
      if (!live()) return;
      const t = ac.currentTime;
      noise(0.7, 'highpass', 3200, 0.6, 0.12, t);
      tone('square', 240, 110, 0.22, 0.05, t);
    },
    empty() {
      if (!live() || !ok('empty', 150)) return;
      const t = ac.currentTime;
      tone('square', 320, null, 0.035, 0.04, t);
      tone('square', 240, null, 0.035, 0.04, t + 0.06);
    },
    launch() {
      if (!live() || !ok('launch', 70)) return;
      const t = ac.currentTime;
      noise(0.45, 'bandpass', 700, 1.2, 0.16, t, 2600);
      tone('sawtooth', 260, 720, 0.18, 0.03, t);
    },
    bombDrop() {
      if (!live() || !ok('bomb', 110)) return;
      const t = ac.currentTime;
      tone('square', 180, 120, 0.06, 0.04, t);
      tone('triangle', 1300, 520, 0.4, 0.025, t + 0.04);
    },
    moab() {
      if (!live()) return;
      const t = ac.currentTime;
      noise(2.4, 'lowpass', 900, 0.8, 0.8, t, 40);
      tone('sine', 70, 24, 2.0, 0.7, t);
    },
    hit() {
      if (!live() || !ok('hit', 45)) return;
      tone('square', 1500 + Math.random() * 300, 700, 0.03, 0.025, ac.currentTime);
    },
    ping() {
      if (!live() || !ok('ping', 70)) return;
      tone('triangle', 2400, 1800, 0.05, 0.03, ac.currentTime);
    },
    eshot() {
      if (!live() || !ok('eshot', 90)) return;
      tone('triangle', 760, 320, 0.09, 0.04, ac.currentTime);
    },
    cannon() {
      if (!live() || !ok('cannon', 120)) return;
      const t = ac.currentTime;
      noise(0.2, 'lowpass', 900, 1, 0.22, t, 150);
      tone('sine', 120, 50, 0.15, 0.2, t);
    },
    missile() {
      if (!live() || !ok('missile', 150)) return;
      const t = ac.currentTime;
      noise(0.6, 'bandpass', 900, 1.5, 0.12, t, 3000);
    },
    explode(size = 20) {
      const big = size > 34;
      if (!live() || !ok(big ? 'expL' : 'expS', big ? 90 : 55)) return;
      const t = ac.currentTime, dur = 0.35 + Math.min(1.4, size / 45);
      noise(dur, 'lowpass', big ? 1600 : 2400, 0.7, big ? 0.6 : 0.4, t, 80);
      tone('sine', big ? 95 : 140, 32, dur * 0.8, big ? 0.55 : 0.3, t);
    },
    playerHit() {
      if (!live() || !ok('phit', 80)) return;
      const t = ac.currentTime;
      noise(0.16, 'highpass', 900, 0.7, 0.3, t);
      tone('sawtooth', 160, 70, 0.14, 0.1, t);
    },
    pickup() {
      if (!live()) return;
      const t = ac.currentTime;
      [660, 880, 1320].forEach((f, i) => tone('square', f, null, 0.09, 0.05, t + i * 0.06));
    },
    radio() {
      if (!live() || !ok('radio', 300)) return;
      const t = ac.currentTime;
      noise(0.14, 'bandpass', 1700, 2, 0.06, t);
      tone('sine', 1250, null, 0.05, 0.04, t + 0.02);
    },
    alarm() {
      if (!live()) return;
      const t = ac.currentTime;
      for (let i = 0; i < 4; i++) {
        tone('sawtooth', 880, null, 0.24, 0.06, t + i * 0.55);
        tone('sawtooth', 620, null, 0.24, 0.06, t + i * 0.55 + 0.27);
      }
    },
    // a speaker's voice in scenes: one short blip per syllable-ish
    voice(f) {
      if (!live() || !ok('voice', 40)) return;
      tone('square', f * (0.92 + Math.random() * 0.16), null, 0.035, 0.016, ac.currentTime);
    },
    ui() {
      if (!live()) return;
      tone('triangle', 900, 1300, 0.06, 0.05, ac.currentTime);
    },
    // the ace's jet screaming past: a rising then falling roar
    flyby() {
      if (!live() || !ok('flyby', 600)) return;
      const t = ac.currentTime;
      noise(1.5, 'bandpass', 500, 0.9, 0.4, t, 2600);
      noise(1.1, 'lowpass', 300, 0.7, 0.3, t + 0.3, 90);
      tone('sawtooth', 210, 95, 1.3, 0.05, t);
    },
    // a flak shell bursting into its cluster
    flak() {
      if (!live() || !ok('flak', 70)) return;
      const t = ac.currentTime;
      noise(0.22, 'bandpass', 1300, 1.2, 0.3, t, 400);
      tone('square', 520, 180, 0.1, 0.05, t);
    },
    // flares popping off the ace's tail
    // a jet climbing out past you: a swell of rushing air that rises in
    // pitch and dies away, over a low engine roar. vol: 0..1
    woosh(vol = 1) {
      if (!live() || !ok('woosh', 200)) return;
      const t = ac.currentTime, dur = 1.3;
      const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1;
      f.frequency.setValueAtTime(380, t);
      f.frequency.exponentialRampToValueAtTime(2600, t + 0.45);
      f.frequency.exponentialRampToValueAtTime(700, t + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3 * vol, t + 0.3);
      g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      src.connect(f); f.connect(g); g.connect(sfxBus);
      src.start(t, Math.random() * 1.5); src.stop(t + dur + 0.05);
      tone('sawtooth', 120, 55, 1.0, 0.05 * vol, t, sfxBus, 0.18);
    },
    flare() {
      if (!live() || !ok('flare', 300)) return;
      const t = ac.currentTime;
      for (let i = 0; i < 3; i++) noise(0.12, 'highpass', 2200, 0.8, 0.12, t + i * 0.07);
    },
    // rail cannon: a hard electric crack with a falling whine
    rail() {
      if (!live() || !ok('rail', 90)) return;
      const t = ac.currentTime;
      noise(0.12, 'highpass', 2600, 0.7, 0.32, t);
      tone('square', 2400, 260, 0.16, 0.05, t);
      tone('sine', 180, 60, 0.18, 0.18, t);
    },
    // arc projector: a crackle of static over a buzz
    // lightning: a sharp crack, then the rumble rolling away (k: how close, 0..1)
    thunder(k = 0.6) {
      if (!live() || !ok('thunder', 250)) return;
      const t = ac.currentTime;
      noise(0.14, 'highpass', 1600, 0.6, 0.28 * k, t);
      noise(2.6, 'lowpass', 320, 0.8, 0.5 * k, t + 0.05, 60);
      tone('sine', 62, 30, 1.8, 0.22 * k, t + 0.04);
    },
    zap() {
      if (!live() || !ok('zap', 80)) return;
      const t = ac.currentTime;
      for (let i = 0; i < 4; i++) noise(0.05, 'bandpass', 3200 + Math.random() * 1800, 1.5, 0.16, t + i * 0.035);
      tone('sawtooth', 110, 90, 0.2, 0.06, t);
    },
    // the Argus's beam: a deep ignition, then a buzzing hum, a piece at a time, while it burns
    beamOn() {
      if (!live() || !ok('beamOn', 300)) return;
      const t = ac.currentTime;
      noise(0.4, 'bandpass', 2200, 0.8, 0.3, t, 500);
      tone('sawtooth', 340, 55, 0.45, 0.1, t);
      tone('sine', 130, 40, 0.55, 0.3, t);
    },
    beamHum() {
      if (!live() || !ok('beamHum', 90)) return;
      const t = ac.currentTime;
      tone('sawtooth', 64, 60, 0.15, 0.06, t, sfxBus, 0.02);
      noise(0.13, 'bandpass', 2400 + Math.random() * 900, 2, 0.05, t);
    },
    // EMP: a deep thump and a whine that winds down
    emp() {
      if (!live()) return;
      const t = ac.currentTime;
      tone('sine', 220, 36, 0.9, 0.45, t);
      tone('square', 1800, 120, 1.1, 0.035, t + 0.05);
      noise(0.9, 'bandpass', 2400, 1.4, 0.2, t, 300);
    },
    // point-defence laser: a short bright tick
    pd() {
      if (!live() || !ok('pd', 80)) return;
      const t = ac.currentTime;
      tone('square', 2600, 1400, 0.05, 0.04, t);
      tone('triangle', 3200, null, 0.03, 0.03, t + 0.02);
    },
    // the recon camera: shutter clack and film advance
    shutter() {
      if (!live()) return;
      const t = ac.currentTime;
      noise(0.03, 'highpass', 3000, 0.7, 0.25, t);
      noise(0.04, 'bandpass', 1800, 2, 0.2, t + 0.07);
      tone('square', 420, 260, 0.12, 0.03, t + 0.13);
    },
    // an Owl's radar finding you: a falling sonar ping, twice
    owl() {
      if (!live() || !ok('owl', 500)) return;
      const t = ac.currentTime;
      tone('sine', 1500, 700, 0.22, 0.07, t);
      tone('sine', 1500, 700, 0.22, 0.05, t + 0.26);
    },
    // a volley lock painted: a bright chirp, higher with each lock
    paint(p) {
      if (!live()) return;
      const t = ac.currentTime;
      tone('square', 1300 + 900 * p, 2200 + 900 * p, 0.05, 0.025, t);
    },
    // napalm splashing: a soft heavy whoomp and a crackle
    napalm() {
      if (!live() || !ok('napalm', 120)) return;
      const t = ac.currentTime;
      noise(0.5, 'lowpass', 500, 0.7, 0.28, t);
      tone('sine', 110, 40, 0.35, 0.12, t);
      noise(0.35, 'bandpass', 2600, 1.2, 0.06, t + 0.08);
    },
    // a radar lock building on you: a short beep, higher as it closes
    lock(p) {
      if (!live()) return;
      tone('square', 900 + 900 * p, null, 0.045, 0.03, ac.currentTime);
    },
    // a radar SAM firing: a hard falling squeal, then a held note
    lockOn() {
      if (!live() || !ok('lockOn', 150)) return;
      const t = ac.currentTime;
      tone('sawtooth', 1900, 1500, 0.16, 0.035, t);
      tone('square', 1900, null, 0.1, 0.03, t + 0.16);
    },
    // short two-tone warble for the ace warning marker
    warn() {
      if (!live() || !ok('warn', 400)) return;
      const t = ac.currentTime;
      tone('square', 1040, null, 0.08, 0.04, t);
      tone('square', 780, null, 0.08, 0.04, t + 0.1);
      tone('square', 1040, null, 0.08, 0.04, t + 0.2);
    },
  };
})();
