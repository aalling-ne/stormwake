'use strict';
// ---------------------------------------------------------------------------
// App: boot, canvas sizing, presentation and the frame loop.
// The game draws into a 300x400 frame (`lo`). Each frame is blown up by a
// whole number with hard edges (`mid`), then scaled smoothly to the screen,
// so pixels stay square and sharp at any window size. Optional scanlines.
// ---------------------------------------------------------------------------

const App = {
  crt: true,

  init() {
    buildLUT();
    Font.build();
    buildSprites();
    buildModels();
    buildWeaponSprites();
    buildAct1Sprites(); buildAct1Models();
    buildSwitchbackSprites();
    buildLanternSprites();
  buildLongGunsSprites();
    buildHighwaterSprites();
    buildThunderheadSprites(); buildTripwireSprites(); buildBreakthroughSprites(); buildAct2Models();
    buildAct3Sprites(); buildSmokestackSprites(); buildEyrieSprites(); buildLockstepSprites(); buildIronTideSprites(); buildLifelineSprites(); buildUndercroftSprites(); buildVossbergSprites(); buildAct3Models(); buildAct4Sprites(); buildArchiveSprites(); buildThinIceSprites(); buildNorthlightSprites(); buildLighthouseSprites(); buildHiveSprites(); buildShieldwallSprites(); buildPrototypeSprites(); buildAuroraSprites(); buildAct4Models(); buildOvertureSprites(); buildSeawallSprites(); buildCloudbreakSprites(); buildLastLightSprites(); buildAct5Models(); buildNgpSprites();
  buildStormwakeSprites();
  buildRepublicSprites();
    buildAirModels(); buildAirBosses();
    buildPortraits();
    warmModels();
    this.canvas = $('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.lo = document.createElement('canvas');
    this.lo.width = LW; this.lo.height = LH;
    this.lctx = this.lo.getContext('2d', { willReadFrequently: true });
    this.lctx.imageSmoothingEnabled = false;
    this.mid = document.createElement('canvas');
    this.mctx = this.mid.getContext('2d');
    this.overlay = document.createElement('canvas');
    try { this.crt = localStorage.getItem('stormwake.crt') !== '0'; } catch (e) { /* sandboxed */ }

    Input.init(this.canvas);
    Store.init();
    Progress.migrate();
    Scene.init();
    UI.init();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && Game.state === 'play') Game.togglePause();
    });
    // browsers only allow audio after a gesture: unlock on the first one
    const unlock = () => { Sfx.init(); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    this.resize();
    UI.show('hub');
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (UI.current === 'hub') drawHubBg(); });
    this.last = performance.now();
    requestAnimationFrame(t => this.frame(t));
  },

  resize() {
    const vw = Math.max(200, window.innerWidth), vh = Math.max(200, window.innerHeight);
    let ch = vh, cw = ch * (W / H);
    if (cw > vw) { cw = vw; ch = cw * (H / W); }
    $('game').classList.toggle('wide', vw >= cw + 2 * 250);
    this.canvas.style.width = cw + 'px';
    this.canvas.style.height = ch + 'px';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(cw * dpr);
    this.canvas.height = Math.round(ch * dpr);
    const n = Math.max(1, Math.ceil(this.canvas.height / LH));
    this.mid.width = LW * n; this.mid.height = LH * n;
    this.mctx.imageSmoothingEnabled = false;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.buildOverlay();
    if (UI.current === 'hub') drawHubBg();
    if (UI.current === 'scene') Scene.resize();
    if (UI.current === 'game' && Game.state !== 'idle') { Game.render(this.lctx); this.present(); }
  },

  // scanlines (one per game pixel row) and a soft tube vignette
  buildOverlay() {
    const c = this.overlay, w = this.canvas.width, h = this.canvas.height;
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const ps = h / LH;
    if (ps >= 2) {
      g.fillStyle = `rgba(0,0,0,${ps >= 3 ? 0.26 : 0.18})`;
      for (let i = 0; i < LH; i++) g.fillRect(0, i * ps + ps * 0.64, w, ps * 0.36);
    }
    const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.hypot(w, h) * 0.56);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.38)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
  },

  present() {
    this.mctx.drawImage(this.lo, 0, 0, this.mid.width, this.mid.height);
    this.ctx.drawImage(this.mid, 0, 0, this.canvas.width, this.canvas.height);
    if (this.crt) this.ctx.drawImage(this.overlay, 0, 0);
  },

  toggleCrt() {
    this.crt = !this.crt;
    try { localStorage.setItem('stormwake.crt', this.crt ? '1' : '0'); } catch (e) { /* sandboxed */ }
    UI.syncCrt();
    if (UI.current === 'game' && Game.state !== 'idle') this.present();
  },

  // start the sortie for the current mode's mission now
  launch() {
    const id = currentMissionId();
    if (!id) return;
    Virtual.exit();   // a real sortie always flies the real loadout
    Sfx.init(); Sfx.ui();
    Game.start(Store.load().sorties + 1, id, Difficulty.get());
    Game.mode = Mode.get();
    UI.gameStarted(Game);
    UI.show('game');
    if (document.activeElement) document.activeElement.blur();
  },

  // the simulator, from the virtual hangar: flies the trial loadout, pays
  // nothing and counts nothing (sortie 0 and the normal setting)
  launchVirtual() {
    Sfx.init(); Sfx.ui();
    Game.start(0, 'virtual', 'normal');
    Game.mode = 'virtual';
    UI.gameStarted(Game);
    UI.show('game');
    if (document.activeElement) document.activeElement.blur();
  },

  // the hub's fly button: freeplay always plays the mission's scene first;
  // the campaign only if it hasn't been seen
  sortie() {
    const id = currentMissionId();
    if (!id) return;
    const sc = campaignEntry(id).scene;
    if (Mode.free() || !Progress.seen(sc)) { Sfx.init(); Scene.play(sc, { mode: Mode.get() }); } else this.launch();
  },

  onScreen(name) {
    this.canvas.style.cursor = name === 'game' ? 'none' : '';
  },

  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    this.tick = (this.tick || 0) + 1;
    const dt = Math.min(1 / 30, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    Input.pollPad();
    if (UI.current === 'game') {
      if (Input.consume('Escape', 'KeyP', 'PadStart')) Game.togglePause();
      Game.update(dt);
      if (UI.current === 'game' && Game.state !== 'paused' && Game.state !== 'idle') {
        Game.render(this.lctx);
        this.present();
      }
    } else if (UI.current === 'scene') {
      if (!Scene.ended()) {
        if (Input.consume('Space', 'Enter', 'NumpadEnter', 'PadStart')) { Sfx.init(); Scene.advance(); } else if (Input.consume('Escape')) Scene.skip();
      } else if (Input.consume('Escape')) Scene.finish('base');
      else if (Input.consume('PadStart')) Scene.finish('launch');
      Scene.frame(dt);
    } else if (UI.current === 'hub') {
      if (Input.consume('PadStart')) this.sortie();
    } else if (UI.current === 'hangar') {
      // the virtual hangar: Start flies the simulator, Esc goes back to the real hangar
      if (Input.consume('PadStart')) { if (Virtual.on) this.launchVirtual(); else this.sortie(); }
      else if (Input.consume('Escape')) document.getElementById('btn-hangar-back').click();
    } else if (UI.current === 'shop' || UI.current === 'files' || UI.current === 'codex') {
      if (Input.consume('Escape')) { Sfx.ui(); UI.show('hub'); }
    } else if (UI.current === 'debrief') {
      if (Input.consume('PadStart')) UI.show('hub');
    }
    if (Input.consume('KeyM')) { Sfx.toggleMute(); UI.syncMute(); }
    if (Input.consume('KeyV')) this.toggleCrt();
    Input.endFrame();
  },
};

window.addEventListener('DOMContentLoaded', () => App.init());
