'use strict';
// ---------------------------------------------------------------------------
// Sfx: every sound and the music are synthesized with Web Audio (no files).
// The AudioContext is created on the first click (browsers require a gesture).
// ---------------------------------------------------------------------------

const Sfx = (() => {
  let ac = null, master, sfxBus, musBus, noiseBuf;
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

  function tickMusic() {
    if (!ac || !song || ac.state !== 'running') return;
    const spb = 60 / song.bpm / 4;
    if (nextT < ac.currentTime - 0.1) nextT = ac.currentTime + 0.05;   // tab was asleep
    while (nextT < ac.currentTime + 0.15) {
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
    music(name) {
      if (songName === name) return;
      songName = name; song = SONGS[name] || null; step = 0;
      if (ac) nextT = ac.currentTime + 0.1;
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
    zap() {
      if (!live() || !ok('zap', 80)) return;
      const t = ac.currentTime;
      for (let i = 0; i < 4; i++) noise(0.05, 'bandpass', 3200 + Math.random() * 1800, 1.5, 0.16, t + i * 0.035);
      tone('sawtooth', 110, 90, 0.2, 0.06, t);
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
