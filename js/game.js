'use strict';
// ---------------------------------------------------------------------------
// Game: one sortie. Owns the camera, all entity lists, the script, the radio,
// collisions and the end-of-mission flow.
// ---------------------------------------------------------------------------

const SCROLL_SPEED = 72;     // px/s the ground moves past
const SETPIECE_SCROLL = 14;  // while the Vigil holds station
const BOSS_SCROLL = 30;
const VTOL_SCROLL = 25;     // slower than this and the Shrikes hover (Game.vtol)
const CHATTER_TTL = 5;       // seconds a chatter line may wait in the queue
// Stock callouts (cast.js) keep off the air while a conversation is going:
// a story line playing or waiting, one ended under STORY_GAP s ago, or the
// script due to speak within STORY_AHEAD s.
const STORY_GAP = 3.5, STORY_AHEAD = 7;
const STOCK_TTL = 45;        // how long a warning (an `always` callout) may wait its turn
const TIP_TTL = 12;          // ...and a tip (see say)
const TALK_TTL = 30;         // a story line ('talk') waits its turn: this is only a backstop

// the game's own fields, as they stand before the first sortie (see start)
let GAME_KEYS = null;

const Game = {
  state: 'idle',             // idle | play | paused | dead | complete

  start(sortie, missionId, difficulty = 'normal') {
    // Every sortie starts clean, as the first one after loading the page does:
    // whatever the last sortie's mission hung on the game (its flights, boss
    // parts, warning lanes...) is dropped, so a retry can't inherit any of it.
    if (!GAME_KEYS) GAME_KEYS = new Set(Object.keys(this));
    else for (const k of Object.keys(this)) if (!GAME_KEYS.has(k)) delete this[k];
    const M = this.mission = MISSIONS[missionId] || MISSIONS.saltline;
    // NG+ first: boss armor is scaled before anything is made (ngp.js)
    ngpBegin(this, M, missionId);
    this.sortie = sortie;
    this.seed = (Date.now() ^ Math.imul(sortie, 7919)) >>> 0;
    this.map = M.generate(this.seed);
    Terrain.init(this.map);
    const placed = M.place(this.map, this.seed);
    this.ground = placed.filter(o => !o.friend);
    this.friends = placed.filter(o => o.friend);
    this.escorts = []; this.strikes = []; this.wing = null; this.lit = 0; this.lights = []; this.hazards = []; this.flights = []; this.rpRockets = []; this.rpFlares = []; this.rpLit = false; this.noPay = false; this.owlWarns = [];
    this.vigil = this.ground.find(o => o.kind === 'destroyer');
    this.train = null; this.ace = null; this.aceWarn = null;
    this.objectives = buildObjectives(this.ground, M.objectives, this.friends);
    // hazard pay: later acts pay more for the same objectives (campaign.js)
    this.hazard = hazardPay(M.id) * (this.ngp ? NGP.PAY : 1);
    for (const o of this.objectives) o.bonus = Math.round(o.bonus * this.hazard);
    this.script = ngpScript(M.script(), M); this.scriptIdx = 0;   // (NG+: hand-made waves, ngp2.js)
    ngpPlace(this, M);   // (NG+: and ground units)
    this.cam = 0; this.rcam = 0; this.t = 0;
    this.scroll = SCROLL_SPEED; this.targetScroll = SCROLL_SPEED; this.vtol = 0;
    this.loadout = Loadout.get();
    // salvage contract (an airframe upgrade): more pay for every kill
    this.salvage = frameVal(this.loadout.frame, 'salvage');
    this.radar = frameVal(this.loadout.frame, 'radar') > 0;
    this.aimList = [];
    this.pBullets = []; this.eBullets = []; this.air = []; this.pickups = [];
    this.pMissiles = []; this.bombs = []; this.beams = []; this.pOrd = []; this.zaps = []; this.fires = []; this.marks = [];
    this.orbs = []; this.scythes = []; this.airStrikes = [];
    this.empT = 0; this.empFlash = 0;
    this.player = makePlayer(this.loadout);
    warmPlayer(this.player);
    this.smokers = []; this.timers = []; this.heldWaves = [];
    this.boss = null; this.setPiece = null;
    // a boss can't be hurt (and holds its fire) until its fight begins: see
    // engageWhen, bossEngage and bossGated (weapons.js); its bar stays grey
    this.bossOn = false; this.engage = null;
    this.camMax = 0;   // furthest reached (a boss can push the screen back)
    this.stats = { score: 0, credits: 0, airKills: 0, groundKills: 0, shots: 0, hits: 0 };
    Codex.begin(M);
    this.radio = { queue: [], cur: null };
    this.banner = null; this.notice = null;
    this.flags = {}; this.failReason = null;
    // enemy fire rate, tuned per mission (all 1 for now); NG+ turns it up by act
    this.diff = M.diff * (this.ngp ? NGP.RATE[this.ngpAct] || 1 : 1);
    // the difficulty setting scales the damage the player takes
    this.difficulty = DIFFICULTY[difficulty] ? difficulty : 'normal';
    this.dmgMul = DIFFICULTY[this.difficulty].dmg;
    this.shakeAmt = 0; this.hurt = 0; this.whiteout = 0;
    this.endT = 0; this.outcome = null; this.prevState = 'play';
    this.dealt = null;   // the simulator's damage counter hooks in here
    this.act4 = false;   // (act4Init sets it: the mission runs Act IV's shared hooks itself)
    if (M.init) M.init(this);
    Checkpoint.reset();
    FX.clear();
    Input.hold();   // whatever was clicked to get here doesn't steer the jet
    this.state = 'play';
    Sfx.music(M.music || (Sfx.has(M.id) ? M.id : 'mission'));
  },

  later(t, fn) { this.timers.push({ t, fn }); },
  shake(a) { this.shakeAmt = Math.min(18, Math.max(this.shakeAmt, a)); },

  // kind 'brief': mission talk from our side; jumps the queue and holds back
  // new air waves while it plays. kind 'chatter': incidental, may play mid-
  // fight, and is dropped if it waits too long to be relevant. kind 'stock':
  // the stock callouts (see callout, cast.js), behind everything else: they
  // wait out a conversation, and a story line cuts one short.
  // Two kinds of chatter that matter more: kind 'talk' (the story: a line in a
  // conversation, someone shot down) is chatter that waits its turn however
  // long the lines ahead run (up to TALK_TTL, a backstop); kind 'tip' (what a
  // new threat does, what to shoot) is in with them, in the order said, and
  // runs out after TIP_TTL (not counting time behind a briefing). A line
  // given a `key` replaces one with the same key still waiting (a newer
  // count of what's left supersedes the older). Plain 'chatter'
  // (repeats: another unit lost) comes after them, and is what drops.
  // So the queue runs: briefs, story lines and tips, chatter, stock.
  say(who, text, kind = 'chatter', key = null) {
    const R = this.radio;
    // (a scripted scene can hold the channel: chatter is dropped, not queued)
    if (R.hush && kind !== 'brief') return;
    if (key) for (let i = R.queue.length - 1; i >= 0; i--) if (R.queue[i].key === key) this.dropLine(i);
    let keep = false, tip = false;
    if (kind === 'talk') { kind = 'chatter'; keep = true; } else if (kind === 'tip') { kind = 'chatter'; tip = true; }
    const msg = { who, text, kind, keep, tip, key, t: 0, age: 0, dur: 2.2 + text.length * 0.042 };
    if (kind === 'brief') {
      const i = R.queue.findIndex(m => m.kind !== 'brief');
      if (i < 0) R.queue.push(msg); else R.queue.splice(i, 0, msg);
    } else if (kind === 'stock') {
      // one waits at a time: the newer remark wins
      for (let i = R.queue.length - 1; i >= 0; i--) if (R.queue[i].kind === 'stock') this.dropLine(i);
      R.queue.push(msg);
    } else {
      const chatter = R.queue.filter(m => m.kind === 'chatter' && !m.keep && !m.tip);
      if (!keep && !tip && chatter.length >= 3) this.dropLine(R.queue.indexOf(chatter[0]));
      const tier = m => m.kind === 'brief' ? 0 : m.kind === 'stock' ? 3 : m.keep || m.tip ? 1 : 2;
      const i = R.queue.findIndex(m => tier(m) > tier(msg));
      if (i < 0) R.queue.push(msg); else R.queue.splice(i, 0, msg);
    }
    return msg;
  },
  dropLine(i) {
    const m = this.radio.queue.splice(i, 1)[0];
    if (m && m.onDrop) m.onDrop();
  },
  // A conversation on the air (see STORY_GAP): the stock callouts hold off.
  talking() {
    const R = this.radio;
    if ((R.cur && R.cur.kind !== 'stock') || R.queue.some(m => m.kind !== 'stock')) return true;
    if (this.t - (R.storyEnd ?? -99) < STORY_GAP) return true;
    const reach = this.cam + Math.max(0, this.scroll) * STORY_AHEAD;
    for (let i = this.scriptIdx; i < this.script.length && this.script[i].d <= reach; i++) if (this.script[i].say) return true;
    return false;
  },
  briefActive() {
    const R = this.radio;
    return (R.cur && R.cur.kind === 'brief') || R.queue.some(m => m.kind === 'brief');
  },
  showBanner(title, sub, dur = 3, color) { this.banner = { title, sub, dur, t: 0, color }; },
  showNotice(title, text, color) { this.notice = { title, text, color, t: 0, dur: 3.4 }; },

  reward(x, y, score, credits) {
    if (this.noPay) return;   // (a scripted flight's kill: theirs, not yours)
    const c = Math.round(credits * (this.salvage || 1) * (this.ngp ? NGP.PAY : 1));
    this.stats.score += score;
    this.stats.credits += c;
    if (c > 0) scorePop(x, y - 12, '+' + fmt(c) + ' ¢', '#e3c24e');   // what the kill paid (salvage included)
  },

  objectiveHit(tag) {
    const ob = this.objectives.find(o => o.id === tag);
    if (!ob) return;
    ob.count++;
    if (ob.count === ob.need) {
      this.showNotice('OBJECTIVE COMPLETE', ob.label, PC.greenHi);
      Sfx.pickup();
    }
    UI.updateObjectives(this);
  },

  runEvent(ev) {
    // (a mission script's chatter is the story, placed where it belongs: it waits its turn)
    if (ev.say) {
      const m = this.say(ev.say[0], ev.say[1], !ev.say[2] || ev.say[2] === 'chatter' ? 'talk' : ev.say[2]);
      if (m) m.scripted = true;
    }
    if (ev.wave) runWave(ev.wave);
    if (ev.banner) this.showBanner(this.mission.banner, `Sortie ${this.sortie}  ·  ${this.mission.sub}`, 3.4);
    if (ev.boss) this.startBoss();
    if (ev.fn) ev.fn(this);
  },

  // ---- the Vigil set piece ----
  startSetPiece(o) {
    this.setPiece = { o, t: 0 };
    this.bossOn = true;   // she's on station: her fight begins
    this.targetScroll = SETPIECE_SCROLL;
    this.say('enemy', 'Vigil to all stations: we are under air attack! Gun crews, fire at will!', 'talk');
    this.later(12, () => { if (this.setPiece) runWave({ type: 'cross', left: chance(0.5), n: 4 }); });
    this.later(24, () => { if (this.setPiece) runWave({ type: 'column', x: chance(0.5) ? 130 : 470, n: 4 }); });
    this.later(28, () => { if (this.setPiece) this.say('control', "She's making smoke and turning for open sea! Finish her, Kestrel!", 'tip'); });
  },
  endSetPiece(result) {
    this.setPiece = null; this.bossOn = false;
    if (this.state === 'play') this.targetScroll = SCROLL_SPEED;
    if (result === 'sunk') {
      this.say('control', 'Vigil is going down! Good kill, Kestrel. Now push on for the coast.', 'brief');
    } else {
      this.say('control', 'Vigil is running for open water at flank speed. Let her go, Kestrel. Push on for the coast.', 'brief');
      this.showNotice('OBJECTIVE FAILED', 'The Vigil escaped', PC.redHi);
    }
  },

  startBoss() {
    this.flags.bossAt = this.t;
    this.bossOn = false; this.engage = null;
    Checkpoint.mark(this);   // the moment a lost fight can come back to (checkpoint.js)
    // a lead-in the radio hasn't got to yet is moot now the boss is here
    const R = this.radio;
    for (let i = R.queue.length - 1; i >= 0; i--) { const m = R.queue[i]; if (m.scripted && m.kind !== 'brief' && m.age > 4) this.dropLine(i); }
    const bm = this.mission.bossMusic || this.mission.id + 'Boss';
    Sfx.alarm(); Sfx.music(Sfx.has(bm) ? bm : 'boss');
    this.mission.startBoss(this);
  },

  // the mission is won; `win` overrides the mission's closing line
  onBossKilled(win = this.mission.win) {
    this.flags.bossDown = this.t;
    this.outcome = 'win';
    // the debrief follows the climb-out (see depart); this is only a backstop
    this.state = 'complete'; this.endT = 14;
    this.player.invuln = 99;
    this.targetScroll = 110;
    this.eBullets.length = 0;
    for (const e of this.air) e.fireT = 99;
    Sfx.music('victory');
    const w = win;
    this.say(w.who, w.text, 'brief');
    this.later(1.6, () => this.showBanner('MISSION COMPLETE', w.sub, 4.5, PC.yellow));
    this.later(1.6 + 4.5, () => this.depart());
  },

  // Once the closing banner has gone: you climb out off the top of the
  // screen, and Tinker half a second behind you.
  depart() {
    const p = this.player, w = this.wing;
    if (this.state !== 'complete' || !p.alive || p.departing) return;
    p.departing = true; p.departT = 0;
    Sfx.woosh();
    if (w && w.state === 'form') this.later(0.5, () => { if (w.state === 'form') { w.state = 'depart'; Sfx.woosh(0.6); } });
  },
  // both away: the debrief comes up a moment later
  departed() {
    const p = this.player, w = this.wing;
    return p.departing && p.y < -90 && !(w && (w.state === 'form' || w.state === 'depart'));
  },

  onPlayerDown() {
    this.outcome = 'lost';
    this.state = 'dead'; this.endT = 4.5;
    this.radio.queue.length = 0;
    this.radio.cur = null;
    this.say('control', 'Kestrel One is down! Kestrel One, do you read?', 'brief');
    this.later(0.9, () => this.showBanner('AIRCRAFT LOST', 'Search and rescue is inbound', 3.4, PC.redHi));
    Sfx.music(null);
  },

  togglePause() {
    if (this.state === 'paused') {
      this.state = this.prevState; UI.showPause(false);
      // no coasting on toward wherever the cursor was when you paused
      if (Input.hold()) this.player.vx = this.player.vy = 0;
    }
    else if (this.state === 'play' || this.state === 'dead' || this.state === 'complete') {
      this.prevState = this.state; this.state = 'paused'; UI.showPause(true);
    }
  },

  abort() {
    this.state = 'idle';
    Codex.flush();
    UI.showPause(false);
    // leaving the simulator goes back to the virtual hangar
    if (this.mission.virtual) UI.show('hangar');
    else UI.show('hub');
  },

  finish() {
    this.state = 'idle';
    Codex.flush();
    const won = this.outcome === 'win';
    const objs = this.objectives.map(o => ({ label: o.label, done: o.count >= o.need, count: o.count, total: o.total, bonus: o.bonus, hidden: o.hidden }));
    const bonus = objs.reduce((s, o) => s + (o.done ? o.bonus : 0), 0);
    const armorBonus = won ? Math.round(this.player.armor * 3 * this.hazard) : 0;
    // a lost aircraft is paid nothing: combat pay and bonuses are forfeit
    UI.showDebrief({
      won, failed: won ? null : this.failReason || null,
      sortie: this.sortie, mission: this.mission, difficulty: this.difficulty, mode: this.mode || 'campaign', stats: this.stats, objs, bonus, armorBonus, ngp: !!this.ngp,
      total: won ? this.stats.credits + bonus + armorBonus : 0,
      checkpoint: !won && Checkpoint.ready(), resumed: Checkpoint.resumed,
      accuracy: this.stats.shots ? this.stats.hits / this.stats.shots : 0,
      armor: this.player.armor,
    });
  },

  // ------------------------------------------------------------------ update
  update(dt) {
    if (this.state === 'paused' || this.state === 'idle') return;
    this.dt = dt;   // this frame's step, for effects that spawn every frame
    this.t += dt;
    // the boss fight begins: a flying boss once it's in position, an ace once
    // he's done dropping in, a ground boss when its mission says so
    if (!this.bossOn) {
      const ad = this.ace && this.ace.duel;
      if ((this.boss && this.boss.state === 'fight') || (ad && !ad.dead && ad.state !== 'enter') || (this.engage && this.engage())) bossEngage();
    }
    this.scroll = lerp(this.scroll, this.targetScroll, 1 - Math.exp(-0.9 * dt));
    // ease into a hover as the ground slows to a stop, and back out again
    this.vtol += clamp((this.targetScroll < VTOL_SCROLL ? 1 : 0) - this.vtol, -0.8 * dt, 0.8 * dt);
    this.cam += this.scroll * dt;
    this.camMax = Math.max(this.camMax, this.cam);
    // the ground only ever moves in whole game pixels
    const rcam = Math.floor(this.cam * PX) / PX, camStep = rcam - this.rcam;
    this.rcam = rcam;

    while (this.scriptIdx < this.script.length && this.cam >= this.script[this.scriptIdx].d) {
      const ev = this.script[this.scriptIdx++];
      if (ev.wave && this.state !== 'play') continue;
      if (ev.wave && this.briefActive()) { this.heldWaves.push(ev.wave); continue; }
      this.runEvent(ev);
    }
    if (this.heldWaves.length && !this.briefActive() && this.state === 'play') {
      this.heldWaves.forEach((w, i) => this.later(0.6 + i * 1.2, () => { if (this.state === 'play') runWave(w); }));
      this.heldWaves.length = 0;
    }
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      tm.t -= dt;
      if (tm.t <= 0) { this.timers.splice(i, 1); tm.fn(); }
    }

    this.aimList = buildAimList();
    updatePlayer(this.player, dt);
    // (a unit burning or jolted, NG+: its tick runs after it, ngp.js)
    for (const e of this.air) { const n = e.ngpFx ? this.eBullets.length : 0; updateAir(e, dt); if (e.ngpFx) ngpFxTick(e, n, dt, false); }
    for (const o of this.ground) { const n = o.ngpFx ? this.eBullets.length : 0; updateGround(o, dt); if (o.ngpFx) ngpFxTick(o, n, dt, true); }
    updateAllies(dt);
    updateFlights(dt);
    this.lit = Math.max(0, this.lit - dt);
    if (this.boss) updateBoss(this.boss, dt);
    updatePlayerBullets(dt);
    // missiles and bombs do half damage to bosses (weapons.js, onBoss)
    viaRack('main', () => { updatePlayerMissiles(dt); updateOrbs(dt); });
    viaRack('special', () => { updateOrdnance(dt); updateBombs(dt); updateFires(dt); updateScythes(dt); updateAirStrikes(dt); });
    updateBeams(dt);
    updateEnemyBullets(dt);
    updateMarks(dt);
    if (this.ngp) ngpBossTick(this, dt);   // (NG+ boss attacks, ngp2.js)
    tickOwlWarns(this, dt);
    updateEmp(dt);
    // NG+ sends Kites, warded tanks and Aegis projectors into missions from
    // before Act IV: their wards and beams live in Act IV's shared hooks
    if (this.ngp && !this.act4) act4Update(this, dt);
    if (this.mission.update) this.mission.update(this, dt);
    this.collide();
    updatePickups(dt);
    this.updateSmokers(dt);
    FX.update(dt, camStep);
    if (this.setPiece) this.setPiece.t += dt;

    this.air = this.air.filter(e => !e.dead);
    if (this.ground.some(o => o.dead)) this.ground = this.ground.filter(o => !o.dead);

    this.updateRadio(dt);
    if (this.banner) { this.banner.t += dt; if (this.banner.t > this.banner.dur) this.banner = null; }
    if (this.notice) { this.notice.t += dt; if (this.notice.t > this.notice.dur) this.notice = null; }

    this.shakeAmt *= Math.exp(-7 * dt);
    this.hurt = Math.max(0, this.hurt - dt * 2.5);
    this.whiteout = Math.max(0, this.whiteout - dt * 0.9);

    if (this.state === 'complete' && this.departed()) this.endT = Math.min(this.endT, 0.7);
    Checkpoint.tick(this);
    if (this.state === 'dead' || this.state === 'complete') {
      this.endT -= dt;
      if (this.endT <= 0) this.finish();
    }
  },

  updateRadio(dt) {
    const R = this.radio;
    // (story lines and tips don't run out waiting behind a briefing)
    const behindBrief = (R.cur && R.cur.kind === 'brief') || (R.queue.length && R.queue[0].kind === 'brief');
    for (const m of R.queue) if (m.kind !== 'brief' && (!(m.keep || m.tip) || !behindBrief)) m.age += dt;
    for (let i = R.queue.length - 1; i >= 0; i--) {
      const m = R.queue[i];
      if (m.kind !== 'brief' && m.age > (m.keep ? TALK_TTL : m.kind === 'stock' && m.always ? STOCK_TTL : m.tip ? TIP_TTL : CHATTER_TTL)) this.dropLine(i);
    }
    if (R.cur) {
      R.cur.t += dt;
      // a waiting briefing cuts a chatter line (not a story line) short once
      // it has mostly played; any story line cuts a stock callout short once
      // it's been heard
      const nx = R.queue[0];
      const cut = nx && ((R.cur.kind !== 'brief' && !R.cur.keep && nx.kind === 'brief' && R.cur.t > R.cur.dur * 0.6) ||
                         (R.cur.kind === 'stock' && nx.kind !== 'stock' && R.cur.t > Math.min(1.6, R.cur.dur * 0.4)));
      if (R.cur.t >= R.cur.dur || cut) {
        if (R.cur.kind !== 'stock') R.storyEnd = this.t;
        R.cur = null;
      }
    }
    // (a stock callout waits for the conversation to finish, and a warning
    // that's no longer true by then is dropped)
    while (!R.cur && R.queue.length && R.queue[0].still && !R.queue[0].still()) this.dropLine(0);
    if (!R.cur && R.queue.length && (R.queue[0].kind !== 'stock' || !this.talking())) {
      R.cur = R.queue.shift(); R.cur.t = 0; Sfx.radio(); UI.logRadio(R.cur);
      if (R.cur.onPlay) R.cur.onPlay();
    }
  },

  updateSmokers(dt) {
    for (let i = this.smokers.length - 1; i >= 0; i--) {
      const s = this.smokers[i];
      s.t -= dt; s.cd -= dt;
      const sy = groundY(s.d);
      if (s.cd <= 0) {
        s.cd = s.rate;
        if (sy > -40 && sy < H + 40) {
          smokePuff(s.x + rand(-4, 4), sy, s.size * rand(0.8, 1.3), { alpha: 0.5 * clamp(s.t / 2, 0.15, 1) });
          if (s.t > 3 && chance(0.5)) FX.add({ kind: 'glow', spr: SPR.glowO, x: s.x + rand(-6, 6), y: sy + rand(-6, 6), size: rand(4, 9), life: 0.3, alpha: 0.8, ground: true, layer: 'low' });
        }
      }
      if (s.t <= 0 || sy > H + 60) this.smokers.splice(i, 1);
    }
  },

  // Ground targets a round can hit this frame, small ones before buildings
  // (so a gun pit beside a hangar still takes the hit).
  shotTargets() {
    const t = this.ground.filter(o => o.active && !o.dead && o.sinking === undefined && o.sy > -20 && o.sy < H + 20);
    return t.sort((a, c) => (a.def.rect ? 1 : 0) - (c.def.rect ? 1 : 0));
  },

  // A gun round (or a laser pulse) at (x, y): damage the first thing there,
  // and return it (null if nothing). `skip`: things this round already went
  // through (AP shells).
  shotHit(x, y, dmg, targets, skip) {
    const b = this.boss, sk = o => skip && skip.has(o);
    if (b && !sk(b) && hitBoss(b, x, y, dmg)) return b;
    for (const e of this.air) {
      if (!e.dead && !sk(e) && airHit(e, x, y, 2)) { damageAir(e, dmg); return e; }
    }
    for (const m of this.eBullets) {
      if (!m.missile || m.dead || sk(m) || dist2(x, y, m.x, m.y) >= 11 * 11) continue;
      m.hp -= dmg;
      if (m.hp <= 0) { m.dead = true; explosion(m.x, m.y, 14); this.reward(m.x, m.y, 50, 5); }
      return m;
    }
    for (const o of targets) {
      if (sk(o) || !hitGround(o, x, y)) continue;
      if (o.armored) { Sfx.ping(); o.flash = 0.03; } else damageGround(o, dmg);
      return o;
    }
    return null;
  },

  collide() {
    const P = this.pBullets, p = this.player, b = this.boss;
    const targets = this.shotTargets();
    for (let i = P.length - 1; i >= 0; i--) {
      const bl = P[i];
      if (bl.ally) this.noPay = true;
      const hit = bl.src ? viaRack(bl.src, () => this.shotHit(bl.x, bl.y, bl.dmg, targets, bl.skip)) : this.shotHit(bl.x, bl.y, bl.dmg, targets, bl.skip);
      this.noPay = false;
      if (hit) {
        hitSpark(bl.x, bl.y);
        if (bl.fire && hit !== b) ngpIgnite(hit, bl.fire);   // (NG+ incendiaries)
        if (!bl.wing) { Sfx.hit(); this.stats.hits++; }
        if (bl.burst) { airburstAt(bl.x, bl.y, bl, hit); P[i] = P[P.length - 1]; P.pop(); continue; }
        // an AP shell carries on through its first target (armor stops it)
        if (bl.pierce > 0 && !hit.armored) { bl.pierce--; (bl.skip || (bl.skip = new Set())).add(hit); continue; }
        P[i] = P[P.length - 1]; P.pop();
      }
    }
    wingCollide();
    if (this.eBullets.some(e => e.dead)) this.eBullets = this.eBullets.filter(e => !e.dead);

    if (!p.alive) return;
    const E = this.eBullets;
    for (let i = E.length - 1; i >= 0; i--) {
      const e = E[i], r = e.r + 7;
      if (e.strike || e.noHit) continue;   // marked missiles are after someone else; decoyed ones are spent
      if (dist2(e.x, e.y, p.x, p.y) < r * r) {
        if (p.invuln > 0) continue;
        damagePlayer(p, e.dmg);
        if (e.missile) explosion(e.x, e.y, 20); else hitSpark(e.x, e.y, '#c2577a');
        E[i] = E[E.length - 1]; E.pop();
        if (!p.alive) return;
      }
    }
    for (const e of this.air) {
      if (e.dead || e.noBump || p.bumpCD > 0) continue;   // (noBump: not up at your height yet)
      const r = e.def.r * 0.8 + 12;
      if (dist2(e.x, e.y, p.x, p.y) < r * r) {
        p.bumpCD = 0.5;
        damagePlayer(p, e.def.bumpDmg ?? (e.def.big ? 25 : 16));
        damageAir(e, 6);
        if (!p.alive) return;
      }
    }
    if (b && b.state !== 'dying' && !b.noBump && p.bumpCD <= 0) {
      const dx = p.x - b.x, dy = p.y - b.y;
      const [bx, by] = b.bump || [150, 55];
      if ((dx * dx) / (bx * bx) + (dy * dy) / (by * by) < 1) { p.bumpCD = 0.5; damagePlayer(p, 20); }
    }
  },

  // ------------------------------------------------------------------ render
  // Draws into the 300x400 low-res frame (logical coords scaled by PX), then
  // the HUD at pixel coords, then snaps the whole frame to the palette.
  render(ctx) {
    const sh = this.shakeAmt > 0.6 ? this.shakeAmt * 0.3 : 0;
    Render.ox = Math.round(rand(-1, 1) * sh); Render.oy = Math.round(rand(-1, 1) * sh);
    ctx.setTransform(PX, 0, 0, PX, Render.ox, Render.oy);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    Terrain.draw(ctx, this.rcam);
    if (this.mission.drawUnder) this.mission.drawUnder(ctx, this);
    FX.draw(ctx, 'ground');
    for (const f of this.friends) if (f.active) drawFriend(ctx, f);
    for (const o of this.ground) if (o.active) drawGround(ctx, o);
    if (this.mission.drawGround) this.mission.drawGround(ctx, this);
    drawFlights(ctx, true);
    drawFires(ctx);
    drawScythes(ctx);
    FX.draw(ctx, 'low');
    drawPickups(ctx);
    drawBombs(ctx);
    for (const e of this.air) drawAirShadow(ctx, e);
    drawEscortShadows(ctx);
    // (a boss that skims over the escorts brings its shadow up over them too)
    const bossOver = this.boss && this.boss.impl && this.boss.impl.overEscorts;
    if (this.boss && !bossOver) drawBossShadow(ctx, this.boss);
    drawWingShadow(ctx);
    drawFlightShadows(ctx);
    drawPlayerShadow(ctx, this.player);
    drawAirStrikeShadows(ctx);
    // at night the ground goes dark except where something lights it
    if (this.mission.night) drawNight(ctx, this);
    // (light in the sky over the dark ground: Northlight's aurora and radar beams)
    if (this.mission.drawSky) this.mission.drawSky(ctx, this);
    // impact rings are a warning, so they sit above the darkness (as does the Scythe's guide)
    drawMarks(ctx);
    drawScytheGuide(ctx);
    if (this.boss && !bossOver) drawBoss(ctx, this.boss);
    drawEscorts(ctx);
    if (bossOver) { drawBossShadow(ctx, this.boss); drawBoss(ctx, this.boss); }
    drawFlights(ctx, false);
    for (const e of this.air) drawAir(ctx, e);
    if (this.mission.drawAir) this.mission.drawAir(ctx, this);
    if (this.ngp && !this.act4) act4DrawAir(ctx, this);   // (the Kites' aim lines and beams)
    drawPlayerBullets(ctx);
    drawOrdnance(ctx);
    drawPlayerMissiles(ctx);
    drawOrbs(ctx);
    drawBeams(ctx);
    drawWing(ctx);
    drawDrones(ctx);
    drawPlayer(ctx, this.player);
    drawEnemyBullets(ctx);
    drawAirStrikes(ctx);
    FX.draw(ctx, 'high');
    drawAimMarks(ctx);
    drawStrikeMarks(ctx);
    Render.ox = Render.oy = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawHUD(ctx);
    drawMouseMark(ctx);
    // a mission may swap the palette (the simulator's vaporwave look)
    paletteFrame(ctx, this.mission.lut ? this.mission.lut() : LUT);
  },

  // The ground boss's fight begins once ready() holds (typically: it's fully
  // on screen and about to open fire).
  engageWhen(ready) { this.bossOn = false; this.engage = ready; Checkpoint.mark(this); },

  // Testing helper: skip ahead, e.g. Game.debugJump(13800) to reach the boss.
  debugJump(d) {
    this.cam = d; this.rcam = Math.floor(d * PX) / PX;
    while (this.scriptIdx < this.script.length && this.script[this.scriptIdx].d < d && !this.script[this.scriptIdx].boss) this.scriptIdx++;
    for (const o of this.ground) if (o.d < d - 200) { o.dead = true; o.gone = true; }
    this.setPiece = null; this.targetScroll = this.scroll = SCROLL_SPEED;
    this.air.length = 0; this.eBullets.length = 0; this.strikes.length = 0;
    for (const f of this.friends) if (f.d < d - 200) { f.dead = true; f.passed = true; }
    this.pMissiles.length = 0; this.bombs.length = 0; this.beams.length = 0; this.pOrd.length = 0; this.zaps.length = 0;
    this.radio.queue.length = 0; this.radio.cur = null; this.heldWaves.length = 0;
    this.aceWarn = null;
    Checkpoint.jumped();
    if (this.mission.jumped) this.mission.jumped(this, d);
  },
};
